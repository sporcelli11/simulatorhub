# Rinnovo dei giochi di Natale · esperienza comune (telefono e TV)

Studio di sola lettura del 22/12/2026. Fonti: tutte le schermate della cartella `base/` (film della TV, foto di TV e
telefono) e il codice comune di `apps/hub/src/`. **Nessuna prova è stata lanciata e nessun codice è cambiato.**
Le righe citate sono quelle del ramo `claude/project-thread-0xr3md`.

Come leggere: **certo** = si vede in una schermata e la causa è nel codice, oppure lo dice il codice da solo.
**Da provare** = ipotesi dal codice, mai vista girare. I film giocano le mosse ogni 400 ms: una scena «in ritardo» nel
film può non esserlo a ritmo umano.

## 1. In breve

1. Le regole di regia ci sono e sono buone (13 §12). Il problema è che **valgono solo quando la scena si apre**: se poi
   il tavolo cambia sotto, la scena resta dov'era. Da qui nascono quasi tutte le sovrapposizioni viste.
2. La partita **non ha un inizio e non ha una premiazione**: comincia con «Mazzo sigillato» e finisce con una tabella.
3. **La TV è muta** in tutti i giochi, tranne la voce della Tombola, e i suoni del telefono non partono nei giochi di Natale.
4. Lo spazio della TV è distribuito in colonne alte e quasi vuote, mentre le scritte utili sono piccole.
5. I pezzi buoni esistono già (scene, figurine, arene, conti, coppa). Conviene **consolidarli**, non aggiungere altro.

## 2. Difetti certi

| N | Che cosa succede | Dove | Causa |
|---|---|---|---|
| D1 | TV, Cucù: «La più bassa» copre le righe 2-4 del foglio della fine | `scena.js:371` | a fine partita non si aprono scene nuove, ma quella già aperta non si chiude; lo strato (`scena.css:7`) ha lo stesso z-index del foglio (`tv.css:85`) e viene dopo nella pagina |
| D2 | TV: il foglio della fine taglia le ultime righe. Cucù: metà dell'ultima mano e tutto «Ancora? Decide»; Cavadduzzu: «Ancora?» | `tv.css:86` | `max-height: 92vh; overflow: hidden`: ciò che non entra sparisce, e l'ultima cosa è proprio la nota di `tv.js:44-47` |
| D3 | TV, Quiz: «Ultima domanda» sta sopra la domanda, «Nessuno!» sopra i nomi | `games/quiz/ui.js:55` + `scena.js:259-261, 354` | l'orologio sparisce alla chiusura e tutto sale di circa 80 px sotto la scena; il controllo «che cosa copro adesso» conta solo gli elementi di peso ≥ 1 coperti **per almeno un terzo**: una domanda larga tutta la TV non ci arriva mai, i nomi (peso 0,6 e 0,3) non contano |
| D4 | TV: le etichette coprono dorsi, coppie, targhette dei posti (Trentuno, Cucù, Asino; Sette e mezzo: «Sballato» tocca la pedina) | `scena.js:228-241`, `cards.js:99` | i dorsi non hanno `data-card`, quindi non sono protetti; `.targhetta` non è nell'elenco |
| D5 | TV, Sette e mezzo: a mano nuova le carte vecchie restano come fantasmi sopra i dorsi nuovi (film 02 e 03) | `motion.js:231-247, 283-291` | `vaVia` manda le carte da chi prende; qui non prende nessuno e sulla TV `.tel-conti` non c'è: svaniscono sul posto, sopra le nuove |
| D6 | Nei giochi di Natale le carte distribuite non partono dal mazzo | `motion.js:97` | `MAZZO` elenca solo i mazzi dei giochi vecchi: mancano `.cu-mazzo`, `.sm-mazzo`, `.tr-mazzo`, `.cv-mazzo` |
| D7 | Il suono «carta» non parte mai negli 11 giochi | `main.js:732` | suona solo per le mosse di tipo `gioca`: nessuno dei loro `rules.js` ne ha una (controllato) |
| D8 | La TV non suona mai, neanche alla fine | `main.js:324-325` | «fine» solo se `tel`; sulla TV c'è solo `leggi()` della Tombola |
| D9 | Il telefono vibra a ogni mossa anche con «Silenzioso» | `main.js:726, 920` | `navigator.vibrate?.(15)` senza `silenzioso()`; `turno.js` e `guardia.js` invece lo rispettano |
| D10 | Chi perde una vita vede solo un numero che cambia | `motion.js:333-338` | `cresciuto()` fa saltare solo i conti che crescono |
| D11 | TV, Tombola: la pallina esce dal bordo alto dello schermo | `arene.css:46` | `translateY(-1.1rem)` dentro l'SVG: lì il rem vale unità del disegno (vietato da `18-arene.md`). Stesso errore, da provare a schermo, in `ar-faville` (`arene.css:82`) |
| D12 | «Impronta 6ca7 3f60» e «Tavolo ZJXQM» sempre in vista in partita, e l'impronta anche sopra la fine | `tv.js:96-99, 114, 118` | scelta G13 e codice per chi arriva: utili prima e dopo, non durante |
| D13 | La prima cosa che si legge all'inizio è «Mazzo sigillato» | `tv.js:115` | è l'unico avvio comune |
| D14 | Coppa d'oro e «Nessuno aveva scelto il vincitore» | `games/cavadduzzu/ui.js:123` | `coppaFine()` senza guardare se c'è un vincitore; il titolo va su due righe e aggrava D2 |
| D15 | Telefono con la TV: panno verde vuoto (Oca: solo quattro nomi; Trentuno: una frase, mentre mazzo e pozzo stanno sotto) | `partita.js:182`, `games/oca/ui.js:192-195`, `games/trentuno/style.css:89-90` | il guscio dà al tavolo la stessa altezza anche quando il gioco ci mette una riga; `ESSENZIALE_CON_TV` copre solo i giochi di prese |
| D16 | Frasi che nessuno deve leggere, in posti buoni della TV | `games/cucu/ui.js:430`, `games/sette-e-mezzo/ui.js:208`, `games/mercante-in-rete/ui.js:32` | «Gettoni di gioco, senza valore.» e simili per tutta la partita |
| D17 | Il tavolo salta in verticale da una fase all'altra (Quiz con e senza orologio, Mercante, Mimi, riepilogo del Sette e mezzo) | CSS dei giochi | contenuto centrato e di altezza variabile: nessuno tiene il posto a ciò che sparisce |

Verificati e **confermati** anche questi, che sono scelte di disposizione e non errori: TV del Mercante mezza vuota
durante l'estrazione (le 4 carte in vendita sono un numero, non carte); TV di Nomi cose città con la sola lettera
grande; colonne altissime di Cucù, Asino, Trentuno e Mimi (occhio: 60-70% di panno senza niente).

**Vanno bene e non si toccano**: tabellone e numeri della Tombola, tabellone dell'Oca, domanda e risposte del Quiz
(una riga per risposta, si legge da lontano), tempo dei Mimi, telefono del Mercante, del Quiz e dei Mimi, l'anello d'oro
del turno, «Tocca a…» sempre nello stesso posto.

## 3. Momento per momento: che cosa c'è, che cosa manca

| Momento | Oggi | Manca |
|---|---|---|
| Ingresso dei giocatori | TV in attesa: riga tratteggiata «Sta entrando», poi il nome | un arrivo che si veda (la pedina che si siede) e un suono |
| Inizio partita | «Mazzo sigillato»; «Comincia X» solo in alcuni giochi; si vede solo passando dal salotto (`main.js:224-231`) | nome del gioco, chi gioca, chi comincia, che cosa fare: un'intro |
| Distribuzione | dissolvenza corta, da nessun mazzo (D6) | il volo dal mazzo ai posti; i dorsi degli altri non si muovono mai |
| Passaggio di turno | TV: anello d'oro e momento; telefono: nastro, nota (se accesa) e vibrazione | bene così; sulla TV nessun suono |
| Vita persa | targhetta «−1 vita» a fine mano (Cucù, Trentuno), «La più bassa» nel Cucù | il cuore che si stacca, sul posto (D10); lo stesso gesto nei due giochi |
| Vita ripresa | «+1 vita» e, nel gioco del morto, un'etichetta | il cuore che torna |
| Ultima vita | targhetta rossa ferma (Cucù, Trentuno) | bene; va resa comune |
| Eliminazione | Cucù: etichetta «Fuori» e posto tratteggiato; Trentuno: solo targhetta | un modo unico, e che cosa può fare chi è fuori |
| Rientro | Cucù, gioco del morto: etichetta «X torna in gioco!» | il posto che si riaccende |
| Evento speciale | scene e figurine: è la parte migliore | non coprire e chiudersi in tempo (D1, D3, D4) |
| Vittoria | coppa, nastro, righe accese; nota sul telefono se accesa | coriandoli, suono sulla TV, il vincitore in grande |
| Premiazione | non esiste: una tabella uguale per tutti | podio e serata sulla TV (oggi `partita.js:65-72` la mostra solo sul telefono) |

**Che cosa c'è già e non è usato**

- `pioggia.js` (12 pallini nei colori dei semi, spenta con meno movimento): usata solo scegliendo un gioco nel menu
  (`main.js:776`), mai alla vittoria.
- `suoni.js`: tre suoni sintetici, **spenti di base** e solo sul telefono. La voce italiana solo nella Tombola.
- `figurine.js`: `figurinaUnaVolta` e la coppa; manca una figurina «cuore che si rompe» comune.
- Volo delle carte (`motion.js`): c'è, ma senza il mazzo di questi giochi.
- Nuvolette (reazioni): solo durante la partita, non alla fine, quando la gente vorrebbe applaudire.
- Vibrazione: 15 ms per ogni mossa e 120 ms al turno; niente quando perdi una vita o vinci.

## 4. Componenti da consolidare

1. **Scena che segue il tavolo** (`scena.js`, c'è): oggi si posa bene, deve anche andarsene bene. Vale più di
   qualunque scena nuova.
2. **`fineComune()`** (da creare in `frasi.js`, con `tv.js` e `partita.js`): titolo, elenco in ordine, valore, nota,
   dettagli. Oggi ogni `result()` scrive il suo HTML e la TV lo smonta con le espressioni regolari (`tv.js:23-34`).
3. **`statoPosto()`** (da creare in `frasi.js`): in gioco, ultima vita, fuori, fantasma, rientrato, salvo, più la
   variazione di vita. Cucù e Trentuno hanno già due copie quasi uguali (`viteDelta`, `ultimaVita`, `fuori`).
4. **`introPartita()`** (da creare, un'arena che si apre): riusa `ar-grande` e i dati del catalogo.
5. **Tavolo intorno** (da creare, `tavolo-tv.js` e CSS `tt-`): posti attorno a un centro grande. Serve a Cucù, Asino,
   Trentuno, Sette e mezzo. **Non** serve a Tombola, Oca, Quiz, Cavadduzzu, Nomi cose città e Mimi, che hanno già un
   centro loro: niente forma unica per tutti.

## 5. Prestazioni sulle TV vecchie (Chromium 94)

- A posto: niente animazioni infinite, solo `transform` e `opacity`, al più 12 elementi, controllati da
  `test/hub/movimento.test.mjs`; niente `backdrop-filter`, niente nesting, `:has`, `color-mix`.
- Da togliere: `filter: drop-shadow` sui due oggetti che si muovono (`arene.css:17` l'oggetto in alto, `186` l'asinello): il
  browser può dover ridisegnare l'ombra a ogni fotogramma. Le altre ombre (97, 144, 225, 296) sono su disegni fermi. Si sostituisce con un'ombra disegnata nell'SVG (un'ellisse scura).
- Attenzione: `coperte()` rilegge le posizioni di tutto il tavolo a ogni disegno con una scena aperta. Con 12 posti e la
  Tombola (90 numeri) va misurato prima di aggiungere altri selettori.
- I coriandoli devono stare nello stesso tetto (al più 24 pezzi, una volta, tolti alla fine).
- **Non verificato**: nessuna misura di fluidità su una TV vera né in Chromium 94.

## 6. Accessibilità e meno movimento

- A posto: token a 0 con meno movimento, scene ferme e figurine già finite; il momento è `aria-live`; le decorazioni
  sono nascoste ai lettori; la risposta giusta del Quiz ha anche la spunta, non solo il colore.
- Da sistemare: «Vince/Perde» del Sette e mezzo mette quattro numeri con tre icone uguali o simili in fila
  (gettone −1, stella 4, gettone 20): da lontano non si capisce quale sia il totale.
- Testi piccoli per la distanza della TV: impronta, «Ultima vita», «Sta», note, nomi delle categorie, premi del
  Mercante. Proposta di misura minima: 32 px a 1080p per ciò che serve a giocare; sotto, si toglie dalla TV.
- Suoni e vibrazioni non sostituiscono mai una scritta: tutto ciò che suona deve anche vedersi.
- Con meno movimento: intro e podio diventano schermate ferme della stessa durata; niente coriandoli.

## 7. Proposte (10)

Complessità: S = mezza giornata, M = uno o due giorni, L = di più (stima a occhio, per una persona).

### P0-1 · La scena lascia sempre il posto (D1, D3, D4) · S/M
- **Cambia**: a partita finita la scena aperta e la coda si chiudono subito; il controllo dopo ogni disegno pesa quanto
  della **scena** sta sopra qualcosa, non quanto dell'elemento è coperto; entrano nell'elenco dorsi, targhette e nomi.
- **File**: `scena.js` (EVITA, `coperte`, `dopoDisegno`), `test/hub/scena.test.mjs`.
- **Rischi**: scene troppo corte nei tavoli pieni. Rimedio: durata minima di 600 ms, tranne alla fine.
- **Accettazione**: nessuna `.scena` nella pagina quando c'è `.tv-fine`; una prova con un elemento largo 1.700 px e la
  scena sopra; film di Cucù, Quiz, Trentuno e Asino senza etichette su testo, dorsi o coppie.

### P0-2 · Il foglio della fine entra sempre nella TV (D2, D14) · M
- **Cambia**: tre zone: titolo e coppa, righe, piede «Ancora? Decide» **sempre visibile**. Se le righe non entrano si
  passa prima a due colonne, poi a righe più basse; l'ultima mano va a destra o sparisce. Coppa solo se c'è un vincitore.
- **File**: `tv.js` (`fineTV`), `tv.css:86-111`, `fuoco.js` (`colonneFine`), `result()` di Cucù e Cavadduzzu.
- **Rischi**: tocca la fine di tutti i giochi del catalogo, non solo di quelli di Natale.
- **Accettazione**: in tutti i giochi, dal minimo al massimo dei giocatori, a 1920×1080 e 1280×720, il contenuto del
  foglio non supera la sua altezza (misura nel browser) e il piede sta dentro lo schermo.

### P0-3 · Il tavolo non salta (D17, D5) · S
- **Cambia**: ciò che sparisce tiene il posto (l'orologio del Quiz resta, spento); le carte della mano vecchia vanno al
  mazzo o svaniscono **prima** che entrino le nuove.
- **File**: `games/quiz/ui.js:53-58` e il suo CSS, `games/{mimi,mercante-in-rete,sette-e-mezzo}/style.css`, `motion.js` (`vaVia`).
- **Rischi**: bassi; nel volo comune controllare Scopa e Briscola, dove le prese vanno ancora da chi prende.
- **Accettazione**: domanda e risposte del Quiz alla stessa altezza prima e dopo la chiusura (±2 px); nessuna carta
  vecchia sopra una nuova nel film del Sette e mezzo.

### P1-4 · TV pulita in partita (D12, D13, D16) · S · **serve la scelta visiva di Sergio**
- **Cambia**: l'impronta resta nel salotto, nel menu dei telefoni e nella fine, non durante la partita; il codice del
  tavolo resta senza la parola «Tavolo», o si vede solo quando c'è un posto libero; le note sui gettoni vanno nelle
  regole e nel salotto; «Mazzo sigillato» non è più la prima scena.
- **File**: `tv.js:96-118`, `tv.css:71-74, 244`, tre `ui.js` (D16), `testi/`.
- **Rischi**: l'impronta visibile è una garanzia voluta (G13) e le note dicono una cosa vera (B10): si spostano, non si
  cancellano. Va sentito Sergio con le schermate delle opzioni.
- **Accettazione**: in partita la TV mostra solo gioco, mano, tavolo e momento; l'impronta si trova in non più di due
  tocchi dal telefono e si vede alla fine.

### P1-5 · Intro di partita · M
- **Cambia**: circa 2,5 s all'inizio: nome del gioco enorme, l'oggetto dell'arena, le pedine che si siedono una dopo
  l'altra, poi «Comincia Anna». Sul telefono la prima cosa da fare in una frase. Non blocca: la prima mossa la chiude.
- **File**: `arene.js`/`arene.css` o un nuovo `intro.js`, `tv.js`, `main.js` (`paint`, avvio dal salotto).
- **Rischi**: rallentare chi rigioca. Alla seconda partita dello stesso gioco dura la metà o mostra solo chi comincia.
- **Accettazione**: si vede in tutti gli 11 giochi; una mossa durante l'intro parte subito; ricaricando la TV a metà
  partita non ricompare; con meno movimento è ferma.

### P1-6 · Podio e festa finale · M (dopo P0-2)
- **Cambia**: sulla TV il vincitore enorme al centro, secondo e terzo ai lati su tre gradini disegnati, gli altri in
  fila sotto; pioggia di semi una volta; dalla seconda partita la serata («Anna 2, Bruno 1»); le reazioni dei telefoni
  si vedono. Chi perde da solo (Asino) ha il suo finale: tutti salvi e l'asino in scena, non tre primi posti.
- **File**: `frasi.js` (`fineComune`), `tv.js`, `tv.css`, `pioggia.js`, `nuvolette.js`, i `result()` uno alla volta.
- **Rischi**: pareggi, squadre (Mimi), «nessuno vince» (Cavadduzzu), due soli giocatori. L'ordine lo dà il risultato:
  l'interfaccia non calcola classifiche nuove. Niente parole di premi o di denaro.
- **Accettazione**: prove per pareggio, squadre, 2 e 12 giocatori; al più 24 pezzi in movimento; il nome di chi vince
  alto almeno 90 px a 1080p.

### P1-7 · Vita persa, fuori, rientro: un modo solo (D10) · M
- **Cambia**: `statoPosto()` per tutti. Vita persa: il cuore si stacca dal posto e il numero scende, breve vibrazione
  sul telefono di chi la perde. Fuori: il posto si spegne e si restringe, la pedina resta a guardare e può mandare
  reazioni; il telefono dice «Sei fuori. Guarda la TV». Rientro: il posto si riaccende e il cuore torna.
- **File**: `frasi.js`, `figurine.js`/`.css`, `motion.js` (conto che cala), `games/cucu`, `games/trentuno`, poi `games/asino` («Salvo»).
- **Rischi**: il Cucù svela i risultati in ordine (carte girate, poi vite): l'animazione non deve anticiparli.
- **Accettazione**: stesso disegno e stesse parole nei giochi con le vite; la vita persa si riconosce a colori spenti;
  prova che il segno non compare prima della scoperta.

### P1-8 · Telefono con la TV: niente panno vuoto (D15) · M
- **Cambia**: quando il gioco non ha niente da mostrare nel tavolo del telefono, il panno si chiude in una fascia
  (posti e momento) e lo spazio va alla mano. Oca: dadi enormi al centro, la propria casella e che cosa c'è davanti.
  Trentuno: mazzo e pozzo **dentro** il panno, grandi e toccabili.
- **File**: `partita.js:182-243`, `partita.css`, `games/oca/ui.js`, `games/trentuno/{ui.js,style.css}`.
- **Rischi**: i gesti hanno punti d'arrivo misurati (`arrivi.js`, prove dei gesti); telefoni bassi (360×640).
- **Accettazione**: a 390×844 nessuna fascia vuota più alta di 160 px; prove dei gesti verdi; senza TV niente cambia.

### P2-9 · Suoni e carte (D6, D7, D8, D9, D11) · S/M
- **Cambia**: i mazzi si riconoscono da un attributo unico (`data-mazzo`) invece che da un elenco di classi; «carta»
  suona per ogni mossa con una carta; nuovi suoni sintetici per evento, vita persa e vittoria, anche sulla TV e con
  lo stesso interruttore (spenti di base, si decide con Sergio); ogni vibrazione rispetta «Silenzioso»; pallina della
  Tombola in unità del disegno; via i `drop-shadow` dagli oggetti che si muovono.
- **File**: `motion.js:97`, `suoni.js`, `main.js:320-328, 726, 732, 920`, `arene.css`, una riga per gioco.
- **Rischi**: molte TV vogliono un tocco del telecomando prima di far suonare la pagina: da provare su una TV vera. La
  voce della Tombola non si deve sovrapporre.
- **Accettazione**: prove di `suoni` e `movimento`; con «Silenzioso» zero vibrazioni; la pallina resta nello schermo.
- La vibrazione (D9) è una riga: si può anticipare con le P0.

### P2-10 · Tavolo intorno per la TV · L
- **Cambia**: posti intorno al panno e al centro ciò che conta, molto grande (mazzo e pozzo del Trentuno, carta più
  bassa del Cucù, coppia dell'Asino, banco del Sette e mezzo). Posti piccoli per chi aspetta, grande chi gioca.
- **File**: nuovo `tavolo-tv.js` e CSS (prefisso `tt-`), poi un gioco alla volta; `fuoco.js` c'è già per chi aspetta.
- **Rischi**: è il lavoro più grande e può rompere scene e voli; fino a 12 posti le ali diventano piccole. Prima un
  disegno da mostrare a Sergio, poi **solo il Trentuno**, poi si decide.
- **Accettazione**: 2, 4, 8 e il massimo dei posti senza sovrapposizioni a 1080p e 720p; carte centrali alte almeno
  300 px; nomi almeno 32 px.

## 8. Ordine consigliato

1. P0-1, P0-2, P0-3 e la riga della vibrazione: correggono errori veri e servono a tutto il resto.
2. P1-4 (dopo la scelta di Sergio) e P1-7, poi P1-5 e P1-6 insieme: danno a ogni partita un inizio e una fine.
3. P1-8, uno per gioco, insieme al lavoro degli specialisti di Oca e Trentuno.
4. P2-9, poi il disegno di P2-10.

## 9. Domande per Sergio (da mostrare con le schermate)

- L'impronta e il codice del tavolo possono sparire dalla TV durante la partita?
- La TV suona di base, o solo se lo si accende dal telefono?
- Il podio: tre gradini per tutti, o un finale diverso dove c'è un solo perdente (Asino)?

## 10. Non verificato

Schermate solo a 1920×1080 e su un formato di telefono, quasi sempre con 4 posti. Non provati: TV e telefoni veri,
iPhone, 8-12 giocatori, meno movimento a schermo, suoni sulla TV, fluidità in Chromium 94.

## 11. Realizzato (22/12/2026)

| Voce | Che cosa c'è | Dove |
|---|---|---|
| UX-1 | Le scene cercano un posto libero e, se non c'è, si rimpiccioliscono: non coprono ciò che porta `data-evita` | `apps/hub/src/scena.js` |
| UX-2 | Il foglio della fine entra sempre nella TV, anche con 20 giocatori | `apps/hub/src/festa.js` |
| UX-3 | Domande, risposte, carte e corsie hanno misure fisse: niente si sposta mentre si legge | ogni gioco |
| UX-5 | Presentazione di 2,5 secondi alla prima partita del gioco, senza fermare le mosse | `apps/hub/src/intro.js` |
| UX-6 | Podio, coriandoli e finale diverso dove c'è un solo perdente | `apps/hub/src/festa.js` |
| UX-7 | Vita persa, fuori e rientro con lo stesso cuore e le stesse parole nel Cucù e nel Trentuno | `figurine.js`, i due giochi |
| UX-8 | Oca e Trentuno: il telefono usa il panno | i due giochi |
| UX-9 | «Silenzioso» spegne ogni vibrazione; un suono breve per la carta | `suoni.js`, `main.js` |
| In più | Tavolo rotondo riusabile, orologio del tavolo, regolamenti con un nome, doppio tocco ignorato | `tondo.js`, `orologio-tavolo.js`, `regole.js`, `main.js` |

UX-4 (impronta e codice sulla TV) aspetta una scelta di Sergio: PRD-27. Suoni e voce sulla TV (PRD-28): `../narratore.md`. UX-10 è rimandata.
