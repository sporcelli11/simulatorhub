// Il tempo tenuto dal tavolo, sullo schermo (apps/hub/src/orologio-tavolo.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { segnaArrivo, tempoTavolo, battito, mmss } from '../../apps/hub/src/orologio-tavolo.js';

test('orologio del tavolo: l’istante di fine si segna all’arrivo e non cambia con i ridisegni', () => {
  const st = { table: { orologio: { restano: 12000, ms: 20000, chiave: 'd3' } } };
  segnaArrivo(st, 1000);
  assert.deepEqual(tempoTavolo(st, 5000), { fine: 13000, resta: 8, ms: 20000, chiave: 'd3', scaduto: false });
  assert.equal(tempoTavolo(st, 13000).scaduto, true);
  assert.equal(tempoTavolo(st, 60000).resta, 0);
  assert.equal(tempoTavolo({ table: {} }), null);
  assert.equal(tempoTavolo({ table: { orologio: { restano: 23000, ms: 20000 } } }, 0).resta, 20, 'mai più del tempo intero');
});

test('orologio del tavolo: il battito riscrive il numero, un solo impulso negli ultimi secondi', () => {
  const classi = new Set(), n = { textContent: '9' };
  let impulsi = 0;
  const el = { dataset: { orologio: '10000', poco: '5' }, querySelector: () => n, animate: () => { impulsi++; }, classList: { toggle: (c, si) => (si ? classi.add(c) : classi.delete(c)) } };
  const doc = { querySelectorAll: () => [el] };
  battito(doc, 2000); assert.equal(n.textContent, '8'); assert.equal(classi.has('poco'), false);
  battito(doc, 5500); battito(doc, 6000); assert.equal(n.textContent, '4'); assert.ok(classi.has('poco')); assert.equal(impulsi, 1);
  battito(doc, 10000); assert.equal(n.textContent, '0'); assert.ok(classi.has('scaduto'));
  el.dataset.formato = 'mmss'; el.dataset.orologio = '75000';
  battito(doc, 10000); assert.equal(n.textContent, mmss(65)); assert.equal(n.textContent, '1:05');
});
