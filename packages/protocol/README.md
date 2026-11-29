# packages/protocol · messaggi tra telefono, schermo e segnalazione

Moduli puri (niente DOM, niente rete): definiscono e validano i messaggi. Dettaglio in
`docs/MULTISPORT_ARCHITECTURE.md` §5–§6. Prove: `test/protocol/`.

| Modulo (`src/`) | Che cosa |
|---|---|
| `signal.js` | messaggi WebSocket con il servizio di abbinamento: `host`, `join` (codice del QR o chiave di ripresa), `sig` (offerta, risposta, candidati ICE), `newcode`, `leave`, `close`; risposte `hosted`, `joined`, `code`, `peer`, `err`, `closed`, `replaced`; testi d'errore per chi gioca |
| `peer.js` | messaggi sul collegamento diretto (canale affidabile): `hello` con le capacità misurate del telefono, `welcome`, `deny`, `gc` (candidati delle primitive), `cal`, `fb`, `ph`, `ping`/`pong`, `hb`, `vis`, `bye`; negoziazione della versione; deduplica dei candidati |
| `frame.js` | frame binario dei campioni (52 byte, canale veloce): tempo, sequenza, qualità, giroscopio e accelerazioni |

Regole: ogni campo nuovo è facoltativo; un tipo nuovo alza la versione minore; un'incompatibilità la maggiore. I tipi
sconosciuti sul collegamento diretto si ignorano. Il servizio di abbinamento non vede mai campioni né dati di gioco.
