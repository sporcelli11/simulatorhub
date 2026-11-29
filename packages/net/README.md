# packages/net · collegamento tra telefono e schermo (browser)

| Modulo (`src/`) | Che cosa |
|---|---|
| `signal-client.js` | WebSocket verso il servizio di abbinamento, con riconnessione ad attesa crescente; nessun nuovo tentativo dopo un motivo definitivo (sostituito, stanza chiusa, codice scaduto) |
| `rtc-link.js` | collegamento WebRTC: canale `ctl` affidabile e canale `fast` senza ritrasmissioni; candidati ICE tenuti finché non c'è la descrizione remota; percorso scelto (rete locale, router, TURN) dalle statistiche |
| `clock.js` | orologio telefono → schermo con il giro più corto tra gli ultimi 12 scambi |
| `health.js` | salute del collegamento di un posto (messaggi, campioni, visibilità) per `controller-session` |

Prove: `test/net/` (L0, con WebSocket e WebRTC finti). La prova con WebRTC vero tra due pagine è nel browser
(`tools/e2e/`, L1); quella sulla rete di casa è L2 (`docs/VALIDAZIONE.md`).
