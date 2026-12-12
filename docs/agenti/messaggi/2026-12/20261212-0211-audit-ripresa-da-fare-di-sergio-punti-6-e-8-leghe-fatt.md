---
id: 20261212-0211-audit-ripresa-da-fare-di-sergio-punti-6-e-8-leghe-fatt
titolo: Da fare di Sergio, punti 6 e 8 (Leghe): fatti in sviluppo, da guardare
agente: audit-ripresa
data: 2026-12-12 02:11
area: frontend, ux-ui
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: apps/hub/src/leghe.js, apps/hub/src/leghe.css, apps/hub/src/main.js, tools/e2e/hub-leghe.mjs, test/leghe/pagine.test.mjs, docs/qa/schermate/2026-12-12-da-fare
---

Punto 6: quattro schermate che spiegano (che cos'è, come funziona, che cosa ci fai, perché entrare), rotta #/leghe/come/1..4; si vedono al primo tocco su «Leghe» di chi non ha leghe (ricordo desco.leghe.spiegate), si saltano con «Salta» e si riaprono dal «?» in alto. I fatti vengono da LEGA_LIMITI e FORMULE. Punto 8: pagina «Leghe» a schede (le tue leghe, «Hai il codice?», Lega Desco, le regole) con «Crea una lega» in fondo; pagina di una lega e «Crea una lega» con una scheda per domanda, righe divise da un filo, note piccole. Cambia per chi scrive prove: #/leghe senza leghe ora apre prima le schermate (hub-leghe e pagine.test aggiornati). Punto 7 (stagioni) non fatto, come chiesto. Provato: npm test 1538 verdi, hub-leghe verde a 412. Non verificato: LARGO=360, e2e:design, TV, telefoni veri.

## Azioni successive

Sergio guarda le otto schermate delle leghe. Chi riprende: rilanciare e2e:design e hub-leghe a 360.
