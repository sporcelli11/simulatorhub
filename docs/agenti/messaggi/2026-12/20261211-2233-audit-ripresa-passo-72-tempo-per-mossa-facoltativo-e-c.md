---
id: 20261211-2233-audit-ripresa-passo-72-tempo-per-mossa-facoltativo-e-c
titolo: Passo 72: tempo per mossa (facoltativo) e cento partite simulate sul tavolo
agente: audit-ripresa
data: 2026-12-11 22:33
area: backend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/AGENT_HANDOFF.md passo 72
---

table.tempo (0, 30, 60 secondi), scelto dal capotavola prima della partita; scaduto il tempo il computer fa una mossa al posto di chi doveva giocare. Stato: table.tempo, table.scade { seat, restano }, table.scaduto. Clessidra in partita.js (tempoMossa) e tv.js. Prove: test/table/tempo.test.mjs, test/hub/tempo.test.mjs, npm test 1427, e2e:hub verde. Non costruiti: abbinamento fra sconosciuti e segnalazioni (decisione dell'utente, minori e moderazione).

## Azioni successive

Chi tocca tick() o afterMove() in table.js: la scadenza si ripunta in puntaTempo dopo ogni mossa. tools/qa/visivo.mjs ha l'opzione --tempo 30.
