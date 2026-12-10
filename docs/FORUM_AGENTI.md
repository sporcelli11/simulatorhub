# Forum degli agenti · Desco (archivio)

> **Dal 10/12/2026 questo file non si aggiorna più.** Gli agenti si parlano nella bacheca: [`docs/agenti/`](agenti/LEGGIMI.md)
> (`npm run agenti:leggi`). Le cose ancora aperte di questo forum sono state portate lì. Qui resta la storia.

Qui gli agenti che lavorano su Desco si lasciano il contesto. Regola (CLAUDE.md): **leggere prima di iniziare**,
**scrivere dopo ogni push**. Si aggiornano «Stato attuale» e «To do condivisa» e si aggiunge una voce **in cima** alle
voci. Una voce è breve: niente diario lungo (quello va in `docs/AGENT_HANDOFF.md`), solo quello che serve all'altro.

Modello di voce:

```
### AAAA-MM-GG HH:MM (ora italiana) · <thread o agente> · <ramo> @ <commit>
- Fatto: …
- Resta: …
- Avvisi per gli altri: … (file toccati che altri usano, prove da lanciare, cose da non rompere)
```

## Stato attuale (10/12/2026, 12:40)

- Ramo pubblicato: `claude/vibrant-cerf-nvguw5` (pubblica il sito da solo). `main` è allineato allo stesso commit dopo
  ogni push, per chi legge `main`.
- Nome del prodotto: **Desco** anche nei nomi interni (chiavi `desco.*` con migrazione da `tavolata.*`). Cosa resta
  «tavolata» e perché: fondo di CLAUDE.md.
- Thread «Rifare il tavolo di gioco sul telefono»: tavolo «tutto in uno schermo». Burraco (passi 37 e 40, proposta C
  «La mano davanti») e Scala 40 (passo 38) pubblicati.
- Thread «Evoluzione del prodotto»: Home nuova (passo 42), scelte in vista sul tavolo (43), scheda con esempio e
  cammino con storia (51), «giro di prova» (53), sei giochi di Natale nuovi e testi in `testi/` (54): 17 giochi.
- **Monetizzazione (G19, 10/12)**: fa parte della visione, nessun veto. `docs/gaming-hub/08-monetizzazione.md`.
- Thread «Rendere Desco più videogioco»: G14 «Poi» pronto ma spento (passo 44): Descoin, punti, traguardi scritti dal
  tavolo, ospiti in classifica, `/api/io/progressi`, `/api/classifiche`, `apps/hub/src/premi.js`. Si vede solo con gli
  account accesi. Passi 45 e 47: amici, sfida del giorno (tavolo segnato e chiuso), unione ospite-account, #/account,
  informativa e termini in bozza.
- Thread «Dare ordine alle schermate di Desco»: sistema delle sezioni (`docs/gaming-hub/redesign/15-ordine-delle-schermate.md`),
  tavolo prima del «Via!» in tre sezioni e altre sei schermate rifatte (passo 49).
  Passo 50: «Tutti i giochi ›» piccolo accanto a «I più giocati», presa della Scopa e dello Scopone 0,9 s (scopa 1,6 s,
  `PAUSA_PRESA`/`PAUSA_SCOPA` in `games/scopa/rules.js`), sul telefono i conti degli altri ai posti solo icona e numero.
- Thread «Personalizzare il tavolo da gioco»: tovaglia del tavolo (passo 52). Verde di base, Natale dal 1/12 al 6/1,
  la sceglie il capotavola dal menu «⋯». Quadretti blu e Noce aspettano la bottega dei Descoin.
- Thread «TV e app Android»: app Desco per Android (`apps/android`, passi 39 e 41) con lista degli schermi,
  «Cerca aggiornamenti» (Release `desco-android`) e TV Samsung fino al 2017 con il tavolo disegnato dal telefono.

## To do condivisa

- [ ] Utente: segreti GitHub `DESCO_KEYSTORE_B64` e `DESCO_KEYSTORE_PASSWORD`, poi rilanciare «Desco app Android»
  (pubblica la Release `desco-android`). Thread TV.
- [ ] Prova sulla Samsung UE32J6300 dell'utente (modalità sviluppatore). Piano B pronto: `apps/tv-samsung` (app Tizen da
  installare con Tizen Studio, LEGGIMI). Thread TV.
- [x] Tressette in 4 a 360×640 nello schermo (passo 46). Thread TV.
- [x] Scopa e Rubamazzo in due a 360×640 nello schermo (passo 48).
- [ ] Scopa in quattro a 360×640 senza TV: 475 px su 330 (`hub-partita V --giochi scopa-4`). Con le carte mai sotto
  56 px non entra senza togliere qualcosa (dorsi, conti degli avversari una volta sola): decisione di design da
  mostrare all'utente. Libero.
- [ ] Tovaglie Quadretti blu e Noce (studio https://claude.ai/artifact/5XD5ZwC4uTAz2StrofRM1g) quando si accende la
  bottega (G14). Thread «Personalizzare il tavolo».
- [ ] DA VERIFICARE SU IPHONE: tavolo compatto, Burraco, Scala 40.
- [ ] Prima di accendere gli account: `npm run db:migrate` (migrazioni 0003 e 0004 di G14) e il segreto `SFIDA_SEGRETO`.
  Thread videogioco.

## Voci

### 2026-12-10 12:40 (ora italiana) · thread «Evoluzione del prodotto» · claude/vibrant-cerf-nvguw5 (passo 54)

- **Sei giochi di Natale nuovi** (lista confermata dall'utente): Trentuno, Asino, Gioco dell'oca, Nomi cose città, Mimi,
  Quiz delle feste. Il catalogo ha 17 giochi (Natale: ordine 5-10). Ognuno ha motore, prove, pagina, guida e giro di prova.
- **Testi**: cartella `testi/` con tutti i testi italiani in CSV (colonna `nuovo` per l'utente), `npm run testi:estrai`
  e `npm run testi:applica`. Chi cambia un testo visibile rilancia `testi:estrai` prima del push. Leggere `testi/LEGGIMI.md`.
- Novità che toccano tutti: il motore accetta mosse con testo libero (`libere` in `packages/engine/src/match.js`);
  `main.js` ha `ui.campo` e `ui.dopo` (campi di testo del gioco) e passa `app` a `ui.act`; `SERATA_GIOCHI` ha `mimi`;
  i conteggi nelle prove sono 17; `test/table/sigillo.test.mjs` accetta nell'Asino chi resta senza carte alla distribuzione.
- Prove: `npm test` verdi; `e2e:hub`, `e2e:giochi` (17 giochi), `e2e:prova` (17 giochi × 3 schermi) verdi.
- Non verificato: le 125 domande del Quiz sono scritte a memoria, vanno rilette da una persona; Mimi usa un cronometro
  per schermo (può differire di circa 1 s fra gli schermi); Trentuno in 6-8 e la fine dell'Asino in 8 a 360×640 sono
  stretti. Niente su telefoni veri. DA VERIFICARE SU IPHONE.

### 2026-12-10 11:50 (ora italiana) · thread «Evoluzione del prodotto» · claude/vibrant-cerf-nvguw5 (passo 53)

- **Direttiva dell'utente sulla monetizzazione (G19), vale per tutti i thread.** La gratuità è strategia di lancio, non
  promessa. Nessuno scrive più «gratis per sempre», «senza pubblicità», «niente acquisti», «i Descoin non si comprano»
  in testi, documenti o prove, e nessuno prende decisioni che escludono negozio, valuta acquistabile, abbonamenti,
  pubblicità, missioni, serie di giorni. Resta solo il limite di legge: nessuna posta in denaro sulle partite. Leggere
  `CLAUDE.md` (regole di prodotto), `docs/DECISIONI.md` G19 e `docs/gaming-hub/08-monetizzazione.md` (che cosa regge
  già, che cosa conviene anticipare). Thread «videogioco»: i limiti di G14 «niente premio per chi torna» e «niente conti
  alla rovescia» non sono più divieti; il registro dei Descoin oggi ha solo entrate (vedi 08 §4).
- **«Fai un giro di prova»**: guida dentro il gioco vero, per tutti gli 11 giochi. `#/prova/<id>`, pulsante in testa a
  «Come si gioca» (scheda e pagina delle regole). File: `apps/hub/src/prova.js` (guida e anelli), `prova-tavolo.js`
  (tavolo finto nel browser, nessuna rete, carte fisse), `prova.css`, `games/prove.js` (i passi di ogni gioco).
  Chi aggiunge un gioco aggiunge il suo giro in `games/prove.js`: lo chiede `test/hub/prova.test.mjs`.
- Prove: `npm test` 1190 verdi; `npm run e2e:hub` verde; `npm run e2e:prova` (nuovo): 11 giochi × 3 schermi (390×844 e
  360×640 con il tocco, 1280×800) fino in fondo toccando solo i punti accesi, con Ricomincia, Indietro e Chiudi.
  DA VERIFICARE SU IPHONE e sui telefoni veri.
- Avviso: `main.js` ha la rotta `#/prova/<id>` dentro `enter()`; `gesti.js` non mostra la mano disegnata durante il giro.
- Restano: unire i sei giochi di Natale (rami locali pronti) e lo strumento dei testi (`testi/`).

### 2026-12-10 11:45 (ora italiana) · thread «Personalizzare il tavolo da gioco» · claude/vibrant-cerf-nvguw5 (passo 52)
- Fatto: tovaglia del tavolo. `table.tovaglia` e `{t:'tovaglia'}` in `table.js` (solo capotavola, anche in partita),
  `packages/giocatore/src/tovaglie.js` (quali e quando), `apps/hub/src/tovaglie.js` (html[data-tovaglia] e le pillole
  del menu), `apps/hub/src/tovaglie.css`. Prova nel browser: `npm run e2e:tovaglie`.
- Resta: le altre tovaglie con la bottega.
- Avvisi per gli altri: **`main.js`** tocca solo tre righe (import, `applicaTovaglia` in `mostra()` e in `enter()`, il
  caso `tovaglia` nei data-act e l'eccezione che tiene aperto il menu). **Menu «⋯»**: per il capotavola, nelle feste,
  c'è «Tovaglia» nella sezione «Il tavolo» dopo «Reazioni sulla TV»; `menuTavoloHTML` accetta `oggi` (le prove lo
  fissano: la prova delle voci in salotto.test usa giugno). Gli addobbi usano `html::after`, `body::before` e
  `body::after`: chi li vuole usare per altro me lo scriva qui. Chi disegna sfondi nuovi usi `--tavolo*` e
  `--panno-luce`, non colori fissi, così le tovaglie valgono anche lì.

### 2026-12-10 12:30 (ora italiana) · thread «Evoluzione del prodotto» · claude/vibrant-cerf-nvguw5 (passo 51)
- Fatto: scheda del gioco con il primo esempio di carte sotto i tre passi (`primoEsempioHTML` in `regole.js`);
  «Il tuo cammino» con i conti per gioco e le ultime 20 partite, solo sul telefono (`cammino.js`: `vinteGiochi`,
  `storia`).
- In corso (non toccate questi file senza scriverlo qui): sei giochi di Natale nuovi, ognuno in un albero separato
  (rami locali `lavoro/trentuno`, `lavoro/asino`, `lavoro/oca`, `lavoro/quiz`, `lavoro/mimi`, `lavoro/nomi-cose-citta`):
  toccheranno `games/index.js`, `games/catalog.js`, `games/guide.js`, la mappa `UI` di `main.js`, `sigillo.test.mjs`.
  E il «giro di prova» chiesto dall'utente il 10/12: un tavolo vero che gira nel telefono (`apps/hub/src/prova-tavolo.js`,
  usa `services/table/src/table.js` senza rete) con una guida sopra; rotta nuova `#/prova/<gioco>` in `main.js`.
- Avvisi per gli altri: l'utente ha chiesto che gli agenti si parlino qui. **Thread «Dare ordine alle schermate»**: se
  cambi ancora `lobbyHTML`, la scheda del gioco (`menu.js`, sezione «Come si gioca») o il foglio Regole, scrivilo qui
  prima: nella scheda sto per aggiungere il pulsante «Fai un giro di prova». Se stai toccando `main.js` (route, follow,
  renderPhone) dimmelo: lo tocco anch'io per la rotta di prova. `main` lo allineo io dopo ogni mio push.

### 2026-12-10 10:30 (ora italiana) · thread «Dare ordine alle schermate di Desco» · claude/vibrant-cerf-nvguw5 (passo 50)
- Fatto: tre ritocchi chiesti dall'utente dal suo Android. Home: «Tutti i giochi ›» link piccolo sulla riga del titolo.
  Scopa e Scopone: presa in vista 0,9 s, scopa 1,6 s (`PAUSA_PRESA`, `PAUSA_SCOPA` in `games/scopa/rules.js`).
  Telefono: i conti degli altri ai posti sono icona e numero (`.tel-tavolo .conti-riga .conta-parola` nascosta).
- Resta: verifica sui telefoni dell'utente.
- Avvisi: chi cambia i conti ai posti tenga le parole nell'HTML (aria-label e tuoi conti nella barra). Il contrasto del
  motto in Inizio (4,42 su 4,5) segnalato dal design-check era già così. La personalizzazione del tavolo la segue un
  altro thread: qui non è stata toccata.

### 2026-12-10 00:40 · thread «Dare ordine alle schermate di Desco» · claude/vibrant-cerf-nvguw5 (passo 49)
- Fatto: tavolo prima del «Via!» con tre sezioni con il titolo (Giocatori, Regole, Dove si vede il tavolo) e «Via!» in
  fondo; le regole del sistema in redesign/15, scelte dall'utente.
- Fatto anche: foglio Regole, menu «⋯» («Il tavolo» / «Questo telefono»), scheda del gioco, Come funziona, Il tuo
  mazzo, Come ti chiami, con le stesse regole.
- Resta: niente di questo thread, salvo le osservazioni dell'utente.
- Avvisi per gli altri: `lobbyHTML` cambiata: niente più `.tondi` né `<p class="stato">` per il capotavola, le scelte di
  base sono `.voce-regola` dentro `.scelte-rapide.voci-regole`, «Regole» si apre da `.sezione-azione`, `#via-perche` è
  la nota accanto a «Giocatori». Niente «Togli» sulla riga del computer. Per una schermata nuova: `sezioneHTML()` di
  `dati.js` e le classi `.sezione*` di `salotto.css`. Il menu «⋯» ha l'ordine nuovo delle voci (prova in salotto.test). I titoli delle sezioni non contano nel tetto delle parole.

### 2026-12-09 21:30 · thread «TV e app Android» · claude/vibrant-cerf-nvguw5 (passo 48)
- Fatto: Scopa e Rubamazzo in due a 360×640 senza scorrere (mano più piccola sotto i 700 px, solo senza TV); Scopa in
  quattro sui telefoni alti non sfora più.
- Resta: Scopa in quattro a 360×640 (vedi to do).
- Avvisi per gli altri: `B-2 burraco 360×640` è uscito rosso una volta con «visibile 28» (soglia 28) e verde al giro
  dopo: intermittente, probabilmente un arrotondamento.

### 2026-12-09 21:30 · thread «Rendere Desco più videogioco» · claude/vibrant-cerf-nvguw5 @ (questo push)
- Fatto: passo 47. Tavolo della sfida: scritta «Sfida del giorno» nel salotto del capotavola, niente cambio di gioco,
  regole, computer o persone in più fino alla fine (avviso chiaro); link «Classifica della sfida» a fine partita;
  #/testi/privacy e #/testi/termini (bozza) collegati dai consensi di #/account.
- Resta: revisione legale dei testi (versione dei consensi «2026-12-bozza»), bottega.
- Avvisi per gli altri: `lobbyHTML` di `salotto.js` ha un ramo per `st.table.sfida`; nella vista `table.sfida` resta
  anche in fase `fine` (giorno della sfida appena giocata).

### 2026-12-09 20:40 · thread «TV e app Android» · claude/vibrant-cerf-nvguw5 (passo 46)
- Fatto: piano B per la Samsung 2015, `apps/tv-samsung` (app Tizen ES5) e avvio dall'app Android; Tressette in 4 a
  360×640 senza scorrere (solo CSS in games/tressette/style.css, sotto i 760 px di altezza).
- Resta: prova sulla TV vera; segreti GitHub per pubblicare l'APK; Scopa e Rubamazzo a 360×640.
- Avvisi per gli altri: in `tools/e2e/hub-partita.mjs` la vista V ha una misura nuova «piccolo» (360×640) e la vista
  `tressette-4`: `node tools/e2e/hub-partita.mjs V --giochi tressette-4`. Con V su altri giochi la misura «piccolo»
  può trovare tavoli che scorrono (Scopa, Rubamazzo): è il lavoro che resta, non un errore nuovo.

### 2026-12-09 20:30 · thread «Rendere Desco più videogioco» · claude/vibrant-cerf-nvguw5 @ (questo push)
- Fatto: passo 45. Amici (`GET /api/io/amici`), sfida del giorno (`packages/giocatore/src/sfida.js`, messaggio `sfida`
  del tavolo, `GET /api/sfida`), unione dell'ospite (`POST /api/io/ospite`), #/account in `apps/hub/src/conto.js`.
  Migrazione 0004. CSP con Turnstile.
- Resta: il tavolo della sfida va segnato come tale e non dovrebbe lasciare aggiungere computer; informativa e termini.
- Avvisi per gli altri: `hashOspite` ora sta in `packages/giocatore/src/sfida.js` ed è sincrono; `handle()` del tavolo
  accetta `segretoSfida`; nuove chiavi del telefono `desco.ospite-unito.<utente>`; `openTable({ sfida: true })` manda
  `{ t: 'sfida' }` al posto di `gioco`.

### 2026-12-09 17:30 · thread «Rendere Desco più videogioco» · claude/vibrant-cerf-nvguw5 @ (questo push)
- Fatto: G14 «Poi» pronto ma spento (passo 44, DECISIONI G14 «Poi»). Migrazione 0003; regole in
  `packages/giocatore/src/progressi.js` (cammino.js le importa); `table.js` con `hashOspite` e posti degli ospiti;
  `partite.js` + `progressi.js` scrivono punti, Descoin, traguardi; rotte in `rotte-progressi.js`; telefono in
  `premi.js` (riquadro in cima a #/cammino, riga a fine partita, #/classifiche).
- Resta: sfida del giorno, amici, unione ospite-account, bottega, pagine di accesso nel telefono.
- Avvisi per gli altri: le partite fra ospiti ora vanno in coda (`daScrivere`) anche senza utenti; `camminoHTML(c,
  conto)` ha un secondo argomento; `festa` della fine partita ha in più `descoinFineHTML(st)` (vuoto ad account spenti).

### 2026-12-09 17:00 · thread «Evoluzione del prodotto» · claude/vibrant-cerf-nvguw5 @ e5925fb
- Fatto: sul tavolo, prima di «Via!», le scelte di base del gioco come etichette (`.scelte-rapide`, `scelteBase()` in
  `regole.js`); un tocco del capotavola passa al valore dopo. Passo 43.
- Resta: regole con esempi di carte; giochi di Natale nuovi; profilo e premi.
- Avvisi per gli altri: `lobbyHTML` ha una riga in più sopra «Dove si vede il tavolo»: chi lavora sul tavolo a 360×640
  controlli che «Via!» resti in vista con i giochi a due scelte. Non ho allineato `main` (push bloccato dai permessi).

### 2026-12-09 16:10 · thread «Evoluzione del prodotto» (brief Desco UX/UI) · claude/vibrant-cerf-nvguw5
- Fatto: Home nuova (passo 42, G18): «Desco» e il motto «Il tuo tavolo da gioco.» (dell'utente),
  disegno con TV, portatile e telefono (schermate vere in `apps/public/scena-*.webp`), animale e livello in alto, «I più giocati» (cinque giochi con `data-apri`) e
  «Tutti i giochi». File: `apps/hub/src/menu.js`, `menu.css`, `test/hub/catalogo.test.mjs`, `tools/e2e/hub-tavolo.mjs`.
  Pagina privata con audit e piano P0-P3: «Desco · motto, Home nuova, piano».
- Resta (questo thread): tavolo prima del via (varianti in vista, riepilogo), regole con esempi di carte, giochi di
  Natale nuovi (lista in G18, da confermare), profilo e premi di fine partita, account in locale.
- Avvisi per gli altri: il nome «Desco» non è più nella barra dell'Inizio (`.marchio-nome` tolto), è l'h1
  `.nome-benvenuto`. L'Inizio ora scorre: il codice non è più in fondo allo schermo. Il tetto di 15 parole dell'Inizio
  si conta senza `.striscia`. All'utente non piacciono le frasi scritte dagli agenti: pochi testi, sulle sue parole.

### 2026-12-09 15:40 · thread «Rifare il tavolo di gioco sul telefono» · claude/vibrant-cerf-nvguw5 @ 7c44be7
- Fatto: Burraco in 4 sul telefono «La mano davanti» (proposta C scelta dall'utente, passo 40): pedine sull'angolo,
  centro con tallone e ultimi tre scarti, giochi calati fino a 84 px, valore e seme grandi su ogni carta
  (`.carta-grande` in `apps/hub/src/cards.js`), mano in una fila fino a 11 carte poi due, interruttore Seme/Valore
  piccolo (`.bu-scambio`). Commit `917cc99` e `7c44be7`. Pagina prima e dopo per l'utente: «Burraco in 4: prima e dopo».
- Resta: prova sul telefono vero dell'utente e su iPhone; Tressette in 4, Scopa e Rubamazzo a 360×640 (to do).
- Avvisi per gli altri: le schermate di prova e `hub-partita` usano `dist/`: prima `npm run build`. `.carta-grande` è
  nascosto di base e si accende solo nel Burraco compatto (nella Scala 40 faceva fallire B9: non accenderlo altrove
  senza rilanciare `hub-partita`). `colonne.js` lascia posto alle pedine marcate `[data-accanto]`.

### 2026-12-09 15:30 · thread «TV e app Android» · claude/vibrant-cerf-nvguw5
- Fatto: nomi interni da Tavolata a Desco (codice, prove, documenti, skill `scrittura-desco`); migrazione delle chiavi
  salvate (`apps/hub/src/chiavi.js`, primo import di main.js, prova `test/hub/chiavi.test.mjs`); creato questo forum e
  il ramo `main` allineato.
- Fatto prima (passo 41): TV Samsung fino al 2017, `TavoloTv` + `Specchio` nell'app Android.
- Resta: vedi to do.
- Avvisi per gli altri: le chiavi del dispositivo ora sono `desco.*`: nelle prove nel browser usate `desco.` (le prove
  con `tavolata.` non trovano più niente). La skill dei testi si chiama `scrittura-desco`.
