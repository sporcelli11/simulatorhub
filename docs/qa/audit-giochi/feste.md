# Audit dei giochi delle feste e di gruppo · 18/12/2026

Giochi controllati: **Tombola**, **Gioco dell'oca**, **Solitario**, **Quiz delle feste**, **Nomi, cose, città** e
**Mimi**. Lo ha chiesto Sergio dopo la partita a Burraco che si è chiusa con uno «stallo» che le regole vere non
prevedono: ogni gioco doveva essere giocato da giocatori esperti, che cercano apposta i casi limite, per far saltare
fuori le regole inventate dal motore.

In breve: in sei giochi e 5.100 partite simulate (più 80.000 partite mirate sulla Tombola) ho trovato **un errore di
regole**, nella Tombola con la variante «Premi sulla stessa riga? No», e l'ho corretto (commit `57bfd46`). Negli altri
cinque giochi i motori fanno quello che dicono le fonti e le scelte dichiarate nei loro commenti. Restano alcuni dubbi
dove le fonti tacciono o non sono d'accordo: la scelta è di Sergio e sono elencati alla fine di ogni gioco.

| Gioco | Partite simulate | Politiche | Errori trovati | Corretti | Dubbi per Sergio |
|---|---|---|---|---|---|
| Tombola | 1.800, più 80.000 sulla variante | computer, esperto | 1 | 1 (`57bfd46`) | 4 |
| Gioco dell'oca | 900 | computer, esperto | 0 | 0 | nessuno nuovo |
| Solitario | 600 | caso, esperto | 0 | 0 | 2 |
| Quiz delle feste | 600 | computer (tre livelli), esperto | 0 | 0 | 1 |
| Nomi, cose, città | 600 | caso, esperto | 0 | 0 | 4 |
| Mimi | 600 | caso, esperto | 0 | 0 | 1 |

## Come si rifà

```sh
node tools/qa/audit-giochi/feste.mjs                      # 300 partite per gioco e per politica (circa 3 minuti)
node tools/qa/audit-giochi/feste.mjs --giochi tombola,oca --partite 50
node tools/qa/audit-giochi/feste.mjs --variante 20000     # la Tombola con «No», contata (circa 7 minuti)
node tools/qa/audit-giochi/feste.mjs --json risultati.json
```

Ogni partita nasce da un seme scritto nel risultato (per esempio `audit-tombola-riga-844`): con lo stesso seme la
partita si rifà uguale. Lo strumento esce con 1 se trova un difetto; le anomalie (cose strane ma previste dalle regole
del motore) le conta e ne scrive tre esempi.

## Come lavora lo strumento

- Gioca sui motori veri (`games/<id>/rules.js`) attraverso `createMatch` di `packages/engine/src/match.js`, come il
  tavolo: una mossa passa solo se è tra le mosse valide. Niente browser, niente rete.
- **Due politiche per gioco.** «Computer» è la testa del gioco (`bot.js`) contro se stessa; dove il computer non c'è
  (Solitario, Nomi cose città, Mimi) gioca «caso», una mossa valida a caso. «Esperto» è un giocatore scritto per
  questo audit che conosce le regole e prova anche le mosse di un furbo.
- **Le mosse del furbo** devono finire con un `RuleError` e lasciare uguali lo stato e il registro delle mosse. In
  tutto il motore ne ha rifiutate 779.282, tutte nel modo giusto.
- **Gli invarianti a ogni mossa**: numeri, carte e pedine giusti; finché la partita non è finita qualcuno ha una mossa;
  la partita finisce entro un tetto alto di mosse; la partita finisce solo per una causa prevista.
- **Un arbitro per gioco**, scritto da capo dalle regole delle fonti e non copiato dal motore: ricalcola premi, punti,
  posizioni, turni e mosse valide e li confronta con quelli del motore.
- **Gli arbitri funzionano**: rimesso il motore della Tombola di prima della correzione, lo strumento trova l'errore
  (4 partite su 1.800). Con tre mutazioni fatte apposta e poi tolte (la locanda di due turni nell'Oca, 15 punti invece
  di 20 in Nomi cose città, una donna in una colonna vuota del Solitario) li trova tutti e tre in 20 partite.

## Tombola

### Le regole controllate

Fonti: Wikipedia, voce «Tombola» (https://it.wikipedia.org/wiki/Tombola, riletta il 18/12/2026),
`docs/gaming-hub/ricerca/giochi-delle-feste.md` §2 e `varianti-regionali.md` §2.10.

- Cartelle di 3 righe per 9 colonne, 15 numeri, 5 per riga; colonne per decine (1-9, 10-19 … 80-90); numeri in ordine
  crescente nella colonna; serie di sei cartelle che contiene tutti i numeri da 1 a 90 una volta. Controllato su ogni
  cartella di ogni partita: nessun errore.
- Il sacchetto ha i 90 numeri, che escono una volta sola.
- Estrae solo chi tiene il banco. I numeri si segnano da soli e i premi li dà il motore: non c'è una mossa per
  «gridare» un premio, quindi nessuno può dichiarare un premio che non ha. L'esperto ci ha provato lo stesso (estrarre
  da un altro posto, gridare un premio o la tombola, scegliere il numero): sempre rifiutato.
- Premi nell'ordine: ambo, terno, quaterna e cinquina sulla stessa riga, tombola con tutta la cartella; tombolino, se
  si sceglie, alla seconda cartella piena. Ogni premio va al primo che lo fa; se lo fanno in più con lo stesso numero,
  lo dividono.
- Variante `stessaRiga` (Wikipedia: «talvolta si introduce anche la regola secondo la quale chi vince un premio su una
  riga non può vincere il premio successivo sulla stessa riga della stessa cartella»): con «No» la riga che ha preso
  un premio non vale per quello subito dopo.

### La simulazione

- 1.800 partite: 600 con tutte le 20 combinazioni delle opzioni (cartelle 1, 2, 3, 4, 6; tombolino sì e no; stessa
  riga sì e no) da 2 a 30 giocatori, ognuna giocata dal computer e dall'esperto; altre 1.200 in due con una cartella e
  la variante «No», dove i casi rari sono più facili. 148.310 estrazioni.
- Casi limite visti: lo stesso premio diviso tra più giocatori sullo stesso numero (ambo 92 volte, terno 36, quaterna
  32, cinquina 16, tombola 40, tombolino 42), lo stesso premio a due cartelle dello stesso giocatore (6), partite
  arrivate al novantesimo numero (207).
- `--variante 20000`: 80.000 partite con «No» in quattro tavoli (2 giocatori con 1 cartella, 3 con 1, 4 con 2, 10
  con 2).

### L'errore trovato e corretto

**Con la variante «No», la tombola andava a una cartella piena più tardi.** La cinquina può restare in palio a lungo,
e lo stesso numero può chiudere la riga della cinquina e la cartella. Il motore guardava un solo premio per estrazione:
dava la cinquina e non la tombola. Quella cartella, ormai piena, non poteva più fare tombola, e la tombola andava poi a
un'altra cartella, piena più tardi. Con il tombolino la partita arrivava al novantesimo numero senza tombolino, perché
l'unica altra cartella era quella già piena.

- Come si ripete: semi `audit-tombola-riga-51`, `-844`, `-859`, `-1163` (2 giocatori, 1 cartella, «No»). Con il seme
  844 la cartella del posto 1 è piena all'estrazione 83 (il 62 le dà cinquina e cartella), ma la tombola va al posto 0
  all'estrazione 90. Con i semi 51, 859 e 1163 (tombolino sì) la partita finisce al 90 senza tombolino.
- Quanto spesso: 109 partite su 20.000 in due con una cartella, 29 su 20.000 in tre con una cartella, 3 su 20.000 in
  quattro con due cartelle, nessuna in dieci con due cartelle. Con la regola di base non succede mai: una riga arriva a
  cinque numeri prima che la cartella arrivi a quindici.
- Correzione (commit `57bfd46`, `games/tombola/rules.js`): la tombola si guarda a ogni estrazione. La fa la prima
  cartella piena, anche con un premio di riga ancora in palio, e con lo stesso numero si fanno i due premi. Dopo la
  tombola si gioca solo per il tombolino. Il premio in palio (`nextPrize` nella vista) segue la stessa regola. Sulla TV
  (`games/tombola/ui.js`) si annuncia il premio più alto fatto con l'ultimo numero: prima, con cinquina e tombola sullo
  stesso numero, avrebbe annunciato la cinquina.
- Prove nuove in `test/games/tombola.test.mjs`, che falliscono prima e passano dopo: «la cartella che si riempie con
  la cinquina fa anche tombola, con lo stesso numero» e «se la cartella si riempie sulla riga della quaterna è tombola
  lo stesso». Aggiornata la funzione di prova `viciniVeri`: conta solo il premio in palio.

### Dubbi per Sergio

1. **Variante «No»: la riga che ha già i numeri quando il premio entra in palio deve aspettare.** Esempio (seme
   `audit-tombola-1`): una riga fa il terno e quindi non vale per la quaterna; intanto arriva a quattro e poi a cinque
   numeri. Quando la quaterna va a un'altra riga, entra in palio la cinquina, ma quella riga è già piena e per il motore
   non può più farla, perché un premio si fa solo con un numero appena uscito sulla riga. Succede spesso: una riga
   pronta che non prende il premio c'è in 3.859 partite su 20.000 in due con una cartella, 3.110 in tre con una
   cartella, 1.766 in quattro con due cartelle, 1.171 in dieci con due cartelle (`--variante 20000`). Wikipedia dice
   solo che chi ha fatto ambo sulla prima riga «può comunque fare quaterna sempre sulla prima riga», senza dire
   quando. Le letture possibili: (a) com'è ora, serve un numero nuovo sulla riga; (b) la riga prende il premio appena
   entra in palio, con lo stesso numero del premio di prima; (c) lo prende all'estrazione dopo. Proposta: (b), perché
   al tavolo chi ha già la riga la grida subito. La regola di base non cambia in nessun caso.
2. **Variante «No»: la cinquina può restare senza nessuno.** Se la cartella si riempie sulla riga che ha fatto la
   quaterna, quella riga non vale per la cinquina, la cartella fa tombola e la partita finisce. È successo 5 volte su
   20.000 partite in due con una cartella (semi `variante-2-1-3458`, `variante-2-1-4964`, `variante-2-1-5569`). Ora la
   cinquina non si assegna. La fonte non dice niente: si potrebbe anche dare la cinquina insieme alla tombola.
3. **Il tabellone del banco non gioca.** Wikipedia prima dice che il banco non vince con il tabellone, poi che versa la
   quota delle sei cartelle del tabellone. In Desco il banco gioca con le sue cartelle e il tabellone serve solo a
   vedere i numeri. È già la proposta P2-13 in `varianti-regionali.md`.
4. **Decina o rampazzo** (due righe complete della stessa cartella, tra cinquina e tombola): Wikipedia la cita, Desco
   non ce l'ha. Può diventare un'opzione.

Non è un dubbio di gioco, ma non è verificato: nelle cartelle di Desco ogni colonna ha almeno un numero, come nel
bingo inglese. Per le cartelle italiane in commercio la ricerca non lo ha controllato. Non cambia la partita.

### Il computer

Nella Tombola il computer ha una sola mossa, «estrai», e la fa solo al posto di un banco scollegato. Niente da
segnalare.

## Gioco dell'oca

### Le regole controllate

Fonte: Wikipedia, voce «Gioco dell'oca» (https://it.wikipedia.org/wiki/Gioco_dell%27oca, riletta il 18/12/2026) e
`giochi-delle-feste.md` §5.9. Due dadi; oche alla 5, alla 9 e poi ogni nove caselle, dove si avanza ancora dello
stesso tiro; dal via 6 e 3 portano alla 26, 5 e 4 alla 53; 6 ponte (alla 12), 19 locanda (fermi un turno), 31 pozzo e
52 prigione (fermi finché arriva un altro, che resta lì), 42 labirinto (alla 39), 58 scheletro (al via); alla 63 con
il tiro esatto, i punti in più all'indietro; chi arriva su una casella occupata prende il posto, l'altro va dove era
partito chi arriva. La posta non c'è (niente denaro sul tavolo). Le scelte del motore dove la fonte tace sono scritte
in testa a `games/oca/rules.js`; l'arbitro le segue.

### La simulazione

- 900 partite da 2 a 8 giocatori: 300 con il computer, 300 con l'esperto (che prova a tirare fuori turno, a scegliere i
  dadi, a spostare la pedina dove vuole, a tirare quando è fermo), 300 in otto. 53.926 lanci.
- L'arbitro sposta la pedina casella per casella, con il rimbalzo alla 63, e tiene i turni con un contatore suo. Tutti
  i casi speciali sono capitati: oca 9.240 volte, oche in fila 1.117, rimbalzo 7.448, oca all'indietro dopo il
  rimbalzo 1.532, nove dal via 1.178, ponte 1.570, locanda 993 (turno saltato 800), pozzo 928, prigione 1.124, liberati
  dal pozzo o dalla prigione 963, labirinto 848, scheletro 1.620, scambio di casella 10.185, tutti fermi e liberi tutti
  28 (solo in due).
- Lanci per partita: in media 60, la metà delle partite entro 56, la più lunga 286. Il motore prepara 1.000 lanci
  (poi ricomincia dal primo): non è mai successo.

### Errori

Nessuno. Posizioni, giocatori fermi, turni e fine sempre uguali a quelli dell'arbitro; mai due pedine sulla stessa
casella fuori dal via; i dadi dei prossimi lanci mai nella vista.

### Dubbi per Sergio

Nessuno nuovo. Restano le scelte già dichiarate nel motore dove Wikipedia tace: le pedine che si scambiano il posto,
«liberi tutti» quando in due sono fermi tutti e due, l'oca all'indietro dopo il rimbalzo, la regola del 9 anche dopo
lo scheletro, la locanda di un turno, chi comincia a sorte, da 2 a 8 giocatori (la tradizione dice da 2 a 6).

### Il computer

Una sola mossa, «lancia». Niente da segnalare.

## Solitario

### Le regole controllate

Fonti citate in testa a `games/solitario/rules.js` (Wikipedia inglese «Klondike (solitaire)», GNOME Aisleriot, PySol
FC, BVS; ricerca `internazionali-e-tavolo.md` §B1; oggi non le ho riaperte). Sette colonne da 1 a 7 carte con l'ultima
scoperta e 24 nel tallone; nelle colonne si scende di uno alternando rosso e nero; una fila scoperta si sposta intera
o in parte; in una colonna vuota va solo un re; le basi salgono dall'asso al re per seme; dal tallone una carta o tre,
e si gioca solo quella sopra; il pozzo si rigira nello stesso ordine, senza limite o tre volte; la carta in cima a una
base può tornare su una colonna; la carta coperta in cima a una colonna si scopre.

### La simulazione

- 600 partite con le quattro combinazioni delle opzioni, giocate da «caso» e dall'esperto. 446.684 mosse.
- A ogni mossa l'elenco delle mosse valide del motore è uguale a quello dell'arbitro, scritto da capo. L'unica mossa
  che il motore non offre, e l'arbitro con lui, è spostare una colonna intera che comincia con un re su un'altra colonna
  vuota: non cambia niente e non è una regola.
- L'esperto mette alle basi le carte sicure, scopre le carte coperte, gioca il pozzo, non torna mai su una posizione
  già vista e chiude quando un passaggio intero del tallone non cambia niente. Ha provato 57.608 mosse vietate: carte
  coperte, due carte dal pozzo o alla base, non re in colonna vuota, da base a base, colonne che non ci sono, zero o
  mezza carta, dal tallone coperto, un secondo giocatore, «vinci». Tutte rifiutate.
- Sempre 52 carte, tutte diverse; file scoperte sempre valide; basi sempre in ordine; il pozzo rigirato sempre nello
  stesso ordine; mai una carta coperta nella vista.

| Esperto | Partite | Riuscite | Carte alle basi, in media |
|---|---|---|---|
| Una carta, passaggi liberi | 75 | 10 | 16,3 |
| Una carta, tre passaggi | 75 | 16 | 19,0 |
| Tre carte, passaggi liberi | 75 | 3 | 7,1 |
| Tre carte, tre passaggi | 75 | 0 | 5,2 |

«Caso» non ne riesce nessuna. L'esperto è un giocatore a regole fisse, non un risolutore: le percentuali dicono solo
che le partite si possono vincere, non quanto sono difficili.

### Errori

Nessuno.

### Dubbi per Sergio

1. **«Tre volte» anche girando una carta.** BVS dà tre passaggi girando tre carte; per una carta sola molti manuali
   dicono un passaggio solo, ma nessuna fonte è stata riletta (lo dice già il commento del motore). Oggi le due opzioni
   si combinano liberamente.
2. **Una partita bloccata non si chiude da sola** se restano mosse che girano a vuoto (una carta spostata avanti e
   indietro fra due colonne) o se il tallone si può rigirare senza limite: chi gioca deve toccare «chiudi». Con i
   passaggi liberi «caso» non si è mai fermato da solo; con tre carte e tre passaggi, dove il tallone finisce, 15 volte
   su 75. Non è una regola; è una domanda per l'interfaccia.

### Il computer

Il Solitario non ha un computer. La politica dell'esperto di questo audit potrebbe diventare un suggerimento («aiuto»)
se Sergio lo vuole.

## Quiz delle feste

### Le regole controllate

Il quiz non ha un regolamento di tradizione (Wikipedia «Quiz» non dà regole): valgono quelle scelte con l'utente e
scritte in testa a `games/quiz/rules.js`. Domande con quattro risposte e una sola giusta; ognuno risponde una volta e
non cambia; la risposta giusta si scopre quando hanno risposto tutti o quando il capotavola chiude; un punto a risposta
giusta; vince chi ha più punti, i primi pari vincono insieme.

### La simulazione

- 600 partite da 2 a 30 giocatori, con 10, 15 e 20 domande. 300 con il computer contro se stesso (livelli facile,
  normale e bravo); 300 con l'esperto, dove ogni posto ha un suo modo: sempre giusto, sempre la stessa risposta, mai
  una risposta, a caso. L'esperto prova a rispondere due volte, a cambiare risposta, a dare una quinta risposta o una
  risposta scritta come testo, a rispondere a domanda chiusa, ad andare avanti a domanda aperta.
- L'arbitro trova la risposta giusta dal testo di `domande.js`, conta i punti e i vincitori, controlla che le domande
  di una partita siano tutte diverse e nel numero scelto, e che prima della scoperta nessuna vista dica la giusta o le
  scelte degli altri. Casi visti: tutti la stessa risposta 1.760 volte, nessuno risponde 45, domanda chiusa dal
  capotavola 3.075.
- I testi delle domande sono tutti diversi (il computer cerca la domanda per testo) e ogni domanda ha quattro risposte
  diverse.

### Errori

Nessuno.

### Anomalie (non corrette)

- Il computer, dopo aver risposto, con l'elenco intero delle mosse sceglie «chiudi», l'unica che gli resta. Al tavolo
  non succede: `services/table/src/table.js` (`botMove`) dà al computer una mossa di servizio solo se nessuna persona
  la può fare, e nel Quiz «chiudi» ce l'hanno tutti. Non è un errore; lo scrivo perché chi usasse il computer fuori dal
  tavolo chiuderebbe la domanda.
- Il computer risponde giusto nel 37,6% delle domande a livello facile, nel 59,9% a normale e nell'84,8% a bravo (le
  bravure dichiarate sono 40%, 60% e 85%).

### Dubbi per Sergio

1. **Tutti a zero vincono tutti.** Se nessuno fa punti, il risultato dà come vincitori tutti i giocatori, pari. È
   successo 5 volte su 300 partite dell'esperto (seme `audit-quiz-24`). Nei Mimi, a zero pari, non vince nessuno.
   Conviene una regola sola per tutti i giochi, anche per le leghe che fanno i piazzamenti.

## Nomi, cose, città

### Le regole controllate

Fonte: Wikipedia, voce «Nomi, cose, città» (https://it.wikipedia.org/wiki/Nomi,_cose,_città, riletta il 18/12/2026).
La lettera esce a sorte; di solito si escludono H, J, K, Q, W, X, Y, Z; il primo che finisce fa partire un conto di
20 o 30 secondi, poi tutti si fermano; 20 punti se la parola è corretta e «tutti gli altri giocatori non hanno trovato
una parola per quella categoria», 10 se nessun altro ha la stessa parola, 5 se un altro ce l'ha, 0 se è errata o
manca; vince chi ha più punti. Le scelte dichiarate nel motore: vale l'iniziale giusta più il voto «non vale» di più
della metà di chi non ha scritto quella parola; maiuscole, accenti, spazi e segni non contano.

### La simulazione

- 600 partite da 2 a 20 giocatori, con tutte le nove combinazioni di manche e categorie. L'esperto scrive parole da un
  mazzetto comune, così le stesse parole capitano spesso (47.489 volte nel confronto), e a volte le scrive in maiuscolo,
  con l'accento sull'iniziale, con spazi e segni, con un'altra iniziale, vuote, oppure «constructor» e «__proto__».
  Vota «non vale» a caso e a volte ritira il voto.
- Mosse vietate provate: «Finito» con la griglia vuota o con un'iniziale sbagliata, una parola di 25 caratteri, una
  parola in meno, un a capo, «Finito» dopo un altro, consegnare due volte o prima del tempo, votare prima del
  confronto, la propria parola, la parola che ha scritto anche lui, una parola che non vale già, un'altra categoria, un
  posto che non c'è. Tutte rifiutate.
- L'arbitro ricalcola i punti di ogni manche dalle parole e dai voti, e i totali; prima del confronto controlla che né
  la TV né gli altri vedano le parole di un giocatore, e che nessuna vista abbia le lettere delle manche dopo.

### Errori

Nessuno.

### Dubbi per Sergio

1. **Manca il conto di 20 o 30 secondi.** Per Wikipedia chi finisce fa partire un conto, e gli altri scrivono ancora
   per 20 o 30 secondi. In Desco, quando uno tocca «Finito», gli altri consegnano subito quello che hanno: è un
   adattamento dichiarato, perché il motore non ha un orologio. Cambia il gioco: chi sta per finire perde gli ultimi
   secondi. L'interfaccia potrebbe contare come nei Mimi (`games/mimi/orologio.js`) e mandare «consegna» allo scadere.
   Decide Sergio; per l'aspetto serve VIS.
2. **I 20 punti quando gli altri hanno parole non valide.** Desco dà 20 punti a chi è l'unico con una parola valida,
   anche se gli altri hanno scritto una parola con un'altra iniziale o annullata dal voto. Wikipedia dice «non hanno
   trovato una parola»: la lettura di Desco è ragionevole, ma va confermata.
3. **Parole con l'apostrofo.** «L'Aquila» vale per la L, perché il confronto toglie i segni. La fonte non ne parla.
4. **Tutti a zero vincono tutti**, come nel Quiz (qui non è mai successo nelle simulazioni).

## Mimi

### Le regole controllate

Non c'è una fonte italiana scritta: la ricerca (`giochi-delle-feste.md` §6) e la sezione «Rules» di Wikipedia inglese
«Charades» dicono due squadre, uno mima senza parlare, la sua squadra indovina entro il tempo, un punto a parola, a
turno finché hanno mimato tutti, vince chi ha più punti. Le scelte di casa sono scritte in testa a
`games/mimi/rules.js`: più parole per turno, «passo» senza limite, la parola in mano allo scadere non vale.

### La simulazione

- 600 partite da 4 a 20 giocatori, con tutte le 18 combinazioni di tempo, giri e parole. L'esperto prova il «Via» da
  chi non mima, «indovinata» e «tempo» prima del «Via», il tocco in ritardo sulla parola di prima, «indovinata»
  dall'altra squadra o dopo il tempo. Ci sono turni saltati prima del «Via» (524), turni chiusi dal capotavola (1.086)
  e turni lunghissimi che finiscono il mazzo e lo fanno ricominciare.
- L'arbitro sa chi deve mimare a ogni turno (le squadre si alternano, dentro la squadra in ordine di posto), conta i
  punti per squadra e le parole per posto, controlla che ognuno mimi almeno una volta per giro (con le squadre pari
  esattamente una), che una parola non torni prima di aver finito il mazzo e che la parola stia solo nella vista di chi
  mima.

### Errori

Nessuno.

### Dubbi per Sergio

1. **Quanti giocatori.** La ricerca dice da 4 a 30, Desco da 4 a 20. Non è una regola: è un limite di Desco.

## File condivisi

Nessun errore trovato in `packages/engine`, `games/index.js`, `apps/hub` o `services/table` per questi giochi. L'unica
nota riguarda il computer del Quiz e il tavolo, scritta sopra: non è un errore.

## Prove

- `npm test` dopo la correzione (19/12/2026): 1.826 prove, 1.825 passate, `# fail 0`, una «todo». Due corse prima,
  con la macchina molto carica (altri agenti al lavoro), erano cadute da 2 a 4 prove di velocità di altri giochi
  (Burraco e Scala 40 «legal troppo lento», il tavolo di casa, i gesti del Mercante in rete): rilanciate da sole e
  poi con tutta la serie sono passate.
- `node --test test/games/tombola.test.mjs`: 15 prove, tutte verdi; le due nuove falliscono sul motore di prima.
- `node tools/qa/audit-giochi/feste.mjs` (300 partite per gioco e per politica): 0 difetti, uscita 0.

## Che cosa non è verificato

- Solo il livello L0 (prove automatiche sul motore). Nessuna partita nel browser, sul tavolo vero
  (`services/table`) o su telefoni e TV: gli orologi dei Mimi e il tavolo che assegna le mosse di servizio non sono
  simulati qui.
- L'annuncio della tombola sulla TV con cinquina e tombola sullo stesso numero è provato solo con la prova in node,
  non visto nel browser. Su iPhone: DA VERIFICARE SU IPHONE (non cambia niente di specifico, ma non è provato).
- Le pagine del Solitario non le ho riaperte oggi: valgono le fonti citate nel motore l'11/12/2026. I Mimi non hanno
  una fonte italiana scritta.
- Nessuna di queste regole è stata provata con persone vere (livello L5).
