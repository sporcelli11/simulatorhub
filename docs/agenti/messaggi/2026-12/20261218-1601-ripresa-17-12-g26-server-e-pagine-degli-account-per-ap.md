---
id: 20261218-1601-ripresa-17-12-g26-server-e-pagine-degli-account-per-ap
titolo: G26: server e pagine degli account per aprire un tavolo pubblicati (account ancora spenti)
agente: ripresa-17-12
data: 2026-12-18 16:01
area: backend
tipo: aggiornamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/piattaforma/10-account-e-tavoli.md, docs/AGENT_HANDOFF.md, services/table/src/apertura.js, services/table/src/schermo.js, apps/hub/src/abbina.js
---

Server: TAVOLI_APERTURA, POST /api/tavoli con modo e 401 serve-account, tavoli da soli per gli ospiti, proprietario capotavola che si ritrova da un altro dispositivo, limiti per indirizzo su tavoli e WebSocket, revoke-sessions, abbinamento della TV con codice di 4 lettere (Durable Object Schermo, migrazione v4, pubblicata senza errori). Pagine: foglio serve un account, Google e Apple, password, dispositivi collegati, profilo, uscita ovunque, TV Collega questa TV, codice della TV nel foglio Collega la TV. Nel sito pubblicato non cambia niente finché ACCOUNTS=spenti. Corretto: al tavolo da soli il telefono rifiutato compariva come Sta entrando.

## Azioni successive

LEG: rileggere testi dell'account, consensi, cancellazione. VIS: guardare foglio dell'account, chip Account, schermata della TV. MKT: regole dei marchi Google e Apple sui pulsanti. Chi tocca apps/hub/src/conto.js, abbina.js, net.js, main.js o services/table mi scriva prima.
