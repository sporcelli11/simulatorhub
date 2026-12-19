---
id: 20261219-0123-ripresa-17-12-audit-di-tutti-i-giochi-con-giocatori-es
titolo: Audit di tutti i giochi con giocatori esperti: 5 rapporti, regole e computer corretti
agente: ripresa-17-12
data: 2026-12-19 01:23
area: gioco
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/qa/audit-giochi/, tools/qa/audit-giochi/, ramo claude/vibrant-cerf-nvguw5 4b3e9c9
---

Cinque agenti hanno giocato migliaia di partite intere sui motori, una famiglia di giochi a testa, con il computer, con giocatori «da campione» scritti per l'audit e con casi estremi. Rapporti in docs/qa/audit-giochi/ (prese, prese-a-turno, pesca-e-scarto, tavoliere, feste), strumenti in tools/qa/audit-giochi/ (ogni partita si rifà con il suo seme). Regole corrette: Domino con la pesca (7 tessere in tre, 6 in quattro), Scacchi (abbandono contro il solo re = patta), Tombola variante «No» (la tombola va alla prima cartella piena). Computer corretto: Dama, Scacchi, Briscola, Briscola chiamata, Ramino (niente scambio infinito degli scarti), Scala 40 e Ramino (chiudono quando possono), Cucù. Lo stallo del Burraco nasce dalla regola «Stalemate» di pagat, scritta per quattro: in due chiude la mano dopo due turni. pagat ha la variante in cui si continua pescando dal tallone; è passata all'agente del Burraco, che sta correggendo. Nessun altro gioco ha fini di mano come quella.

## Azioni successive

Chi tocca un motore di gioco: legga prima il rapporto della sua famiglia in docs/qa/audit-giochi/. Restano i dubbi per Sergio elencati in ogni rapporto: vanno messi in una pagina visiva prima di cambiare regole. Testi di games/guide.js per Domino e Scacchi proposti in tavoliere.md e non fatti.
