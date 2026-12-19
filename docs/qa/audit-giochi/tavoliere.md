# Audit dei giochi da tavoliere e di dadi: Dama, Scacchi, Backgammon, Domino, Diecimila

Data: 18/12/2026. Chi l'ha fatto: dipartimento Prodotto, ingegneria e IT (PRD), con il cappello del responsabile delle
prove e della qualità per lo strumento e le partite simulate, e quello dell'architetto per le correzioni.

## Perché

Sergio giocava a Burraco sulla TV e la mano è finita con «Stallo: tutti hanno solo cambiato la carta degli scarti» dopo
che i due giocatori avevano preso gli scarti. Le regole vere dicono che si continua: il motore aveva inventato una fine.
Il Burraco lo sistema un altro agente. Qui si controllano altri cinque giochi con la stessa domanda: il motore fa solo
quello che dicono le regole, e i due che giocano si comportano come due esperti?

## Come si rifà

```sh
node tools/qa/audit-giochi/tavoliere.mjs --perft            # tutto (circa un quarto d'ora)
node tools/qa/audit-giochi/tavoliere.mjs --giochi dama      # un gioco
node tools/qa/audit-giochi/tavoliere.mjs --giochi scacchi --solo "bravo contro computer bravo" --seme b
node tools/qa/audit-giochi/tavoliere.mjs --json esito.json  # anche il dettaglio in un file
```

Ogni partita nasce da un seme scritto nel risultato (per esempio «a-computer bravo contro computer bravo-3»): con lo
stesso seme e la stessa versione dello strumento la partita si rifà uguale. Lo strumento esce con 1 se trova un'anomalia
delle regole; le anomalie del computer sono notizie per questo rapporto e non fanno fallire niente.

## Che cosa fa lo strumento

`tools/qa/audit-giochi/tavoliere.mjs` gioca partite intere direttamente sul motore (`packages/engine/src/match.js`),
senza browser e senza tavolo. A ogni mossa ricontrolla la partita con un conto scritto da zero dalle fonti, e non con le
funzioni del motore: le mosse valide, i pezzi, i punti, le fini della partita. Nessuna dipendenza nuova.

Chi siede ai posti:

- **computer** (`bot:facile`, `bot:normale`, `bot:bravo`): il `bot.js` del gioco con la vista del suo posto, come al
  tavolo vero;
- **campione**: una condotta scritta nello strumento che gioca come un esperto (ricerca di qualche mossa avanti con una
  valutazione da giocatore forte; nel Backgammon conta i passi e le probabilità, nel Diecimila sa quando fermarsi);
- **cercatore**: sceglie apposta le mosse rare per arrivare ai casi limite (prese lunghe e dame prese nella Dama;
  arrocchi, prese al varco, promozioni minori, abbandoni e offerte di patta negli Scacchi; doppi non giocabili e pedine
  colpite nel Backgammon; mucchio vuoto e pesca con una tessera buona nel Domino; mani piene di fila e soglie alte nel
  Diecimila);
- **ripetitore** (solo Scacchi): torna sulle posizioni già viste per provare la ripetizione su richiesta e quella
  automatica.

Controlli che valgono per tutti: la partita finisce entro un tetto di mosse; nessuno resta fermo senza mosse; nessuno
muove fuori turno; ogni mossa di `legal` viene accettata; `replay` dal seme e dalle mosse rifà lo stesso stato.

## Riepilogo

| Gioco | Partite simulate | Errori di regola trovati | Corretti | Anomalie del computer |
|---|---|---|---|---|
| Dama | 580 | 0 | 0 | pareggiava da avanti: corretto |
| Scacchi | 426 più il conteggio delle mosse su 7 posizioni | 1 (abbandono contro il solo re) | 1 | con la donna in più non dava matto: corretto; altre sviste restano |
| Backgammon | 510 incontri | 0 | 0 | nessuna |
| Domino | 1080 | 1 (tessere a testa con la pesca in tre e in quattro) | 1 | nessuna |
| Diecimila | 480 | 0 | 0 | nessuna |

Le correzioni sono in due commit del ramo `worktree-agent-a1e114371ce4dba41` (con un cherry-pick i numeri cambiano):
`c6d482e` (le regole: Domino con la pesca, abbandono negli Scacchi, intestazioni con le fonti rilette) e `be8ed41` (il
computer di Dama e Scacchi). I numeri esatti dell'ultimo giro, dopo le correzioni, sono in fondo («Ultimo giro»).

## Dama

**Regole controllate sulla fonte.** Federazione Italiana Dama, «Regolamento Tecnico, Gennaio 2025, V.1.0», capitolo 1,
PDF scaricato da https://www.federdama.org/cms/index.php/federazione-1/statuti-e-regolamenti/regolamento-tecnico e
riletto il 18/12/2026: 1.1.5.3 (a-d), 1.1.5.12, 1.1.6.1-1.1.6.10 (la presa obbligatoria e l'ordine delle precedenze),
1.1.9.2-1.1.9.3, 1.1.10.1-1.1.10.5 (patta per ripetizione e per le 40 mosse). Il capitolo 2 (2.1.19, proposta di patta)
è quello citato in `docs/gaming-hub/ricerca/regole-da-fonti-accertate.md` §2 (letto il 14/12/2026), non riaperto oggi.
Il motore combacia con tutti gli articoli.

**Che cosa controlla lo strumento.** Un generatore delle mosse scritto da zero (presa obbligatoria, la pedina che non
prende la dama, l'ordine FID: più pezzi, con la dama, più dame, la dama incontrata prima) confrontato a ogni turno con
`legal`; la damiera dopo ogni mossa; il conto dei pezzi; i pezzi solo sulle caselle scure; la promozione; le regole
della proposta di patta (al massimo sei pezzi a testa, niente seconda proposta dopo un rifiuto); la fine attesa (pezzi
finiti, nessuna mossa, terza ripetizione, 40 mosse di dama a testa).

**Partite simulate.** 580: computer normale contro normale (60), bravo contro facile (30), campione contro campione
(60), campione contro bravo (30), cercatore contro cercatore (400).

**Errori di regola.** Nessuno.

**Computer: pareggiava le partite vinte (corretto).** Il computer non sapeva niente delle patte per ripetizione e per le
40 mosse: con una dama o tre pedine in più girava in tondo con le dame finché il tavolo chiudeva la partita in patta.
Tra due «normale» succedeva in 16 partite su 60 (30 finivano per ripetizione e 13 per le 40 mosse); il «bravo» contro il
campione lo faceva in 4 partite su 30. Esempi del primo giro (prima della correzione): semi «a-computer normale contro
computer normale-3» (mossa 144, patta per le 40 mosse con 5 punti di materiale in più, contando la dama 3 e la pedina
1), «-18» (mossa 174, ripetizione con 6 punti in più), «a-campione contro computer bravo-8» (mossa 138, ripetizione con
6 punti in più).

Correzione in `games/dama/bot.js` (commit `be8ed41`): nella ricerca la posizione che tornerebbe per la terza volta e le
40 mosse di dama senza prese valgono come una patta (zero), una posizione già vista vale un po' meno per chi è avanti, e
nel finale chi ha più pezzi avvicina le sue dame ai pezzi dell'altro. Per sapere quali posizioni sono già comparse, la
vista di `games/dama/rules.js` ha un campo nuovo, `viste`: solo le posizioni che possono ancora tornare (stesse pedine
sulle stesse caselle e stesso numero di pezzi), che sono pubbliche come tutta la damiera. La vista cresce solo mentre si
muovono le dame senza prese, di una riga di 65 caratteri per ogni posizione che può tornare (al più 80), e l'interfaccia
non la usa. Dopo la correzione: 2 partite su 60 tra due «normale», 0 su 30 per il «bravo» contro il campione; il «bravo»
contro il «facile» vince ancora 30 su 30. Il «bravo» costa in media il 17% di tempo in più per mossa (31 ms invece di
27, la più lenta 456 ms invece di 401). Prova nuova: «dama: il computer avanti non ripete la stessa posizione per la
terza volta», che con il computer di prima falliva.

Restano due patte, tutte e due con 2 dame contro 1 alle 40 mosse (semi «a-computer normale contro computer normale-13» e
«-31»): al computer manca la tecnica per chiudere la dama sola. Suppongo che 2 dame contro 1 nella dama all'italiana si
vincano quasi sempre, come nella dama inglese, ma non l'ho verificato sulla fonte.

**Dubbi per Sergio.**

1. Il caso che il regolamento non risolve (1.1.6.9): due prese con lo stesso numero di dame e la prima dama nello stesso
   punto, per esempio dama, pedina, dama contro dama, dama, pedina. Il motore guarda solo la prima dama e lascia
   scegliere; il testo FID si può leggere anche pezzo per pezzo. In 580 partite, anche con il cercatore che va a cercare
   le prese lunghe, il caso non è mai comparso. Si può lasciare così.
2. La proposta di patta (2.1.19) si controlla sul numero dei pezzi prima della mossa di chi propone; la FID dice «dopo
   aver effettuato la propria mossa». Cambia solo quando la mossa che accompagna la proposta prende dei pezzi: oggi il
   motore è un poco più severo. Non corretto, perché è un caso di bordo e serve una scelta su come mostrarlo.

## Scacchi

**Regole controllate sulla fonte.** FIDE Laws of Chess in vigore dal 1° gennaio 2023,
https://handbook.fide.com/chapter/E012023, aperta e riletta il 18/12/2026: 3.7.3 (presa al varco e promozione), 3.8.2
(arrocco), 3.9 (scacco), 5.1.1 e 5.1.2 (matto e abbandono), 5.2.1-5.2.3 (stallo, posizione morta, accordo), 9.1.2, 9.2,
9.2.3, 9.3 (ripetizione e 50 mosse su richiesta), 9.6 (quinta ripetizione e 75 mosse in automatico, il matto viene
prima), 11.5 (offerte di patta). Prima di oggi le regole del motore erano scritte a memoria perché il sito non si
apriva; ora sono riconfrontate e l'intestazione di `games/scacchi/rules.js` lo dice.

**Conteggio delle mosse (perft).** Sette posizioni note di chessprogramming.org, contate sia con il generatore del
motore sia passando da `legal` e `apply`: posizione iniziale fino a 4 mezze mosse (197281), «Kiwipete» fino a 3 (97862),
posizione 3 fino a 5 (674624), posizione 4 e la sua copia a specchio fino a 4 (422333), posizione 5 fino a 3 (62379),
posizione 6 fino a 3 (89890). Tutti i numeri combaciano.

**Che cosa controlla lo strumento.** Che nessuna mossa lasci il re sotto scacco (con un controllo degli attacchi scritto
da zero, su tutte le mosse quando c'è scacco e su circa una posizione su dodici le altre volte); che la patta su
richiesta ci sia quando e solo quando c'è la terza ripetizione o ci sono le 50 mosse, con una chiave della posizione e
un contatore scritti da zero; la fine attesa (matto, stallo, materiale insufficiente nei casi semplici, quinta
ripetizione, 75 mosse); l'abbandono; le offerte di patta.

**Partite simulate.** 426: computer normale contro normale (30), bravo contro bravo (12), campione contro bravo e bravo
contro campione (12 e 12), cercatore contro cercatore (300), ripetitore contro ripetitore (40), cercatore contro
campione (20). Più altre 48 tra due «bravo» con quattro semi diversi per misurare le patte da avanti.

**Errore trovato e corretto (commit `c6d482e`): l'abbandono contro il solo re.** La FIDE 5.1.2 dice che chi abbandona
perde «unless the position is such that the opponent cannot checkmate the player's king by any possible series of legal
moves. In this case the result of the game is a draw». Il motore dava sempre la vittoria all'altro, anche quando l'altro
aveva solo il re. Trovato in 58 partite su 300 del cercatore, per esempio semi «a-cercatore contro cercatore-2» (mossa
167) e «-3» (mossa 148). Si ripete senza lo strumento: dalla posizione `4k3/8/8/8/8/8/4P3/Q3K3 w` il Bianco abbandona e
il motore dava la vittoria al Nero, che ha solo il re. Ora è patta, con `esito.soloRe`; la TV e i telefoni scrivono
«Patta» e sotto «Chi ha abbandonato pareggia: l’altro ha solo il re e non può dare matto» (testo nuovo in
`games/scacchi/ui.js`, riletto con la skill di scrittura, `npm run testi:estrai` rilanciato). Prova nuova: «scacchi:
abbandono contro il solo re: patta (FIDE 5.1.2 …)», che con il motore di prima falliva. La patta vale solo nel caso
certo (l'altro ha solo il re): con un pezzo in più il matto «aiutato» dai pezzi di chi abbandona è possibile, e
l'abbandono resta una sconfitta.

**Computer: con la donna in più non dava matto (corretto, commit `be8ed41`).** Tra due «bravo», con i semi b, c, d ed e,
9 partite su 48 finivano in patta con almeno una torre in più: sei volte re e donna contro re solo alle 50 mosse (semi
«b-computer bravo contro computer bravo-3», «c-…-5», «d-…-5», «d-…-8», «e-…-4», «e-…-7»), una volta re e torre contro re
(«c-…-2»), una volta donna contro cavallo («c-…-9»), una volta una serie di scacchi con torre e pedone contro torre
(«e-…-11»). Un campione dà il matto con re e donna contro re in meno di 10 mosse. Su 100 posizioni a caso di re e donna
contro re il «bravo» dava matto entro le 50 mosse solo 14 volte, e con re e torre contro re 40 volte. La valutazione di
`games/scacchi/bot.js` ora, quando l'altro non ha pedoni e ha al massimo una torre e chi è avanti ha almeno una torre in
più, spinge il re dell'altro verso il bordo, gli toglie le case libere e gli avvicina il proprio re. Dopo la correzione:
100 matti su 100 con la donna, 92 su 100 con la torre; tra due «bravo», sugli stessi quattro semi, da 9 patte da avanti
a 1 (la serie di scacchi del seme «e-…-11», che può essere una patta vera). Prova nuova: «scacchi: il computer «bravo»
dà matto con donna e re contro il re solo prima delle 50 mosse», che con il computer di prima falliva.

**Computer: sviste che restano (non corrette).** Lo strumento segna una svista quando la mossa del computer vale almeno
3 pedoni meno della migliore trovata dal campione e lascia il computer sotto. Il «normale» (2 mezze mosse, senza finire
gli scambi) ne fa molte: 51 in 30 partite tra due «normale» nell'ultimo giro (43 nel giro prima). Lo stesso errore torna
in 8 partite su 30 alla mossa 27, «Axc6» invece di «Cd4» (per esempio seme «a-computer normale contro computer
normale-9»), perché il «normale» apre quasi sempre allo stesso modo. È il livello di mezzo e un poco di debolezza è
voluta, ma un pezzo lasciato in presa ogni partita è tanto: si può dargli la fine degli scambi come al «bravo», con le
stesse 2 mezze mosse (costo da misurare, non fatto). Il «bravo» ne fa poche (6 in 12 partite), quasi sempre in posizioni
già perse e per l'effetto orizzonte delle sue 3 mezze mosse; un esempio da guardare è il seme «a-computer bravo contro
computer bravo-11» alla mossa 92, «Re5» quando secondo il campione «Rd5» teneva la patta. Il «bravo» ha battuto il
campione dello strumento 23 volte su 24 nel primo giro e 24 su 24 nell'ultimo: il campione è uno sparring, non un
maestro.

**Dubbi per Sergio.**

1. Patta d'accordo prima che tutti e due abbiano mosso. La FIDE 5.2.3 vuole l'accordo solo «provided both players have
   made at least one move»; il motore lascia offrire al Bianco prima della sua prima mossa e accettare al Nero prima di
   muovere (4 volte nel primo giro del cercatore, una nell'ultimo). È una regola dei tornei contro le patte combinate.
   Non l'ho corretta perché una prova esistente (`scacchi: patta d’accordo…`) la chiede apposta e il cambio porta un
   messaggio nuovo. Proposta: offrire la patta solo dalla seconda mossa del Bianco in poi.
2. Una sola offerta ogni 10 mosse per giocatore è una scelta nostra; la FIDE (11.5) vieta solo di disturbare l'altro.
3. Posizione morta (5.2.2): il motore riconosce solo i casi semplici (re contro re, re e un pezzo minore contro re,
   alfieri tutti dello stesso colore). Le altre finiscono con le ripetizioni o le 75 mosse. È dichiarato nel motore.
4. La guida (`games/guide.js`, file condiviso che qui non ho toccato) dice «Vince anche chi resta quando l’altro
   abbandona.»: andrebbe aggiunto «se ha ancora un pezzo oltre al re; se ha solo il re è patta».

## Backgammon

**Regole controllate sulla fonte.** https://www.bkgm.com/rules.html, aperta e letta per intero il 18/12/2026 (l'11/12
non si apriva). Confermati tutti i punti che il motore segnava come scritti a memoria, compreso l'ultimo: «When only one
number can be played, the player must play that number. Or if either number can be played but not both, the player must
play the larger one»; con un doppio si giocano «as many numbers as he can»; prima si rientra dalla barra e, se rientra
solo una parte delle pedine, il resto del turno si perde; si toglie dalla punta più alta solo se sulle più alte non c'è
niente; gammon e backgammon. Il dado del raddoppio, Crawford e il dado morto seguono le fonti lette il 14/12/2026 (WBGF,
USBGF, `docs/gaming-hub/ricerca/regole-da-fonti-accertate.md` §4), non riaperte oggi. Ho aggiunto la rilettura
all'intestazione di `games/backgammon/rules.js`, senza toccare il codice.

**Che cosa controlla lo strumento.** 15 pedine a testa sempre; le mosse valide confrontate a ogni turno con un
generatore scritto da zero che gioca le sequenze intere (tutti i dadi possibili, il dado più alto quando se ne gioca uno
solo, il rientro, l'uscita); il raddoppio (chi ha il dado, la partita di Crawford, il dado morto); i dadi letti dalla
riserva dello stato nell'ordine giusto; il tipo di vittoria; il punteggio dell'incontro.

**Partite simulate.** 510 incontri: computer normale contro normale ai 5 punti (40), bravo contro facile ai 3 (40),
bravo contro bravo in una partita (60), campione contro bravo ai 5 (40), campione contro campione ai 5 senza raddoppio
(30), cercatore contro cercatore ai 5 (200), cercatore contro normale ai 3 (100).

**Errori di regola.** Nessuno.

**Computer.** Nessuna anomalia: nelle corse il computer toglie sempre tutte le pedine che può.

**Note (nessun cambio).**

1. I dadi di un incontro sono 6000, tirati all'inizio; se finiscono si ricomincia dal primo (è dichiarato nel motore).
   Un incontro vero ne usa meno di 1000 (il più lungo tra computer e campione: 952). Solo il cercatore, che apposta
   colpisce tutto e non raddoppia, è arrivato a 18454: in quei casi i dadi si ripetono, e chi avesse annotato i primi
   6000 saprebbe i successivi. Proposta a basso costo per chi tocca il motore: tirarne altri quando finiscono.
2. Nell'incontro a 1 punto il punteggio mostra 2 o 3 dopo un gammon o un backgammon. Non cambia chi vince.

## Domino

**Regole controllate sulla fonte.** pagat, «Draw Dominoes» (https://www.pagat.com/domino/line/draw.html) e «Block
Dominoes» (https://www.pagat.com/domino/line/block.html), lette il 18/12/2026.

**Errore trovato e corretto (commit `c6d482e`): le tessere a testa nel gioco con la pesca.** pagat, Draw: «2 players get
7 tiles each, 3 players get 7 tiles each, 4 players get 6 tiles each». Il motore dava 5 tessere in tre e in quattro
anche con la pesca, che è il gioco predefinito: sono i numeri del gioco a blocco («3 players get 5 tiles each, 4 players
get 5 tiles each»), senza una fonte per la pesca. La variante sudamericana che pagat riporta («8 meno il numero dei
giocatori») darebbe 5 in tre ma 4 in quattro, quindi nemmeno quella. Trovato in tutte le partite in tre e in quattro con
la pesca (per esempio seme «a-computer normale in 3, con la pesca-0», alla distribuzione). Si ripete senza lo strumento:
`createMatch(domino, { seats: 3, options: { gioco: 'pesca' } })` dava 5 tessere a testa. Ora `aTesta(n, gioco)` in
`games/domino/rules.js` dà 7, 7, 6 con la pesca e 7, 5, 5 a blocco; nel mucchio restano 14, 7 o 4 tessere con la pesca.
Prove nuove in `test/games/domino.test.mjs` («distribuzione (pagat)…» per tutti e sei i casi e «domino con la pesca
(pagat, Draw Dominoes)…»), che con il motore di prima fallivano.

**Da fare per chi tiene la guida (file condivisi, non toccati qui).** `games/guide.js`, Domino, righe 1270 e 1280, dice
«In due si prendono 7 tessere, in tre o in quattro 5.»: con la pesca ora è sbagliato. Proposta: «Con la pesca si
prendono 7 tessere in due o in tre, 6 in quattro. A blocco 7 in due, 5 in tre o in quattro.» (da ripassare con la skill
di scrittura). Il giro di prova (`games/prove.js`, «Hai 7 tessere…») è in due e resta giusto.

**Che cosa controlla lo strumento.** La distribuzione; le 28 tessere tutte diverse e mai perse né doppie; la fila
coerente (ogni tessera attaccata con il numero uguale); le mosse valide; la pesca fino alle ultime due tessere; la fine
della mano (domino o gioco bloccato); i punti come pagat (chi chiude segna i punti degli altri; a gioco bloccato chi ha
meno punti segna gli altri meno i suoi; se i più bassi sono pari non segna nessuno); la fine della partita; chi comincia
la mano dopo; il turno dopo ogni tessera e ogni pesca.

**Partite simulate.** 1080: in due, in tre e in quattro, con la pesca e a blocco, computer normale e bravo, campione
contro bravo con il doppio più alto, cercatori.

**Errori di regola, oltre a quello sopra.** Nessuno. **Computer.** Nessuna anomalia.

**Dubbio per Sergio.** Se uno chiude la mano e un altro ha in mano solo il doppio bianco (0 e 0), tutti e due hanno 0
punti in mano; il motore legge pagat alla lettera e non segna nessuno. Succede di rado. Si può lasciare così.

## Diecimila

**Regole controllate.** Le fonti lette il 14/12/2026 e citate nell'intestazione di `games/diecimila/rules.js` e in
`docs/gaming-hub/ricerca/regole-da-fonti-accertate.md` §3 (Wikipedia «Farkle», la voce tedesca «Zehntausend», Busche e
Neller 2017, il foglio del gioco in scatola). Oggi non le ho riaperte: il confronto è tra il motore e quelle regole.

**Che cosa controlla lo strumento.** Un conto dei punti scritto da zero, per le combinazioni di base e per quelle
«ricche» (scala, tre coppie, quattro, cinque e sei uguali), su ogni insieme di dadi che il motore propone; il lancio
senza punti; i punti del turno; i dadi rimasti e la mano piena; le soglie per fermarsi (entrata e minimo del turno);
l'ultimo giro e chi vince; i dadi letti dalla riserva.

**Partite simulate.** 480: in due, tre, quattro, sei e otto; con l'entrata a 1000 e il minimo a 350; con le combinazioni
ricche; con il finale secco; computer, campione e cercatori prudenti e temerari.

**Errori di regola.** Nessuno. **Computer.** Nessuna anomalia (non continua a lanciare quando fermarsi gli darebbe la
partita, e nell'ultimo giro non si ferma sotto chi è in testa).

**Note (nessun cambio).** Come nel Backgammon i dadi sono 6000 e poi si ricomincia dal primo. Una partita vera ne usa al
massimo qualche migliaio (2365 in otto con l'entrata a 1000 e il minimo a 350); solo otto cercatori prudenti con quelle
soglie ne hanno usati fino a 15231, in 17 partite su 20. Il pari dopo l'ultimo giro (vincono insieme) è una scelta
nostra, dichiarata nel motore.

## Che cosa non è verificato

- Le regole del Diecimila e il capitolo 2 della FID non sono stati riaperti oggi (vedi sopra).
- Le correzioni del computer sono misurate con lo strumento, non con partite di persone: nessuna prova su telefoni, TV o
  iPhone (L2 e L4). DA VERIFICARE SU IPHONE come ogni cambio.
- Il campione dello strumento non è un giocatore da torneo: trova gli errori grossi, non quelli fini.
- Il testo nuovo degli Scacchi non è stato visto su una TV vera.

## Ultimo giro

Il 19/12/2026, dopo tutte le correzioni, `node tools/qa/audit-giochi/tavoliere.mjs --perft` (14 minuti e mezzo su una
macchina con altri lavori in corso) è uscito con 0: **anomalie delle regole 0**, conteggio delle mosse degli Scacchi
uguale su tutte le sette posizioni. Anomalie del computer 59: 2 patte da avanti nella Dama (le due con 2 dame contro 1),
57 sviste negli Scacchi (51 del «normale», 6 del «bravo»).

| Gioco | Configurazione | Partite | Come sono finite |
|---|---|---|---|
| Dama | normale contro normale | 60 | 36 senza pezzi, 11 senza mosse, 7 ripetizione, 6 per le 40 mosse |
| Dama | bravo contro facile | 30 | il bravo le vince tutte |
| Dama | campione contro campione | 60 | 30 d'accordo, 17 senza pezzi, 7 per le 40 mosse, 5 ripetizione, 1 senza mosse |
| Dama | campione contro bravo | 30 | 13 senza pezzi, 8 per le 40 mosse, 7 ripetizione, 2 senza mosse; il bravo ne vince 11, il campione 4 |
| Dama | cercatore contro cercatore | 400 | 200 senza pezzi, 134 d'accordo, 46 senza mosse, 14 abbandoni, 6 ripetizione |
| Scacchi | normale contro normale | 30 | 21 matti, 9 ripetizione |
| Scacchi | bravo contro bravo | 12 | 11 matti, 1 materiale insufficiente |
| Scacchi | campione e bravo, a colori scambiati | 24 | 24 matti, tutti del bravo |
| Scacchi | cercatore contro cercatore | 300 | 153 d'accordo, 74 abbandoni (60 contro il solo re, ora patta), 47 materiale insufficiente, 16 matti, 7 stalli, 3 per le 50 mosse |
| Scacchi | ripetitore contro ripetitore | 40 | 39 ripetizione, 1 matto |
| Scacchi | cercatore contro campione | 20 | 20 matti del campione |
| Backgammon | 7 configurazioni | 510 incontri | i dadi usati al massimo in un incontro: 952 tra due campioni, 18454 tra due cercatori |
| Domino | 15 configurazioni, da 2 a 4, pesca e blocco | 1080 | nessuna anomalia, anche in tre e in quattro con la pesca |
| Diecimila | 9 configurazioni, da 2 a 8 | 480 | nessuna anomalia; dadi riciclati solo con otto cercatori prudenti, entrata 1000 e minimo 350 |

`npm test` dopo le correzioni: 1828 prove, 1827 passate, 0 fallite, 1 da fare («# fail 0»).
