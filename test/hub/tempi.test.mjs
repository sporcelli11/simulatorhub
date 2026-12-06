// Le misure dei tempi di tools/e2e/hub-ritmo.mjs (01-voce-degli-utenti.md §6.1, voce 19): il 95° percentile non è il
// massimo, così il tetto del massimo lascia passare un intoppo solo e quello del 95° guarda tutte le altre misure.
// Prima il 95° si leggeva con floor(n · 0,95): su 20 e su 16 misure era sempre il massimo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { percentile, statistiche, sottoTetti, MISURE_PER_95 } from '../../tools/e2e/lib/tempi.mjs';

const serie = (n, da = 10) => Array.from({ length: n }, (_, i) => da + i);

test('95° percentile con il rango più vicino: su 20 misure la seconda peggiore, su 100 la novantacinquesima', () => {
  assert.equal(percentile(serie(20, 1), 0.95), 19);
  assert.equal(percentile(serie(100, 1), 0.95), 95);
  assert.equal(percentile(serie(16, 1), 0.95), 16, 'con meno di 20 misure il 95° è il massimo');
  assert.equal(percentile([7], 0.95), 7);
  assert.equal(percentile(serie(20, 1), 0.5), 10);
  assert.equal(percentile(serie(5, 1), 0.5), 3);
  assert.equal(MISURE_PER_95, 20);
  // MISURE_PER_95 è proprio la prima quantità in cui il 95° non è il massimo
  const tante = serie(MISURE_PER_95), poche = serie(MISURE_PER_95 - 1);
  assert.notEqual(percentile(tante, 0.95), tante.at(-1));
  assert.equal(percentile(poche, 0.95), poche.at(-1));
});

test('un intoppo solo su 20 misure resta sotto il tetto del massimo, non sposta il 95°', () => {
  // il caso della revisione: 20 estrazioni della Tombola, una con una pausa del browser di 500 ms
  const xs = [500, ...serie(19, 10).reverse()];   // in disordine: statistiche() le ordina
  const s = statistiche(xs);
  assert.deepEqual(s, { n: 20, mediana: 19, p95: 28, max: 500 });
  assert.ok(sottoTetti(s, 300, 800), 'un intoppo fino a 800 ms passa');
  // due intoppi, o uno oltre il massimo, no
  assert.ok(!sottoTetti(statistiche([...serie(18, 10), 500, 500]), 300, 800));
  assert.ok(!sottoTetti(statistiche([...serie(19, 10), 900]), 300, 800));
  assert.ok(!sottoTetti(statistiche([]), 300, 800), 'senza misure la prova non passa');
});
