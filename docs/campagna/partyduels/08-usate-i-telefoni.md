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

## La nostra versione (19,2 secondi, 150 battute al minuto, i tagli cadono sulle battute)

| s | Frase, e dove sta | Che cosa si vede (sempre partite vere) |
|---|---|---|
| 0-1,6 | «Amici a casa?», in basso a destra, davanti ai cavalli | la corsa del Cavadduzzu sulla TV, da vicino |
| 1,6-3,6 | «Niente carte?», al centro e grande, poi vola via | la mano cala il cavallo sul telefono, sulla TV è «Scopa!» |
| 3,6-5,6 | «Usate i telefoni!», al centro, poi vola via e resta il codice | il telefono inquadra il codice sulla TV |
| 5,6-7,2 | nessuna: si leggono i nomi | Nonno, Luca e Giulia si siedono al tavolo uno dopo l'altro |
| 7,2-8,4 | «29 giochi», al centro: il numero corre da 1 a 29 | Scopa |
| 8,4-14,0 | il nome del gioco, ogni volta in un punto diverso (0,8 s l'uno) | L'oca, Burraco, Cucù, Scacchi, Quiz, Briscola, La tombola |
| 14,0-16,0 | «Ognuno ha le sue carte», in una fascia scura al centro | quattro telefoni della stessa mano di Briscola |
| 16,0-19,2 | chiusura | il tavolino fa l'occhiolino, desco.games |

**Il testo** (due correzioni di Sergio del 23/12: «il testo si confonde con lo sfondo, è statico ed è sempre fisso in alto», poi, sul solo contorno
scuro, «sono ancora troppo poco visibili, magari devi riempirli con una card o uno sfondo»). Vale per tutti i Reel: ogni scritta sta su una **card piena** di un
colore solo, con bordo e ombra scuri, poche parole grandi, una per battuta, un posto diverso a ogni scena, mai sopra la mano, il codice o la carta che conta.
Sui tavoli veri la card è rossa con il testo bianco (crema e giallo si confondono con carte e pulsanti) e lo sfondo si scurisce finché c'è la scritta; nei cartoni è
crema con il testo scuro e la parola detta in rosso (`cartone.js`: `parole()` e `cartello()`). Prima della resa si guardano i fotogrammi a 360 px di larghezza.

Il codice QR e l'indirizzo del tavolo di prova porterebbero al computer che registra: nel video il codice porta a `https://desco.games/`, così chi lo inquadra arriva
sul sito. È l'unica cosa cambiata nelle schermate (`copioni/sala.mjs`). Niente voce, quindi niente etichetta AI. Il numero 29 è quello di `games/index.js` al 23/12:
**se cambia prima dell'uscita, il video si rifà**.

## Un difetto dell'app trovato registrando

Nella TV in attesa, con tante persone al tavolo, il codice QR scende: da 16 persone è tagliato, da 23 è fuori dallo schermo (1600×900), e la pagina non scorre. La
Tombola e il Quiz arrivano a 30. Segnalato in bacheca; qui non si è toccato il codice dell'app.

## La versione per l'annuncio (24/12)

**25/12: TikTok ha rifiutato la promozione di questo video** (motivo generico; la causa più probabile è il codice QR). Non si ripropone come annuncio: si usa V3,
con la lista in [`../regole-annunci-piattaforme.md`](../regole-annunci-piattaforme.md). L'esame qui sotto guardava solo le regole legali.

**Sì di Sergio il 24/12**: esce il 2/1 alle 18:30 al posto di V2. Il sì vale per il post, non per la pubblicità.
Su TikTok è uscita il 25/12 alle 12:04 (anticipata su richiesta di Sergio, per promuoverla): il 2/1 esce solo su Instagram e Facebook.

V2 non può diventare un annuncio: mostra il cartello «La tombola», la scheda «Tombola» sulla TV in attesa (B3) e la corsa del Cavadduzzu (come R4). La
variante è la stessa pagina con `?annuncio` e si rende con `SCIA= PARTI=4 fai.sh "film/usate-i-telefoni.html?annuncio" V2-annuncio`. V2 resta com'era.

| Scena | V2 | Annuncio |
|---|---|---|
| apertura | corsa del Cavadduzzu | i dadi del Gioco dell'oca |
| TV in attesa | Tombola | Scopa in quattro, a coppie (`GIOCO=scopa QUANTI=4 copioni/sala.mjs`) |
| primo gioco | L'oca | Asino |
| secondo gioco | Burraco | Domino |
| ultimo gioco | La tombola | Dama |

Il Burraco è uscito per prudenza: `ricerca/proprieta-intellettuale.md` lo dà libero ma lascia un dubbio sulla classe 41.

**Misure**: 19,2 s, -16,2 LUFS, picco -3,7 dBFS, lampi sotto il limite; il codice QR letto dal video porta a `https://desco.games/`. Mai visto né ascoltato su un telefono.

### Controllo con la lista legale, come inserzione

Fatto il 24/12 da chi ha montato il video, su un fotogramma ogni mezzo secondo, con `docs/organizzazione/consegne/legale/controllo-materiali.md`. **Non è un parere legale.**

| Righe | Esito |
|---|---|
| A1-A3 | A posto: niente denaro, premi o «gratis», nel video e nei testi |
| A4, A7, A8, A9 | A posto: nessuna app da scaricare, nessuna promessa sui dati, nessun confronto, niente leghe |
| A5 | 29 giochi contati il 24/12 (`games/*/rules.js`). **Da ricontare prima dell'uscita e prima dell'annuncio** |
| A6 | A posto: il testo dice «una TV con il browser, o un computer collegato alla TV» |
| B1 | A posto: nessuna moneta, nessun gettone. Il panno verde è quello di Desco, senza fiches. I cuori del Cucù sono vite |
| B2, B3 | A posto: né Sette e mezzo, né Mercante in fiera, né Tombola, nel video e nei testi |
| B4 | A posto per Scopa, Briscola, Cucù, Dama, Scacchi, Domino e Gioco dell'oca. **Asino**: gioco tradizionale (`ricerca/carte-italiane.md`, scheda 51), ma il nome non è stato cercato fra i marchi |
| C1-C5 | A posto: stanza e mano disegnate in codice e dichiarate nel testo, niente voce, schermi da registrazioni vere |
| C6 | **Da fare quando si crea l'annuncio**: su TikTok «Contenuto promozionale» acceso; su Meta la dicitura la mette la piattaforma |
| D1-D3, D5, D6 | A posto: nessuna persona vera o generata |
| D4 | **Da fare quando si crea l'annuncio**: pubblico dai 18 anni. Il video ha animali disegnati, quindi il limite di età va messo sempre |
| E1-E4 | A posto: musica e suoni sintetizzati da `tools/campagna/nativo/suono.py`, nessun brano o suono di altri |
| E5-E8 | A posto: niente voce né immagini generate, carte disegnate da Desco, caratteri con licenza OFL |
| F1-F4 | A posto: si legge solo desco.games, nomi inventati, nessun codice di tracciamento |

**Esito**: nessuna riga che blocca, con le tre cose da fare segnate sopra. Restano aperti due rischi del registro: le piattaforme possono scambiare un annuncio con
le carte per gioco d'azzardo e rifiutarlo (R17), e per le inserzioni a pagamento il registro chiede un parere (R16). Decide Sergio.
