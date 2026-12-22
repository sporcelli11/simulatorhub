# Mimi · rapporto dello specialista (22/12/2026)

**Prima di tutto: oggi il turno dei Mimi non finisce.** A 0:00 il telefono del mimo tocca un pulsante che l'app scambia
per un'altra cosa. Se chi mima è il capotavola, e nella prima partita il primo mimo è sempre lui, la partita resta ferma
al turno 1 (§4, difetto 1). Va corretto prima di ogni novità.

## 1. Il gioco

Uno mima senza parlare e la sua squadra deve indovinare entro il tempo. Una parola indovinata vale un punto, poi mima
l'altra squadra. In famiglia si gioca in piedi, davanti al divano: il divertimento è guardare chi mima, non lo schermo.
Il telefono dà la parola e poi deve sparire; la TV fa da orologio, tabellone e pubblico.

## 2. Regole e varianti

**Limite di questa ricerca.** La rete della sessione rifiuta i siti esterni (Wikipedia, Focus Junior, Scouts e altri):
nessuna pagina è stata aperta. Ho letto solo gli **estratti** che la ricerca web riporta. Le etichette valgono con questo
limite: prima di scrivere una regola nella guida la pagina va riletta. Le «4 fonti lette davvero» richieste
dall'incarico **non ci sono**.

| Regola | Etichetta | Fonti (§7) |
|---|---|---|
| Due squadre, si mima senza parlare, tempo, 1 punto a parola, turni alternati finché hanno mimato tutti | DOCUMENTATO | 1, 2, 3 |
| Vietato parlare e scrivere lettere in aria | DOCUMENTATO | 1, 2, 3 |
| Vietato usare o indicare oggetti | DOCUMENTATO | 3 e una tra 2 e 4 |
| Più parole in un turno («corretto» e subito la prossima), 60 secondi, la parola saltata vale 0 | UNA FONTE italiana (finora era «uso di casa») | 1 |
| Furto: se la squadra non indovina, l'altra ha un solo tentativo per prendere il punto | UNA FONTE come variante, non come regola classica; la stessa idea c'è in giochi vicini | 5 |
| Gli avversari scrivono le parole e tengono il tempo | DOCUMENTATO | 3, 6 |
| Senza squadre: chi indovina e chi mima prendono punti tutti e due | DOCUMENTATO; i punti cambiano (1 o 2 a testa) | 2, 7, 8 |
| Due mimi insieme, uno per squadra, stessa parola: punto alla prima squadra che indovina | UNA FONTE | 4 |
| Pari: si fa uno spareggio | UNA FONTE; non dice come | 1 |
| Tutta la squadra mima e uno solo indovina | DOCUMENTATO, ma è un gioco in commercio | 9 |
| Tre manche con le stesse parole (descrivi, una parola sola, mima) | DOCUMENTATO, ma è un altro gioco | 10 |
| Manche di soli suoni | UNA FONTE, come aggiunta a quel gioco | 10 |
| Numeri dispari a squadre | nessuna fonte trovata: la soluzione di Desco è nostra | |
| Film, proverbi e personaggi come soggetti | DOCUMENTATO | 1, 2 |

**Titoli di film.** L'art. 100 della legge 633/1941 vieta di riprodurre il titolo di un'opera su un'altra opera se la
identifica; scopo, dice un commento, è evitare la confusione (11). Se valga per una parola da mimare: DA VERIFICARE CON
UN LEGALE. Resta la regola di oggi: nessun titolo di film, canzone o programma. Al loro posto vanno bene i
proverbi e le fiabe antiche (Cappuccetto Rosso, Cenerentola, Il gatto con gli stivali), con parole nostre e senza
le figure dei film. Anche i titoli di opere antiche si controllano uno per uno come marchi.

## 3. Com'è oggi

Schermate di partenza, un film nuovo e una partita in cinque con tutti i telefoni (TV 1920×1080, Chromium).

- **TV prima del «Via»**: pedina, «Mima Anna», «per i Gialli». Funziona, si legge da lontano.
- **TV durante il turno**: tempo grande, parole indovinate, passi, fino a 6 pillole più «e altre 11», nomi delle
  squadre, frase in basso. Troppe scritte piccole nel momento in cui si dovrebbe guardare Anna.
- **Telefono del mimo**: la parola enorme, «Passo» e «Indovinata». È la schermata migliore del gioco.
- **Telefono di chi indovina**: «Mima Anna · Indovini tu» in piccolo; circa metà schermo è vuota.
- **Telefono degli avversari**: «Indovinano loro», in grigio, e il vuoto sotto. Per metà della partita non fanno niente.
- **Allo scadere** (visto solo togliendo il difetto 1): «Tempo!» e «3 parole», poi il prossimo mimo. La parola rimasta
  in mano non si scopre mai, ed è la prima cosa che chiede una stanza vera: «Ma che cos'era?».
- Nessuno è mai eliminato. Il problema è chi aspetta.

## 4. Problemi, dal più grave

1. **BLOCCANTE · il turno non si chiude a 0:00.** Il pulsante nascosto dei Mimi è `data-act="tempo"`
   (`games/mimi/ui.js:141`). `apps/hub/src/main.js:851` ha `case 'tempo'` per il «tempo per mossa» del salotto: prende il
   tocco ed esce, la mossa non parte. Provato: 14 secondi dopo lo zero la TV è ancora a 0:00. Con lo stesso sito, tolto
   solo quel `case`, il turno si chiude a 60 secondi. Se mima un altro, dal codice il capotavola vede «Chiudi il turno»
   dopo 3 secondi (non provato). Se mima il capotavola non lo vede nessuno. Le prove non lo trovano perché toccano un documento finto, e
   il film si ferma prima dello zero. Nessun altro gioco ha un nome in comune con i `case` di `main.js` (controllati
   tutti i `data-act` scritti per intero in `games/*/ui.js`).
2. **Dopo lo zero si segna ancora.** «Indovinata» resta accesa e il motore non conta il tempo (`rules.js:36-38`): con il
   difetto 1 un mimo può fare punti senza fine.
3. **Chi si collega a turno partito vede un tempo sbagliato.** Provato: a 20 secondi dal via la prima TV segna 0:39, una
   TV appena collegata 1:00. È un limite dichiarato (`orologio.js:9-11`), ma con la TV è l'orologio di tutti.
4. **Gli avversari non hanno niente da fare** (`ui.js:143-153`) e i loro telefoni sono quasi vuoti.
5. **La parola persa non si scopre mai** (`rules.js`, `view`: «in NESSUNA vista»). Finito il turno non è più un segreto,
   perché non torna. Solo a mazzo finito ricomincia, caso mai visto nelle prove.
6. **Le squadre non si scelgono in più di 4** (`table.js:192`, solo `n === 4`): decide l'ordine d'arrivo. Niente «nonni
   contro nipoti», e nel salotto non si vede chi sta con chi.
7. **TV piena durante il mimo**: conto, passi, pillole. La pillola nuova, mentre salta, copre quella vicina («topo» sotto
   «soffiare le candeline», film nuovo, fotogramma 10).
8. **Natale fuori dalle parole dei piccoli**: «Per i più piccoli» toglie le feste (`parole.js`, `PER_PICCOLI`), quindi
   Babbo Natale non esce mai proprio con i bambini. Restano invece «fare l'autostop» e «infilare l'ago».
9. **Poche parole per una serata.** 300 in tutto, 150 per i piccoli. Con 8 turni da 8 parole (stima) se ne usano 64: alla
   seconda partita circa 14 sono già viste, 27 con le parole dei piccoli.
10. **Parole difficili o doppie.** Ferme o quasi uguali ad altre: armadio, vischio, ghirlanda, carbone, tovaglia,
    bicchiere/tazza, pentola/padella. Coppie che fanno litigare: autista/tassista/guidare, gallo/gallina,
    dottore/infermiera, tennis/tennis da tavolo. La guida non dice quando un sinonimo vale.
11. **Durata del catalogo** (`catalog.js:149`, 15-40 minuti). Con 15 secondi di cambio (stima): 10 minuti in 4 con 2
    giri, 50 in 20, 75 in 20 con 3 giri.
12. **La clessidra dell'arena non segna il tempo**: è un ornamento accanto a un orologio vero e può confondere.

Regole: nessun altro errore. Privacy: la parola arriva solo al mimo; 19 prove su 19 verdi.

## 5. Proposte

### P-1 · Il tempo lo tiene il tavolo · P0 · S per il blocco, M completa
- **Subito (S)**: il pulsante diventa `mm-tempo`, con la traduzione in `act()` come c'è già per `mm-via`.
- **Poi (M)**: `rules.automatica` nella fase «mima» → `{ seat: mimo, action: { type: 'tempo' }, ms: tempo × 1000 }`. Il
  tavolo lo sa già fare (Tombola): le altre mosse dello stesso mimo non spostano la scadenza (`table.js:351-364`). Spariscono il
  pulsante nascosto e la dipendenza dal telefono. Il tavolo manda anche quanti millisecondi restano, come fa con
  `scade.restano`, così ogni schermo segna lo stesso tempo.
- **TV e telefono**: uguali a prima, ma il turno finisce. Negli ultimi 10 secondi un ticchettio dalla TV, se i suoni
  sono accesi, e la vibrazione allo zero.
- **Tipo**: correzione, nessuna regola nuova. **Bilanciamento**: tutti hanno davvero lo stesso tempo.
- **Rischi**: con il ritmo «calmo» il tavolo raddoppia i tempi (`fattoreDi`): qui no. Vanno cambiate le prove dell'orologio.
- **File**: `games/mimi/{rules,ui,orologio}.js`, `services/table/src/table.js`. Il Quiz può usare lo stesso orologio.
- **Accettazione**: una prova nel browser arriva allo zero con il capotavola che mima e il turno 2 parte entro 2 secondi;
  dopo lo zero «indovinata» è rifiutata; una TV collegata a metà turno differisce al più di 1 secondo; una prova cerca
  nomi uguali tra i `data-act` dei giochi e i `case` di `main.js`.

### P-2 · «Ultima parola»: il furto e «Che cos'era?» · P0 · M
- **Sempre**: finito il turno la TV scopre in grande la parola rimasta («Era: canguro»).
- **Con l'opzione «furto»**: allo zero la parola resta coperta. La TV scrive «GLI AZZURRI POSSONO RUBARE», con 10
  secondi; vale una sola risposta, a voce. Sul telefono del mimo: «L'hanno detta?» con «Sì» e «No». Poi la parola si
  scopre; se rubata, vola sul punteggio degli Azzurri.
- **Telefono degli avversari durante il turno**: a tutto schermo «Guarda bene: alla fine puoi rubare». Nessun pulsante:
  gli occhi stanno sul mimo.
- **Tipo**: il furto è una variante (UNA FONTE), quindi opzione **spenta** e in primo piano nel salotto; se accenderla
  di base lo decide Sergio. Scoprire la parola è PROPOSTA NOSTRA e non cambia le regole.
- **Beneficio**: metà stanza smette di aspettare e ogni turno ha un finale.
- **Bilanciamento**: al più 1 punto a turno, uguale per le due squadre. Per non lasciare agli altri una parola mai
  mimata, «Passo» si spegne negli ultimi 5 secondi.
- **Rischi**: il mimo è di parte quando dice sì o no, ma la parola si scopre subito dopo davanti a tutti.
- **File**: `rules.js` (fase «furto», `view`), `ui.js`, `style.css`, `guide.js`, `prove.js`, prove.
- **Accettazione**: durante il furto la parola sta solo nella vista del mimo; dopo, in tutte; il furto dà 1 punto agli
  avversari e zero al mimo; con l'opzione spenta i punteggi sono quelli di oggi; se nessuno risponde il tavolo chiude.

### P-3 · La TV è il palcoscenico · P1 · S
- **TV durante il mimo**: solo il tempo, enorme, i due punteggi e la categoria con un disegno («ANIMALI»). A ogni parola
  indovinata questa riempie il centro per meno di un secondo, poi torna il tempo. Via pillole e passi: l'elenco va nel riepilogo.
- **Telefono di chi indovina**: «INDOVINA!» e la categoria, a tutto schermo. L'arena: la clessidra lascia il posto a
  due quinte di sipario, che si aprono al «Via» e si chiudono a «Tempo!».
- **Tipo**: grafica. La categoria mostrata a tutti è PROPOSTA NOSTRA: aiuta un poco, in modo uguale per le due squadre;
  oggi una prova la vuole segreta, quindi serve un sì. Se è no, resta tutto il resto.
- **Rischi**: Chromium 94 e «meno movimento». **File**: `ui.js`, `style.css`, una riga in `view`, `arene.js`, `arene.css`.
- **Accettazione**: in fase «mima» il centro della TV ha al più 4 parole; il tempo è alto almeno un quarto dello schermo
  a 1080p; la parola da mimare non è mai nella vista della TV; nessun elemento copre il tempo per più di un secondo.

### P-4 · Parole migliori, e il mazzo di Natale · P1 · M (contenuti)
- Da 300 a circa 600: si tolgono le ferme e le doppie (§4.10), entrano **cibo**, **luoghi**, **fiabe antiche**,
  **proverbi** e **scenette** («montare l'albero e farlo cadere», «scartare un regalo che non piace»).
- La scelta «Quali parole?» diventa: Tutte · Di Natale (almeno 150) · Per i più piccoli (con le feste facili). I
  proverbi stanno in «Tutte» solo se marcati difficili e non più di uno per turno.
- Nella guida: «Vale se è la stessa cosa detta in un altro modo; decide chi mima».
- **Tipo**: contenuti nostri; proverbi e personaggi sono soggetti DOCUMENTATI. **Bilanciamento**: difficoltà 1-3 e
  mescolata a gruppi, così ogni turno ha lo stesso misto.
- **Rischi**: una partita vecchia non si rigioca con un elenco cambiato (`parole.js:4-6`): l'elenco prende una versione.
  Le parole nuove le prova una famiglia vera, non un agente.
- **File**: `parole.js`, `rules.js`, `guide.js`, prove; `npm run testi:estrai`.
- **Accettazione**: almeno 600 parole diverse; almeno 150 di Natale; nessuna oltre 30 caratteri; Babbo Natale esce con i
  piccoli; nessun titolo o marchio dell'elenco vietato.

### P-5 · «Ognuno per sé», da 3 a 8 · P1 · M
- Un mimo, tutti gli altri indovinano. Quando qualcuno la dice, il mimo tocca **la sua pedina**: 1 punto a chi ha
  indovinato e 1 a chi ha mimato. La TV mostra i giocatori in fila, con la pedina di chi segna che salta avanti.
- **Tipo**: variante DOCUMENTATA. Tutti giocano sempre, si gioca in 3 e i numeri dispari non contano più.
- **A squadre in dispari** resta com'è: in 5 con 2 giri qualcuno mima 3 volte e altri 2, ma le squadre hanno gli
  stessi turni (12). Va solo detto prima di partire.
- **Bilanciamento**: ognuno mima lo stesso numero di volte. In 3 indovinano solo in due: punteggi più bassi, uguali per tutti.
- **Rischi**: due pedine vicine e un tocco sbagliato, quindi «Annulla» per 3 secondi; oltre 8 le pedine sono piccole.
- **File**: `rules.js` (opzione `modo`, `players.min` 3, `status`), `ui.js`, `catalog.js`, `guide.js`, `prove.js`; da
  controllare serata e classifiche, che oggi leggono due squadre.
- **Accettazione**: in 3 parte solo «ognuno per sé»; ogni parola dà due punti a due posti diversi; ognuno mima quanti sono i giri.

### P-6 · Squadre scelte e «Sfida finale» · P2 · M
- **Salotto**: in 4 o più il capotavola vede le due squadre e sposta un nome con un tocco. PROPOSTA NOSTRA, non è una regola.
- **Sfida finale, solo in caso di pari**: i due mimi stanno in piedi insieme e vedono la stessa parola. La TV: «L'ULTIMA
  PAROLA». La prima squadra che la dice vince; il suo mimo tocca «Indovinata».
- **Tipo**: spareggio e due mimi hanno UNA FONTE ciascuno; unirli è nostro. Opzione spenta.
- **Bilanciamento**: stessa parola e stesso istante. Se i due tocchi arrivano insieme vale il primo al tavolo.
- **File**: `rules.js`, `ui.js`, `services/table/src/table.js` (`coppieOf` per più di 4), `salotto.js`.
- **Accettazione**: la parola finale sta in due viste sole; al pari e con l'opzione accesa c'è sempre un vincitore; le
  squadre scelte restano dopo «Ancora».

**Scartate o rimandate.** *Tre manche con le stesse parole*: bellissima a Natale, ma è un altro gioco (si parla) e va
proposta a parte, con un nome nostro. *Solo suoni*: una fonte, contro il divieto di fare versi. *Tutta la squadra mima*: è
l'idea di un prodotto in commercio. *L'arbitro avversario che vede la parola*: è tradizione, ma toglie il furto e basta
uno sguardo al suo telefono per rovinare il turno.

**Da cui imparare (solo la meccanica).** Dai giochi a manche: le stesse parole che tornano creano ricordi comuni. Dalle
app con il telefono in mano: una parola, due gesti, niente altro. Dai giochi di parole con la clessidra: il furto finale.

## 6. La sola cosa da fare

**P-1, e subito la parte piccola**: senza, il gioco si ferma al primo turno. Se quella si considera una correzione dovuta e
resta una sola novità, è **P-2**: dà un ruolo a metà della stanza e un finale a ogni turno.

## 7. Fonti

Lette solo come estratti della ricerca web del 22/12/2026, non aperte; tra 2 e 4 qualche attribuzione è da ricontrollare.
1. https://www.giocodeimimi.it/regole
2. https://www.youtoys.it/5-giochi-di-gruppo-al-chiuso/ (e https://www.eroicafenice.com/giochi-da-tavolo/giochi-di-gruppo-perfetti-per-ogni-occasione/ per film, personaggi e proverbi)
3. https://en.wikipedia.org/wiki/Charades (anche in `games/mimi/rules.js`, riassunto del 10/12/2026)
4. https://www.hellofamily.ch/it/tempo-libero/giochi/giochi-per-bambini-da-fare-in-casa/pantomima.html
5. https://dronkapp.com/games/charades/ · gioco vicino: https://gamerules.com/rules/tell-me-without-telling-me/
6. https://www.cs.umd.edu/users/nau/misc/charades.html
7. https://gamerules.com/rules/charades/
8. https://officialgamerules.org/game-rules/family-charades-rules/ · https://www.getcharadesideas.com/charades-rules
9. https://groupgames101.com/reverse-charades-rules
10. https://officialgamerules.org/game-rules/fishbowl/ · https://en.wikipedia.org/wiki/Celebrity_(game)
11. https://www.brocardi.it/legge-diritto-autore/titolo-ii/capo-viii/art100.html · https://leggeinchiaro.it/articolo-100-diritto-autore-l-633-1941/

**Non verificato**: telefoni e TV veri, iPhone, partita intera nel browser, più di 5 posti, gioco a distanza (serve una
videochiamata e la scheda del gioco non lo dice), parole provate con una famiglia.

## Realizzato (22/12/2026)

**Che cosa c'è adesso**
- **MIM-0 e MIM-1, il tempo.** Lo tiene il tavolo (`rules.automatica`, una chiave per turno, tempo fisso): allo zero il
  turno finisce da solo, anche se mima il capotavola. Le parole segnate non spostano la scadenza. Con tutti i telefoni
  spenti il tavolo aspetta. Dopo lo zero «Indovinata» è rifiutata dal tavolo e i pulsanti si spengono.
  `games/mimi/orologio.js` e il pulsante nascosto `tempo` non ci sono più.
- **MIM-2, «Che cos'era?».** Finito il turno la parola si scopre a tutti, anche all'ultimo turno (4,5 secondi prima del
  risultato). Opzione «Si può rubare l'ultima parola?», spenta: allo zero la parola resta coperta, l'altra squadra dà una
  sola risposta e chi mima tocca «Sì» o «No». Se nessuno tocca, il tavolo va avanti dopo 15 secondi.
- **MIM-3, il teatrino.** Il sipario si apre al «Via» e si chiude a fine turno. Mentre si mima la TV mostra tempo, una
  stella per parola, punti e chi indovina. La parola indovinata copre il tempo per 0,9 secondi. I telefoni degli altri
  sono un cartello grande: «Indovina!», «Guarda bene», «Ruba la parola!». Nell'arena due maschere al posto della clessidra.
- **MIM-4, le parole.** 614 in 12 categorie, tutte diverse anche senza contare l'articolo, al più 30 lettere. 153 sono di
  Natale; 213 sono facili, con Babbo Natale. Facili, difficili e proverbi si alternano: mai due proverbi vicini.
- **MIM-5, ognuno per sé.** Da 3 a 8 (in 3 sempre). Chi mima tocca la pedina di chi l'ha detta: 1 punto a testa.
  «Annulla» toglie l'ultimo punto. Serata, classifica e partite salvate contano i posti, senza modifiche.
- **Difetti piccoli.** «gli Azzurri» con l'articolo giusto, coppie di parole litigiose tolte, chi decide se la parola
  vale scritto nella guida, videochiamata per giocare a distanza, durata del catalogo 10-40 minuti (stima).

**Diverso dal rapporto**
- La categoria la vede solo chi mima: la decisione su MIM-3 parla di tempo, squadra e punti.
- Il furto dura 15 secondi e non 10: 10 per rispondere e il resto per toccare «Sì».
- «Annulla» vale fino alla mossa dopo e non per 3 secondi.
- La parola rubata non vola sul punteggio: si legge «Rubata dagli Azzurri!» e il numero salta.

**Non fatto**
- MIM-6 (rimandata). Ticchettio degli ultimi 10 secondi e vibrazione allo zero: servono `suoni.js` e `orologio-tavolo.js`.
- In quattro, con «Ognuno per sé», il salotto mostra ancora le coppie: la correzione è in `table.js`.

**Non verificato**
- Telefoni e TV veri, iPhone, il sito intero nel browser (nessuna build): provati il motore, il tavolo vero in memoria e
  le viste disegnate in Chromium recente, non in Chromium 94.
- Le parole non le ha provate una famiglia. Le fiabe e i proverbi non sono stati controllati uno per uno come marchi.
- «Ognuno per sé» e il furto vengono da estratti della ricerca (§2): le pagine non sono state rilette.
- Una partita già cominciata va avanti, ma con parole diverse, e non si può rigiocare dal suo numero di partenza.
