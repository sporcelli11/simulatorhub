# 01b · Benchmark delle piattaforme internazionali di giochi di carte e dei riferimenti «telefono + TV»

Data: 04/12/2026. Autore: agente 1 della squadra del redesign (ricerca competitiva, parte B: piattaforme
internazionali e riferimenti «telefono + TV»). Che cosa contiene: le 5 piattaforme internazionali più utili a
Tavolata (più una sesta di complemento), provate davvero con partite contro il computer; due riferimenti per il
modello «il telefono è la mano, la TV è il tavolo»; le convenzioni che i giocatori conoscono già; il confronto con
Tavolata di oggi; raccomandazioni con priorità e file da toccare. Nessun file di codice è stato modificato.

Documenti vicini: `01a-benchmark-italia.md` (parte A: piattaforme italiane, Board Game Arena compresa),
`02-benchmark-regole.md` (regole e varianti), `03-ux-partita.md` (modello d'interazione della partita),
`04-architettura-navigazione.md` (rotte, scheda, configurazione). Dove la parte A ha già una raccomandazione uguale,
qui si rimanda e non si ripete.

## Come leggere questo documento

- **[verificato]**: l'ho visto io in Chromium (Playwright), il 04/12/2026, come ospite e senza account, su desktop
  1366×768, su telefono simulato Pixel 7 o su TV 1920×1080. Accanto c'è il nome della schermata.
- **[da fonte]**: lo dicono la pagina del sito, lo store, una guida ufficiale o una stima di traffico. C'è il link.
  Le stime di traffico (Semrush) sono stime, non dati dei siti.
- **non verificato**: non l'ho visto e non ho una fonte. Non va usato come prova.
- Le schermate dei concorrenti **non sono nel repository** (è pubblico). Stanno nella cartella di lavoro della
  squadra, `scratchpad/team/shots/<sito>/`, con l'indice `scratchpad/team/shots/INDICE-mondo.md`. Qui scrivo solo
  il nome del file, per esempio `worldofcardgames/07-rummy-tre-carte-pulsante-meld`.
- Le schermate di Tavolata citate sono quelle del repository, in `tools/e2e/out/`. Il codice citato è quello del
  commit `0ada5da`.
- Niente iPhone: tutto ciò che riguarda Safari è **DA VERIFICARE SU IPHONE**.

## In breve

- **Le 5 piattaforme**: **cardgames.io** (la più visitata tra i siti di carte classiche, ~14,8 milioni di visite al
  mese), **World of Card Games** (Rummy con aiuti per chi inizia: il modello delle combinazioni), **CardzMania**
  (50+ giochi, la più configurabile, combinazioni automatiche), **Trickster Cards** (il miglior «gioca con gli amici»:
  codice d'invito, posti, computer nei posti vuoti), **Solitaired** (~22-27 milioni di visite al mese: il riferimento
  per suggerimenti, annulla e mossa automatica). Di complemento **PlayingCards.io** (tavolo virtuale con codice
  stanza, telefono e computer insieme). Riferimenti «telefono + TV»: **AirConsole** e **Jackbox**.
- **Provato davvero**: 9 prove di gioco (6 giochi diversi) su 6 siti di carte, più l'ingresso su AirConsole e Jackbox. Partite intere: Briscola su cardgames.io (desktop, persa 17-103),
  una mano intera di Hearts su Trickster (13 prese con 3 computer, tavolo privato con codice), una mano intera di Gin
  Rummy su cardgames.io. Pezzi lunghi: Rummy su World of Card Games (circa 25 turni, 2-3 mani, combinazioni e 5
  attacchi), Canasta su CardzMania (circa 5 turni). Pezzi brevi: Hearts (passaggio delle carte) su cardgames.io e su
  World of Card Games da telefono, Klondike su Solitaired, Rummy a mano libera su PlayingCards.io (computer +
  telefono nella stessa stanza). Ingresso completo TV + telefono su AirConsole; ingresso dal telefono su Jackbox.
- **Le convenzioni più forti**: la carta scelta si alza e si toglie ritoccandola; i pulsanti d'azione compaiono solo
  quando l'azione è possibile, accanto alle carte; si pesca toccando il mazzo; una frase fissa dice che cosa fare
  adesso; contro il computer si gioca subito e si configura dopo; regole e suggerimenti dentro il gioco; carte
  giocabili accese e le altre spente; tabella di fine mano con le voci del punteggio; nel «telefono + TV» codice corto
  + QR + indirizzo corto, posti vuoti visibili, il primo arrivato conferma che ci sono tutti.
- **I punti deboli più gravi di Tavolata** (visti con occhi internazionali): nessun aiuto contestuale al gioco
  (suggerimenti, carte compatibili accese) nei giochi a combinazioni; pannello della mano del Burraco affollato, con
  azioni sempre presenti e spente invece che contestuali; fine mano e fine partita povere, sulla TV anche impaginate
  male; la TV come tavolo è poco usata (spazi vuoti, nessuna memoria dell'ultima mossa per giocatore, nessun posto
  vuoto nel salotto); nessuna impostazione della partita per il giocatore (velocità, suggerimenti, conferma).

---

## 1. Scelta delle 5 piattaforme e dei 2 riferimenti «telefono + TV»

### 1.1 Criteri

1. **Popolarità**: visite mensili stimate (Semrush) per i siti, download e recensioni per le app, numeri d'uso
   pubblicati dai siti stessi.
2. **Varietà**: quanti giochi e quante famiglie (prese, combinazioni, solitari), quanto sono vicini a quelli di
   Tavolata (Briscola, Burraco, Scala 40, Ramino in arrivo, Solitario in arrivo).
3. **Qualità UX riconosciuta**: aiuti per chi inizia, chiarezza sul telefono, giudizio dopo la prova.
4. **Accessibilità per la prova**: si gioca nel browser come ospite, contro il computer, senza account.

### 1.2 Le scelte

| # | Piattaforma | Popolarità (fonte) | Giochi vicini a Tavolata | Accesso per la prova | Perché è nella lista |
|---|---|---|---|---|---|
| 1 | **cardgames.io** | ~**14,77 mln** di visite a luglio 2025, sessione media 23 min ([Semrush][cg-sem]); ~13,85 mln in un confronto di aprile 2026 ([Semrush][cg-sem2]) [da fonte] | Gin Rummy, Briscola, Hearts, Solitario, Scala/Rummy | Browser, nessun account, nessun nome [verificato] | Il sito di carte classiche più visitato: è «la norma» per milioni di persone |
| 2 | **World of Card Games** | ~**530 mila** visite ad agosto 2025, ~415 mila a ottobre ([Semrush][wocg-sem], [Semrush][wocg-sem2]) [da fonte]; «LIVE 500 playing 273 tables» in home [verificato `01-home-catalogo`]; Rummy: «Games played here: 248,000», durata media 30 minuti ([pagina][wocg-rummy]) [da fonte]. Il suo Gin Rummy è distribuito anche da Arkadium («By World of Card Games») [verificato `arkadium/01-…`] | Rummy (parente stretto di Ramino, Scala 40, Burraco), Gin Rummy, Hearts | Browser, ospite con nome automatico, la partita parte da sola [verificato] | Il modello più guidato per le combinazioni: suggerimenti con frecce, pulsante «Meld» contestuale |
| 3 | **CardzMania** | In home: 238 mila utenti, 875 mln di clic, 175 varianti, 50+ giochi [verificato `01-home-catalogo`] | Canasta (parente del Burraco), Rummy, Scopa e altri | Browser, «No Ads, No Sign Up», partita già avviata con i computer [verificato] | La più configurabile (preset + opzioni) e la più automatica nel calare |
| 4 | **Trickster Cards** | App iOS: ~141,6 mila installazioni, 6-7 mila utenti attivi al mese ([AppGoblin][tr-app]) [da fonte]; sito web gratuito | 9 giochi a prese (Hearts, Spades, Euchre, Bridge…) | Browser, ospite con nome scelto da me (generico), tavolo privato con codice [verificato] | Il miglior flusso «gioca con gli amici»: posti, codice di 5 lettere, computer nei posti vuoti, aiuti progressivi |
| 5 | **Solitaired** | ~**22,1 mln** di visite a novembre 2025, 26,9 mln a ottobre ([Semrush][sol-sem]) [da fonte] | Klondike e altri solitari (Tavolata ha «Solitario» in arrivo) | Browser, partita già pronta [verificato] | Il più visitato del campione: modello per suggerimento, annulla, mossa automatica, statistiche |
| 6* | **PlayingCards.io** (complemento) | ~109 mila visite a novembre 2025 ([Semrush][pc-sem]) [da fonte] | Rummy, Gin Rummy, Hearts, Crazy Eights su un tavolo virtuale | Browser, stanza con codice, si entra dal telefono [verificato] | L'unica piattaforma di carte del campione nata per «più dispositivi nella stessa stanza» |

\* **Sovrapposizione con la parte A.** cardgames.io è anche nella parte A, ma lì è provata solo la Briscola sul
telefono. Qui la guardo per altri giochi (Gin Rummy, Hearts, Briscola su desktop) e per il catalogo. Perché le due
parti diano **10 piattaforme distinte**, aggiungo PlayingCards.io come sesta, provata davvero. Il supervisore sceglie
se contarla al posto di cardgames.io.

**Riferimenti «telefono + TV»** (non contano tra i 10):

| Riferimento | Popolarità (fonte) | Che cosa ho provato | Perché |
|---|---|---|---|
| **AirConsole** | App Android 10 mln+ download, 4,8★ su 300 mila recensioni [verificato `airconsole/02-…`, pagina di Google Play]; [sito][ac-info] | Ingresso completo: schermo grande con codice e QR, un telefono che entra, conferma del capo, catalogo sulla TV | Il riferimento più vicino a Tavolata: il browser del grande schermo è la console, i telefoni sono i controller |
| **Jackbox** (jackbox.tv) | Party Pack: in genere 4-8 giocatori ([Wikipedia][jb-wiki]), più un pubblico fino a 10.000 persone ([guida][jb-stream]) [da fonte] | Ingresso dal telefono: codice + nome, codice sbagliato | Lo standard «codice di 4 lettere» delle serate in salotto; il gioco però si compra, quindi la parte TV è solo [da fonte] |

### 1.3 Scartate, e perché

| Piattaforma | Motivo | Prova |
|---|---|---|
| Board Game Arena | Lasciata alla parte A (`01a-benchmark-italia.md` §2.5) | — |
| VIP Games | Il catalogo ha Scopa, Briscola, Tressette, Rummy, Gin Rummy, ma per giocare chiede Facebook, Google o email | [verificato `vipgames/01-…`, `02-…`] |
| Arkadium | Grande portale, ma il suo Gin Rummy è il motore di World of Card Games; pubblicità ovunque e «Remove ads with Arkadium Plus» | [verificato `arkadium/01-…`] |
| PlayOK | Niente computer: si gioca solo con persone (e i giochi italiani non ci sono più, vedi parte A) | da fonte (parte A); non provato qui |
| Microsoft Solitaire Collection, Pogo, GameDuell | Non provati (app o account; GameDuell ha partite a pagamento) | non verificato |

Altri riferimenti «TV come tavolo, telefono come mano», solo da store: **Play Table** per Android
([Google Play][playtable]) e **The Card Table** per iPad e iPhone ([App Store][cardtable]) [da fonte]. Non provati.

---

## 2. Le piattaforme una per una

### 2.1 cardgames.io (Gin Rummy, Briscola su desktop, Hearts)

**Perché conta.** È il sito di carte classiche più visitato [da fonte][cg-sem]. Ogni gioco è una pagina che è già il
tavolo; regole e opzioni stanno nello stesso posto. È il «minimo che la gente si aspetta».

**Accesso e che cosa ho provato davvero.** Nessun account, nessun nome. Gin Rummy su desktop: una mano intera (circa
6 turni, persa per «knock» di Bill) e l'inizio della seconda; Gin Rummy sul Pixel 7 (avvio e mano). Briscola su
desktop a 2: una partita intera, persa 17-103. Hearts: la fase di passaggio delle tre carte.

**Giochi in comune o vicini.** Briscola (uguale), Gin Rummy (parente di Ramino e Scala 40), Solitario.

**Le 8 dimensioni**

- **Menu e organizzazione dei giochi.** Griglia di icone con categorie e 10 lingue, anche l'italiano; pubblicità
  [verificato `01-home-catalogo`]. Ogni pagina gioco ha in alto New Game · Rules · About · Options · Multiplayer ·
  Statistics [verificato `02-ginrummy-avvio`].
- **Configurazione della partita.** Il numero di giocatori sta accanto a «Deal» (Briscola: Players 2 · 3 · 4)
  [verificato `13-briscola-config-giocatori`]. Il resto nelle opzioni: livello del computer Easy/Medium/Hard, mazzo
  spagnolo, mostra i punti degli avversari, mostra i valori delle carte, suoni, velocità [verificato
  `14-briscola-opzioni-livello-mazzo`]; per Gin Rummy «Show scorecard», «Sort cards by rank», «Show warnings»,
  **Game speed a 5 passi**, e per tutti tema scuro, **Photosensitive mode**, coriandoli, avversari personalizzabili
  [verificato `03-ginrummy-opzioni`].
- **Preparazione.** «Click Deal to start the game» [verificato `02-ginrummy-avvio`]; le carte arrivano una alla volta,
  animate [verificato `04-ginrummy-distribuzione`].
- **Gameplay.** Un clic sul mazzo pesca, un clic su una carta della mano la scarta [verificato `08-…`, `10-…`].
  In Hearts il clic **alza** la carta di circa 15 px; un secondo clic la riabbassa; con tre carte alzate compare una
  grande freccia per passarle [verificato `18-hearts-selezione-multipla-3-carte`]. La mano si riordina **trascinando**
  una carta [verificato `12-ginrummy-trascina`].
- **Interazione con il tavolo.** All'inizio del Gin Rummy un pulsante **PASS** compare accanto alla carta scoperta,
  solo quando si può rifiutarla [verificato `06-ginrummy-pass-contestuale`]. «KNOCK» resta visibile ma **barrato**
  finché non si può bussare [verificato `05-ginrummy-mano`]. La carta pescata va in fondo a destra
  [verificato `08-ginrummy-pescata`].
- **Gestione delle informazioni.** Riquadri **dal vivo** «Melds: ♣5♣6♣7» e «Deadwood (54)»: il gioco dice in ogni
  momento quanto vale il resto [verificato `05-ginrummy-mano`]. Riquadro giallo con l'azione successiva («Now you must
  discard a card… (or knock if you can)») [verificato `08-…`]. In Briscola: briscola sotto il mazzo, contatore 34,
  punti di ciascuno, riquadro del punteggio totale [verificato `15-…`], tabella dei valori delle carte nell'angolo
  [verificato `13-…`], cappello del mazziere [verificato `13-…`].
- **Feedback visivi.** Pescata dell'avversario animata, messaggio «Bill's turn.» [verificato `10-…`]; «Bill takes the
  trick, 22 points.» [verificato `16-briscola-presa-in-corso`]; avatar con espressioni (triste quando perdi)
  [verificato `11-…`].
- **UX complessiva.** Semplice, prevedibile, tutto in una pagina; la pubblicità è l'unico disturbo. Sul telefono la
  mano usa tutta la larghezza con indici grandi [verificato `19-ginrummy-telefono`].

**Simulazione in 10 punti (Gin Rummy, desktop)**

| Punto | Che cosa succede | Marca |
|---|---|---|
| 1. Avvio | La pagina è il tavolo; «Deal» | [verificato `02-…`] |
| 2. Carte iniziali | 10 carte distribuite una alla volta, una carta scoperta | [verificato `04-…`] |
| 3. Selezione | Nessuna selezione per scartare: un clic scarta. In Hearts clic = carta alzata, più carte insieme | [verificato `10-…`, `18-…`] |
| 4. Combinazioni | Riconosciute da sole e mostrate dal vivo («Melds», «Deadwood») | [verificato `05-…`] |
| 5. Spostare le carte | Clic per pescare e scartare; trascinamento per riordinare la mano | [verificato `08-…`, `12-…`] |
| 6. Annullare | Nessun annulla. In Hearts un secondo clic toglie la scelta | [verificato `18-…`] |
| 7. Pescate e scarti | PASS contestuale all'inizio; pescata dal mazzo con un clic; frase con la prossima azione | [verificato `06-…`, `08-…`] |
| 8. Di chi è il turno | Frase nel riquadro giallo («Bill's turn.») | [verificato `10-…`] |
| 9. Avversari | Avatar con nome; pescata e scarto animati; espressioni | [verificato `10-…`, `11-…`] |
| 10. Fine | «Bill wins this round / Round ended by knocking!», tabella Round/Score/Bonus/Total, mani divise in combinazioni e resto, «Hide scorecard and show cards», «Play next round» | [verificato `11-ginrummy-fine-mano-punteggi`] |

**Briscola (desktop), in breve.** Avvio con «Deal» e numero di giocatori accanto [verificato `13-…`]; un clic gioca
la carta; presa annunciata con i punti [verificato `16-…`]; fine «BILL WINS!» con tabella Points · Tricks · Aces ·
Threes · Briscolas e «Start a new game!» [verificato `17-briscola-fine-partita`]. La parte A descrive la stessa
Briscola sul telefono.

**Mazzo e carte.** Francesi con indici grandi; per la Briscola carte con numeri agli angoli in stile spagnolo
[verificato `15-…`] (la parte A le giudica poco «italiane»).

**Da adottare:** contatore dal vivo dell'obiettivo (come «Deadwood»); azione contestuale accanto alla pila a cui si
riferisce (PASS); azione non possibile visibile ma chiaramente spenta solo quando serve a far capire che esiste
(KNOCK); tabella di fine mano con le voci e le mani aperte; velocità di gioco; tema scuro e modalità per
fotosensibili; riordino della mano trascinando.

**Da evitare:** pubblicità; nessuna guida per chi non conosce il gioco oltre al testo delle regole.

---

### 2.2 World of Card Games (Rummy, Hearts)

**Perché conta.** È il modello più guidato per i **giochi a combinazioni**, la famiglia più difficile per Tavolata
(Burraco, Scala 40, Ramino). Gira anche su portali terzi (Arkadium) [verificato `arkadium/01-…`].

**Accesso e che cosa ho provato davvero.** Ospite con nome automatico («Guest 771») [verificato `01-home-catalogo`].
Rummy su desktop contro 3 computer: circa 25 turni su 2-3 mani, con combinazioni calate e 5 attacchi a combinazioni
esistenti. Fine partita **non raggiunta** (non verificata). Hearts sul Pixel 7: passaggio delle carte.

**Giochi in comune o vicini.** Rummy (stessa famiglia di Ramino, Scala 40, Burraco), Gin Rummy, Hearts.

**Le 8 dimensioni**

- **Menu e organizzazione dei giochi.** Riquadri illustrati con il numero di giocatori in diretta, «LIVE 500 playing
  273 tables», categorie, classifica [verificato `01-home-catalogo`]. Su Arkadium lo stesso motore mostra il menu
  completo: «New game · PLAY BOTS», «Join table · PLAY PEOPLE», «Browse tables», «Host table», «Join private table»,
  «Learn» [verificato `arkadium/01-…`].
- **Configurazione della partita.** Sul sito la partita contro i computer parte senza chiedere nulla [verificato
  `02-…`]. Tavolo privato: «Host table» → «Private table» → nome del tavolo; due amici e due computer nei posti vuoti
  ([pagina][wocg-rummy]) [da fonte]. Le impostazioni interne non le ho esplorate (non verificato).
- **Preparazione.** Distribuzione animata, mano a ventaglio, avatar dei computer, targhette con il punteggio,
  gettone «D» del mazziere [verificato `02-…`].
- **Gameplay.** Un tocco **alza** la carta; si possono alzare più carte [verificato `04-rummy-selezione-due-carte-alzate`].
  Con tre carte che formano una combinazione compare il pulsante giallo **«Meld»** [verificato `07-…`]; con una carta
  sola compaiono **«Meld»** (se si può attaccare) e **«Discard»** [verificato `09-…`]. Scelta una carta che si attacca,
  «Meld» la mette sulla combinazione giusta (K♠ su 10-J-Q♠) [verificato `10-rummy-attacco-a-combinazione`]. Si pesca
  toccando il mazzo; si scarta con «Discard» o toccando la pila degli scarti [verificato durante la prova].
- **Interazione con il tavolo.** Tutte le combinazioni stanno in un'area comune al centro, ordinate [verificato `08-…`,
  `13-rummy-area-combinazioni-comune`]. Mazzo e scarti hanno il contatore [verificato `02-…`].
- **Gestione delle informazioni.** Riquadro di stato in alto a sinistra; punteggi sulle targhette [verificato `02-…`].
  La fine mano è solo un messaggio («The stock ran out twice. No score this hand.») [verificato
  `12-rummy-fine-mano-solo-messaggio`].
- **Feedback visivi.** Le carte dei computer volano dalla mano al tavolo [verificato `11-…`]; l'avatar sorride quando
  cala [verificato `08-…`].
- **UX complessiva.** **Suggerimenti**: lampadina che spiega e indica con una freccia gialla («Hint: Draw from the
  stock when the discard pile won't help.») [verificato `03-…`]; freccia sopra la carta da scartare [verificato
  `05-…`]; «Make sets or runs of three or more» con tre frecce sulle carte giuste [verificato `06-…`]; consigli
  automatici al turno, disattivabili («Turn hints off in Settings») [verificato `03-…`]. Sul telefono (Hearts):
  ventaglio, tre carte alzate, grande pulsante giallo «Pass left», frase «Select 3 cards to pass left.» [verificato
  `14-hearts-telefono-tre-carte-pulsante-passa`].

**Simulazione in 10 punti (Rummy, desktop)**

| Punto | Che cosa succede | Marca |
|---|---|---|
| 1. Avvio | La partita con 3 computer parte da sola | [verificato `02-…`] |
| 2. Carte iniziali | Ventaglio distribuito con animazione; mazzo e scarto con contatore | [verificato `02-…`] |
| 3. Selezione | Tocco = carta alzata; più carte insieme | [verificato `04-…`] |
| 4. Combinazioni | Pulsante «Meld» solo quando le carte alzate formano una combinazione; area comune al centro | [verificato `07-…`, `08-…`] |
| 5. Spostare le carte | Tocchi: mazzo per pescare, carta + «Discard» o pila per scartare, carta + «Meld» per attaccare | [verificato `09-…`, `10-…`] |
| 6. Annullare | Toccando di nuovo la carta si riabbassa. Nessun annulla della mossa | [verificato] |
| 7. Pescate e scarti | Mazzo e pila toccabili, con contatore; suggerimento su che cosa pescare e scartare | [verificato `03-…`, `05-…`] |
| 8. Di chi è il turno | Riquadro di stato e targhetta del giocatore | [verificato `02-…`] |
| 9. Avversari | Mosse animate, ritmo leggibile; espressioni degli avatar | [verificato `11-…`] |
| 10. Fine | Fine mano solo a messaggio; fine partita non raggiunta | [verificato `12-…`]; fine partita non verificata |

**Mazzo e carte.** Francesi classiche, indici grandi, ventaglio che si legge anche sul telefono [verificato `14-…`].

**Da adottare:** pulsante d'azione che compare solo quando la selezione è valida; con una carta sola, le due azioni
possibili affiancate; area comune delle combinazioni ordinata; suggerimenti con freccia, a richiesta e disattivabili;
pulsante grande e frase breve nel passaggio di carte sul telefono.

**Da evitare:** fine mano ridotta a un messaggio, senza conto.

---

### 2.3 CardzMania (Canasta)

**Perché conta.** 50+ giochi, 175 varianti, «No Ads, No Sign Up» [verificato `01-home-catalogo`]. È la più
configurabile e quella che automatizza di più il calare: un buon contrappunto per il Burraco.

**Accesso e che cosa ho provato davvero.** Canasta su desktop contro i computer, circa 5 turni con una calata
automatica; la stessa partita sul Pixel 7. Fine partita non raggiunta (non verificata).

**Giochi in comune o vicini.** Canasta (il Burraco ne deriva), Rummy; il catalogo ha anche Scopa (non provata).

**Le 8 dimensioni**

- **Menu e organizzazione dei giochi.** Catalogo con giocatori (1-12) e durata (5-30 min) per gioco, numeri d'uso in
  home [verificato `01-home-catalogo`].
- **Configurazione della partita.** Nel menu della partita «Variations»: **preset** e opzioni (punti, mani, timer,
  carte da distribuire, canaste richieste, «Draw one», mazzi, 3 rossi, jolly) [verificato
  `09-canasta-varianti-preset-e-opzioni`]. Di default si pescano 2 carte («Draw one» spento) [verificato `09-…`].
- **Preparazione.** Messaggio di benvenuto: «We have automatically started a game with bots… Just tap your cards to
  play them. For melds, just tap on the cards one by one and they will automatically meld themselves… invite friends
  by sharing your url» [verificato `02-benvenuto-onboarding`].
- **Gameplay.** Al primo tocco la carta si alza e mostra **DISCARD sopra e MELD sotto**; le carte che non possono
  stare con lei si **spengono** [verificato `04-canasta-tocco-carta-pulsanti-carte-compatibili`]. Al secondo tocco su
  una carta compatibile il gioco **cala da solo** (8-8-★) [verificato `05-canasta-calata-automatica`]. Una carta senza
  combinazioni possibili mostra solo DISCARD [verificato `06-…`].
- **Interazione con il tavolo.** Ogni giocatore ha la sua area di combinazioni; quella vuota dice «Minimum 50» (il
  minimo d'apertura) [verificato `03-…`]. I 3 rossi vanno a posto da soli [verificato `03-…`]. Il jolly è una carta con
  la stella [verificato `03-…`].
- **Gestione delle informazioni.** Punti sotto il nome [verificato `05-…`]; **mini-carta dell'ultimo scarto accanto al
  nome di ogni giocatore** [verificato `07-canasta-ultima-carta-giocata-accanto-al-nome`]; anello rosso attorno
  all'avatar di turno [verificato `11-…`]; tabellone nel menu («Scoreboard») [verificato `08-…`].
- **Feedback visivi.** Funzionali; carte disegnate in un canvas. Animazioni non valutate a fondo (non verificato).
- **UX complessiva.** Molto potente; menu della partita con Scoreboard, Sound, Deck style, Variations, Rules, Quit
  [verificato `08-canasta-menu-partita`]; **regole sopra il tavolo senza uscire** [verificato `10-…`]. Sul telefono
  in verticale la mano di 15 carte sta su una fila e si leggono solo gli indici [verificato `12-canasta-telefono-verticale`].

**Simulazione in 10 punti (Canasta, desktop e Pixel 7)**

| Punto | Che cosa succede | Marca |
|---|---|---|
| 1. Avvio | Partita già avviata con i computer, messaggio di benvenuto | [verificato `02-…`] |
| 2. Carte iniziali | Mano su una fila, 3 rossi già posati, aree dei giochi con il minimo d'apertura | [verificato `03-…`] |
| 3. Selezione | Tocco = carta alzata con DISCARD e MELD; incompatibili spente | [verificato `04-…`] |
| 4. Combinazioni | Toccando le carte una dopo l'altra la combinazione si cala da sola | [verificato `05-…`] |
| 5. Spostare le carte | Solo tocchi (trascinamento non provato) | [verificato] |
| 6. Annullare | Ritoccando la carta si toglie la scelta; nessun annulla della mossa | [verificato] |
| 7. Pescate e scarti | Mazzo con contatore, si tocca per pescare (2 carte di default); DISCARD sulla carta | [verificato `03-…`, `06-…`] |
| 8. Di chi è il turno | Anello rosso attorno all'avatar | [verificato `11-…`] |
| 9. Avversari | Ultima carta giocata accanto al nome | [verificato `07-…`] |
| 10. Fine | Non raggiunta | non verificato |

**Mazzo e carte.** Francesi; stile scelto nel menu («Deck style») [verificato `08-…`]. Sul telefono le carte sono
troppo strette [verificato `12-…`].

**Da adottare:** spegnere le carte incompatibili dopo la prima scelta; azioni attaccate alla carta scelta; minimo
d'apertura scritto nell'area vuota; ultima carta di ogni giocatore accanto al nome; regole sopra il tavolo; preset
con le opzioni in un secondo livello.

**Da evitare:** la calata «da sola» senza conferma (toglie controllo: nel Burraco calare o tenere è una scelta
tattica); mano su una sola fila illeggibile sul telefono.

---

### 2.4 Trickster Cards (Hearts)

**Perché conta.** Il flusso «gioca con gli amici» più curato del campione, con aiuti progressivi per chi inizia.
Tavolata ha lo stesso problema: far sedere persone e computer allo stesso tavolo.

**Accesso e che cosa ho provato davvero.** Ospite con un nome generico. Tavolo privato di Hearts creato da me,
codice d'invito, tre computer nei posti vuoti; **una mano intera** (13 prese).

**Giochi in comune o vicini.** Giochi a prese (come Briscola, Tressette); Hearts ha il passaggio di 3 carte, utile
come modello di selezione multipla.

**Le 8 dimensioni**

- **Menu e organizzazione dei giochi.** Scelta tra 9 giochi a prese [verificato `02-app-scelta-gioco`]; scheda del
  gioco con quattro modi: **Play / Join / Practice / Compete**, più «New User Guide» [verificato `03-…`].
- **Configurazione della partita.** «Gioca con gli amici»: un **preset con le regole in una riga** («Play to 100,
  +13 for Q♠, pass ←→↑↓, ±26 for shooting»), schema dei posti con «Open Seat», «Create» [verificato
  `04-gioca-con-amici-preset-regole-posti`]. Nome dell'ospite e «Play suggestions» Show/Hide [verificato `05-…`].
- **Preparazione.** **Il salotto è già il tavolo**: ogni posto ha «Move Here»; pulsanti Invite Friends, Leave Game,
  Start Game [verificato `06-salotto-al-tavolo-posti-invita`]. Codice d'invito di **5 lettere** con «Share Code»
  [verificato `07-invita-codice-5-lettere`]. Al via, i computer (icona del portatile) occupano i posti vuoti
  [verificato `08-…`].
- **Gameplay.** Nel passaggio: microistruzione «Click each card you want to pass», carte suggerite appena alzate
  [verificato `09-…`]; le carte scelte si alzano molto, le altre diventano grigie, la frase diventa «Click the pass
  button to confirm» [verificato `10-…`]. Nel gioco **solo le carte giocabili sono accese** [verificato
  `11-solo-carte-giocabili-illuminate-turno`]; un clic su una carta accesa la gioca [verificato durante la mano].
- **Interazione con il tavolo.** Presa al centro; prese raccolte vicino a ciascuno; carta suggerita alzata
  [verificato `12-…`].
- **Gestione delle informazioni.** Il nome di chi deve giocare è acceso, gli altri spenti; «Nome • punti» [verificato
  `11-…`]. Registro testuale delle mosse («You played Five of Diamonds. Trick to West… Hand ended. You have 3
  points…») [verificato durante la mano]. Il tabellone di fine mano compare per circa 4 secondi: l'ho visto apparire
  ma non l'ho catturato bene (parzialmente verificato).
- **Feedback visivi.** Tempi regolabili: «Wait Between Turns» 0,5 s, «Show Taken Trick» 2 s, «Show Scorecard» 4 s,
  «Show Messages» 5 s [verificato `14-impostazioni-partita`].
- **UX complessiva.** Impostazioni chiare: Suggestions, Autoplay Forced Cards, Select Card Before Turn, **Confirm
  Cards (Off / Tap 2x / Popup)**, ordinamento (High Left / High Right / Auto), «Show New User Tips», «Highlight
  Rule Differences», facce e dorsi delle carte [verificato `14-…`]. Un consiglio alla volta all'inizio di ogni mano
  [verificato `13-nuova-mano-suggerimento-progressivo-chat`].

**Simulazione in 10 punti (Hearts, desktop)**

| Punto | Che cosa succede | Marca |
|---|---|---|
| 1. Avvio | Preset → posti → codice → Start Game; computer nei posti vuoti | [verificato `04-…` … `08-…`] |
| 2. Carte iniziali | Ventaglio ordinato per seme | [verificato `08-…`] |
| 3. Selezione | Passaggio: tre carte alzate, le altre grigie, carte suggerite | [verificato `09-…`, `10-…`] |
| 4. Combinazioni | Non previste | — |
| 5. Spostare le carte | Un clic su una carta accesa la gioca; conferma a due tocchi solo se attivata | [verificato `11-…`, `14-…`] |
| 6. Annullare | Nel passaggio si ritocca la carta; niente annulla dopo aver giocato | [verificato] |
| 7. Pescate e scarti | Non previste | — |
| 8. Di chi è il turno | Nome acceso, altri spenti | [verificato `11-…`] |
| 9. Avversari | Carte al centro con un ritmo fisso (0,5 s tra turni, 2 s per vedere la presa) | [verificato `12-…`, `14-…`] |
| 10. Fine | Registro «Hand ended. You have 3 points», tabellone per 4 s | parzialmente verificato |

**Mazzo e carte.** Francesi chiare; facce e dorsi a scelta [verificato `14-…`].

**Da adottare:** il salotto disegnato come il tavolo, con i posti; computer che riempiono i posti vuoti; preset con
le regole in una riga; carte giocabili accese; consigli uno alla volta; conferma della carta come **opzione**
(spenta, due tocchi, finestra); tempi di animazione dichiarati e regolabili; registro testuale delle mosse.

**Da evitare:** la modalità «Compete» con classifiche (non serve a Tavolata e porta pressione); la sigla 13+ e i
termini d'uso all'ingresso dell'ospite.

---

### 2.5 Solitaired (Klondike)

**Perché conta.** Il sito più visitato del campione [da fonte][sol-sem]. Tavolata ha «Solitario» in arrivo: qui c'è
lo standard di suggerimento, annulla e mossa automatica.

**Accesso e che cosa ho provato davvero.** Klondike su desktop: qualche mossa, un suggerimento, un annulla.

**Giochi in comune o vicini.** Solitario (in arrivo in Tavolata).

**Le 8 dimensioni**

- **Menu e organizzazione dei giochi.** La partita è già pronta all'apertura; «Game of the Day» [verificato `01-…`].
  Catalogo non esplorato (non verificato).
- **Configurazione della partita.** «Turn 1 / Turn 3» (quante carte si girano), «New game», «Settings» [verificato
  `01-…`].
- **Preparazione.** Nessuna: si gioca subito; il tempo parte alla prima mossa [verificato].
- **Gameplay.** **Un clic su una carta la sposta da sola** nel posto valido (5♥ sul 6♠) [verificato
  `03-clic-carta-mossa-automatica`].
- **Interazione con il tavolo.** Mazzo, scarti, fondazioni e colonne nelle posizioni classiche [verificato `01-…`].
- **Gestione delle informazioni.** Barra con tempo, mosse, carte nel mazzo, passaggi, percentuale di vittoria della
  smazzata, «AI best moves» [verificato `01-…`].
- **Feedback visivi.** «Hint» fa brillare il mazzo con l'etichetta «DRAW 2» [verificato `02-suggerimento`].
- **UX complessiva.** «Undo» annulla l'ultima mossa (il contatore delle mosse sale comunque) [verificato `04-annulla`].
  Molto chiaro per un gioco da soli.

**Simulazione in 10 punti (Klondike).** 1 avvio immediato [verificato `01-…`] · 2 colonne classiche [verificato] ·
3 selezione: non serve, il clic muove [verificato `03-…`] · 4 combinazioni: n.a. · 5 clic (trascinamento non provato)
· 6 **Undo** [verificato `04-…`] · 7 mazzo con contatore, suggerimento sul mazzo [verificato `02-…`] · 8 turno: n.a. ·
9 avversari: n.a. · 10 fine: non raggiunta (non verificato).

**Mazzo e carte.** Francesi standard, leggibili [verificato `01-…`].

**Da adottare (per il Solitario):** clic = mossa automatica nel posto valido; Suggerimento e Annulla sempre visibili;
contatore di mosse e tempo discreti.

**Da evitare:** statistiche e percentuali che mettono pressione; più metriche di quante ne servano.

---

### 2.6 PlayingCards.io (Rummy a mano libera) · complemento

**Perché conta.** È un tavolo virtuale per giocare «a distanza o nella stessa stanza»: stanza con codice, ognuno
entra dal suo dispositivo, area privata per la mano. È il caso più vicino a Tavolata tra i siti di carte, e mostra
che cosa succede **senza** regole e **senza** un'interfaccia per il telefono.

**Accesso e che cosa ho provato davvero.** Stanza «Rummy» creata dal desktop; ingresso dal Pixel 7 con il codice;
distribuzione per 2, una pescata, due carte posate sul tavolo.

**Le 8 dimensioni**

- **Menu.** Home con il campo «Enter Room Code» e JOIN; giochi con scheda: 2-6 giocatori, 30-45 minuti, complessità
  2/5, «Start Game», regole sotto [verificato `01-home`, `02-scheda-rummy`].
- **Configurazione.** Nessuna opzione: la stanza si modifica a mano («Edit Room») [verificato `04-…`].
- **Preparazione.** «Share this code with the other players»: codice di 6 caratteri, icona del QR, copia, ENTER /
  Spectate [verificato `03-stanza-creata`]. Sul tavolo pulsanti «2p Deal», «3-4p Deal», «5-6p Deal», «Reset»
  [verificato `04-…`, `08-…`].
- **Gameplay.** **Si trascina tutto**: dal mazzo alla mano per pescare, dalla mano al tavolo per calare [verificato
  `10-…`, `11-…`]. Il sito accetta anche 7♦ e 5♣ come «gioco»: **nessuna regola è applicata** («It's up to you to
  enforce the rules», [verificato `01-home`, `11-…`]).
- **Interazione con il tavolo.** Area privata «Cards placed here are only visible to you» [verificato `04-…`]. Il
  telefono vede subito le carte posate dal computer [verificato `12-…`].
- **Informazioni.** Contatori su mazzo e mani [verificato `08-…`]; nessun turno.
- **Feedback.** Sincronizzazione immediata; nient'altro.
- **UX complessiva.** Sul telefono il tavolo del desktop è **rimpicciolito**: la mano è minuscola in fondo, metà
  schermo è vuota [verificato `07-…`, `09-telefono-mano-privata`]. Il telefono si è seduto da solo al posto 3
  [verificato `07-…`].

**Simulazione in 10 punti.** 1 avvio con «Start Game» e codice [verificato `03-…`] · 2 «2p Deal»: 10 carte, mazzo 32
[verificato `08-…`] · 3 selezione: non esiste, si trascina · 4 combinazioni: libere, non controllate [verificato
`11-…`] · 5 trascinamento [verificato `10-…`] · 6 annullare: si ritrascina a mano · 7 pescata trascinando (contatore
31) [verificato `10-…`] · 8 turno: nessuno · 9 avversari: si vedono le loro carte posate [verificato `12-…`] ·
10 fine: nessuna, la decidono i giocatori.

**Da adottare:** codice di stanza con QR e copia nello stesso riquadro; «Spectate» per chi vuole solo guardare;
area privata della mano.

**Da evitare:** nessuna regola applicata; stessa impaginazione per desktop e telefono; trascinamento come unico
gesto.

---

### 2.7 Riferimento «telefono + TV»: AirConsole

**Perché conta.** Il browser del computer o della TV fa da console, i telefoni da controller: è lo schema di
Tavolata. 10 mln+ download dell'app controller [verificato `02-…`].

**Che cosa ho provato davvero.** Schermo grande (TV 1920×1080) e un telefono (Pixel 7), dal primo schermo al catalogo.

- **Schermo grande.** «Connect your phones as controllers / Open airconsole.com on your phone and enter the code
  below: **217 665** / Or scan» + QR; codice anche nella barra in alto [verificato `01-tv-codice-6-cifre-e-qr`].
- **Telefono.** Consenso alla privacy, poi «What's your nickname?» [verificato `03-…`]; «On what screen do you want to
  play? PC / Car / TV» [verificato `04-…`]; tre passi spiegati (stessa rete, apri il sito sul PC, prendi il codice)
  [verificato `05-…`]; **tastierino numerico grande** con il codice già scritto (probabilmente riconosciuto dalla stessa
  rete: non verificato) [verificato `06-…`].
- **Attesa.** Sulla TV gli avatar con l'iniziale colorata e un **posto vuoto tratteggiato** «aggiungi» [verificato
  `07-tv-giocatori-entrati-posto-libero`]; sul telefono del primo arrivato «Wait for more players to join / **Has
  everyone joined? Yes**» [verificato `08-…`].
- **Dopo.** Catalogo sulla TV con in alto avatar, «Add more phones» e il codice **sempre visibile** [verificato
  `09-…`]; il telefono diventa **telecomando** (croce, cerca, preferiti, cambia nome) [verificato `10-…`].

**Da adottare:** codice raggruppato e leggibile da lontano; QR accanto; indirizzo corto con una frase; posti vuoti
visibili; il primo conferma «ci siamo tutti»; codice sempre visibile per chi arriva dopo.

**Da evitare:** l'invito a installare l'app; la pubblicità dichiarata sullo store [verificato `02-…`]; la domanda
«su che schermo giochi?» (Tavolata lo sa già dal percorso).

### 2.8 Riferimento «telefono + TV»: Jackbox

**Che cosa ho provato davvero.** Solo il telefono su jackbox.tv (i giochi si comprano: la parte TV non l'ho vista).

- **Un solo schermo** con ROOM CODE («ENTER 4-LETTER CODE»), NAME con il contatore dei caratteri (12) e PLAY
  [verificato `01-telefono-codice-stanza-e-nome`].
- Lettere **maiuscole da sole**; dopo la quarta lettera, **subito** «Room not found», prima di premere PLAY
  [verificato `02-telefono-codice-inesistente`].
- [da fonte] Il primo che entra è il **VIP** e preme «Everybody's In» per partire; opzione per far partire il gioco
  solo dal telefono; opzione per **nascondere il codice** quando si trasmette in diretta; pubblico fino a 10.000
  persone ([guida][jb-stream], [come si gioca][jb-how]).

**Da adottare:** codice + nome nello stesso schermo; verifica del codice mentre si scrive; «ci siamo tutti» del
primo arrivato; spettatori.

**Da evitare:** niente di specifico per Tavolata (le funzioni per lo streaming non servono).

---

## 3. Matrice di valutazione (1 = scarso, 5 = ottimo)

Giudizio mio dopo la prova. «n.a.» = non applicabile al gioco provato; «–» = non valutabile.

| Piattaforma | Menu/catalogo | Configurazione | Preparazione | Selezione e gioco delle carte | Combinazioni/pescate/scarti | Informazioni (turno, punti, tempo) | Feedback e animazioni | Regole e tutorial | Carte (mazzo, leggibilità) | UX complessiva |
|---|---|---|---|---|---|---|---|---|---|---|
| **cardgames.io** | 4 · griglia chiara, 10 lingue; pubblicità | 4 · giocatori al via, livello e velocità nelle opzioni | 5 · «Deal» e si gioca | 4 · un clic gioca/scarta; selezione multipla alzata; riordino trascinando | 4 · «Melds/Deadwood» dal vivo, PASS contestuale, KNOCK barrato | 5 · frase dell'azione, punti, contatori, tabella | 4 · distribuzione e mosse animate, espressioni | 3 · regole sotto il tavolo, nessun aiuto in partita | 4 · indici grandi; Briscola in stile spagnolo | 4 · la più prevedibile; pubblicità |
| **World of Card Games** | 4 · riquadri con giocatori in diretta | 3 · parte subito; impostazioni non esplorate | 5 · partita già avviata | 5 · alzata, multipla, «Meld»/«Discard» solo se validi | 5 · area comune ordinata, attacchi semplici, contatori | 4 · stato + targhette; fine mano solo a messaggio | 4 · carte in volo, avatar | 5 · lampadina con frecce, consigli al turno disattivabili | 4 · ventaglio leggibile anche sul telefono | 4 · la più guidata per le combinazioni |
| **CardzMania** | 4 · giocatori e durata per gioco | 5 · preset + molte opzioni | 5 · partita avviata + benvenuto in 3 frasi | 5 · azioni sulla carta, incompatibili spente | 4 · calata automatica (veloce ma toglie scelta), minimo d'apertura scritto | 4 · ultima carta accanto al nome, anello di turno | 3 · funzionali | 5 · regole sopra il tavolo | 2 · sul telefono 15 carte strette, solo indici | 4 · potente ma densa |
| **Trickster Cards** | 4 · scheda con 4 modi e guida | 5 · preset in una riga, posti, impostazioni chiare | 4 · salotto = tavolo, codice, computer nei posti | 5 · solo giocabili accese, suggerita alzata, conferma a scelta | n.a. (Hearts) | 5 · nome acceso, punti, registro | 4 · tempi dichiarati e regolabili | 5 · guida, consigli progressivi | 4 · chiare, facce e dorsi a scelta | 5 · il miglior «con gli amici» |
| **Solitaired** | – · non esplorato | 3 · Turn 1/3 | 5 · pronta all'apertura | 5 · clic = mossa automatica | 4 · mazzo con contatore e suggerimento | 4 · tempo e mosse; percentuali di troppo | 4 · suggerimento luminoso | 4 · Hint e Undo sempre visibili | 4 · standard, leggibili | 4 · chiarissimo per un gioco da soli |
| **PlayingCards.io** | 3 · scheda con giocatori, durata, complessità | 1 · nessuna | 4 · codice + QR + pulsanti di distribuzione | 2 · solo trascinamento | 1 · nessun controllo | 2 · contatori, nessun turno | 2 · solo sincronizzazione | 2 · regole sotto, non applicate | 3 · standard; minuscole sul telefono | 2 · utile come lavagna, debole come gioco |

**Riferimenti «telefono + TV»** (solo le dimensioni che contano per l'ingresso):

| Riferimento | Codice | QR | Indirizzo da scrivere | Modulo sul telefono | Attesa e conferma | TV durante il gioco |
|---|---|---|---|---|---|---|
| **AirConsole** | 5 · 6 cifre «217 665», enorme | 5 · accanto al codice | 5 · airconsole.com | 3 · nome, schermo, istruzioni, poi tastierino: tanti passi | 5 · posti vuoti + «Has everyone joined?» | 5 · codice e «Add more phones» sempre visibili |
| **Jackbox** | 5 · 4 lettere | – · non visto | 5 · jackbox.tv [da fonte][jb-how] | 5 · codice + nome in uno schermo, verifica subito | 4 · VIP «Everybody's In» [da fonte] | – · non visto |

---

## 4. Convenzioni ricorrenti

### 4.1 Nella partita

Conto sulle 6 piattaforme provate. «v» = verificato, «f» = da fonte, «n.a.» = il gioco provato non ce l'ha.

| # | Convenzione | Quante | Dove |
|---|---|---|---|
| M1 | **Carta scelta = carta alzata**; un secondo tocco la riabbassa; si possono alzare più carte | **4/4** dove c'è selezione | cardgames.io v (Hearts), WOCG v, CardzMania v, Trickster v; Solitaired e PlayingCards.io n.a. |
| M2 | **Pulsanti d'azione contestuali**: compaiono solo quando l'azione è possibile, vicino alle carte o alla pila a cui si riferiscono | **4/6** | cardgames.io v (PASS), WOCG v (Meld, Discard, Pass left), CardzMania v (DISCARD/MELD sulla carta), Trickster v (freccia del passaggio) |
| M3 | **Frase fissa che dice che cosa fare adesso** («Now you must discard…», «Select 3 cards…», «Click the pass button to confirm») | **3/6** (+1 solo all'inizio) | cardgames.io v, WOCG v, Trickster v; CardzMania v solo nel benvenuto |
| M4 | **Si pesca toccando il mazzo; si scarta con un tocco** (o scelta + tocco sulla pila) | **4/6** | cardgames.io v, WOCG v, CardzMania v, Solitaired v (mazzo); PlayingCards.io trascinando |
| M5 | **Contro il computer si gioca subito** con i valori predefiniti; la configurazione è in un secondo livello | **4/6** | cardgames.io v, WOCG v, CardzMania v, Solitaired v |
| M6 | **Regole dentro il gioco** (sotto il tavolo, sopra il tavolo, guida) | **5/6** | cardgames.io v, CardzMania v, Trickster v, PlayingCards.io v, WOCG f ([pagina][wocg-rummy]) |
| M7 | **Avversari = nome + avatar + punti accanto al nome**, mazziere segnato | **4/4** dove ci sono avversari | cardgames.io v, WOCG v, CardzMania v, Trickster v |
| M8 | **Ordinare la mano** con un pulsante o da soli | **4/6** | cardgames.io v (Sort), CardzMania v (SORT), Trickster v (automatico + impostazione), WOCG v (ventaglio ordinato) |
| M9 | **Suggerimenti** a richiesta o automatici, sempre **disattivabili** | **3/6** | WOCG v (lampadina + frecce), Trickster v (carte suggerite, consigli progressivi), Solitaired v (Hint) |
| M10 | **Carte giocabili accese, le altre spente** (o incompatibili spente dopo la prima scelta) | **2/6** viste | Trickster v, CardzMania v |
| M11 | **Ritmo delle mosse avversarie leggibile** (0,5-2 s) e **regolabile** | **3/6** (regolabile 2) | cardgames.io v (5 velocità), Trickster v (tempi), WOCG v (animato, non visto se regolabile) |
| M12 | **Memoria dell'ultima mossa** (mini-carta accanto al nome, registro, frase) | **3/6** | CardzMania v, Trickster v (registro), cardgames.io v (frase della presa) |
| M13 | **Contatore dal vivo dell'obiettivo** (resto, minimo d'apertura) | **2/2** dove serve, provati | cardgames.io v («Deadwood»), CardzMania v («Minimum 50») |
| M14 | **Tabella di fine mano** con le voci del punteggio e un pulsante per continuare | **2/6** (WOCG solo messaggio) | cardgames.io v, Trickster v (parziale) |
| M15 | **Preset di regole con riassunto in una riga** + opzioni avanzate | **2/6** | CardzMania v, Trickster v |
| M16 | **Conferma della carta come opzione**, non obbligatoria | **1/6** esplicita | Trickster v (Off / Tap 2x / Popup); cardgames.io, WOCG: un clic gioca |
| M17 | **Annulla** la mossa | **1/6** | solo Solitaired v (gioco da soli); nessuno nei giochi con altri |
| M18 | **Riordino della mano trascinando** | **1/6** verificato | cardgames.io v; PlayingCards.io trascina tutto ma senza regole |

Non c'è una convenzione sul **trascinare le carte sul tavolo** per giocarle: nei giochi con regole si tocca.
Nessuna piattaforma provata ha un timer nelle partite contro il computer.

### 4.2 «Telefono + TV»

Conto su AirConsole, Jackbox, Trickster (codice d'invito) e PlayingCards.io (codice di stanza).

| # | Convenzione | Quante | Dove |
|---|---|---|---|
| T1 | **Codice corto** da leggere ad alta voce (4-6 caratteri), grande | **4/4** | Jackbox v (4 lettere), Trickster v (5 lettere), AirConsole v (6 cifre in due gruppi), PlayingCards.io v (6 caratteri) |
| T2 | **QR accanto al codice** | **2/4** viste | AirConsole v, PlayingCards.io v (icona); Jackbox non visto |
| T3 | **Indirizzo corto + una frase sola** («Open airconsole.com on your phone and enter the code») | **2/2** dove c'è un grande schermo | AirConsole v, Jackbox f (jackbox.tv) |
| T4 | **Codice e nome in un solo schermo**, maiuscole automatiche, **verifica mentre si scrive** | **1/4** | Jackbox v; AirConsole chiede prima il nome e poi il codice v |
| T5 | **Il primo arrivato è il capo** e conferma «ci siamo tutti» | **3/4** | AirConsole v, Trickster v (Start Game di chi crea), Jackbox f (VIP) |
| T6 | **Posti vuoti visibili** (tratteggiati o «Open Seat») mentre si aspetta | **3/4** | AirConsole v, Trickster v, PlayingCards.io v («Sit Here») |
| T7 | **Avatar con l'iniziale colorata** per chi è entrato | **2/4** | AirConsole v, PlayingCards.io v (numero colorato) |
| T8 | **Codice sempre visibile sul grande schermo** anche dopo, con «aggiungi telefoni» | **1/4** vista | AirConsole v |
| T9 | **Spettatori / pubblico** | **2/4** | PlayingCards.io v (Spectate), Jackbox f (pubblico) |
| T10 | **Il telefono ha un'interfaccia sua**, diversa dal grande schermo | **2/3** | AirConsole v, Jackbox v; PlayingCards.io no (tavolo rimpicciolito) v |

Che cosa mostra la TV: codice, QR, frase con l'indirizzo, giocatori entrati e posti vuoti; durante il gioco il
tavolo e il codice in piccolo. Che cosa mostra il telefono: modulo d'ingresso, attesa con la conferma del capo, poi
i comandi (o la mano).

---

## 5. Confronto con Tavolata oggi

Fonti per Tavolata: codice al commit `0ada5da` e schermate `tools/e2e/out/`. Dove la parte A ha già fatto il
confronto (contatori, mazzo, regole, difficoltà, un tocco, fine partita), rimando al suo §5.

| # | Convenzione | Tavolata oggi | Giudizio |
|---|---|---|---|
| M1 | Carta alzata, ritocco per togliere | Burraco: la carta scelta si alza e ha un bordo giallo (`games/burraco/style.css:87`); Scala 40 uguale (`games/scala-40/style.css:81`); ritoccando si toglie (`games/burraco/ui.js:254`) | **segue** |
| M2 | Azioni contestuali vicino alle carte | Burraco: «Cala» e «Scarta» sempre presenti sopra la mano e **spenti** quando non si può (`burraco/ui.js:224-225`); in più «Per seme», «Per valore», «Togli la scelta (n)» e due etichette «Pozzetto da prendere», «Burraco da fare» (`burraco/ui.js:228-240`). Pannello affollato (`giochi-burraco-telefono.png`) | **fa diversamente** (azioni fisse, non contestuali) |
| M3 | Frase di che cosa fare | C'è in ogni gioco («Tocca a te: pesca dal tallone o prendi tutti gli scarti», «Scegli le carte da calare…», `burraco/ui.js:199-218`), e nel Burraco spiega anche **perché** una scelta non va («Per chiudere serve almeno un burraco») | **segue**, meglio della media |
| M4 | Pescare toccando il mazzo | Burraco: pulsanti grandi «Pesca» e «Prendi gli scarti (n)» nel pannello della mano (`burraco/ui.js:199-202`); tocco sul tallone del tavolo non verificato | **fa diversamente** (accettabile: pulsanti grandi) |
| M5 | Si gioca subito contro il computer | «Contro il computer» parte senza chiedere nulla (vedi parte A, C7) | **segue**, ma manca il secondo livello |
| M6 | Regole dentro il gioco | Nessuna (parte A, C4) | **non segue** |
| M7 | Avversari con nome e punti | Targhette con nome, carte in mano e punti (`giochi-scala-40-telefono.png`); sul telefono le targhette escono a destra | **segue**, con difetti |
| M8 | Ordinare la mano | Burraco sì (due pulsanti), Scala 40 no (parte A, C12) | **segue in parte** |
| M9 | Suggerimenti | Nessuno: nessun testo «suggerimento» o «consiglio» in `games/` né in `apps/hub/src/` | **non segue** |
| M10 | Carte giocabili accese | Tressette spegne le carte non giocabili (`games/tressette/style.css:64`); in Briscola e Scopa ogni carta è giocabile, quindi il problema non c'è; Burraco e Scala 40 non spengono le carte incompatibili con quelle scelte | **segue in parte** (manca dove serve di più) |
| M11 | Ritmo regolabile | Ritardo fisso del computer: `botDelayMs: 1100` (`services/table/src/table.js:11`); nessuna impostazione | **segue** il ritmo, **non** la regolazione |
| M12 | Memoria dell'ultima mossa | Una frase sull'ultima azione («Anna ha pescato dal tallone.», `burraco/ui.js:89-100`, `giochi-scala-40-telefono.png`); nessuna mini-carta per giocatore, nessun registro | **segue in parte** |
| M13 | Contatore dell'obiettivo | Scala 40: «Apertura: 0 punti su 40» sempre visibile (`giochi-scala-40-telefono.png`); Burraco: etichette pozzetto e burraco | **segue** |
| M14 | Tabella di fine mano | Briscola: solo totale (`games/briscola/ui.js:56-63`); sulla TV il riquadro di fine ha i numeri piccoli e storti rispetto ai nomi (`hub-08-fine-tv.png`) | **segue poco**, con difetto sulla TV |
| M15 | Preset in una riga | Varianti in un `<details>` chiuso, solo per il capotavola, senza riassunto (`apps/hub/src/salotto.js:34`) | **non segue** |
| M16 | Conferma come opzione | Due tocchi obbligatori in Briscola, Scopa, Tressette (parte A, C9) | **non segue** |
| M17 | Annulla | Nessuno (giusto nei giochi con altri); «Togli la scelta» annulla solo la selezione | **segue** |
| M18 | Riordino trascinando | Nessun gestore di trascinamento nel codice | **non segue** (non grave) |
| T1 | Codice corto | 5 lettere, enormi in giallo (`hub-05-salotto-tv.png`) | **segue** |
| T2 | QR | Accanto al codice (`apps/hub/src/tv.js:21`) | **segue** |
| T3 | Indirizzo corto | La TV mostra `location.host` (`tv.js:18`): in sviluppo «127.0.0.1:45273» (`hub-05-salotto-tv.png`), sul sito pubblicato un dominio lungo da scrivere sul telefono | **non segue** |
| T4 | Codice + nome in uno schermo | Codice in `#/entra` (`apps/hub/src/menu.js:65-70`), nome dopo, al tavolo (`apps/hub/src/main.js:158`); il codice si verifica solo dopo l'invio («Tavolo non trovato», `main.js:137`); maiuscole automatiche sì (`menu.js:68`, `main.js:210`) | **segue in parte** |
| T5 | Il primo è il capo | «capotavola» e «Dai il via» (`hub-04-salotto-telefono.png`, `tv.js:23`) | **segue** |
| T6 | Posti vuoti visibili | La TV elenca solo chi è entrato (`tv.js:22`, `hub-05-salotto-tv.png`); nessun posto vuoto, nessun «servono 4 giocatori» | **non segue** |
| T7 | Avatar con l'iniziale | Pallino con l'iniziale (`apps/hub/src/salotto.js:15`) | **segue** |
| T8 | Codice sempre visibile | «Tavolo XVFND» in piccolo nella barra della TV durante il gioco (`tv.js:31`); chi arriva a partita iniziata aspetta la prossima (`main.js:155`) | **segue in parte** |
| T9 | Spettatori | Chi non è seduto vede «Guardi la partita.» (`burraco/ui.js:177`) | **segue in parte** |
| T10 | Interfaccia propria del telefono | Mano dedicata sul telefono, tavolo sulla TV | **segue** |

**Tavolata con lo stesso metro della matrice** (giudizio mio, da schermate e codice): Menu 3 (Natale prima dei
Classici a dicembre) · Configurazione 2 · Preparazione 4 · Selezione 3 · Combinazioni 3 · Informazioni 3 · Feedback 3 ·
Regole 1 · Carte 4 · UX 3.

**Dove Tavolata è già meglio dei siti internazionali.** Le frasi del Burraco spiegano perché una scelta non va (WOCG
nasconde solo il pulsante). Il contatore dell'apertura a 40 della Scala 40 è sempre visibile. Ognuno sceglie il suo
mazzo. Niente pubblicità, niente account, niente classifiche. Il telefono ha un'interfaccia sua (PlayingCards.io no).

**Il menu.** A dicembre il menu apre i «Giochi di Natale» per primi: l'elenco dei mondi mette `natale` prima di
`classici` e, nel periodo delle feste, è il mondo predefinito (`apps/hub/src/menu.js:11-16`). È contro la regola
dell'utente (Classici prima). I cataloghi provati mettono in testa i giochi più giocati, mai una categoria stagionale
[verificato `cardgames-io/01-…`, `worldofcardgames/01-…`, `cardzmania/01-…`].

---

## 6. Raccomandazioni

Ogni raccomandazione dice la prova e i file. CSS compatibile con Chromium 94-108 (niente nesting, `:has()`,
`color-mix()`, container query). L'interfaccia non applica regole: tutto ciò che «accende» o «spegne» carte si
ricava da `st.legal`. Le raccomandazioni della parte A (configurazione «Contro il computer», regole, varianti visibili,
un tocco quando la mossa è una sola, conteggi di fine partita, velocità) restano valide e qui non si ripetono.

### P0 · subito

1. **Classici prima del Natale, sempre.** Nel menu i Classici sono il primo mondo e quello predefinito anche a
   dicembre; il Natale resta in evidenza come seconda scheda o come riquadro stagionale sotto.
   *Prove:* regola dell'utente; cataloghi con i giochi più giocati in testa (§5).
   *File:* `apps/hub/src/menu.js:11-16` (ordine di `WORLDS`, il mondo predefinito in `lastWorld` e il ripiego `WORLDS[1]` in `worldOf`, che dipende dall'ordine), `apps/hub/src/menu.css`.
2. **Azioni contestuali nei giochi a combinazioni (Burraco, Scala 40).** Con 0 carte scelte: solo la frase. Con
   una selezione valida: **un pulsante primario che dice che cosa farà** («Cala 3 carte», «Attacca al 10-J-Q ♠»,
   «Scarta il 7 ♦»), subito sopra la mano. Le azioni impossibili **non si mostrano spente**: la frase dice perché
   (come oggi). Togliere dal pannello «Togli la scelta (n)» (si ritocca la carta; al più un link quando le carte
   scelte sono più di due) e spostare «Pozzetto da prendere» / «Burraco da fare» sul tavolo, accanto alla squadra.
   *Prove:* M2 (WOCG `07-…`, `09-…`; CardzMania `04-…`, `06-…`; cardgames.io `06-…`); pannello affollato in
   `giochi-burraco-telefono.png`.
   *File:* `games/burraco/ui.js` (`hand()`, righe 175-243), `games/scala-40/ui.js` (`hand()`),
   `games/burraco/style.css`, `games/scala-40/style.css`; prove in `test/games/burraco.test.mjs` e
   `test/games/scala-40.test.mjs`.
3. **Carte compatibili accese dopo la prima scelta (Burraco, Scala 40).** Scelta una carta, restano accese solo quelle che possono stare in un gioco con lei (cioè che
   compaiono insieme a lei in almeno una mossa `cala` o `attacca` di `st.legal`); le altre si spengono (opacità, non
   nascoste), come il Tressette fa già con le carte non giocabili. Se `legal` del Burraco non elenca tutte le combinazioni possibili, serve un aiuto del motore nella
   vista (decisione per chi tocca `rules.js`), mai un calcolo di regole nell'interfaccia.
   *Prove:* M10 (CardzMania `04-…`; Trickster `11-…`); Tressette già lo fa (`games/tressette/style.css:64`).
   *File:* `games/burraco/ui.js` (`choices()`, righe 30-44), `games/scala-40/ui.js`, `games/burraco/style.css`,
   `games/scala-40/style.css`, `games/burraco/rules.js` solo se serve.
4. **Salotto sulla TV con i posti.** Mostrare i posti del gioco scelto: pieni (pallino con l'iniziale e nome) e
   **vuoti tratteggiati** («posto libero»), con la frase «Servono 2-4 giocatori: ne mancano …» e, se il capotavola
   lo sceglie, «o il computer». Sul telefono lo stesso schema in piccolo.
   *Prove:* T6 (AirConsole `07-…`; Trickster `04-…`, `06-…`; PlayingCards.io `04-…`).
   *File:* `apps/hub/src/tv.js:22-23`, `apps/hub/src/salotto.js` (`memberList`, riga 15), `apps/hub/src/tv.css`,
   `apps/hub/src/salotto.css`; i limiti dei giocatori da `games/catalog.js`.

### P1 · dopo i P0

5. **Suggerimento a richiesta («Aiutami»), spento di default nelle partite con persone, acceso contro il computer.**
   Un tasto con la lampadina: evidenzia la mossa consigliata (carta alzata appena, freccia sul mazzo o sulla pila) con
   una frase breve. Il consiglio va calcolato **solo con la vista del giocatore** (la sua mano e il tavolo pubblico),
   mai con lo stato completo: altrimenti rivela le carte altrui.
   *Prove:* M9 (WOCG `03-…`, `05-…`, `06-…`; Trickster `09-…`, `12-…`; Solitaired `02-…`).
   *File:* `games/<id>/bot.js` (scelta della mossa a partire dalla vista), `services/table/src/table.js` (richiesta del
   suggerimento per un posto), `apps/hub/src/partita.js` (tasto e resa), `games/<id>/ui.js`.
6. **Consigli progressivi per chi gioca la prima volta.** Una frase alla volta, legata al momento («Prima pesca:
   tocca il tallone o prendi gli scarti», «Ti servono 40 punti per aprire»), mostrata le prime volte e poi mai più;
   disattivabile.
   *Prove:* Trickster `13-…` («Show New User Tips», `14-…`); CardzMania `02-…`.
   *File:* `apps/hub/src/partita.js`, `apps/hub/src/store.js` (consigli già visti, nel browser), testi in
   `games/<id>/ui.js`.
7. **Impostazioni della partita per ciascuno** (menu ⋯ nella barra del telefono): Suggerimenti sì/no, «Conferma la
   carta con un secondo tocco» sì/no (vedi parte A, raccomandazione 5), Ordina per seme/valore, Movimento ridotto.
   Il capotavola in più: velocità del computer (parte A, raccomandazione 13).
   *Prove:* Trickster `14-…`; cardgames.io `03-…`, `14-…`.
   *File:* `apps/hub/src/partita.js`, `apps/hub/src/store.js`, `services/table/src/table.js:11` (`botDelayMs` per
   tavolo), `apps/hub/src/motion.js` (durate e `prefers-reduced-motion`).
8. **La TV ricorda le ultime mosse.** Accanto al nome di ogni giocatore la mini-carta dell'ultima carta giocata o
   scartata; in un angolo le ultime 3 azioni in parole («Bruno ha calato 3 carte», «Anna ha preso gli scarti: 5
   carte»). Sul telefono basta la frase che c'è già.
   *Prove:* M12 (CardzMania `07-…`; registro di Trickster; cardgames.io `16-…`).
   *File:* `table()` in `games/burraco/ui.js` (oggi `lastText()`, righe 89-100), `games/scala-40/ui.js`,
   `games/briscola/ui.js`, `games/scopa/ui.js`; stile in `apps/hub/src/tv.css`. Lo stato `view.last` c'è già nel
   Burraco; negli altri giochi va aggiunto alla vista pubblica (nessuna carta privata).
9. **Fine mano come tabella, anche sulla TV.** Sulla TV la tabella grande con le voci del gioco e le mani aperte
   quando il gioco lo prevede (come il Gin Rummy di cardgames.io); sul telefono il proprio risultato e un solo
   pulsante. Correggere il riquadro di fine sulla TV: numeri grandi e allineati ai nomi (oggi piccoli e in alto,
   `hub-08-fine-tv.png`).
   *Prove:* M14 (cardgames.io `11-…`, `17-…`); WOCG `12-…` come esempio da non seguire. Voci per gioco: parte A,
   raccomandazione 10.
   *File:* `result()` in `games/*/ui.js`, `apps/hub/src/tv.css` (`.tv-fine`), `apps/hub/src/partita.css` (`.fine-punti`).
10. **Ingresso in uno schermo solo, con verifica mentre si scrive.** In `#/entra` codice e nome insieme; dopo la
    quinta lettera il telefono chiede al server se il tavolo esiste e dice subito «Tavolo non trovato» o «Tavolo di
    Anna · Briscola»; tastiera in maiuscolo; contatore dei caratteri del nome (16).
    *Prove:* T4 (Jackbox `01-…`, `02-…`); AirConsole `06-…` (tastierino grande).
    *File:* `apps/hub/src/menu.js:65-70` (`menuEntra`), `apps/hub/src/main.js:158` e `:210`, `apps/hub/src/net.js`
    (richiesta «esiste il tavolo?»), `services/signal/src/` per la risposta.
11. **Indirizzo corto sulla TV.** Sulla TV scrivere un indirizzo breve e facile da dettare (un dominio corto o un
    percorso tipo «…/entra»), non `location.host` così com'è. Il dominio è una decisione dell'utente.
    *Prove:* T3 (AirConsole `01-…`; Jackbox [da fonte][jb-how]).
    *File:* `apps/hub/src/tv.js:18`.

### P2 · quando c'è tempo

12. **Riordinare la mano trascinando** nei giochi a combinazioni, in aggiunta a «Per seme / Per valore». Con eventi
    pointer, senza rompere il tocco (soglia di movimento), provato su Chromium 94-108.
    *Prove:* M18 (cardgames.io `12-…`).
    *File:* `games/burraco/ui.js`, `games/scala-40/ui.js`, `apps/hub/src/partita.js` (gestione dei gesti).
13. **Preset di regole con una riga di riassunto** nel salotto («Burraco · a coppie · si chiude a 2005»), con le
    opzioni sotto. Completa la raccomandazione 4 della parte A.
    *Prove:* M15 (Trickster `04-…`; CardzMania `09-…`).
    *File:* `apps/hub/src/salotto.js:27-34`, `games/<id>/rules.js` (`options` con i nomi dei preset).
14. **Spettatori e chi arriva tardi.** Chi entra a partita iniziata vede il tavolo come spettatore e si siede alla
    mano successiva; il codice resta grande sulla TV per qualche secondo quando qualcuno entra.
    *Prove:* T8, T9 (AirConsole `09-…`; PlayingCards.io `03-…`; Jackbox [da fonte][jb-stream]).
    *File:* `apps/hub/src/main.js:155`, `apps/hub/src/tv.js`.
15. **Solitario (quando arriva):** clic = mossa automatica, «Suggerimento» e «Annulla» sempre visibili, contatori
    discreti, niente percentuali.
    *Prove:* Solitaired `01-…` … `04-…`.
    *File:* il nuovo `games/solitario/` secondo `CLAUDE.md` («Come si aggiunge un gioco»).

### Da non copiare mai

Pubblicità e abbonamenti per toglierla (cardgames.io, Arkadium `01-…`); classifiche e modalità «Compete» (Trickster
`03-…`); account obbligatori (VIP Games `02-…`); inviti a installare app (AirConsole `02-…`); giochi da casinò nei
consigliati (Arkadium); calata automatica senza conferma nel Burraco (CardzMania `05-…`); nessuna regola applicata e
tavolo del desktop rimpicciolito sul telefono (PlayingCards.io `09-…`, `11-…`).

---

## Fonti

[cg-sem]: https://zh.semrush.com/website/cardgames.io/overview
[cg-sem2]: https://ja.semrush.com/website/cardgames.io/competitors
[wocg-sem]: https://ja.semrush.com/website/worldofcardgames.com/overview
[wocg-sem2]: https://cw.semrush.com/website/worldofcardgames.com/overview
[wocg-rummy]: https://worldofcardgames.com/rummy
[tr-app]: https://appgoblin.info/apps/982267355
[sol-sem]: https://nl.semrush.com/website/solitaired.com/overview
[pc-sem]: https://www.semrush.com/website/playingcards.io/overview/
[ac-info]: https://www.airconsole.com/info
[jb-how]: https://www.jackboxgames.com/how-to-play
[jb-stream]: https://jackboxgames.com/the-jackbox-party-pack-5-streamers-guide/
[jb-wiki]: https://en.wikipedia.org/wiki/The_Jackbox_Party_Pack
[playtable]: https://play.google.com/store/apps/details?id=com.playtableapp
[cardtable]: https://apps.apple.com/it/app/the-card-table/id775537119

- cardgames.io, visite: [Semrush, luglio 2025][cg-sem]; [Semrush, confronto aprile 2026][cg-sem2].
- World of Card Games, visite: [Semrush][wocg-sem], [Semrush][wocg-sem2]; Rummy, partite e durata: [pagina del gioco][wocg-rummy].
- Trickster Cards, installazioni: [AppGoblin][tr-app].
- Solitaired, visite: [Semrush][sol-sem].
- PlayingCards.io, visite: [Semrush][pc-sem].
- AirConsole: [sito][ac-info]; numeri dell'app letti su Google Play (schermata `airconsole/02-…`).
- Jackbox: [come si gioca][jb-how]; [guida per lo streaming del Party Pack 5][jb-stream]; [Wikipedia][jb-wiki].
- Play Table: [Google Play][playtable]. The Card Table: [App Store][cardtable].
- Siti provati il 04/12/2026: https://cardgames.io · https://worldofcardgames.com · https://www.cardzmania.com ·
  https://www.trickstercards.com · https://solitaired.com · https://playingcards.io · https://www.airconsole.com ·
  https://jackbox.tv · https://www.arkadium.com · https://www.vipgames.com
