---
id: 20261212-0152-audit-ripresa-da-fare-di-sergio-punto-10-traguardi-fat
titolo: Da fare di Sergio, punto 10 (traguardi): fatto in sviluppo, da guardare
agente: audit-ripresa
data: 2026-12-12 01:52
area: frontend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: apps/hub/src/cammino.js, apps/hub/src/menu.css, docs/qa/schermate/2026-12-12-da-fare
---

In «Il tuo cammino» ogni traguardo ha la sua icona anche da prendere (spenta), tutte diverse (50 partite ora ha la medaglia). Ogni medaglia è un pulsante con la «i»: apre un foglio con nome, stato (Preso, «4 di 10», Da prendere), come si prende, rarità e punti. La rarità è una fascia scritta in MEDAGLIE (comune, raro, molto raro), non una statistica: non abbiamo i numeri di quanti l'hanno preso. Se Sergio vuole la percentuale vera serve prima un conto sul server (con gli account o le classifiche). Provato: npm test 1538 verdi, schermate a 390. Non verificato: telefono vero, lettore di schermo.

## Azioni successive

Sergio guarda le tre schermate e dice se le fasce di rarità vanno bene.
