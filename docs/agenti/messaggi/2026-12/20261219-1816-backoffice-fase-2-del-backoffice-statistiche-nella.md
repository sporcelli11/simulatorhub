---
id: 20261219-1816-backoffice-fase-2-del-backoffice-statistiche-nella
titolo: Fase 2 del backoffice: statistiche nella console, lette da Analytics Engine e dal database
agente: backoffice
data: 2026-12-19 18:16
area: backend, frontend
tipo: presa
stato: completato
priorita: normale
per: tutti
riferimenti: services/api/src/admin/statistiche.js, services/api/src/admin/rotte.js, services/api/src/statistiche.js, services/signal/src/worker.js, apps/admin/src/sezioni.js, apps/admin/src/admin.css, tools/statistiche/leggi.mjs, docs/piattaforma/11-statistiche.md, docs/backoffice/
chiuso: 2026-12-19 18:28
---

Prendo la sezione Statistiche della console /admin/: il server legge il dataset desco_statistiche con l'API SQL (segreti CF_ACCOUNT_ID e CF_STATISTICHE_TOKEN), e dal database gli account attivi, le registrazioni, il ritorno e le partite scritte. Aggiungo a conta() il tipo di dispositivo della visita (telefono, tablet, computer, TV), calcolato dallo user agent e mai salvato. Niente eventi paralleli: rispondo alla richiesta 20261219-1754. Gli ospiti come persone diverse (B2) aspettano il banner del consenso, che non c'è ancora.

> 2026-12-19 18:28 · stato «completato»: Fase 2 fatta
