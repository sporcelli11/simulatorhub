# Registro di validazione · SimulatorHub

Che cosa è stato verificato, dove e da chi. Si aggiorna a ogni prova (diario in fondo). Regola (decisione D6): **niente è
validato perché funziona in sviluppo**; ogni funzione dichiara il livello più alto raggiunto e i problemi trovati.

## Livelli

| Livello | Dove | Chi | Che cosa dimostra |
|---|---|---|---|
| **L0** | prove automatiche (`npm test`) | agente | logica, contratti, casi limite, dati registrati |
| **L1** | browser sul computer di sviluppo, telefono simulato o registrazioni | agente | integrazione, interfaccia, flussi |
| **L2** | **Android dell'utente a casa** (Samsung Galaxy S24 Ultra, Chrome), rete di casa | utente con l'agente | sensori veri, rete vera, ergonomia per una persona |
| **L3** | almeno un altro Android (fascia media), altro browser (Samsung Internet, Firefox) | utente o persone vicine | differenze tra dispositivi |
| **L4** | **iPhone** (Safari) | **in attesa di un dispositivo** | permessi, assi, segni, schermo acceso su iOS |
| **L5** | persone diverse dall'utente, da casa loro | piccolo gruppo | primo utilizzo, comprensione, divertimento |

## Stato attuale (29/11/2026, traguardo M1 «il controller parla»)

| Funzione | Livello | Prove / note | Da verificare |
|---|---|---|---|
| Riferimenti, assi, mano, quaternioni, filtro d'orientamento (`motion-frames.js`) | L0 | `test/platform/frames.test.mjs`; ordine degli assi di Chrome confermato su 5 finestre di campioni veri (Android, 28/10) | L2 sul telefono dell'utente; L4 su iPhone |
| Contratti (`motion-contracts.js`) | L0 | `contracts.test.mjs` | — |
| Primitive: picco, pausa, inversione (`motion-primitives.js`) | L0 · L1 | sui campioni veri ritrova i 6 colpi del riferimento del tennis; nel browser il picco gira sul telefono simulato e arriva allo schermo | L2 con gesti veri |
| Rilevazione di ordine degli assi e segno (`axis-detect.js`, MS-A-01) | L0 · L1 · **L2** (Android) | 4 casi ordine × segno su dati sintetici realistici; sui campioni veri (colpi veloci) non decide mai l'ordine sbagliato; nel browser rileva x,y,z/+ e z,x,y/− su due telefoni simulati; **L2 (29/11)**: sul Samsung S24 Ultra con Chrome 158 ordine x,y,z e segno + (il segno l'ha dato beta: la posa da sola non è bastata) | ripetere la posa per capire perché non è bastata; **L4**: Safari |
| Sessione del controller (`controller-session.js`) | L0 · L1 | nel browser: abbinamento → calibrazione → pronto | L2 con schermo spento e rete che cade davvero |
| Protocollo (`packages/protocol`) | L0 | `test/protocol/` | — |
| Abbinamento: logica delle stanze, server locale | L0 | `test/signal/` (anche WebSocket veri in locale): codice monouso, ripresa, quattro posti, tentativi limitati, sostituzione | — |
| Abbinamento online (Worker + Durable Object) | L0 | involucro provato con un finto ambiente Cloudflare | **non ancora pubblicato**: prova sul servizio vero dopo il deploy |
| Rete del browser (segnalazione, WebRTC, orologio, salute) | L0 · L1 · L2 (in parte) | finti in Node; WebRTC vero tra due pagine Chromium: percorso «rete locale», giro ~1 ms, ~60 Hz ricevuti | **L2**: Wi-Fi di casa, rete mobile, TURN (non ancora configurato) |
| Pagina del controller (avviso di sicurezza, permessi, sensori, calibrazione, ripresa) | L1 · L2 (in parte) | telefono **simulato** (eventi devicemotion sintetici) in Chromium con emulazione di un Android e di un iPhone: avviso mai bloccante, assi rilevati, ricarica con ripresa nello stesso posto, QR usato rifiutato | **L2**: tutto sul telefono vero; **L4**: permesso e assi su iPhone |
| Pagina dello schermo (QR, posti, dati in tempo reale, gesti, percorso, latenza) | L1 | Chromium 158 | L2 con computer e TV veri |
| Registrazioni etichettate e laboratorio (`recording.js`, `apps/screen/src/lab*.js`, `tools/lab/`) | L0 · L1 | formato, punteggio a finestre, analisi con parametri; nel browser: consenso obbligatorio, istruzioni anche sul telefono, file scaricato con campioni ed etichette | **L2**: sessioni vere dell'utente (MS-P3-11) |
| Hub dello schermo con il nuovo design: pavimento con i campi, scelta inclinando il telefono, «Gioca» con un colpo, frecce della tastiera, pannello degli strumenti | L0 · L1 | rollio e isteresi provati (`test/screen/hub.test.mjs`); nel browser: campo cambiato inclinando il telefono simulato, il telefono mostra il campo scelto, un colpo fa partire «Gioca» | **L2**: soglie dell'inclinazione con la mano vera (25° tenuti 0,3 s), leggibilità sulla TV dal divano |
| Giochi | — | solo progetto (`docs/*_GAME_DESIGN.md`); nell'hub compaiono «in arrivo» | tutto |

Nota del 29/11 (L1): Chromium 158 espone anche lui `DeviceMotionEvent.requestPermission()`; senza permesso concesso
risponde «negato». La pagina lo chiede già dentro il tocco su «Continua» (stesso flusso di iPhone). Se su Chrome Android
compaia davvero una richiesta all'utente è da vedere sul telefono (L2).

## Punti iOS da verificare su iPhone (L4)

Ricavati dalle specifiche e dalla documentazione (fonti in `docs/riferimenti/audit-simulatore-tennis/A6_ricerca_regole_api.md`
e `docs/MOTION_CONTROLLER_SPEC.md` §1.2). Finché non c'è un iPhone restano aperti.

| # | Punto | Cosa dicono le fonti | Soluzione progettata | Stato |
|---|---|---|---|---|
| I1 | Permesso del movimento | `DeviceMotionEvent.requestPermission()` dentro un gesto dell'utente; disponibile da iOS 13 secondo Apple, da 14.5 secondo i dati di compatibilità | pulsante «Attiva i sensori» che chiama il permesso prima di ogni `await`; messaggio se negato, con le istruzioni per riattivarlo | DA VERIFICARE SU IPHONE |
| I2 | Ordine degli assi di `rotationRate` | la bozza W3C attuale ha alpha attorno a x; il comportamento di Safari non è verificato | rilevazione automatica nei primi secondi con `scoreGyroOrder` (gravità prevista contro misurata) | DA VERIFICARE SU IPHONE |
| I3 | Segno dell'accelerazione | nel tennis un iPhone (29/10) dava il segno opposto ad Android | rilevazione dalla gravità a telefono fermo (l'alto deve essere positivo) | DA VERIFICARE SU IPHONE |
| I4 | Frequenza | 60 Hz nel codice di WebKit | misura della frequenza in sessione | DA VERIFICARE SU IPHONE |
| I5 | Schermo acceso | Wake Lock da Safari 16.4 (nelle web app sulla schermata Home da 18.4) | Wake Lock ripreso a ogni ritorno visibile; avviso se non disponibile | DA VERIFICARE SU IPHONE |
| I6 | Vibrazione | assente in Safari | ogni conferma anche con suono e testo | progettato, nessuna dipendenza |
| I7 | Blocco dell'orientamento e schermo intero | non disponibili su iPhone per le pagine | la pagina funziona in verticale e in orizzontale; i sensori non dipendono dalla rotazione dello schermo | DA VERIFICARE SU IPHONE |
| I8 | Pagina aperta dal QR in un browser interno di un'app | i browser interni possono non concedere i sensori | rilevamento e messaggio «Apri in Safari» | DA VERIFICARE SU IPHONE |
| I9 | Modalità risparmio energetico | possibile riduzione della frequenza (non documentata) | misura della frequenza e avviso | DA VERIFICARE SU IPHONE |
| I10 | Orologio dei campioni | `event.timeStamp` di devicemotion e `performance.now()` dovrebbero avere la stessa origine (High Resolution Time) | la latenza e l'orologio usano entrambi; se su Safari differiscono la latenza mostrata è sbagliata (il riconoscimento no) | DA VERIFICARE SU IPHONE |

## Da verificare sul servizio pubblicato (Cloudflare)

Non riproducibili in locale: si controllano al primo deploy (`docs/PUBBLICAZIONE.md`).

| # | Punto | Come si vede |
|---|---|---|
| C1 | Il Worker parte con la configurazione (`wrangler.jsonc`, Durable Object SQLite) | **verificato il 29/11**: deploy riuscito, `/health` risponde «ok» |
| C2 | `/` mostra la pagina dello schermo; `/controller/` la pagina del telefono | **verificato il 29/11** |
| C3 | Stanze: abbinamento, ripresa, sostituzione del collegamento vecchio, posto «assente» | **verificato il 29/11 con telefoni simulati** (`BASE=… npm run e2e` contro il Durable Object vero: tutti i passi OK; origine estranea rifiutata con 403); col telefono vero: MS-V-01 |
| C4 | Battito del WebSocket servito dall'auto-risposta (`ping` → `pong`) senza svegliare l'oggetto | strumenti per sviluppatori del browser, scheda Rete |
| C5 | `getWebSockets()` dopo una chiusura dal servizio, allarme di pulizia dopo `deleteAll` | log del Worker (osservabilità attiva) |
| C6 | Intestazioni di `_headers` anche su `/` (servita passando dal Worker) | **verificato il 29/11**: presenti su `/` e su `/controller/` |

## Diario delle prove

| Data | Livello | Che cosa | Esito | Problemi | Commit |
|---|---|---|---|---|---|
| 29/11/2026 | L0 | prove della piattaforma | 55/55 | — | `1bde0c4` |
| 29/11/2026 | L0 | protocollo, abbinamento, rete, rilevazione degli assi | 99/99 | le prove hanno trovato un difetto (un collegamento sostituito riceveva ancora i messaggi): corretto | vedi `git log` |
| 29/11/2026 | L0 · L1 | revisione indipendente del codice di M1: 11 rilievi (collegamento diretto che fallisce prima di aprirsi senza nuovo tentativo, posti mai liberati, ricollegamenti inutili, stato vecchio dopo la ricarica del telefono, testo del telefono inserito nello schermo senza escape, posto fermo in «collegato» dopo 10 s di silenzio, server locale che cade con un messaggio enorme, QR invalidato appena rinnovato, chiusure nel Durable Object, origine non controllata e limiti, telefono senza giroscopio bloccato in calibrazione) | tutti corretti, ognuno con una prova; 109/109 e `npm run e2e` OK con tre casi nuovi (gesti dopo la ricarica, ricarica dello schermo, telefono senza giroscopio) | la prova nuova ha trovato un altro difetto: l'avviso «senza giroscopio» spariva all'apertura del collegamento (corretto) | vedi `git log` |
| 29/11/2026 | L1 | `npm run e2e`: schermo e due telefoni simulati in Chromium 158, servizio locale, WebRTC vero | OK: assi rilevati (errore 0,4° contro 8,1°), «pronto», ~60 Hz ricevuti, picco 917 °/s dal telefono, schermo spento/riacceso visto, ricarica con ripresa come giocatore 1, secondo telefono come giocatore 2 con assi z,x,y e segno −, QR già usato rifiutato | Chromium chiede il permesso dei sensori (vedi nota) | vedi `git log` |
| 29/11/2026 | L1 (servizio vero) | primo deploy su Cloudflare; `BASE=https://simulatorhub.s-porcelli.workers.dev npm run e2e`: schermo e telefoni simulati in Chromium, abbinamento e stanze sul Durable Object vero | OK, tutti i passi (assi, «pronto», gesti, ricariche, secondo telefono, senza giroscopio, QR usato rifiutato); origine estranea rifiutata (403) | il primo deploy era fallito (comando di build vuoto, `dist` mancante): corretto con lo script `prepare` | vedi `git log` |
| 29/11/2026 17:18 | **L2** | prima prova a casa: Samsung Galaxy S24 Ultra con Chrome 158 e computer sulla stessa Wi-Fi, sito pubblicato, scaletta di `docs/PUBBLICAZIONE.md` §2 | secondo l'utente «nessun blocco o problema»: QR, avviso, sensori, calibrazione, «pronto»; 60,0 Hz sul telefono; assi x,y,z, segno + (da beta); percorso «rete locale», giro 27 ms (statistiche ICE); gesti riconosciuti sul telefono (picchi 284–482 °/s; scarti sotto soglia con il motivo) | nello screenshot dello schermo: 0 Hz ricevuti, 29 campioni persi, campione → schermo p50 7,6 s e p90 8,4 s; sul telefono giro 2.053 ms. Ipotesi [I]: dopo lo stacco della Wi-Fi il collegamento diretto è rimasto «aperto» ma muto e i campioni si sono accodati (coda fino a 64 KB ≈ 20 s). Correzioni: coda di 2 KB, collegamento muto rifatto dopo 2,5 s, avviso sul telefono, riconnessione al ritorno della rete; da riprovare a L2. Da chiarire: se Chrome ha chiesto il permesso dei sensori | vedi `git log` |
| 29/11/2026 | **L2** | seconda prova: stacco della Wi-Fi del telefono per 10 s, con le correzioni del collegamento muto | **OK**: collegamento diretto rifatto da solo (1 volta), ricevuti 62,7 Hz, campione → schermo p50 13 ms e p90 63 ms, giro dell'orologio 10 ms, percorso «rete locale» 18 ms | nello screenshot il posto era in «calibrazione» perché l'utente stava ancora calibrando (non un difetto); aggiunto l'avanzamento della calibrazione sullo schermo per le prossime prove | vedi `git log` |
| 29/11/2026 | L0 · L1 | laboratorio delle registrazioni: 112/112; `npm run e2e` con una sessione di laboratorio (tennis tavolo, 2+2 ripetizioni): file scaricato con 828 campioni e 4 etichette | OK | — | vedi `git log` |
| 29/11/2026 | L2 (nota) | permesso dei sensori su Chrome Android: l'utente ricorda che probabilmente è stato chiesto | da confermare alla prossima prova | — | — |
| 29/11/2026 | L0 · L1 | nuovo design applicato (caratteri ospitati nel sito, hub con il pavimento, telefono con «la tua linea»), registro dei giochi, scelta inclinando: 115/115; `npm run e2e` con il passo nuovo sull'hub | OK | nelle prime schermate le etichette dei campi e l'avviso «in arrivo» si sovrapponevano ai disegni: corretti | vedi `git log` |
| 03/12/2026 | L0 · L1 | riprogettazione «hub + giochi»: telaio dei giochi, hub 3D, bowling come primo gioco autonomo (titolo, preparazione, partita, pausa, risultati) | 149/149; nel browser, attraverso il sito vero: dall'hub si entra nel bowling, partita veloce intera con la tastiera fino ai risultati, uscita con palco vuoto, rientro; con telefono simulato: scelta inclinando, ingresso con un colpo, colpi che arrivano al gioco | bowling mai provato con un telefono vero: soglie del tiro e segno dell'effetto scelti a tavolino (L2 da fare); un'uscita durante il caricamento lasciava il gioco aperto (corretto) | vedi `git log` |
| 03/12/2026 | **L2** | prima partita a bowling dell'utente (Samsung S24 Ultra) | «come base mi piace»; il gioco si avvia e si gioca | (1) calibrazione troppo frettolosa, i movimenti erano chiesti tutti insieme; (2) impossibile dare l'effetto alla palla. Correzioni: calibrazione in tre passi da 2,2 s (avanti, indietro, di lato) con vibrazione a ogni passo; rotazione del polso integrata da 250 ms prima a 180 ms dopo il picco, soglie 8°–40° (erano 12°–70°, solo prima del picco); lo schermo scrive di quanti gradi ha letto il polso. Da riprovare a L2 | vedi `git log` |
| 03/12/2026 | L0 · L1 | secondo gioco: tennis tavolo (titolo, livello, preparazione, partita, allenamento, pausa, risultati), collegato all'hub | 187/187; nel browser, attraverso il sito vero: hub → tennis tavolo → partita breve intera con la tastiera fino ai risultati → hub → bowling → hub, palco vuoto a ogni uscita, nessun errore; telefono solo con eventi sintetici | mai provato con un telefono vero: finestra del tempo (±180/150/125 ms), forza, segno dell'effetto e compensazione della latenza (oggi 0) scelti a tavolino; premendo a caso si vinceva 11 a 0 a Facile (pausa dopo il colpo a vuoto portata da 280 a 450 ms, da ritarare); servizio semplificato; niente opzione per i mancini; suoni mai ascoltati | vedi `git log` |
| 03/12/2026 | **L2** poi L0 · L1 | seconda prova dell'utente: «tennis tavolo non ci siamo», calibrazione «graduale, non a countdown», grafica e visuale da rifare, colpi sul modello del simulatore di tennis in fiera | rifatti: calibrazione guidata dal movimento (`cal-guide.js`, nessun tempo che scorre); scena del tennis tavolo (piazza al tramonto, visuale ravvicinata, racchette sospese, pubblico); colpi: swing in anticipo tenuto fino al contatto, −0,10 s di anticipo umano e ritmo personale, direzione = tempo × lato (dritto/rovescio dalla rotazione attorno alla verticale), forza sul colpo tipico imparato giocando, mano destra/sinistra. 214/214; nel browser hub → tennis tavolo → hub → bowling senza errori | tutto da riprovare a L2: segno del lato, finestre, anticipo, soglie di forza; a Facile premendo a caso si vince circa una partita su due (scelta indulgente); una persona precisa batte Difficile con facilità; la riga sopra (±180/150/125 ms, pausa 450 ms) è superata | vedi `git log` |
