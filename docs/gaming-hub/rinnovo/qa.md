# Verifiche · rinnovo dei giochi di Natale (22/12/2026)

Due revisori indipendenti, che non hanno scritto il codice: uno per regole, privacy e tavolo (`qa-logica.md`), uno per
l'esperienza nel browser (`qa-esperienza.md`). Il responsabile corregge, loro non toccano i giochi. Qui c'è il quadro.

## Che cosa è stato provato (L0 e L1, tutto in sviluppo)

| Verifica | Risultato |
|---|---|
| Privacy: messaggi interi mandati a telefoni e TV, 11 giochi | 777 partite, 457.894 viste, nessuna carta o parola altrui |
| Regole contro un arbitro scritto a parte | circa 26.500 partite con tutte le opzioni, 0 difetti |
| Cucù: rientri e vite chiesti da chi non può | 796.552 tentativi, 0 accettati (rifatto dopo le correzioni: 717.292, 0) |
| Mosse non valide mandate al tavolo | 237.240, 0 accettate |
| Uscite, rientri, computer al posto di chi manca, «calmo», tempo per mossa | 13.820 partite, 0 blocchi |
| Partite cominciate sul sito di oggi e continuate con il codice nuovo | 9.987, 0 errori; dopo D1 nessuna resta ferma |

## Difetti trovati e chiusi

| Cod. | Difetto | Correzione | Riprova |
|---|---|---|---|
| D1 (P1) | Una partita in corso all'aggiornamento poteva restare ferma (Mercante, Sette e mezzo, Quiz) | `riprendiDaSola` quando il tavolo si carica | partite del sito vecchio continuate: 0 ferme; prova in `test/table/orologio.test.mjs` |
| D2 (P1) | Quiz: i computer rispondevano tutti nello stesso istante | una sveglia già passata non vale per il computer dopo | prova: almeno il tempo di `pensa` tra una risposta e l'altra |
| D3 (P2) | Con tutti scollegati il tavolo si svegliava e scriveva ogni 5 secondi | si riguarda ogni 10 minuti; quando torna una persona riparte in 3 secondi | da circa 720 scritture all'ora a 6 |
| D4 (P2) | Cucù «calmo»: chi è fuori poteva fermare il computer | una mossa fuori dal giro non apre l'attesa di «Continua» | prova |
| D5 (P2) | Un'accusa scaduta ridava tutto il tempo a chi giocava | la mossa del tavolo fuori dal giro non sposta la scadenza | prova |
| D6 (P2) | «Ognuno gira la sua»: una persona distratta fermava il tavolo (c'era già) | dopo 12 secondi le carte si girano da sole | prova |
| D7 (P2) | Due tocchi veloci erano due mosse (sballo nel Sette e mezzo, squadra saltata nei Mimi) | la stessa mossa entro 450 ms non parte | nel browser: quattro doppi tocchi, quattro mosse sole |
| D8 | Trentuno: il cuore di chi rischia era acceso da subito, prima che le carte si girassero | animazione corretta | misurata istante per istante, con una prova |
| D9 | Cucù: il computer che è fuori cambiava il suo pronostico senza fine nelle simulazioni | lo indica una volta sola | prova |
| D10 | Mercante: il salotto senza partita dava un errore nella pagina | controllo aggiunto | prova |
| D11 (P1) | L'apertura copriva solo la parte sinistra della TV | una regola dei testi delle pagine colpiva l'apertura | partita vera nel browser: copre tutto lo schermo |
| D12 (P1) | «Mazzo sigillato» copriva dadi, carte e il finale | sulla TV è un lucchetto accanto all'impronta; sui telefoni si vede solo al via | partita vera, 230 prove dei pezzi comuni |
| D13 (P1) | Con due o più vincitori niente coriandoli né pedine grandi | la festa manca solo se è pari fra tutti | prova in `test/hub/festa.test.mjs` |
| D14 (P1) | Mercante sulla TV: gli affari uscivano dal bordo | vanno a capo | misura nel browser: 0 px fuori (erano 75) |
| D15 (P1) | Foglio della fine piccolo, con mezzo schermo vuoto | prima si allarga, poi si rimpicciolisce; se è piccolo cresce | foto di 12 giochi |
| D16 (P1) | Tombola: caselle da 33 px | più alte (44-50 px) dove c'è posto; aree di tocco che non si coprono | foto a 360 e 390 |
| D17 (P1) | Chi è fuori nel Cucù, toccando di continuo, poteva rimandare il computer senza fine | vale la sveglia di prima | trovato dalle partite simulate: 40 partite con disturbi per Cucù, Trentuno, Asino e Quiz, 0 difetti |
| D18 (P2) | Cucù a 360 px: la pedina in cima copriva le vite, il nastro tagliava la carta; «decide Anna» quando parte da sola | spazio, frase più piccola, «Tra poco si ridanno le carte» | foto con 4, 8 e 20 posti |
| D20 (P2) | Nel Morto la frase del fantasma finiva sotto «torna in gioco» e copriva la scoperta | un posto solo al centro: «Carla torna in gioco!» prende il posto della frase; a carte scoperte la frase non c'è | foto TV e telefono |
| D19 (P2) | Una mossa rifiutata spostava i pulsanti sotto il dito | l'avviso sta sopra la barra | da vedere su un telefono vero |
| D21 (P2) | Nel giro di prova una clessidra ferma a «0» stava sopra «Tocca a te» | nel giro di prova il tempo per mossa non si manda | prova su tutti i giochi in `test/hub/prova.test.mjs` |
| D22 (P2) | Troppe parole sul telefono (tetto 12, 09 §2.5): Cucù 18, Mercante 16, Tombola 28 | «Sto» e «Pesco» senza sottotitolo, niente «Tizio sta» (si vede sul tavolo), «Porta qui per vendere», «E tre!» solo sulla TV, un cassetto solo «I tuoi numeri» | `hub-partita.mjs`, criterio P |
| D23 (P1) | Cucù sul telefono: la mano che insegna il gesto non compariva e trascinare la carta sul vicino spesso non prendeva, perché il bersaglio era un punto di 0×0 | un riquadro vero sul posto del vicino (`.cu-arrivo`) | `hub-gesti-giochi.mjs cucu`, solo toccando e solo trascinando |
| D24 (P2) | Cucù: carte del tavolo troppo piccole sul telefono (24 px); a carte scoperte la carta al centro copriva quelle dei vicini | tavolo più alto, carte da 40-48 px fino a sei; sul telefono la carta al centro non c'è, sulla TV in 5 e 6 è più piccola e più bassa | foto con 3, 4, 5, 6 e 8 posti su TV, 360, 390 e computer |
| D25 (P3) | Scritte della TV sotto i 28 px (Cucù) e vite più piccole dei nomi (Cucù, Trentuno); «+3» del Quiz a 12 px sul telefono | misure alzate | `hub-partita.mjs`, criteri B-7 e B9 |
| D26 (P1) | Mercante: se un altro comprava mentre il dito era giù, l'elenco scorreva e si comprava un'altra figura (voluta l'uva a 1, comprato il fenicottero a 8) | ogni figura ha la sua chiave e, in tutti i giochi, un pulsante che cambia mossa sotto il dito non si preme (`apps/hub/src/dito.js`) | trovato e riprovato con `hub-gesti-giochi.mjs mercante-in-rete`; prove in `test/hub/dito.test.mjs` e `test/games/mercante-in-rete.test.mjs` |
| D27 (P2) | Mercante sul telefono: con tante figure in vendita e due offerte da decidere le proprie figure sparivano sotto; mentre si apriva un premio la figura scelta si perdeva | «Compra» è una fila sola che scorre di lato e aspetta quando c'è un'offerta da decidere; durante la suspense le mosse restano | foto a 360 e 390, `hub-gesti-giochi.mjs mercante-in-rete` |
| D28 (P0) | Foglio «Regole» del Cucù, da «Tutte»: le schede dei regolamenti uscivano dallo schermo e i nomi «Il Morto» e «Classico» non si leggevano (contrasto 1,03), su telefono e computer | schede sotto la domanda e nel colore del foglio (`menu.css`). Trovato dal gruppo del piano editoriale girando i video | `hub-regole.mjs`, nuova: ogni gioco, tre schermi; con il foglio di prima dà 6 rossi nel Cucù |

Fluidità, con il processore rallentato di quattro volte e la macchina libera: Cucù in 6, TV 57 fotogrammi al secondo (Briscola
60), tocco sul telefono in 84 ms. I numeri più bassi di `qa-esperienza.md` erano presi con la macchina occupata.

## Difetti lasciati, con il motivo
- Nomi, cose, città: una parola unita dal voto si può contestare ancora una volta (P3); il ritmo della lettura fa intuire
  quante parole diverse ci sono (P3).
- Asino in due: due partite su mille finiscono appena date le carte. È la regola: si vede subito il risultato.
- Quiz «Senza fretta», Mimi prima del «Via» e scrittura di Nomi, cose, città: se una persona sparisce manda avanti chi ha
  aperto il tavolo. È scritto nell'aiuto.
- Visti nel browser e lasciati (P2-P3, elenco in `qa-esperienza.md` §2): in 8 nomi tagliati sui telefoni di Asino e
  Trentuno; in 20 scritte piccole sulla TV del Cucù; etichette che per un secondo coprono un numero della Tombola o «E
  tre!» del Mercante. Sono in PRD-33.
