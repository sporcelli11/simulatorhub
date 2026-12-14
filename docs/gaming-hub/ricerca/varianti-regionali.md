# Varianti regionali delle regole · ricerca

Ricerca del 5 e 6 dicembre 2026, ramo `ci/varianti`, base `66d8d05`. Solo ricerca: nessun file di codice cambia.

La richiesta dell'utente: «Dai la possibilità di alcune personalizzazioni delle regole, magari non tutte, quelle che
si interpretano in modo diverso nelle regioni».

Questo documento elenca, gioco per gioco, le regole che in Italia si giocano o si leggono in modo diverso da una zona
all'altra o da una famiglia all'altra. In fondo c'è una proposta: 14 opzioni da fare dopo, al massimo 2 per gioco.
Tre di queste (Briscola in 3 con i primi pari, due del Rubamazzo) vengono dalla decisione dell'utente del 06/12 (G13 in
`docs/DECISIONI.md`): queste regole diventano opzioni scelte alla creazione della partita, con predefinita la regola
che ha le fonti più sicure. Quali due opzioni del Rubamazzo, e i loro predefiniti, sono una proposta di questo
documento (§2.5).

Documenti collegati: `dubbi-regole.md` (fonti della Briscola in 3 e del Rubamazzo), `../redesign/02-benchmark-regole.md`
(proposte P1 e P2 sulle opzioni), `carte-italiane.md` e `giochi-delle-feste.md` (schede dei giochi).

## 0. Come leggere

**Per ogni regola** ci sono cinque righe:

- **Dove**: la zona, solo se una fonte la nomina. «Nessuna zona» vuol dire che le fonti dicono «alcuni», «talvolta»,
  «some play», senza dire dove.
- **Fonte**: la sigla (vedi §1) e una frase breve copiata dalla pagina aperta. Le frasi inglesi restano in inglese.
- **Già opzione**: sì, no, in parte. Le chiavi sono quelle di `options` in `games/<gioco>/rules.js`.
- **Motore**: effetto sul codice e file toccati.
  - piccolo: una funzione e l'opzione, più le prove;
  - medio: una mossa o una fase nuova, con computer (`bot.js`), interfaccia (`ui.js`) e prove;
  - grande: un modo di giocare diverso, o informazioni private nuove da tenere fuori dalle viste.
- **Fonti indipendenti**: quante fonti diverse dicono la stessa cosa.
  - I siti delle app «Più» (`PIU-*`) sono della stessa azienda e sono commerciali: contano come una fonte sola, e
    dicono come gioca un'app, non che cosa dice la tradizione (nota del 05/12/2026 in `02-benchmark-regole.md`).
  - Studentville (`STV-*`) è commerciale e spesso ricopia Wikipedia: conta solo dove dice altro.
  - Una persona citata da pagat («Gianni Millone reports») resta una fonte sola.

**Discussioni al tavolo**: dove una fonte dice che sulla regola si litiga, lo scrivo. Le fonti più chiare:

- pagat sullo scopone: «it can be a source of endless debate between Scopone fans of different areas»;
- pagat sul cucù: «many groups just play without discussing this possibility until it happens, and then argue about
  it»;
- Wikipedia sul tressette: «è buona norma che i giocatori concordino sulle regole e varianti da considerare prima che
  abbia inizio il gioco»;
- pagat sul sette e mezzo: «Obviously it is advisable to check what special rules are in effect before playing.»

**Escluse perché giochi a sé** (come chiede il compito): briscola chiamata, scopa a quindici. Escluse anche le varianti
che in un'altra zona diventano un gioco con un altro nome:

- la briscola con gli accusi, che in Toscana «viene considerata un gioco diverso chiamato 151» (WP-BR);
- briscola a cinque, Venceslao, Mariaggia (WP-VB): giochi a sé.

**Escluse perché valgono solo con le carte francesi** (Desco usa il mazzo italiano da 40):

- il fante e la donna che si scambiano di valore. WP-BR: in Toscana «il fante (chiamato gobbo) e la donna si
  invertono». PG-BR: «many players, especially in the south, reverse the role of the Queen and Jack». Con le carte
  italiane il cavallo e il fante non cambiano.

## 1. Fonti

Aperte in questa ricerca. Le pagine di Wikipedia sono state lette nel testo sorgente (`action=raw`), alcune due volte
(il 5 e il 6 dicembre) per ricontrollare le frasi.

Seconda passata (06/12, dopo un verificatore indipendente): Wikipedia non era più raggiungibile in modo diretto (il
proxy della sessione rifiuta `it.wikipedia.org`, 403). Le frasi contestate sono state rilette solo in una copia
salvata dallo strumento di lettura, datata aprile 2025. Dove la frase non c'è in quella copia la segno «non
verificata»: può essere stata aggiunta dopo, ma oggi nessuno dei due controlli la conferma.

| Sigla | Fonte | Indirizzo |
|---|---|---|
| WP-BR | Wikipedia, Briscola | https://it.wikipedia.org/wiki/Briscola |
| WP-VB | Wikipedia, Varianti della briscola | https://it.wikipedia.org/wiki/Varianti_della_briscola |
| WP-SC | Wikipedia, Scopa (gioco) | https://it.wikipedia.org/wiki/Scopa_(gioco) |
| WP-SA | Wikipedia, Scopa d'assi | https://it.wikipedia.org/wiki/Scopa_d%27assi |
| WP-PR | Wikipedia, Primiera | https://it.wikipedia.org/wiki/Primiera |
| WP-SN | Wikipedia, Scopone | https://it.wikipedia.org/wiki/Scopone |
| WP-TR | Wikipedia, Tressette | https://it.wikipedia.org/wiki/Tressette |
| WP-RB | Wikipedia, Rubamazzetto (anche revisioni vecchie, vedi `dubbi-regole.md`) | https://it.wikipedia.org/wiki/Rubamazzetto |
| WP-40 | Wikipedia, Scala 40 | https://it.wikipedia.org/wiki/Scala_40 |
| WP-BU | Wikipedia, Burraco | https://it.wikipedia.org/wiki/Burraco |
| WP-7M | Wikipedia, Sette e mezzo | https://it.wikipedia.org/wiki/Sette_e_mezzo |
| WP-CU | Wikipedia, Cucù (gioco di carte) | https://it.wikipedia.org/wiki/Cuc%C3%B9_(gioco_di_carte) |
| WP-TO | Wikipedia, Tombola | https://it.wikipedia.org/wiki/Tombola |
| WP-ME | Wikipedia, Mercante in fiera | https://it.wikipedia.org/wiki/Mercante_in_fiera |
| PG-BR | pagat, Briscola | https://www.pagat.com/aceten/briscola.html |
| PG-SC | pagat, Scopa | https://www.pagat.com/fishing/scopa.html |
| PG-SN | pagat, Scopone | https://www.pagat.com/fishing/scopone.html |
| PG-TR | pagat, Tressette | https://www.pagat.com/tressette/tressette.html |
| PG-RB | pagat, Stealing Bundles (rubamazzo) | https://www.pagat.com/fishing/bundle.html |
| PG-40 | pagat, Scala 40 | https://www.pagat.com/rummy/scala40.html |
| PG-BU | pagat, Burraco | https://www.pagat.com/rummy/burraco.html |
| PG-7M | pagat, Sette e mezzo | https://www.pagat.com/banking/sette_e_mezzo.html |
| PG-CU | pagat, Cuckoo (carte francesi, con la variante americana) | https://www.pagat.com/cuckoo/cuckoo.html |
| PG-CC | pagat, Cucù con il mazzo dedicato di Campli | https://www.pagat.com/cuckoo/cucu.html |
| BIB | «La Bibbia del tressette» (autore «il regista»), PDF ospitato da pagat | https://www.pagat.com/docs/bibbia_del_tressette.pdf |
| NAI | Franco Pratesi, «Tressette» (1989), PDF su naibi.net | https://www.naibi.net/A/31-TRESSET-Z.pdf |
| FISCA | Federazione Italiana Scala 40, regolamento | https://www.fisca.it/regolamento_scala.html |
| FIBUR | Codice di gara F.I.Bur. (in vigore dal 1° marzo 2019, aggiornato al 15/05/2019), PDF | https://www.burraconetwork.com/file/fibur/upload_documenti/MVA4bGMxdFhcPjpcYHVHOzcoRV4I.pdf |
| FITAB | Codice di gara FITAB 2017, PDF (testo estratto e letto) | https://cru.unitn.it/sites/cru.unitn.it/files/6517/fitab_codice_gara_burraco_2017_.pdf |
| BGA-SC | Board Game Arena, aiuto della Scopa | https://en.doc.boardgamearena.com/Gamehelpscopa |
| PIU-BR | Briscola Più, regole (commerciale) | https://www.briscolapiu.it/regole-del-gioco-della-briscola |
| PIU-SC | Scopa Più, regole (commerciale) | https://www.scopapiu.it/regole-del-gioco-scopa |
| PIU-SN | Scopone Più, regole (commerciale) | https://www.scoponepiu.it/regole-del-gioco-scopone |
| PIU-TR | Tressette Più, regole (commerciale) | https://www.tressettepiu.it/regole-del-gioco-tressette |
| PIU-40 | Scala 40 Più, regole (commerciale) | https://www.scala40piu.it/regole-del-gioco-di-scala-40 |
| PIU-BU | Burraco Più, regole (commerciale) | https://www.burracopiu.it/regole-del-gioco-del-burraco |
| PIU-RB | Rubamazzo Più, regole (commerciale) | https://www.rubamazzopiu.it/regole-del-gioco-rubamazzetto |
| RDG | regoledelgioco.com, Rubamazzo | https://regoledelgioco.com/giochi-di-carte/rubamazzo/ |
| BOL | burraconline.com, regole (piattaforma commerciale, aperta nella seconda passata) | https://www.burraconline.com/en/how-to-play/ |
| STV-CU | Studentville, Cucù (commerciale) | https://www.studentville.it/guide/cucu-come-si-gioca-con-le-carte-napoletane/ |
| STV-SC | Studentville, Saltacavallo (commerciale) | https://www.studentville.it/guide/regole-del-saltacavallo-come-si-gioca-e-le-carte/ |
| STV-ME | Studentville, Mercante in fiera (commerciale) | https://www.studentville.it/guide/mercante-in-fiera-regole-del-gioco/ |

Le fonti del rubamazzo usate in `dubbi-regole.md` (comesigioca, cavallore, digitalmoka, agimeg, assopoker, Sky TG24)
non sono ripetute qui: le frasi e i giudizi sono in quel documento.

## 2. Gioco per gioco

### 2.1 Briscola

Opzioni di oggi: `dueTolto` (in tre, quale due si toglie), `carteDelCompagno` (in quattro, ultima mano).

**Tre e sette invertiti**

- Dove: basso Piemonte, Oltrepò Pavese, Nuorese, parti della Liguria.
- Fonte: WP-BR, «In alcune zone, come il basso Piemonte, l'Oltrepò Pavese, il Nuorese e parti della Liguria, i valori
  del tre e del sette sono tradizionalmente invertiti. In questo modo il 7 diventa la seconda carta più alta, e il 3
  diventa un liscio».
- Già opzione: no.
- Motore: piccolo. `games/briscola/rules.js` righe 13-15 (`POINTS`, `cardPoints`) e l'ordine di forza in
  `trickWinner` (riga 14, `STRENGTH`). Oggi `cardPoints` e `trickWinner` non ricevono le opzioni: cambiano le
  chiamate in `games/briscola/bot.js` (riga 18 le importa) e la vista a fine partita (riga 104). Testo in
  `games/guide.js`. Prove in `test/games/briscola.test.mjs`.
- Fonti indipendenti: 1, senza nota. Due ricerche sul web non hanno trovato altro.

**Partita su più smazzate**

- Dove: Romagna forlivese e ravennate (WP-BR); per il resto nessuna zona.
- Fonte:
  - WP-BR, «Nella zona della Romagna forlivese e ravennate il giocatore o la coppia che totalizza 3 (o 5) partite è
    il vincitore finale»;
  - PG-BR, «usually Briscola is played to the best of three or five games»;
  - PIU-BR, «Le partite di Briscola si giocano al meglio di 3 o 5 smazzate.»;
  - WP-BR, «Tale competizione può essere costituita da una singola partita o da una serie di partite.»
- Attenzione: «chi totalizza 3 partite» della Romagna vuol dire «al meglio di 5».
- Già opzione: no. Oggi la partita è una smazzata (`games/briscola/rules.js` riga 39: carte finite, `phase = 'over'`).
- Motore: medio. Serve una fase tra una smazzata e l'altra, come nella scopa: `games/briscola/rules.js` (`setup`,
  `apply` riga 39, `view` righe 95-107, `status` righe 113-117), riepilogo in `games/briscola/ui.js`, minuti in
  `games/catalog.js`. Il pari a 60 non dà la smazzata a nessuno. È la proposta P1-2 di `02-benchmark-regole.md`.
- Fonti indipendenti: 3 (WP, pagat, Più).

**«Regola Bini»: chi prende pesca per primo, ma esce chi gli sta a sinistra**

- Dove: «Al Nord, in particolare nell'area modenese» (zona **non verificata**, vedi sotto).
- Fonte: WP-BR, «il giocatore che vince una mano pesca per primo dal tallone; tuttavia, la mano successiva viene
  iniziata dal giocatore immediatamente alla sua sinistra.» **Non verificata** nella seconda passata: il verificatore
  non l'ha trovata, e la copia di WP-BR riletta il 06/12 (aprile 2025) non parla né di Modena né del Nord; lì chi
  vince la mano pesca per primo ed esce lui.
- Già opzione: no.
- Motore: piccolo (chi esce dopo la presa, in `games/briscola/rules.js` vicino a riga 34), ma cambia le strategie del
  computer in `bot.js`.
- Fonti indipendenti: 0 confermate. Una ricerca sul web non ha trovato altro. Non proposta.

**Silenzio, segni e parole**

- Dove: Romagna («alla prima mano è vietato parlare», WP-BR); Roma (PG-BR, «many groups do not use visual signals but
  instead allow a limited amount of conversation»).
- Già opzione: no.
- Motore: nessuno. Sono regole di comportamento al tavolo: il motore non vede né segni né parole.
- Fonti indipendenti: 2, su due cose diverse.

**Ultima mano in quattro: si guardano le carte del compagno?**

- Dove: nessuna zona. WP-BR: «a seconda degli usi del luogo, può vigere l'obbligo di non parlare... oppure di
  scambiarsi o guardare le carte».
- Già opzione: sì, `carteDelCompagno`.

**Briscola girata asso o tre: si rimette nel mazzo**

- Dove: nessuna zona. PG-BR: «Some people play that if the turned-up card... is an ace or a three... the card is put
  back in the middle of the deck and another card is turned up.»
- Già opzione: no.
- Motore: piccolo (`setup` di `games/briscola/rules.js`).
- Fonti indipendenti: 1.

**Vince chi arriva a 120**

- Dove: nessuna zona. PG-BR: «Some play that the winner is the first player to reach 120 points».
- Già opzione: no. Si sovrappone alla partita su più smazzate.
- Fonti indipendenti: 1.

**Briscola a quattro carte**

- Dove: Friuli Venezia Giulia (WP-BR, «In alcune zone del Friuli Venezia Giulia si gioca la Briscola a quattro
  carte»).
- Avvisi nella pagina: la frase che dice che imita il gioco in quattro ha «[non chiaro]»; quella che dice che dà più
  strategia ha «[senza fonte]».
- Già opzione: no. Motore: medio (carte in mano, pesca). Non proposta: la pagina stessa segna la voce come poco chiara
  e senza fonte.

**Briscola in tre con i primi pari: decisa dall'utente (G13)**

- Dove: nessuna zona. Le uniche fonti sono inglesi; nessuna fonte italiana tratta il caso.
- Fonte (da `dubbi-regole.md`, sezione «Briscola in 3»):
  - catsatcards, «a replacement hand should be played out amongst all three players to determine the winner»;
  - denexa, «in the event of a tie, the winner of a tie-breaker hand wins the game».
  - La patta tra i primi non ha fonti: è una scelta di prodotto.
- Già opzione: no. Oggi il motore dà patta e lascia vuoti i vincitori (`status`, righe 108-114 di
  `games/briscola/rules.js`).
- Decisione dell'utente del 06/12: diventa un'opzione scelta alla creazione della partita, con predefinita la regola
  con le fonti più sicure, cioè lo **spareggio con un'altra smazzata** (2 fonti contro 0). Vedi §4.
- Motore: medio. Una smazzata di spareggio in 3 dopo quella finita pari in testa (`apply`, `status`), riepilogo in
  `ui.js`. La smazzata di spareggio si gioca tra tutti e tre (catsatcards, «amongst all three players»). Il
  predefinito cambia il gioco di oggi, che dà patta.
- Fonti indipendenti: 2, secondarie e in inglese.

### 2.2 Scopa

Opzioni di oggi: `punti` (11, 16, 21), `treRe`.

**Re bello (il re di denari vale un punto)**

- Dove: Sicilia, dove prende il posto della primiera (WP-SC); per il resto nessuna zona.
- Fonte:
  - WP-SC (sul re bello), «Prima della partita si può decidere se metterlo in vigore oppure no... In Sicilia viene
    usato in alternativa alla Primiera (prima di iniziare la partita si decide se giocare con Rebello o Primiera).»;
  - PG-SC, «Some award an extra point to the player or team that wins the King of coins/diamonds.»;
  - PIU-SC: il re bello è tra le varianti;
  - BGA-SC: c'è l'opzione del re bello.
- Già opzione: no nella scopa; sì nello scopone (`reBello`).
- Motore: piccolo. `scoreDeal` in `games/scopa/rules.js` (riga 82) e `options` (riga 142). Il conto c'è già in
  `scoreScopone` di `games/scopone/rules.js` (righe 62-68), ma lo scopone importa dalla scopa: la funzione va spostata
  nella scopa (o in un file comune) per non creare un giro di import. Riepilogo in `games/scopa/ui.js`.
- Fonti indipendenti: 3 (WP, pagat, una delle due piattaforme). La primiera sostituita dal re bello, alla siciliana,
  ha 1 fonte: non è nella proposta.

**Napola (asso, due e tre di denari)**

- Dove: nessuna zona. WP-SC la lega alla scopa d'assi. WP-SA ha il napoleone: «la squadra che in una smazzata ha
  preso tutte le carte di denari vince immediatamente la partita». Nella prima passata lo legavo a una «Variante
  Lombarda»: nella copia di WP-SA riletta il 06/12 quel nome non c'è (vedi «Asso piglia tutto»).
- Fonte:
  - PG-SC, «Some award additional points for a sequence of at least three consecutive coins/diamonds beginning with
    the Ace... Some play that the maximum Napola is A-2-3-4-5-6 for 6 points. Others allow longer sequences»;
  - WP-SC: napola «(usata per esempio nella scopa d'assi)» e «Alcuni osservano la regola secondo la quale se si fa un
    Napoleone si vince immediatamente»;
  - PIU-SC e BGA-SC: la napola è tra le varianti.
- Già opzione: no nella scopa; sì nello scopone (`napola`, `napoleone`).
- Motore: piccolo. Come il re bello: `napolaOf` sta in `games/scopone/rules.js` (riga 55) e va reso usabile dalla
  scopa. È la proposta P1-6 di `02-benchmark-regole.md`.
- Fonti indipendenti: 3.

**Primiera alla veneta**

- Dove: Veneto (WP-SC); «In some regions» (PG-SC).
- Fonte: WP-SC, «Per il calcolo dei punti della primiera in Veneto viene usato un sistema diverso: ogni carta ha il
  suo valore nominale... tranne l'asso, che vale 5,5, e le figure, che valgono 0,5.» PG-SC: «In most cases this
  produces the same result as the normal values.»
- Già opzione: no.
- Motore: piccolo (`PRIMIERA` e `primiera` in `games/scopa/rules.js`, righe 36 e 64-71).
- Fonti indipendenti: 2. Non proposta: quasi sempre dà lo stesso esito.

**Primiera alla milanese (vince chi ha più sette)**

- Dove: Milano.
- Fonte: WP-SC, «A Milano invece si usa dare il punto di Primiera al giocatore con più 7; solo in caso di pareggio si
  usano i 6 e in caso di ulteriore pareggio gli Assi.»
- Già opzione: no.
- Motore: piccolo (stessa funzione `primiera`).
- Fonti indipendenti: 1. Riserva: potrebbe diventare un terzo valore dell'opzione `primiera` proposta per lo scopone.

**Settanta (i quattro sette valgono un punto in più)**

- Dove: nessuna zona. WP-SC: «In una delle varianti più diffuse, se la Primiera è composta da tutti e quattro i 7 si
  dice "Settanta" e vale un ulteriore punto aggiuntivo».
- Già opzione: no. Motore: piccolo. Fonti indipendenti: 1.

**Rosmarino (il fante di spade vale un punto)**

- Dove: nessuna zona. WP-SC: «rappresenta il Jack (8) di Spade/Picche e vale un punto per chi lo prende. Prima della
  partita si può decidere se metterlo in vigore oppure no.»
- Già opzione: no. Motore: piccolo. Fonti indipendenti: 1.

**Scopa a 6 punti (nove bello e dieci bello)**

- Dove: centro Italia, «in particolare nel Ternano» (zona **non verificata**).
- Fonte: WP-SC, «i punti sono 6, oltre i 4 punti classici sono sempre presenti il 9 bello e il 10 bello (9 e 10 di
  denari)». **Non verificata** nella seconda passata: il verificatore non l'ha trovata, e la copia di WP-SC riletta
  il 06/12 (aprile 2025) non parla né del Ternano né di 9 bello e 10 bello.
- Già opzione: no. Motore: piccolo. Fonti indipendenti: 0 confermate. Non proposta.

**Traguardo secondo i giocatori**

- Dove: nessuna zona. WP-SC (dal libro di Farina): «tipicamente 11 punti, se si gioca in due giocatori; 16 punti, se
  si gioca in tre giocatori; o 21 punti, se si gioca a squadre».
- Già opzione: sì, `punti`. Il predefinito non cambia con i giocatori (proposta P2-3 di `02-benchmark-regole.md`).

**Tra più somme: quale si prende**

- Dove: nessuna zona.
- Fonte: WP-SC (Farina), «il giocatore può scegliere la combinazione che più gli conviene o piace.»; PIU-SC, «è
  obbligatorio prendere la combinazione che ha il minor numero di carte»; BGA-SC, «There is a separate option for
  combination options: either allow only capture of the minimum number of cards, or allow any combinaison.»
- Già opzione: no (oggi si sceglie liberamente).
- Motore: piccolo-medio (`captures` in `games/scopa/rules.js` riga 46, usata anche dallo scopone).
- Fonti indipendenti: 3. Non proposta: nessuna fonte nomina una zona (P2-2 di `02-benchmark-regole.md`).

**Asso piglia tutto e scopa d'assi**

- Dove: nessuna zona verificata per l'asso piglia tutto. Emilia solo per la Sbarazzina (PG-SC, «a variant Sbarazzina,
  which is popular in Emilia. As in Scopa d'Assi an Ace takes all the cards on the table but this does not count as a
  sweep»; la Sbarazzina aggiunge anche i punti della bazzica, quindi è più vicina a un altro gioco).
- Lombardia: **tolta**. La prima passata citava una «Variante Lombarda» di WP-SA. Il verificatore non l'ha trovata e
  nemmeno la copia di WP-SA riletta il 06/12 (aprile 2025): nessuna «Lombarda», nessuna «Lombardia». E anche se ci
  fosse, riguarderebbe il napoleone (tutti i denari), non l'asso che prende tutto.
- È una variante della scopa? Sì, per queste fonti:
  - WP-SA, «La scopa d'assi è una variante del popolare gioco di carte italiano della scopa»;
  - WP-SC la mette tra le varianti: «Asso pigliatutto detta anche Scopa d'assi: Variante nella quale giocando un asso
    si prendono tutte le carte in tavola; la presa può valere o meno come scopa a seconda degli accordi tra i
    giocatori»;
  - PG-SC la elenca tra le «Variations» della scopa, con l'asso piglia tutto: «taking all the cards with an Ace does
    not count as a sweep»;
  - PIU-SC (asso pigliatutto tra le varianti) e BGA-SC (scopa d'assi semplificata e tradizionale).
  - WP le dà però una voce a parte. Lo scopone oggi la chiama «gioco a sé» (`games/scopone/rules.js` riga 42): il
    commento va corretto quando si fa l'opzione.
- Le fonti non concordano sui casi: la presa con l'asso vale scopa o no (WP-SC: «a seconda degli accordi»); l'asso
  giocato a tavola vuota «si prende da solo» (PG-SC, «Some play that if an Ace is played to the empty table it 'takes
  itself'»; WP-SA, «l'asso viene mostrato agli altri giocatori e poi aggiunto al proprio mazzo di carte prese»).
- Già opzione: no.
- Motore: medio. `captures` e il conto delle scope in `games/scopa/rules.js`, il computer in `games/scopa/bot.js`, lo
  stesso nello scopone.
- Fonti indipendenti: 4. Non proposta adesso: troppi casi da scegliere in una volta. È la prima riserva della scopa.

**Chiamarsi fuori**

- Dove: nessuna zona. PG-SC: chi si chiama fuori senza i punti «automatically lose the game».
- Già opzione: no (il commento di `games/scopa/rules.js` riga 21 la dichiara non fatta). Motore: medio.

### 2.3 Scopone

Opzioni di oggi: `carte` (10 o 9), `punti`, `reBello`, `napola`, `napoleone`, `treRe` (solo con 9 carte).

**Primiera con le figure 10, 9, 8**

- Dove: Italia del sud.
- Fonte: PG-SN, «Gianni Millone reports that in southern Italy it is common to use the values king = 10, horse
  (queen) = 9, jack = 8 when comparing primes, rather than valuing all pictures at 10. It rarely makes a real
  difference, because normally the Primiera is decided on 7's, 6's and Aces, but nonetheless it can be a source of
  endless debate between Scopone fans of different areas.»
- Regola di base (figure tutte 10): PG-SN e PG-SC; WP-PR e WP-SC danno la tabella con le figure a 10.
- Già opzione: no (il commento di `games/scopone/rules.js` riga 41 la dichiara non fatta).
- Motore: piccolo. `PRIMIERA` e `primiera` in `games/scopa/rules.js` (righe 36 e 64-71) ricevono una tabella dei
  valori; `scoreDeal` (riga 82) e `scoreScopone` passano le opzioni. Prove in `test/games/scopone.test.mjs`.
- Fonti indipendenti: 1 (una persona riportata da pagat), ma con una discussione documentata.

**Carte sotto l'11 in tavola: si ridà**

- Dove: nessuna zona. WP-SN: «anche se la somma delle quattro carte in tavola è minore di 11... si è soliti "mandare a
  monte la partita" e ridistribuire le carte.»
- Già opzione: no. Motore: piccolo (`setup`, solo con 9 carte). Fonti indipendenti: 1.

**Tavola messa (settebello in tavola: si ridà)**

- Dove: nessuna zona. WP-SN: «Ulteriore modalità detta "tavola messa"».
- Già opzione: no. Motore: piccolo. Fonti indipendenti: 1.

**Scopa all'ultima carta del mazziere, nella forma a 10**

- Dove: nessuna zona. PG-SN: «at least according to some players, the dealer's team does score one point for a sweep
  if the dealer's last card captures all the remaining table cards».
- Già opzione: no. Motore: piccolo. Fonti indipendenti: 1.

**Tutte le varianti della scopa valgono anche qui**

- WP-SN: «Quasi tutte le varianti della scopa si possono applicare allo scopone... re bello, l'asso pigliatutto».
  Re bello, napola e napoleone ci sono già.

### 2.4 Tressette

Opzioni di oggi: `punti` (21, 31, 41), `accuse` (le segna il gioco, le dichiari tu, senza), `segnali` (in quattro).

Wikipedia lo dice in apertura: «A causa della sua natura fortemente regionale, il tressette non ha regole
universalmente condivise e accettate» (WP-TR). NAI: «Anche nel più diffuso gioco a quattro esistono varianti sia ad
ognun per sè sia a coppie, con conteggio di accuse o senza».

**Traguardo secondo la zona**

- Dove: secondo la regione, senza dire quale. WP-TR: «un certo punteggio, la cui entità dipende dalla regione
  geografica (di solito 21, 31 oppure 41 punti)». BIB: «si può giocare a 21, 31 o 41 punti»; «Il modo più comune di
  giocare a tresette è "a 41 con l'accuso"». PIU-TR: «di solito è di 11, 21 o 31 punti».
- Già opzione: sì, `punti`. L'11 (P2-6) manca.

**Accusa obbligatoria o facoltativa**

- Dove: secondo la regione. WP-TR: «in alcune regioni italiane l'accusa è obbligatoria, mentre in altre è
  facoltativa». PIU-TR: «Un modo molto diffuso è il Tressette con accuso... solo nella prima mano».
- Già opzione: sì, `accuse`.

**Chiamarsi fuori**

- Dove: «In alcune regioni (o previo accordo tra i giocatori)» (WP-TR).
- Fonte:
  - WP-TR, «è considerata vincitrice la squadra che per prima totalizza il punteggio richiesto; ciò implica che la
    partita termina nell'istante stesso in cui una squadra lo raggiunge, anche se la mano non è ancora conclusa»;
  - PG-TR, «A player can stop the play at any time and claim to have reached 21 points with the tricks already won
    up to that point. If the claim is correct that side wins (irrespective of the other side's total) and if it is
    incorrect they lose.»;
  - BIB, «CHIAMATA FUORI: Qualunque giocatore ritenga di aver raggiunto o superato il punteggio prefissato, può
    chiedere di chiamarsi fuori quando è di mano.»
- Per pagat e per la Bibbia è una regola di base; per Wikipedia è regionale («In alcune regioni»).
- Le fonti divergono sul momento: BIB solo «quando è di mano»; PG-TR «at any time».
- Giocatori: BIB scrive «Qualunque giocatore»; PG-TR la mette nel gioco a coppie e non dice niente del gioco in due.
  Il motore ha 2 o 4 giocatori (`players.allowed`, riga 207): l'opzione vale per tutti e due, e in due chi si chiama
  fuori parla per sé.
- Già opzione: no (il commento di `games/tressette/rules.js` riga 54 la dichiara non fatta).
- Motore: medio. Una mossa nuova in `legal` e `apply` di `games/tressette/rules.js`; il conto dei punti delle prese
  già fatte (la funzione del conto di fine smazzata, vicino a riga 197); `status` per la fine immediata; il computer in
  `games/tressette/bot.js`; un pulsante in `games/tressette/ui.js`.
- Sulla vista: oggi `view` (riga 284) mostra i punti della partita, le prese contate (`tricks`) e le carte già giocate
  (`played`), non i punti della smazzata in corso. Chi si chiama fuori li conta a memoria, come al tavolo: va bene
  così, la memoria è parte del gioco.
- Fonti indipendenti: 3.

**Si può chiedere il carico che manca?**

- Dove: secondo la zona. WP-TR: «A seconda della località geografica, è possibile o meno chiedere quale sia il carico
  mancante oppure il seme della napoletana.»
- Già opzione: no.
- Motore: medio, con un nodo di privacy. La risposta rivela una carta in mano a un giocatore: va decisa con le regole
  di `CLAUDE.md` (informazioni private mai in una vista).
- Fonti indipendenti: 1. Non proposta.

**Chi esce per primo: chi ha il 4 di denari**

- Dove: nessuna zona. WP-TR: «può cominciare a giocare semplicemente il giocatore che possiede il 4 di denari...
  Non si tratta però di una regola fissa». PIU-TR: «quello che ha il 4 di denari inizierà il gioco». PG-TR e il
  motore: esce chi sta dopo il mazziere (`games/tressette/rules.js` righe 158 e 166).
- Già opzione: no. Motore: piccolo. È la proposta P2-5 di `02-benchmark-regole.md`.
- Fonti indipendenti: 2 (Wikipedia stessa dice che non è fissa). Non proposta: nessuna zona.

**Striscio ammesso o no**

- Dove: nessuna zona. PG-TR: lo striscio è «(not allowed by all players)».
- Già opzione: sì, `segnali` (valore «Busso e volo»).

**Quattro punti con l'asso del compagno**

- Dove: «in altre varianti regionali» (WP-TR): «è possibile il raggiungimento dei 4 punti nel caso in cui... il suo
  compagno possiede l'asso mancante».
- Già opzione: no. Motore: piccolo-medio (accuse in coppia). Fonti indipendenti: 1.

**Cappotto, stramazzo e simili**

- WP-TR dà 17 punti al cappotto con l'avviso «senza fonte»; PG-TR li conta come più partite. Le fonti non concordano:
  non proposta.

**Solo nomi diversi**: il tris di assi, due e tre dello stesso seme si chiama napoletana (Napoli), «Pulla» in alcune
regioni del nord, «Trinca» in Sardegna (WP-TR). È una parola, non una regola: nessuna opzione.

### 2.5 Rubamazzo

Opzione di oggi: `prendeTutte` (più carte uguali in tavola).

**Decisione dell'utente del 06/12 (G13)**: le varianti del Rubamazzo diventano opzioni scelte alla creazione della
partita, con predefinita la regola con le fonti più sicure. Fonti, frasi e giudizi completi sono in `dubbi-regole.md`,
sezione «Rubamazzo». Le varianti trovate:

- **Presa per somma** (centro-nord): RDG, «si possono svolgere delle addizioni solo per prendere le carte in tavola,
  mentre per rubare il mazzo è necessario avere lo stesso valore». Anche WP-SC elenca il «Rubamazzetto a somme» tra le
  varianti della scopa; Wikipedia 2016-2018 la diceva «conosciuta soprattutto nelle regioni del nord Italia». Motore:
  piccolo-medio (`movesFor` in `games/rubamazzo/rules.js`, si può riusare `captures` della scopa). È la proposta P1-3.
- **Furto per somma** (sud): RDG, «(principalmente giocata nel meridione)... è possibile rubare il mazzo anche
  attraverso una addizione». Motore: medio.
- **Obbligo sulla carta giocata**: PG-RB, «If the card you play matches the rank of any of the face up centre cards,
  you must take the card you played and any matched cards». Nessuna zona. Motore: piccolo.
- **Prima la tavola**: nessuna zona (Wikipedia 2019, agimeg, assopoker). Motore: piccolo.

**Le due proposte (al massimo 2 per gioco)**: presa per somma (`somma`) e obbligo (`obbligo`). Sono le due su cui le
fonti si dividono di più e quelle con più fonti (`dubbi-regole.md`, priorità ALTA e MEDIA). Il furto per somma resta
fuori per il tetto di due: è la prima riserva (§4.2). «Prima la tavola» ha priorità bassa.

Quale predefinito ha le fonti più sicure:

- `somma`, predefinito **«No, solo carte uguali»**. Per conto la somma ha più fonti italiane (regoledelgioco,
  comesigioca, Wikipedia 2016-2019, cavallore, Rubamazzo Più, Sky TG24). Per sicurezza no: sono siti di regole
  amatoriali, un sito commerciale, un articolo di giornale e un testo di Wikipedia poi tolto. E non sono d'accordo tra
  loro: regoledelgioco mette la somma nella versione del centro-nord, Wikipedia 2016-2018 «soprattutto» al nord. Dalla
  parte del no ci sono pagat (la fonte più usata sui giochi di carte) e la Wikipedia di oggi. Il punto su cui **tutte**
  le fonti concordano è la presa per carta uguale: è la regola più sicura, ed è quella del motore di oggi. Da dire
  all'utente: con un conto diverso (numero di fonti) il predefinito sarebbe la somma.
- `obbligo`, predefinito **«Chi può prendere deve prendere»** (lettura G). Fonti: regoledelgioco (e il Ticino che lo
  ricopia), Wikipedia dal 2020, implicito in comesigioca, betflag e assopoker. L'obbligo sulla sola carta giocata
  (lettura C) ha pagat, più agimeg e assopoker, recenti e deboli. È la regola del motore di oggi.

### 2.6 Scala 40

Opzioni di oggi: `uscita` (101, 201, una mano sola), `aperturaConScarto`, `chiusuraInMano` (conta doppio),
`aperturaSenzaJolly`, `nonApertoCento`.

Nessuna fonte nomina una regione. WP-40: «In partite o tornei non ufficiali è possibile trovare varianti locali che si
discostano da queste regole.»

**Chiusura in mano anche sotto i 40 punti**

- Dove: nessuna zona.
- Fonte:
  - WP-40, «Si può chiudere anche calando contemporaneamente tutte le carte, in questo caso si dice che si ha chiuso in
    mano, cioè senza avere mai aperto; quando si chiude in mano il valore totale delle carte può anche essere
    inferiore a 40 punti.»;
  - PIU-40, «Si può anche calare tutte le carte che si hanno in mano nello stesso turno» e «il valore totale delle
    carte calata può anche essere inferiore a 40» (riletta il 06/12: la frase è intera, non tagliata come diceva la
    prima passata).
- Contro: FISCA art. 4.1, «Per poter iniziare a calare dei 'giochi' è necessario che il valore delle carte 'calate' o
  giocate sia eguale o maggiore a 40 punti.» All'art. 9b, dove parla della chiusura in mano, non fa eccezioni.
  Wikipedia scrive questa regola nella sezione che dice di riassumere il regolamento FISCA, ma il testo FISCA non la
  contiene. Il motore segue FISCA (`games/scala-40/rules.js` riga 29).
- Già opzione: no.
- Motore: piccolo. `openingOk` (righe 333-338: oggi `>= OPENING`), il messaggio di riga 409, la ricerca del computer
  `findOpening` (riga 209). Prove in `test/games/scala-40.test.mjs`.
- Fonti indipendenti: 2 per il sì (una commerciale), 0 esplicite per il no (FISCA tace).

**Rientro di chi arriva al limite**

- Dove: nessuna zona.
- Fonte: PG-40, «Many people play that a player who reaches or exceeds the target score is not eliminated if there is
  more than one player still in the game. Instead, the scores of all players who have reached or passed the target
  are reset equal to the highest score of any player who is below the target.» FISCA art. 8: chi arriva a «101 ovvero
  201 punti» esce.
- Già opzione: no (il commento di `games/scala-40/rules.js` riga 40 la dichiara non fatta).
- Motore: medio. `closeHand` (righe 284-300): oggi chi arriva al limite esce (`s.out`); con il rientro il punteggio
  torna al più alto tra chi è sotto il limite. Cambiano la fine della partita, il riepilogo in `ui.js` e le prove.
- Fonti indipendenti: 1 (pagat, che però scrive «Many people play»).

**Traguardo 151**

- PG-40: «Some play that the score at which a player is eliminated from the game is 151 or 201 rather than 101.»
- Già opzione: in parte (`uscita` ha 101, 201 e una mano sola). Motore: piccolo. Fonti indipendenti: 1.

**Il jolly sostituito: da usare subito o da tenere**

- FISCA art. 5.3: il jolly «si debba necessariamente utilizzare poi»; WP-40: «obbligatoriamente, usandolo per formare
  e calare un gioco» (la prima passata scriveva «usandolo subito»: corretto sulla copia riletta il 06/12); PIU-40:
  «utilizzati immediatamente». PG-40 invece: «take the Joker either to use in another meld or to keep in hand».
- Già opzione: no. Motore: medio. Non proposta: tre fonti su quattro dicono come il motore di oggi.

**Altre varianti di pagat**: chiusura al primo giro (FISCA art. 6: «Non è possibile chiudere al primo giro»), chiusura
senza scarto, valori J 11 Q 12 K 13 A 14, più jolly, il divieto di scartare una carta che si attacca («several
versions of the rule»). Tutte «Some play», senza zona; il commento del motore le dichiara non fatte.

### 2.7 Burraco

Opzioni di oggi: `punti` (505, 1005, 1505, 2005, una mano sola), `premi` (base, semipulito, completi; predefinito
semipulito).

Qui le differenze sono tra federazioni e tra case, non tra regioni. WP-BU elenca più federazioni (FIBUR, FGB,
Fe.Bur.It., F.It.A.B.) con codici diversi.

**Pozzetto non preso da nessuno**

- Dove: nessuna zona; differenza tra federazioni.
- Fonte:
  - FIBUR art. 18: «Pozzo non preso 100 punti» e «Se entrambe le linee non hanno preso il pozzo, questo non sarà
    conteggiato.» Letta nella prima passata. **Non riaperta** nella seconda: il PDF non si apriva al verificatore, e
    il 06/12 non si apriva nemmeno qui (proxy 403 con curl; lo strumento di lettura non riesce a leggere il sito);
  - seconda fonte per il «non conta»: **non trovata**. Due ricerche sul web danno solo FITAB, pagat e siti che non ne
    parlano; burraconline.com scrive «a pozzetto that is not taken results in a negative score of -100 points», senza
    eccezione per il caso in cui nessuno lo prende;
  - FITAB: nella tabella «Pozzetto non preso 100», senza eccezione;
  - PG-BU, «a team that has not taken its pozzetto minus 100 points»;
  - PIU-BU, «una riduzione di 100 punti nel caso non si sia riusciti a prendere il pozzetto».
- Già opzione: no. Il commento di `games/burraco/rules.js` (righe 66-68) la prevede già con la chiave
  `pozzettoNonPreso`.
- Motore: piccolo. Una riga (475: `r.pozzetto = -NO_POZZETTO`) e `options` (riga 512); riepilogo in `ui.js`.
  È la proposta P1-1.
- Fonti indipendenti: 4 per il «meno 100 sempre» (FITAB, pagat, Più, burraconline, piattaforma commerciale); 1 per il «non conta» (FIBUR),
  letta una volta sola e non riverificata.

**Mano ridata se nessuno prende il pozzetto**

- WP-BU: «Se nessun giocatore ha preso il mazzetto, si rifà la partita.»
- Già opzione: no. Motore: medio. Fonti indipendenti: 1 (non è in FIBUR né in pagat).

**Dopo lo stallo si pesca per forza**

- PG-BU: «Some play that... the next player... must... draw».
- Già opzione: no. Motore: piccolo-medio. Fonti indipendenti: 1.

**Semipulito**

- WP-BU lo dice il più diffuso dei premi in più; PG-BU: «Some play». Già opzione: sì, `premi`.

### 2.8 Sette e mezzo

Opzioni di oggi: `monete` (gettoni a testa), `mani`, `pari`, `reale` (sette e figura, oppure dello stesso seme),
`mattaDaSola` (da 1 a 7, oppure mezzo punto).

**Cambiare il 4 (o il 3) come prima carta**

- Dove: Italia del sud, per il nome «barella» (WP-7M); per il resto nessuna zona.
- Fonte:
  - WP-7M, «se si riceve come prima carta un 4, si può scegliere se cambiare carta o tenere il 4, a proprio
    piacimento. In alcuni dialetti dell'Italia meridionale questa carta viene chiamata "barella"»;
  - WP-7M, «In alcune varianti di gioco se uno o più giocatori possiedono come prima carta o ricevono da una chiamata
    un 3 o un 4 hanno la possibilità di "bruciare" la loro carta all'inizio del gioco, ossia mostrarla al banco che
    dovrà prenderla e annullarla cedendo ai giocatori un'altra carta.»;
  - PG-7M, «Exchanging a four: Some allow a player whose initial face down card is a 4 to exchange it, receiving a
    new card from the dealer when his turn comes.»
- Già opzione: no.
- Motore: medio. Una mossa nuova in `legal` (riga 198) e `apply` di `games/sette-e-mezzo/rules.js`, solo come prima
  mossa e solo con un 4 (o un 3) coperto; il computer in `bot.js`; un pulsante in `ui.js`.
- Privacy: WP-7M fa mostrare la carta al banco. Nella vista va solo al posto del banco, oppure si scopre per tutti a
  fine mano come le altre carte coperte. Va scritto nel commento del motore come scelta di progetto.
- Fonti indipendenti: 2.

**Coppia di sette (triplèe)**

- Dove: Novara (WP-7M).
- Fonte: WP-7M, «Nella zona di Novara viene giocata una variante che prevede il "triplèe": si realizza con due 7, paga
  triplo e non prende il mazzo.» PG-7M: «Some play that a hand consisting of two sevens and no other cards beats
  everything else... A player who wins with a hand of two sevens takes over the bank».
- Le due fonti non concordano: per Novara il banco non passa, per pagat sì.
- Già opzione: no.
- Motore: medio. Due sette fanno 14, che oggi è sballato: serve una mano speciale e un pagamento triplo, che può
  superare i gettoni di chi paga.
- Fonti indipendenti: 2, discordi. Riserva.

**La matta**

- WP-7M: «Il re di denari (o in alcune regioni la donna di cuori o di quadri)»; PG-7M: «some use the Queen or Hearts
  instead» e «Seven of diamonds wild». Con il mazzo italiano la matta resta il re di denari: le alternative regionali
  valgono per le carte francesi.
- Già opzione: in parte (`mattaDaSola`).

**Altre**: asso a mezzo punto (WP-7M); il banco passa solo con un reale dello stesso seme (PG-7M, «Some play»); il
banco tiene fino a mazzo finito se il reale non è pagato doppio (WP-7M). Una fonte ciascuna, senza zona.

### 2.9 Cucù

Opzioni di oggi (14/12/2026): `vite` (da 1 a 10), `mazziereRe`, `assoDenari`, `dieciDenari` (il re di denari fa riprendere una vita), `ponte` (di base), `scoperte` (di base «Si vedono subito»),
`ultimaParita` (si rigioca o vincono insieme).

WP-CU: il gioco ha molti nomi secondo la zona («Cucco», «Passa l'asso», «Saltacavallo», «Zompacavallo», «Tuktuk in
Umbria»...). STV-SC: «praticato in modi diversi a seconda delle regioni», e consiglia di decidere prima «per evitare di
guastare lo spirito natalizio con discussioni».

**Ponte, o saltacavallo: il cavallo fa saltare lo scambio**

- Dove: «in alcune regioni d'Italia» (WP-CU); Campli, in Abruzzo, con il mazzo dedicato (PG-CC).
- Fonte:
  - WP-CU, «Se la persona a cui viene chiesta una carta ha in mano un cavallo... lo mostra e lo scambio verrà
    effettuato con il giocatore successivo (da qui il nome Saltacavallo con cui il gioco è chiamato in alcune regioni
    d'Italia...). Se il possessore del cavallo è il mazziere, il giocatore precedente, volendo, deve pescare la carta
    dal mazzo... Se anche il giocatore successivo al possessore del cavallo possiede un cavallo, lo scambio verrà
    effettuato con il secondo giocatore successivo.»;
  - PG-CC, sul cavallo del mazzo di Campli: «The exchanger must then try to exchange instead with the next player in
    turn. If the target player holding the horse is the dealer, the dealer keeps the horse and the exchanger receives
    the top card of the pack»;
  - PG-CU, variante americana con la donna: «If someone tries to trade with you and you have a queen they instead must
    trade their card with the person on their right. (If that person also has a queen, the player between the queens
    is not allowed to trade)»;
  - STV-CU, sui due cavalli di fila: «la situazione di regola equivale a un blocco».
- Due cavalli di fila: WP-CU fa saltare ancora; STV-CU e PG-CU bloccano lo scambio. Il mazziere con il cavallo:
  WP-CU e PG-CC concordano, si pesca dal mazzo.
- Nota: WP-CU avverte che «Saltacavallo è tuttavia più propriamente il nome di un altro gioco tipico delle carte
  napoletane».
- Già opzione: no (il commento di `games/cucu/rules.js` riga 38 la dichiara non fatta: «troppi casi che la fonte non
  chiarisce»). Con WP-CU e PG-CC i casi del mazziere e dei due cavalli hanno una fonte.
- Motore: medio. Lo scambio in `apply` (righe 167-176) passa al giocatore dopo; il cavallo mostrato va in `s.shown`
  come il re; il computer in `bot.js`; `ui.js` mostra il cavallo.
- Fonti indipendenti: 3 (WP, pagat Campli, pagat americana), più Studentville per i due cavalli.

- Aggiornamento del 14/12/2026: il ponte è un'opzione dal 12/12 (`ponte`) e dal 14/12 è **acceso di base**, per scelta
  dell'utente (`docs/DECISIONI.md` G23: «Il 9 salta e il 10 blocca»).

**Re e cavallo scoperti dalla distribuzione (regola della casa dell'utente, 14/12/2026)**

- Richiesta: «se ho un 9 o un 10 la gente non può prendersi le mie carte. Queste devono essere scoperte» (G23).
- Fonte scritta: **nessuna trovata**. WP-CU: il re si mostra solo «se il precedente giocatore chiede di cambiare»;
  PG-CU e PG-CC fanno lo stesso. Ricerca del 14/12/2026 (una ricerca sul web con «cucù re scoperto subito cavallo
  salta»): nessuna pagina descrive il re o il cavallo tenuti scoperti dall'inizio. È una regola della casa, dichiarata.
- Opzione `scoperte`: «Si vedono subito» (di base) o «Si mostrano allo scambio» (WP-CU). Con «Si vedono subito» il re, e
  il cavallo quando c'è il ponte, stanno scoperti in mano a chi li ha dalla distribuzione e dopo ogni carta che cambia
  di mano; lo scambio che finirebbe su un re scoperto non si offre (avrebbe lo stesso risultato di «tengo»).
- Motore: `games/cucu/rules.js` (`scopri`, `bersaglio`, `inutile`); prove «cucù casa» in `test/games/cucu.test.mjs`.

**Mamone (il 3 di bastoni fa perdere una vita)**

- Dove: provincia di Bari.
- Fonte: WP-CU, «chi gira il 3 di bastoni (detto Mamone) perde istantaneamente una vita».
- Già opzione: no. Motore: medio. Fonti indipendenti: 1. Riserva.

**Il dieci di denari blocca tutti gli scambi**

- WP-CU: «In alcune varianti il dieci denari capitato ad un giocatore addirittura blocca tutte le carte e fa finire
  il turno senza dare la possibilità a nessuno di cambiare.» Il dieci di denari che fa riprendere una vita è già
  l'opzione `dieciDenari`. Questo uso no. Fonti indipendenti: 1.

**Già opzioni**: mazziere con il re (WP-CU, «In alcuni tavoli»), asso di denari, re di denari, ultima parità (PG-CU,
«argue about it»). La bussata (WP-CU, «molto diffusa») è una regola di comportamento: il motore non la vede.

### 2.10 Tombola

Opzioni di oggi: `cartelle` (1, 2, 3, 4, 6), `tombolino`.

Nessuna fonte nomina una regione per una regola. Le differenze sono tra famiglie.

**Il premio dopo non sulla stessa riga**

- Dove: nessuna zona. È un uso di famiglia.
- Fonte: WP-TO, «talvolta si introduce anche la regola secondo la quale chi vince un premio su una riga non può vincere
  il premio successivo sulla stessa riga della stessa cartella. Quindi chi fa un ambo sulla prima riga non può fare
  terno sulla prima, ma solo sulla seconda o sulla terza, ma può comunque fare quaterna sempre sulla prima riga.»
  Subito dopo: «Tuttavia la regola sopra esposta non trova riscontro nelle regole ufficiali della tombola per cui
  l'interpretazione più corretta stabilisce che l'ambo, il terno, la quaterna e la cinquina possono essere eseguiti
  sulla stessa riga».
- Già opzione: no.
- Motore: piccolo. `winnersOf` in `games/tombola/rules.js` (righe 76-81) e la riga di ogni premio salvata in
  `s.prizes` (riga 131). Prove in `test/games/tombola.test.mjs`.
- Fonti indipendenti: 1.

**Il tabellone gioca (le sei cartelle del banco)**

- WP-TO: «Il banco non può vincere con la cartella dei numeri», ma poco dopo il banco versa la quota delle sei
  cartelle del tabellone, «come variante... in forma parziale». La voce si contraddice.
- Già opzione: no. Motore: medio. È la proposta P2-13.

**Decina o rampazzo**

- WP-TO: «la decina o rampazzo (cioè due file complete nella stessa cartella)». Già opzione: no. Motore: piccolo-medio.

**I nomi dei numeri**: i simboli della smorfia «possono variare di città in città» (WP-TO). Testo, non regola.

### 2.11 Mercante in rete

Opzioni di oggi: `monete` (gettoni a testa), `quota`, `premi` (3, 4, 5), `carte` (all'asta, oppure tutte date).

Nessuna fonte nomina una regione.

**Quante carte a testa e quante all'asta**

- WP-ME: all'asta «una o più carte alla volta», anche «al buio»; i premi sono «da 3 a 6... in base al numero di
  partecipanti». STV-ME: «un numero di carte... compreso tra 1 e 3. L'importante è che 3/4 del mazzo rimanga in mano
  al mercante».
- Già opzione: in parte (`carte`, `premi`). È la proposta P1-5.

**Premio Esposito**

- WP-ME lo cita come variante. Una ricerca sul web non ha trovato altro sul gioco. Fonti: 1.

## 3. Quanto le regole sono «regionali»: riepilogo

Solo le zone che una fonte nomina e che sono state confermate. Le zone non verificate nella seconda passata sono segnate.

| Gioco | Regole con una zona nominata | Già coperte da opzioni |
|---|---|---|
| Briscola | tre e sette (Piemonte, Oltrepò, Nuorese, Liguria); più partite (Romagna); 4 carte (Friuli, «[non chiaro]» e «[senza fonte]»); regola Bini (modenese: **non verificata**) | carte del compagno, due tolto |
| Scopa | re bello al posto della primiera (Sicilia); primiera veneta e milanese; Sbarazzina (Emilia); 6 punti (Ternano: **non verificata**). Asso piglia tutto: nessuna zona (la «Lombardia» della prima passata è tolta) | traguardo |
| Scopone | primiera 10, 9, 8 (sud) | re bello, napola, carte |
| Tressette | traguardo, accusa, chiamarsi fuori, chiedere il carico (tutte «secondo la regione», senza dire quale) | traguardo, accuse, segnali |
| Rubamazzo | somma (centro-nord), furto per somma (sud) | prende tutte |
| Scala 40 | nessuna | uscita, apertura, chiusura in mano |
| Burraco | nessuna (differenze tra federazioni) | traguardo, premi |
| Sette e mezzo | triplèe (Novara). Il sud vale solo per il nome «barella» del 4, non per la regola del cambio | matta, reale, pari |
| Cucù | ponte (alcune regioni, Campli); Mamone (Bari) | mazziere con il re, denari, ultima parità |
| Tombola | nessuna (usi di famiglia) | tombolino |
| Mercante | nessuna | carte, premi |

## 4. Proposta: 14 opzioni da fare dopo

Criteri, nell'ordine: differenza regionale documentata; regola su cui si discute al tavolo; effetto sul motore non
grande. Al massimo due per gioco, contando anche le tre opzioni che vengono dalla decisione dell'utente del 06/12 (G13).
Il predefinito è la regola con le fonti più sicure; dove il conto delle fonti non basta lo dico.

**Non tutte hanno una differenza regionale.** La colonna «Zona» dice se una fonte nomina un luogo. Otto opzioni su
quattordici non ne hanno. Due vengono dalla decisione dell'utente (sotto). Le altre sei entrano per il secondo
criterio (se ne discute al tavolo): se l'utente vuole solo varianti regionali in senso stretto, sono queste da
togliere:

- Scopa `napola`: nessuna zona;
- Scala 40 `inManoSotto40` e `rientro`: nessuna regione (tutte «Some play» o regolamenti);
- Burraco `pozzettoNonPreso`: differenza tra federazioni, non tra regioni;
- Tombola `stessaRiga`: uso di famiglia;
- Sette e mezzo `cambio`: nessuna zona per la regola; il sud vale solo per il nome «barella».

Anche la Scopa `reBello` è al limite: la Sicilia lo usa al posto della primiera, mentre l'opzione lo aggiunge. Le
opzioni decise dall'utente (Briscola `primiPari`, Rubamazzo `obbligo`) non hanno zona, ma non dipendono da questo
criterio.

| # | Gioco | Chiave | Etichetta | Valori | Predefinito e fonte | Zona | Motore |
|---|---|---|---|---|---|---|---|
| 1 | Briscola | `partita` | Quante smazzate? | «Una smazzata» · «Al meglio di 3» · «Al meglio di 5» | «Al meglio di 3»: PG-BR «best of three or five», PIU-BR «al meglio di 3 o 5» | Romagna forlivese e ravennate (per «al meglio di 5») | medio |
| 2 | Briscola | `primiPari` (**G13**) | In tre, se i primi sono pari | «Si gioca un'altra smazzata» · «Pari tra i primi» | «Si gioca un'altra smazzata»: catsatcards, denexa; il pari tra i primi non ha fonti | nessuna (solo fonti inglesi) | medio |
| 3 | Scopa | `reBello` | Re bello? | «No» · «Sì» | «No»: per PG-SC e WP-SC è un'aggiunta da decidere prima («Some award», «si può decidere») | al limite: Sicilia, ma per il re bello al posto della primiera | piccolo |
| 4 | Scopa | `napola` | Napola? | «No» · «Sì» | «No»: PG-SC «Some award», WP-SC, PIU-SC e BGA-SC la mettono tra le varianti | **nessuna** | piccolo |
| 5 | Scopone | `primiera` | Le figure nella primiera | «Tutte 10» · «Re 10, cavallo 9, fante 8» | «Tutte 10»: PG-SN, PG-SC, WP-PR | sud (PG-SN, una persona riportata) | piccolo |
| 6 | Tressette | `fuori` | Ci si può chiamare fuori? | «No» · «Sì, quando sei di mano» | **Domanda per l'utente.** Per le fonti «Sì, quando sei di mano» (BIB; PG-TR «at any time»), ma cambia il gioco di oggi | «In alcune regioni» (WP-TR), senza dire quali | medio |
| 7 | Scala 40 | `inManoSotto40` | Chiusura in mano anche sotto i 40? | «No» · «Sì» | **Domanda per l'utente.** «No» per FISCA (art. 4 e 9b), «Sì» per WP-40 e PIU-40 | **nessuna** | piccolo |
| 8 | Scala 40 | `rientro` | Chi arriva al limite | «Esce» · «Rientra con i punti del più alto tra chi è sotto il limite» | «Esce»: FISCA art. 8, WP-40 | **nessuna** | medio |
| 9 | Burraco | `pozzettoNonPreso` | Se nessuno prende il pozzetto | «Meno 100 a tutti» · «Non conta» | «Meno 100 a tutti»: PG-BU, FITAB, PIU-BU, BOL. «Non conta» solo FIBUR, non riverificata | **nessuna** (federazioni) | piccolo |
| 10 | Sette e mezzo | `cambio` | Prima carta 3 o 4: si cambia? | «No» · «Solo il 4» · «Il 3 e il 4» | «No»: per PG-7M e WP-7M è una variante («Some allow», «In alcune varianti») | **nessuna** per la regola (il sud solo per il nome «barella») | medio |
| 11 | Cucù | `ponte` | Il cavallo fa saltare lo scambio? | «No» · «Sì» | «No»: WP-CU la mette tra le varianti, «in alcune regioni» | alcune regioni (WP-CU); Campli, Abruzzo (PG-CC) | medio |
| 12 | Tombola | `stessaRiga` | Premi sulla stessa riga? | «Sì, tutti» · «No, il premio dopo su un'altra riga» | «Sì, tutti»: WP-TO, «l'interpretazione più corretta» | **nessuna** (uso di famiglia) | piccolo |
| 13 | Rubamazzo | `somma` (**G13**) | Si prende per somma? | «No, solo carte uguali» · «Sì, come a scopa» | «No, solo carte uguali»: l'unico punto comune a tutte le fonti; pagat, Wikipedia di oggi; motore di oggi (§2.5) | centro-nord (RDG; Wikipedia 2016-2018 «nord Italia») | piccolo-medio |
| 14 | Rubamazzo | `obbligo` (**G13**) | Chi deve prendere? | «Chi può prendere» · «Solo la carta giocata» | «Chi può prendere»: regoledelgioco, Wikipedia dal 2020, comesigioca; motore di oggi (§2.5) | nessuna | piccolo |

Per gioco: Briscola 2, Scopa 2, Scopone 1, Tressette 1, Rubamazzo 2, Scala 40 2, Burraco 1, Sette e mezzo 1, Cucù 1,
Tombola 1, Mercante 0 (nessuna differenza documentata). Totale 14, mai più di 2 per gioco. Per restare a 2 nella
Briscola, `treSette` passa tra le riserve (§4.2).

### 4.1 Note per chi le fa

Testi (aiuto dell'opzione, `help`), da rivedere con `.claude/skills/scrittura-desco/SKILL.md` quando si scrive il
codice:

1. **Briscola `partita`**. Aiuto: «Al meglio di 3: vince chi vince 2 smazzate. 60 pari non conta.» Oggi la partita è
   una smazzata: con il predefinito proposto dura di più (rivedere i minuti in `games/catalog.js`). Se l'utente
   preferisce partite brevi, il predefinito resta «Una smazzata» e il 3 è la prima scelta. La Romagna («chi totalizza
   3 partite») è il valore «Al meglio di 5».
2. **Briscola `primiPari`** (decisione dell'utente). Aiuto: «In tre, se due o tre giocatori finiscono primi a pari
   punti, si gioca un'altra smazzata tra tutti e tre. Vince chi ne fa di più.» Il predefinito cambia il gioco di oggi
   (oggi patta). Con «Pari tra i primi» i primi pari vanno nei vincitori con `draw` vero, come burraco, mercante e
   cucù; il passo minimo di `dubbi-regole.md` (mettere i primi pari tra i vincitori) serve a tutti e due i valori.
   Con `partita` al meglio di 3 o 5 lo spareggio vale per la smazzata, non per la partita: da provare insieme.
3. **Scopa `reBello` e `napola`**. Stesse chiavi, etichette e testi dello scopone. La napola della scopa segue lo
   scopone (`napolaOf`); il napoleone resta solo nello scopone finché una fonte sulla scopa non dice quanto vale
   (PG-SC: vince la partita; WP-SC: «Alcuni»).
4. **Scopone `primiera`**. Aiuto: «Conta solo quando un seme ha soltanto figure.» La funzione sta nella scopa: dopo,
   la stessa opzione si può dare anche alla scopa, e la primiera milanese (WP-SC) può diventare un terzo valore.
5. **Tressette `fuori`**. Aiuto: «Quando sei di mano puoi dire che hai i punti per vincere (in quattro, la tua
   coppia). Se è vero, vinci subito; se sbagli, perdi.» Vale in 2 e in 4 giocatori. Il «perdi» viene da PG-TR; BIB
   non dice che cosa succede a chi sbaglia.
   - Le fonti divergono sul momento: BIB «quando è di mano», PG-TR «A player can stop the play at any time»
     (https://www.pagat.com/tressette/tressette.html). Il valore «quando sei di mano» segue BIB, che è italiana e
     più stretta; un terzo valore «In ogni momento» seguirebbe pagat, ma in un gioco a turni vuol dire comunque al
     proprio turno.
   - Per WP-TR è una regola regionale; per BIB e PG-TR è di base.
   - **Domanda per l'utente**: il predefinito «Sì» cambia il gioco di oggi, dove non ci si chiama fuori. Proposta:
     «Sì, quando sei di mano» se l'utente segue il conto delle fonti (2 su 3); «No» se vuole che il tressette di
     oggi non cambi. La smazzata finisce comunque come oggi.
6. **Scala 40 `inManoSotto40`**. **Domanda per l'utente**, non proposta chiusa. Il criterio del più diffuso non
   decide: 2 fonti esplicite per il sì (WP-40 e PIU-40, una commerciale) contro il regolamento FISCA, che chiede 40
   punti e tace sull'eccezione. «No» tiene la FISCA e il motore di oggi; «Sì» segue le due fonti che ne parlano. Va
   accanto all'opzione `chiusuraInMano` (conta doppio), che è un'altra cosa.
7. **Scala 40 `rientro`**. Aiuto: «Chi arriva al limite resta in gioco con i punti del più alto tra chi è ancora
   sotto il limite.» PG-40: «reset equal to the highest score of any player who is below the target». Solo pagat, ma
   con «Many people play». Va provato che la partita finisca sempre: con il rientro si esce solo quando resta un
   giocatore sotto il limite.
8. **Burraco `pozzettoNonPreso`**. Aiuto: «Non conta: se nessuna coppia ha preso il pozzetto, nessuno perde i 100
   punti (regola F.I.Bur.).» Il commento del motore la prevede già. Attenzione: il valore «Non conta» poggia su una
   sola fonte, il codice FIBUR, che nella seconda passata non si è potuto riaprire e che nessun'altra fonte conferma.
   Prima di scrivere il codice va riletto il PDF FIBUR; se non si apre, l'opzione non si fa.
9. **Sette e mezzo `cambio`**. Aiuto: «Se la tua prima carta è un 4 (o un 3), puoi cambiarla con un'altra.» La carta
   cambiata va mostrata solo al banco (WP-7M) o tenuta coperta fino a fine mano: scelta di progetto da dichiarare,
   perché nessuna fonte parla di altri giocatori.
10. **Cucù `ponte`**. Aiuto: «Se chi riceve lo scambio ha un cavallo, lo mostra e lo scambio passa al giocatore
    dopo.» Il mazziere con il cavallo: si pesca dal mazzo (WP-CU, PG-CC). Due cavalli di fila: WP-CU fa saltare
    ancora, STV-CU e PG-CU bloccano. Proposta: seguire WP-CU, l'unica fonte sulle carte italiane che dà la regola
    intera, e scrivere la divergenza nel commento.
11. **Tombola `stessaRiga`**. Aiuto: «No: chi fa un premio su una riga non può fare il premio subito dopo sulla stessa
    riga di quella cartella.» È un uso di famiglia, non regionale: entra perché si discute ogni Natale e costa poco.
12. **Rubamazzo `somma`** (decisione dell'utente). Aiuto: «Sì: prendi dalla tavola anche le carte che sommate fanno il
    valore della tua, come a scopa. Se c'è la carta uguale, prendi quella. Per rubare un mazzetto serve la carta
    uguale.» Le due regole dopo la prima vengono da Rubamazzo Più («sarai obbligato a prendere la carta dello stesso
    valore») e da RDG («per rubare il mazzo è necessario avere lo stesso valore»). Il predefinito «No» è la regola
    più sicura (§2.5) ma non la più citata: dirlo all'utente. Il testo di `games/guide.js` «mai per somma» va cambiato
    in «Qui non si prende per somma» (`dubbi-regole.md`).
13. **Rubamazzo `obbligo`** (decisione dell'utente). Aiuto: «Chi può prendere: se una tua carta trova la sua uguale in
    tavola, devi prendere. Solo la carta giocata: scegli tu la carta; se trova la sua uguale, prende.» Con «Solo la
    carta giocata» puoi lasciare in tavola una carta che non prende anche se un'altra prenderebbe (PG-RB, agimeg).

### 4.2 Riserve (se l'utente ne vuole altre)

In ordine:

1. tre e sette invertiti nella briscola (`treSette`, basso Piemonte, Oltrepò Pavese, Nuorese, Liguria; 1 fonte,
   piccolo). Era nella proposta della prima passata: esce per restare a 2 opzioni nella Briscola dopo `primiPari`.
   Aiuto già scritto: «Sì: il sette vale 10 punti e batte tutto tranne l'asso; il tre diventa una carta senza punti.»;
2. furto per somma nel rubamazzo (sud, medio);
3. asso piglia tutto e scopa d'assi (nessuna zona verificata, 4 fonti, medio);
4. primiera milanese (Milano, 1 fonte);
5. triplèe del sette e mezzo (Novara, 2 fonti discordi);
6. chiedere il carico nel tressette (regionale, nodo di privacy);
7. Mamone (Bari, 1 fonte).

La regola Bini della briscola esce dalle riserve: la frase di Wikipedia non è stata ritrovata (§2.1).

## 5. Fonti che non ho potuto aprire o che non ho usato

- Libri citati da Wikipedia (Farina e Lamberto 2010; Angiolino e Sidoti 2010; Pennycook 1982; Dossena; Chitarrella):
  letti solo attraverso Wikipedia.
- Foglietti dei produttori di carte (Modiano, Dal Negro): nessuno è in rete.
- Un regolamento di una federazione dello scopone: non trovato.
- La pagina di Hoyle (Oxford) sulla napola: vista solo nei risultati di ricerca, non aperta.
- Discussioni nei forum: le ricerche sul web non ne hanno trovate. Le prove delle discussioni al tavolo vengono da
  pagat, Wikipedia e Studentville (§0).
- sisal.it (503), tattoomuse.it (403), officialgamerules.org (403): non raggiunti nella ricerca di `dubbi-regole.md`.
- Board Game Arena, aiuto della Briscola: non riaperto qui (è in `02-benchmark-regole.md`); non conta tra le fonti
  di questo documento.
- Istruzioni della Scala 40 in un PDF di un produttore di serramenti (discoverbrombal.com): aperto, scartato perché
  non è una fonte sul gioco.
- italyheritage.com, Tombola: aperto, niente di utile per le varianti.
- Una pagina Wikiwand trovata con la ricerca conteneva istruzioni rivolte a un'AI: ignorata, non è una fonte.
- La voce Scopone di Wikipedia ha un vandalismo in apertura (una «regola» sui 10 punti persi da chi «ruba la carta»):
  non usata.
- «Premio Esposito» (mercante) e «regola Bini» (briscola): cercati sul web, nessuna seconda fonte.
- Seconda passata (06/12): Wikipedia diretta (`action=raw`) rifiutata dal proxy della sessione (403); lette solo copie
  salvate di aprile 2025. PDF FIBUR: proxy 403 con curl, lo strumento di lettura non legge il sito
  (burraconetwork.com). Nessuna seconda fonte trovata per il «non conta» del pozzetto.

## 6. Seconda passata 06/12

Dopo i rilievi di un verificatore indipendente:

- **Decisione dell'utente (G13)**: Briscola in 3 con i primi pari e Rubamazzo diventano opzioni della partita. Entrano
  nella proposta `primiPari` (Briscola), `somma` e `obbligo` (Rubamazzo), con il predefinito motivato (§2.1, §2.5, §4).
  `treSette` passa tra le riserve per restare a 2 nella Briscola. Totale: 14 opzioni, al più 2 per gioco.
- **Colonna «Zona»** nel §4, con l'elenco delle opzioni senza differenza regionale documentata; §3 corretto.
- **Tressette `fuori`**: vale anche in 2; le fonti divergono sul momento (BIB e PG-TR); il predefinito è una domanda
  per l'utente perché cambia il gioco di oggi.
- **Scala 40**: `rientro` con «i punti del più alto tra chi è sotto il limite» (PG-40); `inManoSotto40` diventa una
  domanda per l'utente; la frase di PIU-40 è intera (riletta).
- **Zone tolte o non verificate**: «Lombardia» per l'asso piglia tutto tolta (nessuna «Variante Lombarda» nella copia di
  WP-SA, e riguarderebbe il napoleone); regola Bini (modenese) e scopa a 6 punti (Ternano) non verificate; la regola
  Bini esce dalle riserve.
- **Citazioni corrette**: WP-40 sul jolly («usandolo per formare e calare un gioco»); briscola a quattro carte in
  Friuli con «[non chiaro]» e «[senza fonte]».
- **Burraco `pozzettoNonPreso`**: il «non conta» (FIBUR) non si è potuto riaprire e non ha una seconda fonte; aggiunta
  BOL per il «meno 100».
