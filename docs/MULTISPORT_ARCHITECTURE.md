# Architettura di SimulatorHub

Data: 29/11/2026. Stato: **progetto**, con la base comune già scritta e provata (`packages/platform/`, livello L0). Ogni
elemento è marcato **FATTO** (nel repository, provato), **PROPOSTA** (da realizzare) o **DECISIONE APERTA** (serve il sì
dell'utente). Vincoli: le decisioni D1–D8 di `docs/DECISIONI.md`. Lezioni di partenza: `docs/MULTISPORT_AUDIT.md` (audit
del simulatore di tennis, progetto separato).

## 1. Che cosa si costruisce

Una **piattaforma web online** dove chiunque, da casa, apre un sito sul computer (anche collegato alla TV), inquadra un QR
con lo smartphone e usa il telefono come controller di movimento per più giochi sportivi: tennis tavolo, pickleball,
golf, bowling, e altri in seguito. Niente da installare, niente app, niente infrastruttura locale.

```mermaid
flowchart LR
  classDef fatto fill:#dde6f3,stroke:#3a5f95,color:#1a1a1a
  classDef proposta fill:#f6ead2,stroke:#a07a2a,color:#1a1a1a
  classDef aperta fill:#f3dede,stroke:#954a4a,color:#1a1a1a
  subgraph Casa
    PC[Computer o TV via HDMI<br/>browser: pagina SCHERMO<br/>hub dei giochi + gioco]:::proposta
    PH[Smartphone<br/>browser: pagina CONTROLLER<br/>sensori, primitive, ritorni]:::proposta
  end
  subgraph Online
    ST[Hosting statico HTTPS<br/>pagine e giochi]:::aperta
    SIG[Servizio di segnalazione<br/>stanze, abbinamento, credenziali TURN]:::proposta
    TURN[TURN<br/>inoltro se il collegamento diretto fallisce]:::aperta
  end
  ST -- scarica --> PC
  ST -- scarica dal QR --> PH
  PC <-- WebSocket: abbinamento --> SIG
  PH <-- WebSocket: abbinamento --> SIG
  PH <== WebRTC DataChannel<br/>diretto nella rete di casa ==> PC
  PH -. se serve .-> TURN -.-> PC
  PLT[packages/platform<br/>moduli puri condivisi]:::fatto -. usato da .-> PC
  PLT -. usato da .-> PH
```

Legenda: blu **fatto**, ocra **proposta**, rosso **decisione aperta** (fornitore, costi, account).

## 2. Principi

1. **Si condividono le capacità, non la dinamica di gioco.** Collegamento, sensori, coordinate, calibrazione, primitive
   di movimento, sessione, parametri, telemetria e replay sono comuni; fisica, regole, avversario ed esiti sono di ogni
   gioco. Il confine passa per le **primitive** (`GestureCandidate`): sotto è tutto comune, sopra ogni gioco ha il suo
   adattatore (decisione E1).
2. **Il telefono decide, lo schermo mostra.** Ogni primitiva che decide un'azione gira sul telefono con tutti i campioni a
   60 Hz; il flusso dei campioni verso lo schermo serve solo a presentazione, debug, registrazione e replay (decisione E2).
   Così un pacchetto perso o una rete lenta ritardano l'azione ma non la cambiano.
3. **Solo browser.** 60 Hz ovunque (tetto di Chrome, Safari e Firefox [U]); i gesti si progettano per 60 Hz. Un'app
   nativa solo se una misura lo impone (porta di decisione in `docs/DECISIONI.md`).
4. **Nessuna supposizione sui dispositivi.** Ordine degli assi e segno dell'accelerazione si ricavano dai dati all'avvio;
   la frequenza si misura; ogni dispositivo dichiara le sue capacità all'abbinamento. iPhone progettato da specifiche e
   da verificare (L4).
5. **Accesso semplice e affidabile.** Nessun account per giocare; abbinamento con un QR (o un codice breve da digitare);
   riconnessione automatica; la sicurezza d'uso è un avviso chiaro, mai un blocco (decisione D3).
6. **Validazione progressiva.** Ogni funzione dichiara il livello raggiunto (L0–L5, `docs/VALIDAZIONE.md`).

## 3. Livelli

| # | Livello | Responsabilità | Dove | Stato |
|---|---|---|---|---|
| 1 | Dispositivo | permessi, acquisizione dei sensori, frequenza misurata, schermo acceso, capacità | `apps/controller/src/sensors/` | PROPOSTA |
| 2 | Trasporto | segnalazione, WebRTC (canale affidabile + canale veloce), TURN, ripiego via WebSocket, orologio | `packages/net/`, `services/signal/` | PROPOSTA |
| 3 | Movimento | normalizzazione, ordine degli assi, segno, riferimenti, mano, orientamento | `packages/platform/` (`motion-frames.js`, `motion-contracts.js`) | **FATTO** (L0) |
| 4 | Gesto | primitive, fasi, confidenza, motivi | `packages/platform/src/motion-primitives.js` | **FATTO** in parte: picco, pausa, inversione (L0); 7 primitive proposte |
| 5 | Sessione e parametri | macchina a stati del controller, parametri a strati, replay | `packages/platform/` (`controller-session.js`, `tuning.js`, `replay.js`) | **FATTO** (L0) |
| 6 | Protocollo | buste versionate, capacità, frame binario | `packages/protocol/` | PROPOSTA |
| 7 | Adattatore del gioco | primitive → `SportAction` | `apps/screen/src/sports/<id>/adapter.js` | PROPOSTA |
| 8 | Gameplay | fisica, regole, punteggio, avversario | `apps/screen/src/sports/<id>/` su un nucleo comune (`src/shared/`) | PROPOSTA |
| 9 | Presentazione | scena 3D, HUD, audio, testi, ritorni al telefono | `apps/screen/src/shared/`, `apps/controller/src/ui/` | PROPOSTA |
| 10 | Analisi | telemetria anonima con consenso, registrazioni etichettate, replay lab | `packages/platform/src/replay.js`, `tools/` | FATTO in parte (`replay.js`, `sanitizeTelemetry`) |

## 4. Organizzazione del repository

```text
packages/platform/src/   FATTO · moduli puri (niente DOM, niente orologio di sistema), provati con node --test
  motion-frames.js        riferimenti, assi, mano, quaternioni, filtro d'orientamento, verifica dell'ordine degli assi
  motion-contracts.js     SensorFrame, GestureCandidate, SportAction, ControllerFeedback, CalibrationProfile, telemetria
  motion-primitives.js    picco della velocità angolare, pausa/posa neutra, inversione
  controller-session.js   macchina a stati della sessione del controller
  tuning.js               parametri a strati con schema
  replay.js               replay, abbinamento con etichette, confronto di configurazioni
packages/protocol/       PROPOSTA · buste dei messaggi, versioni, frame binario (codifica e decodifica pure)
packages/net/            PROPOSTA · client di segnalazione, collegamento WebRTC, ripiego, orologio, vita del collegamento
apps/controller/         PROPOSTA · pagina del telefono (Vite), leggera: niente 3D
  src/sensors/            permessi, devicemotion, misura della frequenza, rilevazione di assi e segno, Wake Lock
  src/ui/                 abbinamento, avvisi di sicurezza, calibrazione, stato, ritorni (testo, suono, vibrazione)
apps/screen/             PROPOSTA · pagina dello schermo (Vite)
  src/app/                hub dei giochi, sessione, QR e codice, impostazioni, flag
  src/shared/             loop a passo fisso, rng iniettato, ScoreRules, camera, audio a eventi, HUD, testi
  src/sports/index.js     registro statico dei manifest (§7)
  src/sports/<id>/        manifest, adapter, physics, rules, scene, hud, tutorial, ai, tuning.v1, test
services/signal/         PROPOSTA · segnalazione (stanze, abbinamento, inoltro dei messaggi, credenziali TURN a tempo)
tools/                   PROPOSTA · motion debugger, replay lab, calibration lab (pagine di sviluppo)
test/                    FATTO · prove della piattaforma; dati veri in test/fixtures/
docs/                    progetto, decisioni, validazione, riferimenti al tennis
```

Gestione (FATTO il 29/11): una sola installazione alla radice, import relativi tra le cartelle (le npm workspaces
servono solo quando un pacchetto avrà dipendenze proprie); JavaScript moderno con JSDoc; Vite per le due pagine
(`vite.config.js`, uscita in `dist/`: `/screen/` è anche la pagina principale, `/controller/` è la pagina del
telefono); `node:test` per le prove; `npm run e2e` per la prova nel browser (L1). Niente framework dell'interfaccia finché non serve: la
pagina del controller deve caricarsi in fretta anche con rete mobile.

Motore 3D dello schermo: **three.js** (PROPOSTA; è la libreria su cui il progetto ha già esperienza dal tennis). Si
conferma con una misura di peso e di fotogrammi al secondo sul primo gioco; ogni gioco si carica **su richiesta** (import
dinamico), quindi l'hub non scarica la scena dei giochi che non si aprono.

## 5. Abbinamento, sessione e collegamento

### 5.1 Flusso d'abbinamento a casa (PROPOSTA)

```mermaid
sequenceDiagram
  autonumber
  participant P as Schermo (computer)
  participant S as Segnalazione
  participant T as Telefono (browser)
  P->>S: crea stanza (WebSocket) → id stanza (128 bit casuali) + codice monouso a tempo
  P->>P: mostra il QR https://<dominio>/controller/#s=<stanza>&k=<codice> (il codice breve da digitare è ancora da fare)
  T->>T: inquadra il QR con la fotocamera (o digita il codice sulla pagina del controller)
  T->>T: avviso di sicurezza: laccio da polso raccomandato, spazio libero → «Continua»
  T->>T: «Attiva i sensori» (su iPhone: permesso dentro questo tocco)
  T->>S: entra nella stanza con il codice (monouso)
  S-->>P: telefono arrivato; scambio offerta/risposta/ICE
  P->>T: WebRTC DataChannel: «ctl» affidabile e ordinato, «fast» non ordinato senza ritrasmissioni
  T->>P: hello {v, caps: hz misurati, piattaforma, browser, ordine assi e segno rilevati, fondo scala}
  P-->>T: welcome {v, gioco, ruolo p1, chiave di ripresa, parametri risolti del gioco}
  P->>P: controller-session: pair → paired → calibrate
  T->>P: cal (posa neutra, mano) e candidati gc; campioni sul canale veloce
  P-->>T: ph ready, fb «Pronto»
  Note over P,T: schermo del telefono spento o pagina nascosta → pausa subito; ritorno con salute stabile ≥ 700 ms → conto 2,4 s
  Note over P,T: rete persa → riconnessione con la chiave di ripresa, senza QR nuovo
```

Regole (PROPOSTA):

- Il frammento `#s&k` non viaggia nella richiesta HTTP (resta nel browser); il codice è **monouso** e scade (durata da
  fissare con la prova, punto di partenza 10 minuti [I]); il codice breve da digitare (6 caratteri senza simboli ambigui
  come 0/O) è limitato nei tentativi dalla segnalazione.
- La **chiave di ripresa** (in `sessionStorage` del telefono) permette di rientrare dopo un ricaricamento o un cambio di
  rete senza nuovo QR; lo schermo conserva la stanza per qualche minuto se si ricarica.
- **Un posto per telefono, N posti per stanza** (p1…p4): la v1 gioca con un telefono; il protocollo prevede da subito più
  posti per il gioco in due sullo stesso schermo (es. doppio del pickleball in casa).
- Il gioco si sceglie sullo schermo e arriva al telefono nel `welcome`: la stessa pagina del controller serve tutti i
  giochi.

### 5.2 Stati della sessione del controller (FATTO: `controller-session.js`, L0)

```mermaid
stateDiagram-v2
  [*] --> unpaired
  unpaired --> pairing: pair
  pairing --> connected: paired
  pairing --> unpaired: pair-failed
  connected --> calibrating: calibrate
  connected --> ready: profile-kept
  calibrating --> ready: calibrated
  calibrating --> connected: calibration-failed
  ready --> calibrating: calibrate
  ready --> active: start
  active --> paused: pause (pagina nascosta subito, altri motivi dopo 300 ms)
  paused --> resuming: resume (solo con salute stabile ≥ 700 ms)
  resuming --> active: countdown-done (2,4 s)
  resuming --> paused: pause
  active --> ready: end
  connected --> lost: link-lost (10 s di silenzio)
  calibrating --> lost
  ready --> lost
  active --> lost
  paused --> lost
  lost --> connected: link-restored
  resuming --> lost: link-lost
  paused --> ready: end
  resuming --> ready: end
  lost --> unpaired: unpair (anche da ogni stato collegato)
  unpaired --> closed: close (da ogni stato)
```

Tempi di partenza ripresi dal tennis, dove sono stati corretti con l'uso (caduta dopo 10 s di silenzio vero, grazia 300 ms,
stabilità 700 ms, conto 2,4 s) [M nel tennis]; vanno riverificati in casa (L2). Le prove dimostrano che un segnale di
salute che va e viene ogni 400 ms produce **una** pausa e nessuna ripresa finché non è stabile: niente ciclo «pronto ↔
perso». L'azione interrotta la decide il gioco (punto rigiocato, swing annullato, tiro ripetuto).

### 5.3 Collegamento: percorsi e ripieghi (PROPOSTA)

| Situazione a casa | Percorso atteso | Note |
|---|---|---|
| Telefono e computer sulla stessa Wi-Fi | WebRTC diretto in rete locale (candidati host; in Chrome mascherati con nomi mDNS `.local`) | il caso principale; nel tennis in LAN: picco → computer p50 38 ms, p90 47 ms [M]. Da rimisurare in casa (L2) |
| Stessa Wi-Fi ma rete «ospiti» o con isolamento dei client | il diretto locale fallisce; candidati riflessi (STUN) o **TURN** | lo schermo lo segnala: «la rete isola i dispositivi, collegamento tramite server» |
| Telefono su rete mobile | STUN o **TURN** | latenza più alta [DA MISURARE]; per i giochi veloci (tennis tavolo) avviso |
| WebRTC impossibile (rete che lo blocca) | **ripiego via WebSocket** attraverso la segnalazione | pensato per i giochi «a ritmo proprio» (golf, bowling) [I]; si misura e si decide |

Canali: `ctl` affidabile e ordinato (messaggi di controllo, candidati, calibrazione, ritorni); `fast` non ordinato e senza
ritrasmissioni (campioni a 60 Hz, copie veloci dei candidati). Candidato critico: 1 copia affidabile + 3 veloci (0, 8,
24 ms) con deduplica per numero (nel tennis con l'8% di perdite il p99 è sceso da 293 a 11 ms) [M simulato].

Orologio telefono → schermo: campione a RTT minimo sugli ultimi 12 scambi (stile NTP); nel tennis deriva 11,9 ppm,
residuo 0,8 ms [M]. Si rimisura.

### 5.4 Servizio di segnalazione (PROPOSTA; fornitore: DECISIONE APERTA)

Compiti: creare stanze, consegnare il codice monouso, inoltrare offerta/risposta/candidati ICE, rilasciare credenziali
TURN a tempo, fare da ripiego WebSocket, limitare i tentativi. Non conserva dati di gioco né dati personali; registra
solo contatori tecnici anonimi.

Perché un servizio proprio e non un servizio pubblico gratuito di segnalazione: nessuna garanzia di disponibilità per un
sito aperto a tutti [I]; con un servizio proprio protocollo, limiti e privacy sono sotto controllo.

| Opzione | Pro | Contro |
|---|---|---|
| **A · Cloudflare Workers + Durable Objects** (una stanza = un oggetto), pagine su Cloudflare Pages | HTTPS e distribuzione globale incluse; una stanza ha uno stato unico e coerente; niente server da gestire | legame con un fornitore; servono un account e la verifica di costi e limiti del piano |
| B · piccolo server Node con WebSocket su un VPS + hosting statico qualsiasi | portabile, semplice da capire | server da tenere aggiornato, certificati, scalabilità e disponibilità a carico nostro |
| C · servizio gestito di terze parti (realtime/pub-sub) | rapido | dati che passano da terzi, costi per messaggio, dipendenza |

Decisione dell'utente del 29/11: **A** (D9 di `docs/DECISIONI.md`). Motivi della raccomandazione: la semplicità di gestione e perché lo stato per stanza è il modello naturale; il protocollo
resta indipendente dal fornitore (`packages/net` parla un protocollo di segnalazione suo), così si può passare a B. Per
lo sviluppo e le prove a casa serve comunque un **server di segnalazione locale** (`services/signal` eseguibile con Node)
identico nel protocollo. Costi, account e dominio: decide l'utente (nessun costo è stato verificato).

TURN: fornitore da scegliere (servizio gestito o coturn su un server proprio); credenziali a tempo rilasciate dalla
segnalazione, mai scritte nel codice.

## 6. Protocollo v1 (PROPOSTA, `packages/protocol/`)

| Messaggio | Verso | Campi | Canale |
|---|---|---|---|
| `hello` | T→S | `v` (versione), `r` (chiave di ripresa, se rientra), `caps` {`hz`, `platform`, `browser`, `axisOrder`, `accSign`, `gyroFS`, `accelFS`, `wakeLock`, `vibrate`} | ctl |
| `welcome` | S→T | `v` accettata, `game`, `role`, `r` (chiave di ripresa), `cfg` (parametri risolti del gioco) | ctl |
| `deny` | S→T | `why` (`version`, `full`, `expired`…) | ctl |
| frame binario | T→S | magia, versione, flag dei vettori, **qualità** (bit di `QUALITY`), sequenza, `t`, gyro nel riferimento del dispositivo in ordine x,y,z (già corretto), acc, accG | fast; via TURN o ripiego decimato a 30 Hz [I] |
| `gc` | T→S | `GestureCandidate` | ctl + 3 copie su fast, deduplica per `n` |
| `cal` | T→S | passi della calibrazione comune e del gioco | ctl |
| `fb` | S→T | `ControllerFeedback` (`kind`, `code`, `text` ≤ 80, `haptic`) | ctl |
| `ph` | S→T | fase del gioco (`menu`, `address`, `aim`, `play`, `pause`, `over`) | ctl |
| `ping`/`pong`, `hb`, `vis`, `bye` | entrambi | orologio, battito, visibilità della pagina, chiusura | ctl |

(T = telefono, S = schermo.) Regole: ogni campo nuovo è facoltativo; un tipo nuovo alza la versione minore;
un'incompatibilità alza la maggiore. Lo schermo risponde con la versione più alta che conosce; un telefono con versione
incompatibile riceve `deny version` e ricarica la pagina (mai durante il gioco). Le due pagine usano gli **stessi moduli**
di `packages/platform/`: il replay sullo schermo riproduce esattamente le decisioni del telefono.

## 7. Registro dei giochi

Registro **statico** in `apps/screen/src/sports/index.js`: ogni gioco scrive il suo `manifest.js`, l'orchestratore lo
elenca. I moduli pesanti si caricano su richiesta.

```js
// forma proposta del manifest
export default {
  id: 'golf', version: '0.1.0', stage: 'prototipo',      // prototipo | beta | pronto
  name: { it: 'Golf' },
  grip: 'mazza',
  safety: { strap: 'raccomandato', space: { compatta: 1.5, immersiva: 2.5, unit: 'm di raggio libero' } },
  session: { minutes: 3 }, difficulty: ['facile', 'normale', 'esperto'],
  needs: { latency: 'ritmo-proprio' },                 // 'veloce' per i giochi a palla in arrivo
  tuning: () => import('./tuning.v1.js'),
  adapter: () => import('./adapter.js'),
  physics: () => import('./physics.js'), rules: () => import('./rules.js'),
  scene: () => import('./scene.js'), hud: () => import('./hud.js'), tutorial: () => import('./tutorial.js'),
  telemetry: ['swing', 'shot'],
  acceptance: 'docs/GOLF_GAME_DESIGN.md',
};
```

Visibilità: nell'hub pubblico solo i giochi `pronto` (e `beta` con l'etichetta «in prova»); un `prototipo` si apre solo con
`?gioco=<id>`. `needs.latency` permette all'hub di avvisare se il collegamento misurato non basta per un gioco veloce. Le
misure di spazio del manifest sono di esempio: i valori veri sono nei GDD.

## 8. Contratti (FATTO, `packages/platform/src/motion-contracts.js`)

Tutti hanno `v` (`MOTION_CONTRACT_VERSION = 1`), unità nel nome o nella documentazione, comportamento definito con dato
mancante.

| Contratto | Campi principali e unità | Dato mancante |
|---|---|---|
| `ControllerSession` | stato, `since`, storia con motivi, `interrupted`, `profileKept` | eventi non ammessi rifiutati e registrati |
| `SensorFrame` | `t` ms (orologio monotono del telefono), `seq`, `gyro` [x,y,z] °/s nel riferimento del dispositivo, `accel` e `accelG` m/s² (segno di Android), `source` (`browser`; `app` riservato a una possibile app futura; `replay`, `synthetic` per le prove), `quality` (bit: saturazione, buco, istante stimato) | vettore assente = `null` + bit di qualità; campione senza vettori rifiutato |
| Riferimenti (`playerBasis`, `toPlayer`, `forHand`, `createOrientationFilter`) | riferimento del giocatore destra, alto, indietro (avanti = −z) dalla posa neutra; orientamento; mancino come riflessione esplicita | senza gravità valida nessuna base: il gioco chiede la posa neutra |
| `CalibrationProfile` | mano, presa, gravità e avanti unitari, deriva ≤ 5 °/s, rumore p90 0–60 °/s, ampiezza 0,2–3, sensibilità 0,5–2, modalità semplificata, `sports[id]` isolati | valori fuori limite rifiutati; un gioco non tocca la calibrazione di un altro |
| `GestureCandidate` | `kind` (una delle 10 primitive), `phase` (start/peak/end/cancel), `t`, `confidence` 0–1, `reasons` (almeno uno), `data` | un rifiuto è un candidato `cancel` con il motivo |
| `SportAction` | `sport`, `type`, `t`, `params` (numeri finiti), `source` (motion/touch/assist/debug), `confidence`, `reasons`, `candidates` | parametri non finiti rifiutati |
| `ControllerFeedback` | `kind` (status/error/hint/confirm), `code`, `text` ≤ 80 caratteri, `haptic` ≤ 5 impulsi da ≤ 400 ms | la vibrazione non è mai l'unico segnale (su iPhone non c'è) |
| Telemetria (`sanitizeTelemetry`) | righe `{k, t, sport, …}` con campi numerici, booleani, testi brevi non personali; `anonSid` ammesso | identificativi personali e campioni grezzi sempre tolti |

## 9. Parametri e profili (FATTO: `tuning.js`; salvataggio PROPOSTA)

Precedenza fissa: `defaults < sport < device < player < player.sports[sport] < difficulty < session` (decisione E4).

| Strato | Contenuto | Dove si salva | Vita |
|---|---|---|---|
| defaults, sport, difficulty | schema e valori del gioco | file del gioco nel repository | versione |
| device | frequenza misurata, fondo scala, ordine degli assi e segno rilevati | `localStorage` del telefono (preferenza tecnica, nessun dato personale) | finché il browser non cambia |
| player, player.sports | mano, presa, ampiezza, sensibilità | `localStorage` del telefono; «Dimentica le mie impostazioni» sempre visibile | fino alla cancellazione |
| session | ritocchi per prova e debug | solo in memoria | sessione |

Niente account nella v1: i profili restano nel browser. Un account (per salvare i progressi su più dispositivi) è un
possibile passo futuro, con le sue regole di privacy (§10).

## 10. Sicurezza d'uso, privacy e apertura al pubblico

**Sicurezza d'uso (decisione D3).** Prima della prima sessione e prima dei giochi con swing ampi (golf, bowling): avviso
chiaro sul telefono e sullo schermo, «Usa il laccio da polso. Liberati lo spazio attorno (N m). Tieni il telefono
saldo: nessun gioco chiede di lanciarlo». Pulsante «Continua»; l'avviso si ripropone in forma breve a ogni nuova
sessione. Nessuna funzione si disattiva senza laccio. Il golf parte in modalità compatta; la modalità immersiva chiede una
presa d'atto dello spazio libero (anche questa con «Continua»). Nessuna parola che inviti a lanciare o lasciare il
telefono nelle istruzioni.

**Privacy (PROPOSTA, da rivedere con un consulente prima dell'apertura pubblica).**

- Per giocare non si chiede nessun dato personale e nessun account.
- I campioni dei sensori restano tra telefono e schermo; non vanno a un server salvo il TURN o il ripiego WebSocket
  (solo inoltro, senza conservazione).
- Telemetria tecnica anonima (frequenza, latenze, cadute del collegamento, versione) **solo con consenso**; mai
  identificativi personali (`sanitizeTelemetry`).
- Registrazione dei movimenti per migliorare i giochi: sezione separata «Laboratorio», consenso esplicito per ogni
  registrazione, cancellabile.
- Minori: il sito è aperto a tutti; in Italia l'età per il consenso ai servizi della società dell'informazione è 14 anni
  (art. 2-quinquies del Codice privacy) [U, da verificare con un consulente]: senza consenso valido non si attiva nulla
  di facoltativo.
- Informativa privacy e cookie prima dell'apertura pubblica (task nel backlog).

## 11. Compatibilità, prestazioni e affidabilità

| Ambito | Obiettivo (PROPOSTA) | Come si verifica |
|---|---|---|
| Schermo | Chrome, Edge, Firefox, Safari desktop recenti; WebGL 2 | L1 su più browser; misura dei fotogrammi al secondo |
| Controller | Chrome Android (L2), Samsung Internet e Firefox Android (L3), Safari iOS 16.4+ (L4, in attesa) | matrice in `MOTION_CONTROLLER_SPEC.md` §10 |
| TV | computer collegato via HDMI; i browser delle smart TV e la trasmissione (cast) non sono un obiettivo della v1 | da valutare dopo |
| Caricamento | pagina del controller piccola (niente 3D); hub leggero; ogni gioco scaricato su richiesta | bilanci di peso fissati dopo la prima misura |
| Fluidità | 60 fotogrammi al secondo sullo schermo di riferimento | misura in sessione, nel registro tecnico |
| Affidabilità | riconnessione automatica senza nuovo QR; nessun ciclo «pronto ↔ perso»; azione a metà mai eseguita | prove automatiche (L0) e prove in casa (L2) |

Accessibilità (PROPOSTA): testi grandi e leggibili sulla TV, contrasto, suoni mai unici portatori di informazione, gioco
di prova anche con mouse o tastiera sullo schermo (`source: 'touch'`/`'debug'`) per chi non può fare il gesto.

## 12. Sviluppo parallelo e coordinamento

### 12.1 Aree degli agenti

| Agente | Area | Può scrivere | Non può scrivere |
|---|---|---|---|
| Orchestratore | contratti, protocollo, registro, nucleo condiviso, integrazione | `packages/platform/src/` contratti e sessione (`motion-contracts.js`, `motion-frames.js`, `controller-session.js`, `tuning.js`, `replay.js`), `packages/protocol/`, `apps/screen/src/shared/`, `apps/screen/src/sports/index.js`, `docs/` comuni | i giochi (salvo integrazione) |
| A · Controller e strumenti | primitive, pagina del controller, strumenti | `packages/platform/src/motion-primitives.js` e nuove primitive con le prove, `apps/controller/`, `tools/`, `test/controller/` | contratti (propone, non cambia) |
| N · Rete | collegamento e segnalazione | `packages/net/`, `services/signal/`, `test/net/` | contratti, giochi |
| B · Tennis tavolo | gioco | `apps/screen/src/sports/table-tennis/**`, `docs/TABLE_TENNIS_GAME_DESIGN.md` | il resto |
| C · Pickleball | gioco | `apps/screen/src/sports/pickleball/**`, `docs/PICKLEBALL_GAME_DESIGN.md` | il resto |
| D · Golf | gioco | `apps/screen/src/sports/golf/**`, `docs/GOLF_GAME_DESIGN.md` | il resto |
| E · Bowling | gioco | `apps/screen/src/sports/bowling/**`, `docs/BOWLING_GAME_DESIGN.md` | il resto |

Un contratto si cambia solo con una richiesta scritta all'orchestratore («Richieste di contratto» in
`docs/AGENT_HANDOFF.md`), che decide, alza la versione e aggiorna le prove **prima** che i giochi lo usino.

### 12.2 Branch

- Oggi il lavoro è sul branch `claude/vibrant-cerf-nvguw5` (primo branch del repository, quindi anche quello predefinito
  su GitHub finché non se ne crea un altro).
- PROPOSTA: `main` come branch d'integrazione (lo crea l'utente, o l'agente su richiesta); un branch per agente
  `<area>/<tema>` da `main`, ognuno nella sua worktree; unione dopo prove e revisione.
- Al più **due** agenti di sviluppo insieme; push dopo ogni passo verificato (lezione del tennis: lavoro perso perché i
  branch erano solo in locale); revisore indipendente alla fine di ogni serie.

### 12.3 Sequenza

```mermaid
flowchart LR
  classDef fatto fill:#dde6f3,stroke:#3a5f95,color:#1a1a1a
  classDef proposta fill:#f6ead2,stroke:#a07a2a,color:#1a1a1a
  F0[Fondamenta<br/>platform v1, documenti]:::fatto --> M1[Controller che parla<br/>controller + schermo minimo<br/>+ segnalazione locale]:::proposta
  M1 --> M2[Online<br/>hosting, segnalazione, TURN<br/>prova da casa]:::proposta
  M1 --> M3[Dati etichettati<br/>prova guidata dei 4 giochi]:::proposta
  M2 --> M4[Primo gioco<br/>scelto con i dati]:::proposta
  M3 --> M4
  M4 --> M5[Altri giochi<br/>max 2 agenti]:::proposta
  M5 --> M6[Apertura pubblica<br/>privacy, prove con altre persone]:::proposta
```

Dettaglio in `MULTISPORT_ROADMAP.md`.

## 13. Risposte alle domande di architettura

| Domanda | Risposta |
|---|---|
| Moduli condivisi davvero giustificati | segnalazione e collegamento, vita del collegamento, schermo acceso, acquisizione e normalizzazione, orologio, contratti, primitive, sessione, parametri, replay, telemetria, nucleo del loop e del punteggio. Non: fisica, regole, avversario, esiti |
| Che cosa si prende dal tennis | solo idee, numeri misurati e dati grezzi, riscritti qui con la provenienza e con prove; nessun import (decisione D1) |
| Regressioni tra giochi | prove proprie per ogni gioco; prove di contratto; un gioco non importa un altro gioco; CI con `npm test` a ogni push (PROPOSTA) |
| Ordine d'implementazione | `MULTISPORT_ROADMAP.md` e `SPORTS_COMPARISON.md` §4 |
| Strumenti prima dei giochi | motion debugger, replay lab, calibration lab, registrazione etichettata (`MOTION_CONTROLLER_SPEC.md` §9) |
| Registrazione e replay | `SensorFrame` dalla pagina del controller, file JSON Lines con etichette della prova guidata, solo con consenso; `replay.js` per rigiocare e confrontare configurazioni |
