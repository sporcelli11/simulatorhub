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

## La nostra versione (16,8 secondi, 150 battute al minuto, i tagli cadono sulle battute)

| s | Frase | Che cosa si vede (sempre partite vere) |
|---|---|---|
| 0-1,6 | «Amici a casa?» | la corsa del Cavadduzzu sulla TV, da vicino |
| 1,6-3,2 | «Niente carte?» | la mano cala il cavallo sul telefono, sulla TV è «Scopa!» |
| 3,2-4,4 | «Usate i telefoni!» | il telefono inquadra il codice sulla TV |
| 4,4-6 | la stessa | Nonno, Luca e Giulia si siedono al tavolo uno dopo l'altro |
| 6-9,2 | «29 giochi» | Scopa, Gioco dell'oca, Burraco, Cucù: 0,8 s a testa |
| 9,2-11,6 | · | Scacchi, Domino, Quiz delle feste, Briscola, Dama, La tombola: 0,4 s a testa |
| 11,6-13,6 | «Ognuno ha le sue carte» | quattro telefoni della stessa mano di Briscola |
| 13,6-16,8 | chiusura | il tavolino fa l'occhiolino, desco.games |

Il codice QR e l'indirizzo del tavolo di prova porterebbero al computer che registra: nel video il codice porta a `https://desco.games/`, così chi lo inquadra arriva
sul sito. È l'unica cosa cambiata nelle schermate (`copioni/sala.mjs`). Niente voce, quindi niente etichetta AI. Il numero 29 è quello di `games/index.js` al 23/12:
**se cambia prima dell'uscita, il video si rifà**.

## Un difetto dell'app trovato registrando

Nella TV in attesa, con tante persone al tavolo, il codice QR scende: da 16 persone è tagliato, da 23 è fuori dallo schermo (1600×900), e la pagina non scorre. La
Tombola e il Quiz arrivano a 30. Segnalato in bacheca; qui non si è toccato il codice dell'app.
