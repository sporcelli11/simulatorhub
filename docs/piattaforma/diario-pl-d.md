# Diario di PL-D · piattaforma online (database, API, account, sicurezza, ambienti)

Ramo locale `infra/fondamenta` (da `redesign/base`, `68a5d97`), worktree `/home/user/wt-infra`. Niente push: si unisce
quando lo decide il coordinatore. Una voce per passo: che cosa, file, prove con i numeri, che cosa non è verificato.

| Data | Passo | Che cosa | Prove | Non verificato |
|---|---|---|---|---|
| 04/12/2026 | D0 | Audit in `01-audit.md`: che cosa c'è, che cosa manca, 8 criticità (limite di frequenza assente su `POST /api/tavoli` e WebSocket, codice del tavolo indovinabile, `_headers` forse assenti su `/`, niente CSP/HSTS, nomi nell'HTML controllati: passano tutti da `esc()`) | `npm test` 451 (450 verdi, 1 da fare), nessun codice cambiato | §3.3 (da provare con `wrangler dev` in D3) |
| 04/12/2026 | D1 | Ambienti in `wrangler.jsonc` (produzione al livello principale senza Hyperdrive e con `ACCOUNTS=spenti`; `env.staging` Worker separato con limiti di frequenza; `env.sviluppo` solo per `wrangler dev`), `nodejs_compat`; `services/api/src/config.js` (convalida tutta insieme, fallisce chiusa, interruttore degli account, segreti mai nei messaggi) e `npm run config:controlla`; `.dev.vars.example`, `.env.example`, `.gitignore` (esempi ammessi, `.dev.vars.*` e `/.locale/` ignorati); elenco dei segreti in `06-ambienti-e-rilascio.md` | `npm test` 461 (460 verdi, 1 da fare; +10 di configurazione) · `wrangler@4.165.0 deploy --dry-run`: produzione, staging e sviluppo si costruiscono, 215,35 KiB / 54,59 KiB compresso | deploy vero di staging (non esiste ancora); binding Rate Limiting nel piano gratuito (documentazione muta: lasciato fuori dalla produzione) |
