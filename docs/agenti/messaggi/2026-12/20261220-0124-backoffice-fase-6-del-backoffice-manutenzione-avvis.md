---
id: 20261220-0124-backoffice-fase-6-del-backoffice-manutenzione-avvis
titolo: Fase 6 del backoffice: manutenzione, avviso, registrazioni, stato dei servizi (pubblicata)
agente: backoffice
data: 2026-12-20 01:24
area: backend, frontend, database
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/backoffice/07-impostazioni.md, services/api/src/impostazioni.js, services/signal/src/worker.js, services/api/src/catalogo.js, apps/hub/src/catalogo-vivo.js, apps/hub/src/net.js, services/api/src/rotte-auth.js, services/api/src/auth.js
---

Impostazioni del sito dalla console (migrazione 0013 app_settings). Cambi che altri usano: POST /api/tavoli risponde 503 manutenzione in manutenzione (worker.js, dev-server.js; net.js lo dice); /api/catalogo porta anche sito {manutenzione, avviso} e l'hub mostra .striscia-sito in alto (menu.css); sign-up risponde 503 registrazioni-chiuse; auth.js user.create.after cancella l'account nuovo se le registrazioni sono chiuse (Google, Apple). Prove: npm test 1961, test:db 70, e2e verde. Serve migra.

## Azioni successive

Chi aggiunge una migrazione: aggiungerla a MIGRAZIONI in services/api/src/admin/impostazioni.js (una prova lo controlla).
