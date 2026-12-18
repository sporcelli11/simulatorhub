# Piattaforma online · 03 · Architettura

Stato: D7, 04/12/2026, ramo `infra/fondamenta`. Come sono messi insieme i pezzi della piattaforma online. Le scelte e
il perché sono in `02-scelte.md`; tabelle in `04-modello-dati.md`; contratto per le pagine in `08-api.md`.

## 1. Il quadro

```
 telefoni e TV (browser)                                       GitHub Actions
        │  pagine, /api/…, WebSocket dei tavoli                 ├─ prove a ogni push (Postgres 16 e 17)
        ▼                                                       └─ ogni notte: backup cifrato → R2 (UE), pulizia
 Cloudflare Worker «simulatorhub»  (services/signal/src/worker.js)            │
   ├─ pagine costruite (dist/, «static assets», intestazioni da _headers)     │
   ├─ /api/leghe, /api/leghe/<CODICE> ──► Durable Object «Lega» (leghe tra amici, senza account)
   ├─ /api/tavoli, /api/tavoli/<CODICE>[/ws] ──► Durable Object «Table»        │
   │      (all'apertura del WebSocket: sessione letta dal cookie)   │ un oggetto per tavolo, stato della partita,
   │                                                                │ a fine partita: rigioca e scrive i risultati
   └─ /api/… ──► API (services/api/src/router.js)                   │
          │  Better Auth (accessi), /api/io (profilo, dati)          │
          ▼                                                          ▼
     Hyperdrive, SENZA cache ──────────────────────────► PostgreSQL su Neon (Francoforte) ◄── backup, pulizia,
                                                                                               migrazioni (CI)
 servizi esterni: Google e Apple (accesso), Cloudflare Email Service (codici), Turnstile, Have I Been Pwned
```

- **Si gioca senza account**: il percorso dell'ospite (pagine, tavolo, WebSocket) non tocca il database e non carica
  nemmeno l'API se non c'è un cookie di sessione.
- **Lo stato delle partite** vive nei Durable Object, come prima. Nel database vanno solo account, profili, consensi,
  risultati finiti, statistiche, eventi di sicurezza e il registro delle cancellazioni.
- **Un solo Worker** per pagine, tavoli e API: niente server da tenere acceso. Il database è l'unico pezzo fuori da
  Cloudflare.

## 2. Il codice

| Cartella | Che cosa | Gira in |
|---|---|---|
| `services/signal/src/worker.js` | punto d'ingresso del Worker: pagine, tavoli, `/api/…`, intestazioni di sicurezza; toglie sempre le intestazioni interne `x-tavolata-*` mandate dal browser | Worker |
| `services/signal/src/dev-server.js` | lo stesso in Node, per `npm run dev` e le prove | Node |
| `services/table/src/` | tavolo: logica pura (`table.js`) e Durable Object (`durable.js`); coda delle partite da scrivere, tentativi con l'allarme | Worker, Node |
| `services/api/src/router.js`, `http.js`, `index.js` | router dell'API: controlli in ordine fisso, errori JSON, intestazioni | Worker, Node |
| `services/api/src/config.js` | configurazione letta e convalidata tutta insieme; fallisce chiusa | Worker, Node |
| `services/api/src/servizi.js` | per ogni richiesta: client Postgres (una connessione, chiusa alla fine), Better Auth, sessione, eventi | Worker, Node |
| `services/api/src/auth.js`, `rotte-auth.js` | Better Auth (password, codice, Google, Apple), le 24 rotte aperte, presa di possesso, cambio dell'email | Worker, Node |
| `services/api/src/rotte-io.js`, `consensi.js`, `registro-cancellazioni.js` | profilo, consensi, esportazione, cancellazione con il registro | Worker, Node |
| `services/api/src/password.js`, `blocco-accessi.js`, `limiti.js`, `turnstile.js`, `ip.js` | impronte delle password, password compromesse, blocchi per account, limiti di frequenza, Turnstile, impronte degli IP | Worker, Node |
| `services/api/src/sessione-tavolo.js`, `partite.js`, `partite-tavolo.js` | chi apre il tavolo (dalla sessione), scrittura dei risultati dal tavolo | Worker, Node |
| `services/api/src/email.js`, `registro.js` | email (Cloudflare o registro), registro JSON senza dati personali | Worker, Node |
| `services/db/` | migrazioni, comandi `db:*`, pulizia, catalogo dei giochi | solo Node (terminale, CI) |
| `tools/db/` | Postgres locale, backup, ripristino, controllo di Hyperdrive, prove con il database | terminale, CI |
| `test/api/`, `test/table/` | prove senza database (`npm test`) | Node |
| `test/db/` | prove con Postgres vero (`npm run test:db`) | Node |

Lo stesso codice dell'API gira nel Worker e in Node: il router è un `fetch` puro (`Request` → `Response`); cambia
solo da dove arrivano database e limiti (Hyperdrive e binding nel Worker, stringa di connessione e memoria in Node).

## 3. Una richiesta all'API

1. Il Worker riconosce `/api/…` e carica l'API alla prima richiesta (import dinamico: le pagine e i tavoli non la
   pagano).
2. Il router controlla, in quest'ordine: rotta e metodo → configurazione valida → account accesi → limite per IP →
   `Origin` → tipo e dimensione del corpo → sessione e permesso → limite per utente → dati (zod) → gestore.
3. Il gestore usa i servizi della richiesta: un client Postgres attraverso Hyperdrive, Better Auth sopra quel client.
4. La risposta (anche d'errore) è JSON con le intestazioni di sicurezza; un errore inatteso diventa 500 con un `rif`
   e il dettaglio va solo nel registro. Alla fine il client Postgres si chiude.

## 4. Un tavolo con un account

1. Il telefono apre `/api/tavoli/<CODICE>/ws`. Se c'è il cookie di sessione, il Worker legge la sessione (solo
   account confermati) e passa al Durable Object l'id dell'utente e l'impronta dell'id della sessione; senza cookie, o
   con qualunque errore, il giocatore è un ospite.
2. Il Durable Object tiene id e impronta nel collegamento e nel posto; **non escono mai nelle viste** di telefoni e TV.
3. A fine partita mette in coda la partita (id casuale, seme, mosse, posti). Se c'è almeno un utente, la scrive: la
   rigioca, poi in una transazione controlla per ogni posto account confermato, consensi di oggi e sessione ancora
   aperta, e scrive `matches`, `match_players`, `user_game_stats`. Se il database non risponde riprova con l'allarme
   (fino a circa 7 ore).

### 4.1 Aprire un tavolo e collegare la TV (G26, `10-account-e-tavoli.md`)

1. `POST /api/tavoli { modo }`: il Worker legge `TAVOLI_APERTURA` (solo `ACCOUNTS` e quella variabile, senza caricare
   l'API) e, se c'è il cookie, la sessione con i consensi (`sessione-tavolo.js`). Decide (`services/table/src/apertura.js`)
   e crea il Durable Object con le intestazioni sue: `x-desco-proprietario` (id dell'utente) e `x-desco-solo`. Il
   tavolo le scrive in `table.proprietario` e `table.solo`; il proprietario non esce mai nelle viste.
2. Al tavolo da solo `ciao` di una seconda persona → `tavolo-solo`. Il proprietario che si presenta torna capotavola;
   lo stesso account da un altro dispositivo riprende il posto se quello di prima è scollegato (`table.js`, `ciao`).
3. TV: Durable Object **«Schermo»** per codice di abbinamento (`services/table/src/schermo.js`, binding `SCHERMI`,
   migrazione v4). La TV aspetta sul suo WebSocket; il tavolo, al `collega-tv` del capotavola, chiama `/collega` e lo
   schermo manda alla TV il codice del tavolo. Un oggetto a parte perché il codice nasce prima del tavolo, vive 10
   minuti e non ha dati personali.
4. Limiti per indirizzo nel Worker (`limitatoriDi` in `services/api/src/limiti.js`): gli stessi binding dell'API, con
   chiavi proprie.

## 5. Dove stanno i dati

| Dati | Dove | Regione |
|---|---|---|
| account, profili, risultati, statistiche, consensi, eventi, registro delle cancellazioni | PostgreSQL su Neon | Francoforte (UE) |
| backup cifrati | Cloudflare R2 | giurisdizione UE (da impostare quando si crea il bucket) |
| leghe tra amici (impronta della chiave del dispositivo, nomi scelti, partite; nessun account) | Durable Object «Lega» | dove Cloudflare crea l'oggetto (senza giurisdizione); si cancella 30 giorni dopo la fine o 90 di fermo |
| stato dei tavoli, anche id dell'utente e impronta della sessione per posto | Durable Object | staging: **UE**; produzione: dove Cloudflare crea l'oggetto (vicino a chi apre il tavolo) finché gli account sono spenti, poi **UE** (`TAVOLI_GIURISDIZIONE`); si cancella 6 ore dopo l'ultimo collegamento |
| registro del Worker (senza email, IP, token) | Workers Logs | Cloudflare (al più 7 giorni) |
| cookie di sessione, chiave dell'ospite | browser | |

Durable Object dei tavoli in UE: `07-dati-personali.md` §6 (le stanze del vecchio progetto restano globali).

## 6. Ambienti e rilascio

Sviluppo (Node o `wrangler dev` con Postgres locale), staging (Worker `simulatorhub-staging`) e produzione (Worker
`simulatorhub`, pubblicato da Workers Builds a ogni push sul ramo di produzione). Configurazione per ambiente in
`wrangler.jsonc`, segreti in Cloudflare e GitHub: `06-ambienti-e-rilascio.md`.

## 7. Crescere

- **Connessioni**: Hyperdrive tiene le connessioni calde verso Postgres; il Worker apre un client per richiesta e lo
  chiude. Neon scala da solo la macchina; quando il traffico è costante si passa a una macchina sempre accesa
  (PlanetScale Postgres, G10) cambiando solo la stringa di connessione di Hyperdrive.
- **Tavoli**: un Durable Object per tavolo, indipendenti fra loro.
- **Dimensione del Worker**: 3.179 KiB, 551 KiB compressi (04/12/2026), sotto i limiti di tutti e due i piani; avvio
  ~54 ms di CPU (`05-sicurezza.md` §9).
- **CPU**: un accesso con password costa ~190 ms (scrypt): ~150.000 accessi con password al mese nei 30 milioni di ms
  inclusi in Workers Paid. Le altre richieste costano pochi millisecondi.
- **Letture pubbliche** (classifiche, quando ci saranno): un binding Hyperdrive a parte con la cache, mai per
  sessioni e account (`06-ambienti-e-rilascio.md` §5).
