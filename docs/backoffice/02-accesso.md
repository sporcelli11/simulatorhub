# Backoffice · fase 1: accesso con passkey

Stato: fatta sul ramo `claude/project-thread-9crsjx` (19/12/2026), da unire con una PR. Piano generale:
[`01-analisi-e-piano.md`](01-analisi-e-piano.md).

## Che cosa c'è

| Pezzo | Dove |
|---|---|
| Tabelle `admin_users`, `admin_passkeys`, `admin_challenges`, `admin_sessions`, `admin_audit` | `services/db/migrations/0008_backoffice.js` |
| Sessione, cookie, registro, tentativi | `services/api/src/admin/sessione.js` |
| Passkey (WebAuthn, `@simplewebauthn/server`) | `services/api/src/admin/passkey.js` |
| Rotte `/api/admin/*` | `services/api/src/admin/rotte.js` |
| Permesso `amministrazione` (mai dato da un ruolo dei giocatori) | `services/api/src/permessi.js`, controllo in `router.js` |
| Pagina `/admin/` (Panoramica, Registro, Sicurezza; le altre sezioni spente con la loro fase) | `apps/admin/` |
| CSP applicata, `noindex`, `no-store` per `/admin/*` | `apps/public/_headers` |
| Pulizia: sfide scadute, sessioni finite da 30 giorni, registro oltre 24 mesi | `services/db/src/pulizia.js` |
| Migrazioni in produzione da GitHub (Run workflow › azione «migra») | `.github/workflows/database.yml` |

## Regole di sicurezza (e dove si provano)

- Solo passkey con verifica dell'utente; sfide da 5 minuti, una volta sola; origine e RP ID = `AUTH_URL`;
  contatore contro le passkey clonate. Prove: `test/db/backoffice.db-test.mjs` (firma su un'altra sfida, sfida
  riusata, altro sito, contatore indietro, dispositivo senza verifica, passkey sconosciuta).
- Nessuna registrazione pubblica: la prima passkey solo con `BACKOFFICE_CHIAVE` (segreto del Worker, almeno 32
  caratteri a caso), 5 tentativi sbagliati l'ora per rete, poi un'ora di attesa. Le altre passkey solo da dentro,
  con una conferma della passkey negli ultimi 5 minuti. L'ultima passkey non si toglie.
- Cookie `__Host-desco-admin` (HttpOnly, Secure, SameSite=Strict); nel database solo l'impronta del token; scadenza a
  30 minuti senza uso e 8 ore in tutto; vale solo con lo stesso browser; si chiude da «Esci» o dall'elenco «Accessi».
- CSRF: origine controllata dal router + SameSite=Strict + intestazione `x-desco-admin: 1` sulle richieste che cambiano.
- Gli account dei giocatori, anche con il ruolo «amministratore», non entrano (prova dedicata).
- Registro `admin_audit`: ogni accesso, uscita, conferma, passkey, sessione, esportazione, anche se rifiutata. L'app
  può solo aggiungere (UPDATE e DELETE negati dal database).
- Recupero (passkey perse): nuovo valore di `BACKOFFICE_CHIAVE` in Cloudflare, poi «Attiva la console» di nuovo; le
  passkey vecchie si tolgono da «Sicurezza». Nessun codice per email.

## Come si accende in produzione (passi di Sergio)

0. Il ramo si unisce al ramo pubblicato (il sito si aggiorna da solo). Finché la migrazione 0008 non c'è, `/admin/`
   risponde con un errore e il resto del sito non cambia; la pulizia notturna salta le tabelle che mancano.
1. GitHub › Actions › «Database» › Run workflow › azione **migra** (porta il database alla 0008). L'azione esiste
   solo dopo che il flusso aggiornato è arrivato su `main`.
2. Cloudflare › Workers › `simulatorhub` › Impostazioni › Variabili e segreti › aggiungi il segreto
   **`BACKOFFICE_CHIAVE`** (almeno 32 caratteri a caso; tienilo in un posto sicuro).
3. Apri `https://desco.games/admin/`, scrivi la chiave, crea la passkey (impronta, volto o PIN). Poi aggiungi una
   seconda passkey da un altro dispositivo, in «Sicurezza», per non restare chiuso fuori.

## Come si prova

- `node --test test/api/admin.test.mjs test/api/router.test.mjs` (senza database)
- `TEST_DATABASE_URL=… npm run test:db` (65 prove, 8 della console)
- `wrangler dev --env sviluppo` con `.dev.vars` (ACCOUNTS=accesi, BACKOFFICE_CHIAVE) e
  `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` verso il Postgres locale: il giro dentro workerd
- `npm run build`, poi `TEST_DATABASE_URL=… node tools/e2e/admin-console.mjs` (Chromium con una passkey virtuale:
  attivazione, panoramica, ricerca, registro, sicurezza, uscita e rientro, nessuna violazione della CSP)

## Non verificato

- Passkey vere su telefono e computer di Sergio (Windows Hello, Android, iPhone): provato solo con l'autenticatore
  virtuale di Chromium e con firme vere in Node.
- Il Worker pubblicato su Cloudflare: provato in locale con `wrangler dev` (workerd, Postgres locale al posto di
  Hyperdrive): attivazione, accesso, panoramica, uscita, rientro e registro rispondono come in Node. Non pubblicato.
