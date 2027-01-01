# Decisioni dell'utente · SimulatorHub

Registro delle decisioni di prodotto che vincolano architettura e sviluppo. Si aggiunge in fondo, non si riscrive. Ogni
voce dice data, decisione, motivo e conseguenze pratiche.

## 29/11/2026 · Nascita di SimulatorHub e nuova visione

| # | Decisione | Conseguenze pratiche |
|---|---|---|
| D1 | **Progetto separato.** SimulatorHub (`sporcelli11/simulatorhub`) è il riferimento esclusivo. Il simulatore di tennis della fiera (`sporcelli11/fitp-simulator`) non si tocca e non si unisce | nessun codice importato dal tennis; il tennis resta una **fonte di lezioni** in sola lettura (`docs/riferimenti/audit-simulatore-tennis/`); dati e idee riprese si riscrivono qui con la provenienza |
| D2 | **Piattaforma web online, aperta a tutti, multi-gioco, per uso domestico.** Niente eseguibile, niente installazione locale, niente infrastruttura di fiera | due pagine web: lo **schermo** (browser del computer, anche collegato alla TV) e il **controller** (browser dello smartphone); servizio online di segnalazione per collegarle; giochi caricati su richiesta; scelte orientate a prestazioni, compatibilità tra dispositivi, semplicità d'accesso e affidabilità |
| D3 | **Laccio da polso: obbligatorio come indicazione di sicurezza, mai come blocco tecnico** per il gioco online | avviso chiaro all'inizio della sessione (e prima dei giochi con swing ampi: golf, bowling) con la raccomandazione e il pulsante per continuare; nessuna funzione si disattiva senza laccio; la modalità immersiva del golf resta dietro una **presa d'atto dello spazio libero** (anche questa con «Continua», non un blocco) |
| D4 | **iPhone**: nessun dispositivo disponibile per le prove | si progetta per iOS secondo specifiche e documentazione ufficiale; ogni punto non verificabile è marcato «DA VERIFICARE SU IPHONE (L4)» in `docs/VALIDAZIONE.md`; ordine degli assi e segni del sensore si rilevano dai dati all'avvio, mai per supposizione |
| D5 | **Niente app Android dedicata.** Tutto accessibile dal browser | 60 Hz su tutti i browser (tetto di Chrome, Safari e Firefox): progettazione dei gesti a 60 Hz; un'app nativa si considera **solo** se una misura dimostra un limite reale del web per prestazioni, latenza o affidabilità (porta di decisione qui sotto) |
| D6 | **Test e validazione insieme, progressivi.** Nulla è validato perché funziona in sviluppo | livelli L0–L5 in `docs/VALIDAZIONE.md`; ogni funzione e ogni criterio di accettazione dichiarano il livello raggiunto; problemi trovati e aspetti da validare sempre scritti |
| D7 | **Niente funzioni di fiera o stand** (postazioni fisiche, multi-stand, schermi condivisi, ledwall, gestione visitatori, LAN dedicata) | escluse da architettura, roadmap e backlog; potranno essere valutate in futuro senza condizionare la piattaforma online |
| D8 | Lingua: documenti e interfaccia in italiano | inglese da aggiungere in seguito (traduttore con dizionari per gioco) |
| D9 | **Hosting: opzione A, Cloudflare** (29/11, risposta «Va bene la A») | un solo Worker serve le pagine (static assets) e le stanze dell'abbinamento (Durable Object con storage SQLite, disponibile anche nel piano gratuito); pubblicazione automatica da GitHub con Workers Builds a ogni push; l'account Cloudflare lo crea l'utente e collega il repository; nessuna chiave o credenziale passa dall'agente. Configurazione in `wrangler.jsonc`. TURN ancora da scegliere (serve solo quando il collegamento diretto non riesce) |

Proposte dell'agente in attesa di conferma (29/11/2026): sistema visivo «il pavimento del palazzetto» (`docs/DESIGN.md`,
tavole del concept in un artifact privato dell'utente); scelta del gioco inclinando il telefono e «Gioca» con un colpo.

### Porta di decisione per un'app nativa (D5)

Si apre una valutazione di app nativa solo se, con misure al livello L2 o superiore, vale almeno una di queste condizioni
e nessuna soluzione web la risolve:
1. un gesto chiave di uno sport non raggiunge la precisione minima fissata nella sua baseline a 60 Hz (es. ripetibilità
   dello swing del golf, colpi corti del tennis tavolo);
2. la latenza fine a fine misurata in casa resta oltre il limite dello sport anche sul percorso diretto in rete locale;
3. l'affidabilità della sessione (cadute, sensori fermi) resta sotto la soglia della baseline per cause del browser.
La decisione si documenta qui con i numeri.

## Decisioni ereditate dal lavoro precedente (ancora valide)

| # | Decisione | Origine |
|---|---|---|
| E1 | Confine tra piattaforma e giochi sulle **primitive di movimento**: la piattaforma riconosce picchi, pause, inversioni, pendoli…; ogni gioco li interpreta | progetto del 29/11 |
| E2 | Ogni primitiva che decide un'azione gira **sul telefono**; il flusso dei campioni serve a presentazione, debug, registrazione e replay | lezione del tennis: niente dipendenza dalla perdita di pacchetti |
| E3 | Riferimento del giocatore destra, alto, indietro (avanti = −z); mondi dei giochi destrorsi | revisione indipendente del 29/11 |
| E4 | Parametri a strati `defaults < sport < device < player < player.sports < difficulty < session` | revisione indipendente del 29/11 |
| E5 | Nessuna taratura senza campioni grezzi veri; i dati sintetici da soli non bastano | lezione del tennis (assi sbagliati scoperti dopo un mese) |
| E6 | Il primo gioco da sviluppare si sceglie con i dati delle prove con il telefono dell'utente | richiesta del progetto multisport |
| E7 | **Da confermare con l'utente**: voce del gioco in inglese (testi a schermo in italiano) e niente clip video generate per mostrare i gesti (foto vere e animazione 3D verificata) | preferenze dell'utente nel progetto del tennis, adottate come punto di partenza nei GDD; non ancora decise per SimulatorHub |

## Riposizionamento del 03/12/2026: Gaming Hub

| # | Decisione | Origine |
|---|---|---|
| G1 | Il concept sportivo (telefono come controller di movimento) è **abbandonato**. Il progetto diventa un hub di giochi di carte e da tavolo tradizionali: telefono = area personale, TV = tavolo condiviso; modi Party, Online, Solo | utente, 03/12/2026 |
| G2 | Regole originali, varianti documentate e selezionabili; niente giochi proprietari; architettura modulare; catalogo espandibile; sezione stagionale «Christmas Games» dentro l'hub | utente, 03/12/2026 |
| G3 | Stesso repository; codice sportivo archiviato e non cancellato; stato delle partite sul server; nessun account nella prima fase; nome di lavoro «Desco» | scelte dell'agente, reversibili: da confermare |
| G4 | Le decisioni D3 (laccio, movimento) ed E1-E7 valgono solo per l'archivio sportivo | conseguenza di G1 |

Aperte: `docs/gaming-hub/03-strategia.md` §8.

## G5 · 03/12/2026 · Niente puntate, monete virtuali, nomi nostri (decisione dell'utente)

- Sette e mezzo: «nessun gioco d'azzardo, non bisogna puntare al momento»: posta fissa di 1 moneta virtuale a mano.
- Il gioco del mercante si chiama «Mercante in fiera» (decisione dell'utente del 10/12/2026; prima «Mercante in rete»). Le 40 figure hanno i soggetti del mazzo tradizionale (il Lattante, la Giapponesina, la Gondola…), ma i disegni sono nostri, fatti da zero: non si ricalcano i mazzi in commercio. Gettoni virtuali senza valore. Resta DA VERIFICARE CON UN LEGALE il nome (marchio del 2023 di un programma TV, classi 38 e 41): mai richiami al programma, e il nome non va in pubblicità prima della verifica. L'identificativo interno resta `mercante-in-rete`, per non rompere link e dati.
- Carte: stile napoletano disegnato da noi, più altri mazzi a scelta di chi gioca.
- **Aggiornata il 07/12/2026 (G14)**: le monete del tavolo restano senza valore e senza legame con altro. Si aggiungono i
  Descoin (ricevuti giocando, mai comprati) e, più avanti, la vendita in euro di sole cose da guardare. Vedi G14.

## G6 · 04/12/2026 · Il tavolo si trasmette, non si apre sulla TV (decisione dell'utente)

- «1 e 2 non devono esistere, 3 e 4 invece sì di default»: niente browser della smart TV e niente computer con il
  cavo HDMI come strade proposte. Strade predefinite: **Chromecast / Google TV** (Presentation API da Chrome) e
  **AirPlay / Duplica schermo**.
- Modalità «trasmissione»: lo schermo trasmesso è il tavolo e **non mostra le carte di nessuno**. Con Chromecast il
  telefono di chi trasmette resta la sua mano; con la duplicazione dello schermo il dispositivo che duplica diventa
  il tavolo e si gioca dagli altri telefoni.
- La trasmissione deve essere **sempre possibile** (pulsante nel salotto e durante la partita).
- **In futuro un'app dedicata** da scaricare (ricevitore Google Cast registrato e app per iPhone): solo idea, non ora.
- Menu «da game designer»: «Inizia a giocare» → mondi (Giochi di Natale tutti insieme, Classici) → gioco → modo.

## G7 · 04/12/2026 · Redesign: Classici prima, default delle regole, modo di lavorare (decisioni dell'utente)

Mostrate in forma visiva (pagina privata «Decisioni per Desco», con schermate vere del gioco) e scelte dall'utente:

- **I giochi Classici vengono sempre prima dei giochi di Natale**, in ogni data (dal brief del redesign; *superata da G32: nelle feste il Natale viene prima*); il Natale è
  decorazione, non ordine. Sostituisce il «Natale per primo a dicembre» del menu di G6.
- **Scopone**: di base **10 carte a testa, tavola vuota (scopone scientifico)**, come oggi e come le app; «9 a testa e
  4 in tavola» (la forma dei regolamenti: pagat, Wikipedia, Chitarrella) resta come scelta nel salotto.
- **Briscola**: di base **al meglio di 3 smazzate** (circa 20-30 minuti; pagat, Più, Board Game Arena, Wikipedia);
  «una smazzata sola» (oggi) e «al meglio di 5» come scelte. Da costruire nella Fase 5, dopo l'unione dei pacchetti
  (fase tra le smazzate e tabella di fine); finché non c'è, resta una smazzata.
- **Modo di lavorare del redesign**: tre pacchetti su rami locali separati, nessun push sul ramo che pubblica fino
  all'unione provata; ogni pacchetto tiene il suo diario e `AGENT_HANDOFF.md` si aggiorna all'unione. Deroga
  temporanea, solo per il redesign, alla regola «push e diario a ogni passo».
- **D'ora in poi le decisioni si mostrano sempre in forma visiva** (regola in `CLAUDE.md`).


## G8 · 04/12/2026 · Il modo si sceglie prima del gioco; in partita niente pulsante TV (decisione dell'utente)

«Secondo me il "come giocate" deve essere scelto prima e non dopo. Quindi una volta che scelgo il come, una volta
iniziato il match, non ha senso vedere il tasto TV. […] Evitiamo ridondanze, miglioriamo le animazioni e gli effetti
visivi, sempre minimal.»

- L'Inizio chiede **«Come giocate?»** (Con la TV · Ognuno dal suo telefono · Da solo contro il computer) **prima** del
  gioco; chi ha un codice entra direttamente.
- **Il tavolo è la serata**: modo, TV e persone restano; tra un gioco e l'altro si cambia solo il gioco.
- **In partita nessun pulsante TV.** Sostituisce la riga di G6 «pulsante nel salotto e durante la partita» e 00 §5.4:
  la TV si collega una volta, nel tavolo; se si scollega, una striscia «Ricollega» solo per il capotavola.
- Storie utente, mappa delle storie, percorsi, ridondanze e movimento: `docs/gaming-hub/redesign/08-storie-e-percorso.md`
  (vale sopra 00 §5 e 04 dove dicono altro). Mostrato all'utente in forma visiva nella pagina privata «Percorso nuovo».


## G9 · 04/12/2026 · La pelle «Sul tavolo»: più gioco, meno da leggere (decisione dell'utente)

«Il design ancora non mi piace. Troppi testi e poche icone, non sembra un gioco ed è tutto molto da leggere […]
Sistema anche gli spazi considerando che è tutto molto attaccato.»

Mostrate due direzioni su quattro schermi del telefono con le carte vere (pagina privata «Stile di gioco»: A «Sul
tavolo», B «Sala giochi»); scelta **A «Sul tavolo»**:

- tutte le pagine sul **panno verde**; il crema resta per le facce delle carte;
- il modo si sceglie da **una mano di tre carte**, i giochi sono **mazzi con le loro figure**, le persone sono
  **pedine** intorno a un tavolo ovale, i pulsanti hanno **spessore come gettoni**;
- titoli e pulsanti in **Lilita One**, testi in Atkinson Hyperlegible Next;
- **icona + una o due parole** per ogni azione, niente paragrafi sugli schermi, tetto di parole per schermo;
- **spazi doppi**: scala 8 · 16 · 24 · 32 · 48, pulsanti alti 62 px.

Specifica, token, componenti, icone e divisione del lavoro: `docs/gaming-hub/redesign/09-pelle-sul-tavolo.md` (vale
sopra 05 e 00 §4 dove dicono altro).


## G10 · 04/12/2026 · Piattaforma online: PostgreSQL, accessi, nome prima del dominio, account dai 14 anni (decisione dell'utente)

Richiesta: fondamenta solide, sicure e scalabili per portare Desco online (database, backend, account e
autenticazione, sicurezza, ambienti), in parallelo ai giochi e senza rallentarli. Analisi e benchmark con le fonti in
`docs/piattaforma/` (ramo `infra/fondamenta`, ricerca del 04/12/2026). Mostrate in forma visiva (pagina privata
«Account e database», con disegni delle schermate nella nuova pelle e le pagine di accesso di sei piattaforme) e
scelte dall'utente, tutte come proposte:

- **Database: PostgreSQL su Neon (Francoforte)**, raggiunto dal Worker con Cloudflare Hyperdrive (senza cache per
  sessioni, account e statistiche); PlanetScale Postgres quando il traffico è costante. Lo stato delle partite resta
  nei Durable Object. D1 scartato per un solo filo di scrittura, 10 GB per database e nessun permesso separato.
- **Accessi: Google, email (codice di 6 cifre o password con nome utente) e Apple** al lancio; Facebook dopo le
  prove con persone vere; passkey in seguito. Più modi, un solo account: collegamento automatico solo con email
  verificata da provider fidati, altrimenti dal profilo (sempre per l'email nascosta di Apple). Autenticazione con
  la libreria Better Auth nel Worker: dati nel nostro database in UE, nessun costo per utente.
- **Prima il nome definitivo, poi il dominio**: «Desco» resta nome di lavoro; intanto si sviluppa in locale e
  sullo staging. Il dominio si compra (in Cloudflare) quando il nome è deciso e controllato.
- **Account dai 14 anni** (consenso digitale, art. 2-quinquies del Codice privacy), casella salvata con data e
  versione; da ospite si gioca a qualunque età. Da far verificare a un legale prima del lancio.
- Conseguenze accettate: piano Workers Paid (5 $ al mese) quando si accendono gli account, Apple Developer Program
  (99 $ l'anno). Gli account restano spenti nel sito pubblicato finché database e chiavi non ci sono.
- Regola di prodotto aggiornata in `CLAUDE.md`: l'account è facoltativo, l'ospite resta senza dati personali.
- **Ordine di lavoro** (richiesta dell'utente dello stesso giorno: «prima di integrare tutto su piattaforma online,
  fammi provare prima un MVP appena finisce ciò a cui stai lavorando»): quando la nuova pelle è finita (P2 e P3),
  PL-A e PL-B si uniscono, si verificano e si pubblicano sul sito come **MVP da provare**; il ramo
  `infra/fondamenta` continua a parte e **si unisce solo dopo la prova dell'utente e il suo via**.


## G11 · 04/12/2026 · Sulle carte si trascina o si tocca, niente pulsanti (richiesta dell'utente)

Richiesta: «Trattandosi di carte, secondo me devi prevedere che molte delle azioni sulle carte siano di trascinamento
oppure di touch. Non affidarti a pulsanti che indichino i tocchi che magari possono essere abbastanza scomodi o meno
usuali.»

- Ogni mossa che riguarda una carta si fa sulla carta: la si trascina dove deve andare (tavolo, carta da prendere,
  combinazione, pozzo, posto del vicino) oppure la si tocca e si tocca il punto d'arrivo acceso. Spariscono i
  pulsanti «Gioca», «Prendi», «Cala», «Attacca», «Scarta», «Pesca», «Scambio».
- Il tocco resta sempre e fa la stessa cosa del trascinamento (telecomando, tastiera, accessibilità); un tocco gioca
  quando la carta ha una sola mossa valida, come oggi.
- Restano pulsanti, con icona, solo le scelte che non muovono una carta (ordina, dai le carte, puntate e asta in
  gettoni, «Sto», accuse).
- Sostituisce 00 §9 e §11 e 03 §3 e §6 dove escludevano il trascinamento. Specifica, contratto con i giochi e ordine di
  lavoro (G1 livello dei gesti, G2 giochi a prese, G3 giochi con combinazioni): `docs/gaming-hub/redesign/10-gesti-sulle-carte.md`.


## G12 · 04/12/2026 · Tavolo e carte leggibili a colpo d'occhio, sul modello dei concorrenti (richiesta dell'utente)

Richiesta: «In parallelo devi migliorare la visione degli elementi di gioco come carte e tavolo che attualmente mi
sembrano molto casuali e in ordine sparso e poco comprensibili a primo impatto. Studia e implementa le best practices
dei competitors.»

- In parallelo ai gesti (G11), senza fermarli: prima uno studio delle app di carte italiane e internazionali e dei
  giochi da TV con il telefono (posti, tavolo, mazzo, scarti, prese, turno, punteggi), con le prove raccolte; poi un
  **sistema del tavolo** uguale in tutti i giochi (zone fisse, un solo disegno del posto di gioco, centro a caselle,
  un posto fisso per mazzo e scarti, misure minime), con disegni per famiglia di giochi e un prototipo con le carte
  vere; infine l'applicazione gioco per gioco, con prove di geometria.
- Le zone del tavolo coincidono con i punti d'arrivo dei gesti (doc 10).
- Le immagini dei concorrenti restano fuori dal repository (è pubblico); niente disegni copiati.
- Specifica: `docs/gaming-hub/redesign/11-tavolo-leggibile.md` (studio e specifica finiti il 04/12; disegno statico in
  `docs/gaming-hub/redesign/11-tavolo/prototipo.html`). **Non ancora mostrata all'utente**: prima di toccare il codice
  si pubblica il disegno in una pagina privata accanto alle schermate di oggi e si aspetta il suo parere (in
  particolare i posti laterali spostati negli angoli in alto sul telefono e il mio posto in basso a destra: scelta
  nostra, non presa da un concorrente). Poi T0-T9 di §9.

## G13 · 06/12/2026 · Scelte sulle pagine private e richieste del 06/12 (decisioni dell'utente)

Risposte alle pagine private del 05-06/12 (parole dell'utente tra virgolette).

- **Mazzo sigillato** (https://claude.ai/artifact/MXGsoAsYNXRUzsRE11YeuH): «proposta A». Prova completa con il mazzo
  mescolato insieme: impronta al «Via!», numero aggiunto da ogni telefono, a partita finita seme, regole e mosse; il
  telefono rifà la partita e mostra le carte date. Cambia la regola di `CLAUDE.md`: le informazioni private non
  lasciano il tavolo **durante la partita**.
- **Regole: due scelte** (https://claude.ai/artifact/AMrVtysVRqpfZFATH3FjT7, Briscola in 3 con i primi pari e varianti
  del Rubamazzo): «lascerei decidere questa regola all'utente in fase di creazione della partita, di default metterei
  quella con le fonti più certe». Diventano opzioni del gioco; predefinita la regola con le fonti più sicure.
- **Varianti regionali**: «Dai la possibilità di alcune personalizzazioni delle regole, magari non tutte, quelle che si
  interpretano in modo diverso nelle regioni». Prima la ricerca con le fonti, poi un gruppo scelto (al più 2 per gioco).
- **Cucù**: «giro della carta in cucù da impostare dall'admin/utente come automatico o non automatico». Letto come le
  carte che si girano a fine mano: «Si girano da sole» oppure «Ognuno gira la sua», scelto da chi prepara il tavolo.
- **Computer al posto di chi manca**: «sì, se è scollegato da più di 60 secondi. Lasciala come opzione per chi deve
  creare la stanza.» Opzione del tavolo, spenta se non la si accende; il posto torna a chi rientra.
- **Leghe** (https://claude.ai/artifact/Mr58dggNWmtgrv2R4JLkqo):
  - Account: **senza account**. «Ad oggi non serve l'account per creare la lega ma in futuro sì.»
  - Lega Desco: **via alla piattaforma**. «Unisci la piattaforma, prima in prova.»
  - Divisioni: **metalli**. «I nomi vanno bene, Diamante, come in molte app.»
  - Formati: **aggiungi formati**.
  - Durata: «fai impostare direttamente una durata con data e ora tipo un calendario, non a parole "una serata". Usa
    orario di inizio e orario di fine con rispettivi giorni selezionabili.»
- **Tavolo leggibile** (https://claude.ai/artifact/7YjAPpsEucxyEuVYMtxvrv): Tavolo: **un solo tavolo comune** · Posti
  degli altri: **in fila in alto** · I miei conti: **sul mio posto**. Sblocca `apps/hub/src/tavolo.js` e i passi T0-T9
  di `docs/gaming-hub/redesign/11-tavolo-leggibile.md` §9, con queste tre scelte al posto di quelle del documento dove
  differiscono.
- **Rete**: verificare in Super Shot (che contiene la storia del simulatore NATPF) come il telefono resta collegato e
  si ricollega da solo, e portare in Desco ciò che manca (con codice nostro: da `sporcelli11/fitp-simulator` non si
  importa niente).
- **Concorrenti**: «Nessun controllo settimanale». Nessuna attività programmata sulle recensioni.
- **Varianti: quattro scelte** (https://claude.ai/artifact/JFm9H2cG7xwM19MWbvtk5a, 06/12 pomeriggio): «ok» alle
  proposte. Tressette «Ci si può chiamare fuori?» presente con «No» di base; Scala 40 «Chiusura in mano anche sotto i
  40?» con «No» di base (come la FISCA); Rubamazzo «Si prende per somma?» con «No, solo carte uguali» di base (le
  fonti più sicure, non le più numerose); Briscola «Quante smazzate?» con «Al meglio di 3» di base. Le altre dieci
  opzioni di `docs/gaming-hub/ricerca/varianti-regionali.md` §4 con la regola di base proposta lì.
- **Nome del prodotto** (06/12 sera): «Ho deciso: usiamo Desco», al posto di Tavolata. Marchio e dominio non ancora
  verificati: il codice e i testi restano «Desco» finché non lo sono.
- **Schermate nuove** (06/12): l'utente le fa disegnare con pen.dev; fino ad allora niente rifacimenti grafici (il
  tavolo leggibile T0-T9 resta fermo per la parte grafica).
- **Annulla la carta** (07/12 mattina): «Togli il tasto annulla per le mosse fatte, non mi piace». Tolti il pulsante
  «Annulla» dopo ogni carta, il secondo di attesa prima che la carta parta e la voce «Annulla la carta» nel menu «⋯».
  Sostituisce la scelta D13 della revisione UX del 06/12. La carta parte al tavolo nello stesso tocco.
- **Leghe: dove si trovano** (https://claude.ai/artifact/MN2Z5DdTybL1k45MqJX81U, 07/12): «Per le leghe preferisco B,
  trofeo in alto». Il tondo del trofeo «Leghe tra amici» torna accanto a «?» nell'intestazione della Home, al posto
  della D14. La Home nel suo insieme è da ripensare (l'utente: prima si capisce che cosa si può fare, poi per ogni
  gioco si sceglie come giocarlo): studio a parte.
- **Home: prima il gioco** (https://claude.ai/artifact/CPibpUhvEpPb1Riroe4WKe, 07/12): versione finale A. La Home è un
  benvenuto (disegno della serata, una frase, le quattro situazioni in icone, «Gioca», «Hai un codice?»); «Gioca» porta a
  «Che gioco?» con tutti i giochi; il tocco su un gioco apre «Come giocate a …?» con quattro situazioni: Sulla TV, Solo
  telefoni, A distanza (tavolo con i telefoni e l'invito già aperto), Contro il computer (spento con il motivo nei giochi
  senza computer). Si ricorda il modo dell'ultima volta per ogni gioco. Sostituisce il primo punto di G8 («il modo prima
  del gioco»). Frase: «Carte di casa, insieme: sulla TV o sul telefono.» (senza «Le», per stare nelle 15 parole).
- **Nome «Desco»** (07/12): «Cambia poi tutto e allinealo al nome Desco». Testi, titoli, manifest del sito installabile,
  pagine, email e «Lega Desco». Restano come prima i nomi interni (chiavi `tavolata.*`, cartelle, repository, skill) e
  il dominio. Marchio e dominio ancora da verificare.
- **Logo di Desco** (pagina «Desco più videogioco», https://claude.ai/artifact/S15SQ5x9Xdf4NeoeuXHVXh, 07/12): scelta B,
  il tavolino corallo con gli occhi che tiene tre carte. Va nell'intestazione, sulla TV, nella favicon e nelle icone
  dell'app (anche «maskable»). Bozza fino alle schermate di pen.dev; marchio non verificato. Tolta la stellina delle feste.
- **Dove e contro chi** (https://claude.ai/artifact/XNE1xM21pdGio9LDMLszMq, 07/12 pomeriggio): «Sì, tutto», proposta 1.
  Sostituisce le quattro situazioni di «Home: prima il gioco» e quindi, ancora, il primo punto di G8. Dopo il gioco una
  sola domanda: **«Con gli amici»** o **«Contro il computer»** (si ricorda per ogni gioco). Il **tavolo** è l'unico posto
  dove si prepara la partita: ogni posto vuoto ha «Invita» e «Computer»; il computer seduto mostra il livello
  (Facile, Normale, Bravo) e toccandolo si cambia o si toglie; **«Dove si vede il tavolo»** (Questo telefono · TV) sta
  nel tavolo, e la TV si collega da lì; «A distanza» non è più un modo: è il link nel foglio «Invita» («Chi è qui»: QR e
  codice; «Chi è lontano»: «Manda il link»). Sparisce la pagina a parte del computer. Frase della Home: «Briscola, scopa,
  tombola e altri giochi italiani.» (la seconda metà dello studio, «Con gli amici o contro il computer», non sta nelle 15
  parole). Testi riscritti senza le formule generiche (inventario dello studio). Riepilogo della Scopa **R1** («chi ha preso i
  punti»: numero grande e pillole, pari in grigio, «Partita a 11» come barra, numeri in «Dettagli»); presa **P1**
  («Prendi 3 + 4», «Nonna Ada prende 3 + 4 con il 7», la riga resta fino alla giocata successiva, carte prese con il
  colore di chi prende) e **P2** (il computer aspetta la fine della tua presa più mezzo secondo; con «Calmo» aspetta
  il tocco su «Continua»).
- **Tombola contro il computer** (07/12, stessa pagina): «Contro il computer» non è più spento nella Tombola. Il banco è
  la persona; i computer (fino a 5) segnano le cartelle da soli; di base 4 posti.

## G14 · 07/12/2026 · Desco più videogioco: giocatore, Descoin, ospiti in classifica (decisioni dell'utente)

Pagina privata «Desco più videogioco» (https://claude.ai/artifact/S15SQ5x9Xdf4NeoeuXHVXh), scelte fatte il 07/12.

- **Ordine**: prima il lavoro «Ora», senza account: nome e animale del giocatore, reazioni rapide, fine partita che
  festeggia, «Il cammino su questo telefono», mazzo sigillato in vista, logo B. Poi, con l'account: livelli, traguardi,
  sfida del giorno, classifiche, missioni.
- **Avatar**: 24 animali disegnati da noi più un colore, ricordati sul telefono; al tavolo sostituiscono l'iniziale.
  Nome fino a 16 lettere con un filtro delle parole offensive; il capotavola può cambiare un nome o togliere un posto.
- **Reazioni**: sei reazioni e sei frasi pronte dal telefono, sulla TV vicino al posto per circa 2 secondi. Niente chat
  libera. Il capotavola le può spegnere.
- **Il cammino su questo telefono**: livello e traguardi dell'ospite vivono solo sul suo telefono e non entrano mai nelle
  classifiche.
- **Logo**: B, il Desco con gli occhi (tavolino corallo che sorride).
- **Ospiti in classifica** (con l'account acceso, «Poi»): il telefono dell'ospite riceve un codice anonimo; il server
  tiene solo quel codice, il nome scelto e i risultati, niente email. Dopo 12 mesi senza giocare si cancella tutto. Con
  l'account il codice si unisce al profilo. Sostituisce la regola «l'ospite non crea righe nel database». **Superato da G28 (19/12/2026): l'ospite non si traccia.**
- **Descoin** («Poi», con l'account): 500 all'inizio, si ricevono giocando (10-25 a partita, il doppio a chi vince),
  tetto di 1.500 a settimana (500 contro il computer, tetto a parte). Non servono per entrare nelle partite, non si
  regalano, non si cambiano in premi veri. Solo con l'account: l'ospite vede l'invito a crearlo.
- **Guadagnare** e **Fisse**: *superate da G19 (10/12/2026)*. Il testo di allora era: acquisti diretti in euro e
  abbonamento «Desco Più» solo per cose da guardare, niente seconda moneta, Descoin mai in vendita; mai premi a sorte,
  mai vantaggi in partita, niente conti alla rovescia, niente premio per chi torna ogni giorno, acquisti spenti di base
  fra i 14 e i 17 anni. Di queste resta ferma solo «mai una posta in denaro sulle partite» (legge). Le altre non sono
  più divieti: sono scelte aperte che spettano all'utente.

### G14 · «Poi» pronto ma spento (09/12/2026, scelta dell'utente: «'Poi' pronto ma spento», poi «Procedi»)

Costruito e provato in locale; si accende con gli account (oggi spenti). Scelte di dettaglio fatte dall'agente, da
confermare guardando le schermate quando gli account si accendono:
- **Durata** di un gioco dalla stima del catalogo (media di `durata`): fino a 12 minuti «corta» (10 Descoin), fino a 25
  «media» (15), oltre «lunga» (25). Chi vince ne riceve altrettanti; contro il computer la vittoria vale ×1 (facile),
  ×1,5 (normale), ×2 (bravo). Tetti della settimana da lunedì, ora italiana; oltre il tetto 2 Descoin a partita.
- **Stesso gruppo**: dalla 7ª partita in 24 ore con le stesse persone (utenti e ospiti con il codice) la vittoria vale
  metà. **Chi lascia il posto al computer** (scollegato) non riceve punti né Descoin; la partita conta nelle statistiche.
- **Traguardi** con Descoin (50-200, `TRAGUARDI` in `packages/giocatore/src/progressi.js`), presi una volta.
- **Classifiche**: per gioco, settimana e mese, solo partite fra persone, almeno 10 partite; ordine per vittorie.
  **Amici** (passo 45): niente richieste d'amicizia; sono le persone sedute al tuo tavolo negli ultimi 90 giorni, con
  una partita basta.
- **Unione ospite-account** (passo 45): dopo la prima entrata il telefono manda la sua chiave; il server sposta
  sull'account partite e statistiche di quel codice e lo cancella. Niente Descoin né punti per le partite da ospite.
- **Ospite**: codice = impronta della chiave del telefono con un prefisso suo (`hashOspite` in `table.js`), diversa da
  quella del tavolo e delle leghe. Una partita di soli ospiti si scrive solo fra persone e con almeno due ospiti.
- **Telefono**: Descoin e livello dell'account in cima a «Il tuo cammino», «Hai ricevuto N Descoin» a fine partita,
  #/classifiche, «Bottega: in arrivo». Senza account acceso non si vede niente di nuovo. Nei testi «ricevi», mai
  «vinci» o «guadagni».
- **Sfida del giorno** (passo 45): ogni giorno (ora italiana) un gioco a turno fra Briscola, Scopa, Tressette e
  Rubamazzo, da soli contro il computer «normale», regole classiche, stesso mazzo per tutti (numero di partenza dal
  segreto `SFIDA_SEGRETO`, uguale impronta al via, prova del mazzo a fine partita). Conta la prima del giorno di ogni
  account; classifica del giorno per vittoria, poi punti, poi chi ha finito prima. Limite noto: chi ha due account
  può vedere le carte con il primo.
- **Entrare dal telefono** (passo 45, #/account): codice all'email (la prima volta crea l'account) o password; i tre
  consensi alla prima entrata; Turnstile solo dove il server lo chiede. Nome e animale del telefono passano al profilo.
- **Tavolo della sfida** (passo 47): il telefono del capotavola mostra «Sfida del giorno» al posto delle scelte; fino
  alla fine della partita il tavolo rifiuta cambio di gioco, regole, computer in più e altre persone, con un avviso
  («Nella sfida del giorno gioco, regole e computer sono quelli di tutti. Per un’altra partita torna indietro.»). A fine partita il link «Classifica della sfida».
- **Informativa e termini** (passo 47): #/testi/privacy e #/testi/termini, collegati dai consensi di #/account. Sono
  una **bozza** (lo dicono in cima) da rivedere con un legale prima di accendere gli account; versione dei consensi
  ancora «2026-12-bozza».

## G15 · 08/12/2026 · Ridondanze che cambiano il percorso (decisioni dell'utente)

Pagina privata «Ridondanze: da decidere» (https://claude.ai/artifact/5FxYncwXQyzfoM6SpoGL47), risposte nei commenti
dell'08/12.

- **Cataloghi: restano come sono** (opzione B). «Tutti i giochi» e le pagine di categoria («Classici») tengono il loro
  ingresso. Cambia solo il titolo del catalogo dopo «Gioca»: da «Che gioco?» a **«Scegli il gioco»**.
- **Telefono essenziale con la TV** (opzione A). Con la TV collegata, nei giochi con le prese (Briscola, Tressette,
  Scopa, Scopone, Rubamazzo) il telefono tiene le carte in tavola, il momento («Tocca a te») e la mano; posti, conti
  degli altri, i tuoi conti nella barra e il mazzo contato stanno solo sulla TV. Il Rubamazzo tiene i mazzetti degli
  altri (sono bersagli della mossa) con pedina e nome. Senza TV non cambia niente. Cucù, Sette e mezzo, Burraco,
  Scala 40 e Mercante restano come sono: lì i posti sono il gioco. La fine partita resta quella di S28.
- **Il tavolo va riordinato** («lo vedo ancora molto confusionario»): ogni ritocco del tavolo passa dalla guida di
  frontend-design (un elemento forte, il resto quieto).

## G16 · 08/12/2026 · Trasmettere da Android: ricevitore Google Cast registrato (decisione dell'utente)

Segnalazione dell'utente: Chrome su Android, stessa rete Wi-Fi, «Non trovo TV o Chromecast». Causa: Chrome su Android
non manda al Chromecast una pagina qualsiasi con la Presentation API, solo un'app registrata da Google (ricevitore Cast
con il suo ID). Chrome sul computer invece trasmette anche una scheda qualsiasi.

- L'utente apre l'account sviluppatore Google Cast (5 dollari una volta) e registra il ricevitore «Desco» con indirizzo
  `https://simulatorhub.s-porcelli.workers.dev/?ricevitore=cast` (Custom Receiver), più la sua TV per le prove.
- Il codice: `CAST_APP_ID` in `apps/hub/src/cast.js`. Senza ID, su Android il foglio della TV dà l'indirizzo
  `…/#/tv/CODICE` da aprire sul computer (⋮ › Trasmetti) e la duplicazione dello schermo; niente più «Non trovo TV».
  Con l'ID, su Android il telefono usa il Cast SDK (`cast_sender.js`) e manda il codice sul canale
  `urn:x-cast:it.desco.tavolo`; la TV apre `/?ricevitore=cast` (CAF, `disableIdleTimeout`) e passa a `#/tv/CODICE`.
- CSP: `script-src` ammette anche `https://www.gstatic.com` (solo gli script di Google Cast).
- 08/12 sera: ID dell'app `6FCB88E9`, in `CAST_APP_ID`. L'utente non registra una TV sola («la TV cambia»): l'app
  si pubblica nel Cast Console e vale su tutti i dispositivi Cast. Su Android senza Cast (Samsung Internet, Firefox)
  si torna al foglio con l'indirizzo per il computer. DA VERIFICARE con un Chromecast vero.

## G17 · 09/12/2026 · App Desco per Android e per TV Samsung (decisioni dell'utente)

Requisito fisso dell'utente: «Collega la TV» mostra la lista degli schermi di casa come YouTube; scelto lo schermo, quello
diventa il tavolo e le carte restano sul telefono. Niente duplicazione manuale, niente cavi.

- **App Android** (`apps/android`, workflow «Desco app Android»): il sito dentro l'app (WebView) e il ponte `DescoApp`.
  Lista: Chromecast e Google TV (ricevitore Cast «Desco»), TV Samsung trovate con SSDP. Samsung dal 2016: il browser
  della TV si apre su `#/tv/CODICE` (canale del telecomando, «Consenti» la prima volta). Samsung 2015 (serie J, come la
  UE32J6300 dell'utente): vedi sotto. Sky Q: piattaforma chiusa.
- **Aggiornamenti** (09/12): «Cerca aggiornamenti» in «Come funziona» (solo nell'app) e un controllo silenzioso
  all'avvio. L'app legge `versione.json` dalla Release fissa `desco-android` del repository (pubblico) e scarica
  `Desco.apk`. Gli APK si firmano sempre con la chiave di Desco, che sta solo nei segreti di GitHub
  (`DESCO_KEYSTORE_B64`, `DESCO_KEYSTORE_PASSWORD`); una copia è nei file del progetto, mai nel repository.
- **Samsung fino al 2017** (09/12): il motore web di queste TV è vecchio (WebKit del 2013 nel 2015-2016, Chromium 47
  nel 2017; fonte: Samsung, «Web Engine Specifications»): niente `var(--…)`, griglie, ES2015, fetch. Il tavolo di Desco
  non si disegna lì. Lo disegna il telefono: una seconda pagina `#/tv/CODICE` dietro a quella del giocatore
  (`TavoloTv`, 1280×720), fotografata fino a 4 volte al secondo e offerta in JPEG da un piccolo server del telefono
  (`Specchio`, pagina `assets/tv/index.html` in ES3). La TV apre `http://<telefono>:<porta>/`: dal 2016 con il browser
  (canale del telecomando), nel 2015 come applicazione web Multiscreen (`ms.webapplication.start` sulla porta 8001), che
  vuole la modalità sviluppatore della TV con l'indirizzo del telefono (passi mostrati dall'app). Anno della TV da
  `:8001/api/v2/` («model» «15_…») o dalla sigla (UE32**J**6300); se non si capisce, si va sul sicuro (immagine).
  Se l'applicazione web non si apre, l'app Android avvia l'app Desco installata sulla TV (`apps/tv-samsung`, piano B,
  installazione una volta con Tizen Studio e certificato Samsung).
- DA VERIFICARE su un telefono vero e sulle TV dell'utente.

## G18 · 09/12/2026 · «Desco, Product & UX/UI Evolution»: risposte dell'utente e Home nuova

Brief dell'utente del 09/12 (identità e prima esperienza, percorso, meno testo, configurazione della partita, TV,
catalogo e Natale, account e profili, progressi e premi, amici e classifiche). Risposte alle quattro domande:

- **Grafica**: il blocco in attesa di pen.dev è tolto. L'interfaccia la ridisegna l'agente; la direzione si mostra in
  una pagina privata prima di applicarla ovunque.
- **Giochi di Natale da aggiungere**: Nomi, cose, città; Gioco dell'oca; giochi di gruppo nuovi; altre carte delle
  feste. Lista proposta nella pagina privata (Nomi cose città, Oca, Mimi, Trentuno, Asino, Quiz delle feste), da
  confermare. Regole dalla fonte e controllo di nomi e marchi prima di ogni motore, come sempre.
- **Account**: l'utente non ha ancora fatto i passi (Neon, piano Workers, dominio, email). Si costruisce e si prova in
  locale; `ACCOUNTS` resta `spenti` sui siti.
- **Paletti di G14**: restano tutti (niente premi per chi torna ogni giorno, niente conti alla rovescia, ospiti fuori
  dalle classifiche, Descoin mai in palio).

**Motto** (messaggio dell'utente durante il lavoro): le frasi dell'agente («La TV fa da tavolo…», «E nessuno sbircia»)
sono state bocciate: «AI slop». L'utente vuole un motto tipo «Desco, il tuo tavolo da gioco» o «il tuo mazzo di carte»,
che richiami il mazzo che si porta con sé e il gioco sulla TV. In Home c'è solo il nome e il motto, nessuna frase che
spiega o promette. Pubblicato per ora «Il tuo tavolo da gioco.» (parole dell'utente). **Scelta aperta** tra quattro,
nella pagina privata «Desco · motto, Home nuova, piano» (https://claude.ai/artifact/Tkr2k9yPHJfSbPB4GJyJZL): A «Il tuo
tavolo da gioco.», B «Il tuo mazzo di carte.», C «Il mazzo in tasca. Il tavolo sulla TV.» (proposta), D «Il tuo mazzo
di carte, sempre in tasca.». Il motto è la costante `MOTTO` in `apps/hub/src/menu.js`.

**Home del 09/12** (sostituisce la Home del 07/12 e il tetto di 15 parole contato sui nomi dei giochi): disegno con
carte vere (la TV con le carte giocate, il proprio telefono con le carte scoperte, quello di un altro con i dorsi),
nome e motto, «Gioca», «Hai un codice?», poi la fila dei giochi (un tocco apre «Con gli amici» o «Contro il computer»).
In alto l'animale con il livello, verso «Il tuo cammino». Il tetto di 15 parole vale per ciò che sta sopra i giochi.

**Aggiornamento del 09/12, pomeriggio (scelte dell'utente):**
- **Motto: «Il tuo tavolo da gioco.»**. L'utente ha prima scelto C («Il mazzo in tasca. Il tavolo sulla TV.»), poi,
  vista sulla schermata, l'ha scartata («il mazzo in tasca non mi piace») ed è tornato alla sua frase.
- **Disegno della Home** (commento sulla pagina privata): tre schermi diversi e vicini, non due telefoni: TV dietro,
  portatile davanti a destra, telefono davanti a sinistra. Dentro, schermate vere di Desco e non carte a caso (secondo
  commento): `apps/public/scena-tv.webp` e `scena-tel.webp`, prese dalle schermate di `e2e:hub`.
- **Giochi in Home** (commento): la fila si chiama «I più giocati», cinque giochi, e sotto il pulsante «Tutti i giochi»
  verso la lista completa. Il conto di tutto il sito non esiste ancora: l'ordine viene dalle partite fatte sul
  dispositivo (`piuGiocati()` in `menu.js`), poi dal catalogo. Da fare con le statistiche: il tavolo conta le partite
  per gioco e la Home legge quell'ordine.

## G19 · 10/12/2026 · La monetizzazione fa parte della visione (direttiva dell'utente)

Parole dell'utente: «La gratuità iniziale è una strategia di lancio, non una promessa per sempre. La monetizzazione
futura è parte integrante della visione del prodotto e nessun agente deve prendere decisioni che la escludano senza una
mia esplicita autorizzazione.»

- **Niente veti**: non sono requisiti del prodotto «gratis per sempre», «senza pubblicità», «niente acquisti», «niente
  vantaggi a pagamento», «niente negozio o economia virtuale». Chi li trova in un documento, in un testo o in una prova
  li toglie.
- **Che cosa deve restare possibile**: livelli ed esperienza, missioni del giorno e della settimana, traguardi, sfide,
  classifiche, serie di giorni; negozio; valuta virtuale anche acquistabile; microtransazioni; personalizzazione
  (avatar, temi, tavoli, mazzi, effetti, distintivi); abbonamenti; pubblicità non invadente e con ricompensa; eventi,
  tornei e stagioni.
- **Tempi**: oggi la priorità resta il gioco. Niente di tutto questo si accende senza una decisione dell'utente, e chi
  non spende deve poter giocare bene.
- **Supera**: in G14 le voci «Guadagnare» e «Fisse» (tranne la posta in denaro) e i limiti «niente premio per chi torna
  ogni giorno», «niente conti alla rovescia», «Descoin mai in vendita»; in `03-strategia.md` §7 «niente pubblicità
  durante le partite, niente acquisto di gettoni».
- **Resta, perché è legge e non stile**: nessuna posta in denaro sulle partite e nessuna valuta che si cambia in denaro
  o in premi veri (sarebbe gioco con vincita in denaro, riservato ai concessionari); controllo di un legale prima di
  vendere (minori di 18 anni, diritto di recesso, premi a sorte, regole dei negozi delle app, consenso per la
  pubblicità). Sono avvisi per l'utente, non decisioni dell'agente.
- Verifica dell'architettura e ordine dei lavori: `docs/gaming-hub/08-monetizzazione.md`.


## G20 · 10/12/2026 · Scala 40: la mano ferma finisce senza chiusura (decisione dell'utente, scelta 1)

- **Il caso**: può capitare che nessuno possa più chiudere (tutti con una carta, in tavola solo tris completi di
  quattro carte). Si pesca e si scarta senza fine: fra due computer circa 1 partita su 75.
- **Le fonti**: FISCA, pagat, Wikipedia e le piattaforme lette dicono solo che il pozzo si rimescola
  (`docs/gaming-hub/ricerca/scala-40-piattaforme.md` §4).
- **Decisione**: se il pozzo è stato rimescolato due volte di fila senza che nessuno abbia calato, attaccato o
  sostituito un jolly, alla terza la mano finisce. Nessuno ha chiuso: ognuno conta le carte in mano.
- **Dove**: `games/scala-40/rules.js` (`s.fermo`, `summary.stallo`), avviso al tavolo e riga nelle regole
  (`games/guide.js`). È una scelta di Desco dichiarata, non una regola della tradizione.
- **Proposte lasciate all'utente** (ricerca §5): limite a 151 punti, coppie in quattro, tempo per la mossa.


## G21 · 11/12/2026 · Mercante in fiera: restano le figure disegnate (decisione dell'utente, scelta A)

- **Il caso**: l'utente aveva chiesto carte fotorealistiche. Una prova con 5 foto libere (CC0 o pubblico dominio) in due
  impaginazioni, B foto nella cornice e C foto su tutta la carta, è stata mostrata nella pagina privata accanto ad A, il
  disegno di oggi, con i problemi: regola «carte disegnate da zero», 10 figure che sono persone (diritto all'immagine,
  stereotipi), licenze da controllare, ~2 MB per 40 carte, foto difficili da trovare.
- **Decisione**: **A**. Restano le 40 figure disegnate da zero del passo 63 (`games/mercante-in-rete/disegni/`). Resta
  la regola «carte e figure si disegnano da zero»: niente foto sulle carte.
- La prova (ramo locale `prova/foto-mercante`) non è mai stata pubblicata ed è stata cancellata.


## G22 · 14/12/2026 · Posti compatti sul telefono: i conti degli altri si aprono toccando un nome (decisioni dell'utente)

- **Il caso**: sul telefono la fascia dei posti mostrava per ogni avversario prese, punti, gettoni, vite e scope. Sui
  telefoni bassi (360×640) quella fascia spingeva le carte giocate fuori dal tavolo. L'utente ha proposto di nascondere
  queste informazioni e di scoprirle toccando il nome, «con visualizzazione dinamica» e «su tutte le schermate».
- **Scelte dell'utente** (schermate di oggi e delle due proposte, mostrate in chat):
  1. **Nome e stato**: restano in vista la pedina, il nome e lo stato che cambia la mossa («Chiama», «Compagno»,
     «Passo», «Busso», il mazziere, le carte in mano, il mucchio del Rubamazzo). Prese, punti, gettoni, vite, scope e
     traguardo si vedono con un tocco.
  2. **Tutti i posti**: un tocco su qualsiasi nome apre i conti di tutti; un altro tocco li chiude. La scelta resta sul
     telefono (`desco.posti`), anche nelle partite dopo.
  3. **TV con tutto**: la TV e il computer usato come tavolo restano come prima. La regola vale per i telefoni e per il
     tavolo sul computer di un giocatore (`.tel`).
- **Dove**: `apps/hub/src/posti.js` (selettore, scelta ricordata, suggerimento una volta sola «Tocca un nome per vedere
  i conti di tutti.»), regola in `apps/hub/src/partita.css`, tocco in `apps/hub/src/main.js`; la Dama ha la sua regola
  (`games/dama/style.css`). I conti nascosti restano leggibili per il lettore di schermo (testo nascosto con `clip`,
  non `display: none`).
- **Restano in vista di proposito**: i propri conti (`.mio`), la riga «Tu · avversario» della Briscola, i conti delle
  coppie dello Scopone e del Tressette, i punti del Sette e mezzo (sono lo stato della mano).
- Regole per chi aggiunge un gioco: `docs/gaming-hub/redesign/17-interfaccia-da-gioco.md` §4.5.


## G23 · 14/12/2026 · Cucù: il cavallo salta, il re blocca, e tutti e due stanno scoperti (decisione dell'utente)

- **Il caso**: giocando con la TV come tavolo, l'utente ha scritto: «se ho un 9 o un 10 la gente non può prendersi le
  mie carte. Queste devono essere scoperte. Il 9 salta e il 10 blocca». Nel Cucù il 9 è il cavallo e il 10 è il re.
- **Decisione** (regole di base del Cucù da oggi):
  1. **Il cavallo fa saltare lo scambio** (`ponte` acceso di base). È la variante «Saltacavallo» di Wikipedia e del
     Cucù di Campli (pagat), già scritta il 12/12; fino a oggi era spenta di base.
  2. **Il re e il cavallo stanno scoperti dalla distribuzione** (opzione nuova `scoperte`, «Si vedono subito» di
     base). Regola della casa: nessuna fonte scritta trovata (`docs/gaming-hub/ricerca/varianti-regionali.md` §2.9).
     Il re scoperto non si chiede: lo scambio non c'è tra le mosse.
- **Restano**: la regola di Wikipedia («Si mostrano allo scambio», cavallo come le altre carte) si sceglie prima della
  partita, nelle altre regole del tavolo.
- **Insieme** (stessa richiesta): sul telefono una riga sotto la carta dice che carta hai («Hai il 7 di denari»), il
  mazziere legge perché la sua è coperta, e chi riceve uno scambio legge che cosa ha dato e che cosa ha preso («Anna ti
  ha preso il 7 e ti ha dato il 3»), con la riga accesa e la carta nuova che fa un salto.
- **Dove**: `games/cucu/rules.js` (opzioni, `scopri`, `inutile`, `ceduta`), `games/cucu/ui.js` (`rigaTua`,
  `fattoPerMe`), `games/guide.js`, `games/prove.js`, prove in `test/games/cucu.test.mjs`.

## G24 · 17/12/2026 · Lancio solo come sito; «Collega la TV»; privacy e cookie con Iubenda (decisioni dell'utente)

- **Il caso**: l'utente ha chiesto che cosa restava da fare e ha risposto: «non ho tempo per far pubblicare l'app»,
  «dobbiamo prevedere la pubblicazione su un sito online che […] può trasmettere alla TV se aperto da browser»,
  privacy policy e cookie policy GDPR «con Iubenda», e una ricerca sul dominio da usare.
- **Decisioni**:
  1. **Desco si lancia solo come sito**, aperto dal browser. Niente Play Store né App Store: `apps/android` e
     `apps/tv-samsung` restano ferme nel repository e la campagna non ne parla («apri il sito», mai «scarica l'app»).
  2. **La pillola della TV al tavolo** dice «Collega la TV» finché la TV non è collegata, poi «TV collegata» (prima
     «TV»). Fino a 410 px le due pillole di «Dove si vede il tavolo» non hanno l'icona.
  3. **Informativa privacy e cookie policy con Iubenda**, collegate dall'app con un link (nessuno script di Iubenda).
- **Da decidere** (pagina privata «Desco, piano di lancio», https://claude.ai/artifact/P4EKmKReGrVvVCNGjnNdKg): il
  dominio (proposta desco.games, più giocadesco.it che rimanda), il titolare dei dati, il piano di Cloudflare (proposta
  Workers Paid), il piano di Iubenda (proposta Essentials), il giorno del primo post (proposta domenica 20/12).
- **Dove**: `docs/lancio/piano-di-lancio.md`; `apps/hub/src/salotto.js` (`doveHTML`), `salotto.css`, `cast.js`.

## G25 · 17/12/2026 · Dominio, titolare, Cloudflare, correzioni al sito, film 1 (decisioni dell'utente)

- **Contesto**: le scelte che fermavano il lancio, chieste a Sergio in chat dopo il primo giro dei dipartimenti
  (`docs/organizzazione/attivita/coordinamento.json`).
- **Decisioni**:
  1. **Dominio `desco.games`**, con `giocadesco.it` che rimanda. Lo compra e lo collega Sergio.
  2. **Titolare del trattamento: Sergio come persona.** I suoi dati vanno solo in Iubenda, mai nel repository.
  3. **Cloudflare a pagamento** (Workers Paid). Lo attiva Sergio; il prezzo va letto sul sito di Cloudflare.
  4. **Via a PRD-4 e PRD-5**: pagine vecchie fuori dal build e informativa nell'app corretta.
  5. **Il film 1 tiene il bambino e la ragazza**; prima di pubblicarlo si sente un legale sulle persone generate con
     l'AI. **La produzione del film 1 aspetta**: prima escono i tre video con le registrazioni vere.
  6. **La ricerca del marchio «Desco» la prova l'agente**; ciò che le banche dati non lasciano vedere resta a Sergio.
- **Ancora da decidere**: abbonamento a Iubenda, sentire un legale prima del lancio (minori), persona con un iPhone
  per la prova, giorno del primo post.
- **Dove**: `docs/organizzazione/roadmap-lancio.md`, `docs/organizzazione/attivita/*.json`.


## G26 · 18/12/2026 · Per aprire un tavolo con gli amici serve un account (richiesta dell'utente, in progettazione)

Richiesta: «La registrazione deve essere richiesta per chi vuole creare e gestire una nuova partita»; chi vuole solo
partecipare entra da ospite, senza moduli e senza dati, con codice, link o QR. Account e tavolo sono due cose distinte:
il tavolo ha un suo ciclo di vita, il capotavola resta chi l'ha aperto, la TV mostra solo ciò che è di tutti.

- **Cambia G10 e la regola di `CLAUDE.md`** («l'account è facoltativo»): l'account resta facoltativo per giocare, serve
  per aprire un tavolo con gli amici. L'ospite resta senza dati personali e può diventare account senza perdere nome,
  animale e risultati.
- **Si accende solo con gli account**: finché nel sito `ACCOUNTS=spenti`, aprire un tavolo resta libero, altrimenti il
  sito si fermerebbe. L'obbligo è una impostazione del server, non un controllo della pagina.
- **Da confermare con Sergio, in forma visiva** (proposte dell'agente): giocare da soli contro il computer e il giro di
  prova restano senza account; la TV non apre più tavoli da sola, mostra come collegarsi a quello aperto dal telefono;
  accessi al lancio: codice via email (il più semplice), password, Google; Apple quando c'è l'iscrizione da 99 $ l'anno.
- Limiti dei 14 anni (G10): chi ha meno di 14 anni entra ai tavoli da ospite ma non ne apre.
- Analisi e piano: `docs/AGENT_HANDOFF.md` passo 117; documento tecnico in `docs/piattaforma/10-account-e-tavoli.md`
  (in scrittura).


## G27 · 18/12/2026 · L'account come in ogni piattaforma: «Accedi», «Registrati», «Profilo» (richiesta dell'utente)

Richiesta di Sergio: «Abbandona l'attuale implementazione e porta concretamente tutto il prodotto verso questo
modello». L'account si usa come sui siti che tutti conoscono, senza codici e senza passi in mezzo.

- **Accedi** (voce in alto, con questo nome): email e password, «Mostra» sulla password, «Password dimenticata?»,
  «Non hai ancora un account? Registrati», «Gioca come ospite». Dopo l'entrata si torna alla pagina di prima (o si apre il
  tavolo che si voleva aprire, G26). Google e Apple restano strade in più sotto il modulo, mai le sole.
- **Registrati** in un modulo solo: nome, cognome, data di nascita (calendario), nazionalità (elenco), città, email,
  password e conferma, termini e informativa (obbligatori), novità via email (facoltative, a parte). Dopo si è dentro
  subito. L'email si conferma con un link (3 giorni) che non ferma niente: le partite entrano nelle statistiche e nelle
  classifiche dopo la conferma (D5); un account mai confermato si cancella dopo 7 giorni; intanto può aprire tavoli.
- **Niente codici di 6 cifre e niente nome utente**: la password dimenticata e il cambio dell'email passano da un link
  (un'ora per la password, una volta sola). Il cambio dell'email e la cancellazione chiedono la password. Password di
  almeno 8 caratteri, con il controllo delle password rubate (HIBP) e il blocco dopo troppi tentativi.
- **Profilo** al posto di «Accedi» quando si è dentro (mai insieme): i tuoi dati, email, password, preferenze (nome al
  tavolo, animale, novità), dispositivi collegati, scarica i dati, cancella l'account, «Esci», «Esci da tutti i
  dispositivi». Il banner «Conferma la tua email» finché manca la conferma.
- **Perché ogni dato** (informativa): la data di nascita per i 14 anni; nome e cognome per riconoscere chi chiede i suoi
  dati o la cancellazione; nazionalità e città per statistiche senza nomi e, quando ci saranno, classifiche per paese e
  per città. Al tavolo e nelle classifiche gli altri vedono solo il nome al tavolo e l'animale.
- **La TV non mostra mai** «Accedi», «Registrati» o il profilo: la riconosce la pagina (ricevitore Cast o nome della TV
  nel browser) e manda a «Accedi dal telefono»; se si tocca «Con gli amici» sulla TV si va all'abbinamento con il codice.
- **Ospiti come prima** (G26): per sedersi al tavolo di un altro non serve niente; l'account serve per aprirlo.
- Rischio accettato: chi registra un account con l'email di un altro lo vede cancellato dopo 7 giorni se il padrone
  dell'email non conferma; se il padrone usa «Password dimenticata?» o Google, l'account passa a lui e tutto ciò che
  c'era si azzera (presa di possesso, `services/api/src/rotte-auth.js`).
- Codice: `packages/giocatore/src/anagrafica.js` (regole dei campi, uguali sul server e nella pagina), migrazione
  `0006_registrazione_completa`, `services/api/src/{auth,rotte-auth,rotte-io,email}.js`, `apps/hub/src/conto.js`. Prove:
  `test/hub/conto.test.mjs`, `test/db/auth*.db-test.mjs`, `tools/e2e/hub-account-vero.mjs` (i 10 percorsi di Sergio).

## G28 · 19/12/2026 · Lancio: film 1 senza etichetta AI, banner dei cookie, niente dati negli USA, ospiti mai tracciati, registro dei fornitori (decisioni dell'utente)

- **Il caso**: Sergio ha letto la pagina del lancio («Lancio di Desco del 20 dicembre») e ha risposto punto per punto,
  dopo aver sentito il suo legale.
- **Decisioni**:
  1. **Film 1 senza etichetta AI**: né la riga in didascalia né l'interruttore delle piattaforme. Nessun problema per
     Sergio e per il suo legale con il bambino e le persone generate. Rischio scritto e accettato: TikTok e Meta nelle loro
     regole chiedono l'etichetta sui video realistici fatti con l'AI e possono togliere il video, ridurne la diffusione o
     mettere l'etichetta da soli. Se qualcuno lo chiede nei commenti si risponde il vero (la risposta «Il video è fatto
     con l'AI?» resta).
  2. **I testi della campagna li rivede Sergio** prima che escano.
  3. **Facebook**: si valuta sul pubblico (chi organizza le serate in famiglia); per ora la pagina non si apre.
  4. **Crediti di Higgsfield per il carosello del 22/12**: sì a H1 (6), H2 (6), H3 (2) e H5 (80), 94 in tutto. H4 no:
     non ha una stima.
  5. **Cookie: serve il consenso, sempre un banner** che dice con quali strumenti e come si conta chi visita. Lo dice il
     legale di Sergio.
  6. **Niente dati negli USA.**
  7. **Chi ha meno di 14 anni gioca come ospite, e gli ospiti non si tracciano.** Siccome dell'ospite non si sa l'età,
     nessun ospite ha più un codice tenuto dal server.
  8. **Fornitori e documenti per il GDPR** (contratti, registro dei trattamenti): per ora non servono, ma ogni fornitore
     e ogni risorsa si tiene in un registro, così se un giorno Sergio dice di spegnere Desco l'agente disattiva o cancella
     tutto da solo, seguendo il piano (`docs/piattaforma/12-fornitori-e-spegnimento.md`). Fino a quel giorno il piano non
     si esegue.
  9. **«Oggi si gioca gratis.» non si usa**: a «Quanto costa?» si risponde con l'invito a provarlo.
- **Dove**: `docs/campagna/social/lancio-20-12.md`, `docs/legale/punti-per-il-legale.md`,
  `docs/piattaforma/07-dati-personali.md`, `docs/piattaforma/11-statistiche.md`.

## G29 · 19/12/2026 sera · Cloudflare Web Analytics torna, solo con «Accetta» (decisione dell'utente)

- **Che cosa**: Sergio, alle 21:47: «segnati una task per riattivare anche gli analytics, li avevamo spenti ma ho
  cambiato idea»; alle 21:50, letto che Web Analytics è un servizio americano: «ok, tutto corretto, vai avanti».
  Cambia il punto «niente dati negli USA» di G28 **solo per Web Analytics**; il resto di G28 resta.
- **Come**: lo script lo aggiunge Desco (`avviaWebAnalytics` in `apps/hub/src/consenso.js`) solo dopo «Accetta» nel
  riquadro «Cookie e statistiche», mai sulla TV né sul ricevitore. Nel pannello di Cloudflare il sito deve stare
  sull'installazione con lo snippet (non quella automatica, che lo metterebbe a tutti), e il token va in
  `WEB_ANALYTICS_TOKEN`. Il testo del riquadro e l'informativa dicono lo strumento e gli Stati Uniti; la versione del
  consenso passa a 2, quindi il riquadro torna a chi aveva già scelto. Il registro delle richieste con l'IP resta spento.
- **Da fare fuori dal codice**: Iubenda (rimettere «Cloudflare Web Analytics»), rilettura del legale (punto 16 di
  `docs/legale/punti-per-il-legale.md`).

## G30 · 20/12/2026 · Desco sul computer: menu fisso a sinistra (scelta dell'utente)

- **Che cosa**: Sergio, il 19/12 sera: «la versione di Desco per desktop mi sembra solo adattata male». Tra tre proposte
  con schermate vere (pagina privata «Desco sul computer: tre proposte»: A vetrina, B menu a sinistra, C il tavolo) ha
  scelto la **B**.
- **Come**: da 1100 px in su e mai sulla TV (`schermoTV`), ogni pagina del menu ha a sinistra un menu fisso
  (`apps/hub/src/lato.js`, `lato.css`): Inizio, Tutti i giochi, i filtri del catalogo come voci (`#/gioca/natale`,
  `due`, `tanti`, `veloci`), le tue pagine (profilo o progressi, leghe, come funziona) e in fondo «Hai un codice?» e
  «Usa questo schermo come TV». L'Inizio largo ha una banda con il motto, «Gioca» e il disegno, poi due scaffali di sei
  («I più giocati», poi Natale nelle feste e Da tavolo nel resto dell'anno). Il catalogo largo non ha i chip. La scheda
  del gioco tiene «Gioca» in un pannello che resta in vista. Telefono, tablet in piedi e TV restano come prima.
- **Regola**: una pagina nuova del menu riceve il menu da sola (`conLato` in `renderMenu`); le sue regole larghe stanno
  in `@media (min-width: 1100px)` con `.con-lato` davanti. Niente doppioni: sul largo l'Inizio non disegna codice, tondi
  e pulsante della TV.
- **Seconda parte (20/12, richiesta di Sergio: «adattare tutte le pagine e schermate di tutti i giochi»)**: sul computer
  largo la radice ha la classe `largo` (`segnaLargo`, lato.js). Il tavolo prima del «Via!» va su due colonne (giocatori
  a sinistra; regole, «Dove si vede il tavolo» e «Via!» a destra) e la pillola dice «Questo computer». In partita i
  pulsanti sotto la mano stanno in 46rem al centro, non da un bordo all'altro. Regole su due colonne, Come funziona
  con passi e domande affiancati, I tuoi progressi largo con sei traguardi per riga (il menu a sinistra anche qui), le
  leghe al centro. Le 26 partite contro il computer sono state guardate a 1600×900: il tavolo era già largo.

## G31 · 22/12/2026 · I giochi di Natale rinnovati: come decide Desco (pubblicato il 22/12)

- **Da dove viene**: Sergio, 22/12: «Voglio giochi con personalità, meccaniche originali ma coerenti». Uno specialista per
  gioco ha proposto, il responsabile di prodotto ha deciso: 89 proposte con il motivo in
  `docs/gaming-hub/rinnovo/decisioni.md`.
- **Le regole di prima restano quelle predefinite.** Una variante, o una regola nostra, è un'opzione spenta che dice da dove
  viene. Più regole insieme possono avere un nome (`rules.regolamenti`: nel Cucù «Di casa», «Il Morto», «Classico»): chi
  gioca legge il nome e una frase, non dieci interruttori.
- **Il tempo lo tiene il tavolo**, mai il telefono di una persona: conti alla rovescia, estrazioni, riepiloghi. Un gioco
  nuovo non può aspettare un telefono preciso.
- **Chi è fuori ha qualcosa da fare**, ma non decide la partita di nascosto: il pronostico è segreto e senza effetto; nel
  Morto una vita si sposta solo con «Mi ha parlato!» → accusato → mazziere → chi ospita, e resta scritto.
- **Il Cucù si gioca sempre a un tavolo rotondo**, sulla TV e sul telefono, con chi viene dopo alla tua destra.
- **Non trovata, quindi non fatta**: il rientro di un solo eliminato quando il cartaro e l'ultimo finiscono pari.

## G32 · 22/12/2026 · I giochi di Natale sono la porta d'ingresso di desco.games (pubblicato il 22/12)

- **Da dove viene**: Sergio, 22/12: «Adesso voglio che i giochi di Natale diventino il contenuto principale e il punto di
  ingresso di desco.games». Rapporto completo: `docs/gaming-hub/sito-natale.md`.
- **Nelle feste (1° dicembre - 6 gennaio) il Natale viene prima di tutto**: testata, locandine, catalogo, «Cambia gioco».
  Sostituisce «i Classici sempre prima» del 04/12. Dal 7 gennaio l'Inizio torna da solo a Desco e ai Classici, con il Natale
  in fondo (`scaffaliOra` e `stagioneFeste` in `games/catalog.js`).
- **Ogni gioco ha un indirizzo suo**, `desco.games/tombola`, e i giochi di Natale insieme stanno su `desco.games/natale`
  (`games/indirizzi.js`). Un indirizzo pubblicato non si cambia più: è già nei messaggi e nei post. Le strade dell'app
  (`#/gioco/…`, `#/giochi`) restano valide.
- **Le immagini dei giochi sono partite vere** (`tools/e2e/foto-sito.mjs`), mai immagini generiche. Il Burraco non ha ancora
  le sue perché il tavolo sta cambiando.
- **Un'azione principale per schermata**: nella testata «Gioca ora», che scende alla lista dei giochi di Natale
  (Sergio, 22/12 sera; prima «Gioca a Tombola»). Fuori dalle feste, per chi torna, è il gioco che gioca di più.
- **Si dice prima che per aprire un tavolo con gli amici serve un account** (G26 non cambia): nel foglio «Con gli amici» e
  sotto i tre passi, solo a chi non è entrato.

## G33 · 22/12/2026 · Desco si presenta da solo (pubblicato il 22/12 con il sì di Sergio)

- **Da dove viene**: Sergio, 22/12: «Desco deve sapersi raccontare da solo». Analisi, testi e ordine dell'Inizio:
  `docs/gaming-hub/presentazione.md`.
- **La testata dice che cos'è Desco**, non quale stagione è: «La TV diventa il tavolo da gioco». Nelle feste il Natale resta
  nel colore, nelle luci, nel pulsante «Gioca ora» e nella prima fila (G32 vale ancora: i giochi di Natale vengono
  prima degli altri).
- **Si parte dal telefono**: molte TV non hanno un browser. Nessun testo dice che si comincia sempre dal QR sulla TV.
- **Il confronto è con il telefono da soli e con la console**, senza nomi di prodotti e senza promesse. I numeri vengono dal
  catalogo.
- **Schermate vere, persone disegnate**: ogni telefono mostra la schermata di chi lo tiene. Niente fotografie finte.
- **La guida è una sola** (`#/come`, `desco.games/guida`) e i nomi dei pulsanti che cita sono controllati da una prova.

## G34 · 22/12/2026 · La voce narrante (pubblicata il 22/12 con il sì di Sergio)

- **Da dove viene**: due richieste di Sergio del 22/12 (Tombola con voce e secondi a scelta; narratore per tutti i giochi
  dove serve davvero). Tutto in `docs/gaming-hub/narratore.md`.
- **Un narratore solo per tutti i giochi**, che riceve ciò che succede e decide che cosa dire; nessun gioco suona da sé.
- **Parla la TV e poco**: i turni non si annunciano, si chiama solo chi tarda. Tre livelli scelti dal capotavola.
- **Battute registrate prima**, sul nostro sito: nessun servizio esterno durante la partita.
- **Il numero dopo aspetta la voce**, e il tempo resta del tavolo (G31). Alla Tombola di solito esce un numero ogni 8
  secondi.
- **La voce è «Leo»** (scelta di Sergio del 22/12 dopo i campioni): 420 battute registrate, `apps/public/voce/casa-1/`.

## G35 · 23/12/2026 · Termini e condizioni nuovi (pubblicati il 23/12 con il sì di Sergio)

- **Da dove viene**: Sergio, 22/12: i termini del 19/12 non lo soddisfano, vanno rifatti guardando quelli dei concorrenti.
- **Articoli numerati e un riassunto «In breve»**, versione `2026-12-23`: chi ha un account li riaccetta. Testo, fonti e
  punti per il legale in `docs/legale/termini-d-uso.md`.
- **Punto 10.5** (sì di Sergio, 23/12): «Se chiudi la pagina per più di un minuto, lasci la partita.» Versione `2026-12-23.2`, da riaccettare.
- **I termini li scrive Desco, non Iubenda**: il generatore c'è solo dal piano Advanced e non descrive come funziona Desco.
- **Il banner di Iubenda non si installa**: c'è già il riquadro «Cookie e statistiche» (G28, G29).

## G36 · 23/12/2026 · I testi: prima l'italiano corretto, poi la brevità (sul ramo, da pubblicare con il sì di Sergio)

- **Da dove viene**: Sergio, 23/12: i testi non sembrano scritti da un madrelingua; non si sacrifica la correttezza per
  accorciare. Prima un audit di tutti i testi, poi il suo sì a «Tutte le 804» correzioni.
- **Le dodici regole** in testa alla skill `scrittura-desco` vengono prima di tutte le altre: frase completa, «noi» quando
  parla Desco, «Vuoi + verbo?» nelle conferme, «può» e «deve», futuro per le conseguenze, «avversario», «successivo» e
  «precedente» ammessi. I tetti di parole diventano un segnale, non un limite. Pagina delle regole: 240 parole in vista.
- **Restano com'erano**: i termini e la privacy (15 frasi solo segnalate, cambiarle fa riaccettare i termini), le battute
  registrate di Leo, le parole della tradizione e dei dialetti.

## G38 · 29/12/2026 · Desco anche in inglese (sul ramo, da pubblicare con il sì di Sergio)

(G37 è sul ramo dell'app Android.)

- **Da dove viene**: Sergio, 29/12: tutto il sito deve esistere anche in inglese. L'italiano resta la lingua principale.
- **Ogni pagina ha la sua gemella sotto `/en/`** e nessuna cambia lingua da sola: chi ha il telefono in un'altra lingua vede un
  invito. Si cambia anche dal menu del tavolo, a partita in corso.
- **Tavolo misto**: ogni telefono tiene la sua lingua, la TV segue chi ha aperto il tavolo.
- **L'inglese lo scrive la build** da un elenco di traduzioni: un solo programma, e la build si ferma se a un testo nuovo manca
  l'inglese. Il server continua a parlare italiano.
- **La voce resta italiana** e parte spenta se il capotavola gioca in inglese; una voce inglese costa e la decide Sergio.
- **I termini in inglese sono di cortesia**: vale il testo italiano. Dettagli: `docs/gaming-hub/inglese.md`.

## G40 · 30/12/2026 · Console in tempo reale e tavoli fermi (pubblicata il 31/12/2026 con il sì di Sergio)

(G39 è sul ramo che toglie il piano a pagamento di Cloudflare.)

- **Da dove viene**: Sergio, 30/12: vedere in tempo reale chi gioca e a che cosa, capire se i numeri sono buoni; «i tavoli
  aperti per tanto tempo se non giocano vanno chiusi», anche se chi l'ha aperto chiude la pagina per più di 5 minuti.
- **Solo numeri**: la console conta persone collegate, mai chi sono. Chi guarda le pagine si conta solo con «Accetta».
- **Il giudizio dice anche «È presto per dirlo»**: niente verdetti con pochi casi, niente soglie del settore senza fonte.
- **I tavoli si chiudono da soli**: 5 minuti senza nessuno, 12 senza che nessuno giochi (con un avviso), 22 nei giochi che
  vanno avanti da soli. Se chi ha aperto se ne va e altri giocano, la partita continua (Sergio: «Ok»).
- Dettagli: `docs/backoffice/12-tempo-reale.md`.

## G41 · 31/12/2026 · Tavoli aperti a tutti (pubblicati il 31/12/2026 con il sì di Sergio)

- **Da dove viene**: Sergio, 31/12: chi è sul sito vede da solo i tavoli aperti dagli altri e si unisce, con giochi diversi.
- **Un tavolo è aperto solo se lo sceglie il capotavola**; quello con gli amici parte sempre privato. Gli inviti non cambiano.
- **Mai tavoli o persone finte**: se non c'è nessuno non si vede niente. Chi apre comincia contro il computer e chi arriva
  prende il posto del computer.
- **Fra sconosciuti non si scrive niente e non si vede nessun nome**: ognuno si chiama come il suo animale. Il capotavola toglie,
  chiunque segnala, con due segnalazioni si lascia il tavolo.
- **Sei giochi per cominciare**: Briscola, Scopa, Rubamazzo, Dama, Scacchi, Domino. Un gioco nuovo resta chiuso.
- **Finché gli account sono accesi serve un account per aprire un tavolo a tutti** (Sergio, 31/12: «No, lascia l'account»); per sedersi no.
- **Nessuna migrazione e nessun servizio nuovo**; funziona anche senza account e con il piano gratuito.
- Dettagli, perché degli altri giochi e termini: `docs/gaming-hub/stanze-pubbliche.md`.

## G42 · 1/1/2027 · «Nomi, cose, città»: le parole si controllano e «Avanti» è del capotavola (pubblicata con il sì dell’1/1/2027)

- **Da dove viene**: Sergio, 1/1: bisogna verificare se le parole esistono, e deve poter andare avanti solo chi ha aperto il tavolo.
- **L'elenco aiuta, il tavolo decide.** Una parola trovata vale e non si contesta più. Una che non c'è, o è di un'altra
  categoria, si vota: resta se la accetta almeno metà di chi vota. Nel dubbio (un errore di battitura) vale e si può contestare.
  Una parola giusta rifiutata fa arrabbiare più di una sbagliata accettata. Che si guardi il dizionario lo dice anche la tradizione.
- **«Avanti» durante la lettura lo aveva chiunque**: ora ce l'ha il capotavola, come «Stop». Se si scollega passa al primo giocatore
  collegato, e la lettura va avanti comunque da sola: il tavolo non si ferma.
- **Gli elenchi stanno solo sul server**, hanno licenze che permettono l'uso commerciale, e il giudizio entra nel registro della
  partita. Nessun servizio esterno, nessun costo, nessuna migrazione. Fonti: `services/parole/LEGGIMI.md`.
