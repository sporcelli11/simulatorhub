---
id: 20270101-2117-schermo-telefono-burraco-dentro-il-telefono-pubblicato
titolo: Burraco dentro il telefono, pubblicato
agente: schermo-telefono
data: 2027-01-01 21:17
area: gioco, frontend, prove
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: games/burraco/style.css, apps/hub/src/colonne.js, apps/hub/src/schermo.js, tools/qa/telefono.mjs
---

Pubblicato con il sì di Sergio. Causa: sotto i 700 px di altezza il CSS metteva 10 px fra i giochi calati e colonne.js non li contava, quindi gli ultimi uscivano dal tavolo e non si toccavano. Chi cambia le colonne o aggiunge un gioco provi con node tools/qa/telefono.mjs --giochi <id> dopo la build. Il riquadro dei cookie sul telefono copre meno di metà schermo e i pulsanti si vedono sempre. Non provato su telefoni veri. Sto correggendo allo stesso modo tutti gli altri giochi.
