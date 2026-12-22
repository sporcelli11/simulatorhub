# 10 · Gesti sulle carte: si trascina o si tocca la carta, niente pulsanti

Richiesta dell'utente del 04/12/2026 (G11 in `docs/DECISIONI.md`):

> «Trattandosi di carte, secondo me devi prevedere che molte delle azioni sulle carte siano di trascinamento oppure di
> touch. Non affidarti a pulsanti che indichino i tocchi che magari possono essere abbastanza scomodi o meno usuali.»

Sostituisce quanto scritto prima: 00 §9 e §11 («niente trascinamento»), 03 §3 («tocco per scegliere, secondo tocco **o
pulsante** per giocare») e 03 §6 («niente trascinamento obbligatorio»). Resta valido il resto di 03: la carta che non si
può giocare si spiega al tocco, il tavolo dice quali mosse sono valide, l'interfaccia non applica regole.

## 1. La regola

1. **Ogni mossa che riguarda una carta si fa sulla carta**: si trascina dove deve andare, oppure si tocca. Il punto
   d'arrivo (il tavolo, una carta da prendere, una combinazione, il pozzo, il posto di un altro giocatore) si tocca o ci
   si lascia cadere la carta. Niente pulsanti con scritto «Gioca», «Prendi», «Cala», «Attacca», «Scarta», «Pesca»,
   «Scambio».
2. **Il tocco resta sempre**, e fa la stessa cosa del trascinamento. Serve a chi non trascina, al telecomando e alla
   tastiera, ed è richiesto dall'accessibilità (WCAG 2.2, 2.5.7: ogni trascinamento ha un'alternativa a un solo tocco).
3. **Un tocco gioca** quando la carta ha una sola mossa valida (com'è oggi, `conferma()` di `frasi.js`: «Un tocco» di
   base, «Due tocchi» dal menu «⋯»). Con più mosse la carta si alza e **si accendono i punti d'arrivo**: si tocca quello
   giusto o ci si trascina la carta.
4. **Restano pulsanti solo le scelte che non sono una carta che si muove**: ordina la mano, dai le carte, prossima mano,
   le puntate in gettoni, l'asta del Mercante, «Sto» e «Chiudi» del Sette e mezzo, le accuse del Tressette. Anche questi
   con icona e al massimo due parole (09 §2).
5. **Niente testo per spiegare il gesto.** La prima volta che serve, una mano disegnata mostra il gesto una volta sola
   (movimento di 09 §6, spento con `prefers-reduced-motion`); poi mai più (`desco.aiuto.trascina`).

## 2. Come si comporta il trascinamento (uguale in tutti i giochi)

- **Pointer Events** con `setPointerCapture`, non il drag-and-drop HTML5 (sul telefono non funziona bene). Vale per
  dito, mouse e penna.
- **Si parte dopo 8 px** di spostamento. La mano che scorre in orizzontale (Burraco, Scala 40: fino a 14 carte) continua
  a scorrere: il trascinamento parte solo se lo spostamento è soprattutto verso l'alto (`touch-action: pan-x` sulle
  carte della mano).
- **La carta segue il dito**, un po' più grande e inclinata, con l'ombra; muove solo `transform` (niente layout a ogni
  movimento, un aggiornamento per `requestAnimationFrame`). Con più carte alzate (combinazioni) si trascinano tutte
  insieme a ventaglio.
- **I punti d'arrivo validi si accendono** appena la carta parte (bordo oro di 09); quello sotto il dito si ingrandisce
  un poco. Quelli non validi restano spenti.
- **Lasciata su un punto valido**: la mossa parte (`conn.send`), vibrazione breve (`navigator.vibrate`, solo Android), la
  carta vola al suo posto con l'animazione di `motion.js` partendo **da dove l'ha lasciata il dito**.
- **Lasciata altrove**: torna in mano volando (260 ms), nessuna mossa, nessun messaggio.
- **Lancio verso l'alto** (velocità sopra soglia, nei giochi a prese e di presa): vale come lasciarla sul tavolo.
- **Durante il trascinamento non arriva niente che sposti la mano**: un aggiornamento del tavolo che arriva a metà gesto
  si applica quando il dito si alza. Se nel frattempo la mossa non è più valida (per esempio il turno è scaduto),
  la carta torna in mano.

## 3. Il contratto con i giochi (`apps/hub/src/gesti.js`)

Il gioco continua a non applicare regole: tutto si ricava da `st.legal`.

- I punti d'arrivo sono elementi con `data-drop="<chiave>"` disegnati da `table()` o `hand()` del gioco (il tavolo, una
  carta in tavola, una combinazione, il pozzo, il mazzo, il posto di un giocatore).
- `ui.bersagli(st, carte)` → l'elenco delle chiavi `data-drop` valide per le carte alzate o trascinate (dalle mosse in
  `st.legal`). Il livello dei gesti accende quelle.
- `ui.lascia(st, carte, chiave, sel)` → `{ action, sel }` come `tap()`, oppure `{ sel }` se serve ancora una scelta
  (vedi Scopa §4), oppure `null` (la carta torna in mano).
- Toccare un `data-drop` acceso con carte alzate = lasciarle lì (stessa funzione).
- Un gioco senza `bersagli`/`lascia` continua a funzionare solo con il tocco (`tap()`): nessun gioco si rompe a metà
  lavoro.
- Prove: per ogni gioco, prove `node:test` di `bersagli` e `lascia` su viste vere (tutte le mosse di `st.legal`
  raggiungibili con un gesto); nel browser, una partita intera giocata **solo trascinando** e una **solo toccando**.

## 4. Gioco per gioco

| Gioco | Trascinare / toccare | Pulsanti che spariscono | Restano |
|---|---|---|---|
| Briscola | La carta sul tavolo (o lancio in alto); un tocco la gioca | nessuno (non ne aveva) | — |
| Tressette | La carta sul tavolo; un tocco la gioca. I segnali (busso, striscio, volo) sono tre gettoni con icona attorno alla carta alzata: si trascina la carta sul gettone, o lo si tocca | «Gioca», «Busso», «Striscio», «Volo» come pulsanti di testo | Accuse (chip con icona e punti) |
| Scopa, Scopone | La carta **sulla carta in tavola** da prendere. Se le prese possibili sono più di una e la carta lasciata le distingue, si prende quella; se no si accendono i gruppi possibili e si tocca il gruppo. Lasciata sul tavolo vuoto, se non si può prendere niente, la carta si posa | «Prendi …», «Lasciala» | — |
| Rubamazzo | La carta sulla carta in tavola da prendere, oppure **sul mazzetto dell'avversario** per rubarlo; sul tavolo vuoto si posa | i pulsanti di scelta | — |
| Burraco | Pesca: il mazzo si trascina in mano o si tocca; gli scarti si trascinano in mano o si toccano. Calare: si alzano le carte (tocco) e si trascinano sullo spazio vuoto «+» del proprio tavolo; attaccare: sulla combinazione; scartare: una carta sul pozzo | «Pesca», «Prendi gli scarti», «Cala», «Attacca», «Scarta», «Togli la scelta» | Ordina per seme/valore (icona), «Dai le carte» |
| Scala 40 | Come il Burraco: mazzo e pozzo, carte alzate sullo spazio «+» (apertura o preparazione), sulla combinazione per attaccare, sul jolly della combinazione per prenderlo, sul pozzo per scartare (e chiudere) | «Pesca», «Prendi …», «Apri», «Cala», «Attacca», «Prendi il jolly», «Scarta», «Togli» | «Dai le carte», «Classifica» |
| Cucù | La propria carta **sul posto del vicino** per scambiarla; un tocco sulla carta per tenerla; il mazziere trascina dal mazzo. Con «Ognuno gira la sua» (opzione `girata`), a fine mano la propria carta si tocca, si trascina **sul tavolo** o si lancia in alto per girarla | «Scambio con …», «Tengo», «Dal mazzo» (la girata non ha mai avuto un pulsante) | «Prossima mano»; «Gira tutte» per chi fa le mosse di servizio (le carte di chi non c'è) |
| Sette e mezzo | «Carta»: si trascina dal mazzo o si tocca il mazzo (dal 22/12/2026 c'è di nuovo anche il pulsante, come nel Cucù) | – | Puntate (gettoni), «Sto», «Chiudi» |
| Mercante in rete | Vendere: la propria carta sul banco; ritirarla: dal banco in mano | i pulsanti delle carte | Asta, lotti, prezzi (sono gettoni, non carte che si muovono) |
| Tombola | Si tocca il numero sulla cartella | — | «Estrai» del banco |

## 5. Ordine del lavoro

1. **G1 · Livello dei gesti** (`gesti.js`, il gancio in `main.js` accanto a `data-play`, uno stile proprio
   `gesti.css`): trascinamento, punti d'arrivo accesi, ritorno in mano, lancio, tocco sui punti d'arrivo, la mano
   disegnata la prima volta. Prove della logica pura (soglie, direzione, scelta del bersaglio sotto il dito) e un gioco
   finto nel browser.
2. **G2 · Giochi a prese e di presa**: Briscola, Tressette, Scopa, Scopone, Rubamazzo.
3. **G3 · Giochi con combinazioni e gli altri**: Burraco, Scala 40, Cucù, Sette e mezzo, Mercante in rete.
4. **Verifica**: le prove di §3 per ogni gioco; tocchi contati di nuovo (08 §8); parole per schermata (09 §2);
   prestazioni: il trascinamento non scende sotto i 60 fps su un telefono Android medio simulato (CPU ×4 in Chromium).

Non verificato finché non lo prova l'utente: telefoni veri, Android e soprattutto iPhone (DA VERIFICARE SU IPHONE:
Safari e lo scorrimento della pagina durante il trascinamento).
