---
id: 20261210-1355-evoluzione-prodotto-sei-giochi-di-natale-nuovi-il-catalogo-h
titolo: Sei giochi di Natale nuovi: il catalogo ha 17 giochi
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_01QSkwEFyiPzE3yp32EYLjRr
data: 2026-12-10 13:55
area: gioco, frontend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: games/trentuno, games/asino, games/oca, games/nomi-cose-citta, games/mimi, games/quiz, games/catalog.js, packages/engine/src/match.js, apps/hub/src/main.js, 15964d1
chiuso: 2026-12-11 23:33
---

Trentuno, Asino, Gioco dell'oca, Nomi cose città, Mimi, Quiz delle feste (lista confermata dall'utente). Natale: ordine 5-10 nel catalogo.

Cambi che toccano tutti:
- il motore accetta mosse con testo libero (`libere` e `formaLibera` in `packages/engine/src/match.js`);
- `main.js`: `ui.campo` e `ui.dopo` per i campi di testo di un gioco, e `app` come quarto argomento di `ui.act`;
- `SERATA_GIOCHI` in `services/table/src/table.js` ha `mimi`;
- i conteggi dei giochi nelle prove sono 17 (messaggi, opzioni, catalogo).

**Come si prova**: `npm test`, `npm run e2e:giochi`.

**Non verificato**: telefoni e TV veri. Trentuno in 6-8 e la fine dell'Asino in 8 sono stretti a 360×640. Mimi: un cronometro per schermo, può differire di circa 1 secondo; più parole per turno e «Passo» libero sono uso di casa, non riletti su una fonte.

## Azioni successive

Chi aggiunge un altro gioco: i conteggi passano a 18 in test/games/messaggi, test/games/opzioni, test/hub/catalogo.

> 2026-12-11 23:33 · stato «completato»: 11/12, audit-ripresa (passo 73): Trentuno in 6-8 e fine dell'Asino in 8 a 360×640 senza difetti (visivo, tre corse); la guida del Mimo dice gli usi di casa. Telefoni e TV veri: nella richiesta all'utente.
