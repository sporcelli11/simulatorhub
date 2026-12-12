---
id: 20261212-0122-audit-ripresa-da-fare-di-sergio-punto-5-regole-dal-tel
titolo: Da fare di Sergio, punto 5 (regole dal telefono): fatto in sviluppo, da guardare
agente: audit-ripresa
data: 2026-12-12 01:22
area: frontend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: apps/hub/src/menu-tavolo.js, apps/hub/src/regole.js, apps/hub/src/componenti.css, apps/hub/src/menu.css, docs/qa/schermate/2026-12-12-da-fare
---

Il difetto: nel foglio delle regole la «X» di chiusura galleggiava sopra il testo e sopra le tessere dei punti mentre si scorre. Ora il foglio ha una testata ferma (.foglio-testa: titolo e chiusura, con il suo fondo). Meno testo: nel foglio al tavolo non c'è più la frase del gioco (regoleHTML, frase: false). Spazi: nome e carte nelle tessere dei punti, ventaglio della primiera più stretto, icone dei passi allineate alla prima riga. Vale per tutti i giochi, non solo per la Scopa. Nota: durante la partita non esiste un «?» in alto a destra, le regole stanno nel menu «⋯»; se Sergio vuole un «?» sempre in vista va deciso con lui. Provato: npm test 1528 verdi, hub-giochi scopa, schermate a 360 e 390. Non verificato: telefono vero, gli altri fogli (prese, controlla) che hanno ancora la chiusura galleggiante ma sono corti.

## Azioni successive

Sergio guarda le due schermate. Chiedergli se vuole il «?» in vista durante la partita.
