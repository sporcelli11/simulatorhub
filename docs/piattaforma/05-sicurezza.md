# Piattaforma online · 05 · Sicurezza

Stato: D4 (account), presa di possesso degli account non confermati, D5 (risultati delle partite), D6 (CI,
dipendenze, backup e pulizia programmati), registro delle cancellazioni (migrazione 0002); riletto in D7. Le scelte e le fonti sono in `02-scelte.md` e in
`ricerca-2026-12-04.md`; i dati personali in `07-dati-personali.md`.

Principi: **si gioca senza account** (l'ospite non crea righe); **fallisce chiusa** (configurazione incompleta =
niente account, risposta 503); **dati minimi**; **il server decide** (il client non manda mai risultati né permessi);
**niente dettagli negli errori** (un riferimento `rif` da citare, il dettaglio nel registro senza dati personali).

## 1. Password

| Che cosa | Scelta | Perché |
|---|---|---|
| Impronta | scrypt **N=2^14, r=8, p=5** (16 MiB), sale di 16 byte, chiave di 32 byte; formato `scrypt$N$r$p$sale$chiave` | Uno dei profili equivalenti dell'OWASP Password Storage Cheat Sheet (2^17/8/1 · 2^16/8/2 · 2^15/8/3 · **2^14/8/5** · 2^13/8/10). Quello da 128 MiB non entra nei 128 MB di un isolate dei Workers, e più richieste condividono l'isolate: 16 MiB lascia margine |
| Verifica | a tempo costante (`timingSafeEqual`), testo normalizzato NFKC; parametri letti dall'impronta entro limiti (N da 2^10 a 2^16, r e p fino a 16) | un'impronta manomessa non può far consumare memoria o CPU a piacere |
| Lunghezza | minimo **15**, massimo 128; **nessuna regola di composizione** (maiuscole, simboli). `/api/stato` dice min e max al modulo | NIST SP 800-63B revisione 4: 15 caratteri per una password usata da sola (senza secondo fattore); le regole di composizione non aiutano, la lunghezza sì. Prova: 14 caratteri rifiutata (`PASSWORD_TOO_SHORT`, nessun utente), 15 tutte minuscole con gli spazi accettata |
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
- **Tavoli e TV** (G26): per indirizzo, nel Worker, prima di toccare un Durable Object: `POST /api/tavoli` e
  `POST /api/schermi` nel gruppo sensibile (10 al minuto), `GET /api/tavoli/CODICE` e le aperture dei WebSocket dei
  tavoli e degli schermi nel gruppo api (120 al minuto). Gli stessi binding, con chiavi proprie (`tavoli:<ip>`,
  `schermi:<ip>`): aprire tavoli non consuma i tentativi di accesso. L'indirizzo è `CF-Connecting-IP`. Oggi la
  produzione non ha i binding: memoria per isolate.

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
risultati solo per gli account confermati (§8, prova in `test/db/partite.db-test.mjs`). Prove: `test/db/auth-possesso.db-test.mjs`, con lo
scenario completo (l'attaccante si registra con l'email della vittima, la vittima entra con Google, alla fine
dell'attaccante non resta niente: password, nome utente, nome, consensi, codici; il suo nome utente torna libero),
le varianti con il codice e con la nuova password, l'attaccante entrato con un Google non verificato (sessione,
consensi e preferenze spariscono), e gli account confermati che non cambiano. Lo stesso principio vale quando il
titolare **sposta il suo account** su quell'indirizzo (cambio dell'email, §5): lì l'account non confermato non si
azzera ma si cancella, perché il titolare ha già il suo.

Rischio residuo: la **conferma dell'email** (`email-otp/verify-email`) non azzera niente, perché di solito chi
inserisce il codice è chi si è appena registrato. Un attaccante che registra l'email di un altro potrebbe confermarla
solo facendosi dare il codice dalla vittima: il rischio c'è **solo con la collaborazione della vittima, ed è
recuperabile dalla vittima in ogni momento con il codice** (nuova password con il codice: chiude tutte le sessioni,
anche sugli account confermati, e sostituisce la password; prova in `test/db/auth.db-test.mjs`). Legare la conferma al
browser che si è registrato non servirebbe: in questo caso è proprio il browser dell'attaccante. L'email di conferma
lo dice: «Non dare questo codice a nessuno. Se non hai chiesto tu un account, ignora questa email: senza codice
l'account si cancella da solo dopo un giorno.» **Questa frase vale solo con la pulizia programmata** (`npm run
db:pulizia` ogni giorno: cancella gli account non confermati dopo 1 giorno). La pulizia è programmata ogni giorno
insieme al backup (`.github/workflows/database.yml`, `06-ambienti-e-rilascio.md` §7), ma è **spenta** finché il
database (Neon) non è collegato e la variabile `PULIZIA_ATTIVA` non vale `si`: prima di accendere gli account va
accesa e va controllato che giri (una volta a mano con «Run workflow»).

## 5. API

- Ordine dei controlli del router: rotta e metodo → configurazione valida → interruttore degli account → limite per IP
  → `Origin` → tipo del corpo (solo JSON, salvo il modulo di Apple) → dimensione (16 KiB) → sessione e permesso →
  limite per utente → convalida con zod → gestore.
- Di Better Auth sono esposte **solo 24 rotte** (elenco in `services/api/src/rotte-auth.js` e nella prova
  `test/api/account.test.mjs`): amministrazione, organizzazioni, utenti anonimi, cancellazione e cambio email con il
  link di Better Auth rispondono 404. Ogni modo di entrare si accende da `ACCESSI`.
- **Cambio dell'email** (rettifica, art. 16; 04/12/2026), con il codice del plugin `emailOTP`:
  - il primo passo chiede una **sessione fresca** (meno di 10 minuti, come per cancellare l'account: chi trova un
    telefono sbloccato non si porta via l'account cambiandone l'email), Turnstile e gli stessi limiti degli altri
    codici (al più 5 all'ora per il nuovo indirizzo, limite «sensibile» per IP e per utente);
  - il codice va al **nuovo** indirizzo; se l'indirizzo è già di un altro account **confermato** il codice non parte
    e la risposta è **la stessa** (non si scopre chi è iscritto), e un codice tirato a indovinare ha la risposta di un
    codice sbagliato;
  - se l'indirizzo è di un account **non confermato** (registrato da qualcuno e mai confermato: nessuno ha dimostrato
    di avere quell'email, come per la presa di possesso del §4) il codice **parte lo stesso**, con la stessa risposta.
    Better Auth non lo manderebbe: lo scrive `rotte-auth.js` nello stesso formato (identificativo, impronta, scadenza),
    e lo controlla Better Auth come i suoi (tentativi compresi). Con il codice giusto, **in una transazione**
    (`cambiaEmailTogliendoNonConfermato` in `auth.js`), l'account non confermato si cancella con tutto (sessioni, modi
    di entrare, profilo, consensi, codici in sospeso; il nome utente torna libero) e l'email cambia, già confermata;
    evento `non_confermato_tolto`. Un codice sbagliato non lo tocca. Se nel frattempo quell'account è stato confermato
    il cambio non si fa (risposta 400: lo sa solo chi ha il codice giusto, cioè chi ha quell'email);
  - dopo il cambio va un **avviso al vecchio indirizzo**, con il nuovo mostrato a metà (`a•••@esempio.it`);
    eventi di sicurezza `cambio_email_chiesto` ed `email_cambiata`; la cancellazione dell'account toglie anche i
    codici del cambio in sospeso.
  Prove in `test/db/auth-email.db-test.mjs`: le tre risposte uguali (libero, non confermato, confermato), codice
  sbagliato che non tocca l'account non confermato, codice giusto che lo cancella con tutto, account confermato nel
  frattempo.
- I dati dell'utente sono sempre quelli della sessione, mai un id preso dalla richiesta.
- Registro JSON: email, password, token, cookie, chiavi e IP **oscurati** (anche le email dentro i messaggi). L'IP va nel
  database solo come impronta con chiave della rete ridotta (/24, /48).
- Esportazione dei dati (`GET /api/io/dati`): niente impronte delle password, niente token, niente impronte degli IP.
- Dei provider teniamo solo l'identificativo e l'email: **nessun token di Google o Apple salvato**, niente foto, solo il
  nome di battesimo.

### 5.1 Tavoli e account (G26)

- **Aprire un tavolo con gli amici** con `TAVOLI_APERTURA=account` chiede un account confermato con i consensi di
  oggi: il controllo è nel Worker (`POST /api/tavoli`, 401 `serve-account`), mai solo nella pagina. Un valore sbagliato
  di `TAVOLI_APERTURA`, o `account` con gli account spenti, fallisce chiuso (vale `account`) ed è un errore di
  configurazione (`config:controlla`, `/api/stato` 503).
- **Proprietario e tavolo da solo** li dice al Durable Object solo il Worker, con `x-desco-proprietario` e
  `x-desco-solo` sulla richiesta `/crea` che costruisce lui; le stesse intestazioni mandate dal browser si tolgono
  sempre (`INTESTAZIONI_DEL_SERVER`). Il proprietario non esce mai nelle viste né nella prova del mazzo.
- **Tavolo da solo**: il server rifiuta la seconda persona (`tavolo-solo`); computer e TV (sola vista comune) sì.
- **Stesso account su un altro dispositivo**: riprende il posto solo se il telefono di prima non è collegato e solo
  per un utente letto dalla sessione; mai per gli ospiti, mai senza sapere chi è collegato.
- **Abbinamento della TV**: solo il capotavola; codice di 4 lettere (331.776 possibili), valido 10 minuti, una volta
  sola; al più 2 collegamenti per codice (un estraneo che lo indovina mentre la TV aspetta resta fuori); al più 10
  codici sbagliati per tavolo; creazione dei codici nel gruppo sensibile. `/collega` lo raggiunge solo il tavolo.
- **Uscire da tutti i dispositivi**: `POST /api/auth/revoke-sessions` chiude tutte le sessioni, anche quella di chi
  chiama. I WebSocket già aperti restano, ma le partite dopo non contano per l'account (§8).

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
- Backup ogni giorno **cifrato** con age verso una chiave pubblica: la chiave privata non sta né su GitHub né su
  Cloudflare, quindi chi ruba un segreto della CI o del bucket R2 non legge i backup. Il dump va da `pg_dump` ad age
  in un flusso: in chiaro **non tocca il disco** della macchina che fa il backup (prova in
  `test/db/backup.db-test.mjs`: un age finto guarda la cartella temporanea a flusso finito e non ci trova file
  `PGDMP`; con lo script di prima la prova fallisce). Il ripristino va sempre in un database nuovo e vuoto
  (`06-ambienti-e-rilascio.md` §7).
- **Cancellazioni e backup** (diritto alla cancellazione): un account cancellato può restare nei backup finché
  scadono (30 giorni), ma non torna in uso. Alla cancellazione resta in `deletion_log` solo l'impronta HMAC-SHA-256
  dell'id, con una chiave che non sta nel database (`CANCELLAZIONI_CHIAVE`, segreto del Worker), e la data; dopo un
  ripristino `tools/db/ripristina.sh` cancella di nuovo quegli account nella stessa transazione del ripristino, e con
  una chiave sbagliata si rifiuta invece di saltare in silenzio (`04-modello-dati.md` §3). L'app può solo aggiungere
  righe al registro; si tiene 35 giorni.

## 8. Risultati delle partite

- Li scrive **solo il tavolo** (Durable Object `Table`; in sviluppo il server Node): non esiste una rotta per mandare
  risultati (prova in `test/db/partite.db-test.mjs`).
- **Chi è il giocatore** lo dice la sessione, letta dal Worker quando il telefono apre il WebSocket del tavolo
  (`services/api/src/sessione-tavolo.js`). Il Worker toglie **sempre** le intestazioni `x-desco-utente` e
  `x-desco-sessione` (e le altre `x-desco-*`) mandate dal browser e le rimette solo con quello che legge dalla sessione: l'id dell'utente e
  l'**impronta** (SHA-256) dell'id della sessione, mai il token. Il Durable Object non è raggiungibile dai browser.
  Solo account **confermati**; senza cookie, con gli account spenti o con un errore si gioca da ospite (il gioco non si
  ferma mai per gli account; senza cookie l'API non si carica nemmeno).
- Il tavolo tiene l'impronta della sessione **per ogni posto**. Al momento di scrivere, **nella stessa transazione**, un
  posto conta per l'utente solo se l'account è confermato, ha i **consensi dei testi di oggi** (informativa, termini,
  età: chi entra la prima volta con Google, Apple o il codice li dà dopo, e finché non li dà l'account non si usa;
  lo stesso quando cambiano i testi) e quella sessione esiste ancora e non è scaduta; se no il posto è un ospite. Così l'uscita, la cancellazione dell'account e la **nuova password con il codice** (che chiude
  tutte le sessioni, §4) valgono anche per i tavoli rimasti aperti: dopo una presa di possesso o un recupero, il
  tavolo aperto dall'altro non aggiunge più partite all'account. Chi rientra a partita in corso con un'altra sessione
  dello stesso account aggiorna il suo posto. Rovescio: una partita scritta in ritardo (database giù per ore) non conta
  per chi nel frattempo è uscito.
- Id e impronte restano nel tavolo: **non escono mai nelle viste** (prova che li cerca in tutto ciò che ricevono
  telefoni e TV).
- A fine partita il tavolo mette in coda id della partita, seme, varianti, mosse e posti; poi la partita si **rigioca
  dal seme e dalle mosse** e il risultato si ricava dal replay, non dallo stato salvato. Una partita manomessa (mossa
  non valida, non finita, seme o id sbagliato, gioco sconosciuto) si scarta e si scrive nel registro.
- Una transazione: `matches`, `match_players`, `user_game_stats`. L'id della partita è **casuale** (128 bit, deciso dal
  tavolo al via) e non dipende dal seme (che è comunque di 128 bit e non va nel database): due partite con lo stesso
  seme restano due. I tentativi portano lo stesso id, quindi scrivere due volte la stessa partita non cambia nulla.
- Ospiti e computer **senza utente**; una partita di soli ospiti e computer non scrive niente. Lo stesso account su
  due posti conta una volta.
- Database che non risponde: il tavolo riprova con attese che raddoppiano (1, 2, 4… fino a 64 minuti, 12 tentativi,
  circa 7 ore), poi lascia perdere; il tavolo abbandonato non si chiude finché ha partite da scrivere.
- Prove: `test/api/partite.test.mjs` (esiti di ogni gioco del catalogo giocato fino alla fine, coda del tavolo, id e
  impronte mai nelle viste, rientro con un'altra sessione, il Worker che toglie le intestazioni),
  `test/table/hosts.test.mjs` (Durable Object: intestazioni → collegamento, attese dei tentativi),
  `test/db/partite.db-test.mjs` (scrittura vera su Postgres, due volte = una, due partite con lo stesso seme = due,
  solo confermati, senza i consensi di oggi = ospite, sessione sconosciuta o scaduta = ospite, squadre, partite manomesse, il giro completo nel Durable
  Object e nel server di sviluppo: un browser si registra, apre il tavolo con il cookie e intestazioni false con l'id
  di un altro utente, gioca contro il computer e conta solo il cookie; poi, a metà della seconda partita, nuova
  password con il codice: sessioni chiuse, la partita finisce e per l'account non si scrive niente). Controprova:
  senza il controllo della sessione due prove falliscono.

## 9. Dimensione e avvio del Worker

Con l'API e Better Auth (`wrangler deploy --dry-run`, 04/12/2026): **3.146,50 KiB, 543,99 KiB compressi**; con i
risultati delle partite (D5) **3.177,75 KiB, 550,88 KiB compressi**; con il registro delle cancellazioni **3.179,29 KiB,
551,22 KiB compressi**. Sotto i limiti di **tutti e due i piani** (3 MB
compressi con Workers Free, 10 MB con Workers Paid). Prima dell'API erano
215,35 KiB (54,59 KiB compressi). Le parti più grandi: zod (~850 KiB non compressi, comprese le traduzioni dei
messaggi), Kysely (~660 KiB), Better Auth (~775 KiB). L'API si carica alla prima richiesta sotto `/api/`; avvio
misurato con `wrangler check startup`: ~54 ms di CPU in locale (limite di Cloudflare: 1 s). Se servirà spazio, zod si
può alleggerire.

## 10. Non verificato e rischi aperti

- Non provati: Hyperdrive vero verso Neon, Cloudflare Email Service vero (consegna, cartella spam), Turnstile con le
  chiavi vere e il widget nella pagina, Google e Apple veri (Apple: `form_post`, email nascosta, nome solo al primo
  accesso), binding Rate Limiting nel piano gratuito, Safari e iPhone, CPU vera su Cloudflare.
- Il client secret di Apple scade dopo al più 6 mesi: va rifatto prima (`06-ambienti-e-rilascio.md` §3).
- La conferma dell'email con il codice dato dalla vittima all'attaccante (§4): solo con la sua collaborazione,
  recuperabile con il codice.
- Risultati (§8): provati con Node (prove sopra) e su `wrangler dev` (workerd, Hyperdrive verso il Postgres locale,
  04/12/2026: due account confermati, il secondo apre il tavolo con il suo cookie e l'intestazione falsa con l'id del
  primo, briscola contro il computer; il WebSocket si apre in 27 ms con la lettura della sessione, a fine partita una
  riga in `matches`, due posti, le statistiche solo del secondo; un ospite con la stessa intestazione falsa non scrive
  niente; seconda partita con la nuova password scelta a metà: sessioni chiuse, a fine partita `senza-utenti`, niente
  scritto). Non provati su Cloudflare vero: Hyperdrive verso Neon, i tentativi con l'allarme del Durable Object dopo
  l'ibernazione.
- Una sessione chiusa non chiude il WebSocket già aperto (il gioco continua), ma la partita non conta più per
  l'account (§8). Il controllo è al momento della scrittura, senza blocco della riga: una sessione chiusa proprio
  mentre si scrive può ancora contare quella partita, già finita.
- **Cancellazioni dopo un ripristino**: se il database in uso è rovinato (migrazione sbagliata, errore) il registro si
  legge da lì e nessuna cancellazione torna indietro. Se invece il database in uso è **perso del tutto**, la prima
  strada è il ripristino a un momento preciso di Neon (perde al più pochi minuti, cancellazioni comprese, vedi
  `06-ambienti-e-rilascio.md` §7). Solo se anche quello non riesce si usa il backup di R2 senza registro
  (`RIPRISTINO_SENZA_REGISTRO=si`): gli account cancellati nelle ore tra l'ultimo backup e la perdita (meno di 24)
  possono tornare, e la procedura dice di rifare a mano le richieste di cancellazione ricevute in quelle ore.
- Il registro delle cancellazioni è provato con Node (prove sopra) e su `wrangler dev` (04/12/2026: account creato,
  confermato e cancellato dal Worker; la riga in `deletion_log` è uguale a quella calcolata in Node con la stessa
  chiave). Il ripristino è provato in locale con Postgres 16; non su Neon.

- Trovati rileggendo per D7 (dettagli in `07-dati-personali.md` §6): Workers Logs aggiunge da sé i dati delle richieste
  (da controllare nel pannello, passo dell'utente). Durable Object dei tavoli in UE: deciso, con un interruttore per
  ambiente; **non provato su Cloudflare** (workerd in locale non ha le giurisdizioni), si prova sullo staging.

- **G26, tavoli e account** (18/12/2026): provati con Node (`test/table/account-tavoli.test.mjs`, server di sviluppo e
  Durable Object finti), con Postgres (`test/db/tavoli.db-test.mjs`) e su `wrangler dev` (workerd in locale: codice della
  TV, attesa, `collega-tv` sbagliato e giusto, `vai` alla TV, codice usato una volta; 429 dopo 10 tavoli al minuto;
  `ACCOUNTS=accesi`: 401 `serve-account`, tavolo da solo, seconda persona rifiutata). Non provati su Cloudflare vero:
  i binding Rate Limiting sulle nuove chiavi, la migrazione v4 alla prima pubblicazione.
- **Indirizzi condivisi**: con le reti mobili molte persone escono dallo stesso indirizzo (CGNAT). Il limite di 10 tavoli
  e 120 aperture al minuto vale per indirizzo e per luogo di Cloudflare: con tanti giocatori sulla stessa rete mobile
  potrebbe fermare qualcuno che non ha colpe. Da guardare nei registri dopo il lancio (`limite-superato` non c'è ancora
  per i tavoli: oggi si vede solo il 429).
- **Codice della TV indovinato**: con 4 lettere e i limiti sopra, chi prova a caso abbina al suo tavolo la TV di un
  altro solo se quella TV aspetta in quel momento; vedrebbe il tavolo di uno sconosciuto (vista comune, nomi filtrati).
  Rischio basso, accettato con il codice corto che si scrive sul telecomando.

## 11. Dipendenze e controlli automatici

- Versioni **esatte** in `package.json` (`--save-exact`) e `package-lock.json` con le impronte: `npm ci` installa
  sempre le stesse. Una dipendenza nuova solo per un motivo concreto, e solo versioni pubblicate da qualche giorno.
- **CI** (`.github/workflows/prove.yml`, a ogni push e richiesta di unione): `npm run check` e la build; `npm run
  test:db` con un servizio Postgres **16 e 17** (migrazioni, vincoli, permessi, account, risultati, backup e
  ripristino); `npm audit signatures` (firme e attestazioni del registro); `npm audit --omit=dev
  --audit-level=moderate` sulle dipendenze che vanno nelle pagine e nel Worker; `npm audit --audit-level=high` su
  tutte. Le azioni di GitHub sono fissate a un commit.
- **Dependabot** (`.github/dependabot.yml`): ogni lunedì per npm, ogni mese per le azioni; le versioni nuove si
  propongono dopo 7 giorni (le maggiori dopo 30), le minori e le correzioni in un'unica richiesta. Apre richieste di
  unione e non unisce niente: unire sul ramo che pubblica vuol dire pubblicare. Gli **aggiornamenti di sicurezza**
  di Dependabot si accendono nelle impostazioni del repository (passo dell'utente) e non aspettano i 7 giorni.
- Stato al 04/12/2026: `npm audit` **0 vulnerabilità**, dopo aver portato `ws` (solo sviluppo: server locale e prove
  nel browser) da 8.22.2 a **8.23.0** per GHSA-37g9-w4hg-h9qr (memoria esaurita con le risposte automatiche ai
  ping, «high»; 8.23.0 pubblicata il 12/11/2026). `npm audit signatures`: 59 pacchetti con la firma del registro
  verificata, 33 con attestazioni.
