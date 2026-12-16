# Piano da 800 crediti (proposta del 15/12/2026, da approvare)

Il 15/12 Sergio ha messo a disposizione **800 crediti** Higgsfield e ha chiesto di verificare che cosa ci sta, se nei
video c'è la voce che serve e se qualche contenuto fa vedere come si mette il tavolo sulla TV. Poi ha chiesto una fase di
prova a basso costo («PROVIAMO ORA»), con la priorità a Instagram. Il saldo del conto era di 1.044,24 crediti prima delle
prove e di 959,64 dopo: **spesi 84,6 crediti, dei 800 ne restano circa 715**.

**16/12: il piano con Seedance 2.0 Mini è superato** da [`direzione-creativa.md`](direzione-creativa.md): Sergio ha
chiesto contenuti che non sembrino fatti con l'AI, la TV in scena e voci italiane vere, con circa 800 crediti da spendere
il 16/12. Le tabelle dei prezzi e le lezioni della Fase 0 qui sotto restano valide.

## Fase 0: prove a basso costo (15/12, fatte)

| Prova | Modello | Crediti | Esito |
|---|---|---|---|
| Voce narrante del trailer, 14 s | Bram, Text to Speech V2 (ElevenLabs) | 0,6 | Da sentire con Sergio |
| «La TV si accende» (A16), famiglia, 5 s | Seedance 2.0 Mini 720p, audio compreso | 5 | **Lo stile piace a Sergio** («vai avanti») |
| Il nonno grida «Ambo!» (R13), 5 s | Seedance 2.0 Mini 720p | 5 | Stesso stile; la parola «Ambo!» va sentita |
| Pubblicità per Instagram, 12 s | Marketing Studio 480p, partito da due schermate vere della Tombola | 42 | **Accenti italiani tutti sbagliati** (Sergio); l'AI ricopia telefono e TV a modo suo |
| Casting di R1: gli otto amici e Giulia | gpt_image_2_6, qualità media | 2 | Volti tenuti in tutte le clip |
| Pilota R1 «POV: siete in 8 e c'è un mazzo solo», 6 clip da 5 s | Seedance 2.0 Mini 720p, casting come riferimento | 30 | Montato in 27 s con testi, schermate vere del Cucù e Bram |
| «Tocchi la carta sul telefono, la TV la mette in tavola» (R19), 17 s | Registrazione vera di una partita di Scopa | 0 | Idea di Sergio: telefono e TV si muovono insieme |

Che cosa si impara:
- **Seedance 2.0 Mini basta** per le clip UGC e per l'«effetto wow»: 1 credito al secondo con l'audio, contro 2,5 di
  MAGI-2 e 4,5 di Seedance 2.0. Con due immagini di casting come riferimento i volti restano gli stessi da una clip
  all'altra, senza fotogrammi iniziali.
- **Marketing Studio non serve per il parlato italiano.** Se lo si usa ancora, senza battute: la voce la fanno Bram o
  persone vere. Ridisegna anche l'interfaccia, contro la regola «L'AI non disegna mai l'interfaccia».
- **Gli schermi non si vedono nelle clip AI** (telefono girato verso chi lo tiene, TV di spalle o fuori campo): l'app
  entra con le schermate e le registrazioni vere, a tutto schermo. Niente scontorno del verde.
- La registrazione vera di telefono e TV costa 0 crediti e mostra il prodotto meglio di qualsiasi clip:
  `OUT=<cartella fuori dal repository> node tools/campagna/schermate.mjs sincro` registra i due video e il ritardo tra i
  due (`sincro.json`) per montarli allineati.

Come si montano i Reel: testi e schede si disegnano con il carattere di Desco (Parkinsans) e il panno verde, poi ffmpeg
mette insieme clip, testi, schermate, voce. Gli script della prova sono rimasti nella cartella di lavoro della sessione
(non nel repository); i video li ha Sergio in chat. La musica si aggiunge su Instagram.

## Prezzi verificati il 15/12

Preventivi chiesti a Higgsfield il 15/12 per una clip verticale 9:16 da 5 secondi. I prezzi cambiano: si
ricontrollano prima di generare.

| Che cosa | Modello | Crediti | Audio |
|---|---|---|---|
| Clip UGC | MAGI-2, 1080p | 12,5 (2,5 al secondo) | Sì, compreso nel prezzo |
| Clip «effetto wow», stessi volti | Seedance 2.0, 720p, qualità piena | 22,5 (4,5 al secondo) | Sì, compreso |
| Stessa clip, modo veloce | Seedance 2.0, 720p, `fast` | 12,5 (2,5 al secondo) | Sì |
| Prova economica | Seedance 2.0 Mini, 720p | 5 (1 al secondo) | Sì |
| Modello di base | Seedance 2.5, 720p | 35 (7 al secondo) | Sì |
| Bozza da rifinire | Seedance 2.5, 480p | 15 (3 al secondo) | Sì |
| Clip cinematica | Cinema Studio 3.0, 720p | 25 (5 al secondo) | Spento di base |
| Altro modello con suono | Kling 3.0 | 8,75 | Sì |
| Immagine (personaggio, fotogramma) | gpt_image_2_6 | 1 (era 0,75 il 06/12) | |
| Voce italiana, una frase di circa 150 caratteri | ElevenLabs v4 | 0,9 | |
| Voce, altri motori | Text to Speech V2 · Seed Audio 1.5 | 0,6 · 0,3 | |
| Musica originale, 60 secondi senza voce | ElevenLabs Music 2.5 | 8,7 | |
| Labiale su una clip (5 secondi) | Sync Lipsync 3 | 18 | |
| Pubblicità di Marketing Studio | 12 s a 480p · 15 s a 720p | 42 · 75 | Sì |

## La voce nei video

**Che cosa fanno i modelli.** MAGI-2 e Seedance 2.0 generano la traccia audio insieme al video, senza costi in più:
ambiente, risate, carte, passi. Possono anche far parlare i personaggi, ma il piano del 06/12 lo esclude («Niente
dialoghi generati: il labiale in italiano non è affidabile»). Non l'abbiamo provato.

**Che voci servono nei 14 contenuti.**
- Battute brevi: «NOVANTA!» e «Ambo!» (Trailer, R13), «Aspettate» (A14), «Girale verso di me!» (R6), «Giochiamo a
  cucù. Fino a 20.» (R1).
- Battute in dialetto: «Re bello vale!», «Per somma no!», «Napola sì!» (R11).
- Voce narrante: W1 (Content Factory) e, se si vuole, il Trailer e i due contenuti sulla distanza.

**Il buco.** Il piano dice «voce registrata» ma non dice chi la registra, né quando. Due prompt chiedono parole in
inglese: A14 «She says «wait»» e A16 «MATTEO says «oh»». Con l'audio acceso Giulia direbbe «wait».

**Proposta.**
1. Voce narrante con ElevenLabs in italiano: meno di 1 credito a frase. **Sergio ha scelto Bram** il 15/12 («attiva e
   coinvolgente»): voce preset di Higgsfield, `voice_type` `preset`, `voice_id` `549ff70a-3ee7-4f04-a4d9-89a24fab7709`.
   Provata in italiano il 15/12 con le frasi del trailer (0,6 crediti, Fase 0).
2. Battute brevi registrate da persone vere alla serata di prova (0 crediti), montate su inquadrature dove la bocca si
   vede poco o di spalle.
3. Labiale (Sync Lipsync 3, 18 crediti ogni 5 secondi) solo per un primo piano che lo chiede davvero.
4. R11 con i dialetti: persone vere, non AI.
5. Nei prompt: A14 dice «Aspettate» in italiano oppure niente parole; A16 «oh» va bene in italiano.

## Il tavolo sulla TV

Nessun contenuto fa vedere come il tavolo arriva sulla TV. A15 (tutti inquadrano il QR) fa vedere i telefoni che
entrano al tavolo; A16 (la TV si accende) salta il passaggio; le Storie «Come si comincia, in 3 schermate» dicono apri
il tavolo, inquadra il QR, scrivi il nome. È il passo dove la gente si blocca (Chromecast, AirPlay, TV di marche
diverse) e l'AI non lo può mostrare: servono schermate e riprese vere.

Come si fa oggi (`apps/hub/src/cast.js`):
- **Chromecast o Google TV**: al tavolo si sceglie «TV» in «Dove si vede il tavolo». La TV mostra il tavolo, le carte
  restano sul telefono. Funziona da Chrome sul computer, da Chrome su Android con il ricevitore registrato e dall'app
  Android. Corretto il 14/12, non ancora provato su un Chromecast vero.
- **iPhone, iPad, Mac**: AirPlay, «Duplica schermo». Quello schermo diventa il tavolo e si gioca con gli altri
  telefoni. Non provato.
- **TV o computer con il browser**: si apre il sito e si sceglie «Usa questo schermo come TV». La TV mostra codice e
  QR.

Proposta, 0 crediti: un contenuto «Desco sulla TV in 3 modi» (reel di 15 secondi, una ripresa vera per modo) e un
quarto passo nelle Storie «Come si comincia»: apri il tavolo, **metti il tavolo sulla TV**, inquadra il QR, scrivi il
nome. Si gira quando le prove su Chromecast e iPhone sono fatte: la ripresa è anche la prova. Le schermate dei passi si
rifanno con `node tools/campagna/schermate.mjs tv`.

## Il piano dopo la Fase 0 (proposta del 15/12, da approvare)

Con Seedance 2.0 Mini al posto di MAGI-2 e Seedance 2.0, e con la priorità a Instagram:

| Voce | Quante | Crediti |
|---|---|---|
| Casting: personaggi e ambienti che mancano | circa 15 immagini | 15 |
| Clip UGC e «effetto wow», Seedance 2.0 Mini 720p | 27 clip da 5 s | 135 |
| Clip cinematiche C1 e C2 (Cinema Studio 3.0, oppure Mini a 10) | 2 | 50 |
| Voce italiana (Bram e battute) | circa 40 frasi | 20 |
| Musica originale, solo se non basta quella di Instagram | fino a 3 brani | 26 |
| **Prima ripresa di tutto** | | **246** |
| Già spesi nella Fase 0 | | 85 |
| Riserva per rifare le clip e per un labiale | | 469 |
| **Totale** | | **800** |

Ordine proposto: R1 (pilota già montato), R19 (telefono e TV, 0 crediti), R14, Trailer, R6, R13, poi gli altri come nel
calendario. La riserva grande lascia spazio a varianti per Instagram (stesse clip, testi e ganci diversi).

## Il piano del 15/12, prima delle prove (superato)

Ogni clip dura 5 secondi (il minimo dei modelli è 4): nei video un'inquadratura resta 2-4 secondi e una clip torna in
più contenuti. Le clip sono quelle dei 14 contenuti del piano ridotto: 16 UGC, 6 «effetto wow» (A15, A16, A17, A19,
A20, A23), 2 cinematiche (C1, C2), più 3 UGC e 2 personaggi nuovi per i due contenuti sulla distanza.

| Voce | Quante | Crediti |
|---|---|---|
| Casting: 9 personaggi e 4 ambienti, 2 varianti | 26 immagini | 26 |
| Fotogrammi iniziali, 2 varianti | 27 clip | 54 |
| Clip UGC, MAGI-2 1080p con audio d'ambiente | 19 | 238 |
| Clip «effetto wow», Seedance 2.0 720p, stessi volti | 6 | 135 |
| Clip cinematiche C1 e C2, Cinema Studio 3.0 720p | 2 | 50 |
| Voce italiana (narrante e battute) | circa 40 frasi | 20 |
| Musica originale, 60 secondi | 3 brani | 26 |
| **Prima ripresa di tutto** | | **549** |
| Riserva per rifare le clip non riuscite (quasi una su due) e per un labiale | | 251 |
| **Totale** | | **800** |

Per fasi, con il via di Sergio prima di ognuna:

| Fase | Contenuti | Crediti con i rifacimenti |
|---|---|---|
| 1. Pilota, entro il 17/12 | Casting e R1 (A01, A02, A03, A14, A15, A16) | circa 190 |
| 2. Prima di Natale | R14, Trailer, R6, R13 | circa 300 |
| 3. Da Santo Stefano all'Epifania | R11, R4, i due sulla distanza, R15, R10, R16, W1, R18 | circa 230 |
| Libero | | circa 80 |

Dopo il pilota si guardano le clip e il costo vero, e solo allora si decide il resto. Restano fuori, salvo crediti
avanzati: Short Drama, presentatore di Shorts Studio, annunci di Marketing Studio.

## Non verificato

- Il parlato italiano di Seedance 2.0 Mini: «Ambo!» del nonno, il conto di Giulia («trentasei, trentasette,
  trentotto») e la sua battuta in R1 («Aspettate. Giochiamo a cucù. Fino a venti.») vanno sentiti da Sergio. Se sono
  sbagliati come in Marketing Studio, le battute le dicono persone vere o Bram, e la clip resta con l'audio d'ambiente.
- Bram in italiano: la frase c'è, il giudizio di Sergio no.
- La qualità di MAGI-2 e Seedance 2.0: non provati, Mini è bastato.
- Il labiale italiano dell'audio generato.
- Il costo di Content Factory per W1 (il 06/12 era di 2-5 crediti, solo la voce).
