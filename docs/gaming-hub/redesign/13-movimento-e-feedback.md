# 13 · Movimento e feedback: un solo sistema per carte, scene, avvisi e fogli

Richiesta dell'utente del 05/12/2026: una revisione complessiva, non ritocchi, di animazioni e transizioni, banner e
notifiche, finestre e fogli, scene degli eventi in partita, interazione con le carte e feedback delle azioni. Ogni
movimento deve avere una funzione; la carta scelta, le carte attive, la carta giocata, la presa e gli eventi importanti
(SCOPA, burraco pulito, settebello, napola, chiusura, cucù…) devono essere chiari, con una gerarchia proporzionata; il
tutto deve reggere i telefoni deboli e le TV (Chromium 94-108).

Questo documento è lo **studio** (§1-§2), la **specifica** (§3-§8) e il **resoconto** di che cosa è stato fatto e
provato (§9-§11). Sostituisce le parti di movimento di 08 §7 e 09 §6 dove le contraddice (le dice §3.3). La **regia
del tavolo** sulla TV e sul computer (13/12/2026: chi gioca, che cosa fare, a che punto si è, gioco per gioco) è in §12.

Segni usati: **[verificato]** = visto da noi nel browser (fotogrammi registrati con Playwright); **[da fonte]** = scritto
nella fonte citata; **[dedotto]** = nostra conclusione. Le immagini (fotogrammi e fogli di provini) **non sono nel
repository**, che è pubblico e deve restare leggero: stanno nella cartella temporanea della sessione e si rifanno con
il metodo descritto in §1 e §9.3.

---

## 1. Come si è guardato

Build di produzione (`npx vite build`), server di sviluppo (`services/signal/src/dev-server.js`), Chromium di Playwright
con telefono Pixel 7 (412×915), 360×740 e TV 1920×1080. Per ogni azione si è registrato lo schermo con lo screencast
del protocollo CDP (`Page.startScreencast`), un fotogramma ogni 40-60 ms, e se ne è fatto un foglio di provini.
Partite vere: Scopa a due (un giocatore finto che cerca scope e settebello, con la TV accesa), Tressette, Burraco con
più carte scelte, Cucù con la TV, l'Inizio con la pioggia di semi, il menu «⋯». In più la lettura del codice di
`motion.js`, `gesti.js`, dei CSS e di ogni `games/<id>/ui.js`.

### 1.1 Le incoerenze trovate (prima del lavoro, commit 0328b75)

1. **Durate e curve sparse.** `--dur-1` 120 ms (`cards.css:53`) e `--dur-pressione` 90 ms (`componenti.css:37`,
   `partita.css:11` e `:80`, `games/scopa|scopone|tressette/style.css`) per la stessa cosa; 120 ms scritti a mano
   (`componenti.css:104`, `.gioco`); `--dur-scelta` 260 ms (`menu.css:43`) contro la carta scelta in 120 ms; 950 ms
   scritti a mano per l'etichetta degli eventi (`partita.css:166`), che sulla TV non crescevano di un quarto; pioggia
   520 ms e curva scritte a mano (`pioggia.js:19-20`); ritorno in mano 260 ms e curva a mano (`gesti.js:36`, `:41`);
   ripiego di chiusura dei fogli 320 ms (`menu-tavolo.js:218`). Sei curve diverse: `--curva`, `--curva-esce`,
   `--curva-entra`, `--curva-scambia`, `ease`, `ease-out`, `ease-in` (in `motion.js`), più `--curva-molla` mai usata.
2. **Meno movimento in tre modi diversi**: token a 0 (`tokens.css:161`), `*:not(.evento) { animation: none }`
   (`tv.css:70`), `animation-duration: 0ms` su tutto (`base.css:52`); l'etichetta degli eventi restava 950 ms.
3. **La presa quasi invisibile** [verificato]. Le copie delle carte prese (M2) andavano dentro `#app`
   (`motion.js:133`): quando la mossa dell'altro arrivava subito, il disegno successivo (morph) le toglieva a metà
   strada e le carte sparivano senza muoversi (TV, presa, tra 1608 e 1675 ms). Al telefono, quando prendevi tu, non
   c'era una destinazione (`.prende` esiste solo per gli altri): le carte si rimpicciolivano sul posto.
4. **I conti cambiavano senza segnale**: le pillole `.conta` (carte prese, scope, punti) saltavano di numero senza
   che niente lo indicasse.
5. **La smazzata nuova compariva di colpo** [verificato]: dopo il riepilogo non c'erano carte, lo «scatto» di prima
   era vuoto e la condizione `before.size` (`motion.js:164`) spegneva l'entrata delle carte nuove (dai le carte,
   184 ms: le carte già ferme al loro posto).
6. **Scopa: l'etichetta copriva la presa** [verificato]. «Scopa!» e «Settebello» stavano al centro del tavolo
   (`partita.css:164`, `top: 42%`), proprio sopra le carte prese e la carta giocata, cioè sopra l'informazione; stesso
   aspetto per ogni evento, senza chi né carte; e durante il fotogramma della scopa arrivava la mano nuova (i
   fotogrammi usavano `next.view.hand`): due movimenti in gara (scopa, 195 ms).
7. **Nel fotogramma della presa tutta la tavola si ridispone**: le classi `sc-kN` e `sc-con-mossa` cambiano la
   disposizione e 4-5 carte si spostano senza ragione (presa, 192 ms; sulla TV scivolano a destra). È un tema del
   tavolo leggibile (11, caselle fisse): annotato qui, non rifatto (§11).
8. **Il nastro lampeggiava**: il momento (`motion.js:118-120`) animava da opacità 0 lo `span`, che nel tuo turno è il
   nastro d'oro intero: a ogni cambio di frase («Puoi calare» → «Tocca a te») il nastro si spegneva e si riaccendeva.
9. **La mossa non valida diceva poco**: la carta ferma toccata si alzava di 4 px (`cards.css:56-57`); nessuno
   scuotimento. In più la carta ferma è velata con `filter` (`cards.css:55`) e poi animata: un elemento con filtro che
   si muove costa molto sui telefoni deboli.
10. **Più carte scelte (Burraco)**: anello e alzata ci sono, ma nelle file che si coprono l'anello di una carta scelta
    è coperto dalla successiva; il numero delle scelte è solo nel testo «Togli la scelta (3)»; il pulsante dell'azione
    possibile compare e sparisce senza transizione.
11. **Fogli e avvisi**: il foglio entra in 200 ms e scende in 200 ms (giusto), ma `confermato()`, il menu «⋯» chiuso
    dopo un'azione (`main.js:357`), il foglio dei modi e dei giochi e il modulo del nome chiudevano di colpo; il dialogo
    centrato entra di 1 rem, il foglio del telefono del 100% (giusto: dal bordo a cui appartiene); l'avviso in basso
    (toast, `main.js:316-321`) compariva e spariva senza transizione.
12. **Pioggia dell'Inizio**: decorativa ma voluta dall'utente (G9): resta, sui token. La navigazione dopo 320 ms la
    interrompe a metà (i pallini proseguono sulla pagina nuova): accettato, è breve.
13. **Fine (M10)**: il risultato sale e la riga di chi vince si accende: va bene. Cucù: le carte si scoprivano di
    colpo; dal 06/12/2026 si girano sul posto (§11).

---

## 2. Principi, con le fonti

| Fonte | Che cosa dice (in breve) |
|---|---|
| Material Design 1, *Duration & easing* — https://m1.material.io/motion/duration-easing.html | Sul telefono le transizioni durano di solito 300 ms; chi entra circa 225 ms, chi esce circa 195 ms; oltre 400 ms sembrano lente; sugli schermi grandi durate più lunghe perché la strada è più lunga. Curve: decelerata `(0, 0, .2, 1)` per entrare, accelerata `(.4, 0, 1, 1)` per uscire. [da fonte] |
| Material Design 3, token di durata e di curva (valori nel codice di Flutter, che rimanda alla pagina M3 *tokens-specs*) — https://api.flutter.dev/flutter/material/Durations-class.html · https://raw.githubusercontent.com/flutter/flutter/master/packages/flutter/lib/src/material/motion.dart · https://m3.material.io/styles/motion/easing-and-duration/tokens-specs | Una scala corta di durate (50-1000 ms, a passi di 50/100) e poche curve con un nome: *emphasized decelerate* `(.05, .7, .1, 1)`, *standard* `(.2, 0, 0, 1)`, *standard accelerate* `(.3, 0, 1, 1)`. [da fonte; la pagina M3 non si legge senza JavaScript, i valori sono quelli del codice di Flutter] |
| Apple, Human Interface Guidelines, *Motion* — https://developer.apple.com/design/human-interface-guidelines/motion | «Add motion purposefully… Don't add motion for the sake of adding motion»; «Make motion optional» (mai il solo modo di dire una cosa importante); «Aim for brevity and precision in feedback animations» con l'esempio del gioco che mostra un'animazione breve legata all'azione riuscita; «avoid adding motion to UI interactions that occur frequently»; «Let people cancel motion… don't make people wait for an animation to complete»; nei giochi 30-60 fps costanti. [da fonte] |
| Nielsen Norman Group, *Executing UX Animations: Duration and Motion Characteristics* — https://www.nngroup.com/articles/animation-duration/ | La maggior parte delle animazioni tra 100 e 500 ms; circa 100 ms per un riscontro semplice; 200-300 ms per un cambio grande come un dialogo; chi entra un po' più lento di chi esce; oltre 500 ms «feel like a drag»; per entrare quasi sempre una curva che rallenta. [da fonte] |
| web.dev, *How to create high-performance CSS animations* — https://web.dev/articles/animations-guide | Animare solo `transform` e `opacity`; evitare le proprietà che ricalcolano la disposizione o ridipingono; `will-change` con parsimonia. [da fonte] |
| W3C, WCAG 2.1, criterio 2.3.3 *Animation from Interactions* — https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html | Il movimento provocato da un'interazione si deve poter spegnere, salvo quando è essenziale all'informazione. [da fonte] |
| JB Oger, *Hearthstone: dramatic signs & feedbacks* — https://jboger.substack.com/p/hearthstone | Il compito del riscontro in un gioco di carte è dire la conseguenza di un'azione e come cambia lo stato; struttura in tre tempi: attesa, enfasi, pausa per capire prima della mossa dopo; le eccezioni alle regole si drammatizzano. [da fonte] |
| B. Crosley, analisi del riscontro in un gioco di carte (Balatro) — https://blakecrosley.com/guides/design/balatro | Le carte scivolano dalla mano alla zona dei punti; i contatori «rotolano» invece di saltare; più canali di riscontro piccoli per lo stesso evento invece di uno solo enorme. [da fonte; nessuna immagine ripresa] |

Da qui, per Desco **[dedotto]**:

1. **Ogni movimento risponde a una domanda**: da dove viene questa carta, dove va, che cosa è cambiato, a chi tocca.
   Se non risponde a niente, non c'è.
2. **Un movimento alla volta** per ogni cosa da capire: la presa si vede, poi arrivano le carte nuove; mai insieme.
3. **Breve e preciso**: 100-480 ms per i movimenti; solo le scene degli eventi restano in vista più a lungo, ferme.
4. **Proporzione**: più l'evento conta, più è grande e più resta; la presa normale non è una scena.
5. **Mai sopra l'informazione**: le scene non coprono le carte del tavolo, la mano, i punti d'arrivo.
6. **Mai in attesa del movimento**: niente blocca il gioco; un tocco chiude la scena e prosegue.
7. **Facoltativo**: con «meno movimento» non si muove niente, ma ogni informazione resta (le scene restano, ferme).
8. **Leggero**: solo `transform` e `opacity`, al più 12 elementi in movimento per aggiornamento, niente filtri sugli
   elementi che si muovono, niente animazioni infinite; sulla TV tutto ×1,25.

---

## 3. Token (tokens.css §9)

### 3.1 Durate

| Token | Telefono | TV (×1,25) | Meno movimento | Per che cosa |
|---|---|---|---|---|
| `--dur-rapido` | 100 ms | 125 ms | 0 | pressione di un pulsante, cambio di stato, chiusura con un tocco |
| `--dur-base` | 200 ms | 250 ms | 0 | carta scelta che si alza, momento, pagina, foglio che si chiude, mano che chiude il vuoto, pulsante nuovo, avviso che entra |
| `--dur-ampio` | 320 ms | 400 ms | 0 | carta che viaggia sul tavolo, carte nuove, foglio che si apre, scena che entra, numero che salta, «no» della carta ferma |
| `--dur-lungo` | 480 ms | 600 ms | 0 | presa che va al mazzetto, risultato della fine, pioggia, mano disegnata dei gesti |
| `--dur-etichetta` | 1200 ms | 1500 ms | 1000 ms (TV 1250) | quanto resta in vista una scena di livello 2 |
| `--dur-scena` | 1800 ms | 2250 ms | 1400 ms (TV 1750) | quanto resta in vista una scena di livello 3 |

Le quattro durate dei movimenti seguono Material (225/195 ms entrare/uscire, 300 ms tipico, oltre 400 lento) e NN/g
(100 ms riscontro, 200-300 cambio grande). `--dur-lungo` (480) supera i 400 solo per la presa che attraversa il tavolo e
per la fine: strade lunghe o momenti di chiusura. I due tempi delle scene non sono movimenti: dicono quanto resta in
vista un messaggio fermo; `--dur-scena` sulla TV (2250 ms) sta dentro la pausa della scopa (2200 ms, ui.frames).

**Eccezione: la barra di «Annulla»** (revisione UX del 06/12, scelta D13 dell'utente). Dopo ogni carta giocata il telefono
mostra «Annulla» per un secondo, con una barra che si svuota (`.annulla-tempo`, `partita.css`). La barra non è un
movimento ma un conto alla rovescia: dura quanto la finestra (`--annulla-ms`, preso da `ANNULLA_MS` di `main.js`, oggi
1000 ms) con la curva `linear`, perché deve dire il tempo che resta. Non usa i token e non si accorcia sulla TV (la TV non
ha «Annulla»). Con meno movimento la barra non si anima (`base.css` porta a 0 le durate: compare già vuota), ma
«Annulla» resta lo stesso per tutto il secondo. La prova M di
`tools/e2e/hub-partita.mjs` la conta a parte (una volta, 1000 ms, solo `transform`).

### 3.2 Curve

| Token | Valore | Per che cosa |
|---|---|---|
| `--curva-arrivo` | `cubic-bezier(.2, .8, .2, 1)` | entrare, muoversi, alzarsi, posarsi (parte decisa e rallenta: Material *emphasized decelerate*, NN/g *ease-out*) |
| `--curva-uscita` | `cubic-bezier(.3, 0, 1, 1)` | uscire, chiudere, svanire (Material *standard accelerate*) |
| `--curva-enfasi` | `cubic-bezier(.34, 1.4, .64, 1)` | supera di poco e torna: solo la scena di livello 3 che entra e i numeri che saltano |

Le Web Animations non leggono `var()`: in `motion.js`, `scena.js`, `gesti.js` e `main.js` le stesse curve sono scritte
come costanti con il nome del token accanto.

### 3.3 Alias e regole

- I nomi di prima restano come alias: `--dur-1`→rapido, `--dur-2`→base, `--dur-3`→ampio, `--dur-4`→lungo,
  `--dur-pressione`→rapido, `--dur-scelta`→base, `--dur-pioggia`→lungo; `--curva`, `--curva-esce`, `--curva-scambia`
  →arrivo; `--curva-entra`→uscita; `--curva-molla`→enfasi. **Cambiano due valori**: `--dur-1` passa da 120 a 100 ms e
  `--dur-pressione` da 90 a 100 ms (una sola pressione); `--dur-scelta` da 260 a 200 ms (la carta del modo come la
  carta da gioco).
- Sulla TV la regola `html[data-schermo="tv"]` riscrive i sei token base (tv.css); gli alias seguono da soli.
- Con meno movimento: i quattro token dei movimenti a 0 (anche sulla TV, regola più forte), le scene restano ferme e
  più brevi; `tv.css` spegne ogni animazione CSS (`* { animation: none; transition: none }`), `base.css` porta a 0 le
  durate. Le scene sono in JavaScript e non si muovono: compaiono e spariscono.
- Nei CSS niente tempi scritti a mano e niente `ease`/`ease-out` generici (lo controlla una prova); unica eccezione i
  puntini di attesa dei pulsanti (`.carica`), che dicono «aspetta» e ora pulsano in opacità invece che con `clip-path`.

---

## 4. Coreografia per tipo di azione

Ogni riga dice che cosa si muove, come, in quanto, e perché. «Telefono» e «TV» sono lo stesso movimento con i tempi
della TV.

### 4.1 Scelta di una carta
- La carta si alza del 10% della sua altezza in `--dur-base`, `--curva-arrivo`; anello d'oro e ombra alta subito (non
  si animano: sono pittura). Sta sopra le vicine (`--z-carta-alzata`).
- Il momento cambia frase («Tocca di nuovo», «Scegli la presa») scivolando di 4 px, senza spegnersi.
- Sul tavolo le carte che quella carta prenderebbe hanno il contorno chiaro (`.bersaglio`) e i punti d'arrivo si
  accendono (gesti.js): la scelta dice subito **che cosa succederà**.

### 4.2 Più carte scelte (Burraco, Scala 40)
- Ogni carta scelta si alza come in 4.1 e in più ha il **segno di spunta** d'oro sul lato sinistro, sotto l'indice
  (che resta leggibile): è la striscia che resta in vista anche quando la carta successiva la copre (`cards.css`, solo in `.gioco-burraco` e `.gioco-scala-40`).
- Il pulsante dell'azione che diventa possibile («Cala», «Attacca», «Togli la scelta (N)») **sale al suo posto** in
  `--dur-base` quando compare o cambia (motion.js, L1): l'occhio va dove c'è la cosa da fare.

### 4.3 Carta giocata
- La carta vola dal suo posto (o da dove l'ha lasciata il dito) al tavolo in `--dur-ampio`, `--curva-arrivo`; la mano
  chiude il vuoto in `--dur-base`. La carta dell'altro parte dal suo posto (`.turno`). Prima le carte che fanno più
  strada. (M1, invariato.)

### 4.4 Presa
1. Il fotogramma della presa (ui.frames, 1500 ms; 2200 con la scopa) tiene in vista le carte prese, alzate e con il
   contorno d'oro, e la carta che le ha prese: si vede **che cosa** è stato preso.
2. Poi le carte prese restano un attimo (il 70% del tempo ferme e piene) e **volano verso chi prende** rimpicciolendo
   e svanendo, in `--dur-lungo`, `--curva-uscita`. Al telefono, quando prendi tu, vanno verso **i tuoi conti** nella
   barra. Le copie in volo stanno in uno strato fuori dalla pagina (`.movimento-strato`): il disegno successivo non le
   ferma più a metà.
3. Il conto di chi ha preso (le pillole) fa un **salto** sul posto (livello 1, §5).
4. Se dopo la mossa si danno le carte nuove (Scopa), nel fotogramma restano le mani di prima: le carte nuove arrivano
   **dopo** la presa (come già faceva il Rubamazzo).

### 4.5 Carte nuove (distribuzione, pescata, smazzata nuova)
- Entrano dalla direzione del mazzo a ondate di 40 ms, in `--dur-ampio`, prima quelle della mano. Ora anche dopo il
  riepilogo, quando prima non c'era nessuna carta.

### 4.6 Mossa non valida
- La carta ferma è velata da uno strato scuro (non più da un filtro). Toccata, fa un piccolo **«no» di lato** (5, 4,
  2 px a sinistra e a destra) in `--dur-ampio` e il **momento dice perché** (il vincolo che manda il tavolo, per
  esempio «Rispondi a coppe»), come prima. Nessuna mossa parte. Il gioco non applica regole: la carta è ferma perché
  non ha mosse in `st.legal`.

### 4.7 Conti e numeri (livello 1)
- Una pillola dei conti che cresce (o che compare) salta: 1 → 1,18 → 1 in `--dur-ampio`, `--curva-enfasi`. Vale per
  i conti della barra e per quelli ai posti degli altri, sul telefono e sulla TV.

### 4.8 Turno
- Quando il momento diventa «Tocca a te», il nastro fa un solo impulso (0,96 → 1,03 → 1, `--dur-ampio`); gli altri
  cambi di frase scivolano senza spegnersi. Il telefono vibra già per la tua mossa (main.js), non per il turno.

---

## 5. Gerarchia degli eventi: quattro livelli

| Livello | Forma | Dove | Quanto | Esempi |
|---|---|---|---|---|
| **1 · segno** | niente sopra: un movimento sul posto | dove cambia la cosa | un movimento (≤ `--dur-lungo`) | presa normale, carta pescata, scarto, attacco, conto che cresce, numero estratto, pulsante nuovo |
| **2 · etichetta** | pillola d'oro con il titolo (1-2 parole), chi, al più 3 carte piccole | **vicino a dove è successo** (al posto di chi l'ha fatto), mai sopra le carte | `--dur-etichetta` | settebello, napola, accusa del Tressette, mazzo rubato, burraco sporco o semipulito, pozzetto, apertura della Scala 40, ambo/terno/quaterna/cinquina, cucù, sette e mezzo, premi minori del Mercante |
| **3 · scena** | targa d'oro grande con lo spessore, alone chiaro che si apre e svanisce, chi, carte | nel **posto libero del tavolo** più vicino al centro | `--dur-scena` | SCOPA, burraco pulito, super burraco, burraco reale, chiusura (Burraco, Scala 40; «In mano!»), sette e mezzo reale, tombola (quando la partita continua), primo premio del Mercante |
| **4 · fine** | il pannello del risultato (M10) | il tavolo | resta | fine della partita in ogni gioco |

Regole comuni:
- **Una scena per volta, le altre in fila** (13/12/2026): se nello stesso disegno ci sono più eventi, si vede prima il
  più importante e gli altri aspettano il loro turno (al più 2 in coda; chi aspetta più di 4 s non si mostra più,
  perché una scena in ritardo sul gioco confonde). Prima il secondo si perdeva: il pozzetto preso al volo insieme al
  burraco, «Mazzo sigillato» insieme all'avvio della smazzata. Un tocco chiude la scena e svuota la coda; un'etichetta
  che arriva durante una targa di livello 3 aspetta invece di tagliarla.
- **La scena lascia il posto al gioco** (13/12/2026): la scena sceglie il suo posto quando parte; se nei disegni dopo
  sotto di lei arrivano carte, punti d'arrivo o cose con `data-evita` che prima non c'erano (la targa «Chiama Anna»
  posata sul tavolo vuoto, poi la prima carta giocata proprio lì), si chiude prima del tempo e passa alla coda
  (`scena.js`, `coperte()`; prova in `test/hub/scena.test.mjs`).
- **Al telefono con la TV** (trasmessa o collegata in modo TV) il livello si ferma a 2: la scena grande è sulla TV, il
  telefono non deve distrarre dalla mano.
- **L'evento che chiude la partita** non ha scena: c'è già la fine (livello 4).
- **Non ripartono**: ogni evento ha una chiave (gioco, smazzata, mossa); una chiave vista non riparte, anche se il
  tavolo si ridisegna; aprendo la pagina o ricollegandosi gli eventi già in vista si segnano come visti.
- **Per i lettori di schermo** la scena è nascosta: il momento (`aria-live`) dice già che cosa è successo.

### 5.1 Gli eventi di ogni gioco

| Gioco | Evento | Livello | Da dove si ricava | Stato |
|---|---|---|---|---|
| Scopa | Scopa! (con la carta) | 3 | `view.showMove.sweep` | fatto |
| Scopa | Settebello (con il sette di denari) | 2 | carte di `showMove` | fatto |
| Scopa | Primiera, carte, denari | 1 | riepilogo (`summary.winners`) | nel riepilogo, nessuna scena: capita a ogni smazzata |
| Scopa | Re bello (con il re di denari) | 2 | carte di `showMove`, con l'opzione `reBello` | fatto (13/12/2026) |
| Scopa | Napola | 2 | `summary.napola`, con l'opzione `napola` | fatto, nel riepilogo, accanto a chi l'ha fatta |
| Scopone | Scopa!, Settebello | 3, 2 | come la Scopa | fatto |
| Scopone | Napola (con 1-2-3 di denari, chi) | 2 | `summary.napola[coppia] > 0` (regola facoltativa) | fatto |
| Scopone | Napoleone | 4 | `summary.napoleone`: chiude la partita | la fine lo dice già |
| Scopone | Re bello | 1 | `summary.reBello`: capita a ogni smazzata | nel riepilogo |
| Briscola | carico, briscola che prende un carico | — | `lastTrick` non ha i punti né il tipo | richiesta (§10) |
| Briscola | Mazzo finito · Ultime 3 prese | 2 | mazzo vuoto | fatto (13/12/2026) |
| Briscola | Smazzata ad Anna, 60 pari | 3 / 2 | `summary` della smazzata | fatto, se la partita continua |
| Briscola | fine della partita | 4 | `status` | pannello della fine |
| Tressette | Accusa («Napoletana», «Tre assi», «Quattro tre»…) | 2 | `view.accuse` | fatto, al posto di chi accusa |
| Tressette | Busso, Striscio, Volo | 2 | segnale di chi esce | fatto (13/12/2026), al posto di chi esce |
| Tressette | ultima presa, fine smazzata | 1 / 3 | `summary.last`; «Smazzata ad Anna e Carla · +7 punti» | targhetta ferma «Ultima presa: 1 punto», scena a fine smazzata |
| Rubamazzo | Mazzo rubato (con la carta) | 2 | `showMove.ruba` | fatto |
| Burraco | Burraco pulito, super, reale | 3 | `meld.burraco` | fatto (il tipo lo dà il motore) |
| Burraco | Burraco semipulito, sporco | 2 | `meld.burraco` | fatto |
| Burraco | Pozzetto | 2 | `view.pozzetto[squadra]` | fatto |
| Burraco | Chiusura | 3 | `summary.reason === 'chiusura'` | fatto (se non chiude la partita) |
| Scala 40 | Apertura | 2 | `last.type === 'apri'` | fatto |
| Scala 40 | Chiusura, «In mano!» | 3 | `summary.closer`, `summary.inMano` | fatto (se non chiude la partita) |
| Sette e mezzo | Sette e mezzo! | 2 | `players[].state === 'settemezzo'` | fatto |
| Sette e mezzo | Sette e mezzo reale! | 3 | `players[].reale` | fatto |
| Cucù | Cucù! | 2 | `players[].shown` | fatto (alias `evento`) |
| Tombola | Ambo, Terno, Quaterna, Cinquina, Tombolino | 2 | `view.prizes` | fatto |
| Tombola | Tombola | 3 / 4 | `view.prizes` | scena se la partita continua (tombolino), altrimenti la fine |
| Mercante | premi minori | 2 | `view.prizes[].seat` | fatto |
| Mercante | primo premio | 3 / 4 | l'ultimo premio scoperto chiude la partita | di solito la fine |

Dal 13/12/2026 ogni gioco ha anche gli eventi della sua regia (avvio, ultimo giro, mazzo finito, banco che passa, carte
che si girano, «Stop!», «Venduta», «Liberi tutti»…): sono elencati gioco per gioco in §12.3, con il livello tra
parentesi.

---

## 6. Banner, notifiche, fogli, modali: un solo comportamento

| Cosa | Entra | Esce | Note |
|---|---|---|---|
| **Foglio** (menu «⋯», regole, modi, giochi, invita, nome) | dal bordo a cui appartiene: al telefono dal basso (100%), su schermi larghi di 1 rem; `--dur-ampio`, `--curva-arrivo`; lo sfondo si vela nello stesso tempo | scende verso lo stesso bordo in `--dur-base`, `--curva-uscita`; il velo si schiarisce insieme | **tutte** le chiusure passano da `chiudiPiano()` (menu-tavolo.js): X, sfondo, Esc, «Indietro» del telefono, conferma, voce del menu, modulo del nome, scelta del modo e del gioco. Se il foglio si riapre mentre scende, resta aperto. Con meno movimento chiude subito. Il cambio di pagina chiude tutto subito (non è un gesto sul foglio). |
| **Conferma** (dialogo) | come il foglio | come il foglio | `confermato()` ora scende anche lui |
| **Avviso in basso** (toast) | sale di 12 px e compare in `--dur-base` | scende e svanisce in `--dur-rapido` dopo 4 s | `role="status"`; con meno movimento compare e sparisce |
| **Barra d'errore e di rete** | dentro la pagina, sopra il tavolo | — | non si anima (compare dove serve, non deve distrarre) |
| **Momento / nastro** (il banner del turno) | non entra: c'è sempre, nello stesso posto | — | cambia frase scivolando 4 px (`--dur-base`); «Tocca a te» fa un impulso (§4.8) |
| **Scena** (§5) | livello 2 sale di 10 px in `--dur-base`; livello 3 cresce da 0,7 con `--curva-enfasi` in `--dur-ampio` | svanisce salendo di 6 px in `--dur-base`; un tocco la chiude in `--dur-rapido` | strato fisso sopra il tavolo e sotto fogli e avvisi (`--z-avviso`) |

---

## 7. Il componente delle scene (apps/hub/src/scena.js, scena.css)

- **Nel gioco**: `scena({ livello, titolo, sotto, carte, icona, chiave })` restituisce un segno nascosto
  (`<i class="scena-segno" hidden data-k="scena-…">`) da mettere **dentro l'elemento a cui l'evento appartiene** (il
  posto, il gioco calato, la mossa in mostra, il riepilogo). `evento(testo, chiave)` di `frasi.js` resta come alias di
  livello 2 (classe `.evento` in più). Il segno non ha `data-card`: motion.js e gesti.js non lo vedono.
- **Dopo ogni disegno** `main.js` chiama `dopoDisegno(app, { nuova, ridotta, spazio })`, subito dopo `morph` e
  **prima** del movimento (`play`): il posto si sceglie sulle posizioni finali delle carte, non su quelle di partenza
  del volo (con l'ordine inverso la scena finiva sopra la carta appena giocata). I segni con una chiave nuova
  diventano una scena (la più importante, `scegliScena`). `spazio` è la partita (`gioco:numero`), perché le chiavi dei
  giochi ripartono a ogni «Ancora». `nuova`: la schermata è appena stata creata, i segni si segnano come visti.
- **Forma, durata e posizione le decide il componente**: `tempi()` dai token; `scegliPosto()` prova i posti dentro il
  tavolo (`.tel-tavolo` o `.tv-tavolo`) a passi di 8 px in verticale e di 16 in orizzontale (sulla TV il posto libero è
  spesso di fianco alle carte) e sceglie quello che copre meno, con un peso: la mano 4, le carte del tavolo e i punti
  d'arrivo 1, i posti (pedina e nome) e i conti 0,3 (se un posto libero non c'è, meglio coprire un nome che una carta); a
  parità il più vicino al centro (livello 3) o a dove è successo (livello 2). Funzioni pure, provate in
  `test/hub/scena.test.mjs`.
- **Se non sta, si fa più piccola invece di coprire** (05/12, `formeDi()` e `scegliForma()`): le forme si provano dalla
  più grande, la targa (3), l'etichetta (2) vicino a dove è successo, l'etichetta senza le carte; vince la prima che
  trova un posto libero ed entra nel tavolo. La larghezza si misura con il titolo intero (`scrollWidth`): un titolo
  lungo che uscirebbe dalla targa («Burraco pulito» a 360 px) conta come non entrato. Se nessuna forma sta, quella che
  copre meno. Visto nei fotogrammi (L1, Chromium, 05/12): sul telefono di 360 px senza TV la «Scopa!» diventa
  etichetta vicino al tavolo; il «Settebello» a 360 px resta etichetta ma perde la carta; con la TV la targa resta sulla TV.
  Sui telefoni veri non ancora visto (L2).
- **Non blocca**: strato fisso fuori da `#app`; un `pointerdown` ovunque (in cattura, senza fermarlo) o Esc la chiude
  in `--dur-rapido` e il tocco prosegue alla carta o al pulsante.
- **Al più due elementi in movimento** (la targa e l'alone); niente filtri; le carte nella targa sono ferme.

---

## 8. Prestazioni e TV

- Solo `transform` e `opacity` (prova `movimento.test.mjs` sui CSS; prova e2e M su tutte le animazioni della pagina).
- Al più 12 elementi in movimento per aggiornamento (`MAX` di motion.js conta carte, prese in volo, conti e pulsanti;
  la scena ne aggiunge al più 2 nel suo strato).
- Nessun elemento con `filter` si anima: la carta ferma è velata da un `::after` scuro; la pioggia sta nel body.
- Niente animazioni infinite nel tavolo; l'unico ciclo è il «•••» dei pulsanti che aspettano la rete.
- La TV non mostra mai le mani (le scene usano solo carte pubbliche: la carta giocata, il settebello, l'asso-due-tre
  di denari della napola).
- Sulla TV tutti i tempi ×1,25; la scena di livello 3 è più grande (3,2 rem) e quella di livello 2 1,6 rem.
- Misure con la CPU rallentata ×4: §9.

---

## 9. Che cosa è stato fatto e provato

### 9.1 Commit (ramo `redesign/movimento`, da 0328b75)

| Commit | Che cosa |
|---|---|
| da75f80 | componente delle scene (`scena.js`, `scena.css`) |
| 72bc18b | token: quattro durate, due tempi delle scene, tre curve; i vecchi nomi come alias; TV ×1,25 |
| 9e154bb | motion.js e carte: la presa vola a chi prende, carte nuove dopo il riepilogo, salto dei conti, pulsanti che salgono, carta ferma velata che dice «no», spunta delle carte scelte |
| 571aae1 | fogli e conferme: una sola chiusura (`chiudiPiano`), avviso in basso che entra ed esce |
| 2131e5b | scene di Scopa, Scopone, Rubamazzo, Tressette |
| 6cc3297 | scene di Burraco, Scala 40, Sette e mezzo, Tombola, Mercante in rete |
| a7cf679 | Scopa: nel fotogramma della presa le carte in mano degli altri non vanno sotto zero (errore «Invalid count value: -1» trovato registrando) |
| 787bf48 | prova e2e M (hub-partita) con i token nuovi; le scene contate a parte |
| e3a64db | posto della scena: scelto prima del movimento, anche di fianco alle carte, con i pesi; spunta sotto l'indice |
| (questo) | questo documento |

### 9.2 Prove

- `npm test`: **619 prove: 618 verdi, 1 «da fare» (`test.todo` dei livelli del Burraco, c'era già), 0 rosse**.
  Nuove: `test/hub/scena.test.mjs` (11 prove: livelli, chiavi, segno, scelta della scena, tempi, posto in 6 casi) e in `test/hub/movimento.test.mjs` i token nuovi, gli alias, la regola di meno movimento, le
  righe della TV e una prova che nei CSS non restino tempi scritti a mano né `ease` (eccezione: i puntini).
- Dopo `npx vite build`, sulla build finale:
  - `hub-tavolo`: «OK: Gaming Hub, prova nel browser superata»;
  - `hub-giochi`: «OK: 11 giochi provati nel browser»;
  - `hub-gesti`: «OK: gesti sulle carte» (trascinamento con la CPU ×4: 121 quadri, mediana 16,7 ms, 95° 16,7 ms,
    oltre 25 ms: 1);
  - `hub-partita`: «837 controlli verdi, 0 rossi», «OK: hub-partita verde»; il passo M dice «14 animazioni, tempi 320,
    200, 480 ms; presa in vista 1501 ms» (il numero dei controlli cambia di poco da un giro all'altro: le partite sono
    casuali; un giro precedente, prima di e3a64db, ne aveva 840, tutti verdi).
- Dopo le prove `tools/e2e/out` è stato rimesso com'era (`git checkout -- tools/e2e/out && git clean -fdq tools/e2e/out`).
- Registrazione di 30 partite di Scopa e di Rubamazzo nel motore, disegnando ogni fotogramma anche con lo stato
  precedente «vecchio» (come quando la coda è piena): Scopa 11 664 fotogrammi, Rubamazzo 3 306, **0 errori** dopo a7cf679.

### 9.3 CPU rallentata ×4

Metodo: Chromium di Playwright, `Emulation.setCPUThrottlingRate 4` sul telefono (Pixel 7) e sulla TV (1920×1080), una
Scopa a due con un giocatore finto che cerca scope e settebello, 30 turni di Anna; per ogni azione si contano gli
intervalli fra i fotogrammi con `requestAnimationFrame` (500 ms dopo la scelta, 2,6 s dopo la mossa). In ogni casella:
intervallo massimo in ms (quadri oltre 50 ms) · quadri contati. Intervallo medio e 95° percentile sono 16,7-16,9 ms in
tutti i giri. «prima» è la build di 0328b75, «dopo» quella di questo ramo.

| Giro | Codice | Carico | Scelta | Mossa senza scena | Mossa con scena (telefono) | TV, ogni mossa | TV, mossa con scena |
|---|---|---|---|---|---|---|---|
| prima | prima | basso, primo giro | 16,8 (0) · 996 | 33,4 (0) · 4794 | 16,8 (0) · 156 | 33,4 (0) · 9356 | — |
| dopo | dopo (prima di e3a64db) | basso | 33,4 (0) · 1006 | 33,4 (0) · 4822 | 16,8 (0) · 465 | 33,4 (0) · 9356 | — |
| finale | dopo (finale) | ≈ 4,3 su 4 processori: altre prove nel browser | 16,8 (0) · 1007 | 83,4 (12) · 4787 | 16,8 (0) · 465 | 133,3 (8) · 9286 | — |
| prima-bis | prima | ≈ 2,8 | 16,8 (0) · 1017 | 33,4 (0) · 4656 | 33,3 (0) · 315 | 33,4 (0) · 9354 | — |
| finale-bis | dopo (finale) | ≈ 2,8 | 33,4 (0) · 1017 | 50 (0) · 4650 | 33,3 (0) · 316 | 149,9 (1) · 9334 | — |
| finale-ter | dopo (finale) | ≈ 1,9 | 16,8 (0) · 1008 | 33,4 (0) · 4797 | 16,8 (0) · 311 | 33,4 (0) · 9353 | 16,8 (0) · 312 |
| prima-ter | prima | ≈ 1,9-2,8 | 16,8 (0) · 993 | 33,3 (0) · 4799 | 16,8 (0) · 310 | 33,3 (0) · 9358 | 16,8 (0) · 312 |

Lettura: a 60 Hz il quadro è 16,7 ms; 33,4 ms è un quadro saltato. **A parità di carico prima e dopo si equivalgono**:
nessun quadro oltre 50 ms negli ultimi due giri, e sulla TV durante la scena (targa e alone) il massimo è 16,8 ms. I
quadri lenti dei giri «finale» e «finale-bis» sono venuti mentre sulla stessa macchina giravano altre prove nel
browser, e non durante le scene; anche un primo giro «prima» di 14 turni, fuori tabella, ne aveva avuti 4 (massimo
116,7 ms). Su un telefono o una TV veri i numeri saranno diversi: **non verificato**.

### 9.4 Viste nei fotogrammi [verificato]

- **Scopa al telefono con la TV**: «Scopa!» come etichetta (livello 2) accanto alla carta giocata, senza coprirla (il
  «Settebello» ne tocca l'angolo in basso a destra: in quella riga un posto libero largo abbastanza non c'è); sulla
  TV la targa grande (livello 3) con l'alone, di fianco alle carte; la presa resta in vista 1,5 s e poi vola al posto di
  chi prende (sulla TV) o ai conti (al telefono).
- **Scopa al telefono senza TV, 360×740**: la targa grande in alto; a quella larghezza un posto libero non c'è e copre
  il nome di Bruno e l'orlo delle carte prese (che stanno per andarsene), mai la mano.
- Prima della correzione la scena finiva **sopra la carta appena giocata** (il posto si sceglieva durante il volo) e
  sulla TV **sopra il posto di Anna** (si cercava solo in verticale): corretti in e3a64db, rivisti nei fotogrammi.
- **Burraco, più carte scelte** (412 e 360): ogni carta scelta si alza e ha la spunta d'oro sotto l'indice, che resta
  leggibile; «Cala» compare al suo posto quando la scelta diventa calabile.
- **Tressette, carta ferma**: le carte che non si possono giocare sono velate; toccata, la carta fa il «no» di lato e il
  momento dice «Devi rispondere a spade.».
- **Fogli**: il menu «⋯» sale in 320 ms e scende in 200 ms con il velo che si schiarisce.

### 9.5 Schermate (fuori dal repository, cartella temporanea della sessione)

- Prima: `/tmp/claude-0/s/579637445835/scratchpad/movimento/prima/` (412×915 e TV 1920×1080: fogli di provini
  `P-tel-*.png`, `P-tv-*.png`, schermate intere) e `…/movimento/prima-360/` (360×740).
- Dopo: `/tmp/claude-0/s/579637445835/scratchpad/movimento/dopo/` e `…/movimento/dopo-360/` (scene definitive:
  `dopo/P-tel-06-scopa.png`, `dopo/P-tv-06-scopa.png`, `dopo/P-tel-05-settebello.png`, `dopo-360/P-tel-05-scopa.png`;
  in `intermedie/` quelle fatte prima di e3a64db, con la scena nel posto sbagliato).
- Misure: `…/movimento/cpu-prima.json`, `…/movimento/cpu-dopo.json`, `cpu-*-bis.json`, `cpu-*-ter.json`.

---

## 10. Richieste ai motori (eventi che il motore non espone)

1. **Briscola · carico**: `lastTrick` ha solo carte e vincitore. Per la scena «Carico!» (una presa con asso o tre di un
   altro seme, o presa con la briscola) servono i punti della presa o un campo `carico` nella presa. Non lo calcola
   l'interfaccia (non applica regole).
2. **Scopa · napola e re bello**: fatte. Il motore della Scopa ha le due regole facoltative (`reBello`, `napola`, con
   le fonti in `games/scopa/rules.js`) e la regia le annuncia come nello Scopone (§5.1).
3. **Scopa e Scopone · primiera come evento**: il riepilogo dice chi vince la primiera (`summary.winners.primiera`):
   basta per il livello 1; nessuna richiesta, salvo il caso «primiera da 84» se si vuole una scena (da decidere).
4. **Tressette · cappotto** (tutte le prese): se il motore lo segnasse nel riepilogo, sarebbe una scena di livello 3.
5. **Cucù · carte che si scoprono**: la vista dà `shown` ma non l'ordine in cui si scoprono le carte; per farle
   girare una alla volta servirebbe l'ordine (oggi compaiono insieme, livello 1). Risolto senza richieste: l'ordine è
   `view.order` (il primo dopo il mazziere, il mazziere per ultimo).

---

## 11. Non fatto, dubbi, da verificare

- **Il tavolo che si ridispone nel fotogramma della presa** (§1.1 n. 7) resta: è del tavolo leggibile (11, caselle
  fisse), non del movimento.
- **Carte del Cucù che si girano**: fatte il 06/12/2026 (`games/cucu/ui.js` giroCarte e frames, `style.css` .cu-gira):
  mezzo giro con `rotateY` e `backface-visibility`, una dopo l'altra in ordine di gioco, l'ultima finita entro 2,8 s
  anche in 20, il riepilogo dopo; niente giro con meno movimento. Con l'opzione `girata` «Ognuno gira la sua» ognuno
  gira la sua dal telefono. Provate solo in Chromium di Playwright: da provare sulle TV vere, **DA VERIFICARE SU
  IPHONE** (`backface-visibility` e prospettiva in Safari).
- **iPhone**: Safari ha le Web Animations e `prefers-reduced-motion`; la chiusura con `pointerdown` in cattura e la
  scena fissa sopra il tavolo con la barra degli indirizzi che cambia altezza sono **DA VERIFICARE SU IPHONE**.
- **TV vere** (Chromium 94-108): provate solo in Chromium di Playwright a 1920×1080; `min()` nei CSS delle scene
  esiste da Chromium 79.
- **Scene viste nei fotogrammi solo per la Scopa** (scopa e settebello, telefono e TV) e per le carte del Burraco e del
  Tressette. Le scene di Scopone, Rubamazzo, accuse del Tressette, burraco/pozzetto/chiusura del Burraco, Scala 40,
  Sette e mezzo, Tombola e Mercante sono provate da `npm test` (componente) e attraversate da `hub-giochi` e
  `hub-partita`, che però non le controllano: **non viste a occhio**.
- **Meno movimento**: la prova e2e M controlla che non resti nessuna animazione con durata; la scena statica e breve
  (1,4 s, TV 1,75 s) non è stata guardata nei fotogrammi.
- **Telefono stretto senza TV** (360×740): la targa di livello 3 non trova un posto libero e copre il nome dell'altro
  giocatore e l'orlo delle carte prese (mai la mano); se dà fastidio, al telefono stretto si può scendere al livello 2
  anche senza TV (da decidere guardando un telefono vero).

---

## 12. La regia del tavolo (TV e computer, 13/12/2026)

Chi guarda la TV da tre metri deve capire in ogni momento **chi gioca, che cosa deve fare, in che fase si è e che cosa
è appena successo**, senza leggere paragrafi e senza che un'animazione copra quello che serve per giocare. La regia è
fatta di pochi strumenti comuni, usati da ogni gioco secondo le sue fasi; ogni elemento ha una funzione, niente è
messo per riempire. Le informazioni private (le mani) non arrivano mai sullo schermo comune: le scene mostrano solo
carte pubbliche (la carta giocata, quella chiamata, il settebello, le carte accusate).

### 12.1 Gli strumenti comuni

| Strumento | Che cosa dice | Dove | Regola |
|---|---|---|---|
| **Segno del turno** | chi deve giocare | il posto di chi è di turno | anello d'oro spesso e alone (tv.css, `.t-posto.turno` e ogni `[class*="-posto"].turno`), nome in oro; i giochi con posti propri (dama, scacchi, backgammon, domino, diecimila) usano lo stesso disegno |
| **Momento** (`ui.moment`) | chi + che cosa fare | la frase in basso al centro della TV, con la pedina | «Tocca ad Anna <small>cala o scarta</small>»: il `<small>` dice l'azione in 2-4 parole minuscole, senza punto; sulla TV ha un punto mediano davanti ed è un po' più piccolo |
| **Avanza** (`ui.avanza`) | a che punto è la partita | nella barra, accanto al nome del gioco | «smazzata 2», «presa 3 di 10», «Anna 1 · Bruno 0» (al meglio di 3), «30 nel mazzo», «12 di 90» |
| **Avvio** | che comincia una mano nuova e chi apre | una etichetta (livello 2) al centro del tavolo | «Smazzata 2 · Comincia Bruno» / «Mano 3 · Comincia Carla»; con una mano sola solo «Comincia Bruno»; sul telefono di chi comincia «Cominci tu» (`comincia()` di frasi.js); c'è finché nessuno ha mosso; chiave `<gioco>-avvio-<N>` |
| **Etichette** (livello 2) | un evento raro della mano | vicino a dove è successo | 1,2 s (TV ×1,25); al più 2 in coda |
| **Targhe** (livello 3) | un evento che cambia la partita | nel posto libero più vicino al centro | 1,8 s; mai sull'ultima mossa della partita (c'è la fine) |
| **Targhette ferme** | uno stato che dura | sul posto o accanto al mazzo | «In testa», «Ultima vita», «1 carta», «Ultima presa: 1 punto», «Mazziere» |
| **`data-evita`** | che cosa una scena non deve coprire | attributo sugli elementi del tavolo | dadi, numero estratto, tabellone, chiamata in corso, accuse, nastri, i pezzi su damiera e scacchiera, le pile del Backgammon, la fila del Domino; le carte, gli `h2/h3` e i `li` sono già protetti |
| **Disegno** (`scena({ disegno })`) | il pezzo di cui parla la scena, quando non è una carta | nella targa, al posto dell'icona | il pezzo della promozione negli Scacchi; solo un `<svg>` fisso disegnato dal gioco (scena.js scarta il resto), mai testo dei giocatori |

### 12.2 Le regole della regia

- **Una cosa per volta, la più importante prima**: gli eventi dello stesso disegno vanno in fila (§5), il più alto
  prima; chi aspetta più di 4 s non si mostra più.
- **Il gioco non aspetta la scena**: se una carta giocata finisce sotto la scena aperta, la scena si chiude prima del
  tempo (§5).
- **Niente scena per la mossa ordinaria** (la carta giocata, la presa normale, la pesca): basta il movimento (§4).
- **Lo stato lo dice il tavolo, l'evento lo dice la scena**: ciò che dura (chi è in testa, l'ultimo giro, chi ha una
  vita sola) è una targhetta ferma; ciò che succede una volta (la scopa, il burraco, il mazzo rubato) è una scena.
- **La prima partita aperta dal salotto mostra l'avvio** (main.js, `comincia`): prima la schermata nuova segnava
  come viste anche le scene della prima smazzata e «Mazzo sigillato».
- **Ogni regola CSS di disposizione nei giochi ha il nome del gioco**: `.tel.gioco-burraco.compatto …`, mai
  `.tel.compatto` da solo (una regola del Burraco spostava il nastro della Scala 40).
- **Le prove**: ogni frase nuova del momento e ogni campo nuovo della vista ha una prova in `test/games/<id>.test.mjs`;
  le scene in fila in `test/hub/scena.test.mjs`; il film della TV con `FILM=5 MOVES=60 node tools/e2e/hub-giochi.mjs
  <giochi>` (una schermata ogni 5 mosse, `film-<gioco>-NN.png`; `POSTI=n` per un altro numero di posti).


### 12.3 La regia di ogni gioco

Per ogni gioco: le fasi che lo schermo comune racconta, che cosa è sempre visibile, che cosa compare solo quando serve.
Gli eventi rari sono in §5.1; qui le scelte di regia. «Avvio» è l'etichetta di §12.1.

| Gioco | Sempre visibile | Frase del momento | Solo quando serve | Scelte e motivi |
|---|---|---|---|---|
| **Briscola** | mazzo con la briscola, prese, smazzate vinte nella barra («Anna 1 · Bruno 0», al meglio di 3/5) | «Tocca ad Anna», «Prende Bruno» | avvio con chi esce; «Mazzo finito · Ultime 3 prese» (2); «Smazzata ad Anna» (3) o «60 pari» (2) a fine smazzata | l'ultima presa della smazzata e della partita ora si vede (prima il riepilogo la copriva); niente «Carico!» né punti durante il gioco: la tradizione li tiene a memoria |
| **Briscola chiamata** | chi chiama, carta chiamata, briscola, punti da fare; targhetta «Mazziere» | «Tocca ad Anna · chiama o passa», «Tocca a Bruno · sceglie la briscola» | asta in grande al centro («Si chiama il re · di Bruno»); «Chiama Bruno · 61 punti da fare» (3); «Passano tutti · Si ridanno le carte» (2); «Chiamata riuscita / fallita» (3) | chiamante e compagno svelato con la stessa fascia; posti tutti alti uguali sulla TV; carte giocate più piccole perché la fila dei cinque posti non spinga le carte fuori dal tavolo |
| **Tressette** | striscia delle coppie, accuse ai posti, «presa N di 10» | «Tocca ad Anna», «Prende Bruno» | avvio; segnale «Busso / Striscio / Volo» (2) al posto di chi esce; «Ultima presa: 1 punto» ferma; «Monte finito» (in due); «Smazzata ad Anna e Carla · +7 punti» (3) | le accuse sono protette dalle scene (`data-evita`); «presa N di 10» conta la presa in vista, non quella dopo; sul telefono in quattro i tre posti in fila sono alti uguali (conti della coppia avversaria in riga) |
| **Scopa** | in quattro una striscia per coppia (scope, carte, punti) e ai posti solo i dorsi | «Anna prende 3 + 4 con il 7», «Scopa di Anna!» | avvio; «Carte nuove» e «Ultima mano» (2); «Re bello» (2, con l'opzione); «Napola» nel riepilogo | niente riga fissa dell'ultima presa (tolta dall'utente il 10/12); primiera, carte e denari solo nel riepilogo |
| **Scopone** | nei riquadri d'angolo segno e nomi della coppia (vanno a capo tra un nome e l'altro) | come la Scopa | avvio; «Ultimo giro» (2) quando ognuno ha una carta; «Re bello» (2) | stessa frase della presa della Scopa (`frasePresa` comune) |
| **Rubamazzo** | il mazzetto di ognuno grande con «12 carte»; «In testa» su chi ne ha di più; carte nel mazzo nella barra | «Tocca ad Anna», «Bruno ruba ad Anna» | avvio; «Mazzo rubato · 12 carte» (2); «Carte nuove», «Ultima mano» (2); a fine partita un fotogramma di 1,8 s «Le ultime 2 carte vanno a Bruno» | sulla TV il mazzo esce dal centro (il conto è nella barra) per dare altezza ai mazzetti; sei carte in tavola senza la giocata accanto stanno in fila senza coprirsi |
| **Burraco** | mazzo (lo chiamiamo così e non «tallone», scelta di Sergio del 19/12/2026), scarti, due pozzetti (anche sul telefono, piccoli), segno della coppia accanto ai nomi | «Tocca ad Anna · pesca o prende gli scarti», poi «· cala o scarta» | avvio «Mano N · Comincia Carla»; «Prende gli scarti · 7 carte» (2); «Ultimo giro» (2); «Pozzetto · al volo / con lo scarto» (2); «Nessuno ha pescato · Ora si pesca dal mazzo» (2) e la targhetta ferma «Ora si pesca» sul mazzo quando per un giro ognuno ha preso la carta scartata (lo stallo, variante di pagat: chi segue pesca); «Mazzo finito» o, con l’opzione «La mano finisce», «Nessuno ha pescato · per un giro» (2); targhetta «1 carta» | niente scena per ogni calata (si vede il gioco che cresce) |
| **Scala 40** | posti in fila tutti uguali (nome sulla prima riga, «Computer», carte, punti e «Mazziere» scritto sotto), tallone, pozzo | «Tocca ad Anna · cala o scarta» | avvio; «Prende dal pozzo» con la carta (2); «Prende il jolly» (2); «Si rimescola il pozzo» / «Ultimo giro» (2); «Esce Bruno» (2); targhetta «1 carta» | sulla TV il segno «Computer» va sotto il nome: accanto tagliava «Nonna Ada» e «Zio Pino» |
| **Sette e mezzo** | banco in alto, nota sui gettoni; per chi è di turno i punti delle carte scoperte («5 scoperti») | «Tocca ad Anna · carta o sta», «Tocca al banco · Anna» | «Il banco passa a Bruno» (2, a inizio mano); «Il banco sballa» (3) al posto dell'etichetta «Sballato»; «Ultima mano» nella barra | da 8 giocatori il posto di chi è di turno un po' più grande, verso l'interno del tavolo |
| **Cucù** | carte coperte in fila, vite, «Ultima vita» | «Tocca ad Anna · tiene o scambia» | «Scambia con Anna» (2); «Re dal mazzo», «Il mazziere ha il re» (2); «La più bassa · Anna» (3) dopo che le carte si sono girate; «Fuori», «Si rigioca» (2) | in una riga (3-4 giocatori) carta più grande; oltre 12 giocatori carta e scritte più grandi per chi sceglie e il vicino |
| **Trentuno** | mazzo, pozzo grande, vite, «Ultimo giro» fermo dopo la bussata, «Deve giocare» su chi manca | «Tocca ad Anna · pesca · ultimo giro» | «Prende dal pozzo» (2); «Mazzo finito» (2); alla fine le mani si girano posto per posto («Si girano le carte»), poi la vita persa | in quattro una riga sola |
| **Asino** | quale carta è l'asino e quante ne restano (barra), «Dà una carta» su chi offre | «Tocca ad Anna» | avvio «Comincia Anna»; «Salvo!» / «Salvi!» (2) prima di «Coppia!»; alla fine 2 s di tavolo con l'asino in evidenza prima del risultato | — |
| **Tombola** | tabellone dei 90, numero estratto in grande con «Prima: 8 7 50 1» sotto (solo TV), premi vinti, «N di 90» nella barra | «Estrae Anna», «Si gioca per l’ambo», «Manca un numero ad Anna <small>per l’ambo</small>» (al più 3 nomi, poi «e altri N») | scena del premio vicino al numero appena estratto (2; la tombola 3 con la coppa); «Manca 1» sui vicini | la vista dice solo **a chi** manca un numero (`vicini`), mai quale: lo calcola il tavolo, la prova lo confronta con tutti i numeri rimasti; la frase lunga sulla TV va a capo entro il 60% dello schermo per non coprire «Impronta»; il numero uscito e il tabellone dei 90 sono protetti dalle scene (`data-evita`, 13/12): il premio si posa sul panno libero o, al più, sul bordo dell'elenco «Mancano alla tombola» |
| **Mercante in rete** | lotto all'asta e offerta più alta, carte vendute ai posti, premi coperti | «Sceglie Anna <small>che cosa vendere</small>», «Fate le offerte dal telefono», «Offre di più Bruno <small>5 gettoni</small>», «Estrae Anna» | «Venduta» / «Vendute» con il martelletto (2); «Si estrae» (3); «Persa» nel posto di chi perde la carta (2); «Di nessuno · 14 gettoni passano al prossimo premio» (2) | il centro del tavolo non ripete più quello che dice la frase in basso; sul telefono del mercante «Aggiudica a Bruno» va su due righe con il prezzo sotto |
| **Gioco dell'oca** | tabellone con le pedine, dadi con la somma («= 12»), ultima casella detta in due righe al più | «Tocca a Carla <small>Bruno salta il turno</small>» | una scena per tiro sulla pedina di chi ha tirato, la più importante: arrivo (3), «Scheletro!» (3), pozzo e prigione, «Scambio», locanda, labirinto e ponte, «Oltre la 63», «6 e 3», «Oca!»; «Liberi tutti» (2) | la pedina di turno salta una volta, mai mentre le pedine camminano; i dadi più piccoli (10vh) per lasciare posto alla frase |
| **Quiz** | domanda, risposte, chi ha già risposto (senza dire che cosa) | «Rispondete dal telefono <small>3 di 6</small>», «Manca Bruno <small>5 di 6</small>» | per 900 ms «Tutti hanno risposto» o «Domanda chiusa», poi la risposta giusta con le pedine di chi l'ha scelta e la classifica breve con «+1»; «Tutti giusti!», «Nessuno!», «Ultima domanda» (2) | il fotogramma di attesa tiene il punteggio di prima, così nessun telefono svela la risposta prima della TV; niente conto alla rovescia |
| **Mimi** | squadre e punti, tempo che scorre, parole indovinate (le ultime 6, poi «e altre N») e passi | «Tocca ad Anna <small>dà il via dal telefono</small>», «Indovinano i Gialli <small>a voce</small>» | prima del turno «Mima Anna · per i Gialli» in grande; negli ultimi 10 s un solo battito del tempo | la parola da mimare non arriva mai sulla TV né sui telefoni degli altri; il battito non parte con «riduci movimento»; corretto «Vincono gli Azzurri» |
| **Nomi, cose, città** | lettera (protetta dalle scene), categorie, chi ha consegnato | «Si consegna <small>mancano 2</small>», «Prossima lettera: decide Anna» | «Stop! · Ha finito Bruno» (3); «Manche 2» / «Ultima manche» (2); nel confronto le schede in ordine di punti con il perché («l’unica valida», «diversa», «uguale»); «Non vale» (2); classifica breve a fine manche | le risposte si vedono solo nel confronto, dopo la consegna; sul telefono le righe restano nell'ordine dei posti |
| **Dama** | damiera grande al centro, i due giocatori ai lati (chi è sopra in alto, chi è sotto in basso), pezzi presi in fila nel riquadro | «Tocca a Bruno», «Tocca a Bruno <small>deve prendere</small>» | «Presa doppia», «Presa tripla», «Presa di N» (2); «Dama!» con la pedina coronata (2); «Offre patta» ferma; il pezzo preso svanisce una volta nella sua casella, con la corona se era una dama; nella fila dei pezzi presi prima le dame, con la corona | la corona da sola resta di chi decide: «Dama!» ha la sua icona, la pedina con la corona come sulla damiera; la vista conta le dame prese (`presiDame`, e `last.presiDama` per ogni pezzo preso); i pezzi sulla damiera sono protetti dalle scene (`data-evita`) |
| **Scacchi** | scacchiera grande, giocatori ai lati, pezzi presi; sulla TV l'ultima mossa a parole accanto alla notazione («Cavallo in f3 · Cf3») | «Tocca a Bruno», «Tocca a Bruno <small>è sotto scacco</small>» | «Scacco!» (2) a chi è sotto scacco; «Arrocco», «Promozione a donna» con il disegno del pezzo nuovo, del colore di chi ha mosso, «Presa al varco» (2) a chi muove; il motivo della fine in grande («Scacco matto», «Stallo») | niente valutazioni, vantaggio di materiale o mosse suggerite; per un pedone che avanza basta «Pedone in g3» (la notazione uguale si nasconde); i pezzi sulla scacchiera sono protetti dalle scene (`data-evita`: la promozione copriva un pedone in g2); il disegno passa da `scena({ disegno })`, solo un `<svg>` fisso del gioco |
| **Backgammon** | tavoliere grande, riquadri ai lati con dadi, passi che mancano e pedine uscite («Uscite 14 di 15») | «Si lancia un dado a testa», «Tocca ad Anna <small>lancia i dadi</small>», «<small>muove</small>», «<small>rientra dalla barra</small>», «<small>non può muovere</small>» | «Comincia Bruno» (2); «Doppio 6», «Colpita!», «Non può muovere» (2); «Gammon!» / «Backgammon!» (3) se l'incontro continua; i dadi rotolano una volta per lancio e restano spenti con le mosse segnate fino al lancio dopo | i dadi e le pile di pedine sono protetti dalle scene (`data-evita`; una punta vuota resta libera): «Doppio 6» si posa accanto e non sopra; «Non può muovere» appena i dadi si fermano, sulla TV e sui telefoni degli altri (la vista ha `bloccato`: dadi da giocare e nessuna mossa valida, calcolato da tavoliere e dadi che tutti vedono); chi è bloccato lo legge già sul suo telefono, con «Passo» |
| **Domino** | fila delle tessere che si stringe con la lunghezza (cinque misure), i due estremi aperti in grande, posti in una riga; sulla TV da 14 tessere la fila va su due righe come un testo (estremo sinistro all'inizio della prima, destro alla fine della seconda), con le tessere a 10,5vh invece di 8,5 e 6,5 | «Tocca ad Anna» | «Passo», «Pesca», «Ultima tessera» (2) al posto; «Domino!» o «Gioco bloccato» (3) a fine mano | sul telefono le tessere non coprono più il posto di chi è in alto e da 14 tessere non scendono sotto 8vw (vanno a capo); la fila e l'esito della mano sono protetti dalle scene |
| **Diecimila** | dadi grandi, «Nel turno» fisso accanto, posti con il totale e una barra verso il traguardo | «Tocca a Bruno <small>lancia</small>», «<small>sceglie i dadi</small>», «<small>rilancia o si ferma</small>», «<small>deve rilanciare: per entrare servono 500</small>» | mentre si sceglie, anello d'oro sui dadi che fanno punti (dalle mosse valide, mai una somma); «Niente punti · Bruno perde 350» (3); «+350» (2); «Bruno entra» (2); «Ultimo giro» (3) | niente probabilità né consigli; i dadi rotolano solo quando si lanciano, non quando si mettono da parte |
| **Solitario** | sulla TV tallone, pozzo e basi in una colonna a sinistra, le sette colonne accanto, carte di tre misure secondo la colonna più lunga | «12 carte su 52 sulle basi <small>24 carte nel tallone</small>», «<small>tallone finito</small>», «passaggio 2 di 3» | «Cuori completi» (2) nella base; «Ultimo passaggio» (2) nel tallone; anello d'oro una volta sulle carte appena mosse | la vista ha l'ultima mossa (`last`) solo con carte scoperte; a fine partita la nota dice perché («Non ci sono più mosse», «Anna ha chiuso la partita») |

### 12.4 Non fatto e da verificare (regia)

- **Guardata solo nei browser di prova**: film della TV a 1920×1080 con `FILM`, giri di prova a 390, 360 e 1280, e dal
  13/12 anche con i telefoni in WebKit come un iPhone 13 e la TV in Chromium 94 (`tools/e2e/lib/motori.mjs`,
  `docs/qa/prova-su-telefoni-e-tv.md`). Niente TV vere né telefoni veri. Il battito del tempo di Mimi (Web Animations)
  va in WebKit 26.6 (un impulso solo, il numero rosso): **DA VERIFICARE SU IPHONE** vero.
- **Scene in coda con il gioco veloce**: nelle prove automatiche le mosse arrivano ogni 400 ms e una scena può
  comparire una o due mosse dopo il suo evento (per esempio «Quaterna» mentre è già uscito un altro numero). Con i
  tempi di una partita vera la coda si svuota prima; chi aspetta più di 4 s non si mostra.
- **Scene sul riquadro del giocatore**: sulla TV di Scacchi e Dama un'etichetta lunga («Promozione a donna») non
  entra nel panno libero di fianco alla scacchiera e copre per 2 secondi la riga del riquadro che dice la stessa
  mossa a parole; i pezzi e i dadi non li copre più.
- **Giro di prova senza nome**: chi non ha scritto un nome gioca come «Tu»; le scene che dicono un nome lo trattano
  come un nome qualsiasi, salvo l'avvio («Cominci tu»).
