# Piattaforma online · 07 · Dati personali

Stato: D7, 04/12/2026, ramo `infra/fondamenta`. Quali dati personali tratta la piattaforma, perché, dove e per quanto
tempo; come si esercitano i diritti; chi tratta i dati per noi; che cosa resta da fare. **Non è un parere legale**:
è la base tecnica per l'informativa e il registro dei trattamenti, che vanno scritti o rivisti da un legale prima di
accendere gli account (decisione dell'utente G10). Fonti normative in `ricerca-2026-12-04.md` §7. Aggiornato il
18/12/2026 per **G27** (`docs/DECISIONI.md`): la registrazione chiede nome, cognome, data di nascita, sesso (dal 19/12/2026), nazionalità e
città; niente più nome utente né codici via email, i link per email li sostituiscono.

## 1. Principi

- **Si gioca senza account**, a qualunque età: l'ospite dà solo il nome scelto per il tavolo, che resta nel tavolo e
  non va nel database. Nessuna riga nel database per gli ospiti.
- **L'account è facoltativo per giocare, dai 14 anni** (art. 2-quinquies del Codice privacy; G10). Serve per aprire
  un tavolo con gli amici (G26). I 14 anni li dice la **data di nascita** scritta alla registrazione e controllata dal
  server (G27): sotto i 14 anni l'account non nasce e si gioca da ospite.
- **Dati della registrazione, ognuno con il suo scopo** (G27, minimizzazione, §2): l'email per entrare e ricevere i
  link; nome e cognome per riconoscere il titolare quando chiede i suoi dati o la cancellazione; la data di nascita per
  i 14 anni; nazionalità e città per statistiche senza nomi e, quando ci saranno, classifiche per paese e per città.
  Poi il nome al tavolo, l'animale, le statistiche e i consensi. Niente telefono, indirizzo di casa, foto, nome utente.
- **Agli altri solo il nome al tavolo e l'animale**: al tavolo e nelle classifiche non si vedono cognome, data di
  nascita, nazionalità, città ed email. Alla registrazione il nome al tavolo è il nome (al più 16 caratteri) e si
  cambia dal profilo.
- Dei fornitori (Google, Apple) solo l'identificativo, l'email e il nome di battesimo; **nessun token salvato**. Gli
  altri dati si chiedono al primo accesso con «Completa i dati».
- **IP mai in chiaro** nel database: niente IP nelle sessioni; negli eventi di sicurezza solo un'impronta con chiave
  della rete ridotta (/24 per IPv4, /48 per IPv6), che serve a riconoscere una raffica dalla stessa rete, non a sapere
  chi è.
- **Conservazione limitata**: una pulizia ogni giorno cancella ciò che non serve più (§3).
- **Mai denaro**: nessun dato di pagamento.

## 2. Che cosa teniamo, perché, per quanto

Base giuridica: **proposta da verificare con il legale** (l'account come servizio chiesto dall'utente, art. 6.1.b;
sicurezza come interesse legittimo, art. 6.1.f; email con le novità solo con il consenso, art. 6.1.a).

| Dati | Dove | Perché | Per quanto |
|---|---|---|---|
| Email, email confermata sì/no, date di creazione e modifica | `users` | entrare, mandare i link (conferma dell'email, password nuova, nuovo indirizzo) e gli avvisi di sicurezza; le novità solo a chi le ha chieste | finché l'account esiste. Mai confermato: **7 giorni** dalla registrazione. Senza nessun consenso: **7 giorni** dalla nascita dell'account |
| Nome di battesimo e cognome | `users` (`name`, `last_name`) | riconoscere il titolare quando scrive (diritti sui dati, cancellazione, aiuto); il nome è anche il primo nome al tavolo | come l'account; si correggono in «I tuoi dati»; si azzerano con una presa di possesso |
| Data di nascita | `users` (`birth_date`) | controllare i 14 anni, alla registrazione e a ogni correzione; mai mostrata ad altri | come l'account; si azzera con una presa di possesso |
| Sesso (`maschio`, `femmina` o `non_dichiarato`, dal 19/12/2026, migrazione 0007; si può rispondere «Preferisco non dichiararlo») | `users` (`sex`) | contare quanti uomini e quante donne giocano, senza nomi; mai mostrato ad altri | come l'account; si corregge in «I tuoi dati»; si azzera con una presa di possesso |
| Nazionalità (codice ISO del Paese) e città | `users` (`nationality`, `city`) | statistiche senza nomi su chi gioca e, quando ci saranno, classifiche per paese e per città (dove si vede solo il nome al tavolo) | come l'account; si azzerano con una presa di possesso |
| Nome utente (solo negli account nati prima di G27: la colonna resta, non si chiede più) | `users` (`username`) | nessuno, oggi | come l'account; si toglie con una presa di possesso |
| Modi di entrare: identificativo del provider; per la password solo l'impronta scrypt | `auth_accounts` | entrare | finché l'account esiste (o finché si stacca quel modo) |
| Sessioni: token, scadenza, user agent del browser (per l'elenco «dove sei entrato»), **nessun IP** | `sessions` | restare entrati | 30 giorni dall'ultimo rinnovo; le scadute si cancellano ogni giorno |
| Link della password nuova (il gettone e l'id dell'account), stati del giro con Google e Apple. I link per confermare l'email o il nuovo indirizzo **non** sono nel database: sono firmati e scadono da soli (3 giorni) | `verifications` | scegliere una password nuova, entrare con Google e Apple | un'ora, e il link si cancella quando si usa; quelli scaduti si cancellano ogni giorno; tutti con l'account e con una presa di possesso |
| Nome al tavolo, avatar (l'animale, da una lista), lingua, preferenze | `profiles` | mostrare nome e animale al tavolo e nelle classifiche; le preferenze | finché l'account esiste |
| Consensi: informativa letta e termini accettati (obbligatori), email con le novità (facoltativo), versione del testo, data, eventuale ritiro; negli account di prima di G27 anche la vecchia dichiarazione dei 14 anni (`eta_minima`) | `consents` | dimostrare che sono stati dati; mandare le novità solo a chi le ha chieste | finché l'account esiste; il ritiro delle novità resta con la sua data. Una presa di possesso li cancella (si chiedono di nuovo) |
| Ruoli (moderatore, amministratore) | `user_roles` | permessi | finché l'account esiste |
| Partite finite: gioco, varianti, mosse, durata (nessun dato personale) e per ogni posto utente/ospite/computer, esito, punti | `matches`, `match_players` | statistiche e, in futuro, classifiche | le partite restano; alla cancellazione dell'account il suo posto diventa **anonimo** |
| Statistiche per gioco | `user_game_stats` | profilo | finché l'account esiste |
| Cammino dell'account: punti, livello, Descoin (movimenti con motivo e data), traguardi, sfide del giorno fatte | `user_progress`, `descoin_ledger`, `user_achievements`, `daily_challenges` | livello, Descoin, traguardi, classifica della sfida (G14) | finché l'account esiste |
| Diritti sui prodotti riservati: quale prodotto, da dove viene il diritto, da quando e fino a quando (oggi nessuno: tutto è libero) | `entitlements` (i prodotti stanno in `products`, senza dati personali) | sapere che cosa l'account può usare (G19) | finché l'account esiste; nell'esportazione dei dati |
| ~~Ospiti in classifica~~ (G14): **non si tracciano più dal 19/12/2026** (G28, parere del legale: chi ha meno di 14 anni gioca da ospite e non si traccia). Il tavolo non manda più il codice, il nome e l'animale dell'ospite; il posto si scrive «ospite» senza niente che lo riconosca; una partita senza account confermati non si scrive | `guest_players` (+ `match_players.guest_id`): nessuna riga nuova | non si usa | le righe di prima le cancella la prima pulizia notturna dopo il rilascio (`ospitiGiorni: 0` in `services/db/src/pulizia.js`) |
| Eventi di sicurezza: tipo (registrazione, blocco, collegamento, email confermata o cambiata, password cambiata o reimpostata, presa di possesso, dati cambiati, cancellazione…), utente, impronta della rete, dettagli brevi | `security_events` | sicurezza degli account; un link per il nuovo indirizzo chiesto prima di una presa di possesso o di una password nuova non vale più | **90 giorni**; alla cancellazione dell'account restano senza utente |
| Tentativi di accesso sbagliati ed email con un link mandate: impronta con chiave dell'email, numero, blocco | `login_throttle` | fermare chi prova le password (10 errori in 15 minuti); al più 5 email con un link all'ora per indirizzo | **1 giorno** dopo l'ultimo; cancellati con l'account |
| Account cancellati: impronta HMAC con chiave dell'id, contrassegno della chiave, data | `deletion_log` | non far tornare gli account cancellati se si ripristina un backup (§4) | **35 giorni** |
| Tutto quanto sopra, cifrato | backup in Cloudflare R2 (UE), **previsto ma non acceso**: al 19/12/2026 non esiste un bucket R2 di Desco e il backup notturno non è mai partito (`12-fornitori-e-spegnimento.md`) | ripristino in caso di guasto | **30 giorni** quando sarà acceso |
| Registro del Worker: eventi tecnici **senza** email, password, token, cookie, IP (oscurati). Fino al 19/12/2026 Cloudflare aggiungeva a ogni richiesta il suo registro («invocation log») con **indirizzo IP**, paese, città, coordinate approssimate, rete, user agent e indirizzo: **spento dal 19/12/2026 sera** (`invocation_logs: false` in `wrangler.jsonc`, G28: niente dati negli USA); restano solo le nostre righe. I valori della query sono oscurati (`redact_query_string`) | Workers Logs | capire gli errori | al più 7 giorni (Cloudflare) |
| Errori del sito (console, fase 7): tipo, testo ripulito (niente email, codici, parametri degli indirizzi), file e riga, pagina senza codici, famiglia del browser (Chrome, Safari iOS, TV…), numero di volte. **Nessun IP, nessun id di account o di ospite** | `app_errors` | trovare e correggere gli errori | **90 giorni** dall'ultima volta |
| Immagini caricate dalla console (annuncio in Inizio): nome del file, descrizione, misure. Niente foto di persone riconoscibili senza il loro permesso | `media` | mostrarle sul sito | finché la console non le cancella |
| «Com'è andata?» a fine partita (facoltativo, ogni tanto): voto, frase ripulita (via email, telefoni, indirizzi), gioco, se c'era il computer, famiglia del browser. **Nessun nome, account, codice del tavolo o IP** | `feedback` | capire che cosa migliorare | **365 giorni** |
| Statistiche: conteggi di visite (con fonte, mezzo e nome della campagna del link, e se si arriva da un invito), tavoli, partite cominciate e finite (gioco, modo, quante persone e quanti computer), registrazioni ed email confermate. **Nessun** IP, user agent, cookie, codice del telefono, id dell'account, codice del tavolo, nome | Workers Analytics Engine (dataset `desco_statistiche`) | capire da dove arrivano le persone e se giocano (`11-statistiche.md`) | **3 mesi** (Cloudflare) |
| Conti in tempo reale per la console (30/12/2026, G40): per ogni tavolo aperto quante persone, quante con un account, computer e TV, quale gioco e quante volte il link è stato aperto senza sedersi; per ogni giorno quanti tavoli, partite, visite e il massimo di persone insieme; quante pagine sono aperte, solo dopo «Accetta». **Nessun** nome, account, IP o codice del telefono | Durable Object «Sala» | vedere chi c'è adesso e dove le partite si fermano (`docs/backoffice/12-tempo-reale.md`) | il riassunto finché il tavolo c'è; i conti del giorno restano, senza dati personali |
| ~~Cloudflare Web Analytics~~: acceso da Cloudflare il 18/12/2026, **bloccato dal 19/12/2026 sera** con la CSP obbligatoria per gli script (G28: manda i dati negli USA); da spegnere anche nel pannello (Sergio) | Cloudflare | non si usa | non si raccoglie |
| Stato del tavolo: nomi scelti per il tavolo, impronte delle chiavi degli ospiti, per gli utenti id e impronta della sessione | Durable Object del tavolo | giocare | si cancella dopo **5 minuti** senza nessuno collegato, o quando nessuno gioca più (al più 30 minuti con la sola TV accesa) |
| Nel browser: cookie di sessione (`HttpOnly`), chiave dell'ospite e preferenze di gioco (`localStorage`) | telefono o computer | restare entrati, ritrovare il posto | il cookie 30 giorni; il resto finché l'utente non lo cancella |

Codice: `services/db/migrations/` (tabelle e commenti), `services/db/src/pulizia.js` (tempi di conservazione),
`services/api/src/ip.js` (impronte degli IP), `services/api/src/registro.js` (che cosa si oscura nel registro).

## 3. Pulizia di ogni giorno

`npm run db:pulizia`, lanciata ogni notte da `.github/workflows/database.yml` (spenta finché la variabile
`PULIZIA_ATTIVA` non vale `si`: si accende **prima** degli account, `09-passi-dell-utente.md`). Cancella: account mai
confermati 7 giorni dopo la registrazione (G27: intanto si gioca, e il link vale 3 giorni e si può chiedere di nuovo),
account senza nessun consenso 7 giorni dopo la loro nascita (primo accesso con Google o Apple, presa di possesso non
completata), sessioni e link scaduti, tentativi di accesso dopo 1 giorno, eventi di sicurezza dopo 90 giorni, registro
delle cancellazioni dopo 35 giorni, ospiti in classifica dopo 12 mesi senza giocare. L'email di conferma promette «senza
conferma l'account si cancella da solo dopo 7 giorni»: la promessa vale solo con la pulizia accesa.

## 4. Diritti dell'utente

| Diritto | Come | Stato |
|---|---|---|
| Accesso e portabilità (art. 15, 20) | «Scarica i tuoi dati» nel profilo: `GET /api/io/dati`, un file JSON con utente e dati personali, modi di entrare, sessioni, profilo, consensi, ruoli, statistiche, partite, eventi di sicurezza, progressi, Descoin, traguardi, diritti | fatto (API e pagina «Profilo», `apps/hub/src/conto.js`) |
| Rettifica (art. 16) | «I tuoi dati» (nome, cognome, data di nascita, nazionalità, città): `PATCH /api/io/anagrafica`, con le regole della registrazione; nome al tavolo, animale, lingua, preferenze: `PATCH /api/io/profilo`; password: `change-password`; **email**: `change-email` con la password, il link al nuovo indirizzo e l'avviso al vecchio | fatto (API e pagine del profilo) |
| Cancellazione (art. 17) | «Cancella l'account»: `DELETE /api/io` con la password; un account senza password (Google, Apple) scrive CANCELLA e deve essere entrato da meno di 10 minuti | fatto (API e pagina del profilo) |
| Ritiro del consenso | le email con le novità si tolgono dal profilo quando si vuole (`PATCH /api/io/novita`); informativa e termini servono per avere l'account: si «ritirano» cancellando l'account | novità: fatto; il resto da confermare con il legale |
| Opposizione, limitazione | per ora con una richiesta al contatto (§6) | da organizzare |

**Che cosa fa la cancellazione**, in una transazione: via l'utente con i suoi dati personali e in cascata sessioni,
modi di entrare, profilo, consensi, ruoli, statistiche, tentativi di accesso, link in sospeso; i suoi posti nelle
partite restano **anonimi**
(le partite degli altri non cambiano); gli eventi di sicurezza restano senza utente e se ne vanno entro 90 giorni.
Resta solo una riga nel **registro delle cancellazioni** con l'impronta con chiave dell'id (senza la chiave non dice
di chi è) e la data, per 35 giorni.

**Cancellazione e backup.** I dati cancellati restano nei backup cifrati finché i backup scadono (**30 giorni**): va
detto nell'informativa. Ma **non tornano in uso**: se si ripristina un backup, gli account cancellati dopo quel backup
si cancellano di nuovo nella stessa transazione del ripristino, leggendo il registro delle cancellazioni dal database
in uso; con una chiave sbagliata il ripristino si rifiuta (`06-ambienti-e-rilascio.md` §7.3, prova in
`test/db/backup.db-test.mjs`). Rischio residuo: se il database in uso è perso del tutto e anche il ripristino di Neon
non riesce, le cancellazioni delle ultime ore (meno di 24) possono tornare e vanno rifatte a mano dalle richieste
ricevute (`05-sicurezza.md` §10). Gli account tolti dalla pulizia (mai confermati, senza consensi) non sono nel
registro: se un ripristino li riporta, la pulizia del giorno dopo li toglie di nuovo.

## 5. Chi tratta i dati per noi (art. 28)

Con ognuno serve il contratto di trattamento (DPA). Da elencare nell'informativa e nel registro dei trattamenti.

| Fornitore | Che cosa fa | Quali dati | Dove |
|---|---|---|---|
| **Cloudflare** | Worker, Durable Object, Hyperdrive, R2 (backup), Email Service, Turnstile, Workers Logs (solo le nostre righe), Workers Analytics Engine (statistiche) | tutto ciò che passa dal sito; le email di servizio con i link (conferma dell'email, password nuova, nuovo indirizzo) e l'avviso del cambio d'indirizzo; per Turnstile i segnali del browser | rete mondiale; R2 con giurisdizione UE; Durable Object dei tavoli in UE dal rilascio che accende gli account (§6) |
| **Neon** | database PostgreSQL | tutte le tabelle | Francoforte (UE) |
| **GitHub** (Microsoft) | CI e flusso notturno: backup e pulizia girano su una macchina di GitHub | durante il backup il dump passa **in memoria** dalla macchina di GitHub e si cifra mentre passa: in chiaro non tocca il disco; la pulizia manda solo comandi SQL | macchine di GitHub (regione non scelta da noi) |
| **Google**, **Apple** | accesso, solo per chi lo sceglie (oggi spenti) | identificativo, email, nome di battesimo | loro (sono titolari autonomi del loro accesso) |
| **Have I Been Pwned** | controllo delle password compromesse | solo i primi 5 caratteri dell'impronta SHA-1 della password (k-anonimità): non è un dato personale | |

## 6. Punti aperti

- **Informativa e termini**: oggi le versioni sono «2026-12-v2» (le bozze con i dati della registrazione di G27; il sì
  alle novità è «2026-12-v1»), in breve in `apps/hub/src/conto.js` (`TESTI_ACCOUNT`). Vanno scritti (con linguaggio
  adatto anche ai 14-17enni) e rivisti da un legale, insieme alla base giuridica, all'età minima e allo scopo di ogni
  dato della registrazione; poi si cambia la versione in `services/api/src/consensi.js` e chi ha accettato la bozza li
  riaccetta.
- **Contatto per i dati personali**: un indirizzo email (arriva con il dominio, G10) per richieste, cancellazioni
  fatte a mano e problemi. Serve anche alla procedura di ripristino (06 §7.3).
- **DPA** da firmare o accettare: Cloudflare, Neon, GitHub; Google e Apple secondo le loro condizioni per gli
  sviluppatori.
- **Registro dei trattamenti** (art. 30): da scrivere con questa tabella.
- **Statistiche e registro delle richieste** (G28, 19/12/2026 sera, risposte del legale riportate da Sergio): serve il
  consenso per gli strumenti che contano le visite e il banner dei cookie c'è sempre; niente dati negli USA. Fatto:
  Web Analytics bloccato, registro delle richieste con IP spento, riquadro «Cookie e statistiche» con «Rifiuta» e
  «Accetta» uguali (`apps/hub/src/consenso.js`): senza «Accetta» la pagina non manda la visita, il dispositivo e il link
  da cui arriva, e l'apertura di un tavolo non porta la campagna. La scelta resta sul telefono (`desco.consenso`) e si
  cambia dall'informativa. Sulla TV e sul ricevitore niente riquadro e niente visita. L'ospite non si traccia (G28.7). Restano Cloudflare come rete e server (società USA) e gli altri fornitori di
  `docs/piattaforma/12-fornitori-e-spegnimento.md`. Elenco completo: `docs/legale/punti-per-il-legale.md`.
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
  id degli utenti. Il registro che Cloudflare aggiungeva a ogni richiesta (IP, posizione, rete) è spento dal 19/12/2026
  sera (`invocation_logs: false`, G28). Conservazione secondo il piano (al più 7 giorni). Informativa, indirizzo di
  contatto, DPA e registro dei trattamenti: 09 §7.
