# Direzione creativa e piano di produzione (16/12/2026)

Risponde alla richiesta di Sergio del 16/12, «Revisione direzione creativa e produzione contenuti AI». I contenuti non
devono sembrare fatti con l'AI. Si raccontano il prodotto e la convivialità, non la tecnologia. La TV si vede davvero,
i telefoni si usano come li usa la gente e le voci italiane sono vere. Il budget è di circa 800 crediti, da spendere
oggi, e **nessun credito si spende prima del via di Sergio su questo piano**. Questo documento supera il piano con
Seedance 2.0 Mini di [`piano-800-crediti.md`](piano-800-crediti.md) (le sue tabelle dei prezzi restano valide).

**16/12, più tardi: Sergio passa l'esecuzione a un altro agente.** Istruzioni passo per passo in
[`passaggio-produzione.md`](passaggio-produzione.md), prompt in [`prompt-produzione.md`](prompt-produzione.md). Per la voce
Sergio ha scelto di provare tre voci AI (§5).

## 1. Che cosa resta del materiale fatto (esame del 16/12)

Fotogrammi esaminati: le 6 clip del pilota R1, la famiglia A16, il nonno R13, la pubblicità Marketing Studio, i due
casting, il Reel R1 montato e il video «telefono e TV in sincronia».

| Materiale | Esito | Motivo |
|---|---|---|
| Clip AI di R1 (A01, A02, A03, A14, A15, A16), A16 famiglia, R13 nonno | Si butta | Tutti guardano in camera, la TV non si vede mai, telefoni accesi rivolti verso di noi, facce esagerate, Natale in ogni scena |
| Pubblicità Marketing Studio | Si butta | Interfaccia inventata, telefono mostrato in camera, accenti italiani sbagliati |
| Casting del gruppo e di Giulia | Si butta | Volti da catalogo. Si rifà il casting con persone comuni |
| Reel R1 montato | Si tiene la grafica | Restano il cartello finale, i caratteri, il metodo di montaggio |
| «Telefono e TV in sincronia» (R19) | Si tiene | È Desco vero. La versione nuova apre con la coppia sul divano |
| 22 schermate vere, `tools/campagna/schermate.mjs`, montaggio ffmpeg | Si tiene | Zero crediti, la parte più credibile della campagna |
| Voce Bram | Solo riserva | Bella voce, ma non è madrelingua |

Crediti già spesi sulle prove: 84,6, che ci hanno insegnato che cosa non fare. Il saldo è 959,64.

## 2. Direzione creativa

**Idea.** Desco è il tavolo di casa che torna a riempirsi. Ogni scena mostra un momento in cui si gioca davvero: la TV
è il tavolo che vedono tutti, il telefono è la mano di ognuno.

**Frasi.** Il motto resta «Desco. Il tuo tavolo da gioco.». La spiegazione sta in una riga: «La TV è il tavolo. Il
telefono è la tua mano.». Le aperture sono frasi che si dicono a tavola:

| Contenuto | Frase |
|---|---|
| Manifesto | «Stasera si gioca.» |
| Coppia sul divano | «Le tue carte le vedi solo tu.» |
| Nonna e nipote | «Briscola in cucina, come una volta.» |
| Amici a tavola | «Chi perde, sparecchia.» |
| Da soli | «Da solo? Il computer gioca con te.» |
| Lontani | «Lontani, allo stesso tavolo.» |
| Chiusura di tutti | Logo, «Il tuo tavolo da gioco.», «Link in bio» |

Niente parole sulla tecnologia, niente promesse astratte, niente elenchi di funzioni. Mai «soldi», «scommessa»,
«vincita», né «gratis per sempre» o «senza pubblicità» (G19). Niente trattino lungo.

**Aspetto.** Fotografia di reportage domestico, non pubblicità patinata.

- Luce: finestra di sera, lampade calde accese, la luce verde della TV sui volti. Ombre vere, un po' di grana.
- Obiettivi da 35 e 50 mm, profondità di campo corta, fuoco sulle mani o sugli occhi.
- Case italiane vissute: termosifone, piastrelle o parquet consumato, sedie spaiate, centrini, fruttiera, libri,
  stendino in un angolo. Mai salotti da catalogo o futuristici.
- Persone comuni, età e corpi diversi, pelle con pori, rughe, occhiaie. Vestiti di casa. Niente modelli.
- Natale leggero: qualche luce calda, un panettone a tavola. Nessun albero in campo, così i contenuti valgono anche dopo
  il 6 gennaio.

**La TV.** È in quasi tutte le inquadrature larghe: appesa al muro in salotto, sul mobile in sala da pranzo, piccola sul
mobile della cucina. Inquadrata di fronte, di lato, in prospettiva. Le persone guardano la TV, poi il telefono, poi si
guardano tra loro. **L'AI non disegna lo schermo**: la TV si genera accesa su un verde scuro uniforme (il colore del
panno di Desco, così la luce sui volti è già giusta) e al montaggio ci si mette sopra la registrazione vera della
partita, piegata sugli angoli della TV. Prova fatta il 16/12 con zero crediti (ffmpeg `perspective` con maschera). Se la
camera si muove, OpenCV segue gli angoli (installato nella sessione). Per questo le inquadrature con la TV hanno la
camera ferma e nessuno passa davanti allo schermo.

**I telefoni.** Lo schermo guarda chi gioca, mai la camera. Gli adulti toccano con l'indice dell'altra mano, i ragazzi
con il pollice. Impugnature vere: il telefono appoggia sulle dita, il polso è dritto. Niente mani che galleggiano. Se
lo schermo si vede, è di sbieco e ci va sopra la registrazione vera del telefono; altrimenti non si vede affatto.

**Gesti e pose.** Una persona sdraiata sul divano, due sedute, una su una sedia in cucina, amici intorno al tavolo,
famiglia in posizioni diverse e quasi mai di fronte alla camera. Micro-espressioni: il sorriso trattenuto, lo sguardo
da sopra gli occhiali, la mano che copre il telefono, il gomito nel fianco. Mai bocche spalancate.

**Carte vere.** Non si vedono: le carte sono sul telefono. Se una scena le chiede, sono disegnate da zero, mai copiate
da mazzi in commercio.

## 3. Le 15 inquadrature

Cinque scene da tre inquadrature. Su ogni TV va la partita vera indicata.

| Scena | Inquadrature | Sulla TV |
|---|---|---|
| 1. La coppia sul divano (35-45 anni, salotto, TV al muro) | Totale alle spalle del divano · medio di lato: lui sbircia, lei stringe il telefono al petto e ride · primo piano di tre quarti: lui alza gli occhi alla TV | Scopa |
| 2. Nonna e nipote in cucina (TV piccola sul mobile, moka sul fuoco) | Totale · dettaglio dell'indice della nonna con gli occhiali sul naso · medio: il nipote ride col pollice, la nonna lo guarda da sopra gli occhiali | Briscola (da registrare) |
| 3. Gli amici a tavola (sei amici dopo cena, TV sul mobile in fondo) | Totale dall'angolo · medio: uno copre il telefono, l'altro prova a guardare · primo piano: pollice veloce, poi braccia al cielo | Cucù |
| 4. Da soli | Uomo sui 50 sdraiato con la coperta, telefono con due mani sopra il petto · donna sui 30 in poltrona con il tè · totale del salotto con una persona sola e la TV | Scopa contro il computer |
| 5. Lontani e come si entra | La figlia a Milano sul letto · il padre a casa con la TV · dettaglio: il telefono inquadra il QR della TV | Tombola, schermata del QR |

## 4. Modelli scelti

Scelti per il realismo, non per il prezzo, tra quelli disponibili sull'account (prezzi verificati il 15-16/12, 9:16).

| Lavoro | Modello | Perché | Crediti |
|---|---|---|---|
| Casting, ambienti, fotogrammi | Nano Banana Pro (2k) | Fotorealismo, fino a 14 riferimenti: stessi volti e stessa stanza in tutte le inquadrature | 2 a immagine |
| Video da fotogramma, scelta in prova | Kling 4.0 (1080p, 5 s) | Movimento umano credibile, mani stabili | 18,75 |
| | MiniMax H3 (2K, 5 s) | Espressioni del viso, costa poco | 10 |
| | Seedance 2.5 (720p, 5 s) | La resa migliore, costa molto: al massimo 3 inquadrature | 35 |
| Formati 4:5 e 16:9 | Outpaint e reframe di Higgsfield | Allargare il fotogramma senza rigenerarlo | 1-3 |

Si scartano: Marketing Studio (non parla italiano, disegna l'interfaccia), Seedance 2.0 Mini (bastava per le prove, non
per questo livello), Cinema Studio 4.0 (80 crediti per 5 s, niente in più per scene domestiche).

## 5. Voce e suono

Su Higgsfield nessuna voce è indicata come italiana madrelingua: tutte sono voci inglesi che parlano anche italiano.

- **Proposta del 16/12**: la voce la registra una persona vera (Sergio o qualcuno del gruppo) con il telefono, in una stanza
  silenziosa: 6 frasi brevi. Zero crediti; la pulisco io (rumore, equalizzazione, volume a -14 LUFS).
- In alternativa si provano tre voci AI su una frase (meno di 3 crediti) e Sergio sceglie a orecchio. **Scelta di
  Sergio del 16/12: si provano le tre voci AI** (testo e voci in `prompt-produzione.md`).
- Nelle scene nessuno parla in sincrono con la bocca. Si sentono ambiente, risate e musica. Le grida del gioco
  («Scopa!») solo con voci vere.
- I Reel funzionano anche senza audio: il messaggio sta nelle frasi scritte al montaggio.

## 6. Contenuti per canale

| Canale | Formato | Che cosa | Note |
|---|---|---|---|
| Instagram Reels (priorità) | 9:16, 1080×1920, 12-20 s | 5 Reel | Testi nella fascia centrale: 250 px liberi in basso, 200 in alto, 120 a destra |
| TikTok | 9:16 | Gli stessi Reel | La prima inquadratura parte già nel mezzo dell'azione |
| YouTube Shorts | 9:16 | Gli stessi Reel | Titolo con la frase d'apertura |
| Instagram Stories | 9:16, 5-7 s a foto | 6 storie da fotogrammi | Spazio libero per lo sticker del link |
| Feed Instagram e Facebook | 4:5, 1080×1350 | 5 immagini con la TV vera | Una per scena |
| YouTube e sito | 16:9, 30 s | Film lungo | Secondario: solo se restano crediti |

## 7. Consegne e priorità

**Indispensabili oggi**

1. Reel «Stasera si gioca» (manifesto, 20 s): una inquadratura per scena, chiusura con il motto.
2. Reel della coppia sul divano (12 s).
3. Reel di nonna e nipote (12 s).
4. Reel degli amici a tavola (12 s).
5. Reel «Tocchi la carta, la TV la mette in tavola» (17 s): R19 vero, con l'apertura in salotto.
6. 6 Stories.
7. 5 immagini 4:5 per il feed.

**Se avanzano tempo e crediti**: Reel «Da soli», Reel «Lontani», film 16:9 da 30 s, carosello «Come si entra» in 3
immagini (QR, nome, carte).

## 8. Budget (800 crediti)

| Voce | Crediti |
|---|---|
| Casting: 6 personaggi con 3 proposte ciascuno, 5 ambienti vuoti | 46 |
| Fotogrammi chiave: 15 inquadrature con 3 varianti | 90 |
| Prova di resa: lo stesso fotogramma su Kling 4.0, MiniMax H3 e Seedance 2.5 | 64 |
| Video: 15 inquadrature da 5 s (calcolato su Kling 4.0) | 282 |
| Rifacimenti video (circa uno su due) | 140 |
| Formati 4:5 e 16:9 dei fotogrammi | 30 |
| Prove di voce e suoni | 10 |
| Musica: 2 brani da 60 s | 18 |
| Riserva (inquadrature nuove, ingrandimenti) | 120 |
| **Totale** | **800** |

Se nella prova vince MiniMax H3, i video costano circa 150 invece di 282 e i crediti risparmiati vanno al film 16:9.
Dopo gli 800 restano circa 160 crediti sull'account.

## 9. Ordine di lavoro

1. Registrazioni vere che mancano (Briscola sulla TV, QR della Tombola, telefoni), zero crediti.
2. Ambienti vuoti e casting. Controllo di volti e stanze.
3. Fotogrammi della prima scena e prova di resa sui tre modelli. **Mostro il risultato a Sergio** e scelgo il modello.
4. Fotogrammi e video delle altre scene, controllo di ogni clip, rifacimenti.
5. Partita vera sulle TV e sui telefoni, montaggio, testi, musica, voce.
6. Esportazione per canale e controllo finale.

## 10. Controllo prima di approvare ogni pezzo

- **Mani**: cinque dita, nessuna fusione, unghie e nocche credibili.
- **Telefono**: lo schermo guarda chi gioca, impugnatura vera, indice per gli adulti, pollice per i ragazzi, niente mani
  che galleggiano.
- **TV**: bordi dritti, schermo uniforme, nessuno che passa davanti, angoli fermi o seguibili.
- **Sguardi**: verso la TV, il telefono o un'altra persona. Mai in camera.
- **Volti**: pelle vera, stessa persona in tutte le inquadrature della scena.
- **Ambiente**: niente scritte, niente oggetti doppi, niente alberi di Natale in campo.
- **Movimento** (fotogrammi ogni mezzo secondo): niente deformazioni, niente oggetti che scivolano.
- **Interfaccia**: solo registrazioni vere di Desco.
- **Testi**: aggiunti al montaggio, nella fascia sicura del canale, secondo la skill `scrittura-desco`.
- **Suono**: nessun parlato italiano finto.

## 11. Stato della produzione (16/12)

- **Scelte di Sergio**: video con Seedance 2.5 (720p, 5 s); voce Leo di Eleven v4, letta calma, con le pause. Ogni frase
  è registrata da sola e le pause si mettono al montaggio. «Brian» non si può usare: su Higgsfield esiste solo dentro lo
  strumento che crea giochi e siti.
- **Fatti**: 14 inquadrature (manca la 5.1, vedi sotto), tutte con la partita vera di Desco sulla TV verde; 5 Reel
  (manifesto 20 s, coppia, nonna, amici 12 s, telefono e TV 17 s); 6 Stories da 5-6 s; 5 immagini 4:5. I file stanno
  fuori dal repository e Sergio li ha in chat.
- **Inquadratura 5.1** (la figlia a Milano): Seedance ha reso verde la finestra, perché la scena non ha una TV. Per il
  Reel «Lontani» si usa il fotogramma fermo con un leggero zoom.
- **Montaggio**: musica a -14 LUFS, abbassata sotto la voce; scritte e chiusura fatte con `tools/campagna/grafica.mjs`
  (corpo 54 nel 9:16, a capo scelti a mano dove la frase si spezzava male).
- **Non verificato**: come rendono i Reel caricati davvero su Instagram e TikTok; la voce in italiano ha un accento
  leggero.
- **Seconda parte** (Sergio: altri 202 crediti, saldo minimo 42): Reel «Da soli» e «Lontani» montati senza crediti;
  caroselli «Come si entra» e «I giochi» con le schermate vere; copertine; 9 immagini per le inserzioni (5 in 4:5, 4 in
  1:1); film 16:9 per YouTube e la TV; trailer «A Natale c'è posto per tutti» (28 s) e i Reel «Sbirciatore» e «Tombola
  col nonno», con MiniMax H3. Spesi 128 crediti, saldo 116,33.
- **Asset**: tutti i file stanno in due archivi su Higgsfield (finali; video, audio e registrazioni), copiati anche nella
  cartella dei file del progetto, così Sergio può cancellare le generazioni da Higgsfield.

## Non verificato

- La resa di Kling 4.0, MiniMax H3 e Seedance 2.5 su queste scene: la decide la prova di resa.
- Se i modelli video tengono lo schermo verde uniforme per 5 s. Se lo cambiano, la maschera lo copre comunque, ma
  nessuno deve passare davanti.
- Lo stesso volto in tre inquadrature diverse con i riferimenti di Nano Banana Pro.
- Una voce italiana vera: dipende da chi registra.
