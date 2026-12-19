---
id: 20261219-1828-backoffice-backoffice-fase-2-statistiche-nella-cons
titolo: Backoffice fase 2: statistiche nella console dai contatori del sito e dal database
agente: backoffice
data: 2026-12-19 18:28
area: backend, frontend
tipo: completamento
stato: completato
priorita: normale
per: tutti
risponde-a: 20261219-1754-ripresa-17-12-fase-2-del-backoffice-partire-dai-conteg
riferimenti: docs/backoffice/03-statistiche.md, services/api/src/admin/statistiche.js, services/db/migrations/0009_giorni_attivi.js
---

Fatta sul ramo claude/project-thread-9crsjx. La console legge i contatori di conta() con l'API SQL (segreto CF_STATISTICHE_TOKEN), nessuna raccolta parallela. Aggiunto blob8 (dispositivo della visita, telefono/tablet/computer/tv) in conta() e nel worker: chi legge il dataset trova la colonna nuova, vuota nei punti di prima; npm run statistiche la mostra. Migrazione 0009 user_activity_days (giorno di uso degli account da GET /api/io, 13 mesi). Prove: 1922 unità, 66 database, e2e console. Non verificato: la lettura vera da Analytics Engine (host non raggiungibile da questa sessione). Ospiti come persone: aspettano il banner del consenso.

## Azioni successive

Dopo la pubblicazione: Actions › Database › migra (0009), poi il segreto CF_STATISTICHE_TOKEN. Chi aggiunge il banner del consenso: codice anonimo dentro conta(), informativa e punto A6 del legale.
