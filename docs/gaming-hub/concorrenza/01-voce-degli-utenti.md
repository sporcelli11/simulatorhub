# Concorrenti: che cosa dicono gli utenti, e che cosa fare in Tavolata

Data: 05/12/2026. Autore: agente della ricerca sui concorrenti (voce degli utenti, passo finale).
Che cosa contiene: i problemi che gli utenti dei giochi di carte italiani raccontano nelle recensioni e nelle
discussioni, come falliscono i concorrenti, dove sta Tavolata oggi (con la prova nel codice), un backlog con i
punteggi e che cosa realizzare subito. Nessun file del repository è stato modificato.

Documenti vicini: `docs/gaming-hub/redesign/01a-benchmark-italia.md` e `01b-benchmark-mondo.md` confrontano le
funzioni provate a mano. Qui contano le parole degli utenti: non si ripete quel confronto.

## Come leggere questo rapporto

- **[verificato]**: si vede nei dati raccolti (recensioni, discussioni, pagine) oppure nel codice di Tavolata, con il
  link o il file e la riga.
- **[ipotesi]**: è una mia interpretazione dei dati, oppure una cosa che non ho provato.
- **[raccomandazione]**: che cosa propongo di fare.
- «78/200» vuol dire: 78 elementi su 200 del campione parlano del tema. Lo stesso elemento può contare in più schemi.
  La codifica è a mano, un codificatore per fonte: i conteggi valgono più o meno qualche unità.
- Uno schema è **ricorrente** se compare in almeno 3 elementi indipendenti o in 2 fonti diverse; altrimenti è
  **isolato**.
- Citazioni nella lingua originale, al massimo 200 caratteri, senza nomi utente. Accanto: prodotto, fonte, voto e data
  quando ci sono, e il link alla scheda o alla discussione.
- Le note grezze (recensioni raccolte, codifica, conteggi, lettura del codice, simulazioni `sim-rete.mjs`,
  `sim-specchio.mjs`, `sim-coppie.mjs`) sono rimaste fuori dal repository, che è pubblico: contengono testi di
  persone. Qui ci sono solo citazioni brevi senza nomi. Per rifare una simulazione basta il codice citato nel §5.1.

---

## 1. In breve

- **Campione** [verificato]: circa 4.500 recensioni (Google Play e App Store Italia, più alcune schede USA per
  AirConsole, Board Game Arena e cardgames.io; Trustpilot; opinioni.it) e circa 110 discussioni pertinenti su Reddit,
  su più di 25 prodotti. Raccolte il 05/12/2026 con Apify.
- **I reclami più frequenti** [verificato]: blocchi e uscite che fanno perdere la partita (999 menzioni), troppa
  pubblicità (814), mazzo e computer «truccati» (736), chi abbandona o temporeggia (322), chat con sconosciuti
  tossica (292), monete e gettoni che razionano il gioco (266), computer spacciati per persone (218).
- **Tavolata evita per progetto quasi tutta la parte economica e sociale** [verificato nel codice]: niente
  pubblicità, monete, abbonamenti, limiti giornalieri, chat, matchmaking pubblico, tempo per turno. Però non lo dice
  da nessuna parte: nell'interfaccia non c'è né «gratis» né «pubblicità».
- **Tre difetti sul momento d'uso centrale** [verificato con simulazioni sul codice vero]: dopo circa 3 secondi senza
  rete il telefono dice «Tavolo non trovato» e dimentica il tavolo; «Usa questo schermo come tavolo» lascia un
  giocatore fantasma e la partita si blocca; due amici con due computer sono sempre avversari nei giochi a coppie.
- **La TV come tavolo non compare quasi mai** [verificato]: 0 recensioni su circa 3.100 italiane parlano di TV,
  Chromecast o AirPlay. [ipotesi] Nessuno la offre bene. AirConsole e Jackbox mostrano dove si rompe: muro a
  pagamento quando il gruppo si siede, collegamento tra TV e telefoni, ritorno al proprio posto.
- **Il computer** [verificato]: gli utenti lo accettano, non quando è nascosto; nei giochi a coppie lo giudicano da
  come rispetta le convenzioni del compagno.
- **Backlog**: 34 voci, 26 si possono fare subito (taglia S o M, nessuna infrastruttura nuova, nessun conflitto con
  le regole). In testa: il tavolo che non sparisce (#1), le coppie (#3), lo specchio senza fantasma (#4),
  «Questo schermo è il tavolo» (#5), chi manca si vede (#6).
- **La voce con più valore che aspetta una decisione** [raccomandazione]: il «mazzo sigillato» (#2), una prova di
  mescolamento onesto che chiunque può controllare. Nessun concorrente la dà.
- **Stagione** [verificato]: 49 recensioni di Tombola su 81 sono di dicembre o gennaio. [raccomandazione] La Smorfia
  al banco (#12) vale la pena adesso, se l'elenco si verifica in tempo.

---

## 2. Concorrenti analizzati

| Concorrente | Che cosa è | Perché è nel campione |
|---|---|---|
| **WhatWapp** («la Sfida»: Scopa, Briscola, Burraco, Tressette) | App italiane più scaricate (Scopa oltre 10 milioni, vedi 01a) | È il riferimento del giocatore medio. Scopa e Burraco hanno monete in palio, Briscola e Tressette no: un confronto naturale sull'effetto dell'economia di gioco |
| **Spaghetti Interactive «Più»** (Scopa, Briscola, Burraco, Scala 40, Scopone, Tressette) | Sei app e un sito, tutti i giochi italiani | Ha tutti i nostri giochi, chat aperta tra sconosciuti e monete aggiunte nel 2025: si vede il prima e il dopo |
| **Dal Negro** (Digitalmoka: Scopa, Briscola) | App del marchio storico delle carte | Mazzi regionali ufficiali; redesign del 2024 che ha tolto funzioni amate |
| **Jogatina** (Burraco Italiano) | App di Burraco con VIP e gruppi | Burraco con abbonamento, aggiornamenti forzati del 2025 |
| **Scala 40 (DT)** e **Scala 40 Online** | Due app di Scala 40 | La Scala 40 è tra i giochi più giocati; molte liti su regole regionali e conti |
| **App di Sette e mezzo** (i7mezzo, escogitare, cadev, eliazavatta) | Piccole app | Gioco stagionale del catalogo, poche alternative |
| **App di Tombola** (Tombola Online di roffo, Il Paniere, My Tombola, PulviTombola, FalcoCarte) e **iMercanteInFiera** | Piccole app | Giochi delle feste del catalogo; c'è un concorrente che usa il PC sulla TV come tabellone (Tombola in Famiglia, solo testo promozionale) |
| **cardgames.io** | Sito e app gratis, senza account, con pubblicità | Mostra che il sospetto di mazzo truccato resta anche senza denaro |
| **Board Game Arena** | Grande piattaforma web con Premium | Muri a pagamento per giocare nella stessa casa, moderazione contestata, tempi per turno |
| **Burraconline / Burraco e Pinelle**, **GameTwist**, **PlayOK** | Siti con abbonamenti o valuta virtuale | Voce degli utenti su Trustpilot e opinioni.it, limiti di partite al giorno |
| **Ludopoli, Burracoreale, Flashgames, Sisal** | Siti italiani di giochi di carte | Pochi elementi (opinioni.it, Reddit): limiti al giorno, registrazione, giochi di carte di un operatore del gioco |
| **AirConsole** | TV più telefoni come controller | Il modello più vicino a Tavolata: si vede che cosa si rompe (muri, collegamento, lentezza) |
| **Jackbox** | Giochi di gruppo con il telefono come controller | Riferimento per «entri con un codice»; problemi di ritorno al posto e di gioco a distanza |
| **PlayingCards.io, Trickster Cards** | Tavoli di carte virtuali | Pochi elementi; regole della casa e accesso senza registrazione |
| **BrisKola** e un progetto «TV come tavolo di carte» | Progetti indipendenti presentati su Reddit nel 2026 | Commenti diretti a un concetto vicino a Tavolata |

Fatti di mercato, non voce degli utenti e non contati: nel 2025-2026 playcosy, burracozzy, Burraco Arena,
briscola.ai, BrisKola e Jogada si presentano come gratis, senza pubblicità e senza registrazione; playcosy promette un
«mazzo sigillato che puoi controllare» [verificato, solo testi promozionali visti nei risultati di ricerca].

---

## 3. Fonti consultate

| Fonte | Prodotto | Quanti elementi | Actor o metodo | Link |
|---|---|---|---|---|
| Google Play Italia | WhatWapp: Scopa, Briscola, Burraco, Tressette | 800 (200 per app, ordinate per utilità) + 400 recenti (100 per app, in parte sovrapposte, contate a parte) | thewolves/google-play-reviews-scraper | [Scopa](https://play.google.com/store/apps/details?id=com.WhatWapp.Scopa&hl=it&gl=IT) · [Briscola](https://play.google.com/store/apps/details?id=com.WhatWapp.Briscola&hl=it&gl=IT) · [Burraco](https://play.google.com/store/apps/details?id=com.WhatWapp.BurracoOnline&hl=it&gl=IT) · [Tressette](https://play.google.com/store/apps/details?id=com.WhatWapp.Tressette&hl=it&gl=IT) |
| Google Play Italia | Spaghetti Interactive, 6 app «Più» | 1.217 uniche (150 per utilità + 80 recenti per app, doppioni tolti) | thewolves/google-play-reviews-scraper | [Scopa Più](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scopapiu&hl=it&gl=IT) · [Briscola Più](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.briscolapiu&hl=it&gl=IT) · [Burraco Più](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.burracopiu&hl=it&gl=IT) · [Scala 40 Più](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scala40piu&hl=it&gl=IT) · [Scopone Più](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scoponepiu&hl=it&gl=IT) · [Tressette Più](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.tressettepiu&hl=it&gl=IT) |
| Google Play Italia | Dal Negro: Scopa 194, Briscola 181 | 375 | thewolves/google-play-reviews-scraper | [Scopa](https://play.google.com/store/apps/details?id=com.digitalmoka.scopadalnegro&hl=it&gl=IT) · [Briscola](https://play.google.com/store/apps/details?id=com.digitalmoka.briscoladalnegro&hl=it&gl=IT) |
| Google Play Italia | Jogatina Burraco 187, Scala 40 DT 150, Scala 40 Online 150 | 487 | thewolves/google-play-reviews-scraper | [Jogatina](https://play.google.com/store/apps/details?id=com.jogatina.buracoitaliano&hl=it&gl=IT) · [DT](https://play.google.com/store/apps/details?id=it.dt.scala40.ui&hl=it&gl=IT) · [Online](https://play.google.com/store/apps/details?id=air.br.com.scala40.mobile&hl=it&gl=IT) |
| Google Play Italia | Sette e mezzo (4 app) 77, Tombola (5 app) 83, iMercanteInFiera 2 | 162 | thewolves/google-play-reviews-scraper | [i7mezzo](https://play.google.com/store/apps/details?id=com.doclouisjones.u7mezzo&hl=it&gl=IT) · [Tombola Online](https://play.google.com/store/apps/details?id=io.roffo.tombolaonline&hl=it&gl=IT) · [Il Paniere](https://play.google.com/store/apps/details?id=com.mobilesafeapps.tombola&hl=it&gl=IT) |
| App Store Italia | Scopa La Sfida, Briscola Online (WhatWapp), Scopa Più, Burraco Più, Burraco Jogatina, Scopa Dal Negro | 900 (150 più recenti per app) | thewolves/appstore-reviews-scraper (id trovati con apify--web-search) | [Scopa La Sfida](https://apps.apple.com/it/app/scopa-la-sfida-online/id827784354) · [Briscola Online](https://apps.apple.com/it/app/briscola-online/id922528258) · [Scopa Più](https://apps.apple.com/it/app/scopa-pi%C3%B9-giochi-di-carte/id718081110) · [Burraco Più](https://apps.apple.com/it/app/burraco-pi%C3%B9-giochi-di-carte/id1282977975) · [Jogatina](https://apps.apple.com/it/app/burraco-italiano-jogatina/id642612833) · [Dal Negro](https://apps.apple.com/it/app/scopa-dal-negro/id706034551) |
| Google Play Italia e USA | AirConsole (controller IT 100, US 70; app TV US 50) | 220 | thewolves/google-play-reviews-scraper | [controller](https://play.google.com/store/apps/details?id=com.airconsole.controller) · [TV](https://play.google.com/store/apps/details?id=com.airconsole.androidtv) |
| Google Play Italia e USA | Board Game Arena (IT 24, US 70), cardgames.io (US 60) | 154 | thewolves/google-play-reviews-scraper | [BGA](https://play.google.com/store/apps/details?id=com.boardgamearena.bgaapp) · [cardgames.io](https://play.google.com/store/apps/details?id=io.cardgames.app) |
| Reddit | AirConsole, Jackbox, Board Game Arena, tavoli virtuali, «TV come tavolo» | circa 70 discussioni | automation-lab/reddit-scraper | per esempio [r/SideProject](https://www.reddit.com/r/SideProject/comments/1xd26rn/i_built_a_gamenight_app_where_the_tv_is_the_card/) · [r/jackboxgames](https://www.reddit.com/r/jackboxgames/comments/1yd0ji5/rejoin/) |
| Reddit | Comunità italiane (r/italy, r/Italia, r/italygames, r/CasualIT, ricerca libera) | 298 post e 1.997 commenti letti, circa 45 discussioni pertinenti, 3 lette per intero | automation-lab/reddit-scraper | [BrisKola](https://www.reddit.com/r/italygames/comments/1txcuka/ho_fatto_una_versione_online_della_briscola/) · [Sisal](https://www.reddit.com/r/Italia/comments/14t7yzd/sisalit_giochi_di_carte/) · [r/italy](https://www.reddit.com/r/italy/comments/gord96/giochi_di_carte_italiani_online/) |
| Trustpilot | Board Game Arena 50, cardgames.io 36, Burraconline 40, GameTwist 40, PlayOK 6, Jackbox 4, AirConsole 1 | 177 | automation-lab/trustpilot | [BGA](https://www.trustpilot.com/review/boardgamearena.com) · [cardgames.io](https://www.trustpilot.com/review/cardgames.io) · [Burraconline](https://www.trustpilot.com/review/www.burraconline.com) · [GameTwist](https://www.trustpilot.com/review/www.gametwist.com) |
| opinioni.it | Burraconline / Burraco e Pinelle | 17 | apify--web-fetch | [opinioni.it](https://opinioni.it/burraconline/) |
| Ricerca web | Nuovi concorrenti, Tombola in Famiglia, pagine di regole | circa 20 ricerche | apify--web-search, apify--web-fetch | fatti di mercato, non contati come voce degli utenti |
| Codice di Tavolata | Repository, ramo `lavoro/scene` (HEAD 2cdb304) | 55 prove, 3 simulazioni | lettura del codice; simulazioni node sui moduli veri | file e righe nella sezione 5 |

Spesa Apify dichiarata dai raccoglitori: circa 0,13 + 0,3 + 0,2 + 0,1 + 1,6 USD, più una cifra non riportata per la
ricerca su AirConsole, Jackbox e BGA; sotto il tetto di 3 USD. Questo passo finale non ha fatto richieste esterne.

---

## 4. Schemi ricorrenti

35 schemi, raggruppati per area. In ogni schema problema, fallimenti dei concorrenti, prove e frequenza sono
[verificato] nei dati; le righe marcate [ipotesi] sono mie interpretazioni. Tutti i 35 schemi superano la soglia di
ricorrenza; dove una parte è isolata, lo scrivo.

### 4.1 Equità: mazzo, computer, conti

#### P01 · Il mazzo e il computer sembrano truccati

- **Problema dell'utente.** Dopo una serie di sconfitte, o quando l'avversario ha sempre il settebello, le pinelle o i
  jolly, il giocatore decide che il mescolamento è pilotato o che il computer vede le sue carte. Smette di fidarsi e
  se ne va.
- **Come falliscono i concorrenti.** Rispondono con frasi fisse («il gioco non è manipolato»; 27 risposte di Spaghetti
  dicono che è casuale) e non danno prove. Da Dal Negro e Spaghetti il livello più alto si legge come «carte migliori
  al computer», non come gioco più bravo.
- **Prove.**
  - «Mi sa molto di truffa, algoritmo pilotato che ti fa perdere le partite, monete e gettoni per poi costringerti all'acquisto forzato per continuare a giocare.» Scopa La Sfida (WhatWapp), Google Play, 1/5, 489 voti utili, 16/02/2025. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Scopa&hl=it&gl=IT)
  - «È giusto aumentare la difficoltà, ma dovrebbe avvenire rendendo l'avversario più bravo, non manipolando le carte e rendendo il giocatore impotente.» Scopa Dal Negro, Google Play, 2/5, 22/09/2026. [Scheda](https://play.google.com/store/apps/details?id=com.digitalmoka.scopadalnegro&hl=it&gl=IT)
  - «For 15 games I kept track of doubles rolled by me and the AI ... AI rolled 73 doubles to my 50, and won 10 games to my 5.» cardgames.io, Google Play USA, 3/5, 19/03/2021. [Scheda](https://play.google.com/store/apps/details?id=io.cardgames.app)
- **Frequenza.** 736 menzioni, 5 fonti. WhatWapp 187/800 (Scopa 78 e Burraco 68, con monete in palio; Briscola 25 e
  Tressette 16, senza). Spaghetti 125/1217, stabile nel 2026 (9,4%). Altre app Play 216/1024 (Scala 40 Online 57/150,
  Scopa Dal Negro 52/194, Briscola Dal Negro 48/181). App Store 112/900. cardgames.io 21/66. Trustpilot e opinioni.it
  72/193. Reddit (Sisal) 3.
- **Stato.** [verificato ricorrente]. È il reclamo più diffuso in tutte le fonti. [ipotesi] Il sospetto è più forte
  dove ci sono monete in palio, ma la gratuità non lo cancella: cardgames.io è contro il computer e senza denaro.

#### P02 · Gli utenti vogliono controllare da soli: le carte prese, un mescolamento verificabile

- **Problema dell'utente.** Senza un modo di controllare il conto o le mani, ogni mano storta diventa un'accusa. Il
  metro di paragone è il tavolo vero con le carte vere.
- **Come falliscono i concorrenti.** Nessuno dà una prova; WhatWapp e Spaghetti rispondono a parole. Alcuni contano
  male («conta 39 carte»).
- **Prove.**
  - «Perchè a fine partita non possiamo vedere le carte prese? Non credo che il computer sia sempre preciso, sarebbe più trasparente poter vedere le carte che ho raccolto» Scopa Dal Negro, App Store, 2/5, 31/10/2026. [Scheda](https://apps.apple.com/it/app/scopa-dal-negro/id706034551)
  - «ho una forte impressione che il mescolamento del mazzo non sia casuale! Vi consiglio vivamente di fare un controllo statistico!!!» Scopa Dal Negro, App Store, 3/5, 31/08/2025. [Scheda](https://apps.apple.com/it/app/scopa-dal-negro/id706034551)
  - «Gioco falsato, gli abbonati prendono anche 8 pinelle e tu niente, si vedono chiusure servite alla prima mano... Sui tavoli da gioco non succede mai.» Burraconline, Trustpilot, 1, 28/01/2024. [Pagina](https://www.trustpilot.com/review/www.burraconline.com)
- **Frequenza.** 12 menzioni, 4 fonti: App Store 7/900 (vedere le carte prese, controllo statistico, conti
  sbagliati); Trustpilot, opinioni.it, Reddit e PlayOK 5 (il tavolo vero come metro).
- **Stato.** [verificato ricorrente] (2 fonti o più). [ipotesi] È il rimedio che gli utenti stessi propongono per P01.

#### P18 · Conti automatici sbagliati ed errori di regola letti come truffa

- **Problema dell'utente.** L'app dimentica il buongioco, dà la primiera all'avversario, conta l'asso a volte 1 e a
  volte 11, blocca una mossa valida. Per chi conosce il gioco, un errore di regola sembra una frode.
- **Come falliscono i concorrenti.** Tressette WhatWapp non riconosce le accuse (ancora 9/100 tra le recenti 2024-2026);
  Scala 40 Online sbaglia i conti di chiusura; Dal Negro lascia al computer una scelta di presa che al giocatore è
  vietata.
- **Prove.**
  - «spesso non dichiara i buongioco oppure li sottostima (es. quattro "2" ne dichiara solo tre, oppure si dimentica proprio di dichiararli e non segna il punteggio esatto).» Tressette (WhatWapp), Google Play, 4/5, 37 voti utili, 06/06/2020. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Tressette&hl=it&gl=IT)
  - «se in tavola c'è 10 e due 5 e il banco ha il 10 sceglie se prendere i due 5 invece il giocatore è obbligato a prendere il 10» Scopa Dal Negro, Google Play, 1/5, 26/06/2026. [Scheda](https://play.google.com/store/apps/details?id=com.digitalmoka.scopadalnegro&hl=it&gl=IT)
  - «the app has prevented me from completing legal plays... it makes the game feel rigged or buggy» cardgames.io, Trustpilot, 1, 17/05/2025. [Pagina](https://www.trustpilot.com/review/cardgames.io)
- **Frequenza.** 120 menzioni, 4 fonti: Tressette WhatWapp 41/200, Scala 40 Online 34/150, Spaghetti 15, Dal Negro 10,
  Jogatina 8, Sette e mezzo (escogitare) 4, App Store 3, Trustpilot e opinioni.it 4, BGA 1.
- **Stato.** [verificato ricorrente]. [ipotesi] Alcuni «errori» sono varianti regionali o malintesi (P17). Il dettaglio
  dei punti deve essere giusto e visibile a ogni smazzata.

### 4.2 Pubblicità, monete, abbonamenti, muri

#### P03 · Monete e gettoni in palio razionano il gioco e sembrano «paghi e vinci»

- **Problema dell'utente.** Si mettono monete o gettoni in palio a ogni partita, si perdono con la sconfitta, e per
  continuare bisogna aspettare, guardare pubblicità o comprare. Le sconfitte sembrano fatte apposta per vendere.
- **Come falliscono i concorrenti.** WhatWapp chiede 4 gettoni e ne rende 5. Spaghetti ha aggiunto le monete nel 2025 e
  le presenta come deterrente contro chi abbandona. Burraconline Elite dà più punti a chi paga. Le app WhatWapp senza
  economia (Briscola, Tressette) hanno 0 reclami sull'economia e molti meno sospetti di mazzo truccato.
- **Prove.**
  - «per giocare servano 4 gettoni. Se perdi, li perdi, se vinci ne vinci 5, quindi ne guadagni uno... i gettoni li finisci e per recuperarli o aspetti due giorni o provi a vincerli o li compri.» Scopa La Sfida (WhatWapp), Google Play, 3/5, 29/10/2026. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Scopa&hl=it&gl=IT)
  - «con l'aggiunta delle monete è diventato come tutti gli altri giochi» Briscola Più (Spaghetti Interactive), Google Play, 1, 02/08/2025. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.briscolapiu&hl=it&gl=IT)
- **Frequenza.** 266 menzioni, 4 fonti: WhatWapp Scopa e Burraco 115/400; Spaghetti 34/1217 (28 da maggio 2025); App
  Store 53/900 (Burraco Più: 6 recensioni arrabbiate in due settimane dopo le monete, marzo 2025); Jogatina 15/187;
  Scala 40 Online 24/150; Burraconline Elite 18/106; GameTwist 7/40.
- **Stato.** [verificato ricorrente]. [ipotesi] Anche una valuta senza valore aggiunge tensione e fa sembrare
  costruite le sconfitte. Vale per i gettoni di Tavolata: devono restare dentro la partita.

#### P04 · Pubblicità troppe e troppo lunghe, che rompono la partita

- **Problema dell'utente.** Un video dopo ogni partita, a volte a metà mano, prende più tempo del gioco. La pubblicità
  blocca l'app, fa perdere i punti, copre le carte, consuma il tempo del turno, fa cacciare per inattività.
- **Come falliscono i concorrenti.** Togliere la pubblicità a pagamento non sempre funziona (P06). Dal Negro ha messo
  pubblicità a metà partita nel 2026.
- **Prove.**
  - «Ogni partita una pubblicità, su 10 minuti 7 sono di pubblicità!!! Troppo!!! passa la voglia di giocare.» Briscola Più (Spaghetti Interactive), Google Play, 2, 08/09/2026. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.briscolapiu&hl=it&gl=IT)
  - «quando la prima mano è tua, è talmente lunga che fa scadere il tempo per il lancio della carta…» Briscola Online (WhatWapp), App Store, 1/5, 25/11/2023. [Scheda](https://apps.apple.com/it/app/briscola-online/id922528258)
  - «i banner coprono interamente le carte degli avversari, quindi si gioca al buio.» Burraco Italiano Jogatina, App Store, 1/5, 16/11/2023. [Scheda](https://apps.apple.com/it/app/burraco-italiano-jogatina/id642612833)
- **Frequenza.** 814 menzioni, 4 fonti: WhatWapp 163/800 (primo tema tra le recenti di Briscola, 29/100); Spaghetti
  290/1217 (26% delle recensioni 2026; primo motivo tra 128 che se ne vanno, 46); Dal Negro 85/375; Jogatina 58/187;
  App Store 179/900 (primo motivo dichiarato di disinstallazione, circa 24 su 61); AirConsole 20; cardgames.io 11/60;
  Trustpilot e Reddit 8. Sottoinsiemi che rompono la partita (non sommati): Spaghetti 48, App Store 24.
- **Stato.** [verificato ricorrente].

#### P05 · Pubblicità di casinò, porno e truffe nei giochi di famiglia

- **Problema dell'utente.** Genitori e giocatori vedono pubblicità di casinò online, slot, guadagni finti e contenuti
  per adulti in giochi che fanno anche bambini e ragazzi.
- **Come falliscono i concorrenti.** Rispondono di segnalare la pubblicità all'assistenza dell'app.
- **Prove.**
  - «pubblicità invadenti dopo ogni partita, spesso porno o scam di finti guadagni. Così passa la voglia di giocare.» Scopa La Sfida (WhatWapp), Google Play, 1/5, 11/11/2026. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Scopa&hl=it&gl=IT)
  - «Ma non vi vergognate a mettere solo pubblicità di casinò online con l'esca del vinci tanto e facile? in questo gioco ci sono anche dei ragazzini» Tressette Più (Spaghetti Interactive), Google Play, 1, 13/09/2026. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.tressettepiu&hl=it&gl=IT)
- **Frequenza.** 22 menzioni, 2 fonti: WhatWapp 5/400 (una con 78 voti utili), Spaghetti 13/1217 (6 nel 2026), Dal Negro
  e Sette e mezzo (eliazavatta) 3, App Store 1.
- **Stato.** [verificato ricorrente]. [ipotesi] Pubblicità di gioco d'azzardo accanto a un gioco tradizionale
  contraddice il «mai denaro» e allontana le famiglie.

#### P06 · Abbonamenti e rimozione della pubblicità a pagamento rompono la fiducia

- **Problema dell'utente.** Chi ha pagato per togliere la pubblicità la vede ancora. Un acquisto unico diventa un
  abbonamento mensile. Foto del profilo, messaggi e perfino «segnala» o «blocca» sono dietro Gold, VIP o Premium.
- **Come falliscono i concorrenti.** Spaghetti mette le funzioni di sicurezza dietro Gold (14 recensioni); Dal Negro Pro
  pagato e pubblicità ancora presente; VIP a 2,99 euro a settimana senza opzione a vita.
- **Prove.**
  - «Pagato per un anno senza pubblicità, ma continua ad esserci!!! Come mai?» Scopa Dal Negro, App Store, 1/5, 13/09/2025. [Scheda](https://apps.apple.com/it/app/scopa-dal-negro/id706034551)
  - «acquistai la licenza per la rimozione delle pubblicità. Ora mi chiede un abbonamento mensile lasciamo perdere semplicemente ladri.» Scopa Più (Spaghetti Interactive), Google Play, 1, 13/06/2022. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scopapiu&hl=it&gl=IT)
  - «Many users only play during weekends, holidays, family gatherings, or special occasions» AirConsole, Google Play, 5/5, 25/06/2026. [Scheda](https://play.google.com/store/apps/details?id=com.airconsole.controller)
- **Frequenza.** 148 menzioni, 4 fonti: Spaghetti 57/1217, Dal Negro 9/375, App Store 26, WhatWapp 16, AirConsole 9,
  BGA 31 (Trustpilot, Play e Reddit).
- **Stato.** [verificato ricorrente]. [ipotesi] Un prodotto gratis senza niente da comprare toglie un'intera classe di
  reclami.

#### P07 · Il muro arriva quando il gruppo si siede

- **Problema dell'utente.** Le famiglie scoprono solo dopo aver preparato TV e telefoni che bisogna pagare per più di 2
  giocatori, per più di qualche minuto, per giocare dalla stessa casa o per più di 2-5
  partite al giorno.
- **Come falliscono i concorrenti.** AirConsole limita i gratuiti a 2 giocatori e a pochi minuti, pur scrivendo che non
  serve comprare niente. BGA blocca il gioco dallo stesso dispositivo o dallo stesso IP. Ludopoli 5 partite al giorno,
  Burraco e Pinelle 3, Burracoreale 2 senza registrazione.
- **Prove.**
  - «MA NON METTERE IL LIMITE DI 2 GIOCATORI SENZA ABBONAMENTO» AirConsole, Google Play, 2/5, 13/01/2024. [Scheda](https://play.google.com/store/apps/details?id=com.airconsole.controller)
  - «Scarico nel tv. Mi chiede di scaricare nel telefono e neanche permette una prova gratuita. Prima pagare. Ma lo sai solo dopo aver scaricato tutto.» AirConsole, Google Play, 1/5, 10/11/2020. [Scheda](https://play.google.com/store/apps/details?id=com.airconsole.controller)
  - «Not being able to play with local players without premium is nonsensical.» Board Game Arena, Google Play, 1/5, 28/05/2024. [Scheda](https://play.google.com/store/apps/details?id=com.boardgamearena.bgaapp)
- **Frequenza.** 130 menzioni, 4 fonti: AirConsole 119 recensioni Play su 220 (14 citano il limite di 2 giocatori; anche 6
  discussioni Reddit su 18 dicono lo stesso); BGA 6 (3/70 recensioni e 3 discussioni); Trustpilot 1; limiti
  giornalieri 4 (opinioni.it, Reddit).
- **Stato.** [verificato ricorrente]. [ipotesi] È proprio il momento d'uso di Tavolata: una famiglia davanti alla TV.

#### P35 · Niente pubblicità e niente denaro viene premiato, e i nuovi concorrenti lo promettono già

- **Problema dell'utente.** Chi trova un'app dove si gioca quanto si vuole, senza raccogliere monete, pagare o guardare
  pubblicità, la sceglie e lo scrive.
- **Come falliscono i concorrenti.** I grandi non lo offrono; i nuovi (playcosy, Burraco Arena, briscola.ai, BrisKola,
  Jogada) lo mettono in vetrina.
- **Prove.**
  - «Finalmente un gioco dove posso giocare a briscola tutte le volte che voglio senza bisogno di collezionare diamanti, monete, dobloni con giochi secondari o peggio pagando» Briscola (WhatWapp), Google Play, 5/5, 14/05/2020. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Briscola&hl=it&gl=IT)
  - «Senza ads e fronzoli vari ho fatto due partite nel tempo che ci avrei messo a farne mezza in altre piattaforme.» BrisKola, Reddit r/italygames, 05/06/2026. [Discussione](https://www.reddit.com/r/italygames/comments/1txcuka/ho_fatto_una_versione_online_della_briscola/)
  - «just the basic games without strenuous graphics, and no nickel and diming its users.» cardgames.io, Trustpilot, 5, 21/09/2026. [Pagina](https://www.trustpilot.com/review/cardgames.io)
- **Frequenza.** 28 menzioni, 4 fonti: App Store 9, Trustpilot e Reddit 11, DT Scala 40 6, WhatWapp 2.
- **Stato.** [verificato ricorrente]. [ipotesi] «Gratis, senza pubblicità, senza account» è apprezzato ma sta
  diventando il minimo. Il terreno meno conteso è il telefono come mano con la TV come tavolo, il gioco nella stessa
  stanza e la Tombola con la Smorfia.

### 4.3 Stabilità e rete

#### P08 · Blocchi a metà partita costano la partita, e l'assistenza dà la colpa alla rete

- **Problema dell'utente.** Il gioco si blocca, mostra un falso «connessione instabile» o butta fuori a metà partita,
  spesso mentre si vince. Si perdono la partita, le monete in palio o i progressi.
- **Come falliscono i concorrenti.** Risposte fisse («passa da Wi-Fi a 4G»), a volte chat bloccata a chi critica. BGA
  penalizza chi è stato scollegato. Briscola Online, a dicembre 2026, ha messo in vetrina il ritorno al tavolo dopo un
  blocco.
- **Prove.**
  - «spesso si blocca durante la partita e perdo la puntata. accade più o meno in una partita su cinque o sei.» Burraco La Sfida (WhatWapp), Google Play, 1/5, 22/11/2026. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.BurracoOnline&hl=it&gl=IT)
  - «è la sesta volta che durante le partite mi fa uscire, completamente a caso, mentre sto giocando, annullando tutto quello che ho fatto fino a prima.» Burraco Più (Spaghetti Interactive), App Store, 2/5, 24/10/2026. [Scheda](https://apps.apple.com/it/app/burraco-pi%C3%B9-giochi-di-carte/id1282977975)
  - «rispondono con le stesse risposte già impostate tutte uguali, che non dipende da loro , che è casuale» Burraco La Sfida (WhatWapp), Google Play, 1/5, 34 voti utili, 06/08/2026. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.BurracoOnline&hl=it&gl=IT)
- **Frequenza.** 999 menzioni, 4 fonti: WhatWapp 229/800 più 55 su risposte fisse; Spaghetti 224/1217 (Scala 40
  75/195); altre app Play 187/1024 (Jogatina 67 con un'interruzione di ottobre 2026); App Store 217/900 (Burraco Più
  72/150) più 15 «l'assistenza non risponde»; AirConsole 34; BGA 22; Trustpilot 16.
- **Stato.** [verificato ricorrente]. [ipotesi] Quando un blocco costa monete o classifica diventa un'accusa di truffa.

#### P09 · Lentezza che cresce con i telefoni, anche nella stessa stanza

- **Problema dell'utente.** Un turno dura un minuto, il gesto sul telefono arriva sullo schermo secondi dopo, e tutto
  peggiora quando si aggiungono telefoni, anche con la fibra e i giocatori nella stessa stanza.
- **Come falliscono i concorrenti.** Spaghetti passa dal server anche chi è nella stessa stanza; AirConsole è fluido solo
  con un telefono.
- **Prove.**
  - «App lenta, anche se la persona che si sfida si trova nella stessa stanza e dove la connessione è ottima!!» Scopa Più (Spaghetti Interactive), Google Play, 1, 19/12/2020. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scopapiu&hl=it&gl=IT)
  - «it's SUPER laggy, the only time that it isn't laggy is when only one phone is connected.» AirConsole, Google Play, 3/5, 27/12/2022. [Scheda](https://play.google.com/store/apps/details?id=com.airconsole.controller)
  - «Non e sincronizzato completamente, es. Io giro il telefono e dopo qualche secondo gira» AirConsole, Google Play, 4/5, 30/04/2020. [Scheda](https://play.google.com/store/apps/details?id=com.airconsole.controller)
- **Frequenza.** 163 menzioni, 2 fonti: Spaghetti 136/1217, quasi tutte 2020-2023 (solo 10/308 nel 2026; la recensione
  di Scopa più votata, 167 voti); AirConsole 27 (Play e Reddit).
- **Stato.** [verificato ricorrente]. [ipotesi] La latenza con molti telefoni è il rischio critico per un prodotto con
  il telefono come mano.

#### P10 · Una chiamata o lo schermo spento passano il turno al computer, e il posto non torna

- **Problema dell'utente.** Una chiamata, la tendina delle notifiche, lo standby o una galleria fanno giocare l'app al
  posto tuo o segnano una sconfitta. Tornare allo stesso posto con la stessa mano spesso non riesce.
- **Come falliscono i concorrenti.** Dal 2026 il Burraco WhatWapp passa in automatico con una chiamata, e l'assistenza
  dice che è voluto. Jackbox fa dipendere il ritorno dalla memoria del browser.
- **Prove.**
  - «il gioco s'interrompe e va in automatico se accadono le seguenti cose:arriva una chiamata;abbassi la tendina delle notifiche;crei una mini finestra fluttuante.» Burraco La Sfida (WhatWapp), Google Play, 2/5, 12/08/2026. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.BurracoOnline&hl=it&gl=IT)
  - «threw me out of the round when I put the phone to standby» Jackbox, Reddit, 04/12/2026. [Discussione](https://www.reddit.com/r/jackboxgames/comments/1yd0ji5/rejoin/)
  - «does rejoining through the same qr restore the hand? that's usually the moment these things fall apart.» commento a un progetto «TV come tavolo di carte», Reddit r/SideProject, 23/10/2026. [Discussione](https://www.reddit.com/r/SideProject/comments/1xd26rn/i_built_a_gamenight_app_where_the_tv_is_the_card/)
- **Frequenza.** 97 menzioni, 3 fonti: WhatWapp 43/800 (gioco automatico 36, interruzioni 7); App Store 25/900; Jackbox
  circa 15 in 4 discussioni; cardgames.io 7; Scala 40 Online 4; Dal Negro 1; AirConsole 1 (783 voti); progetto indipendente 1.
- **Stato.** [verificato ricorrente]. [ipotesi] Se il telefono è la mano privata, un'interruzione deve fermare il turno
  e restituire lo stesso posto con le stesse carte.

#### P29 · Offline tolto, dispositivi vecchi abbandonati, aggiornamenti del sistema che rompono

- **Problema dell'utente.** Chi giocava contro il computer in treno o in aereo non può più farlo senza rete. Tablet e
  telefoni vecchi vengono lasciati indietro.
- **Come falliscono i concorrenti.** WhatWapp, Spaghetti e Dal Negro hanno tolto l'offline (legato alla pubblicità).
- **Prove.**
  - «Mi ci divertivo sul treno anche quando la rete non prendeva era possibile fare partite ed erano anche molto equilibrate.» Tressette Più (Spaghetti Interactive), Google Play, 1, 09/02/2025. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.tressettepiu&hl=it&gl=IT)
  - «Ho perso le migliori partite, in treno, perché per 40sec di tunnel il gioco non contattava più il server. Peccato.» Scopa Dal Negro, App Store, 1/5, 20/05/2025. [Scheda](https://apps.apple.com/it/app/scopa-dal-negro/id706034551)
  - «Aggiornamento impossibile da scaricare perché "il mio dispositivo non è più adeguato all'applicazione"!!!!!!» Burraco La Sfida (WhatWapp), Google Play, 1/5, 30/11/2026. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.BurracoOnline&hl=it&gl=IT)
- **Frequenza.** 75 menzioni, 2 fonti: offline tolto 34 (WhatWapp 12, Spaghetti 7, Dal Negro 8, App Store 7);
  dispositivi 41 (WhatWapp 8, App Store 33).
- **Stato.** [verificato ricorrente]. [ipotesi] Un'app web evita gli aggiornamenti dello store, ma il gioco da soli
  dovrebbe reggere un buco di rete, e i browser vecchi vanno almeno avvisati.

### 4.4 La partita: abbandoni, tempi, regole

#### P11 · Chi abbandona o temporeggia resta impunito, e il tavolo si ferma

- **Problema dell'utente.** Con gli sconosciuti chi perde esce o fa scadere il tempo a ogni carta. Gli altri aspettano
  minuti, devono uscire con una sconfitta o finiscono contro un computer debole.
- **Come falliscono i concorrenti.** Il gioco si blocca e chi resta perde; niente penalità; uno stesso giocatore tiene 2
  posti.
- **Prove.**
  - «quando un giocatore abbandona la partita, anziché dare partita vinta, sei costretto ad uscire altrimenti il gioco non va avanti.» Scopone Più (Spaghetti Interactive), Google Play, 1, 26/11/2026. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scoponepiu&hl=it&gl=IT)
  - «Solo 1 partita su 10 termina con tutti e 4 i giocatori online.» Burraco Più (Spaghetti Interactive), App Store, 2/5, 02/08/2023. [Scheda](https://apps.apple.com/it/app/burraco-pi%C3%B9-giochi-di-carte/id1282977975)
  - «"L'AVVERSARIO HA ABBANDONATO LA PARTITA" mi è comparso 64 volte (giuro, le ho contate!) prima di riuscire a giocarne una» Scopa Dal Negro, Google Play, 1/5, 20/04/2024. [Scheda](https://play.google.com/store/apps/details?id=com.digitalmoka.scopadalnegro&hl=it&gl=IT)
- **Frequenza.** 322 menzioni, 4 fonti: Spaghetti 167/1217 (Tressette 21%; 56 chiedono penalità); WhatWapp 45/800; altre
  app Play 50/1024; App Store 41/900; Trustpilot 12; altri prodotti 7.
- **Stato.** [verificato ricorrente]. Regole proposte dagli utenti: vince chi resta, un computer entra subito, si scrive
  chi è uscito. [ipotesi] Tra amici è meno grave, ma il modo a distanza ha bisogno di una regola.

#### P12 · Tempi per turno e animazioni veloci puniscono principianti, genitori e anziani

- **Problema dell'utente.** Un tempo breve e fisso punisce chi si alza per un figlio o legge le regole; le animazioni
  sono troppo veloci. Tra amici non si può togliere il tempo né mettere in pausa.
- **Come falliscono i concorrenti.** BGA penalizza dopo un blocco o un ritardo di pochi secondi; DT non permette di
  togliere il tempo. cardgames.io è lodato perché non ha tempi.
- **Prove.**
  - «Ho provato a giocare in due con un'amica e non è possibile fare una partita in tranquillità [...] il limite di tempo [...] è brevissimo e non si può disattivare» Scala 40 (DT), Google Play, 1/5, 31/12/2020. [Scheda](https://play.google.com/store/apps/details?id=it.dt.scala40.ui&hl=it&gl=IT)
  - «ci passiamo ore a giocare in coppia a distanza. Manca però un tasto per mettere in pausa il gioco per allontanarsi un attimo» Scala 40 Più (Spaghetti Interactive), Google Play, 5, 02/11/2026. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scala40piu&hl=it&gl=IT)
  - «rivedere le carte dell'ultima mano passate perché per me è troppo veloce e ho poca memoria» Scopa Dal Negro, Google Play, 2/5, 29/10/2022. [Scheda](https://play.google.com/store/apps/details?id=com.digitalmoka.scopadalnegro&hl=it&gl=IT)
- **Frequenza.** 46 menzioni, 3 fonti: BGA 25 (Play e Reddit), Spaghetti 9, App Store 6, Jackbox 3, DT 1, Dal Negro 1,
  cardgames.io 1.
- **Stato.** [verificato ricorrente]. [ipotesi] Il tempo deve dipendere dal contesto: largo o assente tra amici.

#### P16 · Partite «secche» di una mano al posto della partita a 11, 21 o 31

- **Problema dell'utente.** Chi conosce il gioco vuole la partita intera a punti o al meglio di 3, dove tutti e due fanno
  il mazziere. Le app spingono partite di una mano che valgono come una partita intera, e in qualche caso hanno tolto
  quella lunga anche tra amici.
- **Come falliscono i concorrenti.** Dal Negro ha tolto la Scopa a 11 nel redesign 2024; Briscola Online ha tolto le
  partite lunghe a novembre 2026 e le ha rimesse una settimana dopo.
- **Prove.**
  - «Non si può scegliere di giocare a 11 punti, solo partite secche a chi fa più punti in una mano, in questa modalità non è più un gioco a carte» Scopa La Sfida (WhatWapp), Google Play, 1/5, 15 voti utili, 26/07/2025. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Scopa&hl=it&gl=IT)
  - «ricordo che si poteva fare a 11 punti se giocavi con gli amici, ora soltanto una mano secca. Perché?» Scopa Dal Negro, App Store, 3/5, 09/10/2026. [Scheda](https://apps.apple.com/it/app/scopa-dal-negro/id706034551)
- **Frequenza.** 46 menzioni, 3 fonti: WhatWapp 14, Spaghetti 13/619, Dal Negro 12, App Store 6, BrisKola 1. Al
  contrario, una mano veloce piace per una pausa caffè (2 recensioni).
- **Stato.** [verificato ricorrente]. [ipotesi] La partita tradizionale come base, le partite corte come opzione.

#### P17 · Ogni zona gioca le sue regole; le app offrono pacchetti fissi

- **Problema dell'utente.** Si vogliono le regole del proprio paese come opzioni separate (napola, re bello, asso
  piglia tutto, accuse sì o no, 2 o 4 jolly, briscola chiamata). Una differenza regionale viene letta come un errore.
- **Come falliscono i concorrenti.** Spaghetti non permette di combinare le varianti; DT impone un regolamento; chi
  aggiunge varianti non richieste (i jolly di Jogatina) irrita.
- **Prove.**
  - «non si può giocare con asso pigliatutto, re bello, sette bello, napola e premierà tutto assieme... insomma, 5 caselle di spunta è tanto difficile metterle???» Scopa Più (Spaghetti Interactive), Google Play, 3, 15/09/2018. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scopapiu&hl=it&gl=IT)
  - «Sarebbe carino personalizzare un po' le varianti delle regole secondo gli usi locali. Per esempio: due jolly invece che quattro» Scala 40 (DT), Google Play, 4/5, 19/12/2024. [Scheda](https://play.google.com/store/apps/details?id=it.dt.scala40.ui&hl=it&gl=IT)
  - «peccato che non ci sia la chiamata in 5 oppure la cosiddetta briscola bastarda in 3» Briscola (WhatWapp), Google Play, 3/5, 47 voti utili, 03/11/2018. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Briscola&hl=it&gl=IT)
- **Frequenza.** 133 menzioni, 4 fonti: WhatWapp 24, Spaghetti 9/419 (una con 120 voti utili), DT 34/150 (29 chiamano
  «bug» una differenza regionale), Scala 40 Online 25/150, Dal Negro 5, Sette e mezzo 5, App Store 19, Reddit e
  opinioni.it 7, altri 5.
- **Stato.** [verificato ricorrente]. [ipotesi] Interruttori con il loro nome, scelti prima della partita, coprono il
  bisogno senza inventare regole.

### 4.5 Il computer

#### P13 · Computer spacciati per persone, e persone sostituite in silenzio

- **Problema dell'utente.** Si crede di giocare con persone e si gioca con il computer: nomi umani, chi è uscito
  sostituito con il suo nome, conteggi «online» gonfiati.
- **Come falliscono i concorrenti.** WhatWapp Tressette ha sostituito gli umani con il computer nel 2022 (32/200, prima
  causa di abbandono di quell'app); Spaghetti fa giocare il computer al tuo posto mentre sei collegato.
- **Prove.**
  - «molte volte pensi di giocare contro un altra persona, invece sei contro un BOT... resta il nome di quelli che giocavano prima, ma adesso in realtà il giocatore è il computer.» Briscola (WhatWapp), Google Play, 2/5, 24/03/2019. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Briscola&hl=it&gl=IT)
  - «Il sistema inganna spesso il giocatore facendogli credere di star giocando con persone vere» Burraco Più (Spaghetti Interactive), Google Play, 2, 22/10/2026. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.burracopiu&hl=it&gl=IT)
- **Frequenza.** 218 menzioni, 4 fonti: WhatWapp 86/800, Spaghetti 59/1217 (in crescita, 5,8% nel 2026), Jogatina 32/187,
  App Store 20/900, DT 14/150, Trustpilot e Reddit 7.
- **Stato.** [verificato ricorrente]. [ipotesi] Gli utenti accettano il computer, non quello nascosto: dire chi è umano
  è una funzione di fiducia.

#### P14 · Il compagno computer rompe le convenzioni, e la difficoltà non si sceglie

- **Problema dell'utente.** Nei giochi a coppie il compagno computer ammazza il proprio tre con l'asso, ignora il busso,
  spreca jolly e pinelle. La difficoltà non si sceglie, o il computer è troppo facile o impossibile.
- **Come falliscono i concorrenti.** Briscola WhatWapp peggiorata dopo l'aggiornamento 2024; Dal Negro ha tolto la scelta
  della difficoltà.
- **Prove.**
  - «alla penultima giocata, se è presente in tavola l'asso di briscola, il proprio compagno non esita a prendere anche pochi punti, perdendo di conseguenza l'asso.» Briscola (WhatWapp), Google Play, 1/5, 41 voti utili, 30/12/2023. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Briscola&hl=it&gl=IT)
  - «se il mio compagno bussa e io butto il 3, rigioco il seme in questione e lui che fa? invece di calare il 2, butta una qualsiasi carta» Tressette Più (Spaghetti Interactive), Google Play, 3, 21/04/2025. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.tressettepiu&hl=it&gl=IT)
  - «Bisogna inserire almeno 2 livelli di difficoltà selezionabili. Al momento è fin troppo facile.» Tressette (WhatWapp), Google Play, 4/5, 11/08/2020. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Tressette&hl=it&gl=IT)
- **Frequenza.** 160 menzioni, 4 fonti: WhatWapp 75/800 (Briscola 52/200, primo tema), Spaghetti 38/1217, App Store
  36/900, cardgames.io 11.
- **Stato.** [verificato ricorrente]. [ipotesi] Nei giochi a coppie il computer si giudica dalle convenzioni: decide se
  il modo da soli vale la pena.

### 4.6 Imparare, carte, leggibilità, segnali

#### P15 · Le app servono a imparare i giochi: tutorial, regole con esempi, suggerimenti

- **Problema dell'utente.** Principianti, bambini e parenti usano le app per imparare. Senza istruzioni, senza
  suggerimenti e senza tempo per leggere le regole si perdono.
- **Come falliscono i concorrenti.** AirConsole ha giochi senza istruzioni; Scala 40 Online non ha tutorial; i tutorial
  di BGA sono a volte solo in inglese.
- **Prove.**
  - «per chi come me deve imparare a giocare è semplice e chiara. Si può impostare il livello di difficoltà man mano che si migliora... Sarebbe più utile avere un tutorial più completo» Scopa La Sfida (WhatWapp), Google Play, 5/5, 30/08/2021. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Scopa&hl=it&gl=IT)
  - «If you are unsure of how to play a game, there are rules on how to play and shows examples of what to do.» cardgames.io, Google Play USA, 5/5, 06/07/2021. [Scheda](https://play.google.com/store/apps/details?id=io.cardgames.app)
  - «Divertente e mi sta aiutando ad imparare a giocare a Burraco.» Burraco Più (Spaghetti Interactive), Google Play, 3, 26/11/2026. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.burracopiu&hl=it&gl=IT)
- **Frequenza.** 37 menzioni in più prodotti (Spaghetti circa 20 lodi, cardgames.io 4, AirConsole 5, BGA 3, WhatWapp 2,
  Sette e mezzo 1, Scala 40 Online 1, DT 1), tutte da Google Play.
- **Stato.** [verificato ricorrente] (più di 3 elementi indipendenti, una sola fonte). [ipotesi] Insegnare il gioco è
  un uso centrale, soprattutto per le famiglie.

#### P19 · I mazzi regionali sono attesi; carte francesi o una carta disegnata male rendono il gioco inservibile

- **Problema dell'utente.** Si vuole il mazzo della propria zona. Le carte francesi per la Briscola sono rifiutate; una
  carta disegnata male (un tre che sembra un cinque) rende il mazzo inservibile.
- **Come falliscono i concorrenti.** Il mazzo Trevisane di Briscola Online ha due cinque di spade e nessun tre, segnalato
  dal 2019 al 2024 e mai corretto.
- **Prove.**
  - «IO HO SCELTO LE CARTE DELLA MIA TERRA, LA TOSCANA, .... SEMBRA DI GIOCARE CON UNA PERSONA VERA» Briscola Dal Negro, Google Play, 5/5, 08/09/2026. [Scheda](https://play.google.com/store/apps/details?id=com.digitalmoka.briscoladalnegro&hl=it&gl=IT)
  - «Ottimo in tutto, peccato che nel mazzo delle Trevisane il 3 ha lo stessa immagine del 5. Diventano quindi indistinguibili» Briscola Online (WhatWapp), App Store, 1/5, 08/11/2022. [Scheda](https://apps.apple.com/it/app/briscola-online/id922528258)
  - «metti carte regionali, tipo paicentine, venete o similik che giocare a briscola con le carte francesi no grazie» BrisKola, Reddit r/italygames, 05/06/2026. [Discussione](https://www.reddit.com/r/italygames/comments/1txcuka/ho_fatto_una_versione_online_della_briscola/)
- **Frequenza.** 79 menzioni, 3 fonti: lodi WhatWapp 5, Dal Negro 20/181, Spaghetti 5, App Store 4; difetti App Store 33
  (Trevisane 32/150, mazzo sardo 1), WhatWapp 3; BrisKola 6/33 contro le carte francesi e r/italy 3 (ognuno preferisce il mazzo della sua zona).
- **Stato.** [verificato ricorrente]. [ipotesi] Scegliere il mazzo regionale è il minimo, e ogni carta va controllata.

#### P30 · Sul telefono il tavolo si legge e si tocca male

- **Problema dell'utente.** Chi ha una certa età mette gli occhiali per leggere i numeri; banner, popup o chat coprono
  il tavolo o l'ultima presa; non si capisce di chi è il turno né il punteggio; le carte si spostano sotto il dito o
  chiedono due tocchi; non si può ordinare la mano né annullare.
- **Come falliscono i concorrenti.** BGA non ha zoom; un aggiornamento di cardgames.io ha reso illeggibili numeri e semi;
  Spaghetti, da dicembre 2025, chiede due tocchi per carta; il popup del risultato copre l'ultima mano (BrisKola,
  GameTwist).
- **Prove.**
  - «another update to your app has made reading the # and suit of cards impossible to see and play. ... i am early 60s and can't see well.» cardgames.io, Google Play USA, 2/5, 25/06/2026. [Scheda](https://play.google.com/store/apps/details?id=io.cardgames.app)
  - «the cards are so small you can hardly read the text and there seems to be no way to zoom in or enlarge them.» Board Game Arena, Google Play USA, 2/5, 21/07/2026. [Scheda](https://play.google.com/store/apps/details?id=com.boardgamearena.bgaapp)
  - «quando credi di giocare una carta la stessa si sposta sotto le tue dita e ne giochi inconsapevolmente un'altra.» Tressette (WhatWapp), Google Play, 4/5, 67 voti utili, 12/02/2020. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Tressette&hl=it&gl=IT)
  - «l'ultima mano della partita non è visibile in quanto si apre immediatamente il popup con il risultato della partita» BrisKola, Reddit r/italygames, 05/06/2026. [Discussione](https://www.reddit.com/r/italygames/comments/1txcuka/ho_fatto_una_versione_online_della_briscola/)
- **Frequenza.** 141 menzioni, 4 fonti: leggibilità 34 (BGA 17/94, cardgames.io 8/60, DT 7, BrisKola e r/gaming 2);
  disposizione e tocco 107 (WhatWapp 33/800, DT 23, Jogatina 23, App Store 8, Spaghetti 9, BrisKola e GameTwist 11).
- **Stato.** [verificato ricorrente]. [ipotesi] Le carte devono crescere con lo schermo, l'ultima presa e il turno
  restare visibili, niente sopra l'area di gioco, la mano mai in movimento sotto il dito.

#### P20 · Segnalare al compagno come al tavolo vero: segni tradizionali e parlata facoltativa

- **Problema dell'utente.** In Briscola, Tressette e Scopone il segnale al compagno fa parte del gioco. Quando le app
  tolgono la chat, i giocatori se ne vanno; quando annunciano busso e volo da sole, chi viene da una tradizione
  «muta» protesta.
- **Come falliscono i concorrenti.** WhatWapp ha tolto la chat della Briscola nel 2019 (molte recensioni a una stella);
  il Tressette Più annuncia i segnali da solo e in modo impreciso.
- **Prove.**
  - «ci vorrebbero frasi predefinite o anche i segni da fare al compagno.» Briscola (WhatWapp), Google Play, 3/5, 05/03/2019. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Briscola&hl=it&gl=IT)
  - «Rimettete i segni almeno nelle partite con cpu» Briscola Online (WhatWapp), App Store, 1/5, 30/11/2026. [Scheda](https://apps.apple.com/it/app/briscola-online/id922528258)
  - «La parlata è obbligatoria. "Il tressette è inventato dai muti" si dice al mio paese» Tressette Più (Spaghetti Interactive), Google Play, 2, 16/02/2022. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.tressettepiu&hl=it&gl=IT)
- **Frequenza.** 92 menzioni, 3 fonti: WhatWapp 41/800 (Briscola 28), App Store 26/150 su Briscola Online (3 chiedono i
  segni), Spaghetti Tressette 23/200, cardgames.io 1 (bolle già pronte lodate), r/italy 1.
- **Stato.** [verificato ricorrente]. [ipotesi] Segnali strutturati e tradizionali, con una scelta del tavolo (nessuna,
  limitata, libera), servono tutti e due i gruppi.

### 4.7 Socialità

#### P21 · Chat aperta con sconosciuti: insulti, molestie, blocchi che non funzionano

- **Problema dell'utente.** Donne avvicinate come in un sito di incontri, insulti e minacce, foto esplicite. I genitori
  non lasciano giocare i figli. Bloccare non basta e le segnalazioni restano senza risposta.
- **Come falliscono i concorrenti.** Spaghetti ha tolto nel 2026 l'opzione «chat spenta per tutto il tavolo»; i
  bloccati tornano al tuo tavolo.
- **Prove.**
  - «Togliere là chat! Sembra tinder! Non ci posso far giocare mia figlia!» Burraco Più (Spaghetti Interactive), App Store, 1/5, 28/12/2023. [Scheda](https://apps.apple.com/it/app/burraco-pi%C3%B9-giochi-di-carte/id1282977975)
  - «Se disabilito la chat la oscuro solo a me, mentre gli altri continuano a insultare. Prima si poteva creare il tavolo con chat off per tutti (solo emoticon), ora non più» Scopone Più (Spaghetti Interactive), Google Play, 1, 27/01/2026. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scoponepiu&hl=it&gl=IT)
  - «I would only use it to play with friends.» Board Game Arena, Trustpilot, 1, 13/10/2022. [Pagina](https://www.trustpilot.com/review/boardgamearena.com)
- **Frequenza.** 292 menzioni, 5 fonti: Spaghetti 163/1217 (molestie 56, insulti 65, controlli deboli 50), App Store
  62/900, Jogatina 24/187, WhatWapp 16/800, Dal Negro 7/375, Trustpilot, opinioni.it e Reddit 20.
- **Stato.** [verificato ricorrente]. [ipotesi] La chat libera con sconosciuti costa più di quanto dà; giocare tra
  persone conosciute toglie il problema alla radice.

#### P22 · Partite con sconosciuti: attese, livelli sbilanciati, coppie al telefono, classifiche falsate

- **Problema dell'utente.** Si aspetta il quarto giocatore, si gioca livello 4 contro livello 700, coppie che parlano al
  telefono, una persona con due account, classifiche vinte dalle ore giocate, moderazione che punisce la persona
  sbagliata.
- **Come falliscono i concorrenti.** BGA ha una moderazione per parole chiave contestata (27/50 su Trustpilot, primo
  tema); Spaghetti dà punti anche alle sconfitte.
- **Prove.**
  - «avrò incontrato più livelli 400, 500 e addirittura 700 che avversari del "mio livello 4".» Scopa La Sfida (WhatWapp), Google Play, 2/5, 31/10/2026. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Scopa&hl=it&gl=IT)
  - «Molti giocatori, sempre in coppia, sono collegati per telefono falsando la correttezza del gioco.» Burraconline, Trustpilot, 2, 30/05/2021. [Pagina](https://www.trustpilot.com/review/www.burraconline.com)
  - «the keyword based moderation is infuriating» Board Game Arena, Trustpilot, 2, 23/01/2026. [Pagina](https://www.trustpilot.com/review/boardgamearena.com)
- **Frequenza.** 164 menzioni, 4 fonti: abbinamento 40, classifiche 70 (Spaghetti 48, WhatWapp 22), collusione 6,
  moderazione 48 (BGA 27, Burraconline 15, opinioni.it 6).
- **Stato.** [verificato ricorrente]. [ipotesi] I tavoli privati tra conoscenti evitano quasi tutto questo.

#### P23 · Giocare con i propri amici è difficile: inviti che non funzionano, niente tavolo privato, niente partita di ritorno

- **Problema dell'utente.** Si vuole giocare con un amico preciso o con 3 amici a coppie, poi giocare ancora. Si
  trovano inviti che non fanno niente, amici solo via Facebook, coppie separate dal server, il tasto per rigiocare
  tolto.
- **Come falliscono i concorrenti.** Briscola Online permette solo un amico più due computer; Dal Negro ha tolto inviti e
  partita di ritorno nel 2024; Jogatina ha tolto il tasto per rigiocare a novembre 2026.
- **Prove.**
  - «trovo spiacevole l’impossibilità di organizzare match da 4 in modalità 2v2 con altri 3 amici, e non con un solo amico e due bot, come ora avviene.» Briscola Online (WhatWapp), App Store, 2/5, 29/08/2020. [Scheda](https://apps.apple.com/it/app/briscola-online/id922528258)
  - «Mentre stavo giocando online con mia moglie davanti a me, l'applicazione ci ha separati e ognuno giocava con il server» Scala 40 (DT), Google Play, 1/5, 23/08/2022. [Scheda](https://play.google.com/store/apps/details?id=it.dt.scala40.ui&hl=it&gl=IT)
  - «al posto dei nikname per la scelta dei sfidanti metterei dei codici random da condividere con chi hai voglia di invitare» Scala 40 (DT), Google Play, 5/5, 15/04/2021. [Scheda](https://play.google.com/store/apps/details?id=it.dt.scala40.ui&hl=it&gl=IT)
- **Frequenza.** 103 menzioni, 3 fonti: App Store 43/900 (Briscola Online 25/150), WhatWapp 19/800 (la recensione più
  votata della Briscola, 287 voti), DT 12, Spaghetti 10, Dal Negro 9, Jogatina 4, Reddit 4, Scala 40 Online 2.
- **Stato.** [verificato ricorrente]. [ipotesi] Giocare in privato con persone conosciute, senza account, è poco servito.

#### P24 · Giocare a distanza con amici e famiglia è l'uso più amato, spesso con una chiamata accanto

- **Problema dell'utente.** Si vuole continuare a giocare con il proprio giro (amici all'estero, coppie, colleghi a
  pranzo, un genitore a casa) e mancano le battute del tavolo.
- **Come falliscono i concorrenti.** Online si perdono le chiacchiere e lo sfottò; molti tengono in piedi una chiamata
  a parte.
- **Prove.**
  - «se poi, metti pure il vivavoce è davvero come se fossimo seduti al tavolo uno di fronte all'altro!!!» Scopa Più (Spaghetti Interactive), Google Play, 5, 19/08/2025. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scopapiu&hl=it&gl=IT)
  - «some buds from work and I have been playing cards for 8 years at lunch break, with your site we can now continue» tavolo di carte nel browser, Reddit r/gaming, 25/03/2020. [Discussione](https://www.reddit.com/r/gaming/comments/fnntkx/i_made_a_website_to_play_card_games_with_your/)
  - «the social interactions are all lost when playing it online» Board Game Arena, Reddit r/boardgames. [Discussione](https://www.reddit.com/r/boardgames/comments/xz2r0c/playing_at_boardgame_arena_vs_real_life/)
- **Frequenza.** 78 menzioni, 4 fonti: Spaghetti 23, App Store 9, BGA 16, Reddit e Trustpilot 10, Tombola 5, WhatWapp 5,
  battute perse 10.
- **Stato.** [verificato ricorrente]. [ipotesi] Reazioni rapide più una chiamata vocale sono il modo in cui i giocatori
  riempiono il vuoto sociale.

### 4.8 TV e telefoni

#### P25 · Il gioco nella stessa stanza con un tavolo condiviso è stato tolto o mai offerto

- **Problema dell'utente.** Famiglie in treno, amici nella stessa stanza, una coppia allo stesso tavolo vogliono giocare
  insieme sui propri dispositivi, con un «tavolo» condiviso.
- **Come falliscono i concorrenti.** WhatWapp ha tolto il Bluetooth nel 2019 e la vista orizzontale del tablet nel 2024.
- **Prove.**
  - «Non riesco più a giocare bluetooth con i miei familiari, era piacevole passare del tempo così con loro in mezzo alla folla (ad esempio durante un viaggio in treno)» Briscola (WhatWapp), Google Play, 3/5, 12/07/2019. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Briscola&hl=it&gl=IT)
  - «specie col tablet in orizzontale dava proprio l'effetto tavolo» Briscola (WhatWapp), Google Play, 3/5, 13 voti utili, 19/03/2024. [Scheda](https://play.google.com/store/apps/details?id=com.WhatWapp.Briscola&hl=it&gl=IT)
  - «The experience could just be better if each household could see the board on a large TV and have their smartphone, tablet or laptop to control their gameplay.» Ticket to Ride, Reddit, 15/05/2020. [Discussione](https://www.reddit.com/r/tickettoride/comments/gk7dm8/how_to_play_in_two_separate_households_and_both/)
- **Frequenza.** 32 menzioni, 4 fonti: WhatWapp 16, App Store 3, altre app Play 5, Dal Negro 1, Reddit 5, Trustpilot 2.
  0 menzioni di TV, Chromecast o AirPlay in circa 3.100 recensioni italiane.
- **Stato.** [verificato ricorrente]. [ipotesi] Domanda reale ma detta poco, probabilmente perché nessuno la offre bene.

#### P26 · La messa in opera dello schermo condiviso fallisce: TV, trasmissione, codici

- **Problema dell'utente.** TV e telefoni non si parlano: niente Chromecast, password di abbinamento sconosciute,
  giochi capovolti, l'app TV che cade quando entra un telefono, codici che cambiano da soli. I parenti lontani
  guardano tramite la condivisione schermo di Zoom o Discord.
- **Come falliscono i concorrenti.** AirConsole e Jackbox; tre recensioni però lodano il collegamento rapido con un
  codice.
- **Prove.**
  - «Sembra carino ma pensavo si collegasse a chromecast, siccome non è così non sono riuscita a provarlo» AirConsole, Google Play, 2/5, 27/03/2020. [Scheda](https://play.google.com/store/apps/details?id=com.airconsole.controller)
  - «every time I connect my phone to the game I disconnect from my TV even though I do nothing» AirConsole (Android TV), Google Play, 1/5, 07/04/2023. [Scheda](https://play.google.com/store/apps/details?id=com.airconsole.androidtv)
  - «se matti il codice per giocare l'app ti cambia il codice da solo, una caso nelto stressante» AirConsole, Google Play, 1/5, 24/09/2023. [Scheda](https://play.google.com/store/apps/details?id=com.airconsole.controller)
- **Frequenza.** 44 menzioni, 2 fonti: AirConsole 36 (Play IT, US e TV), Jackbox 8 discussioni su Reddit.
- **Stato.** [verificato ricorrente]. [ipotesi] È il momento più fragile del modello TV più telefoni.

#### P27 · Entrare con un QR o un codice, senza installare né registrarsi, è ciò che si ama

- **Problema dell'utente.** Tutti hanno un telefono. Quando entrare costa una scansione, gioca tutta la stanza; ogni
  passo in più perde qualcuno.
- **Come falliscono i concorrenti.** Dove si rompe: muri (P07), collegamento (P26), ritorno al posto (P10).
- **Prove.**
  - «the qr join with no account or download is what makes this viable at an actual game night, every extra step there loses people.» progetto «TV come tavolo di carte», Reddit r/SideProject, 23/10/2026. [Discussione](https://www.reddit.com/r/SideProject/comments/1xd26rn/i_built_a_gamenight_app_where_the_tv_is_the_card/)
  - «Because EVERYONE has a phone, this lets you play with everyone in the room with no hassle» Jackbox, Reddit r/Games. [Discussione](https://www.reddit.com/r/Games/comments/4h6kci/why_arent_more_games_doing_the_jackbox/)
  - «Everyone owns a phone so you never run out of controllers like you do with the Switch.» AirConsole (Android TV), Google Play, 5/5, 14/07/2021. [Scheda](https://play.google.com/store/apps/details?id=com.airconsole.androidtv)
- **Frequenza.** 67 menzioni, 2 fonti: AirConsole 55 lodi (probabilmente gonfiate da una campagna di recensioni il
  22/06/2021 e il 14/07/2021), Reddit 8, PlayingCards.io 4.
- **Stato.** [verificato ricorrente]. [ipotesi] È l'asticella per l'ingresso di Tavolata.

### 4.9 Ingresso, aggiornamenti, famiglie

#### P28 · Gli account si mettono in mezzo, e i progressi spariscono con un telefono nuovo

- **Problema dell'utente.** Per giocare bisogna installare, registrarsi, entrare con Facebook o accettare decine di
  fornitori pubblicitari senza «rifiuta tutto». Gli ospiti giocano solo contro il computer. Anni di livelli spariscono
  con un telefono nuovo.
- **Come falliscono i concorrenti.** DT e Dal Negro non si aprono se si nega il consenso pubblicitario; Spaghetti limita
  gli ospiti all'allenamento.
- **Prove.**
  - «se vuoi registrarti solo come ospite non ti fa accedere a nessun gioco a parte l' allenamento con AI» Scala 40 Più (Spaghetti Interactive), Google Play, 2, 07/10/2026. [Scheda](https://play.google.com/store/apps/details?id=it.spaghettiinteractive.scala40piu&hl=it&gl=IT)
  - «il gioco pretende che si acconsenta a fornire i dati per la pubblicità. se si nega il consenso, l'app non si apre.» Scala 40 (DT), Google Play, 1/5, 21/08/2025. [Scheda](https://play.google.com/store/apps/details?id=it.dt.scala40.ui&hl=it&gl=IT)
  - «Oggi mi viene chiesto di accettare la privacy, accetto e tutto torna come all’inizio! ASSURDO» Scopa Dal Negro, App Store, 1/5, 16/09/2026. [Scheda](https://apps.apple.com/it/app/scopa-dal-negro/id706034551)
- **Frequenza.** 120 menzioni, 5 fonti: Spaghetti 36, WhatWapp 48 (progressi persi 40, consenso 8; altri 6 tra le recenti, non sommati), App Store 7, BGA 14,
  Reddit, opinioni.it e Trustpilot 7, DT e Dal Negro 7, AirConsole 1.
- **Stato.** [verificato ricorrente]. [ipotesi] Senza account il problema sparisce, ma chi gioca vuole continuità: quel
  poco che si conserva deve sopravvivere al cambio di telefono.

#### P31 · Redesign, minigiochi e funzioni tolte fanno andare via chi gioca da anni

- **Problema dell'utente.** Chi gioca da 6-8 anni si trova il tavolo cambiato da un aggiornamento forzato, il gioco
  sepolto sotto missioni, ruote e lotterie, funzioni amate tolte.
- **Come falliscono i concorrenti.** WhatWapp e Dal Negro riempiono il gioco di ruote e missioni; Jogatina si è aggiornato
  da solo nel 2025.
- **Prove.**
  - «Su 10 minuti, per quattro gioco e per sei perdo tempo a cliccare su lotterie, ruote della fortuna e l'anzianotto che devo silenziare» Scopa Dal Negro, Google Play, 3/5, 21/08/2025. [Scheda](https://play.google.com/store/apps/details?id=com.digitalmoka.scopadalnegro&hl=it&gl=IT)
  - «Ora si é aggiornato da solo (!!!) ed è diventato ingestibile.» Burraco Italiano Jogatina, App Store, 1/5, 29/09/2025. [Scheda](https://apps.apple.com/it/app/burraco-italiano-jogatina/id642612833)
  - «Lasciate che il gioco della scopa torni alle sue origini, quel tipo di scopa che si giocava in famiglia e nei vecchi bar.» Scopa Dal Negro, Google Play, 1/5, 20/04/2024. [Scheda](https://play.google.com/store/apps/details?id=com.digitalmoka.scopadalnegro&hl=it&gl=IT)
- **Frequenza.** 163 menzioni, 2 fonti: WhatWapp 53, Spaghetti 49, Dal Negro 21, App Store Jogatina 21, Jogatina Play 19.
  Contesto: dicono di aver disinstallato WhatWapp 133/800, Spaghetti 128/1217, Dal Negro 35/194, App Store 61/900.
- **Stato.** [verificato ricorrente]. [ipotesi] Un tavolo calmo che non cambia sotto le mani trattiene da solo.

#### P32 · Famiglie e anziani giocano insieme, ma lettura, scrittura, inglese e passaggi tecnici li escludono

- **Problema dell'utente.** Nonni, genitori e figli giocano per stare insieme e tenere la mente attiva. Inciampano sul
  testo da scrivere, sulla velocità di lettura, su password e rinnovi, su contenuti non in italiano.
- **Come falliscono i concorrenti.** Giochi italiani pubblicati in inglese (i7mezzo, iMercanteInFiera); AirConsole senza
  italiano.
- **Prove.**
  - «gioco meraviglioso utilissimo per gli anziani per stimolare la memoria e anche per i bambini che imparano cose diverse» Briscola Dal Negro, Google Play, 5/5, 04/08/2026. [Scheda](https://play.google.com/store/apps/details?id=com.digitalmoka.briscoladalnegro&hl=it&gl=IT)
  - «The concern shouldn't be the age but their ability to use tech and just reading what the game tells them to do» Jackbox, Reddit. [Discussione](https://www.reddit.com/r/jackboxgames/comments/18pxkwd/best_packgames_for_playing_with_60yo_parents_or/)
  - «Grafia pessima e gioco in inglese quando lo sanno tutti che il gioco ha origine italiana» i7mezzo, Google Play, 1/5, 12/01/2018. [Scheda](https://play.google.com/store/apps/details?id=com.doclouisjones.u7mezzo&hl=it&gl=IT)
- **Frequenza.** 42 menzioni, 4 fonti: motivo tra generazioni 16 (Play 12, App Store 4), Jackbox 6 discussioni,
  Burraconline e Reddit 6, lingua 14 (giochi italiani in inglese 5, AirConsole 6, BGA 1, traduzioni dialettali di
  WhatWapp 2, queste ultime [isolato]).
- **Stato.** [verificato ricorrente]. [ipotesi] Un prodotto in italiano, senza testo da scrivere né password, si adatta
  a questo pubblico.

### 4.10 Stagionali e lodi

#### P33 · La Tombola ha bisogno di chi chiama i numeri: Smorfia, tabellone, ritmo, estrazioni sincrone

- **Problema dell'utente.** Senza qualcuno che chiama i numeri con i nomi della Smorfia la Tombola non ha interazione.
  Le famiglie vogliono il tabellone dei numeri usciti, ripeti e pausa, una voce regionale, numeri che arrivano a tutti
  insieme.
- **Come falliscono i concorrenti.** Tombola Online va troppo veloce o a scatti; i numeri arrivano fuori sincronia.
- **Prove.**
  - «Non richiede alcuna abilità ma nemmeno alcuna interazione, scelta la cartella potrebbe esserci un computer lì e non cambierebbe nulla.» Tombola, Reddit r/CasualIT, 25/12/2025. [Discussione](https://www.reddit.com/r/CasualIT/comments/1pvi3d8/la_tombola_é_un_gioco_orribile_change_my_mind/)
  - «Il gioco va avanti velocissimo senza neanche lasciar il tempo di verificare i numeri estratti» Tombola Online (roffo), Google Play, 1/5, 01/01/2025. [Scheda](https://play.google.com/store/apps/details?id=io.roffo.tombolaonline&hl=it&gl=IT)
  - «Bellissima peccato che non ce il tabellone per controllare le uscite che sbadato che sono.» Tombola Il Paniere, Google Play, 5/5, 06/10/2026. [Scheda](https://play.google.com/store/apps/details?id=com.mobilesafeapps.tombola&hl=it&gl=IT)
- **Frequenza.** 24 menzioni, 2 fonti: Reddit 6 (nomi dei numeri persi 3, correzioni dialettali 3), Il Paniere 5,
  Tombola Online 11/63 sul ritmo; premi a pari merito assegnati a chi tocca prima 2 [isolato]. Fatto di stagione: 49
  recensioni di Tombola su 81 sono di dicembre o gennaio. Campioni piccoli (81 recensioni).
- **Stato.** [verificato ricorrente].

#### P34 · Lodato come normale: un tavolo italiano fedele, un passatempo calmo, tanti giochi con regole chiare

- **Problema dell'utente.** Le 5 stelle arrivano quando il gioco somiglia a quello vero (carte autentiche, gioco
  realistico, sapore italiano), è rilassante, tiene la mente attiva e parte subito.
- **Come falliscono i concorrenti.** Molte recensioni negative cominciano con «il gioco è bello, ma...»: il gioco piace,
  rovinato da pubblicità, economia e comunità.
- **Prove.**
  - «Davvero l’unico gioco che suda italianità. Giocarci mi mette sempre di buon umore. Grazie!» Scopa La Sfida (WhatWapp), App Store, 5/5, 22/05/2026. [Scheda](https://apps.apple.com/it/app/scopa-la-sfida-online/id827784354)
  - «Mi piace questo gioco sano, ti aiuta a tenere attiva la mente senza stressarti.» Scopa Dal Negro, App Store, 5/5, 29/07/2026. [Scheda](https://apps.apple.com/it/app/scopa-dal-negro/id706034551)
  - «you have a lot of choices for games all under one ap. Not like the others where each game is a separate ap, with timers and keep wanting you to gamble real dollars» cardgames.io, Google Play USA, 5/5, 05/04/2020. [Scheda](https://play.google.com/store/apps/details?id=io.cardgames.app)
- **Frequenza.** 516 menzioni, 3 fonti: Spaghetti 232, App Store 59, WhatWapp 78, Dal Negro 55, Sette e mezzo 31, DT 23,
  Jogatina 18, cardgames.io 17, FalcoCarte 1. «Ogni gioco deve sembrare dedicato» (r/digitalcards, 2) [isolato].
- **Stato.** [verificato ricorrente].

---

## 5. Tavolata oggi, schema per schema

Stato: **già meglio** = il problema non può nascere in Tavolata; **in parte** = una parte c'è, una manca; **stesso
difetto** = Tavolata sbaglia come i concorrenti. Le prove sono [verificato] con la lettura del codice (ramo
`lavoro/scene`, HEAD 2cdb304); i percorsi partono dalla radice del repository. Le righe con [simulazione] sono state
riprodotte con node sui moduli veri.

| Schema | Stato | Prova nel codice | Che cosa manca |
|---|---|---|---|
| P01 Mazzo truccato | in parte | Seme dal generatore sicuro (`packages/engine/src/rng.js:7-11`); `replay()` esiste (`packages/engine/src/match.js:121-125`), ma il seme vive in `snapshot()`, che «non va mai ai giocatori» (`match.js:105-106`). Il computer vede solo la sua vista e sceglie tra le stesse mosse valide degli umani (`services/table/src/table.js:109-122, 283`) | Nessuno lo vede né lo legge: «non può barare» sta solo in un commento (`games/briscola/bot.js:1`) |
| P02 Controllare da soli | in parte | La Briscola manda le prese a fine partita (`games/briscola/rules.js:100`) ma `result()` mostra solo i punti (`games/briscola/ui.js:90-98`). La Scopa calcola `primieraCards` (`games/scopa/rules.js:95`) e mostra solo il totale (`games/scopa/ui.js:55`) | Le carte prese non si vedono né si contano |
| P03 Monete e gettoni | già meglio | Nessun saldo tra partite: i gettoni nascono a ogni partita, uguali per tutti (`games/sette-e-mezzo/rules.js:166, 185`); «non si comprano e non si vincono» (`games/catalog.js:35`); prova sulle parole del denaro (`test/hub/catalogo.test.mjs:14`) | Resta il sospetto «pilotata» (P01) |
| P04 Pubblicità | già meglio | Nessuna pubblicità né script di terzi (`apps/hub/index.html`); nessun tempo per turno, il posto resta (`apps/hub/src/main.js:313`, `table.js:266-268`) | Il telefono non chiede il wake lock: solo la TV, una volta (`main.js:257`) |
| P05 Pubblicità d'azzardo | già meglio | Nessuna pubblicità; gettoni senza valore | Le fonti delle regole aprono pagine commerciali dei concorrenti (`games/guide.js:76, 120, 173, 222-223, 275, 318, 361, 524`; link resi in `apps/hub/src/regole.js:127`). Tolte nel ramo `ci/piccole` (voce 33) |
| P06 Abbonamenti | già meglio | Niente da comprare, niente abbonamenti, tutto gratis | Il prodotto non lo dice: 0 risultati per «gratis» e «pubblicità» in `apps/hub/src`, `games/catalog.js`, `games/guide.js`; la domanda «Si gioca con il denaro?» parla d'azzardo, non di costo (`apps/hub/src/menu.js:268`) |
| P07 Muro quando il gruppo si siede | già meglio | Fino a 30 persone e 4 TV (`table.js:26`), Tombola 2-30 (`games/tombola/rules.js:90`), nessun limite di tempo o di partite | Con un gruppo che non va bene per il gioco il telefono dice solo «Siete troppi» (`apps/hub/src/salotto.js:37`) e «Via!» resta spento |
| P08 Blocchi | in parte | Stato autorevole salvato dopo ogni messaggio (`services/table/src/durable.js:18-24, 60-74`); nessuna posta da perdere; il posto torna con la stessa chiave (`table.js:172-184`) | [simulazione] Dopo circa 3 s senza rete `net.js:46` dice «assente», `main.js:255` dimentica il tavolo, `main.js:273` mostra «Tavolo non trovato» (`salotto.js:176-178`). `tick()` non protegge da una mossa illegale del computer (`table.js:283-284`) |
| P09 Lentezza | in parte | Mosse via Durable Object vicino (`services/signal/src/worker.js:40`) | Nessuna misura con 4-8 telefoni veri. Computer ogni 1100 ms (`table.js:26`), scene di presa 1500-2200 ms (`games/scopa/ui.js:80-95`) in fila (`main.js:165-185`): il tuo turno arriva circa 2 s dopo. Le scene partono dallo stato sullo schermo, non dall'ultimo (`main.js:167`) [lettura, non riprodotto] |
| P10 Interruzioni e ritorno | in parte | Nessun gioco automatico; il computer gioca solo i posti del computer (`table.js:113-120`); ricaricando torni al posto (`apps/hub/src/net.js:8-16`, `table.js:172-184`) | Il posto dipende da localStorage: un altro browser o la navigazione privata trovano «La partita è già iniziata» (`table.js:177`) e il posto resta vuoto. Niente wake lock sul telefono |
| P11 Abbandoni | stesso difetto | Nessun tempo per turno (`table.js:26-27`); il computer non si aggiunge in partita (`table.js:212-218`); «gli altri ti aspettano» (`main.js:313`); il dato `on` esiste (`table.js:300`) | Il tavolo si ferma; in partita non si vede chi è scollegato (`apps/hub/src/frasi.js:68-72, 122-127`); unica uscita «Interrompi» per tutti (`table.js:261-264`) |
| P12 Tempi e ritmo | in parte | Nessun tempo per turno né penalità; animazioni ridotte con `prefers-reduced-motion` (`apps/hub/src/motion.js:26`) | Ritmo fisso per tutti; l'ultima presa della Briscola resta 1,5 s (`games/briscola/ui.js:21-27`) |
| P13 Computer nascosti | in parte | Il computer lo aggiunge solo il capotavola, nel salotto (`table.js:201-218`), con il robot e «computer · livello» (`salotto.js:74-77`) | Nomi umani (`table.js:56`); in partita `pedina()` disegna solo l'iniziale (`frasi.js:122-127`) e «Tocca a Zio Pino» non dice «computer» |
| P14 Compagno computer | in parte | Tre livelli (`table.js:206`); il compagno del Tressette segue busso e carichi (`games/tressette/bot.js:92-116`), con prova (`test/games/tressette.test.mjs:327-340`) | Briscola: «bravo conta le carte uscite» (`games/briscola/bot.js:3`) ma la vista non le ha; differisce da «normale» per una soglia (`bot.js:45`), mentre la nota visibile dice «Bravo: si ricorda le carte uscite» (`apps/hub/src/menu.js:208`). Scopa, Scopone e Tressette invece contano (`games/tressette/bot.js:78`). Nessuna prova a 4 per Briscola e Scopone (`test/games/livelli.test.mjs:38-44`) |
| P15 Imparare | in parte | Regole con «In breve», 3 passi, glossario e fonti (`apps/hub/src/regole.js:104-128`); 12 esempi con carte vere (`games/guide.js`); livello «facile» per imparare (`menu.js:205-209`) | Niente suggerimenti; l'aiuto alla prima partita è codice morto (`main.js:209-213` scrive chiavi che nessuno legge; «ho-capito» a `main.js:401` senza pulsante); `frasi.js:57-59` cita un «?» che non esiste |
| P16 Partite secche | in parte | Scopa, Scopone, Tressette, Scala 40 e Burraco hanno la partita intera di base (`games/tressette/rules.js:48-50`) | La Briscola ha una sola smazzata (`games/briscola/rules.js:42-59`), mentre la decisione G7 vuole il meglio di 3 (`docs/DECISIONI.md:82`) |
| P17 Varianti regionali | in parte | Opzioni con nome e fonte, scelte prima (`packages/engine/src/match.js:10-13, 49-60`; `apps/hub/src/regole.js`); Scopone e Tressette ricchi | La Scopa ha solo punti e tre re: mancano re bello, napola, asso pigliatutto (documentati in `docs/gaming-hub/ricerca/carte-italiane.md:513, 543-556`). La TV in partita mostra solo gioco e codice (`apps/hub/src/tv.js:33`) |
| P18 Conti sbagliati | già meglio | Computer e umani usano lo stesso `legal()` (`table.js:118, 283`); errori spiegati (`match.js:115-118`); dettaglio dei punti a ogni smazzata (`games/scopa/ui.js:44-64`, `games/tressette/ui.js:80-98`) | Sul telefono il dettaglio è chiuso sotto «Punti» (`frasi.js:134`); la primiera mostra solo il totale; le accuse non hanno il nome |
| P19 Mazzi regionali | in parte | Ognuno sceglie il mazzo sul suo schermo (`apps/hub/src/cards.js:25-44`); Napoletane disegnate da zero (`apps/hub/src/carte-napoletane.js:1-5`); indici negli angoli (`cards.js:46-60`) | Un solo mazzo regionale; nessuna prova automatica sul disegno delle carte |
| P20 Segnali al compagno | in parte | Tressette: busso, striscio e volo strutturati, veri e pubblici, con variante `segnali` (`games/tressette/rules.js:41-47`); nessuna chat | Briscola a 4 senza segni (`games/briscola/rules.js:73-76`) |
| P21 Chat tossica | già meglio | Nessuna chat né testo libero; si entra solo con codice o link; nomi puliti e corti (`table.js` `cleanName`) | Il capotavola toglie solo i computer (`table.js:212-218`); un link inoltrato fa sedere chiunque (`table.js:169-185, 219-231`) |
| P22 Sconosciuti e classifiche | già meglio | Nessun matchmaking pubblico; leghe tra amici con al massimo 20 partite contate al giorno (`packages/leghe/src/privata.js:15`), computer senza punti, organizzatori con poteri e registro | La pagina promette la «Lega Tavolata» con gironi di 20 (`apps/hub/src/leghe.js:119-121`); un capotavola che perde può interrompere e la partita non conta (`table.js:133-141, 261-264`) |
| P23 Giocare con gli amici | in parte | Tavolo privato con codice, QR e link senza account; invito con `navigator.share` (`main.js:335-340`); «Ancora» con un tocco | [simulazione] I compagni non si scelgono: posti in ordine d'arrivo ruotati di uno (`table.js:229-231`), squadre = posto % 2 (`games/briscola/rules.js:16`), computer in coda (`table.js:209`): due amici e due computer sono sempre avversari |
| P24 Amici a distanza | in parte | Gioco a distanza con il link (`menu.js:67-71`) | Nessuna reazione; nessun avviso del turno (vibrazione solo dopo la propria mossa, `main.js:346`); tavolo cancellato dopo 6 ore (`table.js:26, 316`) |
| P25 Stessa stanza | in parte | La TV riceve solo la vista pubblica, il telefono tiene la mano, tre modi (`menu.js:67-71`) | Nessuna entrata «questo schermo è il tavolo» dalla pagina d'inizio (`menu.js:109-124`); la frase per la TV a `tv-salotto.js:47` non si raggiunge; la roadmap la descrive ancora (`docs/gaming-hub/07-roadmap.md:28`) |
| P26 Messa in opera della TV | in parte | Chromecast con la Presentation API e ripresa della sessione (`apps/hub/src/cast.js:30-48`); codici senza I e O (`table.js:28`) | [simulazione] «Usa questo schermo come tavolo» (`main.js:399`, `cast.js:63`) non manda «esci»: il capotavola resta seduto scollegato, la partita parte con un fantasma; quel dispositivo vede «Le mie carte» (`tv-salotto.js:14`). Non provato su un Chromecast vero |
| P27 Entrata istantanea | già meglio | Codice, QR e 3 passi sulla TV (`tv-salotto.js:34-44`); nome ricordato (`main.js:290`); chi arriva a fine partita si siede ad «Ancora» | Il primo nome si scrive con la tastiera (`salotto.js:141-150`) |
| P28 Account e progressi | in parte | Nessuna installazione, registrazione o consenso; l'ospite è una chiave casuale (`net.js:8-16`) | Il posto nelle leghe è legato alla chiave del telefono; rientrando il nome è «già preso» (`privata.js:85-88`); senza il telefono dell'organizzatore nessuno amministra (`privata.js:188-195`). [ipotesi] Safari può cancellare la memoria dopo 7 giorni: DA VERIFICARE SU IPHONE |
| P29 Offline e dispositivi | stesso difetto | Anche «Da solo» apre un tavolo sul server (`main.js:149`, `net.js:20-24`), benché `table.js:1-3` dica che può girare nel browser | [simulazione] La rete persa per 3 s chiude il tavolo (vedi P08). Build `es2022` senza avviso per i browser vecchi (`vite.config.js:12`) [ipotesi: non provato sui dispositivi]. Avviso aggiunto nel ramo `ci/piccole` (voce 32) |
| P30 Leggibilità del tavolo | in parte | Nastro «Tocca a te», scene che non coprono e lasciano passare i tocchi (`apps/hub/src/scena.js:1-17`), mano ferma durante il trascinamento (`main.js:173`), conferma a uno o due tocchi | A 360×640 sei tavoli escono dallo schermo e in Scopa a 4 le carte coprono i posti (`docs/AGENT_HANDOFF.md:124-127`); nessuna dimensione delle carte; G12 aspetta la decisione |
| P31 Redesign | in parte | Niente missioni, ruote o minigiochi; effetti limitati e spegnibili | 91 commit su `apps/hub/src` dal 01/12/2026, pubblicazione a ogni push (`CLAUDE.md`), nessun elenco delle novità |
| P32 Famiglie e lingua | in parte | Solo italiano, nessuna password; la Tombola segna da sola (`games/tombola/ui.js:50`); computer con nomi di famiglia | Il primo nome si scrive; la TV è muta (nessun `speechSynthesis`); la voce della Tombola è in roadmap (`docs/gaming-hub/07-roadmap.md:11`) |
| P33 Tombola | in parte | Il banco estrae con «Estrai» (`games/tombola/rules.js:113-115`); tabellone dei 90 numeri sulla TV (`games/tombola/ui.js:20-38`); premi divisi a pari merito (`games/tombola/rules.js:5`) | Nessuna Smorfia; l'elenco nella ricerca è PARZIALE (`docs/gaming-hub/ricerca/giochi-delle-feste.md:162-164`) |
| P34 Tavolo fedele e calmo | già meglio | Regole tradizionali con fonti in testa a ogni motore (`games/scopa/rules.js:16-24`); niente pubblicità, monete, tempi; molti giochi in un posto; regole raggiungibili in partita (`main.js:411-414`) | Il gioco da soli richiede la rete (vedi P29) |
| P35 Niente pubblicità, niente denaro | in parte | Tutti e tre gli attributi ci sono | Non si dice: pagina d'inizio solo «Come giocate?» (`menu.js:109-124`), invito «Vieni a giocare a X: url» (`main.js:337`), solo «Come funziona» dice «niente denaro» (`menu.js:271`) |

Conteggio: già meglio 10, in parte 23, stesso difetto 2.

### 5.1 Tre difetti trovati con le simulazioni [verificato]

1. **Un buco di rete di circa 3 secondi chiude il tavolo sullo schermo.** Con il vero `apps/hub/src/net.js`: collegamento
   perso a 0,30 s, nuovi tentativi a 1,10 s e 2,76 s falliti, «assente» a 2,81 s, nessun tentativo quando la rete torna
   a 6,3 s. Il controllo `!opened && tries >= 2` (`net.js:46`) vale per ogni nuovo socket, quindi scatta anche dopo un
   collegamento riuscito. Poi `dimenticaTavolo` (`main.js:255`) e «Tavolo non trovato» (`main.js:273`). Sulla TV l'unico
   pulsante porta al flusso del telefono (`salotto.js:176-178`). L'e2e prova solo il ricaricamento con la rete accesa
   (`tools/e2e/hub-tavolo.mjs:168-169`). Script: `sim-rete.mjs`.
2. **«Usa questo schermo come tavolo» lascia un giocatore fantasma.** Con il vero `services/table/src/table.js`: il
   telefono passa a `#/tv/CODE` senza «esci» (`main.js:399`). Il capotavola resta seduto e scollegato; per 60 s nessuno dà
   il via; poi la partita parte con il fantasma al turno 0 e nessuno può togliere una persona (`table.js:212-218`).
   Script: `sim-specchio.mjs`.
3. **Due amici e due computer sono sempre avversari.** Su 3 partite di Briscola, Scopone, Burraco e Tressette, Anna e
   Bruno siedono a 0/1, 3/0, 2/3: avversari ogni volta. Script: `sim-coppie.mjs`.

### 5.2 Altri difetti trovati leggendo il codice [verificato]

- I commenti del computer della Briscola descrivono un «bravo» che conta le carte e non attacca con un carico
  (`games/briscola/bot.js:3, 22`): il codice non lo fa, e la prova dei livelli controlla solo «bravo» contro «facile».
  La scelta del livello promette a tutti «Bravo: si ricorda le carte uscite» (`apps/hub/src/menu.js:208`): per la
  Briscola oggi non è vero.
- «Rivedi i suggerimenti» (`main.js:402`) azzera chiavi mai scritte (`tavolata.guida.*`); in pratica torna solo il
  suggerimento del trascinamento. **Sistemato** (ramo `ci/piccole`): il pulsante azzera `tavolata.aiuto.*`, cioè la
  mano disegnata, l'unico aiuto che legge un ricordo (`store.js`, `AIUTI`); la mano torna anche senza ricaricare
  (`gesti.js`, `azzera`) e la conferma dice proprio questo. `tavolata.intro` e `tavolata.giocato.<id>` restano scritti
  e non letti (P15). Prove: `test/hub/aiuti.test.mjs`, `tools/e2e/hub-tavolo.mjs`.
- Le schermate in `tools/e2e/out` (per esempio `giochi-briscola-telefono.png`) non corrispondono al codice di oggi
  (`apps/hub/src/partita.js:107-110`, `games/briscola/ui.js:41`): vanno rigenerate prima di usarle come prova.

---

## 6. Backlog prioritario

**Come si calcola.** Impatto, frequenza, vantaggio sui concorrenti e importanza strategica da 1 (basso) a 5 (alto);
sforzo da 1 (molto grande) a 5 (molto piccolo: più alto vuol dire che costa meno). Taglie: S = 4 (5 se è quasi solo
testo), M = 3, L = 2, XL = 1. **Totale = impatto × 0,3 + frequenza × 0,2 + vantaggio × 0,2 + strategia × 0,15 +
sforzo × 0,15.**

- **Frequenza**: dal numero di menzioni dello schema che la voce risolve davvero: 500 o più = 5; 200-499 = 4;
  100-199 = 3; 40-99 = 2; meno di 40 = 1. Dove la voce risolve solo una parte, scendo di un punto.
- **Impatto**: quanto cambia l'esperienza nel momento d'uso (TV e telefoni, partita tra amici, da soli). Dove
  Tavolata ha già tolto la causa, l'impatto riguarda solo il resto.
- **Vantaggio**: quanto distingue Tavolata dai concorrenti visti.
- **Strategia**: quanto è vicino al cuore del prodotto (telefono come mano, TV come tavolo, famiglie, regole
  tradizionali, mai denaro).
- **Subito**: sì solo se taglia S o M, nessuna infrastruttura nuova (account, matchmaking, pagamenti, notifiche push),
  nessun conflitto con le regole di prodotto, schema verificato ricorrente o minimo atteso. Ho tolto anche le voci che
  aspettano una decisione dell'utente o una fonte, e la #30, che serve solo quando ci saranno utenti veri.

| # | Miglioramento | Schemi | Imp. | Freq. | Vant. | Strat. | Sforzo | Totale | Taglia | Subito |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Il tavolo non sparisce dopo un buco di rete | P08, P29, P10 | 5 | 5 | 4 | 5 | 4 | 4,65 | S | sì |
| 2 | Mazzo sigillato: impronta all'inizio, controllo alla fine | P01, P02 | 4 | 5 | 5 | 4 | 3 | 4,25 | M | no |
| 3 | Coppie al tavolo: due amici giocano insieme | P23 | 5 | 3 | 4 | 5 | 3 | 4,10 | M | sì |
| 4 | «Usa questo schermo come tavolo» senza fantasma | P26 | 5 | 2 | 4 | 5 | 4 | 4,05 | S | sì |
| 5 | «Questo schermo è il tavolo» dalla pagina d'inizio | P25, P26, P27 | 4 | 2 | 5 | 5 | 4 | 3,95 | S | sì |
| 6 | Chi manca si vede, e il computer può giocare al suo posto | P11, P10, P24 | 4 | 4 | 4 | 4 | 3 | 3,85 | M | sì |
| 7 | Il conto si controlla a occhio: le prese e il perché dei punti | P02, P18, P01 | 4 | 4 | 4 | 4 | 3 | 3,85 | M | sì |
| 8 | Compagno di Briscola che segue le convenzioni, con le prove | P14 | 4 | 3 | 4 | 4 | 3 | 3,65 | M | sì |
| 9 | Carte grandi e tavolo senza sovrapposizioni (G12) | P30 | 4 | 3 | 4 | 5 | 2 | 3,65 | L | no |
| 10 | Dire quello che è già vero: gratis, senza pubblicità, il computer non vede le tue carte | P35, P06, P04, P01 | 3 | 4 | 3 | 4 | 5 | 3,65 | S | sì |
| 11 | Riprendi il tuo posto da un altro telefono | P10 | 4 | 2 | 4 | 5 | 3 | 3,60 | M | sì |
| 12 | La Smorfia al tavolo della Tombola | P33, P32 | 4 | 1 | 5 | 5 | 3 | 3,60 | M | sì |
| 13 | Il computer si riconosce sempre | P13 | 3 | 4 | 3 | 4 | 4 | 3,50 | S | sì |
| 14 | «Siete in 5: giocate a…» | P07 | 3 | 3 | 3 | 5 | 4 | 3,45 | S | sì |
| 15 | Siediti con un tocco | P27, P32 | 3 | 2 | 4 | 5 | 4 | 3,45 | S | sì |
| 16 | «Consiglio» per chi impara, e aiuto alla prima partita | P15 | 4 | 1 | 4 | 5 | 3 | 3,40 | M | sì |
| 17 | Tavoli aperti della lega | P22, P23 | 3 | 3 | 4 | 4 | 3 | 3,35 | M | no |
| 18 | Scopa con le regole di casa, regole in vigore sempre visibili | P17 | 3 | 3 | 3 | 5 | 3 | 3,30 | M | sì |
| 19 | Lo schermo non resta indietro, e la latenza si misura | P09 | 3 | 3 | 3 | 5 | 3 | 3,30 | M | sì |
| 20 | Briscola al meglio di 3 smazzate | P16 | 3 | 2 | 4 | 5 | 3 | 3,30 | M | sì |
| 21 | Mazzo Piacentine e prova automatica dei semi | P19 | 4 | 2 | 3 | 5 | 2 | 3,25 | L | no |
| 22 | Reazioni rapide, senza testo | P24, P20 | 3 | 2 | 4 | 4 | 3 | 3,15 | M | sì |
| 23 | Il tavolo parla | P32, P33 | 3 | 2 | 4 | 4 | 3 | 3,15 | M | sì |
| 24 | Segni al compagno nella Briscola a 4 | P20 | 3 | 2 | 4 | 4 | 3 | 3,15 | M | no |
| 25 | Ti avvisa quando tocca a te | P24, P11 | 3 | 2 | 2 | 4 | 5 | 3,05 | S | sì |
| 26 | «Togli dal tavolo» e «Chiudi il tavolo ai nuovi» | P21 | 2 | 4 | 3 | 4 | 3 | 3,05 | M | sì |
| 27 | Porta le tue leghe su un altro telefono | P28 | 3 | 3 | 3 | 3 | 3 | 3,00 | M | sì |
| 28 | Ritmo calmo | P12 | 3 | 2 | 3 | 4 | 3 | 2,95 | M | sì |
| 29 | Da solo anche senza rete | P29, P34, P08 | 3 | 2 | 3 | 4 | 2 | 2,80 | L | no |
| 30 | «Novità» con «Come prima» | P31 | 2 | 3 | 3 | 3 | 3 | 2,70 | M | no |
| 31 | Lega onesta: «Interrompi» lascia traccia, promessa prudente | P22, P11 | 2 | 3 | 2 | 3 | 4 | 2,65 | S | sì |
| 32 | Avviso per i browser troppo vecchi | P29 | 2 | 2 | 2 | 3 | 5 | 2,60 | S | sì |
| 33 | Fonti delle regole senza siti commerciali | P05 | 2 | 1 | 2 | 4 | 5 | 2,55 | S | sì |
| 34 | Partita lenta su più giorni | P24 | 3 | 2 | 3 | 3 | 1 | 2,50 | XL | no |

A parità di totale l'ordine segue impatto, poi sforzo, poi frequenza.

### 6.1 Che cosa vuol dire ogni voce [raccomandazione]

1. **Il tavolo non sparisce dopo un buco di rete.** Dopo un collegamento riuscito `net.js` non dichiara mai il tavolo
   «assente»: riprova senza fine (attesa massima 8 s) e subito su `online` e al ritorno della pagina. «Tavolo non
   trovato» solo dopo un 404 vero da una nuova `GET /api/tavoli/CODE`; `dimenticaTavolo` solo dopo quel 404. Barra:
   «Sei senza rete: riprendo appena torna». Il telefono seduto in partita chiede il wake lock e lo rinnova al ritorno
   della pagina (anche la TV). In `tick()` una mossa illegale del computer ricade su `legal[0]`. File:
   `apps/hub/src/net.js:43-49`, `main.js:255-257, 273`, `salotto.js:176-178`, `services/signal/src/worker.js`,
   `dev-server.js`, `services/table/src/durable.js`, `table.js:283-284`, `test/signal/worker.test.mjs`. Perché: è il
   reclamo più frequente (999) e Tavolata, che la partita la tiene, dice al giocatore che è sparita.

   #### Telefono sempre collegato: che cosa abbiamo preso da Super Shot

   Ramo `ci/rete2`, 06/12/2026. Super Shot (che contiene la storia del simulatore NATPF) tiene il telefono collegato
   con `site/js/tennis/phone-keep.js`, `link-life.js` e `racchetta.js`. Li abbiamo letti per le idee; il codice è
   nostro: `apps/hub/src/net.js` e `apps/hub/src/sveglia.js`. Prove: `test/hub/rete.test.mjs`,
   `test/hub/sveglia.test.mjs` (orologio finto), `tools/e2e/hub-rete.mjs`.

   | Tecnica di Super Shot | In Tavolata | Perché |
   |---|---|---|
   | Blocco dello schermo ripreso dopo un rilascio o un rifiuto a pagina visibile, con attese di 1, 2, 4, 8 s (`createWakeKeeper`) | Preso: `RIPROVA_MS`, poi ogni 8 s, solo a pagina visibile e solo se serve | Prima restava perso fino al ritorno della pagina, e lo schermo si spegneva a metà partita |
   | Blocco chiesto di nuovo a ogni tocco: iPhone vuole un gesto dopo lo schermo spento | Preso: `pointerup` e `click` passivi sul documento (con il dito l'attivazione dell'utente arriva al sollevamento, non a `pointerdown`); con il blocco tenuto non fa niente | Costa un confronto per tocco. DA VERIFICARE SU IPHONE |
   | `resume` del documento trattato come il ritorno della pagina | Preso, in `sveglia.js` e in `net.js` | Chrome su Android sospende e riprende le pagine |
   | Ogni messaggio vale come segno di vita; caduta dopo 10 s di silenzio vero (`LIFE`) | Preso con i nostri numeri: battito 5 s dopo l'ultimo messaggio, 5 s per la risposta; a pagina nascosta nessun battito | Una strada morta (socket aperto, nessuna risposta) si nota in 10 s al più. Al ping risponde `setWebSocketAutoResponse` senza svegliare il Durable Object |
   | Un controllo arrivato con più di 2,5 s di ritardo non giudica: la pagina stessa era ferma (`lateMs`) | Preso: battito nuovo e 3 s per la risposta | Senza, un telefono tolto di tasca lascerebbe un collegamento vivo prima di leggere i messaggi in coda |
   | Cambio vero del tipo di rete (`navigator.connection.type`, non le stime) o `online`: ping con 4 s (`netTypeChanged`, `suspectSeen`) | Preso: 4 s a collegamento aperto, tentativo subito a collegamento chiuso | Dal Wi-Fi ai dati la strada di prima muore ma il socket non si chiude. Il tipo lo dà solo Chrome su Android |
   | Ritorno della pagina: ping con 2 s (`onVisible`) | Preso con 3 s | Il telefono appena riacceso può avere la rete lenta a ripartire [ipotesi, da misurare]. Prima 6 s |
   | `pagehide`: lo si dice all'altra parte e si chiude (`pageGoing`) | Preso: chiusura pulita (1000) senza chiudere per sempre; `pageshow` dalla cache riapre | Il tavolo vede subito l'uscita: presenza e 60 s del capotavola partono dal momento vero. La pagina può entrare nella cache del browser: non verificato, perché il Chromium di Playwright la cache la spegne e le risposte `no-store` del server la bloccano |
   | (nostro) Messaggio a collegamento chiuso: `send()` → false e un tentativo subito, al più uno al secondo; dopo un messaggio partito, 4 s per una risposta qualunque | Nuovo | Il tavolo risponde sempre a quel collegamento: `handle()` dà `fail()` (errore a chi ha mandato) o `done()` (stato a tutti, chi ha mandato compreso), in `durable.js` e in `dev-server.js`. Non risponde solo se il tavolo è stato cancellato (la GET dà 404: «Tavolo non trovato», giusto) o se il motore lancia un errore (il rientro riceve lo stato) Il tavolo può però rispondere tardi quando aspetta una lega (`lega`, oppure `via` e `ancora` in fila dietro la consegna del rapporto di fine partita): questi messaggi non aprono la finestra di 4 s (`LENTI` in `net.js`). |

   Non presi. Il racconto della caduta per il computer (`createDropStory`, `closeMotivo`): è telemetria, e in
   Tavolata l'ospite non lascia dati. Il velo «Tocca lo schermo per riprendere» (`createResumeVeil`): serve a far
   ripartire insieme sensori e blocco; qui i sensori di movimento non ci sono e il tocco chiede già il blocco. I
   tentativi più lenti dopo il decimo (`retryPlan`, uno ogni 10 s): il nostro tetto è già 8 s; la GET di `cerca()`
   parte una volta per tentativo non riuscito e una alla volta, quindi a rete giù al più una ogni 8 s.

   | Caso (orologio finto, 30 istanti di caduta diversi) | Prima | Dopo |
   |---|---|---|
   | Strada morta a pagina visibile, senza eventi | da 7 a 26 s, mediana 19 s | da 6 a 10 s, mediana 8 s |
   | Tipo di rete cambiato (Wi-Fi ↔ dati) con la strada morta | da 7 a 26 s | 4 s |
   | Ritorno della pagina con la strada morta | 6 s | 3 s |
   | Mossa senza nessuna risposta (non per `lega`, `via`, `ancora`) | da 7 a 26 s | 4 s |
   | Pagina che se ne va (`pagehide`), vista dal tavolo | quando il sistema chiude il socket | subito: da 3 a 24 ms nell’e2e |
   | Blocco dello schermo tolto a pagina visibile | perso fino al ritorno della pagina | dopo 1 s, o al primo tocco |

   Nel browser (`hub-rete.mjs`, strada di Bruno tagliata con `routeWebSocket` subito dopo un «pong»): notata in
   10,04 e 10,05 s in due giri; con il codice di prima la barra non compare entro 12 s. Costo: a pagina visibile 12
   battiti al minuto per collegamento invece di 3; quanto pesano nel conto di Cloudflare è da verificare.

   Da provare sui telefoni veri (L2): schermo spento e riacceso su Android a metà partita; passaggio dal Wi-Fi al 4G
   (evento `change` di `navigator.connection`); risparmio energetico che toglie il blocco; battito ogni 5 s sulle TV
   (Chromium 94-108). iPhone: blocco ridato dal tocco dopo lo schermo spento, `pagehide` e cache di Safari, cambio di
   rete senza `navigator.connection`: DA VERIFICARE SU IPHONE.

2. **Mazzo sigillato.** Al «Via!» il tavolo salva lo SHA-256 del seme e mostra 8 caratteri (l'impronta) nel menu ⋯ e in
   piccolo sulla TV. A partita finita `stateFor` manda seme, opzioni e registro; il foglio «Controlla la partita»
   rigioca con `replay()` e conferma impronta, carte date e risultato. Una riga in ogni foglio delle regole dice che il
   computer vede solo le sue carte (già in #10). File: `packages/engine/src/match.js:105-106, 121-125`, `table.js`
   (`stateFor`), `apps/hub/src/menu-tavolo.js`, `apps/hub/src/controlla.js` (nuovo), prove di privacy. Perché: 736
   menzioni, la prova che gli utenti chiedono (P02), nessun concorrente la dà. **Non subito**: a fine partita tutti
   vedrebbero tutte le carte, e lo snapshot oggi «non va mai ai giocatori» (`match.js:105`). Serve una decisione
   dell'utente, in forma visiva.
   **Fatto** (ramo `ci/sigillo`, 06/12; scelta dell'utente G13, «proposta A», con il mazzo mescolato insieme): al «Via!»
   il tavolo estrae il numero di partenza (128 bit) e manda l'impronta (SHA-256); ogni telefono seduto e collegato
   manda un suo numero entro 1,5 s (chi non risponde resta fuori, e il foglio lo dice; i computer non aggiungono
   niente); il seme della partita viene in modo fisso dal numero di partenza e dai numeri (`packages/engine/src/sigillo.js`).
   A partita finita, e solo allora, il tavolo manda numero di partenza, numeri, regole e mosse; il telefono controlla
   l'impronta, il suo numero e rifà la partita con lo stesso motore: foglio «Controlla la partita» con tre spunte, le
   carte date e il numero di partenza. Le 8 cifre dell'impronta sono nel menu ⋯ e nell'angolo della TV; la lega tiene
   l'impronta con ogni partita.
   Che cosa è provato: il tavolo non può cambiare il mazzo dopo l'impronta, non può sceglierlo dopo aver visto i numeri,
   non può togliere il numero di un telefono senza che quel telefono lo veda; le mosse e il risultato tornano. Che cosa
   **non** è provato: che il computer non guardi le carte degli altri durante la partita (lo garantisce solo il codice:
   `bot(view)` riceve la vista del suo posto), né che il tavolo non mostri a un complice le carte di altri durante la
   partita. Chi non risponde in tempo (telefono in tasca) lascia al tavolo la scelta di contarlo o no: il suo foglio lo
   dice. Telefoni veri e iPhone (sessionStorage nelle schede private: DA VERIFICARE SU IPHONE) non provati.
3. **Coppie al tavolo.** Nei giochi a coppie in 4 il salotto mostra «Noi» e «Loro»; il capotavola tocca due pedine per
   scambiarle; un messaggio `coppie` riordina i posti per parità; i computer si siedono di fronte agli umani per base;
   le coppie restano dopo «Ancora» e si vedono sulla TV. File: `services/table/src/table.js:201-231`,
   `apps/hub/src/salotto.js` (`pedineHTML`), `tv-salotto.js`, `main.js`. Perché: oggi due amici con due computer sono
   sempre avversari; è il caso tipico in famiglia (103 menzioni su giocare con i propri amici). Le regole non cambiano,
   cambia solo chi siede dove.
   **Fatto** (ramo `ci/posti`, 06/12): le coppie si leggono dalle regole (Briscola, Scopa, Scopone, Burraco e Tressette
   in 4); per base prima le persone, a due a due in ordine di arrivo, poi i computer: due amici e due computer sono
   compagni (simulazione: prima 0 su 15 partite, dopo 15 su 15). Nel salotto «Noi» e «Loro», «Scambia» per il
   capotavola; sulla TV ogni coppia nel suo riquadro con «contro»; le coppie restano dopo «Ancora».
4. **Specchio senza fantasma.** Prima di passare a `#/tv/CODE` il telefono manda «esci» e dimentica il posto; il ruolo
   di capotavola passa subito; «Le mie carte» sparisce su quella pagina; in partita il pulsante diventa «Prima finisci
   la partita». Nuovo passo e2e: due telefoni, «Via!», primo turno a un giocatore collegato. File: `main.js:399`,
   `cast.js:63`, `tv-salotto.js:14`, `table.js:266-270`, `tools/e2e/hub-trasmissione.mjs:105-111`. Perché: la messa in
   opera è il momento più fragile (P26) e oggi blocca la partita.
5. **«Questo schermo è il tavolo».** Sotto i tre modi un link discreto per qualunque schermo grande: apre un tavolo e
   va dritto a `#/tv/CODE` come TV, senza nome. Il QR compare subito; il primo telefono che entra è capotavola, come
   già previsto. Allineare `docs/gaming-hub/07-roadmap.md:28`. File: `menu.js:109-124`, `main.js:89-105`,
   `tv-salotto.js:47`. Perché: rimette il tablet in orizzontale come tavolo di famiglia (P25) e mette le TV Samsung e
   LG, senza Chromecast, alla pari.
   **Fatto** (ramo `ci/inizio`, 06/12): sotto i tre modi e il codice dell'Inizio «Usa come tavolo» con l'icona della TV,
   solo sugli schermi larghi almeno 600 px (tablet, computer, browser della TV; sul telefono l'Inizio resta entro 15
   parole). Apre un tavolo e va dritto a `#/tv/CODICE`, senza nome e senza posto; codice e QR subito; il tavolo non si
   ricorda tra gli ultimi di quello schermo. Il primo telefono che entra è il capotavola: era già così in `table.js`
   (`capoOf`, la TV non è un giocatore). Con il telecomando su e giù escono dal campo del codice (solo da lì: le scelte
   a gruppo e gli altri campi tengono le frecce). Roadmap allineata. Prove: `test/hub/catalogo.test.mjs`,
   `tools/e2e/hub-trasmissione.mjs` (con le frecce fino al pulsante, QR intero, primo telefono capotavola che sceglie
   il gioco; frecce in `#/leghe/nuova`), `tools/e2e/hub-tavolo.mjs` (sul telefono il pulsante non c'è). Non verificato:
   browser e telecomandi veri delle TV Samsung (Tizen) e LG (webOS), tablet Android veri, iPad e Safari (DA VERIFICARE
   SU IPHONE).
6. **Chi manca si vede, e il computer può giocare al suo posto.** Passo 1 (S): pedina spenta e «scollegato» sul posto, e
   sulla TV «Tocca a Bruno · scollegato». Passo 2 (M): dopo 60 s il capotavola vede «Fai giocare il computer per
   Bruno»; il posto diventa «Bruno · computer» e torna a Bruno quando rientra. Mai in automatico. In lega il rapporto
   segna il posto sostituito. File: `table.js:109-122, 296-302`, `durable.js`, `frasi.js:68-72, 122-127`,
   `menu-tavolo.js`, `services/lega/src/lega.js`. Perché: 322 menzioni; gli utenti chiedono proprio un computer che
   entra con un'etichetta.
   **Fatto il passo 1** (ramo `ci/tavolo`, 06/12): pedina spenta e «Scollegato» nell'ovale, sulla TV in attesa e nei
   posti in partita (telefono e TV); «Tocca a Zia · Scollegato» quando è il suo turno. Il passo 2 (il computer al posto
   di una persona) aspetta una decisione dell'utente.
7. **Il conto si controlla a occhio.** A fine smazzata un foglio «Le prese» con le carte di ogni parte per seme, quelle
   che hanno fatto punto evidenziate, e un contatore che fa 40 carte (Scopa) o 120 punti (Briscola). La tabella
   «Punti» aperta; la primiera con le 4 carte; le accuse del Tressette con il nome. Le prese diventano pubbliche solo
   nel conto. File: `games/briscola/ui.js:90-98`, `games/scopa/rules.js:95`, `games/scopa/ui.js:44-64`,
   `games/scopone/ui.js:46`, `games/tressette/ui.js:80-98`, `frasi.js:134`. Perché: «vedere le carte prese» e i conti
   sbagliati (P02, P18); il conto in chiaro è la fine tradizionale della smazzata.
   **Fatto** (ramo `ci/conto`, 06/12): a fine smazzata il foglio «Le prese» in Briscola, Scopa, Scopone e Tressette,
   con le carte di ogni parte per seme, quelle che fanno punto in evidenza e il contatore (40 carte, 120 punti, il
   totale del Tressette); le prese entrano nella vista solo a mano finita (prove sulla vista durante il gioco). Sulla
   TV il conto entra tutto nello schermo; il foglio aperto non salta quando qualcuno si scollega.
8. **Compagno di Briscola con le convenzioni.** `view.played` con le carte delle prese chiuse; «bravo» conta briscole e
   carichi fuori; nelle ultime 3 prese con `carteDelCompagno` non prende ciò che il compagno prende meglio e non
   spreca l'asso di briscola alla penultima. Prove a 4; commenti corretti; poi lo Scopone. File:
   `games/briscola/rules.js:90-105`, `games/briscola/bot.js`, `games/scopone/bot.js`, `test/games/briscola.test.mjs`,
   `livelli.test.mjs`. Perché: primo tema della Briscola WhatWapp (52/200); e oggi la nota «Bravo: si ricorda le carte
   uscite» (`menu.js:208`) non vale per la Briscola.
   **Fatto per la Briscola** (ramo `ci/compagno`, 06/12): la vista ha `played` (carte delle prese chiuse, mai mani o
   tallone); «normale» ricorda briscole e carichi, «bravo» tutte le carte e a tallone finito prova i modi di dividere
   le carte che non vede (tetto di 10.000 posizioni). Su 2000 partite a 4 con semi fissi: asso di briscola sprecato su
   meno di 10 punti nelle ultime 4 prese 3,9% → 0,7% («normale») e 3,9% → 1,8% («bravo»); da ultimo, il «bravo» che
   supera con la briscola la presa del compagno 15 → 0; «bravo» contro «normale» 55%. Prove in
   `test/games/briscola.test.mjs` e `livelli.test.mjs`. Resta da fare: lo Scopone (niente prese, serve un lavoro a sé) e
   la Briscola in 3. Non verificato con persone vere (L5).
9. **Carte grandi e tavolo a zone (G12).** «Carte grandi» nel menu ⋯ e un controllo geometrico nell'e2e a 360×640 e
   412×915 che fallisce se una carta copre un nome o il turno. **Non subito**: taglia L, aspetta la decisione G12.
10. **Dire quello che è già vero.** Una riga sotto il marchio («Gratis, senza pubblicità, senza account»), un invito
    che dice «tocca il link, niente da installare», la meta description; in «Come funziona» «Si paga qualcosa? No» e
    «niente tempo per turno, nessuno ti caccia»; in ogni foglio delle regole «Il computer vede solo le sue carte e
    gioca le mosse che puoi fare tu»; una prova «niente muri» (Premium, VIP, Gold, abbonamento, sblocca). File:
    `menu.js:109-124, 263-271`, `main.js:335-340`, `apps/hub/index.html`, `games/guide.js`,
    `test/hub/catalogo.test.mjs`. Testi con la skill `scrittura-tavolata`.
    **Fatto** (ramo `ci/inizio`, 06/12): sotto il marchio «Gratis, senza pubblicità, senza account» sugli schermi da
    600 px in su; sul telefono solo «Gratis», perché la riga intera porta l'Inizio a 19 parole contro il tetto di 15
    (`redesign/09-pelle-sul-tavolo.md` §2.5, decisione G9): la riga intera anche sul telefono è una scelta dell'utente.
    L'invito dice «tocca il link, niente da installare»; la descrizione della pagina dice gratis, senza pubblicità,
    senza account, niente da installare; in «Come funziona» «C'è un tempo per il turno?» e «Si paga qualcosa?». Nelle
    regole dei 9 giochi con il computer, nella pagina e nel foglio al tavolo, una riga scritta una volta in
    `apps/hub/src/regole.js`: «Il computer vede solo quello che vedresti tu al suo posto e gioca le mosse che puoi fare
    tu.» Non «solo le sue carte»: nella Briscola in quattro, finito il mazzo, i compagni vedono le carte l'uno dell'altro
    (Sì di solito), anche il computer. Prove: `test/hub/muri.test.mjs` (niente Premium, VIP, Gold, abbonamento, sblocca
    nelle pagine e nei file con i testi; le righe nuove ci sono; il computer riceve la vista di un telefono al suo posto,
    con il minimo e il massimo dei posti di ogni gioco e nella Briscola in quattro fino alla fine; nessuna sveglia sul
    turno di una persona; il capotavola toglie solo i computer), `test/hub/catalogo.test.mjs` (Inizio sul telefono entro
    15 parole), `tools/e2e/hub-tavolo.mjs`. Non verificato: il foglio di condivisione dei telefoni veri (Android; DA
    VERIFICARE SU IPHONE): il testo contiene già il link e `navigator.share` riceve anche `url`, qualche app potrebbe
    mostrarlo due volte, come prima di questo ramo.
11. **Riprendi il tuo posto.** Se entra una persona nuova durante la partita mentre un posto umano è scollegato:
    «Eri seduto qui?»; il capotavola conferma e la chiave passa al nuovo telefono; in alternativa un codice del posto
    di 4 cifre nel menu ⋯. File: `table.js:169-185`, `salotto.js`, `menu-tavolo.js`. Perché: il posto oggi dipende da
    localStorage (`table.js:177`).
    **Fatto** (ramo `ci/posti`, 06/12): un telefono nuovo, in partita, vede «Eri seduto qui?» con i posti scollegati;
    il capotavola conferma («Passi il posto di … al telefono nuovo?») e la chiave passa; oppure il «codice del posto»
    (4 cifre a caso, nel menu ⋯ solo del suo telefono, nuovo a ogni partita e dopo ogni passaggio, valido solo con il
    posto scollegato, 10 tentativi sbagliati al massimo). Nelle leghe il risultato resta del giocatore della lega.
    Limite noto: se il capotavola dice sì dopo che il telefono che chiedeva se n'è andato, il posto va alla sua chiave;
    si può chiedere di nuovo finché il posto è scollegato.
12. **La Smorfia al tavolo.** Opzione «Smorfia: no / di famiglia / completa», «di famiglia» per base; il banco vede il
    numero grande con il nome e «Ripeti»; la TV scrive il nome sotto il numero; il banco lo legge ad alta voce. File:
    `games/tombola/rules.js`, `games/tombola/ui.js`, `games/tombola/smorfia.js` (nuovo). Condizione: l'elenco è
    PARZIALE e va riletto su un'edizione a stampa; le figure volgari vanno sostituite nella versione di famiglia
    (`giochi-delle-feste.md:187-190`). Se la verifica non arriva in tempo, si esce senza. Resta «subito» perché
    l'elenco c'è già nella ricerca e va solo riletto; per i segni della Briscola (#24) l'elenco manca del tutto.
13. **Il computer si riconosce.** Robot nella pedina, etichetta «computer» (anche in `aria-label`) su telefoni, TV e
    risultati; i nomi caldi restano. File: `frasi.js:68-72, 122-127`, `icons.js`, `games/*/ui.js`, CSS.
    **Fatto** (ramo `ci/tavolo`, 06/12): robot nella pedina in partita, «Computer» accanto al nome nei posti, nelle righe
    della fine e nell'ovale, «(computer)» per il lettore di schermo in tutti i giochi; i nomi caldi restano.
14. **«Siete in 5: giocate a…».** Fino a tre pulsanti con i giochi adatti al numero presente, e «Aggiungi il computer»
    quando mancano giocatori. File: `salotto.js:37, 136`, `menu-tavolo.js:146-158`, `games/catalog.js`.
    **Fatto** (ramo `ci/tavolo`, 06/12): per il capotavola, se il gioco scelto non va con chi c'è, «Aggiungi il
    computer» e fino a tre giochi adatti (`giochiPerVoi` in `salotto.js`), nel tetto di parole del salotto.
15. **Siediti con un tocco.** Chip Nonna, Nonno, Mamma, Papà, Zia, Zio, Ospite; il server aggiunge un numero se il nome
    c'è già; «Cambia» accanto alla pedina. File: `salotto.js:141-150`, `main.js`, `table.js:169-185`.
    **Fatto** (ramo `ci/tavolo`, 06/12): chip Nonna, Nonno, Mamma, Papà, Zia, Zio, Ospite; il tavolo aggiunge il numero
    se il nome c'è già («Nonna 2», `nomeLibero` in `table.js`); «Cambia» sulla propria pedina.
16. **«Consiglio» per chi impara.** Interruttore «Aiuti per chi impara» del capotavola, visibile a tutti; il server fa
    girare il computer del gioco sulla tua vista e manda solo a te la mossa suggerita; mai in lega. Più il foglio dei 3
    passi alla prima partita di ogni gioco. File: `table.js`, `durable.js`, `dev-server.js`, `games/*/bot.js`,
    `main.js:209-213, 401-402`, `frasi.js:57-59`.
17. **Tavoli aperti della lega.** La pagina della lega, solo per i membri, mostra i tavoli dove manca qualcuno. **Non
    subito**: è una forma di matchmaking e chiede un collegamento nuovo tra tavolo e lega.
18. **Scopa con le regole di casa.** Re bello e napola (dal codice dello Scopone) e asso pigliatutto con la sua
    sotto-scelta (VERIFICATO nella ricerca); una riga con le regole in vigore sulla TV e nel menu ⋯ da
    `riassuntoRegole()` (`regole.js:44-48`). File: `games/scopa/*`, `games/scopone/rules.js`, `tv.js:33`, `regole.js`.
19. **Lo schermo non resta indietro.** Scene dall'ultimo stato in coda, scene intermedie accorciate quando ce n'è più di
    una, ultima presa come chip, carta che lascia la mano al tocco; script e2e con 8 telefoni che misura il tempo mossa
    → TV con un tetto scritto. File: `main.js:165-185`, `gesti.js`, `games/*/ui.js`, `tools/e2e/`.
    **Fatto** (ramo `ci/ritmo`, 06/12): la coda degli stati sta in `apps/hub/src/coda.js` (prima in `main.js`). I
    fotogrammi di uno stato nuovo si calcolano dall'ultimo stato in coda, non dalla scena sullo schermo: prima, con gli
    stati più veloci delle scene, la presa dopo si perdeva o mostrava carte già prese (Scopa in 2, due stati durante
    una scena: su 522 casi 208 prese perse e 314 con la tavola sbagliata; Scopa in 4, uno stato durante la scena: 701
    su 701 sbagliate). Quando dietro a una scena ne aspetta un'altra, quella sullo schermo resta al più 400 ms, anche se
    era già cominciata; l'ultima resta intera. La carta toccata lascia subito la mano e vola verso il punto d'arrivo
    che avrebbe preso trascinandola (`gesti.js`, `toccata`); se il tavolo rifiuta, o non risponde in 4 s, torna in
    mano; una mossa che non porta la carta da nessuna parte («Tengo» del Cucù) non vola. Il chip «Ultima presa» c'è
    (`partita.js`, `chipUltimaPresa`) ma non si vede in nessun gioco: vedi la #28. Prove: `test/hub/coda.test.mjs`
    (con la coda di prima 5 prove su 9 rosse), `test/hub/gesti.test.mjs`, `tools/e2e/hub-gesti.mjs`,
    `tools/e2e/hub-ritmo.mjs`: Tombola con 8 telefoni e la TV, Briscola in 4, Scopa contro tre computer, con i tetti
    scritti nel file: per ogni tempo il 95° percentile e il massimo, su 20 misure (il 95° è la seconda peggiore, un
    intoppo solo deve stare sotto il massimo; `tools/e2e/lib/tempi.mjs`, provato da `test/hub/tempi.test.mjs`).
    Misure su questa macchina (5 giri): «Estrai» → TV 95° al più 34 ms e massimo 56, → tutti gli 8 telefoni 95° al
    più 37 ms e massimo 48, carta toccata → TV 95° al più 38 ms e massimo 70; tetti 300 e 800 ms (400 e 1000 per gli
    8 telefoni). Dal turno al nastro «Tocca a te» solo l'ultima presa (scarto 12-39 ms in 11 giri), con la coda di
    prima scarti fino a 1948 ms (3 giri su 3 rossi). Non provato su telefoni e TV veri né su una rete vera (L2): lì
    conta il tempo della rete. Il volo della carta al tocco su Safari: DA VERIFICARE SU IPHONE.
20. **Briscola al meglio di 3.** Opzione «partita»: una smazzata, al meglio di 3, al meglio di 5; base al meglio di 3
    (G7). Fase «smazzata», mazziere che gira, 60 a 60 che non conta. File: `games/briscola/rules.js:42-59`, `ui.js`,
    `bot.js`, prove.
21. **Piacentine e prova dei semi.** **Non subito**: taglia L, disegno da zero (`proprieta-intellettuale.md:176`).
22. **Reazioni rapide.** 6 reazioni fisse in italiano, una ogni 3 s per posto, visibili 4 s accanto alla pedina. File:
    `table.js`, `scena.js`, `partita.js`, `tv.js`.
23. **Il tavolo parla.** Interruttore sulla TV: legge il numero della Tombola (con la Smorfia se accesa) e «Tocca a
    Nonna Ada»; `speechSynthesis` in italiano, altrimenti il telefono del capotavola. Da provare sulle TV vere (L2).
    Dopo la #12.
24. **Segni nella Briscola a 4.** **Non subito**: la ricerca nomina i segni (`carte-italiane.md:106, 111-112`) ma
    l'elenco va preso da una fonte prima del codice.
25. **Ti avvisa quando tocca a te.** Vibrazione breve e titolo «Tocca a te · Tavolata»; scelta «Silenzioso». File:
    `main.js:346, 444`, `menu-tavolo.js`, `store.js`.
    **Fatto** (ramo `ci/avvisi`): `apps/hub/src/turno.js` (chiamato da `step()` in `main.js` dopo il disegno): sul
    telefono seduto in partita il turno è il nastro «Tocca a te» disegnato sulla mano (non «hai una mossa valida»: nel
    Mercante in rete chi ha carte può sempre venderle, ma il turno è del mercante). Quando il turno passa a te una
    vibrazione di 120 ms, una volta sola, mai sul primo stato dopo il collegamento, mai sui ridisegni e mai quando gli
    altri posti sono tutti del computer (non aspetti nessuno); il titolo «Tocca a te · Tavolata» finché tocca a te,
    «Tavolata» quando hai giocato o il tavolo non c'è più (404). Nel menu «⋯» «Quando tocca a te: Vibra · Silenzioso»
    (chiave `tavolata.silenzioso`), solo dove c'è `navigator.vibrate` e il dito (`pointer: coarse`): non sul computer.
    Prove: `test/hub/turno.test.mjs` (anche una partita intera di Mercante in rete a 3), `test/hub/aiuti.test.mjs`,
    `tools/e2e/hub-tavolo.mjs` (con le schede nascoste emulate: Chromium senza finestra non nasconde le schede).
    Non provato su telefoni veri: il browser vibra solo con la pagina in vista, e Chrome rallenta i timer delle schede
    nascoste (il nastro che segue una scena può arrivare più tardi); Safari su iPhone non ha `navigator.vibrate`,
    resta il titolo: DA VERIFICARE SU IPHONE.
26. **Togli e porta chiusa.** «Togli dal tavolo» sulla pedina di una persona (nel salotto e a fine partita) e «Chiudi il
    tavolo ai nuovi» nel menu ⋯; la TV nasconde il QR. File: `table.js:169-185, 212-231`, `salotto.js`,
    `menu-tavolo.js`, `tv-salotto.js`.
27. **Leghe su un altro telefono.** QR con un codice di passaggio di 10 minuti, valido una volta; «Riunisci» per
    l'organizzatore. File: `packages/leghe/src/privata.js`, `services/lega/src/lega.js`, `apps/hub/src/leghe.js`.
28. **Ritmo calmo.** «Ritmo: normale / calmo» del capotavola, che raddoppia attese e scene; chip «Ultima presa» solo
    se la fonte permette di guardarla. File: `table.js:26`, `main.js`, `menu-tavolo.js`, `games/*/ui.js`.
    **Fatto** (ramo `ci/ritmo`, 06/12): `table.ritmo` («normale» o «calmo»), messaggio `ritmo` solo dal capotavola e
    fuori dalla partita (`table.js`, `RITMI`). Si sceglie nel foglio delle regole del salotto («Ritmo: Normale ·
    Calmo») e nella preparazione contro il computer; con «Calmo» tutti vedono «Ritmo calmo» (telefoni nel salotto e
    TV), un dato con la parola come il mazzo (14 §2, `ritmoTavolo` in `dati.js`): non un'etichetta di stato, perché il
    verde «ok» vuol dire «va, è aperto». «Calmo» raddoppia l'attesa del computer (1100 → 2200 ms, il riepilogo 4000 → 8000), le pause dei
    fotogrammi (la presa completa 1500 → 3000 ms), il tempo in vista delle scene e i 400 ms della scena accorciata; i
    movimenti delle carte no (13 §3). Ultima presa: nessuna ricerca dice che si può guardare, per nessun gioco, e per
    lo Scopone `carte-italiane.md` (scheda 20) dice il contrario: «Le prese già fatte restano coperte». Il chip resta
    spento ovunque; `SENZA_FONTE` in `partita.js` elenca Briscola, Tressette, Scopa, Scopone e Rubamazzo con quello
    che dice la ricerca. Il Tressette mostra già l'ultima presa sul tavolo (`games/tressette/ui.js`) senza una fonte:
    da decidere con la fonte. Prove: `test/table/table.test.mjs`, `test/hub/coda.test.mjs`,
    `test/hub/partita.test.mjs`, `test/hub/salotto.test.mjs`, `test/hub/tv.test.mjs`, `tools/e2e/hub-ritmo.mjs` (con
    «calmo» il computer risponde in 2201-2206 ms invece di 1099-1102, la presa resta 3004 ms invece di 1504).
29. **Da solo anche senza rete.** Il tavolo gira nella pagina con `connectLocal()`. **Non subito**: è un secondo
    ambiente del tavolo (tempi, salvataggio, computer), per me taglia L; la #1 copre prima il caso più comune.
30. **Novità con «Come prima».** **Non subito**: serve quando arrivano i primi utenti veri.
31. **Lega onesta.** «Interrompi» in una partita di lega scrive un rapporto «interrotta» con il nome; la frase sulla
    lega pubblica diventa prudente. File: `table.js:133-141, 261-264`, `lega.js`, `leghe.js:119-121`.
    **Fatto** (ramo `ci/avvisi`): «Interrompi» del capotavola in una partita di lega (il gioco conta) manda alla lega
    un rapporto senza risultato con l'impronta di chi l'ha interrotta (`rapportoInterrotta()` in `table.js`); la
    lega non dà punti e scrive nello storico «Anna ha interrotto una partita: Briscola · Anna, Bruno» (`registra()` in
    `packages/leghe/src/privata.js`; un ospite diventato capotavola resta «Un ospite del tavolo», la lega non tiene il
    suo nome). La stessa persona che interrompe di nuovo la stessa partita nello stesso giorno non aggiunge righe: «Anna
    ha interrotto 2 partite: …» (lo storico tiene 60 righe e una fila di interruzioni le spingeva fuori). La conferma
    lo dice prima, in una riga, solo se la lega è ancora in corso (`table.lega.fine`): a lega finita la lega non
    scrive niente. La Lega Tavolata non promette più gironi, promozioni e stagioni (le regole di `pubblica.js` non
    sono collegate a nessun server): «In arrivo» e «Non ha una data. Prima servono l'account, che resterà
    facoltativo, e regole contro chi gioca con due nomi o si accorda con l'avversario.» Prove:
    `test/leghe/servizi.test.mjs`, `storico.test.mjs`, `pagine.test.mjs`, `tools/e2e/hub-leghe.mjs`.
32. **Browser troppo vecchi.** Un controllo in `index.html` mostra «Questo browser è troppo vecchio per Tavolata: prova
    con Chrome aggiornato» invece della pagina bianca. **Fatto** (ramo `ci/piccole`): `browserMancano()` in
    `apps/hub/index.html` (moduli, sintassi ES2021, `Array.prototype.at`, WebSocket, proprietà CSS; Chromium 94
    passa) e l'avviso «Browser troppo vecchio», con un testo apposta per la TV. Prove:
    `test/hub/browser-vecchio.test.mjs`, `tools/e2e/hub-tavolo.mjs`. Non provato su TV vere.
33. **Fonti senza siti commerciali.** Restano visibili Wikipedia, Pagat e federazioni; le altre vanno in
    `docs/gaming-hub/ricerca`; prova su un elenco di domini. File: `games/guide.js`, `regole.js:127`, prova.
    **Fatto** (ramo `ci/piccole`): tolte da `games/guide.js` le otto fonti commerciali; restano in
    `docs/gaming-hub/redesign/02-benchmark-regole.md` §1.1, con una nota, e nei commenti dei motori. Prova:
    `test/hub/fonti.test.mjs`.
34. **Partita lenta su più giorni.** **Non subito**: chiede notifiche push, cioè infrastruttura nuova.

---

## 7. Che cosa realizzare subito [raccomandazione]

26 voci rispettano le condizioni. Le divido in tre ondate. Ogni passo: prove verdi (`npm test`), e2e dove c'è
interfaccia, poi le prove su telefoni e TV veri (L2). Dove serve l'iPhone: DA VERIFICARE SU IPHONE.

**Ondata 1 · taglia S, i difetti del momento d'uso e le parole (pochi giorni)**

1. #1 Il tavolo non sparisce dopo un buco di rete. Prima di tutto: colpisce telefoni e TV in ogni modo.
2. #4 «Usa questo schermo come tavolo» senza fantasma, con il nuovo passo e2e.
3. #5 «Questo schermo è il tavolo» dalla pagina d'inizio, e la roadmap allineata.
4. #6 passo 1: «scollegato» sul posto (la parte S della voce).
5. #13 Il computer si riconosce sempre.
6. #10 Dire quello che è già vero, con la prova «niente muri».
7. #14 «Siete in 5: giocate a…» e #15 Siediti con un tocco.
8. #25 Avviso del turno.
9. #31, #32, #33: lega onesta, browser vecchi, fonti senza siti commerciali.

**Ondata 2 · taglia M, il cuore della partita**

1. #3 Coppie al tavolo.
2. #6 passo 2: il computer gioca per chi manca, se il capotavola lo chiede.
3. #12 La Smorfia, adesso perché la stagione è dicembre-gennaio; solo con l'elenco verificato.
4. #7 Il conto si controlla a occhio.
5. #8 Compagno di Briscola con le convenzioni.
6. #11 Riprendi il tuo posto (usa gli stessi percorsi di ripresa della #1).
7. #19 Lo schermo non resta indietro, con la misura della latenza.
8. #20 Briscola al meglio di 3, #18 Scopa con le regole di casa, #16 «Consiglio».

**Ondata 3 · compagnia e comodità**

#22 Reazioni rapide, #23 Il tavolo parla (dopo la #12), #26 Togli e porta chiusa, #27 Leghe su un altro telefono,
#28 Ritmo calmo (dopo la #19, che tocca le stesse durate).

Legami tra le voci: #1 prima di #11 e #29; #6 usa la presenza già calcolata per il capotavola (`capoAwayMs`); #7 e #2
toccano entrambe la fase «fine»; #12 prima di #23.

Da preparare in parallelo, in una pagina privata con schermate vere, come chiede `CLAUDE.md`: la decisione sul mazzo
sigillato (#2) e quella del tavolo leggibile (G12, #9).

---

## 8. Opportunità rimaste e raccomandazioni

- **Prova di onestà** [raccomandazione]. Il mazzo sigillato (#2) è la voce con il vantaggio più alto: il sospetto di
  truffa è il terzo reclamo per numero e nessuno risponde con una prova. Una variante più leggera da mostrare
  nella decisione: impronta all'inizio e rivelazione del seme a fine partita senza mostrare le mani (si controlla
  solo con uno strumento a parte). [ipotesi] Convince meno, ma tocca meno la regola sulla privacy.
- **Il terreno meno conteso** [ipotesi]. «Gratis, senza pubblicità, senza account» lo promettono già sei nuovi
  concorrenti. Restano poco contesi il telefono come mano con la TV come tavolo, il gioco nella stessa stanza, la
  Tombola con la Smorfia e un banco vero. [raccomandazione] Mettere questi nella frase di presentazione: «Il telefono è
  la tua mano, la TV è il tavolo».
- **Gettoni solo dentro la partita** [raccomandazione]. P03 mostra che anche una valuta senza valore fa sembrare
  costruite le sconfitte. Tenere i gettoni di Sette e mezzo e Mercante come oggi: nascono e muoiono con la partita, mai
  un saldo, mai un limite giornaliero, mai un premio fuori dalla partita.
- **Mai gioco automatico sull'interruzione** [raccomandazione]. Il computer al posto di una persona solo se il
  capotavola lo chiede, con l'etichetta, e reversibile (#6). Il contrario è il reclamo WhatWapp del 2026.
- **Niente chat libera, niente matchmaking pubblico** [raccomandazione]. Lasciare la «Lega Tavolata» pubblica ferma
  finché i tavoli aperti della lega (#17) non sono provati; scrivere prima il piano contro account multipli,
  collusione e moderazione.
- **Mazzi regionali** [raccomandazione]. Dopo le Napoletane, le Piacentine e le Trevisane (#21), con la prova automatica
  sul disegno: un solo errore di carta resta nelle recensioni per anni.
- **Gioco nella stessa stanza senza internet** [ipotesi]. Il Bluetooth tolto da WhatWapp manca ancora a qualcuno (treno,
  famiglia). Un collegamento locale tra telefoni è infrastruttura nuova: da studiare dopo il gioco da soli offline
  (#29).
- **Accessibilità** [ipotesi]. Nessun utente parla di daltonismo o lettori di schermo, ma la leggibilità per gli
  anziani torna spesso (P30). Carte grandi (#9), il tavolo che parla (#23) e indici negli angoli già presenti sono la
  base.
- **Partite lente tra famiglie lontane** (#34): utile, ma chiede notifiche push. Da riprendere con l'account
  facoltativo (G10).

---

## 9. Limiti della ricerca e prossimo monitoraggio

### 9.1 Limiti

- **Conteggi sommati.** Il totale di ogni schema somma i conteggi dei raccoglitori: la stessa recensione può contare in
  più schemi. Dove un tema era dentro un altro dello stesso raccoglitore si è sommato solo il più grande. Codifica a
  mano, un codificatore per raccoglitore: più o meno qualche unità. La mappa della somma è tra le note grezze, fuori dal repository.
- **Campioni sbilanciati.** Google Play ordinato per utilità pesca recensioni vecchie (2018-2022), lunghe e negative;
  le recenti WhatWapp si sovrappongono e non sono state ripulite per id. L'App Store dà solo le circa 150 più recenti,
  senza risposte degli sviluppatori. Trustpilot raccoglie soprattutto scontenti (media 1,8-2,3). I conteggi dicono di
  che cosa sono fatti i reclami, non quanto è soddisfatto chi gioca.
- **Store e app mancanti.** Nessun dato App Store per Tressette, Scala 40, Burraco La Sfida, Briscola Più e i giochi
  stagionali. Il campione di Briscola Online è quasi tutto precedente alla versione 5.0 di novembre 2026. WhatWapp e
  Spaghetti non hanno una pagina Trustpilot e su Reddit le ricerche danno rumore.
- **Stagionali scarsi.** Tombola 81 recensioni più 2 discussioni; Sette e mezzo 77; Mercante in fiera 2; Cucù nessun
  dato. P33 e le parti di P17 e P18 sul Sette e mezzo poggiano su campioni piccoli.
- **TV e party scarsi.** Jackbox solo da Reddit; CardzMania nessun dato; Trickster 3 discussioni; BGA solo 24 recensioni
  italiane; nessuna recensione italiana di cardgames.io.
- **La TV quasi assente.** 0 recensioni italiane su circa 3.100 parlano di TV, Chromecast o AirPlay; segnali sulla
  stessa stanza: 32. È assenza di prova, non prova di assenza.
- **Accessibilità quasi muta.** Nessun elemento su daltonismo o lettori di schermo; età e genere dei recensori ignoti.
- **Comunità non lette.** Gruppi Facebook (probabilmente le comunità principali di burraco e briscola), forum di
  burraco, Discord (serve l'accesso).
- **Limiti di Reddit.** Due esecuzioni fermate al tetto di spesa, al massimo 8 commenti per post nelle letture larghe,
  molte discussioni vecchie (2014-2021), post dei subreddit italiani arrivati tradotti in inglese.
- **Risposte degli sviluppatori poco usate.** WhatWapp 14 lette, Spaghetti solo come contesto; «risposte fisse» poggia
  su queste e su ciò che dicono gli utenti.
- **«Truccato» è una percezione** (P01), non verificata. Alcuni «errori di regola» sono varianti o malintesi. Le lodi
  ad AirConsole TV sono probabilmente gonfiate da una campagna di recensioni.
- **Guasti tecnici.** Il download dei dataset Apify ha risposto 403: tutto è passato a pagine. Due ricerche web sono
  scadute (Mercante in fiera; lo sviluppatore di Scala 40 Online, non verificato). Il numero di installazioni non è
  stato controllato per Tombola, Sette e mezzo e Scala 40.
- **Lato Tavolata.** Lettura del codice e simulazioni node, nessun `npm test`, nessuna build, nessun dispositivo vero.
  Lo scivolamento delle scene (P09) è da lettura, non riprodotto. Le schermate e2e in `tools/e2e/out` sono vecchie.

### 9.2 Che cosa rilanciare, e quando

**Decisione dell'utente (06/12/2026, `docs/DECISIONI.md` G13): «Nessun controllo settimanale».** Nessuna attività
programmata sulle recensioni. La tabella resta come riferimento per quando l'utente chiede un nuovo giro.

| Che cosa | Come | Quando | Costo stimato |
|---|---|---|---|
| Recensioni recenti delle 13 app principali (WhatWapp 4, Spaghetti 6, Dal Negro 2, Jogatina 1) | thewolves/google-play-reviews-scraper, `sort: "NEWEST"`, `maxItems: 100`, IT/it; stessi codici di tema | Ogni mese, il primo lunedì | circa 0,3 USD |
| App Store, le 6 app più le 4 mancanti (Tressette, Scala 40 Più, Briscola Più, Burraco La Sfida) | thewolves/appstore-reviews-scraper, `country: "it"`, `maxItems: 150` | Ogni 3 mesi | circa 0,2 USD |
| Briscola Online 5.0 (WhatWapp, rifatta a novembre 2026): partite lunghe e ritorno al tavolo | App Store e Google Play NEWEST | Metà gennaio 2027, poi con il giro trimestrale | circa 0,05 USD |
| Giochi stagionali (Tombola, Sette e mezzo, Mercante in fiera; cercare un'app di Cucù) | Google Play HELPFULNESS e NEWEST | Ogni anno a metà gennaio, dopo le feste | circa 0,1 USD |
| Trustpilot (BGA, cardgames.io, Burraconline, GameTwist) | automation-lab/trustpilot, ordinate per data | Ogni 3 mesi | circa 0,2 USD |
| Reddit (r/italy, r/Italia, r/italygames, r/CasualIT, r/jackboxgames, r/airconsole, r/SideProject) | automation-lab/reddit-scraper, `sort: "new"`, `timeFilter: "year"` | Ogni 3 mesi | circa 0,5 USD |
| Nuovi concorrenti gratis e senza pubblicità; «TV come tavolo»; mazzo verificabile | apify--web-search su nomi di prodotti e giochi | Ogni mese | circa 0,05 USD |

Indicatori da seguire a ogni giro: quota di recensioni su mazzo truccato, pubblicità, blocchi e computer nascosti;
menzioni di TV, Chromecast, AirPlay e stessa stanza (oggi 0 su circa 3.100); chi copia il «mazzo verificabile».

Lacune da colmare a mano, senza raccolta automatica dietro un accesso: gruppi Facebook di burraco e briscola (lettura,
niente nomi), recensioni Steam di Jackbox, CardzMania, l'app Scopa! che dichiara VoiceOver.

Lato Tavolata, prima di ripetere il confronto: prove L2 con 4-8 telefoni e una TV vera (latenza, specchio, Chromecast);
iPhone per wake lock e memoria del browser (DA VERIFICARE SU IPHONE); schermate e2e rigenerate dal codice di oggi.

Tetto di spesa: sotto 1,5 USD a trimestre con questo piano.
