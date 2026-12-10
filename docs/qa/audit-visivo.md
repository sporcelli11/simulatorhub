# Audit visivo durante le partite

Fatto il 2026-12-10 con `node tools/qa/visivo.mjs` (dopo la build). 512 schermate: ogni gioco, con pochi e con tanti giocatori, in quattro momenti, su telefono piccolo (360×640), telefono (390×844), computer (1366×768) e TV (1920×1080).
I controlli sono automatici (testa di `tools/qa/visivo.mjs`): trovano ciò che si misura, non ciò che è brutto. Le schermate restano in `tools/e2e/out/` e non si committano.

Difetti: carte o pulsanti fuori dallo schermo, testi tagliati, cose coperte, errori della pagina. Indizi: scritte che si toccano, da guardare a occhio (spesso sono un’icona accanto al suo nome). La lettura a occhio è in `docs/qa/audit-visivo-lettura.md`.

| Gioco | Posti | Schermate | Difetti | Indizi | Misure fuori soglia |
|---|---|---|---|---|---|
| briscola | 2 | 16 | 0 | 3 | 3 |
| briscola | 4 | 16 | 0 | 12 | 18 |
| tombola | 2 | 16 | 0 | 32 | 32 |
| tombola | 8 | 16 | 0 | 37 | 37 |
| scopa | 2 | 16 | 2 | 2 | 8 |
| scopa | 4 | 16 | 0 | 8 | 14 |
| sette-e-mezzo | 3 | 16 | 0 | 15 | 24 |
| sette-e-mezzo | 8 | 16 | 0 | 21 | 30 |
| mercante-in-rete | 3 | 16 | 0 | 119 | 121 |
| mercante-in-rete | 8 | 12 | 0 | 69 | 70 |
| scopone | 4 | 16 | 0 | 9 | 12 |
| rubamazzo | 2 | 16 | 0 | 3 | 3 |
| rubamazzo | 4 | 16 | 0 | 5 | 5 |
| tressette | 2 | 16 | 0 | 2 | 5 |
| tressette | 4 | 16 | 0 | 2 | 5 |
| cucu | 3 | 16 | 0 | 13 | 19 |
| cucu | 8 | 16 | 2 | 45 | 48 |
| scala-40 | 2 | 16 | 0 | 15 | 21 |
| scala-40 | 6 | 16 | 0 | 20 | 31 |
| burraco | 2 | 16 | 54 | 48 | 48 |
| burraco | 4 | 16 | 75 | 43 | 49 |
| asino | 3 | 16 | 0 | 4 | 16 |
| asino | 8 | 16 | 0 | 24 | 30 |
| trentuno | 3 | 16 | 0 | 13 | 19 |
| trentuno | 7 | 12 | 6 | 16 | 19 |
| oca | 2 | 8 | 0 | 18 | 18 |
| oca | 8 | 16 | 0 | 20 | 29 |
| quiz | 3 | 16 | 0 | 5 | 5 |
| quiz | 8 | 16 | 0 | 14 | 14 |
| nomi-cose-citta | 2 | 16 | 0 | 4 | 4 |
| nomi-cose-citta | 8 | 16 | 0 | 14 | 14 |
| mimi | 4 | 16 | 0 | 17 | 26 |
| mimi | 8 | 16 | 0 | 19 | 31 |

## Difetti, gioco per gioco

### scopa in 2

- **fuori** · «Manda una reazione» (button.tel-menu.tel-reazioni) esce di lato di 37 px · tel360 2-un-terzo, tel390 2-un-terzo

### cucu in 8

- **fuori** · carta (span.carta.m-napoletano) tutto fuori dallo schermo · tv 4-fine

### burraco in 2

- **fuori** · carta (button.carta.m-francese) esce in basso di 38 px · tel360 1-inizio, tel390 1-inizio, tel360 2-un-terzo, tel390 2-un-terzo, tel360 3-due-terzi, tel390 3-due-terzi
- **fuori** · carta (div.carta.m-francese) tutto fuori dallo schermo · tv 4-fine

### burraco in 4

- **fuori** · carta (button.carta.m-francese) esce in basso di 38 px · tel360 1-inizio, tel390 1-inizio, tel360 2-un-terzo, tel390 2-un-terzo, tel360 3-due-terzi, tel390 3-due-terzi
- **fuori** · carta (div.carta.m-francese) tutto fuori dallo schermo · tv 4-fine

### trentuno in 7

- **fuori** · carta (span.carta.m-napoletano) tutto fuori dallo schermo · tv 4-fine

