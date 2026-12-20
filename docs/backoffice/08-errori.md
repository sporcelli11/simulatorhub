# Backoffice · fase 7: errori e richieste lente

Sezione «Errori» della console (`/admin/`, `apps/admin/src/sezioni.js`). Raccoglie tre cose:

- **Errori del server**: ogni risposta «errore-interno» dell'API (`services/api/src/router.js`).
- **Errori nelle pagine**: gli errori JavaScript e le promesse rifiutate nelle pagine dei giocatori
  (`apps/hub/src/errori-pagina.js`, al massimo 5 per pagina, solo dai file di Desco, senza cookie).
- **Richieste lente**: le richieste dell'API sopra i 3 secondi (`LENTA_MS`), tranne quelle della console.

## Come si salva (dati personali)

- Tabella `app_errors` (migrazione 0014): un errore per riga, con impronta (tipo + testo + posto) e conto delle volte.
- Prima di salvare, `ripulisci()` di `services/api/src/errori.js` toglie email, parametri degli indirizzi, codici lunghi,
  numeri lunghi e codici dei tavoli. Niente IP, niente codice dell'account o dell'ospite: si salva solo il tipo di
  browser (Chrome, Safari iOS, TV…). Vale anche per gli ospiti e i minori (G28): nessuno si riconosce da una riga.
- Le righe si cancellano dopo 90 giorni (pulizia notturna, `erroriGiorni`).
- Scrivere un errore non ferma mai la richiesta: se il database non risponde, resta solo nel registro di Cloudflare.

## Che cosa fa la console

- Tre riquadri (server, pagine, lente) con quelli da guardare, quelli visti nelle ultime 24 ore e negli ultimi 7 giorni.
- Elenco con filtri per tipo e stato. «Visto», «Risolto», «Riapri»; un errore risolto che torna si riapre da solo.
- Ogni cambio di stato va nel registro (`errore.visto`, `errore.risolto`, `errore.aperto`).

## Prove

- `test/api/errori.test.mjs` (pulizia del testo, impronta stabile).
- `test/db/backoffice.db-test.mjs`, «errori: …» (pagina → riga ripulita, conto, stati, riapertura, registro).
- `tools/e2e/admin-console.mjs`: un errore vero in una pagina del sito arriva nella console senza l'email.

## Non verificato

- Sul sito vero (serve «migra» per la tabella; prima, l'API ignora gli errori senza fermarsi).
- Errori dentro il tavolo (Durable Object): per ora non si scrivono qui, restano nel registro di Cloudflare.
