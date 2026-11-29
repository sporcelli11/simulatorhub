# Specifica del motion controller (smartphone nel browser)

Data: 29/11/2026. Stato: specifica della piattaforma. Le parti marcate **FATTO** sono implementate e provate in
`packages/platform/src/` (livello L0, `docs/VALIDAZIONE.md`); le altre sono **PROPOSTA**. Etichette delle fonti: [U]
ufficiale (organismo, specifica, codice sorgente del browser), [S] secondaria, [P] pubblicazione, [M] misurato nel
simulatore di tennis (progetto separato), [F] fatto nel codice, [I] ipotesi, [DA MISURARE]. Fonti dettagliate:
`docs/riferimenti/audit-simulatore-tennis/A6_ricerca_regole_api.md`.

Il controller è **solo la pagina web** aperta nel browser del telefono (decisione D5): nessuna app.

## 1. Sensori e API del browser

| API | Cosa dà | Frequenza | Limiti | Uso |
|---|---|---|---|---|
| `devicemotion` (W3C DeviceOrientation, Editor's Draft 18/11/2026) | `acceleration`, `accelerationIncludingGravity` m/s², `rotationRate` °/s, `interval` ms | **60 Hz** in Chrome (`kDefaultPumpFrequencyHz = 60`), Safari (`kMotionUpdateInterval = 1/60`), Firefox 154 (sceso da ~200) [U] | solo HTTPS; su iOS permesso esplicito (§1.2); nessun evento a pagina nascosta o schermo bloccato; valori arrotondati a 0,1 [U] | **sorgente unica** |
| `deviceorientation` | angoli α β γ | 60 Hz | gli stessi nomi indicano altri assi rispetto a `rotationRate` [U]; deriva senza magnetometro | non usato |
| Generic Sensor API (`Gyroscope`, `RelativeOrientationSensor`…) | vettori e quaternioni | max 60 Hz [U] | solo Chromium; niente Safari né Firefox | non adottata: non dà più frequenza né iOS |
| Magnetometro | nord | — | disturbato in casa da metalli ed elettronica | escluso |
| Screen Wake Lock | schermo acceso | — | Chrome; Safari dalla 16.4, nelle web app sulla schermata Home dalla 18.4 [U] | ripreso a ogni ritorno visibile |
| Vibration API | impulsi | — | **assente in Safari iOS** [U] | mai unico segnale |

Correzione emersa dall'audit del tennis: la bozza attuale della specifica W3C definisce `rotationRate.alpha` come
velocità attorno all'asse **x** del dispositivo, `beta` attorno a y, `gamma` attorno a z [U]. È lo stesso ordine di Chrome
su Android, verificato sui campioni veri del 28/10 [M]. La specifica precedente (e il codice del tennis) usava α = z. Il
comportamento di **Safari non è mai stato verificato** con campioni grezzi: per questo l'ordine si rileva dai dati.

### 1.1 Requisiti

- R-SEN-1: ogni campione si porta nel riferimento canonico del dispositivo (§3) con `gyroToDevice(rot, order)` e
  `accelToDevice(acc, sign)` (FATTO). Ordine e segno **si rilevano dai dati** all'avvio: ordine con `scoreGyroOrder`
  (gravità prevista integrando il giroscopio contro gravità misurata, FATTO) appena c'è un po' di movimento; segno dalla
  gravità a telefono fermo (l'alto deve risultare positivo) (PROPOSTA). Finché non sono rilevati con confidenza, il
  controller lo dice e il gioco non parte con valori supposti.
- R-SEN-2: la frequenza reale si misura in sessione (`hz`, buchi, intervallo p95) e va nelle capacità (`hello.caps`) e
  nella telemetria tecnica (con consenso).
- R-SEN-3: saturazione segnata per campione (`QUALITY.SAT_GYRO`, `SAT_ACCEL`) con il fondo scala del dispositivo se
  noto; le decisioni critiche (istante, verso, forza) si basano sul giroscopio, l'accelerazione serve per la forma
  (lezione del tennis: accelerometro saturo nel 97% delle partite senza effetti misurabili su tipo e lato) [M].
- R-SEN-4: su iOS il permesso si chiede dentro il tocco su «Attiva i sensori», **prima di ogni `await`**.
- R-SEN-5: nessun dato dei sensori a pagina nascosta: la sessione va in pausa subito (§8).
- R-SEN-6: se il browser non dà `rotationRate` (giroscopio assente o negato), il controller lo dice chiaramente e indica
  quali giochi restano possibili (nessuno dei quattro attuali senza giroscopio) [I].

### 1.2 iPhone: progettato da specifiche, da verificare su dispositivo (L4)

Nessun iPhone è disponibile (decisione D4). Ogni punto qui sotto è progettato dalle fonti ed è **DA VERIFICARE SU IPHONE**;
lo stato è tenuto in `docs/VALIDAZIONE.md` (punti I1–I9).

| Punto | Fonte | Comportamento progettato | Verificabile senza iPhone? |
|---|---|---|---|
| Permesso `DeviceMotionEvent.requestPermission()` | Apple (da iOS 13) e dati di compatibilità (da 14.5) [U/S] | pulsante «Attiva i sensori»; esito `denied` → istruzioni per riattivare (impostazioni del sito in Safari) | solo la logica (con un finto `requestPermission` nelle prove) |
| Ordine degli assi di `rotationRate` | bozza W3C attuale (α = x) [U]; Safari non verificato | rilevazione automatica (R-SEN-1) | la rilevazione sì (prove con assi permutati); il risultato su Safari no |
| Segno dell'accelerazione | nel tennis un iPhone (29/10) dava il segno opposto ad Android [M, un solo episodio] | rilevazione dalla gravità | come sopra |
| Frequenza | 60 Hz nel codice di WebKit [U] | misura | no |
| Schermo acceso | Wake Lock da Safari 16.4 [U] | Wake Lock; se non c'è, avviso «tieni lo schermo acceso» | no |
| Vibrazione | assente [U] | suono e testo sempre | sì (il progetto non dipende dalla vibrazione) |
| Orientamento dello schermo | blocco non disponibile per le pagine su iPhone [U] | la pagina funziona in verticale e orizzontale; i sensori non dipendono dalla rotazione | in parte (emulazione nel browser) |
| Browser interni alle app (QR aperto da un'app) | i browser interni possono negare i sensori [I] | rilevamento e invito «Apri in Safari» | no |
| Risparmio energetico | possibile riduzione della frequenza [I, non documentato] | misura e avviso | no |

## 2. Contratti (riassunto)

Dettaglio in `MULTISPORT_ARCHITECTURE.md` §8 e nel codice `packages/platform/src/motion-contracts.js`. Catena:
`SensorFrame` → (riferimenti, orientamento) → primitive → `GestureCandidate` → adattatore del gioco → `SportAction`
→ gameplay → `ControllerFeedback` al telefono. Ogni oggetto ha la versione `v = 1`.

```mermaid
flowchart LR
  classDef fatto fill:#dde6f3,stroke:#3a5f95,color:#1a1a1a
  classDef proposta fill:#f6ead2,stroke:#a07a2a,color:#1a1a1a
  S0[Pagina controller<br/>devicemotion, permessi,<br/>misura frequenza]:::proposta --> A
  A[SensorFrame<br/>t, seq, gyro, accel, accelG,<br/>source, quality]:::fatto --> B[Riferimenti<br/>assi, segno, mano,<br/>base del giocatore]:::fatto
  B --> C[Orientamento<br/>filtro complementare]:::fatto
  B --> D1[Primitive fatte<br/>picco, pausa, inversione]:::fatto
  B --> D2[Primitive proposte<br/>pendolo, sequenza, rilascio,<br/>rotazione del polso, orientamento]:::proposta
  C --> D1
  C --> D2
  D1 --> E[GestureCandidate<br/>kind, phase, t,<br/>confidence, reasons, data]:::fatto
  D2 --> E
  E --> F[Adattatore del gioco<br/>regole del gesto]:::proposta
  F --> G[SportAction<br/>busta fatta, params del gioco]:::fatto
  G --> H[Gameplay<br/>fisica, regole, esito]:::proposta
  H --> I[ControllerFeedback<br/>status, error, hint, confirm]:::fatto
  I --> J[Telefono: testo, suono,<br/>vibrazione se c'è]:::proposta
  E -.-> K[(Telemetria e registrazione<br/>solo con consenso)]:::proposta
  G -.-> K
```

Legenda: blu **fatto** (`packages/platform/`, provato L0), ocra **proposta**.

## 3. Sistemi di coordinate

| Riferimento | Definizione | Dove |
|---|---|---|
| D · dispositivo | x verso la destra dello schermo, y verso la cima, z fuori dallo schermo. ω in °/s, positiva antioraria guardando dall'estremo positivo (regola della mano destra). Accelerazione col segno di Android: a riposo `accelG` punta in **alto** | `motion-frames.js` (FATTO) |
| H · mano/attrezzo | come si tiene il telefono nel gioco: asse lungo del telefono = manico (racchette, mazza), normale dello schermo = faccia | per gioco (GDD §2) |
| P · giocatore | x = destra di chi gioca, y = alto (opposto alla gravità), z = **indietro** (verso chi gioca; l'avanti, verso lo schermo, è −z). Terna destrorsa come D e come three.js: nella posa neutra con lo schermo verso chi gioca e la cima in alto P coincide con D | `playerBasis(gravità, avanti)` → `{ right, up, back, forward }` (FATTO) |
| W · mondo del gioco | metri, y in alto; **sempre destrorso** (x destra di chi gioca, y alto, z verso chi gioca: l'obiettivo è a −z) | per gioco |
| S · gioco | piano dello swing, linea di tiro, pista | per gioco |

Proprietà verificate dalle prove (`test/platform/frames.test.mjs`):

- la base del giocatore è ortonormale e destrorsa (`right × up = back`), con la gravità sull'asse y, e nella posa neutra
  la destra di chi gioca è +x del telefono; se «avanti» è quasi parallelo alla verticale (telefono steso) la base non
  esiste e si chiede un'altra posa. Nota: la terna «destra, alto, avanti» è sinistrorsa; una prima versione la imponeva
  destrorsa e rovesciava la destra: l'ha trovato una revisione indipendente ed è coperto da una prova;
- l'orientamento dello schermo non entra: `devicemotion` è sempre nel riferimento del dispositivo [U];
- **mano**: il mancino è una riflessione del piano sagittale (x → −x nel riferimento P). Vettori polari: `M·v`;
  velocità angolare (vettore assiale): `det(M)·M·ω = (ωx, −ωy, −ωz)`. Applicata due volte è l'identità; rispetta
  `M(ω × r) = (M_ass ω) × (M r)`. Il dritto del destrorso (+ωy) diventa −ωy per il mancino, il top spin (ωx) resta
  uguale. Una sola funzione (`forHand`), nessuna inversione sparsa (nel tennis ne esistevano 9);
- l'ordine degli assi giusto è quello con l'errore più basso tra gravità prevista e misurata: sui campioni veri del 28/10
  (`test/fixtures/campioni-reali-2026-10-28.mjs`) vince x,y,z su tutte e 5 le finestre.

Strumento di visualizzazione (PROPOSTA, motion debugger §9): assi del telefono, gravità, avanti, base del giocatore,
orientamento neutro e direzione interpretata, in tempo reale e nel replay.

## 4. Calibrazione

### 4.1 Comune (tutti i giochi, obiettivo ≤ 10 s compresa la lettura)

| Passo | Cosa si misura | Primitiva | Criterio | Durata |
|---|---|---|---|---|
| Dispositivo | piattaforma, browser, frequenza, segno dell'accelerazione, ordine degli assi | — (dai primi secondi di campioni) | ordine con `scoreGyroOrder` quando c'è movimento; segno dalla gravità a riposo | in sottofondo |
| Mano | destra o sinistra | tocco | — | 1 tocco (ricordata nel browser) |
| Posa neutra | gravità (unitaria), avanti, deriva, rumore p90 | `still` (FATTO): mediana ≤ 30 °/s, nessun campione > 90 °/s per 600 ms; deriva accettata solo ≤ 1,5 °/s | gravità con ‖g‖ entro 1,5 m/s² da 9,81 | ~1–2 s |
| Ampiezza naturale | 1–2 gesti di riferimento **del gioco** | quella del gioco | il profilo impara dai gesti veri durante il gioco | ≤ 6 s |

Regole dalla lezione del tennis: (1) nessuna schermata che blocca finché non si fa un gesto; (2) il gesto di calibrazione
**non rappresenta** il gioco (143 °/s contro 1.005 °/s, 23/10) [M]: i riferimenti si aggiornano con i gesti veri (mediane
mobili) con pavimenti assoluti; (3) un profilo per gioco (`CalibrationProfile.sports`), la calibrazione di uno non tocca
gli altri (provato); (4) ricalibrazione rapida in partita = solo la posa neutra (2 s), dal telefono, senza riavviare la
partita; (5) il profilo resta nel browser del telefono e si può cancellare («Dimentica le mie impostazioni»).

### 4.2 Configurabile da chi gioca

Mano; orientamento del telefono (dato dalla posa neutra); posizione iniziale (posa neutra); inclinazione neutra
(gravità); impugnatura (solo testo e figura: il riconoscimento non deve dipendere dalla presa insegnata); ampiezza del
movimento (`amplitude` 0,2–3, utile in stanze piccole); sensibilità (`sensitivity` 0,5–2); modalità semplificata per
principianti (soglie più larghe, aiuti di traiettoria, gesti ridotti). Valori risolti con `tuning.js`.

## 5. Filtri e qualità del segnale

| Filtro | Uso | Ritardo | Scelta |
|---|---|---|---|
| Media mobile esponenziale su ‖ω‖ (α 0,55) | decidere che il picco è passato | ~0,8 campioni (~13,6 ms a 60 Hz) [I] | si tiene; l'istante si prende dalla parabola sui campioni grezzi, quindi il ritardo non entra nell'istante [F] |
| Parabola sui 3 campioni attorno al massimo | istante sotto il campione | nessuno | si tiene (picco ±0,5 campioni, valore al vertice ≤ +15%) |
| Isteresi on/off (off = 0,6 × on) | inizio e fine del gesto | — | si tiene |
| Filtro complementare (Mahony, `kp` 2,2, correzione solo con ‖accG‖ ≈ g, ‖acc‖ < 1,5 m/s², ‖ω‖ < 120 °/s), integrazione col trapezio | orientamento | costante di tempo dell'inclinazione ~0,45 s, solo da fermi | FATTO (`createOrientationFilter`): con il trapezio l'errore durante un gesto a 700 °/s resta < 2° (con il solo campione nuovo era 11,7°: errore trovato e corretto nelle prove) |
| Kalman / Madgwick | orientamento | — | non adottati: errori simili al Mahony (1,56° Kalman, 1,66° Madgwick, 1,59° Mahony) e Kalman ~3,4 volte più lento [P] |
| Soglie adattive al profilo | soglie in proporzione al proprio gesto tipico con minimi assoluti | — | si tiene (lezione del tennis del 23/10) |

Requisito R-FIL-1: ogni filtro nuovo arriva con una misura del ritardo e con un replay che mostri il guadagno; niente
complessità matematica senza misura.

## 6. Primitive e riconoscimento con confidenza

### 6.1 Primitive (ingressi, non colpi)

| Primitiva | Stato | Definizione | Giochi |
|---|---|---|---|
| `still` | FATTO | pausa/posa neutra con deriva, rumore, gravità | tutti (address del golf, posizione del bowling) |
| `angular-peak` | FATTO | picco di ‖ω‖ con isteresi, ampiezza, durata, pausa contro i doppi picchi solo nello stesso verso, istante dalla parabola; rifiuti con motivo | tennis tavolo, pickleball, impatto del golf, rilascio del bowling |
| `reversal` | FATTO | inversione del verso di ω·asse dopo un mezzo giro minimo; istante allo zero interpolato | fine del backswing (golf), apice del pendolo (bowling) |
| `orientation-hold` | PROPOSTA | orientamento entro una tolleranza per un tempo | mira, profondità del pickleball, address |
| `wrist-roll` | PROPOSTA | rotazione attorno all'asse lungo del telefono (y del dispositivo) | faccia della mazza, hook, spin laterale |
| `pendulum` | PROPOSTA | oscillazione attorno all'asse destra-sinistra con apici e passaggio dal basso | bowling, servizio dal basso |
| `swing-sequence` | PROPOSTA | address → backswing → inversione → downswing → impatto (ritorno all'angolo dell'address) → finish | golf |
| `release` | PROPOSTA | evento di rilascio **virtuale** (il telefono resta in mano) | bowling |
| `short-linear`, `long-linear` | PROPOSTA | spostamento lineare breve/ampio dall'accelerazione lineare integrata a finestra | push, accompagnamento |

### 6.2 Regole contro i falsi positivi (comuni)

- Un'azione non nasce da una soglia superata una volta: servono picco **e** ampiezza **e** durata minima, isteresi per
  la fine, pausa contro i doppi picchi solo nello stesso verso (il gesto opposto subito dopo può essere il colpo vero
  dopo la preparazione: lezione ricorrente del tennis).
- Contesto del gioco (fase `ph`): fuori dalle fasi di gioco i candidati si registrano ma non diventano azioni.
- Buco nei campioni oltre 140 ms a metà gesto → `cancel` con motivo `gap`, mai un colpo inventato (provato).
- Ogni candidato ha `reasons` leggibili (es. `peak>=minPeak`, `angle<minAngle`, `gap`, `reversed`) e una `confidence`
  grezza che **va tarata su dati etichettati** prima di decidere con essa (nel tennis la confidenza saturava e non
  separava i colpi giusti).
- La telemetria registra accettati **e** rifiutati con il motivo: si deve poter spiegare perché un gesto è passato.

### 6.3 Caratterizzazione sui dati veri (FATTO, L0)

Sui campioni veri del 28/10 (`test/fixtures/campioni-reali-2026-10-28.mjs`, Android con Chrome, 5 finestre) il picco
generico con le soglie del profilo vero (on 180 °/s, picco minimo 283 °/s, ampiezza 38°) ritrova **tutti i 6 colpi** del
riferimento registrato dal rilevatore del tennis con **lo stesso istante** (scarto < 1 ms) e **lo stesso picco** (scarto
< 1%); non ritrova la preparazione da 258 °/s (sotto soglia), che nel tennis è una regola specifica. Il picco generico non
dipende dall'ordine degli assi né dalla mano (usa ‖ω‖). Il riferimento è congelato nel file dei dati (nessun codice del
tennis viene importato).

## 7. Latenza

### 7.1 Punti di misura (timestamp)

| Punto | Orologio | Note |
|---|---|---|
| T0 picco/evento del gesto | telefono (istante del campione) | nel candidato |
| T1 decisione della primitiva | telefono | `detectMs` = T1 − T0 |
| T2 invio | telefono | |
| T3 ricezione | schermo | |
| T4 azione del gioco | schermo | |
| T5 aggiornamento del gameplay | schermo | |
| T6 fotogramma disegnato | schermo | |
| T7 fotone sullo schermo (TV compresa) | — | non misurabile dal software: serve una ripresa ad alta frequenza o una prova del ritardo dello schermo; le TV possono aggiungere ritardo (modalità «gioco») [I] |

Orologio telefono → schermo: campione a RTT minimo sugli ultimi 12 scambi (stile NTP); nel tennis deriva 11,9 ppm,
residuo 0,8 ms [M].

### 7.2 Numeri di partenza e obiettivi

| Tratto | Misura del tennis (LAN di fiera, Android) | Obiettivo (da confermare con la baseline in casa, L2) |
|---|---|---|
| Quantizzazione del campionamento | ≤ 16,7 ms a 60 Hz | invariata: è il tetto del browser |
| Picco → decisione | p50 31, p90 39, p99 49 ms [M] | non peggiorare per i giochi rapidi; misurare per gesto corto |
| Consegna in rete locale | p50 6, p90 9,4, p99 17,7 ms [M] | rimisurare sulla Wi-Fi di casa; misurare anche TURN e rete mobile |
| Totale picco → schermo | p50 38, p90 47 ms [M] | idem |
| Fine a fine (gesto → fotone) | mai misurato | ≤ 75–100 ms per i giochi a palla in arrivo; oltre 75 ms peggiora la prestazione motoria [P: Waltemate 2016]; gli exergame tollerano fino a ~400 ms [P: Durnez 2022] |

Si riportano sempre mediana, p90, p95 e picchi peggiori, mai solo la media. Golf e bowling sono «a ritmo proprio»: la
latenza conta meno, la qualità della misura di più. Se un gioco veloce trova una latenza troppo alta (es. via TURN), lo
schermo lo dice e propone l'aiuto alla tempistica del gioco o la stessa Wi-Fi.

### 7.3 Frequenza dei pacchetti e banda

- Candidato critico: 1 copia affidabile + 3 copie veloci (0, 8, 24 ms) con deduplica per numero (nel tennis: con l'8% di
  perdite il p99 è sceso da 293 a 11 ms) [M simulato].
- Flusso dei campioni (binario) a 60 Hz sul percorso diretto; via TURN o ripiego decimato a 30 Hz [I]. Banda stimata
  ~4–7 kB/s per telefono [I].
- Non aumentare la frequenza di trasmissione se non migliora la precisione misurata nel replay lab.

## 8. Robustezza, sessione e sicurezza d'uso

- Macchina a stati unica (`controller-session.js`, FATTO) con: caduta dopo 10 s di silenzio vero; pausa immediata a
  pagina nascosta, dopo 300 ms per sensori fermi; ripresa solo con salute stabile 700 ms e conto di 2,4 s; azione
  interrotta consegnata al gioco che decide (punto rigiocato, swing annullato, tiro ripetuto).
- Schermo acceso: Wake Lock ripreso a ogni ritorno visibile; se manca, avviso «tieni lo schermo acceso» e il gioco va in
  pausa allo spegnimento (nessuna perdita di stato).
- Rotazione dello schermo: indifferente per i sensori; la pagina del controller funziona in entrambi i versi.
- Vibrazione: mai unico segnale (non esiste in Safari iOS [U]).
- Rete di casa: riconnessione automatica con la chiave di ripresa; cambio Wi-Fi ↔ rete mobile gestito come caduta e
  ripresa [DA VERIFICARE L2].
- **Sicurezza d'uso (decisione D3)**: nessun gesto chiede di lanciare o lasciare il telefono; il rilascio del bowling è
  virtuale e le parole «lancia», «lascia» non compaiono nelle istruzioni; il **laccio da polso è sempre raccomandato** con
  un avviso chiaro all'inizio della sessione e prima dei giochi con swing ampi (golf, bowling), **senza bloccare** nulla:
  «Continua» è sempre possibile; spazio libero indicato in metri per ogni gioco; il golf parte in modalità compatta e la
  modalità immersiva chiede una presa d'atto dello spazio; interruzione immediata se il collegamento cade a metà gesto
  (nessuna azione a metà).

## 9. Strumenti interni (PROPOSTA, prima dei giochi)

| Strumento | Cosa mostra / fa | Base |
|---|---|---|
| Motion debugger (`?debug=motion`, non cambia il gioco) | accelerazione e velocità angolare sui tre assi, orientamento, riferimento attivo, stato di calibrazione e di collegamento, percorso di rete (locale, TURN, ripiego), frequenza dei campioni, latenza stimata, feature, candidati con confidenza e motivi, adattatore attivo, azione finale | `SensorFrame`, `GestureCandidate`, `controller-session` |
| Registrazione | sessioni in JSON Lines (`SensorFrame` + candidati + azioni + etichette della prova guidata), **solo con consenso**, mai dati personali; scaricabili come file e salvate in uno spazio durevole scelto dall'utente | `rowsToFrames`, `sanitizeTelemetry` |
| Replay lab | scegli una registrazione, rigioca a velocità reale o rallentata, cambia i parametri, confronta due configurazioni (veri/falsi positivi, falsi negativi, scarto di tempo) | `replay.compareConfigs`, `tuning.diffTuning` (FATTO) |
| Calibration lab | posa neutra, stabilità del telefono, gesto atteso sovrapposto a quello fatto, parametri avanzati nascosti a chi gioca | `still`, `playerBasis` |
| Prova guidata etichettata (per gioco) | il gioco chiede gesti noti e registra l'intenzione (es. «fai 10 dritti») | registrazione |

## 10. Matrice dei dispositivi da provare

| Dispositivo / condizione | Livello | Perché | Stato |
|---|---|---|---|
| Samsung Galaxy S24 Ultra con Chrome (telefono dell'utente) | L2 | riferimento di sviluppo, prove insieme a casa | da fare |
| Altri Android (fascia media), Samsung Internet, Firefox Android | L3 | fondo scala, buchi, risparmio energetico, differenze tra browser | da fare |
| iPhone con Safari (e un browser di terze parti su iOS) | L4 | ordine degli assi, segno, `interval`, permesso, Wake Lock | **in attesa di un dispositivo** |
| Wi-Fi di casa; rete «ospiti» con isolamento; telefono su rete mobile; Wi-Fi affollata | L2 | percorsi diretto, TURN, ripiego | da fare |
| Computer collegato alla TV via HDMI | L2 | ritardo dello schermo, leggibilità | da fare |
| Schermo bloccato, pagina in background, permessi negati o revocati, rotazione, QR aperto in un browser interno | L1–L2 | robustezza | da fare |
| Mano destra e sinistra | L0 + L5 | riflessione | L0 fatto (prove automatiche) |

Non si dichiara compatibilità senza la riga corrispondente provata e registrata in `docs/VALIDAZIONE.md`.
