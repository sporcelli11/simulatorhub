# Piattaforma online · 08 · API (contratto per l'interfaccia)

Stato: D7, 04/12/2026, ramo `infra/fondamenta`. È il contratto per chi fa le pagine (accesso, profilo): che cosa
chiamare, che cosa arriva, quali errori. **Nessuna schermata di accesso è fatta**: le pagine le disegnano PL-A e PL-B
quando l'utente lo decide. Codice: `services/api/src/` (router, rotte), prove in `test/api/` e `test/db/`.

## 1. Regole comuni

- **Stessa origine**: tutto sotto `/api/` dello stesso sito, con il cookie di sessione (`fetch` con le impostazioni
  normali: `credentials: 'same-origin'`). Niente token da tenere in JavaScript: il cookie è `HttpOnly`.
- **Entrata**: solo JSON (`content-type: application/json`), al più **16 KiB**. Uniche eccezioni: il ritorno di Apple
  (modulo) e `/api/csp` (lo mandano i browser).
- **Uscita**: sempre JSON con `cache-control: no-store` e le intestazioni di sicurezza.
- **Origin**: ogni richiesta che cambia qualcosa (POST, PATCH, DELETE) deve venire dal sito: i browser mandano
  `Origin` da soli. Da un altro sito: 403 `origine`.
- **Account spenti** (`ACCOUNTS=spenti`, oggi nel sito pubblicato): tutte le rotte di questo documento rispondono
  **503 `account-spenti`**, tranne `GET /api/stato` e `POST /api/csp`. L'interfaccia guarda prima `/api/stato` e
  non mostra niente degli account se sono spenti.
- **Limiti di frequenza** per indirizzo IP e, da entrati, anche per utente: gruppo **sensibile** 10 richieste al
  minuto (registrazione, accesso, codici, consensi, esportazione, cancellazione), gruppo **api** 120 al minuto (il
  resto). Oltre: 429 con l'intestazione `retry-after` (secondi).

### 1.1 Errori

Gli errori **nostri** hanno questa forma (il messaggio è già in italiano semplice, si può mostrare così com'è):

```json
{ "errore": "dati-non-validi", "messaggio": "Dati non validi.", "campi": [{ "campo": "nome", "messaggio": "Da 1 a 16 caratteri, senza < e >." }] }
```

| `errore` | Stato | Quando | Campi in più |
|---|---|---|---|
| `non-trovato` | 404 | rotta che non c'è, modo di entrare spento, rotta di Better Auth fuori elenco | |
| `metodo` | 405 | metodo sbagliato | intestazione `allow` |
| `configurazione` | 503 | configurazione del server non valida (il perché va solo nel registro) | |
| `account-spenti` | 503 | account spenti | |
| `troppe-richieste` | 429 | limite di frequenza; troppi codici per la stessa email (5 all'ora) | `riprovaTra` (secondi) per i codici; intestazione `retry-after` |
| `origine` | 403 | richiesta da un altro sito | |
| `tipo` | 415 | corpo che non è JSON | |
| `troppo-grande` | 413 | corpo oltre 16 KiB | |
| `json` | 400 | JSON non leggibile o non un oggetto | |
| `dati-non-validi` | 400 | dati che non rispettano lo schema, password compromessa | `campi`: `[{ campo, messaggio }]` (al più 10) |
| `non-autenticato` | 401 | serve l'accesso | |
| `vietato` | 403 | entrati, ma senza il permesso | |
| `consensi-mancanti` | 403 | l'account non ha ancora dato informativa, termini ed età | `mancanti`: `["privacy", "termini", "eta_minima"]` |
| `bloccato` | 429 | 10 password sbagliate in 15 minuti per quell'account: 15 minuti di blocco | intestazione `retry-after` |
| `riverifica` | 403 | per cancellare l'account bisogna essere entrati da meno di 10 minuti | `minuti` (10) |
| `verifica-umana` | 403 | Turnstile non superato (gettone mancante o sbagliato) | |
| `errore-interno` | 500 | errore inatteso | `rif`: codice da citare se si chiede aiuto |

Le rotte `/api/auth/*` passano prima dai nostri controlli (errori qui sopra) e poi da **Better Auth**, che ha i suoi
errori con un'altra forma: `{ "message": "…", "code": "INVALID_OTP" }` (messaggi in inglese, da **non** mostrare così:
l'interfaccia li traduce). Quelli che servono:

| `code` di Better Auth | Che cosa dire |
|---|---|
| `INVALID_EMAIL_OR_PASSWORD`, `INVALID_USERNAME_OR_PASSWORD` (401) | «Email (o nome utente) o password sbagliati.» Non dice quale dei due: va bene così |
| `EMAIL_NOT_VERIFIED` (403) | «Ti abbiamo mandato un codice per confermare l'email.» (Better Auth lo manda da solo a ogni tentativo) |
| `INVALID_OTP`, `OTP_EXPIRED`, `TOO_MANY_ATTEMPTS` | codice sbagliato, scaduto (10 minuti), troppi tentativi (5): chiedere un codice nuovo |
| `USERNAME_IS_ALREADY_TAKEN`, `USERNAME_TOO_SHORT`, `INVALID_USERNAME` | nome utente già preso, fuori misura (da 3 a 20 caratteri), con caratteri non ammessi (solo lettere, cifre, `_` e `.`) |
| `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG` | «Almeno 15 caratteri: vanno bene tre o quattro parole.» / al più 128 caratteri |
| `INVALID_CALLBACK_URL` | errore dell'interfaccia: `callbackURL` non è un percorso del sito |

Codici controllati nel pacchetto installato (better-auth 1.7.26); l'interfaccia guarda `code`, non lo stato HTTP.
L'elenco completo è nella documentazione di Better Auth. **Regola per l'interfaccia**: se la risposta ha `errore` è
nostra, se ha `code` è di Better Auth.

## 2. Stato del servizio · `GET /api/stato`

Sempre disponibile, anche con gli account spenti. Dice all'interfaccia che cosa offrire.

```json
{
  "account": "accesi",
  "tavoli": "account",
  "accessi": ["password", "codice", "google", "apple"],
  "turnstile": { "chiaveSito": "0x4AAA…" },
  "consensi": { "versioni": { "privacy": "2026-12-bozza", "termini": "2026-12-bozza", "eta_minima": "14" }, "etaMinima": 14 },
  "password": { "min": 15, "max": 128 }
}
```

- `account`: `"accesi"` o `"spenti"`; con `"spenti"` `accessi` è vuoto e `turnstile` è `null`.
- `tavoli` (G26): `"liberi"` (chiunque apre un tavolo con gli amici, come prima) o `"account"` (per aprirlo serve
  entrare; da ospite solo «Contro il computer»). È `TAVOLI_APERTURA` (`06-ambienti-e-rilascio.md` §3). Il controllo vero
  è nel server: anche se la pagina sbaglia, `POST /api/tavoli` risponde 401 `serve-account` (§5).
- `accessi`: i pulsanti da mostrare. `password` = email + nome utente + password; `codice` = codice di 6 cifre via
  email; `google`, `apple`. Ordine deciso dall'utente (G10): Google, email (codice o password), Apple.
- `turnstile`: se non è `null`, il widget di Turnstile va mostrato su **registrazione** e **richiesta dei codici**, e
  il suo gettone va nel campo `turnstile` del corpo. Script: `https://challenges.cloudflare.com/turnstile/v0/api.js`
  (quando si aggiunge, va aggiunto anche alla CSP delle pagine).
- `consensi`: le versioni dei testi di oggi (sono **bozze**: li scriverà o rivedrà un legale) e l'età minima.
- `password`: lunghezza minima e massima (NIST SP 800-63B revisione 4: almeno 15 per una password usata da sola).
  Il modulo lo dice **prima**, sotto il campo: «Almeno 15 caratteri: vanno bene tre o quattro parole.». Niente regole
  di composizione (maiuscole, numeri, simboli) e niente misuratore che le suggerisca. Accanto, la strada facile:
  «Preferisci un codice via email?» (modo `codice`).

## 3. Entrare e uscire · `/api/auth/*`

Solo queste 24 rotte di Better Auth sono aperte (elenco in `services/api/src/rotte-auth.js`, prova in
`test/api/account.test.mjs`); tutte le altre rispondono 404. Una rotta di un modo di entrare spento risponde 404.

| Rotta | Modo | Corpo | Note |
|---|---|---|---|
| `GET /api/auth/get-session` | | | `{ session, user }` oppure `null` |
| `POST /api/auth/sign-out` | | `{}` | chiude la sessione, toglie il cookie |
| `POST /api/auth/sign-up/email` | password | `{ email, password, username, consensi: { privacy: true, termini: true, eta: true }, turnstile }` | crea l'account **non confermato** e manda il codice; **non** apre la sessione. `name` facoltativo |
| `POST /api/auth/email-otp/verify-email` | | `{ email, otp }` | conferma l'email con il codice e **apre la sessione** |
| `POST /api/auth/sign-in/email` | password | `{ email, password }` | |
| `POST /api/auth/sign-in/username` | password | `{ username, password }` | |
| `POST /api/auth/is-username-available` | password | `{ username }` | `{ available: true/false }` |
| `POST /api/auth/email-otp/send-verification-otp` | vedi nota | `{ email, type, turnstile }` | `type`: `sign-in` (modo codice), `email-verification`, `forget-password` (modo password). Al più 5 codici all'ora per email |
| `POST /api/auth/sign-in/email-otp` | codice | `{ email, otp }` | entra con il codice; se l'account non c'è lo crea (**senza consensi**: vedi §4) |
| `POST /api/auth/email-otp/request-password-reset` | password | `{ email, turnstile }` | manda il codice per la nuova password |
| `POST /api/auth/email-otp/reset-password` | password | `{ email, otp, password }` | nuova password; **chiude tutte le sessioni** |
| `POST /api/auth/change-password` | password | `{ currentPassword, newPassword }` | da entrati |
| `POST /api/auth/email-otp/request-email-change` | tutti | `{ newEmail, turnstile }` | da entrati, con una sessione **fresca** (sennò 403 `riverifica`): manda il codice al nuovo indirizzo. Sempre `{ success: true }`, anche se l'indirizzo è di un altro account (§3.1) |
| `POST /api/auth/email-otp/change-email` | tutti | `{ newEmail, otp }` | da entrati: con il codice giusto l'email cambia (già confermata); se l'indirizzo aveva un account mai confermato, quello si cancella; al vecchio indirizzo va un avviso |
| `POST /api/auth/sign-in/social` | google, apple | `{ provider, callbackURL }` | risponde `{ url, redirect: true }`: il browser va a `url` |
| `GET /api/auth/callback/google`, `GET\|POST /api/auth/callback/apple` | | | ritorno dal provider (non li chiama l'interfaccia) |
| `POST /api/auth/link-social` | google, apple | `{ provider, callbackURL }` | dal profilo: collega un altro modo di entrare |
| `GET /api/auth/list-accounts` | | | modi di entrare dell'account |
| `POST /api/auth/unlink-account` | | `{ providerId }` | stacca un modo di entrare (non l'ultimo) |
| `GET /api/auth/list-sessions` | | | sessioni aperte (telefoni, computer) |
| `POST /api/auth/revoke-session` | | `{ token }` | chiude una sessione dell'elenco |
| `POST /api/auth/revoke-other-sessions` | | `{}` | chiude tutte le altre |
| `POST /api/auth/revoke-sessions` | | `{}` | «Esci da tutti i dispositivi» (G26): chiude tutte le sessioni, **anche questa**, e toglie il cookie. Risposta `{ status: true }` |

Il gettone `turnstile` serve solo se `/api/stato` ha `turnstile` non `null`; altrimenti si può omettere.
I campi nostri (`turnstile`, `consensi`) si tolgono prima di passare il corpo a Better Auth.

### 3.1 I giri, uno per uno

**Registrazione con la password** (email + nome utente + password):

1. `POST /api/auth/sign-up/email` con i tre consensi e il gettone di Turnstile. Se l'email è già usata la risposta è
   **la stessa** di un'email nuova (non si scopre chi è iscritto). Password: da 15 a 128 caratteri, nessuna regola di
   composizione (testo sotto il campo, sempre visibile: «Almeno 15 caratteri: vanno bene tre o quattro parole.»); se compare in violazioni note → 400 `dati-non-validi` con il messaggio «Questa password compare in
   violazioni di altri siti: scegline un'altra.».
2. Arriva un'email con il codice di 6 cifre (valido 10 minuti, 5 tentativi).
3. `POST /api/auth/email-otp/verify-email` con `{ email, otp }`: email confermata, sessione aperta.

Senza conferma l'account **si cancella da solo dopo un giorno** (la pulizia di ogni giorno): l'email lo dice.

**Accesso con la password**: `sign-in/email` o `sign-in/username`. Se l'email non è confermata: 403
`EMAIL_NOT_VERIFIED` e un codice nuovo parte da solo → schermata del codice (`verify-email`). Dopo 10 errori in 15
minuti: 429 `bloccato` per 15 minuti (vale anche per le email che non esistono).

**Accesso con il codice** (senza password): `send-verification-otp` con `type: "sign-in"` e Turnstile, poi
`sign-in/email-otp`. La prima volta crea l'account: poi servono i consensi (§4).

**Password dimenticata**: `request-password-reset` (o `send-verification-otp` con `type: "forget-password"`), poi
`reset-password` con codice e nuova password. Tutte le sessioni si chiudono (anche su altri telefoni): si rientra.

**Google e Apple**: `POST /api/auth/sign-in/social` con `{ provider: "google", callbackURL: "/hub/" }` → si apre
`url`. Al ritorno il browser arriva su `callbackURL` già entrato. Se qualcosa non va arriva invece su
**`/?accesso=errore&error=<codice>`**:

| `error` | Che cosa è successo | Che cosa dire |
|---|---|---|
| `account_not_linked` | c'è già un account con quell'email, ma il provider non dice che l'email è verificata | «Entra con il modo che usi di solito, poi collega Google dal profilo.» |
| `collega_dal_profilo` | email nascosta di Apple uguale a quella di un account che c'è già | «Entra come al solito e collega Apple dal profilo.» |
| altri (`state_mismatch`, `no_code`, `invalid_code`, `unable_to_get_user_info`, `email_not_found`, `unable_to_link_account`, …) | il giro con il provider non è finito (annullato, scaduto, rifiutato, il provider non ha dato l'email) | «Non è andata: riprova.» |

`callbackURL` deve essere un percorso del sito (`/…`); un indirizzo di un altro sito viene rifiutato da Better Auth
(`INVALID_CALLBACK_URL`).

**Collegare dal profilo**: `POST /api/auth/link-social` da entrati, stesso giro. Funziona anche con un'email diversa
e con l'email nascosta di Apple (lo chiede chi è già entrato).

**Cambiare l'email** (dal profilo, con qualunque modo di entrare):

1. Se la sessione ha più di 10 minuti la risposta è 403 `riverifica`: si fa rientrare l'utente («Per sicurezza
   conferma di nuovo chi sei») e si riparte.
2. `POST /api/auth/email-otp/request-email-change` con `{ newEmail, turnstile }`: risposta sempre `{ success: true }`.
   Testo: «Ti abbiamo mandato un codice al nuovo indirizzo. Se non arriva, controlla lo spam: se l'indirizzo è già
   usato da un altro account Desco, il codice non arriva.» (frase generica: non dice se quell'indirizzo è
   iscritto). Al più 5 codici all'ora per lo stesso indirizzo (429 `troppe-richieste`).
3. `POST /api/auth/email-otp/change-email` con `{ newEmail, otp }`: l'email cambia ed è già confermata (se
   l'indirizzo aveva un account mai confermato, registrato da qualcun altro, quell'account si cancella); la sessione
   resta aperta. Errori come per gli altri codici (`INVALID_OTP`, `OTP_EXPIRED`, `TOO_MANY_ATTEMPTS`).
4. Al vecchio indirizzo arriva un avviso (il nuovo mostrato a metà, `a•••@esempio.it`) con che cosa fare se non è
   stato il titolare.

**Account non confermato preso da qualcun altro** (pre-dirottamento): se qualcuno aveva registrato l'email di un altro
e il vero titolare entra con Google, Apple, il codice o la nuova password, l'account riparte da zero per il
titolare (`05-sicurezza.md` §4). Per l'interfaccia non cambia niente: il titolare entra; mancano i consensi (§4).

## 4. Il mio account · `/api/io`

Tutte da entrati (altrimenti 401 `non-autenticato`).

### `GET /api/io`

```json
{
  "utente": { "id": "…", "email": "anna@esempio.it", "emailVerificata": true, "nomeUtente": "anna", "nome": null, "creato": "2026-12-04T10:00:00.000Z" },
  "profilo": { "nome": "Anna", "avatar": null, "lingua": "it", "preferenze": {} },
  "consensiMancanti": [],
  "accessi": ["password", "google"],
  "ruoli": [],
  "sessione": { "scade": "2027-01-03T10:00:00.000Z" }
}
```

- **`consensiMancanti` non vuoto** → prima di tutto la schermata dei consensi (informativa, termini, «ho almeno 14
  anni»), poi `POST /api/io/consensi`. Succede al primo accesso con Google, Apple o il codice, e quando cambiano i
  testi. Finché mancano: il profilo non si cambia (403 `consensi-mancanti`), le partite non contano per l'account
  (si gioca da ospite) e dopo 7 giorni l'account si cancella da solo. Esportazione e cancellazione funzionano sempre.
- `profilo` è `null` finché non si salva la prima volta (il nome al tavolo di base è il nome utente o il nome dal
  provider).
- `accessi`: `password`, `google`, `apple` (il codice via email non è un «accesso» salvato: funziona sempre se il
  modo `codice` è acceso).
- `ruoli`: in più rispetto a «utente» (oggi `moderatore`, `amministratore`; nessuna rotta li usa ancora).

### `PATCH /api/io/profilo`

Corpo: almeno uno fra `nome` (da 1 a 16 caratteri, senza `<` `>` e caratteri di controllo), `avatar` (un nome da una
lista, `[a-z0-9-]`, al più 32), `lingua` (`it` o `en`), `preferenze` (oggetto: al più 30 chiavi di al più 40
caratteri; valori testo fino a 200, numero, vero/falso, `null`). Campi in più → 400. Risponde `{ "profilo": {…} }`.

### `POST /api/io/consensi`

Corpo `{ "privacy": true, "termini": true, "eta": true }` (tutti e tre `true`, nient'altro). Registra le versioni di
oggi; risponde `{ "consensiMancanti": [] }`.

### `GET /api/io/dati`

Scarica **tutti i dati** dell'account in un file JSON (`content-disposition: attachment;
filename="tavolata-i-miei-dati.json"`): utente, modi di entrare, sessioni, profilo, consensi, ruoli, statistiche,
partite, eventi di sicurezza, progressi (punti e Descoin), movimenti dei Descoin, traguardi. Niente impronte delle password, niente token, niente impronte degli IP. Gruppo
«sensibile» (10 al minuto).

### `DELETE /api/io`

Corpo `{ "conferma": "CANCELLA" }`. Serve essere **entrati da meno di 10 minuti**, altrimenti 403 `riverifica` con
`minuti: 10`: l'interfaccia chiede di rientrare (password, codice o provider) e poi riprova. Risposta
`{ "cancellato": true }` e cookie tolto. Che cosa succede ai dati: `04-modello-dati.md` §3 e `07-dati-personali.md`.

## 5. Tavoli e partite

Le rotte dei tavoli e degli schermi le serve il Worker prima dell'API (`services/signal/src/worker.js`, uguale nel
server di sviluppo) e funzionano anche con gli account spenti. I loro errori hanno la forma breve `{ "error": "…" }`
(codici, non testi da mostrare); gli errori sul WebSocket del tavolo hanno `{ t: 'errore', code, msg }` con `msg` già in
italiano. Limiti per indirizzo: 429 `{ "error": "troppe-richieste" }` con `retry-after: 60`.

### `POST /api/tavoli` (G26)

Corpo facoltativo `{ "modo": "amici" | "computer" }` (vuoto vale `amici`: le pagine di prima non mandano niente). Il
cookie di sessione va da solo (stessa origine). Risposta 201 `{ "code": "ABCDE" }`.

| Stato | `error` | Quando |
|---|---|---|
| 401 | `serve-account` | `tavoli: "account"`, modo `amici`, e manca un account **confermato con i consensi di oggi** |
| 400 | `modo`, `json` | modo sconosciuto, corpo che non è un oggetto JSON |
| 413 | `troppo-grande` | corpo oltre 1 KiB |
| 403 | (testo) | richiesta da un altro sito (`Origin`) |
| 429 | `troppe-richieste` | più di 10 tavoli al minuto dallo stesso indirizzo (gruppo sensibile) |

- Con `tavoli: "account"` e modo `computer` da ospite il tavolo nasce **da solo**: la vista dice `table.solo: true`,
  la pagina non mostra «Invita», il server non fa sedere una seconda persona (sotto). Con un account il tavolo non è da
  solo, in tutti e due i modi.
- Con un account confermato (in tutti e due i casi) il tavolo ha un **proprietario**: l'id dell'utente, che resta nel
  Durable Object e non esce mai nelle viste. Quando il suo telefono si presenta (`ciao`) è lui il capotavola; se resta
  scollegato più di 60 secondi il ruolo passa a un altro, come prima, e torna a lui quando rientra.

### `GET /api/tavoli/CODICE` e il WebSocket `/api/tavoli/CODICE/ws?role=tv|p`

Come prima; in più il limite per indirizzo del gruppo api (120 al minuto, GET e aperture del WebSocket insieme).

Messaggi nuovi sul WebSocket del tavolo:

| Da chi | Messaggio | Risposta |
|---|---|---|
| telefono, al tavolo da solo | `ciao` di una persona nuova | `{ t: 'errore', code: 'tavolo-solo', msg: 'A questo tavolo si gioca da soli contro il computer: non si siede nessun altro.' }` |
| telefono con lo stesso account del posto, il cui telefono di prima **non** è collegato | `ciao` (chiave nuova) | riprende quel posto, senza codice del posto (mai per gli ospiti) |
| capotavola | `{ t: 'collega-tv', schermo: 'WXYZ' }` | `{ t: 'tv-collegata' }`, e la TV va al tavolo |
| | | errori `code`: `capotavola` (non sei il capotavola), `tv-codice` (sbagliato, scaduto o già usato), `tv-assente` (la TV non aspetta più), `tv-non-risponde`, `tv-tentativi` (10 codici sbagliati a questo tavolo: da qui la TV si collega solo con il codice del tavolo), `tv-online` (gioco nel browser, senza server) |

Nella vista (`stato`): `table.solo: true` solo al tavolo da solo.

### Collegare la TV · `POST /api/schermi` e `/api/schermi/CODICE/ws` (G26, `10-account-e-tavoli.md` §5)

1. La TV chiama `POST /api/schermi` (senza corpo): 201 `{ "codice": "WXYZ", "scadeTra": 600 }` (secondi). 4 lettere
   senza I e O. Gruppo sensibile (10 al minuto per indirizzo).
2. La TV apre il WebSocket `/api/schermi/WXYZ/ws?schermo=<segno della pagina>` (lo stesso segno dei tavoli: la stessa
   pagina che si ricollega prende il posto del collegamento di prima). Riceve `{ t: 'attesa', codice, scadeTra }`
   (millisecondi che restano). Codice che non c'è o scaduto: 404. Al più 2 collegamenti per codice (429). Battito
   `ping` → `pong` come al tavolo.
3. La TV mostra il codice e il QR (`https://desco.games/#/collega/WXYZ`); il capotavola manda `collega-tv`.
4. La TV riceve `{ t: 'vai', tavolo: 'ABCDE' }` e il collegamento si chiude: apre `#/tv/ABCDE` come ogni TV. Il codice
   vale una volta sola.
5. Passati 10 minuti senza abbinamento: `{ t: 'scaduto' }` e chiusura. La TV chiede un codice nuovo.

### Partite

Non c'è niente da chiamare: le partite le scrive **solo il tavolo**, e non esiste una rotta per mandare risultati.

- Il telefono apre il WebSocket del tavolo come oggi (`/api/tavoli/<CODICE>/ws`): il browser manda da solo il cookie
  (stessa origine). Il server legge la sessione **all'apertura**; il client non può dire chi è (le intestazioni
  `x-desco-utente`, `x-desco-sessione`, `x-desco-proprietario` e `x-desco-solo` mandate dal browser si tolgono sempre:
  le scrive solo il Worker, `services/table/src/durable.js`).
- A fine partita il posto conta per l'account se: email confermata, consensi di oggi dati, la sessione con cui ha
  aperto il tavolo è ancora aperta. Altrimenti è un ospite (il gioco non cambia).
- Chi entra a partita già aperta deve **riaprire il collegamento** (ricaricare la pagina del telefono) perché la
  partita successiva conti per l'account: la sessione si legge solo all'apertura.
- G14 («Poi»): nella stessa transazione il tavolo scrive punti esperienza, Descoin e traguardi di ogni account
  (`services/api/src/progressi.js`, regole in `packages/giocatore/src/progressi.js`), e gli ospiti con il codice
  anonimo del telefono (`guest_players`: codice, nome, animale). Una partita di soli ospiti si scrive solo se è fra
  persone (niente computer) con almeno due ospiti.

### `GET /api/io/progressi` (G14)

`{ xp, livello: { livello, dentro, serve }, descoin, traguardi: [{ id, nome, descoin, preso }], movimenti: [{ motivo,
traguardo, descoin, quando, gioco }], ultimaPartita: { gioco, finita, descoin, traguardi } | null }`. La prima volta crea
la riga con i 500 Descoin d'inizio. Chiede i consensi di oggi (403 `consensi-mancanti`). Niente id di partite o utenti.

### `GET /api/io/amici?gioco=<id>&periodo=settimana|mese` (G14)

Come le classifiche, ma solo tu e chi si è seduto al tuo tavolo negli ultimi 90 giorni; basta una partita. La tua riga
ha `io: true`.

### `POST /api/io/ospite` (G14)

Corpo `{ "chiave": "<32 cifre esadecimali>" }`: la chiave del telefono. Il server ne ricava il codice dell'ospite e
sposta sull'account le sue partite e statistiche, poi cancella il codice. Risposta `{ partite }`. Gruppo «sensibile».

### `GET /api/sfida?giorno=AAAA-MM-GG` (G14)

Pubblica, 503 con gli account spenti. Di base oggi (ora italiana). `{ giorno, gioco, righe: [{ posto, nome, animale,
esito, punti }] }`. Lo stato della tua sfida di oggi è in `GET /api/io/progressi` (`sfida`).

### `GET /api/classifiche?gioco=<id>&periodo=settimana|mese` (G14)

Pubblica (non serve entrare), ma 503 con gli account spenti. Solo le partite fra persone (nessun computer al tavolo)
della settimana (da lunedì) o del mese, ora italiana; entra chi ne ha giocate almeno 10; prime 50 righe per vittorie.
`{ gioco, periodo, minimo, righe: [{ posto, nome, animale, ospite, partite, vinte }] }`: né id, né email, né codici.

## 6. Segnalazioni della CSP · `POST /api/csp`

Le mandano i browser (CSP in sola segnalazione, `apps/public/_headers`): `application/csp-report`,
`application/reports+json` o `application/json`, al più 8 KiB, senza controllo di `Origin`. Risponde 204. Nel
registro va solo un riassunto senza dati personali. L'interfaccia non la chiama.

## 7. Durate e limiti in breve

| Che cosa | Quanto |
|---|---|
| Sessione | 30 giorni, rinnovata al più una volta al giorno |
| Sessione «fresca» per cancellare l'account o cambiarne l'email | 10 minuti |
| Codice via email | 6 cifre, 10 minuti, 5 tentativi; al più 5 codici all'ora per email (per il cambio: per il nuovo indirizzo) |
| Password | da 15 a 128 caratteri, nessuna regola di composizione; 10 errori in 15 minuti → 15 minuti di blocco |
| Limiti di frequenza | sensibile 10/minuto, api 120/minuto, per IP e per utente; tavoli: apertura e codici della TV sensibile, GET e WebSocket api, per IP |
| Codice di abbinamento della TV | 4 lettere, 10 minuti, una volta sola; al più 10 codici sbagliati per tavolo |
| Corpo | 16 KiB (CSP 8 KiB) |
| Account non confermato | cancellato dopo 1 giorno, o prima se il titolare dell'indirizzo lo usa per il suo account (cambio dell'email) |
| Account senza consensi | cancellato dopo 7 giorni |
