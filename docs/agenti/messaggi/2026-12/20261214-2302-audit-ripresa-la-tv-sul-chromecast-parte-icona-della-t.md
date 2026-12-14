---
id: 20261214-2302-audit-ripresa-la-tv-sul-chromecast-parte-icona-della-t
titolo: La TV sul Chromecast parte, icona della TV collegata sul telefono, Cucù con messaggi chiari
agente: audit-ripresa
data: 2026-12-14 23:02
area: frontend, tv-app, gioco, prove
tipo: completamento
stato: da-verificare
priorita: normale
per: utente
riferimenti: apps/public/browser-aggiunte.js, apps/hub/src/menu-tavolo.js, games/cucu/ui.js
---

## Fatto

**Chromecast «Browser troppo vecchio».** Il Chromecast (2ª e 3ª generazione) ha Chromium 90; Desco chiedeva
`Array.prototype.at` (92) e usa `Object.hasOwn` (93) e `structuredClone` (98). Nuovo `apps/public/browser-aggiunte.js`
(ES5, prima di `browser-sintassi.js`) li aggiunge solo se mancano (`window.descoAggiunte`). `browser-vecchio.js`
guarda la sintassi con `at` solo se è del browser.

**Icona della TV collegata.** Tondo con la TV nella barra del telefono (`tondoTv`, `partita.js`; nel salotto
`salotto.js`), per chi trasmette e per il capotavola con una TV collegata. Foglio «TV collegata» (`menu-tavolo.js`):
«Torna alla scelta del gioco» (capotavola; in partita chiede «Interrompi la partita?») e «Scollega la TV» (chi
trasmette). `foglio-tv` e `tv-salotto` non sono mosse per `hub-giochi.mjs`.

**Cucù (G23, decisione a parte).** Cavallo che salta e re e cavallo scoperti di base. Telefono: «Hai il 7 di denari»
sotto la carta, il mazziere sa perché la sua è coperta, chi riceve uno scambio legge «Anna ti ha preso il 7 e ti ha
dato il 3.» su una riga accesa.

## Come si prova

- `npm test`; `node tools/e2e/hub-tavolo.mjs` (passo «Chromecast»); `node tools/e2e/hub-prova.mjs cucu`;
  `node tools/e2e/hub-giochi.mjs cucu`.
- TV in Chromium 90: `TV_CHROMIUM=<chrome 90> node tools/e2e/hub-giochi.mjs` (27 giochi OK).

## Non verificato

- Un Chromecast vero (serve l'utente).
- A 360×640, con la riga accesa e «Carla ha il re», l'ultima riga sotto la carta si legge scorrendo.

## Ramo e commit

`main` e `claude/vibrant-cerf-nvguw5`, commit `40c159b`.

## Altro

- `hub-tavolo.mjs` si fermava su «aiuti già visti»: mancava `desco.aiuto.posti` (G22) nell'elenco atteso.
