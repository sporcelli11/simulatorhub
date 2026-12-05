// Prove dello schermo acceso (apps/hub/src/sveglia.js) con un finto navigator.wakeLock e un finto documento.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creaSveglia } from '../../apps/hub/src/sveglia.js';

function finti({ rifiuta = false } = {}){
  const doc = new EventTarget(); doc.visibilityState = 'visible';
  const chieste = [], blocchi = [];
  const nav = { wakeLock: { request: async (tipo) => {
    chieste.push(tipo);
    if (rifiuta) throw new DOMException('batteria scarica', 'NotAllowedError');
    const b = new EventTarget(); b.released = false;
    b.release = async () => { if (b.released) return; b.released = true; b.dispatchEvent(new Event('release')); };
    blocchi.push(b); return b;
  } } };
  return { doc, nav, chieste, blocchi };
}
const giro = () => new Promise((ok) => setImmediate(ok));
const mostra = (doc, stato) => { doc.visibilityState = stato; doc.dispatchEvent(new Event('visibilitychange')); };

test('schermo acceso: si chiede una volta sola anche se si disegna tante volte, e si toglie quando non serve', async () => {
  const { doc, nav, chieste, blocchi } = finti();
  const s = creaSveglia({ nav, doc });
  s.vuoi(true); s.vuoi(true); await giro(); s.vuoi(true); await giro();
  assert.deepEqual(chieste, ['screen']);
  assert.equal(s.attivo, true);
  s.vuoi(false);
  assert.equal(blocchi[0].released, true, 'fuori dalla partita lo schermo si spegne come sempre');
  assert.equal(s.attivo, false);
});

test('schermo acceso: la pagina nascosta perde il blocco; al ritorno si chiede di nuovo', async () => {
  const { doc, nav, chieste, blocchi } = finti();
  const s = creaSveglia({ nav, doc });
  s.vuoi(true); await giro();
  doc.visibilityState = 'hidden'; await blocchi[0].release();   // il browser toglie il blocco
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(s.attivo, false);
  s.vuoi(true); await giro();
  assert.equal(chieste.length, 1, 'a pagina nascosta non si chiede');
  mostra(doc, 'visible'); await giro();
  assert.equal(chieste.length, 2, 'pagina di nuovo visibile: si chiede ancora');
  assert.equal(s.attivo, true);
  s.vuoi(false); mostra(doc, 'hidden'); mostra(doc, 'visible'); await giro();
  assert.equal(chieste.length, 2, 'se non serve, il ritorno non chiede niente');
});

test('schermo acceso: senza API o con un rifiuto non si rompe nulla, e non si insiste a ogni disegno', async () => {
  const doc = new EventTarget(); doc.visibilityState = 'visible';
  const senza = creaSveglia({ nav: {}, doc });
  senza.vuoi(true); await giro(); senza.vuoi(false);
  assert.equal(senza.attivo, false);
  const { doc: d2, nav, chieste } = finti({ rifiuta: true });
  const s = creaSveglia({ nav, doc: d2 });
  s.vuoi(true); await giro(); s.vuoi(true); await giro(); s.vuoi(true); await giro();
  assert.equal(chieste.length, 1, 'dopo un rifiuto si aspetta il ritorno della pagina');
  mostra(d2, 'hidden'); mostra(d2, 'visible'); await giro();
  assert.equal(chieste.length, 2);
  assert.equal(s.attivo, false);
});

test('schermo acceso: se intanto non serve più, il blocco appena arrivato si toglie subito', async () => {
  const { doc, nav, blocchi } = finti();
  const s = creaSveglia({ nav, doc });
  s.vuoi(true); s.vuoi(false); await giro(); await giro();
  assert.equal(blocchi[0].released, true);
  assert.equal(s.attivo, false);
});
