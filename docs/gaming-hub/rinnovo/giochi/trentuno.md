# Trentuno · rapporto dello specialista (22/12/2026)

**Come ho lavorato.** Codice letto per intero, prova del gioco verde (21 su 21), un film TV (`hub-giochi`, 37 mosse),
foto di fasi rare su telefono e TV (`tools/qa/foto-viste.mjs`), circa 7.000 partite simulate con il computer del gioco.
**Limite sulle fonti**: in questa sessione la rete non apre `it.wikipedia.org` né `pagat.com`, quindi oggi **non ho
aperto nessuna pagina**. Uso gli estratti della ricerca web (segnati «estratto») e le letture già fatte dal progetto
il 10 e il 18/12/2026, scritte in testa a `games/trentuno/rules.js` (segnate «progetto»). Le quattro fonti lette
davvero, chieste dall'incarico, mancano: prima di scrivere una regola nuova la pagina va riaperta.

## 1. Il gioco in tre righe, e in famiglia

Tre carte a testa; contano solo quelle dello stesso seme (asso 11, figure 10) e il massimo è 31. A turno si pesca e si
scarta; quando uno si sente sicuro **bussa**: gli altri hanno un turno solo, poi si scoprono le carte e il più basso
perde una delle tre vite. A tavola la parte bella sono dieci secondi: la nocca sul legno, gli altri che si agitano, le
carte girate una alla volta. Il resto è attesa, che oggi in Desco occupa quasi tutto lo schermo.

## 2. Regole e varianti

| Regola | Fonte | Etichetta | In Desco |
|---|---|---|---|
| Valori, un seme solo, 31, tre vite, il più basso perde | Wikipedia, pagat (progetto; estratti) | DOCUMENTATO | sì |
| Bussare: un ultimo turno agli altri | pagat, Wikipedia (progetto) | DOCUMENTATO | sì, ma vedi difetto 1 |
| Non si bussa al primo giro | Wikipedia (progetto); un'altra pagina (estratto), forse copiata da lì | UNA FONTE | predefinita |
| A pari con un altro perde chi ha bussato | Wikipedia (progetto; estratto). Pagat dice il contrario | UNA FONTE per parte | opzione |
| Chi ha bussato è al riparo da un 31 altrui | Wikipedia (progetto). Pagat: no | UNA FONTE per parte | opzione |
| Chi bussa ed è il più basso da solo perde due vite | pagat (progetto) | UNA FONTE | opzione |
| **A zero vite si gioca ancora**, finché non si perde un'altra volta («on the county», «on the bus»; in Germania si dice che uno «nuota») | pagat e raccolte americane; pagine tedesche sullo Schwimmen (estratti) | DOCUMENTATO all'estero, **non in Italia** | no |
| **Tornare in vita**: chi è fuori sceglie un numero da 2 a 31; se è il punteggio più basso della mano dopo, uno di quelli che l'hanno preso, a sorte, rientra; solo finché restano almeno tre in vita | Wikipedia, voce Trentuno (estratto; il progetto l'aveva scartata perché descritta come posta in denaro) | UNA FONTE | no |
| Tre carte uguali = 30 oppure 30 e mezzo | pagat, varianti americane; Schwimmen 30 e mezzo (estratti) | DOCUMENTATO all'estero | no |
| Tris che batte il 31, e chi ha 31 bussa come gli altri | nota di pagat sull'Italia (progetto) | UNA FONTE | no |
| 3 e 5 dello stesso seme = 30 e mezzo, a Servigliano | Wikipedia (progetto) | UNA FONTE | no |
| Petrangola (Marche e Romagna, altrove detta «31»): tre carte scoperte in mezzo, tris e scale, tre assi fanno guadagnare una vita | pagat, gamerules.com (estratti) | DOCUMENTATO | no: è **un altro gioco** |
| «Sulla botta», «in groppa» per l'ultima vita | cercate due volte, nessun risultato | DA VERIFICARE | **non usarle nei testi** |

**Tris: 30 o 30 e mezzo?** Tutti e due, secondo il tavolo, ma sono varianti estere. Con 30 è pari a tre figure dello
stesso seme, con 30 e mezzo perde solo dal 31. Misurato: un tris resta in mano a fine mano circa 3 volte su 10.000 (il
computer non lo cerca). Aggiungerlo non cambia le serate.

**Chi è eliminato** nella tradizione guarda, oppure prova a tornare in vita. Nessuna fonte dà altri compiti.

**Da altri giochi.** *Trivia Murder Party*: chi perde resta in gioco come fantasma e può ancora vincere nel finale
(estratti): il telefono di chi è fuori non si spegne mai. *Schwimmen*: l'ultima possibilità ha un nome e tutti la
vedono. *Love Letter*: chi esce rientra presto, perché le mani sono corte.

**Numeri** (400-500 partite per riga, computer di tre livelli):

| Posti | Mani | Mosse | Mosse dopo che è uscito il primo | Mani chiuse da un 31 | Chi bussa perde |
|---|---|---|---|---|---|
| 4 | 8 | 222 | 84 (38%) | 18% | 8% |
| 6 | 11 | 349 | 165 (47%) | 18% | 4% |
| 8 | 13 | 441 | 232 (53%) | 17% | 2,5% |

In otto, il primo che esce guarda per metà partita. A 4 secondi a mossa (stima mia) sono circa 15 minuti, e la partita
ne dura circa 30: più dei 15-25 scritti in `games/catalog.js`.

## 3. Com'è oggi

- **TV**: a sinistra mazzo e pozzo grande (bene), a destra colonne alte quasi vuote con nome, cuore e tre dorsi che non
  dicono niente. Quando uno bussa esce una targhetta «Busso!» larga quanto un posto, più «Ultimo giro» e «Deve giocare»
  in piccolo. L'arena fa tremare un fiasco di 50 px in un angolo.
- **Telefono** (390×844): il panno occupa quasi metà schermo e contiene la fila dei nomi e una riga («Nonna Ada
  scarta»). Mazzo e pozzo, le due cose da toccare, sono piccoli in fondo, sotto le carte.
- **Chi aspetta**: guarda la riga che cambia. **Chi è fuori**: panno verde vuoto a tutto schermo e «Sei fuori».

## 4. Problemi, dal più grave

**Privacy: nessun difetto trovato** (prove delle viste verdi). **Regole: un difetto vero.**

1. **L'ultimo giro si interrompe (regola, grave).** A mazzo finito e dopo una bussata, il primo che tocca «Carte in
   tavola» chiude la mano per tutti: chi doveva ancora giocare salta il turno (`rules.js:244-250`: `basta` chiama
   `settle` anche se `s.coda` non è vuota). Il gioco promette «Un turno a testa» e `games/guide.js` scrive «Gli altri
   giocano ancora un turno a testa». In otto succede nel **17% delle mani** (1.035 su 6.001) e in 639 casi uno dei
   saltati avrebbe migliorato prendendo dal pozzo; in sei nel 3,7%. La regola di pagat sul mazzo finito, come la
   riporta il progetto, parla di quando nessuno ha bussato: sul caso con la bussata le fonti annotate tacciono (DA
   VERIFICARE), ma il testo del gioco no. Una prova oggi lo fissa così in tre posti
   (`test/games/trentuno.test.mjs:448`): va cambiata insieme alla regola.
2. **Alla fine non si capisce perché uno si salva.** Sparisce chi ha bussato (`ui.js:87-98`: con il riepilogo
   «Ha bussato» non c'è più). A pari punti la TV scrive «Il più basso: Bruno, 19 punti» mentre Anna, con 19, è «Salvo»
   (1-3% delle mani). Dopo un 31 chi ha bussato è «Salvo» senza un motivo (4-5% delle mani).
3. **In otto il telefono può nascondere chi ha perso.** A fine mano si vedono tre targhe: nella foto perde Carla e la
   sua targa è fuori dalla fila (`style.css:103`, `ui.js:224`). Resta solo la frase in piccolo.
4. **La bussata non ha respiro.** Il gioco non ha `pausa`: il computer pesca dopo 1,1 secondi, con «Busso!» ancora in
   vista (film 03). Anche il giro delle carte (fino a 2,8 s, `ui.js:128`) non è dichiarato al tavolo.
5. **La fine della mano dipende da un tocco**: «Prossima mano: decide Anna». Se Anna ha fretta nessuno legge; se Anna è
   già fuori e distratta il tavolo aspetta lei. È contro «ciò che è automatico va da sé».
6. **Telefono**: panno vuoto, e chi è fuori non ha né mazzo, né pozzo, né niente da fare.
7. **«Bussa» parte con un tocco solo** e non si torna indietro; sta accanto al pozzo, con lo stesso peso visivo di un
   pulsante qualunque (`ui.js:273`).
8. **TV in otto, fine mano**: la testa di Nonna Ada è tagliata in alto e i suoi punti escono in basso (il nome lungo va
   sotto la pedina); il cuore rotto cade nella targa accanto, sopra i punti di Dario; la pillola dei punti di chi perde
   esce a sinistra, anche in quattro (`ui.js:240`, `style.css:41` nowrap).
9. **TV**: «Prende dal pozzo» a volte copre il pozzo appena cambiato, la sola carta che serve a tutti (film 01, 02, 18):
   `.tr-pozzo` non ha `data-evita` (`ui.js:161`).
10. **Telefono in otto**: le targhette «Deve giocare» escono dalle targhe strette e si coprono fra loro.
11. **TV, mano nuova**: se si gioca subito, le carte scoperte di prima restano un attimo sopra quelle nuove (film 04).
    Sono carte già viste da tutti: è confusione, non una fuga di informazioni.
12. Catalogo: durata dichiarata 15-25 minuti, in otto più probabile 30 (stima, da misurare con persone).

## 5. Proposte

### P-1 · L'ultimo giro intero, e la bussata che ferma la stanza · **P0** · M
- **Regola** (subito, S): dopo la bussata, a mazzo finito, il pulsante è «Passo» e il turno va al prossimo; la mano si
  chiude quando hanno giocato tutti. Senza bussata «Carte in tavola» resta com'è. Tradizionale («un turno a testa»).
- **Telefono**: «Bussa» diventa una tavola di legno larga: **si bussa con due colpi**, come sul tavolo vero. Il primo
  colpo la fa muovere e dice «Ancora uno»; se il secondo non arriva entro 2 secondi non succede niente e non parte
  nessuna mossa. Toglie anche i tocchi per sbaglio. Con tastiera e lettore di schermo: attivarla due volte.
- **TV**: il pugno enorme batte due volte al centro, «Bussa Anna», il panno si scurisce (un velo con sola opacità). Poi,
  per tutto l'ultimo giro, davanti a ogni posto che deve giocare c'è una **candela accesa**; quando ha giocato si
  spegne. Le candele sostituiscono «Deve giocare»: niente testo, si conta da lontano quanti mancano.
- **Beneficio**: il momento chiave dura e si vede. **File**: `rules.js` (`basta`, `pausa`), `ui.js`, `style.css`,
  `figurine.js`/`.css`, `guide.js`, `prove.js`, prove. **Rischi**: candela e testi in 8 posti; le partite già iniziate
  con le regole vecchie non vanno rigiocate con le nuove (sigillo: il «basta» registrato avrebbe un altro effetto,
  da controllare prima di pubblicare).
- **Bilanciamento**: chi viene dopo ha sempre il suo turno; chi bussa rischia un po' di più, solo a mazzo finito.
- **Accettazione**: in 1.000 partite da 8, dopo ogni bussata senza 31 ogni posto in coda ha fatto una mossa; un colpo
  solo non manda `bussa`; `pausa` dopo `bussa` ≥ 2.000 ms e 0 dopo uno scarto; candele accese = `coda` più chi è di turno.

### P-2 · La scoperta con la candela che scotta · **P0** · M
- **TV**: le mani si girano una alla volta, **chi ha bussato per ultimo**. Sotto ogni mano il punteggio enorme. Il
  cuore incrinato sta sul più basso fino a quel momento e **salta** su un altro posto quando esce un punteggio
  minore: tutti seguono il cuore. All'ultima carta si rompe lì dove si è fermato (due cuori se i più bassi sono due).
- **Chi ha bussato resta segnato** con il pugno accanto al nome. Il motivo si dice in tre parole, una volta: «Pari:
  paga chi bussa», «Bussando è al riparo», «Trentuno!».
- **Telefono**: per tutti la stessa frase grande («Perdi una vita», «Sei salvo per 2 punti»); la fila si apre su chi ha
  perso, con il cuore rotto in vista.
- **Va da sé**: dopo il giro, 7 secondi per leggere (14 con il ritmo calmo), poi si ridanno le carte
  (`rules.automatica`, già in uso nella Tombola). Il capotavola può andare avanti prima.
- **Regola**: nessuna. **File**: `ui.js` (`giroMani`, `frames`, `badge`, `summaryText`), `rules.js` (`pausa`,
  `automatica`), `style.css`, prove. **Rischi**: in otto servono circa 5 secondi, oltre il tetto di 2,8 di
  `GIRO_MAX`: decide il responsabile. Il tavolo toglie il pulsante al posto scelto per la mossa automatica
  (`table.js`, `legalAt`): se è quello del capotavola non può accelerare. Con meno movimento: tutto subito.
- **Accettazione**: chi ha bussato è l'ultimo di `ritardi`; con due più bassi alla pari e uno solo che paga, il testo
  dice perché; in 8 posti la targa di chi perde è nella vista del telefono; senza tocchi la mano nuova parte da sola.

### P-3 · Il telefono: il tavolo dove si pesca · **P0** · M
- Mazzo e pozzo salgono **sul panno, grandi** (circa 28vw, il pozzo più grande), dove adesso c'è il vuoto: si toccano o
  si trascinano da lì e si scarta lì. Sotto restano solo le tre carte, i punti e la tavola per bussare.
- Il numero che conta è uno: «24 a spade», grande. Gli altri semi restano piccoli.
- Quando si sceglie la carta da scartare, sotto si legge il punteggio che resta («Ti restano 21 punti»). È un conto
  sulle proprie carte: i punti per seme dell'opzione vanno dati dalla vista, l'interfaccia non calcola regole.
- **Regola**: nessuna. **File**: `ui.js` (`table`, `hand`), `style.css`, `rules.js` (vista), `prove.js` (indica
  `.tel-mano` e `data-act`), prove dell'interfaccia. **Rischi**: 360×640 in otto; i gesti di trascinamento cambiano
  zona; computer senza TV da riguardare.
- **Accettazione**: a 390×844 mazzo e pozzo sono larghi almeno 90 px e stanno nel panno; a 360×640 niente scorre; nel
  proprio turno nessun riquadro vuoto più alto di 25% dello schermo; `data-act="mazzo"` e `"pozzo"` una volta sola.

### P-4 · Chi è fuori può tornare in vita · **P1** · M
- **Variante tradizionale, UNA FONTE** (Wikipedia, senza la posta): opzione «Chi è fuori può rientrare?», valori «No»
  (predefinita) e «Sì». La decisione di accenderla spetta a Sergio, su schermate vere.
- **Telefono di chi è fuori**: vede mazzo e pozzo grandi (P-3) e sceglie un numero: «Quanti punti farà il più basso?».
  Può farlo finché nessuno ha bussato. **TV**: accanto alla sua pedina un biglietto chiuso; alla scoperta si apre, e se
  il numero è giusto rientra con una vita: è l'applauso della serata. Se hanno indovinato in due, si tira a sorte.
  Quando restano meno di tre in vita il rientro è chiuso e la TV lo dice.
- **Scelte nostre da dichiarare**: il termine della bussata; nella mano chiusa da un 31 nessuno rientra (non c'è un più
  basso). Con l'opzione spenta, chi è fuori vede comunque il tavolo intero e può mandare le reazioni.
- **Bilanciamento (misurato, tentativi a caso tra 14 e 21)**: ogni tentativo riesce nel 6-9% dei casi; 0,15 rientri a
  partita in quattro, 0,6 in sei, 1,0 in otto; la partita si allunga dell'1-7%. Non rovina chi sta vincendo.
- **File**: `rules.js` (mossa `numero`, numeri segreti nella vista, `outOrder` da correggere), `bot.js`, `ui.js`,
  `guide.js`, `sigillo` (la mossa entra nel registro), prove. **Rischi**: è la prima mossa fuori turno del gioco; mai la
  parola «scommessa».
- **Accettazione**: il numero scelto è nella vista del solo autore fino alla scoperta; con due vivi nessuna mossa
  `numero`; chi rientra ha una vita, riceve carte dalla mano dopo e non sta più tra gli eliminati; il registro rigiocato
  dà lo stesso sorteggio.

### P-5 · «Ultima candela»: a zero vite si gioca ancora · **P2** · S
- Opzione spenta, DOCUMENTATA all'estero e dichiarata così. Chi perde la terza vita resta al tavolo con una fiammella;
  la prossima volta che perde esce. TV: la fiammella al posto del cuore; telefono: «Se perdi, esci».
- **Bilanciamento**: vale come una quarta vita, la partita si allunga di circa un terzo (222 → 300 mosse in quattro,
  441 → 600 in otto). Per questo non va accesa insieme al rientro. **File**: `rules.js`, `ui.js`, prove.
- **Accettazione**: con l'opzione spenta le partite a seme fisso restano identiche; accesa, nessuno esce prima della
  quarta sconfitta (terza, se ne ha persa una doppia).

### P-6 · Tris e versione italiana di pagat · **P3** · S
- Un'opzione sola, «Tre carte uguali»: «Niente» (predefinita), «30», «30 e mezzo». **Consiglio di non farla ora**: tre
  volte su diecimila, e una riga in più da spiegare. Il tris sopra il 31 cambia la regola base: fuori. Chi vuole tris e
  scale vuole la **Petrangola**, che merita un gioco suo.
- **Accettazione**: con «30» un tris è pari a tre figure di un seme, con «30 e mezzo» le batte e perde da 31.

**Correzioni piccole, a parte dalle proposte (S, P1)**: difetti 8, 9 e 10 (il cuore dentro la targa, `data-evita` sul
pozzo, targhette strette). La durata nel catalogo dopo una misura con persone.

## 6. La sola cosa da fare

**P-1**: la bussata, con l'ultimo giro giocato davvero da tutti. Corregge l'unico difetto di regole e dà al Trentuno il
suo gesto: due colpi sul telefono, la stanza che si ferma, le candele che si spengono una a una.

## 7. Fonti

Lette dal progetto il 10 e il 18/12/2026, oggi viste solo come estratti di ricerca:
https://it.wikipedia.org/wiki/Trentuno_(gioco) (ha l'avviso «senza fonti») · https://www.pagat.com/draw/scat.html
Solo estratti di ricerca, pagine **non aperte**: https://pagat.com/commerce/petrangola.html ·
https://gamerules.com/rules/petrangola-31/ · https://www.pagat.com/commerce/schwimmen.html ·
https://de.wikibooks.org/wiki/Kartenspiele:_Schwimmen · https://de.boardgamearena.com/doc/Gamehelpschwimmen ·
https://en.wikipedia.org/wiki/Thirty-one_(card_game) · https://bicyclecards.com/how-to-play/thirty-one ·
https://jackboxgames.fandom.com/wiki/Trivia_Murder_Party_2 · https://en.wikipedia.org/wiki/Love_Letter_(card_game)
**Non verificato**: telefoni e TV veri, iPhone, tempi con persone vere, regole di famiglia per regione.

## Realizzato (22/12/2026)

**Regole** (`games/trentuno/rules.js`, `bot.js`)
- TRE-1a: dopo una bussata chi non vuole prendere dal pozzo e trova il mazzo finito **passa** (mossa `basta`, come
  prima) e il turno va avanti: l'ultimo giro lo giocano tutti. Senza bussata «Carte in tavola» chiude ancora la mano.
- TRE-3: la mano nuova parte da sola 7 secondi dopo la scoperta (`automatica`, aspetta se nessuno è collegato). Chi dà
  le carte può anticiparla con «Prossima mano». Misurato sul tavolo vero: da 9 a 11 secondi dall'inizio della scoperta.
- TRE-4: opzione «Chi è fuori può rientrare?», **spenta**. Chi è fuori sceglie un numero da 2 a 31; se è il punteggio
  più basso della mano rientra con una vita, uno solo, a sorte se sono di più; vale con almeno 3 in vita. Un numero a
  testa è una scelta nostra: su Wikipedia i fuori si accordano su un numero solo. Il numero è segreto fino alla
  scoperta: agli altri arriva solo quanti hanno scelto.

**TV** (`ui.js`, `style.css`)
- TRE-1b: la bussata ferma il tavolo per 2,2 secondi (pugno e nome di chi ha bussato). Poi ogni posto ha una candela:
  accesa finché deve giocare, spenta quando ha giocato.
- TRE-2: le mani si girano una alla volta, l'ultima è quella di chi ha bussato; poi il cuore si spezza a chi perde. In
  tutto 4 secondi al massimo, anche in otto. Una frase sola: chi perde e, se c'è una parità, perché.
- Da 2 a 8 posti; il pozzo ha `data-evita`, il cuore non esce più dalla targa, le targhette non tagliano i nomi corti.

**Telefono**
- Mazzo e pozzo stanno sul panno e si toccano o si trascinano. Si bussa con **due colpi** sulla tavola entro 2 secondi:
  un colpo solo non manda niente. Sotto le carte ci sono i punti del seme migliore e, più piccolo, del secondo.
- Alla fine: «Sei salvo per 9 punti» o quanto hai perso. Chi è fuori, con l'opzione accesa, ha la griglia dei numeri.

**Che cosa non è fatto**
- P-5, P-6 e la durata nel catalogo (serve una misura con persone). Le altre voci non decise non sono state toccate.
- I computer che sono fuori non scelgono il numero: il tavolo fa muovere solo il computer di turno. La modifica a
  `services/table/src/table.js` è stata provata su una copia e consegnata al responsabile.

**Da sapere prima di pubblicare**
- Una partita cominciata con le regole vecchie in cui qualcuno ha messo «Carte in tavola» **dopo una bussata**, con altri
  ancora da giocare, non si rigioca più: il foglio «Controlla la partita» dà errore e il risultato non si scrive.
  Misurato su 200 partite di computer per ogni numero di posti: 0 in 2 e in 3, 3 in 4, 14 in 5, 71 in 6, 131 in 7,
  174 in 8. Le altre si rigiocano uguali. Le partite cominciate dopo la pubblicazione non hanno il problema.

Con il movimento ridotto la scoperta si vede tutta insieme, senza giri e senza attese.

**Non verificato**: telefoni e TV veri, iPhone, i tempi della scoperta e i due colpi con persone vere.
