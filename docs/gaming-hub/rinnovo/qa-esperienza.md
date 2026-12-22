# QA indipendente dell'esperienza · giochi di Natale (22/12/2026)

Partite vere nel browser (Chromium di Playwright), con il server del tavolo vero, telefoni che toccano e robot collegati
come telefoni. Nessuna modifica al codice. Codice provato: `b91a31f` per i primi giochi, `d34ba28` per Quiz, Tombola,
Sette e mezzo, finali veloci, prestazioni, giri di prova. **Non riprovate** le correzioni di `d7106ea` e `e25fc9b`.
**Dopo questo rapporto** i sei P1 e parte dei P2 sono stati corretti: `qa.md`, da D11 a D19.
Immagini in `Q` = `/tmp/claude-0/-home-user/ce95d7f8-1d73-59b6-b859-2c64f294a4d6/scratchpad/qa2/` (si cancella con la
macchina). «Tempi veloci» = i tempi del tavolo divisi, solo nella prova.

## 1. Che cosa è stato provato

TV 1920×1080 e 1280×720, telefoni 390×844 e 360×640, sempre aperti insieme.

| Gioco | Posti giocati | Finale visto | Finale NON visto |
|---|---|---|---|
| Cucù Di casa | 4, 5, 20 | 4, 5 | 20 |
| Cucù Il Morto | 3, 8 | 3, 8 | |
| Cucù Classico | 5 | 5 | |
| Trentuno | 2, 4, 8 | 2 | 4, 8 |
| Asino | 2, 4, 8 | 2, 8 | 4 (fermo alla penitenza) |
| Oca | 2, 3, 8 | nessuno | 2, 8 |
| Cavadduzzu | 2, 6, 20 | 6, 20 | 2 |
| Mercante | 3, 4, 20 | 3 | 20 |
| Nomi, cose, città | 2, 5, 20 | 2, 5, 20 | |
| Mimi | 3, 4, 20 | 3 | 4, 20 (squadre) |
| Quiz | 2, 6, 30 | 2, 6 | 30 (arrivato allo spareggio) |
| Tombola | 2, 8, 30 | nessuno | 2, 8, 30 |
| Sette e mezzo | 2, 12 | nessuno | 2, 12 (fino a mano 6 e 4) |

- Errori JavaScript nelle pagine: **zero** in tutte le partite. Il 503 delle API e il 404 di `sw.js` sono del mio server.
- **Riconnessione** (11 giochi su 11, 3 o 4 posti): telefono ricaricato in 0,3-1,5 s, stesso posto; TV in 0,3-1,2 s, senza
  rifare l'apertura né scene vecchie; socket chiuso ripreso in 0,8-1,0 s; senza rete «Non c’è connessione. Riprovo appena
  torna.»; due telefoni insieme e tocchi doppi: solo rifiuti con una frase chiara, la partita va avanti.
- **«Ancora una»** toccato davvero: Cucù in 4 (due partite intere; riparte in 1,6 s, l'apertura non si ripete, semi una volta
  per partita). Quiz in 3: riparte, ma la prova del conteggio non è pulita. Gli altri giochi: non provato.
- **Giri di prova**: 11 giochi × 3 schermi (390, 360, computer): tutti fino in fondo (Nomi con una copia corretta dello
  strumento, vedi P2-1).
- **Meno movimento** (guardato sulla TV): Cucù in 5 fino alla fine; Trentuno, Asino, Oca, Cavadduzzu, Mercante, Nomi, Mimi,
  Quiz, Tombola per 17 s: si capisce tutto, al più una animazione aperta. Nel Mercante «Si estrae» copre «E tre!».

### Prestazioni (CPU rallentata 4×, 32 s; macchina carica, carico 8-14 su 4 CPU: numeri da leggere come confronto)

| Gioco (posti) | TV: fotogrammi/s | TV > 50 ms | TV più lungo | Telefono: tocco → primo cambiamento (mediana, massimo) |
|---|---|---|---|---|
| Briscola (2), confronto | 58 | 0,3% | 117 ms | 38, 184 ms |
| **Cucù (6)** | **34** | **9,2%** | **433 ms** | **326, 434 ms** |
| **Asino (4)** | **35** | **11,0%** | 217 ms | 87, 234 ms |
| **Trentuno (4)** | 40 | 7,6% | 300 ms | 226, 366 ms |
| Cavadduzzu (6) | 49 | 3,1% | 217 ms | 102, 318 ms |
| Mercante (4) | 51 | 2,4% | 333 ms | 232, 421 ms |
| Oca (4) | 50 | 2,4% | 233 ms | 80, 228 ms |
| Sette e mezzo (4) | 56 | 1,0% | 150 ms | 94, 97 ms |
| Quiz (6) | 55 | 1,1% | 150 ms | 81, 162 ms |
| Nomi (4) | 56 | 1,0% | 133 ms | 52, 140 ms |
| Mimi (4) | 58 | 0,3% | 117 ms | 64, 140 ms |
| Tombola (6) | 59 | 0,3% | 100 ms | 42, 72 ms |

I primi tre sono stati misurati con carico 10-12, gli ultimi con 8-9: una parte della differenza è del carico. Nodi:
2.200-2.900 (Mercante fino a 5.400 in 20). Animazioni aperte insieme: al più 51 (Sette e mezzo in 12), 44 (Cucù).

## 2. Difetti

### P0
Nessuno trovato.

### P1
1. **L'apertura copre solo il 59% sinistro della TV** (1140 px su 1920), in tutti i giochi con l'apertura: titolo e pedine a
   sinistra, tavolo scoperto a destra. `Q/intro-900.png`, `Q/mercante-20f/` (prima immagine). Causa: `.intro { max-width:
   var(--larghezza-testo) }` di `apps/hub/src/menu.css:21` (testi delle pagine) colpisce `.intro` di
   `apps/hub/src/intro.css:2`. Correzione: `max-width: none` lì, o un altro nome di classe.
2. **«Mazzo sigillato» torna sul momento finale e copre chi vince.** Visto in Cavadduzzu 6 e 20 («Vince Bastoni!», «Vince
   Spade!»), Mimi 3 (TV e telefono), Asino 2 e 8 (telefono). `Q/cavadduzzu-6/021-tv1920-d.jpg`,
   `Q/mimi-3/029-tel390-d.jpg`, `Q/asino-2/026-tel390-d.jpg`. Causa: `apps/hub/src/tv.js:121` e `partita.js:225` mettono
   `st.table.played` nella chiave; `played` cresce a fine partita (`services/table/src/table.js:426`) mentre i fotogrammi
   finali hanno ancora `phase: 'partita'`. Correzione: togliere `played` dalla chiave: la partita nuova la distingue già
   `spazioScene()` (`scena.js:67`). Mentre scrivevo, `tv.js` nell'albero di lavoro ha già tolto l'etichetta dalla TV (non
   ancora riprovato): **sui telefoni resta** (`partita.js:225`).
3. **Vittoria condivisa: niente festa.** Con due o più vincitori non ci sono semi né pedine grandi, solo il titolo. Cavadduzzu
   in 20, «Vincono Ivana e Olga»: `Q/cavadduzzu-20f/029-tv1920-fine.jpg`, semi 0 su TV e telefoni. Succede ogni volta che in
   due scelgono il cavallo che vince. Causa: `apps/hub/src/festa.js:15` esce se `r.draw`, e `draw` è vero con più di un
   vincitore in Cavadduzzu (`rules.js:165` e `:169`), Cucù, Mercante, Nomi, Quiz, Sette e mezzo. Correzione: uscire solo
   se non vince nessuno o se vincono tutti. Nello stesso foglio la coppa resta tagliata dal nastro.
4. **Mercante sulla TV: gli affari escono dal bordo destro** (64 e 75 px) quando sono in vista le tre carte coperte. 3 posti:
   `Q/mercante-3/018-tv1920-d.jpg`, `Q/mercante-3/012-tv1280-d.jpg`. Causa: `white-space: nowrap` in
   `games/mercante-in-rete/style.css:152`. Correzione: andare a capo, o togliere «gettoni» accanto all'icona.
5. **Foglio della fine sulla TV: testi sotto 28 px, con metà schermo vuoto ai lati.** A 1080p: Cucù 4 posti nomi 23,7, «mani»
   20,6, «Ancora? Decide» 22,3, ultima mano 19-21; Trentuno 24-26; Asino 25-27; Nomi 25-27. `Q/cucu-4/035-tv1920-fine0.jpg`.
   Causa: `adattaFine` (`festa.js:33`) rimpicciolisce tutto un foglio stretto e alto. Correzione: prima le due colonne
   (`.fine.due`, `tv.css:92`), poi lo zoom; togliere «Ultima mano» dalla TV.
6. **Tombola, telefono: caselle da toccare di 33×33 px** (sotto 44) e, con una cartella, 180 px vuoti sotto. 390×844:
   `Q/tombola-2/006-tel390-g.jpg`. Causa: `aspect-ratio: 1` in `apps/hub/src/partita.css:378`. Correzione: caselle più alte
   che larghe quando c'è posto. L'area di tocco si allarga già di 9 px (`tombola/style.css:58`), quindi si tocca, ma due
   aree vicine si sovrappongono.

### P2
1. `tools/e2e/hub-prova.mjs:73` scrive sempre «Bruno», ma nel giro di Nomi esce la M: `npm run e2e:prova` si ferma al
   passo 3. Con «Marco» il giro passa.
2. «Mazzo sigillato» all'inizio copre cose utili: dadi dell'Oca, tempo dei Mimi, carte all'asta, numeri della Tombola; nel
   Quiz non c'è nessun mazzo.
3. **Cucù** · Parte da sola ma la TV dice «Prossima mano: decide Anna» (`frasi.js:179`, usata in `cucu/ui.js:324` e `:589`):
   meglio «Tra poco si ridanno le carte». · 20 posti, TV: nomi 23,8 px, stati 18,4 (`Q/cucu-20/003-tv1920-scena.jpg`);
   telefono 390: «Scambiato» uno sull'altro e tagliati (`Q/cucu-20/012-tel390-d.jpg`). · 360: «Tocca ancora per tenerla» va
   su due righe e taglia la testa della carta (`Q/cucu-20f/012-tel360-d.jpg`); «Sto» e «Cambio» fuori di 7 px in Il Morto
   (`Q/cucu-morto-3/004-tel360-d.jpg`). · Chi è fuori ha 290-447 px vuoti durante la scoperta. · Etichette della mano
   prima («Fuori Bruno», «Cavallo!») sopra le carte nuove (`Q/cucu-4/011-tv1920-d.jpg`).
4. **Sette e mezzo** · In 2 «Hanno sballato tutti» quando ha sballato uno solo (`ui.js:209`): meglio «Bruno ha sballato». · TV in
   2: riquadri larghissimi e carte piccole. · In 12, TV: «Lella» finisce sotto «Computer»; telefono: il posto di turno copre il
   vicino (`Q/sette-12/031-tel390-d.jpg`). · 360: «Grida a Anna» senza i pulsanti in vista (`Q/sette-2/039-tel360-d.jpg`), e si
   dice «Grida ad Anna». · A ogni carta chiesta i pulsanti del coro spariscono e la propria carta salta. · Banco solo a sinistra
   nel telefono in 2.
5. **Tombola, TV**: «Ambo! Bruno» è piccolo (il nome 24 px) e copre 4-5 numeri del tabellone (`Q/tombola-8/`).
6. **Tutte le etichette della TV**: la riga sotto (chi) è 24 px (`apps/hub/src/scena.css:12`, `.5em`).
7. **Asino in 8**: sulla TV «Nonn…», «Zio Pi…» con molto spazio vuoto; sul telefono nomi tagliati e uno sull'altro
   (`Q/asino-8f/074-tel390-d.jpg`). Penitenza a 360: riga del tempo tagliata (`Q/asino-4/045-tel360-d.jpg`).
8. **Trentuno in 8**: telefono, nomi tagliati (`Q/trentuno-8/008-tel390-d.jpg`); TV, «Nonna Ada» esce dal riquadro del turno
   (anche in 4: «Nonna Ac»).
9. **Mimi**: 390, dopo l'ultimo turno 569 px vuoti; in 20 nomi delle squadre tagliati sulla TV; 360, «Azzurri 10» tocca il bordo.
10. **Nomi**: «Stop! Ha finito…» resta sopra la lettura e sopra le pedine del voto (`Q/nomi-2/028-tv1920-scena.jpg`); in 20
    «Fran…», «Mass…», «Zio Pi…» nel foglio della fine; telefono 250-500 px vuoti con poche righe.
11. **Cavadduzzu, palio in 20**: carte delle stazioni sopra la prima riga della classifica (`Q/cavadduzzu-20/015-tv1920-d.jpg`).
12. **Mercante**: «Si estrae» copre «E tre!» e i gettoni (`Q/mercante-20/024-tv1920-g.jpg`).
13. **Oca, 360**: l'avviso su due righe tocca il bordo del suo riquadro.
14. «Tocca un nome per vedere i conti di tutti.» copre il tavolo al primo turno (`Q/sette-2/003-tel390-d.jpg`).
15. La barra «Non c’è connessione» o di una mossa rifiutata sposta la pagina in giù di 50-65 px sotto il dito
    (`partita.css:7`): meglio sopra la pagina, come già fa a `partita.css:62`.
16. Nel foglio della fine a 360 si vedono 1-4 righe (Asino una sola): scorre, ma niente lo dice.

**Titolo della barra**: nella pagina vera non è mai tagliato («Merca in…» era solo delle foto); quando non ci sta sparisce, e
succede per quasi tutta la partita in Cucù, Trentuno, Asino, Mercante, Tombola, Sette e mezzo, Quiz a 390.

## 3. Che cosa va bene
Turno sempre chiaro («Tocca a te», e nell'Oca «Lancia i dadi»); Quiz leggibile fino a 30; Oca, Mimi e il tabellone della Tombola
enormi sulla TV; foglio della fine sempre dentro lo schermo; semi una volta sola; le mani partono da sole; tocchi fuori tempo
rifiutati con una frase.

## 4. Che cosa non è stato verificato
- Telefoni, TV e iPhone veri (DA VERIFICARE SU IPHONE), WebKit, Chromium 94, voce e suoni, trascinamenti con il dito.
- I finali segnati nella tabella; la partita da 4 del Sette e mezzo con il banco che gira (prova non partita per un errore mio).
- Meno movimento nel Sette e mezzo e, per tutti, sul telefono. «Ancora» fuori da Cucù e Quiz.
- «Caricamento» lento (rete lenta vera) e Trentuno in 4 e in 8 fino alla scoperta finale.
- Le correzioni arrivate durante la prova (cuore del Trentuno, doppio tocco, computer del Quiz, partite salvate, «Ognuno gira
  la sua»): il codice provato è quello di prima.
