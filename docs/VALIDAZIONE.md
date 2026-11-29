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

## Stato attuale (29/11/2026)

| Funzione | Livello | Prove / note | Da verificare |
|---|---|---|---|
| Riferimenti, assi, mano, quaternioni, filtro d'orientamento (`motion-frames.js`) | L0 | `test/platform/frames.test.mjs`; ordine degli assi di Chrome confermato su 5 finestre di campioni veri (Android, 28/10) | L2 sul telefono dell'utente; L4 ordine e segno su iPhone |
| Contratti (`motion-contracts.js`) | L0 | `contracts.test.mjs` (validazioni, congelamento, saturazione con fondo scala del dispositivo, telemetria senza dati personali) | — |
| Primitive: picco, pausa, inversione (`motion-primitives.js`) | L0 | `primitives.test.mjs`; sui campioni veri ritrova i 6 colpi del riferimento del tennis con lo stesso istante e lo stesso picco | L2 con gesti dei quattro sport |
| Sessione del controller (`controller-session.js`) | L0 | `session.test.mjs` (nessun ciclo «pronto ↔ perso», ripresa solo con salute stabile) | L2 con schermo spento, rete che cade, app in background |
| Parametri a strati (`tuning.js`), replay (`replay.js`) | L0 | `tuning.test.mjs`, `replay.test.mjs` | — |
| Pagina del controller, schermo, segnalazione online | — | non ancora costruiti | tutto |
| Giochi | — | solo progetto (`docs/*_GAME_DESIGN.md`) | tutto |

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

## Diario delle prove

| Data | Livello | Che cosa | Esito | Problemi | Commit |
|---|---|---|---|---|---|
| 29/11/2026 | L0 | prove della piattaforma | 55/55 | — | primo commit del branch |
