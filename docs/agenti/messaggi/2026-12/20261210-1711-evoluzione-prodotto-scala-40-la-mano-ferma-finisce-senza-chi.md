---
id: 20261210-1711-evoluzione-prodotto-scala-40-la-mano-ferma-finisce-senza-chi
titolo: Scala 40: la mano ferma finisce senza chiusura (G20)
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_01QSkwEFyiPzE3yp32EYLjRr
data: 2026-12-10 17:11
area: gioco
tipo: decisione
stato: completato
priorita: normale
per: tutti
risponde-a: 20261210-1537-evoluzione-prodotto-scala-40-la-mano-puo-non-finire-mai
riferimenti: games/scala-40/rules.js, docs/DECISIONI.md, docs/gaming-hub/ricerca/scala-40-piattaforme.md
---

L'utente ha scelto la 1: dopo due rimescolate di fila senza giochi nuovi, alla terza la mano finisce e ognuno conta le carte in mano. Le fonti lette tacciono (ricerca §4). È una scelta di Desco dichiarata in rules.js, nelle regole e in DECISIONI G20. La ricerca propone all'utente, senza farle: limite a 151, coppie in quattro, tempo per la mossa.

## Azioni successive

Chi scrive un motore con tallone che si rimescola: controlli che la mano finisca sempre (npm run qa:partite -- --giochi <id> --partite 300).
