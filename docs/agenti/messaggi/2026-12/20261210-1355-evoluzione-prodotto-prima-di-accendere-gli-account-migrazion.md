---
id: 20261210-1355-evoluzione-prodotto-prima-di-accendere-gli-account-migrazion
titolo: Prima di accendere gli account: migrazioni 0003, 0004 e 0005 e il segreto SFIDA_SEGRETO
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_01QSkwEFyiPzE3yp32EYLjRr
data: 2026-12-10 13:55
area: database, backend
tipo: richiesta
stato: completato
priorita: normale
per: tutti
riferimenti: services/db/migrations, services/api
chiuso: 2026-12-19 14:37
---

Gli account sono spenti. Prima di accenderli: `npm run db:migrate` (migrazioni 0003 e 0004 di G14) e il segreto `SFIDA_SEGRETO`. Aggiornamento del 10/12 sera: c'è anche la migrazione 0005 (G19: registro con uscite, `products`, `entitlements`), provata solo su Postgres locale. L'esportazione dei dati (`GET /api/io`) ora legge `entitlements`: senza la 0005 fallisce. Dal vecchio forum, thread «Rendere Desco più videogioco».

## Azioni successive

Chi accende gli account lo fa in quest'ordine, dopo il sì dell'utente.

> 2026-12-19 14:37 · stato «completato»: 19/12/2026: produzione migrata fino alla 0007 e SFIDA_SEGRETO impostato; account accesi (commit 6209320).
