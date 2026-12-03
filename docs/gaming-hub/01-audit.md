# Gaming Hub · 01 · Audit del progetto esistente (SimulatorHub)

Data: 03/12/2026 · Stato del repository: branch `claude/vibrant-cerf-nvguw5`, commit `de825ad`, allineato a `origin`.
Scopo: capire che cosa del progetto sportivo si può riusare per il nuovo concept «Gaming Hub» (giochi di carte e da
tavolo: la TV mostra il tavolo comune, ogni telefono la mano privata; modalità Party, Online, Solo/AI).

**Come leggere questo documento.** Tre etichette:

- **[V]** verificato leggendo il codice (con `file:riga`) o eseguendo un comando in questa sessione;
- **[D]** dichiarato dai documenti del repository, non riverificato da me (es. le prove con il telefono vero);
- **[I]** mia deduzione o ipotesi, da verificare.

Che cosa ho eseguito: `npm test` (esito al §5). **Non** ho eseguito `npm run e2e`, né una build nuova, né ho aperto il
sito pubblicato. Nessun altro file è stato modificato; nessun commit.

**Aggiornamento durante l'audit.** Mentre scrivevo, un altro agente ha aggiunto il commit `5433252` (golf e pickleball
spostati in `archivio/sport-incompiuti/`, con le loro prove) e ha iniziato file nuovi non ancora tracciati
(`packages/engine/`, `games/briscola/`, `test/engine/`, `test/games/`). L'audit descrive il progetto **sportivo** al
commit `de825ad`; i file nuovi non sono stati esaminati. Dove il commit `5433252` cambia un'affermazione, è segnalato.

---

## 1. Architettura attuale

### 1.1 Componenti

```text
Browser del computer (schermo, HOST)          Cloudflare Worker «simulatorhub»           Browser del telefono
apps/screen  ── WebSocket /ws/<stanza> ──▶  services/signal/src/worker.js  ◀── WebSocket ──  apps/controller
   │                                         ├─ static assets (dist/)                              │
   │                                         └─ Durable Object «Room» (solo abbinamento)            │
   └──────────── WebRTC DataChannel diretto: «ctl» (JSON affidabile) + «fast» (binario 60 Hz) ─────┘
```

- **Due pagine** costruite da Vite: `/screen/` (anche `/`) e `/controller/` (`vite.config.js:14-17`). [V]
- **Un solo Worker** serve i file statici e inoltra `/ws/<stanza>` al Durable Object della stanza
  (`services/signal/src/worker.js:14-29`, `wrangler.jsonc:5-16`). [V]
- **Nessun backend applicativo**: niente database di gioco, niente account, niente API HTTP oltre `/health`. [V]

### 1.2 Abbinamento (QR)

1. Lo schermo genera da solo `room` e `secret` (2 × 128 bit casuali), li tiene in `sessionStorage` e apre il WebSocket
   con `{t:'host', v:1, secret}` (`apps/screen/src/main.js:26-29, 37-40`). [V]
2. Il servizio salva l'hash del segreto, emette un **codice monouso** `k` (128 bit, durata 10 min) e lo rimanda con
   `hosted` (`services/signal/src/rooms.js:67-79`, `ROOM_DEFAULTS` a `rooms.js:11-18`). [V]
3. Lo schermo disegna il QR di `https://<sito>/controller/#s=<room>&k=<codice>` (`main.js:66-75`). Il frammento `#` non
   arriva al server. [V]
4. Il telefono apre il WebSocket e manda `{t:'join', v:1, k}`; riceve un **posto** (`p1`…`p4`) e una **chiave di
   ripresa** `r`, salvata in `sessionStorage` (`rooms.js:80-104`, `apps/controller/src/main.js:203-228`). Il codice usato
   si brucia e lo schermo ne riceve subito uno nuovo per il telefono successivo (`rooms.js:98-103`). [V]
5. **Non esiste un codice breve da digitare**: solo QR (codice di 22 caratteri). Dichiarato «da fare» in
   `docs/AGENT_HANDOFF.md:95`. [V]

Protezioni presenti [V]: controllo dell'`Origin` (`worker.js:22, 33-37`), massimo 10 codici sbagliati al minuto
(`rooms.js:42-45, 84-86`), massimo 12 collegamenti per stanza (`rooms.js:17`, `worker.js:69`), messaggi ≤ 16 384
caratteri (`packages/protocol/src/signal.js:8`), solo hash nello storage (`rooms.js:6-7`).

### 1.3 Segnalazione e collegamento diretto

- **Segnalazione = WebSocket verso il Durable Object**, usata solo per: abbinamento, inoltro di offerta/risposta/ICE
  (`sig`), presenza dei posti (`peer`: join, resume, away, leave, back). Messaggi del client: `host`, `newcode`, `close`,
  `join`, `leave`, `sig` (`signal.js:24-31`); del servizio: `hosted`, `code`, `joined`, `peer`, `sig`, `err`, `closed`,
  `replaced` (`signal.js:64-74`). Il servizio **non vede mai dati di gioco**. [V]
- **Dati = WebRTC diretto**, una `RTCPeerConnection` per telefono; **lo schermo fa sempre l'offerta**
  (`main.js:118-144`, `packages/net/src/rtc-link.js:57-65`). Due canali: `ctl` ordinato e affidabile (JSON),
  `fast` non ordinato senza ritrasmissioni (`rtc-link.js:60-61`). [V]
- ICE: solo STUN `stun:stun.cloudflare.com:3478` (`rtc-link.js:9`). **Niente TURN, niente ripiego via WebSocket**: se
  la rete isola i dispositivi il collegamento non parte (`docs/PUBBLICAZIONE.md:42-43`). [V]
- **Topologia a stella**: ogni telefono parla solo con lo schermo. I telefoni non si parlano tra loro. [V]

### 1.4 Chi è l'host e dove vive lo stato

- **L'host è la pagina dello schermo.** Tiene la mappa dei posti (`main.js:31, 80-91`), la macchina a stati di ogni
  controller, il ciclo di vita dei giochi e **tutto lo stato di gioco**, in memoria JavaScript della scheda. [V]
- Persistenza: solo `localStorage` dello schermo, per record e preferenze (`apps/screen/src/framework/host.js:85-88`),
  ultimo gioco (`shell.js:30, 60`), audio (`framework/audio.js:4`). [V]
- Nel Durable Object c'è soltanto lo stato dell'abbinamento: `{ screen, codes, seats, attempts, touched }`
  (`rooms.js:22`), salvato dopo ogni messaggio (`worker.js:53-56`), cancellato dopo 30 min senza collegamenti
  (`rooms.js:157-160`, `worker.js:107-111`). [V]

### 1.5 Che cosa richiede Internet

| Cosa | Serve Internet? | Riferimento |
|---|---|---|
| Caricare le due pagine | sì (sito su Cloudflare; nessun service worker, nessun manifest PWA) | [V] nessun `serviceWorker` in `apps/` |
| Abbinamento e ripresa | sì (WebSocket al Durable Object) | `signal-client.js:14-21` |
| Negoziazione WebRTC | sì (segnalazione + STUN) | `rtc-link.js:9` |
| Dati durante il gioco | no, se telefono e computer sono sulla stessa Wi-Fi (percorso «rete locale») | [D] `docs/VALIDAZIONE.md` diario 29/11 |
| Rifare un collegamento caduto | sì (di nuovo segnalazione) | `main.js:107-111` |

In locale esiste `services/signal/src/dev-server.js`: stesso protocollo, Node + `ws`, ma solo HTTP e di base su
`127.0.0.1` (`dev-server.js:4, 18, 102`). È uno strumento di sviluppo, non una modalità d'uso. [V]

### 1.6 Formato dei messaggi telefono ↔ schermo (`packages/protocol/src/peer.js`)

Canale `ctl`, JSON, ≤ 8192 caratteri (`peer.js:7`), ogni tipo ha un validatore che restituisce una copia ripulita
(`peer.js:37-67`); i **tipi sconosciuti vengono ignorati senza errore** (`peer.js:76`): aggiungere tipi nuovi non rompe
le pagine vecchie. [V]

| Tipo | Verso | Contenuto |
|---|---|---|
| `hello` | T→S | versione + capacità misurate (Hz, piattaforma, assi, wakeLock, vibrate) |
| `welcome` / `deny` | S→T | versione, gioco (lista chiusa `GAMES`, `peer.js:9`), ruolo ≤ 4 caratteri |
| `gc` | T→S | candidato di gesto (contratto `GestureCandidate`), solo numeri/booleani in `data` |
| `cal` | T→S | passi della calibrazione |
| `fb` | S→T | `kind` (status/error/hint/confirm), `code` ≤ 32, **`text` ≤ 80 caratteri**, `haptic` ≤ 5 numeri |
| `ph` | S→T | fase (`menu, calibrate, address, aim, play, pause, over`) + gioco (lista chiusa) |
| `ping`/`pong`, `hb`, `vis`, `bye` | entrambi | orologio, battito, visibilità della pagina, uscita |

Canale `fast`: frame binario di 52 byte con giroscopio e accelerometri a 60 Hz (`packages/protocol/src/frame.js:2-10`),
più copie di `gc`. Il telefono **non ascolta** il canale veloce (`apps/controller/src/main.js:258`). [V]

**Non esiste alcun messaggio per un'azione di gioco dal telefono** (toccare una carta, premere un tasto): dal telefono
allo schermo viaggiano solo sensori, gesti e calibrazione. [V]

### 1.7 Riconnessione

- WebSocket: riconnessione automatica con attese 0,3–8 s, battito ogni 25 s, niente nuovo tentativo dopo chiusure
  definitive (`packages/net/src/signal-client.js:8-11, 41-51`). [V]
- Telefono ricaricato o rete cambiata: rientra nello **stesso posto** con la chiave di ripresa, il collegamento vecchio
  viene chiuso (`rooms.js:106-114`); se la chiave non vale più ma c'è ancora il codice del QR, riprova con quello
  (`controller/main.js:240`). [V]
- Schermo ricaricato: stessa stanza grazie a `sessionStorage`; `hosted` elenca i posti vivi e lo schermo rifà i
  collegamenti (`main.js:46-50`). **Lo stato della partita però si perde** (era solo in memoria). [V]
- WebRTC: nuova offerta dopo 1,5–10 s se cade (`main.js:102-111`); collegamento «muto» rifatto dopo 2,5 s senza
  messaggi (`main.js:202-215`); identificativo `lid` per scartare i messaggi dei collegamenti vecchi (`rtc-link.js:5-7`).
  [V]
- Limiti [V]: la chiave del telefono è in `sessionStorage` → **chiudere la scheda fa perdere il posto**; a stanza piena,
  un posto senza telefono da più di 60 s viene dato al primo che entra (`rooms.js:89-97`).

### 1.8 Quanti telefoni

- Protocollo e stanze: **4 posti fissi** (`SEATS`, `signal.js:6`), 12 collegamenti per stanza (`rooms.js:17`). [V]
- Giochi: **di fatto un solo giocatore**. Ogni gioco ascolta solo il telefono «focus» (`bowling/index.js:221`,
  `table-tennis/index.js:339`); gli altri posti sono collegati ma ignorati. Nessun gioco a più telefoni è mai stato
  scritto né provato. La prova nel browser collega due telefoni simulati, ma solo per l'abbinamento. [V]

---

## 2. Funzionalità esistenti e livello di verifica reale

Livelli del progetto (`docs/VALIDAZIONE.md`): L0 prove automatiche · L1 browser con telefono simulato · L2 Android
dell'utente a casa · L3 altri Android · L4 iPhone · L5 altre persone.

| Funzionalità | Livello | Fonte | Nota |
|---|---|---|---|
| Stanze, codice monouso, ripresa, sostituzione, limiti | L0 [V: prove verdi] · L1 sul Durable Object vero [D] | `test/signal/` (24 prove) | solida |
| Protocollo `signal`/`peer`/`frame` | L0 [V] | `test/protocol/` (11) | |
| Rete: client WebSocket, WebRTC, orologio, salute | L0 [V] · L1 · L2 in parte [D] | `test/net/` (11) | L2: stessa Wi-Fi, un telefono |
| Abbinamento con QR dal telefono vero, riconnessione dopo stacco Wi-Fi | **L2** [D] | diario 29/11 | un solo dispositivo (Samsung S24 Ultra, Chrome) |
| Sensori, rilevazione assi, calibrazione guidata | L0 · L1 · L2 [D] | `test/platform/` (65) | irrilevante per le carte |
| Hub 3D, ciclo di vita, caricamento/rilascio dei giochi | L0 [V] · L1 [D] | `test/screen/framework.test.mjs`, `hub.test.mjs` | |
| Bowling | L0 · L1 · **L2** una partita [D] | diario 03/12 | stage `beta` |
| Tennis tavolo | L0 · L1; L2 con esito negativo dell'utente («non ci siamo»), poi rifatto e non riprovato [D] | diario 03/12 | stage `beta` |
| Golf, pickleball | incompiuti, mai registrati nell'hub; a `de825ad` non tracciati, dal commit `5433252` in `archivio/sport-incompiuti/` | `git log` [V] | 1 prova rossa nel golf |
| Più telefoni insieme (2–4) | solo abbinamento, L1 simulato [D] | `tools/e2e/m1-controller.mjs:197` | **mai con telefoni veri** |
| iPhone | **mai** (L4 in attesa) [D] | `VALIDAZIONE.md` I1–I10 | |
| Rete mobile, reti «ospiti», TURN | **mai** | `PUBBLICAZIONE.md:42` | TURN assente |
| Altre persone (L5), altri Android (L3) | **mai** | | |
| Sito pubblicato | L1 contro il sito vero il 29/11 [D] | `PUBBLICAZIONE.md:8` | non ricontrollato oggi |

In sintesi: **l'unica catena provata nel mondo reale è «un computer + un Android sulla stessa Wi-Fi»**. Tutto ciò che
serve al nuovo concept (più telefoni, iPhone, reti diverse, sessioni lunghe con telefono bloccato) non è mai stato
provato.

---

## 3. Contratto dei giochi

### 3.1 Registro, ciclo di vita, contesto

- **Registro statico**: `apps/screen/src/sports/index.js:10-24`. Un manifest = `{ id, name, color, stage, tagline,
  needs.latency, safety, load() }`; `load` è un `import()` dinamico. `checkManifest` (`index.js:27-38`) **impone campi
  sportivi**: `safety.strap === 'raccomandato'`, `safety.spaceM`, `needs.latency`. [V]
- **Ciclo di vita unico** (`framework/lifecycle.js:4-17`): `hub → loading → title → setup → playing ⇄ paused → results →
  exiting → hub`, più `error`. Puro e provato. [V]
- **Host dei giochi** (`framework/host.js`): `launch(manifest)` carica il modulo e chiama
  `mod.default.create(ctx)` → `{ dispose() }` (`host.js:20-48`); `exit()` rilascia tutto (`host.js:50-65`). [V]
- **`ctx`** (`host.js:67-90`):

| Membro | Che cosa fa |
|---|---|
| `el` | il `<div id="stage">` a tutto schermo: il gioco ci disegna come vuole |
| `scope` | registro delle risorse (listener, timer, fotogrammi) spente all'uscita (`framework/scope.js:4-22`) |
| `life` | `setup/start/pause/resume/finish/menu/exit` + `state` |
| `on(type, fn)` | bus: `'frame'(seat, frame, t)`, `'cand'(seat, candidate, t)`, `'life'` |
| `players()` | `[{ id, state, ready, healthy }]` |
| `focus()` | il posto che comanda |
| `phone(text, haptic, kind)` | vedi §3.2 |
| `phase(p)` | manda `ph` a tutti i telefoni |
| `store.get/set` | `localStorage` dello schermo, per gioco |
| `audio` | suoni sintetizzati (`framework/audio.js`) |

### 3.2 Che cosa può fare esattamente `phone(text, haptic, kind)`

Catena [V]: `ctx.phone` (`host.js:83`) → `platform.fb(kind, manifest.id, text, haptic)` (`shell.js:23`) →
`app.sendAll({t:'fb', …})` (`main.js:303`) → validatore `fb` (`peer.js:57-58`) → sul telefono
`$('fb').textContent = m.text` e `navigator.vibrate(m.haptic)` (`controller/main.js:295-298`).

Quindi:

1. manda **una riga di testo semplice**, troncata a **80 caratteri**;
2. una vibrazione di al più 5 valori (assente su iPhone, [D]);
3. **a tutti i telefoni insieme**: non accetta un destinatario;
4. `kind` e `code` viaggiano ma **il telefono li ignora**;
5. ogni messaggio **sostituisce** il precedente in un unico paragrafo (`controller/index.html:76`); nessuno stato,
   nessuna struttura, nessuna conferma di ricezione.

È un canale di **suggerimenti**, non di stato. Non può mostrare una mano di carte, né pulsanti, né essere privato.

### 3.3 Serve un canale schermo→telefono con stato privato? Sì, e ne servono due

- **Il trasporto privato esiste già**: ogni telefono ha il suo DataChannel cifrato verso lo schermo, e
  `app.send(seat, msg)` manda a un posto solo (`main.js:302`). Non è esposto in `ctx` e nessun gioco lo usa. [V]
- **Manca il protocollo**: un messaggio di stato per singolo giocatore (S→T: la tua mano, le mosse permesse, di chi è
  il turno) e un messaggio di **azione** (T→S: gioco questa carta), con numero di sequenza e conferma. [V: assenti]
- **Manca la pagina del telefono**: `apps/controller` è una sequenza fissa di cinque viste (avviso laccio → sensori →
  calibrazione → «Pronto» → errore, `controller/index.html:22-94`) senza alcuna area disegnata dal gioco. Per le carte
  va riscritta: il telefono deve caricare la **vista del gioco** (oggi i giochi esistono solo nel bundle dello schermo).

### 3.4 Quanto è riusabile per giochi a turni

| Parte | Riuso | Perché |
|---|---|---|
| `lifecycle.js`, `scope.js`, bus, `host.js` (launch/exit/velo) | alto | non sanno nulla di sport; cambiano solo i testi («centro sportivo») |
| Registro e manifest | medio | struttura buona, campi da sostituire (min/max giocatori, modalità, durata) |
| `ctx.on('frame'/'cand')`, `phase`, `phone` | nullo | modello «sensori in ingresso, suggerimenti in uscita» |
| `players()` / `focus()` | basso | manca il nome, il concetto di «tutti giocano»; `healthy` dipende dai campioni dei sensori (`packages/net/src/health.js:25`): **un telefono che non manda sensori risulta sempre non sano** e il gioco andrebbe in pausa da solo (`host.js:94-98`) |
| Sessione del controller | basso | lo stato `ready` si raggiunge solo dopo la **calibrazione** (`main.js:160-161, 170`) |
| `apps/screen/src/shared/rng.js` (casuale con seme) | alto | utile per mescolare il mazzo in modo ripetibile |
| `shared/loop.js`, `shared/points.js` | nullo/basso | ciclo fisico a 240 Hz; punteggio da racchetta |

Conclusione: si riusa **l'involucro** (caricare, avviare, chiudere un gioco), non il **contratto dei dati**. Un gioco
di carte ha bisogno di un contratto nuovo, del tipo: regole pure `(stato, azione) → stato`, `vistaPubblica(stato)` per
la TV, `vistaPrivata(stato, giocatore)` per ogni telefono, `mossePermesse(stato, giocatore)`.

---

## 4. Design system, asset, navigazione

- **Token CSS** in `apps/shared/base.css:5-24`: tavolozza «pavimento del palazzetto» (blu `#1F3F66`, testi chiari,
  quattro colori dei campi), raggio, due famiglie di caratteri. Componenti: `.btn` e `.btn.secondary` (`:32-38`),
  `.banner` ok/warn/bad (`:41-44`), `.kv` (`:45-47`), `.display`, fuoco visibile, rispetto di «riduci movimento»
  (`:49`). [V]
- **Caratteri** ospitati nel sito (nessuna chiamata esterna): Big Shoulders per i titoli, Atkinson Hyperlegible Next
  per i testi (`package.json:24-25`, `docs/DESIGN.md:31-37`). Leggibili dal divano: restano adatti. [V]
- **Due tavolozze convivono** [V]: il telefono e gli «Strumenti di prova» usano i token blu; l'hub 3D usa colori chiari
  scritti a mano in `apps/screen/src/screen.css` (`#14263A`, `#FBFAF5`, cielo `#BFE3F2`), non tokenizzati
  (`docs/PRODOTTO.md` §2: il pavimento blu è stato «sostituito» il 03/12). Ogni gioco ha poi il suo CSS
  (`bowling.css` 146 righe, `table-tennis.css` 226).
- **Componenti dello schermo** riusabili: chip dei giocatori con stato (`screen.css:18-23`, `shell.js:92-102`), pannello
  del QR (`screen.css:25-29`), velo di passaggio tra hub e gioco (`screen.css:48-52`). [V]
- **`apps/shared/phone-demo.js`**: telefono animato in solo DOM/CSS con 12 movimenti (`hold`, `tilt-*`, `swing-*`,
  `point-down`, `phone-demo.js:5-6`) e frecce SVG. Serve a mostrare **gesti di movimento**: per le carte non ha uso,
  salvo come idea per un'animazione «inquadra il QR». [V]
- **Asset**: nessuna immagine, nessun file audio. Tutto è disegnato in codice (three.js, SVG in pagina, Web Audio).
  **Non esiste alcuna grafica di carte, tavoli, pedine.** [V]
- **Navigazione dello schermo**: hub 3D con un «impianto» per gioco; frecce, Invio, clic, oppure inclinare il telefono e
  fare un colpo per entrare (`shell.js:73-86`, `hub/tilt-menu.js`); senza WebGL l'hub ripiega su una versione piatta
  (`shell.js:122-125`). Nessun router, nessun URL per gioco (solo `?gioco=<id>` per mostrare i prototipi). [V]
- **Navigazione del telefono**: lineare, senza menu (§3.3).
- **Testi**: italiano scritto direttamente in HTML e JS; nessun dizionario per le traduzioni. Lessico sportivo ovunque
  («centro sportivo», «impianto», «laccio da polso»). [V]

---

## 5. Tecnologie, dipendenze, prove, pubblicazione

- **Linguaggio**: JavaScript puro, moduli ES, niente TypeScript, niente framework UI. Node ≥ 22.12
  (`package.json:7-9`). [V]
- **Dipendenze** (`package.json:19-28`): `three` 0.187, `qrcode-generator`, due pacchetti `@fontsource-variable`; di
  sviluppo `vite` 8 e `ws`. Playwright **non** è nel `package.json`: la prova nel browser lo cerca in un percorso della
  macchina (`tools/e2e/m1-controller.mjs:15-16`). [V]
- **Peso** [V, file in `dist/assets`, non compressi]: `three` 584 kB (caricato a parte), pagina dello schermo 57 kB,
  controller 25 kB, bowling 32 kB, tennis tavolo 73 kB.
- **Prove automatiche** (`node --test`), eseguite oggi [V]:
  - file tracciati da git: **214 prove, 214 verdi**, in 25 file;
  - con golf e pickleball ancora in `test/screen/` (stato a `de825ad`): 316 prove, **315 verdi, 1 rossa**
    (`golf-swing.test.mjs:69`, «mira»). Dal commit `5433252` quelle prove sono in `archivio/sport-incompiuti/test/`,
    fuori dal percorso di `npm test`: la prova rossa resta, ma archiviata.
  - Che cosa coprono: `platform` 65 (movimento), `protocol` 11, `net` 11, `signal` 24, `screen` 202 (di cui ~190 fisica
    e regole degli sport; ~12 su ciclo di vita, scope, hub). **Le prove utili al nuovo concept sono circa 60**
    (protocollo, rete, stanze, framework).
- **Prova nel browser** `npm run e2e` (`tools/e2e/m1-controller.mjs`, 249 righe): schermo + due telefoni simulati in
  Chromium con WebRTC vero; abbinamento, ripresa, ricariche, QR usato. Funziona anche contro il sito pubblicato con
  `BASE=…` [D]. Non eseguita oggi.
- **CI** (`.github/workflows/prove.yml`): a ogni push `npm ci`, `npm run check`, `npm run build`. Nota:
  `npm run check` controlla la sintassi solo dei file in `apps/*/src/*.js`, non delle sottocartelle
  (`package.json:12`). [V]
- **Pubblicazione** [D, `docs/PUBBLICAZIONE.md`]: Cloudflare Workers Builds collegato a GitHub; **ogni push sul branch
  di produzione `claude/vibrant-cerf-nvguw5` pubblica** su `https://simulatorhub.s-porcelli.workers.dev`. Lo script
  `prepare` costruisce `dist/` durante `npm ci`. Non esiste un branch `main`. Nessun ambiente di prova separato.

---

## 6. Criticità tecniche rispetto al nuovo concept

| # | Tema | Oggi | Perché è un problema per carte e giochi da tavolo |
|---|---|---|---|
| C1 | **Stato autorevole** | nella memoria della scheda dello schermo (§1.4) | va bene per Party, ma se la scheda si ricarica la partita è persa; per **Online** (giocatori in case diverse, senza una TV comune) non c'è un host naturale: serve uno stato sul server |
| C2 | **Privacy delle carte** | `phone()` manda a tutti; nessun messaggio privato | il canale per telefono esiste (§3.3) ma va costruito il protocollo. Con lo schermo come host, **tutte le mani stanno nel browser della TV**: accettabile in salotto, non in Online, dove l'host potrebbe leggere le carte degli altri |
| C3 | **Ingresso dal telefono** | solo sensori e gesti | servono azioni toccate (carta, pulsante), affidabili, ordinate, con conferma; il canale `fast` e i 60 Hz sono inutili |
| C4 | **Numero di giocatori** | 4 posti fissi, 12 collegamenti, giochi a 1 | Scopa/Briscola/Burraco: 2–4, va bene; **Tombola**: molti di più. `SEATS` è una costante del protocollo (`signal.js:6`) e i posti si chiamano `p1…p4` |
| C5 | **Identità** | un posto = una chiave in `sessionStorage`; nessun nome | servono nome e avatar, squadre (Burraco e Briscola a coppie), posti a sedere scelti, rientro dopo aver chiuso la scheda |
| C6 | **Sessioni lunghe** | pensato per colpi di pochi secondi | una partita a carte dura 20–60 min con il telefono che si blocca: oggi il posto si può perdere dopo 60 s a stanza piena (`rooms.js:89-97`), la «salute» dipende dai sensori (§3.4), il Wake Lock tiene lo schermo acceso e scarica la batteria |
| C7 | **Nessun backend persistente** | solo stato d'abbinamento, cancellato dopo 30 min | account, profili, classifiche, partite Online, storico: tutto da costruire (D1/KV/Durable Object con storage). La regola attuale «nessun dato personale, anche minorenni» (`CLAUDE.md`) va **ridiscussa** con l'utente prima degli account |
| C8 | **Dipendenza da Internet** | pagine, abbinamento e STUN passano da Cloudflare (§1.5) | il Party «senza Internet» oggi è **impossibile**. Una pagina web non può fare da server: per il gioco senza rete serve **qualcosa di installato o avviato** su un dispositivo di casa (il `dev-server.js` è già quasi questo). È in tensione con la decisione D2/D5 «niente da installare»: **decisione da prendere** |
| C9 | **Reti difficili** | niente TURN, niente ripiego | per le carte il WebRTC non è necessario: bastano messaggi piccoli e rari. Un semplice inoltro via WebSocket attraverso la stanza funzionerebbe su ogni rete [I] |
| C10 | **three.js** | hub e scene dei giochi | un tavolo da carte è 2D: DOM/CSS/SVG bastano, sono più leggibili e accessibili. three.js non serve al nucleo; può restare facoltativo (è già caricato a parte) |
| C11 | **Flusso del telefono** | avviso del laccio → permesso sensori → calibrazione obbligatoria | tutto da togliere: un telefono senza sensori oggi finisce in errore (`controller/main.js:62`) |
| C12 | **Liste chiuse nel protocollo** | `GAMES` e `PHASES` in `peer.js:8-9`, `SPORTS` in `motion-contracts.js:142` | ogni gioco nuovo richiede di toccare il protocollo: da rendere aperto (id validato per forma, non per elenco) |
| C13 | **AI / Solo** | CPU scritte dentro ogni sport (`sim/cpu.js`) | nessuna astrazione «giocatore non umano»; con regole pure (§3.4) l'AI diventa un giocatore come gli altri |
| C14 | **Regole e correttezza** | nessun motore di regole | Burraco e Scacchi hanno regole complesse: servono motori puri con molte prove; è il grosso del lavoro nuovo |
| C15 | **Iniezione di testo** | i giochi usano `innerHTML` con dati interni | con **nomi scelti dai giocatori** ogni testo va inserito con `textContent`/escape (un XSS sullo schermo è già stato corretto una volta, `AGENT_HANDOFF.md:134`) |

Una nota sul WebRTC (C9) [I]: il collegamento diretto è stato scelto per la latenza dei sensori (decine di ms). Per i
giochi a turni la latenza non conta, mentre contano affidabilità e semplicità. Tenere il WebRTC solo per il Party in
rete locale (dove tiene i dati dentro casa) e usare il WebSocket per tutto il resto è una scelta da valutare nella
nuova architettura.

---

## 7. Classificazione dei componenti

Legenda: **CONSERVARE** così com'è · **ADATTARE** (come) · **RIPENSARE** (stesso scopo, progetto nuovo) ·
**ABBANDONARE** (archiviare, non cancellare).

| Componente | Classe | Motivazione concreta |
|---|---|---|
| `services/signal/src/rooms.js` | ADATTARE | logica pura e ben provata (codici monouso, ripresa, limiti). Da cambiare: numero di posti configurabile, niente riciclo del posto a 60 s durante una partita, nome del giocatore, eventuale inoltro dei messaggi di gioco |
| `services/signal/src/worker.js` (Worker + Durable Object) | ADATTARE | struttura giusta (una stanza = un oggetto, ibernazione). Per Online diventa il luogo naturale dello stato autorevole: da estendere, con una nuova migrazione in `wrangler.jsonc` |
| `services/signal/src/dev-server.js` | ADATTARE | base possibile per il «server di casa» del Party senza Internet (oggi solo `127.0.0.1` e HTTP) |
| `packages/protocol/src/signal.js` | ADATTARE | validazione rigorosa da tenere; `SEATS` da rendere variabile |
| `packages/protocol/src/peer.js` | RIPENSARE | restano `hello/welcome`, `ping/pong`, `vis`, `bye` e lo stile dei validatori; spariscono `gc`, `cal`, `fb`, `ph`; entrano stato privato, stato pubblico, azione, conferma |
| `packages/protocol/src/frame.js` | ABBANDONARE | frame binario dei sensori |
| `packages/net/src/signal-client.js` | CONSERVARE | riconnessione e battito generici, provati |
| `packages/net/src/rtc-link.js` | ADATTARE | utile per il Party locale; togliere il canale `fast`; affiancare un trasporto WebSocket con la stessa interfaccia (`sendCtl`/`onCtl`) |
| `packages/net/src/clock.js` | ABBANDONARE | sincronizza l'orologio dei campioni; inutile a turni |
| `packages/net/src/health.js` | RIPENSARE | la presenza deve basarsi sul battito, non sui campioni dei sensori |
| `packages/platform/src/*` (10 moduli, ~1070 righe) | ABBANDONARE | tutto movimento: assi, primitive, calibrazione, registrazioni, tuning. `controller-session.js` è un buon **modello** di macchina a stati da cui ripartire, non codice da riusare |
| `apps/screen/src/framework/lifecycle.js`, `scope.js` | CONSERVARE | puri, provati, senza sport (da valutare solo i nomi degli stati) |
| `apps/screen/src/framework/host.js` | ADATTARE | tenere launch/exit/velo/store; rifare `ctx` (§3.4), togliere la pausa legata ai sensori, cambiare i testi |
| `apps/screen/src/framework/audio.js` | CONSERVARE | suoni sintetizzati senza file: utili per carta giocata, turno, vittoria |
| `apps/screen/src/sports/index.js` (registro) | ADATTARE | stessa idea (manifest + `import()`), campi nuovi; il registro deve servire **anche il telefono** |
| `apps/screen/src/main.js` | RIPENSARE | tenere stanza, QR, posti, riconnessioni (righe 26-144); togliere sensori, latenza, grafici, laboratorio. Oggi è un file unico di 306 righe che mescola tutto |
| `apps/screen/src/shell.js` | ADATTARE | chip dei giocatori, pannello del QR, scelta del gioco con tastiera: da tenere; scelta inclinando il telefono: da togliere |
| `apps/screen/src/hub/hub3d.js`, `tilt-menu.js` | ABBANDONARE | centro sportivo in 3D e menu a inclinazione: fuori tema. Serve un hub nuovo (catalogo di giochi) |
| `apps/controller/` (pagina, `main.js`, `sensors.js`) | RIPENSARE | da tenere: lettura di `#s&k`, `connectSignal`, ripresa, banner di collegamento (`main.js:203-261`), `createWakeLock`. Il resto (laccio, sensori, calibrazione, «la tua linea») va via; serve una pagina che carichi la vista privata del gioco |
| `apps/shared/base.css` | ADATTARE | token, pulsanti, banner, caratteri restano; tavolozza e nomi dei colori dei «campi» da ridisegnare per il nuovo tema; unificare con i colori scritti a mano in `screen.css` |
| `apps/shared/device.js`, `version.js` | CONSERVARE | classe del dispositivo e versione: utili per la diagnostica |
| `apps/shared/games.js` | ADATTARE | stesso ruolo (aspetto dei giochi condiviso), contenuto nuovo |
| `apps/shared/phone-demo.js` | ABBANDONARE | mostra gesti di movimento |
| `apps/screen/src/shared/rng.js` | CONSERVARE | casuale con seme: mescolata ripetibile e provabile (da spostare in un pacchetto comune) |
| `apps/screen/src/shared/loop.js`, `points.js` | ABBANDONARE | fisica a passo fisso e punteggio da racchetta |
| `apps/screen/src/sports/bowling`, `table-tennis` (~3300 righe) | ABBANDONARE | giochi sportivi; restano come riferimento su come un gioco usa il framework |
| golf, pickleball (ora in `archivio/sport-incompiuti/`) | ABBANDONARE | già archiviati con il commit `5433252`, vedi §8.2 |
| `apps/screen/src/sports/prova` | ADATTARE | il «gioco più piccolo» per provare il framework: da riscrivere per il contratto nuovo |
| `apps/screen/src/lab.js`, `lab-plans.js`, `tools/lab/` | ABBANDONARE | laboratorio delle registrazioni dei gesti |
| `tools/e2e/m1-controller.mjs` | ADATTARE | tenere l'impalcatura (server locale, più pagine Chromium, ricariche); riscrivere i passi; aggiungere Playwright alle dipendenze di sviluppo |
| `test/signal`, `test/protocol`, `test/net`, `test/screen/framework`, `core` (rng) | CONSERVARE/ADATTARE | seguono il codice che resta (~60 prove) |
| `test/platform`, `test/screen/*` degli sport, `test/fixtures`, `test/helpers/sim.mjs` | ABBANDONARE | seguono il codice archiviato |
| `wrangler.jsonc`, `vite.config.js`, `.github/workflows/prove.yml`, `apps/public/_headers` | ADATTARE | pipeline funzionante. `_headers`: togliere accelerometro e giroscopio dalla Permissions-Policy; valutare una Content-Security-Policy. `check`: estendere alle sottocartelle |
| `three` (dipendenza) | ABBANDONARE (facoltativa) | non serve a tavoli 2D; si può reintrodurre per un singolo gioco |
| `qrcode-generator`, `@fontsource-variable/*`, `vite`, `ws` | CONSERVARE | |
| `docs/DECISIONI.md`, `VALIDAZIONE.md` (metodo L0–L5) | ADATTARE | il metodo resta valido; le decisioni D2, D3, D5, D7 e la regola sulla privacy vanno riviste con l'utente |
| `docs/DESIGN.md` | RIPENSARE | caratteri e regole di scrittura restano; il concept «palazzetto» no |
| `docs/*_GAME_DESIGN.md`, `MULTISPORT_*`, `MOTION_CONTROLLER_SPEC.md`, `SPORTS_COMPARISON.md`, `PLAYTEST_PROTOCOL.md`, `PRODOTTO.md`, `riferimenti/` | ABBANDONARE | circa 5000 righe sul progetto sportivo: in archivio |
| `CLAUDE.md`, `README.md`, `AGENT_HANDOFF.md` | RIPENSARE | descrivono un altro prodotto (laccio, sensori, iPhone L4, separazione dal tennis) |

Ordine di grandezza [V sui conteggi, I sulla stima]: del codice attuale resta utilizzabile circa **un quinto**
(abbinamento, rete, framework dell'host, token di stile); l'80% è movimento, fisica e 3D.

---

## 8. Rischi e raccomandazioni per la migrazione

### 8.1 Stesso repository o nuovo?

**Raccomandazione: stesso repository, con il codice sportivo congelato e archiviato.** Motivi:

- la parte riusabile (stanze, rete, framework, CI, collegamento a Cloudflare) è qui, con le sue prove e la sua storia;
- il repository è piccolo e ordinato a pacchetti: togliere `packages/platform` e `sports/` è un taglio netto;
- un repository nuovo obbligherebbe a ricollegare Cloudflare e a ricopiare a mano ciò che si tiene.

Contro, da dire con chiarezza: il nome `simulatorhub` (repository, Worker, indirizzo pubblico, chiavi `simhub:*` nel
browser) non descrive più il prodotto, e il 29/11 l'utente ha già scelto una volta un repository nuovo per un cambio
di rotta (decisione D1). **È una decisione dell'utente**; se preferisce un repository nuovo, i file da copiare sono
quelli marcati CONSERVARE/ADATTARE al §7.

### 8.2 Come archiviare il codice sportivo senza cancellarlo

1. **Golf e pickleball**: all'inizio dell'audit erano solo sul disco (non tracciati); il commit `5433252` li ha messi
   al sicuro in `archivio/sport-incompiuti/`. Fatto. Nota: quella cartella sta **nell'albero** del branch di lavoro;
   per coerenza con il punto 3 conviene che finisca anche lei nel tag/branch di archivio.
2. Mettere un **tag** sull'ultimo stato sportivo (es. `sport-v0.4.0`) e un **branch di archivio** (es.
   `archivio/sport`) che non si tocca più: tutto resta recuperabile con un comando.
3. Sul branch di lavoro nuovo, **togliere** dall'albero il codice sportivo (non spostarlo in una cartella `archive/`:
   il codice morto nell'albero confonde le ricerche, le prove e gli agenti) e spostare i documenti sportivi in
   `docs/archivio/sport/` con un indice di una pagina che dice dove trovare il codice (tag e branch).
4. Scrivere in `docs/DECISIONI.md` la decisione del cambio di concept, con data e conseguenze.

### 8.3 Che cosa succede al sito pubblicato

- **Ogni push su `claude/vibrant-cerf-nvguw5` pubblica** [D]. Lavorare alla migrazione su quel branch metterebbe
  online un sito a metà al primo push. Il commit `5433252` è già stato inviato su questo branch [V: locale e `origin`
  coincidono]: non cambia le pagine, ma ha fatto partire una pubblicazione [I]. **Lavorare su un branch nuovo** (per esempio `gaming-hub`): Cloudflare lo tratta
  come anteprima e non tocca la produzione [D, `PUBBLICAZIONE.md:40-41`; da verificare che le anteprime funzionino con
  i Durable Object].
- Finché l'utente non cambia il «branch di produzione» nel pannello di Cloudflare, il sito sportivo resta online
  com'è. Il cambio lo fa l'utente nel pannello; l'agente non ha credenziali.
- Da decidere con l'utente: tenere online il sito sportivo, sostituirlo quando il Gaming Hub è pronto, oppure creare un
  **secondo Worker** con un nome nuovo (nuovo `name` in `wrangler.jsonc` = nuovo indirizzo) e lasciare il vecchio dov'è.
- Se si aggiunge una nuova classe Durable Object (partite, account) serve una nuova voce in `migrations` (`v2`); la
  classe `Room` esistente non va rinominata né tolta senza una migrazione esplicita.

### 8.4 Rischi principali

| # | Rischio | Mitigazione |
|---|---|---|
| R1 | Credere «già validata» la parte riusata: in realtà è provata con **un solo** Android su una Wi-Fi | ripartire da L0/L1 e pianificare presto una prova con 3–4 telefoni veri, di cui almeno un iPhone |
| R2 | Scegliere l'architettura per il Party e scoprire dopo che Online chiede lo stato sul server | decidere subito **dove vive lo stato autorevole**; scrivere le regole come moduli puri che girano identici nel browser, nel Durable Object e in Node |
| R3 | Il Party «senza Internet» contraddice «niente da installare» | chiarire con l'utente: (a) Party sulla Wi-Fi di casa con Internet, (b) piccolo programma/server di casa, (c) rinviare l'offline |
| R4 | Mani private esposte (in Online dall'host; nei log; in un messaggio mandato a tutti per errore) | viste private calcolate da una funzione sola e provata; prova automatica che la vista di un giocatore non contenga mai le carte di un altro |
| R5 | Telefono che si blocca a metà partita e perde il posto | chiave di ripresa in `localStorage` con scadenza, posti mai riciclati durante una partita, rientro con ristato completo |
| R6 | Account e classifiche con utenti minorenni | decisione di prodotto e revisione della privacy **prima** di scrivere codice |
| R7 | Motori di regole (Burraco, Scacchi) sottostimati | un gioco semplice per primo (Briscola o Scopa) per validare tutto il contratto; gli altri dopo |
| R8 | Trascinarsi il lessico e i vincoli sportivi (laccio, calibrazione, `safety` nel manifest, `healthy`) | toglierli nel primo passo della migrazione, non «più avanti» |
| R9 | Il costo di Cloudflare con stato persistente e più traffico non è mai stato verificato (`PUBBLICAZIONE.md:44`) | controllare limiti e prezzi del piano prima di progettare account e partite Online |

### 8.5 Primo passo consigliato

1. Decisioni dell'utente: repository (8.1), sito pubblicato e branch di lavoro (8.3), Party offline (R3), account e
   minori (R6).
2. Tag e branch di archivio; branch di lavoro nuovo.
3. Documento di architettura del Gaming Hub (stato autorevole, protocollo stato/azione, contratto del gioco, pagina
   del telefono) **prima** di toccare il codice.
4. Un gioco minimo a due telefoni (anche solo «pesca una carta e mostrala») che attraversi tutta la catena: stanza →
   due telefoni → mano privata su ciascuno → tavolo sulla TV → ricarica di schermo e telefono senza perdere la partita.
