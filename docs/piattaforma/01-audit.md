# Piattaforma online · 01 · Audit di partenza (D0)

Data: 04/12/2026. Ramo `infra/fondamenta`, partito da `redesign/base` (commit `68a5d97`). Fatto leggendo il codice
(non è un test di penetrazione): `wrangler.jsonc`, `services/signal/src/{worker,dev-server,rooms}.js`,
`services/table/src/{durable,table}.js`, `apps/public/_headers`, `apps/hub/src/*.js`, `games/*/ui.js`,
`.github/workflows/prove.yml`, `package.json`. Prove di partenza: `npm test` 451 (450 verdi, 1 da fare).

Questo documento **segnala**; il codice dell'hub e dei giochi non è stato toccato (lo stanno rifacendo PL-A e PL-B).

## 1. Che cosa c'è

| Pezzo | Dove | Che cosa fa |
|---|---|---|
| Worker `simulatorhub` | `services/signal/src/worker.js`, `wrangler.jsonc` | serve le pagine costruite (`dist/`, «static assets»), inoltra `/ws/<stanza>` al Durable Object `Room` (archivio sportivo) e `/api/tavoli…` al Durable Object `Table`; `/health`; `/` mostra l'hub |
| Durable Object `Table` | `services/table/src/durable.js` + `table.js` | un oggetto per tavolo, stato autorevole nello storage SQLite, WebSocket in hibernation, un allarme per il computer e per la scadenza (6 ore senza nessuno) |
| Durable Object `Room` | `services/signal/src/worker.js` + `rooms.js` | stanze della vecchia segnalazione WebRTC dei giochi di movimento (archivio, ancora pubblicato) |
| Server di sviluppo | `services/signal/src/dev-server.js` | stessa logica in Node con `ws`; lo usano le prove e `npm run dev` |
| Pubblicazione | Workers Builds da GitHub | ogni push sul ramo `claude/vibrant-cerf-nvguw5` costruisce e pubblica (`npx wrangler deploy`) |
| CI | `.github/workflows/prove.yml` | `npm ci`, `npm run check` (prove + sintassi), `npm run build` |
| Intestazioni delle pagine | `apps/public/_headers` → `dist/_headers` | `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `X-Frame-Options: DENY` |

**Ospiti.** Chi gioca non ha account: il telefono genera una chiave casuale da 128 bit (`localStorage`
`tavolata.chiave`), la manda nel saluto `ciao`, il tavolo ne tiene solo l'impronta SHA-256 (`hashKey`). Con la stessa
chiave si ritrova il posto. Nessun dato va in un database: lo stato vive nel Durable Object e scade.

**Limiti già presenti.** Messaggi WebSocket fino a 4.096 caratteri, solo testo, JSON; 30 persone e 4 TV per tavolo;
collegamenti per tavolo limitati (`members*2 + tvs`); nome ripulito sul server (`cleanName`: niente caratteri di
controllo né `<` `>`, al più 16 caratteri); ogni mossa confrontata con le mosse valide; mescolata con
`crypto.getRandomValues`; vista separata per ogni collegamento (`stateFor`), con prove che cercano le carte altrui.

**Origini ammesse.** `originAllowed()` accetta l'origine del sito più quelle in `ALLOWED_ORIGINS` (variabile, vuota
oggi) per `POST /api/tavoli` e per i WebSocket. Il server di sviluppo confronta `Origin` con l'host della richiesta.
Ferma le pagine di altri siti aperte in un browser (niente «WebSocket da un sito estraneo»); **non** ferma un
programma qualunque, che può scrivere l'intestazione `Origin` che vuole.

## 2. Che cosa manca (per la piattaforma online)

- Database: nessuno. Account, profili, risultati, statistiche, classifiche non esistono.
- Ambienti: uno solo (produzione). Nessuno staging, nessuna variabile o segreto, nessuna convalida della
  configurazione.
- API: solo `POST /api/tavoli`. Nessun limite di frequenza, nessun registro strutturato degli eventi.
- Intestazioni: niente Content-Security-Policy, niente HSTS (vedi §3.4).
- CI: niente `npm audit`, niente Dependabot, niente prove con un database, niente backup.

## 3. Criticità di sicurezza trovate leggendo il codice

Gravità: **alta** = da chiudere prima di aprire gli account o l'online con sconosciuti; **media** = da chiudere
presto; **bassa** = da tenere d'occhio.

### 3.1 Nessun limite di frequenza su `POST /api/tavoli` e sull'apertura dei WebSocket · alta

Ogni `POST /api/tavoli` crea un Durable Object, scrive nello storage e mette un allarme; ogni apertura di
`/api/tavoli/<codice>/ws` sveglia l'oggetto di quel codice (anche se il tavolo non esiste: risponde 404 dopo averlo
caricato). Un programma che ripete queste richieste:

- consuma il piano (100.000 richieste al giorno nel gratuito, righe scritte, durata): **il sito si ferma per tutti**;
- prova i codici a raffica (vedi 3.2).

Il controllo di `Origin` non basta (lo scrive chi vuole). Proposta: limite per indirizzo con il binding «Rate
Limiting» dei Workers (pochi tavoli al minuto per indirizzo, qualche decina di aperture di WebSocket), prima di
chiamare il Durable Object. Il limitatore è pronto nella nuova API (D3, `services/api/src/limiti.js`); **applicarlo a
`/api/tavoli` tocca il percorso dei tavoli**, che in questo pacchetto posso cambiare solo al minimo: lo propongo al
coordinatore come passo a sé.

### 3.2 Codice del tavolo indovinabile · media (alta per l'online con sconosciuti)

5 lettere su 24 = 24⁵ ≈ 8 milioni di codici. Con 10.000 tavoli aperti insieme, un codice a caso ne trova uno ogni ~800
tentativi; senza limite di frequenza sono pochi secondi. Chi entra in un salotto vede i nomi dei presenti e occupa un
posto; **il capotavola non può allontanare nessuno** (esiste solo `esci` per sé). Il server risponde 404 ai codici
inesistenti: è un oracolo per sapere quali codici sono vivi.

Va bene in casa (il codice si legge sulla TV); per l'online: limite di frequenza (3.1), codici più lunghi o un segreto
nel link per i tavoli privati, possibilità per il capotavola di allontanare qualcuno, eventualmente risposta uguale
per «non esiste» e «pieno».

### 3.3 Le intestazioni di `_headers` sulla pagina principale · verificato: arrivano (D3)

`/` non corrisponde a un file in `dist/` e passa dal Worker, che chiama `env.ASSETS.fetch('/hub/')`. La
documentazione di Cloudflare dice che le regole di `_headers` «non si applicano alle risposte generate dal codice del
Worker». Il dubbio era se valesse anche per `env.ASSETS.fetch`. **Verificato in D3: le intestazioni arrivano** sia con
`wrangler dev` sia in produzione (`curl -I` su `/`, anche sulla risposta 304). Le risposte scritte dal Worker stesso
(`/health`, errori dei tavoli e delle stanze, tavolo creato) ora ricevono le intestazioni di sicurezza dell'API
(`services/signal/src/worker.js`, funzione `protetta`); le pagine restano a `_headers`.

### 3.4 Niente Content-Security-Policy e niente HSTS · media

- **CSP**: nessuna. Oggi l'hub non carica script da altri siti (QR con `qrcode-generator` nel pacchetto, caratteri
  ospitati, Presentation API senza SDK esterni) e non ha script in linea: una CSP stretta per gli script
  (`script-src 'self'`) è possibile. Servono `style-src 'unsafe-inline'` (attributi `style=` in `cards.js` e in
  `games/mercante-in-rete/ui.js`) e `img-src data:` (dorsi delle carte in SVG dentro il CSS). Se il redesign aggiunge
  l'SDK di Google Cast (`www.gstatic.com`), la CSP va allargata a quel dominio.
- **HSTS**: il dominio `*.workers.dev` sta sotto `.dev`, che è nella lista HSTS precaricata dei browser (sempre
  HTTPS). Con un dominio proprio l'HSTS va messo esplicitamente.

### 3.5 Nomi dei giocatori nell'HTML · bassa (oggi a posto)

L'hub costruisce l'HTML con stringhe e `innerHTML`. I nomi scelti dai giocatori arrivano dal server ripuliti da
`cleanName` (via `<`, `>` e i caratteri di controllo) ma con `"`, `'` e `&` ancora dentro. Controllati a mano tutti i
punti in cui un nome entra nell'HTML (`apps/hub/src/salotto.js`, `main.js`, `games/*/ui.js`: `nameOf`, `teamName`,
`sideName`, `sidePlayers`, `who`, `names`, gruppi della tabella di fine): **passano tutti da `esc()`** di
`apps/hub/src/cards.js`, anche negli attributi `aria-label`. Anche i messaggi d'errore del server (che possono
contenere un nome) passano da `esc()` (`errBar`). Il codice del tavolo preso dall'indirizzo è controllato con
`CODE_RE` prima di finire nell'HTML.

Rischio che resta: ogni nuova interfaccia (il redesign rifà proprio questi file) può dimenticare `esc()`.
Proposte per PL-A/PL-B (non le faccio io): una prova che disegna ogni gioco con un nome come
`"><img src=x onerror=alert(1)>` e cerca `<img` nell'HTML; la CSP di 3.4 come seconda difesa.

Nota a parte: `cleanName` lascia passare i caratteri di direzione del testo (U+202A–U+202E, U+2066–U+2069) e quelli a
larghezza zero, con cui un nome può sembrare un altro. Proposta: toglierli in `cleanName` (servizi del tavolo).

### 3.6 Server di sviluppo · bassa

Su errore risponde `500` con il testo dell'eccezione (`res.end(String(e))`). È un server locale (ascolta su
`127.0.0.1`), ma se qualcuno lo espone in rete mostra dettagli interni. La nuova API risponde sempre con errori senza
dettagli.

### 3.7 Archivio sportivo ancora pubblicato · bassa

`/screen/`, `/controller/` e il Durable Object `Room` (`/ws/<stanza>`) sono ancora online: superficie in più da
tenere, senza limiti di frequenza propri. Si toglie quando l'utente conferma l'archiviazione (decisione già aperta).

### 3.8 Costi e disponibilità · media

Senza limiti, chiunque può far crescere richieste e storage. Con gli account serve comunque **Workers Paid** (l'hash
delle password non sta nei 10 ms di CPU del piano gratuito: `ricerca/fattibilita-tecnica.md` §D).

## 4. Che cosa faccio in questo pacchetto e che cosa no

| Punto | In questo pacchetto | Fuori |
|---|---|---|
| 3.1 limite di frequenza | limitatore pronto e usato dalla nuova API | applicarlo a `/api/tavoli` e ai WebSocket dei tavoli: proposta al coordinatore |
| 3.2 codice del tavolo | — | decisione di prodotto (lunghezza, allontanare) |
| 3.3, 3.4 intestazioni | CSP (prima in sola segnalazione), HSTS, intestazioni sulle risposte del Worker; `/` verificato | allargare la CSP se arriva l'SDK di Cast |
| 3.5 nomi | — | prova di PL-A/PL-B; `cleanName` più severo |
| 3.6 dev server | errori senza dettagli nella nuova API | il vecchio percorso resta com'è |
| 3.7 archivio | — | decisione dell'utente |
