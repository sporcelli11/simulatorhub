# Piattaforma online · 04 · Modello dei dati

Stato: D2, aggiornato in D4, D5, D6 (registro delle cancellazioni); riletto in D7.

Database: **PostgreSQL 16 o successivo** (provato su 16 in locale; la CI è pronta per 16 e 17, non ancora girata su
GitHub; `compose.yaml` usa il 17). Schema in
`services/db/migrations/` (Kysely Migrator), comandi in `services/db/src/cli.js`. Lo **stato delle partite in corso
non è qui**: vive nei Durable Object dei tavoli come oggi. Qui stanno account, profili, risultati, statistiche,
consensi, eventi di sicurezza e il registro delle cancellazioni.

**Gli ospiti non creano righe.** Si gioca senza account come oggi; una partita si scrive nel database solo se almeno
un posto è di un utente registrato (vedi §4).

## 1. Ruoli del database (privilegio minimo)

| Ruolo | Che cosa può fare | Chi lo usa |
|---|---|---|
| proprietario (`tavolata_owner` in locale; in Neon il proprietario del database) | crea e cambia le tabelle (migrazioni), pulizia, backup | `npm run db:migrate`, CI, flusso di manutenzione: `MIGRATION_DATABASE_URL` |
| `tavolata_app` (gruppo, `NOLOGIN`) | solo i privilegi elencati sotto, tabella per tabella; **niente DDL, niente TRUNCATE, niente GRANT** | nessuno direttamente |
| utente dell'app (`tavolata_app_login`, membro di `tavolata_app`) | eredita `tavolata_app` | il Worker tramite Hyperdrive, il server di sviluppo (`DATABASE_URL`) |

Privilegi di `tavolata_app`:

| Tabelle | Privilegi |
|---|---|
| `users`, `sessions`, `auth_accounts`, `verifications`, `profiles`, `consents`, `login_throttle` | SELECT, INSERT, UPDATE, DELETE |
| `user_roles` | SELECT, INSERT, DELETE |
| `user_game_stats` | SELECT, INSERT, UPDATE |
| `matches`, `match_players`, `security_events` | SELECT, INSERT (un risultato **non si riscrive** e un evento non si cancella dall'app) |
| `roles`, `games` | SELECT |
| `deletion_log` | solo INSERT (l'app aggiunge una riga quando un utente cancella l'account; non la legge, non la cambia) |
| `kysely_migration*` | nessuno |

Prova: `test/db/schema.db-test.mjs` («ruolo dell'app») tenta CREATE/DROP/ALTER/TRUNCATE/CREATE ROLE, la riscrittura
dei risultati e la lettura delle tabelle delle migrazioni, e controlla che **ogni** tabella abbia privilegi espliciti,
almeno la lettura o la sola aggiunta (una migrazione nuova che li dimentica fa fallire la prova).

## 2. Tabelle

Nomi in inglese, minuscoli con trattino basso (nessuna virgoletta in SQL); ogni tabella ha un commento in italiano nel
database (`\dt+` in psql). Tempi sempre `timestamptz`.

### 2.1 Accesso (tabelle di Better Auth con nomi nostri)

| Tabella (Better Auth) | Che cosa | Colonne principali | Note |
|---|---|---|---|
| `users` («user») | un utente registrato | `id`, `name`, `email` (minuscola, unica), `email_verified`, `username` (unico, `[a-z0-9_.]{3,20}`), `display_username`, `image` | `name` è il nome che arriva dalla registrazione o dal provider (solo il nome di battesimo, vedi `auth.js`); il nome mostrato al tavolo è in `profiles` |
| `sessions` («session») | una sessione aperta | `user_id`, `token` (unico), `expires_at`, `user_agent` | `ip_address` resta vuoto: non registriamo l'IP |
| `auth_accounts` («account») | un modo di entrare | `user_id`, `provider_id` (`credential`, `google`, `apple`), `account_id`, `password` (solo impronta scrypt, solo per `credential`), token del provider (cifrati) | unico `(provider_id, account_id)` |
| `verifications` («verification») | codici a scadenza | `identifier`, `value`, `expires_at` | codici via email (conferma, accesso, nuova password, cambio dell'email: l'identificativo contiene l'email, o l'id e il nuovo indirizzo), stato dei ritorni OAuth |

Corrispondenza dei campi di Better Auth (camelCase) con le colonne: `SCHEMA_AUTH` in `services/api/src/auth.js`.

### 2.2 Profilo e ruoli

| Tabella | Che cosa | Colonne | Vincoli |
|---|---|---|---|
| `profiles` | profilo visibile, uno per utente | `display_name` (1-16 caratteri, niente `<` `>` né caratteri di controllo: come i nomi al tavolo), `avatar` (id da una lista nel codice), `language` (`it`, `en`), `preferences` (jsonb) | `preferences` è un oggetto di al più 4 KB |
| `roles` | ruoli in più | `id`, `description` | oggi `moderatore`, `amministratore` |
| `user_roles` | chi ha un ruolo in più | `user_id`, `role_id`, `granted_at`, `granted_by` | il ruolo base «utente» è implicito per chi ha una sessione; i permessi dei ruoli sono nel codice (`services/api/src/permessi.js`) |

### 2.3 Giochi, partite, statistiche

| Tabella | Che cosa | Colonne | Vincoli |
|---|---|---|---|
| `games` | catalogo | `id`, `name`, `status` (`gioca`, `presto`, `ritirato`) | copiato da `games/catalog.js` dopo ogni migrazione (`npm run db:giochi`); un gioco tolto diventa `ritirato`, non si cancella |
| `matches` | una partita finita | `id` (32 cifre esadecimali, casuale: lo decide il tavolo al via; non dipende dal seme, che non va nel database), `game_id`, `options` (jsonb ≤ 2 KB), `seats`, `moves`, `ranked`, `started_at`, `ended_at`, `recorded_at` | `ended_at ≥ started_at`; il gioco deve esistere |
| `match_players` | un posto della partita | `match_id`, `seat`, `kind` (`utente`, `ospite`, `computer`), `user_id`, `bot_level`, `team`, `outcome` (`vinto`, `perso`, `pari`), `points` | un ospite o un computer non ha utente; un computer ha sempre il livello; **uno stesso utente al più su un posto** per partita |
| `user_game_stats` | statistiche per utente e gioco | `played`, `won`, `lost`, `drawn`, `points_total`, `last_played_at` | tutti ≥ 0, `won + lost + drawn ≤ played` |

Nessun nome di ospite e nessun codice del tavolo nel database: non servono ai risultati.

### 2.4 Consensi, sicurezza, tentativi di accesso, cancellazioni

| Tabella | Che cosa | Colonne | Note |
|---|---|---|---|
| `consents` | informativa letta, termini accettati, età dichiarata | `kind` (`privacy`, `termini`, `eta_minima`), `version`, `accepted_at`, `withdrawn_at` | per l'età si registra **solo la dichiarazione** «ho almeno 14 anni», non la data di nascita; una riga per tipo e versione |
| `security_events` | accessi, blocchi, cancellazioni… | `kind`, `user_id`, `ip_hash`, `detail` (jsonb ≤ 1 KB), `occurred_at` | IP **mai in chiaro**: impronta con chiave segreta della rete ridotta (/24 per IPv4, /48 per IPv6), 32 cifre esadecimali; si cancellano dopo 90 giorni |
| `login_throttle` | errori di accesso per account | `key_hash` (impronta con chiave dell'email o del nome utente), `failures`, `window_started_at`, `locked_until` | blocco temporaneo dopo troppi errori; righe vecchie cancellate dalla pulizia |
| `deletion_log` | account cancellati su richiesta (migrazione 0002) | `user_hmac` (impronta HMAC-SHA-256 dell'id dell'utente, 64 cifre esadecimali), `key_id` (contrassegno della chiave, 16 cifre: dice quale chiave, non la rivela), `deleted_at` | **nient'altro**: niente email, niente nome. La chiave (`CANCELLAZIONI_CHIAVE`) è un segreto del Worker, non sta nel database né nei backup. Serve solo a cancellare di nuovo questi account se si ripristina un backup (§3). Si cancella dopo 35 giorni (i backup durano 30) |

## 3. Cancellazioni

Cancellare un utente (`DELETE FROM users`, fatto da `DELETE /api/io`) porta via **tutti i suoi dati personali** in
cascata: sessioni, modi di entrare, profilo, ruoli, consensi, statistiche. Restano, senza di lui:

- i suoi **posti nelle partite**: `match_players.user_id` diventa vuoto, esito e punti restano (le partite degli
  altri non cambiano);
- gli **eventi di sicurezza**: `user_id` vuoto, poi cancellati entro 90 giorni;
- `user_roles.granted_by` di ruoli che aveva dato ad altri: vuoto.

Nella stessa transazione si scrive una riga in `deletion_log` (impronta con chiave dell'id e data). Un dato cancellato
può restare in un backup finché il backup scade (30 giorni), ma **non deve tornare in uso**: se si ripristina un backup,
`tools/db/ripristina.sh` legge il registro dal database in uso, ricalcola le impronte degli utenti del backup e cancella
di nuovo quelli che compaiono, nella stessa transazione del ripristino (06 §7). Con una chiave sbagliata il ripristino
si rifiuta.

Gli account tolti dalla **pulizia** (mai confermati dopo un giorno, senza consensi dopo una settimana) non vanno nel
registro: non sono richieste dell'utente, e se un ripristino li riportasse la pulizia del giorno dopo li toglierebbe di
nuovo (stesse condizioni).

Prove: `test/db/schema.db-test.mjs` («cancellare un utente…», con il ruolo dell'app), `test/db/auth.db-test.mjs`
(«cancellazione…»: la riga del registro è quella attesa), `test/db/backup.db-test.mjs` (utenti cancellati dopo il
backup che non tornano).

## 4. Chi scrive che cosa

| Dati | Chi li scrive | Mai |
|---|---|---|
| utenti, sessioni, modi di entrare, verifiche | Better Auth (API `/api/auth/*`) | il client direttamente |
| profilo, consensi | API `/api/io/*` (dati convalidati) | |
| partite, posti, statistiche | **il tavolo** (Durable Object) a fine partita, dopo aver rigiocato la partita dal seme e dalle mosse, in una transazione; scrivere due volte la stessa partita non cambia nulla; solo per gli account **confermati**, con i consensi dei testi di oggi e con la sessione dell'apertura del tavolo ancora aperta (gli altri come ospiti); Scala 40 senza punti nelle statistiche (i suoi punti sono penalità). Dettagli in `05-sicurezza.md` §8 | un client: non esiste un'API per mandare risultati |
| eventi di sicurezza | API (accessi, blocchi, cancellazioni) | |
| registro delle cancellazioni | API (`DELETE /api/io`), nella transazione che cancella l'utente; il ripristino ci aggiunge le righe del database in uso | |
| catalogo dei giochi | `npm run db:migrate` / `db:giochi` dal codice | |
| pulizia | `npm run db:pulizia` (flusso di manutenzione, ogni giorno) | |

## 5. Migrazioni

- `npm run db:migrate` (porta all'ultima e ricopia i giochi) · `npm run db:status` · `npm run db:indietro -- --sono-sicuro`
  (solo `APP_ENV=sviluppo` o `prova`) · `npm run db:pulizia`.
- Migrazioni: `0001_schema_iniziale` (tutto lo schema), `0002_registro_cancellazioni` (`deletion_log`).
- Ogni migrazione è in una transazione; Kysely impedisce due migrazioni insieme.
- Regole per le prossime: compatibili all'indietro con il codice già pubblicato (prima si aggiunge, poi si usa, poi
  si toglie), privilegi espliciti per `tavolata_app` su ogni tabella nuova, `down` solo per lo sviluppo.
- Prove: `npm run test:db` (serve `TEST_DATABASE_URL`): su → giù → su ripetibile, vincoli, cascata, privilegi.
