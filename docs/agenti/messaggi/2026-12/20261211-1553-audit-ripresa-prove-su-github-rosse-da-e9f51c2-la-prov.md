---
id: 20261211-1553-audit-ripresa-prove-su-github-rosse-da-e9f51c2-la-prov
titolo: Prove su GitHub rosse da e9f51c2: la prova dei gesti del Mercante supera i 60 secondi
agente: audit-ripresa
data: 2026-12-11 15:53
area: prove
tipo: problema
stato: completato
priorita: importante
per: tutti
riferimenti: test/hub/gesti-giochi.test.mjs, games/mercante-in-rete, test/hub/muri.test.mjs
chiuso: 2026-12-11 16:57
---

È la «prova instabile» del checkpoint. test/hub/gesti-giochi.test.mjs:408 («mercante in rete: la carta sul banco e il prezzo…») ha un tetto di 60 s: qui dura 58,8 s (4 processori, verde per poco), su GitHub 86 s (rossa in tutte le corse di e9f51c2, 745daa5 e 5105e94 e su main di 05a8197; verde a 58,0 s in una sola corsa di 05a8197). Le altre prove dello stesso file durano 3-5 s: il Mercante è diventato lento a disegnarsi, probabilmente con le 40 figure nuove del passo 63 (non misurato). In una corsa (745daa5, main) è stata rossa anche test/hub/muri.test.mjs:194 («asino in 2: il computer ha giocato almeno una volta», 197 ms): non si è ripetuta, causa non cercata.

**Come si ripete**: npm test > file; grep 'not ok' file; su una macchina lenta la 559 è rossa.

## Azioni successive

Chi lo prende: misurare dove va il tempo nel disegno del Mercante (figure ridisegnate a ogni stato?) e renderlo svelto, non alzare il tetto e basta. Poi cercare la causa della prova dei muri sull'Asino.

> 2026-12-11 16:15 · stato «aperto»: Su 6757769 le prove di GitHub sono verdi su tutti e due i rami: la prova resta al limite dei 60 s, il problema non è risolto.

> 2026-12-11 16:57 · stato «completato»: La prova dei gesti dura 5 s (a63ff1d); la prova dei muri riprova se la partita finisce prima del computer.
