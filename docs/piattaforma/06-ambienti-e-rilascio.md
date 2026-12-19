# Piattaforma online · 06 · Ambienti, segreti e rilascio

Stato: D1 (ambienti e configurazione), aggiornato in D4 (account), D6 (CI, backup, ripristino, pulizia) e con il
registro delle cancellazioni (migrazione 0002); riletto in D7. I passi da fare una volta, in ordine, sono in
`09-passi-dell-utente.md`.

## 1. Tre ambienti

| | Sviluppo (locale) | Staging | Produzione |
|---|---|---|---|
| Dove gira | il proprio computer: `npm run dev` (Node) oppure `wrangler dev --env sviluppo` (runtime vero dei Workers) | Worker `simulatorhub-staging` su Cloudflare | Worker `simulatorhub` su Cloudflare |
| Come si pubblica | non si pubblica | `npx wrangler deploy --env staging` (a mano o con una seconda pipeline di Workers Builds) | Workers Builds, a ogni push sul ramo di produzione: `npx wrangler deploy` |
| Configurazione | `.dev.vars` / `.env` (copie degli esempi, ignorate da git) | `env.staging` in `wrangler.jsonc` + segreti dello staging | livello principale di `wrangler.jsonc` + segreti della produzione |
| Database | Postgres locale (`tools/db/pg-locale.sh`, porta 54329) o `compose.yaml` | database di staging (es. un ramo Neon), raggiunto con Hyperdrive | database di produzione (UE), raggiunto con Hyperdrive |
| Durable Object | in memoria (Node) o simulati da `wrangler dev`, senza giurisdizione (workerd in locale non l'ha) | propri (`Room`, `Table`, `Lega`), separati dalla produzione; i tavoli **in UE** (`TAVOLI_GIURISDIZIONE=eu`) | quelli di oggi (`Room`, `Table`, `Lega`), senza giurisdizione; i tavoli **in UE** dal rilascio che accende gli account |
| Email | `registro`: le email non partono, si leggono nel registro | Cloudflare Email Service (binding `EMAIL`) | Cloudflare Email Service (binding `EMAIL`) |
| Account | a piacere (`ACCOUNTS=accesi` in `.dev.vars`) | spenti finché non ci sono database e segreti | **spenti** (oggi) |

Regola: **lo staging si comporta come la produzione** (stessi controlli: https, niente email nel registro, limiti di
frequenza veri). La differenza è solo nei dati e nei segreti.

## 2. Configurazione e interruttore degli account

`services/api/src/config.js` legge tutte le variabili insieme e **fallisce chiusa**: se qualcosa manca, nessun
account. Nel Worker la convalida avviene alla prima richiesta all'API (l'oggetto `env` arriva con la richiesta) e
resta in memoria per l'isolato; nel server di sviluppo avviene all'avvio.

- `ACCOUNTS=spenti` (predefinito): `GET /api/stato` dice `account: "spenti"`, ogni rotta degli account risponde
  **503** `{ "errore": "account-spenti", "messaggio": "Gli account non sono ancora attivi." }`. Il database non si tocca. Si gioca come oggi.
- `ACCOUNTS=accesi`: servono `AUTH_URL`, `AUTH_SECRET` forte, `CANCELLAZIONI_CHIAVE` forte e diversa, il database (`HYPERDRIVE` nel Worker, `DATABASE_URL`
  in Node), `EMAIL_PROVIDER`, e in staging/produzione anche i limiti di frequenza (`RL_SENSIBILE`, `RL_API`). Se una
  cosa manca o è sbagliata la configurazione non è valida: l'API risponde 503 `configurazione` **senza dire che cosa
  manca** a chi chiama; il dettaglio (mai i valori dei segreti) va nel registro del Worker.
- Tavoli (G26): con `ACCOUNTS=accesi` anche l'apertura dei tavoli con gli amici chiede l'account
  (`TAVOLI_APERTURA`, §3). Il Worker la legge da sola, senza caricare l'API: con gli account spenti, un errore nel resto
  della configurazione non cambia i tavoli.
- Controllo da terminale: `npm run config:controlla -- --file .dev.vars --worker` (o senza `--file` per le variabili
  dell'ambiente). Esce con 1 se non è valida: si può usare nella CI.

## 3. Variabili e segreti: chi li imposta e dove

**Variabile** = non segreta, scritta in `wrangler.jsonc` (`vars`). **Segreto** = mai nel repository: si imposta con
`npx wrangler secret put NOME [--env staging]` (oppure dal pannello: Workers › simulatorhub › Impostazioni ›
Variabili e segreti). Workers Builds **non** ha bisogno dei segreti dell'app: i segreti restano sul Worker tra un
deploy e l'altro. I segreti di GitHub servono solo alla CI e ai backup.

| Nome | Tipo | Dove serve | Chi lo imposta | Dove / come |
|---|---|---|---|---|
| `APP_ENV` | variabile | tutti | già nel repository | `wrangler.jsonc` (`produzione`, `staging`, `sviluppo`) |
| `ACCOUNTS` | variabile | tutti | utente (con l'agente) quando l'ambiente è pronto | `wrangler.jsonc`: da `spenti` ad `accesi` con un commit |
| `ALLOWED_ORIGINS` | variabile | facoltativa | agente | `wrangler.jsonc`, solo se servono altre origini |
| `INDIRIZZO_PUBBLICO` | variabile | solo produzione | agente | `wrangler.jsonc`: `https://desco.games` nelle `vars` del livello principale, mai nello staging, nelle anteprime e in sviluppo. Le pagine chieste su un indirizzo `*.workers.dev` del Worker ricevono un 301 verso lo stesso percorso sul dominio; API, WebSocket, file, ricevitore Cast e app Android no (`services/signal/src/worker.js`, `versoIlDominio`; `test/signal/dominio.test.mjs`) |
| `TAVOLI_APERTURA` | variabile | facoltativa | **utente** decide, agente scrive | G26: `liberi` (chiunque apre un tavolo con gli amici) o `account` (serve entrare; da ospite solo «Contro il computer»). Se manca vale `account` con `ACCOUNTS=accesi` e `liberi` altrimenti: oggi non si scrive. `account` con gli account spenti è un errore di configurazione. Per accendere gli account senza cambiare i tavoli: `liberi` in `wrangler.jsonc` |
| `TAVOLI_GIURISDIZIONE` | variabile | staging e produzione | agente | `wrangler.jsonc`: `eu` nello staging; in produzione nello stesso commit che mette `ACCOUNTS=accesi` (§4); mai in sviluppo |
| `AUTH_URL` | variabile | account accesi | agente, quando c'è il dominio | `wrangler.jsonc` (`vars` dell'ambiente) |
| `AUTH_SECRET` | **segreto** | account accesi | **utente** | `openssl rand -base64 48`, poi `npx wrangler secret put AUTH_SECRET [--env staging]`; diverso per staging e produzione |
| `CANCELLAZIONI_CHIAVE` | **segreto** | account accesi; ripristino (§7.3) | **utente** | chiave del registro delle cancellazioni: `openssl rand -base64 48`, poi `npx wrangler secret put CANCELLAZIONI_CHIAVE [--env staging]`; diversa da `AUTH_SECRET` e per ambiente. **Una copia nel gestore di password, accanto alla chiave privata dei backup**: serve a chi ripristina (Cloudflare non la fa rileggere). Non si cambia; se si deve (fuga), la vecchia si tiene 35 giorni e al ripristino si passa come `CANCELLAZIONI_CHIAVE_PRECEDENTE` |
| `SFIDA_SEGRETO` | **segreto** | account accesi (staging e produzione) | **utente** | numero di partenza della sfida del giorno (G14): `openssl rand -base64 48`, poi `npx wrangler secret put SFIDA_SEGRETO [--env staging]`; diverso dagli altri. Se cambia, cambia solo il mazzo delle sfide future |
| `BACKOFFICE_CHIAVE` | **segreto** | console di amministrazione (staging e produzione) | **utente** | chiave di prima attivazione e di recupero della console `/admin/` (docs/backoffice/02-accesso.md): almeno 32 caratteri casuali, `openssl rand -base64 48`; diversa dagli altri. Senza, la console non si attiva; chi ha già una passkey entra lo stesso |
| `CF_STATISTICHE_TOKEN` | **segreto** | statistiche della console (staging e produzione) | **utente** | token di Cloudflare con il solo permesso «Account Analytics: Read»: la console legge i contatori del sito (docs/backoffice/03-statistiche.md). Senza, la sezione Statistiche mostra solo i numeri del database. `CF_ACCOUNT_ID` (variabile) solo se il token vede più account |
| `HYPERDRIVE` | binding | account accesi | **utente** crea la configurazione, agente la scrive | `npx wrangler hyperdrive create tavolata-prod --caching-disabled --connection-string="postgres://tavolata_app_login:…@…/tavolata"` → id in `wrangler.jsonc` (l'id non è segreto; la password resta in Cloudflare). **Senza cache**: vedi §5 |
| `RL_SENSIBILE`, `RL_API` | binding | staging e produzione con gli account | agente | `ratelimits` in `wrangler.jsonc` (in produzione si aggiungono quando si accendono gli account: vedi §4) |
| `EMAIL_PROVIDER`, `EMAIL_FROM` | variabili | account accesi | agente | `wrangler.jsonc`: `cloudflare` e `Desco <noreply@dominio-verificato>` |
| `EMAIL` | binding `send_email` | account accesi con `EMAIL_PROVIDER=cloudflare` | **utente** verifica il dominio del mittente in Cloudflare (Email Service, Workers Paid); agente scrive il binding | `"send_email": [{ "name": "EMAIL" }]` nell'ambiente in `wrangler.jsonc`. Nessuna chiave: il binding è già l'autorizzazione |
| `ACCESSI` | variabile | account accesi | agente | `wrangler.jsonc`: modi di entrare accesi, fra `password`, `codice`, `google`, `apple` (predefinito `password,codice`). Al lancio (G10): `password,codice,google,apple` |
| `TURNSTILE` | variabile | account accesi | agente | `acceso` (predefinito in staging e produzione; in produzione non si spegne) o `spento` |
| `TURNSTILE_SITE_KEY` | variabile (pubblica) | Turnstile acceso | **utente** crea il widget (Cloudflare › Turnstile) | `wrangler.jsonc`; in sviluppo la chiave di prova `1x00000000000000000000AA` |
| `TURNSTILE_SECRET_KEY` | **segreto** | Turnstile acceso | **utente** | `npx wrangler secret put TURNSTILE_SECRET_KEY [--env staging]`; in sviluppo `1x0000000000000000000000000000000AA` (le chiavi di prova sono rifiutate in produzione) |
| `HIBP` | variabile | facoltativa | agente | `acceso` (predefinito; in produzione non si spegne): controllo delle password compromesse con Have I Been Pwned |
| `GOOGLE_CLIENT_ID` | variabile (pubblica) o segreto | accesso con Google | **utente** (Google Cloud) | segreto per semplicità: `wrangler secret put` |
| `GOOGLE_CLIENT_SECRET` | **segreto** | accesso con Google | **utente** | `npx wrangler secret put GOOGLE_CLIENT_SECRET` |
| `APPLE_CLIENT_ID`, `APPLE_APP_BUNDLE_ID` | variabili | Accedi con Apple | **utente** (Apple Developer) | `wrangler.jsonc` o segreto |
| `APPLE_CLIENT_SECRET` | **segreto** (scade dopo 6 mesi al massimo) | Accedi con Apple | **utente** | JWT firmato con la chiave `.p8`; `npx wrangler secret put APPLE_CLIENT_SECRET`; da rifare **prima** della scadenza (promemoria a 5 mesi): quando scade, «Accedi con Apple» smette di funzionare e chi ha solo Apple entra con il codice via email |
| `MIGRATION_DATABASE_URL` | **segreto** | migrazioni (terminale) e pulizia giornaliera (`.github/workflows/database.yml`) | **utente** | segreto dell'ambiente GitHub `produzione` (proprietario dello schema) o variabile del terminale |
| `BACKUP_DATABASE_URL` | **segreto** | backup giornaliero | **utente** | segreto dell'ambiente GitHub `produzione`: collegamento **diretto** (su Neon l'host senza `-pooler`) con il proprietario dello schema; può essere uguale a `MIGRATION_DATABASE_URL` |
| `BACKUP_CHIAVE_PUBBLICA` | variabile (pubblica) | backup | **utente** | variabile del repository: la riga «public key: age1…» di `age-keygen` (§7). La chiave **privata** non va mai su GitHub né su Cloudflare |
| `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_GIURISDIZIONE` | variabili | backup | **utente** | variabili del repository: id dell'account Cloudflare, nome del bucket, `eu` se il bucket ha la giurisdizione UE |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | **segreti** | backup | **utente** | R2 › Manage API tokens › «Object Read & Write» solo su quel bucket; segreti dell'ambiente GitHub `produzione` |
| `BACKUP_ATTIVO`, `PULIZIA_ATTIVA` | variabili | accendono backup e pulizia giornalieri | **utente**, quando il database è collegato | variabili **del repository** (non dell'ambiente): `si` |
| `PG_VERSIONE` | variabile (facoltativa) | backup | utente | variabile del repository: versione principale del server (predefinita 17) |
| `TEST_DATABASE_URL` | variabile | prove con il database | CI (servizio Postgres) o chi lancia le prove | `.github/workflows`, `.env` |
| `DATABASE_URL` | **segreto** | server di sviluppo Node con gli account | chi sviluppa | `.env` locale |
| `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` | locale | `wrangler dev --env sviluppo` | chi sviluppa | variabile del terminale o `.env` |

## 4. Pubblicazione

- Produzione: invariata. Workers Builds esegue `npx wrangler deploy` sul livello principale di `wrangler.jsonc`.
  Wrangler avvisa «Multiple environments are defined … no target environment was specified»: è solo un avviso, si
  pubblica il livello principale. Per toglierlo, nel pannello di Workers Builds il comando può diventare
  `npx wrangler deploy --env=""` (facoltativo).
- Prova senza pubblicare (04/12/2026, wrangler 4.165.0, `npx wrangler@4.165.0 deploy --dry-run --outdir <cartella>`):
  produzione, staging e sviluppo si costruiscono; pacchetto del Worker **215,35 KiB, 54,59 KiB compresso** (prima
  dell'API e di Better Auth; il valore aggiornato è al §6). Dopo l'unione nella linea pubblicata (06/12/2026, wrangler
  4.171.0): tutti e tre si costruiscono, **3.231,58 KiB, 564,44 KiB compresso** (3.245,73 KiB, 568,11 KiB compresso
  dopo l'unione della quarta ondata); binding della produzione `ROOMS`,
  `TABLES`, `LEGHE`, `SCHERMI` (dal 18/12/2026, G26), `ASSETS`, `APP_ENV=produzione`, `ACCOUNTS=spenti` e niente
  altro; lo staging ripete i quattro Durable Object e ha in più `RL_SENSIBILE`, `RL_API` e `TAVOLI_GIURISDIZIONE=eu`.
  Le migrazioni (v1 `Room`, v2 `Table`, v3 `Lega`, v4 `Schermo`) si ereditano dal livello principale; i binding no
  (`test/api/ambienti.test.mjs`). La v4 crea solo una classe nuova: nessun dato esistente cambia (provato con
  `wrangler deploy --dry-run` e `wrangler dev`, non ancora pubblicata).
- **Tavoli in UE, una volta sola** (`07-dati-personali.md` §6): nello **stesso rilascio** che mette `ACCOUNTS=accesi`
  in produzione si aggiunge `"TAVOLI_GIURISDIZIONE": "eu"` alle `vars` del livello principale (una prova di
  `test/api/config.test.mjs` non lascia accendere l'uno senza l'altro). Che cosa succede: i tavoli aperti in quel
  momento **finiscono** (chi si ricollega vede «Tavolo non trovato» e apre un tavolo nuovo: avvisare chi sta
  provando); le partite già finite e ancora in coda le scrive l'allarme dell'oggetto di prima (provato su `wrangler
  dev`). Non si torna indietro senza far finire di nuovo i tavoli aperti. Lo staging ha `eu` da subito.
- Il binding Rate Limiting **non è nel livello principale**: la documentazione di Cloudflare non dice se è disponibile
  nel piano gratuito e la produzione deve restare pubblicabile. Si aggiunge insieme ad `ACCOUNTS=accesi`, quando il
  piano è Workers Paid (serve comunque per l'hash delle password). Finché manca, l'API usa un limitatore in memoria
  (per isolato: protezione debole, accettabile con gli account spenti).

## 5. Hyperdrive senza cache per sessioni, account e statistiche

Hyperdrive può tenere in cache le letture per 60 secondi e **non le invalida dopo una scrittura**. Con la cache una
sessione chiusa resterebbe valida fino a un minuto, un account cancellato sembrerebbe ancora lì, una statistica appena
scritta non si vedrebbe. Quindi:

- il binding `HYPERDRIVE` (l'unico che usa l'API) si crea **sempre** con `--caching-disabled`:
  `npx wrangler hyperdrive create tavolata-staging --caching-disabled --connection-string="postgres://…"`.
  Se una configurazione esiste già con la cache: `npx wrangler hyperdrive update <id> --caching-disabled`;
- controllo sulla configurazione vera: `CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node tools/db/controlla-hyperdrive.mjs`
  (token con il permesso «Hyperdrive: Read»; esce con 1 se una configurazione di `HYPERDRIVE` ha la cache accesa);
- controllo nel repository (`test/api/hyperdrive.test.mjs`, dentro `npm test`): in `wrangler.jsonc` ci sono solo i
  binding `HYPERDRIVE` ed eventualmente `HYPERDRIVE_CLASSIFICHE`; solo `config.js` legge il binding; un binding con
  cache, se servirà per le classifiche (letture pubbliche dove un minuto di ritardo va bene), potrà comparire solo nel
  modulo delle classifiche, mai in sessioni, account, profilo, statistiche;
- nel Worker si apre **un client Postgres per richiesta** (niente pool globale: è Hyperdrive a tenere le connessioni) e
  lo si chiude alla fine della richiesta.

## 6. Provare gli account sul runtime vero dei Workers (`wrangler dev`)

1. Postgres locale con lo schema: `npm run db:locale` (porta 54329) e `npm run db:migrate`.
2. `cp .dev.vars.example .dev.vars`, mettere `AUTH_SECRET` e `CANCELLAZIONI_CHIAVE` (due valori diversi, `openssl rand
   -base64 48`), `ACCOUNTS=accesi`.
3. `npm run build`, poi
   `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE=postgres://tavolata_app_login:sviluppo@127.0.0.1:54329/tavolata npx wrangler dev --env sviluppo`.
4. I codici di 6 cifre si leggono nel terminale (`email-nel-registro`).

Prova fatta il 04/12/2026 (wrangler 4.165.0, Postgres 16 locale, Turnstile con le chiavi di prova e Have I Been Pwned
veri): registrazione, conferma dell'email con il codice, uscita, accesso con email e con nome utente, profilo,
esportazione dei dati, cancellazione dell'account (nessuna riga rimasta), accesso con il codice per un indirizzo
nuovo, consensi chiesti al primo accesso, limite di frequenza del gruppo «sensibile» (429 all'undicesima richiesta nel
minuto). Tempi: accesso con password **~230 ms** in tutto; l'impronta scrypt da sola nel runtime dei Workers
**~190 ms** (mediana di 7, da 175 a 212 ms, su questa macchina condivisa; in Node ~168 ms). Vedi `05-sicurezza.md`.

Pacchetto del Worker con l'API e Better Auth (`wrangler deploy --dry-run`, 04/12/2026): **3.146,50 KiB, 543,99 KiB
compresso** (limite: 3 MB compressi con Workers Free, 10 MB con Workers Paid). Le parti più grandi: zod (~850 KiB non
compresso, comprese le traduzioni dei messaggi), Kysely (~660 KiB), Better Auth (~775 KiB). Avvio misurato con
`wrangler check startup`: **~54 ms** di CPU sulla macchina locale (il limite di Cloudflare è 1 s). Gli account
chiedono **Workers Paid**: un'impronta scrypt costa ~190 ms di CPU, il piano gratuito ne concede 10 ms per richiesta.

Non provati: Hyperdrive vero verso Neon, Cloudflare Email Service vero, Turnstile con chiavi vere, Google e Apple veri.

## 7. Backup, ripristino e pulizia

Due livelli:

1. **Neon** (il fornitore del database) tiene la storia recente e ripristina un momento preciso creando un ramo: è la
   strada più veloce per un errore delle ultime ore. Quanto indietro si può andare dipende dal piano: va guardato nel
   piano scelto.
2. **Il nostro backup giornaliero**: una copia fuori da Neon, cifrata, tenuta 30 giorni in Cloudflare R2. Serve se
   Neon perde i dati, se l'account Neon non è più accessibile, o per andare più indietro della storia di Neon.

### 7.1 Che cosa gira ogni giorno

`.github/workflows/database.yml`, alle 02:17 UTC (e a mano con «Run workflow»):

1. **backup** (`tools/db/backup.sh`): `pg_dump` in formato «custom» **in un flusso** direttamente nella cifratura con
   **age** verso la chiave pubblica: il dump in chiaro **non tocca mai il disco** della macchina di GitHub (passa in
   memoria). Sullo stesso flusso (`tee` e una fifo) `pg_restore --list` legge l'indice, che nel formato custom sta
   all'inizio anche quando l'uscita non è un file, e controlla che ci siano i dati delle tabelle principali. Poi R2
   (`giornalieri/tavolata-AAAAMMGGTHHMMSSZ.dump.age`) e controllo della dimensione arrivata. Nel registro solo nome,
   numero di tabelle, byte e impronta SHA-256: mai il collegamento. Un dump scritto in un flusso non ha nell'indice le
   posizioni dei dati: `pg_restore` li trova leggendo il file in ordine (provato: stesso SQL di un dump scritto su
   file, a parte la riga `\restrict` che cambia a ogni lettura).
2. **pulizia** (`npm run db:pulizia`): account non confermati dopo 1 giorno, senza consensi dopo 7, sessioni e codici
   scaduti, tentativi di accesso dopo 1 giorno, eventi di sicurezza dopo 90 giorni, registro delle cancellazioni dopo
   35 giorni. Gira anche se il backup non è
   riuscito (è una promessa fatta nelle email).

Tutti e due sono **spenti** finché le variabili del repository `BACKUP_ATTIVO` e `PULIZIA_ATTIVA` non valgono `si`.
GitHub fa girare i flussi programmati solo dal **ramo predefinito**; se un giorno fallisce manda un'email a chi ha
cambiato per ultimo la riga `cron` (conviene controllare le notifiche di GitHub). Nei repository pubblici GitHub spegne
i flussi programmati dopo 60 giorni senza attività nel repository: va riacceso a mano.

### 7.2 Da fare una volta (utente)

1. **Chiave**, sul proprio computer: `age-keygen -o tavolata-backup.key`. Il file contiene la chiave **privata**: va
   in un gestore di password e in una seconda copia fuori linea (chiavetta o carta in un posto sicuro). **Senza
   questa chiave i backup non si leggono più**, ed è proprio quello che li protegge. La riga «public key: age1…» va
   nella variabile `BACKUP_CHIAVE_PUBBLICA` (più chiavi separate da spazi: per esempio una seconda persona). Nello
   stesso posto va la copia di `CANCELLAZIONI_CHIAVE` (§3): chi ripristina ha bisogno di tutte e due.
2. **R2** (Cloudflare › R2): un bucket privato, per esempio `tavolata-backup`, con la **giurisdizione UE** (i dati
   restano nell'Unione, come il database a Francoforte; allora `R2_GIURISDIZIONE=eu`); una regola del ciclo di vita
   che **cancella dopo 30 giorni** gli oggetti con il prefisso `giornalieri/`; un token API «Object Read & Write»
   limitato a quel bucket → `R2_ACCESS_KEY_ID` e `R2_SECRET_ACCESS_KEY`.
3. **GitHub** › Settings › Environments: un ambiente `produzione` con «Deployment branches» limitato al ramo
   predefinito; dentro i segreti `BACKUP_DATABASE_URL`, `MIGRATION_DATABASE_URL`, `R2_ACCESS_KEY_ID`,
   `R2_SECRET_ACCESS_KEY`. Variabili del repository: `BACKUP_CHIAVE_PUBBLICA`, `R2_ACCOUNT_ID`, `R2_BUCKET`,
   `R2_GIURISDIZIONE`, poi `BACKUP_ATTIVO=si` e `PULIZIA_ATTIVA=si`.
4. **Prima prova**: Actions › Database › Run workflow. Nel registro: `backup: r2://… · N tabelle · … byte`, poi
   `cancellati: …`. Nel bucket deve comparire il file.
5. **Prova di ripristino** (§7.3) subito dopo la prima volta, poi ogni tre mesi.

### 7.3 Ripristino

Sempre in un database **nuovo e vuoto**, mai sopra quello in uso: `tools/db/ripristina.sh` si rifiuta se il database
di destinazione ha già delle tabelle.

**Le cancellazioni non tornano indietro.** Chi ha cancellato l'account dopo la data del backup è ancora nel backup, ma
non deve tornare in uso. Per questo ogni cancellazione lascia in `deletion_log` l'impronta con chiave dell'id
(`04-modello-dati.md` §3), e il ripristino legge quel registro **dal database in uso**, ricalcola le impronte degli
utenti del backup con `CANCELLAZIONI_CHIAVE` e cancella di nuovo quelli che compaiono, **nella stessa transazione** del
ripristino: o il database ripristinato è completo e senza quegli account, o resta vuoto. Se la chiave non è quella
che ha scritto il registro, il ripristino **si rifiuta** (non salta le cancellazioni in silenzio).

Prima di scegliere la strada:

- **Il database in uso c'è ancora** ma è rovinato (una migrazione sbagliata, un errore, dati cancellati per sbaglio):
  è il caso normale. Si legge il registro da lì (`RIPRISTINO_REGISTRO_URL`). Spesso basta Neon (§7, livello 1).
- **Il database in uso è perso del tutto**: **prima** il ripristino a un momento preciso di Neon (§7, livello 1:
  riporta anche le cancellazioni fatte fino a quel momento). Solo se anche Neon non può, il backup di R2 **senza
  registro**, dichiarato con `RIPRISTINO_SENZA_REGISTRO=si`: gli account cancellati tra l'ultimo backup e la perdita
  (meno di 24 ore) **possono tornare**. Dopo il ripristino si rifanno a mano le richieste di cancellazione ricevute in
  quelle ore (email al contatto per i dati personali, `07-dati-personali.md`) e si cercano nel registro del Worker le
  righe `account-cancellato` di quelle ore per sapere quante erano. È il rischio residuo scritto in `05-sicurezza.md`
  §10.

Passi:

1. Scaricare il file da R2 (pannello di Cloudflare, oppure `aws s3 cp s3://<bucket>/giornalieri/<file> . --endpoint-url
   https://<account>.eu.r2.cloudflarestorage.com`).
2. Database nuovo (su Neon: un database nuovo nello stesso progetto, oppure un progetto nuovo a Francoforte), del
   proprietario dello schema. Su un server nuovo prima i ruoli: `tavolata_owner` (con accesso: proprietario dello
   schema), `tavolata_app` (senza accesso), `tavolata_app_login` (con accesso, membro di `tavolata_app`), con password
   nuove generate. I permessi dell'app tornano dal backup.
3. Ripristino (servono `age`, `node` 22 o più, `pg_restore` e `psql` della versione del server o più nuovi, con `PG_BIN`):

   ```sh
   BACKUP_CHIAVE_PRIVATA=…/tavolata-backup.key \
   RIPRISTINO_DATABASE_URL=postgres://tavolata_owner:…@…/tavolata_nuovo \
   RIPRISTINO_REGISTRO_URL=postgres://tavolata_owner:…@…/tavolata \
   CANCELLAZIONI_CHIAVE=… \
   tools/db/ripristina.sh tavolata-….dump.age
   ```

   (`CANCELLAZIONI_CHIAVE_PRECEDENTE=…` in più se la chiave è stata cambiata da meno di 35 giorni; al posto di
   `RIPRISTINO_REGISTRO_URL`, `RIPRISTINO_SENZA_REGISTRO=si` solo nel caso del database perso.) Decifra, controlla,
   legge il registro, ripristina e cancella di nuovo in **una sola transazione**, e stampa quante righe ci sono e
   quanti account ha cancellato di nuovo (solo numeri, nessun dato personale).
4. `MIGRATION_DATABASE_URL=… npm run db:status`: le migrazioni risultano fatte. Poi `npm run db:pulizia` sullo stesso
   database (toglie di nuovo anche gli account mai confermati che il backup aveva ancora).
5. Solo per un ripristino vero: spostare l'app con `npx wrangler hyperdrive update <id> --caching-disabled
   --connection-string="postgres://tavolata_app_login:…@…/tavolata_nuovo"` (sempre senza cache, §5), poi aggiornare
   i segreti di GitHub (`BACKUP_DATABASE_URL`, `MIGRATION_DATABASE_URL`). Le cancellazioni fatte **mentre** si
   ripristinava sono nel registro del database vecchio e non in quello nuovo: se ce ne sono state (registro del Worker,
   `account-cancellato`), si rilancia il ripristino oppure si rifanno quelle richieste prima di spostare l'app.

Si perde ciò che è successo dopo il backup (fino a un giorno): partite, statistiche, account nuovi. Le cancellazioni
no, nel caso normale.

**Provato in locale il 04/12/2026** (Postgres 16, pg_dump 16.15, age 1.1.1): backup del database di sviluppo in una
cartella (0,23 s, 46 KB cifrati), ripristino in un database nuovo con il registro del database in uso (0,47 s),
`db:status` con le due migrazioni fatte. La prova automatica `test/db/backup.db-test.mjs` (in `npm run test:db`; nella
CI con Postgres 16 e 17 e pg_dump 17, dove non si può saltare): un account cancellato prima del backup, due dopo (uno
con la chiave di prima); il ripristino li cancella di nuovo e **16 tabelle sono uguali riga per riga** al database in
uso, registro compreso; ruolo dell'app che legge e scrive dove deve, aggiunge al registro ma non lo legge, non fa DDL
né modifica le partite; rifiuti: chiave age sbagliata, chiave pubblica non valida, registro mancante, chiave delle
cancellazioni mancante, sbagliata o senza quella di prima, database non vuoto (dopo ogni rifiuto il database resta
vuoto); senza registro dichiarato gli account cancellati dopo il backup tornano (il rischio sopra). Provato a mano che
un errore nelle cancellazioni annulla anche il ripristino (database vuoto). **Non provati**: R2 vero (caricamento con
`aws s3 cp`, giurisdizione UE, regola dei 30 giorni), il flusso su GitHub, Neon (versione 17, collegamento diretto,
ruoli creati su Neon, ripristino a un momento preciso).

## 8. CI e dipendenze

`.github/workflows/prove.yml` a ogni push: prove e build, `npm run test:db` con Postgres 16 e 17, controllo delle
dipendenze (`npm audit`, firme del registro). Dependabot apre ogni settimana le richieste di aggiornamento
(`.github/dependabot.yml`). Dettagli e soglie in `05-sicurezza.md` §11. Per l'utente: accendere in Settings › Code
security gli avvisi e gli aggiornamenti di sicurezza di Dependabot, e (consigliato) rendere obbligatorie le prove
prima di unire sul ramo che pubblica.
