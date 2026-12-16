# Passaggio: la produzione della campagna a un altro agente (16/12/2026)

Per l'agente che produce i contenuti della campagna di lancio di Desco. Il piano l'ha scritto l'agente `audit-ripresa` e
Sergio te lo ha passato il 16/12 perché lo esegua. Qui trovi che cosa fare, nell'ordine, con gli strumenti già pronti
e provati.

Da leggere prima, per intero: [`direzione-creativa.md`](direzione-creativa.md) (che cosa e perché),
[`prompt-produzione.md`](prompt-produzione.md) (i prompt), [`LEGGIMI.md`](LEGGIMI.md) (regole della campagna), e
`CLAUDE.md` alla radice del repository.

## Regole che non si discutono

- **Crediti.** Budget 800 su un saldo di 959,64 (16/12): non scendere sotto 160. Prima di ogni gruppo di generazioni
  stima il costo (`estimate_image_cost`, `estimate_video_cost`, `estimate_audio_cost`) e controlla che stia nella sua
  voce del budget (§8 di `direzione-creativa.md`). Dopo ogni gruppo leggi il saldo (`balance`) e scrivilo nel registro
  in fondo a questo file. **Regola della campagna: nessuna generazione senza il via di Sergio.** Se il messaggio con cui
  Sergio ti passa il lavoro non dice che puoi spendere, chiediglielo prima della prima generazione.
- **Interfaccia.** L'AI non disegna mai l'interfaccia di Desco. Le TV si generano con lo schermo verde e sopra si monta
  la partita vera (`tools/campagna/schermo.py`). I telefoni si vedono di spalle o di sbieco.
- **Testi.** Non dentro le immagini: si aggiungono al montaggio (`tools/campagna/grafica.mjs`). Seguono la skill
  `scrittura-desco`: niente trattino lungo; mai «soldi», «scommessa», «vincita»; mai «gratis per sempre», «senza
  pubblicità», «niente acquisti».
- **Nel repository** vanno solo documenti e strumenti. Restano fuori, nella cartella di lavoro della tua sessione: video,
  immagini generate e audio. Restano fuori anche gli indirizzi di Higgsfield (upload, cloudfront, firme X-Amz), l'id
  dell'account e i nomi delle voci personali dell'account. Prima di ogni commit cerca questi indirizzi e nomi nelle
  modifiche.
- **Con Sergio.** Niente pagine private (artifact): immagini, video e audio gli arrivano in chat con `SendUserFile`. Le
  scelte gliele fai vedere: fotogrammi veri per ogni opzione, poi la domanda.
- **Persone.** Nessun personaggio umano ha i nomi dei computer di Desco (Nonna Ada, Zio Pino, Lella, Tonino, Rosa, Gigi).
  Nessuna carta fisica copiata da mazzi in commercio.

## Strumenti pronti (provati il 16/12)

| Strumento | Che cosa fa |
|---|---|
| `tools/campagna/schermate.mjs sincro` | Registra TV (1600×900) e telefono (400×860 dentro un riquadro 600×1290) nella stessa partita contro il computer. `GIOCO=briscola`, `GIOCO=cucu`, `GIOCO=tombola` per altri giochi, `COMPUTER=<n>`, `MOSSE=<n>`, `OUT=<cartella fuori dal repository>`. Scrive `<gioco>-tv.webm`, `<gioco>-tel.webm` e `<gioco>.json` con `ritardoTv` (ms tra la partenza del telefono e quella della TV) e gli istanti delle mosse |
| `tools/campagna/schermo.py` | Trova lo schermo verde nella clip, ci piega sopra la registrazione vera, la segue se la camera si muove (`--segui verde`), lascia davanti mani e oggetti (`--chiave`). Con `--prova f.png` scrive solo il primo fotogramma. Vuole OpenCV |
| `tools/campagna/grafica.mjs <cartella>` | Scritte trasparenti (9:16 e 4:5) con le frasi del piano, chiusura con logo e motto (9:16, 4:5, 16:9), cartello «La TV è il tavolo» con le schermate vere, cartello con le cornici vuote per i video veri. Con un file JSON fa altre scritte |
| `docs/campagna/pagina/img/` | 22 schermate vere di oggi (TV 1600×900, telefoni 600×1290) |

Preparazione della sessione (una volta):
```sh
npm run build                       # schermate.mjs usa dist/
pip install opencv-python-headless  # per schermo.py; non è una dipendenza del progetto
```

## Ordine di lavoro

### 0. Registrazioni vere (0 crediti)

```sh
OUT=<lavoro>/reg/ node tools/campagna/schermate.mjs sincro                        # Scopa (sincro-*)
OUT=<lavoro>/reg/ GIOCO=briscola MOSSE=8 node tools/campagna/schermate.mjs sincro
OUT=<lavoro>/reg/ GIOCO=cucu MOSSE=6 node tools/campagna/schermate.mjs sincro
OUT=<lavoro>/reg/ GIOCO=tombola MOSSE=6 node tools/campagna/schermate.mjs sincro
node tools/campagna/grafica.mjs <lavoro>/g
```
Le mosse sono a caso: guarda le registrazioni e rifalle se la partita è noiosa. La schermata del QR per l'inquadratura
5.3 è `docs/campagna/pagina/img/tombola-tv-salotto.jpg`.

### 1. Ambienti e casting (circa 46 crediti)

Modello `nano_banana_pro`, 9:16, 2k. Prima i 6 ambienti vuoti (L1-L6), poi i 6 casting (C1-C6) con 3 proposte
ciascuno. Prompt in `prompt-produzione.md`. Controlla con la lista del §10 di `direzione-creativa.md`, scegli tu la
proposta migliore per ogni casting e manda a Sergio un foglio con le scelte.

### 2. Prova di resa (circa 70 crediti) e scelta del modello video

1. Fotogramma dell'inquadratura 1.1 (3 varianti), con L1 e C1 come riferimenti. Scegli la migliore.
2. Dallo stesso fotogramma, 5 s in 9:16 con `kling4_0` (1080p), `minimax_h3` (2K) e `seedance_2_5` (720p). Prompt di
   movimento da `prompt-produzione.md`.
3. Per ognuno: foglio dei fotogrammi (sotto, «Controllo») e `schermo.py --segui verde --chiave` con la registrazione
   della Scopa. Guarda soprattutto se lo schermo resta verde e fermo, le mani, i telefoni.
4. Manda a Sergio i tre video montati, con il modello che scegli e perché. Prosegui con quello, salvo diversa
   indicazione di Sergio. Scrivi la scelta nel registro.

Seedance 2.5 solo se vince nettamente, e al massimo per 3 inquadrature: costa il doppio. Se vince MiniMax H3, i crediti
risparmiati vanno al film 16:9 (§7 di `direzione-creativa.md`).

### 3. Le altre inquadrature (circa 230 crediti di fotogrammi e video, 140 di rifacimenti)

Per ogni scena: 3 varianti di fotogramma per inquadratura, controllo, poi il video della variante migliore. Ogni video
si controlla prima di montarlo; si rifà solo se fallisce un punto del controllo, cambiando il prompt (non lo si rilancia
uguale). Ordine: scena 1, 3, 2, 4, 5 (prima ciò che serve ai Reel indispensabili).

### 4. Voce e musica (circa 30 crediti)

Tre prove di voce sulla stessa frase (scelta di Sergio del 16/12: «Prova tre voci AI»), testo e voci in
`prompt-produzione.md`. Manda i tre audio a Sergio e aspetta la sua scelta prima di usare una voce. Intanto i 2 brani
di musica. Se nessuna voce suona italiana, i Reel escono senza voce: scritte, rumori di casa, musica.

### 5. La partita vera sulle TV

```sh
python3 tools/campagna/schermo.py --clip 1-1.mp4 --schermo reg/sincro-tv.webm --inizio 6 --segui verde --chiave --out 1-1-tv.mp4
python3 tools/campagna/schermo.py --clip 1-1.mp4 --schermo reg/sincro-tv.webm --prova 1-1-prova.png   # controllo degli angoli
```
- Se lo schermo verde nel video cambia o sparisce: `--angoli` dal primo fotogramma e `--segui punti`.
- Telefono visto di sbieco: `--schermo reg/sincro-tel.webm --ritaglio 0,0,400,860`.
- Per una foto (Stories, 4:5): prima `ffmpeg -loop 1 -t 1 -i foto.png -c:v libx264 -pix_fmt yuv420p foto.mp4`, poi
  `--prova`.
- Scegli `--inizio` in modo che, durante l'inquadratura, sulla TV arrivi una carta (istanti delle mosse in `<gioco>.json`,
  più `ritardoTv`).

### 6. Montaggio

Reel (1080×1920, 30 fps):

| Reel | Durata | Inquadrature | Scritta | Musica |
|---|---|---|---|---|
| Manifesto | 20 s | 1.1 · 2.1 · 3.1 · cornici con la Scopa vera (4 s) · 3.3 · 4.1 · chiusura | `t-manifesto`, poi `t-spiega` sulle cornici | B |
| Coppia | 12 s | 1.1 · 1.2 · 1.3 · chiusura | `t-coppia` | A |
| Nonna e nipote | 12 s | 2.1 · 2.2 · 2.3 · chiusura | `t-nonna` | A |
| Amici | 12 s | 3.1 · 3.2 · 3.3 · chiusura | `t-amici` | B |
| Telefono e TV | 17 s | 1.1 (3 s) · cornici con TV e telefono veri (11 s) · chiusura | `t-sincro` è già nel cartello | A |

Se avanzano tempo e crediti: «Da soli» (4.1, 4.2, 4.3, `t-soli`) e «Lontani» (5.1, 5.2, 5.3, `t-lontani`).

Cornici con i video veri: la TV parte `ritardoTv` dopo il telefono, quindi a parità di momento `-ss` della TV = `-ss`
del telefono meno `ritardoTv`/1000.
```sh
ffmpeg -loop 1 -t 11 -i g/cornici.png -ss 6.0 -i reg/sincro-tel.webm -ss 4.78 -i reg/sincro-tv.webm -filter_complex \
 "[2:v]scale=1000:562[tv];[1:v]crop=400:860:0:0,scale=446:960[tel];[0:v][tv]overlay=40:270:shortest=1[a];[a][tel]overlay=317:910:shortest=1,fps=30,format=yuv420p" \
 -t 11 cornici.mp4
```
Una scritta sopra una clip: `[clip][scritta]overlay=0:0:enable='gte(t,0.2)'`. La prima scritta entra entro 0,3 s.
Uscita: H.264 CRF 18, `-movflags +faststart`, AAC 160k, volume `loudnorm=I=-14:TP=-1.5:LRA=11`. ffmpeg di questo
ambiente non ha `drawtext`: le scritte sono i PNG di `grafica.mjs`.

Stories (6, 9:16, 6 s, piccolo zoom con `zoompan`): 1.1 con `t-manifesto`, 2.3 con `t-nonna`, 3.2 con `t-amici`, 4.2
con `t-soli`, 5.2 con `t-lontani`, il cartello `spiega`. Lascia libera la fascia per lo sticker del link (sotto il
centro).

Immagini 4:5 per il feed (5, 1080×1350): fotogrammi 1.1, 2.1, 3.1, 4.1, 5.2 ritagliati in 4:5 (o allargati con
l'outpaint), con la partita vera sulla TV e la scritta `t-…-4x5`.

### 7. Controllo e consegna

Controllo di ogni clip e di ogni montaggio, con la lista del §10 di `direzione-creativa.md`:
```sh
ffmpeg -v error -i clip.mp4 -vf "fps=2,scale=270:-2,tile=5x2" -frames:v 1 foglio.png
```
Consegna a Sergio in chat, un Reel alla volta appena pronto, poi Stories e immagini. A ogni passo: diario in
`docs/AGENT_HANDOFF.md`, messaggio in bacheca, registro dei crediti qui sotto, e lo stato dei contenuti in
`direzione-creativa.md` (che cosa è fatto, che cosa resta, che cosa non è verificato).

## Problemi noti

- Playwright registra il telefono a 400×860 nell'angolo in alto a sinistra del riquadro 600×1290: si ritaglia
  `crop=400:860:0:0`.
- Marketing Studio non parla italiano e ridisegna l'interfaccia: non si usa.
- Nelle prove del 15/12 i modelli hanno messo alberi di Natale e maglioni ovunque: il blocco INVERNO va solo dove serve, e
  «No Christmas tree in frame» resta nel prompt.
- `schermo.py` è stato provato su una clip finta con lo schermo che si muove e una mano davanti, non ancora su una clip
  generata.

## Registro dei crediti

| Data e ora | Passo | Spesi | Saldo |
|---|---|---|---|
| 16/12 | Partenza (dopo le prove del 15/12) | 0 | 959,64 |
| 16/12 | Saldo letto davvero alla partenza | 2 (spesi prima) | 957,64 |
| 16/12 | Ambienti L1-L6 e casting C1-C6 (24 immagini) | 48 | 909,64 |
| 16/12 | Fotogramma 1.1, tre varianti | 6 | 903,64 |
| 16/12 | Prova dei tre modelli video sulla 1.1 (Kling 18,75, MiniMax 10, Seedance 35) | 63,75 | 839,89 |
| 16/12 | Tre voci di prova | 0,9 | 838,99 |
| 16/12 | Sosta: Sergio sceglie modello e voce | 0 | 838,99 |
| 16/12 | Scelte di Sergio: Seedance 2.5 per i video; voce Leo, calma, con le pause (frasi registrate una per una e unite al montaggio) | 0 | 838,99 |
| 16/12 | Voce Leo: prove energiche (5) e calme (6), Eleven v4 | 3,22 | 835,77 |
| 16/12 | Fotogrammi delle 14 inquadrature, 3 varianti ciascuna (42 immagini) | 84 | 751,77 |
| 16/12 | Video delle 14 inquadrature, Seedance 2.5 720p 5 s | 490 | 261,77 |
| 16/12 | Musica A e B, 60 s, ElevenLabs Music v2.5 | 17,44 | 244,33 |
| 16/12 | Sergio: altri 202 crediti per il go-to-market, saldo minimo 42 | 0 | 244,33 |
| 16/12 | Fotogrammi di trailer di Natale, sbirciatore e tombola (9 immagini) | 18 | 226,33 |
| 16/12 | Immagini per le inserzioni (10, una scartata: schermo del telefono verso la camera) | 20 | 206,33 |
| 16/12 | Video delle 9 inquadrature nuove, MiniMax H3 5 s | 90 | 116,33 |
