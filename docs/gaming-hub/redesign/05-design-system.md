# Tavolata · design system v2 e identità visiva (redesign)

Stato: proposta del 04/12/2026, Agente 4 (Technical UI Artist, parte A: design system e identità visiva).
Niente codice cambiato, niente commit. Il collega della parte B («mazzo») ridisegna le carte: per lui c'è il §5.

Base misurata: build in `dist/` del commit `e39cab3`, server locale (`startDevServer`), Chromium con Playwright, a
**360×640** (telefono stretto), **Pixel 7** (412×915), **1366×768** (computer) e **1920×1080** (TV), nelle due stagioni
(data finta 15/10 e data vera di dicembre). Tutti gli 11 giochi accesi con 2 telefoni, computer e TV. Il commit
`b55bb4a` ha diviso l'hub in moduli «senza cambiare il comportamento»: le misure valgono ancora e i riferimenti ai file
in questo documento sono quelli nuovi (`apps/hub/src/base.css`, `menu.css`, `partita.css`, `tv.css`, …).

Come leggere:
- **[misurato]** = numero preso nella pagina dallo script di misura (testo, contrasto WCAG, bersagli, carte); i JSON e
  le schermate sono nella cartella di lavoro della squadra (`team/ds/out/`), **non nel repository**.
- **[dal codice]** = letto nei CSS e nei JS.
- Prodotti altrui: **[verificato]** = visto nel browser il 04/12/2026, schermata solo in `team/shots/ds-identita/`;
  **[da fonte]** = documentazione o scheda, con il link.
- **Non verificato**: telefoni veri, browser delle TV vere (le regole Chromium 94-108 sono controllate a mano, non
  provate su un televisore), Chromecast vero, iPhone (**DA VERIFICARE SU IPHONE**).

## 0. In breve

1. Oggi il sistema «la tovaglia e il panno» ha una buona idea di fondo ma **non ha token oltre ai colori**: 30 colori
   esadecimali e 38 `rgba()` diversi, 64 valori di `font-size`, 7 pesi, 16 raggi, 20 ombre, 35 `min-height`, scritti a
   mano in 8 file dell'hub e 11 fogli dei giochi (1.120 righe di CSS). Ogni gioco ha rifatto per conto suo il posto
   al tavolo, il segno del turno, la tabella dei punti, le etichette, i pulsanti di scelta delle prese.
2. Le incoerenze più gravi: **il turno si disegna in 6 modi**; **le carte non giocabili non si distinguono** (solo
   Tressette le spegne); **indici delle carte illeggibili** sul telefono (4,1 px in Sette e mezzo, 4,5 px in Tressette,
   6,5 in Burraco); **sovrapposizioni a 360 px** (nomi tagliati, contatori uno sull'altro); **la pagina «Entra» esce di
   lato** (433 px su 360); **sulla TV il punteggio finale è più piccolo dei nomi** (19 px contro 38); **il menu delle
   feste** ha testi a 3,4:1 e un messaggio d'errore a **1,84:1**; **l'anello del focus** non si vede su giallo, panno e
   rosso (2,49 · 2,06 · 1,33:1); il «blu della coppia» ha 3 valori e nessuno arriva a 4,5:1 (da 3,2 a 4,39).
3. Tre direzioni: **A «Circolo»** (panno e ottone, serio), **B «Tavolata: carta, panno e vermiglio»** (calda, di casa),
   **C «Sera»** (fondo notte, da TV). **Raccomando B**: crema `#FAF5EA` fuori dal gioco con il bordo a quadretti della
   tovaglia, panno `#0F4B3F` appena c'è un tavolo (salotto, partita, TV), vermiglio `#B8321F` per la marca e l'azione
   principale, oro `#F2B33D` per turno e selezione, azzurro `#8CC4FF` per la seconda coppia. Caratteri invariati:
   **Bricolage Grotesque** (titoli e numeri) e **Atkinson Hyperlegible Next** (testi), OFL, già nel progetto.
4. Natale diventa **un tocco di stagione**, non un'altra identità: bordo a quadretti rosso e verde, nastrino sullo
   scaffale Natale (che resta **dopo** Classici), tovaglia rossa solo sui tavoli dei giochi di Natale.
5. Design system v2: token in `apps/hub/src/tokens.css` con **ruoli che cambiano per superficie** (le stesse variabili
   valgono «su carta» e «sul tavolo»), scala tipografica in `rem` che **sulla TV cresce da sola** (radice a 30 px su
   1920), bersagli 44/56 px, movimento con 4 durate e 4 curve, livelli `z-index` nominati. 20 componenti comuni.
6. Migrazione in tre gradini: **P0** correzioni (overflow, focus, contrasti, bersagli, TV, Classici prima) senza
   cambiare l'aspetto; **P1** token e componenti comuni, poi i giochi uno alla volta; **P2** dorso nuovo, figure del
   Mercante disegnate, legno per i giochi da tavolo, alto contrasto. Ogni passo ha un controllo automatico (§6.4).

---

## 1. Inventario e incoerenze

### 1.1 Che cosa c'è oggi [dal codice e misurato]

| Elemento | Quanti | Dove | Nota |
|---|---|---|---|
| Colori | 30 esadecimali, 38 `rgba()` | `base.css` (token), `cards.css`, `menu.css`, `trasmissione.css`, tutti i `games/*/style.css` | Token solo per tovaglia, panno (3), carta, inchiostro, grigio, riga, 4 semi. Fuori dai token: `#15202B` riscritto nei giochi invece di `var(--inchiostro)`, `#6FA2FF`, `#9CC0FF`, `#8DB4FF` (tre blu della coppia), `#7FD6A8`, `#FF4D4D`, `#FFB4AE`, `#FFF1CC`, `#FFF6DA`, `#F1F2EE`, `#EEF0EA`, `#8A1410`, `#6B3FD0`, `#D62B2B`, `#FDFDFB` ripetuto |
| Testo: dimensioni | 64 valori di `font-size` dichiarati (px, rem, em, vh, clamp); **108 dimensioni diverse misurate** in pagina | ovunque | Nessuna scala. Sul telefono in partita da 4,1 a 30 px |
| Testo: pesi | 7 (400, 500, 600, 650, 700, 750, 800) | ovunque | I due caratteri arrivano a 800: 650 e 750 non si distinguono a occhio da 600/700 |
| Testo: opacità | 15 valori di `opacity` (62 usi) | `.nota` `.85`, nomi `.9`, dati `.6-.8` | Il testo «secondario» si fa abbassando l'opacità: il contrasto cambia con il fondo (§2.2) |
| Maiuscolo | 5 etichette in maiuscolo `800 .65-.8em` | `.cu-etichetta`, `.mr-etichetta`, `.mr-ruolo`, `.s4-etichetta`, `.sm-etichetta` | Sul telefono 8,3-10,9 px: i testi più piccoli dell'app sono in maiuscolo spaziato |
| Spazi | nessun token; `gap` e `padding` a mano (6, 8, 10, 12, 14, 18, 26 px, `1vw`, `2vh`…) | ovunque | — |
| Raggi | 16 valori | `--r-1` 10, `--r-2` 18, `--r-3` 28 più `99px` (27 usi) **e** `999px` (8 usi) per la stessa pillola, `50%`, `6px`, `8px`, `22%`, carte a `.07`, `.12`, `.14`, `.16 × cw` | Le carte hanno 4 raggi diversi |
| Ombre | 20 valori di `box-shadow` | ovunque | Nessun token |
| Bordi | 25 valori di `border:` (1, 1.5, 2, 3 px, colori a mano) | ovunque | — |
| Contorni | 14 valori di `outline` (selezione, ultima carta, focus) | `partita.css`, giochi | Lo spessore della selezione va da 2 a 4 px |
| Altezze minime | 35 valori di `min-height` | ovunque | Tra questi 32, 40, 42 px su elementi da toccare |
| Movimento | 5 `transition`, 5 `animation` | `menu.css` (entra), `partita.css` (carta scelta), `trasmissione.css` (spia), giochi (galleggia) | La curva `cubic-bezier(.2,.75,.25,1)` è l'unica comune (anche in `motion.js`) |
| Livelli | 4 `z-index` a mano | — | — |
| `!important` | 5 | `base.css:23` (`[hidden]`, giusto), `cards.css:16`, `partita.css:15-16` (`.tel-fine .btn`), `tv.css:21` (movimento ridotto) | I due di `partita.css` esistono solo per battere la ricolorazione dei pulsanti sul telefono |

**Componenti dell'hub** [dal codice]: `.btn` (+ `.chiaro`, `.grande`, `:disabled` con opacità `.45`) ricolorato per
pagina (`body[data-pagina="telefono"] .btn` in `base.css:30-31`, `.tel-fine .btn` con `!important`); `.link`;
`.menu-voce`, `.mondo`, `.modo`, `.tile` del catalogo; `.indietro`; `.avviso-rete`, `.errore`/`.avviso-errore` (due
aspetti diversi a seconda della pagina); `.nota`; `.pallino` dei giocatori; `.salotto` con `details/summary`;
`.tel-tv` e `.link-tv`; `.fine` e `.fine-punti`; scelta del mazzo (`deckPickerHTML`). **Mancano** dialogo, toast,
suggerimento, tabella dei punti comune, posto al tavolo comune, segno del turno comune.

**Componenti rifatti dai giochi** [dal codice] (prefissi: `bt` briscola, `sc` scopa, `sn` scopone, `ts` tressette,
`rm` rubamazzo, `bu` burraco, `s4` scala 40, `sm` sette e mezzo, `cu` cucù, `tb` tombola, `mr` mercante in rete):

| Componente | Rifatto in | Quante versioni |
|---|---|---|
| Posto al tavolo (nome, dati, dorsi) | bt, cu, mr, rm, s4, sc, sm, sn, ts | 9 |
| Nome del giocatore | 8 giochi | 8 |
| Segno del turno | bu, cu, s4, sm (classe propria) + `.turno` in bt, sc, sn, ts, rm | 6 modi diversi (bordo, colore del nome, pillola, sfondo, puntino, nessuno) |
| Etichetta (chip) | 7 giochi, compreso `mr-ruolo` | 7 |
| «Momento» (che cosa succede adesso) | bu, cu, s4, sm + `mr-detto` | 5 |
| Tabella dei punti | bu, s4, sc, sn, ts | 5 |
| Riepilogo di fine mano | 5 giochi | 5 |
| Dorsi in fila (carte degli altri) | rm, sc, sn, ts, bt | 5 |
| Scelta della presa / del gioco da calare | `sc-presa-btn`, `sn-presa-btn`, `rm-scelta-btn`, `ts-pulsante`, `bu-meta` | 5 (raggi `r-2` o pillola, altezze 50/52/58 px) |
| Azioni della mano | bu, cu, s4, sm, ts | 5 |
| Nota | 8 giochi | 8 |
| Posto vuoto per una carta | `cu-carta-vuota`, `rm-vuoto`, `s4-vuoto`, `sc-vuota`, `sn-vuota` | 5 (alfa del bordo da .25 a .45) |
| Pillola | `.pillola` (hub, 48 px) e `.bu-pillola` (42 px) | 2 |

### 1.2 Incoerenze

Gravità: **Alta** = si sbaglia a giocare, non si legge o è un errore visibile; **Media** = fatica, confusione, debito
che si moltiplica a ogni gioco; **Bassa** = rifinitura.

| # | Elemento | Dove | Problema | Gravità |
|---|---|---|---|---|
| 1 | Segno del turno | tutti i giochi | 6 modi diversi: in Briscola bordo, in Scala 40 e Cucù nome giallo su `--panno-3` (3,77:1), in Burraco pillola, in Sette e mezzo sfondo; chi passa da un gioco all'altro deve reimparare «a chi tocca» | Alta |
| 2 | Carte non giocabili | `games/*/ui.js` + `partita.css` | Solo Tressette spegne le carte che non si possono giocare (`.ts-spenta`); negli altri giochi la carta sbagliata si tocca e non succede niente | Alta |
| 3 | Indice delle carte sul telefono | Sette e mezzo, Tressette, Burraco, Scala 40, Rubamazzo, Scopone | Indice minimo misurato: **4,1 px** (Sette e mezzo, carte a opacità .5), **4,5** (Tressette, mazzetti presi 25×40), 6,5 (Burraco), 6,7 (Scala 40), 6,8 (Rubamazzo), 10,4 (Scopone). Sotto 12 px un 6 e un 9, un fante e un re non si distinguono | Alta |
| 4 | Sovrapposizioni a 360×640 | Briscola 4 giocatori, Scopa, Rubamazzo, Tressette | Nomi tagliati a metà («Zio Pino» → «runo» del vicino), «4 carte prese» sopra «16 nel mazzo», «0 punti» sopra il contatore del mazzo, «2 carte» sopra «nel mazzo» | Alta |
| 5 | Carta scelta | `partita.css:11` e giochi | Si alza di −20 px, −10, −8 o −22% della larghezza; il contorno è 2, 3 o 4 px; a 360 px la carta alzata copre il suggerimento sopra la mano (Briscola, Tressette) | Alta |
| 6 | Pagina «Entra» | `menu.css:62` | Il campo del codice (`2rem`, `letter-spacing: .3em`, larghezza intrinseca) allarga la pagina a **433 px su 360** e 434 su 412: si scorre di lato | Alta |
| 7 | Punteggio finale sulla TV | `partita.css:20` + `tv.css:16` | `.fine-punti b` è `1.2rem` (19 px) mentre i nomi accanto sono `1.3em` (38 px): sulla TV il numero più importante è il più piccolo | Alta |
| 8 | Anello del focus | `base.css:33` | `#3F7CF0` (spade): 2,49:1 sulla tovaglia gialla, 2,06 sul panno, 1,33 sul rosso delle feste. Chi usa tastiera o telecomando non vede dove si trova | Alta |
| 9 | Menu delle feste | `base.css:15`, `menu.css:9,24,32,58` | Tutta la tovaglia diventa `#C8362F`: testi secondari 3,4-4,28:1, schede dei mondi 4,02:1, `.errore #8A1410` su rosso **1,84:1**; la scheda «Giochi di Natale» è la prima e si apre da sola (`menu.js:11-16`, `lastWorld`): contro la regola «Classici prima» | Alta |
| 10 | Testi piccoli in maiuscolo | `.s4-etichetta` 8,7 px, `.cu-etichetta` 9,9, `.mr-ruolo` 8,3-9,6, `.sc-squadra` 10,9 | Sul telefono i testi più piccoli sono anche i più difficili (maiuscolo spaziato, 800) | Alta |
| 11 | Colori delle coppie | Briscola, Scopa, Tressette | Coppia blu in tre valori (`#9CC0FF`, `#6FA2FF`, `#8DB4FF`), con opacità `.9`: 3,87-4,39:1, sotto soglia; `#9CC0FF` in Burraco vuol dire anche «carta nuova» | Alta |
| 12 | Pulsanti di scelta della presa | Scopa, Scopone, Rubamazzo, Tressette, Burraco | 5 componenti per la stessa cosa (raggio `r-2` o pillola, 50/52/58 px, colori diversi) | Media |
| 13 | Pillole | `.pillola` 48 px, `.bu-pillola` 42 px | Altezze diverse, la seconda sotto 44; il bordo tratteggiato vuol dire «scelta» in un posto e «vuoto» in un altro | Media |
| 14 | Tabelle dei punti | bu, s4, sc, sn, ts + `.fine-punti` | 6 tabelle: allineamenti dei numeri, righe del totale e colori diversi | Media |
| 15 | «Momento» | bu, cu, s4, sm, mr | 5 aspetti e 5 posizioni: la frase «tocca a…» non è mai nello stesso punto dello schermo | Media |
| 16 | «Ultima carta» / «carta nuova» | sc, rm, bu, ts | 4 segni diversi, uno blu (confuso con la coppia blu) | Media |
| 17 | Pulsante ricolorato per pagina | `base.css:30-31`, `partita.css:15-16` | Lo stesso `.btn` è inchiostro nel menu, giallo sul telefono, di nuovo inchiostro nella fine con `!important`: non esiste un'«azione principale» riconoscibile | Media |
| 18 | Menu sulla TV | `menu.css` | Il menu non scala: su 1920 px testi da 14 a 22 px (la partita invece scala con `tv.css:2`) | Media |
| 19 | Icone del catalogo | `menu.js` (tile), `cards.js` (`seme-*`) | Le carte del catalogo usano i semi «moderni» mentre il mazzo predefinito è napoletano; il seme di ogni gioco è casuale (Burraco ha coppe ma si gioca con le francesi) | Media |
| 20 | Tombola | `games/tombola/style.css` | Numero segnato bianco su `#2FA66A`: 3,04:1 a 16,8 px; tre colori diversi per «uscito» (tabellone, cartella, ultimo numero) | Media |
| 21 | Figure del Mercante | `games/mercante-in-rete` | Sono emoji (rapporto 1,35, non 1,6), cambiano da sistema a sistema (DA VERIFICARE SU IPHONE); nome della figura in inchiostro su blu `#3F7CF0` 4,2:1 a 11,7 px | Media |
| 22 | Bersagli piccoli | `trasmissione.css:14`, `salotto.css:11`, `cards.css:39`, `.bu-pillola`, `base.css:32` | «Trasmetti sulla TV» 76×40 in **tutti** i giochi; le quattro `summary` del salotto 296×32; `.link` circa 39 px di altezza; sulla TV `.tv-trasmetti .btn` 44 px (tvOS chiede almeno 56) | Media |
| 23 | Testo «spento» con l'opacità | ovunque (`.nota .85`, nomi `.9`, dati `.6`) | Il contrasto dipende dal fondo: testo a `.6` sul panno = 3,97:1 | Media |
| 24 | Pulsante disattivato | `base.css:29` | Opacità `.45`: «Dai il via» disattivato a 2,58:1 e non si capisce perché è spento (nessuna spiegazione accanto) | Media |
| 25 | Parola «monete» | Mercante in rete («45 monete»), famiglia `monete` proposta in `04-architettura-navigazione.md` | La regola del progetto parla di **gettoni** di gioco; «monete» non è vietata ma richiama il denaro: da decidere con il supervisore | Media |
| 26 | Fine partita | `.tel-fine` e `.tv-fine` | Due disegni diversi per lo stesso risultato (carta bianca a tutta larghezza sul telefono, riquadro con bordo nero sulla TV) | Bassa |
| 27 | Posti vuoti | 5 giochi | Bordo tratteggiato con alfa da .25 a .45: sul panno 1,86:1 a .25, si vede appena | Bassa |
| 28 | Dorso | `cards.js` (`backHTML`), Mercante | Tratteggio fine di 2 px ogni 9 px: nei dorsi piccoli della TV (37 px) fa sfarfallare; il Mercante ha un dorso diverso | Bassa |
| 29 | Raggio delle carte | `cards.css` | `.12 × cw` è più tondo di una carta vera (circa .06-.08); 4 raggi diversi tra hub e giochi | Bassa |
| 30 | Animazione `galleggia` | giochi | Anima `margin-top` (ricalcola la pagina a ogni fotogramma) invece di `transform` | Bassa |
| 31 | Zero barrato | Atkinson Hyperlegible Next | Nei punteggi lo zero ha la barra («10» si legge «1Ø»); la funzione `zero` non lo toglie [misurato, schermata `team/ds/out/feat.png`]. Bricolage ha lo zero semplice | Bassa |
| 32 | Nome `.mano` | `partita.css` e giochi | `.mano` è la mano di carte, ma nei testi «mano» è anche il giro di gioco: ambiguo per chi scrive il CSS | Bassa |

---

## 2. Contrasti e bersagli misurati

Metodo [misurato]: per ogni testo visibile lo script prende colore, opacità ereditata e fondo composto (anche
semitrasparente) e calcola il rapporto WCAG 2.x (soglia 4,5:1, 3:1 per testo ≥ 24 px o ≥ 18,66 px in grassetto). I
bersagli sono `a`, `button`, `input`, `select`, `summary`, `[data-play]`, `[role=button]` visibili, con il loro
riquadro. Le carte: larghezza, altezza e dimensione dell'indice (`.carta-angolo`).

Totale: **122 testi sotto soglia su 2.313** misurati.

### 2.1 Testi sotto soglia

| Dove | Testo | Colori | Rapporto | Soglia |
|---|---|---|---|---|
| Menu feste, «Presto» e note | `li` della lista «presto» | `#F4D1C6` su `#C8362F` | 3,68 | 4,5 |
| Menu feste, motto e nota del mondo | `.motto`, `.mondo-nota` | `#FAE5D9` su `#C8362F` | 4,28 | 4,5 |
| Menu feste, schede dei mondi | `.mondi a` | `#FFF8EC` su `#D05149` | 4,02 | 4,5 |
| Menu feste, scelta del modo | `.modo span` | `#F8E1D5` su rosso | 4,15 | 4,5 |
| Menu feste, piede | `.inizio-piede` | `#F1C8BD` su rosso | 3,40 | 4,5 |
| Menu feste, errore | `.errore` | `#8A1410` su `#C8362F` | **1,84** | 4,5 |
| Briscola, Scopa | «Coppia gialla» | `#E7BA3F` (opacità .9) su `#0E5A4F` | 4,44 | 4,5 |
| Briscola, Scopa | «Coppia blu» | `#8EB6ED` (opacità .9) su `#0E5A4F` | 3,87 | 4,5 |
| Tressette | nome della coppia blu | `#9CC0FF` su `#0E5A4F` | 4,39 | 4,5 |
| Scala 40, Cucù | nome di chi è di turno | `#FFC53D` su `#137064` | 3,77 | 4,5 |
| Mercante in rete | «45 monete» | `#FFC53D` su `#137064` | 3,77 | 4,5 |
| Mercante in rete | nome della figura | `#15202B` su `#3F7CF0` | 4,20 | 4,5 |
| Tombola | numero segnato | `#FDFDFB` su `#2FA66A` | 3,04 | 4,5 |
| Sette e mezzo | indice delle carte di chi ha sballato o è fuori (opacità .5, `.sm-st-sballato`, `.sm-st-fuori`) | `#938978` su `#FBF3DC` | 3,12 | 4,5 |
| Salotto | «Dai il via» disattivato | opacità .45 | 2,58 | 4,5 |

Coppie della tavolozza di oggi (per capire da dove vengono i problemi):

| Coppia | Rapporto | Esito |
|---|---|---|
| inchiostro `#15202B` su tovaglia `#FFC53D` | 10,45 | ok |
| `#FFF8EC` su tovaglia delle feste `#C8362F` | 4,94 | ok ma al limite: ogni variante più chiara cade |
| grigio `#5B6672` su carta `#FDFDFB` | 5,75 | ok |
| carta `#FDFDFB` su panno `#0E5A4F` | 7,95 | ok |
| denari `#FFC53D` su panno | 5,13 | ok |
| denari su `--panno-3` `#137064` | 3,77 | **no** (per testo normale) |
| coppe `#F0524B` su panno | 2,32 | **no**: le coppe non possono essere testo sul tavolo |
| inchiostro su coppe | 4,72 | ok |
| spade `#3F7CF0` (focus) su tovaglia / panno / feste | 2,49 / 2,06 / 1,33 | **no** (serve 3:1 per un contorno) |
| bastoni `#2FA66A` con testo bianco | 3,04 | **no** |
| testo a opacità .6 sul panno | 3,97 | **no** |
| bordo a opacità .25 sul panno | 1,86 | **no** per un controllo (serve 3:1) |

### 2.2 Dimensioni del testo

Telefono (360×640), testo più piccolo per pagina [misurato]:

| Pagina | Testo più piccolo | Che cosa è |
|---|---|---|
| Inizio, catalogo, scheda, salotto | 12,6-14,7 px | note e dati: accettabile, ma senza scala |
| Scelta del mazzo (`#/mazzo`, e nel salotto) | **6,8 px** (figura), 7,2 px (indice) | carte d'anteprima troppo piccole |
| Briscola | 12,1 (indice) | ok al limite |
| Scopa | 10,8 (indice), 10,9 («Coppia gialla») | sotto |
| Scopone | 10,0 | sotto |
| Tressette | **4,5** (indice) | illeggibile |
| Rubamazzo | 6,8 (indice) | illeggibile |
| Burraco | 6,5 (indice) | illeggibile |
| Scala 40 | 6,7 (indice), 8,7 (`.s4-etichetta`) | illeggibile |
| Sette e mezzo | **4,1** (indice) | illeggibile |
| Cucù | 9,9 (`.cu-etichetta`) | sotto |
| Tombola | 14,4 | ok |
| Mercante in rete | 8,3 (`.mr-ruolo`) | sotto |

TV (1920×1080): la partita scala con `font-size: clamp(16px, 1.55vw, 34px)` (29,8 px). Testo più piccolo: quasi sempre
≥ 23 px, ma indice di Burraco 18,1, `.mr-ruolo` 19,3, `.s4-etichetta` 20,8, `.cu-etichetta` 21,4, indice dei mazzetti
di Tressette **10,7**. Il salotto della TV è il migliore: minimo 26,8 px. Il **menu** sulla TV non scala (14-22 px).
Riferimento: Apple indica per tvOS testo predefinito 29 pt e minimo 23 pt [da fonte:
https://developer.apple.com/design/human-interface-guidelines/accessibility].

### 2.3 Bersagli da toccare

| Elemento | Misura | Dove | Esito (≥ 44×44) |
|---|---|---|---|
| «Trasmetti sulla TV» (`.tel-tv`) | 76×40 | tutti gli 11 giochi, telefono | **no** |
| `summary` del salotto («Cambia gioco», «Varianti delle regole», «Fai entrare gli altri», «Il tuo mazzo di carte») | 296×32 | salotto, telefono | **no** |
| `.bu-pillola` («Per seme», «Per valore», «Togli la scelta») | 98-156×42 | Burraco | **no** |
| `.link` | circa 39 di altezza (padding 8 + riga) [dal codice] | menu, salotto | **no** (non comparso nelle pagine misurate) |
| `.tv-trasmetti .btn` | 44 | TV | sì per il tatto, ma per il telecomando tvOS chiede 66 (minimo 56) [da fonte, stesso link] |
| Tutto il menu (4 schermi, due stagioni) | ≥ 44 | — | sì |
| Carte giocabili nella mano | ≥ 45×73 (Scala 40) | — | sì |

Nota: la soglia AA di WCAG 2.2 è 24×24 (2.5.8), quella AAA 44×44 (2.5.5) [da fonte: https://www.w3.org/TR/WCAG22/].
Per un gioco da toccare in fretta, con il pollice, si tiene 44.

### 2.4 Carte: misure per contesto [misurato]

| Contesto | Misura (L×A) | Indice | Note |
|---|---|---|---|
| Tavolo TV (`--cw: 17vh`) | 184×294 | 33 px | ok; Briscola 204×306 |
| Mano telefono, Briscola (360) | 104×167 | 22,9 px | ok |
| Mano telefono, Briscola (Pixel 7) | 119×191 | 26 px | ok |
| Mano Scopone / Tressette / Burraco | 60×97 · 61×98 · 59×95 | 10,4-13 px | al limite |
| Mano Scala 40 | 45×73 | 9,1 px | sotto |
| Tavolo telefono, Tressette (mazzetti) | 25×40 | 4,5 px | illeggibile |
| Tavolo telefono, Sette e mezzo | — | 4,1-6 px | illeggibile |
| Dorsi «mini» accanto ai nomi | 15, 16, 22 px di larghezza | — | tre misure |
| Dorsi «mini» sulla TV | 37×59 | — | ok, ma il tratteggio fine sfarfalla |
| Anteprima nella scelta del mazzo | — | 7,2 px | illeggibile |

Proporzione: oggi tutte le carte sono 1:1,6, uguale alle napoletane vere (circa 51×82 mm [da fonte: scheda di un
rivenditore Dal Negro, https://www.trovaprezzi.it/Fprezzo_giochi-da-tavolo_dal_negro_carte_napoletane.aspx]). Le
francesi vere sono 63×88 (1:1,4): oggi in Burraco e Scala 40 sono disegnate 1:1,6 (decisione al §5).

### 2.5 Trabocchi

Solo `#/entra`: `scrollWidth` 433 su 360 e 434 su 412. Nessun altro trabocco orizzontale nelle 93 pagine misurate.

---

## 3. Direzioni di identità

### 3.1 Riferimenti guardati

| Prodotto | Che cosa si vede | Che cosa ci insegna |
|---|---|---|
| CardGames.io, https://cardgames.io/ [verificato] | Catalogo come **pannello verde panno** con riquadri bianchi, uno per gioco, ognuno con il disegno delle sue carte; fondo azzurro sul computer, sul telefono tutto verde; carattere da insegna per il logo; una mascotte («Bill») con il fumetto | Il panno verde dice subito «giochi di carte»; un riquadro per gioco con le **sue** carte si riconosce senza leggere |
| Board Game Arena, https://boardgamearena.com/ [verificato] | Guscio chiaro e neutro, **un solo colore d'azione** (blu, «Inizia a giocare gratis»), una fascia grafica colorata, i numeri della comunità grandi | Guscio calmo e un'unica azione forte: i giochi portano il colore, non il menu |
| jackbox.tv, https://jackbox.tv/ [verificato] | Pagina del telefono: due campi grandi (codice della stanza, nome) e un pulsante enorme; lo stesso guscio per tutti i giochi | Sul telefono: una cosa per volta, campi grandi, un'azione |
| jackboxgames.com, https://www.jackboxgames.com/ [verificato] | Sito scuro con illustrazioni colorate in 3D, da «serata» | Il buio mette in risalto il gioco: utile per la TV la sera |
| AirConsole, https://www.airconsole.com/ [verificato] | Fondo scuro `#1F1F1F` circa, accento verde acido, «Usa lo smartphone come controller», due pulsanti a pillola | Il «telefono + TV» comunicato in una frase; il tono è da videogioco |
| Lichess, https://lichess.org/ [verificato, telefono] | Fondo grigio caldo, griglia di riquadri grandi per partire subito, poi tre righe (crea, sfida, contro il computer) | Partire con un tocco; niente decorazioni |
| Clubhouse Games: 51 Worldwide Classics [da fonte: https://en.wikipedia.org/wiki/Clubhouse_Games:_51_Worldwide_Classics] | Raccolta di giochi tradizionali presentata in modo caldo e domestico, con una breve storia di ogni gioco; la presentazione è stata lodata dalla critica | I giochi tradizionali chiedono calore e un po' di racconto, non l'aspetto da casinò |
| Apple HIG, accessibilità [da fonte: https://developer.apple.com/design/human-interface-guidelines/accessibility] | tvOS: testo 29 pt (minimo 23), controlli 66×66 pt (minimo 56); iOS: 44×44 pt | Misure minime per TV e telefono |
| Android TV, layout [da fonte: https://developer.android.com/design/ui/tv/guides/styles/layouts] | Margini di sicurezza 58 dp ai lati e 28 dp sopra e sotto su 960×540 dp (circa il 5%), 12 colonne da 52 dp, spazio 20 dp | Area sicura e griglia della TV |

Le schermate stanno solo nella cartella di lavoro (`team/shots/ds-identita/`), non nel repository.

### 3.2 Direzione A · «Circolo» (panno e ottone)

**L'idea in una riga**: il circolo del paese; panno verde dappertutto, ottone e carta avorio, numeri con le grazie.

- **Tavolozza**: panno `#0E4D3F` (fondo di tutte le pagine), panno scuro `#0A3A30`, avorio `#F4EEDF` (testo sul panno
  8,43:1 e pannelli), ottone `#C9A04E` (accento: sul panno solo 4,01:1, quindi solo testi grandi o pulsanti ottone con
  testo inchiostro, 7,39:1), bordeaux `#7A2430` (marca; avorio sopra 8,55:1), inchiostro `#121815`.
- **Caratteri**: **Fraunces** (OFL, variabile, `@fontsource-variable/fraunces`) per titoli e numeri + Atkinson
  Hyperlegible Next per i testi. Peso in più da misurare (un carattere variabile latino in più).
- **Motivi**: filetti doppi in ottone, targhette, cornici sottili, numeri con le grazie.
- **Schermate**: inizio = panno con scaffali di carte avorio; scheda del gioco = foglio avorio con titolo con le grazie;
  salotto = panno con targhe ottone per i posti; partita = come oggi; TV = panno con cornice ottone.
- **Riferimenti**: CardGames.io (il panno come superficie del catalogo), Lichess (sobrietà, riquadri grandi), Android
  TV (fondo scuro e uniforme che regge bene a distanza).
- **Pro**: un'unica superficie, nessun cambio tra menu e partita, ottima sulla TV.
- **Contro**: è l'aspetto «di genere» (panno, ottone, bordeaux): **richiama la sala da gioco e il casinò**, proprio
  quello che il progetto non vuole (niente denaro). Un carattere in più. Poco riconoscibile.

### 3.3 Direzione B · «Tavolata: carta, panno e vermiglio» (raccomandata)

**L'idea in una riga**: la tavola di casa dopo cena; fuori dal gioco una tovaglia a quadretti su carta crema, appena
c'è un tavolo il panno verde.

- **Tavolozza** (valori completi nei token del §4.2):
  - crema `#FAF5EA` (fondo fuori dal gioco), crema chiara `#FFFDF8` (pannelli e carte del catalogo), crema scura
    `#F1E8D6` (zone incassate), inchiostro `#1D2320` (testo, 14,7:1 sul crema), grigio caldo `#545C57` (testo
    secondario, 6,3:1);
  - panno `#0F4B3F` (tavolo; testo `#F6F1E4` 8,9:1), panno alto `#17604F`, panno scuro `#0A3A31`, salvia `#BCD2C8`
    (testo secondario sul panno, 6,3:1);
  - **vermiglio** `#B8321F` (marca, azione principale; testo crema sopra 5,9:1; come testo su crema 5,5:1);
  - **oro** `#F2B33D` (turno, selezione, «tocca a te»; inchiostro sopra 8,6:1; sul panno 5,4:1);
  - azzurro `#8CC4FF` (seconda coppia, 5,5:1 sul panno), focus azzurro scuro `#1F57C3` su carta (6:1), bianco sul
    panno (10:1);
  - tovaglia delle feste `#7E211B` (tavolo dei giochi di Natale; testo 8,8:1), legno `#5B3A22` (futuri giochi da
    tavolo; testo 9:1).
- **Caratteri**: **Bricolage Grotesque** (titoli, numeri, punteggi; zero senza barra) e **Atkinson Hyperlegible Next**
  (testi, si legge dal divano). Già nel progetto, OFL, nessun peso in più.
- **Motivi**:
  1. il **bordo della tovaglia**: una fascia a quadretti (vichy) di 0,75 rem in cima alle pagine fuori dalla partita,
     vermiglio al 50% su crema; fatta con due `linear-gradient`, niente immagini;
  2. l'**ombra d'appoggio**: ombra piena di 4 px sotto, senza sfocatura, per tutto ciò che «sta sul tavolo» (pulsanti,
     carte del catalogo); nella partita le carte hanno un'ombra morbida vera;
  3. il **logo**: un tavolo verde visto dall'alto, quattro posti colorati (oro, corallo, azzurro, salvia) e una carta
     crema al centro, più la parola «Tavolata» in Bricolage 800; leggibile a 16 px;
  4. ogni gioco ha la **tinta della sua famiglia** e il suo **emblema** fatto con le sue carte (§4.9);
  5. le **tovaglie del tavolo** per famiglia: panno verde (carte), tovaglia rossa delle feste (Natale), legno (giochi da
     tavolo, P2). Cambiano solo il tavolo, non i componenti.
- **Schermate**:
  - **inizio = catalogo** (come propone l'Agente 3): bordo a quadretti, logo, campo «Hai un codice?» a portata di
    pollice, scaffale **Classici** sempre per primo, poi Giochi di Natale, poi In arrivo; ogni gioco una carta crema
    chiara con fascia della tinta di famiglia, emblema, nome in Bricolage 800 e due dati (giocatori, durata);
  - **scheda del gioco**: testata nella tinta del gioco con emblema e nome grande, «in breve», tre passi, dati,
    pulsante vermiglio «Gioca» in basso a tutta larghezza;
  - **salotto** (sul telefono e sulla TV): si passa sul panno: è già «il tavolo»; codice grande in Bricolage, posti come
    righe con avatar colorati, passi «Prepara il tavolo», pulsante oro «Dai il via» quando si può;
  - **partita sul telefono**: panno; in alto barra sottile (menu del tavolo, nome del gioco, TV); al centro il tavolo
    compatto; sopra la mano la riga del **momento** sempre allo stesso posto; in basso il **cassetto** panno scuro con
    la mano e la barra delle azioni;
  - **TV**: panno a tutto schermo, area sicura del 5%, barra in alto (logo, gioco, codice), posti intorno, carte al
    centro a 15 vh, momento sempre in alto al centro, punti in alto a destra; testo minimo 24 px.
- **Riferimenti**: Board Game Arena (guscio calmo e un solo colore d'azione), jackbox.tv (una cosa per volta sul
  telefono, stesso guscio per tutti i giochi), CardGames.io (ogni gioco riconoscibile dalle sue carte), Clubhouse Games
  (calore domestico per i giochi tradizionali).
- **Pro**: calda e di casa, lontana dal casinò; tiene i caratteri e l'idea «tovaglia e panno» di oggi (continuità);
  il crema riposa più del giallo pieno a tutta pagina; il vermiglio dà una marca italiana e riconoscibile con contrasti
  validi; i colori dei semi tornano sulle carte.
- **Contro**: due superfici (crema e panno) da tenere coerenti: si risolve con i **ruoli** del §4.2 (gli stessi
  componenti cambiano valori secondo la superficie). Il crema sulla TV abbaglia: **la TV è sempre panno**.

### 3.4 Direzione C · «Sera» (fondo notte, carte sotto la lampada)

**L'idea in una riga**: la sera davanti alla TV; fondo notte, il tavolo illuminato come da una lampada.

- **Tavolozza**: notte `#121826` (fondo), notte alta `#1B2233` (pannelli), testo `#F3F1EC` (15,7:1), testo secondario
  `#A9B1C2` (8,2:1 sulla notte, 7,4 sui pannelli), oro `#F5B841` (accento e azione; inchiostro sopra 10:1), panno
  «sotto la lampada» `#13574A` (tavolo; testo 7,5:1) con alone radiale.
- **Caratteri**: Bricolage Grotesque + Atkinson Hyperlegible Next.
- **Motivi**: alone di luce sul tavolo (`radial-gradient`), superfici scure a strati, accenti oro, icone a linea chiara.
- **Schermate**: tutto scuro; il catalogo è una griglia di carte scure con l'emblema illuminato; scheda e salotto su
  notte; partita con il panno illuminato al centro; TV uguale.
- **Riferimenti**: AirConsole (scuro con un accento acceso, «telefono come controller»), jackboxgames.com (la serata),
  Apple tvOS e Android TV (testi e controlli grandi, area sicura).
- **Pro**: ottima di sera e sulla TV, contrasti alti, nessun abbagliamento.
- **Contro**: tono da videogioco, meno familiare per i giocatori più anziani di briscola e tombola; di giorno sul
  telefono è cupa; il Natale e i giochi di famiglia ci stanno meno bene.

### 3.5 Confronto e raccomandazione

| Criterio | A Circolo | B Tavolata | C Sera |
|---|---|---|---|
| Calore, «di casa» | medio | **alto** | basso |
| Lontananza dal casinò e dal denaro | **bassa** | alta | media |
| Leggibilità sulla TV a 3 m | alta | alta (TV sempre panno) | alta |
| Leggibilità di giorno sul telefono | media | **alta** | media |
| Continuità con oggi (caratteri, idea) | media | **alta** | media |
| Peso (caratteri in più) | +1 carattere | 0 | 0 |
| Riconoscibilità | bassa | **alta** (quadretti, vermiglio, logo) | media |

**Raccomando B «Tavolata: carta, panno e vermiglio»**. Tiene ciò che funziona oggi (panno, caratteri, carte bianche),
toglie il giallo pieno che stanca e che fa male ai contrasti, dà una marca riconoscibile (quadretti, vermiglio, logo
del tavolo) e non somiglia a una sala da gioco. Dalla C si prende una cosa: **la TV resta sempre scura (panno)**.

**Natale come tocco di stagione** (dal 1/12 al 6/1, come oggi e come propone l'Agente 3):
1. il bordo a quadretti diventa **rosso e verde** con una stellina oro nel logo;
2. sullo scaffale Giochi di Natale un nastrino «È tempo di feste»; l'ordine resta **Classici, Natale, In arrivo**, e
   l'ultimo scaffale aperto di default è **Classici**;
3. i giochi di Natale hanno la **tovaglia rossa** (`.tavolo-feste`) sul loro tavolo, tutto l'anno;
4. **nessuna ricolorazione globale**: niente `:root[data-stagione="feste"]` che cambia la marca o il fondo.

---

## 4. Design system v2

### 4.1 Principi

1. **Ruoli, non colori**: i componenti usano solo ruoli (`--testo`, `--superficie`, `--marca`…). Le superfici («carta»
   e «tavolo») e le tovaglie cambiano i valori dei ruoli; i componenti restano uguali.
2. **Una cosa, un segno**: il turno è sempre la pillola oro con il puntino; la selezione è sempre l'oro; il focus è
   sempre l'anello azzurro (su carta) o bianco (sul tavolo); l'azione principale è sempre vermiglio (su carta) o oro (sul
   tavolo).
3. **Mai solo il colore**: turno = pillola + puntino + «Tocca a…»; coppie = pallino ● e quadratino ■ + nome; carte non
   giocabili = più scure + `aria-disabled` + suggerimento al tocco.
4. **Misure in `rem`**: sulla TV la radice cresce e tutto scala insieme; le carte in `--cw`, i giochi in `em`.
5. **CSS vecchio**: solo regole che girano su Chromium 94 (§4.3).

### 4.2 Token (da copiare in `apps/hub/src/tokens.css`)

Verificati in una pagina di prova (`team/ds/specimen/tel.html` e `tv.html`, con questi token e i componenti
dell'Appendice A): **0 testi sotto soglia**, testo minimo 15 px sul telefono e 28,1 px sulla TV, nessun bersaglio
sotto 44 px. La pagina di prova non è una prova sui dispositivi veri.

```css
/* Tavolata · token del design system v2 «carta, panno e vermiglio».
   Solo custom properties e selettori semplici: niente nesting, :has, color-mix, @layer, container queries
   (browser delle TV: Chromium 94-108). Le misure sono in rem: sulla TV la radice cresce e tutto scala insieme. */

/* ---------- 1. Tavolozza: non usarla nei componenti, usare i ruoli del punto 2 ---------- */
:root {
  --crema-50: #FFFDF8;  --crema-100: #FAF5EA; --crema-200: #F1E8D6; --crema-300: #E3D6BD; --crema-600: #7A6F5C;
  --inchiostro-900: #1D2320; --inchiostro-600: #545C57;
  --verde-950: #072B24; --verde-900: #0A3A31; --verde-800: #0F4B3F; --verde-700: #17604F; --verde-200: #BCD2C8;
  --vermiglio-700: #A72D1C; --vermiglio-600: #B8321F; --vermiglio-200: #FFB3A3;
  --oro-400: #F2B33D; --oro-200: #FFE3A3; --oro-800: #8A5A00;
  --azzurro-300: #8CC4FF; --azzurro-700: #1F57C3;
  --salvia-300: #8FE0B0; --verde-ok-700: #1E7A48; --rosso-errore-700: #B3261E;
  --feste-900: #5E1813; --feste-800: #7E211B; --feste-700: #96302A;
  --legno-900: #4A2F1B; --legno-800: #5B3A22;
  --bianco: #FFFFFF; --nero: #000000;
}

/* ---------- 2. Ruoli sulla superficie «carta» (menu, scheda, pannelli) ---------- */
:root {
  --sfondo: var(--crema-100);             /* fondo della pagina fuori dal tavolo */
  --superficie: var(--crema-50);          /* pannelli, carte del catalogo, dialoghi */
  --superficie-bassa: var(--crema-200);   /* chip, zone incassate, pulsante disattivato */
  --testo: var(--inchiostro-900);         /* 14,7:1 sul fondo */
  --testo-2: var(--inchiostro-600);       /* secondario: 6,3:1 (mai opacity sul testo) */
  --linea: var(--crema-300);              /* separatori decorativi */
  --linea-forte: var(--crema-600);        /* bordi di campi e controlli: 4,5:1 */
  --marca: var(--vermiglio-600);          /* azione principale, logo, link importanti: crema sopra 5,9:1 */
  --marca-premuto: var(--vermiglio-700);
  --su-marca: var(--crema-50);
  --attenzione: var(--oro-400);           /* turno, selezione, «tocca a te» */
  --su-attenzione: var(--inchiostro-900); /* 8,6:1 sull'oro */
  --attenzione-testo: var(--oro-800);     /* «oro» come testo su carta: 5,5:1 */
  --ok: var(--verde-ok-700);
  --errore: var(--rosso-errore-700);      /* 6:1 su carta */
  --fuoco: var(--azzurro-700);            /* anello del focus: 6:1 su carta, 3,5:1 sull'oro */
  --velo: rgba(10, 58, 49, .62);          /* dietro ai dialoghi */
  --tinta-gioco: var(--verde-800);        /* la mette ogni gioco o famiglia (§4.9) */
  --carta-bordo: #9C8A66;                 /* bordo delle carte da gioco: 3,1:1 sul crema */
}

/* ---------- 3. Superficie «tavolo»: stesse variabili, valori per il panno ----------
   Si applica al contenitore (body della partita e del salotto, pagina della TV, .su-tavolo).
   Le tovaglie cambiano solo le quattro variabili --tavolo*. */
:root {
  --tavolo: var(--verde-800); --tavolo-alto: var(--verde-700); --tavolo-basso: var(--verde-900);
  --tavolo-testo-2: var(--verde-200);
}
.tavolo-feste { --tavolo: var(--feste-800); --tavolo-alto: var(--feste-700); --tavolo-basso: var(--feste-900); --tavolo-testo-2: #F2CFC6; }
.tavolo-legno { --tavolo: var(--legno-800); --tavolo-alto: #6B4529; --tavolo-basso: var(--legno-900); --tavolo-testo-2: #E6D3BF; }
.su-tavolo, body[data-pagina="tv"], body[data-pagina="telefono"], .tavolo-feste, .tavolo-legno {
  --sfondo: var(--tavolo);
  --superficie: var(--tavolo-alto);
  --superficie-bassa: var(--tavolo-basso);
  --testo: #F6F1E4;                        /* 8,9:1 sul panno, 8,8 sulla tovaglia rossa, 9 sul legno */
  --testo-2: var(--tavolo-testo-2);        /* 6,3:1 sul panno, 6,9 sulla tovaglia rossa, 7 sul legno */
  --linea: rgba(246, 241, 228, .22);       /* decorativa */
  --linea-forte: rgba(246, 241, 228, .55); /* controlli: 3,85:1 */
  --marca: var(--oro-400);                 /* sul tavolo l'azione principale è oro */
  --marca-premuto: #E0A12C;
  --su-marca: var(--inchiostro-900);
  --attenzione-testo: var(--oro-400);      /* 5,4:1 sul panno (sul panno alto usare la pillola oro) */
  --ok: var(--salvia-300);
  --errore: var(--vermiglio-200);          /* 5,8:1 sul panno */
  --fuoco: var(--bianco);                  /* 10:1 sul panno, diverso dall'oro della selezione */
  --coppia-a: var(--oro-400);              /* coppia «oro»: pallino ● */
  --coppia-b: var(--azzurro-300);          /* coppia «azzurra»: quadratino ■ (5,5:1) */
  background-color: var(--sfondo); color: var(--testo);
}

/* ---------- 4. Giocatori (avatar con l'iniziale in inchiostro: ≥ 6,5:1) ---------- */
:root {
  --giocatore-1: #F2B33D; --giocatore-2: #F4876B; --giocatore-3: #8CC4FF; --giocatore-4: #8FD6A8;
  --giocatore-5: #C7A9F2; --giocatore-6: #F3A6C4; --giocatore-7: #6FD0CB; --giocatore-8: #E2CFA6;
}

/* ---------- 5. Tinte dei giochi (fascia e icona; testo crema sopra ≥ 4,5:1) ---------- */
:root {
  --gioco-verde: #2E7D4F; --gioco-ocra: #A06A0A; --gioco-blu: #2F5FA8; --gioco-rosso: #B8321F;
  --gioco-viola: #6A4C9C; --gioco-petrolio: #1F7272; --gioco-arancio: #B4531B; --gioco-prugna: #7B3F61;
  --gioco-feste: #7E211B;
}

/* ---------- 6. Tipografia ---------- */
:root {
  --font-titoli: 'Bricolage Grotesque Variable', 'Trebuchet MS', sans-serif;
  --font-testi: 'Atkinson Hyperlegible Next Variable', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --font-numeri: var(--font-titoli);   /* punteggi e contatori: zero senza barra */
  /* scala (telefono e computer con radice 16 px; tra parentesi la TV a 1920 con radice 30 px) */
  --fs-1: .8125rem;  /* 13 (24)  didascalie: mai informazioni di gioco */
  --fs-2: .9375rem;  /* 15 (28)  testo secondario, dati, etichette */
  --fs-3: 1.0625rem; /* 17 (32)  testo, pulsanti, nomi al tavolo */
  --fs-4: 1.25rem;   /* 20 (38)  pulsanti grandi, «tocca a te», nomi dei giochi */
  --fs-5: 1.5rem;    /* 24 (45)  titoli di sezione, punteggi */
  --fs-6: 2rem;      /* 32 (60)  titolo della pagina */
  --fs-7: 2.75rem;   /* 44 (83)  titolo della scheda, risultato */
  --fs-8: 4rem;      /* 64 (120) logo grande, codice del tavolo, numero della tombola */
  --interlinea-stretta: 1.1; --interlinea-titoli: 1.15; --interlinea-testo: 1.45;
  --peso-testo: 400; --peso-forte: 700; --peso-titolo: 750; --peso-display: 800;  /* mai 900: i caratteri si fermano a 800 */
  --spaziatura-maiuscole: .06em;
}
html { font-size: 100%; }
/* pagina della TV: tutto ciò che è in rem cresce con lo schermo (30 px a 1920, 20 px a 1280, mai sotto 16) */
html[data-schermo="tv"] { font-size: max(16px, 1.5625vw); }

/* ---------- 7. Spazi (rem: crescono sulla TV) ---------- */
:root {
  --sp-1: .25rem; --sp-2: .5rem; --sp-3: .75rem; --sp-4: 1rem; --sp-5: 1.5rem; --sp-6: 2rem; --sp-7: 3rem; --sp-8: 4rem;
  --margine-pagina: 1rem;        /* telefono; 1.5rem tablet, 2rem computer (§4.6) */
  --larghezza-testo: 38rem;      /* righe di testo leggibili */
  --larghezza-contenuto: 75rem;  /* 1200 px sul computer */
  --bersaglio: 2.75rem;          /* 44 px sul telefono; sulla TV 82 px (≥ 66 consigliati da tvOS) */
  --bersaglio-grande: 3.5rem;    /* 56 px: azioni principali */
  --area-tv-y: 5.2vh;            /* area sicura della TV (Android TV: 28 dp su 540) */
  --area-tv-x: 6vw;              /* (58 dp su 960) */
}

/* ---------- 8. Raggi, bordi, ombre ---------- */
:root {
  --r-1: .5rem;     /* 8: chip, campi piccoli */
  --r-2: .875rem;   /* 14: carte del catalogo, righe, pulsanti di scelta */
  --r-3: 1.375rem;  /* 22: pannelli, cassetto della mano, dialoghi */
  --r-pillola: 999px;
  --bordo-1: 1px; --bordo-2: max(2px, .125rem); --bordo-3: max(3px, .1875rem);
  --ombra-appoggio: 0 .25rem 0 rgba(29, 35, 32, .18);  /* la firma: oggetti appoggiati sulla tovaglia */
  --ombra-1: 0 .0625rem .125rem rgba(29, 35, 32, .10), 0 .125rem .5rem rgba(29, 35, 32, .08);
  --ombra-2: 0 .25rem .75rem rgba(29, 35, 32, .16);
  --ombra-3: 0 1rem 2.5rem rgba(0, 0, 0, .32);          /* dialoghi */
  --ombra-carta: 0 .125rem .375rem rgba(0, 0, 0, .32);
  --ombra-carta-alzata: 0 .75rem 1.25rem rgba(0, 0, 0, .38);
}

/* ---------- 9. Movimento ---------- */
:root {
  --dur-1: 120ms;  /* pressione, cambio di colore */
  --dur-2: 200ms;  /* selezione, comparsa di un avviso */
  --dur-3: 320ms;  /* una carta che va sul tavolo */
  --dur-4: 480ms;  /* distribuzione, carta che si gira, presa */
  --curva-esce: cubic-bezier(.2, .75, .25, 1);   /* arriva e si posa (quella di motion.js) */
  --curva-entra: cubic-bezier(.5, 0, .75, 0);    /* parte e se ne va */
  --curva-scambia: cubic-bezier(.45, 0, .2, 1);  /* da un posto all'altro */
  --curva-molla: cubic-bezier(.3, 1.35, .6, 1);  /* la carta scelta si alza */
}
@media (prefers-reduced-motion: reduce) {
  :root { --dur-1: 0ms; --dur-2: 0ms; --dur-3: 0ms; --dur-4: 0ms; }
}

/* ---------- 10. Livelli ---------- */
:root {
  --z-carta-alzata: 5; --z-barra: 10; --z-cassetto: 20; --z-avviso: 30; --z-suggerimento: 40;
  --z-dialogo: 50; --z-toast: 60; --z-blocco: 90;
}

/* ---------- 11. Carte (vedi §5) ---------- */
:root {
  --carta-rapporto: 1.6;    /* napoletane, circa 51 × 82 mm */
  --carta-raggio: .075;     /* × larghezza */
  --carta-angolo: .22;      /* altezza dell'indice × larghezza */
  --cw-mano: clamp(56px, 26vw, 128px);     /* mano fino a 5 carte; oltre si sovrappone (§5.3) */
  --cw-mano-lunga: clamp(56px, 17vw, 72px);/* mani da 8 a 14 carte, a ventaglio */
  --cw-tavolo-tel: clamp(56px, 16vw, 84px);/* mai sotto 56: indice ≥ 12 px */
  --cw-mini: 1.5rem;        /* dorsi accanto ai nomi, senza indice */
  --cw-indice: 2.5rem;      /* carta «solo indice» dentro un pulsante */
  --cw-tv: 15vh;            /* tavolo della TV (162 px a 1080) */
  --cw-tv-min: 11vh;        /* mai sotto: indice ≥ 26 px */
}
.m-francese52 { --carta-rapporto: 1.4; }  /* 63 × 88 mm, solo se il supervisore lo approva (P2, §5.1) */

/* ---------- 12. Alias dei nomi vecchi (solo durante la migrazione, da togliere a P1 finito) ---------- */
:root {
  --inchiostro: var(--inchiostro-900); --carta: var(--crema-50); --grigio: var(--inchiostro-600); --riga: var(--crema-300);
  --panno: var(--verde-800); --panno-2: var(--verde-900); --panno-3: var(--verde-700);
  --titoli: var(--font-titoli); --testi: var(--font-testi);
}
```

Note sui token:
- Gli **alias** del blocco 12 servono solo se si sceglie di cambiare l'aspetto subito; a P0 il file si importa **senza**
  il blocco 12 e senza toccare `--tovaglia`, così niente cambia sullo schermo (§6.1).
- I **semi** (`--denari`, `--coppe`, `--spade`, `--bastoni`) escono dall'interfaccia: restano solo dentro le carte
  (§5.6). Nell'interfaccia al loro posto ci sono `--attenzione`, `--errore`, `--coppia-a/b`, `--fuoco`.
- I ruoli di una tovaglia si ridichiarano **sullo stesso elemento** che ha la classe: una `var()` si risolve dove è
  dichiarata, quindi `.tavolo-feste` dentro un `body` panno non cambierebbe i ruoli se non fosse nella lista del blocco 3.
- `--marca` sul tavolo è oro: sul panno il vermiglio (2,1:1) non si legge come pulsante.

### 4.3 Regole del CSS per i browser delle TV (Chromium 94-108)

| Si usa | Non si usa (prima versione che lo ha) |
|---|---|
| custom properties, `calc()`, `min()`, `max()`, `clamp()` (79) | CSS nesting (112) |
| `gap` nel flex (84), `aspect-ratio` (88) | `:has()` (105) |
| `:is()`, `:where()` (88), `:focus-visible` (86) | `color-mix()` (111) |
| `inset` (87), `text-underline-offset` (87), `accent-color` (93) | container queries e unità `cqw` (105) |
| `env(safe-area-inset-*)`, `filter`, `clip-path: inset()` | `@layer` (99) |
| `<dialog>` e `::backdrop` (37) | `translate`/`scale`/`rotate` come proprietà separate (104): usare `transform` |
| `100vh` (con `100dvh` solo come seconda dichiarazione, come oggi in `partita.css:2`) | `dvh`/`svh` da soli (108), unità `lh` (109), `text-wrap: balance` (114) come requisito |
| `@media (hover: hover)`, `@media (prefers-reduced-motion)` | `@property` per animare i colori (85 ok, ma non serve: evitare) |

### 4.4 Componenti

Per ogni componente: **anatomia**, **misure** (telefono; sulla TV le stesse in rem crescono ×1,875), **varianti**,
**stati**. Gli stati comuni:
- **riposo**; **hover** solo dentro `@media (hover: hover)` (sfondo un passo più scuro o `--ombra-2`);
- **focus-visible**: `outline: var(--bordo-3) solid var(--fuoco); outline-offset: 2px` (anello azzurro su carta,
  bianco sul tavolo), sempre, anche sui pulsanti oro;
- **premuto**: `transform: translateY(.125rem)`, ombra d'appoggio tolta, colore `--marca-premuto`, `--dur-1`;
- **scelto**: oro (`--attenzione`) o pillola invertita con «✓»;
- **disattivato**: `--superficie-bassa` + `--testo-2`, niente opacità; accanto una riga che dice **perché**
  («Servono almeno 2 giocatori»);
- **in caricamento**: testo sostituito da tre puntini animati, larghezza invariata, `aria-busy="true"`.

Il CSS di riferimento (provato nella pagina di prova) è nell'Appendice A.

#### Pulsante `.btn`
- **Anatomia**: [icona 1,5 rem opzionale] + etichetta (verbo: «Gioca», «Dai il via», «Gioca questa carta»).
- **Misure**: altezza minima `--bersaglio-grande` (56 px), padding orizzontale `--sp-5`, raggio pillola, testo `--fs-3`
  700, ombra d'appoggio. `.grande`: 64 px, `--fs-4`, larghezza piena.
- **Varianti**: **principale** (`--marca`: vermiglio su carta, oro sul tavolo; **una sola per schermata**);
  **secondario** (trasparente, bordo `--linea-forte`); **testo** (sottolineato, altezza 44); **icona** (44×44,
  `--superficie-bassa`, sempre con `aria-label`); **attenzione** (oro: l'azione del turno sul tavolo);
  **scelta** (raggio `--r-2`, oro, con dentro carte «solo indice»: sostituisce i 5 pulsanti di presa dei giochi).
- **Stati**: tutti quelli comuni. Il pulsante non cambia colore secondo la pagina: cambia il ruolo `--marca`.

#### Pillola `.pillola` (scelta singola o multipla, filtro, ordine della mano)
- **Anatomia**: [«✓» se scelta] + etichetta breve.
- **Misure**: altezza 44, padding `--sp-4`, bordo `--bordo-2` `--linea-forte`, `--fs-2` 700, raggio pillola.
- **Varianti**: singola (`role="radio"` in un `role="radiogroup"`) o multipla (`aria-pressed`).
- **Stati**: scelta = sfondo `--testo`, testo `--sfondo`, «✓» davanti (non solo colore). Il tratteggio **non** si usa
  per le pillole (è riservato ai posti vuoti).

#### Scheda di categoria `.schede` (Classici | Giochi di Natale | In arrivo)
- **Anatomia**: binario `--superficie-bassa` con 2-4 voci, icona + nome.
- **Misure**: voci alte 44, `--fs-3` 750 Bricolage; binario con padding `--sp-1`, raggio pillola.
- **Stati**: corrente (`aria-current="page"`) = `--superficie` + `--ombra-1` + testo `--testo`; altre `--testo-2`.
  Ordine fisso: **Classici sempre per primo**.

#### Carta del gioco `.gioco` (catalogo)
- **Anatomia**: fascia in alto nella tinta della famiglia con l'**emblema** (carte vere del gioco, §4.9) · nome
  (Bricolage 800 `--fs-4`) · una riga di dati (giocatori, durata, con icone; `--fs-2` `--testo-2`; le cifre in
  `--font-numeri`, così «10 min» non diventa «1Ø min») · etichetta
  facoltativa in alto a destra («Nuovo», «Di stagione», «Contro il computer»).
- **Misure**: minimo 10,5 rem di altezza; 2 colonne sul telefono, 3 sul tablet, 4 sul computer e sulla TV; raggio
  `--r-2`; `--superficie`, bordo `--linea`, ombra d'appoggio. Tutta la carta è un unico link.
- **Stati**: hover = `--ombra-2` e −2 px; focus = anello; premuto = ombra tolta; «In arrivo» = senza ombra, etichetta
  «Presto», non è un link.

#### Pannello `.pannello` (scheda del gioco, salotto, fine partita)
- **Anatomia**: testata facoltativa `.pannello-testa` nella tinta del gioco (titolo crema) + corpo.
- **Misure**: padding `--sp-5`, raggio `--r-3`, `--ombra-1`. Sul tavolo prende `--superficie` (panno alto).

#### Dialogo `.dialogo` (lasciare il tavolo, regole, conferme)
- **Anatomia**: `<dialog>` con titolo (`--fs-5`), testo, barra delle azioni (principale a destra sul computer, sopra e a
  tutta larghezza sul telefono), pulsante chiudi (icona 44×44) in alto a destra.
- **Misure**: larghezza massima 28 rem, padding `--sp-5`, raggio `--r-3`, `--ombra-3`, velo `--velo`, livello
  `--z-dialogo`. Sul telefono si apre dal basso come foglio (raggio solo sopra).
- **Comportamento**: `showModal()` (il focus resta dentro), Esc e il tasto Indietro del telecomando chiudono, il focus
  torna a chi l'ha aperto. Comparsa `--dur-2` `--curva-esce`.

#### Suggerimento `.suggerimento` (tooltip e consigli)
- **Anatomia**: nuvoletta crema con freccia, testo `--fs-2`, larghezza massima 18 rem.
- **Regole**: sempre leggibile senza hover (si apre al tocco o al focus), si chiude da solo dopo 2 volte (lo dice
  l'Agente 3), livello `--z-suggerimento`.

#### Avviso e toast (`.avviso`, `.toast`)
- **Avviso** (nella pagina): barra a sinistra di 6 px (`--attenzione` informazione, `--errore` errore, `--ok`
  riuscito) + icona + testo `--fs-2`; sfondo `--superficie-bassa`; `role="status"` o `role="alert"` per gli errori.
  Sostituisce `.avviso-rete`, `.errore`, `.avviso-errore` e i colori diversi per pagina.
- **Toast** (sopra tutto, in basso): pillola inchiostro con testo crema 700, sparisce dopo 4 s (mai per errori che
  chiedono un'azione), `--z-toast`, `aria-live="polite"`.

#### Riga del giocatore con avatar `.riga` + `.avatar` (salotto, elenco dei posti)
- **Anatomia**: avatar (cerchio 2,25 rem nel colore `--giocatore-n`, iniziale in inchiostro Bricolage 800) · nome
  (`--fs-3` 700) · dettaglio («tu», «computer», «capotavola» con icona) · stato a destra (pronto, si è perso).
- **Misure**: altezza minima 3,25 rem (52 px), padding `--sp-2` `--sp-3`, raggio `--r-2`.
- **Stati**: chi si è perso = icona «rete persa» + «si è perso» in `--testo-2` (non opacità); computer = icona computer.

#### Posto al tavolo `.posto` (uguale in tutti i giochi)
- **Anatomia**: nome nella pillola `.posto-nome` (con ● o ■ della coppia) · dati `.posto-dati` («5 carte», «12
  punti», «3 prese»: **una riga, una informazione per cella**) · dorsi mini facoltativi.
- **Misure**: nome `--fs-3` 750 (sul telefono compatto `--fs-2`), dati `--fs-2`; nome con `text-overflow: ellipsis`
  dopo 10 caratteri, mai tagliato a metà sotto un altro testo.
- **Stati**: di turno; fuori dalla mano (nome barrato e «fuori» in `--testo-2`); compagno (●/■ uguale al tuo);
  si è perso.

#### Segno del turno `.posto.turno` (uno solo)
- **Sempre tre segni insieme**: bordo oro `--bordo-2` intorno al posto · nome nella **pillola oro** con testo
  inchiostro · **puntino** che pulsa davanti al nome (fermo con movimento ridotto). In più il **momento** dice «Tocca a
  Bruno» o «Tocca a te».
- Sul telefono di chi deve giocare: momento «**Tocca a te**» in oro + carte giocabili accese + vibrazione breve (se
  il telefono la permette; non verificato).

#### Momento `.momento` (che cosa succede adesso)
- **Anatomia**: una frase (`--fs-4` 750 Bricolage), parola chiave in `--attenzione-testo`, sotto una riga facoltativa
  `--fs-2` `--testo-2` («Briscola: denari», «Restano 12 carte»).
- **Posto fisso**: telefono = sopra la mano, sempre; TV = in alto al centro, sotto la barra. `aria-live="polite"`.

#### Tabella dei punti `.conti` (fine mano, fine partita, punti sulla TV)
- **Anatomia**: intestazione con i nomi (o coppie ●/■), righe delle voci (carte, denari, settebello, primiera…),
  riga del totale.
- **Misure**: celle `--sp-2` `--sp-3`, testo `--fs-2`, numeri **a destra** in Bricolage (zero senza barra), totale
  `--fs-4` 800 con riga sopra `--bordo-2`. Chi prende la voce: numero in 800 e «+1» in `--attenzione-testo`.
- Sostituisce le tabelle di bu, s4, sc, sn, ts e `.fine-punti`; sulla TV la stessa tabella cresce con la radice.

#### Barra delle azioni e cassetto (`.barra-azioni`, `.cassetto`)
- **Cassetto**: fondo `--tavolo-basso`, raggio `--r-3` solo in alto, padding con `env(safe-area-inset-bottom)`; dentro:
  momento, mano, barra delle azioni.
- **Barra**: al massimo 2 pulsanti uguali (`flex: 1`) o 1 principale; le azioni rare vanno nel menu del tavolo.

#### Etichetta `.etichetta` (chip informativo, non si tocca)
- Testo `--fs-2` (15 px) 700, **mai in maiuscolo spaziato**, padding `.125rem` `--sp-2`, raggio `--r-1`,
  `--superficie-bassa`; variante `.forte` oro con testo inchiostro. Sostituisce `cu-etichetta`, `s4-etichetta`, `sm-etichetta`,
  `mr-etichetta`, `mr-ruolo` e le altre 7.

#### Campo `input`
- Altezza 52, bordo `--bordo-2` `--linea-forte`, raggio `--r-1`, `--fs-3`; **larghezza 100% e `min-width: 0`** (il bug
  di `#/entra`); il campo del codice: Bricolage 800 `--fs-6`, `letter-spacing: .2em`, maiuscolo.

#### Carta da gioco nei contesti (`.carta`)
Gli stati li mette l'interfaccia, non il disegno della carta (dettagli e misure al §5):

| Stato | Segno | Note |
|---|---|---|
| normale | ombra `--ombra-carta` | — |
| giocabile (è il tuo turno) | normale + `cursor: pointer` | le altre si spengono: la differenza è data dalle non giocabili |
| non giocabile | `filter: brightness(.62) saturate(.7)` + `aria-disabled="true"` | al tocco: suggerimento «Devi rispondere a coppe» (se il gioco lo dice) |
| scelta | si alza di `.28 × cw` con `--curva-molla`, `--ombra-carta-alzata`, anello oro `--bordo-3` | la mano lascia sopra di sé lo spazio per l'alzata (niente sovrapposizione col momento) |
| appena giocata (ultima) | anello `--testo` `--bordo-3` | una sola sul tavolo |
| suggerita | contorno oro tratteggiato | aiuto per chi impara |
| presa (scelta tra le carte del tavolo) | contorno oro pieno + alzata `.1 × cw` | — |
| bersaglio (dove può andare) | contorno `--testo` con offset 4 px | Burraco, Scala 40 |
| posto vuoto `.vuoto` | bordo tratteggiato `--bordo-2` `--linea-forte` (3,85:1) | uno solo per tutti i giochi |

### 4.5 Icone

- **Stile**: linea, griglia 24, tratto 2 px, estremità e angoli tondi, `currentColor`, niente riempimenti tranne
  piccoli punti; forme semplici leggibili a 20 px. Disegnate da zero.
- **Misure**: 20 px (dentro i chip), 24 px (pulsanti, righe), 32 px (scheda, TV piccola); in `rem` (`1.5rem`) così
  sulla TV crescono.
- **Consegna**: uno sprite `<svg>` con `<symbol id="i-…">` in `apps/hub/src/icons.js` (già esporta `ICON`), uso
  `<svg class="ico" aria-hidden="true"><use href="#i-…"/></svg>`; le icone da sole hanno sempre `aria-label` sul
  pulsante.
- **Elenco**: indietro, chiudi, menu del tavolo, tv/trasmetti, specchio, carte, stella (Natale), regole, varianti,
  persone, computer, tempo (durata), codice, QR, invita/condividi, avvia, ancora (un'altra partita), esci, mazzo, ordina,
  aiuto, suono acceso/spento, schermo intero, rete persa, spunta, attenzione, più, meno, espandi, corona (capotavola),
  mano (tocca a te).
- **Pittogrammi dei giochi** (P2, per i contesti piccoli dove l'emblema di carte non ci sta: barra della TV, elenco
  «giocati di recente»): scopa (scopa di saggina), scala 40 (gradini), tombola (panaro con numero), cucù (uccellino),
  mercante in rete (rete), rubamazzo (mano che prende un mazzetto), sette e mezzo («7½»), briscola (carta di traverso
  sotto il mazzo), burraco (ventaglio + pozzetto), tressette («3» con seme), e per i futuri dama, scacchi, backgammon,
  domino, solitario.

### 4.6 Griglia e impaginazione

| Schermo | Colonne | Margine | Spazio | Note |
|---|---|---|---|---|
| Telefono (< 600) | 4 | 16 px (`--margine-pagina`) | 12 px | catalogo a 2 colonne; azioni in basso, nella zona del pollice |
| Tablet (600-1023) | 8 | 24 px | 16 px | catalogo a 3 colonne |
| Computer (≥ 1024) | 12, massimo 75 rem (1200 px) | 32 px | 24 px | catalogo a 4 colonne; scheda a 2 colonne (testo 7, dati 5) |
| TV (pagina `#/tv/…`) | 12 dentro l'area sicura | `--area-tv-y` `--area-tv-x` (5,2 vh, 6 vw) | 1,25 rem | radice a 30 px (1920) |

I punti di passaggio si scrivono con `@media (min-width: 600px)` e `@media (min-width: 1024px)` (non container
queries).

**Telefono in partita** (con l'Agente 2 per il tavolo compatto):
1. barra in alto alta 44: menu del tavolo (icona), nome del gioco, pulsante TV 44×44;
2. tavolo (spazio flessibile): posti degli altri in alto e ai lati in forma compatta (nome + un dato), carte del
   tavolo al centro con `--cw-tavolo-tel`;
3. momento (riga fissa sopra il cassetto);
4. cassetto: mano + barra delle azioni, a portata di pollice.

**TV** (1920×1080, tutto dentro l'area sicura):
1. barra in alto (3 rem): logo e nome del gioco a sinistra, codice del tavolo e stato della trasmissione a destra;
2. momento in alto al centro, sotto la barra, sempre lì (`--fs-5` o `--fs-6`);
3. punti in alto a destra (tabella `.conti` compatta);
4. posti intorno al tavolo (sopra, sinistra, destra, sotto) con `--fs-4` per i nomi;
5. carte al centro a `--cw-tv` (mai sotto `--cw-tv-min`);
6. testo minimo `--fs-1` = 24 px, informazioni di gioco ≥ `--fs-4` (38 px), punteggi ≥ `--fs-5` (45 px): si leggono a
   3 m (stima: un carattere di 38 px su un 55″ a 1080 è alto circa 2,6 cm).

### 4.7 Accessibilità

1. **Contrasto**: testo ≥ 4,5:1 (≥ 3:1 sopra 24 px o 18,66 px in grassetto); bordi dei controlli, anello del focus e
   segni di stato ≥ 3:1 contro il fondo vicino. Nessun testo con `opacity`.
2. **Bersagli**: ≥ 44×44 sul telefono (azioni principali 56); sulla TV i controlli focalizzabili ≥ 2,2 rem (66 px).
3. **Focus visibile** sempre (`:focus-visible`), colore per superficie: azzurro scuro su carta (6:1), bianco sul tavolo
   (10:1); mai `outline: none` senza sostituto.
4. **Telecomando e frecce** (TV e computer): ordine del focus = ordine di lettura; frecce per spostarsi tra le carte
   del catalogo e i pulsanti (navigazione «spaziale» semplice in JS, P2 dentro i giochi); Invio sceglie; Esc o
   Indietro chiude dialoghi e menu; nessuna trappola.
5. **Mai solo il colore**: turno (pillola + puntino + frase), coppie (● e ■ + nomi), carte non giocabili (più scure +
   `aria-disabled` + suggerimento), errori (icona + testo).
6. **Movimento ridotto**: con `prefers-reduced-motion` le durate vanno a 0 (le carte appaiono al loro posto), il
   puntino del turno è fermo; nessun lampeggio più di 3 volte al secondo.
7. **Lettori di schermo**: momento e avvisi in `aria-live="polite"`, errori `role="alert"`; carte con `aria-label`
   («Asso di denari»); dialoghi con `aria-modal`.
8. **Testo**: minimo 13 px sul telefono (solo didascalie), 15 px per ogni informazione di gioco; 24 px sulla TV; nessun
   maiuscolo spaziato sotto `--fs-2`; lo zoom del browser fino al 200% non deve rompere il menu (non verificato).
9. **Lingua e parole**: testi semplici; «gettoni», mai «soldi», «scommessa», «vincita».

### 4.8 Movimento

| Che cosa | Durata | Curva | Note |
|---|---|---|---|
| Pressione di un pulsante | `--dur-1` | `ease` | `transform` + colore |
| Selezione di una carta, pillola, scheda | `--dur-2` | `--curva-molla` (carta), `ease` (resto) | — |
| Avviso, toast, dialogo che compare | `--dur-2` | `--curva-esce` | sparire con `--curva-entra` a `--dur-1` |
| Carta che va sul tavolo | `--dur-3` | `--curva-scambia` | da `motion.js` (FLIP), solo `transform` e `opacity` |
| Distribuzione, presa, carta girata | `--dur-4` | `--curva-esce` | carte una dopo l'altra a 60 ms; sulla TV si può allungare ×1,25 |
| Cambio di pagina nel menu | `--dur-2` | `--curva-esce` | come l'`entra` di oggi |
| Puntino del turno | 1,2 s, continuo | `ease-in-out` | fermo con movimento ridotto |

Regole: animare solo `transform` e `opacity` (non `margin`, `top`, `width`: vedi `galleggia`); niente movimenti più
lunghi di 480 ms che bloccano il gioco; il gioco non aspetta l'animazione per accettare il tocco dopo.

### 4.9 Tinte di famiglia ed emblemi (risposta all'Agente 3)

L'Agente 3 propone (`04-architettura-navigazione.md` §4.2) i colori dei semi come fascia delle famiglie. I semi di oggi
non reggono un testo crema sopra (denari 1,55:1, bastoni 3,05:1); propongo le tinte scure che **vengono dai semi**:

| Famiglia | Giochi | Tinta | Testo crema sopra |
|---|---|---|---|
| prese | Briscola, Tressette | `--gioco-blu` `#2F5FA8` (da spade) | 6,2:1 |
| tavolo | Scopa, Scopone, Rubamazzo | `--gioco-ocra` `#A06A0A` (da denari) | 4,5:1 |
| scale | Burraco, Scala 40 | `--gioco-verde` `#2E7D4F` (da bastoni) | 5,0:1 |
| Natale (tutti e «monete») | Tombola, Cucù, Sette e mezzo, Mercante | `--gioco-feste` `#7E211B` (da coppe) | 8,8:1 |

Uso: `[data-famiglia="prese"] { --tinta-gioco: var(--gioco-blu); }` sulla carta del catalogo, sulla testata della
scheda e nella barra della TV. Emblema = le carte vere del gioco disegnate da `cardHTML` (come propone l'Agente 3), mai
il seme «moderno» quando il mazzo è napoletano; Burraco e Scala 40 mostrano carte francesi.

---

## 5. Requisiti per le carte (per il collega della parte B, «mazzo»)

Le carte restano **napoletane tradizionali** (figure disegnate da zero, niente ricalchi di mazzi in commercio): la
modernità è nell'interfaccia. Le misure sono tutte in funzione della larghezza `--cw` (la mette il contenitore).

### 5.1 Proporzioni
1. Napoletane: **1 : 1,6** (circa 51×82 mm [da fonte, link al §2.4]); token `--carta-rapporto: 1.6`.
2. Francesi (Burraco, Scala 40): oggi 1:1,6. Le vere sono 63×88 (1:1,4). Proposta **P2**: `.m-francese52 {
   --carta-rapporto: 1.4 }` solo se il supervisore lo approva (cambia l'impaginazione delle mani lunghe).
3. Ogni misura della carta (bordo, raggio, indice, figure) si calcola da `--cw`: niente px fissi dentro la carta.

### 5.2 Faccia, bordo, raggio, ombra
1. Faccia bianco caldo, circa `#FFFCF4` (non bianco puro; 9,8:1 sul panno).
2. Bordo sottile `--carta-bordo` `#9C8A66`, spessore `max(1px, .015 × cw)`: serve a staccare la carta dal crema del
   menu (la faccia sul crema è solo 1,06:1; il bordo dà 3,1:1).
3. Raggio `.075 × cw` (oggi `.12`, troppo tondo; una carta vera è circa `.06-.08`).
4. Nessuna cornice interna obbligatoria; se c'è, sottile e lontana dall'indice.
5. **Ombra non disegnata nella carta**: la mette l'interfaccia (`--ombra-carta`, `--ombra-carta-alzata`).
6. Margine «quieto» di `.04 × cw` sul bordo: niente disegno che tocchi il bordo (lì vanno anelli e contorni degli stati).

### 5.3 Indice e dimensioni minime

L'indice (numero o lettera + piccolo seme) sta **in alto a sinistra e, ruotato, in basso a destra**, alto almeno
`.22 × cw`, in Bricolage 800, inchiostro `#1D2320` (15,6:1 sulla faccia), **dentro il 30% sinistro della carta**, così
si legge anche nella mano a ventaglio quando le carte si coprono.

| Contesto | `--cw` | Indice | Regola |
|---|---|---|---|
| Mano sul telefono (fino a 5 carte) | `clamp(56px, 26vw, 128px)` (94 px a 360) | 20,6 px | — |
| Mano lunga (8-14 carte: Burraco, Scala 40) | `clamp(56px, 17vw, 72px)`, passo `.32 × cw` | ≥ 12,3 px | ventaglio; oltre 14 carte due file |
| Tavolo sul telefono | `clamp(56px, 16vw, 84px)` (58 a 360) | ≥ 12,3 px | **mai sotto 56 px** |
| Mini (dorsi accanto al nome) | `1.5rem` (24 px) | nessuno | solo dorsi o un contatore («5»), mai facce |
| «Solo indice» (dentro un pulsante di presa) | `2.5rem` (40 px) | numero alto `.45 × cw` + seme | disegno apposta: niente figura, niente cornice |
| Tavolo della TV | `15vh` (162 px a 1080) | 35,6 px | mai sotto `11vh` (indice ≥ 26 px) |
| Mini sulla TV | `1.25rem` (37 px) | nessuno | solo dorsi |
| Emblema del catalogo | 3-4 rem | facoltativo | due o tre carte sovrapposte |
| Anteprima nella scelta del mazzo | ≥ 72 px | ≥ 16 px | oggi 7,2 px |

Minimi assoluti: **indice ≥ 12 px sul telefono** (carta ≥ 55 px) e **≥ 26 px sulla TV** (carta ≥ 118 px, cioè 11 vh).

### 5.4 Stati (li mette l'interfaccia)
Le classi sono quelle del §4.4: `.scelta`, `.ferma` (non giocabile), `.ultima`, `.suggerita`, `.presa`, `.bersaglio`.
Requisiti per il disegno:
1. con `filter: brightness(.62) saturate(.7)` (non giocabile) la carta deve restare **riconoscibile** (indice e seme
   leggibili): niente dettagli che spariscono scurendo;
2. anelli e contorni stanno **fuori** dalla carta: il disegno non deve avere un bordo oro o un contorno che si confonda
   con la selezione;
3. la carta non deve contenere testi diversi dall'indice e dal nome della figura facoltativo.

### 5.5 Dorso
1. **Un solo dorso della marca** per tutti i mazzi (anche Mercante in rete): campo panno `#0F4B3F`, cornice crema
   inserita a `.06 × cw`, al centro il segno del logo (il tavolo con quattro posti) largo `.4 × cw`.
2. Motivo di fondo facoltativo a **bassa frequenza** (periodo ≥ `cw / 8`) e basso contrasto (≤ 1,3:1 dentro il campo):
   **niente tratteggi sotto 3 px** (oggi 2 px ogni 9 px sfarfalla sulla TV).
3. Deve leggersi come «dorso» anche a 16 px (TV mini, contatori).
4. Il dorso non cambia nelle feste: cambia la tovaglia, non le carte.

### 5.6 Semi e colori
1. Tinte dei semi allineate all'interfaccia: denari `#E3A51C`, coppe `#C8362F`, spade `#2F5FA8`, bastoni `#2E7D4F`.
2. Ogni seme ha un **contorno scuro** (inchiostro, ≥ `.012 × cw`): i denari gialli sulla faccia chiara sono solo
   2,1:1 e si vedono grazie al contorno (≥ 3:1 per la forma).
3. I semi si riconoscono **dalla forma**, non solo dal colore (daltonismo): moneta, coppa, spada, bastone.

### 5.7 Figure
1. Fante, cavallo e re **disegnati da zero** (nessun ricalco di mazzi Modiano, Dal Negro o altri), distinguibili a
   56 px dalla **sagoma**: in piedi (fante), a cavallo (cavallo), con corona e seduto o in piedi con scettro (re).
2. Colori pieni, pochi dettagli, linee ≥ `.01 × cw`.
3. Mercante in rete: figure **disegnate**, non emoji (P2), con rapporto 1:1,6 e lo stesso bordo delle carte.

### 5.8 Consegna tecnica
1. SVG in linea (come oggi in `cards.js`: `cardHTML`, `backHTML`, `SYMBOLS`), simboli riusati con `<use>`.
2. Ogni carta ha `aria-label` («Asso di denari»), il disegno `aria-hidden`.
3. Peso: le 40 carte napoletane + dorso sotto 60 KB non compressi (da misurare quando ci sono).
4. Prova: pagina con tutte le carte a 56 px, 94 px e 162 px, normali e `.ferma`, su crema e su panno.

---

## 6. Piano di migrazione

Ordine: prima si correggono i difetti senza cambiare aspetto (P0), poi si mettono token e componenti comuni e si
cambia l'identità (P1), infine le rifiniture (P2). Ogni passo: `npm test` verde, `npm run e2e:giochi` verde, controllo
di design (§6.4), schermate prima e dopo, commit piccolo.

### 6.1 P0 · correzioni (nessun cambio d'identità)

| # | Che cosa | File | Verifica |
|---|---|---|---|
| P0-1 | Aggiungere `apps/hub/src/tokens.css` (blocchi 1-11 del §4.2, **senza** il blocco 12) importato per primo in `hub.css`; nessuna regola esistente cambia | `apps/hub/src/tokens.css`, `apps/hub/src/hub.css` | schermate identiche a prima (confronto pixel) |
| P0-2 | `#/entra`: `.entra-modulo input { width: 100%; min-width: 0; letter-spacing: .2em }` | `menu.css:61-62` | `scrollWidth == innerWidth` a 360 e 412 |
| P0-3 | Radice della TV: `document.documentElement.dataset.schermo = 'tv'` sulla pagina della TV (e toglierlo altrove); `.fine-punti b` da `1.2rem` a `1.2em` | `main.js` (render), `tv.js`, `partita.css:20` | sulla TV il punteggio finale ≥ dei nomi |
| P0-4 | Focus per superficie: `:focus-visible { outline: var(--bordo-3) solid var(--fuoco); outline-offset: 2px }` con `--fuoco` azzurro scuro su carta e tovaglia, bianco sul panno | `base.css:33` | anello ≥ 3:1 su tutti i fondi (script) |
| P0-5 | Feste: niente rosso su tutto il menu (via `:root[data-stagione="feste"]` di `base.css:15` e `menu.css:9,24,32,58`); `.errore` leggibile (`--errore` su carta); **Classici primo** in `WORLDS` e `lastWorld` predefinito `classici` | `base.css`, `menu.css`, `menu.js:11-16` | 0 testi sotto soglia nel menu di dicembre; prima scheda = Classici |
| P0-6 | Bersagli: `.tel-tv` 44; `summary` del salotto 48; `.bu-pillola` 44; `.link` con `min-height: 44px; display: inline-flex; align-items: center` | `trasmissione.css:14`, `salotto.css:11`, `cards.css:39`, `games/burraco/style.css`, `base.css:32` | 0 bersagli sotto 44 sul telefono |
| P0-7 | Contrasti nei giochi: coppie con `--coppia-a/b` senza opacità (Briscola, Scopa, Tressette); turno di Scala 40 e Cucù con pillola oro invece del nome giallo su panno chiaro; Tombola segnato con inchiostro su oro; Mercante nome della figura su crema; Sette e mezzo: carte di chi ha sballato con `.ferma` invece di opacità .5; «Dai il via» disattivato senza opacità + motivo scritto | `games/briscola`, `scopa`, `tressette`, `scala-40`, `cucu`, `tombola`, `mercante-in-rete`, `sette-e-mezzo` (`style.css`), `base.css:29`, `salotto.js` | 0 testi sotto soglia nelle 33 schermate dei giochi |
| P0-8 | Sovrapposizioni a 360: nomi con ellissi, contatori del mazzo nella riga dei dati del posto, spazio sopra la mano per la carta alzata | `partita.css:6,11`, `games/briscola`, `scopa`, `rubamazzo`, `tressette` | nessun riquadro di testo che si sovrappone a un altro (script) |
| P0-9 | Indice ≥ 12 px sul telefono: carte del tavolo almeno 56 px; mazzetti presi come contatore («12 carte») e non come facce minuscole; anteprima del mazzo ≥ 72 px | `games/tressette`, `sette-e-mezzo`, `burraco`, `scala-40`, `rubamazzo` (`style.css`), `cards.css` | indice minimo misurato ≥ 12 px a 360 |

### 6.2 P1 · token, componenti comuni, nuova identità

| # | Che cosa | File | Verifica |
|---|---|---|---|
| P1-1 | Ruoli: `body` del menu su `--sfondo` crema, salotto/partita/TV su tavolo; bordo a quadretti; logo nuovo; il blocco 12 (alias) attivo finché i giochi non sono migrati | `base.css`, `menu.css`, `salotto.css`, `index.html` (logo), `icons.js` | schermate L1 nelle due stagioni; 0 testi sotto soglia |
| P1-2 | `apps/hub/src/componenti.css` (Appendice A) importato dopo `cards.css`: `.btn` e varianti, `.pillola`, `.schede`, `.gioco`, `.pannello`, `.dialogo`, `.etichetta`, `.avatar`, `.riga`, `.posto`/`.turno`, `.momento`, `.conti`, `.barra-azioni`, `.cassetto`, `.avviso`, `.toast`, `.suggerimento`, stati delle carte, `.vuoto`; tolti `body[data-pagina="telefono"] .btn` e i `!important` di `partita.css:15-16` | `componenti.css`, `base.css`, `partita.css` | `!important` solo su `[hidden]` e movimento ridotto |
| P1-3 | Catalogo e scheda con tinte di famiglia ed emblemi (con l'Agente 3, P1-8 del suo piano) | `menu.js` (tile), `menu.css`, `games/catalog.js` | nessuna coppia di giochi con lo stesso emblema |
| P1-4 | Migrazione dei giochi, uno per commit, in quest'ordine: **Briscola → Scopa → Scopone → Rubamazzo → Tressette → Sette e mezzo → Cucù → Mercante in rete → Scala 40 → Burraco → Tombola**. Per ognuno: posto e turno → `.posto`, momento → `.momento`, punti → `.conti`, chip → `.etichetta`, scelta della presa → `.btn.scelta`, vuoti → `.vuoto`, colori e misure → token (`--fs-*`, `--sp-*`, ruoli) | `games/<id>/ui.js`, `games/<id>/style.css` | per ogni gioco: nessun esadecimale nel `style.css`, `e2e:giochi` verde, prove del gioco verdi (cercano ancora le carte altrui nella vista) |
| P1-5 | Scala tipografica: i 64 valori diventano `--fs-1…8` (hub) ed `em` (giochi, sopra `--fs-3`) | tutti i CSS | ≤ 12 dimensioni diverse misurate in pagina |
| P1-6 | Telefono compatto e TV a zone (§4.6) | `partita.css`, `tv.css` | con l'Agente 2; schermate 360, Pixel 7, 1920 |
| P1-7 | Sprite delle icone (§4.5) | `icons.js` | ogni pulsante a sola icona ha `aria-label` |
| P1-8 | Togliere gli alias del blocco 12 e i token vecchi (`--tovaglia`, `--denari`… fuori dalle carte) | `tokens.css`, `base.css` | `grep` dei nomi vecchi = 0 fuori da `cards.css` |

### 6.3 P2 · rifiniture

| # | Che cosa | File |
|---|---|---|
| P2-1 | Dorso nuovo e carte del collega «mazzo» (§5) | `cards.js`, `cards.css` |
| P2-2 | Proporzione 1:1,4 per le francesi, se approvata | `tokens.css`, giochi francesi |
| P2-3 | Figure del Mercante disegnate (niente emoji) | `games/mercante-in-rete` |
| P2-4 | Tovaglia di legno per i futuri giochi da tavolo | `tokens.css` |
| P2-5 | Navigazione con le frecce dentro i giochi sulla TV | `tv.js`, `partita.js` |
| P2-6 | Opzione «alto contrasto» (`html[data-contrasto="alto"]`: testo-2 = testo, bordi pieni, niente tinte di gioco sotto il testo) | `tokens.css` |
| P2-7 | Pittogrammi dei giochi e animazioni di distribuzione e presa con le curve nuove | `icons.js`, `motion.js` |

### 6.4 Criteri di verifica

1. **Controllo di design automatico**: uno script `tools/e2e/design-check.mjs` (da fare a P0, partendo dallo script di
   misura della squadra, `team/ds/audit-lib.mjs`) che percorre menu, salotto e tutti i giochi a 360×640, Pixel 7,
   1366×768 e 1920×1080, nelle due stagioni, e fallisce se:
   - un testo è sotto soglia WCAG (4,5:1 o 3:1 grande);
   - un bersaglio sul telefono è sotto 44×44;
   - un testo è sotto 13 px sul telefono o sotto 24 px sulla TV;
   - un indice di carta è sotto 12 px sul telefono o 26 px sulla TV;
   - `document.documentElement.scrollWidth > innerWidth`;
   - due riquadri di testo si sovrappongono.
2. **Controlli sul codice** (in `npm test` o a mano): nessun esadecimale in `games/*/style.css`; `!important` solo su
   `[hidden]` e movimento ridotto; nessun `:has(`, `color-mix(`, `@container`, `@layer`, nesting nei CSS.
3. **L1** (browser in sviluppo): schermate prima/dopo di ogni passo con `npm run e2e:hub` e `npm run e2e:giochi`.
4. **L2** (TV e telefoni dell'utente): leggere il tavolo da 3 m; giocare una mano con il pollice; focus con il
   telecomando. **Non verificato** finora.
5. **iPhone**: DA VERIFICARE SU IPHONE (caratteri variabili, `100dvh`, area sicura, emoji del Mercante finché ci sono).

### 6.5 Rischi
- Cambiare l'identità (P1-1) prima di migrare i giochi lascia per un po' due stili: per questo il blocco 12 tiene i nomi
  vecchi e i giochi si migrano subito dopo, uno al giorno.
- La radice a 30 px sulla TV cambia **tutto** ciò che è in `rem` nella pagina TV: i giochi che oggi usano `rem` sulla TV
  vanno controllati (ricerca: `rem` nei `games/*/style.css` dentro `.tv`).
- Il tavolo compatto del telefono dipende dall'Agente 2: P0-8 è solo la toppa.

---

## Appendice A · componenti comuni (CSS di riferimento)

Provato nella pagina di prova con i token del §4.2 (0 testi sotto soglia, testo minimo 15 px sul telefono e 28,1 px
sulla TV, 0 bersagli sotto 44). Da copiare in
`apps/hub/src/componenti.css` a P1-2 e adattare ai nomi delle classi esistenti.

```css
/* Tavolata · componenti comuni v2 (usa solo i ruoli di tokens.css). */
body { background: var(--sfondo); color: var(--testo); font: var(--peso-testo) var(--fs-3)/var(--interlinea-testo) var(--font-testi); -webkit-text-size-adjust: 100%; }
h1, h2, h3 { font-family: var(--font-titoli); font-weight: var(--peso-titolo); line-height: var(--interlinea-titoli); letter-spacing: -.01em; margin: 0 0 var(--sp-2); }
h1 { font-size: var(--fs-6); font-weight: var(--peso-display); } h2 { font-size: var(--fs-5); } h3 { font-size: var(--fs-4); }
:focus-visible { outline: var(--bordo-3) solid var(--fuoco); outline-offset: 2px; }
.ico { width: 1.5rem; height: 1.5rem; flex: none; }

/* bordo della tovaglia (quadretti): fuori dalla partita */
.tovaglia-bordo { height: .75rem; background-color: var(--crema-100);
  background-image: linear-gradient(90deg, rgba(184, 50, 31, .5) 50%, transparent 50%), linear-gradient(rgba(184, 50, 31, .5) 50%, transparent 50%);
  background-size: .75rem .75rem; }
:root[data-stagione="feste"] .tovaglia-bordo {
  background-image: linear-gradient(90deg, rgba(184, 50, 31, .55) 50%, transparent 50%), linear-gradient(rgba(23, 96, 79, .55) 50%, transparent 50%); }

/* pulsante */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--sp-2); min-height: var(--bersaglio-grande); padding: 0 var(--sp-5);
  border: var(--bordo-2) solid transparent; border-radius: var(--r-pillola); background: var(--marca); color: var(--su-marca);
  font: var(--peso-forte) var(--fs-3)/1.1 var(--font-testi); text-decoration: none; cursor: pointer; touch-action: manipulation;
  box-shadow: var(--ombra-appoggio); transition: transform var(--dur-1) ease, background-color var(--dur-1) ease; }
.btn:active { transform: translateY(.125rem); box-shadow: none; background: var(--marca-premuto); }
.btn.secondario { background: transparent; color: var(--testo); border-color: var(--linea-forte); box-shadow: none; }
.btn.testo { background: transparent; color: var(--testo); box-shadow: none; min-height: var(--bersaglio); padding: 0 var(--sp-2); text-decoration: underline; text-underline-offset: .2em; }
.btn.icona { width: var(--bersaglio); min-height: var(--bersaglio); padding: 0; background: var(--superficie-bassa); color: var(--testo); box-shadow: none; }
.btn.grande { min-height: 4rem; font-size: var(--fs-4); width: 100%; }
.btn.attenzione { background: var(--attenzione); color: var(--su-attenzione); }
.btn:disabled, .btn[aria-disabled="true"] { background: var(--superficie-bassa); color: var(--testo-2); box-shadow: none; cursor: default; transform: none; }
.btn.carica { color: transparent; position: relative; }
.btn.carica::after { content: "•••"; position: absolute; color: var(--su-marca); letter-spacing: .2em; animation: puntini 1s steps(4) infinite; }
@keyframes puntini { 0% { clip-path: inset(0 100% 0 0); } 100% { clip-path: inset(0 0 0 0); } }
.btn.scelta { border-radius: var(--r-2); padding: var(--sp-2) var(--sp-3); background: var(--attenzione); color: var(--su-attenzione); font-family: var(--font-titoli); }
@media (hover: hover) { .btn:hover { box-shadow: var(--ombra-2); } .btn.secondario:hover, .btn.testo:hover { box-shadow: none; background: var(--superficie-bassa); } }

/* pillola */
.pillola { display: inline-flex; align-items: center; gap: var(--sp-2); min-height: var(--bersaglio); padding: 0 var(--sp-4); border-radius: var(--r-pillola);
  border: var(--bordo-2) solid var(--linea-forte); background: transparent; color: var(--testo); font: var(--peso-forte) var(--fs-2) var(--font-testi); cursor: pointer; }
.pillola[aria-pressed="true"], .pillola[aria-checked="true"] { background: var(--testo); color: var(--sfondo); border-color: var(--testo); }
.pillola[aria-pressed="true"]::before, .pillola[aria-checked="true"]::before { content: "✓"; font-weight: 800; }

/* schede di categoria */
.schede { display: flex; gap: var(--sp-1); padding: var(--sp-1); border-radius: var(--r-pillola); background: var(--superficie-bassa); }
.schede a { flex: 1 1 0; display: flex; align-items: center; justify-content: center; gap: var(--sp-2); min-height: var(--bersaglio); border-radius: var(--r-pillola);
  color: var(--testo-2); text-decoration: none; font: var(--peso-titolo) var(--fs-3) var(--font-titoli); }
.schede a[aria-current="page"] { background: var(--superficie); color: var(--testo); box-shadow: var(--ombra-1); }

/* carta del gioco (catalogo) */
.gioco { position: relative; display: grid; grid-template-rows: auto 1fr auto; gap: var(--sp-2); min-height: 10.5rem; padding: var(--sp-4); border-radius: var(--r-2);
  background: var(--superficie); color: var(--testo); text-decoration: none; box-shadow: var(--ombra-appoggio); border: var(--bordo-1) solid var(--linea); }
.gioco-icona { width: 3rem; height: 3rem; border-radius: var(--r-1); background: var(--tinta-gioco); color: var(--crema-50); display: grid; place-items: center; }
.gioco-nome { font: var(--peso-display) var(--fs-4)/var(--interlinea-stretta) var(--font-titoli); align-self: end; }
.gioco-dati { font-size: var(--fs-2); font-family: var(--font-numeri); color: var(--testo-2); display: flex; gap: var(--sp-3); }
.gioco .etichetta { position: absolute; top: var(--sp-3); right: var(--sp-3); }
[data-famiglia="prese"] { --tinta-gioco: var(--gioco-blu); }
[data-famiglia="tavolo"] { --tinta-gioco: var(--gioco-ocra); }
[data-famiglia="scale"] { --tinta-gioco: var(--gioco-verde); }
[data-famiglia="natale"] { --tinta-gioco: var(--gioco-feste); }

/* pannello e dialogo */
.pannello { background: var(--superficie); color: var(--testo); border-radius: var(--r-3); padding: var(--sp-5); box-shadow: var(--ombra-1); }
.pannello-testa { display: flex; align-items: center; gap: var(--sp-3); margin: calc(var(--sp-5) * -1) calc(var(--sp-5) * -1) var(--sp-4); padding: var(--sp-4) var(--sp-5);
  border-radius: var(--r-3) var(--r-3) 0 0; background: var(--tinta-gioco); color: var(--crema-50); }
dialog.dialogo { max-width: 28rem; width: calc(100% - 2 * var(--margine-pagina)); padding: var(--sp-5); border: 0; border-radius: var(--r-3);
  background: var(--superficie); color: var(--testo); box-shadow: var(--ombra-3); }
dialog.dialogo::backdrop { background: var(--velo); }

/* etichetta */
.etichetta { display: inline-flex; align-items: center; gap: var(--sp-1); padding: .125rem var(--sp-2); border-radius: var(--r-1); background: var(--superficie-bassa); color: var(--testo);
  font: var(--peso-forte) var(--fs-2)/1.3 var(--font-testi); }
.etichetta.forte { background: var(--attenzione); color: var(--su-attenzione); }

/* avatar e riga del giocatore */
.avatar { width: 2.25rem; height: 2.25rem; border-radius: 50%; display: grid; place-items: center; flex: none; background: var(--giocatore-1); color: var(--inchiostro-900);
  font: var(--peso-display) var(--fs-3)/1 var(--font-titoli); }
.riga { display: flex; align-items: center; gap: var(--sp-3); min-height: 3.25rem; padding: var(--sp-2) var(--sp-3); border-radius: var(--r-2); background: var(--superficie); }
.riga .ruolo { margin-left: auto; color: var(--testo-2); font-size: var(--fs-2); }

/* posto al tavolo e turno */
.posto { display: flex; flex-direction: column; align-items: center; gap: var(--sp-1); padding: var(--sp-2); border-radius: var(--r-2); border: var(--bordo-2) solid transparent; text-align: center; min-width: 0; }
.posto-nome { display: inline-flex; align-items: center; gap: var(--sp-2); max-width: 100%; padding: .125rem var(--sp-3); border-radius: var(--r-pillola);
  font: var(--peso-titolo) var(--fs-3)/1.2 var(--font-titoli); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.posto-dati { font-size: var(--fs-2); color: var(--testo-2); }
.posto.turno { border-color: var(--attenzione); }
.posto.turno .posto-nome { background: var(--attenzione); color: var(--su-attenzione); }
.posto.turno .posto-nome::before { content: ""; width: .5em; height: .5em; border-radius: 50%; background: currentColor; flex: none; animation: batte 1.2s ease-in-out infinite; }
@keyframes batte { 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .posto.turno .posto-nome::before { animation: none; } }
.posto.fuori .posto-nome { text-decoration: line-through; color: var(--testo-2); }
.squadra { display: inline-block; width: .7em; height: .7em; border-radius: 50%; background: var(--coppia-a); flex: none; }
.squadra.b { border-radius: 2px; background: var(--coppia-b); }

/* momento */
.momento { font: var(--peso-titolo) var(--fs-4)/1.2 var(--font-titoli); color: var(--testo); text-align: center; margin: 0; }
.momento b { color: var(--attenzione-testo); }
.momento small { display: block; font: var(--peso-testo) var(--fs-2) var(--font-testi); color: var(--testo-2); }

/* tabella dei punti */
.conti { width: 100%; border-collapse: collapse; font-size: var(--fs-2); background: var(--superficie); color: var(--testo); border-radius: var(--r-2); overflow: hidden; }
.conti th, .conti td { padding: var(--sp-2) var(--sp-3); border-bottom: var(--bordo-1) solid var(--linea); text-align: right; }
.conti td { font-family: var(--font-numeri); }
.conti th[scope="row"], .conti thead th:first-child { text-align: left; }
.conti thead th { font: var(--peso-titolo) var(--fs-2) var(--font-titoli); color: var(--testo-2); }
.conti td.vince { font-weight: var(--peso-display); }
.conti td.vince::after { content: " +1"; font-size: var(--fs-1); color: var(--attenzione-testo); }
.conti tr.totale td, .conti tr.totale th { font: var(--peso-display) var(--fs-4) var(--font-titoli); border-bottom: 0; border-top: var(--bordo-2) solid var(--testo); }

/* barra delle azioni e cassetto */
.barra-azioni { display: flex; gap: var(--sp-3); padding: var(--sp-3) 0; }
.barra-azioni .btn { flex: 1 1 0; }
.cassetto { background: var(--tavolo-basso); border-radius: var(--r-3) var(--r-3) 0 0; padding: var(--sp-3) var(--margine-pagina) calc(var(--sp-4) + env(safe-area-inset-bottom)); z-index: var(--z-cassetto); }

/* avvisi */
.avviso { display: flex; gap: var(--sp-3); align-items: flex-start; padding: var(--sp-3) var(--sp-4); border-radius: var(--r-2); background: var(--superficie-bassa); color: var(--testo);
  border-left: .375rem solid var(--attenzione); font-size: var(--fs-2); }
.avviso.errore { border-left-color: var(--errore); }
.avviso.ok { border-left-color: var(--ok); }
.toast { position: fixed; left: 50%; bottom: calc(var(--sp-5) + env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: var(--z-toast); max-width: calc(100% - 2rem);
  padding: var(--sp-3) var(--sp-5); border-radius: var(--r-pillola); background: var(--inchiostro-900); color: var(--crema-50); font-weight: var(--peso-forte); box-shadow: var(--ombra-2); }
.suggerimento { position: relative; display: inline-block; max-width: 18rem; padding: var(--sp-2) var(--sp-3); border-radius: var(--r-1); background: var(--crema-50); color: var(--inchiostro-900);
  font-size: var(--fs-2); box-shadow: var(--ombra-2); z-index: var(--z-suggerimento); }
.suggerimento::after { content: ""; position: absolute; left: 1.25rem; bottom: -.4rem; border: .4rem solid transparent; border-bottom: 0; border-top-color: var(--crema-50); }

/* carta da gioco: stati (la carta non conosce gli stati, li mette l'interfaccia) */
:root { --cw: var(--cw-mano); } /* i contenitori (mano, tavolo, TV) fissano --cw, le carte la ereditano */
.carta { position: relative; width: var(--cw); height: calc(var(--cw) * var(--carta-rapporto)); border-radius: calc(var(--cw) * var(--carta-raggio));
  box-shadow: var(--ombra-carta); transition: transform var(--dur-2) var(--curva-molla), filter var(--dur-2) ease; }
.carta.scelta { transform: translateY(calc(var(--cw) * -.28)); box-shadow: var(--ombra-carta-alzata), 0 0 0 var(--bordo-3) var(--attenzione); z-index: var(--z-carta-alzata); }
.carta.ferma { filter: brightness(.62) saturate(.7); }
.carta.ultima { box-shadow: var(--ombra-carta), 0 0 0 var(--bordo-3) var(--testo); }
.carta.suggerita { outline: var(--bordo-3) dashed var(--attenzione); outline-offset: 2px; }
.carta.presa { outline: var(--bordo-3) solid var(--attenzione); outline-offset: 2px; transform: translateY(calc(var(--cw) * -.1)); }
.carta.bersaglio { outline: var(--bordo-3) solid var(--testo); outline-offset: 4px; }
.vuoto { width: var(--cw); height: calc(var(--cw) * var(--carta-rapporto)); border-radius: calc(var(--cw) * var(--carta-raggio)); border: var(--bordo-2) dashed var(--linea-forte); }
```

## Appendice B · file di lavoro (fuori dal repository)

Nella cartella di lavoro della squadra (`team/ds/`, non nel repository, può essere cancellata):
- `audit-lib.mjs` (misura nella pagina: testi, contrasto, bersagli, carte), `measure.mjs` (percorso: menu nelle due
  stagioni e 4 schermi, salotto, 11 giochi con telefoni e TV), `analizza.mjs` (riassunti), `contrasto.py` (coppie di
  colori);
- `out/misure-menu.json`, `out/misure-giochi.json` e le schermate `out/*.png`;
- `specimen/tokens.css`, `specimen/componenti.css`, `specimen/tel.html` (inizio, scheda, salotto, partita),
  `specimen/tv.html`: la pagina di prova della direzione B (0 testi sotto soglia, testo minimo 15 px sul telefono e
  28,1 sulla TV, 0 bersagli sotto 44); le schermate sono `out/spec-tel.png` e `out/spec-tv.png`;
- schermate dei prodotti altrui in `team/shots/ds-identita/`.
