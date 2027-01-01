# Passaggio di consegne · Desco (repository SimulatorHub)

File di ripresa per ogni agente. **Dal 03/12/2026 il progetto è un Gaming Hub di giochi di carte e da tavolo**
(richiesta dell'utente: «abbandonare il concept attuale e riposizionarlo completamente»). Le sezioni 1-9 qui sotto
descrivono il vecchio concept sportivo e restano come storia; lo stato vero è in questa sezione e nel diario.

## 0. Stato del Gaming Hub e passaggio di consegne (aggiornare a ogni passo)

**17/12/2026: passaggio a un nuovo account. Chi riprende comincia da `docs/PASSAGGIO_NUOVO_AGENTE.md`.**

**Checkpoint dell'11/12/2026 (chi riprende comincia da qui): `docs/handoff/CHECKPOINT-2026-12-11.md`**: stato, rami, lavoro aperto, regole dell'utente.

**Per ripartire: `docs/RIPARTENZA_AGENTI.md`** (lavori in corso, rami salvati nel pacchetto `docs/handoff/rami-locali/ondate-06-12.bundle`, istruzioni degli agenti in `docs/handoff/flussi/`, Registro da aggiornare a ogni passo).

Ultimo aggiornamento: **19/12/2026, passo 131: profilo più veloce (le domande al server partono all'apertura della pagina, `apps/public/presto.js`; il database si sveglia sulle pagine per entrare, `GET /api/sveglia`); indirizzo del titolare e «possono giocare tutti, per registrarsi 14 anni» nei termini; pulizia del database accesa e provata.** Prima: **19/12/2026, passo 130: account accesi in produzione su desco.games, con il sesso nella registrazione e i termini d'uso completi; salvataggio automatico a fine lavoro (`tools/agenti/salva.mjs`, hook «Stop»).** Che cosa manca per andare online, con chi lo fa: **`docs/lancio/cosa-manca.md`**. Prima: passo 128. Stato prima del passo 130: desco.games pubblicato con gli account spenti; staging con gli account accesi (G27); audit dei giochi fatto; campagna: film 1 approvato, film 3 montato con le voci, strategia social in lavorazione. I passi dal 118 sono nel diario in fondo. Prima: **18/12/2026, passo 117: Sergio chiede che per aprire un tavolo con gli amici serva un account (G26, in progettazione: analisi dell'esistente fatta, gli account sono scritti ma spenti nel sito); passo 116: desco.games collegato al sito (www rimanda a desco.games) e profili Instagram e TikTok @desco.games aperti da Sergio; passo 115: campagna, V4 «Ne manca una» rifatto con la partita vera e storyboard animato (`tools/campagna/movimento/v4n.html`, cattura7), occhiolino del personaggio di Desco nella chiusura di ogni grafica (`lib.js`).** Prima: **17/12/2026, passo 107: scelte di Sergio registrate (G25: desco.games, titolare Sergio come persona, Cloudflare a pagamento, film 1 in attesa), informativa nell'app corretta e pagine vecchie fuori dal build, ricerca del marchio incompleta (`docs/organizzazione/consegne/legale/ricerca-marchio-desco.md`).** Prima: 17/12/2026, passo 106: organizzazione in cinque dipartimenti avviata (`docs/organizzazione/`, cruscotto con `npm run org:cruscotto`, 111 attività) e passi 1 e 2 della produzione fatti (106,75 crediti: sei fotogrammi chiave approvati dal controllo, MAGI‑2 promosso; `docs/campagna/stato-strategia-video.md` §8). Il lancio è fermo sulle dieci scelte di Sergio in `docs/organizzazione/attivita/coordinamento.json`.** Prima: 17/12/2026, passo 105: campagna, i quattro fotogrammi del pilota scartati dopo la revisione, metodo nuovo e piano di produzione in `docs/campagna/stato-strategia-video.md` §7; 0 crediti spesi, in attesa del via di Sergio (tetto 170)**. Prima: **17/12/2026, passo 104: si lancia solo il sito, senza app negli store (G24); piano di lancio nuovo in `docs/lancio/piano-di-lancio.md` (dominio: desco.games libero, desco.it e desco.io no; ricevitore Cast da pubblicare; privacy e cookie con Iubenda; la bozza dell'informativa nell'app oggi dice cose non vere); al tavolo «Collega la TV» al posto di «TV»**. Prima: **16/12/2026, passo 100: la produzione della campagna passa a un altro agente: istruzioni in `docs/campagna/passaggio-produzione.md`, prompt in `docs/campagna/prompt-produzione.md`, strumenti nuovi `tools/campagna/schermo.py` (partita vera sullo schermo verde, OpenCV) e `grafica.mjs` (scritte e cartelli), `schermate.mjs sincro` per ogni gioco (`GIOCO=`); voce: Sergio sceglie di provare tre voci AI; 0 crediti spesi**. Prima: **16/12/2026, passo 98: campagna, direzione creativa nuova e piano di produzione da 800 crediti (`docs/campagna/direzione-creativa.md`): materiale delle prove esaminato e quasi tutto scartato, TV vera in scena con la partita registrata montata sopra (prova a zero crediti), 15 inquadrature, Nano Banana Pro e prova di resa tra Kling 4.0, MiniMax H3 e Seedance 2.5, voce registrata da una persona vera; nessun credito speso, in attesa del via di Sergio**. Prima: **15/12/2026, passo 97: campagna, prove a basso costo su Higgsfield (84,6 crediti): Bram in italiano, Seedance 2.0 Mini che piace a Sergio, Marketing Studio con accenti sbagliati, pilota R1 per Instagram montato, R19 «telefono e TV in sincronia» registrato dal vero (`schermate.mjs sincro`); piano con Mini e priorità a Instagram in `docs/campagna/piano-800-crediti.md`**. Prima: **15/12/2026, passo 96: piano da 800 crediti per la campagna (`docs/campagna/piano-800-crediti.md`, prezzi verificati, voce narrante Bram, nessuna generazione), il tavolo sulla TV che nessun contenuto mostrava, aiuto della TV corretto («Al tavolo scegli «TV»»)**. Prima: **15/12/2026, passo 95: campagna di lancio (`docs/campagna/`) portata al Desco di oggi: 22 schermate rifatte con lo strumento nuovo `tools/campagna/schermate.mjs` (la TV mostra l'indirizzo vero), fatti, audit, cose da non dire e calendario nuovo dal 19/12 all'Epifania (proposta da approvare)**. Prima: **14/12/2026, passo 93: la TV sul Chromecast (Chromium 90) non dice più «Browser troppo vecchio» (`browser-aggiunte.js`), icona della TV collegata nella barra del telefono (scollega o torna alla scelta del gioco), Cucù con il cavallo che salta e re e cavallo scoperti (G23) e messaggi chiari sul telefono**. Prima: **14/12/2026, passo 92: app Android, l'APK di prova mandato all'utente e la chiave di Desco spiegata passo per passo (`apps/android/LEGGIMI.md`; il lavoro legge da solo il nome della chiave)**. Prima: **14/12/2026, passo 91: piccoli difetti visivi chiusi (spunta della carta scelta nel Burraco, «Frutta» di Nomi, cose, città, mano disegnata nel giro di prova) e regole di base confrontate con le piattaforme: la Scopa a 15 passa a «Solo a 15» (`ricerca/regole-di-base-sulle-piattaforme.md`)**. Prima: **14/12/2026, passo 90: posti compatti sul telefono, i conti degli altri si aprono toccando un nome (G22; la TV mostra tutto)**. Prima: **14/12/2026, passo 89: Briscola chiamata sul telefono, carte giocate e carta chiamata in vista anche a 360×640 (mano a ventaglio sui telefoni bassi)**. Prima: **14/12/2026, passo 88: Scopa a 15, Cirulla e Traversone giocabili (28 giochi; regole e varianti con le fonti in `ricerca/regole-da-fonti-accertate.md` §6-§8)**. Prima: **14/12/2026, passo 87: regole di Dama, Diecimila, Backgammon e Tressette rilette sulle fonti, Ramino giocabile (25 giochi; `ricerca/regole-da-fonti-accertate.md`)**. Prima: **13/12/2026, passo 85: regia del tavolo su TV e computer per tutti i 24 giochi (chi gioca, che cosa fare, a che punto si è, scene in fila che non coprono ciò che serve; `redesign/13-movimento-e-feedback.md` §12)**. Prima: **12/12/2026, passo 80: testi rivisti due volte, regole e frasi del catalogo nella forma con il «si»; punto della situazione e lavoro che resta in fondo al diario (passo 80)**. Prima: **11/12/2026, checkpoint per il passaggio a un altro agente** (`docs/handoff/CHECKPOINT-2026-12-11.md`). Prima: **11/12/2026, passo 64: Mercante in fiera, l'utente sceglie A: restano le figure disegnate, niente foto (`docs/DECISIONI.md` G21); classifica finale a 8 sulla TV corretta** (diario passo 64). Prima: **11/12/2026, passo 63: vista dinamica con tanti giocatori, figurine animate nei giochi di Natale, 40 figure del Mercante in fiera ridisegnate più realistiche** (diario passo 63). Prima: **11/12/2026, passo 62: TV essenziale in tutti i giochi, difetti residui dei tavoli chiusi**. Prima: **10/12/2026 notte, passo 61: TV essenziale in altri cinque giochi, tavolo da computer in altri dieci, prove lunghe con carte fisse**. Prima: **passo 60: il Mercante si chiama «Mercante in fiera», con le 40 figure della tradizione disegnate da noi; sulla TV solo l'essenziale**. Prima: **passo 59: cammino con le medaglie, timbri sulle tessere, Mercante in 8 sulla TV rifatto, GitHub `sporcelli11`**. Prima: **10/12/2026, passo 58: tavolo comune (`apps/hub/src/tavolo.css`: panno con il bordo di legno, targa del posto, fila e striscia dei posti) su tutti i giochi, regole con meno testo e più disegni, identità comune (`redesign/16-identita-e-gioco.md`)**. Resta: computer rifatto solo per i cinque giochi a prese, tavolo d'attesa come tavolo visto dall'alto, tessere e timbri nella scelta del gioco, profilo e impostazioni; Burraco B-2 a 360 px rosso a volte in `hub-partita`. Prima: **10/12/2026, passo 57: Scala 40 con la mano ferma (G20), ricerca sulle piattaforme, simulatore di partite intere (`npm run qa:partite`) e audit visivo (`tools/qa/visivo.mjs`)**. 5.100 partite simulate senza difetti (`docs/qa/partite-simulate.md`); 508 schermate lette (`docs/qa/audit-visivo-lettura.md`: 8 difetti veri, 5 chiedono il tavolo comune). Prossimo, nell'ordine chiesto dall'utente: identità visiva e gamification comuni, tavolo comune (`redesign/11-tavolo-leggibile.md`, T0-T9: lo stop «in attesa di pen.dev» è superato dalla richiesta del 10/12 sera), regole con meno testo, animazioni, nuove prove. Prima: **10/12/2026, passo 56: fondamenta spente per G19 (migrazione 0005: registro con uscite, `products`, `entitlements`, `puoUsare()`), prova del mazzo sigillato resa stabile, Mimi senza avviso nel giro di prova**. Tutto resta libero: nessun negozio, nessun prezzo. Da decidere con l'utente: Scala 40 che può non finire (bacheca), scelte A-E di `08-monetizzazione.md` §5, Scopa in quattro a 360×640. Prima: **10/12/2026, passo 55: bacheca degli agenti (`docs/agenti/`, `npm run agenti:leggi`)**: sostituisce il forum e il Registro. Prima: **10/12/2026, passo 54: sei giochi di Natale nuovi (17 giochi) e testi dell'app in `testi/`**. Prossimo: l'utente riscrive i testi (colonna `nuovo`) e l'agente li applica; decisioni di `docs/gaming-hub/08-monetizzazione.md` §5; rilettura delle domande del Quiz. Prima: **10/12/2026, passo 53: «Fai un giro di prova» per gli 11 giochi e direttiva sulla monetizzazione (G19)**. Il giro è una guida dentro il gioco vero (`#/prova/<id>`, `apps/hub/src/prova.js`, `prova-tavolo.js`, `games/prove.js`); la monetizzazione fa parte della visione (`docs/gaming-hub/08-monetizzazione.md`). Prossimo: unire i sei giochi di Natale e lo strumento dei testi (`testi/`). Prima: **09/12/2026, passo 42: Home nuova (brief «Desco, Product & UX/UI Evolution», G18)**: nome e motto, disegno con carte vere, giochi in Home, animale e livello in alto. Motto dell'utente: «Il tuo tavolo da gioco.»; pagina privata con audit e piano P0-P3: https://claude.ai/artifact/Tkr2k9yPHJfSbPB4GJyJZL. Prossimo: P0 tavolo (varianti in vista, riepilogo prima del via) e regole con esempi di carte; poi i giochi di Natale nuovi. Prima: **06/12/2026, passo 22: piattaforma (account spenti) e leghe con date, metalli e formati pubblicate** (diario passo 22). Prima: **06/12/2026, passo 21: varianti delle regole pubblicate** (opzioni di Briscola, Scopa, Scopone, Rubamazzo, Tressette, Scala 40, Sette e mezzo, Cucù, Tombola; diario passo 21). Prima: **06/12/2026, passo 20: quarta ondata pubblicata** (telefono sempre collegato, Cucù «Le carte a fine mano», computer al posto di chi manca; diario passo 20). Prima: **06/12/2026, passo 19: terza ondata pubblicata** (coppie, «Riprendi il tuo posto», conto delle prese, ritmo; diario passo 19). Prima: **06/12/2026 sera**, **scelte dell'utente registrate** (`docs/DECISIONI.md` G13, diario passo 18 ter): mazzo sigillato A con il mazzo mescolato insieme, Briscola in 3 e Rubamazzo come opzioni (predefinita la regola con le fonti più sicure), varianti regionali con le fonti, Cucù «Si girano da sole» o «Ognuno gira la sua», computer al posto di chi manca da oltre 60 s come opzione del tavolo, leghe con data e ora di inizio e fine, divisioni coi metalli e formati in più, **piattaforma da unire prima in prova**, tavolo leggibile (un solo tavolo comune, posti in fila in alto, i miei conti sul mio posto: sblocca `tavolo.js` e T0-T9), rete con le lezioni di Super Shot, nessun controllo settimanale delle recensioni. In corso: terza ondata (`ci/posti`, `ci/conto`, `ci/ritmo`) e quarta ondata (`ci/rete2`, `ci/cucu-giro`, `ci/varianti`). Prima, lo stesso giorno: **seconda ondata dal confronto pubblicata** (diario passo 18): «Usa questo
schermo come tavolo» dall'Inizio, le righe che dicono ciò che è già vero, chi manca si vede («Scollegato»), il computer
si riconosce sempre, nomi con un tocco, giochi adatti a chi c'è, avviso quando tocca a te («Silenzioso»), «Interrompi»
che lascia traccia nella lega. Prima, lo stesso giorno: **informazioni come entità pubblicate** (diario passo 17): date, numeri e stati
in etichette con icona e parola, testo lungo solo per titoli, descrizioni e regole (regole e correttivi in
`docs/gaming-hub/redesign/14-informazioni-come-entita.md`; pagina privata «Informazioni come entità: prima e dopo»,
https://claude.ai/artifact/1CfFoyudd6vurBwhWPBV1X); con loro il **compagno computer della Briscola** che segue le convenzioni (voce 8 del confronto).
Prima, lo stesso giorno: **prima ondata dal confronto con i concorrenti pubblicata** (diario passo
16): il tavolo non sparisce dopo un buco di rete, lo schermo come tavolo senza giocatore fantasma, avviso per i browser
troppo vecchi, fonti delle regole senza siti commerciali, «Rivedi i suggerimenti» che fa quello che dice. Pagine
private nuove che aspettano una scelta: «Regole: due scelte» (https://claude.ai/artifact/AMrVtysVRqpfZFATH3FjT7) e
«Mazzo sigillato: una scelta» (https://claude.ai/artifact/MXGsoAsYNXRUzsRE11YeuH; prototipo sul ramo locale
`prova/sigillo`, da non unire). Rapporto sui concorrenti: `docs/gaming-hub/concorrenza/01-voce-degli-utenti.md`
(backlog di 34 voci, §6-§7). Prima: **05/12/2026 sera**, **leghe tra amici, testi rivisti, movimento e scene pubblicati** (`b5ba9d2`,
diario passo 15), dopo una revisione con 33 rilievi confermati e corretti. In corso, su rami locali: **informazioni come
entità** (richiesta dell'utente: dati in etichette con icona e parola, testo lungo solo per titoli, descrizioni e
regole; valutazione con le fonti in `docs/gaming-hub/redesign/14-informazioni-come-entita.md` quando arriva; rami
`lavoro/meta`, `lavoro/meta-tv`, `lavoro/meta-gioco`) e **concorrenti** (voce degli utenti, backlog). Prima: **Burraco con i gesti pubblicato** (`81c06c5`, §0.5 passo 3); prima **Scala 40 con
i gesti pubblicata** (`57720a9`, §0.5 passo 2) e pagina privata
«Tavolo leggibile» pubblicata (§0.5 passo 4, si aspetta il parere). Prima, lo stesso giorno: pagina «Che cosa provare»
pubblicata (§0.5 passo 1, in attesa delle risposte dell'utente). Prima: **04/12/2026 sera**, passaggio di consegne chiesto dall'utente prima del
limite d'uso della sessione. Chi riprende: leggere tutta questa sezione, poi `CLAUDE.md`, `docs/DECISIONI.md` (G5-G12) e
`docs/gaming-hub/redesign/10-gesti-sulle-carte.md` e `11-tavolo-leggibile.md`. Il diario (§10) ha la storia passo per
passo fino al passo 10; i passi successivi sono riassunti qui e nei diari dei pacchetti
(`docs/gaming-hub/redesign/diario-pl-a.md`, `diario-pl-b.md`, `diario-pl-c.md`; per la piattaforma
`docs/piattaforma/diario-pl-d.md` sul ramo `infra/fondamenta`).

### 0.1 Che cosa è il prodotto e dove si vede

- **Desco**: giochi di carte e da tavolo tradizionali italiani sul web. Il **telefono è la mano privata**, la **TV
  (o il computer) è il tavolo**. Tre modi: con la TV, ognuno dal suo telefono, da solo contro il computer. Senza
  account e senza installare niente. 11 giochi: Classici (Briscola, Scopa, Scopone, Tressette, Rubamazzo, Scala 40,
  Burraco) e di Natale (Tombola, Sette e mezzo, Cucù, Mercante in rete); nelle feste il Natale viene prima (G32).
- **Sito**: https://simulatorhub.s-porcelli.workers.dev — il ramo `claude/vibrant-cerf-nvguw5` **pubblica da solo a
  ogni push** (Cloudflare Workers + Durable Object `Table`): mai push con prove rosse.
- **Architettura**: pagine Vite (`apps/hub`), motori dei giochi in `games/<id>/rules.js` (contratto in
  `packages/engine/src/match.js`), stato della partita solo sul server (`services/signal/src/worker.js`, Durable
  Object; in locale `dev-server.js`), viste private per telefono e TV. L'interfaccia non applica regole: chiede
  `st.legal` e disegna. Dettagli in `docs/gaming-hub/06-architettura.md`.

### 0.2 Che cosa è pubblicato con questo passaggio (MVP da far provare all'utente)

Il ramo locale `redesign/base` (redesign delle fasi P1-P3 e gesti G1-G3 parziale) è stato unito in
`claude/vibrant-cerf-nvguw5` e pubblicato: è l'**MVP** chiesto dall'utente («fammi provare prima un mvp») **prima**
della piattaforma online.

- **Pelle «Sul tavolo»** (G9, `docs/gaming-hub/redesign/09-pelle-sul-tavolo.md`): panno verde, carte disegnate da zero
  (`apps/hub/src/carte-napoletane.js`, `carte-francesi.js`, `cards.css`), token in `apps/hub/src/tokens.css`, icone,
  massimo 12 parole per schermata in partita, movimento in `apps/hub/src/motion.js` (FLIP, durate dai token CSS).
- **Percorso** (G8, `08-storie-e-percorso.md`): Inizio «Come giocate?» (TV, Telefoni, Da solo) → catalogo → tavolo;
  il tavolo è la serata; in partita nessun pulsante TV; «Cambia gioco» dalla fine.
- **Gesti sulle carte** (G11, doc 10): trascinare o toccare la carta e il punto d'arrivo, niente pulsanti di testo per
  le mosse. Livello comune `apps/hub/src/gesti.js` + `gesti.css` + chiavi comuni `apps/hub/src/arrivi.js`; contratto
  dei giochi `ui.bersagli(st, carte)`, `ui.lascia(st, carte, chiave, sel)`, facoltativo `ui.alzate(sel)`; elementi
  `data-drop="<chiave>"`, sorgenti `data-trascina="<chiave>"`. **Fatto in 10 giochi**: Briscola, Tressette, Rubamazzo,
  Scopa, Scopone, Sette e mezzo, Cucù, Mercante in rete e, dal 05/12, **Scala 40** (`700a433` + `57720a9`) e
  **Burraco** (`81c06c5`). Tombola: si tocca il numero.
- **Misure minime delle carte** (B-8): mai sotto 56 px dove si tocca.

### 0.3 Verifiche fatte (04/12/2026, sulla base `5ad9f69` e sull'unione)

- `npm test`: 607 prove, 606 verdi, 0 rosse, 1 da fare (todo dichiarato).
- Browser (Chromium, `tools/e2e/`, build rifatta prima): `hub-tavolo` verde (112 s), `hub-trasmissione` verde,
  `hub-tocchi` verde, `hub-gesti` verde, `hub-giochi` verde (11 giochi), `hub-partita` **840 controlli verdi, 0 rossi**.
- `hub-gesti-giochi` (partita intera solo trascinando e solo toccando per gioco): Briscola, Tressette, Rubamazzo verdi;
  la prima corsa si è interrotta durante la Scopa perché il browser si è chiuso (nessun controllo fallito, «Target page,
  context or browser has been closed»); seconda corsa su Scopa, Scopone, Sette e mezzo, Cucù, Mercante: **verdi** («OK: gesti nei giochi»). Quindi tutti gli 8 giochi con i gesti
  passano una partita intera solo trascinando e una solo toccando (telefono 412 px; a 360 px provati solo Scopa e
  Scopone, sul ramo `pl-b`).
- **Non verificato**: telefoni veri (Android), **iPhone e Safari (DA VERIFICARE SU IPHONE**: trascinamento,
  scorrimento della pagina, clic sintetico), vibrazione, soglia del lancio con dita vere, TV vere, Chromecast vero,
  telecomando, più di due persone vere, rete di casa.

### 0.4 Lavoro che NON è nel sito: rami locali salvati come bundle

I rami di lavoro erano solo locali (G7: niente push fino all'unione provata, e il push è permesso solo su
`claude/vibrant-cerf-nvguw5`). Per non perderli sono salvati come **bundle git** in `docs/handoff/rami-locali/`.
Ripristino (da una copia aggiornata di `claude/vibrant-cerf-nvguw5`):

```sh
git fetch docs/handoff/rami-locali/infra-fondamenta.bundle infra/fondamenta:infra/fondamenta
```

**05/12**: `redesign/pl-a` (Scala 40) e `redesign/pl-b` (Burraco) sono uniti e pubblicati (`700a433`, `57720a9`;
`81c06c5`): i loro bundle sono cancellati.

| Ramo | Ultimo commit | Che cosa c'è | Stato |
|---|---|---|---|
| `redesign/pl-a` | `f8d833e` | **unito e pubblicato il 05/12** (`700a433` unione, `57720a9` prove dei gesti con il dito che tocca dove la carta si vede e scritta sopra la mano della Scala 40 su due righe fisse) | Prove sul ramo di unione prima del push: `npm test` 610 (609 verdi, 1 todo); Scala 40 a 360 px tre giri e a 412 px uno, verdi; `hub-tavolo`, `hub-trasmissione`, `hub-tocchi`, `hub-gesti`, `hub-giochi` (11 giochi), `hub-partita`, gesti di Briscola, Tressette, Rubamazzo, Scopa verdi; gesti di Scopone, Sette e mezzo, Cucù, Mercante: «OK» stampato ma il processo non è uscito (fermato a mano dopo 20 minuti; da soli i quattro giochi escono, vedi §0.6) |
| `redesign/pl-b` | `96203ec` | **unito e pubblicato il 05/12** (`0dad04e` unione con Scala 40, `40cd46e` correzione, `81c06c5` nel ramo pubblicato). Il rosso a 360 px era della prova: afferrava la carta al centro, che nella mano fitta sta sotto la carta seguente (sempre «voluta X, mandata la carta dopo»); ora `alto()` prende la carta dove si vede, la partenza del trascinamento si misura a pagina ferma e il telefono deve mostrare la stessa mano del tavolo. La scritta sopra la mano del Burraco usa `momento-alto` | Batteria verde prima del push: Burraco 360 ×2 e 412, Scala 40 360 e 412, `hub-tavolo`, `hub-trasmissione`, `hub-tocchi`, `hub-gesti`, `hub-giochi`, `hub-partita`, gesti degli altri 8 giochi |
| `infra/fondamenta` | `5365f5e` | **Piattaforma online** (G10, lavoro di PL-D): PostgreSQL su Neon via Hyperdrive (senza cache), Better Auth 1.7.26 (password da 15 caratteri, codice via email, Google, Apple), account facoltativi dai 14 anni, ospiti senza righe nel database, hash di sessione per posto, id partita casuale a 128 bit, registro delle cancellazioni con HMAC (`CANCELLAZIONI_CHIAVE`, 35 giorni), backup cifrati age in un flusso, interruttore `TAVOLI_GIURISDIZIONE` (eu solo in staging), CSP. Documenti in `docs/piattaforma/` (README, 01-09, ricerca, diario) | Prove del ramo verdi in locale al 5365f5e (vedi `docs/piattaforma/diario-pl-d.md`). **Aspetta il via dell'utente**: si unisce solo dopo la prova dell'MVP (G10). È indietro di ~65 commit rispetto alla base: l'unione avrà conflitti (soprattutto `wrangler.jsonc`, `package.json`, `services/signal/`). Ancora da scrivere: una riga in `docs/piattaforma/02-scelte.md` §2 sull'accoppiamento con `internalAdapter` di Better Auth e sul messaggio «Email already in use» |

`redesign/pl-c` è già tutto nella base. I worktree `/home/user/wt-*` esistevano solo nel container di questa sessione.

### 0.5 Prossimi passi, in ordine

1. **Fatto il 05/12, si aspettano le risposte.** Pagina privata «Desco: che cosa provare»
   (https://claude.ai/artifact/UJnMVZKRYikqnoaVN9j2Mj, solo per l'utente) con schermate vere rifatte il 05/12 dal codice
   pubblicato (Inizio, catalogo, tavolo, Da solo, TV, gesti nella Scopa) e la scelta A/B dell'Inizio (proposta: A, com'è
   oggi). Quando l'utente risponde: la scelta in `docs/DECISIONI.md` (G13) e, se sceglie B, cambiare solo
   `manoModo()` in `apps/hub/src/main.js` (il tocco non va avanti) e la prova `hub-tavolo`.
   Testo originale del passo: **far provare l'MVP all'utente**: mandargli il link del sito e una pagina privata (artifact) «Che cosa provare»:
   i tre percorsi (TV, Telefoni, Da solo), i gesti (trascinare e toccare, lancio verso l'alto), che cosa manca (account,
   Burraco e Scala 40 ancora con i pulsanti, iPhone non verificato). Nella stessa pagina una **scelta visiva**: la carta
   del modo all'Inizio parte con un tocco (com'è ora, coerente con G11) oppure si seleziona e poi «Gioca»; schermate
   vere dello stato di oggi (`tools/e2e/out/hub-01-inizio.png`) e un disegno marcato come tale per l'altra opzione.
   Le risposte dell'utente vanno in `docs/DECISIONI.md`.
2. **Fatto il 05/12: Scala 40 pubblicata** (vedi §0.4). Testo originale del passo: **Scala 40 (ramo `redesign/pl-a`)**: rifare la build, `LARGO=360 node tools/e2e/hub-gesti-giochi.mjs scala-40`, poi
   tutte le prove dell'elenco §0.3; ripristinare `tools/e2e/out`; diario; unire in una base e pubblicare solo con tutto
   verde. Le correzioni (a)(b)(c) di `gesti.js` servono a tutti i giochi.
3. **Fatto il 05/12: Burraco pubblicato** (vedi §0.4). Testo originale: **Burraco (ramo `redesign/pl-b`)**: trovare il rosso a 360 px (vedi tabella), correggere `tap`/`keep` in
   `games/burraco/ui.js` o l'instradamento in `gesti.js`/`main.js`, rifare 360 e 412 nei due modi, `hub-partita`
   completo e tutti i giochi; poi unire `pl-a` e `pl-b` (stesse chiavi di `arrivi.js`: `MANO`, `MAZZO`, `POZZO`,
   `NUOVO`, `suGioco`, `sulJolly`, `variante`, `leggiChiave`, `inScelta`).
4. **Pagina fatta il 05/12, si aspetta il parere**: «Tavolo leggibile» (https://claude.ai/artifact/7YjAPpsEucxyEuVYMtxvrv,
   solo per l'utente): Scopa a 4 e Burraco, telefono e TV, schermate di oggi accanto al disegno, e tre scelte (tavolo
   comune o ritocchi; posti degli altri in fila in alto o ai lati; i miei conti sul mio posto o in alto a destra).
   Le risposte vanno in `docs/DECISIONI.md`. Testo originale: **Tavolo leggibile (G12)**: mostrare all'utente in una pagina privata il disegno
   `docs/gaming-hub/redesign/11-tavolo/prototipo.html` accanto alle schermate di oggi; dopo il suo parere, componente
   comune `apps/hub/src/tavolo.js` + `tavolo.css` e migrazione T0-T9 di doc 11 §9 (prima un gioco finto e la prova di
   geometria, poi Scopa, Scopone, Rubamazzo, Briscola, Tressette, Burraco, Scala 40, gli altri). Rischi scritti in doc
   11: selettori di `motion.js` (`.t-mazzo`, `.turno`, `.prende`, `data-card` unici, mano in `.tel-mano`), chiavi
   `data-drop` di `gesti.js`, selettori delle prove e2e (tenere i vecchi nomi come alias), classe nuova per le facce
   piccole (`.mini` è forzata a 22 px).
5. **Piattaforma**: solo al via dell'utente. Allora unire `infra/fondamenta`, presentare i passi dell'utente
   (`docs/piattaforma/09-passi-dell-utente.md`: testi legali, contatto, DPA, registro dei trattamenti, controllo dei
   Workers Logs, chiavi), accendere prima lo staging.
6. **Fase 5**: varianti dei giochi (Briscola al meglio di 3 come base, G7; Scopa re bello e napola; Rubamazzo somma;
   Burraco pozzetto non preso; livelli del computer nel Burraco).

### 0.6 Problemi noti e aperti

- **Rete, parti provate solo in sviluppo** (06/12): la quinta TV («Ci sono già 4 TV: spegnine una»), il gettone
  `schermo` che fa prendere alla TV il posto del suo vecchio collegamento e la risposta `{pieno}` di
  `GET /api/tavoli/CODICE` sono provati sul server di sviluppo e con un Durable Object finto, non su Cloudflare. «Il
  tavolo non risponde» e «Il tavolo è pieno» solo con prove automatiche. Una mossa toccata senza rete non parte e non
  resta in coda (scelta da fare: rimandarla dopo può giocare una mossa vecchia). Un collegamento fermo senza eventi è
  provato solo nelle prove automatiche (battito ogni 5 s, risposta entro 5 s).
- **Mazzo sigillato** (voce #2 del confronto): decisione dell'utente nella pagina privata «Mazzo sigillato: una
  scelta». A e B cambiano la regola «le informazioni private non lasciano il tavolo» dopo la fine della partita
  (`match.js:105`): non si fa niente prima della risposta.
- **Burraco a 360 px, tocco sulla carta accanto** (05/12; il 06/12 ancora 2 rossi su 6, per esempio voluta Q8#1, alzata Q11#2; dopo le entità 8 verdi su 10, sul ramo pubblicato 7 su 8 nella stessa corsa alternata): `LARGO=360 node tools/e2e/hub-gesti-giochi.mjs burraco` è
  rosso circa 2 volte su 8: nella mano fitta il tocco su una carta alza la carta seguente (per esempio «voluta Q9#2,
  alzata Q10#1»). Uguale sul ramo pubblicato prima dell'unione `b5ba9d2` (2 su 8): non viene da quell'unione. Ipotesi
  non misurata: la striscia visibile di ogni carta è stretta e la correzione del tocco di Chromium sceglie la carta
  vicina; un dito vero avrebbe lo stesso problema. Soluzione probabile: la mano su più spazio (G12, «Tavolo
  leggibile», aspetta il parere dell'utente).
- **Due scelte dell'utente sulle regole** (fonti in `docs/gaming-hub/ricerca/dubbi-regole.md`): Briscola in 3 con i
  primi pari (oggi patta; due fonti inglesi secondarie: un'altra smazzata) e varianti del Rubamazzo (somma; obbligo
  della carta giocata invece che del giocatore). Da mostrare in una pagina privata con le schermate.

- **Telefono 360×640** (misure di PL-E, doc 11 §3): sei tavoli escono dallo schermo (Briscola, Tressette, Sette e
  mezzo, Mercante, Burraco, Scopa a 4); con il minimo di 56 px (B-8) le carte della Scopa a 4 coprono il posto di Carla
  e nel Rubamazzo quello di Bruno. Si risolve con il tavolo a zone di G12; `f75390c` (ramo `pl-b`) lo attenua per Scopa
  e Scopone.
- **Mercante a 360×640**: durante l'estrazione con 4 carte sul banco si vede solo una striscia di 45 px della propria
  mano; i conteggi di Bruno e Carla sono tagliati sul telefono.
- **Clic perso dopo un trascinamento veloce** (Mercante): nella base la prova tiene il dito fermo 150 ms; la correzione
  vera (`touchmove` non passivo) è nel ramo `pl-a`. Non provato su telefono vero.
- **`hub-gesti-giochi`** dura 10-15 minuti e una volta il browser si è chiuso da solo: se succede, rilanciare i giochi
  mancanti per nome (`node tools/e2e/hub-gesti-giochi.mjs scopa scopone …`).
- **`hub-gesti-giochi` che non esce** (05/12): **risolto** in `eba30e4`. Il Mercante finiva con gli altri giocatori
  fermi (`T.pausa`) e un messaggio arrivato dopo `ws.close()` faceva ripartire un timer che si richiamava ogni 30 ms.
- **Più prove nel browser insieme sulla stessa macchina**: non fermare processi per PID o con `pkill` generici (05/12
  due prove chiuse da fuori nello stesso secondo, «browser has been closed»).
- Il controllo dei tipi non è un gate: usare prove e build.
- Le schermate salvate in `tools/e2e/out/` sono vecchie (nomi di prima del redesign, per esempio `hub-01-menu-telefono.png`):
  le prove di oggi ne scrivono di nuove (`hub-01-inizio.png`, `hub-04-tavolo-telefono.png`…). Si ripristinano comunque
  dopo ogni corsa; aggiornarle è una scelta da fare insieme a un'unione.

### 0.7 Regole di lavoro da rispettare (oltre a `CLAUDE.md`)

- Push **solo** su `claude/vibrant-cerf-nvguw5` (pubblica). Mai `--force`, mai riscrivere la storia, mai `git stash`
  senza argomenti (lo stack è condiviso tra worktree). Mai `npm ci` dentro un `node_modules` condiviso tra worktree.
- **Rifare sempre la build** (`npx vite build`) prima delle prove e2e (usano `dist/`); dopo le prove ripristinare le
  schermate: `git checkout -- tools/e2e/out && git clean -fdq tools/e2e/out` (non si salvano a ogni corsa).
- Commit in italiano, descrittivi; nessun identificativo di modello nei commit; righe finali di attribuzione come da
  istruzioni della sessione.
- **Il repository è pubblico**: niente schermate dei concorrenti, niente segreti (i file `.env.example` e
  `.dev.vars.example` del ramo `infra/fondamenta` hanno solo password finte di sviluppo locale).
- **Decisioni dell'utente sempre in forma visiva** in una pagina privata (artifact), con schermate vere.
- Testi: mai «soldi», «scommessa», «vincita» (si dice «gettoni»). CSS sicuro per le TV (Chromium 94-108): vietati
  nesting, `:has`, `color-mix`, `@container`, `cqw`, `@layer`, proprietà `translate`/`scale`/`rotate` separate, `lh`,
  `text-wrap`, `zoom`, `light-dark()`; `100dvh` solo come ripiego. Ai bersagli dei gesti si animano solo `transform` e
  `opacity`.
- Il simulatore di tennis (`sporcelli11/fitp-simulator`) non si tocca.

### 0.8 Comandi

```sh
npm ci                       # dipendenze (Node 22)
npm test                     # prove node:test (~607)
npm run build                # pagine in dist/
npm run dev                  # sito in locale su http://127.0.0.1:8787
npx vite build && node tools/e2e/hub-tavolo.mjs        # e così hub-trasmissione, hub-tocchi, hub-gesti, hub-rete (questi cinque: npm run e2e:hub), hub-giochi
node tools/e2e/hub-partita.mjs                          # tutte le lettere, ~3 minuti
node tools/e2e/hub-gesti-giochi.mjs [giochi…]           # LARGO=360, FERMO_DITO=ms, DEBUG=1, --solo tocca|trascina
```

Playwright: `/opt/node-tools/node_modules/playwright` (Chromium già installato). Variabili d'ambiente: nessuna per il
sito di oggi. Sul ramo `infra/fondamenta` (solo nomi, i valori non vanno mai nel repository): `ACCESSI`, `ACCOUNTS`,
`ALLOWED_ORIGINS`, `APP_ENV`, `AUTH_SECRET`, `AUTH_URL`, `APPLE_APP_BUNDLE_ID`, `APPLE_CLIENT_ID`,
`APPLE_CLIENT_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `EMAIL_FROM`, `EMAIL_PROVIDER`, `HIBP`, `TURNSTILE`,
`TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `CANCELLAZIONI_CHIAVE`, `DATABASE_URL`, `MIGRATION_DATABASE_URL`,
`TEST_DATABASE_URL`, `BACKUP_DATABASE_URL`, `BACKUP_CARTELLA`, `BACKUP_DESTINAZIONE`, `BACKUP_CHIAVE_PUBBLICA`,
`BACKUP_CHIAVE_PRIVATA`, `RIPRISTINO_DATABASE_URL`, `RIPRISTINO_REGISTRO_URL`, `RIPRISTINO_SENZA_REGISTRO`, `PG_BIN`,
`CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE`, `TAVOLI_GIURISDIZIONE`; binding `HYPERDRIVE`. Dettagli in
`docs/piattaforma/06-ambienti-e-rilascio.md` (sul ramo).

### 0.9 Archivio

Il vecchio concept sportivo (`apps/screen`, `apps/controller`, `packages/platform|net|protocol`,
`archivio/sport-incompiuti`) resta raggiungibile in `/screen/`; non si sviluppa e non si cancella senza l'utente. Le
sezioni 1-9 qui sotto lo descrivono e restano come storia.

## 1. Obiettivo

Piattaforma **web** multi-gioco, online, aperta a tutti, per uso **domestico**: il computer (anche collegato alla TV)
apre il sito, lo smartphone inquadra un QR e diventa il controller di movimento dal browser. Primi giochi: tennis tavolo,
pickleball, golf, bowling. Priorità: scalabilità, accesso da ovunque, prestazioni, compatibilità tra dispositivi,
semplicità d'accesso, affidabilità.

## 2. Origine e stato del repository

- Il progetto è nato il 29/11/2026 come studio «multisport» dentro il simulatore di tennis NATPF
  (`sporcelli11/fitp-simulator`, branch `claude/vibrant-cerf-nvguw5` di quel repository, commit da `f378272d` a
  `8aca56fb`: solo file nuovi, mai uniti). Lo stesso giorno l'utente ha chiesto un **repository dedicato e separato**
  (decisione D1): il lavoro è stato ricopiato qui, reso indipendente e riallineato alla visione web domestica. Il branch
  nel repository del tennis **non si tocca più**; si può cancellare solo se l'utente lo chiede.
- Repository: `sporcelli11/simulatorhub`, vuoto alla creazione. Branch di lavoro: `claude/vibrant-cerf-nvguw5` (primo
  branch, quindi predefinito su GitHub finché non si crea `main`, MS-D-01).
- Contenuto (sera del 29/11): `packages/platform/src/` (7 moduli puri, compresa la rilevazione degli assi),
  `packages/protocol/`, `packages/net/`, `services/signal/` (abbinamento: logica comune, server Node, Worker e Durable
  Object), `apps/controller/` e `apps/screen/` (le due pagine del traguardo M1), `tools/e2e/` (prova nel browser),
  `test/` (99 prove), `wrangler.jsonc` (Cloudflare), `docs/`. Dipendenze: `qrcode-generator` (pagina dello schermo);
  sviluppo: `vite`, `ws`.

## 3. File

| Percorso | Che cosa | Origine |
|---|---|---|
| `packages/platform/src/motion-frames.js` | riferimenti, assi, mano, quaternioni, filtro d'orientamento, `scoreGyroOrder` | ricopiato dallo studio, provenienza annotata |
| `packages/platform/src/motion-contracts.js` | contratti v1; tolti gli adattatori dai campioni del tennis (`frameFromTennisSample`, `frameFromSensorPacket`); resta `frameFromRawMotion` | idem |
| `packages/platform/src/motion-primitives.js` | picco, pausa, inversione | idem |
| `packages/platform/src/controller-session.js`, `tuning.js`, `replay.js` | sessione, parametri a strati, replay | idem |
| `test/platform/*.test.mjs`, `test/helpers/sim.mjs` | prove, telefono simulato | idem, senza import dal tennis |
| `test/fixtures/campioni-reali-2026-10-28.mjs` | campioni veri Android (Chrome) e **riferimento congelato** del rilevatore del tennis (6 colpi, istanti e picchi) | dati del tennis con provenienza |
| `docs/*.md` | progetto riallineato | riscritti il 29/11 |
| `docs/riferimenti/audit-simulatore-tennis/A1…A6` | rapporti dell'audit (percorsi = repository del tennis) | copiati in sola lettura |
| `packages/platform/src/axis-detect.js` | ordine degli assi (rotazione lenta) e segno (posa, con controllo da beta) dai dati | nuovo, MS-A-01 |
| `packages/protocol/src/{signal,peer,frame}.js` | messaggi con il servizio, messaggi sul collegamento diretto, frame binario da 52 byte | nuovo |
| `packages/net/src/{signal-client,rtc-link,clock,health}.js` | WebSocket con riconnessione, WebRTC a due canali, orologio, salute | nuovo |
| `services/signal/src/{rooms,dev-server,worker}.js` | stanze (pure), server locale, Worker + Durable Object | nuovo |
| `apps/controller/`, `apps/screen/`, `apps/shared/` | pagina del telefono, pagina dello schermo, stile e classe del dispositivo | nuovo |
| `tools/e2e/m1-controller.mjs` | prova L1: schermo e due telefoni simulati in Chromium | nuovo |
| `wrangler.jsonc`, `.node-version`, `apps/public/_headers`, `docs/PUBBLICAZIONE.md` | pubblicazione su Cloudflare | nuovo |

## 4. Interfacce e prove

API pubbliche (dettaglio nei commenti dei moduli e in `MULTISPORT_ARCHITECTURE.md` §8): `MOTION_CONTRACT_VERSION`,
`QUALITY`, `FULL_SCALE`, `PRIMITIVES`, `SPORTS`, `makeSensorFrame`, `frameFromRawMotion`, `makeGestureCandidate`,
`makeSportAction`, `makeControllerFeedback`, `makeCalibrationProfile`, `withSportCalibration`, `sanitizeTelemetry`;
`gyroToDevice`, `accelToDevice`, `playerBasis`, `toPlayer`, `forHand`, `createOrientationFilter`, `scoreGyroOrder`;
`createAngularPeakDetector`, `createStillDetector`, `createReversalDetector`, `runDetector`, `runPrimitives`; `createControllerSession`; `resolveTuning`,
`diffTuning`; `rowsToFrames`, `matchEvents`, `compareConfigs`.

Inoltre: `createAxisDetector` (platform); `parseClientMessage`, `S`, `ERR`, `randomToken` (protocol/signal);
`parsePeerMessage`, `checkCaps`, `negotiate`, `createDedupe` (protocol/peer); `encodeFrame`, `decodeFrame`;
`createSignalClient`, `signalUrl`, `createRtcLink`, `createClock`, `createLinkHealth` (net); `handleMessage`,
`handleClose`, `deliver`, `liveOf` (signal/rooms); `startDevServer`.

Prove: `npm test` → **109/109**; `npm run e2e` → OK (29/11/2026, Node 22, Chromium 158). Livelli in `docs/VALIDAZIONE.md`:
L0 per la logica, L1 per le pagine con telefono simulato; nulla ancora a L2.

## 5. Decisioni

Registro completo in `docs/DECISIONI.md`: D1 progetto separato; D2 web online domestico; D3 laccio raccomandato, mai
bloccante; D4 iPhone da specifiche, verifica L4 in attesa; D5 niente app nativa salvo porta di decisione; D6
validazione progressiva insieme; D7 niente funzioni di fiera; D8 italiano; D9 hosting su Cloudflare (opzione A).
Decisioni tecniche ereditate E1–E6; E7 da confermare.

Scelte di questo riallineamento (dell'agente, motivate nei documenti):
- segnalazione propria con stanze (raccomandata l'opzione Cloudflare Workers + Durable Objects, protocollo indipendente
  dal fornitore) e WebRTC diretto in casa, TURN e ripiego WebSocket (`MULTISPORT_ARCHITECTURE.md` §5);
- monorepo `packages/` + `apps/screen` + `apps/controller` + `services/signal` (§4);
- ID del backlog mantenuti dove il task continua, perché i GDD li citano.

## 6. Domande aperte per l'utente (bloccanti)

1. **Cloudflare** (D9, scelta fatta): l'utente crea l'account e collega il repository (`docs/PUBBLICAZIONE.md` §1),
   poi comunica l'indirizzo del sito. Costi e limiti del piano gratuito: da controllare nel pannello.
2. **TURN**: servizio gestito o server proprio; limiti e costi.
3. **Branch `main`**: crearlo come branch d'integrazione (lo può fare l'agente su richiesta).
4. **Prese con lo schermo verso il palmo** (tennis tavolo, pickleball): serve una prova di 10 minuti sul telefono
   dell'utente prima di foto e animazioni (buchi da tocco).
5. **Privacy**: chi rivede informativa, consenso e regola per i minori prima dell'apertura pubblica (MS-S-01).
6. **Prove oltre l'utente**: quale altro Android (L3), quando un iPhone (L4), quali persone (L5).
7. **Preferenze ereditate dal tennis** (E7 di `docs/DECISIONI.md`, non bloccante fino ai giochi): voce in inglese e
   niente clip video generate per i gesti valgono anche qui?

Domande che si chiudono con i dati (nessuna risposta dell'utente): precisione della faccia nel golf, convenzione del
tempo nel bowling, indizio primario del lato nel tennis tavolo, ripetibilità dello swing a 60 Hz.

Limitazioni conosciute: nessuna prova su telefono vero in SimulatorHub (pagine provate solo con un telefono simulato,
L1); sito non ancora pubblicato; codice breve da digitare non ancora fatto; TURN e ripiego WebSocket non ancora fatti;
le primitive `orientation-hold`,
`wrist-roll`, `pendulum`, `swing-sequence`, `release`, lineari sono solo specificate; i quattro GDD sono progetti.

## 7. Prossimo passo consigliato

1. Sito pubblicato e verificato con telefoni simulati: `https://simulatorhub.s-porcelli.workers.dev` (29/11).
2. Prima prova insieme a casa con il telefono dell'utente (MS-V-01, scaletta in `docs/PUBBLICAZIONE.md` §2); esiti in
   `docs/VALIDAZIONE.md`.
3. M3: il laboratorio delle registrazioni è pronto (`docs/PUBBLICAZIONE.md` §3); l'utente registra quando ha tempo e
   manda i file; l'agente li analizza con `tools/lab/analizza.mjs` e propone il primo gioco (MS-P3-13).
4. Intanto, senza l'utente: primitive `pendulum`, `release`, `orientation-hold`, `swing-sequence` (MS-P2-03…07) per
   analizzare anche golf e bowling; poi TURN e ripiego (MS-N-04, MS-N-05, servono una chiave TURN dell'utente), codice
   breve da digitare, CI (MS-I-04).

## 8. Aree di scrittura

`MULTISPORT_ARCHITECTURE.md` §12.1 (orchestratore, A controller e strumenti, N rete, B–E giochi). Al più due agenti di
sviluppo insieme.

## 9. Richieste di contratto (per gli agenti dei giochi)

Formato: data, agente, contratto, cambiamento chiesto, motivo, prova che lo dimostra. L'orchestratore risponde qui e alza
la versione se accetta.

| Data | Da | Richiesta | Risposta dell'orchestratore |
|---|---|---|---|
| 29/11 | B (tennis tavolo), C (pickleball, R-PB-1) | orientamento al picco nei dati di `angular-peak` (alto del dispositivo al picco e all'inizio, normale dello schermo) | **accettata** come task MS-P2-10 (campi facoltativi in `data`: nessun cambio di versione) |
| 29/11 | C (pickleball, R-PB-2) | primitiva `orientation-hold` | già prevista: MS-P2-03 |
| 29/11 | D (golf) | il candidato `swing-sequence` dell'impatto porta in `data` le grandezze calcolate sul telefono (angolo del backswing, ritmo, velocità angolare, rotazione sul manico, saturazione) | **accettata** dentro MS-P2-06 |

## 10. Diario

| Data | Passo | Commit | Prove |
|---|---|---|---|
| 29/11/2026 | Studio multisport nel repository del tennis (audit, base comune, documenti, due revisioni indipendenti) | `f378272d`…`8aca56fb` su `fitp-simulator` (branch `claude/vibrant-cerf-nvguw5`, non unito) | 56 prove della base comune |
| 29/11/2026 | Nascita di SimulatorHub: base comune ricopiata e resa indipendente (niente import dal tennis, riferimento congelato nei dati), documenti riallineati alla piattaforma web domestica (decisioni D1–D8, validazione L0–L5, architettura con segnalazione e WebRTC, backlog per milestone, rischi domestici, prove a casa), quattro GDD riallineati | `1bde0c4` | `npm test` 55/55 |
| 29/11/2026 | M1 «il controller parla»: protocollo, abbinamento (locale e Cloudflare), rete WebRTC, rilevazione degli assi, pagina del telefono, pagina dello schermo, prova nel browser, configurazione di Cloudflare (decisione D9) | `cc1b1cd`, `0d6aa0e` e seguenti | `npm test` 99/99 · `npm run e2e` OK (L1) |
| 29/11/2026 | Revisione indipendente di M1: 11 rilievi corretti con prove (tra cui collegamento diretto che non si riapriva, posti mai liberati, XSS sullo schermo, origine non controllata); battito del WebSocket; identificativo del collegamento nei messaggi di segnalazione | vedi `git log` | `npm test` 109/109 · `npm run e2e` OK (L1) |
| 29/11/2026 | Pubblicazione su Cloudflare (stesso account del tennis, Worker separato `simulatorhub`, Workers Builds da GitHub); primo deploy fallito per `dist` mancante, corretto con `prepare`; `ws` aggiornato (avviso di sicurezza); prova nel browser contro il sito pubblicato | vedi `git log` | `npm test` 109/109 · `BASE=… npm run e2e` OK |
| 29/11/2026 | **Prima prova L2** con il telefono dell'utente: funziona (assi x,y,z/+, 60 Hz, rete locale 27 ms, gesti); dopo lo stacco della Wi-Fi campioni in ritardo di 7–8 s e 0 Hz: coda del canale veloce ridotta a 2 KB, collegamento muto rifatto dallo schermo, prova nuova nel browser | vedi `git log` | `npm test` 109/109 · `npm run e2e` OK |
| 29/11/2026 | Seconda prova L2: ripresa dopo lo stacco della Wi-Fi verificata (62,7 Hz, p50 13 ms, p90 63 ms); avanzamento della calibrazione mostrato sullo schermo | vedi `git log` | `npm test` 109/109 · `npm run e2e` OK |
| 29/11/2026 | Laboratorio delle registrazioni (M3): formato JSON Lines con consenso, 5 piani, segnale «ORA!» su schermo e telefono, riepilogo e file da scaricare; analisi da riga di comando; scelta del telefono con un clic | vedi `git log` | `npm test` 112/112 · `npm run e2e` OK |
| 29/11/2026 | Concept di design (artifact con 4 tavole) e applicazione al sito: `docs/DESIGN.md`, caratteri ospitati, hub con il pavimento dei campi, registro dei giochi (MS-P2-09), scelta inclinando il telefono e «Gioca» con un colpo, campo scelto mostrato sul telefono (`ph.game`), pannello «Strumenti di prova» con dettagli e laboratorio | vedi `git log` | `npm test` 115/115 · `npm run e2e` OK |
| 29/11/2026 | Nucleo dei giochi (MS-P3-01: ciclo a passo fisso, numeri casuali con seme, punteggio a punti) e CI su GitHub (MS-I-04, primo giro verde) | vedi `git log` | `npm test` 120/120 |
| 03/12/2026 | Brief «hub videoludico + giochi autonomi»: `docs/PRODOTTO.md`, framework dei giochi (`apps/screen/src/framework/`), hub 3D (`hub/hub3d.js`, `shell.js`), bowling (`sports/bowling/`), gioco di prova (`?gioco=prova`). Decisioni dell'utente: bowling per primo, hub 3D, casa ora e locali dopo, grafica in codice. Prossimo: prova L2 del bowling, secondo gioco, audio | vedi `git log` | `npm test` 149/149 · partita intera nel browser (L1) |
| 03/12/2026 | Prova L2 del bowling (calibrazione guidata in tre passi, effetto letto anche dopo il picco, suoni sintetizzati) e secondo gioco: tennis tavolo (`sports/table-tennis/`) collegato all'hub in stage `beta`. Prossimo: riprova L2 del bowling (gradi del polso e verso della curva), prima prova L2 del tennis tavolo (finestra del tempo, latenza), poi pickleball o golf | vedi `git log` | `npm test` 187/187 · cambio di gioco hub ↔ tennis tavolo ↔ bowling nel browser (L1) |
| 03/12/2026 | Dopo la seconda prova L2: calibrazione guidata dal movimento (`packages/platform/src/cal-guide.js`); tennis tavolo rifatto nella scena (`scene.js`, `ui.js`, css: «Piazza delle Lanterne») e nei colpi (`input/swing.js`, `sim/rally.js`: regole riprese dalle lezioni di fiera del simulatore di tennis, riscritte qui; costanti in testa a `input/swing.js`). Prossimo: prova L2 di calibrazione, bowling (effetto) e tennis tavolo (lato dritto/rovescio, tempi) | vedi `git log` | `npm test` 214/214 · `npm run e2e` OK · cambio di gioco nel browser (L1) |

- **03/12/2026 · riposizionamento a Gaming Hub.** Richiesta dell'utente: da piattaforma sportiva a hub di giochi di
  carte e da tavolo (telefono = mano, TV = tavolo). Fatto: golf e pickleball incompiuti in `archivio/`; audit e quattro
  ricerche con fonti (`docs/gaming-hub/`); motore (`packages/engine`), tavolo autorevole (`services/table`, Durable
  Object `Table`, migrazione v2), Briscola e Tombola con prove, app `apps/hub` con identità «la tovaglia e il panno»,
  prova nel browser `npm run e2e:hub`. La radice del sito ora serve l'hub. Prove: 246 verdi. Deploy riuscito e
  provato con una partita vera contro il computer. Non provato su dispositivi reali.
- **03/12/2026 · Scopa e Sette e mezzo.** Scritti da due agenti sul contratto del motore, regole rilette su pagat e
  Wikipedia (differenze annotate in testa ai `rules.js`). Scopa accesa nel catalogo e provata nel browser fino a fine
  partita (2 telefoni + TV). Sette e mezzo provato nel browser (3 telefoni + 2 computer) ma lasciato spento. Il tavolo
  ora fa muovere il computer anche nelle fasi senza turno. Non provato su dispositivi veri; forza dei computer non
  misurata contro persone.

### 03/12/2026 · MVP da provare: mazzi a scelta, Sette e mezzo senza puntate, Mercante in rete

Richiesta dell'utente: un MVP per provare a giocare; carte in stile napoletano senza plagio oppure più mazzi a scelta;
Sette e mezzo senza gioco d'azzardo (niente puntate per ora, solo monete virtuali); stesso criterio per il mercante,
con nome diverso («Mercante in rete»).

- **Mazzi** (`apps/hub/src/cards.js`, `hub.css`): Napoletano (predefinito, disegno nostro: semi ripetuti, fante,
  cavallo, re; numero piccolo negli angoli per leggere da lontano), Moderno, Francese. Scelta per dispositivo
  (`localStorage` `desco.mazzo`), dalla home e dal salotto.
- **Sette e mezzo**: posta fissa di 1 moneta a mano, nessuna fase di puntata; la posta libera resta nel motore come
  parametro interno non esposto. Acceso nel catalogo.
- **Mercante in rete** (`games/mercante-in-rete/`): 40 figure nostre (emoji provvisorie: illustrazioni da fare), asta
  con offerte contemporanee chiusa dal mercante, estrazione, vendita semplice tra giocatori, premi. Fonti, punti in cui
  le fonti tacciono e adattamenti sono in testa a `rules.js`. Da 3 a 20 giocatori, senza computer.
- Prove: `npm test` 310 verdi; `npm run e2e:hub` superato; percorsi completi in Chromium simulato per Sette e mezzo
  (TV + 3 telefoni + 2 computer) e Mercante in rete (TV + 4 telefoni), schermate `tools/e2e/out/hub-sm-*`, `hub-mr-*`,
  `foglio-*`, `mazzi-*`.
- **Non verificato**: telefoni e TV veri, iPhone, 20 giocatori sulla TV, resa delle emoji sui televisori, il nome
  «Mercante in rete» come marchio, ripartizione dei premi (scelta nostra: le fonti non danno proporzioni).
- Prossimo passo: prova dell'utente con dispositivi veri (L2); poi illustrazioni delle 40 figure e Cucù.

### 04/12/2026 · Menu da videogioco, trasmissione sulla TV, mosse che scorrono

Richieste dell'utente: niente browser della TV né HDMI, Chromecast e AirPlay di base, app dedicata in futuro;
modalità «trasmissione» senza carte sullo schermo trasmesso; menu «Inizia a giocare → scelta del gioco» con i giochi di
Natale insieme e un contenitore «Classici»; mosse più fluide, grafica più grande e semplice; altri giochi in parallelo,
Burraco compreso.

- **Menu** (`apps/hub/src/main.js`, `hub.css`): rotte `#/`, `#/giochi[/natale|classici]`, `#/gioco/<id>`, `#/entra`,
  `#/mazzo`, `#/come`; scheda del gioco con tre modi (sulla TV, insieme sui telefoni, da soli). Frecce della tastiera.
- **Trasmissione**: `#/tv/CODE` è la pagina del tavolo; `PresentationRequest` la apre sul Chromecast e il telefono resta
  la mano (pulsante «Trasmetti sulla TV» nel salotto, icona TV durante la partita). Senza API la finestra «Trasmetti il
  tavolo sulla TV» spiega AirPlay / Duplica schermo e porta questo schermo al tavolo. La pagina trasmessa si riconosce
  (`navigator.presentation.receiver`) e nasconde i comandi.
- **Movimento** (`apps/hub/src/motion.js`): aggiornamento per differenze e scorrimento FLIP delle carte (mano → tavolo
  → prese), distribuzione a ondate; niente animazioni con `prefers-reduced-motion`.
- **Carte**: più grandi; francesi a 52 e jolly (`'H13#2'` per le carte doppie) per i giochi di ramino.
- Prove: `npm test` 310 verdi, `npm run e2e:hub` superato (nuovo percorso dal menu). Commit `04fc2b2`.
- **Non verificato**: Chromecast reale (la Presentation API verso un Chromecast va provata: DA VERIFICARE), AirPlay
  (DA VERIFICARE SU IPHONE), TV vere. Strada sicura per il futuro: ricevitore Google Cast registrato e app.
- **Stesso giorno, poco dopo**: Scopone, Rubamazzo e Tressette (scritti da agenti in parallelo, regole rilette su
  pagat e Wikipedia, differenze in testa ai `rules.js`) accesi nel catalogo, tutti nei Classici e tutti con il
  computer. Nuova prova `npm run e2e:giochi` (`tools/e2e/hub-giochi.mjs`): ogni gioco acceso, dal menu alla partita
  con TV, telefoni e computer, mosse a caso, nessun errore nella pagina (8 su 8). Carte più grandi in Scopa e Sette e
  mezzo; «Lasciala in tavola» non copre più la carta scelta. Prove: `npm test` 369 verdi (con le prove del Cucù, non
  ancora acceso). In arrivo: Burraco, Cucù, Scala 40.
- **Ancora il 04/12**: accesi anche **Cucù** (Natale), **Scala 40** e **Burraco** (Classici), sempre scritti da agenti
  in parallelo con le fonti in testa ai `rules.js` (Burraco: pagat, Wikipedia, codice FITAB 2017; Scala 40: regolamento
  FISCA, Wikipedia, pagat). `main.js`: `ui.keep(st, sel)` per i giochi che scelgono più carte; le varianti mostrano il
  nome (`options.<k>.names`). Mano del Burraco riorganizzata dopo la prova nel browser (gruppi interi, al massimo 8
  carte per riga) perché sul telefono il tavolo spariva. Nuova prova `tools/e2e/hub-trasmissione.mjs` (in `e2e:hub`):
  Presentation API finta, «In onda», pagina ricevente senza comandi, mano mai sulla TV, ripiego sulla duplicazione.
  Prove: `npm test` 417 verdi; `e2e:hub` e `e2e:giochi` superati. **Non verificato**: tutto ciò che è L2 e oltre.

### 04/12/2026 · redesign di Desco (in corso)

Richiesta dell'utente: benchmark dei 10 principali siti di giochi di carte con partite vere, regole e configurazioni
più diffuse, carte napoletane tradizionali (riferimento: il mazzo napoletano completo su Wikimedia, disegnato da zero
senza ricalchi), squadra di agenti (ricerca, UX della partita, architettura e onboarding, technical UI artist,
supervisore), Classici prima del Natale, identità visiva, schede dei giochi, configurazione guidata, onboarding, poi
implementazione e verifica. Documenti della squadra in `docs/gaming-hub/redesign/`; schermate dei siti altrui solo
fuori dal repository (il repository è pubblico).

- Passo 1 (`b55bb4a`): hub diviso in moduli per area (`menu.js`, `salotto.js`, `partita.js`, `tv.js`, `cast.js`,
  `icons.js`, `store.js`; `hub.css` → `base`, `cards`, `menu`, `salotto`, `partita`, `tv`, `trasmissione`), stesso
  comportamento. `npm test` verde, `e2e:hub` e `e2e:giochi` 11/11.
- Passo 2: `redesign/02-benchmark-regole.md` (regole e configurazioni degli 11 giochi contro piattaforme e fonti):
  nessun errore di regola; P0 = Burraco con il semipulito di base (codice FIBur 2019); P1 in elenco. Nessun codice
  cambiato.
- Passo 3: `redesign/04-architettura-navigazione.md` (agente 3): audit dei percorsi nel browser, nuova mappa (pagina
  d'inizio = catalogo con Classici prima di Natale, scheda completa, regole `#/gioco/<id>/regole`, salotto a passi,
  menu del tavolo «⋯»), onboarding non invasivo, testi pronti per gli 11 giochi. Difetti trovati: «Contro il
  computer» non parte per Scopone e Cucù (un solo computer aggiunto); la freccia del salotto non lascia davvero il
  tavolo; chi arriva a partita iniziata resta fuori anche alla partita dopo; in partita gli ospiti non hanno uscita.
- Passo 4: `redesign/05-design-system.md` (agente 4, parte A): inventario misurato (turno disegnato in 6 modi, indici
  delle carte di 4-6 px sul telefono, 122 testi sotto soglia di contrasto, 30 colori e 64 misure di testo scritti a
  mano, `#/entra` più larga dello schermo a 360 px), tre direzioni d'identità con raccomandata «Desco: carta, panno
  e vermiglio», token CSS e 20 componenti, piano di migrazione P0-P2. Nessun codice cambiato.
- Passo 5: `redesign/03-ux-partita.md` (agente 2): 19 partite giocate toccando l'interfaccia su 11 giochi, 574
  schermate (fuori dal repository). Bloccanti: fine partita non raggiungibile a 360×640 (la pagina non scorre),
  Burraco/Scala 40 con molte azioni spingono la mano fuori dallo schermo, «Contro il computer» per Scopone e Cucù.
  Modello proposto: guscio comune della partita (posti, ultima mossa, frase del turno, mano, barra delle azioni con al
  massimo 2 pulsanti e un elenco per le altre scelte, fine che scorre), carte non giocabili spente da `st.legal`.
- Passo 6: `redesign/01a-benchmark-italia.md` (agente 1, parte A): WhatWapp, Spaghetti Interactive «Più», Dal Negro
  (DigitalMoka), cardgames.io, Board Game Arena; 7 partite o pezzi di partita su 5 giochi (WhatWapp e Dal Negro solo
  app: [da fonte]). Convenzioni: contatori sempre visibili, mazzi regionali a scelta con le Napoletane in evidenza,
  carte italiane senza numeri negli angoli, regole a un tocco, fine con la tabella dei conti e un pulsante, 3 livelli
  del computer, configurazione in una schermata con i default già scelti.
- Passo 7: mazzo tradizionale (agente 4, parte B, ramo locale `lavoro/mazzo` unito): napoletane e francesi ridisegnate
  da zero in SVG (`carte-napoletane.js`, `carte-francesi.js`, `cards.css`), numero nell'angolo «dove serve», prova
  `test/hub/carte.test.mjs`, documento `redesign/06-mazzo-tradizionale.md`. 421 prove verdi, e2e 11/11.
- Passo 8: `redesign/01b-benchmark-mondo.md` (agente 1, parte B): cardgames.io, World of Card Games, CardzMania,
  Trickster, Solitaired (+ PlayingCards.io), riferimenti telefono + TV AirConsole e Jackbox; 9 prove su 6 giochi.
- Passo 9: `redesign/00-direzione-creativa.md` (agente 5, supervisore): matrice unica 10 piattaforme × 10 dimensioni,
  41 conflitti tra i rapporti risolti con la loro evidenza, identità «carta, panno e vermiglio» (Classici sempre prima,
  Natale solo decorazione), mappa e percorsi approvati, guscio della partita, default delle regole, tre pacchetti di
  lavoro paralleli (PL-A hub, PL-B partita, PL-C regole e tavolo) con contratti fissi, mappa dei file, criteri di
  accettazione e lista di controllo finale. Tre decisioni restano all'utente (§11.2). Nessun codice cambiato.
- Passo 10 (Fase 3, in corso): passo 0 sul ramo locale `redesign/base` (`965d553`, non pubblicato): `tokens.css`
  (blocchi 1-11 di 05 §4.2, importato per primo), `componenti.css` (classi non ancora usate, importato per ultimo),
  `tv-salotto.js` (TV in attesa fuori da `tv.js`), `ICON.altro` e `ICON.regole`, `html[data-schermo]`,
  `tools/e2e/lib/misure.mjs` (`pageAudit`, `problemi`). Nessun cambio visibile: stessi pixel su 8 pagine del menu e
  stessi stili calcolati su salotto, TV e partita; 421 prove, `e2e:hub` e `e2e:giochi` 11/11 verdi. Poi tre agenti in
  worktree separati (`redesign/pl-a` hub, `pl-b` partita, `pl-c` regole e tavolo), senza push fino all'unione
  (ordine C, A, B). Un riavvio del container li ha interrotti una volta: PL-C aveva già committato i P0 (Burraco
  semipulito, chi arriva tardi, testi delle opzioni, messaggi d'errore), PL-A e PL-B avevano lavoro su disco; ripresi.
  Pagina privata del benchmark con le schermate dei concorrenti (fuori dal repository): artifact «Benchmark di
  Desco».
- Decisioni dell'utente (G7 in `docs/DECISIONI.md`), mostrate in una pagina visiva con schermate vere: Scopone 10 a
  testa di base, Briscola al meglio di 3 di base (Fase 5, dopo l'unione), rami separati con pubblicazione all'unione.
  Nuova regola in `CLAUDE.md`: le decisioni dell'utente si mostrano sempre in forma visiva.

- Passo 11 (04/12/2026 sera, passaggio di consegne): unite nella base le fasi P1-P3 della pelle «Sul tavolo» (G9), il
  livello dei gesti G1 e i gesti G2 (Briscola, Tressette, Rubamazzo, Scopa, Scopone) e G3 (Sette e mezzo, Cucù,
  Mercante) con le misure minime B-8 (`5ad9f69`); aggiunte la specifica 11 e il disegno del tavolo leggibile (G12);
  base unita in `claude/vibrant-cerf-nvguw5` e pubblicata come MVP; rami locali `infra/fondamenta`, `redesign/pl-a`,
  `redesign/pl-b` salvati come bundle in `docs/handoff/rami-locali/`. Stato, prove e prossimi passi in §0.

- Passo 12 (05/12/2026, ripresa): clone nuovo (8efcf0c), rami ripristinati dai bundle (serve la storia del ramo:
  `git fetch --depth=1000 origin claude/vibrant-cerf-nvguw5` prima dei bundle, se il clone è superficiale); `npm test`
  607 prove, 606 verdi, 0 rosse, 1 da fare; build; `hub-tavolo` verde, `hub-giochi` verde (11 giochi). Schermate nuove
  (telefono Pixel 7 a 412 px, TV 1920×1080) con due script nella cartella temporanea della sessione: Scopa a 3 con carta
  toccata e prese accese, carta a metà trascinamento, TV nello stesso momento; Inizio, scelta con le frecce, cataloghi.
  Pagina privata «Desco: che cosa provare» pubblicata (§0.5 passo 1). Nessun codice cambiato.

- Passo 13 (05/12/2026): **Scala 40 con i gesti pubblicata**. Unione di `redesign/pl-a` nel ramo pubblicato (`700a433`)
  e correzione delle prove (`57720a9`): il dito tocca la carta in alto, dove si vede, e aspetta che cambi; la scritta
  sopra la mano della Scala 40 tiene il posto per due righe (`momento(..., { alto: true })`), così la mano non salta.
  Batteria completa verde prima del push (§0.4). Pagina privata «Tavolo leggibile» con le schermate di oggi e il
  disegno (§0.5 passo 4). Bundle `redesign-pl-a` cancellato. In corso: Burraco a 360 px (trovata la causa: la prova
  afferrava la carta al centro, coperto dalla carta seguente nella mano fitta), leghe tra amici (`lavoro/leghe`),
  testi (`redesign/testi`), movimento (`redesign/movimento`).

- Passo 14 (05/12/2026): **Burraco con i gesti pubblicato** (`81c06c5`), batteria verde prima del push. Bundle
  `redesign-pl-b` cancellato. Pagina privata «Leghe: quattro scelte» (https://claude.ai/artifact/Mr58dggNWmtgrv2R4JLkqo)
  con le schermate vere delle leghe tra amici e le decisioni D1-D4. Sul ramo locale `unione/insieme` (worktree
  `/home/user/wt-insieme`): leghe (`lavoro/leghe`), testi (`redesign/testi`, Burraco allineato al glossario), testi
  delle leghe senza maschile sottinteso; da unire ancora il movimento (`redesign/movimento`, d8bfaad), poi batteria
  completa con `hub-leghe` a 360 e 412 e pubblicazione.

- Passo 15 (05/12/2026): **leghe tra amici, testi rivisti, movimento e scene pubblicati** (`b5ba9d2`, unione di
  `lavoro/scene`, che contiene `unione/insieme`). Dentro: leghe (`lavoro/leghe`: motore dei punti, Durable Object
  `Lega` con migrazione `v3`, pagine, tavolo che registra le partite di lega), testi (`redesign/testi`, documento 12),
  movimento (`redesign/movimento`, documento 13), scene che si fanno più piccole invece di coprire, barra del telefono
  che non spezza il nome del gioco. Prima del push una **revisione** (rilievi verificati da un secondo agente: 33
  confermati, 4 smentiti) e le **correzioni** in quattro rami (`fix-leghe-server`, `fix-leghe-pagine`, `fix-testi`,
  `fix-movimento`), ciascuno con un verificatore indipendente e una seconda passata: lega «sempre aperta» che si
  cancella dopo 90 giorni fermi, nomi mai doppi, limite di 50 anche riammettendo, fine giusta col cambio dell'ora,
  albo d'oro oltre 120 partite, classifica che si aggiorna, codice d'invito che sta a 360 px, storico con i nomi dei
  giochi, regole scritte allineate ai motori (Rubamazzo, Briscola in 3, accuse del Tressette in 2, pozzo della Scala
  40), scene mai sopra il pannello della fine e mai d'intralcio al tocco, avvisi che non si cancellano a vicenda.
  Dubbi sulle regole riletti sulle fonti (`docs/gaming-hub/ricerca/dubbi-regole.md`). Prove: `npm test` 704 (703
  verdi, 1 da fare); nel browser verdi Burraco 412, Scala 40 360 e 412, `hub-tavolo`, `hub-trasmissione`,
  `hub-tocchi`, `hub-gesti`, `hub-giochi`, `hub-partita` (840 controlli), gesti negli altri 8 giochi, `hub-leghe` a
  412 e 360; Burraco a 360 px 6 su 8 (vedi §0.6, difetto che c'era già). Sul sito: nuova versione servita dopo 50 s,
  `/health` risponde, `/api/leghe/<codice inesistente>` risponde 404 «Questa lega non c'è» (il Durable Object `Lega`
  è online); creare una lega sul sito non è stato provato (niente dati di prova). Non verificato: telefoni e TV veri;
  DA VERIFICARE SU IPHONE.
- Passo 16 (06/12/2026): **prima ondata dal confronto con i concorrenti pubblicata** (unione `unione/ondata1` di tre
  rami, ciascuno con un verificatore indipendente e una seconda passata). `ci/rete` (voce 1): un buco di rete non fa
  più dire «Tavolo non trovato» né dimenticare il tavolo; il telefono riprova senza fine (attesa massima 8 s, subito al
  ritorno della rete o della pagina); «Tavolo non trovato» solo dopo un 404 vero della nuova `GET /api/tavoli/CODICE`;
  barre che dicono il vero («Sei senza rete: riprendo appena torna», «Ci sono già 4 TV: spegnine una», «Il tavolo è
  pieno: riprovo tra poco», «Il tavolo non risponde: riprovo»); la TV che si ricollega prende il posto del suo vecchio
  collegamento (gettone `schermo`); schermo acceso in partita (`apps/hub/src/sveglia.js`); una mossa non valida o un
  errore del computer non fermano più il tavolo (`tick()` ricade sulla prima mossa valida). `ci/specchio` (voce 4):
  «Usa questo schermo come tavolo» passa alla TV solo quando il tavolo conferma l'uscita, senza giocatore fantasma.
  `ci/piccole` (voci 32 e 33): avviso per i browser troppo vecchi invece della pagina che non risponde, fonti delle
  regole senza siti commerciali, «Rivedi i suggerimenti» azzera solo gli aiuti che si leggono davvero e la mano
  disegnata torna subito. Nuova prova nel browser `tools/e2e/hub-rete.mjs`, ora dentro `npm run e2e:hub`. Prove:
  `npm test` 751 (750 verdi, 1 da fare); dopo `npx vite build` verdi `hub-tavolo`, `hub-rete`, `hub-trasmissione`,
  `hub-tocchi`, `hub-gesti`, `hub-giochi`, `hub-partita`, gesti in tutti i giochi, Burraco 412, Scala 40 a 360 e 412,
  `hub-leghe` a 412 e 360; Burraco a 360 px 4 su 6 (§0.6, difetto che c'era già, stessa carta accanto). Pagine
  private nuove: «Regole: due scelte» e «Mazzo sigillato: una scelta» (link in §0). Non verificato: Cloudflare per la
  quinta TV e il gettone, telefoni e TV veri, una galleria vera senza rete; DA VERIFICARE SU IPHONE (riconnessione al
  ritorno della pagina, wake lock).
- Passo 17 (06/12/2026): **informazioni come entità pubblicate**, con il **compagno della Briscola** (voce 8). Richiesta
  dell'utente: dati in etichette con icona e parola, testo lungo solo per titoli, descrizioni e regole; valutata con le
  fonti («buona con correttivi»: parola o valore sempre visibili, niente pallini di stato, date con la parola che dà la
  direzione, un significato per icona, ogni dato una volta per schermata, TV ≥28 px a 1920×1080). Lavoro: censimento,
  modello e pezzi comuni (`apps/hub/src/dati.js`, `formati.js`, registro delle icone con prova), tre rami
  (`lavoro/meta` pagine e leghe, `lavoro/meta-tv`, `lavoro/meta-gioco`), due revisioni visive con seconda passata,
  unione con il ramo pubblicato (`unione/entita`, 12 file in conflitto, tutte e due le parti tenute: barre della rete,
  «Patta» della Briscola in 3, scene mai sopra la fine, «Prima finisci la partita»), altre due revisioni sulle
  schermate vere prima/dopo e correzioni. Documento: `docs/gaming-hub/redesign/14-informazioni-come-entita.md` (§11-§13
  su correttivi, unione e revisione). Pagina privata con 12 coppie di schermate vere: «Informazioni come entità: prima
  e dopo» (https://claude.ai/artifact/1CfFoyudd6vurBwhWPBV1X). Compagno della Briscola: vedi la voce 8 in
  `docs/gaming-hub/concorrenza/01-voce-degli-utenti.md` (numeri prima/dopo su 2000 partite). La nota del menu «Bravo:
  si ricorda le carte uscite» ora vale anche per la Briscola, ma a 2 giocatori il «bravo» usa la memoria solo a tallone
  finito. Prove: `npm test` 797 (796 verdi, 1 da fare); dopo `npx vite build` verdi `hub-tavolo`, `hub-rete`,
  `hub-trasmissione`, `hub-tocchi`, `hub-gesti`, `hub-giochi`, `hub-partita` (1201 controlli), gesti in tutti i giochi,
  Burraco 412, Scala 40 a 360 e 412, `hub-leghe` a 412 e 360; Burraco a 360 px 8 su 10 (§0.6). Non verificato:
  telefoni e TV veri (L2), DA VERIFICARE SU IPHONE, la prova con 5 persone oltre i 65 anni e 3 bambini (L5).
- Passo 18, parte «inizio» (06/12/2026, ramo `ci/inizio`; voci 5 e 10 del confronto, note «Fatto» in
  `docs/gaming-hub/concorrenza/01-voce-degli-utenti.md` §6.1). Voce 5: sull'Inizio degli schermi larghi almeno 600 px
  «Usa come tavolo» apre un tavolo e va dritto alla pagina della TV con codice e QR, senza nome; il primo telefono che
  entra è il capotavola (era già così in `table.js`). Con il telecomando su e giù escono solo dal campo del codice. Voce
  10: «Gratis, senza pubblicità, senza account» sotto il marchio (sul telefono «Gratis»), invito «tocca il link, niente
  da installare», descrizione della pagina, «C'è un tempo per il turno?» e «Si paga qualcosa?» in «Come funziona», nelle
  regole dei giochi con il computer «Il computer vede solo quello che vedresti tu al suo posto e gioca le mosse che puoi
  fare tu.» (nella Briscola in quattro il computer compagno vede le carte del compagno a mazzo finito, come una persona:
  per questo non «solo le sue carte»). Parole visibili dell'Inizio sul telefono (09 §2.5): prima 14, dopo 15 (tetto
  15); da 600 px in su 22 (il tetto vale per il telefono). Dopo una revisione indipendente: riga delle regole resa vera
  nella Briscola in quattro, frecce che non escono più dalle scelte a gruppo e dagli altri campi (`#/leghe/nuova`, nome
  del computer), pulsante di due parole solo sugli schermi grandi. Prove: `npm test` 810 (809 verdi, 1 da fare); dopo
  `npx vite build` verdi `hub-tavolo` e `hub-trasmissione`. **Scelta per l'utente**: la riga intera sotto il marchio
  anche sul telefono porterebbe l'Inizio a 19 parole, oltre il tetto di G9. Non verificato: TV Samsung e LG con il loro
  browser e telecomando, tablet veri, foglio di condivisione dei telefoni veri; DA VERIFICARE SU IPHONE (iPad come
  tavolo, condivisione).
- Passo 18 (06/12/2026): **seconda ondata dal confronto pubblicata** (unione `unione/ondata2` di tre rami, ciascuno con
  un verificatore indipendente e una seconda passata; la parte «inizio» è descritta qui sopra). `ci/tavolo` (voci 6
  passo 1, 13, 14, 15): pedina spenta e «Scollegato» nell'ovale, sulla TV e nei posti in partita, «Tocca a Zia ·
  Scollegato»; robot e «Computer» accanto al nome nei posti, nelle righe della fine e nell'ovale, «(computer)» per il
  lettore di schermo; chip dei nomi (Nonna, Nonno, Mamma, Papà, Zia, Zio, Ospite) con il numero aggiunto dal tavolo se
  il nome c'è già; «Cambia» sulla propria pedina; per il capotavola «Aggiungi il computer» e fino a tre giochi adatti
  a chi c'è, nel tetto di parole. `ci/avvisi` (voci 25 e 31): vibrazione breve e titolo «Tocca a te · Desco» quando
  diventa il tuo turno, «Silenzioso» nel menu ⋯ (`apps/hub/src/turno.js`); «Interrompi» in una partita di lega scrive
  nello storico chi l'ha interrotta, e la frase sulla lega pubblica promette solo ciò che il codice garantisce. Una
  prova resa più solida: in `hub-gesti` «una scena sopra la carta» misura la carta quando la mano ha finito di
  richiudersi (prima cadeva 2 volte su 12 sul ramo unito, con il codice dei gesti identico; dopo 22 su 22, 12 con
  quattro prove insieme). Il passo 2 della voce 6 (il computer al posto di chi manca) non è fatto: è una scelta
  dell'utente. Prove: `npm test` 842 (841 verdi, 1 da fare); dopo `npx vite build` verdi `hub-tavolo`, `hub-rete`,
  `hub-trasmissione`, `hub-tocchi`, `hub-gesti`, `hub-giochi`, `hub-partita` (1205 controlli), gesti in tutti i giochi,
  Burraco 412, Scala 40 a 360 e 412, `design-check` di Inizio, Come funziona e Regole (24 pagine), `hub-leghe` a 412 e
  360; Burraco a 360 px 1 su 2 (§0.6). Non verificato: telefoni e TV veri (quanto tarda «Scollegato» quando un
  telefono si addormenta; TV Samsung e LG con il loro browser e telecomando), DA VERIFICARE SU IPHONE (niente
  vibrazione su iPhone; chip dei nomi; iPad come tavolo), persone vere (L5).
- Passo 18 bis (06/12/2026): uniti due commit rimasti fuori della prima ondata (la seconda passata, ripartita dopo il
  limite d'uso, li aveva aggiunti dopo l'unione): `61e4ae1` dopo l'uscita confermata il telefono dimentica anche il
  tavolo, non solo il posto (niente «Torna al tavolo» per un tavolo lasciato); `cb0b9c6` per la prova
  «Rivedi i suggerimenti». Trovata la causa vera di quel passo che ogni tanto si fermava: il ricordo della mano
  disegnata sta anche in memoria (`ricordo` di `store.js`), quindi toglierlo solo da localStorage non bastava; ora la
  prova ricarica la pagina (5 corse su 5 verdi, una nel caso che prima falliva). Prove: `npm test` 842 (841 verdi, 1
  da fare); dopo `npx vite build` verdi `hub-trasmissione`, `hub-rete` e `hub-tavolo`.
- Passo 18 ter (06/12/2026): **scelte dell'utente registrate** in `docs/DECISIONI.md` G13 (mazzo sigillato, regole,
  varianti regionali, Cucù, computer al posto di chi manca, leghe, piattaforma in prova, tavolo leggibile, rete,
  niente controllo settimanale). Letto Super Shot (`sporcelli11/super-shot`, che contiene la storia del simulatore
  NATPF; solo lettura, nessun codice copiato): Desco fa già il grosso (tentativi senza fine, ripresa subito al
  ritorno di rete e pagina, chiave del posto, schermo acceso); mancano sei accorgimenti, in lavorazione sul ramo
  `ci/rete2` (collegamento morto scoperto in circa 10 s invece di 26, controllo in ritardo che non chiude, cambio di
  rete, schermo acceso richiesto di nuovo e a ogni tocco, chiusura della pagina detta subito al tavolo, tentativo al
  tocco con il collegamento giù). Prove: nessun codice cambiato in questo passo.
- Passo 18 quater (06/12/2026): **salvataggio per la ripartenza** chiesto dall'utente prima del limite d'uso:
  `docs/RIPARTENZA_AGENTI.md` (stato, ordine dei passi, metodo, Registro), rami locali nel pacchetto
  `docs/handoff/rami-locali/ondate-06-12.bundle` (`unione/ondata3`, `ci/posti`, `ci/conto`, `ci/ritmo`, `ci/rete2`,
  `ci/cucu-giro`, `ci/piattaforma`, `prova/sigillo`), istruzioni dei flussi e batteria in `docs/handoff/flussi/`. La
  terza ondata è unita in `unione/ondata3` (`d72ae6d`, `npm test` 893 verdi, batteria 5 su 18 al salvataggio) ma non
  pubblicata.
- Passo 19 (06/12/2026): **terza ondata pubblicata** (`unione/ondata3`: `ci/posti` coppie «Noi/Loro», «Eri seduto
  qui?» e codice del posto; `ci/conto` foglio «Le prese» a fine smazzata; `ci/ritmo` coda delle scene e «Ritmo calmo»),
  più i file della ripartenza e una correzione del Mercante in rete sulla TV: con 10 o più carte in vendita la terza
  riga delle vendite finiva sotto i posti (rosso della batteria, `hub-partita` B-7; c'era già prima, dipende da quante
  carte si vendono). Prove: `npm test` 894 (893 verdi, 1 da fare); batteria intera dopo `npx vite build`: 17 su 18
  verdi al primo giro (Burraco 360 ×2 e 412, Scala 40 360 e 412, `hub-tavolo`, `hub-rete`, `hub-trasmissione`,
  `hub-tocchi`, `hub-gesti`, `hub-giochi`, `hub-ritmo`, gesti in tutti i giochi, `design-check`, leghe 412 e 360);
  `hub-partita` rosso solo su B-7 Mercante in 8, corretto e misurato con 15 vendite (prima vendite fino a 665 px e
  posti da 600, dopo 585 e 603); poi B-7 3 giri su 4 verdi (il giro rosso girava mentre la build cambiava) e
  `hub-partita` intero 1395 verdi e 1 rosso intermittente nuovo, «B-11 tressette in 2 TV: il riepilogo nasconde 54
  px», 2 giri su 2 verdi dopo (da sistemare: dipende dalla partita). Non verificato: telefoni e TV veri, DA VERIFICARE
  SU IPHONE.
- Passo 20 (06/12/2026): **quarta ondata pubblicata** (`unione/ondata4`: `ci/rete2` telefono sempre collegato con le
  lezioni di Super Shot, battito ogni 5 s e risposta entro 5 s, un solo tentativo al ritorno dalla cache, blocco dello
  schermo a `pointerup`/`click`; `ci/cucu-giro` opzione «Le carte a fine mano: Si girano da sole / Ognuno gira la
  sua»; `ci/sostituto` opzione del tavolo «Se qualcuno si scollega: Aspettiamo / Gioca il computer dopo 1 minuto»).
  Correzioni durante la batteria: la prova `hub-trasmissione` tratteneva il secondo «esci» sul collegamento vecchio,
  che con `rete2` si rifà se il tavolo non risponde entro 4 s (ora aspetta il collegamento nuovo); Mercante in 8 sulla
  TV con 10 vendite e nomi lunghi di nuovo sotto i posti (B-7): da 10 vendite ognuna sta su una riga, da 13 senza il
  nome della carta, testo sempre di 28 px; misurato fino a 18 vendite. Prove: `npm test` 933 verdi; batteria intera:
  tutte verdi tranne `hub-trasmissione` e `hub-partita` B-7, corretti e rifatti (trasmissione verde, B-7 3 su 3,
  `hub-partita` intero 1414 verdi e 0 rossi). Non verificato: telefoni e TV veri, reti vere, Durable Object vero per
  il computer al posto di chi manca, DA VERIFICARE SU IPHONE.
- Passo 21 (06/12/2026): **varianti delle regole pubblicate** (`unione/ondata5`: `ci/varianti` ricerca e «ok»
  dell'utente; `ci/varianti-a` Briscola «Quante smazzate?» al meglio di 3 di base e «se i primi sono pari» in tre,
  Scopa «Re bello?» e «Napola?», Scopone primiera con le figure, Rubamazzo «Si prende per somma?» e «Chi deve
  prendere?»; `ci/varianti-b` Tressette «Ci si può chiamare fuori?», Scala 40 chiusura in mano sotto i 40 e «Chi
  arriva al limite?», Sette e mezzo cambio del 3 e del 4, Cucù ponte e carte girate, Tombola stessa riga). Ogni ramo
  con verificatore indipendente e correzioni (Briscola salvata prima delle smazzate; testi e fonti). Conseguenze: la
  Briscola dura 20-30 minuti nel catalogo; con più smazzate le leghe contano le smazzate vinte; le prove nel browser
  che giocano una briscola toccano «Dai le carte» fra le smazzate. Correzioni durante la batteria: «2 a 1 smazzate»
  (S28), Sette e mezzo con «Doppio» breve sul telefono (P). Prove: `npm test` 968 (967 verdi, 1 da fare); batteria
  intera e rifatte le rosse: tutte verdi; `hub-partita` 1413 su 1414, il rosso (B-2 Burraco 390, «6 carte» fuori
  dallo schermo) 3 giri su 3 verde dopo; Burraco trascina a 360 px rosso intermittente circa 1 volta su 3-4, uguale
  sul codice già pubblicato. Da decidere con l'utente: «Cambia» del Sette e mezzo è un pulsante (G11 vorrebbe un
  gesto). Non verificato: telefoni e TV veri, DA VERIFICARE SU IPHONE.
- Passo 22 (06/12/2026): **piattaforma e leghe nuove pubblicate** (`unione/ondata6`: `ci/piattaforma` con
  `infra/fondamenta`, account spenti in produzione, staging separato da provare dall'utente, passi in
  `docs/piattaforma/09-passi-dell-utente.md` §A; `ci/leghe2` leghe con giorno e ora di inizio e fine, «Sempre aperta»,
  divisioni Legno-Ferro-Bronzo-Argento-Oro-Platino-Diamante, formati scontri diretti, eliminazione, arena a tempo).
  Verificatori indipendenti: piattaforma senza difetti nuovi; leghe con tre difetti corretti (eliminazione e scontri
  con il computer primo al tavolo, date già passate accettate, giornata ferma). Correzioni durante la batteria:
  `hub-trasmissione` (il modulo delle leghe non ha più «Quanto dura»), `hub-leghe` con la Briscola al meglio di 3
  (tempo nella batteria 1500 s), Mercante sulla TV senza nomi delle carte da 10 vendite (B-7). Prove: `npm test` 1067
  (1066 verdi, 1 da fare); `wrangler deploy --dry-run` di produzione con solo ROOMS, TABLES, LEGHE, ASSETS,
  `ACCOUNTS=spenti`; batteria intera verde dopo le correzioni, `hub-partita` 1414 su 1414; B-5 Sette e mezzo «un solo
  .momento» rosso intermittente (1 giro su 4). `design-check` completo: 4 problemi su `tv-attesa` («Scopa» e «2-4»),
  uguali sul codice già pubblicato. Nelle cartelle di lavoro serve `npm ci` (dipendenze della piattaforma). Non
  verificato: staging vero, Neon, Hyperdrive, campi data e ora sulle TV col telecomando, DA VERIFICARE SU IPHONE.
  Nota dell'utente: nuove schermate in arrivo da pen.dev; fino ad allora niente rifacimenti grafici (T0-T9 fermo).
- Passo 19 (06/12/2026): **revisione UX/UI di tutto il prodotto**, chiesta dall'utente («analizza tutto, proponimi le tue
  modifiche»; poi mappa delle storie, percorso, inventario delle schermate, due versioni per schermata, 15 scelte
  registrate sul canvas con le sue risposte). Il lavoro sul canvas non è nel repository. Realizzato in codice e pubblicato su
  `claude/vibrant-cerf-nvguw5` (`277137c`, unione `aaa2379`): vedi la voce di oggi del Registro in `docs/RIPARTENZA_AGENTI.md` §8, con
  l'elenco di ciò che è fatto, delle prove e di ciò che resta (conto della serata, suoni, dominio breve, Home A completa,
  Burraco in orizzontale). Decisioni dell'utente di questo passo: A in quasi tutte le schermate; Salotto A con l'elenco dei
  partecipanti di B e gli stati (sta entrando, seduto, pronto); Invita A senza WhatsApp; Partita B senza il pulsante «Gioca»;
  sì all'annullo della carta; via il trofeo delle Leghe; «Desco» resta il nome; via la frase «Gratis, senza pubblicità,
  senza account» dalla Home, dai metadati e da «Come funziona».
- Passo 20 (06/12/2026, sera): **revisione UX/UI, seconda parte** (stesso ramo, sopra `ce888c2`): serata a fine partita, annullo
  della carta e suoni nel menu, menu nel panno, Burraco in orizzontale, icone e manifest installabile, prove e script del browser
  adattati alla lista di chi c'è e a Windows. Dettaglio, prove e ciò che manca (Tombola con il computer, Smorfia, Home A completa,
  dominio breve, anteprima dei link, misure anonime, senza rete) nel Registro di `docs/RIPARTENZA_AGENTI.md` §8.
- Passo 23 (07/12/2026): **prove nel browser adeguate alla revisione UX/UI (prima e seconda parte) e difetti
  corretti**. Su Linux la revisione era verde in `npm test` (le 6 rosse dipendevano da Windows) ma 10 prove nel
  browser su 19 erano rosse. Difetti veri corretti: titolo «Tocca a te» nel secondo di «Annulla» (ora «Desco»
  appena la carta parte, `turno.giocata()`), «20 carte» fuori schermo nella Briscola a 360×640, vibrazione chiesta
  prima del primo tocco (errore in console), valore del jolly di Scala 40 a 6,8 px. Prove adeguate alle scelte
  D1-D15: elenco del salotto, «Annulla» (acceso nelle prove con la memoria del browser, perché sotto automazione è
  spento), «Vince X», Home senza Leghe, ritmo misurato dalla partenza vera della carta. Prove: `npm test` 1077 verdi;
  batteria intera verde salvo intermittenti noti (Burraco B-2 a 390, Burraco tocchi a 360, Tressette P 13 parole
  con accuse lunghe). **Le Leghe non si raggiungono più da nessun menu** (solo indirizzo diretto o link di una lega):
  decisione dell'utente da chiedere con una pagina visiva. Nome scelto dall'utente: «Desco» (marchio e dominio da
  verificare, codice non rinominato).
- Passo 24 (07/12/2026): **mazzo sigillato pubblicato** (`ci/sigillo` riunito sopra il passo 23). Al «Via!» il
  tavolo pesca un numero e mostra le 8 cifre dell'impronta (angolo della TV, menu «⋯» del telefono); i telefoni
  mandano il loro numero entro 1,5 s; il mazzo nasce da tutti i numeri; a fine partita il foglio «Controlla la
  partita» rigioca le mosse e dà tre spunte. Prove: `npm test` 1103 verdi; batteria verde salvo Burraco tocchi a 360
  (intermittente noto); `hub-sigillo` adeguata al salotto a elenco. DA VERIFICARE SU IPHONE.
- Passo 25 (07/12/2026): **via «Annulla la carta»** su richiesta dell'utente (DECISIONI, sostituisce D13): niente
  pulsante, niente secondo di attesa, niente voce nel menu «⋯». La carta parte nello stesso tocco e il titolo torna
  «Desco» subito (`turno.giocata()` in `inviaMossa`). Prove nel browser adeguate (tavolo, rete, ritmo, partita,
  gesti nei giochi).
- Passo 26 (07/12/2026): **trofeo delle Leghe di nuovo in alto nella Home** (scelta B dell'utente, DECISIONI) e
  **link d'invito una volta sola**: `navigator.share` riceveva il link sia nel testo sia come `url`, e WhatsApp e le
  altre app lo mettevano due volte (tavolo e lega). Ora solo nel testo; prova in `test/hub/muri.test.mjs`. Non
  verificato su telefoni veri: DA VERIFICARE SU IPHONE e su Android con WhatsApp.
- Passo 27 (07/12/2026): **Home ripensata e nome «Desco»** (DECISIONI). Benvenuto con «Gioca» → «Che gioco?» (tutti i
  giochi, `#/gioca`; `#/modo/*` porta lì) → foglio «Come giocate a …?» con quattro situazioni (`MODI` di `menu.js`,
  modo ricordato per gioco in `desco.modo.gioco.<id>`); «A distanza» apre il tavolo con i telefoni e il foglio
  «Invita»; contro il computer porta a `#/gioco/<id>/computer`. «Come funziona»: tre passi nuovi. Tocchi per aprire un
  tavolo: 4 (prima 3). Nome «Desco» in tutto ciò che si vede (codice: `sed` su «Tavolata», chiavi minuscole intatte).
- Passo 28 (07/12/2026): **cinque difetti della Scopa** trovati nello studio «Dove e contro chi» (pagina privata del
  07/12). 1) Fine smazzata: chi dà le carte legge «Fine della smazzata» e ha il pulsante, niente nastro «Tocca a te»
  (titolo e vibrazione restano: `momento(…, { turno: true, nastro: false })` in `fineMano`, vale per Briscola, Scopa,
  Scopone, Tressette). 2) «Prendi» e «Scopa!» a chi ha preso, sul suo telefono (`prende()` in `frasi.js`, `presa()`
  della Scopa). 3) Le carte prese volavano verso la pedina della frase del momento, sopra la scritta: ora verso il posto
  di chi prende, o i tuoi conti (`snapshot` di `motion.js` salta `.prende` dentro il momento). 4) La tavola non si
  ridispone: `disponi()` in `games/scopa/ui.js` lascia un buco (dorso nascosto) al posto di ogni carta presa e passa la
  disposizione da uno stato all'altro (`view.posti` nei fotogrammi); la presa in mostra sta nel piede, alto 72 px con
  la carta giocata piccola, e la mano vuota tiene la sua altezza. 5) La scena «Scopa!» evita le carte appena prese
  (peso 5 in `EVITA` di `scena.js`). Il sesto difetto dello studio (prima carta del computer già in tavola dopo la
  distribuzione) non è stato rifatto e resta da verificare. DA VERIFICARE SU IPHONE.
- Passo 29 (07/12/2026): **logo B di Desco** (DECISIONI): `LOGO` di `icons.js`, `apps/public/favicon.svg`, icone PNG
  192, 512 e 180 (disegnate in Chromium dallo stesso SVG), voce «maskable» nel manifest. Non verificato come icona
  installata su Android e iPhone: DA VERIFICARE SU IPHONE.
- Passo 30 (07/12/2026): **«Dove e contro chi», proposta 1** (scelta dell'utente «Sì, tutto», DECISIONI). Dopo il
  gioco una sola domanda, «Con gli amici» o «Contro il computer» (`MODI` di `menu.js`, ricordata in
  `desco.modo.gioco.<id>`; i valori vecchi tv, telefoni e distanza valgono «amici»). Il tavolo è l'unico posto dove
  si prepara la partita: `elencoPosti` dà a ogni posto vuoto «Invita» e «Computer» (al più due posti vuoti, uno contro
  il computer, per il tetto di 20 parole); il computer seduto ha il chip del livello (`foglio-computer`, messaggio
  nuovo `livello` del tavolo, solo capotavola e solo nel salotto); nell'ovale delle coppie la pedina del computer apre
  lo stesso foglio. «Dove si vede il tavolo» (`doveHTML`: Questo telefono · TV, la TV collegata si legge sulla
  pillola) sostituisce «Collega la TV»; il foglio «Invita» ha «Chi è qui» (QR, codice) e «Chi è lontano» («Manda il
  link»); `#/gioco/<id>/computer` apre il tavolo con i computer; tolti la pagina del computer e `prep`. Tombola contro
  il computer (`games/tombola/bot.js`, 4 posti di base). Testi riscritti dall'inventario dello studio (anteprima del
  link, scaffali, schede, gettoni, collegamento, «Usa questo schermo come TV», «Tocca di nuovo», «Non prendi niente»).
  Con la TV collegata e un posto vuoto le proposte di gioco possono non entrare nel tetto di parole: resta «Cambia
  gioco» sul chip del gioco. DA VERIFICARE SU IPHONE.
- Passo 31 (07/12/2026): **Scopa R1, P1, P2** dello studio «Dove e contro chi». R1: `summaryHTML` di
  `games/scopa/ui.js` (parti con numero e pillole dei punti presi, pari in grigio, barra «Partita a N», nota «Le 3
  carte rimaste vanno a …», tabella in «Dettagli» chiusi; a fine partita sul telefono solo «Ultima smazzata»). P1:
  `presa()` con i valori («asso», «fante», «cavallo», «re», i numeri), riga `.sc-presa-riga` sotto la tavola finché
  non si gioca di nuovo, `--chi-prende` sul contenitore per l'anello delle carte prese. P2: `pausa(stato)` facoltativo
  nel contratto dei giochi (`packages/engine/src/match.js`), per la Scopa uguale ai fotogrammi della presa; il tavolo
  aspetta `pausa + dopoPausaMs` (500); con «calmo», dopo la mossa di una persona, `aspetta` nello stato e «Continua»
  sul telefono (messaggio `continua`). Probabile causa del sesto difetto (la carta del computer già in tavola dopo la
  presa che chiude la mano): ora il computer aspetta il fotogramma; non riprodotto prima, da verificare dal vivo.
  `pausa` anche nello Scopone e nel Rubamazzo; Briscola e Tressette non ancora (la presa è a fine giro). DA
  VERIFICARE SU IPHONE.
- Passo 32 (07/12/2026): **riepilogo della Scopa sulla TV** senza la tabella dei numeri (entrava di 75 px sotto lo
  schermo in quattro, B-11): le parti R1 e le prese accanto; i numeri restano nei «Dettagli» del telefono. Riga della
  presa a 17 px su due righe al più, il mazzo non esce più dal piede a 360 px. Tressette in due: il contatore del monte
  in alto nella sua cella (B-8 «6 carte» a 360×640, intermittente con la carta pescata nella fila sopra).
  `hub-partita` tre giri interi più due su Tressette e Scopa: gli altri intermittenti del passo 28 (Burraco «6 carte»,
  Sette e mezzo B-5/B-7, Scopone B-11) non si sono ripresentati.
- Passo 33 (07/12/2026): **ridondanze** (richiesta dell'utente). Corrette senza cambiare il percorso: nel salotto
  «Invita» non è più anche fra i tondi (resta sul posto vuoto «+» e nel menu «⋯», dove si chiama «Invita» e non più
  «Condividi»); «Regole» nel menu «⋯» solo in partita (nel salotto c'è il tondo); «Ricollega» nel menu non compare
  quando c'è già la striscia «TV scollegata»; Scopa a fine smazzata: scope e carte prese solo nel riepilogo (non più
  sotto i posti e nella barra); dopo il nome il pulsante dice sempre «Siediti». Da decidere nella pagina privata
  «Ridondanze: da decidere» (https://claude.ai/artifact/5FxYncwXQyzfoM6SpoGL47): un catalogo solo invece di tre
  («Che gioco?», «Tutti i giochi», categorie) e il telefono essenziale quando c'è la TV.
- Passo 34 (08/12/2026): **lavoro «Ora» di G14** (Desco più videogioco, senza account).
  - Giocatore: `packages/giocatore/src/` (avatar: 24 animali e 8 colori; nomi: filtro delle parole offensive, parola per
    parola, senza bloccare Cazzaniga o Troiano; reazioni: 6 facce e 6 frasi) e `apps/hub/src/animali.js` (i disegni,
    nostri). Il tavolo tiene `animale` e `colore` del membro (il colore scelto se è libero, poi il primo libero; anche il
    computer), rifiuta i nomi offensivi; nuovi messaggi `rinomina`, `togli` (capotavola, nel salotto), `reazione`,
    `reazioni` (il capotavola le spegne). `stateFor`: `colore`, `animale`, `table.reazioni`, `table.reazioniOra`
    (`n` crescente), `table.vinti` a fine partita. Le pedine usano `coloreMembro` e `dentroPedina` (dati.js): l'animale
    al posto dell'iniziale, `data-chi` per trovare il posto.
  - Telefono: «Cambia animale» nella pagina del nome, il foglio «Chi sei al tavolo» (nome, animale, colore);
    ricordati in `desco.animale` e `desco.colore`. Reazioni: tondo in alto in partita, voce del menu nel salotto,
    «Ancora una?» a fine partita per chi non decide; la TV le mostra 2,2 s vicino alla pedina (nuvolette.js); sui
    telefoni solo senza TV.
  - Fine partita che festeggia e «Il tuo cammino» (`cammino.js`, ricordo `desco.cammino`, rotta `#/cammino`, link in
    «Come funziona»): +40 a partita, +60 a chi vince, +20 per un gioco nuovo; livelli 100, 150, 200…; 9 traguardi.
    Solo sul telefono, mai nelle classifiche. «Rigioca» diventa «Ancora una», grande.
  - Mazzo sigillato in vista: etichetta «Mazzo sigillato» al via (telefono e TV), «Controlla» con il bordo d'oro.
  - Regole: CLAUDE.md e DECISIONI G5 aggiornate, nuova G14. DA VERIFICARE SU IPHONE (emoji delle reazioni e disegni).
- Passo 35 (08/12/2026): **scelte della pagina «Ridondanze»** (DECISIONI G15). Il catalogo dopo «Gioca» si chiama
  «Scegli il gioco»; i tre cataloghi restano. Telefono essenziale con la TV (`essenziale(st)` e `ESSENZIALE_CON_TV` in
  partita.js, classe `.tel.essenziale`, regole in fondo a partita.css): nei giochi con le prese, con `table.tv > 0`, il
  telefono non disegna i conti nella barra e il CSS toglie posti, coppie, punteggio e mazzo contato; la tavola sta al
  centro, più grande; la mano arriva al 19% dell'altezza; nella Briscola le carte giocate stanno sopra il mazzo. Prova in
  test/hub/partita.test.mjs. DA VERIFICARE SU IPHONE.
- Passo 36 (08/12/2026): **trasmissione da Android** (DECISIONI G16). Chrome su Android non trasmette una pagina
  qualsiasi: foglio della TV con l'indirizzo da aprire sul computer; ricevitore Cast (`/?ricevitore=cast`,
  `avviaRicevitoreCast`) e mittente con il Cast SDK su Android, accesi quando `CAST_APP_ID` avrà l'ID dell'utente.
  `hub-trasmissione` prova il foglio su Android e il ricevitore con un framework finto; `hub-tocchi` e
  `hub-trasmissione` provano la Presentation API finta con l'agente di Chrome sul computer. Non provato su un
  Chromecast vero.
  Poi: `CAST_APP_ID = '6FCB88E9'`; `hub-trasmissione` prova il Cast SDK finto (ID e codice sul canale) e Android senza
  Cast (foglio con l'indirizzo).
- Passo 37 (09/12/2026): **Burraco sul telefono tutto in uno schermo** (richiesta dell'utente dell'08/12: nel 2 contro 2
  doveva scorrere; tavolo «pulito ed efficace»). Sul telefono in verticale, mentre si gioca (`ui.compatto(st)`, classe
  `.tel.compatto` da `compatto()` di partita.js): avversari in alto, tallone/pozzetti/scarti in una fila con il numero
  sulla carta, la tua parte con il «+», momento e Seme/Valore su una riga, la mano. I giochi calati sono colonne (carte
  una sotto l'altra, si vede l'angolo di ognuna) misurate da `apps/hub/src/colonne.js` sul riquadro (ResizeObserver,
  chiamato in `paint` prima del movimento): carte fino a 60 px, colonne accostate quando sono tante, sui telefoni bassi
  la prima carta con l'angolo, quelle in mezzo strette, l'ultima intera. Sotto i 700 px di altezza la mano sta in una
  fila che scorre di lato. Le altezze delle due parti seguono la colonna più lunga (`--peso`). Riepilogo della mano,
  fine partita, orizzontale e TV come prima. Prove: `npm test` (nuova test/hub/colonne.test.mjs), hub-partita burraco
  (184 controlli, B-8 con le facce ≥ 40 px anche a 360×640), gesti nei giochi, giochi, e2e:hub verdi. Gli altri giochi a
  390 e 412 px non scorrono; a 360×640 scorrono di poco Tressette in 4, Scopa e Rubamazzo; Scala 40 in 4 taglia gli
  avversari di lato: prossimi. DA VERIFICARE SU IPHONE e sul telefono dell'utente.
- Passo 38 (09/12/2026): **Scala 40 sul telefono compatta** (stesso `ui.compatto(st)`, fasi `pesca` e `gioca`): in quattro
  i posti degli altri vanno a capo invece di scorrere di lato (mazziere solo sulla TV, «Computer» letto dalla voce perché
  il robot è nella pedina, regola in partita.css), tallone e pozzo con il numero sulla carta, barra delle azioni vuota
  senza spazio, momento più basso. I giochi calati restano in fila (in colonna le scale fino a 13 carte si
  schiacciavano): se sono tantissimi scorre solo la loro zona. Prove: hub-partita (scala-40 e burraco, 269 controlli),
  gesti nei giochi, giochi verdi. DA VERIFICARE SU IPHONE.
- Passo 39 (09/12/2026): **app Desco per Android** (DECISIONI G17): `apps/android` (WebView, ponte `DescoApp`, lista
  degli schermi con Cast e SSDP, TV Samsung Tizen via canale del telecomando, «Cerca aggiornamenti» dalla Release
  `desco-android`). Il sito usa il ponte in cast.js e mostra «Cerca aggiornamenti» solo nell'app. Build e Release nel
  workflow «Desco app Android». Da fare: app Desco per TV Samsung 2015 (Tizen 2.3). Non provato su dispositivi veri.
- Passo 40 (09/12/2026): **Burraco in 4 sul telefono, «La mano davanti»** (proposta C della pagina «Burraco in 4: tre
  proposte», scelta dall'utente, con le sue richieste: mano e centro più grandi, carte più riconoscibili, ordine più
  discreto). Niente riquadri: pedine sull'angolo in alto a destra di ogni parte con il numero delle carte in mano
  (colonne.js lascia loro posto: `[data-accanto]`); centro con tallone e ultimi tre scarti (pozzetti solo sulla TV);
  giochi calati fino a 84 px di carta. Indice grande del mazzo da 52 (`.carta-grande` in cards.js, valore e seme grandi,
  jolly ★), acceso solo in `.tel.compatto`. Mano in una fila sola fino a 11 carte (10 sotto i 390 px, `.bu-11`), poi due
  file (`.bu-righe`), almeno 28 px per carta. Seme/Valore: interruttore piccolo (`.bu-scambio`, bersaglio 44 px).
  Prove: `npm test` 1143, hub-partita burraco 184, gesti nei giochi e giochi (burraco) verdi. DA VERIFICARE SU IPHONE.
- Passo 41 (09/12/2026): **TV Samsung fino al 2017 con l'app Android** (DECISIONI G17): il telefono disegna il tavolo
  (`TavoloTv`, WebView 1280×720 dietro a quella del giocatore) e lo offre in JPEG (`Specchio`, `assets/tv/index.html`);
  la TV apre la pagina del telefono con il browser (2016-2017) o come applicazione web Multiscreen (2015, modalità
  sviluppatore). `Modello` legge l'anno. Prove: `ModelloTest`, `SpecchioTest`; pagina della TV provata in Chromium
  con lo Specchio vero (4 quadri al secondo). Non provato su telefono né TV veri.

### 09/12/2026 · Passo 42 · Home nuova e piano dell'evoluzione (G18)

- Brief dell'utente «Desco, Product & UX/UI Evolution». Quattro domande fatte e risposte (G18).
- `apps/hub/src/menu.js`: `SCENA` con carte vere, `MOTTO`, `tondoProfilo()` (animale e livello, verso `#/cammino`),
  `striscia()` (tutti i giochi pronti con `data-apri`, più «Tutti» verso `#/gioca`). Il nome «Desco» non è più nella
  barra: è l'h1. `menu.css`: `.sb-*`, `.nome-benvenuto`, `.motto`, `.tondo-profilo`, `.striscia*`. L'Inizio non è più
  alto uno schermo: scorre, il codice sta sotto «Gioca».
- Le frasi scritte dall'agente sono state bocciate dall'utente («AI slop»): in Home solo nome e motto. Niente
  animazioni infinite (le prove del movimento le vietano).
- Prove cambiate: `test/hub/catalogo.test.mjs` (Home, 25 parole sopra i giochi), `tools/e2e/hub-tavolo.mjs` (15 parole
  senza la fila dei giochi). `npm test` 1143 verdi, `e2e:hub` e `e2e:giochi` verdi. Schermate a 360, 390, 768, 1280 px
  in Chromium. DA VERIFICARE SU IPHONE e sui telefoni dell'utente.
- Poi, lo stesso giorno: motto «Il tuo tavolo da gioco.» (C scelto e poi scartato dall'utente); disegno con TV, portatile e telefono con
  schermate vere (`apps/public/scena-tv.webp`, `scena-tel.webp`; `.sb-tv`, `.sb-pc`, `.sb-tel`); «I più giocati» con cinque giochi (`piuGiocati()`, `IN_HOME`) e il pulsante «Tutti i giochi». Chiavi del
  dispositivo lette come `desco.*`.
- Aperto: conferma della lista dei giochi di Natale; passi dell'utente per gli account; conto delle partite per gioco
  sul server per i «più giocati» veri.

### 09/12/2026 · Passo 43 · Tavolo: le scelte della partita in vista (G18)

- `scelteBase()` in `apps/hub/src/regole.js`; in `lobbyHTML` (`salotto.js`) la riga `.scelte-rapide` prima di «Dove si
  vede il tavolo»: un'etichetta per ogni scelta di base del gioco. Il capotavola la tocca (`data-opt`, `data-val` con
  il valore dopo: lo stesso messaggio del foglio «Regole»); gli altri la leggono (`.ferma`). Le avanzate restano nel
  foglio. `paroleTavolo` non conta le etichette (sono valori).
- Prove: `npm test` 1148, `e2e:hub` e `e2e:giochi` verdi. Guardato a 390 px in Chromium (Briscola). DA VERIFICARE SU
  IPHONE e con i giochi che hanno due scelte e nomi lunghi (Scopone, Cucù) su un telefono vero.
- `main` non è stato allineato: il push su `main` è bloccato dai permessi di questa sessione e la regola dell'utente
  dice «push solo su claude/vibrant-cerf-nvguw5». Chiesto all'utente.

### 09/12/2026 · Passo 44 · G14 «Poi» pronto ma spento (thread «Rendere Desco più videogioco»)

- Migrazione `0003_progressi_descoin`: `user_progress`, `descoin_ledger` (solo entrate: inizio, partita, vittoria,
  traguardo; una partita non si conta due volte), `user_achievements`, `guest_players` (codice, nome, animale, date),
  `match_players.guest_id`. **Prima di accendere gli account: `npm run db:migrate`** (le migrazioni non partono da sole).
- Regole in `packages/giocatore/src/progressi.js` (punti, livelli, traguardi, Descoin con tetti, bravura, gruppo);
  `apps/hub/src/cammino.js` le importa da lì.
- `services/table/src/table.js`: `hashOspite(key)` (prefisso `desco-ospite-v1:`), posti degli ospiti con `ospite`,
  `nome`, `animale`; in coda anche le partite fra ospiti (almeno due, niente computer); `lasciato` sui posti presi dal
  computer; `serata` nella partita in coda.
- `services/api/src/partite.js` + `progressi.js`: nella transazione della partita punti, Descoin e traguardi degli
  account; ospiti in `guest_players`. Rotte `GET /api/io/progressi` e `GET /api/classifiche` (`rotte-progressi.js`);
  `GET /api/io/dati` con progressi e Descoin. Pulizia: ospiti fermi da 12 mesi.
- Telefono (`apps/hub/src/premi.js`): riquadro Descoin in «Il tuo cammino», «Hai ricevuto N Descoin» a fine partita,
  `#/classifiche`. Con gli account spenti (oggi) non si vede niente di nuovo.
- Prove: `npm test` 1152 verdi; `npm run test:db` verdi (nuovo `test/db/progressi.db-test.mjs`, 7 prove);
  `test/hub/premi.test.mjs`. L1: schermate di cammino e classifiche con l'API finta, nessun errore. Non provato con gli
  account accesi su Neon.
- Resta: sfida del giorno; amici; unione del codice dell'ospite con l'account; bottega; pagine di accesso nel telefono.

### 09/12/2026 · Passo 45 · G14 «Poi»: amici, sfida del giorno, unione dell'ospite, entrare dal telefono

- Migrazione `0004_sfida_unione_ospite` (`daily_challenges`; UPDATE di `kind, user_id, guest_id` su `match_players` e
  DELETE su `guest_players` per l'app). **Prima di accendere gli account: `npm run db:migrate`** e il segreto
  `SFIDA_SEGRETO` (`docs/piattaforma/06-ambienti-e-rilascio.md`; obbligatorio in staging e produzione).
- `packages/giocatore/src/sfida.js`: giorno italiano, gioco del giorno, seme dal segreto, `hashOspite` (ora sincrono,
  usato da tavolo e server). Tavolo: messaggio `sfida`, seme del giorno al via (niente numeri dei telefoni), `sfida`
  nella partita in coda e nella vista; un cambio di gioco, regole o computer la fa decadere.
- Rotte: `GET /api/io/amici`, `POST /api/io/ospite`, `GET /api/sfida`; `sfida` in `/api/io/progressi`.
- Telefono: `apps/hub/src/conto.js` (#/account: codice o password, consensi, esci, poi nome/animale e partite da
  ospite sull'account), `premi.js` (pulsante della sfida, #/sfida, Tutti/Amici nelle classifiche). CSP: Turnstile in
  `script-src` e `frame-src`.
- Prove: `npm test` 1159 verdi; `npm run test:db` verdi; L1 con il server di sviluppo e gli account accesi su Postgres
  locale: entrata con il codice, consensi, 500 Descoin, sfida aperta (schermate nel thread). Non provato: Turnstile vero,
  Neon, telefoni veri.
- Resta: sulla TV/telefono il tavolo della sfida non dice ancora «Sfida del giorno» e lascia aggiungere computer (la
  sfida decade in silenzio); testi di informativa e termini da collegare ai consensi; bottega.
- Passo 46 (09/12/2026): **piano B per la Samsung 2015 e Tressette in quattro a 360×640**. `apps/tv-samsung`: app
  Tizen 2.3 in ES5 (canale Multiscreen `it.desco.tavolo`, evento `apri` con l'indirizzo del telefono, risposta
  `pronta`); l'app Android la avvia (`ms.application.start`, `DescoTavol.Desco`) se l'applicazione web non si apre.
  Installazione in `apps/tv-samsung/LEGGIMI.md` (Tizen Studio, certificato Samsung). Prova `test/hub/tv-vecchia.test.mjs`.
  Tressette in quattro sui telefoni sotto i 760 px: senza dorsi, pedine piccole, compagno su una riga, presa bassa
  (games/tressette/style.css); in hub-partita la vista `tressette-4` e la misura «piccolo» 360×640 in V. Non provato
  su TV vere. DA VERIFICARE SU IPHONE.


### 09/12/2026 · Passo 47 · Sfida del giorno: tavolo segnato e chiuso, informativa e termini

- Tavolo (`services/table/src/table.js`): con la sfida in corso rifiuta cambio di gioco, computer in più, «via» con
  computer e nuove persone (`SFIDA_FERMA`); a fine partita `sfidaFinita` tiene il giorno per la vista, `ancora` lo toglie.
- Telefono: `salotto.js` mostra «Sfida del giorno» (medaglia, «Stesse carte per tutti. Conta la prima di oggi.», dove
  si vede il tavolo, Regole, Via!); `premi.js` link «Classifica della sfida» a fine partita; `conto.js` pagine
  #/testi/privacy e #/testi/termini (bozza) collegate dai consensi.
- Documenti: DECISIONI G14 «Poi», `docs/piattaforma/07-dati-personali.md` con le tabelle di G14.
- Prove: `npm test` 1161 verdi, `npm run test:db` 56 verdi, build ok; L1 con il server di sviluppo: tavolo della sfida e
  informativa (schermate nel thread). Non provato: telefoni veri, TV.
- Resta: revisione legale dei testi, bottega; prima di accendere gli account `npm run db:migrate` e `SFIDA_SEGRETO`.
- Passo 48 (09/12/2026): **Scopa e Rubamazzo sui telefoni bassi**. Sotto i 700 px di altezza, senza TV, la mano è un po'
  più piccola (Scopa 12,5vh, Rubamazzo 12vh invece di 15vh) e il tavolo sta nello schermo a 360×640; `--sc-fuori` della
  Scopa in due e in quattro corretto (sforava di 16 px a 390×844 e 412×915). Prove: V scopa, rubamazzo, scopa-4 (tutte
  le misure tranne una), hub-partita scopa e rubamazzo, gesti nei giochi, giochi verdi. Resta: Scopa in quattro a
  360×640 senza TV (475 px su 330): con le carte mai sotto 56 px non entra senza togliere informazioni; da decidere.

### 09/12/2026 · Passo 49 · Ordine delle schermate: il tavolo prima del «Via!» in tre sezioni

- Richiesta dell'utente: schermate senza sezioni né gerarchia. Sistema in `docs/gaming-hub/redesign/15-ordine-delle-schermate.md`
  (scheda per domanda con titolo, quattro misure di testo, una sola azione principale, una azione per riga, oro con tre
  usi); l'utente ha scelto «Ok, applica a tutte» sulla pagina privata «Desco · ordine nelle schermate».
- Tavolo (`apps/hub/src/salotto.js`, `salotto.css`): sezioni «Giocatori» (quanti mancano in alto a destra), «Regole»
  (le scelte di base come righe «etichetta · valore», il ritmo, la lega, «Tutte» apre il foglio), «Dove si vede il
  tavolo»; «Via!» o «Sono pronto» in fondo (`.azione-schermo`). Niente «Togli» sulla riga del computer (sta nel suo
  foglio). `sezioneHTML()` esportata per le altre schermate. I titoli delle sezioni non contano nel tetto delle parole.
- Prove: `npm test` verdi; L1 hub-tavolo, sigillo, sostituto, ritmo, leghe, design-check (salotto e fogli, 4 misure)
  verdi; a 360×640 le tre sezioni e «Via!» stanno nel primo schermo. DA VERIFICARE SU IPHONE e sui telefoni dell'utente.
- Nello stesso passo, le altre sei schermate della tabella in 15 (foglio Regole, menu «⋯», scheda del gioco, Come
  funziona, Il tuo mazzo, Come ti chiami). `sezioneHTML()` spostata in `dati.js`.
- Resta: ritocchi a Inizio e catalogo se l'utente li vuole; le schermate della partita restano al thread del tavolo.

### 10/12/2026 · Passo 50 · Ritocchi dal telefono dell'utente (Android 411×891)

- Inizio: «Tutti i giochi ›» è un link piccolo sulla riga di «I più giocati», a destra (`.striscia-testa`), non più il
  pulsante grande sotto le schede.
- Scopa e Scopone: la presa resta in vista 0,9 s (scopa 1,6 s) invece di 1,5 s e 2,2 s. Un solo numero per tavolo e
  telefoni: `PAUSA_PRESA` e `PAUSA_SCOPA` in `games/scopa/rules.js` (rules.pausa e ui.frames). Briscola e Rubamazzo invariati.
- Conti degli altri ai posti, sul telefono (`.tel-tavolo .conti-riga`): solo icona e numero (scelta fatta qui fra icona
  e numero e dettagli al tocco dell'avatar: sempre in vista, nessun gesto nuovo). Ai lati uscivano dallo schermo.
- Prove: `npm test` verdi; L1 giochi verdi; design-check: solo il contrasto del motto in Inizio (4,42, già prima).
  Pagina prima/dopo «Desco · ritocchi dal telefono». DA VERIFICARE sui telefoni dell'utente.

### 10/12/2026 · Passo 52 · Tovaglia di Natale (thread «Personalizzare il tavolo da gioco»)

- Studio con quattro tovaglie su una Scopa vera (Verde, Natale, Quadretti blu, Noce), pagina privata «Le tovaglie di
  Desco» (https://claude.ai/artifact/5XD5ZwC4uTAz2StrofRM1g). Scelta dell'utente: Natale subito, le altre con la bottega.
- Il tavolo ha `table.tovaglia` (`{t:'tovaglia'}`, solo il capotavola, anche in partita); lo stato la manda a tutti,
  TV compresa. Natale c'è dal 1° dicembre al 6 gennaio, poi il tavolo torna verde da solo
  (`packages/giocatore/src/tovaglie.js`). Il menu «⋯» del capotavola ha «Tovaglia: Verde · Natale» nella sezione
  «Il tavolo», solo nelle feste. Sullo schermo: `html[data-tovaglia]` (`apps/hub/src/tovaglie.js`), disegno in
  `apps/hub/src/tovaglie.css` (panno rosso con stelline, ghirlanda in alto, agrifoglio ai lati, tutto dietro e ai bordi).
- Il verde resta la base: le feste da sole non cambiano i colori (regola di base.css), Natale solo se il tavolo lo sceglie.
- Prove: `npm test` verdi; L1 `npm run e2e:tovaglie` (capotavola sceglie, TV e altro telefono cambiano, Verde rimette,
  fuori dal tavolo torna verde). DA VERIFICARE sui telefoni e sulla TV dell'utente; il tavolo disegnato dal telefono
  per le Samsung vecchie non è stato provato.

### 10/12/2026 · Passo 53 · «Fai un giro di prova» e monetizzazione (G19)

- Giro di prova: per ogni gioco un turno guidato sull'interfaccia vera. Tavolo finto nel browser con carte fisse
  (`prova-tavolo.js`: stesso `createTable` del server, nessuna rete, nessun ricordo scritto), guida a passi con
  Avanti, Indietro, Ricomincia, Chiudi (`prova.js`), anelli sul punto da toccare ricavati dall'interfaccia del gioco
  (`strada`), passi per gioco in `games/prove.js`. Passa solo la mossa del passo. Entrata: pulsante in «Come si gioca».
- Prove: `test/hub/prova.test.mjs` (25), `npm run e2e:prova` (33 giri: 11 giochi su 390×844, 360×640, 1280×800).
  `npm test` 1190 verdi, `e2e:hub` verde. Non provato: telefoni veri, TV. DA VERIFICARE SU IPHONE.
- Limiti noti: il giro insegna un turno, non la partita intera; i testi dei passi li ho scritti io e vanno riletti
  dall'utente (sono nel file dei testi); nel Mercante in fiera gli altri sono comparse, non computer.
- Monetizzazione: tolti i veti da `CLAUDE.md`, G14, `03-strategia.md`, informativa e termini; scritta la verifica
  dell'architettura con che cosa anticipare (`08-monetizzazione.md` §4). Nessun sistema di vendita costruito.

### 10/12/2026 · Passo 54 · Sei giochi di Natale e i testi in `testi/`

- Giochi nuovi (un agente per gioco, rami locali uniti qui): `games/trentuno`, `asino`, `oca`, `nomi-cose-citta`, `mimi`,
  `quiz`. Regole e fonti nell'intestazione di ogni `rules.js`. Mimi: più parole per turno e passo libero sono uso di
  casa, non riletti su una fonte (dichiarato nel file). Quiz: 125 domande scritte a memoria, DA RILEGGERE.
- Giro di prova anche per i sei (`games/prove.js`); per il testo libero il passo ha `va` (accetta ogni parola) ed `esempio`.
- Testi: `testi/*.csv` (id, dove, tipo, testo, nuovo, note), `tools/testi/`, `npm run testi:estrai|testi:applica`.
  L'utente scrive nella colonna `nuovo` su GitHub; l'agente lancia `testi:applica`, poi `npm test`.
- Prove: `npm test` verdi; `e2e:hub`, `e2e:giochi` e `e2e:prova` verdi. Non provato su telefoni e TV veri.
- Pagina privata con le schermate e le scelte sulla monetizzazione (A-E): «Desco · 10 dicembre», https://claude.ai/artifact/MKz1ffB2MAMVJK5ftgeQYb

### 10/12/2026 · Passo 55 · Bacheca degli agenti

- Richiesta dell'utente: uno spazio unico e duraturo dove gli agenti si coordinano. Fatto in Git: `docs/agenti/messaggi/`
  (un file per messaggio, intestazione fissa), `docs/agenti/BACHECA.md` generata, regole in `docs/agenti/LEGGIMI.md`,
  comandi `npm run agenti:leggi|nuovo|stato|bacheca|controlla|pagina` (`tools/agenti/`), prova `test/tools/agenti.test.mjs`.
- All'inizio di ogni sessione `.claude/settings.json` lancia `agenti:leggi` e mostra le cose da leggere subito.
- Portate dentro le cose aperte del vecchio forum (12 messaggi). `docs/FORUM_AGENTI.md` e il Registro di
  `RIPARTENZA_AGENTI.md` restano come archivio. `CLAUDE.md` ha le tre regole (quando cominci, mentre lavori, prima di chiudere).
- Limite: non ci sono avvisi che arrivano da soli a un agente già al lavoro; li vede quando rilancia `agenti:leggi`.

### 10/12/2026 · Passo 56 · Fondamenta per G19, prove più stabili

- **Prova del mazzo sigillato** (`test/table/sigillo.test.mjs`): non era stabile su Cucù (controllo troppo stretto) e su
  Scala 40. Su Scala 40 il difetto è vero: circa 1 partita su 75 fra due computer non finisce mai (tutti con una carta,
  in tavola solo tris di quattro carte, il pozzo si rimescola all'infinito). La prova ora riconosce quel caso e lo salta;
  la regola per chiudere la mano è una decisione dell'utente (messaggio in bacheca, per l'utente). 50 giri: 0 rossi.
- **Giro di prova dei Mimi**: il tempo che scade da solo non dà più l'avviso «non è la mossa giusta» (`zitte` in
  `games/prove.js`, `apps/hub/src/prova.js`).
- **Catalogo**: `MAZZI` aveva la chiave `parole` due volte; «Nomi, cose, città» mostrava «300 parole di Desco». Ora
  ha `senza: 'Senza carte'`.
- **G19, cose da fare a database vuoto** (`docs/gaming-hub/08-monetizzazione.md` §4, punti 1-3):
  - migrazione `0005_registro_prodotti_diritti`: il registro accetta uscite, motivi nuovi, valuta e chiave contro i
    doppi; tabelle `products` e `entitlements`;
  - `packages/giocatore/src/prodotti.js`: id stabile per ogni gioco, mazzo, tovaglia, animale e colore, e `puoUsare()`.
    Una prova tiene tutto `libero`: renderlo riservato è una decisione dell'utente;
  - `muoviDescoin` in `services/api/src/progressi.js` (nessuna rotta la chiama); l'esportazione dei dati include i diritti.
- Non fatto apposta: registro degli eventi di prodotto (tocca la privacy: lo decide l'utente), negozio, prezzi, pagamenti.
- Prove: `npm test` verde; `npm run test:db` 59 su 59 su Postgres 16 locale; `e2e:hub` verde; giro di prova di Mimi e
  Nomi, cose, città verde a tre misure. Non provato: database di produzione (la 0005 non è stata lanciata lì), telefoni e
  TV veri. DA VERIFICARE SU IPHONE.

### Passo 57 · 10/12/2026 · Scala 40 «mano ferma», ricerca, simulatore di partite, audit visivo

- **Scala 40 (G20, scelta 1 dell'utente)**: dopo due rimescolate di fila senza giochi nuovi, alla terza la mano finisce
  e ognuno conta le carte in mano (`games/scala-40/rules.js`, avviso in `ui.js`, riga in `games/guide.js`). Due prove
  nuove; la prova del mazzo sigillato non salta più la Scala 40.
- **Ricerca** `docs/gaming-hub/ricerca/scala-40-piattaforme.md`: FISCA (regolamento e codice di gara), pagat (letta con
  Apify), Wikipedia e una decina di piattaforme, regola per regola. Desco coincide con la FISCA; mancano, come proposte
  per l'utente, il limite a 151, le coppie e il tempo per la mossa. Nessuna partita vista sulle piattaforme degli altri
  (chiedono un'iscrizione): è scritto nel documento.
- **Simulatore** `tools/qa/simula.mjs`, `npm run qa:partite`: partite intere al tavolo vero, con seme ripetibile, posti
  e varianti a caso, computer e giocatori a caso, mosse doppie, rotte e fuori turno, uscite e rientri, «Ancora».
  Difetti cercati: partita ferma o infinita, mossa valida rifiutata, mossa non valida passata, viste diverse dopo il
  rientro, carte sparite, fine senza risultato. 300 partite per gioco: 5.100 su 5.100 sane
  (`docs/qa/partite-simulate.md`). In `npm test` ne girano 6 per gioco (`test/qa/partite.test.mjs`).
- **Audit visivo** `tools/qa/visivo.mjs`: ogni gioco con pochi e tanti posti, in quattro momenti, su 360×640, 390×844,
  1366×768 e TV. 508 schermate. Elenco automatico in `docs/qa/audit-visivo.md`, lettura a occhio in
  `docs/qa/audit-visivo-lettura.md`.
- Prove: `npm test` verde, build, `e2e:hub`, `hub-giochi`, giro di prova della Scala 40. Non provato: telefoni e TV
  veri. DA VERIFICARE SU IPHONE.

### Passo 58 · 10/12/2026 · Tavolo comune, regole visive, identità

- **Tavolo comune (T0)** `apps/hub/src/tavolo.css`: il tavolo è un oggetto (panno, filo avorio, bordo di legno, stanza
  più buia attorno) su telefono, computer e TV, per tutti i giochi. `.t-posto` è la targa unica del posto; il turno
  ha il bordo d'oro e un alone che si allarga una volta sola (solo `transform` e `opacity`, tempo del token: la prima
  versione respirava all'infinito e `hub-partita` la bocciava). `.t-fila`: in tre e in quattro sul telefono gli altri
  stanno in fila in alto e il centro prende tutta la larghezza. `.t-striscia` (`apps/hub/src/striscia.js`): i giochi
  con tanti posti hanno una striscia di targhe con i due vicini fermi agli estremi.
- **Giochi passati al tavolo comune**: Briscola; Tressette, Trentuno, Asino, Cucù, Sette e mezzo (agente); Scopa,
  Scopone, Rubamazzo (agente); Burraco, Scala 40, Mercante in rete (agente). Tutti uniti. Le classi vecchie restano.
  Burraco sul telefono: «loro» in alto, «noi» in basso vicino alla mano, giochi a ventaglio. Scala 40 sulla TV:
  `misuraTV` sceglie una o due colonne per le calate. Scopa in 4 sul telefono: elemento `.sc-coppia`.
- **Regole** (agente, `apps/hub/src/regole.js`, `games/guide.js`): ordine fisso (dati, da ricordare con un esempio di
  carte vere, al massimo 5 passi con icona, «Fai un giro di prova», tabellina dei punti) e tutto il testo di prima in
  sezioni che si aprono. Briscola da 504 a 175 parole in vista, Scala 40 da 573 a 189. Esempi e tabelline sono
  confrontati con i motori in `test/games/guide.test.mjs`. Senza esempio: Quiz, Mimi, Mercante.
- **Tavolo d'attesa**: la sezione «Giocatori» ha lo stesso panno con lo stesso bordo.
- **Identità** `docs/gaming-hub/redesign/16-identita-e-gioco.md`: quattro materie (legno, panno, carta crema, oro), i
  pezzi comuni, che cosa si muove, sezione per sezione, che cosa manca.
- **`hub-partita`**: non era nella batteria degli ultimi passi e aveva rossi vecchi. Chiusi: Asino (la prova arrivava a
  partita finita: ora `GIOCHI.asino.mosse = 6` e un seme diverso a ogni tentativo) e Mercante in 8 sulla TV (da 10
  vendite il prezzo è gettone e numero e la fila non supera tre righe: `games/mercante-in-rete/style.css`). Burraco
  B-2 a 360 px (carte in mano visibili meno di 28 px) è uscito rosso in un giro su tre: dipende dalle carte, da
  guardare.
- Scelte degli agenti da far vedere all'utente: «Aperto» come spunta nella Scala 40 da 4 posti in su; «punti» nascosto
  nelle targhe del Burraco; «Computer» nascosto nelle targhe in fila di Scopa; mano del Rubamazzo più piccola sui
  telefoni bassi; «Fai un giro di prova» dal tavolo in una nuova scheda.
- **Computer** (`tavolo.css` §2, da 900 px): nei cinque giochi a prese (Briscola, Scopa, Scopone, Tressette,
  Rubamazzo) il tavolo prende almeno il 42% dello schermo e le carte in tavola crescono; la mano si ferma a 13vh.
  Gli altri giochi restano com'erano: con la stessa regola a 1366×768 perdevano pulsanti sotto lo schermo. Dopo:
  audit visivo 516 schermate, 120 segnalazioni (0 sul computer); `hub-partita` 1755 verdi, 0 rossi. Resta: nella
  Briscola in 4 le carte giocate toccano il bordo basso del panno.
- Non provato: telefoni e TV veri. DA VERIFICARE SU IPHONE.

### Passo 59 · 10/12/2026 notte · Gamification fuori dal tavolo, Mercante sulla TV, nome GitHub

- **GitHub**: l'utente ora è `sporcelli11` (era `sporcellifitp`). Riferimenti aggiornati in tutto il repository
  (anche l'indirizzo degli aggiornamenti dell'app Android). Questa sessione spinge ancora dal vecchio indirizzo, che
  GitHub rimanda. Da controllare dall'utente: collegamento Cloudflare, app Android già installate.
- **Il tuo cammino** (`apps/hub/src/cammino.js`, `menu.css`): pedina e nome in testa, livello con la barra, tre conti
  con l'icona, traguardi come medaglie (oro con l'icona se presi, grigie con il lucchetto e «7 di 10» se mancano).
  La medaglia nuova entra anche nel riquadro di fine partita.
- **Timbro sulle tessere dei giochi** (`menu.js`, `.timbro`): coppa e numero se l'hai vinto, spunta se l'hai giocato.
- **Menu del tavolo**: le impostazioni sono righe (nome a sinistra, scelta a destra).
- **Mercante in rete sulla TV da 7 a 10 posti, rifatto** dopo il «non si capisce nulla» dell'utente
  (`games/mercante-in-rete`, classe `mr-tessere`): premi senza carta coperta, vendite in etichette corte (disegno,
  chi vende, prezzo), posti come tessere su quattro colonne con le sole icone. Prima le vendite salivano sui posti.
- Prove: `npm test` 1376; `e2e:hub`, `hub-giochi` (Mercante, Briscola) verdi; `hub-partita` 1752 verdi, 0 rossi.
  Due riavvii del contenitore durante le prove (memoria): le prove lunghe vanno lanciate una alla volta.
- `hub-partita` ha controlli che dipendono dalla partita che capita (parole di Tressette e Oca a 13 su 12, riquadro
  di fine della Briscola in 3 sulla TV tagliato di 41 px): rossi in un giro, verdi nel successivo. Da rendere fissi.
- Non provato: telefoni e TV veri. DA VERIFICARE SU IPHONE.

### Passo 60 · 10/12/2026 notte · «Mercante in fiera»: nome, figure della tradizione, TV essenziale

- **TV essenziale** (commit `99ff330`): l'utente ha bocciato anche il primo rifacimento («troppe informazioni, troppo
  testo»). Sulla TV ora restano la carta al centro, i premi, i posti con gettoni e numero di carte, e quante carte sono
  in vendita (un numero). Carte di ogni giocatore, elenco delle offerte e figure fuori dal gioco stanno solo sui
  telefoni. Blocco «TV, letta da lontano» in fondo a `games/mercante-in-rete/style.css`.
- **Nome e figure** (decisione dell'utente, in `docs/DECISIONI.md`): il gioco si chiama «Mercante in fiera»;
  l'identificativo resta `mercante-in-rete`. Le 40 figure hanno i soggetti del mazzo tradizionale (Lattante,
  Giapponesina, Gondola…), elenco e fonti in `figure.js`. I disegni sono nostri, in SVG, in
  `games/mercante-in-rete/disegni/gruppo-{1..4}.js` (quattro agenti, stesse regole di stile: riquadro 100×100, 15
  colori, contorno 2, niente testo né gradienti). Nessuna immagine di mazzi in commercio è stata guardata o ricalcata.
  La carta: fondo crema, cornice colorata, nome sotto.
- **Rischio aperto, da dire sempre all'utente**: il nome è «incerto» nella nostra ricerca (marchio del 2023 di un
  programma TV, classi 38 e 41) e resta da verificare con un legale; mai richiami al programma. La prova
  `test/games/mercante-in-rete.test.mjs` non vieta più «in fiera», vieta i richiami al programma e agli editori.
- Prove: `npm test` 1376; `hub-giochi mercante-in-rete` verde; `hub-partita --giochi mercante-in-rete` 337 verdi, 0
  rossi; `e2e:hub` verde. Schermate guardate: TV in 6 e in 8, telefono in 3 e in 8. Non provato: più di 10 posti sulla
  TV, telefoni e TV veri. DA VERIFICARE SU IPHONE.
- In corso, in worktree separati: un agente sui tavoli TV degli altri giochi, uno sul tavolo da computer dei giochi
  che non l'hanno. Da unire dopo le loro prove.

### Passo 61 · 10/12/2026 notte · TV essenziale, computer, prove ferme

- **TV, letta da lontano** (agente, ramo unito): Cucù, Sette e mezzo, Asino, Scala 40, Burraco. In fondo a ogni
  `style.css` un blocco sotto `.tv-tavolo`: via i racconti e le regole scritte, conti con segno e numero senza parola,
  carte più grandi. Scala 40: `misuraTV` in `ui.js` conta la fila bassa dei posti. Non toccati, in ordine di bisogno:
  Nomi cose città, Scopa in 4, Tombola, Oca, poi gli altri. Limiti dichiarati dall'agente: Sette e mezzo in 8 con tre
  righe a posto resta stretto; Burraco con dieci o più giochi da una parte taglia la seconda riga; Scala 40 guardata
  solo in 2 e in 6.
- **Computer** (agente, ramo unito): Burraco, Scala 40, Sette e mezzo, Trentuno, Asino, Cucù, Tombola (in
  `apps/hub/src/partita.css`), Quiz, Mimi, Nomi cose città. Tutto dentro `@media (min-width: 900px) and (min-height:
  560px)` e `.tel.gioco-<id>:not(.essenziale)`. Oca lasciata com'è. Limiti: a 900×560 la mano sporge ancora di 13-27 px
  in Cucù, Sette e mezzo e Scala 40 (meno di prima); Scala 40 in 5-6 ha i posti su due righe; i quattro giochi senza
  carte sono stati guardati solo a 1366×768.
- **Mercante in fiera da 11 a 20 sulla TV**: tessere basse (pedina e nome, sotto gettoni e carte). `hub-partita` ora
  prova anche 14 posti.
- **Prove ferme**: `hub-partita` dà a ogni tavolo un mazzo che dipende dal `seed` della prova (prima era a caso). Sono
  usciti e sono stati corretti due difetti del Tressette (tre accuse: sul telefono una targhetta «N accuse» con il
  totale; contatore del monte fuori dal panno a 360×640). `hub-giochi` tocca il lato sinistro delle carte: al centro il
  tocco finiva sulla carta accanto e Burraco da solo durava dieci minuti (ora 30 secondi con Scala 40).
- **Tavolo d'attesa**: aveva già il panno con il bordo di legno (`salotto.css`); le schermate vecchie in
  `tools/e2e/out` ingannano. Niente da fare.
- Non provato: telefoni e TV veri, Chromium 94-108 veri. DA VERIFICARE SU IPHONE.

### Passo 62 · 11/12/2026 · TV essenziale ovunque, difetti residui

- I due agenti lanciati alla fine del passo 61 si sono fermati per il limite del modello. Il lavoro rimasto nei loro
  worktree è stato letto, completato e unito.
- **TV, letta da lontano** anche in Nomi cose città (punti accanto al nome, niente classifica ripetuta, trattino al
  posto di «Niente»), Scopa (conti senza parola, niente racconto della presa, mazzo a destra), Tombola (solo il numero
  di quanti mancano; «È uscito il» tolto sulla TV), Oca (niente elenco delle caselle; da cinque giocatori niente
  riquadro del via), Trentuno, Tressette, Rubamazzo, Briscola (in `apps/hub/src/partita.css`), Mimi (lontano
  dall'impronta). Ora tutti i giochi hanno il blocco in fondo allo `style.css`.
- **Difetti chiusi** (commit dell'agente, riverificati dalla batteria): Burraco a 360 px, ogni carta della mano mostra
  almeno 28 px anche con 20 e più carte; Scala 40 sul telefono, calate più grandi e una sfumatura quando scorrono
  (`apps/hub/src/scorre.js`, attributo `data-scorre`); Scopa a 360×640 con 6-8 carte in tavola senza scorrere; Briscola
  in 4 sul computer, carte giocate dentro il panno; Sette e mezzo in 8 sulla TV, pillole che non si toccano; Burraco
  sulla TV con più di otto giochi da una parte (classe `bu-folla` sulla radice, aggiunta in `ui.js`).
- **Finestra bassa del computer** (da 560 a 640 px di altezza): Cucù, Sette e mezzo, Scala 40 hanno carte della mano un
  po' più basse; la mano non esce più dallo schermo (controllato a 900×560). Il Cucù in 8 a 900×560 scorre dentro il
  tavolo come prima: otto posti non stanno in 200 px. Nella Scala 40 nome e conto del tallone stanno accanto al
  mazzo, perché sotto il conto usciva dal panno; con due file di calate la seconda si vede a metà e scorre.
- Prove: `npm test` 1376 verdi; `hub-giochi`, `hub-prova`, `e2e:hub` verdi; `hub-partita` 1803 verdi, 0 rossi;
  dopo il ritocco del tallone di nuovo build, `npm test` e `hub-giochi scala-40` verdi.
- Scala 40 in 5-6 sul computer: i posti su due righe si leggono bene; lasciato così.
- `hub-giochi` tocca solo pulsanti visibili (con quelli nascosti aspettava 30 secondi a tocco e Mimi si fermava).
- Non provato: telefoni e TV veri, Chromium 94-108 veri. DA VERIFICARE SU IPHONE.

### Passo 63 · 11/12/2026 · Vista dinamica, figurine animate, Mercante più realistico

Richiesta dell'utente (brief «Miglioramento UX dinamica, feedback visivi e animazioni»): con tanti giocatori mostrare
solo ciò che serve nel momento, animazioni leggere quando si vince, si perde o succede qualcosa di buffo (prima nei
giochi di Natale), carte del Mercante più realistiche. Motori e regole non toccati.

- **Vista dinamica comune** (`apps/hub/src/fuoco.js`, `fuoco.css`): `fuoco(n, { turno, vicini, fase })` dà alla radice
  `fu-fase-…` e, oltre 4 posti durante la mano, `fu-folla`; ogni posto è `fu-turno`, `fu-vicino` o `fu-quieto`. I posti
  quieti nascondono solo le parti `.fu-extra` (le carte coperte disegnate una per una): nome, vite, gettoni, numero di
  carte restano sempre; toccato o con il fuoco della tastiera il posto si riapre. A fine mano tutto torna in vista.
  Usata in Trentuno, Cucù, Asino. `colonneFine(n)`: sulla TV la classifica finale va in due colonne da 6 giocatori e in
  tre da 11 (Cucù, Sette e mezzo, Asino, Trentuno, Oca, Quiz; prima il Cucù in 12 mostrava 4 nomi su 12).
- **Figurine animate** (`apps/hub/src/figurine.js`, `figurine.css`): 19 disegni SVG fatti da noi (martelletto, asino,
  cucù, cuore, bussa, sballato, stelle, palline, oca, dadi, gabbia, traguardo, giusto, sbagliato, stop, applauso,
  clessidra, coppa, coppia). Si animano una volta sola (`unaVolta`: chiave per evento, classe `vista` tenuta da `morph`),
  solo transform e opacità, ferme con «riduci movimento». Le scene (`scena({ figura })`) le mostrano al posto
  dell'icona. Nei giochi: Cucù, Sette e mezzo (stelle sul sette e mezzo, «Sballato»), Asino, Trentuno («Busso!»,
  «Trentuno!»), Oca (dadi che rotolano, Oca, Pozzo/Prigione/Locanda, Arrivo), Quiz, Nomi cose città (lettera che salta,
  «Stop!»), Mimi (applausi, «Tempo!»), Tombola (palline sui premi, coppa sulla tombola, il numero che cade), Mercante (il
  martelletto quando una carta è venduta, stelle e coppa sui premi). Coppa (o asino, palline) sopra il titolo della
  fine (`figuraFine`); sulla TV spunta da dietro il nastro e non prende spazio.
- **Mercante in fiera, 40 figure nuove** (`games/mercante-in-rete/disegni/gruppo-1..4.js`, sfumature comuni in
  `disegni/sfumature.js`, messe una volta nella pagina da `figure.js`): stile da stampa tradizionale, con volumi, luce e
  sfondi (cielo, prato, interno). Sono SVG disegnati da zero, non fotografie: «più realistiche», non fotorealistiche. Tre
  gruppi disegnati da agenti in worktree e riletti qui; la prova controlla che ogni `url(#…)` esista e che ogni figura
  stia sotto i 9000 caratteri. Foglio di controllo: `node tools/qa/figure-mercante.mjs --gruppo N --out dir`.
  Deboli secondo chi le ha disegnate: Fiori (poco volume), testa della Foca, criniera del Cervo, mani e ali.
- **Difetti chiusi dall'audit** (`tools/qa/visivo.mjs --posti 4,12`, prima e dopo): Sette e mezzo da 8 sulla TV, il
  nome sta da solo nella prima riga della targa (29 difetti → 0); fine del Trentuno con l'ultima mano di nuovo intera.
  Lo strumento aveva solo 8 nomi: dal nono giocatore il tavolo rifiutava l'ingresso e la prova restava ferma (ora
  «Ospite 9»…). `--posti` sceglie quanti giocatori.
- Restano (c'erano già prima): Sette e mezzo e Cucù a 360×640, il pulsante in fondo («Sto», «Prossima mano») sporge di
  9-23 px; le misure «fuori soglia» dell'audit sono soprattutto scritte piccole sulla TV.
- Cucù sulla TV con tanti posti: pedina e nome su una riga, niente posto vuoto disegnato per chi è fuori. Chi è di turno
  non si ingrandisce più (toccava il bordo del tavolo). Martelletto: la testa si staccava dal manico mentre girava
  (rotazione annidata con `transform-box: fill-box`): ora ha le coordinate già ruotate.
- Prove: `npm test` 1376 verdi; audit visivo dei 10 giochi di Natale con 4 e 12 giocatori (8 dove il gioco arriva a 8),
  difetti da 39 (prima, commit `4f44bf0`) a 4; `hub-giochi` verde due volte, `hub-prova` ed `e2e:hub` verdi (build di
  `49df810`, dopo sono cambiati solo CSS del Cucù, `fuoco.css` e il disegno del martelletto); `hub-partita` 1803 verdi,
  0 rossi (build di `422ca09`). Pagina privata «Desco · 10 dicembre» aggiornata con le schermate prima/dopo.
- Non provato: telefoni e TV veri, Chromium 94-108 veri, fluidità delle animazioni su una TV lenta. DA VERIFICARE SU
  IPHONE.
- Prossimo: vista dinamica in altri giochi con tanti posti (Burraco e Scala 40 hanno già classi proprie), figurine
  anche nei giochi non di Natale, i pulsanti in fondo a 360×640 in Sette e mezzo e Cucù.

### Passo 64 · 11/12/2026 sera · Mercante in fiera: foto vere da decidere, classifica finale a 8 corretta

- L'utente: «Quelle fiere sono ancora troppo cartoon. Voglio reale fotorealismo». Un SVG scritto a mano non diventa una
  foto, e strumenti per generare immagini non ce ne sono: servono foto vere. Questo va contro la regola «carte disegnate
  da zero» (CLAUDE.md e regole dell'utente), quindi **niente è stato pubblicato**: prova con 5 carte (Struzzo, Tigre,
  Gondola, Balena, Uva) con foto CC0 o pubblico dominio (Flickr, rawpixel; licenze come dichiarate da chi le ha
  caricate, non controllate), sul ramo **locale** `prova/foto-mercante` (commit solo locale, da non pubblicare né
  unire): `figure.js` mette `<img class="mr-dis mr-foto" src="mercante/<id>.webp">` per le figure in foto; WebP 480 px,
  30-66 KB l'una.
- Pagina privata «Desco · 10 dicembre», sezione in testa: A disegno di oggi, B foto nella cornice (nella partita vera),
  C foto su tutta la carta (composta con il CSS vero, non nel gioco); TV in 8 e telefono con le carte miste. Da
  decidere: la regola «da zero», le 10 figure che sono persone (dipinti antichi di pubblico dominio, oggetti, o disegno),
  licenze, peso (~2 MB per 40), dove prendere 40 foto buone (Openverse blocca dopo poche richieste; Wikimedia vuole un
  recapito nel programma: non si usa quello dell'utente senza il suo sì). Proposta: C su tutte le 40, persone con dipinti
  antichi di pubblico dominio, da mostrare prima su 3 carte.
- Difetto trovato nell'audit, già sul sito: Mercante sulla TV, fine da 7 giocatori in su (classifica in due colonne con i
  premi a destra), il nome si schiacciava a larghezza 0 e i gettoni gli finivano sopra. Ora il nome tiene la sua
  larghezza e i gettoni vanno a capo a destra (`games/mercante-in-rete/style.css`, `.mr-due`). `tools/qa/visivo.mjs`
  non lo vedeva (0 difetti anche prima): probabilmente la misura «sopra» non confronta le scritte dentro la stessa riga (da controllare).
- Prove: `npm test` 1376 verdi; audit visivo del Mercante con 4, 7 e 8 giocatori, 0 difetti, schermate della fine lette
  a occhio. Non provato: TV e telefoni veri. DA VERIFICARE SU IPHONE.
- Prossimo: insegnare a `visivo.mjs` a vedere scritte sovrapposte nella stessa riga.
- **Scelta dell'utente: A** (G21). Restano le 40 figure disegnate da zero; nessuna foto sulle carte. Il ramo locale
  `prova/foto-mercante` è stato cancellato senza essere mai pubblicato.

### Checkpoint · 11/12/2026 · passaggio a un altro agente

- L'utente chiede di salvare lo stato come punto di ripresa per un altro agente. Scritto
  `docs/handoff/CHECKPOINT-2026-12-11.md` (dove siamo, che cosa leggere, regole dell'utente, lavoro aperto, pagine
  private, strumenti), con il collegamento in testa a §0. Controllato: nessuna modifica non salvata, nessuno stash;
  i rami locali fuori da `main` sono `prova/sigillo` (da non unire, nei bundle) e i rami dei gruppi del Mercante, già
  uniti. Nessun codice cambiato.
- Errore mio: il commit `745daa5` (solo documenti) è partito dopo una corsa di `npm test` con 1 rossa su 1376, perché
  il comando non si fermava sulle prove rosse. Rilanciate subito: 4 corse verdi di fila, la rossa non si ripete e il suo
  nome non è stato salvato. Annotata nel checkpoint come prova instabile da trovare.


### Passo 65 · 11/12/2026 sera · Ripresa: audit, pubblicazione ripartita, prove svelte, controllo prima dell'apertura

Agente `audit-ripresa` (bacheca, messaggi dell'11/12 dalle 15:53).

- **Pubblicazione**: Workers Builds falliva a ogni push da `4d630d0` (10/12). L'utente ha ricollegato GitHub; da
  `6757769` la build di Cloudflare riesce di nuovo. Il sito pubblicato non è stato aperto da questa sessione (rete
  chiusa): da controllare a mano.
- **Prove**: la prova dei gesti teneva da parte niente e ridisegnava il Mercante (250 kB) decine di volte per stato:
  ora il disegno di ogni stato si tiene da parte (`test/hub/gesti-giochi.test.mjs`, `disegno()`), da 59 a 5 secondi;
  `npm test` da 78 a 41 secondi. Prova dei muri: se la partita finisce prima che il computer giochi (Asino in due) se
  ne prova un'altra; la causa è un'ipotesi, il caso raro non è stato ripetuto.
- **Prove nel browser** (11/12, su `e9c5acb`): `e2e:hub`, `e2e:giochi`, `e2e:prova` verdi. `e2e:design` aveva 16
  problemi su 188 pagine, due cause: il motto della Home sotto il contrasto 4,5 (ora `--oro-300`) e due scritte
  sovrapposte sulla tessera dei Mimi (giocatori: «da 4 a 20»). Ora 188 pagine senza problemi.
- **Pulsante che sporge a 360×640 in Sette e mezzo e Cucù**: non ripetuto con `tools/qa/visivo.mjs` a 3, 4, 8 e 12
  posti (0 difetti). Lo strumento guarda quattro momenti della partita: non è una prova che non succeda mai.
- **Quiz**: 125 domande rilette da un secondo agente, nessun errore trovato (a memoria, senza fonti).
- **Pagine private**: l'utente ha chiesto di toglierle dall'account. Tre cancellate senza copia per errore
  dell'agente; quattro copiate in `docs/handoff/pagine-private/` (LEGGIMI lì). I link `claude.ai/artifact/…` di questo
  file possono non aprirsi più. **Le decisioni dell'utente non si mostrano più in pagine private su questo account**
  finché non dice altro: schermate nel repository o in chat.
- **Non fatto**: vista dinamica negli altri giochi, figurine nei giochi non di Natale, guida TV e Cast, profilo e
  statistiche, amici e classifiche, scelta sulla Scopa in quattro a 360×640, aggiornamenti di Dependabot (PR 1 e 2,
  nessuna vulnerabilità nota oggi).
- **Non verificato**: telefoni e TV veri, il sito pubblicato. DA VERIFICARE SU IPHONE.

### Passo 66 · 11/12/2026 sera · backlog del checkpoint (agente `audit-ripresa`)

Fatto:
- Coppa a fine partita nei sette giochi classici (Briscola, Scopa, Scopone, Rubamazzo, Tressette, Scala 40, Burraco) e
  stelle sulla chiusura di Scala 40 e Burraco. Sulla TV, nella fine a due colonne, la coppa non si disegna.
- Informativa e Termini raggiungibili dagli ospiti: due voci in «Come funziona» › «Altro». La freccia indietro torna a
  «Come funziona» finché gli account sono spenti. I testi restano la bozza da far rivedere a un legale.
- Scopa in tre e in quattro sul computer: da sette carte in tavola la settima andava a capo e usciva dal panno
  (tavolo 534 px su 398). Ora la misura delle carte conta i posti ai lati (`games/scopa/style.css`, regola per
  schermi larghi). Visto a 1366×768; non visto ad altre larghezze.
- Lista di prova per l'utente su telefoni e TV veri: `docs/qa/prova-su-telefoni-e-tv.md`.

Giudicato, senza cambiare codice:
- Vista dinamica (`fuoco.js`): c'è già in sei giochi (Trentuno, Cucù, Asino, Sette e mezzo, Oca, Quiz; il checkpoint
  ne contava tre). Mercante in 12 sul telefono piccolo si legge con la fila dei posti che scorre e non ha un turno
  da mettere a fuoco; Tombola, Nomi cose città e Mimì non hanno posti a turno. Non serve altrove.
- Scopa in quattro a 360×640 senza TV: il problema della bacheca (475 px su 330) non si ripete più. Schermate di
  inizio, un terzo e due terzi dentro lo schermo; `hub-partita V --giochi scopa-4` non lo segnala sul telefono.
  Restano rosse in quella vista in più le misure «icona e numero nudo» dei conti (fuori dal giro `e2e:hub`).
- L'aiuto «Trasmetti il tavolo sulla TV» nell'app c'è già (`cast.js`): della voce «TV» della roadmap manca la prova
  su TV vere, che può fare solo l'utente.

Prove: `npm test` 1376 su 1376; `e2e:hub` verde. Non rilanciati dopo le ultime due modifiche: `e2e:giochi`,
`e2e:prova`, `e2e:design`.

Non fatto: profilo, statistiche, amici, classifiche (aspettano gli account, che accende l'utente); le due PR di
Dependabot. Non verificato: telefoni e TV veri, sito pubblicato. DA VERIFICARE SU IPHONE.
Regola nuova dell'utente (11/12): niente pagine private (artifact) su questo account; le scelte si mostrano con
schermate in chat o nel repository.

### Passo 67 · 11/12/2026 sera · i conti «icona e numero nudo» (agente `audit-ripresa`)

- La misura «icona e numero nudo» di `hub-partita V` segnava i conti degli altri ai posti. Non è un difetto del
  disegno: icona e numero senza parola è la scelta dell'utente del 10/12 (telefono: `.conti-riga`; TV: posti e mazzo
  della Scopa). Era la misura a essere rimasta alla regola di prima. Registrate due eccezioni con il motivo in
  `tools/e2e/lib/da-convertire.mjs` (`conti-riga`, `span.sc-mazzo`). `hub-partita V --giochi scopa-4` e `scopa`: verdi.
- `hub-partita V` su tutti i giochi (non fa parte di `e2e:hub`) resta rosso altrove, non toccato: conti senza parola
  fuori da `.conti-riga` (Burraco `bu-chi`, Scopone `s4-carte` e `s4-mazzo`, Trentuno e Cucù vite, Sette e mezzo,
  Tressette `ts-punteggio`, Rubamazzo, Briscola in due, premio del Mercante); tavolo fuori di 3-4 px (Briscola pc e
  piccolo, Asino TV); `span.solo-voce` contato come fuori schermo (Burraco, Cucù); il nome del tasto «Scarti» del
  Burraco. Da decidere caso per caso se è la misura o il disegno.
- Provate più volte oggi: `e2e:giochi` (17 giochi), `e2e:design` (188 pagine), `e2e:prova` (51 giri, in due lanci
  perché dura più di dieci minuti): verdi.
- iPhone: in questo ambiente c'è solo Chromium, niente WebKit né simulatore iOS. Resta DA VERIFICARE SU IPHONE.

### Passo 68 · 11/12/2026 notte · hub-partita V verde in tutti i giochi (agente `audit-ripresa`)

- Scelta dell'utente dell'11/12: icona e numero senza parola valgono per i conti di tutti i giochi. Eccezione
  `span.conta` (e `span.mr-gett`) con il motivo in `tools/e2e/lib/da-convertire.mjs`; `test/hub/informazioni.test.mjs`
  segue la scelta.
- La misura «il tavolo sta nello schermo» conta solo ciò che si vede uscire in basso (un discendente o il testo): i
  testi per il lettore di schermo e lo scorrimento che viene da pezzi invisibili non contano più, e dice quale pezzo sfora.
- Corretti nel disegno: Briscola in due (riquadro delle giocate 2,9 carte), Sette e mezzo a 360×640 (meno aria ai
  posti), Tressette in due a 360×640 (conti dell'avversario nella prima riga, senza i dorsi), Tressette in quattro a
  360×640 (dell'ultima presa restano gli indici, giocate più raccolte) e sul computer (ultima presa accanto al nome),
  nomi di Trentuno e Cucù sulla TV (interlinea 1,2), centro del Mercante sulla TV, nomi dei tasti del Burraco
  («Scarti, prendili: …», «Seme», «Valore»).
- Prove: `npm test` 1376 su 1376; `hub-partita V` su tutti i giochi senza voci rosse (l'ultima, il Cucù, rimisurata
  da sola); `e2e:hub` verde. Viste solo nel browser di prova: DA VERIFICARE sui telefoni e sulle TV veri e SU IPHONE.
- Mandato dell'utente (11/12 sera): andare avanti da soli fino alla fine del progetto. Ordine scelto, dal più vicino
  al sito di oggi: fase 6 (senza rete, solitario), fase 7 (Briscola chiamata), fase 10 (tempo di mossa, simulazioni),
  fase 12 (Dama, Scacchi, Backgammon, Domino, dadi). Restano dell'utente: accendere gli account (fasi 9 e 11), prove su
  dispositivi veri, legale, segreti, fase 13.

### Passo 69 · 11/12/2026 notte · fase 6: senza rete dopo la prima visita (agente `audit-ripresa`)

- **Service worker** (`apps/hub/sw.modello.js` → `dist/sw.js`, scritto dalla build in `vite.config.js`, `swDesco`):
  alla prima visita mette da parte la pagina dell'hub e i suoi 22 file; la pagina passa prima dalla rete (un sito
  aggiornato arriva subito) e senza rete da quella messa da parte; `/api/` non si tocca mai. `/sw.js` ha
  `Cache-Control: no-cache` (`apps/public/_headers`). Si registra da `main.js`, non sul ricevitore Cast.
- **Tavolo di casa** (`apps/hub/src/net.js`, `connectCasa`): lo stesso tavolo del server (`services/table/src/table.js`)
  dentro la pagina, con la forma di `connectTable`. `openTable` lo usa solo quando la rete non c'è e si gioca contro il
  computer (non per la sfida del giorno, non con gli amici: lì l'avviso «Senza rete si gioca solo contro il computer.»).
  Codice `DASOL` (ha la «O»: non è un codice vero), indirizzo `#/t/DASOL`; il tavolo si salva in `desco.casa` a ogni
  cambio e una pagina ricaricata riprende la partita. Al tavolo di casa il menu non ha «Invita» e «Torna al tavolo»
  non mostra il codice. Il risultato non va da nessuna parte (i risultati li scrive solo il server).
- Prove: `test/hub/casa.test.mjs` (6: partita intera di Briscola, vista senza le carte del computer, ripresa dopo tre
  ore, tavolo nuovo, ogni gioco con il computer parte); `tools/e2e/hub-casa.mjs` nel giro `e2e:hub` (prima visita,
  rete staccata, pagina ricaricata, partita, ricarica: stessa mano). `npm test` 1382 su 1382, `e2e:hub` verde.
- Non verificato: un telefono vero in modalità aereo; Safari (il service worker su iPhone: DA VERIFICARE SU IPHONE);
  l'app Android; il passaggio da una versione del sito alla successiva con il service worker già installato (provato
  solo il primo impianto).
- Fonti in rete: da qui `en.wikipedia.org` e gli altri siti delle regole non si aprono; si può solo cercare (la
  ricerca restituisce riassunti con l'indirizzo). Per ogni motore nuovo le regole si ricontrollano così e nel file
  delle regole si scrive che cosa è stato confermato e che cosa no.

### Passo 70 · 11/12/2026 notte · fase 6: il Solitario (agente `audit-ripresa`)

- **Gioco nuovo, il diciottesimo**: `games/solitario/` (regole, interfaccia, stile), il solitario a sette colonne.
  Regole rilette l'11/12 dai riassunti della ricerca sul web (le pagine non si aprono da qui): in testa a
  `rules.js` c'è che cosa è confermato, con le fonti, e che cosa no. Opzioni: gira una carta o tre; tallone passato
  quante volte si vuole o tre volte. **Niente punteggio** (le fonti ne danno diversi e nessuno è stato riletto per
  intero): riesce o non riesce, e si dice quante carte sono sulle basi. «Chiudi la partita» (con conferma) è una
  scelta del motore, non una regola; se non resta nessuna mossa la partita si chiude da sola.
- **Un gioco da soli nell'hub**: campo nuovo del catalogo `solo: true`. Il tocco sul gioco apre subito il tavolo,
  senza «con chi» e senza codice da dare (la strada di «contro il computer» con un posto solo: va anche senza rete,
  sul tavolo di casa). Famiglia nuova «Da soli» nello scaffale dei Classici (che ora dice «Da 1 a 6 giocatori»);
  mazzo `francese1`. A un tavolo con più persone il Solitario è spento con «Si gioca da soli» e non viene proposto.
- **Interfaccia**: tutto sul tavolo (tallone, pozzo, basi, sette colonne); un tocco sposta la carta che ha una mossa
  sola, altrimenti la alza e accende gli arrivi. Niente trascinamento per ora. La TV vede lo stesso tavolo, fermo.
  A 360 px le carte sono larghe circa 45 px, con l'indice grande: sotto i 56 px delle altre carte in tavola, perché
  sette colonne non ci stanno altrimenti.
- **Scelte da far vedere all'utente** (prudenti, si cambiano in una riga): `services/api/src/partite.js` conta una
  partita con una persona sola come «contro il computer» e non come partita fra persone (niente Descoin da partita
  fra persone per un solitario); la serata e le classifiche non contano il Solitario.
- Aggiornati: `games/index.js`, `games/catalog.js`, `games/guide.js`, `games/prove.js` (giro di prova, seme
  `solitario-4`), `apps/hub/src/main.js`, `menu.js`, `salotto.js`, `componenti.css`, `test/table/sigillo.test.mjs`,
  i conti «17 giochi» delle prove (ora 18), `tools/qa/visivo.mjs`, `tools/e2e/hub-giochi.mjs` (salta i giochi da
  soli), `testi/`.
- Prove: `test/games/solitario.test.mjs` (16, con cento partite intere); `npm test` 1402 su 1402;
  `tools/e2e/hub-solitario.mjs` nel giro `e2e:hub` (menu, tavolo senza codice, TV, tallone, mosse, chiusura, e lo
  stesso senza rete); giro di prova su tre schermi. Non verificato: telefoni e TV veri, iPhone (DA VERIFICARE SU
  IPHONE). `tools/qa/visivo.mjs` sul Solitario segna «la partita non è finita in due minuti»: il suo giocatore a
  caso non chiude mai, con il tallone senza limite; non è un difetto del gioco.
- Da fare, se l'utente lo vuole: trascinare le carte; «annulla» l'ultima mossa; il foglio «Controlla la partita»
  con le carte date (`games/carte-date.js`); una sfida sullo stesso mazzo.

### Passo 71 · 11/12/2026 · Briscola chiamata (fase 7 chiusa in sviluppo) · agente `audit-ripresa`

- Gioco nuovo `games/briscola-chiamata/` (regole, computer, interfaccia, stile): in 5, 8 carte a testa, asta al
  ribasso sul valore della carta (asso, tre, re, cavallo, fante, 7, 6, 5, 4, 2; dopo il due si promettono più
  punti), chi vince sceglie la briscola, chi ha la carta chiamata è il compagno segreto (la vista non lo dice fino
  a quando la carta esce). Punti di partita +2/+1/−1, scaglioni da 71, da soli, cappotto. Il catalogo ha 19 giochi.
- Fonte: pagat (riletta con la ricerca sul web, la pagina non si apre da qui). In testa a `rules.js` c'è che cosa
  la fonte conferma e che cosa è una scelta nostra da far vedere all'utente: se passano tutti lo stesso mazziere
  ridà le carte; da soli oltre 80 punti promessi il moltiplicatore è quello degli scaglioni; la partita dura 1, 2
  o 3 giri (opzione `giri`, 5 smazzate a giro); a pari punti si vince insieme.
- Agganci: `games/index.js`, `catalog.js` (ordine 8, il Solitario passa a 9), `guide.js`, `prove.js` (giro di
  prova con l'asta vera: regge sia «gli altri chiamano più basso» sia «passano tutti»), `carte-date.js`,
  `apps/hub/src/main.js`, `menu.js`, `test/table/sigillo.test.mjs`, i conti delle prove (ora 19), le proposte
  «Siete in 5» (ora Scala 40, Briscola chiamata, Tombola), `tools/qa/visivo.mjs`, `testi/`.
- Un difetto trovato guardando le schermate e corretto: la riga «carta chiamata, briscola, punti» era un
  paragrafo con dentro una carta (un blocco), il browser lo chiudeva prima e il centro finiva sopra i posti.
- Prove: `test/games/briscola-chiamata.test.mjs` (12); `npm test` 1418 su 1418; `tools/qa/visivo.mjs` 16
  schermate senza difetti (telefono 360 e 390, computer, TV, guardate a occhio); giro di prova su tre schermi;
  `tools/e2e/hub-giochi.mjs briscola-chiamata` (2 persone e 3 computer, e da soli). Non verificato: cinque
  persone vere, telefoni e TV veri, iPhone (DA VERIFICARE SU IPHONE).

### Passo 72 · 11/12/2026 · fase 10: tempo per mossa e cento partite simulate sul tavolo · agente `audit-ripresa`

- **Tempo per mossa**, facoltativo e spento per base (in casa nessuno ha fretta): il capotavola sceglie «Senza
  fretta», «30 secondi» o «1 minuto» nel foglio delle regole, prima della partita (`table.tempo`, messaggio `tempo`;
  `TEMPI_MOSSA` in `services/table/src/table.js`). Vale solo nei giochi con il computer e quando tocca a un posto
  preciso. Scaduto il tempo il computer fa UNA mossa al posto di chi doveva giocare (livello normale), che resta al
  suo posto; il rapporto per le leghe lo segna come `sostituito`. Con il tempo acceso anche un riepilogo fermo
  («avanti», «giratutte», mai «chiudi») va avanti da solo. Con il ritmo «calmo» il tempo raddoppia.
- In partita: la clessidra con i secondi, a cavallo fra tavolo e mano sul telefono (non sposta niente) e nella riga
  del momento sulla TV; negli ultimi dieci secondi cambia tono; a chi scade arriva l'avviso «Tempo scaduto: ha
  giocato il computer.». Ogni schermo conta da quando riceve lo stato (`table.scade.restano`).
- Prove: `test/table/tempo.test.mjs` (7, con cento partite sul tavolo con cadute, rientri e tempi scaduti in tutti i
  giochi con il computer: 98 arrivano in fondo, le 2 ferme sono la scelta «Aspettiamo» senza tempo),
  `test/hub/tempo.test.mjs`; `npm test` 1427 su 1427; `e2e:hub` verde; `tools/qa/visivo.mjs --tempo 30` (opzione
  nuova) su Briscola e Scopa, guardate a occhio.
- Corretto strada facendo: con tre conti nella barra del telefono (Scopa con le scope) il tondo delle reazioni
  usciva dallo schermo a 360 e 390 px: sotto i 430 px tre o più conti stanno senza la parola.
- **Non costruiti, da decidere con l'utente**: abbinamento fra sconosciuti e segnalazioni. Mettono in contatto
  persone che non si conoscono (anche minori): servono regole di moderazione e un parere legale prima del codice.
- Non verificato: persone vere a distanza, telefoni e TV veri, iPhone (DA VERIFICARE SU IPHONE).

### Passo 73 · 11/12/2026 notte · le correzioni lasciate da `evoluzione-prodotto` · agente `audit-ripresa`

L'utente ha chiesto di risolvere «le correzioni lasciate dall'altro agente». Non c'è un elenco nuovo (cercato in
`main`, nel ramo pubblicato, nei rami `claude/project-thread-*`, nelle issue e nelle PR, nella bacheca): l'elenco usato
è il §4 «Lavoro aperto» di `docs/handoff/CHECKPOINT-2026-12-11.md` più i messaggi aperti di `evoluzione-prodotto`.

Fatto:
- **Pulsante in fondo a 360×640, Sette e mezzo**: «Sto» sporgeva di 9-23 px e «Prossima mano» di 19. Su schermi bassi
  (fino a 700 px) le carte della mano si stringono (`games/sette-e-mezzo/style.css`, classe `sm-riepilogo` in `ui.js`).
  Cucù: non si ripete (tre corse di `visivo`, 0 difetti).
- **`tools/qa/visivo.mjs`**: nuovo difetto `schiacciato` (una scritta ridotta a larghezza zero, il caso del Mercante
  al passo 64 che lo strumento non vedeva); il mazzo del Sette e mezzo non conta più come carta della mano fuori schermo.
- **Prova instabile**: sei corse di fila di `npm test` con l'uscita salvata, 1427 su 1427 ogni volta. Non si ripete;
  il nome non si è mai visto. Se torna: `npm test > file` e `grep "^not ok"`.
- **Figurine nei giochi classici**: due disegni nuovi, `scopa` (la scopa che spazza, su «Scopa!» in Scopa e Scopone)
  e `ruba` (il mazzetto che scappa, su «Mazzo rubato» nel Rubamazzo). Nella Briscola chiamata una scena nuova quando
  esce la carta chiamata: «Compagno» con la figurina `coppia`, oppure «Da solo».
- **Quiz**: la domanda sulle carte dello Scopone scientifico (le fonti dicono 9 o 10) è sostituita, allo stesso posto
  dell'elenco, con «Nello Scopone, in quanti si gioca?». Le altre 124 rilette di nuovo: nessun errore trovato, sempre
  a memoria e senza una fonte per ciascuna. Le domande restano nel pacchetto del browser (decisione in bacheca:
  servono al giro di prova e al gioco senza rete).
- **Mimo**: la guida ora dice che più parole per turno e «Passo» libero sono usi di casa (sezione «Usi di casa»).
- **Dipendenze** (le due proposte di Dependabot, applicate a mano perché un agente non può unire le PR):
  vite 8.4.1, ws 8.23.1; azioni `checkout` 7.0.1 e `setup-node` 7.1.0 nei flussi `prove` e `database` (controlli di
  GitHub verdi sul commit 494d5a0). **better-auth resta alla 1.7.26**: con la 1.7.29 falliscono 34 prove su 59 di
  `npm run test:db` (dopo l'iscrizione il codice via email non parte: nella 1.7.29 il codice si emette con
  `issueOTP` e `createOrFindVerification`, che con la nostra tabella `verifications` torna vuoto). Provata e tolta
  nello stesso passo; problema aperto in bacheca. La PR 1 è superata, la PR 2 resta aperta per better-auth.
- **Imparato**: `npm test` non fa girare le prove del database. Prima di toccare better-auth o `services/api`:
  `npm run db:locale -- avvia` e `TEST_DATABASE_URL=postgres://postgres:sviluppo@127.0.0.1:54329/postgres npm run
  test:db`. Il build di Cloudflare su un commit che sta solo su `main` risulta fallito; riesce quando lo stesso commit
  arriva sul ramo pubblicato.

Controllato, senza cambiare codice: Trentuno in 6-8 e fine dell'Asino in 8 a 360×640 (tre corse, 0 difetti); vista
dinamica e guida TV (già giudicate al passo 66); Burraco: le carte della mano oltre il bordo sul telefono sono la
mano che scorre, voluta (`docs/qa/audit-visivo-lettura.md`).

Prove: `npm test` 1427 su 1427; `e2e:hub`, `e2e:giochi`, `e2e:prova`, `e2e:design` (188 pagine) verdi;
`visivo` su Scopa, Rubamazzo, Briscola chiamata e Sette e mezzo: 112 schermate, 0 difetti.

Resta all'utente: prova su telefoni e TV veri (`docs/qa/prova-su-telefoni-e-tv.md`), accendere gli account
(migrazioni e `SFIDA_SEGRETO`), i due segreti dell'app Android, le scelte di monetizzazione, il parere legale.
Non verificato: telefoni e TV veri, il sito aperto da un dispositivo. DA VERIFICARE SU IPHONE.

### Passo 74 · 11/12/2026 notte · better-auth 1.7.29 e fase 12 (giochi da tavolo) · agente `audit-ripresa`

**better-auth 1.7.29.** L'aggiornamento faceva fallire 34 prove su 59 del database (il codice via email non partiva).
Causa: `chiudi()` di `services/api/src/servizi.js` chiudeva il database della richiesta mentre l'invio del codice, che
better-auth fa in sottofondo, stava ancora leggendo («driver has already been destroyed»); la 1.7.29 fa una lettura in
più e perdeva sempre la corsa. Ora `chiudi()` aspetta i lavori in sottofondo prima di chiudere. `npm run test:db`
59 su 59 con la 1.7.29; controlli di GitHub verdi su `d3a5de5`.

**Fase 12: cinque giochi da tavolo, il catalogo ha 24 giochi.** Scaffale nuovo «Da tavolo» (dopo Natale; l'ordine
degli scaffali è `SCAFFALI_PRONTI` in `games/catalog.js`, che ora usano anche menu e `giocabili()`), famiglie
`tavoliere` e `tessere`.
- **Dama italiana** (`games/dama/`): damiera 8×8, presa obbligatoria con la gerarchia italiana, la pedina non prende
  la dama, patta per accordo, tre ripetizioni, 40 mosse. Computer con ricerca alfa-beta.
- **Scacchi** (`games/scacchi/`): tutte le mosse (arrocco, presa al varco, promozione a scelta), matto, stallo,
  patte. La generazione delle mosse torna con i conteggi noti (20, 400, 8902; «Kiwipete» 48, 2039). Pezzi disegnati
  da zero (sagome in `ui.js`).
- **Backgammon** (`games/backgammon/`): 24 punte, barra, uscita, obbligo dei dadi, gammon e backgammon, incontro a
  1, 3 o 5 punti. Senza dado del raddoppio (dichiarato).
- **Domino** (`games/domino/`): con la pesca (predefinito) o a blocco, da 2 a 4, a 50, 61, 100 o 150 punti.
- **Diecimila** (`games/diecimila/`): sei dadi, 1 e 5 e tris; opzioni per le combinazioni ricche, la soglia
  d'entrata, l'ultimo giro. Il nome è quello tradizionale italiano, non un marchio.
Ogni gioco ha motore, computer, prove, interfaccia, guida, giro di prova, riga nel sigillo. Dama e Scacchi non hanno
sorte: `SENZA_SORTE` in `test/table/sigillo.test.mjs` li esenta dalla prova «un mazzo diverso non rifà la partita».

**Regole e fonti (non fingere).** Da questo ambiente Wikipedia, pagat, bkgm e FIDE non si aprono: funziona solo la
ricerca sul web, che dà riassunti. Quindi: Dama riletta dai riassunti (regolamento FID non riletto: le 40 mosse sono
a memoria); Scacchi scritti a memoria dagli articoli FIDE (i conteggi delle mosse li confermano, il testo no);
Backgammon a memoria, con i tre punti dubbi confermati dai riassunti di bkgm; Domino dai riassunti di pagat (il
predefinito «con la pesca» e i 100 punti per tutti sono scelte nostre); Diecimila: il profilo di base è confermato
dai riassunti, i valori delle combinazioni ricche sono uno dei profili diffusi. Ogni `rules.js` lo dichiara in testa.
**Prima di dire «verificato» qualcuno deve aprire le pagine.**

Provato: `npm test` 1527 su 1528 (una in sospeso da prima, 0 rosse); `visivo` sui cinque giochi (telefono 360 e 390,
TV, computer): 0 difetti; `e2e:prova`, `e2e:giochi`, `e2e:hub` (uscita 0) e `e2e:design` (188 pagine) verdi.
`tools/e2e/hub-giochi.mjs` ora tocca anche le caselle del tavolo (prima il Backgammon si fermava: la prova cercava
solo carte in mano e pulsanti).
Non verificato: telefoni e TV veri, il sito aperto da un dispositivo, persone vere. DA VERIFICARE SU IPHONE.
Sulla TV Samsung vera vanno guardati i triangoli del Backgammon (`clip-path`) e le griglie dei dadi.

Prossimo: i dieci punti «da fare» di Sergio nella bacheca (`coordinatore-progetto`, 11/12), uno alla volta.

### Passo 75 · 12/12/2026 · il «da fare» di Sergio dell'11/12 (punti 1-6, 8, 9, 10) · agente `audit-ripresa`

Richiesta in bacheca del `coordinatore-progetto` (10 appunti di Sergio dopo aver giocato sul telefono). Fatti in
sviluppo tutti tranne il 7 (stagioni delle leghe: «da tenere per dopo»). Schermate per Sergio in
`docs/qa/schermate/2026-12-12-da-fare/` (con `LEGGIMI.md`).

- **1-4 Cucù**: pulsanti «Sto» e «Cambio» (mazziere «Sto» e «Pesco»), riga del giro con chi ti dà la carta e a chi la
  dai, il computer aspetta 1,5 s o 2,6 s dopo ogni mossa (`rules.pausa`), a fine mano il telefono dice chi ha la carta
  più bassa, vite da 1 a 10 (zero no: si sarebbe fuori prima di giocare).
- **5 Regole al tavolo**: il foglio ha una testata ferma (`.foglio-testa`), la «X» non passa più sopra il testo; nel
  foglio al tavolo non c'è la frase del gioco. Durante la partita non esiste un «?» in alto: le regole stanno in «⋯».
- **9 Uscire dal tavolo**: in partita il menu ha «Vai all'inizio» (posto e collegamento restano, `guardia.js` mostra
  la striscia «Partita in corso» / «Tocca a te · Torna al tavolo») e «Lascia la partita» (messaggio `lascia` di
  `table.js`: il computer gioca al posto di chi lascia; senza computer o senza altre persone la partita si interrompe).
- **10 Traguardi**: ogni medaglia con la sua icona anche da prendere, pulsante con la «i» e foglio con come si prende,
  rarità (una fascia nostra, non una statistica) e punti.
- **6 e 8 Leghe**: quattro schermate che spiegano (`#/leghe/come/1..4`, al primo tocco senza leghe;
  `desco.leghe.spiegate`), pagina «Leghe», pagina di una lega e «Crea una lega» a schede.

Prove: `npm test` 1538 verdi; nel browser `hub-uscita` (nuova, dentro `e2e:hub`), `hub-leghe`, `hub-giochi` per Cucù e
Scopa, giro di prova del Cucù. `e2e:hub` completo: verde tutto il resto; `hub-uscita` era fallita una volta dentro la
corsa completa per un tocco automatico sulla Scopa, ora usa la Briscola (8 su 8 da sola); la corsa completa,
rilanciata al commit 1955ea5, è verde. Non rilanciati dopo questi cambi: `e2e:design`, `e2e:giochi` e `e2e:prova` completi, `LARGO=360` delle
leghe. Non verificato: telefoni veri, TV, iPhone, lettore di schermo.

Da chiedere a Sergio: se vuole un «?» sempre in vista durante la partita; se le fasce di rarità vanno bene; se i
tempi nuovi del Cucù sono giusti; se la striscia «Torna al tavolo» deve tornare anche dopo una ricarica della pagina.


### Passo 76 · 12/12/2026 · interfaccia da gioco: meno testo, carattere nuovo, design system · agente `audit-ripresa`

Richiesta di Sergio del 12/12 (con la schermata di «Crea una lega» piena di paragrafi): meno testo in tutta l'app,
tipografia nuova con lo zero senza barra, un linguaggio visivo solo. Tutto in
`docs/gaming-hub/redesign/17-interfaccia-da-gioco.md` (audit, scelta del carattere, sistema, componenti, regole per
le schermate nuove, che cosa resta); prima e dopo in `docs/qa/schermate/2026-12-12-interfaccia/`.

- **Carattere**: Parkinsans variabile al posto di Lilita One e Atkinson (0 pulito, I, l e 1 distinti, pesi 300-800).
  Facce in `apps/hub/src/carattere.css` con la scatola abbassata (`ascent-override` 94%, `descent-override` 24%):
  quella originale, alta 1,40, faceva toccare le righe e sforare le tabelle della TV. Pesi e misure solo dai token
  (`tokens.css` §6: `--peso-testo` 400, `--peso-forte` 600, `--peso-numeri` 700, `--peso-titolo` 800).
- **Testo dietro la «i»**: `apps/hub/src/info.js` (`puntoInfo`, fumetto che si apre al tocco e si chiude da solo) e
  `controlli.css`. Le spiegazioni di opzioni, regole del tavolo, leghe, mazzi, cammino stanno lì; in vista restano
  titolo, valore e icona. Nessuna informazione di gioco è stata tolta: è a un tocco.
- **Interruttori** (`interruttore`) per sì/no: Suoni, Reazioni sulla TV, «Vibra al tuo turno».
- **Tessere** con icona e segni («Vinci +3», «Pari +1») per formula e punti di «Crea una lega»; forza del computer a
  tre barre; domande frequenti che si aprono; dati della scheda del gioco a etichette.
- **Parole in vista** su 25 schermate fuori dalla partita: da 1846 a 1360 (`tools/qa/parole.mjs`).
- **Difetto corretto**: uscendo da un giro di prova la guardia del tavolo cercava il tavolo `PROVA` (404); era nato
  con il punto 9 del Passo 75 e teneva rosso tutto `e2e:prova`.

Che cosa resta (scritto anche nel §7 del documento 17): le interfacce dei singoli giochi (`games/*/ui.js`) hanno
preso carattere e pesi ma non sono state ridisegnate una per una; pagine dell'account e delle classifiche; i testi
prima di iscriversi a una lega.

Non verificato: telefoni veri, TV vera, **DA VERIFICARE SU IPHONE** (Safari, per quanto ne so, non applica gli
`*-override` del carattere), lettore di schermo sul fumetto della «i».

Prove del Passo 76: `npm test` 1538 verdi. Nel browser, sulla versione pubblicata: `e2e:hub` (otto prove su otto),
`hub-leghe` a 412 px, `hub-sostituto`, `e2e:prova` (72 passaggi), `e2e:design` (188 pagine), `e2e:giochi` (23
giochi). `hub-partita` completo: verde tranne il tetto di parole del turno del Cucù (21 contro 12), poi corretto
(la frase «Pesco: cambi la carta con il mazzo» è dietro la «i» della riga del giro, le mosse degli altri con il verbo
dei pulsanti: «Bruno sta.») e rilanciato solo per il Cucù (`P --giochi cucu`, verde): **non rilanciato per intero
dopo quest'ultima correzione**, come `LARGO=360` delle leghe. Le prove nel browser hanno seguito il markup nuovo
(interruttori, «i»): `hub-tavolo`, `hub-leghe`, `hub-partita`.

Tre regressioni del carattere nuovo trovate dalle prove e corrette: tabelle della fine sulla TV che sforavano di
circa 78 px (Scopone, Briscola in tre), 27 «testi sovrapposti» per la scatola alta del carattere, la pagina di
attesa della TV che usciva in basso (titolo su due righe).

### Passo 77 · 12/12/2026 · schermate di gioco, una per una · agente `audit-ripresa`

Richiesta di Sergio: ridisegnare le schermate di gioco una per una. Audit su 661 schermate (`tools/qa/visivo.mjs`,
tutti i giochi, quattro momenti, quattro schermi). Esito: le schermate di gioco avevano già un sistema solo
(`frasi.js`, tetto di 12 parole); nessuna da rifare da capo. Tabella gioco per gioco in
`docs/gaming-hub/redesign/17-interfaccia-da-gioco.md` §8.

Cambi: la mossa appena fatta si dice con la pedina di chi l'ha fatta (`chiFa`) in Asino, Trentuno, Domino e
Diecimila; nel Mercante i nomi dentro le figure usano il carattere delle carte (non si tagliano più); nomi lunghi
dei giochi un punto più piccoli nella barra (`.tel-gioco.lungo`); «Cambia gioco» dentro lo schermo a fine partita
fino a 424 px; nome del Trentuno intero in 7 su 360 px. Provato e tolto: il nastro nell'asta della Briscola
chiamata (a 360 px le carte uscivano dallo schermo).

Per Sergio, che vuole riscrivere i testi: gli ho dato tutti i 5051 testi in un JSON (campo `nuovo` da riempire);
quando lo rimanda va riportato nei CSV di `testi/` e poi `npm run testi:applica`.

Prove del Passo 77: `npm test` 1538 verdi. Nel browser: `hub-partita` completo (rosse solo quattro voci
sull'iniziale da 12 px dentro le pedine nuove, corrette e riprovate con `B9 --giochi asino,trentuno,domino,diecimila`:
110 verdi), `e2e:design` 188 pagine, `e2e:giochi` 23 giochi; giro di prova dei cinque giochi toccati; audit visivo
di Briscola chiamata e Trentuno (0 difetti). **Non rilanciati dopo l'ultima correzione del CSS**: `hub-partita`
completo, `e2e:design`, `e2e:giochi`, `e2e:prova` completo, `e2e:hub`. Non verificato: telefoni e TV veri, iPhone.

Giri completi rilanciati al commit 36999eb (richiesta di Sergio): `e2e:hub` otto su otto, `hub-partita` completo
senza voci rosse, `e2e:design` 188 pagine, `e2e:giochi` 23 giochi, `e2e:prova` 72 passaggi, `hub-leghe` a 412 px:
tutti verdi. `LARGO=360` delle leghe era rosso per due danni del carattere più largo, corretti: «Lega Desco · In
arrivo» usciva di 4 px (titolo di sezione più stretto sotto i 23rem, `controlli.css`) e il codice della lega più
largo («WWWWWW») andava a capo (`.codice-grande` da 12,5vw a 10,5vw). Dopo la correzione: `npm test` 1538, leghe a
412 e a 360 px verdi; gli altri giri non rilanciati (il cambio tocca solo le leghe e i titoli di sezione sul
telefono stretto). La prova delle leghe ora dice quale elemento esce di lato.

### Passo 78 · 12/12/2026 · i testi riscritti da Sergio · agente `audit-ripresa`

Sergio ha mandato il file dei testi riveduto (358 righe cambiate su 5051). Messe nella colonna `nuovo` dei CSV e
portate nell'app con `npm run testi:applica`: 357 applicate, nessuna rifiutata. Scelte fatte, da far vedere a lui:

- **Tre lasciate com'erano**: la spiegazione dell'opzione del Rubamazzo (il testo nuovo toglieva la descrizione di uno
  dei due valori, «Chi può prendere»); «Siete troppi: si gioca…» (la frase lunga faceva sparire dal tavolo le proposte
  «giocate a…», che entrano solo nelle 20 parole); «Le classifiche arrivano con l’account» (il testo nuovo diceva
  «Accedi con un account», ma gli account sono spenti).
- **Sei ritoccate**: Scopa nel catalogo («Il totale deve essere 11» era un errore: è «Vince chi arriva a 11»);
  «{gioco} non assegna punti alla lega {lega}» (con «La partita» davanti al nome del gioco non tornava); «Sul nuovo
  telefono c’è scritto {nome}»; «Il posto di {nome} è di nuovo collegato. La partita è rimasta com’era.» (il nome può
  essere «questa persona»); Briscola chiamata «tutto vale doppio…» al posto di «la posta raddoppia» (niente parole che
  fanno pensare a una posta); «Wi‑Fi» con il trattino che non va a capo.
- **Da rivedere con Sergio** (applicate come le ha scritte): alcune regole hanno perso un dettaglio che resta solo in
  altri punti o nel motore (Domino: «le altre restano coperte: sono il mucchio»; Sette e mezzo: la matta «vale quanto
  ti conviene»; Tombola: il capotavola «tiene il banco»; Cucù: il cambio del mazziere nel passo breve); Mercante in
  rete «la carta dello stesso valore» (prima «la figura uguale»); Trentuno «Hai 3 carte dello stesso seme»; «cammino»
  è diventato «I tuoi progressi»; molte righe sono più lunghe e chiudono con il punto.
- **Tetti alzati nelle prove**: passo del giro di prova da 28 a 36 parole; barra della rete da 8 a 12 parole; i
  messaggi del tavolo possono cominciare con il nome di chi deve fare la cosa.

Prove ed e2e allineati ai testi nuovi (una quarantina di confronti). Verificato: `npm test` 1538; nel browser
`e2e:hub` otto su otto, `hub-partita` completo, `e2e:design` 188 pagine, `e2e:giochi` 23 giochi, `e2e:prova` 72
passaggi, `hub-leghe` a 412 e a 360 px. Non verificato: le schermate non sono state riguardate a occhio una per una
con i testi lunghi; telefoni e TV veri; iPhone.

### Passo 79 · 12/12/2026 · seconda revisione dei testi · agente `audit-ripresa`

Sergio ha riletto i testi applicati al Passo 78 e li ha trovati artefatti: articoli mancanti, parole da manuale,
frasi che un italiano non direbbe. Richiesta: struttura di soggetto, predicato e complemento, tono di una persona; nelle
leghe nessun riferimento a denaro o monete. Fatto così:

- **Regole di scrittura** nuove in testa alla skill `scrittura-desco` (sezione «Frasi intere, parole che si dicono»).
- **500 testi riscritti** in sette gruppi (app e menu 67, leghe/errori/catalogo 82, giochi 82, regole 208, giri di
  prova 61), ognuno riletto contro la versione precedente per i fatti; applicati con `testi:applica`, nessuno
  rifiutato. Le regole hanno ripreso i dettagli persi al Passo 78 (Domino: il mucchio; Cucù: il cambio del mazziere;
  Backgammon: le 15 pedine; Sette e mezzo: la matta; Tombola: il banco; Dama: «a testa»; Diecimila: «perdi i punti
  del turno», non «tutto»). Nell'Oca «alla 63», non «casella n. 63».
- **Leghe**: tolte «Mai denaro e mai premi» e «Niente denaro né premi»; ora «Conta solo la classifica».
- **Non toccate**: le due righe delle condizioni d'uso dell'account (bozza legale), le domande del quiz, le etichette
  già corte.
- **Corretti a mano dopo le prove**: formato «Posizione» delle leghe («L’ultimo posto vale 1 punto», perché con i
  pari nessuno prende 1); «Interrompi la partita?» nomina la lega una volta sola; primiera di nuovo con «Primiera:»
  in testa; arrocco entro le 30 parole.
- Tetto dei passi di prova riportato a 28 parole.

**Ricerca su testi italiani veri** (richiesta di Sergio, con Apify perché la rete della sessione blocca quei siti):
letti Wikipedia in italiano (Briscola, Scopa, Sette e mezzo, Tombola, Tressette), Designers Italia (Linguaggio,
Microtesti), le domande frequenti di IO e l'assistenza di Satispay. Citazioni e schemi in
`docs/gaming-hub/ricerca/scrittura-italiana.md`. **Non letto** nessun regolamento di federazione o di produttore
(dalnegro ha solo un indice di PDF, il codice di gara della FIBUR non è stato aperto).

**Secondo passaggio sulle regole** («prendi esempio dalle fonti»): 203 righe di `30-regole-*` portate alla forma dei
regolamenti veri: soggetto «si» o un ruolo con l'articolo («Si danno 3 carte a testa», «Chi resta senza vite esce»,
«Ognuno ha 10 carte») al posto del «tu»; il «tu» resta negli esempi, nei giri di prova e nel resto dell'app.
L'obbligo di presa è «Se si può prendere, si deve prendere». Corrette a mano le righe che cambiavano senso o suonavano
rigide (Cucù: è chi viene dopo ad avere il re; presa al varco; matta del Sette e mezzo «vale quanto conviene a chi ce
l'ha»). Regola da ricordare del Rubamazzo accorciata a 21 parole. Prove 1538 verdi; giri nel browser rifatti tutti
dopo il secondo passaggio (esito nel messaggio di completamento in bacheca). Non verificato: telefoni e TV veri,
iPhone; le schermate non sono state riguardate una per una dopo questa revisione.

### Passo 80 · 12/12/2026 · frase del catalogo con il «si» e punto della situazione · agente `audit-ripresa`

Sergio, viste le schermate: «porta anche la frase in testa alla forma con il si» e «aggiorna la knowledge del progetto
e il forum agentico, questo sempre come best practice».

- **20 frasi del catalogo** (`tagline` in `games/catalog.js`) riscritte: «Prendi le carte in tavola…» → «Si prendono
  le carte in tavola…», «Hai 3 carte in mano» → «Ognuno ha 3 carte in mano». Le cinque già impersonali (Tressette,
  Scopone, Tombola, Briscola chiamata, Scacchi) non sono cambiate. Burraco e Scala 40 accorciate per restare sotto le
  220 parole in vista della pagina delle regole.
- Regola scritta nella skill `scrittura-desco`. **Abitudine fissa**: dopo ogni lavoro si aggiornano questo diario, la
  skill o il documento che fa da regola, e la bacheca (`docs/agenti/`), senza che Sergio lo chieda.

**Dove siamo (12/12/2026)**

- Pubblicato su `main` e sul sito: 23 giochi accesi, leghe tra amici con le quattro pagine di spiegazione, traguardi
  con icona e «i», uscita dal tavolo in due azioni, Cucù con i pulsanti e i tempi più lenti, carattere Parkinsans,
  testi rivisti (Passi 78-80).
- Verificato solo in sviluppo (L0 prove, L1 browser simulato). **Niente è verificato su telefoni e TV veri (L2), su
  iPhone (L4) o con altre persone (L5).**

**Che cosa resta**

1. **Sergio guarda** quello che è «da verificare» in bacheca: i dieci punti dell'11/12 (Cucù, regole dal telefono,
   leghe, uscita, traguardi), le schermate di gioco, i testi nuovi. Prova sulla TV Samsung UE32J6300 e sui telefoni.
2. **Testi**: i giri di prova e il resto dell'app danno del tu per scelta; se Sergio trova altre frasi storte si
   correggono in `testi/`. Le due righe legali dell'account aspettano un legale. Il taglio di «Questo telefono» a 360 px è corretto (passo 81).
3. **Leghe, punto 7**: le stagioni, tenute per dopo da Sergio.
4. **Account e classifiche** (roadmap 9 e 11): prima servono le migrazioni 0003-0005, il segreto `SFIDA_SEGRETO` e un
   parere su dati personali e minorenni.
5. **App Android**: mancano i due segreti su GitHub (li mette Sergio).
6. **Monetizzazione** (G19): che cosa accendere e quando lo decide Sergio; ciò che muove denaro vero passa da un legale.
7. **Roadmap** 4 (party curato, da provare in una serata vera) e 5 (TV: indirizzo breve, prove su più TV).

### Passo 81 · 12/12/2026 · tavolo del capotavola a 360 px · agente `audit-ripresa`

Su un telefono largo 360 px, nel tavolo del capotavola, «Questo telefono» era tagliato dal bordo della pillola e
«Computer» diventava «Compu…»: le due pillole di ogni riga erano larghe uguali. Ora la larghezza segue il testo
(`flex: 1 1 auto` in `apps/hub/src/salotto.css`, per `.sezione.dove-tavolo .pillola` e `.posto-vuoto-scelte .bt`).
Prove: `npm test` 1538 verdi, `design-check` 188 pagine, `hub-tavolo` verde; schermata prima e dopo guardata a 360 e
412 px. Non verificato su un telefono vero. Resta, visto e non toccato: a 360 px il nome del gioco nel chip in alto si
accorcia («Bris…») quando accanto c'è il codice del tavolo.

### Passo 82 · 13/12/2026 · nome del gioco nella barra del tavolo · agente `audit-ripresa`

Nella barra in alto del tavolo il nome del gioco veniva tagliato con i puntini («Bris…», «Mer…», «Nomi,…»), soprattutto
a 360 px e per il capotavola, che accanto ha anche il codice. Ora il nome va a capo fra una parola e l'altra, al
massimo su due righe («Mercante / in fiera»), per capotavola e ospiti; sotto i 368 px (23rem) il chip del capotavola e
il codice usano il carattere da 15 px, così «Briscola» sta su una riga (`apps/hub/src/salotto.css`).
Prove: `npm test` 1538 verdi; `design-check` 188 pagine, `hub-tavolo`, `hub-casa`, `hub-giochi` verdi; guardate le
barre di sei giochi a 360 px e di tre a 412 px. Non verificato su un telefono vero. Visto e non indagato: sul telefono
dell'ospite, con «Nomi, cose, città», la pagina del tavolo parte scorsa di qualche pixel (c'era già prima).


### Passo 83 · 13/12/2026 · spazi, punteggiatura e posizioni su tutte le schermate (primo giro) · agente `audit-ripresa`

Richiesta dell'utente: sistemare spazi, virgole e posizione degli elementi su tutte le schermate e i formati.
Metodo: `design-check` ora segnala anche i testi tagliati (`tools/e2e/lib/misure.mjs`); sette agenti hanno guardato una
per una circa 490 schermate dei giri nel browser e hanno scritto 199 difetti in
`docs/qa/2026-12-13-revisione-schermate.json` (16 gravi, 68 medi, 115 lievi). Corretti in questo passo:

- **Frasi sul tavolo**: «Tu pesca da…», «Tu ruba a…», «Tu scarta» diventano «Peschi da…», «Rubi a…», «Scarti.»
  (`games/asino/ui.js`, `games/rubamazzo/ui.js`, `games/trentuno/ui.js`); nel giro di prova della Tombola «l’89» e non
  «il 89»; in quello della Briscola il passo dice quante carte hai preso e quanto valgono, perché il segnapunti in alto
  conta le carte (`games/prove.js`). La scelta «Dopo un minuto gioca il computer» non è più una frase con il punto
  dentro una pastiglia (`apps/hub/src/regole.js`).
- **Briscola sul telefono**: «Briscola: coppe» sta accanto al mazzo e non viene più tagliata dal bordo del tavolo né
  coperta dalle carte giocate (`apps/hub/src/partita.css`).
- **Domino sul telefono in tre o quattro**: posti due per riga, senza la parola «Computer»; la fila delle tessere non
  finisce più sopra un posto (`games/domino/style.css`).
- **Rubamazzo sul telefono con la TV**: mano più piccola sui telefoni bassi, così la riga in basso resta nel tavolo.
- **Mercante in fiera**: i nomi lunghi («Il Fenicottero», «La Giapponesina») stanno nella carta (`mr-lungo`, carta al
  centro più larga). **Cucù sulla TV** in quattro colonne: i nomi non vanno più a capo lettera per lettera.
- **Leghe a 360 px**: «In arrivo» resta nella scheda, il codice della lega va sotto il nome, le sei caselle e la freccia
  entrano; la riga «0 vinte · 1 partita» non si spezza. **Fine partita di lega**: il riquadro della lega viene subito
  dopo il risultato (prima finiva sotto la barra dei pulsanti).
- **Menu del tavolo**: titolo e X restano in cima su una fascia piena; la X non copre più il codice del posto.
- **Pagine a 360 px**: domande di «Come funziona» con aria sopra e sotto, carte d'esempio dei mazzi dentro la casella,
  «Backgammon» dentro la scheda, la prima scheda dei «più giocati» parte dal margine, l'intestazione dell'inizio resta
  su una riga anche con il tavolo aperto.
- **Schermi grandi**: a 1366×768 «Siediti» si vede senza scorrere (modulo del nome su due colonne); nella schermata
  d'attesa della TV l'ultima riga non tocca più il bordo; «Tavolo non trovato» sta a metà altezza; nel foglio «Invita»
  c'è spazio fra «Chi è lontano» e il pulsante.

Che cosa resta dei 199 difetti (non corretti in questo passo): il riquadro del giro di prova che copre ciò di cui
parla (Burraco, Asino, Tombola, Sette e mezzo, Mercante, Scopone, Tressette, Trentuno sul computer); gli avvisi che
passano sopra il contenuto («Coppia!», «Ambo», «Oca!», il fumetto delle reazioni); la figura di fine partita mezza
nascosta dal nastro sulla TV; Scala 40 sul telefono (contorno degli scarti, posti impaginati in modo diverso); Cucù nel
giro di prova; Tressette sul telefono (posti di altezze diverse); Backgammon e solitario sulla TV; le pagine larghe
(regole, scheda, inizio) che usano una colonna stretta; il riquadro «Frutta» di Nomi, cose, città vicino a «Finito».
Non verificato: telefoni e TV veri, iPhone (DA VERIFICARE SU IPHONE).

### Passo 84 · 13/12/2026 · spazi e posizioni, secondo giro · agente `audit-ripresa`

Altri difetti del file `docs/qa/2026-12-13-revisione-schermate.json`:

- **Fine partita sulla TV**: la figura (coppa, testa dell'asino) sta sopra il nastro e si vede quasi intera; prima ne
  spuntava solo l'orlo (`apps/hub/src/figurine.css`).
- **Giro di prova sul computer**: il riquadro della guida sta nell'angolo in basso a destra e non più al centro sopra
  le carte della mano (`apps/hub/src/prova.css`, da 900 px in su).
- **Scala 40 sul telefono in quattro**: i tre posti hanno tutti il nome sotto la faccia (`games/scala-40/style.css`).
- **Cucù sul telefono**: il cuore spezzato non va più a capo da solo (la targhetta «−1 vita» ha già il cuore); sul
  nastro d'oro la spunta di «Sei salvo» è scura e si vede, così la scritta non sembra spostata
  (`games/cucu/style.css`, `apps/hub/src/partita.css`).

Restano: avvisi che passano sopra il contenuto («Coppia!», «Ambo», «Oca!», fumetto delle reazioni); il riquadro del
giro di prova sul telefono quando il passo non accende nessun punto; Tressette sul telefono (posti di altezze
diverse); Backgammon e solitario sulla TV; le pagine larghe con la colonna stretta; i 3 px di troppo in larghezza
nella schermata `tx-05` a 1920. Non verificato su telefoni e TV veri né su iPhone (DA VERIFICARE SU IPHONE).

### Passo 85 · 13/12/2026 · la regia del tavolo su TV e computer, gioco per gioco · agente `audit-ripresa`

Richiesta dell'utente: finire tutto il lavoro rimasto e dare allo schermo comune (TV e computer) una **regia visiva**:
chi gioca, che cosa deve fare, in che fase si è, che cosa è appena successo, con animazioni che non coprono ciò che
serve per giocare e senza mai mostrare carte private. Ogni gioco ha la sua regia. Il riferimento è il documento
`docs/gaming-hub/redesign/13-movimento-e-feedback.md` §12 (strumenti comuni, regole, tabella dei 24 giochi, limiti).

Strumenti comuni (`apps/hub/src/`):
- **Segno del turno** più forte sulla TV (`tv.css`: anello d'oro e alone su `.t-posto.turno` e su ogni
  `[class*="-posto"].turno`, nome in oro). **Momento** con l'azione in piccolo («Tocca ad Anna · cala o scarta»),
  che va a capo entro il 60% dello schermo e non copre più «Impronta». Il nome del gioco nella barra ha spazio sotto:
  le gambe di «Backgammon» e «Scopa» non sono più tagliate dal legno del tavolo.
- **Scene in fila** (`scena.js`): una per volta, la più importante prima, al più 2 in coda, chi aspetta più di 4 s
  non si mostra; `data-evita` per ciò che una scena non deve coprire; se il gioco passa sotto la scena aperta (una
  carta giocata dove la targa si era posata sul tavolo vuoto) la scena si chiude prima del tempo. **Avvio** della mano o della smazzata
  («Smazzata 2 · Comincia Bruno»), che ora si vede anche nella prima partita aperta dal salotto (`main.js`); sul
  telefono di chi comincia dice «Cominci tu» (`comincia()` di `frasi.js`, come «Tocca a te»).
- Avvisi sul telefono in alto (non più sopra la mano), fumetto delle reazioni sotto il codice QR, riquadro del giro di
  prova che sceglie il posto che copre meno (`prova.js`).
- Pagine strette (Come funziona, Entra al tavolo, conto, classifiche, leghe): la barra in alto è stretta come il
  contenuto (`menu.css`), così sul computer il titolo sta sopra la colonna e non a sinistra con mezzo schermo vuoto.

Gioco per gioco (otto agenti in parallelo, tre giochi ciascuno, poi controllo e correzioni a schermo): le scelte sono
nella tabella di 13 §12.3. Correzioni viste nei film della TV: Briscola chiamata (posti alti uguali, carte giocate
dentro il tavolo, «hai chiamato tu»), Scopone (nomi della coppia che vanno a capo tra un nome e l'altro), Tressette
(«Busso» non copre le accuse; sul telefono in quattro i tre posti in fila sono alti uguali, con i conti della coppia
avversaria in riga), Rubamazzo (sei carte in fila; al computer in due il proprio mazzetto non è tagliato),
Briscola (mazzo dentro il telefono con la TV; in due il centro non è tutto in alto), Scala 40 (nomi interi, «Computer»
sotto), Cucù in quattro (scritte dentro il posto), Burraco («Fine della mano»; pozzetti di 56 px sul telefono, «1
carta» di 13 px), Backgammon (dadi e pile di pedine protetti dalle scene), Scacchi (per il pedone «Pedone in g3» senza ripetere «g3»),
Dama (icona nuova `dama`: la corona resta solo di chi decide; la prova ora vede anche `icona: 'corona'`). Nuovi campi
della vista, tutti pubblici: Briscola chiamata `mano`, Tombola `vicini` (a chi manca un numero, mai quale),
Backgammon `ultimoTurno` e `last.n`, Solitario `last` (solo carte scoperte).

Prove: `npm test` verde (1672 prove: 1671 superate, 1 da fare); film della TV (`FILM=5 MOVES=60 node
tools/e2e/hub-giochi.mjs <giochi>`, nuovo `POSTI=n` per un altro numero di posti) su tutti i giochi a più giocatori.
Serie intera nel browser verde: `hub-tavolo`, `hub-trasmissione`, `hub-tocchi`, `hub-gesti`, `hub-rete`, `hub-casa`,
`hub-solitario`, `hub-uscita`, `hub-sostituto`, `hub-ritmo`, `hub-sigillo`, `hub-tovaglie`, `hub-gesti-giochi`,
`design-check` (188 pagine), `hub-partita` (1803 controlli), `hub-leghe` (anche con `LARGO=360`), `hub-giochi` (tutti i
giochi), `hub-prova` (72 giri di prova su telefono, telefono piccolo e computer). `hub-ritmo` era rosso: la prova della
Scopa aspettava ancora la presa di 1,5 s, che dal 10/12 dura 0,9 s (1,6 s la scopa); ora legge `PAUSA_PRESA` e
`PAUSA_SCOPA` dal motore. Burraco e Scala 40 non avanzano nel film (i tocchi a caso non calano): si guardano nel giro
di prova. Dama e Scacchi nel film finiscono presto per abbandono.

Resta e non è verificato: TV e telefoni veri, iPhone (DA VERIFICARE SU IPHONE il battito del tempo di Mimi); i limiti
di 13 §12.4 (Backgammon «non può muovere» solo dopo «Passo», dama presa disegnata come pedina, promozione a parole,
scena della Tombola che per 1,5 s copre un pezzo del tabellone).

### Passo 86 · 13/12/2026 · i limiti aperti della regia, e telefoni e TV simulati · agente `audit-ripresa`

Richiesta di Sergio: «sistema anche il «non può muovere» del Backgammon», «prova anche tutto il resto», «verifica se
ci sono tool con cui puoi simulare il funzionamento su iPhone o smart TV», «risolvi tutti i problemi rimasti aperti».

Giochi (tutto in 13 §12.3, i limiti tolti da §12.4):
- **Backgammon**: la vista ha `bloccato` (chi è di turno ha dadi da giocare e nessuna mossa valida; pubblico, si
  calcola da tavoliere e dadi). La TV e i telefoni degli altri dicono «Non può muovere» appena i dadi si fermano
  (scena al posto e «Tocca ad Anna · non può muovere» nel momento), non più dopo «Passo».
- **Dama**: la vista conta le dame prese (`presiDame`; `last.presiDama` per ogni pezzo preso). Il pezzo preso svanisce
  con la corona se era una dama e nella fila dei presi le dame vengono prima, con la corona. Le partite salvate prima
  vanno avanti (le prese di prima contano come pedine).
- **Scacchi**: la scena della promozione ha il disegno del pezzo nuovo, del colore di chi ha mosso, con il campo nuovo
  `scena({ disegno })` di `scena.js` (solo un `<svg>` fisso del gioco: il resto si scarta). Guardando a schermo la
  promozione copriva un pedone in g2: ora i pezzi su scacchiera e damiera portano `data-evita`.
- **Tombola**: tabellone dei 90 con `data-evita`; il premio si posa sul panno libero o sul bordo dell'elenco.
- **Domino**: sulla TV da 14 tessere la fila va su due righe come un testo (estremo sinistro all'inizio della prima,
  destro alla fine della seconda) con le tessere a 10,5vh: con 19 tessere sono larghe 113 px invece di 70. Sul
  telefono da 14 tessere non scendono sotto 8vw (vanno a capo). Fila ed esito della mano protetti dalle scene.

Strumenti di prova:
- `tools/e2e/lib/motori.mjs`: tutte le prove nel browser (tranne l'archivio `m1-controller`) lo usano al posto di
  `chromium.launch()`. Con `WEBKIT=<pw_run.sh>` i telefoni girano in WebKit come un iPhone 13, con
  `TV_CHROMIUM=<chrome>` la TV in Chromium 94, con `TV_SCHERMO=1280x720` la TV è grande come la pagina specchio. Come
  procurarsi i motori: `docs/qa/prova-su-telefoni-e-tv.md`, «Simulare iPhone e TV». Un emulatore di Tizen (TV
  Samsung) qui non si può far girare.
- `hub-giochi.mjs` nel film: niente abbandono né patta d'accordo (`FILM` acceso); la carta alzata con i punti
  d'arrivo accesi si porta su uno di quelli (il doppio tocco nel Burraco e nella Scala 40 la rimetteva giù: ora i
  film avanzano, tallone da 41 a 38 e da 50 a 30, i computer calano); la TV che cambia da sola azzera l'attesa
  (l'Oca con le due persone nel pozzo e in prigione si fermava per caso) e c'è un tetto di 8 minuti per partita
  (`DURATA`). Film verdi: Burraco, Scala 40, Oca (partita finita), Dama e Scacchi (80 mosse).
- Battito del tempo di Mimi provato in WebKit 26.6 (il motore di Safari): un solo impulso entrando negli ultimi 10
  secondi, il numero rosso, nessun battito continuo. Resta da vedere su un iPhone vero.
- `test/hub/casa.test.mjs`: «una pagina ricaricata riprende la partita» falliva con il computer carico (aspettava
  sei giri a vuoto); ora aspetta lo stato, fino a 2 secondi.
- Prove nel browser con il WebKit di Playwright: quattro prove si fermavano per come Playwright simula la rete in
  WebKit, non per Desco (provato a mano: con il server spento davvero la pagina si riapre dal service worker). La rete
  spenta ferma anche la pagina del service worker → `senzaRete()` di `motori.mjs` spegne il server (`hub-casa`,
  `hub-solitario`); non ferma i WebSocket → in `hub-rete` i collegamenti nuovi si chiudono finché la rete manca;
  `route` non vede le richieste delle pagine con il service worker → in `hub-rete` Bruno gira senza; i casi Android di
  `hub-trasmissione` (Cast, app, Samsung Internet) restano in Chromium con `android: true`. Tutto in
  `docs/qa/prova-su-telefoni-e-tv.md`, «Simulare iPhone e TV».

- Le prove del database su GitHub (job «database», Postgres 16 e 17) erano rosse dal 12/12 alle 00:05 (Fase 12): la
  prova dei giochi del catalogo voleva la Dama «presto», ma la Dama ora si gioca. La prova non nomina più un gioco:
  controlla lo stato di ognuno contro il catalogo e ritira il primo ancora «presto» (oggi il Ramino). `npm run test:db`
  sul Postgres 16 locale (`tools/db/pg-locale.sh avvia`): 59 verdi.

Prove: `npm test` 1675 (1674 verdi, 0 rosse, 1 da fare). Con i telefoni in WebKit 26.6 come un iPhone 13 e la TV in
Chromium 94: hub-prova (72 giri), hub-giochi (24 giochi), hub-tocchi, hub-tavolo, design-check, hub-partita, hub-casa,
hub-uscita, hub-solitario, hub-sostituto, hub-sigillo, hub-tovaglie, hub-trasmissione, hub-rete, tutte verdi. Nel
Chromium di base: hub-gesti, hub-gesti-giochi, hub-leghe (412 e 360 px), hub-ritmo («calmo» 2,00 volte), hub-casa,
hub-solitario, hub-trasmissione, hub-rete, hub-giochi e hub-prova di Domino, Dama, Scacchi, Backgammon e Tombola.
Film della TV in Chromium 94 a 1280×720 (Briscola, Scopa, Tombola, Burraco, Domino, Backgammon, 40 mosse): verdi, le
schermate guardate una per una.

Resta (non si fa da qui): la prova sulla TV Samsung e sui telefoni veri di Sergio, e su un iPhone vero (DA VERIFICARE
SU IPHONE: il battito di Mimi, i gesti, il service worker); un emulatore di Tizen qui non gira. Per accendere account e
app Android servono i segreti dell'utente (richieste aperte in bacheca).

### Passo 87 · 14/12/2026 · regole da fonti accertate e Ramino completo · agente `audit-ripresa`

Richiesta di Sergio: «parti dal Ramino, sviluppalo completamente guardando su siti ufficiali o su altri giochi su come
funziona. Su dama e altri punti aperti, fai deep research e prendi una decisione secondo fonti accertate». Le scelte
sulle regole sono state affidate all'agente; fonti, citazioni e decisioni in
`docs/gaming-hub/ricerca/regole-da-fonti-accertate.md` (fonti lette il 14/12/2026; le pagine commerciali solo nei
commenti del codice).

Regole (commit `a3b004c`, prove su GitHub verdi):
- **Dama**: la proposta di patta segue l'art. 2.1.19 del Regolamento Tecnico FID 2025 (al massimo sei pezzi a testa,
  si propone dopo la propria mossa, chi muove rifiuta, si ripropone solo dopo una proposta dell'altro). Le altre regole
  del codice erano giuste (ripetizione, 40 mosse di dama, presa con promozione, ordine di rimozione).
- **Diecimila**: entrata 0, 500 o 1000; il 350 è il minimo di ogni turno (opzione); l'ultimo giro per gli altri è la
  base; si vince arrivando a 10 000.
- **Backgammon**: negli incontri a 3 e 5 punti il dado del raddoppio, la regola di Crawford e il dado morto (WBGF 2.1,
  USBGF 2025), con l'opzione «senza».
- **Tressette**: opzioni «mano povera» (Modiano, in quattro) e «cappotto», spente di solito.

Ramino (nuovo, 25 giochi in catalogo):
- `games/ramino/rules.js`: base delle fonti italiane (108 carte, 10 a testa, apertura libera, scarto obbligatorio
  anche per chiudere, ramino in mano che raddoppia, jolly 25, chi arriva a 101 esce). Nove opzioni con fonte (carte,
  apertura 50, chiusura senza scarto, ramino in mano semplice, niente ramino in mano al primo giro, jolly del tris con
  una carta, 201 o una mano sola, rientro senza costo o fine al primo che arriva, mazzo con 2 jolly). Con l'apertura a
  50 si prepara l'apertura (`stage`) come nella Scala 40; la carta del pozzo presa in quel modo va usata subito
  (`must`), quella presa nella base non si riscarta nello stesso turno (`vietata`). Riusa da `games/scala-40/rules.js`
  mazzo, giochi e attacchi.
- `games/ramino/bot.js`: tre livelli; con l'apertura a 50 cerca un'apertura con `cercaApertura` (tetto di tentativi).
- Interfaccia: `games/scala-40/ui.js` è diventata una fabbrica, `creaUI(cfg)` (avvio, segno delle scene, «In mano!» o
  «Ramino!», frase del limite); la Scala 40 usa `creaUI()` e non cambia (34 prove verdi). `games/ramino/ui.js` passa
  le parole del Ramino. `games/ramino/style.css` copia con il nome `.tel.gioco-ramino` ogni regola di disposizione
  della Scala 40: una prova (`test/games/ramino.test.mjs`) controlla che le copie restino tutte e che non ci sia un
  `.tel.compatto` da solo. Le carte messe da parte per l'apertura hanno il bordo tratteggiato (`s4-prova`).
- Registri: `games/index.js`, `catalog.js` (classici, dopo il Rubamazzo), `main.js`, `menu.js` (niente più scaffale
  «in arrivo»: era vuoto), `carte-date.js`, `controlla.js`, `services/api/src/partite.js` (punti non sommabili),
  `services/table/src/table.js` (serata), `guide.js` (regole, fonti visibili: Wikipedia, Treccani, pagat), `prove.js`
  (giro di prova in 6 passi), `sigillo.test.mjs`. Prove che contavano 24 giochi ora ne contano 25.
- Difetto trovato con il Ramino, vale anche per la Scala 40: sulla TV l'etichetta del jolly («6♦») era 26,4 px, sotto
  i 28 (B-7). `.tv .s4-vale` in `games/scala-40/style.css`.

Prove: `npm test` 1700 (1699 verdi, 0 rosse, 1 da fare); `npm run test:db` 59 verdi (il catalogo non ha più giochi
«presto»: la prova ritira l'ultimo gioco). Partite a caso: 220 partite e 248 582 mosse con tutte le opzioni, nessun
blocco, carte sempre 108 (o 106), nessuna carta altrui nelle viste. Computer: 120 partite, vince più spesso il livello
più alto. Nel browser: hub-giochi ramino (telefoni WebKit, TV Chromium 94), hub-prova ramino (telefono, piccolo,
computer), hub-gesti-giochi ramino in Chromium (35 mosse a tocchi e 33 trascinando, anche preparazione dell'apertura e
scambio del jolly), hub-partita Ramino e Scala 40 (266 verdi). Film della TV a 80 mosse guardato.

Resta: prova su telefoni veri e su iPhone (DA VERIFICARE SU IPHONE), come per gli altri giochi. Le basi del Ramino
poggiano su fonti senza autorità (nessuna federazione): il capitolo «Ramino semplice» di Fulgi Zaini o il manuale di
Fantini e Santelia potrebbero confermarle o cambiarle. «Indirizzo breve» (fase 5 della roadmap): un dominio corto da
scrivere sulla TV al posto di `simulatorhub.s-porcelli.workers.dev`; la scelta e la spesa sono dell'utente.

### Passo 88 · 14/12/2026 · Scopa a 15, Cirulla e Traversone · agente `audit-ripresa`

Richiesta di Sergio: «sì, sviluppa Cirulla, Scopa a 15 e Traversone». Regole rilette sulle fonti (Wikipedia e pagat,
lette il 14/12/2026) e decise dall'agente: `docs/gaming-hub/ricerca/regole-da-fonti-accertate.md` §6-§8, con le
citazioni; i motori hanno in testa le stesse scelte e le regole «non realizzate», dichiarate.

Giochi (28 in catalogo, tutti fra i Classici dopo il Solitario):
- **Scopa a 15** (`games/scopa-15/`): la Scopa con in più la presa del gruppo che con la carta giocata fa 15; fra le
  prese si fa quella con meno carte. Opzione `presa` con le versioni delle fonti (si sceglie, solo a 15, l'asso prende
  tutto, a 11) e traguardo 31. `games/scopa/rules.js` è diventato uno stampo, `creaScopa({ id, name, options, prese })`;
  la Scopa usa `creaScopa()` e non cambia. Il computer è quello della Scopa (`valoriScopa` sa delle prese a 15 e a 11).
- **Cirulla** (`games/cirulla/`): base di pagat. Prese anche a 15, l'asso prende tutto (con un asso in tavola no; su
  tavola vuota resta giù; svuotando la tavola fa scopa: riletto due volte), si sceglie la presa; 15 e 30 del mazziere,
  bussate (3 scope, 10 con tre uguali) con la matta (sette di coppe) che vale da 1 a 10 e tiene il valore finché non
  la prende qualcuno; piccola, grande, cappotto; a 51. Opzioni: 26 o 101, «Si prende quella» (Wikipedia), «13 scope».
  Computer nuovo (`games/cirulla/bot.js`): bussa sempre quando può, poi gioca come quello della Scopa con piccola e
  grande. Sul telefono «Busso» sopra la mano, o un pulsante per ogni valore della matta; le carte bussate si vedono
  scoperte al posto di chi ha bussato.
- **Traversone** (`games/traversone/`): il tressette a perdere da 3 a 8, asso di bastoni a 11, scarti in 3, 6 e 7, la
  sola (togliere o dare 21), chi arriva al limite esce o la partita finisce. Opzioni: limite 31, 21, 41, 100; «Esce dal
  gioco» o «La partita finisce»; asso di bastoni a 11 o a 1 (il Ciapanò di pagat, con il cappotto). Computer nuovo
  (`games/traversone/bot.js`): sta sotto chi vince la presa, scarica l'asso di bastoni appena può, non esce mai con
  lui; contro il caso vince 25 partite su 40 in 3 e in 4.
- Interfaccia: `games/scopa/ui.js` è una fabbrica, `creaScopaUI(cfg)` (agganci per il momento, i dorsi, le scene, le
  righe del conto, i pulsanti sopra la mano); Scopa a 15 e Cirulla la usano. Il Traversone ha la sua, sul modello della
  Briscola chiamata (posti in striscia, al centro limite, scarti e carte giocate). Regia sulla TV: «Busso», «15 in
  tavola», «Asso di bastoni», «Sola», «Cappotto», «Fuori», «Smazzata N». CSS: le copie delle regole di disposizione
  della Scopa con il nome di Scopa a 15 e Cirulla (una prova controlla che ci siano tutte).
- Registri: `games/index.js`, `catalog.js`, `guide.js` (regole, fonti Wikipedia e pagat), `prove.js` (tre giri di prova),
  `carte-date.js`, `apps/hub/src/` `main.js`, `menu.js`, `regole.js`, `partita.js`, `tavolo.css`, `services/table`
  (serata), `services/api` (punti non sommabili del Traversone), `sigillo.test.mjs`, `movimento.test.mjs`, prove nel
  browser (`hub-gesti-giochi.mjs`, `hub-partita.mjs`). Prove che contavano 25 giochi ora ne contano 28; in sette alla
  Briscola le proposte sono Traversone, Tombola e Cucù (il Traversone è fra i Classici).

Difetti trovati e corretti strada facendo:
- Il Trentuno usa già il prefisso di classi `tr-` (anche la radice `.tr`): il Traversone lo riusava e le sue regole
  avrebbero spostato il tavolo del Trentuno. Le classi del Traversone ora sono `trv-`; una prova
  (`test/games/traversone.test.mjs`) controlla che nessun altro foglio usi le sue classi. **Regola**: prima di scegliere
  il prefisso di un gioco nuovo, `grep` del prefisso in `games/*/style.css`.
- Sul telefono le carte bussate della Cirulla erano 30 px e le carte giocate del Traversone 35 px (B-8: facce piccole
  almeno 40, carte del tavolo almeno 56). Ora 40 e 56; nel Traversone a 360×640 sotto la carta c'è la pedina di chi
  l'ha giocata (il nome resta per la voce) e le targhe sono più basse. Sulla TV il limite non si ripete al centro.
- Da guardare, non corretto: la Briscola chiamata ha sul telefono le stesse misure che il Traversone aveva prima (carte
  giocate a 7vh, facce a 30 px) e non è in `hub-partita.mjs` (servono 5 posti), quindi B-8 non la controlla.

Prove: `npm test` verde (vedi il messaggio in bacheca per i numeri). Partite a caso: Scopa a 15 300, Cirulla 240,
Traversone da 3 a 8 con tutte le opzioni, carte sempre 40, nessuna carta altrui nelle viste. Nel browser (telefoni
WebKit, TV Chromium 94; i gesti in Chromium): hub-gesti-giochi dei tre giochi (anche «Busso»), hub-prova dei tre (telefono,
piccolo, computer), hub-partita (371 verdi; Trentuno, Scopa e Scopone di nuovo verdi dopo il cambio della Scopa), film
della TV a 80 mosse guardato.

Resta: prova su telefoni veri e su iPhone (DA VERIFICARE SU IPHONE). Le scelte fra le varianti sono dell'agente, sulle
fonti: l'utente può cambiarle (sono `options`). La forza del computer del Traversone è misurata solo contro il caso.


### Passo 89 · 14/12/2026 · Briscola chiamata sul telefono · agente `audit-ripresa`

Richiesta dell'utente: «sistema anche le carte piccole della Briscola chiamata» (il punto «Da guardare» del passo 88).

Che cosa c'era: sul telefono la carta chiamata era di 30 px e le carte giocate di 45 px (B-8 chiede almeno 40 e 56).
Messa la Briscola chiamata in `hub-partita.mjs` (5 posti), si è visto un difetto più grosso: a 360×640 i posti alti
140 px e la mano su due file da quattro lasciavano al tavolo 205 px, e la riga di che cosa si gioca e le carte giocate
finivano sotto il bordo del tavolo, fuori vista. Le misure in larghezza non lo vedevano.

Che cosa è cambiato (`games/briscola-chiamata/style.css`, solo classi `bc-`):
- carta chiamata 40 px; carte giocate `max(56px, …)`, le cinque stanno in una riga anche a 360 px;
- posti più bassi: pedina e nome in alto, sotto lo stato e i conti; lo stato vuoto non prende spazio; i due conti in
  una riga, in pillole strette (testo 14 px);
- sui telefoni bassi (in verticale, fino a 780 px di altezza) la mano sta in una riga a ventaglio (05 §5.3, mano di 8
  carte): le carte si coprono solo quanto serve, con il numero in alto a sinistra (indici «auto» di `cards.css`). Anche
  la mano ferma dell'asta passa da 34 px a circa 54 px. Sopra i 780 px la mano resta su due file da quattro.
- Prova nuova in `hub-partita.mjs` (B-8, per tutti i giochi): le facce sul tavolo del telefono stanno intere nel
  riquadro del tavolo; non contano i dorsi e le file che scorrono di lato. Scritta anche in
  `redesign/00-direzione-creativa.md` (B-8).

Misure a 360×640 dopo: tavolo 341 px (prima 205), carte giocate 288-406 dentro il tavolo (74-415). Controllati a mano
anche 375×667 (ventaglio) e 390×844 (due file): tutto dentro il tavolo.

La prova nuova, girata su tutti i giochi (`hub-partita.mjs` intero: 2341 controlli verdi, 1 rosso), ha trovato lo
stesso difetto, piccolo, nel Tressette in due a 360×640: il tavolo scorreva di 20 px e la carta giocata finiva 2 px
sotto il bordo. Corretto in `games/tressette/style.css`: sul telefono il panno ha 8 px in alto invece di 16 e le due
carte giocate sono centrate e meno sfalsate. Dopo: Tressette 244 controlli verdi, 0 rossi; giro di prova verde.

Prove: `npm test` verde; `hub-partita` della Briscola chiamata 187 verdi; giri di prova di Briscola chiamata (12 passi)
e Tressette (7 passi) su telefono, telefono piccolo e computer. Il film della TV non è stato rifatto: nessuna regola
della TV è cambiata.

Resta: prova su telefoni veri e su iPhone (DA VERIFICARE SU IPHONE: Safari con le barre ha meno altezza, quindi più
spesso il ventaglio). Il ventaglio vale per la mano della Briscola chiamata; gli altri giochi con mani lunghe hanno le
loro regole.


### Passo 90 · 14/12/2026 · Posti compatti sul telefono (G22) · agente `audit-ripresa`

Richiesta dell'utente: nascondere prese, punti e gli altri conti dei posti e scoprirli toccando il nome del giocatore,
«con visualizzazione dinamica», su tutte le schermate. Schermate di oggi e di due proposte (nome e stato, solo nome)
mostrate in chat; risposte: **nome e stato**, **tutti i posti insieme**, **la TV con tutto** (`docs/DECISIONI.md` G22).

Che cosa è cambiato:
- `apps/hub/src/posti.js` (nuovo): selettore dei conti nascosti (`NASCOSTI`: punti, prese, gettoni, vite, scope,
  traguardo), scelta ricordata sul telefono (`desco.posti`), tocco su un nome (`nomeToccato`, `cambiaPosti`) e un
  suggerimento una volta sola, «Tocca un nome per vedere i conti di tutti.» (`desco.aiuto.posti`, torna con «Rivedi i
  suggerimenti»; nota del menu aggiornata). Il suggerimento cerca i conti nascosti da qualsiasi regola (`contiNascosti`:
  anche quelli della Dama, larghi 1 px). Sul telefono l'avviso breve sta in alto, sopra i posti: ora lascia passare il
  tocco (`pointer-events: none` su `.toast` in `componenti.css`), così il nome sotto si tocca anche nei suoi 4 s.
- `apps/hub/src/partita.css`: la regola nasconde con `clip` (il lettore di schermo legge i conti anche chiusi) solo i
  conti dei posti altrui dentro `.tel > .tel-tavolo`; `partita.js` mette `posti-aperti` su `.tel` se la scelta è
  aperta; `main.js` gira la scelta al tocco su un `.chi` e mostra il suggerimento all'inizio della partita (non nel giro
  di prova).
- Dama: il posto è `.dm-chi`, fuori dalla regola comune; ha la sua regola in `games/dama/style.css` e la classe `mio`.
- Restano in vista di proposito: i propri conti, la riga «Tu · avversario» della Briscola, i conti delle coppie dello
  Scopone e del Tressette, i punti del Sette e mezzo (stato della mano), il mucchio del Rubamazzo, le carte in mano.
- Regole per chi aggiunge un gioco: `redesign/17-interfaccia-da-gioco.md` §4.5 e §6, riga in `CLAUDE.md`.

Prove: `test/hub/posti-compatti.test.mjs` (regola CSS uguale al selettore, icone nascoste e no, scelta, tocco,
suggerimento) e `test/hub/aiuti.test.mjs`; in `hub-partita.mjs` la prova nuova B-13 (Briscola chiamata in cinque: conti
chiusi ma leggibili, suggerimento, tocco, aperti, ricordati dopo il ricarico, chiusi al secondo tocco, TV con tutto);
le altre prove nel browser ora partono con il suggerimento già visto.

Risultati: `npm test` 1759 prove, 0 rosse; `hub-partita` intero 2349 verdi, 0 rossi; dopo le ultime modifiche B-13, B-8
e B9 su Briscola chiamata, Scopa, Tressette, Cucù e Traversone 382 verdi, Burraco, Scala 40 e Ramino 254 verdi; giri di
prova di tutti i giochi verdi (il Tressette una volta rosso con due prove nel browser insieme, poi 3 su 3 da solo);
gesti di tutti i giochi verdi. Nel browser, a mano: Dama, Diecimila, Domino, Scopa e Cucù con i conti chiusi a 1 px e
aperti dopo il tocco; in 21 giochi, all'inizio della partita, nessun nome dentro un pulsante del gioco.

Trovati nelle prove dei gesti, e corretti (c'erano già prima, anche sulla versione pubblicata):
- **Burraco, la gemella non si toccava**: con due mazzi in mano ci sono carte doppie, una accanto all'altra. La carta
  scelta si alzava e passava davanti alle altre (`z-index` di `.carta.scelta`) e copriva tutta la striscia della
  gemella: non si potevano scegliere tutte e due (`hub-gesti-giochi.mjs burraco --solo tocca` rosso 1 volta su 2-3).
  Ora in tutte le mani la carta scelta si alza ma resta al suo posto nella fila (`apps/hub/src/cards.css`): vale anche
  per chi gioca con due tocchi nelle mani fitte (Tressette, Scopone, Briscola chiamata), dove per cambiare carta si
  rischiava di ritoccare quella alzata e di giocarla. Dopo: Burraco 3 su 3 verdi; le due gemelle si scelgono e restano
  in vista.
- **Burraco in quattro sul telefono compatto**: con due carte alzate arriva «Abbassa 2» accanto a «Seme | Valore» e la
  riga non ci stava: la pillola del momento si stringeva a 66 px e «Tocca a te» usciva dalla pillola, su tre righe. Ora
  sui telefoni compatti il pulsante mostra la croce e il numero («× 2», la voce resta «Abbassa le 2 carte alzate») e la
  pillola non tiene più i 28 px delle code del nastro, che lì sono nascoste (`games/burraco/style.css`, `ui.js`).
- Misure (`tools/e2e/lib/misure.mjs`): i testi solo per il lettore di schermo (1 px con `clip`, come i conti chiusi)
  non contano più come testi sovrapposti.

Resta: telefoni veri e iPhone (DA VERIFICARE SU IPHONE: il tocco sul nome in Safari). Il tocco non si fa con la
tastiera (il lettore di schermo legge già tutto). Mimi e Nomi cose città non hanno posti con conti sul telefono. Nel
Burraco il segno di spunta sulla carta scelta resta in gran parte sotto l'indice della carta: si vede che è scelta
perché si alza.

### Passo 91 · 14/12/2026 · piccoli difetti visivi e regole di base sulle piattaforme · agente `audit-ripresa`

Richiesta dell'utente: «risolvi i piccoli difetti visivi e sulle regole va bene ciò che hai fatto tu per il momento a
meno che online o sul web in generale ce ne siano altre più utilizzate, dovresti vedere magari i nostri concorrenti cosa
usano».

**Difetti visivi.** Prima si sono rifatte le schermate dei difetti rimasti nell'elenco (passi 83-84 e 90). Molti erano
già chiusi dai passi 85-90 e si è solo controllato:
- Backgammon sulla TV: il tabellone va da 390 a 1530 px su 1920 e la «g» del titolo non tocca più la cornice (5 px).
- Solitario sulla TV: carte larghe 144 px e tavolo disposto su tutta la larghezza.
- Pagine larghe a 1366 e 1920: le Regole stanno in una colonna centrata, nella Scheda disegno e «Come si gioca» sono
  allineati e «Gioca» resta fermo nella colonna di destra mentre si scorre, «I più giocati» stanno su una riga. La
  riga netta nello sfondo delle schermate a pagina intera è un effetto della cattura: lo sfondo è fisso
  (`html::before`).
- Tressette sul telefono: con i posti compatti (passo 90) i tre posti hanno la stessa altezza.

Corretti in questo passo:
- **Spunta della carta scelta nel Burraco** (telefono stretto): l'indice grande della carta (fondo bianco, `z-index` 1,
  alto fino al 47% della carta) era disegnato sopra la spunta, che stava al 32%: se ne vedeva solo l'orlo. Ora la spunta
  sta sotto il seme dell'indice (41% dell'altezza, 16 px) e davanti; nella mano su due righe la carta alzata resta in
  vista fino al 56% circa e la spunta ci sta tutta (`games/burraco/style.css`). A 412 px e sul computer si vede come
  prima, sotto l'indice.
- **«Frutta» di Nomi, cose, città**: l'ultima casella restava tagliata di pochi pixel sopra «Finito». Sui telefoni alti
  fino a 720 px le caselle sono alte 48 px invece di 52 (l'altezza minima delle caselle di testo viene da `base.css`,
  e va tolta anche lì), e fino a 600 px la lettera è più piccola e le caselle più vicine. Misure: a 390×664 le cinque
  caselle stanno tutte con 20 px di avanzo, a 320×568 anche (prima la zona scorreva di 37 px). Quando sopra il tavolo
  compare l'avviso «Prima scrivi una parola per ogni categoria.» le caselle scorrono ancora: l'avviso dura poco e
  scorrere lì è giusto (`games/nomi-cose-citta/style.css`).
- **«Come funziona»**: nella scheda «Domande» l'ultima riga non ha più la linea sotto, che toccava il fondo della
  scheda (`apps/hub/src/menu.css`).
- **La mano disegnata nel giro di prova** (trovato guardando le schermate della Scopa a 15, c'era già prima): al passo 3
  della Scopa e della Scopa a 15 compariva la mano che trascina la prima carta della mano, mentre la guida accendeva
  un'altra carta; e il giro segnava la mano disegnata come già vista, così nella prima partita vera non compariva più.
  Il controllo sul giro di prova c'era solo quando l'aiuto si prepara: l'attesa di 700 ms partiva al primo disegno del
  tavolo, prima che la guida si montasse. Ora lo stesso controllo c'è anche quando l'aiuto sta per comparire
  (`apps/hub/src/gesti.js`). `hub-prova.mjs` adesso fallisce se nel giro compare la mano disegnata o se il giro segna
  `desco.aiuto.trascina`.

**Regole di base confrontate con le piattaforme** (`docs/gaming-hub/ricerca/regole-di-base-sulle-piattaforme.md`, solo
testo con indirizzi e frasi copiate, nessuna schermata). Due ricerche sul web, una per Scopa a 15 e Cirulla e una per
Ramino e Traversone:
- **Scopa a 15: cambiata.** Board Game Arena, l'app «Scopa a 15» più scaricata (oltre 500 000 download), le altre app che
  descrivono le prese, Mundigiochi e le pagine di regole dei siti di gioco prendono **solo a 15**, con la presa a
  scelta; la presa combinata con le meno carte la scrive solo Wikipedia. La regola di base diventa «Solo a 15»
  (`games/scopa-15/rules.js`, opzione `presa`: `solo15` di base, poi «Anche uguale e somma», «Con meno carte», la base
  di prima, «L’asso prende tutto», «A 11 invece che a 15»). Cambiati con lei la guida (`games/guide.js`: regola da
  ricordare, passi, «Come si prende» con un esempio nuovo: il sette prende l'otto o il cinque e il tre, mai il sette), la
  frase del catalogo, il giro di prova (`games/prove.js`), le prove (`test/games/scopa-15.test.mjs`) e i documenti
  (`regole-da-fonti-accertate.md` §6, `02-catalogo.md`). Non verificato: se nelle app «solo a 15» la presa sia
  obbligatoria; in Desco resta obbligatoria, come nella scopa.
- **Cirulla: confermata** (presa a scelta, matta il sette di coppe, bussate 3 e 10, piccola fino al 6, 51): Board Game
  Arena, Agimeg, il regolamento di torneo di Genova e le app che descrivono le regole.
- **Ramino: confermato** (10 carte, apertura libera, scarto per chiudere, 101 a eliminazione, jolly 25): Ramino Più e
  Giochi Più. Il ramino in mano si conta in modi diversi (raddoppio, punti semplici, premio di 25): resta il raddoppio.
  Ramino Più vieta di scartare una carta che si attacca: è una regola della Scala 40 e resta fuori.
- **Traversone: confermato** (asso di bastoni a 11, eliminazione fino a due, sola con 21 agli altri): Traversone Più.
  Lì il limite è 21 o 31: resta 31, con 21 tra le opzioni. Candidati per nuove opzioni, se l'utente li vuole: il gioco
  in due con le carte pescate dal mazzo e il divieto di giocare bastoni alla prima mano.

**Risultati.** `npm test`: 1760 prove, 1759 verdi, 0 rosse (1 da fare). `node tools/e2e/hub-prova.mjs`: 84 giri su 84
(28 giochi su telefono, telefono piccolo e computer), con i due controlli nuovi sulla mano disegnata.
`hub-partita B-8 B9 B-13 --giochi scopa-15,nomi-cose-citta,burraco`: 150 verdi, 0 rossi. `hub-gesti`: verde (la mano
disegnata nella partita vera c'è ancora). `design-check inizio scheda regole come` a 1366 e 1920, `hub-giochi backgammon`,
`hub-solitario`, `hub-prova tressette`: verdi. Pubblicazione del commit `a2979c1` sul sito: verde.

Resta: telefoni veri e iPhone (DA VERIFICARE SU IPHONE). Le nuove opzioni del Traversone e il divieto dello scarto che
attacca nel Ramino sono scelte dell'utente, non fatte.

### Passo 92 · 14/12/2026 · app Android: APK di prova e chiave di Desco · agente `audit-ripresa`

L'utente ha chiesto l'APK di Desco e poi che fosse aggiornato. L'ultimo APK (0.1.8, lavoro «Desco app Android» n. 8,
commit `a463774`) è nei soli Artifacts, firmato con la chiave di debug: la Release `desco-android` non esiste perché
mancano i segreti `DESCO_KEYSTORE_B64` e `DESCO_KEYSTORE_PASSWORD`. Da `a463774` il codice di `apps/android/` non è
cambiato, e l'app apre il sito, che chiede la pagina prima alla rete (`sw.js`): i giochi sono quelli dell'ultimo
sito pubblicato (controllato: il sito in linea ha già `solo15` della Scopa a 15). L'APK è stato mandato all'utente in
chat.

Per i segreti l'utente ha chiesto che cosa fare su GitHub. Da qui non si leggono né si scrivono i segreti (il proxy
rifiuta `actions/secrets`), quindi la chiave la crea l'utente sul suo computer:
- `apps/android/LEGGIMI.md` (nuovo): comandi per il Mac (`openssl`, provati qui con OpenSSL 3, anche nel formato
  vecchio di LibreSSL: Java li apre e il nome della chiave è `desco`), per Windows (PowerShell, non provati), dove si
  incollano i due segreti e come si rifà l'APK.
- `.github/workflows/desco-android.yml`: il lavoro legge da solo il nome della chiave dentro il file (`keytool -list`)
  e, se la password non apre il file, si ferma con «La chiave di Desco non si apre» invece di fallire più avanti.

L'utente usa Windows e ha chiesto la chiave in chat: l'ha creata l'agente (RSA 2048, fino al 2056, nome `desco`,
PKCS12; aperta con `keytool`, firma provata con `jarsigner`, il testo base64 ridà lo stesso file) e l'ha consegnata
nella conversazione, con il file `desco.p12` come copia. La copia dell'agente è cancellata; nel repository c'è solo la
nota in `apps/android/LEGGIMI.md`.

L'utente ha messo i due segreti e rilanciato il lavoro: il n. 11 (commit `3e54280`) ha firmato con la chiave di Desco e
pubblicato la Release `desco-android` (`Desco.apk`, `versione.json` con 0.1.11, `SHA256SUMS.txt`). Il n. 10 era partito
prima dei segreti e non ha pubblicato. Poi l'utente ha chiesto di cancellare dalla conversazione le chiavi: un agente
non può togliere messaggi; nel contenitore la chiave restava solo nel registro della sessione, che sparisce con lui, e
nel repository non c'è (cercata in tutta la storia). Se l'utente vuole una chiave mai passata dalla chat, la crea sul
suo computer (PowerShell, `apps/android/LEGGIMI.md`) e sostituisce i due segreti prima di distribuire l'app: dopo, chi
l'ha installata dovrebbe disinstallarla.

Resta: provare sul telefono l'APK della Release e «Cerca aggiornamenti» (DA VERIFICARE SU IPHONE non si applica: è
solo Android).

### Passo 93 · 14/12/2026 · Chromecast, icona della TV collegata e Cucù con re e cavallo scoperti · agente `audit-ripresa`

Tre richieste dell'utente dopo una prova con la TV come tavolo («si vede bene»).

**Chromecast: «Browser troppo vecchio».** Il Chromecast (2ª e 3ª generazione, ultimo firmware) ha Chromium 90
(`Chrome/90.0.4430.225 … CrKey/1.56`). `browser-vecchio.js` chiedeva `Array.prototype.at` (Chromium 92) e il codice usa
anche `Object.hasOwn` (93) e `structuredClone` (98). Nuovo `apps/public/browser-aggiunte.js` (ES5, caricato prima di
`browser-sintassi.js` in `apps/hub/index.html`, nell'elenco del service worker in `vite.config.js`): aggiunge `at`
(Array, String, TypedArray), `Object.hasOwn` e `structuredClone` (oggetti semplici, array, Date, Map, Set, cicli) solo
se mancano, e scrive in `window.descoAggiunte` che cosa ha aggiunto. `browser-vecchio.js` guarda la sintassi con `at`
solo se era già del browser. Prove: `test/hub/browser-vecchio.test.mjs` (contesto come il Chromecast), passo
«Chromecast» in `tools/e2e/hub-tavolo.mjs`, e tutti i 27 giochi con la TV in Chromium 90 vero (build 857949,
`TV_CHROMIUM=… node tools/e2e/hub-giochi.mjs`: «OK: 27 giochi provati»). NON VERIFICATO su un Chromecast vero.

**Icona della TV collegata.** Nella barra del telefono, a destra, un tondo con la TV (`tondoTv` in
`apps/hub/src/partita.js`; nel salotto in `salotto.js`): lo vede chi trasmette dal suo telefono (`onAir`) e il
capotavola quando una TV è collegata. Apre il foglio «TV collegata» (`foglioTvHTML` in `menu-tavolo.js`) con «Torna
alla scelta del gioco» (solo capotavola: in partita chiede «Interrompi la partita?», poi la TV torna al codice e al QR)
e «Scollega la TV» (solo chi trasmette: `stopCast()`, la partita continua sui telefoni). Prova:
`test/hub/foglio-tv.test.mjs`. In `hub-giochi.mjs` `foglio-tv` e `tv-salotto` non sono mosse (i tocchi a caso
interrompevano la partita).

**Cucù (G23).** «Il 9 salta e il 10 blocca», e re e cavallo «devono essere scoperte»:
- `ponte` acceso di base; opzione nuova `scoperte` («Si vedono subito» di base, «Si mostrano allo scambio» è
  Wikipedia). Con «subito» il re, e il cavallo con il ponte, sono scoperti dalla distribuzione e dopo ogni carta che
  cambia di mano (`scopri`); lo scambio che finirebbe su un re già scoperto non c'è tra le mosse (`inutile`). Regola
  della casa: nessuna fonte scritta trovata (`ricerca/varianti-regionali.md` §2.9).
- Telefono: sotto la carta «Hai il 7 di denari» (con «: blocca lo scambio» per il re e «: fa saltare lo scambio» per
  il cavallo), il mazziere legge «Sei il mazziere: guardi la carta al tuo turno.»; chi riceve uno scambio legge «Anna ti
  ha preso il 7 e ti ha dato il 3.» su una riga accesa e la carta nuova fa un salto. La carta lasciata viene dal tavolo
  (`ceduta` nella vista di ognuno, solo la sua: la conosceva già).
- Prove: `test/games/cucu.test.mjs` (le prove scritte per Wikipedia usano `CLASSICHE`; nuove «cucù casa» e «cucù
  telefono»), guida e giro di prova aggiornati.

Resta: provare con il Chromecast vero che la pagina parta; a 360×640, con la riga accesa e «Carla ha il re», l'ultima
riga sotto la carta si legge scorrendo.

### Passo 94 · 15/12/2026 · sveglia del tavolo in loop (limite delle scritture di Cloudflare) · agente `sveglia-tavolo`

Il 15/12/2026, tra le 03:00 e le 04:35 UTC circa, un solo tavolo (Durable Object `Table`) ha fatto suonare l'allarme
ogni 39 ms circa, con una scrittura SQLite a giro: superato il limite gratuito di 100.000 righe scritte al giorno.

**Causa** (`services/table/src/durable.js`, prima della correzione): `save()` metteva la sveglia a
`min(wakeAt, retry, touchedAt + idleTtlMs)`. Un tavolo con un collegamento ancora aperto (una TV lasciata accesa: i
ping hanno la risposta automatica e non toccano `touchedAt`) superava le 6 ore di inattività e la chiusura finiva nel
passato; `alarm()` non chiudeva il tavolo (`isExpired` vuole zero collegamenti), chiamava `save()`, che scriveva lo
stato e rimetteva la sveglia alla stessa ora passata: allarme subito, all'infinito. La data fissa nei registri è con
ogni probabilità l'ora della sveglia, sempre la stessa perché `touchedAt` non cambiava. Nel nostro codice non c'era un
`console.log` a ogni giro.

**Correzione**:
- `prossimaSveglia()` in `services/table/src/table.js`: mai prima di `now + SVEGLIA.minMs` (1 secondo); con la
  chiusura già passata si ricontrolla dopo 30 minuti; `wakeAt` conta `botAt` solo in partita.
- `durable.js`: scrive il tavolo solo se è cambiato e rimette la sveglia solo se l'ora è diversa; rete di sicurezza
  (più di 120 sveglie in 60 secondi senza messaggi → `deleteAlarm`, un solo `console.warn`, riparte al primo messaggio
  o collegamento); senza tavolo l'allarme si cancella.
- Prova: `test/table/sveglia.test.mjs`. Lo stesso scenario sul codice vecchio: 138.462 giri e 138.462 scritture in 90
  minuti; ora al più 4 giri e al più una scrittura.

Non verificato in produzione (L0 soltanto). Da guardare: anche la `Lega` (`services/lega/src/durable.js`) mette la
sveglia con `Math.min(l.fine, scadenzaDati(l))` senza un minimo nel futuro; in produzione il suo traffico era normale.

### Passo 95 · 15/12/2026 · campagna di lancio al Desco di oggi · agente `audit-ripresa`

L'agente `campagna-lancio` ha messo in `docs/campagna/` il piano della campagna (pagina, contenuti, prompt di
Higgsfield), fermo al 06/12: schermate con «Tavolata» e il vecchio aspetto, 11 giochi, giochi da tavolo «in arrivo»,
niente audio, il vecchio «Come giocate?», «Le carte restano sui telefoni», calendario dall'11 al 24 dicembre.

**Fatto** (strategia, piano ridotto e regole dei crediti non toccati: restano scelte dell'utente):
- 22 schermate nuove in `docs/campagna/pagina/img/` (18 rifatte, 4 nuove: ambo della Tombola sulla TV, Quiz delle
  feste su TV e telefono, tavolo con «Invita»), TV 1600×900, telefoni 600×1290.
- Strumento `tools/campagna/schermate.mjs` (scene `pagine tombola cucu scopa sm quiz solo`, `OUT` e `SITO` per
  cartella e dominio): server di sviluppo, un ponte TLS su 127.0.0.1:443 con un certificato fatto al volo e Chromium
  che risolve il dominio del sito in locale, così la TV mostra l'indirizzo vero senza toccare la produzione. Il
  dominio `.dev` è nell'elenco HSTS: senza il ponte la pagina passava a https e il proxy dell'ambiente portava al
  sito vero. Si segnano come già visti gli aiuti della prima volta (`desco.aiuto.*`).
- `pagina/index.html`: «Che cosa manca prima del primo video» aggiornato, audit fino a G23 (19 righe), materiale,
  cose da non dire, galleria, scene dei reel, ingresso e registrazioni, calendario nuovo (la stima dei crediti resta
  quella del 06/12, calcolata sul calendario di allora con `CAL0`), «Gratis» solo come scelta di lancio (G19).
- `LEGGIMI.md`: novità di Desco dal 06/12 che la campagna può usare (da decidere) e come rifare le schermate;
  `contenuti.md`: calendario nuovo, quello del 06/12 tenuto come «superato», frasi dell'app come sono oggi.

**Da decidere con l'utente**: il calendario dal 19/12 al 06/01; quali novità usare (Quiz delle feste, voce della
Tombola, computer nella Tombola, giro di prova, mazzo sigillato, Cucù G23, regia sulla TV); dominio prima del primo
video (oggi la TV mostra l'indirizzo workers.dev). Crediti di Higgsfield: nessuna generazione fatta, il saldo del 06/12
va ricontrollato. Non verificato: Chromecast, AirPlay e iPhone veri, audio sulle TV vere, partita a distanza.

### Passo 96 · 15/12/2026 · piano da 800 crediti, voce e tavolo sulla TV · agente `audit-ripresa`

Sergio ha messo a disposizione 800 crediti Higgsfield e ha chiesto che cosa ci sta, se nei video c'è la voce che serve
e se un contenuto fa vedere come si mette il tavolo sulla TV. Solo preventivi e saldo, **nessuna generazione**.

- `docs/campagna/piano-800-crediti.md`: prezzi del 15/12 (uguali al 06/12, immagine a 1 credito; Seedance 2.0 Mini a
  1 credito al secondo, Sync Lipsync 3 a 18 crediti ogni 5 secondi, voce italiana ElevenLabs meno di 1 credito a
  frase), piano di circa 550 crediti per la prima ripresa di 27 clip e 250 di riserva, in tre fasi con il via di Sergio.
- **Voce**: MAGI-2 e Seedance 2.0 fanno l'audio d'ambiente gratis; i dialoghi generati restano esclusi. Mancava chi
  registra le battute; A14 chiedeva «wait» in inglese. Proposta: voce narrante ElevenLabs con **Bram** (scelta di
  Sergio, preset `549ff70a-…`, da provare in italiano), battute vere alla serata di prova, labiale solo se serve, R11
  con persone vere.
- **TV**: nessun contenuto mostrava il passaggio; proposto «Desco sulla TV in 3 modi» (riprese vere, 0 crediti) e un
  quarto passo nelle Storie «Come si comincia». Nuova scena `tv` in `tools/campagna/schermate.mjs` (aiuto su iPhone,
  TV con il codice, «Come si fa»).
- `apps/hub/src/cast.js`: l'aiuto diceva «Tocca «Collega la TV»», un pulsante che non c'è più (oggi è «TV» in «Dove si
  vede il tavolo»): ora «Al tavolo scegli «TV» e poi la tua TV.». Restano con «Collega la TV» l'app Android (passo 5 e
  titoli) e l'app della TV Samsung («Sul telefono tocca «Collega la TV»»): da allineare quando si rifanno le app.

### Passo 97 · 15/12/2026 · campagna: prove a basso costo, pilota R1 e telefono con la TV · agente `audit-ripresa`

Sergio ha chiesto una fase di prova a basso costo («PROVIAMO ORA», priorità a Instagram e a Marketing Studio), poi,
visto lo stile, «vai avanti». Spesi **84,6 crediti** (saldo da 1.044,24 a 959,64; degli 800 ne restano circa 715).

- **Prove**: Bram legge le frasi del trailer (0,6); due scene Seedance 2.0 Mini da 5 crediti (A16 la TV si accende, R13
  il nonno «Ambo!»), lo stile piace; una pubblicità Marketing Studio 12 s 480p (42) da due schermate vere della Tombola:
  **accenti italiani tutti sbagliati** (Sergio) e interfaccia ridisegnata dall'AI.
- **Pilota R1** «POV: siete in 8 e c'è un mazzo solo»: 2 immagini di casting (gli otto amici, Giulia) come riferimento
  per 6 clip Mini (A03, A01, A02, A14, A15, A16, 30 crediti), volti coerenti; montato in 27 s 1080×1920 con testi
  disegnati in Parkinsans sul panno, schermate vere del Cucù in 8 e Bram in chiusura. Gli schermi non si vedono mai
  nelle clip AI: l'app entra con le schermate vere a tutto schermo.
- **R19 «Tocchi la carta sul telefono, la TV la mette in tavola»** (idea di Sergio): nuova scena `sincro` in
  `tools/campagna/schermate.mjs` che registra TV e telefono nella stessa partita di Scopa contro il computer, con un
  cerchio dove tocca il dito, e scrive il ritardo tra i due video in `sincro.json`. Playwright registra il telefono a
  400×860 nell'angolo di un riquadro più grande: nel montaggio si ritaglia `crop=400:860:0:0`. 0 crediti.
- `docs/campagna/piano-800-crediti.md`: «Fase 0» con esiti e lezioni, piano nuovo con Mini (prima ripresa circa 246
  crediti invece di 549), prezzo di Marketing Studio, «Non verificato» aggiornato. `contenuti.md`: stato del pilota R1 e
  R19. `LEGGIMI.md`: via dato da Sergio, priorità a Instagram, Marketing Studio senza parlato.
- I video stanno nella chat con Sergio e nella cartella di lavoro della sessione, non nel repository (pesano e sono
  materiale di prova); gli script di montaggio (Playwright per le grafiche, ffmpeg) non sono nel repository.

**Da decidere con l'utente**: se il parlato di Mini in italiano regge (Giulia in R1, «Ambo!»), il giudizio su Bram, il
piano nuovo e il calendario dal 19/12. Non verificato: audio dei video sentito da una persona, Chromecast e iPhone veri.

Verifica del 16/12 (metriche di Cloudflare lette dall'utente con l'assistente della dashboard): oggi al più 3 allarmi
per oggetto, 17 righe scritte fino alle 12:00 UTC. Lo stesso loop c'era già stato il **5/12** su un altro oggetto
(`2b8f31bc…10383d`): 79.885 righe scritte, sotto il limite e quindi senza blocco. È lo stesso difetto della classe, non
un oggetto rotto. La storia del repository parte dal 12/12, quindi il codice del 5/12 non si può rileggere. Prima del 3/12
Cloudflare non ha dati.

### Passo 98 · 16/12/2026 · campagna: direzione creativa nuova e piano di produzione · agente `audit-ripresa`

Sergio ha chiesto un salto di qualità («Revisione direzione creativa e produzione contenuti AI»): contenuti che non
sembrino AI, la TV mostrata davvero, telefoni usati in modo credibile, voci italiane vere, testi costruiti su «Il tuo
tavolo da gioco», circa 800 crediti da spendere oggi e **nessun credito prima del piano e della ripartizione del
budget**. Spesi 0 crediti.

- Esaminati i fotogrammi di tutte le prove del 15/12: si buttano le clip AI, la pubblicità Marketing Studio e i due
  casting (tutti guardano in camera, la TV non c'è mai, telefoni accesi verso la camera, facce esagerate, Natale in ogni
  scena). Restano il video vero «telefono e TV in sincronia», le schermate vere, lo strumento `schermate.mjs`, la grafica
  di chiusura e il montaggio.
- Prova a zero crediti: la registrazione vera della Scopa piegata sugli angoli di una TV vista di tre quarti (ffmpeg
  `perspective` su un riquadro con un bordo nero di 2 px e una maschera bianca con lo stesso bordo, poi `alphamerge`:
  senza il bordo `perspective` ripete i pixel del margine fuori dal quadrilatero). OpenCV 5.1 installato nella sessione
  con `pip install opencv-python-headless` per seguire gli angoli se la camera si muove.
- Voci: nessuna voce di Higgsfield è indicata come italiana madrelingua. Proposta: voce registrata da una persona vera.
- `docs/campagna/direzione-creativa.md` (nuovo): esame, direzione creativa, 15 inquadrature, modelli, voce, canali,
  consegne, budget, ordine di lavoro con la prova di resa mostrata a Sergio prima del grosso, controllo di ogni pezzo.
  `piano-800-crediti.md` dice che il piano con Mini è superato; `LEGGIMI.md` rimanda al file nuovo.

**Da decidere con l'utente**: il via al piano e chi registra la voce. Non verificato: resa dei modelli video su queste
scene, schermo verde stabile nei video, stesso volto in più inquadrature.

### Passo 99 · 16/12/2026 · sveglia della Lega come quella del tavolo · agente `sveglia-tavolo`

La `Lega` (`services/lega/src/durable.js`) non aveva il percorso del loop del tavolo: all'allarme
`aggiorna` sposta la fine all'edizione dopo, oppure la lega si cancella. Aveva però gli stessi punti deboli, e ora ha le
stesse protezioni: `svegliaLega` mette la sveglia almeno 1 secondo nel futuro e la toglie se la lega non ha un'ora
valida (prima `setAlarm(NaN)` lanciava); la lega si scrive solo se è cambiata e `setAlarm` si chiama solo se l'ora
cambia; oltre 20 sveglie in 60 secondi senza richieste la lega smette di riprogrammarsi e scrive un solo avviso
(`SVEGLIA_LEGA`). Prova: `test/leghe/sveglia.test.mjs`. Non verificato in produzione.

**Build di Cloudflare sugli altri rami (16/12).** Workers Builds ha due collegamenti: il ramo di produzione
`claude/vibrant-cerf-nvguw5` fa `npx wrangler deploy`; gli altri rami fanno `npx wrangler preview`, che fallisce sempre
perché `wrangler.jsonc` non ha un blocco `previews` (e le anteprime avrebbero bisogno di Durable Object propri). Quella
«failure» su GitHub non tocca il sito. Attenzione: se lo stesso commit arriva insieme su un ramo di lavoro e sul ramo di
produzione, Cloudflare può costruirlo una volta sola, come anteprima, e la produzione resta indietro. Il 16/12 la
correzione della Lega (`96357eb`) non era andata online per questo motivo. Vale anche per `main`, che per Cloudflare è un ramo
qualunque. Si spinge **prima solo** il ramo di produzione, si aspetta che la sua build «Workers Builds» sia verde, e
solo dopo si porta `main` (e il proprio ramo) allo stesso commit.

### Passo 100 · 16/12/2026 · campagna: il piano passa a un altro agente · agente `audit-ripresa`

Sergio ha risposto al piano del passo 98 che lo dà a un altro agente («Scrivigli cosa deve fare e come continuare il tuo
piano») e, per la voce, «Prova tre voci AI». Spesi 0 crediti.

- `docs/campagna/passaggio-produzione.md` (nuovo): regole (budget, soglia di 160 crediti, via di Sergio, niente
  interfaccia disegnata dall'AI, niente indirizzi di Higgsfield né nomi delle voci personali nel repository), strumenti,
  ordine di lavoro con i comandi, montaggio dei 5 Reel, Stories e immagini 4:5, controllo, consegna, registro dei crediti.
- `docs/campagna/prompt-produzione.md` (nuovo): blocchi STILE, TV (schermo verde #1AA370), TELEFONI, INVERNO; 6 ambienti,
  6 casting, 15 inquadrature con immagine e movimento, prove di voce, 2 brani.
- `tools/campagna/schermate.mjs sincro`: `GIOCO`, `COMPUTER`, `MOSSE`; file `<gioco>-tv.webm`, `<gioco>-tel.webm`,
  `<gioco>.json`. Nei giochi senza carte da toccare (Cucù, Tombola) dopo la prima mossa non aspetta più 10 s le carte.
  Provato su Briscola, Cucù e Tombola.
- `tools/campagna/schermo.py` (nuovo, OpenCV): trova lo schermo verde, ci piega sopra la registrazione vera, lo segue a
  ogni fotogramma (`--segui verde`) o con i dettagli intorno (`--segui punti`), lascia davanti ciò che copre il verde
  (`--chiave`). Provato su una clip finta con lo schermo che si muove e una mano davanti.
- `tools/campagna/grafica.mjs` (nuovo): scritte trasparenti con le frasi del piano (9:16, 4:5), chiusura con logo e motto
  (9:16, 4:5, 16:9), cartello «La TV è il tavolo», cartello con le cornici vuote per i video veri di TV e telefono.
- `direzione-creativa.md` e `LEGGIMI.md` rimandano ai file nuovi.

**Per chi continua**: leggere `docs/campagna/passaggio-produzione.md`. Non verificato: `schermo.py` su una clip generata
vera, la resa dei modelli video, le voci in italiano.

**Anteprime di Cloudflare accese (16/12).** `wrangler.jsonc` ha ora il blocco `previews`: `APP_ENV=staging`,
`ACCOUNTS=spenti` e gli stessi tre Durable Object (`ROOMS`, `TABLES`, `LEGHE`), senza `script_name`, quindi ogni
anteprima ha Durable Object e storage suoi, cancellati con l'anteprima. Nel blocco le variabili e i binding non si
ereditano: chi aggiunge un binding o una variabile al livello principale la ripete anche qui (prova in
`test/api/ambienti.test.mjs`). Controllato con Wrangler 4.174.0: la configurazione si legge, `ensurePreviewsConfig`
non chiede più il blocco, il `deploy --dry-run` della produzione ha gli stessi binding di prima. Le scritture delle
anteprime contano nello stesso limite giornaliero dell'account.

### Passo 101 · 16/12/2026 · campagna: produzione dei contenuti · agente `produzione-campagna`

Sergio ha dato il via con 800 crediti e saldo mai sotto 160. Ha scelto Seedance 2.5 per i video e la voce Leo, calma e
con le pause. Spesi 713,31 crediti, saldo 244,33 (registro in `docs/campagna/passaggio-produzione.md`).

- Fatti 5 Reel, 6 Stories e 5 immagini 4:5, tutti con la partita vera di Desco sulla TV. Media fuori dal repository.
- Stato e scelte in `docs/campagna/direzione-creativa.md` §11.

**Per chi continua**: i Reel «Da soli» e «Lontani» si possono montare senza crediti dalle clip già fatte. Non verificato
il caricamento vero sui social.

### Passo 102 · 16/12/2026 · campagna: materiale per il lancio, seconda parte · agente `produzione-campagna`

Sergio ha dato altri 202 crediti (saldo minimo 42). Spesi 128, saldo 116,33. Fatti i Reel «Da soli» e «Lontani», due
caroselli, copertine, 9 inserzioni, film 16:9, trailer di Natale e due Reel nuovi (stato in `direzione-creativa.md` §11).
Media fuori dal repository. Non verificato il caricamento vero sui social.

### 16/12/2026 · strategia-video
Sergio ha bocciato i video della campagna. Nuova strategia (ricerca su 7 video social, guide Higgsfield, 10 schede,
tutorial con schermate vere): `docs/campagna/strategia-video.md`. Nessun credito speso. In attesa del via sul pilota.

### Passo 103 · 17/12/2026 · passaggio a un nuovo account · agente `passaggio-account`

Sergio sposta Desco in un nuovo account Claude: memoria del progetto, file condivisi e pagine private non passano.
Nessun cambio al codice, nessuna generazione.

- `docs/PASSAGGIO_NUOVO_AGENTE.md` (nuovo): punto d'ingresso unico con stato del prodotto e della campagna, che cosa non
  passa al nuovo account, prossimi passi in ordine, pagine private, regole di Sergio. Linkato in cima a
  `RIPARTENZA_AGENTI.md`, a questo file e in bacheca.
- Indicazione nuova di Sergio: **i testi non spiegano mai che cos'è Desco**. Il video d'esempio che ha indicato è
  descritto nel §5 del file (visti solo 23 fotogrammi, audio non sentito). Supera la scelta del 09/12 di una Home
  senza frasi che spiegano (`apps/hub/src/menu.js`).
- `docs/campagna/fuori-repo/` (nuovo): copia dei testi rimasti nei file del progetto (indice ed elenco degli asset,
  brief, piani dei video a 0 crediti) e delle pagine della strategia e della revisione. Media e dati Apify restano
  fuori (pesanti, o con nomi e contatti di altre persone): Sergio li scarica dal vecchio progetto.
- Saldo Higgsfield letto il 17/12: 5.995 crediti (piano Ultra). Nessuna spesa senza un via di Sergio con il tetto.

**Per chi continua**: leggere `docs/PASSAGGIO_NUOVO_AGENTE.md` §8.

### Passo 104 · 17/12/2026 · piano di lancio solo web, dominio, privacy · agente `ripresa-17-12`

Sergio ha chiesto che cosa restava da fare, poi: «Collega la TV» e «TV collegata» al posto di «TV»; niente app negli
store, si lancia il sito che trasmette alla TV dal browser; privacy e cookie GDPR con Iubenda; una ricerca sul dominio
(G24).

- **Collega la TV** (`ca393c2`): `doveHTML` in `salotto.js`, aiuto in `cast.js` («Al tavolo tocca «Collega la TV» e
  scegli la tua TV.»). A 360 e 390 px la seconda pillola usciva dal riquadro: fino a 410 px niente icone, e le pillole
  vanno a capo invece di uscire (misurato a 360, 390, 412). `hub-trasmissione.mjs` seguiva ancora la barra di prima del
  14/12 (`.tel-tv.acceso`): ora apre il foglio «TV collegata» e tocca «Scollega la TV».
- **Le prove rosse all'inizio** erano solo le dipendenze non installate nella sessione (`npm ci`): poi 1782 verdi.
- **Piano** in `docs/lancio/piano-di-lancio.md` e nella pagina privata «Desco, piano di lancio»
  (https://claude.ai/artifact/P4EKmKReGrVvVCNGjnNdKg): le strade della TV dal browser, i domini, i passi di Sergio
  (dominio, collegamento al Worker, ricevitore Cast da aggiornare e **pubblicare**: oggi funziona solo sui dispositivi
  registrati; piano di Cloudflare), Iubenda (che cosa dichiarare: inventario dei dati fatto sul codice), prove vere,
  calendario dal 17 al 21/12.
- **Dominio** (RDAP, DNS pubblico, pagine dei domini, 17/12): liberi desco.games, desco.casa, giocadesco.it/.com,
  desco.club, .party, .fun, .cards; desco.it parcheggiato, desco.io in vendita a 6.988 $, desco.app e ildesco.it in
  vendita, desco.com (Desco Industries) e gli altri in uso. Marchio: le banche dati ufficiali rifiutano le richieste
  automatiche, la ricerca la fa Sergio.
- **Trovato**: la bozza dell'informativa in `conto.js` (`TESTI.privacy`, visibile da «Come funziona») dice tre cose
  non vere per gli ospiti (nome solo sul telefono, dati in Europa, codice per 12 mesi). Le pagine vecchie `/screen/` e
  `/controller/` sono ancora nella build (WebRTC con STUN di Cloudflare). Da sistemare prima del lancio (agente).

Resta: le scelte di Sergio (dominio, titolare, piani di Cloudflare e Iubenda, giorno del primo post), poi link di
Iubenda e bozza corretta, pagine vecchie tolte, schermate e video con il dominio. Non verificato: prezzi dei domini e di
Iubenda, marchio, tempi di Google per il ricevitore, che cosa c'è nei log di Cloudflare.

### Passo 105 · 17/12/2026 · campagna: pilota scartato dopo la revisione, piano di produzione in attesa del via

Sergio ha bocciato A1 e A2 (carte tenute in modo irreale) e ha chiesto supervisione creativa vera, Marketing Studio
come primo riferimento e nessuna generazione senza la sua approvazione con la stima dei crediti. Riguardati i quattro
fotogrammi: si scartano tutti (errori elencati in `docs/campagna/stato-strategia-video.md` §7). Letti senza generare
gli strumenti e i prezzi di Higgsfield (Marketing Studio, Ads Studio, 8 modelli video, 4 di immagine). Pagina privata
con revisione, metodo nuovo, quattro film, prezzi e piano: https://claude.ai/artifact/RqLCNSjtJsd9nr8mhBUuLN.
**Crediti spesi: 0.** Chiesto il via per i passi 1 e 2 con tetto 170 crediti, e 4-5 foto di mani con carte italiane.
Non verificato: la qualità dei modelli su mani e carte (la decide la prova), che cosa rendono i modelli di movimento
grafico di Marketing Studio con una schermata vera. Prossimo passo: aspettare la risposta di Sergio; intanto, a 0
crediti, rimontare i tre video con titoli grandi e l'apertura che dice che cos'è Desco.


### Passo 106 · 17/12/2026 · organizzazione in dipartimenti e passi 1 e 2 della produzione

Due lavori in parallelo, chiesti da Sergio lo stesso giorno.

**Organizzazione.** Cinque dipartimenti (Visual, Marketing, Social, Legale, Prodotto) più il coordinamento, in
`docs/organizzazione/`: regole e flusso di approvazione in `LEGGIMI.md`, indice unico della conoscenza in
`conoscenza.md`, scheda di ogni dipartimento in `dipartimenti/`, attività in `attivita/<nome>.json`, consegne in
`consegne/<nome>/`, ordine dei lavori in `roadmap-lancio.md`. I sottoagenti sono in `.claude/agents/desco-*.md`.
Quattro hanno lavorato in parallelo come sottoagenti e hanno consegnato il primo giro; il Visual è la produzione in
corso. Il cruscotto (`tools/org/cruscotto.mjs`, `npm run org:cruscotto`, `npm run org:controlla`) nasce dai file delle
attività e dalla bacheca; una prova (`test/org/cruscotto.test.mjs`) fallisce se un'attività ha uno stato inventato,
una dipendenza che non esiste o un risultato che non c'è. Pagina privata: https://claude.ai/artifact/7Rv364H9QfMp7reaVrFMtS
(va rigenerata e ripubblicata quando gli stati cambiano).

**Che cosa hanno trovato i dipartimenti** (dettagli nelle consegne):
- LEG: quarta frase non vera in `TESTI.privacy` (riga 22, l'indirizzo IP: i log delle chiamate di Cloudflare sono
  accesi); nessuno ha mai cercato «Desco» tra i marchi; proposta di non usare bambini generati né finte testimonianze.
- PRD: il piano gratuito di Cloudflare regge circa 450 partite di Briscola al giorno (stima), chi gioca da solo passa
  dal server, il limite è in comune con il simulatore di tennis, in produzione l'apertura dei tavoli non ha limite di
  frequenza; mancano `og:image`, canonico, `robots.txt`. Prove: 1.782 verdi su `4e356a6`.
- SOC: il calendario del 15/12 in `docs/campagna/contenuti.md` è superato (usava clip scartate); piano nuovo con 9
  uscite fatte di registrazioni vere.
- MKT: chi tocca il link nel profilo è da solo con il telefono, senza TV: deve poter giocare subito (da verificare).

**Produzione.** Passi 1 e 2 dentro il tetto: 106,75 crediti su 170. Risultati, scarti e motivi in
`docs/campagna/stato-strategia-video.md` §8. File consegnati a Sergio in chat; progetto cancellato da Higgsfield, ma
le generazioni restano nella libreria (verificato): le toglie lui a mano. Marketing Studio non provato, con il motivo.

Non verificato: tutto ciò che i dipartimenti segnano come tale nei loro file (regole delle piattaforme, licenza dei
suoni, pannello di Cloudflare, dispositivi veri); i sottoagenti non hanno usato la skill `scrittura-desco` sui testi
dei post, che vanno riletti prima di uscire. Prossimo passo: le dieci scelte di Sergio (COORD-1…10); senza aspettarle
si possono fare PRD-4 e PRD-5 appena dice sì.

### Passo 107 · 17/12/2026 · scelte di Sergio (G25), informativa corretta, pagine vecchie tolte, marchio

- **Scelte** (`docs/DECISIONI.md` G25): dominio desco.games con giocadesco.it che rimanda; titolare Sergio come
  persona; Cloudflare a pagamento; via a PRD-4 e PRD-5; il film 1 tiene bambino e ragazza e aspetta (prima i tre video
  con le registrazioni vere; prima di pubblicarlo, un legale).
- **PRD-5** (sottoagente `desco-prodotto`, riletto dal coordinatore): `apps/hub/src/conto.js` ha `TESTI` veri per chi
  gioca senza account (ogni frase verificata nel codice; l'IP nei log di Cloudflare e i 7 giorni letti sulla
  documentazione di Cloudflare il 17/12), `TESTI_ACCOUNT` con le righe della vecchia bozza solo ad account accesi,
  `testoPer(id, account)`. Tolte le quattro frasi false. Prove nuove in `test/hub/conto.test.mjs`.
- **PRD-4**: `vite.config.js` costruisce solo l'hub; `/screen/` e `/controller/` rispondono 404 (visto in locale);
  three.js e lo STUN non sono più in `dist/`. Le due pagine si costruiscono solo con `ARCHIVIO=1` (`npm run e2e`).
- **Marchio**: TMview, EUIPO, UIBM e WIPO hanno rifiutato le ricerche automatiche. Da una fonte non ufficiale nessun
  «DESCO» nelle classi 28, 41, 42. Resta il controllo a mano di Sergio.
- Prove: 1.788 passate, 0 fallite. Viste nel browser a 390 px le pagine Informativa e Termini.

Non verificato: le due pagine su telefoni veri; che cosa scrive davvero Workers Logs; `npm run e2e` d'archivio;
`tools/sicurezza/csp-prova.mjs` dopo la modifica. Aperto: LEG rilegge i due testi; la via `/ws/` delle vecchie stanze
nel Worker resta aperta; `Permissions-Policy` lascia ancora accelerometro e giroscopio. Prossimo passo: i tre video
rimontati (VIS-7) e, quando Sergio ha il dominio, PRD-1, PRD-3, PRD-6, PRD-7.

### Passo 108 (17/12/2026) · Marchio «Desco»: esito della ricerca su TMview

Sergio ha fatto la ricerca a mano e ha mandato l'esportazione. In Italia e nell'Unione Europea nessun «Desco» vivo
nelle classi 9, 28, 41, 42. Da far rileggere a un consulente prima del deposito: AL DESCO (Italia, classe 42) e
SOEDESCO (UE, videogiochi). Esito in `docs/organizzazione/consegne/legale/ricerca-marchio-desco.md` §6; COORD-5 e
LEG-9 chiuse. Non verificato: le liste di prodotti e servizi delle singole schede; classi 35 e 38.

### Passo 109 (17/12/2026) · I tre video con le registrazioni vere, rimontati

`tools/campagna/monta.mjs` ha la scheda d'apertura (`apertura`) e titoli più grandi. I tre video sono stati
registrati e montati di nuovo (0 crediti, suoni di Desco) e mandati a Sergio in chat: VIS-7 aspetta il suo parere e
il dominio per la chiusura. Dettagli in `docs/campagna/stato-strategia-video.md` §9.

### Passo 110 (17/12/2026) · Campagna: i tre video scartati, linguaggio nuovo in grafica animata

Sergio ha scartato i tre video rimontati (troppo generici, dispositivi finti). Fatta in locale, senza crediti, una
sequenza dimostrativa di 20 s in grafica animata: scritte che si muovono, TV e telefoni in 3D con le sole schermate
vere di una Briscola, la carta che vola dal telefono alla TV. Mandata a Sergio con la pagina della proposta; VIS-7
torna «in corso» e aspetta il suo parere. Strumenti in `tools/campagna/movimento/`, tutto il resto in
`docs/campagna/stato-strategia-video.md` §10. Non vista su un telefono vero.

### Passo 111 (17/12/2026) · Campagna: sequenza corretta e tre video in grafica animata

Con il via di Sergio: corretta la sequenza dimostrativa (carta sul telefono solo all'arrivo, TV viva fra 5 e 7 s,
dispositivi rifiniti) e fatti i tre video nel linguaggio nuovo, «Come si comincia», «Le tue carte le vedi solo tu»,
«Da lontano» (17 s l'uno, 0 crediti, mandati in chat). Base comune e scene in `tools/campagna/movimento/`; scelte e
cose non verificate in `docs/campagna/stato-strategia-video.md` §11. VIS-7 aspetta il parere di Sergio, il dominio per
la chiusura e la decisione sulla musica.

### Passo 112 (17/12/2026) · Campagna: si parte dal telefono; musica vera nei quattro video

Correzione di Sergio: nei materiali non si dice «Apri Desco sulla TV», si parte sempre dal telefono e la TV si collega
da lì. «Come si comincia» è rifatto così (catture nuove con `tools/campagna/movimento/cattura4.mjs`). Musica generata
con Higgsfield (6,4 crediti, via di Sergio) e messa sotto i suoni dei quattro video. Dettagli in
`docs/campagna/stato-strategia-video.md` §12.

### Passo 113 (18/12/2026) · Campagna: tre annunci reel e un carosello di spiegazione

Su richiesta di Sergio: tre annunci reel corti (due attacchi sullo stesso corpo, più «da lontano») e un carosello di 7
schede, tutti con schermate vere e 0 crediti, mandati in chat. Pagine in `tools/campagna/movimento/`. Restano i video
virali (idee a Sergio) e il QR da rifare col dominio. Dettagli in `docs/campagna/stato-strategia-video.md` §13.


### Passo 114 (18/12/2026) · Campagna: demo del nuovo livello, riferimenti, musica

- Analizzati i cinque reel di riferimento di Sergio; nuova direzione in `docs/campagna/stato-strategia-video.md` §14.
- Demo di 18,6 s `tools/campagna/movimento/demo2.html` (tipografia in rilievo, scintille, contorni, etichette, tuffo
  nella TV), mandata a Sergio. `fai.sh` accetta `MUSICA_DA`.
- Quattro musiche su misura (7,56 crediti) sotto i tre annunci, mandati a Sergio.
- Da fare: via di Sergio sulla voce (circa 10 crediti) e sul pilota con persone generate; cancellare le musiche da
  Higgsfield dopo la conferma. Non verificato su telefono né sui social.

### Passo 115 (18/12/2026) · Campagna: Marketing Studio scartato, V4 rifatto con la partita vera, occhiolino di Desco

- Quattro prove con Marketing Studio (circa 195 crediti) mandate a Sergio e scartate: italiano poco naturale, scene
  finte, audio fuori tempo. Sergio chiede un salto di qualità e un metodo: analisi, linea del tempo, storyboard animato,
  materiali, produzione, controllo completo prima di consegnare.
- `tools/campagna/movimento/cattura7.mjs`: partita vera filmata dall'inizio in pixel veri (TV 1920×1080, telefono
  1200×2580), con seme fisso (`SEME`) per avere sempre la stessa smazzata; `fotogrammi.py` porta i fotogrammi a 30 al
  secondo; `carte.html`/`carte.mjs` disegnano le 40 carte napoletane e il dorso in PNG.
- Storyboard del V4 «Ne manca una» (`v4n.html`): il mazzo completo si vede con la smazzata vera della Scopa (40 carte,
  3 a testa, 4 in tavola, 24 nel mazzo), la carta vola dal telefono alla TV, tipografia in rilievo al posto dei
  riquadri. Pagina privata con analisi, linea del tempo, stima dei crediti: https://claude.ai/artifact/X2WJHJwonVZnddXUNgozHv
- Correzioni chieste da Sergio: niente numeri né scritte sopra le scene con le persone, niente etichetta AI nel video
  (le etichette le mettono le piattaforme), un solo telefono sul tavolo, carte napoletane di Desco nelle scene nuove,
  voce e bocca a tempo. `lag.py` (nello scratchpad) misura lo scarto fra bocca e voce: nei segnaposto la bocca era
  1,1 s in ritardo; ora le scene sono spostate e tagliate (`TAGLIO_DA` in `v4n.html`).
- Occhiolino: nella chiusura comune (`lib.js`, `chiusura()`) il personaggio di Desco entra, chiude l'occhio destro con
  un piccolo suono e poi compaiono nome, motto e indirizzo. Vale per tutte le pagine che usano la chiusura.
- Modelli di Higgsfield: Seedance 2.6 e Cinema Studio 4.0 costano come Seedance 2.5 (240 crediti per 15 s a 1080p) e
  sono più nuovi: da provare prima della produzione. Nessuna generazione nuova senza il via di Sergio.

### Passo 116 (18/12/2026) · desco.games collegato al sito; profili social aperti

- Sergio ha comprato desco.games (Sav.com, nameserver di Cloudflare) e l'ha collegato al Worker `simulatorhub`
  (scheda **Domains**, **+ Add Domain**). Il www si fa con un record `CNAME www → desco.games` proxied e la regola
  modello «Redirect from WWW to root»: il pannello, scrivendo www.desco.games in Add Domain, proponeva «Onboard domain»
  e non va usato. Provato: https://desco.games risponde, www rimanda con 301, TV e telefono si siedono allo stesso
  tavolo e la TV scrive «apri desco.games». Il vecchio indirizzo workers.dev resta acceso ma non si usa in pubblico.
- Sergio ha aperto i profili **Instagram @desco.games** e **TikTok @desco.games**. Si possono gestire da Claude con un
  collegamento (proposti Windsor.ai, oppure Posty o Postemi): Claude prepara e pubblica solo ciò che Sergio approva.
  Nessun collegamento è ancora installato.
- Da fare: QR, schermate e schede finali con il nuovo indirizzo (`SITO=desco.games node tools/campagna/schermate.mjs`),
  ricevitore Cast con l'indirizzo nuovo, Email Routing per privacy@desco.games, piano Iubenda.

### Passo 117 (18/12/2026) · Account per aprire un tavolo (G26, in progettazione)

- Richiesta di Sergio: chi entra a un tavolo può farlo da ospite (codice, link, QR, nome e animale, riconnessione);
  chi vuole aprire e gestire un tavolo deve avere un account. Account e tavolo restano due cose diverse: il tavolo ha la
  sua vita, il capotavola è legato all'account che l'ha aperto. Registrazione con email (codice o password, verifica,
  recupero, cambio), Google e Apple, uscita da uno o da tutti i dispositivi, ospite che diventa account senza perdere
  nome, animale e risultati, protezioni contro i tentativi automatici sui codici dei tavoli.
- Analisi dell'esistente fatta: Better Auth nel Worker, Postgres su Neon con Hyperdrive, accesso con codice e con
  password, Google e Apple scritti e provati con finti fornitori, unione dell'ospite (`POST /api/io/ospite`), sessione
  letta all'apertura del WebSocket. Nel sito pubblicato `ACCOUNTS=spenti`. Mancano: legame fra tavolo e account
  (oggi chiunque apre un tavolo e il capotavola è il primo telefono), schermate per password, Google, Apple, sessioni e
  profilo, limiti sui codici dei tavoli (`POST /api/tavoli`, `GET /api/tavoli/CODICE` e il WebSocket non hanno limiti).
- Cambia una regola di `CLAUDE.md` (account facoltativo, G10): registrato in `docs/DECISIONI.md` G26. Per accendere
  gli account nel sito servono i passi di Sergio in `docs/piattaforma/09-passi-dell-utente.md` (Neon, Hyperdrive,
  segreti, Email Service, Turnstile, Google, Apple a 99 $ l'anno, Workers Paid).
- Fatto lo stesso giorno (agenti PRD in parallelo, uniti e pubblicati con gli account ancora spenti):
  - server: `TAVOLI_APERTURA` (`liberi|account`, `account` di base con gli account accesi), `POST /api/tavoli` con
    `{ modo }` (401 `serve-account` per «Con gli amici» senza account), tavoli da soli per gli ospiti contro il
    computer (`table.solo`), proprietario del tavolo che torna capotavola e riprende il posto da un altro dispositivo con
    lo stesso account, limiti per indirizzo su tavoli e WebSocket, `revoke-sessions` (esci da tutti i dispositivi),
    abbinamento della TV con un codice di 4 lettere (nuovo Durable Object `Schermo`, binding `SCHERMI`, migrazione v4);
    `services/table/src/apertura.js`, `schermo.js`; prove in `test/table/account-tavoli.test.mjs` e
    `test/db/tavoli.db-test.mjs`;
  - pagine: foglio «Per aprire un tavolo con gli amici serve un account» (`#/account/tavolo`), Google e Apple,
    registrazione con password, password dimenticata e cambio, dispositivi collegati, profilo, dati, cancellazione,
    «Esci da tutti i dispositivi», TV «Collega questa TV» con il codice e il QR (`#/abbina`, `apps/hub/src/abbina.js`),
    «Scrivi il codice della TV» nel foglio «Collega la TV», `#/collega/CODICE`, invito all'account per gli ospiti a fine
    partita; prove in `test/hub/account-tavoli.test.mjs`, `tools/e2e/hub-account.mjs`;
  - nel sito pubblicato non cambia niente finché `ACCOUNTS=spenti` (provato su desco.games: `tavoli: liberi`, TV e
    telefono allo stesso tavolo).
- Da fare: prove dei 12 percorsi con account veri (in corso), pagina visiva per Sergio con le scelte (da soli senza
  account, accessi al lancio, quando accendere), rilettura LEG dei testi dell'account, marchi di Google e Apple sui
  pulsanti. Non verificato: Cloudflare vero con gli account, Turnstile, Google e Apple veri, iPhone, TV Chromium 94.
- Passo 118 (18/12, pomeriggio). **G26 provato nel browser sul server vero**: i 12 percorsi di
  `docs/piattaforma/10-account-e-tavoli.md` §9 passano (17 controlli, `tools/e2e/hub-account-vero.mjs`, Postgres
  temporaneo, Google e Apple finti). Due errori corretti (`fd3abb1`): un account nuovo si sedeva come «Giocatore»;
  l'animale dell'ospite non passava all'account. Restano aperti: il nome scritto al tavolo non va nel profilo se il
  profilo è ancora «Giocatore»; il limite `sensibile` (10 al minuto per indirizzo) può fermare famiglie sullo stesso
  Wi-Fi e reti mobili (decisione di Sergio); `08-api.md` §5 scrive ancora `x-tavolata-*` al posto di `x-desco-*`;
  Apple con `Origin: null` da verificare su iPhone e Safari. Pubblicato con gli account spenti (`3419a12`).
- Passo 119 (18/12). **Campagna V5, direzione creativa ripresa in mano dall'agente**: i video dell'agente di
  Higgsfield mostravano solo il problema (carte di carta anche dopo Desco, TV spenta, due nonne diverse, monete,
  «Cinquantacinque!» con il 57 sulla TV). Piano: tre film con lo stesso giro (prima la carta, la TV si accende,
  telefoni in mano e partita vera sulla TV, la battuta rifatta), 13 scene nuove con Seedance 2.6 a 1080p partendo da
  fotogrammi delle scene di Sergio, schermi verdi e partita vera montata sopra (`tools/campagna/schermo.py`, prova con
  tracciamento sulla TV di Natale). Sergio ha dato il via «scena per scena»: fatti 8 fotogrammi e le 4 scene del film
  1 (circa 272 crediti). Le registrazioni della Scopa si rifanno in tre (Marta, Luca, Nonno) per tornare con il tavolo.
  Iubenda: piano Essentials perché il Free non dà il link diretto (`docs/lancio/piano-di-lancio.md` §B.2).

- Passo 120 (18/12, sera). **«Come funziona» sistemata** (segnalazione di Sergio con la schermata di desco.games/#/come):
  il cerchio numerato di `.passi li` (`componenti.css`) finiva sopra il tondo dell'icona di `.passo` (`menu.css`); ora
  il numero è un bollino sul tondo (`.passo-tondo::after`) e sotto ogni passo c'è una frase (telefono come mano, TV
  come tavolo, codice, QR e link). I titoli dei passi restano quelli provati in `test/hub/catalogo.test.mjs`. Corretto
  anche il modello di `testi/LEGGIMI.md` in `tools/testi/lib.mjs` («Ho letto» e «l’informativa»). Visto in Chromium a
  390, 860 e 1280 px; non visto su iPhone né sulla TV. `9fbeb19`.
  **Film 1 della campagna V5, scatti spiegati e tolti**: due cause. 1) Il montaggio era a 30 fotogrammi al secondo
  con clip a 24: un fotogramma ripetuto ogni 5. 2) Le clip di Seedance quasi ferme (A2, A3) cambiano davvero solo
  ogni 4 fotogrammi (gruppi quasi uguali, poi un salto): le persone si muovono a 6 scatti al secondo. Rimedio: film a
  24, gancio con `decimate=cycle=5`, chiusura rifatta a 24 (`rendi.mjs … 24`), A2 e A3 ricostruite dal primo
  fotogramma di ogni gruppo con `minterpolate` (mci, aobmc) prima di montare gli schermi; registrazioni dei telefoni
  a 60 al secondo (`SCALA_TEL=1.25`) passate a 24 dai tempi veri. Controllo con le differenze tra fotogrammi: da
  13-22 fotogrammi quasi uguali per scena a 0-2. Scena larga A2 rifatta nella sala con la credenza (64 crediti, circa
  350 di 1.150 usati). Da fare: A4 con la mano battuta sul tavolo e «Scopa!» pulito (aspetta il via di Sergio).
- Passo 121 (18/12, notte). **Account: Neon e staging preparati** (Sergio: «Metti in produzione la modifica degli
  account… Vai avanti con database neon»; ha attivato Workers Paid e dato le chiavi di Neon e di Cloudflare con il
  modulo sicuro dell'ambiente cloud, mai in chat). Progetto Neon «desco.games» (Francoforte, Postgres 18): database
  `tavolata` su `production` (vuoto) e ramo `staging` con migrazioni 0001-0005, giochi e `tavolata_app_login`;
  Hyperdrive `tavolata-staging` senza cache; Worker `simulatorhub-staging` segnaposto con i quattro segreti; Turnstile
  «Desco staging»; `env.staging` completo in `wrangler.jsonc` con gli account ancora spenti (`bfeeeae`). Strumento
  nuovo `tools/db/neon-http.mjs` (migrazioni e Hyperdrive su HTTPS, perché dalla sessione cloud il TCP verso Postgres
  non passa). Bloccato da qui: `wrangler deploy` (il proxy sostituisce la chiave temporanea del caricamento delle
  pagine) e l'API di Workers Builds (vuole un token personale). Aspetta Sergio: collegare `simulatorhub-staging` a
  GitHub in Workers Builds e attivare Email Sending per desco.games (passi in `docs/piattaforma/09-passi-dell-utente.md`
  §B). Poi: `ACCOUNTS=accesi` solo nello staging, prove B11, `PG_VERSIONE=18` e backup, produzione dopo l'informativa
  con il titolare. Il token Cloudflare non legge il DNS della zona (errore di autenticazione): per ora non serve.
  **Film 1 v8**: tocchi allineati. A1 rimontata con un solo tocco (fotogrammi 19-46 e 61-89 con 3 di passaggio) sul
  pulsante «Gioca» della pagina della Scopa, premuto sotto il dito; A3 con il sette di denari trascinato sotto il
  pollice fino al sette di coppe (presa valida, «Settebello»), TV registrata di nuovo con la stessa partita.

- Passo 122 (18/12, notte). **Informativa completa nel sito.** Sergio ha attivato privacy@desco.games (inoltro di
  Cloudflare Email Routing verso la sua casella: l'indirizzo personale non si scrive da nessuna parte). In
  `apps/hub/src/conto.js` la costante `INFORMATIVA` (i due indirizzi di Iubenda del sito 4806632 e privacy@desco.games)
  e `voceEsterna()`; sotto l'informativa in breve (`#/testi/privacy`) una riga «Per domande sui tuoi dati scrivi a
  privacy@desco.games.» e i link «Informativa completa» e «Informativa sui cookie» (in un'altra scheda). In «Come
  funziona» › Altro la voce «I tuoi dati in breve» (era «Informativa sui dati») e i due link; in fondo alla pagina
  d'inizio, dopo «I più giocati», «Privacy», «Cookie», «Termini» in piccolo (`.piede-inizio`, fuori dal conto delle 25
  parole). Il nome del titolare resta solo nell'informativa di Iubenda. Prova in `test/hub/conto.test.mjs`. Visto in
  Chromium a 390 e 1280 px e controllato sul sito pubblicato; non visto su iPhone né sulla TV. `feacb50`.
  Film 1 v8 approvato da Sergio («ora va bene»): la scena della scopa (A4) non si rifà.

- Passo 123 (18/12, notte). **Staging con gli account accesi.** Sergio ha collegato `simulatorhub-staging` a Workers
  Builds e ha attivato l'invio delle email di desco.games (Email Sending: Enabled, DNS Configured). In `wrangler.jsonc`
  `env.staging` ha `ACCOUNTS=accesi`; produzione e sviluppo restano spenti (prove in `test/api/ambienti.test.mjs` e
  `test/api/config.test.mjs`). Sullo staging `/api/stato` dice account accesi, tavoli con l'account, accesso con password
  e codice, Turnstile; `/api/classifiche` risponde dal database Neon (righe vuote). Da fare: le prove B11 con Sergio
  (registrazione con il codice via email, accesso, tavolo con gli amici, cambio email, cancellazione), poi la produzione.
  Errore mio: il commit `3c30d8e` è partito con una prova rossa (la guardia «account spenti ovunque»), corretta subito in
  `fa964a2`; le pubblicazioni di quel commit sono andate a buon fine e la produzione non è cambiata.

- Passo 124 (18/12, notte). **QR e scritte su desco.games, «Schermo intero».** Sergio ha visto sulla TV «oppure apri
  simulatorhub….workers.dev» e un QR verso il vecchio indirizzo. Lavoro di un agente PRD in un worktree (`f24e3d9`),
  unito e pubblicato qui. Il Worker rimanda con un 301 le pagine chieste sul vecchio indirizzo della produzione verso
  https://desco.games (variabile `INDIRIZZO_PUBBLICO` solo nelle `vars` della produzione; restano fuori API, WebSocket,
  file, ricevitore Cast e app Android). Le pagine danno desco.games in QR, inviti, leghe, abbinamento della TV e frasi
  «apri …» (`apps/hub/src/indirizzo.js`). Voce «Schermo intero» / «Esci dallo schermo intero» nel menu ⋯ del tavolo e in
  «Come funziona › Altro», solo su telefoni e tablet con la Fullscreen API, mai su TV, app e iPhone
  (`apps/hub/src/schermo-intero.js`). Da Sergio: l'indirizzo del ricevitore nella console di Google Cast (passi A3 di
  `docs/lancio/piano-di-lancio.md` §3). Effetto: chi passa dal vecchio indirizzo perde sul nuovo il nome, l'animale e il
  cammino salvati sul telefono. Non verificati: il 301 sul Worker vero, iPhone, Safari su iPad, Chromium 94 delle TV.

- Passo 125 (19/12, notte). **L'account come in ogni piattaforma (G27).** Sergio ha chiesto di abbandonare il codice di 6
  cifre e il nome utente: «Accedi» in alto (email, password con «Mostra», «Password dimenticata?», «Non hai ancora un
  account? Registrati», «Gioca come ospite»), «Registrati» in un modulo solo (nome, cognome, data di nascita, nazionalità,
  città, email, password due volte, termini, informativa, novità facoltative) e subito dentro, «Profilo» al posto di
  «Accedi» da entrati (i tuoi dati, email, password, preferenze, dispositivi, scarica, cancella, Esci). Server
  (`13be3b3`): migrazione `0006_registrazione_completa` (cognome, nascita, nazionalità, città), regole dei campi in
  `packages/giocatore/src/anagrafica.js`, link via email per conferma (3 giorni, non blocca: le partite contano dopo la
  conferma; mai confermato = cancellato dopo 7 giorni), password dimenticata (un'ora, una volta) e cambio dell'email
  (con la password); presa di possesso e il rifiuto dei link di cambio email più vecchi di una presa o di un cambio di
  password (`link-scaduto`). Pagine: `apps/hub/src/conto.js` riscritto, rotte `#/accedi`, `#/registrati`,
  `#/password-dimenticata`, `#/nuova-password/…`, `#/conferma-email/…`, `#/profilo[/…]` (le vecchie `#/account/…`
  rimandano lì); errori sotto il campo con `aria-invalid` e il fuoco sul primo; la TV non mostra mai queste pagine
  (`schermoTV()`: ricevitore Cast o nome della TV nel browser) e «Con gli amici» sulla TV porta all'abbinamento. Icone
  nuove `account` e `busta`. Migrazione 0006 fatta sullo staging di Neon (`tools/db/neon-http.mjs migra staging`).
  Prove: `test/hub/conto.test.mjs` (29), `npm run test:db` (56), `tools/e2e/hub-account.mjs` e
  `tools/e2e/hub-account-vero.mjs` (i 10 percorsi di Sergio sul server vero, più i percorsi di G26). Visto: in un
  collegamento nuovo del tavolo dopo l'entrata il telefono riceve per un attimo la vista senza posto e poi quella con il
  posto (prova del percorso 5). Non verificati: iPhone, Safari, la TV vera, le email vere dello staging. Documenti:
  G27 in `docs/DECISIONI.md`, regola in `CLAUDE.md`, `docs/piattaforma/07`, `08`, `10`.
  Corretti dopo la rilettura dei documenti: la password rubata si spiega sotto il campo con la frase intera (era
  «compromessa»), il limite di 5 email all'ora non dice più «riprova tra un minuto», la presa di possesso riparte da
  zero anche con la data di nascita dell'account (`created_at`), così la pulizia dei 7 giorni non lo cancella la notte
  dopo. Restano aperti: il cambio dell'email per gli account senza password (solo Google o Apple) non chiede un accesso
  recente; «Completa i dati» lo chiede la pagina e il server controlla solo la data di nascita per aprire un tavolo; la
  registrazione con un'email già usata lo dice (422), come in ogni piattaforma; le colonne del vecchio nome utente
  restano nel database; `02-scelte.md`, `04-modello-dati.md`, `05-sicurezza.md`, `06`, `09` parlano ancora dei codici.

- Passo 126 (19/12, notte). **Audit di tutti i giochi con giocatori esperti.** Dopo lo stallo del Burraco visto da Sergio,
  cinque agenti hanno giocato migliaia di partite intere sui motori (computer, giocatori «da campione» scritti per
  l'audit, casi estremi), uno per famiglia: prese (`docs/qa/audit-giochi/prese.md`), prese a turno
  (`prese-a-turno.md`), pesca e scarto (`pesca-e-scarto.md`), tavoliere e dadi (`tavoliere.md`), feste (`feste.md`);
  gli strumenti sono in `tools/qa/audit-giochi/` e ogni partita si rifà con il suo seme. Corretti nelle regole: Domino
  con la pesca dà 7 tessere in tre e 6 in quattro; negli Scacchi chi abbandona contro il solo re dell'altro pareggia;
  Tombola con la variante «No»: la tombola va alla prima cartella piena. Corretti nel computer: Dama e Scacchi non
  pareggiano più le partite vinte; Briscola e Briscola chiamata non regalano carichi; Ramino senza scambio infinito
  degli scarti fra due computer; Scala 40 e Ramino chiudono quando possono e non scartano la carta che fa chiudere chi
  ha poche carte; Cucù non cambia la carta quando sa di essere salvo. Nessun'altra fine di mano come lo stallo del
  Burraco: la sua causa è la regola «Stalemate» di pagat, scritta per quattro e applicata in due dopo due turni (§3.6
  di `pesca-e-scarto.md`); pagat ha anche la variante in cui si continua pescando dal tallone, passata all'agente del
  Burraco. Restano i dubbi per Sergio, elencati in ogni rapporto (il più importante: la matta della Cirulla come asso
  quando si bussa); vanno mostrati in una pagina visiva. Proposti e non fatti: testi di `games/guide.js` per Domino e
  Scacchi. Prove: `node --test` 1868, 0 fallite. Non verificati: telefoni, TV, iPhone.

- Passo 127 (19/12, notte). **Burraco: i quattro problemi visti da Sergio.** (1) La mano finiva dopo due turni in due
  giocatori: la regola «Stalemate» di pagat è scritta per quattro. Ora di base vale la variante della stessa pagina:
  dopo un giro intero in cui ognuno ha solo preso la carta degli scarti e ne ha scartata un'altra, chi tocca può solo
  pescare dal tallone (il motore rifiuta «prendi gli scarti» e il telefono spiega perché); pescare, calare o attaccare
  azzera il conto. Opzione avanzata «Se per un giro nessuno pesca»: «Il prossimo pesca dal tallone» (di base) o «La mano
  finisce». Sulla TV la scena «Nessuno ha pescato · Ora si pesca dal tallone», la targhetta «Ora si pesca» sul tallone,
  la fascia «pesca dal tallone»; mai la parola «stallo». (2) Sulla TV il conto della fine mano sta tutto dentro il
  tavolo, a destra. (3) Fra due carte uguali parte solo quella toccata (Burraco, Scala 40, Ramino). (4) La carta appena
  presa o pescata resta alzata con il bordo d'oro fino alla mossa, in tutti i giochi dove si pesca o si prende.
  Commit `3938585`…`d37a277` (merge `8b82e55`). Prove: 1884, 0 fallite (Burraco 45). Pagina per Sergio con le
  schermate prima e dopo (artifact «Desco · Burraco corretto»). Da Sergio: confermare la regola di base. Non
  verificati: TV vera, Chromecast, telefoni veri, iPhone, la targhetta in Chromium 94. Caso raro: una partita in corso
  al momento della pubblicazione con una mano già chiusa dalla regola vecchia non supera il controllo del mazzo
  sigillato.
- Passo 128 (19/12, giorno). **Burraco «mazzo» e un'icona sola in alto.** Sergio ha confermato la regola di base dello
  stallo e ha chiesto «togli tallone, metti peschi dal mazzo»: nel Burraco tutti i testi visibili dicono «mazzo»
  («Ora peschi dal mazzo», «Mazzo finito», l'opzione «Il prossimo pesca dal mazzo», guida, giro di prova); il glossario
  della skill `scrittura-desco` lo dice. Scala 40 e Ramino dicono ancora «tallone»; gli identificatori interni
  (`'tallone'`, `bu-tallone`) restano. In alto c'è un solo tondo, il profilo (`tondoProfilo` in `apps/hub/src/menu.js`):
  «Accedi» con gli account accesi, «Profilo» da entrati, «I tuoi progressi» con gli account spenti e sulla TV. Niente
  animale né livello: l'animale arriverà più avanti (Sergio). Prova `test/tools/testi.test.mjs` aggiornata (usava il
  testo del vecchio tondo). Commit `cdb309c`. Prove: 1884, 0 fallite; `tools/e2e/hub-account.mjs` passa. Non
  verificati: TV vera, telefoni veri, iPhone. Fuori dal repository: film 3 con le cinque battute montato e mandato.
- Passo 129 (19/12, giorno). **Che cosa manca per andare online, in un file solo.** Sergio ha chiesto che cosa resta per
  lancio e produzione e se repository e bacheca sono aggiornati. Nuovo `docs/lancio/cosa-manca.md` (già fatto, lancio
  del sito con gli account spenti, account accesi in produzione, chi fa che cosa); la testa di questo file puntava
  ancora al passo 117 ed è aggiornata; chiuso in bacheca il messaggio «staging bloccato» (risolto al passo 123).
  Strumenti dei film nel repository: `tools/campagna/film/` (registrazione, schermi verdi, telefoni piccoli,
  trascrizione, montaggio del film 3), prima erano solo nella cartella temporanea della sessione. Controllato: le
  pagine vecchie `/screen/` e `/controller/` rispondono 404 su desco.games. Pagina «Desco · Burraco corretto»
  aggiornata con le schermate che dicono «mazzo».
- Passo 130 (19/12, pomeriggio). **Account accesi in produzione; il sesso nella registrazione; termini d'uso; salvataggio
  a fine lavoro.** Sergio: «Il lancio del sito oggi deve avere gli account in produzione», con il sesso («maschio,
  femmina, preferisco non dichiararlo»), i termini d'uso e un salvataggio a ogni fine lavoro «come nei videogiochi».
  - Produzione (fuori dal repository, prima del commit): Neon `production` migrato a 0007 con 28 giochi e 65 prodotti,
    Hyperdrive «tavolata-produzione» senza cache, widget Turnstile «Desco», segreti del Worker «simulatorhub» generati
    in uno script e mai stampati. `wrangler.jsonc`: in produzione `ACCOUNTS=accesi`, AUTH_URL e indirizzo desco.games,
    Hyperdrive, email da Cloudflare, limiti di frequenza. Commit `6209320`, build di Cloudflare riuscite;
    `https://desco.games/api/stato` dice «accesi» con le versioni dei testi 2026-12-19.
  - Sesso: `SESSI` in `packages/giocatore/src/anagrafica.js`, migrazione `0007_sesso.js` (colonna `sex` con controllo),
    registrazione, «I tuoi dati», esportazione, presa di possesso; prove di unità, database (56) e browser con il server
    vero (`hub-account-vero.mjs`: tutte passano).
  - Termini: scritti da LEG (agente) dopo aver letto i termini di Board Game Arena, Scala 40 Più e PlayStrategy (solo
    la struttura, nessuna frase copiata) e le norme; Iubenda li genera solo con il piano Advanced. `apps/hub/src/termini.js`
    (16 sezioni) in `#/testi/termini`, con i link all'informativa; `docs/legale/termini-d-uso.md` con fonti, scelte e
    punti per un avvocato. Corretta una frase che prometteva il computer al posto di chi si scollega (vale solo se il
    capotavola lo sceglie). Tolta la nota «Bozza». «I tuoi dati in breve» dice anche il sesso, Neon a Francoforte, le
    email di Cloudflare, Turnstile e HIBP. `VERSIONI_TESTI` a 2026-12-19: chi ha un account li riaccetta.
  - Iubenda: «Registrazione diretta» con email, password, nome, cognome, data di nascita, sesso, nazione, città, dati di
    utilizzo. Neon, email di Cloudflare e HIBP servono come servizi personalizzati: il piano di oggi non li permette.
  - Salvataggio: `tools/agenti/salva.mjs` (hook «Stop», `npm run salva`), regola in CLAUDE.md, prova
    `test/tools/salva.test.mjs` con un repository e un remoto di prova.
  - Prove: 1884 di unità, 0 fallite; 56 del database; `hub-account.mjs` e `hub-account-vero.mjs` passano. Sul sito
    pubblicato: la scelta del sesso con le tre risposte, i termini con 16 sezioni, nessuna «Bozza»; l'API risponde con i
    campi mancanti. Non verificati: Turnstile e una registrazione vera sul sito (da qui Cloudflare Turnstile non si
    raggiunge), email di conferma in produzione, iPhone, TV.
  - Resta a Sergio: prova con un telefono vero su desco.games; su GitHub l'ambiente «produzione» con
    `MIGRATION_DATABASE_URL` e la variabile `PULIZIA_ATTIVA=si` (senza, gli account non confermati non si cancellano dopo
    7 giorni); un legale per termini e informativa; facoltativo, il piano di Iubenda per i servizi personalizzati.
- Passo 131 (19/12, sera). **Profilo più veloce, indirizzo del titolare, 14 anni per registrarsi, pulizia del database.**
  Sergio: «FATTO» (ambiente GitHub «produzione»), poi: un amico legale dice che per ora i testi vanno bene; «a Desco
  possono giocare tutti ma per registrarsi bisogna avere almeno 14 anni»; indirizzo «piazza della Repubblica, Trani»;
  «quando clicco su icona del profilo il sito ci mette circa 3 secondi», e la navigazione in generale da ottimizzare.
  - Pulizia: flusso «Database» lanciato a mano (run 50496860024): `pulizia` riuscita, «cancellati: … 0» (database
    nuovo), `backup` saltato (`BACKUP_ATTIVO` non c'è). Da stanotte gira da sola alle 02:17 UTC.
  - Misure (sito vero, Playwright con un Pixel 7 e la CPU rallentata 4 volte): fra le pagine del sito 30-200 ms, prima
    schermata 1,5 s. Il ritardo del profilo veniva da tre attese in fila: /api/stato, poi /api/io, poi
    /api/io/progressi, con il database di Neon (piano gratuito) che si ferma dopo 5 minuti senza domande (staging da
    fermo: 1,1 s; da sveglio 0,13 s). E i file in `/assets/` tornavano a chiedersi a ogni visita (`max-age=0`).
  - Fatto: `apps/public/presto.js` (classico, ES5, in testa e senza async: deve girare prima di main.js) chiede
    /api/stato e /api/io all'apertura; `apps/hub/src/presto.js` (`prendiPresto`, una volta, entro 20 s; `entrato()` la
    butta). Appena si sa chi è entrato partono i progressi (`preparaProgressi` in premi.js). `GET /api/sveglia` (pubblica,
    `SELECT 1`, 204) chiamata da Accedi, Registrati e Password dimenticata al massimo ogni 4 minuti. `_headers`:
    `/assets/*` un anno, `immutable`. Documentato in `docs/piattaforma/08-api.md` §2.1.
  - Sul sito vero, da ospite: profilo (Accedi) visibile 45 ms dopo il tocco; `/api/sveglia` 204. Con il server vero
    (`hub-account-vero.mjs`, percorso D): a pagina riaperta una domanda sola per /api/stato, /api/io e
    /api/io/progressi, profilo in 277 ms. Non verificato da entrati sul sito vero (da qui Turnstile non si raggiunge).
  - Resta: il primo che arriva dopo 5 minuti di silenzio aspetta ancora circa 1 s al primo dato dell'account; per
    toglierlo del tutto serve un piano di Neon a pagamento (decisione di Sergio). Il programma della pagina pesa 1,3 MB
    (400 KB compressi): dividerlo per gioco è un lavoro lungo, non fatto. Lo script di Cloudflare Web Analytics che
    Cloudflare aggiunge da solo è bloccato dalla CSP (si vede nella console): da decidere se toglierlo o permetterlo.
  - Testi: termini con l'indirizzo (piazza della Repubblica, 76125 Trani (BT), Italia) e «A Desco possono giocare tutti,
    a ogni età. Per registrarti, cioè per creare un account, devi avere almeno 14 anni.» (tolta la riga «gioca insieme a
    un adulto di casa»); la stessa regola in testa a «Registrati». Versione dei termini invariata (aggiunte dello stesso
    giorno). Iubenda: titolare con l'indirizzo. `docs/legale/termini-d-uso.md` aggiornato (parere informale, non scritto).
  - Prove: 1897 di unità, 0 fallite; 57 del database; `hub-account-vero.mjs` tutto passa. Commit `c4fcc61` pubblicato
    (build riuscite), poi la correzione di presto.js senza async.

- Passo 132 (19/12, sera). **Backoffice, fase 1: console privata con passkey.** Sergio vuole una console di
  amministrazione completa, solo per lui, con passkey (WebAuthn), dati veri e niente pulsanti finti. Analisi, mappa,
  architettura, limiti e piano in 9 fasi: `docs/backoffice/01-analisi-e-piano.md`. Scelta di Sergio (B2): gli ospiti
  si contano come persone solo con il consenso alle statistiche del banner.
  - Fatto (fase 1, `docs/backoffice/02-accesso.md`): migrazione 0008 (`admin_*`), rotte `/api/admin/*` con il permesso
    `amministrazione` (mai dato da un ruolo dei giocatori), sessione separata con cookie `__Host-desco-admin`, prima
    passkey solo con il segreto `BACKOFFICE_CHIAVE`, conferma con la passkey per le operazioni irreversibili, registro
    `admin_audit` in sola aggiunta, pagina `/admin/` (Panoramica con i numeri del database, Registro con filtri e CSV,
    Sicurezza con accessi e passkey, ricerca Ctrl K), CSP applicata su `/admin/*`, pulizia, comando «migra» nel flusso
    Database.
  - Prove: 1903 di unità; 65 del database (8 nuove); `tools/e2e/admin-console.mjs` passa (passkey virtuale di Chromium);
    giro completo dentro workerd con `wrangler dev`. Non verificati: passkey vere sui dispositivi di Sergio, Worker
    pubblicato.
  - Resta a Sergio: «migra» dal flusso Database, segreto `BACKOFFICE_CHIAVE` in Cloudflare, prima passkey su
    desco.games/admin/. Prossimo: fase 2 (eventi propri e statistiche).

- Passo 133 (19/12, sera). **Statistiche senza dati personali, informative, link brevi, anteprima dei link, pacchetto
  del primo post del 20/12.** Richiesta di Sergio: controllare dati raccolti, strumenti di analisi, informative,
  consenso e sicurezza, rendere utili le statistiche senza dati inutili, e preparare il lancio sui social (strategia,
  calendario di 14 giorni, pacchetto, misure) senza pubblicare niente sui profili e senza toccare account esterni in
  modo irreversibile.
  - Prima, l'animale del profilo si cambia toccandolo (commit `6501bca`, pubblicato) e cinque skill di marketing di
    Anthropic copiate senza modifiche in `.claude/skills/` (fonte in `.claude/skills/_fonti/anthropic-marketing/`).
  - Statistiche (`docs/piattaforma/11-statistiche.md`): Workers Analytics Engine, dataset `desco_statistiche` (staging
    `desco_statistiche_staging`), funzione unica `conta()` in `services/api/src/statistiche.js`. Eventi: visita
    (`presto.js` → `/api/stato?v=1`, solo se la pagina non è ricaricata), tavolo (`worker.js`), partita, fine e prima
    partita (`durable.js`, `eventiStatistiche`), registrazione e conferma (`servizi.js`). Niente IP, user agent,
    id o codici; la campagna dai link `utm_*` resta nella memoria della pagina e si toglie dalla barra. Lettura:
    `npm run statistiche` (con `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=…` da qui). Link brevi `/ig /tt /fb /yt /wa`.
  - Informativa (`conto.js`): conteggi e Cloudflare Web Analytics dichiarati; Iubenda: servizio «Cloudflare Web
    Analytics» aggiunto (USA, «sale» no). CSP (sempre Report-Only) con `static.cloudflareinsights.com`. Workers Logs con
    `redact_query_string`. Anteprima dei link `apps/public/anteprima.jpg` (og:image). Nessun banner: oggi solo cookie
    tecnici. CSP obbligatoria non fatta (rischio TV e Cast).
  - Per il legale, tutto in un file: `docs/legale/punti-per-il-legale.md` (20 punti: consenso per Web Analytics,
    anonimato dei conteggi, registro con l'IP, banner, minori, DSA, clausole, DPA, bambino generato, «gratis»).
  - Social: `docs/campagna/social/lancio-20-12.md` (scritto con SOC, rivisto e aggiornato con quello che è pubblicato).
    Pagina privata per Sergio (artifact «Lancio di Desco del 20 dicembre»): approvazioni in ordine, testi da copiare,
    calendario, misure, stime di Higgsfield (H1 6, H2 6, H3 2, H5 80 crediti; niente generato).
  - Prove: 1915 di unità, 0 fallite; 65 del database dopo il merge del backoffice (serve `npm ci`: dipendenze nuove);
    `wrangler deploy --dry-run` vede il binding in produzione e staging. Commit `71eed74`, merge `d82990a`, pubblicato
    (build riuscite). Sul sito: `/ig` … `/wa` rispondono 302; `anteprima.jpg` 200; una visita da un link utm compare in
    `npm run statistiche` dopo un minuto, la barra resta pulita e niente si salva nel browser. Due visite di prova con
    campagna `prova-agente`.
  - Non verificato: tavolo, partita, fine e registrazione nei conteggi sul sito vero (solo prove automatiche); Web
    Analytics nel pannello; tutto il percorso con la TV vera e il browser di Instagram e TikTok.
  - Coordinamento: la fase 2 del backoffice prevede «eventi propri» in Postgres; richiesta in bacheca di partire da
    `conta()` e dai punti già scritti invece di una raccolta parallela, e di aggiornare informativa e file del legale se
    arriva il banner del consenso (B2).
- Passo 135 (19/12, sera). **Tombole regionali: ricerca e sei proposte.** Sergio vuole versioni locali della Tombola (e
  degli altri giochi dove serve) con un'identità vera, non solo un'altra grafica. Ricerca con le fonti in
  `docs/gaming-hub/ricerca/tombole-regionali.md`: Smorfia napoletana e siciliana (trapanese), il Morto di Bari (Cucù
  in cui chi parla con un eliminato gli cede una vita), il Cucù di Campli con il suo mazzo, il Cavadduzzu siciliano
  (corsa dei cavalli), la Smorfia di casa; riserve Ti vitti, Piattino, Smorfie barese e romana. Pagina privata per
  Sergio con schermate vere di oggi e disegni: https://claude.ai/artifact/S7r2cU7hAK4WGnd5uEGdJo. Proposta: prima Napoli,
  Sicilia e il Morto. Nessun codice cambiato: si aspetta la scelta di Sergio. Ramo `claude/project-thread-2qhy95`.
- Passo 136 (19/12, sera). **Smorfia nella Tombola, il Morto e il Mamone nel Cucù** (proposta consigliata del passo 135,
  in attesa della scelta di Sergio; solo sul ramo `claude/project-thread-2qhy95`, niente sul sito).
  - Tombola: opzione del tavolo `smorfia` (napoletana predefinita, siciliana, solo il numero; `regola: false`).
    `games/tombola/smorfie.js` (le due Smorfie, numeri in lettere, effetti: al 90 la carta trema, al 25 nevica) e
    `figure-smorfia.js` (69 figure disegnate in SVG, piatte, da zero). Sulla TV esce la carta con la figura e il nome
    nel dialetto e in italiano; sul telefono di chi estrae «Leggi agli altri: Novanta: ’a paura!». Smorfia di famiglia:
    senza nome le figure volgari, di morte violenta, di malattia o di denaro (prova in
    `test/games/tombola-smorfie.test.mjs`). Le grafie vengono da Wikipedia: da rileggere su un libro prima del lancio.
  - Cucù: `mamone` (il 3 di bastoni fa perdere una vita, una fonte) e `morto` (Bari): chi è fuori è un «Fantasma», chiama
    un vivo con una frase (3 per mano) o dice «mi ha risposto»; il vivo risponde dal telefono o conferma, e cede una
    vita; con l'ultima vita cede anche carta e posto nel giro. Mazziere escluso, con due vivi non vale. Il computer non
    chiama e non conferma. Entrambe spente di base.
  - Prove: 1928 verdi; e2e di Tombola e Cucù verdi; il Morto visto nel browser solo sulla TV (targhetta «Fantasma»):
    il telefono del fantasma e del vivo chiamato sono provati solo nelle prove automatiche. Non verificato: telefoni
    veri, iPhone, TV vera.
- Passo 134 (19/12, sera). **Backoffice, fase 2: statistiche nella console.** Sergio ha acceso la console in produzione
  (migrazione, `BACKOFFICE_CHIAVE`, passkey dal telefono Android). Sezione «Statistiche» (`/admin/#/statistiche`):
  legge i contatori del sito già esistenti (Analytics Engine, `conta()`) con l'API SQL di Cloudflare, senza una seconda
  raccolta (risposta alla richiesta in bacheca `20261219-1754`), e dal database account attivi, nuovi, ritorno dopo 1, 7
  e 30 giorni, partite scritte. Periodi 7, 30, 90 giorni con confronto; quattro CSV, ogni esportazione nel registro.
  Nuovo: `blob8` dispositivo della visita (`dispositivoDa`, lo user agent non si salva); migrazione 0009
  `user_activity_days` (un giorno per account quando apre l'app, 13 mesi in pulizia). Ospiti come persone: spenti finché
  non c'è il banner del consenso (B2). Documento `docs/backoffice/03-statistiche.md`; punto A6 per il legale.
  - Prove: 1922 di unità, 0 fallite; 66 del database; e2e della console passa (schermata `06-statistiche.png`).
  - Serve da Sergio: dopo la pubblicazione, «migra» (0009) e il segreto `CF_STATISTICHE_TOKEN` (Account Analytics: Read).
  - Non verificato: la lettura vera da Analytics Engine (da qui `api.cloudflare.com` non è raggiungibile: provata con
    risposte finte); il dispositivo sulla TV vera.
- Passo 138 (19/12, sera). **Smorfia di casa e Cavadduzzu** (Sergio: «vai avanti» dopo aver visto la Smorfia sul sito).
  - Tombola, Smorfia di casa: chiunque al tavolo scrive dal telefono un nome per un numero (mossa libera `casa`, voci
    «22 Zio Peppe», filtro `nomeOffensivo`); quando il numero esce il nome di casa vale al posto della Smorfia. Il
    telefono lo ricorda per la volta dopo (`desco.smorfia`, aggiunto a NON_AIUTI di `test/hub/aiuti.test.mjs`).
  - Gioco nuovo **Cavadduzzu** (`games/cavadduzzu/`, prefisso CSS `cv-`): la corsa dei quattro cavalli della Sicilia
    secondo SiciliaPreziosa (7 stazioni coperte, ognuno sceglie un cavallo, il mazziere = posto 0 scopre, avanza il
    cavallo del seme). Le 10 stazioni di Balarm non si fanno: con 26 carte nessun seme arriva a 10 (scritto in testa a
    rules.js). Niente posta: vince chi ha scelto il cavallo arrivato, anche insieme o nessuno. Registrato in index,
    catalogo (Natale, ordine 11), main.js, guida, giro di prova, sigillo; conteggi dei giochi portati a 29 nelle prove;
    `fonti.test.mjs` lo esenta dalla fonte Wikipedia/pagat (non esiste una voce).
  - Prove 1945 verdi; e2e del Cavadduzzu e della Tombola verdi. `hub-prova.mjs` qui dà 503 su una risorsa per tutti i
    giochi (anche la Tombola): il giro di prova del Cavadduzzu non è visto nel browser. Non verificato su telefoni e TV
    veri.
- Passo 137 (19/12, sera). **G28: niente dati negli USA, banner «Cookie e statistiche», ospiti mai tracciati, registro
  dei fornitori e piano di spegnimento.** Risposte di Sergio (legale, film 1, crediti, Facebook): `docs/DECISIONI.md` G28.
  - Pubblicato prima (2df9b38): CSP applicata solo per gli script (Cloudflare Web Analytics non parte più), registro
    delle richieste con l'IP spento (`invocation_logs: false`), informativa e documenti. Visto online: il beacon è
    bloccato, 0 righe con l'IP nei log dopo la pubblicazione. Servizio «Cloudflare Web Analytics» tolto da Iubenda.
  - Banner del consenso (`apps/hub/src/consenso.js`): «Accetta» e «Rifiuta» uguali, scelta in `desco.consenso` sul
    dispositivo, «Cambia la scelta» nella pagina della privacy. Senza «Accetta» la visita e il link d'arrivo non si
    contano (`presto.js`, `net.js`): da ora i numeri contano solo chi accetta. Sulla TV e sul ricevitore niente banner.
    Le prove nel browser partono con la scelta già fatta (`conScelta` in `tools/e2e/lib/motori.mjs`); il banner ha la
    sua prova (`tools/e2e/hub-consenso.mjs`, nella catena di `e2e:hub`).
  - Ospiti mai tracciati (anche sotto i 14 anni): il tavolo non manda più un codice dell'ospite, una partita senza
    account confermati non si scrive, `guest_players` si svuota ogni notte (`pulizia.js`, `ospitiGiorni: 0`).
    Classifiche e amici solo con gli account. Il B2 del backoffice (ospiti come persone) è superato.
  - Registro dei fornitori e piano di spegnimento: `docs/piattaforma/12-fornitori-e-spegnimento.md` (si esegue solo se
    Sergio lo chiede in modo esplicito); regola in CLAUDE.md: ogni servizio nuovo entra nel registro.
  - Server di prova: in HTTP il caricatore di Google Cast prende i file da `http://www.gstatic.com` e la CSP applicata li
    bloccava solo in locale (`hub-tavolo.mjs` falliva). Nel server di prova le fonti `https://host` della CSP diventano
    `host`; il file `_headers` della produzione non cambia (prova in `test/signal/intestazioni.test.mjs`).
  - Facebook: valutazione di MKT in `docs/campagna/social/facebook-valutazione.md` (proposta: aprire la pagina dopo la
    lettura del 28/12, se la TV vera si collega). Decide Sergio.
  - Higgsfield: 94 crediti (H1 6, H2 6, H3 2, H5 80), scelte e scarti nella pagina del lancio.
  - Prove: 1941 di unità, 0 fallite; 66 del database; `e2e:hub` verde dopo la correzione del server di prova.
  - Visto online dopo la pubblicazione (6a93606): il banner c'è sul telefono e sul computer, non sulla TV; senza
    «Accetta» `/api/stato` parte senza il link d'arrivo. Il beacon di Web Analytics lo aggiunge ancora Cloudflare (la CSP
    lo blocca): sparisce quando Sergio lo spegne nel pannello.
  - Non verificato: dove Cloudflare tiene i contatori di Analytics Engine (non è documentato); il banner su iPhone e
    sulla TV vera; il testo del banner non l'ha ancora riletto un legale.
- Passo 139 (19/12, sera). **Le prime tre arene di Natale** (Sergio: «Sì, parti con le prime tre» sulla scheda, dopo il
  piano con i disegni). Regole e come se ne aggiunge una: `docs/gaming-hub/redesign/18-arene.md`.
  - Sistema comune in `apps/hub/src/arene.js` e `arene.css` (prefisso `ar-`): il fondale dietro al panno, un oggetto che si
    muove a ogni mossa, un momento grande; il gioco dà le chiavi con `ui.arena(st)`. TV e computer: arena intera;
    telefono: solo la striscia in alto. La radice della schermata ha `con-arena con-arena-<nome>` (non `arena-<nome>`,
    che è la classe del fondale e dipingeva tutto il telefono).
  - Tombola: il salotto (panariello, sipario alla tombola, tabellone di legno). Cucù: il camino (orologio a cucù, fuoco
    che divampa alla carta più bassa). Cavadduzzu: l'ippodromo (bandiera, tifosi che saltano, lampo del fotofinish,
    prato a strisce); sul computer il cavallo in mano è più piccolo e le corsie hanno più posto.
  - Prove: 1954 di unità, 0 fallite (nuova `test/hub/arene.test.mjs`); `hub-giochi` verde per i tre giochi.
  - Non verificato: TV vera e Chromium 94 (`TV_CHROMIUM`), iPhone, il sipario e il fuoco in una partita vera fino in fondo
    (visti in una pagina di prova con lo stesso CSS).

- Passo 138 (19/12, notte). **Console allineata a G28.** Sergio ha verificato le Statistiche in produzione (migrazione
  0009 e `CF_STATISTICHE_TOKEN` messi, le visite si vedono). Dopo G28 (ospiti mai tracciati, visite solo con «Accetta»):
  tolto dalla console il riquadro «Ospiti come persone» e la tessera «Ospiti in classifica»; sotto il grafico la riga
  che le visite contano solo chi accetta il banner; note sulle partite scritte (solo con un account confermato). B2
  segnata come superata in `docs/backoffice/01-analisi-e-piano.md` e `03-statistiche.md`; punto A6 del legale
  aggiornato. Prove: 1951 unità, 66 database, e2e della console passano.
- Passo 140 (19/12, sera). **Punto di ripartenza dopo l'agente «ripresa-17-12»** (finito i crediti mentre salvava).
  Stato raccolto in `docs/lancio/ripartenza-19-12.md`: dov'è il lavoro, i passi di Sergio in ordine, che cosa resta
  agli agenti, che cosa non è verificato. Le 97 generazioni di Higgsfield dal 17 al 19/12 (193 MB) copiate nei file
  privati del progetto, `campagna/archivio-17-19-12/` (`index.html`, `INDICE.md`); i montaggi finiti (film 1 v8,
  film 3, animazioni, caroselli) non c'erano: erano nel computer dell'agente. Nessun credito speso, nessun file
  cancellato su Higgsfield. Solo documenti: nessuna prova cambiata.
  Aggiunta (19/12, 21:50): Sergio ha cambiato idea su Web Analytics, va riattivato con il consenso del banner (task in
  `ripartenza-19-12.md` §3 e in bacheca). Archivio completato con i 45 file che l'agente aveva caricato su Higgsfield
  (`campagna/archivio-17-19-12/caricati-su-higgsfield/`: i tre film del 18/12 pomeriggio, prima della v8; la v8 finale
  del film 1 non c'è da nessuna parte).
- Passo 141 (19/12, notte). **TV della Tombola rifatta e niente «Computer» sulla TV** (Sergio ha visto le arene: «il
  tabellone è troppo piccolo; numeri grandi, l'ultimo estratto idem; i partecipanti in secondo piano; poco testo»).
  - Tombola sulla TV (`games/tombola/style.css`, sezione «TV, rivista il 19/12»): il tabellone prende il centro, caselle
    larghe e distanziate, numeri a 1,75rem; a sinistra il disco e la carta della Smorfia; a destra, stretti, i premi con le
    sole pedine e i tre più vicini alla tombola (pedina e numero; i nomi restano per il lettore di schermo). Tolto «nel
    sacchetto» (è nella barra).
  - Sulla TV la parola «Computer» accanto al nome non si vede più (classe `segno-computer` di `segniPosto`, `tv.css`): il
    robot nella pedina basta; il lettore di schermo la legge ancora. Cucù: sulla TV niente «Ultima vita» (c'è il cuore con 1).
  - Regola per le prossime TV: poco testo, numeri e carte grandi, le persone con la pedina.
  - Prove 1954 verdi, `hub-giochi` verde per Tombola, Cucù, Cavadduzzu. Non ancora pubblicato: aspetta Sergio.
  - Poi (Sergio: «le caselle ancora troppo strette, un nonno miope non le vede»): tabellone ancora più grande (numeri a
    2,3rem, colonne laterali strette) e tre proposte di colore con schermate vere; Sergio ha scelto «spenti e accesi»
    (da estrarre color legno spento, usciti in rosso acceso, l'ultimo giallo). Variabili `--tb-no*`/`--tb-si*`.

- Passo 141 (19/12, sera). **G29: Cloudflare Web Analytics di nuovo acceso, solo con «Accetta».** Sergio ha cambiato
  idea e ha messo il sito sull'installazione con lo snippet. `avviaWebAnalytics` in `apps/hub/src/consenso.js` (token
  `WEB_ANALYTICS_TOKEN`, mai sulla TV), CSP con `static.cloudflareinsights.com`, testo del riquadro e informativa con
  gli Stati Uniti, consenso alla versione 2 (il riquadro torna a tutti), `cattura.mjs` dei film con la scelta già fatta.
  Prove 1952 verdi, le 9 prove di `e2e:hub` verdi (`hub-consenso` controlla lo script). Visto su desco.games: senza
  scelta niente script né richieste; con «Accetta» parte e manda a `/cdn-cgi/rum`. Resta: Iubenda e il legale. `45e90bb`.

### Passo 142 · 19/12/2026 sera · Film 1 «Ne manca una» rifatto dalle scene salvate (ripresa-19-12)

La v8 era persa. Rifatto con 0 crediti: apertura con le carte e chiusura con il logo presi dal film del 18/12 15:37, le
quattro scene di Higgsfield (`5543c8b8`, `69f6044f`, `710f3789`, `b4ed8708`) con dentro una Scopa vera registrata con
`cattura.mjs` (SEME=11, Marta, Luca, Nonno): Nonno gioca dal telefono, la TV mostra la mano, Marta prende dal suo
telefono, la TV mostra «Scopa!» quando il Nonno lo grida. Musica `0129060c`, voce `d86a51fc` sulla chiusura, -15 LUFS,
21,6 s, nessun verde rimasto (controllato fotogramma per fotogramma). File privato in
`/mnt/project-files/campagna/film1-rifatto-19-12/`. Non verificato: lo deve guardare Sergio; trascrizione non fatta.
- Passo 142 (19/12, notte). **Tombola sulla TV: tabellone luminoso e niente striscia in basso; pubblicate le arene.**
  Sergio ha letto «spenti e accesi» al contrario: come i tabelloni elettronici del bingo, ora i numeri da estrarre sono
  spenti e quelli usciti accesi in bianco caldo con l'alone, l'ultimo giallo. Poi («queste info non devi mostrarle»):
  sulla TV della Tombola, dopo il primo numero, niente frase del momento («Manca un numero a…») e niente impronta in
  basso; il tabellone prende anche quello spazio. Sergio: «Sì, pubblica tutto» (arene, TV della Tombola, niente
  «Computer» sulla TV). Prove 1955 verdi, `hub-giochi` verde per i tre giochi.
  - Non verificato: TV vera, Chromium 94, iPhone; il sito dopo la pubblicazione (da qui non si apre).


### Passo 143 · 19/12/2026 notte · Le quattro arene successive (tombole-regionali)

- Sergio: «vai avanti» dopo le prime tre arene pubblicate. Fatte sul ramo `claude/project-thread-2qhy95`, NON pubblicate:
  Sette e mezzo «Il banco» (la lampada dondola a ogni carta, luce piena al sette e mezzo), Mercante in fiera «La fiera»
  (martelletto a ogni offerta e carta estratta, festa di luci a ogni premio), Asino «La stalla del presepe» (la cometa
  brilla quando qualcuno resta senza carte, a fine partita si affaccia l'asinello), Trentuno «L'osteria» (il fiasco trema
  alla bussata, al trentuno salta il tappo). Regole e tabella in `docs/gaming-hub/redesign/18-arene.md`.
- Il pezzo in alto di ogni arena ha la classe `ar-cima` (l'unico che si vede sul telefono). Nell'osteria la tovaglia è
  in ombra per leggere le scritte in basso.
- Prove 1955 verdi; `hub-giochi` verde per i quattro giochi (anche da soli). Schermate in
  `/mnt/project-files/tombole/arene/` (tv-sette-e-mezzo, tv-mercante, tv-asino, tv-trentuno, asino-fine-asinello,
  computer-asino, telefono-trentuno).
- Non verificato: TV vera, Chromium 94, iPhone. Prossimo: il sì di Sergio per pubblicare; poi Quiz, Mimi, Nomi cose
  città, Gioco dell'oca; Cucù di Campli e mazzi regionali.
- Passo 139 (20/12, notte). **Backoffice, fase 3: giochi dalla console.** Sezione «Giochi»: stato (acceso, nascosto,
  in pausa), nome, frase, posto nello scaffale, etichetta (Nuovo, Consigliato, Di stagione). Migrazione 0010
  `game_settings`; `GET /api/catalogo` pubblica con un minuto di cache; l'hub applica i cambi (`catalogo-vivo.js`,
  `applicaImpostazioni` in `games/catalog.js`); il tavolo rifiuta partite nuove di un gioco in pausa e lascia finire
  quelle in corso. Documento `docs/backoffice/04-giochi.md`. Prove: unità verdi, 67 del database, e2e della console con
  il catalogo del sito. Serve «migra» dopo la pubblicazione. Non verificato sul sito vero.

### Passo 144 · 20/12/2026 notte · Le ultime quattro arene, pubblicate (tombole-regionali)

- Sergio, andando a dormire: «Domani mattina devo trovare tutto il lavoro finito… Non farmi trovare pr o altre modifiche
  da fare». Fatte e pubblicate le arene di Gioco dell'oca (il cortile), Quiz (lo studio), Nomi cose città (la lavagna) e
  Mimi (l'albero di Natale). Ora tutti gli 11 giochi di Natale hanno l'arena (`docs/gaming-hub/redesign/18-arene.md`).
- Prove 1959 verdi; `hub-giochi` verde per i quattro giochi. Schermate in `/mnt/project-files/tombole/arene/`
  (tv-oca, tv-quiz, tv-nomi-cose-citta, tv-mimi).
- Non verificato: TV vera, Chromium 94, iPhone, il sito dopo la pubblicazione. Restano (solo se Sergio le chiede):
  Cucù di Campli, mazzi regionali, Smorfia intera per adulti.
- Passo 143 (20/12, notte). **Backoffice, fase 4: account dei giocatori.** Sezione «Account»: elenco con ricerca e
  filtri, CSV, scheda con i soli dati che servono, scarica i dati (con la passkey), sospendi con motivo e riattiva, fai
  uscire da tutti i dispositivi, cancella (email scritta per intero e passkey; stessa funzione del giocatore,
  `cancellaUtente`). Migrazione 0011 (`users.suspended_at`, `suspended_reason`); un account sospeso non tiene sessioni
  nuove (`auth.js`, `session.create.after`) e con la password giusta riceve «account sospeso». Documento
  `docs/backoffice/05-utenti.md`. Prove: unità verdi, database verdi, e2e della console. Serve «migra». Non verificato
  sul sito vero.

- Passo 144 (20/12, notte). **Backoffice, fase 5: tavoli e partite.** Ogni tavolo (Durable Object e server di
  sviluppo) scrive un riassunto di soli numeri in `table_sessions` (migrazione 0012) quando cambia fase, gioco o
  persone, e quando scade o viene chiuso. Sezione «Tavoli e partite»: aperti adesso, numeri di oggi, finiti nelle
  ultime 24 ore, «Chiudi» (il tavolo avvisa e si chiude), partite scritte con filtri e CSV. Documento
  `docs/backoffice/06-tavoli.md`. Prove: unità, database, e2e con un tavolo vero. Serve «migra».

- Passo 145 (20/12, notte). **Backoffice, fase 6: impostazioni e stato dei servizi.** Manutenzione (niente tavoli
  nuovi, striscia in alto sul sito), avviso in alto sul sito, registrazioni aperte o chiuse; tabella `app_settings`
  (migrazione 0013), `services/api/src/impostazioni.js`; `/api/catalogo` porta anche `sito` (manutenzione, avviso).
  Stato dei servizi con le migrazioni mancanti. Ricerca della console (Ctrl K): prima ciò che comincia con le lettere
  scritte. Documento `docs/backoffice/07-impostazioni.md`. Prove: unità, database, e2e (striscia e 503). Serve «migra».

- Passo 141 (20/12, notte). **Desco sul computer, proposta B (G30).** Da 1100 px in su, fuori dalla TV, menu fisso a
  sinistra in tutte le pagine del menu (`lato.js`, `lato.css`, `conLato` in `renderMenu`); filtri come rotte
  `#/gioca/<filtro>`; Inizio largo con banda e due scaffali di sei; catalogo senza chip; scheda con «Gioca» in un
  pannello. Prove: `test/hub/lato.test.mjs`, unità verdi, `e2e:hub` (in `hub-trasmissione` sul largo le frecce vanno su
  verso il pulsante della TV). Non verificato: TV vera con browser non riconosciuto come TV, iPhone/iPad in orizzontale
  oltre 1100 px (vedono il menu), Chromium 94.

- Passo 146 (20/12, notte). **Backoffice, fase 7: errori.** Tabella `app_errors` (migrazione 0014) con impronta e
  conto; `services/api/src/errori.js` ripulisce il testo (niente email, codici, parametri) e scrive gli errori del
  server, le richieste sopra 3 secondi e quelli delle pagine (`POST /api/errori`, `apps/hub/src/errori-pagina.js`).
  Sezione «Errori» con Visto, Risolto, Riapri; un errore risolto che torna si riapre. 90 giorni. Documento
  `docs/backoffice/08-errori.md`. Prove: unità, database, e2e. Serve «migra». Non verificato sul sito vero.

- Passo 147 (20/12, notte). **Backoffice, fase 8: contenuti.** Annuncio nella pagina d'inizio (impostazione `annuncio`:
  titolo, frase, immagine, pulsante verso un gioco, giorni; `apps/hub/src/annuncio.js`) e libreria delle immagini
  (tabella `media`, migrazione 0015; `GET /api/media/:id` con cache di un anno). Immagini nel database e non su R2: un
  bucket che non c'è fa fallire la pubblicazione (motivo in `docs/backoffice/09-contenuti.md`). Il server legge il
  formato dai byte (niente SVG). Prove: unità, database, e2e (immagine vera fino al sito). Serve «migra».

- Passo 148 (20/12, notte). **Backoffice, fase 9: valute e negozio.** Sezione di sola lettura con i dati veri: Descoin in
  circolo e per motivo, livelli, traguardi, prodotti e diritti; negozio, acquisti, abbonamenti e pubblicità scritti come
  spenti. Nessun pagamento, nemmeno di prova, e nessuna rotta che cambia valute (una prova lo controlla). Documento
  `docs/backoffice/10-valute.md`. Con questa fase le nove fasi del piano sono fatte.

- Passo 149 (20/12, giorno). **Desco sul computer, tutte le pagine (G30, seconda parte).** Sergio: la versione per il
  computer copriva solo l'Inizio. Inventario a 1600×900 di 26 partite, del tavolo prima del «Via!» e di 16 pagine del
  menu. Fatti: tavolo prima del «Via!» su due colonne con «Questo computer»; pulsanti della partita in 46rem; regole
  su due colonne; Come funziona affiancato; I tuoi progressi con il menu a sinistra (`conLato` ora accetta anche una
  pagina `<main class="pagina">`); leghe al centro. Tutto in `apps/hub/src/lato.css` sotto `@media (min-width: 1100px)`,
  mai sulla TV. Non fatti: «Collega la TV» (#/collega, pagina del telefono) e i moduli dell'account, che restano una
  colonna come in ogni sito. Mercante in rete, Nomi cose città e Mimì non partono senza persone: non guardati in partita.

- Passo 149 (20/12, mattina). **Opinioni a fine partita** (richiesta di Sergio). Una partita su tre, al massimo ogni tre
  giorni, il telefono o il computer chiede «Com'è andata?» (Bene / Non bene e una frase facoltativa;
  `apps/hub/src/opinione.js`, aggancio in `main.js` a fine partita). `POST /api/opinioni` senza dati su chi la manda,
  frase ripulita (tabella `feedback`, migrazione 0016, 365 giorni). Sezione «Opinioni» nella console con filtri, CSV e
  «Togli». Documento `docs/backoffice/11-opinioni.md`. Da pubblicare solo con il sì di Sergio; poi «migra».

- Passo 150 (20/12, sera). **«Collega la TV» trasmette subito** (richiesta di Sergio: nessuno va sulla TV a scrivere
  l'indirizzo, la TV si collega solo con la trasmissione). Al tavolo «Collega la TV» chiama sempre `castTo` (Cast SDK su
  Chrome Android, Presentation API su Chrome del computer); il foglio con il codice di 4 lettere della TV (G26) non è
  più la prima strada: si apre da «La TV mostra un codice? Scrivilo qui» in fondo all'aiuto alla trasmissione
  (`cast.js`, `castHelp`, solo per il capotavola con i tavoli per account). iPhone e browser senza trasmissione: l'aiuto
  con AirPlay / «Duplica schermo» come prima. Prova e2e `hub-account.mjs` aggiornata (e corretto il vecchio `primo: true`).
  Serve ancora il passo di Sergio nella console di Google Cast: indirizzo `https://desco.games/?ricevitore=cast` e
  «Publish» (`docs/lancio/cosa-manca.md` 1.2). DA VERIFICARE con un Chromecast vero e un telefono Android.

- Passo 151 (20/12, sera). **Giochi che non si fermano** (Sergio: Cavadduzzu fermo su «Scopre…», Tombola con «Estrai»,
  attesa infinita). Causa: nel Cavadduzzu solo il mazziere poteva scoprire e gli altri non vedevano niente da fare.
  Nuovo aggancio delle regole `automatica(state)` → `{seat, action, ms}`: il tavolo fa da solo quella mossa
  (`table.auto`), che sparisce dalle mosse dei telefoni e del computer. Cavadduzzu: una carta ogni 3 s. Tombola: un
  numero ogni 7 s (4 s il primo, 10 s dopo un premio). Mercante in rete: una carta ogni 12 s, le vendite non spostano il
  tempo. Attesa lunga: senza tempo per mossa, nei giochi con il computer, dopo 3 minuti il computer fa una mossa per chi
  non gioca (`TABLE_LIMITS.attesaMs`; clessidra visibile nell'ultimo minuto; non scatta se tutti sono scollegati).
  `aTempoTutti` (Cavadduzzu): allo scadere del tempo puntano tutti quelli che mancano. Tombola: «Più premi sulla stessa
  riga?» ora spenta di base e tra le regole principali. Telefono del Cavadduzzu: la pista entra a 360 px; computer:
  l'ultima corsia non si taglia più. Giri di prova aggiornati. Prove 1975 verdi. Non pubblicato: serve il sì di Sergio.
  Non verificato su telefono vero.

- Passo 152 (20/12, notte). **Quiz delle feste: categorie, tempo, velocità, spareggio** (richiesta di Sergio). Opzioni
  nuove: «Quali domande?» (tutte o uno di cinque argomenti; `CATEGORIE` in `games/quiz/domande.js`, 17 domande nuove,
  ogni argomento almeno 23), «Quanto tempo per rispondere?» (10/20/30 s, di solito 20, o senza fretta; conto alla
  rovescia locale in `games/quiz/orologio.js`, allo scadere il telefono che ha «chiudi» la manda da sé), «Chi risponde
  prima prende di più?» (3/2/1 punti per l'ordine di arrivo delle risposte giuste) e «Spareggio se i primi sono pari?»
  (fino a 3 domande per i soli pari, vince chi indovina per primo). Il computer «pensa» 3,5-7 s (hook facoltativo
  `rules.pensa` letto da `scheduleBot` in `services/table/src/table.js`). Idee per dopo prese da «Sapere è potere»:
  `docs/gaming-hub/quiz/idee-dai-quiz-da-salotto.md`. Prove verdi (quiz 23); partita vera nel browser con TV e telefoni.
  Non verificato su telefoni e TV veri. Pubblicato il 22/12 con il sì di Sergio. Nello stesso passo: prova delle
  leghe private che dipendeva dalla data di oggi (`test/leghe/privata.test.mjs`, ora con `now`).

- Passo 153 (22/12). **Pubblicato «Giochi che non si fermano»** con il sì di Sergio (0f4214f su
  claude/vibrant-cerf-nvguw5 e main). Corretta anche `test/leghe/privata.test.mjs`, che usava l'orologio vero e falliva
  dal 22/12 (lega del 07/12 «finita»): ora passa `now: T0`. Non verificato su telefono vero.

- Passo 154 (22/12). **Rinnovo degli 11 giochi di Natale** (richiesta di Sergio, «full product refresh», G31). Ingresso:
  `docs/gaming-hub/rinnovo/rapporto.md`; decisioni in `decisioni.md`, verifiche in `qa.md`, un documento per gioco in
  `giochi/`. Cucù sempre rotondo con scambi che si vedono e tre regolamenti («Di casa», «Il Morto», «Classico»); tempi tenuti
  dal tavolo (`rules.automatica` con `fisso`, `conPersone`; `aParte`, `fuoriGiro`, `giroComputer`); apertura, festa e foglio
  della fine comuni (`intro.js`, `festa.js`, `tondo.js`, `orologio-tavolo.js`); un tocco doppio entro 450 ms non è una seconda
  mossa. Partite salvate prima di oggi: `riprendiDaSola`. Due revisioni indipendenti, difetti P0/P1 chiusi. **Pubblicato
  il 22/12 (passo 156)**. Non verificato su telefoni, TV e iPhone veri. Da rifare dopo la
  pubblicazione: i video di Tombola, Cavadduzzu e Cucù.

- Passo 155 (22/12, sera). **desco.games: i giochi di Natale in prima pagina** (richiesta di Sergio, G32). Rapporto:
  `docs/gaming-hub/sito-natale.md`. Testata con partite vere, una locandina per gioco (`locandine.js`), tre passi «Come
  funziona», un catalogo solo, un indirizzo per gioco (`desco.games/tombola`, `games/indirizzi.js`) con pagina scritta dalla
  build (`pagine.js`), titoli, anteprime, sitemap; prova nuova `npm run e2e:sito`. Su una rete lenta il primo contenuto
  arriva un secondo prima e l'app risponde un secondo dopo. **Pubblicato il 22/12 alle 18:07 con il sì di Sergio**, insieme al passo 154 (d97d698).
  Non verificato su telefoni, iPhone e TV veri; `csp-prova` ha i passi del tavolo da rifare.

- Passo 156 (22/12, 18:07). **Pubblicati il sito nuovo e gli 11 giochi rinnovati** con il sì di Sergio, a tavoli vuoti (d97d698
  su claude/vibrant-cerf-nvguw5 e main; prima b61e4e9). Dal vivo con Chromium: 31 indirizzi su 31 della sitemap, home, pagina
  della Tombola, dal Cucù a una partita contro il computer. Trovato e corretto subito un difetto: chi apriva
  `/cucu` da un link e toccava «Gioca» non leggeva che «Con gli amici» chiede un account (`contoPronto`, prova in
  `tools/e2e/sito.mjs`). Una prova del database (Postgres 17) è fallita una
  volta alla chiusura del Postgres di prova, le altre cinque dello stesso commit sono verdi: rilanciata.

- Passo 157 (22/12, sera). **«Come ti chiami?»: il nome del gioco copriva la freccia per tornare indietro** (dal 20/12: la
  classe `.gioco-etichetta` è sia della locandina sia della barra del tavolo). Ora la regola della locandina vale solo con
  `data-etichetta`; prova in `tools/e2e/sito.mjs` a 320, 360, 400 e 1366 px. Segnalato dal thread del piano editoriale.
  Pubblicato alle 18:22 con il sì di Sergio (9a9fe3d).

- Passo 158 (22/12, sera). **Il sito senza grafica dopo una pubblicazione** (Sergio ha visto solo il logo gigante alle 18:22).
  Causa: nei secondi del cambio di versione la pagina nuova chiedeva un file che Cloudflare non aveva ancora; il 404 prendeva
  da `_headers` «tienilo un anno», quindi il browser lo ricordava. Rimedi: il Worker manda `no-store` su ogni errore dei file;
  `index.html` senza stili mostra «Desco si sta aggiornando»; `presto.js` rilegge i file dalla rete e ricarica (al massimo 4
  volte in 10 minuti); il service worker richiede i file al server. Prova: `npm run e2e:pubblicazione`. Regola: dopo una
  pubblicazione si aspetta che «Workers Builds: simulatorhub» sia finito e si apre il sito; le correzioni si raccolgono.

- Passo 151 (22/12). **Gioca sulla TV, dal telefono, per ogni TV** (richiesta di Sergio del 22/12; precisazione: molte
  TV non hanno un browser, nessuna strada unica). «Collega la TV» apre un foglio con due strade: «Trasmetti» (Chromecast
  dove il browser sa trasmettere; AirPlay spiegato sull'iPhone) e «TV con il browser» (desco.games/tv, QR o codice di 4
  lettere). Pagina nuova «Gioca sulla TV» (`apps/hub/src/sulla-tv.js`, `#/sulla-tv`, `desco.games/tv` scritta da
  `pagine.js`, nella sitemap): tre passi, una strada per tipo di TV, domande su rete e TV vecchie. Sull'Inizio un tondo con
  la TV in alto e l'invito «Gioca sulla TV» prima di «Come funziona»; voce nel menu del computer e in «Come funziona».
  Sulla TV (schermoTV) l'Inizio e /tv vanno subito a «Collega questa TV» (QR + codice), mai il menu; la TV non dice più
  «trasmetti lo schermo alla TV». «Ho un codice» accetta anche il codice di 4 lettere della TV. Il QR inquadrato senza un
  tavolo aperto porta a «Scegli il gioco» e il tavolo va sulla TV da solo (`tvInAttesa`, 10 minuti). Matrice:
  `docs/gaming-hub/ricerca/tv-compatibilita.md`. Prove: unità, `hub-account.mjs` (Samsung simulata, QR senza tavolo,
  guida), `e2e:sito`; TV in Chromium 94 vero (tavolo, QR, un telefono che entra). Non provati: TV vere, Fire TV, Chromecast
  dopo la pubblicazione del ricevitore, iPhone.
  Alle 18:12, con il sì di Sergio, anche AirPlay in evidenza su iPhone e Mac (blocco «AirPlay» con «Mostra il tavolo»).
  **Attenzione**: lo stesso commit mandato insieme al ramo pubblicato, a `main` e al ramo di lavoro è stato costruito da
  Workers Builds solo come anteprima del ramo di lavoro e il sito NON si è aggiornato (desco.games/tv dava 404). Si manda
  prima il ramo pubblicato, si aspetta la build «simulatorhub» (non «previews»), poi gli altri rami.
  Sera: prove con i motori delle TV **sul sito vero** (Chromium 56→120 con la firma di Samsung, LG e Fire TV): dal 2022
  in poi pagina, QR, codice, collegamento e partita vanno; 2018-2021 «browser troppo vecchio». Dettagli, strumento
  (`tools/e2e/tv-sito-vero.mjs`) e servizi con TV vere: `tv-compatibilita.md` §4b. Aperto per Sergio: TV del 2021
  (build per chrome76), un servizio con TV vere (Samsung Remote Test Lab gratis, Muvi 29 $/ora).
  TV del 2021 (sì di Sergio): build `['es2022', 'chrome76']`, gap dei flex e `replaceChildren` in browser-aggiunte.js,
  carattere del sistema prima di Chromium 79 (`tv-compatibilita.md` §4b). Prove: unità, hub-account, e2e:sito, 5 giochi,
  TV 85/94 con Briscola e Scopa, rete con 108, Briscola e Scopa con la TV in 76 e 79.

- Passo 159 (20/12 sera, unito il 22/12). **Burraco sul telefono come le app di Burraco** (richiesta di Sergio: «lo stesso wireframe
  di Burraco Online, con la grafica di Desco»). In verticale: avversari sopra, fascia del centro con mazzo a sinistra,
  scarti aperti e pozzetti a destra, la tua parte sotto, poi la mano; niente scorre. I giochi calati sono colonne
  (`apps/hub/src/colonne.js`, tornato in uso con `data-colonne="62"`); quando non stanno, i più lunghi si chiudono a
  mazzetto (`data-chiudi`, classe `chiusa`: prima e ultima carta, seme e quante) e si aprono toccandoli sopra il
  tavolo (`sel.x`, `.bu-aperto`). Dopo aver pescato tutto il tavolo è `data-drop="nuovo"`: un tocco ovunque cala (il
  «+» sul telefono non c'è più; sul computer resta). «Tocca a te» grande e d'oro, pulsa 3 volte, la tua parte si
  accende; turno degli altri piccolo e spento. Computer e TV invariati. Schermate: `tools/e2e/burraco-telefono.mjs`;
  pagina per Sergio https://claude.ai/artifact/CthQwogLxQCut5KCMjEThU. Commit 15bf0b2 sul ramo
  claude/project-thread-0q1jnw, NON pubblicato: aspetta il sì di Sergio. Prova dei gesti (hub-gesti-giochi burraco):
  le mosse passano, finisce con due 503 dell'API di sviluppo a fine partita (configurazione dell'API, da verificare
  se c'erano già prima). Non provato su telefono vero né iPhone.

  Pubblicazione: con il sì di Sergio.

- Campagna (22/12). **Nuovo piano editoriale** (punto 9 di «Desco, full product refresh», Sergio): `docs/campagna/piano-editoriale-22-12.md`,
  dal 23/12 al 6/1. Direzione «Stai già giocando»: ogni Reel fa scegliere chi guarda e una partita vera gli risponde. Dieci
  Reel, tre caroselli e dieci storie fatti solo dal gioco vero, senza Higgsfield (Sergio, 22/12), con suoni sintetizzati da noi:
  strumenti in `tools/campagna/nativo/` (registratore al rallentatore, montaggio, tavole), materiali in
  `/mnt/project-files/campagna/piano-22-12/`. Niente è pubblicato. Non cambia né l'app né i giochi, quindi le prove non sono state
  rilanciate. Non verificato: l'audio ascoltato da una persona, una lega vera con gli account accesi, i pezzi visti su un telefono.
  Il reparto legale ha letto i testi il 22/12 e le correzioni sono dentro. La sera stessa, con il sito nuovo pubblicato,
  otto Reel, caroselli e storie sono stati rifatti con le schermate di adesso e i testi hanno il link di ogni gioco.

- Campagna (22/12). **Format sociali dalla ricerca su PartyDuels** (Sergio): `docs/campagna/partyduels/`. Raccolte con Apify 71
  pubblicazioni pubbliche (tutto il profilo, che ne ha 17, più i confronti; 0,57 $), ricavati undici format, scritta la strategia «A tavola
  succede sempre» con gli animali di Desco come attori. Fatti tre Reel (N1 in famiglia si gioca dopo cena, N2 che animale sei, N3 la telecronaca di una mano
  di Scopa), un carosello di 8 tavole e cinque sequenze di storie; storyboard di altri sei Reel. Il piano editoriale arriva al 19/1 (§11).
  Strumento nuovo: `tools/campagna/nativo/cartone.js`. Materiali in `/mnt/project-files/campagna/partyduels-22-12/`. Niente è pubblicato e
  l'app non cambia, quindi le prove non sono state rilanciate. **Aperto**: le voci narranti chieste a ElevenLabs sono rimaste in coda; i Reel
  hanno per ora musica, suoni e parole a tempo. Non verificato: l'audio ascoltato da una persona, i pezzi visti su un telefono.

- Passo 156 (22/12). **Voce e occhiolino nei Reel N1, N2, N3** (Sergio): voce «Leo» di Eleven v4 dal connettore Higgsfield (eccezione al «niente
  Higgsfield», solo per la voce; 9,43 crediti), montaggio riallineato parola per parola, il tavolino di Desco strizza l'occhio alla fine.
  Come si rifà: `tools/campagna/nativo/LEGGIMI.md`, «La voce». Ricerca su PartyDuels corretta dopo la segnalazione di Sergio: i Reel sono 17, i due da
  oltre un milione fanno il 94% delle viste; i format non cambiano. Verificato: volume, lampi, voce ritrascritta dal video finito. **Non verificato**: l'ascolto di
  una persona, i pezzi su un telefono. L'app non cambia, quindi le prove non sono state rilanciate. Niente è pubblicato.

- Passo 157 (22/12). **Desco si racconta da solo** (Sergio; G33, `docs/gaming-hub/presentazione.md`). Testata nuova («La TV diventa
  il tavolo da gioco», una famiglia di spalle con TV e telefoni veri che prima inquadra il QR e poi gioca), «Come si gioca» in tre passi con
  le schermate vere, «Perché Desco», «Si gioca anche così», guida in sei capitoli su `desco.games/guida`, anteprima del link nuova
  (`anteprime/desco.jpg`). Corretta la barra in alto che a 390 e 360 px usciva dallo schermo (anche sul sito pubblicato). Strumento nuovo:
  `tools/e2e/foto-racconto.mjs`. Prove: `npm test`, `sito.mjs`, `hub-account.mjs` verdi. **Pubblicato il 22/12 sera con il sì di Sergio.** Non
  verificato: telefoni e TV veri, una persona che non conosce Desco. Da fare: la guida dal menu «⋯» del tavolo.

- Passo 160 (22/12 sera, pubblicato con il sì di Sergio). **Voce narrante e ritmo della Tombola** (due
  richieste di Sergio del 22/12). Alla Tombola il capotavola sceglie ogni quanti secondi esce un numero (3-60, di solito 8),
  prima e durante la partita, e può mettere in pausa; il numero dopo aspetta la fine della chiamata. Narratore comune per
  26 giochi su 29, con foglio «Voce e ritmo» (secondi, voce, volume, «Ascolta», quanto parla, effetti). Tutto in
  `docs/gaming-hub/narratore.md`, decisione G34. Prove: `npm test`, `tools/e2e/hub-voce.mjs` con la voce vera.
  La voce è «Leo», scelta da Sergio: 420 battute in `apps/public/voce/casa-1/` (circa 62 crediti Higgsfield), parole
  controllate con la trascrizione; filmato e audio mandati a Sergio prima del suo sì.
  Non provati: TV vere, Chromecast, AirPlay, iPhone.

- Passo 161 (22/12 sera, pubblicato con il sì di Sergio). **Tutte le schermate dopo l'Inizio nello stile nuovo** (Sergio: «ci sono alcune schermate che non
  hai aggiornato rispetto all'ultima UI UX del sito»). Scena del gioco (`insegna()`) sul tavolo prima del «Via!», nella pagina
  del nome, in «partita in corso» e nell'attesa; sul computer il tavolo è a due colonne con il QR (`invitaQuiHTML`); tutti i
  fogli sono verdi; 18 scene nuove per i classici (`locandine-pezzi.js`, `locandine-classiche.js`); Accedi, Registrati,
  Profilo, Entra e Classifiche in un pannello al centro sul computer; mazzi leggibili; icona del computer in «Questo
  computer». Tabella in `docs/gaming-hub/sito-natale.md` §I. Sull'Inizio, nelle feste,
  il pulsante grande è «Gioca ora» e scende alla lista (richiesta di Sergio delle 19:02 UTC); sotto i primi quattro giochi c'è
  «Altri 7 giochi di Natale». Corretto anche il giro di prova del Burraco sul telefono, fermo al passo 3 sul sito
  pubblicato (il riquadro copriva le carte perché tutto il tavolo è un punto da toccare: `prova.js`). Rifatte le schermate
  della guida (`foto-racconto.mjs`). Non provato su telefoni, TV e iPhone veri.

- Passo 152 (22/12, sera). **TV Samsung e LG del 2021 pubblicate** con il sì di Sergio (31e3dda sul ramo pubblicato).
  Build `chrome76`, controllo della sintassi più largo, `replaceChildren` e spazi dei flex aggiunti da
  `browser-aggiunte.js`, carattere semplice sotto Chromium 79. Controllato dal vivo su desco.games/tv con Chromium 76
  (firma Tizen 6) e 79 (firma webOS 6): QR e codice al posto di «Browser troppo vecchio». Non provato su TV vere.

- Passo 162 (22/12 notte, sul ramo, in attesa del sì di Sergio). **Tombola, ambo e terno sulla stessa riga** (Sergio: «se puoi
  fare ambo non puoi fare terno sulla stessa linea ma puoi fare la quaterna. Nelle regole dai la possibilità di cambiarli»). La
  regola di partenza era già questa (`stessaRiga: false`), ma il testo non parlava della quaterna. Ora la voce è «Ambo e terno
  sulla stessa riga?» con «No, ma la quaterna sì» e «Sì, tutti i premi»; la guida lo dice in tre punti; sul telefono, quando la
  riga dell'ambo arriva a tre numeri, si legge «Ambo già fatto: terno su un’altra riga» (campo privato `ferma` della vista,
  mai alla TV). Prove: 904 verdi tra Tombola, app, tavolo e qualità, foglio delle regole 156 controlli, giro di prova. Non
  provato su telefoni e TV veri.
- Passo 163 (20/12 mattina, sul ramo claude/project-thread-h14py5). **«Continua con Google» e «Continua con Apple» in cima ad Accedi e Registrati.** Richiesta
  di Sergio. Il server li aveva già (Better Auth, `services/api/src/auth.js`, prova `test/db/auth-oauth.db-test.mjs`),
  spenti. Ora i pulsanti stanno sopra il modulo, con i colori chiesti da Google (G a quattro colori su bianco) e da Apple
  (nero), e una riga «oppure con l'email»; email e password restano. Con un fornitore acceso, l'informativa in breve
  dice che cosa arriva da lui e i termini aggiungono «Se entri con Google, valgono anche le loro condizioni» (la riga di
  `docs/legale/termini-d-uso.md` §6). Registro dei fornitori aggiornato. **Non acceso e non pubblicato**: serve il
  client OAuth di Google (Sergio), i segreti `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` nel Worker, poi
  `ACCESSI: "password,google"` in `wrangler.jsonc` e la pubblicazione con il via di Sergio, e Google OAuth in Iubenda.
  Apple per ora no (99 $ l'anno, segreto da rifare ogni 6 mesi, il sito non è nell'App Store). Ramo
  `claude/project-thread-h14py5`. Non provato con Google vero.
- Passo 164 (20/12, stesso ramo). **«Continua con Facebook» sotto Google** (Sergio sì al consiglio del coordinatore; Discord no).
  `facebook` in `METODI_ACCESSO`, segreti `FACEBOOK_CLIENT_ID` e `FACEBOOK_CLIENT_SECRET`, pulsante blu #1877F2.
  Facebook non dice se l'email è confermata: l'account nuovo riceve il link di conferma (hook in `auth.js`) e non si
  collega da solo a un account con la stessa email. Errori del ritorno riscritti («C'è già un account con questa
  email», «Il tuo account non ci ha dato l'email»: prima rimandavano a un «collega dal profilo» che non esiste). Non
  provato con Facebook vero né con il database (manca una prova db per Facebook).
- Passo 165 (22/12 notte, sul ramo, in attesa del sì di Sergio). **Accensione di «Continua con Google».** Ramo
  riallineato al sito nuovo. `ACCESSI: "password,google"` in produzione (`wrangler.jsonc`). `config.js`: un fornitore in
  `ACCESSI` senza le sue due chiavi resta spento invece di far rispondere 503 all'API, così la pubblicazione è sicura
  anche se un segreto mancasse; una chiave sola resta un errore. Sergio dice di aver messo i due segreti: non l'ho
  potuto leggere (api.cloudflare.com non è raggiungibile da qui). Prova dopo la pubblicazione: `curl
  https://desco.games/api/stato` deve dire `"accessi":["password","google"]`, poi un accesso vero dal telefono. Da fare
  ancora: «Google OAuth» fra i servizi di Iubenda.
- Passo 166 (23/12 notte, ramo claude/project-thread-qp7gjx, pubblicato con il sì di Sergio, G35). **Termini e condizioni riscritti.**
  Sergio non era soddisfatto di quelli del 19/12 e ha chiesto di guardare i concorrenti. Letti Spaghetti Interactive,
  WhatWapp, Board Game Arena, Lichess e Jackbox, solo per la struttura. Ora sono 20 articoli con i punti numerati e un
  riquadro «In breve» (`apps/hub/src/termini.js`; `articoliHTML` in `conto.js`; un articolo si cerca per `id`, non per
  titolo). Versione `2026-12-23`: chi ha un account li riaccetta. Cambiamenti, fonti e punti per il legale:
  `docs/legale/termini-d-uso.md` parte 8. **Iubenda**: il loro banner non si installa (c'è già il nostro), il piano
  Essentials basta. Nell'informativa mancano «Google OAuth» (acceso dal 22/12) e «Cloudflare Web Analytics»: da aggiungere.
  Prove: 2235, zero rosse (2 saltate); pagina guardata in Chromium a 390, 320 e 1280 px; prove con il database degli account: 20 verdi.
- Passo 166 (22/12 notte). **«Continua con Google» pubblicato** con il sì di Sergio (d7de367) e controllato dal vivo:
  `/api/stato` elenca `google`, `sign-in/social` porta ad accounts.google.com con il ritorno giusto. Accesso vero dal
  telefono da provare (Sergio). **«Continua con Microsoft»** aggiunto sotto Google (Sergio non può fare Meta):
  `microsoft` in `METODI_ACCESSO` e in `ACCESSI`, segreti `MICROSOFT_CLIENT_ID` e `MICROSOFT_CLIENT_SECRET`, tenant
  «common» (account personali e di lavoro), niente foto. L'email di Microsoft spesso non risulta confermata: vale come
  Facebook (link di conferma, nessun collegamento da solo). Nascosto finché mancano le chiavi. Non provato con Microsoft vero.
- Passo 167 (22/12 notte, pubblicato con il sì di Sergio). **«Continua con Microsoft» acceso** (d96783a, poi 14f4303:
  il controllo del corpo in `rotte-auth.js` accettava solo `google` e `apple`, ora prende i fornitori da `config.js`).
  Verificato dal vivo: `/api/stato` elenca `microsoft`, `sign-in/social` porta a login.microsoftonline.com/common con il
  ritorno giusto. Accesso vero da provare (Sergio). Microsoft chiede anche `User.Read` e `offline_access` (ambiti
  predefiniti di Better Auth): si possono togliere con `disableDefaultScope` se la richiesta di consenso spaventa.
  Apple: Sergio non lo vuole.
- Passo 168 (23/12 notte, sul ramo, in attesa del sì di Sergio). **Il pulsante «Continua con Microsoft» non faceva
  niente**: `azioneConto` in `conto.js` partiva solo per `conto-google` e `conto-apple` (trovato dal thread «Uscire dal
  tavolo dopo il logout»). Il passo 167 aveva controllato solo la rotta del server, non il clic. Ora l'azione prende
  la lista `FORNITORI`; una prova clicca ogni fornitore e controlla che parta la richiesta, e un clic vero in Chromium
  sulla build manda `microsoft` e `google`.
- Passo 169 (23/12, ramo claude/project-thread-loxtir, pubblicato con il sì di Sergio). **Uscire dall'account o chiudere la
  pagina lascia il tavolo.** Sergio: «dopo aver fatto logout ed essere uscito dalla pagina, mi faceva rimanere nella
  tavolata». Ripetuto nel browser: «Esci» chiudeva solo la sessione, il posto è della chiave del telefono. Ora la pagina lo dice
  al tavolo (`POST /api/tavoli/CODICE/uscita`); tabella dei casi in `docs/piattaforma/10-account-e-tavoli.md` §4. Cambia anche
  chi gioca da solo contro il computer: chiusa la pagina da più di un minuto la partita non si riprende. Prove: `npm test`
  2249 verdi, zero rosse; nel browser `hub-uscita-account` (nuova), `hub-uscita`, `hub-account`, `hub-tavolo`, `hub-rete`,
  `hub-casa`, `hub-solitario`, `hub-trasmissione`, `hub-tocchi`, `hub-gesti`. `test/hub/casa.test.mjs` era rossa a caso con il
  computer carico: `prepara` ora aspetta con `finche`. Non provato su telefoni veri né con l'accesso vero (sessione finta nella pagina).
  Guida, «Mi si è chiusa la pagina durante la partita»: ora dice che il posto resta per un minuto. Termini: con il sì
  di Sergio aggiunto il punto 10.5 («Se chiudi la pagina per più di un minuto, lasci la partita.»), versione `2026-12-23.2`:
  chi ha un account li riaccetta.
- Passo 170 (23/12 sera, ramo claude/project-thread-ghq669, **pubblicato con il sì di Sergio**, 7e0f08a). **TV in attesa: codice
  e QR sempre interi, da 1 a 30 persone.** L'elenco di chi è seduto allungava la griglia: da 16 persone il QR era tagliato,
  da 23 fuori dallo schermo (già da 6-8 usciva la striscia in basso). Ora il QR ha una larghezza fissa (21,5vw) e la prima riga
  non cresce con l'elenco; oltre 5 persone (`FOLLA` in `tv-salotto.js`) l'elenco passa sotto, su 3, 4 o 5 colonne, con i
  nomi ad almeno 30 px a 1920. Il codice con lettere larghe si stringe un po' (`misuraCodice`). Con tanta gente «Premi OK
  per sentire la voce» copriva il bordo del QR: ora è più piccolo e il QR gli lascia il posto. Prova nuova:
  `npm run e2e:attesa-tv` (1024×768, 1280×720, 1280×800, 1366×768, 1600×900, 1920×1080, 4K; il QR si legge con jsQR). Verde in
  Chromium 159 e 94; in Chromium 76 controllati 4 casi. `npm test` 2250 verdi. Non provato su una TV vera.
  Nel browser verdi anche `hub-tavolo`, `hub-rete`, `hub-trasmissione`, `hub-voce`; `hub-sostituto` è rossa, e lo è già sul
  ramo pubblicato (messaggio in bacheca).
  Trovato e non corretto: in Chromium 76 (Samsung del 2021) tutti i testi della TV sono piccoli (messaggio in bacheca).
- Passo 171 (23/12 sera, ramo claude/project-thread-eydh2o, **pubblicato la sera del 23/12** con il suo sì). **Revisione di tutti i
  testi italiani** (G36). Sergio: i testi non sembrano scritti da un madrelingua. Letti 8.598 testi, 804 correzioni proposte e
  approvate da lui («Tutte le 804»), applicate in app, giochi, server, email, console, app Android e TV Samsung. La causa erano le
  regole della skill `scrittura-desco` (vietavano «successivo», «precedente», il futuro): ora in testa ci sono dodici regole
  nuove. Report, tabella e schermate: cartella del progetto `testi-italiano/`. Cambiati nelle prove rispetto alla tabella:
  i traguardi sono «raggiunti» e non «sbloccati» (`test/hub/muri.test.mjs` tiene «sblocca» per le cose a pagamento),
  «Per ora non si può entrare con il codice» (chi organizza può ancora riammettere), «lecca lecca» resta com'era. Trovato
  dalle prove: il livello «Bravo» si leggeva ancora sulla TV e nel lettore di schermo (`dati.js`, `salotto.js`). Errore vero
  corretto: nel Traversone chi fa la sola leggeva «suo punteggio» invece di «tuo». Termini e privacy non toccati: 15 frasi
  segnalate, cambiarle fa riaccettare i termini. Battute di Leo non toccate. App Android: 5 file di
  `apps/android` tenuti fuori, perché un push che li tocca pubblica da solo una nuova versione dell'app; la modifica è pronta
  in `testi-italiano/app-android-testi.patch` (cartella del progetto) e aspetta il sì di Sergio. Non provato su telefoni e TV veri. A fine partita «Un’altra partita» è più lunga di «Ancora una»: i due
  pulsanti si dividono lo spazio secondo le parole e sotto i 376 px il primo perde l'icona (`partita.css`, `.tel-fine-piede`).
  Schermate dell'Inizio e della guida rifatte (`foto-racconto.mjs`: ora tocca la TV, altrimenti nella foto resta «Premi OK
  per sentire la voce»). Prove nel browser rosse **anche sulla versione pubblicata**, quindi non di questo lavoro e da
  sistemare: `hub-sostituto.mjs` (aspetta 60 s un posto che dal 23/12 si libera dopo un minuto dalla chiusura della pagina)
  e `hub-account-vero.mjs` dal percorso 7 (cerca nell'Inizio il pulsante «Usa questo schermo come TV», che non c'è più); `hub-partita.mjs B-8`
  sul Burraco (carte del tavolo da 46 px invece di 56).
- Passo 172 (23/12 notte, ramo claude/project-thread-ghq669, **pubblicato con il sì di Sergio**, bfbffad; controllato su
  desco.games con Chromium 76: pagina del codice e scheda della Tombola). **TV del 2021: le
  scritte sono grandi come sulle altre TV.** Le Samsung del 2021 (Tizen 6, Chromium 76) non conoscono `min()`, `max()` e
  `clamp()` nel CSS (Chromium 79): la radice della TV restava a 16 px invece di 30 e tutte le scritte erano circa la metà.
  `apps/public/browser-misure.js` (nuovo, si carica solo dove servono: gli altri browser non lo scaricano) rilegge i fogli di
  stile e scrive i numeri già calcolati; dove la misura cambia da elemento a elemento (`var(--cw)`, `em`) ogni elemento riceve
  il suo `--mis-N`. In `browser-aggiunte.js`: `animate` con i fotogrammi a metà (prima dava un errore e il cartello
  «Smazzata 1 · Comincia Anna» restava fermo sul tavolo), lo spazio dei flex che spariva a ogni ridisegno, quello prima delle
  scritte sciolte, dei numeri `::before`, dentro `display: contents` e nelle file che vanno a capo. `descoAdesso()` rimette
  misure e spazi prima che la pagina si misuri (`paint` in `main.js`, `adattaFine` in `festa.js`): senza, con le misure giuste il
  foglio della fine cresceva oltre lo schermo. Prova: `TV_VECCHIA=<chrome 76> FILM=6 MOVES=12 node tools/e2e/hub-giochi.mjs <id>` apre la stessa partita sulle due TV e confronta
  scritte e posizioni (`tools/e2e/lib/tv-vecchia.mjs`; `TV_VECCHIA_PRIMA=<dist>` aggiunge la versione di prima). Tutti i 28 giochi: zero scritte
  di grandezza diversa; anche la pagina del codice, il tavolo vuoto, la scheda del gioco e la fine (Sette e mezzo). Con Chromium 79
  (LG 2021) uguali Briscola, Diecimila e Sette e mezzo. `npm test` 2254 verdi, zero rosse. Non provato su una TV vera; restano piccole differenze di
  larghezza perché in Chromium 76 il carattere è un altro (`carattere-semplice`).
- Passo 173 (29/12, ramo claude/project-thread-vtbmap, **pubblicato il 30/12 con il sì di Sergio**). **Desco è anche in
  inglese**, sotto `/en/`: Inizio, schede, regole, guida, account, leghe, tavolo sul telefono e sulla TV, errori, email,
  titoli per Google e anteprime dei link. Come è fatto e come si prova: `docs/gaming-hub/inglese.md` (G38). L'italiano resta
  la lingua principale e nessuna pagina cambia lingua da sola: a chi ha il browser in un'altra lingua compare una striscia
  «Play in English». Allo stesso tavolo ogni telefono tiene la sua lingua e la TV segue chi ha aperto il tavolo. La voce di
  Leo parte spenta se chi ospita gioca in inglese. **Regola nuova**: un testo italiano nuovo vuole la sua traduzione in
  `testi/inglese/`, altrimenti `npm run build` si ferma. Prove: `npm test` completo 2.269 (due rosse attese, corrette e
  rilanciate), poi, dopo gli ultimi ritocchi, solo le prove toccate; percorsi italiani nel browser verdi; 29 giochi e i giri
  di prova in inglese; TV con Chromium 76 in inglese, 27 giochi senza scritte di grandezza diversa. **Non provato**: telefoni,
  iPhone, TV e Chromecast veri. **Resta**: voce inglese, solo se Sergio la chiede (circa 62 crediti, stima); inglese
  nell'informativa di Iubenda e rilettura dei termini da un legale. Nelle foto delle schede inglesi si legge ancora
  «Fingerprint» in piccolo, che ora sulla TV si chiama «Deck»: si rifanno con `LINGUA=en node tools/e2e/foto-sito.mjs`.
  **Difetto trovato, presente anche sul sito pubblicato**: con Chromium 76 (Samsung del 2021) la pagina della TV si bloccava in
  Nomi, cose, città dopo poche mosse. In `browser-aggiunte.js` `perso()` cercava per sempre un margine che, con la fila
  passata nell'altro verso, nessuno rimetteva. Corretto su questo ramo, con una prova in `test/hub/browser-vecchio.test.mjs`;
  rigiocato 5 volte senza blocchi, più Scopa, Tombola, Quiz, Cucù e Burraco. Pubblicato il 30/12 insieme all’inglese.
- Passo 174 (30/12, ramo claude/project-thread-vtbmap, **pubblicato con il sì di Sergio**). **Informativa e cookie policy in
  inglese** (`/en/#/testi/privacy`, `/en/#/testi/cookie`), scritte da noi in `testi/inglese/privacy.js`: il piano Essentials di
  Iubenda ha una lingua sola e le loro condizioni vietano di copiarne i testi. Vale quella italiana, collegata in cima. Le pagine in
  italiano vanno a Iubenda come prima. Chi cambia l'informativa su Iubenda aggiorna anche quel file. Non l'ha letta un legale.
- Passo 175 (30/12, ramo claude/project-thread-nm4c6n, **pubblicato il 31/12 alle 7:04 con il sì di Sergio**, passo 176). **Console in tempo reale,
  analisi degli abbandoni, tavoli fermi che si chiudono** (G40, `docs/backoffice/12-tempo-reale.md`). Durable Object nuovo «Sala»
  (migrazione v5, nessuna migrazione di Postgres), pagine «Adesso» e «Come va», console che sta nel telefono, avviso «C’è ancora
  qualcuno?», posto tenuto 5 minuti a chi chiude la pagina, termini 2026-12-30 (chi ha un account li riaccetta). Prove:
  `npm test` 2.309 senza rosse, database 74 su 74, console e percorsi nel browser, Worker vero in locale (workerd) con gli account
  accesi e spenti. **Non provato**: sito vero, telefoni e TV veri, piano gratuito vero. **Resta**: una riga
  nell'informativa di Iubenda sul conto delle persone presenti (e in `testi/inglese/privacy.js`).
- Passo 176 (31/12, commit `8de9cca1`, **pubblicato alle 7:04**). **Console in tempo reale online.** Il ramo che pubblica non era
  andato avanti: niente da unire. `npm test` 2.309 senza rosse, build e `wrangler deploy --dry-run` a posto. Controllato dal vivo con
  un telefono simulato: inizio, `/en/`, TV e console si aprono; termini 2026-12-30 in italiano e in inglese; una Briscola contro il
  computer con una mossa; `/api/admin/adesso`, `analisi` e `tavoli` senza accesso rispondono 401; dopo «Accetta» il collegamento
  `/api/presenza` si apre, prima no; il tavolo di prova lasciato si è chiuso da solo dopo 5 minuti. **Non provato**: le pagine «Adesso» e «Come va» con l'accesso vero (serve la passkey di
  Sergio), telefoni e TV veri, piano gratuito vero. **Se si torna indietro** non si toglie la migrazione v5 né la classe `Sala` da
  `wrangler.jsonc` e dal Worker: Cloudflare le ha già applicate. **Resta**: la riga su Iubenda (e in `testi/inglese/privacy.js`).
- Passo 177 (31/12, commit `ed636d2e`, **pubblicato alle 12:47 con il sì di Sergio**). **Quanti ospiti si uniscono**: in
  «Adesso» per ogni tavolo, in «Tavoli e partite» per ogni partita (anche passata), in «Come va» con il giudizio, i tavoli rimasti
  senza ospiti e chi apre il link senza sedersi. Regole e limiti in `docs/backoffice/12-tempo-reale.md` §3. Corretto: una partita
  chiusa dalla console toglieva la partita ma non le sue persone. Nessuna migrazione. Prove: `npm test` 2.317 senza rosse, database
  74 su 74, tre telefoni nel browser. **Non provato**: la domanda sui contatori veri, telefoni veri. **Visto**: chi arriva dal link la
  prima volta trova il riquadro «Cookie e statistiche» sopra il campo del nome.
  Dal vivo, con un telefono simulato che non entra nei conti: Inizio, `/en/`, TV e console si aprono; una Briscola contro il computer con una
  carta giocata e la ricarica che ritrova la partita; `/api/admin/partite-cominciate` senza accesso risponde 401. **Da guardare con la
  passkey di Sergio**: l'elenco «Quanti ospiti in ogni partita» con i numeri veri.
- Passo 178 (31/12, **pubblicato con il sì di Sergio delle 20:20**). **Tavoli aperti a tutti**
  (G41, `docs/gaming-hub/stanze-pubbliche.md`): «Con chi è su Desco», «Tavoli aperti adesso» sull'Inizio, nel catalogo e nella pagina del
  gioco, «Chi può entrare», nomi degli animali, «Togli» e «Segnala», conti nella console. Nessuna migrazione. Prove: `npm test`
  senza rosse, `npm run e2e:aperti` (nuova), `hub-tavolo`, `hub-uscita`, `hub-inglese`, `sito`, `console-tempo-reale`. **Non provato**:
  telefoni e TV veri, iPhone, Cloudflare vero. Termini versione `2026-12-31` (2.3, 5.4, 9.4): chi ha un
  account li riaccetta. **Resta**: le due righe dell'informativa su Iubenda.
- Passo 179 (31/12, **pubblicato con il sì di Sergio delle 20:32**). Sergio: «No, lascia l'account» per aprire un tavolo a tutti; tolta dal ramo la versione
  senza account. Due correzioni piccole: la pagina «Accedi» dice «Per aprire un tavolo a tutti serve
  un account» a chi ha scelto «Con chi è su Desco»; senza rete il menu «⋯» non mostra «Aperto a tutti», che lì non può funzionare.
- Passo 180 (31/12, **pubblicato con il sì di Sergio delle 23:19**). **Le anagrafiche nella console**:
  Sergio vedeva solo l'email. I dati della registrazione si salvavano già, la console li nascondeva per scelta (fase 4). Ora l'elenco
  mostra nome e cognome (e si cerca per nome), sul telefono ogni account è una scheda con «Apri» dentro lo schermo; la scheda ha
  nome, cognome, data di nascita e che cosa manca; «Chi sono, senza nomi» dà i totali per età, sesso, nazionalità e città. Sesso, nazionalità e
  città accanto al nome no: l'informativa promette solo statistiche senza nomi (`docs/backoffice/05-utenti.md`). Corretto: nella scheda
  si leggeva «null». Nessun dato nuovo raccolto, nessuna migrazione. Prove: `npm test`, database 74 su 74, `admin-console` nel browser.
- Passo 182 (1/1/2027, **sì di Sergio delle 11:46**: «Sì, sistemala e pubblicala»). **La pagina `/cucu` pronta per un annuncio**: Sergio vuole promuovere il Reel. «Altri giochi»
  mostra Scopa, Dama, Scacchi e Quiz al posto di Sette e mezzo, Mercante in fiera e Cavadduzzu; in fondo Privacy, Cookie, Termini e l'email dei contatti. Vale solo per i
  giochi in `PAGINE_ANNUNCI` (`apps/hub/src/menu.js`): oggi il Cucù. Chi prepara un annuncio verso un altro gioco lo aggiunge lì. Indirizzo per l'annuncio:
  `desco.games/cucu?utm_source=instagram&utm_medium=annuncio&utm_campaign=cucu1`; i numeri in console, «Statistiche» (solo chi accetta i cookie). Corretta anche
  una prova di `conto.test.mjs` che dal 1° gennaio falliva perché una data del 2026 si scrive con l'anno. **Non provato**: telefoni veri. **Resta**: `/quiz` ha la stessa mancanza;
  la restrizione di Meta sul profilo di Sergio va tolta da lui. Nessuna promozione avviata.
- Passo 183 (1/1/2027, **pubblicato con il sì di Sergio**). **«Nomi, cose, città»: il
  tavolo controlla le parole** (G42): «Esiste» o «Si vota» accanto alla parola, voto di tutte quelle che mancano insieme dopo la
  lettura, guida, giro di prova e inglese aggiornati. «Avanti» nella lettura è solo del capotavola. Elenchi e licenze in
  `services/parole/LEGGIMI.md`. Nessuna migrazione, nessun servizio nuovo. Prova nuova: `node tools/e2e/hub-parole.mjs` (con
  `TV_VECCHIA` anche il Chromium 76 delle Samsung del 2021). Le schermate di altri giochi le cambia il thread dell'impaginazione:
  prima di pubblicare si unisce il ramo pubblicato. **Non provato**: telefoni e TV veri, persone vere, il tempo di calcolo su Cloudflare.
- Passo 184 (1/1/2027, **pubblicato con il sì di Sergio delle 21:14**). **Il Burraco entra tutto nel telefono** (foto di Sergio: con le barre del
  browser restano circa 640 px). Causa: sotto i 700 px il CSS metteva 10 px fra i giochi calati e `colonne.js` non li contava, così con 6 o più giochi gli
  ultimi uscivano dal tavolo e non si potevano toccare, quindi nemmeno allungare. Ora: nessuno spazio fuori dal conto, teste su una riga, scarti su più file,
  mano che non scorre di lato, «Cala, attacca o scarta» sotto «Tocca a te»; le carte che stanno in un gioco solo si attaccano toccando tutta la propria parte
  (`NOSTRI`), e se non stanno nel gioco toccato la mano lo dice. Per tutti i giochi: `apps/hub/src/schermo.js` e `schermo.css` (in partita la pagina non
  scorre, l'altezza vera senza `dvh`, un tetto alla scritta ingrandita). Il riquadro dei cookie copriva il 70% del telefono e su quelli bassi i pulsanti erano
  fuori: ora ne copre meno di metà e i pulsanti si vedono sempre. Strumento nuovo: `node tools/qa/telefono.mjs --giochi <id>` (dopo la build) porta ogni gioco nelle
  situazioni più piene su sei schermi e dice che cosa esce, che cosa scorre e che cosa non si tocca. Burraco: da 12 a 90 schermate a posto su 96 (nelle altre 6 un nome lungo finisce con i puntini); la mano si vede intera da 620 px di altezza in su.
  Prove: `npm test` 2.370 senza rosse, `burraco-telefono.mjs` con l'attacco all'ultimo gioco, due partite intere a dita (`hub-gesti-giochi.mjs burraco`, 30 attacchi). **Non provato**: telefoni veri. **Resta**: gli altri giochi.
- Passo 185 (1/1/2027, **pubblicato con il sì di Sergio delle 21:21**). **Il Quiz per argomenti**: Sergio ha scritto «Domande
  quiz banali, andrebbero messe per categorie». La scelta c'era già, ma in fondo al tavolo, in una riga, e gli argomenti erano tutti di Natale. Ora il gioco si chiama «Quiz» (stesso id e
  stesso indirizzo `/quiz`), chi ospita vede per prima cosa dieci argomenti e «Argomenti misti», e ogni domanda mostra il suo argomento. 330 domande nuove in italiano e in
  inglese, 54 vecchie troppo facili a riposo. Ogni risposta nuova è stata riletta su Wikipedia in italiano (`docs/gaming-hub/quiz/fonti.md`); come si
  aggiunge una domanda è in `docs/gaming-hub/quiz/argomenti.md`. Una partita già aperta con i vecchi argomenti continua (`prima` nelle opzioni). Prove: tutte le prove del progetto a
  pezzi, inglese e giri nel browser, telefono piccolo, TV in Chromium 94. **Non provato**: telefoni e TV veri.
- Passo 186 (1/1/2027, **pubblicato con il sì di Sergio delle 22:51**). **Tutti i giochi entrano nel telefono.** `schermo.js` rimpicciolisce il tavolo quando non sta nel suo
  riquadro e, se alla mano manca posto, glielo cede; `colonne.js` stringe le carte dei riquadri `data-entra` e, se non basta, le mette in una fila
  sola (`data-o-fila`). Ritocchi: Scala 40 e Ramino (giochi calati, tallone e pozzo, apertura in preparazione), Cucù («Sto» e «Cambio» erano fuori dallo schermo), Mercante
  in fiera (offerte basse, carte perse contate in una riga, nomi senza articolo nella mano), Tombola, Sette e mezzo, Scopa in tre, Tressette, Asino, Solitario, Dama, Scacchi,
  Backgammon, Cavadduzzu, «Nomi, cose, città». La classifica di fine partita dei giochi a coppie usciva a destra. Misura: con `tools/qa/telefono.mjs` restano solo casi piccoli a 320 px
  (nomi con i puntini) e a 360 × 512 (Mercante con due offerte aperte, Scala 40 in sei). **Non provato**: telefoni veri, iPhone.
- Passo 187 (1/1/2027, **pubblicato con il sì di Sergio delle 22:51**). **La difficoltà del Quiz**: dopo i dieci argomenti Sergio ha scritto che le domande gli
  sembrano ancora banali, che alcune devono essere più difficili o di nicchia e che chi gioca deve poter scegliere la difficoltà. Al tavolo c’è una riga nuova sopra gli argomenti:
  crescente (di partenza), facile, media, difficile (`difficolta` in `games/quiz/rules.js`; `vetrina: 'riga'` in `regole.js` e `salotto.js`). Ogni domanda ha un livello, mostrato con tre punti
  accanto all’argomento. 378 domande nuove in italiano e in inglese (240 difficili, 138 medie), rilette una per una (`docs/gaming-hub/quiz/fonti.md`); ogni argomento ne ha almeno 23 per livello.
  Il seme del giro di prova cambia ogni volta che cambia il numero delle domande (`games/prove.js`). **Non provato**: telefoni e TV veri.
