# Passaggio di consegne · Tavolata (repository SimulatorHub)

File di ripresa per ogni agente. **Dal 03/12/2026 il progetto è un Gaming Hub di giochi di carte e da tavolo**
(richiesta dell'utente: «abbandonare il concept attuale e riposizionarlo completamente»). Le sezioni 1-9 qui sotto
descrivono il vecchio concept sportivo e restano come storia; lo stato vero è in questa sezione e nel diario.

## 0. Stato del Gaming Hub (aggiornare a ogni passo)

- **Pubblicato**: la pagina principale del sito è l'hub «Tavolata» (`apps/hub`). I giochi di movimento restano
  raggiungibili in `/screen/` come archivio. Sito: https://simulatorhub.s-porcelli.workers.dev
- **Si gioca** (11 giochi, 04/12): Giochi di Natale: Tombola, Sette e mezzo (posta fissa di 1 moneta virtuale), Cucù,
  Mercante in rete. Classici: Briscola, Scopa, Scopone, Tressette, Rubamazzo, Scala 40, Burraco. Tutti con il computer
  tranne Tombola e Mercante. Menu: «Inizia a giocare» → mondo → gioco → «Come giocate?».
- **Come**: un telefono (o tablet o computer) apre il tavolo e lo **trasmette sulla TV** (Chromecast con la
  Presentation API; altrimenti AirPlay / Duplica schermo, e allora quello schermo diventa il tavolo senza carte). Gli
  altri entrano con codice di 5 lettere o QR. Stato della partita sul server (Durable Object `Table`); viste private
  per telefono, TV senza mani. Decisione G6 in `docs/DECISIONI.md`.
- **Verificato**: L0 (`npm test`, 417 prove), L1 (`npm run e2e:hub`: briscola completa TV + 2 telefoni, tombola,
  computer, rientro, trasmissione con Presentation API finta; `npm run e2e:giochi`: tutti i giochi accesi dal menu
  alla partita con TV, telefoni e computer). Sul sito vero: briscola intera contro il computer nel browser (04/12).
  **Non verificato**: telefoni e TV veri, Chromecast vero, iPhone, più di due persone vere, rete di casa.
- **Documenti**: `docs/gaming-hub/` 01 audit · 02 catalogo · 03 strategia · 04 percorsi · 05 identità · 06 architettura
  · 07 roadmap · `ricerca/` (carte italiane, internazionali e tavolo, feste, proprietà intellettuale, fattibilità).
- **Decisioni che aspettano l'utente**: `docs/gaming-hub/03-strategia.md` §8 (nome, giochi con puntata, giochi
  d'autore, «senza Internet», destino dei giochi di movimento).
- **Prossimo passo**: prova in casa (L2) con Chromecast e telefoni veri, soprattutto mani lunghe (Burraco, Scala 40);
  illustrazioni delle 40 figure del Mercante in rete (ora emoji); computer più forti dove serve.
- **Archivio sportivo**: `apps/screen`, `apps/controller`, `packages/platform|net|protocol`, `archivio/sport-incompiuti`.
  Non si cancella senza conferma dell'utente; non si sviluppa.

## 1. Obiettivo

Piattaforma **web** multi-gioco, online, aperta a tutti, per uso **domestico**: il computer (anche collegato alla TV)
apre il sito, lo smartphone inquadra un QR e diventa il controller di movimento dal browser. Primi giochi: tennis tavolo,
pickleball, golf, bowling. Priorità: scalabilità, accesso da ovunque, prestazioni, compatibilità tra dispositivi,
semplicità d'accesso, affidabilità.

## 2. Origine e stato del repository

- Il progetto è nato il 29/11/2026 come studio «multisport» dentro il simulatore di tennis NATPF
  (`sporcellifitp/fitp-simulator`, branch `claude/vibrant-cerf-nvguw5` di quel repository, commit da `f378272d` a
  `8aca56fb`: solo file nuovi, mai uniti). Lo stesso giorno l'utente ha chiesto un **repository dedicato e separato**
  (decisione D1): il lavoro è stato ricopiato qui, reso indipendente e riallineato alla visione web domestica. Il branch
  nel repository del tennis **non si tocca più**; si può cancellare solo se l'utente lo chiede.
- Repository: `sporcellifitp/simulatorhub`, vuoto alla creazione. Branch di lavoro: `claude/vibrant-cerf-nvguw5` (primo
  branch, quindi predefinito su GitHub finché non si crea `main`, MS-D-01).
- Contenuto (sera del 29/11): `packages/platform/src/` (7 moduli puri, compresa la rilevazione degli assi),
  `packages/protocol/`, `packages/net/`, `services/signal/` (abbinamento: logica comune, server Node, Worker e Durable
  Object), `apps/controller/` e `apps/screen/` (le due pagine del traguardo M1), `tools/e2e/` (prova nel browser),
  `test/` (99 prove), `wrangler.jsonc` (Cloudflare), `docs/`. Dipendenze: `qrcode-generator` (pagina dello schermo);
  sviluppo: `vite`, `ws`.

## 3. File

| Percorso | Che cosa | Origine |
|---|---|---|
| `packages/platform/src/motion-frames.js` | riferimenti, assi, mano, quaternioni, filtro d'orientamento, `scoreGyroOrder` | ricopiato dallo studio, provenienza annotata |
| `packages/platform/src/motion-contracts.js` | contratti v1; tolti gli adattatori dai campioni del tennis (`frameFromTennisSample`, `frameFromSensorPacket`); resta `frameFromRawMotion` | idem |
| `packages/platform/src/motion-primitives.js` | picco, pausa, inversione | idem |
| `packages/platform/src/controller-session.js`, `tuning.js`, `replay.js` | sessione, parametri a strati, replay | idem |
| `test/platform/*.test.mjs`, `test/helpers/sim.mjs` | prove, telefono simulato | idem, senza import dal tennis |
| `test/fixtures/campioni-reali-2026-10-28.mjs` | campioni veri Android (Chrome) e **riferimento congelato** del rilevatore del tennis (6 colpi, istanti e picchi) | dati del tennis con provenienza |
| `docs/*.md` | progetto riallineato | riscritti il 29/11 |
| `docs/riferimenti/audit-simulatore-tennis/A1…A6` | rapporti dell'audit (percorsi = repository del tennis) | copiati in sola lettura |
| `packages/platform/src/axis-detect.js` | ordine degli assi (rotazione lenta) e segno (posa, con controllo da beta) dai dati | nuovo, MS-A-01 |
| `packages/protocol/src/{signal,peer,frame}.js` | messaggi con il servizio, messaggi sul collegamento diretto, frame binario da 52 byte | nuovo |
| `packages/net/src/{signal-client,rtc-link,clock,health}.js` | WebSocket con riconnessione, WebRTC a due canali, orologio, salute | nuovo |
| `services/signal/src/{rooms,dev-server,worker}.js` | stanze (pure), server locale, Worker + Durable Object | nuovo |
| `apps/controller/`, `apps/screen/`, `apps/shared/` | pagina del telefono, pagina dello schermo, stile e classe del dispositivo | nuovo |
| `tools/e2e/m1-controller.mjs` | prova L1: schermo e due telefoni simulati in Chromium | nuovo |
| `wrangler.jsonc`, `.node-version`, `apps/public/_headers`, `docs/PUBBLICAZIONE.md` | pubblicazione su Cloudflare | nuovo |

## 4. Interfacce e prove

API pubbliche (dettaglio nei commenti dei moduli e in `MULTISPORT_ARCHITECTURE.md` §8): `MOTION_CONTRACT_VERSION`,
`QUALITY`, `FULL_SCALE`, `PRIMITIVES`, `SPORTS`, `makeSensorFrame`, `frameFromRawMotion`, `makeGestureCandidate`,
`makeSportAction`, `makeControllerFeedback`, `makeCalibrationProfile`, `withSportCalibration`, `sanitizeTelemetry`;
`gyroToDevice`, `accelToDevice`, `playerBasis`, `toPlayer`, `forHand`, `createOrientationFilter`, `scoreGyroOrder`;
`createAngularPeakDetector`, `createStillDetector`, `createReversalDetector`, `runDetector`, `runPrimitives`; `createControllerSession`; `resolveTuning`,
`diffTuning`; `rowsToFrames`, `matchEvents`, `compareConfigs`.

Inoltre: `createAxisDetector` (platform); `parseClientMessage`, `S`, `ERR`, `randomToken` (protocol/signal);
`parsePeerMessage`, `checkCaps`, `negotiate`, `createDedupe` (protocol/peer); `encodeFrame`, `decodeFrame`;
`createSignalClient`, `signalUrl`, `createRtcLink`, `createClock`, `createLinkHealth` (net); `handleMessage`,
`handleClose`, `deliver`, `liveOf` (signal/rooms); `startDevServer`.

Prove: `npm test` → **109/109**; `npm run e2e` → OK (29/11/2026, Node 22, Chromium 158). Livelli in `docs/VALIDAZIONE.md`:
L0 per la logica, L1 per le pagine con telefono simulato; nulla ancora a L2.

## 5. Decisioni

Registro completo in `docs/DECISIONI.md`: D1 progetto separato; D2 web online domestico; D3 laccio raccomandato, mai
bloccante; D4 iPhone da specifiche, verifica L4 in attesa; D5 niente app nativa salvo porta di decisione; D6
validazione progressiva insieme; D7 niente funzioni di fiera; D8 italiano; D9 hosting su Cloudflare (opzione A).
Decisioni tecniche ereditate E1–E6; E7 da confermare.

Scelte di questo riallineamento (dell'agente, motivate nei documenti):
- segnalazione propria con stanze (raccomandata l'opzione Cloudflare Workers + Durable Objects, protocollo indipendente
  dal fornitore) e WebRTC diretto in casa, TURN e ripiego WebSocket (`MULTISPORT_ARCHITECTURE.md` §5);
- monorepo `packages/` + `apps/screen` + `apps/controller` + `services/signal` (§4);
- ID del backlog mantenuti dove il task continua, perché i GDD li citano.

## 6. Domande aperte per l'utente (bloccanti)

1. **Cloudflare** (D9, scelta fatta): l'utente crea l'account e collega il repository (`docs/PUBBLICAZIONE.md` §1),
   poi comunica l'indirizzo del sito. Costi e limiti del piano gratuito: da controllare nel pannello.
2. **TURN**: servizio gestito o server proprio; limiti e costi.
3. **Branch `main`**: crearlo come branch d'integrazione (lo può fare l'agente su richiesta).
4. **Prese con lo schermo verso il palmo** (tennis tavolo, pickleball): serve una prova di 10 minuti sul telefono
   dell'utente prima di foto e animazioni (buchi da tocco).
5. **Privacy**: chi rivede informativa, consenso e regola per i minori prima dell'apertura pubblica (MS-S-01).
6. **Prove oltre l'utente**: quale altro Android (L3), quando un iPhone (L4), quali persone (L5).
7. **Preferenze ereditate dal tennis** (E7 di `docs/DECISIONI.md`, non bloccante fino ai giochi): voce in inglese e
   niente clip video generate per i gesti valgono anche qui?

Domande che si chiudono con i dati (nessuna risposta dell'utente): precisione della faccia nel golf, convenzione del
tempo nel bowling, indizio primario del lato nel tennis tavolo, ripetibilità dello swing a 60 Hz.

Limitazioni conosciute: nessuna prova su telefono vero in SimulatorHub (pagine provate solo con un telefono simulato,
L1); sito non ancora pubblicato; codice breve da digitare non ancora fatto; TURN e ripiego WebSocket non ancora fatti;
le primitive `orientation-hold`,
`wrist-roll`, `pendulum`, `swing-sequence`, `release`, lineari sono solo specificate; i quattro GDD sono progetti.

## 7. Prossimo passo consigliato

1. Sito pubblicato e verificato con telefoni simulati: `https://simulatorhub.s-porcelli.workers.dev` (29/11).
2. Prima prova insieme a casa con il telefono dell'utente (MS-V-01, scaletta in `docs/PUBBLICAZIONE.md` §2); esiti in
   `docs/VALIDAZIONE.md`.
3. M3: il laboratorio delle registrazioni è pronto (`docs/PUBBLICAZIONE.md` §3); l'utente registra quando ha tempo e
   manda i file; l'agente li analizza con `tools/lab/analizza.mjs` e propone il primo gioco (MS-P3-13).
4. Intanto, senza l'utente: primitive `pendulum`, `release`, `orientation-hold`, `swing-sequence` (MS-P2-03…07) per
   analizzare anche golf e bowling; poi TURN e ripiego (MS-N-04, MS-N-05, servono una chiave TURN dell'utente), codice
   breve da digitare, CI (MS-I-04).

## 8. Aree di scrittura

`MULTISPORT_ARCHITECTURE.md` §12.1 (orchestratore, A controller e strumenti, N rete, B–E giochi). Al più due agenti di
sviluppo insieme.

## 9. Richieste di contratto (per gli agenti dei giochi)

Formato: data, agente, contratto, cambiamento chiesto, motivo, prova che lo dimostra. L'orchestratore risponde qui e alza
la versione se accetta.

| Data | Da | Richiesta | Risposta dell'orchestratore |
|---|---|---|---|
| 29/11 | B (tennis tavolo), C (pickleball, R-PB-1) | orientamento al picco nei dati di `angular-peak` (alto del dispositivo al picco e all'inizio, normale dello schermo) | **accettata** come task MS-P2-10 (campi facoltativi in `data`: nessun cambio di versione) |
| 29/11 | C (pickleball, R-PB-2) | primitiva `orientation-hold` | già prevista: MS-P2-03 |
| 29/11 | D (golf) | il candidato `swing-sequence` dell'impatto porta in `data` le grandezze calcolate sul telefono (angolo del backswing, ritmo, velocità angolare, rotazione sul manico, saturazione) | **accettata** dentro MS-P2-06 |

## 10. Diario

| Data | Passo | Commit | Prove |
|---|---|---|---|
| 29/11/2026 | Studio multisport nel repository del tennis (audit, base comune, documenti, due revisioni indipendenti) | `f378272d`…`8aca56fb` su `fitp-simulator` (branch `claude/vibrant-cerf-nvguw5`, non unito) | 56 prove della base comune |
| 29/11/2026 | Nascita di SimulatorHub: base comune ricopiata e resa indipendente (niente import dal tennis, riferimento congelato nei dati), documenti riallineati alla piattaforma web domestica (decisioni D1–D8, validazione L0–L5, architettura con segnalazione e WebRTC, backlog per milestone, rischi domestici, prove a casa), quattro GDD riallineati | `1bde0c4` | `npm test` 55/55 |
| 29/11/2026 | M1 «il controller parla»: protocollo, abbinamento (locale e Cloudflare), rete WebRTC, rilevazione degli assi, pagina del telefono, pagina dello schermo, prova nel browser, configurazione di Cloudflare (decisione D9) | `cc1b1cd`, `0d6aa0e` e seguenti | `npm test` 99/99 · `npm run e2e` OK (L1) |
| 29/11/2026 | Revisione indipendente di M1: 11 rilievi corretti con prove (tra cui collegamento diretto che non si riapriva, posti mai liberati, XSS sullo schermo, origine non controllata); battito del WebSocket; identificativo del collegamento nei messaggi di segnalazione | vedi `git log` | `npm test` 109/109 · `npm run e2e` OK (L1) |
| 29/11/2026 | Pubblicazione su Cloudflare (stesso account del tennis, Worker separato `simulatorhub`, Workers Builds da GitHub); primo deploy fallito per `dist` mancante, corretto con `prepare`; `ws` aggiornato (avviso di sicurezza); prova nel browser contro il sito pubblicato | vedi `git log` | `npm test` 109/109 · `BASE=… npm run e2e` OK |
| 29/11/2026 | **Prima prova L2** con il telefono dell'utente: funziona (assi x,y,z/+, 60 Hz, rete locale 27 ms, gesti); dopo lo stacco della Wi-Fi campioni in ritardo di 7–8 s e 0 Hz: coda del canale veloce ridotta a 2 KB, collegamento muto rifatto dallo schermo, prova nuova nel browser | vedi `git log` | `npm test` 109/109 · `npm run e2e` OK |
| 29/11/2026 | Seconda prova L2: ripresa dopo lo stacco della Wi-Fi verificata (62,7 Hz, p50 13 ms, p90 63 ms); avanzamento della calibrazione mostrato sullo schermo | vedi `git log` | `npm test` 109/109 · `npm run e2e` OK |
| 29/11/2026 | Laboratorio delle registrazioni (M3): formato JSON Lines con consenso, 5 piani, segnale «ORA!» su schermo e telefono, riepilogo e file da scaricare; analisi da riga di comando; scelta del telefono con un clic | vedi `git log` | `npm test` 112/112 · `npm run e2e` OK |
| 29/11/2026 | Concept di design (artifact con 4 tavole) e applicazione al sito: `docs/DESIGN.md`, caratteri ospitati, hub con il pavimento dei campi, registro dei giochi (MS-P2-09), scelta inclinando il telefono e «Gioca» con un colpo, campo scelto mostrato sul telefono (`ph.game`), pannello «Strumenti di prova» con dettagli e laboratorio | vedi `git log` | `npm test` 115/115 · `npm run e2e` OK |
| 29/11/2026 | Nucleo dei giochi (MS-P3-01: ciclo a passo fisso, numeri casuali con seme, punteggio a punti) e CI su GitHub (MS-I-04, primo giro verde) | vedi `git log` | `npm test` 120/120 |
| 03/12/2026 | Brief «hub videoludico + giochi autonomi»: `docs/PRODOTTO.md`, framework dei giochi (`apps/screen/src/framework/`), hub 3D (`hub/hub3d.js`, `shell.js`), bowling (`sports/bowling/`), gioco di prova (`?gioco=prova`). Decisioni dell'utente: bowling per primo, hub 3D, casa ora e locali dopo, grafica in codice. Prossimo: prova L2 del bowling, secondo gioco, audio | vedi `git log` | `npm test` 149/149 · partita intera nel browser (L1) |
| 03/12/2026 | Prova L2 del bowling (calibrazione guidata in tre passi, effetto letto anche dopo il picco, suoni sintetizzati) e secondo gioco: tennis tavolo (`sports/table-tennis/`) collegato all'hub in stage `beta`. Prossimo: riprova L2 del bowling (gradi del polso e verso della curva), prima prova L2 del tennis tavolo (finestra del tempo, latenza), poi pickleball o golf | vedi `git log` | `npm test` 187/187 · cambio di gioco hub ↔ tennis tavolo ↔ bowling nel browser (L1) |
| 03/12/2026 | Dopo la seconda prova L2: calibrazione guidata dal movimento (`packages/platform/src/cal-guide.js`); tennis tavolo rifatto nella scena (`scene.js`, `ui.js`, css: «Piazza delle Lanterne») e nei colpi (`input/swing.js`, `sim/rally.js`: regole riprese dalle lezioni di fiera del simulatore di tennis, riscritte qui; costanti in testa a `input/swing.js`). Prossimo: prova L2 di calibrazione, bowling (effetto) e tennis tavolo (lato dritto/rovescio, tempi) | vedi `git log` | `npm test` 214/214 · `npm run e2e` OK · cambio di gioco nel browser (L1) |

- **03/12/2026 · riposizionamento a Gaming Hub.** Richiesta dell'utente: da piattaforma sportiva a hub di giochi di
  carte e da tavolo (telefono = mano, TV = tavolo). Fatto: golf e pickleball incompiuti in `archivio/`; audit e quattro
  ricerche con fonti (`docs/gaming-hub/`); motore (`packages/engine`), tavolo autorevole (`services/table`, Durable
  Object `Table`, migrazione v2), Briscola e Tombola con prove, app `apps/hub` con identità «la tovaglia e il panno»,
  prova nel browser `npm run e2e:hub`. La radice del sito ora serve l'hub. Prove: 246 verdi. Deploy riuscito e
  provato con una partita vera contro il computer. Non provato su dispositivi reali.
- **03/12/2026 · Scopa e Sette e mezzo.** Scritti da due agenti sul contratto del motore, regole rilette su pagat e
  Wikipedia (differenze annotate in testa ai `rules.js`). Scopa accesa nel catalogo e provata nel browser fino a fine
  partita (2 telefoni + TV). Sette e mezzo provato nel browser (3 telefoni + 2 computer) ma lasciato spento. Il tavolo
  ora fa muovere il computer anche nelle fasi senza turno. Non provato su dispositivi veri; forza dei computer non
  misurata contro persone.

### 03/12/2026 · MVP da provare: mazzi a scelta, Sette e mezzo senza puntate, Mercante in rete

Richiesta dell'utente: un MVP per provare a giocare; carte in stile napoletano senza plagio oppure più mazzi a scelta;
Sette e mezzo senza gioco d'azzardo (niente puntate per ora, solo monete virtuali); stesso criterio per il mercante,
con nome diverso («Mercante in rete»).

- **Mazzi** (`apps/hub/src/cards.js`, `hub.css`): Napoletano (predefinito, disegno nostro: semi ripetuti, fante,
  cavallo, re; numero piccolo negli angoli per leggere da lontano), Moderno, Francese. Scelta per dispositivo
  (`localStorage` `tavolata.mazzo`), dalla home e dal salotto.
- **Sette e mezzo**: posta fissa di 1 moneta a mano, nessuna fase di puntata; la posta libera resta nel motore come
  parametro interno non esposto. Acceso nel catalogo.
- **Mercante in rete** (`games/mercante-in-rete/`): 40 figure nostre (emoji provvisorie: illustrazioni da fare), asta
  con offerte contemporanee chiusa dal mercante, estrazione, vendita semplice tra giocatori, premi. Fonti, punti in cui
  le fonti tacciono e adattamenti sono in testa a `rules.js`. Da 3 a 20 giocatori, senza computer.
- Prove: `npm test` 310 verdi; `npm run e2e:hub` superato; percorsi completi in Chromium simulato per Sette e mezzo
  (TV + 3 telefoni + 2 computer) e Mercante in rete (TV + 4 telefoni), schermate `tools/e2e/out/hub-sm-*`, `hub-mr-*`,
  `foglio-*`, `mazzi-*`.
- **Non verificato**: telefoni e TV veri, iPhone, 20 giocatori sulla TV, resa delle emoji sui televisori, il nome
  «Mercante in rete» come marchio, ripartizione dei premi (scelta nostra: le fonti non danno proporzioni).
- Prossimo passo: prova dell'utente con dispositivi veri (L2); poi illustrazioni delle 40 figure e Cucù.

### 04/12/2026 · Menu da videogioco, trasmissione sulla TV, mosse che scorrono

Richieste dell'utente: niente browser della TV né HDMI, Chromecast e AirPlay di base, app dedicata in futuro;
modalità «trasmissione» senza carte sullo schermo trasmesso; menu «Inizia a giocare → scelta del gioco» con i giochi di
Natale insieme e un contenitore «Classici»; mosse più fluide, grafica più grande e semplice; altri giochi in parallelo,
Burraco compreso.

- **Menu** (`apps/hub/src/main.js`, `hub.css`): rotte `#/`, `#/giochi[/natale|classici]`, `#/gioco/<id>`, `#/entra`,
  `#/mazzo`, `#/come`; scheda del gioco con tre modi (sulla TV, insieme sui telefoni, da soli). Frecce della tastiera.
- **Trasmissione**: `#/tv/CODE` è la pagina del tavolo; `PresentationRequest` la apre sul Chromecast e il telefono resta
  la mano (pulsante «Trasmetti sulla TV» nel salotto, icona TV durante la partita). Senza API la finestra «Trasmetti il
  tavolo sulla TV» spiega AirPlay / Duplica schermo e porta questo schermo al tavolo. La pagina trasmessa si riconosce
  (`navigator.presentation.receiver`) e nasconde i comandi.
- **Movimento** (`apps/hub/src/motion.js`): aggiornamento per differenze e scorrimento FLIP delle carte (mano → tavolo
  → prese), distribuzione a ondate; niente animazioni con `prefers-reduced-motion`.
- **Carte**: più grandi; francesi a 52 e jolly (`'H13#2'` per le carte doppie) per i giochi di ramino.
- Prove: `npm test` 310 verdi, `npm run e2e:hub` superato (nuovo percorso dal menu). Commit `04fc2b2`.
- **Non verificato**: Chromecast reale (la Presentation API verso un Chromecast va provata: DA VERIFICARE), AirPlay
  (DA VERIFICARE SU IPHONE), TV vere. Strada sicura per il futuro: ricevitore Google Cast registrato e app.
- **Stesso giorno, poco dopo**: Scopone, Rubamazzo e Tressette (scritti da agenti in parallelo, regole rilette su
  pagat e Wikipedia, differenze in testa ai `rules.js`) accesi nel catalogo, tutti nei Classici e tutti con il
  computer. Nuova prova `npm run e2e:giochi` (`tools/e2e/hub-giochi.mjs`): ogni gioco acceso, dal menu alla partita
  con TV, telefoni e computer, mosse a caso, nessun errore nella pagina (8 su 8). Carte più grandi in Scopa e Sette e
  mezzo; «Lasciala in tavola» non copre più la carta scelta. Prove: `npm test` 369 verdi (con le prove del Cucù, non
  ancora acceso). In arrivo: Burraco, Cucù, Scala 40.
- **Ancora il 04/12**: accesi anche **Cucù** (Natale), **Scala 40** e **Burraco** (Classici), sempre scritti da agenti
  in parallelo con le fonti in testa ai `rules.js` (Burraco: pagat, Wikipedia, codice FITAB 2017; Scala 40: regolamento
  FISCA, Wikipedia, pagat). `main.js`: `ui.keep(st, sel)` per i giochi che scelgono più carte; le varianti mostrano il
  nome (`options.<k>.names`). Mano del Burraco riorganizzata dopo la prova nel browser (gruppi interi, al massimo 8
  carte per riga) perché sul telefono il tavolo spariva. Nuova prova `tools/e2e/hub-trasmissione.mjs` (in `e2e:hub`):
  Presentation API finta, «In onda», pagina ricevente senza comandi, mano mai sulla TV, ripiego sulla duplicazione.
  Prove: `npm test` 417 verdi; `e2e:hub` e `e2e:giochi` superati. **Non verificato**: tutto ciò che è L2 e oltre.

### 04/12/2026 · redesign di Tavolata (in corso)

Richiesta dell'utente: benchmark dei 10 principali siti di giochi di carte con partite vere, regole e configurazioni
più diffuse, carte napoletane tradizionali (riferimento: il mazzo napoletano completo su Wikimedia, disegnato da zero
senza ricalchi), squadra di agenti (ricerca, UX della partita, architettura e onboarding, technical UI artist,
supervisore), Classici prima del Natale, identità visiva, schede dei giochi, configurazione guidata, onboarding, poi
implementazione e verifica. Documenti della squadra in `docs/gaming-hub/redesign/`; schermate dei siti altrui solo
fuori dal repository (il repository è pubblico).

- Passo 1 (`b55bb4a`): hub diviso in moduli per area (`menu.js`, `salotto.js`, `partita.js`, `tv.js`, `cast.js`,
  `icons.js`, `store.js`; `hub.css` → `base`, `cards`, `menu`, `salotto`, `partita`, `tv`, `trasmissione`), stesso
  comportamento. `npm test` verde, `e2e:hub` e `e2e:giochi` 11/11.
- Passo 2: `redesign/02-benchmark-regole.md` (regole e configurazioni degli 11 giochi contro piattaforme e fonti):
  nessun errore di regola; P0 = Burraco con il semipulito di base (codice FIBur 2019); P1 in elenco. Nessun codice
  cambiato.
- Passo 3: `redesign/04-architettura-navigazione.md` (agente 3): audit dei percorsi nel browser, nuova mappa (pagina
  d'inizio = catalogo con Classici prima di Natale, scheda completa, regole `#/gioco/<id>/regole`, salotto a passi,
  menu del tavolo «⋯»), onboarding non invasivo, testi pronti per gli 11 giochi. Difetti trovati: «Contro il
  computer» non parte per Scopone e Cucù (un solo computer aggiunto); la freccia del salotto non lascia davvero il
  tavolo; chi arriva a partita iniziata resta fuori anche alla partita dopo; in partita gli ospiti non hanno uscita.
- Passo 4: `redesign/05-design-system.md` (agente 4, parte A): inventario misurato (turno disegnato in 6 modi, indici
  delle carte di 4-6 px sul telefono, 122 testi sotto soglia di contrasto, 30 colori e 64 misure di testo scritti a
  mano, `#/entra` più larga dello schermo a 360 px), tre direzioni d'identità con raccomandata «Tavolata: carta, panno
  e vermiglio», token CSS e 20 componenti, piano di migrazione P0-P2. Nessun codice cambiato.
- Passo 5: `redesign/03-ux-partita.md` (agente 2): 19 partite giocate toccando l'interfaccia su 11 giochi, 574
  schermate (fuori dal repository). Bloccanti: fine partita non raggiungibile a 360×640 (la pagina non scorre),
  Burraco/Scala 40 con molte azioni spingono la mano fuori dallo schermo, «Contro il computer» per Scopone e Cucù.
  Modello proposto: guscio comune della partita (posti, ultima mossa, frase del turno, mano, barra delle azioni con al
  massimo 2 pulsanti e un elenco per le altre scelte, fine che scorre), carte non giocabili spente da `st.legal`.
- Passo 6: `redesign/01a-benchmark-italia.md` (agente 1, parte A): WhatWapp, Spaghetti Interactive «Più», Dal Negro
  (DigitalMoka), cardgames.io, Board Game Arena; 7 partite o pezzi di partita su 5 giochi (WhatWapp e Dal Negro solo
  app: [da fonte]). Convenzioni: contatori sempre visibili, mazzi regionali a scelta con le Napoletane in evidenza,
  carte italiane senza numeri negli angoli, regole a un tocco, fine con la tabella dei conti e un pulsante, 3 livelli
  del computer, configurazione in una schermata con i default già scelti.
- Passo 7: mazzo tradizionale (agente 4, parte B, ramo locale `lavoro/mazzo` unito): napoletane e francesi ridisegnate
  da zero in SVG (`carte-napoletane.js`, `carte-francesi.js`, `cards.css`), numero nell'angolo «dove serve», prova
  `test/hub/carte.test.mjs`, documento `redesign/06-mazzo-tradizionale.md`. 421 prove verdi, e2e 11/11.
- Passo 8: `redesign/01b-benchmark-mondo.md` (agente 1, parte B): cardgames.io, World of Card Games, CardzMania,
  Trickster, Solitaired (+ PlayingCards.io), riferimenti telefono + TV AirConsole e Jackbox; 9 prove su 6 giochi.
- Passo 9: `redesign/00-direzione-creativa.md` (agente 5, supervisore): matrice unica 10 piattaforme × 10 dimensioni,
  41 conflitti tra i rapporti risolti con la loro evidenza, identità «carta, panno e vermiglio» (Classici sempre prima,
  Natale solo decorazione), mappa e percorsi approvati, guscio della partita, default delle regole, tre pacchetti di
  lavoro paralleli (PL-A hub, PL-B partita, PL-C regole e tavolo) con contratti fissi, mappa dei file, criteri di
  accettazione e lista di controllo finale. Tre decisioni restano all'utente (§11.2). Nessun codice cambiato.
- Passo 10 (Fase 3, in corso): passo 0 sul ramo locale `redesign/base` (`965d553`, non pubblicato): `tokens.css`
  (blocchi 1-11 di 05 §4.2, importato per primo), `componenti.css` (classi non ancora usate, importato per ultimo),
  `tv-salotto.js` (TV in attesa fuori da `tv.js`), `ICON.altro` e `ICON.regole`, `html[data-schermo]`,
  `tools/e2e/lib/misure.mjs` (`pageAudit`, `problemi`). Nessun cambio visibile: stessi pixel su 8 pagine del menu e
  stessi stili calcolati su salotto, TV e partita; 421 prove, `e2e:hub` e `e2e:giochi` 11/11 verdi. Poi tre agenti in
  worktree separati (`redesign/pl-a` hub, `pl-b` partita, `pl-c` regole e tavolo), senza push fino all'unione
  (ordine C, A, B). Un riavvio del container li ha interrotti una volta: PL-C aveva già committato i P0 (Burraco
  semipulito, chi arriva tardi, testi delle opzioni, messaggi d'errore), PL-A e PL-B avevano lavoro su disco; ripresi.
  Pagina privata del benchmark con le schermate dei concorrenti (fuori dal repository): artifact «Benchmark di
  Tavolata».
- Decisioni dell'utente (G7 in `docs/DECISIONI.md`), mostrate in una pagina visiva con schermate vere: Scopone 10 a
  testa di base, Briscola al meglio di 3 di base (Fase 5, dopo l'unione), rami separati con pubblicazione all'unione.
  Nuova regola in `CLAUDE.md`: le decisioni dell'utente si mostrano sempre in forma visiva.

