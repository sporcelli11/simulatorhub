# Rinnovo dei giochi di Natale · incarico di chi realizza (22/12/2026)

Un agente per gioco. Realizza **solo** le proposte APPROVED e APPROVED WITH CHANGES del proprio gioco in `decisioni.md`
(le modifiche scritte lì valgono più del rapporto). Le specifiche sono nel rapporto `giochi/<id>.md`: numeri, tempi e
criteri di accettazione. Le P0 prima, poi le P1. Se una proposta non regge alla prova, ci si ferma e lo si dice.

## Che cosa si può toccare
- `games/<id>/` (tutto), `test/games/<id>*.test.mjs`, e la **sola voce del proprio gioco** in `games/guide.js`,
  `games/catalog.js`, `games/prove.js`, `games/carte-date.js`, `apps/hub/src/arene.js`, `apps/hub/src/arene.css`.
  In quei file comuni si fanno modifiche piccole con lo strumento Edit (mai riscrivere il file: altri ci lavorano adesso).
- **Tutto il resto è del responsabile**: `table.js`, `main.js`, `tv.js/.css`, `partita.js/.css`, `scena.js`, `motion.js`,
  `frasi.js`, `figurine.js/.css`, `suoni.js`, `fuoco.js`, `regole.js`, `hub.css`. Se serve qualcosa lì, si descrive nel
  resoconto con il codice proposto, e intanto si trova una strada dentro il gioco.
- Niente `git` che scrive (commit, stash, checkout, reset), niente `vite build`, niente `npm run testi:estrai`, niente
  `npm test` intero, niente bacheca, niente dipendenze nuove, niente file in `/tmp` fuori dalla propria cartella.

## Pezzi comuni pronti
- `rules.automatica(state)` → `{ seat, action, ms, chiave?, fisso?, conPersone? }`: il tavolo fa la mossa da solo. `chiave`
  nuova = il tempo riparte; `fisso` = tempo di gioco (non raddoppia con «calmo», e telefoni e TV ricevono
  `st.table.orologio`); `conPersone` = aspetta se tutti i telefoni sono scollegati. Prove: `test/table/orologio.test.mjs`.
- `apps/hub/src/orologio-tavolo.js`: `tempoTavolo(st)` e gli attributi `data-orologio`, `data-poco`, `data-orologio-n`.
- `rules.giroComputer(state)` (numero): da quale posto cominciano i computer nelle fasi senza turno; `rules.pensa(state)`.
- `rules.aParte(action, state)` → true: mossa fuori dal giro (un dito che si sposta, un tifo, un pronostico): non dà altro
  tempo a chi gioca e non rimanda il computer.
- `rules.pausa(state)`: per quanto resta in vista l'ultima mossa prima che giochi il computer o parta `automatica`.
- `ui.frames(prev, next)`: stati intermedi (la suspense prima della fine). Lo stato vero non cambia mai.
- `scena()/evento()`, `targhetta`, `conta`, `chiFa`, `unaVolta`, `figurinaUnaVolta`, `arena`, `coppaFine`; `data-evita`
  su ciò che una scritta non deve coprire.
- Nomi di `data-act` già usati dall'app (non riusarli): `grep "case '" apps/hub/src/main.js`. Uno di questi, «tempo»,
  bloccava i Mimi.

## Regole di qualità
- **Privacy**: niente carte, parole o risposte altrui in una vista, nemmeno di nascosto in un attributo, in una classe o
  nella durata di un'animazione. Una prova per ogni dato nuovo.
- **Partite già cominciate**: lo stato salvato prima dell'aggiornamento non ha i campi nuovi. `legal`, `view`, `status`,
  `automatica` e `ui` devono reggerlo (`s.nuovo ?? valore`). Le opzioni nuove hanno come predefinito il comportamento di
  oggi, tranne le correzioni decise.
- **CSS**: Chromium 94 (niente nesting, `:has`, `color-mix`, container query, `inset` va bene). Nei `@keyframes` solo
  `transform`, `opacity`, `visibility`; durate dai token (`--dur-…`), niente `infinite`, niente `ease`. Regole con il nome
  del gioco (`.tv.gioco-<id>`, `.tel.gioco-<id>`, prefisso del gioco). Con meno movimento tutto si vede subito.
- **TV**: pochissimo testo, cose enormi, si legge da 3 metri (mai sotto 32 px a 1080p per ciò che serve). **Telefono** a
  360×640 e 390×844: niente che scorre in orizzontale, tocchi da almeno 44 px, niente grandi vuoti.
- **Testi** (skill `scrittura-desco`): italiano semplice, frasi intere, mai denaro, scommesse, vincite, premi veri.
- Disegni originali in SVG o CSS. Niente marchi, niente personaggi altrui.
- I commenti dicono il perché, in italiano, come nel resto del codice. Il codice morto si toglie.

## Come si prova
- `node --test test/games/<id>*.test.mjs` e, se si toccano CSS o interfaccia, `test/hub/movimento.test.mjs`,
  `test/hub/arene.test.mjs`, `test/hub/gesti-giochi.test.mjs`, `test/hub/prova.test.mjs`, `test/table/sigillo.test.mjs`.
  Se cade una prova di un altro gioco, è di un altro agente: non toccarla.
- **Guardare**: `node tools/qa/foto-viste.mjs <id> --posti 3,8 --schermi tv,tel360,tel390 --mosse 4,12 --out <cartella nello scratchpad>`
  (senza server né build; `--quando`, `--ms`, `--posto`, `--opzioni`, `--seme`). Aprire le immagini con Read e correggere
  finché sono belle davvero: è un prodotto, non una prova di compilazione. Pochi posti e il massimo.
- Prove nuove per ogni regola nuova, per ogni criterio di accettazione che si può controllare e per la privacy.

## Alla fine
1. In `docs/gaming-hub/rinnovo/giochi/<id>.md` una sezione finale `## Realizzato (22/12/2026)`: che cosa c'è adesso
   (regole, TV, telefono, tempi, opzioni), che cosa non è stato fatto e perché, che cosa non è verificato. Al massimo 45 righe.
2. Resoconto al responsabile, al massimo 35 righe: fatto, non fatto, richieste sui file comuni (con il codice), prove
   lanciate con i numeri, percorsi delle foto migliori (TV e telefono), dubbi. Senza abbellire.
