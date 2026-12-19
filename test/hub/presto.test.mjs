// Velocità della pagina (Sergio, 19/12/2026: il profilo aspettava circa 3 secondi). apps/public/presto.js chiede
// /api/stato e /api/io appena la pagina si apre, prima che main.js parta; i file con l'impronta restano in cache un
// anno (apps/public/_headers); il service worker mette da parte anche presto.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const leggi = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const PRESTO = leggi('apps/public/presto.js');

/** Fa girare presto.js come nella pagina, con una rete finta. */
function gira({ search = '', fetch = true } = {}){
  const chiamate = [];
  const finestra = { location: { search }, Date };
  if (fetch) finestra.fetch = (url, o) => { chiamate.push([url, o]); return Promise.resolve({ status: 401 }); };
  finestra.window = finestra;
  vm.runInNewContext(PRESTO, finestra);
  return { finestra, chiamate };
}

test('presto.js: /api/stato e /api/io partono subito, con i cookie del sito e la risposta in JSON', () => {
  const { finestra, chiamate } = gira();
  assert.deepEqual(chiamate.map(([u]) => u), ['/api/stato', '/api/io']);
  for (const [, o] of chiamate){ assert.equal(o.credentials, 'same-origin'); assert.equal(o.headers.accept, 'application/json'); }
  const p = finestra.__descoPresto;
  assert.ok(p.stato && p.io && typeof p.quando === 'number');
});

test('presto.js: niente sul ricevitore della TV, niente senza fetch, e non rompe la pagina', () => {
  assert.deepEqual(gira({ search: '?ricevitore=1' }).chiamate, []);
  assert.equal(gira({ search: '?ricevitore=1' }).finestra.__descoPresto, undefined);
  assert.equal(gira({ fetch: false }).finestra.__descoPresto, undefined);
  const rotto = { location: { search: '' }, Date, fetch: () => { throw new Error('rete'); } };
  rotto.window = rotto;
  assert.doesNotThrow(() => vm.runInNewContext(PRESTO, rotto));
});

test('presto.js è ES5: gira anche sui browser vecchi, prima dell’avviso di browser-vecchio.js', () => {
  const codice = PRESTO.split('\n').filter((r) => !r.trim().startsWith('//')).join('\n');
  assert.doesNotMatch(codice, /=>|\bconst\b|\blet\b|`|\?\.|\?\?|\.catch\(/, 'niente frecce, const, let, modelli, ?. e ?? (e .catch scritto [\'catch\'])');
});

test('la pagina carica presto.js nella testa, prima di main.js e senza async; il service worker lo mette da parte', async () => {
  const html = leggi('apps/hub/index.html');
  const testa = html.slice(0, html.indexOf('</head>'));
  assert.match(testa, /<script src="\/presto\.js"><\/script>/, 'con async alla prima visita girava dopo main.js');
  assert.ok(html.indexOf('/presto.js') < html.indexOf('./src/main.js'));
  assert.match(leggi('vite.config.js'), /'presto\.js'/);
});

test('_headers: i file con l’impronta nel nome restano un anno nella cache del browser', () => {
  const righe = leggi('apps/public/_headers').split('\n');
  const i = righe.findIndex((r) => r.trim() === '/assets/*');
  assert.ok(i >= 0, 'una regola per /assets/*');
  assert.equal(righe[i + 1].trim(), 'Cache-Control: public, max-age=31536000, immutable');
});
