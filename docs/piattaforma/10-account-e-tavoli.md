# Piattaforma online · 10 · Account e tavoli (G26)

Stato: 18/12/2026, in lavorazione (server e pagine fatti, §8; prove sullo staging e sui telefoni da fare). Richiesta di
Sergio: chi vuole **giocare** entra da ospite, senza moduli; chi vuole **aprire e gestire un tavolo con gli amici** ha un
account. Il tavolo e l'account sono due cose diverse. Questo documento parte da ciò che c'è già (01-09 e l'analisi del
18/12 nel diario, passo 117) e dice che cosa cambia.

**G27 (18/12/2026) ha tolto i codici di 6 cifre e il nome utente.** Si entra con email e password («Accedi»), ci si
registra con un modulo solo («Registrati»: nome, cognome, data di nascita, nazionalità, città, email, password e
consensi) e si è subito dentro; l'email si conferma con un link che non ferma niente, e la password dimenticata e il
cambio dell'email passano da un link. Dove prima questo documento parlava del codice via email o del nome utente vale
G27 (`docs/DECISIONI.md`); il contratto delle rotte è in `08-api.md` §3 e §4.

## 1. Che cosa c'è già e che cosa manca

| Pezzo | Oggi | Manca |
|---|---|---|
| Accessi | Better Auth nel Worker (G27): email e password; registrazione con un modulo solo, dopo la quale si è dentro; link per confermare l'email (3 giorni, non ferma niente) e per la password nuova (un'ora, una volta sola); cambio dell'email con la password e un link al nuovo indirizzo; presa di possesso degli account non confermati; elenco delle sessioni e chiusura; blocco dopo 10 password sbagliate; Turnstile; Have I Been Pwned. Google e Apple nel codice, spenti (provati con finti fornitori). Niente codici di 6 cifre, niente nome utente | nel sito pubblicato tutto spento (`ACCOUNTS=spenti`) |
| Database | Postgres su Neon con Hyperdrive senza cache, migrazioni 0001-0006 (la 0006 aggiunge cognome, data di nascita, nazionalità, città e il consenso alle novità) | Neon creato (diario, passo 121); lo staging aveva le migrazioni fino alla 0005: la 0006 va applicata prima di provare G27 |
| Ospite | chiave casuale sul telefono, nome e animale, posto ritrovato con la chiave, codice del posto, «Eri seduto qui?», unione con l'account (`POST /api/io/ospite`) | niente |
| Tavolo | Durable Object per codice (5 lettere), capotavola = primo telefono, passaggio dopo 60 s, vista per posto, TV con la sola vista comune | legame con l'account, tavoli «da soli», limiti sui codici |
| Pagine dell'account | G27, `apps/hub/src/conto.js`: «Accedi», «Registrati», «Password dimenticata», «Nuova password», «Conferma email», «Profilo» (i tuoi dati, email, password, preferenze, dispositivi collegati, scarica i dati, cancella l'account, «Esci», «Esci da tutti i dispositivi»), «Completa i dati». `#/account[/…]` porta alle pagine nuove | prove sullo staging, sui telefoni e sulla TV di Sergio (L2) e su iPhone (L4) |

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
2. **Aprire un tavolo con gli amici chiede un account**: entrato, con i consensi del giorno e la data di nascita.
   L'email può essere ancora da confermare (G27: la conferma serve perché le partite contino, non per giocare). Il
   controllo è nel Worker (`POST /api/tavoli`), mai solo nella pagina.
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
7. **Meno di 14 anni**: si entra ai tavoli da ospite, non se ne aprono (G10). Lo dice la data di nascita: sotto i 14
   anni «Registrati» non crea l'account.

## 4. Il percorso

**Chi vuole giocare**: Desco → «Hai un codice?» oppure il QR sulla TV oppure il link → nome e animale → al tavolo.
Se ha un account ed è già entrato, il nome e l'animale vengono dal profilo.

**Chi vuole aprire un tavolo**: Desco → Gioca → sceglie il gioco → «Con gli amici» → se non è entrato, «Accedi» con
sopra la riga «Per aprire un tavolo con gli amici serve un account. Per sederti al tavolo di un altro non serve.» (e
«Gioca contro il computer», se il gioco lo ha). Il modulo ha email e password (con «Mostra»), «Password dimenticata?»,
«Non hai ancora un account? Registrati» e «Gioca come ospite»; Google e Apple stanno sotto, se accesi. Chi non ha un
account passa da «Registrati»: un modulo solo, e si è subito dentro. Dopo l'entrata il tavolo si apre da solo con il
gioco scelto (l'azione resta in sospeso sul telefono per 30 minuti, anche dopo il giro da Google o Apple) → «Collega la
TV» e «Invita». Se mancano consensi o dati (primo accesso con Google o Apple, account ripreso con «Password
dimenticata?»), prima viene «Completa i dati».

**Sulla TV**: «Con gli amici» porta all'abbinamento con il codice (`#/abbina`, §5). La TV non mostra mai «Accedi»,
«Registrati» o il profilo: la pagina la riconosce (ricevitore Cast o nome della TV nel browser) e dice «Sulla TV non
serve un account. Accedi dal telefono: la TV mostra il tavolo.».

**Chi gioca da solo**: Gioca → gioco → «Contro il computer» → si gioca subito, senza account.

**Ospite che diventa account**: da «Accedi» › «Registrati», oppure dal link «Tieni i tuoi risultati: crea un account»
a fine partita (solo a chi gioca da ospite, mai sulla TV). Il nome e l'animale del telefono passano al profilo se
l'account ha ancora quelli di base, e le partite da ospite passano all'account (`POST /api/io/ospite`); il posto al
tavolo resta lo stesso perché la chiave del telefono non cambia.

**Le pagine dell'account** (G27, `apps/hub/src/conto.js`): `#/accedi`, `#/registrati`, `#/password-dimenticata`,
`#/nuova-password/<gettone>` e `#/conferma-email/<gettone>` (i link delle email), `#/profilo` con «I tuoi dati»,
«Email», «Password» (solo per chi ne ha una), «Preferenze» (nome al tavolo, animale, novità via email), «Dispositivi
collegati», «Scarica i tuoi dati», «Cancella l'account», «Esci» ed «Esci da tutti i dispositivi». Da entrati «Profilo»
prende il posto di «Accedi», mai insieme. Finché l'email non è confermata il profilo mostra «Conferma la tua email» con
«Manda di nuovo»: si gioca e si aprono tavoli, ma le partite entrano nelle statistiche solo dopo la conferma, e un
account mai confermato si cancella dopo 7 giorni. `#/account[/…]` è la strada di G26 e porta alle pagine nuove. Al
tavolo e nelle classifiche gli altri vedono solo il nome al tavolo (alla registrazione è il nome) e l'animale.

**Uscire dall'account è uscire dal tavolo** (Sergio, 23/12/2026). Il posto è della chiave del telefono, non della
sessione: prima «Esci» chiudeva solo la sessione e il telefono restava seduto. Che cosa succede adesso:

| Che cosa fa la persona | Il posto |
|---|---|
| «Esci», «Esci da tutti i dispositivi» o cancella l'account | si lascia subito; con un tavolo aperto prima si chiede conferma |
| Chiude la pagina (dal 30/12/2026, G40) | il posto resta 5 minuti se la persona è sola o in una partita dove può giocare il computer, che muove per lei dopo 60 secondi (`chiusaMs`); altrimenti si lascia dopo 60 secondi. Da entrati il browser chiede conferma, con un testo suo |
| Ricarica, o riapre in tempo | resta |
| Nessuno gioca più | il tavolo si chiude: `docs/backoffice/12-tempo-reale.md` §5 |
| Passa a un'altra schermata di Desco durante la partita | resta, con la striscia «Torna al tavolo» |
| Blocca il telefono, cambia app, perde la rete, in partita | resta; dopo 3 minuti il computer fa la sua mossa |
| Lo stesso, fuori dalla partita | si lascia dopo 10 minuti (`fuoriMs`) se c'è un'altra persona; al ritorno si risiede da solo |

In partita lasciare vale come «Lascia la partita»: gioca il computer, oppure la partita finisce per tutti. Limiti: la
conferma del browser non esiste su iPhone e su Android non compare a chi toglie la scheda o l'app dall'elenco; lì il
segno della chiusura può non partire e il tavolo tratta la persona come un telefono bloccato. «Esci da tutti i
dispositivi» lascia i tavoli di questo telefono, non quelli aperti sugli altri. Codice: `uscita` e `liberaPosti` in
`services/table/src/table.js`, `lasciaTavoli` in `apps/hub/src/main.js`. Prove: `test/table/uscita.test.mjs`,
`test/hub/uscita.test.mjs`, `tools/e2e/hub-uscita-account.mjs`.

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
(5 $ al mese, già scelto in G25), Email Service di Cloudflare per le email con i link (conferma dell'email, password
nuova, nuovo indirizzo, avviso del cambio), Turnstile (gratuito), Have I Been Pwned (gratuito, k-anonimità), Google
(gratuito), Apple Developer Program (99 $ l'anno, solo se si accende Apple). Con G27 il modo principale è email e
password, come nelle piattaforme comuni; il codice di 6 cifre (G10) non c'è più. I link delle email non prendono il
posto della password: servono a confermare l'email, a scegliere una password nuova e a confermare un nuovo indirizzo.
Solo il link per confermare l'email fa anche entrare chi lo tocca, una volta sola (Better Auth,
`autoSignInAfterVerification`).

## 8. Piano

1. **Server: fatto il 18/12/2026** (non pubblicato). `TAVOLI_APERTURA` (`config.js`), `POST /api/tavoli` con modo e
   account (`services/table/src/apertura.js`), tavoli da soli, proprietario e capotavola, ripresa da un altro
   dispositivo con lo stesso account (`table.js`), limiti per indirizzo (`limitatoriDi`), `GET /api/stato` con
   `tavoli`, abbinamento della TV (Durable Object «Schermo», `services/table/src/schermo.js`, migrazione v4),
   `/api/auth/revoke-sessions` per uscire da tutti i dispositivi. Contratto per le pagine in `08-api.md` §5. Prove:
   `test/table/account-tavoli.test.mjs`, `test/db/tavoli.db-test.mjs`, elenco delle rotte in `test/api`. Provato anche
   su `wrangler dev` (workerd in locale). Resta aperto: §3 punto 3 (tavoli da soli senza account) è ancora «proposta da
   confermare con Sergio»; il QR della TV e la pagina `#/collega/CODICE` sono delle pagine (punto 2).
2. **Pagine: fatte** (G26, poi rifatte con G27 il 18/12/2026 come «Accedi», «Registrati», «Profilo»): accesso con
   Google e Apple, registrazione, password dimenticata e cambio, conferma dell'email, dispositivi collegati, profilo,
   uscita ovunque, schermata della TV con il codice di abbinamento, «Collega la TV» con il codice. Prove in `test/hub`
   (`conto.test.mjs`) e `tools/e2e/hub-account-vero.mjs`.
3. Prove dei percorsi (sotto) sul server di sviluppo con gli account accesi e Postgres; poi staging; poi produzione con
   i passi di Sergio.

## 9. Percorsi da provare

1. Ospite che entra in un tavolo. 2. Utente che apre un tavolo. 3. Nuovo utente con «Registrati» (email e password).
4. Google e Apple (finti fornitori). 5. Ospite che si registra dopo. 6. Più giocatori nello stesso tavolo. 7. TV
collegata con il codice di abbinamento e con il QR. 8. Telefono che cade e torna. 9. Capotavola che cade (passaggio e
ritorno). 10. Uscita e rientro. 11. Tentativi non autorizzati: aprire un tavolo con gli amici senza account, abbinare
una TV senza essere capotavola, sedersi a un tavolo da solo, intestazioni finte, troppi codici della TV sbagliati.
12. Nessuna carta altrui nelle viste della TV e degli altri telefoni.
