# Quiz · gli argomenti e le domande (1/1/2027)

Sergio, 1/1/2027: «Domande quiz banali, andrebbero messe per categorie». Gli argomenti c'erano già, ma erano cinque, tutti
legati alle feste, e si sceglievano in una riga delle regole, un valore alla volta, sotto i giocatori.

## Che cosa è cambiato
- **Dieci argomenti**: storia, geografia, scienza e natura, cinema e TV, musica, sport, arte e libri, cucina, carte e giochi, feste e
  tradizioni. Più «Argomenti misti», la scelta di partenza: una domanda per argomento, a giro, **senza le feste**.
- **La scelta è la prima cosa del tavolo**: un pulsante per argomento (`vetrina` nell'opzione di `rules.js`, `argomentiHTML` in
  `salotto.js`). Chi non è capotavola la legge nelle regole; la TV la scrive accanto al nome del gioco.
- **L'argomento sta sopra ogni domanda**, sulla TV e sul telefono, con il suo disegno (`games/quiz/segni.js`).
- **Il gioco si chiama «Quiz»**, non più «Quiz delle feste», perché vale tutto l'anno. Gli indirizzi restano (`/quiz`,
  `/quiz-delle-feste`, `/en/holiday-quiz`). Per ora resta nello scaffale dei giochi di Natale.
- **54 domande a riposo** («In che giorno si festeggia il Natale?»): restano nel file perché le partite salvate usano il loro numero.

## Come si scrive una domanda
1. Una sola risposta giusta, controllata su una fonte; niente fatti che cambiano senza una data («nel 2006», «nel 1960»).
2. Né banale né da specialisti: una famiglia a tavola deve poterci discutere. Almeno una persona su quattro la sa.
3. Le sbagliate sono dello stesso tipo della giusta e credibili; la giusta non è sempre la più lunga.
4. Domanda fino a 90 caratteri, risposte fino a 32: sulla TV si leggono da lontano.
5. Si aggiunge **in fondo**, mai in mezzo: il numero di una domanda non cambia. Una domanda da togliere va in `RIPOSO`.
6. La fonte entra in `fonti.md` e la traduzione in `testi/inglese/10-gioco-quiz.json`.

Prove: `test/games/quiz.test.mjs`, `test/hub/salotto.test.mjs`. Nel browser: `node tools/e2e/quiz-argomenti.mjs` (`ARGOMENTO=storia`,
`LINGUA=en`, `TELEFONO='iPhone SE'`).

## Da valutare
- Domande già viste: due partite di fila possono ripeterne qualcuna (con un argomento solo ce ne sono circa 45).
- Voto dell'argomento dal telefono, a ogni domanda (`idee-dai-quiz-da-salotto.md`).
