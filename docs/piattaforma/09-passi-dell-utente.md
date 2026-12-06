# Piattaforma online · 09 · I passi dell'utente

Stato: D7, 04/12/2026. Che cosa deve fare **l'utente** (con i suoi account: Cloudflare, Neon, GitHub, Google, Apple)
perché gli account si possano accendere. Il codice è pronto e provato in locale; questi passi non li può fare un
agente, perché servono pagamenti, account personali o chiavi che non devono passare da nessun altro.

**Quando**: dopo la prova dell'MVP e il via dell'utente (G10). Fino ad allora il sito pubblicato resta com'è, con gli
account spenti. I passi si fanno **prima sullo staging**, poi sulla produzione.

Regola per tutti i segreti: **mai nella chat, mai in un file del repository, mai in un'email**. Si scrivono solo nei
pannelli (Cloudflare, GitHub) o con `npx wrangler secret put`, e quelli da conservare vanno nel gestore di password.
All'agente si danno solo le cose **non segrete** indicate qui sotto (nomi, id, chiavi pubbliche).

Le spunte ☐ si possono copiare in un'attività.

## 0. Prima di tutto

- ☐ **Nome definitivo** e **dominio** (G10: prima il nome, poi il dominio). Il dominio si compra in Cloudflare
  (Domain Registration). → All'agente: il dominio (va in `AUTH_URL` e negli esempi).
- ☐ **Piano Workers Paid** (5 $ al mese) sull'account Cloudflare: serve per le password (CPU) e per l'invio delle
  email.
- ☐ Un **gestore di password** dove tenere le chiavi qui sotto (per esempio quello del telefono o del computer), e una
  seconda copia fuori linea per le due chiavi che non si possono perdere (§4 e §5).

## 1. Database (Neon)

- ☐ Account Neon, progetto nuovo nella regione **Francoforte** (AWS `eu-central-1`), Postgres 17.
- ☐ Un ramo per lo **staging** (oltre a quello principale per la produzione).
- ☐ Per ogni ramo, la stringa di collegamento **diretta** (l'host **senza** `-pooler`) del proprietario del database.
  Con quella, dal proprio computer, nella cartella del progetto: `MIGRATION_DATABASE_URL="postgres://…" npm run
  db:migrate`. Deve dire `fatta: 0001_schema_iniziale`, `fatta: 0002_registro_cancellazioni` e i giochi.
- ☐ Il ruolo con cui si collega l'app: nell'editor SQL di Neon, per ogni ramo:
  `CREATE ROLE tavolata_app_login LOGIN PASSWORD '<password lunga generata>' IN ROLE tavolata_app;`
  (il ruolo `tavolata_app`, senza accesso, lo crea la migrazione con lo stesso proprietario). La password va nel
  gestore di password. Provato su Postgres 16 in locale, non ancora su Neon.
- ☐ Guardare nel piano scelto **quanto indietro** si può tornare con il ripristino di Neon (serve per 06 §7).

Non dare all'agente le stringhe di collegamento: contengono le password.

## 2. Collegamento del Worker al database (Hyperdrive, senza cache)

- ☐ Staging: `npx wrangler hyperdrive create tavolata-staging --caching-disabled
  --connection-string="postgres://tavolata_app_login:<password>@<host diretto>/<database>"`
- ☐ Produzione: lo stesso con `tavolata-prod` e il ramo principale.
- ☐ Controllo che la cache sia spenta: `CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… node
  tools/db/controlla-hyperdrive.mjs` (token con il permesso «Hyperdrive: Read»; deve uscire senza errori).
- → All'agente: i due **id** delle configurazioni (non sono segreti), che vanno in `wrangler.jsonc`.

## 3. Segreti del Worker

Per **ogni** ambiente (staging con `--env staging`, produzione senza), valori **diversi** fra staging e produzione:

- ☐ `AUTH_SECRET`: `openssl rand -base64 48`, poi `npx wrangler secret put AUTH_SECRET [--env staging]`. Non serve
  conservarlo: se si perde se ne fa uno nuovo (si esce da tutte le sessioni).
- ☐ **`CANCELLAZIONI_CHIAVE`** (registro delle cancellazioni: fa sì che gli account cancellati non tornino se si
  ripristina un backup):
  1. `openssl rand -base64 48` → un valore **diverso** da `AUTH_SECRET`;
  2. `npx wrangler secret put CANCELLAZIONI_CHIAVE [--env staging]` e incollarlo;
  3. **copiarlo nel gestore di password, accanto alla chiave privata dei backup** (§5), con il nome dell'ambiente:
     Cloudflare non lo fa più rileggere e chi ripristina un backup ne ha bisogno;
  4. **non cambiarlo**. Se si deve (per esempio perché è uscito), il vecchio si tiene ancora **35 giorni** nel
     gestore di password: in quel periodo un ripristino lo chiede come `CANCELLAZIONI_CHIAVE_PRECEDENTE`.
- ☐ Controllo: `npx wrangler secret list [--env staging]` mostra i nomi dei segreti (mai i valori). Se a un
  segreto manca o è debole, l'API risponde 503 e il registro del Worker dice quale (mai il valore).

## 4. Email, Turnstile, Google, Apple

- ☐ **Email**: in Cloudflare, Email Service → verificare il dominio per l'invio (SPF, DKIM, DMARC). → All'agente:
  l'indirizzo del mittente (es. `noreply@<dominio>`).
- ☐ **Turnstile**: Cloudflare → Turnstile → un widget per il dominio (e uno per lo staging). → All'agente: la
  **chiave del sito** (pubblica). La **chiave segreta**: `npx wrangler secret put TURNSTILE_SECRET_KEY [--env staging]`.
- ☐ **Google**: Google Cloud → un progetto → schermata del consenso OAuth (nome del sito, contatto, informativa) →
  credenziali «ID client OAuth» di tipo applicazione web, con origine `https://<dominio>` e indirizzo di ritorno
  `https://<dominio>/api/auth/callback/google` (e gli stessi per lo staging). → All'agente: l'**ID client**. Il
  **segreto**: `npx wrangler secret put GOOGLE_CLIENT_SECRET [--env staging]` (e l'ID con `GOOGLE_CLIENT_ID`).
- ☐ **Apple**: Apple Developer Program (99 $ l'anno) → un identificativo dei servizi («Services ID») con «Sign in with
  Apple», dominio `<dominio>` e ritorno `https://<dominio>/api/auth/callback/apple` → una chiave `.p8` per Sign in
  with Apple → il **client secret** (un JWT firmato con la `.p8`, vale al più 6 mesi). → All'agente: il Services ID.
  Il client secret: `npx wrangler secret put APPLE_CLIENT_SECRET [--env staging]`. La `.p8` nel gestore di password.
  ☐ **Promemoria a 5 mesi** per rifare il client secret: quando scade, «Accedi con Apple» smette di funzionare.

I nomi dei menu di Google e Apple possono cambiare: sono indicativi (non verificati sui pannelli di oggi).

## 5. Backup e pulizia ogni notte

Dettagli in `06-ambienti-e-rilascio.md` §7.2.

- ☐ **Chiave dei backup** sul proprio computer: `age-keygen -o tavolata-backup.key`. Il file è la chiave **privata**:
  nel gestore di password **e** in una copia fuori linea. Senza, i backup non si leggono più. Accanto, la copia di
  `CANCELLAZIONI_CHIAVE` (§3): chi ripristina ha bisogno di tutte e due.
- ☐ **R2**: un bucket privato (es. `tavolata-backup`) con **giurisdizione UE**; una regola del ciclo di vita che
  cancella dopo **30 giorni** gli oggetti con il prefisso `giornalieri/`; un token API «Object Read & Write» solo su
  quel bucket.
- ☐ **GitHub** → Settings → Environments → `produzione` (solo dal ramo predefinito). Segreti: `BACKUP_DATABASE_URL` e
  `MIGRATION_DATABASE_URL` (collegamento diretto del proprietario), `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`.
  Variabili del repository: `BACKUP_CHIAVE_PUBBLICA` (la riga «public key: age1…»), `R2_ACCOUNT_ID`, `R2_BUCKET`,
  `R2_GIURISDIZIONE=eu`.
- ☐ Accendere: `PULIZIA_ATTIVA=si` e `BACKUP_ATTIVO=si` (il backup gira su una macchina di GitHub: il dump passa
  solo dalla sua memoria, già cifrato prima di toccare il disco; GitHub va nei DPA, §7). **La pulizia va accesa prima degli account** (l'email di conferma promette
  che un account non confermato sparisce dopo un giorno).
- ☐ **Prima prova**: Actions → Database → Run workflow. Nel registro: `backup: r2://… · N tabelle · … byte` e
  `cancellati: …`; nel bucket il file.
- ☐ **Prova di ripristino** subito dopo (06 §7.3: database nuovo, `RIPRISTINO_REGISTRO_URL` verso il database in uso,
  `CANCELLAZIONI_CHIAVE` dal gestore di password), poi ogni tre mesi.

## 6. GitHub

- ☐ Settings → Code security: **avvisi di Dependabot** e **aggiornamenti di sicurezza di Dependabot** accesi.
- ☐ (Consigliato) Regola sul ramo che pubblica: prove obbligatorie prima di unire.
- ☐ Guardare le notifiche di GitHub: se il flusso della notte fallisce, GitHub manda un'email.

## 7. Testi e legale

- ☐ **Informativa** e **termini** (anche per i 14-17enni, linguaggio semplice), base giuridica, età minima: scritti
  o rivisti da un legale (07 §6). Poi l'agente cambia la versione dei testi.
- ☐ **Indirizzo di contatto** per i dati personali (con il dominio). Va nell'informativa; l'avviso «l'email del tuo
  account è cambiata» manda lì chi non riesce più a entrare.
- ☐ **DPA** con Cloudflare, Neon, GitHub; registro dei trattamenti.

## 8. Accendere

L'agente, quando i passi sopra sono fatti per lo staging: scrive gli id e le variabili pubbliche in `wrangler.jsonc`,
aggiunge i binding dei limiti di frequenza, mette `ACCOUNTS=accesi` **solo nello staging** e pubblica lo staging.
Poi, insieme:

- ☐ Registrazione con password, conferma con il codice (l'email arriva, non nella cartella spam), accesso con email e
  con nome utente, password dimenticata.
- ☐ Accesso con il codice, con Google, con Apple (anche con l'email nascosta), collegamento dal profilo.
- ☐ Una partita con l'account: compare nell'esportazione dei dati.
- ☐ Cambio dell'email dal profilo: il codice arriva al nuovo indirizzo, l'avviso al vecchio.
- ☐ Cancellazione dell'account; il giorno dopo il backup della notte e una prova di ripristino: l'account non torna.
- ☐ **Pannello di Workers Logs** (Cloudflare → Workers → il Worker dello staging → Logs), dopo le prove sopra: aprire
  qualche riga e guardare che cosa aggiunge Cloudflare a ogni richiesta (indirizzo della pagina, paese, indirizzo IP,
  altri dati della rete). Nelle nostre righe non devono esserci email, password, codici, token, cookie né indirizzi
  IP. Dire all'agente che cosa c'è: se Cloudflare tiene l'IP o altro che non serve, si spengono i log delle richieste
  e restano solo le nostre righe (07 §6).
- ☐ Telefono Android, iPhone (Safari), TV.
- ☐ **Tavoli in UE** (lo staging ha `TAVOLI_GIURISDIZIONE=eu`; in locale non si può provare): aprire un tavolo,
  giocare con un telefono e il computer fino alla fine (le mosse del computer passano dall'allarme), mettere il
  telefono in pausa un minuto e riprenderlo (torna al suo posto), una partita con l'account (compare
  nell'esportazione). Poi ripubblicare lo staging con un tavolo aperto: i telefoni restano al tavolo o ci tornano da
  soli. Se qualcosa non va: togliere la variabile dallo staging e dirlo all'agente.
- ☐ (Se possibile) una partita da fuori Europa o con una VPN lontana: le mosse non devono sembrare lente.

Solo dopo, e con il via dell'utente, la stessa cosa sulla produzione. **Nello stesso rilascio** che accende gli
account si aggiunge `TAVOLI_GIURISDIZIONE=eu` (06 §4): i tavoli aperti in quel momento finiscono, quindi va fatto
quando nessuno sta giocando, oppure dopo aver avvisato chi prova.
