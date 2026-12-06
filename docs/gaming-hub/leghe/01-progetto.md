# Leghe: progetto e stato (05/12/2026, aggiornato il 06/12/2026)

La ricerca con le fonti è in [00-ricerca.md](00-ricerca.md): 16 casi studiati (Duolingo, Chess.com, Lichess, Board
Game Arena, Hearthstone, League of Legends, Clash Royale, Splatoon, Pokémon GO, Strava, Nike Run Club e Peloton,
Fantacalcio e FPL, Wordle, Game Center e Play Games, app italiane di carte, sistemi di rating), i rischi e la proposta.
Qui ci sono le regole scelte, che cosa è costruito, che cosa manca e le decisioni che spettano all'utente.

**06/12/2026, scelte dell'utente** (`docs/DECISIONI.md` G13, risposte alla pagina «Leghe: quattro scelte»): leghe tra
amici **senza account** (con un interruttore spento per il futuro, §4.3); divisioni con i **metalli** (§5); **formati in
più** (§4.5); la **durata come in un calendario**, con giorno e ora di inizio e di fine (§4.1). Cosa è cambiato è
descritto nelle sezioni, con il riepilogo in §10.

## 1. In breve

| | Leghe tra amici | Lega Tavolata (pubblica) |
|---|---|---|
| Stato | **costruita e collegata**: server, tavolo, pagine, prove (L0 e L1) | **regole costruite e provate** (L0), non collegate |
| Chi entra | chiunque abbia il codice, senza account | solo con l'account (G10, facoltativo) |
| Che partite contano | quelle giocate al tavolo della lega | solo quelle con avversari scelti dal sistema |
| Manca | prove su telefoni veri (L2), iPhone (L4) | piattaforma (account, `infra/fondamenta`), abbinamento automatico |

## 2. Principi (dalla ricerca, §4.1)

1. Due numeri, due scopi: il livello nascosto serve ad abbinare, i punti visibili servono a motivare.
2. Gruppi piccoli, tra simili, che ripartono spesso.
3. Salire è facile in basso, scendere è raro e protetto.
4. Il debutto non punisce.
5. Nella lega pubblica contano solo le partite neutre (avversari non scelti): è la difesa migliore contro gli accordi
   tra amici.
6. Qualità più che volume: un tetto alle partite che contano.
7. Tra amici si collabora oltre a competere.
8. Una lega privata si crea in 30 secondi, con poche regole e valori consigliati.
9. Ritmo prevedibile: settimana da lunedì a domenica, ora di Roma.
10. Premi solo simbolici, guadagnati giocando, mai acquistabili né casuali. Mai denaro (regola di prodotto e
    DPR 430/2001).
11. Uscire è facile, nessuna pressione: niente streak con perdita del progresso, niente notifiche accese di base.
12. Il server decide: i risultati li scrive solo il tavolo, mai il telefono.

## 3. Dal risultato ai punti (`packages/leghe/src/punti.js`)

Ogni gioco restituisce `status().result` in una di tre forme; `piazzamenti(result, n)` dà il posto di ognuno (1 = primo,
i pari hanno lo stesso numero, chi viene dopo salta):

- **punti** per posto o per coppia (Briscola, Scopa, Scopone, Tressette, Rubamazzo, Burraco): più punti, più su. Se i
  punti sono meno dei posti si gioca a coppie e la coppia di un posto è `posto % coppie`, come nei motori;
- **ranking**, l'ordine d'arrivo (Scala 40, dove i punti sono penalità; Cucù, Sette e mezzo, Mercante in fiera);
- **solo vincitori** (Tombola): chi fa tombola è primo, gli altri pari dopo.

`winners` ha sempre l'ultima parola sul primo posto. Prova: `test/leghe/punti.test.mjs`, anche su partite vere di ogni
gioco giocate dal computer.

Formati di punteggio:

| Formato | Dove | Punti |
|---|---|---|
| Vittorie (consigliato) | leghe tra amici | 3 a chi vince (nei giochi a coppie, a tutti e due i compagni), 1 a testa a chi finisce pari al primo posto, 0 agli altri |
| Posizione | leghe tra amici | l'ultimo 1, ogni posto più su uno in più (in due: 2 e 1; in quattro: 4, 3, 2, 1) |
| Pubblico | Lega Tavolata | in due: 3, 2 (pari), 1. In più: da 3 al primo a 1 all'ultimo, in proporzione |

## 4. Leghe tra amici

### 4.1 Regole (`packages/leghe/src/privata.js`)

- **Creare**: nome della lega, il proprio nome, quando si gioca (giorno e ora di inizio e di fine), giochi, formato
  (§4.5) e, nella classifica a punti, il punteggio. Chi crea organizza.
- **Codice**: 6 caratteri senza O, I, 0 e 1 (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), più link e QR.
- **Quando si gioca** (dal 06/12/2026, G13: «fai impostare direttamente una durata con data e ora tipo un calendario,
  non a parole»): il modulo ha due righe, **Inizio** e **Fine**, ognuna con il campo giorno (`type="date"`) e il campo
  ora (`type="time"`) del browser, con il nome per il lettore di schermo («Giorno di inizio», «Ora di fine»): si usano
  con il dito, la tastiera e il telecomando. Sotto, la riga «Dura 3 ore.» (in parole, mai «h») o che cosa non va.
  - **Proposta**: inizio al quarto d'ora in corso (alle 21:07 propone 21:00, così le partite contano da subito) e fine
    3 ore dopo: una serata di carte. Si cambia toccando giorno e ora.
  - **Server** (Durable Object «Lega»): conserva inizio e fine come **istanti** (millisecondi, nessun fuso) e li
    controlla (`controllaDate`, limiti `CALENDARIO`): fine dopo l'inizio; almeno 30 minuti; **al massimo 92 giorni**
    (tre mesi, quanto una stagione: una lega più lunga è meglio «Sempre aperta»); inizio passato al più da un'ora (chi
    compila con calma alle 21:10 la serata delle 21) e al più fra 92 giorni; la fine non già passata.
  - **Che cosa conta**: solo le partite finite tra inizio e fine. Prima la lega dice «inizia oggi, 21:15» e al tavolo
    la partita non conta (perché: «la lega non è ancora cominciata»); dalla fine la lega è «Finita».
  - **Ora di chi guarda**: il modulo legge giorno e ora nel fuso del telefono (`istanteDa` di `formati.js`, anche nei
    giorni del cambio dell'ora); pagine, elenco e salotto mostrano gli istanti nel fuso di chi guarda (`fusoLocale`).
    Una fine alle 00:00 si scrive «fino alle 23:59» del giorno prima (mai «mezzanotte»).
  - **Sempre aperta** resta una scelta a parte («Sempre aperta, senza fine»): nessuna fine, una classifica al mese che
    va nell'albo d'oro; ora può cominciare da un giorno e un'ora scelti.
  - **Leghe già create**: le durate di prima («Una serata» 24 ore, una, due o quattro settimane, «Sempre aperta») restano
    in `DURATE` con `vecchia: true` e continuano a funzionare com'erano (prova in `test/leghe/calendario.test.mjs`); il
    modulo nuovo non le offre più. Nessuna migrazione dei dati: le leghe vecchie non hanno `formula` e valgono come
    classifica a punti.
  - **Nuova edizione** di una lega a date: chi organizza sceglie giorno e ora nuovi (proposta: da adesso, lunga come la
    prima), con gli stessi controlli.
- **Giochi**: i classici (Briscola, Scopa, Scopone, Tressette, Rubamazzo, Scala 40, Burraco). I giochi di Natale
  (Tombola, Sette e mezzo, Cucù, Mercante in fiera) solo in una lega di una serata (ricerca §3.8, §4.6 punto 4: sono
  giochi dove domina il caso, e non devono accumulare punti da una serata all'altra). Con le date la serata diventa una
  regola sulla durata: **al massimo 12 ore** (`CALENDARIO.serataMax`), così una lega non contiene due serate. Le leghe di
  prima con «Una serata» restano valide.
- **Che partita conta**: il tavolo gioca per la lega (lo sceglie il capotavola che ne fa parte), il gioco è della lega,
  e al tavolo ci sono almeno due persone della lega su lati diversi. Il computer e chi non è nella lega si siedono e
  prendono il loro posto in classifica di partita, ma non prendono punti.
- **Tetto**: 20 partite che contano al giorno per persona (giorno di Roma); le altre si registrano con 0 punti.
- **Classifica**: punti, poi vittorie, poi meno partite giocate, poi chi è arrivato prima al punteggio, poi il nome.
  Criteri fissi, uguali per tutti, scritti sotto la classifica.
- **Chi organizza**: apre e chiude le iscrizioni, toglie e riammette, passa il ruolo, annulla e rimette una partita
  (solo dell'edizione in corso), fa ripartire la lega finita, elimina la lega. Ogni intervento resta nello storico,
  visibile a tutti i membri. Chi organizza non può uscire finché ci sono altri: prima passa il ruolo.
- **Uscire**: un tasto; chi rientra con il codice ritrova i suoi punti. Chi è stato tolto non rientra da solo.
- **Limiti**: 50 persone per lega, nomi di 16 caratteri (28 per la lega), 120 partite e 60 interventi conservati,
  24 voci nell'albo d'oro.

### 4.2 Dati e privacy

- Niente account: la lega riconosce il dispositivo dalla sua chiave segreta (`tavolata.chiave`, la stessa del tavolo).
  Si conserva solo l'impronta (SHA-256 di `tavolo:<chiave>`), mai la chiave.
- Dati: il nome scelto per la lega, punti e partite. Nessuna email, nessun dato personale.
- Chi non è nella lega vede solo nome, giochi, durata e quante persone ci sono: **nessun nome**.
- Le impronte non escono mai dal server: né nella vista della lega né in quella del tavolo (prove in
  `test/leghe/privata.test.mjs` e `servizi.test.mjs`).
- Cancellazione: una lega finita e non ripresa si cancella 30 giorni dopo la fine; una lega ferma da 90 giorni si
  cancella; chi organizza può eliminarla subito. I dati stanno nello storage del Durable Object della lega, non nel
  database (la regola «l'ospite non crea righe nel database» resta rispettata; vedi la decisione D1 in §9).
- Il dispositivo ricorda l'elenco delle proprie leghe in `tavolata.leghe` (localStorage): solo codice, nome, posizione.

### 4.3 Server

- `services/lega/src/durable.js`: Durable Object «Lega», uno per lega (nome = codice), richieste in fila, allarme che
  chiude l'edizione e cancella i dati scaduti. Binding `LEGHE`, migrazione `v3` in `wrangler.jsonc`.
- `services/lega/src/lega.js`: la logica HTTP, la stessa nel server di sviluppo.
- Percorsi (Worker, solo POST e solo dalle pagine del sito, corpo al massimo 4 KB):
  - `POST /api/leghe` crea (6 tentativi se il codice è occupato), con `durata: 'calendario'`, `inizio`, `fine` (istanti)
    oppure `durata: 'sempre'` e `inizio`, e `formula`;
  - `POST /api/leghe/<CODICE>` con `azione`: vedi, entra, esci, togli, riammetti, passa, iscrizioni, annulla, prepara
    (calendario o tabellone), riparti (con `inizio` e `fine` facoltativi), elimina.
- **Account**: oggi si crea una lega senza account (G13: «ad oggi non serve l'account per creare la lega ma in futuro
  sì»). L'interruttore per il futuro è `CREA_SOLO_CON_ACCOUNT` in `services/lega/src/lega.js`, **spento**: acceso,
  `crea()` vuole un account (che passerà il Worker quando la piattaforma sarà unita); entrare con il codice resta per
  tutti.
  - `info` e `risultato` li chiede solo il Durable Object del tavolo: il Worker non li inoltra mai.
- Tavolo (`services/table/src/table.js`): messaggio `lega { code }` del capotavola (che deve essere nella lega); a fine
  partita il rapporto (posti con le impronte, risultato) va in `table.uscita`; chi ospita lo consegna con
  `consegnaLeghe()` dopo aver già mostrato la fine a tutti; 5 tentativi se la lega non risponde; la stessa partita non
  conta mai due volte (id `<tavolo>-<creazione>-<numero>`). L'esito (`table.esitoLega`) arriva a telefoni e TV.
- Gioco in solitaria nel browser: niente leghe (il tavolo gira nel browser e potrebbe essere manomesso).

### 4.4 Pagine (`apps/hub/src/leghe.js`, `leghe.css`)

- Inizio: la coppa nella barra in alto porta a **Leghe**.
- **Leghe** (`#/leghe`): le tue leghe, «Crea una lega», «Hai il codice di una lega?» (6 caselle), la Lega Tavolata
  «In arrivo», «Come funziona» (tre passi e le regole in quattro righe).
- **Crea una lega** (`#/leghe/nuova`).
- **La lega** (`#/lega/<CODICE>`): per chi non c'è, anteprima senza nomi e «Entra nella lega»; per chi c'è «Gioca per
  la lega», classifica, invito (codice grande, QR, «Manda il link»), ultime partite, albo d'oro, «Organizzi tu», storico,
  «Esci dalla lega».
- **Al tavolo**: nel salotto la riga «Partita della lega …» (o «… non conta per …»); il capotavola con leghe ha il tondo
  «Lega» per scegliere per quale lega si gioca; a fine partita, su telefono e TV, i punti di lega di ognuno e (sul
  telefono) «Classifica».

### 4.5 Formati della gara (`packages/leghe/src/formule.js`)

Scelta dell'utente del 06/12/2026 (G13, «aggiungi formati»). Si sceglie alla creazione; le leghe di prima sono a punti.

| Formato | Come funziona | Punti e spareggi | Da dove viene |
|---|---|---|---|
| Classifica a punti | come prima: ogni partita tra persone della lega dà punti (Vittorie o Posizione) | §4.1 | — |
| Scontri diretti | chi organizza tocca «Prepara il calendario» (da 2 a 12 persone, poi le iscrizioni si chiudono); calendario all'italiana col metodo del cerchio: ognuno contro ognuno una volta, una partita a giornata, chi è dispari riposa una volta. Conta solo la partita a due del calendario, in qualsiasi giornata | 3 a chi vince, 1 a testa se pari, 0 a chi perde; a pari punti la classifica avulsa (punti negli incontri tra chi è pari), poi più vittorie, poi il nome | head-to-head della FPL, calendario del Fantacalcio (ricerca §2.12) |
| Eliminazione | «Prepara il tabellone» (da 2 a 32 persone): sorteggio con `crypto`, posti vuoti sparsi nel primo turno (chi li incontra passa senza giocare); conta solo la partita a due del tabellone; pari: si rigioca; chi esce dalla lega o viene tolto lascia passare l'avversario. La finale chiude la lega e chi la vince va nell'albo d'oro; a tempo scaduto senza finale non vince nessuno | niente punti: si dice chi passa il turno | tabellone del Fantacalcio (§2.12) |
| Arena a tempo | ogni partita tra persone della lega conta; la pagina mostra le prossime sfide tra vicini in classifica, non con chi si è appena incontrato. Dura al massimo 12 ore, come un appuntamento | 2 a chi vince, 1 a testa se pari, 0 a chi perde; niente punti doppi e niente «berserk» (sconsigliati in §2.3) | arene di Lichess (§2.3) |

Negli scontri e nell'eliminazione l'incontro è tra le due persone della lega: se al tavolo c'è anche il computer o un
ospite, vince chi delle due arriva più su (in Scala 40 in tre, secondo contro terzo). Scontri, eliminazione e arena vogliono una fine (non «Sempre aperta»). Annullare una partita (chi organizza) la toglie
anche dal calendario o dal tabellone; nel tabellone solo se il vincitore non ha già giocato la partita dopo. A fine
partita, nel tabellone, telefono e TV dicono «passa il turno», «esce dal tabellone», «pari: si rigioca», «vince il
tabellone». Nel salotto, negli scontri e nell'eliminazione, la riga «Conta» dice «solo la partita del calendario» o
«del tabellone».

## 5. Lega Tavolata (pubblica)

Regole costruite in `packages/leghe/src/pubblica.js` e `rating.js`, provate in `test/leghe/pubblica.test.mjs`:

- **Settimana** da lunedì a domenica, ora di Roma; **stagioni** di 13 settimane (4 l'anno; l'ultima di 14 negli anni con
  53 settimane); a fine stagione si riparte due divisioni più in basso, mai sotto la prima.
- **Gironi** di 20 persone della stessa divisione e di livello simile; si entra alla prima partita di lega della
  settimana.
- **Sette divisioni** con i metalli (scelta dell'utente del 06/12/2026, G13: «I nomi vanno bene, Diamante, come in molte
  app»), dalla più bassa: Legno, Ferro, Bronzo, Argento, Oro, Platino, **Diamante** in cima (`DIVISIONI` in
  `packages/leghe/src/pubblica.js`). Le pagine della Lega Tavolata non esistono ancora: non ci sono icone da cambiare.
  Salgono 8, 8, 6, 5, 4, 3, 0; scendono 0, 0, 0, 3, 3, 3, 3. Per salire servono 5 partite; chi è appena salito non
  scende; si scende di una divisione; nei gironi piccoli si scende in proporzione.
- **Punti**: contano le 10 partite migliori della settimana (al massimo 30 punti); con gli stessi avversari contano al
  massimo 2 partite a settimana.
- **Livello nascosto**: modello di Weng e Lin (2011), variante Plackett-Luce come OpenSkill, per gioco e formato; vale
  per partite a due, a coppie e a più giocatori. Si mostra una fascia (Principiante fino alla prima vittoria, poi
  Apprendista, Giocatore, Esperto, Campione, Maestro, con «?» finché l'incertezza è alta).

**Che cosa manca per accenderla**, in quest'ordine:

1. la piattaforma con l'account facoltativo (`infra/fondamenta`, aspetta il via dell'utente);
2. l'**abbinamento automatico** (una coda per gioco che forma i tavoli: oggi Tavolata non ce l'ha, si gioca solo con chi
   si invita);
3. il Durable Object del girone settimanale, che riceve i risultati dai tavoli abbinati, e lo storico delle stagioni nel
   database della piattaforma;
4. le pagine: il tuo girone, la tua divisione, la fascia per gioco, «Lascia la Lega», nome nascosto nelle classifiche.

## 6. Contro gli imbrogli

| Rischio | Leghe tra amici (oggi) | Lega Tavolata (quando c'è) |
|---|---|---|
| Risultati inventati | li scrive solo il tavolo, da Durable Object a Durable Object; nessun percorso pubblico | uguale |
| Stessa partita due volte | id unico, 400 id ricordati | id unico per partita |
| Partite a raffica | 20 al giorno per persona | 10 migliori a settimana, 2 con gli stessi avversari |
| Accordi tra amici | chi organizza arbitra (annulla, toglie) con storico visibile | contano solo partite con avversari scelti dal sistema |
| Partite contro il computer | non bastano: servono due persone della lega su lati diversi | non contano |
| Gioco in solitaria manomesso | il tavolo nel browser non può giocare per una lega | uguale |
| Identità | chiave del dispositivo (chi la copia diventa quella persona su quella lega: rischio accettato senza account) | account con email verificata |
| Abbandoni | il posto resta, gli altri aspettano (come oggi al tavolo) | ultimo posto e 0 punti, giocatore automatico, sospensioni brevi |

Non ancora fatto: un limite alle leghe create da uno stesso dispositivo o indirizzo (serve un contatore globale o il
limite di frequenza di Cloudflare: da fare con la piattaforma).

## 7. Verifiche

- L0: `test/leghe/*.test.mjs`, 30 prove (punti su partite vere, regole della lega tra amici, rating, divisioni,
  Durable Object, Worker, tavolo, giro completo nel server di sviluppo).
- L1: `tools/e2e/hub-leghe.mjs` (`npm run e2e:leghe`), due telefoni simulati a 412 e 360 px: crea, entra con il codice,
  «Gioca per la lega», briscola intera, punti a fine partita, classifica; controlla che nessuna pagina esca di lato e che
  non ci siano errori nella pagina.
- Dal 06/12/2026 (G13): `test/leghe/calendario.test.mjs` (date, fusi, limiti, finestra delle partite, leghe salvate
  prima, interruttore dell'account) e `formule.test.mjs` (calendario, tabellone, arena, metalli); `hub-leghe.mjs` crea
  con le date a 412 e 360 px, controlla «inizia …» a Roma e a New York, e gioca una lega per ogni formato nuovo fino a
  classifica, calendario, tabellone o sfide (una briscola vera al tavolo, le altre partite consegnate alla lega dal
  server come fa il tavolo).
- L2 (telefoni e TV dell'utente), L4 iPhone: **non verificato**. DA VERIFICARE SU IPHONE (in particolare i campi data e
  ora di Safari e dei browser delle TV col telecomando).
- Online (Cloudflare): il Durable Object «Lega» non è ancora stato pubblicato; la migrazione `v3` parte con il primo push
  sul ramo pubblicato.

## 8. Ricompense ed eventi (dalla ricerca §4.4): non costruiti

Coppa della lega e albo d'oro ci sono. Il resto (distintivi, tovaglie e dorsi guadagnati, torneo della domenica,
smazzata del giorno, obiettivo di gruppo, applauso al tavolo) richiede l'account o un pezzo nuovo: è nella proposta, da
scegliere con l'utente.

## 9. Decisioni per l'utente

Pagina privata con le schermate vere a 360 px e i disegni marcati come tali (05/12/2026):
https://claude.ai/artifact/Mr58dggNWmtgrv2R4JLkqo («Leghe: quattro scelte»). Le risposte vanno in `docs/DECISIONI.md`.
Proposte: D1 senza account, D2 sì alla piattaforma prima in prova, D3 i luoghi, D4 per ora solo la classifica a punti.


- **D1** Leghe tra amici senza account, anche per crearle (oggi così). La ricerca proponeva la creazione solo con
  l'account; senza la piattaforma non si potrebbe usare nulla. Alternativa: creare solo con l'account, entrare da ospiti.
- **D2** Lega Tavolata: dare il via alla piattaforma (`infra/fondamenta`) e all'abbinamento automatico.
- **D3** Nomi delle sette divisioni (proposta: Cortile, Piazza, Osteria, Circolo, Accademia, Palazzo, Maestri).
  **Scelto (06/12): metalli**, §5.
- **D4** Formati in più per le leghe tra amici (scontri diretti, eliminazione, arena a tempo): oggi solo classifica a
  punti, con i formati Vittorie e Posizione. **Scelto (06/12): aggiungi formati**, §4.5.
- **D1 scelto (06/12): senza account**, con l'interruttore spento per il futuro (§4.3). **D2 scelto: via alla
  piattaforma**, prima in prova (ramo `ci/piattaforma`).

## 10. Che cosa è cambiato il 06/12/2026 (ramo `ci/leghe2`)

- Durata come in un calendario (§4.1): campi giorno e ora, istanti nel server, ora di chi guarda nelle pagine, massimo
  92 giorni, «Sempre aperta» a parte, leghe vecchie com'erano.
- Giochi di Natale: la «serata» diventa «al massimo 12 ore».
- Formati: scontri diretti, eliminazione, arena a tempo (§4.5).
- Divisioni: i metalli (§5).
- Account: si crea ancora senza; interruttore `CREA_SOLO_CON_ACCOUNT` spento.
- Una lega che comincia fra molti giorni non si cancella prima di cominciare (`scadenzaDati`).
- Non verificato: telefoni veri, TV col telecomando, iPhone (DA VERIFICARE SU IPHONE). I nomi dei metalli non sono stati
  confrontati di nuovo con la pagina privata (non leggibile da questa sessione): vanno confermati dall'utente, in
  particolare «Legno» in fondo, che non è un metallo.
