# Diario di PL-C · «Regole e tavolo»

Pacchetto del §9.4 di `00-direzione-creativa.md`. Ramo `redesign/pl-c`, worktree `/home/user/wt-pl-c`, partito da
`redesign/base` (`965d553`). Niente push: unisce l'orchestratore (ordine di unione: PL-C, poi PL-A, poi PL-B).

Base di partenza misurata il 04/12/2026: `npm test` 421 prove verdi in circa 10,3 s.

## Passi

### C1 · Burraco: premi di base `'semipulito'` (P0)

- **File**: `games/burraco/rules.js`, `test/games/burraco.test.mjs`, questo diario.
- **Che cosa**:
  - `options.premi.default` da `'base'` a `'semipulito'` (pulito 200, semipulito 150, sporco 100). Anche il valore di
    riserva di `burracoType(info, premi)` ora è `'semipulito'`, così la funzione e il gioco dicono la stessa cosa.
  - Commenti in testa: nuova fonte [FB] (codice F.I.Bur. 2019, letto per `02-benchmark-regole.md` §1.1) e [PIU]
    (Burraco Più); il vecchio «il codice FIBUR non si trova» è corretto; il semipulito è descritto come regola del
    codice ordinario, con le fonti che lo hanno e quelle che non lo hanno; la pinella a 20 anche per [FB]; la divergenza
    sul pozzetto non preso da nessuno ([FB] art. 18 contro [P] e [PIU]) è scritta, con l'opzione rimandata alla Fase 5;
    i traguardi con [PIU] e i tornei a smazzate di [FB].
  - Prove: la riga di `resolveOptions(burraco, {})` ora vuole `premi: 'semipulito'`; tre prove nuove sul conto della
    mano con le regole di base: scala di 7 naturali più la matta in fondo = semipulito 150 (con il totale della parte);
    gruppo di 7 naturali più la pinella = semipulito 150, con 6 resta sporco 100; pulito 200 e sporco 100, con la
    matta in mezzo che spezza 4 + 3.
- **Verifiche**: `node --test test/games/burraco.test.mjs` 31 su 31 (erano 28); `npm test` nel commit.
- **Non verificato**: il PDF FIBur non l'ho riletto io: mi fido della lettura riportata in `02` (marcata
  [verificato] da chi l'ha fatta).

### C2 e C3 · Chi arriva tardi; messaggio sul numero di giocatori (P0)

Un solo commit: i due cambi stanno nelle stesse righe di `table.js` e senza `git add -p` (interattivo) non si dividono.

- **File**: `services/table/src/table.js`, `packages/engine/src/match.js`, `games/*/rules.js` (solo il campo `name`),
  `test/table/table.test.mjs`, `test/engine/engine.test.mjs`, questo diario.
- **Che cosa**:
  - C2. `ciao` di una persona nuova è rifiutato solo in fase `partita`, con il codice `iniziata` e il testo «La partita
    è già iniziata: entri appena finisce.» In fase `fine` è accettato: chi arriva diventa membro, vede il tavolo
    finito come la TV (`me.seat === null`, `legal` vuoto, nessuna mano) e con `ancora` si siede, perché a ogni nuova
    partita si siedono tutti i membri. Il testo del tavolo pieno dice anche quante persone ci sono già (04 §3.16).
  - C3. Il rifiuto di `via`/`ancora` per il numero di giocatori ora dice «A {Gioco} si gioca {giocatori}: ora siete
    {n}.»; con una persona sola «… ora ci sei solo tu.» («ora siete 1» non è italiano). I numeri vengono da
    `seatsPhrase(rules)`, nuovo nel motore: «in 4», «in 2 o 4», «in 2, 3 o 4», «da 3 a 20». Il nome del gioco viene da
    `rules.name`, campo facoltativo nuovo del contratto (scritto in `match.js`), messo negli 11 `rules.js`: così il
    server non dipende dal catalogo, che sta cambiando in PL-A.
  - Il contratto delle opzioni (`label`, `names`, `help`, `advanced`, `when`) è scritto nel commento di `match.js`.
- **Prove nuove**: chi arriva tardi (rifiutato in partita con il testo giusto, accettato a partita finita, seduto dopo
  `ancora` con 3 carte in mano, di nuovo rifiutato a partita ripartita); messaggio sul numero (Scopone in 2, Briscola
  da soli, Mercante da soli, Briscola in 5 dopo un arrivo a fine partita: la rivincita non parte); ogni gioco ha
  `name`; `seatsPhrase` in cinque casi.
- **Verifiche**: `node --test test/table/table.test.mjs test/engine/engine.test.mjs` 17 su 17; `npm test` nel commit.
  Prova a parte (script in `scratchpad/team/pl-c/tardi-ui.mjs`): per gli 11 giochi `ui.table` e `ui.result` con
  `me.seat === null` a partita finita non si rompono.
- **Non verificato**: il telefono di chi arriva a partita finita nel browser (oggi `main.js` mostra «Partita in corso»
  solo a chi non ha ancora un nome; chi ha un nome salvato entra e vede la fine). È il passo A8 di PL-A.

### C4 · Testi delle opzioni degli 11 giochi (P0)

- **File**: `games/*/rules.js` (solo `options` e i commenti delle fonti), `test/games/opzioni.test.mjs` (nuovo), questo
  diario.
- **Che cosa**: le 37 varianti degli 11 giochi hanno ora la forma del §9.1: `label` è la domanda, `names` dà un nome a
  ogni valore (prima c'erano solo per il Burraco, e solo in parte), `help` è una frase su che cosa cambia, `advanced`
  è sempre un booleano, `when` c'è dove la variante vale solo in certi casi: Briscola `dueTolto` (in 3) e
  `carteDelCompagno` (in 4), Tressette `segnali` (in 4), Scopone `treRe` (con `carte: 9`). Testi da 04 §4.4 con le
  correzioni del §5.5:
  - «gettoni» al posto di «monete virtuali» e «montepremi» (Sette e mezzo e Mercante: «Gettoni a testa», «Gettoni che
    ognuno mette nei premi»); le chiavi interne (`monete`, `quota`) e i valori restano uguali, anche quelli che
    contengono parole come «paga» (`'nessuno paga'`): sono dati salvati, non testi;
  - Scopone `carte`: «10 a testa, tavola vuota (scopone scientifico)» · «9 a testa e 4 in tavola»; il predefinito
    resta 10 (decisione dell'utente aperta, §11.2);
  - Burraco `premi`: predefinito «Pulito 200, semipulito 150, sporco 100»;
  - Scala 40 `nonApertoCento` non dice più «paga»: «Chi non ha aperto conta 100?».
  - Fonti delle opzioni dove il commento non le aveva: Briscola (`dueTolto`: Wikipedia e pagat; `carteDelCompagno`:
    Briscola Più e Wikipedia), Tombola (`cartelle`, `tombolino`: «La Tombola!» e Wikipedia, da 02 §3.8), Sette e
    mezzo (`pari`: pagat e Wikipedia per il banco, scheda 35 per i «pari rimborsati»).
  - Nessun predefinito cambiato oltre al Burraco (C1).
- **Prova C-3** (`test/games/opzioni.test.mjs`, 3 prove): per ogni variante degli 11 giochi il predefinito è tra i
  valori, ci sono `label`, `help` (una frase), `advanced` booleano, un nome per ogni valore (né mancanti né in più,
  tutti diversi), nessuna delle parole «monet», «soldi», «scommess», «vincit», «puntat», «montepremi», «paga»;
  `when` usa solo `seats` (numeri ammessi dal gioco) e `options` (opzioni e valori che esistono); i predefiniti del
  redesign (Burraco semipulito, Scopone 10 con il nome intero, gettoni nei testi di `monete`).
- **Verifiche**: `npm test` 431 su 431 (9,8 s).
- **Non verificato**: come appaiono i testi nel salotto. Oggi `salotto.js` mostra `label` e `names` in una tendina; il
  foglio a pulsanti con `help`, `advanced` e `when` è il passo A12 di PL-A.

### C5 · I messaggi delle mosse sbagliate in italiano semplice (P0)

- **File**: `games/*/rules.js` (solo i testi dei `RuleError`), `packages/engine/src/match.js`,
  `services/table/src/table.js` (testi), `test/games/messaggi.test.mjs` (nuovo), questo diario.
- **Che cosa**:
  - I circa 90 `RuleError` degli 11 giochi sono frasi con la maiuscola e il punto, rivolte a chi gioca: «Non è il tuo
    turno.», «Questa carta non è nella tua mano.», «Devi rispondere al seme della prima carta, se ce l’hai.», «Non hai
    abbastanza gettoni.» (Mercante, erano «monete»), «Ora non si mettono gettoni.» (Sette e mezzo, posta libera usata
    solo dalle prove: erano «puntare», «puntata»). I codici (`turno`, `seme`, `finita`…) non cambiano.
  - Il motore dice il perché vero. Prima `act` rispondeva sempre «mossa non valida in questo momento», perché controlla
    `legal` prima di `apply` e quindi i messaggi delle regole non arrivavano mai al telefono. Ora, se la mossa non è
    tra quelle valide, chiede il motivo ad `apply` (che per contratto non tocca lo stato dato) e rilancia il suo
    `RuleError`; se `apply` non dà un motivo: «Non è il tuo turno.» (`turno`) quando quel posto non ha mosse, altrimenti
    «Questa mossa ora non si può fare.». Lo stato e il registro non cambiano.
  - `seatsMessage(game, n)` nel motore: la stessa frase di C3 («A Briscola si gioca in 2, 3 o 4: ora siete 5.») ora
    serve sia al tavolo sia a `createMatch` (prima «numero di giocatori non previsto: 5»). Le varianti sbagliate dicono
    la domanda della variante: «Valore non previsto per «In tre: quale due si toglie?».».
  - Errori del tavolo con la maiuscola e il punto; «Non c’è.» (togliere un computer che non c'è) diventa «Questo
    computer non è al tavolo.».
- **Prove nuove** (`test/games/messaggi.test.mjs`, 2): (1) legge i sorgenti degli 11 `rules.js`, del motore e del
  tavolo e controlla ogni testo di `RuleError(` e `fail(`: maiuscola, punto finale, nessuna parola di denaro (stessa
  espressione di C-3); (2) con il motore: Tressette senza rispondere al seme dà `seme` e la frase delle regole, fuori
  turno `turno`, carta di un altro, posto che non c'è; Briscola carta di un altro, fuori turno, mossa in forma
  sbagliata (frase generica), cinque giocatori, valore di variante sbagliato.
- **Verifiche**: `npm test` 433 su 433 (9,9 s). Nessuna prova esistente controllava i testi (solo i codici).
- **Non verificato**: come il telefono mostra queste frasi (oggi `main.js` scrive `e.msg` in un avviso): lo vedrà PL-A.

### C6 e C7 · Il capotavola ridà le carte; il capotavola che non torna (P1)

Un solo commit: i due passi cambiano le stesse funzioni di `table.js` (`capoOf`, il calcolo di chi fa le mosse di
servizio) e i due ospiti.

- **File**: `services/table/src/table.js`, `services/table/src/durable.js`, `services/signal/src/dev-server.js` (solo le
  righe del tavolo: nessun altro pacchetto tocca `services/`), `test/table/table.test.mjs`, `test/table/hosts.test.mjs`,
  questo diario.
- **Che cosa**:
  - C6. Le mosse di servizio (`avanti`, `chiudi`) che le regole danno a più posti le fa uno solo: il capotavola se è
    collegato, altrimenti il primo giocatore vero seduto e collegato; se non è collegato nessuno (o chi ospita non lo
    dice), il capotavola. Per gli altri spariscono da `legal` in `stateFor`; `mossa` le rifiuta con il codice
    `capotavola` e la frase «Le carte le dà Anna.» (per `chiudi`: «La partita la chiude Anna.»). La forma di
    `stateFor` non cambia. `handle` riceve `online` come `stateFor`, e i due ospiti glielo passano.
  - **Le mosse che le regole danno a un posto solo restano a quel posto.** Nel Sette e mezzo `avanti` è solo del banco
    («Le carte della prossima mano le dà il banco»): se il banco è Bruno, ridà le carte Bruno; `chiudi` (banco o posto
    0) resta al capotavola. Applicare la regola alla lettera avrebbe fermato il tavolo con il banco a un ospite.
  - **Difetto trovato e corretto** (Sette e mezzo con il computer): quando il banco passava a un computer (con un sette
    e mezzo reale) il tavolo si fermava: il computer non ridava le carte, perché il vecchio controllo escludeva i
    computer da *ogni* mossa di servizio appena un umano ne aveva *una* (qui `chiudi`), e al capotavola restava solo
    «Chiudi la partita». Misurato con uno script (`scratchpad/team/pl-c/sm-banco.mjs`, Anna più due computer, 40
    partite): prima 20 tavoli fermi su 40, dopo 0. Ora il computer è escluso da una mossa di servizio solo se un
    giocatore vero può fare *la stessa* mossa: «nessun computer fa `avanti` se un umano può farlo» resta vero.
  - Il computer che ridà le carte aspetta `botServiceDelayMs` (4 s) invece di 1,1 s, così il riepilogo della mano si
    legge. È una scelta del tavolo, non una regola; succede solo con il banco del Sette e mezzo al computer.
  - C7. `capoOf` legge `table.capo` (nuovo; nei tavoli salvati prima manca e vale il primo giocatore vero, come
    sempre). `presence(table, online, now)` (nuova) segna in `table.away` da quando il capotavola è scollegato; passati
    `TABLE_LIMITS.capoAwayMs` (60 s) il ruolo va al primo giocatore vero collegato e **resta a lui** anche quando il
    vecchio capotavola torna (un ruolo che va e viene toglierebbe i comandi a chi li sta usando). Se non c'è nessuno
    collegato si aspetta: il ruolo passa appena qualcuno torna. `wakeAt(table, now)` (nuova) dice agli ospiti quando
    richiamare il tavolo (mossa del computer o scadenza del capotavola, solo se è nel futuro: niente sveglie a vuoto).
  - Ospiti: il Durable Object chiama `presence` dopo ogni messaggio, alla chiusura di un collegamento (ora salva, per
    ricordare da quando manca il capotavola) e all'allarme, che punta su `wakeAt`; il server di sviluppo la chiama
    prima di mandare gli stati e punta il timer su `wakeAt`. La chiusura nel server di sviluppo ora passa dalla coda
    del tavolo, come i messaggi.
- **Prove nuove** (6): C-4 sulla Scopa vera (solo Anna ha «avanti»; Bruno riceve `capotavola` e «Le carte le dà
  Anna.»; nessuna sveglia del computer; con Anna scollegata «avanti» passa a Bruno; senza `online` resta ad Anna);
  Sette e mezzo vero (banco a Bruno: lui ridà, Anna chiude; banco al computer: `tick` ridà le carte); gioco finto per
  il ritardo del computer che ridà; C-5 con `presence` e `wakeAt` (torna dopo 50 s e resta lei; dopo 60 s passa alla
  prima collegata, saltando chi è scollegato; chi torna non riprende il ruolo; nessuno collegato: il ruolo aspetta;
  `esci` come prima); in partita il ruolo passa e con lui «avanti»; Durable Object con l'orologio finto (allarme
  puntato a +60 s, a 30 s nulla, a 60 s Bruno è capotavola, anche dopo l'ibernazione).
- **Verifiche**: `node --test test/table/*.test.mjs` 21 su 21; `npm test` 439 su 439 (12,6 s; la macchina è carica).
- **Non verificato**: il server di sviluppo con un'assenza vera di 60 s (la logica è la stessa, provata con
  l'orologio finto); il Durable Object su Cloudflare (provato solo con l'ambiente finto delle prove). Sul telefono,
  oggi i giochi mostrano ancora «Dai le carte» a tutti: il pulsante degli ospiti non manda nulla (`ui.act` controlla
  `legal`), la frase «Le carte le dà Anna» è di PL-B (B6).

### C8 · `view.vincolo` in Tressette, Scala 40 e Burraco (P1)

- **File**: `games/tressette/rules.js`, `games/scala-40/rules.js`, `games/burraco/rules.js`, `test/games/vincolo.test.mjs`
  (nuovo), questo diario.
- **Che cosa**: nelle viste dei tre giochi c'è sempre `vincolo`: una frase solo per chi è di turno e ha qualcosa di
  fermo, `null` per tutti gli altri e per la TV. Le frasi le scrivono le regole, con le stesse condizioni di `legal`:
  - Tressette: «Devi rispondere a coppe.» (il seme della prima carta), solo se in mano ha quel seme **e** altre carte,
    cioè se almeno una carta è ferma. Chi esce, chi non ha il seme e chi ha solo quel seme: `null`.
  - Scala 40, in quest'ordine: in pesca, se lo scarto non si prende: «Lo scarto si prende solo dopo aver aperto.» ·
    con la variante «Lo scarto si prende solo se apri subito usandolo.» · dopo l'apertura «Lo scarto si prende solo
    se lo usi subito in un gioco.»; nel gioco: la carta da usare subito («Devi usare subito la carta presa dal pozzo:
    calala o attaccala.», o il jolly sostituito); **l'apertura da 40**: «Prima devi aprire con 40 punti.» (con la
    variante: «… senza jolly.»); dopo l'apertura, se una carta non si scarta perché si attacca (FISCA art. 5.4): «Non
    si scarta una carta che si attacca a un gioco in tavola.».
  - Burraco: la prima regola **di chiusura** che toglie una calata, un attacco o uno scarto che le carte
    permetterebbero: «Per chiudere serve almeno un burraco.» · «Nel primo giro non si chiude.» · «Non si chiude
    scartando una matta.» · «Per chiudere devi tenere una carta da scartare.»; poi la carta raccolta da sola dagli
    scarti: «La carta presa dagli scarti non si scarta in questo turno.». Per farlo `afterOk` e `discardOk` ora dicono
    il motivo (`afterWhy`, `discardWhy`) e `legal` e la vista partono dallo stesso elenco di calate possibili
    (`meldMoves`): l'ordine delle mosse in `legal` non cambia (le prove di replay e del computer sono verdi).
  - Oltre a quanto chiesto (apertura e chiusura) ho messo le altre ragioni di «fermo» degli stessi turni (pozzo,
    carta da usare subito, scarti che si attaccano, carta raccolta): sono le frasi che oggi `ui.js` di Scala 40 e
    Burraco calcola da sé (03 §3.5 chiede di spostarle vicino alle regole). Nessuna frase contiene codici di carte.
- **Prove** (`test/games/vincolo.test.mjs`, 6): stati costruiti per ogni frase (anche i casi senza vincolo: chi esce,
  senza il seme, solo quel seme, scarto che si può prendere, niente in tavola, pozzetto al volo, mano lunga, prima di
  pescare, fuori turno, TV); partite simulate con seme fisso (Tressette in 4 e in 2 a caso, Scala 40 in 3, 2 e 4 con
  il computer, Burraco in 2 e 4 con il computer) dove a ogni passo: `vincolo` è `null` per la TV e per chi non è di
  turno; è una frase breve, con la maiuscola e il punto, senza carte e senza parole di denaro; è coerente con `legal`
  (Tressette: c'è se e solo se una carta è ferma; Scala 40: in pesca c'è se e solo se lo scarto non si prende, dopo
  l'apertura se e solo se uno scarto è fermo; Burraco: «burraco» solo con il pozzetto preso e senza burraco, «primo
  giro» solo con `turnNo < n`…); e in ogni stato con un vincolo nessuna vista (TV compresa) contiene carte delle mani
  altrui, del tallone o dei pozzetti. Frasi trovate nelle simulazioni: Scala 40 «Prima devi aprire…» 212 volte, «…
  senza jolly» 62, «Lo scarto si prende solo dopo aver aperto.» 155, «…se lo usi subito…» 225, «…se apri subito…» 45,
  scarti che si attaccano 43, carta dal pozzo 23, jolly 12; Burraco «serve almeno un burraco» 18, «tenere una carta
  da scartare» 1, carta raccolta 8; Tressette più di 20 (la prova lo richiede).
- **Una nota sulla privacy**: nella prova del Burraco la TV «vedeva» una carta in mano a un giocatore: è `view.blocked`,
  la carta raccolta da sola dal monte degli scarti, che tutti hanno visto prendere. È pubblica, non è una fuga; la
  prova esistente non la incontra solo per i semi che usa. L'ho aggiunta alle carte pubbliche della prova nuova.
- **Verifiche**: `node --test test/games/vincolo.test.mjs` 6 su 6 (1,2 s); le prove dei tre giochi 69 su 69; `npm test`
  445 su 445 (11,4 s).
- **Non verificato**: come PL-B mostra la frase (B5).

### C9 · I livelli del computer: «bravo» contro «facile» (P1)

- **File**: `test/games/livelli.test.mjs` (nuovo), questo diario. Nessun cambio ai computer (`bot.js`).
- **Come**: 200 partite a due con seme fisso (`seedOf(i)`), posti alternati (nelle pari «bravo» siede al posto 0, nelle
  dispari al posto 1), un generatore fisso per ogni computer, ognuno con la sua sola vista. Si conta la vittoria di
  «bravo»; le partite pari contano come non vinte (scelta prudente). Tra una mano e l'altra il posto 0 ridà le carte.
  Script di misura fuori dalle prove: `scratchpad/team/pl-c/livelli.mjs` e `livelli2.mjs` (qualunque coppia di livelli).
- **Misure** (stessi semi della prova):

  | Gioco | Partite | «bravo» vince | Pari | Tempo |
  |---|---|---|---|---|
  | Briscola (a 2) | 200 | 128 (64,0%) | 4 | 0,15 s |
  | Scopa (a 2, a 11) | 200 | 153 (76,5%) | 0 | 0,6 s |
  | Burraco (a 2, una mano sola) | 200 | 102 (51,0%) | 0 | 3,5 s |
  | Burraco (a 2, una mano sola) | 600 | 321 (53,5%) | 0 | 9,7 s |
  | Burraco (a 2, a 505) | 200 | 96 (48,0%); le prime 100: 39 | 0 | 4,3 s |
  | Burraco, normale contro facile (una mano) | 400 | 213 (53,3%) | 1 | 8,3 s |
  | Burraco, bravo contro normale (una mano) | 400 | 194 (48,5%) | 2 | 6,9 s |

- **Prove**: Briscola e Scopa con il criterio del 55% su 200 partite (reggono con margine: 64% e 76,5%; il file intero
  dura 1,0 s, quindi nessuna riduzione del numero di partite). Il Burraco è `test.todo` con le misure nel titolo: la
  suite dice «todo 1» e non lo nasconde.
- **Il Burraco non regge il criterio, e non l'ho truccato.** Perché, da quanto misurato e letto in `games/burraco/bot.js`:
  - «bravo» e «normale» sono quasi lo stesso giocatore: l'unica differenza è che «bravo» scarta più volentieri le carte
    che valgono molti punti (peso 0,25 invece di 0,08). Su 400 mani «bravo» contro «normale» vince il 48,5%: non si
    distinguono.
  - «facile» sbaglia di proposito, ma poco: 30% di scelte a caso tra pescare e raccogliere, 35% di scarti a caso (mai
    una matta), 30% di calate rinviate quando valgono poco. Contro «normale» perde di poco (53,3% su 400 mani).
  - Nel Burraco la fortuna della mano (carte, matte, pozzetti) pesa molto: lo scarto di 3-4 punti percentuali si vede
    solo con centinaia di mani, e a 505 punti (poche mani per partita) sparisce nel rumore (48% su 200, 39% sulle prime
    100).
  - Per arrivare al 55% servirebbe cambiare il gioco dei computer: un «facile» che sbaglia di più, oppure un «bravo» che
    gioca davvero meglio (per esempio che tiene conto delle carte uscite e dei pozzetti). È una scelta di prodotto (quanto
    deve essere facile il facile), non una correzione: la lascio al supervisore.
- **Non verificato**: i livelli a quattro giocatori (in coppia «bravo» e «facile» si mescolano) e lo Scopone, la
  Scala 40, il Tressette, il Rubamazzo e il Sette e mezzo, che il criterio non chiede.

### C10 · Commenti superati in Rubamazzo e Mercante in rete (P1)

- **File**: `games/rubamazzo/rules.js` (commenti delle righe 16-18 e 37 di prima), `games/mercante-in-rete/rules.js`
  (commento della riga 23 di prima), questo diario. Nessuna riga di codice cambiata.
- **Che cosa** (02 P2-15, parte delle regole):
  - Rubamazzo: non è più vero che la presa per somma «non ha una fonte». Ora il commento cita Rubamazzo Più
    («versione classica», [verificato] in 02 §3.7) e l'app OutOfTheBit ([da fonte]), dice che qui non si prende per
    somma e che la variante `somma` (spenta di base) arriva dopo l'unione (§7). Aggiunto pagat tra le fonti della carta
    uguale (02 §3.7: «PG-RB: rank uguale»).
  - Mercante: non è più vero che «nessuna fonte» dice quante carte a testa. Ora il commento cita Studentville (da 1 a
    3 a testa, «3/4 del mazzo» all'asta, [verificato] in 02 §3.10) e iMercanteInFiera (due a testa, [da fonte]), e
    dice che la variante «poche a testa» è rimandata (§7). Il predefinito non cambia.
  - La parte di P2-15 su `games/catalog.js` (righe 1-2) è di PL-A; quella sul Burraco l'ho fatta in C1.
- **Verifiche**: `npm test` 447 verdi, 1 da fare (C9), 0 rosse (11,1 s).
- **Non verificato**: le fonti non le ho rilette io; riporto la lettura di 02 con il suo marchio.

### Verifiche finali

- Ripresa dopo il riavvio del container: alla ripartenza `git status` era pulito (solo `node_modules`, il collegamento
  simbolico, fuori dai commit) e `npm test` dava 433 su 433 (12,8 s).
- Prova in più per il server di sviluppo, con WebSocket veri (`test/table/hosts.test.mjs`): Scopa fino alla fine della
  mano; Anna (capotavola collegata) ha «avanti», Bruno no e se lo manda riceve «Le carte le dà Anna.»; Anna chiude il
  telefono: Bruno riceve subito uno stato con «avanti» e ridà le carte; prima dei 60 s il capotavola resta Anna.
  Così il passaggio di `online` dal server a `handle` e `stateFor` è provato davvero (0,13 s).
- `npm test`: 448 verdi, 1 da fare (C9, Burraco), 0 rosse, in 12,7 s (base 421 in 10,3 s; la macchina era carica,
  con due agenti che usavano Chromium).
- `npx vite build` nel worktree: riuscita.
- `node tools/e2e/hub-giochi.mjs`: **11 su 11** («OK: 11 giochi provati nel browser», 5 min 27 s sotto carico).
- `node tools/e2e/hub-tavolo.mjs`: **verde** («OK: Gaming Hub, prova nel browser superata», 2 min).
- Le schermate rigenerate in `tools/e2e/out/` sono state rimesse com'erano (`git checkout`), come chiede il brief.
- Nessun processo del browser lasciato aperto dal mio worktree (quelli che restavano erano di PL-A e PL-B).

## Richieste agli altri pacchetti

1. **PL-A (`main.js`, passo A8)**: con PL-C, `ciao` in fase `fine` riesce. Chi arriva a partita finita ha `st.me`
   con `seat: null`, `st.view` è la vista del tavolo (come la TV) e `st.legal` è vuoto. Va mostrato «{Nome} aspetta di
   sedersi: entra alla prossima partita» invece del risultato «Hai vinto / Hai perso». Durante la partita il server
   risponde `errore` con `code: 'iniziata'` e il testo «La partita è già iniziata: entri appena finisce.»: quando la
   fase torna `fine` o `salotto` il telefono deve rimandare `ciao` da solo (oggi lo rimanda solo alla riconnessione).
2. **PL-A (salotto, A12)**: i campi delle opzioni sono pronti negli 11 giochi (`label`, `names` per ogni valore,
   `help`, `advanced`, `when`). `names` è un oggetto con chiave `String(valore)`: per i booleani `'true'`/`'false'`, per
   i numeri `'10'`. `when.seats` è un elenco di numeri di giocatori, `when.options` un oggetto `{ opzione: valore }`.
   Nel salotto di oggi `label` finisce dentro uno `<span>` senza `esc()`: i testi non hanno `<` né `&`, ma conviene
   passarli da `esc()` come i nomi.
3. **PL-A (salotto)**: se serve la frase sul numero di giocatori anche prima di premere «Dai il via», c'è
   `seatsPhrase(rules)` in `packages/engine/src/match.js` («in 2, 3 o 4», «da 3 a 20») e `rules.name`.
4. **PL-B (B6, `games/*/ui.js` di Scopa, Scopone, Tressette, Burraco, Scala 40, Cucù)**: dopo C6 `avanti` è in `legal`
   solo per chi ridà le carte (il capotavola, o il primo collegato). Scopa, Scopone e Tressette oggi disegnano «Dai le
   carte» per tutti, anche quando `avanti` manca: il tocco non manda nulla. Va mostrato il pulsante solo se `avanti` è
   in `st.legal`, e agli altri «Le carte le dà {Nome}». Il nome: il membro con `capo: true` se `on`, altrimenti il
   primo membro non computer con `on` e un posto (`seat !== null`): è la stessa regola del server. Burraco, Scala 40 e
   Cucù controllano già `legal` («Si aspetta la prossima mano.»): basta la frase. Sette e mezzo: «Dai la prossima mano»
   resta del banco; «Chiudi la partita» ora la vede solo il capotavola (o il banco, se il capotavola non è collegato).
   Se un ospite manda lo stesso `avanti`, il server risponde `errore` con `code: 'capotavola'` e il testo «Le carte le
   dà Anna.».
5. **PL-A (salotto e fine)**: il capotavola può cambiare durante il tavolo (dopo 60 s di assenza, C7): `st.me.capo` e
   `members[].capo` lo dicono già a ogni stato. Il telefono che perde il ruolo deve solo ridisegnare (oggi lo fa).
6. **PL-B (B5, `ui.js` di Tressette, Scala 40, Burraco)**: `st.view.vincolo` c'è nei tre giochi (stringa o `null`, mai
   assente). È `null` fuori turno e per la TV. In Scala 40 e Burraco può sostituire le frasi che oggi `ui.js` calcola da
   sé per il turno: «Lo scarto si prende solo…» (`scala-40/ui.js` riga 172), «Devi usare subito…» (riga 200), «Questa
   carta l’hai appena presa dagli scarti…», «Per chiudere serve almeno un burraco.» (`burraco/ui.js` righe 213-215).
   Le frasi che riguardano la scelta del momento (tre carte, un gioco non valido) restano dell'interfaccia.

## Domande per il supervisore

1. **Livelli del Burraco (C9)**: «bravo» non batte «facile» nel 55% (53,5% su 600 mani, 48% su 200 partite a 505).
   Si accetta così, oppure si rendono i livelli più diversi (un «facile» che sbaglia di più, un «bravo» più forte)? Se
   sì, in quale direzione: è una scelta di prodotto.

## Criteri di accettazione (§9.4)

| # | Stato |
|---|---|
| C-1 | fatto e verificato (C1) |
| C-2 | fatto e verificato (C2, prova «chi arriva tardi…» in `test/table/table.test.mjs`) |
| C-3 | fatto e verificato (C4, `test/games/opzioni.test.mjs`) |
| C-4 | fatto e verificato (C6, prove «le carte le ridà il capotavola…» e Sette e mezzo in `test/table/table.test.mjs`) |
| C-5 | fatto e verificato (C7, prove «il capotavola scollegato da più di 60 s…» e Durable Object con l'allarme) |
| C-6 | fatto e verificato (C8, `test/games/vincolo.test.mjs`; le prove esistenti sulle carte altrui sono verdi) |
| C-7 | fatto e verificato: `npm test` 448 verdi e 1 da fare (il Burraco di C9, che non è un criterio di C-7); `hub-giochi` 11 su 11 e `hub-tavolo` verdi nel worktree |

Fuori dai criteri, ma chiesto in C9: «bravo» batte «facile» nel 55% regge per Briscola (64%) e Scopa (76,5%), **non**
per il Burraco (53,5% su 600 mani, 48% su 200 partite a 505). Vedi C9 e le domande per il supervisore.
