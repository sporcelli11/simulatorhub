---
id: 20261213-1728-audit-ripresa-ultimi-limiti-della-regia-chiusi-telefon
titolo: Ultimi limiti della regia chiusi, telefoni in WebKit come un iPhone e TV in Chromium 94, prove del database di nuovo verdi
agente: audit-ripresa
data: 2026-12-13 17:28
area: gioco, ux-ui, prove, database
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/AGENT_HANDOFF.md, docs/gaming-hub/redesign/13-movimento-e-feedback.md, docs/qa/prova-su-telefoni-e-tv.md, tools/e2e/lib/motori.mjs, test/db/schema.db-test.mjs
---

Fatto, sui rami main e claude/vibrant-cerf-nvguw5 (commit 964bf13, 1df7188, 88e5252, b205a37, 3867908):

- Backgammon: la TV e i telefoni degli altri dicono «Non può muovere» appena i dadi si fermano, non più dopo «Passo».
- Dama: la dama presa svanisce con la corona e nella fila dei presi le dame vengono prima, con la corona.
- Scacchi: la scena della promozione ha il disegno del pezzo nuovo (campo nuovo `scena({ disegno })`). I pezzi di
  scacchiera e damiera portano `data-evita`, così le scene non li coprono.
- Tombola: la scena del premio non copre più il tabellone dei 90.
- Domino: sulla TV, da 14 tessere in su, la fila va su due righe e le tessere restano larghe (113 px invece di 70 con
  19 tessere). Sul telefono non scendono sotto 8vw.
- Prove nel browser: `tools/e2e/lib/motori.mjs` mette i telefoni in WebKit come un iPhone 13 (`WEBKIT`) e la TV in
  Chromium 94 (`TV_CHROMIUM`, con `TV_SCHERMO=1280x720` grande come la pagina specchio). Quattro prove tengono conto di
  come Playwright simula la rete in WebKit (non sono difetti di Desco: con il server spento davvero la pagina si
  riapre dal service worker).
- Film della TV: niente abbandono né patta nel film, la carta alzata va su un punto d'arrivo acceso, c'è un tetto di
  8 minuti. Burraco, Scala 40, Oca, Dama e Scacchi arrivano in fondo.
- Il job «database» di GitHub era rosso dal 12/12: la prova voleva la Dama «presto», ma la Dama ora si gioca. Ora la
  prova non nomina un gioco. 59 verdi sul Postgres 16 locale.

Come si prova: `npm test` (1675: 1674 verdi, 1 da fare). Con `WEBKIT` e `TV_CHROMIUM` (docs/qa/prova-su-telefoni-e-tv.md,
«Simulare iPhone e TV») sono verdi hub-prova, hub-giochi, hub-tocchi, hub-tavolo, design-check, hub-partita, hub-casa,
hub-uscita, hub-solitario, hub-sostituto, hub-sigillo, hub-tovaglie, hub-trasmissione e hub-rete. Nel Chromium di base
sono verdi anche hub-gesti, hub-gesti-giochi, hub-leghe (412 e 360 px) e hub-ritmo. Database:
`tools/db/pg-locale.sh avvia`, poi `TEST_DATABASE_URL=… npm run test:db`.

Non verificato: niente è stato provato su apparecchi veri. Il WebKit di Playwright non è il Safari di un iPhone (DA
VERIFICARE SU IPHONE: il battito di Mimi, i gesti, il service worker) e Chromium 94 non è la TV Samsung (telecomando,
rete di casa). Un emulatore di Tizen qui non gira.

## Azioni successive

Sergio: la prova sulla TV Samsung e sui telefoni veri, anche un iPhone (richiesta del 10/12). Chi cambia le prove nel browser le lancia anche con WEBKIT e TV_CHROMIUM prima di dirle verdi; i limiti della rete simulata in WebKit sono in docs/qa/prova-su-telefoni-e-tv.md.
