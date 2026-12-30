// «C’è ancora qualcuno?»: apps/hub/src/ancora-qui.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaAncoraQui, avvisoInattivoHTML, DOMANDA, TOCCO_MS } from '../../apps/hub/src/ancora-qui.js';

function finto(){
  const doc = { html: '', click: null, tempo: { textContent: '' },
    body: { insertAdjacentHTML: (_, h) => { doc.html += h; } },
    getElementById: () => (doc.html ? { remove(){ doc.html = ''; } } : null),
    querySelector: (s) => (!doc.html ? null : s === '[data-ancora]' ? doc.tempo : doc.html.includes('data-ancora-qui') ? { addEventListener: (_, f) => { doc.click = f; } } : null) };
  return doc;
}
const st = (restano) => ({ me: { id: 'g1' }, table: restano == null ? {} : { inattivo: { restano } } });

test('l’avviso compare una volta, segue il tempo del tavolo e «Continua» lo dice al tavolo', () => {
  const doc = finto(), mandati = []; let ora = 1000, vibra = 0;
  const a = creaAncoraQui({ manda: (m) => mandati.push(m), vibra: () => vibra++, doc, now: () => ora });
  a.stato(st()); assert.equal(doc.html, '');
  a.stato(st(120_000)); assert.ok(doc.html.includes(DOMANDA) && doc.html.includes('2:00')); assert.equal(vibra, 1);
  ora += 30_000; a.stato(st(90_000)); assert.equal(vibra, 1); assert.equal(doc.tempo.textContent, '1:30');
  doc.click(); assert.deepEqual(mandati, [{ t: 'qui' }]); assert.equal(doc.html, '');
  a.stato(st(60_000)); a.stato(st()); assert.equal(doc.html, '', 'una mossa di chiunque lo toglie');
  a.stato(st(60_000)); a.stato(null); assert.equal(doc.html, '');
});

test('un tocco dice al tavolo che c’è qualcuno, al più ogni 4 minuti', () => {
  const mandati = []; let ora = 0;
  const a = creaAncoraQui({ manda: (m) => mandati.push(m), doc: finto(), now: () => ora });
  a.tocco(); assert.equal(mandati.length, 0);
  ora = TOCCO_MS; a.tocco(); a.tocco(); assert.equal(mandati.length, 1);
});

test('la TV mostra il tempo senza pulsante; chi non è seduto non vede niente', () => {
  assert.ok(!avvisoInattivoHTML(100, { tv: true }).includes('<button'));
  const doc = finto(), a = creaAncoraQui({ manda(){}, doc, now: () => 0 });
  a.stato({ table: { inattivo: { restano: 5000 } } }); assert.equal(doc.html, '');
  a.stato({ table: { inattivo: { restano: 5000 } } }, { tv: true }); assert.ok(doc.html.includes('nessuno gioca')); a.togli();
});
