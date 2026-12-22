# desco.games: i giochi di Natale sono la porta d'ingresso (22/12/2026)

Richiesta di Sergio del 22/12/2026; decisione G32 in `docs/DECISIONI.md`. **Pubblicato lo stesso giorno alle 18:07 con il sì
di Sergio**. Le parti seguono l'ordine che ha chiesto lui.

> La testata, i tre passi e l'ordine dell'Inizio descritti qui sono cambiati con G33: vale `presentazione.md`.

## A. Homepage

| Prima | Adesso |
|---|---|
| Testata con una Briscola disegnata e «Gioca» | Testata rossa «I giochi di Natale»: tre partite vere (Tombola, Cucù, Cavadduzzu) sulla TV e sul telefono |
| Sul telefono nessun gioco di Natale nella prima schermata | Testata e prima locandina nella prima schermata |
| Il Natale dopo 13 classici | Gli 11 giochi di Natale subito sotto la testata |
| Le caselle del codice occupavano la parte centrale | «Ho un codice», che apre le caselle |
| Il funzionamento solo in un'altra pagina | «Come funziona» in tre passi con le figure, una volta sola |

Ordine: testata, giochi di Natale, come funziona, classici, giochi da tavolo, leghe, piè di pagina. Chi ha già giocato
trova la sua fila «I tuoi giochi» prima della spiegazione, e il pulsante grande propone il gioco che apre di più. Dal
7 gennaio la pagina torna da sola a Desco e ai Classici (`stagioneFeste`).

## B. I giochi

Ogni gioco ha una scena disegnata sua (`apps/hub/src/locandine.js`), una frase breve, quante persone, quanto dura, se si gioca
anche da soli, il pulsante, una pagina con le schermate di una partita vera e un indirizzo da mettere nei post.

| Gioco | Scena | Indirizzo |
|---|---|---|
| Tombola | tendone rosso, paniere, cartella | `/tombola` |
| Cucù | orologio a cucù di notte e carte | `/cucu` |
| Sette e mezzo | panno verde sotto la lampada | `/sette-e-mezzo` |
| Mercante in fiera | figure della fiera sotto le luci | `/mercante-in-fiera` |
| Cavadduzzu | la corsa dei cavalli | `/cavadduzzu` |
| Quiz delle feste | il pulsante e la domanda | `/quiz` |
| Gioco dell'oca | il percorso con l'oca | `/gioco-dell-oca` |
| Asino | l'asino sotto le stelle | `/asino` |
| Trentuno | tre figure e il 31 | `/trentuno` |
| Mimi | le due maschere | `/mimi` |
| Nomi, cose, città | la lavagna con la lettera | `/nomi-cose-citta` |

Tutti insieme: `/natale`. Anche gli altri giochi hanno pagina e indirizzo. Mimi, Mercante in fiera e Nomi, cose, città
dicono «Solo in gruppo»: da soli non si giocano. Il Burraco non ha le schermate, perché il suo tavolo sta cambiando in
un altro ramo.

## C. Audit di interfaccia ed esperienza

| Che cosa | Problema | Scelta |
|---|---|---|
| Testata | non parlava di Natale e la partita era una figura generica | sostituita |
| Carte dei giochi di Natale | tutte rosse uguali | sostituite con le locandine |
| «I più giocati» | non era vero: era un elenco fisso | eliminato, ora «Classici» |
| `#/gioca` e `#/giochi` | due cataloghi quasi uguali | accorpati, i vecchi indirizzi valgono ancora |
| Pagina del gioco | senza il gioco: solo testo | migliorata con le schermate vere |
| Caselle del codice sul telefono | occupavano la prima schermata di chi arriva | accorpate dietro «Ho un codice» |
| Come funziona | lontano da chi arriva per la prima volta | migliorato: tre passi nell'Inizio |
| Conto per aprire un tavolo | si scopriva solo alla fine | migliorato: si dice prima, a chi non è entrato |
| Menu a sinistra del computer | tagliato in basso a 768 px | migliorato |
| Motto, colori, caratteri, pulsanti, leghe | funzionano e sono gli stessi dell'app | mantenuti |

## D. Telefono

Disegnato per 390 px: una colonna, con le locandine grandi (Tombola, Cucù, Cavadduzzu) alternate a coppie. Controllato a
320, 360, 390, 820, 1366 e 1920 px: niente scorrimento di lato, niente tagliato dal bordo, pulsanti abbastanza grandi.

Rete lenta simulata (1,6 Mbit/s, processore quattro volte più lento, file compressi):

| | Prima | Adesso |
|---|---|---|
| Primo contenuto sullo schermo, Inizio | 3,9 s | 2,9 s |
| Primo contenuto, pagina di un gioco (`/tombola`) | non misurato: era la stessa app, che disegna solo a codice caricato | 2,2 s |
| L'app risponde ai tocchi, Inizio | 3,9 s | 4,9 s |
| Dati della prima visita, Inizio | 700 kB | 775 kB |

Si vede prima, ma l'app risponde circa un secondo dopo: le immagini della testata, i caratteri e la pagina già scritta
passano prima del codice. La seconda e la terza partita della testata si scaricano solo a pagina pronta. Il peso vero è il
codice di tutti i giochi in un file solo (490 kB compressi), com'era già: vedi H.

## E. I percorsi

| Chi | Passaggi | Dove si poteva perdere | Che cosa è cambiato |
|---|---|---|---|
| A, nuovo | Inizio, gioco, «Come giocate?», partita | non vedeva il Natale e non capiva il telefono e la TV | testata, locandine e tre passi; «Gioca ora» scende alla lista (Sergio, 22/12 sera) |
| B, da Instagram | `desco.games/cucu`, «Gioca» | il link portava all'Inizio e il gioco andava cercato | un indirizzo per gioco, con la sua anteprima; funzionano anche `/Cucù` e i link con `utm` |
| C, con amici | gioco, «Con gli amici», conto, tavolo, codice QR | il conto chiesto a sorpresa | «Per aprire il tavolo serve un account» detto prima; chi entra con il codice non ne ha bisogno (2 tocchi) |
| D, abituale | Inizio, suo gioco | rivedeva la presentazione | il suo gioco nel pulsante grande e «I tuoi giochi» in alto |

**Punto di abbandono che resta**: per aprire un tavolo con gli amici serve un account (G26, scelta di Sergio). È il
passaggio più lungo di tutti.

## F. Motori di ricerca e anteprime

Titolo, descrizione, indirizzo canonico, immagine di condivisione e dati strutturati per ogni pagina; testo leggibile
senza JavaScript; `sitemap.xml` e `robots.txt`; vecchie strade ancora valide e reindirizzamenti per le scritture più comuni
(`games/indirizzi.js`, `pagine.js`, `apps/hub/src/titoli.js`).

## G. Prove

- `npm test`: 2199 prove, nessuna rossa; dopo gli ultimi ritocchi rilanciate le 706 di hub, strumenti, qualità e documenti.
- `npm run e2e:sito`: 31 indirizzi, 99 collegamenti, sei misure, i quattro percorsi, fuori dalle feste, ogni locandina.
- Partite dal menu alla fine (tavolo, tocchi, solitario, senza rete, regole, account, consenso, trasmissione) e giri di
  prova di tutti i giochi.
- `hub-account-vero` (registrazione, conferma dell'email, tavolo aperto con l'account, ospite che entra), con un database vero
  in locale: 22 percorsi su 22. Due passi erano vecchi (il codice della TV, le partite degli ospiti dopo G28): aggiornati.
- `csp-prova`: nessuna violazione sulle pagine del sito; i suoi passi del tavolo e delle leghe erano già da rifare.
- **Non verificato**: telefoni e TV veri, iPhone (WebKit), TV vecchie, anteprime dentro WhatsApp e Instagram.

## H. Che cosa resta

1. Dividere il codice dei giochi, così l'Inizio scarica solo ciò che serve: è il guadagno più grande sulla velocità.
2. Prova su telefoni, iPhone e TV veri (PRD-26).
3. Le schermate e l'anteprima del Burraco quando il suo ramo è unito (`tools/e2e/foto-sito.mjs`, poi `HA_FOTO`).
4. Dopo la pubblicazione: mandare la sitemap a Google Search Console (serve l'accesso di Sergio).
5. Se i numeri dicono che in molti si fermano al conto, ridiscutere G26 con Sergio.

## I. Lo stesso stile anche dopo l'Inizio (22/12, sera)

Sergio, guardando il tavolo della Tombola sul computer: «ci sono alcune schermate che non hai aggiornato». Aveva ragione: lo
stile nuovo si fermava alla scheda del gioco. Ogni schermata è stata fotografata a cinque misure e portata alla stessa
direzione.

| Schermata | Prima | Adesso |
| --- | --- | --- |
| Tavolo prima del «Via!» | gioco in un'etichetta piccola, colonna stretta anche sul computer | scena del gioco in alto; sul computer due colonne, con il QR per far entrare gli altri |
| «Come ti chiami?», partita iniziata, attesa | solo testo | la scena del gioco |
| Tutti i fogli (come giocate, cambia gioco, regole, menu) | bianchi | verdi come il tavolo, con le scene e le miniature |
| Catalogo dei classici | carte rosse e blu uguali | 18 scene disegnate, una per gioco (`locandine-classiche.js`) |
| Accedi, Registrati, Profilo, Entra, Classifiche sul computer | testo sparso a tutta larghezza | un pannello al centro |
| Il tuo mazzo | carte che si coprivano, sul bianco | carte separate, sul verde |
| Dove si vede il tavolo | icona di un telefono anche sul computer | icona del computer |
| Il tavolo non c'è più | solo testo | l'asinello di Desco |

Regola: la scena segue la persona. Una schermata nuova che parla di un gioco usa `insegna()` o la miniatura, non un'etichetta.
