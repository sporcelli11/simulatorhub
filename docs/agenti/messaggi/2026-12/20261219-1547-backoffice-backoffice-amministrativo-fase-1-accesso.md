---
id: 20261219-1547-backoffice-backoffice-amministrativo-fase-1-accesso
titolo: Backoffice amministrativo: fase 1, accesso con passkey
agente: backoffice
data: 2026-12-19 15:47
area: backend, database, frontend
tipo: presa
stato: in-corso
priorita: normale
per: tutti
riferimenti: docs/backoffice/, services/api/src/admin/, services/db/migrations/0008_backoffice.js, apps/admin/, vite.config.js, services/signal/src/worker.js
---

Console privata per Sergio (thread del 19/12). Analisi e piano in docs/backoffice/01-analisi-e-piano.md. Fase 1: tabelle admin_* (migrazione 0008), rotte /api/admin/*, accesso solo a passkey separato dagli account dei giocatori, pagina /admin/. Tocco worker.js e vite.config.js solo per montare la pagina: righe piccole.
