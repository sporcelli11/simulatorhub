# Piattaforma online · 05 · Sicurezza

Stato: D4 (account) e presa di possesso degli account non confermati. Il documento si completa in D5-D7 (risultati
delle partite, CI, backup). Le scelte e le fonti sono in `02-scelte.md` e in `ricerca-2026-12-04.md`.

Principi: **si gioca senza account** (l'ospite non crea righe); **fallisce chiusa** (configurazione incompleta =
niente account, risposta 503); **dati minimi**; **il server decide** (il client non manda mai risultati né permessi);
**niente dettagli negli errori** (un riferimento `rif` da citare, il dettaglio nel registro senza dati personali).

## 1. Password

| Che cosa | Scelta | Perché |
|---|---|---|
| Impronta | scrypt **N=2^14, r=8, p=5** (16 MiB), sale di 16 byte, chiave di 32 byte; formato `scrypt$N$r$p$sale$chiave` | Uno dei profili equivalenti dell'OWASP Password Storage Cheat Sheet (2^17/8/1 · 2^16/8/2 · 2^15/8/3 · **2^14/8/5** · 2^13/8/10). Quello da 128 MiB non entra nei 128 MB di un isolate dei Workers, e più richieste condividono l'isolate: 16 MiB lascia margine |
| Verifica | a tempo costante (`timingSafeEqual`), testo normalizzato NFKC; parametri letti dall'impronta entro limiti (N da 2^10 a 2^16, r e p fino a 16) | un'impronta manomessa non può far consumare memoria o CPU a piacere |
| Lunghezza | minimo **8**, massimo 128; **nessuna regola di composizione** (maiuscole, simboli) | NIST SP 800-63B e OWASP: le regole di composizione non aiutano, la lunghezza sì |
| Password compromesse | Have I Been Pwned, **k-anonimità**: esce solo l'inizio dello SHA-1 (5 cifre) con il riempimento (`Add-Padding`) | rifiuta le password già uscite in violazioni di altri siti. Se il servizio non risponde si va avanti e lo si scrive nel registro: non deve impedire di registrarsi. In produzione non si spegne |
| Accessi sbagliati | 10 password sbagliate in 15 minuti → **15 minuti di blocco** per quell'account, anche per email e nomi utente che non esistono (non si capisce chi c'è); chiave = HMAC dell'email o del nome utente | indovinare la password da tanti IP diversi |
| Tempi | Better Auth calcola l'impronta anche quando l'email non esiste | i tempi non dicono se un account c'è |

Misure della stessa impronta (password di 21 caratteri), 04/12/2026, su questa macchina condivisa (4 CPU):

| Profilo | Node 22 (mediana) | Runtime dei Workers, `wrangler dev` (mediana di 7) |
|---|---|---|
| **2^14 / 8 / 5 (scelto)** | ~168 ms | **~191 ms** (da 175 a 212) |
| 2^14 / 16 / 1 (predefinito di Better Auth, 32 MiB) | ~89 ms | ~93 ms |
| 2^15 / 8 / 3 (OWASP, 32 MiB) | ~234 ms | ~243 ms |
| 2^14 / 8 / 1 | — | ~44 ms |

Nel runtime dei Workers `scrypt` è calcolato subito, senza lasciare libero il processore: tutto il tempo è **CPU della
richiesta**. Un accesso con password costa ~190 ms di CPU, il piano gratuito ne concede 10 ms: **gli account chiedono
Workers Paid** (30 s di CPU per richiesta, 30 milioni di ms al mese inclusi: ~150.000 accessi con password). Accesso
completo misurato su `wrangler dev` con Hyperdrive verso Postgres locale: ~230 ms. La CPU vera su Cloudflare non è
misurata.

## 2. Codici via email, Turnstile, limiti di frequenza

- Codici di **6 cifre**, validi **10 minuti**, **5 tentativi** per codice, salvati come impronta (`storeOTP: 'hashed'`).
  Al più **5 codici all'ora per email**. Il codice non sta mai nell'oggetto dell'email; l'email non ha collegamenti né
  immagini e dice sempre «Non dare questo codice a nessuno». Servono a: confermare l'email, entrare senza password, scegliere una nuova password.
- **Turnstile** (Cloudflare) su registrazione e richiesta dei codici, verificato lato server (`siteverify`); con le chiavi
  vere si controlla anche il nome del sito. L'IP non si manda. In produzione non si spegne e non accetta le chiavi di prova.
- **Limiti di frequenza** per IP (gruppo «sensibile» 10 al minuto, «api» 120 al minuto) e, dopo la sessione, anche per
  utente. In staging e produzione con il binding Rate Limiting dei Workers; dove manca, un limitatore in memoria per
  isolate (debole: accettabile solo con gli account spenti).

## 3. Sessioni

- Cookie `tavolata.session_token` (con https `__Secure-tavolata.session_token`): `HttpOnly`, `SameSite=Lax`, `Secure`
  con https. Durata **30 giorni**, rinnovata al più una volta al giorno.
- **Nessuna copia della sessione nei cookie** (`cookieCache` spento) e Hyperdrive **senza cache**: ogni richiesta legge la
  sessione dal database, quindi una sessione chiusa smette di valere subito (`06-ambienti-e-rilascio.md` §5).
- Dal profilo: elenco delle sessioni, chiusura di una o di tutte le altre. Una nuova password scelta con il codice
  chiude tutte le sessioni.
- **Cancellare l'account** chiede di essere entrati da meno di **10 minuti** e la parola `CANCELLA`: chi trova un telefono
  sbloccato non cancella l'account senza rientrare.
- Ogni richiesta che cambia qualcosa deve avere l'`Origin` del sito (o di `ALLOWED_ORIGINS`): niente richieste da altri
  siti. L'unica eccezione è il ritorno di Apple (`POST /api/auth/callback/apple` da `https://appleid.apple.com`).

## 4. Collegare i modi di entrare e presa di possesso

Decisioni dell'utente (G10, 04/12/2026): collegamento automatico solo con l'email verificata da Google o Apple;
altrimenti dal profilo; con l'email nascosta di Apple **sempre e solo dal profilo**.

| Caso | Che cosa succede |
|---|---|
| Google o Apple con l'email verificata, account confermato con la stessa email | collegamento automatico |
| Google o Apple con l'email **non** verificata dal provider | nessun collegamento (`?accesso=errore&error=account_not_linked`) |
| Apple con l'email nascosta (`…@privaterelay.appleid.com`) e un account con quell'indirizzo | mai automatico (`error=collega_dal_profilo`): si collega dal profilo, da entrati |
| Dal profilo (`link-social`) | si collega anche con un'email diversa: lo chiede chi è già entrato |
| Account **non confermato** con quell'email | **presa di possesso**, qui sotto |

**Presa di possesso** («pre-hijacking»). Qualcuno può registrare l'email di un altro con una password sua: non può
confermarla, ma l'account resta lì. Quando il vero titolare dimostra di avere l'email, l'account **si tratta come
nuovo** (`prendiPossesso` in `services/api/src/auth.js`, in una transazione):

| Il titolare entra con… | Sessioni | Modi di entrare | Nome utente, nome, profilo, preferenze | Consensi | Codici in sospeso |
|---|---|---|---|---|---|
| Google o Apple (email verificata) | tutte chiuse, poi la sua | tutti tolti, poi si collega il suo | azzerati (nome dal provider) | cancellati, si chiedono di nuovo | cancellati |
| codice via email | chiuse da Better Auth, poi la sua | tutti tolti da Better Auth | azzerati | cancellati | cancellati |
| nuova password scelta con il codice | tutte chiuse | resta solo la password appena scelta | azzerati | cancellati | cancellati |

La presa di possesso scatta solo **dopo** il codice giusto (o il ritorno di Google/Apple): un codice sbagliato non tocca
l'account, quindi nessuno può azzerare una registrazione in attesa. Si scrive l'evento `presa_di_possesso`.
Partite e statistiche non ci sono: un account non confermato non ha una sessione con la password, e il tavolo scrive i
risultati solo per gli account confermati (D5, con la sua prova). Prove: `test/db/auth-possesso.db-test.mjs`, con lo
scenario completo (l'attaccante si registra con l'email della vittima, la vittima entra con Google, alla fine
dell'attaccante non resta niente: password, nome utente, nome, consensi, codici; il suo nome utente torna libero),
le varianti con il codice e con la nuova password, l'attaccante entrato con un Google non verificato (sessione,
consensi e preferenze spariscono), e gli account confermati che non cambiano.

Rischio residuo: la **conferma dell'email** (`email-otp/verify-email`) non azzera niente, perché di solito chi
inserisce il codice è chi si è appena registrato. Un attaccante che registra l'email di un altro potrebbe confermarla
solo facendosi dare il codice dalla vittima: il rischio c'è **solo con la collaborazione della vittima, ed è
recuperabile dalla vittima in ogni momento con il codice** (nuova password con il codice: chiude tutte le sessioni,
anche sugli account confermati, e sostituisce la password; prova in `test/db/auth.db-test.mjs`). Legare la conferma al
browser che si è registrato non servirebbe: in questo caso è proprio il browser dell'attaccante. L'email di conferma
lo dice: «Non dare questo codice a nessuno. Se non hai chiesto tu un account, ignora questa email: senza codice
l'account si cancella da solo dopo un giorno.» (la pulizia giornaliera cancella gli account non confermati dopo 1
giorno).

## 5. API

- Ordine dei controlli del router: rotta e metodo → configurazione valida → interruttore degli account → limite per IP
  → `Origin` → tipo del corpo (solo JSON, salvo il modulo di Apple) → dimensione (16 KiB) → sessione e permesso →
  limite per utente → convalida con zod → gestore.
- Di Better Auth sono esposte **solo 21 rotte** (elenco in `services/api/src/rotte-auth.js` e nella prova
  `test/api/account.test.mjs`): amministrazione, organizzazioni, utenti anonimi, cancellazione e cambio email di
  Better Auth rispondono 404. Ogni modo di entrare si accende da `ACCESSI`.
- I dati dell'utente sono sempre quelli della sessione, mai un id preso dalla richiesta.
- Registro JSON: email, password, token, cookie, chiavi e IP **oscurati** (anche le email dentro i messaggi). L'IP va nel
  database solo come impronta con chiave della rete ridotta (/24, /48).
- Esportazione dei dati (`GET /api/io/dati`): niente impronte delle password, niente token, niente impronte degli IP.
- Dei provider teniamo solo l'identificativo e l'email: **nessun token di Google o Apple salvato**, niente foto, solo il
  nome di battesimo.

## 6. Intestazioni e CSP

- Pagine: `apps/public/_headers` (HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
  `Permissions-Policy`, CORP, CSP **in sola segnalazione** raccolta su `/api/csp`). Verificato con `wrangler dev` che
  valgono anche per `/` e per le risposte 304.
- Risposte scritte dal Worker e dall'API: intestazioni proprie con `default-src 'none'`, HSTS solo con https.
- CSP provata nel browser (Chromium) su tutte le pagine nuove: nessuna violazione, sia in segnalazione sia applicata.
  Il passaggio ad applicata si decide dopo qualche giorno di segnalazioni in staging.

## 7. Database

- Due ruoli: il proprietario dello schema (solo migrazioni, dal terminale o dalla CI) e il ruolo dell'app (solo dati,
  niente DDL, niente `TRUNCATE`; partite ed eventi solo in aggiunta).
- Hyperdrive **senza cache** per sessioni, account e statistiche, controllato da una prova nel repository e da
  `tools/db/controlla-hyperdrive.mjs` sulla configurazione vera (`06-ambienti-e-rilascio.md` §5).
- Un client Postgres per richiesta, chiuso alla fine; nessun pool globale nel Worker.

## 8. Dimensione e avvio del Worker

Con l'API e Better Auth (`wrangler deploy --dry-run`, 04/12/2026): **3.146,50 KiB, 543,99 KiB compressi**, sotto i
limiti di **tutti e due i piani** (3 MB compressi con Workers Free, 10 MB con Workers Paid). Prima dell'API erano
215,35 KiB (54,59 KiB compressi). Le parti più grandi: zod (~850 KiB non compressi, comprese le traduzioni dei
messaggi), Kysely (~660 KiB), Better Auth (~775 KiB). L'API si carica alla prima richiesta sotto `/api/`; avvio
misurato con `wrangler check startup`: ~54 ms di CPU in locale (limite di Cloudflare: 1 s). Se servirà spazio, zod si
può alleggerire.

## 9. Non verificato e rischi aperti

- Non provati: Hyperdrive vero verso Neon, Cloudflare Email Service vero (consegna, cartella spam), Turnstile con le
  chiavi vere e il widget nella pagina, Google e Apple veri (Apple: `form_post`, email nascosta, nome solo al primo
  accesso), binding Rate Limiting nel piano gratuito, Safari e iPhone, CPU vera su Cloudflare.
- Il client secret di Apple scade dopo al più 6 mesi: va rifatto prima (`06-ambienti-e-rilascio.md` §3).
- La conferma dell'email con il codice dato dalla vittima all'attaccante (§4): solo con la sua collaborazione,
  recuperabile con il codice.
