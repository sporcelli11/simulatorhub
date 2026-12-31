# Backoffice · fase 5: tavoli e partite

Stato: fatta il 20/12/2026. Prove: `test/db/backoffice.db-test.mjs` («tavoli: …»), `tools/e2e/admin-console.mjs`
(passo «tavoli»: un tavolo vero aperto da un telefono si vede e si chiude). Non verificato sul sito vero finché non si fa
la migrazione 0012; i tavoli aperti prima della pubblicazione compaiono alla loro prossima mossa.

## Come funziona

I tavoli vivono nei Durable Object, che non si possono elencare. Ogni tavolo scrive un **riassunto** in
`table_sessions` (migrazione `0012_tavoli`) quando cambia qualcosa che conta: fase (salotto, partita, fine), gioco,
quante persone, computer e TV, partite finite. Quando scade scrive `scaduto`; quando lo chiude la console, `chiuso`.

- Solo numeri: niente nomi, niente codici dei giocatori, niente carte (G28; le informazioni private restano al tavolo).
- La scrittura è fuori dalla coda dei messaggi (`registra()` in `services/table/src/durable.js`,
  `services/api/src/tavoli-registro.js`): il tavolo non aspetta il database. Se il database non risponde si riprova
  dopo un minuto, non a ogni mossa. Con gli account spenti non si scrive niente.
- Il server di sviluppo fa lo stesso (`services/signal/src/dev-server.js`).
- Le righe si tengono 30 giorni (`npm run db:pulizia`).

## Sezione «Tavoli e partite»

| Che cosa | Rotta |
|---|---|
| Aperti adesso (con «fermo da ore» se un tavolo non dà notizie da 12 ore), numeri di oggi, finiti nelle ultime 24 ore | `GET /api/admin/tavoli` |
| Chiudi un tavolo: chi c'è legge «Questo tavolo è stato chiuso. Aprine uno nuovo per giocare ancora.» | `POST /api/admin/tavoli/:codice/chiudi` |
| Quanti ospiti in ogni partita cominciata, anche senza account (`12-tempo-reale.md` §3) | `GET /api/admin/partite-cominciate` |
| Partite scritte (filtri: gioco, 1/7/30/90 giorni), CSV | `GET /api/admin/partite` |

«Chiudi» manda `POST /chiudi` al Durable Object del tavolo dal Worker: nessuna rotta pubblica arriva lì (il Worker
inoltra ai tavoli solo `/crea`, `/esiste` e il WebSocket). Se il tavolo non c'è più, la riga si chiude come scaduta.
Ogni chiusura finisce nel registro della console.

## Limiti

- L'elenco è aggiornato alla mossa che cambia il riassunto, non al secondo.
- Le partite giocate solo da ospiti non si scrivono (G28): si contano in Statistiche, senza dettagli.
