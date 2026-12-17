# Pronti al lancio · lista di controllo tecnica (PRD)

Scritta il 17/12/2026 dal dipartimento Prodotto, ingegneria e IT. Primo post proposto: domenica 20/12/2026. In questo
giro non è stato cambiato niente nel codice: è analisi e piano. Ogni voce dice che cosa va fatto, in quali file,
quante ore, da che cosa dipende, come si prova e quando serve.

Le tre classi: **BLOCCANTE** (senza questa non si fa il primo post), **SUBITO DOPO** (nelle due settimane dopo il
lancio), **FUTURO**.

Come leggere «verificato»: «verificato nel codice» vuol dire che ho letto il file oggi; «verificato sulla fonte» che ho
letto oggi la pagina citata; tutto il resto è scritto come non verificato.

## Riepilogo

| N. | Voce | Classe | Ore dell'agente | Ore di Sergio | Dipende da |
|---|---|---|---|---|---|
| 1 | Dominio nuovo collegato al sito | BLOCCANTE | 0,5 | 0,5 | scelta di Sergio |
| 2 | Piano di Cloudflare | BLOCCANTE | 0 | 0,25 | scelta e spesa di Sergio |
| 3 | Ricevitore Cast aggiornato e pubblicato | BLOCCANTE (con ripiego) | 0,25 | 0,5 più l'attesa di Google | voce 1, Sergio |
| 4 | Pagine vecchie fuori dal build | BLOCCANTE | 2 | 0 | niente |
| 5 | Bozza falsa dell'informativa sostituita | BLOCCANTE | 1,5 | 0 | LEG (testo) |
| 6 | Link a privacy, cookie e condizioni | BLOCCANTE | 2 | 0 | LEG, Iubenda, titolare scelto da Sergio |
| 7 | Anteprima dei link e dati per i motori di ricerca | BLOCCANTE (senza immagine si lancia lo stesso) | 2 | 0 | voce 1, VIS (immagine) |
| 8 | Monitoraggio e procedura per il giorno del lancio | BLOCCANTE | 2 | 0,5 | voce 1, SOC |
| 9 | Controlli nel pannello di Cloudflare | BLOCCANTE | 0 | 0,5 | Sergio, LEG |
| 10 | Prova su telefoni e TV veri con il dominio nuovo | BLOCCANTE | 0,5 | 1 | voci 1 e 3, Sergio |
| 11 | Prova su iPhone | BLOCCANTE per poterlo promettere | 0 | 0,5 di chi ha un iPhone | una persona con un iPhone |
| 12 | Ramo di produzione fermo e controllo dopo ogni pubblicazione | BLOCCANTE | 0,5 | 0 | coordinatore |
| 13 | Contro il computer senza server quando il server non apre il tavolo | SUBITO DOPO (BLOCCANTE se si resta sul piano gratuito) | 2 | 0 | voce 2 |
| 14 | Limite di frequenza sull'apertura dei tavoli | SUBITO DOPO | 2 | 0,25 | voce 1 |
| 15 | Reindirizzamento dal vecchio indirizzo | SUBITO DOPO | 2 | 0 | voce 1, voce 3, LEG |
| 16 | Numeri senza tracciare le persone | SUBITO DOPO (oggi solo lettura del pannello) | 3 | 0 | LEG |
| 17 | Canale delle segnalazioni | SUBITO DOPO | 1,5 | 0,25 | voce 1, SOC |
| 18 | Peso della pagina, pagine per i motori, CSP applicata, giurisdizione UE | FUTURO | da stimare | 0 | vedi sotto |

Somma dei lavori bloccanti: circa 11 ore di un agente e circa 4 ore di Sergio, più il tempo che Google impiega per
pubblicare il ricevitore, che non è noto.

## 1. Dominio nuovo e reindirizzamento

- **Che cosa**: Sergio compra il dominio (proposta del piano di lancio: `desco.games`) e lo collega al Worker
  `simulatorhub` come dominio personalizzato. Il vecchio indirizzo resta acceso.
- **File**: nessuno per far funzionare il sito. Verificato nel codice: l'app usa sempre l'indirizzo da cui è aperta
  (`apps/hub/src/cast.js`, `tvUrl` e `joinUrl` con `location.origin`; `apps/hub/src/net.js`, WebSocket su
  `location.origin`) e il server accetta i collegamenti che arrivano dalla sua stessa origine
  (`services/signal/src/worker.js`, `originAllowed`). L'indirizzo provvisorio compare solo in
  `tools/campagna/schermate.mjs` (valore predefinito di `SITO`), in `apps/android/app/build.gradle` (app ferma) e nei
  documenti (`docs/PUBBLICAZIONE.md`, `docs/qa/prova-su-telefoni-e-tv.md`, `docs/AGENT_HANDOFF.md`). Nessuna prova
  automatica lo contiene.
- **Ore**: 0,5 di Sergio; 0,5 dell'agente per controllare e aggiornare i documenti e il valore predefinito di `SITO`.
- **Dipende da**: scelta di Sergio.
- **Come si prova**: `https://<dominio>/health` risponde `ok`; dalla pagina si apre un tavolo, un secondo telefono entra
  dal QR e il QR mostra il dominio nuovo.
- **Reindirizzamento (voce 15, SUBITO DOPO)**: proposta di non reindirizzare il vecchio indirizzo il giorno del lancio.
  Motivi, verificati nel codice: nome, animale, cammino, chiave dell'ospite e leghe stanno nella memoria del browser,
  che è separata per ogni indirizzo, quindi chi ha già giocato sul vecchio indirizzo ripartirebbe da zero; il ricevitore
  Cast registrato punta ancora al vecchio indirizzo finché Google non pubblica quello nuovo. Dopo la pubblicazione del
  ricevitore si aggiunge in `services/signal/src/worker.js` un reindirizzamento 301 delle sole pagine (non di `/api/` né
  di `/sw.js`) dal vecchio al nuovo, con una prova in `test/signal/worker.test.mjs`. Il service worker non lo ostacola:
  per le pagine chiede prima la rete (`apps/hub/sw.modello.js`). Da decidere con LEG e con Sergio se prima va mostrato
  un avviso a chi ha una lega sul vecchio indirizzo. Fino ad allora i due indirizzi mostrano lo stesso sito: nella
  pagina va messo l'indirizzo canonico (voce 7).

## 2. Piano di Cloudflare: limiti e che cosa succede se si superano

- **Limiti del piano gratuito, verificati sulla fonte oggi**: 100.000 richieste al giorno al Worker per tutto l'account;
  per i Durable Object 100.000 richieste al giorno (i messaggi WebSocket in arrivo contano uno ogni venti), 100.000
  righe scritte al giorno, 5 milioni di righe lette, 13.000 GB-secondo di durata; ogni `setAlarm` conta come una riga
  scritta; i limiti ripartono alle 00:00 UTC, cioè all'una di notte in Italia. Sul piano gratuito il tempo di calcolo è
  10 ms per richiesta.
- **Che cosa succede oltre il limite, verificato sulla fonte**: le operazioni dei Durable Object «possono fallire con
  un errore»; oltre le richieste del Worker Cloudflare risponde con l'errore 1027. Verificato nel codice che cosa vede
  la persona: «Non riesco ad aprire il tavolo. Riprova tra poco.» (`apps/hub/src/net.js`, `createTableOnline`); le
  partite in corso si fermano perché il tavolo non riesce a scrivere (`services/table/src/durable.js`, `save`). Non ho
  provato l'errore vero su Cloudflare.
- **Quanto regge, stima**: verificato nel codice che ogni mossa scrive il tavolo una volta e quasi sempre sposta la
  sveglia, quindi fino a due righe per mossa. Con le medie delle partite simulate del 10/12
  (`docs/qa/partite-simulate.md`, che comprendono mosse di disturbo) una Briscola sono circa 110 mosse, cioè circa 220
  righe: il limite gratuito basta per circa 450 partite di Briscola al giorno. Una partita di Mercante in rete ha in
  media 2.900 mosse: ne bastano meno di venti per finire la giornata. È una stima, non una misura in produzione.
- **Due fatti che pesano, verificati nel codice e nei documenti**: anche chi gioca da solo contro il computer apre un
  tavolo sul server quando c'è la rete (`apps/hub/src/main.js`, `openTable`); il tavolo nel browser parte solo senza
  rete, non quando il server risponde con un errore. E l'account di Cloudflare è lo stesso del simulatore di tennis
  (`docs/PUBBLICAZIONE.md`), quindi le 100.000 richieste al giorno sono in comune.
- **Che cosa va fatto**: Sergio decide se passare a Workers Paid prima del primo post (proposta del piano di lancio,
  5 dollari al mese; le quantità comprese vanno lette sul listino al momento dell'acquisto, non le ho verificate oggi).
  Nessun file cambia.
- **Ore**: 0,25 di Sergio. **Dipende da**: scelta e spesa di Sergio.
- **Come si prova**: nel pannello di Cloudflare il piano risulta «Workers Paid»; nelle metriche dei Durable Object si
  leggono le righe scritte del giorno.
- **Classe**: BLOCCANTE come decisione. Se Sergio resta sul piano gratuito, la voce 13 diventa bloccante.

## 3. Ricevitore Cast da aggiornare e pubblicare

- **Che cosa**: nella Google Cast SDK Developer Console, nell'app «Desco» (`CAST_APP_ID` `6FCB88E9`), Sergio cambia
  l'indirizzo del ricevitore in `https://<dominio>/?ricevitore=cast`, completa la scheda e preme «Publish».
- **File**: nessuno. Verificato nel codice: l'identificativo resta lo stesso (`apps/hub/src/cast.js`), la pagina del
  ricevitore si riconosce dal parametro `ricevitore=cast` e non contiene l'indirizzo del sito.
- **Che cosa succede se non si fa**: oggi il ricevitore funziona solo sui dispositivi registrati come prova (piano di
  lancio §1). Anche dopo la pubblicazione, se l'indirizzo restasse quello vecchio, la TV aprirebbe il tavolo dal vecchio
  indirizzo e mostrerebbe il QR con l'indirizzo provvisorio (supposizione ragionata sul codice: `joinUrl` usa
  l'indirizzo della pagina aperta dalla TV).
- **Ore**: 0,5 di Sergio; 0,25 dell'agente per la prova. Il tempo di Google non è noto.
- **Dipende da**: voce 1, account Google di Sergio.
- **Come si prova**: un telefono Android che non è registrato come dispositivo di prova, Chrome, «Collega la TV», un
  Chromecast sulla stessa rete: la TV mostra il tavolo e il QR con il dominio nuovo.
- **Classe**: BLOCCANTE per ogni contenuto che mostra «Collega la TV» dal telefono. Ripiego già scritto nel piano di
  lancio: se il 19/12 non è pubblicato, i primi contenuti mostrano la TV con il browser o il computer.

## 4. Pagine vecchie da togliere dal build

- **Che cosa**: `/screen/` e `/controller/` del vecchio progetto sportivo sono ancora pubblicate. Verificato nel codice
  e nella cartella `dist/` di oggi: `vite.config.js` ha ancora gli ingressi `screen` e `controller`; nel sito finiscono
  anche `three.module` (583 KB), i giochi sportivi e il codice WebRTC con il server STUN di Cloudflare
  (`packages/net/src/rtc-link.js`), un servizio esterno che l'informativa non nomina.
- **File**: `vite.config.js` (tolti i due ingressi e il commento in testa), `test/hub/csp-pagine.test.mjs` (oggi
  controlla tre pagine), `tools/sicurezza/csp-prova.mjs`, `apps/hub/sw.modello.js` (commento), `package.json` (lo script
  `e2e` del vecchio controller), `README.md`. Nello stesso passo conviene chiudere la via `/ws/` delle vecchie stanze
  in `services/signal/src/worker.js` con una risposta 410 e la sua prova in `test/signal/worker.test.mjs`. Il codice in
  `apps/screen`, `apps/controller` e `packages/` resta nel repository come archivio, con le sue prove.
- **Ore**: 2. **Dipende da**: niente.
- **Come si prova**: dopo `npm run build` la cartella `dist/` non ha `screen` né `controller`, e cercando `stun` e
  `three` in `dist/assets` non si trova niente; `npm test` verde; sul sito `/screen/` risponde 404.
- **Classe**: BLOCCANTE (lo chiede il piano di lancio, B8).

## 5. Bozza falsa dell'informativa da sostituire

- **Che cosa**: verificato nel codice, `TESTI.privacy` in `apps/hub/src/conto.js` (aperta da «Come funziona», «Altro»,
  «Informativa sui dati») contiene tre frasi non vere oggi: «il nome e l'animale che scegli restano salvati solo sul tuo
  telefono» (vanno al tavolo e agli altri giocatori), «I dati stanno in Europa» (verificato: in produzione
  `wrangler.jsonc` non ha `TAVOLI_GIURISDIZIONE`), «conserviamo un codice anonimo... Dopo 12 mesi» (con gli account
  spenti il tavolo si cancella dopo 6 ore senza nessuno collegato, `TABLE_LIMITS.idleTtlMs`). Anche `TESTI.termini` parla
  di account e Descoin, che al lancio sono spenti.
- **File**: `apps/hub/src/conto.js`, i CSV di `testi/` con `npm run testi:estrai`, le prove che leggono quei testi.
  Il testo si scrive con la skill `scrittura-desco`.
- **Ore**: 1,5. **Dipende da**: LEG per il riassunto corretto (la base è l'inventario del piano di lancio, B3). Non
  serve aspettare Iubenda: il riassunto corretto può uscire prima dei link.
- **Come si prova**: una prova automatica controlla che le tre frasi non ci siano più; LEG rilegge la schermata.
- **Classe**: BLOCCANTE.
- **Da far leggere a LEG nello stesso giro**: la domanda «Si gioca con il denaro?» in `apps/hub/src/menu.js` risponde
  che i gettoni «non puoi comprarli né vincerli». Le regole di prodotto chiedono di non escludere acquisti futuri (G19).

## 6. Link a privacy, cookie e condizioni nell'app

- **Che cosa**: al posto delle due voci interne (`#/testi/privacy`, `#/testi/termini`) i link alle pagine di Iubenda, e
  gli stessi link in fondo all'Inizio. Nessuno script di Iubenda nel sito (G24). I link si aprono in una scheda nuova.
- **File**: `apps/hub/src/menu.js` (sezione «Altro» di «Come funziona»), il file dell'Inizio in `apps/hub/src/`, lo
  stile relativo, `testi/` con `npm run testi:estrai`, `docs/qa/prova-su-telefoni-e-tv.md` (la riga che cita le due
  voci). Da decidere con LEG se il riassunto in parole semplici (voce 5) resta nell'app accanto al link.
- **Ore**: 2. **Dipende da**: Sergio (chi è il titolare, piano di Iubenda), LEG (indirizzi delle pagine).
- **Come si prova**: prova automatica sui due indirizzi; nel browser a 360 px e sulla TV i link si vedono e si aprono;
  sulla TV col telecomando non ho verificato come si apre un link esterno.
- **Classe**: BLOCCANTE.

## 7. Anteprima dei link e dati per i motori di ricerca

- **Che cosa c'è, verificato nel codice**: `apps/hub/index.html` ha titolo «Desco», descrizione, `og:type`,
  `og:locale`, `og:title`, `og:description`. **Che cosa manca**: `og:image`, `og:url`, `twitter:card`, indirizzo
  canonico, `robots.txt`, `sitemap.xml`. Il titolo «Desco» da solo non dice che cosa è il sito.
- **File**: `apps/hub/index.html`, `apps/public/` (immagine `og.png` 1200 × 630, `robots.txt`, `sitemap.xml`),
  `apps/public/_headers` (oggi `Cross-Origin-Resource-Policy: same-origin` vale per tutto: per l'immagine
  dell'anteprima conviene `cross-origin`; che la regola di oggi blocchi qualche anteprima è una supposizione, da
  provare), una prova in `test/hub/`.
- **Ore**: 2. **Dipende da**: voce 1 (l'indirizzo dell'immagine deve essere completo), VIS (immagine), MKT (titolo e
  descrizione), LEG (frasi).
- **Come si prova**: il link incollato in WhatsApp, Telegram e in un post di prova mostra titolo, frase e immagine;
  `https://<dominio>/robots.txt` risponde.
- **Classe**: BLOCCANTE per il primo post, perché l'invito mandato come link è la strada principale per arrivare al
  sito. Se l'immagine non è pronta si lancia con titolo e frase.
- **Limite che resta (FUTURO)**: il sito è una pagina sola con le schermate dopo il `#`, quindi i motori di ricerca
  vedono una pagina. Le regole dei giochi non sono pagine che si trovano con una ricerca. Servirebbero pagine vere per
  gioco (`/giochi/briscola`): è un lavoro di alcuni giorni, da mettere in roadmap.

## 8. Monitoraggio e che cosa fare se il sito cade il giorno del lancio

- **Che cosa c'è, verificato nel codice**: `/health` risponde `ok` (`services/signal/src/worker.js`); i log di Workers
  sono accesi (`wrangler.jsonc`, `observability`); il tavolo e la lega scrivono un avviso nei log se la sveglia impazzisce
  (`services/table/src/durable.js`, `services/lega/src/durable.js`). **Che cosa manca**: un controllo esterno che avvisi
  se il sito non risponde, gli avvisi d'uso di Cloudflare, una procedura scritta. `/health` non tocca i Durable Object:
  dice che il Worker risponde, non che i tavoli si aprono.
- **Che cosa va fatto**:
  1. Sergio accende nel pannello di Cloudflare le notifiche disponibili per il suo piano (uso e errori) verso la sua
     casella. Quali notifiche offre il piano non l'ho verificato.
  2. Un controllo esterno ogni pochi minuti su `https://<dominio>/health` con un servizio scelto da Sergio (deve usare
     il suo account: l'agente non manda a nessun servizio il suo nome, la sua email o l'indirizzo del sito).
  3. Un comando di controllo a mano, `tools/qa/` nuovo: apre un tavolo, collega un telefono finto, legge lo stato,
     chiude. Si lancia prima di ogni post e ogni ora nel giorno del lancio. Ogni giro scrive poche righe.
  4. La procedura, in `docs/lancio/` (file nuovo, lo scrive PRD):
     - **Il sito non risponde ovunque**: guardare la pagina di stato di Cloudflare; se è un guasto loro, SOC pubblica
       la frase preparata e si aspetta.
     - **Il sito risponde ma i tavoli non si aprono**: guardare le metriche dei Durable Object. Se è il limite del piano
       gratuito, Sergio passa a Workers Paid dal pannello (decisione già presa prima, voce 2). Se è un errore del codice,
       si torna alla versione di prima.
     - **Tornare alla versione di prima**: dal pannello di Cloudflare, Worker `simulatorhub`, elenco delle versioni,
       ritorno alla versione precedente (un minuto, lo fa Sergio); oppure `git revert` del commit, prove verdi, push sul
       ramo di produzione e poi su `main`. Mai `--force`.
     - **Chi guarda**: nel giorno del lancio un agente PRD con il comando di controllo e Sergio con il pannello.
- **Ore**: 2 dell'agente (comando e procedura), 0,5 di Sergio. **Dipende da**: voce 1, SOC per la frase di guasto.
- **Come si prova**: il comando gira contro il sito e finisce verde; il controllo esterno manda un avviso di prova;
  il ritorno alla versione di prima si prova una volta su un'anteprima o sull'ambiente `staging`, non in produzione.
- **Classe**: BLOCCANTE.

## 9. Controlli nel pannello di Cloudflare (Sergio)

- **Che cosa**: controllare che Web Analytics e Zaraz siano spenti sul dominio; guardare che cosa scrive Workers Logs
  a ogni richiesta e se c'è l'indirizzo IP; accettare il DPA; accendere Email Routing per l'indirizzo di contatto.
  Sono i punti B3, B4, B7 e A5 del piano di lancio, e io non li posso verificare da qui.
- **Ore**: 0,5 di Sergio. **Dipende da**: voce 1, LEG (che cosa va scritto nell'informativa in base a ciò che si trova).
- **Come si prova**: Sergio manda a LEG e a PRD ciò che vede; PRD lo scrive in `docs/lancio/piano-di-lancio.md` §5.
- **Classe**: BLOCCANTE (l'informativa dice «nessuna statistica» e «niente IP»: deve essere vero).

## 10. Prova su telefoni e TV veri

- **Stato vero**: provato da Sergio solo il suo telefono Android e una TV con il browser il 14/12 (piano di lancio §1).
  Chromecast vero, reti diverse, una serata con altre persone: mai provati.
- **Che cosa**: il giro minimo del piano di lancio (C1-C5) sul dominio nuovo, con la lista di
  `docs/qa/prova-su-telefoni-e-tv.md`. L'agente prima aggiorna in quella lista l'indirizzo e i nomi delle voci
  («Collega la TV»).
- **Ore**: 1 di Sergio, 0,5 dell'agente per aggiornare la lista e scrivere gli esiti in `docs/VALIDAZIONE.md`.
- **Dipende da**: voci 1 e 3.
- **Come si prova**: ogni riga della lista ha «va» o la descrizione di che cosa succede, con una schermata.
- **Classe**: BLOCCANTE.

## 11. iPhone (mai verificato)

- **Stato vero**: DA VERIFICARE SU IPHONE. Non c'è un iPhone a disposizione. Le prove nel browser possono mettere i
  telefoni in WebKit (`docs/qa/prova-su-telefoni-e-tv.md`, «Simulare iPhone e TV»): è una simulazione, non Safari su un
  iPhone vero. Verificato nel codice: da iPhone «Collega la TV» con Chromecast non esiste (`apps/hub/src/cast.js`), c'è
  solo lo schermo duplicato con AirPlay.
- **Che cosa**: una persona con un iPhone entra a un tavolo dal QR e gioca una mano di Briscola e una di Scala 40;
  guarda che la barra di Safari non copra i tasti e che il telefono non si spenga.
- **Ore**: 0,5 di chi ha l'iPhone. **Dipende da**: trovare quella persona (Sergio).
- **Classe**: BLOCCANTE per poter dire in un post che Desco funziona su iPhone. Se la prova non si fa entro il 19/12 si
  lancia lo stesso, e MKT e SOC non nominano l'iPhone finché la prova non c'è.

## 12. Ramo di produzione fermo e controllo dopo ogni pubblicazione

- **Che cosa**: il ramo `claude/vibrant-cerf-nvguw5` pubblica da solo a ogni push. Dalla sera del 19/12 al 22/12 ci
  entrano solo correzioni, una alla volta, con `npm test` verde, e dopo ogni push si controlla che il sito abbia preso
  la versione nuova (in bacheca c'è già stato il problema «Il sito non si aggiorna»). Oggi non c'è un modo semplice per
  leggere dal sito quale commit è pubblicato: proposta di aggiungerlo a `/health` (0,5 ore, dentro questa voce).
- **File**: `services/signal/src/worker.js`, `vite.config.js` o `wrangler.jsonc` per passare il commit, una prova.
- **Ore**: 0,5. **Dipende da**: il coordinatore, che lo comunica agli altri agenti.
- **Come si prova**: `https://<dominio>/health` mostra il commit del ramo di produzione.
- **Classe**: BLOCCANTE come regola; la riga in `/health` può arrivare subito dopo.

## 13. Contro il computer senza server quando il server non apre il tavolo

- **Che cosa**: oggi chi gioca da solo passa dal server se c'è la rete (voce 2). Proposta: se il server non apre il
  tavolo per un errore suo, la partita contro il computer parte nel browser, come già succede senza rete. In un secondo
  momento si può decidere, con Sergio, di giocare sempre nel browser quando si è da soli, che toglie dal server gran
  parte delle scritture.
- **File**: `apps/hub/src/main.js` (`openTable`), `apps/hub/src/net.js` (`createTableOnline`, `senzaRete`), prove in
  `test/hub/`.
- **Ore**: 2. **Dipende da**: voce 2.
- **Come si prova**: prova automatica con il server che risponde 500 e 503; nel browser, con `/api/tavoli` bloccato.
- **Classe**: SUBITO DOPO con Workers Paid; BLOCCANTE se si resta sul piano gratuito.

## 14. Limite di frequenza sull'apertura dei tavoli

- **Che cosa**: verificato nel codice, in produzione `POST /api/tavoli` non ha un limite di frequenza (i binding
  `RL_API` e `RL_SENSIBILE` ci sono solo negli ambienti `staging` e `sviluppo` di `wrangler.jsonc`, e la via dei tavoli
  non li usa). Il controllo dell'origine ferma le altre pagine web, non un programma. Chi volesse potrebbe aprire
  tavoli a ripetizione e consumare le scritture del giorno.
- **File**: `wrangler.jsonc` (binding al livello principale), `services/signal/src/worker.js`,
  `test/api/ambienti.test.mjs`, `test/signal/worker.test.mjs`. In alternativa, o in più, una regola di limite di
  frequenza sul dominio dal pannello di Cloudflare (se il piano la comprende: non verificato).
- **Ore**: 2 dell'agente, 0,25 di Sergio. **Dipende da**: voce 1.
- **Come si prova**: prova automatica; dal sito, la trentesima apertura in un minuto dallo stesso indirizzo è rifiutata
  con un messaggio chiaro.
- **Classe**: SUBITO DOPO.

## 16. Numeri che si possono leggere senza tracciare le persone

- **Oggi, senza cambiare niente** (da leggere nel pannello di Cloudflare; non verificato da qui quali grafici offre il
  piano): richieste al Worker al giorno e all'ora, errori, tempo di calcolo; per i Durable Object richieste, righe
  scritte e lette, durata; sul dominio, il traffico per paese e per ora contato dal server. Sono numeri di richieste,
  non di persone, e non servono cookie.
- **Che cosa non si può sapere oggi**: quante partite sono cominciate e finite, a quali giochi, in quanti al tavolo,
  con la TV o senza. Verificato nel codice: il tavolo non scrive nessuna riga di log per questi fatti.
- **Proposta (SUBITO DOPO, 3 ore, solo con il sì di LEG)**: contatori aggregati scritti dal tavolo a inizio e a fine
  partita: gioco, numero di posti, quanti computer, se c'è una TV, durata. Niente codice del tavolo, niente nomi, niente
  chiave del telefono, niente indirizzo IP. File: `services/table/src/durable.js`, una prova che cerca nomi e codici
  nella riga. Dove tenerli (righe di log o un servizio di Cloudflare per le metriche) si decide dopo aver letto limiti
  e costi, che non ho verificato.
- **Web Analytics di Cloudflare e simili**: restano spenti finché LEG non dice sì (tabella di `LEGGIMI.md`:
  tracciamento e statistiche passano da LEG prima di accendere qualsiasi cosa).

## 17. Canale delle segnalazioni

Vedi `priorita.md`, sezione «Segnalazioni». In breve: una casella sul dominio (Email Routing, voce 9) e una voce
«Scrivici» in «Come funziona» che apre la posta; i messaggi che arrivano dai social li raccoglie SOC. 1,5 ore.

## 18. FUTURO

- **Peso della pagina**: verificato in `dist/assets` di oggi, lo script dell'hub è un file solo da 1,19 MB e lo stile
  476 KB (prima della compressione). Su una TV vecchia o su una rete lenta il primo avvio può essere lungo: non
  misurato. Dividere il codice per gioco è un lavoro di uno o due giorni.
- **Pagine per i motori di ricerca**, una per gioco (voce 7).
- **Content-Security-Policy applicata**: oggi è in sola segnalazione (`apps/public/_headers`).
- **Giurisdizione UE dei tavoli** (`TAVOLI_GIURISDIZIONE`): prevista insieme agli account; accenderla chiude i tavoli
  aperti in quel momento (`wrangler.jsonc`, commento in testa). LEG scrive l'informativa sullo stato vero di oggi.
- **Codice del tavolo di 5 lettere**: si può indovinare (`docs/gaming-hub/06-architettura.md` §8).

## Esito di `npm test` oggi

Lanciato il 17/12/2026 sul commit `4e356a6`, che è lo stesso del ramo di produzione `claude/vibrant-cerf-nvguw5` e di
`main` (controllato con `git log`): **1.783 prove, 1.782 passate, 0 fallite, 1 segnata «da fare»** (i livelli del
computer nel Burraco, nota del diario C9), in 74 secondi. Dopo le prove `git status` non mostra file cambiati da me.

**Non lanciato**: `npm run e2e:hub`. Ricostruisce `dist/` e riscrive le schermate in `tools/e2e/out/`, che sono 130
file seguiti da Git, mentre altri processi lavorano nello stesso albero. Le prove nel browser di oggi restano quindi
non verificate da questo dipartimento: l'ultimo esito scritto è quello del diario di `docs/AGENT_HANDOFF.md`.
