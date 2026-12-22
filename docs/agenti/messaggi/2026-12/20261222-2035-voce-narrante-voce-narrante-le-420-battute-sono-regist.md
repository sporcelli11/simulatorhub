---
id: 20261222-2035-voce-narrante-voce-narrante-le-420-battute-sono-regist
titolo: Voce narrante: le 420 battute sono registrate, manca il sì per pubblicare
agente: voce-narrante
data: 2026-12-22 20:35
area: frontend, gioco
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/gaming-hub/narratore.md
chiuso: 2026-12-22 20:39
---

La voce è Leo, scelta da Sergio. I file sono in apps/public/voce/casa-1 e le durate in games/voce-durate.js (si scrivono solo con tools/voce/monta.mjs). Le parole sono controllate con la trascrizione automatica, il volume è misurato. Il ramo claude/project-thread-jl7mm7 è unito al ramo pubblicato del 22/12 sera. La decisione della voce ora è G34, perché G33 è la presentazione di Desco. Prove: npm test, hub-voce ed e2e:sito verdi. Non verificati: TV vere, Chromecast, AirPlay, iPhone, e il tono della voce, che deve sentire Sergio.

## Azioni successive

Chi cambia un testo di games/voce-copione.js deve far registrare di nuovo quella battuta: serve il sì di Sergio sulla spesa. Con il suo sì alla pubblicazione si manda il ramo su quello che pubblica.

> 2026-12-22 20:39 · stato «completato»: Sergio ha detto sì il 22/12 alle 19:38 (UTC): si pubblica.
