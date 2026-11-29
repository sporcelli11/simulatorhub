# services/signal · abbinamento (segnalazione)

Collega lo schermo e il telefono: stanze con un codice monouso (QR), posti p1…p4, chiave di ripresa, inoltro di
offerta/risposta/candidati ICE per il collegamento diretto WebRTC. Non conserva campioni né dati personali: solo gli hash
del segreto dello schermo e delle chiavi di ripresa, il codice corrente e i tentativi recenti.

| File | Che cosa | Prove |
|---|---|---|
| `src/rooms.js` | logica di una stanza, pura e comune ai due ospiti | `test/signal/rooms.test.mjs` |
| `src/worker.js` | online: Cloudflare Worker (pagine + `/ws/<stanza>`) e Durable Object `Room` (una stanza per oggetto, WebSocket in hibernation, storage SQLite); configurazione in `wrangler.jsonc` alla radice | `test/signal/worker.test.mjs` (ambiente finto: L0) |
| `src/dev-server.js` | in locale: server Node con le stesse stanze, serve anche `dist/` | `test/signal/dev-server.test.mjs` (WebSocket veri) |

In locale: `npm run dev` (costruisce le pagine e apre `http://127.0.0.1:8787`). Il telefono vero usa il sito online
(HTTPS): i sensori del browser lo richiedono.

Stato: il Worker online non è ancora stato pubblicato; la prova sul servizio vero è un passo di `docs/VALIDAZIONE.md`.
