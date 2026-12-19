# Audit dei giochi a turno con carte italiane: Briscola, Briscola chiamata, Tressette, Traversone, Sette e mezzo, Mercante in fiera

Data: 18/12/2026. Lo ha fatto il dipartimento Prodotto, ingegneria e IT (PRD), con il cappello del responsabile delle
prove e della qualità, su richiesta del coordinatore. Ramo di lavoro `worktree-agent-a556b731b6e0ece90`, partito da
`fa964a2`. Le correzioni sono nel commit `93d57fa`; questo rapporto è nel commit dopo.

Perché si è fatto: Sergio ha visto una partita di Burraco finire con uno «stallo» che nessuna regola prevede. Il
coordinatore ha chiesto di controllare se negli altri giochi succede qualcosa di simile, facendo giocare molte partite a
giocatori esperti. Questo rapporto copre sei giochi. Il Burraco lo segue un altro agente.

## In breve

- **Nel motore dei sei giochi non ho trovato errori.** Ho fatto giocare 6.600 partite intere, con 2.026.122 mosse, a
  tutti i numeri di giocatori e con tutti i valori di tutte le opzioni. Nessuna partita è finita per una causa che le
  fonti non prevedono. Nessuna si è fermata senza mosse e nessuna è andata avanti all'infinito. Nessuna carta è andata
  persa o è comparsa due volte. I punti, ricalcolati da capo con le regole delle fonti, sono sempre uguali a quelli
  del motore. La TV non ha mai visto una carta che stava nella mano di qualcuno.
- **Le mosse non valide sono sempre rifiutate.** Ne ho provate apposta 648.399 (fuori turno, senza rispondere al seme,
  con carte che non si hanno, dopo la fine della partita), anche chiamando il motore direttamente: il motore le ha
  rifiutate tutte, e nessuna ha cambiato lo stato.
- **Il computer aveva due difetti che un esperto non avrebbe mai, e sono corretti**, con una prova ciascuno che
  fallisce prima della correzione e passa dopo:
  1. nella Briscola e nella Briscola chiamata regalava un carico (asso o tre) agli avversari quando poteva prendere
     con una briscola piccola;
  2. nella Briscola chiamata, all'asta, chiamava una carta che aveva in mano e giocava da solo contro quattro con una
     mano media: 147 smazzate da solo su 1.500, e 111 perse.
- **Restano due cose del computer da guardare**, che non ho cambiato perché non sono errori netti: alcuni finali della
  Briscola, soprattutto in tre, e l'asta della Briscola chiamata, che sembra troppo prudente.
- **Restano alcuni dubbi sulle fonti per Sergio** (sezione «Dubbi per Sergio»). Nessuno chiede di cambiare il codice
  adesso.

## Come si rifà

```sh
node tools/qa/audit-giochi/prese-a-turno.mjs --partite 300               # tutto, circa 3 minuti
node tools/qa/audit-giochi/prese-a-turno.mjs --giochi briscola --politiche sfida --partite 50
node tools/qa/audit-giochi/prese-a-turno.mjs --rifai briscola:sfida:18    # una partita sola, con gli esempi
node tools/qa/audit-giochi/prese-a-turno.mjs --partite 300 --json risultati.json
```

Ogni partita nasce da un testo fatto di seme base (`audit` se non si dice altro), gioco, politica e numero della
partita: con lo stesso testo la partita si rifà uguale. Lo strumento esce con 1 se trova un difetto. Gioca sul motore,
senza tavolo e senza browser: non ricostruisce `dist/` e non riscrive le schermate.

## Chi gioca nelle partite simulate

- **computer**: il computer del gioco (`games/<id>/bot.js`) contro se stesso, ai tre livelli (facile, normale e bravo,
  a giro sui posti).
- **campione**: un giocatore esperto scritto nello strumento, indipendente dal computer del gioco. Nella Briscola conta
  le carte uscite, tiene i carichi, taglia i carichi degli altri e a mazzo finito in due gioca a carte scoperte con il
  calcolo completo. Nella Briscola chiamata valuta il seme più forte per l'asta, chiama una carta che non ha e, da
  chiamante con molte briscole, esce di briscola. Nel Tressette conta le carte fuori, incassa le carte più alte rimaste,
  risponde al seme e usa i segnali. Nel Traversone scarica l'asso di bastoni e sta sotto. Nel Sette e mezzo, da
  giocatore, sta quando il rischio di sballare è troppo alto, e da banco confronta quanto rende stare o chiedere carta.
  Nel Mercante offre secondo il valore dei premi e compra e vende le carte tra giocatori.
- **cacciatore**: un campione che cerca apposta i casi limite. Nella Briscola chiamata chiama la carta che ha, sale
  fino a 120 punti, passa insieme agli altri; nel Tressette si chiama fuori a torto e non dichiara le accuse; nel
  Traversone prende tutto per fare la sola; nel Sette e mezzo sta a mezzo punto, chiede carta a 7, cambia il 4 e
  chiude la partita dal riepilogo; nel Mercante offre tutti i gettoni e compra a qualsiasi prezzo. Ogni tanto prova
  anche mosse non valide.
- **sfida**: i posti pari giocano da campione, quelli dispari con il computer (in quattro, coppia contro coppia).

Il «campione» non è un campione vero: è la migliore approssimazione che sono riuscito a scrivere. Contro il computer
del gioco, in 300 partite di sfida, vince così (vittorie divise per i posti che ciascuno occupa):

| Gioco | Campione | Computer |
|---|---|---|
| Briscola | 43% a posto | 41% a posto (4 pari) |
| Briscola chiamata | 21% a posto | 12% a posto (37 pari) |
| Tressette | 56% a posto | 44% a posto |
| Traversone | 20% a posto | 15% a posto |
| Sette e mezzo | 16% a posto | 13% a posto |

Il Mercante in fiera non ha un computer (`bot: null` in `games/index.js`): lì giocano solo il campione e il cacciatore.

## Che cosa controlla lo strumento a ogni mossa

Per ogni gioco lo strumento ha le sue tabelle delle regole, scritte da capo dalle fonti e non prese dal motore: valori
e ordine di presa delle carte, chi vince la presa, quali carte si possono giocare, le accuse, i punti della smazzata e
della partita, la tabella dei punti della Briscola chiamata. A ogni mossa controlla:

- **le carte**: le carte in gioco sono sempre quelle del mazzo, senza perderne e senza doppioni; le mani hanno il
  numero di carte giusto; chi prende pesca per primo e l'ultima carta pescata è la briscola scoperta;
- **i gettoni** (Sette e mezzo, Mercante): il totale non cambia mai e nessuno va sotto zero;
- **il turno**: dopo la presa esce chi ha preso; il turno passa al posto giusto; il mazziere gira;
- **le mosse valide**: l'elenco del motore è quello delle regole (per esempio l'obbligo di rispondere al seme nel
  Tressette e nel Traversone, e nessun obbligo nella Briscola);
- **i punti**: i punti della smazzata e i totali ricalcolati da capo sono quelli del motore (120 nella Briscola, 11 nel
  Tressette più le accuse, 21 o 11 nel Traversone);
- **la fine**: la mano e la partita finiscono solo per le cause delle fonti, e il vincitore è quello delle regole;
- **la purezza**: il motore non cambia lo stato che riceve, e una mossa rifiutata non cambia niente;
- **il segreto**: la vista della TV non contiene carte che stanno nella mano di qualcuno.

Ogni violazione è un «difetto», con il seme e la mossa per rifarlo. In queste 6.600 partite i difetti sono zero.

## I numeri

| Gioco | Posti | Valori delle opzioni provati | Partite | Mosse | Mosse non valide rifiutate | Difetti |
|---|---|---|---|---|---|---|
| Briscola | 2, 3, 4 | partita 1, 3, 5; in tre primi pari «spareggio» e «pari»; due tolto di ogni seme; carte del compagno sì e no | 1.200 | 125.647 | 24.082 | 0 |
| Briscola chiamata | 5 | giri 1, 2, 3 | 1.200 | 607.401 | 194.153 | 0 |
| Tressette | 2, 4 | punti 21, 31, 41; accuse obbligatorie, facoltative, no; tre modi di segnali; fuori no e di mano; mano povera; cappotto | 1.200 | 206.286 | 38.127 | 0 |
| Traversone | 3, 4, 5, 6, 7, 8 | limite 21, 31, 41, 100; fine «elimina» e «primo»; asso di bastoni 11 e 1 | 1.200 | 680.244 | 227.201 | 0 |
| Sette e mezzo | 2, 3, 4, 5, 6, 7, 8, 10, 12 | monete 10, 20, 50; mani 10, 20, senza limite; pari; due reali; matta da sola; cambio no, del 4, del 3 e del 4 | 1.200 | 283.542 | 114.513 | 0 |
| Mercante in fiera | 3, 4, 5, 6, 8, 10, 15, 20 | monete 30, 50, 100; quota 5 e 10; premi 3, 4, 5; carte con asta e senza | 600 | 123.002 | 50.323 | 0 |

Le partite sono 300 per ogni politica: quattro politiche per gioco, due per il Mercante.

I casi rari che le partite hanno toccato, quindi controllati almeno qualche volta (numeri della corsa finale):

- Briscola: 60 a 60 (40 volte), primi pari in tre con lo spareggio (10) e con la patta (10), ultima pescata con la
  briscola scoperta (più di 3.000).
- Briscola chiamata: passano tutti e lo stesso mazziere ridà le carte (2), chiamante da solo (770, quasi tutti del
  cacciatore), oltre i 61 punti promessi (più di 1.100), cappotto (154).
- Tressette: chiamata fuori giusta (371) e sbagliata (114), mani povere ridate (18), pari sopra il punteggio con
  un'altra smazzata (21), cappotto con le accuse perse (6).
- Traversone: giocatori eliminati (più di 2.200), sola (109) con le scelte «togli» (6) e «dai» (22), cappotto con
  l'asso di bastoni a 1 (259).
- Sette e mezzo: banco che sballa (più di 4.600), sette e mezzo reale (più di 4.300), banco che passa per il reale
  (più di 3.100), sballano tutti e il banco non gioca (817), prima carta cambiata (più di 10.000), banco che non ha
  abbastanza gettoni per pagare tutti (303), partita chiusa dal riepilogo (460).
- Mercante in fiera: lotti ritirati (117), carte estratte che non erano di nessuno (122), premio di nessuno che passa
  al successivo (9), premio finale diviso fra tutti (2).

## Gioco per gioco

Per ogni gioco scrivo da dove vengono le regole. «Verificato nel codice» vuol dire che ho letto `rules.js` riga per
riga e l'ho confrontato con le fonti. «Verificato sulla fonte» vuol dire che ho riletto la pagina il 18/12/2026; le
pagine web le ho lette con uno strumento che riassume, quindi le frasi tra virgolette sono quelle che lo strumento ha
riportato, non una copia controllata parola per parola.

### Briscola

**Fonti.** Scheda 1 di `docs/gaming-hub/ricerca/carte-italiane.md`, §2.1 di `varianti-regionali.md`, «Briscola in 3» di
`dubbi-regole.md`; pagat, «Briscola» (https://www.pagat.com/aceten/briscola.html, riletta il 18/12/2026).

**Regole controllate** (verificato nel codice e sulla fonte): 40 carte; asso 11, tre 10, re 4, cavallo 3, fante 2, in
tutto 120; ordine di presa asso, tre, re, cavallo, fante, 7, 6, 5, 4, 2; nessun obbligo di rispondere al seme; tre carte
a testa; la carta girata dà la briscola e la pesca per ultimo chi perde l'ultima presa; chi prende pesca per primo ed
esce; in due e in quattro vince chi fa più di 60, 60 a 60 è pari; in tre si toglie un due (39 carte) e ognuno gioca per
sé; partita al meglio di 1, 3 o 5 smazzate (pagat: «best-of-three or best-of-five»).

**Esito del motore:** nessun errore.

**Computer:** corretto il carico regalato (vedi «Correzioni»). Restano casi di fine mano (sezione «Anomalie del
computer che restano»).

### Briscola chiamata

**Fonti.** Scheda 2 di `carte-italiane.md`; pagat, «Briscola chiamata» (https://www.pagat.com/aceten/briscola_chiamata.html,
riletta il 18/12/2026, tre volte, con domande diverse).

**Regole controllate** (verificato nel codice e sulla fonte): cinque giocatori, otto carte a testa, nessun mazzo; l'asta
parte da chi sta dopo il mazziere e si chiama solo un valore, dall'asso (la chiamata più debole) al due (la più forte);
chi passa è fuori; dopo il due si sale con i punti promessi, da 61 in su; chi vince l'asta dice il seme e il compagno è
chi ha la carta chiamata, senza dirlo; nessun obbligo di rispondere al seme; la tabella dei punti di partita è quella di
pagat: chiamante ±2, compagno ±1, gli altri ∓1, e per scaglioni 71-80, 81-90, 91-100, 101 e oltre ±4, ±6, ±8, ±10 al
chiamante e ±2, ±3, ±4, ±5 agli altri; da solo ±4 contro ∓1, poi ±8, ±12, ±16, ±20 contro ±2, ±3, ±4, ±5; con tutte e
otto le prese i punti raddoppiano; la somma dei punti di partita è sempre zero.

**Esito del motore:** nessun errore.

**Una nota per il codice:** il commento in cima a `games/briscola-chiamata/rules.js` dice «NON CONFERMATO» per i
punti da solo oltre gli 80 promessi. pagat, riletta oggi, dà proprio quei numeri (±12 e ±3, ±16 e ±4, ±20 e ±5): il
motore è giusto e il commento si può aggiornare. Non l'ho cambiato in questo giro perché è solo un commento e la
rilettura è fatta con uno strumento che riassume: chi lo aggiorna dovrebbe ricopiare la frase dalla pagina.

**Computer:** corrette due cose (vedi «Correzioni»). Resta l'asta prudente (sezione «Anomalie del computer che
restano»).

### Tressette

**Fonti.** Scheda 8 e scheda 9 di `carte-italiane.md`, §5 di `regole-da-fonti-accertate.md`; pagat, «Tressette»
(https://www.pagat.com/tressette/tressette.html) e «Tressette in due a metà mazzo» nella pagina dello Spizzichino
(https://www.pagat.com/tressette/spizzichino.html), rilette il 18/12/2026.

**Regole controllate** (verificato nel codice e sulla fonte): obbligo di rispondere al seme; ordine 3, 2, asso, re,
cavallo, fante, 7, 6, 5, 4; asso un punto, tre, due e figure un terzo, l'ultima presa un punto, i terzi che avanzano non
contano, 11 punti a smazzata; accuse (tre e quattro tre, due o assi, napoletana) dichiarate alla prima presa in quattro,
e in due all'inizio e poi solo con la carta appena pescata, che può stare in un'accusa già fatta (pagat: «may include
previously declared cards», e i quattro assi dopo i tre); in due chi prende pesca per primo e le carte pescate si
mostrano; la partita finisce quando una parte raggiunge o supera il punteggio (pagat: «reaches or exceeds»); chiamarsi
fuori, mano povera e cappotto come opzioni, già documentate nel codice con le loro fonti.

**Esito del motore:** nessun errore.

**Computer:** nessuna mossa da principiante ai livelli normale e bravo.

### Traversone

**Fonti.** Scheda 13 di `carte-italiane.md`, §8 di `regole-da-fonti-accertate.md`; Wikipedia, «Traversone (gioco)»
(https://it.wikipedia.org/wiki/Traversone_(gioco)) e «Sola (traversone)» (https://it.wikipedia.org/wiki/Sola_(traversone)),
rilette il 18/12/2026. La pagina di pagat sul Ciapanò, che il codice cita come conferma, non l'ho riletta in questo
giro.

**Regole controllate** (verificato nel codice e sulla fonte): ordine del tressette, obbligo di rispondere al seme; asso
un punto, tre, due e figure un terzo, l'asso di bastoni 11 (21 a smazzata) o, con l'opzione, 1 (11 a smazzata); in tre
si scarta un 4, in sei tutti i 4, in sette tutti i 4 e un 5, e gli scarti sono noti; ognuno conta i suoi punti interi e
chi prende l'ultima mano prende la differenza; la sola (chi prende tutti i punti) con la scelta tra togliere i punti e
darli agli altri se aveva già almeno 21 punti, altrimenti li ricevono gli altri; eliminazione al limite fino a due
rimasti, oppure fine al primo che arriva al limite; vince chi ha meno punti.

**Esito del motore:** nessun errore.

**Computer:** nessuna mossa da principiante ai livelli normale e bravo.

### Sette e mezzo

**Fonti.** Scheda 35 di `carte-italiane.md`, §2.8 di `varianti-regionali.md`; pagat, «Sette e mezzo»
(https://www.pagat.com/banking/sette_e_mezzo.html) e Wikipedia, «Sette e mezzo» (https://it.wikipedia.org/wiki/Sette_e_mezzo),
rilette il 18/12/2026.

**Regole controllate** (verificato nel codice e sulla fonte): asso 1, dal 2 al 7 il loro numero, figure mezzo punto; la
matta (re di denari) vale mezzo o un intero da 1 a 7, o solo mezzo da sola con l'opzione; una carta coperta a testa; chi
supera 7 e mezzo sballa subito e il banco ritira il gettone; a parità vince il banco (pagat: «the dealer wins all
ties»), o nessuno paga con l'opzione; il sette e mezzo con due carte è pagato il doppio e dà il banco, salvo che il
banco abbia lo stesso; il banco con il reale incassa la posta semplice (pagat); con più reali il banco va al primo in
ordine di gioco (pagat); mazzo rimescolato a ogni mano (pagat). Dove Wikipedia dice altro (reale dello stesso seme,
banco con il reale che incassa il doppio, reale più alto per seme, banco che passa a mazzo finito, sette e mezzo con
più carte del banco che batte tutto) il codice lo dice già e ha scelto pagat o un'opzione.

**Esito del motore:** nessun errore. I gettoni non cambiano mai di totale, anche quando il banco non ne ha abbastanza
per pagare tutti.

**Computer:** nessuna mossa da principiante ai livelli normale e bravo.

### Mercante in fiera

**Fonti.** Scheda 36 di `carte-italiane.md`, §2.11 di `varianti-regionali.md`, `giochi-delle-feste.md` §4; Wikipedia,
«Mercante in fiera» (https://it.wikipedia.org/wiki/Mercante_in_fiera), letta dal codice il 03/12/2026 e non riletta in
questo giro.

**Regole controllate** (verificato nel codice): due mazzi uguali di 40 figure; le carte dei giocatori sono scoperte;
asta delle carte avanzate con rilanci di 1, 2 o 5; le carte estratte tolgono la gemella a chi ce l'ha; i premi si
scoprono per ultimi dal più piccolo al più ricco; il premio di nessuno passa al successivo e l'ultimo si divide fra
tutti; il totale dei gettoni non cambia mai.

**Esito del motore:** nessun errore.

**Computer:** non c'è.

## Correzioni fatte

Tutte nel commit `93d57fa`.

1. **Briscola, il computer regalava un carico.** Quando le sole carte che non prendevano erano un asso o un tre, il
   computer ai livelli normale e bravo scartava il carico invece di prendere con una briscola piccola. Esempio: in due,
   briscola di coppe, l'avversario esce con il cinque di bastoni; in mano il nove di coppe, il tre di spade e il quattro
   di coppe; il computer dava il tre di spade (10 punti all'avversario) invece di prendere con il quattro di coppe.
   Correzione in `regolePratiche` di `games/briscola/bot.js`: se lo scarto sarebbe un carico e c'è una carta che prende
   e costa meno, si prende con quella. Prova nuova in `test/games/briscola.test.mjs` («il computer non regala il tre sul
   liscio dell'avversario se può prendere con una briscola piccola»): prima della correzione falliva («S3» invece di
   «C4»), dopo passa. Effetto, con gli stessi semi e i posti scambiati, contro il computer di prima: in due, al livello
   normale, 62,85 punti medi a smazzata contro 57,15; al livello bravo 62,76 contro 57,24; in quattro, 60,94 contro 59,06
   e 60,74 contro 59,26.
2. **Briscola chiamata, lo stesso carico regalato.** Da ultimo, con in mano solo un tre e una briscola piccola, il
   computer dava il tre alla presa del chiamante avversario. Stessa correzione in `gioca` di
   `games/briscola-chiamata/bot.js`, prova nuova in `test/games/briscola-chiamata.test.mjs` («il computer non regala un
   carico al chiamante avversario se può prendere con una briscola piccola»): prima falliva («D3» invece di «C6»), dopo
   passa.
3. **Briscola chiamata, il computer giocava da solo senza volerlo.** All'asta il computer sceglie la chiamata più
   debole che gli basta, su una carta che non ha nel suo seme. Quando le sole chiamate rimaste erano carte che aveva, le
   chiamava lo stesso e restava da solo contro quattro con una mano media: in 150 partite (1.500 smazzate) 147 smazzate
   da solo, 111 perse. Correzione in `asta` di `games/briscola-chiamata/bot.js`: in quel caso passa, salvo che la mano
   sia fortissima o che sia rimasto l'ultimo senza chiamate degli altri (altrimenti si ridanno le carte). Prova nuova
   («nell'asta il computer passa invece di chiamare una carta che ha, se la mano non è fortissima»): prima falliva
   (chiamava il fante), dopo passa. Dopo la correzione, nelle 300 partite del computer, le smazzate da solo sono 13 e
   tutte riuscite. Contro il computer di prima (due posti nuovi e tre vecchi, poi girando i posti, 300 partite per
   livello): punti di partita medi a posto +0,10 contro −0,07 al normale, +0,14 contro −0,09 al bravo.

Nessun testo visibile è cambiato: le correzioni toccano solo come sceglie il computer.

## Anomalie del computer che restano

Lo strumento segnala le mosse che un esperto non farebbe. Al livello facile sono tante, ma il facile gioca a caso
quasi una volta su due apposta. Ai livelli normale e bravo, nella corsa finale, restano solo queste:

1. **Briscola, carico dato a fine mano** (39 volte nelle 300 partite del computer e 39 nelle 300 di sfida). Succede
   quasi sempre a mazzo finito, quando la sola carta che prende è una briscola carica e la scelta dipende dalle carte
   che restano. Esempio: `--rifai briscola:computer:1`, in tre, mano asso di denari, asso di spade e tre di denari,
   briscola denari, in tavola cinque di spade e sette di denari: il computer dà l'asso di spade al sette di denari
   invece di prendere con il tre di denari. Non sempre è un errore, ma in tre il computer bravo non fa il calcolo a
   carte scoperte che fa in due e in quattro (`games/briscola/bot.js`, «in tre, resta la carta scelta con le regole»).
   Proposta: estendere quel calcolo ai finali in tre, che hanno al massimo tre carte a testa. Stima: mezza giornata,
   con prove.
2. **Briscola, presa ricca lasciata da ultimo** (4 volte nel computer e 2 in sfida). Esempio: `--rifai
   briscola:computer:65`, il computer gioca il cinque di denari su una presa di 14 punti che poteva fare con l'asso di
   denari. Pochi casi; da guardare insieme al punto 1.
3. **Briscola chiamata, l'asta del computer sembra troppo prudente.** Nelle partite tra computer il chiamante riesce
   2.482 volte su 2.945 (84%). Un campione che chiama più spesso vince di più: con la soglia dell'asta del campione a 8
   vince il 22% a posto contro l'11% del computer, a 16 il 14% contro il 24%, a 19 il 10% contro il 31% (80 partite di
   sfida per ogni soglia). Vuol dire che contro questi avversari chiamare conviene, e che il computer passa con mani
   con cui un giocatore forte chiamerebbe. Può dipendere anche da una difesa debole del computer, che non sa chi è il
   compagno. Non l'ho cambiato: è una taratura, non un errore, e va provata con persone vere. Proposta: abbassare di
   due o tre punti le soglie di `limiteAsta` e rifare la sfida. Stima: due ore.

Nel Tressette, nel Traversone e nel Sette e mezzo, ai livelli normale e bravo, lo strumento non ha trovato mosse da
principiante.

## Dubbi per Sergio

Nessuno di questi dubbi chiede di cambiare il codice adesso. Sono punti dove le fonti dicono cose diverse o non dicono
niente, e il codice ha già fatto una scelta scritta nel suo commento.

1. **Traversone, quando si arriva al limite.** Wikipedia (riassunta dallo strumento) parla di chi «supera» il limite,
   pagat di «31 or more». Il codice segue pagat: esce anche chi arriva esattamente al limite. Con il limite a 31, chi
   arriva a 31 punti esce. Va bene così?
2. **Tressette, tutte e due le parti sopra il punteggio con gli stessi punti.** Le fonti non lo dicono. Il codice fa
   giocare un'altra smazzata (scelta scritta in `games/tressette/rules.js`). È successo 21 volte in 1.200 partite.
3. **Briscola chiamata, quando passano tutti.** Il gioco di base di pagat non lo dice; il codice fa ridare le carte
   allo stesso mazziere, come la variante «col monte» di pagat. È successo 2 volte in 1.200 partite.
4. **Sette e mezzo, cinque punti dove pagat e Wikipedia non sono d'accordo** (reale con la figura dello stesso seme,
   banco con il reale che incassa il doppio, più reali, banco a mazzo finito, sette e mezzo del banco con più carte). Il
   codice segue pagat e ne mette due tra le opzioni. Tutto è già scritto in testa a `games/sette-e-mezzo/rules.js`.
5. **Mercante in fiera, tanto lasciato alla casa.** Come dividere i premi, quante carte a testa, che cosa fare di una
   carta che all'asta nessuno vuole: le fonti non lo dicono, e il codice ha scelte sue scritte in
   `games/mercante-in-rete/rules.js`. Non ho trovato una fonte nuova.

## Esito delle prove

`npm test` con le correzioni: 1827 prove, 1826 passate, 0 fallite, 1 da fare (00:06 del 19/12/2026). Due corse fatte
prima, con la macchina molto carica di altri agenti, avevano fallito tre prove di velocità di altri giochi (Burraco,
Scala 40 e il tavolo del Mercante, «troppo lenta»): rilanciate da sole passano, e la corsa intera successiva è verde.
Le prove nuove dei due giochi corretti sono 3, nei file `test/games/briscola.test.mjs` e
`test/games/briscola-chiamata.test.mjs`.

## File condivisi

Non ho trovato errori in `packages/engine`, in `games/index.js` né in `apps/hub`. Non li ho toccati.

## Che cosa non è verificato

- Questo audit prova solo il motore e il computer. Non prova l'interfaccia, il tavolo sul server, la TV né i telefoni:
  niente browser, niente L1 e niente L2. DA VERIFICARE SU IPHONE non si applica, perché qui non c'è interfaccia.
- Le pagine web le ho lette con uno strumento che riassume. Le frasi tra virgolette sono quelle riportate dallo
  strumento, non copiate a mano dalla pagina.
- Non ho riletto la pagina di pagat sul Ciapanò né, per il Mercante, quella di Wikipedia: per quei punti valgono le
  letture del codice (14/12/2026 e 03/12/2026).
- Il «campione» è una politica scritta da me. Nel Tressette e nel Traversone vince più del computer, nella Briscola è
  quasi pari: un giocatore vero e forte potrebbe trovare mosse del computer che lo strumento non segnala.
- Le anomalie del computer si cercano solo nelle situazioni che lo strumento sa riconoscere (carico regalato, presa
  ricca lasciata, asso dato da ultimo, asso di bastoni tenuto, e simili). Altri errori di strategia possono restare.
