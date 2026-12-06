# Piattaforma online di Tavolata

Le fondamenta per portare Tavolata online con gli account: database PostgreSQL, API, accessi (password, codice via
email, Google, Apple), sicurezza, ambienti, backup. Lavoro di PL-D sul ramo **`infra/fondamenta`** (04/12/2026).

**Stato**: codice e prove pronti in locale; **account spenti** nel sito pubblicato. Il ramo **non è unito** e non è
pubblicato: si unisce solo dopo la prova dell'MVP della nuova pelle e il via dell'utente (G10). Poi servono i passi
dell'utente (`09-passi-dell-utente.md`) prima di accendere gli account, prima sullo staging. Nessuna schermata di
accesso è fatta: c'è il contratto per farle (`08-api.md`).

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
| | [`ricerca-2026-12-04.md`](ricerca-2026-12-04.md) | tutti | ricerca con le fonti: accessi, autenticazione, database, sicurezza, email, GDPR |
| | [`diario-pl-d.md`](diario-pl-d.md) | coordinatore | una riga per passo: che cosa, prove con i numeri, che cosa non è verificato |

## Passi fatti (ramo `infra/fondamenta`, solo commit locali)

| Passo | Commit | Che cosa |
|---|---|---|
| D0 | `a93904f` | audit |
| D1 | `f4eb2af` | ambienti, configurazione che fallisce chiusa, interruttore degli account |
| D2 | `16a236f` | PostgreSQL: schema, ruoli, migrazioni, Postgres locale, prove con il database |
| D3 | `5cf2214`, `20d6439` | API (router, permessi, limiti, Origin, convalida, errori), intestazioni, CSP in sola segnalazione |
| D4 | `8242d4c`, `aa7c751`, `22415ab` | account con Better Auth, presa di possesso degli account non confermati, email dei codici |
| D5 | `6dd3f78`, `fe83198`, `6ff6cb2` | risultati scritti solo dal tavolo; id casuale, sessione e consensi controllati per ogni posto |
| D6 | `1c5898e`, `26b2dbf` | CI con Postgres 16 e 17, controllo delle dipendenze, Dependabot, backup cifrato, pulizia, registro delle cancellazioni |
| D7 | (questo) | documenti: scelte, architettura, dati personali, API, passi dell'utente, revisione di 04, 05, 06 |

## Prove

```sh
npm test                    # senza database: 525 (524 verdi, 1 da fare) al 04/12/2026
npm run db:locale -- avvia  # Postgres locale sulla porta 54329
TEST_DATABASE_URL=postgres://postgres:sviluppo@127.0.0.1:54329/postgres npm run test:db   # 40 su 40
```

Provato: Node (tutte le prove), runtime dei Workers con `wrangler dev` e Hyperdrive verso il Postgres locale
(registrazione, conferma, accessi, profilo, esportazione, cancellazione con il registro, partita con l'account),
browser Chromium (CSP sulle pagine), backup e ripristino in locale. **Non provato**: Neon, Hyperdrive vero, R2, il
flusso di GitHub, Cloudflare Email Service, Turnstile vero, Google e Apple veri, Safari e iPhone, CPU vera su
Cloudflare. Elenco completo in `05-sicurezza.md` §10.
