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
| Samsung Tizen 2024-2026 | browser «Internet» | M108-M130 [fonte 1] | S (UA Tizen) | S | DP | DP | [T] |
| Samsung Tizen 2023 | browser «Internet» | M94 [fonte 1] | S (UA Tizen 7) | S | DP | DP | [T]; prova con `TV_CHROMIUM` possibile |
| Samsung Tizen 2022 | browser «Internet» | M85 [fonte 1] | DP | DP | DP | DP | [T] al limite |
| Samsung UE32J6300 (2015) | browser | vecchio | — | — | — | — | non funziona: serve Chromecast, Fire TV o computer |
| LG webOS 22-26 | «Web Browser» | Chromium 87-132 [fonte 2] | DP | DP | DP | DP | [T] |
| LG webOS 6 (2021) e prima | «Web Browser» | Chromium 79 e prima | — | — | — | — | [T] non funziona |
| Fire TV Stick | Silk (Chromium, aggiornato) [fonte 3] | recente | DP | DP | DP | DP | [T]; Silk non sempre preinstallato |
| Chromecast con Google TV, Google TV Streamer | Cast (ricevitore Desco) | Chromium 90 sul Chromecast | DP | non serve | DP | DP | [T]; serve il ricevitore pubblicato |
| TV Android (Sony, Philips, TCL, Hisense Android) | Cast integrato | — | DP | non serve | DP | DP | [T]; di solito nessun browser |
| Hisense VIDAA | browser (Blink) [fonte 4] | versione non pubblicata | DP | DP | DP | DP | [DP] |
| Apple TV, TV con AirPlay | AirPlay dall'iPhone (duplica lo schermo) | — | — | non serve | DP | DP | [T]; sull'iPhone si vede il tavolo, non la mano |
| Xbox (Edge) | browser | Chromium recente | DP | DP | DP | DP | [T] |
| Roku, TV senza browser | nessuna | — | — | — | — | — | non funziona da sola: Chromecast, Fire TV o computer |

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
