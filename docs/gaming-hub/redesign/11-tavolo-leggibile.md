# 11 · Tavolo leggibile: zone fisse, un solo posto, carte in caselle

Richiesta dell'utente del 04/12/2026 (G12 in `docs/DECISIONI.md`):

> «In parallelo devi migliorare la visione degli elementi di gioco come carte e tavolo che attualmente mi sembrano
> molto casuali e in ordine sparso e poco comprensibili a primo impatto. Studia e implementa le best practices dei
> competitors.»

Questo documento è lo **studio** e la **specifica**. Il disegno statico che la accompagna è `prototipo.html` (Scopa a 4
e Burraco, telefono e TV, accanto alle schermate di oggi): è un **disegno**, non il gioco vero. Lo genera
`11-tavolo/prototipo.mjs` con le carte vere (`cards.js`, `tokens.css`, `cards.css`); `11-tavolo/scatta.mjs` ne fa le
schermate (`prototipo-pagina.png`, `prototipo-zone.png` con le zone colorate, `prototipo-tel-*.png`,
`prototipo-tv-*.png` a grandezza vera) e controlla sovrapposizioni, tagli, area sicura e misure minime. Il lavoro sul codice si
fa dopo, gioco per gioco (§9). Si appoggia su 09 (pelle «Sul tavolo»: colori, caratteri, tetti di parole) e su 10
(gesti sulle carte: i punti d'arrivo `data-drop`). Cambia due cose di 09, scritte in §4.9.

Segni usati: **[verificato]** = visto da noi nel browser (schermata in `shots/`); **[da fonte]** = immagine o testo
pubblicato dall'editore (scheda dello store, cartella stampa, guida), non provato da noi; **[dedotto]** = nostra
conclusione da più fonti. Le immagini dei concorrenti stanno fuori dal repository, che è pubblico (indice
con gli indirizzi in `11-tavolo/fonti-concorrenti.md`).

**Dove stanno i file (04/12/2026, passaggio di consegne).** Nel repository, in `11-tavolo/`: `prototipo.html` (il
disegno, autonomo), `prototipo.mjs` e `prototipo.css` che lo generano, `scatta.mjs` e `prova360.mjs` (schermate e
controlli), due schermate del telefono (`prototipo-tel-1.png`, `prototipo-tel-2.png`) e `fonti-concorrenti.md` (indice
con gli indirizzi). Gli script sono stati scritti nella cartella temporanea della sessione: i percorsi al loro interno
(`/home/user/simulatorhub/node_modules`, la cartella `repo/` con una copia di `cards.js`, `tokens.css` e `cards.css`) vanno
adattati prima di rilanciarli. Le schermate dei concorrenti (`shots/…` citate sotto) e quelle di oggi (`oggi/`, `fogli/`,
`misure.txt`) **non sono conservate**: si rifanno dagli indirizzi dell'indice e con `tools/e2e/`.

---

## 1. In breve

Oggi ogni gioco disegna il tavolo a modo suo: i posti cambiano forma da un gioco all'altro, il mazzo galleggia in
punti diversi, la stessa icona vuol dire «prese», «carte in mano» e «mazzo», l'ultima carta giocata finisce sotto le
file. Sui telefoni piccoli le carte in tavola scendevano a 34 px; con il minimo di 56 px (B-8) ora coprono i posti, e
sei tavoli escono dallo schermo. I concorrenti che si leggono al primo sguardo fanno sempre le stesse cinque cose: **un tappeto con il bordo**, **i posti ad anello con
me in basso**, **un solo disegno del posto**, **il mazzo sempre nello stesso angolo**, **le carte in caselle che non si
spostano**. La proposta è un **tavolo comune** (`apps/hub/src/tavolo.js` + `tavolo.css`) che ogni gioco riempie: il
gioco dice che cosa c'è, il tavolo decide dove sta.

### 1.1 Principi (con le prove)

| # | Principio | Chi lo fa (§2) |
|---|---|---|
| P1 | **Un tappeto con il bordo**: il gioco sta su una superficie delimitata, non sul fondo della pagina | cardgames.io Hearts [verificato]; WhatWapp Burraco [da fonte]; Clubhouse Games [da fonte] |
| P2 | **Posti ad anello, io sempre in basso**, gli altri nell'ordine di gioco | cardgames.io Spades [verificato]; WhatWapp Scopone e Briscola [da fonte]; Spaghetti Scopa a 4 [da fonte]; Trickster [verificato] |
| P3 | **Un solo disegno del posto** in tutti i giochi: pedina, nome, carte in mano, pila o punti | World of Card Games [verificato]; CardzMania [verificato]; WhatWapp [da fonte] |
| P4 | **Il turno si vede sul posto** (anello e targhetta), non solo nella scritta; non solo con il colore | CardzMania, anello sull'avatar [verificato]; Trickster, acceso solo chi gioca [verificato]; WCAG 1.4.1 e 1.4.11 [da fonte] |
| P5 | **Mazzo, scarti e briscola hanno una casa fissa**, la stessa in tutti i giochi | Dal Negro [da fonte]; Spaghetti Scopa al telefono [verificato]; cardgames.io Gin Rummy [verificato]; WOCG [verificato] |
| P6 | **Le carte in tavola stanno in caselle che non si spostano**; la casella vuota si vede | Clubhouse Hanafuda [da fonte]; Spaghetti Scopa [verificato]; WhatWapp Scopone [da fonte]; Solitaired, sagome [verificato] |
| P7 | **Le carte della presa davanti a chi le ha giocate** | WhatWapp Briscola [da fonte]; Trickster [verificato]; cardgames.io Spades [verificato] |
| P8 | **Prese e conti accanto a chi li possiede**, con un disegno diverso dal mazzo; una volta sola per coppia | Dal Negro [da fonte]; cardgames.io «1/4» accanto al posto [verificato]; Spaghetti, scope di traverso [verificato] |
| P9 | **Combinazioni a ventaglio** (si leggono gli indici), per coppia (Burraco) o per giocatore (Scala 40), con la casella «+» | WOCG, ventagli che vanno a capo in un'area delimitata [verificato]; WhatWapp Burraco [da fonte] e Spaghetti Burraco web [verificato] le mettono in colonna; CardzMania [verificato]; Spaghetti Scala 40 [da fonte] |
| P10 | **Misure minime**: le carte vanno a capo o scorrono, non rimpiccioliscono; mai il tavolo del computer rimpicciolito sul telefono | PlayingCards.io, da evitare [verificato]; Spaghetti Scopa, carte grandi al telefono [verificato]; WCAG 2.5.8, Apple 44 pt, Material 48 dp [da fonte] |
| P11 | **Sulla TV tutto dentro l'area sicura**, pochi pannelli | Android TV, layout [verificato] |
| P12 | **Zone riconoscibili senza parole**: sagome e icone, non titoli; una sola riga di stato | BGA scrive i titoli delle zone [verificato] ma supera il nostro tetto di parole; Solitaired, sagome [verificato]; Clubhouse, segni sul panno [da fonte]; Spaghetti, riga di stato tagliata [verificato, da evitare]; 09 §2 |

---

## 2. Che cosa fanno i concorrenti

Dieci concorrenti di carte più Clubhouse Games per la TV, scelti per coprire le tre famiglie di Tavolata e il modo
«TV + telefoni». Per ognuno: posti, centro,
mazzo e scarti, turno e ultima mossa, zone, misure, perché si legge.

### 2.1 Italiani

**WhatWapp (Scopa, Scopone, Briscola, Burraco)** · [da fonte] schede dello store, `shots/whatwapp/`.
- *Posti*: quattro posti uguali ai lati del tappeto: avatar tondo + targhetta con il nome + dorsi della mano.
  Briscola e Scopone: il compagno di fronte, gli avversari a sinistra e a destra.
- *Centro*: Scopone, le carte in tavola in **una riga** al centro; Briscola, le carte giocate **a croce, ognuna
  davanti a chi l'ha giocata**.
- *Mazzo*: Briscola, mazzo e briscola in alto a destra con il numero («24»); Scopone, il mazzo «16» sotto la riga.
- *Zone*: Burraco su un **tappeto più chiaro con il bordo arrotondato**; metà alta le combinazioni degli avversari,
  metà bassa le nostre; fascia centrale con mazzo e scarti.
- *Combinazioni*: colonne di carte sovrapposte in verticale, si vedono solo gli indici.
- *Perché si legge*: ogni cosa ha la sua metà o il suo lato; nessun elemento galleggia.

**Spaghetti Interactive (Scopa+, Burraco+, Scala 40+)** · telefono e web [verificato] `shots/spaghetti-piu/24`, `25`,
`14`, `17`; tablet e Scopa a 4 [da fonte] dallo store.
- *Posti*: Scopa a 4, posti ai bordi con il nome in verticale.
- *Centro*: Scopa al telefono, le carte in tavola in **una riga centrata**, larghe circa 65 px CSS su un telefono da
  412 px (stima dalla schermata); la mano circa 80 px.
- *Mazzo*: Scopa al telefono, mazzo **sul bordo sinistro** con il numero (30, poi 12); prese sul bordo destro, vicino a
  chi le possiede; **le scope sono carte di traverso sul mazzetto**. Scala 40 tablet, mazzo «33» e scarti in una
  colonna a destra. Burraco web, colonna centrale più scura con mazzo «39» e scarti a ventaglio.
- *Combinazioni*: Burraco, le mie a sinistra e quelle dell'avversario a destra; sotto ogni metà «TU 80», «AVV 470 –
  POZZETTO PRESO». Scala 40, combinazioni in griglia in alto.
- *Turno*: «TOCCA A TE» sopra la mano.
- *Da evitare*: la riga di stato fissa («PRINCIPIANTI · SCOPA CLASSICA · VITTORIA: VELOCE · ROUND») tagliata sul
  telefono [verificato].

**Dal Negro (Scopa)** · [da fonte] scheda dello store, `shots/dal-negro/`.
- *Mazzo*: «18» sul bordo sinistro.
- *Prese*: contatori sul bordo destro, l'avversario in alto, io in basso.
- *Ultima mossa*: la carta giocata grande e inclinata al centro.
- *Perché si legge*: mazzo a sinistra, prese a destra, sempre.

### 2.2 Internazionali

**cardgames.io (Spades, Hearts, Gin Rummy)** · [verificato] `shots/cardgames-io/`.
- *Posti*: Bill in alto, Mike a sinistra, Lisa a destra, «You» in basso. Avatar + nome, cappello «DEALER» sul
  mazziere. Anche sul telefono i posti restano a metà dei lati.
- *Prese*: mucchietto delle prese e numero «1/4» accanto al posto.
- *Centro*: presa a croce, ogni carta davanti a chi l'ha giocata.
- *Mazzo*: Gin Rummy, mazzo e scarti affiancati al centro, sempre lì.
- *Zone*: Hearts, **tappeto verde arrotondato con un bordo chiaro dentro la pagina**; le zone non si sovrappongono mai.

**Trickster Cards (Hearts)** · [verificato] `shots/trickster/`.
- *Posti*: «Nome • punti», etichetta «DEALER».
- *Turno*: **acceso solo il nome di chi gioca**; nella mano si accendono solo le carte giocabili.
- *Centro*: presa al centro, ogni carta spostata verso chi l'ha giocata.

**CardzMania (Canasta)** · [verificato] `shots/cardzmania/`.
- *Posti*: avatar con **anello rosso del turno**, badge «D» del mazziere, targhetta nome + punti.
- *Ultima mossa*: **mini-carta dell'ultimo scarto accanto al nome** di chi l'ha fatto.
- *Combinazioni*: un pannello per giocatore, con la soglia scritta («Minimum 50»).
- *Mazzo*: in basso a destra, sopra la mano, con il numero.

**World of Card Games (Rummy)** · [verificato] `shots/worldofcardgames/`.
- *Posti*: **lo stesso widget per tutti e quattro**: avatar, targhetta, punti.
- *Mazzo*: mazzo «10» e scarti «13» sotto il centro.
- *Combinazioni*: un'area comune.

**Solitaired** · [verificato] `shots/solitaired/`.
- *Zone*: **i posti vuoti sono sagome tratteggiate**: si capisce dove va una carta prima di averla.

**Board Game Arena (Scopa)** · [verificato] `shots/board-game-arena/`.
- *Zone*: **titoli scritti** sulle zone («Carte sul tavolo», «Carta giocata», «Mazzo», «La mia mano»). Si capisce
  subito, ma con troppe parole per il nostro tetto (09 §2): noi usiamo sagome e icone.

**PlayingCards.io** · [verificato] `shots/playingcards-io/`. **Esempio da evitare**: sul telefono mostra il tavolo del
computer rimpicciolito e una mano minuscola.

### 2.3 TV + telefono

- **Nintendo Clubhouse Games: 51 Worldwide Classics** · [da fonte] immagini della cartella stampa, `shots/nintendo-clubhouse/`.
  - *Zone disegnate sul panno*: Sevens ha una corsia per seme; President ha linee stampate.
  - *Hanafuda*: le carte del campo stanno **in due file su un tappetino** e le prese di ogni giocatore sono ordinate
    su un tappetino accanto a lui; il mazzo è una pila accanto al campo.
  - È il riferimento più vicino a una TV che fa da tavolo. Non ha telefoni come mano: si gioca con i controller.
- **Play Table** · [da fonte] solo la descrizione dai risultati di ricerca: la TV fa da tavolo, il telefono da mano e
  si entra con un QR. Non abbiamo trovato una schermata leggibile di un tavolo di carte su TV con le mani sui telefoni.
- **AirConsole, Jackbox** (studiati in 01b): sulla TV niente informazioni private; il telefono porta poco testo e
  pulsanti grandi. Non sono giochi di carte.

### 2.4 Guide

- **Android TV, layout** [verificato, letto il 04/12/2026]: lasciare un **margine del 5%**, cioè 48 dp ai lati e 27 dp
  sopra e sotto, con una griglia di 12 colonne ed evitando troppi pannelli. Su 1920×1080 fa circa **96 px ai lati e
  54 px sopra e sotto**.
- **WCAG 2.2** [da fonte]: 2.5.7 (ogni trascinamento ha un'alternativa con un tocco, già in 10), 2.5.8 (bersagli di
  almeno 24 px), 1.4.11 (bordi e segni che portano informazione con contrasto ≥ 3:1), 1.4.1 (non solo il colore:
  la coppia si distingue già con tondo e quadrato).
- **Apple HIG** (44 pt) e **Material** (48 dp) per i bersagli toccabili [da fonte].

---

## 3. Tavolata oggi, gioco per gioco

Schermate del 04/12/2026 sul codice di `redesign/base` **5ad9f69** (21:14, dopo B-8 di PL-B), fatte su una copia
del repository con `tools/e2e/hub-partita.mjs` modificato:
- quattro schermi (390×844, 360×640, 1366×768, 1920×1080), tovaglia delle feste;
- schermate in `scratchpad/tavolo/oggi/`, fogli 390 + 360 affiancati in `scratchpad/tavolo/fogli/`;
- misure in `misure.txt`, controllo V in `vista.log`: **174 verdi, 6 rossi**.

Il primo giro, sul codice c243787 delle 20:11, è in `oggi-prima/` (175 verdi, 5 rossi). Tra i due giri B-8 ha messo
il minimo di 56 px alle carte in tavola di Scopa e Scopone (prima scendevano a 34-47 px a 360) e al centro del
Burraco al telefono. Le carte non rimpiccioliscono più, ma senza zone fisse **ora coprono i posti**: è la prova che
la misura minima da sola non basta.

**Cinque problemi che tornano in tutti i giochi**

1. **Il posto è disegnato in sei modi.** Scopa a 4: Carla è una riga (avatar · pallino · nome · dorso), Dario e Bruno
   sono pile verticali con quadrato, dorso e pillola. Cucù: carta sopra l'avatar, in pannelli. Sette e mezzo: pannelli.
   Burraco: fasce di coppia. Scala 40: una barra larga quanto lo schermo. Tressette: una riga con un ventaglio di dorsi.
2. **Nessuna casa fissa per mazzo, scarti e ultima carta.**
   - Il mazzo è una pillola che galleggia: Tressette «6» a destra, Briscola «20» sotto il mazzo (a 360 lo taglia il
     nastro), Scopa «12» sotto le file.
   - L'ultima carta giocata sta fuori dalla griglia: sotto le file in Scopa a 4 sul telefono e in Rubamazzo.
   - Briscola TV: il mazzo a metà sinistra e uno spazio vuoto per le giocate.
3. **Conti ambigui.**
   - La stessa icona «carte» dice le mie prese (barra in alto, «9»), le prese degli altri («4») e il mazzo («12»).
   - Le prese della coppia sono ripetute su tutti e due i posti della coppia.
   - Il segno della coppia cambia forma e colore da un gioco all'altro (pallino arancio, quadrato azzurro).
4. **Misure che cambiano a caso** (`misure.txt`).
   - Carte in tavola a 360×640:
     - prima di B-8: Scopa a 4 **34 px**, Scopone 36, Scopa 47;
     - dopo B-8: 56 px, ma in Scopa a 4 coprono Carla (pedina×carta 1897 px², nome×carta 933 px²) e l'ultima carta
       finisce sotto il cassetto. In Scopone la pedina è coperta per 123 px².
   - Combinazioni del Burraco: 40-44 px su tutti gli schermi, anche sulla TV (80-91 px su 1920).
   - Carte in tavola sulla TV: da 80 px (Burraco) a 193 px (Cucù).
   - **Sei tavoli escono dallo schermo a 360×640**: Briscola 325 px su 303, Tressette 356 su 247, Sette e mezzo 235
     su 175, Mercante 253 su 209, Burraco 346 su 181, e dopo B-8 anche Scopa a 4, 353 su 303.
5. **Parole e vuoti al posto delle zone.**
   - Burraco: «Tallone 36», «Pozzetti 2», i chip tratteggiati «pozzetto da prendere», «burraco da fare», «Dario ha
     scartato.». Al telefono restano i pulsanti «Pesca» e «Prendi gli scarti», che 10 toglie.
   - Mercante TV: la frase lunga «In vendita tra giocatori: …». Cucù TV: tre righe di spiegazione.
   - Scala 40 TV: «Nessun gioco» in un campo enorme. Burraco TV: fasce di coppia vuote.

**Gioco per gioco**

| Gioco | Che cosa non si capisce al primo sguardo (oggi) | Schermate |
|---|---|---|
| Scopa (2) | Al telefono va bene a 390 (carte 96 px); a 360 le carte sono 56 px (prima di B-8 erano 47). Le mie prese stanno in alto a destra, lontano dalla mano. | `partita-v-scopa-*` |
| Scopa a 4 | Tre disegni di posto diversi. Prese della coppia ripetute («4» su Dario e su Bruno). L'ultima carta (2 di denari) sotto la griglia, il mazzo «12» sotto ancora. A 360: prima di B-8 carte da 34 px; ora 56 px, ma coprono Carla, l'ultima carta è tagliata dal cassetto e il tavolo esce dallo schermo (353 px su 303). Sul computer (1366) i posti laterali finiscono sui bordi dello schermo. | `partita-v-scopa-4-*` |
| Scopone | Come Scopa a 4; a 360 carte in tavola 56 px (36 prima di B-8), la pedina in alto toccata dalle carte (123 px²). | `partita-v-scopone-*` |
| Rubamazzo | A 360 le carte in tavola coprono pedina, nome e conti di Bruno (pedina×carta 1648 px², nome×carta 741 px², conta×carta 1600 e 1792 px²). L'ultima carta copre il mio mazzetto. | `partita-v-rubamazzo-t360-feste.png` |
| Briscola | Mazzo e briscola in un punto, il numero del mazzo sotto, tagliato dal nastro a 360. Sulla TV le giocate in un'area vuota lontana dai posti. Tavolo 325 px su 303 a 360. | `partita-v-briscola-*` |
| Tressette | La carta giocata grande e ruotata a caso al centro, non davanti a chi l'ha giocata. Le mini-carte dell'ultima presa e il re estratto accanto a Bruno. Mazzo «6» a destra. Carte da 40 a 64 px nello stesso tavolo. Tavolo 356 px su 247 a 360. | `partita-v-tressette-*` |
| Burraco | Fasce di coppia con molte parole. Mazzo, pozzetti e scarti in una fila a metà (56 px dopo B-8). Al telefono le combinazioni degli avversari sono piccole (40 px) o fuori schermo a 360 (346 px su 181), con un vuoto sopra «Tocca a te». Sulla TV le fasce restano vuote. | `partita-v-burraco-*` |
| Scala 40 | Una barra per giocatore larga quanto lo schermo; sulla TV un campo enorme con «Nessun gioco». | `partita-v-scala-40-*` |
| Sette e mezzo | Pannelli per giocatore; tavolo 235 px su 175 a 360. | `partita-v-sette-e-mezzo-*` |
| Cucù | Carta sopra l'avatar in un pannello; sulla TV tre righe di spiegazione. | `partita-v-cucu-*` |
| Mercante in rete | Frase lunga «In vendita tra giocatori: …» ancora sulla TV (al telefono PL-B l'ha già cambiata in un gettone); tavolo 253 px su 209 a 360. Le carte dei giocatori sono pubbliche per tradizione, quindi mostrarle sulla TV va bene; segreti restano solo i premi coperti e l'ordine del mazzo. | `partita-v-mercante-in-rete-*` |
| Tombola | **Già ordinata** sulla TV: disco del numero, tabellone, premi. Resta così; prende solo il tappeto e la riga di stato. | `partita-v-tombola-*` |

---

## 4. Le zone fisse

Il tavolo ha sempre le stesse zone, nello stesso posto, in tutti i giochi. Un gioco può lasciarne vuota qualcuna, ma
non può spostarla.

```
TELEFONO (verticale)                        TV e COMPUTER (orizzontale)
┌──────────────────────────────┐            ┌─────────────────────────────────────────────┐
│ barra: ⋯  gioco   punteggio  │            │ barra: logo   gioco   codice   punteggio    │
│╭────────────────────────────╮│            │╭───────────────────────────────────────────╮│
││ [sx]     [alto]      [dx]  ││ ← anello   ││                  [alto]                   ││
││                            ││            ││  [sx]        CENTRO (caselle)       [dx]  ││
││       CENTRO (caselle)     ││            ││                                           ││
││                            ││            ││  [dock]           [io]                    ││
││ [dock]              [io]   ││            │╰───────────────────────────────────────────╯│
│╰────────────────────────────╯│            │            riga di stato (turno)            │
│   nastro «Tocca a te»        │            └─────────────────────────────────────────────┘
│   MANO (cassetto)            │
└──────────────────────────────┘
```

### 4.1 Tappeto con il bordo

- Un rettangolo arrotondato di panno più chiaro sopra il fondo della pagina:
  - fondo `radial-gradient(… panno alto → panno)`;
  - bordo interno di 2 px avorio al 16%;
  - ombra interna `inset 0 2px 12px rgba(0,0,0,.25)`;
  - raggio 24 px al telefono e 40 px sulla TV.
- Tutto il gioco sta dentro il tappeto, tranne la barra, la riga di stato e la mano.
- Evidenza: cardgames.io Hearts [verificato], WhatWapp Burraco [da fonte], Clubhouse [da fonte].
- Il tappeto è la radice `data-drop="tavolo"` (10 §3): lasciare una carta «sul tavolo» vuol dire lasciarla sul
  tappeto.

### 4.2 Anello dei posti

- **Io sempre in basso.** Sul telefono «io» è chi guarda e sto **in basso a destra**: a sinistra c'è il dock, e le
  mie prese stanno in basso a destra come in Dal Negro [da fonte]. Sulla TV in basso al centro c'è il posto 0, cioè chi
  ha aperto il tavolo, e non cambia mai durante la partita. Al telefono il posto in basso al centro non basta: il dock
  del Burraco, con mazzo e scarti da 56 px (§4.5), è largo circa 140 px e toccherebbe il mio posto (visto sul disegno).
- **Gli altri nell'ordine di gioco**, come seduti attorno a un tavolo vero:
  - **antiorario** nei giochi italiani a 40 carte: il prossimo di turno sta alla mia **destra**, come fa già oggi
    `PLACES` (basso, destra, alto, sinistra). Fonte: `docs/gaming-hub/ricerca/carte-italiane.md` §13;
  - **orario** in Burraco e Scala 40: il prossimo sta alla mia **sinistra**.
  - Il tavolo comune riceve `senso: 'antiorario' | 'orario'` dal gioco.
- **Stesse posizioni per 2, 3, 4 giocatori**, con i nomi delle posizioni già nel codice:

| Giocatori | Telefono (verticale) | TV e computer (orizzontale) |
|---|---|---|
| 2 | alto | alto |
| 3 | angolo alto sinistro, angolo alto destro | sinistra, destra (a metà dei lati) |
| 4 | angolo alto sinistro, alto, angolo alto destro | sinistra, alto, destra |
| 5-8 | arco in alto, i miei vicini agli estremi | ellisse attorno al centro, posizioni fisse per n (tabella in `tavolo.js`) |
| 9-20 (giochi delle feste) | striscia in alto; i due vicini fermi agli estremi, la parte di mezzo scorre di lato | ellisse con posti compatti (pedina 56, nome sotto) |

- **Al telefono i posti di sinistra e di destra salgono negli angoli alti** invece di stare a metà dei lati.
  - Restano a sinistra e a destra, quindi il senso del tavolo non cambia.
  - Il centro guadagna tutta la larghezza: oggi i posti laterali gli tolgono circa 130 px. È per questo che a 360 le
    carte scendevano a 34 px e, con il minimo di 56 (B-8), ora coprono i posti.
  - cardgames.io tiene i posti a metà dei lati anche sul telefono [verificato], ma non ha una mano a cassetto e usa
    tutta l'altezza dello schermo; con la nostra mano grande in basso non c'è posto [dedotto].
- **La mia posizione nella striscia dei giochi delle feste**, sul telefono:
  - il vicino di sinistra all'estremo sinistro, quello di destra all'estremo destro: sono sempre visibili. Nel Cucù
    il vicino è il punto d'arrivo dello scambio, quindi deve vedersi;
  - nel mezzo gli altri, in ordine.

### 4.3 Il posto (un solo disegno per tutti i giochi)

```
 posto in alto / in basso (orizzontale)      posto ai lati sulla TV (verticale)
 ┌──────────────────────────────┐            ┌──────────┐
 │ (P) ● Nome         [ultima]  │            │   (P)    │
 │     ▮▮▮ 3   ▣ 9  ⌂ 2         │            │ ● Nome   │
 └──────────────────────────────┘            │ ▮▮▮ 3    │
                                             │ ▣ 9  ⌂ 2 │
                                             │ [ultima] │
                                             └──────────┘
```

Gli elementi sono sempre questi, in quest'ordine:

1. **Pedina** (avatar con l'iniziale, colore g1-g8, come oggi):
   - 40 px al telefono (36 a 360), 56 sul computer, 72 sulla TV;
   - mazziere: piccolo segno del mazzo in basso a destra della pedina (cardgames.io «DEALER», CardzMania «D»).
2. **Targhetta**: segno della coppia (● coppia A, ■ coppia B, come oggi) e nome (massimo 10 caratteri, poi «…»).
3. **Riga dei conti**, al massimo **tre**, tutti icona + numero (09 §2.3):
   - **mano**: dorsi piccoli a ventaglio (14×24 px al telefono) + numero delle carte in mano;
   - **pila** del posto: le prese (Scopa, Briscola, Tressette), il mazzetto (Rubamazzo, con la carta in cima
     scoperta) o i gettoni e le vite dei giochi delle feste;
   - **segni**: scope (icona della scopa + numero), punti (stella).
4. **Ultima mossa**, una sola sul tavolo, sparisce alla mossa dopo (CardzMania [verificato]):
   - se la carta è ancora in vista (posata in tavola, in cima agli scarti) **non si ripete**: la carta ha l'anello oro e,
     nell'angolo in basso a destra, la pedina piccola (22 px, 40 sulla TV) di chi l'ha posata. Così niente «Dario ha
     scartato»;
   - se la carta non si vede più (ha preso, Scopa e Rubamazzo), il posto mostra per un turno la sua faccia piccola
     (≥ 40 px) con «+N» carte prese. Questa copia non porta `data-card` (vedi §9.3).
5. **Turno** (posto con la classe `.turno`), tre segni insieme, così non conta solo il colore (WCAG 1.4.1):
   - anello oro di 4 px attorno alla pedina, fuori dall'anello avorio (sulla pedina oro di g1 l'avorio separa i due ori);
   - targhetta piena oro con il testo scuro;
   - il posto si alza di 4 px.
   - Trickster [verificato]: solo il posto di chi gioca è acceso. CardzMania [verificato]: anello sull'avatar.

**Pila della coppia, una volta sola.** Le prese della coppia stanno su **un** posto della coppia:
- la mia coppia sul mio posto;
- l'altra coppia sul posto alla mia destra (il prossimo di turno nei giochi antiorari);
- sulla TV: coppia A sul posto 0, coppia B sul posto 1.

L'altro posto della coppia mostra solo il segno ● o ■. Così il numero non si ripete e resta fermo per tutta la partita.

**Posti in alto al telefono.** A 390 px il posto è in una riga (pedina, poi targhetta e conti uno sopra l'altro: circa
112 × 44 px). Sotto 380 px di larghezza i conti scendono sotto pedina e targhetta (due righe, circa 102 × 58 px):
provato sul disegno a 360×640, tre posti in alto senza sovrapposizioni.

**Prese e mazzo non si somigliano più.**
- Il mazzo è un dorso intero con il numero in un tondo scuro **al centro del dorso**, nel dock (al centro, non
  nell'angolo: nell'angolo copriva l'indice della carta accanto negli scarti).
- Le prese sono un mucchietto di dorsi di traverso con il numero, sul posto. Le scope sono carte di traverso
  sul mucchietto (Spaghetti [verificato]), con il numero se sono più di tre.
- Le carte in mano sono dorsi piccoli a ventaglio.

### 4.4 Centro: caselle fisse

- **Giochi a prese di tavola** (Scopa, Scopone, Rubamazzo): le carte in tavola stanno in una **griglia di caselle**.
  - Una carta **non si sposta** finché resta in tavola.
  - Quando una carta viene presa, la sua casella resta vuota (sagoma tratteggiata, Solitaired [verificato]); la carta
    nuova va nella prima casella vuota.
  - Le colonne sono fisse per schermo (§5); le righe crescono.
  - Evidenza: Clubhouse Hanafuda [da fonte], Spaghetti Scopa [verificato], WhatWapp Scopone [da fonte]. Che le
    caselle restino ferme è una nostra scelta [dedotto]: da un'immagine ferma non si vede.
- **Giochi di presa** (Briscola, Tressette): quattro caselle **a croce**, ognuna **davanti a chi gioca**. La carta
  vola dal posto alla sua casella (motion.js M1), resta lì fino alla fine della presa, poi tutte volano alla pila di
  chi prende (M2, `.prende`). Evidenza: WhatWapp Briscola [da fonte], Trickster [verificato], cardgames.io
  [verificato]. Al telefono la croce resta una croce anche se i posti laterali stanno negli angoli alti.
- **Ultima presa** (Tressette, Briscola): non sta sul tappeto. Toccando la pila di chi ha preso si apre il foglio con
  l'ultima presa (`dettagli()`).
- **Giochi delle feste**:
  - Sette e mezzo: il centro è il piatto dei gettoni e il mazzo del banco;
  - Cucù: il centro è vuoto, con il mazzo del mazziere nel dock;
  - Mercante: il centro è il banco con i premi coperti.

### 4.5 Dock: mazzo, scarti, briscola

- **Sempre nell'angolo in basso a sinistra del tappeto, sulla mia riga.**
  - Mazzo a sinistra come Dal Negro [da fonte] e Spaghetti Scopa [verificato]; vicino a chi pesca, come CardzMania
    [verificato].
  - Le mie prese stanno a destra, sul mio posto, come Dal Negro.
- **Grande quanto serve** (B-8 di `hub-partita`: al telefono una `.carta` del tavolo è ≥ 56 px, tranne `.mini` e le
  facce piccole):
  - dove si pesca o si scarta con il dito (Burraco, Scala 40, Sette e mezzo, Cucù del mazziere), mazzo e scarti sono
    **carte del tavolo da 56 px**: sono sorgenti e punti d'arrivo (10 §4). PL-B le ha già riportate a 56 nel Burraco
    il 04/12;
  - dove si guarda soltanto (Scopa, Scopone, Briscola, Tressette, Rubamazzo), il mazzo è un dorso da 40 px con il
    numero. Per B-8 serve una classe da aggiungere all'elenco delle facce piccole (per esempio `.t-mazzo-fermo`):
    `.mini` non va bene, perché in cards.css porta la carta a 22 px.
- Contenuto, sempre in quest'ordine da sinistra:
  1. **mazzo**: un dorso, con il numero al centro;
  2. **briscola**: di traverso sotto il mazzo, faccia ≥ 40 px (Briscola);
  3. **scarti** (pozzo): un ventaglio aperto, con l'ultima carta intera e il numero in alto a destra (Burraco,
     Scala 40). Al telefono il ventaglio avanza di 10 px e mostra al massimo le ultime 4 carte; il dock arriva al
     massimo a due terzi della larghezza del tappeto (circa 230 px a 390), poi comincia il mio posto.
- I **pozzetti** del Burraco non stanno nel dock: stanno nella metà di ogni coppia (§4.6), così si vede chi l'ha già
  preso.
- Senza mazzo (Scopa a fine distribuzione, Tressette a 4) l'angolo resta vuoto: le altre zone non lo occupano.
- **Niente scritte**. Il numero sta sul dorso; «tallone», «scarti» si leggono nell'`aria-label` e nel
  foglio «?».

### 4.6 Area delle combinazioni

- **Burraco** (a coppie): il centro si divide in **due metà**.
  - In alto le combinazioni della coppia avversaria, in basso le nostre (WhatWapp [da fonte], Spaghetti [verificato]).
  - Ogni metà ha a sinistra una colonnina con il segno della coppia (● o ■), le due pedine piccole e il pozzetto:
    sagoma tratteggiata finché è da prendere, dorso pieno quando è preso. I punti della partita stanno nella barra.
    Le scritte di oggi («pozzetto da prendere», «burraco da fare») vanno nell'`aria-label` e nel foglio «?».
  - Le combinazioni sono **ventagli orizzontali** di carte sovrapposte, una accanto all'altra, che vanno a capo: si
    vedono gli indici (in alto a sinistra), avanzano di 14 px al telefono (carte da 44) e 22 sulla TV (carte da 72).
    Ordine: quello in cui sono state calate. WOCG fa così [verificato]; WhatWapp e Spaghetti usano colonne
    verticali, ma le nostre metà sono larghe e basse: un burraco da 7 carte in colonna non ci starebbe (70 + 6 × 18
    = 178 px in una metà alta circa 170 al telefono), in ventaglio occupa 128 × 70 px [dedotto, provato sul disegno].
  - In fondo alla nostra metà c'è la casella tratteggiata **«+»**, il punto d'arrivo per calare.
- **Scala 40** (ognuno per sé, 2-6): un'area comune al centro con **una riga per giocatore**.
  - Ogni riga comincia con la pedina piccola del padrone (WOCG ha l'area comune [verificato]; CardzMania ha un
    pannello per giocatore [verificato]).
  - La mia riga è l'ultima, la più vicina alla mano, e finisce con la casella «+». Prima dell'apertura la casella
    mostra la soglia: «40» con l'icona della stella.
- Troppe combinazioni: l'area va a capo e poi scorre in verticale dentro la sua metà, con un'ombra sul bordo. Le carte
  non rimpiccioliscono.

### 4.7 Barra e riga di stato

- **Telefono, barra in alto**: «⋯», il nome del gioco e il **punteggio della partita**.
  - A coppie: ● 3 · ■ 5. Da soli: la stella con i miei punti.
  - Le mie prese della mano **non** stanno più qui: stanno sul mio posto (§4.9).
- **TV, barra in alto**: dentro l'area sicura, con logo, gioco, codice del tavolo e punteggio della partita.
- **Riga di stato, una sola** (09 §2.2):
  - al telefono il nastro «Tocca a te» sopra la mano;
  - sulla TV «Tocca ad Anna» sotto il tappeto;
  - niente seconda frase («pesca o prende gli scarti»): lo dicono i punti d'arrivo accesi.

### 4.8 Mano (telefono)

- Resta il cassetto di oggi (`.tel-mano`):
  - nastro, poi la mano, poi gli eventuali pulsanti che 10 §1.4 tiene (ordina, dai le carte);
  - fino a 3-4 carte, una fila grande;
  - Burraco e Scala 40, fino a 14 carte, in due file sovrapposte come oggi.
- La mano non sale sopra il tappeto. Il tappeto finisce dove comincia il nastro.

### 4.9 Che cosa cambia rispetto a 09

1. 09 §4 diceva «Pillola dei conti in alto a destra». **Le pillole dei conti della mano passano sul mio posto**, in
   basso nel tappeto, vicino alla mano. In alto resta solo il punteggio della partita.
2. 09 §4 «Nastro … unica scritta della partita oltre ai nomi»: resta. Sulla TV le spiegazioni in più righe (Cucù,
   Mercante) diventano icone e numeri sul posto, oppure vanno nel foglio «?».

---

## 5. Misure e spazi

Scala di 09: 8 · 16 · 24 · 32 · 48. Le carte si misurano in larghezza (`--cw`); l'altezza è `--cw × 1,7` per le
napoletane e `× 1,6` per le francesi (cards.css).

| | Telefono 390×844 | Telefono 360×640 | Computer 1366×768 | TV 1920×1080 |
|---|---|---|---|---|
| margine | tappeto a 8 px dai bordi, testi a ≥ 20 | 8 / 16 | tappeto largo al massimo 1200, centrato | **area sicura 96 ai lati, 54 sopra e sotto** |
| barra in alto | 66 (18 + tondi da 48) | 58 (12 + 46) | 64 | 64, dentro l'area sicura |
| tappeto (misurato sul disegno) | 374 × 511 | 344 × 357 | 1200 × 600 (non disegnato) | 1728 × 820 |
| pedina del posto | 40 | 36 | 56 | 72 |
| nome del posto | 14 px, 700 | 13 px, 700 | 18 px | 30 px (1 rem) |
| **carte in tavola** | **62** (minimo **56**) | **56** | 96 (minimo 80) | **144** (minimo 120) |
| colonne del centro (prese di tavola) | 5 da 62, gap 8 | 5 da 56, gap 6 | 8 | 6 da 144, gap 16 |
| carte della presa (a croce) | 72 | 64 | 104 | 150 |
| **facce piccole** (combinazioni, ultima, briscola, scarti) | **44** (minimo **40**) | **40** | 56 | 72 (minimo 64) |
| dorsi dei conti | 14 × 24 | 14 × 24 | 18 × 30 | 28 × 46 |
| mazzo nel dock (dorso) | 40 se si guarda, **56** se si pesca | 36 / **56** | 64 | 80 |
| mano (≤ 4 carte) | 96 | 84 | 112 | — |
| mano (fino a 14, due file) | 64 | 57 | 72 | — |
| nastro | alto 48 | alto 42 | 48 | — (riga di stato alta 60) |
| distanza tra zone | 8 | 6 | 16 | 24 |

**Regole che non si toccano:**

- Le carte in tavola **non scendono sotto 56 px** al telefono e le facce piccole **sotto 40 px**. Se non ci stanno:
  - il centro va a capo (più righe);
  - se le righe non ci stanno, la zona scorre (in verticale il centro, di lato le combinazioni), con un'ombra sul
    bordo e un chip «+N» per le carte fuori vista;
  - il tappeto non si rimpicciolisce (contro-esempio PlayingCards.io [verificato]).
- Un punto d'arrivo (`data-drop`) è largo almeno **44 × 44 px** al telefono. È il più grande tra WCAG 2.5.8 (24),
  Apple (44 pt) e Material (48 dp); le carte da 56 px lo superano.
- Sulla TV niente fuori dall'area sicura.
  - Il tappeto va da x 96 a 1824 e da y 130 a 950; la riga di stato da 966 a 1026.
  - La radice TV resta `max(16px, 1.5625vw)` (30 px a 1920).
  - Le carte usano `vh` con `clamp()`, come `--cw: 17vh` oggi, perché `cqw` è vietato.
- Sul computer (1366×768) il tappeto ha una larghezza massima e sta al centro, così i posti laterali non finiscono
  sui bordi dello schermo come oggi in Scopa a 4.

**Misure prese sul disegno** (`prototipo.html`, controlli di `11-tavolo/scatta.mjs` e `11-tavolo/prova360.mjs`)

- **Telefono 390×844, Scopa a 4**:
  - barra di 66 px, tappeto da y 74, alto 511;
  - 5 colonne da 62 (5 × 62 + 4 × 8 = 342 su 354 utili);
  - il centro tiene 3 righe da 105 + 8 → **fino a 15 carte senza scorrere**;
  - mano da 96;
  - nessuna zona sovrapposta, niente fuori dal tappeto o dalla cornice.
- **Telefono 360×640, Scopa a 4**:
  - tappeto alto 357, centro alto 201 → 2 righe da 56 (95 + 6) → **10 carte senza scorrere**; dall'11ª il centro
    scorre;
  - nessuna carta copre un posto. Oggi, alla stessa misura, le carte sono da 56 px ma coprono Carla e il tavolo
    esce dallo schermo.
- **Telefono, Burraco**:
  - a 390: metà da circa 170 px, una riga di ventagli da 70 px più l'inizio della seconda;
  - a 360: metà da circa 94 px, una riga sola di ventagli da 40 px, poi scorre. La colonnina della metà (segno,
    pedine, pozzetto) va **in riga sopra i ventagli**, con le pedine da 18 px: provato sul disegno, ci sta; in colonna
    usciva dalla metà;
  - mazzo e scarti da 56 px; il mio posto in basso a destra (x 314-318 nei due giochi).
- **TV 1920×1080**:
  - tappeto 1728 × 820 dentro l'area sicura;
  - Scopa: 6 colonne da 144 → 12 carte su due righe senza scorrere;
  - Burraco: metà da circa 250 px, due righe di ventagli da 115 px.
- **Posizioni uguali tra Scopa e Burraco** (centri, stessa cornice):
  - posto in alto: (195, 106) al telefono e (960, 199) sulla TV, in tutti e due i giochi;
  - posti laterali sulla TV: x 270 e 1650, y 517 contro 521;
  - il dock ha lo stesso angolo in basso a sinistra: il centro cambia con quello che contiene;
  - il mio posto al telefono ha lo stesso bordo destro.

---

## 6. Disegni per famiglia (wireframe)

Segni: `(X)` pedina · `●`/`■` coppia · `▮▮ 3` dorsi in mano · `▣ 9` pila delle prese · `⌂ 2` scope · `★` punti ·
`⬚` pozzetto da prendere · `[7[8[9♣]` ventaglio · `³ᴰ` numero degli scarti e pedina di chi ha scartato ·
`[  ]` carta · `[ - ]` casella vuota · `▭ 12` mazzo con il numero · `⟦+⟧` casella «+» · `*` turno (anello oro).
Le misure sono quelle del §5. Il disegno della TV è in scala 1:20 circa.

### 6.1 Prese di tavola: Scopa (2-4), Scopone, Rubamazzo

```
TELEFONO 390×844 · Scopa a 4 (io = Anna, coppia ●)
┌──────────────────────────────────────────┐
│ (⋯)  Scopa                     ● 3  ■ 5  │ punteggio della partita
│╭────────────────────────────────────────╮│
││(D)■Dario      (C)●Carla      (B)■Bruno ││ sx · di fronte · dx (dx = prossimo)
││ ▮▮ 3           ▮▮ 3          ▮▮ 3 ▣ 4   ││ pila coppia ■ sul posto dx
││                                        ││
││  [  ] [  ] [  ] [  ] [  ]              ││ caselle 5 × 62
││  [  ] [  ] [ - ] [ - ] [ - ]           ││ la carta presa lascia la casella vuota
││                                        ││
││ ▭12                 *(A)●Anna ▣ 9 ⌂ 1  ││ dock · il mio posto (pila coppia ●)
│╰────────────────────────────────────────╯│
│            ═ Tocca a te ═                │
│      [     ]  [     ]  [     ]           │ mano 96
└──────────────────────────────────────────┘

TV 1920×1080 · Scopa a 4 (posto 0 in basso; 6 caselle da 144 per riga)
┌────────────────────────────────────────────────────────────────────────┐
│  Tavolata              Scopa                 Tavolo DMWXV   ● 3  ■ 5  │
│ ╭────────────────────────────────────────────────────────────────────╮ │
│ │                          (C) ● Carla  ▮▮ 3                         │ │
│ │                                                                    │ │
│ │  (D) ■ Dario      [  ] [  ] [  ] [  ] [  ] [  ]     *(B) ■ Bruno  │ │
│ │  ▮▮ 3             [  ] [ - ] [ - ] [ - ] [ - ] [ - ]  ▮▮ 3  ▣ 4    │ │
│ │                                                                    │ │
│ │  ▭ 12                      (A) ● Anna  ▮▮ 3  ▣ 9  ⌂ 1               │ │
│ ╰────────────────────────────────────────────────────────────────────╯ │
│                          Tocca a Bruno                                 │
└────────────────────────────────────────────────────────────────────────┘
```

Rubamazzo: identico, ma la **pila** di ogni posto è il mazzetto con la **carta in cima scoperta**, faccia ≥ 56 px al
telefono, perché è un punto d'arrivo (`p:<posto>`). Il mazzetto sta sempre nel posto, mai sopra le caselle del centro:
oggi a 360 le carte coprono il posto di Bruno.

### 6.2 Prese: Briscola (2-4), Tressette (2 o 4)

```
TELEFONO 390×844 · Briscola a 2
┌──────────────────────────────────────────┐
│ (⋯)  Briscola                     ★ 1-0  │
│╭────────────────────────────────────────╮│
││              (B) Bruno                 ││
││              ▮▮ 3  ▣ 22                ││
││                                        ││
││                [ B ]                   ││ casella di Bruno (davanti a lui)
││                [ io ]                  ││ casella mia (davanti a me)
││                                        ││
││ ▭20                  *(A) Anna  ▣ 31   ││ dock: mazzo + briscola di traverso
││  ⟋briscola                             ││
│╰────────────────────────────────────────╯│
│            ═ Tocca a te ═                │
│      [     ]  [     ]  [     ]           │
└──────────────────────────────────────────┘

TV 1920×1080 · Tressette a 4 (antiorario)
┌────────────────────────────────────────────────────────────────────────┐
│  Tavolata             Tressette              Tavolo KQRTZ   ● 11  ■ 7 │
│ ╭────────────────────────────────────────────────────────────────────╮ │
│ │                          (C) ● Carla  ▮▮ 7                         │ │
│ │                              [ C ]                                 │ │
│ │  (D) ■ Dario        [ D ]            [ B ]        *(B) ■ Bruno     │ │
│ │  ▮▮ 7                                              ▮▮ 8  ▣ 4       │ │
│ │                              [ A ]                                 │ │
│ │                          (A) ● Anna  ▮▮ 7  ▣ 6                     │ │
│ ╰────────────────────────────────────────────────────────────────────╯ │
│                          Tocca a Bruno                                 │
└────────────────────────────────────────────────────────────────────────┘
```

- Tressette a 4: tutto il mazzo è distribuito, quindi l'angolo del dock resta vuoto.
- Segnali (busso, striscio, volo): sul posto di chi li ha dati, un gettone con l'icona accanto alla sua casella della
  presa. Fino alla fine della presa. È un'icona, non una frase.
- Le accuse: un chip sul posto con l'icona e i punti.

### 6.3 Combinazioni: Burraco (2 o 4 in coppia), Scala 40 (2-6)

```
TELEFONO 390×844 · Burraco a 4 (orario: il prossimo è a sinistra)
┌──────────────────────────────────────────┐
│ (⋯)  Burraco               ★ ● 620 ■ 470 │ punteggio della partita
│╭────────────────────────────────────────╮│
││ (B)■Bruno     (C)●Carla      (D)■Dario ││
││ ▮▮ 12          ▮▮ 11          ▮▮ 8      ││
││┌──────────────────────────────────────┐││ metà loro
│││■  [7[8[2[10[J♣]   [Q[Q[Q♥]           │││ ventagli, avanzano di 14 px
│││(B)                                    │││ e vanno a capo
│││(D)                                    │││
│││⬚ pozzetto da prendere                 │││
││└──────────────────────────────────────┘││
││┌──────────────────────────────────────┐││ metà nostra
│││●  ⟦+⟧                                 │││ «+» = calare
│││(A)                                    │││
│││(C) ⬚                                  │││
││└──────────────────────────────────────┘││
││ ▭36 [7[J[5♠]³ᴰ             *(A)●Anna   ││ dock da 56: mazzo (36) · scarti (3, ultimo di Dario)
│╰────────────────────────────────────────╯│
│            ═ Tocca a te ═      (♥)(⇅)    │ ordina per seme / valore
│ [3♥][6♥][9♥][4♦][8♦][Q♦]                 │ mano in due file, 64 px
│  [A♠][A♠][K♠][2♥][★]                     │
└──────────────────────────────────────────┘

TV 1920×1080 · Burraco a 4
┌────────────────────────────────────────────────────────────────────────┐
│  Tavolata             Burraco          Tavolo ESTAM   ★ ● 620  ■ 470   │
│ ╭────────────────────────────────────────────────────────────────────╮ │
│ │                          (C) ● Carla  ▮▮ 11                        │ │
│ │             ┌────────────────────────────────────┐                 │ │
│ │  (B)        │■ [7[8[2[10[J♣]   [Q[Q[Q♥]          │       (D)       │ │
│ │ ■ Bruno     │(B)(D) ⬚                            │     ■ Dario     │ │
│ │  ▮▮ 12      ├────────────────────────────────────┤      ▮▮ 8       │ │
│ │             │● ⟦+⟧                               │                 │ │
│ │             │(A)(C) ⬚                            │                 │ │
│ │             └────────────────────────────────────┘                 │ │
│ │  ▭36 [7[J[5♠]³ᴰ          *(A) ● Anna  ▮▮ 11                        │ │
│ ╰────────────────────────────────────────────────────────────────────╯ │
│                          Tocca ad Anna                                 │
└────────────────────────────────────────────────────────────────────────┘
```
Scala 40: come il Burraco, ma il centro ha **una riga per giocatore**, ognuna con la pedina piccola del padrone in
testa. La mia riga è l'ultima e finisce con `⟦+⟧`, che prima dell'apertura mostra «★ 40». Con 5-6 giocatori i posti
seguono la tabella del §4.2 e il centro scorre in verticale.

### 6.4 Giochi delle feste: Sette e mezzo, Cucù, Mercante in rete (fino a 20)

```
TV 1920×1080 · Cucù a 8 (ellisse; il mazziere ha il segno del mazzo)
┌────────────────────────────────────────────────────────────────────────┐
│  Tavolata               Cucù                 Tavolo NATAL              │
│ ╭────────────────────────────────────────────────────────────────────╮ │
│ │              (E) ♥♥♥    (F) ♥♥     (G) ♥♥♥                         │ │
│ │       (D) ♥♥                               (H) ♥                   │ │
│ │                        ( centro vuoto )                            │ │
│ │       (C) ♥♥♥                             *(B) ♥♥♥                 │ │
│ │  ▭ 31                    (A) ♥♥♥  [dorso]                          │ │
│ ╰────────────────────────────────────────────────────────────────────╯ │
│                          Tocca a Bruno                                 │
└────────────────────────────────────────────────────────────────────────┘

TELEFONO 390×844 · Sette e mezzo a 6 (banco = Bruno)
┌──────────────────────────────────────────┐
│ (⋯)  Sette e mezzo            ◎ 18       │ i miei gettoni
│╭────────────────────────────────────────╮│
││ (F)◎9 │ (E)◎12 (D)◎7 (C)◎20 │ (B)◎30 ▭ ││ striscia: vicini fermi agli estremi
││        ← la parte di mezzo scorre →    ││
││                                        ││
││          [  ][  ]   carte del banco    ││ centro: carte scoperte del banco
││             ◎◎◎ piatto                 ││
││                                        ││
││ ▭31         *(A) Anna  [▮][4♦]  ◎ 2    ││ dock da 56 · io: coperta + scoperte, puntata
│╰────────────────────────────────────────╯│
│            ═ Tocca a te ═                │
│        (Sto)  (Chiudi)   ◎ gettoni       │ la carta si prende trascinando il mazzo (10 §4)
└──────────────────────────────────────────┘
```

- Le carte scoperte di ogni giocatore stanno sul suo posto come facce piccole (≥ 40), al posto di «ultima».
- **La prima carta del Sette e mezzo resta coperta sulla TV**: è privata. Al telefono la vede solo chi l'ha.
- Mercante: carte dei giocatori sul posto, scoperte come vuole la tradizione; il **banco** al centro con i premi
  coperti (dorsi), punto d'arrivo `banco`.
- Tombola: nessun posto. Resta com'è, con il tappeto e la riga di stato.

---

## 7. Zone e punti d'arrivo dei gesti (doc 10)

Le zone del tavolo **sono** i punti d'arrivo: ogni chiave `data-drop` sta su un elemento di una zona fissa, che non
si sposta durante il trascinamento.

| Zona | Elemento | `data-drop` | Giochi | Stato |
|---|---|---|---|---|
| Tappeto | radice `.t-tappeto` | `tavolo` | Briscola, Tressette, Scopa, Scopone, Rubamazzo (posare) | esiste (`DROP_TAVOLO`) |
| Centro, casella | la carta in tavola | `t:<carta>` | Scopa, Scopone, Rubamazzo | esiste |
| Cassetto, gruppi di presa | `.sc-gruppi` | `g:<i>` | Scopa, Scopone | esiste |
| Posto, pila | carta in cima al mazzetto | `p:<posto>` | Rubamazzo | esiste |
| Posto del vicino | `.t-posto` intero | `p:<posto>` | Cucù (scambio) | proposta, stessa forma |
| Cassetto, gettoni del segnale | attorno alla carta alzata | `segnale:busso\|striscio\|volo` | Tressette | esiste |
| Dock, mazzo | `.t-mazzo` | `mazzo` | Sette e mezzo (si tocca o si trascina) | proposta |
| Cassetto, mano | `.mano` | `mano` | Burraco, Scala 40, Cucù del mazziere: si trascina dal mazzo o dagli scarti alla mano | proposta |
| Dock, scarti | `.t-scarti` | `pozzo` | Burraco, Scala 40 (scartare) | proposta |
| Area combinazioni, casella «+» | `.t-nuova` | `nuova` | Burraco, Scala 40 (calare, aprire) | proposta |
| Area combinazioni, una combinazione | il ventaglio | `c:<id>` | Burraco, Scala 40 (attaccare) | proposta |
| Jolly in una combinazione | la carta jolly | `j:<id>` | Scala 40 (prendere il jolly) | proposta |
| Centro, banco | `.t-banco` | `banco` | Mercante (vendere) | proposta |

Le chiavi «proposta» non sono fissate in 10 §4: chi scrive G3 le può rinominare, purché la tabella resti vera. Per
pescare si trascina **dal** mazzo o dagli scarti **alla** mano: la sorgente è nel dock e l'arrivo è `mano`. Per
toccare, il tocco sul mazzo o sugli scarti fa la stessa cosa (10 §1.2).

Regole per i punti d'arrivo:
- larghi almeno 44 × 44 px (§5);
- mai coperti da un'altra zona (prova di geometria, §9.4);
- acceso = bordo oro di 09 (#F2B33D sul panno: circa 4,3:1, sopra il 3:1 di WCAG 1.4.11);
- la casella «+» vuota ha il tratteggio avorio al 60% (circa 3:1 sul panno alto) perché è un comando. Le caselle
  vuote del centro hanno il tratteggio al 30%: sono solo decorazione.

---

## 8. Vincoli

- **CSS delle TV (Chromium 94-108).**
  - Vietati: CSS annidato, `:has`, `color-mix`, `@container`, `cqw`/`cqh`, `@layer`, le proprietà separate
    `translate`/`scale`/`rotate` (solo `transform`), l'unità `lh`, `text-wrap`, `100dvh` (solo come seconda riga dopo
    `100vh`), `zoom`, `light-dark()`.
  - Ammessi: `grid-template-areas`, `gap`, `aspect-ratio`, `inset`, `clamp()`/`min()`/`max()`, `vh`/`vw`, `@media`
    (orientamento, `prefers-reduced-motion`).
  - La forma del tavolo (telefono verticale o TV orizzontale) la sceglie il guscio con una classe
    (`.tel-tavolo` / `.tv-tavolo`, già presenti), non `@container`.
- **Tetti di parole** (09 §2.5): Partita ≤ 12 parole visibili al telefono, senza i nomi dei giocatori. Il tavolo
  comune non aggiunge parole: zone con sagome e icone, numeri con l'icona, nomi delle zone solo in `aria-label`.
- **Carte disegnate da zero**: si usano solo `napoletaneSVG()` e `francesiSVG()` di Tavolata. Dai concorrenti si
  prendono le idee di disposizione, non i disegni: niente tavoli, avatar, dorsi o colori ricalcati. Le loro immagini
  non entrano nel repository.
- **Le informazioni private non vanno sulla TV**:
  - il tavolo comune disegna i dorsi dal numero (`handCount`), mai dalle carte;
  - la prima carta del Sette e mezzo e i premi del Mercante restano coperti sulla TV;
  - il dock mostra solo il numero del mazzo;
  - le prove di ogni gioco che cercano le carte altrui nella vista restano e si estendono alla nuova markup.
- Prestazioni: niente filtri (`blur`) sul tappeto. Le ombre sono statiche; si muovono solo i `transform` di motion.js.
- `prefers-reduced-motion`: il posto di turno non si alza, gli altri segni restano.

---

## 9. Piano di lavoro

### 9.1 Il componente comune

`apps/hub/src/tavolo.js` + `apps/hub/src/tavolo.css`, importati da `partita.js` e da `tv.js`. Il gioco continua a
non applicare regole: passa al tavolo che cosa c'è, il tavolo decide dove sta.

```js
// abbozzo dell'interfaccia (nomi indicativi)
tavolo(st, {
  senso: 'antiorario',                      // 'orario' per Burraco e Scala 40
  posti: (seat) => ({ conti: [...], pila, ultima, segni, carte }),  // per ogni posto
  centro: { tipo: 'caselle' | 'croce' | 'combinazioni' | 'banco' | 'vuoto', html },
  dock: { mazzo: n, briscola, scarti: [...] },
  aree: [{ coppia: 'a', html }, …],          // combinazioni
  drop: 'tavolo',                            // la radice è il punto d'arrivo «tavolo»
}) // → '<div class="t-tappeto t-n4 t-antiorario" data-drop="tavolo">…</div>'
```

- `posto(st, seat, opts)` → il disegno unico del §4.3. Mette `.turno` e `.prende` sulla radice del posto, come oggi.
- `caselle(carte, { colonne, min })` → la griglia del §4.4, con le caselle vuote al loro posto. Le posizioni restano
  ferme tra un aggiornamento e l'altro: il tavolo ricorda quale casella ha ogni carta.
- `dock(...)`, `areaCombinazioni(...)`.
- La disposizione è una **griglia CSS con aree nominate** (`grid-template-areas`): una per il telefono (`.tel-tavolo`)
  e una per l'orizzontale (`.tv-tavolo` e il computer); più una tabella di posizioni per 5-20 giocatori.

### 9.2 Ordine dei giochi

| Passo | Gioco | Perché in quest'ordine |
|---|---|---|
| T0 | Componente + una pagina di prova con un gioco finto + prova di geometria | Nessun gioco cambia; si prova il tavolo da solo |
| T1 | **Scopa** (2, 3, 4) | Il più giocato; prova caselle, `t:`, posto, dock, pila della coppia |
| T2 | Scopone | Stessa famiglia, 4 fissi: quasi gratis dopo T1 |
| T3 | Rubamazzo | Il mazzetto scoperto come punto d'arrivo `p:` (oggi copre i posti a 360) |
| T4 | Briscola | La croce davanti a chi gioca, la briscola nel dock |
| T5 | Tressette | Croce, segnali, accuse; oggi esce dallo schermo a 360 |
| T6 | Burraco | Le metà per coppia (con il pozzetto) e il dock con gli scarti, **insieme a G3 di 10** (gli stessi elementi diventano punti d'arrivo: un solo passaggio) |
| T7 | Scala 40 | Righe per giocatore, 2-6 posti, orario |
| T8 | Sette e mezzo, Cucù, Mercante | Anello da 5 a 20 posti, striscia al telefono |
| T9 | Tombola | Solo tappeto e riga di stato |

Ogni passo da solo: prove verdi, schermate prima e dopo (4 schermi), diario.

### 9.3 Rischi

- **motion.js**
  - `MAZZO` elenca `.mazzo-tavolo, .bt-mazzo, .sc-mazzo, .rm-mazzo, .s4-mazzo`: va aggiunto `.t-mazzo`, se no le
    carte nuove non partono più dal mazzo.
  - M1 parte dal posto `.turno` e M2 vola verso `.prende`: le due classi devono stare sulla radice di `.t-posto`.
  - `[data-card]` deve restare unico. La faccia «ultima» del posto e la briscola piccola **non** portano `data-card`
    se la stessa carta è anche altrove; se no il FLIP sceglie l'elemento sbagliato.
  - `el.closest('.tel-mano')` distingue la mano: la mano resta in `.tel-mano`.
- **gesti.js**: cerca `[data-drop]`, `[data-play]`, `[data-trascina]`.
  - Le chiavi del §7 vanno sugli elementi nuovi.
  - La radice `data-drop="tavolo"` passa al tappeto. Va controllato che un `data-drop` interno vinca su quello della
    radice, come oggi.
- **Prove nel browser** (`tools/e2e/hub-partita.mjs`):
  - la mappa `PUNTI` cerca `.bt-nome/.bt-prese`, `.sc-nome/.sc-punti`, `.sn-nome`, `.rm-nome/.rm-conta`,
    `.ts-nome/.ts-parte b`, `.sm-nome/.sm-gettoni`, `.cu-nome/.cu-vite`, `.mr-nome/.mr-gettoni`, `.s4-nome/.s4-punti`,
    `.bu-nome/.bu-punti`, `.posto-nome`, `.punti`;
  - si cercano anche `.tv-tavolo :is(.posto, .sc-posto, .sc-coppia, .sc-info) *`, `.tv-tavolo .sc-tavola .carta`,
    `.sc-mossa .carta`, `.tel-tavolo [data-drop^="t:"].acceso`, `.tel [data-drop^="g:"].acceso`;
  - durante la migrazione **i nomi vecchi restano come classi in più** sugli elementi nuovi (`class="t-posto sc-posto"`,
    `class="t-nome sc-nome"`); si tolgono gioco per gioco quando si aggiorna la prova;
  - le prove V (nessuno scorrimento orizzontale, nessun testo sovrapposto, «il tavolo sta nello schermo») restano
    verdi;
  - B-7 (Scopa TV con molte carte senza sovrapposizioni) si allarga a tutti i giochi.
- **Prove node**: `test/games/*.test.mjs` e `test/hub/*.test.mjs` cercano classi della markup (`sm-c`, `ts-spenta`,
  `rm-scelta`, `s4-fila`, `sc-tavola`, `sc-prese`, `sn-presa`, `mr-gettoni` e altre). Si aggiornano nello stesso
  commit del gioco, mai prima.
- **Parole**: il tetto Partita ≤ 12 va rimisurato a ogni gioco, perché le etichette nascoste devono restare in
  `aria-label`.
- **Posti negli angoli al telefono**: con nomi lunghi e tre conti il posto da circa 112 px può non bastare.
  - Sul disegno a 360 è servita la forma a due righe (§4.3).
  - Il nome si tronca a 10 caratteri.
  - Da verificare con nomi veri e con i telefoni dell'utente.
- **Colonne fisse della griglia CSS**: `minmax(0, 1fr) auto minmax(0, 1fr)`, non `1fr auto 1fr`. Con `1fr` il dock
  largo del Burraco allargava la colonna di sinistra e spostava di 8 px il posto in alto (visto sul disegno).

### 9.4 Prove che lo dimostrano

1. **Node, `test/hub/tavolo.test.mjs`**:
   - per n da 2 a 20 e per ogni senso, la posizione di ogni posto rispetto a chi guarda; per esempio con n = 4
     antiorario il posto +1 è `dx`, con orario è `sx`;
   - un solo `.t-posto` per giocatore;
   - le caselle restano ferme quando una carta esce e un'altra entra;
   - nessun `data-card` doppio;
   - i dorsi vengono dal numero e mai dalle carte.
2. **Browser, `tools/e2e/hub-geometria.mjs`** (nuova): per ogni gioco × {390×844, 360×640, 1366×768, 1920×1080}:
   - i rettangoli di `.t-posto`, `.t-centro`, `.t-dock`, `.t-area` **non si sovrappongono** e stanno dentro
     `.t-tappeto`;
   - sulla TV tutto sta dentro l'area sicura (96 / 54);
   - **le posizioni sono le stesse in tutti i giochi**, entro ±8 px da un gioco all'altro, allo stesso schermo e con
     lo stesso numero di giocatori:
     - il centro di ogni posto (sx, alto, dx; io sulla TV);
     - il bordo destro del mio posto al telefono;
     - l'angolo in basso a sinistra del dock;
   - carte del centro e del dock da trascinare ≥ 56 px al telefono, facce piccole ≥ 40, punti d'arrivo ≥ 44 × 44
     (B-8 di oggi, con il mazzo da guardare tra le facce piccole);
   - nessun testo sovrapposto (`sovrapposti()` di oggi);
   - «il tavolo sta nello schermo» verde a 360×640 in **tutti** i giochi (oggi 6 rossi).
3. **Gesti**: le prove di 10 §3 (partita intera solo trascinando e solo toccando) restano verdi dopo ogni passo.
4. **Schermate prima e dopo** nei quattro schermi, nel diario; l'utente le guarda (L2) prima di chiudere il passo.

---

## 10. Che cosa non è verificato

- WhatWapp e Dal Negro: solo immagini dello store; le app non sono state provate.
- Clubhouse Games: solo immagini della cartella stampa.
- Play Table: solo la descrizione dai risultati di ricerca.
- Nessuna schermata trovata di un tavolo di carte sulla TV con le mani sui telefoni.
- Le misure di Spaghetti (carte da circa 65 px) sono stime dalla schermata.
- Niente prove su telefoni o TV veri (L2); iPhone mai provato (**DA VERIFICARE SU IPHONE**).
- Il prototipo è statico: niente movimento, niente gesti, niente stato di gioco vero.
- Le misure del §5 vengono dal disegno (390×844, 360×640 con uno stile di prova, 1920×1080); il computer 1366×768
  non è stato disegnato. Vanno rifatte con la prova di geometria sul codice vero.
- I posti negli angoli al telefono sono una nostra scelta [dedotto]: nessun concorrente verificato la usa così.
  L'alternativa, i posti a metà dei lati come cardgames.io, toglie larghezza al centro. Da mostrare all'utente con il
  prototipo.
