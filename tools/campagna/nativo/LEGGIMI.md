# Contenuti dal gioco vero

Strumenti del piano editoriale del 22/12/2026 (`docs/campagna/piano-editoriale-22-12.md`): partite vere registrate al
rallentatore, montate in Reel da 1080 × 1920 con parole, movimento e suoni scritti da noi. Nessun servizio esterno,
nessun credito. I video finiti non stanno nel repository: `/mnt/project-files/campagna/piano-22-12/`.

## Come funziona

1. **Registra.** `registra.mjs` apre un tavolo con il server di sviluppo, una TV (1600 × 900 a 2x) e i telefoni (400 × 860
   a 3x). Pagine e server vanno `LENTO` volte più piano, così anche senza scheda grafica si prendono le animazioni intere;
   ogni fotogramma porta l'ora della partita. `cerca()` mescola con le regole vere finché esce una mano adatta al racconto,
   `tocca()` tocca il telefono e segna il punto. `copioni/*.mjs` sono le partite.
2. **Monta.** `scena.js` (sopra `../movimento/lib.js`) mette le registrazioni dentro TV e telefoni in una scena three.js:
   `film()`, `lente()` (ingrandisce un pezzo dello schermo vero), `dito()`, `macchina()`, `suono()`. `film/*.html` sono i Reel.
3. **Rendi.** `fai.sh <pagina> <nome>` disegna i fotogrammi a 60 al secondo in più parti, li unisce a 30 e aggiunge il suono di
   `suono.py`. Con 4 processori ci vogliono 4-5 minuti a Reel.
4. **Caroselli e storie.** `tavole.json` (testi e ritagli) + `tavole.html`; `tavole.mjs <uscita>` li fotografa.

## Preparare la cartella di lavoro

Le registrazioni pesano: si lavora fuori dal repository.

```sh
N=$PWD/tools/campagna/nativo; mkdir -p ~/reel/a && cd ~/reel
ln -s $N/../movimento/lib.js $N/scena.js $N/film $N/tavole.html $N/tavole.json .
mkdir -p reg parti out; npm pack three@0.169.0 && tar xf three-*.tgz && mv package three   # la versione del montaggio
# p.woff2 (Parkinsans variabile, il carattere dell’app) e a/logo.svg: come in ../movimento/LEGGIMI.md
pip install scipy   # il suono (suono.py) ne ha bisogno
python3 -m http.server 8123 --bind 127.0.0.1 &
```

## Rifare un Reel quando cambia una schermata

```sh
node $N/copioni/cucu-scambio.mjs reg/cucu-scambio        # nuova partita, stesse regole (LENTO, SEME nell'ambiente)
FERMI=2,6.4,9.5,12 node $N/rendi.mjs film/scambio.html fermi/prova   # fotogrammi di controllo
bash $N/fai.sh film/scambio.html cucu-scambio            # out/cucu-scambio.mp4
```

| Reel | Registrazione | Comando |
|---|---|---|
| R1 ferma | `tomb-z cucu-morto cavadduzzu-1 quiz-capitone ar-asino ar-trentuno ar-oca ar-mimi ar-nomi` | `fai.sh film/ferma.html ferma` |
| R2, R8, R10 quiz | `quiz-capitone`, `quiz-uva`, `quiz-magi` (`DOMANDA="pezzo della domanda"`) | `fai.sh "film/quiz.html?dir=…&testi=<JSON>" …`: in `testi` `svela`, `gag`, `mis`; `riv` è l'ora in cui la TV svela; `giu=37` se la domanda sta su una riga (Re Magi: l'orologio è più in basso) |
| R3 tombola | `tomb-z` (`NUMERI`, `FINALE=25`, `ZERO=Marta`) | `fai.sh film/tombola.html tombola` |
| R4 corsa | `cavadduzzu-1` | `fai.sh film/cavadduzzu.html cavadduzzu` |
| R5 lega | `lega` (`copioni/lega.mjs`, fermi e non filmati, `VINCE=Nonno,Marta,Marta`) | `fai.sh film/lega.html lega` |
| R6 cucù | `cucu-scambio` | `fai.sh film/scambio.html cucu-scambio` |
| R7 morto | `cucu-morto` | `fai.sh film/morto.html cucu-morto` |
| R9 scopa | `scopa` (`LENTO=6`) | `fai.sh film/scopa.html scopa` |

## I cartoni: gli animali che recitano

`cartone.js` è un secondo modo di montare, senza three.js: una scena SVG disegnata a ogni istante. Dentro ci sono `attore(id)` (i 24 animali
dell'app con maglione, braccia, sopracciglia e `recita(t, {…})`), `carta()`, `tv()` e `telefono()` con le registrazioni vere, `parole()` (una parola
alla volta), `chiusura()`. Nella cartella di lavoro servono anche:

```sh
ln -s $N/cartone.js $N/voci . && ln -s $N/../../.. desco
```

| Pezzo | Registrazione | Comando |
|---|---|---|
| N1 dopo cena | `telecronaca-lento`, `regole-tocchi`, `conto` | `fai.sh film/dopo-cena.html n1-dopo-cena` |
| N2 animali | `animale`, `telecronaca-lento` | `fai.sh film/animali.html n2-animali` |
| N3 telecronaca | `telecronaca-lento` (`LENTO=11 node $N/copioni/telecronaca.mjs`) | `fai.sh film/telecronaca.html n3-telecronaca` |
| N4 che cosa giochi | `telecronaca-lento` | `fai.sh film/che-cosa-giochi.html N4-tu-che-cosa-giochi` |
| N5 settebello | `sospettati` | `fai.sh film/settebello.html N5-chi-ha-preso-il-settebello` |
| N6 minuti | `litigio` | `fai.sh film/minuti.html N6-minuti-senza-litigare` |
| N7 primiera | `conto` | `fai.sh film/primiera.html N7-la-primiera` |
| N8 film o gioco | `scegli` | `fai.sh film/film-o-gioco.html N8-un-film-o-un-gioco` |
| C5, C6 caroselli | `conto`; `telecronaca-lento`, `regole-tocchi`, `ancora` | `MISURA=1080x1350 FERMI=0,1,2,3,4,5,6 node $N/rendi.mjs 'film/caroselli.html?c5' fermi/c5` (poi `?c6`) |
| C4 carosello | `animale` | `MISURA=1080x1350 FERMI=0,1,2,3,4,5,6,7 node $N/rendi.mjs 'film/animali.html?tavole' fermi/c4` |
| SQ1-SQ5 storie | `sch`, `regole-tocchi`, `conto` | `FERMI=0,…,14 node $N/rendi.mjs film/storie-sequenze.html fermi/sq` |

Le copertine di N1-N8: `FERMI=0,1,2,3,4,5,6,7 node $N/rendi.mjs film/copertine-cartoni.html fermi/cop`.

### La stanza con le mani

`stanza.js` (sopra `scena.js`) mette le registrazioni in una stanza al buio vista da chi gioca: TV sopra, telefono nella mano sinistra, indice della destra
che tocca il punto vero. `stanza()`, `regge(tel)`, `indica(tel)`, `aMano(t)`. Le mani sono capsule fuse in una superficie, disegnate in codice.

| Pezzo | Registrazione | Comando |
|---|---|---|
| V1 sopra e sotto | `scopa`, `cucu-scambio`; `GIOCO=trentuno node $N/copioni/gesti.mjs reg/g-trentuno` (poi `oca`, `quiz`, `tombola`) | `fai.sh film/sopra-sotto.html V1-tocchi-il-telefono` |

Serve anche `ln -s $N/stanza.js .`; la copertina è `FERMI=2.05 node $N/rendi.mjs 'film/sopra-sotto.html?copertina' fermi/cop`. Se nella chiusura si legge
«Error response», manca `a/logo.svg` (si estrae da `apps/hub/src/icons.js`).
La grana del buio pesa: il video finito si ricomprime con `-crf 21 -maxrate 12M -bufsize 24M` (da 100 a circa 20 MB).

### La voce

Il testo sta in `voci/<nome>.txt`; `voci/<nome>.json` dice quando si pronuncia ogni parola, e **tutto il montaggio segue quelle ore**.

1. Senza voce: `python3 voci/tempi.py voci/x.txt - voci/x.json` mette ore da lettura.
2. Con una voce (una persona, o sintetica): si porta a 48 kHz, si trascrive con l'ora di ogni parola, poi
   `python3 voci/tempi.py voci/x.txt parole.json voci/x.json`.
   N1, N2 e N3 (22/12) usano «Leo» di Eleven v4 dal connettore Higgsfield, modello `elevenlabs_v4`, una lettura sola per Reel con le
   indicazioni fra parentesi quadre (`[deadpan]`, `[excited]`): 9,43 crediti in tutto. Le letture sono in `/mnt/project-files/campagna/partyduels-22-12/voci/`.
   Per le ore delle parole: `sherpa-onnx` con il modello `sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8` (dalle release GitHub di
   k2-fsa, gira sul processore), poi `voci/numeri.py parole.json p.json .15` (rimette in lettere i numeri; 0,15 s è il silenzio messo in testa).
   N4-N8 (22/12) hanno la stessa voce: altri 9,43 crediti. Se serve più tempo per far vedere una mossa: `python3 voci/pause.py in.wav voci/x.json
   out.wav parola:n:secondi …` allunga una pausa e sposta le ore delle parole.
3. `VOCE=voce.wav bash $N/fai.sh film/x.html nome`: la musica si abbassa da sola sotto la voce.

Un Reel nuovo si fa così: testo in `voci/`, ore finte, scene legate alle parole con `quando()` (`v('scopa')`), fogli di fotogrammi, poi la voce.

## I testi da copiare

`python3 testi.py` scrive un file solo, in ordine di uscita, da `docs/campagna/partyduels/05-testi.md`: date e nomi dei file stanno in cima allo script.

## Attenzioni

- **Prima di registrare si rifà la build** (`npm run build` nella radice): il registratore apre `dist/`, e con una build vecchia gira il sito di prima.
- `GIORNO=2027-01-14 node $N/copioni/x.mjs …` fa vedere le pagine come in quel giorno: serve quando un pezzo esce dopo il 6 gennaio, perché dal 7 l'elenco dei
  giochi comincia dai classici. Nell'elenco delle feste si leggono i due nomi che non vanno nei post.

- Se la partita rifatta ha tempi diversi, i film che leggono gli eventi (`f.ev`, `f.t`) si adattano; quelli con ore scritte a mano
  (`scopa.html`: 10,05 e 10,36; `riv` del quiz dell'uva) si ricontrollano con i fermi.
- Sulla TV della Scopa la carta ha già la sua animazione: il film la ferma finché quella che vola non atterra, se no si vede doppia.
- Prima di dare un video: foglio di fotogrammi, controllo dei nomi vietati (Sette e mezzo, Mercante in fiera), volume con
  `ffmpeg -af ebur128`. L'audio va anche ascoltato da una persona.
- `copioni/schermate.mjs`, `regole-di-casa.mjs` e `da-solo.mjs` rifanno le schermate dei caroselli (`reg/sch`, `reg/reg`, `reg/solo`).

## Gli zip per canale

```sh
python3 tools/campagna/nativo/pacchetto.py <cartella>   # una cartella per canale: file nel formato giusto, testo.txt, LEGGIMI
node tools/campagna/nativo/calendario.mjs <cartella>    # calendario.pdf in ogni cartella e un'immagine per canale
(cd <cartella> && zip -r -0 Desco-Instagram.zip Desco-Instagram)   # e così gli altri tre
```

Consegna: `/mnt/project-files/campagna/zip-social-22-12/`. I caroselli per TikTok diventano 9:16; N3b (il finale di N3, 20 s) si taglia qui.
Dopo aver cambiato un pezzo, un testo o una data si rifanno tutti e quattro.

## Le immagini dei profili (Natale, 23/12/2026)

`profili/`: copertina Facebook, banner YouTube, foto profilo e copertine delle storie in evidenza, disegnate con i pezzi veri dell'app (animali, carte, cavalli del Cavadduzzu, carta «Natale» della Tombola). Pezzi comuni in `pezzi.js`. Tre stili: `slitta.html`, `panettone.html`, `tombola.html`. Le immagini finite sono in `/mnt/project-files/social/natale-23-12/`.

Nella cartella di lavoro: `ln -s $N/cartone.js $N/profili . && ln -s $N/../../.. desco && mkdir -p out`, `p.woff2` e il server come sopra. Poi:

```sh
node $N/profili/foto.mjs profili/slitta.html out/copertina.png 1640 624 2         # Facebook, al doppio
node $N/profili/foto.mjs 'profili/yt.html?x=c' out/youtube.png 2560 1440           # x: a panettone, b tombola, c slitta
node $N/profili/foto.mjs 'profili/tondi.html?q=p-c' out/profilo.png 1080 1080      # p-a, p-b, p-c
node $N/profili/foto.mjs 'profili/tondi.html?q=giochi' out/giochi.png 1080 1920    # comincia, giochi, domande, feste
```

Zone sicure: Facebook sul telefono mostra solo x 266-1374 della copertina e la foto profilo copre l'angolo in basso a sinistra; YouTube sul telefono mostra solo x 507-2053, y 508-931. La posizione della foto profilo è una stima, da guardare sulla pagina vera. `insieme.html` è la tavola di confronto.

## I caroselli di base (B1-B3, 23/12/2026)

`film/base.html` disegna le tavole 1080 × 1350 nello stile dei profili («Dopo il panettone», senza niente di natalizio nel disegno). Cartella di lavoro e server come per i profili, più un collegamento `film`. Poi:

```sh
npm run build                                            # le schermate si prendono da dist/
node $N/copioni/base.mjs scatti                          # Briscola in quattro, dal primo tocco alla partita; data 14 gennaio
node $N/copioni/prova.mjs prova scopa 3 && cp prova/prova-scopa-2.png scatti/tel-prova.png
node $N/profili/foto.mjs 'film/base.html?q=b1-1' t/b1-1.png 1080 1350      # b1-1…6, b2-1…7, b3-1…7
python3 $N/base.py t pronti                              # JPG 4:5, 9:16 per TikTok, anteprime e testi
```

Le TV di B3 sono le foto del sito (`apps/public/foto/`). «29 giochi» viene dal catalogo: quando si aggiunge un gioco si rifà `b3-1` e il testo. Sulla TV la scritta «Premi OK per sentire la voce» si toglie premendo Invio, come con il telecomando.

## Il carosello di solo testo (B0) e le storie in evidenza (23/12/2026)

`film/testo.html?q=1…8` disegna B0 (1080 × 1350, solo HTML; `5b` è la tavola 5 con gli amici e la TV, che esce solo dopo la prova sulla TV vera); `film/evidenza.html?q=c-1…c-5, g-1…g-5, d-1…d-5, f-1…f-4` disegna le storie (1080 × 1920).
Le parole stanno sempre su un cartoncino pieno (`scheda`, `domanda`). Cartella di lavoro come per i caroselli di base, più `film-g/`:

```sh
FILM=3 FILM_TEL=1 MOVES=36 OUT=film-g/ node tools/e2e/hub-giochi.mjs scopa scala-40 dama scacchi quiz oca   # TV e telefono dello stesso momento
FERMI=1 FILM=3 FILM_TEL=1 MOVES=36 OUT=film-g/ node tools/e2e/hub-giochi.mjs tombola
node $N/copioni/evidenza.mjs film-g cucu; node $N/copioni/evidenza.mjs film-g cavadduzzu
node $N/profili/foto.mjs 'film/testo.html?q=1' te/1.png 1080 1350; node $N/profili/foto.mjs 'film/evidenza.html?q=c-1' ev/c-1.png 1080 1920
node $N/profili/foto.mjs film/evidenza-insieme.html insieme.png 1500 2150      # tutte insieme; coperte/ = le copertine delle raccolte
python3 $N/evidenza.py . coperte pronte-storie pronto-b0
```

I film cambiano a ogni lancio: prima di fotografare si guarda quale fotogramma usare e si aggiorna il numero in `evidenza.html`.

## Le leghe (L1, 24/12/2026)

`film/testo.html?s=leghe&q=1…8` (carosello), `film/evidenza.html?q=l-1…l-5` (storie), `profili/tondi.html?q=leghe` (copertina della raccolta). Le
schermate stanno in `lega/` nella cartella di lavoro. Prima `npm run build`:

```sh
SCENA='{"lega":"La briscola di casa","nomi":["Giulia","Nonna","Marco"],"animali":["volpe","gufo","orso"],"apre":"2026-12-20T17:31:00","giorni":["2026-12-20T21:40","2026-12-22T21:10","2026-12-23T21:30"],"vince":["Giulia","Nonna","Nonna"],"fine":["2027-01-31","22:00"]}' node $N/copioni/lega.mjs lega
python3 $N/leghe.py . pronto-leghe      # legge le/1…8.png, le/cop.png, ev/l-1…l-5.png
```

Con `SCENA` `lega.mjs` salva anche `tel0/001` (i giochi del modulo), `tel1/002` (chi entra) e `tel0/004` (l'invito); senza, resta come per R5.
