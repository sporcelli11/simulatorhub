# Tavolata · architettura dell'informazione e navigazione (redesign)

Stato: proposta del 04/12/2026, Agente 3 (product design e architettura dell'informazione). Niente codice cambiato.
Base provata: build in `dist/` al commit `e39cab3`, server locale (`startDevServer`), Chromium con Playwright su
telefono (`Pixel 7` e `iPhone 13`), computer 1366×768 e TV 1920×1080.

Come leggere le prove:
- **[provato]** = percorso fatto nel browser da me; la schermata è nella cartella di lavoro della squadra
  (`team/ia/out/…`, non nel repository) oppure già in `tools/e2e/out/`.
- **[dal codice]** = letto nel codice, non provato nel browser.
- Sui prodotti altrui: **[verificato]** = visto nel browser il 04/12/2026, schermata solo nella cartella di lavoro
  (`team/shots/ia-ref/`); **[da fonte]** = documentazione o immagini, con il link.
- **Non verificato**: telefoni veri, iPhone (DA VERIFICARE SU IPHONE), Chromecast vero, browser delle TV.

## 0. In breve

1. Oggi Tavolata è un **menu di pulsanti**: due tocchi prima di vedere un gioco, il mondo «Giochi di Natale» a sinistra
   e aperto da solo a dicembre, una scheda del gioco di una riga, **nessuna regola in tutta l'app**.
2. Intorno alla partita ci sono **vicoli ciechi veri**: «Contro il computer» non parte per Scopone e Cucù; la freccia
   «Indietro» del salotto non fa uscire dal tavolo e blocca gli altri; chi arriva tardi aspetta per sempre; durante e
   dopo la partita gli ospiti non hanno nessuna uscita.
3. Proposta: la **pagina d'inizio diventa il catalogo** (scaffale **Classici sempre per primo**, poi Giochi di Natale,
   poi In arrivo), con il codice del tavolo a portata di pollice; **ogni gioco ha una scheda vera** (in breve, come si
   gioca in 3 passi, dati, regole complete); il **salotto diventa una lista di passi** («Prepara il tavolo») che cambia
   secondo il modo scelto; **un menu del tavolo** (Regole, Il tuo mazzo, TV, Lascia il tavolo) è sempre in alto.
4. Onboarding leggero: una scheda di benvenuto **non bloccante** al primo accesso, «come si gioca» aperto da solo nel
   salotto la prima volta per ogni gioco, suggerimenti che si spengono dopo due volte; tutto in `localStorage` con
   `try/catch`.

## 1. Audit

### 1.1 Come ho provato

Script nella cartella di lavoro (`team/ia/`): `menu.mjs` (tutte le pagine del menu sui tre schermi), `solo.mjs`
(«Contro il computer» per ogni gioco), `flussi.mjs` (salotto, QR, TV in attesa, uscita, ritardataria, partita fino
alla fine, rivincita, codice sbagliato e inesistente, salotto e partita sul computer), `indietro.mjs` (tasto Indietro
del telefono in partita). Primo accesso simulato: contesti del browser nuovi, senza dati salvati. Data della prova:
04/12/2026 (stagione delle feste attiva).

### 1.2 Problemi trovati

Gravità: **Bloccante** = non si va avanti · **Alta** = ci si perde o si sbaglia · **Media** = si capisce con fatica ·
**Bassa** = rifinitura.

| # | Schermata | Problema | Gravità | Prova |
|---|---|---|---|---|
| A1 | Scheda › Contro il computer (Scopone, Cucù) | Il telefono apre il tavolo, aggiunge **un solo** computer e dà il via: lo Scopone vuole 4 giocatori, il Cucù almeno 3. Si resta nel salotto con l'avviso rosso «Il numero di giocatori non va bene per questo gioco.» e «Dai il via» spento. La promessa «si comincia subito» non è mantenuta. | Bloccante | [provato] `solo.mjs`, `ia/out/solo-scopone.png`, `solo-cucu.png`; causa in `main.js` `follow()` (un solo `bot`) |
| A2 | Salotto › freccia Indietro | La freccia dice «Lascia il tavolo e torna ai giochi» ma **non esce**: chiude solo la pagina. Chi era capotavola resta capotavola: gli altri vedono «Anna capotavola» e non hanno «Dai il via». Il server sa già far uscire e passare il ruolo (`esci`, provato in `test/table`), ma il telefono non lo chiede mai. | Bloccante | [provato] `flussi.mjs` passo 4, `f-09-ospite-capo-uscito.png` |
| A3 | Telefono di chi arriva a partita iniziata | «Entrerai alla prossima partita: resta qui.» è falso: dopo «Un'altra partita» la persona resta fuori. Il server accetta i nuovi solo nel salotto e la rivincita non ci passa. | Alta | [provato] `f-10-ritardataria.png`, `f-16-ritardataria-dopo-ancora.png` |
| A4 | Partita (telefono) | In alto solo nome del gioco, «TV» e codice: **nessun menu, nessuna regola, nessuna uscita**. Il tasto Indietro del telefono porta alla scheda del gioco e lascia il posto vuoto senza dirlo; la pagina d'inizio non offre di tornare al tavolo. | Alta | [provato] `indietro.mjs`, `b-indietro-in-partita.png` |
| A5 | Fine partita (ospite) | Nessun pulsante: solo «Il capotavola decide se giocare ancora.» Non si può uscire né tornare all'inizio. | Alta | [provato] `f-14-fine-ospite.png` |
| A6 | Scegli il gioco | **Natale prima dei Classici**: «Giochi di Natale» è la prima scheda a sinistra e, dal 1° dicembre al 6 gennaio, è quella aperta da sola (`lastWorld()`); il 04/12 «Inizia a giocare» apre Natale. Anche «Cambia gioco» nel salotto mescola i giochi (Briscola, Tombola, Scopa, Sette e mezzo…). | Alta | [provato] `m-tel-giochi.png`, `tools/e2e/out/hub-02-natale.png`, `f-03-salotto-capo-aperto.png` |
| A7 | Inizio | Logo, motto e quattro pulsanti: **nessun gioco visibile**. Servono due tocchi per vederne uno; le schede «mondo» nascondono metà del catalogo. «Inizia a giocare» non dice che cosa c'è dopo. | Alta | [provato] `m-tel-home.png`, `m-desk-home.png` |
| A8 | Scheda del gioco | Una frase e due etichette (giocatori, minuti). Mancano come si gioca, regole, varianti, difficoltà, mazzo. Su computer e TV è una colonna stretta con due terzi di schermo vuoti. | Alta | [provato] `tools/e2e/out/hub-03-scheda.png`, `m-tv-gioco_briscola.png` |
| A9 | Tutta l'app | **Le regole non ci sono da nessuna parte**: né nella scheda, né nel salotto, né in partita. L'unica parola «regole» è «Varianti delle regole», chiusa e visibile solo al capotavola. | Alta | [provato] testi raccolti da `flussi.mjs` |
| A10 | Salotto (ospite) | Chi entra dal QR vede nome del gioco, «Trasmetti sulla TV», l'elenco e due tendine: non vede le varianti scelte, non legge come si gioca, non sa che cosa sta aspettando. | Alta | [provato] `f-08-salotto-ospite.png` |
| A11 | Salotto dopo «Solo telefoni» | Il modo scelto si perde: compare lo stesso pulsante giallo gigante «Trasmetti sulla TV» del modo con la TV, mentre l'invito (la cosa da fare in questo modo) è chiuso in «Fai entrare gli altri». | Media | [provato] `f-18-salotto-desktop.png`; [dal codice] l'unica differenza tra i due modi è `tvHint` |
| A12 | Scheda › Come giocate? | «Solo telefoni» non dice che vale **anche a distanza**; «Con la TV» non dice che cosa serve (Chromecast, AirPlay) né che con iPhone quel telefono diventa il tavolo; «Contro il computer» non dice quanti avversari né quanto sono bravi. | Media | [provato] `hub-03-scheda.png` |
| A13 | Salotto (capotavola) | Sei blocchi dello stesso peso senza un ordine: TV, Cambia gioco, Varianti, Al tavolo, Fai entrare, Computer, Via, Mazzo. «Fai entrare gli altri» è chiuso. Non c'è una sequenza da seguire. | Media | [provato] `f-02`, `f-03` |
| A14 | Salotto › Varianti | Menu a tendina con etichette lunghe; nessuna frase che spieghi la conseguenza; il predefinito non è segnato; valori grezzi («0» per «finché si vuole» nel Sette e mezzo, «nessuno paga»); si vedono opzioni che non valgono per il numero di giocatori («In tre: il due che si toglie» con due persone). | Media | [provato] `f-03`; [dal codice] `lobby()` |
| A15 | Salotto › frase sotto il via | «A Cucù si gioca **in da 3 a 20**: ora siete 2.» (frase rotta per i giochi con minimo e massimo); non dice che cosa fare. | Media | [provato] `solo-cucu.png` |
| A16 | Salotto › Aggiungi il computer | Sempre livello «normale», anche se i computer di tutti i giochi ne hanno tre (facile, normale, bravo). | Media | [dal codice] `games/*/bot.js`, `table.js` |
| A17 | Catalogo | L'icona di ogni gioco è un seme, ripetuto: Briscola e Rubamazzo bastoni; Burraco e Scala 40 coppe (ma si giocano col mazzo francese); Tombola e Mercante denari; Scopone e Tressette spade. Nessun gioco ha un volto suo. | Media | [provato] `m-desk-giochi_classici.png` |
| A18 | Carte del catalogo | «2, 3 o 4 · 10 min» senza la parola «giocatori»; durate più corte delle stime delle ricerche (Burraco 40 min contro 60-90; Scala 40 30 contro 45-90, `02-catalogo.md` §4.1). | Media | [provato]; [dal codice] `catalog.js` |
| A19 | Classici › In arrivo | Sotto «Classici» compaiono Dama, Scacchi, Backgammon, Domino e Solitario: la categoria non significa più «carte di sempre». | Media | [provato] `m-desk-giochi_classici.png` |
| A20 | Nome | A chi apre il tavolo: «Il nome compare sul tavolo XVFND» (un codice che non conosce) e nessuna parola sul ruolo di capotavola. A chi arriva dal QR: non sa a che gioco, né con chi. | Media | [provato] `f-01-nome-capo.png`, `f-07-qr-nome.png` |
| A21 | Salotto | Se il capotavola chiude la pagina (senza uscire) resta capotavola per sempre: gli altri non possono dare il via. | Media | [dal codice] `capoOf()` = primo umano, non guarda chi è collegato |
| A22 | Come funziona | Spiega solo la strada TV; niente sui tre modi, sul capotavola, sulle categorie; frase confusa «Su iPhone: duplica lo schermo di un altro dispositivo». | Media | [provato] `m-tel-come.png` |
| A23 | Primo accesso | Nessuna introduzione, nessun suggerimento fuori dalla partita. | Media | [provato] |
| A24 | Tavolo non trovato | Arriva dopo circa 2,9 s; unica azione «Scegli un gioco», manca «Riscrivi il codice». | Bassa | [provato] `f-17-tavolo-non-trovato.png` |
| A25 | Codice del tavolo | Le lettere I e O non esistono nei codici, ma la **Q** sulla TV (Bricolage) sembra una O con la coda: chi scrive O riceve «Il codice ha cinque lettere, come ABCDE.», che non spiega l'errore. | Bassa | [provato] `f-06-tv-vuota.png` (codice AQCPE); [dal codice] `CODE_RE` |
| A26 | Inizio › piede | «Nessun denaro, nessun premio» mentre Tombola e Mercante hanno i «premi» (senza valore). | Bassa | [provato] |
| A27 | TV in attesa | Codice, QR e seduti vanno bene; ma la TV non mostra il gioco (solo «Si gioca a Briscola» in piccolo) né come si gioca: tutti guardano la TV mentre aspettano e non imparano niente. | Bassa | [provato] `f-05-tv-salotto.png`, `f-06-tv-vuota.png` |
| A28 | Salotto / fine | «Cambia gioco» è una tendina nel salotto e un pulsante a fine partita: stessa parola, due comportamenti. | Bassa | [provato] |
| A29 | Testi del catalogo | Tressette: «Si risponde al seme e si dichiara: busso, striscio, volo» (quelli sono segnali, solo in quattro; le dichiarazioni sono le accuse). Burraco: «il burraco da chiudere» non si capisce. | Bassa | [dal codice] `catalog.js` contro `games/tressette/rules.js`, `games/burraco/rules.js` |
| A30 | Computer 1366 | Inizio e catalogo in colonna da telefono: su un computer metà schermo è vuota. | Bassa | [provato] `m-desk-*.png` |

Cose che funzionano e restano: codice di cinque lettere grande sulla TV, QR, «Mi collego al tavolo…», «Collegamento
perso: riprovo…», rientro al proprio posto dopo un ricaricamento, frasi d'aiuto dentro la mano dei giochi (es. Burraco
«Tocca a te: pesca dal tallone o prendi tutti gli scarti.»), finestra «Trasmetti il tavolo sulla TV» con le due strade
(G6), stato «In onda», navigazione con le frecce nel menu.

### 1.3 Che cosa fanno i prodotti di riferimento (solo ciò che serve all'architettura)

| Prodotto | Che cosa ho visto | Che cosa prendiamo |
|---|---|---|
| Board Game Arena, scheda di un gioco (`boardgamearena.com/gamepanel?game=belote`) | **[verificato]** In alto etichette di categoria («Classico», «Carte», «Squadra», «Gioco di prese»), giocatori (4), durata («18 minuti»), «Complessità: 2 / 5», poi «Descrizione» e due pulsanti grandi affiancati: **«Impara»** e **«Gioca»**. | Una fila di dati sempre uguale in ogni scheda; la difficoltà dichiarata; l'azione principale grande; imparare separato da giocare. |
| Board Game Arena, pagina d'inizio (`boardgamearena.com`) | **[verificato]** «Inizia a giocare gratis», «Come funziona» a passi, categorie per tipo di serata («Classici della strategia», «Giochi per famiglia e Party game»). | Categorie spiegate da una frase; «Come funziona» breve. |
| cardgames.io (`cardgames.io`, `cardgames.io/spades/`) | **[verificato]** La pagina d'inizio **è il catalogo**, diviso per famiglie con il seme come segno (♥ Trick-taking, ♠ Card games, ♦ Solitaires, ♣ Miscellaneous). La pagina di un gioco mostra subito il tavolo, un menu fisso «New Game · Rules · About · Options · Multiplayer · Statistics» e **le regole complete sotto il tavolo**, con la fonte dichiarata («I got them from John McLeod's pagat.com»). | Catalogo in prima pagina; sottocategorie = famiglie di gioco; regole nella stessa pagina e con la fonte; un menu del gioco sempre uguale. |
| PlayOK (`playok.com/it/`) | **[verificato]** Pagina d'inizio = elenco di giochi con il numero di persone collegate tra parentesi; nessuna descrizione. | Il dato che conta per scegliere è **quanta gente**: per noi «Quanti siete?» (filtro per numero di giocatori). |
| Jackbox (`jackbox.tv`) | **[verificato]** Sul telefono una sola schermata: «ROOM CODE» (4 lettere), «NAME», «PLAY». | Codice e nome nella stessa schermata (P2); il codice deve stare in alto, senza cercarlo. |

## 2. Mappa del sito e rotte

### 2.1 Principi

1. **Classici prima di Natale**, sempre: nell'ordine della pagina, nei titoli, negli elenchi, nel salotto, sulla TV.
   La stagione cambia al massimo la decorazione, mai l'ordine né la pagina aperta.
2. **Un tocco per arrivare a un gioco** dalla pagina d'inizio; **un tocco per entrare** con un codice.
3. **Il tavolo è un luogo**: in ogni momento si sa dove si è (gioco, tavolo, chi c'è), che cosa si aspetta e come si
   esce. Ogni schermata del tavolo ha un'uscita.
4. **Le regole sono a un tocco** prima, durante e dopo la partita, senza perdere il posto.
5. **Il modo dice come vedete il tavolo** (TV, ognuno il suo telefono, da solo), non cambia le regole: il salotto si
   adatta al modo scelto, la TV resta sempre raggiungibile (G6).

### 2.2 Mappa nuova

```
Inizio  #/
├─ Hai un codice? → (nome) → Salotto          #/t/CODICE
├─ Torna al tavolo ABCDE (solo chi ha un tavolo aperto da meno di 6 ore)
├─ Classici                                    #/giochi/classici
│   ├─ Si gioca a prese: Briscola · Tressette
│   ├─ Si prende dal tavolo: Scopa · Scopone · Rubamazzo
│   └─ Scale e combinazioni: Burraco · Scala 40 · (Ramino, in arrivo)
├─ Giochi di Natale                            #/giochi/natale
│   ├─ Per tutti, anche i bambini: Tombola · Cucù
│   └─ Con le monete virtuali: Sette e mezzo · Mercante in rete
├─ In arrivo (Ramino, Solitario · Dama, Scacchi, Backgammon, Domino)
├─ Tutti i giochi, con il filtro «Quanti siete?»  #/giochi
├─ Come funziona                               #/come
└─ Il tuo mazzo                                #/mazzo

Scheda del gioco  #/gioco/<id>
├─ Con la TV ─────────────┐
├─ Ognuno dal suo telefono ┼→ Nome → Salotto #/t/CODICE → Partita → Fine ─┬→ Un'altra partita (stesso tavolo)
├─ Contro il computer → Preparazione #/gioco/<id>/computer → Partita       ├→ Cambia gioco o regole (Salotto)
└─ Regole complete  #/gioco/<id>/regole                                    └→ Lascia il tavolo → Inizio
TV  #/tv/CODICE: Salotto della TV (codice, QR, seduti, come si gioca) → Tavolo → Fine
Sempre nel tavolo (telefono): menu ⋯ = Regole · Il tuo mazzo · TV · Invita · Lascia il tavolo (· Interrompi, capotavola)
```

### 2.3 Rotte: attuali → nuove

Le rotte del tavolo **non cambiano** (`#/t/CODICE`, `#/tv/CODICE`): QR già stampati, link già mandati e la pagina
trasmessa con la Presentation API continuano a funzionare.

| Rotta attuale | Oggi | Nuova | Nota di compatibilità |
|---|---|---|---|
| `#/` | logo e 4 pulsanti | **Inizio = catalogo** (identità, codice, scaffali) | stessa rotta |
| `#/giochi` | scheda «mondo» (Natale a dicembre) | **Tutti i giochi**: Classici, Natale, In arrivo, filtro «Quanti siete?» | mai più un mondo aperto da solo |
| `#/giochi/natale`, `#/giochi/classici` | scheda «mondo» | pagina di categoria con sottogruppi | stesse rotte; `tavolata.mondo` non serve più |
| `#/gioco/<id>` | frase + modi | scheda completa | stessa rotta; Indietro → la pagina da cui si è venuti, altrimenti `#/` |
| — | — | `#/gioco/<id>/regole` | nuova; la stessa pagina si apre come foglio sopra il tavolo |
| — | — | `#/gioco/<id>/computer` | nuova: posti e livello prima di partire (il tasto Indietro di Android funziona) |
| `#/entra` | codice | codice (P2: codice e nome insieme) | stessa rotta; P1: `#/entra/ABCDE` per riscrivere un codice sbagliato |
| `#/mazzo`, `#/come` | pagine | pagine (Come funziona riscritta) | stesse rotte |
| `#/t/CODICE` | nome → salotto → partita → fine | uguale, con menu del tavolo, uscita e regole | **invariata** |
| `#/tv/CODICE` | salotto TV → tavolo → fine | uguale, con il gioco e «come si gioca» nel salotto | **invariata** |

### 2.4 Come si ottiene «Classici prima di Natale»

| Dove | Oggi | Domani |
|---|---|---|
| `WORLDS` in `main.js` | Natale primo | Classici primo; niente schede: due scaffali uno sotto l'altro |
| `lastWorld()` e `tavolata.mondo` | a dicembre apre Natale | **tolti**: nessuna pagina si apre da sola su Natale |
| Ordine di `CATALOG` | mescolato | nuovo campo `ordine` e campo `categoria` (`classici` · `natale` · `presto`); tutti gli elenchi (inizio, «Cambia gioco», salotto, TV) ordinano Classici poi Natale |
| Stagione (`data-stagione="feste"`) | tovaglia rossa e Natale in testa | solo decorazione (decide l'Agente 4); sullo scaffale Natale un nastrino «È tempo di feste» dal 1/12 al 6/1, **dopo** Classici |
| `03-strategia.md` §4-5, `04-ux-flussi.md` percorso 8, `DECISIONI.md` G6 ultima riga | «Natale in cima a dicembre»; «mondi: Natale, Classici» | da aggiornare con la richiesta dell'utente del 04/12 (vedi §6.4) |

### 2.5 Categorie e sottocategorie

Due livelli soli, perché i giochi giocabili sono 11.
- **Categoria** = quando e con chi: **Classici** (tutto l'anno) e **Giochi di Natale** (le feste, tavolate grandi).
  «In arrivo» è uno scaffale a parte, in fondo.
- **Sottocategoria** = come si gioca (la famiglia), come fanno cardgames.io e BGA ([verificato]): per i Classici
  «Si gioca a prese», «Si prende dal tavolo», «Scale e combinazioni»; per Natale «Per tutti, anche i bambini» e «Con le
  monete virtuali» (così è chiaro subito dove ci sono le monete senza valore).
- **Filtro trasversale «Quanti siete?»** (P1) nella pagina Tutti i giochi: «Da solo» (giochi con il computer), 2, 3,
  4, «5-8», «9 o più». Usa `players` di `rules.js`: l'interfaccia legge i numeri, non decide le regole.
- Briscola, Scopa e Rubamazzo hanno anche la categoria «feste» nel catalogo: **non** si ripetono nello scaffale di
  Natale (un gioco, un posto). La pagina Natale lo dice in una riga (testo in §3.2).
- Ricerca: non serve finché i giochi sono meno di una ventina (BGA ha la ricerca perché ne ha oltre mille, [verificato]).

## 3. Schermate

Ogni schermata: scopo · contenuto in ordine di importanza · azione principale · wireframe telefono e computer/TV ·
testi. I testi tra virgolette sono quelli da usare. `{…}` = dato del catalogo o del tavolo.

### 3.1 Inizio (`#/`)

**Scopo**: far capire in cinque secondi che cos'è Tavolata e portare a un gioco in un tocco, oppure al tavolo di chi
ha già un codice.

**Contenuto, in ordine**: marchio e motto con il ventaglio di carte (identità) · «Hai un codice?» · «Torna al tavolo»
(solo se c'è) · scaffale Classici · scaffale Giochi di Natale · In arrivo · Tre modi di giocare · piede.

**Azione principale**: toccare un gioco. Seconda: entrare con un codice.

```
TELEFONO (360 px)                          COMPUTER / TV (1366-1920 px, contenuto largo al massimo 1120 px)
┌──────────────────────────────┐          ┌───────────────────────────────────────────────────────────────┐
│ Tavolata    Come funziona  ⚙ │          │ Tavolata                         Come funziona · Il tuo mazzo │
│   ╱▔╲╱▔╲╱▔╲╱▔╲  (ventaglio)  │          │ ┌──────────────────────────────┐ ┌──────────────────────────┐ │
│ Il telefono è la tua mano.   │          │ │ ventaglio   Il telefono è la │ │ Hai un codice?           │ │
│ La TV è il tavolo.           │          │ │ di carte    tua mano. La TV  │ │ [ A B C D E ]  [ Entra ] │ │
│ ┌ Hai un codice? ──────────┐ │          │ │             è il tavolo.     │ │ ↩ Torna al tavolo KMPRT  │ │
│ │ [ A B C D E ]  [ Entra ] │ │          │ └──────────────────────────────┘ └──────────────────────────┘ │
│ └──────────────────────────┘ │          │ Classici                                          Tutti ›     │
│ ↩ Torna al tavolo KMPRT ›    │          │ [Briscola] [Scopa] [Burraco] [Scala 40]                       │
│ Classici            Tutti ›  │          │ [Tressette] [Scopone] [Rubamazzo]                             │
│ ┌──────────┐ ┌──────────┐    │          │ Giochi di Natale                                  Tutti ›     │
│ │▓ emblema │ │▓ emblema │    │          │ [Tombola] [Cucù] [Sette e mezzo] [Mercante in rete]           │
│ │Briscola  │ │Scopa     │    │          │ In arrivo: Ramino · Solitario · Dama · Scacchi · …            │
│ │frase     │ │frase     │    │          │ Tre modi di giocare: [Con la TV] [Ognuno dal suo telefono]    │
│ │2-4 · 10' │ │2-4 · 20' │    │          │                      [Contro il computer]                     │
│ └──────────┘ └──────────┘ ×7 │          │ Niente denaro, mai: si gioca per il gusto di giocare.         │
│ Giochi di Natale    Tutti ›  │          └───────────────────────────────────────────────────────────────┘
│ [Tombola] [Cucù] [7½] [Merc.]│
│ In arrivo: Ramino · Dama …   │          Griglia: 2 colonne sul telefono, 4 da 1024 px. Sul telefono il codice
│ Tre modi di giocare (3 righe)│          e la prima fila di Classici stanno nella prima schermata e mezza.
│ Niente denaro, mai.          │
└──────────────────────────────┘
```

Carta del gioco (nel catalogo): fascia in alto del colore della famiglia con l'emblema (carte vere disegnate da
`cardHTML`, vedi §4), nome, frase breve di una riga, «{giocatori} giocatori · {durata}» e la difficoltà a parole.
Tutta la carta è un collegamento alla scheda.

**Testi**
- Motto: «Il telefono è la tua mano. La TV è il tavolo.» (resta: è già riconoscibile).
- Sotto il motto (solo computer/TV): «Briscola, scopa, burraco e gli altri giochi di sempre. Senza account e senza
  installare niente.»
- Codice: titolo «Hai un codice?» · campo «ABCDE» · pulsante «Entra» · aiuto «Sono le cinque lettere sulla TV di chi
  ha aperto il tavolo.»
- Ritorno: «Torna al tavolo {CODICE} · {Gioco}» (P1).
- Scaffale 1: «Classici» · «I giochi di carte di sempre, da giocare tutto l'anno.» · «Tutti ›»
- Scaffale 2: «Giochi di Natale» · «Per le serate delle feste, in tanti: dalla tombola al cucù.» · nastrino in
  stagione: «È tempo di feste»
- In arrivo: «In arrivo» · «Le regole sono già studiate: stiamo preparando il tavolo.»
- Tre modi: «Con la TV: il tavolo sulla TV, le carte sui telefoni.» · «Ognuno dal suo telefono: senza TV, anche da
  lontano.» · «Contro il computer: da solo, quando vuoi.» · «Come funziona ›»
- Piede: «Niente denaro, mai: si gioca per il gusto di giocare.» (toglie «nessun premio», A26).

### 3.2 Pagina di categoria (`#/giochi/classici`, `#/giochi/natale`) e Tutti i giochi (`#/giochi`)

**Scopo**: scegliere nella categoria con l'aiuto delle famiglie. **Azione principale**: toccare un gioco.

```
TELEFONO                                   COMPUTER / TV
┌──────────────────────────────┐          ┌───────────────────────────────────────────────────────────┐
│ ←  Classici                  │          │ ← Classici                                                │
│ I giochi di carte italiani…  │          │ I giochi di carte italiani di sempre…                     │
│ Si gioca a prese             │          │ Si gioca a prese           Si prende dal tavolo           │
│ Ognuno cala una carta…       │          │ [Briscola] [Tressette]     [Scopa] [Scopone] [Rubamazzo]  │
│ [Briscola] [Tressette]       │          │ Scale e combinazioni                                      │
│ Si prende dal tavolo         │          │ [Burraco] [Scala 40] (Ramino, in arrivo)                  │
│ [Scopa] [Scopone]            │          └───────────────────────────────────────────────────────────┘
│ [Rubamazzo]                  │
│ Scale e combinazioni         │          Tutti i giochi (#/giochi): in alto «Quanti siete?» [Da solo] [2] [3]
│ [Burraco] [Scala 40]         │          [4] [5-8] [9 o più]; sotto gli scaffali Classici, Natale, In arrivo,
│ In arrivo: Ramino            │          con i giochi non adatti spenti e la frase «A Scopone si gioca in 4».
└──────────────────────────────┘
```

**Testi**
- Classici: «I giochi di carte italiani di sempre: briscola e tressette, scopa e scopone, burraco e scala 40. Si
  gioca in due, in tre o in coppia.»
  - «Si gioca a prese» · «Ognuno cala una carta: la più forte prende la mano.»
  - «Si prende dal tavolo» · «Con la tua carta prendi quelle scoperte in tavola.»
  - «Scale e combinazioni» · «Peschi, componi scale e tris, scarti. Con il mazzo francese.»
- Giochi di Natale: «I giochi delle feste, per tavolate grandi, con nonni e bambini. Il tabellone sulla TV, cartelle e
  carte sui telefoni.» · riga in fondo: «A Natale si gioca anche a briscola, scopa e rubamazzo: li trovi tra i
  Classici.»
  - «Per tutti, anche i bambini» · «Regole in un minuto, fino a 30 persone.»
  - «Con le monete virtuali» · «Monete senza alcun valore: servono solo per l'asta e la classifica.»
- In arrivo: «Carte: Ramino, Solitario · Da tavolo: Dama italiana, Scacchi, Backgammon, Domino».
- Filtro: «Quanti siete?» · gioco spento: «Non adatto: {frase dei giocatori}».

### 3.3 Scheda del gioco (`#/gioco/<id>`)

**Scopo**: in un colpo d'occhio che gioco è, per quanti, quanto dura, quanto è difficile, come si svolge; poi
scegliere come giocare. **Azione principale**: uno dei modi.

**Contenuto, in ordine**: nome ed emblema · frase breve · fila di dati (giocatori, durata, difficoltà, mazzo) · «Come
giocate?» (modi) · «Come si gioca» in 3 passi · «Regole complete» · «Regole della partita» (riassunto del
predefinito: le varianti si scelgono nel salotto) · «Il mazzo».

```
TELEFONO                                   COMPUTER / TV
┌──────────────────────────────┐          ┌─────────────────────────────────────────────────────────────┐
│ ← Classici                   │          │ ← Classici                                                  │
│ ▓▓▓▓ emblema (carte) ▓▓▓▓▓▓▓ │          │ ▓▓▓ emblema ▓▓▓  Briscola                ┌ Come giocate? ──┐│
│ Briscola                     │          │                  Tre carte in mano e la  │ [▣ Con la TV   ]││
│ Tre carte in mano e la       │          │                  briscola in tavola…     │ [▢ Ognuno dal  ]││
│ briscola in tavola: supera…  │          │ [2, 3 o 4 giocatori] [10 min] [Facile]   │ [  suo telefono]││
│ [2, 3 o 4] [10 min] [Facile] │          │ [Mazzo napoletano]                       │ [▢ Contro il   ]││
│ [Mazzo napoletano]           │          │ Come si gioca                            │ [  computer    ]││
│ Come giocate?                │          │ ① …  ② …  ③ …                            │ Regole complete ›││
│ [▣ Con la TV            ›]   │          │ Regole della partita: classiche…         └─────────────────┘│
│ [▢ Ognuno dal suo telefono›] │          │ Il mazzo: …                                                 │
│ [▢ Contro il computer   ›]   │          └─────────────────────────────────────────────────────────────┘
│ Come si gioca                │          Due colonne: a sinistra capire, a destra il pannello «Come giocate?»
│ ① …                          │          che resta in vista scorrendo (position: sticky, già nei browser TV).
│ ② …                          │
│ ③ …                          │
│ [ Regole complete › ]        │
│ Regole della partita         │
│ Si gioca con le regole più   │
│ diffuse…                     │
└──────────────────────────────┘
```

**Testi** (comuni; quelli di ogni gioco sono in §4)
- Fila di dati: «{giocatori} giocatori» · «{durata}» · «Facile» / «Media» / «Impegnativa» · «Mazzo napoletano» /
  «Mazzo francese» / «90 numeri» / «Figure di Tavolata».
- Difficoltà, frase sotto al tocco: Facile «Si impara in due minuti.» · Media «Si impara giocando una partita.» ·
  Impegnativa «Conviene leggere le regole o fare una partita contro il computer.»
- «Come giocate?»
  - **«Con la TV»** · «Il tavolo sulla TV, le carte sul telefono di ognuno.» · piccolo: «Con Chromecast o Google TV.
    Con iPhone si duplica lo schermo.»
  - **«Ognuno dal suo telefono»** · «Senza TV: ognuno vede il tavolo in piccolo e le sue carte. Anche da lontano:
    mandate il codice.»
  - **«Contro il computer»** · «Da solo: il computer prende gli altri posti. Si comincia subito.»
  - Giochi senza computer (Tombola, Mercante in rete), al posto del terzo modo: «Qui il computer non gioca: servono
    almeno {2|3} persone.»
- «Come si gioca» (3 passi, §4.3) · pulsante «Regole complete».
- «Regole della partita» · «Si gioca con le regole più diffuse. Il capotavola può cambiarle nel salotto, prima del
  via.» · elenco del predefinito (es. Scopa «Si gioca fino a 11 punti.»).
- «Il mazzo» · «Le carte si vedono con il mazzo che hai scelto: {nome}. Cambialo in Il tuo mazzo.» (Burraco e Scala
  40: «Si gioca con due mazzi francesi e quattro jolly.»)
- Gioco in arrivo: al posto dei modi «In arrivo: le regole sono già studiate, stiamo preparando il tavolo.»

Il nome «Solo telefoni» diventa «Ognuno dal suo telefono» (A12). Il valore nel codice (`gioca-insieme`) non cambia.

### 3.4 Regole del gioco (`#/gioco/<id>/regole` e foglio sopra il tavolo)

**Scopo**: regole complete, visive, consultabili in ogni momento. Nel tavolo (salotto, partita, fine) si aprono come
**foglio** (`<dialog>` già usato per l'aiuto TV): la rotta del tavolo non cambia e il collegamento resta aperto.

**Contenuto, in ordine** (uguale per tutti i giochi, come la pagina delle regole di cardgames.io [verificato]):
1. «In breve» (la frase) · 2. «Come si gioca» (i 3 passi) · 3. «Le carte» (valori e forza, con le carte disegnate da
`cardHTML`) · 4. «Punti e fine della partita» · 5. «Varianti» (predefinito segnato) · 6. «Parole del gioco» (glossario)
· 7. «Fonti» (pagat, Wikipedia, regolamenti: sono già scritte in testa a ogni `rules.js`).

```
TELEFONO (foglio a tutta altezza)          COMPUTER / TV: pagina a due colonne, indice a sinistra (sezioni 1-7)
┌──────────────────────────────┐
│ Regole · Briscola     Chiudi │
│ [In breve][Carte][Punti][Var.]  ← indice orizzontale che scorre
│ In breve …                   │
│ Le carte  [A][3][R][C][F]…   │
│ Punti e fine …               │
│ Varianti (in questa partita: │
│ ✓ due di coppe tolto in tre) │
│ Parole: carico, liscio, …    │
│ Fonti: pagat.com …           │
└──────────────────────────────┘
```

Nel tavolo il foglio mostra **le varianti in uso in quella partita** (`st.table.options`), non solo il predefinito.

Esempio completo (Briscola), da usare come modello per gli altri giochi (testi in §4.3 e §4.4):
- In breve: «Tre carte in mano e la briscola in tavola: supera i 60 punti.»
- Le carte: «Dalla più forte: asso, tre, re, cavallo, fante, 7, 6, 5, 4, 2.» · «Punti: asso 11, tre 10, re 4, cavallo
  3, fante 2; le altre zero. In tutto 120.»
- Punti e fine: «Vince chi fa più di 60 punti. 60 a 60 è patta. In quattro si contano i punti della coppia.»
- Parole del gioco: «Briscola: il seme che batte tutti gli altri.» · «Carico: asso o tre, le carte che valgono di
  più.» · «Liscio: una carta che vale zero punti.»

### 3.5 Contro il computer (`#/gioco/<id>/computer`)

**Scopo**: partire subito, ma sapendo contro quanti e quanto bravi. Tutto preselezionato: un tocco su «Inizia».

```
TELEFONO                                   COMPUTER / TV: lo stesso pannello al centro, largo 480 px
┌──────────────────────────────┐
│ ←  Briscola contro il        │
│    computer                  │
│ Quanti giocatori?            │
│ (●2) (3) (4 in coppia)       │
│ Tu e 1 computer.             │
│ Quanto è bravo?              │
│ (Facile) (●Normale) (Bravo)  │
│ Regole: classiche  Cambia ›  │
│ [        Inizia         ]    │
└──────────────────────────────┘
```

**Testi**: titolo «{Gioco} contro il computer» · «Quanti giocatori?» · frase che cambia: «Tu e {n} computer.» /
«In coppia: il tuo compagno è un computer.» · «Quanto è bravo?» · «Facile: sbaglia spesso, per imparare.» ·
«Normale: gioca come una persona attenta.» · «Bravo: si ricorda le carte uscite.» · «Regole: classiche · Cambia» ·
pulsante «Inizia». Il nome non si chiede se è già salvato; altrimenti il campo nome sta in questa schermata.

Posti predefiniti per gioco in §4.2 (`computer.posti`). Si ricorda l'ultima scelta (§5).

### 3.6 Entra con un codice (`#/entra`)

**Scopo**: entrare in un tavolo aperto da altri. Oggi va bene; si migliora l'errore.

**Testi**: titolo «Entra al tavolo» · «Scrivi le cinque lettere che vedi sulla TV, oppure inquadra il QR con la
fotocamera del telefono.» · campo · «Entra» · errori: «Il codice ha cinque lettere, come ABCDE.» · se c'è una O:
«Nei codici non c'è la lettera O: forse è una Q?» · se c'è una I: «Nei codici non c'è la lettera I: forse è una J o
una L?» (P1; in alternativa togliere la Q dall'alfabeto dei codici, §6).

P2, come Jackbox ([verificato]): codice e nome nella stessa schermata, «Siediti» porta dritto al salotto.

### 3.7 Nome (`#/t/CODICE`, prima del salotto)

**Scopo**: dare il nome e capire dove si sta entrando. **Azione principale**: «Apri il tavolo» / «Siediti».

```
┌──────────────────────────────┐
│ Tavolata                     │
│ Tavolo ABCDE · Briscola      │   ← ospite: gioco e capotavola presi dallo stato del tavolo
│ Come ti chiami?              │
│ Si gioca a Briscola con Anna.│
│ Il nome lo vedono tutti; le  │
│ tue carte le vedi solo tu.   │
│ [ Il tuo nome            ]   │
│ [        Siediti         ]   │
└──────────────────────────────┘
```

**Testi**
- Chi apre il tavolo: «Come ti chiami?» · «Stai aprendo un tavolo di {Gioco}. Sarai il capotavola: scegli le regole e
  dai il via.» · pulsante «Apri il tavolo».
- Chi entra: «Tavolo {CODICE} · {Gioco}» · «Come ti chiami?» · «Si gioca a {Gioco} con {Capotavola}. Il nome lo
  vedono tutti; le tue carte le vedi solo tu.» (senza gioco scelto: «{Capotavola} sta scegliendo il gioco.») ·
  pulsante «Siediti».
- Errori già presenti: «Scrivi il tuo nome.» · «Il tavolo è pieno.»

### 3.8 Salotto del capotavola (`#/t/CODICE`, fase salotto)

**Scopo**: preparare il tavolo in tre passi e dare il via. **Azione principale**: «Dai il via» (quando si può);
prima, il primo passo non fatto.

La lista «Prepara il tavolo» mette in ordine ciò che oggi sono sei blocchi uguali (A13). Ogni passo mostra il suo
stato (fatto / da fare) e si adatta al modo scelto nella scheda (`intent`, da salvare anche per chi ricarica: §5).

```
CON LA TV                                   OGNUNO DAL SUO TELEFONO
┌──────────────────────────────┐          ┌──────────────────────────────┐
│ ← Tavolo ABCDE      [TV] [⋯] │          │ ← Tavolo ABCDE      [TV] [⋯] │
│ ▓ Briscola  2-4 · 10 min     │          │ ▓ Briscola  2-4 · 10 min     │
│ Prepara il tavolo            │          │ Prepara il tavolo            │
│ ① Trasmetti sulla TV         │          │ ① Fai sedere gli altri       │
│   [▣ Trasmetti sulla TV]     │          │   ABCDE     [QR]             │
│   La TV diventa il tavolo…   │          │   [Condividi il link]        │
│ ② Fai sedere gli altri       │          │   Al tavolo (1): Anna (tu)   │
│   Inquadrano il QR sulla TV… │          │   [+ Aggiungi il computer]   │
│   Al tavolo (2): Anna, Bruno │          │ ② Regole della partita       │
│   [+ Aggiungi il computer]   │          │   Classiche.     [Cambia]    │
│ ③ Regole della partita       │          │ [   Dai il via   ] (spento)  │
│   Classiche.     [Cambia]    │          │ Servono 2, 3 o 4 giocatori…  │
│ [      Dai il via       ]    │          │ ▸ Come si gioca a Briscola   │
│ ▸ Come si gioca a Briscola   │          │ Cambia gioco ›               │
│ Cambia gioco ›               │          └──────────────────────────────┘
└──────────────────────────────┘          COMPUTER: stesse cose su due colonne (passi a sinistra; «Come si gioca» e
                                          seduti a destra). Il pulsante TV resta sempre in testata (G6).
```

Quando la TV è in onda il passo ① diventa «✓ In onda sulla TV · Ferma» e il passo ② dice «Inquadrano il QR sulla
TV». Il QR sul telefono resta in «Mostra il QR qui» (serve a chi duplica lo schermo e per i giochi a distanza).

**Testi**
- Testata: «Tavolo {CODICE}» · pulsante TV: «TV» / «● In onda» · menu «⋯» (§3.12) · freccia: «Lascia il tavolo».
- «Prepara il tavolo»
- ① (con la TV) «Trasmetti sulla TV» · «La TV diventa il tavolo. Le tue carte restano su questo telefono.» · fatto:
  «In onda sulla TV: il tavolo è lì, le tue carte qui.» · «Ferma»
- ② «Fai sedere gli altri» · con la TV: «Inquadrano il QR sulla TV, oppure aprono {host} e scrivono {CODICE}.» · senza
  TV: «Fagli inquadrare questo QR, oppure manda il link.» · «Condividi il link» (testo condiviso: «Vieni a giocare a
  {Gioco}: {link}») · «Mostra il QR qui» · «Al tavolo ({n})» · righe: «{Nome} (tu) · capotavola», «{Nome} ·
  computer · Togli», «{Nome} · non collegato» · «Aggiungi il computer» → scelta «Facile / Normale / Bravo».
- ③ «Regole della partita» · riassunto: «Classiche.» oppure le scelte cambiate in parole («Si gioca fino a 21
  punti.») · «Cambia».
- Via: «Dai il via» · sotto, quando è spento (frase corretta, A15): giochi con elenco «A {Gioco} si gioca in {2, 3
  o 4}: ora siete {n}.»; giochi con minimo e massimo «A {Gioco} si gioca da {min} a {max}: ora siete {n}.»; poi
  sempre «Aggiungi il computer o aspetta gli altri.» (senza computer: «Aspetta gli altri.»; troppi: «Qualcuno deve
  lasciare il tavolo, oppure cambiate gioco.»)
- «Come si gioca a {Gioco}» (i 3 passi, chiuso; aperto la prima volta, §5) · «Regole complete».
- «Cambia gioco» (§3.11) · «Il tuo mazzo» esce dal salotto e va nel menu ⋯.

### 3.9 Salotto dell'ospite

**Scopo**: sapere che cosa si aspetta e intanto imparare il gioco. **Azione principale**: nessuna obbligatoria;
leggere «Come si gioca».

```
┌──────────────────────────────┐
│ ← Tavolo ABCDE      [TV] [⋯] │
│ ▓ Briscola  2-4 · 10 min     │
│ Anna sta preparando il       │
│ tavolo: si comincia quando   │
│ dà il via.                   │
│ Al tavolo (3) …              │
│ Regole della partita:        │
│ classiche.     (solo lettura)│
│ ▾ Come si gioca a Briscola   │  ← aperto la prima volta che si gioca a questo gioco
│   ① … ② … ③ …                │
│   Regole complete ›          │
└──────────────────────────────┘
```

**Testi**: «{Capotavola} sta preparando il tavolo: si comincia quando dà il via.» · quando i giocatori bastano:
«Siete pronti: aspettate il via di {Capotavola}.» · senza gioco scelto: «{Capotavola} sta scegliendo il gioco.» ·
«Regole della partita: {riassunto}.» · cambio di gioco fatto dal capotavola, avviso breve: «Ora si gioca a {Gioco}.»
· cambio di regole: «{Capotavola} ha cambiato le regole: {riassunto}.»

### 3.10 Regole della partita (foglio del capotavola)

**Scopo**: cambiare le varianti capendo la conseguenza. **Dove**: nel salotto (e nella preparazione contro il
computer), non prima: il tavolo deve esistere subito perché gli altri possano entrare mentre si sceglie. **Chi**:
solo il capotavola; gli altri vedono il riassunto.

Regole del foglio:
1. In alto le scelte **base** (di solito una o due), sotto «Altre regole» chiuse (le **avanzate**).
2. Ogni opzione è una domanda con le risposte come **pulsanti a scelta** (non tendine), il predefinito segnato
   «(di solito)», e **una frase che dice che cosa cambia**.
3. Le opzioni che non valgono per il numero di giocatori attuale non si mostrano; nell'elenco avanzato compaiono
   spente con «Vale solo in tre» (metadato `when`, §4.4).
4. «Torna alle regole classiche» rimette i predefiniti.
5. Ogni modifica arriva a tutti: gli ospiti vedono il riassunto aggiornato.

```
┌──────────────────────────────┐
│ Regole della partita  Fatto  │
│ Si gioca fino a              │
│ (●11 di solito) (16) (21)    │
│ Più punti, partita più lunga.│
│ ▸ Altre regole (1)           │
│   Tre o quattro re in tavola │
│   (●Si ridanno) (Si gioca)   │
│   …frase…                    │
│ Torna alle regole classiche  │
└──────────────────────────────┘
```

Testi di tutte le opzioni: §4.4.

### 3.11 Cambia gioco (foglio)

Stesso ordine del catalogo: titolo «Classici» con i 7 giochi, poi «Giochi di Natale» con i 4 (A6). Ogni gioco con
«{giocatori}» e un segno «Adatto a voi» se il numero di persone sedute va bene. Testi: «Cambia gioco» · «Siete {n}:
i giochi adatti sono segnati.» · gioco non adatto (si può scegliere lo stesso): «A {Gioco} si gioca {frase}.»

A fine partita il pulsante si chiama «Cambia gioco o regole» e porta al salotto (A28).

### 3.12 Menu del tavolo «⋯» (telefono: salotto, partita, fine)

**Scopo**: le cose che servono sempre, nello stesso posto, senza uscire (A4). In partita la testata diventa:
`[nome del gioco] [TV] [⋯]`; il codice del tavolo va dentro il menu.

```
┌──────────────────────────────┐
│ Briscola · Tavolo ABCDE      │
│ ? Regole di Briscola         │
│ ▢ Trasmetti sulla TV         │   (in onda: «Ferma la TV»)
│ ⇪ Invita: ABCDE · Condividi  │
│ ▦ Il tuo mazzo               │
│ ⏹ Interrompi la partita      │   (solo capotavola, in partita)
│ ↩ Lascia il tavolo           │
└──────────────────────────────┘
```

**Testi e conferme**
- «Regole di {Gioco}» (foglio §3.4) · «Trasmetti sulla TV» / «Ferma la TV» · «Invita: tavolo {CODICE}» ·
  «Condividi il link» · «Il tuo mazzo».
- «Interrompi la partita» → «La partita finisce per tutti e tornate al salotto. Interrompere?» · «Interrompi» ·
  «Continua a giocare». (Il server lo permette già: messaggio `salotto`.)
- «Lascia il tavolo», nel salotto e a fine partita → «Lasci il tavolo {CODICE}? Potrai rientrare con il codice.» (al
  capotavola in più: «Il ruolo di capotavola passa a {Nome}.») · «Lascia» · «Resta». Manda `esci`, poi porta a `#/`.
- «Lascia il tavolo» in partita (il server tiene il posto) → «Il tuo posto resta: quando tocca a te gli altri ti
  aspettano. Rientri con il codice {CODICE} o dalla pagina d'inizio.» · «Esci lo stesso» · «Resta».
- La freccia «←» del salotto fa la stessa cosa di «Lascia il tavolo» (A2).

### 3.13 Fine della partita

**Scopo**: risultato chiaro, poi decidere: rivincita, altro gioco, uscita. Nessuno resta senza un'azione (A5).

```
CAPOTAVOLA                                 OSPITE                                  TV
┌──────────────────────────────┐          ┌──────────────────────────────┐      ┌───────────────────────────┐
│ Hai vinto                    │          │ Hai perso                    │      │ Vince Bruno               │
│ Anna 71 · Bruno 49           │          │ Anna 71 · Bruno 49           │      │ Bruno 71 · Anna 49        │
│ [   Un'altra partita    ]    │          │ Anna decide se giocare       │      │ Il capotavola può ridare  │
│ Stesso gioco, stesse regole. │          │ ancora.                      │      │ le carte dal telefono.    │
│ [ Cambia gioco o regole ]    │          │ Regole ›   Lascia il tavolo  │      │ Al prossimo giro: Carla   │
│ Lascia il tavolo             │          └──────────────────────────────┘      └───────────────────────────┘
│ Carla aspetta di sedersi.    │
└──────────────────────────────┘
```

**Testi**: «Un'altra partita» · «Stesso gioco, stesse regole.» · «Cambia gioco o regole» · «Lascia il tavolo» ·
ospite: «{Capotavola} decide se giocare ancora.» · chi aspetta (A3): «{Nome} aspetta di sedersi: entra alla prossima
partita.» · se con lui i posti non vanno bene: «Con {Nome} siete {n}: a {Gioco} si gioca {frase}. Cambiate gioco o
qualcuno lascia il posto.» · TV: invariata più «Al prossimo giro: {nomi}». P2: «Stasera» (vittorie della serata,
idea di `03-strategia.md` §6).

### 3.14 TV in attesa (`#/tv/CODICE`, fase salotto)

**Scopo**: far sedere tutti e, mentre si aspetta, insegnare il gioco a chi guarda la TV (A27). Il codice resta
l'elemento più grande (05-brand §8).

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Tavolata                                                        Tavolo ABCDE │
│ Siediti al tavolo          ┌──────┐        Al tavolo (3)                     │
│ Inquadra il QR, oppure     │  QR  │        ● Anna · capotavola               │
│ apri {host} e scrivi       │      │        ● Bruno                           │
│ A B C D E                  └──────┘        ● Nonna Ada · computer            │
│ ──────────────────────────────────────────────────────────────────────────── │
│ ▓ Briscola · 2, 3 o 4 giocatori · circa 10 minuti                            │
│ ① Ricevi tre carte…     ② A turno ognuno gioca…     ③ Chi prende pesca…      │
│ Il capotavola dà il via dal telefono.                                        │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Testi**: invariati sopra; fascia del gioco: «{Gioco} · {giocatori} giocatori · {durata}» + i 3 passi + «Il
capotavola dà il via dal telefono.» · senza gioco: «Il primo che entra è il capotavola e sceglie il gioco.» · in
fondo, solo se la pagina non è un ricevitore (duplicazione): «Questo schermo è il tavolo. Duplicalo sulla TV: qui non
si vedono le carte di nessuno.» · «Come si fa» · «Schermo intero» (già così).

### 3.15 Trasmettere sulla TV e stato «in onda»

Resta la logica di G6: dove c'è la Presentation API il telefono chiede la TV e resta la mano; dove non c'è, la
finestra d'aiuto spiega AirPlay / Duplica schermo e offre «Usa questo schermo come tavolo». Cambiano i posti:
- Il pulsante **TV** sta **sempre** nella testata del tavolo (salotto, partita, fine) e nel menu ⋯; nel salotto in
  modo «Con la TV» è anche il passo ①.
- Stato in un solo segno, uguale ovunque: «TV» (spento) · «● In onda» (acceso, puntino rosso che pulsa, già fatto).

**Testi della finestra** (ritoccati, A22): titolo «Trasmetti il tavolo sulla TV» · avviso «Non trovo TV o
Chromecast: devono essere accesi e sulla stessa rete Wi‑Fi di questo telefono.» · «Chromecast o Google TV: con Chrome
su Android o sul computer tocca «Trasmetti sulla TV» e scegli la TV. La TV diventa il tavolo e le tue carte restano su
questo telefono.» · «iPhone, iPad e Mac: si può solo duplicare lo schermo intero. Allora questo schermo diventa il
tavolo (qui le carte non si vedono) e si gioca dagli altri telefoni.» · «Usa questo schermo come tavolo» · «Centro di
Controllo › Duplica schermo (iPhone) · Impostazioni rapide › Trasmetti (Android).» DA VERIFICARE SU IPHONE e con un
Chromecast vero.

### 3.16 Errori e stati del tavolo

| Stato | Testo | Azioni |
|---|---|---|
| Collegamento in corso | «Mi collego al tavolo {CODICE}…» | — |
| Tavolo non trovato | «Tavolo non trovato» · «Nessun tavolo aperto ha il codice {CODICE}. Controlla le lettere sulla TV: i tavoli si chiudono dopo 6 ore senza giocare.» | «Riscrivi il codice» (`#/entra`) · «Torna all'inizio»; sulla TV solo «Torna all'inizio» |
| Partita in corso (chi arriva tardi) | «Partita in corso» · «Al tavolo {CODICE} si gioca a {Gioco}. Ti siedi appena finisce questa partita: lascia aperta questa pagina.» | «Regole di {Gioco}» · «Torna all'inizio» · P2 «Guarda il tavolo» (vista della TV) |
| Collegamento perso | «Sei senza rete: riprendo appena torna» (barra sul telefono e sulla TV, dal 05/12/2026: si riprova senza fine, «Tavolo non trovato» solo dopo un 404 vero del tavolo; `apps/hub/src/net.js`) | — |
| Collegamento che non si apre con la rete che c'è | «Il tavolo non risponde: riprovo» (la GET del tavolo risponde, il collegamento no) | — |
| Quinta TV sullo stesso tavolo | «Ci sono già 4 TV: spegnine una» (barra; si riprova e la TV entra appena un'altra si spegne; la stessa pagina che si ricollega non conta due volte; provato nel server di sviluppo e con il Durable Object finto, non ancora sul sito) | — |
| Collegamenti finiti (64) | «Il tavolo è pieno: riprovo tra poco» (barra) | — |
| Tavolo pieno | «Il tavolo è pieno: ci sono già 30 persone.» | «Torna all'inizio» |
| Capotavola uscito | avviso a tutti: «{Nome} ha lasciato il tavolo: ora il capotavola è {Nome}.» | — |
| Capotavola non collegato (P1) | «{Nome} non è collegato. Se non torna entro un minuto, il capotavola passa a {Nome}.» | — |
| Mossa non valida | messaggi del motore (già fatti) | — |

### 3.17 Come funziona (`#/come`)

**Scopo**: spiegare tutto il prodotto in una pagina, per chi vuole capire prima di giocare.

**Testi**
- Titolo «Come funziona» · «Tavolata è un tavolo da gioco che si apre sul telefono. Niente account, niente da
  installare, niente denaro.»
- «Tre modi di giocare»
  - «Con la TV» · «Chi apre il tavolo lo trasmette sulla TV. Gli altri inquadrano il QR. Sulla TV si vede il tavolo,
    sul telefono le tue carte.»
  - «Ognuno dal suo telefono» · «Senza TV: ognuno vede il tavolo in piccolo e le sue carte. Funziona anche a
    distanza: basta mandare il codice o il link.»
  - «Contro il computer» · «Da solo: scegli quanti avversari e quanto sono bravi.»
- «Il capotavola» · «Chi apre il tavolo è il capotavola: sceglie il gioco e le regole, dà il via e decide se
  giocare ancora. Se lascia il tavolo, il ruolo passa a chi è entrato dopo.»
- «Le tue carte restano tue» · «La TV e gli altri telefoni non ricevono mai le tue carte: le vede solo il tuo
  telefono.»
- «I giochi» · «Classici: i giochi di carte di sempre. Giochi di Natale: per le feste, in tanti. Ogni gioco ha le sue
  regole complete, con le varianti da scegliere prima del via.»
- «Domande»: «Ho un iPhone: posso usare la TV?» → «Sì, duplicando lo schermo con AirPlay: quel telefono diventa il
  tavolo e si gioca dagli altri.» · «La TV non compare nell'elenco» → «TV e telefono devono essere sulla stessa rete
  Wi‑Fi; con Chrome su Android funziona meglio.» · «Qualcuno è uscito durante la partita» → «Il suo posto resta: può
  rientrare con il codice.» · «C'è denaro in gioco?» → «No,
  mai. Dove la tradizione usa le monete, qui sono virtuali e senza alcun valore.»
- Pulsanti «Inizia a giocare» · «Rivedi i suggerimenti» (§5.4).

### 3.18 Il tuo mazzo (`#/mazzo`)

Resta com'è (funziona). Aggiungere una riga: «Burraco e Scala 40 si giocano sempre con il mazzo francese.» Dal tavolo
si apre dal menu ⋯ come foglio.

## 4. Dati da aggiungere al catalogo (`games/catalog.js`)

### 4.1 Campi

| Campo | Tipo | Uso |
|---|---|---|
| `categoria` | `'classici'` \| `'natale'` \| `'presto'` | scaffale (sostituisce `cats[0]` per l'hub; `cats` resta per il futuro) |
| `famiglia` | `'prese'` \| `'tavolo'` \| `'scale'` \| `'tutti'` \| `'monete'` | sottocategoria |
| `ordine` | numero | ordine nello scaffale |
| `tagline` | testo, una riga | carta del catalogo, scheda, TV |
| `giocatori` | testo | «2, 3 o 4» (sostituisce `players`; i numeri veri restano in `rules.players`) |
| `durata` | `[min, max]` minuti | «10 min», «20-40 min»: stime delle ricerche (`02-catalogo.md`), **non misurate** |
| `difficolta` | `'facile'` \| `'media'` \| `'impegnativa'` | scheda e carta del catalogo |
| `mazzo` | `'napoletano'` \| `'francese2'` \| `'numeri'` \| `'figure'` | dato della scheda |
| `emblema` | elenco di carte per `cardHTML`, oppure `{ numero }` / `{ figure }` | volto del gioco |
| `colore` | gettone della famiglia | fascia della carta (decide l'Agente 4) |
| `passi` | 3 testi | «Come si gioca» |
| `daSapere` | 2-4 testi | carte, punti e fine (foglio delle regole, P0) |
| `computer` | `false` oppure `{ posti, scelte }` | posti predefiniti e possibili contro il computer |
| `tutorial` | booleano | serve la «prima partita guidata» (§5.3) |

Restano `id`, `name`, `stato`, `seme` (finché l'emblema non c'è), `blurb` (sostituita da `tagline`).

### 4.2 Valori per gioco

Colore della famiglia (proposta, da confermare con l'Agente 4: i colori dei semi solo come fascia, non come sfondo
pieno): **prese** = spade `#3F7CF0` · **tavolo** = denari `#FFC53D` · **scale** = bastoni `#2FA66A` · **Natale** (tutti
e monete) = coppe `#F0524B`.

Emblema: carte già disegnate da `cardHTML` (codici del motore: `D` denari, `C` coppe, `S` spade, `B` bastoni, 8 fante,
9 cavallo, 10 re; francese `H` cuori, `Q` quadri, `F` fiori, `P` picche, 11 J, 12 Q, 13 K, `J1` jolly). Niente
disegni nuovi, niente ricalchi.

| Gioco | Cat. · famiglia · ordine | Giocatori | Durata | Difficoltà | Mazzo | Emblema (e perché) | Computer: posti (scelte) | Tutorial |
|---|---|---|---|---|---|---|---|---|
| Briscola | classici · prese · 1 | 2, 3 o 4 (in coppia) | 10 min | facile | napoletano | `B1`, `B3` + dorso di traverso (i due carichi e il mazzo con la briscola) | 2 (2, 3, 4) | no |
| Scopa | classici · tavolo · 2 | 2, 3 o 4 (in coppia) | 15-25 min | media | napoletano | `D7` (il settebello) | 2 (2, 3, 4) | no |
| Burraco | classici · scale · 3 | 2, o 4 in coppia | 60-90 min | impegnativa | francese2 | `H3`…`H8` + `J1` a ventaglio (un burraco: sette carte) | 4 (2, 4) | sì |
| Scala 40 | classici · scale · 4 | da 2 a 6 | 45-90 min | impegnativa | francese2 | `P10`, `P11`, `P12`, `P13` (10 J Q K: 40 punti, l'apertura) | 4 (da 2 a 6) | sì |
| Tressette | classici · prese · 5 | 2, o 4 in coppia | 20-40 min | media | napoletano | `S1`, `S2`, `S3` (la napoletana) | 4 (2, 4) | sì |
| Scopone | classici · tavolo · 6 | 4 in coppia | 30-40 min | media | napoletano | `C7`, `D7`, `S7`, `B7` (i quattro sette della primiera) | 4 (4) | no |
| Rubamazzo | classici · tavolo · 7 | da 2 a 4 | 5-15 min | facile | napoletano | `B10`, `C10` (due re: il furto del mazzetto) | 2 (2, 3, 4) | no |
| Tombola | natale · tutti · 1 | da 2 a 30 | 15-30 min | facile | numeri | `{ numero: 90 }` e una riga di cartella | no | no |
| Cucù | natale · tutti · 2 | da 3 a 20 | 15-30 min | facile | napoletano | `B10` con la scritta «cucù!» | 5 (da 3 a 8 nel menu) | no |
| Sette e mezzo | natale · monete · 3 | da 2 a 12 | 15-30 min | facile | napoletano | `C7`, `D8` (sette e fante: il sette e mezzo reale) | 4 (da 2 a 8 nel menu) | no |
| Mercante in rete | natale · monete · 4 | da 3 a 20 | 20-40 min | media | figure | `{ figure: ['abete', 'regalo'] }` (figure nostre) | no | sì |

Note: i posti predefiniti contro il computer seguono la forma più comune al tavolo vero (Scopone sempre 4; Tressette e
Burraco in coppia); sono **scelte di progetto da confermare** con chi studia le regole (Agente 1). Ordine nello
scaffale Classici per notorietà (stima, nessun dato di mercato: `02-catalogo.md` §1); nella pagina di categoria vale
il raggruppamento per famiglia.

### 4.3 Frase breve e «Come si gioca in 3 passi» (controllati su `games/<id>/rules.js`)

**Briscola** · «Tre carte in mano e la briscola in tavola: supera i 60 punti.»
1. «Ricevi tre carte. La carta scoperta sotto il mazzo decide la briscola, il seme che batte tutti gli altri.»
2. «A turno ognuno gioca una carta: prende la briscola più alta, altrimenti la carta più alta del seme di chi ha
   cominciato. Non c'è obbligo di rispondere al seme.»
3. «Chi prende pesca per primo e gioca per primo. Finite le carte si contano i punti: vince chi supera 60.»
- Da sapere: «Punti: asso 11, tre 10, re 4, cavallo 3, fante 2; le altre zero (120 in tutto).» · «60 a 60 è patta.» ·
  «In quattro si gioca in coppia con chi sta di fronte; in tre si toglie un due.»

**Scopa** · «Prendi le carte dal tavolo: settebello, primiera, denari e scope.»
1. «Ricevi tre carte; quattro sono scoperte in tavola. Quando le finite, se ne danno altre tre.»
2. «Gioca una carta: prendi la carta di pari valore oppure, se non c'è, più carte che sommate fanno il suo valore
   (fante 8, cavallo 9, re 10). Se puoi prendere, devi prendere. Se svuoti la tavola fai scopa.»
3. «Finito il mazzo, punti a chi ha più carte, più denari, il settebello e la primiera, più uno per ogni scopa. Si
   gioca fino a 11.»
- Da sapere: «Se in tavola c'è la carta uguale si prende quella, non la somma.» · «Con l'ultima carta della smazzata
  non si fa scopa; le carte rimaste vanno a chi ha preso per ultimo.» · «In parità un punto non si dà.»

**Burraco** · «Scale e tris con due mazzi e i jolly: fai un burraco e chiudi.»
1. «Si gioca con due mazzi francesi e quattro jolly. Ricevi 11 carte; da parte ci sono due pozzetti da 11 carte.»
2. «Al tuo turno: pesca dal tallone oppure prendi tutti gli scarti; cala scale (stesso seme, in fila) o tris (stesso
   valore) di almeno tre carte, o attacca carte ai giochi tuoi o della tua coppia; poi scarta una carta. Jolly e due
   fanno da matta, una per gioco.»
3. «Chi finisce le carte prende il pozzetto e continua. Per chiudere servono il pozzetto, almeno un burraco (un gioco
   di sette carte) e uno scarto finale. Si gioca fino a 1005 punti.»
- Da sapere: «Valori: jolly 30, due 20, asso 15, dal re all'otto 10, dal sette al tre 5.» · «Burraco pulito (senza
  matte) 200, sporco 100; chiusura 100; pozzetto non preso meno 100.» · «Non si chiude scartando una matta.»

**Scala 40** · «Apri con quaranta punti, poi attacca e chiudi prima degli altri.»
1. «Si gioca con due mazzi francesi e quattro jolly. Ricevi 13 carte.»
2. «Al tuo turno pesca dal tallone, cala o attacca, poi scarta. La prima volta devi aprire: calare giochi che valgono
   almeno 40 punti (scale dello stesso seme in fila, oppure tre o quattro carte dello stesso valore e di semi
   diversi). Dopo puoi attaccare ai giochi di tutti.»
3. «Chi scarta l'ultima carta chiude; gli altri contano le carte che hanno in mano. A 101 punti sei fuori: vince
   l'ultimo rimasto.»
- Da sapere: «Valori per aprire: figure 10, asso 1 o 11, le altre il loro numero; il jolly vale la carta che
  sostituisce.» · «Un solo jolly per gioco.» · «Lo scarto si prende solo dopo aver aperto e se lo usi subito.» ·
  «Carte in mano a fine mano: jolly 25, asso 11, figure 10.»

**Tressette** · «Senza briscola: rispondi al seme, conta i terzi e accusa il buon gioco.»
1. «Ricevi dieci carte. Non c'è briscola: prende la carta più alta del seme di chi apre. Dalla più forte: tre, due,
   asso, re, cavallo, fante, 7, 6, 5, 4.»
2. «Devi rispondere al seme; se non ce l'hai giochi quello che vuoi, ma non prendi. In due, dopo ogni presa si pesca
   dal monte; in quattro chi apre può fare un segnale al compagno: busso, striscio o volo.»
3. «Contano l'asso (un punto), tre, due e figure (un terzo ciascuno) e l'ultima presa (un punto). Le accuse danno punti
   in più. Si gioca fino a 31.»
- Da sapere: «Accuse: tre o quattro assi, due o tre (3 punti, 4 se sono tutti e quattro); napoletana, asso, due e tre
  dello stesso seme (3 punti).» · «Le accuse si segnano da sole, se non si cambia la regola.» · «A smazzata ci sono 11
  punti: i terzi che avanzano non si contano.»

**Scopone** · «La scopa in quattro, a coppie: tutte le carte in mano dall'inizio.»
1. «Siete in quattro, due coppie: il compagno sta di fronte. Si danno subito dieci carte a testa e la tavola è vuota.»
2. «Si prende come nella scopa: la carta uguale o la somma, e se puoi prendere devi farlo. Non si pesca più: conta la
   memoria, le prese restano coperte.»
3. «A fine smazzata: carte, denari, settebello, primiera e scope. Vince la prima coppia che arriva a 11.»
- Da sapere: «Con l'ultima carta della smazzata non si fa scopa.» · «Varianti: nove carte e quattro in tavola, re
  bello, napola, napoleone.»

**Rubamazzo** · «Il primo gioco di carte dei bambini: ruba il mazzetto di chi ha la carta uguale.»
1. «Ricevi tre carte; quattro sono scoperte in tavola. Quando le finite, se ne danno altre tre.»
2. «Gioca una carta: prendi dalla tavola una carta dello stesso valore (non si prende per somma), oppure ruba tutto il
   mazzetto di un altro se in cima c'è una carta uguale alla tua. Se puoi prendere dalla tavola, devi prendere.»
3. «Quando le carte finiscono, quelle rimaste vanno a chi ha preso per ultimo. Vince chi ha più carte.»
- Da sapere: «Di ogni mazzetto si vede solo la carta in cima.» · «Si gioca una sola smazzata.»

**Tombola** · «Il tabellone sulla TV, le cartelle sul telefono: ambo, terno, quaterna, cinquina e tombola.»
1. «Ognuno riceve le sue cartelle sul telefono (due, se non si cambia la regola). Il capotavola tiene il banco ed
   estrae i numeri, dall'1 al 90.»
2. «I numeri usciti si segnano da soli sulle cartelle e sul tabellone della TV.»
3. «I premi vanno in ordine: ambo, terno, quaterna e cinquina sulla stessa riga, poi tombola con tutta la cartella.
   Chi lo fa per primo lo prende; se si fa insieme, si divide.»
- Da sapere: «Ogni cartella ha tre righe e quindici numeri.» · «I premi sono solo onori: nessun valore.» · «Con il
  tombolino si continua per una seconda tombola.»

**Cucù** · «Una carta sola: tienila o scambiala col vicino. La più bassa perde una vita.»
1. «Ognuno riceve una carta coperta. Il re è la più alta, l'asso la più bassa; il seme non conta.»
2. «A turno tieni la tua carta o scambiala con quella di chi viene dopo di te. Se lui ha un re dice «cucù!» e lo
   scambio non si fa. Il mazziere, per ultimo, può cambiare la sua con una carta del mazzo.»
3. «Si scoprono le carte: chi ha la più bassa perde una vita. Chi resta senza vite esce; vince l'ultimo rimasto.»
- Da sapere: «Se in più hanno la carta più bassa, perdono tutti.» · «Le vite sono segnalini senza valore.»

**Sette e mezzo** · «Avvicinati a sette e mezzo senza sballare. Monete virtuali, senza alcun valore.»
1. «Ognuno riceve una carta coperta e mette in gioco una moneta virtuale. L'asso vale 1, dal 2 al 7 il loro numero, le
   figure mezzo punto; il re di denari è la matta.»
2. «A turno chiedi carta o stai: avvicinati a sette e mezzo senza superarlo. Se lo superi hai sballato e la moneta va
   al banco.»
3. «Alla fine gioca il banco: chi ha più punti del banco riceve una moneta, chi ne ha uguali o meno la cede. Dopo
   dieci mani vince chi ha più monete.»
- Da sapere: «Il primo banco è il capotavola.» · «Sette e mezzo con due carte (un sette e una figura) è reale: vale
  doppio e il banco passa a chi lo fa.» · «Chi finisce le monete guarda la partita.»

**Mercante in rete** · «L'asta delle feste: compra, vendi e spera che esca la tua figura tra i premi.»
1. «Ognuno riceve alcune carte figura e delle monete virtuali, senza valore; una parte va nei premi. Il mercante è il
   capotavola e gioca anche lui.»
2. «Il mercante mette all'asta le carte avanzate: offri 1, 2 o 5 monete in più; lui aggiudica. Poi scopre le sue carte
   una alla volta: chi ha la figura uguale la perde. Intanto ognuno può vendere e comprare carte dagli altri.»
3. «Alla fine si scoprono le carte premio, dalla più piccola alla più ricca: chi ha la figura uguale prende quel
   premio. Vince chi ha più monete.»
- Da sapere: «Le carte di tutti sono scoperte: si vedono anche sulla TV.» · «Le figure sono disegnate da noi.»

Correzioni ai testi attuali del catalogo (A29): Tressette «si dichiara: busso, striscio, volo» → frase sopra; Burraco
«il burraco da chiudere» → frase sopra.

### 4.4 Opzioni delle regole: testi, livello, quando valgono

Metadati proposti per ogni opzione in `rules.js` (il motore li ignora: `resolveOptions` legge solo `default` e
`values`): `title` (domanda), `names` (nome di ogni valore), `help` (che cosa cambia), `advanced: true` (secondo
livello), `when` (es. `{ seats: [3] }`, `{ carte: 9 }`). I nomi dei valori non usano «paga».

| Gioco · opzione | Livello | Quando | Domanda | Valori (★ = predefinito) | Che cosa cambia |
|---|---|---|---|---|---|
| Briscola · `dueTolto` | avanzata | in 3 | «In tre: quale due si toglie?» | Denari · ★Coppe · Spade · Bastoni | «In tre si gioca con 39 carte, così ognuno ne ha lo stesso numero. Cambia solo quale carta resta fuori.» |
| Briscola · `carteDelCompagno` | avanzata | in 4 | «In quattro: all'ultima mano vedi le carte del compagno?» | ★Sì · No | «Sì: finito il mazzo vedi le carte del compagno e potete giocare d'accordo. No: ognuno vede solo le sue.» |
| Scopa · `punti` | base | — | «Si gioca fino a» | ★11 · 16 · 21 punti | «Più punti, partita più lunga.» |
| Scopa · `treRe` | avanzata | — | «Tre o quattro re scoperti all'inizio?» | ★Si ridanno le carte · Si gioca lo stesso | «Se tra le carte in tavola ci sono tre o quattro re, si rimescola e si ridà.» |
| Scopone · `carte` | base | — | «Come si danno le carte?» | ★10 a testa, tavola vuota · 9 a testa e 4 in tavola | «Con 10 carte la prima mossa non prende niente; con 9 si comincia con quattro carte da prendere.» |
| Scopone · `punti` | base | — | «Si gioca fino a» | ★11 · 16 · 21 punti | «Più punti, partita più lunga.» |
| Scopone · `reBello` | avanzata | — | «Re bello?» | ★No · Sì | «Sì: chi prende il re di denari fa un punto, come per il settebello.» |
| Scopone · `napola` | avanzata | — | «Napola?» | ★No · Sì | «Sì: chi prende asso, due e tre di denari fa tanti punti quanto è lunga la fila di denari che parte dall'asso.» |
| Scopone · `napoleone` | avanzata | — | «Napoleone?» | ★No · Sì | «Sì: la coppia che prende tutti e dieci i denari vince la partita (si conta a fine smazzata).» |
| Scopone · `treRe` | avanzata | con 9 carte | «Tre o quattro re in tavola?» | ★Si ridanno le carte · Si gioca lo stesso | «Vale solo con 9 carte a testa, quando ci sono carte in tavola.» |
| Tressette · `punti` | base | — | «Si gioca fino a» | 21 · ★31 · 41 punti | «A 31 nessuno vince con una sola smazzata.» |
| Tressette · `accuse` | base | — | «Le accuse (tre assi, due o tre; napoletana)» | ★Le segna il gioco · Le dichiari tu · Senza accuse | «Le accuse danno punti a chi ha certe carte all'inizio. Le segna il gioco: le conta da solo alla tua prima carta. Le dichiari tu: tocca «Accusa» prima di giocare, se no le perdi.» |
| Tressette · `segnali` | avanzata | in 4 | «Segnali al compagno» | ★Busso, striscio e volo · Busso e volo · Nessuno | «Chi apre la mano può dire qualcosa al compagno sulle sue carte. Si vedono sulla TV, come al tavolo dove si dicono ad alta voce.» |
| Burraco · `punti` | base | — | «Si gioca fino a» | 505 · ★1005 · 1505 · 2005 · Una mano sola | «Una mano sola: partita breve. A 2005: una serata intera.» |
| Burraco · `premi` | avanzata | — | «Quanto valgono i burrachi?» | ★Pulito 200, sporco 100 · Anche semipulito 150 · Anche semipulito, super burraco e burraco reale | «Pulito se non ha matte, sporco se ne ha una. Le altre scelte aggiungono i premi dei tornei.» |
| Scala 40 · `uscita` | base | — | «Si esce a» | ★101 · 201 punti · Una mano sola | «Chi arriva a questi punti è fuori; vince l'ultimo rimasto. Una mano sola: vince chi chiude.» |
| Scala 40 · `aperturaConScarto` | avanzata | — | «Prendere lo scarto per aprire?» | ★No · Sì | «Sì: chi non ha ancora aperto può prendere l'ultimo scarto, ma solo se apre subito usandolo.» |
| Scala 40 · `chiusuraInMano` | avanzata | — | «Chiusura in mano conta doppio?» | ★No · Sì | «Sì: se apri e chiudi nello stesso turno, gli altri contano doppio; chi ha ancora tutte le carte ne conta 100.» |
| Scala 40 · `aperturaSenzaJolly` | avanzata | — | «Apertura senza jolly?» | ★No · Sì | «Sì: i 40 punti dell'apertura si fanno con giochi senza jolly; i giochi con il jolly si possono calare ma non contano.» |
| Scala 40 · `nonApertoCento` | avanzata | — | «Chi non ha aperto conta 100?» | ★No · Sì | «Sì: a fine mano chi non ha ancora aperto conta 100 punti, qualunque carta abbia.» |
| Rubamazzo · `prendeTutte` | avanzata | — | «Più carte uguali in tavola?» | ★Se ne prende una · Si prendono tutte | «Se in tavola ci sono due 5 e giochi un 5: ne prendi uno solo, oppure tutti e due.» |
| Tombola · `cartelle` | base | — | «Cartelle a testa» | 1 · ★2 · 3 · 4 · 6 | «Più cartelle, più numeri da seguire. Con 6 hai tutti i 90 numeri.» |
| Tombola · `tombolino` | base | — | «Dopo la tombola» | ★Si finisce · Si continua per il tombolino | «Con il tombolino si gioca ancora per una seconda tombola.» |
| Sette e mezzo · `monete` | base | — | «Monete virtuali a testa» | 10 · ★20 · 50 | «Monete senza alcun valore: ogni mano ne mette in gioco una. Servono solo per la classifica.» |
| Sette e mezzo · `mani` | base | — | «Quante mani?» | ★10 · 20 · Finché volete | «Finché volete: la partita la chiude il banco o il capotavola dal riepilogo.» (oggi si vede «0», A14) |
| Sette e mezzo · `pari` | avanzata | — | «A parità con il banco» | ★Vince il banco · Nessuno cede la moneta | «Con gli stessi punti del banco: di solito vince il banco; con l'altra scelta ognuno tiene la sua moneta.» |
| Sette e mezzo · `reale` | avanzata | — | «Sette e mezzo reale» | ★Sette e una figura · Sette e figura dello stesso seme | «Il reale (sette e mezzo con due carte) vale doppio e fa passare il banco.» |
| Sette e mezzo · `mattaDaSola` | avanzata | — | «La matta da sola vale» | ★Da 1 a 7 · Mezzo punto | «Il re di denari, se è la tua unica carta, vale quanto ti conviene oppure solo mezzo punto.» |
| Mercante · `monete` | base | — | «Monete virtuali a testa» | 30 · ★50 · 100 | «Monete senza alcun valore: servono per l'asta e per la classifica.» |
| Mercante · `premi` | base | — | «Quante carte premio?» | ★3 · 4 · 5 | «Più premi: più persone prendono qualcosa, ma ogni premio è più piccolo.» |
| Mercante · `quota` | avanzata | — | «Monete che ognuno mette nei premi» | ★5 · 10 | «All'inizio ognuno mette queste monete nei premi; le aste li fanno crescere.» (oggi «montepremi») |
| Mercante · `carte` | avanzata | — | «Come si danno le carte?» | ★In parti uguali, con l'asta · Il più possibile, anche senza asta | «Con l'asta avanzano alcune carte che il mercante vende al migliore offerente.» |
| Cucù · `vite` | base | — | «Vite a testa» | ★3 · 5 | «Con 5 vite la partita dura di più. Le vite sono segnalini senza valore.» |
| Cucù · `mazziereRe` | avanzata | — | «Il mazziere ha un re?» | ★Si gioca · La mano finisce subito | «Se il mazziere ha un re lo mostra e la mano finisce senza scambi.» |
| Cucù · `assoDenari` | avanzata | — | «Asso di denari» | ★Come le altre · Fa perdere due vite | «Chi resta con l'asso di denari perde due vite invece di una.» |
| Cucù · `dieciDenari` | avanzata | — | «Re di denari» | ★Come le altre · Fa riprendere una vita | «Chi finisce la mano con il re di denari riprende una vita, se ne ha perse.» |
| Cucù · `ultimaParita` | avanzata | — | «Se tutti perdono l'ultima vita insieme» | ★Si rigioca la mano · Vincono insieme | «Capita alla fine, quando restano in pochi.» |

Riassunto «classiche»: quando tutte le opzioni sono al predefinito il salotto scrive «Regole della partita:
classiche.» e il foglio delle regole elenca il predefinito in parole (es. Tressette «Fino a 31 · accuse segnate dal
gioco · busso, striscio e volo»).

### 4.5 In arrivo

`categoria: 'presto'`, con il gruppo per lo scaffale: Ramino (carte, famiglia scale: entrerà nei Classici),
Solitario (carte, da soli), Dama italiana, Scacchi, Backgammon, Domino (da tavolo). Frasi brevi già nel catalogo.

## 5. Onboarding e aiuti contestuali

### 5.1 Principi

- **Mai bloccare**: niente finestre obbligatorie; chi arriva con un codice o dal QR deve poter giocare subito.
- **Una volta, poi basta**: ogni aiuto si spegne da solo (dopo averlo chiuso, dopo due volte, o dopo la prima partita).
- **Nel posto giusto**: l'aiuto sta accanto alla cosa che spiega, scritto come una micro-istruzione.
- **Le regole sono sempre raggiungibili** (menu ⋯, scheda, salotto): l'onboarding non le sostituisce.
- Gli aiuti **dentro la partita** (frase sopra la mano, carte giocabili) sono dell'Agente 2; qui solo il meccanismo
  comune e quando compaiono.

### 5.2 Momenti

| # | Dove | Quando compare | Testo | Quando smette | Chiave (`localStorage`) |
|---|---|---|---|---|---|
| O1 | Inizio | primo accesso, in cima, come scheda in linea (non finestra) | «Benvenuto a Tavolata» · «Il telefono è la tua mano: le tue carte le vedi solo tu.» · «La TV è il tavolo: lo trasmetti dal telefono. Niente TV? Ognuno gioca dal suo telefono.» · «Niente account e niente denaro: scegli un gioco e chiama gli altri.» · «Ho capito» · «Come funziona» | «Ho capito», oppure dopo la prima partita | `tavolata.intro` = `'1'` |
| O2 | Nome, arrivo dal QR o dal codice | primo tavolo da ospite | riga in più: «Il tuo telefono sarà la tua mano: le tue carte le vedi solo tu.» | dopo il primo tavolo | `tavolata.intro` |
| O3 | Salotto (tutti) | prima volta con questo gioco | «Come si gioca a {Gioco}» **aperto**; ospite: «Mentre aspetti, ecco come si gioca.» | dopo la prima partita di quel gioco (poi chiuso) | `tavolata.giocato.<id>` = numero di partite |
| O4 | Salotto (capotavola) | sempre | la lista «Prepara il tavolo» è l'aiuto: i passi fatti si spuntano | — | — |
| O5 | Salotto › Dai il via spento | sempre | frase dei giocatori che mancano e che cosa fare (§3.8) | — | — |
| O6 | Salotto › TV | primo tocco su «Trasmetti» senza TV trovata | finestra d'aiuto (già fatta) | — | — |
| O7 | Partita › menu ⋯ | prima partita in assoluto, dopo 5 s | fumetto vicino a ⋯: «Regole, TV e uscita sono qui.» | al tocco o dopo la prima partita | `tavolata.aiuto.menu` = conteggio (max 2) |
| O8 | Partita (Agente 2) | prima volta che compare un tipo di mossa (da `st.legal`, es. `raccogli`, `cala`, `accusa`, `offri`) | frase del gioco, es. «Puoi prendere tutti gli scarti: tocca il monte.» | dopo 2 volte per tipo | `tavolata.aiuto.<id>.<tipo>` |
| O9 | Scheda › Contro il computer | gioco con `tutorial: true`, primo accesso | in cima: «Prima volta? Fai una partita guidata: il computer ti spiega le mosse.» · «Partita guidata» · «No, grazie» | scelta fatta | `tavolata.guida.<id>` |
| O10 | Fine | prima fine come capotavola | sotto «Un'altra partita»: «Stesso gioco, stesse regole. Le persone arrivate tardi si siedono adesso.» | dopo la prima volta | `tavolata.aiuto.fine` |

Gli aiuti O8 si appoggiano solo sulle mosse valide mandate dal tavolo: l'interfaccia non applica regole.

### 5.3 Tutorial brevi: quali giochi

- **Servono** («prima partita guidata» contro il computer, livello facile, con gli aiuti O8 sempre accesi e una frase
  all'inizio di ogni fase): **Burraco** e **Scala 40** (pesca o scarti, calare più carte insieme, attaccare, pozzetto,
  apertura da 40), **Tressette** (forza delle carte diversa, rispondere al seme, accuse e segnali), **Mercante in
  rete** (asta in tempo reale, vendere e comprare; si fa con persone vere: la guida è un foglio a passi con le
  immagini del tavolo, perché il computer non gioca).
- **Non servono** (bastano i 3 passi e la frase sopra la mano): Briscola, Scopa, Scopone, Rubamazzo, Tombola, Cucù,
  Sette e mezzo. Per Scopa e Scopone una sola micro-istruzione quando ci sono più prese possibili (esiste già:
  «Più prese possibili: scegli che cosa prendere»).

### 5.4 Dove si salva e come si azzera

Stessa forma di `net.js` (`store`), in un piccolo modulo comune (es. `apps/hub/src/ricordi.js`):

```js
// Ricordi del dispositivo: solo comodità. Se localStorage non c'è (navigazione privata) tutto funziona lo stesso.
const mem = new Map();
export const ricordo = {
  get(k){ try { return localStorage.getItem(k) ?? mem.get(k) ?? null; } catch { return mem.get(k) ?? null; } },
  set(k, v){ mem.set(k, v); try { localStorage.setItem(k, v); } catch { /* privata o piena */ } },
  conta(k, max = 2){ const n = +(this.get(k) || 0); if (n >= max) return false; this.set(k, String(n + 1)); return true; },
  azzera(prefisso){ try { for (const k of Object.keys(localStorage)) if (k.startsWith(prefisso)) localStorage.removeItem(k); } catch { /* */ } for (const k of [...mem.keys()]) if (k.startsWith(prefisso)) mem.delete(k); },
};
```

Chiavi: `tavolata.intro`, `tavolata.giocato.<id>`, `tavolata.aiuto.*`, `tavolata.guida.<id>`, `tavolata.ultimo`
(ultimo gioco aperto), `tavolata.tavoli` (JSON degli ultimi tavoli `{codice, gioco, quando}`, per «Torna al tavolo»:
si mostrano solo quelli di meno di 6 ore, il tempo di vita del tavolo), `tavolata.computer.<id>` (posti e livello
scelti), `tavolata.modo.<CODICE>` (in `sessionStorage`: il modo scelto, per il salotto dopo un ricaricamento). Da
togliere: `tavolata.mondo`. Esistenti e invariate: `tavolata.chiave`, `tavolata.nome`, `tavolata.seduto.<CODICE>`,
`tavolata.mazzo`, `tavolata.tv.<CODICE>`.
«Rivedi i suggerimenti» (Come funziona) = `azzera('tavolata.aiuto.')`, `azzera('tavolata.intro')`,
`azzera('tavolata.guida.')`. Nessun dato personale oltre al nome, che è già salvato.

## 6. Modifiche

### 6.1 P0 (subito)

| # | Modifica | File | Criterio di accettazione (verificabile) |
|---|---|---|---|
| P0-1 | **Classici prima di Natale**: niente schede-mondo, due scaffali in ordine Classici → Natale; tolti `lastWorld()` e `tavolata.mondo`; `categoria` e `ordine` nel catalogo; «Cambia gioco» del salotto raggruppato Classici poi Natale | `apps/hub/src/main.js` (`WORLDS`, `menuGiochi`, `lobby`), `games/catalog.js` | Prova nel browser con la data fissata al 04/12 (`page.clock.setFixedTime`) e al 15/06: in `#/` e `#/giochi` il primo gioco nel DOM è Briscola e il titolo «Classici» precede «Giochi di Natale»; nel foglio «Cambia gioco» il primo pulsante è Briscola e Tombola viene dopo Rubamazzo |
| P0-2 | **Inizio = catalogo**: identità, «Hai un codice?» in linea, scaffali, tre modi, piede corretto | `main.js` (`menuInizio`, `renderMenu`), `hub.css` | Su Pixel 7: campo del codice e prima fila dei Classici entro 1,5 altezze di schermo; un gioco si apre con **un** tocco da `#/`; il codice scritto in home porta a `#/t/CODICE` |
| P0-3 | **«Contro il computer» parte sempre**: computer aggiunti fino ai posti predefiniti del gioco (§4.2), poi via | `main.js` (`openTable`, `follow`), `games/catalog.js` (`computer.posti`) | Prova nel browser (si può partire da `team/ia/solo.mjs`): per ognuno dei 9 giochi con il computer, dopo il nome compare `.tel-tavolo` entro 5 s e nessun `.avviso-errore` |
| P0-4 | **Lascia il tavolo vero**: la freccia del salotto e «Lascia il tavolo» mandano `{ t: 'esci' }` con conferma, poi `#/` | `main.js` (`lobby`, gestore dei clic) | Prova con due telefoni: Anna (capotavola) lascia; entro 2 s Bruno vede «Bruno (tu)» con «capotavola» e il pulsante «Dai il via» |
| P0-5 | **Menu del tavolo ⋯** in salotto, partita e fine (Regole, TV, Invita, Il tuo mazzo, Lascia il tavolo; Interrompi per il capotavola) e azioni per l'ospite a fine partita | `main.js` (`renderPhone`, `lobby`), `hub.css` | In ogni fase del telefono (nome, salotto, partita, fine, partita in corso) c'è almeno un comando visibile che porta a `#/` o al menu; a fine partita l'ospite ha «Lascia il tavolo» |
| P0-6 | **Chi arriva tardi entra davvero**: il tavolo accetta il saluto anche in fase `fine`; il telefono mostra il nome appena la partita finisce; testo onesto | `services/table/src/table.js` (`ciao`), `test/table/table.test.mjs` (nuovo caso), `main.js` (`renderPhone`) | Prova: Carla arriva durante la partita; a partita finita compare tra i seduti del capotavola; dopo «Un'altra partita» (se i posti vanno bene) Carla vede la sua mano |
| P0-7 | **Scheda del gioco completa**: frase, dati (giocatori, durata, difficoltà, mazzo), modi con i testi nuovi, 3 passi, «Regole complete», riassunto delle regole | `main.js` (`menuGioco`), `games/catalog.js` (campi §4.1-4.3), `hub.css` | Per ognuno degli 11 giochi la scheda ha 3 passi, la fila dei dati e un collegamento a `#/gioco/<id>/regole`; prova di unità: ogni gioco `stato: 'gioca'` ha `tagline`, `passi.length === 3`, `durata`, `difficolta`, `mazzo`, `famiglia`, `categoria` |
| P0-8 | **Regole sempre raggiungibili**: pagina `#/gioco/<id>/regole` e foglio dal salotto e dalla partita (In breve, Come si gioca, Da sapere, Varianti in uso, Fonti) | `main.js`, `games/catalog.js` (`daSapere`), fonti già in testa a `games/<id>/rules.js` | Dal salotto e dalla partita su telefono «Regole» apre il foglio e, chiudendolo, la rotta è ancora `#/t/CODICE` e la mano è la stessa (collegamento non chiuso) |
| P0-9 | **Salotto a passi** («Prepara il tavolo») che segue il modo scelto; invito visibile senza tendina nel modo «Ognuno dal suo telefono»; riassunto delle regole visibile all'ospite; frase del via corretta | `main.js` (`lobby`, `intent`), `hub.css` | In «Ognuno dal suo telefono» il codice e il QR sono visibili senza toccare niente; l'ospite vede «Regole della partita: …»; per Cucù con 2 persone la frase è «A Cucù si gioca da 3 a 20: ora siete 2. Aggiungi il computer o aspetta gli altri.» |
| P0-10 | Testi: «Ognuno dal suo telefono», piede senza «nessun premio», blurb di Tressette e Burraco | `main.js`, `games/catalog.js` | Ricerca nel codice: nessun «Solo telefoni», nessun «nessun premio»; le tre parole vietate dal `CLAUDE.md` non compaiono nei testi dell'hub, nemmeno dentro altre parole («rivincita» → «un'altra partita») |

### 6.2 P1

| # | Modifica | File | Criterio di accettazione |
|---|---|---|---|
| P1-1 | Foglio «Regole della partita» con pulsanti a scelta, frase della conseguenza, base e «Altre regole», `when` | `games/<id>/rules.js` (metadati §4.4), `main.js`, `hub.css` | Prova di unità: ogni opzione di ogni gioco ha `help` e `title`; nel browser con 2 persone a Briscola le opzioni «In tre…» e «In quattro…» non sono tra le base; «Torna alle regole classiche» rimette i predefiniti |
| P1-2 | Preparazione «Contro il computer» (posti, livello facile/normale/bravo) e livello in «Aggiungi il computer» | `main.js`, `games/catalog.js` | Scelto «Bravo», il server riceve `{ t: 'bot', level: 'bravo' }`; la scelta si ritrova alla volta dopo |
| P1-3 | Onboarding O1-O3, O7, O10 e modulo dei ricordi | `apps/hub/src/ricordi.js` (nuovo), `main.js` | Primo accesso: la scheda di benvenuto c'è e non copre il campo del codice; dopo «Ho capito» e ricarica non c'è più; in navigazione privata (accesso a `localStorage` che lancia un errore) la pagina funziona |
| P1-4 | TV in attesa con il gioco e i 3 passi; «Al prossimo giro» | `main.js` (`renderTV`), `hub.css` | A 1920×1080 la fascia del gioco e i 3 passi sono visibili senza scorrere, il codice resta l'elemento più grande |
| P1-5 | «Torna al tavolo {CODICE}» e «Gioca ancora a {Gioco}» nella pagina d'inizio | `main.js`, `ricordi.js` | Dopo il tasto Indietro durante una partita, `#/` mostra «Torna al tavolo» con il codice giusto e riporta al proprio posto |
| P1-6 | Il capotavola non collegato passa il ruolo dopo un'attesa | `services/table/src/table.js`, test del tavolo | Prova di unità: capotavola scollegato da più di 60 s nel salotto → `capoOf` è il primo umano collegato |
| P1-7 | Pagine di categoria con sottogruppi e filtro «Quanti siete?» | `main.js`, `games/catalog.js` | Con «4» scelto, Scopone è acceso e Scala 40 acceso; con «Da solo» Tombola e Mercante spenti con la frase |
| P1-8 | Emblemi e colori di famiglia nelle carte del catalogo (con l'Agente 4) | `games/catalog.js`, `main.js` (`tile`), `hub.css` | Nessuna coppia di giochi con lo stesso emblema; Burraco e Scala 40 mostrano carte francesi |
| P1-9 | Codice: messaggio per O e I, oppure niente Q nei codici | `main.js` (`CODE_RE`, errore), eventualmente `services/table/src/table.js` (`CODE_ALPHABET`) e test | Scrivendo «ABCDO» compare «Nei codici non c'è la lettera O: forse è una Q?» |
| P1-10 | «Interrompi la partita» e «Condividi il link» (`navigator.share`, con copia come ripiego) | `main.js` | Il capotavola interrompe: tutti tornano al salotto; senza `navigator.share` il link si copia e compare «Link copiato» |
| P1-11 | Come funziona riscritta (§3.17) e «Rivedi i suggerimenti» | `main.js` (`menuCome`) | La pagina nomina i tre modi, il capotavola e iPhone; il pulsante azzera le chiavi `tavolata.aiuto.*` |

### 6.3 P2

| # | Modifica | File | Criterio di accettazione |
|---|---|---|---|
| P2-1 | Partita guidata per Burraco, Scala 40, Tressette; guida a passi per Mercante in rete | `games/<id>/ui.js` o un modulo di aiuti per gioco, `main.js` | Con «Partita guidata» ogni tipo di mossa nuova mostra la sua frase finché non è stata fatta due volte |
| P2-2 | Codice e nome nella stessa schermata (`#/entra`) | `main.js` | Da `#/entra` con codice e nome si arriva al salotto con un solo «Siediti» |
| P2-3 | «Guarda il tavolo» per chi arriva a partita iniziata (vista senza carte private) | `main.js` | La vista è quella della TV: nessuna carta in mano di nessuno |
| P2-4 | «Stasera»: vittorie della serata sullo stesso tavolo | `services/table/src/table.js`, `main.js` | Dopo due partite la fine mostra il conto della serata |
| P2-5 | Regole illustrate complete per tutti gli 11 giochi (carte disegnate, glossario) | `games/<id>/regole.js` (nuovi), `main.js` | Ogni pagina delle regole ha le sette sezioni di §3.4 |

### 6.4 Documenti da allineare e decisioni da confermare

- **Da allineare** (li aggiorna l'orchestratore): `03-strategia.md` §4-5 («Giochi delle feste in cima da dicembre»),
  `04-ux-flussi.md` percorsi 0 e 8, `DECISIONI.md` G6 ultima riga («mondi: Giochi di Natale, Classici»): la richiesta
  dell'utente del 04/12 mette i Classici prima di Natale sempre. Proposta di voce nuova: «G7 · 04/12/2026 · Classici
  prima di Natale in ogni punto dell'hub; la stagione cambia solo la decorazione».
- **Da confermare** (supervisore, poi utente):
  1. La pagina d'inizio diventa il catalogo al posto del menu «Inizia a giocare → mondi» deciso in G6. Se l'utente
     vuole tenere la schermata del titolo, la soluzione di ripiego è: «Inizia a giocare» porta a `#/giochi`, che mostra
     gli scaffali Classici → Natale nella stessa pagina (niente schede). P0-1 vale in tutti e due i casi.
  2. Posti predefiniti contro il computer (§4.2), da verificare con chi studia le regole.
  3. Q nei codici del tavolo (P1-9): messaggio o alfabeto senza Q.
  4. Colori di famiglia ed emblemi (Agente 4).

### 6.5 Non verificato

Telefoni veri, **iPhone** (DA VERIFICARE SU IPHONE: duplicazione dello schermo, Safari), Chromecast e Google TV veri,
browser delle TV (Chromium 94-108) per le nuove pagine, lettori di schermo. Le durate sono stime delle ricerche. I
riferimenti esterni sono stati guardati solo nelle pagine pubbliche, senza account.
