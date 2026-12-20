# Video in grafica animata (17/12/2026)

Gli strumenti dei video della campagna nel linguaggio nuovo (`docs/campagna/stato-strategia-video.md` §10 e §11). Qui ci
sono solo gli script: schermate, video e suoni non entrano nel repository.

## I file

- `cattura.mjs <cartella>`: gioca una Briscola in quattro sul sito in locale e salva le schermate vere della TV e dei
  telefoni prima e dopo ogni carta, con la posizione delle carte (`meta.json`). `cattura3.mjs <cartella>`: Briscola in
  due solo con i telefoni, con l'invito («Manda il link»). `cattura4.mjs <cartella>`: il tavolo aperto dal telefono, «Collega la TV»,
  «Invita», gli altri che entrano, «Via!» (per «Come si comincia»; le sue immagini vanno in `web/d`). Tutte e due nascondono la riga con l'indirizzo del server
  di prova (sulla TV «oppure apri …», nel foglio «Invita» sotto il codice): quando c'è il dominio si toglie quella
  regola e si cattura di nuovo.
- `prepara.py <cartella di lavoro>`: dalle catture (`cap/`, `cap1/`, `cap3/`) alle immagini delle scene (`web/a`,
  `web/b`, `web/c`), con lo strato «misto» (la carta è partita dalla mano e non è ancora sul tavolo).
- `lib.js`: i pezzi comuni (scena, luci, carte, TV, telefono, parole, chiusura, eventi dei suoni).
- `scena.html` (sequenza dimostrativa, 20 s), `v1.html` («Come si comincia»), `v2.html` («Le tue carte le vedi solo
  tu»), `v3.html` («Da lontano»). Ogni pagina espone `window.frame(t)`, `window.DURATA` e `window.SUONI`.
- `ad.html?v=a|b` (annuncio reel di 11,6 s con due attacchi: «Il mazzo è rimasto a casa.», «A Natale si gioca a
  carte.») e `ad3.html` (annuncio «Chi è lontano gioca lo stesso.», 9,9 s): stesso linguaggio, più corti, per il test
  degli attacchi.
- `cattura5.mjs <cartella>` (Tombola in quattro: il banco estrae dal telefono, fermi a 1, 2, 3, 6… estrazioni e alla
  fine) e `adt.html` (annuncio di Natale con la Tombola, 12,5 s, immagini in `web/t`).
- `carosello.html?s=1..7` e `carosello.mjs <cartella>`: le sette schede del carosello di spiegazione (1080×1350) con le
  schermate vere in `web/k` (copiate da `cap/`, `cap3/`, `cap4/`).
- `rendi.mjs <uscita.mp4|cartella> [fps] [da] [a] [tempi dei fermi]`, con `PAGINA=v1.html`: apre la scena in Chromium
  senza scheda grafica, fotografa ogni fotogramma e lo passa a FFmpeg. Con l'elenco dei tempi salva solo dei fermi.
- `suono.py <eventi.json> <uscita.wav>`: sintetizza la colonna sonora dagli eventi della scena (i suoni di Desco di
  `apps/hub/src/suoni.js`, più colpi sulle parole e fruscii nei passaggi).
- `fai.sh <pagina> <nome>`: tutto in fila (60 fotogrammi, poi 30 con `tmix` per la scia, suono, volume a -16 LUFS).
  Con `MUSICA=<file>` la musica va sotto i suoni (`MUSICA_DA=<secondi>` la fa partire più avanti); con `SOLO_SUONO=1`
  si rifà solo l'audio.
- `foglio.sh <cartella> <uscita.jpg> <colonne>`: i fermi in un solo foglio, per controllarli.

## Come si prepara la cartella di lavoro

Fuori dal repository: `web/` con `lib.js`, le pagine (`scena.html` si chiama `index.html`), `three/` (collegamento a
`node_modules/three`), `p.woff2` (Parkinsans da `node_modules/@fontsource-variable/parkinsans`), `a/logo.svg` (da
`apps/hub/src/icons.js`), e accanto `src/` con gli script. In `web/` gira `python3 -m http.server 8123`.

## Catture con il dominio (20/12/2026)

`DOMINIO=1 node cattura3.mjs …` e `cattura4.mjs`: il sito in locale si apre come il vecchio indirizzo della produzione
(`dominio.mjs`, https con un certificato fatto al momento), così il QR e il link di «Invita» portano a desco.games come
sul sito vero. Tutte le catture mettono già la scelta nel riquadro dei cookie («Rifiuta»), se no il riquadro copre i
pulsanti. In `adt.html` il punto di «Estrai» è misurato sulle catture del 20/12 (sotto la cartella): se la pagina del
banco cambia, si rimisura (il tocco deve cadere sul pulsante, come nei film).

## Regole

- Nessuna schermata si disegna o si ritocca a mano: dentro TV e telefoni ci sono solo catture del sito.
- Le posizioni di partenza e di arrivo delle carte vengono dalla pagina vera (`meta.json`). Alcune sono scritte nelle
  scene (`POSTI` in `v2.html` e `scena.html`, il punto d'arrivo in `v3.html`, i pulsanti toccati): se cambia la
  disposizione del tavolo o del salotto si rifà la cattura e si aggiornano.
- Una carta che chiude la presa fa ripescare subito: sul telefono di chi l'ha giocata non esiste la mano con una
  carta in meno. Per questo in «Da lontano» si vede una sola giocata.

## Demo del nuovo livello (18/12/2026)

`demo2.html`, 18,6 s: tipografia in rilievo che entra a colpi e cambia posto a ogni scena, scintille d'oro che nascono
da un gesto (il mazzo che si apre, il tocco, la carta che arriva sulla TV), contorno che segue il telefono e la TV,
etichette agganciate («Collega la TV», «il tavolo», «la tua mano»), le carte che si mettono in fila e diventano la
TV, il tuffo nella TV e i nomi dei giochi che vengono incontro. Solo schermate vere. Si rifà con
`MUSICA=<mp3> src/fai.sh demo2.html desco-demo-nuovo-livello`.

## V4 «Ne manca una» rifatto: partita vera e storyboard (18/12/2026)

- `carte.html` e `carte.mjs <cartella>`: le 40 carte napoletane e il dorso disegnati dall'app, in PNG con lo sfondo
  trasparente (400×680), per le animazioni delle carte.
- `cattura7.mjs <cartella> [gioco]`: una partita vera dall'inizio con TV e 4 telefoni. Ogni schermo scelto con
  `FILMA=tv,tel0` è filmato con lo screencast di Chromium, in pixel veri (TV 1920×1080, telefono 1200×2580). In
  `meta.json` finisce la distribuzione vera fatta dal motore (mani, tavola, mazzo, mazziere). Le mosse di Marta si
  fanno con il dito sul suo telefono; quelle degli altri le sceglie il computer. Con `SEME=<n>` carte e mosse sono
  sempre le stesse, così si filma uno schermo per giro e si hanno più fotogrammi al secondo. Per il V4: `SEME=2`
  (Marta prende il settebello con il sette di spade, poi Giulia fa scopa con il re di denari).
- `fotogrammi.py <cartella> <schermo> <uscita.mp4>`: dai fotogrammi dello screencast a un video a 30 fps.
- `v4n.html`: lo storyboard animato del V4. Contiene la distribuzione vera della Scopa da 40 a 24 carte, le carte di
  Marta che entrano nel suo telefono, il tavolo disegnato che diventa la TV vera, il sette che vola dal telefono alla
  TV e le parole in rilievo senza riquadro. Le scene con le persone sono segnaposto. La pagina legge dalla cartella di
  lavoro `v4n.json` (la distribuzione), `n/` (le carte in JPG), `r/tv` e `r/tel` (le registrazioni a 30 fps,
  numerate in fotogrammi dall'inizio della cattura) e `g/` (i segnaposto).
