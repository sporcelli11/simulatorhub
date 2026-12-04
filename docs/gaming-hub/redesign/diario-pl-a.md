# Diario del pacchetto PL-A «Fondamenta e hub»

Ramo `redesign/pl-a`, worktree `/home/user/wt-pl-a`. Riferimenti: `00-direzione-creativa.md` §9 (pacchetti, contratti
§9.1, mappa dei file §9.5) e §10 (criteri A-1…A-11), `04-architettura-navigazione.md`, `05-design-system.md`.

## Ripresa (04/12/2026)

Il lavoro dell'agente precedente non era committato: `menu.js` (+316 righe), `store.js`, `icons.js`,
`games/catalog.js`, e i file nuovi `regole.js` e `games/guide.js`. Giudizio: coerente con il piano (A1-A3, A7, parte
di A11-A15) e tenuto. Correzioni:

- `guide.js`: commenti con parole di denaro tolti (A-9); Burraco con il semipulito come lo definisce PL-C («con la
  matta, ma con almeno sette carte di fila senza matta», pulito 200, semipulito 150, sporco 100); Scopone «10 a testa,
  tavola vuota (scopone scientifico)», con la variante «9 a testa e 4 in tavola»; Scala 40, lo scarto che si attacca.
- `regole.js`: `opzioniHTML` legge le condizioni `when.options` sulle scelte complete (predefinite + scelte), non
  solo su quelle cambiate (sulla pagina del computer si vedevano opzioni sbagliate).
- `menu.js`: la pagina della scheda usava la classe `.scheda`, già del vecchio dialogo: ora `.scheda-gioco`.
- `main.js` importava `festive` e `WORLDS`, tolti da `menu.js`: la build era rotta. Riscritto `main.js`.

## Passi e commit

### 1 · `679ff00` A1-A8: inizio = catalogo, Classici prima, computer, esci e «⋯», regole, chi arriva tardi

File: `games/catalog.js`, `games/guide.js`, `apps/hub/src/{regole,store,icons,menu,main,menu-tavolo,salotto,cast}.js`,
`apps/hub/src/{menu,salotto,base,componenti,trasmissione,tokens,hub}.css`, `apps/hub/index.html`.

- Catalogo: `categoria`, `famiglia`, `ordine`, `tagline`, `giocatori`, `durata`, `difficolta`, `mazzo`,
  `computer: { posti, scelte }`, `emblema`. `giocabili()` = Classici (per `ordine`) poi Natale, in ogni data.
- Inizio = catalogo: bordo a quadretti, logo (stellina d'oro solo nelle feste), motto e ventaglio, «Hai un codice?»,
  «Torna al tavolo» (6 ore), scaffali Classici → benvenuto (prima volta) → Natale (nastrino «È tempo di feste» in
  stagione) → In arrivo → Tre modi → piede «Niente denaro, mai: si gioca per il gusto di giocare.».
- `#/gioco/<id>/computer`: posti (se più scelte), livello Facile/Normale/Bravo, «Regole: classiche · Cambia», nome se
  manca, «Inizia». `follow()` manda `gioco` con le opzioni, `bot` × (posti − 1) con il livello, poi `via`. Ricorda la
  scelta in `tavolata.computer.<id>`.
- Uscita: freccia del salotto e «Lascia il tavolo» chiedono conferma, mandano `esci`, dimenticano il posto e il
  tavolo, tornano a `#/` (con 1,5 s di riserva se il server non risponde). In partita il testo onesto: «Lasci la
  partita?» e il posto resta.
- Menu «⋯» (`menu-tavolo.js`): Regole, TV, Invita, Il tuo mazzo, Conferma la carta (`tavolata.conferma`), Interrompi
  (solo il capotavola in partita), Lascia il tavolo. Gestori `menu-tavolo`, `regole`, `esci` in `main.js`.
- Chi arriva tardi: «Partita in corso» con «Regole di {Gioco}» e «Torna all'inizio»; se il nome manca lo si scrive
  lì. Quando la fase cambia e non è `partita`, il telefono rimanda `ciao` da solo. Con il server di PL-C (seduto a
  `null` dopo `fine`): «Aspetti di sederti: entri alla prossima partita».
- Verifiche: `npm test` 421/421; `npx vite build` ok; screenshot di `#/` a 360×640 e 1920×1080, dicembre e giugno:
  nessun trabocco, Classici prima, a 360×640 il campo del codice e la prima carta (Briscola) entro 640 px.

### 2 · Prove del catalogo e delle regole (A1, A3, A7, A-9)

File: `test/hub/catalogo.test.mjs` (nuovo), `apps/hub/src/regole.js`, questo diario.

- Prove: Classici prima del Natale e Briscola prima (anche dalla pagina d'inizio al 04/12, 15/06 e 05/01), stagione
  delle feste 1/12-6/1, campi del catalogo, guida con 3 passi per gli 11 giochi, posti del computer ammessi dal motore
  (Scopone 4, Cucù 5), niente parole di denaro nel catalogo, nelle guide e nel testo visibile di regole e pillole,
  decisioni dell'utente (semipulito, «10 a testa», «circa 10 minuti»), nomi delle opzioni con valori di riserva.
- La prova ha trovato un errore vero: le etichette di oggi in `sette-e-mezzo/rules.js` e `mercante-in-rete/rules.js`
  («Monete virtuali a testa», «Quota che ognuno versa nel montepremi») arrivavano sullo schermo. `rules.js` non è mio
  (PL-C le ha già riscritte: «Gettoni a testa», «Gettoni che ognuno mette nei premi»): in `regole.js` un'etichetta
  con parole di denaro diventa quella di PL-C. Dopo l'unione con PL-C la rete di sicurezza non scatta più.
- Verifiche: `npm test` 432/432 (11 prove nuove).

### 3 · `hub-tavolo.mjs` sui percorsi nuovi (A3, A4, A6, A7, A10)

File: `tools/e2e/hub-tavolo.mjs`, `apps/hub/src/componenti.css`, `apps/hub/src/salotto.css`, questo diario.

- La prova parte dall'inizio = catalogo (primo scaffale «Classici», prima carta Briscola), passa da `#/giochi/natale`
  e `#/giochi/classici`, scheda, «Gioca con la TV». Nuovi controlli: menu «⋯» del salotto → «Regole di Briscola» con
  le sezioni In breve, Come si gioca, Punti e fine, Varianti, Fonti (A-6); Carla apre il tavolo a partita iniziata,
  vede «Partita in corso» con «Regole di Briscola», freccia e «Torna all'inizio», scrive il nome, e quando Anna torna
  al salotto è seduta in 6 ms senza ricaricare (A-7); Anna, capotavola, lascia il tavolo dalla freccia del salotto
  con la conferma: è su `#/`, Bruno è capotavola con «Dai il via» in 29 ms e «Torna al tavolo» non propone più il
  codice lasciato (A-4); `#/gioco/briscola/computer` con «Bravo» → «Inizia» → mano in 136 ms (A-3 per Briscola).
- Giocare una carta: un tocco, e un secondo solo se la carta resta «scelta» (vale con il doppio tocco di oggi e con
  il tocco singolo di PL-B). Le carte si cercano con `[data-play]`, non con le classi della mano.
- Correzioni viste negli screenshot: nel menu «⋯» le pillole di «Conferma la carta» finivano a destra del titolo
  flottante, fuori dal foglio (ora sotto); nella fascia del salotto la riga di numeri della Tombola usciva dalla
  fascia (ora solo il numero).
- Verifiche: `node tools/e2e/hub-tavolo.mjs` verde; `npm test` 432/432; build ok.

### 4 · `hub-giochi.mjs` sui percorsi nuovi, e A-3 per i 9 giochi con il computer

File: `tools/e2e/hub-giochi.mjs`, questo diario.

- Le azioni del menu «⋯» e dell'uscita (`menu-tavolo`, `regole`, `esci`, `interrompi`, `condividi`, `conferma`…) non
  contano come mosse. Il computer si aggiunge con `[data-act="bot"][data-val="normale"]`. Le carte si giocano con un
  tocco, e con un secondo solo se la carta resta `.scelta`: va bene oggi (doppio tocco) e con il tocco singolo di PL-B.
- Nuovo, per ogni gioco con il computer: `#/gioco/<id>/computer` → «Bravo» → «Inizia»; si misura il tempo fino alla
  partita sul telefono (`.tel-tavolo`) e si legge lo stato del tavolo con una connessione della TV (pacchetto `ws`,
  con l'Origin del server): gioco giusto, posti del catalogo, tutti i computer «bravo», fase `partita`.
- Verifiche: `node tools/e2e/hub-giochi.mjs` 11/11 giochi; da soli 9/9 (Briscola 2 posti, Scopa 2, Burraco 4,
  Scala 40 4, Tressette 4, Scopone 4, Rubamazzo 2, Cucù 5, Sette e mezzo 4; partita sul telefono in 121-160 ms).

### 5 · A13: la TV in attesa

File: `apps/hub/src/tv-salotto.js`, `apps/hub/src/trasmissione.css`, `tools/e2e/hub-tavolo.mjs`,
`tools/e2e/hub-trasmissione.mjs`, questo diario.

- La TV prima della partita: codice grande subito sotto «Siediti al tavolo», tre passi numerati in oro («Inquadra il
  QR, oppure apri … e scrivi il codice», «Scrivi il tuo nome», «{Capotavola} dà il via dal telefono»), QR, fascia del
  gioco nella tinta della famiglia (emblema, nome, giocatori, durata), chi è seduto, e quanti posti mancano
  («Serve ancora 1 giocatore», «Servono ancora 2 giocatori, oppure il computer», «Siete troppi…») o «Pronti».
- Gli stili nuovi stanno in `trasmissione.css` (mio), non in `tv.css` (PL-B): misure in em sulla base di `.tv`.
  «capotavola» accanto al nome sulla TV era a 15 px (la regola `.riga .ruolo` in rem): ora 0,8 em, 24 px a 1920.
- Prove: `hub-tavolo` aspetta la fascia del gioco sulla TV; `hub-trasmissione` aggiunge il computer «normale».
- Verifiche: `hub-tavolo` verde, `hub-trasmissione` verde, `npm test` 432/432, build ok; screenshot della TV a 1920.

### 6 · Unione di `redesign/base` (PL-C) e prova di chi aspetta di sedersi (A8)

- `git merge redesign/base` senza conflitti (PL-C non tocca i miei file). `npm test`: 460 prove, 459 verdi, 1 «todo»
  di PL-C (livelli del Burraco, domanda al supervisore), 0 rosse. Build ok.
- Con il server di PL-C, Carla (arrivata durante la briscola) entra al tavolo appena la partita finisce, senza posto,
  e il telefono mostra «Aspetti di sederti: entri alla prossima partita, quando Anna ridà le carte.»; quando Anna
  torna al salotto è seduta (9 ms). `hub-tavolo` ora lo controlla. Richieste di PL-C: (1) saluto ripetuto da solo
  quando la fase non è `partita` — fatto in `follow()`; (2) etichette come domande, `names`, `help`, `advanced`,
  `when` — lette da `regole.js` con valori di riserva; (3) il capotavola può cambiare — salotto e menu «⋯»
  (Interrompi) leggono `me.capo` a ogni stato (`aggiornaMenuTavolo` a ogni stato ricevuto).

### 7 · A9 e A10: `design-check.mjs` e le correzioni P0 dell'hub

File: `tools/e2e/design-check.mjs` (nuovo), `package.json` (`npm run e2e:design`), questo diario.

- `design-check.mjs` usa `lib/misure.mjs` (non modificato): contrasto WCAG, testo ≥ 13 px sul telefono e ≥ 24 px
  sulla TV, bersagli ≥ 44 × 44, trabocco orizzontale, testi sovrapposti. Pagine: inizio, categoria (Classici e
  Natale), scheda, regole, contro il computer, entra, mazzo, come funziona, nome (chi apre e chi entra), salotto del
  capotavola e dell'ospite, i fogli sopra il salotto (menu «⋯», regole, conferma dell'uscita: senza il controllo
  delle sovrapposizioni, perché la libreria non sa che il foglio copre la pagina sotto), TV in attesa. Misure
  360×640, 412×915, 1366×768, 1920×1080; orologio al 04/12/2026 e al 15/06/2026.
- Scelta dichiarata: la TV in attesa si misura con le soglie della TV a 1920×1080 e con quelle del telefono a
  1366×768 (il computer che fa da tavolo); alle misure di telefono la pagina della TV non si apre e non si misura.
- A9, punto per punto: `#/entra` senza trabocco a 360 (`input` con `min-width: 0`, campo largo quanto il modulo);
  focus per superficie (`--fuoco`: azzurro su carta e nei fogli, bianco sul panno); bersagli ≥ 44 px per `.tel-tv`,
  `summary` (pannelli, «Altre regole», «Mostra il QR qui», «Cambia»), `.link`, «Tutti›», fonti; «Dai il via» spento
  con il perché scritto sotto e collegato con `aria-describedby` («A Scopone si gioca in 4: ora siete 2. Aggiungi
  il computer o aspetta gli altri.»).
- Verifiche (dopo l'unione con PL-C): 108 pagine senza problemi, più i 24 fogli senza problemi. Screenshot guardati:
  inizio a 360×640 e 1920×1080 (dicembre e giugno), scheda a 1920, entra a 360, salotto, menu «⋯», foglio delle
  regole, conferma dell'uscita, partita in corso, aspetta di sederti, contro il computer, TV in attesa.

## Riepilogo al punto fermo del P0 (prima del documento 08)

Stato dopo `ff4d899`, con PL-C unito. Verifiche finali di questo punto: `npm test` 460 (459 verdi, 1 «todo» di PL-C),
build ok, `hub-tavolo` verde, `hub-trasmissione` verde, `hub-giochi` 11/11 e 9/9 da soli, `design-check` 132 pagine
senza problemi.

| Criterio | Stato |
|---|---|
| A-1 Classici primi al 04/12 e al 15/06, niente `tavolata.mondo`, niente rosso pieno | **Fatto**: prova `catalogo.test.mjs` (tre date) e `hub-tavolo`; `#C8362F` non c'è più nell'hub; il Natale ha solo bordo, stellina e nastrino |
| A-2 a 360×640 campo del codice e una carta entro 640 px | **Fatto** (screenshot: codice a 220 px, Briscola a 535 px) |
| A-3 computer per i 9 giochi, entro 5 s, posti giusti, «bravo» | **Fatto**: `hub-giochi`, 118-160 ms |
| A-4 il capotavola lascia dal salotto, Bruno capotavola entro 2 s | **Fatto**: `hub-tavolo`, 29-45 ms |
| A-5 comando ≥ 44 px verso «⋯» o `#/` in ogni fase | **Fatto** per nome, salotto, partita in corso, aspetta (freccia e «⋯» 44×44, `design-check`). **In partita e alla fine dipende da PL-B** (B1/B2 mettono «⋯» nella barra; il mio `main.js` gestisce già `menu-tavolo`, `regole`, `esci`) |
| A-6 foglio delle regole dalla scheda e da «⋯» | **Fatto** dal salotto (`hub-tavolo` controlla le 5 sezioni) e dalla scheda (pagina `#/gioco/<id>/regole`); in partita e alla fine dipende dal pulsante «⋯» di PL-B |
| A-7 Carla a partita iniziata, seduta entro 2 s | **Fatto**: 6-9 ms; con PL-C anche «Aspetti di sederti» alla fine |
| A-8 `design-check` 0 errori | **Fatto**: 132 pagine (TV in attesa misurata a 1366 e 1920, vedi passo 7) |
| A-9 grep delle parole di denaro | **Fatto** su `apps/hub/src` tranne `carte-napoletane.js:4` (commento «monete» del disegno dei semi, file di PL-B: richiesta sotto) |
| A-10 grep dei CSS vietati | **Fatto**: 0 righe |
| A-11 `npm test`, `e2e:hub`, `e2e:giochi` verdi | **Fatto** |

Non verificato: telefono vero, TV vera e Chromecast (L2); iPhone: DA VERIFICARE SU IPHONE.

### Richieste agli altri pacchetti

- **PL-B**: `apps/hub/src/carte-napoletane.js` riga 4, commento con «monete» (il seme dei denari): il controllo A-9
  lo trova. Basta «denari».
- **PL-B**: `cards.css`, `.indici-scelta button` con `min-height: 40px`: sotto i 44 px. Nella pagina «Il tuo mazzo» lo
  correggo da `menu.css` (`.scelta-mazzo .indici-scelta button`), ma la regola giusta sta in `cards.css`.
- **PL-B**: il pulsante «⋯» nella barra di partita e fine (`data-act="menu-tavolo"`) e `data-act="regole"`,
  `data-act="esci"` dove servono: i gestori sono in `main.js`.

### Lavoro fermato per il documento 08 (G8)

A11 («Come giocate?» nella scheda) e A12 (salotto a passi per modo) non si fanno come scritti in 00 §9.2: il modo
si sceglie prima del gioco (08). A13 (TV in attesa) era già fatto (passo 5) e resta.

## Documento 08: il modo prima del gioco (lavoro «A2», 08 §9)

Ripresa del 04/12 dopo la decisione G8 dell'utente. Unito `redesign/base` fino a `39bfb79` (documento 08 e
`table.tv` nel server), `npm test` 462 (461 verdi, 1 «todo» di PL-C). Valori di `tavolata.modo` e di
`tavolata.modo.<CODICE>`: `'tv' | 'telefoni' | 'computer'` (08 §8.2); quelli vecchi `'insieme'` e `'solo'` spariscono.

### A2-1 · S4, S5, S7: l'Inizio con i tre modi, `tavolata.modo`, `#/modo/<modo>`

File: `apps/hub/src/menu.js`, `apps/hub/src/menu.css`, `apps/hub/src/main.js`, `test/hub/catalogo.test.mjs`, questo diario.

- Inizio: logo con il ventaglio piccolo e un motto che non ripete i modi («I giochi di carte di sempre, al tavolo di
  casa.»), «Torna al tavolo» se c'è, «Come giocate?» con tre scelte grandi e la riga di che cosa serve (S5), «Hai un
  codice?», piede con «Come funziona», «Il tuo mazzo», «Tutti i giochi e le regole» e «Niente denaro, mai». Tolti
  dall'Inizio il catalogo, il benvenuto, «Tre modi di giocare» e i collegamenti in testata (R6).
- `#/modo/tv|telefoni|computer`: il modo in testa con «Cambia» (torna all'Inizio), Classici poi Natale (contro il
  computer solo i 9 giochi con il computer), In arrivo in fondo senza azione. Entrare nella rotta scrive
  `tavolata.modo`. Gli scaffali non hanno più «Tutti ›» (R8): le categorie restano raggiungibili da `#/giochi`.
- La scheda torna al catalogo del modo (o a `#/giochi` se il modo non c'è).
- Prove: i Classici primi nel catalogo dei tre modi in tre date; l'Inizio ha i tre modi e niente carte di gioco;
  contro il computer 9 giochi.
- Verifiche: `npm test` 464 (463 verdi, 1 «todo»), build ok, screenshot a 360×640 e 1920×1080 dell'Inizio e del
  catalogo del computer. `hub-tavolo` e `hub-giochi` passano ai percorsi nuovi al passo A2-6.

### A2-2 · S8, S9, S16: dal catalogo dritti al tavolo, scheda con un'azione sola, nome una volta

File: `apps/hub/src/main.js`, `apps/hub/src/menu.js`, `apps/hub/src/menu-tavolo.js`, `apps/hub/src/menu.css`,
`apps/hub/src/salotto.js`, `test/hub/catalogo.test.mjs`, `tools/e2e/design-check.mjs`, questo diario.

- S8 (R13): con la TV e con i telefoni il tocco sul gioco del catalogo (`a[data-apri]`) apre subito il tavolo con quel
  gioco; un secondo tocco mentre il tavolo si apre non ne apre un altro. Contro il computer il tocco porta alla scheda.
- Tavolo vuoto (solo il capotavola, i computer non contano, partita mai iniziata): la freccia lo lascia senza conferma
  e riporta al catalogo del modo (`#/modo/<modo>`); anche l'«indietro» del browser o del telefono lascia il tavolo
  (manda `esci` e lo dimentica, niente «Torna al tavolo» per un tavolo vuoto).
- Scheda `#/gioco/<id>`: niente «Come giocate?» e niente riga della difficoltà (R7, resta l'etichetta). Un solo
  pulsante grande secondo `tavolata.modo`: con la TV e con i telefoni «Apri il tavolo» (con il modo e «Cambia modo»);
  contro il computer il riquadro di S9; senza modo (link diretto, `#/giochi`) «Gioca», che apre il foglio dei tre modi
  (`#foglio-modi`): «Da solo» mostra il riquadro nella scheda, gli altri aprono il tavolo. Per Tombola e Mercante
  contro il computer: «Qui il computer non gioca…» e «Gioca con altre persone».
- S9: il riquadro del computer (posti, livello, «Regole: classiche · Cambia», «Inizia») sta nella scheda;
  `#/gioco/<id>/computer` mostra lo stesso riquadro (resta per i link). Il vecchio `menuComputer` non c'è più.
- S16 (R9): con il nome ricordato il riquadro dice «Giochi come Sara · Cambia» senza campo; al tavolo, chi ha il nome
  ricordato non vede più il modulo del nome nemmeno per un istante («Ti siedi al tavolo ABCDE come Pino…»); se il
  saluto non passa (tavolo pieno) torna il modulo con l'errore. «Cambia» accanto al proprio nome nell'elenco dei
  seduti apre il foglio del nome (`#foglio-nome`): il server lo aggiorna con `ciao` (PL-C); a partita iniziata
  «Entrerai come Pino · Cambia».
- Modi del tavolo ora `tv | telefoni | computer` (`tavolata.modo.<CODICE>`); il passo della TV del salotto c'è solo
  con la TV o senza modo (chi diventa capotavola entrando con il codice). Il resto del salotto è A2-3.
- `design-check`: catalogo del modo (TV, computer), scheda in modo computer, foglio dei modi e foglio del nome; chi
  apre il tavolo parte dal catalogo con la TV.
- Verifiche: `npm test` 467 (466 verdi, 1 «todo»); build ok; `design-check` 172 pagine e fogli senza problemi;
  prova nel browser (script di lavoro, non nel repository) dei percorsi: TV senza nome → tavolo, rinomina, indietro
  dal tavolo vuoto in 69 ms senza conferma; con il nome ricordato nessun modulo del nome (capotavola e ospite);
  «indietro» del browser lascia il tavolo vuoto (chi entra dopo è capotavola); computer: modo, gioco, «Inizia» e si
  gioca (3 tocchi dall'Inizio); foglio dei modi da un link; Tombola senza «Da solo»; modo telefoni senza passo TV.
- Non verificato: telefoni veri e TV (L2); iPhone («DA VERIFICARE SU IPHONE»). `hub-tavolo`, `hub-giochi` e
  `hub-trasmissione` partono ancora dai percorsi vecchi: si aggiornano al passo A2-6.

### Indicazione del coordinamento (04/12): veste grafica in arrivo, qui logica e dati

All'utente la veste di oggi non piace ancora (troppo testo, poche icone, poco «gioco», tutto stretto): il coordinamento
prepara una direzione visiva nuova. Fino alla scelta i passi A2 restano sulla logica e sui dati: etichette corte (1-3
parole), niente paragrafi di spiegazione nuovi (al massimo dietro «?»), niente rifiniture di CSS oltre a ciò che serve
alle prove, nomi delle classi e `data-act` stabili (la veste nuova ci si appoggia sopra).

- Subito dopo A2-2: tolte le due note sotto «Apri il tavolo» e la nota del foglio del nome; «Qui il computer non
  gioca: servono almeno N persone» diventa «Senza computer: da N persone», «Gioca con altre persone» diventa «Gioca con
  altri». `npm test` 467 (466 verdi, 1 «todo»).

### A2-3 · S10-S14: il tavolo secondo il modo, «Collega la TV» con `table.tv`, il secondo gioco senza passi

File: `apps/hub/src/salotto.js`, `apps/hub/src/tv-salotto.js`, `apps/hub/src/main.js`, `apps/hub/src/salotto.css`,
`apps/hub/src/trasmissione.css`, `test/hub/salotto.test.mjs` (nuovo), questo diario.

- Testata del tavolo: freccia, «Tavolo ABCDE» piccolo, «⋯». Tolto il pulsante TV (R1, R4). Il gioco in una riga:
  emblema e nome, senza giocatori e durata (R3).
- Con la TV (S10, S11): passo «Collega la TV» (`data-act="cast"`, `cast.js` di oggi) che diventa «TV collegata» appena
  `st.table.tv > 0` e torna se la TV se ne va; per invitare solo «Condividi il link» (codice e QR sulla TV).
- Con i telefoni (S11): «Invita» con QR, codice grande e indirizzo, e «Condividi il link», in un riquadro solo.
- Chi c'è (S12): elenco con «capotavola» e «non collegato», «Serve ancora 1 giocatore» / «Servono ancora N giocatori»
  / «Siete troppi…» (`mancano()` in `salotto.js`, lo stesso testo sulla TV in attesa), «Aggiungi il computer» dove il
  gioco lo ha. Il motivo di «Dai il via» spento è quella riga (`aria-describedby`).
- Regole (S13): «Regole: classiche · Cambia» sopra «Dai il via» (il foglio a pulsanti è A12, non fatto).
- Secondo gioco (S14): con `played > 0` e la TV collegata (o senza TV) niente passi, una riga «✓ TV collegata · 4 al
  tavolo · Invita».
- Ospite: il gioco, «Pronti: il via lo dà Anna» o «Anna prepara il tavolo», chi c'è, «Regole: classiche», «Come si
  gioca»; tolto il «Lascia il tavolo» in fondo (restano la freccia e «⋯»).
- Modo del tavolo per chi è diventato capotavola entrando con il codice: «con la TV» se c'è una TV collegata,
  altrimenti «ognuno dal suo telefono».
- CSS solo per non rompere: codice grande, riquadro dell'invito che va a capo a 360 px, righe dei seduti che vanno a
  capo invece di schiacciare il nome.
- Verifiche: `npm test` 472 (471 verdi, 1 «todo»); build ok; `design-check` 172 pagine e fogli senza problemi; prova nel
  browser (script di lavoro): un solo `cast` al tavolo, passo chiuso 109 ms dopo l'apertura di `#/tv/CODICE`, riaperto
  quando la TV si chiude; con i telefoni codice e QR senza trabocco a 360 px.
- Non verificato: Chromecast vero (L2); il secondo gioco nel browser (solo prove di `lobbyHTML`; il percorso intero
  arriva con il conto dei tocchi in A2-6). `hub-trasmissione` cerca ancora `.tel-tv` e `.in-onda`: si aggiorna in A2-6.

### A2-4 · S27 «Cambia gioco» come foglio, S3 «Torna al tavolo»

File: `apps/hub/src/menu-tavolo.js`, `apps/hub/src/salotto.js`, `apps/hub/src/main.js`, `apps/hub/src/salotto.css`,
`test/hub/salotto.test.mjs`, `test/hub/catalogo.test.mjs`, `tools/e2e/design-check.mjs`, questo diario.

- `data-act="cambia-gioco"` apre il foglio `#foglio-giochi` (`cambiaGiocoHTML`): il catalogo del modo senza il gioco di
  adesso; prima i giochi che vanno con le persone sedute (i computer non contano), poi «Altri giochi» spenti con il
  motivo breve («Servono 2 giocatori», «Al massimo 4»); in ogni gruppo i Classici prima del Natale. Scelto un gioco,
  il telefono manda `gioco` (`data-act="gioco"`): tutti restano al tavolo con il gioco nuovo.
- **Scelta da confermare con il coordinamento**: 08 S27 dice «gli altri giochi sono spenti, con il motivo: Servono 4
  giocatori». Qui un gioco con il computer che vuole più persone di quelle sedute resta acceso con «Con il computer»
  (in 3 a Scopone il computer prende il quarto posto): spegnerlo obbligherebbe ad aggiungere i computer nel gioco di
  prima per poterlo scegliere. Spenti solo quelli che non si possono fare (troppi, o pochi e senza computer).
- Contro il computer il foglio ha solo i giochi con il computer; la scelta lascia il tavolo di prima (lo vedeva solo
  chi giocava) e porta al riquadro della scheda del gioco nuovo (`#/gioco/<id>`, modo computer).
- Nel tavolo del capotavola «Cambia gioco» è un pulsante (prima era un elenco a scomparsa); senza gioco «Scegli il
  gioco» apre lo stesso foglio. A fine partita la barra di PL-B ha ancora «Cambia gioco» con `data-act="salotto"`
  (tutti al tavolo, poi il foglio): **richiesta a PL-B** di usare `data-act="cambia-gioco"`, così il secondo gioco è
  fine → foglio → gioco → «Dai il via».
- S3: «Torna al tavolo ABCDE · Scopa» in cima all'Inizio c'era già (A2-1); ora ha una prova (vivo sì, dopo 7 ore no).
- Verifiche: `npm test` 474 (473 verdi, 1 «todo»); build ok; `design-check` 180 pagine e fogli senza problemi (con
  il foglio dei giochi); prova nel browser (script di lavoro): Anna cambia gioco e Bruno vede Scopa in 279 ms,
  «Torna al tavolo» riporta Anna capotavola; contro il computer 8 giochi nel foglio, la scelta porta al riquadro di
  Briscola e il tavolo lasciato non si propone più. La partita di oggi non ha ancora «⋯» (PL-B): nella prova
  «Interrompi» si è toccato da un pulsante aggiunto dallo script.

### A2-5 · Menu «⋯» di S20, R11, movimento M6-M8, via le animazioni infinite (§7.3)

File: `apps/hub/src/menu-tavolo.js`, `apps/hub/src/salotto.js`, `apps/hub/src/main.js`, `apps/hub/src/componenti.css`,
`apps/hub/src/menu.css`, `apps/hub/src/trasmissione.css`, `test/hub/salotto.test.mjs`, questo diario.

- «⋯» (S20): Regole di {Gioco} · Invita (ABCDE) · Conferma la carta · Il tuo mazzo · Lascia il tavolo · Interrompi la
  partita (capotavola, in partita) · «Ricollega la TV» (`data-act="cast"`) solo con la TV, solo se `table.tv` è 0 e
  fuori dal salotto (nel salotto c'è già il passo «Collega la TV»: due volte sarebbe di nuovo R1). Tolta la voce fissa
  «Trasmetti/Ferma la TV».
- R11: chi arriva a partita iniziata ha una sola uscita, «Torna all'inizio» (tolta la freccia).
- M6: il foglio sale dal basso sul telefono, lo sfondo si scurisce; chiudendo (X, «Torna al tavolo», Esc) scende e poi
  si chiude (`chiudiPiano`, classe `.chiude`, ripiego dopo 320 ms). M7: `html[data-verso]` dice se si va avanti o si
  torna alla pagina di prima; indietro la pagina entra da sinistra (`entra-indietro`). M8: `.btn` e `.gioco` alla
  pressione scala .97.
- §7.3: `spia` ferma (niente lampeggio), `chiama` una volta sola con `transform` (prima `box-shadow` per 3 volte);
  `galleggia` non c'era più. Resta infinita solo l'attesa a puntini di `.btn.carica` (pochi istanti, mentre il tavolo
  si apre).
- Verifiche: `npm test` 477 (476 verdi, 1 «todo»); build ok; `design-check` 180 senza problemi; prova nel browser
  (script di lavoro): voci del menu nell'ordine di S20 e niente TV nel salotto, foglio che sale e scende con Esc e con
  la X, verso avanti/indietro (anche dal tavolo vuoto al catalogo); le prove di A2-2, A2-3 e A2-4 di nuovo verdi.

## Pelle «Sul tavolo» (G9, `09-pelle-sul-tavolo.md`)

Il coordinatore: l'utente ha scelto la pelle «Sul tavolo»; la veste grafica non è più sospesa. PL-A fa P1 (fondamenta,
un commit a sé che il coordinatore unisce subito nella base per PL-B) e poi P2 (schermate dell'hub).

### P1 · fondamenta

File: `package.json`, `package-lock.json`, `apps/hub/src/tokens.css`, `apps/hub/src/base.css`,
`apps/hub/src/componenti.css`, `apps/hub/src/icons.js`, `apps/hub/src/main.js`, `apps/hub/src/menu.css` (due righe),
questo diario.

- Carattere: `@fontsource/lilita-one` 5.3.0 (OFL, versione esatta; integrità nel lock uguale allo sha512 del pacchetto),
  importato in `main.js` accanto agli altri. `--font-titoli` = Lilita One; pesi dei titoli 400 (`--peso-titolo`,
  `--peso-display`); `font-synthesis: none` sui titoli e `style` sul corpo (mai grassetto finto, anche dove partita e
  giochi chiedono 800). Bricolage resta solo dentro le carte: `.carta { --titoli: var(--font-carte) }`.
  **Per il coordinatore**: il `node_modules` condiviso non ha il pacchetto; qui l'ho estratto in
  `apps/hub/node_modules/@fontsource/lilita-one` (ignorato da git, solo in questo worktree). Nella base serve
  `npm ci` (o `npm i @fontsource/lilita-one@5.3.0`) nel repository principale.
- Token (§3): panno `#12594A` / alto `#1E7462` / basso `#0C4136`, avorio, testo 2 `#CFE3DA`, oro con spessore
  `#A8700E`, rosso `#C8362B` / `#86211A`, azzurro `#3A7BE0`, legno e filo, incasso, anello; famiglie blu, ocra, verde,
  rosso nelle tinte dei giochi. Misure: titolo 34/26, pulsante 23, nome del gioco 21, conta 19, etichetta 15, stato 16;
  spazi `--spazio-1..5` = 8·16·24·32·48, margine del telefono 20 px, bersaglio 48, pulsante grande 62, tondo 56/48,
  pedina 58; movimento 90/260/520 ms con una curva sola, a zero con `prefers-reduced-motion`.
- Tutte le pagine sul panno: i ruoli «su tavolo» ora sono quelli di `:root`; il crema resta per carte e dialoghi.
  Lo sfondo radiale è un livello fisso `html::before` (non `background-attachment: fixed`, che Safari su iPhone
  ignora); la radice ha il panno pieno. Nelle schermate a pagina intera di Playwright la luce copre solo il primo
  schermo (sotto si vede il panno pieno): è il livello fisso, nel browser resta fermo dietro alla pagina.
- Contrasto, misurato: avorio 7,8:1 sul panno e 5,3 sul panno alto; testo 2 6,1 sul panno ma **4,2 sul panno alto**
  (lo dice anche la §3.1). Perciò `--superficie` (pannelli, righe, schede) diventa l'incasso `rgba(0,0,0,.22)` invece
  del panno alto: prima il testo 2 dei pannelli era a 4,2 (248 frasi del catalogo, note, modi: 338 problemi del
  controllo del design), ora 6. Testo d'oro (`--attenzione-testo`) `#FFE3A3`: l'oro pieno sul panno è 4,4, va bene
  solo per fondi e testi grandi. `--azzurro-300` `#99CCFF` (4,9:1; prima 4,49). Emoji delle figure mini in
  inchiostro sul crema.
- Componenti (`componenti.css`): `.bt` con `.oro` `.rosso` `.vetro` `.piccolo` (spessore 6 px, premuto 4 px giù in
  90 ms, spento incassato); **`.bt` vale solo su `button`, `a`, `label`**: la Briscola usa già `div.bt` per il suo
  tavolo (`partita.css`), un `.bt` nudo lo avrebbe colorato come un pulsante. `.tondo` (+ `.tondo-ico`, `.tondi` con
  28 px), `.chip`, `.conta`, `.nastro` (code fuori dal nastro, senza `z-index` negativo: restano visibili su qualunque
  fondo).
- Icone (§5): tutte a tratto 2,2 con estremi tondi; nuove `aiuto`, `telefono`, `bot`, `gioca`, `entra`, `persone`,
  `orologio`, `corona`, `piu`, `scopa`; `tv`, `indietro`, `altro`, `regole`, `carte`, `condividi` dal prototipo; le
  altre ridisegnate allo stesso tratto.
- `.di-solito` su una riga: con le nuove misure «(di» e «solito)» andavano a capo separati e il controllo vedeva due
  testi sovrapposti nelle regole del Burraco a 412 px.
- CSS per le TV: niente `zoom`, `light-dark()`, `:has`, `color-mix`, annidamento, proprietà `translate`/
  `scale` separate; `clip-path` con il prefisso `-webkit-`.
- Verifiche: `npm test` 477 (476 verdi, 1 «todo»); build ok (Lilita nel pacchetto: `lilita-one-latin-400-normal`
  woff2 e woff, il latin-ext entra in linea); `design-check` 180 pagine e fogli, 0 problemi (prima delle correzioni
  di contrasto 338). Schermate guardate: inizio 412×915 (feste), salotto del capotavola 412×915, menu «⋯», TV in
  attesa 1920×1080. Non verificato: iPhone (DA VERIFICARE SU IPHONE), browser delle TV vere.

## 04/12 · A2-6: prove nel browser sui percorsi nuovi e conto dei tocchi (08 §8, §9 A2-6)

Il coordinatore ha chiesto A2-6 **prima** di P2: nella base (merge `c6870d1`) `hub-giochi` e `hub-tavolo` erano rossi
perché cercavano ancora i percorsi di prima (`[data-act="gioca-tv"]` nella scheda, il catalogo sull'Inizio, il codice
nella testata). Il lavoro di P2 già fatto (menu, catalogo, pagina del gioco, tavolo) è messo da parte fuori dal
repository e torna dopo questo commit; qui si parte da `1829ee8` (P1).

- `hub-giochi.mjs`: Anna apre il tavolo da `#/modo/tv` toccando il gioco nel catalogo (`[data-apri]`, S8); il codice
  si legge dall'indirizzo `#/t/CODICE` (il telefono non lo scrive più nella testata, R4); i computer si aggiungono dal
  pulsante del tavolo o, se c'è, dal foglio «Computer» (P2); chi siede si conta senza i posti liberi; nuove azioni che
  non sono mosse (`cambia-gioco`, `cambia-nome`, `invita`, `foglio-computer`, `regole-tavolo`…). La partita da soli
  resta da `#/gioco/<id>/computer` (la rotta resta per i link, §8.1).
- `hub-tavolo.mjs` riscritto sui percorsi di §8: Inizio con i tre modi e «Hai un codice?» → «Con la TV» → catalogo
  del modo (Classici prima, poi Natale; la Tombola nel Natale) → tocco sulla Briscola = tavolo aperto → «Collega la
  TV» (una sola volta, R1) → la TV si collega e il passo si chiude («TV collegata») → Bruno con il codice → menu «⋯» e
  foglio delle regole → via → Carla a partita iniziata (una sola uscita, R11) → fine con 120 punti → «Cambia gioco»
  (foglio S27) → Tombola → Anna lascia il tavolo e Bruno diventa capotavola → da solo: Inizio → «Da solo» → Briscola
  → riquadro → «Inizia» (S9). Anche `#/giochi` (Classici prima del Natale) e la scheda con «Apri il tavolo».
- `hub-trasmissione.mjs`: apre il tavolo dal catalogo del modo TV; dopo «Collega la TV» controlla che, con la TV
  collegata, il passo si chiuda. Il pulsante TV nella barra della partita si prova solo se c'è ancora (prima di B2);
  quando PL-B lo toglie la prova lo dice e va avanti.
- Nuova `hub-tocchi.mjs` (in `npm run e2e:hub`): conta i tocchi dall'Inizio alla prima carta in mano, senza il nome,
  da telefoni nuovi. La TV è la Presentation API finta di `hub-trasmissione`.

| Percorso | Tocchi | 08 §8 |
|---|---|---|
| P1 da solo | 3 | 3 |
| P2 con la TV, prima partita | 3 + 1 la TV | 3 + la TV |
| P2 con la TV, secondo gioco | **4** | 3 |
| P2b ospite con il link | 1 gesto | 1 |
| P2b ospite con il codice | 5 lettere + 1 | 5 lettere + «Entra» |
| P3 sui telefoni | 3 | 3 |

Il secondo gioco è a 4 perché la fine della partita (`partita.js`, PL-B) ha ancora «Cambia gioco» con
`data-act="salotto"`: torna al tavolo e il foglio si apre da lì. La prova accetta 4 solo in quel caso; quando la fine
manderà `cambia-gioco` (richiesta a PL-B, B2) passa da sola a 3 e lo pretende.

Verifiche (build fresca, una prova alla volta con `timeout`): `npm test` 477 (476 verdi, 1 «todo»); `hub-tavolo` ok;
`hub-trasmissione` ok; `hub-tocchi` ok (tabella sopra); `hub-giochi` ok: 11 giochi con TV e telefoni, 9 da soli
(partita sul telefono in 117-180 ms). Tolta la copia di Lilita One in `apps/hub/node_modules`: il `node_modules`
condiviso ora ha `@fontsource/lilita-one` 5.3.0. Non verificato: Chromecast vero (la TV è finta), iPhone (DA
VERIFICARE SU IPHONE).

## 04/12 · P2: le schermate dell'hub con la pelle «Sul tavolo» (09 §2, §4)

La logica del percorso di 08 non cambia: stesse rotte, stessi `data-act` (più quattro nuovi per i fogli del tavolo),
stessi tocchi di §8 (la prova `hub-tocchi` li conta sulle schermate nuove: P1 3, P2 3 + la TV, P3 3, ospite 1).

- **Inizio** (`menu.js`, `menu.css`): barra con il marchio (o il chip «Torna al tavolo» con il gioco e il codice) e il
  «?» per «Come funziona»; «Come giocate?»; la **mano dei modi**: tre carte avorio a ventaglio (−6°, 0, +6°; tondo oro
  TV, azzurro Telefoni, rosso Da solo), `radiogroup` con `aria-checked`, la scelta alzata di 18 px, dritta, 1,07 e
  anello d'oro; sotto «Gioca con la TV / sui telefoni / da solo»; in fondo «Hai un codice?» con cinque caselle
  incassate e il tasto rosso (un campo vero, trasparente, sopra le caselle: `main.js` copia le lettere in maiuscolo,
  la casella successiva ha l'anello). La mano parte dall'ultimo modo scelto (TV se non ce n'è).
  **Scelta da far vedere all'utente**: nel prototipo il tocco su una carta la sceglie e basta, poi serve «Gioca …».
  Così il modo costerebbe 2 tocchi invece di 1 (P1 e P3 a 4). Qui il tocco con il dito sceglie la carta, fa la
  pioggia e dopo 320 ms porta al catalogo (un tocco, come in 08 §8). Con le frecce o il telecomando la scelta si
  sposta senza andare avanti, e «Gioca …» va avanti. Se l'utente vuole il comportamento del prototipo, basta una riga
  in `manoModo`.
- **Pioggia di semi** (`pioggia.js`): 12 pallini nei colori dei semi, distanza 60 + (i·37 mod 40) px, 520 ms con la
  curva unica, Web Animations API, pallini fissi nel body e tolti alla fine. Con `prefers-reduced-motion` non c'è e il
  catalogo si apre subito. Misurato nel browser: 12 pallini, catalogo 327 ms dopo il tocco, nessun pallino dopo 1 s;
  ridotto: 0 pallini, 15 ms. Anche sulle carte dei giochi del catalogo.
- **Catalogo** («Che gioco?»): barra con indietro, titolo e chip del modo (tocco = cambia modo); scaffali «Classici»
  e «Natale» (stellina d'oro nelle feste, «È tempo di feste» per chi non vede); **schede-mazzo**: fascia del colore
  della famiglia con due carte vere a ventaglio (−9°, +8°) che escono dal fondo, nome in Lilita 21, persone + «2-4»,
  orologio + «15'». Niente frase nella scheda: sta nella pagina del gioco. In fondo «Tutti i giochi».
- **Pagina del gioco**: fascia con le due carte grandi, nome, frase, dati con le icone (giocatori, «circa 10 minuti»,
  mazzo), un'azione sola secondo il modo (`.bt` d'oro «Apri il tavolo» o «Gioca», il riquadro del computer con i chip
  e «Inizia» rosso), «Come si gioca» in tre passi e «Regole» (`.bt.vetro`). Sul computer due colonne.
- **Tavolo** (`salotto.js`, `salotto.css`): barra con «indietro» (lascia il tavolo), il chip del gioco (per il
  capotavola: tocco = «Cambia gioco», S27) e «⋯»; l'**ovale** di panno con il bordo di legno e le pedine ai posti: corona
  d'oro sul capotavola, la propria pedina con l'anello d'oro (tocco = cambia nome), i computer con l'icona e la «×»
  (tocco del capotavola = togli), i posti liberi tratteggiati con il «+» (tocco = invita: il foglio con i telefoni, il
  link con la TV), al centro persone + «2 di 4»; oltre 8 persone 7 pedine e «+N». Posti: il massimo del gioco fino a
  6, altrimenti chi c'è più uno (al massimo 8). Una **riga di stato** («TV collegata · Serve ancora 1 giocatore»),
  il pulsante d'oro «Collega la TV» finché la TV non c'è (con i telefoni, da soli al tavolo: «Invita»), i **tondi**
  Invita · Regole · Computer (Regole con il pallino d'oro se non sono le classiche) e «Via!» rosso, spento con il
  perché (`aria-describedby`). Ospite: la stessa barra senza cambio gioco, l'ovale, «Pronti: il via lo dà Anna»,
  Invita e Regole. L'altezza dell'ovale segue lo schermo (13-17 rem): a 360×640 «Via!» sta nel primo schermo.
  Il codice non si legge più sul telefono nel modo TV (sta sulla TV, nel menu «⋯» e nel link, R4).
- **Fogli** (`menu-tavolo.js`): nuovi **Invita** (codice grande, QR, host, «Condividi il link»), **Computer** (Facile,
  Normale, Bravo; il conto «2 di 4»; resta aperto per aggiungerne due; spento a tavolo pieno) e per il capotavola
  **Regole** con «Le vostre regole» in cima (le scelte di S13, che si ridisegnano quando il tavolo cambia:
  `aggiornaFogli`) e il regolamento sotto. Conferma con `.bt` (sì) e `.bt.vetro` (no); nome con `.bt`; il foglio dei
  modi con tre carte piccole (icona + una parola).
- Nome, partita in corso, attesa, tavolo non trovato: una riga sola, `.bt` e chip del gioco. Nell'attesa tolta la
  seconda uscita in fondo (c'è già la freccia in alto).
- Trovati e corretti: `.tondo.barra` prendeva le regole del contenitore `.barra` (margini automatici: il «?» stava in
  mezzo alla barra). Ora il modificatore è `.tondo-barra` e il contenitore è solo `header.barra`; `.tondo.barra` resta
  valido come misura, se PL-B lo usa. Poi `.bt { height: 100% }` di `partita.css` (il tavolo della Briscola) faceva
  «Regole» alto 404 px nella pagina del gioco: `button.bt, a.bt, label.bt` hanno `height: auto`. Poi i chip «2» e «3»
  erano larghi 37 px: ora `.chip` ha `min-width` 48 px.
- Prove: `catalogo.test` e `salotto.test` riscritti sul markup nuovo con lo stesso scopo, più l'ovale (corona, pedine,
  posti, «+N», pedine dentro il tavolo), il foglio Computer, il foglio Invita, le parole del tavolo (≤ 20 in cinque
  casi) e una prova del CSS per le TV (niente `:has`, `color-mix`, `light-dark()`, `zoom`, annidamento,
  `translate`/`scale`/`rotate` separati, `@container`/`@layer`). Le stringhe di «chiama» in `trasmissione.css` restano.
  Prove nel browser aggiornate: la carta del modo, frecce e caselle in `hub-tavolo`; il foglio Computer nelle altre.
  In `design-check` il codice viene dall'indirizzo; misura anche il tavolo con i telefoni e i fogli Invita, Computer
  e regole del capotavola.

Parole per schermata del telefono (390×844, contate nel browser, `parole.mjs`: pezzi con almeno una lettera, niente
icone né carte, uguali nelle due stagioni salvo dove detto):

| Schermata | Prima | Dopo | Limite |
|---|---|---|---|
| Inizio | 89 | **14** | 15 |
| Che gioco? con la TV | 289 (estate 285) | **25** | 40 |
| Che gioco? da solo | 250 (estate 246) | **22** | 40 |
| Gioco, modo TV | 140 | 92 | — |
| Gioco, da solo (con il riquadro) | 170 | 117 | — |
| Gioco da un link | 132 | 89 | — |
| Tavolo del capotavola, TV | 117 | **13** | 20 |
| Tavolo dell'ospite | 109 | **14** | 20 |
| Tavolo con i telefoni | 114 | **10** | 20 |

La pagina del gioco non ha un limite in 09 §2: è il posto della descrizione e dei tre passi.

Verifiche (build fresca, una prova alla volta con `timeout`):
- `npm test`: 481 prove, 480 verdi, 1 da fare.
- Build ok.
- `design-check`: 212 pagine e fogli a 360×640, 412×915, 1366×768 e 1920×1080, nelle due stagioni, 0 problemi.
  Prima delle correzioni sopra i problemi erano 16: i chip larghi 37 px.
- `hub-tavolo`, `hub-trasmissione` e `hub-tocchi` verdi; `hub-giochi` verde (11 giochi con TV e telefoni, 9 da soli).
- Grep A-9 sulle parole del denaro: 0. Ho riscritto un commento: «puntatore» faceva scattare il controllo.

Schermate guardate una per una (le altre delle 212 sono controllate solo dalle misure di `design-check`):
- Inizio: 390 nelle due stagioni, 412, 1366 d'estate e nelle feste.
- Catalogo TV: 390 nelle feste, 412, 1920 d'estate (Natale dopo i Classici, senza stellina). Catalogo da solo: 390.
- Pagina del gioco: 412 e 1366 (due colonne); quella da solo a 412.
- Nome di chi apre: 412.
- Tavolo del capotavola: 360, 390 nelle feste, 412, 1366 d'estate e nelle feste.
- Tavolo dell'ospite: 390 d'estate e 412. Tavolo con i telefoni: 360 e 390.
- Fogli a 412: Computer, regole del capotavola, Invita, conferma dell'uscita, modi. Il foglio Computer anche a 1366.
  «Fatto» aveva il triangolo di «Gioca», che fa pensare a una partenza: tolto.
- Entra a 412; TV in attesa a 1920.
- Nelle schermate a pagina intera (`fullPage`) a 844 px si vede uno scalino nel fondo. È il panno di `html::before`,
  che è fisso e Playwright lo disegna solo nel primo schermo. Nella pagina vera il panno sta dietro anche scorrendo:
  non è un difetto.

Non verificato:
- iPhone: DA VERIFICARE SU IPHONE.
- Browser delle TV vere (Chromium 94-108): ci sono solo le regole del CSS.
- Chromecast vero.
- La pioggia vista a occhio: le schermate non mostrano il movimento. Sono misurati solo il numero dei pallini e i
  tempi.

## 04/12 · G1: il livello dei gesti sulle carte (10 §2-§3, §5.1)

Unita prima la base (7e2aaad, G11 e doc 10) in `redesign/pl-a`: merge 5fc3a35. Niente in `games/*`.

- **`apps/hub/src/gesti.js`**: il contratto di 10 §3 (`data-drop`, `ui.bersagli`, `ui.lascia`) più tre aggiunte
  facoltative, scritte in testa al file:
  - `ui.alzate(sel)` per i giochi con una scelta fatta in un altro modo (di base: stringa, array, `{ carte }`,
    `{ cards }`);
  - `data-trascina="<chiave>"` per le sorgenti che non sono carte della mano (il mazzo, gli scarti di G3). Si
    trascinano in ogni verso, oppure solo in su con `data-direzione="su"`;
  - la chiave `tavolo` è il tavolo: il lancio verso l'alto vale come lasciare la carta lì.
- **Come si comporta**:
  - Pointer Events e `setPointerCapture` sulla radice.
  - Parte dopo 8 px, solo se il movimento è più in su che di lato (entro 45°). Di lato la mano scorre
    (`touch-action: pan-x` sulle carte, solo nei giochi con i gesti: `body[data-gesti]`).
  - La copia della carta (più carte a ventaglio) sta in uno strato fisso e si muove solo con `transform`, un
    aggiornamento per `requestAnimationFrame`. I rettangoli dei punti d'arrivo si leggono una volta, alla partenza.
  - I punti d'arrivo validi prendono l'anello oro. Quello sotto il dito allarga l'anello (5 px a 8 di distanza),
    e sopra una carta in tavola la copia si stringe alla sua misura, così l'anello si vede.
  - Lasciata su un punto valido, la mossa parte per la stessa strada del tocco (`esegui()` in `main.js`). La copia
    resta ferma finché la carta non lascia la mano, poi `motion.js` la fa partire da lì.
  - Lasciata altrove, torna in mano in 260 ms. Se il tavolo rifiuta, o non risponde entro 4 s, torna anche lei.
  - Gli stati che arrivano a metà gesto restano in coda (`step()` e `render()` aspettano) e al rilascio vale il più
    recente.
  - Il clic che il browser manda dopo un trascinamento non vale.
  - I punti d'arrivo accesi che non sono pulsanti prendono `tabindex`, `role="button"`, Invio e Spazio.
- **Scelte mie, da guardare**:
  1. Una carta che non va da nessuna parte (`bersagli` vuoto, per esempio non è il tuo turno) non si stacca: il
     tocco dice perché, come oggi.
  2. Lancio: almeno 1 px/ms, più in su che di lato, salito almeno 40 px. Un dito fermo più di 50 ms prima di
     alzarsi non lancia (come Android).
  3. «Si ingrandisce un poco» (10 §2) è fatto con l'anello e la copia che si adatta, non con `scale` sul punto
     d'arrivo, che cancellerebbe le trasformazioni dei giochi.
  4. Con `prefers-reduced-motion` la mano disegnata resta ferma sulla carta per 2,4 s, con il punto d'arrivo
     acceso. Il ritorno e il volo non si animano.
- **`motion.js`**: un'aggiunta, `partenza(k, rect)`. `snapshot()` la usa al posto del posto in mano finché gesti.js
  non la toglie; il resto del file non cambia.
- **`main.js`**:
  - il tocco e il trascinamento passano da `esegui()`;
  - `gesti.tocco()` sta prima di `data-play` e `gesti.errore()` in `onError`;
  - `gesti.azzera()` a ogni cambio di pagina;
  - `ui()` vale solo sul telefono seduto in partita. Un gioco senza `bersagli`/`lascia` resta al tocco: oggi sono
    tutti così.
- **`gesti.css`** (in `hub.css`, ultimo): niente regole vietate per le TV. È aggiunto alla prova del CSS delle TV.
- **Mano disegnata**: una carta con una mano (SVG disegnato qui) va dalla prima carta giocabile al punto d'arrivo
  (il tavolo se c'è), 1,8 s, una volta sola (`tavolata.aiuto.trascina`; anche il primo trascinamento riuscito la
  spegne). Senza testo. Parte 700 ms dopo che serve, così non si sovrappone alla distribuzione.
- Parole: nessun testo nuovo (0 parole in più su ogni schermata).

Prove:
- `test/hub/gesti.test.mjs` (11 prove della logica pura): soglia, direzione, bersaglio sotto il dito (il più
  piccolo che contiene il punto, poi il più vicino entro 16 px), velocità sugli ultimi 100 ms, lancio, carte alzate,
  ventaglio, misura sopra un bersaglio, gioco senza gesti, la partenza imposta in `motion.js`.
- `tools/e2e/hub-gesti.mjs` (in `npm run e2e:hub` e `npm run e2e:gesti`): gioco finto in `tools/e2e/gesti/`,
  collegato ai gesti come `main.js`, costruito con vite in una cartella temporanea e servito con `page.route`
  (niente server). Tocchi veri con CDP (touch-action e scorrimento come su un telefono). Prova:
  - la mano disegnata una volta;
  - la mano che scorre di lato (332 px) senza far partire niente;
  - un tocco che gioca;
  - tocco che alza e tocco sul punto acceso;
  - trascinare su una carta in tavola (anello `sotto`, la copia stretta);
  - due carte a ventaglio;
  - la partenza da dove il dito lascia la carta: scarto 0,0 px dalla copia;
  - il ritorno;
  - il lancio, e lo stesso tragitto lento che non lo è;
  - l'aggiornamento a metà gesto (la pagina non cambia, al rilascio la carta torna);
  - il tavolo che rifiuta;
  - Invio sul tavolo acceso;
  - lo stesso gioco senza `bersagli`/`lascia`, solo al tocco;
  - meno movimento;
  - 123 quadri con la CPU 4 volte più lenta: mediana 16,7 ms, 95° 16,8 ms, 1 oltre 25 ms. È Chromium senza
    schermo: misura il ritmo dei quadri, non il disegno di un telefono vero.
- `npm test`: 492 prove, 491 verdi, 1 da fare.
- Build ok.
- hub-tavolo, hub-trasmissione, hub-tocchi e hub-giochi verdi (11 giochi, tutti al solo tocco con il gancio nuovo).

Schermate guardate (cartella `team/pl-a/gesti/` dello scratchpad):
- la mano disegnata a metà, e ferma con meno movimento;
- due carte in volo a ventaglio;
- la carta alzata con i due punti d'arrivo accesi e quello spento;
- la copia stretta sopra il 6 di denari con l'anello allargato.

Da dire a PL-B per G3 (non tocca G2):
- `.mano` di `partita.css` è centrata. Con più carte di quante ne stanno, le prime escono a sinistra e non si
  raggiungono: nel gioco finto è servito `justify-content: flex-start`.
- `.mano-scorre` scorre in verticale. Con i gesti accesi (`pan-x` sulle carte) una mano lunga non scorre in verticale
  partendo da una carta. Per Burraco e Scala 40 10 §2 vuole la mano che scorre di lato.

Non verificato:
- iPhone, DA VERIFICARE SU IPHONE: Safari, lo scorrimento della pagina durante il trascinamento, `touch-action:
  pan-x` e il tocco lungo.
- Android vero e la vibrazione.
- Il telecomando della TV (Invio sui punti d'arrivo è provato solo con la tastiera).
- Velocità e soglia del lancio con dita vere.
- I giochi veri: nessuno ha ancora `bersagli`/`lascia` (G2).

## 04/12 · G2: gesti nei giochi a prese e di presa (10 §4, §5.2)

Unite prima le basi 034026f (P3 di PL-B, merge 7284853) e 2ab279a (G1 e P3, merge da8da35). In 7284853 anche le due
richieste di PL-B: `.pedina` del salotto ristretta a `.ovale .pedina`; in hub-tavolo e hub-tocchi via il ramo morto
che toccava «Salotto» dalla fine. Per `motion.js` vale la soluzione della base: `partenza(k, r)` cambia solo da dove
parte la carta. Ricontrollato sul movimento di P3: la carta lasciata parte a 0,0 px dalla copia.

Ordine del coordinatore: prima Briscola e Tressette (PL-B tocca la Scopa), poi Rubamazzo, Scopa e Scopone.

### G2-1 · Briscola e Tressette

- **`apps/hub/src/arrivi.js`** (nuovo, mio): le chiavi dei punti d'arrivo per i giochi. Contiene `TAVOLO`,
  `DROP_TAVOLO`, `inTavola(c)`, `cartaScelta(sel)` e `unica(mosse)`. Niente regole: tutto viene da `st.legal`.
  gesti.js prende `TAVOLO` da qui.
- **Il tavolo come punto d'arrivo**: la radice del tavolo del gioco (`.bt`, `.ts`) ha `data-drop="tavolo"`, così la
  carta si lascia ovunque sul tavolo. Il tavolo del telefono scorre, quindi l'anello sta dentro (`outline-offset`
  -6 px, -10 px sotto il dito) con gli angoli tondi.
- **Briscola**: `bersagli` dà il tavolo per ogni carta giocabile; `lascia` dà la sua mossa. Il lancio verso l'alto
  vale il tavolo. Il tocco resta com'era.
- **Tressette**:
  - spariscono i pulsanti di testo «Gioca», «Busso», «Striscio», «Volo»;
  - con la carta d'uscita alzata (in quattro) compaiono sopra la mano i gettoni dei segnali possibili: oro, tondi,
    con l'icona e una parola, `data-drop="segnale:…"`. La carta si trascina sul gettone, oppure lo si tocca;
  - senza segnale si gioca con un secondo tocco sulla carta, oppure portandola sul tavolo;
  - le icone (pugno che bussa, carta che striscia, carta che vola via) sono disegnate in `ui.js`;
  - le accuse restano chip;
  - il momento con la carta alzata dice «Tocca di nuovo» (prima «Scegli il segnale», che con i gettoni facoltativi
    diceva una cosa falsa).
- **gesti.js e gesti.css, per il movimento M di hub-partita** (rosso appena i giochi hanno avuto i gesti):
  - la mano disegnata è fatta di tre passi coi tempi dei token: appare in `--dur-2`, va al punto d'arrivo in
    `--dur-4`, si ferma 500 ms, svanisce in `--dur-2`. Prima era un'animazione sola da 1,8 s;
  - l'anello dei punti d'arrivo cambia di colpo, senza transizione di `outline`;
  - la copia sotto il dito si stringe in `--dur-1`, non più in `--dur-pressione`.
- Parole: Briscola 0 in più. Tressette con la carta d'uscita alzata: da 4 pulsanti di testo a 2 gettoni con una
  parola. Busso c'è sempre, poi o striscio o volo. Momento sempre di 3 parole.

Prove:
- `test/hub/gesti-giochi.test.mjs` (nuovo): partite intere con seme fisso e mosse a caso. In ogni stato e per ogni
  posto controlla tre cose:
  - ogni mossa con una carta di `st.legal` si fa trascinando, sui punti d'arrivo accesi **e disegnati**
    (`data-drop` nell'HTML di `table()` e `hand()`);
  - la stessa mossa si fa solo toccando, sia con «Un tocco» sia con «Due tocchi»;
  - ogni punto d'arrivo dà solo mosse valide, e fuori turno non si accende niente.
  Partite provate: Briscola in 2, 3 e 4 (circa 40 stati e 110 mosse per partita); Tressette in 2 (120 stati,
  643 mosse) e in 4 con le accuse dichiarate (161 stati, 935 mosse). Una prova a mano: tolti i gettoni da
  `bersagli`, diventa rossa.
- `test/games/tressette.test.mjs`: i segnali passano da `lascia`, i gettoni solo con la carta alzata, nessun
  `data-play` con `#` né «Gioca».
- `tools/e2e/hub-gesti-giochi.mjs` (nuovo, `npm run e2e:gesti-giochi`):
  - per ogni gioco due partite intere sul telefono di Anna (Pixel 7), una solo trascinando e una solo toccando;
  - le due partite girano insieme, su due tavoli;
  - gli altri posti sono WebSocket finti che giocano a caso;
  - il telefono sceglie a caso una mossa di `st.legal` e la fa con il gesto: dito vero via CDP, a volte lanciando
    la carta in alto;
  - controlla che la mossa mandata sia quella scelta (i messaggi del WebSocket della pagina), che durante il
    trascinamento il punto d'arrivo sia acceso, che la partita finisca, che la mano disegnata compaia una volta e
    che non ci siano errori nella pagina.
  Risultati:
  - Briscola: solo trascinando 20 mosse (6 lanci), 46 s; solo toccando 20 mosse, 38 s;
  - Tressette in quattro a 21: solo trascinando 30 mosse (10 lanci) con 2 volte «Dai le carte», 156 s; solo
    toccando 30 mosse, 129 s.
- `tools/e2e/hub-gesti.mjs`: la mano disegnata si controlla sul passo `aiuto-via`, che dura 480 ms.
- hub-partita (Briscola e Tressette): 220 controlli verdi.
- Verdi anche hub-gesti, hub-giochi (Briscola e Tressette), hub-tavolo e hub-tocchi.
- `npm test`: 599 prove, 598 verdi, 1 da fare.

Schermate guardate (`team/pl-a/g2/` dello scratchpad):
- Briscola a metà trascinamento, con il tavolo acceso e la carta sopra;
- Briscola dopo la mossa;
- Tressette in quattro con la carta alzata, i due gettoni e il tavolo acceso, a 412 e a 360 px;
- Tressette con la carta sul gettone «Busso», e la presa con il nastro «Busso».

### G2-2 · Rubamazzo

PL-B non tocca il Rubamazzo, quindi viene prima di Scopa e Scopone (che aspettano la base con le correzioni di PL-B).

- **Punti d'arrivo** (10 §4):
  - ogni carta in tavola: `data-drop="t:<carta>"`, per prenderla. Con «prende tutte le uguali» la presa ha più carte
    e vale una qualunque di loro;
  - il mazzetto di ogni avversario: `data-drop="p:<posto>"`, per rubarlo. Il proprio mazzetto no;
  - la radice del tavolo (`.rm`): `data-drop="tavolo"`, per lasciare la carta (anche il lancio verso l'alto).
- `bersagli` accende solo i punti d'arrivo delle mosse di `st.legal` per quella carta; `lascia` dà la mossa che ha lì
  il suo punto d'arrivo. Con «Devi prendere» il tavolo non si accende: la carta lasciata lì torna in mano.
- **Via i pulsanti di scelta** «Prendi», «Ruba a …», «Lasciala» (con le facce piccole dentro) e i tocchi
  `carta#indice`; via il loro CSS. Con più mosse per la stessa carta, la carta si alza e si tocca il punto d'arrivo
  acceso. Con una mossa sola il tocco resta com'era (`toccoCarta`).
- Il momento resta: «Scegli che cosa fare», «Tocca di nuovo», «Non prende niente», «Devi prendere».
- Parole: con la carta alzata e più scelte, da 3 pulsanti (fino a 5 parole) a 0. Momento di 3-4 parole come prima.
  Sul telefono, in partita: 4 parole («Rubamazzo Tocca a te», conto di hub-partita).

Prove:
- `test/games/rubamazzo.test.mjs`: i tocchi `#` e i testi dei pulsanti lasciano il posto a `bersagli` e `lascia`.
  Controlla: prendere, rubare l'uno o l'altro mazzetto, lasciare; carta ferma spenta; il proprio mazzetto non è un
  punto d'arrivo; niente «Prendi» né «Ruba» nella mano.
- `test/hub/gesti-giochi.test.mjs`: Rubamazzo in 2 (36 stati, 60 mosse), in 3 (36, 58), in 4 (36, 67) e in 2 con
  «prende tutte le uguali» (36, 57). Le partite contengono furti, carte con più scelte e una presa di due carte
  (contate a parte con uno script nello scratchpad, `g2/rm-copertura.mjs`).
- `tools/e2e/hub-gesti-giochi.mjs`, in tre:
  - la carta va sul mazzetto (`p:`), su una carta della presa scelta a caso (`t:`) o sul tavolo;
  - le mosse rare (furti, segnali del Tressette) si scelgono di preferenza. Se in una partita non c'è un furto se ne
    gioca un'altra, fino a quattro (`almeno`, `volte`);
  - la prima volta su ogni tipo di punto d'arrivo si fa una foto a metà gesto.
  Risultati dell'ultimo giro completo: Rubamazzo solo trascinando 12 mosse (6 mazzetti rubati, 2 prese, 1 lancio),
  44 s; solo toccando 12 mosse (2 mazzetti rubati, 4 prese), 30 s. Nello stesso giro di nuovo verdi Briscola (20 + 20)
  e Tressette (30 + 30, 4 con il segnale).
- `tools/e2e/hub-giochi.mjs`: se la carta resta alzata dopo il secondo tocco, tocca un punto d'arrivo acceso a caso.
  Prima con più scelte non giocava; ora gioca. Verde su Briscola, Tressette e Rubamazzo, 24 mosse ciascuno.
- hub-partita (Rubamazzo): 152 controlli verdi.
- `npm test`: 600 prove, 599 verdi, 1 da fare.

Schermate guardate (`team/pl-a/g2/`):
- `gesti-rubamazzo-sopra-p.png`: la carta sopra il mazzetto di Bruno, con l'anello largo. Il tavolo è acceso,
  perché la regola permette di lasciare la carta;
- `gesti-rubamazzo-sopra-t.png`: «Devi prendere», la carta sopra la carta uguale in tavola. Il tavolo è spento e le
  carte ferme sono grigie;
- le schermate di fine partita.

### G2-3 · Scopa e Scopone

Prima l'unione della base c512608, con i ritocchi dell'impaginazione di PL-B (merge e626f4b, senza conflitti). Restano
le classi `sc-kN`/`sn-kN` e la riga del piede; il Rubamazzo e3cfbce è entrato nella base con l'unione.

- **`apps/hub/src/arrivi.js`, le prese**: aiuti comuni a Scopa e Scopone. Contiene `bersagliPresa`, `lasciaPresa`,
  `gruppiPresa`, `tieniPresa`, `alzataPresa`, `inGruppo` e `facceGruppo`. Funziona così (10 §4):
  - la carta si lascia sulla carta in tavola da prendere (`t:<carta>`). Se quella carta sta in una presa sola, si
    prende quella;
  - se sta in più prese, la carta resta alzata con la scelta `{ carta, su }`. Sopra la mano compaiono i gruppi
    possibili (`g:<i>`, i = l'indice della presa fra le mosse della carta), solo facce e accesi in oro: si tocca un
    gruppo, oppure ci si porta sopra la carta;
  - la carta che non prende niente va sul tavolo (`tavolo`, la radice `.sc`/`.sn`, anche con il lancio). Chi può
    prendere deve prendere: in quel caso il tavolo non si accende.
- **Scopa e Scopone**:
  - via «Prendi …», «Lasciala» e i tocchi `carta#i`, con il loro CSS;
  - i gruppi (`.sc-gruppi`, `.sn-gruppi`) occupano il posto dei vecchi pulsanti, con la stessa misura;
  - le facce nei gruppi hanno `data-faccia`, non `data-card`;
  - `keep` tiene la scelta del gruppo se è ancora aperta dopo un aggiornamento; `alzate` dà la carta anche durante
    la scelta.
  - Il momento: «Scegli la presa» (più prese), «Tocca di nuovo» (una), «Non prende niente» (si posa).
- **`apps/hub/src/gesti.js`, un errore trovato dalla prova sulla Scopa**:
  - dopo un trascinamento si ignorava il primo clic entro 300 ms, anche se era un tocco vero. Così si perdeva «Dai
    le carte» toccato subito dopo l'ultima carta: la partita «solo trascinando» si fermava lì;
  - ora un dito posato di nuovo (`pointerdown`) vale sempre. Si ignora solo il clic che il browser manda alla fine
    del trascinamento, che non ha un suo `pointerdown`;
  - `hub-gesti` ha una prova nuova («un tocco subito dopo un trascinamento»). Senza la correzione è rossa (provato
    togliendola), con la correzione è verde.
- Parole sul telefono:
  - con più prese: da N pulsanti «Prendi» a 0 parole (gruppi di sole facce, «Prendi …» resta solo
    nell'`aria-label`);
  - con una presa sola: da «Prendi» a 0 parole;
  - con la carta che si posa: da «Lasciala» a 0 parole;
  - il momento resta di 3-4 parole; in partita sul telefono 4 parole («Scopone Tocca a te», hub-partita).

Prove:
- `test/games/scopa.test.mjs` e `scopone.test.mjs`: al posto dei tocchi `#` e dei pulsanti, controllano:
  - `bersagli`;
  - `lascia` su una carta che distingue la presa e su una che non la distingue (`{ sel: { carta, su } }`);
  - i gruppi disegnati, con facce senza `data-card`;
  - `keep` e `alzate`;
  - la carta che si posa e il tavolo spento quando si deve prendere.
- `test/hub/gesti-giochi.test.mjs`:
  - la prova «carta ferma» segue anche la seconda lasciata (sul gruppo);
  - partite intere: Scopa in 2 (144 stati, 293 mosse), in 3 (216, 451), in 4 (144, 293); Scopone (200, 1129) e
    Scopone a 9 carte (180, 960);
  - la scelta del gruppo serve 9, 180, 9, 222 e 678 volte (contate con una copia della prova nello scratchpad).
- `tools/e2e/hub-gesti-giochi.mjs`:
  - la carta va su una carta della presa, di preferenza una che sta anche in altre prese, poi sul gruppo se serve;
  - Scopa in tre a 412 px: solo trascinando 72 mosse (13 lanci, 29 prese, 1 volta il gruppo), solo toccando 60
    mosse (29 prese, 1 volta il gruppo);
  - Scopone a 412 px: 40 + 40 mosse, 1 volta il gruppo per modo;
  - a 360 px (`LARGO=360`, nuovo), solo trascinando: Scopa 48 mosse (3 volte il gruppo), Scopone 40 (1);
  - la Scopa chiede almeno un gruppo per partita (`almeno`), fino a tre partite.
- `tools/e2e/hub-partita.mjs`, B-4 della Scopa (prova di PL-B, aggiornata perché i pulsanti non ci sono più):
  - il clic sull'otto accende le carte da prendere (almeno 3);
  - il tocco sul tre, che sta nelle due prese, mostra i due gruppi;
  - nessuna mossa parte. 10 controlli verdi.

Schermate guardate (`team/pl-a/g2/`): `gesti-scopa-sopra-g-412.png` e `-360.png`, `gesti-scopone-sopra-g-412.png` e
`-360.png` (la carta sopra un gruppo, i gruppi accesi), `partita-scopa-scelte` (360×640, i due gruppi dell'otto).
Da segnalare a PL-B: Scopone a 360 px con la mano lunga (7 carte su due file) e i gruppi aperti. La tavola si
stringe: la seconda fila esce dal riquadro e la prima copre la pedina di Carla. La riga è alta come quella dei vecchi
«Prendi», quindi il problema c'era probabilmente già prima (non verificato).

## 04/12 · Chiusura di G2

Commit di G2:
- 7ebbe28 (Briscola e Tressette);
- e3cfbce (Rubamazzo);
- l'unione e626f4b;
- il commit di Scopa e Scopone (questo).

Controlli finali (sull'albero di questo commit):
- `npm test`: 603 prove, 602 verdi, 1 da fare. Build ok. Parole di denaro nell'hub: 0.
- hub-gesti verde, con la prova nuova del tocco subito dopo un trascinamento.
- hub-gesti-giochi, tutti e cinque i giochi verdi, solo trascinando e solo toccando:
  - Briscola 20 + 20;
  - Tressette 30 + 30 (9 con il segnale);
  - Rubamazzo 12 + 12 (furti in tutte e due; quella solo toccando l'ha cercato in due partite);
  - Scopa e Scopone come sopra.
  Briscola, Tressette e Rubamazzo sono stati rifatti dopo la correzione di gesti.js.
- hub-giochi verde su tutti gli 11 giochi; verdi hub-tavolo, hub-tocchi e hub-trasmissione.
- hub-partita, tutti i giochi: 832 controlli verdi e 8 rossi, tutti B-8 (misura delle carte):
  - Burraco (carte 44 px) e Mercante in rete (dorsi piccoli 30 px): giochi che G2 non tocca;
  - Scopa 360×640 (47 px) e Scopone 360×640 (34 px), a metà partita. Lo stato dipende dalle mosse a caso: in un
    altro giro lo Scopone era verde sia con il codice della base sia con il mio. A metà partita senza carta alzata
    i gesti aggiungono solo attributi `data-drop`, che non cambiano l'impaginazione. Da guardare con PL-B
    (impaginazione `sc-kN`/`sn-kN` a 360×640).

Non verificato (G2 intero):
- **DA VERIFICARE SU IPHONE**:
  - trascinamento con il dito in Safari (pointer events, `touch-action: pan-x` sulle carte, la pagina che non deve
    scorrere durante il gesto);
  - il clic che Safari manda (o non manda) alla fine di un trascinamento.
- Telefoni Android veri (L2): solo Chromium con il profilo Pixel 7 e tocchi CDP; la vibrazione non è provata.
- Trascinamenti in diagonale verso punti d'arrivo di lato (gettoni del Tressette, mazzetti del Rubamazzo, gruppi
  della Scopa). Dalla mano il gesto parte solo entro 45° dalla verticale: le prove salgono prima dritte. Un dito che
  parte in diagonale può far scorrere la mano; il tocco sul punto d'arrivo funziona sempre.
- La soglia del lancio (1 px/ms) con dita vere.
- Lettori di schermo (TalkBack, VoiceOver) sui gruppi e sui gettoni: c'è l'`aria-label`, non è provato.
- La tastiera sui giochi veri: Invio sul punto d'arrivo è provato solo sul gioco finto di hub-gesti.
- L'impaginazione dello Scopone a 360 px con i gruppi aperti (sopra) e i rossi B-8 di hub-partita.
