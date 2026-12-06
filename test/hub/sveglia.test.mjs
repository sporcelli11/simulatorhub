// Prove dello schermo acceso (apps/hub/src/sveglia.js) con un finto navigator.wakeLock e un finto documento.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creaSveglia } from '../../apps/hub/src/sveglia.js';

function finti({ rifiuta = false } = {}){
  const doc = new EventTarget(); doc.visibilityState = 'visible';
  const chieste = [], blocchi = [];
  const nav = { wakeLock: { rifiuta, request: async (tipo) => {
    chieste.push(tipo);
    if (nav.wakeLock.rifiuta) throw new DOMException('batteria scarica', 'NotAllowedError');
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

test('schermo acceso: senza API o con un rifiuto non si rompe nulla, e non si insiste a ogni disegno', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const doc = new EventTarget(); doc.visibilityState = 'visible';
  const senza = creaSveglia({ nav: {}, doc });
  senza.vuoi(true); await giro(); senza.vuoi(false);
  assert.equal(senza.attivo, false);
  const { doc: d2, nav, chieste } = finti({ rifiuta: true });
  const s = creaSveglia({ nav, doc: d2 });
  s.vuoi(true); await giro(); s.vuoi(true); await giro(); s.vuoi(true); await giro();
  assert.equal(chieste.length, 1, 'dopo un rifiuto i disegni non chiedono di nuovo: decide l’attesa');
  mostra(d2, 'hidden'); mostra(d2, 'visible'); await giro();
  assert.equal(chieste.length, 2, 'il ritorno della pagina chiede subito');
  assert.equal(s.attivo, false);
  s.vuoi(false);
});

// Super Shot (phone-keep.js, createWakeKeeper): il browser può togliere o negare il blocco anche a pagina visibile
// (risparmio energetico, batteria scarica). Prima restava perso fino al prossimo ritorno della pagina; ora si riprova
// da soli dopo 1, 2, 4, 8 s (poi ogni 8 s), solo a pagina visibile e solo se serve.
test('schermo acceso: perso o negato a pagina visibile si riprova dopo 1, 2, 4, 8 s; a pagina nascosta o se non serve no', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { doc, nav, chieste, blocchi } = finti();
  const s = creaSveglia({ nav, doc });
  s.vuoi(true); await giro();
  assert.equal(s.attivo, true);
  nav.wakeLock.rifiuta = true;               // il risparmio energetico toglie il blocco e lo nega per un po'
  await blocchi[0].release(); await giro();
  assert.equal(s.attivo, false);
  const quando = [];
  for (let ms = 0; ms < 23000; ms += 100){ const n = chieste.length; t.mock.timers.tick(100); await giro(); if (chieste.length > n) quando.push(ms + 100); }
  const attese = quando.map((x, i) => x - (quando[i - 1] ?? 0));
  assert.deepEqual(attese, [1000, 2000, 4000, 8000, 8000], `attese che crescono, poi ogni 8 s: ${attese.join(' ')}`);
  nav.wakeLock.rifiuta = false;              // il telefono si ricarica: al tentativo dopo il blocco torna
  for (let i = 0; i < 80 && !s.attivo; i++){ t.mock.timers.tick(100); await giro(); }
  assert.equal(s.attivo, true, 'il blocco torna senza che nessuno tocchi');
  // tolto di nuovo: si riparte dall'attesa breve (1 s)
  const n = chieste.length;
  await blocchi.at(-1).release(); await giro();
  t.mock.timers.tick(1000); await giro();
  assert.equal(chieste.length, n + 1, 'dopo un blocco tenuto si riparte da 1 s');
  // a pagina nascosta non si riprova; quando non serve nemmeno
  await giro();
  doc.visibilityState = 'hidden'; await blocchi.at(-1).release(); doc.dispatchEvent(new Event('visibilitychange'));
  const m = chieste.length;
  t.mock.timers.tick(30000); await giro();
  assert.equal(chieste.length, m, 'a pagina nascosta nessun tentativo');
  mostra(doc, 'visible'); await giro();
  assert.equal(chieste.length, m + 1, 'al ritorno sì');
  s.vuoi(false); await giro();
  const k = chieste.length;
  t.mock.timers.tick(30000); await giro();
  assert.equal(chieste.length, k, 'fuori dalla partita nessun tentativo');
});

// Super Shot (phone-keep.js, tap; racchetta.js): iPhone, dopo lo schermo spento, vuole un gesto per ridare il blocco.
// Ogni tocco sullo schermo (pointerup e click, ascoltatori passivi) lo chiede subito; se il blocco c'è, il tocco non fa niente.
test('schermo acceso: ogni tocco lo chiede subito se manca; se c’è non chiede niente; «resume» come il ritorno della pagina', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { doc, nav, chieste, blocchi } = finti({ rifiuta: true });
  const s = creaSveglia({ nav, doc });
  s.vuoi(true); await giro();
  assert.equal(chieste.length, 1);
  nav.wakeLock.rifiuta = false;              // iPhone: dopo il rifiuto, il gesto lo ridà
  doc.dispatchEvent(new Event('pointerup')); await giro();
  assert.equal(chieste.length, 2, 'il tocco chiede subito, senza aspettare il secondo di attesa');
  assert.equal(s.attivo, true);
  for (let i = 0; i < 5; i++) doc.dispatchEvent(new Event('pointerup'));
  await giro();
  assert.equal(chieste.length, 2, 'blocco tenuto: i tocchi non chiedono niente');
  // la pagina sospesa e ripresa (Chrome su Android, «resume») con il blocco perso
  await blocchi[0].release(); nav.wakeLock.rifiuta = true; await giro();
  t.mock.timers.tick(1000); await giro();
  const n = chieste.length;
  nav.wakeLock.rifiuta = false;
  doc.dispatchEvent(new Event('resume')); await giro();
  assert.equal(chieste.length, n + 1, '«resume»: si chiede subito');
  assert.equal(s.attivo, true);
  // quando non serve, il tocco non chiede
  s.vuoi(false);
  doc.dispatchEvent(new Event('pointerup')); await giro();
  assert.equal(chieste.length, n + 1);
});

test('schermo acceso: se intanto non serve più, il blocco appena arrivato si toglie subito', async () => {
  const { doc, nav, blocchi } = finti();
  const s = creaSveglia({ nav, doc });
  s.vuoi(true); s.vuoi(false); await giro(); await giro();
  assert.equal(blocchi[0].released, true);
  assert.equal(s.attivo, false);
});
