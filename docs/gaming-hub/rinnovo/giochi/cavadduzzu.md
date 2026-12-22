# Cavadduzzu · rapporto dello specialista (22/12/2026)

Sola lettura sul codice. Visti: le due schermate di partenza, un film della TV (4 posti), una corsa intera con 8 posti
ripresa su TV e telefono fino all'arrivo, una foto del telefono fermo sulla scelta. I conti vengono da simulazioni nostre
(almeno 100.000 corse per la corsa singola, 20.000 per i tornei). La prova del gioco (4 test) è verde.

**Limite della ricerca**: in questa sessione la rete non apre né siciliapreziosa.it né balarm.it, e dopo il secondo
rifiuto non ho provato altri siti. Le fonti di oggi le ho quindi lette **solo negli estratti del motore di ricerca**: le
«4 fonti lette davvero» dell'incarico mancano. Il testo di SiciliaPreziosa è quello citato in `games/cavadduzzu/rules.js`
(letto il 19/12 da un'altra sessione). Prima di scrivere un motore nuovo le pagine di §7 vanno aperte.

## 1. Il gioco in tre righe

Si tolgono i quattro cavalli dal mazzo da 40 e si mettono in fila; sette carte coperte segnano la strada. Ognuno sceglie
un cavallo, poi il mazziere scopre le carte: conta il seme, e il cavallo di quel seme avanza di una stazione.
In famiglia nessuno decide niente durante la corsa: si grida. E non si fa una corsa sola: se ne fanno molte di fila.

## 2. Regole e varianti

| Regola | Etichetta | Fonte |
|---|---|---|
| Quattro cavalli tolti, avanza il seme uscito, vince il primo in fondo, più persone sullo stesso cavallo | DOCUMENTATO | SiciliaPreziosa; Balarm; guide sulla «corsa dei cavalli» con le carte napoletane |
| 7 stazioni coperte (o altri segnaposto) | DOCUMENTATO | SiciliaPreziosa; aliceroma, comesigioca (estratti) |
| Colonna di 10 carte | UNA FONTE sicura (Balarm) | con 10 passi nessun cavallo arriva mai (ogni seme ha 9 carte): lo nota anche una delle guide. La nostra scelta di 7 è giusta |
| **Più corse di fila** con lo stesso mazziere, «ciclo di corse stabilito, che generalmente non supera la decina»; ogni volta si rimescola e si rifanno le stazioni | UNA FONTE, forse due (una seconda guida dice «non più di 8-10», ma possono copiarsi) | guide sulla corsa dei cavalli napoletana, non sul Cavadduzzu |
| Un cavallo spetta al mazziere e gli altri non lo possono scegliere | DA VERIFICARE | una guida napoletana; SiciliaPreziosa dice solo «uno spetta al mazziere» |
| Punti al secondo e al terzo arrivato | nessuna fonte | sarebbe una PROPOSTA NOSTRA |
| Che cosa succede se nessuno ha scelto il vincitore | nessuna fonte | DA VERIFICARE |

**Le stazioni che si girano e fanno arretrare un cavallo.**
- Nella corsa dei cavalli **internazionale** (mazzo francese, assi al posto dei cavalli) la regola è DOCUMENTATA, in due
  forme: la carta si gira quando **tutti** i cavalli l'hanno passata (Bayequest, Drink Playground, gamerules.com), oppure
  appena ci arriva **il primo** (Wikipedia, gamblingnerd). Il cavallo di quel seme torna indietro di una stazione; chi è
  ancora alla partenza non arretra (Wikipedia, gamerules.com). Pagat riporta l'arretramento; il momento non l'ho letto.
- Nel **Cavadduzzu siciliano** e nella versione napoletana **non l'ho trovata**: tre ricerche mirate, zero risultati.
- In Desco **non c'è**: le stazioni non si scoprono mai, e il commento di `rules.js` lo dichiara. È corretto così. Se si
  aggiunge è una variante spenta, presentata come «regola della corsa dei cavalli internazionale», mai come siciliana.

## 3. Com'è oggi in Desco

- **TV, scelta**: quattro corsie, 28 dorsi, «I cavalli sono ai nastri di partenza», in basso «Si scelgono i cavalli ·
  mancano 7». Le pedine compaiono accanto al cavallo scelto.
- **TV, corsa**: una carta ogni 3 secondi in alto a sinistra, una riga di telecronaca, il cavallo scivola di un posto.
  Una corsa ha in media 20,4 carte (da 7 a 25): **circa un minuto**, con 1,8 cambi in testa; nel 56% dei casi il secondo
  arriva a una sola stazione. La suspense c'è, ma non viene raccontata.
- **Telefono, corsa**: la copia piccola della TV, «Guarda la corsa: le carte escono da sole», il proprio cavallo fermo e
  una riga. **Il giocatore non fa niente** dal secondo 5 al secondo 65; mezzo schermo è vuoto. L'unica cosa da toccare è
  la faccina in alto.
- **Chi aspetta e chi è fuori**: nessuno è eliminato, ma chi ha il cavallo ultimo lo sa presto e non ha più interesse.
- **Fine**: il foglio copre tutto nell'istante dell'arrivo.

**«Nessuno aveva scelto il vincitore» è accettabile?** Come regola sì (chi non ha scelto quel cavallo non ha vinto), come
finale no, perché non è un caso raro. Se ognuno sceglie a caso succede così spesso:

| Giocatori | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 20 |
|---|---|---|---|---|---|---|---|---|
| Nessun vincitore | 56% | 42% | 32% | 24% | 18% | 10% | 6% | 0,3% |

In una famiglia di 4 una partita su tre finisce con una coppa d'oro e nessuno da festeggiare.

## 4. Problemi, dal più grave

Nessun difetto di privacy (mazzo e stazioni non escono da `view()`) e nessun errore di regole rispetto alla fonte.
La corsa finisce sempre: 29 carte, e ne bastano 25 perché un seme arrivi a 7.

1. **L'arrivo non si vede mai.** Il passo che porta il cavallo al traguardo e il foglio della fine arrivano insieme
   (`tv-arrivo-0.png`, registro della pagina: «Ha vinto il cavallo di bastoni!» e foglio nello stesso fotogramma).
   `ui.js:61` manda un fotogramma solo. La scena «Vince bastoni!» (`ui.js:55`) è codice che non si mostra mai:
   `scena.js:371` non apre scene se c'è già la fine. Anche il lampo del fotofinish resta dietro al foglio.
2. **Coppa e nastro d'oro quando non ha vinto nessuno** (`ui.js:122-123`), con un titolo che è un rimprovero.
3. **Il giocatore non ha niente da fare per un minuto** (`ui.js:93-104`).
4. **Denari e bastoni corrono all'indietro.** I loro cavalli guardano a sinistra, la corsa va a destra
   (`carte-napoletane.js:247, 249` senza `destra: true`; coppe e spade ce l'hanno). Si vede in ogni schermata.
5. **La TV non si legge dal divano.** Il cavallo è largo circa 75 px su 1920, più piccolo dei dorsi messi insieme; 28
   dorsi per 7 stazioni vere (`ui.js:42` li ripete in ogni corsia) riempiono lo schermo di disegni che non servono.
6. **Con 8 giocatori le corsie si rompono**: tre pedine su un cavallo vanno a capo, la corsia di denari cresce e i suoi
   dorsi finiscono sopra quella di coppe (`tv-curri-14.png`; `style.css`, `.cv-tifosi` in 8em). Il gioco dice «fino a
   20»: con 20 non l'ho provato, ma può solo peggiorare.
7. **Telefono, scelta del cavallo**: spade e bastoni sono sotto il bordo (Pixel 7, foto da fermo) e la piccola pista sopra
   è schiacciata, con le corsie una sull'altra e bastoni tagliato.
8. **La telecronaca si ferma sul più bello**: quando un cavallo è a una stazione, `ui.js:32` scrive sempre la stessa
   frase. Nella corsa ripresa «Curri, curri! denari…» è rimasta ferma 15 secondi mentre avanzavano altri cavalli.
9. **Il foglio della fine taglia le righe**: con 4 posti sparisce «Ancora? Decide Anna», con 8 si vedono 5 giocatori
   (`tv.css:86`, difetto comune: D2 di `ux-ui.md`).
10. **«Curri!» e «Mazzo sigillato» stanno sopra le corsie**: le corsie non portano `data-evita`.
11. **L'aiuto dice una cosa vecchia**: «Il capotavola tiene il mazzo e scopre le carte» (`guide.js:678, 684, 695`), ma dal
    20/12 le carte escono da sole. Non si dice nemmeno che chi non sceglie entro 3 minuti riceve un cavallo a caso.
12. **Durata sbagliata nel catalogo**: «da 5 a 10 minuti» (`catalog.js:136`), una corsa dura circa un minuto.
13. **Testi da rivedere**: «denari a una stazione» senza maiuscola e senza articolo dopo il punto esclamativo; «Avanza
    spade» scritto due volte (sotto la carta e nella telecronaca); «Le carte escono da sole» fisso per tutta la corsa.
14. **La classifica della fine è in un ordine che non si spiega**: chi non ha vinto è ordinato per stazione raggiunta
    (`rules.js:92`), ma la riga mostra solo il seme.

Nota sulla prova: con `DURATA=60000` il film dice «si è fermato dopo 24 mosse». È il tetto di tempo, non un blocco: con
110 secondi la partita finisce.

## 5. Proposte

### 1 · Il fotofinish · P0 · S
- **TV**: sull'ultima carta il cavallo attraversa la linea a scacchi e la supera, lampo, scena grande con il cavallo e
  «Vince bastoni!». Dopo 3 secondi il foglio della fine. Se nessuno l'aveva scelto: niente coppa, il cavallo grande con
  il nastro, titolo «Vince bastoni!» e sotto «Nessuno l’aveva scelto. Il più vicino: Anna, seconda». Le righe della
  classifica dicono il posto del cavallo («2º»).
- **Ritmo**: 3 secondi a carta, 4,5 quando un cavallo è a una stazione dal traguardo (`automatica` legge già lo stato).
- **Telefono**: resta sulla corsa per gli stessi 3 secondi, con «Il tuo cavallo ha vinto!» o «Il tuo è arrivato terzo».
- **Regola**: tradizionale, non cambia niente. **Beneficio**: il momento per cui si gioca torna a esistere.
- **File**: `ui.js` (`frames`: un fotogramma con `table.phase = 'partita'` sullo stato già finito, come fanno Briscola e
  Scopa, poi la fine), `rules.js` (ms), `style.css`. **Rischi**: `tempo.test.mjs:204-219` conta 3 secondi a carta.
- **Accettazione**: `frames(prima, fine)` dà due stati, il primo con fase `partita` e almeno 2500 ms; in quel fotogramma
  c'è la scena `cv-vince-*`; con `winners` vuoto `result()` non contiene la coppa; nel film il foglio arriva almeno 2,5 s
  dopo l'ultima carta.

### 2 · Un ippodromo che si legge dal divano · P0 · M
- **TV**: quattro corsie alte uguali; il cavallo è una sagoma grande **senza carta**, rivolta a destra, col colore e il
  simbolo del seme. Le 7 stazioni sono **una fila sola** in cima alla pista, come sul tavolo vero. I tifosi stanno in una
  tribuna a destra: fino a 3 pedine, poi «+4». La telecronaca dice solo fatti nuovi: «Sorpasso di coppe!».
- **Telefono**: nella scelta sparisce la pista e i quattro cavalli stanno in uno schermo; nella corsa il proprio cavallo
  corre su una pista sola, la sua, con gli altri come ombre.
- **Regola**: tradizionale. **Beneficio**: chi guarda capisce chi è in testa in un'occhiata; toglie i problemi 4-8, 10, 13.
- **File**: `ui.js`, `style.css`, una figura in `figurine.js` che riusa `#nap-cavallo` girato (**non** si tocca il mazzo:
  le carte vere restano come sono). **Rischi**: Chromium 94, prove di `arene.test.mjs`.
- **Accettazione**: con 20 giocatori le corsie hanno la stessa altezza e nessuna esce dal panno; il cavallo è alto almeno
  il 12% dello schermo; le stazioni disegnate sono 7; a 360×740 i quattro pulsanti si vedono interi; `data-evita` sulle
  corsie; la telecronaca cambia a ogni carta.

### 3 · Il palio: 3 o 5 corse con la classifica · P1 · M
- **Come va**: opzione «Quante corse?» 1, 3 o 5. Prima di ogni corsa si sceglie di nuovo il cavallo; mazzo e stazioni si
  rifanno. Punti dal posto del cavallo: 3, 2, 1, 0 (a pari stazione, stessi punti). Vince chi ha più punti; se sono pari
  vincono insieme.
- **TV**: tra una corsa e l'altra, 6 secondi di classifica con le pedine che salgono, poi «Seconda corsa». **Telefono**:
  «Scegli il cavallo per la seconda corsa» e i propri punti.
- **Regola**: più corse di fila è tradizione (UNA FONTE, dalla versione napoletana); **i punti di posto sono una PROPOSTA
  NOSTRA**. Quindi di base vale 1 corsa. Consiglio di chiedere a Sergio se mettere 3 come proposta iniziale.
- **Beneficio**: sparisce il finale senza vincitori, ogni posto conta fino all'ultimo, c'è la rivincita dentro la partita.
- **Bilanciamento**: 3 corse sono circa 61 carte, 3 minuti più le scelte. Con «1 punto solo a chi vince» in 4 giocatori si
  finisce pari in testa il 48% delle volte; con 3-2-1-0 il 27%. All'ultima corsa di 3 può ancora vincere chiunque il 71%
  delle volte in 4, il 39% in 8; con 5 corse si scende al 39% e all'8%. **Meglio 3 che 5.**
- **File**: `rules.js` (corsa, punti, numeri del caso nello stato come il Cucù, passaggio automatico), `ui.js`,
  `guide.js`, `prove.js`, `catalog.js` (durata), prove, `testi/`. **Rischi**: il controllo del mazzo sigillato deve
  rifare tutte le corse; chi si scollega tra due corse riceve un cavallo a caso (`aTempoTutti` c'è già).
- **Accettazione**: con 1 corsa il rigioco è identico a oggi; 300 tornei finiscono; la somma dei punti segue i posti;
  tra una corsa e l'altra nessuna carta della corsa nuova sta nella vista.

### 4 · Le stazioni che si girano · P1 (con la 3) · M
- **Come va**: quando tutti e quattro i cavalli hanno raggiunto una stazione, la sua carta si gira: il cavallo di quel seme
  torna indietro di uno. Ogni stazione si gira una volta.
- **TV**: la corsa si ferma, la carta in cima alla pista si gira grande, «Indietro spade!», il cavallo rincula. **Telefono**:
  se è il tuo, «Il tuo cavallo torna indietro di una stazione».
- **Regola**: VARIANTE della corsa dei cavalli internazionale, spenta di base e dichiarata; non è documentata in Sicilia.
- **Bilanciamento**: si girano in media 2,8 stazioni; le carte passano da 20,4 a 21,5; i cambi in testa da 1,8 a 2,0. È un
  brivido, non una rivoluzione: colpisce anche chi è ultimo. La forma «appena arriva il primo» ne gira 6 e allunga di
  più: la sconsiglio. **La corsa finisce ancora sempre** entro le 29 carte: per non arrivare un seme deve avere almeno
  2 carte tra le stazioni, e con 7 stazioni non può succedere a tutti e quattro.
- **File**: `rules.js`, `ui.js`, `guide.js`, prove; serve la fila unica della proposta 2. **Rischi**: `view()` deve dare
  solo le stazioni già girate (prova di privacy).
- **Accettazione**: spenta, tutto come oggi; accesa, 10.000 corse finiscono senza rimescolare; un cavallo non scende sotto
  la partenza; una stazione coperta non compare mai nella vista.

### 5 · «Curri!»: il tifo dal telefono · P1 · M
- **TV**: quando si tifa per un cavallo, i suoi tifosi saltano e la tribuna si accende; all'arrivo «La tribuna più calda:
  coppe». **Telefono**: durante la corsa, metà schermo è un pulsante grande «Curri!» col proprio cavallo, che a ogni tocco
  scalpita; all'ultima stazione il pulsante batte e il telefono vibra (non con «Silenzioso»).
- **Regola**: PROPOSTA NOSTRA che non tocca le regole: è un applauso. **L'aiuto deve dire che il tifo non fa correre il
  cavallo**: si vede e basta. È il corrispettivo di gridare al tavolo.
- **Beneficio**: tutti hanno le mani occupate per il minuto della corsa, anche in 20 e anche chi ha il cavallo ultimo.
- **File**: `ui.js`, `style.css`, `services/table/src/table.js` (il canale delle reazioni, che ha già un limite di una ogni
  1,5 s), `nuvolette.js`. **Rischi**: 20 persone che toccano: i tocchi si contano sul telefono e se ne manda al più uno
  ogni 1,5 s; se il capotavola spegne le reazioni, resta solo l'effetto sul telefono.
- **Accettazione**: il tifo non cambia `match.state()` né il registro delle mosse; i messaggi non superano il limite; con
  «meno movimento» niente salti.

### 6 · Il cambio di cavallo · P3, dopo aver provato le altre · M
- **Come va**: la prima volta che un cavallo arriva alla quarta stazione la corsa si ferma 8 secondi. Chi vuole cambia
  cavallo una volta sola, ma perde un punto. Vale solo nel palio. PROPOSTA NOSTRA, ispirata a Camel Up (chi si sbilancia
  presto prende di più; estratti delle regole), spenta di base.
- **Beneficio**: l'unica decisione vera del gioco. **Bilanciamento**: a quel punto chi è in testa vince il 48% delle volte.
  Restare vale in media 2,35 punti se si è in testa, 1,84 a una stazione, 1,53 a due, 1,19 a tre; passare al primo vale
  1,35. Quindi conviene solo a chi è molto indietro: salva l'interesse di chi è spacciato, ma per gli altri non è una
  scelta. **Rischio**: ferma la corsa e allontana dal gioco siciliano. Per questo è ultima.
- **File**: `rules.js`, `ui.js`, `bot.js`. **Accettazione**: un cambio a testa; a tempo scaduto si resta sul proprio.

**Scartate**: un cavallo diverso a testa quando si è in 4 (toglierebbe i finali vuoti, ma la fonte ammette lo stesso
cavallo per più persone); far correre il cavallo con i tocchi (cambia la regola e premia chi ha le dita veloci).

## 6. La sola cosa da fare se se ne può fare una

**La proposta 1, il fotofinish.** Una corsa di cavalli di cui non si vede l'arrivo non è una corsa. Costa poco, non
tocca le regole e corregge anche il finale senza vincitori. Se si può fare un passo in più: la 2, poi il palio (3).

## 7. Fonti (nessuna aperta oggi; «estratto» = letta solo nei risultati di ricerca)

- https://www.siciliapreziosa.it/curiosita/come-si-gioca-a-cavadduzzu-gioco-di-carte-siciliano/ (testo citato in `rules.js`, 19/12; oggi estratto)
- https://www.balarm.it/news/ti-vitti-cucu-sette-e-mezzo-e-cavadduzzo-in-sicilia-se-non-giochi-a-carte-non-e-natale-133656 (estratto; 10 carte)
- https://aliceroma.it/come-giocare-alla-corsa-dei-cavalli-con-le-carte-napoletane · https://si-mo.it/come-si-gioca-alla-corsa-dei-cavalli-con-le-carte ·
  https://comesigioca.net/corsa-dei-cavalli-con-le-carte-napoletane-come-si-gioca-regole-e-consigli · https://xoomer.virgilio.it/giocolab/Carte/Corsa-Cavalli.htm
  (estratti letti insieme: il motore non dice quale frase viene da quale guida; ciclo di corse, mazziere fisso, stazioni rifatte)
- https://en.wikipedia.org/wiki/Horserace_(drinking_game) · https://www.pagat.com/race/horse_race.html · https://gamerules.com/rules/horserace-drinking-game/ ·
  https://www.bayequest.com/horse-racing-game-rules/ · https://drinkplayground.com/horse-race-drinking-game/ ·
  https://www.gamblingnerd.com/blog/how-to-play-horse-race-the-card-game/ (estratti; la carta che si gira e fa arretrare)
- https://officialgamerules.org/game-rules/camel-up/ (estratto; solo per l'idea del tempo della scelta)

## Realizzato (22/12/2026)

**Che cosa c'è adesso**
- **CAV-1, l'arrivo**: ogni arrivo è un fotogramma suo (`frames`, 3,2 secondi). Il cavallo passa il traguardo, le altre
  corsie si spengono, in alto si legge «Vince Bastoni!» e chi l'aveva scelto; dopo viene il foglio della fine. Se nessuno
  aveva scelto quel cavallo non ci sono coppa né nastro e si legge chi ci è andato più vicino.
- **CAV-2, la TV**: quattro cavalli disegnati da zero (`games/cavadduzzu/cavalli.js`), tutti verso destra, diversi per
  mantello, ornamento della testa, gualdrappa e seme. Una fila sola di 7 stazioni, quattro corsie alte uguali, al più
  quattro segni per corsia anche in 20 (tre pedine e «+4»), una frase nuova a ogni carta. Le corsie portano `data-evita`.
- **CAV-4, «Curri!»**: pulsante grande sul telefono. I tocchi si contano lì; parte al più una mossa per carta scoperta e
  mai a meno di 2 secondi dalla precedente, con dentro il numero dei tocchi (da 1 a 9). Sulla TV si accende la folla dietro al
  cavallo e saltano le pedine di chi tifa. Sotto il pulsante c'è scritto che il tifo non fa correre il cavallo.
- **CAV-3, il palio**: opzione `corse` (1 o 3, base 1). Si sceglie a ogni corsa, 3-2-1-0 punti dichiarati «regola di
  Desco», classifica di 6 secondi fra una corsa e l'altra, pari merito vincono insieme.
- **CAV-5, le stazioni**: opzione `stazioni` (ferme o girate, base ferme), presentata come regola della corsa dei cavalli
  internazionale. 10.000 corse simulate finiscono tutte senza rimescolare.
- **Telefono**: i quattro cavalli da scegliere entrano interi a 360×640; con la TV accesa c'è una pista sola, la propria.
- **Testi**: guida corretta (le carte escono da sole, chi non sceglie in 3 minuti riceve un cavallo a caso, palio,
  stazioni, «Curri!»), giro di prova, durata nel catalogo da 5-10 a 2-5 minuti.
- Il lampo dell'arena (`arene.css`, solo l'ippodromo) parte dopo il passaggio ed è più breve e meno forte.

**Il peso di «Curri!» sul registro delle mosse** (200 partite simulate in 20, con tutti che tifano a ogni carta): da 1 KB
a 15 KB per una corsa (al massimo 18), da 3 KB a 45 KB per il palio (al massimo 52). In 4 persone, a proporzione, circa un quinto.
Pesa di più il resto: ogni tifo è un salvataggio del tavolo (conta nel limite giornaliero di Cloudflare) e un invio a
tutti gli schermi. In 20, se tifano tutti a ogni carta, sono circa 410 salvataggi a corsa invece di circa 40.

**Che cosa non è stato fatto, e perché**
- CAV-6 (cambio di cavallo): respinta in `decisioni.md`.
- I computer scelgono un cavallo ma non tifano.
- I punti del palio non stanno nella barra del telefono (accorciavano il titolo a 360 px): si leggono nella scelta e
  nella classifica.
- La stessa frase può tornare due volte di fila solo se si girano due stazioni dello stesso seme una dopo l'altra.

**Che cosa non è verificato**
- Niente telefono, iPhone o TV veri, e nessuna partita intera nel browser: solo foto delle viste in Chromium e prove
  automatiche. Il movimento (galoppo, folla, arrivo) non è stato visto in un filmato.
- Con 20 persone vere che tifano insieme non è stato misurato il traffico.
- Un «Curri!» toccato nell'istante in cui esce l'ultima carta può dare un avviso sul telefono (la corsa è finita).
- Le fonti di §7 restano lette solo negli estratti.
