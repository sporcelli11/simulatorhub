# Tavolata · UX della partita (redesign)

Agente 2 · Gaming UX/UI Designer · 04/12/2026. Documento di proposta: **nessun codice è stato modificato**.
Si collega a `04-architettura-navigazione.md` (menu ⋯ §3.12, fine partita §3.13, aiuti §5, P0-3 «Contro il
computer») e a `02-benchmark-regole.md` (regole e varianti). Qui c'è quello che succede **dentro la partita**:
telefono, TV, tavolo, mano, turni, punti.

## 0. In breve

- Ho giocato davvero gli 11 giochi nel browser: 19 partite automatiche con tocchi veri sull'interfaccia, 4 telefoni
  simulati, la TV a 1920×1080, tablet e computer. Ho raccolto 574 schermate.
- **3 problemi bloccanti.**
  1. Sul telefono piccolo (360×640) il pannello di fine partita esce dallo schermo e non si può scorrere, quindi il
     capotavola non arriva a «Un'altra partita».
  2. Sempre sul telefono piccolo, in Burraco con più giochi a cui attaccare, la mano finisce fuori dallo schermo e
     non si tocca più.
  3. «Contro il computer» non parte per Scopone e Cucù.
- Il problema di fondo è uno solo: **ogni gioco disegna da sé il proprio pannello in basso**, e quel pannello cresce
  senza limite dentro una pagina con `overflow: hidden`. La proposta è un **guscio comune della partita**:
  - barra in alto;
  - posti;
  - tavolo con un'altezza minima;
  - striscia del turno con una frase;
  - mano;
  - barra delle azioni fissa in basso, di altezza limitata;
  - fine partita scorrevole con i pulsanti sempre visibili.

  I giochi riempiono le parti; il guscio garantisce che tutto stia nello schermo.
- Va tenuto molto di quello che c'è già:
  - in Scopone, la disposizione a coppie;
  - in Tressette, le carte non giocabili spente e i segnali;
  - in Scopa e Rubamazzo, i pulsanti di presa con le carte in miniatura;
  - in Burraco, gli errori spiegati;
  - in Sette e mezzo e Cucù, i pulsanti grandi;
  - la TV della Tombola;
  - la riga «che cosa è successo».

## 1. Come ho provato

### 1.1 Banco di prova

- **Che cosa ho provato.**
  - La build già fatta in `dist/` (commit `e39cab3`), servita da `startDevServer({ port: 0 })`. Non ho rifatto la
    build.
  - Dopo le mie prove l'hub è stato diviso in moduli (`b55bb4a`, «senza cambiare il comportamento»). Per questo i file
    citati qui sono quelli nuovi: `apps/hub/src/partita.js`, `partita.css`, `tv.js`, `tv.css`, `cards.css` ecc.
- **Come si gioca nella prova.** Gli script `team/ux/lib.mjs` e `team/ux/play.mjs` sono nello scratchpad, fuori dal
  repository.
  - Ogni persona apre il tavolo come farebbe davvero: `#/gioco/<id>` → modo → nome → salotto → computer → regole →
    «via».
  - Poi gioca **solo con tocchi sull'interfaccia**: `data-play`, `data-act`, pulsanti visibili.
  - Lo stato del WebSocket serve solo a scegliere mosse sensate, come farebbe chi conosce il gioco.
  - Quando un tocco non riesce (elemento fuori dallo schermo, coperto, assente) la prova scatta una schermata
    `blocco-N`.
- **Giocare con intenzione.** Gli agenti sono scritti per ogni gioco e cercano di proposito le situazioni difficili.
  - Prese multiple e furti: Scopa, Scopone, Rubamazzo.
  - Selezione multipla, una selezione sbagliata di proposito, cala, attacca, pesca o pozzo, scarto: Burraco e Scala 40.
  - Prepara e apri: Scala 40.
  - «Carta» sotto il 5: Sette e mezzo.
  - Tengo o scambio: Cucù.
  - Lotto, offerte, aggiudica, vendi, compra, estrai, scopri: Mercante in rete.
  - Cartelle: Tombola.
- **Misure.** In ogni fase la prova misura:
  - quante carte ci sono nella mano e quanto sono larghe;
  - le carte fuori dallo schermo;
  - l'altezza di `.tel-tavolo` e di `.tel-mano` / `.tel-fine`;
  - il testo tagliato;
  - la posizione del pulsante «Un'altra partita».

  I numeri sono in `team/ux/log.txt`.

| Dispositivo | Viewport | Note |
|---|---|---|
| Pixel 7 | 412×839, dpr 2,6 | emulazione Playwright |
| Telefono piccolo | 360×640, dpr 2, touch | il caso peggiore realistico (Android economici) |
| iPhone 13 | 390×664 (area utile emulata) | **DA VERIFICARE SU IPHONE**: solo emulazione, motore Chromium e non WebKit |
| Tablet | 820×1180 touch | |
| Computer | 1366×768 | |
| TV | 1920×1080 | Chromium recente: **non verificato** sui browser delle TV (Chromium 94-108) |

| Prova | Giochi | Esito |
|---|---|---|
| `tv`: «Con la TV». Anna su Pixel 7, Bruno sul piccolo, Carla su iPhone 13, computer fino ai posti, pagina TV | tutti gli 11 | 8 partite fino alla fine; Scopa, Tressette e Scala 40 fermate al limite di mosse (72, 71, 90) |
| `tvp`: capotavola sul telefono piccolo | Scopone, Burraco | fino alla fine (61 e 36 mosse) |
| `insieme`: «Solo telefoni», iPhone e Pixel | Scala 40 | 50 mosse |
| `solo`: «Contro il computer» sul piccolo | Briscola, Scopone, Cucù | Briscola fino alla fine; **Scopone e Cucù non partono** |
| `tablet` / `desktop` | Tressette / Burraco | 20 / 30 mosse |

- **Le schermate** sono in `/tmp/claude-0/-home-user/94ad252c-5e37-5ef4-ab4f-57c0b466ee89/scratchpad/team/ux/shots/`.
  - Il nome è `<gioco>-<prova>-<dispositivo>-<fase>.png`, ad esempio `burraco-tvp-piccolo-9-ultimo.png`.
  - I fogli di confronto sono in `…/team/ux/sheets/`.
  - Sono nello scratchpad, quindi **vanno copiate altrove** se servono dopo questa sessione.

### 1.2 Riferimenti esterni

- Ho visitato brevemente **cardgames.io**: Gin Rummy, mettendo in pausa sul «Deal» e pescando, e Hearts, scegliendo 3
  carte da passare. Le schermate sono **solo** nello scratchpad, in `team/shots/cardgames.io-*`, mai nel repository.
- **Non** ho visitato solitaired.com né PlayOK: le convenzioni su quei siti non sono verificate.
- Le altre convenzioni vengono da fonti scritte, con il collegamento (§3.1).

### 1.3 Che cosa non ho verificato

- **Telefoni veri.** Tocchi reali, dita grosse sulle carte sovrapposte, tastiera, rotazione.
- **iPhone.** Safari e WebKit, `100dvh` con la barra degli indirizzi, area sicura in basso: **DA VERIFICARE SU IPHONE**.
- **Browser delle TV.** Chromium 94-108 e un Chromecast vero.
- **Accuse di Tressette.** Nelle partite giocate non è capitata nessuna accusa.
- **Tombola.** Ho provato solo con la segnatura automatica.
- **Giochi non arrivati in fondo.** La fine partita di Scopa, Tressette e Scala 40 l'ho vista solo come riepilogo di
  mano, non come fine.
- **Partite lunghe** (Burraco a 2005 punti ecc.) e **suoni**.
- **«Contro il computer» degli altri giochi.** L'ha provato `04-architettura-navigazione.md`: 9 giochi, 2 non
  partono.

## 2. Problemi trovati

Gravità:
- **bloccante**: chi gioca non può andare avanti, o deve indovinare;
- **confonde**: si va avanti, ma non si capisce che cosa succede o che cosa fare;
- **fastidio**: si capisce, ma costa fatica o sembra trascurato.

Le schermate sono in `team/ux/shots/`.

### 2.1 Problemi trasversali

| # | Problema | Gravità | Dove | Schermata |
|---|---|---|---|---|
| T1 | **Fine partita fuori dallo schermo sul telefono piccolo.** `.tel-fine` è alto 743 px (Scopone) e 808 px (Burraco) su uno schermo di 640. `.tel` ha `overflow: hidden`, quindi non si scorre. Il pulsante «Un'altra partita» sta a 722-778 px (misurato) e il capotavola **non può** ridare né cambiare gioco; il riepilogo è tagliato. Su iPhone 13 emulato il pannello occupa 659 px su 664 e il tavolo sparisce (DA VERIFICARE SU IPHONE). | **bloccante** | `partita.css` (`.tel`, `.tel-fine`), `partita.js` | `burraco-tvp-piccolo-9-ultimo`, `scopone-tvp-piccolo-9-ultimo`, `scopone-tv-piccolo-9-ultimo`, `scopone-tvp-iphone-9-ultimo` |
| T2 | **La mano esce dallo schermo quando i pulsanti si moltiplicano.** In Burraco su 360×640, con 5 «Attacca a …» il pannello occupa tutto: il tavolo è alto 0 e la mano è sotto il bordo. Non si vedono le carte scelte, non si tolgono, non se ne scelgono altre. La prova ha fallito 52 tocchi di fila su una carta della mano. In Scala 40 «Prepara/Apri» spinge la mano in giù allo stesso modo. | **bloccante** | `partita.css` (`.tel-mano` senza limite), `games/burraco/ui.js`, `games/scala-40/ui.js` | `burraco-tvp-piccolo-blocco-40` (uguale fino a `-83`), `scala-40-tv-piccolo-apri` |
| T3 | **«Contro il computer» non parte** per Scopone (4 posti) e Cucù (da 3). Il flusso aggiunge **un** computer e dà il via, quindi si resta nel salotto con «Il numero di giocatori non va bene per questo gioco». Il flusso salta anche il salotto, così non si scelgono le varianti. | **bloccante** | `main.js` (`if (it.solo)…`) · è il P0-3 di `04-architettura-navigazione.md` | `scopone-solo-0-solo-non-parte`, `cucu-solo-0-solo-non-parte` |
| T4 | **Il tavolo si schiaccia sotto il pannello.** Succede quando compaiono le scelte: prese di Rubamazzo, selezione in Burraco, Sette e mezzo, Cucù. Le carte del tavolo finiscono sopra la barra in alto, il pulsante TV e i nomi. In Burraco l'avviso dice «Puoi attaccarle al gioco evidenziato», ma quel gioco è fuori dalla vista. | confonde | `partita.css` (`.tel-tavolo` `flex: 1 1 46%`, `min-height: 0`), stili dei giochi | `rubamazzo-tv-piccolo-scelta-prese`, `rubamazzo-tv-iphone-selezione-presa`, `burraco-tv-piccolo-selezione-multipla`, `burraco-tv-piccolo-pronto-attacca`, `burraco-tvp-piccolo-pronto-cala`, `sette-e-mezzo-tv-piccolo-decide`, `cucu-tv-piccolo-decide` |
| T5 | **La carta scelta copre l'avviso** «Tocca di nuovo la carta per giocarla». La carta si alza di 20 px e ha un contorno di 4 + 3 px, mentre sotto l'avviso ci sono 10 px di margine: la frase che spiega il secondo tocco è proprio quella che sparisce. Succede su tutti i telefoni e sul tablet. | confonde | `partita.css` (`.mano .carta.scelta`, `.mano-avviso`) | `briscola-tv-pixel-selezione`, `tressette-tv-piccolo-selezione`, `tressette-tablet-tablet-selezione`, `sette-e-mezzo-tv-pixel-decide`, `cucu-tv-pixel-riepilogo` («Hai 3 vite» coperto) |
| T6 | **Scritte sovrapposte sul tavolo del telefono a 4 giocatori.** «24 carte nel mazzo» finisce sopra «Coppia gialla», e il mazzo nasconde il nome del posto a sinistra. | confonde | `games/scopa`, `scopone`, `briscola` (stili del tavolo) | `scopa-tv-pixel-selezione-presa`, `scopa-tv-piccolo-selezione-presa`, `briscola-tv-pixel-selezione`, `briscola-solo-piccolo-mano` |
| T7 | **Il turno detto in modi diversi e a volte sbagliati.** Anna, quando tocca a lei, legge «Tocca a Anna». Cucù scrive «tocca a lui» anche a chi guarda e alle donne. Si legge «a Anna» invece di «ad Anna». Il segno del turno cambia da gioco a gioco: pillola gialla, bordo, solo testo. | confonde | `games/*/ui.js` (`Tocca a ${…}` in 7 giochi) | `burraco-desktop-desktop-selezione-multipla`, `cucu-tv-pixel-decide` |
| T8 | **I pulsanti spenti sembrano accesi.** In Burraco «Cala» spento è pieno, verde oliva al 35%, mentre «Scarta» attivo è solo un contorno: a colpo d'occhio sembra il contrario. Il motivo per cui un pulsante è spento non è scritto vicino al pulsante. | confonde | `games/burraco/style.css` | `burraco-desktop-desktop-selezione-multipla`, `burraco-tvp-piccolo-blocco-40` |
| T9 | **Solo Tressette spegne le carte che non si possono giocare.** Negli altri giochi lo si scopre dopo il tocco (Burraco e Scala 40 lo spiegano bene, ma dopo). | fastidio | `games/*/ui.js` | `tressette-tv-pixel-selezione` (modello buono) |
| T10 | **Mani lunghe senza ordinamento.** Solo Burraco ha «Per seme / Per valore». Scala 40 (13-14 carte), Tressette e Scopone (10) non hanno scelta. | fastidio | `games/scala-40`, `tressette`, `scopone` `ui.js` | `scala-40-insieme-iphone-selezione-multipla` |
| T11 | **Fine partita sulla TV poco leggibile.** I numeri dei punti sono in `1.2rem`, circa 19 px su una TV dove il titolo è di 90 px. Gli angoli delle carte (`z-index: 1`) e le carte in movimento passano **sopra** il velo di fine (`.tv-fine` senza `z-index`). | confonde | `tv.css`, `partita.css` (`.fine-punti b`), `cards.css` | `briscola-tv-tv-9-ultimo`, `scopone-tv-tv-9-ultimo`, `cucu-tv-tv-9-ultimo`, `burraco-tv-tv-9-ultimo` |
| T12 | **TV durante la presa.** La carta giocata esce in alto e le carte del tavolo coprono il nome del posto in basso. | confonde | `games/scopa`, `rubamazzo` (tavolo TV) | `scopa-tv-tv-presa`, `rubamazzo-tv-tv-presa` |
| T13 | **Il telefono mostra tutto il tavolo anche con la TV in onda.** La classe `.con-tv` c'è (`partita.js`) ma nessuno stile la usa. Il telefono rimpicciolisce mano e tavolo per ripetere quello che la TV già mostra in grande. | fastidio | `partita.css` | tutte le prove `tv` |
| T14 | **«Dai le carte» lo può toccare chiunque.** `avanti` è tra le mosse valide di ogni giocatore in Scopa, Scopone, Tressette, Burraco, Scala 40 e Cucù: chi è più veloce chiude il riepilogo della mano per tutti. Non ho misurato quanto tempo resta agli altri. | confonde | `games/*/rules.js` (`avanti`), `ui.js` | `scopa-tv-pixel-riepilogo`, `tressette-tv-pixel-riepilogo` |
| T15 | **«Chiudi la partita» (Sette e mezzo) senza conferma.** Un tocco chiude la partita per tutti; lo vedono il banco e il posto 0. | confonde (rischio di tocco per sbaglio) | `games/sette-e-mezzo/ui.js` | `sette-e-mezzo-tv-pixel-blocco-17` |
| T16 | **Riepiloghi di mano in caratteri di circa 11 px** sul telefono: tabelle di carte, denari, primiera, scope. | fastidio | stili dei giochi | `scopa-tv-pixel-riepilogo`, `scopone-tvp-piccolo-riepilogo` |
| T17 | **Posti con dati ripetuti o tagliati.** «Carte prese / punti» appaiono per posto anche dove si conta per coppia (Briscola e Scopa a 4). I nomi sono tagliati: «Nonna …», «Carla 7 car…». | fastidio | `games/briscola`, `scopa`, `scala-40` | `scala-40-tv-pixel-pronto-attacca`, `scala-40-insieme-pixel-9-ultimo` |
| T18 | **Nei giochi a prese non c'è «che cosa è appena successo».** Chi alza gli occhi non sa chi ha preso che cosa. Burraco, Scala 40, Sette e mezzo, Cucù e Mercante hanno la riga del momento, che funziona. | fastidio | `games/briscola`, `scopa`, `scopone`, `rubamazzo`, `tressette` | `briscola-tv-pixel-selezione` |
| T19 | **La selezione cambia aspetto da un gioco all'altro**: contorno e 20 px in su, 8-10 px, 22% della carta, tratteggio. | fastidio | `partita.css`, stili dei giochi | confronto in `sheets/` |
| T20 | **Tablet e computer usano il layout del telefono allargato.** Testi di 9-11 px su 820 px di larghezza, «Cala» e «Scarta» larghi 670 px ciascuno, tavolo mezzo vuoto, carte della mano di 72 px. | fastidio | `partita.css` | `tressette-tablet-tablet-selezione`, `burraco-desktop-desktop-selezione-multipla` |
| T21 | **Risultati non concordati**: «Vince Anna e Nonna Ada» invece di «Vincono…». | fastidio | `games/*/ui.js` (`result`) | `briscola-tv-pixel-9-ultimo` |
| T22 | **Parole vicine al denaro.** In Sette e mezzo compaiono «puntata» e «monete», in Mercante «monete». Non sono le tre parole vietate dal `CLAUDE.md`, ma la regola chiede «gettoni di gioco senza valore». Proposta: «gettoni» e «gettoni in gioco». Da decidere con chi cura il tono. | fastidio | `games/sette-e-mezzo/ui.js`, `games/mercante-in-rete/ui.js` | `sette-e-mezzo-tv-pixel-decide` |

### 2.2 Problemi per gioco

**Briscola** (pulita, la migliore insieme a Scopone)
- **Confonde.** Sul telefono piccolo il mazzo con la briscola copre il posto di sinistra.
  - Schermate: `briscola-solo-piccolo-mano`, `briscola-tv-pixel-selezione`.
- **Confonde.** Vale T5 (avviso coperto).
- **Fastidio.** A 4 la presa è mostrata per posto e non per coppia.
- **Fastidio.** Sulla TV le carte della presa si sovrappongono molto (`briscola-tv-tv-m012`).

**Scopa**
- **Buono.**
  - Le prese possibili sono pulsanti con le carte in miniatura.
  - Una presa sola viene evidenziata a tratteggio sul tavolo.
  - C'è «Lasciala in tavola».
  - Le scope sono segnate.
- **Confonde.** Scritte del tavolo sovrapposte a 4 (T6).
- **Confonde.** Sulla TV la presa va fuori quadro (T12).
- **Fastidio.** Riepilogo della mano scritto piccolo (T16).
- **Fastidio.** Nessuna riga «Bruno ha preso 5♣ e 2♠ con il 7♦» (T18).

**Scopone**
- **Buono.**
  - Coppie negli angoli con il pallino del colore.
  - Mano di 10 carte su due file.
- **Bloccante.** Fine partita tagliata sul telefono piccolo (T1).
- **Bloccante.** Non parte contro il computer (T3).
- **Fastidio.** Mano ordinata in un modo solo.

**Rubamazzo**
- **Buono.** «Ruba a Carla (n carte)» in rosso è chiarissimo.
- **Confonde.** Quando compaiono le scelte il tavolo si schiaccia sotto il pannello e le carte vanno sopra la barra
  (T4).
  - Schermate: `rubamazzo-tv-piccolo-scelta-prese`, `rubamazzo-tv-iphone-selezione-presa`.

**Tressette**
- **Buono, da prendere come modello.**
  - Carte non giocabili spente.
  - Segnali «Gioca e basta / Busso / Striscio» con la spiegazione.
  - Punti in alto.
  - Ultima presa accanto a chi l'ha fatta.
  - «Carte 1⅔» spiegato.
- **Confonde.** Avviso coperto dalla carta scelta (T5).
- **Non verificato.** L'accusa (nessuna capitata).
- **Fastidio.** Sul tablet testi minuscoli e tavolo vuoto (T20).

**Burraco**
- **Buono.**
  - Mano a file per seme con le carte sovrapposte e gli angoli leggibili.
  - «Togli la scelta (n)».
  - Errori spiegati: «Scegli almeno tre carte…», «Questa carta l'hai appena presa…».
  - «Attacca a [estremi]» con il gioco evidenziato.
- **Bloccante.** Mano fuori dallo schermo con molti «Attacca a» (T2).
- **Confonde.** Il gioco evidenziato a cui attaccare non si vede (T4).
- **Confonde.** «Cala» spento sembra il pulsante principale (T8).
- **Confonde.** La carta appena pescata si illumina di blu senza una legenda: non si sa che cosa voglia dire.
- **Fastidio.** «0 punti» per tutta la partita: non c'è il punteggio dei giochi calati.
- **Fastidio.** Si pesca solo con i pulsanti; toccare il tallone o il pozzo non fa niente.
- **Fastidio.** Sulla TV i giochi calati sono piccoli (7,4 vh) dentro riquadri mezzi vuoti (`burraco-tv-tv-m043`).

**Scala 40**
- **Buono.**
  - Prepara → Apri con «Apertura: 47 punti su 40».
  - Spiegazioni: «Lo scarto si prende solo dopo aver aperto», «Devi usare subito…».
  - «Non hai ancora aperto».
- **Bloccante sul telefono piccolo.** Il pannello di apertura spinge la mano fuori (`scala-40-tv-piccolo-apri`).
- **Confonde.** Due pulsanti identici «Attacca a 7♥ 7♦ 7♠».
  - Carla aveva due tris uguali, con il jolly al posto del 7♦.
  - Il pulsante non dice di chi è il gioco né quale dei due è.
  - Non dice che il 7♦ è un jolly, che si potrebbe anche prendere.
  - Schermata: `scala-40-tv-pixel-pronto-attacca`.
- **Fastidio.** Nessun ordinamento (T10).
- **Fastidio.** Linguette degli avversari tagliate («Carla 7 car…»).
- **Fastidio.** Etichetta del jolly («7♦») minuscola sul telefono.
- **Buono.** La TV si legge (`scala-40-tv-tv-m086`), ma metà dello schermo in basso a destra resta vuota.

**Sette e mezzo**
- **Buono.**
  - Pulsanti grandi «Carta / Sto».
  - «Coperta: la vedi solo tu».
  - «Hai 7».
  - TV chiara e grande (`sette-e-mezzo-tv-tv-m021`).
- **Confonde.** «Chiudi la partita» senza conferma (T15).
- **Confonde.** Pannello che schiaccia il tavolo sul telefono piccolo (T4).
- **Fastidio.** «Puntata» e «monete» (T22).

**Cucù**
- **Buono.** «Tengo / Scambio con Carla» con una riga di spiegazione; la TV è buona.
- **Bloccante.** Non parte contro il computer (T3).
- **Confonde.** «Tocca a lui» (T7).
- **Confonde.** «Hai 3 vite» coperto dalla carta (T5).
- **Fastidio.** Il quinto tassello è tagliato sul telefono piccolo.

**Tombola**
- **Buono.**
  - TV ottima: numero grande, tabellone, premi, chi è vicino.
  - Cartelle leggibili sul telefono.
- **Fastidio / da decidere.** Si segna solo in automatico: manca il gesto tradizionale di segnare da sé, da offrire come
  scelta.
- **Nota.** La pagina della Tombola già scorre (`.tel.gioco-tombola { overflow: auto }`): è l'unico gioco senza T1.

**Mercante in rete**
- **Buono.** La scena sulla TV è chiara; «+1 offri 1» sul telefono si capisce.
- **Fastidio.** Il telefono scorre e il testo del tavolo è piccolo (`mercante-in-rete-tv-piccolo-9-ultimo`).
- **Fastidio.** Figure provvisorie con emoji.
- **Fastidio.** «Monete» (T22).

## 3. Modello comune

### 3.1 Convenzioni dai giochi di riferimento

| Convenzione | Stato | Fonte |
|---|---|---|
| **Una sola riga di istruzione** sul tavolo, sopra la mano, che conta quello che manca: «Select 3 cards…» → «Select 2 more cards…» → «Now click the arrow…» | [verificato] | cardgames.io Hearts (scratchpad `team/shots/cardgames.io-hearts/b-una-scelta.png`, `c-tre-scelte.png`) |
| **Il comando di conferma compare solo quando la scelta è completa**, grande e vicino a ciò che riguarda (freccia verso chi riceve, «PASS» accanto alla carta scoperta) | [verificato] | cardgames.io Hearts e Gin Rummy (`cardgames.io-ginrummy/d-dopo-turno-avversario.png`) |
| **Carta scelta = alzata di poco**, senza coprire testo | [verificato] | cardgames.io Hearts |
| **Azione non disponibile mostrata come tale** (KNOCK barrato) invece di sparire | [verificato] | cardgames.io Gin Rummy |
| **Stato della mano calcolato e mostrato** (Melds / Deadwood con i punti) | [verificato] | cardgames.io Gin Rummy |
| **Ordinare la mano** con un pulsante vicino alla mano; due criteri, seme e valore | [verificato] (Sort) · [da fonte] | cardgames.io Gin Rummy; Balatro «Sort Hand: Rank / Suit» tra «Play» e «Discard»: [Epic Games, guida](https://store.epicgames.com/blog/the-basics-of-balatro-guide-essential-tips-and-strategies-for-your-first-runs), e chi gioca chiede che sia un interruttore unico ([Steam](https://steamcommunity.com/app/2379780/discussions/0/4293690852337836941)) |
| **Pulsanti d'azione sotto la mano**, nella zona del pollice | [verificato] | cardgames.io Gin Rummy (KNOCK, Sort) |
| **Tocco per scegliere, secondo tocco o pulsante per giocare.** Il trascinamento sul telefono diventa tocco; chi gioca si lamenta quando un tocco solo gioca subito la carta senza poterla guardare | [da fonte] | [forum Unity](https://discussions.unity.com/t/designing-a-card-game-what-about-touches/561382), [MTG Arena feedback](https://feedback.wizards.com/forums/918667-mtg-arena-bugs-product-suggestions/suggestions/45850666-glitch-when-playing-cards) |
| **Carte sovrapposte**: un tocco al confine può prendere la carta sbagliata, quindi serve una parte visibile minima | [da fonte] | [MTG Arena feedback](https://feedback.wizards.com/forums/918667-mtg-arena-bugs-product-suggestions/suggestions/45850666-glitch-when-playing-cards) |
| **Conferma e annulla solo dove servono**: rallentano il gioco, quindi vanno nei passi critici e facili da sbagliare | [da fonte] | [Board Game Arena, forum sviluppatori](https://forum.boardgamearena.com/viewtopic.php?p=66646), [richiesta «undo or confirm»](https://it.boardgamearena.com/bug?id=28459) |
| **Bersagli da toccare**: almeno 24×24 px (WCAG 2.2 AA), meglio 44×44 (Apple) o 48 dp (Material) | [da fonte] | [W3C, 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [Apple design tips](https://developer.apple.com/design/tips/), [Smashing Magazine](https://www.smashingmagazine.com/2012/02/finger-friendly-design-ideal-mobile-touchscreen-target-sizes/) |
| **Meno movimento** per chi lo chiede nel sistema | [da fonte] | [MDN `prefers-reduced-motion`](https://developer.mozilla.org/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) (già rispettato da `motion.js` e `tv.css`) |
| **La mano si può riaprire o nascondere** quando il tavolo è grande (giochi da tavolo con molte carte) | [da fonte] | [Board Game Arena, forum](https://forum.boardgamearena.com/viewtopic.php?p=176451) |

### 3.2 Principi

1. **Lo schermo non trabocca mai.** Ogni zona ha un'altezza minima e una massima. Quello che non ci sta scorre
   **dentro** la sua zona, mai fuori dallo schermo. I pulsanti della fase restano sempre visibili.
2. **Una frase dice che cosa fare adesso**, sempre nello stesso posto, mai coperta.
3. **L'interfaccia non decide le regole.** Carte accese o spente, pulsanti, bersagli: tutto viene da `st.legal`. I
   motivi dei divieti arrivano dal tavolo (§3.5).
4. **Lo stesso gesto fa la stessa cosa in tutti i giochi**: tocco = scegli, secondo tocco o pulsante = gioca,
   «Togli» = annulla la scelta.
5. **La TV è il tavolo, il telefono è la mano.** Con la TV in onda il telefono riduce il tavolo a ciò che serve per
   decidere. La TV non mostra mai le carte di nessuno: riceve solo la vista pubblica, com'è già oggi.
6. **Ciò che è appena successo si legge**, non solo si vede passare in 420 ms.

### 3.3 Il guscio della partita (telefono)

`partita.js` oggi disegna la barra, `ui.table()`, `ui.hand()` e la fine. Il guscio nuovo aggiunge zone fisse; i giochi
riempiono le parti con funzioni facoltative. Se una funzione manca vale il comportamento di oggi, così si migra un
gioco alla volta.

```
 Pixel 7 · 412×839                         zone e chi le riempie
┌──────────────────────────────────────┐
│ Scopa              [▢ TV]      [⋯]   │  BARRA      guscio (04 §3.12: il codice va nel menu ⋯)
│ ┌Bruno ●3┐ ┌Carla ●3┐ ┌Zi Pino ●3┐   │  POSTI      guscio + ui.seats? (nome, carte in mano,
│  Noi 4 · Loro 2 · a 11          ▾    │             coppia, turno) · PUNTI in una riga, ▾ = dettaglio
├──────────────────────────────────────┤
│                                      │
│        ┌──┐ ┌──┐ ┌──┐ ┌──┐           │  TAVOLO     ui.table(st, sel)
│        │7♦│ │5♣│ │R♥│ │2♠│           │             min 32% dell'altezza; se il contenuto
│        └──┘ └──┘ └──┘ └──┘           │             non ci sta, scorre dentro
│           mazzo · 24                 │
├──────────────────────────────────────┤
│ Bruno ha preso 5♣ e 2♠ con il 7♦     │  ULTIMA MOSSA  ui.last? (grigio, una riga)
│ ● Tocca a te: scegli una carta       │  TURNO       ui.hint(st, sel): UNA frase, giallo
├──────────────────────────────────────┤  (spazio riservato: la carta alzata non lo copre)
│   ┌────┐ ┌────┐ ┌────┐               │
│   │ 7♦ │ │ 5♣ │ │ R♥ │   Seme|Valore │  MANO        ui.hand(st, sel) · ordina (se ≥ 7 carte)
│   └────┘ └────┘ └────┘               │
├──────────────────────────────────────┤
│ [ Togli (1) ]  [   Gioca il 7♦    ]  │  AZIONI      ui.actions(st, sel): max 2 pulsanti + «Altro…»
└──────────────────────────────────────┘  fissa in basso, area sicura iOS
```

**Altezze.**
- La barra delle azioni è al massimo 2 pulsanti alti 48 px.
- La mano è al massimo 3 file (§3.6).
- Il tavolo occupa almeno il 32% dell'altezza (circa 200 px su 640).
- Se una fase offre più di 2 scelte (5 «Attacca a», 4 prese possibili), la barra mostra **«Scegli dove attaccare (5)»**
  e apre un **foglio** sopra il tavolo: un elenco che scorre, con «Annulla». Il tavolo resta dietro, visibile in
  alto.
- In alternativa, i bersagli si toccano direttamente sul tavolo (§3.7).

**Telefono con la TV in onda** (`.tel.con-tv`): il tavolo si riduce a una striscia e la mano si ingrandisce.

```
┌──────────────────────────────────────┐
│ Scopa           [● In onda]    [⋯]   │
│ Tocca a te · Noi 4 · Loro 2          │  posti e punti in una riga
│ In tavola:  7♦ 5♣ R♥ 2♠  (piccole)   │  solo ciò che serve per scegliere
├──────────────────────────────────────┤
│ ● Tocca a te: scegli una carta       │
│  ┌──────┐ ┌──────┐ ┌──────┐          │  carte fino a 136 px
│  │  7♦  │ │  5♣  │ │  R♥  │          │
│  └──────┘ └──────┘ └──────┘          │
│ [          Gioca il 7♦           ]   │
└──────────────────────────────────────┘
```

Per Burraco e Scala 40 «solo ciò che serve» vuol dire:
- i propri giochi calati e quelli a cui si può attaccare la carta scelta;
- tallone e pozzo.

Il resto sta sulla TV, ed è raggiungibile con «Vedi il tavolo» (foglio). Questa variante va provata con persone vere
prima di renderla predefinita: **non verificato**.

**Fine partita** (contenuto e testi in `04` §3.13).
- `.tel-fine` diventa un foglio che scorre: titolo, punti grandi, «Dettagli» chiuso.
- Sotto c'è un piede fisso con «Un'altra partita» e «Cambia gioco o regole» (capotavola), oppure il testo d'attesa e
  «Lascia il tavolo» (ospite).
- Il piede è sempre dentro lo schermo.

### 3.4 Scelta, selezione multipla e annulla

- **Una carta da giocare** (Briscola, Tressette, Scopa, Scopone, Rubamazzo, Sette e mezzo):
  - primo tocco: la carta si alza di **12 px** con il contorno giallo;
  - la barra dice «Gioca il 3 di coppe»;
  - secondo tocco sulla carta **o** tocco sul pulsante: la carta si gioca;
  - tocco su un'altra carta: cambia la scelta;
  - tocco sul tavolo vuoto: toglie la scelta.

  Il pulsante serve a chi non scopre il secondo tocco, che oggi è spiegato proprio dalla frase che la carta copre
  (T5).
- **Più carte** (Burraco, Scala 40, eventuali scambi):
  - ogni tocco aggiunge o toglie una carta;
  - la frase conta: «Scegli almeno 3 carte per calare · ne hai scelte 2»;
  - la barra mostra «Togli (2)» a sinistra e a destra l'azione principale, quando è valida per `st.legal`;
  - quando non è valida, l'azione si vede spenta e **sotto c'è il motivo** (§3.5);
  - la scelta resta anche quando arriva un aggiornamento: `keep()` di `main.js` già lo fa, e va tenuto.
- **Scelta tra più prese o più bersagli.** I pulsanti con le carte in miniatura sono quelli di Scopa, che vanno bene.
  Se sono più di 2 vanno nel foglio (§3.3), e ognuno dice **di chi** è e **quale**: «Attacca al gioco 2 di Carla:
  7♥ ★ 7♠».
- **Annulla.**
  - La selezione si annulla sempre.
  - In Scala 40 «Togli» annulla un gioco preparato e non ancora aperto; esiste già, va reso uguale a «Togli».
  - Una mossa mandata al tavolo **non** si annulla: in multigiocatore gli altri l'hanno già vista. La protezione è il
    doppio passo (scegli → conferma).
  - Il «turno in bozza» di Burraco e Scala 40 (cala, attacca e scarta, poi conferma tutto) richiede il motore: è P2,
    da valutare.
- **Conferma** solo per ciò che vale per tutti e non si rimedia: «Chiudi la partita», «Interrompi la partita»
  (`04` §3.12), «Esci lo stesso». Le mosse di gioco non chiedono conferma.

### 3.5 Carte che si possono e non si possono giocare

- Il gioco espone `ui.playable(st)`: l'insieme delle chiavi carta che compaiono in almeno una mossa di `st.legal`. È
  una lettura delle mosse valide, non una regola.
- Il guscio mette `.spenta` alle carte fuori dall'insieme, ma **solo quando tocca a te e la fase chiede una carta**.
  Fuori turno le carte restano normali, perché si possono guardare e ordinare.
- **Stile comune** (`cards.css`): `opacity: .45`, niente alzata e un segno in basso, per chi non distingue bene
  l'opacità. Una carta spenta resta toccabile: il tocco **spiega** e non gioca.
- **Il motivo lo dà il tavolo, non l'interfaccia.** Proposta: le regole aggiungono alla vista un campo `vincolo` con
  un testo breve, per esempio:
  - «Devi rispondere a coppe» (Tressette);
  - «Questa carta l'hai appena presa dal pozzo» (Burraco);
  - «Prima devi aprire» (Scala 40).

  Il guscio lo mostra nella riga del turno per 3 secondi. Burraco e Scala 40 oggi scrivono già questi testi in
  `ui.js`: vanno spostati vicino alle regole, così l'interfaccia non deduce niente.
- **Pulsanti spenti.** Contorno tratteggiato, testo al 60% e nessun riempimento. Il pulsante principale attivo è
  l'unico pieno (correzione di T8).

### 3.6 Ordinamento e mani lunghe

- **Ordina** compare con 7 carte o più: Tressette, Scopone, Burraco e Scala 40 (non in Cucù, che ha una carta).
  - È un interruttore unico «Seme | Valore» accanto alla mano.
  - La scelta si ricorda per gioco in `localStorage`, con `try/catch`.
  - L'ordine predefinito è quello di oggi.
- **Mani lunghe.**
  - Prima le carte si stringono fino a una **parte visibile minima di 28 px**: angolo con valore e seme, sopra i
    24 px di WCAG 2.5.8.
  - Poi vanno a file: al massimo 3, a file per seme come in Burraco, che funziona.
  - Oltre le 3 file, la mano scorre **dentro** la sua zona, in orizzontale per fila. La barra delle azioni resta
    ferma.
- **Carta nuova** (pescata o presa dal pozzo): un bordo blu per un turno, con la legenda una volta sola nella riga
  del turno («In blu la carta che hai appena pescato»).

### 3.7 Giochi calati, attacchi, tallone e pozzo

- **Pescare.** Il tallone e il pozzo si toccano direttamente; i pulsanti restano come alternativa e per chi usa il
  lettore di schermo. Il bersaglio è almeno 44×44 px.
- **Giochi calati.**
  - Ogni gioco sul tavolo ha un numero piccolo (①②③) e il nome del proprietario nella sua riga.
  - Il jolly si mostra come jolly, con la stella e il valore che fa: «★ = 7♦». Oggi si legge solo «7♦» in piccolo.
- **Attaccare.** Si sceglie la carta, poi:
  - i giochi a cui si può attaccare (da `st.legal`) si illuminano sul tavolo e **si toccano**;
  - il pulsante equivalente nel foglio dice «Attacca al gioco ② di Carla».
  - Se il gioco evidenziato non è nella vista, il tavolo **ci scorre da solo** (`scrollIntoView`) prima di mostrare la
    frase che lo cita.
- **Punti dei giochi calati.** In Burraco e Scala 40 il posto mostra il totale corrente dei giochi calati, se la vista
  lo dà; altrimenti va aggiunto alle regole. Oggi resta «0 punti» fino alla fine.

### 3.8 Turni e avversari

- **Posto comune** (`cards.js` o un nuovo `posti.js`):
  - nome intero su una riga, che va a capo invece di essere tagliato;
  - carte in mano;
  - pallino della coppia, se ci sono coppie;
  - stato: «mazziere», «banco», «ha aperto».

  Il posto di turno ha un **anello giallo e la scritta «gioca»**; chi guarda legge **«tu»**.
- **Frasi del turno** con un'unica funzione `turno(st, seat)`:
  - a chi guarda: «Tocca a te: …»;
  - per gli altri: «Tocca a Bruno», «Tocca ad Anna» (con la «d» davanti a vocale «a»), «Tocca al mazziere,
    Carla».

  Mai «lui» o «lei».
- **Punti per coppia una volta sola**: «Noi 4 · Loro 2». Il dettaglio per posto sta nel pannello ▾.
- **Disposizione.** Fino a 4 posti si va intorno al tavolo (su, sinistra, destra; giù sei tu). Da 5 posti in su
  (Sette e mezzo, Cucù, Mercante) si usa una fascia di posti che scorre in orizzontale sul telefono e una griglia sulla
  TV.

### 3.9 Movimento, ritmo e riscontro

- **Si tiene.** Il movimento FLIP di `motion.js` (420 ms, carte con `data-card`), le pause sulle prese (1,5 s), la
  pausa sulla scopa (2,2 s) e il rispetto di `prefers-reduced-motion`.
- **Si aggiunge.**
  - Riga «ultima mossa» nei giochi a prese, che resta fino alla mossa dopo.
  - Un breve impulso dell'anello quando il turno passa a te.
  - Sulla TV, la riga dell'ultima mossa in grande.
- **Errori.** La frase del turno diventa rossa per 3 secondi con il motivo (§3.5), poi torna normale. Non ci sono
  finestre da chiudere.
- **Vibrazione** quando tocca a te (`navigator.vibrate`): solo Android, P2. Su iPhone non esiste (DA VERIFICARE SU
  IPHONE).
- **Lettori di schermo.** La riga del turno è `aria-live="polite"`.

### 3.10 Gerarchia dell'informazione

| Ordine | Telefono | TV |
|---|---|---|
| 1 | Che cosa devo fare (riga del turno) | Il centro del tavolo (carte giocate, prese, giochi calati) |
| 2 | La mia mano | Di chi è il turno (anello sul posto + nome grande) |
| 3 | Che cosa è appena successo | Che cosa è appena successo (riga grande) |
| 4 | Il tavolo che serve per decidere | Punti (Noi / Loro o per posto) |
| 5 | Punti (una riga, dettaglio a richiesta) | Codice del tavolo (piccolo, in alto) |

**Dimensioni sulla TV.**
- Tutto in `em` o in `vh` partendo da `.tv` (`clamp(16px, 1.55vw, 34px)`), mai in `rem`: è la correzione di T11.
- Punti finali almeno a 1,6em.
- Velo di fine sopra tutto (`z-index: 30`).

### 3.11 Punteggi e fine

- **Durante la partita.** Una riga di punti sotto i posti; toccandola si apre il dettaglio.
- **Fine della mano** (Scopa, Scopone, Tressette, Burraco, Scala 40, Cucù).
  - Tabella con le categorie del gioco (carte, denari, settebello, primiera, scope…) in caratteri di almeno 15 px sul
    telefono e 1,2em sulla TV. Il totale della mano e il totale della partita sono in grassetto.
  - **Ognuno tocca «Pronto»** e le carte si danno quando sono pronti tutti, o quando il capotavola tocca «Dai le carte
    adesso». Questo cambia `avanti`, che oggi è valido per chiunque: serve una decisione e una modifica alle regole
    del flusso (T14).
- **Fine della partita.**
  - Titolo concordato: «Hai vinto», «Avete vinto», «Vince Bruno», «Vincono Anna e Nonna Ada».
  - Totali grandi e dettagli chiusi.
  - Pulsanti come da `04` §3.13, nel piede fisso (§3.3).

### 3.12 Adattamento

| Formato | Regola |
|---|---|
| Telefono verticale (tipico 390-412 × 800+) | Guscio del §3.3. Carte della mano `min(29vw, 136px, 17vh)` come oggi. |
| Telefono piccolo (altezza ≤ 680) | Barra in alto compatta (40 px). Posti in una riga sola. Tavolo almeno 32%. Fogli invece di liste di pulsanti. Carte della mano al massimo 15vh. |
| Telefono orizzontale | Non è il caso principale: tavolo a sinistra, mano e azioni a destra (P2). |
| Tablet (larghezza ≥ 700) e computer | Guscio centrato largo al massimo 960 px. Testi di base 18 px. Pulsanti larghi al massimo 360 px. Carte della mano fino a 140 px. Il tavolo prende l'altezza libera. Sul computer funzionano il clic e il fuoco da tastiera (`:focus-visible`). |
| TV 1920×1080 (e 1280×720) | Come oggi in `vh` e `em`. Posti intorno al tavolo. Niente del telefono. Prova obbligatoria anche a 1280×720. |

**CSS da usare.**
- Si usano `flex`, `grid`, `gap`, `position: sticky`, `overflow: auto`, `min()` / `max()` / `clamp()`,
  `aspect-ratio`, `inset`, `env(safe-area-inset-bottom)` e `@media`.
- `dvh` va **sempre** dopo il valore in `vh`: `dvh` c'è solo da Chromium 108.
- **Niente** `:has()`, annidamento, `color-mix()`, container query, `@layer`, `svh` / `lvh` né `text-wrap`.

### 3.13 Micro-istruzioni

- **Forma.** Una frase sola nella riga del turno: verbo all'inizio, al massimo circa 60 caratteri, dà del «tu» e dice
  **che cosa toccare**.
- **Esempi.**
  - Briscola: «Tocca a te: scegli una carta» → «Tocca di nuovo la carta, o “Gioca”».
  - Scopa: «Con il 7♦ puoi prendere in due modi: scegli quale».
  - Burraco: «Pesca dal tallone o prendi gli scarti» → «Scegli almeno 3 carte per calare · 2 scelte» → «Scegli una
    carta da scartare per finire il turno».
  - Scala 40: «Prepara giochi per 40 punti: ora 27».
  - Sette e mezzo: «Hai 5: carta o sto?».
  - Cucù: «Tieni la carta o scambiala con Carla».
  - Mercante: «Offri 1 per la carta di Bruno, o passa».
- **Prima volta per gioco.** Un aiuto in più sotto la frase, che si chiude: «Le carte grigie adesso non si possono
  giocare». Modalità, salvataggio e azzeramento sono in `04` §5.

## 4. Proposte per gioco

**Briscola**
- Mazzo e briscola nel centro, sotto le carte giocate, mai sopra un posto.
- Prese per coppia a 4.
- Riga «Bruno prende con l'asso di coppe (11 punti)».
- Pulsante «Gioca» dopo il primo tocco.

**Scopa**
- Tieni i pulsanti di presa.
- Testi del tavolo su una griglia senza sovrapposizioni (mazzo in un angolo fisso, coppie in alto).
- Riepilogo leggibile (§3.11).
- Riga dell'ultima presa.
- Sulla TV la presa resta dentro il quadro: carte del tavolo in griglia con il massimo di 2 righe e pila a lato.

**Scopone**
- Tieni la disposizione e la mano su due file.
- Aggiungi l'ordinamento.
- Fine partita scorrevole.
- Parte contro il computer con 3 computer, oppure 1 computer come compagno e 2 avversari, se ci sono 2 persone (`04`
  §4.2).

**Rubamazzo**
- Tieni «Ruba a Carla».
- Quando ci sono più prese, foglio delle scelte invece della lista che schiaccia il tavolo.

**Tressette**
- È il modello per le carte spente e per i segnali.
- Il motivo «Devi rispondere a coppe» va nella riga del turno toccando una carta spenta.
- Ordinamento.
- Sul tablet il layout del §3.12.
- Accuse: da provare quando capitano, **non verificato**.

**Burraco**
- Foglio «Scegli dove attaccare (n)».
- Bersagli toccabili sul tavolo, con lo scorrimento al gioco evidenziato.
- «Cala» spento davvero spento, con il motivo.
- Pesca toccando tallone e pozzo.
- Legenda della carta blu.
- Punti dei giochi calati in corso.
- Sulla TV giochi più grandi, fino a 11vh, e riquadri senza spazio vuoto.

**Scala 40**
- Ordinamento.
- Pulsanti di attacco con proprietario e numero («Attacca al gioco ② di Carla»).
- Il jolly mostrato come «★ = 7♦», con «Prendi il jolly» vicino quando è valido.
- Linguette degli avversari che vanno a capo.
- Pannello «Apertura: 27 su 40» dentro la barra delle azioni, a altezza fissa, con l'elenco dei giochi preparati che
  scorre.

**Sette e mezzo**
- Tieni «Carta / Sto».
- «Chiudi la partita» nel menu ⋯ con la conferma «La partita finisce per tutti. Chiudere?», oppure in un pulsante
  secondario con la stessa conferma.
- «Gettoni» al posto di «monete» e «puntata» (T22).

**Cucù**
- «Tocca a Carla».
- Riga «Hai 3 vite» sopra la carta, non dietro.
- Fascia dei posti per tanti giocatori.
- Parte contro il computer con 2 computer.

**Tombola**
- Tieni la TV.
- Scelta «Segno io / Segna il telefono»: P2, con la segnatura automatica predefinita.
- La pagina che scorre resta: va bene per le cartelle.

**Mercante in rete**
- Testo del tavolo almeno 15 px.
- Pulsanti di offerta nella barra fissa.
- Figure disegnate invece delle emoji (con l'identità visiva).
- «Gettoni» (T22).

## 5. Modifiche

I file sono quelli dell'hub diviso in moduli (`b55bb4a`). Le prove di accettazione si possono scrivere in `tools/e2e/`
partendo da `team/ux/play.mjs` (nello scratchpad), che gioca solo toccando l'interfaccia e misura le zone.
«Telefono piccolo» = viewport 360×640.

### 5.1 P0 (subito)

| # | Modifica | File | Criterio di accettazione (Playwright) |
|---|---|---|---|
| P0-1 | **Fine partita sempre raggiungibile.** `.tel-fine` diventa un foglio: corpo con `overflow-y: auto`, piede fisso con i pulsanti; il guscio `.tel` resta alto quanto lo schermo. Risolve T1. | `apps/hub/src/partita.js`, `partita.css` | Telefono piccolo, Burraco e Scopone a 4, capotavola, fine partita: `[data-act="ancora"]` ha `bottom ≤ 640` **senza scorrere**. Dopo `scrollIntoView` dell'ultimo `li` del riepilogo, quel `li` è visibile e il pulsante resta visibile. Lo stesso su Pixel 7 e iPhone 13 emulato. |
| P0-2 | **La mano e le azioni restano sullo schermo.** `.tel-tavolo` ha un minimo (32% dell'altezza), le azioni sono al massimo 2 pulsanti, con più scelte si apre il foglio «Scegli dove attaccare (n)» / «Scegli la presa (n)» che scorre. Vale per Burraco, Scala 40 (pannello di apertura a altezza fissa), Rubamazzo, Scopa, Sette e mezzo, Cucù. Risolve T2 e T4. | `partita.css`, `partita.js` (zona azioni e foglio), `games/burraco/ui.js` + `style.css`, `games/scala-40/ui.js` + `style.css`, `games/rubamazzo`, `scopa`, `sette-e-mezzo`, `cucu` | Su telefono piccolo, in **ogni** passo di una partita giocata a tocchi per ciascuno degli 11 giochi: ogni `.tel-mano .carta` ha `bottom ≤ 640`; `.tel-tavolo` è alto almeno 160 px; nessuna carta di `.tel-tavolo` interseca `.tel-barra`; c'è almeno un pulsante d'azione visibile. In Burraco, con una carta scelta che si attacca a 3 o più giochi: il numero di `button` visibili nella zona azioni è ≤ 3 e il foglio elenca tutti i bersagli. |
| P0-3 | **«Contro il computer» parte sempre.** Computer aggiunti fino ai posti del gioco. È **lo stesso intervento** del P0-3 di `04-architettura-navigazione.md`: uno solo, lì il dettaglio. Risolve T3. | `apps/hub/src/main.js`, `games/catalog.js` | Come in `04` P0-3. In più: per Scopone e Cucù, dopo il nome compare `.tel-tavolo` entro 5 s. |
| P0-4 | **La frase del turno non è mai coperta.** La carta scelta si alza di 12 px (non 20) e il contorno è dentro la carta (`outline-offset: -2px`). `.mano-avviso` ha uno spazio riservato sotto, oppure diventa la riga del turno separata dalla mano. Stile della selezione uguale in tutti i giochi (T19). Risolve T5. | `partita.css` (`.mano .carta.scelta`, `.mano-avviso`), `games/*/style.css` (togliere le alzate locali) | Pixel 7, telefono piccolo e tablet; Briscola, Tressette, Sette e mezzo, Cucù; una carta scelta: il rettangolo di `.mano-avviso` non interseca quello di `.carta.scelta`, e `document.elementFromPoint` al centro della frase restituisce la frase o un suo figlio. |
| P0-5 | **TV: fine partita sopra tutto e leggibile.** `.tv-fine { z-index: 30 }`; in `.tv-fine` i punti si misurano in `em` (`.tv-fine .fine-punti b { font-size: 1.6em }`). Risolve T11. | `apps/hub/src/tv.css`, `partita.css` | TV 1920×1080, fine di Cucù e Burraco: `elementFromPoint` in 9 punti a griglia dentro `.tv-fine .fine` restituisce sempre un discendente di `.fine`; `getComputedStyle('.tv-fine .fine-punti b').fontSize ≥ 40px`. Lo stesso a 1280×720 con soglia 28 px. |
| P0-6 | **Conferma per ciò che chiude la partita per tutti.** «Chiudi la partita» di Sette e mezzo apre una conferma («La partita finisce per tutti. Chiudere?» · «Chiudi» · «Continua a giocare»). Risolve T15. | `games/sette-e-mezzo/ui.js`, `apps/hub/src/main.js` (finestra di conferma comune, la stessa di «Interrompi» in `04` §3.12) | Sette e mezzo, banco su Pixel 7: dopo il tocco su «Chiudi la partita» compare la conferma e la fase resta `gioca` (letta dal WebSocket); con «Continua a giocare» la partita prosegue; con «Chiudi» la fase diventa `fine` entro 2 s. |

### 5.2 P1

| # | Modifica | File | Criterio di accettazione (Playwright) |
|---|---|---|---|
| P1-1 | **Frasi del turno giuste**: «Tocca a te», «Tocca ad Anna», mai «lui» o «lei» (funzione comune `turno(st, seat)`). Risolve T7. | nuovo `apps/hub/src/turno.js` o `cards.js`, `games/*/ui.js` (7 giochi) | In tutte le prove a tocchi: quando `view.turn === me.seat` il testo di `.tel` contiene «Tocca a te» e non contiene «Tocca a {mio nome}»; nessun testo contiene «a lui», «a lei», né «Tocca a A…» (regex `/Tocca a A/`). |
| P1-2 | **Guscio comune**: zone posti, riga ultima mossa, riga del turno (`aria-live`), mano, azioni; funzioni facoltative `ui.hint`, `ui.actions`, `ui.last`, `ui.playable`. Migrazione gioco per gioco. | `partita.js`, `partita.css`, `games/*/ui.js` | In ogni gioco migrato: esistono `.tel-turno` (una sola frase, `aria-live="polite"`) e `.tel-azioni`; la posizione `top` di `.tel-azioni` non cambia di più di 4 px tra due passi qualsiasi della stessa fase. |
| P1-3 | **Carte spente da `st.legal`** con lo stile comune e il motivo dal tavolo (`view.vincolo`). Risolve T9. | `cards.css`, `partita.js`, `games/*/ui.js` (`playable`), `games/tressette|burraco|scala-40/rules.js` (`vincolo`) | Tressette quando bisogna rispondere al seme: le carte con `.spenta` sono esattamente quelle che non compaiono in `st.legal`; il tocco su una `.spenta` non manda mosse (nessun frame in uscita) e la riga del turno mostra il `vincolo`. |
| P1-4 | **Ordina la mano** («Seme / Valore», ricordato per gioco) in Scala 40, Tressette e Scopone, come Burraco. Risolve T10. | `games/scala-40|tressette|scopone/ui.js` + `style.css` | Scala 40: dopo «Valore» le carte di `.tel-mano` sono in ordine di valore; dopo un ricaricamento l'interruttore è ancora su «Valore». |
| P1-5 | **Attacchi senza ambiguità**: numero e proprietario del gioco, jolly come «★ = 7♦», giochi bersaglio toccabili sul tavolo con lo scorrimento automatico. | `games/burraco/ui.js`, `games/scala-40/ui.js` + stili | Scala 40 con due giochi uguali di due proprietari o con due giochi uguali dello stesso: i testi dei pulsanti di attacco sono tutti diversi; il tocco sul gioco evidenziato in `.tel-tavolo` manda la stessa mossa del pulsante. |
| P1-6 | **Pulsanti spenti riconoscibili** e motivo sotto. Risolve T8. | `base.css` (`.btn[disabled]`), `games/burraco/style.css` | Burraco con 2 carte scelte: «Cala» ha `background-color` trasparente e un testo di motivo visibile entro 40 px sotto. |
| P1-7 | **Posti comuni e punti per coppia una volta sola**; nomi che vanno a capo. Risolve T17 e T6. | `cards.js` o nuovo `posti.js`, `games/briscola|scopa|scopone|scala-40` | A 4 giocatori su telefono piccolo: nessun elemento di testo dentro `.tel-tavolo` interseca un altro elemento di testo; nessun nome di posto ha `scrollWidth > clientWidth`. |
| P1-8 | **Riga «ultima mossa»** nei giochi a prese (telefono e TV). Risolve T18. | `games/briscola|scopa|scopone|rubamazzo|tressette/ui.js` | Dopo una presa, entro 2 s il testo della riga contiene il nome di chi ha preso; la riga resta fino alla mossa dopo. |
| P1-9 | **Telefono con la TV in onda** (`.tel.con-tv`): tavolo ridotto, mano più grande, «Vedi il tavolo». Risolve T13. | `partita.css`, `games/*/ui.js` (facoltativo `ui.tableCompact`) | Con una Presentation API finta (già in `e2e:hub`): in onda la larghezza minima delle carte della mano cresce di almeno il 20% rispetto a fuori onda, e `.tel-tavolo` è alto meno di 200 px. |
| P1-10 | **Riepiloghi e fine leggibili**: caratteri ≥ 15 px sul telefono, titoli concordati («Vincono…»). Risolve T16 e T21. | `partita.css`, `games/*/ui.js` (`result`), stili dei riepiloghi | Ogni elemento di testo dentro `.tel-fine` e nei riepiloghi di mano ha `fontSize ≥ 15px`; con due vincitori il titolo inizia con «Vincono». |
| P1-11 | **«Pronto» prima di ridare le carte** (T14). Serve una decisione: chi può ridare. | `games/*/rules.js` (flusso `avanti`), `ui.js`, `test/games/*.test.mjs` | Scopa a 3 persone: dopo la mano, il riepilogo resta finché tutti hanno toccato «Pronto» o il capotavola ha toccato «Dai le carte adesso». Prova di unità sulle regole. |
| P1-12 | **Tablet e computer** (§3.12). Risolve T20. | `partita.css` (`@media (min-width: 700px)`) | Viewport 820×1180 e 1366×768: testo di base ≥ 17 px; nessun `.btn` più largo di 380 px; carte della mano ≥ 96 px. |
| P1-13 | **Burraco**: pesca toccando tallone e pozzo, legenda della carta blu, punti dei giochi calati; TV con giochi più grandi. | `games/burraco/ui.js` + `style.css` (+ `rules.js` se la vista non ha i punti) | Il tocco su `.bu-tallone` manda la stessa mossa del pulsante «Pesca»; sulla TV l'altezza minima delle carte dei giochi calati è ≥ 10vh. |
| P1-14 | **TV durante la presa**: carte del tavolo e carta giocata sempre dentro il quadro. Risolve T12. | `games/scopa|rubamazzo/style.css` (TV) | TV 1920×1080, Scopa e Rubamazzo, per ogni fotogramma di presa: ogni `.carta` ha `top ≥ 0` e `bottom ≤ 1080`; nessuna carta interseca il nome di un posto. |
| P1-15 | **Testi senza denaro** (T22): «gettoni». Decisione con chi cura il tono. | `games/sette-e-mezzo/ui.js`, `games/mercante-in-rete/ui.js`, `games/catalog.js` | Ricerca nel codice dei testi dei giochi: nessun «monet», «puntat». |

### 5.3 P2

| # | Modifica | File | Criterio di accettazione |
|---|---|---|---|
| P2-1 | Aiuto della prima volta per gioco (con `04` §5) | `partita.js`, `games/*/ui.js` | Al primo ingresso in un gioco c'è un aiuto chiudibile; al secondo no (con `localStorage` vuoto torna). |
| P2-2 | «Turno in bozza» per Burraco e Scala 40 (cala, attacca e scarta, poi «Conferma il turno») | `packages/engine`, `games/burraco|scala-40/rules.js` | Da valutare: richiede il motore. |
| P2-3 | Vibrazione quando tocca a te (solo Android) | `partita.js` | `navigator.vibrate` chiamato una volta per cambio di turno verso di me (spia nella prova). DA VERIFICARE SU IPHONE (non supportato). |
| P2-4 | Tombola: «Segno io» | `games/tombola/ui.js`, `rules.js` | Con «Segno io» un numero uscito non si segna finché non lo tocco. |
| P2-5 | Telefono in orizzontale: tavolo a sinistra, mano e azioni a destra | `partita.css` | Viewport 839×412: nessuna carta della mano fuori schermo. |
| P2-6 | Mercante: figure disegnate (con l'identità visiva) | `games/mercante-in-rete` | Nessuna emoji nelle carte. |

## 6. Cosa NON cambiare

- **La vista per ruolo.** La TV riceve solo la vista pubblica; il telefono solo la propria. Nessuna proposta qui
  manda carte di qualcuno alla TV. La striscia «In tavola» del telefono in onda usa la vista del giocatore.
- **`st.legal` come unica fonte** di ciò che si può fare, comprese le carte spente.
- **`motion.js`.** FLIP a 420 ms, pause su presa e scopa, `prefers-reduced-motion`.
- **`keep()`.** La selezione multipla resiste agli aggiornamenti.
- **Il doppio tocco** per giocare una carta. Si aggiunge il pulsante, non lo si sostituisce.
- **Scopa e Rubamazzo.** I pulsanti di presa con le carte in miniatura, il tratteggio della presa unica, «Lasciala in
  tavola», «Ruba a Carla».
- **Scopone.** La disposizione a coppie negli angoli con i pallini.
- **Tressette.** Carte spente, segnali spiegati, ultima presa accanto a chi l'ha fatta, «Carte 1⅔».
- **Burraco.** Errori spiegati, «Togli la scelta (n)», mano a file per seme.
- **Scala 40.** «Apertura: n punti su 40» e le spiegazioni sullo scarto.
- **Sette e mezzo e Cucù.** I pulsanti grandi e le frasi «coperta: la vedi solo tu», «Hai 7».
- **La TV della Tombola** e lo scorrimento della pagina della Tombola sul telefono.
- **La riga «momento»** di Burraco, Scala 40, Sette e mezzo, Cucù e Mercante, che diventa il modello della riga
  «ultima mossa».
- **I colori e le carte disegnate**, i caratteri, l'icona della TV e lo stato «In onda» (`04` §3.15).
- **Niente trascinamento obbligatorio.** Sul telefono si tocca; il trascinamento, se mai, sarà un'alternativa.
