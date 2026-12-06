# Piattaforma online · 02 · Scelte

Stato: D7, 04/12/2026, ramo `infra/fondamenta`. Che cosa abbiamo scelto per database, account, sicurezza e
manutenzione, chi l'ha deciso e perché. Fonti e numeri: `ricerca-2026-12-04.md`. Come funziona: `03-architettura.md`;
quanto è sicuro e che cosa resta aperto: `05-sicurezza.md`.

## 1. Decisioni dell'utente

**Prese dall'utente il 04/12/2026, con un rimando a G10** (`docs/DECISIONI.md`, G10). Gli sono state mostrate in una
pagina privata con i disegni delle schermate e le pagine di accesso di sei piattaforme.

| Decisione | Che cosa vuol dire nel codice |
|---|---|
| **PostgreSQL su Neon (Francoforte)**, raggiunto dal Worker con **Cloudflare Hyperdrive senza cache** per sessioni, account e statistiche. PlanetScale Postgres quando il traffico sarà costante. Lo stato delle partite resta nei Durable Object | un solo binding `HYPERDRIVE`, creato con `--caching-disabled` (prova nel repository e `tools/db/controlla-hyperdrive.mjs` sulla configurazione vera); un client Postgres per richiesta (`06-ambienti-e-rilascio.md` §5) |
| **Modi di entrare al lancio: Google, email (codice di 6 cifre oppure password con nome utente) e Apple.** Facebook dopo le prove con persone vere; passkey in seguito | `ACCESSI=password,codice,google,apple`; ogni modo si accende da solo; Facebook e passkey non ci sono (nessun codice da togliere) |
| **Più modi, un solo account. Collegamento automatico solo con l'email verificata** dal provider; altrimenti dal profilo. **L'email nascosta di Apple si collega solo dal profilo** | `auth.js` (collegamento), presa di possesso degli account non confermati, prove in `test/db/auth-oauth.db-test.mjs` e `auth-possesso.db-test.mjs` (`05-sicurezza.md` §4) |
| **Prima il nome definitivo, poi il dominio. Nessun dominio nel codice** | l'indirizzo del sito è solo nella variabile `AUTH_URL` (e nelle configurazioni di Google e Apple); nel repository solo `tavolata.example` negli esempi |
| **Account dai 14 anni**, con la casella «ho almeno 14 anni» salvata con data e versione nella tabella **`consents`**; da ospite si gioca a qualunque età. Da far verificare a un legale | tre consensi (`privacy`, `termini`, `eta_minima`) con la versione del testo; mai la data di nascita (`07-dati-personali.md`) |
| Conseguenze accettate: **Workers Paid** (5 $ al mese) quando si accendono gli account, **Apple Developer Program** (99 $ l'anno). Account spenti nel sito pubblicato finché database e chiavi non ci sono | `ACCOUNTS=spenti` nel livello principale di `wrangler.jsonc`; la configurazione fallisce chiusa |
| **Ordine**: prima l'MVP della nuova pelle da provare; `infra/fondamenta` **si unisce solo dopo la prova dell'utente e il suo via** | niente push di questo ramo; si unisce quando lo decide il coordinatore |

## 2. Scelte tecniche

Prese dal coordinatore o dall'agente (PL-D) dentro le decisioni qui sopra. Ognuna dice perché e che cosa si è scartato.

### 2.1 Account: Better Auth nel Worker

- **Better Auth 1.7.26** (libreria MIT), dentro il nostro Worker, con i dati nel nostro database in UE e nessun costo
  per utente. Scartati: Firebase Auth (dati solo negli USA), Auth0 e Clerk (centinaia di dollari al mese da 10.000
  utenti), Supabase Auth (sensato solo se Supabase fosse anche il database), scrivere tutto a mano (gli avvisi qui
  sotto sono proprio gli errori che si farebbero).
- **Solo i plugin che servono**: `username` ed `emailOTP`. Niente `anonymous` (gli ospiti non creano righe), niente
  amministrazione, organizzazioni, chiavi API, link magici (al loro posto il codice di 6 cifre). **Solo 23 rotte**
  aperte, tutte le altre 404 (`08-api.md` §3).
- **Un'istanza per richiesta** sopra il client Postgres della richiesta (nei Workers un pool non può stare fra una
  richiesta e l'altra); Better Auth usa internamente **Kysely**, che usiamo anche noi (vedi §2.4).
- Sessioni **nel database**, senza copia nel cookie (`cookieCache` spento): una sessione chiusa smette di valere
  subito. Per lo stesso motivo Hyperdrive è senza cache.
- Dei provider teniamo **solo l'identificativo e l'email**; nessun token di Google o Apple, nessuna foto, solo il nome
  di battesimo.

### 2.2 Avvisi di sicurezza di Better Auth

Versione minima accettabile **1.7.7**; noi siamo sulla **1.7.26** (18/11/2026, l'ultima stabile pubblicata prima del
20/11/2026, regola del progetto per le dipendenze). Avvisi corretti dalla **1.7.7** (database OSV, letti il
04/12/2026):

| Id | Gravità | Problema | Per noi |
|---|---|---|---|
| GHSA-965c-763c-88jm | **critica** | lo `state` di OAuth si poteva usare come un link magico per entrare come un altro utente | usiamo Google e Apple: **ci riguardava**; corretto nella versione che usiamo |
| GHSA-44jh-23m7-hpcf | bassa | con l'adattatore Drizzle su PostgreSQL, richieste concorrenti superavano i limiti di frequenza | non usiamo Drizzle né i limiti di Better Auth (i nostri sono nel router e nel database); corretto comunque |

Prima della 1.7.7 erano già stati corretti altri avvisi che toccano ciò che usiamo: pre-registrazione con codice via
email (GHSA-qq9h-g4jm-xgf3, 1.6.22), collegamento OAuth a un'email pre-registrata non verificata (GHSA-g38m-r43w-p2q7,
1.6.11), sessioni rimaste dopo la cancellazione dell'utente (GHSA-2vg6-77g8-24mp, 1.6.11), `state` OAuth senza PKCE
(GHSA-wxw3-q3m9-c3jr, 1.6.2), limite aggirabile ruotando indirizzi IPv6 (GHSA-p6v2-xcpg-h6xw, 1.4.17), doppia barra
nel percorso che aggirava percorsi disattivati (GHSA-x732-6j76-qmhm, 1.4.5). Gli altri avvisi del 2026 riguardano plugin
che non usiamo. Per i casi più pericolosi abbiamo **prove nostre** che non dipendono dalla versione: pre-dirottamento
con tutti i modi di entrare, collegamento con email non verificata, email nascosta di Apple, rotte fuori elenco
(`test/db/auth-*.db-test.mjs`, `test/api/account.test.mjs`).

Dopo la 1.7.26 sono uscite la 1.7.27, 1.7.28 e 1.7.29 (fino al 28/11/2026): Dependabot le propone dopo 7 giorni
dalla pubblicazione (§2.3); prima di unirle si leggono le note e gli avvisi.

### 2.3 Restare aggiornati: Dependabot e npm audit

- **Versioni esatte** in `package.json` e impronte in `package-lock.json`: `npm ci` installa sempre le stesse.
- **Dependabot** (`.github/dependabot.yml`): npm ogni lunedì, azioni di GitHub ogni mese; aspetta **7 giorni** dalla
  pubblicazione di una versione (30 per le maggiori), così un pacchetto compromesso e ritirato in fretta non arriva;
  minori e correzioni in un'unica richiesta. Apre richieste di unione, **non unisce**: unire sul ramo che pubblica
  vuol dire pubblicare, quindi si unisce dopo le prove verdi e dopo aver letto le note.
- **Aggiornamenti di sicurezza di Dependabot**: si accendono nelle impostazioni del repository (passo dell'utente,
  `09-passi-dell-utente.md`) e **non aspettano** i 7 giorni.
- **CI** (`.github/workflows/prove.yml`, a ogni push): `npm audit signatures` (firme e attestazioni del registro);
  `npm audit --omit=dev --audit-level=moderate` (ciò che va nelle pagine e nel Worker: basta un avviso «medio» per
  fermare); `npm audit --audit-level=high` su tutto (anche gli strumenti di sviluppo). Stato al 04/12/2026: 0
  vulnerabilità.
- **Azioni di GitHub fissate a un commit** (non a un'etichetta che si può spostare).
- Per Better Auth in più: a ogni richiesta di Dependabot si guardano gli avvisi del pacchetto (GitHub Advisory e OSV)
  e si rilanciano le prove degli account (`npm run test:db`, nella CI con Postgres 16 e 17).

### 2.4 Database e dati

- **Kysely + `pg`** (niente ORM): lo stesso costruttore di query di Better Auth, SQL leggibile, migrazioni con il
  Migrator di Kysely in `services/db/migrations/` (una transazione ciascuna, blocco contro due migrazioni insieme).
  PostgreSQL **16 o più** (CI su 16 e 17).
- **Due ruoli**: il proprietario dello schema (migrazioni, pulizia, backup: solo dal terminale o dalla CI) e
  `tavolata_app` per il Worker (solo i privilegi che servono, tabella per tabella; niente DDL, niente `TRUNCATE`;
  partite ed eventi solo in aggiunta; il registro delle cancellazioni solo in aggiunta). Una prova controlla che ogni
  tabella nuova abbia i suoi privilegi.
- **Risultati scritti solo dal tavolo** (Durable Object), dopo aver rigiocato la partita dal seme e dalle mosse; id
  della partita casuale; per ogni posto l'impronta della sessione, controllata nella transazione insieme all'account
  confermato e ai consensi (`05-sicurezza.md` §8). Scartato: un'API per mandare risultati dal client.
- **IP mai in chiaro**: nelle sessioni niente IP; negli eventi di sicurezza solo l'impronta con chiave della rete
  ridotta (/24, /48). Le chiavi per email e nomi utente nei contatori sono impronte con chiave.
- **Convalida** dei dati con **zod 4** in ogni rotta; messaggi d'errore in italiano.

### 2.5 Password, codici, persone vere

- **scrypt N=2^14, r=8, p=5** (16 MiB), uno dei profili equivalenti dell'OWASP, al posto del predefinito di Better
  Auth (più debole). Argon2id non c'è nei Workers (solo in WASM, da misurare); il profilo scrypt da 128 MiB non entra
  nella memoria di un Worker. Costa ~190 ms di CPU: per questo serve Workers Paid (`05-sicurezza.md` §1).
- **Lunghezza da 15 a 128, nessuna regola di composizione** (deciso dal coordinatore il 04/12/2026, NIST SP 800-63B
  revisione 4: 15 caratteri quando la password si usa da sola, senza secondo fattore; prima era 8). Il modulo lo
  dice prima («Almeno 15 caratteri: vanno bene tre o quattro parole», `08-api.md`); chi non vuole una password
  entra con il **codice via email**, che resta la strada facile.
- **Have I Been Pwned** con k-anonimità (esce solo l'inizio dell'impronta SHA-1) su registrazione, cambio e nuova
  password; se non risponde non blocca.
- **Codice di 6 cifre** (10 minuti, 5 tentativi, salvato come impronta, al più 5 all'ora per email) invece del link
  magico: funziona anche se l'email si apre su un altro dispositivo, e niente collegamenti nelle email.
- **Turnstile** di Cloudflare su registrazione e richiesta dei codici, verificato sul server; in produzione non si
  spegne.
- **Limiti di frequenza**: binding Rate Limiting dei Workers per IP e per utente; contatori nel database per account
  (password sbagliate, codici), che valgono in tutte le località.

### 2.6 Email

**Cloudflare Email Service** (binding `send_email`, incluso in Workers Paid; l'invio è in «Beta»); in sviluppo e
nelle prove le email finiscono nel registro. Alternativa pronta se servisse: Brevo (azienda europea). Il mittente usa
il dominio verificato (SPF, DKIM, DMARC): arriva con il dominio (§1).

### 2.7 Configurazione, ambienti, intestazioni

- La configurazione si legge tutta insieme e **fallisce chiusa**: se manca qualcosa, niente account (503) e il
  dettaglio solo nel registro. Segreti solo nei segreti di Cloudflare e di GitHub, mai nel repository.
- Tre ambienti (sviluppo, staging, produzione); lo staging si comporta come la produzione (`06-ambienti-e-rilascio.md`).
- **CSP prima in sola segnalazione** (raccolta su `/api/csp`), applicata dopo qualche giorno di segnalazioni pulite
  in staging.

### 2.8 Backup, cancellazioni, pulizia

- Due livelli: la storia di **Neon** (ripristino a un momento preciso, la strada più veloce) e un **backup nostro**
  ogni giorno fuori da Neon: `pg_dump`, **cifrato con age** verso una chiave pubblica (la privata solo dall'utente,
  mai su GitHub o Cloudflare), in **Cloudflare R2 con giurisdizione UE**, tenuto **30 giorni**.
- **Le cancellazioni non tornano con un ripristino** (diritto alla cancellazione, deciso dal coordinatore): registro
  delle cancellazioni con l'impronta con chiave dell'id, tenuto 35 giorni, riapplicato nella stessa transazione del
  ripristino; con una chiave sbagliata il ripristino si rifiuta (`04-modello-dati.md` §3, `06-ambienti-e-rilascio.md`
  §7.3).
- **Pulizia ogni giorno** (account mai confermati dopo 1 giorno, senza consensi dopo 7, sessioni e codici scaduti,
  eventi di sicurezza dopo 90 giorni, registro delle cancellazioni dopo 35): è una promessa scritta nelle email.

## 3. Scartate, in breve

| Che cosa | Perché no |
|---|---|
| Cloudflare D1 | un solo filo di scrittura, 10 GB per database, nessun permesso separato fra proprietario e app (G10) |
| KV per le sessioni | eventualmente coerente, niente operazioni atomiche |
| Cache di Hyperdrive su sessioni e account | una sessione chiusa resterebbe valida fino a un minuto |
| Utente anonimo di Better Auth per gli ospiti | gli ospiti non devono creare righe |
| Link magici | il codice funziona anche fra due dispositivi; niente collegamenti nelle email |
| Argon2id in WASM, bcrypt | il primo è da misurare nei Workers, il secondo è solo per sistemi vecchi (72 byte al massimo) |
| Firebase Auth, Auth0, Clerk | dati negli USA o costo per utente alto |
