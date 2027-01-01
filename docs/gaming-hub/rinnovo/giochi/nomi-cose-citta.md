# Nomi, cose, città · rapporto dello specialista (22/12/2026)

Codice letto a `7291d71`. Visto con due film: quello di partenza e uno mio in 4, con parole vere scritte nei campi.

## 1. Il gioco e come si gioca davvero

Esce una lettera e ognuno scrive di nascosto una parola per ogni categoria. Il primo che ha riempito tutto dice «Stop!»
e conta ad alta voce, mentre gli altri scrivono di corsa le ultime parole. Poi ognuno legge le sue: si ride, si discute
(«Nutria è un animale?») e si contano i punti. **I momenti belli sono due: il conto e la lettura.** Desco oggi salta il
primo e mostra il secondo come una tabella già compilata.

## 2. Regole e varianti

**Limite della ricerca**: in questa sessione i siti non si aprono (la rete blocca it.wikipedia.org, nostrofiglio.it e
de.wikibooks.org). Le regole vengono dagli **estratti del motore di ricerca**, non dalle pagine intere: le «almeno 4
fonti lette davvero» dell'incarico non ci sono. «DOCUMENTATO» vuol dire due fonti concordi negli estratti. Per
Wikipedia c'è anche la rilettura del 18/12 in `docs/qa/audit-giochi/feste.md`.

| Regola | Etichetta | Oggi in Desco |
|---|---|---|
| Si escludono le lettere difficili: H J K Q W X Y Z (F1), «come H, Q e Z» (F2) | DOCUMENTATO, elenco variabile | uguale a F1 |
| Uno recita l'alfabeto a mente e un altro lo ferma (F3, F5) | DOCUMENTATO | manca (la lettera appare) |
| Chi finisce fa partire un conto: 20-30 secondi (F1, F4), 10-20 secondi (F2) | DOCUMENTATO | **manca** |
| Allo stop ci si ferma subito (F3; F6 lo dà come possibilità) | DOCUMENTATO, variante | è l'unica che c'è |
| Il primo conta fino a 10 o 15 secondi | DA VERIFICARE (visto in un estratto senza capire da quale sito) | manca |
| Punti 20 / 10 / 5 / 0 (F1, F2, F4, F5, F6) | DOCUMENTATO | uguale |
| Solo 10 / 5 / 0 (F3); 2 / 1 (F2) | UNA FONTE l'una | non serve |
| Parole dubbie: si usa il dizionario o il telefono (F2, F7); si decide prima che cosa è ammesso, in tanti un arbitro (F6) | DOCUMENTATO (il dizionario) | voto «non vale», scelta nostra |
| Categorie: nomi, cose, città, animali, **frutta e verdura**, mestieri, colori (F2) | UNA FONTE per «e verdura»; le altre sono anche in F1 | «Frutta» da sola |
| Categorie di Natale: idea regalo, tipo di biscotto, canzone (F8); addobbi, canzoni, regali non graditi (F9) | DOCUMENTATO **in Germania** | mancano |
| Una tradizione italiana di categorie di Natale | nessuna fonte trovata: non va detto che esiste | – |

Il voto con la maggioranza è documentato in un gioco in scatola con lo stesso meccanismo (F10): votano tutti, anche chi
ha scritto la parola; in parità il suo voto si toglie.

**Da chi imparare una meccanica** (mai nomi, grafica o testi): F11, gioco online: ogni parola nasce valida, si tocca
quella da togliere, decide la maggioranza. F12, gioco da salotto con la TV: le risposte si votano senza sapere di chi
sono, e nessuno vota la propria. F10: la contestazione è un momento del gioco, non un'impostazione.

## 3. Com'è oggi

- **TV, si scrive**: lettera molto grande, cinque categorie piccole a fianco, un riquadro a testa con i pallini delle
  parole scritte. Un terzo del panno è vuoto. Per uno o due minuti non succede altro.
- **TV, stop**: la fase «consegna» dura un attimo, perché i telefoni consegnano da soli. La targa «Stop!» esce quando ci
  sono già le parole, **e le copre**.
- **TV, confronto**: tutte le parole insieme, già in ordine di punti. Prima di leggere la parola si sa già quanto vale.
- **Telefono, si scrive**: chiaro, un campo per categoria, «Finito». Funziona bene.
- **Telefono, confronto**: la stessa tabella nello stesso istante, quindi nessuno guarda la TV. In 4, mezzo schermo è vuoto.
- **Chi aspetta**: chi non sa altre parole guarda i pallini. Nel confronto solo il capotavola ha un pulsante: 25 tocchi
  «Avanti» in una partita normale (5 manche per 5 categorie). Nessuno viene eliminato.
- **Perché nelle schermate di partenza c'è solo la lettera**: la prova automatica non scrive nei campi e tocca «Avanti»
  cinque volte di fila. Il confronto c'è, ma il film non lo ha mai mostrato.

## 4. Problemi, in ordine di gravità

**Regole**

1. **La lettera da sola vale come parola.** `completa()` e `giudica()` (`rules.js:85` e `:64`) guardano solo l'iniziale.
   Provato: Bruno scrive «N» in tutti i campi, tocca «Finito», chiude la manche a tutti e **la vince con 50
   punti**; il voto gli toglie una categoria su cinque. È la mossa più forte del gioco.
2. **Manca il conto finale.** Chi stava scrivendo perde la parola a metà: nel film Anna consegna «Niraf», che prende pure
   10 punti. Dichiarato in testa a `rules.js`, ma il motivo («il motore non ha un orologio») non vale più: dal 20/12
   c'è `rules.automatica`.
3. **Chi vota ci guadagna.** Un «non vale» toglie i punti all'altro e può portare i tuoi da 10 a 20. **In due basta il voto
   dell'avversario**, senza appello (provato: 20 a 0).
4. **La stessa parola scritta da due su tre giocatori cade con un voto solo** (provato): resta un solo votante, che
   annulla entrambe e va a 20.
5. **Chi è sparito conta nella maggioranza** (`rules.js:70`, `s.n - autori`): in tre, se uno è scollegato, nessuna parola
   si può più annullare.
6. **«Finito» vuole tutte le categorie piene.** Con «Frutta» e la E o la I è quasi impossibile (giudizio nostro): la
   manche non finisce mai e può fermarla solo il capotavola. La fonte vuole categorie «con parole per quasi ogni lettera».
7. **Singolare e plurale, o un errore di battitura, sono parole diverse**: «mela» e «mele» prendono 10 e 10. Il tavolo può
   dire «non vale», ma non «è la stessa».
8. **Se nessuno fa punti vincono tutti** (`rules.js`, `status`). Già nell'audit del 18/12.

**Privacy**: nessun difetto durante la partita. Prima del confronto né la TV né gli altri ricevono le parole, e le prove
lo controllano. Nel database va solo il numero delle mosse, non le parole (`services/api/src/partite.js:116`). Una nota:
a partita finita la prova del mazzo manda a tutti i telefoni il registro completo, **comprese le parole scritte e poi
cancellate**. È coerente con G13, ma qui sono frasi di una persona e non carte: decide Sergio.

**Interfaccia**

9. **«Stop!» copre la parola di chi sta in mezzo** (TV, circa mezzo secondo dopo lo stop). Manca una pausa.
10. **Nessuna suspense nella lettura**: parola, autore e punti escono insieme; TV e telefono dicono la stessa cosa.
11. **Le schede si spostano quando un voto cambia l'esito** (`ordineEsito`): si legge una parola e scappa via.
12. **«Non vale» esce tra il titolo e le schede**, non sulla scheda di chi l'ha scritta come dice il commento in `ui.js`.
13. **Due numeri gialli uguali nella stessa scheda** («10» e «+10»): non si capisce quale sia il totale.
14. **«Finito» è acceso anche con i campi vuoti**; il rifiuto arriva in un avviso che spinge giù tutta la pagina.
15. **I pallini contano anche le parole con l'iniziale sbagliata** (`view.scritte`): sulla TV uno sembra a 5 su 5.
16. **La parola che si sta scrivendo si salva solo uscendo dal campo**: se lo schermo si spegne prima, è persa.
17. **`tools/e2e/hub-giochi.mjs` non scrive mai parole**: la fase migliore del gioco non è coperta dalle schermate.

## 5. Proposte, in ordine

### 1 · Il conto finale, e una parola vera per dire «Finito» · P0 · M
- **TV**: «Stop! Ha finito Bruno», poi un numero enorme che scende da 20 a 0, con la lettera accanto. I pallini degli
  altri si riempiono sotto gli occhi di tutti. Negli ultimi 5 secondi il numero si gonfia una volta a secondo.
- **Telefono**: chi scrive vede i secondi sopra i campi e continua; a zero le parole partono da sole. Chi ha finito vede
  le proprie parole e «Aspetta gli altri». Se hanno consegnato tutti, il conto si chiude prima.
- **Regola**: tradizionale. Opzione «Quando uno finisce»: 20 secondi (predefinita, è in F1 e in F2), 10, 30, «Stop
  subito» (F3). Una parola vale solo con **almeno 2 lettere** (controllo nostro sulla forma).
- **Come**: `automatica` chiude la consegna dopo i secondi scelti più 2 di margine; il conto è locale a ogni schermo,
  come in `games/mimi/orologio.js`. Attenzione a due trappole di `services/table/src/table.js`:
  `puntaAutomatica` **tiene la vecchia scadenza se posto e tipo di mossa sono gli stessi**, quindi il conto e la lettura
  non possono usare tutti e due «avanti» (servono tipi diversi); con il ritmo «calmo» il tavolo raddoppia i tempi e il
  conto sullo schermo deve fare lo stesso.
- **File**: `rules.js`, `ui.js`, `style.css`, `games/guide.js`, `games/prove.js`, prove, `testi/`.
- **Rischi**: orologi diversi di qualche decimo; fa fede il tavolo. Chi si ricollega vede il conto ripartire da capo.
- **Bilanciamento**: chi finisce primo perde un po' di vantaggio, chi è lento (bambini, nonni) resta in gioco.
- **Si accetta se**: con «N» in un campo «Finito» è rifiutato e la parola vale 0; dopo «finito» gli altri scrivono
  ancora; a tempo scaduto si apre il confronto senza tocchi e ogni parola già salvata c'è; durante il conto nessuna
  vista ha le parole degli altri; con «Stop subito» tutto resta come oggi; la targa non sta mai sopra una parola.

### 2 · La lettura in scena sulla TV · P0 · M
- **TV**: una categoria alla volta, e dentro la categoria **una parola alla volta, enorme**, con la pedina di chi l'ha
  scritta. Restano sulla lavagna. **Le parole uguali diventano una scheda sola** con due o più pedine: «Uguali!». Solo
  quando si sono viste tutte escono i punti. L'ordine è quello dei posti e non cambia più; prima le parole, poi i vuoti.
- **Telefono**: durante la lettura «Guarda la TV» e la tua parola grande; poi le righe da contestare. Senza TV (a
  distanza) le parole escono sul telefono con lo stesso passo.
- **Va avanti da sola**: circa 1,5 secondi a parola (0,7 oltre gli 8 giocatori), poi 6 secondi per contestare. Il
  capotavola tiene «Avanti» per accorciare. In 20 si raggruppano prima le uguali.
- **Regola**: tradizionale nel contenuto (si leggono le parole e si confrontano); il passo è nostro.
- **File**: `ui.js`, `style.css`, `rules.js` (`automatica`, `pausa`), prove. **Rischio**: la noia. Tetto: 15 secondi a
  categoria senza contestazioni. **Beneficio**: è il momento da ridere tutti insieme e dà un motivo per guardare la TV.
- **Si accetta se**: due parole uguali stanno in una scheda sola con due pedine; i punti non ci sono prima dell'ultima
  parola; un voto non sposta le schede; una partita di 5 categorie va dal primo confronto alla lettera dopo senza tocchi.

### 3 · «Contestata!»: la parola va in tribunale · P1 · M
- **Telefono**: tocchi la parola di un altro. Da quel momento tutti hanno due pulsanti grandi, «Vale» e «Non vale», per 12
  secondi. Chi l'ha scritta legge «Difendila a voce!».
- **TV**: la parola enorme, «Vale?», le pedine che si mettono da una parte o dall'altra, poi «Vale!» o «Non vale».
- **Regola**: proposta nostra (le fonti italiane dicono solo di guardare il dizionario). Sostituisce il voto di oggi, che
  è già nostro. Decide la maggioranza di **chi ha votato**, quindi chi è sparito non blocca più. **In parità la parola
  vale.** Chi l'ha scritta non vota. **Con un solo votante** (in due, o in tre con due parole uguali) il suo «no» apre la
  domanda a chi l'ha scritta: «La togli o la tieni?». Una contestazione per parola.
- In più, tra i pulsanti: «È la stessa» per unire «mela» e «mele», con la stessa maggioranza.
- **File**: `rules.js` (fase nuova, voti), `ui.js`, `style.css`, prove, guida. **Rischi**: troppe contestazioni; se servisse,
  un limite di 3 a testa per manche. Da provare con persone vere.
- **Si accetta se**: in due un «no» da solo non annulla; un pari lascia valida la parola; un posto scollegato non cambia
  l'esito; nessun posto vota due volte; i punti si rifanno dopo il verdetto.

### 4 · Mentre si scrive: suspense sulla TV e nessuna manche bloccata · P1 · S/M
- **TV**: la lettera esce con l'alfabeto che scorre sulla lavagna e si ferma (3 secondi, uguale per tutti: viene dalla
  recita dell'alfabeto a mente). Sotto, i pallini più grandi. A una parola dalla fine: «A Bruno ne manca una!».
- **Telefono**: con un campo vuoto il pulsante non è «Finito» ma **«Non so altro»**: sei a posto, puoi ancora cambiare
  idea. Quando sono a posto tutti, la manche si chiude da sola.
- **«Frutta» diventa «Frutta e verdura»** (F2): si gioca con più lettere e il cambio è di una riga.
- **Regola**: tradizionali la lettera e la categoria; «Non so altro» è un aiuto nostro che non tocca i punti.
- **File**: `rules.js`, `ui.js`, `style.css`, prove. **Rischio**: «Non so altro» fa capire chi è in difficoltà; al tavolo si vede lo stesso.
- **Si accetta se**: con tutti su «Non so altro» si passa al confronto; il pallino di una parola con l'iniziale sbagliata
  non si accende; la lettera non è nella pagina prima che la scena la mostri a tutti.

### 5 · Le categorie di Natale · P1 · S
- Un quarto valore dell'opzione categorie, **spento**: **Nomi · Città · In tavola a Natale · Regali · Il regalo che nessuno vuole**.
- **Regola**: proposta nostra, sul modello di versioni natalizie tedesche. Non si presenta come tradizione italiana.
- Scelte larghe: si trova una parola con quasi ogni lettera e l'ultima fa ridere da sola. Scartate «Canzoni di Natale» e
  «Film di Natale»: troppo strette per una lettera a caso, e ci si blocca sugli articoli dei titoli.
- **File**: `rules.js` (`CATEGORIE`, `ELENCO`), guida, `testi/`, prove. I nomi lunghi vanno provati sul telefono da 320 px.
- **Si accetta se**: con l'opzione spenta le categorie sono quelle di oggi; le etichette stanno intere su TV e telefono.

### 6 · La parola della manche · P2 · S/M
- A fine manche ognuno sceglie sul telefono la parola più bella o più buffa, non la propria. Sulla TV esce enorme con la
  pedina e una stella; a fine partita si rivedono le parole con la stella.
- **Regola**: proposta nostra, **opzione spenta, zero punti**. Dà qualcosa da vincere anche a chi è ultimo.
- **Rischio**: allunga la manche di circa 12 secondi. In due non c'è. **Si accetta se**: i punti con e senza sono identici.

### Correzioni piccole, da fare insieme alla 1 e alla 2
«+10» più grande e totale spento accanto al nome (13) · nessun vincitore se tutti hanno zero, regola comune con il Quiz
(8) · parole salvate anche mentre si scrive, ogni 2 secondi (16) · la prova del gioco che riempie i campi (17).

**Aggiornamento dell'1/1/2027**: il controllo delle parole ora c'è (G42, `services/parole/LEGGIMI.md`). I tre motivi per cui era
stato scartato si superano così: gli elenchi stanno solo sul server, e una parola che manca non si annulla ma va al voto.

**Scartate**: dizionario automatico (pesante, sbaglia sui dialetti e toglie la discussione; superato, vedi sopra); voce che legge le parole;
giocatore del computer (inventerebbe parole da un elenco nostro); punti in più per le parole rare.

## 6. La sola cosa da fare

**Il conto finale (proposta 1), con la parola di almeno 2 lettere.** È la regola che manca, crea il momento più teso
della partita, dà alla TV qualcosa da mostrare e chiude la falla con cui oggi si vince scrivendo «N».
Se se ne possono fare due, la seconda è la lettura in scena.

## 7. Fonti (consultate con gli estratti del motore di ricerca, 22/12/2026)

- F1 https://it.wikipedia.org/wiki/Nomi,_cose,_città · F2 https://www.nostrofiglio.it/giochi/nomi-cose-citta e, nello stesso
  estratto, https://portalebambini.it/giochi-carta-penna/ e https://www.filastrocche.it/contenuti/nomi-cose-e-citta/
  (l'estratto non dice sempre quale dei tre: da rileggere)
- F3 https://www.giochidatavola.net/blog/nomi-citta-cose-il-classico-gioco-di-parole-e-i-suoi-fratelli-moderni/
- F4 https://www.nomicosecitta.net/regole/ (testo quasi uguale a F1: forse non è indipendente)
- F5 https://de.wikibooks.org/wiki/Spiele:_Stadt-Land-Fluss · F6 https://de.wikipedia.org/wiki/Stadt,_Land,_Fluss
- F7 https://fcjohndoe.com/come-si-gioca-a-nomi-cose-città/
- F8 https://www.stuttgarter-zeitung.de/wissen/stadt-land-fluss-kategorien-mhsd-79032148.html
- F9 https://www.baer.bayern.de/imperia/md/content/stmas/baer/familie/stadt_land_weihnachtsbaer_v_weiss.pdf
- F10 https://www.geekyhobbies.com/scattergories-rules/ e https://en.wikipedia.org/wiki/Scattergories
- F11 https://medium.com/gartic/inside-stopots-how-the-score-and-validation-systems-work-e4ce60ea92e8
- F12 https://jackboxgames.com/quiplash e https://www.giantbomb.com/quiplash/3030-50183/

**Non verificato**: partite in più di 4 nel browser (in 8 e in 20 ho letto solo il CSS), telefoni e TV veri, il divertimento
con persone vere, i secondi proposti per lettura e voto.

## Realizzato (22/12/2026)

**Regole.** NOM-1: chi scrive tutto dice «Finito» e parte il conto; gli altri scrivono ancora. Se sono tutti a posto si
chiude prima. Una parola vale da 2 lettere in su: la lettera sola non riempie la tacca, non fa dire «Finito» e vale 0.
NOM-4: «Non so altro» (mossa `basta`), anche per tutti: si va alla lettura senza capotavola; chi riscrive torna in gioco.
NOM-3: si contesta una parola già letta, una volta sola. Vota chi non l'ha scritta, decide la maggioranza di chi ha votato
entro 12 secondi, in parità la parola resta. Se il voto è uno solo ed è contrario (in due è sempre così) decide chi l'ha
scritta; chi tace la tiene. «È la stessa» si propone solo tra parole con una lettera di differenza. Tutti a zero: patta
senza vincitori. I punti (20, 10, 5, 0) non cambiano.

**Tempi**, tutti del tavolo (`automatica`, una chiave per passo, `conPersone`): alfabeto 3 s (5,5 alla prima manche, perché
la TV presenta il gioco), conto 20 s, lettura 2,5–2,9 s, punti 4,2 s, voto 12 s, classifica 5 s. Il confronto di una manche
sta sempre sotto 90 s senza contestazioni: con 8 persone, 5 categorie e parole tutte diverse se ne leggono 2 alla volta;
in 20 di più. Chiunque può toccare «Avanti»; due tocchi insieme non saltano un passo.

**Opzioni.** «Quando uno finisce?» 20 secondi (di base), 10, 30, «Stop subito». «Quali categorie?» 3, 5, 7 o di Natale
(NOM-5: nomi, città, in tavola a Natale, regali, il regalo che nessuno vuole), spenta di base e mai detta tradizione.
«Frutta» è diventata «Frutta e verdura».

**TV.** L'alfabeto che corre, la lettera e chi scrive (la tacca si riempie solo con una parola buona), «A Bruno ne manca
una!», il conto enorme, la categoria da sola, una parola enorme con chi l'ha scritta e «Uguali!», le schede con i punti
che un voto non sposta, le pedine di qua e di là, il verdetto, la classifica. Da 2 a 20 persone.

**Telefono.** Campi aperti anche nel conto, con i secondi; poi le parole con «Contesta», il voto, «Difendila a voce!».
La parola si salva quando ci si ferma 1,2 s (al più ogni 4), quando lo schermo si spegne e poco prima che il conto finisca.

**Privacy.** Lettera assente da ogni vista finché corre l'alfabeto; parole non ancora lette, e quante sono, mai in una vista;
i punti escono dopo l'ultima parola. Le partite già cominciate vanno avanti (prova apposta).

**Guida e giro di prova** riscritti (voci del gioco in `games/guide.js` e `games/prove.js`).

**Non fatto.** NOM-6 (rimandata). `tools/e2e/hub-giochi.mjs` non riempie ancora i campi (difetto 17) e
`tools/qa/audit-giochi/feste.mjs` gioca con le mosse di prima (`segna`): sono file comuni. `testi/` da estrarre di nuovo.

**Provato.** 40 prove del gioco; una partita vera in Chromium (TV e 3 telefoni, server vero): scrivendo mentre gli altri
muovono il campo non perde né fuoco né cursore, dopo una ricarica la parola c'è, i 4 schermi segnano lo stesso secondo,
gli ultimi tasti a un secondo dalla fine entrano, dalla lettura alla lettera dopo nessuno tocca niente. Foto a 2, 4, 5, 8,
11 e 20 posti, telefoni da 320, 360 e 390 px, computer.

**Non verificato.** iPhone e Android veri (la tastiera che copre i campi, il correttore), TV vere e Chromium 94, più di 3
telefoni veri insieme, quanto dura una partita con persone vere, se 12 secondi di voto e 2,9 di lettura sono giusti.
