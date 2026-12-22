# Quiz delle feste · idee per dopo, prese dai quiz da salotto con il telefono

Richiesta di Sergio del 20/12/2026: per il futuro prendere spunto da «Sapere è potere» (Knowledge is Power, Wished
per PlayStation PlayLink, 2017), il quiz da salotto che si gioca con il telefono. Si prendono **meccaniche**, mai il
nome, i disegni, le domande o la grafica (CLAUDE.md, `docs/gaming-hub/ricerca/proprieta-intellettuale.md`).

## Che cosa fa quel gioco (fonti lette il 20/12/2026)

- Da 2 a 6 giocatori, il telefono è il controller; la TV è lo studio.
- Si vota la categoria di ogni domanda: la prima tra quattro di cultura generale, le altre tra categorie vicine a quella
  appena giocata. A pari voti decide il caso.
- I punti vanno a chi risponde giusto più in fretta.
- Prima di ogni domanda ognuno sceglie un avversario da **disturbare** («poteri»): la sua risposta diventa più difficile
  da leggere o da toccare. A volte il potere è doppio.
- Tra le domande ci sono giochi veloci (abbinamenti, associazioni di nomi).
- Il finale è una **piramide**: si parte più in alto o più in basso secondo i punti fatti, e chi risponde prima sale.
  Alcuni recensori trovano che il finale pesi troppo.

Fonti: [Wikipedia](https://en.wikipedia.org/wiki/Knowledge_is_Power_(video_game)),
[recensione di God is a Geek](https://godisageek.com/reviews/knowledge-is-power-review/),
[recensione di Player.One](https://www.player.one/knowledge-power-review-playstation-play-link-121166).

## Che cosa c'è già in Desco (20/12/2026)

- Telefono come pulsantiera, TV come studio con l'arena «studio» (`apps/hub/src/arene.js`).
- Categoria scelta prima della partita (opzione «categoria», cinque argomenti).
- Tempo per rispondere (10, 20, 30 secondi o senza fretta) e punti per la velocità: 3 alla prima risposta giusta,
  2 alla seconda, 1 alle altre (conta l'ordine di arrivo al tavolo, non i millisecondi).
- Spareggio tra i primi a pari punti.

## Idee in ordine di peso (nessuna è decisa: le sceglie Sergio)

1. **Categoria votata a ogni domanda.** Sul telefono tre argomenti, la maggioranza vince, a pari voti il caso (il caso
   del motore, nel registro). Serve una fase «scelta» nel motore e domande con sottoargomenti.
2. **Disturbi leggeri e gentili.** Uno per domanda, scelto da chi è ultimo in classifica (aiuta chi è indietro invece
   di chi è avanti): per esempio le risposte dell'altro compaiono un secondo dopo, oppure due lettere coperte. Mai
   disturbi che coprono tutto: in casa giocano anche i nonni. Va pensato per chi non vede bene.
3. **Finale a scalini** al posto dello spareggio, solo come scelta del tavolo: chi ha fatto più punti parte più in
   alto. Attenzione al difetto citato dai recensori: il finale non deve cancellare la partita.
4. **Giochi veloci tra una domanda e l'altra**: abbinare (una festa e la sua data), mettere in ordine (le feste
   dell'anno). Domande nuove da scrivere, con le stesse regole di `games/quiz/domande.js`.
5. **Domande scritte dalla famiglia** (già nella ricerca, `docs/gaming-hub/ricerca/giochi-delle-feste.md` §6).
6. **Squadre** (stessa ricerca).

Per la monetizzazione (G19) i pacchetti di domande a tema sono un candidato naturale: nessuna di queste idee lo
esclude.
