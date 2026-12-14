# Redesign di Desco · direzione creativa e piano di lavoro

Agente 5 · Design Supervisor. 04/12/2026. Base: commit `41c9146` (421 prove verdi, `e2e:giochi` 11 su 11).

Questo documento decide. Dove corregge i rapporti della squadra (01a, 01b, 02, 03, 04, 05, 06), vale questo.
Ogni decisione porta la sua evidenza. Sigle:

- **[v]** verificato da un agente nel browser o nel codice;
- **[f]** letto in una fonte;
- **[m]** misurato con uno script;
- **[c]** calcolato da me qui.

I numeri tipo «4/6» dicono su quante piattaforme provate si vede la cosa.

Dopo questo documento: **[14 · Informazioni come entità](14-informazioni-come-entita.md)** (05/12/2026) decide come
si mostrano date, ore, scadenze, persone, stati e numeri (un'etichetta con icona e parola al posto delle frasi). Dove
§4.5 e §6 dicono altro su questi dati, vale 14.

---

## 1. Sintesi in 10 righe

1. **Identità**: direzione B di 05, «carta, panno e vermiglio». Fuori dal gioco c'è la carta crema, al tavolo il panno verde. La TV è sempre panno.
2. **Classici prima di Natale, in ogni data.** Il Natale è solo decorazione: quadretti rosso e verde, un nastrino, la tovaglia rossa sui giochi di Natale.
3. **L'inizio diventa il catalogo**, con «Hai un codice?» in alto. Oggi la prima schermata non mostra nessun gioco.
4. Ogni gioco ha una **scheda**, le **regole a un tocco** da ogni fase e una schermata **«Contro il computer»** con giocatori e livello.
5. **Difetti di flusso da chiudere subito**:
   - il computer per Scopone e Cucù;
   - un «Lascia il tavolo» che fa davvero uscire;
   - chi arriva a partita iniziata;
   - un'uscita da ogni fase.
6. **Un guscio unico per la partita**: barra, posti, tavolo, momento, mano, azioni (al massimo 2). La fine partita scorre e i pulsanti restano visibili.
7. **Un tocco gioca la carta** quando la mossa è una sola, come nelle 3 piattaforme provate che lo permettono. «Due tocchi» resta come scelta.
8. **Regole**: subito il Burraco con il semipulito di base (FIBur). Le altre varianti diventano opzioni con la loro fonte; alcune arrivano dopo l'unione dei pacchetti.
9. **Carte**: il mazzo nuovo resta (1:1,7, senza cornice, «numero dove serve»). L'indice misura almeno 12 px sul telefono e 26 px sulla TV.
10. **Tre pacchetti paralleli** con file separati e contratti fissi: hub, partita, regole e tavolo. Tre decisioni restano all'utente (§11.2).

---

## 2. Benchmark

### 2.1 Matrice unica: 10 piattaforme × 10 dimensioni

**Fonti e scala**

- Le righe vengono da 01a (5 italiane) e 01b (6 internazionali). cardgames.io compare in tutti e due i rapporti: qui è una riga sola, quindi le piattaforme sono 10.
- Scala da 1 a 5. «–» vuol dire non valutabile, «n.a.» non applicabile.
- La colonna «Base» dice come è stata valutata la piattaforma: provata (v) o solo da fonti (f).

**Le dimensioni**

| Sigla | Dimensione |
|---|---|
| Menu | menu e catalogo |
| Config. | configurazione |
| Prep. | preparazione |
| Selez. | selezione e gioco delle carte |
| Comb. | combinazioni, pescate e scarti |
| Info | turno, punti, tempo |
| Feedb. | feedback e animazioni |
| Regole | regole e tutorial |
| Carte | mazzo e leggibilità |
| UX | esperienza complessiva |

| Piattaforma | Menu | Config. | Prep. | Selez. | Comb. | Info | Feedb. | Regole | Carte | UX | Base |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Spaghetti «Più» | 3 | 5 | 3 | 4 | 5 | 4 | 4 | 3 | 4 | 3 | v |
| WhatWapp | 4 | 4 | – | – | 4 | 4 | 4 | 3 | 5 | 3 | f |
| Dal Negro | 3 | – | – | – | – | 3 | 4 | – | 5 | 3 | f |
| cardgames.io ¹ | 4 | 4 | 5 | 4 | 4 | 5 | 4 | 4 | 3 | 4 | v |
| Board Game Arena | 5 | – | – | – | – | 4 | – | 5 | 3 | 3 | v (scheda e replay) |
| World of Card Games | 4 | 3 | 5 | 5 | 5 | 4 | 4 | 5 | 4 | 4 | v |
| CardzMania | 4 | 5 | 5 | 5 | 4 | 4 | 3 | 5 | 2 | 4 | v |
| Trickster Cards | 4 | 5 | 4 | 5 | n.a. | 5 | 4 | 5 | 4 | 5 | v |
| Solitaired | – | 3 | 5 | 5 | 4 | 4 | 4 | 4 | 4 | 4 | v |
| PlayingCards.io | 3 | 1 | 4 | 2 | 1 | 2 | 2 | 2 | 3 | 2 | v |
| **Desco oggi** ² | **2** | **2** | **3** | **3** | **2** | **3** | **3** | **1** | **4** | **2** | v |
| *Obiettivo dopo PL-A, PL-B, PL-C* | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 4 | — |

¹ **cardgames.io unificato.** Dove 01a e 01b divergono ho preso il voto con la prova più vicina al nostro uso:

- Menu 4: catalogo in prima pagina [v 01b]. 01a dava 3 perché c'è un solo gioco italiano.
- Comb. 4: Gin Rummy provato [v 01b]. Per 01a non era valutabile.
- Feedback 4: distribuzione animata [v 01b]; 01a dava 3.
- Regole 4: regole sotto il gioco e valori a schermo [v 01a, che dava 5], ma nessun aiuto in partita [v 01b, che dava 3].
- Carte 3: carte italiane in stile spagnolo [v 01a].

² **Desco oggi.** Il mio voto è più severo di quello di 01b in Menu, Prep., Comb. e UX, perché tengo conto dei difetti provati da 03 e 04:

| Dimensione | Voto | Perché |
|---|---|---|
| Menu | 2 | Nessun gioco nella prima schermata (A7 [v]). A dicembre Natale è primo. Il menu delle feste ha un contrasto di 1,84:1 [m 05]. |
| Config. | 2 | Contro il computer si parte senza scelte e con il livello fisso a «normale» (`main.js:116`). Le varianti sono chiuse in un `<details>` (C7 [v]). |
| Prep. | 3 | Codice e QR funzionano. Però ci sono tre difetti provati: Scopone e Cucù non partono contro il computer (T3 [v]); la freccia non fa uscire (A2 [v]); chi arriva tardi resta fuori (A3 [v], `f-10-ritardataria.png`). |
| Comb. | 2 | Nel Burraco la mano esce dallo schermo (T2 [v], `bu-a.png`). Il pannello è affollato e ha pulsanti spenti che sembrano accesi (T8 [v]). |
| Regole | 1 | Nessuna regola in nessun punto (C4, M6 [v]). |
| Carte | 4 | Il mazzo nuovo è tradizionale e ognuno sceglie il suo. Ma in alcuni contesti l'indice resta sotto i 12 px [c §8]. |
| UX | 2 | Tre difetti bloccanti: T1 fine partita fuori schermo a 360×640, T2, T3. |

### 2.2 Buone pratiche da adottare

Il conto è fatto sulle piattaforme dove la cosa si poteva vedere. «Pacchetto» dice chi la porta in Desco.

| # | Pratica | Quante | Desco oggi | Decisione | Pacchetto |
|---|---|---|---|---|---|
| B1 | Regole a un tocco, anche dentro il gioco | C4 4/5, M6 5/6 | assenti | **P0** | PL-A |
| B2 | Contatori sempre visibili (mazzo, punti) | C1 5/5 | ci sono, ma si sovrappongono a 360 | **P0** (sovrapposizioni) | PL-B |
| B3 | Giochi nella prima schermata | 3/6 siti web [v] (cardgames.io, WOCG, CardzMania); BGA mostra giochi in evidenza | no | **P0** | PL-A |
| B4 | Campo del codice in prima pagina | PlayingCards.io [v], AirConsole [v] | pagina a parte | **P0** | PL-A |
| B5 | Configurazione in uno schermo, valori già scelti | C7 3/5, M5 4/6 | nessuna | **P0** | PL-A |
| B6 | Tre livelli del computer | C6 3/5 | fisso a «normale» | **P0** | PL-A |
| B7 | Un tocco gioca quando la mossa è una sola | Spaghetti, cardgames.io, WOCG [v]; Trickster lo offre come scelta [v] | due tocchi obbligatori | **P0** | PL-B |
| B8 | Carta scelta alzata, un secondo tocco la abbassa | M1 4/4 | sì | tenere | PL-B |
| B9 | Azioni che compaiono solo quando sono possibili | M2 4/6 | pulsanti fissi e spenti | **P0** | PL-B |
| B10 | Frase del turno sempre nello stesso posto | C8 3/5, M3 3/6 | sì, ma con forme sbagliate («Tocca a Anna») | **P0** | PL-B |
| B11 | Avversari con nome e punti | M7 4/4 | sì, nomi tagliati | **P0** | PL-B |
| B12 | Carte non giocabili spente | M10 2/6 + Tressette oggi | solo Tressette | **P0** (giochi di prese) | PL-B |
| B13 | Fine partita: risultato grande, tabella classica, un pulsante | C5 4/5, M14 2/6 | tabelle sì, pulsante fuori schermo | **P0** scorrimento, **P1** tabelle | PL-B |
| B14 | Ordinare la mano | M8 4/6, C12 2/5 | Burraco sì, Scala 40 no | **P1** | PL-B |
| B15 | Pescare toccando il mazzo | M4 4/6 | solo pulsanti | **P1** | PL-B |
| B16 | Memoria dell'ultima mossa | M12 3/6 | una frase nel Burraco | **P1** | PL-B |
| B17 | Codice corto e grande | T1 4/4 | sì | tenere | — |
| B18 | QR accanto al codice | T2 2/4 | sì | tenere | — |
| B19 | Il primo arrivato è il capo | T5 3/4 | sì | tenere; in più il capotavola ridà le carte | PL-C |
| B20 | Posti vuoti visibili nell'attesa | T6 3/4 | no | **P1** | PL-A |
| B21 | Carte italiane senza numeri, francesi con indici grandi | C3 4/5 | numero «dove serve» | tenere (§8) | PL-B |
| B22 | Suggerimenti che si spengono | M9 3/6 | no | **P2** (fuori, §11) | — |
| B23 | Ritmo del computer regolabile | M11 3/6, regolabile in 2 | 1,1 s fisso | **P2** (il ritmo va già bene) | — |

**Scartate per mancanza di evidenza.** Annulla (M17 1/6), trascinare per riordinare (M18 1/6), preset delle regole in una riga (M15 2/6). Sono in §11.

---

## 3. Verifica delle proposte e conflitti risolti

| # | Proposta | Agente | Evidenza | Decisione | Motivo |
|---|---|---|---|---|---|
| 1 | L'inizio è il catalogo, con il codice in alto | 3 (anche 4A) | B3, B4; A7 [v] | **Approvata, P0** | Toglie un passo prima di vedere un gioco. Il ventaglio di carte e il motto restano come testata. |
| 2 | Classici prima di Natale, via `lastWorld` e `desco.mondo` | 3, 4A | requisito fisso; menu delle feste a 1,84:1 [m] | **Approvata, P0** | Si prova con l'orologio al 04/12 e al 15/06. |
| 3 | Direzione B «carta, panno e vermiglio» | 4A | contrasti misurati (§4.2); stessi caratteri di oggi | **Approvata** | Calda, lontana dal casinò, nessun carattere in più. Dalla C prende solo «la TV è sempre panno». |
| 4 | Famiglie colorate con i semi pieni | 3 | denari 1,55:1 e bastoni 3,05:1 sotto testo crema [m 05 §4.9] | **Corretta**: tinte scure di 4A | Con i semi pieni il testo sopra non si legge. |
| 5 | Emblemi fatti con le carte vere (`cardHTML`) | 3, 4A | nessun disegno nuovo; B21 | **Approvata, P1** | Riconoscibili, zero peso. |
| 6 | «Solo telefoni» diventa «Ognuno dal suo telefono» | 3 | A12 [v]: oggi non dice che vale anche a distanza | **Approvata, P0 (testo)** | Il valore nel codice (`gioca-insieme`) resta. |
| 7 | Schermata «Contro il computer» | 3, 1A | B5, B6; T3 bloccante | **Approvata, P0** | Tutto è già scelto: un tocco su «Inizia». Risolve Scopone e Cucù. |
| 8 | Posti predefiniti contro il computer | 3 | la forma più comune al tavolo | **Approvata**: Briscola 2, Scopa 2, Rubamazzo 2, Tressette 4, Scopone 4, Burraco 4, Scala 40 4, Sette e mezzo 4, Cucù 5 | Si cambiano nella schermata e restano ricordati. |
| 9 | «Lascia il tavolo» vero (`esci`) | 3 | A2 [v]; `esci` già provato in `test/table` | **Approvata, P0** | Solo lato telefono. In partita il server tiene il posto: testo onesto. |
| 10 | Chi arriva tardi entra davvero | 3 | A3 [v] | **Approvata, P0** | Il server accetta l'arrivo anche in fase `fine`. |
| 11 | Menu del tavolo «⋯» | 3, 2 | B1 | **Approvata, P0** | Regole, TV, Invita, Il tuo mazzo, Conferma la carta, Lascia il tavolo, Interrompi (solo capotavola). |
| 12 | Pagina delle regole in 7 sezioni | 3 | cardgames.io [v]; B1 | **Approvata a metà**: P0 sezioni 1, 2, 4, 5, 7; P1 «Le carte» e «Parole del gioco» | Le sezioni con le carte disegnate e il glossario costano di più. |
| 13 | Tutorial guidati (Burraco, Scala 40, Tressette, Mercante) | 3 | Trickster, WOCG (2/6) | **Rimandata (P2)** | Costa molto. Prima servono regole, frase del turno e carte spente. |
| 14 | Filtro «Quanti siete?» | 3 | nessun conteggio | **P2** | Con 11 giochi bastano gli scaffali. |
| 15 | Modulo nuovo `ricordi.js` | 3 | `store.js` esiste già (`memo`, `seated`) | **Corretta**: si aggiunge `ricordo` (localStorage) in `store.js` | Un solo modulo per le memorie del dispositivo. |
| 16 | Guscio unico a zone | 2, 4A | 03 §5; B9, B10 | **Approvata** | §6.1. |
| 17 | Come si gioca una carta: due tocchi (2), un tocco (1A), conferma come scelta (1B) | 2, 1A, 1B | Un tocco: 3 piattaforme [v] (B7). Le fonti di 2 sono un forum di Unity e i feedback di MTG Arena [f], altri generi. | **Un tocco di base** nei giochi di prese e di presa. «Conferma la carta: Due tocchi» nel menu «⋯». | È la pratica del mercato provata. Il rischio di tocchi sbagliati si riduce con la striscia minima di 28 px e con le carte spente. Da riprovare in L2 con giocatori anziani. |
| 18 | Carte spente: `opacity .45` (2) o `filter` (4A) | 2, 4A | 05 §5.4: indice e seme restano leggibili | **`filter: brightness(.62) saturate(.7)`**, classe `.ferma`, più `aria-disabled` | Con l'opacità la carta si confonde con il panno. |
| 19 | Azioni impossibili: nascoste (1B) o spente con il motivo (2, 4A) | 1B, 2, 4A | M2 4/6; T8 [v]: i pulsanti spenti sembrano accesi | **Nascoste in partita**; il momento dice che cosa manca. Spenta con il motivo scritto solo «Dai il via» nel salotto. | Un solo segno per partita: c'è o non c'è. |
| 20 | «Togli la scelta» sempre visibile | 2 (sì), 1B (no) | M1 4/4: il secondo tocco abbassa | **Compare solo con 2 o più carte scelte**, come pulsante di testo | Meno affollamento. |
| 21 | Carte compatibili accese dopo la prima scelta (Burraco, Scala 40) | 1B | M10 2/6 | **P2** | Serve un aiuto del motore per le combinazioni. Prima il resto. |
| 22 | «Aiutami» | 1B | M9 3/6 | **P2** | Va calcolato solo dalla vista del giocatore: lavoro a parte. |
| 23 | «Pronto» di tutti prima di ridare le carte | 2 | T14 [v]; T5 3/4 | **Corretta**: le carte le ridà il capotavola (o, se non c'è, il primo collegato) | Un solo cambio nel server invece di 6 motori. Come al tavolo vero, dove le carte le dà uno. |
| 24 | `view.vincolo`: la regola dice perché una carta è ferma | 2 | — | **Approvata, P1** (PL-C la scrive, PL-B la mostra) | L'interfaccia non applica regole. |
| 25 | TV in `em`/`vh` e `html[data-schermo="tv"]` | 2, 4A | T11 [m]: punteggio 19 px contro nomi 38 px | **Approvata, P0** | §6.2. |
| 26 | Indice delle napoletane: «dove serve» (4B), mai (1A C3), sempre (4A) | 4B, 1A, 4A | C3 4/5; prove di 06 §4 a 360×640 | **«Dove serve» di base**, con misura minima nuova (§8) | Tradizione nelle mani e sui tavoli larghi, numero dove le carte sono piccole o coperte. |
| 27 | Rapporto napoletane 1:1,7 (4B) o 1:1,6 (4A) | 4B, 4A | 06 §2.1 (riferimento studiato); già unito, 421 prove | **1:1,7** per le napoletane, 1:1,6 per francesi e moderno | Segue il mazzo vero. Si correggono i posti fatti per 1:1,6. |
| 28 | Francesi a 1:1,4 | 4A | nessuna prova | **P2** | Cambia le mani lunghe senza un problema da risolvere. |
| 29 | Dorso della marca (4A) o rombi (4B) | 4A, 4B | 06 §5: già unito, proprietà intellettuale a posto | **Rombi** (rosso per le italiane, blu per `fr52`) | Più tradizionale. Si aggiunge il criterio di 4A: nessun tratteggio sotto i 3 px sulla TV. |
| 30 | «Monete virtuali» (3) o «gettoni» (2, T22) | 3, 2 | CLAUDE.md: «gettoni di gioco senza valore» | **«Gettoni»** in tutti i testi | È la regola del progetto. Le chiavi interne (`monete`) non cambiano. |
| 31 | Burraco: premi di base `base` (04 §4.4) o `semipulito` (02) | 3, 1C | FIBur art. 13 e 18 [v], Più [v], Wikipedia [v] | **`semipulito`, P0** | Tre fonti indipendenti concordano. |
| 32 | Burraco: nessuna penalità se nessuno prende il pozzetto | 1C | FIBur [v] contro Più e pagat [v] | **Opzione dopo l'unione, default −100** (come oggi) | La forma più diffusa nell'uso è quella di Più. La riga «Pozzetto» di `burraco/ui.js` scriverebbe «preso»: serve anche l'interfaccia. |
| 33 | Briscola al meglio di 3 | 1C | PG, Più, BGA, WP [v] | **Opzione dopo l'unione, default al meglio di 3** (§11.2) | Serve una fase «smazzata» nel motore e il riepilogo in `ui.js`. |
| 34 | Scopone 9 + 4 o 10 | 1C | regolamenti [v] per 9 + 4; app [f] per 10 | **Resta 10**, con il nome «10 a testa, tavola vuota (scopone scientifico)» (§11.2) | Non cambio un default senza prova di che cosa giocano le persone. |
| 35 | Rubamazzo con la somma, Scopa con re bello e napola | 1C | Più [v], 4 fonti [v] | **Opzioni spente, dopo l'unione** | Servono righe nuove nei riepiloghi di `ui.js`. |
| 36 | Mercante «poche a testa, il resto all'asta» | 1C | 1 fonte [v], 2 [f] | **Rimandata** | Fonti deboli. |
| 37 | Durate nel catalogo | 1C, 3 | stime di 02 §2.3 e 04 §4.2 | **Intervalli «circa»**: Burraco 45-90, Scala 40 45-90 | Oggi 40 e 30 minuti sono ottimisti. |
| 38 | Script di controllo del design | 4A | 05 §6.4 | **Approvato**: la libreria entra al passo 0, ogni pacchetto ha il suo script | Le misure diventano criteri. |
| 39 | Codici con la Q | 3 | l'alfabeto non ha I e O | **Restano** | Senza la O, la Q non si confonde. |
| 40 | Scheda del gioco con un solo «Gioca» (4A) o tre modi (3, campione di 4A) | 3, 4A | `spec-tel.png` | **Tre pulsanti dei modi**, «Con la TV» principale | Un tocco porta al percorso giusto; nessun passo in più. |
| 41 | Il momento sulla TV: in alto (testo di 4A) o in basso (campione di 4A e TV di oggi) | 4A | `spec-tv.png`, `giochi-scopa-tv.png` | **In basso al centro**, dentro l'area sicura | Continuità con la TV di oggi; in alto restano gioco, codice e punti. |

---

## 4. Direzione creativa

### 4.1 L'idea

**La tavola di casa dopo cena.**

- Fuori dal gioco: una tovaglia a quadretti su carta crema.
- Appena c'è un tavolo: il panno verde.
- Le carte sono quelle di casa: napoletane disegnate da zero, francesi classiche.
- La modernità sta nell'interfaccia, non nelle carte.

### 4.2 Tavolozza

Valori e ruoli completi in 05 §4.2. Contrasti misurati da 4A [m]; le ultime righe sono calcolate da me [c].

| Ruolo | Colore | Contrasto |
|---|---|---|
| Fondo fuori dal gioco | crema `#FAF5EA` | — |
| Pannelli, carte del catalogo | crema chiara `#FFFDF8` | — |
| Testo | inchiostro `#1D2320` | 14,7:1 sul crema |
| Testo secondario | `#545C57` | 6,3:1 |
| Marca, azione principale fuori dal tavolo | vermiglio `#B8321F` | 5,5:1 come testo sul crema [c] |
| Tavolo | panno `#0F4B3F` | testo crema 8,9:1 |
| Testo secondario sul panno | salvia `#BCD2C8` | 6,3:1 |
| Turno, selezione, azione sul tavolo | oro `#F2B33D` | 5,4:1 sul panno [c] |
| Seconda coppia | azzurro `#8CC4FF` | 5,5:1 sul panno |
| Tovaglia dei giochi di Natale | `#7E211B` | testo crema 8,8:1 [c] |
| Tinte di famiglia | blu `#2F5FA8` (prese) · ocra `#A06A0A` (tavolo) · verde `#2E7D4F` (scale) · feste `#7E211B` (Natale) | testo crema da 4,5 a 8,8:1 |

**Regole d'uso**

- I componenti usano solo i ruoli (`--testo`, `--marca`…), mai i colori.
- Sul tavolo `--marca` diventa oro: il vermiglio sul panno è 2,1:1.
- I colori dei semi restano solo dentro le carte.
- Niente nero, oro metallico o rosso «casinò» a tutta pagina.

### 4.3 Caratteri e misure

- **Bricolage Grotesque Variable** per titoli, numeri e punteggi. **Atkinson Hyperlegible Next Variable** per i testi.
  - Sono già nel progetto (`@fontsource-variable`, OFL) e non pesano niente in più.
- Scala unica `--fs-1…8`: 13, 15, 17, 20, 24, 32, 44, 64 px. Oggi le dimensioni diverse sono 64 [m 05].
- Sulla TV la radice è `html[data-schermo="tv"] { font-size: max(16px, 1.5625vw) }`, cioè 30 px a 1920.
- **Minimi**:
  - testo: 13 px sul telefono, 24 px sulla TV;
  - bersagli: 44 × 44 px;
  - indice delle carte: 12 px sul telefono, 26 px sulla TV.

### 4.4 Motivi

1. **Bordo della tovaglia**: una fascia a quadretti alta 0,75 rem in cima alle pagine fuori dalla partita.
   - Sono due `linear-gradient`, niente immagini.
   - Non compare mai sul tavolo né sulla TV.
2. **Ombra d'appoggio**: 4 px pieni sotto, per ciò che «sta sulla tovaglia» (pulsanti, carte del catalogo). Le carte al tavolo hanno invece l'ombra morbida.
3. **Logo**: un tavolo verde visto dall'alto, con quattro posti colorati e una carta crema al centro.
   - Accanto, «Desco» in Bricolage 800.
   - Deve leggersi a 16 px.
4. **Tinta di famiglia + emblema di carte vere** per ogni gioco (§4.7).
5. **Tovaglie del tavolo**: panno (carte), rosso feste (giochi di Natale), legno (giochi da tavolo, P2). Cambiano solo il tavolo, non i componenti.

### 4.5 Tono di voce

**Come si scrive**

- Si dà del tu.
- Frasi brevi, il verbo per primo: «Scegli una carta», «Pesca o prendi gli scarti».
- Nessun punto esclamativo, salvo il «cucù!» del gioco.
- Numeri in cifre.

**Parole fisse**

| Si dice | Non si dice |
|---|---|
| gettoni (senza valore) | monete, soldi, puntata, posta, montepremi, paga |
| Hai vinto · Avete vinto · Vince Bruno | vincita, premio in denaro |
| Tocca a te · Tocca ad Anna · Tocca a Bruno | Tocca a Anna, Tocca a lui |
| Tavolo ABCDE · capotavola | stanza, room, host |
| Con la TV · Ognuno dal suo telefono · Contro il computer | Solo telefoni |
| Lascia il tavolo · Un'altra partita · Cambia gioco o regole | Esci, Rigioca |
| Regole della partita: classiche | default, impostazioni |

Parole vietate dalla regola del progetto, in ogni testo: «soldi», «scommessa», «vincita».

### 4.6 Il ruolo delle feste

**Requisito fisso: i Classici vengono prima, sia a vista sia nella navigazione.**

| Elemento | Tutto l'anno | Dal 1/12 al 6/1 |
|---|---|---|
| Ordine degli scaffali | Classici, Giochi di Natale, In arrivo | uguale |
| Scaffale aperto di base | Classici | Classici |
| Bordo a quadretti | vermiglio su crema | rosso e verde, stellina oro sul logo |
| Scaffale di Natale | «Per le serate delle feste, in tanti: dalla tombola al cucù.» | in più il nastrino «È tempo di feste» |
| Tavolo dei giochi di Natale | tovaglia rossa `.tavolo-feste` | uguale |
| Colori di tutta la pagina | crema | **crema**: niente `:root[data-stagione="feste"]` che cambia marca o fondo |

**Evidenza**

- Oggi a dicembre il menu è rosso pieno, con testi a 1,84:1 [m 05].
- Oggi `lastWorld()` apre Natale da solo (`menu.js:16`).

### 4.7 Identità di ogni gioco dentro lo stesso ecosistema

**Uguale per tutti**: guscio, componenti, tono, posizione del momento e delle azioni.

**Diverso per ogni gioco**: famiglia e tinta, emblema, mazzo, tovaglia, e il disegno del tavolo (`ui.table`).

| Gioco | Scaffale · famiglia | Tinta | Emblema (`cardHTML`) | Mazzo | Tovaglia |
|---|---|---|---|---|---|
| Briscola | Classici · Si gioca a prese | `--gioco-blu` | asso e tre di bastoni, più un dorso di traverso | napoletano | panno |
| Tressette | Classici · Si gioca a prese | `--gioco-blu` | asso, due e tre di spade | napoletano | panno |
| Scopa | Classici · Si prende dal tavolo | `--gioco-ocra` | sette di denari | napoletano | panno |
| Scopone | Classici · Si prende dal tavolo | `--gioco-ocra` | i quattro sette | napoletano | panno |
| Rubamazzo | Classici · Si prende dal tavolo | `--gioco-ocra` | re di bastoni e re di coppe | napoletano | panno |
| Burraco | Classici · Scale e combinazioni | `--gioco-verde` | dal 3 all'8 di cuori più il jolly, a ventaglio | francese | panno |
| Scala 40 | Classici · Scale e combinazioni | `--gioco-verde` | 10, J, Q, K di picche | francese | panno |
| Tombola | Natale · Per tutti, anche i bambini | `--gioco-feste` | il numero 90 e una riga di cartella | numeri | rossa |
| Cucù | Natale · Per tutti, anche i bambini | `--gioco-feste` | re di bastoni con «cucù!» | napoletano | rossa |
| Sette e mezzo | Natale · Con i gettoni | `--gioco-feste` | sette di coppe e fante di denari | napoletano | rossa |
| Mercante in rete | Natale · Con i gettoni | `--gioco-feste` | figure nostre (abete, regalo) | figure | rossa |

Ordine nei Classici, da 04 §4.2: Briscola, Scopa, Burraco, Scala 40, Tressette, Scopone, Rubamazzo.

---

## 5. Architettura e percorsi approvati

> **Aggiornato il 04/12/2026 (decisione G8 dell'utente):** il modo si sceglie prima del gioco e in partita non c'è
> il pulsante TV. Mappa, rotte, percorsi e il §5.4 sul pulsante TV sono sostituiti da
> `08-storie-e-percorso.md` §3, §8 e §5 (S10, S20, S21). Il resto di questa sezione vale dove 08 non dice altro.

### 5.1 Mappa

Approvo la mappa di 04 §2.2 con le correzioni di §3. In sintesi:

```
Inizio #/            logo, motto, ventaglio · «Hai un codice?» · «Torna al tavolo ABCDE» (P1)
                     · Classici (7) · Giochi di Natale (4) · In arrivo · Tre modi · piede
├─ #/giochi/classici, #/giochi/natale   scaffale con le famiglie (P1: le pagine esistono già)
├─ #/gioco/<id>                          scheda: frase, dati, «Come giocate?» (3 modi), 3 passi, «Regole complete»
│   ├─ #/gioco/<id>/regole              regole (P0: sezioni 1, 2, 4, 5, 7)
│   ├─ #/gioco/<id>/computer            giocatori, livello, regole, «Inizia»
│   ├─ Con la TV ────────────┐
│   └─ Ognuno dal suo telefono ┴→ nome → #/t/CODICE salotto → partita → fine
├─ #/entra · #/mazzo · #/come
└─ #/tv/CODICE                           TV: attesa con QR e passi → tavolo → fine
Nel tavolo, sempre: barra con «⋯», gioco e TV. «⋯» = Regole · TV · Invita · Il tuo mazzo · Conferma la carta ·
Lascia il tavolo · (Interrompi la partita, solo il capotavola)
```

### 5.2 Rotte

**Rotte nuove**: `#/gioco/<id>/regole` e `#/gioco/<id>/computer`.

**Dentro il tavolo**: regole e menu si aprono come foglio (`<dialog>`). La rotta non cambia e il collegamento resta aperto.

**Si tolgono**:

- `lastWorld()`;
- la memoria `desco.mondo`;
- la scheda «mondi» con Natale per primo.

### 5.3 Percorsi

**P1 · Da solo contro il computer** (3 tocchi dall'inizio; oggi 2, ma per 2 giochi su 9 non parte)

1. Inizio → tocco sul gioco → scheda.
2. Tocco su «Contro il computer». La schermata ha tutto già scelto:
   - posti (§3, riga 8);
   - livello «Normale»;
   - regole classiche.
3. Se manca il nome, il campo sta in questa schermata. Poi «Inizia».
4. Il telefono apre il tavolo, chiama i computer che servono (`bot` × n con il livello scelto) e dà il via (`via`).
5. Fine partita: «Un'altra partita» · «Cambia gioco o regole» · «Lascia il tavolo».

**P2 · Con la TV** (capotavola)

1. Scheda → «Con la TV» → nome → salotto.
2. Nel salotto, «Prepara il tavolo» a passi:
   - ① Trasmetti sulla TV;
   - ② Fai entrare gli altri (codice e QR sono sulla TV);
   - ③ Regole della partita;
   - ④ «Dai il via». È spento finché il numero non va, e scrive perché: «A Scopone si gioca in 4: ora siete 2.»
3. Partita: il telefono è la mano, la TV il tavolo.
4. Fine: la TV mostra il risultato, i telefoni le azioni.

**P2b · Ospite**

1. QR o codice → `#/t/CODICE` → nome.
2. Salotto dell'ospite: chi c'è, il gioco, «Come si gioca» aperto la prima volta, «Lascia il tavolo».
3. Partita.

**P3 · Ognuno dal suo telefono**

- Come P2, senza TV.
- I passi del salotto diventano: ① Invita (codice, QR, «Condividi il link»), ② Regole, ③ Dai il via.
- Ogni telefono mostra il tavolo in piccolo e la mano.

**P4 · Chi arriva a partita iniziata**

1. Vede: «Partita in corso. Al tavolo ABCDE si gioca a Scopa. Ti siedi appena finisce questa partita: lascia aperta questa pagina.»
2. Ha due azioni: «Regole di Scopa» e «Torna all'inizio».
3. A fine partita il server lo accetta (fase `fine`).
4. Il telefono, che ascolta la fase, ripete il saluto da solo.
5. Alla partita dopo è seduto.

**P5 · Uscire**

| Dove | Che cosa succede |
|---|---|
| Salotto e fine | «Lascia il tavolo» chiede conferma: «Lasci il tavolo ABCDE? Potrai rientrare con il codice.» Al capotavola aggiunge: «Il ruolo di capotavola passa a Bruno.» Poi manda `esci` e porta a `#/`. |
| Partita | Il server tiene il posto, quindi il testo è onesto: «Il tuo posto resta: quando tocca a te gli altri ti aspettano. Rientri con il codice ABCDE.» Pulsanti «Esci lo stesso» e «Resta». |
| Il capotavola, in ogni fase | «Interrompi la partita» con conferma (messaggio `salotto`, già nel server). |

Regola generale: **ogni fase del telefono** ha almeno un comando visibile verso il menu «⋯» o verso `#/`.

### 5.4 TV, Chromecast e duplicazione

- **Resta la logica di oggi** (`cast.js`):
  - dove c'è la Presentation API (Chrome su Android o sul computer), il telefono chiede la TV o il Chromecast e resta la mano;
  - dove non c'è (iPhone, Safari, Firefox), la finestra d'aiuto spiega la duplicazione dello schermo (AirPlay, «Duplica schermo») e offre «Usa questo schermo come tavolo». Quel dispositivo apre `#/tv/CODICE` e non gioca.
- **Il pulsante TV** sta sempre nella barra (salotto, partita, fine) e nel menu «⋯». Ha due stati: «TV» e «● In onda».
- **La TV non mostra mai carte private.**
  - Il server manda alla TV solo la vista pubblica (`stateFor`), e le prove di ogni gioco cercano le carte altrui nelle viste.
  - `tv.js` non chiama mai `ui.hand`.
  - Questi due vincoli sono criteri di accettazione di PL-B e PL-C.
- Da provare: DA VERIFICARE SU IPHONE (duplicazione) e con un Chromecast vero (L2).

### 5.5 Correzioni a 04

| Punto di 04 | Correzione |
|---|---|
| «Monete virtuali», famiglia «Con le monete virtuali» | «Gettoni»; famiglia «Con i gettoni»; testo «Gettoni di gioco senza valore: non si comprano e non si vincono.» |
| §4.4, Burraco `premi` predefinito «Pulito 200, sporco 100» | Predefinito «Anche semipulito 150» (§7) |
| §4.4, Scopone `carte` | «10 a testa, tavola vuota (scopone scientifico)» · «9 a testa e 4 in tavola» |
| `ricordi.js` | `ricordo` dentro `store.js` |
| Tutorial guidati (O9), filtro «Quanti siete?» | P2 |
| Testata della partita «Tavolo {CODICE}» | Sul telefono il codice va in «⋯ › Invita (ABCDE)». La barra tiene «⋯», il gioco e la TV: a 360 px non c'è spazio per tutto. |

---

## 6. Esperienza di gioco approvata

### 6.1 Guscio della partita sul telefono

Le zone vanno dall'alto in basso. Sono uguali in tutti i giochi.

| Zona | Contenuto | Regole |
|---|---|---|
| **Barra** (48 px) | «⋯» a sinistra · nome del gioco · «TV» / «● In onda» | «⋯» ha `data-act="menu-tavolo"` e misura almeno 44 × 44 px |
| **Posti** | `.posto`: nome (con ellissi), dati brevi (carte, prese), pillola oro con puntino sul turno | Nelle coppie i punti si scrivono una volta: «Noi 4 · Loro 2». Al massimo 2 righe. |
| **Tavolo** | `ui.table(st, sel)` | Almeno il 32% dell'altezza. Se serve scorre dentro la sua zona. Non copre mai momento e mano. |
| **Ultima mossa** (P1) | una riga da `ui.last?(st)`: «Bruno ha preso il 7 con il 7» | Se il gioco non la dà, non compare |
| **Momento** | `.momento` con una sola frase, `aria-live="polite"` | Sempre allo stesso posto, sopra la mano, almeno `--fs-3`. Nel tuo turno è una pillola oro: «Tocca a te: scegli una carta». |
| **Mano** (`.cassetto`, panno scuro) | carte della mano | Spazio riservato per la carta alzata. Ogni carta resta visibile per almeno 28 px, anche accanto a una carta alzata: nelle mani fitte la carta scelta si alza ma resta al suo posto nella fila (nel Burraco copriva la gemella, 14/12/2026). Al massimo 3 file; oltre, la mano scorre dentro il cassetto, mai la pagina. Con 7 o più carte: «Seme» / «Valore» (P1, ricordato). |
| **Azioni** (`.barra-azioni`) | al massimo 2 pulsanti, più «Altro…» se ce ne sono di più | Altezza riservata anche quando è vuota (niente salti). Le azioni impossibili non si mostrano. |
| **Fine** | pannello che scorre (`overflow:auto`) con il piede fisso | Capotavola: «Un'altra partita» (`ancora`) e «Cambia gioco o regole» (`salotto`). Ospite: «Regole» (`regole`) e «Lascia il tavolo» (`esci`). |

### 6.2 La TV

- **Disposizione**:
  - panno a tutto schermo, area sicura del 5%;
  - in alto il logo, il gioco e «Tavolo ABCDE», con i punti a destra;
  - i posti intorno al tavolo;
  - le carte al centro, larghe `15vh`, mai sotto `11vh`;
  - il **momento in basso al centro**.
- **Misure**:
  - testo di almeno 24 px;
  - punteggi grandi almeno quanto i nomi (oggi 19 contro 38 px [m]);
  - la fine partita sta sopra a tutto (`z-index` ≥ 30), con «Il capotavola può ridare le carte dal telefono.»
- **Da correggere**: la Scopa con 6 o più carte in tavola va a capo e copre i nomi (06 §8). Il tavolo deve diventare fitto prima, oppure le carte più piccole, ma sempre di almeno `11vh`.
- **Attesa**: il salotto sulla TV (P1, PL-A) mostra il gioco, i 3 passi e i posti vuoti: «Servono ancora 2 giocatori».

### 6.3 Convenzioni d'interazione

| Situazione | Regola | Evidenza |
|---|---|---|
| Scegliere una carta | Il tocco la alza di `.28 × cw`; un altro tocco la abbassa; un tocco altrove la abbassa | M1 4/4 |
| Giocare una carta (Briscola, Tressette, Scopa, Scopone, Rubamazzo) | Se la carta ha **una sola mossa valida** in `st.legal`, un tocco la gioca. Se ne ha più di una (prese diverse), il tocco la alza e compaiono le scelte (`.btn.scelta` con le carte piccole). | B7, 3 piattaforme [v] |
| Conferma | Nel menu «⋯» c'è «Conferma la carta» con due scelte: «Un tocco» (di base) e «Due tocchi». Vale per il dispositivo (`desco.conferma`). | Trickster [v] |
| Carte non giocabili | `.ferma` e `aria-disabled="true"`, **solo nel tuo turno**. Il tocco alza la carta e il momento dice perché («Rispondi a coppe»). La carta non si gioca. | B12; 05 §5.4 |
| Più carte (Burraco, Scala 40) | Il tocco alza e abbassa. «Cala», «Attacca» e «Scarta» compaiono quando la scelta forma una mossa in `st.legal`; il momento dice che cosa manca. «Togli la scelta» compare con 2 o più carte. | M2 4/6, M1 4/4 |
| Pescare | Restano i pulsanti grandi «Pesca» e «Prendi gli scarti (n)». In più (P1) si pesca toccando il tallone o gli scarti. | M4 4/6 |
| Più prese o più giochi possibili | Scelte numerate ①②③. Il jolly scrive che cosa rappresenta: «★ = 7♦». | C15 1/1, 03 |
| Riepilogo della mano | Resta finché il capotavola tocca «Dai le carte». Gli altri leggono «Le carte le dà Anna». | T14 [v], T5 3/4 |
| Ritmo | Il computer muove dopo 1,1 s (resta così). Animazione FLIP di 420 ms. Con movimento ridotto la durata è 0. | M11 |
| Errori | Una frase nel momento, mai una finestra. Le parole sono quelle del motore. | — |
| Azioni che chiudono la partita per tutti | Sempre con conferma (Sette e mezzo «Chiudi la partita», T15). | T15 [v] |

### 6.4 Correzioni a 03

- Il doppio tocco obbligatorio **non resta** (§3, riga 17). Resta come scelta.
- Il `.spenta` con `opacity .45` diventa `.ferma` con `filter` (§3, riga 18).
- I pulsanti impossibili si nascondono invece di spegnersi (§3, riga 19).
- Il «Pronto» di tutti diventa «dà le carte il capotavola» (§3, riga 23).
- Le mani: al massimo **3 file** con striscia di 28 px; oltre, la mano scorre dentro il cassetto.

---

## 7. Regole e default

Il principio è quello del brief: **di base va la variante più diffusa**. Le altre diventano opzioni, ognuna con la sua fonte. Le sigle delle fonti sono quelle di 02 §1.

| Gioco | Che cosa | Decisione | Quando | Fonte | Chi |
|---|---|---|---|---|---|
| Burraco | `premi` di base da `'base'` a `'semipulito'` (pulito 200, semipulito 150, sporco 100); si aggiornano i commenti alle righe 9, 36-40, 55 e 61 | **subito** | P0 | FIBur art. 13 e 18 [v]; PIU-BU [v]; WP [v] | PL-C |
| Tutti | Testi delle opzioni di 04 §4.4, con le correzioni del §5.5: `label` è la domanda, `names` i valori, `help` che cosa cambia, `advanced`, `when` | **subito** | P0 | 04 §4.4 | PL-C |
| Sette e mezzo, Mercante, Cucù | «monete» → «gettoni» nei testi (`label`, `names`, `help`, messaggi). Le chiavi interne restano. | **subito** | P0 | CLAUDE.md | PL-C (regole), PL-B (`ui.js`), PL-A (catalogo) |
| Scopone | `carte`: resta 10, con il nome «10 a testa, tavola vuota (scopone scientifico)» | **subito** (solo il testo) | P0 | PG-SN, WP, PIU-SN [v] per 9 + 4; app [f] per 10 | PL-C · §11.2 |
| Tavolo | Messaggio sul numero di giocatori con il nome del gioco e i numeri: «A Scopone si gioca in 4: ora siete 2.» | **subito** | P0 | 04 §3.8 | PL-C |
| Tutti i giochi con riepilogo | `avanti` e `chiudi` li fa il capotavola; se non è collegato, il primo giocatore collegato | **subito, nel server** | P1 | T14 [v]; T5 3/4 | PL-C (+ frase di PL-B) |
| Tressette, Scala 40, Burraco | `view.vincolo`: perché una carta o un'azione è ferma | nuovo campo della vista | P1 | 03 §5 | PL-C |
| Computer | I tre livelli si distinguono davvero: prova simulata «bravo» contro «facile» | prova | P1 | C6 3/5 | PL-C |
| Burraco | `pozzettoNonPreso`: «−100 sempre» (di base, come oggi) · «non conta se nessuno l'ha preso» (FIBur) | **opzione** | dopo l'unione | FIBur art. 18 [v]; PIU-BU, PG-BU [v] | PL-C + PL-B |
| Briscola | `partita`: una smazzata · al meglio di 3 · al meglio di 5; di base al meglio di 3; nel catalogo «circa 30 minuti» | **opzione** | dopo l'unione | PG-BR, PIU-BR, BGA-BR, WP [v] | PL-C + PL-B · §11.2 |
| Scopa | `reBello` e `napola` spente, riusando il codice dello Scopone | **opzione** | dopo l'unione | PG-SC, PIU-SC, BGA-SC, WP [v] | PL-C + PL-B |
| Rubamazzo | `somma` spenta: la carta uguale ha la precedenza; il furto solo con la carta uguale | **opzione** | dopo l'unione | PIU-RB [v]; OutOfTheBit [f] | PL-C + PL-B |
| Mercante | «poche a testa, il resto all'asta» | **rimandata** | — | STV [v]; 2 fonti [f] | — |
| Catalogo | Durate in intervalli «circa»: Briscola 10, Scopa 15-25, Burraco 45-90, Scala 40 45-90, Tressette 20-40, Scopone 30-40, Rubamazzo 5-15, Tombola 15-30, Cucù 15-30, Sette e mezzo 15-30, Mercante 20-40 minuti | **subito** | P0 | 02 §2.3, 04 §4.2 (stime da misurare) | PL-A |
| Commenti | Commenti superati: rubamazzo righe 16-18 e 37, mercante riga 23, `catalog.js` righe 1-2 | pulizia | P1 | 02 P2-15 | PL-C (regole), PL-A (catalogo) |
| Varie | 02 P2-1…P2-19 (briscola a 6, scopa a 31, tressette a 11, burraco a 3, tombola con il tabellone, cucù con il ponte…) | **rimandate** | — | 02 §4 | — |

**Perché alcune opzioni aspettano l'unione.** Briscola, Scopa, Rubamazzo e il pozzetto del Burraco cambiano sia `rules.js` (PL-C) sia il riepilogo in `ui.js` (PL-B). Nessun file può stare in due pacchetti, quindi si fanno subito dopo l'unione, in un passo solo (Fase 5).

---

## 8. Carte

**Il mazzo nuovo di 4B è approvato.**

- **Evidenza**:
  - C3 4/5: le piattaforme italiane mostrano carte «come quelle di casa»;
  - confronto riga per riga con il riferimento (06 §9) e foglio `foglio-napoletano.png` visto;
  - 421 prove verdi, `e2e:giochi` 11 su 11, +10,8 KB gzip;
  - proprietà intellettuale conforme a `ricerca/proprieta-intellettuale.md` §3: disegnato da zero, niente stemmi né dorsi di produttori.

| Tema | Decisione | Motivo e criterio |
|---|---|---|
| Proporzione | Napoletane 1:1,7; francesi e moderno 1:1,6. Token: `--carta-rapporto: 1.6` e `.carta.m-napoletano { --carta-rapporto: 1.7 }`. Le francesi a 1:1,4 vanno in P2. | Segue il riferimento. I posti pensati per 1:1,6 si correggono con il token: `.bt-mazzo`, `.cu-carta-vuota`, `.rm-vuoto`, `.sm-carte` (PL-B). |
| Indice | Di base **«Dove serve»**, con l'interruttore Dove serve / Sempre / Mai già fatto | C3 4/5 e le prove di 06 §4 a 360×640 |
| Misura dell'indice | Oggi `.17 × cw`: su una carta di 58 px fa 9,9 px [c], troppo poco. Diventa `font-size: max(var(--indice-min), calc(var(--cw) * .22))`, con `--indice-min` a 12 px sul telefono e 26 px sotto `html[data-schermo="tv"]`. | 05 §5.3. Criterio: l'indice visibile misurato è almeno 12 px sul telefono e almeno 26 px sulla TV. |
| Colore dell'indice | Resta il colore del seme | Contrasto sulla faccia `#FFFDF6`: denari `#8A6000` 5,5:1, coppe `#B3261E` 6,4:1, spade 10,9:1, bastoni 9,2:1 [c]. Tutti sopra 4,5:1. |
| Carte piccole con la faccia (`.mini-faccia`) | Solo dove conta quale carta è: «Attacca a», ultima presa, giochi calati. Larghe almeno 40 px sul telefono, con l'indice. Le prese ammucchiate diventano un contatore («12 carte»), non facce minuscole. | 05 §5.3, 06 §8 |
| Dorsi | Restano i rombi (rosso per le italiane, blu per `fr52`) | Già uniti e tradizionali. Sulla TV, con il dorso piccolo da 37 px, il motivo non deve sfarfallare: nessuna linea sotto i 3 px (si controlla su una schermata a 1920). |
| Stati | `.scelta` (alzata), `.ferma`, `.ultima`, `.suggerita` (P2), `.presa`, `.bersaglio` in `cards.css` | Anelli e contorni stanno fuori dalla carta (05 §5.4) |
| Mazzo moderno | Resta in «Il tuo mazzo», fuori dal percorso principale | Nessun motivo per toglierlo |
| Altri mazzi regionali (piacentine…) | P2 | C2 4/5: lo fanno le app. Ma ogni mazzo va disegnato da zero: costa. |
| Figure più ricche | P2: un secondo passaggio con un disegnatore (06 §8) | Oggi si riconoscono; si possono migliorare |
| Correzioni aperte da 06 §8 | La Scopa sulla TV con 6 o più carte va a capo; le file della mano del Burraco escono a 390 px | PL-B, P0 |

---

## 9. Pacchetti di lavoro

### 9.0 Regole comuni, passo 0 e ordine di unione

**Passo 0.** Lo fa l'orchestratore, o PL-A, prima di aprire i worktree: circa 30-40 minuti. Nessun cambio visibile.

1. `apps/hub/src/tokens.css` con i blocchi 1-11 di 05 §4.2.
   - Senza la riga `.m-francese52 { --carta-rapporto: 1.4 }`.
   - Con `.carta.m-napoletano { --carta-rapporto: 1.7 }`.
   - Importato **per primo** in `hub.css`. I nomi già definiti in `base.css` vengono dopo e vincono, quindi niente cambia.
2. `apps/hub/src/componenti.css`, importato **per ultimo** in `hub.css`.
   - Contiene, dall'Appendice A di 05, solo le classi che oggi nessuno usa: `.etichetta` (con `.forte`), `.pannello`, `.pannello-testa`, `dialog.dialogo`, `.avatar`, `.riga`, `.toast`, `.suggerimento`, `.schede`.
3. `tv.js` si divide: il ramo del salotto (righe 14-29 di oggi) passa in `apps/hub/src/tv-salotto.js` come `tvSalottoHTML(r, st, { bars })`. `tvScreen` lo chiama. Il comportamento non cambia.
4. `icons.js`: si aggiungono `ICON.altro` (tre puntini) e `ICON.regole` (un libro).
5. `main.js`, in `render()`: `document.documentElement.dataset.schermo` vale `'tv'` sulla pagina della TV e `'telefono'` altrove. Nessun CSS lo usa ancora.
6. `tools/e2e/lib/misure.mjs`: copia di `…/scratchpad/team/ds/audit-lib.mjs`, la funzione `pageAudit()` (contrasti, misure, bersagli, sovrapposizioni).
   - Percorso completo: `/tmp/claude-0/-home-user/94ad252c-5e37-5ef4-ab4f-57c0b466ee89/scratchpad/team/ds/audit-lib.mjs`.
   - Dopo il passo 0 non la tocca nessuno fino all'unione.
7. Prove:
   - `npm test` verde (421);
   - `npm run e2e:hub` e `npm run e2e:giochi` verdi;
   - schermate di `e2e:hub` uguali a prima.
8. Commit sul ramo locale `redesign/base`: «Redesign, passo 0: token, componenti nuovi, TV divisa (nessun cambio visibile)».

**Regole per tutti e tre i pacchetti**

- **Worktree e rami**: un worktree per pacchetto, da `redesign/base`, sui rami `redesign/pl-a`, `redesign/pl-b`, `redesign/pl-c`.
  - In ogni worktree: `npm ci`, poi `vite build` e gli e2e lì dentro.
- **Commit**: piccoli, con `npm test` verde prima di ognuno.
  - **Niente push su `claude/vibrant-cerf-nvguw5`**: quel ramo pubblica il sito. Unisce l'orchestratore, in Fase 4.
- **Diario**: ogni pacchetto scrive solo il suo, in `docs/gaming-hub/redesign/diario-pl-a.md`, `diario-pl-b.md` o `diario-pl-c.md`.
  - `docs/AGENT_HANDOFF.md` lo aggiorna l'orchestratore all'unione, per evitare conflitti.
- **`package.json`**: lo tocca solo PL-A. Gli script nuovi di PL-B e PL-C si lanciano con `node tools/e2e/<script>.mjs` dopo `vite build`.
- **Gli e2e che ci sono già** (`hub-giochi.mjs`, `hub-tavolo.mjs`, `hub-trasmissione.mjs`) sono di PL-A, che li aggiorna ai percorsi nuovi.
  - PL-B non li modifica ma non deve romperli: il ciclo di gioco di `hub-giochi.mjs` tocca carte e pulsanti in modo generico, e regge sia un tocco sia due.
- **CSS per i browser delle TV** (Chromium 94-108):
  - vietati nesting, `:has`, `color-mix`, `@container`, `cqw`, `@layer`, `translate`/`scale`/`rotate` come proprietà separate, `lh`, `text-wrap`;
  - `100dvh` si scrive solo come seconda dichiarazione, dopo `100vh`.
- **Non fingere**: ciò che non è provato si scrive come non verificato; per l'iPhone, «DA VERIFICARE SU IPHONE».
  - Le schermate dei siti altrui non entrano mai nel repository.
- **Ordine di unione**: **PL-C, poi PL-A, poi PL-B**. Dopo ogni unione: `npm test`, `vite build`, `e2e:giochi`.
  - Poi la Fase 5: le opzioni «dopo l'unione» del §7.

### 9.1 Contratti fissi tra i pacchetti

Nessun pacchetto cambia questi nomi.

**Token** (in `tokens.css`, dal passo 0)

| Gruppo | Nomi |
|---|---|
| Ruoli | `--sfondo`, `--superficie`, `--superficie-bassa`, `--testo`, `--testo-2`, `--linea`, `--linea-forte`, `--marca`, `--marca-premuto`, `--su-marca`, `--attenzione`, `--su-attenzione`, `--attenzione-testo`, `--ok`, `--errore`, `--fuoco`, `--velo`, `--tinta-gioco`, `--carta-bordo` |
| Tavolo | `--tavolo`, `--tavolo-alto`, `--tavolo-basso`, `--tavolo-testo-2` |
| Coppie e giocatori | `--coppia-a`, `--coppia-b`, `--giocatore-1` … `--giocatore-8` |
| Tinte dei giochi | `--gioco-blu`, `--gioco-ocra`, `--gioco-verde`, `--gioco-feste` (e le altre di 05) |
| Caratteri | `--font-titoli`, `--font-testi`, `--font-numeri`, `--fs-1` … `--fs-8` |
| Spazi e bersagli | `--sp-1` … `--sp-8`, `--margine-pagina`, `--bersaglio`, `--bersaglio-grande`, `--area-tv-y`, `--area-tv-x` |
| Raggi e bordi | `--r-1`, `--r-2`, `--r-3`, `--r-pillola`, `--bordo-1` … `--bordo-3` |
| Ombre | `--ombra-appoggio`, `--ombra-1` … `--ombra-3`, `--ombra-carta`, `--ombra-carta-alzata` |
| Movimento | `--dur-1` … `--dur-4`, `--curva-esce`, `--curva-entra`, `--curva-scambia`, `--curva-molla` |
| Livelli | `--z-carta-alzata` … `--z-blocco` |
| Carte | `--carta-rapporto`, `--carta-raggio`, `--carta-angolo`, `--cw-mano`, `--cw-mano-lunga`, `--cw-tavolo-tel`, `--cw-mini`, `--cw-indice`, `--cw-tv`, `--cw-tv-min` |

**Superfici e attributi**

- `.su-tavolo`, `.tavolo-feste`, `.tavolo-legno` (P2);
- `body[data-pagina="menu"|"telefono"|"tv"]`, `html[data-schermo="tv"|"telefono"]`;
- `[data-famiglia="prese"|"tavolo"|"scale"|"natale"]`.

**Classi dei componenti**

| Di PL-A (`componenti.css`, `base.css`) | Di PL-B (`partita.css`, `cards.css`) |
|---|---|
| `.btn` con `.secondario`, `.testo`, `.icona`, `.grande`, `.attenzione`, `.scelta`, `.carica`; `.btn.chiaro` resta come sinonimo di `.secondario` fino alla pulizia | `.posto`, `.posto-nome`, `.posto-dati`, `.posto.turno`, `.squadra` (`.b`) |
| `.pillola`, `.schede`, `.gioco`, `.pannello`, `.pannello-testa`, `dialog.dialogo` | `.momento`, `.conti` (`td.vince`, `tr.totale`), `.barra-azioni`, `.cassetto` |
| `.etichetta` (`.forte`), `.avatar`, `.riga`, `.avviso`, `.toast`, `.suggerimento` | `.carta.scelta`, `.ferma`, `.ultima`, `.suggerita`, `.presa`, `.bersaglio`; `.vuoto` |

**Azioni dei pulsanti** (`data-act`). PL-B le mette nella partita, PL-A le gestisce in `main.js`:

- già esistenti: `ancora`, `salotto`, `cast`, `ferma-tv`;
- nuove: `menu-tavolo` (apre «⋯»), `regole` (apre il foglio delle regole), `esci` (Lascia il tavolo, con conferma).

**Memorie del dispositivo**

| Chiave | Valori | Chi scrive | Chi legge |
|---|---|---|---|
| `desco.conferma` (localStorage) | `'uno'` (assente vale `'uno'`) o `'due'` | PL-A, dal menu «⋯» | PL-B (`frasi.js`, con try/catch) |
| `desco.ordine` | `'seme'` o `'valore'` | PL-B | PL-B |
| `desco.intro`, `desco.giocato.<id>`, `desco.aiuto.*`, `desco.tavoli`, `desco.computer.<id>`, `desco.modo.<CODICE>` (sessionStorage) | come 04 §5.4 | PL-A | PL-A |
| `desco.mondo` | **da togliere** | — | — |

**Vista della partita** (da PL-C a PL-B)

- `view.vincolo`: una frase breve (stringa), oppure `null`.
- C'è solo per chi ha un vincolo nel suo turno.
- PL-B la mostra quando c'è; altrimenti scrive «Questa carta ora non si può giocare.»

**Opzioni delle regole** (da PL-C a PL-A). Il motore continua a leggere solo `default` e `values`.

| Campo | Contenuto |
|---|---|
| `label` | la domanda |
| `names` | il nome di ogni valore |
| `help` | una frase su che cosa cambia |
| `advanced` | booleano |
| `regola` | facoltativo: `false` per una scelta del tavolo che non cambia le regole (Cucù, `girata`: chi gira le carte a fine mano). Non conta tra le regole cambiate, «Torna alle regole classiche» non la tocca, nel foglio delle regole sta a parte |
| `when` | `{ seats?: number[], options?: { <nome>: <valore> } }` |

PL-A legge questi campi con valori di riserva: senza `help`, niente frase.

**Server** (da PL-C)

- `ciao` è accettato anche in fase `fine`.
- `avanti` e `chiudi` arrivano solo dal capotavola, oppure dal primo umano collegato se il capotavola non c'è; per gli altri spariscono da `legal`.
- Gli errori sul numero di giocatori portano il nome del gioco e i numeri.
- La forma di `stateFor` non cambia.

### 9.2 PL-A · «Fondamenta e hub»

**Obiettivo.** Si entra, si sceglie, si prepara il tavolo e si esce senza intoppi, con la nuova identità. Ogni gioco ha regole e scheda.

**Decisioni di riferimento**: §3 righe 1-15, 30, 37, 39, 40; §4; §5.

**File di proprietà**

- `apps/hub/src/`:
  - `tokens.css`, `componenti.css` (dopo il passo 0), `base.css`, `menu.css`, `salotto.css`, `trasmissione.css`, `hub.css`;
  - `main.js`, `menu.js`, `salotto.js`, `tv-salotto.js`, `menu-tavolo.js` (nuovo), `store.js`, `icons.js`, `cast.js`, `net.js`.
- `apps/hub/index.html`.
- `games/catalog.js`, `games/guide.js` (nuovo: frase, 3 passi, «Regole in breve», parole, fonti per gioco).
- `package.json`.
- `tools/e2e/hub-giochi.mjs`, `hub-tavolo.mjs`, `hub-trasmissione.mjs`, `tools/e2e/design-check.mjs` (nuovo), `tools/e2e/hub-flussi.mjs` (nuovo).
- `test/hub/menu.test.mjs` e `test/hub/catalogo.test.mjs` (nuovi).
- Documenti: `docs/gaming-hub/03-strategia.md` §4-5, `04-ux-flussi.md` percorso 8 e `DECISIONI.md` G6 (Classici prima di Natale), più `diario-pl-a.md`.

**Usa senza modificare**: `cards.js` (`cardHTML`, `deckPickerHTML`), `games/*/rules.js` (`options`), `games/index.js`.

**Passi, in ordine**

| # | Pri. | Che cosa | Note |
|---|---|---|---|
| A0 | P0 | Passo 0 (§9.0), se non l'ha già fatto l'orchestratore | — |
| A1 | P0 | **Classici prima**: via `lastWorld`, `desco.mondo` e la scheda «mondi»; il catalogo ordinato per `categoria` e `ordine`; menu delle feste senza rosso pieno | `menu.js:11-16`, `base.css:15`, `menu.css` |
| A2 | P0 | **Inizio = catalogo** nella nuova identità: crema, bordo a quadretti, logo, motto e ventaglio, «Hai un codice?», scaffali Classici, Natale e In arrivo, tre modi, piede «Niente denaro, mai: si gioca per il gusto di giocare.» | testi di 04 §3.1 |
| A3 | P0 | **Catalogo**: campi `categoria`, `famiglia`, `ordine`, `tagline`, `giocatori`, `durata` (intervalli), `difficolta`, `mazzo`, `computer: { posti, scelte }`, e `emblema` (P1); «gettoni» al posto di «monete» | 04 §4.1-4.2, §5.5 qui |
| A4 | P0 | **`#/gioco/<id>/computer`**: posti, livello (Facile, Normale, Bravo), «Regole: classiche · Cambia», «Inizia». Manda `bot` × n con il livello, poi `via`. Ricorda la scelta. | Risolve T3 |
| A5 | P0 | **Lascia il tavolo vero** (`esci` con conferma), freccia del salotto uguale; in partita il testo onesto del §5.3 | `main.js` |
| A6 | P0 | **Menu «⋯»** (`menu-tavolo.js`, `dialog.dialogo`): Regole, TV, Invita (codice), Il tuo mazzo, Conferma la carta (`desco.conferma`), Lascia il tavolo, Interrompi (solo il capotavola). Gestori `menu-tavolo`, `regole`, `esci` in `main.js`. | §9.1 |
| A7 | P0 | **Regole**: `games/guide.js` per gli 11 giochi, con frase e 3 passi (04 §4.3) e «Regole in breve» (02 §3.x, «Regole in un minuto»). Pagina `#/gioco/<id>/regole` e foglio nel tavolo con le sezioni In breve, Come si gioca, Punti e fine, Varianti (quelle in uso al tavolo), Fonti. | Scrivere il Burraco con il semipulito di base e lo Scopone «10 a testa (scopone scientifico)» |
| A8 | P0 | **Chi arriva tardi, lato telefono**: testo onesto con «Regole di {Gioco}» e «Torna all'inizio». Quando la fase non è più `partita`, il saluto si ripete da solo. | Con il server di oggi entra quando il capotavola torna al salotto; con PL-C anche dalla fine |
| A9 | P0 | **Correzioni di 05 P0 nei file dell'hub**: `#/entra` senza trabocco; focus per superficie (`--fuoco`); bersagli di almeno 44 px (`.tel-tv`, `summary`, `.link`); «Dai il via» spento con il motivo scritto | 05 §6.1 P0-2, P0-4, P0-5, P0-6 (parti dell'hub) |
| A10 | P0 | `tools/e2e/design-check.mjs` sulle pagine dell'hub (usa `lib/misure.mjs`) e aggiornamento degli e2e esistenti ai percorsi nuovi | 05 §6.4 |
| A11 | P1 | **Scheda del gioco completa**: testata nella tinta di famiglia con l'emblema, dati, tre modi con le frasi di 04 §3.3, 3 passi, «Regole complete» | — |
| A12 | P1 | **Salotto «Prepara il tavolo»** a passi secondo il modo (`desco.modo.<CODICE>`); salotto dell'ospite; foglio delle regole a pulsanti (base e «Altre regole», «(di solito)», `help`, `when`, «Torna alle regole classiche») | 04 §3.8-3.10 |
| A13 | P1 | **TV in attesa** (`tv-salotto.js`): gioco, 3 passi, posti vuoti («Servono ancora 2 giocatori») | B20 |
| A14 | P1 | «Cambia gioco» (foglio), «Torna al tavolo ABCDE» (`desco.tavoli`), «Come funziona» nuovo, «Il tuo mazzo» con anteprime | 04 §3.11, §3.17-3.18 |
| A15 | P1 | Aiuti O1, O3, O7, O10 con `ricordo` in `store.js`; «Rivedi i suggerimenti» | 04 §5 |
| A16 | P1 | Tutto l'hub sui ruoli: crema fuori, panno nel salotto; pagine di categoria con le famiglie | 05 P1-1, P1-3 |
| — | P2 | Filtro «Quanti siete?», tutorial guidati, alto contrasto, tovaglia di legno | §11 |

**Criteri di accettazione** (Playwright o prove)

| # | Criterio |
|---|---|
| A-1 | Con l'orologio al 2026-12-04 e al 2026-06-15, a 360×640 su `#/`: il primo titolo di scaffale è «Classici» e la prima carta del catalogo è Briscola. Nessuna memoria `desco.mondo`. A dicembre nessun fondo `#C8362F` copre più del 20% della pagina. |
| A-2 | A 360×640 su `#/`: il campo del codice e almeno una carta di gioco iniziano entro 640 px. |
| A-3 | Per ognuno dei 9 giochi con il computer: `#/gioco/<id>/computer` → «Inizia» → entro 5 s il telefono mostra la mano e il tavolo ha i posti predefiniti (Scopone 4, Cucù 5). Con «Bravo» il server ha `members[].bot === 'bravo'`. |
| A-4 | Due telefoni: Anna, capotavola, lascia il tavolo dal salotto → è su `#/`. Entro 2 s Bruno vede «capotavola» accanto al suo nome e il pulsante «Dai il via». |
| A-5 | In ogni fase del telefono (nome, salotto, partita, fine, partita in corso) c'è un comando visibile di almeno 44 × 44 verso «⋯» o verso `#/`. |
| A-6 | Il foglio delle regole si apre dalla scheda e da «⋯» nel salotto, in partita e alla fine. Mostra le 5 sezioni P0 e, nel tavolo, le varianti in uso. |
| A-7 | Carla arriva durante la partita: vede «Partita in corso» con le due azioni. Quando il capotavola torna al salotto, Carla compare tra i membri entro 2 s, senza ricaricare. |
| A-8 | `design-check.mjs` su inizio, categoria, scheda, computer, entra, nome, salotto (capotavola e ospite), mazzo, come e TV in attesa, a 360×640, 412×915, 1366×768 e 1920×1080, nelle due stagioni: 0 errori (contrasto, bersagli, misure del testo, trabocco, sovrapposizioni). |
| A-9 | `grep -riE "monet|soldi|scommess|vincit|puntat|montepremi"` su `apps/hub/src` e `games/catalog.js` / `games/guide.js` restituisce 0 righe. Restano solo nomi interni documentati: la chiave `monete` delle opzioni sta in `rules.js`, fuori da questo controllo. |
| A-10 | `grep -E ":has\(|color-mix\(|@container|@layer|\bcqw\b"` sui CSS di `apps/hub/src` restituisce 0 righe. |
| A-11 | `npm test` verde, `e2e:hub` e `e2e:giochi` verdi. |

**Che cosa non fare**

- Non toccare:
  - `partita.js`, `partita.css`, `tv.js` (oltre al passo 0), `tv.css`, `cards.*`, `carte-*.js`, `motion.js`;
  - `games/*/ui.js`, `games/*/style.css`, `games/*/rules.js`, `services/`.
- Non rimettere Natale per primo in nessuna data.
- Non chiedere account, email o dati oltre al nome.
- Non aggiungere dipendenze né disegni nuovi di carte. Gli emblemi si fanno con `cardHTML`.
- Non lanciare build nel repository principale.

### 9.3 PL-B · «Partita»

**Obiettivo.** Ogni partita si gioca con il pollice a 360×640 senza nulla fuori dallo schermo. La TV si legge da 3 metri. Le convenzioni sono uguali in tutti gli 11 giochi.

**Decisioni di riferimento**: §3 righe 16-25, 27-29, 41; §6; §8.

**File di proprietà**

- `apps/hub/src/`:
  - `partita.js`, `partita.css`;
  - `tv.js` (dopo il passo 0: solo il tavolo e la fine), `tv.css`;
  - `cards.css`, `cards.js`, `carte-napoletane.js`, `carte-francesi.js`, `motion.js`;
  - `frasi.js` (nuovo: `tocca(st, seat)` per «Tocca a te», «Tocca ad Anna», «Tocca a Bruno»; nomi delle coppie; `unTocco(st, card)`, che legge `desco.conferma` e `st.legal`).
- `games/*/ui.js` e `games/*/style.css` (tutti gli 11 giochi).
- `test/hub/carte.test.mjs`, `test/hub/frasi.test.mjs` e `test/hub/partita.test.mjs` (nuovi).
- `tools/e2e/hub-partita.mjs` (nuovo).
- `docs/.../diario-pl-b.md`.

**Usa senza modificare**: i token del passo 0, `componenti.css`, `ICON.altro`, `lib/misure.mjs`, `gameInfo`.

**Passi, in ordine**

| # | Pri. | Che cosa | Note |
|---|---|---|---|
| B1 | P0 | **Guscio** in `partita.js` e `partita.css`: le zone di §6.1, con `.posto`, `.momento`, `.cassetto` e `.barra-azioni` dall'Appendice A di 05 | La barra ha «⋯» (`menu-tavolo`), il gioco e la TV |
| B2 | P0 | **Fine partita** che scorre, con il piede fisso e le azioni del §6.1 (`ancora`, `salotto`, `regole`, `esci`) | Risolve T1 |
| B3 | P0 | **Burraco e Scala 40**: la mano resta nello schermo (fino a 3 file, striscia di 28 px, poi scorre nel cassetto); il foglio «Attacca a» scorre; azioni contestuali; «Togli la scelta» solo con 2 o più carte; le scritte fisse «Pozzetto da prendere» e «Burraco da fare» vanno nei posti | Risolve T2 e T8 |
| B4 | P0 | **Un tocco** nei 5 giochi di prese e di presa (`unTocco` in `ui.tap`); «Due tocchi» se `desco.conferma === 'due'`; con più prese possibili, le scelte | §6.3 |
| B5 | P0 | **Carte ferme** (`.ferma` + `aria-disabled`) da `st.legal` nel tuo turno; tocco su una carta ferma: la carta si alza e il momento scrive `view.vincolo` o la frase di riserva | Tressette subito; gli altri dove serve |
| B6 | P0 | **Momento unico** con `tocca()` in tutti i giochi; mai «a lui» né «a Anna»; con il capotavola che ridà le carte: «Le carte le dà Anna» quando `avanti` manca da `legal` | T5, T7, T14 |
| B7 | P0 | **TV leggibile**: `html[data-schermo="tv"]` con la radice di §4.3; punteggi in `em` e almeno grandi quanto i nomi; `.tv-fine` con `z-index` ≥ 30 dentro lo schermo; momento in basso al centro; Scopa con 6 o più carte senza sovrapposizioni | T11, 06 §8 |
| B8 | P0 | **Carte**: rapporto dal token (posti `.bt-mazzo`, `.cu-carta-vuota`, `.rm-vuoto`, `.sm-carte`); indice `max(--indice-min, .22 × cw)`; tavolo sul telefono mai sotto 56 px; prese come contatore; stati `.scelta`, `.ferma`, `.ultima`, `.presa`, `.bersaglio` | §8 |
| B9 | P0 | **Sovrapposizioni a 360** (Scopa, Briscola, Rubamazzo, Tressette: contatori dentro i dati del posto, nomi con ellissi); contrasti dei giochi (coppie senza opacità, turno di Scala 40 e Cucù come pillola oro, Tombola segnata in inchiostro su oro) | 05 P0-7, P0-8 |
| B10 | P0 | Sette e mezzo: «Chiudi la partita» con conferma; «gettoni» al posto di «monete» e «puntata» in tutti gli `ui.js` | T15, T22 |
| B11 | P1 | Ultima mossa (`ui.last?`); punti delle coppie scritti una volta; tabelle classiche di fine mano e di fine partita (la Briscola mostra i punti per coppia) | B13, B16 |
| B12 | P1 | «Seme» / «Valore» in Scala 40 e in ogni mano di 7 o più carte (`desco.ordine`); pescare toccando tallone e scarti | B14, B15 |
| B13 | P1 | Ogni gioco sui token, uno per commit: Briscola → Scopa → Scopone → Rubamazzo → Tressette → Sette e mezzo → Cucù → Mercante → Scala 40 → Burraco → Tombola; nessun esadecimale nei `style.css` | 05 P1-4 |
| B14 | P1 | Tablet e computer (largo almeno 700 px): testo base di almeno 17 px, pulsanti larghi al massimo 380 px, carte della mano di almeno 96 px | 03 P1-12 |
| — | P2 | Carte compatibili accese nelle combinazioni, «Aiutami», velocità del computer, trascinare, `.con-tv` (tavolo ridotto quando la TV è in onda), figure del Mercante disegnate | §11 |

**Criteri di accettazione**

| # | Criterio |
|---|---|
| B-1 | A 360×640, alla fine di ognuno degli 11 giochi: i pulsanti del piede (capotavola «Un'altra partita», ospite «Lascia il tavolo») sono interamente nello schermo senza scorrere; la tabella si raggiunge scorrendo il pannello; `scrollWidth === innerWidth`. |
| B-2 | Burraco in 4 a 360×640 e a 390×844, con almeno 6 giochi in tavola e almeno 14 carte in mano: ogni carta della mano ha almeno 28 px visibili in orizzontale e sta nello schermo, o nel cassetto che scorre; nessuna barra orizzontale sulla pagina. |
| B-3 | Tressette nel tuo turno: le carte assenti da `st.legal` hanno `.ferma` e `aria-disabled="true"`. Un tocco su una di esse non manda mosse (lo stato del server resta uguale per 1 s) e il testo del momento cambia. |
| B-4 | Briscola senza `desco.conferma`: un clic su una carta della mano la fa comparire sul tavolo entro 1,5 s. Con `'due'`: il primo clic dà `.scelta`, il secondo gioca. Scopa con una carta che ha 2 o più prese: il clic mostra le scelte e non gioca. |
| B-5 | Nella pagina della partita c'è un solo `.momento`, con `aria-live="polite"`, nella stessa posizione (±4 px) per 10 turni di fila. Il testo corrisponde a `^Tocca a te|^Tocca ad? \p{Lu}` e non contiene mai «a lui» né `/\ba [AEIOU]/`. |
| B-6 | In `.barra-azioni` ci sono al massimo 2 `.btn` visibili più «Altro…», e nessun `button:disabled` visibile. |
| B-7 | TV a 1920×1080, in ogni gioco: punteggi grandi almeno quanto i nomi; `.tv-fine` dentro lo schermo con `z-index` ≥ 30; tutti i testi di almeno 24 px. Scopa con 6-10 carte in tavola: nessuna sovrapposizione tra carte e scritte dei posti. |
| B-8 | Dove l'indice è visibile, misura almeno 12 px sul telefono e almeno 26 px sulla TV (`lib/misure.mjs`). Nessuna carta del tavolo sul telefono è più stretta di 56 px, e le facce del tavolo stanno intere nel riquadro del tavolo (fuori vista non contano; restano fuori le file che scorrono di lato). |
| B-9 | `grep -n "ui.hand" apps/hub/src/tv.js` restituisce 0 righe. Le prove che cercano le carte altrui nelle viste restano verdi. |
| B-10 | Sette e mezzo: «Chiudi la partita» apre una conferma; senza conferma non manda nulla. |
| B-11 | `grep -riE "monet|puntat|soldi|scommess|vincit"` su `games/*/ui.js` restituisce 0 righe di testo visibile. |
| B-12 | `npm test` verde, `e2e:giochi` 11 su 11, `node tools/e2e/hub-partita.mjs` verde (B-1…B-8 a 360×640, 412×915 e 1920×1080). |
| B-13 | (P1) Nessun esadecimale nei `games/*/style.css` dei giochi migrati. |

**Che cosa non fare**

- Non toccare:
  - `main.js`, `menu.js`, `salotto.js`, `tv-salotto.js`, `store.js`;
  - `tokens.css`, `componenti.css`, `base.css`, `games/catalog.js`, `games/*/rules.js`, `services/`, `package.json`.
- Non applicare regole nell'interfaccia: solo `st.legal` e `st.view`. La logica di `unTocco` conta le mosse valide, non le calcola.
- Non cambiare i disegni delle carte. Solo misure, posti e indice.
- Niente trascinamento, annulla, suggerimenti.
- Non mostrare mai una carta di una mano sulla TV.

### 9.4 PL-C · «Regole e tavolo»

**Obiettivo.** Default corretti con la loro fonte, testi delle opzioni chiari e senza denaro, e un tavolo che accoglie chi arriva tardi e che ridà le carte in modo ordinato.

**Decisioni di riferimento**: §3 righe 10, 23, 24, 30-36; §7.

**File di proprietà**

- `games/*/rules.js`, `games/*/bot.js`;
- `test/games/*.test.mjs`;
- `services/table/src/table.js`, `test/table/*.test.mjs`;
- `packages/engine/src/*` (solo se serve un aiuto, con le sue prove in `test/engine`);
- `docs/.../diario-pl-c.md`.

**Passi, in ordine**

| # | Pri. | Che cosa | File |
|---|---|---|---|
| C1 | P0 | Burraco `premi` di base `'semipulito'`, con i commenti aggiornati; la prova di riga 428 aggiornata e 3 prove nuove (semipulito 150 di base, pulito 200, sporco 100) | `games/burraco/rules.js:458`, `test/games/burraco.test.mjs` |
| C2 | P0 | **Chi arriva tardi**: `ciao` accettato in fase `fine` (in `partita` resta rifiutato, con il testo «La partita è già iniziata: entri appena finisce.»); a `ancora` chi è arrivato si siede | `table.js:81`, prove nuove |
| C3 | P0 | Errore sul numero di giocatori: «A {Gioco} si gioca {giocatori}: ora siete {n}.» | `table.js:130` |
| C4 | P0 | **Opzioni**: per gli 11 giochi `label` come domanda, `names` per ogni valore, `help`, `advanced`, `when`, dai testi di 04 §4.4 corretti; «gettoni» nei testi; Scopone «10 a testa, tavola vuota (scopone scientifico)» | `games/*/rules.js` (`options`) |
| C5 | P0 | Messaggi d'errore del motore (`RuleError`) in italiano semplice, senza parole di denaro | `games/*/rules.js` |
| C6 | P1 | **Il capotavola ridà le carte**: in `stateFor` le mosse `avanti` e `chiudi` spariscono da `legal` per chi non è il capotavola, se il capotavola è collegato (altrimenti le ha il primo umano collegato); `mossa` rifiuta allo stesso modo; i computer restano esclusi come oggi | `table.js` (`stateFor`, `mossa`, `SERVICE`) |
| C7 | P1 | **Capotavola che non torna**: dopo 60 s scollegato il ruolo passa al primo umano collegato | `table.js` (`capoOf`, con `now` nelle prove) |
| C8 | P1 | `view.vincolo` in Tressette (rispondere al seme), Scala 40 (apertura da 40) e Burraco (chiusura) | `rules.js` dei tre giochi |
| C9 | P1 | Prove dei livelli: in 200 partite simulate con seme fisso, «bravo» batte «facile» almeno nel 55% (Briscola, Scopa, Burraco) | `test/games/*.test.mjs`, `test/helpers/sim.mjs` (solo uso) |
| C10 | P1 | Commenti superati (02 P2-15, parte delle regole) | `rubamazzo`, `mercante` |
| — | dopo l'unione | Briscola `partita`, Scopa `reBello`/`napola`, Rubamazzo `somma`, Burraco `pozzettoNonPreso`: rules e prove, insieme al riepilogo in `ui.js` | Fase 5 |

**Criteri di accettazione**

| # | Criterio |
|---|---|
| C-1 | `resolveOptions(burraco, {})` restituisce `premi: 'semipulito'`. Le prove del conto dei burrachi coprono pulito, semipulito e sporco. |
| C-2 | Prova del tavolo: un nuovo `ciao` in fase `fine` aggiunge il membro; dopo `ancora` il nuovo membro è in `seats`; in fase `partita` il nuovo `ciao` fallisce con `iniziata`. |
| C-3 | Prova: per ogni opzione degli 11 giochi ci sono `label`, `names` per ogni valore di `values` e `help`, senza le parole «monet», «soldi», «scommess», «vincit», «puntat», «montepremi», «paga». |
| C-4 | (P1) Prova: un ospite che manda `avanti` riceve `capotavola`; nella vista dell'ospite `avanti` non c'è; con il capotavola scollegato lo riceve il primo umano collegato; nessun computer fa `avanti` se un umano può farlo. |
| C-5 | (P1) Prova: con il capotavola scollegato da più di 60 s, `capo` passa al primo umano collegato; se torna prima, resta lui. |
| C-6 | (P1) Prove: `view.vincolo` è una stringa solo per il posto con il vincolo nel suo turno; le viste non contengono le carte altrui (prove esistenti verdi). |
| C-7 | `npm test` verde; `e2e:giochi` 11 su 11 nel worktree. |

**Che cosa non fare**

- Non toccare `games/*/ui.js`, `games/*/style.css`, `apps/`, `games/catalog.js`, `package.json`.
- Non cambiare altri default oltre a quelli del §7.
- Non inventare regole: ogni opzione nuova ha la sua fonte nel commento in testa a `rules.js`.
- Non cambiare la forma di `stateFor`, tranne il filtro delle mosse di servizio.

### 9.5 Mappa dei file

| File o cartella | Proprietario |
|---|---|
| `apps/hub/src/tokens.css`, `componenti.css` | passo 0, poi PL-A |
| `apps/hub/src/base.css`, `menu.css`, `salotto.css`, `trasmissione.css`, `hub.css`, `index.html` | PL-A |
| `apps/hub/src/main.js`, `menu.js`, `salotto.js`, `tv-salotto.js`, `menu-tavolo.js`, `store.js`, `icons.js`, `cast.js`, `net.js` | PL-A (`icons.js` e `main.js` anche nel passo 0) |
| `apps/hub/src/partita.js`, `partita.css`, `tv.js`, `tv.css`, `motion.js`, `frasi.js` | PL-B |
| `apps/hub/src/cards.js`, `cards.css`, `carte-napoletane.js`, `carte-francesi.js` | PL-B |
| `games/catalog.js`, `games/guide.js`, `games/index.js` | PL-A |
| `games/*/ui.js`, `games/*/style.css`, `games/mercante-in-rete/figure.js` | PL-B |
| `games/*/rules.js`, `games/*/bot.js`, `packages/engine/` | PL-C |
| `services/table/src/table.js` | PL-C |
| `test/games/`, `test/table/`, `test/engine/` | PL-C |
| `test/hub/carte.test.mjs`, `frasi.test.mjs`, `partita.test.mjs` | PL-B |
| `test/hub/menu.test.mjs`, `catalogo.test.mjs` | PL-A |
| `tools/e2e/lib/misure.mjs` | passo 0, poi nessuno |
| `tools/e2e/hub-giochi.mjs`, `hub-tavolo.mjs`, `hub-trasmissione.mjs`, `design-check.mjs`, `hub-flussi.mjs` | PL-A |
| `tools/e2e/hub-partita.mjs` | PL-B |
| `package.json` | PL-A |
| `docs/AGENT_HANDOFF.md` | orchestratore, all'unione |

---

## 10. Lista di controllo della revisione finale (Fase 4)

Si fa dopo l'unione dei tre pacchetti, sul ramo unito, prima di qualsiasi push che pubblica.

### 10.1 Controlli automatici (tutti verdi)

1. `npm test`: almeno 421 prove più le nuove, 0 rosse.
2. `npm run e2e:hub`, `npm run e2e:giochi` (11 su 11), `node tools/e2e/hub-partita.mjs`, `node tools/e2e/design-check.mjs` (4 viste × 2 stagioni).
3. `grep` delle parole vietate nei testi visibili (A-9, B-11, C-3).
4. `grep` dei CSS vietati per le TV (A-10) su `apps/hub/src/*.css` e `games/*/style.css`.
5. `grep -n "ui.hand" apps/hub/src/tv.js` = 0.

### 10.2 Percorsi da fare a mano nel browser (L1), su quattro viste

| Percorso | 360×640 | Pixel 7 (412×915) | Computer 1366×768 | TV 1920×1080 |
|---|---|---|---|---|
| Inizio → gioco → Contro il computer → partita → fine → Un'altra partita → Lascia il tavolo (Briscola, Scopone, Cucù, Burraco) | Codice e prima fila dei Classici visibili subito; la mano e i pulsanti della fine dentro lo schermo; un tocco gioca | Uguale; nessun salto della barra delle azioni | Contenuto largo al massimo 1120 px; pulsanti non più larghi di 380 px | — |
| Con la TV: capotavola + 2 ospiti dal QR + pagina TV (Scopa a 4) | Passi del salotto, «Dai il via» spento con il motivo | Ospite: nome, salotto dell'ospite, «Come si gioca» aperto | — | QR e codice grandi; posti vuoti; durante la partita nessuna carta privata; punteggi grandi almeno quanto i nomi; fine sopra a tutto |
| Ognuno dal suo telefono (2 telefoni, Scala 40) | Tavolo piccolo leggibile; «Seme/Valore»; azioni contestuali | Uguale | — | — |
| Chi arriva tardi (Carla durante la Briscola) | Testo onesto, due azioni; si siede alla partita dopo | — | — | Carla compare nei posti alla fine |
| Uscite: «⋯» in salotto, partita e fine; capotavola che lascia; Interrompi | Conferme con il testo del §5.3 | Il ruolo passa entro 2 s | — | La TV torna in attesa |
| Regole da scheda, salotto, partita, fine | Foglio leggibile che scorre; varianti in uso | — | Pagina a due colonne | — |
| Orologio al 04/12 e al 15/06 | Classici primo; a dicembre solo quadretti, nastrino e tovaglia rossa sui giochi di Natale | — | Uguale | Tovaglia rossa solo sui giochi di Natale |
| Carte: tavolo fitto della Scopa (telefono e TV), mano del Burraco a 14 carte o più | Indice di almeno 12 px dove compare; striscia di 28 px | — | — | Indice di almeno 26 px; dorsi piccoli senza sfarfallio |

### 10.3 Che cosa guardare su ogni schermata

- Nessuna barra orizzontale.
- Niente testo sopra altro testo.
- Bersagli di almeno 44 px.
- Il focus si vede su crema, su panno e sulla tovaglia rossa.
- Un solo colore d'azione per superficie (vermiglio sulla carta, oro sul tavolo).
- Il momento sempre nello stesso posto.
- Nessuna parola di denaro.

### 10.4 Ciò che non si può verificare qui

Va scritto così nel diario dell'unione:

- L2: telefoni e TV dell'utente, Chromecast vero, lettura da 3 m, telecomando;
- iPhone: DA VERIFICARE SU IPHONE (duplicazione, `100dvh`, area sicura, caratteri variabili);
- prova del tocco singolo con giocatori anziani.

---

## 11. Che cosa resta fuori e perché; decisioni dell'utente

### 11.1 Fuori, per ora

| Che cosa | Perché | Quando |
|---|---|---|
| Opzioni Briscola `partita`, Scopa re bello e napola, Rubamazzo somma, pozzetto FIBur | Toccano sia le regole sia l'interfaccia dello stesso gioco | Fase 5, subito dopo l'unione |
| Tutorial guidati (Burraco, Scala 40, Tressette, Mercante) | Costano molto; prima vengono regole, momento e carte ferme | P2 |
| «Aiutami» e carte compatibili accese nelle combinazioni | M9 3/6 e M10 2/6; servono aiuti calcolati solo dalla vista del giocatore | P2 |
| Velocità del computer regolabile | Il ritmo di 1,1 s è già nella fascia buona (M11) | P2 |
| Annulla, trascinare, preset in una riga | 1/6, 1/6, 2/6 | non previsti |
| Spettatori sulla TV, «Guarda il tavolo» | T9 2/4; non serve per giocare | P2 |
| Filtro «Quanti siete?» | 11 giochi: bastano gli scaffali | P2 |
| Francesi a 1:1,4, dorso della marca, mazzi regionali in più, figure più ricche | Nessun problema misurato da risolvere; costano disegno | P2 |
| Alto contrasto, tovaglia di legno, figure disegnate del Mercante | Rifiniture | P2 |
| Mercante «poche a testa», Briscola a 6, e le altre P2 di 02 | Fonti deboli o richiesta rara | P2 |
| Indirizzo web corto da scrivere sulla TV | T3 2/2, ma serve un dominio: non è una scelta di progetto | quando l'utente lo decide |

### 11.2 Decisioni che spettano all'utente

> **Decise dall'utente il 04/12/2026** (pagina visiva «Decisioni per Desco», `docs/DECISIONI.md` G7): Scopone 10 a
> testa di base; Briscola al meglio di 3 di base (Fase 5); rami separati con pubblicazione all'unione. Le tre proposte
> qui sotto sono quindi approvate.

Tre in tutto.

1. **Scopone: quante carte di base?** La mia proposta tiene **10 a testa con la tavola vuota (scopone scientifico)**, come le app, e scrive il nome per intero. L'alternativa è 9 a testa e 4 in tavola, come i regolamenti scritti. Resta comunque disponibile come scelta.
2. **Briscola: quanto dura di base, quando arriva l'opzione?** La regola del brief («la variante più diffusa») porta ad **al meglio di 3** (circa 30 minuti), come 4 fonti su 4. Oggi è una smazzata (10 minuti), come cardgames.io. Propongo «al meglio di 3», con «una smazzata» come prima scelta alternativa. Serve un sì o un no.
3. **Come lavorano i tre pacchetti.** Tre rami separati, niente push sul ramo che pubblica fino all'unione, diari separati e `AGENT_HANDOFF.md` aggiornato solo all'unione. È una deroga alla regola «a ogni passo, push e handoff» di CLAUDE.md, ed è necessaria perché tre agenti lavorano in parallelo. Va confermata.
