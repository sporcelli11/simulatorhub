# Strategia video ripensata (16/12/2026)

Risponde alla richiesta di Sergio del 16/12 («Non ci siamo ancora»): i video prodotti oggi sono bocciati perché
mostrano Desco senza un problema da riconoscere. Pagina privata con ricerca, filoni, 10 schede, tutorial con schermate
vere e controllo qualità: https://claude.ai/artifact/N9jRWdKvgkUWXuFNDrkK1z (sorgente in
`/mnt/project-files/campagna/strategia-video/`). Nessun credito speso: saldo 116,33, minimo 42.

## Regole nuove (valgono per ogni video)

1. Si parte da un problema di casa (tavolo pieno, mazzo dimenticato, zio che sbircia, si è in tanti, chi è lontano).
   Desco entra perché un personaggio lo propone.
2. **Nessun telefono acceso, nessuna TV accesa, nessuna scritta generati dall'AI.** Lo dice anche la guida UGC di
   Higgsfield. Gli schermi arrivano dal montaggio, da registrazioni vere (`tools/campagna/schermate.mjs`), in
   controcampo a pieno schermo o come inserto. Inquadratura utile: la «vista dalla TV» (camera dove sta la TV, persone
   sul divano con i telefoni bassi).
3. Personaggi fissati con schede (Soul 2 + GPT Image 2.6) e una foto per stanza; prima il fotogramma approvato, poi la
   clip; clip da 4-5 s; camera ferma dove si può; bozza Seedance 480p (3 cr/s) o Kling 4.0 720p (2,5 cr/s), finale
   solo se passa il controllo.
4. Voci: battute brevi fuori campo o di spalle, voci italiane vere o ElevenLabs; un solo primo piano parlato con
   Sync Lipsync 3. Suoni dalla libreria Epidemic (0 crediti, flusso `sfx`). Niente narratore che descrive.
5. Scritta grande nei primi 2 secondi, chiusura su una battuta, poi logo e «Il tuo tavolo da gioco.» per 1,5 s.

## Come si entra davvero (verificato il 16/12 sul codice e con una partita di prova)

Sulla TV (browser della TV, computer collegato, o telefono trasmesso con Chromecast/AirPlay) si apre Desco e si tocca
«Usa questo schermo come TV»: la TV mostra «Siediti al tavolo», il codice di 5 lettere e il QR. Chi inquadra il QR
arriva a «Come ti chiami?» (nome e animale, «Siediti»); il primo è capotavola e tocca «Scegli il gioco»; gli altri
toccano «Sono pronto»; il capotavola tocca «Via!». Sul telefono «Tocca a te», sulla TV il tavolo. Da lontano:
«Invita», «Manda il link». La TV mostra l'indirizzo provvisorio del sito: il tutorial va girato con il dominio
definitivo.

## Proposta in attesa del via di Sergio

A 0 crediti: tutorial «Come si comincia» (scheda 9), «Le tue carte le vedi solo tu» (7), «Da lontano con un link» (10).
Pilota a crediti: «Dove le metto le carte?» (scheda 1), circa 62 crediti. Il resto (schede 2-6, 8) circa 245 crediti,
350 con un giro di correzioni. Alternativa più credibile: girare le scene con persone vere.

## Video a 0 crediti (16/12, sera)

Fatti con partite vere, senza generazioni: `tools/campagna/registra.mjs` registra TV e telefoni insieme (scene
`ingresso` e `link`), `tools/campagna/monta.mjs` li mette nelle cornici sul panno con una scritta per passo, i suoni
di Epidemic e la chiusura. L'indirizzo provvisorio del sito si sfoca con `copri` nel piano. Video e piani in
`/mnt/project-files/campagna/asset/video-zero-crediti/`: scheda 9 (29 s), scheda 7 (11 s), scheda 10 (16 s).
Non verificato: ascolto in cuffia, resa su un telefono vero.

## Stato e passaggio (17/12)

Lavoro fermato da Sergio per il passaggio a un altro account: stato completo, crediti, fotogrammi del pilota con la
scelta aperta, indicazione nuova sui testi (spiegare che cos'è Desco, video di esempio) e Muse Video 2 da provare in
`docs/campagna/stato-strategia-video.md`.
