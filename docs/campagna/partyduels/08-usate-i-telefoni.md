# V2 · «Amici a casa? Niente carte? Usate i telefoni!»

Richiesta di Sergio del 23/12/2026, con un esempio (`instagram.com/reel/DhGKNAHvW95`): «dovresti prevedere anche un reel o contenuto come questo».

## Che cosa fa funzionare l'esempio

Letto con Apify il 23/12: 16 secondi, stesso profilo dell'esempio di V1 (un gioco di sport per computer, il telefono fa da controller), uscito il 18/12;
3.256 visualizzazioni e 62 mi piace in cinque giorni, quindi **non è una prova di successo**: ci interessa la meccanica. Non c'è voce, solo musica.

1. È la presentazione del gioco in una frase a puntate: domanda, problema, soluzione. Ogni pezzo ha due o tre parole e sta sempre nello stesso posto.
2. La soluzione si vede, non si spiega: una mano, un telefono, il codice da inquadrare.
3. Poi un gioco diverso a ogni taglio, uno ogni 0,8 secondi, a tutto schermo. La quantità si vede prima di leggerla.
4. Un'immagine divisa in quattro dice «insieme» senza dirlo. Alla fine il nome e che cosa fare.

Non si prendono la grafica, i testi, l'audio e i giochi. Il file scaricato resta fuori dal repository e dai nostri video.

## La nostra versione (17,6 secondi, 150 battute al minuto, i tagli cadono sulle battute)

| s | Frase, e dove sta | Che cosa si vede (sempre partite vere) |
|---|---|---|
| 0-1,6 | «Amici a casa?», in basso a destra, davanti ai cavalli | la corsa del Cavadduzzu sulla TV, da vicino |
| 1,6-3,6 | «Niente carte?», al centro e grande, poi vola via | la mano cala il cavallo sul telefono, sulla TV è «Scopa!» |
| 3,6-5,2 | «Usate i telefoni!», in basso, sotto il telefono | il telefono inquadra il codice sulla TV |
| 5,2-6,8 | nessuna: si leggono i nomi | Nonno, Luca e Giulia si siedono al tavolo uno dopo l'altro |
| 6,8-8,4 | «29 giochi»: il numero corre da 1 a 29, poi cambia posto | Scopa, Gioco dell'oca |
| 8,4-12,4 | il nome del gioco, ogni volta in un punto diverso | Burraco, Cucù (0,8 s); Scacchi, Domino, Quiz, Briscola, Dama, La tombola (0,4 s) |
| 12,4-14,4 | «Ognuno ha le sue carte», in una fascia scura al centro | quattro telefoni della stessa mano di Briscola |
| 14,4-17,6 | chiusura | il tavolino fa l'occhiolino, desco.games |

**Il testo** (correzione di Sergio del 23/12 sera alla prima versione, che aveva targhe gialle ferme in alto: «il testo si confonde con lo sfondo, è statico ed è
sempre fisso in alto»; vale per tutti i prossimi Reel): lettere grandi con contorno scuro spesso, una parola per battuta, ogni scena un posto diverso, mai sopra la mano, il
codice o la carta che conta, niente sotto i 1.650 punti dall'alto (lì ci sono le didascalie delle app).

Il codice QR e l'indirizzo del tavolo di prova porterebbero al computer che registra: nel video il codice porta a `https://desco.games/`, così chi lo inquadra arriva
sul sito. È l'unica cosa cambiata nelle schermate (`copioni/sala.mjs`). Niente voce, quindi niente etichetta AI. Il numero 29 è quello di `games/index.js` al 23/12:
**se cambia prima dell'uscita, il video si rifà**.

## Un difetto dell'app trovato registrando

Nella TV in attesa, con tante persone al tavolo, il codice QR scende: da 16 persone è tagliato, da 23 è fuori dallo schermo (1600×900), e la pagina non scorre. La
Tombola e il Quiz arrivano a 30. Segnalato in bacheca; qui non si è toccato il codice dell'app.
