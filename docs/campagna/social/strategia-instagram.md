# Strategia Instagram per il lancio di Desco

> **22/12/2026**: il calendario e i pezzi dal 23/12 al 6/1 sono in [`../piano-editoriale-22-12.md`](../piano-editoriale-22-12.md).
> Di questo documento restano validi pubblico, canali, link e regole sulle parole.

Proposta di SOC del 19/12/2026, chiesta da Sergio il 19/12. **Stato: da approvare.** Il calendario e i messaggi
passano da MKT, poi da LEG, poi da Sergio; ogni frase che promette qualcosa passa da LEG e da Sergio; a LEG i testi
definitivi arrivano almeno un giorno prima dell'uscita. Niente di questo documento è stato generato, pubblicato o
speso: le immagini da generare sono descritte, la stima dei crediti la fa VIS e il via lo dà Sergio.

I fatti su che cosa fa Desco vengono tutti da `docs/campagna/social/funzioni-reali.md`: un testo che non trova lì la
sua prova non esce.

Rapporto con i documenti che ci sono già:

- `docs/organizzazione/consegne/social/piano-editoriale.md` oggi è il calendario di riferimento (`conoscenza.md`).
  Questa strategia propone di **aggiornarlo** con il calendario del §12: se Sergio lo approva, il coordinatore
  aggiorna `piano-editoriale.md` e la riga di `conoscenza.md`.
- Resta coerente con `docs/campagna/direzione-creativa.md`, con il linguaggio in movimento approvato
  (`docs/campagna/stato-strategia-video.md` §10-§14), con le idee R1-R19 di `docs/campagna/contenuti.md` (il suo
  calendario è superato) e con `docs/organizzazione/consegne/marketing/posizionamento.md` e `lancio-e-misure.md`.

## 1. In breve

- **Che cosa deve capire chi scorre**: Desco porta nel browser i giochi di carte e da tavolo italiani; la TV è il
  tavolo che vedono tutti, il telefono è la mano che vedi solo tu; si apre il sito e si gioca.
- **Il pezzo principale** è un carosello di 10 cartelli (feed 4:5) con la sua versione in 9 storie (9:16), che
  racconta in ordine: il problema al tavolo, l'idea, la mano privata, come si comincia, i tre modi, i giochi, le regole
  di casa, che cosa cambia, l'invito.
- **Cinque pilastri** (come si gioca, la serata, giochi e regole di casa, lontani allo stesso tavolo, dal tavolo) e
  sei rubriche.
- **Poche uscite fatte bene**: dal 20/12 al 6/1 dieci post e qualche storia; dal 7/1 tre post a settimana.
- **Il vincolo che pesa di più**: oggi, con gli account spenti e il ricevitore Cast non pubblicato, il tavolo si apre
  **dalla TV o dal computer**, non dal telefono. Il cartello «Come si comincia» ha due versioni e Sergio sceglie quale
  rendere vera (domanda 1 del §16).

## 2. Il materiale che c'è

| Materiale | Dove | Stato | Che cosa serve per usarlo |
|---|---|---|---|
| Film 1 «Ne manca una», v8 | fuori dal repository (VIS-8) | Approvato da Sergio il 18/12 | Controllo di LEG (riga sull'AI, D3 se ci sono minori), copertina 3:4, didascalia |
| Film 3 «Il tabellone» (Tombola) | VIS-10 | In lavorazione: voci e TV che racconta | **Non si annuncia e non si mette in calendario finché non è pronto e approvato** |
| Film 2 «Non si guarda» | VIS-10 | Solo proposto | Via di Sergio |
| Video animati «Come si comincia» (18,3 s), «Le tue carte» (16,8 s), «Da lontano» (17,2 s) | `stato-strategia-video.md` §11-§12 | Aspettano il giudizio di Sergio | «Come si comincia» mostra la partenza dal telefono: vale solo dopo la domanda 1. «Da lontano» solo dopo la prova C5 |
| Annunci reel «mazzo» (11,6 s), «natale-tombola» (12,5 s), «lontano» (9,9 s) | §13 | Aspettano Sergio | «lontano» solo dopo C5 |
| Demo del linguaggio nuovo (`demo2.html`, 18,6 s) | §14 | Piace a Sergio | Controllare che nel tunnel dei giochi non passino Sette e mezzo e Mercante in fiera |
| Carosello grafico di 7 cartelli (`tools/campagna/movimento/carosello.html`) | §13 | Da correggere | Copertina da cambiare («Il tuo mazzo di carte», correzione di Sergio), griglia dei giochi senza Sette e mezzo e Mercante, QR e indirizzo su `desco.games`, scheda «Si comincia dal telefono» da rifare (§8, cartello 5) |
| 22 schermate vere | `docs/campagna/pagina/img/` | Del 15/12 | Da rifare su `desco.games` con `tools/campagna/schermate.mjs`; quelle della Home dopo la nuova icona del profilo |
| Partite vere filmate con seme fisso | `tools/campagna/movimento/cattura7.mjs`, `schermate.mjs sincro` | Strumenti pronti | VIS le gira con i nomi e il numero di giocatori della scena |
| Carte napoletane di Desco in PNG | `carte.html`, `carte.mjs` | Pronte | Si montano sopra le foto: il generatore non disegna mai figure di carte |

Le prove di Marketing Studio e i tre montaggi dell'agente di Higgsfield non si pubblicano (bacheca del 18/12, 16:32).

## 3. A chi parliamo

I quattro profili sono quelli di MKT (`posizionamento.md`); qui si aggiunge che cosa deve vedere ognuno su Instagram.
Nessun numero sul pubblico è verificato: le età sono ipotesi da controllare con i pannelli dopo il 28/12.

| Chi | Il momento | Che cosa lo ferma oggi | Che cosa deve vedere | Pezzi |
|---|---|---|---|---|
| **Chi organizza la serata delle feste** (spesso fra i 35 e i 60 anni, tiene il gruppo di famiglia) | La sera della Vigilia, Santo Stefano, Capodanno, l'Epifania | «Ce la fanno anche i nonni?», «Che cosa serve?» | Che si comincia in tre passi, che basta un telefono a testa e una TV con il browser o un computer, che c'è la Tombola | Carosello, film 1, film 3 quando c'è, «Tre giochi per la Vigilia» |
| **Il gruppo di amici** (fra i 20 e i 40 anni, gioca a Briscola, Scopa, Burraco) | Il dopocena del sabato, la serata in casa | «È un'altra app da scaricare», «Le regole non sono le nostre» | Che si apre dal browser, che le varianti di casa si scelgono prima, che si gioca anche in tanti | «Le regole di casa tua», «Un gioco alla volta», «Tocchi la carta» |
| **Chi ha qualcuno lontano** (figli fuori casa, parenti all'estero) | Le feste passate a distanza | «Come facciamo a giocare insieme?» | Che chi è lontano entra con un link e che per parlarsi serve una videochiamata a parte | «Da lontano», solo **dopo la prova C5** |
| **Chi gioca da solo** (la porta d'ingresso) | Chiunque tocchi il link: in quel momento è da solo con il telefono | «Non ho nessuno con cui provarlo adesso» | Che può provare subito contro il computer, a tre livelli, o fare un giro di prova | Ultimo cartello del carosello, «Da solo contro il computer», «Fai un giro di prova» |

La persona da convincere è chi organizza: gli altri li porta lei (MKT, `lancio-e-misure.md`). Chi tocca il link però
è da solo: per questo ogni invito finale ha due azioni, una per adesso (prova un gioco contro il computer) e una per
la sera (aprilo sulla TV con tutti).

## 4. Il problema, l'idea, i messaggi

**Il problema** (si mostra, non si spiega): al tavolo delle feste il mazzo è incompleto, chi è in fondo non vede le
carte in tavola, qualcuno sbircia, il foglietto dei punti non torna, si discute su come si gioca, e chi è lontano
guarda da una videochiamata.

**L'idea**: la TV fa da tavolo per tutti e ognuno tiene le sue carte sul telefono. Il tavolo dà le carte, controlla le
mosse e conta i punti; le persone giocano e si guardano.

**Che cosa si vuole far nascere** (la «visione», detta senza parole grandi): che una sera qualunque qualcuno dica
«facciamo una partita» e in due minuti siano tutti seduti, anche chi non ha un mazzo, anche chi è lontano.

**Messaggi**, in ordine di importanza. Sono quelli di MKT; la prova sta in `funzioni-reali.md`.

| N. | Messaggio | Prova | Condizione |
|---|---|---|---|
| 1 | «La TV è il tavolo. Il telefono è la tua mano.» | §2 e §4 | Nessuna |
| 2 | «Le tue carte le vedi solo tu.» | §10 | LEG controlla la frase |
| 3 | «Apri il sito dal browser: non installi niente.» | §2 | Nessuna |
| 4 | «Le regole vere, con la variante di casa tua da scegliere prima.» | §6 | Nessuna |
| 5 | «Insieme, da lontano o da solo.» | §7 | «Da lontano» solo dopo C5; prima si dice «Insieme o da solo» |
| di appoggio | «Le carte le dà il tavolo e i punti li conta il tavolo.» | §6 | Nessuna |
| di appoggio | «28 giochi della tradizione.» | §6 | Nei post si nominano senza Sette e mezzo e Mercante in fiera |

Non si usano: «Oggi si gioca gratis» (solo con il sì di LEG e di Sergio, e comunque non nel carosello: domanda 5),
«il primo», «l'unico», nomi di concorrenti, e tutto l'elenco «Non si dice» di `funzioni-reali.md` §13.

## 5. Tono di voce

Desco parla come chi apparecchia la tavola e spiega un gioco ai nipoti: frasi intere con gli articoli, il «tu», le
parole che si dicono al tavolo. Vale la skill `scrittura-desco`; per Instagram si aggiunge questo.

- **Un'idea per cartello, una per storia.** Titolo di 3-7 parole, testo di una o due frasi.
- **Titoli in stampatello maiuscolo** su una card scura con il bordo d'oro (indicazione di Sergio del 18/12); la parola
  che conta in oro. Il testo sotto in minuscolo, normale.
- **La prima riga dice che cos'è Desco**, sempre (indicazione del 17/12): nel video o nella prima riga della
  didascalia.
- **Esclamativi solo nelle grida del gioco**: «Via!», «Scopa!», «Tombola!», «Cucù!».
- **Niente emoji decorative**, nemmeno nelle didascalie e nelle risposte.
- **Si dice che cosa si fa**, non che cosa si prova: «Tocchi una carta e la TV la mette in tavola», non «un modo nuovo
  di vivere le carte».
- **Nelle risposte ai commenti** si usano le risposte pronte di `apertura-canali.md`; non si contatta nessuno per primi.

| Sì | No |
|---|---|
| «Apri desco.games dal browser del telefono.» | «Scarica l'app», «Scopri Desco!» |
| «Le carte le dà il tavolo e i punti li conta il tavolo.» | «Un'esperienza di gioco intuitiva e coinvolgente.» |
| «Chi è lontano entra con un link. Per parlarvi tenete aperta una videochiamata.» | «Gioca con chi vuoi, ovunque sia.» |
| «Scegli la variante prima del «Via!».» | «Personalizza il tuo match.» |
| «Si gioca da 1 a 30 persone.» | «Multiplayer fino a 30 giocatori!» |
| «Stasera si gioca.» | «Pronto a sfidare i tuoi amici?» |

## 6. Identità visiva e regole creative

### 6.1 Che cosa si riconosce di Desco

- **Colori** (`apps/hub/src/tokens.css`): verde del panno `#12594A` e i suoi scuri `#0C4136` e `#072B24` per i fondi;
  oro `#F2B33D` per il bordo delle card e la parola che conta; avorio `#FFF8EA` per il testo; rosso del «Via!»
  `#C8362B` solo dove c'è un'azione; il rosso delle feste `#7E211B` solo fino al 6/1.
- **Caratteri**: Parkinsans per titoli e testi; Bricolage Grotesque solo dentro le carte.
- **Logo**: il tavolino corallo che sorride, solo sul primo e sull'ultimo cartello; nei video chiude con l'occhiolino
  (`tools/campagna/movimento/lib.js`).
- **Carte**: solo le napoletane e francesi disegnate da Desco. Nessun mazzo in commercio, nessun marchio.
- **Movimento** (linguaggio approvato il 17/12): una frase alla volta, si parte dal problema al tavolo, TV e telefoni in
  3D semplice con dentro solo schermate vere, la carta che vola dal telefono alla TV, ogni movimento spiega qualcosa.

### 6.2 Le foto con le persone

Il protagonista è il piacere di ritrovarsi a giocare insieme. Le foto mostrano case vere, non set da catalogo.

- **Dove**: soggiorni e cucine italiane normali, di sera, luce calda di lampada; tavolini, divani, sedie spaiate, una
  tovaglia. Niente case di lusso, niente luci al neon.
- **Chi**: adulti credibili di età diverse, vestiti come a casa, che non somigliano a persone reali o famose. Niente
  bambini generati (LEG D3: blocca le inserzioni; per i post decide Sergio, domanda 3). Se LEG e Sergio sono d'accordo,
  le stesse persone del film 1, così il profilo ha facce che si riconoscono.
- **Come si tiene il telefono**: uno a testa, in mano come una mano di carte, con lo schermo verso chi lo tiene. Dopo
  Desco sul tavolo non ci sono carte di carta, gettoni o foglietti (regola V5 del 18/12).
- **Schermi**: TV e telefoni nascono con lo schermo verde e sopra si monta la registrazione vera
  (`tools/campagna/schermo.py`). L'AI non disegna mai l'interfaccia, né un numero, né una carta.
- **Scritte**: mai sopra le persone (correzione di Sergio del 18/12). Il testo sta in una fascia a parte.
- **Etichetta**: ogni post con immagini generate attiva l'etichetta AI della piattaforma e ha in didascalia la riga
  proposta da LEG (C1): «Scene create con l’AI. Le schermate di Desco sono vere.»

### 6.3 Che cosa si evita

Fondi sfumati viola e blu, ologrammi, mani che fluttuano, robot, scintille dappertutto, persone che sorridono in camera
come in una foto d'archivio, interfacce inventate, schermi con testi illeggibili, carte con figure deformate, cartelli
con più di 25 parole, la parola «AI» come argomento.

### 6.4 Formati

| Formato | Misura | Regola |
|---|---|---|
| Carosello nel feed | 1080 × 1350 (4:5), fino a 20 cartelli | Nella griglia del profilo il primo cartello si vede tagliato a 3:4 al centro: titolo e logo stanno ad almeno 70 px dai bordi laterali |
| Storie | 1080 × 1920 (9:16) | Fascia alta di circa 250 px e bassa di circa 340 px libere da testo e adesivi (pratica comune, non regola ufficiale: si controlla nell'anteprima) |
| Reel | 1080 × 1920, copertina 3:4 pensata per la griglia | La copertina è un cartello con il titolo, non un fotogramma a caso |

Fonti nel §17.

## 7. Pilastri e rubriche

### 7.1 Cinque pilastri

| Pilastro | A che cosa serve | Peso nelle prime tre settimane | Pezzi che lo fanno (esistenti o da fare) |
|---|---|---|---|
| **1. Come si gioca su Desco** | Far capire in pochi secondi che cos'è e come si comincia | 40% | Carosello principale, «Le tue carte», «Tocchi la carta» (R19), «Fai un giro di prova» (U5), «Come si comincia» (dopo la domanda 1) |
| **2. La serata** | Far desiderare la serata insieme | 25% | Film 1, film 3 quando è pronto, le foto del carosello |
| **3. Giochi e regole di casa** | Far parlare e salvare: ognuno ha le sue regole | 25% | «Le regole di casa tua» (R11), «Chi tiene il conto?» (R12), «Un gioco alla volta», «Tre giochi per la Vigilia», «La tombola di Capodanno» |
| **4. Lontani allo stesso tavolo** | Chi ha qualcuno lontano | 10%, **solo dopo C5** | «Da lontano», annuncio «lontano» |
| **5. Dal tavolo** | Comunità: domande, risposte, serate degli altri | Dopo il 7/1 | Risposte nelle storie, ripubblicazioni con il permesso scritto (regole di LEG), mai finte testimonianze |

Fino alla prova C5 il 10% del pilastro 4 passa al pilastro 1.

### 7.2 Rubriche

| Rubrica | Pilastro | Formato | Ritmo | Esempio |
|---|---|---|---|---|
| «Si comincia così» | 1 | Reel corto o carosello di 3 | Una volta a settimana | Come si entra con il QR; i nomi pronti; «Il tuo mazzo» |
| «Un gioco alla volta» | 3 | Carosello di 4: che cos'è, in quanti, quanto dura, «Fai un giro di prova» | Una volta a settimana dal 7/1 | Briscola, Scopa, Burraco, Scala 40, Tressette, Dama |
| «Da noi si fa così» | 3 | Storia con il riquadro delle domande, poi carosello con le risposte | Ogni due settimane | «Re bello sì o no?», «A quanti punti si arriva?» |
| «Domande dal tavolo» | 1, 5 | Storie in evidenza | Quando arrivano domande vere | «Serve la TV?», «Si gioca in due?» |
| «La serata» | 2 | Reel dei film | Quando un film è pronto e approvato | Film 1, film 3 |
| «Giochi delle feste» | 3 | Carosello e storie | Solo fino al 6/1 | Tre giochi per la Vigilia, la tombola di Capodanno |

## 8. Il carosello principale (feed)

**Nome di lavoro**: «Stasera il tavolo è la TV». **Dieci cartelli** 1080 × 1350. **Pubblicazione proposta**: martedì
22/12, fissato in alto. **Obiettivo**: chi non conosce Desco capisce che cos'è, come si comincia e che cosa fare
adesso, solo scorrendo.

**Impaginazione comune.** Sopra, l'immagine (foto o scena 3D) nei primi 860-900 px; sotto, una fascia verde scuro
`#072B24` con il bordo d'oro di 4 px in alto. Nella fascia il titolo in maiuscolo (Parkinsans, avorio, la parola che
conta in oro) e una o due frasi sotto. Margini di 80 px. Il logo solo sul primo e sull'ultimo. Nessuna scritta sopra le
persone. Un piccolo segno di continuità a destra (la carta che spunta dal bordo) nei cartelli 1-9.

**Materiale**: «esiste» vuol dire che c'è già e va solo rifatto con `desco.games`; «VIS» vuol dire che dipende da VIS;
«generata» vuol dire che chiede crediti e il via di Sergio.

### Cartello 1 · Copertina

- **Titolo**: STASERA IL TAVOLO È LA **TV**.
- **Testo**: Desco porta nel browser i giochi di carte e da tavolo italiani.
- **Immagine**: soggiorno di sera, luce di lampada. Quattro adulti di età diverse fra divano e sedie attorno a un
  tavolino; la TV al muro è accesa e grande nell'inquadratura; ognuno tiene il telefono come una mano di carte; una
  donna ride guardando la TV, un uomo pensa con il telefono vicino al petto. Inquadratura di tre quarti da dietro il
  divano, così la TV si legge.
- **Schermata vera**: sulla TV la Scopa in quattro (`cattura7.mjs`, seme fisso) con i nomi dei quattro posti scelti
  per la scena. I telefoni sono di taglio: dove uno schermo si vede, ha la mano vera dello stesso istante.
- **Materiale**: foto generata (VIS) più montaggio. Piano B a 0 crediti: la scena 3D di TV e telefoni del linguaggio
  approvato.

### Cartello 2 · Il problema

- **Titolo**: IL MAZZO HA **38** CARTE.
- **Testo**: Due carte sono sparite, qualcuno sbircia e i punti sul foglietto non tornano.
- **Immagine**: natura morta vista dall'alto su un tavolo dopo cena: un mazzo di carte napoletane di Desco con
  l'elastico, un foglietto con i punti cancellati e una matita, due bicchieri, qualche briciola. Nessuna persona,
  nessun telefono. Le facce delle carte sono i PNG di Desco (`carte.mjs`) montati sopra.
- **Materiale**: foto generata (VIS) o, a 0 crediti, una foto vera fatta in casa con le carte di Desco stampate (se
  Sergio vuole farla) o una scena 3D delle carte.

### Cartello 3 · L'idea

- **Titolo**: LA **TV** È IL TAVOLO. IL TELEFONO È LA TUA **MANO**.
- **Testo**: Sulla TV tutti vedono le carte giocate, i punti e a chi tocca. Sul telefono ognuno vede solo le sue carte.
- **Immagine**: scena 3D del linguaggio approvato: la TV al centro, quattro telefoni attorno, vista di tre quarti
  dall'alto, panno verde sotto.
- **Schermata vera**: Briscola in quattro, la TV e le quattro mani nello stesso istante (`schermate.mjs sincro`).
- **Materiale**: esiste (carosello grafico, schede 2 e 3); da unire in un cartello e rifare su `desco.games`. 0 crediti.

### Cartello 4 · La mano privata

- **Titolo**: LE TUE CARTE LE VEDI **SOLO TU**.
- **Testo**: Tocchi una carta sul telefono e la TV la mette in tavola, davanti a tutti.
- **Immagine**: soggettiva sopra la spalla di una donna di circa sessant'anni: il telefono in primo piano, a fuoco,
  tenuto vicino al petto; la TV sfocata in fondo con il tavolo.
- **Schermata vera**: la mano di Scopa sul telefono e, sulla TV, la stessa smazzata con la carta appena giocata.
- **Materiale**: foto generata (VIS) più montaggio. Piano B: un fotogramma del video «Le tue carte» (esiste).

### Cartello 5 · Come si comincia

- **Titolo**: SI COMINCIA IN **TRE PASSI**.
- **Versione A, vera oggi** (account spenti, ricevitore Cast non pubblicato):
  1. Sulla TV o sul computer apri desco.games e tocca «Usa questo schermo come TV».
  2. Ognuno inquadra il QR con il telefono, scrive il nome e si siede.
  3. Chi entra per primo sceglie il gioco e dà il via.
- **Versione B, solo dopo** la pubblicazione del ricevitore Cast (piano di lancio A3), per chi ha Android e un
  Chromecast:
  1. Dal telefono apri desco.games e scegli il gioco.
  2. Tocca «Collega la TV».
  3. Gli altri inquadrano il QR sulla TV e si siedono.
  Se a quel punto gli account sono accesi, si aggiunge una riga: «Chi apre il tavolo entra con il suo account.»
- **Immagine**: tre riquadri in fila con schermate vere: la Home sulla TV con il pulsante evidenziato, la TV d'attesa
  «Siediti al tavolo» con il QR di `desco.games`, il telefono con «Via!». Per la B: la scelta del gioco, il foglio
  «Collega la TV», la TV d'attesa.
- **Materiale**: schermate da rifare (VIS con `schermate.mjs`, 0 crediti). La Home solo dopo la nuova icona del
  profilo. Domanda 1 del §16.

### Cartello 6 · Tre modi

- **Titolo**: INSIEME, DA LONTANO O **DA SOLO**.
- **Testo**: Chi è lontano entra con un link: per parlarvi tenete aperta una videochiamata. Da solo giochi contro il
  computer, a tre livelli.
- **Finché la prova C5 non è fatta**: titolo INSIEME O **DA SOLO**; testo «Nella stessa stanza ognuno usa il suo
  telefono. Da solo giochi contro il computer: Facile, Normale o Bravo.»
- **Immagine**: tre riquadri 3D: il soggiorno con la TV e quattro telefoni; due case lontane con la stessa TV (solo
  dopo C5); un telefono da solo.
- **Schermate vere**: il foglio «Invita» con «Chi è lontano · Manda il link»; il foglio «Contro il computer» con i tre
  livelli.
- **Materiale**: esiste in parte (fotogrammi di «Da lontano»), il resto VIS a 0 crediti.

### Cartello 7 · I giochi

- **Titolo**: **28** GIOCHI DELLA TRADIZIONE.
- **Testo**: Briscola, Scopa, Scopone, Tressette, Burraco, Scala 40, Ramino, Tombola, Cucù, Dama, Scacchi, Domino e
  altri. Si gioca da 1 a 30 persone, dal Solitario alla Tombola.
- **Dopo il 6/1**: si tolgono Tombola e Cucù dal testo; «Si gioca da 1 a 8 persone, dal Solitario al Traversone.»
- **Immagine**: «Scegli il gioco» sul telefono, ritagliato sullo scaffale dei Classici e sulle tessere di Tombola e
  Cucù. Mai le tessere di Sette e mezzo e Mercante in fiera.
- **Materiale**: schermata da rifare (0 crediti).

### Cartello 8 · Le regole di casa

- **Titolo**: LE REGOLE DI **CASA TUA**.
- **Testo**: Prima del «Via!» scegli la variante: il re bello, la napola, a quanti punti si arriva. Le carte le dà il
  tavolo e i punti li conta il tavolo.
- **Riga piccola in fondo**: Se non conosci un gioco, fai un giro di prova.
- **Immagine**: il telefono con il foglio «Regole» della Scopa (righe «Re bello?», «Napola?», «Si gioca fino a» con
  11, 16 o 21 punti); accanto, la TV con il conto di fine smazzata.
- **Materiale**: schermate da fare (0 crediti; `p-regole-scopa` esiste ed è del 15/12).

### Cartello 9 · Che cosa cambia

- **Titolo**: CHE COSA **CAMBIA**.
- **Due colonne**:
  - *Rispetto al mazzo di casa*: le carte ci sono sempre tutte; le dà il tavolo e i punti li conta il tavolo; il tavolo
    lo vede bene anche chi è in fondo.
  - *Rispetto a un'app di carte*: giochi con chi conosci; il tavolo lo vedono tutti sulla TV; apri il sito e non
    installi niente.
- **Immagine**: grafica sul panno verde: a sinistra un riquadro con il mazzo del cartello 2, a destra la scena 3D del
  cartello 3.
- **Materiale**: grafica (0 crediti). Nessun nome di concorrente. LEG controlla il confronto.

### Cartello 10 · L'invito

- **Titolo**: STASERA SI **GIOCA**.
- **Testo**: Apri desco.games dal telefono e prova un gioco contro il computer. Stasera lo apri sulla TV e giocate
  tutti.
- **Riga sotto**: Salva il post e mandalo a chi apparecchia la tavola delle feste. (Dopo il 6/1: «…a chi organizza la
  serata.»)
- **Immagine**: logo, motto «Il tuo tavolo da gioco.», la pillola oro con «desco.games». Niente QR (sul telefono di
  chi scorre non serve).
- **Materiale**: esiste (carosello grafico, scheda 7), da aggiornare.

## 9. Le storie del carosello

Nove storie 1080 × 1920, da 5 a 7 secondi, il giorno del carosello e il giorno dopo. Gli adesivi sono quelli di
Instagram; il testo degli adesivi va scritto nell'app.

| N. | Che cosa si vede | Movimento | Adesivo o interazione | Materiale |
|---|---|---|---|---|
| 1 | La copertina in verticale: il soggiorno, la TV accesa. Titolo «STASERA IL TAVOLO È LA TV.» e la riga «Desco porta nel browser i giochi di carte e da tavolo italiani.» | La TV si accende, poi entra la card del titolo | Nessuno | La foto del cartello 1 in 9:16 (generata o allungata da VIS) |
| 2 | Il mazzo del cartello 2 | Le carte si aprono a ventaglio | **Quiz**: «Quante carte ha il mazzo napoletano?» 40 · 38 · 52 (giusta: 40) | VIS |
| 3 | «LA TV È IL TAVOLO.» | La carta vola dal telefono alla TV (linguaggio approvato) | Nessuno | Spezzone di «Le tue carte» (esiste) |
| 4 | «IL TELEFONO È LA TUA MANO.» | La mano si apre sul telefono; le carte degli altri restano coperte | Nessuno | Spezzone di «Le tue carte» (esiste) |
| 5 | «SI COMINCIA IN TRE PASSI.» con la versione scelta del cartello 5 | I tre passi entrano uno alla volta, due secondi ciascuno | Nessuno | VIS, schermate vere |
| 6 | La scena dei modi | I riquadri entrano in fila | **Sondaggio**: «Stasera con chi giochi?» «In famiglia» · «Con gli amici» | VIS |
| 7 | I nomi dei giochi che passano nella TV (il tunnel di `demo2`) | Tunnel | **Sondaggio**: «Briscola o Scopa?» | Esiste: si controlla che non passino Sette e mezzo e Mercante in fiera |
| 8 | Il foglio «Regole» della Scopa | Le righe si accendono una alla volta | **Domande**: «Da voi come si gioca la Scopa?» | VIS |
| 9 | Logo, motto, «Apri desco.games e prova un gioco contro il computer.» | Occhiolino del logo | **Link**: «Gioca dal browser» verso https://desco.games | Esiste, da aggiornare |

- **Fra il 23 e il 24/12**, solo per le feste: una storia con l'adesivo **Conto alla rovescia** «Tombola della
  Vigilia» (la sera del 24/12; l'ora la propone MKT), sulla TV d'attesa della Tombola.
- Le risposte al riquadro delle domande diventano la rubrica «Da noi si fa così». Le risposte si mostrano senza nome e
  senza foto di chi ha scritto, salvo permesso (LEG).
- Il cursore con l'emoji non si usa (niente emoji decorative).
- **In evidenza** (le storie fisse del profilo): «Si comincia», «Giochi», «Domande», «Feste» (fino al 6/1, poi si
  archivia). Copertine: icone di Desco in oro sul verde, senza emoji.

## 10. Didascalia, testi alternativi, primo commento

### 10.1 Didascalia (versione A del cartello 5)

> Desco porta nel browser i giochi di carte e da tavolo italiani: la TV è il tavolo, il telefono è la tua mano.
>
> Si comincia così:
> 1. Sulla TV o sul computer apri desco.games e tocca «Usa questo schermo come TV».
> 2. Ognuno inquadra il QR con il telefono, scrive il nome e si siede.
> 3. Chi entra per primo sceglie il gioco e dà il via.
>
> Ci sono 28 giochi della tradizione, con le regole di casa tua da scegliere prima del via. Si gioca insieme o da soli
> contro il computer.
>
> Apri desco.games dal browser: non installi niente. Salva il post per stasera e mandalo a chi apparecchia la tavola.
>
> Scene create con l’AI. Le schermate di Desco sono vere.
>
> #giochidicarte #briscola #scopa #tombola #giochidatavolo

- Circa 700 caratteri, sotto il limite di 2.200. Cinque hashtag, il limite di oggi. Dal 7/1 `#burraco` prende il posto
  di `#tombola`.
- La riga sull'AI si toglie se il carosello esce nella versione solo grafica.
- Con la versione B del cartello 5 i tre passi diventano quelli della B.
- Dopo la prova C5 la frase dei modi diventa «Si gioca insieme, da lontano o da soli contro il computer.»

### 10.2 Testi alternativi (uno per cartello)

1. Un soggiorno di sera: quattro adulti giocano a Scopa guardando il tavolo sulla TV, ognuno con il suo telefono in
   mano. Scritta: «Stasera il tavolo è la TV. Desco porta nel browser i giochi di carte e da tavolo italiani.»
2. Un mazzo di carte napoletane con l'elastico, un foglietto di punti e una matita su un tavolo dopo cena. Scritta:
   «Il mazzo ha 38 carte. Due carte sono sparite, qualcuno sbircia e i punti sul foglietto non tornano.»
3. Una TV con la Briscola in quattro e quattro telefoni attorno, ognuno con le sue carte. Scritta: «La TV è il tavolo.
   Il telefono è la tua mano.»
4. Una donna tiene il telefono con le sue carte vicino al petto; in fondo la TV con il tavolo. Scritta: «Le tue carte
   le vedi solo tu.»
5. Tre schermate in fila: la TV con «Usa questo schermo come TV», la TV con il codice QR, il telefono con il pulsante
   «Via!». Scritta: i tre passi per cominciare.
6. Due disegni: una stanza con la TV e quattro telefoni, e un telefono da solo contro il computer. Scritta: «Insieme o
   da solo.» (Dopo la prova C5 si aggiunge il disegno delle due case lontane.)
7. L'elenco dei giochi sul telefono. Scritta: «28 giochi della tradizione», con i nomi.
8. Il foglio delle regole della Scopa sul telefono e il conto dei punti sulla TV. Scritta: «Le regole di casa tua.»
9. Due colonne che confrontano il mazzo di casa e un'app di carte con Desco. Scritta: «Che cosa cambia.»
10. Il logo di Desco e l'indirizzo desco.games. Scritta: «Stasera si gioca. Apri desco.games dal telefono e prova un
    gioco contro il computer.»

### 10.3 Primo commento (di Desco, subito dopo la pubblicazione)

> Tre cose da sapere. Serve una TV con il browser oppure un computer collegato alla TV, e un telefono a testa. Molti
> giochi sono anche per due. Non installi niente: apri desco.games.

Quando nei commenti arrivano domande vere, il primo commento dei post dopo le riprende con le loro parole.

## 11. Reel e post singoli

Raccontano Desco da altri lati. «Esiste» = il materiale c'è; «VIS» = da fare a 0 crediti con le registrazioni vere;
«generata» = crediti e via di Sergio.

| Pezzo | Pilastro | Formato | Che cosa dice | Materiale | Condizione |
|---|---|---|---|---|---|
| Film 1 «Ne manca una» | 2 | Reel | Al tavolo manca qualcosa; con Desco ci si siede tutti | Esiste (v8 approvato) | Controllo di LEG; prima riga della didascalia su che cos'è Desco |
| Film 3 «Il tabellone» | 2, 3 | Reel | La Tombola sulla TV, la cartella sul telefono | In lavorazione | Solo quando è pronto e approvato, solo fino al 6/1 |
| «Le tue carte» | 1 | Reel 17 s | Il segreto sul telefono, la carta sulla TV | Esiste | Giudizio di Sergio |
| «Come si comincia» | 1 | Reel 18 s | I tre passi | Esiste, ma parte dal telefono | Solo dopo la domanda 1; altrimenti VIS rifà la versione che parte dalla TV |
| «Tocchi la carta» (R19) | 1 | Reel 8-15 s | Tocchi la carta, la TV la mette in tavola | VIS (`schermate.mjs sincro`) | Nessuna |
| «Fai un giro di prova» (U5) | 1 | Reel 15 s | Se non conosci un gioco, il giro di prova ti guida nella prima mano | VIS (registrazione del giro della Briscola) | Nessuna |
| «Chi tiene il conto?» (R12) | 3 | Post singolo | I punti li conta il tavolo | VIS (TV a fine smazzata della Scopa) | Nessuna |
| «Le regole di casa tua» (R11) | 3 | Carosello di 4 | Re bello, napola, a quanti punti; «Da voi come si gioca?» | VIS | Nessuna |
| «Tre giochi per la Vigilia» | 3 | Carosello di 5 | Tombola, Cucù, Quiz delle feste | Esiste (schermate da rifare) + VIS per i cartelli | Solo fino al 6/1 |
| «La tombola di Capodanno» | 3 | Carosello di 4 | La TV è il tabellone, il telefono è la cartella | Esiste (schermate da rifare) | Solo fino al 6/1 |
| Annuncio «natale-tombola» | 2 | Reel 12,5 s | «A Natale si gioca a tombola. Quest’anno sulla TV.» | Esiste | Giudizio di Sergio; solo fino al 6/1 |
| Annuncio «mazzo» | 1 | Reel 11,6 s | «Il mazzo è rimasto a casa. Le carte sono già qui.» | Esiste | Giudizio di Sergio |
| «Da solo contro il computer» (R15) | 1 | Reel o carosello di 3 | Tre livelli: Facile, Normale, Bravo | VIS; piano B con `solo-prep` e `solo-briscola` | I nomi dei giocatori del computer si vedono solo come computer, mai come persone |
| «Il tuo mazzo» | 1 | Carosello di 3 | Napoletano, Moderno (si legge anche da lontano), Francese | VIS | Nessuna |
| «Nomi pronti» | 1 | Storia o Reel 8 s | Nonna, Nonno, Mamma, Papà: ti siedi con un tocco | VIS | Nessuna |
| «Da lontano» e annuncio «lontano» | 4 | Reel | Chi è lontano entra con un link; per parlarsi una videochiamata a parte | Esistono | **Solo dopo C5** |
| «Leghe tra amici» | 3, 5 | Carosello di 4 | Una lega con chi giochi sempre: classifica e albo d'oro, senza account | VIS | Da gennaio; mai premi |
| «Un gioco alla volta» | 3 | Carosello di 4 | Un gioco per volta | VIS | Dal 7/1, una volta a settimana |
| Demo del linguaggio nuovo | 1 | Reel 18,6 s | Le carte diventano la TV, il tuffo nei giochi | Esiste | Controllo dei nomi nel tunnel; giudizio di Sergio |

Su TikTok escono gli stessi video; i caroselli come post di foto (formato da verificare nell'app). Facebook e YouTube
solo quando Sergio apre i profili.

## 12. Calendario

Proposta che aggiorna `piano-editoriale.md` §3. Le ore sono un'ipotesi (sera, fra le 18 e le 21) da controllare con i
pannelli alla lettura del 28/12. Ogni uscita dipende dai sì del §15; se un materiale non è pronto, quel giorno non
esce niente.

| Giorno | Instagram (feed) | Storie | TikTok | Materiale |
|---|---|---|---|---|
| dom 20/12 | Reel **film 1**, fissato in alto | Il Reel ricondiviso | Film 1 | Esiste; LEG |
| lun 21/12 | | Quiz del mazzo (storia 2) e sondaggio «Stasera con chi giochi?» | | VIS |
| mar 22/12 | **Carosello principale**, fissato in alto | Le nove storie del §9 | Il carosello come post di foto | VIS: foto o piano B; testi a LEG entro il 21/12 |
| mer 23/12 | Carosello «Tre giochi per la Vigilia» | Conto alla rovescia «Tombola della Vigilia» | Il carosello | Schermate da rifare |
| gio 24/12 | Reel **film 3** se pronto e approvato; altrimenti annuncio «natale-tombola» | Pomeriggio: «Stasera tieni pronta la TV», con il link | Lo stesso Reel | VIS-10 o esiste |
| ven 25/12 | | Una storia di auguri. Nessun post | | VIS-13; se non c'è, niente |
| sab 26/12 | Carosello «Le regole di casa tua» | Riquadro delle domande «Da voi come si gioca la Scopa?» | | VIS |
| lun 28/12 | Reel «Tocchi la carta» | Le risposte alle domande | Reel | VIS. Lettura dei numeri con MKT |
| mer 30/12 | Carosello «La tombola di Capodanno» | Il carosello principale ricondiviso | Il carosello | Schermate da rifare |
| sab 2/1 | Reel o carosello «Da solo contro il computer» | Sondaggio «Facile, Normale o Bravo?» | Reel | VIS |
| lun 4/1 | Carosello «Il tuo mazzo» | | | VIS |
| mar 5/1 | Reel annuncio «natale-tombola» o film 3 accorciato | «Domani l'ultima tombola delle feste» | Reel | Esiste |
| mer 6/1 | | «Stasera l'ultima tombola», con il link. Poi «Feste» si archivia | | Esiste |

**Dal 7 gennaio**: tre post a settimana (lunedì «Un gioco alla volta», mercoledì un Reel del pilastro 1, sabato un
carosello del pilastro 3) e storie quattro o cinque giorni su sette. I giochi delle feste escono dal feed e dalla
copertina del carosello; restano solo nel sito. «Da lontano» entra nella settimana dopo la prova C5. Le «Leghe tra
amici» entrano a metà gennaio.

Nota per MKT: in `lancio-e-misure.md` la seconda settimana cita il Sette e mezzo per l'ultimo dell'anno. Per prudenza
SOC lo tiene fuori dai post (regola di SOC e LEG B2): si propone la Tombola e il Cucù.

## 13. Distribuzione e inviti

- **Profilo**: descrizione di `testi-primi-post.md` («Carte e giochi da tavolo italiani, dal browser. La TV è il
  tavolo, le tue carte stanno sul telefono. Non installi niente.», 121 caratteri) e il link https://desco.games, senza
  pagine di link intermedie e senza parametri di tracciamento.
- **Fissati in alto** (Instagram ne permette tre): carosello principale, film 1 e, quando c'è, il film 3 fino al 6/1.
- **Ogni post** si ricondivide nelle storie il giorno stesso; le storie importanti finiscono in evidenza.
- **Gli inviti all'azione** sono sempre uno di questi, con le stesse parole:
  - «Apri desco.games dal telefono e prova un gioco contro il computer.» (per chi è da solo adesso)
  - «Stasera aprilo sulla TV e giocate tutti.» (per la serata)
  - «Salva il post per stasera.» e «Mandalo a chi apparecchia la tavola.» (per farlo arrivare a chi organizza)
  - «Fai un giro di prova.» (per chi non conosce un gioco)
- **L'indirizzo** si scrive sempre per intero, «desco.games», anche dove c'è il link: chi vede il video fuori dal
  profilo deve poterlo scrivere a mano.
- **Commenti e messaggi**: risposte pronte di `apertura-canali.md`, la sera stessa; le segnalazioni a PRD, i dubbi su
  dati e minori a LEG. Non si scrive per primi a nessuno, non si fanno collaborazioni né si contattano creatori senza il
  sì di Sergio e di LEG.
- **Musica**: solo quella dei nostri video, con la licenza registrata da VIS (VIS-12); niente brani della libreria di
  Instagram finché LEG non ha letto le condizioni per gli account aziendali.
- **Inserzioni**: nessuna. Lo schema resta in `ricerca-e-sito.md` finché Sergio non scrive una cifra e LEG non ha letto
  le regole delle piattaforme; se ne riparla il 28/12 (MKT).

## 14. Obiettivi e misure

Gli obiettivi sono quelli di MKT, settimana per settimana. **Niente obiettivi in cifre nella prima settimana**: si
fissano alla lettura del 28/12, quando ci sono i primi numeri.

| Obiettivo | Numero che lo dice | Dove si legge |
|---|---|---|
| Far capire | Salvataggi e condivisioni del carosello; quanta parte del Reel si guarda | Pannello di Instagram e di TikTok |
| Far arrivare al sito | Tocchi sul link del profilo e sull'adesivo del link; visite al profilo | Pannello di Instagram |
| Far giocare | Richieste al giorno sul sito, confrontate con i giorni delle uscite | Pannello di Cloudflare (richieste, non persone) |
| Far parlare | Commenti, risposte ai sondaggi e al riquadro delle domande | Pannello di Instagram |

Niente pixel, niente parametri nei link, niente statistiche nuove sul sito senza PRD e LEG. SOC legge i pannelli il
lunedì e scrive a MKT che cosa ha funzionato.

## 15. Chi approva e che cosa serve dagli altri

| Chi | Che cosa | Entro |
|---|---|---|
| **MKT** | Messaggi, pilastri e calendario | 20/12 |
| **LEG** | Testi definitivi del carosello, della didascalia e delle storie; il confronto del cartello 9; «Le tue carte le vedi solo tu»; riga e etichetta AI (C1); persone generate (D3); film 1 v8 | 21/12 per il carosello; 19/12 per il film 1 |
| **VIS** | Stima dei crediti per le 3 foto (cartelli 1, 2, 4) e per le versioni verticali; schermate su `desco.games` con `schermate.mjs`; carosello grafico corretto (piano B); le nove storie; copertine 3:4; controllo dei nomi nel tunnel di `demo2` | 21/12 |
| **PRD** | Pubblicazione del ricevitore Cast (A3) o decisione sull'abbinamento con gli account; prova C5 fra reti diverse; nuova icona del profilo in Home; la risposta sull'iPhone nella pagina «Come funziona», che promette AirPlay senza prova | Prima del 22/12 per il cartello 5 |
| **Sergio** | Le domande del §16 e il via ai crediti | 21/12 |

## 16. Domande per Sergio, con la proposta

1. **Da dove si comincia, dalla TV o dal telefono?** Oggi il tavolo si apre dalla TV o dal computer: il telefono
   collega la TV solo con il Chromecast e il ricevitore pubblicato, oppure con gli account accesi. *Proposta*:
   pubblicare il ricevitore Cast (circa 15 minuti, più l'attesa di Google) e intanto far uscire il carosello con la
   versione A, che è vera per tutti.
2. **«Da lontano» nel carosello?** *Proposta*: no finché PRD non ha fatto la prova C5; il cartello 6 esce come «Insieme
   o da solo» e il pilastro 4 parte dopo la prova.
3. **Foto generate o carosello solo grafico?** Le tre foto danno il calore della serata ma chiedono crediti,
   l'etichetta AI e la riga in didascalia. *Proposta*: foto per i cartelli 1 e 4, scena 3D per il cartello 2, solo
   adulti; se le foto non sono pronte il 21/12, esce il piano B grafico e le foto entrano in un secondo carosello.
4. **Gli account nel cartello 5?** *Proposta*: si nominano in una riga solo se sono accesi il giorno dell'uscita.
5. **«Oggi si gioca gratis» nel carosello?** *Proposta*: no. Se LEG e tu lo approvate, va solo nella didascalia, al
   presente, con la frase approvata.
6. **Il carosello grafico di oggi** nomina Sette e mezzo e Mercante in fiera. *Proposta*: toglierli e usare i dodici
   nomi del cartello 7.
7. **Le schermate della Home** cambiano con la nuova icona del profilo. *Proposta*: rifarle dopo quel cambio; fino ad
   allora il cartello 5 usa la TV d'attesa e il telefono, non la Home del telefono.
8. **Questo calendario sostituisce quello di `piano-editoriale.md`?** *Proposta*: sì; il coordinatore aggiorna
   `piano-editoriale.md` e `conoscenza.md` dopo il tuo sì.

## 17. Fonti web (lette il 19/12/2026)

- Carosello fino a 20 immagini: MacRumors, 08/08/2024,
  https://www.macrumors.com/2024/08/08/instagram-20-photos-carousel-posts/
- Limiti di Instagram nel 2026 (20 cartelli, 5 hashtag, didascalia di 2.200 caratteri, descrizione di 150): Metricool,
  pagina del 21/01/2026, https://metricool.com/instagram-limits/ ; il limite di 5 hashtag anche in
  https://routenote.com/blog/instagram-hashtags/ (la data del cambio, dicembre 2025, ha una fonte sola).
- Griglia del profilo a 3:4 con taglio al centro: Kapwing,
  https://www.kapwing.com/resources/instagrams-new-grid-layout-size-and-dimensions-2025/ ; Buffer,
  https://buffer.com/resources/instagram-grid/ . Le fonti non concordano sulla data del cambio e Instagram non ha una
  pagina ufficiale letta: si controlla nell'anteprima prima di pubblicare.
- Non verificato sul web (scritto a memoria, da controllare nell'app prima di pubblicare): le fasce sicure delle
  storie, il testo personalizzabile dell'adesivo del link, i tre post fissati in alto, i post di foto su TikTok, la
  musica della libreria per gli account aziendali.
