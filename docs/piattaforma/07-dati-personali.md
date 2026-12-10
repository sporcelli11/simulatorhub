# Piattaforma online · 07 · Dati personali

Stato: D7, 04/12/2026, ramo `infra/fondamenta`. Quali dati personali tratta la piattaforma, perché, dove e per quanto
tempo; come si esercitano i diritti; chi tratta i dati per noi; che cosa resta da fare. **Non è un parere legale**:
è la base tecnica per l'informativa e il registro dei trattamenti, che vanno scritti o rivisti da un legale prima di
accendere gli account (decisione dell'utente G10). Fonti normative in `ricerca-2026-12-04.md` §7.

## 1. Principi

- **Si gioca senza account**, a qualunque età: l'ospite dà solo il nome scelto per il tavolo, che resta nel tavolo e
  non va nel database. Nessuna riga nel database per gli ospiti.
- **L'account è facoltativo, dai 14 anni** (art. 2-quinquies del Codice privacy; G10). Si registra solo la
  dichiarazione «ho almeno 14 anni», **mai la data di nascita**.
- **Dati minimi**: email, nome utente, nome visibile al tavolo, statistiche, consensi. Niente telefono, indirizzo,
  foto, data di nascita. Dei provider (Google, Apple) solo l'identificativo, l'email e il nome di battesimo; **nessun
  token salvato**.
- **IP mai in chiaro** nel database: niente IP nelle sessioni; negli eventi di sicurezza solo un'impronta con chiave
  della rete ridotta (/24 per IPv4, /48 per IPv6), che serve a riconoscere una raffica dalla stessa rete, non a sapere
  chi è.
- **Conservazione limitata**: una pulizia ogni giorno cancella ciò che non serve più (§3).
- **Mai denaro**: nessun dato di pagamento.

## 2. Che cosa teniamo, perché, per quanto

Base giuridica: **proposta da verificare con il legale** (l'account come servizio chiesto dall'utente, art. 6.1.b;
sicurezza come interesse legittimo, art. 6.1.f).

| Dati | Dove | Perché | Per quanto |
|---|---|---|---|
| Email, email confermata sì/no, nome utente, nome (facoltativo; dal provider solo il nome di battesimo), date di creazione e modifica | `users` | entrare, mandare i codici, riconoscere l'account | finché l'account esiste. Mai confermato: **1 giorno**. Senza consensi: **7 giorni** |
| Modi di entrare: identificativo del provider; per la password solo l'impronta scrypt | `auth_accounts` | entrare | finché l'account esiste (o finché si stacca quel modo) |
| Sessioni: token, scadenza, user agent del browser (per l'elenco «dove sei entrato»), **nessun IP** | `sessions` | restare entrati | 30 giorni dall'ultimo rinnovo; le scadute si cancellano ogni giorno |
| Codici via email (impronta; per il cambio dell'email anche il nuovo indirizzo), stati del giro con Google e Apple | `verifications` | confermare l'email, entrare, nuova password, cambiare l'email | 10 minuti; cancellati ogni giorno e con l'account |
| Nome al tavolo, avatar (da una lista), lingua, preferenze | `profiles` | mostrarli al tavolo e nel profilo | finché l'account esiste |
| Consensi: tipo (informativa, termini, età), versione del testo, data, eventuale ritiro | `consents` | dimostrare che sono stati dati | finché l'account esiste |
| Ruoli (moderatore, amministratore) | `user_roles` | permessi | finché l'account esiste |
| Partite finite: gioco, varianti, mosse, durata (nessun dato personale) e per ogni posto utente/ospite/computer, esito, punti | `matches`, `match_players` | statistiche e, in futuro, classifiche | le partite restano; alla cancellazione dell'account il suo posto diventa **anonimo** |
| Statistiche per gioco | `user_game_stats` | profilo | finché l'account esiste |
| Cammino dell'account: punti, livello, Descoin (movimenti con motivo e data), traguardi, sfide del giorno fatte | `user_progress`, `descoin_ledger`, `user_achievements`, `daily_challenges` | livello, Descoin, traguardi, classifica della sfida (G14) | finché l'account esiste |
| Diritti sui prodotti riservati: quale prodotto, da dove viene il diritto, da quando e fino a quando (oggi nessuno: tutto è libero) | `entitlements` (i prodotti stanno in `products`, senza dati personali) | sapere che cosa l'account può usare (G19) | finché l'account esiste; nell'esportazione dei dati |
| Ospiti in classifica: codice anonimo (impronta della chiave del telefono), nome e animale scelti, ultima partita | `guest_players` (+ `match_players.guest_id`) | classifiche fra persone (G14) | **12 mesi** senza giocare; se l'ospite crea l'account le sue partite passano all'account e la riga si cancella |
| Eventi di sicurezza: tipo (registrazione, blocco, collegamento, password cambiata, cancellazione…), utente, impronta della rete, dettagli brevi | `security_events` | sicurezza degli account | **90 giorni**; alla cancellazione dell'account restano senza utente |
| Tentativi di accesso sbagliati: impronta con chiave dell'email o del nome utente, numero, blocco | `login_throttle` | fermare chi prova le password | **1 giorno** dopo l'ultimo; cancellati con l'account |
| Account cancellati: impronta HMAC con chiave dell'id, contrassegno della chiave, data | `deletion_log` | non far tornare gli account cancellati se si ripristina un backup (§4) | **35 giorni** |
| Tutto quanto sopra, cifrato | backup in Cloudflare R2 (UE) | ripristino in caso di guasto | **30 giorni** |
| Registro del Worker: eventi tecnici **senza** email, password, token, cookie, IP (oscurati); Cloudflare aggiunge i dati della richiesta (§6) | Workers Logs | capire gli errori | al più 7 giorni (Cloudflare) |
| Stato del tavolo: nomi scelti per il tavolo, impronte delle chiavi degli ospiti, per gli utenti id e impronta della sessione | Durable Object del tavolo | giocare | si cancella **6 ore** dopo l'ultimo collegamento |
| Nel browser: cookie di sessione (`HttpOnly`), chiave dell'ospite e preferenze di gioco (`localStorage`) | telefono o computer | restare entrati, ritrovare il posto | il cookie 30 giorni; il resto finché l'utente non lo cancella |

Codice: `services/db/migrations/` (tabelle e commenti), `services/db/src/pulizia.js` (tempi di conservazione),
`services/api/src/ip.js` (impronte degli IP), `services/api/src/registro.js` (che cosa si oscura nel registro).

## 3. Pulizia di ogni giorno

`npm run db:pulizia`, lanciata ogni notte da `.github/workflows/database.yml` (spenta finché la variabile
`PULIZIA_ATTIVA` non vale `si`: si accende **prima** degli account, `09-passi-dell-utente.md`). Cancella: account mai
confermati dopo 1 giorno (o subito, se il titolare dell'indirizzo lo usa per il suo account con il cambio dell'email:
`05-sicurezza.md` §5), account senza consensi dopo 7, sessioni e codici scaduti, tentativi di accesso dopo 1
giorno, eventi di sicurezza dopo 90 giorni, registro delle cancellazioni dopo 35 giorni. L'email di conferma promette
«senza codice l'account si cancella da solo dopo un giorno»: la promessa vale solo con la pulizia accesa.

## 4. Diritti dell'utente

| Diritto | Come | Stato |
|---|---|---|
| Accesso e portabilità (art. 15, 20) | «Scarica i miei dati»: `GET /api/io/dati`, un file JSON con utente, modi di entrare, sessioni, profilo, consensi, ruoli, statistiche, partite, eventi di sicurezza | fatto (API); manca la schermata |
| Rettifica (art. 16) | nome al tavolo, avatar, lingua, preferenze: `PATCH /api/io/profilo`; password: `change-password`; **email**: `request-email-change` e `change-email`, con il codice al nuovo indirizzo e l'avviso al vecchio | fatto (API); manca la schermata |
| Cancellazione (art. 17) | «Cancella il mio account»: `DELETE /api/io` (sessione di meno di 10 minuti e la parola CANCELLA) | fatto (API); manca la schermata |
| Ritiro del consenso | i consensi registrati sono la presa visione dell'informativa, i termini e la dichiarazione dell'età, che servono per avere l'account: si «ritirano» cancellando l'account | da confermare con il legale |
| Opposizione, limitazione | per ora con una richiesta al contatto (§6) | da organizzare |

**Che cosa fa la cancellazione**, in una transazione: via l'utente e in cascata sessioni, modi di entrare, profilo,
consensi, ruoli, statistiche, tentativi di accesso, codici in sospeso; i suoi posti nelle partite restano **anonimi**
(le partite degli altri non cambiano); gli eventi di sicurezza restano senza utente e se ne vanno entro 90 giorni.
Resta solo una riga nel **registro delle cancellazioni** con l'impronta con chiave dell'id (senza la chiave non dice
di chi è) e la data, per 35 giorni.

**Cancellazione e backup.** I dati cancellati restano nei backup cifrati finché i backup scadono (**30 giorni**): va
detto nell'informativa. Ma **non tornano in uso**: se si ripristina un backup, gli account cancellati dopo quel backup
si cancellano di nuovo nella stessa transazione del ripristino, leggendo il registro delle cancellazioni dal database
in uso; con una chiave sbagliata il ripristino si rifiuta (`06-ambienti-e-rilascio.md` §7.3, prova in
`test/db/backup.db-test.mjs`). Rischio residuo: se il database in uso è perso del tutto e anche il ripristino di Neon
non riesce, le cancellazioni delle ultime ore (meno di 24) possono tornare e vanno rifatte a mano dalle richieste
ricevute (`05-sicurezza.md` §10). Gli account tolti dalla pulizia (mai confermati, senza consensi) e quelli mai
confermati tolti dal cambio dell'email non sono nel registro: se un ripristino li riporta, la pulizia del giorno dopo
li toglie di nuovo.

## 5. Chi tratta i dati per noi (art. 28)

Con ognuno serve il contratto di trattamento (DPA). Da elencare nell'informativa e nel registro dei trattamenti.

| Fornitore | Che cosa fa | Quali dati | Dove |
|---|---|---|---|
| **Cloudflare** | Worker, Durable Object, Hyperdrive, R2 (backup), Email Service, Turnstile, Workers Logs | tutto ciò che passa dal sito; le email con i codici; per Turnstile i segnali del browser | rete mondiale; R2 con giurisdizione UE; Durable Object dei tavoli in UE dal rilascio che accende gli account (§6) |
| **Neon** | database PostgreSQL | tutte le tabelle | Francoforte (UE) |
| **GitHub** (Microsoft) | CI e flusso notturno: backup e pulizia girano su una macchina di GitHub | durante il backup il dump passa **in memoria** dalla macchina di GitHub e si cifra mentre passa: in chiaro non tocca il disco; la pulizia manda solo comandi SQL | macchine di GitHub (regione non scelta da noi) |
| **Google**, **Apple** | accesso, solo per chi lo sceglie | identificativo, email, nome | loro (sono titolari autonomi del loro accesso) |
| **Have I Been Pwned** | controllo delle password compromesse | solo i primi 5 caratteri dell'impronta SHA-1 della password (k-anonimità): non è un dato personale | |

## 6. Punti aperti

- **Informativa e termini**: oggi le versioni sono «2026-12-bozza». Vanno scritti (con linguaggio adatto anche ai
  14-17enni) e rivisti da un legale, insieme alla base giuridica e all'età minima; poi si cambia la versione in
  `services/api/src/consensi.js` e chi ha accettato la bozza li riaccetta.
- **Contatto per i dati personali**: un indirizzo email (arriva con il dominio, G10) per richieste, cancellazioni
  fatte a mano e problemi. Serve anche alla procedura di ripristino (06 §7.3).
- **DPA** da firmare o accettare: Cloudflare, Neon, GitHub; Google e Apple secondo le loro condizioni per gli
  sviluppatori.
- **Registro dei trattamenti** (art. 30): da scrivere con questa tabella.
- **Backup su GitHub** (risolto il 04/12/2026): il dump va da `pg_dump` ad age in un flusso e in chiaro non tocca il
  disco della macchina di GitHub; passa solo dalla sua memoria mentre si cifra. GitHub resta fra i fornitori (§5,
  DPA). Se il legale volesse che neanche la memoria sia fuori dall'UE: una macchina nostra in UE (runner self-hosted).
- **Durable Object dei tavoli in UE** (deciso dal coordinatore il 04/12/2026). Un interruttore per ambiente,
  `TAVOLI_GIURISDIZIONE` (`services/signal/src/worker.js`): con `eu` i tavoli nuovi si creano con
  `env.TABLES.jurisdiction('eu')` e lo stato del tavolo (con l'id dell'utente e l'impronta della sessione) resta in UE.
  **Staging**: `eu` da subito. **Produzione**: si aggiunge **una volta sola, nello stesso rilascio che accende gli
  account** (una prova di `test/api/config.test.mjs` li tiene insieme). **Sviluppo**: vuoto. Le **stanze** del
  vecchio progetto restano globali (archivio, nessun dato personale: solo impronte e codici a scadenza).
  - **In locale non gira**: workerd 1.20261118.1 (wrangler 4.165.0) risponde «Jurisdiction restrictions are not
    implemented in workerd» già alla chiamata `jurisdiction('eu')` (provato con un Worker di prova). Le prove in Node
    controllano l'instradamento con namespace finti (`test/table/hosts.test.mjs`); la prova vera è sullo staging
    (`09-passi-dell-utente.md` §8).
  - **Al cambio i tavoli aperti finiscono** (nessun codice di passaggio, deciso dal coordinatore): lo stesso codice dà
    un id diverso con la giurisdizione, quindi chi si ricollega a un tavolo di prima trova «Tavolo non trovato» e si
    apre un tavolo nuovo. I WebSocket già aperti con l'API di hibernation di solito restano collegati all'oggetto di
    prima anche dopo la pubblicazione (documentazione di Cloudflare): finisce chi si ricollega.
  - **Le partite in coda non si perdono**: restano nell'oggetto di prima e il suo **allarme** le scrive, senza che
    nessuna richiesta passi dal Worker. Provato il 04/12/2026 su `wrangler dev`: partita con un account finita con
    Postgres spento («partita-da-riprovare»), wrangler fermato e riavviato con lo stesso stato (come una
    pubblicazione), Postgres riacceso, **nessuna richiesta** al Worker: dopo 60 s (la prima attesa dei tentativi)
    l'allarme dell'oggetto ha scritto la partita («partita-registrata», esito «scritta»; statistiche e posto
    dell'utente nel database). Su Cloudflare gli allarmi sono salvati con l'oggetto e partono da soli (documentazione).
  - **Un telefono con un codice vecchio** che, per caso, finisce in un tavolo nuovo con lo stesso codice (24^5 =
    quasi 8 milioni di codici) è **uno che entra con il codice**, come chiunque lo conosca: la sua chiave (casuale,
    128 bit, del telefono) non è di nessuno del tavolo nuovo, quindi niente posto e niente mano di altri. A partita
    in corso il saluto è rifiutato («La partita è già iniziata») e vede il tavolo come la TV, senza mani; a partita
    finita o nel salotto entra come persona nuova (il telefono rimanda da solo il saluto con il nome salvato) e si
    siede alla partita dopo, con le sue carte. Prove: `test/table/table.test.mjs` («chi arriva tardi aspetta…»,
    «ognuno riceve solo la propria vista; la TV nessuna carta in mano») e le prove di ogni gioco che cercano le carte
    altrui nelle viste.
  - **Non verificato**: se la giurisdizione c'è anche nel piano Free (la documentazione non lo dice; in pratica la
    produzione la riceve con gli account, che chiedono già Workers Paid); quanto rallenta le mosse per chi gioca
    fuori dall'Europa (non misurato).
- **Workers Logs** (`observability` acceso in `wrangler.jsonc`): le nostre righe non contengono email, IP, token né
  id degli utenti, ma Cloudflare aggiunge da sé i dati di ogni richiesta (indirizzo della pagina, paese e altri
  dettagli della rete). Da controllare nel pannello quali sono davvero (non verificato; passo dell'utente sullo
  staging, 09 §8) e, se servisse, spegnere i log delle richieste e tenere solo le nostre righe. Conservazione secondo
  il piano (al più 7 giorni). Informativa, indirizzo di contatto, DPA e registro dei trattamenti: 09 §7.
