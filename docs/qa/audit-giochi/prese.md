# Audit dei giochi di presa: Scopa, Scopa a 15, Scopone, Cirulla, Rubamazzo

Fatto il 18/12/2026 dal dipartimento Prodotto, ingegneria e IT (cappello: prove e qualità), su richiesta del
coordinatore. Il motivo: nel Burraco la mano di Sergio è finita con uno «stallo» che le regole vere non prevedono.
Questo audit cerca errori dello stesso tipo nei cinque giochi di presa: fini della mano o della partita inventate,
mosse lecite rifiutate o illecite accettate, punti contati male, carte perse o doppie, turni saltati, stati in cui
nessuno può muovere.

## In breve

- **Nessun errore di regola nei cinque motori.** Lo strumento ha giocato 7.560 partite intere (1.307.202 mosse), più
  1.500 partite fra il campione e il computer, più 10 casi limite cercati apposta. Non ha trovato nessun difetto.
- **Nessuna fine inventata.** La smazzata finisce solo dopo l'ultima carta. La partita finisce solo in tre modi: al
  traguardo con un primo solo, al cappotto della Cirulla o al napoleone dello Scopone, se è stato scelto. Il Rubamazzo
  finisce all'ultima carta. In parità al traguardo si gioca un'altra smazzata, come dicono le fonti.
- **Lo strumento sa trovare gli errori.** Ho messo apposta nel modello tre errori: la somma presa anche con la carta
  uguale in tavola, la scopa contata all'ultima carta e il sei che vale più del sette nella primiera. Ho anche fatto
  mostrare alla vista una carta coperta. Lo strumento li ha trovati tutti e quattro, con migliaia di segnalazioni ciascuno.
- **Corretto:** solo un commento in `games/scopa/rules.js`. Il dubbio «almeno 14 carte in tre» era aperto e ora è
  chiuso: con 40 carte, chi ne ha più di tutti da solo ne ha per forza almeno 14, quindi l'esito è lo stesso.
- **Il computer** gioca solo mosse valide e non manca mai una scopa. Però non ricorda le carte già uscite, e quindi
  lascia scope facili da 9 a 90 volte più spesso del campione. Il campione lo batte fra il 60 e il 69 per cento delle
  partite. Non l'ho corretto, perché la correzione non costa poco: il computer riceve solo la vista, che non porta le
  carte uscite.
- **Otto dubbi per Sergio**, su varianti in cui le fonti non sono d'accordo o non dicono niente. Il più importante
  riguarda la Cirulla: la matta dichiarata asso bussando prende tutta la tavola come un asso? Nelle partite simulate succede in
  una smazzata su tredici.

## Come è fatto l'audit

Lo strumento è `tools/qa/audit-giochi/prese.mjs`. Gioca le partite direttamente sul motore
(`packages/engine/src/match.js`, con `createMatch` e `act`), senza browser e senza tavolo. Accanto al motore tiene un
**modello delle regole scritto da capo dalle fonti**, che non importa niente da `games/`. A ogni mossa confronta il
motore con il modello:

- **le mosse valide** di ogni posto, una per una: una mossa in più nel motore è una mossa illecita accettata, una in
  meno è una mossa lecita rifiutata;
- **una mossa sbagliata** (una carta che prende lasciata in tavola, una presa che non torna, una carta che non è in
  mano), data direttamente ad `apply`, deve dare un errore di regola;
- **le carte**: sempre 40 e nessuna doppia, contando mazzo, mani, tavola e mazzetti;
- **il turno**: dopo una carta tocca al posto seguente, dopo una bussata a chi ha bussato; il mazziere gira a ogni
  smazzata e comincia chi lo segue; finite le carte in mano se ne danno 3 a testa;
- **la distribuzione**: 3 carte a testa e 4 in tavola, oppure 10 o 9 a testa nello Scopone; mai tre re in tavola con
  «Si ridanno le carte»; mai due assi in tavola nella Cirulla; i 15 e i 30 del mazziere;
- **i mazzetti**: le carte prese vanno a chi prende (alla coppia, in quattro), le scope si contano solo quando la tavola
  resta vuota e non con l'ultima carta della smazzata, le carte rimaste vanno a chi ha preso per ultimo;
- **i punti**: carte, denari, settebello, primiera con la tabella giusta, scope, re bello, napola, piccola, grande,
  bussate, contati dal modello e confrontati con quelli del motore, smazzata per smazzata e in totale;
- **la fine**: la smazzata finisce solo all'ultima carta; la partita finisce solo per un motivo delle fonti, con il
  vincitore giusto;
- **le viste** della TV e dei telefoni: mai le carte in mano agli altri (a parte quelle bussate della Cirulla) né quelle
  del mazzo; nello Scopone mai quante carte ha preso ognuno.
- **il tetto**: una partita che supera 20.000 mosse è un difetto. La più lunga ne ha avute 1.014 (Cirulla a 101).

I giocatori:

| Nome | Come gioca |
|---|---|
| computer | `games/<id>/bot.js` al livello «normale», quello del tavolo |
| computer-bravo | lo stesso al livello «bravo» |
| campione | un giocatore esperto scritto per l'audit: ricorda le carte uscite nella smazzata, calcola la probabilità che chi gioca dopo abbia la carta che spazza la tavola, dà più valore a settebello, sette, sei, denari (e re bello, napola, piccola e grande dove valgono), sceglie la presa migliore fra quelle possibili; nella Cirulla bussa sempre, con il valore della matta che fa la presa migliore; nel Rubamazzo ruba il mazzetto più grosso e mette in cima carte che gli altri difficilmente hanno |
| campione-computer | il campione ai posti pari (in coppia dove si gioca in coppia), il computer agli altri; in tre il campione gioca da solo contro due computer |
| caccia | cerca i casi limite: cala quando può (tavola sempre piena, molte prese possibili), prova la scopa con l'ultima carta, sceglie la presa più lunga o la più corta, nella Cirulla bussa una volta su due con un valore della matta a caso |
| caso | una mossa valida a caso |

Il campione è davvero più forte del computer: in 300 partite a due giocatori (lo Scopone in coppia), con le varianti
di base, vince il 60 per cento delle partite nella Scopa, il 67 nella Scopa a 15, il 66 nello Scopone, il 69 nella
Cirulla e il 62 nel Rubamazzo (`--forza 300`).

### Le partite giocate

Due serie di semi («a» e «b»), 10 partite per ogni configurazione (posti e varianti) e per ogni tipo di giocatore.

| Gioco | Configurazioni provate | Partite | Smazzate | Mosse | Difetti |
|---|---|---|---|---|---|
| Scopa | in 2, 3 e 4 · di base · «Si gioca lo stesso» con tre re · re bello e napola a 16 · a 21 | 1.440 | 8.791 | 323.827 | 0 |
| Scopa a 15 | in 2, 3 e 4 · le cinque prese (`solo15`, `libera`, `quindici`, `asso` a 31, `undici` con re bello e napola) | 1.800 | 7.238 | 266.006 | 0 |
| Scopone | 10 carte · 9 carte · 9 con tre re che restano · re bello, napola e napoleone · figure 10, 9, 8 a 21 · 9 carte con napoleone a 16 | 720 | 3.535 | 136.923 | 0 |
| Cirulla | in 2, 3 e 4 · di base · «Si prende quella» · bussate da 13 · a 26 · a 101 con le due varianti | 1.800 | 13.635 | 515.646 | 0 |
| Rubamazzo | in 2, 3 e 4 · di base · tutte le carte uguali · con la somma · obbligo della carta giocata · le tre varianti insieme | 1.800 | 1.800 | 64.800 | 0 |

### I casi limite cercati apposta

Tre o quattro re fra le 4 carte in tavola escono in una smazzata su 630 circa: il caso da solo non li dà abbastanza.
Lo strumento cerca fra i semi quelli che danno quella tavola con «Si gioca lo stesso», gioca la partita intera con il
campione, con la caccia e con il computer, e poi rifà lo stesso seme con «Si ridanno le carte» per controllare che la
tavola venga ridata. Tutti e dieci i casi passano.

| Caso | Seme |
|---|---|
| Scopa in 2, tre re | `b261074d7222f372211550dc6feabec1` |
| Scopa in 2, quattro re | `ec7eb302a61b77a29a71e32fa326aa25` |
| Scopa in 3, tre re | `2e6063dfa3409d5628e89bcaf4689de1` |
| Scopa in 3, quattro re | `c00f6ac89f841a66b52946edb1411d89` |
| Scopa in 4, tre re | `4e5a70f84e7925827a8273453f20ab31` |
| Scopa in 4, quattro re | `f9d62752aaa444627c183d5fd3495121` |
| Scopone con 9 carte, tre re | `dd6c94add41425921774e1fafcbfb585` |
| Scopone con 9 carte, quattro re | `d890289b3d1d801a4bc24b1a34bd87ad` |
| Scopa a 15, tre re (qui la regola non c'è) | `8e16e149388d28a26880daeaf65ea775` |
| Scopa a 15, quattro re | `193a2649b1fc1c5a8d8f2282e07fd72d` |

Gli altri casi limite sono usciti da soli nelle partite, tante volte (numeri delle due serie insieme):

| Caso | Scopa | Scopa a 15 | Scopone | Cirulla |
|---|---|---|---|---|
| tavola vuotata con l'ultima carta della smazzata (non è scopa) | 553 | 623 | 670 | 1.879 |
| più prese possibili con la stessa carta | 11.813 | 30.003 | 6.253 | 45.751 |
| primi pari oltre il traguardo: si gioca un'altra smazzata | 45 | 71 | 25 | 22 |
| arrivati insieme al traguardo, vince chi ha di più | 116 | 254 | 65 | 202 |
| carte pari (punto non dato) | 992 | 771 | 251 | 1.470 |
| primiera non data (parità o semi mancanti) | 427 | 385 | 172 | 630 |

Solo Cirulla: 23.602 volte l'asso che prende tutto; 11.873 bussate da 3, 1.078 da 10 o 13, 3.112 con la matta; 880
volte i 15 del mazziere e 723 i 30, 861 con la matta in tavola; 42 cappotti. Solo Scopone: 4 napoleoni. Solo Rubamazzo:
7.186 mazzetti rubati, 76 patte, 1.639 volte le ultime carte a chi ha preso per ultimo.

## Gioco per gioco

### Scopa (`games/scopa/rules.js`)

**Regole controllate.** Fonti rilette il 18/12/2026: pagat, «Scopa» (<https://www.pagat.com/fishing/scopa.html>) e
Wikipedia, «Scopa (gioco)» (<https://it.wikipedia.org/wiki/Scopa_(gioco)>). Tutte coincidono con il motore:

- 3 carte a testa, una alla volta, e 4 scoperte; poi altre 3 a testa finché il mazzo finisce. Con tre o quattro re
  fra le carte scoperte lo stesso mazziere rimescola e ridà («all the cards are gathered up, and are shuffled, cut and
  dealt again by the same dealer», pagat); in Desco è l'opzione `treRe`, accesa di base.
- La carta uguale ha la precedenza sulla somma («the single card must be captured, not the set», pagat); con più
  carte uguali se ne prende una; fra più somme si sceglie (Wikipedia).
- La presa è obbligatoria per la carta giocata («If a played card captures anything, the player must make the
  capture», pagat), ma si può giocare una carta che non prende.
- Scopa: chi svuota la tavola segna un punto, mai con l'ultima carta della smazzata («never counts as a scopa»,
  pagat). Le carte rimaste vanno a chi ha preso per ultimo.
- Punti: carte e denari a chi ne ha di più, in parità a nessuno; settebello; primiera con 7 = 21, 6 = 18, asso = 16,
  5 = 15, 4 = 14, 3 = 13, 2 = 12, figure = 10; senza un seme non c'è primiera; in parità a nessuno.
- Fine: vince chi arriva al traguardo con più punti; in parità si gioca un'altra smazzata (pagat); in tre, con due
  primi pari, continuano tutti e tre (Wikipedia).

**Simulazione.** 1.440 partite, tutti i giocatori, in 2, 3 e 4. Nessun difetto.

**Corretto.** Il commento sui punti in tre giocatori: Wikipedia scrive «almeno 14» carte in tre, «almeno 21» in due e
«almeno 6» denari, pagat «il maggior numero». Il commento lo teneva come dubbio aperto. È lo stesso esito: chi ha più
carte di tutti da solo ne ha per forza almeno 14 in tre (13 + 13 + 13 fa 39) e almeno 21 in due; chi ha più denari in
due ne ha almeno 6. Il codice non cambia.

**Dubbi per Sergio.** D1 e D2 (vedi la sezione dei dubbi).

**Computer.** Vedi la sezione del computer: lascia una scopa facile in 1,8 carte giocate su mille (il campione in 0,2).

### Scopa a 15 (`games/scopa-15/rules.js`, computer della Scopa)

**Regole controllate.** pagat, sezione «Scopa di Quindici», tre versioni; Wikipedia, «Scopa a quindici» e «Scopa a
undici»; Board Game Arena, aiuto della Scopa (<https://en.doc.boardgamearena.com/Gamehelpscopa>). Rilette il
18/12/2026. Il motore segue le fonti in tutte e cinque le prese:

- `solo15` (base): «It is only possible to capture cards that together with the played card total 15» (pagat, prima
  versione); BGA: «7 captures 8, King takes 5 or Ace + 4».
- `libera`: uguale, somma o 15, a scelta (pagat, seconda versione senza la restrizione).
- `quindici`: le stesse prese, ma si deve fare quella con meno carte («the played card must capture as few cards as
  possible», pagat).
- `asso`: come `libera`, e l'asso prende tutta la tavola se non c'è un altro asso, con un punto di scopa («this scores
  a point for a scopa», pagat); con un asso in tavola prende quello o fa 15; in tavola vuota resta giù.
- `undici`: «Alle regole normali si aggiunge la possibilità di prendere quando la carta giocata e le carte prese
  sommano undici» (Wikipedia, citata a parole).
- Nessuna fonte dà al mazziere i 15 o i 30 delle carte scoperte (lo fanno solo la Cirulla e l'Escoba spagnola): il
  motore giustamente non li dà.

**Simulazione.** 1.800 partite, in 2, 3 e 4, con tutte e cinque le prese. 4.494 volte l'asso che prende tutto. Nessun
difetto.

**Dubbi per Sergio.** D3.

**Computer.** Lascia una scopa facile in 7,5 carte giocate su mille (il campione in 0,4). Il campione vince il 67 per
cento delle partite.

### Scopone (`games/scopone/rules.js`)

**Regole controllate.** pagat, «Scopone» (<https://www.pagat.com/fishing/scopone.html>); le regole del Chitarrella su
pagat (<https://www.pagat.com/it/fishing/chita.html>); rilette il 18/12/2026.

- 9 carte a testa e 4 in tavola, a pacchetti di 3 e 2 (pagat; Chitarrella 8), oppure 10 a testa e tavola vuota.
  Con tre re in tavola si ridà, stesso mazziere (Chitarrella 9, 10; pagat).
- Comincia chi sta alla destra del mazziere (Chitarrella 6).
- Carta uguale prima della somma, una sola; fra più somme si sceglie; calata la carta la presa è obbligatoria; per non
  prendere si cala una carta che non prende (Chitarrella 11; pagat: «there is no obligation to play a card which makes a
  capture», «if the played card does make a capture, the captured cards must be taken»). Fare scopa non è obbligatorio
  (Chitarrella 40).
- Con l'ultima carta non si fa scopa (Chitarrella 15); le carte rimaste a chi ha preso per ultimo (Chitarrella 12).
- Primiera con la tabella del Chitarrella 18; chi ha i quattro semi batte chi ne ha tre (Chitarrella 22; pagat); in
  parità nessuno (Chitarrella 20). Opzione delle figure 10, 9, 8 (pagat, Gianni Millone).
- Fine a 11; se le coppie arrivano pari si continua (Chitarrella 24; pagat). Napoleone: tutti i denari vincono la
  partita (pagat). Napola: un punto per carta della fila di denari dall'asso, almeno fino al tre (pagat).

**Simulazione.** 720 partite in coppia, tutte le varianti. Nessun difetto. Le viste non dicono mai quante carte ha
preso ognuno (scelta di Desco: la memoria è il gioco).

**Dubbi per Sergio.** D4.

**Computer.** Lascia una scopa facile in 8,1 carte giocate su mille al livello «normale» e in 10,4 al «bravo» (il
campione in 0,1). Il «bravo» qui fa peggio del «normale» (vedi la sezione del computer). Il campione in coppia vince il
66 per cento delle partite. Il campione dell'audit non usa le convenzioni fra compagni del Chitarrella (carte pari,
spariglio, regole 28-36): un vero campione di scopone vincerebbe di più.

### Cirulla (`games/cirulla/rules.js`)

**Regole controllate.** pagat, «Cirulla» (<https://www.pagat.com/fishing/cirulla.html>), Wikipedia, «Cirulla»
(<https://it.wikipedia.org/wiki/Cirulla>), Board Game Arena; rilette il 18/12/2026. Con le carte italiane la matta è il
sette di coppe (pagat).

- 3 carte a testa e 4 in tavola; con due o più assi in tavola si ridà, la matta non conta come asso (pagat).
- Se le 4 carte fanno 15 il mazziere le prende e segna una scopa, con 30 due; la matta vale da 1 a 10 (pagat,
  Wikipedia).
- Prese: uguale, somma, 15, l'asso che prende tutto se in tavola non c'è un asso; con un asso in tavola l'asso prende
  quello o fa 15; in tavola vuota resta giù (pagat, Wikipedia). Fra le prese si sceglie (pagat; con «Si prende quella»
  la carta uguale vince sulla somma, come scrive Wikipedia).
- Bussate: 3 carte che fanno 9 o meno, 3 scope; tre carte uguali, 10; una sola delle due (2-2-2 fa 10); con
  «13 scope» le due insieme. Si bussa all'inizio del proprio turno con le 3 carte appena ricevute, a ogni giro di carte
  (pagat: «it can be claimed at each stage»).
- La matta dichiarata bussando tiene il valore anche per prendere (pagat: «for the rest of the play»; Wikipedia:
  «finché qualcuno non prende la carta»; BGA: «it'll retain that value for the purpose of capturing»); nei punti è il
  sette di coppe.
- Punti: scope (anche del mazziere e delle bussate), carte, denari, settebello, primiera, piccola (fila di denari
  dall'asso, almeno fino al tre, al massimo 6 punti), grande (fante, cavallo e re di denari, 5 punti). Tutti i denari
  vincono la partita. Fine a 51, in parità si continua.

**Simulazione.** 1.800 partite in 2, 3 e 4, tutte le varianti. Nessun difetto.

**Dubbi per Sergio.** D5, il più importante, e D6, D7.

**Computer.** Bussa sempre e sceglie la matta che fa più scope. Lascia una scopa facile in 9,2 carte giocate su mille
(il campione in 0,9). Il campione vince il 69 per cento delle partite.

### Rubamazzo (`games/rubamazzo/rules.js`)

**Regole controllate.** Le fonti e le scelte sono già in `docs/gaming-hub/ricerca/dubbi-regole.md` («Rubamazzo») e
nel commento del motore, con le decisioni dell'utente (G13: somma e obbligo). Il modello dell'audit le segue: carta
uguale (una a scelta, o tutte con `prendeTutte`); con la somma, se non c'è la carta uguale, i gruppi che fanno il valore;
furto solo con la carta uguale alla cima del mazzetto; con «Chi può prendere» chi ha una carta che prende dalla tavola
non può calare; con «Solo la carta giocata» la carta che prende deve prendere o rubare; le carte rimaste a chi ha preso
o rubato per ultimo, sotto il mazzetto; vince chi ha più carte, in parità è patta.

**Simulazione.** 1.800 partite in 2, 3 e 4, tutte le varianti. Nessun difetto.

**Dubbi per Sergio.** D8 (già noti, nessuna fonte nuova).

**Computer.** Nessuna delle anomalie misurate: ruba sempre il mazzetto più grosso. Il campione vince comunque il 62 per
cento delle partite, perché tiene il conto delle carte uscite e mette in cima al mazzetto carte che gli altri non
possono più avere.

## I dubbi per Sergio

Sono varianti in cui le fonti non sono d'accordo, o casi che le fonti non dicono. Non ho cambiato niente: la scelta è
di Sergio. Dove scrivo «citata a parole», lo strumento di lettura ha riassunto la pagina e non ha dato la frase intera.

| | Gioco | Il dubbio | Le fonti | Oggi in Desco |
|---|---|---|---|---|
| D1 | Scopa | Il traguardo di base in tre e in quattro | Wikipedia, dal libro di Farina: «tipicamente 11 punti, se si gioca in due giocatori; 16 punti, se si gioca in tre giocatori; o 21 punti, se si gioca a squadre» (citazione verificata in `docs/gaming-hub/ricerca/varianti-regionali.md` §2.2); pagat: 11, oppure «16 or 21 points» per accordo | 11 per tutti; 16 e 21 si scelgono. Già nota (P2-3 di `02-benchmark-regole.md`) |
| D2 | Scopa e Scopone | La napola ha un massimo? | pagat: «Some play that the maximum Napola is A-2-3-4-5-6 for 6 points. Others allow longer sequences»; Wikipedia: fino a 10 | Nessun massimo: con tutti i denari la napola fa 10 |
| D3 | Scopa a 15 | «Con meno carte» comprende la carta uguale e la somma? | Wikipedia (citata a parole) parla solo di prese a 15 e nell'esempio (asso, tre, quattro, cinque e fante in tavola, si gioca il sei) elenca solo asso e fante o quattro e cinque, non asso e cinque, che è la somma del sei; pagat, seconda versione: uguale, somma o 15 | Uguale, somma o 15, con meno carte (la seconda versione di pagat). La versione «solo a 15 con meno carte» non c'è |
| D4 | Scopone | Le carte di base | Chitarrella 1 e 8: «lo scopone con nove», nove a testa e quattro in tavola; pagat chiama «scientifico» la forma a 10 | 10 a testa, tavola vuota. Decisione già aperta (`00-direzione-creativa.md` §11.2, punto 1) |
| D5 | Cirulla | **La matta dichiarata asso bussando prende tutta la tavola come un asso?** E in tavola, ferma gli altri assi? | pagat, Wikipedia e BGA dicono che la matta tiene il valore dichiarato anche per prendere; nessuna dice se una matta che vale 1 è un «asso» per la regola dell'asso che prende tutto | Sì: la matta che vale 1 prende tutto se in tavola non c'è un asso, e in tavola conta come un asso. Il computer lo sa e sceglie l'asso quando conviene: nelle partite simulate è successo 535 volte su 6.835 smazzate. Esempio: in mano matta, due e tre, in tavola nove, quattro e otto; chi bussa con la matta asso segna 3 scope e poi con la matta prende tutta la tavola, un'altra scopa |
| D6 | Cirulla | Chi può prendere deve prendere, o solo la carta giocata? | Wikipedia (citata a parole): «Se è possibile effettuare una presa, il giocatore è obbligato a prendere»; pagat (citata a parole): si può giocare una carta che non prende anche quando un'altra prenderebbe, ma la carta che può prendere deve prendere | Come pagat: obbligo della carta giocata |
| D7 | Cirulla | La piccola arriva al sei o al sette? | pagat (citata a parole): al massimo 6 punti; Wikipedia (citata a parole): un punto per carta della fila fino al sette compreso | Fino al sei. Già dichiarata «non realizzata» nel motore |
| D8 | Rubamazzo | Con «Chi può prendere», un furto con un'altra carta vale come presa; in parità è patta | Nessuna fonte ne parla (`dubbi-regole.md`) | Già noti, nessuna fonte nuova |

Per D5 la proposta del responsabile di prodotto è chiedere a un giocatore genovese o al regolamento dei tornei dei
Giardini Luzzati, che pagat cita ma che non ho trovato in rete. Finché non c'è una fonte, la lettura di Desco è quella
letterale («tiene il valore»). Se Sergio sceglie l'altra, il cambio è piccolo (in `prese` di `games/cirulla/rules.js`,
l'asso che prende tutto solo per la carta che è davvero un asso) e va con una prova nuova in
`test/games/cirulla.test.mjs`.

## Il computer

Misure su tutte le carte giocate nelle due serie (le stesse regole per il computer e per il campione, così si
confrontano):

| Gioco | Scopa facile lasciata · computer «normale» | «bravo» | campione | Il campione vince |
|---|---|---|---|---|
| Scopa | 1,8 su mille | 1,6 | 0,2 | 60% |
| Scopa a 15 | 7,5 | 6,5 | 0,4 | 67% |
| Scopone | 8,1 | 10,4 | 0,1 | 66% (in coppia) |
| Cirulla | 9,2 | 6,6 | 0,9 | 69% |
| Rubamazzo | non si applica | | | 62% |

«Scopa facile lasciata» vuol dire: dopo la mossa, chi gioca dopo ha almeno una probabilità su due di spazzare la
tavola (contando le carte che non si sono ancora viste), la mossa non ha preso niente che valga quanto una scopa
(settebello, un sette, il re bello), e c'era un'altra mossa senza nessun rischio.

**Che cosa il computer fa bene.** Gioca solo mosse valide in tutte le 7.560 partite. Non manca mai una scopa. Non butta
il settebello e non lo lascia in tavola (al livello «bravo» è successo 10 volte su quasi 190.000 carte, al «normale» mai).
Nella Cirulla bussa sempre. Nel Rubamazzo ruba sempre il mazzetto più grosso.

**Le anomalie, in ordine di peso.**

1. **Non ricorda le carte uscite.** Il computer riceve solo la vista (`view`), che non porta le carte giocate nella
   smazzata; il livello «bravo» conta solo la tavola e la propria mano. Così non sa quando una carta è sicura. Esempio,
   Scopa in due, seme `a-2`, passo 105, all'ultimo giro: la tavola è vuota e il computer cala il due; l'altro ha un due
   e fa scopa. Il quattro era sicuro, perché gli altri tre quattro erano già usciti. È la causa quasi di tutte le scope facili
   lasciate e della forza del campione. **Non corretto**: serve dare al computer la memoria della smazzata. Il tavolo
   (`services/table`) conosce già tutte le mosse; si potrebbero passare al computer senza metterle nella vista dei
   telefoni (nello Scopone la vista senza storico è una scelta del prodotto). È un lavoro di architettura, fuori da
   questo audit.
2. **Nello Scopone il «bravo» lascia più scope del «normale»** (10,4 contro 8,1 su mille). Il «bravo» abbassa la paura
   della scopa quando vede poche carte di quel valore fuori dalla sua mano, ma senza le carte uscite il suo conto è
   sbagliato più spesso; il «normale» ha sempre paura. Si sistema con il punto 1.
3. **Conta come guadagno anche la carta che gioca.** Prendere con il re di denari o con il re bello gli sembra un
   guadagno, anche se in mano quella carta era già al sicuro. Così, di rado, prende una carta da poco con una carta buona
   e lascia il settebello in tavola. Esempio, Cirulla in quattro, «bravo», seme `a-9`, passi 38 e 40. Succede meno di una
   volta ogni diecimila carte: non vale una correzione adesso.
4. **Cirulla: sceglie la matta asso per prendere tutto.** È giusto con la lettura di oggi; se Sergio sceglie
   diversamente per D5, cambia insieme alla regola.

## Che cosa non è verificato

- L'audit gioca sul motore, non sul tavolo vero (`services/table`) né nel browser. Il tavolo vero lo prova già
  `npm run qa:partite` (`tools/qa/simula.mjs`), con i disturbi.
- Il modello dell'audit e il motore nascono dalle stesse fonti: se una fonte è letta male in tutti e due, l'audit non
  lo vede. Per questo ho riletto le fonti il 18/12/2026 (sezioni sopra) e messo nei dubbi ogni punto in cui non sono
  d'accordo.
- Le pagine di Wikipedia e di pagat le ho lette con uno strumento che riassume: le frasi fra virgolette sono quelle che
  lo strumento ha dato come testuali; dove ha riassunto lo scrivo («citata a parole»).
- Il regolamento dei tornei di Cirulla dei Giardini Luzzati e il regolamento della Federazione dello Scopone non li ho
  letti: non li ho trovati in rete.
- Il campione è un giocatore a regole fisse, non un campione vero: non usa le convenzioni fra compagni dello Scopone.
  Un campione vero batterebbe il computer ancora più spesso.
- `npm test` con la macchina carica (altri agenti al lavoro, carico medio fra 15 e 26) è caduto tre volte su tre, ogni
  volta su una o due prove a tempo e ogni volta su prove diverse: in `test/hub/casa.test.mjs` «una pagina ricaricata
  riprende la partita dov'era» e «azzeraCasa: il tavolo nuovo non si porta dietro quello di prima», in
  `test/games/burraco.test.mjs` «legal è veloce» (92,8 ms) e in `test/games/scala-40.test.mjs` la prova che misura
  `legal`. Da sole passano tutte. La stessa suite con due prove alla volta
  (`node --test --test-concurrency=2 test/*/*.test.mjs`) è verde: 1.824 prove, 1.823 passate, 0 fallite, 1 da fare.
  Non sono prove di questi giochi: le segnalo a chi tiene le prove del sito, perché sotto carico danno falsi allarmi.

## Come si rifà

```sh
# tutto: 10 partite per configurazione e per giocatore, più i casi limite (circa 50 secondi)
node tools/qa/audit-giochi/prese.mjs --partite 10 --seme a
node tools/qa/audit-giochi/prese.mjs --partite 10 --seme b --senza-casi
# un gioco solo, con il riepilogo in un file
node tools/qa/audit-giochi/prese.mjs --giochi cirulla --partite 20 --json /tmp/cirulla.json
# quanto è forte il campione (300 partite per gioco)
node tools/qa/audit-giochi/prese.mjs --forza 300
# rifare una partita: seme, posti, varianti e giocatore come nel rapporto
node tools/qa/audit-giochi/prese.mjs --giochi scopa --rifai a-2 --posti 2 --opzioni '{}' --politica computer
```

Lo strumento esce con 1 se trova un difetto, e scrive per ognuno il tipo, il seme, il passo e che cosa non torna.
