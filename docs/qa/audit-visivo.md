# Audit visivo durante le partite

Fatto il 2026-12-10 con `node tools/qa/visivo.mjs` (dopo la build). 508 schermate: ogni gioco, con pochi e con tanti giocatori, in quattro momenti, su telefono piccolo (360×640), telefono (390×844), computer (1366×768) e TV (1920×1080).
I controlli sono automatici (testa di `tools/qa/visivo.mjs`): trovano ciò che si misura, non ciò che è brutto. Le schermate restano in `tools/e2e/out/` e non si committano.

Difetti: carte o pulsanti fuori dallo schermo, testi tagliati, cose coperte, errori della pagina. Indizi: scritte che si toccano, da guardare a occhio (spesso sono un’icona accanto al suo nome). La lettura a occhio è in `docs/qa/audit-visivo-lettura.md`.

| Gioco | Posti | Schermate | Difetti | Indizi | Misure fuori soglia |
|---|---|---|---|---|---|
| briscola | 2 | 16 | 0 | 6 | 6 |
| briscola | 4 | 16 | 0 | 6 | 12 |
| tombola | 2 | 16 | 0 | 34 | 34 |
| tombola | 8 | 16 | 0 | 36 | 36 |
| scopa | 2 | 16 | 0 | 2 | 11 |
| scopa | 4 | 16 | 0 | 22 | 30 |
| sette-e-mezzo | 3 | 16 | 0 | 17 | 29 |
| sette-e-mezzo | 8 | 16 | 0 | 32 | 47 |
| mercante-in-rete | 3 | 16 | 0 | 121 | 152 |
| mercante-in-rete | 8 | 16 | 0 | 93 | 110 |
| scopone | 4 | 16 | 0 | 27 | 30 |
| rubamazzo | 2 | 16 | 0 | 4 | 5 |
| rubamazzo | 4 | 16 | 0 | 9 | 9 |
| tressette | 2 | 16 | 0 | 2 | 12 |
| tressette | 4 | 16 | 0 | 2 | 12 |
| cucu | 3 | 16 | 0 | 13 | 19 |
| cucu | 8 | 12 | 2 | 27 | 30 |
| scala-40 | 2 | 12 | 0 | 12 | 16 |
| scala-40 | 6 | 16 | 29 | 31 | 47 |
| burraco | 2 | 16 | 60 | 26 | 32 |
| burraco | 4 | 16 | 85 | 45 | 51 |
| asino | 3 | 16 | 0 | 4 | 16 |
| asino | 8 | 16 | 0 | 15 | 27 |
| trentuno | 3 | 16 | 0 | 12 | 24 |
| trentuno | 7 | 12 | 6 | 18 | 20 |
| oca | 2 | 8 | 0 | 13 | 13 |
| oca | 8 | 16 | 0 | 22 | 31 |
| quiz | 3 | 16 | 0 | 6 | 6 |
| quiz | 8 | 16 | 0 | 13 | 13 |
| nomi-cose-citta | 2 | 16 | 0 | 4 | 4 |
| nomi-cose-citta | 8 | 16 | 0 | 12 | 12 |
| mimi | 4 | 16 | 0 | 17 | 26 |
| mimi | 8 | 16 | 0 | 21 | 33 |

## Difetti, gioco per gioco

### cucu in 8

- **fuori** · carta (span.carta.m-napoletano) tutto fuori dallo schermo · tv 4-fine

### scala-40 in 6

- **fuori** · carta (div.carta.m-francese) esce in basso di 34 px · tv 2-un-terzo
- **fuori** · carta (span.carta.m-francese) esce in basso di 39 px · tel390 3-due-terzi
- **fuori** · carta (span.carta.m-francese) tutto fuori dallo schermo · tel390 3-due-terzi, pc 3-due-terzi

### burraco in 2

- **fuori** · carta (button.carta.m-francese) esce in basso di 38 px · tel360 1-inizio, tel390 1-inizio, tel360 2-un-terzo, tel390 2-un-terzo, tel360 3-due-terzi, tel390 3-due-terzi
- **fuori** · carta (div.carta.m-francese) tutto fuori dallo schermo · tv 4-fine

### burraco in 4

- **fuori** · carta (button.carta.m-francese) esce in basso di 38 px · tel360 1-inizio, tel390 1-inizio, tel360 2-un-terzo, tel390 2-un-terzo, tel360 3-due-terzi, tel390 3-due-terzi
- **fuori** · carta (div.carta.m-francese) tutto fuori dallo schermo · tv 4-fine

### trentuno in 7

- **fuori** · carta (span.carta.m-napoletano) tutto fuori dallo schermo · tv 4-fine

