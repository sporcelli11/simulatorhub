# Campagna di lancio di Desco

> **22/12/2026: vale [`piano-editoriale-22-12.md`](piano-editoriale-22-12.md)** (dal 23/12 al 19/1: calendario, storyboard,
> testi, stato dei pezzi) con i format, i testi e le misure di [`partyduels/`](partyduels/LEGGIMI.md). I contenuti si fanno solo dal gioco vero con [`../../tools/campagna/nativo/`](../../tools/campagna/nativo/LEGGIMI.md).
> Higgsfield non si usa più (Sergio, 22/12): crediti, prompt e piani di generazione qui sotto sono archivio.

> **17/12/2026**: stato e prossimi passi in [`stato-strategia-video.md`](stato-strategia-video.md); passaggio al nuovo
> account in [`../PASSAGGIO_NUOVO_AGENTE.md`](../PASSAGGIO_NUOVO_AGENTE.md); copie dei testi rimasti fuori in
> [`fuori-repo/`](fuori-repo/LEGGIMI.md).

Piano della campagna social di lancio per Natale (Reels, TikTok, Stories), preparato il 06/12/2026 per Sergio e
**aggiornato il 15/12/2026** sul Desco di oggi: schermate rifatte, funzioni e limiti allineati al codice, calendario nuovo
come proposta. È un piano: **nessun contenuto è stato ancora generato** e nessun credito Higgsfield è stato speso per
questa campagna. Strategia, piano ridotto e regola dei crediti sono decisioni di Sergio e non sono cambiati.

| File | Che cosa c'è |
|---|---|
| [`pagina/index.html`](pagina/index.html) | La pagina completa, con le schermate vere: audit delle funzioni, pain point, classifica, idee, storyboard, prompt, costi. Si apre nel browser (scaricare la cartella `pagina/` intera). La copia privata https://claude.ai/artifact/RsPM7TgKFWJVM4VJkzVJ9k è ferma al 06/12: vale quella del repository |
| [`contenuti.md`](contenuti.md) | 18 Reels/TikTok, 5 UGC, 3 cinematici, trailer, calendario: gancio, scene, didascalia, invito, clip usate |
| [`prompt-higgsfield.md`](prompt-higgsfield.md) | Stile comune, 11 personaggi e 34 clip (fotogramma + movimento), in inglese |
| [`adv-prova-80-euro.md`](adv-prova-80-euro.md) | **23/12.** Prima prova di pubblicità a pagamento, 80 euro in tutto: canale, Reel, date, stime, regole di stop. Niente speso |
| [`adv-pubblici-meta-tiktok.md`](adv-pubblici-meta-tiktok.md) | **24/12.** Lo stesso budget diviso per pubblico: chi gioca già a carte (Facebook e Instagram) e chi invita gli amici (Instagram, poi TikTok). Scelto da Sergio il 24/12 |
| [`adv-alternativa-tiktok.md`](adv-alternativa-tiktok.md) | **25/12.** Meta blocca la pubblicità dal profilo di Sergio: date e passi per cominciare da TikTok. Scelto da Sergio |
| [`direzione-creativa.md`](direzione-creativa.md) | **Vale dal 16/12.** Direzione creativa e piano di produzione: che cosa resta delle prove, aspetto, TV vera in scena, telefoni, 15 inquadrature, modelli scelti, voce vera, canali, consegne, budget da 800 crediti, controllo di ogni pezzo |
| [`passaggio-produzione.md`](passaggio-produzione.md) | Per l'agente che produce i contenuti: regole, strumenti, ordine di lavoro, comandi, montaggio dei Reel, consegna, registro dei crediti |
| [`prompt-produzione.md`](prompt-produzione.md) | Prompt in inglese della produzione del 16/12: blocchi comuni, 6 ambienti, 6 casting, 15 inquadrature con il movimento, prove di voce, musica |
| [`piano-800-crediti.md`](piano-800-crediti.md) | Gli 800 crediti messi a disposizione da Sergio il 15/12: prove a basso costo fatte (Fase 0, 84,6 crediti), che cosa si è imparato, prezzi verificati, voce nei video, il tavolo sulla TV, piano con Seedance 2.0 Mini e priorità a Instagram |
| [`prompt-ricerca-nome.md`](prompt-ricerca-nome.md) | Prompt per un altro agente sulla ricerca del nome (marchi, domini). Il nome scelto poi è Desco |
| [`../../tools/campagna/schermate.mjs`](../../tools/campagna/schermate.mjs) | Rifà le schermate di `pagina/img` dal Desco di oggi (sotto, «Schermate») |
| [`../../tools/campagna/schermo.py`](../../tools/campagna/schermo.py) | Monta la partita vera sullo schermo verde di una TV o di un telefono in una clip generata, anche con la camera che si muove (OpenCV) |
| [`../../tools/campagna/grafica.mjs`](../../tools/campagna/grafica.mjs) | Scritte e cartelli della campagna con il carattere e il logo di Desco (9:16, 4:5, 16:9) |

## Strategia in breve

- **Prima il problema, poi il prodotto.** Ogni video parte da una scena che tutti hanno vissuto a Natale (il mazzo da
  38 carte, il tavolino troppo piccolo, chi sbircia, il nonno che non sente il numero, manca il quarto) e mostra Desco
  come la cosa più naturale da fare: **la TV è il tavolo, le carte stanno sul telefono**.
- **Leva principale (scelta di Sergio, 06/12): chi quest'anno non torna a casa e la nostalgia a distanza.** Il trailer
  ha un momento in cui entra chi è lontano. Limite da dire con onestà: per parlarsi serve una videochiamata a parte, e
  il gioco a distanza non è ancora stato provato su reti vere.
- Tono natalizio, aspetto UGC (girato col telefono), schermate vere del prodotto. L'AI non disegna mai l'interfaccia:
  TV e telefoni nelle clip sono verdi, le schermate vere si montano dopo.
- **Dal 16/12 vale [`direzione-creativa.md`](direzione-creativa.md)**: reportage domestico e non spot, persone comuni in
  case vissute, la TV sempre in scena con la partita vera montata sopra, telefoni con lo schermo verso chi gioca, Natale
  leggero (nessun albero in campo), voce registrata da una persona vera, motto «Desco. Il tuo tavolo da gioco.».
- Regole: mai «soldi», «scommessa», «vincita»; niente schermate di concorrenti; Sette e mezzo e Mercante fuori dalle
  inserzioni a pagamento. I nomi dei computer al tavolo (Nonna Ada, Zio Pino, Lella, Tonino, Rosa, Gigi) non si usano
  per personaggi umani.

## Piano ridotto approvato (06/12) · circa 920 crediti + 280 di riserva

| Voce | Crediti |
|---|---|
| Casting (personaggi e ambienti) | 30 |
| 17 clip UGC | 450 |
| 5 clip «effetto wow» (Seedance 2.0 con Elements) | 235 |
| 2 clip cinematiche (C1, C2) | 165 |
| Voce e musica (Content Factory W1, W2) | 40 |

In più se ne può aggiungere **una sola** di queste: Short Drama ep. 1 in bozza (+150), Shorts Studio presentatore
(+140), due annunci UGC Marketing Studio (+150).

I 14 contenuti del piano ridotto, in ordine: 1 POV: in 8 con un mazzo · 2 I fagioli della tombola · 3 Trailer ·
4 L'amico che non vede le carte · 5 W1 · 6 «Da noi si fa così» · 7 **«Quest'anno non scendo»** (nuovo, distanza) ·
8 Il tavolo troppo piccolo · 9 Tombola col nonno · 10 **«La nonna in Puglia, il nipote a Berlino»** (nuovo, distanza) ·
11 Manca il quarto: Nonna Ada · 12 Organizzare una partita nel 2026 · 13 Il cugino che non torna · 14 Montaggio finale
e reazione vera.

Il calendario del 06/12 (11-24 dicembre) è superato. La pagina e `contenuti.md` hanno una **proposta del 15/12, da
approvare**: dal 19 dicembre al 6 gennaio, con i 14 contenuti del piano ridotto nello stesso ordine (i due nuovi sulla
distanza vanno ancora scritti). Regge solo se casting e pilota partono entro il 17/12. La stima dei crediti della pagina
resta quella del 06/12, fatta sul calendario di allora.

## Regola dei crediti Higgsfield

- **Tetto massimo: 1.200 crediti per tutta la campagna** (Sergio, 06/12). Il 15/12 Sergio ha messo a disposizione
  **800 crediti**: proposta di piano, prezzi verificati quel giorno e voci in [`piano-800-crediti.md`](piano-800-crediti.md).
- **Nessuna generazione senza il via esplicito di Sergio.** Il 15/12 Sergio ha dato il via alle prove a basso costo e,
  visto lo stile, al pilota R1 («Lo stile mi piace, vai avanti»): fatti per 84,6 crediti in tutto (Fase 0 in
  [`piano-800-crediti.md`](piano-800-crediti.md)). Prima di ogni fase successiva si mostra il risultato e il costo vero.
- **Priorità a Instagram** (Sergio, 15/12). Le clip si fanno con Seedance 2.0 Mini (1 credito al secondo, audio compreso)
  e due immagini di casting come riferimento. Marketing Studio non fa parlare in italiano: accenti sbagliati.
- Prezzi visti il 06/12 (cambiano: ricontrollare): MAGI-2 1080p 2,5 cr/s; Seedance 2.0 720p 4,5 cr/s; Seedance 2.5
  720p 7 cr/s; Cinema Studio 3.0 720p 5 cr/s; immagine gpt_image_2_6 0,75; Marketing Studio 15 s 75. Il 15/12 erano
  uguali, tranne l'immagine (1 credito).

## Prima di pubblicare

**Dal 17/12 vale [`../lancio/piano-di-lancio.md`](../lancio/piano-di-lancio.md)**: si lancia solo il sito (niente app
negli store, G24), dominio, ricevitore Cast da pubblicare, privacy e cookie con Iubenda, calendario dal 17 al 21/12.
Nei testi: «apri il sito dal browser», mai «scarica l'app».

- Marchio e dominio «Desco» da verificare (UIBM/EUIPO, classi 9, 28, 41). La TV del tavolo mostra l'indirizzo del sito:
  se il dominio cambia, le schermate si rifanno con `SITO=<nuovo dominio>` (sotto).
- Prove vere: il 14/12 Sergio ha visto il tavolo su una TV vera («si vede bene»). Il Chromecast diceva «Browser troppo
  vecchio»: corretto il 14/12 e provato con il Chromium del Chromecast, **non ancora su un Chromecast vero**. Da provare:
  AirPlay, iPhone (DA VERIFICARE SU IPHONE), la TV Samsung, una serata con un gruppo vero, il gioco da case diverse su
  reti vere.
- Le registrazioni dello schermo da montare nei video sono ancora da fare (sezione «Produzione» della pagina): l'aspetto
  è quello definitivo, si possono fare adesso.
- «Gratis» solo con il via di Sergio: oggi Desco è gratuito come scelta di lancio, non come promessa (G19). Mai «gratis
  per sempre», «senza pubblicità», «niente acquisti».

## Novità di Desco dal 06/12 che la campagna può usare (da decidere)

Proposte, non cambi al piano: le sceglie Sergio.

- **28 giochi invece di 11**, tra cui **Quiz delle feste** (da 2 a 30, domande di Natale), Mimi, Nomi, cose, città e
  il Gioco dell'oca per i gruppi grandi; Dama, Scacchi, Domino, Backgammon e Diecimila non sono più «in arrivo».
- **La TV legge ad alta voce i numeri della Tombola**: risponde al «nonno che non sente il numero» di R13. Non ancora
  provato su TV vere.
- **Il computer c'è anche nella Tombola**.
- **«Fai un giro di prova»** in ogni gioco: una partita guidata che insegna le regole giocando (U5 «Ti insegno la scopa in
  30 secondi»).
- **Nessuno bara**: a fine partita il tavolo manda a tutti la prova del mazzo sigillato (R2 e R7, chi sbircia).
- **Cucù con il re e il cavallo scoperti** (G23): il re blocca lo scambio, il cavallo lo fa saltare.
- **Regia sulla TV**: la frase del momento e gli annunci (Ambo, Scopa, Cucù) si vedono bene anche da lontano.

## Schermate

`pagina/img/` ha 22 schermate rifatte il 15/12 (TV 1600×900, telefono 600×1290), 4 nuove: `tombola-tv-ambo`,
`quiz-tv-partita`, `quiz-tel1-partita`, `p-tavolo-invita`. Si rifanno con:

```sh
npm run build
node tools/campagna/schermate.mjs            # tutte; oppure: pagine tombola cucu scopa sm quiz solo
```

Lo strumento apre partite di prova sul server di sviluppo con mosse a caso, quindi ogni giro dà momenti diversi: le
didascalie della pagina sono scritte per valere comunque. Le immagini si guardano prima di metterle nel repository.
Sulla TV si legge l'indirizzo del sito pubblicato (il browser lo vede sul computer locale, con un ponte https sulla
porta 443: servono openssl e i permessi per quella porta); senza, si legge 127.0.0.1 e lo strumento lo dice.
