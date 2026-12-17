# Lancio e misure: tre settimane, il percorso della persona, i numeri

Scritto da MKT il 17/12/2026. Stato: proposta in attesa del sì di Sergio. Il calendario dei singoli post è di SOC
(`docs/campagna/contenuti.md`); le date tecniche sono di `docs/lancio/piano-di-lancio.md` §4. Qui c'è l'ordine dei
canali, l'obiettivo di ogni settimana e come si misura. Nessuna spesa è prevista in questo piano.

## 1. Piano delle tre settimane

**Idea di fondo.** Desco cresce un tavolo alla volta: una persona apre il tavolo e ne fa sedere da due a otto con un
codice. Il lavoro del marketing è convincere quella persona, quella che organizza. Gli altri li porta lei.

| Settimana | Obiettivo | Canali, in ordine | Temi |
|---|---|---|---|
| **1. Dal 20 al 27 dicembre** (primo post il 20, lancio il 21) | La prima serata: più tavoli possibili che finiscono una partita tra la Vigilia e Santo Stefano. | 1. Profili social di Desco con i video brevi (SOC). 2. Il video «Come si comincia» fissato in alto e il link nella bio. 3. Passaparola diretto: le persone vicine a Sergio ricevono il link nei gruppi di famiglia, se Sergio vuole. | Profilo 1: tavolo pieno, mazzo incompleto, Tombola con il nonno. «Stasera tenete pronta la TV» il 24. |
| **2. Dal 28 dicembre al 3 gennaio** | La seconda serata e chi è lontano: tornare per Capodanno, giocare a distanza. | 1. Profili social. 2. Ripubblicare ciò che mostrano le persone che hanno giocato, con il loro permesso (regole di LEG). 3. Una presentazione scritta da Sergio in una comunità italiana di giochi, se Sergio vuole e se le regole della comunità lo permettono. | Profili 1 e 3: Tombola e Sette e mezzo per l'ultimo dell'anno, «Mandi un link e siete allo stesso tavolo». |
| **3. Dal 4 al 10 gennaio** | L'ultima tombola delle feste (6 gennaio), poi il passaggio dalla festa alla serata normale. Bilancio. | 1. Profili social. 2. Prime proposte di collaborazione da mostrare a Sergio (§5). | Profilo 2: la serata tra amici, la partita da soli. Dal 7 gennaio i temi di Natale escono. |

**Inserzioni a pagamento.** MKT propone di non farne nella prima settimana: non ci sono ancora numeri per capire se
funzionano, e le prove sui dispositivi veri non sono complete. Se ne riparla alla lettura del 28/12, con una cifra
scritta che approva Sergio. Avviso da `08-monetizzazione.md` §2: le reti pubblicitarie classificano spesso i giochi di
carte come «casinò simulato», quindi prima di ogni inserzione serve il parere di LEG.

**Condizioni per partire** (tutte in `piano-di-lancio.md` §3): dominio definitivo collegato, testi su privacy
pubblicati, prove sui dispositivi veri fatte, video rifatti con il dominio. Se il ricevitore Cast non è pubblicato, i
contenuti mostrano la TV con il browser o il computer collegato.

**Rischio di capienza.** Con il piano gratuito di Cloudflare il sito regge 100.000 richieste al giorno
(`piano-di-lancio.md` §3.A.4). Un video che va bene la sera della Vigilia può arrivarci proprio quando serve. La
proposta di passare al piano a pagamento prima del primo post è già scritta nel piano di lancio; la decide Sergio.

## 2. Il percorso della persona, dal primo video alla prima partita

| Passo | Dove succede | Che cosa può andare storto | Chi se ne occupa |
|---|---|---|---|
| 1. Vede un video e riconosce la situazione di casa sua. | Sul telefono, da sola. | Il video mostra il prodotto ma non dice che cosa fa. | VIS, SOC |
| 2. Capisce che cosa fa Desco e che non deve installare niente. | Nel video e nella didascalia. | Troppi messaggi insieme. | MKT, SOC |
| 3. Apre il profilo e tocca il link. | Bio del profilo. | Il link non è nella bio, o porta all'indirizzo provvisorio. | SOC, PRD |
| 4. Arriva sull'Inizio di Desco **dal telefono, da sola, senza una TV davanti**. | Sito. | La pagina le chiede una TV e degli amici che in quel momento non ha. | PRD |
| 5. Fa subito una cosa: un giro di prova o una partita contro il computer. | Sito, sul telefono. | Non trova da dove cominciare da sola. | PRD |
| 6. Si ricorda di Desco per la sera: manda il link nel gruppo di famiglia o salva il video. | WhatsApp, salvataggi. | Niente la invita a farlo. | SOC, PRD |
| 7. La sera apre il sito sulla TV o sul computer e tocca «Usa questo schermo come TV». | Salotto. | È il punto più fragile del modello (ricerca concorrenti, P26): la TV non ha un browser comodo, l'indirizzo è lungo da scrivere con il telecomando. | PRD, VIS (video «Come si comincia») |
| 8. Tutti inquadrano il QR, scrivono il nome, il capotavola sceglie il gioco e tocca «Via!». | Salotto. | Qualcuno ha un iPhone (non verificato), qualcuno resta fuori. | PRD |
| 9. La partita finisce e se ne fa un'altra. | Salotto. | La rete cade, il tavolo si perde. | PRD |
| 10. Qualcuno al tavolo lo propone la volta dopo a un'altra compagnia. | Fuori da Desco. | Non si ricorda il nome o l'indirizzo. | MKT, SOC |

**La cosa più importante di questa tabella** è il passo 4. I video raccontano la serata con la TV, ma chi tocca il
link è da solo con il telefono in mano. Se in quel momento non può giocare, il percorso si ferma. MKT non ha
controllato che cosa vede oggi una persona che apre l'Inizio dal telefono per la prima volta: lo chiede a PRD.

## 3. Le misure

### 3.1 Che cosa c'è oggi

Il sito non ha statistiche, non ha cookie e non ha script di terzi (`piano-di-lancio.md` §3.B.3). Il tavolo dimentica
tutto sei ore dopo l'ultima mossa. Va bene così e MKT non chiede di cambiarlo: chiede solo di contare, senza sapere chi.

### 3.2 Numeri che si leggono già, senza tracciare nessuno

| Numero | Dove si legge | Che cosa dice | Limite |
|---|---|---|---|
| Richieste al giorno, riuscite e con errore | Pannello di Cloudflare, metriche del Worker: richieste totali, riuscite, errori, stati delle chiamate. Si può guardare fino a tre mesi indietro. | Se c'è gente e se il sito regge. Quanto manca al tetto delle 100.000. | Sono richieste, non persone: una partita ne fa molte. Non dicono da dove arriva la gente. |
| Viste, salvataggi, condivisioni, commenti, visite al profilo, tocchi sul link | Pannelli dei canali social, che la piattaforma dà a chi ha il profilo. | Quale video funziona e quante persone provano ad arrivare al sito. | Li raccoglie la piattaforma con le sue regole, non Desco. Li legge SOC. |
| Messaggi e commenti di chi ha giocato | Canali social. | Dove ci si blocca, con le parole delle persone. | Pochi e non rappresentativi. |

Fonte per le metriche del Worker: documentazione di Cloudflare, «Metrics and analytics», letta il 17/12/2026:
https://developers.cloudflare.com/workers/observability/metrics-and-analytics/ . MKT non ha visto il pannello di
Sergio: quali grafici ci siano davvero per il suo Worker e per i Durable Object non è verificato.

### 3.3 Numeri che servono e che oggi non esistono

Sono contatori anonimi del server: una somma per giorno, mai una riga per persona. Sono il «registro degli eventi di
prodotto, anonimo e nostro» già previsto in `08-monetizzazione.md` §4, punto 4.

| Numero | Perché serve |
|---|---|
| Tavoli aperti al giorno | Quante serate nascono. |
| Tavoli con almeno due telefoni seduti | Quante serate partono davvero. |
| Telefoni seduti per tavolo (1, 2, da 3 a 4, 5 o più) | Quanto è grande la compagnia: è il motore della crescita. |
| Tavoli con uno schermo che fa da TV | Se la promessa dei due schermi viene usata o se si gioca solo sui telefoni. |
| Partite cominciate e partite finite, per gioco e per modo (insieme, a distanza, da soli) | **Il numero principale: partite finite al giorno.** Dice anche quali giochi mostrare nei video. |
| Partite per tavolo nella stessa serata | Se una partita ne tira un'altra. |
| Giri di prova cominciati e finiti | Se la porta d'ingresso da soli funziona (passo 5). |
| Link di invito aperti | Se il gioco a distanza viene usato. |
| Errori «Tavolo non trovato» e tavoli lasciati prima del via | Dove si perde la gente ai passi 7 e 8. |
| Arrivi per provenienza | Quale canale porta partite, non solo viste (§3.4). |

Non è verificato se una partita contro il computer o un giro di prova passano dal server: se girano solo sul telefono,
contarli chiede una chiamata in più, e va deciso con PRD e LEG.

**Che cosa non si misura, e MKT propone di non misurare al lancio**: quante persone diverse arrivano e quante
tornano. Per saperlo serve un identificativo sul telefono, cioè proprio il tracciamento che oggi non c'è. Al suo posto
si guardano i tavoli per settimana e le leghe tra amici ancora attive.

### 3.4 Che cosa chiedere a PRD e a LEG

**A PRD**

1. I contatori anonimi del §3.3: somme per giorno, per gioco e per modo. Niente indirizzo IP, niente codice del
   telefono, niente nomi, niente orari più precisi dell'ora.
2. Un modo semplice per leggerli (una pagina protetta o un comando), senza servizi esterni.
3. Un parametro di provenienza nei link dei canali (per esempio una sigla di due lettere diversa per la bio di ogni
   canale): il server aggiunge uno a un contatore e non salva altro sul telefono.
4. Che cosa vede chi apre l'Inizio dal telefono per la prima volta, e se da lì si arriva a giocare da soli in un tocco.
5. La conferma di che cosa funziona davvero il giorno del post (TV, Chromecast, iPhone) e il numero dei giochi accesi.

**A LEG**

1. Se i contatori aggregati senza identificativi si possono accendere senza consenso e che frase serve
   nell'informativa. Le linee guida del Garante del 10/06/2021 (§7.2) parlano delle condizioni per gli strumenti
   analitici che usano identificativi; i nostri contatori non ne usano. Questa è una lettura di MKT, non un parere.
   Fonte letta il 17/12/2026: https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876
2. Se il parametro di provenienza nel link va bene così.
3. La conferma che nel pannello di Cloudflare Web Analytics e Zaraz sono spenti (già in `piano-di-lancio.md` §3.B.4).
4. Le regole per ripubblicare foto e video di chi gioca (permesso, minori, volti).
5. Le regole per le collaborazioni del §5 (trasparenza dei contenuti fatti insieme a un creator).

Secondo l'organizzazione, tracciamento e statistiche li prepara PRD e LEG dice sì prima di accendere qualsiasi cosa.

### 3.5 Come si leggono i numeri

- **Ogni giorno dal 20/12**: richieste ed errori dal pannello (Sergio o chi ha l'accesso), numeri dei post (SOC). Una
  riga al giorno in un foglio che prepara MKT.
- **Ogni lunedì** (28/12, 04/01, 11/01): MKT scrive una pagina con che cosa ha funzionato e che cosa cambiare.
- **Niente obiettivi in cifre per la prima settimana.** Non esiste un punto di partenza e un numero inventato oggi
  non aiuterebbe a decidere. La prima settimana serve a fissarlo; gli obiettivi in cifre arrivano con la lettura del
  28/12.
- Finché i contatori non ci sono, il rapporto tra tocchi sul link e richieste del giorno è l'unico segnale, ed è
  grossolano. MKT lo scrive così in ogni lettura.

## 4. Segnali che fanno cambiare piano

| Se succede | Allora |
|---|---|
| Tante viste e pochi tocchi sul link | Il video non spiega o non invita: si cambia l'apertura e l'invito (SOC, VIS). |
| Tanti tocchi sul link e poche richieste al sito | Il link o la prima pagina non funzionano (PRD). |
| Tanti tavoli aperti e pochi con due telefoni | Si perde gente tra TV e QR: si spinge «Come si comincia» e si guarda il passo 7 (PRD). |
| Errori in crescita o richieste vicine al tetto | Si fermano i post finché PRD non dice che il sito regge. |

## 5. Collaborazioni possibili (solo proposte, nessun contatto)

MKT non ha contattato nessuno e non ha fatto nomi: l'elenco con i nomi è un'attività successiva (MKT-9) e si mostra a
Sergio prima di ogni contatto. Nessuna di queste proposte prevede un compenso.

| Tipo | Perché | Che cosa si proporrebbe | Attenzioni |
|---|---|---|---|
| Pagine e profili che parlano di giochi di carte tradizionali, regole regionali, dialetti | Il pubblico discute volentieri di «da noi si gioca così» (ricerca concorrenti, P17). | Provare Desco e raccontare la variante di casa loro. | LEG: trasparenza se c'è un accordo. |
| Creator che raccontano la vita di famiglia e le feste | Sono il profilo 1. | Una serata vera con la propria famiglia. La strategia video dice già che le persone vere sono più credibili delle scene generate. | Minori in video; solo persone che accettano di non essere pagate, oppure cifra approvata da Sergio. |
| Circoli ricreativi, centri anziani, associazioni, biblioteche, oratori | Hanno una sala, uno schermo e persone che giocano già a Briscola e a Burraco. | Una serata di prova con il proiettore. | Serve una persona sul posto; le carte grandi e la leggibilità vanno provate prima (P30, P32). Da gennaio. |
| Associazioni di fuori sede e di italiani all'estero | Sono il profilo 3. | Una serata di Tombola a distanza. | Fusi orari; il gioco a distanza va provato su reti diverse (non verificato). |
| Comunità italiane di giochi su Reddit e simili | Un progetto simile presentato lì nel 2026 ha ricevuto commenti utili (ricerca concorrenti, §2). | Una presentazione scritta da Sergio in prima persona. | Regole di ogni comunità sull'autopromozione, da leggere prima. |
| Locali che fanno serate di giochi | Hanno già uno schermo e un pubblico. | Una serata Desco. | Dopo le feste; nessun premio in palio senza il parere di LEG. |

## 6. Che cosa non è verificato

- Che cosa vede una persona che apre il sito dal telefono per la prima volta (passi 4 e 5).
- Quali grafici mostra davvero il pannello di Cloudflare per il Worker e per i tavoli.
- Se le partite da soli e i giri di prova passano dal server.
- Quali numeri danno oggi i pannelli dei canali social: MKT non ha accesso ai profili.
- Le regole sull'autopromozione delle comunità citate.
- Tutto ciò che `piano-di-lancio.md` §5 segna come non verificato: iPhone, Chromecast vero, reti diverse.
