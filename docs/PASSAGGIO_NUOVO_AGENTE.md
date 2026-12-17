# Passaggio a un nuovo agente · Desco · 17/12/2026

**Punto d'ingresso unico.** Il 17/12/2026 Sergio sposta il lavoro su Desco in un nuovo account Claude. Chi riprende
non ha la memoria del vecchio progetto, non vede i suoi file condivisi e non apre le sue pagine private. Questo file
dice che cosa c'è, dove sta, che cosa resta e in che ordine si continua. Se il file e il repository non tornano, vale
il repository.

Scritto dal thread «Preparare il passaggio a un altro agente», senza toccare il codice del prodotto e senza generare
contenuti (richiesta di Sergio: «non operare, prepara tutto per un altro agente»).

---

## 1. I primi dieci minuti

1. Leggi `CLAUDE.md` (regole permanenti), poi questo file fino in fondo.
2. `git fetch origin claude/vibrant-cerf-nvguw5 main` e `git log --oneline -5 origin/claude/vibrant-cerf-nvguw5`.
   Al passaggio il ramo pubblicato e `main` sono allo stesso punto (il commit che aggiunge questo file).
3. `npm ci`, poi `npm run agenti:leggi -- --agente <il-tuo-nome>`: è la **bacheca degli agenti** (`docs/agenti/`),
   l'unica fonte sullo stato del lavoro dal 10/12. `docs/FORUM_AGENTI.md` è solo archivio.
4. `npm test` deve essere verde prima di toccare qualcosa (al passaggio, 17/12: 1783 prove, 0 rosse, 1 da fare).
5. Scrivi in bacheca un messaggio `presa` con i file che prendi.

Il repository si chiama ora `sporcelli11/simulatorhub` (prima `sporcellifitp`, GitHub reindirizza). Il ramo
`claude/vibrant-cerf-nvguw5` **pubblica da solo il sito** a ogni push: mai push con prove rosse, mai `--force`. Dopo
ogni push sul ramo pubblicato: `git push origin HEAD:main` (solo avanzamento).

---

## 2. Che cos'è Desco

Giochi di carte e da tavolo tradizionali italiani nel browser. **La TV (o il computer) è il tavolo che vedono tutti;
il telefono di ognuno tiene le sue carte, che vede solo lui.** Si gioca insieme nella stessa stanza, a distanza con un
link, o da soli contro il computer. Senza account e senza installare niente: si inquadra un QR, si sceglie un nome e
un animale, e si gioca. 28 giochi (Briscola, Scopa, Scopone, Tressette, Burraco, Scala 40, Tombola, Cucù, Mercante in
fiera e altri). Motto scelto da Sergio: «Il tuo tavolo da gioco.».

- Sito: https://simulatorhub.s-porcelli.workers.dev (indirizzo provvisorio: il dominio definitivo non c'è ancora).
- Architettura: `docs/gaming-hub/06-architettura.md`. Stato della partita solo sul server (Cloudflare Worker +
  Durable Object), viste private per telefono e TV. L'interfaccia non applica regole.
- Storia completa: `docs/AGENT_HANDOFF.md` (§0 e diario in fondo, passi 1-102), decisioni di Sergio in
  `docs/DECISIONI.md` (G1-G23).

---

## 3. Che cosa NON passa al nuovo account (da sapere subito)

| Cosa | Dove stava | Che cosa si è fatto |
|---|---|---|
| Memoria del progetto | memoria del progetto Claude «Desco» | I fatti utili sono in questo file e nei documenti del repository |
| File condivisi del progetto (2 GB: video, immagini, audio, zip, ricerca) | `/mnt/project-files/` del vecchio progetto | I **testi** sono copiati in `docs/campagna/fuori-repo/` (§7). I media pesanti restano fuori: **Sergio deve scaricarli** dal vecchio progetto prima di chiuderlo |
| Pagine private (artifact) | account di Sergio | Le due della campagna più recenti sono copiate in `docs/campagna/fuori-repo/`; le altre hanno il sorgente nel repository o nei file del progetto (elenco in §9) |
| Connettori | account di Sergio | Nel nuovo account vanno ricollegati: GitHub, Higgsfield, Apify, ElevenLabs |
| Rete dell'ambiente | ambiente cloud | Per Higgsfield e Apify servono nell'elenco dei siti permessi: `d2ol7oe51mr4n9.cloudfront.net`, `d8j0ntlcm91z4.cloudfront.net`, `mcp.apify.com`, `api.apify.com`, `pdn.epidemicsound.com` |

---

## 4. Stato del prodotto

**Fatto e pubblicato** (dettagli nel diario di `docs/AGENT_HANDOFF.md`):
- 28 giochi giocabili con TV, telefoni e computer, regole rilette sulle fonti (`docs/gaming-hub/ricerca/`), giri di
  prova, regia sulla TV, mazzo sigillato (G13), posti compatti sul telefono (G22).
- Ordine delle schermate (sezioni a card, 4 livelli di testo, un pulsante principale) applicato a 7 schermate:
  tavolo prima del Via!, Regole, menu ⋯, scheda del gioco, Come funziona, Il tuo mazzo, Come ti chiami. Regole in
  `docs/gaming-hub/redesign/15-ordine-delle-schermate.md`.
- Tovaglia di Natale (scelta del capotavola, fuori stagione torna il verde). Quadretti blu e Noce aspettano la bottega.
- Account «Poi» (Descoin, livelli, traguardi, classifiche, amici, sfida del giorno) **pronti ma spenti** (G14).
- App Android costruita dal workflow (APK di prova), TV su Chromecast che parte (Chromium 90).
- Appunti di Sergio dell'11/12 (10 punti: Cucù, «Come si gioca» della Scopa, Leghe, uscita dal tavolo, traguardi):
  **fatti in sviluppo il 12/12**, messaggi in bacheca in stato `da-verificare`. Manca che Sergio li guardi sul telefono.

**Aperto:**
1. **Accendere gli account**: `npm run db:migrate` (migrazioni 0003, 0004, 0005), segreto `SFIDA_SEGRETO`, revisione
   legale di `#/testi/privacy` e `#/testi/termini` (oggi in bozza). Solo dopo il sì di Sergio.
2. **App Android firmata**: mancano i segreti GitHub `DESCO_KEYSTORE_B64` e `DESCO_KEYSTORE_PASSWORD` (passi in
   `apps/android/LEGGIMI.md`). Li mette Sergio.
3. **Prova vera**: TV Samsung UE32J6300 (nessun Chromecast) e telefoni veri, iPhone compreso. Nulla è validato finché
   non lo prova Sergio («DA VERIFICARE SU IPHONE»).
4. **Bottega dei Descoin**: non c'è. Si fa solo con l'autorizzazione di Sergio (G19, `docs/gaming-hub/08-monetizzazione.md`).
5. **Ordine delle schermate** ancora da applicare a Inizio, catalogo e Leghe.
6. Nome e marchio «Desco» non verificati (UIBM/EUIPO classi 9, 28, 41) e dominio da scegliere.

---

## 5. Nuova indicazione di Sergio (17/12): Desco non si spiega mai

Parole di Sergio: «I testi sono da rivedere: Desco non viene mai spiegato nel suo prodotto su cosa è.» Indica come
esempio un video che spiega un prodotto (sotto). Vale per i testi dell'app e per la campagna.

**Che cosa c'è oggi.** La Home mostra nome, motto e un disegno, e nient'altro: è una scelta del 09/12 («niente frasi che
spiegano o promettono: spiega il disegno», commento in `apps/hub/src/menu.js` vicino a `MOTTO`). Chi arriva per la
prima volta non legge da nessuna parte che la TV è il tavolo, che le carte stanno sul telefono, che non serve
installare niente. **La nuova indicazione supera quella scelta**: va proposta a Sergio una prima schermata (e i testi
della campagna) che dicano che cos'è Desco.

**Il video d'esempio.** File: `campagna/riferimenti/video-esempio-spiega-prodotto.mp4` nei file del vecchio progetto
(45 s, verticale 480×848). **Ho visto solo 23 fotogrammi, uno ogni 2 secondi; l'audio non l'ho sentito.** È una
registrazione dello schermo di un'app di allenamento (non è un concorrente), senza persone. La struttura:
1. **Il menu delle scelte** («Crea scheda»): tutti i modi di usare il prodotto in una lista, uno è evidenziato.
2. **Poche domande a tocco**: tessere grandi con un'icona («Casa con manubri»), sì/no, una riga di testo libero. Un
   dito tocca, il pulsante in fondo è sempre lo stesso («Fammi la scheda»).
3. **La mascotte «ci pensa»** e fa vedere che ha capito: tre o quattro righe con la spunta su quello che hai detto.
4. **Il risultato** con un titolo enorme in maiuscolo (« SU MISURA · 3 GIORNI », « FOCUS GAMBE »), dati in barre e un
   grafico, sfogliato in fretta con lo sfocato di movimento.
5. **Che cosa ne fai dopo**: proposta di cambio, «Condividi» con un QR («Chi inquadra il QR si aggiunge la scheda»),
   versione 2, negozio, «Esplora» con altri contenuti e professionisti.
6. **Chiusura**: mascotte, nome, motto, logo, su nero.

Che cosa insegna per Desco: **un titolo grande per ogni passo**, che dice il passo con parole di tutti; **un solo
percorso dall'inizio alla fine** (entra, scegli, gioca, che cosa succede dopo); la mascotte che rassicura; il QR
spiegato in una riga; nessuna persona, solo schermate vere con un dito che tocca. Per Desco il percorso è già scritto
in `docs/campagna/strategia-video.md` («Come si entra davvero») e c'è un video quasi così a 0 crediti, la scheda 9
«Come si comincia» (29 s, file in `campagna/asset/video-zero-crediti/` del vecchio progetto). Va confrontato con
l'esempio: oggi le scritte dicono i passi, ma nessuna dice **che cos'è** Desco prima di cominciare.

**Primo passo proposto (non fatto):** una pagina privata con schermate vere che mette a confronto la Home di oggi e due
o tre Home che si spiegano (per esempio «La TV è il tavolo. Le carte sono sul telefono.» sotto il nome), più la stessa
frase come apertura dei video. Prima di scrivere i testi si usa la skill `scrittura-desco`; i testi entrano anche in
`testi/` con `npm run testi:estrai`.

---

## 6. Campagna di lancio

Tutto in `docs/campagna/` (indice in `docs/campagna/LEGGIMI.md`). In ordine di tempo:
- 06-15/12: piano, contenuti, prompt (`contenuti.md`, `prompt-higgsfield.md`, `piano-800-crediti.md`).
- 16/12: produzione con 800 + 202 crediti Higgsfield (`direzione-creativa.md` §11, `passaggio-produzione.md`): 9 Reel,
  trailer di Natale, film 16:9, Stories, caroselli, copertine, inserzioni.
- 16/12 sera: **Sergio boccia la produzione** («Non ci siamo ancora»: video innaturali, senza storia). Revisione
  indipendente su 43 pezzi: 17 da pubblicare, 21 da ritoccare, 4 da scartare (copia in
  `docs/campagna/fuori-repo/revisione/`).
- **Stato della strategia al 17/12, con l'ordine dei passi: `docs/campagna/stato-strategia-video.md`** (scritto dal
  thread della strategia: leggilo per primo, qui c'è solo il riassunto). Le regole sono in
  `docs/campagna/strategia-video.md`: si parte da un problema di casa, l'AI non genera mai telefoni, TV
  accese o scritte, gli schermi arrivano solo da registrazioni vere. Ricerca Apify su 338 video: le piattaforme che
  mostrano la piattaforma stanno a 237 viste di mediana, le serate fra amici a milioni; **il segreto delle carte sul
  telefono è il motore narrativo**. Pagina completa copiata in `docs/campagna/fuori-repo/strategia-video/`.
- Fatti a 0 crediti: tutorial «Come si comincia» (scheda 9), «Le tue carte le vedi solo tu» (7), «Da lontano con un
  link» (10), con `tools/campagna/registra.mjs` e `monta.mjs`. Non ascoltati in cuffia né visti su un telefono vero.
- **Fermo**: il pilota «Dove le metto le carte?» (scheda 1, circa 62 crediti) è fermo ai primi fotogrammi (5 crediti spesi):
  manca la scelta fra A1 e A2 per l'apertura (consigliata A2), poi il via di Sergio. Immagini candidate in `campagna/asset/pilota-dove-le-metto/` del vecchio progetto (A1, A2, B, C).
- Ricerca Apify: dati grezzi in `campagna/ricerca-video-apify/` del vecchio progetto. **Non sono nel repository**
  perché contengono nomi e contatti di altre persone e il repository può essere pubblico. Spesa: 1,94 $.

**Higgsfield.** Saldo letto il 17/12 alle 10:35 (ora italiana): **5.995 crediti**, piano Ultra (il conto è stato
ricaricato o rinnovato: la sera del 16/12 era 116,33). Il saldo alto non è un via: l'ultimo limite di Sergio è il
pilota da circa 62 crediti con saldo mai sotto 42, e **ogni nuova spesa vuole il suo via esplicito, con il tetto
scritto**. Tutto ciò che è stato generato fino al 16/12 alle 18:35 è copiato nei file del vecchio progetto
(`campagna/asset/INDICE.md`, copia in `docs/campagna/fuori-repo/`), e Sergio lo può cancellare da Higgsfield. Il
container scarica da cloudfront solo con i siti di §3 permessi.

**Modello nuovo da provare (indicazione di Sergio del 17/12): Muse Video 2** (Higgsfield × Meta), 1 credito al secondo
sul piano Ultra invece di 2,75 (offerta in corso il 17/12). Proposta per il prossimo agente: una sola clip di prova di
5 s (5 crediti) sullo stesso fotogramma del pilota, a confronto con Seedance e Kling, **dopo il via di Sergio**.

---

## 7. Dove sono le cose

| Che cosa | Dove |
|---|---|
| Regole permanenti | `CLAUDE.md`, skill `.claude/skills/scrittura-desco/` |
| Stato del lavoro, problemi, richieste | bacheca `docs/agenti/` (`npm run agenti:leggi`) |
| Storia passo per passo | `docs/AGENT_HANDOFF.md` (diario in fondo) |
| Decisioni di Sergio | `docs/DECISIONI.md` |
| Rami salvati e ordine dei lavori lunghi | `docs/RIPARTENZA_AGENTI.md` (§1) |
| Progetto: catalogo, strategia, roadmap | `docs/gaming-hub/` (roadmap in `07-roadmap.md`) |
| Campagna | `docs/campagna/` (stato in `stato-strategia-video.md`), strumenti in `tools/campagna/` |
| Copia dei testi rimasti fuori | `docs/campagna/fuori-repo/` (indice degli asset, elenco, brief, piani dei video a 0 crediti, pagine della strategia e della revisione) |
| Testi dell'app per Sergio | `testi/` (CSV, colonna `nuovo`) |
| Media della campagna (video, immagini, audio, zip) | **solo** nei file del vecchio progetto, `campagna/asset/` e `campagna/revisione/` |

---

## 8. Prossimi passi, in ordine

**Aggiornamento del 17/12, dopo questo passaggio (agente `ripresa-17-12`, G24)**: Sergio non pubblica le app; Desco si
lancia **solo come sito**, con privacy e cookie fatti con **Iubenda**. Il piano, con i domini controllati (proposta
desco.games), i passi prima del primo post e il calendario 17-21/12, è in **`docs/lancio/piano-di-lancio.md`**: viene
prima dei punti qui sotto. Le scelte che Sergio deve fare sono nel §3 di quel file (la pagina privata «Desco, piano di
lancio» è nel vecchio account). Il segreto dell'app Android (punto 6) non serve più per il lancio.

1. **Sergio**: scaricare dal vecchio progetto la cartella `campagna/` (almeno `asset/desco-asset/finali/`,
   `asset/video-zero-crediti/`, `asset/pilota-dove-le-metto/`, `riferimenti/` e `ricerca-video-apify/`) e
   ricaricarla nel nuovo progetto. Senza, il nuovo agente non vede video né fotogrammi.
2. **Nuovo account**: ricollegare GitHub, Higgsfield, Apify, ElevenLabs; permettere nell'ambiente i siti di §3.
3. **Desco che si spiega** (§5): pagina privata con la Home di oggi e due o tre proposte con schermate vere; Sergio
   sceglie; poi testi della Home, del catalogo e dell'aiuto, e la stessa frase all'apertura dei video.
4. **Campagna**, nell'ordine di `docs/campagna/stato-strategia-video.md` §5: far vedere a Sergio i tre video a 0 crediti; scelta del fotogramma del pilota; prova di Muse Video 2
   (5 crediti) solo con il suo via; il resto secondo `docs/campagna/strategia-video.md`.
5. **Prodotto**: Sergio guarda sul telefono i 10 punti dell'11/12 (bacheca, `da-verificare`); ordine delle schermate su
   Inizio, catalogo e Leghe; prova vera su TV Samsung e iPhone.
6. **Quando Sergio lo chiede**: account (§4 punto 1), segreti dell'app Android, bottega dei Descoin, verifica del marchio.

---

## 9. Pagine private (artifact) del vecchio account

Restano visibili a Sergio; il nuovo agente le apre solo se Sergio le condivide o ne porta il sorgente.

| Pagina | Link | Sorgente |
|---|---|---|
| Strategia video ripensata (16/12) | https://claude.ai/artifact/N9jRWdKvgkUWXuFNDrkK1z | `docs/campagna/fuori-repo/strategia-video/` |
| Revisione indipendente della produzione (16/12) | https://claude.ai/artifact/SDWGi2HXi9LYDP91U92eWC | `docs/campagna/fuori-repo/revisione/` |
| Campagna di lancio (06/12, superata dal repository) | https://claude.ai/artifact/RsPM7TgKFWJVM4VJkzVJ9k | `docs/campagna/pagina/` |
| Desco più videogioco (07/12) | https://claude.ai/artifact/S15SQ5x9Xdf4NeoeuXHVXh | file del vecchio progetto, `desco-gioco/` |
| Home ripensata, piano P0-P3 (09/12) | https://claude.ai/artifact/Tkr2k9yPHJfSbPB4GJyJZL | file del vecchio progetto, `home-ripensata/` |
| Ordine delle schermate (09-10/12) | https://claude.ai/artifact/GRjcMY8JBetbuUT23Mirmb, https://claude.ai/artifact/Anap62knqD83cJj5eWiXRW | file del vecchio progetto, `ordine-schermate/` |
| Le tovaglie di Desco (10/12) | https://claude.ai/artifact/5XD5ZwC4uTAz2StrofRM1g | file del vecchio progetto, `tovaglie/` |

Altre pagine più vecchie sono citate in `docs/AGENT_HANDOFF.md` §0 e in `docs/handoff/pagine-private/`.

---

## 10. Come lavorare con Sergio

- Italiano. Messaggi **brevi**: si sente sommerso da file e messaggi. Al massimo tre cose da lui, una alla volta,
  guidandolo passo per passo; niente elenchi lunghi di file o di commit.
- Le scelte si mostrano **in una pagina privata con schermate vere** di Desco, mai solo a parole, con la proposta.
- Mai «soldi», «scommessa», «vincita»; si dice «gettoni». La monetizzazione resta possibile (G19): non scrivere
  «gratis per sempre» né escludere negozio o abbonamenti.
- Testi come li scrive una persona (skill `scrittura-desco`). CSS sicuro per le TV (Chromium 94-108). Per
  l'interfaccia la skill `frontend-design`.
- Niente `--force`, niente push con prove rosse. Non dichiarare verificato ciò che non hai provato.
- Higgsfield: tetto sempre esplicito, mai spendere senza il via. I nomi dei computer al tavolo (Nonna Ada, Zio Pino,
  Lella, Tonino, Rosa, Gigi) non si usano per personaggi umani.
- Prima di chiudere ogni lavoro: diario in `docs/AGENT_HANDOFF.md`, messaggio in bacheca, e se cambia lo stato
  generale anche questo file.
