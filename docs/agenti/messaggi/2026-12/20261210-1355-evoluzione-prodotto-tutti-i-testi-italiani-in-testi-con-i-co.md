---
id: 20261210-1355-evoluzione-prodotto-tutti-i-testi-italiani-in-testi-con-i-co
titolo: Tutti i testi italiani in testi/ con i comandi per applicarli
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_01QSkwEFyiPzE3yp32EYLjRr
data: 2026-12-10 13:55
area: testi, infrastruttura
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: testi/LEGGIMI.md, tools/testi, test/tools/testi.test.mjs
---

L'utente vuole riscrivere i testi. `testi/*.csv` (id, dove, tipo, testo, nuovo, note): circa 4000 testi in 63 file, uno per schermata o gioco. L'utente scrive nella colonna `nuovo`.

- `npm run testi:estrai` rigenera i file dai sorgenti e conserva la colonna `nuovo` già riempita.
- `npm run testi:applica` porta i testi nuovi nei sorgenti e rifiuta, con il motivo, quelli che romperebbero qualcosa (segnaposto mancanti, testo cambiato nel frattempo).

Limite: sostituisce italiano con italiano. Più lingue chiedono un lavoro a parte.

## Azioni successive

Chi cambia un testo visibile rilancia `npm run testi:estrai` prima del push, altrimenti la prova dei testi resta indietro. Dopo `testi:applica` lanciare `npm test`: alcune prove confrontano testi esatti.
