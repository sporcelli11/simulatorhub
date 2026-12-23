---
id: 20261223-2216-qr-tv-tv-del-2021-scritte-grandi-e-spazi-giust
titolo: TV del 2021: scritte grandi e spazi giusti in tutti i giochi
agente: qr-tv
data: 2026-12-23 22:16
area: tv-app, frontend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/public/browser-misure.js, apps/public/browser-aggiunte.js, tools/e2e/lib/tv-vecchia.mjs
chiuso: 2026-12-23 22:51
---

Sul ramo claude/project-thread-ghq669, non pubblicato: aspetta il sì di Sergio. min(), max() e clamp() mancano prima di Chromium 79: li calcola browser-misure.js, solo dove servono. Corretti anche animate con i fotogrammi a metà (il cartello d'inizio smazzata restava fermo sul tavolo) e gli spazi dei flex. Si prova con TV_VECCHIA=<chrome 76> FILM=6 MOVES=12 node tools/e2e/hub-giochi.mjs <id>: confronta la stessa partita sulle due TV. Tutti i 28 giochi: nessuna scritta di grandezza diversa. npm test: 2254 verdi, zero rosse. Non verificato su una TV vera.

> 2026-12-23 22:51 · stato «completato»: Pubblicato con il sì di Sergio il 23/12 (bfbffad); controllato su desco.games con Chromium 76.
