# Piattaforma online · 06 · Ambienti, segreti e rilascio

Stato: D1 (ambienti e configurazione), aggiornato in D4 (account). Le sezioni su migrazioni, backup e monitoraggio si
completano in D6-D7.

## 1. Tre ambienti

| | Sviluppo (locale) | Staging | Produzione |
|---|---|---|---|
| Dove gira | il proprio computer: `npm run dev` (Node) oppure `wrangler dev --env sviluppo` (runtime vero dei Workers) | Worker `simulatorhub-staging` su Cloudflare | Worker `simulatorhub` su Cloudflare |
| Come si pubblica | non si pubblica | `npx wrangler deploy --env staging` (a mano o con una seconda pipeline di Workers Builds) | Workers Builds, a ogni push sul ramo di produzione: `npx wrangler deploy` |
| Configurazione | `.dev.vars` / `.env` (copie degli esempi, ignorate da git) | `env.staging` in `wrangler.jsonc` + segreti dello staging | livello principale di `wrangler.jsonc` + segreti della produzione |
| Database | Postgres locale (`tools/db/pg-locale.sh`, porta 54329) o `compose.yaml` | database di staging (es. un ramo Neon), raggiunto con Hyperdrive | database di produzione (UE), raggiunto con Hyperdrive |
| Durable Object | in memoria (Node) o simulati da `wrangler dev` | propri, separati dalla produzione | quelli di oggi (`Room`, `Table`) |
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
- `ACCOUNTS=accesi`: servono `AUTH_URL`, `AUTH_SECRET` forte, il database (`HYPERDRIVE` nel Worker, `DATABASE_URL`
  in Node), `EMAIL_PROVIDER`, e in staging/produzione anche i limiti di frequenza (`RL_SENSIBILE`, `RL_API`). Se una
  cosa manca o è sbagliata la configurazione non è valida: l'API risponde 503 `configurazione` **senza dire che cosa
  manca** a chi chiama; il dettaglio (mai i valori dei segreti) va nel registro del Worker.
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
| `AUTH_URL` | variabile | account accesi | agente, quando c'è il dominio | `wrangler.jsonc` (`vars` dell'ambiente) |
| `AUTH_SECRET` | **segreto** | account accesi | **utente** | `openssl rand -base64 48`, poi `npx wrangler secret put AUTH_SECRET [--env staging]`; diverso per staging e produzione |
| `HYPERDRIVE` | binding | account accesi | **utente** crea la configurazione, agente la scrive | `npx wrangler hyperdrive create tavolata-prod --caching-disabled --connection-string="postgres://tavolata_app_login:…@…/tavolata"` → id in `wrangler.jsonc` (l'id non è segreto; la password resta in Cloudflare). **Senza cache**: vedi §5 |
| `RL_SENSIBILE`, `RL_API` | binding | staging e produzione con gli account | agente | `ratelimits` in `wrangler.jsonc` (in produzione si aggiungono quando si accendono gli account: vedi §4) |
| `EMAIL_PROVIDER`, `EMAIL_FROM` | variabili | account accesi | agente | `wrangler.jsonc`: `cloudflare` e `Tavolata <noreply@dominio-verificato>` |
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
| `MIGRATION_DATABASE_URL` | **segreto** | migrazioni (CI o terminale) | **utente** | segreto GitHub `MIGRATION_DATABASE_URL` (ambiente GitHub `produzione`/`staging`) o variabile del terminale |
| `BACKUP_DATABASE_URL`, `BACKUP_*` | **segreti** | backup giornaliero | **utente** | segreti GitHub (D6) |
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
  dell'API e di Better Auth; il valore aggiornato è al §6).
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
2. `cp .dev.vars.example .dev.vars`, mettere un `AUTH_SECRET` (`openssl rand -base64 48`), `ACCOUNTS=accesi`.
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
