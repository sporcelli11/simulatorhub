# Partite simulate · rapporto

Fatto il 2026-12-10 con `npm run qa:partite -- --partite 300 --seme a`.
Tavolo vero (`services/table/src/table.js`), senza browser. Con i disturbi: mosse doppie, mosse rotte, mosse fuori turno, telefoni che si scollegano e tornano.

**Totale: 5100 simulazioni, 5100 sane, 6582 partite finite, 1968590 mosse.**

| Gioco | Simulazioni | Sane | Partite finite | Mosse (media) | Massimo | Posti provati | Varianti provate | Difetti |
|---|---|---|---|---|---|---|---|---|
| briscola | 300 | 300 | 403 | 109 | 449 | 2 3 4 | 11 | nessuno |
| tombola | 300 | 300 | 388 | 73 | 164 | 2 3 4 5 6 7 8 | 9 | nessuno |
| scopa | 300 | 300 | 372 | 192 | 886 | 2 3 4 | 9 | nessuno |
| sette-e-mezzo | 300 | 300 | 384 | 72 | 671 | 2 3 4 5 6 7 8 | 15 | nessuno |
| mercante-in-rete | 300 | 300 | 400 | 2910 | 13284 | 3 4 5 6 7 8 | 10 | nessuno |
| scopone | 300 | 300 | 378 | 148 | 590 | 4 | 15 | nessuno |
| rubamazzo | 300 | 300 | 378 | 36 | 72 | 2 3 4 | 6 | nessuno |
| tressette | 300 | 300 | 379 | 160 | 613 | 2 4 | 11 | nessuno |
| cucu | 300 | 300 | 375 | 100 | 700 | 3 4 5 6 7 8 | 14 | nessuno |
| scala-40 | 300 | 300 | 398 | 433 | 2809 | 2 3 4 5 6 | 15 | nessuno |
| burraco | 300 | 300 | 384 | 228 | 934 | 2 4 | 8 | nessuno |
| asino | 300 | 300 | 395 | 33 | 158 | 2 3 4 5 6 7 8 | 4 | nessuno |
| trentuno | 300 | 300 | 387 | 279 | 1474 | 2 3 4 5 6 7 8 | 10 | nessuno |
| oca | 300 | 300 | 387 | 54 | 243 | 2 3 4 5 6 7 8 | 0 | nessuno |
| quiz | 300 | 300 | 386 | 57 | 320 | 2 3 4 5 6 7 8 | 3 | nessuno |
| nomi-cose-citta | 300 | 300 | 385 | 82 | 399 | 2 3 4 5 6 7 8 | 6 | nessuno |
| mimi | 300 | 300 | 403 | 25 | 107 | 4 5 6 7 8 | 8 | nessuno |

## Difetti trovati

Nessuno.

Che cosa vuol dire ogni tipo di difetto: vedi la testa di `tools/qa/simula.mjs`. Per rifare una partita: `npm run qa:partite -- --giochi <gioco> --rifai <seme>`.
