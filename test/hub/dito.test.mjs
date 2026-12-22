import test from 'node:test';
import assert from 'node:assert/strict';
import { creaDito } from '../../apps/hub/src/dito.js';

const pulsante = (dataset) => { const el = { dataset }; el.closest = () => el; return el; };
const fuori = { closest: () => null };

test('dito: un pulsante che cambia mossa mentre il dito è giù non si preme', () => {
  const d = creaDito(), b = pulsante({ act: 'compra:uva:1' });
  d.giu({ target: b });
  b.dataset.act = 'compra:fenicottero:8';
  assert.equal(d.cambiato({ target: b, detail: 1 }), true);
  assert.equal(d.cambiato({ target: b, detail: 1 }), false, 'il tocco dopo vale');
});

test('dito: tocchi normali, tastiera e tocchi fuori dai pulsanti passano', () => {
  const d = creaDito(), b = pulsante({ act: 'sto' }), c = pulsante({ play: 'S3' });
  d.giu({ target: b }); assert.equal(d.cambiato({ target: b, detail: 1 }), false);
  d.giu({ target: c }); assert.equal(d.cambiato({ target: c, detail: 1 }), false);
  d.giu({ target: b }); b.dataset.act = 'carta';
  assert.equal(d.cambiato({ target: b, detail: 0 }), false, 'dalla tastiera nessun dito');
  assert.equal(d.cambiato({ target: b, detail: 1 }), true);
  d.giu({ target: fuori }); assert.equal(d.cambiato({ target: b, detail: 1 }), false);
});
