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

## Criteri di accettazione (§9.4)

| # | Stato |
|---|---|
| C-1 | fatto e verificato (C1) |
| C-2 | fatto e verificato (C2, prova «chi arriva tardi…» in `test/table/table.test.mjs`) |
| C-3 | fatto e verificato (C4, `test/games/opzioni.test.mjs`) |
| C-4 | non ancora fatto (P1) |
| C-5 | non ancora fatto (P1) |
| C-6 | non ancora fatto (P1) |
| C-7 | non ancora fatto |
