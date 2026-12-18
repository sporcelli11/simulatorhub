# Piattaforma online · 10 · Account e tavoli (G26)

Stato: 18/12/2026, in lavorazione (server fatto, §8; pagine da fare). Richiesta di Sergio: chi vuole **giocare** entra da ospite, senza moduli; chi vuole
**aprire e gestire un tavolo con gli amici** ha un account. Il tavolo e l'account sono due cose diverse. Questo
documento parte da ciò che c'è già (01-09 e l'analisi del 18/12 nel diario, passo 117) e dice che cosa cambia.

## 1. Che cosa c'è già e che cosa manca

| Pezzo | Oggi | Manca |
|---|---|---|
| Accessi | Better Auth nel Worker: codice di 6 cifre via email, email o nome utente con password, Google, Apple (provati con finti fornitori), verifica dell'email, recupero e cambio della password, elenco delle sessioni e chiusura delle altre, blocco dopo 10 password sbagliate, Turnstile, Have I Been Pwned | nel sito pubblicato tutto spento (`ACCOUNTS=spenti`) |
| Database | Postgres su Neon con Hyperdrive senza cache, migrazioni 0001-0005 | da creare (passi di Sergio, `09-passi-dell-utente.md`) |
| Ospite | chiave casuale sul telefono, nome e animale, posto ritrovato con la chiave, codice del posto, «Eri seduto qui?», unione con l'account (`POST /api/io/ospite`) | niente |
| Tavolo | Durable Object per codice (5 lettere), capotavola = primo telefono, passaggio dopo 60 s, vista per posto, TV con la sola vista comune | legame con l'account, tavoli «da soli», limiti sui codici |
| Pagine dell'account | `#/account`: codice o password, consensi, «Esci» | Google e Apple, registrazione con password, recupero e cambio della password, dispositivi collegati, profilo, dati e cancellazione |

## 2. Le entità, separate

- **Utente**: la persona registrata (`users`, `profiles`). Dura finché non si cancella.
- **Sessione**: un dispositivo entrato con l'account (`sessions`, cookie `__Secure-tavolata.session_token`, HttpOnly,
  30 giorni, rinnovo ogni 24 ore, chiusura immediata perché il cookie non ha cache).
- **Ospite**: la chiave casuale del telefono (`desco.chiave`, 128 bit). Il server ne tiene solo l'impronta.
- **Tavolo**: il Durable Object con il codice di 5 lettere. Ha una vita sua: nasce con «Apri un tavolo», finisce dopo 6
  ore senza nessuno. Non dipende dalla sessione di nessun dispositivo.
- **Proprietario del tavolo**: l'id dell'utente che l'ha aperto (`table.proprietario`). Solo nel Durable Object, mai
  nelle viste.
- **Ruolo al tavolo**: capotavola, giocatore seduto, TV. Il capotavola è il proprietario quando è collegato; se manca da
  più di 60 s il ruolo passa a un altro per non fermare la partita, e torna al proprietario quando rientra.
- **Dispositivo collegato**: un WebSocket con il suo ruolo (`p` o `tv`), più l'utente e l'impronta della sessione
  quando c'è un cookie valido. Li mette solo il Worker.
- **Stato della partita**: nel Durable Object; ogni dispositivo riceve solo la sua vista (`stateFor`).

## 3. Le regole

1. **Entrare in un tavolo non chiede niente**: codice, link o QR, poi nome e animale. Vale per ospiti e account.
2. **Aprire un tavolo con gli amici chiede un account confermato**, con i consensi del giorno. Il controllo è nel
   Worker (`POST /api/tavoli`), mai solo nella pagina.
3. **Da soli contro il computer e il giro di prova restano senza account** (proposta da confermare con Sergio): un
   tavolo aperto da un ospite è «da solo» (`table.solo`): il server non fa sedere altre persone e la pagina non mostra
   «Invita». Niente limiti arbitrari a chi gioca da ospite.
4. **Si accende con gli account**: l'impostazione `TAVOLI_APERTURA` vale `account` quando `ACCOUNTS=accesi` e `liberi`
   altrimenti; si può forzare a `liberi`. `account` con gli account spenti è un errore di configurazione. Così il sito di
   oggi resta com'è finché Sergio non accende gli account.
5. **Il proprietario si ritrova**: se apre lo stesso tavolo da un altro dispositivo con lo stesso account e il vecchio
   non è collegato, riprende il suo posto e il ruolo di capotavola senza codice del posto.
6. **La TV non apre tavoli** quando l'apertura chiede l'account: mostra un codice di abbinamento e un QR; il telefono di
   chi ha aperto il tavolo lo inquadra o lo scrive in «Collega la TV», e la TV passa al tavolo (§5).
7. **Meno di 14 anni**: si entra ai tavoli da ospite, non se ne aprono (G10).

## 4. Il percorso

**Chi vuole giocare**: Desco → «Hai un codice?» oppure il QR sulla TV oppure il link → nome e animale → al tavolo.
Se ha un account ed è già entrato, il nome e l'animale vengono dal profilo.

**Chi vuole aprire un tavolo**: Desco → Gioca → sceglie il gioco → «Con gli amici» → se non è entrato, il foglio
«Per aprire un tavolo serve un account» con: email e codice (il più veloce: un solo campo e 6 cifre), Google, Apple se
accesi, «Ho già una password». Dopo l'accesso il tavolo si apre da solo con il gioco scelto → «Collega la TV» e
«Invita».

**Chi gioca da solo**: Gioca → gioco → «Contro il computer» → si gioca subito, senza account.

**Ospite che diventa account**: dal profilo («Entra») o a fine partita; nome, animale e partite da ospite passano
all'account (`POST /api/io/ospite`, già fatto); il posto al tavolo resta lo stesso perché la chiave del telefono non
cambia.

## 5. Collegare la TV

- Oggi la TV si collega con Google Cast dal telefono, con il link `#/tv/CODICE` o aprendo il tavolo da sola.
- Con l'apertura per account: la TV apre desco.games e sceglie «Usa questo schermo come TV». Il server le dà un
  **codice di abbinamento** di 4 lettere, valido 10 minuti, e la TV mostra il codice e un QR
  (`https://desco.games/#/collega/CODICE`). Il capotavola, dal telefono, tocca «Collega la TV» e scrive il codice, oppure
  inquadra il QR: il tavolo dice alla TV di aprire `#/tv/CODICE_TAVOLO`. Solo il capotavola può abbinare una TV.
- Il codice del tavolo scritto a mano sulla TV resta possibile: la TV vede solo la vista comune.

## 6. Sicurezza

- Permessi solo nel server: l'apertura con account nel Worker; capotavola, tavolo «da solo», abbinamento della TV nel
  Durable Object; le intestazioni con utente e sessione le mette solo il Worker (quelle del client si tolgono sempre).
- Limiti per indirizzo su `POST /api/tavoli` (gruppo `sensibile`, 10 al minuto), su `GET /api/tavoli/CODICE` e
  sull'apertura del WebSocket (gruppo `api`), sugli abbinamenti della TV (`sensibile`). Risposta 429 con
  `{ error: 'troppe-richieste' }`.
- Le mani restano nelle viste di ciascun posto; le prove che cercano le carte altrui restano tutte (`test/games`,
  `test/table`).
- Uscita: «Esci» chiude la sessione del dispositivo; «Esci da tutti i dispositivi» chiude anche le altre
  (`/api/auth/revoke-sessions`, che chiude anche la sessione di chi chiama: c'è in Better Auth 1.7); l'elenco dei dispositivi permette di chiuderne uno.

## 7. Costi e servizi

Nessun servizio nuovo: Better Auth (gratuito, nel Worker), Neon (piano gratuito all'inizio), Cloudflare Workers Paid
(5 $ al mese, già scelto in G25), Email Service di Cloudflare per i codici, Turnstile (gratuito), Google (gratuito),
Apple Developer Program (99 $ l'anno, solo se si accende Apple). Passwordless con il codice di 6 cifre è già il metodo
principale; i link magici restano scartati (02-scelte.md).

## 8. Piano

1. **Server: fatto il 18/12/2026** (non pubblicato). `TAVOLI_APERTURA` (`config.js`), `POST /api/tavoli` con modo e
   account (`services/table/src/apertura.js`), tavoli da soli, proprietario e capotavola, ripresa da un altro
   dispositivo con lo stesso account (`table.js`), limiti per indirizzo (`limitatoriDi`), `GET /api/stato` con
   `tavoli`, abbinamento della TV (Durable Object «Schermo», `services/table/src/schermo.js`, migrazione v4),
   `/api/auth/revoke-sessions` per uscire da tutti i dispositivi. Contratto per le pagine in `08-api.md` §5. Prove:
   `test/table/account-tavoli.test.mjs`, `test/db/tavoli.db-test.mjs`, elenco delle rotte in `test/api`. Provato anche
   su `wrangler dev` (workerd in locale). Resta aperto: §3 punto 3 (tavoli da soli senza account) è ancora «proposta da
   confermare con Sergio»; il QR della TV e la pagina `#/collega/CODICE` sono delle pagine (punto 2).
2. Pagine: foglio «serve un account», accesso con Google e Apple, registrazione con password, recupero e cambio,
   dispositivi collegati, profilo, uscita ovunque, schermata della TV con il codice di abbinamento, «Collega la TV» con
   il codice. Prove in `test/hub`.
3. Prove dei percorsi (sotto) sul server di sviluppo con gli account accesi e Postgres; poi staging; poi produzione con
   i passi di Sergio.

## 9. Percorsi da provare

1. Ospite che entra in un tavolo. 2. Utente che apre un tavolo. 3. Nuovo utente con email e codice. 4. Google e Apple
(finti fornitori). 5. Ospite che si registra dopo. 6. Più giocatori nello stesso tavolo. 7. TV collegata con il codice di
abbinamento e con il QR. 8. Telefono che cade e torna. 9. Capotavola che cade (passaggio e ritorno). 10. Uscita e
rientro. 11. Tentativi non autorizzati: aprire un tavolo con gli amici senza account, abbinare una TV senza essere
capotavola, sedersi a un tavolo da solo, intestazioni finte, troppi codici sbagliati. 12. Nessuna carta altrui nelle
viste della TV e degli altri telefoni.
