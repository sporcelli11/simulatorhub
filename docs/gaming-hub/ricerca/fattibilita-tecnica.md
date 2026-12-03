# Gaming Hub · fattibilità tecnica (ricerca del 3 dicembre 2026)

Concept: giochi di carte e da tavolo sul web. Una TV/monitor mostra il **tavolo condiviso**, ogni smartphone (Android e
iPhone, dal browser) mostra la **mano privata**. Tre modalità: **Party** (stessa stanza), **Online**, **Solo/AI**.
Punto di partenza: web app statica in JS puro + Vite su Cloudflare Workers, accoppiamento telefono↔schermo via QR.

## 0. Come leggere questo documento

Ogni affermazione porta una di queste etichette:

- **[V] VERIFICATO**: letto oggi (03/12/2026) sulla fonte ufficiale citata.
- **[I] IPOTESI**: conoscenza consolidata o deduzione tecnica **non riletta oggi** su fonte ufficiale, oppure fonte non
  ufficiale. Da confermare prima di costruirci sopra.
- **[D] DA PROVARE SU DISPOSITIVO**: nessun documento può rispondere; serve la prova reale (elenco al §8).

Nulla di quanto segue è stato provato su dispositivi: questo è uno studio su documenti. Prezzi in USD, come pubblicati.

Sintesi in tre righe:

1. Il **percorso principale per la TV è una pagina web aperta su uno schermo** (computer in HDMI, browser della TV, stick)
   raggiunta con un **codice breve**; **Google Cast è un'ottima scorciatoia solo per Android e Chrome desktop**: da
   iPhone, sul web, non si può avviare.
2. **«Senza Internet» da pagina web pura non è promettibile** in modo affidabile. Promettibile: «Internet serve per
   entrare; la partita non si interrompe per una caduta breve». L'offline totale richiede un piccolo programma host.
3. **Un solo motore di regole** (funzioni pure) che gira in un Durable Object (online), nel browser del tavolo (party) e
   nel browser singolo (solo). Le classifiche esistono solo dove il server è l'arbitro.

---

## A. Portare il tavolo sulla TV

### A.1 Google Cast da web app

**Mittente (Web Sender SDK)**

- [V] «The Web Sender SDK is supported on Cast-supported web browsers on Mac, Windows, Linux, ChromeOS, and Android
  devices.» e «Casting is not supported on the iOS Chrome browser.» La pagina del mittente deve essere in HTTPS.
  Fonte: https://developers.google.com/cast/docs/web_sender
- [V] La documentazione **non cita Edge** fra i browser supportati. [I] Edge desktop, essendo Chromium, in pratica
  espone il Cast, ma non è una piattaforma dichiarata: non va promessa. [D] da provare.
- [I] **Safari (iOS e macOS) e Firefox non hanno l'SDK Cast**; su iOS tutti i browser hanno storicamente lo stesso
  limite. Su iPhone il Cast esiste solo dentro app native (SDK iOS). Conseguenza: **in una serata con soli iPhone nessuno
  può avviare il Cast dalla pagina web**.

**Ricevitore (Custom Web Receiver)**

- [V] Il ricevitore è una app HTML5/JS ospitata da noi; il «Default Media Receiver» e lo «Styled Media Receiver» sono
  solo per audio/video e non sono personalizzabili nella logica: per mostrare contenuto non multimediale serve il
  **Custom Web Receiver**. Fonte: https://developers.google.com/cast/docs/web_receiver
- [V] Registrazione nella Google Cast SDK Developer Console: **5 USD una tantum**, non rimborsabili. Si indica l'URL del
  ricevitore; in sviluppo può essere HTTP, **pubblicato deve essere HTTPS**. Finché non è pubblicato funziona solo sui
  dispositivi di prova registrati per numero di serie (attesa di ~15 minuti e riavvio del dispositivo). Dopo la
  pubblicazione è disponibile su tutti i dispositivi Cast. Fonte: https://developers.google.com/cast/docs/registration
- [V] Messaggi personalizzati mittente↔ricevitore su namespace `urn:x-cast:…`, con limite di **64 kB** per messaggio.
  Fonte: https://developers.google.com/cast/docs/web_receiver/core_features
- [V] Esistono `maxInactivity` (secondi senza contatto con i mittenti prima di `SENDER_DISCONNECTED`; Google raccomanda
  di non toccarlo in produzione) e `disableIdleTimeout` («prevents the receiver from being closed when it becomes idle
  after active playback stops»). Fonti: pagina sopra e
  https://developers.google.com/cast/docs/reference/web_receiver/cast.framework.CastReceiverOptions
- [I] Segnalazioni di sviluppatori (non ufficiali) parlano di chiusura del ricevitore dopo **circa 5 minuti con il player
  in stato IDLE**, e di casi in cui `disableIdleTimeout` non basta per app senza riproduzione multimediale
  (https://issuetracker.google.com/issues/282046056). Per un tavolo da gioco, che non riproduce media, è **il rischio
  numero uno del Cast**. [D] da misurare: una partita di 40 minuti senza media sopravvive?
- [I] Il ricevitore è una pagina Chromium: `WebSocket` verso il nostro server funziona come in qualunque pagina; quindi
  il ricevitore può **collegarsi direttamente alla stanza** (Durable Object) e usare il canale Cast solo per ricevere il
  codice stanza. Così anche gli iPhone, che non possono «castare», partecipano alla stessa stanza via Internet.
  WebRTC DataChannel nel ricevitore: non documentato da Google. [D]
- [I] Limiti hardware: i Chromecast a chiavetta (1ª–3ª generazione, Audio) hanno CPU e memoria molto ridotte e un
  Chromium non recente; niente WebGL pesante, animazioni CSS sobrie, immagini leggere. Un tavolo di carte in DOM/Canvas
  2D è compatibile in linea di principio. [D] fluidità reale.
- [I] La vecchia «Game Manager API» del Cast è stata dismessa da anni: non esiste più un'API Cast dedicata ai giochi, si
  usano i messaggi personalizzati.
- [V] La documentazione Cast è mantenuta (rilasci Web Receiver e SDK datati luglio e ottobre 2026 nelle note di
  rilascio, lette dal riassunto dei risultati di ricerca; indirizzo da confermare).
  Fonte: https://developers.google.com/cast/docs/release-notes

**Google TV Streamer, Chromecast con Google TV, TV con «Chromecast built-in / Google Cast»**

- [V] Google distingue Web Receiver (HTML5) e Android TV Receiver (app nativa con «Cast Connect»); chiede «almeno» un Web
  Receiver. Fonte: https://developers.google.com/cast/docs/android_tv
- [I] Sui dispositivi Android TV / Google TV (Streamer, Chromecast con Google TV, TV Sony/TCL/Hisense/Philips) il Web
  Receiver gira dentro il ricevitore Cast di sistema, con hardware migliore delle vecchie chiavette. Le TV non Android
  con Cast integrato (alcune Vizio, LG recenti, Samsung recenti in alcuni mercati) hanno implementazioni proprie.
  [D] ognuna va provata: è dove si rompono i ricevitori personalizzati non multimediali.
- [I] Il ricevitore viene **scaricato da Internet dal dispositivo Cast**: il Cast non funziona senza Internet.

**Giudizio**: utile (un tocco e il tavolo è in TV, nessun codice da digitare), costo d'ingresso minimo (5 USD), ma
copre solo chi ha un dispositivo Cast **e** un mittente Android/Chrome desktop, con rischio di timeout. **Fase 2,
come scorciatoia, mai come unico percorso.**

### A.2 Presentation API e Remote Playback API

- [V] Presentation API: «Limited availability», non Baseline, sperimentale, solo in contesto sicuro. Prevede la modalità
  «2-UA» (la pagina ricevente gira sul dispositivo) e «1-UA» (la pagina gira nel mittente e viene trasmessa come video).
  Fonte: https://developer.mozilla.org/en-US/docs/Web/API/Presentation_API · specifica:
  https://www.w3.org/TR/presentation-api/
- [I] In pratica è implementata solo in Chromium (Chrome desktop e Android), dove di fatto passa dal Cast e spesso in
  modalità 1-UA (la scheda viene codificata come video: latenza, e il dispositivo mittente deve restare acceso con la
  pagina attiva). Safari e Firefox: no. Tabella: https://caniuse.com/presentation-api
- [V] Remote Playback API: riguarda **solo elementi `<video>`/`<audio>`**; anch'essa «Limited availability».
  Fonte: https://developer.mozilla.org/en-US/docs/Web/API/Remote_Playback_API · https://www.w3.org/TR/remote-playback/

**Giudizio**: nessun vantaggio rispetto al Cast SDK, stessa copertura (o peggiore). **Da non usare.**

### A.3 AirPlay

- [V] MDN segnala che Safari iOS ha API proprie legate ad AirPlay, distinte, riferite agli elementi multimediali.
- [I] Dal web AirPlay è raggiungibile **solo per un elemento video/audio** (selettore `webkitShowPlaybackTargetPicker`,
  Remote Playback in Safari): non esiste un modo per mandare una **pagina** su Apple TV. Trucchi tipo «canvas → flusso
  video → AirPlay» non sono affidabili (AirPlay vuole una sorgente con URL, non un `MediaStream`). L'alternativa è il
  **mirroring di sistema** (Duplica schermo), che non è controllabile dalla pagina.
  Riferimento: https://developer.apple.com/documentation/webkitjs/adding_an_airplay_button_to_your_safari_media_controls

**Giudizio**: **non è un percorso**. Su Apple TV non c'è nemmeno un browser. Chi ha solo Apple TV usa il mirroring
da un iPad/Mac dedicato (A.4) oppure un computer in HDMI.

### A.4 Mirroring dello schermo (Android «Trasmetti schermo», AirPlay, Miracast)

- [I] Funziona con qualunque pagina perché è il sistema operativo a duplicare lo schermo. Limiti:
  - il dispositivo che duplica **mostra in TV tutto ciò che ha sullo schermo**: non può essere anche il telefono con la
    mano privata. Serve **un dispositivo in più** dedicato al tavolo (un vecchio tablet, il portatile);
  - latenza 100–300 ms (irrilevante per le carte), consumo di batteria, lo schermo deve restare acceso, le notifiche
    possono comparire in TV;
  - Miracast: supporto disomogeneo (assente sui Pixel e sui dispositivi Apple); AirPlay richiede Apple TV o TV
    compatibili AirPlay 2.
- **Giudizio**: è un **fallback legittimo e a costo zero per noi** («apri il tavolo su un tablet e duplicalo»), da
  documentare nella guida, non da integrare.

### A.5 Browser della smart TV

Versioni del motore, dalle tabelle ufficiali:

| Anno TV | Samsung Tizen [V] | LG webOS [V] |
|---|---|---|
| 2026 | Tizen 10 · Chromium M130 | webOS 26 · Chromium 132 |
| 2025 | Tizen 9 · M120 | webOS 25 · Chromium 120 |
| 2024 | Tizen 8 · M108 | webOS 24 · Chromium 108 |
| 2023 | Tizen 7 · M94 | webOS 23 · Chromium 94 |
| 2022 | Tizen 6.5 · M85 | webOS 22 · Chromium 87 |
| 2021 | Tizen 6 · M76 | webOS 6 · Chromium 79 |
| 2020 | Tizen 5.5 · M69 | webOS 5 · Chromium 68 |
| 2018–19 | Tizen 5 · M63 (2019) | webOS 4 · Chromium 53 |

Fonti: https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html ·
https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine

- [I] **Attenzione**: le tabelle descrivono il motore delle **app web** della piattaforma; il **browser** preinstallato
  («Internet» di Samsung, «Web Browser» di LG) di norma usa lo stesso motore o uno vicino, ma non è garantito. [D]
- [I] Che cosa regge un motore del genere: i moduli ES nativi richiedono Chromium ≥ 61, `async/await` ≥ 55, WebSocket
  ovunque. Con una build Vite con destinazione prudente (es. `chrome69`, niente `import` dinamici esotici, niente
  funzioni CSS recentissime, `@container` solo da Chromium 105) **le TV dal 2020–2021 in poi sono realistiche**; le TV
  2018–2019 di LG (Chromium 53) no senza una build «legacy» apposita. Le TV non ricevono aggiornamenti del motore:
  resta quello dell'anno di fabbricazione.
- [I] WebRTC nei browser TV: presente in modo disomogeneo e poco documentato. **Il tavolo non deve dipendere da WebRTC**:
  solo WebSocket.
- [I] **Android TV / Google TV non hanno un browser di serie** e Chrome non è nel loro Play Store; l'utente dovrebbe
  installare un browser di terzi. Su questi dispositivi la strada è il Cast (A.1) o un'app involucro (A.7).
- [I] **Fire TV**: il browser **Amazon Silk** è Chromium e aggiornato regolarmente («built on the Chromium Project, and
  is consistently updated», https://docs.aws.amazon.com/silk/latest/developerguide/what-is-silk.html), preinstallato o
  proposto da Amazon: è **la migliore TV-stick per una web app**. Versione attuale e WebRTC: [D].
- [I] Prestazioni: CPU deboli, poca memoria, schede che vengono scaricate; salvaschermo e spegnimento automatico della
  TV dopo inattività (il telecomando non viene toccato per un'ora). Screen Wake Lock sui browser TV: [D].

**Input col telecomando.** Il tavolo deve essere **passivo**: nessuna interazione necessaria sulla TV dopo l'ingresso.
I browser TV offrono un puntatore virtuale mosso con le frecce (lento) e la tastiera a schermo (penosa). Regole:
pagina `/tv` senza login, senza banner che richiedano clic, tutto il controllo dai telefoni (anche «inizia partita»,
«impostazioni», «schermo intero»).

**Come arrivare all'URL** (modello YouTube `youtube.com/activate`, Jackbox `jackbox.tv`):

1. sulla TV si digita un indirizzo **cortissimo** (dominio breve + `/tv`): è l'unica digitazione col telecomando;
2. la pagina `/tv` **crea da sola la stanza** e mostra a tutto schermo un **QR + codice di 4–5 lettere**;
3. i telefoni inquadrano il QR (o vanno sul sito e digitano il codice): nessun testo da scrivere sulla TV.

In alternativa, flusso inverso (stanza creata dal telefono, sulla TV si digita il codice): utile come riserva, ma
obbliga a usare la tastiera della TV. Un dominio corto e senza trattini è un requisito di prodotto, non un dettaglio.

### A.6 Computer o tablet in HDMI, console, stick

- **Computer portatile in HDMI** (o monitor): [I] è **il percorso più affidabile in assoluto**: browser moderno,
  aggiornato, schermo intero con F11, nessun limite. È già il modello d'uso di SimulatorHub. Svantaggio: bisogna avere
  un cavo e la voglia di collegarlo.
- **Tablet/telefono con adattatore HDMI (USB-C DisplayPort, Lightning AV)**: [I] è mirroring via cavo, valgono i
  limiti di A.4; molti Android economici non hanno l'uscita video su USB-C. [D]
- **Xbox (Edge)**: [I] Edge su Xbox One/Series è Chromium aggiornato insieme alla console, con WebSocket e WebRTC; input
  da controller con cursore. Buon candidato «TV» per chi ha la console. [D]
- **PlayStation 5 / Switch**: [I] nessun browser accessibile all'utente in modo normale. Non contare.
- **Apple TV**: [I] nessun browser. Solo mirroring AirPlay.
- **Fire TV Stick**: Silk (A.5). **Chromecast/Google TV**: Cast (A.1).

### A.7 App TV dedicate come involucri della pagina

| Piattaforma | Che cos'è | Costi e attrito [I] |
|---|---|---|
| Android TV / Google TV | APK con WebView (o TWA) che apre `/tv` | Account Play 25 USD una tantum; requisiti TV (banner, navigazione D-pad), revisione |
| Fire TV | Stesso APK, Amazon Appstore | Account gratuito; revisione Amazon |
| Samsung Tizen | App web `.wgt` (è già HTML) | Account venditore gratuito; **revisione lunga e severa**, per mercato |
| LG webOS | App web `.ipk` (è già HTML) | Account gratuito; revisione LG |
| Apple tvOS | Nessuna WebView su tvOS | Richiederebbe un'app nativa vera: **escluso** |

Benefici: icona nella home della TV, niente URL da digitare, schermo sempre acceso, possibilità (Android TV/Fire TV) di
**ospitare anche un server locale** per l'offline (§B). Costi: quattro negozi, quattro revisioni, aggiornamenti, e
contraddice «niente app native» finché una misura non dimostra il limite del web (porta di decisione in
`docs/DECISIONI.md`). **Solo come evoluzione**, e partendo da Android TV + Fire TV (un solo APK).

### A.8 Raccomandazione: percorso principale e catena di fallback

Il rilevamento è automatico dove possibile; la scelta finale è sempre dell'utente, con una schermata «Dove vuoi
vedere il tavolo?».

1. **Schermo con browser** (principale): computer in HDMI, browser della TV (Samsung/LG ≥ 2021), Silk su Fire TV, Edge
   su Xbox → `sito/tv` → QR + codice. Funziona con Android **e** iPhone. Unico requisito lato TV: WebSocket.
2. **Google Cast** (scorciatoia, fase 2): pulsante «Trasmetti» visibile **solo** se l'SDK è disponibile (Chrome
   Android/desktop). Il ricevitore si collega da solo alla stanza; gli iPhone entrano col QR mostrato in TV.
3. **Mirroring** (documentato, non integrato): tavolo aperto su un dispositivo in più, duplicato su TV con
   AirPlay/Trasmetti schermo/cavo.
4. **Nessuna TV → tavolo al centro**: un tablet o un telefono appoggiato sul tavolo apre `/tv` (stessa identica pagina,
   layout adattato, orientabile verso i giocatori). Nessun codice in più da scrivere: è il caso 1 con uno schermo
   piccolo. Richiede Screen Wake Lock per non spegnersi ([I] disponibile su Chrome e Safari ≥ 16.4,
   https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API; [D]).
5. **Un solo dispositivo passato di mano (pass-and-play)**: per i giochi **senza informazione privata** (dama, scacchi,
   forza quattro, giochi di dadi, tris evoluti…) tavolo e comandi sullo stesso schermo. Per i giochi con mano privata è
   possibile solo con la schermata «passa il telefono a X · tocca per scoprire», lenta e scomoda: da offrire solo per
   giochi a turni lunghi, non per briscola/scopa. È anche la base naturale della modalità Solo.

Implicazione architetturale: **`/tv` è solo una vista** («tavolo») dello stato della stanza; la stessa vista serve i
casi 1, 2 (dentro il ricevitore Cast), 3, 4. Nessun codice specifico per piattaforma oltre al piccolo mittente Cast.

---

## B. Party senza Internet su Wi-Fi locale, dal web

### B.1 Vincoli reali

- **Una pagina web non può aprire una porta in ascolto**: [I] non esiste alcuna API web per fare da server
  (Direct Sockets è riservata alle Isolated Web App di Chromium, non al web aperto). Due pagine si parlano solo
  attraverso un server oppure via WebRTC.
- **Contesto sicuro (HTTPS)**: [I] è richiesto per service worker, sensori, Wake Lock, `getUserMedia` (la fotocamera
  per leggere un QR **dentro** la pagina), Web Bluetooth/NFC. **Non** è richiesto per WebSocket semplice né, nei browser
  attuali, per `RTCPeerConnection` con soli canali dati. https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts
- **PWA installata**: [I] offline carica l'app (service worker), ma **non ha modo di scoprire altri dispositivi**: niente
  mDNS/Bonjour, niente broadcast UDP, niente scansione della rete dal web.
- **Contenuto misto**: [I] una pagina HTTPS non può aprire `ws://192.168.x.x` (bloccato). Chrome prevede un'eccezione
  legata al nuovo permesso di rete locale (sotto); Safari no.
- **Local Network Access di Chrome (stato 2026)**:
  - [V] sostituisce Private Network Access (accantonata). Le richieste da un sito pubblico verso indirizzi privati
    (RFC 1918, link-local, `.local`) o loopback richiedono un **permesso con richiesta all'utente**, solo da contesto
    sicuro; la richiesta di permesso è partita con **Chrome 142**. Con il permesso, le richieste verso IP privati
    letterali o `.local` sono **esentate dal blocco del contenuto misto**.
    Fonte: https://developer.chrome.com/blog/local-network-access
  - [V] 2026: permesso diviso in `local-network` e `loopback-network` (intent dell'8/1/2026, obiettivo Chrome 145);
    estensione ai **WebSocket** (intent del 19/2/2026) e a **WebTransport** (obiettivo ~147). Fonti:
    https://groups.google.com/a/chromium.org/g/blink-dev/c/Zl3P6NHhMBw ·
    https://groups.google.com/a/chromium.org/g/blink-dev/c/O6GMKt44Ups ·
    https://groups.google.com/a/chromium.org/g/blink-dev/c/OuQArRDHoBg ·
    guida: https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access
  - [V] per **WebRTC** esiste un «Intent to Prototype» (maggio 2025,
    https://groups.google.com/a/chromium.org/g/blink-dev/c/CDy8LAs-DoA); **non ho trovato un «Intent to Ship»**.
    [I] È ragionevole aspettarsi che nel 2027 anche le connessioni WebRTC verso la LAN mostrino la richiesta di
    permesso in Chrome. Da progettare come possibile: una schermata che spiega «consenti l'accesso alla rete locale».
  - [I] Safari e Firefox hanno politiche proprie (Firefox sta introducendo restrizioni analoghe); iOS ha inoltre il
    permesso di sistema «Rete locale» per le app (i browser di terzi lo chiedono). [D]
- **WebRTC senza server**:
  - [I] La connessione richiede lo scambio di offerta e risposta (SDP). Senza server di segnalazione lo scambio va
    fatto a mano: **QR in due passaggi** (A mostra l'offerta, B la legge e mostra la risposta, A legge la risposta).
    Ogni coppia di dispositivi richiede due scansioni, e il dispositivo «tavolo» deve avere una fotocamera: **una TV
    non può leggere il QR di risposta**. Con 4 telefoni: 8 scansioni, entro la scadenza dei candidati ICE.
  - [I] Sulla stessa LAN bastano i candidati «host»: STUN non serve. Ma i browser nascondono l'IP privato dietro nomi
    **mDNS** (`uuid.local`) (bozza IETF: https://datatracker.ietf.org/doc/html/draft-ietf-mmusic-mdns-ice-candidates).
    L'altro capo deve risolvere quel nome via mDNS: funziona su una LAN domestica semplice, **fallisce** con reti mesh
    mal configurate, VLAN, reti ospiti, e ci sono segnalazioni storiche di problemi fra browser diversi
    (https://bugzilla.mozilla.org/show_bug.cgi?id=1698141). Safari espone solo candidati mDNS salvo permesso a
    fotocamera/microfono. Android come risolutore mDNS: storicamente il punto debole. [D] matrice completa.
  - [I] **Isolamento dei client** (AP isolation): reti ospiti, Wi-Fi di hotel/locali, alcuni hotspot bloccano il
    traffico fra dispositivi. Lì il P2P in LAN è impossibile e serve un relay (TURN) su Internet.
  - [I] L'SDP compresso (solo canale dati, un candidato) entra in un QR, ma denso: lettura difficile da schermo a
    schermo. Leggere il QR **dentro la pagina** richiede fotocamera → HTTPS → pagina caricata dalla PWA in cache.
- **WebTransport**: [V] ora in Safari 26.4 (24/3/2026) oltre che Chrome/Firefox
  (https://webkit.org/?p=17862 «WebKit Features for Safari 26.4» · https://caniuse.com/webtransport). [I] È
  client→server su HTTP/3 con certificato: **non aiuta** il caso locale (in Chrome `serverCertificateHashes` permette
  certificati autofirmati di breve durata, ma serve comunque un server e non è disponibile ovunque).
- **Web Bluetooth / Web NFC**: [I] **non supportati su iOS** (nessun browser) e in Safari; Web Bluetooth solo Chromium
  (desktop e Android), Web NFC solo Chrome Android. Inoltre Web Bluetooth fa solo da «centrale»: due telefoni non
  possono parlarsi. https://caniuse.com/web-bluetooth · https://caniuse.com/webnfc · bug WebKit chiuso «WONTFIX»:
  https://bugs.webkit.org/show_bug.cgi?id=101034
- **Wi-Fi Direct, Nearby Connections, Multipeer Connectivity**: [I] solo app native. Inaccessibili dal web.

### B.2 Le opzioni

| # | Opzione | Internet | Funziona con iPhone | Complessità | Giudizio |
|---|---|---|---|---|---|
| 1 | Segnalazione su Internet + dati | All'ingresso e alle riconnessioni | Sì | Media | **Fase 1** (variante 1a) |
| 2 | Doppio QR senza server | Mai (app già in cache) | Sì ma fragile | Alta, UX pesante | Solo esperimento |
| 3 | Programma host locale | Mai | Sì (via `http://IP`) | Alta (un'app in più) | **Fase 3**, offline totale |
| 4 | Hotspot del telefono | Dipende (dati mobili o opz. 3) | Sì | Nessuna per noi | Guida d'uso, non funzione |
| 5 | «Internet minimo» | Sì, pochi kB | Sì | Bassa | **Fase 1**, è la base |

**Opzione 1 · segnalazione su Internet.** Due varianti:

- **1a · tutto via server (stella sul Durable Object).** Il tavolo e i telefoni tengono un WebSocket verso la stanza.
  Traffico minuscolo (una partita a carte = poche centinaia di messaggi da < 1 kB: **meno di 1 MB**), funziona con AP
  isolation, reti ospiti, TV senza WebRTC, dati mobili. Non sopravvive a una caduta **lunga** di Internet, ma con uno
  stato persistente e la riconnessione automatica **la partita riprende dal punto esatto** quando la rete torna.
- **1b · segnalazione via server, dati P2P in LAN (WebRTC DataChannel a stella verso il tavolo).** Internet serve per
  entrare; dopo, i messaggi viaggiano in LAN e **la partita continua anche se Internet cade**. Limiti onesti: chi
  **ricarica la pagina o entra dopo** ha di nuovo bisogno di Internet (segnalazione); il tavolo deve supportare WebRTC
  (TV: [D]); mDNS e AP isolation possono impedire la connessione → serve comunque il ripiego 1a; due trasporti da
  mantenere e provare; il tavolo diventa l'arbitro (va bene: è una partita informale).

  Raccomandazione: **partire con 1a**, progettando il trasporto come interfaccia sostituibile; aggiungere 1b in fase 2
  come «doppio binario» (P2P quando riesce, server altrimenti) solo se le prove a casa dell'utente mostrano che le
  cadute di Internet sono un problema reale.

**Opzione 2 · doppio QR.** Tecnicamente possibile (PWA già in cache su tutti i dispositivi, tavolo su tablet/portatile
con fotocamera, due scansioni per giocatore). Non è promettibile: non funziona con una TV come tavolo, dipende da mDNS,
richiede che **tutti** abbiano già aperto il sito almeno una volta con Internet, ed è faticoso. Al massimo una funzione
«avanzata» nascosta.

**Opzione 3 · programma host locale** (desktop Windows/macOS, oppure app Android/Android TV/Fire TV): contiene un piccolo
server HTTP+WebSocket, i file dell'app e il motore di regole; mostra il tavolo e un QR con il proprio indirizzo.

- Il problema dei **certificati**: i browser non accettano HTTPS su un IP privato senza un certificato valido.
  - *Soluzione nota (Plex)*: dominio pubblico con DNS «jolly» che risolve a IP privati (`192-168-1-20.xyz.dominio`)
    e certificato valido per `*.xyz.dominio` distribuito al programma
    (https://words.filippo.io/how-plex-is-doing-https-for-all-its-users/ ·
    https://support.plex.tv/articles/206225077-how-to-use-secure-server-connections/). Rischi [I]: la **chiave privata
    sta sul dispositivo dell'utente** (estraibile → revoca; i certificati vanno emessi per singola installazione, con
    un servizio nostro che parla con l'autorità di certificazione: infrastruttura non banale); molti router bloccano le
    risposte DNS con IP privati (**protezione dal DNS rebinding**: problema documentato dagli utenti Plex); soprattutto
    **la risoluzione DNS richiede Internet**: senza Internet il nome non si risolve, quindi **questa soluzione non dà
    l'offline totale**. Serve solo a «LAN veloce con Internet presente».
  - *Soluzione semplice, raccomandata per l'offline*: il programma host serve tutto in **HTTP semplice**
    (`http://192.168.1.20:8080`), il telefono ci arriva dal QR con la fotocamera di sistema. Per un gioco di carte
    **non serve nulla che richieda il contesto sicuro**: WebSocket semplice e DOM. Si perdono: service worker (inutile,
    i file arrivano dalla LAN), Wake Lock ([D] sui telefoni lo schermo si spegne: ripiego con un video muto in ciclo,
    tecnica nota ma fragile), installazione come PWA, sensori (non servono alle carte, servirebbero ai giochi di
    movimento di SimulatorHub). Rischi [I]: avviso «Non sicuro» nella barra; Chrome sta attivando «Usa sempre
    connessioni sicure» per impostazione predefinita (annunciato per Chrome 154, ottobre 2026) con **esenzione per i
    siti privati/IP locali** nella variante predefinita. [D] verificare l'avviso reale su Chrome e Safari aggiornati.
    Fonte da rileggere: https://security.googleblog.com/2025/10/https-by-default.html
  - Firewall di Windows (richiesta di consenso al primo avvio), scelta dell'interfaccia di rete giusta, porta occupata.
- Costo: è un secondo prodotto da distribuire e aggiornare, e contraddice «niente app native». Ha senso **solo** come
  evoluzione, giustificata dalla domanda reale di offline totale (casa in montagna, campeggio, barca).

**Opzione 4 · hotspot del telefono.** Crea una LAN anche senza Wi-Fi di casa. Con dati mobili attivi è semplicemente
«Internet minimo» (opzione 5/1a) e **funziona già**: il consumo è irrisorio. Senza dati mobili non c'è Internet e si
ricade nelle opzioni 2 o 3. [D] isolamento dei client sugli hotspot Android e iOS; numero massimo di dispositivi
collegati (spesso 5–10).

**Opzione 5 · «Internet minimo».** Rendere l'app così leggera e tollerante che basti una connessione scarsa:
app in cache (service worker) così a ogni partita viaggiano solo i messaggi; stato persistente lato server;
riconnessione con ripresa; nessun contenuto caricato durante la partita. È la base di tutto e costa poco.

### B.3 Che cosa si può promettere: definizione per fasi

- **Fase 1 · «Internet serve, pochissimo».** *Promessa*: «Funziona sulla Wi-Fi di casa o con l'hotspot del telefono.
  Consuma meno di una foto. Se Internet cade per qualche secondo o minuto, la partita si ferma e riprende da sola
  dove eravate.» *Non promettere*: gioco senza Internet.
- **Fase 2 · «Internet serve solo per entrare»** (se le prove lo giustificano). *Promessa*: «Una volta che tutti sono
  al tavolo, la partita continua anche se Internet cade, sulla stessa Wi-Fi. Per entrare o rientrare serve Internet.»
  *Condizioni dichiarate*: tavolo su computer/tablet con browser recente; rete di casa normale (non rete ospiti).
- **Fase 3 · «Offline totale con l'app host».** *Promessa*: «Installa il programma Gaming Hub sul computer (o sulla
  TV Android): i telefoni si collegano inquadrando il QR, senza Internet e senza installare nulla.»
- **Sempre vero, da subito**: Solo/AI e pass-and-play funzionano **offline** dopo la prima visita (PWA, §E).

---

## C. Online e stato autorevole

### C.1 Cloudflare: un Durable Object per tavolo

- [V] **Durable Objects con WebSocket Hibernation**: i client restano collegati mentre l'oggetto «dorme»; all'arrivo di
  un messaggio l'oggetto viene ricreato (si riesegue il costruttore) e chiama `webSocketMessage`/`webSocketClose`. La
  memoria si azzera a ogni ibernazione: lo stato va nello storage; per connessione si possono allegare fino a
  **16.384 byte** (`serializeAttachment`). Ping/pong automatici senza risvegliare l'oggetto
  (`setWebSocketAutoResponse`). Allarmi, `setTimeout` e richieste in corso impediscono l'ibernazione.
  Fonte: https://developers.cloudflare.com/durable-objects/best-practices/websockets/
- [V] **Limiti** (oggetti con SQLite): 10 GB per oggetto; CPU 30 s per richiesta (configurabile fino a 5 min);
  messaggi WebSocket fino a 32 MiB; numero di oggetti illimitato; account gratuito 5 GB totali.
  Fonte: https://developers.cloudflare.com/durable-objects/platform/limits/
- [V] **Prezzi Durable Objects**. Fonte: https://developers.cloudflare.com/durable-objects/platform/pricing/

  | Voce | Piano gratuito (al giorno) | Workers Paid (al mese) |
  |---|---|---|
  | Richieste (HTTP, RPC, messaggi WS, allarmi) | 100.000 | 1 milione incluso, poi 0,15 $/milione |
  | Durata (128 MB fissi per oggetto sveglio) | 13.000 GB-s | 400.000 GB-s inclusi, poi 12,50 $/milione GB-s |
  | Righe SQLite lette | 5 milioni | 25 miliardi incluse, poi 0,001 $/milione |
  | Righe SQLite scritte | 100.000 | 50 milioni incluse, poi 1,00 $/milione |
  | Dati SQLite | 5 GB in totale | 5 GB-mese inclusi, poi 0,20 $/GB-mese |

  Messaggi WebSocket **in ingresso** fatturati **20:1** (100 messaggi = 5 richieste); in uscita gratuiti; apertura della
  connessione = 1 richiesta; un oggetto ibernato non accumula durata; ogni `setAlarm()` = 1 riga scritta.
- [V] **Workers**: gratuito 100.000 richieste/giorno e **10 ms di CPU per richiesta**; Paid **5 $/mese minimo**, 10
  milioni di richieste e 30 milioni di ms CPU inclusi; richieste agli asset statici **gratuite e illimitate**.
  Fonti: https://developers.cloudflare.com/workers/platform/limits/ · https://developers.cloudflare.com/workers/platform/pricing/
- [V] **D1**: gratuito 5 milioni di righe lette/giorno, 100.000 scritte/giorno, 5 GB, 10 database; Paid 25 miliardi
  lette e 50 milioni scritte incluse al mese, 0,75 $/GB-mese oltre 5 GB.
  Fonte: https://developers.cloudflare.com/d1/platform/pricing/
- [V] **KV**: gratuito 100.000 letture/giorno e **1.000 scritture/giorno**; Paid 10 milioni di letture e 1 milione di
  scritture al mese. (stessa pagina dei prezzi Workers)

**Stima** [I], calcolata sui prezzi sopra. Una partita a 4 da 20 minuti: 5 connessioni (4 telefoni + tavolo), ~400
messaggi in ingresso = 20 richieste + 5 aperture → **~25 richieste fatturate**; ~500 righe scritte (log azioni +
stato); oggetto sveglio forse 5 minuti effettivi = 300 s × 0,128 GB = **~38 GB-s**.

- Piano gratuito: il limite che arriva prima è la durata o le righe scritte: **~200–300 partite al giorno** (13.000 /
  38 ≈ 340; 100.000 / 500 = 200). Più che sufficiente per sviluppo, prove a casa e primi utenti.
- Workers Paid (5 $/mese): 400.000 GB-s ≈ **10.000 partite/mese incluse**; oltre, ~0,0005 $ a partita. Il costo
  è dominato dalla durata: **non tenere l'oggetto sveglio** (niente `setInterval`, timer di turno con gli **allarmi**).

**Latenza** [I]: l'oggetto nasce nel data center vicino a chi lo crea e lì resta; giocatori italiani fra loro: decine
di ms. Giocatori su continenti diversi: 100–250 ms verso l'oggetto, irrilevanti per giochi a turni. Si può indicare
una preferenza geografica alla creazione (`locationHint`).

**Persistenza, riconnessione, ripresa**

- Stato della partita nello **storage SQLite transazionale** dell'oggetto: tabella `azioni` (registro in sola aggiunta)
  + istantanea dello stato ogni N azioni. Scrittura **prima** di inviare gli aggiornamenti ai client.
- Ogni client ha un `idGiocatore` + segreto di sessione (in `localStorage`); alla riconnessione presenta il segreto e
  l'ultimo numero d'azione ricevuto; il server rimanda la **vista aggiornata** (o solo le azioni mancanti).
- **Allarmi** per: scadenza del turno (mossa automatica o passo), abbandono dopo X minuti di disconnessione
  (sostituzione con un'AI o partita persa), pulizia della stanza a fine partita. Un solo allarme per oggetto: si tiene
  la scadenza più vicina e si riprogramma.
- Il client riconnette con attesa crescente; iOS chiude i WebSocket quando Safari va in secondo piano o lo schermo si
  blocca ([I], [D]): la ripresa deve essere istantanea e silenziosa.

**Matchmaking con i DO** [I]: un oggetto «sala d'attesa» per gioco (e per fascia di punteggio/regione se servirà)
riceve le richieste, accoppia e crea l'oggetto tavolo, restituendo l'id ai client. Stanze private: codice breve →
nome dell'oggetto (`idFromName`), con controllo di collisione e scadenza. Classifiche e profili in **D1** (scritti dal
tavolo a fine partita, mai dal client). KV solo per configurazione letta spesso e scritta di rado (1.000 scritture al
giorno nel piano gratuito: **non adatto** a sessioni o classifiche).

**Alternative, in sintesi**

| Soluzione | Che cos'è | Pro | Contro |
|---|---|---|---|
| **DO diretti** | API nativa Cloudflare | Nessuna dipendenza, stesso deploy di oggi, costo ~0 | Si scrive a mano riconnessione e protocollo |
| **PartyServer / PartyKit** | Libreria sottile sopra i DO (PartyKit è stata acquisita da Cloudflare nel 2024) | Comodità: stanze, client con riconnessione | Dipendenza in più per poco codice risparmiato. [I] stato del progetto da rileggere: https://github.com/cloudflare/partykit |
| **Colyseus su VM** | Server di gioco Node con stanze e matchmaking | Maturo per i giochi, sincronizzazione di stato pronta | Server da gestire 24/7 (VM ≥ 5–10 $/mese), scalabilità manuale, un secondo fornitore |
| **Supabase Realtime** | Canali su Postgres | Auth + database inclusi | **Non è un arbitro**: nessuna logica di gioco autorevole senza funzioni a parte; stato segreto difficile |
| **Firebase (RTDB/Firestore)** | Database in tempo reale | SDK maturi, auth pronta | Come sopra: logica nelle Cloud Functions, regole di sicurezza complesse per le mani private, costo per lettura, legame col fornitore |

Raccomandazione: **DO diretti** (eventualmente PartyServer se, alla prova, fa risparmiare davvero). Il progetto è
già su Workers; un tavolo di carte è esattamente il caso d'uso «un attore per stanza».

### C.2 Sicurezza e correttezza

- **Mazzo**: mescolato **sul server** con `crypto.getRandomValues` e Fisher–Yates con campionamento senza distorsione
  (niente `Math.random`, niente `% n` ingenuo). Il seme/ordine non lascia mai il server durante la partita.
- **Redazione dello stato**: una sola funzione pura `vistaPer(stato, giocatore)` produce ciò che ciascuno può vedere;
  il tavolo/TV riceve la vista «pubblica». **Mai** inviare lo stato completo e nasconderlo nel client. È la funzione
  da provare di più (prova automatica: nessuna carta altrui compare in nessuna vista serializzata).
- **Validazione**: il client invia **intenzioni** («gioco la carta X»), mai risultati; il server verifica turno,
  possesso della carta e legalità con lo stesso motore, e rifiuta il resto.
- **Registro delle azioni**: sola aggiunta, con numero progressivo; con seme + azioni la partita è **rigiocabile**
  in modo deterministico (assistenza, contestazioni, ricerca di errori, prove di regressione del motore).
- **Commit–reveal del seme** (facoltativo, poco costoso): a inizio partita il server pubblica `SHA-256(seme)`, a fine
  partita rivela il seme; chiunque può verificare che il mazzo non sia stato cambiato in corsa. Limite onesto: dimostra
  che il server non ha modificato il mazzo **dopo** l'impegno, non che il server non conoscesse le carte (le conosce
  per forza). Vale come trasparenza, non come garanzia crittografica completa (il «mental poker» vero è fuori scala).
- **Collusione nei giochi a coppie** (briscola a 4, tressette, burraco…): **non eliminabile tecnicamente**. Due amici al
  telefono fra loro vedono le rispettive carte e nessun server può impedirlo. Mitigazioni realistiche: nelle partite
  classificate le coppie si formano **a caso** (niente coppia scelta contro sconosciuti) oppure si classificano solo i
  giochi 1 contro 1; statistiche sulle coppie ricorrenti con risultati anomali; segnalazioni; niente premi in denaro.
  Da dichiarare con onestà nel prodotto.
- **Più account, abbandoni, bot**: limite di frequenza per IP e per account (regole Cloudflare + contatori nel DO),
  penalità per abbandono, verifica email per le classificate, Turnstile alla registrazione
  (https://developers.cloudflare.com/turnstile/).
- **Classificate solo online**: una partita conta per la classifica **solo** se arbitrata da un Durable Object. Le
  partite Party (anche se passano dal server) e Solo non toccano le classifiche globali; al più statistiche personali.

### C.3 Lo stesso motore in tre posti

Motore = modulo JS **puro e deterministico**, senza DOM, rete, orologio né casualità implicita:

```
creaPartita(config, seme)            → stato
azioniLegali(stato, giocatore)       → azioni[]
applica(stato, azione)               → { stato, eventi } | errore
vistaPer(stato, giocatore|"tavolo")  → vista
èFinita(stato) / punteggi(stato)
```

Casualità solo da un generatore con seme passato da fuori; tempo passato come dato; stato serializzabile in JSON.

| Modalità | Dove gira il motore | Chi detiene lo stato completo | Trasporto |
|---|---|---|---|
| Online | Durable Object | Server | WebSocket |
| Party fase 1 | Durable Object (stanza non classificata) | Server | WebSocket |
| Party fase 2 (P2P) | Browser del tavolo | Dispositivo tavolo | WebRTC DataChannel, ripiego WS |
| Party fase 3 (host) | Programma host | Programma host | WebSocket in LAN |
| Solo/AI, pass-and-play | Browser singolo (meglio in un Web Worker) | Il dispositivo | Chiamate dirette |

Un'unica interfaccia «arbitro» (`invia(azione)`, `suVista(callback)`) con tre implementazioni: remota, locale, host.
L'interfaccia utente non sa quale sta usando.

**Host autorevole in locale**: il dispositivo tavolo conosce tutte le carte; chi lo controlla potrebbe guardarle con
gli strumenti del browser. In una partita informale fra amici nella stessa stanza è un **rischio accettabile** (come
sbirciare le carte a un tavolo vero), a patto che il tavolo non mostri mai dati privati e che queste partite non
valgano per le classifiche. Nota: in fase 1 il Party passa comunque dal server, quindi il problema non si pone.

---

## D. Account

- **Librerie a fine 2026**
  - [V] **Better Auth**: TypeScript, indipendente dal framework; D1 supportato nativamente (dalla 1.5); guida per
    Cloudflare; hashing predefinito **scrypt**, sostituibile. https://better-auth.com/docs/guides/cloudflare ·
    https://better-auth.com/docs/reference/security
  - [V] **Auth.js (NextAuth)** è passata sotto il gruppo di Better Auth (settembre 2025):
    https://better-auth.com/blog/authjs-joins-better-auth · https://github.com/nextauthjs/next-auth/discussions/13252.
    [I] Di fatto in sola manutenzione: per progetti nuovi viene indicata Better Auth.
  - [I] **Lucia**: libreria dismessa dall'autore nel 2025; resta come materiale didattico («scriviti l'autenticazione
    da solo»): https://lucia-auth.com
  - [V] **OpenAuth** (ora `anomalyco/openauth`): server OAuth 2.0 autonomo, gira anche su Workers; il README lo
    dichiara ancora **beta**. https://github.com/anomalyco/openauth. [I] Attività recente non verificata: non
    costruirci sopra senza rileggerne lo stato.
  - Raccomandazione: **Better Auth su Workers + D1**. Alternativa sobria, coerente con «JS puro, niente dipendenze
    pesanti»: scrivere a mano il minimo (sessioni a cookie, OAuth Google/Apple, email con codice) seguendo le guide
    Lucia/Oslo; è fattibile ma è codice di sicurezza da mantenere.
- **Hashing delle password su Workers**
  - [V] Piano gratuito: **10 ms di CPU** per richiesta; Paid: 30 s predefiniti. Errore 1102 al superamento.
  - [I] Un hash serio (scrypt N=2^14–2^17, Argon2id in WASM, PBKDF2-SHA256 a 600.000 iterazioni come da OWASP) costa
    da decine a centinaia di ms di CPU: **non sta nel piano gratuito**. Segnalazioni di «exceeded CPU» alla
    registrazione con Better Auth sul piano gratuito. WebCrypto offre nativamente solo **PBKDF2**; scrypt via
    `node:crypto` (compatibilità Node dei Workers) o JS; Argon2 solo via WASM.
    https://developers.cloudflare.com/workers/runtime-apis/web-crypto/ ·
    https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/
  - Conseguenza: **le password richiedono Workers Paid (5 $/mese)**. Non indebolire l'hash per restare nel gratuito.
  - Scorciatoia sensata: **partire senza password**: Google + Apple + **email con codice/collegamento magico** +
    passkey. Niente hash da calcolare, niente «password dimenticata», meno rischio. La password si aggiunge solo se
    gli utenti la chiedono.
- **Accesso con Google**: [I] gratuito; progetto Google Cloud, schermata di consenso, verifica del dominio.
  https://developers.google.com/identity/gsi/web
- **Sign in with Apple dal web**: [V] servono un **App ID primario** con la funzione attiva, un **Services ID**
  associato, i domini e gli URL di ritorno registrati (fino a 10 per iscrizione individuale, 100 per organizzazione);
  nessun file da caricare sul server.
  https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/.
  [I] Richiede l'iscrizione all'**Apple Developer Program (99 USD/anno)**; chiave privata `.p8` per firmare il
  `client_secret` (JWT ES256 che scade al massimo dopo 6 mesi: va rigenerato, su Workers con WebCrypto si firma a ogni
  richiesta); URL di ritorno HTTPS; risposta in `form_post` se si chiedono nome/email; email «nascosta» tramite relay
  privato (per scriverle va registrato il dominio mittente). Non essendoci un'app iOS, **Apple non è obbligatoria**:
  è una comodità per gli utenti iPhone che costa 99 $/anno. Rinviabile.
- **Invio email**
  - [V] **Cloudflare Email Service**: da Workers (binding), REST o SMTP; **Workers Paid: 3.000 email/mese incluse, poi
    0,35 $ ogni 1.000**; nel piano gratuito si può scrivere solo a indirizzi verificati del proprio account. Le FAQ lo
    etichettano ancora «Beta». https://developers.cloudflare.com/email-service/platform/pricing/
  - [I] Alternative: Resend (piano gratuito ~3.000 email/mese, 100/giorno), Postmark, Amazon SES. In ogni caso servono
    SPF, DKIM e DMARC sul dominio. Prezzi da rileggere al momento della scelta.
- **Passkey (WebAuthn)**: [I] supportate da Safari iOS ≥ 16, Chrome Android, tutti i desktop; Better Auth ha un plugin.
  Ottima opzione **aggiuntiva** (mai unica: serve un recupero via email). Richiede HTTPS e un dominio stabile (`rpId`):
  **cambiare dominio dopo invalida le passkey**.
- **Ospite e aggancio**: alla prima visita il client genera un `idOspite` casuale + segreto e il server emette una
  sessione anonima (Better Auth ha un plugin «anonymous» con collegamento successivo [I]). L'ospite gioca Party e Solo
  subito, con soprannome. Alla registrazione, **l'utente anonimo viene promosso** (stesso id interno) e conserva
  statistiche e preferenze. Limiti: l'identità ospite vive nello storage del browser (su iOS non installato può sparire
  dopo 7 giorni, §E); niente classificate da ospite.
- **GDPR e minori (cenno)**: dati minimi (email, soprannome, statistiche), informativa, cancellazione dell'account,
  registro dei trattamenti; in Italia il consenso digitale autonomo è dai **14 anni**: sotto serve il genitore. La
  scelta più semplice: **gioco da ospite aperto a tutti senza dati personali**, account solo dai 14 anni, niente chat
  libera fra sconosciuti (solo frasi predefinite). Da far verificare a un legale prima del lancio pubblico.

---

## E. PWA e offline per Solo

- **Service worker**: precache dell'intera applicazione (codice, regole, AI, carte in SVG/sprite) con versione; strategia
  «prima la cache» per gli asset con nome a impronta, «prima la rete» per l'HTML. Con Vite si può scrivere a mano (poche
  decine di righe) o usare `vite-plugin-pwa`. Richiede HTTPS (già così su Workers).
- **Installabilità**
  - Android/Chrome: [I] manifest + HTTPS → proposta di installazione (`beforeinstallprompt`), WebAPK.
  - iOS/iPadOS: [V] da iOS 26 **ogni sito aggiunto alla schermata Home si apre come web app** per impostazione
    predefinita. https://webkit.org/blog/17333/webkit-features-in-safari-26-0/. [I] Resta **manuale** (Condividi →
    Aggiungi alla schermata Home): nessuna proposta automatica, va spiegato con una schermata guida. Dal 16.4 anche da
    Chrome/Edge/Firefox per iOS; notifiche push solo per web app installate.
- **Storage su iOS**
  - [V] ITP cancella lo storage scrivibile da script (IndexedDB, localStorage, **registrazioni e cache del service
    worker**) dopo **7 giorni d'uso di Safari senza interazione con il sito**; le **web app sulla schermata Home sono
    esenti** e hanno dati separati da Safari. https://webkit.org/tracking-prevention/
  - Conseguenze: (1) su iPhone l'offline affidabile esiste **solo dopo l'installazione**; (2) lo storage della web
    app installata è **separato** da quello di Safari: l'identità ospite creata in Safari non si ritrova nell'icona →
    serve l'aggancio all'account o un codice di trasferimento; (3) i progressi importanti vanno sincronizzati sul
    server quando c'è un account.
  - [I] `navigator.storage.persist()` riduce il rischio di cancellazione per pressione di spazio (Chrome la concede
    alle app installate; Safari ≥ 17 secondo euristiche). Quote ampie rispetto ai nostri bisogni (pochi MB).
    https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- **Altri limiti iOS** [I]: nessun Background Sync; la web app viene sospesa in secondo piano (WebSocket chiusi);
  Wake Lock disponibile da 16.4 e funzionante nelle web app installate da 18.4; audio solo dopo un gesto. [D]
- **Solo/AI offline**: il motore e l'AI girano nel browser (Web Worker per non bloccare l'interfaccia); AI con
  euristiche o ricerca Monte Carlo a tempo limitato: nessun server. Statistiche locali, sincronizzate alla prima
  connessione. **È la parte del progetto con la promessa «offline» più solida.**

---

## 6. Architettura raccomandata

1. **Un motore di regole puro** per gioco (`creaPartita / azioniLegali / applica / vistaPer`), deterministico, con
   seme esplicito, provato con `node:test`; nessuna dipendenza da DOM o rete.
2. **Un'interfaccia «arbitro»** con tre implementazioni: remota (WebSocket verso un Durable Object), locale (motore nel
   browser, in un Worker), e in seguito host/P2P. L'interfaccia utente usa solo quella.
3. **Un Durable Object per tavolo** (SQLite, WebSocket Hibernation, allarmi per i turni): registro azioni + istantanee,
   vista redatta per ogni connessione, riconnessione con ripresa. Stesso oggetto per Online e Party; cambia solo il
   flag «classificata».
4. **Due viste web**: `/tv` (tavolo pubblico, passivo, compatibile Chromium ≥ 69, solo WebSocket) e `/gioca` (mano
   privata sul telefono). Ingresso con **QR + codice breve** generato dalla pagina `/tv`.
5. **Catena TV**: browser su schermo (principale) → Cast con Custom Web Receiver che carica `/tv` (fase 2, solo
   Android/Chrome) → mirroring (guida) → tablet al centro → pass-and-play.
6. **Party = «Internet minimo»** in fase 1; trasporto sostituibile per aggiungere P2P in LAN (fase 2) e programma host
   in HTTP locale (fase 3) senza toccare motore e interfaccia.
7. **Online**: oggetto «sala d'attesa» per il matchmaking, stanze private con codice, D1 per profili e classifiche
   scritte solo dal tavolo; mazzo con CSPRNG, commit–reveal del seme, limiti di frequenza.
8. **Account**: ospite anonimo subito; poi Better Auth su Workers + D1 con Google, email a codice e passkey; Apple e
   password in un secondo momento (richiedono 99 $/anno e Workers Paid).
9. **PWA**: precache completa, Solo/AI e pass-and-play offline; su iOS guida all'installazione.
10. **Costi**: 0 $ in sviluppo e prova (piano gratuito: ~200–300 partite/giorno); **5 $/mese** (Workers Paid) al lancio
    pubblico, sufficienti per ~10.000 partite/mese ed email; +5 $ una tantum per il Cast; +99 $/anno solo se si vuole
    l'accesso con Apple.

## 7. Promessa all'utente → fattibilità → fase

| Promessa | Fattibilità | Fase |
|---|---|---|
| Tavolo sulla TV aprendo una pagina su computer/TV/Fire TV/Xbox, mani sui telefoni (Android e iPhone) | Alta; browser TV ≥ 2021 [D] | 1 |
| Entrare con QR o codice breve, senza installare nulla | Alta | 1 |
| Senza TV: tablet/telefono al centro del tavolo | Alta; Wake Lock [D] | 1 |
| Un solo dispositivo passato di mano (giochi senza mano privata) | Alta | 1 |
| Solo contro l'AI, anche offline dopo la prima visita | Alta su Android/desktop; su iPhone solo se installata | 1 |
| Party sulla Wi-Fi di casa o hotspot con Internet minimo, ripresa automatica dopo una caduta | Alta | 1 |
| Stanze private online con amici lontani | Alta | 1–2 |
| «Trasmetti» alla Chromecast/Google TV con un tocco | Media: solo da Android/Chrome desktop; timeout di inattività [D] | 2 |
| Avviare il Cast da iPhone | **Non fattibile dal web** | mai (solo app nativa) |
| Tavolo su Apple TV | Solo con mirroring AirPlay da un dispositivo in più | guida |
| La partita continua se Internet cade (stessa Wi-Fi) | Media: P2P WebRTC, dipende da rete e dispositivo tavolo [D] | 2 |
| Party del tutto senza Internet, solo dal web | **Non promettibile** (doppio QR fragile) | esperimento |
| Party del tutto senza Internet con programma host | Fattibile con HTTP locale; è un'app in più | 3 |
| Matchmaking e classifiche | Alta (DO + D1) | 2 |
| Nessuno può barare online | Media: carte e mosse sì; **collusione fra compagni no** | 2 (dichiarare il limite) |
| Accesso con Google, email, passkey | Alta | 2 |
| Accesso con Apple | Alta, costa 99 $/anno | 2–3 |
| Email + password | Alta, richiede Workers Paid | 2–3 |
| App per Android TV / Fire TV / Samsung / LG | Fattibile, costo di manutenzione alto | 3+ |
| App per Apple TV | Richiede sviluppo nativo | fuori perimetro |

## 8. Prove su dispositivo reale necessarie

Nessuna è stata fatta. In ordine di importanza (livelli di `docs/VALIDAZIONE.md` fra parentesi).

**TV e schermi**

1. Pagina `/tv` di prova (moduli ES, WebSocket, QR, animazione carte) su: browser Samsung e LG degli anni disponibili,
   Silk su Fire TV, Edge su Xbox; annotare versione del motore (`navigator.userAgent`), fluidità, salvaschermo dopo
   30–60 minuti, comportamento del Wake Lock. (L2–L3)
2. Digitazione dell'URL col telecomando: tempo reale e numero di errori con il dominio scelto. (L2, L5)
3. Custom Web Receiver minimo senza media: durata della sessione (obiettivo 60 minuti), effetto di
   `disableIdleTimeout`/`maxInactivity`, WebSocket dal ricevitore al DO, su Chromecast a chiavetta, Chromecast con
   Google TV / Google TV Streamer e una TV con Cast integrato. (L2–L3)
4. Pulsante Cast: comparsa effettiva su Chrome Android, Chrome desktop, Edge; assenza pulita su Safari/iOS. (L1–L4)
5. Tablet/telefono al centro: Wake Lock, leggibilità, rotazione. (L2)

**Rete**

6. Ripresa dopo caduta: spegnere il router per 10 s / 2 min / 10 min durante una partita; blocco schermo del telefono;
   passaggio Wi-Fi → dati mobili. Android e iPhone. (L2, L4)
7. Hotspot Android e iPhone come rete della serata: numero di client, isolamento, consumo dati misurato. (L2, L4)
8. WebRTC in LAN con segnalazione via server: matrice tavolo (Chrome desktop, Safari macOS, browser TV) × telefono
   (Chrome Android, Safari iOS), candidati mDNS, con e senza Internet dopo la connessione, rete mesh e rete ospiti;
   comparsa della richiesta di permesso «rete locale» di Chrome. (L2–L4)
9. Solo se si persegue la fase 3: pagina servita in `http://IP:porta` da un host di prova: avvisi «Non sicuro» su
   Chrome Android e Safari iOS aggiornati, WebSocket semplice, schermo sempre acceso senza Wake Lock, firewall. (L2, L4)
10. Doppio QR (solo esperimento): leggibilità di un QR con SDP da schermo a schermo. (L2)

**iPhone (L4, oggi nessun dispositivo: tutto «DA VERIFICARE SU IPHONE»)**

11. Installazione sulla schermata Home (iOS 26), separazione dello storage da Safari, avvio offline, persistenza dopo
    più di 7 giorni, chiusura dei WebSocket in secondo piano, Wake Lock, passkey, accesso con Apple.

**Server e account**

12. Durable Object reale: ibernazione effettiva (durata fatturata di una partita), allarmi di turno, riconnessione con
    ripresa, costo misurato di 100 partite simulate. (L0–L1)
13. Tempo di CPU dell'hash scelto su Workers (se si adottano le password) e recapito delle email (Gmail, iCloud,
    Outlook, Libero/Virgilio) con SPF/DKIM/DMARC. (L1)
14. Persone vere (L5): una serata completa con 4 giocatori non tecnici, dall'accensione della TV alla fine della
    partita, senza aiuto.

## 9. Fonti consultate il 03/12/2026

- Cast: https://developers.google.com/cast/docs/web_sender · https://developers.google.com/cast/docs/registration ·
  https://developers.google.com/cast/docs/web_receiver · https://developers.google.com/cast/docs/web_receiver/core_features ·
  https://developers.google.com/cast/docs/android_tv
- API web: https://developer.mozilla.org/en-US/docs/Web/API/Presentation_API ·
  https://developer.mozilla.org/en-US/docs/Web/API/Remote_Playback_API · https://caniuse.com/webtransport
- Rete locale in Chrome: https://developer.chrome.com/blog/local-network-access e gli «intent» su blink-dev citati al §B.1
- WebKit/Apple: https://webkit.org/tracking-prevention/ · https://webkit.org/blog/17333/webkit-features-in-safari-26-0/ ·
  https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web/
- TV: https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html ·
  https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine ·
  https://docs.aws.amazon.com/silk/latest/developerguide/what-is-silk.html
- Cloudflare: pagine di prezzi e limiti di Durable Objects, Workers, D1, KV, Email Service e guida ai WebSocket dei DO
  citate ai §C.1 e §D
- Account: https://better-auth.com/docs/guides/cloudflare · https://better-auth.com/blog/authjs-joins-better-auth ·
  https://github.com/anomalyco/openauth

Limiti di questa ricerca: le tabelle di caniuse (Presentation API, Web Bluetooth, Web NFC) non sono state lette riga
per riga e i relativi punti sono marcati [I]; lo stato 2026 di Google TV Streamer, di Silk e di Edge su Xbox non ha una
fonte ufficiale riletta oggi; alcuni dati vengono dai riassunti dei risultati di ricerca (intent di Chromium, Better
Auth, note di rilascio Cast) e non dalla lettura integrale della pagina. I prezzi cambiano: rileggerli prima di decidere.
