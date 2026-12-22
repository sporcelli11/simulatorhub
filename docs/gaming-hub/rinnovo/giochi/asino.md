# Asino · rapporto dello specialista (22/12/2026)

**Come leggere le etichette.** Da questa sessione i siti non si aprono: la rete dell'ambiente non risolve `it.wikipedia.org`,
`en.wikipedia.org` e `www.pagat.com`, e dopo tre rifiuti uguali non ho provato altri indirizzi. Le fonti di §7 le conosco
quindi in due modi, che scrivo ogni volta: **[R]** riassunto dato dal motore di ricerca, pagina non aperta; **[P]** lettura
fatta il 10/12/2026 da un altro agente e scritta in `games/asino/rules.js` o in `docs/gaming-hub/ricerca/`. **Il minimo di 4
fonti lette davvero non è raggiunto.** «DOCUMENTATO» qui vuol dire due fonti indipendenti, viste così. Prima di scrivere
regole nuove le voci si rileggono sull'originale.

## 1. Il gioco in tre righe

Si toglie una carta, si danno le altre, si scartano le coppie. A turno si pesca una carta coperta dalla mano del vicino; chi
resta con la carta senza gemella è l'asino. Non c'è bravura: il gioco vero è la mano che esita sulle carte, la faccia di chi
le tiene, la carta spinta un po' in fuori, e tutti che ridono quando l'asino cambia padrone.

## 2. Regole e varianti

| Regola o variante | Etichetta | In Desco |
|---|---|---|
| Si toglie una carta, coppie via, si pesca da chi sta a sinistra, il turno va a destra, comincia chi ha più carte | DOCUMENTATO (Asino [P][R], Uomo nero [R], Old Maid [P][R]) | sì |
| Chi finisce le carte è salvo e non gioca più | DOCUMENTATO | sì |
| Vecia: il fante di spade non fa mai coppia, si toglie un altro fante | UNA FONTE (Wikipedia [P][R]; qualcherisposta [R] conferma solo il fante di spade) | sì |
| Gatto mammone (tre di bastoni) | UNA FONTE [P] | sì |
| Ciuccio (un cavallo): Desco toglie un cavallo e ne lascia tre. Un'altra pagina toglie tre cavalli e ne lascia uno [R] | UNA FONTE per ciascun modo, **le due non coincidono**: DA VERIFICARE | il primo modo |
| Uomo nero: fante di picche, o di bastoni in altre zone; «chi l'ha in mano paga la penitenza» | UNA FONTE [R] | no (carte francesi) |
| **Mettere l'asino un po' più in alto nel ventaglio, fare facce** | UNA FONTE [P] (`rules.js`, righe 24-25). La ricerca di oggi non l'ha ritrovato | no |
| Mescolare o riordinare la mano prima di offrirla | DOCUMENTATO [R] (officialgamerules, Bicycle) | la mescola il tavolo |
| Penitenza a chi perde | DOCUMENTATO che c'è (Uomo nero [R]; Schwarzer Peter, segno nero sul viso con il sughero bruciato [R]). **Quale** penitenza si usi in Italia: DA VERIFICARE | no |
| Lettere A-S-I-N-O su più mani **in questo gioco** | nessuna fonte trovata: PROPOSTA NOSTRA | no |
| Lettere della parola a chi arriva ultimo, **nel gioco veloce** | DOCUMENTATO (Pig e Donkey su Pagat e Wikipedia [P][R]; «Porco» nella voce Tappo [R]) | no |

**L'asino «veloce» è un altro gioco** (Tappo, Porco, Pig, Donkey): quattro carte a testa, tutti passano una carta nello stesso
momento, chi ne ha quattro uguali si tocca il naso, o prende un tappo, o mette la mano al centro. L'ultimo perde. Il dito sul
naso è di Pig (DOCUMENTATO [R]); in Italia la versione senza tappi ha le mani una sopra l'altra (UNA FONTE [R]). Chi grida una
parola simile fa una finta, e chi ci casca è fuori (UNA FONTE [R]).

**Chi è fuori**: nell'Asino non trovo niente di documentato. Nel Porco siciliano chi è eliminato prova a far parlare chi gioca
ancora, per farlo eliminare (UNA FONTE [R]).

**Da giochi simili** (solo la meccanica): (a) Pig e Donkey, la parola che si compone rende lunga una mano da due minuti;
(b) Tappo, la finta; (c) dai giochi di Old Maid in rete [R] una lezione al contrario: nelle schede trovate nessuno dice di far
vedere su quale carta si sta fermando il dito, e un utente si lamenta di non poter riordinare la mano. Non li ho provati.

## 3. Com'è oggi in Desco

Guardato con: un film (4 posti), un giro di `visivo.mjs` in una copia fuori dal repository (4 e 8 posti: il riquadro dei cookie
copre metà delle foto), foto ferme con `tools/qa/foto-viste.mjs` (2, 4, 8 posti). Prova del gioco: 15 su 15 verdi.

- **TV**: una casella per giocatore con carte coperte, ultima coppia, due numeri e una targhetta; sotto, «Tocca a Bruno · pesca
  da Anna». Da una mossa all'altra **cambiano i numeri e basta**: nessuna carta passa da una mano all'altra.
- **Telefono di chi pesca**: i dorsi del vicino. Un tocco e la carta è già in mano, senza ripensarci e senza attesa.
- **Telefono di chi dà**: niente. La sua carta sparisce, poi legge «Bruno ti ha preso» con la carta. È il momento più bello del
  gioco e oggi lo scopre a cose fatte.
- **Chi aspetta**: guarda. **Chi è salvo**: «Sei salvo» su mezzo schermo vuoto, e le reazioni.

Misure (4.000-6.000 partite per numero di posti con il motore vero, pescate a caso; mosse, coppie
e attesa con la vecia, lettere con «Una a caso»):

| Posti | Mosse per mano | Pescate che fanno coppia | Mani per 5 lettere (per 3) | Quanta partita guarda in media chi è salvo |
|---|---|---|---|---|
| 2 | 6 | 82% | 7,5 (4,1) | — |
| 4 | 23 | 41% | 11,7 (5,9) | 14% |
| 6 | 42 | 29% | 15,4 (7,3) | 18% |
| 8 | 65 | 21% | 18,8 (8,6) | 19% |

Tre conseguenze: (1) chi è salvo aspetta **poco**, il vuoto vero è di chi aspetta il turno e di chi dà la carta; (2) in otto,
quattro pescate su cinque non fanno niente, quindi serve tensione anche senza coppia; (3) con la vecia in quattro l'asino cambia
mano solo 2,6 volte a partita: è l'evento raro. In due perde il 55% delle volte chi ha il primo posto, ma il posto gira a ogni
«Ancora una» (`table.js` 580-581): non serve correggere.

## 4. Problemi, in ordine di gravità

**Regole e privacy: nessun difetto trovato.** Le viste nascondono mani, ordine offerto, carta pescata e carta tolta, e le prove
lo controllano. Resta da chiarire la lettura del «ciuccio» (§2).

1. **La pesca non si vede** (grave). I dorsi della TV non hanno identità e le coppie usano `data-faccia` (`ui.js` 138-139),
   mentre `motion.js` fa volare solo `data-card`: durante la partita non vola niente. `style.css` riga 3 dice «Nessuna animazione».
2. **Chi dà la carta non partecipa** (grave). `legal` dà mosse solo a chi pesca (`rules.js`) e chi dà vede tutto dopo (`ui.js` 169).
3. **«Coppia!» copre la coppia** (medio). L'etichetta sta sopra le carte appena scartate e sopra le carte coperte (`film-asino-01`
   e nel mio film 03 e 04). Nessun pezzo di `ui.js` porta `data-evita`, che le regole chiedono.
4. **La fine non ha attesa** (medio). L'ultima pesca, la carta e il nome dell'asino compaiono nello stesso istante; dopo 2 s arriva
   il pannello (`FINE_MS`, `ui.js` 93). La carta dell'asino nel pannello della TV è larga circa 45 px su 1920.
5. **L'asinello finisce sotto il velo** (medio). `ar-affaccia` dura due scene (4,5 s sulla TV) e il pannello arriva dopo 2 s: per
   oltre metà del tempo è scuro e sta sopra la casella in basso a destra (foto `fine`, TV).
6. **Il computer gioca troppo in fretta** (medio). Manca `rules.pausa`: muove dopo 1,1 s, ma «Coppia!» resta 1,5 s sulla TV e, con
   «Salvo!» prima, 3 s. Le scene restano indietro rispetto alle mosse.
7. **Telefono in otto** (medio). «Dà una carta» va su tre righe o è tagliata dalla freccia, «Salvo» esce dalla sua casella e tocca
   la vicina, la casella di turno copre quella accanto (foto `otto`, `visivo` 8 posti).
8. **Telefono 360×640** (medio, DA VERIFICARE nell'app). Con sei carte da pescare la mano esce in basso, la frase dell'ultima pesca
   finisce dietro una casella e la coppia è tagliata. Il gioco non ha `ui.compatto`. Visto nella foto ferma, non in una partita.
9. **TV vuota in quattro, bucata in otto** (lieve). Con 4 posti le carte sono alte circa 130 px in caselle da 780. In otto chi
   aspetta perde i dorsi (`fuoco.js`), e chi non ha ancora coppie ha un buco al centro (Zio Pino, foto `otto`).
10. **Telefono di chi aspetta o è salvo: panno vuoto** (lieve), contro «niente aree vuote».

Fuori dal mio gioco: `consenso.js` dice «non sulla TV», ma nella copia di `visivo.mjs` il riquadro dei cookie c'è anche nella
schermata della TV. Può dipendere da come lo strumento apre la pagina: DA VERIFICARE da chi segue quel pezzo.

## 5. Proposte

### 5.1 «Il dito sulla carta»: la pesca in due tempi · P0 · M-L
- **Telefono di chi pesca**: il primo tocco alza una carta, un altro tocco la sposta su un'altra, «Prendi questa» la tira. La carta
  si gira solo lì. **Telefono di chi dà**: la sua mano resta scoperta per lui e **si alza la carta su cui l'altro ha il dito**. Se è
  l'asino, trattiene il fiato. **TV**: le carte coperte di chi dà al centro, enormi, tra le due pedine; il dorso sotto il dito si
  alza; poi vola a chi pesca. Se fa coppia si gira e si vede la coppia; se no entra coperto, uguale per ogni carta.
- **Regola**: nessuna cambia. È il gesto di sempre, fatto vedere (PROPOSTA NOSTRA di interfaccia).
- **Beneficio**: due persone giocano ogni turno e tutti guardano la stessa cosa. Risolve i problemi 1, 2, 3 e gran parte di 9 e 10.
- **Come**: mossa `punta { pos }` di chi ha il turno, stato `dito`, pubblico come posizione. A chi dà la vista aggiunge quale delle
  **sue** carte è. `pesca` resta com'è, così il computer e le partite registrate funzionano. File: `rules.js`, `bot.js`, `ui.js`,
  `style.css`, `prove.js`, `guide.js`, prova; `rules.pausa` per la carta che vola.
- **Rischi**: ogni `punta` riavvierebbe il tempo per mossa (`afterMove` → `puntaTempo`): va evitato, se no si perde tempo all'infinito;
  un tocco in più a mossa; tante `punta` nel registro (un tetto per turno). La TV non deve comportarsi in modo diverso quando la
  carta è l'asino, nemmeno nei tempi. Bilanciamento: nessun effetto, le posizioni restano mescolate.
- **Accettazione**: in ogni vista che non è di chi dà, `dito` è solo un numero; HTML e durata della TV uguali con la carta fissa e con
  un'altra senza coppia; `pesca` senza `punta` resta valida; `punta` non sposta `scade`; scena «Coppia!» fuori dalle carte (`data-evita`).

### 5.2 Il finale a due e la fine con il fiato sospeso · P0 · S-M
- **TV**: quando restano due giocatori la scritta «Ultimi due!» e le due mani enormi, una di fronte all'altra. All'ultima pesca: la
  coppia si scarta, resta **una carta coperta** per circa 1 s, si gira, «L'asino è Bruno!», l'asinello si affaccia su di lui, poi il
  pannello con la carta grande. **Telefono**: stessi tempi; chi perde vede l'asinello che gli muove le orecchie.
- **Regola**: tradizionale, nessuna cambia. **Beneficio**: il momento da ricordare c'è a ogni partita. Risolve 4, 5, 6.
- **File**: `ui.js` (`frames`, `result`), `style.css`, `rules.js` (`pausa`), `arene.css` (l'asinello finisce prima del pannello).
- **Rischi**: in due il finale è tutta la partita: lì la scritta non si mostra. La partita si allunga di circa 2 s.
- **Accettazione**: il primo fotogramma della fine non contiene la carta dell'asino, nome compreso; pannello dopo la fine
  dell'asinello; carta nel pannello della TV larga almeno 9vw; con meno movimento, stessi passi senza animazione.

### 5.3 «Spingi una carta»: il trucco di chi dà · P1 · M
- **Telefono di chi dà**: può toccare **una** sua carta, una volta per turno: «Spingila in fuori». **TV e chi pesca**: quel dorso sporge.
  È l'asino, o è un tranello? Risponde alla domanda dell'incarico: sì, chi ha l'asino può spingere una carta, e può spingerne una buona.
- **Regola**: trucco tradizionale, UNA FONTE [P]. Opzione «Trucchi». **Spenta finché la voce non è riletta**, poi la proporrei accesa.
- **Bilanciamento**: le posizioni restano mescolate, quindi contro chi pesca a caso non cambia niente; conta solo contro le persone.
- **Come e rischi**: è una mossa di chi **non** ha il turno. Una sola per turno, e non deve far ripartire l'attesa del computer. Il
  computer di turno muoverebbe prima che la persona spinga: serve un'attesa (`rules.pensa`), che però rallenta le partite con molti
  computer. `botMove` guarda solo il posto di turno, quindi il computer che dà non spingerebbe mai. Dipende da 5.1.
- **File**: `rules.js`, `ui.js`, `style.css`, `guide.js`, prova; forse `table.js`.
- **Accettazione**: la vista dice solo la posizione spinta; una seconda spinta è rifiutata; con l'opzione spenta la mossa non esiste.

### 5.4 La penitenza la scelgono i salvi · P1 · S-M
- **Telefono di chi è salvo**: tre penitenze gentili, ne tocca una. **TV**: alla fine, sotto l'asinello, la più scelta: «Bruno, fai il
  verso dell'asino!». Se nessuno ha scelto, la sceglie il tavolo.
- **Regola**: la penitenza è DOCUMENTATA, il voto e l'elenco sono PROPOSTA NOSTRA: opzione spenta. **Beneficio**: chi è salvo ha
  qualcosa da fare e la partita finisce con una risata nella stanza, non con una tabella.
- **Bilanciamento**: nessuno, si vota a risultato aperto e non lo tocca. **File**: `rules.js`, `ui.js`, elenco nuovo, `guide.js`, prova.
- **Rischi**: niente che umili, che faccia toccare altri, bere o uscire; niente nero sul viso; «Un'altra» per chi non può. La mossa è
  di chi non ha il turno (come 5.3). Con soli computer salvi sceglie il tavolo. A distanza la vede solo chi è in chiamata.
- **Accettazione**: votano solo i salvi, una volta; il voto non cambia `status().result.loser`; elenco passato con `scrittura-desco`.

### 5.5 Partita lunga: A-S-I-N-O · P2 · M
- **TV**: accanto a ogni nome cinque lettere vuote; chi perde la mano ne accende una, enorme. Chi completa la parola è l'asino della
  serata e la partita finisce: **nessuno viene eliminato prima**. **Telefono**: le proprie lettere nella barra.
- **Regola**: le lettere sono di Pig, Donkey e Porco; qui PROPOSTA NOSTRA: opzione spenta, «Una mano» resta quella di base.
- **Bilanciamento**: in quattro servono in media 12 mani. A 5 s per mossa (stima, non misura) sono circa 20 minuti, in otto molto di
  più: offrirla fino a 5 posti, o fermarsi alla terza lettera (6 mani, circa 10 minuti). Il primo posto gira a ogni mano.
- **File**: `rules.js` (più mani, `avanti`), `ui.js`, `carte-date.js` (oggi `smazzata: () => 1`), `guide.js`, `catalog.js` (durata),
  prova. **Rischi**: oggi una mano è una partita: cambiano il foglio «Controlla la partita» e il risultato scritto dal server.
- **Accettazione**: la partita finisce alla prima parola completa; la somma delle lettere è il numero di mani; replay identico.

### 5.6 L'asino veloce, come gioco a parte · P3 · L
- **Telefono**: quattro carte, se ne passa una tutti insieme; con quattro uguali si tocca il naso dell'asinello, gli altri appena se ne
  accorgono. **TV**: le mani che arrivano una sopra l'altra, l'ultimo prende una lettera.
- **Regola**: tradizionale, ma **un altro gioco**: non un'opzione dell'Asino, un id suo nel catalogo.
- **Rischi**: vince chi ha la rete e la TV più veloci. Prima una prova in stanza con telefoni veri, solo per misurare l'ordine d'arrivo.
  **Accettazione della prova**: con due telefoni toccati insieme, nessuno dei due arriva primo in più del 60% dei casi su 50.

**Scartate**: far vedere ai salvi chi ha l'asino (è un'informazione privata durante la partita, regola di prodotto); far indovinare
ai salvi chi perderà (somiglia a una scommessa, e il loro tempo è breve); annunciare che «l'asino ha cambiato mano» (rivela una carta).

**Pulizie da fare comunque (S)**: problemi 7 e 8 (targhetta corta «Dà», `ui.compatto`), 9 (carte più alte in quattro, niente buco).

## 6. La sola cosa da fare se se ne può fare una

**5.1, il dito sulla carta.** È l'unica che rimette nel gioco quello che al tavolo lo fa funzionare: uno sceglie, l'altro sa, tutti
guardano la stessa carta. Senza, le altre abbelliscono una tabella che cambia numeri.

## 7. Fonti

Nessuna aperta oggi. Tra parentesi come la conosco.
- https://it.wikipedia.org/wiki/Asino_(gioco_di_carte) ([P] 10/12/2026, [R] oggi)
- https://it.wikipedia.org/wiki/Uomo_nero_(gioco_di_carte) ([R])
- https://it.wikipedia.org/wiki/Tappo_(gioco) ([P], [R])
- https://en.wikipedia.org/wiki/Old_maid_(card_game) ([P], [R]) · https://www.pagat.com/passing/oldmaid.html ([P], [R])
- https://www.pagat.com/passing/pig.html ([P], [R]) · https://en.wikipedia.org/wiki/Pig_(card_game) ([R]) · https://bicyclecards.com/how-to-play/pig/ ([R])
- https://bicyclecards.com/how-to-play/old-maid · https://officialgamerules.org/game-rules/old-maid/ (mescolare prima di offrire, [R])
- https://de.wikipedia.org/wiki/Old_Maid · https://en.wikipedia.org/wiki/Black_Peter_(card_game) (il segno nero al perdente, [R]; il
  riassunto non dice quale delle pagine lo riporta)
- https://qualcherisposta.it/come-si-gioca-a-vecchia (vecia, ciuccio con un cavallo solo, [R]; pagina di scarsa autorità)
- Interne: `docs/gaming-hub/ricerca/carte-italiane.md` schede 51, 52, 54; `internazionali-e-tavolo.md` A20, A26.

## Realizzato (22/12/2026)

**ASI-1, il dito sulla carta.** Mossa nuova `punta { pos }`, fuori dal giro (`rules.aParte`): non cambia turno, sorte né
scadenza, al massimo 8 per turno (`PUNTA_MAX`). `pesca` vale anche senza `punta`. Sul telefono di chi pesca il primo tocco
alza la carta, un altro la cambia, «Prendi» o un secondo tocco sulla stessa la prende. La posizione (`view.dito`) è di
tutti; quale carta è (`view.ditoCarta`) arriva solo a chi la tiene: la sua carta si alza nella mano e la riga dice «Ha il
dito su questa carta» (o «sull’asino!» con la carta fissa). Il computer pesca e basta: il gesto lo mostra `ui.frames`
(400 ms) quando nessuno aveva già il dito lì. Il dorso vola davvero da chi dà a chi pesca (chiave `as-volo`, uguale per
ogni carta); chi pesca la vede girarsi, chi la dà vede partire la sua.

**ASI-2, il finale.** Quando restano in due la TV mette le due mani una di fronte all'altra, ferme ai loro posti («Ultimi
due!» una volta sola, non nelle partite in due). All'ultima pesca: volo, carta coperta al centro (1,1 s), la carta si gira,
spuntano le orecchie sulla pedina e si legge «L'asino è Bruno!» (3 s), poi il pannello. Fino al giro né il nome né la carta
stanno nello stato mostrato. L'asinello dell'arena si affaccia quando la carta si gira e se ne va prima del pannello.

**ASI-4, la penitenza.** Opzione «La penitenza», spenta. A mano finita tre proposte a sorte su 24 (`penitenze.js`, scritte
da noi), i salvi votano una volta, 20 secondi tenuti dal tavolo; decide la maggioranza, a pari voti la sorte. I computer
si astengono. Il voto resta segreto finché non si decide. Il risultato della partita non cambia; il pannello dice la
penitenza e un'alternativa («Se non puoi, …»).

**Pulizie.** Problemi 7, 8 e 9; `data-evita` su ventaglio, nomi, carta in arrivo e ultima carta; `rules.pausa` uguale alla
somma dei fotogrammi (`tempi.js` è letto dalle regole e dall'interfaccia). Tolti `FINE_MS`, le targhette «Dà una carta» e
«Pesca» e il conto delle coppie sulla TV. Il ventaglio sta su due file oltre le 6 carte, solo sul telefono di chi pesca.

**Tempi.** Una pesca del computer senza coppia dura 1,1 s sugli schermi, più il mezzo secondo del tavolo: circa 1,6 s
contro 1,1 s di prima. È il prezzo del gesto.

**Coda degli stati.** `coda.js` accorcia a 400 ms ogni fotogramma che ne ha un altro dietro: i passi lunghi si mandano a
pezzi (`interi()` in `ui.js`, come fa già il Quiz).

**Prove.** `test/games/asino.test.mjs`, 25 prove: tetto e scadenza della `punta`, privacy del dito, TV identica (disegno e
tempi) per tre carte diverse compreso l'asino, finale senza nomi in anticipo, pausa uguale ai fotogrammi, partite salvate
prima di oggi, penitenza (voti, pari, tempo, astensioni, opzione spenta, registro rifatto), testi delle penitenze.

**Non verificato.** Telefoni e TV veri, iPhone, Chromium 94, il sito compilato e il giro nel browser (`e2e`): i voli si
sono visti in Chromium con i moduli veri e un tavolo locale. Meno movimento: affidato ai token, non fotografato.
ASI-3 e ASI-5 restano rimandate, ASI-6 scartata.
