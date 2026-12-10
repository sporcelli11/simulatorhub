# Partite simulate · rapporto

Fatto il 2026-12-10 con `npm run qa:partite -- --partite 300 --seme dic10`.
Tavolo vero (`services/table/src/table.js`), senza browser. Con i disturbi: mosse doppie, mosse rotte, mosse fuori turno, telefoni che si scollegano e tornano.

**Totale: 5100 simulazioni, 5100 sane, 6646 partite finite, 2030192 mosse.**

| Gioco | Simulazioni | Sane | Partite finite | Mosse (media) | Massimo | Posti provati | Varianti provate | Difetti |
|---|---|---|---|---|---|---|---|---|
| briscola | 300 | 300 | 399 | 109 | 558 | 2 3 4 | 11 | nessuno |
| tombola | 300 | 300 | 382 | 73 | 164 | 2 3 4 5 6 7 8 | 9 | nessuno |
| scopa | 300 | 300 | 385 | 193 | 886 | 2 3 4 | 9 | nessuno |
| sette-e-mezzo | 300 | 300 | 402 | 68 | 680 | 2 3 4 5 6 7 8 | 15 | nessuno |
| mercante-in-rete | 300 | 300 | 401 | 3036 | 12433 | 3 4 5 6 7 8 | 10 | nessuno |
| scopone | 300 | 300 | 385 | 155 | 613 | 4 | 15 | nessuno |
| rubamazzo | 300 | 300 | 394 | 36 | 72 | 2 3 4 | 6 | nessuno |
| tressette | 300 | 300 | 404 | 155 | 572 | 2 4 | 11 | nessuno |
| cucu | 300 | 300 | 400 | 100 | 821 | 3 4 5 6 7 8 | 14 | nessuno |
| scala-40 | 300 | 300 | 383 | 399 | 2096 | 2 3 4 5 6 | 15 | nessuno |
| burraco | 300 | 300 | 389 | 252 | 995 | 2 4 | 8 | nessuno |
| asino | 300 | 300 | 371 | 31 | 172 | 2 3 4 5 6 7 8 | 4 | nessuno |
| trentuno | 300 | 300 | 392 | 287 | 1519 | 2 3 4 5 6 7 8 | 10 | nessuno |
| oca | 300 | 300 | 405 | 52 | 252 | 2 3 4 5 6 7 8 | 0 | nessuno |
| quiz | 300 | 300 | 382 | 61 | 320 | 2 3 4 5 6 7 8 | 3 | nessuno |
| nomi-cose-citta | 300 | 300 | 396 | 83 | 380 | 2 3 4 5 6 7 8 | 6 | nessuno |
| mimi | 300 | 300 | 376 | 27 | 104 | 4 5 6 7 8 | 8 | nessuno |

## Difetti trovati

Nessuno.

Che cosa vuol dire ogni tipo di difetto: vedi la testa di `tools/qa/simula.mjs`. Per rifare una partita: `npm run qa:partite -- --giochi <gioco> --rifai <seme>`.
