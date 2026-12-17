# Dati per Iubenda: che cosa tratta davvero Desco oggi (17/12/2026)

Per Sergio, da tenere aperto mentre compila Iubenda. Tutto ciò che segue è stato letto nel codice del ramo di lavoro
il 17/12/2026, con gli account spenti (`"ACCOUNTS": "spenti"` in `wrangler.jsonc`). Dove una cosa non è stata
verificata lo diciamo. Non è un parere legale: l'informativa generata va riletta, e per i minori serve un legale
(`registro-rischi.md`, R7).

## 1. Prima di cominciare: che cosa manca

| Che cosa | Chi | Nota |
|---|---|---|
| **Titolare del trattamento**: nome o ragione sociale, indirizzo, email di contatto | Sergio | Va scritto solo in Iubenda, mai nel repository. Se è un'impresa servono anche partita IVA e i dati dell'art. 7 del D.Lgs. 70/2003 (non riletto sul testo ufficiale). |
| **Email di contatto sul dominio nuovo**, per esempio `privacy@<dominio>` | Sergio | Cloudflare Email Routing la inoltra alla sua casella. Non usare l'indirizzo personale. |
| **Indirizzo del sito** | Sergio | Il dominio nuovo, non l'indirizzo provvisorio (contiene il cognome). |
| **Abbonamento a Iubenda** | Sergio | Il piano e la spesa li decide Sergio. I prezzi nel piano di lancio non sono stati ricontrollati. |
| **Tre controlli nel pannello di Cloudflare** | Sergio | Web Analytics spento, Zaraz spento, e che cosa contiene una riga vera di Workers Logs (§4). |

## 2. Quali dati si trattano oggi, dove e per quanto

| Dato | Chi lo dà | Dove va | A che cosa serve | Per quanto resta | Dove nel codice |
|---|---|---|---|---|---|
| Nome scelto (fino a 16 lettere, filtrato), animale, colore | l'ospite | Al tavolo (Durable Object «Table» su Cloudflare) e, dentro la vista del tavolo, agli altri telefoni e alla TV | Far vedere chi è seduto | Fino alla chiusura del tavolo: 6 ore dopo l'ultima attività, se nessuno è collegato | `services/table/src/table.js` (righe 75, 566-575, 954) |
| Impronta della chiave del telefono (SHA-256 della chiave casuale `desco.chiave` con il prefisso `tavolo:`) | il telefono, da solo | Al tavolo. La chiave in chiaro non si conserva sul server | Ritrovare il proprio posto se la pagina si ricarica | Come il tavolo | `table.js` righe 112-113, 473 |
| Seconda impronta della stessa chiave (`ospite`, pensata per le classifiche di G14) | il telefono, da solo | Al tavolo. **Si calcola anche con gli account spenti** (riga 575), ma senza database non esce dal tavolo | Oggi nessuno | Come il tavolo | `table.js` riga 575 |
| Mosse, carte, punti della partita | il gioco | Al tavolo | Giocare | Come il tavolo | `services/table/src/durable.js` |
| Leghe tra amici: nome della lega, nome di ogni persona, impronta della sua chiave, punti, partite | chi apre la lega o ci entra | Durable Object «Lega» su Cloudflare | Classifica della lega | 30 giorni dopo la fine, oppure 90 giorni senza partite; chi l'ha aperta la può cancellare subito | `packages/leghe/src/privata.js` righe 18-19, `services/lega/src/durable.js` riga 47 |
| Indirizzo IP, tipo di browser, indirizzo della pagina chiesta | il browser, a ogni richiesta | Cloudflare (rete e, molto probabilmente, Workers Logs) | Consegnare il sito, sicurezza | Workers Logs: fino a 7 giorni secondo Cloudflare. **Da confermare nel pannello** (§4) | `wrangler.jsonc` (`observability`) |
| Segnalazioni tecniche del browser (violazioni della Content-Security-Policy): la regola violata e l'indirizzo bloccato | il browser | Una riga nei log, ripulita | Sicurezza | Come i log | `services/api/src/rotte-base.js` righe 20-39 |
| Indirizzo IP e dati tecnici del dispositivo verso Google | il telefono o il Chromecast | Google (`www.gstatic.com`) | Collegare la TV con Google Cast | Non lo sappiamo: lo decide Google | `apps/hub/src/cast.js` righe 53 e 76 |

**Che cosa Desco non raccoglie oggi** (verificato nel codice): email, password, data di nascita, età, posizione,
rubrica, foto, microfono, fotocamera (l'intestazione `Permissions-Policy` in `dist/_headers` le spegne). Nessun
cookie. Nessuna statistica. Nessuna pubblicità. Nessuna chat libera.

**Attenzione a due frasi che oggi non si possono scrivere:** «i dati stanno in Europa» (in produzione i tavoli non
hanno la giurisdizione UE: §5) e «non conserviamo l'indirizzo IP» (finché i log delle chiamate sono accesi: §4).

## 3. Strumenti di memorizzazione sul dispositivo

Nessun cookie con gli account spenti. Il sito scrive nella memoria del browser (`localStorage`), nella memoria della
scheda (`sessionStorage`) e nella cache del service worker. Niente di questo viene letto da terzi e niente serve a
riconoscere una persona tra un sito e l'altro.

| Strumento | Chiavi | A che cosa serve | Quanto resta |
|---|---|---|---|
| `localStorage` | `desco.chiave` | Chiave casuale del telefono: fa ritrovare il posto al tavolo e nelle leghe | Finché la persona non cancella i dati del sito |
| `localStorage` | `desco.nome`, `desco.animale`, `desco.colore` | Il nome e l'animale scelti, per non richiederli | Come sopra |
| `localStorage` | `desco.cammino` | Livello e traguardi dell'ospite. Non vanno al server | Come sopra |
| `localStorage` | `desco.tavoli`, `desco.seduto.<CODICE>`, `desco.casa`, `desco.leghe`, `desco.leghe.spiegate` | Ultimi tavoli e leghe, per «Torna al tavolo» | Come sopra (i tavoli vecchi si tolgono da soli) |
| `localStorage` | `desco.mazzo`, `desco.indici`, `desco.conferma`, `desco.silenzioso`, `desco.suoni`, `desco.voce`, `desco.posti`, `desco.computer.<id>` | Preferenze: mazzo, suoni, vibrazione, conferma delle mosse, partite contro il computer | Come sopra |
| `localStorage` | `desco.intro`, `desco.giocato.<id>`, `desco.aiuto.*` | Ricordare quali spiegazioni sono già state viste | Come sopra |
| `sessionStorage` | `desco.tv.<CODICE>`, `desco.modo.<CODICE>`, `desco.modo.gioco.<id>`, `desco.contro.<CODICE>`, `desco.sigillo` | Stato della scheda: TV collegata, modo di gioco, controllo del mazzo sigillato | Fino alla chiusura della scheda |
| Cache del service worker | cache `desco-…` | I file del sito, per aprirlo anche senza rete | Fino alla versione successiva del sito |
| Cookie | nessuno oggi | Con gli account accesi nascerà il cookie di sessione `tavolata.session_token` | (futuro) |

Fonte dell'elenco: ricerca di `desco.` in `apps/hub/src/` e commento in testa a `apps/hub/src/store.js`;
`apps/hub/src/chiavi.js` sposta una volta sola le vecchie chiavi `tavolata.*` su `desco.*`.

### Serve il banner?

**Con ciò che c'è oggi, la lettura delle linee guida dice di no; serve l'informativa.** Le «Linee guida cookie e altri
strumenti di tracciamento» del Garante (provvedimento n. 231 del 10 giugno 2021, doc. web 9677876, letto il
17/12/2026 su https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9677876) dicono che per i cookie
tecnici il titolare è «assoggettato al solo obbligo di fornire specifica informativa» (punto 5) e che, se ci sono solo
strumenti tecnici, l'informazione può stare nella pagina iniziale o nell'informativa generale (punto 7.1).

Due limiti di questa verifica: le linee guida non nominano `localStorage` (che valga la stessa regola è una lettura
per analogia con l'art. 122 del Codice privacy, che parla di «archiviazione delle informazioni nell'apparecchio
terminale»), e abbiamo letto circa tre quarti del testo. Chi vuole la certezza la chiede al legale.

Quindi in Iubenda: **Privacy and Cookie Policy sì, Cookie Solution (il banner) no**, finché non si accende una di
queste cose: statistiche di terzi, Cloudflare Web Analytics o Zaraz, pubblicità, pulsanti o video incorporati dai
social, caratteri o script da altri domini. Quel giorno PRD avvisa LEG prima.

## 4. Fornitori

| Fornitore | Che cosa fa | Dati che vede | Dove | Che cosa scrivere in Iubenda |
|---|---|---|---|---|
| **Cloudflare, Inc.** (Workers, Durable Objects, Workers Logs, rete) | Ospita il sito, i tavoli e le leghe | Tutto ciò che è al §2 | Rete mondiale; metadati e log trattati «negli Stati Uniti e in Europa» | Hosting e infrastruttura: Cloudflare. Responsabile del trattamento; l'accordo sul trattamento è parte del contratto dei piani fai da te («no action is required»). Trasferimento verso gli Stati Uniti: Data Privacy Framework e clausole contrattuali tipo. Fonte: https://www.cloudflare.com/trust-hub/gdpr/ |
| **Google** (Google Cast) | Dà la libreria per collegare la TV | Indirizzo IP e dati tecnici del telefono Android e del Chromecast | Stati Uniti e altrove | Un servizio di Google che si attiva solo quando la persona tocca «Collega la TV» da Chrome su Android, e sul Chromecast che riceve il tavolo. Se Iubenda non ha la voce «Google Cast» si aggiunge un servizio personalizzato. |
| **Cloudflare Email Routing** | Inoltra la posta di contatto | Le email che le persone scrivono al titolare | Cloudflare | Contatto via email: chi scrive dà il suo indirizzo e ciò che scrive. |
| **Iubenda** | Ospita i testi legali | Chi apre il link vede una pagina di Iubenda (Iubenda vede l'indirizzo IP) | UE | Nessuno script di Iubenda nel sito (G24): basta il link. |

**Workers Logs, il punto da chiarire.** Secondo la documentazione di Cloudflare (letta il 17/12/2026,
https://developers.cloudflare.com/workers/observability/logs/workers-logs/) ogni chiamata lascia una riga con indirizzo,
metodo, intestazioni e alcune proprietà della richiesta; i log «can retain client IP addresses in headers such as
cf-connecting-ip»; durano al massimo 7 giorni; si spengono con `invocation_logs = false`. Due strade:

- **A (consigliata):** PRD spegne i log delle chiamate. Restano le righe scritte dal nostro codice, già ripulite da
  email, chiavi e IP (`services/api/src/registro.js`). In Iubenda l'IP si dichiara solo come dato che passa dalla rete.
- **B:** i log restano accesi. In Iubenda si dichiara: indirizzo IP e dati del browser, conservati fino a 7 giorni, per
  sicurezza e per trovare i guasti.

Non verificato: nell'indirizzo delle richieste dei tavoli compare il codice del tavolo (5 lettere); il nome dell'ospite
viaggia nei messaggi del WebSocket e non nell'indirizzo, ma non abbiamo guardato una riga vera dei log.

## 5. Che cosa scrivere, voce per voce

- **Finalità:** far funzionare il gioco (tavoli, leghe tra amici, collegamento della TV), sicurezza del servizio,
  rispondere a chi scrive.
- **Dati:** nome scelto e animale; un codice del dispositivo reso irriconoscibile; mosse e punti; dati tecnici di
  navigazione (indirizzo IP, browser); memoria del dispositivo (§3).
- **Base giuridica:** la sceglie Iubenda tra quelle possibili; per il gioco di solito è l'esecuzione del servizio
  chiesto dalla persona. Per i minori di 14 anni è una domanda per il legale (R7).
- **Conservazione:** tavolo 6 ore dopo l'ultima attività con nessuno collegato (un tavolo con una TV lasciata accesa
  resta finché la TV è collegata); leghe 30 giorni dopo la fine o 90 giorni senza partite; log fino a 7 giorni (se
  restano accesi); memoria del telefono finché la persona non la cancella.
- **Luogo:** Cloudflare, anche fuori dall'UE. Non scrivere «solo in UE»: in produzione manca `TAVOLI_GIURISDIZIONE`
  (`wrangler.jsonc`: c'è solo in `env.staging`; `services/signal/src/worker.js` riga 115) e, secondo Cloudflare, senza
  giurisdizione un oggetto nasce vicino alla prima richiesta e poi non si sposta
  (https://developers.cloudflare.com/durable-objects/reference/data-location/).
- **Diritti:** accesso, cancellazione e gli altri del GDPR, scrivendo all'email di contatto. Nota pratica: senza
  account Desco non sa chi è chi. Chi vuole cancellare tutto subito cancella i dati del sito dal browser; i tavoli si
  cancellano da soli.
- **Minori:** Desco non chiede l'età agli ospiti. Proposta di frase: «Se hai meno di 14 anni, gioca insieme a un
  adulto di casa e usa un soprannome.» Da far vedere al legale.
- **Che cosa non mettere:** promesse su prezzo e pubblicità («gratis per sempre», «senza pubblicità», «niente
  acquisti»: G19), e niente che parli di denaro o premi.

## 6. Richiesta per PRD: le frasi non vere di `TESTI.privacy`

File `apps/hub/src/conto.js`, oggetto `TESTI.privacy` (righe 18-25). La pagina è raggiungibile oggi da tutti gli
ospiti: menu «?» → «Come funziona» → «Altro» → «Informativa sui dati» (`apps/hub/src/menu.js` riga 298). LEG non ha
toccato il codice. I testi proposti vanno passati dalla skill `scrittura-desco` prima di entrare.

| Riga | Frase di oggi | Perché non è vera | Versione proposta |
|---|---|---|---|
| **19** | «Senza account, il nome e l'animale che scegli restano salvati solo sul tuo telefono.» | Quando ti siedi a un tavolo, nome, animale e colore vanno al tavolo sul server e li vedono gli altri (`table.js` righe 566-575). Nelle leghe il nome resta fino a 90 giorni. | «Il nome e l'animale che scegli restano sul tuo telefono. Quando ti siedi a un tavolo li vedono gli altri giocatori, e il tavolo li tiene finché resta aperto: si cancella 6 ore dopo l'ultima mossa, se nessuno è collegato.» Più una frase per le leghe: «In una lega tra amici il tuo nome e i tuoi punti restano fino a 30 giorni dopo la fine della lega, o 90 giorni se nessuno gioca più.» |
| **21** | «Se giochi come ospite con altre persone, conserviamo un codice anonimo del telefono, il nome e l'animale che hai scelto e i risultati. Dopo 12 mesi senza giocare, cancelliamo questi dati.» | È la regola di G14 per le classifiche, che sono spente: oggi non esiste un database e niente resta 12 mesi. In più il codice non è «anonimo» nel senso della legge: è un'impronta che riconosce lo stesso telefono. | Togliere la frase finché le classifiche sono spente. Al suo posto: «Per farti ritrovare il tuo posto, il tavolo tiene un codice del tuo telefono reso irriconoscibile. Si cancella insieme al tavolo.» |
| **24** | «I dati stanno in Europa. Non li vendiamo.» | In produzione i tavoli non hanno la giurisdizione UE e Cloudflare tratta metadati e log anche negli Stati Uniti. | «I dati stanno sui server di Cloudflare, che possono trovarsi anche fuori dall'Unione europea. Non li vendiamo.» Se PRD mette `TAVOLI_GIURISDIZIONE=eu` in produzione si può dire: «I tavoli stanno su server nell'Unione europea.» |

**Una quarta frase da sistemare (riga 22):** «Non conserviamo il tuo indirizzo IP né la tua posizione.» Con i log delle
chiamate accesi Cloudflare può conservare l'IP fino a 7 giorni (§4). O PRD spegne quei log, e la frase diventa «Non
conserviamo il tuo indirizzo IP né la tua posizione: il tuo indirizzo passa dalla rete solo per consegnarti le
pagine», oppure la frase diventa «Il tuo indirizzo IP resta nei registri tecnici per 7 giorni al massimo. Non
conserviamo la tua posizione.»

**Le righe 20, 22 (password) e 23** parlano dell'account, che oggi non c'è: per l'ospite sono rumore. Proposta per il
lancio: la pagina mostra solo le frasi che valgono oggi (le quattro corrette qui sopra, più Google Cast: «Se colleghi
la TV con Chromecast, il tuo telefono scarica un programma di Google, che vede il tuo indirizzo IP.») e sotto il link
all'informativa completa di Iubenda. Le frasi sull'account tornano quando gli account si accendono.

**Anche `TESTI.termini` (righe 26-32)** parla di account e Descoin: vedi `condizioni-uso-traccia.md`.

Altre richieste per PRD legate ai dati: togliere `/screen/` e `/controller/` dalla build (R20); un file con le licenze
dei caratteri nella build (R15); controllare la pagina del ricevitore rispetto alle condizioni di Google Cast (R19).

## 7. Che cosa cambia quando si accende qualcosa

| Che cosa si accende | Dati nuovi | Che cosa va rifatto prima |
|---|---|---|
| **Account** (G10) | Email, nome utente, nome visibile, impronta della password, consensi con data e versione, sessioni, cookie `tavolata.session_token`, impronta ridotta dell'indirizzo di rete negli eventi di sicurezza (`services/api/src/ip.js`), accesso con Google o Apple, Turnstile di Cloudflare, invio di email | Informativa e condizioni scritte o riviste da un legale (la versione dei consensi oggi è «2026-12-bozza»); soglia dei 14 anni; fornitori nuovi in Iubenda (database Neon a Francoforte, fornitore delle email, Google, Apple); registro dei trattamenti; valutazione d'impatto da chiedere al legale; `TAVOLI_GIURISDIZIONE=eu`. Il cookie di sessione è tecnico: ancora niente banner. |
| **Classifiche e ospiti in classifica** (G14) | Codice dell'ospite (impronta), nome e risultati sul database, per 12 mesi senza giocare | La frase della riga 21 torna vera e si rimette. Nomi visibili a tutti in classifica: va detto prima che la persona giochi. |
| **Descoin, sfida del giorno, traguardi** | Saldo e movimenti legati all'account | Condizioni: che cosa sono i Descoin e che non si cambiano in denaro né in premi veri. Parere del legale. |
| **Statistiche del prodotto** (registro degli eventi, `08-monetizzazione.md` §4) | Eventi di gioco | Se sono nostre, aggregate e senza identificare nessuno, le linee guida le trattano come tecniche a certe condizioni (punto 7.2: dati aggregati, un solo sito, IP mascherato). Se sono di terzi o servono a profilare: banner e consenso. LEG va sentito prima. |
| **Pubblicità, negozio, abbonamenti** (G19) | Dati di pagamento, identificatori pubblicitari | Banner del consenso, condizioni di vendita, recesso, minori di 18 anni: legale obbligatorio. |
| **App negli store** | Ciò che chiedono Google e Apple | Schede sulla privacy degli store, classificazione per età. |
