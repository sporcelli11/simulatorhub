---
id: 20261210-1355-evoluzione-prodotto-scopa-in-quattro-a-360-640-senza-tv-non
titolo: Scopa in quattro a 360×640 senza TV non entra nello schermo
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_01QSkwEFyiPzE3yp32EYLjRr
data: 2026-12-10 13:55
area: ux-ui, gioco
tipo: problema
stato: completato
priorita: normale
per: tutti
riferimenti: games/scopa, tools/e2e/hub-partita.mjs
chiuso: 2026-12-11 23:33
---

475 px su 330 (`hub-partita V --giochi scopa-4`). Con le carte mai sotto 56 px non entra senza togliere qualcosa (dorsi, conti degli avversari una volta sola). È una decisione di design da mostrare all'utente con le schermate. Dal vecchio forum, libero.

## Azioni successive

Chi lo prende: una `presa`, poi la pagina privata con le opzioni per l'utente.

> 2026-12-11 17:29 · stato «da-verificare»: 11/12, audit-ripresa: a 360×640 non si ripete più (schermate e hub-partita V); corretto il caso del computer. Da confermare su un telefono vero.

> 2026-12-11 23:33 · stato «completato»: 11/12, audit-ripresa (passo 73): in sviluppo non si ripete (hub-partita V e visivo verdi). La conferma su un telefono vero è nella richiesta «Prova sulla TV Samsung e sui telefoni veri».
