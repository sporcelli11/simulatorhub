# Che cosa fa Desco davvero (per chi scrive i post)

Inventario delle funzioni che i contenuti social possono raccontare, ciascuna con il file che la dimostra. Scritto da SOC
il 19/12/2026 leggendo il codice del ramo `worktree-agent-a92df02abafdea006` (HEAD `05ee8fa`), le decisioni
(`docs/DECISIONI.md`), il diario (`docs/AGENT_HANDOFF.md`, passi 115-127) e il piano di lancio
(`docs/lancio/piano-di-lancio.md`).

Regola d'uso: **un testo che esce dice solo ciò che sta in questa pagina nella colonna «Si può dire»**. Ciò che sta
in «Non si dice» resta fuori anche se è vero in parte. Prima di ogni uscita si rilegge la sezione 1 (lo stato del sito
cambia: gli account stanno per accendersi).

Le prove sono «L0» quando le dice il codice e le prove automatiche, «L2» quando sono state viste su telefoni e TV veri
di Sergio. Nulla qui è provato su iPhone (L4).

## 1. Lo stato del sito oggi (19/12/2026 sera, HEAD `6501bca`)

Riscritto da SOC il 19/12/2026 sera leggendo il ramo `claude/zealous-cannon-z8icw1` (HEAD `6501bca`) e il diario fino
al passo 131. **Da stamattina è cambiata una cosa grossa: gli account sono accesi in produzione.** Le sezioni sotto
sono del mattino: dove dicono il contrario vale questa sezione (tabella «Che cosa cambia nelle sezioni sotto»).

| Fatto | Prova | Livello |
|---|---|---|
| Il sito è `desco.games`; `www.desco.games` rimanda lì. Il vecchio indirizzo provvisorio rimanda le pagine a `desco.games` e non va mai mostrato. | `wrangler.jsonc` (`INDIRIZZO_PUBBLICO`), `docs/AGENT_HANDOFF.md` passi 116 e 124 | L2 |
| Si lancia solo il sito, senza app negli store (G24). | `docs/DECISIONI.md` G24 | decisione |
| **Dal 19/12 gli account sono accesi in produzione** (`ACCOUNTS: accesi`, accesso su `https://desco.games`, Turnstile, email da `noreply@desco.games`). | `wrangler.jsonc`, `vars` di produzione; `docs/AGENT_HANDOFF.md` passo 130 (commit `6209320`) | L0; il percorso vero su telefoni veri **non è provato** (`docs/lancio/cosa-manca.md` 2.1, «Da fare») |
| **Chi apre un tavolo «Con gli amici» deve avere un account** (G26). Senza, il server risponde «serve un account» e il telefono apre il foglio con «Accedi» e «Registrati». `TAVOLI_APERTURA` non è impostato, quindi vale «account». | `services/table/src/apertura.js` (`decidiTavolo`, righe 29-30), commento in `wrangler.jsonc` riga 18; `apps/hub/src/net.js` (`serve-account`) | L0 |
| **Chi gioca contro il computer senza account** gioca subito: il server gli apre un tavolo da solo. | `apertura.js` (`solo: apertura === 'account' && !utente`), `apps/hub/src/main.js` (`createTableOnline('computer')`, e il tavolo in casa se la rete manca) | L0 |
| **Chi si siede al tavolo di un altro non ha bisogno dell'account**: codice, QR o link, poi nome e animale. Anche il giro di prova si fa senza account. | `apps/hub/src/conto.js` riga 291 («Per aprire un tavolo con gli amici serve un account. Per sederti al tavolo di un altro non serve.»), `apps/hub/src/termini.js` riga 29 | L0 |
| L'account si crea dai 14 anni; a Desco possono giocare tutti, a ogni età. | `apps/hub/src/termini.js` righe 32 e 36 | L0 |
| La conferma dell'email non ferma niente: si aprono tavoli subito. Le partite entrano nelle statistiche dell'account solo con l'email confermata; un account che non conferma entro 7 giorni si cancella. | `CLAUDE.md` (account), `apps/hub/src/conto.js` (`TESTI_ACCOUNT`) | L0 |
| In alto nella Home c'è un'icona sola: «Accedi» o, da dentro, «Profilo». Toccando l'animale nel profilo si apre «Il tuo animale». | `apps/hub/src/menu.js` (`tondoProfilo`), commit `6501bca`; diario passo 128 | L0 |
| **La TV con il browser si collega con un codice.** Sulla TV si apre `desco.games` e si tocca «Usa questo schermo come TV» (il pulsante non compare sotto i 600 pixel). La TV mostra «Collega questa TV», un codice di 4 lettere valido 10 minuti, un QR e «Hai il codice del tavolo?». | `apps/hub/src/abbina.js` (righe 3, 141, 149), `apps/hub/src/menu.js`, `apps/hub/src/main.js` (`#/abbina` con gli account accesi) | L0 e L1 (`tools/e2e/hub-account-vero.mjs`, con una TV Samsung simulata); **non provato su una TV vera con gli account accesi** |
| Sul telefono di chi ha aperto il tavolo, «Collega la TV» chiede «Scrivi il codice della TV» e ricorda «Sulla TV apri desco.games e tocca «Usa questo schermo come TV».»; sotto c'è il link «Chromecast o AirPlay». | `apps/hub/src/menu-tavolo.js` (`collegaTvHTML`, righe 86-92) | L0, L1 |
| Il ricevitore Chromecast **non risulta pubblicato**: nel diario fino al passo 131 non c'è, e in `cosa-manca.md` la pubblicazione è ancora un compito di Sergio (1.2). Non si promette. | `apps/hub/src/cast.js` (`CAST_APP_ID` 6FCB88E9), `docs/lancio/cosa-manca.md` 1.2 | non pubblicato |
| Cloudflare Web Analytics risulta acceso sul dominio (pagine viste, provenienza, dispositivo; senza cookie). Se conta davvero non l'ho visto. | `docs/lancio/cosa-manca.md` 1.3, diario passo 131; `apps/public/_headers` (CSP in sola segnalazione) | da controllare nel pannello |
| I contatori di Desco per campagna (visite, tavoli, partite cominciate e finite, registrazioni, conferme) e gli indirizzi brevi `desco.games/ig`, `/tt`, `/fb`, `/yt` li sta scrivendo il coordinatore: **non sono pubblicati**. | Cartella di lavoro del 19/12 sera: `services/api/src/statistiche.js`, `services/signal/src/worker.js` (`INDIRIZZI_BREVI`), `apps/public/presto.js` | non pubblicato |
| Nella pagina del sito mancano l'immagine per l'anteprima dei link (`og:image`) e l'indirizzo canonico: su WhatsApp il link esce senza immagine. | `apps/hub/index.html` | L0 |

**Il percorso vero per giocare insieme con la TV, oggi** (L0 e L1, da provare su dispositivi veri prima di
scriverlo in un post):

1. Sul telefono scegli il gioco e tocchi «Con gli amici». Se non sei dentro, «Accedi» o «Registrati».
2. Sulla TV o sul computer collegato alla TV apri `desco.games` e tocchi «Usa questo schermo come TV»: compare il
   codice.
3. Sul tuo telefono tocchi «Collega la TV» e scrivi il codice.
4. Gli altri inquadrano il QR sulla TV, scrivono il nome, scelgono l'animale e si siedono.
5. Il capotavola tocca «Via!».

**Conseguenza per i testi.**

- «Senza account» si scrive solo per **chi gioca contro il computer**, per **chi si siede al tavolo di un altro** e per
  il giro di prova. Per chi apre il tavolo con gli amici si scrive, in una riga: «Per aprire il tavolo con gli amici
  serve un account, per sedersi bastano un nome e un animale.»
- «Non ti registri» e «non serve un account», detti a tutti, **non sono più veri**: valgono come errore anche nei testi
  già scritti (`consegne/social/testi-primi-post.md`, `apertura-canali.md`, `strategia-instagram.md` §8 cartello 5,
  `consegne/marketing/posizionamento.md` §1 e §4).
- I passi con il codice della TV si scrivono **solo dopo** che Sergio li ha fatti su una TV vera con gli account
  accesi.
- Niente Chromecast, niente iPhone, niente AirPlay, niente gioco fra reti diverse: come prima.
- I giorni del lancio e i testi pronti sono in `docs/campagna/social/lancio-20-12.md`.

**Che cosa cambia nelle sezioni sotto** (scritte stamattina con gli account spenti; non le riscrivo qui, vale questa
tabella):

| Sezione | Che cosa dice | Che cosa è vero oggi |
|---|---|---|
| §3 «Oggi, con gli account spenti» | La TV apre il tavolo e mostra «Siediti al tavolo»; chiunque apre un tavolo | Con gli account accesi la TV con il browser mostra «Collega questa TV» e il codice; il tavolo lo apre dal telefono chi ha l'account (percorso qui sopra). Il percorso del mattino era stato provato da Sergio il 14/12 e il 18/12; quello di oggi **no** |
| §3 «Dal telefono verso la TV» | L'abbinamento con il codice «esiste solo con gli account accesi» | Adesso esiste in produzione (L0, L1). Chromecast e AirPlay restano non pubblicati o non provati |
| §5, ultima riga | «Se qualcuno si scollega, dopo 60 secondi il computer gioca al suo posto» | È un'**opzione del tavolo, spenta all'inizio**: in «Se qualcuno si scollega» è scelto «Aspettiamo»; il capotavola può scegliere «Dopo un minuto gioca il computer», e solo allora il computer gioca al posto di chi manca. Si dice così, o non si dice. Prova: `services/table/src/table.js` (righe 62-64, `table.sostituto`), `apps/hub/src/regole.js` (righe 130-136) |
| §10 «L'ospite dà solo un nome e sceglie un animale» | Vale per tutti | Vale per l'ospite. Chi si registra compila il modulo dell'account (nome, cognome, data di nascita, sesso, nazionalità, città, email, password, consensi; G27) |
| §11 «L'account (quando sarà acceso)» | Spento in produzione, non si nomina | **È acceso.** Nei post si nomina in una riga sola, come sopra, senza promettere niente su ciò che dà (classifiche, Descoin e leghe con l'account restano spente o «in arrivo») |
| §13, prima riga | L'abbinamento c'è solo con gli account accesi | L'abbinamento c'è; «colleghi la TV dal telefono» resta da non scrivere finché il percorso non è provato su una TV vera. «Trasmetti con Chromecast» resta vietato |
| §13, riga «Senza account» | Già giusta | Resta |
| §14 «Verificato» | «account spenti in produzione, apertura libera dei tavoli» | Superato: account accesi, apertura con l'account (L0). «Sostituzione dopo 60 secondi» va letta come opzione spenta all'inizio |
| §14 «Non verificato» | Manca il percorso con gli account | Si aggiungono: registrazione con Turnstile ed email di conferma su telefoni veri, apertura del tavolo con l'account, abbinamento della TV con il codice su una TV vera, ospite che entra con il QR, Desco dentro il browser di Instagram e di TikTok, Web Analytics e contatori di Desco |

## 2. Che cos'è e dove si apre

| Si può dire | Prova |
|---|---|
| Desco porta nel browser i giochi di carte e da tavolo della tradizione italiana. | `games/catalog.js`, `CLAUDE.md` |
| Si apre dal browser: non si installa niente. | G24; nessuna app negli store |
| Il motto è «Il tuo tavolo da gioco.» | `apps/hub/src/menu.js` (`MOTTO`) |
| La TV o il computer è il tavolo che vedono tutti; il telefono di ognuno tiene le sue carte. | `apps/hub/src/conto.js` (`schermoTV`), `apps/hub/src/tv-salotto.js`, `CLAUDE.md` (informazioni private) |
| Le carte di ognuno restano sul suo telefono: la TV non mostra mai la mano di nessuno. | Regola di architettura in `CLAUDE.md`; ogni gioco ha prove che cercano le carte altrui nella vista (`test/games/*.test.mjs`) |
| Contro il computer si gioca anche senza rete, una volta aperto il sito. | `apps/hub/src/main.js` (tavolo in casa, `CODICE_CASA`) |

## 3. Come si entra e come si comincia

### Oggi, con gli account spenti (provato da Sergio su una TV con il browser il 14/12, e di nuovo su `desco.games` il 18/12)

1. Sulla TV con il browser, o sul computer collegato alla TV, si apre `desco.games` e si tocca «Usa questo schermo
   come TV». Il pulsante non compare sui telefoni (sotto i 600 pixel). Prova: `apps/hub/src/menu.js`,
   `apps/hub/src/menu.css`, `apps/hub/src/main.js` (`openTable` con `schermo`).
2. La TV mostra «Siediti al tavolo», il codice QR, il codice di cinque lettere e i passi: inquadra il QR oppure apri
   `desco.games` e scrivi il codice, scrivi il tuo nome, poi chi ha aperto dà il via. Prova:
   `apps/hub/src/tv-salotto.js`.
3. Dal telefono si inquadra il QR o si scrive il codice in «Hai un codice?» e si tocca «Entra». Prova:
   `apps/hub/src/menu.js` (`moduloCodice`).
4. «Come ti chiami?», il nome e l'animale, «Siediti». Prova: `apps/hub/src/salotto.js`.
5. Il capotavola sceglie il gioco e le regole, poi tocca «Via!»; gli altri toccano «Sono pronto». Prova:
   `apps/hub/src/salotto.js` (`lobbyHTML`).

### Dal telefono verso la TV: oggi non sempre

Sergio il 17/12 ha indicato che «si parte sempre dal telefono». Nel codice oggi:

| Strada | Stato | Prova |
|---|---|---|
| Telefono Android con Chrome → «Collega la TV» → Chromecast | Funziona solo dopo la pubblicazione del ricevitore Cast (piano di lancio §3, A3). **Non pubblicato.** | `apps/hub/src/cast.js` (`CAST_APP_ID`), `docs/lancio/piano-di-lancio.md` |
| Computer con Chrome → Trasmetti → Chromecast (Presentation API) | Nel codice funziona con qualsiasi pagina; provato solo con una TV finta | `apps/hub/src/cast.js`, piano di lancio |
| Telefono → «Collega la TV» → «Scrivi il codice della TV» (abbinamento) | Esiste solo con **gli account accesi** | `apps/hub/src/abbina.js`, `apps/hub/src/salotto.js` |
| iPhone o Mac → AirPlay, «Duplica schermo» | Il codice lo propone, **non provato** | `apps/hub/src/cast.js`, `apps/hub/src/menu.js` (domanda sull'iPhone) |

Quindi oggi un post non può dire «colleghi la TV dal telefono» come se valesse per tutti. Vedi la domanda 1 in
`strategia-instagram.md`.

### Invitare

| Si può dire | Prova |
|---|---|
| Chi è nella stanza entra con il QR o con il codice di cinque lettere. | `apps/hub/src/menu-tavolo.js` (`invitaHTML`, «Chi è qui») |
| Chi è lontano riceve un link: «Manda il link» prepara il messaggio con il link e il codice. | `apps/hub/src/menu-tavolo.js` («Chi è lontano») |
| Ogni posto vuoto ha «Invita» e «Computer»: si riempie con una persona o con il computer. | `apps/hub/src/salotto.js` |
| Nomi pronti con un tocco: Nonna, Nonno, Mamma, Papà, Zia, Zio, Ospite. | `apps/hub/src/salotto.js` (`NOMI_PRONTI`) |
| 24 animali fra cui scegliere la pedina. | `packages/giocatore/src/animali.js` |
| Nei giochi a coppie, «Scambia» cambia i compagni prima del via. | `apps/hub/src/salotto.js` |

## 4. La TV (il tavolo)

| Si può dire | Prova |
|---|---|
| Sulla TV si vedono il tavolo, le carte giocate, i punti e a chi tocca. | `apps/hub/src/conto.js`, la regia di ogni gioco (`games/*/ui.js`) |
| Tocchi una carta sul telefono e la TV la mette in tavola davanti a tutti. | regia sulla TV, `docs/gaming-hub/redesign/13-movimento-e-feedback.md` §12 |
| Le reazioni dei telefoni compaiono sulla TV, se il capotavola le lascia accese. | `packages/giocatore/src/reazioni.js`, menu ⋯ «Reazioni sulla TV» |
| La TV non mostra mai le pagine per entrare nell'account. | `CLAUDE.md` (G27) |

## 5. Il telefono (la mano)

| Si può dire | Prova |
|---|---|
| Sul telefono vedi solo le tue carte e le mosse che puoi fare. | `CLAUDE.md` («L'interfaccia non applica regole»), `apps/hub/src/partita.js` |
| Tocchi la carta per giocarla; si può chiedere la conferma con due tocchi («Conferma la carta»). | menu ⋯, `apps/hub/src/menu-tavolo.js` |
| Vibra quando tocca a te (si può spegnere). | menu ⋯ «Vibra al tuo turno» |
| Suoni: spenti all'inizio, si accendono dal menu. | `apps/hub/src/store.js` |
| «Schermo intero» su telefoni e tablet che lo permettono (non su iPhone). | `apps/hub/src/schermo-intero.js` |
| «Il tuo mazzo»: Napoletano, Moderno (il seme è grande e il numero si vede bene), Francese, con il numero nell'angolo se lo vuoi. | `apps/hub/src/cards.js` (`DECKS`) |
| Il «codice del posto» (quattro cifre) riapre il tuo posto da un altro telefono. | menu ⋯, `apps/hub/src/menu-tavolo.js` |
| Se qualcuno si scollega, dopo 60 secondi il computer gioca al suo posto e il posto resta suo. | `services/table/src/table.js` (`sostitutoMs`) |

## 6. I giochi (28, tutti giocabili)

Prova: `games/index.js`, `games/catalog.js` (tutti con `stato: 'gioca'`), `games/prove.js` (28 giri di prova).

| Scaffale | Gioco | Giocatori | Contro il computer |
|---|---|---|---|
| Classici | Briscola | 2, 3, 4 | sì |
| Classici | Scopa | 2, 3, 4 | sì |
| Classici | Burraco | 2 o 4 | sì |
| Classici | Scala 40 | 2-6 | sì |
| Classici | Tressette | 2 o 4 | sì |
| Classici | Scopone | 4 | sì |
| Classici | Rubamazzo | 2-4 | sì |
| Classici | Ramino | 2-6 | sì |
| Classici | Briscola chiamata | 5 | sì |
| Classici | Cirulla | 2, 3, 4 | sì |
| Classici | Scopa a 15 | 2, 3, 4 | sì |
| Classici | Traversone | 3-8 | sì |
| Classici | Solitario | 1 | da solo |
| Natale | Tombola | 2-30 | sì |
| Natale | Cucù | 3-20 | sì |
| Natale | Sette e mezzo | 2-12 | sì (**fuori dai post**, vedi §13) |
| Natale | Mercante in fiera | 3-20 | no (**fuori dai post**) |
| Natale | Asino | 2-8 | sì |
| Natale | Trentuno | 2-8 | sì |
| Natale | Gioco dell'oca | 2-8 | sì |
| Natale | Quiz delle feste | 2-30 | sì |
| Natale | Nomi cose città | 2-20 | no |
| Natale | Mimi | 4-20 | no |
| Da tavolo | Dama | 2 | sì |
| Da tavolo | Scacchi | 2 | sì |
| Da tavolo | Domino | 2-4 | sì |
| Da tavolo | Backgammon | 2 | sì |
| Da tavolo | Diecimila | 2-8 | sì |

| Si può dire | Prova |
|---|---|
| 28 giochi: carte italiane, giochi delle feste, giochi da tavolo. | come sopra |
| Si gioca da 1 a 30 persone (dal Solitario alla Tombola). | `games/catalog.js` |
| Ogni gioco ha «Come si gioca», «Tutte le regole» e «Fai un giro di prova». | `apps/hub/src/regole.js` (`provaInvitoHTML`), `apps/hub/src/prova.js`, `games/prove.js` |
| Le regole sono quelle della tradizione; le varianti di casa si scelgono prima del «Via!» (per esempio nella Scopa «Re bello», «Napola», a quanti punti si arriva). | `CLAUDE.md` (regole tradizionali), `options` di `games/*/rules.js`, righe «Regole» in `apps/hub/src/salotto.js` |
| Le carte le dà il tavolo e i punti li conta il tavolo. | motori in `games/*/rules.js` |
| Le carte sono disegnate da Desco, napoletane e francesi. | `apps/hub/src/cards.js`, `CLAUDE.md` (niente mazzi in commercio) |
| Filtri: Tutti, Natale, In due, In tanti, Veloci. | `apps/hub/src/menu.js` |
| Lo scaffale di Natale c'è tutto l'anno; dal 1/12 al 6/1 cambiano solo gli addobbi. | `apps/hub/src/menu.js` (`stagioneFeste` cambia solo la decorazione) |

Nota per il calendario: lo scaffale di Natale resta nel sito, ma **nei post i giochi delle feste escono solo fino al
6 gennaio** (indicazione del compito).

## 7. Tre modi di giocare

| Modo | Si può dire | Condizione | Prova |
|---|---|---|---|
| Insieme, nella stessa stanza | TV o computer come tavolo, un telefono a testa. | Provato da Sergio con il browser di una TV e il suo telefono Android (14/12 e 18/12, L2) | `docs/lancio/piano-di-lancio.md` (tabella dei modi e §2 punto 2) |
| A distanza | Chi è lontano entra con il link; per parlarsi serve una videochiamata a parte. | **Non provato fra reti diverse** (prova C5 di PRD). Fino alla prova: non si pubblica. | `apps/hub/src/menu-tavolo.js`; piano di lancio |
| Da solo | Contro il computer, a tre livelli: Facile («Sbaglia spesso.»), Normale («Gioca bene.»), Bravo («Tiene a mente le carte già uscite.»). | Funziona anche senza rete | `apps/hub/src/menu.js` (livelli), `apps/hub/src/main.js` |

## 8. Come si tiene la partita

| Si può dire | Prova |
|---|---|
| Il capotavola sceglie il gioco e le regole e dà il via. | `apps/hub/src/salotto.js`, `services/table/src/table.js` (`capoOf`) |
| Ritmo «Normale» o «Calmo»: con il ritmo calmo il computer aspetta il doppio, e prese e annunci restano in vista più a lungo. | `apps/hub/src/regole.js` (`RITMO_NOTA`) |
| Tempo per mossa: «Senza fretta», 30 secondi o 1 minuto; se il tempo finisce il computer fa quella mossa. | `apps/hub/src/regole.js` (`TEMPO_NOMI`) |
| A fine partita: «Ancora una» o «Cambia gioco». | `apps/hub/src/partita.js` |
| «Interrompi la partita» dal menu. | menu ⋯ |
| «Controlla la partita»: a partita finita tutti vedono il mazzo sigillato e possono verificare che le carte non sono state cambiate. | `apps/hub/src/controlla.js`, `packages/engine/src/sigillo.js` (G13) |

## 9. Stare insieme (le funzioni «social»)

| Si può dire | Prova |
|---|---|
| Sei reazioni (Applauso, Risata, Sorpresa, Ci penso, Cuore, Forza) e sei frasi pronte («Bella giocata!», «Ancora una?», «Che fortuna!», «Un attimo!», «Grazie!», «Ciao a tutti!»). Niente chat libera. | `packages/giocatore/src/reazioni.js` |
| Tovaglia verde o di Natale (quella di Natale solo dal 1/12 al 6/1). | `packages/giocatore/src/tovaglie.js` |
| **Leghe tra amici**: senza account, fino a 50 persone, con quattro formule (Classifica a punti, Scontri diretti, Eliminazione, Arena a tempo), con le date o «Sempre aperta», e l'albo d'oro. Si gioca per la lega dal tavolo. | `apps/hub/src/leghe.js`, `packages/leghe/src/*` |
| **Il cammino**: livello e traguardi; resta sul tuo telefono e non va in nessuna classifica. | `apps/hub/src/cammino.js` |

Nelle leghe e nel cammino non si parla mai di premi, monete o denaro, nemmeno per negarlo (skill `scrittura-desco`).

## 10. Fiducia

| Si può dire | Prova |
|---|---|
| Le tue carte le vedi solo tu. | architettura in `CLAUDE.md`, prove dei giochi |
| Il telefono ti propone solo le mosse valide: le regole le controlla il tavolo. | `CLAUDE.md` («L'interfaccia non applica regole») |
| A partita finita puoi controllare il mazzo sigillato. | G13, `apps/hub/src/controlla.js` |
| L'ospite dà solo un nome e sceglie un animale. | `CLAUDE.md`, `apps/hub/src/salotto.js` |
| Nei giochi con la posta si usano gettoni di gioco che nascono e finiscono con la partita. | `CLAUDE.md` |

## 11. L'account (quando sarà acceso)

Esiste nel codice (G27): «Accedi» con email e password, «Registrati» in un modulo, «Password dimenticata?», conferma
dell'email, «Profilo»; dai 14 anni; facoltativo per giocare, necessario per aprire un tavolo con gli amici (G26). In
produzione oggi è spento. **Nei post non si nomina finché non è acceso**, e allora si dice in una riga sola, senza
promettere niente su ciò che dà (classifiche e Descoin restano spenti).

Il coordinatore sta cambiando la barra in alto della Home (un'unica icona del profilo che porta alla pagina
d'accesso): le schermate della Home si rifanno dopo quel cambio.

## 12. Spento o in arrivo: non si nomina

| Cosa | Perché | Prova |
|---|---|---|
| Classifiche | Spente (G14 «Poi») | `docs/DECISIONI.md` G14 |
| Descoin, negozio, abbonamenti | Spenti; la monetizzazione è nella visione ma non è accesa (G19) | `docs/gaming-hub/08-monetizzazione.md` |
| Sfida del giorno | Spenta | G14 |
| Lega Desco | Nel sito c'è scritto «in arrivo con l'account» | `apps/hub/src/leghe.js` |
| Avatar del profilo | Sergio: «sarà possibile installarlo solo successivamente» | indicazione del 19/12 al coordinatore |

## 13. Non si dice (con il motivo)

| Frase da non scrivere | Motivo |
|---|---|
| «Colleghi la TV dal telefono», «Trasmetti con Chromecast» | Il ricevitore Cast non è pubblicato; l'abbinamento c'è solo con gli account accesi (A6 in `consegne/legale/controllo-materiali.md`). |
| «Funziona con iPhone», «con AirPlay» | Mai provato su iPhone (L4). La domanda frequente nell'app lo dice, ma resta da verificare: PRD dovrebbe ammorbidirla. |
| «Funziona su ogni TV», «su qualsiasi smart TV» | Provato su una sola TV con il browser; serve una TV con il browser o un computer collegato. |
| «Gioca con chi vuoi, ovunque sia» senza condizioni | Il gioco fra reti diverse non è provato (C5). |
| «Vi sentite», «parlate fra voi» | Desco non ha voce né chat: per parlarsi serve una videochiamata a parte. |
| «La TV legge i numeri della tombola» | La voce sulle TV vere non è provata. |
| «Senza account» come regola per tutti | Con gli account accesi chi apre un tavolo con gli amici deve averlo (G26). |
| «Classifiche», «Descoin», «Sfida del giorno», «Lega Desco», «premi» | Spenti o vietati. |
| «Nessuno può sbirciare» | Lo schermo del telefono resta uno schermo: si dice «Le tue carte le vedi solo tu». |
| «Scarica l'app», «installa» | Si lancia solo il sito: «apri il sito». |
| «Gratis per sempre», «senza pubblicità», «niente acquisti» | G19. Sul prezzo vale solo la frase approvata da LEG e da Sergio. |
| «soldi», «scommessa», «vincita» (anche negati) | Limite di legge e regola del progetto: si dice «gettoni di gioco». |
| «Il primo», «l'unico», «il migliore» | Non verificabile (posizionamento di MKT). |
| «Piattaforma», «hub», «multiplayer», «second screen», «esperienza» | Parole da evitare (posizionamento, skill). |
| Sette e mezzo e Mercante in fiera nominati o mostrati | Fuori dalle inserzioni (B2) e, per prudenza, dai post. |
| «Tombola» come nome di un prodotto | Solo come nome comune del gioco (B3). |
| Nonna Ada, Zio Pino, Lella, Tonino, Rosa, Gigi come persone | Sono i giocatori del computer. |
| Il vecchio indirizzo provvisorio | Mai, nemmeno dentro una schermata (F1). |

## 14. Verificato e non verificato

**Verificato nel codice il 19/12/2026 (L0)**: numero dei giochi e dei giocatori, i 28 giri di prova, livelli del
computer, reazioni e frasi, 24 animali, nomi pronti, leghe (formule e limite di 50), mazzi, opzioni del tavolo,
sostituzione dopo 60 secondi, account spenti in produzione, apertura libera dei tavoli con gli account spenti,
«Usa questo schermo come TV» nascosto sotto i 600 pixel, lo scaffale di Natale sempre visibile.

**Verificato da Sergio su dispositivi veri (L2)**: il tavolo sulla TV con il browser («si vede bene», 14/12) e TV e
telefono seduti allo stesso tavolo su `desco.games` (18/12), con il suo telefono Android; `desco.games` attivo e i
rimandi dal vecchio indirizzo (passi 116 e 124). Nessun altro telefono vero è stato provato (piano di lancio, §C).

**Non verificato**: iPhone e AirPlay; Chromecast dal telefono (ricevitore non pubblicato); gioco fra reti diverse;
voce della TV; TV diverse da quella provata; altri telefoni oltre all'Android di Sergio; Chromecast da Chrome sul
computer (provato solo con una TV finta); quanto regge il piano gratuito di Cloudflare con molte partite
(problema aperto in bacheca del 17/12); la nuova barra della Home con l'icona del profilo.

Le funzioni dell'audit vecchio in `docs/campagna/pagina/index.html` (array `AUDIT` e `NON`) sono state ricontrollate:
quello che resta vero è qui sopra; le schermate in `docs/campagna/pagina/img/` sono del 15/12 e vanno rifatte su
`desco.games` con `tools/campagna/schermate.mjs`.
