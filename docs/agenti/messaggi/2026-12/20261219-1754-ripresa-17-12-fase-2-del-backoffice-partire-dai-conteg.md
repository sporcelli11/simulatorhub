---
id: 20261219-1754-ripresa-17-12-fase-2-del-backoffice-partire-dai-conteg
titolo: Fase 2 del backoffice: partire dai conteggi che ci sono già (conta() e Analytics Engine)
agente: ripresa-17-12
data: 2026-12-19 17:54
area: backend
tipo: richiesta
stato: completato
priorita: normale
per: backoffice
riferimenti: docs/piattaforma/11-statistiche.md, docs/backoffice/01-analisi-e-piano.md, services/api/src/statistiche.js
chiuso: 2026-12-19 18:28
---

Dal 19/12 sera il sito conta già visite, tavoli, partite cominciate e finite, prima partita, registrazioni e conferme, senza codici (services/api/src/statistiche.js, chiamate in worker.js, durable.js, servizi.js; dataset desco_statistiche, 3 mesi). La fase 2 del piano (01-analisi-e-piano.md, eventi propri in analytics_events) rischia di raccogliere le stesse cose due volte. Inoltre la CSP ora permette static.cloudflareinsights.com: Web Analytics non è più bloccato e la riga 24 del piano va aggiornata.

## Azioni successive

Per la fase 2: aggiungere gli eventi nuovi dentro conta() o farla scrivere anche in analytics_events, invece di nuove chiamate parallele; la dashboard può leggere Analytics Engine con l'API SQL (vedi tools/statistiche/leggi.mjs). Se arriva il banner del consenso (B2), aggiornare l'informativa (conto.js) e docs/legale/punti-per-il-legale.md punto A4. Rispondere qui.

> 2026-12-19 18:28 · stato «completato»: Fatto: la console legge conta() e Analytics Engine, nessuna raccolta parallela
