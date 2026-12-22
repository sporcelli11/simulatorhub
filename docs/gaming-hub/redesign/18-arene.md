# 18 · Le arene dei giochi di Natale

Richiesta di Sergio del 19/12/2026: per i giochi di Natale, che sono giochi a tema, il tavolo diventa un'arena, come
l'ippodromo del Cavadduzzu. Piano con i disegni nella pagina privata «Le arene dei giochi di Natale»; Sergio ha scelto
«Sì, parti con le prime tre» (Tombola, Cucù, Cavadduzzu), pubblicate il 19/12; poi «vai avanti» per le quattro
successive (Sette e mezzo, Mercante in fiera, Asino, Trentuno), pubblicate la notte del 19/12 con il suo sì; infine le ultime quattro (Gioco dell'oca, Quiz, Nomi cose città,
Mimi), pubblicate la notte del 20/12 su sua richiesta («domani mattina devo trovare tutto il lavoro finito»).

## Regole

- **Il centro non cambia.** Il panno, le cartelle, le carte, i numeri e i nomi si leggono come prima, anche da lontano.
  L'arena sta intorno al panno: il fondale della stanza, le tende, il camino, la tribuna.
- **Solo i giochi di Natale** (`categoria: 'natale'` nel catalogo). I classici restano sul panno di sempre.
- **Un oggetto che si muove, una volta a ogni mossa del gioco**, e **un momento grande**. Niente che si muove da solo.
- **Il gioco decide quando, l'hub decide come.** Il gioco ha `ui.arena(st)` e chiama `arena(id, { mossa, grande })` di
  `apps/hub/src/arene.js` con due chiavi prese dalla vista: quando la chiave cambia, l'oggetto (o il momento) si anima una
  volta (`unaVolta` di `figurine.js`; in un ridisegno o con «meno movimento» resta fermo nella posizione di riposo).
- **Solo decorazione**: `aria-hidden`, niente da toccare, nessuna informazione che non sia già sul tavolo.
- **Sulla TV e sul computer** l'arena è intera; **sul telefono** solo i colori nella striscia in alto (lo spazio serve
  alle carte). Il momento grande sul telefono non c'è.
- Disegni fatti da zero in SVG e CSS, niente immagini generate. CSS per le TV (Chromium 94-108), tempi dai token,
  keyframes solo con transform e opacity (`test/hub/arene.test.mjs`, `test/hub/movimento.test.mjs`).

## Le arene fatte

| Gioco | Arena | Si muove (mossa) | Momento grande |
|---|---|---|---|
| Tombola | Il salotto della tombolata: carta da parati, zoccolo di legno, tende di velluto, mantovana; il tabellone è una tavola di legno | il panariello si scuote e fa saltare una pallina a ogni numero (`view.last`) | alla tombola il sipario si chiude e si apre sulla fine |
| Cucù | La veglia davanti al camino: parete blu di notte, trave, pavimento di pietra, camino acceso in basso a sinistra | l'orologio a cucù apre lo sportello quando qualcuno mostra il re | quando si scopre la carta più bassa il fuoco divampa e la stanza si scalda |
| Cavadduzzu | L'ippodromo di paese: cielo della sera, tenda a righe della tribuna, steccato, pista di sabbia; il panno è il prato a strisce | la bandiera del giudice sventola a ogni carta; i tifosi del cavallo che avanza saltano | il lampo del fotofinish all'arrivo |
| Sette e mezzo | Il banco: sala del circolo, parete verde a doghe, boiserie di noce, cornice d'ottone | la lampada appesa dondola a ogni carta data | a fine mano, se qualcuno ha fatto sette e mezzo, la luce si accende piena |
| Mercante in fiera | La fiera: cielo di sera, luminarie in alto, tendoni a righe ai lati, banchi in basso | il martelletto del banditore batte a ogni offerta e a ogni carta estratta | quando si scopre un premio, festa di luci |
| Asino | La stalla del presepe: cielo stellato, trave, assi di legno ai lati, paglia | la stella cometa brilla quando qualcuno resta senza carte (`view.safe`) | a fine partita l'asinello si affaccia dal bordo in basso a destra |
| Trentuno | L'osteria: muro d'intonaco, travi scure, tovaglia a quadri in ombra | il fiasco trema quando qualcuno bussa | al trentuno il fiasco salta e il tappo vola (il momento è dentro l'oggetto, `ar-botto`) |
| Gioco dell'oca | Il cortile: cielo del tramonto, colline, festone di pino, staccionata | l'oca saltella e sbatte l'ala a ogni tiro (`view.last.n`) | all'arrivo, una pioggia di piume |
| Quiz delle feste | Lo studio televisivo: fondo viola con i fasci di luce, insegna con le lampadine, palco | il campanello suona a ogni risposta data | alla fine, i riflettori |
| Nomi, cose, città | La lavagna: ardesia con i segni del gesso, cornice di legno, cimasa con i gessetti | la matita scrive a ogni lettera nuova (`view.manche`) | quando qualcuno dice stop (`view.primo`), una nuvola di gesso |
| Mimi | L'albero di Natale: carta da parati con i fiocchi di neve, stelline, parquet, albero in basso a sinistra | le due maschere si girano a ogni turno di mimo | alla fine si accendono le luci |

Il pezzo in alto di ogni arena porta la classe `ar-cima`: è l'unico che si vede anche sul telefono. Dentro gli SVG le
misure di `transform` sono unità del disegno (il viewBox), non rem: un `translate(2rem)` su un pezzo dell'SVG porta il
pezzo fuori dallo schermo.

## Come si aggiunge un'arena

1. In `arene.js`: l'oggetto (`OGGETTI`), i pezzi fermi (`FONDALI`) e, se serve, il momento grande (`GRANDI`); il nome in
   `ARENE`.
2. In `arene.css`: una sezione con il fondale (`.arena-<nome>`), le animazioni con `:not(.vista)` e la posizione di
   riposo senza animazione.
3. Nel gioco: `arena(st)` in `ui.js` con le due chiavi; se il panno cambia (il prato), la regola va nel CSS del gioco con
   `.tv.gioco-<id>.con-arena`.
4. Prove: una riga in `test/hub/arene.test.mjs`; il film della TV (`FILM=6 node tools/e2e/hub-giochi.mjs <id>`).

Tutti gli 11 giochi di Natale hanno la loro arena.
