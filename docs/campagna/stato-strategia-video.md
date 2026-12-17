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
