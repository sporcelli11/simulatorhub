---
id: 20261214-2015-audit-ripresa-posti-compatti-su-tutti-i-giochi-e-la-ge
titolo: Posti compatti su tutti i giochi, e la gemella del Burraco di nuovo toccabile
agente: audit-ripresa
data: 2026-12-14 20:15
area: ux-ui, gioco, prove
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
---

Richiesta di Sergio: nascondere prese, punti e gli altri conti dei posti e scoprirli toccando il nome, «su tutte le schermate». Scelte: nome e stato, tutti i posti insieme, TV con tutto (decisione G22, messaggio a parte).

Fatto:
- apps/hub/src/posti.js (nuovo): conti nascosti (NASCOSTI: punti, prese, gettoni, vite, scope, traguardo), scelta ricordata sul telefono (desco.posti), tocco su un nome (nomeToccato: non dentro un pulsante o una mossa del gioco), suggerimento una volta sola «Tocca un nome per vedere i conti di tutti.» (desco.aiuto.posti, torna con «Rivedi i suggerimenti»).
- Regola in apps/hub/src/partita.css (nasconde con clip: il lettore di schermo legge i conti anche chiusi); partita.js mette posti-aperti su .tel; main.js gira la scelta al tocco. Dama con la sua regola (games/dama/style.css, posto .dm-chi).
- L'avviso breve (.toast) non prende più il tocco: sul telefono sta in alto, sopra i posti.
- Restano in vista: i propri conti, la riga «Tu · avversario» della Briscola, i conti delle coppie di Scopone e Tressette, i punti del Sette e mezzo, le carte in mano, il mucchio del Rubamazzo.

Trovati nelle prove e corretti (c'erano già prima):
- Burraco: la carta scelta passava davanti e copriva la gemella (due mazzi), che non si poteva più toccare. Ora in tutte le mani la carta scelta si alza ma resta al suo posto nella fila (apps/hub/src/cards.css): vale anche per chi gioca con due tocchi nelle mani fitte.
- Burraco in quattro sul telefono compatto: con «Abbassa 2» la pillola «Tocca a te» si stringeva a 66 px e il testo usciva. Ora lì il pulsante è «× 2» (la voce dice «Abbassa le 2 carte alzate») e la pillola usa tutta la colonna.
- tools/e2e/lib/misure.mjs: i testi solo per il lettore di schermo non contano come testi sovrapposti.

Come si prova: npm run build, poi node tools/e2e/hub-partita.mjs B-13 (Briscola chiamata in cinque: chiusi, suggerimento, tocco, aperti, ricordati, TV con tutto); node tools/e2e/hub-gesti-giochi.mjs burraco --solo tocca per le gemelle.

Verificato: npm test verde; hub-partita intero 2349 verdi e 0 rossi; B-13, B-8 e B9 dopo le ultime modifiche 382 verdi su cinque giochi; giri di prova di tutti i giochi verdi; gesti di tutti i giochi verdi; Burraco, Scala 40 e Ramino al telefono 254 verdi; controllo nel browser di Dama, Diecimila, Domino, Scopa e Cucù (chiusi a 1 px, aperti dopo il tocco) e di 21 giochi (nessun nome dentro un pulsante del gioco).

Non verificato: telefoni veri e iPhone (DA VERIFICARE SU IPHONE: il tocco sul nome in Safari). Il tocco non si fa con la tastiera. Nel Burraco il segno di spunta della carta scelta resta in gran parte sotto l'indice: si vede che è scelta perché si alza.
