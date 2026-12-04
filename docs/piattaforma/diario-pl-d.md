# Diario di PL-D · piattaforma online (database, API, account, sicurezza, ambienti)

Ramo locale `infra/fondamenta` (da `redesign/base`, `68a5d97`), worktree `/home/user/wt-infra`. Niente push: si unisce
quando lo decide il coordinatore. Una voce per passo: che cosa, file, prove con i numeri, che cosa non è verificato.

| Data | Passo | Che cosa | Prove | Non verificato |
|---|---|---|---|---|
| 04/12/2026 | D0 | Audit in `01-audit.md`: che cosa c'è, che cosa manca, 8 criticità (limite di frequenza assente su `POST /api/tavoli` e WebSocket, codice del tavolo indovinabile, `_headers` forse assenti su `/`, niente CSP/HSTS, nomi nell'HTML controllati: passano tutti da `esc()`) | `npm test` 451 (450 verdi, 1 da fare), nessun codice cambiato | §3.3 (da provare con `wrangler dev` in D3) |
