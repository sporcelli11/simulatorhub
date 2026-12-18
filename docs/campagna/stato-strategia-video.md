# Strategia video di Desco: stato al 17/12/2026 e passaggio al prossimo agente

Lavoro fermato da Sergio il 17/12 mattina: si riparte da un altro account con un altro agente. **Non generare niente
finché Sergio non dà un via nuovo.** Questo file dice dove sta tutto, che cosa è fatto, che cosa resta e in che ordine.
La strategia completa (regole, ricerca, schede) è in `docs/campagna/strategia-video.md`; qui c'è lo stato.

## 1. Da dove si parte

- 16/12 sera Sergio ha bocciato i video della prima produzione («Non ci siamo ancora»). Le cause: telefoni e schermi
  inventati dall'AI, prodotto mostrato prima del problema, un solo formato e una sola voce.
- Regola chiave di Sergio: non video che mostrano Desco, ma storie in cui le persone **riconoscono un problema di casa,
  scoprono Desco e vogliono provarlo**.
- Regola di produzione: l'AI fa solo persone e ambienti, **mai telefoni accesi, TV accese o scritte**. Gli schermi
  vengono solo da registrazioni vere di Desco, montate sopra (lo dice anche la guida UGC di Higgsfield).
- **Indicazione nuova del 17/12 (da applicare a tutto):** i testi non spiegano mai che cos'è Desco. Ogni video deve
  dire in chiaro che cosa fa il prodotto: si gioca a carte e giochi da tavolo dal browser, la TV (o il computer) è il
  tavolo, il telefono di ognuno tiene le sue carte, non si installa niente, si gioca insieme, a distanza o da soli.

## 2. Dove sta tutto

| Che cosa | Dove |
|---|---|
| Pagina privata della strategia (ricerca, 5 filoni, 10 schede, tutorial, controllo qualità) | https://claude.ai/artifact/N9jRWdKvgkUWXuFNDrkK1z, ultima versione 1797442189-2bfa (con la ricerca Apify) |
| Sorgente della pagina (senza la sezione Apify) | `/mnt/project-files/campagna/strategia-video/` |
| Ricerca Apify, dati grezzi | `/mnt/project-files/campagna/ricerca-video-apify/` |
| Strategia nel repo | `docs/campagna/strategia-video.md` |
| Video a 0 crediti, piani di montaggio, registrazioni | `/mnt/project-files/campagna/asset/video-zero-crediti/` |
| Fotogrammi del pilota | `/mnt/project-files/campagna/asset/pilota-dove-le-metto/` |
| Video di esempio che spiega un prodotto (da Sergio) | `/mnt/project-files/campagna/riferimenti/video-esempio-spiega-prodotto.mp4` |
| Annuncio del modello Muse Video 2 | `/mnt/project-files/campagna/riferimenti/higgsfield-muse-video-2.png` |
| Copie di tutti gli asset Higgsfield | `/mnt/project-files/campagna/asset/` (indice del thread «Salvare gli asset di Higgsfield») |
| Strumenti | `tools/campagna/registra.mjs`, `tools/campagna/monta.mjs`, `tools/campagna/grafica.mjs`, `tools/campagna/schermate.mjs` |

## 3. Fatto

### Ricerca
- Video social guardati a mano (YouTube, fotogrammi): serate giochi con i tipi di giocatori, l'amico che rovina la
  partita, la tombola in famiglia, la vista dalla TV (Jackbox), il tutorial ufficiale di Jackbox. TikTok e Instagram
  chiedono l'accesso; ricerca poi completata con Apify da un altro thread.
- Esito Apify (thread «Analizzare video social con Apify»): il segreto sul telefono è il motore dei giochi di gruppo
  più visti, quindi la **scheda 7 diventa la più importante e va girata con persone che reagiscono**; il tutorial
  (scheda 9) va fissato sul profilo ma non porta persone nuove (le piattaforme TV+telefono stanno a 237 viste di
  mediana); nel pilota scritta della situazione ferma in alto, riprese lunghe, rumore della stanza al posto della
  musica; scheda 4 confermata (si può girare dal vero con una persona sola); due idee nuove: «Le regole di casa tua»
  (con Desco la variante si sceglie prima) e «Tre giochi per la Vigilia» (da salvare).

### Flusso vero del prodotto (verificato nel codice e con Playwright)
TV: sito → «Usa questo schermo come TV» → «Siediti al tavolo» con codice di 5 lettere e QR. Telefono: inquadra il QR
→ «Come ti chiami?» → «Siediti». Il primo è capotavola: «Scegli il gioco», poi «Via!». Gli altri: «Sono pronto».
Sul telefono le proprie carte e «Tocca a te»; sulla TV il tavolo, mai le carte di nessuno. A distanza: «Invita» →
«Manda il link». La TV può essere il browser della TV, un computer collegato o un telefono trasmesso.
**L'indirizzo provvisorio del sito contiene il cognome di Sergio: va sempre coperto nei video.**

### Tre video a 0 crediti (registrazioni vere, nessuna generazione)
| File | Durata | Contenuto |
|---|---|---|
| `09-come-si-comincia.mp4` | 29 s | Tutorial in 6 passi: TV, QR, nome, capotavola sceglie, «Via!», ognuno le sue carte; chiusura «Prova adesso, dal browser, senza installare niente» |
| `07-le-tue-carte.mp4` | 11 s | «La TV è il tavolo.» «Il telefono è la tua mano.» «Tocchi la carta e va sul tavolo.» |
| `10-da-lontano.mp4` | 16 s | «Tuo fratello è lontano?» Invita, Manda il link, lui entra «da Berlino», Tombola insieme |

Volume: tutorial e scheda 7 a circa -15/-16 LUFS, scheda 10 a -21 LUFS (da alzare). Sergio non li ha ancora commentati.
Limiti noti: sono solo schermi, senza persone; per la nuova indicazione mancano un'apertura che dica che cos'è Desco
e testi che spieghino il prodotto. Non verificato: ascolto in cuffia, resa su un telefono vero.

Come si rifanno: `node tools/campagna/registra.mjs <cartella> [ingresso] [link]` registra TV e telefoni insieme con
i tempi dei passi; `node tools/campagna/monta.mjs <piano.json> <uscita.mp4>` monta (schemi tv, tv+1, tv+2, 1, 2;
`copri` sfoca l'indirizzo; effetti sui tempi della scena; volume a -16 LUFS). I piani dei tre video sono accanto ai
video. Suoni: Epidemic Sound dalla libreria di Higgsfield (`search_sound_effects`, `download_sound_effect`, 0 crediti).

### Pilota «Dove le metto le carte?» (scheda 1): fermo ai primi fotogrammi
Storia: cena di Natale, la tavola è piena, la carta finisce nel sugo; Marta: «Aspetta. La mettiamo lì.»; schermata
vera della TV con il codice; la famiglia sul divano vista dalla TV, telefoni di dorso; il nonno: «Carico!»; schermata
vera telefono + TV; chiusura.

Fotogrammi fatti con gpt_image_2_6 (1 credito l'uno), stessa casa e stessa famiglia:

| File | Job Higgsfield | Uso |
|---|---|---|
| `A1-tavola.png` | d74a2799-b262-48ad-b348-b0a7ad89c409 | apertura, tavola più naturale |
| `A2-tavola.png` | 719ffd10-a9f5-451c-b1df-e7852d330dda | apertura, carta nel sugo più visibile (consigliata) |
| `B-marta.png` | d081627b-f49f-4267-990d-7133b001dd0e | Marta alza la mano: «Aspetta. La mettiamo lì.» |
| `C-divano.png` | 09471563-351d-4e74-a241-57bfb306da1d | dalla TV, famiglia sul divano, telefoni di dorso |
| (scartato) | bb4b53f0-1395-45be-8ccf-5ebae1f59949 | come C ma Marta con il maglione verde |

Riassunto in `primi-fotogrammi.jpg`. **Scelta aperta:** A1 o A2 per l'apertura (consigliata A2); la domanda a Sergio è
stata ritirata quando ha fermato il lavoro. Prompt in inglese: personaggi descritti (zia sui sessanta, capelli corti
ramati, occhiali; nonno sugli ottanta, baffi bianchi, cardigan marrone; Marta sui trenta, capelli lunghi ricci,
maglione rosso scuro, orecchini a cerchio; uomo sui trentacinque, barba corta, maglione scuro), luce calda da sera di
Natale, 35 mm, «no phones, no TV, no screens, no text, no logos» (in C: telefoni solo di dorso). I prompt esatti sono
nei job (`get_project_asset_prompt` o la libreria di Higgsfield).

## 4. Crediti Higgsfield
- Via di Sergio per il pilota: circa 62 crediti, saldo mai sotto 42 (regola data quando il saldo era 116,33).
- Spesi nel pilota: 5 crediti (5 immagini). Saldo letto il 17/12: **5.995 crediti** (il conto è stato ricaricato o
  rinnovato; il tetto del pilota resta quello deciso da Sergio finché non ne dà un altro).
- Prezzi visti: Kling 4.0 720p 5 s 12,5 crediti; Seedance 2.5 480p 3/s, 720p 7/s; gpt_image_2_6 1 credito.
- **Novità da provare (indicazione di Sergio del 17/12): «Muse Video 2»** (Higgsfield con Meta), in offerta sul
  piano Ultra a 1 credito al secondo invece di 2,75. Controllare con `models_explore` il nome del modello, durate,
  ingressi (primo fotogramma, riferimenti) e la qualità su persone e mani prima di sceglierlo al posto di Kling 4.0.

## 5. Da fare, in quest'ordine
1. **Riscrivere i testi perché spieghino Desco.** Prendere come modello il video di esempio di Sergio (sono stati
   guardati solo i fotogrammi, non l'audio): ogni passo ha un titolo grande e corto che dice la funzione («CREA
   SCHEDA», «CONDIVIDI», «ESPLORA»), sotto l'interfaccia vera che si muove, passaggi veloci con scie di movimento,
   chiusura sul marchio con una frase. Per Desco: una frase d'apertura che dice che cos'è («Carte e giochi da tavolo
   sulla TV. Le tue carte sul telefono.»), poi le funzioni una per una (si gioca dal browser, la TV è il tavolo, il
   telefono è la tua mano, si entra con il QR, a distanza con un link, da soli contro il computer, 28 giochi).
   Usare la skill `scrittura-desco` e mostrare i testi a Sergio prima di montare.
2. Fare un **video che spiega il prodotto** sul modello dell'esempio, con le registrazioni vere (`registra.mjs` +
   `monta.mjs`, aggiungendo titoli grandi e passaggi più veloci). 0 crediti.
3. Rimontare i tre video a 0 crediti con i testi nuovi; alzare il volume della scheda 10.
4. Pilota: far scegliere a Sergio A1 o A2, poi provare Muse Video 2 su una clip (pochi secondi, pochi crediti) contro
   Kling 4.0; animare le 3 clip con il modello scelto, montare con le due schermate vere, scritta della situazione
   ferma in alto, rumore della stanza, chiusura che dice che cos'è Desco. Controllo qualità con le domande della pagina.
   Prezzare il lipsync prima di usarlo (la battuta di Marta può anche restare fuori campo).
5. Scheda 7 con persone che reagiscono (la più forte secondo la ricerca), poi le altre schede solo con un via nuovo.
6. Ogni nuova generazione: copia in `/mnt/project-files/campagna/asset/` e avviso al thread degli asset.

## 6. Regole che restano
Mai «soldi», «scommessa», «vincita»; mai «gratis per sempre», «senza pubblicità», «niente acquisti»; Sette e mezzo e
Mercante in fiera fuori dalle inserzioni a pagamento; niente copie di video altrui; niente trattino lungo nei testi;
niente nomi dei giocatori-computer (Nonna Ada, Zio Pino, Lella, Tonino, Rosa, Gigi) per persone; indirizzo del sito
sempre coperto; decisioni di Sergio sempre mostrate con immagini vere; nessun credito senza il suo via.

## 7. Revisione del 17/12 (dopo il passaggio): pilota scartato, metodo nuovo, piano in attesa del via

Sergio ha guardato A1 e A2 e li ha bocciati: le carte sono tenute in modo irreale. Chiede supervisione vera (direttore
creativo e controllo qualità prima di approvare), Higgsfield Marketing Studio come primo riferimento, tutti i modelli
video valutati, e **nessuna generazione senza la sua approvazione con la stima dei crediti**.
Pagina privata con revisione, piano e prezzi: https://claude.ai/artifact/RqLCNSjtJsd9nr8mhBUuLN

**Esito della revisione: A1, A2, B e C si scartano tutti.** Errori trovati guardando i fotogrammi:
- A1: mano che schiaccia un mazzetto sul tavolo con le dita aperte; carte corte con dorso da poker; albero in campo
  (escluso dalla direzione creativa); la carta nel sugo non si vede; tutti ridono a bocca aperta.
- A2: carta pizzicata a mezz'aria che non tocca il sugo; due mani con maniche diverse da direzioni impossibili;
  ventaglio tenuto dal basso con le facce verso il tavolo; lo stesso uomo con la barba due volte; vestito della zia
  diverso da A1.
- B: mano corretta ma gesto «fermi» invece di indicare la TV; nonno nella stessa posa in tutte le immagini.
- C: quattro telefoni tenuti allo stesso modo; uomo su un bracciolo che non regge; nonno con gli occhiali solo qui; a
  tavola sette persone, sul divano quattro.
Causa: immagini nate da un testo solo, senza riferimenti, e controllo fermo a «cinque dita».

**Metodo nuovo.** Riferimenti veri per mani e carte (chieste a Sergio 4-5 foto di mani con carte italiane, senza visi);
carte di Desco come riferimento per dorso e formato; scena di Briscola con tre carte in mano; scheda per ogni
personaggio e foto per ogni stanza prima delle scene; azione scritta per ciascuno; controllo al 200% con 12 domande
(mani, presa, carte, gesto, visi, vestiti, stanza, telefoni, TV, oggetti, video ogni mezzo secondo, storia senza
audio); correzione a zona con maschera; a Sergio arrivano i promossi con accanto gli scartati e il motivo.

**Film previsti** (problema → proposta → schermi veri → si gioca → chiusura): 1 «Dove le metto le carte?» (tavola
piena, TV sul mobile), 2 «Non sbirciare» (divano, TV al muro), 3 «Manca una carta» (cucina, TV piccola), 4 «Siamo in
troppi» (tavolino, portatile collegato alla TV). Prima il film 1 fino in fondo.

**Higgsfield, verificato il 17/12 senza generare** (prezzi per 5 s, 9:16, salvo dove indicato):
- Marketing Studio: 649 modelli pronti in tre gruppi (movimento grafico, foto di prodotto, effetti); il video in un
  colpo solo dura 12-15 s e costa 60 crediti (720p, 12 s) o 195 (1080p, 15 s). Non ha una funzione che organizza una
  campagna a scene con gli stessi personaggi. Uso previsto: movimento grafico per il video che spiega e le chiusure.
- Ads Studio: inserzioni ferme con testo a partire da una marca letta dal sito. Chiede di creare prima la marca; si
  aspetta il dominio nuovo (non gli si dà l'indirizzo provvisorio con il cognome).
- Video: Muse Video 2.0 5 crediti (solo 720p, il fotogramma è un riferimento e non il primo fotogramma esatto);
  MAGI-2 12,5 (1080p); Kling 4.0 18,75 (1080p); Seedance 2.5 35 (720p) o 80 (1080p); FLUX 3 Video 40; Grok Video 1.5
  40; Cinema Studio 3.0 65.
- Immagini: Nano Banana 3 0,75 (2k, maschera per correggere una zona); Seedream 5.5 1,5 (schede dei personaggi);
  Nano Banana Pro 2; GPT Image 2.6 alta qualità 2.

**Via chiesto a Sergio: passi 1 e 2, tetto 170 crediti.** Passo 1 (80): prova «mani e carte» su tre modelli, 6 schede,
2 stanze, 6 fotogrammi chiave con due varianti. Passo 2 (90): lo stesso fotogramma animato con Muse 2.0, MAGI-2,
Kling 4.0 e Seedance 2.5, più una prova di Marketing Studio. Il film 1 completo (50-320 crediti secondo il modello) si
chiede dopo il passo 2. **Finché Sergio non risponde, niente si genera.**

In parallelo, a 0 crediti: rimontare i tre video con titoli grandi e l'apertura che dice che cos'è Desco. Il video
d'esempio non ha voce (solo musica): controllato con una trascrizione automatica. Il file arrivato da WhatsApp è lo
stesso video. Le cartelle `/mnt/project-files/…` di §2 in questa sessione non esistono: i quattro fotogrammi si
riscaricano da Higgsfield con i job di §3.

## 8. Passi 1 e 2 fatti il 17/12 (via di Sergio, tetto 170 crediti)

**Spesi 106,75 crediti** (saldo da 5.995 a 5.888,25): immagini circa 24, video 83,75.

### Passo 1 · pre-produzione del film 1 «Dove le metto le carte?»

- **Modello di immagine**: Nano Banana 3 (0,75 crediti a 2k). Nella prova delle mani tiene tre carte con una presa
  naturale e, con le carte di Desco come riferimento, rifà dorso e facce fedeli. Nano Banana Pro ha inventato facce
  e messo carte francesi in tavola; GPT Image e Seedream sono accettabili ma più cari.
- **Schede**: sei persone (Luca, Marta, nonno, zia, ragazza, bambino) e due ambienti (sala con la tavola, divano
  visto dalla TV), usati come riferimento in ogni fotogramma.
- **Sei fotogrammi chiave approvati dal controllo qualità**: K1 tavola piena, K2 carta sul bordo del piatto, K3 Marta
  indica la TV, K4 la famiglia sul divano con i telefoni, K5 da dietro il divano con la TV verde, K6 nonno e bambino.
- **Scarti e motivi**: K3 prima versione (pollice all'indietro verso il lato sbagliato, non verso la TV); K5 prima
  versione (mancava la ragazza: errore del mio copione, non del modello); K5 seconda (entrata la ragazza, sparita la
  zia). Corretti rigenerando dal fotogramma con un'istruzione sola per volta.
- **Riserve da sapere**: il dorso delle carte cambia un poco tra K1 e K2; la parete e la finestra di K4 non sono
  uguali a quelle di K1 (è il controcampo, ma va tenuto d'occhio); in K4 la macchina da presa sta dove sta la TV,
  quindi chi guarda la TV guarda in camera: l'inquadratura va spostata di lato.

### Passo 2 · confronto dei modelli video (stesso fotogramma K2, 5 secondi, stessa istruzione)

| Modello | Crediti | Uscita | Esito |
|---|---|---|---|
| MAGI‑2 | 12,5 | 1080p | **Promosso.** Parte dal fotogramma esatto, la mano alza la carta, cerca posto e la posa; carta rigida, cinque dita in ogni fotogramma guardato. |
| Muse Video 2.0 | 5 | 720p | Buono per le bozze. La carta scivola invece di alzarsi e l'inquadratura non parte dal fotogramma esatto (l'immagine è solo un riferimento). |
| Seedance 2.5 | 35 | 720p | Buono quanto MAGI‑2, ma costa quasi il triplo a risoluzione più bassa. |
| Kling 4.0 | 18,75 | 1080p | **Scartato.** La carta si piega come gomma e diventa una striscia mentre la mano la alza. |

Seconda prova con MAGI‑2 sulla scena di gruppo (K4): sei persone, visi e vestiti stabili per 5 secondi, gesti
piccoli e credibili. Con riserva: il nonno guarda in camera (vedi sopra) e il telefono del bambino a terra mostra un
riflesso che sembra uno schermo acceso.

**Marketing Studio non provato**, per scelta: il video costa almeno 60 crediti, dura almeno 12 secondi e ridisegna
schermi e scritte, cioè proprio quello che la campagna vieta (gli schermi vengono solo dalle registrazioni vere). I
suoi modelli pronti si scelgono da una galleria: se Sergio vuole vederne uno, lo sceglie lì e si prova con un via a
parte.

### Consegna e pulizia

File consegnati a Sergio in chat (sei fotogrammi, cinque video, uno zip con schede, ambienti, prove e scarti). Il
progetto «Desco film 1 prove 17-12» è cancellato da Higgsfield. **Le generazioni però restano nella libreria**:
verificato subito dopo, i file rispondono ancora. Le toglie Sergio a mano dagli Assets, insieme ai quattro fotogrammi
del pilota del 16/12 e ai due riferimenti caricati (le carte di Desco). Nel repository non entra nessun file generato.

**Regola da ora** (Sergio, 17/12): a ogni consegna di materiale generato si scrive anche il messaggio pronto per
Claude in Chrome con l'elenco di ciò che va cancellato a mano dalla libreria.

### Che cosa serve per andare avanti

1. Il sì di Sergio ai sei fotogrammi e al modello (MAGI‑2).
2. La sua scelta sulla proposta di LEG: etichetta AI, niente bambini generati, niente finte testimonianze
   (`docs/organizzazione/consegne/legale/controllo-materiali.md`). Il film 1 oggi ha un bambino e una ragazza.
3. Stima per il film 1 con MAGI‑2: circa 8 inquadrature da 5 secondi, due tentativi a testa, più le correzioni dei
   fotogrammi: **circa 220 crediti**. Senza un nuovo via non si genera niente.

## 9. I tre video rimontati (17/12/2026, 0 crediti)

Sergio ha dato il via al nuovo montaggio. Le registrazioni e i piani del 16/12 non c'erano più (erano fuori dal
repository), quindi TV e telefoni sono stati registrati di nuovo con `tools/campagna/registra.mjs`.

| File | Durata | Che cosa cambia |
|---|---|---|
| `09-come-si-comincia.mp4` | 32 s | Sei passi numerati, titoli grandi |
| `07-le-tue-carte.mp4` | 17 s | «La TV è il tavolo», «Il telefono è la tua mano», «Tocchi una carta e va sul tavolo» |
| `10-da-lontano.mp4` | 23 s | «Un amico è lontano? Mandagli il link», la Tombola insieme; tolto «da Berlino» |

- Tutti cominciano con una scheda di 3 secondi: «Carte e giochi da tavolo sulla TV. Le tue carte sul telefono.»
  (`apertura` nel piano di `monta.mjs`).
- Titoli a 84 px (prima 62), numero accanto al titolo, righe bilanciate.
- Suoni: quelli veri di Desco (`apps/hub/src/suoni.js`: carta, turno, fine) rifatti come file, al posto di quelli di
  Epidemic Sound. Così non resta il dubbio di LEG sulla licenza. Nessuna musica: si aggiunge su Instagram.
- Volume misurato: -16,8, -18,3 e -17,4 LUFS (il limitatore tiene i picchi sotto -1,5 dB).
- Chiusura: «Gioca dal browser», «Non installi niente.». L'indirizzo entra quando c'è il dominio; fino ad allora gli
  indirizzi di prova sulla TV e nel foglio «Invita» sono sfocati (`copri`).

Non verificato: ascolto in cuffia, resa su un telefono vero, zone coperte dai pulsanti di Instagram e TikTok. Niente
è stato generato né caricato su Higgsfield: non c'è niente da cancellare dalla libreria.

## 10. Linguaggio nuovo in grafica animata (17/12/2026, 0 crediti)

**Che cosa ha detto Sergio.** I tre video del §9 non lo convincono: sembrano contenuti generici, e i dispositivi finti
non sono accettabili. Vuole scritte che si muovono, animazione 2D e 3D, carte, telefoni, TV e interfacce animati, il
testo come parte del racconto, e solo schermate vere del prodotto. Ha chiesto di valutare Higgsfield contro la
produzione in locale e di vedere una sequenza di 15-20 secondi prima di rifare la campagna.

**Che cosa non andava nei tre video.** Erano registrazioni dello schermo con un titolo sopra: chi guarda vede
un'interfaccia, non capisce l'idea. Niente ritmo, niente gerarchia, i primi due secondi non fermano nessuno.

**Le cinque regole del linguaggio nuovo.**
1. Una frase per volta, grande, che entra parola per parola e fa parte della scena.
2. Si parte dal problema al tavolo (manca una carta, non c'è posto, qualcuno sbircia) e si arriva a Desco.
3. TV e telefoni sono oggetti in 3D semplici e puliti; dentro ci sono solo schermate vere, catturate da una partita vera.
4. Il gesto che spiega il prodotto è uno: la carta parte dal telefono e arriva sulla TV, nel punto esatto in cui la
   mette il gioco.
5. Ogni movimento spiega qualcosa. Niente effetti messi per bellezza.

**La sequenza dimostrativa** (`desco-dimostrazione-v1.mp4`, 20 s, 1080×1920, 30 fotogrammi, audio a -16,5 LUFS; mandata
a Sergio in chat, non nel repository): tre frasi sul problema (0-3,3 s), le carte formano la TV (3,3-5,2 s), «La TV è
il tavolo.», «Il telefono è la tua mano.», «Le tue carte le vedi solo tu.» con gli altri telefoni che si girano, quattro
giocate vere di una Briscola (Giulia, Sara, Marco, Paolo) con la carta che vola dal telefono alla TV, i nomi di nove
giochi, la chiusura con logo e «Il tuo tavolo da gioco.». Pagina della proposta per Sergio (privata):
https://claude.ai/artifact/PhCNXh5YqBLCfHbieYLGzo

**Strumento per scena.** After Effects e Blender qui non ci sono; Three.js è già in `node_modules`. Scritte, dispositivi,
schermate e volo della carta si fanno in locale (`tools/campagna/movimento/`): il risultato è esatto, si corregge al
fotogramma e non costa crediti. Higgsfield non sa tenere ferme scritte e interfacce: resta solo per un'eventuale
apertura con persone vere e per la musica, sempre con il via di Sergio e la stima dei crediti.

**Riferimenti.** Letti (non guardati) articoli su Apple «Don't Blink», Buck, il video di Figma sulle trasformazioni
3D, ManvsMachine, Ordinary Folk, le indicazioni di TikTok per gli annunci, Jackbox e AirConsole. Con Apify, su
richiesta di Sergio, 99 pin di Pinterest e 45 progetti di Behance (solo titoli e link, immagini non guardate; spesa
stimata 0,25 $, non misurata). I dati grezzi non sono nel repository.

**Che cosa non va ancora.** Il telefono mostra la carta sul suo tavolo un attimo prima che arrivi sulla TV; la TV è
ferma tra 5 e 7 s; il suono è sintetico (i suoni di Desco più colpi e soffi), senza musica; i modelli dei dispositivi
sono semplici; nella chiusura manca il dominio. **Non verificato:** su un telefono vero, dentro Instagram e TikTok,
zone sicure (testo tenuto tra x 120-960 e y 270-1250 secondo misure di terzi).

**Che cosa si aspetta.** Il parere di Sergio: se questo è il linguaggio della campagna e che cosa correggere. Poi si
sistema la sequenza e si rifanno i tre video così. I tre video del §9 non si pubblicano.

## 11. Sequenza corretta e tre video nel linguaggio nuovo (17/12/2026, 0 crediti)

Sergio ha visto la sequenza del §10 («così mi piace molto di più») e ha dato il via alle correzioni e ai tre video.

**Correzioni alla sequenza** (`desco-dimostrazione-v2.mp4`, 20 s):
- il telefono non mostra più la carta sul suo tavolo prima che arrivi sulla TV: fra la partenza e l'arrivo c'è uno
  strato «misto» (il tavolo di prima, la mano di dopo), fatto con due catture vere;
- fra 5 e 7 secondi la TV si gira piano, un riflesso attraversa il vetro e quattro anelli segnano i posti dei giocatori;
- la TV ha due piedi al posto del blocco centrale, i telefoni hanno i tasti sul fianco.

**I tre video** (1080×1920, 30 fotogrammi, mandati a Sergio in chat, non nel repository):

| Video | Durata | Che cosa racconta | Schermate vere usate |
|---|---|---|---|
| `desco-come-si-comincia.mp4` | 17 s | «Stasera si gioca. Niente da installare.» Poi quattro passi: apri Desco sulla TV, inquadri il codice, scegli il gioco, dai il via | TV con codice e QR, «Come ti chiami?», «Cambia gioco», salotto con «Via!», tavolo della Briscola |
| `desco-le-tue-carte.mp4` | 16,8 s | «A carte c'è chi sbircia. Qui no.» La mano entra nel telefono, ognuno vede solo le sue, sulla TV c'è solo il tavolo, la carta si vede quando la giochi | le quattro mani, il tavolo sulla TV prima e dopo la giocata |
| `desco-da-lontano.mp4` | 17,2 s | «Non siete nella stessa stanza. Si gioca lo stesso.» Apri un tavolo, mandi il link, chi è lontano entra, giochi una carta e la vede sul suo telefono | salotto, foglio «Invita», «Come ti chiami?», «Sono pronto», la Briscola in due sui telefoni |

Volume: -18,8, -16,5 e -16,5 LUFS (la sequenza -16,4). Picchi fra -0,6 e -1,5 dBFS.

**Scelte da sapere.**
- Nelle catture è nascosta la riga con l'indirizzo del server di prova (sulla TV «oppure apri …», nel foglio «Invita»
  sotto il codice). È l'unico intervento sulle schermate; quando c'è il dominio si cattura di nuovo con la riga.
- In «Da lontano» si vede una sola giocata: la carta che chiude la presa fa ripescare subito, e sul telefono di chi
  l'ha giocata non esiste la mano con una carta in meno.
- In «Come si comincia» il telefono è spento finché non inquadra il codice: la fotocamera non è una schermata di
  Desco e non si disegna. Dopo «Siediti» si passa a «Cambia gioco» senza mostrare il salotto.
- Le etichette «qui» e «lontano» riprendono le parole del foglio «Invita» («Chi è qui», «Chi è lontano»).

**Non verificato.** Nessuno dei quattro video è stato visto su un telefono vero né dentro Instagram e TikTok; il suono
non è stato ascoltato (solo misurato); l'angolo della carta sul telefono in «Da lontano» è stimato a 4 gradi. Manca
ancora il dominio nella chiusura e la musica (il suono è sintetico).

**Strumenti:** `tools/campagna/movimento/` (leggere il suo `LEGGIMI.md`).

## 12. «Come si comincia» dal telefono e musica (17/12/2026, 6,4 crediti)

**Correzione di Sergio.** «Apri Desco sulla TV» non è giusto: non c'è un'app per le TV, quindi nessuno parte dalla
TV. **Si parte sempre dal telefono**: si sceglie il gioco, si tocca «Collega la TV» e il tavolo va sulla TV, poi si
invitano gli altri. Vale per tutti i materiali della campagna.

**Il video rifatto** (`desco-come-si-comincia.mp4`, 18,3 s): «Stasera si gioca. Niente da installare.», poi
1. «Scegli il gioco dal telefono» (elenco dei giochi, «Con gli amici», «Come ti chiami?», salotto);
2. «Colleghi la TV» (tocco su «Collega la TV», la TV scende con «Siediti al tavolo», la pillola diventa «TV collegata»);
3. «Inviti gli altri» (foglio «Invita» con QR e «Manda il link», arrivano tre telefoni, sulla TV tutti «Pronto»);
4. «Dai il via» (tocco su «Via!», il tavolo della Briscola sulla TV, le mani sui telefoni).

Fra il tocco su «Collega la TV» e la TV accesa c'è l'elenco delle TV del telefono (Chromecast): non è una schermata
di Desco e non si disegna. Nel browser di prova quel tocco apre il foglio d'aiuto «Trasmetti il tavolo sulla TV», che
nel video non si vede.

**Musica.** Sergio ha dato il via senza chiedere di nuovo per i crediti della musica. Generate con Higgsfield
(ElevenLabs Music v2.5, solo strumentale, 22 s, mandolino e chitarra) due varianti: 6,4 crediti. Nei quattro video c'è
la prima, a metà volume sotto i suoni; il letto sintetico è tolto. Volume fra -15,7 e -16,3 LUFS, picchi sotto -0,5
dBFS. I due file sono stati mandati a Sergio in chat e non sono nel repository. **Non ascoltata**: solo misurata.

**Resta da fare.** Parere di Sergio sui quattro video; il dominio nella chiusura; cancellare a mano i due file audio
dalla libreria di Higgsfield (messaggio per Claude in Chrome dato in chat).

## 13. Annunci reel e carosello (18/12/2026, 0 crediti)

Sergio ha chiesto i materiali che mancano: annunci per Instagram e TikTok (la priorità), caroselli di spiegazione con
immagini ferme e video virali. Tutto nel linguaggio approvato, solo schermate vere, in locale.

**Tre annunci reel** (1080×1920, 30 fotogrammi, musica approvata, volume -16 LUFS, picchi sotto -1,8 dBFS):
- `desco-annuncio-mazzo.mp4` (11,6 s): «Il mazzo è rimasto a casa.» / «Le carte sono già qui.»;
- `desco-annuncio-natale.mp4` (11,6 s): «A Natale si gioca a carte.» / «Quest’anno sulla TV.»;
- `desco-annuncio-lontano.mp4` (9,9 s): «Chi è lontano gioca lo stesso.», «Mandi un link.», «E giocate dal telefono.».

I primi due hanno lo stesso corpo (la TV scende, quattro telefoni, «La TV è il tavolo.», «Il telefono è la tua
mano.», due giocate vere, sei nomi di giochi, chiusura) e cambiano solo l'attacco: servono a provare quale ferma di
più chi scorre. Pagine `tools/campagna/movimento/ad.html` e `ad3.html`.

**Carosello di spiegazione** (7 schede 1080×1350, formato 4:5): copertina «Le carte di casa, sulla TV.»; «La TV è il
tavolo.»; «Il telefono è la tua mano.»; «Si comincia dal telefono.» (scegli il gioco, colleghi la TV, inviti gli
altri); «Anche da lontano.»; «28 giochi della tradizione.»; chiusura con «Gioca dal browser». Pagina
`tools/campagna/movimento/carosello.html`.

**Video virali**: non fatti. Servono idee da far scegliere a Sergio; quelli con persone vere passano da Higgsfield e
chiedono prima il suo via con la stima dei crediti.

**Non verificato**: nessuno dei materiali è stato visto su un telefono vero o dentro Instagram e TikTok; il QR nella
scheda 4 e nell'annuncio porta all'indirizzo di prova e va rifatto quando c'è il dominio.

**Correzione di Sergio (18/12).** L'annuncio di Natale deve far vedere la Tombola, non la Briscola. Rifatto:
`desco-annuncio-natale-tombola.mp4` (12,5 s) con catture vere della Tombola (`cattura5.mjs`): «A Natale si gioca a
tombola.», «Quest’anno sulla TV.», «La TV è il tabellone.», «Il telefono è la tua cartella.» (il banco tocca «Estrai»
due volte), «Tombola!» con «Tombola di Paolo» sulla TV, poi i giochi delle feste. Regola che ne viene: **ogni annuncio
mostra il gioco di cui parla**.

**Annunci con Higgsfield.** Sergio vuole annunci virali fatti con Higgsfield nello stesso concetto. Proposta: scene
girate con l'AI solo per le persone e l'emozione (mai schermi leggibili: telefoni di spalle o fuori fuoco), e il
prodotto sempre con le schermate vere montate in locale. Prezzi letti il 18/12: immagine chiave 1 credito, prova 5 s a
480p 15 crediti, 5 s a 1080p 80 crediti (Seedance 2.5). Si aspetta il via di Sergio sul pilota.


## 14. Nuova direzione: riferimenti, tipografia in movimento, musica e voce (18/12/2026)

**I cinque reel di riferimento di Sergio** (rjmclok, motions.games) sono quasi tutti contenuti di persone vere con la
prova del gioco, non effetti pesanti: una persona che parla in camera con oggetti in 3D che spuntano sopra la testa a
tempo con la voce; contorni che seguono i corpi; etichette a pillola con il nome del gioco; riquadri con il gioco vero;
schermo diviso a metà (gioco sopra, persone sotto) con le parole che si accendono una per volta sulla linea di
mezzo e la parola chiave in giallo; tagli circa ogni secondo; l'indirizzo in una pillola alla fine. Per Desco si
prendono: parole sincronizzate con la voce, contorni e etichette agganciati ai dispositivi, schermo diviso con il
tavolo vero e le persone, e sempre la prova vera. I file dei riferimenti restano fuori dal repository.

**Demo del nuovo livello** (`tools/campagna/movimento/demo2.html`, 18,6 s, 0 crediti): parole in rilievo che entrano
a colpi e cambiano posto, scintille che nascono da un gesto, contorni e etichette agganciati, le carte che diventano
la TV, il tuffo nella TV con i nomi dei giochi. Controllata fotogramma per fotogramma (sovrapposizioni tolte), −16 LUFS,
picchi −1,7 dBFS. Non vista su un telefono vero né dentro Instagram o TikTok.

**Lavoro ibrido.** Higgsfield (Marketing Studio, preset hypermotion e mixed media; Seedance 2.5) solo per persone,
oggetti, lettere in 3D e sfondi: i preset ridisegnano il prodotto, quindi le schermate vere si montano sempre in
locale (three.js, tipografia, contorni, scintille, montaggio). Supercomputer di Higgsfield è un agente sul loro sito
(piano a pagamento), non un calcolatore: con il connettore si usano gli stessi modelli. Un reel con persone generate
costa circa 300-400 crediti; si fa solo con il via di Sergio.

**Musica e voce.** Quattro musiche fatte su misura (7,56 crediti, permesso di Sergio per la musica): a-7f90 sotto
«mazzo», «lontano» e la demo, a-9738 sotto «Natale con la Tombola». La voce (elevenlabs v4, voce di catalogo, mai le
voci personalizzate dello spazio di lavoro) costa circa 0,7 crediti a ripresa: si aspetta il via di Sergio.

**Correzioni di Sergio (18/12, dopo la demo).** La demo gli piace. Le parole si scrivono tutte in stampatello
maiuscolo (fatto nella demo). I video che parlano di Natale, di tombola o dei giochi delle feste hanno una musica
natalizia (nuova musica n-4766, 1 traccia, sotto l'annuncio della Tombola). Propone anche dei presentatori generati
(«pseudo influencer») che presentano Desco: entrano nel piano di Marketing Studio, con l'etichetta di contenuto
generato con l'AI, senza somigliare a persone reali e senza mai mostrare uno schermo inventato.

**Altre correzioni di Sergio (18/12).** Le scritte si leggono poco sullo sfondo verde: ora ogni parola sta su una card
scura con il bordo d'oro, tranne i nomi che volano nel tunnel. «Le carte di casa» diventa «Il tuo mazzo di carte».
Nell'annuncio della Tombola ci sono decorazioni di Natale senza albero: neve leggera, un filo di lucine in alto,
stelline che brillano accanto alla TV.

**Piano con Marketing Studio (prezzi letti il 18/12).** Un video Marketing Studio di 15 s in verticale costa 195
crediti a 1080p e 52,5 a 480p (prova). Formati proposti: presentatore generato che parla in camera (UGC) con le
schermate vere montate sopra; schermo diviso con il tavolo vero sopra e le persone generate sotto; oggetti e lettere
in 3D (motion) come sfondo. Ogni presentatore generato porta l'etichetta di contenuto creato con l'AI, non somiglia a
persone reali e non mostra mai uno schermo inventato. Niente si genera senza il via di Sergio.

**Demo, terza correzione (18/12).** La Tombola con le decorazioni va bene. Nella demo la musica si fermava a metà
(a-7f90 finisce verso i 10 s) e le scritte sparivano di colpo lasciando vuoti: nuova musica continua di 38 s (p-f4ff,
si usano i primi 18,6 s), ogni frase resta finché entra la successiva ed esce in mezzo secondo senza girarsi.

**Quattro prove con Marketing Studio (18/12, via di Sergio, circa 195 crediti).** 1) Presentatore generato
(Marketing Studio, modo UGC, avatar di catalogo «Niko»); 2) amici sul divano (Seedance 2.5) sotto, TV vera sopra;
3) Natale con la Tombola (Marketing Studio UGC, avatar «Sofia», lucine e ghirlanda, niente albero); 4) sfondo 3D di
carte, dadi, domino e scacchi (Seedance 2.5) con il telefono vero al centro. Tutte a 480p, 15 s più la chiusura,
con «Contenuto creato con l’AI» in basso. Trascrizione automatica: 1 e 3 parlano italiano (lingua riconosciuta al
97-98%); nella 2 le voci degli amici sono parole inventate, quindi sono abbassate fino al «Scopa!». Nella 3 il
telefono della presentatrice mostrava per un attimo uno schermo inventato: è coperto dal telefono con la cartella
vera. Pronuncia di «Desco», «briscola», «burraco», «tombola» da ascoltare.
