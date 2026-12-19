// Velocità della pagina (Sergio, 19/12/2026: il profilo aspettava circa 3 secondi). apps/public/presto.js chiede
// /api/stato e /api/io appena la pagina si apre, prima che main.js parta; i file con l'impronta restano in cache un
// anno (apps/public/_headers); il service worker mette da parte anche presto.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const leggi = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const PRESTO = leggi('apps/public/presto.js');

/** Fa girare presto.js come nella pagina, con una rete finta. tipo: come si è aperta la pagina (Navigation Timing). */
function gira({ search = '', hash = '', fetch = true, tipo = 'navigate', storia = true, consenso = 'si' } = {}){
  const chiamate = [], barra = [];
  const finestra = { location: { search, hash, pathname: '/' }, Date, JSON,
    performance: { getEntriesByType: (t) => (t === 'navigation' ? [{ type: tipo }] : []) } };
  // la scelta del riquadro «Cookie e statistiche» (G28, consenso.js); null: nessuna scelta
  if (consenso !== 'assente') finestra.localStorage = { getItem: (k) => (k === 'desco.consenso' && consenso ? JSON.stringify({ v: 2, scelta: consenso, giorno: '2026-12-19' }) : null) };
  if (storia) finestra.history = { state: null, replaceState: (st, titolo, url) => barra.push(url) };
  if (fetch) finestra.fetch = (url, o) => { chiamate.push([url, o]); return Promise.resolve({ status: 401 }); };
  finestra.window = finestra;
  vm.runInNewContext(PRESTO, finestra);
  return { finestra, chiamate, barra };
}

test('presto.js: /api/stato e /api/io partono subito, con i cookie del sito e la risposta in JSON', () => {
  const { finestra, chiamate } = gira();
  assert.deepEqual(chiamate.map(([u]) => u), ['/api/stato?v=1&a=diretto', '/api/io']);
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

// ---------- statistiche (docs/piattaforma/11-statistiche.md) ----------

test('presto.js: la campagna del link va con /api/stato in forma breve, resta in memoria e si toglie dalla barra', () => {
  const { finestra, chiamate, barra } = gira({ search: '?utm_source=instagram&utm_medium=storia&utm_campaign=lancio&t=1', hash: '#/gioca' });
  assert.equal(chiamate[0][0], '/api/stato?v=1&a=campagna&s=instagram&m=storia&c=lancio');
  assert.equal(finestra.__descoCampagna, 's=instagram&m=storia&c=lancio', 'solo nella memoria della pagina: la manda net.js all’apertura di un tavolo');
  assert.deepEqual(barra, ['/?t=1#/gioca'], 'gli altri parametri e la rotta restano');
  assert.equal(finestra.localStorage.setItem, undefined, 'niente sul telefono: presto.js legge solo la scelta');
});

test('presto.js: un link a un tavolo è un invito; una pagina ricaricata o tornata indietro non è una visita nuova', () => {
  assert.equal(gira({ hash: '#/t/ABCDE' }).chiamate[0][0], '/api/stato?v=1&a=invito');
  assert.equal(gira({ tipo: 'reload' }).chiamate[0][0], '/api/stato');
  assert.equal(gira({ tipo: 'back_forward', search: '?utm_source=tiktok' }).chiamate[0][0], '/api/stato');
  const senza = gira({ search: '?x=1' });
  assert.deepEqual(senza.barra, [], 'senza utm la barra non si tocca');
  assert.equal(senza.finestra.__descoCampagna, '');
});

test('presto.js: valori lunghi o strani si accorciano e si codificano; senza history la pagina va avanti lo stesso', () => {
  const { chiamate } = gira({ search: `?utm_campaign=${'a'.repeat(80)}&utm_source=a%26b%3Dc`, storia: false });
  const q = new URLSearchParams(chiamate[0][0].split('?')[1]);
  assert.equal(q.get('c').length, 40);
  assert.equal(q.get('s'), 'a&b=c', 'un & nel valore non apre un parametro nuovo');
  assert.equal(gira({ search: '?utm_source=%E0%A4%A' }).chiamate[0][0], '/api/stato?v=1&a=diretto', 'un valore rotto si lascia');
});

test('anteprima del link (WhatsApp, Facebook): og:image intera verso desco.games, file JPEG leggero 1200 × 630', () => {
  const html = leggi('apps/hub/index.html');
  assert.match(html, /<meta property="og:image" content="https:\/\/desco\.games\/anteprima\.jpg">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  const img = readFileSync(new URL('../../apps/public/anteprima.jpg', import.meta.url));
  assert.equal(img.readUInt16BE(0), 0xffd8, 'JPEG');
  assert.ok(img.length < 300_000, 'WhatsApp non mostra le anteprime troppo pesanti');
  // dimensioni dal segmento SOF0/SOF2 del JPEG
  let i = 2, dim = null;
  while (i < img.length && !dim){
    const marcatore = img.readUInt16BE(i), lung = img.readUInt16BE(i + 2);
    if (marcatore === 0xffc0 || marcatore === 0xffc2) dim = [img.readUInt16BE(i + 7), img.readUInt16BE(i + 5)];
    i += 2 + lung;
  }
  assert.deepEqual(dim, [1200, 630]);
});

// ---------- consenso (G28, apps/hub/src/consenso.js) ----------

test('presto.js: senza «Accetta» la visita non parte e resta solo nella memoria della pagina', () => {
  for (const consenso of [null, 'no', 'assente']){
    const { finestra, chiamate } = gira({ search: '?utm_source=instagram&utm_campaign=lancio', consenso });
    assert.deepEqual(chiamate.map(([u]) => u), ['/api/stato', '/api/io'], `consenso ${consenso}`);
    assert.equal(finestra.__descoVisita, '?v=1&a=campagna&s=instagram&c=lancio');
  }
  const si = gira({ search: '?utm_source=instagram', consenso: 'si' });
  assert.equal(si.chiamate[0][0], '/api/stato?v=1&a=campagna&s=instagram');
  assert.equal(si.finestra.__descoVisita, '');
  // una scelta di un'altra versione del riquadro non vale
  const vecchia = { location: { search: '', hash: '', pathname: '/' }, Date, JSON, fetch: (u) => { vecchia.url = vecchia.url || u; return Promise.resolve({}); },
    localStorage: { getItem: () => JSON.stringify({ v: 0, scelta: 'si' }) } };
  vecchia.window = vecchia;
  vm.runInNewContext(PRESTO, vecchia);
  assert.equal(vecchia.url, '/api/stato');
});
