# Diario PL-B · «Partita»

Pacchetto PL-B della Fase 3 (00-direzione-creativa.md §9.3). Worktree `/home/user/wt-pl-b`, ramo `redesign/pl-b`,
nessun push. Ogni passo: commit, file, che cosa, verifiche con i numeri, che cosa non è verificato.

## Strumenti di verifica

- `npm test` (node:test): prove del gioco e del tavolo (di PL-C, invariate) più le nuove `test/hub/frasi.test.mjs` e
  `test/hub/partita.test.mjs` (il guscio in tutti gli 11 giochi, a metà partita e alla fine, giocati a caso).
- `tools/e2e/hub-partita.mjs` (nuovo): i criteri B-1…B-8 nel browser. I giocatori sono collegamenti WebSocket in node
  con la stessa chiave del telefono (`tavolata.chiave`): giocano mosse valide a caso con seme fisso fino alla
  situazione che serve (fine partita, Burraco con 6 giochi e 14 carte, Tressette con carte ferme, Scopa con 2 prese o
  con 6-10 carte in tavola), poi si fermano e Chromium apre il telefono o la TV di quel posto. Schermate in
  `tools/e2e/out/partita-*.png` (non committate). Uso: `npx vite build && node tools/e2e/hub-partita.mjs [B-1 …]
  [--giochi briscola,scopa]`.

## Passi

### B1 · guscio della partita

- **File**: `apps/hub/src/partita.js`, `apps/hub/src/partita.css`, `apps/hub/src/frasi.js` (nuovo), `apps/hub/src/cards.css`
  (stati delle carte), `games/tombola/ui.js` (la casella vuota della cartella diventa `.libera`, per non scontrarsi con
  il `.vuoto` comune), `test/hub/frasi.test.mjs`, `test/hub/partita.test.mjs`, `tools/e2e/hub-partita.mjs` (prima
  versione).
- **Che cosa**:
  - barra di 48 px: «⋯» (`data-act="menu-tavolo"`, `ICON.altro`, 44 × 44, `aria-label="Menu del tavolo"`) · nome del
    gioco con «Tavolo ABCDE» piccolo sotto · «TV» / «In onda»;
  - tavolo `flex: 1 1 0` con `min-height: 32%`, scorre dentro di sé; carte del tavolo `max(56px, min(19vw, 10.5vh))`;
  - cassetto (`.tel-mano.cassetto`, panno scuro): non si stringe sotto il suo contenuto; oltre il 62% dello schermo
    scorre dentro di sé, mai la pagina;
  - componenti in `partita.css` sui token: `.posto`, `.posto-nome` (ellissi), `.posto-dati`, `.posto.turno` (pillola
    oro con il puntino), `.posto.fuori`, `.squadra` (`.b`), `.momento` (una frase, `--fs-4`, pillola oro nel tuo turno,
    altezza fissa di due righe perché non salti), `.conti` (`td.vince`, `tr.totale`), `.barra-azioni` (altezza
    riservata, «Altro…» come `<details>` che si apre verso l'alto), `.cassetto`; `.mano` con lo spazio riservato per
    la carta alzata (`.3 × cw`);
  - stati delle carte in `cards.css`: `.scelta` (si alza di `.28 × cw`, anello oro), `.ferma` (`filter`), `.ultima`,
    `.suggerita`, `.presa`, `.bersaglio`, `.vuoto`;
  - `frasi.js`: `tocca(st, seat)` («Tocca a te», «Tocca ad Anna», «Tocca a Bruno», nome passato da `esc`), `aNome`,
    `nomeDi`, `coppia` («Noi» / «Loro»), `daLeCarte` («Le carte le dà Anna»), `conferma()`, `mosseDi`, `unTocco`,
    `perche` (`view.vincolo` o «Questa carta ora non si può giocare.»), `momento()`, `azioni()` (al massimo 2 pulsanti
    più «Altro…»).
- **Verifiche**: `npm test` 461 verdi, 0 rosse (421 + 40 nuove). Schermate a 360×640 di Briscola e Burraco guardate: barra,
  tavolo e cassetto al loro posto; il Burraco ha ancora il tavolo schiacciato e la mano che scorre (B3).
- **Non verificato**: telefono vero, iPhone (DA VERIFICARE SU IPHONE), `env(safe-area-inset-bottom)` su un telefono con
  la barra dei gesti.

### B2 · fine partita che scorre, con il piede fisso

- **File**: `apps/hub/src/partita.js`, `test/hub/partita.test.mjs`.
- **Che cosa**: il pannello di fine (`.tel-fine`) era già diviso in B1 in corpo che scorre (`.tel-fine-corpo`) e piede
  fisso (`.tel-fine-piede`): capotavola «Un’altra partita» (`ancora`) e «Cambia gioco o regole» (`salotto`), ospite
  «Regole» (`regole`) e «Lascia il tavolo» (`esci`). In più: **chi è al tavolo senza posto** (`st.me.seat === null`,
  `st.legal` vuoto: chi arriva a partita finita, C2 di PL-C) vede il tavolo come la TV, nessuna mano e nessuna carta
  da toccare; nel cassetto solo il momento «Guardi la partita: entri alla prossima.»; alla fine il piede dell’ospite e
  «Ti siedi alla prossima partita, quando il capotavola ridà le carte.».
- **Verifiche**: `npm test` verde (472, +11 prove «senza posto», una per gioco); `hub-partita.mjs B-1` 231 controlli
  verdi su 11 giochi × 3 schermi × capotavola/ospite (pulsanti del piede nello schermo, tabella raggiunta scorrendo il
  pannello e non la pagina, `scrollWidth === innerWidth`). **Correzione (scritta in B6)**: qui c'era anche «`.tv-fine` con
  `z-index` ≥ 30 in tutti i giochi», ma quel controllo sta sotto B-7 e in B2 non era stato eseguito: in B6 risulta
  rosso (`z-index` assente). Si sistema in B7.
- **Non verificato**: il caso «senza posto» nel browser con il server di PL-C (qui solo nelle prove in node).

### B3 · Burraco e Scala 40: la mano resta nello schermo

- **File**: `games/burraco/ui.js`, `games/burraco/style.css`, `games/scala-40/ui.js`, `games/scala-40/style.css`,
  `apps/hub/src/partita.css` (`.mano-scorre`, `.mano-strumenti`, `.btn-testo`, «Altro…» che scorre),
  `tools/e2e/hub-partita.mjs` (situazione B-2 più sicura: Anna non cala e raccoglie, gli altri calano; cinque semi).
- **Che cosa**:
  - ordine nel cassetto: momento · (pillole dell’ordine, «Togli la scelta») · **mano che scorre da sola**
    (`.mano-scorre`) · barra delle azioni ferma in fondo. La mano non esce più dallo schermo, qualunque sia il numero di
    scelte;
  - azioni **contestuali**: «Cala», «Scarta», «Attacca» compaiono solo quando la scelta forma una mossa in `st.legal`;
    nessun pulsante spento. Un solo gioco possibile: «Attacca» (il gioco è evidenziato sul tavolo); più giochi: un
    pulsante per gioco con le carte alle due estremità (40 px), oltre il secondo in «Altro…», che scorre (max 55vh);
  - «Togli la scelta (n)» solo con **2 o più** carte scelte, come pulsante di testo (anche in Scala 40, chiave `via`);
  - Burraco: «Pozzetto da prendere» e «Burraco da fare» passano dal cassetto ai posti (testa di ogni parte);
    carte della mano `max(56px, …)` con le file strette che lasciano almeno 28 px; la carta scelta usa `.scelta`;
  - Scala 40: carte di almeno 56 px sovrapposte di un quarto (in orizzontale) e del 62% (in verticale): 14 carte in due
    file a 360 px; il pannello dell’apertura (giochi preparati con «Togli») sta sotto le carte, dentro la zona che
    scorre; «Apri», «Prepara per l’apertura»/«Cala», «Attacca…», «Scarta» nella barra (al massimo 2 più «Altro…»).
- **Verifiche**: `npm test` 472 verdi. `hub-partita.mjs B-2`: Burraco in 4 con 7 giochi in tavola e 14+ carte in mano, a
  360×640 e 390×844: ogni carta con almeno 28 px visibili, nello schermo, nessuna barra orizzontale (7 controlli verdi).
  `B-6` su Burraco e Scala 40 a 360×640 e 412×915: al massimo 2 pulsanti più «Altro…», nessun pulsante spento (20
  verdi). Schermate guardate: `partita-burraco-mano-360.png`, `partita-scala-40-telefono.png`.
- **Non verificato**: Scala 40 con il pannello dell’apertura pieno (3-4 giochi preparati) nel browser; il foglio
  «Altro…» con 5 «Attacca a» nel browser (provato solo che scorre per CSS).

### B4 e B5 · un tocco gioca, le carte ferme si alzano e il momento dice perché

- **File**: `apps/hub/src/frasi.js` (`turnoCarta`, `cartaMano`, `toccoCarta`, `tuoTurno`, `fineMano`; `capotavola` con la
  regola del tavolo di PL-C), `games/briscola/ui.js`, `games/scopa/ui.js`, `games/scopone/ui.js`,
  `games/rubamazzo/ui.js`, `games/tressette/ui.js`, `test/hub/frasi.test.mjs`, `test/games/rubamazzo.test.mjs` (una
  riga, vedi sotto), `tools/e2e/hub-partita.mjs` (B-3: clic forzato sulla carta `aria-disabled`, la carta si alza e si
  riabbassa).
- **Che cosa** (§6.3), uguale nei 5 giochi di prese, tutto deciso da `st.legal`:
  - **un tocco**: una carta con una sola mossa valida si gioca al primo tocco; con «Due tocchi»
    (`tavolata.conferma === 'due'`) il primo la alza e il secondo la gioca; più mosse (prese diverse, rubare o
    prendere, segnali del Tressette) alzano la carta e mostrano le scelte, un secondo tocco non sceglie al posto tuo
    (Tressette: il secondo tocco gioca senza segnale, come prima);
  - **carte ferme**: `.ferma` e `aria-disabled="true"` **solo nel tuo turno** e solo per le carte senza mosse; fuori
    turno nessuna carta è spenta. Il tocco su una carta ferma la alza (`.scelta`), non manda niente, e il momento
    scrive `view.vincolo` o «Questa carta ora non si può giocare.»; un altro tocco la riabbassa;
  - **momento** (anticipo di B6 in questi 5 giochi): `.momento` con `aria-live` al posto di `.mano-avviso`; «Tocca a
    te: gioca una carta» (un tocco) o «… scegli una carta» (due tocchi), «Tocca ad Anna» fuori turno; le spiegazioni
    del turno vanno sotto, piccole («Tocca a te · Devi rispondere a spade»);
  - **fine della smazzata** (Scopa, Scopone, Tressette): «Dai le carte» solo per chi ha `avanti` in `st.legal`; gli
    altri leggono «Smazzata finita: guarda i punti. Le carte le dà Anna.» (richiesta 4 di PL-C). Il nome segue la
    regola del tavolo: il capotavola se è collegato, altrimenti il primo collegato con un posto, non computer.
- **Prova di PL-C cambiata**: `test/games/rubamazzo.test.mjs:258` si aspettava `{ sel: null }` dal tocco su una carta
  che non si può giocare. Con B5 (§6.3, «il tocco alza la carta») vale `{ sel: 'C3' }`, senza mossa nemmeno al secondo
  tocco (riga aggiunta). PL-C non ha toccato questo file nel suo ramo: nessun conflitto oggi.
- **Verifiche**: `npm test` 474 verdi (+2 in `frasi.test.mjs`: tocco, carta della mano; +1 controllo su chi dà le
  carte). `hub-partita.mjs B-3 B-4`: Briscola con un tocco (la carta va sul tavolo entro 1,5 s) e con due tocchi (il
  primo alza e non gioca), Scopa con una carta da più prese (il clic mostra le scelte e non gioca), Tressette con
  carte ferme (classi giuste su tutte le carte, il tocco non manda mosse per 1 s, il momento cambia, la carta si alza
  e si riabbassa): 13 controlli verdi. Schermata guardata: `partita-tressette-ferma.png`.
- **Non verificato**: `view.vincolo` vero (arriva con C8 di PL-C: oggi si vede sempre la riserva); il tocco unico su
  un telefono vero (DA VERIFICARE SU IPHONE).

### B6 · un solo momento in tutti gli 11 giochi, anche sulla TV

- **File**: `apps/hub/src/tv.js`, `apps/hub/src/tv.css` (momento della TV), `games/*/ui.js` (tutti e 11),
  `games/{burraco,scala-40,sette-e-mezzo,cucu,mercante-in-rete}/style.css`, `test/hub/partita.test.mjs` (+11 prove),
  `test/games/mercante-in-rete.test.mjs` (una riga, vedi sotto), `tools/e2e/hub-partita.mjs` (a caso non si sceglie
  «Chiudi la partita», che chiude per tutti).
- **Che cosa**:
  - **telefono**: in ogni gioco il cassetto ha un solo `.momento` (`aria-live="polite"`), e il telefono non ha altre
    zone `aria-live` né `role="status"`. Spariscono `.mano-avviso` e i momenti dentro il tavolo (`bu-momento`,
    `s4-momento`, `sm-momento`, `cu-momento`; `aria-live` tolto da `mr-centro` e `tb-ultimo`). Il turno degli altri si
    scrive con `tocca()` («Tocca ad Anna», «Tocca a Bruno»), le spiegazioni vanno sotto, piccole (`<small>`);
  - **niente «tocca a …» nei posti**: tolti i distintivi di Briscola, Scopa, Scopone, Rubamazzo, Tressette e Cucù («tocca
    a lui» diventa «sceglie»); il posto di turno resta evidenziato dalla sua classe, la frase è nel momento;
  - **TV**: `tv.js` scrive in basso al centro, fuori dal tavolo, il momento di `ui.moment(st)` (nuovo, facoltativo):
    «Tocca ad Anna · pesca», «Prende Bruno», «Scopa di Carla!», «Fine della smazzata · Le carte le dà Anna». È l'unica
    zona `aria-live` della TV. Mercante e Tombola non hanno `moment()`: il centro del loro tavolo è già il momento;
  - **ultima mossa**: in Burraco, Scala 40 e Cucù la frase «Anna ha scartato il 7♥» resta sul tavolo, senza
    `aria-live` (`bu-ultima`, `s4-ultima`, `cu-ultima`; a fine mano del Cucù chi perde la vita);
  - **d eufonica** anche fuori dal momento: «Ruba ad Anna», «Aggiudica ad Anna per 5», «in tavola ad Anna», «Il banco
    passa ad Anna»; Tombola: «È uscito l’8», «Ambo con l’11»;
  - **barra delle azioni** anche in Sette e mezzo («Carta», «Sto»; «Dai la prossima mano», «Chiudi la partita»), Cucù
    («Tengo», «Scambio con…», «Cambio con il mazzo», «Prossima mano»), Tombola («Estrai un numero») e Mercante (i
    comandi del mercante); il resto del cassetto scorre (`.mano-scorre`) e la barra resta in vista. Sette e mezzo: carte
    della mano più piccole (`max(56px, min(18vw, 76px, 11vh))`, la coperta `max(64px, min(26vw, 104px, 15vh))`).
    Mercante: tolta la regola che faceva scorrere la pagina intera (`.tel.gioco-mercante-in-rete { height: auto }`):
    ora vale il guscio, tavolo e cassetto scorrono dentro di sé.
- **Prova di PL-C cambiata**: `test/games/mercante-in-rete.test.mjs:514` confrontava `ui.hand` di chi non siede con
  `<p class="mano-avviso" role="status">…`; ora è il momento comune. (Il guscio non chiama `ui.hand` per chi non siede:
  la riga resta per il contratto del gioco.)
- **Verifiche**: `npm test` verde (+11 prove «un solo momento…»: per ogni gioco, ogni 3 mosse fino alla fine, sui posti
  0 e 1: un `.momento`, una sola `aria-live`, niente «a lui», «a lei», «a» davanti a vocale, niente «tocca a» nei
  posti; sulla TV al massimo una `aria-live`). `hub-partita.mjs B-5 B-6` 114 + 48 controlli verdi (Briscola per 10
  turni: un solo momento, fermo entro 4 px, sempre «Tocca a te»; un momento in ogni gioco a 360 e 412 px; barra con al
  massimo 2 pulsanti). Schermate guardate: Briscola TV (momento in basso al centro), Sette e mezzo, Cucù e Mercante sul
  telefono (barra delle azioni in vista).
- **Non verificato**: lettore di schermo vero (TalkBack, VoiceOver: DA VERIFICARE SU IPHONE) sull'annuncio del momento.
- **Visto e lasciato ai passi dopo**: testi del tavolo del telefono sotto i 13 px in Sette e mezzo, Cucù, Mercante,
  Scala 40 e Burraco (B9, B13); TV sotto i 24 px e `.tv-fine` senza `z-index` (B7); stato del banco «· 6» con il
  punto davanti (Sette e mezzo, B13).

### B7 · TV leggibile da 3 metri

- **File**: `apps/hub/src/tv.css`, `games/scopa/ui.js`, `games/scopa/style.css`, `games/scopone/ui.js`,
  `games/scopone/style.css`, `tools/e2e/hub-partita.mjs` (B-7).
- **Che cosa**:
  - **misure della TV in rem**: `html[data-schermo="tv"] { font-size: max(16px, 1.5625vw) }` (30 px a 1920, 16 px sotto
    i 1024); `.tv` torna a `1rem`, così i token `--fs-*` del passo 0 crescono con lo schermo;
  - **`.tv-fine` sopra a tutto**: `z-index: var(--z-avviso)` (30). In B2 era stato scritto per sbaglio come verificato;
  - **momento della TV** in basso al centro, in una pillola (`--superficie-bassa`), la spiegazione accanto più piccola;
  - **minimi**: punti e conteggi mai più piccoli dei nomi (carte prese della Briscola, punti di Scopa e Scopone anche
    nella fine, conti di Scala 40 e Burraco, gettoni del Mercante e del Sette e mezzo), etichette a 0,8 rem (24 px a
    1920) e senza trasparenza; nel Mercante le figure piccole perdono il nome (resta la carta);
  - **Scopa e Scopone con molte carte in tavola**: da 6 carte (`sc-molte`, `sn-molte`) la tavola della TV resta su
    **una fila** e le carte si sovrappongono del 45%: prima, in 4 con 10 carte, la seconda fila copriva il posto di
    Anna e il mazzo. Sul telefono non cambia niente.
- **Verifiche**: `npm test` verde. `hub-partita.mjs B-7` (1920×1080): 356 controlli verdi, 2 rossi, tutti e due di B8
  (indici delle carte). Controllati: testi del tavolo ≥ 24 px, punteggi ≥ nomi (mappa `PUNTI` per gioco), `.tv-fine`
  sopra il tavolo in tutti i giochi, Scopa con 6 e 8 carte in tavola **senza carte sopra i nomi o i punti** (partite
  vere del server, 10 semi provati per ogni numero). 9 o più carte: il server mescola a caso e non sempre ci si arriva in
  10 partite; quando ci si arriva il controllo gira (10 carte: raggiunte in un giro di prova, verde con la fila
  sovrapposta), quando no la prova lo scrive senza segnarlo rosso.
- **Non verificato**: una TV vera da 3 metri (solo Chromium a 1920×1080); i browser delle TV (Chromium 94-108) con
  `max()` in `font-size` (supportato da Chromium 79: dovrebbe andare, non provato).
- **Visto e lasciato ai passi dopo**: indici delle carte della TV sotto i 26 px nel Sette e mezzo (25 px su carte di
  147) e nel Tressette (pila delle prese, 10 px su carte di 59): B8.

### Unione con `redesign/base` (PL-C) e `view.vincolo`

- **Unione**: `git merge redesign/base` a albero pulito (richiesta del coordinatore), nessun conflitto: PL-C non aveva
  toccato i file cambiati da PL-B (anche `test/games/rubamazzo.test.mjs` e `mercante-in-rete.test.mjs` si uniscono da
  soli). `npm test` dopo l'unione: 513 prove, 512 verdi e 1 da fare (quella di PL-C).
- **File** (dopo l'unione): `games/tressette/ui.js`, `games/scala-40/ui.js`, `games/scala-40/style.css`,
  `games/burraco/ui.js`, `test/hub/partita.test.mjs` (+3 prove), `tools/e2e/hub-partita.mjs` (B-2 più sicura).
- **Che cosa** (richiesta 6 di PL-C): le frasi «perché è fermo» le scrivono le regole, l'interfaccia le mostra:
  - Tressette: «Tocca a te · Devi rispondere a spade.» viene da `view.vincolo`; tolto il calcolo del seme nell'`ui.js`.
    Resta l'informazione «Non hai coppe: gioca la carta che vuoi» (non dice che cosa è fermo);
  - Scala 40: in pesca la riga piccola sotto «Tocca a te: pesca una carta» è `view.vincolo` (tolte le tre frasi dello
    scarto); nel gioco, senza carte scelte, «Tocca a te · Prima devi aprire con 40 punti.» o «… Devi usare subito la
    carta presa dal pozzo: calala o attaccala.» (tolto il calcolo di `must` con i giochi preparati); la carta da usare
    subito ha un bordo (`.s4-presa`, da `view.must`), perché la frase non dice più quale carta è. Una carta scelta che
    non ha mosse: `perche()` (il vincolo, o «Questa carta ora non si può giocare.»);
  - Burraco: senza carte scelte «Tocca a te: cala, attacca o scarta» con il vincolo sotto, piccolo; una carta scelta
    che non si scarta: `perche()`; un gioco giusto che non si può calare: il vincolo (o «Queste carte ora non si possono
    calare.»). Tolte le frasi calcolate nell'`ui.js` (carta appena raccolta, matta, burraco, «tienine almeno due»).
  - Restano dell'interfaccia le frasi sulla scelta del momento: «Un gioco ha almeno tre carte.», «Queste carte non
    formano un gioco valido.», «Per calare servono almeno tre carte.».
- **Limite** (scritto anche nelle richieste): `view.vincolo` è **una** frase per turno. Nel Burraco, se nello stesso
  turno sono fermi sia la carta raccolta dagli scarti sia una calata per le regole di chiusura, il tocco sulla carta
  raccolta mostra la frase della chiusura (prima nell'ordine di PL-C). Caso raro; prima l'`ui.js` lo distingueva da sé.
- **Verifiche**: `npm test` 516 prove, 515 verdi, 1 da fare (+3: in Tressette, Scala 40 e Burraco, partite a caso fino
  alla fine; ogni volta che un posto ha `view.vincolo`, ha mosse e la frase è nel momento: 42, 674 e 36 volte; nel
  Tressette il tocco su una carta ferma la alza e il momento ripete il vincolo). Browser: `hub-partita.mjs B-3` verde
  (carta ferma del Tressette); `B-2` rossa una volta dopo l'unione (la mano del Burraco finita prima che la situazione
  arrivasse: mescolata a caso), poi verde due volte; ora gli altri giocatori con 4 carte o meno non calano.
- **Non verificato**: le frasi di Scala 40 e Burraco nel browser (solo nelle prove in node).

### Barra senza pulsante TV, posto per la striscia del contesto (cambio di direzione dell'utente, 04/12)

- **Richiesta** (dal coordinatore): «Come giocate» si sceglie prima della partita, quindi in partita il pulsante TV non
  serve. La barra tiene solo «⋯» e il nome del gioco con il codice del tavolo sotto. Se una TV collegata si scollega,
  il telefono mostrerà una striscia sottile nel posto del momento («La TV si è scollegata» · «Ricollega»): **non si
  costruisce ora**, il dato (`table.tv`, quante TV sono collegate) lo aggiunge il server nel prossimo passo; si lascia
  solo il posto nel guscio.
- **File**: `apps/hub/src/partita.js`, `apps/hub/src/partita.css`, `test/hub/partita.test.mjs`,
  `tools/e2e/hub-trasmissione.mjs` (di PL-A: cambiato su indicazione del coordinatore, vedi sotto).
- **Che cosa**:
  - tolto `.tel-tv` (`data-act="cast"` / `ferma-tv`) dalla barra e la sua regola in `partita.css`. Resta la classe
    `.con-tv` sul guscio quando il telefono trasmette (`onAir`, dato di `cast.js`, non inventato), che serve al P2
    «tavolo ridotto quando la TV è in onda»;
  - `phoneGameHTML(r, st, ui, sel, { bars, striscia })`: `striscia` (HTML, vuota di base) va **dentro il cassetto,
    sopra il momento**; `.tel-striscia` in `partita.css` (pillola sottile su `--superficie-bassa`, testo `--fs-1`, un
    `.btn-testo` a destra). Nessuno la passa oggi; non legge `table.tv`, che non esiste ancora.
- **Prove**: `partita.test.mjs` (11 prove del guscio): la barra finisce con il nome e «Tavolo ABCDE», nessun
  `tel-tv` né `cast`/`ferma-tv`; +1 prova: senza `striscia` niente `.tel-striscia`; con `striscia` sta nel cassetto,
  sopra il momento, e resta una sola zona `aria-live`. `npm test` 517 prove, 516 verdi, 1 da fare.
- **`hub-trasmissione.mjs`** (PL-A): aspettava `.tel-tv.acceso` in partita e poi «Ferma» con lo stesso pulsante. Ora
  aspetta `.tel.con-tv` e controlla che la barra non abbia il pulsante TV; tolto il passo «Ferma» in partita (non c'è
  più un comando per fermare la trasmissione dalla partita: se serve, nel menu «⋯», che è di PL-A). La riga del
  messaggio (73) è rimasta com'è per non toccare la riga vicina cambiata da PL-A (74): da aggiornare all'unione.
  Verde nel browser.
- **`hub-tavolo.mjs`** (PL-A): sul ramo di PL-B è **rosso da B4**: gioca con il doppio tocco fisso (clic sulla carta,
  poi clic su `.carta.scelta`), e con «Un tocco» la carta parte al primo clic. La versione di PL-A (`39ed49a`, A10) gioca
  già «un tocco o due»: si sistema all'unione, non l'ho toccato. Da verificare dopo l'unione.

### B8 · carte: rapporto dal token, indici leggibili, tavolo del telefono mai sotto 56 px, stati comuni

- **File**: `apps/hub/src/cards.css`, `apps/hub/src/partita.css` (`.bt-mazzo`), `games/{burraco,scala-40,cucu,
  mercante-in-rete,rubamazzo,sette-e-mezzo,tressette,scopa,scopone}/style.css`, `games/{scopa,scopone,rubamazzo}/ui.js`,
  `tools/e2e/hub-partita.mjs` (B-8 e un controllo nuovo sulla mano).
- **Che cosa**:
  - **rapporto**: `.carta`, `.carta.m-napoletano` e il dorso napoletano leggono `--carta-rapporto` (1,6; 1,7 sulle
    napoletane, da `tokens.css`); i posti che tengono il posto di una carta (`.bt-mazzo`, `.cu-carta-vuota`,
    `.rm-vuoto`, `.sm-carte`, anche `.s4-vuoto`) moltiplicano per il token, che con il mazzo napoletano passa a 1,7 su
    di loro (una regola in `cards.css`, al posto delle quattro altezze scritte a mano);
  - **indice**: `max(var(--indice-min), .22 × cw)` (`.24` sulle `.mini-faccia`, `.27` per l'angolo del mazzo
    moderno), con `--indice-min` 12 px e 26 px sotto `html[data-schermo="tv"]` (definito in `cards.css`, non in
    `tokens.css`, che non è di PL-B);
  - **tavolo del telefono**: carte di almeno 56 px (`max(56px, …)`) in Burraco (tallone, pozzetti, scarti), Scala 40
    (tallone e pozzo), Cucù (posti e taglio), Rubamazzo (tavola, mosse, cima dei mazzetti), Sette e mezzo (banco e
    posti: carte sovrapposte del 70%, resta una striscia di 17 px con l'indice; colonne da 120 px, 2 a 360 e 3 a 412),
    Tressette (centro). **Facce piccole di 40 px** dove §8 le ammette, cioè dove conta quale carta è: giochi calati di
    Burraco e Scala 40, ultima presa del Tressette (`.ts-pila`), premi del Mercante, `.mini-faccia` (Scala 40 a fine
    mano, scelte del Rubamazzo da 38 a 40 px). In più la **carta pescata** del Tressette (`.ts-pescata`) a 40 px: è
    un'informazione come l'ultima presa, e a 56 px spingeva la presa fuori dal tavolo (scelta da segnalare);
  - **TV**: l'ultima presa del Tressette a 10vh (era 5,5vh, indice 10 px); il Sette e mezzo passa da 25 a 32 px di
    indice con la formula nuova;
  - **stati comuni**: Scopa, Scopone e Rubamazzo aggiungono `.presa`, `.ultima` e `.bersaglio` (carte che la carta
    scelta prenderebbe) alle loro classi (`sc-presa`… restano: le prove di PL-C le cercano) e tolgono i loro contorni:
    il disegno viene da `cards.css`, uguale in tutti i giochi;
  - **Burraco**, trovato guardando le schermate: con 8 carte in 4 gruppi la prima fila della mano era larga 346 px a
    360 e il cassetto la tagliava ai due lati (errore di B3). Lo stacco tra i gruppi nelle file sovrapposte ora è più
    piccolo: 311 px.
- **Verifiche**: `npm test` 517 prove, 516 verdi, 1 da fare. `hub-partita.mjs B-8 B-2`: **178 controlli verdi, 0
  rossi** (11 giochi a 360×640 e 412×915 e TV 1920×1080: carte del tavolo ≥ 56 px, facce piccole ≥ 40 px, indici ≥ 12
  px sul telefono e ≥ 26 px sulla TV; nuovo: nessuna carta della mano fuori dai lati dello schermo). Prima di B8: 20
  rossi. Schermate guardate: Burraco, Tressette, Sette e mezzo sul telefono; Tressette e Sette e mezzo sulla TV.
- **Non verificato**: mazzo moderno e francese per i giochi italiani nel browser (le prove usano il napoletano); il
  dorso sulla TV a 1920 per lo sfarfallio delle righe sotto i 3 px (§8): non guardato da vicino.
- **Visto e lasciato a B9**: il tavolo del telefono del Tressette è stretto (la presa e il posto di Anna si vedono solo
  scorrendo); sulla TV del Sette e mezzo i nomi di Bruno e Carla sono tagliati in alto dal riquadro del posto.

### Seconda unione con `redesign/base` (storie e percorso, `table.tv`)

- `git merge redesign/base` (0c21843): arrivano `08-storie-e-percorso.md` e `table.tv` dal server, senza conflitti.
  `npm test` 519 prove, 518 verdi, 1 da fare.

### B9 · contrasti, testi del telefono ≥ 13 px, nessun testo sovrapposto (05 P0-7, P0-8)

- **File**: `apps/hub/src/partita.css`, `games/{burraco,scopa,scopone,rubamazzo,tressette,sette-e-mezzo,cucu,
  mercante-in-rete,scala-40}/style.css`, `games/sette-e-mezzo/ui.js`, `tools/e2e/hub-partita.mjs` (passo `B9`).
- **Che cosa**:
  - **testi del telefono**: il tavolo di ogni gioco parte da `1rem` (era .78-.8rem) e le scritte piccole (etichette,
    conti, nomi dei premi, «coperta», squadre) usano `max(var(--fs-1), …)`: nessun testo sotto 13 px;
  - **contrasti senza opacità**: chi è fuori (Sette e mezzo, Cucù), i conti secondari (Burraco, Scala 40, Mercante) e i
    giochi vuoti usano `--testo-2` al posto di `opacity`; squadre e coppie (Scopa, Scopone, Tressette, Briscola) usano
    `--coppia-a/b`; i nomi di chi ha il turno (Cucù, Scala 40, Sette e mezzo) stanno in una pillola oro con l'inchiostro;
    i numeri segnati della Tombola sono inchiostro su `--attenzione`; i tipi dei burraco sono crema (l'oro sul fondo oro
    non si leggeva); i nomi delle figure del Mercante su una fascia crema (nascosti sulle facce piccole);
  - **sovrapposizioni**: il Tressette non taglia più il tavolo (`overflow: hidden` tolto, scorre); il Sette e mezzo
    centra il contenuto del posto in modo «sicuro» (margini `auto` sul primo e sull'ultimo figlio) e sulla TV i nomi non
    sono più tagliati; nomi lunghi con i puntini (Briscola, Tressette);
  - **Sette e mezzo**: le carte di chi ha sballato sono `.ferma` (lo stato comune di B5) e la riga di stato non comincia
    più con «·» quando manca un pezzo.
  - **Prova**: il passo `B9` di `hub-partita.mjs` misura su telefono a 360×640 e 412×915, a metà partita e alla fine:
    contrasto dei testi (`problemi` di `lib/misure.mjs`, tranne le emoji del Mercante che hanno i loro colori), testi ≥
    13 px e testi sovrapposti nella parte visibile (ritagliati dai contenitori che scorrono; non conta chi è coperto da
    un pulsante fisso sopra). Il filtro della riga di comando accetta anche `B9` (prima solo `B-n`).
- **Verifiche**: `npm test` 519 prove, 518 verdi, 1 da fare. `hub-partita.mjs B9`: prima 54 rossi, ora 0. Tutta
  `hub-partita.mjs` dopo `npx vite build`: **752 controlli verdi, 0 rossi** (2 min 18 s). Schermate guardate sul
  telefono: Scopa, Cucù, Mercante.
- **Visto e non sistemato** (la veste cambierà, messaggio del coordinatore del 04/12: niente ritocchi di spazi, colori
  e stili dei testi): sul telefono a 360 le cifre dei premi del Mercante («8 monete», «5 monete») escono dai riquadri e
  si toccano; il controllo non le vede perché si toccano senza sovrapporsi.
- **Non verificato**: contrasti sulla TV (il passo misura solo il telefono), schermi reali.

### B10 · Sette e mezzo: «Chiudi la partita» con conferma; «gettoni» in tutti gli `ui.js`

- **File**: `games/sette-e-mezzo/ui.js`, `games/mercante-in-rete/ui.js`, `test/hub/partita.test.mjs`,
  `tools/e2e/hub-partita.mjs` (B-10), righe di `test/games/{sette-e-mezzo,mercante-in-rete}.test.mjs` (vedi richieste).
- **Che cosa**:
  - **conferma**: «Chiudi la partita» (`data-act="chiudi"`, invariato) al primo tocco non manda nulla: `act` rende
    `{ sel: 'chiudi' }` e il cassetto mostra il momento «Chiudi la partita per tutti?» con due pulsanti, «Chiudi»
    (`data-act="chiudi"`, con la conferma aperta manda la mossa) e «Continua» (`data-act="chiudi-no"`). `keep` tiene
    aperta la conferma se arriva uno stato nuovo, finché chiudere si può;
  - **gettoni**: nel Sette e mezzo e nel Mercante in rete «moneta/monete» diventano «gettone/gettoni»; la nota è
    «Gettoni di gioco, senza valore.»; nel Sette e mezzo con la posta libera (interna) niente «punta», «puntata»,
    «hai puntato»: «Quanti gettoni metti?», «5 in gioco», «sceglie i gettoni». Le classi (`.sm-monete`, `.mr-monete`,
    `.sm-puntata`…) e i `data-act` (`punta:5`) restano: non sono testo e il coordinatore chiede classi stabili. Testi
    toccati scritti corti (messaggio del coordinatore del 04/12: momento in al massimo 5 parole).
- **Verifiche**: `npm test` 531 prove, 530 verdi, 1 da fare (nuove: 11 prove B-11, una per gioco, sul testo visibile e
  sugli `aria-label` di telefoni, TV e fine; una prova B-10 sul Sette e mezzo). `grep -riE "monet|puntat|soldi|scommess|
  vincit" games/*/ui.js`: restano solo nomi di classe e la fase interna `puntate`, nessun testo visibile (B-11).
  `hub-partita.mjs B-10`: **6 verdi, 0 rossi** (riepilogo raggiunto, conferma aperta senza mosse, «Continua», «Chiudi»
  chiude per tutti, nessun errore). `hub-partita.mjs B9 B-1 B-7 --giochi mercante-in-rete,sette-e-mezzo`: 102 verdi, 0
  rossi. Schermata guardata: `partita-sette-e-mezzo-chiudi.png`.
- **Non fatto**: «Montepremi» (Mercante) e «paga doppio» (Sette e mezzo) restano: B-11 non li elenca e le prove dei
  giochi cercano «Montepremi»; le prove nuove di PL-C sui messaggi d'errore li considerano parole di denaro (vedi
  richieste).

### B2 · 1. S20 barra senza TV

Già fatta prima di B8 (6508eba, sezione «Barra senza pulsante TV» sopra): «⋯» e il nome del gioco con il codice
sotto, nessun pulsante TV in partita né a fine partita.

### B2 · 2. S21 «La TV si è scollegata · Ricollega»

- **File**: `apps/hub/src/partita.js`, `test/hub/partita.test.mjs`, `tools/e2e/hub-partita.mjs` (passo `S21`).
- **Che cosa**: `strisciaTV(r, st)` in `partita.js` e `phoneGameHTML` la usa quando chi chiama non passa una striscia
  (`main.js` non cambia). La striscia `<p class="tel-striscia">La TV si è scollegata<button … data-act="cast">Ricollega
  </button></p>` sta nel cassetto sopra il momento (e in cima al pannello della fine) solo se: `table.tv` è un numero,
  vale 0, questo telefono ha già visto `table.tv > 0` per quel tavolo, `me.capo`, e `sessionStorage
  tavolata.modo.<CODICE>` è `'tv'`. Con `table.tv > 0` sparisce. «Ho visto la TV» resta solo in memoria: dopo un
  ricaricamento del telefono con la TV spenta la striscia non c'è finché la TV non torna (nessun dato inventato).
  `modoTavolo(code)` legge il modo (null se non si legge). `data-act="cast"` lo gestisce già `main.js` (`castTo`).
- **Verifiche**: `npm test` 532 prove, 531 verdi, 1 da fare (nuova: S21 in `partita.test.mjs`: niente striscia senza
  TV vista, con la TV, per gli ospiti, in modo telefoni o senza modo, senza `table.tv`; sì dopo 1 → 0, anche a fine
  partita; un solo `cast`). `hub-partita.mjs S21` dopo `npx vite build`: **9 verdi, 0 rossi** (TV vera del tavolo
  aperta e chiusa: la striscia compare al capotavola sopra il momento, l'ospite non la vede, nessun `cast` fuori dalla
  striscia, sparisce quando la TV torna). `hub-trasmissione.mjs`: verde. Schermata: `partita-tv-scollegata.png`.
- **Non verificato**: Chromecast vero (la TV della prova è una pagina `#/tv/` chiusa); «⋯ › Ricollega la TV» è del menu
  (PL-A, A2).

### B2 · 3. Movimento M1-M5, M9, M10 (08 §7)

- **File**: `apps/hub/src/motion.js`, `apps/hub/src/cards.css`, `apps/hub/src/partita.css`, `apps/hub/src/tv.css`,
  `apps/hub/src/frasi.js` (`evento()`), `games/{scopa,scopone,sette-e-mezzo,cucu,burraco}/ui.js` (etichette M9),
  `test/hub/movimento.test.mjs` (nuovo), `tools/e2e/hub-partita.mjs` (passo `M`, `apri(…, { movimento })`).
- **Che cosa** (`main.js` invariato: chiama ancora `snapshot` → `morph` → `play`):
  - **tempi dai token**: `durata('--dur-n')` legge il token dal CSS (ms o s: la build scrive `.32s`); token a 0 vuol dire
    niente movimento. Sulla TV `tv.css` porta i token a ×1,25 (150, 250, 400, 600 ms) e con meno movimento li rimette
    a 0 (la regola `html[data-schermo="tv"]` è più forte di `:root` di `tokens.css`). Curva unica
    `cubic-bezier(.2,.8,.2,1)`, `ease-in` per uscire. Al massimo 12 elementi animati per aggiornamento;
  - **M1**: la carta giocata scivola (FLIP) in `--dur-3`; le carte che restano nella mano chiudono il vuoto in
    `--dur-2`; una sola carta nuova sul tavolo (la carta dell'altro) parte dal posto che aveva il turno (`.turno`);
  - **M2**: le carte sparite dal tavolo diventano fantasmi fissi che scivolano verso il posto `.prende` (già nei
    fotogrammi di Briscola, Scopa, Scopone, Rubamazzo e Tressette) e svaniscono in `--dur-4`. La pausa che mostra la
    presa resta quella dei fotogrammi dei giochi (1,5-2,2 s, sempre ≥ 400 ms): è un tempo del gioco, non un token, quindi
    resta uguale con meno movimento;
  - **M3**: le carte nuove entrano dalla direzione del mazzo (`.bt-mazzo`, `.sc-mazzo`, `.rm-mazzo`, `.s4-mazzo`), a
    ondate di 40 ms, in `--dur-3`, prima quelle della mano;
  - **M4**: il momento cambia testo con una dissolvenza (`--dur-2`); quando diventa «tocca a te» un solo impulso
    1 → 1,02 → 1. **`batte` tolta** da `partita.css`: il puntino del turno è fermo;
  - **M5**: la carta scelta si alza del 10% della sua altezza in `--dur-1`; la carta ferma toccata si alza di 4 px e
    torna in `--dur-2` (`alza-poco`). `.carta` anima solo `transform` (prima anche `filter` e `box-shadow`);
  - **M9**: `evento(testo, chiave)` in `frasi.js` mette un'etichetta `.evento` (aria-hidden: il momento dice già che
    cosa è successo) che entra in 150 ms, resta 600 ms ed esce in 200 ms, più grande sulla TV, poi `visibility: hidden`.
    Oggi: «Scopa!» e «Settebello» (Scopa, Scopone, fotogramma della presa), «Sette e mezzo!» / «Sette e mezzo reale!»,
    «Cucù!», «Burraco!». La chiave rende l'etichetta unica: si anima una volta; su una schermata nuova (pagina aperta o
    ricaricata) `play(…, { deal: true })` chiude subito quelle già successe. Con meno movimento compare e sparisce
    senza muoversi (`evento-fermo`; in `tv.css` la regola che spegne le animazioni esclude `.evento`);
  - **M10**: il pannello della fine (telefono e TV) sale dal basso in `--dur-3`; la riga `.fine-punti li.vince` si
    accende dopo 200 ms (la classe `vince` la mettono i risultati nel passo S28).
- **Verifiche**: `npm test` 541 prove, 540 verdi, 1 da fare (nuove in `movimento.test.mjs`: lettura dei token, nessuna
  misura della pagina con meno movimento, token a 0 anche sulla TV, nessun `infinite` né `batte`, keyframes e
  transizioni solo su transform e opacity nei CSS di PL-B, presa in vista ≥ 400 ms nei 5 giochi di prese). Una volta,
  con la macchina carica (carico 5,7 su 4 CPU), è stata rossa «scala 40 … legal veloce» (231 ms): rilanciata da sola,
  verde due volte; la soglia non si tocca. `hub-partita.mjs M` dopo `npx vite build`: **13 verdi, 0 rossi** (`--dur-3`
  320 ms sul telefono, 400 sulla TV, 0 con meno movimento su tutti e due; giocando una carta di Briscola con il
  movimento 17 animazioni da 200, 320 e 480 ms, solo transform e opacity, nessuna oltre 1 s, nessuna infinita, presa
  in vista 1,5 s; con meno movimento nessuna animazione e presa in vista 1,5 s). Tutta `hub-partita.mjs`: 778 verdi e 4
  rossi (B9: l'etichetta M9 finita restava un testo a opacità 0 e il contrasto risultava 1:1; ora finisce con
  `visibility: hidden`); dopo la correzione `B9 M --giochi sette-e-mezzo,burraco,scopa,cucu`: 185 verdi, 0 rossi.
- **Non verificato**: l'aspetto delle etichette M9 e dei fantasmi della presa con il movimento acceso non è stato
  guardato in una schermata (le prove nel browser fotografano con meno movimento); fluidità su telefoni economici e
  TV vere (L2); al massimo 12 elementi è garantito per aggiornamento, non tra due aggiornamenti vicini.

### Terza unione con `redesign/base` (pelle «Sul tavolo», G9)

- `git merge redesign/base` (9f37e27): arrivano `09-pelle-sul-tavolo.md` e G9 in `docs/DECISIONI.md`, solo documenti,
  senza conflitti. `npm test` 541 prove, 540 verdi, 1 da fare.

### B2 · 4. S28 il risultato giusto sullo schermo giusto, R12 contatori solo quando valgono

- **File**: `apps/hub/src/partita.js` (`rigaRisultato`, fine corta), `apps/hub/src/partita.css` (`.tel.fine-corta`),
  `apps/hub/src/frasi.js` (`rigaFine`, `conti`), `games/*/ui.js` (righe della fine con `vince` e `mio`; contatori di
  Briscola, Scopa, Scopone, Tressette, Rubamazzo, Scala 40, Burraco), `test/hub/partita.test.mjs`,
  `tools/e2e/hub-partita.mjs` (passo `S28`), una riga di `test/games/mercante-in-rete.test.mjs` (vedi richieste).
- **Che cosa**:
  - **S28**: in modo TV (`sessionStorage tavolata.modo.<CODICE>` = `'tv'`) e con la TV collegata (`table.tv > 0`) la
    fine sul telefono di chi siede è `<section class="tel-fine corta">` con il solo titolo in una riga e il piede con
    le due azioni; il tavolo sopra resta grande. La riga viene da `ui.result`: il titolo («Hai perso») e, se le righe
    sono due con punti numerici e una è `li.mio`, i punti «59 a 61» (righe vere: «Avete perso 150 a 250», «Hai vinto 24
    a 11», «Hai più gettoni di tutti», «Tombola di Bruno»). La TV mostra sempre la classifica completa. Se la TV si
    scollega, o in modo telefoni o computer, il telefono mostra tutto come prima;
  - **M10 completato**: ogni `ui.result` mette `class="vince"` sulla riga di chi vince (non nelle patte; nella Tombola
    sulla riga della tombola) e `class="mio"` sulla tua (`rigaFine()` di `frasi.js`);
  - **R12**: «0 carte prese», «0 scope», «0 punti», «nessuna presa», `<b>0</b>` non ci sono più: Briscola (prese),
    Scopa (prese e scope in una riga con `conti()`, punti), Scopone (punti e scope della coppia), Tressette (punti e
    prese della parte), Rubamazzo (mazzetto vuoto senza scritta), Scala 40 (punti), Burraco (punti, anche negativi:
    si nascondono solo a 0). I punti compaiono in un solo posto per gioco (il posto o la coppia o il punteggio).
- **Verifiche**: `npm test` 554 prove, 553 verdi, 1 da fare (nuove: S28 per gli 11 giochi con riga di chi vince e
  `mio`, `rigaRisultato`, R12 all'inizio in 7 giochi e a metà Scopa). `hub-partita.mjs S28`: **6 verdi, 0 rossi**
  (telefono «Hai perso 59 a 61» e due azioni, TV con la classifica, TV chiusa → il telefono mostra tutto). Tutta
  `hub-partita.mjs` dopo `npx vite build`: **788 verdi, 0 rossi**. Schermata guardata: `partita-fine-modo-tv.png`.
- **Non verificato**: S28 con una TV vera (Chromecast) e su iPhone (DA VERIFICARE SU IPHONE).

### Quarta unione con `redesign/base` (P1 della pelle, c6870d1)

- `git merge c6870d1` (ee1c23d): arrivano Lilita One, i token del panno, i componenti (`.bt`, `.tondo`, `.chip`,
  `.conta`, `.nastro`) e le icone di PL-A. Un conflitto solo in `test/hub/movimento.test.mjs`: la prova del movimento
  ridotto ora legge il blocco dei token e pretende `--dur-1..4: 0ms;` senza pretendere che siano i soli token.

### P3 · 1. Guscio della partita, TV e cinque giochi nella pelle «Sul tavolo» (09 §2-§4)

- **File**: `apps/hub/src/frasi.js` (`conta`, `pedina`, `dettagli`; `momento` con il nastro d'oro a «Tocca a te»;
  «Dà le carte X»), `apps/hub/src/icone-partita.js` (nuovo: gettone, vita, punti, mazzo, giro, oltre a quelle di
  `icons.js`), `apps/hub/src/partita.js` (barra con il menu tondo, il nome del gioco e i tuoi conti a pillole, niente
  codice scritto; fine con icone: «Ancora», «Cambia gioco» / «Regole», «Esci»; «Decide X» con la corona),
  `apps/hub/src/partita.css` (guscio, pedine `.chi`, pillole piccole, fine sul panno con il titolo a nastro, pulsanti
  con lo spessore, solo transform nelle transizioni), `apps/hub/src/tv.js` e `tv.css` (barra con il logo, momento a
  pillola, fine sul panno, dettagli aperti), `games/{briscola,scopa,scopone,rubamazzo,tressette}/ui.js` e i loro
  `style.css` riscritti sui token nuovi, `tools/e2e/hub-partita.mjs` (passi P e V), prove in `test/hub/` e due prove di
  PL-C (vedi richieste).
- **Che cosa**: hook nuovo e facoltativo `ui.conti(st)`: i tuoi conti (pillole icona + numero, solo se più di 0) nella
  barra. Sul telefono il tuo posto non è disegnato al tavolo (tuoi conti nella barra, tue carte nella mano; nel
  Rubamazzo resta il tuo mazzetto, senza nome); gli altri sono pedina + nome + dorsi + pillole piccole. Le frasi di
  spiegazione sono tolte (stanno nel foglio «?»): «Tocca di nuovo», «Non prende niente», «Scegli la presa», «Prende
  X», «Scopa di X!». Le tabelle di fine smazzata vanno in `<details class="dettagli">` chiusi sul telefono, aperti e
  senza sommario sulla TV. Il vincolo del Tressette (`view.vincolo`) resta sotto «Tocca a te». A fine partita il
  tavolo del telefono non c'è (le prove nel browser aspettano `.tel-barra`).
- **Correzioni lungo la strada**: `@keyframes sale` di PL-A aveva lo stesso nome del mio: il mio ora è `sale-fine`;
  `base.css` azzera le animazioni con il movimento ridotto e l'evento (M9) spariva subito: `.evento` tiene 950 ms;
  `td.sc-vince` con il fondo tinto era 4,26:1: ora testo `--attenzione-testo` e filo d'oro.
- **Verifiche**: `npm test` 581 prove, 580 verdi, 1 da fare; `npx vite build` ok. Nel browser solo Briscola finora
  (`hub-partita.mjs V --giochi briscola`, 26 verdi; schermate guardate: telefono e TV in feste). Le altre prove nel
  browser si rifanno alla fine di P3.
- **Non verificato**: gli altri sei giochi sono ancora nell'aspetto di prima (passo 2); nessuna schermata degli altri
  quattro giochi convertiti.

### Quinta unione con `redesign/base` (afab9aa, A2-6 di PL-A) e S27 «Cambia gioco» dalla fine

- `git merge redesign/base` (2e9aaf6): prove nel browser di PL-A sui percorsi di 08 §8 e `hub-tocchi.mjs` nuova. Un
  conflitto in `tools/e2e/hub-trasmissione.mjs` (file di PL-A): tenuta la sua versione. `npm test` 581 prove, 580
  verdi, 1 da fare.
- **S27** (richiesta di PL-A approvata dal coordinatore): nella fine partita «Cambia gioco» manda
  `data-act="cambia-gioco"` (il foglio dei giochi si apre subito) invece di `salotto`. `hub-tocchi.mjs`: «P2 con la
  TV, secondo gioco: 3» (08 §8: 3), tutti i percorsi verdi.

### P3 · 2. Gli altri sei giochi nella pelle, parole contate, correzioni chieste dal coordinatore

- **File**: `games/{sette-e-mezzo,cucu,mercante-in-rete,scala-40,burraco,tombola}/ui.js` e i loro `style.css` (la Tombola
  in `partita.css`) riscritti sui token nuovi: pedine, pillole icona + numero, `ui.conti` nella barra, il tuo posto non
  disegnato al tavolo, frasi corte, tabelle nei dettagli. `apps/hub/src/tv.css` (pillole piccole a misura piena sulla
  TV). Ritocchi a Scopa (TV: in alto e in basso pedina, dorsi e conti su una riga, così 9-10 carte in tavola non toccano
  le scritte, B-7), Scopone (la coppia negli angoli solo quando ha qualcosa da contare; il pallino dei posti ha
  l'etichetta «Coppia gialla/blu»), Tressette (accuse in cifre sul telefono: «3×1», «1·2·3»; il nome sulla TV e
  nell'etichetta). `tools/e2e/hub-partita.mjs`: il conto delle parole salta il contenuto dei `<details>` chiusi (in
  Chromium ha ancora `getClientRects`) e le iniziali sulle pedine (sono nomi).
- **Parole decise dal coordinatore**: «montepremi» → «In tavola» (il mucchio di gettoni del Mercante); «paga doppio» →
  «il reale dà il doppio». Nei file di PL-B non restano «monete», «puntata», «montepremi», «paga»: classi rinominate
  (`.sm-gettoni`, `.sm-miei-gettoni`, `.sm-posta`, `.sm-scegli-gettoni`, `.mr-gettoni`); resta solo la fase `puntate`
  delle regole di PL-C.
- **Mercante**: il mercato è «Compra» e, per ogni carta, figura, pedina di chi vende e il prezzo con l'icona del gettone,
  che è il pulsante (frase intera nell'`aria-label`); «Estrai» con l'etichetta «Estrai la prima carta / la prossima»;
  il centro dice «Asta finita» (i premi fissati e chi estrae sono sotto, nascosti sul telefono); tolto il segno
  «Mercante» sopra la mano (lo dicono il nastro e il pulsante). Sette e mezzo: punti brevi «7½» nelle pillole e ai posti
  (le frasi restano «7 e mezzo»), stato in una parola («reale», «sta», «sballato»), esito ai posti con l'icona e il
  segno, «Coperta» solo mentre si gioca, «Chiudi» con l'etichetta «Chiudi la partita». Scala 40: l'apertura in
  preparazione con l'icona dei punti e × per togliere. Burraco e Scala 40: sul telefono niente «Nessun gioco» e
  «Scarti N» (il monte si vede). Tombola: sul telefono solo il premio in palio.
- **Sei richieste del coordinatore (dopo P2 di PL-A)**: 1. «Cambia gioco» manda `cambia-gioco` (già in beca516);
  2. il «⋯» c'è nella barra della partita (`.tel-menu`, `data-act="menu-tavolo"`, 48 px, icona `altro`); 3. tolto
  «monete» dal commento di `carte-napoletane.js` (ora «denari»): l'eccezione nel grep A-9 di PL-A non serve più;
  4. `.indici-scelta button` 48 × 48 px; 5. il tavolo della Briscola è `div.bt` in `partita.css` (anche `.n2`, `.n3`);
  6. la partita non usa né `.tondo.barra` né `.tondo-barra` (il menu ha la sua classe).
- **Parole visibili sul telefono a 390×844** (`hub-partita.mjs P`, senza nomi, iniziali, codice e numeri). Prima: misura
  del 04/12 prima di P3 passo 2 (con il contatore vecchio, che contava anche i dettagli chiusi); dopo: questo passo.

  | Gioco | Partita prima → dopo | Fine capotavola | Fine ospite | Fine con la TV |
  |---|---|---|---|---|
  | Briscola | 15 → 4 | 16 → 6 | 20 → 6 | 17 → 7 |
  | Scopa | 16 → 4 | 70 → 8 | 74 → 8 | 45 → 7 |
  | Scopone | 18 → 4 | 80 → 10 | 84 → 10 | 51 → 7 |
  | Rubamazzo | 14 → 4 | 38 → 6 | 42 → 6 | 25 → 6 |
  | Tressette | 35 → 8 | 77 → 8 | 81 → 8 | 52 → 7 |
  | Sette e mezzo | 35 → 12 | 40 → 10 | 43 → 9 | 28 → 8 |
  | Cucù | 31 → 10 | 38 → 13 | 43 → 12 | 25 → 6 |
  | Mercante in rete | 166 → 12 | 56 → 13 | 60 → 13 | 36 → 11 |
  | Scala 40 | 28 → 12 | 45 → 9 | 48 → 8 | 32 → 6 |
  | Burraco | 41 → 12 | 96 → 10 | 100 → 10 | 63 → 6 |
  | Tombola | 27 → 9 | 47 → 11 | 51 → 11 | 32 → 6 |

  Le partite del server sono mescolate a caso: il momento misurato cambia da un giro all'altro. In tre giri sono
  usciti stati più pieni (Sette e mezzo con il riepilogo o un «reale», Tressette con tre accuse, Tombola con cinque
  premi, Scala 40 con l'apertura in preparazione) e li ho accorciati uno per uno. Con più giocatori del giro di prova
  (Sette e mezzo fino a 8, Mercante fino a 20) ogni posto aggiunge al più una parola di stato («sta», «sballato»).
- **Verifiche**: `npm test` 581 prove, 580 verdi, 1 da fare; build ok; `hub-partita.mjs` 831 verdi, 1 rosso (Sette e
  mezzo con un «sette e mezzo reale» a un posto: 15 parole), corretto subito dopo e rimisurato in P; P da solo 44 verdi.
- **Non verificato**: schermate degli altri sei giochi guardate una per una (le faccio dopo l'unione con la base);
  iPhone: DA VERIFICARE SU IPHONE.

### Sesta unione con `redesign/base` (dc39c38, P2 di PL-A) e TV in attesa

- `git merge dc39c38` (4f86e14) senza conflitti; `npm test` 585 prove, 584 verdi, 1 da fare.
- **TV in attesa** (richiesta del coordinatore, due ritocchi): nella fascia del gioco persone e minuti come nelle
  schede del catalogo (icona + cifre: «2-4», «15-25'», con `giocatoriCifre` e `minutiCifre` di `menu.js`; la frase
  intera nell'`aria-label`); quando si può cominciare, al posto di «Pronti: Anna dà il via dal telefono.» (uguale al
  passo 3) l'icona delle persone e «2 di 4». **File di PL-A toccato su richiesta**: `apps/hub/src/tv-salotto.js` (due
  righe di markup e l'import); il CSS è in `tv.css` (mio), `trasmissione.css` non è toccato. Commit separato, così
  all'unione si può tenere o lasciare da solo.
- **Verifiche**: `design-check.mjs tv`: 4 pagine (1366 e 1920, feste ed estate) senza problemi; schermate guardate:
  1920 feste e 1366 estate.

### P3 · 3. Scala 40: lo scarto fermo si spiega al tocco

- Un altro giro di `hub-partita.mjs` ha trovato la Scala 40 nella pesca con «Lo scarto si prende solo dopo aver
  aperto.» sotto «Tocca a te»: 16 parole. Ora il pulsante «Prendi [scarto]» c'è anche quando lo scarto è fermo (filo
  tratteggiato, la frase nell'`aria-label`) e il tocco fa dire al momento perché, come per le carte ferme (B5); un
  secondo tocco la toglie. `ui.tap(st, 'pozzo')` → `{ sel: 'pozzo' }`. Prova nuova in `test/hub/partita.test.mjs`
  (nel ciclo del `view.vincolo`).
- **Verifiche**: `npm test` 585 prove, 584 verdi, 1 da fare; build ok; `hub-partita.mjs` completo **832 verdi, 0
  rossi** (B-1…B-10, B9, S21, M, S28, P). Parole in partita in questo giro: Briscola, Scopa, Scopone, Rubamazzo,
  Tressette 4; Tombola 6; Cucù 7; Sette e mezzo, Mercante, Scala 40, Burraco 12.

### P3 · 4. Schermate guardate: pedine del salotto, fine sulla TV in due colonne, un contrasto del Mercante

- **Pedine** (trovato guardando le schermate dopo l'unione dc39c38): `salotto.css` di PL-A ha `.pedina { position:
  absolute; transform: translate(-50%, -50%) }` per l'ovale, senza contenitore; nella partita le pedine uscivano dal
  posto e coprivano il nome. In `partita.css` la regola della partita è ora `.pedina.avatar` con `position: static;
  transform: none` (più specifica). Richiesta a PL-A sotto: limitare la sua regola all'ovale.
- **Fine sulla TV**: con i dettagli (tabella dell'ultima smazzata, premi) il riquadro andava oltre i 92vh e la tabella
  era tagliata (Scopone: mancavano Primiera, Scope e i punti). `tv.js` (`fineTV`) ora mette titolo, classifica e nota a
  sinistra e i dettagli a destra; senza dettagli resta una colonna. Prova in `test/hub/partita.test.mjs`.
- **Mercante, TV**: la figura piccola in vendita (`.mr-mini.mr-vende`, fondo crema) aveva il testo crema: 1,04:1. Ora
  inchiostro.
- **Schermate guardate** (fogli di confronto, 6 telefoni, 4 computer, 4 TV per gioco): Briscola tutte; Scopa telefono e
  TV; Scopone telefono e TV (prima e dopo le due colonne); Mercante telefono e TV. Le altre sono controllate dalle misure
  di V (contrasti, testi ≥ 13 px, niente trabocco, niente sovrapposizioni), non ancora a occhio.
- **Verifiche**: `npm test` 585 prove, 584 verdi, 1 da fare; build ok; `hub-partita.mjs V` per 9 giochi: 234 verdi,
  0 rossi (prima del contrasto del Mercante: 282 verdi, 4 rossi su 11 giochi).

### P3 · 5. Chiusura: tutte le schermate guardate, tre ritocchi, prove nel browser

- **Schermate guardate una per una** (fogli di confronto di `hub-partita.mjs V`): tutti gli 11 giochi a 390×844
  (partita, fine del capotavola, fine dell'ospite), a 1366×768 (telefono sul computer e pagina della TV) e sulla TV
  1920×1080 (partita e fine), feste ed estate. Nella partita le due stagioni sono uguali: cambiano solo le schermate
  dell'hub.
- **Trovati e corretti** (solo CSS):
  - Sette e mezzo, TV: il banco in colonna era alto più di metà schermo e le carte dei posti sotto erano tagliate a
    metà (`overflow: hidden`, che la misura V non vede). Ora il banco è in orizzontale (nastro, pedina, gettoni e punti
    a sinistra, carte a destra) e le carte dei posti si vedono intere.
  - Tressette in due, TV: la carta giocata da chi sta in alto copriva i suoi dorsi (con le carte da 3 m le due carte in
    colonna non entravano nel centro). Ora sono affiancate, appena spostate verso chi le ha giocate (`.ts.n2`).
  - Tombola, telefono a 1366×768: le caselle della cartella crescevano con la larghezza e la terza riga usciva sotto
    «Estrai». La cartella ora è larga al massimo 34rem; a 390 non cambia.
- **Visti e non corretti** (fuori da P3, da rivedere):
  - Burraco a 390: le carte calate della compagna sono sotto la piega del tavolo che scorre. A 1366×768 succede lo
    stesso con «Pozzetti» del Burraco e con i gettoni ai posti del Mercante.
  - Mercante, TV a 1366: tre righe di testo molto vicine sotto «Asta finita» (la misura non trova sovrapposizioni).
  - Il nome «Mercante in rete» tagliato nella barra a 390.
  - Il titolo della fine dello Scopone sulla TV va su due righe.
  - Sette e mezzo con più di 7 giocatori sulla TV: non visto (la prova ne ha 3).
- **Prove nel browser** (una alla volta, con `timeout`):
  - `hub-giochi` OK, 11 giochi;
  - `hub-trasmissione` OK;
  - `hub-tocchi` OK: P1 3, P2b 1, P2 prima partita 3 + la TV, secondo gioco 3, P3 3;
  - `hub-tavolo` rosso al penultimo passo, «Anna, capotavola, lascia il tavolo dal salotto». La riga 199 aspetta
    `.tel-fine [data-act="salotto"]`, che non c'è più da beca516: «Cambia gioco» manda `cambia-gioco`, richiesta 1 del
    coordinatore. Ho provato una copia con quella riga cambiata («Cambia gioco» → Briscola nel foglio → salotto) e
    passa tutti i passi fino a «OK: Gaming Hub, prova nel browser superata»; poi l'ho cancellata. Richiesta 6 a PL-A,
    sotto.
- **`hub-partita.mjs` completo** (su 64e2198): 829 verdi, 1 rosso. Il rosso è B-4 «scopa: una carta con più prese
  possibili»: la partita a caso non ha dato una presa multipla. B-4 da solo: 7 verdi. Dopo i ritocchi: V e B-7 per
  Tressette e Sette e mezzo 128 verdi, 0 rossi; V, B9 e B-1 per la Tombola 69 verdi, 0 rossi.
- **Parole visibili sul telefono a 390×844** (giro finale, senza nomi, iniziali, codice e numeri):

  | Gioco | Partita | Fine capotavola | Fine ospite | Fine con la TV |
  |---|---|---|---|---|
  | Briscola | 4 | 6 | 6 | 7 |
  | Scopa | 4 | 8 | 8 | 7 |
  | Scopone | 4 | 10 | 10 | 7 |
  | Rubamazzo | 4 | 6 | 6 | 6 |
  | Tressette | 4 | 8 | 8 | 7 |
  | Sette e mezzo | 12 | 11 | 11 | 9 |
  | Cucù | 10 | 13 | 12 | 6 |
  | Mercante in rete | 12 | 13 | 13 | 11 |
  | Scala 40 | 12 | 8 | 9 | 5 |
  | Burraco | 12 | 10 | 10 | 6 |
  | Tombola | 6 | 11 | 11 | 6 |

  Il massimo è 12 in partita e 13 a fine partita.
- **Verifiche**: `npm test` 585 prove, 584 verdi, 1 da fare; build ok.
- **Non verificato**: telefoni e TV veri, Chromecast; iPhone: DA VERIFICARE SU IPHONE.

### Dopo P3 · richieste A e B del coordinatore: tavoli interi, posti in vista, mani in due file

Base: unione di `redesign/base` 2ab279a (G1, livello dei gesti di PL-A) in e4ceac0. Un passo per commit:

- **085192f, B-4 senza fortuna**: `hub-partita.mjs` fissa il seme della partita del server di sviluppo (la Scopa con
  una presa multipla nasce sempre). B-4 due volte di fila: 8 verdi.
- **1ba733e, Scopa e Scopone** (richiesta B 1-3): sul telefono la tavola prende la misura più grande che sta in
  larghezza e in altezza secondo il numero di carte (classe `sc-kN`/`sn-kN` del centro), i posti ai lati stretti, la
  presa in mostra in una riga sotto la tavola. Prima a 390 e 412 la Scopa in quattro scorreva (581 px in 491) e le
  carte uscivano sopra il posto in alto. Sulla TV niente ventaglio: una fila fino a 5 carte, poi due o tre file più
  piccole; la presa in mostra a sinistra, il mazzo sotto la tavola (non più sul nome di Anna), l'etichetta non più
  sotto la carta giocata. Scopone: la mano di 9-10 carte in due file anche a 390. **La seconda pedina «N»** non è un
  posto doppio: è la pedina di `.sc-mossa`, il segno voluto di «chi prende» nel fotogramma della mossa (1,5-2,2 s);
  ora sulla TV sta sopra la carta giocata, a sinistra della tavola.
- **a54708f, nomi interi** (richiesta A 4-5): il nome del gioco nella barra del telefono va su due righe invece di
  tagliarsi; sulla TV il titolo della fine con i dettagli sta sopra le due colonne, su una riga.
- **038a30b, Mercante in rete** (richiesta A 2-3): sul telefono i posti sono una fascia su una fila che scorre di lato
  (03 §3.8), compatti, sempre sopra la piega a 390, 412 e 1366; la mano scende al 57% per lasciare al tavolo l'altezza
  dell'asta. TV: gettoni e premi in alto a sinistra, il momento a destra, sotto le vendite intere, i posti e la nota;
  a 1366 le tre righe del centro non si accavallano più.
- **afd4c63, Burraco** (richiesta A 2): sul telefono il tavolo è appoggiato alla mano (`column-reverse`): dal basso la
  propria parte (giochi del compagno compresi), il centro con i pozzetti, gli avversari in alto, che sono la parte che
  scorre quando non c'è posto. Sul computer le tre parti affiancate.
- **e798155, Tressette**: la mano in cinque carte per fila (a 390 erano tre file) e in due l'avversario in alto su una
  riga.
- **9edb797, Sette e mezzo con 5-12 giocatori sulla TV** (richiesta A 6): non era solo da 8 in su. Da 6 giocatori i
  posti andavano su due file con le carte della fila sola (147 px): le carte della prima fila coprivano nomi e stato
  della seconda, la seconda usciva dallo schermo (V12: 610 px in 527). Ora fino a 6 posti in una fila; da 8 a 12
  (`.sm-molti`) due file compatte, pedina più piccola, il banco in una riga; le carte di un posto si sovrappongono di
  più quando sono tante (`sm-kN`) e non escono dal posto. «il reale dà il doppio: 2 gettoni» nei posti stretti andava
  su tre righe: lì si vede la forma breve «doppio +2», come «vince +1» (la frase intera resta nell'HTML e altrove).
  V12 usava la soglia della TV (24 px) anche sul computer a 1366, dove il rem è 21 px: ora come V.
- **475146e, mani lunghe in due file** (richiesta B 4, nota 2 di PL-A): Scala 40 e Burraco al massimo due
  file (10 §2), poi la mano scorre di lato: le carte hanno `touch-action: pan-x` (gesti.css) e una mano che scorre in
  verticale non si poteva più scorrere da una carta. Scala 40: oltre 7 carte metà per fila (14 = 7 + 7, stanno da
  360 px in su; sul computer le due file in una riga); Burraco: `rowsOf` allarga le file finché sono due, i gruppi di
  seme o valore restano interi. Lo scorrimento parte dalla prima carta: margini automatici (`safe center` non c'è in
  Chromium 94). B-2 controlla anche «in due file al massimo»; prova nuova in `test/hub/partita.test.mjs`.

Come ho verificato: un banco di prova fuori dal repository (scratchpad, pagine che disegnano `table()` e `hand()` di un
gioco con uno stato preparato, poi Chromium) misura per ogni caso le carte sovrapposte, le carte fuori dal tavolo, i
contenitori che tagliano o scorrono e i contenuti che escono dal proprio posto. Scopa e Scopone da 4 a 15 carte in
tavola, con e senza presa in mostra, a 360, 390, 412, 1366 e sulla TV a 1920 e 1366: puliti. Sette e mezzo da 4 a 12
giocatori, in gioco, al banco e nel riepilogo, a 1920 e 1366: 63 casi puliti (esce dal posto solo la scritta animata
«Sette e mezzo!», voluta). Mani di Scala 40 e Burraco da 14 a 30 carte a 360, 390, 412 e 1366: sempre due file al
massimo, nessuna prima carta fuori, nessuno scorrimento verticale.

Verifiche (dopo `npm run build`, una prova alla volta): `npm test` 598 prove, 597 verdi, 1 da fare; `hub-partita.mjs`
B-7 B-4 V su scopa, scopa-4 e scopone 215 verdi; V su mercante-in-rete, burraco, tressette e scala-40 183 verdi (i 9
rossi della stessa corsa erano V12, corretti in 9edb797); V e V12 su sette-e-mezzo 66 verdi, 0 rossi; B-2 e V su
burraco e scala-40 dopo 475146e 95 verdi, 0 rossi. La riga informativa «testi sovrapposti «Burraco» e «Bruno»» di
B-2 a 390 non è una sovrapposizione vista: «Bruno» è nella parte degli avversari scorsa sotto la barra (il tavolo la
taglia); la prova B9/V dei testi sovrapposti, che guarda solo il testo visibile, è verde.

Una nota sulle schermate «nuove» del coordinatore: le `hub-*.png` tracciate in `tools/e2e/out` erano quelle del
repository (uguali byte per byte), non una corsa nuova; per questo le schermate prima e dopo di questo passo sono nella
scratchpad di PL-B (fogli per gioco a 390 + 412, 1366 e 1920).

Non corretto, da rivedere: a 360×740 (non tra le misure richieste) l'asta del Mercante e il Tressette in due con le
accuse scorrono ancora; Sette e mezzo sul telefono con 12 giocatori: il banco in colonna è alto 260 px e i posti
hanno una striscia di 81 px che scorre (03 §4 vuole la fascia che scorre, ma è stretta); il telefono in orizzontale
(844×390) non è stato guardato; la Scopa con il pannello «Prendi» aperto stringe la tavola. Nota 1 di PL-A (`.mano`
centrata che taglia le prime carte): dopo questi passi nessuna `.mano` va oltre lo schermo (Scopone e Tressette
cinque per fila, le mani di 3 carte stanno da 273 px); Burraco e Scala 40 hanno il loro scorrimento che parte dalla
prima carta. Non ho cambiato `.mano` in `partita.css`: farla scorrere taglierebbe gli anelli delle carte scelte.

Non verificato: telefoni e TV veri, gesti con il dito vero su una mano che scorre; iPhone: DA VERIFICARE SU IPHONE.

### G3 · gesti sulle carte (10 §4): B-8 di nuovo verde, Sette e mezzo, Cucù, Mercante, unione di G2

Prima i rossi di B-8 trovati dal coordinatore su `redesign/base` c512608 (832 verdi, 6 rossi, tutti B-8), poi i giochi
di G3 assegnati a PL-B (Scala 40 è passata a PL-A). Un commit per gioco o per coppia:

- **bb327b9, B-8 nel Burraco e nel Mercante**: i ritocchi dell'impaginazione avevano ristretto due misure. Il centro
  del tavolo del telefono del Burraco (tallone, pozzetti, scarti) torna a 56 px (era 44): sono anche le sorgenti da cui
  si trascina; le figure dei premi del Mercante tornano a 40 px (erano 30). Soglie di `hub-partita` non toccate.
- **4a7cbca, B-8 in Scopa e Scopone**: con poca altezza le carte in tavola scendevano a 34-47 px (Scopa 360×640 con
  quattro carte: 47). Ora il minimo è 56 px: oltre, le carte vanno a capo e il tavolo del telefono scorre in verticale.
  `hub-partita` completo su scopa e scopone: 226 verdi, 0 rossi.
- **cba9cf9, Sette e mezzo e Cucù**: niente pulsanti «Carta», «Tengo», «Scambio con …», «Dal mazzo». Sette e mezzo:
  nel tuo turno il mazzo (due dorsi, `data-trascina="mazzo"`) sta accanto alle tue carte e si trascina sulle carte
  (`mano`) o si tocca; restano «Sto», i gettoni, «Chiudi». Cucù: la tua carta si trascina sul posto del vicino
  (`posto:N`) o si tocca (si alza e il vicino si accende; il secondo tocco la tiene); il mazziere ha il mazzo accanto
  alla carta. Corretto anche il tavolo del telefono del Cucù da 5 giocatori (righe schiacciate).
- **b754f77, Mercante in rete**: durante l'estrazione sopra le tue carte c'è il banco (`banco`, tratteggiato se
  vuoto). Vendere: la carta sul banco (o toccata), poi il prezzo tra i gettoni. Le carte in vendita stanno sul banco
  con il cartellino (`data-trascina`) e si riportano sulle tue carte (`mano`) o si toccano. Niente «Togli dalla
  vendita»; restano gettoni, asta, lotti, prezzi e «Compra».
- **976bb04, unione di `redesign/base` 0a72db8** (G2 di PL-A): tenute tutte le prove di G2 (Rubamazzo in 2, 3 e 4 e
  «prende tutte le uguali», gruppi `g:<i>`, mosse rare preferite, LARGO=360, foto a metà gesto) e quelle di G3; tolta
  l'attesa prima di un pulsante dopo una lasciata.
- **c7571a9, il dito si ferma prima di alzarsi** (`tools/e2e/hub-gesti-giochi.mjs`): dopo l'unione il Mercante
  trascinando restava rosso: posata la carta sul banco, il tocco sul prezzo non diventava un clic. Con `DEBUG=1`
  (ora stampa anche l'ora, `contextmenu`, i bersagli staccati e i disegni che tolgono pulsanti o carte):
  `pointerdown` e `pointerup` sul pulsante, **nessun `click`**, nessun disegno in mezzo, pulsante ancora nella pagina.
  Non è la guardia di `gesti.js` (l'ascoltatore della prova è registrato prima e il clic non c'è proprio) e non è il
  tempo prima del tocco: con 150 ms 2 corse su 2 rosse, con 350 ms 3 su 3, in tutto 8 corse su 8. Conta come si alza
  il dito: la prova lo alzava 60 ms dopo l'ultimo movimento, a ~2500 px/s (nella corsa con `DEBUG=1` la prima vendita
  passava: la foto a metà gesto, fatta solo la prima volta, teneva fermo il dito più a lungo). Fermo 300 ms: 3 corse su 3 verdi; fermo 150 ms e tocco subito, senza
  attese: 3 su 3 verdi (36 vendite trascinate). Sembra l'inerzia dello scorrimento di Chromium che il tocco seguente
  ferma senza clic (comportamento noto di Android con lo scorrimento a inerzia; non dimostrato). `FERMO_DITO=60` rifà
  il caso. **Su un telefono vero non è verificato**: se un dito che lascia la carta «in corsa» rende morto il tocco
  dopo, la correzione va in `gesti.js` (richiesta 9 a PL-A).
- **Verifiche sull'unione** (976bb04 + c7571a9, build della 976bb04): `npm test` 607 (606 verdi, 1 da fare);
  `hub-gesti-giochi.mjs` sugli 8 giochi con i gesti, trascinando e toccando, tutti verdi (Briscola 20 + 20 mosse, 6
  lanci; Tressette 20 + 30, 6 segnali; Rubamazzo 12 + 12, 4 mazzetti rubati; Scopa 60 + 96, 1 + 1 gruppo; Scopone 50 +
  40; Sette e mezzo 10 + 12; Cucù 7 + 5; Mercante 5 + 13, 12 vendite trascinate con il prezzo toccato dopo). Il rosso
  del Tressette trascinando nella corsa di prima («non arriva gioca B4») non si è ripetuto: da solo verde (40 mosse,
  11 lanci), e verde nella corsa di tutti. `hub-partita.mjs` completo: **839 verdi, 1 rosso**, P nel Mercante.
- **7f1ec4b, Mercante: il banco in vista, il gettone al posto di «In vendita»**: il rosso di P era mio (b754f77): la
  scritta «In vendita» del banco portava il telefono a 14 parole con «Asta finita», «Tocca a te», «Compra» ed
  «Estrai»; ora il banco ha l'icona del gettone (`aria-label` «In vendita»): 12. Guardando la foto a metà gesto un
  secondo difetto: con la mano scorsa fino all'ultima carta il banco, che stava dentro le carte che scorrono, spariva
  sotto il tavolo, e la prova lasciava la carta sopra la scena dell'estrazione (sul rettangolo del banco, tagliato). Un
  dito vero non avrebbe saputo dove andare. Ora il banco sta fuori dallo scorrimento, sopra le carte; scelta la carta,
  al suo posto i prezzi, anche loro sempre in vista. Il cartellino del prezzo sul banco sta a cavallo del bordo della
  carta: a 360×640 sotto il banco si vedono ancora 45 px delle tue carte (prima 25). La prova lascia solo dove il
  punto d'arrivo si vede (`elementFromPoint`), se no è rossa. Verifiche: `npm test` 608 (607 verdi, 1 da fare);
  `hub-partita` su mercante-in-rete, tutte le lettere: 160 verdi, 0 rossi (P: 12 parole); `hub-gesti-giochi`
  Mercante trascinando e toccando verde, a 360 trascinando verde. Resta stretto (non corretto): a 360×640, durante
  l'estrazione con quattro carte sul banco, delle tue carte si vede una fascia di 45 px che scorre; i posti di Bruno e
  Carla nel tavolo del telefono hanno i conti tagliati (già prima di G3).

## Scelte da segnalare

- **`conferma()` fuori dal browser vale `'due'`.** Il contratto dice «chiave assente vale `'uno'`» e così è nel
  browser (anche quando la memoria non si legge). Le prove dei giochi di PL-C (`test/games/*.test.mjs`, che PL-B non
  può toccare) controllano `ui.tap` con il doppio tocco («Tocca di nuovo», `tap(st,'D2',null) → { sel: 'D2' }`): in
  node non c'è un dispositivo, quindi vale la forma esplicita a due tocchi e quelle prove restano vere. Il tocco unico
  è provato in `test/hub/frasi.test.mjs` (con un finto `window.localStorage`) e nel browser (B-4).
- **Carta pescata del Tressette come faccia piccola (40 px)** sul telefono (B8): §8 elenca le facce piccole per
  «Attacca a», ultima presa e giochi calati; la carta pescata è dello stesso tipo (si vede quale carta è) e a 56 px
  spingeva la presa fuori dal tavolo. Sulla TV resta grande.

## Richieste agli altri pacchetti

1. **PL-C, prove dei giochi cambiate da PL-B** (righe di prove che PL-B non dovrebbe toccare, cambiate perché il
   contratto §6.3 lo chiede; da rivedere all'unione):
   - `test/games/rubamazzo.test.mjs:258`: il tocco su una carta ferma ora dà `{ sel: 'C3' }` (la carta si alza) e
     nessuna mossa al secondo tocco (B5);
   - `test/games/mercante-in-rete.test.mjs:514`: chi non siede vede il momento comune
     (`<p class="momento" aria-live="polite">…`) al posto di `.mano-avviso` (B6).
   - B10, «gettoni» al posto di «monete» (il contratto lo chiede, le prove dicevano il contrario):
     `test/games/mercante-in-rete.test.mjs` righe 503 (parole vietate cercate nel testo senza i tag, `getton` tolto e
     `monet` aggiunto), 505, 525, 527, 529, 534, 552, 558 («gettoni» al posto di «monete»);
     `test/games/sette-e-mezzo.test.mjs` righe 507 (`chiudi` saltato nel confronto `act` → mossa: ora chiede
     conferma, la prova è in `test/hub/partita.test.mjs`), 511 (come sopra per il Mercante), 525, 533, 536, 540-543.
   - Dopo P3: `test/games/sette-e-mezzo.test.mjs` riga 546 (la forma breve «doppio» nei posti stretti della TV) e
     la prova nuova «sulla TV fino a 6 posti in una fila, da 7 a 11 in due file compatte» (9edb797).
   - M10, riga di chi vince: `test/games/mercante-in-rete.test.mjs:563` conta `<li[ >]` invece di `<li>` (la riga
     di chi vince ora è `<li class="vince">`).
   - P3 (pelle «Sul tavolo»): `test/games/rubamazzo.test.mjs` righe 262 («Ruba» con l'`aria-label`), 264 («Devi
     prendere»), 280 («Tocca di nuovo»), 292 (`rm-furto` e il momento «ruba a Lella»); `test/games/tressette.test.mjs`
     righe 421 (la carta pescata è `.ts-pescata`, senza «ha pescato») e 428 («Smazzata 1»).
2. **PL-A**: `apps/hub/src/icone-partita.js` aggiunge a `ICON` gettone, vita, punti, mazzo e giro; se servono fuori
   dalla partita si spostano in `icons.js`. `.chi` (pedina + nome) e `.conta.piccola` (32 px) sono in `partita.css`:
   possono diventare componenti comuni.
3. **PL-C, «Montepremi» e «paga doppio»: risolto** (decisione del coordinatore in P3): «In tavola» e «il reale dà il
   doppio». Righe di PL-C cambiate da PL-B: `test/games/mercante-in-rete.test.mjs` 503 (messaggio: le classi sono
   `.mr-gettoni`), 506 («In tavola» nell'elenco delle parole), 512 («Quante carte vendi? <small>Ne restano 4</small>»),
   513 («Sceglie Ada»), 525 («Sei in testa con 5 gettoni»), 538 («Estrai» con l'etichetta), 549 (il pulsante
   «Compra» è il prezzo, la frase nell'`aria-label`), 557 («L’avevi tu, è persa»);
   `test/games/sette-e-mezzo.test.mjs` 512 (messaggio: le classi sono `.sm-gettoni`), 537-544 («il reale dà il
   doppio: 2 gettoni», l'esito ai posti con l'icona: `perde <span class="sm-delta" …>`, «Il reale dà il doppio
   <small>Prendi 2 gettoni · il banco passa a te»).
5. **PL-A, `.pedina` in `salotto.css`**: la regola è assoluta e spostata per l'ovale ma vale in tutta l'app; nella
   partita la pedina è `.pedina.avatar` e PL-B la rimette nel flusso. Meglio `.ovale .pedina` (o una classe propria).
4. **PL-C, `view.vincolo` per carta** (facoltativo, P2): una frase per turno basta quasi sempre; nel Burraco, quando
   nello stesso turno sono ferme la carta raccolta e una calata per la chiusura, il tocco sulla carta raccolta mostra
   la frase della chiusura. Se serve, una mappa `view.vincoli[carta]` per le carte ferme da sole.
6. **PL-A, `hub-tavolo.mjs` riga 199**: dalla fine la partita non ha più `data-act="salotto"`; «Cambia gioco» manda
   `cambia-gioco` (beca516, S27). Alla riga 176 la prova regge già le due forme, alla 199 no. Proposta: «Cambia
   gioco» → un gioco nel foglio → `.salotto`, poi «Esci». Con questa riga la prova passa tutta (provato su una copia,
   P3 · 5).
7. **PL-C, G3**: `test/games/cucu.test.mjs` righe 277-280 (la carta al posto dei pulsanti «Tengo» e «Scambio»,
   cba9cf9).
8. **PL-A, file di G2 toccati da PL-B in G3**: `test/hub/gesti-giochi.test.mjs` (prove di Sette e mezzo, Cucù,
   Mercante; i giochi di G3 nella prova «hanno i gesti») e `tools/e2e/hub-gesti-giochi.mjs` (gesto, pulsante, sorgenti
   `data-trascina`, passi `{ carta }` `{ drop }` `{ act }`, stato contato prima della mossa, altri giocatori fermi nel
   Mercante, il dito fermo 150 ms prima di alzarsi, `DEBUG=1` più ricco).
9. **PL-A, il tocco dopo una lasciata «in corsa»** (c7571a9): in Chromium un trascinamento che finisce con il dito
   ancora veloce rende morto il tocco seguente (niente `click`). Se succede anche sui telefoni veri, una possibile
   correzione in `gesti.js`: durante un trascinamento `preventDefault()` sui `touchmove` (ascoltatore non passivo),
   così il browser non avvia lo scorrimento e la sua inerzia. Da provare prima su un telefono Android.
10. **PL-A, `forseAiuto`**: la mano disegnata parte solo dalle carte `data-play`; nei giochi dove la prima mossa è da
    una sorgente `data-trascina` (Burraco, Sette e mezzo: il mazzo) potrebbe guardare anche quelle.
11. **PL-A, punti d'arrivo tagliati** (7f1ec4b): `gesti.js` prende il rettangolo intero di un punto d'arrivo
    (`getBoundingClientRect`), anche quando una parte che scorre lo nasconde: il banco del Mercante scorso via
    prendeva la carta lasciata sopra il tavolo. Proposta: in `parti()` tagliare ogni rettangolo con quelli dei
    contenitori che scorrono (e con lo schermo), e non accendere un punto che non si vede.

## Criteri di accettazione (§9.3)

Stato al 04/12, chiusura di P3 (dopo 64e2198 e i ritocchi di P3 · 5), con `npx vite build` aggiornata.

| # | Stato | Prova |
|---|---|---|
| B-1 | verde | `hub-partita.mjs` B-1, 11 giochi a 360×640 |
| B-2 | verde | B-2, Burraco a 360×640 e 390×844 |
| B-3 | verde | B-3, Tressette (la carta ferma ora si alza di 4 px e torna, M5) |
| B-4 | verde | B-4, Briscola uno e due tocchi, Scopa con più prese |
| B-5 | verde | B-5, 10 turni a 360 e 412 |
| B-6 | verde | B-6, 11 giochi |
| B-7 | verde | B-7, TV 1920×1080 e Scopa con 6-8 carte (9-10 non sempre raggiunte: scritto nella prova, non rosso) |
| B-8 | verde | B-8 |
| B-9 | verde | `grep -n "ui.hand" apps/hub/src/tv.js`: 0 righe; prove delle viste verdi in `npm test` |
| B-10 | verde | `partita.test.mjs` e `hub-partita.mjs` B-10 (6 verdi) |
| B-11 | verde | `partita.test.mjs`, 11 prove sul testo visibile e sugli `aria-label`; il `grep` trova solo classi e la fase `puntate` |
| B-12 | verde, con una nota | `npm test` 585 prove, 584 verdi, 1 da fare; `hub-giochi.mjs` 11 su 11; `hub-partita.mjs` 829 verdi, 1 rosso (B-4 Scopa senza presa multipla nella partita a caso; B-4 da solo 7 verdi). «scala 40 … legal veloce» in passato una volta rosso con la macchina carica, verde da solo |
| B-13 | verde (P3) | nei `style.css` dei giochi nessun esadecimale e nessun token vecchio (`--denari`, `--carta`, `--inchiostro`, `--titoli`, `--panno-2/3`) |

Altre prove nel browser (chiusura di P3): `hub-trasmissione.mjs` e `hub-tocchi.mjs` verdi; `hub-tavolo.mjs` rosso al
penultimo passo perché la fine non ha più «salotto» (richiesta 6 a PL-A; con la riga cambiata passa tutta). Passi nuovi
di `hub-partita.mjs`: B9 (contrasti, testi ≥ 13 px, nessuna sovrapposizione), S21, M, S28, P (parole) e V (schermate).
