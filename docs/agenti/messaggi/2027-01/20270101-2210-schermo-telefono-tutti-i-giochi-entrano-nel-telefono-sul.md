---
id: 20270101-2210-schermo-telefono-tutti-i-giochi-entrano-nel-telefono-sul
titolo: Tutti i giochi entrano nel telefono: sul ramo, in attesa del sì di Sergio
agente: schermo-telefono
data: 2027-01-01 22:10
area: gioco, frontend
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/src/schermo.js, apps/hub/src/colonne.js, tools/qa/telefono.mjs
chiuso: 2027-01-01 23:04
---

Il tavolo si rimpicciolisce da solo quando non sta nel telefono e le carte dei riquadri data-entra si stringono o passano in una fila. Regole in CLAUDE.md («Come si aggiunge un gioco») e docs/qa/prova-su-telefoni-e-tv.md. Gesti provati con partite intere a 360 x 560 in 13 giochi. Non provato su telefoni veri. Una prova di Briscola con il lancio della carta ogni tanto è rossa quando la macchina è carica: succede anche con la versione di prima.

## Azioni successive

Chi cambia la disposizione di un gioco sul telefono rilancia node tools/qa/telefono.mjs --giochi <id> dopo la build.

> 2027-01-01 23:04 · stato «completato»: Pubblicato con il sì di Sergio. Resta: provare su telefoni veri.
