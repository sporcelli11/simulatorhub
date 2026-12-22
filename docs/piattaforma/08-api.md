# Piattaforma online · 08 · API (contratto per l'interfaccia)

Stato: D7, 04/12/2026, ramo `infra/fondamenta`; rifatto il 18/12/2026 per **G27** (l'account come nelle piattaforme
comuni: «Accedi» con email e password, «Registrati» con un modulo solo, link per email; niente codici di 6 cifre e
niente nome utente). È il contratto per chi fa le pagine (accesso, profilo): che cosa chiamare, che cosa arriva, quali
errori. Le pagine sono in `apps/hub/src/conto.js`. Codice: `services/api/src/` (router, rotte), prove in `test/api/` e
`test/db/`.

## 1. Regole comuni

- **Stessa origine**: tutto sotto `/api/` dello stesso sito, con il cookie di sessione (`fetch` con le impostazioni
  normali: `credentials: 'same-origin'`). Niente token da tenere in JavaScript: il cookie è `HttpOnly`.
- **Entrata**: solo JSON (`content-type: application/json`), al più **16 KiB**. Uniche eccezioni: il ritorno di Apple
  (modulo) e `/api/csp` (lo mandano i browser).
- **Uscita**: sempre JSON con `cache-control: no-store` e le intestazioni di sicurezza.
- **Origin**: ogni richiesta che cambia qualcosa (POST, PATCH, DELETE) deve venire dal sito: i browser mandano
  `Origin` da soli. Da un altro sito: 403 `origine`.
- **Account spenti** (`ACCOUNTS=spenti`; nel sito pubblicato sono accesi dal 19/12/2026): tutte le rotte di questo documento rispondono
  **503 `account-spenti`**, tranne `GET /api/stato` e `POST /api/csp`. L'interfaccia guarda prima `/api/stato` e
  non mostra niente degli account se sono spenti.
- **Limiti di frequenza** per indirizzo IP e, da entrati, anche per utente: gruppo **sensibile** 10 richieste al
  minuto (le rotte di `/api/auth/*` che registrano, fanno entrare, mandano link, cambiano password o email e chiudono
  sessioni; poi consensi, esportazione, cancellazione), gruppo **api** 120 al minuto (il resto, con `get-session`,
  `sign-out`, `list-accounts` e `list-sessions`). Oltre: 429 con l'intestazione `retry-after` (secondi).

### 1.1 Errori

Gli errori **nostri** hanno questa forma (il messaggio è già in italiano semplice, si può mostrare così com'è):

```json
{ "errore": "dati-non-validi", "messaggio": "Scrivi il cognome.", "campi": [{ "campo": "cognome", "messaggio": "Scrivi il cognome." }] }
```

| `errore` | Stato | Quando | Campi in più |
|---|---|---|---|
| `non-trovato` | 404 | rotta che non c'è, modo di entrare spento, rotta di Better Auth fuori elenco | |
| `metodo` | 405 | metodo sbagliato | intestazione `allow` |
| `configurazione` | 503 | configurazione del server non valida (il perché va solo nel registro) | |
| `account-spenti` | 503 | account spenti | |
| `troppe-richieste` | 429 | limite di frequenza; più di 5 email all'ora per lo stesso indirizzo (link per confermare l'email, per la password nuova, per il nuovo indirizzo) | `riprovaTra` (secondi, 3600 per le email); intestazione `retry-after` |
| `origine` | 403 | richiesta da un altro sito | |
| `tipo` | 415 | corpo che non è JSON | |
| `troppo-grande` | 413 | corpo oltre 16 KiB | |
| `json` | 400 | JSON non leggibile o non un oggetto | |
| `dati-non-validi` | 400 | dati che non rispettano lo schema o le regole dei campi (`packages/giocatore/src/anagrafica.js`), password compromessa, «Manda di nuovo» con l'email già confermata | `campi`: `[{ campo, messaggio }]` (al più 10) |
| `non-autenticato` | 401 | serve l'accesso | |
| `vietato` | 403 | entrati, ma senza il permesso | |
| `consensi-mancanti` | 403 | l'account non ha accettato informativa e termini nella versione di oggi | `mancanti`: `["privacy", "termini"]` |
| `bloccato` | 429 | 10 password sbagliate in 15 minuti per quell'email: 15 minuti di blocco | intestazione `retry-after` |
| `password-sbagliata` | 403 | cambio dell'email o cancellazione dell'account con la password sbagliata o mancante | |
| `riverifica` | 403 | per cancellare un account **senza password** (Google, Apple) bisogna essere entrati da meno di 10 minuti | `minuti` (10) |
| `link-scaduto` | 400 | link per il nuovo indirizzo chiesto prima di una presa di possesso, di una password nuova o di un cambio della password (§3.1) | |
| `dati-mancanti` | 403 | pensato per un account senza i dati personali; oggi nessuna rotta lo usa (i dati li chiede la pagina, §4) | |
| `verifica-umana` | 403 | Turnstile non superato (gettone mancante o sbagliato) | |
| `errore-interno` | 500 | errore inatteso | `rif`: codice da citare se si chiede aiuto |

Le rotte `/api/auth/*` passano prima dai nostri controlli (errori qui sopra) e poi da **Better Auth**, che ha i suoi
errori con un'altra forma: `{ "message": "…", "code": "INVALID_TOKEN" }` (messaggi in inglese, da **non** mostrare
così: l'interfaccia li traduce). Quelli che servono:

| `code` di Better Auth | Dove | Che cosa dire |
|---|---|---|
| `INVALID_EMAIL_OR_PASSWORD` (401) | «Accedi» | «Email o password sbagliate.» Non dice quale dei due né se l'account c'è: va bene così |
| `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` (422) | «Registrati» | «Con questa email c’è già un account. Accedi, o usa «Password dimenticata?».» |
| `INVALID_TOKEN` (400) | password nuova | «Il link non vale più: dura un’ora e si usa una volta sola. Chiedine uno nuovo.» |
| `TOKEN_EXPIRED` (401) | conferma dell'email | il link è scaduto (vale 3 giorni): se ne chiede uno nuovo dal profilo |
| `INVALID_TOKEN`, `USER_NOT_FOUND` (401) | conferma dell'email | «Questo link non vale più.» (link falso, oppure account cancellato) |
| `INVALID_USER` (401) | conferma del nuovo indirizzo | il link è di un account diverso da quello entrato su questo dispositivo |
| `INVALID_PASSWORD` (400) | cambio della password | «La password di adesso è sbagliata.» |
| `CREDENTIAL_ACCOUNT_NOT_FOUND` (400) | cambio della password | l'account non ha una password (Google, Apple): la pagina non mostra la voce «Password» |
| `PASSWORD_TOO_SHORT`, `PASSWORD_TOO_LONG` (400) | | quasi mai: le stesse misure (da 8 a 128) le controlla prima il nostro server (`dati-non-validi`) |
| `INVALID_CALLBACK_URL` | | errore dell'interfaccia: `callbackURL` non è un percorso del sito |

Codici controllati nel pacchetto installato (better-auth 1.7.29); l'interfaccia guarda `code`, non lo stato HTTP.
L'elenco completo è nella documentazione di Better Auth. **Regola per l'interfaccia**: se la risposta ha `errore` è
nostra, se ha `code` è di Better Auth.

## 2. Stato del servizio · `GET /api/stato`

Sempre disponibile, anche con gli account spenti. Dice all'interfaccia che cosa offrire.

```json
{
  "account": "accesi",
  "tavoli": "account",
  "accessi": ["password"],
  "turnstile": { "chiaveSito": "0x4AAA…" },
  "consensi": { "versioni": { "privacy": "2026-12-v2", "termini": "2026-12-v2" }, "etaMinima": 14 },
  "password": { "min": 8, "max": 128 }
}
```

- `account`: `"accesi"` o `"spenti"`; con `"spenti"` `accessi` è vuoto e `turnstile` è `null`.
- `tavoli` (G26): `"liberi"` (chiunque apre un tavolo con gli amici, come prima) o `"account"` (per aprirlo serve
  entrare; da ospite solo «Contro il computer»). È `TAVOLI_APERTURA` (`06-ambienti-e-rilascio.md` §3). Il controllo vero
  è nel server: anche se la pagina sbaglia, `POST /api/tavoli` risponde 401 `serve-account` (§5).
- `accessi` (G27): i modi di entrare accesi con `ACCESSI` (`services/api/src/config.js`). `password` (email e
  password) c'è sempre: senza, la configurazione non è valida. `google` e `apple` si accendono uno per uno e sono strade
  in più, sotto il modulo di «Accedi» («oppure», «Accedi con Google»), mai le sole. Il codice di 6 cifre via email
  (G10) non esiste più: `ACCESSI` con `codice` rende la configurazione non valida.
- `turnstile`: se non è `null`, il widget di Turnstile va mostrato su **«Registrati»** e **«Password dimenticata?»**, e
  il suo gettone va nel campo `turnstile` del corpo. Script: `https://challenges.cloudflare.com/turnstile/v0/api.js`
  (quando si aggiunge, va aggiunto anche alla CSP delle pagine).
- `consensi`: le versioni di oggi dell'informativa e dei termini (`services/api/src/consensi.js`; sono **bozze**: li
  scriverà o rivedrà un legale) e l'età minima. I 14 anni non sono più una spunta: li dice la data di nascita.
- `password`: da 8 a 128 caratteri (OWASP ASVS 5.0, 6.2.1 e 6.2.9), senza regole di composizione (maiuscole, numeri,
  simboli) e senza misuratore che le suggerisca; il server rifiuta le password già uscite in violazioni note (Have I
  Been Pwned). Il modulo lo dice **prima**, sotto il campo: «Almeno 8 caratteri. Va bene anche una frase.».

### 2.1 Sveglia del database · `GET /api/sveglia`

Pubblica, senza corpo, gruppo **api**. Fa una domanda vuota al database (`SELECT 1`) e risponde **204**. La pagina la
chiama quando si aprono «Accedi», «Registrati» e «Password dimenticata?», al massimo una volta ogni 4 minuti
(`apps/hub/src/conto.js`, `sveglia`): il database del piano gratuito di Neon si ferma dopo 5 minuti senza domande e la
prima domanda dopo aspetta circa un secondo in più (19/12/2026: 1,1 s da fermo, 0,13 s da sveglio). Così si sveglia
mentre si scrive. Con gli account spenti: 503 `account-spenti`.

Sempre per la velocità, `GET /api/stato` e `GET /api/io` partono appena la pagina si apre, prima del programma
(`apps/public/presto.js`); la pagina usa quelle risposte una volta sola, entro 20 secondi (`apps/hub/src/presto.js`).

## 3. Entrare e uscire · `/api/auth/*`

Solo queste 20 rotte di Better Auth sono aperte (elenco in `services/api/src/rotte-auth.js`, prova in
`test/api/account.test.mjs`); tutte le altre rispondono 404 (anche `sign-in/username` e le rotte dei codici di prima di
G27). Una rotta di un modo di entrare spento risponde 404. «Da entrati» vuol dire che senza sessione la risposta è 401
`non-autenticato`.

| Rotta | Modo | Corpo | Note |
|---|---|---|---|
| `GET /api/auth/get-session` | | | `{ session, user }` oppure `null` |
| `POST /api/auth/sign-out` | | `{}` | «Esci»: chiude la sessione, toglie il cookie |
| `POST /api/auth/sign-up/email` | password | `{ nome, cognome, nascita, nazionalita, citta, email, password, consensi: { privacy: true, termini: true, marketing }, turnstile }` | «Registrati»: crea l'account **non confermato**, **apre subito la sessione** (`{ token, user }`) e manda il link per confermare l'email. `marketing` (le novità via email) è facoltativo |
| `POST /api/auth/sign-in/email` | password | `{ email, password }` | «Accedi», anche con l'email ancora da confermare |
| `GET /api/auth/verify-email?token=<gettone>` | | | il link dell'email: conferma l'indirizzo o il nuovo indirizzo. La chiama la pagina `#/conferma-email/<gettone>` |
| `POST /api/auth/send-verification-email` | | `{}` | da entrati: «Manda di nuovo» il link, sempre all'indirizzo dell'account (un `email` nel corpo non conta). Già confermata: 400 `dati-non-validi` |
| `POST /api/auth/request-password-reset` | password | `{ email, turnstile }` | «Password dimenticata?»: manda il link. Risposta uguale se l'account non c'è |
| `POST /api/auth/reset-password` | password | `{ token, newPassword }` | la password nuova con il gettone del link; **chiude tutte le sessioni** |
| `POST /api/auth/change-password` | password | `{ currentPassword, newPassword, revokeOtherSessions }` | da entrati; `revokeOtherSessions` chiude gli altri dispositivi |
| `POST /api/auth/change-email` | | `{ newEmail, password }` | da entrati: manda il link al nuovo indirizzo. `password` serve a chi ha una password. Sempre `{ status: true }`, anche se l'indirizzo è di un altro account |
| `POST /api/auth/sign-in/social` | google, apple | `{ provider, callbackURL }` | risponde `{ url, redirect: true }`: il browser va a `url` |
| `GET /api/auth/callback/google`, `GET\|POST /api/auth/callback/apple` | google, apple | | ritorno dal fornitore (non li chiama l'interfaccia) |
| `POST /api/auth/link-social` | google, apple | `{ provider, callbackURL }` | da entrati, dal profilo: collega un altro modo di entrare |
| `GET /api/auth/list-accounts` | | | da entrati: i modi di entrare dell'account |
| `POST /api/auth/unlink-account` | | `{ providerId }` | da entrati: stacca un modo di entrare (non l'ultimo) |
| `GET /api/auth/list-sessions` | | | da entrati: sessioni aperte (telefoni, computer) |
| `POST /api/auth/revoke-session` | | `{ token }` | da entrati: chiude una sessione dell'elenco |
| `POST /api/auth/revoke-other-sessions` | | `{}` | da entrati: chiude tutte le altre |
| `POST /api/auth/revoke-sessions` | | `{}` | «Esci da tutti i dispositivi» (G26): chiude tutte le sessioni, **anche questa**, e toglie il cookie. Risposta `{ status: true }` |

Il gettone `turnstile` serve solo se `/api/stato` ha `turnstile` non `null`; altrimenti si può omettere.
I campi nostri (`turnstile`, `consensi`, `nome`, `cognome`, `nascita`, `nazionalita`, `citta` e la `password` del cambio
dell'email) restano nel nostro server: Better Auth riceve solo i suoi (alla registrazione il suo `name` è il nome).

### 3.1 I giri, uno per uno

Le pagine (`apps/hub/src/conto.js`): `#/accedi`, `#/registrati`, `#/password-dimenticata`,
`#/nuova-password/<gettone>`, `#/conferma-email/<gettone>`, `#/profilo` con `/dati`, `/email`, `/password`,
`/preferenze`, `/dispositivi`, `/cancella`. `#/account[/…]` è la strada di prima (G26) e porta alla pagina nuova
(`#/account/tavolo` ad «Accedi», `#/account/profilo` alle preferenze, il resto al profilo o alla sua pagina con lo
stesso nome). La TV non mostra mai queste pagine: dice «Sulla TV non serve un account. Accedi dal telefono: la TV
mostra il tavolo.».

**Registrati** (un modulo solo):

1. `POST /api/auth/sign-up/email` con nome, cognome, data di nascita (`AAAA-MM-GG`), nazionalità (codice ISO 3166-1
   alfa-2, per esempio `IT`), città, email, password, i due consensi (più `marketing` se scelto) e il gettone di
   Turnstile. Il server controlla ogni campo con le regole di `packages/giocatore/src/anagrafica.js`, le stesse del
   modulo: nome e cognome fino a 50 caratteri (lettere, spazi, apostrofo, trattino), città fino a 80, data vera e non
   prima del 1900, **almeno 14 anni compiuti** (giorno italiano). I campi sbagliati arrivano tutti insieme: 400
   `dati-non-validi` con `campi` e i messaggi da mettere sotto i campi (per esempio «Per creare un account servono
   almeno 14 anni. Puoi giocare lo stesso come ospite.»).
2. Poi la password: da 8 a 128 caratteri; se compare fra le password rubate ad altri siti → 400 `dati-non-validi` con
   il messaggio «Questa password compare tra quelle rubate ad altri siti: scegline un’altra.». Se il servizio di
   controllo non risponde si va avanti (lo si scrive nel registro).
3. Email già usata: 422 `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`. Qui la risposta dice che l'indirizzo è già iscritto,
   come nelle piattaforme comuni; «Password dimenticata?» e il cambio dell'email invece non lo dicono.
4. Risposta 200 `{ token, user }`: si è già dentro (cookie). Il server salva cognome, data di nascita, nazionalità e
   città, crea il profilo (nome al tavolo = il nome, al più 16 caratteri) e scrive i consensi.
5. Parte da sola l'email «Conferma la tua email» con il link `https://<sito>/#/conferma-email/<gettone>`, che vale
   **3 giorni** (il gettone è firmato e sta dopo il «#», quindi non arriva nei registri dei server). La pagina chiama
   `GET /api/auth/verify-email?token=<gettone>`: 200 `{ status: true, user: null }`, l'email è confermata e chi ha
   toccato il link è dentro anche se lo apre su un altro dispositivo. Toccato una seconda volta: di nuovo 200, ma non
   apre più sessioni. Errori: 401 `TOKEN_EXPIRED` (scaduto), 401 `INVALID_TOKEN` o `USER_NOT_FOUND`.
6. La conferma non ferma niente: con l'email da confermare si gioca e si aprono tavoli. Le partite entrano nelle
   statistiche, nei punti, nei Descoin e nelle classifiche solo dopo la conferma (§5, «Partite»). Il profilo mostra
   «Conferma la tua email» con «Manda di nuovo» (`send-verification-email`, al più 5 link all'ora per indirizzo: 429
   `troppe-richieste` con `riprovaTra: 3600`).
7. Senza conferma l'account **si cancella da solo dopo 7 giorni** (la pulizia di ogni giorno): l'email lo dice.

**Accedi**: `POST /api/auth/sign-in/email` con `{ email, password }`. Un'email scritta male (per esempio `anna@`) ha
400 `dati-non-validi` sul campo `email` e non arriva nemmeno al database. Email o password sbagliate: 401
`INVALID_EMAIL_OR_PASSWORD`, uguale se l'account non c'è. Dopo 10 errori in 15 minuti per quell'email: 429 `bloccato`
per 15 minuti (vale anche per le email che non esistono). Riuscito: 200, sessione aperta e contatore azzerato; si entra
anche con l'email da confermare. Dopo l'entrata la pagina legge `GET /api/io`: se mancano consensi o dati, «Completa i
dati» (§4); altrimenti torna alla pagina di prima, oppure apre il tavolo che si voleva aprire (G26: l'azione resta in
sospeso sul telefono per 30 minuti, anche dopo il giro da Google o Apple).

**Password dimenticata?**:

1. `POST /api/auth/request-password-reset` con `{ email, turnstile }`: 200 sempre, anche se l'account non c'è. Al più 5
   link all'ora per indirizzo (429 `troppe-richieste`, `riprovaTra: 3600`). Email scritta male: 400.
2. Arriva il link `https://<sito>/#/nuova-password/<gettone>`: vale **un'ora** e **una volta sola**.
3. La pagina manda `POST /api/auth/reset-password` con `{ token, newPassword }` (stesse regole e stesso controllo delle
   password rubate). 200 `{ status: true }`: **tutte le sessioni si chiudono**, anche quella del dispositivo che ha
   cambiato la password; si rientra con «Accedi». Link sbagliato, scaduto o già usato: 400 `INVALID_TOKEN`.
4. Se l'account non era confermato, chi ha usato il link ne prende possesso (sotto).

**Google e Apple** (oggi spenti; se si accendono sono strade in più): `POST /api/auth/sign-in/social` con
`{ provider: "google", callbackURL: "/" }` → si apre `url`. Al ritorno il browser arriva su `callbackURL` già entrato.
La prima volta l'account nasce con il solo nome di battesimo e senza consensi: `GET /api/io` ha `consensiMancanti` e
`datiMancanti` non vuoti e la pagina mostra «Completa i dati» (§4). Se qualcosa non va il browser arriva invece su
**`/?accesso=errore&error=<codice>`**:

| `error` | Che cosa è successo | Che cosa dire |
|---|---|---|
| `account_not_linked` | c'è già un account con quell'email, ma il fornitore non dice che l'email è verificata | «Accedi con email e password, poi collega Google dal profilo.» |
| `collega_dal_profilo` | email nascosta di Apple uguale a quella di un account che c'è già | «Accedi con email e password e collega Apple dal profilo.» |
| altri (`state_mismatch`, `no_code`, `invalid_code`, `unable_to_get_user_info`, `email_not_found`, `unable_to_link_account`, …) | il giro con il fornitore non è finito (annullato, scaduto, rifiutato, il fornitore non ha dato l'email) | «Non è andata: riprova.» |

`callbackURL` deve essere un percorso del sito (`/…`); un indirizzo di un altro sito viene rifiutato da Better Auth
(`INVALID_CALLBACK_URL`).

**Collegare dal profilo**: `POST /api/auth/link-social` da entrati, stesso giro. Funziona anche con un'email diversa
e con l'email nascosta di Apple (lo chiede chi è già entrato).

**Cambiare la password** (`#/profilo/password`, solo per chi ha una password): `POST /api/auth/change-password` con
`{ currentPassword, newPassword, revokeOtherSessions }`. La password nuova ha le stesse regole e lo stesso controllo
delle password rubate. Password di adesso sbagliata: 400 `INVALID_PASSWORD`. La pagina propone «Esci dagli altri
dispositivi», già spuntato.

**Cambiare l'email** (`#/profilo/email`):

1. `POST /api/auth/change-email` con `{ newEmail, password }`. La password si chiede a chi ne ha una: sbagliata o
   mancante → 403 `password-sbagliata`. Un account senza password (Google, Apple) non la manda. Email scritta male:
   400 `dati-non-validi`. Lo stesso indirizzo di adesso: 400 di Better Auth senza `code` (la pagina lo ferma prima: «È
   già la tua email.»). Al più 5 link all'ora per il nuovo indirizzo (429 `troppe-richieste`).
2. Risposta sempre `{ status: true }`: se l'indirizzo è già di un altro account il link non parte, così non si scopre
   chi è iscritto. Testo della pagina: «Ti abbiamo mandato un link a <nuovo indirizzo>: l’email cambia quando lo
   tocchi.».
3. Al nuovo indirizzo arriva «Conferma il nuovo indirizzo» con un link `#/conferma-email/<gettone>` (3 giorni). La
   pagina chiama `verify-email`: 200 `{ status: true, user: {…} }` (con `user`: era un cambio d'indirizzo). L'email
   cambia ed è confermata; la sessione resta aperta. Toccato da un dispositivo entrato con un altro account: 401
   `INVALID_USER`.
4. Al vecchio indirizzo arriva un avviso senza link (il nuovo mostrato a metà, `a•••@esempio.it`) con che cosa fare se
   non è stato il titolare.
5. Un link chiesto **prima** di una presa di possesso, di una password nuova con il link o di un cambio della password
   non vale più: 400 `link-scaduto` («Questo link non vale più: chiedine uno nuovo.»). Il link non è nel database (è
   firmato): il server confronta l'ora del link con gli eventi di sicurezza dell'account, al secondo.

**Account non confermato preso dal titolare dell'email** (pre-dirottamento): se qualcuno ha registrato l'email di un
altro, il vero titolare riprende l'account con «Password dimenticata?» (il link dimostra che ha l'email) oppure, se
accesi, con Google o Apple, quando dicono che l'email è verificata. L'account riparte da zero come se fosse nuovo: si
chiudono tutte le sessioni, si cancellano i link ancora validi, si tolgono gli altri modi di entrare (con il link resta
solo la password appena scelta), si azzerano nome (con Google o Apple resta il nome di battesimo che danno loro),
cognome, data di nascita, nazionalità, città, profilo (nome al tavolo «Giocatore» o quel nome di battesimo) e consensi;
l'email diventa confermata. Evento `presa_di_possesso` (`prendiPossesso` in `services/api/src/auth.js`,
`05-sicurezza.md` §4). Partite e statistiche non ci sono da azzerare: si scrivono solo per gli account confermati. Per
l'interfaccia: dopo l'entrata `GET /api/io` ha `consensiMancanti` e `datiMancanti` non vuoti e la pagina mostra
«Completa i dati». Un account già confermato non si azzera mai: la password nuova cambia solo la password e chiude le sessioni.
Rischio residuo: chi tocca il link «Conferma la tua email» di un account che non ha creato lo conferma così com'è, con
la password di chi l'ha creato; da lì «Password dimenticata?» cambia la password e chiude le sessioni, ma non azzera
più i dati. L'email lo dice: «Se non hai creato tu l’account, non toccare il link e ignora questa email».

## 4. Il mio account · `/api/io`

Tutte da entrati (altrimenti 401 `non-autenticato`). I dati sono sempre e solo quelli di chi chiama.

### `GET /api/io`

```json
{
  "utente": { "id": "…", "email": "anna@esempio.it", "emailVerificata": false, "nome": "Anna", "cognome": "Rossi",
              "nascita": "1990-05-12", "nazionalita": "IT", "citta": "Torino", "creato": "2026-12-18T10:00:00.000Z" },
  "profilo": { "nome": "Anna", "avatar": "volpe", "lingua": "it", "preferenze": {} },
  "consensiMancanti": [],
  "datiMancanti": [],
  "novita": false,
  "accessi": ["password"],
  "ruoli": [],
  "sessione": { "scade": "2027-01-17T10:00:00.000Z" }
}
```

- `utente`: email, `emailVerificata` e i dati personali della registrazione (`nascita` come `AAAA-MM-GG`, `nazionalita`
  come codice ISO); un dato che manca arriva come testo vuoto. Con `emailVerificata: false` il profilo mostra «Conferma
  la tua email» con «Manda di nuovo», e le partite non contano per l'account.
- **`consensiMancanti` non vuoto** (`["privacy", "termini"]`) → prima di tutto «Completa i dati» (o «Prima di
  continuare», se mancano solo i consensi) con le due spunte, poi `POST /api/io/consensi`. Succede al primo accesso con
  Google o Apple, dopo una presa di possesso, quando cambiano le versioni dei testi e per gli account di prima di G27.
  Finché mancano: profilo e dati personali non si cambiano (403 `consensi-mancanti`), con `tavoli: "account"` non si
  apre un tavolo con gli amici (401 `serve-account`, §5), le partite non contano per l'account e
  `GET /api/io/progressi` risponde 403. Un account senza nessun consenso registrato si cancella da solo 7 giorni dopo
  la sua nascita. Esportazione, novità, uscita e cancellazione funzionano sempre.
- **`datiMancanti` non vuoto** (fra `nome`, `cognome`, `nascita`, `nazionalita`, `citta`) → «Completa i dati» con quei
  campi, poi `PATCH /api/io/anagrafica`. Succede al primo accesso con Google o Apple, dopo una presa di possesso e per
  gli account di prima di G27. La pagina non va avanti finché mancano; il server non ferma le altre rotte (il codice
  `dati-mancanti` oggi non si usa), ma senza data di nascita, con `tavoli: "account"`, non si apre un tavolo con gli
  amici (401 `serve-account`).
- `novita`: `true` se l'account ha detto sì alle email con le novità di Desco e non l'ha ritirato.
- `profilo`: nome al tavolo (alla registrazione è il nome, al più 16 caratteri; «Giocatore» se non c'è un nome), avatar,
  lingua, preferenze. Un account nuovo ha l'avatar di base `pedina-rossa`, che non è un animale: dopo l'entrata la
  pagina salva sul profilo l'animale e il nome scelti sul telefono, se l'account ha ancora quelli di base. È `null` solo
  se manca la riga del profilo.
- `accessi`: `password`, `google`, `apple`. Con `password` il profilo mostra la voce «Password» e la cancellazione chiede
  la password; senza, la cancellazione chiede di scrivere CANCELLA.
- `ruoli`: in più rispetto a «utente» (oggi `moderatore`, `amministratore`; nessuna rotta li usa ancora).

### `PATCH /api/io/profilo`

Corpo: almeno uno fra `nome` (il nome al tavolo: da 1 a 16 caratteri, senza `<` `>` e caratteri di controllo),
`avatar` (un nome da una lista, `[a-z0-9-]`, al più 32), `lingua` (`it` o `en`), `preferenze` (oggetto: al più 30
chiavi di al più 40 caratteri; valori testo fino a 200, numero, vero/falso, `null`). Campi in più → 400. Chiede i
consensi di oggi (403 `consensi-mancanti`). Risponde `{ "profilo": {…} }`. Nella pagina è «Preferenze»
(`#/profilo/preferenze`): nome al tavolo e animale; le novità via email, nella stessa pagina, passano da
`PATCH /api/io/novita`.

### `PATCH /api/io/anagrafica`

Corpo con tutti e cinque i dati personali, come nel modulo «I tuoi dati» (`#/profilo/dati`):
`{ "nome": "Anna", "cognome": "Rossi", "nascita": "1990-05-12", "nazionalita": "IT", "citta": "Torino" }`. Le regole
sono quelle della registrazione, 14 anni compresi: errori 400 `dati-non-validi` con `campi`. Chiede i consensi di oggi
(403 `consensi-mancanti`). Risponde `{ "utente": { nome, cognome, nascita, nazionalita, citta }, "datiMancanti": [] }`.
Il nome al tavolo non cambia: è in `PATCH /api/io/profilo`.

### `PATCH /api/io/novita`

Corpo `{ "marketing": true }` oppure `{ "marketing": false }`: il sì (o il no) alle email con le novità di Desco,
separato dagli altri consensi. Con `false` il sì di prima resta registrato con la data del ritiro. Funziona anche senza
i consensi di oggi. Risponde `{ "novita": true|false }`.

### `POST /api/io/consensi`

Corpo `{ "privacy": true, "termini": true }`, con `"marketing": true` se si vogliono anche le novità (i primi due
devono essere `true`, nient'altro). Registra le versioni di oggi; risponde `{ "consensiMancanti": [] }`. Gruppo
«sensibile».

### `GET /api/io/dati`

Scarica **tutti i dati** dell'account in un file JSON (`content-disposition: attachment;
filename="desco-i-miei-dati.json"`): utente (email, email confermata, nome, cognome, data di nascita, nazionalità,
città, il vecchio nome utente se c'era, date), modi di entrare, sessioni (data, scadenza, browser), profilo, consensi,
ruoli, statistiche, partite, eventi di sicurezza (tipo e data), progressi (punti e Descoin), movimenti dei Descoin,
traguardi, diritti sui prodotti. Niente impronte delle password, niente token, niente impronte degli IP. Gruppo
«sensibile» (10 al minuto). Nella pagina è «Scarica i tuoi dati».

### `DELETE /api/io`

Corpo `{ "password": "…" }` per un account con la password (sbagliata: 403 `password-sbagliata`). Un account senza
password (Google, Apple) manda `{ "conferma": "CANCELLA" }` e deve essere **entrato da meno di 10 minuti**, altrimenti
403 `riverifica` con `minuti: 10`: la pagina fa uscire, chiede di rientrare e torna qui. Corpo vuoto: 400. Risposta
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
| 401 | `serve-account` | `tavoli: "account"`, modo `amici`, e manca un account entrato **con i consensi di oggi e la data di nascita** (l'email può essere ancora da confermare: G27) |
| 400 | `modo`, `json` | modo sconosciuto, corpo che non è un oggetto JSON |
| 413 | `troppo-grande` | corpo oltre 1 KiB |
| 403 | (testo) | richiesta da un altro sito (`Origin`) |
| 429 | `troppe-richieste` | più di 10 tavoli al minuto dallo stesso indirizzo (gruppo sensibile) |

- Con `tavoli: "account"` e modo `computer` da ospite il tavolo nasce **da solo**: la vista dice `table.solo: true`,
  la pagina non mostra «Invita», il server non fa sedere una seconda persona (sotto). Con un account il tavolo non è da
  solo, in tutti e due i modi.
- Con un account entrato con i consensi di oggi e la data di nascita (in tutti e due i casi) il tavolo ha un
  **proprietario**: l'id dell'utente, che resta nel Durable Object e non esce mai nelle viste. Quando il suo telefono
  si presenta (`ciao`) è lui il capotavola; se resta scollegato più di 60 secondi il ruolo passa a un altro, come
  prima, e torna a lui quando rientra.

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

### `POST /api/tavoli/CODICE/uscita` (23/12/2026)

Il telefono lascia il tavolo senza passare dal WebSocket. Corpo `{ "key": "<chiave del telefono>", "quando": "ora" |
"chiusa" }`, al più 512 byte; stessa origine; gruppo api. `ora`: è uscito dall'account, il posto si lascia subito (in
partita come «Lascia la partita»). `chiusa`: la pagina si chiude o si ricarica (`sendBeacon` su `pagehide`): il posto si
lascia dopo 60 secondi, se il telefono non si ripresenta con `ciao`. Risposta 200 `{ "ok": true }`, anche se la chiave
non è al tavolo; 400 `messaggio`, 403 origine, 404 `non-trovato`, 413, 429.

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
| Sessione «fresca» per cancellare un account senza password (Google, Apple) | 10 minuti |
| Link per confermare l'email (anche il nuovo indirizzo) | 3 giorni |
| Link della password nuova | un'ora, una volta sola; chiude tutte le sessioni |
| Email con un link | al più 5 all'ora per indirizzo (per il cambio: per il nuovo indirizzo) |
| Password | da 8 a 128 caratteri, nessuna regola di composizione, rifiutate quelle rubate (Have I Been Pwned); 10 errori in 15 minuti → 15 minuti di blocco |
| Limiti di frequenza | sensibile 10/minuto, api 120/minuto, per IP e per utente; tavoli: apertura e codici della TV sensibile, GET e WebSocket api, per IP |
| Codice di abbinamento della TV | 4 lettere, 10 minuti, una volta sola; al più 10 codici sbagliati per tavolo |
| Corpo | 16 KiB (CSP 8 KiB) |
| Account non confermato | si gioca subito; cancellato dopo 7 giorni senza conferma |
| Account senza nessun consenso (primo accesso con Google o Apple, presa di possesso) | cancellato 7 giorni dopo la sua nascita |
