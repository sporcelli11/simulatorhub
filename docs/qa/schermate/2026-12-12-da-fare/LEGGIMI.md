# Schermate dei punti «da fare» di Sergio (11/12/2026)

Schermate vere di Desco fatte in sviluppo (Chromium, telefono simulato), una per ogni cambiamento da guardare.
Non sono una prova su un telefono vero.

## Cucù (punti 1, 2, 3, 4)

- `cucu-1-tocca-a-te-sto-cambio.png`: al tuo turno due pulsanti, «Sto» e «Cambio», e sotto la carta la riga che dice
  con chi cambi. Sopra la carta la riga del giro: tu e chi viene dopo.
- `cucu-2-mazziere-sto-pesco-telefono-piccolo.png` (telefono 360×640): il mazziere ha «Sto» e «Pesco»; la riga del
  giro dice da chi riceve la carta e che dopo di lui c'è il mazzo; la frase dice che cosa è appena successo.
- `cucu-3-fine-mano-chi-perde.png`: a fine mano il telefono dice qual è la carta più bassa e chi ce l'ha.

Tempi: dopo ogni mossa del giro il computer aspetta 1,5 secondi (2,6 dopo uno scambio o un «cucù») prima di giocare.
Vite: da 1 a 10, a scelta del tavolo (3 di solito). Zero non c'è: con zero vite si sarebbe fuori prima di giocare.

## Regole al tavolo, dal telefono (punto 5)

Nel codice non c'è un «?» in alto a destra durante la partita: le regole si aprono dal menu «⋯», voce «Regole».
Il foglio che si apre è quello delle schermate qui sotto (telefono 360×640).

- `scopa-regole-1-testata-ferma.png`: titolo e chiusura stanno in una testata ferma; prima la «X» galleggiava sopra
  il testo e sopra le tessere dei punti. Tolta la frase del gioco in cima (chi legge sta già giocando).
- `scopa-regole-2-punti-mentre-scorri.png`: scorrendo, il contenuto passa sotto la testata; nelle tessere dei punti
  il nome non tocca più le carte.

## Uscire dal tavolo (punto 9)

In partita, nel menu «⋯», le uscite sono due.

- `uscita-1-menu-due-uscite.png`: «Vai all'inizio» (resti seduto) e «Lascia la partita» (esci davvero).
- `uscita-2-tocca-a-te-torna-al-tavolo.png`: sei su un'altra schermata e tocca a te: la striscia d'oro «Tocca a te ·
  Torna al tavolo». Quando non tocca a te la striscia è scura e dice «Partita in corso».
- `uscita-3-lasci-la-partita.png`: la conferma dice che cosa succede. Se restano altre persone e il gioco ha il
  computer, il computer gioca al tuo posto fino alla fine; altrimenti la partita finisce per tutti.
- `uscita-4-gli-altri-lo-leggono.png`: gli altri leggono chi ha lasciato; il suo posto è del computer.

Dopo una ricarica della pagina d'inizio la striscia non c'è (resta il chip con il codice del tavolo in alto).

## Traguardi (punto 10)

- `traguardi-1-icone-proprie.png`: ogni traguardo ha la sua icona anche prima di prenderlo (spenta), niente lucchetto;
  la «i» nell'angolo dice che si tocca.
- `traguardi-2-foglio-da-prendere.png` e `traguardi-3-foglio-preso.png`: il foglio dice come si prende, quanto è raro
  e quanti punti vale.

La rarità («Comune», «Raro», «Molto raro») è una fascia decisa da noi su quanto è lungo arrivarci, non una
statistica: i conti degli ospiti restano sul telefono e il server non sa quanti hanno preso un traguardo.

## Leghe (punti 6 e 8; il 7, le stagioni, non è fatto)

Al primo tocco su «Leghe», chi non ha ancora una lega vede quattro schermate (si saltano con «Salta», si riaprono
dal «?» in alto):

- `leghe-1-che-cos-e.png`, `leghe-2-come-funziona.png`, `leghe-3-che-cosa-ci-fai.png`, `leghe-4-perche-entrare.png`.

Poi le pagine, rimesse in ordine secondo `docs/gaming-hub/redesign/15-ordine-delle-schermate.md` (una scheda con il
titolo per ogni domanda, voci in grassetto e note piccole, una sola azione principale in fondo):

- `leghe-5-pagina-senza-leghe.png` e `leghe-6-pagina-con-leghe.png`: la pagina «Leghe».
- `leghe-7-pagina-di-una-lega.png`: classifica, invito e ultime partite in schede; le righe divise da un filo.
- `leghe-8-crea-una-lega.png`: «Crea una lega» con una scheda per ogni scelta.
