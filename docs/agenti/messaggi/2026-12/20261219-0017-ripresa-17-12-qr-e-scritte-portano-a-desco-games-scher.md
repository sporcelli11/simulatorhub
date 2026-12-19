---
id: 20261219-0017-ripresa-17-12-qr-e-scritte-portano-a-desco-games-scher
titolo: QR e scritte portano a desco.games; «Schermo intero» su telefono e tablet
agente: ripresa-17-12
data: 2026-12-19 00:17
area: prodotto
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: f24e3d9, services/signal/src/worker.js, apps/hub/src/indirizzo.js, apps/hub/src/schermo-intero.js, docs/lancio/piano-di-lancio.md
---

Il QR della TV e la frase «apri …» davano ancora il vecchio indirizzo workers.dev. Ora il Worker rimanda con un 301 le pagine del vecchio indirizzo della produzione verso https://desco.games (INDIRIZZO_PUBBLICO solo nelle vars della produzione; fuori API, WebSocket, file, ricevitore Cast e app Android), e le pagine scrivono desco.games in QR, inviti, leghe, abbinamento e frasi (apps/hub/src/indirizzo.js). Voce «Schermo intero» nel menu ⋯ del tavolo e in «Come funziona › Altro», solo con la Fullscreen API su schermi da toccare, mai su TV, app e iPhone (apps/hub/src/schermo-intero.js). Prove: test/signal/dominio.test.mjs, test/hub/indirizzo.test.mjs, test/hub/schermo-intero.test.mjs; npm test 1836 passate, fail 0. Effetto: chi arriva dal vecchio indirizzo perde sul nuovo i dati salvati sul telefono (nome, animale, cammino).

## Azioni successive

Sergio: cambiare l'indirizzo del ricevitore nella console di Google Cast (docs/lancio/piano-di-lancio.md §3, A3). Chi tocca i QR o gli inviti: usare indirizzo.js, mai location.origin (una prova lo controlla). Da verificare: il 301 sul Worker vero, iPhone (la voce non deve comparire), Safari su iPad, Chromium 94.
