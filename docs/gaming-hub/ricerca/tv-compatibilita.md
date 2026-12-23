# Desco sulla TV · matrice di compatibilità (22/12/2026)

Richiesta di Sergio del 22/12/2026: giocare sulla TV è una delle cose che definiscono Desco, deve essere evidente e
funzionare sul maggior numero di TV, con una matrice onesta. Precisazione dello stesso giorno: molte TV non hanno un
browser, quindi si parte dal telefono e si offre la strada giusta per ogni TV, senza una strada unica imposta.

Legenda: **[P] provato** (su un dispositivo vero, con data) · **[S] simulato** (nel browser della sessione, con lo user
agent o il motore della TV: L1) · **[T] teorico** (dalle fonti, mai provato) · **[DP] da provare**.

## 1. Le strade, dal telefono

Al tavolo il capotavola tocca «Collega la TV» (`apps/hub/src/menu-tavolo.js`, `collegaTvHTML`). Il foglio offre:

1. **Trasmetti** (dove il browser sa trasmettere): Chromecast e Google TV con il ricevitore Cast di Desco
   (`CAST_APP_ID`, `apps/hub/src/cast.js`) da Chrome su Android; Presentation API da Chrome sul computer. Su iPhone il
   foglio spiega AirPlay («Duplica schermo»).
2. **TV con il browser**: sulla TV si apre `desco.games/tv`; la TV va da sola a «Collega questa TV» (codice di 4 lettere
   e QR, `apps/hub/src/abbina.js`). Il telefono inquadra il QR con la fotocamera (`#/collega/CODICE`) o scrive il codice.
   Se il telefono inquadra il QR prima di aprire un tavolo, sceglie il gioco e il tavolo va sulla TV da solo
   (`tvInAttesa` in `main.js`, 10 minuti).

Tutte le strade sono spiegate in «Gioca sulla TV» (`#/sulla-tv`, `desco.games/tv` dal telefono; `apps/hub/src/sulla-tv.js`),
raggiungibile dall'Inizio (invito e tondo con la TV), da «Come funziona», dal menu del computer e dal foglio.

## 2. Rete

La TV con il browser e i telefoni non si parlano in rete locale: ognuno ha un WebSocket verso il server (Cloudflare,
`services/signal`). Quindi **non serve la stessa rete Wi‑Fi**, gli indirizzi IP dinamici e i router non contano, la rete
degli ospiti con i dispositivi isolati va bene, e una TV cablata con un telefono in 4G va bene. Serve Internet su tutti.
Riconnessione: il tavolo tiene lo stato; telefoni e TV si ricollegano da soli (`net.js`, `abbina.js`: nuovo tentativo e
codice nuovo alla scadenza). La TV tiene lo schermo acceso dove il browser lo permette (`sveglia.js`, Wake Lock) [T sulle TV].
**Chromecast e AirPlay invece cercano la TV sulla rete locale**: telefono e TV devono stare sulla stessa rete, e una rete
degli ospiti con l'isolamento dei dispositivi li nasconde. Sicurezza: il codice della TV vale 10 minuti, un tavolo lo
accetta solo dal capotavola, con un limite di tentativi sbagliati (`services/table`, «collega-tv»).

## 3. Che cosa serve al browser

Il controllo di `apps/public/browser-vecchio.js` chiede moduli, la sintassi ES2020-21 (`?.`, `??`, `&&=`), WebSocket e
proprietà CSS: in pratica **Chromium 85 o più nuovo** (con le aggiunte di `browser-aggiunte.js`). Sotto, la pagina mostra
«Browser troppo vecchio» invece di restare bianca.

## 4. Matrice

| Dispositivo | Strada | Motore | Pagina TV | QR e abbinamento | Partita e animazioni | Ricollegamento | Stato |
|---|---|---|---|---|---|---|---|
| Chrome sul computer + HDMI | browser o Presentation API | Chromium recente | S | S | S | S | [S] tutto, L1 |
| Samsung Tizen 2024-2026 | browser «Internet» | M108-M130 [fonte 1] | S | S | S | S (108) | [S] motore 108 sul sito vero (§4b) |
| Samsung Tizen 2023 | browser «Internet» | M94 [fonte 1] | S | S | S | DP | [S] motore 94 sul sito vero, anche col QR |
| Samsung Tizen 2022 | browser «Internet» | M85 [fonte 1] | S | S | S | DP | [S] motore 85 sul sito vero |
| Samsung UE32J6300 (2015) | browser | vecchio | — | — | — | — | non funziona: serve Chromecast, Fire TV o computer |
| LG webOS 22-26 | «Web Browser» | Chromium 87-132 [fonte 2] | S | S | S | DP | [S] motore 87 sul sito vero |
| LG webOS 6 (2021) e prima | «Web Browser» | Chromium 79 e prima | — | — | — | — | [T] non funziona |
| Fire TV Stick | Silk (Chromium, aggiornato) [fonte 3] | recente | S | S | S | DP | [S] motore 120 sul sito vero; Silk non sempre preinstallato |
| Chromecast con Google TV, Google TV Streamer | Cast (ricevitore Desco) | Chromium 90 sul Chromecast | DP | non serve | DP | DP | [T]; serve il ricevitore pubblicato |
| TV Android (Sony, Philips, TCL, Hisense Android) | Cast integrato | — | DP | non serve | DP | DP | [T]; di solito nessun browser |
| Hisense VIDAA | browser (Blink) [fonte 4] | versione non pubblicata | DP | DP | DP | DP | [DP] |
| Apple TV, TV con AirPlay | AirPlay dall'iPhone (duplica lo schermo) | — | — | non serve | DP | DP | [T]; sull'iPhone si vede il tavolo, non la mano |
| Xbox (Edge) | browser | Chromium recente | DP | DP | DP | DP | [T] |
| Roku, TV senza browser | nessuna | — | — | — | — | — | non funziona da sola: Chromecast, Fire TV o computer |

## 4b. Prove con i motori delle TV sul sito vero (22/12/2026 sera, richiesta di Sergio «go all out»)

Livello: L1+ (motore e firma della TV, non la TV). Ogni Chromium viene dagli archivi dei build
(`storage.googleapis.com/chromium-browser-snapshots`, Linux_x64: 433017 = 56, 508578 = 63, 576753 = 69, 665006 = 76,
706915 = 79, 782797 = 85, 812859 = 87, 911494 = 94, 1058929 = 108, 1217362 = 120); il 56 e il 63 chiedono
`libgconf-2-4` (archivio di Ubuntu jammy) e `libgtk2.0-0t64`. La TV apre **https://desco.games/tv** con la firma della
sua marca; il telefono (Chromium recente come Pixel 7) apre un tavolo contro il computer, «Collega la TV», scrive il
codice; poi «Via!» e 3 carte. Strumento: `tools/e2e/tv-sito-vero.mjs` (con `QR=1` il telefono legge il QR della
schermata della TV con jsQR e apre quell'indirizzo). Schermate: `/mnt/project-files/gioca-sulla-tv/prove-emulatori/`.

| Motore (TV) | Pagina TV, QR, codice | QR letto | Collegamento col codice | La TV segue la partita | Errori |
|---|---|---|---|---|---|
| Chromium 56, 63, 69, 76, 79 (Samsung 2018-2021, LG 2021) | «Browser troppo vecchio» | — | — | — | — |
| Chromium 85 (Samsung 2022) | sì, codice in 1,3 s | sì | sì, 9 s | sì | nessuno |
| Chromium 87 (LG 2022) | sì | sì | sì | sì | nessuno |
| Chromium 94 (Samsung 2023) | sì | sì, e col QR: tavolo sulla TV in 11 s | sì | sì | nessuno |
| Chromium 108 (Samsung 2024) | sì | sì | sì | sì | nessuno |
| Chromium 120 (Fire TV, Silk) | sì | sì | sì | sì | nessuno |

Partite intere in locale (`hub-giochi.mjs briscola scopa` con `TV_CHROMIUM`): verdi con 85, 87, 108, 120 (94 già prima).
Rete (`hub-rete.mjs`): verde con 108; con 85 la prova non riesce a tenere la TV senza rete (il `setOffline` del
protocollo vecchio non ferma il WebSocket), quindi non dice niente sulla TV: da rifare su una TV vera.
TV del 2021 (Chromium 76-79): con il build per `chrome76` e senza il controllo della sintassi la Briscola gira sulla TV
in Chromium 79 (manca solo lo spazio `gap` dei flex, Chromium 84). Sergio ha detto sì (22/12 sera): build con target
`['es2022', 'chrome76']`, `browser-sintassi.js` prova solo la sintassi che resta (Chromium 66), `browser-aggiunte.js`
aggiunge `replaceChildren` e il gap dei flex (margini al posto del gap, classe `senza-gap-flex`) e, prima di Chromium 79,
la classe `carattere-semplice` (in Chromium 76 il carattere variabile nei pesi forti esce con le lettere sovrapposte:
`carattere.css` usa i caratteri del sistema). Briscola e Scopa provate con la TV in Chromium 76 e 79 (`hub-giochi.mjs`
con una schermata del motore vecchio a ogni fotogramma). In Chromium 76 mancano anche `min()`, `max()` e `clamp()`: dal 23/12
li calcola `browser-misure.js` e le scritte sono grandi come sulle altre TV in tutti i 28 giochi (`hub-giochi.mjs` con
`TV_VECCHIA`, che confronta la TV vecchia con quella di oggi). Schermate:
`/mnt/project-files/gioca-sulla-tv/tv-2021/`.
Vista del telefono sul sito vero: iPhone 13 (Chromium con firma e schermo dell'iPhone, senza Presentation API come
Safari) mostra «AirPlay» con «Mostra il tavolo» e «TV con il browser»; Pixel 7 mostra «Trasmetti» e «TV con il browser».

Non si può simulare qui: il ricevitore Cast (lo script di Google viene da gstatic.com, che la rete di queste prove non
raggiunge, e la ricerca dei Chromecast vuole un apparecchio nella stessa rete); AirPlay (protocollo del sistema di
Apple, solo tra apparecchi Apple veri); i telecomandi; la potenza vera dei processori delle TV.
Servizi con TV vere da remoto: Samsung Remote Test Lab (TV Samsung vere, gratis con un account Samsung Developer),
Muvi Remote TV Lab (Samsung, LG, Fire TV, Android TV: 29 dollari l'ora, almeno 10 ore), Suitest (fino a circa
1.673 euro al mese). BrowserStack e TestMu AI non hanno Tizen e webOS.

## 5. Da provare (L2, con Sergio)

1. Chromecast vero dopo la pubblicazione del ricevitore (Sergio ha salvato l'indirizzo il 22/12; da controllare lo
   stato «Published»).
2. Una smart TV Samsung o LG dal 2022 con `desco.games/tv`: pagina, QR letto dalla fotocamera, partita intera,
   telecomando non necessario dopo l'apertura, TV spenta e riaccesa a metà partita.
3. Fire TV Stick con Silk.
4. Rete degli ospiti e telefono in 4G con la TV su Wi‑Fi (strada del QR).

## Fonti (lette il 22/12/2026)

1. Samsung, Web Engine Specifications: https://developer.samsung.com/tv/develop/specifications/web-engine-specifications
   (2022 Tizen 6.5 M85, 2023 Tizen 7 M94, 2024 Tizen 8 M108).
2. LG, Web API and Web Engine: https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine (tabella
   già in `fattibilita-tecnica.md`).
3. Amazon, What is Amazon Silk: https://docs.aws.amazon.com/silk/latest/developerguide/what-is-silk.html (Chromium,
   disponibile su Fire TV). Se sia nell'Appstore o preinstallato varia per modello: [DP].
4. Hisense sceglie il browser Sraf (Blink) di SERAPHIC per VIDAA: https://www.digitaltvnews.net/?p=27901. Versione: [DP].
5. Ricerca di partenza: `docs/gaming-hub/ricerca/fattibilita-tecnica.md` §A.
