# Quiz delle feste · rapporto dello specialista (22/12/2026)

Il gioco è stato rifatto il 20/12 (categorie, tempo, punti di velocità, spareggio). Qui non si rifà niente: si corregge
ciò che non regge e si costruisce sopra. Etichette: **DOCUMENTATO** (due fonti), **UNA FONTE**, **DA VERIFICARE**,
**PROPOSTA NOSTRA**.

## 1. Il gioco in tre righe
Una domanda sulla TV, quattro risposte, ognuno risponde dal telefono. Vince chi ne sa di più ed è svelto.
In famiglia il quiz è soprattutto voci: si discute la risposta, si ride di chi ha sbagliato la domanda facile, si gioca
in due squadre sul divano. Oggi Desco ha la gara; gli mancano la voce e la risata.

## 2. Regole e varianti
- Nessun regolamento di tradizione: valgono le regole scelte con Sergio, scritte in testa a `games/quiz/rules.js`.
- **Squadre**: la forma normale del quiz da locale inglese; di solito con un massimo tra 6 e 10 persone. DOCUMENTATO [1][2].
- **Jolly**: la squadra sceglie prima un giro in cui i punti raddoppiano; di solito uno solo a serata. DOCUMENTATO [1][2].
- **Spareggio** con una domanda secca, chi sbaglia esce: DOCUMENTATO [1][2]. Il nostro (vince chi indovina per primo) è
  una regola nostra, già scelta.
- **Punti di velocità**: nel quiz scolastico più diffuso chi risponde giusto, anche tardi, tiene buona parte dei punti; c'è
  anche un modo «solo precisione», e i punti della squadra sono la media dei suoi. UNA FONTE [3].
- **In Italia, a Natale, in famiglia**: si trovano raccolte di domande e l'invito a dividersi in due squadre [6], non una
  regola tradizionale. Non se ne inventa una.

## 3. Com'è oggi
Guardato con le schermate di partenza e con una mia partita (2 persone, 2 computer, 10 domande, TV 1920×1080, Pixel 7).

- **TV, domanda aperta**: tempo, domanda grande, quattro risposte, chi ha risposto. Si capisce subito. Le risposte sono
  strisce basse: circa un quarto del panno resta vuoto.
- **TV, scoperta**: dopo 0,9 secondi arriva tutto insieme: giusta accesa, conti, pedine, punti, classifica, «Nessuno!».
- **Telefono**: quattro pulsanti grandi, buoni; sotto, un quinto dello schermo vuoto. La scoperta è sul telefono nello
  stesso istante della TV: ognuno guarda il suo telefono e non gli altri.
- **Chi aspetta**: chi ha risposto non ha niente da fare. Allo spareggio chi non è tra i primi vede la domanda spenta.
  Nessuno è eliminato.
- **Tra una domanda e l'altra**: tutto aspetta che il capotavola tocchi «Avanti», dieci volte a partita.

## 4. Problemi, dal più grave
**Privacy: nessuna perdita dal tavolo.** Prima della scoperta la vista ha `giusta`, `scelte`, `guadagni` e `primo` a null
e non contiene `ordine`, `domande`, `riserva` (`rules.js` 173-196; prova «la vista non dice dov'è la risposta giusta»,
23 prove su 23 verdi). Due note. (a) `domande.js` è nel codice scaricato dal telefono
(`dist/assets/hub-*.js`), con la giusta sempre per prima: chi apre gli strumenti del browser può leggerla. In casa è
trascurabile; in una lega no. Si risolve tenendo i testi sul server; oggi li portano dentro `ui.js` riga 29 (importa
`SPAREGGI` da `rules.js`), `bot.js` e il giro di prova. (b) A domanda chiusa la giusta arriva ai telefoni 0,9 secondi
prima di vedersi: è giusto così.

1. **I computer rispondono sempre nello stesso ordine: quello dei posti.** `botMove` (`services/table/src/table.js`) dà la mossa
   al primo computer con una mossa, e con la velocità il primo prende di più. Simulazione, 400 partite, quattro computer
   uguali: punti medi 17,8 · 14,4 · 11,0 · 8,6; vittorie 70% · 24% · 6% · 1%. Con «1 punto a tutti» tornano pari
   (24 · 30 · 24 · 23). Non è una partita onesta.
2. **«Chiudi» taglia fuori gli altri.** Appena il capotavola ha risposto gli compare «Chiudi», largo tutto lo schermo e
   senza conferma, anche con il tempo che corre (`ui.js` 228; `giochi-quiz-telefono.png`: 2 di 4). Risponde, chiude, e
   nessun altro può più prendere punti. Con i punti di velocità è un vantaggio, anche se lo tocca per sbaglio.
3. **Il tempo lo tiene il telefono del capotavola** (`orologio.js` 98-119). Se quel telefono si blocca o la pagina
   finisce dietro, la domanda può restare aperta a tempo scaduto; e un telefono con l'orologio indietro può ancora
   rispondere, perché il motore non controlla. Letto nel codice, NON provato su un telefono vero.
4. **I computer restano muti con 10 secondi, e con il ritmo «calmo».** `pensa` non guarda il tempo scelto. Quattro
   computer, 10 secondi: il 65% delle domande si chiude con qualcuno muto; sei computer: 99%. Con «calmo» i computer vanno
   a metà velocità ma l'orologio no: a 10 secondi quasi non rispondono più.
5. **I punti premiano il dito più del sapere.** Simulazione, 60.000 partite, quattro giocatori, uno più lento di 4
   secondi (il nonno): se sa quanto gli altri vince il 2%; se sa molto di più (80% contro 60%) vince l'8%.
6. **Le scritte coprono ciò che serve.** «Ultima domanda» sta sopra la domanda (`film-quiz-05.png`) o sopra il tempo (mia partita): `.qz-tempo` non ha `data-evita` e la scena nasce dentro `.qz-testo` (`ui.js` 57, 190-195). «Nessuno!» copre i
   nomi ed entra nella domanda dopo se si va avanti in fretta (film 07, 08, 11); accanto c'è già «Giusta per nessuno».
7. **«Avanti: decide Anna» a ogni domanda**: contro «ciò che è automatico va da sé».
8. **Le domande si ripetono.** 142 in tutto; con «Inverno e casa» (25) la seconda partita da 10 ne ripete in media 4, da 20
   ne ripete 16. Con «Tutte», da 10, meno di una.
9. Già noto (`docs/qa/audit-giochi/feste.md`): se nessuno fa punti risultano vincitori tutti.

### 4.1 Le domande, controllate tutte e 142
Date, dolci, regole dei giochi, smorfia, canzoni, autori: nessuna risposta segnata come giusta è falsa, tranne la prima
qui sotto. Le altre sono imprecise o si aiutano tra loro. Dubbi controllati con ricerche; il resto è conoscenza comune.

| Riga | Domanda di oggi | Difetto | Correzione |
|---|---|---|---|
| 161 | «In che lingua è stato scritto per primo «Astro del ciel»?» → Tedesco | **Sbagliata.** «Astro del ciel» è il testo italiano di don Angelo Meli, 1937, non una traduzione letterale; in tedesco è «Stille Nacht» [4] | «In che lingua è nato il canto «Stille Nacht»?» → Tedesco |
| 155 | «Quante caselle ha il gioco dell'oca classico?», sbagliata: 90 | **Ambigua.** Il tabellone italiano da 90 esiste dall'Ottocento [5] | cambiare «90» in «70» |
| 177 | «Come si chiama la casa di ghiaccio dei popoli dell'Artico?» | **Imprecisa.** È di neve compatta, non di ghiaccio [7] | «Come si chiama il riparo di blocchi di neve degli Inuit?» |
| 164 | «In che città è ambientato «Canto di Natale» di Dickens?» | **Dà la risposta** alla riga 56 («Chi ha scritto «Canto di Natale»?») | togliere «di Dickens» |
| 41 | «Chi porta i doni… il 13 dicembre…?» | **Dà la risposta** alla riga 18 (il giorno di Santa Lucia) | «Quale santa porta i doni ai bambini di Bergamo e di Verona?» → Santa Lucia; sbagliate Santa Rita, Santa Chiara, Santa Cecilia |
| 50 | «Come si chiamano i suonatori di zampogna…?» → Zampognari | **La risposta è nella domanda** | «Come si chiamano i pastori che suonano per le strade nella novena di Natale?» → Zampognari, stesse sbagliate |

Da tenere d'occhio, senza correzione obbligatoria:
- Riga 25 (corona dell'Avvento, quattro candele): esiste la quinta, bianca, per il giorno di Natale [8]. «Cinque» non è tra le
  risposte: va bene, e non va aggiunta.
- Riga 44 (la stella e la capanna): il Vangelo di Matteo dice «casa» [8]. Più esatta con «secondo la tradizione».
- Riga 60 e simili: in 29 domande su 142 la giusta è la risposta più lunga di tutte, un indizio debole.
- Righe 16 e 22 (6 gennaio, dodici giorni): una fa calcolare l'altra.
- **Datate**: nessuna oggi. La 174 (Torino 2006) resta giusta dopo i Giochi di Milano Cortina 2026. La 40 (piazza
  Navona) vale finché la festa si fa: il sito del turismo di Roma la dà dal 5/12/2026 al 6/1/2027.

Rimedio per le coppie: una chiave facoltativa «gruppo» in `domande.js`; `setup` prende al più una domanda per gruppo.
Lavoro più lungo (P1, non è una regola): portare ogni categoria ad almeno 60 domande, con fonte e difficoltà.

## 5. Proposte
### P0 · 1. Il tavolo tiene il tempo, e il quiz va avanti da sé
- **TV**: il tempo scende e a zero la domanda si chiude. Scoperta, qualche secondo per ridere, domanda dopo. Una barra
  sottile mostra quanto manca. **Telefono**: «Chiudi» sparisce quando c'è un tempo; «Avanti» resta al capotavola per
  chi ha fretta. Senza fretta «Chiudi» resta, con una conferma: «Manca Bruno. Chiudi lo stesso?».
- **Che cos'è**: nessuna regola nuova; correzione dei problemi 2, 3 e 7.
- **Come**: `rules.automatica`, come la Tombola: a domanda aperta con tempo, «chiudi» dopo il tempo più mezzo secondo; alla
  scoperta, «avanti» dopo 7 secondi oltre alla `pausa`. Gli schermi con «calmo» mostrano il tempo raddoppiato, perché
  `fattoreDi` raddoppia già quello del tavolo.
- **Complessità M**: `rules.js`, `ui.js`, `orologio.js`, `games/guide.js`, `table.js`. Due punti delicati nel tavolo:
  `legalAt` nasconde al posto dell'automatica la mossa automatica (serve un modo per lasciare «Avanti» al capotavola);
  con tutte le persone scollegate il quiz deve fermarsi, come fa già l'attesa lunga.
- **Rischi**: 7 secondi pochi per chi legge piano: «calmo» li raddoppia.
- **Accettazione**: con il tempo, un tavolo di prova senza alcun tocco del capotavola arriva alla fine; `rispondi` dopo la
  chiusura è rifiutata; con tempo > 0 la mano non contiene mai un pulsante «Chiudi» visibile; con tutti scollegati la
  domanda non cambia; «calmo» e 20 secondi: schermo e tavolo dicono entrambi 40.

### P0 · 2. Una gara onesta
- **Computer** (P0, correzione): l'ordine in cui rispondono si estrae a ogni domanda, sempre uguale per la stessa partita, e
  tutti rispondono entro l'80% del tempo. Serve un aggancio facoltativo nel tavolo (`rules.ordineComputer(stato, posti)`).
- **Punti** (P1, decide Sergio): la risposta giusta vale **2 punti**, la prima giusta **3**. Oggi 3, 2, 1. È una regola nostra
  come quella di oggi, e si dice in una frase.

| Punti | il lento che sa quanto gli altri vince | il lento che sa di più vince | chi è in testa dopo 7 vince | pari |
|---|---|---|---|---|
| 3 · 2 · 1 (oggi) | 2% | 8% | 76% | 11% |
| **3 al primo, 2 agli altri** | 8% | 30% | 77% | 12% |
| 1 a tutti | 25% | 66% | 90% | 30% |

  (terza e quarta colonna: quattro giocatori uguali. Modello nostro, non partite vere.)
- **Complessità S**: `rules.js` (`VELOCI`, `pensa`), `table.js`, `guide.js`, `prove.js`, testi. **Rischio**: cambia una scelta di
  due giorni fa; va mostrata a Sergio.
- **Accettazione**: 400 partite tra quattro computer uguali, nessun posto vince meno del 18% o più del 32%; con 10 secondi e
  sei computer ognuno risponde ad almeno il 95% delle domande, anche con «calmo».

### P1 · 3. La scoperta in tre colpi
- **TV**: (1) «Tutti hanno risposto»; (2) le pedine saltano sulla risposta scelta, tutte ancora dello stesso colore: qui si ride
  («hai messo Cantastorie?!»); (3) le sbagliate si spengono una alla volta, prima quelle che nessuno ha scelto, poi la giusta
  si accende con i punti. Se cambia chi è primo, solo allora: «Anna è prima». In tutto circa 4 secondi; 2 se hanno risposto
  tutti uguale.
- **Telefono**: la tua risposta resta d'oro con «Guarda la TV»; il verdetto arriva insieme alla TV, mai prima. Senza una TV
  collegata, la versione breve.
- **Nello stesso lavoro**: risposte più alte sul panno; pulsanti che riempiono il telefono; `data-evita` sul tempo; «Ultima
  domanda» prima della domanda e non sopra; via «Giusta per nessuno» quando c'è «Nessuno!».
- **Allo spareggio** chi è fuori risponde lo stesso, per gioco e senza punti: alla scoperta si vede che la nonna la sapeva.
- **Che cos'è**: solo regia. Per lo spareggio, una piccola aggiunta nostra che non cambia il risultato.
- **Complessità M**: `ui.js` (`frames`), `style.css`, `rules.js` (`pausa` uguale ai fotogrammi; `rispondi` del pubblico).
- **Rischi**: l'ordine in cui si spengono le sbagliate può far capire la giusta mezzo secondo prima: a domanda chiusa non
  dà vantaggi. Alla decima domanda può stancare: per questo la versione da 2 secondi.
- **Accettazione**: in ogni fotogramma prima dell'ultimo, TV e telefono non contengono `qz-giusta` né i punti nuovi;
  `pausa` = somma dei fotogrammi; nessuna scena sopra domanda, tempo o risposte a 1920×1080 e 1280×720; con «meno
  movimento» un solo passaggio; il pubblico dello spareggio non cambia mai `points`.

### P1 · 4. L'argomento lo sceglie chi è ultimo
- Dopo le domande 3, 6 e 9 la TV mostra **tre argomenti enormi** e «Sceglie Carla». Carla ha 8 secondi e tre pulsanti; gli altri
  gridano. Se non sceglie, decide il caso. Poi arrivano domande di quell'argomento.
- **Che cos'è**: PROPOSTA NOSTRA, spunto dal voto di categoria già annotato in `idee-dai-quiz-da-salotto.md`. Opzione
  spenta, solo con «Tutte». Meglio del voto a ogni domanda: una scelta sola, più corta, e fa sorridere chi è indietro.
- **Beneficio**: il momento di chi perde. Aiuta poco nei punti, ed è un bene: non regala niente.
- **Complessità M**: una fase «scelta» in `rules.js`; `setup` prepara, segrete, le domande dei tre argomenti; `ui.js`, `bot.js`,
  `guide.js`. **Rischio**: a pari ultimi serve una regola (il caso della partita, non il posto).
- **Accettazione**: solo l'ultimo ha la mossa `scegli`; stesso seme e stesse mosse, stessa partita; le domande degli argomenti non
  scelti non compaiono mai nella vista; con l'opzione spenta il registro è identico a oggi.

### P2 · 5. Il jolly
- Ognuno ne ha **uno a partita**. Durante la scoperta il telefono propone «Raddoppia la prossima»: finalmente qualcosa da fare.
  Sulla TV la pedina di chi l'ha giocato ha una stella. Risposta giusta: punti doppi. Sbagliata: jolly perso, nessun punto tolto.
- **Che cos'è**: variante documentata del quiz da locale [1][2], adattata: una domanda invece di un giro. Opzione spenta.
- **Bilanciamento** (simulato): la rimonta cresce poco, chi è in testa dopo 7 vince il 75% invece del 76%; con «1 punto a tutti»
  86 invece di 90. Vale per il gesto e la tensione, non come aiuto: non va raccontato come una rimonta.
- **Complessità M**: `rules.js`, `ui.js`, `bot.js`. Nei testi «jolly» e «raddoppia», mai parole da scommessa.
- **Accettazione**: un jolly per posto; mai giocabile a domanda aperta; mai allo spareggio; punti esatti nel registro.

### P2 · 6. A squadre
- Due squadre (posti alterni, come nei Mimi). Ognuno tocca la sua risposta e sul telefono vede quelle **dei compagni**, mai degli
  avversari; finché la domanda è aperta può cambiarla. Vale la risposta più scelta; a pari, quella toccata per prima. Risposta
  giusta 2 punti, 3 alla squadra che si è decisa per prima. La TV mostra due colori e due numeri giganti.
- **Che cos'è**: la forma documentata del quiz di gruppo [1][2][3]; la maggioranza sul telefono è PROPOSTA NOSTRA. Modo a parte, da
  4 giocatori, spento.
- **Beneficio**: è il quiz che si gioca davvero sul divano: si discute, e il bambino conta quanto il nonno.
- **Complessità L**: `rules.js` (squadre, vista per posto, risultato), `ui.js`, `bot.js`, `guide.js`, leghe e serata in `table.js`.
- **Rischi**: gli avversari sentono le voci: fa parte del gioco. Con squadre dispari chi è di più ha un piccolo vantaggio.
- **Accettazione**: nella vista di un posto le scelte dei compagni sì, degli avversari e nella TV no, finché la domanda è aperta;
  `teams` nella vista e `winners` per squadra, come nei Mimi.

**Scartate per ora**: disturbare un avversario (in casa giocano anche nonni che vedono poco); rubare punti [9]; finale che cambia
tutto (critica documentata: chi domina può perdere all'ultimo [10]); mini-giochi tra le domande (un altro gioco); domande scritte
dalla famiglia (bella, ma prima servono controllo dei testi e regole per i minori).

## 6. La sola cosa da fare
**La proposta 1: il tavolo tiene il tempo e il quiz va avanti da sé.** Toglie l'ingiustizia più facile da provocare, un punto di
rottura e dieci tocchi inutili, ed è la base della suspense. Nello stesso giro, perché costano minuti: l'ordine dei computer e le
sei domande della tabella 4.1.

## 7. Fonti
**Limite**: da questa sessione le pagine non si aprono (la rete blocca Wikipedia e il sito [3]; dopo quei tentativi mi sono
fermato). Le fonti sono state lette **attraverso i risultati del motore di ricerca**, non pagina per pagina: prima di scrivere
regole definitive su squadre e jolly vanno rilette.

1. https://en.wikipedia.org/wiki/Pub_quiz
2. https://www.paulsquiz.com/quiz-advice-and-tips-mainmenu-199/203-trivia-quiz-resources/41-quiz-advice/2276-running-a-pub-quiz
3. https://support.kahoot.com/hc/articles/115002303908
4. https://www.avvenire.it/agora/pagine/stille-nacht-batte-mozart · https://blogs.transparent.com/italian/astro-del-ciel/
5. https://cambridge.org/core/books/cultural-legacy-of-the-royal-game-of-the-goose/italian-games-to-the-end-of-the-19th-century/AE11821E4678773568D682AED28D882E · https://www.ilfattoquotidiano.it/2018/01/04/il-gioco-delloca-con-le-sue-2-495-versioni-e-oltre/4072814/
6. https://www.focusjunior.it/news/7-giochi-di-natale-da-fare-in-casa-con-amici-e-famiglia-senza-comprare-nulla/ · https://ahaslides.com/it/blog/family-christmas-quiz-for-kids
7. https://thecanadianencyclopedia.ca/en/article/igloo · https://en.wikipedia.org/wiki/Igloo
8. https://www.nostrofiglio.it/feste/natale/candele-dell-avvento-significato-e-colori · https://www.avvenire.it/chiesa/pagine/i-re-magi-erano-tre
9. https://en.wikipedia.org/wiki/Buzz!:_Quiz_World
10. https://www.commonsensemedia.org/game-reviews/trivial-pursuit-live-2 (e le recensioni in `docs/gaming-hub/quiz/idee-dai-quiz-da-salotto.md`) · piazza Navona: https://www.turismoroma.it/it/node/180308

## Realizzato (22/12/2026)
**Che cosa c'è adesso** (`games/quiz/`; prove in `test/games/quiz.test.mjs`)
- **QUI-1.** Il tempo lo tiene il tavolo (`automatica`): allo scadere chiude lui la domanda e, 6 secondi dopo la scoperta
  (`LETTURA`, contati da quando è finita: `pausa`), passa alla domanda dopo, anche senza fretta. Con un tempo nessuna persona ha
  «Chiudi». Il capotavola tocca il tempo («Avanti 6») per andare avanti prima: la mossa del tavolo porta `tavolo: true`, così
  `legalAt` non gli toglie la sua. Con tutti i telefoni scollegati si aspetta. `orologio.js` non c'è più.
- **QUI-2.** I computer rispondono in ordine diverso a ogni domanda (`giroComputer`, dal seme) e dentro il tempo scelto (`pensa`).
  I punti 3·2·1 non sono cambiati (QUI-2b rimandata).
- **QUI-3.** La scoperta in tre colpi (`scoperta.js`, 1,5-4,8 secondi): le pedine sulle risposte, le sbagliate che si spengono, la
  giusta. Con la TV collegata il telefono dice «Guarda la TV» e non anticipa il verdetto. Allo spareggio gli altri rispondono per gioco.
- **QUI-7.** Corrette le sei domande della tabella 4.1; 19 domande nuove: «Inverno e casa» ne ha 44, in tutto sono 161.
- **Difetto 6.** «Ultima domanda», «Spareggio», «Tutti giusti!», «Nessuno!» e «In testa: Anna» hanno un posto accanto al tempo e non
  coprono niente. Tra la domanda e la scoperta le risposte non si spostano (misurato nelle foto).
- **Difetto 9.** Se nessuno fa punti non vince nessuno: `winners` vuoto e pari; il titolo è «Nessuno ha fatto punti».

**Non fatto**: la conferma su «Chiudi» senza fretta (l'incarico chiedeva il comportamento di prima); i 6 secondi non si allungano con
il ritmo «calmo», perché sono un tempo `fisso`.

**Limiti noti** (servono modifiche a `table.js`): con più persone al tavolo il computer seduto subito dopo di loro risponde per primo
un po' più spesso; con 10 secondi e il ritmo «calmo» stanno nel tempo circa 3 computer, dal quarto qualcuno resta muto.

**Non verificato**: telefoni e TV veri, iPhone, una partita intera nel browser (le foto sono viste ferme; il giro completo è provato
solo in `node`, con il tavolo vero di `table.js`), Chromium 94. Una partita cominciata prima dell'aggiornamento continua, ma il
«Controlla la partita» può non tornare, perché sono cambiati il mazzo delle domande e le mosse valide.

**Fonti delle domande nuove** (lette nei risultati del motore di ricerca, non aprendo le pagine)
- Ermellino: greenstyle.it/ermellino-310113.html, ilpost.it/2024/02/08/ermellini · giorni della merla (le date cambiano, perciò «alla
  fine di gennaio»): ilpost.it/2021/01/28/giorni-della-merla, 3bmeteo.com · gatto delle nevi: panorama.it
- Cortina 1956: olympics.com/en/olympic-games/cortina-d-ampezzo-1956 · hockey: geopop.it · biathlon:
  ilpost.it/2023/01/26/biathlon-successo, geopop.it · Monte Bianco: it.euronews.com, italia.it
- Solstizio: geopop.it, meteoam.it · bucaneve: cosedicasa.com, lapresse.it · Orione: play.inaf.it · aurora: meteoweb.eu, starwalk.space
- Orso polare: focusjunior.it, education.nationalgeographic.org · merino e cachemire: en.wikipedia.org/wiki/Cashmere_wool, unionesarda.it
- Barometro: focus.it, meteoweb.eu · canna fumaria: edilizia.com, studiomadera.it · sale sulle strade: focus.it, geopop.it
- **Non cercate** (conoscenza comune): il Polo Sud è in Antartide; febbraio bisestile ha 29 giorni.
