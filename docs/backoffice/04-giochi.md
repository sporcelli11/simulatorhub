# Backoffice · 04 · Giochi (fase 3)

Scritto il 19/12/2026. Sezione «Giochi» della console (`/admin/#/giochi`).

## 1. Che cosa si cambia, e che cosa no

| Si cambia dalla console | Resta nel codice |
|---|---|
| **Stato**: acceso · nascosto (fuori dal catalogo; i tavoli aperti e i link continuano) · in pausa (fuori dal catalogo e niente partite nuove; quelle in corso finiscono) | Regole, varianti (`options`), computer, numero di giocatori |
| **Nome** (40 caratteri) e **frase del catalogo** (200) | Disegni, carte, emblemi, scene della TV |
| **Posto nello scaffale** (1-999) | Scaffale e famiglia |
| **Etichetta** sulla scheda: Nuovo, Consigliato, Di stagione | «Come si gioca» (`games/guide.js`) |

Immagini, categorie, istruzioni e opzioni dalla console non ci sono: cambiarle senza codice vuol dire un editor di
contenuti (fase 8, con un bucket R2) e regole fuori dal motore, che le regole di prodotto non permettono.

## 2. Come funziona

- `game_settings` (migrazione 0010): solo ciò che la console ha cambiato; una riga tornata «come nel codice» si cancella.
  Un valore uguale a quello del codice non si salva.
- `GET /api/catalogo` (pubblica, `services/api/src/catalogo.js`): i cambi, con un minuto di cache
  (`cache-control: public, max-age=60`; `conIntestazioni` tiene la cache solo per le risposte pubbliche senza cookie).
- L'hub (`apps/hub/src/catalogo-vivo.js`) applica l'ultima risposta salvata sul dispositivo (`desco.catalogo`, dati
  uguali per tutti, niente di personale) prima del primo disegno, poi chiede quella nuova e ridisegna se è cambiata.
  `games/catalog.js`: `applicaImpostazioni`, `giochiDi` senza nascosti e in pausa, `ETICHETTE`, `originaleDi`.
- Il tavolo (`services/table/src/table.js`, `IN_PAUSA`): rifiuta «scegli il gioco», «via», «ancora» e la sfida del
  giorno di un gioco in pausa; le mosse non guardano la pausa, quindi la partita in corso finisce. Il Durable Object
  legge i giochi in pausa al massimo una volta al minuto, solo quando serve (`giochiInPausa`); senza database, nessuno.
- Ogni cambio va nel registro (`gioco.pausa`, `gioco.nascosto`, `gioco.acceso`, `gioco.modificato`) con i campi prima e
  dopo. Per la pausa la console chiede una conferma.

## 3. Prove

`test/table/pausa.test.mjs` (tavolo, catalogo dell'hub, intestazioni), `test/db/backoffice.db-test.mjs` («giochi»),
`test/db/schema.db-test.mjs` (0010), `tools/e2e/admin-console.mjs` (Scopa in pausa e «Nuovo» alla Briscola dalla console,
poi il catalogo del sito: schermate `07-giochi.png`, `08-catalogo-del-sito.png`).

## 4. Non verificato

- Sul sito vero: serve la migrazione 0010 («migra»). Prima di quella, `/api/catalogo` risponde errore e l'hub usa il
  codice; il tavolo non mette niente in pausa.
- Il ritardo vero: cache di un minuto nel browser e al bordo di Cloudflare, un minuto nel Durable Object.
- La TV e i telefoni veri con un gioco in pausa scelto da un link vecchio (il tavolo dice «Questo gioco adesso è in
  pausa»; l'hub lo mostra come gli altri errori del tavolo).
