# Gioco dell'oca · rapporto dello specialista (22/12/2026)

Etichette: **DOCUMENTATO** (due fonti indipendenti), **UNA FONTE**, **DA VERIFICARE**, **PROPOSTA NOSTRA**.
**Limite della ricerca**: dalla sessione le pagine non si aprono (la rete non ammette `it.wikipedia.org` e
`en.wikipedia.org`; dopo due rifiuti non ho provato altri siti). Le fonti del §7 sono lette negli **estratti citati dal
motore di ricerca**, mai per intero. Prima di scrivere una regola nuova nel motore si rilegge la pagina.

## 1. Il gioco in tre righe
Due dadi, una pedina, 63 caselle a spirale. Non si sceglie niente: decide la sorte. Il divertimento è negli incidenti
(il pozzo, lo scheletro a un passo dalla fine, chi ti ruba il posto) e nel tavolo che li commenta.
In famiglia si guarda **che cosa c'è davanti alla propria pedina** e si spera in un numero: è la suspense del gioco, e
oggi Desco non la mostra.

## 2. Regole e varianti

| Regola | Fonti | Etichetta | Oggi in Desco |
|---|---|---|---|
| 63 caselle, spirale verso il centro; antioraria su una stampa italiana antica | [1][2][4] | DOCUMENTATO (il verso: UNA FONTE [4]) | sì, antioraria |
| Oche 5, 9, 14 … 59: si ripete il tiro | [1][2][6] | DOCUMENTATO | sì |
| Primo tiro: 6+3 alla 26, 5+4 alla 53 | [1][2] | DOCUMENTATO | sì |
| Casella occupata: **le due pedine si scambiano il posto** | [2][3][6] | DOCUMENTATO | sì; in `rules.js` 23 è ancora tra i «dubbi»: si può togliere |
| Casella occupata: si paga solo una penale | [6] | UNA FONTE | no |
| Locanda: 1 turno [1][3] · 2 tiri [6] · 3 turni [7] | quattro | 1 turno DOCUMENTATO; 2 e 3 UNA FONTE l'uno | 1 |
| Pozzo e prigione: fermi finché arriva un altro, che prende il posto | [1][3][6] | DOCUMENTATO | sì |
| **Pozzo: fermi al più finché tutti hanno tirato due volte**, o finché un altro ci arriva | [4] | DOCUMENTATO solo in parte: tre stampe inglesi (Sayer, Laurie e una terza), ma dallo stesso catalogo | no |
| Labirinto: alla 39 [1] · alla 30 [2] · alla casella da cui si arriva [8] | tre | 39 UNA FONTE: resta la scelta | alla 39 |
| Oltre la 63 si torna indietro; un'oca trovata tornando fa tornare ancora | [2] | la seconda parte UNA FONTE | sì; anche questa non è più un «dubbio» |

**Il «palio dell'oca» di Mirano** è lo Zogo de l'Oca in piazza (novembre, 27ª edizione nel 2025) [5][9][10]:
- Sei squadre (Mirano e cinque frazioni) di dieci persone: il capitano tira, l'alfiere muove la pedina, otto fanno le
  prove. DOCUMENTATO. Prove di altre edizioni: zoccoli a cinque piedi legati [9], tiro alla fune, cerchio, barattoli [5].
- Sulle caselle 6, 19, 31, 42, 52, 58 **la penalità non è dovuta se si supera una prova di abilità**. UNA FONTE [5].
- Se due squadre finiscono sulla stessa casella, **una sfida** decide chi resta e chi torna da dov'era. UNA FONTE [5].
- **Dalla 53 in poi si gioca con un dado solo**; dopo 90 minuti suona una campana. UNA FONTE [5].
- A Cagli un altro Palio dell'Oca ha quattro quartieri, 54 caselle e prove del Cinquecento. UNA FONTE [11].

**Penitenze di famiglia**: non ho trovato una fonte che leghi al gioco dell'oca un elenco di penitenze. Trovato: «paga
pegno» in una versione moderna [8]; penitenze per bambini moderne [12]; elenchi a stampa di penitenze italiane tra il 1798
e il 1891, solo i titoli [13]. Un elenco di Desco è quindi **PROPOSTA NOSTRA** e non si chiama «tradizionale».

**Da altri giochi (solo meccaniche)**: nei giochi di percorso per console più noti si ricorda il minigioco che fanno tutti
tra un turno e l'altro [14]; nei giochi da salotto con il telefono conta zero attrito [15]; esistono telefoni usati come dado di un tabellone
sulla TV [16] e molte app «scuoti per tirare», con lamentele perché il gesto a volte non risponde: serve sempre il tocco.

## 3. Com'è oggi in Desco
Guardato: `base/film-oca-01…04`, `base/giochi-oca-*` (4 posti) e un mio film a 8 posti (8 mosse, poi scaduto il tetto di
60 secondi: non è un blocco del gioco). `test/games/oca.test.mjs`: 22 su 22.

- **TV**: griglia 9×7 di rettangoli crema con numeri di 31 px e icone di 60 px in un angolo. A sinistra dadi grandi, un
  riquadro mezzo vuoto, i nomi, il riquadro «VIA» vuoto per quasi tutta la partita.
- **Telefono con la TV**: da due a quattro righe di nomi, poi circa 900 px di panno vuoto (`giochi-oca-telefono.png`);
  sotto, dadi piccoli, «Sei alla 61» e un altro quarto di schermo vuoto.
- **Chi tocca**: preme «Lancia». Non sa che cosa può succedere.
- **Chi aspetta**: niente, salvo le reazioni. **Chi è nel pozzo**: niente, senza sapere per quanto.

**Misure mie** (motore vero, 2.000 partite per numero di posti; varianti con 20.000 partite):

| Posti | Lanci, metà delle partite | 9 su 10 entro | Attesa più lunga di un fermo, in lanci altrui: tipica · 1 partita su 10 |
|---|---|---|---|
| 2 | 27 | 68 | 6 · 29 |
| 4 | 39 | 78 | 13 · 45 |
| 8 | 68 | 107 | 24 · 57 |

- In metà dei lanci c'è qualcuno fermo nel pozzo o in prigione (43% in due, 50% in quattro).
- Il lancio si anima in media per 1,4 secondi. In quattro una partita dura **circa 3-4 minuti** (stima, con 2,5 secondi a
  persona per toccare): il catalogo dice 15-30. C'è tempo per la suspense senza allungare la serata.
- Chi comincia vince il 24,9% in quattro: è onesto. Lo scheletro capita 1,6 volte a partita.

## 4. Problemi, dal più grave
**Regole e privacy: nessun difetto trovato.** I dadi futuri non escono dalla vista e le regole fatte sono quelle delle fonti.

1. **Il pozzo toglie il gioco a una persona.** In quattro, una partita su dieci lascia qualcuno fermo per almeno 45 lanci
   degli altri: più della durata di una partita normale. È la regola tradizionale, ma chi è fermo non ha niente da fare e
   lo schermo non dice chi lo può liberare (`ui.js` 88, 214).
2. **La pedina non arriva mai sulle caselle dove passa.** Sulla TV lo spostamento dura 250 ms (`tv.css` 7,
   `--dur-base`), il passo ne dura 170 (`rules.js` 52) e scende sotto 100 nei tiri lunghi: ogni passo parte prima
   che finisca quello di prima. La pedina taglia gli angoli e sta tra due caselle (`film-oca-02`: tra 48 e 49).
3. **Le tappe non si vedono.** Il 26% dei tiri passa da un'oca, dal ponte, dal labirinto o dallo scheletro: la pedina ci
   resta un solo passo e riparte. Un bambino vede un salto e non sa perché.
4. **Dadi e pedina partono insieme.** I dadi rotolano 0,7-0,8 secondi (`figurine.css` 121-122) mentre la pedina cammina
   già e la barra scrive «Anna: 7»: il numero si sa prima che i dadi si fermino. Suspense zero.
5. **La scritta copre la pedina di cui parla e i numeri.** `film8/film-oca-02`: «Oca! Anna» sta sulla casella 10 e l'orso
   di Anna non si vede da nessuna parte; `film-oca-01`: copre 7, 33 e 34. Pedine e caselle non hanno `data-evita`.
6. **La scritta resta mentre gioca il prossimo.** L'etichetta dura 1.500 ms sulla TV, il computer rilancia 500 ms dopo la
   camminata (`table.js` 380; `rules.pausa` non conta la scena): in `film-oca-01` c'è «Oca! Zio Pino» mentre cammina Anna.
   Nei film le mosse sono fitte (il difetto si vede di più); con i computer lo dicono i numeri del codice.
7. **Il tabellone sembra un foglio di calcolo**: rettangoli uguali, 41 caselle su 63 senza disegno, giri separati da una
   riga di 3 px. L'occhio non segue la strada e non sa dov'è l'arrivo.
8. **Telefono vuoto con la TV** (`ui.js` 200, `style.css` 75-82), e la casella detta tre volte (barra, riga, «Sei alla»).
9. **La pedina nasconde il disegno della casella.** Gigi è alla locanda e la casa non si vede (`film8/film-oca-04`):
   sul tabellone non si capisce perché è fermo.
10. **In cinque o più chi è al via sparisce dal tabellone** (`style.css` 109): Nonna Ada non c'è (`film8/film-oca-02`), e
    chi torna al via per lo scheletro svanisce, senza che si veda dove va.
11. **La liberazione non si festeggia.** «Pozzo» e «Prigione» vincono sullo scambio (`ui.js` 105-106): chi esce dopo venti
    lanci non ha una scena, solo «Bruno va alla 24». Lo stesso se lo scambio viene letto come «Scambio».
12. **Frase che inganna tornando indietro**: con il rimbalzo su un'oca (3% dei tiri) si legge «Oca: ancora 6 · Oltre la 63:
    torna indietro», in ordine rovesciato e senza dire che si va ancora indietro (`ui.js` 74-77).
13. **Il ragionamento delle regole è rimasto indietro**: `rules.js` 23 e 35 parlano di dubbi e di «nessuna fonte riletta»
    per lo scambio e la locanda; ora le fonti ci sono (§2). La durata in `catalog.js` 131 non è misurata.
14. **I computer hanno tutti la stessa faccia**: in otto, sei robot distinti solo dal colore. Comune a tutti i giochi.

## 5. Proposte
### P0-1 · Il tabellone diventa una strada
- **TV**: una pista curva che gira verso il centro, disegnata in SVG: fondo del cortile d'inverno, caselle come pietre,
  staccionata tra un giro e l'altro. Le 13 oche sono oche vere girate nel verso della marcia; pozzo, ponte, locanda,
  labirinto, prigione e scheletro **escono dalla casella** e sono grandi il doppio. L'arrivo è il nido al centro. Via la
  colonna di sinistra: i dadi stanno nel vuoto in mezzo, i nomi solo nella barra del turno e nella pedina di chi è fermo.
  «Via» è l'inizio della strada, con tutte le pedine in fila anche in otto.
- **Prova di misura già fatta** (disegno mio in uno script, non nel prodotto): su un panno 1800×800 una spirale di 2 giri
  e un quarto dà caselle di 118×100 px, giri staccati (centri mai sotto 115 px) e un vuoto centrale alto 168 px, dove i
  dadi da 108 px entrano. Oggi le caselle sono 155×111: si perde larghezza e si recupera con i disegni che escono.
- **Telefono senza TV**: la stessa strada, ruotata in verticale; 63 caselle leggibili su 390 px sono **da provare**.
- **Regola**: nessuna. Le stampe sono sempre state ridisegnate. **Beneficio**: cade il difetto 7 e con lui 9 e 10.
- **Complessità L**: `ui.js` (posizioni in una tabella `STRADA[n] = {x, y, angolo}` al posto di `SPIRALE`), `style.css`,
  i disegni; prove dell'interfaccia. **Rischi**: Chromium 94 (SVG fermo, si muovono solo le pedine con transform);
  copiare un tabellone in commercio (si disegna da zero, `proprieta-intellettuale.md` riga 242).
- **Accettazione**: 63 posizioni, distanza tra due centri ≥ 1,05 volte la pedina; numeri ≥ 40 px a 1080p; con 2, 4 e 8
  posti a 1920×1080 e 1280×720 nessuna pedina, neanche al via, esce o copre un numero; ogni casella speciale occupata
  lascia vedere almeno metà del suo disegno; nessun riquadro vuoto più grande di una casella e mezza fuori dal centro.
### P0-2 · Il tiro in tre tempi
- **TV e telefono**: 1) i dadi rotolano da soli, la pedina è ferma, la barra non dice il numero (0,8 s); 2) la pedina
  cammina e arriva su ogni casella; 3) **sulla casella speciale si ferma** e succede la cosa: cade nel pozzo, passa il
  ponte, l'oca la prende sul dorso, lo scheletro la rimanda al via lungo la strada. Solo dopo arriva la scritta, in un
  posto fisso (il centro). Chi viene liberato ha la sua: «Libero! Bruno».
- **Regola**: nessuna. **Beneficio**: difetti 2-6, 11 e 12; si capisce sempre perché.
- **Complessità M**: `rules.js` (`PASSO_MS`, `MOSSA_MS`, `durataMossa`, `pausa`: gli stessi numeri), `ui.js`
  (`fotogrammi`, `scenaTiro`, `fatto`), `style.css`.
- **Bilanciamento**: passo 260 ms, dadi 800, tappa 700, tetto 5 secondi: da 1,4 a circa 3 secondi per lancio, un minuto in
  più in quattro e due in otto. **Rischi**: lento per chi rigioca: chi ha i dadi può accorciare con un tocco.
- **Accettazione**: il passo è ≥ della durata dello spostamento (prova sui due numeri); nei primi 800 ms nessuna pedina si
  muove e nessun testo dice la somma; ogni tratto oca/ponte/labirinto/scheletro ha un fotogramma fermo ≥ 600 ms; il
  computer non lancia prima che la scritta sia finita; con «meno movimento» un solo fotogramma.
### P0-3 · «La strada davanti a te», sul telefono
- **Telefono con la TV**: al posto del panno vuoto, le dodici caselle davanti alla propria pedina, grandi, con il disegno.
  Sopra, le due notizie che contano: «Con **7** voli sull'oca», «Con **3** cadi nel pozzo». Vicino alla fine:
  «Con **4** vinci». Mentre tirano gli altri, ciò che ti riguarda: «Se Bruno fa **6** ti prende il posto: vai alla 21».
  Chi è nel pozzo vede chi lo può liberare e con che numero: «Ti libera Carla con un **8**».
- **TV**: solo nel finale, una riga sola: «Anna vince con **4**».
- **Regola**: nessuna; sono informazioni già sul tavolo. I conti li fa `rules.js` con `mossa()` per ogni somma e li mette
  nella vista (`esiti`): l'interfaccia non calcola niente. Al via il 9 ha due esiti (26 e 53).
- **Beneficio**: difetti 1 (in parte) e 8; chi aspetta ha un motivo per guardare i dadi degli altri.
- **Complessità M**: `rules.js` (`view`), `ui.js` (`table`, `hand`), `style.css`, prove. **Rischi**: troppo testo: al più
  due frasi, le altre sono disegni. Mai dire una probabilità.
- **Accettazione**: per ogni casella e ogni somma l'esito della vista è uguale a quello di `apply`; `esiti` non cambia
  cambiando i dadi preparati (niente futuro nella vista); a 390×844 il panno è pieno per almeno il 70%; al più due frasi.
### P1-4 · I dadi si lanciano con il dito
- **Telefono**: a chi tocca arrivano due dadi enormi in un bicchiere. Si trascinano verso l'alto e si lasciano, o si
  toccano: partono verso la TV, che li riceve dal bordo basso nel colore di chi lancia. Resta il pulsante «Lancia».
- **Regola**: nessuna. I numeri sono già sigillati: il gesto non li cambia e nessun testo dice il contrario. **Beneficio**: l'unica azione del gioco diventa un gesto. **Complessità S/M**: `gesti.js` ha già
  `data-trascina`, `bersagli`, `lascia` e il lancio verso l'alto (lo usano sei giochi): servono in `games/oca/ui.js`.
- **Rischi**: scuotere il telefono chiede un permesso su iPhone e a volte non risponde: **dopo**, come aggiunta, mai come
  sola strada. DA VERIFICARE SU IPHONE.
- **Accettazione**: tocco, trascinamento e Invio mandano la stessa mossa `{ type: 'lancia' }`, una volta sola; se non tocca
  a te i dadi non si trascinano; stesso numero di partenza, stessi dadi con ogni gesto.
### P1-5 · «Pozzo e prigione: al più due giri» e «Un dado solo dalla 53»
- **Che cosa succede**: due scelte prima della partita. Spente, tutto resta com'è. Con la prima chi è fermo vede sul
  telefono e sulla sua pedina quanti giri mancano, e poi esce. Con la seconda dalla 53 si lancia un dado.
- **Regola**: la prima è una variante per il **pozzo** (stampe inglesi [4]); per la **prigione** l'estensione è **nostra** e
  si dichiara. Fatta solo per il pozzo non basta: l'attesa di una partita su dieci scende da 45 a 31 lanci, non a 7.
  La seconda è del regolamento di Mirano, UNA FONTE [5].
- **Bilanciamento** (20.000 partite, 4 posti): con «due giri» l'attesa più lunga passa da 45 a **7** lanci e la partita dura
  uguale (39 lanci); con un dado le partite lunghe scendono da 78 a **58** lanci; insieme 58 e 7. In otto: da 57 a 15.
- **Complessità S**: `rules.js` (`options`, `fermi` già conta i turni), `guide.js`, `ui.js`. **Rischi**: con le opzioni
  spente la regola di oggi non cambia; se i «due giri» debbano essere la scelta proposta lo decide Sergio.
- **Accettazione**: con «due giri» nessuno salta più di due turni di fila; chi arriva libera ancora prima; con «un dado»
  dalla 53 il tiro è tra 1 e 6; senza opzioni le partite già registrate si rifanno identiche.
### P2-6 · Modo «Oca con le prove»
- **TV**: chi finisce su ponte, locanda, pozzo, labirinto, prigione o scheletro può **evitare la penalità con una prova**
  di venti secondi, scritta enorme: «Fai il verso di tre animali», «Di' cinque dolci di Natale senza fermarti».
- **Telefono**: chi gioca vede la prova e «Preferisco stare fermo»; gli altri, **anche chi è nel pozzo**, votano «Ce l'ha
  fatta» o «No». In parità vale il sì.
- **Regola**: l'idea è del palio di Mirano [5] (UNA FONTE); prove, voto e tempo sono **PROPOSTA NOSTRA**: modo a parte,
  spento di base, per chi è nella stessa stanza e con almeno tre persone.
- **Beneficio**: ridere insieme e un compito per chi è fermo. **Complessità L**: fase nuova in `rules.js` con mosse degli
  altri posti (il Quiz lo fa già), elenco di prove scritto da noi, `ui.js`, `guide.js`, `bot.js`.
- **Bilanciamento**: circa 6 prove a partita in quattro, due minuti in più. Sullo scheletro una prova sola a testa.
- **Rischi**: imbarazzo (si può sempre rifiutare, niente contatto fisico, niente prese in giro), voti per dispetto.
- **Accettazione**: spento, nessuna mossa nuova in `legal`; se nessuno vota in venti secondi la partita va avanti da sola;
  un computer non fa prove e non vota; chi è fermo ha una mossa durante ogni prova.

**Scartate**: indovinare il tiro degli altri per punti (somiglia a una scommessa); poteri e scudi (non sono l'oca); la
posta al ponte e alla locanda; 90 caselle (allunga e basta); la sfida di Mirano sulla casella occupata (in quattro capita
5 volte a partita: prima si vede se le prove piacciono).

## 6. La sola cosa da fare se se ne può fare una
**P0-1, il tabellone come strada.** È ciò che tutti guardano per tutta la partita ed è la ragione per cui oggi sembra un
foglio di calcolo. Se restano poche ore, prima P0-2: costa meno e toglie sette difetti anche sul tabellone di oggi.

## 7. Fonti (estratti letti il 22/12/2026)
- [1] https://it.wikipedia.org/wiki/Gioco_dell'oca (già riletta il 10 e il 18/12 per il motore) · [2] https://en.wikipedia.org/wiki/Game_of_the_Goose
- [3] https://www.mastersofgames.com/rules/goose-game-rules.htm · https://www.tradgames.org.uk/games/game-of-goose.htm
- [4] Victoria and Albert Museum, https://collections.vam.ac.uk/item/ + O26341/ (Sayer) · O26293/ (Laurie) · O25991/ · O25992/ (stampa italiana)
- [5] https://www.giocodelloca.it/regolamento-oca · /squadre_oca.asp · /edizioni_precedenti/2001/edizione_2001.asp
- [6] https://www.giochidelloca.it/dettaglio_storia.php?id=33 · https://www.giochidelloca.it/storia/laurea.pdf
- [7] https://www.ilfattoquotidiano.it/2018/01/04/il-gioco-delloca-con-le-sue-2-495-versioni-e-oltre/4072814/ · [8] https://eniscuola.eni.com/upload/2025/10/31/162804540-5fa00199-8987-48bb-8b90-807c3696f7e1.pdf
- [9] https://www.smithsonianmag.com/travel/the-italian-town-that-becomes-a-giant-goose-themed-board-game-each-fall-180985626/
- [10] https://www.ilviaggiatore-magazine.it/enogastronomia-dintorni/fiera-de-loca-mirano-zogo/ · [11] https://moveo.telepass.com/palio-delloca-tradizione-e-competizione-a-cagli/
- [12] https://www.nostrofiglio.it/giochi/pegni-e-penitenze-per-bambini · [13] https://wobbupalooza.neocities.org/pledges
- [14] https://www.npr.org/2024/10/15/g-s1-28268/nintendo-switch-super-mario-party-jamboree · [15] https://builtin.com/articles/jackbox-games-design-party-pack
- [16] https://apps.apple.com/mm/app/ludo-dice/id1062077378 · lamentela sul gesto: https://apps.apple.com/us/app/-/id1297173910

## Realizzato (22/12/2026)

**Tabellone (OCA-1).** `strada.js` calcola la strada (una linea a spirale, antioraria, dal borgo in basso a sinistra al
giardino della 63), `tabellone.js` la disegna: neve, siepi, borgo con la porta del via, ponte, locanda, pozzo, labirinto,
prigione, scheletro con il berretto, tredici oche, laghetto ghiacciato, giardino con l'abete. È un'immagine SVG sola
(circa 90 KB, preparata una volta, un nodo nel DOM, niente filtri né animazioni). Sopra ci sono due strati SVG: i numeri
e le pedine. Due forme: larga per TV e computer, alta per il telefono senza TV. Numeri da 42 px e pedine da 58 px a
1080p. Una prova controlla che la pedina non copra il numero e che due pedine non si tocchino, su ogni casella; al via
si vedono tutte e otto.

**Tiro in tre tempi (OCA-2).** `piano()` di `rules.js` dà i tempi a `ui.frames` e a `rules.pausa`: 0,8 s di dadi (la
pedina è ferma e nessuno dice il numero), 0,23 s a passo (0,08 nei tiri lunghi), sosta da 0,3 a 0,6 s sull'oca o sulla
casella, 0,5 s di volo. Meno dell'1% dei tiri possibili supera i 3,5 s (al più 4,2). Le scritte stanno sempre nel laghetto,
una per tiro, e restano mentre tocca al prossimo. Chi arriva nel pozzo o in prigione e libera un altro legge «Riparte
Bruno!». Vicino alla fine il momento dice «vince con 4 o 8». Le scene a tutto schermo per l'Oca non ci sono più.

**Telefono con la TV (OCA-3, UX-8).** La propria casella e le dodici dopo, su tre file, con al più due notizie: che cosa
conviene, che cosa si rischia, chi può prendere il posto, chi può liberare. Mai una probabilità. I dati nuovi della vista
(`quanti`, `esiti`, `miei`, `arrivano`) sono conti sul tabellone: una prova cambia tutti i dadi preparati e la vista
resta uguale. Il tavolo ha la stessa altezza nel proprio turno e in quello degli altri.

**Telefono senza TV e computer.** Il tabellone intero e una mano bassa, con i dadi accanto al pulsante.

**Dadi con il dito (OCA-4).** Si toccano, si lanciano verso l'alto o si trascinano sul tavolo; il pulsante resta. Il
gesto manda la stessa mossa `lancia`: il numero è quello del tavolo.

**Opzioni (OCA-5), spente.** «Chi è nel pozzo o in prigione: Al più due giri» (il testo dice che per la prigione è una
regola nostra) e «Dalla casella 53 in poi: Un dado solo» (il testo cita il palio dell'oca di Mirano). Senza opzioni le
partite sono identiche a prima.

**Difetti piccoli.** Scritta fissa al centro, pedina che non copre il disegno delle caselle dove ci si ferma, otto pedine
al via, liberazione festeggiata, «Oca! Anna va indietro di 7» dopo la 63, commenti di `rules.js`, durata nel catalogo da
5 a 15 minuti (stima: mediana di 38 lanci in quattro, 600 partite simulate).

**Non fatto.** OCA-6 (rinviata). La stessa faccia per tutti i computer è un difetto dei file comuni. Mentre cammina, la
pedina passa sopra i disegni delle caselle dove non ci si ferma (oca, ponte, labirinto, scheletro).

**Non verificato.** TV e telefoni veri, Chromium 94, iPhone. Il movimento e il gesto sono stati provati in Chromium con i
moduli dei sorgenti e un tavolo finto nella pagina, non con il server. Le fonti delle due opzioni sono lette negli
estratti del motore di ricerca: giocodelloca.it non si apre da qui.
