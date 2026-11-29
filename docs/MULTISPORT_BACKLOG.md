# Backlog tecnico · SimulatorHub

Data: 29/11/2026, riallineato alla piattaforma web domestica (`docs/DECISIONI.md`). **Priorità**: P0 blocca la milestone
successiva, P1 serve alla milestone, P2 migliora. **Taglia relativa** (niente durate inventate): S piccola, M media, L
grande, XL da spezzare prima di iniziare. **Assegnatario possibile**: Orch (orchestratore), A (controller, primitive,
strumenti), N (rete e segnalazione), B (tennis tavolo), C (pickleball), D (golf), E (bowling), U (utente: decisione o
prova con il suo telefono). **Livello**: livello di validazione minimo per chiudere il task (`docs/VALIDAZIONE.md`); un
task chiuso a L0/L1 che chiede L2 resta «in attesa di prova» finché la prova non è registrata.

Gli ID mantengono la numerazione della prima versione dove il task continua (i documenti di game design li citano). Tolti
rispetto alla prima versione (decisioni D1, D5, D7): modalità a 200 Hz dell'app Android (MS-P3-14), prova instabile e
CI del tennis (MS-T-01, MS-T-02), estrazioni dal tennis (MS-I-02, MS-I-03). Nuovi: rete (MS-N), web e hosting (MS-W),
validazione con l'utente (MS-V), sicurezza e privacy (MS-S), rilevazione degli assi (MS-A).

Abbreviazioni dei moduli: `PLT` = `packages/platform/src/`, `PRO` = `packages/protocol/`, `NET` = `packages/net/`,
`SIG` = `services/signal/`, `CTL` = `apps/controller/`, `SCR` = `apps/screen/`, `SCR/<id>` =
`apps/screen/src/sports/<id>/`, `TL` = `tools/`, `T` = `test/`.

## Stato al 29/11/2026 (sera)

| Task | Stato | Livello raggiunto |
|---|---|---|
| MS-D-01 | in parte: hosting deciso (Cloudflare, D9); restano TURN, `main`, prese, privacy | — |
| MS-W-01 | fatto con una variante: import relativi senza npm workspaces; HTTPS per il telefono dal sito su Cloudflare (niente certificato locale) | L1 |
| MS-P2-01, MS-P2-02 | fatti (`packages/protocol`) | L0 |
| MS-N-01 | fatto (logica comune + server Node + Worker/Durable Object) | L0 |
| MS-N-02 | fatto (`packages/net`) | L1 |
| MS-A-01 | fatto (`packages/platform/src/axis-detect.js`) | L0 · L1 (in attesa di L2 e L4) |
| MS-P3-02 | fatto, senza il codice breve da digitare (manca anche lato servizio) | L1 |
| MS-P3-03 | fatto in parte: posti p1…p4, ripresa con chiave, stanza dello schermo conservata nella scheda | L1 |
| MS-W-02 | fatto | L1 |
| MS-P3-04 | base: curve dei tre assi, candidati con motivi, frequenza, latenza, percorso | L1 |
| MS-V-01 | fatto: due prove sul telefono dell'utente (29/11) | L2 |
| MS-W-03, MS-N-03 (aggiornamento) | sito pubblicato su Cloudflare, aggiornato da GitHub a ogni push | L2 |
| MS-P3-05 | fatto: registrazione con consenso sullo schermo, file JSON Lines scaricato dall'utente (`packages/platform/src/recording.js`) | L1 |
| MS-P3-06 | fatto da riga di comando (`tools/lab/analizza.mjs`): rigioca, misura per gesto, confronta parametri; interfaccia nel browser da fare | L0 |
| MS-P3-08 | fatto: laboratorio sullo schermo con 5 piani (4 giochi + movimenti normali), segnale «ORA!» con suono e sul telefono | L1 |
| MS-P3-11 | in attesa: le registrazioni le fa l'utente quando ha tempo (`docs/PUBBLICAZIONE.md` §3) | — |
| MS-P3-01 | fatto: ciclo a passo fisso, numeri casuali con seme, punteggio a punti (`apps/screen/src/shared/`); camera, audio e HUD con il primo gioco | L0 |
| MS-P2-09 | fatto: registro statico con manifest validati (`apps/screen/src/sports/index.js`), giochi «in arrivo» nell'hub | L0 · L1 |
| MS-I-04 | fatto: GitHub Actions con prove, sintassi e build a ogni push (primo giro verde il 29/11) | L0 |
| Design | concept e sistema visivo applicati (`docs/DESIGN.md`); scelta del campo inclinando il telefono | L1 |

## M1 · «Il controller parla» (prima prova insieme a casa)

| ID | Titolo | Descrizione | Motivazione | Moduli | Dipende da | Pri. | Taglia | Accettazione | Test | Livello | Assegn. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MS-D-01 | Decisioni aperte dell'utente | fornitore di hosting e segnalazione (opzione A, B o C di `MULTISPORT_ARCHITECTURE.md` §5.4), account e dominio, TURN, creazione di `main`, prese con lo schermo verso il palmo, consulente per la privacy | cambiano infrastruttura, costi e testi | — | — | P0 | S | risposte in `docs/DECISIONI.md` | — | — | U |
| MS-W-01 | Monorepo e sviluppo locale | npm workspaces; Vite per `SCR` e `CTL`; comando che avvia schermo, controller e segnalazione locale; **HTTPS anche in sviluppo** (i sensori lo esigono): certificato locale accettato dal telefono oppure tunnel HTTPS temporaneo. Incertezza: il certificato locale su Android è scomodo, il tunnel porta il traffico fuori casa: si sceglie dopo una prova | provare dal telefono vero fin dal primo giorno | radice, `SCR`, `CTL` | — | P0 | M | un telefono sulla stessa Wi-Fi apre la pagina del controller in HTTPS e riceve `devicemotion` | `npm test` verde; prova manuale descritta nel README | L2 | Orch |
| MS-P2-01 | Protocollo v1 | `PRO`: `hello` con versione e capacità (`hz`, `platform`, `browser`, `axisOrder`, `accSign`, `gyroFS`, `accelFS`, `wakeLock`, `vibrate`), `welcome` con gioco, ruolo, chiave e `cfg`, `deny`, deduplica dei candidati per `n` | contratto unico tra le due pagine (`MULTISPORT_ARCHITECTURE.md` §6) | PRO | — | P0 | M | tipi sconosciuti ignorati; versioni incompatibili rifiutate con motivo; campi facoltativi tollerati | prove di contratto | L0 | Orch |
| MS-P2-02 | Frame binario | magia, versione, flag dei vettori, qualità, sequenza, `t`, gyro x,y,z, acc, accG; codifica e decodifica pure | flusso a 60 Hz leggero sul canale veloce | PRO | P2-01 | P0 | S | andata e ritorno identici a meno del float32; lunghezze sbagliate rifiutate | andata e ritorno, limiti | L0 | Orch |
| MS-P2-11 | Fondo scala del dispositivo nei campioni | `caps.gyroFS`/`accelFS` (o strato device del tuning) passati a `makeSensorFrame`/`frameFromRawMotion`/`rowsToFrames` (opzione `fullScale` già FATTA) | senza, un telefono da 1000 °/s non segna mai la saturazione | PLT, CTL | P2-01 | P1 | S | campioni al 98% del fondo scala del dispositivo segnati saturi | prove di contratto | L0 | A |
| MS-A-01 | Rilevazione di ordine degli assi e segno sul telefono | nei primi secondi: ordine con `scoreGyroOrder` appena c'è movimento, segno dalla gravità a riposo; confidenza; finché non è certa il controller chiede «muovi un po' il telefono» | nessuna supposizione (decisioni D4, E5); unica via per iPhone senza dispositivo | CTL, PLT | — | P0 | M | sui campioni veri con gli assi permutati e il segno invertito ritrova sempre la forma giusta | campioni del 28/10 permutati e invertiti; sintetici | L0 → L2 (Android) → L4 (iPhone) | A |
| MS-T-03 | Telefono finto validato | simulatore dei test con assi e segno verificati, confrontato con le registrazioni vere (`scoreGyroOrder`) | nel tennis il telefono finto aveva gli assi sbagliati | T | — | P1 | S | errore dell'ordine giusto < quello sbagliato sui dati veri; simulatore conforme | prova di contratto del simulatore | L0 | A |
| MS-N-01 | Segnalazione locale | `SIG` eseguibile con Node: stanze con id casuale a 128 bit, codice monouso con scadenza, codice breve da digitare con limite di tentativi, inoltro di offerta/risposta/ICE, posti p1…pN | serve alle prove in casa ed è il riferimento del protocollo per la versione online | SIG | P2-01 | P0 | M | codice riusato o scaduto rifiutato; tentativi limitati; nessun dato conservato dopo la chiusura | prove con client finti | L0 | N |
| MS-N-02 | Collegamento WebRTC | `NET`: canali `ctl` (affidabile) e `fast` (non ordinato, senza ritrasmissioni), configurazione ICE dalla segnalazione, salute del collegamento verso `controller-session`, orologio a RTT minimo, riconnessione con la chiave di ripresa | collegamento diretto nella rete di casa | NET | N-01 | P0 | L | due pagine Chromium si collegano e si scambiano messaggi; caduta e ripresa senza nuovo QR | prove con finti in Node + prova a due pagine nel browser | L1 → L2 | N |
| MS-P3-03 | Stanza con N posti e ripresa | posti p1…pN, chiave di ripresa nel `sessionStorage` del telefono, stanza conservata alla ricarica dello schermo, `controller-session.js` per posto | niente QR nuovo dopo un ricaricamento | SIG, NET, SCR | N-02 | P0 | M | secondo telefono nel posto p2; ricarica dello schermo e del telefono senza QR nuovo | rete finta con buchi di 3, 7 e 12 s | L1 → L2 | N |
| MS-P3-02 | Pagina del controller | `CTL`: avviso di sicurezza (laccio raccomandato, spazio) con «Continua», «Attiva i sensori» (su iOS il permesso nel tocco, prima di ogni `await`), `devicemotion` → `SensorFrame`, misura della frequenza, MS-A-01, Wake Lock ripreso al ritorno visibile, codice breve da digitare, primitive sul telefono con il `cfg`, calibrazione comune, ritorni (testo, suono, vibrazione se c'è), gioco e ruolo a schermo, rilevamento dei browser interni | il telefono è il controller (decisione D5) | CTL | P2-01, N-02, A-01 | P0 | L | flusso completo dal QR al «Pronto» su Android; nessun blocco senza laccio; testi ≤ 80 caratteri | prove dei moduli in Node; prova nel browser con telefono simulato | L1 → L2 | A |
| MS-W-02 | Schermo minimo | `SCR`: QR e codice, stato della sessione e del collegamento, percorso di rete, vista dei dati in arrivo (base del motion debugger); nessun gioco | prima prova insieme senza aspettare i giochi | SCR | N-02, P3-02 | P0 | M | si vede il telefono collegato, la frequenza e il movimento | prova nel browser | L1 → L2 | Orch |
| MS-P3-04 | Motion debugger | `?debug=motion` (`MOTION_CONTROLLER_SPEC.md` §9): assi, orientamento, frequenza, latenza, percorso, candidati con motivi | vedere prima di tarare | SCR, TL | W-02 | P0 | M | si accende senza cambiare il gioco; mostra i rifiutati con il motivo | prova nel browser | L1 | A |
| MS-V-01 | Prima prova insieme a casa | telefono dell'utente (Samsung Galaxy S24 Ultra, Chrome) e computer sulla stessa Wi-Fi: abbinamento, permessi, assi e segno rilevati, frequenza, latenza p50/p90, schermo spento e riacceso, Wi-Fi spenta e riaccesa | primo dato vero della piattaforma | — | W-02, P3-04 | P0 | S | esiti registrati in `docs/VALIDAZIONE.md` con i numeri e i problemi | — | L2 | U + Orch |

## M2 · «Online» (dal sito pubblico, a casa)

| ID | Titolo | Descrizione | Motivazione | Moduli | Dipende da | Pri. | Taglia | Accettazione | Test | Livello | Assegn. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MS-W-03 | Hosting statico HTTPS | pubblicazione di `SCR` e `CTL` sul fornitore scelto (MS-D-01); anteprima per branch se il fornitore lo permette; intestazioni di sicurezza | accesso da ovunque senza installazione | radice, configurazione | D-01, W-01 | P0 | M | sito raggiungibile in HTTPS; pagina del controller aperta dal QR | prova del deploy (script) | L2 | Orch |
| MS-N-03 | Segnalazione online | `SIG` sul fornitore scelto (opzione A: Workers + Durable Objects, una stanza per oggetto) con lo stesso protocollo della versione locale; limiti di frequenza; solo contatori anonimi | stanze accessibili da internet | SIG | N-01, D-01 | P0 | M | stesse prove della versione locale passano contro il servizio online | prove di protocollo condivise | L2 | N |
| MS-N-04 | TURN con credenziali a tempo | fornitore scelto (MS-D-01); credenziali a scadenza rilasciate dalla segnalazione; mai nel codice | reti con isolamento dei client, telefono su rete mobile | SIG, NET | N-03, D-01 | P0 | M | collegamento riuscito con il telefono su rete mobile | prova manuale registrata | L2 | N |
| MS-N-05 | Ripiego via WebSocket | inoltro dei messaggi attraverso la segnalazione quando WebRTC fallisce; usato solo dai giochi «a ritmo proprio» se la latenza misurata non basta agli altri | affidabilità su reti che bloccano WebRTC | SIG, NET | N-03 | P1 | M | gioco di prova funzionante con WebRTC disattivato | prova con WebRTC disattivato | L1 → L2 | N |
| MS-N-06 | Diagnosi del percorso di rete | percorso usato (locale, riflesso, TURN, ripiego), RTT, messaggio chiaro per le reti «ospiti» con isolamento; `needs.latency` del gioco confrontato con la misura | chi gioca deve capire perché qualcosa va lento | NET, SCR | N-02 | P1 | S | percorso mostrato correttamente nelle quattro situazioni | prove con configurazioni ICE forzate | L2 | N |
| MS-P3-10 | Baseline di latenza fine a fine | tempi T0–T6; ritardo dello schermo e della TV (ripresa ad alta frequenza col telefono se possibile); Wi-Fi diretta, TURN, rete mobile | prerequisito del tennis tavolo e dei giochi veloci | TL | P3-04, N-04 | P0 | M | mediana, p90, p95 e peggiore per ogni percorso, registrati | script di analisi nel repository | L2 | A + U |
| MS-I-04 | CI su GitHub | workflow con `npm test` (e build quando ci sono le app) a ogni push | regressioni tra giochi e piattaforma | `.github/workflows/` | W-01 | P1 | S | CI verde sul branch | — | L0 | Orch |
| MS-V-02 | Prova online da casa | come MS-V-01 ma dal sito pubblico: telefono sulla Wi-Fi e poi su rete mobile | primo dato vero del percorso online | — | W-03, N-03, N-04 | P0 | S | esiti in `docs/VALIDAZIONE.md` | — | L2 | U + Orch |

## M3 · «Dati etichettati»

| ID | Titolo | Descrizione | Motivazione | Moduli | Dipende da | Pri. | Taglia | Accettazione | Test | Livello | Assegn. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MS-P2-03 | Primitiva `orientation-hold` | orientamento (dal filtro) entro una tolleranza per un tempo minimo, uscita con isteresi | profondità del pickleball, address del golf | PLT `motion-primitives.js` | — | P1 | S | nessuna attivazione con il tremolio (15 °/s); attivazione entro il tempo richiesto | sintetici + replay di pose vere | L0 → L2 | A |
| MS-P2-04 | Primitiva `wrist-roll` | angolo integrato attorno all'asse lungo del telefono (y) in una finestra, con verso e confidenza. Incertezza: separare polso e avambraccio | faccia del golf, effetto del bowling | PLT | — | P1 | M | errore sull'angolo noto entro una soglia fissata dopo il dataset | sintetici + dataset P3-11 | L0 → L2 | A |
| MS-P2-05 | Primitiva `pendulum` | oscillazione attorno a un **asse passato come parametro** (destra-sinistra nel bowling, avanti-indietro nel putt): apici, passaggio dal basso, velocità | bowling, putt, servizio dal basso (v2) | PLT | — | P1 | M | apici entro 10 ms sul pendolo sintetico; passaggio dal basso entro 1 campione | sintetici con due assi + dataset | L0 → L2 | A |
| MS-P2-06 | Primitiva `swing-sequence` | address → takeaway → backswing → inversione → downswing → impatto (ritorno all'angolo dell'address) → follow-through → finish, con timeout e annullamenti; l'impatto porta in `data` angolo, ritmo, velocità, rotazione sul manico, saturazione | golf | PLT | P2-03, P2-04 | P1 | L | swing interrotto = nessun impatto; swing di prova riconosciuti | sintetici + dataset | L0 → L2 | A |
| MS-P2-07 | Primitiva `release` | rilascio **virtuale** dal pendolo: passaggio dalla verticale entro 250 ms dal picco in avanti; un rilascio per tiro armato | bowling | PLT | P2-05 | P1 | M | mai da un tocco; nessun rilascio senza backswing minimo; nessun doppio rilascio | sintetici + dataset | L0 → L2 | A (con E) |
| MS-P2-08 | Primitive lineari (valutazione) | spostamento breve/ampio dall'accelerazione lineare integrata su finestre corte. Incertezza alta: deriva e saturazione; si adotta solo con un guadagno nel replay | spinta e blocco del tennis tavolo (v2) | PLT | P3-11 | P2 | M | guadagno misurato nel replay lab | replay etichettato | L0 | A |
| MS-P2-10 | Orientamento al picco | campi facoltativi in `data` di `angular-peak`: alto del dispositivo al picco e all'inizio, normale dello schermo rispetto alla verticale | tennis tavolo e pickleball | PLT | — | P1 | S | nessun cambio di versione; valori coerenti con il filtro | sintetici con orientamento noto + campioni del 28/10 | L0 | A |
| MS-P3-05 | Registrazione con consenso | JSON Lines con `SensorFrame`, candidati, azioni, etichette, `anonSid`; `sanitizeTelemetry`; **consenso esplicito** per ogni registrazione; file scaricato dall'utente, nessun invio a un server di base | dati veri per tarare (decisione E5) senza raccogliere dati senza consenso | PLT, TL, CTL | P3-02 | P0 | M | nessun campo personale; senza consenso nessuna registrazione; file rigiocabili con `rowsToFrames` | privacy e formato | L1 → L2 | A |
| MS-P3-06 | Replay lab | interfaccia sopra `replay.compareConfigs` e `tuning.diffTuning`: velocità reale/rallentata, confronto A/B | ritarare senza rifare il gesto | TL | P3-05 | P1 | M | stessa registrazione → stesse uscite | prove del modulo (esistono) + prova nel browser | L1 | A |
| MS-P3-07 | Calibration lab | posa neutra, stabilità, gesto atteso sovrapposto; parametri avanzati solo qui | nascondere i parametri tecnici a chi gioca | TL | P3-04 | P2 | S | posa e stabilità leggibili; nessun parametro avanzato nell'interfaccia del gioco | prova nel browser | L1 | A |
| MS-P3-08 | Prova guidata etichettata | lo schermo chiede gesti noti e registra l'intenzione | precisione per gesto non calcolabile senza etichette | SCR, SCR/<id> | P3-05 | P0 | M | piano di 30 richieste per ogni gesto chiave dei 4 giochi | prova del piano e del formato | L1 → L2 | A (con B–E) |
| MS-P3-11 | Dataset etichettato | prima il telefono dell'utente (L2): 30 gesti per gesto chiave dei 4 giochi; poi altri Android (L3), iPhone quando disponibile (L4), altre persone (L5) | baseline di tutte le soglie | dati + T | P3-08 | P0 | L | dati durevoli, anonimi, rigiocabili; baseline di richiamo e falsi positivi per gesto | le registrazioni diventano prove di regressione | L2 | A + U |
| MS-P3-12 | Ripetibilità dello swing a 60 Hz | swing ripetuti del golf (e tiri del bowling) a 60 Hz: istante, saturazione, ripetibilità; confronto con la soglia del GDD | porta di decisione per un'app nativa (`docs/DECISIONI.md`) | dati, PLT | P3-11 | P1 | M | esito scritto con i numeri: «60 Hz basta» o «apre la porta di decisione» | replay delle registrazioni | L2 | A (con D) |
| MS-P3-09 | Verifica dei sensori su iPhone | pagina «Prova sensori» che chiunque con un iPhone può aprire: permesso, frequenza, ordine degli assi, segno, Wake Lock; risultato anonimo da copiare o inviare **con consenso** | nessun iPhone disponibile (decisione D4); chiude i punti I1–I9 | CTL, T | P3-02, A-01 | P1 | M | punti I1–I9 di `docs/VALIDAZIONE.md` chiusi con numeri | i campioni dell'iPhone diventano prove automatiche | L4 (**in attesa di un dispositivo**) | A + U |
| MS-P3-13 | Scelta del primo gioco | `SPORTS_COMPARISON.md` §4.1 applicato ai numeri di P3-11 | decidere con i dati (decisione E6) | docs | P3-11 | P0 | S | scelta dell'utente registrata in `docs/DECISIONI.md` | i numeri citati vengono dal dataset | — | Orch + U |

## M4–M5 · Giochi

Dipendenze comuni a tutti i giochi: MS-P3-01, MS-P2-09, MS-P3-02, MS-P3-13 (scelta e ordine). Al più due giochi in
parallelo. Ogni gioco è scritto da zero (nessun import dal tennis, decisione D1).

| ID | Titolo | Descrizione | Motivazione | Moduli | Dipende da | Pri. | Taglia | Accettazione | Test | Livello | Assegn. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MS-P3-01 | Nucleo dello schermo | `SCR/src/shared/`: loop a passo fisso (1/240 s con accumulatore e interpolazione del disegno), rng con seme, `ScoreRules`, camera, audio a eventi, HUD minimo, three.js caricato su richiesta | determinismo e prove dei giochi (lezione del tennis: passo legato allo schermo e `Math.random` globale) | SCR | W-01 | P0 | M | stessa sequenza di ingressi → stesso stato con lo stesso seme | prove del loop e dell'rng | L0 | Orch |
| MS-P2-09 | Registro statico dei giochi | `SCR/src/sports/index.js` con i `manifest.js`, validatore del manifest, `stage`, `?gioco=<id>`, `needs.latency`, `safety` | `MULTISPORT_ARCHITECTURE.md` §7 | SCR | P3-01 | P0 | S | un gioco «prototipo» non compare senza flag | prove del validatore | L0 | Orch |
| MS-TT-01 | Fisica del tennis tavolo | palla, tavolo, rete con nastro, contatto pala-palla come impulso | §4 del GDD | SCR/table-tennis `physics.js`, `contact.js` | comuni | P1 | M | rimbalzo da 30 cm → ~23 cm; spin coerente; niente attraversamenti | energia, simmetria, determinismo | L0 | B |
| MS-TT-02 | Regole ITTF + arcade | 11 punti, 2 di scarto, servizio ogni 2 punti, let; modalità arcade separata | §5 del GDD | SCR/table-tennis `rules.js` | comuni | P1 | S | partite note corrette | tabelle di partite note | L0 | B |
| MS-TT-03 | Adattatore del colpo | lato da due indizi, intensità continua, apertura della faccia, direzione dal tempo | §3 del GDD | SCR/table-tennis `adapter.js` | comuni, P2-10, P3-10 | P1 | M | metriche del replay sopra la baseline | replay etichettato, mani | L2 | B |
| MS-TT-04 | Scena, camera, HUD, suoni | tavolo e rete sempre leggibili, anche sulla TV | §6 del GDD | SCR/table-tennis `scene.js`, `hud.js`, `audio.js` | TT-01 | P1 | M | leggibilità verificata | prova nel browser | L1 → L2 | B |
| MS-TT-05 | Robot e CPU | lanciapalle e CPU a livelli (reazione, errori, varietà) | §7 del GDD | SCR/table-tennis `ai.js` | TT-01, TT-02 | P1 | M | livelli distinti | banchi deterministici | L0 | B |
| MS-TT-06 | Tutorial | ≤ 60 s con prova senza punteggio | §8 del GDD | SCR/table-tennis `tutorial.js` | TT-03 | P1 | S | prova senza punteggio | prova nel browser | L1 | B |
| MS-TT-07 | Accettazione | criteri comuni (`MULTISPORT_ROADMAP.md` §4) + GDD | roadmap §4 | SCR/table-tennis | TT-01…06 | P1 | S | 12 criteri comuni | sessione con il telefono dell'utente | L2 | B + U |
| MS-PB-01 | Fisica del pickleball | palla forata e campo (traiettorie di riferimento del GDD) | §4 del GDD | SCR/pickleball `court.js`, `physics.js` | comuni | P1 | M | e ≈ 0,62–0,66; traiettorie di riferimento | fisica deterministica | L0 | C |
| MS-PB-02 | Regole USA Pickleball | kitchen con inerzia, due rimbalzi, servizio unico, side-out e rally in modalità separate | §5 del GDD | SCR/pickleball `rules.js`, `kitchen.js` | comuni | P1 | M | falli spiegati; modalità mai mescolate; `fault()` senza seconda palla | tabelle di casi | L0 | C |
| MS-PB-03 | Adattatore | intensità continua, faccia, profondità con `orientation-hold`, lato dalla palla, servizio dal basso | §3 del GDD | SCR/pickleball `adapter.js` | comuni, P2-03, P2-10 | P1 | M | dink e drive distinti nel replay | replay etichettato | L2 | C |
| MS-PB-04 | Scena e HUD | kitchen visibile, falli leggibili | §6 del GDD | SCR/pickleball `scene.js`, `hud.js` | PB-01 | P1 | M | kitchen leggibile | prova nel browser | L1 → L2 | C |
| MS-PB-05 | Avversario | alterna dink, reset, drive, lob | §7 del GDD | SCR/pickleball `ai.js` | PB-01, PB-02 | P1 | M | varietà misurata | banchi | L0 | C |
| MS-PB-06 | Tutorial | ≤ 60 s, prova senza punteggio | §8 del GDD | SCR/pickleball `tutorial.js` | PB-03 | P1 | S | prova senza punteggio | prova nel browser | L1 | C |
| MS-PB-07 | Accettazione | criteri comuni + GDD | roadmap §4 | SCR/pickleball | PB-01…06 | P1 | S | 12 criteri comuni | telefono dell'utente | L2 | C + U |
| MS-GO-01 | Macchina a stati dello swing | sopra `swing-sequence`, con annullamenti e swing di prova | §3 del GDD | SCR/golf `adapter.js` | comuni, P2-03, P2-04, P2-05, P2-06, P2-11 | P1 | M | swing interrotto = nessun tiro | dataset, sintetici | L2 | D |
| MS-GO-02 | Stime dello swing a 60 Hz | velocità della testa con riserva per la saturazione, faccia, ritmo | §3 del GDD | SCR/golf `adapter.js` | GO-01, P3-12 | P1 | M | ripetibilità misurata e confrontata con la soglia del GDD | replay con swing saturi | L2 | D |
| MS-GO-03 | Volo, rimbalzo, rotolamento, putt | modello con le fonti del GDD, riferimento del campo destrorso | §4 del GDD | SCR/golf `physics.js` | comuni | P1 | M | distanze plausibili per bastone; slice di un destrorso a destra | fisica deterministica | L0 | D |
| MS-GO-04 | Driving range e bersaglio | prima modalità | §5 del GDD | SCR/golf `scene.js`, `modes.js` | GO-03 | P1 | M | tiro verso il bersaglio | prova nel browser | L1 | D |
| MS-GO-05 | Sicurezza d'uso | modalità compatta di base; avviso del laccio e dello spazio **non bloccante**; swing di prova; modalità immersiva con presa d'atto dello spazio | §2 del GDD, decisione D3 | SCR/golf `hud.js`, `tutorial.js` | MS-S-02 | P0 | S | nessuna modalità immersiva senza presa d'atto; «Continua» sempre possibile | prova di flusso | L1 → L2 | D |
| MS-GO-06 | Tutorial e feedback leggibile | frasi semplici, numeri solo in modalità avanzata | §6, §8 del GDD | SCR/golf `feedback.js`, `tutorial.js` | GO-02 | P1 | S | frasi ≤ 80 caratteri | prova nel browser | L1 | D |
| MS-GO-07 | Accettazione | criteri comuni + GDD | roadmap §4 | SCR/golf | GO-01…06 | P1 | S | 12 criteri comuni + quelli del golf | telefono dell'utente a 60 Hz | L2 | D + U |
| MS-BO-01 | Punteggio USBC | 10 frame, strike, spare, 10° frame, foul | §5 del GDD | SCR/bowling `rules.js` | comuni | P1 | S | 300, 0, spare consecutivi, tutte le combinazioni del 10° frame | tabelle di partite note | L0 | E |
| MS-BO-02 | Macchina a stati del tiro | sopra `pendulum`, `reversal`, `release`, `wrist-roll`, con armamento del tiro; avviso del laccio mostrato **senza bloccare** | §3 del GDD, decisione D3 | SCR/bowling `adapter.js` | comuni, P2-04, P2-05, P2-07, P2-11 | P1 | M | mai un rilascio da un tocco; nessun doppio tiro | dataset, sintetici | L2 | E |
| MS-BO-03 | Palla su pista oliata | skid → hook → roll, riferimento destrorso | §4 del GDD | SCR/bowling `physics.js` | comuni | P1 | M | effetto leggibile; hook di un destrorso a sinistra | fisica deterministica | L0 | E |
| MS-BO-04 | Birilli deterministici | dischi nel piano con stato di caduta | §4 del GDD | SCR/bowling `sim/pins.js` | BO-03 | P1 | M | stesso tiro → stessi birilli | impronte con seme | L0 | E |
| MS-BO-05 | Scena, HUD, feedback | testi senza «lancia/lascia», conferma con suono e scritta | §6 del GDD | SCR/bowling `scene.js`, `hud.js` | BO-02 | P1 | M | testi revisionati | prova nel browser | L1 | E |
| MS-BO-06 | Allenamento senza penalità | modalità prova | §5 e §8 del GDD | SCR/bowling `modes.js` | BO-02 | P1 | S | nessun punteggio in allenamento | prova di flusso | L1 | E |
| MS-BO-07 | Accettazione | criteri comuni + GDD | roadmap §4 | SCR/bowling | BO-01…06 | P1 | S | 12 criteri comuni | telefono dell'utente | L2 | E + U |

## M6 · «Apertura pubblica»

| ID | Titolo | Descrizione | Motivazione | Moduli | Dipende da | Pri. | Taglia | Accettazione | Test | Livello | Assegn. |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MS-S-01 | Privacy, consenso, minori | informativa privacy e cookie; consenso per telemetria e registrazioni; regola per i minori di 14 anni; verifica con un consulente | sito aperto a tutti (`MULTISPORT_ARCHITECTURE.md` §10) | SCR, CTL, docs | D-01 | P0 | M | testi approvati; nulla di facoltativo attivo senza consenso | prove dei flussi di consenso | L1 + revisione esterna | Orch + U |
| MS-S-02 | Testi di sicurezza comuni | avviso del laccio e dello spazio, «nessun gioco chiede di lanciare il telefono», presa d'atto della modalità immersiva; mai bloccanti | decisione D3, uguali in tutti i giochi | CTL, SCR/src/shared | — | P0 | S | testi ≤ 80 caratteri per riga sul telefono; «Continua» sempre presente | prove dei flussi | L1 → L2 | Orch |
| MS-PT-01 | Prove con altre persone | `PLAYTEST_PROTOCOL.md` con persone diverse dall'utente, da casa loro, su ogni gioco pronto | primo utilizzo, comprensione, divertimento | — | giochi accettati | P0 | L | rapporto con numeri e osservazioni separati; backlog per gioco | — | L5 | Orch + U |
| MS-I-01 | Hub pubblico | elenco dei giochi `pronto`, «in prova» per i `beta`, avvisi di compatibilità (giroscopio, percorso di rete, `needs.latency`), pagina «Come funziona» | un solo ingresso semplice | SCR `src/app/` | MS-PT-01 | P1 | M | solo giochi pronti visibili; un telefono senza giroscopio riceve un messaggio chiaro | prove dei flussi | L1 → L5 | Orch |
| MS-W-05 | Monitoraggio tecnico anonimo | con consenso: distribuzione di frequenze, percorsi di rete, cadute, errori per piattaforma; nessun dato personale | affidabilità misurata in produzione | NET, SIG | S-01 | P1 | M | solo campi ammessi da `sanitizeTelemetry` | prove di privacy | L2 | N |
| MS-W-06 | Bilanci di prestazioni | peso della pagina del controller, dell'hub e di ogni gioco; fotogrammi al secondo; limiti fissati dopo la prima misura e controllati a ogni build | caricamento veloce anche su rete mobile | radice, CI | I-04 | P1 | S | build fallita oltre il bilancio | script di misura | L1 | Orch |
| MS-W-07 | Accessibilità | testi grandi sulla TV, contrasto, gioco di prova con mouse o tastiera, suoni mai unici portatori di informazione | sito aperto a tutti | SCR, CTL | I-01 | P2 | M | controllo di contrasto e di navigazione da tastiera | prove automatiche di accessibilità | L1 → L5 | Orch |
