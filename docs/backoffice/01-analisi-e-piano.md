# Backoffice di Desco · analisi, mappa, architettura, limiti e piano

Richiesta di Sergio del 19/12/2026 (thread «Build DESCO admin backoffice»): una console privata, solo per lui, con
accesso a passkey, per gestire e misurare tutto Desco senza toccare codice o database. Regola fondamentale della
richiesta: **niente numeri finti, niente pulsanti che non fanno niente**; ciò che non si può ancora fare si dice.

Questo documento è il punto di partenza di ogni agente che lavora al backoffice. Stato dei lavori: §7.

## 1. Che cosa c'è già (analisi del repository al commit 28309ca)

| Area | Che cosa esiste | Dove |
|---|---|---|
| Server | un Worker Cloudflare (`simulatorhub`) che serve le pagine, l'API `/api/*` e i Durable Object | `services/signal/src/worker.js`, `wrangler.jsonc` |
| API | router proprio: rotta → permesso dichiarato, limite di frequenza per IP e per utente, controllo dell'origine sui metodi che cambiano, corpo JSON limitato, convalida zod, errori con riferimento, intestazioni di sicurezza | `services/api/src/router.js`, `http.js`, `limiti.js` |
| Database | Postgres su Neon (Francoforte) via Hyperdrive **senza cache**; Kysely; migrazioni versionate 0001-0007 con `up`/`down`; ruolo applicativo `tavolata_app` con permessi minimi per tabella | `services/db/` |
| Identità | **due tipi di persone**: utenti registrati (`users`, Better Auth, email confermata, consensi, dai 14 anni) e **ospiti** (nessuna riga, salvo `guest_players` = impronta di un codice anonimo del telefono, nome, animale, solo per le classifiche). I computer sono posti senza persona | `0001`, `0003`, `services/api/src/auth.js` |
| Ruoli | tabella `roles`/`user_roles` con `moderatore` e `amministratore`, permessi in un solo file; nessuna rotta li usa ancora | `services/api/src/permessi.js` |
| Sessioni | Better Auth, cookie HttpOnly `tavolata.session_token`, letta dal database a ogni richiesta (revoca immediata) | `auth.js` |
| Sicurezza | `security_events` (IP mai in chiaro, solo impronta con chiave), blocco dei tentativi (`login_throttle`), Turnstile, registro delle cancellazioni (per riapplicarle dopo un ripristino) | `0001`, `0002` |
| Partite | finite e **rigiocate dal server** prima di scriverle in `matches`/`match_players`, con statistiche per utente; scritte solo se al tavolo c'è un utente confermato o almeno due ospiti con il codice | `services/api/src/partite.js` |
| Tavoli (stanze) | un Durable Object per tavolo (codice di 5 lettere), in UE; stato completo solo lì. **Nessun elenco centrale dei tavoli**: il Worker non sa quali esistono | `services/table/src/` |
| Giochi | catalogo **statico nel codice**: `games/catalog.js` (testi, ordine, scaffali, stato `gioca`/`presto`), `games/index.js` (regole), copiato nella tabella `games` con `npm run db:giochi` | `games/` |
| Valute e prodotti | `user_progress` (punti, Descoin), `descoin_ledger` (entrate e uscite con motivo), `products`, `entitlements` (diritti, con origine e scadenza): la base della monetizzazione esiste, spenta | `0003`, `0005` |
| Analisi | Cloudflare Web Analytics (attivo, la CSP lo permette dal 19/12) e, dal 19/12 sera, i **contatori del sito** senza codici in Workers Analytics Engine (`services/api/src/statistiche.js`, `docs/piattaforma/11-statistiche.md`) | - |
| Log | registro JSON su console (osservabilità dei Workers), report CSP su `/api/csp` | `registro.js` |
| File e immagini | nessun archivio di file collegato al Worker (R2 c'è solo per i backup, dal flusso di GitHub) | - |
| Manutenzione | backup cifrato su R2 (spento finché manca `BACKUP_ATTIVO`) e pulizia giornaliera (accesa) | `.github/workflows/database.yml` |

## 2. Mappa delle funzioni richieste: che cosa si riusa, che cosa manca

Legenda: **R** si riusa · **N** nuovo · **L** limite (si fa con una condizione, §4)

| § richiesta | Funzione | Come |
|---|---|---|
| 1 Accesso | passkey, niente registrazione pubblica, sessioni, revoca, registro | **N**: area amministrativa separata dagli account dei giocatori (§3.1). **R**: router, limiti, impronte degli IP, `security_events` |
| 2 Dashboard | utenti, attivi, nuovi, DAU/WAU/MAU, ritorno, sessioni, partite avviate/finite/abbandonate, tavoli creati, giocatori per partita, dispositivi, provenienza, imbuto | **R**: `users`, `matches`. **N**: tabella degli eventi propria + raccolta nel sito e nel tavolo. **L**: attivi e ritorno degli ospiti solo con il consenso alle statistiche (§4.1) |
| 2 Giochi | più e meno giocati, durata, giocatori, completamento, coinvolgimento | **N**: eventi del tavolo (avvio, fine, abbandono) per **tutte** le partite, non solo quelle scritte oggi |
| 2 Grafici | periodi, confronti, filtri, CSV | **N**: domande aggregate sul server, CSV generato dal server |
| 3 Utenti | elenco, ricerca, scheda, statistiche, esporta, anonimizza, cancella, segnalazioni | **R**: esportazione e cancellazione di `rotte-io.js`, registro delle cancellazioni, `user_game_stats`. **N**: rotte amministrative, sospensione, segnalazioni. Ospiti mostrati a parte, mai mescolati con gli utenti |
| 4 Giochi | accendi/spegni, visibile, nome, descrizione, immagini, categorie, ordine, badge, istruzioni, opzioni, statistiche | **N**: impostazioni dei giochi nel database **sopra** il catalogo del codice (il codice resta il valore di partenza); `GET /api/catalogo` letto dall'hub; il server rifiuta i tavoli nuovi di un gioco spento, i tavoli già aperti finiscono la partita |
| 5 Tavoli | aperti, in attesa, in corso, finiti, abbandonati, errori; chiusura, pulizia | **N**: il tavolo scrive le sue fasi in una tabella (`table_sessions`); chiusura con un comando al Durable Object. **L**: lo stato vivo resta nel Durable Object (§4.3) |
| 6 Contenuti | immagini, copertine, banner, testi, schermate informative, libreria | **N**: archivio R2 + tabella dei media. **L**: serve un bucket R2 collegato al Worker (§4.4) |
| 7 Impostazioni | manutenzione, interruttori (feature flag), limiti, tempi, versione, stato dei servizi | **R**: `/api/stato`, configurazione. **N**: `app_settings` e `feature_flags` nel database, lette dal sito e dal tavolo con una cache breve |
| 8 Monetizzazione | livelli, premi, missioni, badge, bottega, acquisti, abbonamenti, campagne | **R**: `user_progress`, `descoin_ledger`, `products`, `entitlements`. **N**: sezioni in sola lettura e strutture spente. **Nessun pagamento finto** (G19: prima un legale) |
| 9 Errori | frontend, backend, API, realtime, prestazioni | **N**: raccolta degli errori del sito e del tavolo in una tabella, tempi delle rotte. **R**: registro JSON, report CSP |
| 10 Registro | ogni operazione con data, oggetto, esito; conferme | **N**: `admin_audit` (si aggiunge e basta), conferma scrivendo il nome dell'oggetto + passkey di nuovo per le operazioni irreversibili |
| 11 Interfaccia | barra laterale, ricerca globale, tabelle, grafici, schede, modali, avvisi | **N**: `apps/admin/` nello stile di Desco, senza librerie pesanti |
| 12 Architettura | migrazioni, indici, separazione dei dati, limiti, backup, GDPR, documenti | §3 |

## 3. Architettura

### 3.1 Accesso dell'amministratore (fase 1)

- **Area separata dai giocatori.** L'amministratore non è un utente del gioco con un ruolo in più: ha tabelle sue
  (`admin_users`, `admin_passkeys`, `admin_sessions`, `admin_challenges`, `admin_audit`), un cookie suo
  (`__Host-desco-admin`, HttpOnly, Secure, SameSite=Strict, valido solo sotto `/`), rotte sue (`/api/admin/*`) e pagina
  sua (`/admin/`). Motivo: un difetto negli account dei giocatori (password, email, Better Auth) non apre la console.
- **Solo passkey (WebAuthn)**, verifica sul server con `@simplewebauthn/server` (libreria diffusa e mantenuta; la usa
  anche il plugin passkey di Better Auth). Verifica utente obbligatoria (impronta, volto o PIN), origine e RP ID
  `desco.games` controllati, contatore delle firme, sfide a usa e getta che scadono in 5 minuti.
- **Niente registrazione pubblica.** Una passkey nuova si aggiunge solo (a) da una sessione amministrativa aperta, con
  conferma della passkey attuale, oppure (b) con la **chiave di prima attivazione**, un segreto del Worker
  (`BACKOFFICE_CHIAVE`) che si crea nel pannello di Cloudflare. Il server confronta solo impronte, a tempo costante,
  con limite di 5 tentativi l'ora; ogni uso finisce nel registro.
- **Recupero dell'accesso** (passkey perse): si cambia `BACKOFFICE_CHIAVE` in Cloudflare (serve l'account Cloudflare con
  la sua verifica in due passi) e si registra una passkey nuova; le vecchie si revocano dalla console. Nessun codice per
  email, nessuna domanda segreta: non c'è una porta più debole della passkey.
- **Sessioni**: token casuale di 32 byte, nel database solo l'impronta SHA-256; scadenza a 30 minuti di inattività e
  dopo 8 ore in ogni caso; legata all'impronta del browser (user agent) per rendere inutile un cookie rubato su un altro
  dispositivo; elenco delle sessioni con revoca; uscita che cancella la riga.
- **CSRF**: cookie SameSite=Strict + controllo dell'origine del router + intestazione `x-desco-admin: 1` obbligatoria
  sulle richieste che cambiano qualcosa (un modulo di un altro sito non la può mandare).
- **XSS**: pagina con CSP rigida (`script-src 'self'`, niente inline), testi messi sempre con `textContent`.
- **Forza bruta**: limite di frequenza del router + limite proprio sulle prove di accesso + blocco temporaneo.
- **Registro**: ogni accesso, uscita, revoca, modifica: chi, quando, che cosa, oggetto, esito, impronta dell'IP.

### 3.2 Dati

- Tabelle operative (già esistenti) e **dati di analisi separati**. Cambiato il 19/12 sera: al posto di
  `analytics_events` e `analytics_daily` si usano i contatori del sito che un altro agente ha aggiunto lo stesso giorno
  (Workers Analytics Engine, 3 mesi, nessun codice), letti dalla console con l'API SQL di Cloudflare; nel database solo
  `user_activity_days` (giorni di uso degli account, 13 mesi) per attivi e ritorno. Dettaglio in
  [`03-statistiche.md`](03-statistiche.md).
- Ruolo del database: le rotte amministrative usano un ruolo nuovo `tavolata_admin` con i permessi che servono (anche
  cancellare). Prima fase: stesso collegamento Hyperdrive con `SET LOCAL ROLE` dentro le transazioni amministrative
  (§4.5).
- Nessun dato personale negli eventi: niente IP (solo il paese dato da Cloudflare), niente user agent intero (solo
  famiglia di dispositivo, browser e sistema), niente nomi.

### 3.3 Catalogo dinamico (fase 3)

`games/catalog.js` resta il valore di partenza; `game_settings` contiene solo ciò che l'amministratore ha cambiato.
`GET /api/catalogo` (pubblica, cache di 60 secondi) unisce le due cose; l'hub la legge all'avvio e, se non risponde,
usa il catalogo del codice. Un gioco spento: sparisce dal catalogo, `POST /api/tavoli` e il «Via» rifiutano partite
nuove con un messaggio, i tavoli con una partita in corso la finiscono.

### 3.4 Tavoli (fase 5)

Il Durable Object scrive le sue fasi (creato, via, fine, abbandonato, chiuso) in `table_sessions` senza bloccare il
gioco (in coda, come le partite). La console legge quella tabella; «Chiudi il tavolo» manda un comando firmato al
Durable Object, che avvisa i presenti e si chiude. Gli altri tavoli non vengono toccati.

## 4. Limiti e criticità (da sapere prima)

1. **Ospiti e statistiche** (decisione di Sergio, §6). Contare gli ospiti *come persone* (DAU, ritorno) richiede un
   codice anonimo salvato sul telefono: per il Garante è uno strumento di analisi che serve il **consenso**, salvo che
   sia anonimo e non incrociato. Proposta: eventi sempre **senza codice** (si contano partite, tavoli, giochi,
   dispositivi, errori), e il codice anonimo **solo con il consenso alle statistiche** dato nel banner di Iubenda. Gli
   utenti registrati si contano con il loro account (dichiarato nell'informativa). Da aggiornare l'informativa (LEG).
2. **Volume e costi**: Neon gratuito ha 0,5 GB e si addormenta dopo 5 minuti; ogni evento è una scrittura. Gli eventi
   si mandano a gruppi (un invio ogni 30 secondi o all'uscita), le somme si fanno di notte. Con molto traffico serve il
   piano a pagamento di Neon o l'Analytics Engine di Cloudflare.
3. **Tavoli vivi**: l'elenco è quasi in tempo reale (secondi), non lo stato interno della partita, che resta nel
   Durable Object per la regola «le informazioni private non lasciano il tavolo».
4. **Immagini**: serve un bucket R2 collegato al Worker (`MEDIA`), da creare nel pannello di Cloudflare. Il
   ridimensionamento si fa nel browser dell'amministratore (WebP), il server controlla formato reale, dimensioni e peso.
5. **Ruolo del database**: `SET LOCAL ROLE` funziona solo se il ruolo di accesso dell'app è membro di
   `tavolata_admin`: separazione logica, non fisica. La separazione vera è un secondo collegamento Hyperdrive con un
   ruolo di accesso suo (passo di Sergio, più avanti).
6. **Migrazioni in produzione**: si lanciano con `MIGRATION_DATABASE_URL` (ambiente GitHub «produzione»). Si aggiunge
   un comando a mano «migra» al flusso Database, così non serve un terminale.
7. **Pagamenti**: niente acquisti veri né finti finché un legale non dà il via (G19). Le sezioni mostrano i dati veri
   che ci sono già (Descoin, prodotti, diritti) e dicono chiaramente che cosa è spento.
8. **Altri agenti** lavorano sugli stessi file (`worker.js`, `router.js`, hub): ogni fase dichiara la presa in bacheca.

## 5. Piano a fasi (una PR per fase, verso il ramo pubblicato)

| Fase | Contenuto | Serve da Sergio |
|---|---|---|
| 1 | Accesso a passkey, sessioni, revoca, registro, guscio della console (barra laterale, pagina iniziale con dati veri di `users` e `matches`) | creare il segreto `BACKOFFICE_CHIAVE` in Cloudflare |
| 2 | Statistiche: contatori del sito (Analytics Engine) e database, grafici, periodi, confronti, CSV ([`03-statistiche.md`](03-statistiche.md)) | la scelta sul consenso (§4.1, fatta); il token di Cloudflare `CF_STATISTICHE_TOKEN` |
| 3 | Gestione dei giochi con catalogo dinamico e blocco dei tavoli nuovi | - |
| 4 | Utenti: elenco, ricerca, scheda, esporta, sospendi, cancella; ospiti a parte ([`05-utenti.md`](05-utenti.md)) | migrazione 0011 |
| 5 | Tavoli e partite: elenco, stati, chiusura, pulizia ([`06-tavoli.md`](06-tavoli.md)) | migrazione 0012 |
| 6 | Impostazioni: manutenzione, avviso, registrazioni; stato dei servizi ([`07-impostazioni.md`](07-impostazioni.md)) | migrazione 0013 |
| 7 | Errori del server, delle pagine e richieste lente ([`08-errori.md`](08-errori.md)) | migrazione 0014 |
| 8 | Contenuti: annuncio in Inizio e libreria delle immagini ([`09-contenuti.md`](09-contenuti.md)) | migrazione 0015 (immagini nel database, R2 più avanti) |
| 9 | Valute e negozio: Descoin, livelli, traguardi, prodotti e diritti; negozio spento ([`10-valute.md`](10-valute.md)) | - |

## 6. Decisioni

- B1 (tecnica, 19/12): area amministrativa separata dagli account dei giocatori, solo passkey, chiave di prima
  attivazione come segreto del Worker. Alternativa scartata: ruolo `amministratore` sugli account Better Auth (una
  password rubata o un difetto degli account aprirebbe la console).
- B2 (Sergio, 19/12, scheda di decisione): «Codice anonimo solo con consenso». Eventi sempre senza codice; il codice
  anonimo dell'ospite solo con il consenso alle statistiche dato nel banner di Iubenda (§4.1). **Superata la sera del
  19/12 da G28** (`docs/DECISIONI.md`): gli ospiti non si tracciano mai, le visite si contano solo con «Accetta».

## 7. Stato

- 19/12: analisi e piano (questo documento).
- 19/12: fase 1 fatta (accesso con passkey, registro, panoramica con i numeri che esistono): [`02-accesso.md`](02-accesso.md).
  Pubblicata il 19/12; Sergio ha lanciato la migrazione, messo `BACKOFFICE_CHIAVE` e creato la passkey dal telefono
  Android (L2 fatto su Android; iPhone e computer non provati).
- 19/12: fase 2 fatta (statistiche): [`03-statistiche.md`](03-statistiche.md). Pubblicata; Sergio ha messo la
  migrazione e il token e vede le visite.
- 19/12: fase 3 fatta (giochi: pausa, nascosto, nome, frase, posto, etichetta): [`04-giochi.md`](04-giochi.md).
- 20/12: fase 4 fatta (account: elenco, scheda, sospensione, uscita, dati, cancellazione): [`05-utenti.md`](05-utenti.md).
- 20/12: fase 5 fatta (tavoli aperti, chiusura, partite scritte): [`06-tavoli.md`](06-tavoli.md).
- 20/12: fase 6 fatta (manutenzione, avviso sul sito, registrazioni, stato dei servizi): [`07-impostazioni.md`](07-impostazioni.md).
