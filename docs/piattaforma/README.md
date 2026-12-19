# Piattaforma online di Desco

Le fondamenta per portare Desco online con gli account: database PostgreSQL, API, accessi (password, codice via
email, Google, Apple), sicurezza, ambienti, backup. Lavoro di PL-D sul ramo **`infra/fondamenta`** (04/12/2026).

**Stato al 06/12/2026**: **unita nella linea pubblicata, con gli account spenti** (decisione G13: «Unisci la
piattaforma, prima in prova»; ramo `ci/piattaforma`, unione di `infra/fondamenta` sopra `f5a14ec`). Il sito di produzione
funziona come prima: `ACCOUNTS=spenti`, nessun database collegato, nessun binding verso risorse da creare nell'account
(prova in `test/api/ambienti.test.mjs`), quindi il deploy automatico di Workers Builds non può fallire per una risorsa
mancante. In produzione si aggiungono solo l'API con gli account spenti (`/api/stato`, `/api/csp`), le intestazioni di
sicurezza e la Content-Security-Policy **in sola segnalazione** (nessuna violazione sulle pagine dell'hub:
`tools/sicurezza/csp-prova.mjs`). **Lo staging è in prova**: un Worker a parte (`simulatorhub-staging`, `env.staging`)
che l'utente pubblica e prova per primo, prima senza account e poi con gli account (`09-passi-dell-utente.md`). Nessuna
schermata di accesso è fatta: c'è il contratto per farle (`08-api.md`).

## Documenti

| | Documento | Per chi | Che cosa |
|---|---|---|---|
| 01 | [`01-audit.md`](01-audit.md) | chi lavora al codice | audit di partenza: che cosa c'era, che cosa mancava, criticità |
| 02 | [`02-scelte.md`](02-scelte.md) | tutti | decisioni dell'utente (G10) e scelte tecniche, con il perché; avvisi di Better Auth; come restiamo aggiornati |
| 03 | [`03-architettura.md`](03-architettura.md) | chi lavora al codice | i pezzi e come si parlano; dove stanno i dati; come cresce |
| 04 | [`04-modello-dati.md`](04-modello-dati.md) | chi lavora al codice | tabelle, ruoli del database, cancellazioni, migrazioni |
| 05 | [`05-sicurezza.md`](05-sicurezza.md) | tutti | password, codici, sessioni, collegamenti, API, risultati, backup, dipendenze; **non verificato e rischi aperti** (§10) |
| 06 | [`06-ambienti-e-rilascio.md`](06-ambienti-e-rilascio.md) | chi pubblica | sviluppo, staging, produzione; variabili e segreti; Hyperdrive senza cache; backup, **ripristino**, pulizia |
| 07 | [`07-dati-personali.md`](07-dati-personali.md) | utente, legale | che dati, perché, per quanto; diritti; fornitori; punti aperti |
| 08 | [`08-api.md`](08-api.md) | chi fa le pagine | contratto dell'API: rotte, corpi, risposte, errori, giri di accesso |
| 09 | [`09-passi-dell-utente.md`](09-passi-dell-utente.md) | utente | che cosa deve fare l'utente per accendere gli account, passo per passo |
| 11 | [`11-statistiche.md`](11-statistiche.md) | utente, chi fa le pagine | che cosa si conta, senza dati personali; come si leggono i numeri |
| 12 | [`12-fornitori-e-spegnimento.md`](12-fornitori-e-spegnimento.md) | utente, coordinatore | **registro dei fornitori** (una riga per servizio e risorsa) e **piano di spegnimento**, da eseguire solo se Sergio chiede di spegnere Desco (G28). Chi aggiunge un fornitore aggiunge la sua riga nello stesso commit |
| | [`ricerca-2026-12-04.md`](ricerca-2026-12-04.md) | tutti | ricerca con le fonti: accessi, autenticazione, database, sicurezza, email, GDPR |
| | [`diario-pl-d.md`](diario-pl-d.md) | coordinatore | una riga per passo: che cosa, prove con i numeri, che cosa non è verificato |

## Passi fatti (ramo `infra/fondamenta`, poi unito in `ci/piattaforma`)

| Passo | Commit | Che cosa |
|---|---|---|
| D0 | `a93904f` | audit |
| D1 | `f4eb2af` | ambienti, configurazione che fallisce chiusa, interruttore degli account |
| D2 | `16a236f` | PostgreSQL: schema, ruoli, migrazioni, Postgres locale, prove con il database |
| D3 | `5cf2214`, `20d6439` | API (router, permessi, limiti, Origin, convalida, errori), intestazioni, CSP in sola segnalazione |
| D4 | `8242d4c`, `aa7c751`, `22415ab` | account con Better Auth, presa di possesso degli account non confermati, email dei codici |
| D5 | `6dd3f78`, `fe83198`, `6ff6cb2` | risultati scritti solo dal tavolo; id casuale, sessione e consensi controllati per ogni posto |
| D6 | `1c5898e`, `26b2dbf` | CI con Postgres 16 e 17, controllo delle dipendenze, Dependabot, backup cifrato, pulizia, registro delle cancellazioni |
| D7 | `953d9ad` | documenti: scelte, architettura, dati personali, API, passi dell'utente, revisione di 04, 05, 06 |
| seguiti | `65ffa25` … `5365f5e` | backup in un flusso, Durable Object in UE, password da 15, cambio dell'email (diario) |
| unione | `94d3494` | `infra/fondamenta` unita nella linea pubblicata (conflitti e soluzioni nel diario) |
| dopo l'unione | `69fb206`, `db60e80`, `1e54f0c`, `ec98d92`, `6e5b516` | leghe anche in staging e sviluppo; «il tavolo c'è ancora?» nella giurisdizione; CSP senza segnalazioni; intestazioni di `_headers` anche nel server di sviluppo, con `TAVOLATA_CSP=applica` per le prove nel browser |
| quarta ondata | (unione di `claude/vibrant-cerf-nvguw5`, 791ae96) | rete2, cucu-giro e sostituto della linea pubblicata uniti nel ramo; un conflitto in `services/table/src/table.js` (diario) |

## Prove

```sh
npm test                    # senza database: 998 (997 verdi, 1 da fare) al 06/12/2026, dopo l'unione della quarta ondata
npm run db:locale -- avvia  # Postgres locale sulla porta 54329
TEST_DATABASE_URL=postgres://postgres:sviluppo@127.0.0.1:54329/postgres npm run test:db   # 46 su 46 al 06/12/2026
npx wrangler deploy --dry-run --outdir /tmp/wr               # produzione: si costruisce senza Cloudflare
npx wrangler deploy --dry-run --env staging --outdir /tmp/wr # staging
node tools/sicurezza/csp-prova.mjs [--applica] [--url https://…]   # CSP nel browser (anche sullo staging)
TAVOLATA_CSP=applica node tools/e2e/hub-tavolo.mjs              # le prove nel browser con la CSP applicata
```

Provato: Node (tutte le prove), runtime dei Workers con `wrangler dev` e Hyperdrive verso il Postgres locale
(registrazione, conferma, accessi, profilo, esportazione, cancellazione con il registro, partita con l'account),
browser Chromium (CSP sulle pagine), backup e ripristino in locale. **Non provato**: Neon, Hyperdrive vero, R2, il
flusso di GitHub, Cloudflare Email Service, Turnstile vero, Google e Apple veri, Safari e iPhone, CPU vera su
Cloudflare. Elenco completo in `05-sicurezza.md` §10.

## Da decidere prima di accendere gli account

- **Posto preso da un altro telefono o giocato dal computer** (linea pubblicata: codice del posto, «Computer al posto
  di chi manca»). Oggi `table.posti` fissa al via chi siede a ogni posto con il suo account, e a fine partita la partita
  va nel database per quell'account anche se il posto è passato a un altro telefono (`passaPosto`) o l'ha giocato in
  parte il computer. Le leghe tra amici lo segnano (`sostituito`); il database no. Va scelto prima degli account
  sullo staging (per esempio: niente risultato per quel posto, oppure un segno come nelle leghe). Con gli account spenti
  non cambia niente.

## Prossimi passi

1. **Prova dello staging senza account** (utente, gratis): `09-passi-dell-utente.md` §A.
2. **Account sullo staging** (utente, poi agente): `09-passi-dell-utente.md` §B, con le schermate di accesso da fare
   sul contratto di `08-api.md`.
3. **Produzione con gli account**: solo dopo la prova sullo staging e il via dell'utente (§C).

### Lega Desco: dopo gli account sullo staging

La Lega Desco (lega pubblica con l'abbinamento automatico, `docs/gaming-hub/leghe/01-progetto.md` §5; regole già in
`packages/leghe/src/pubblica.js` e `rating.js`) **non si costruisce adesso**: chiede l'account, e l'account si prova
prima sullo staging. Ordine:

1. account accesi sullo staging e provati (09 §B), compresa la scrittura dei risultati dal tavolo (`match_players`,
   `user_game_stats`);
2. **abbinamento automatico**: una coda per gioco e formato che forma i tavoli (un Durable Object per coda), solo per
   chi ha l'account confermato; oggi si gioca solo con chi si invita;
3. il Durable Object del **girone settimanale** (riceve i risultati dai tavoli abbinati, da Durable Object a Durable
   Object come le leghe tra amici) e nel database le tabelle di stagioni, gironi, divisioni e livello nascosto, con una
   migrazione `0003` e i privilegi del ruolo dell'app;
4. i Durable Object delle leghe nella giurisdizione UE come i tavoli (oggi le leghe tra amici sono globali: hanno solo
   l'impronta della chiave del dispositivo e i nomi scelti, nessun account);
5. limiti per account (leghe create, partite al giorno) con i binding Rate Limiting (oggi solo nello staging);
6. le pagine: il tuo girone, la tua divisione (metalli, G13), la fascia per gioco, «Lascia la Lega», nome nascosto
   nelle classifiche; poi la stessa prova sullo staging prima della produzione.
