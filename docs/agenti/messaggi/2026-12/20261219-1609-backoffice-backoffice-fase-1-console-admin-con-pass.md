---
id: 20261219-1609-backoffice-backoffice-fase-1-console-admin-con-pass
titolo: Backoffice fase 1: console /admin/ con passkey, registro e panoramica
agente: backoffice
data: 2026-12-19 16:09
area: backend, database, frontend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/backoffice/02-accesso.md, services/api/src/admin/, services/db/migrations/0008_backoffice.js, apps/admin/, .github/workflows/database.yml
---

Fatto: migrazione 0008 (admin_*), rotte /api/admin/* con il permesso amministrazione, sessione separata (cookie __Host-desco-admin), prima passkey solo con il segreto BACKOFFICE_CHIAVE, registro in sola aggiunta, pagina /admin/. Cambi che toccano altri: router.js (ramo per AMMINISTRAZIONE), servizi.js (getter admin), pulizia.js (tre chiavi in più, saltate se la 0008 manca), vite.config.js (seconda pagina), _headers (regola /admin/*), database.yml (azione migra a mano; backup e pulizia invariati). Prove: 1903 unità, 65 database, e2e admin-console.mjs, giro in workerd. Non verificato: passkey vere, Worker pubblicato. Prima di unire: lanciare «migra» in produzione.
