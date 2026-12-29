// Browser troppo vecchi (backlog 32 di docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1): gli script classici
// apps/public/browser-sintassi.js e browser-vecchio.js (caricati da apps/hub/index.html prima di main.js; file e non
// script nella pagina per la CSP) riconoscono che cosa manca e mostrano un avviso al posto della pagina bianca. Qui
// girano in una sandbox di node con finestre finte; tools/e2e/hub-tavolo.mjs prova che il Chromium vero passa e che
// senza Array.prototype.at compare l'avviso. Le TV con Chromium 94-108 devono passare tutte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const HTML = readFileSync(new URL('../../apps/hub/index.html', import.meta.url), 'utf8');
const SCRIPT = readFileSync(new URL('../../apps/public/browser-vecchio.js', import.meta.url), 'utf8');
const SINTASSI = readFileSync(new URL('../../apps/public/browser-sintassi.js', import.meta.url), 'utf8');
const AGGIUNTE = readFileSync(new URL('../../apps/public/browser-aggiunte.js', import.meta.url), 'utf8');
const MISURE = readFileSync(new URL('../../apps/public/browser-misure.js', import.meta.url), 'utf8');
// la prima versione di Chromium con ognuna delle cose che il controllo chiede (MDN, compatibilità dei browser)
const CHROMIUM = { moduli: 61, sintassi: 66, at: 92, websocket: 16, css: 49 };

/** Una finestra finta: di base ha tutto quello che ha Chromium 94; tolto toglie una cosa alla volta. */
function finestra({ senza = [], hash = '', aggiunte } = {}){
  const attributi = {};
  const app = { innerHTML: '' };
  const w = {
    location: { hash },
    document: {
      createElement: () => (senza.includes('moduli') ? {} : { noModule: false }),
      getElementById: (id) => (id === 'app' ? app : null),
      documentElement: { setAttribute: (k, v) => { attributi[k] = v; } },
    },
    // il segno di browser-sintassi.js: c'è dove quel file ha potuto girare
    ...(senza.includes('sintassi') ? {} : { descoSintassi: true }),
    Array: { prototype: senza.includes('at') ? {} : { at(){} } },
    WebSocket: senza.includes('websocket') ? undefined : function(){},
    CSS: senza.includes('css') ? undefined : { supports: () => true },
    // quello che browser-aggiunte.js ha messo perché il browser non l'aveva (il Chromecast: at)
    ...(aggiunte ? { descoAggiunte: aggiunte } : {}),
  };
  return { w, app, attributi };
}
/** Fa girare lo script come in una pagina: la finestra è il contesto globale (window e le funzioni globali). */
function gira(f){
  const ctx = vm.createContext({ window: f.w });
  vm.runInContext(SCRIPT, ctx);
  return { ...f, mancano: (w) => [...ctx.browserMancano(w)] };
}

test('gli script ci sono, sono classici e prima del modulo della pagina: le aggiunte, la sintassi, poi il controllo', () => {
  const aggiunte = HTML.indexOf('src="/browser-aggiunte.js"');
  const sintassi = HTML.indexOf('src="/browser-sintassi.js"'), vecchio = HTML.indexOf('src="/browser-vecchio.js"');
  assert.ok(aggiunte > 0 && sintassi > aggiunte, 'browser-aggiunte.js prima di tutti');
  assert.ok(sintassi > 0 && vecchio > sintassi, 'browser-sintassi.js e poi browser-vecchio.js in apps/hub/index.html');
  assert.ok(vecchio < HTML.indexOf('type="module"'), 'prima di main.js');
  for (const [, attr] of HTML.matchAll(/<script\b([^>]*src="\/browser-[a-z]+\.js"[^>]*)>/g))
    assert.doesNotMatch(attr, /\b(type|async|defer)=?/, 'senza type, async né defer: girano in ordine, anche dove i moduli non ci sono');
});

test('gli script sono scritti in ES5: girano proprio sui browser che devono riconoscere o aiutare', () => {
  for (const SCRIPT of [AGGIUNTE, MISURE, readFileSync(new URL('../../apps/public/browser-vecchio.js', import.meta.url), 'utf8')]) {
  const codice = SCRIPT.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'(?:[^'\\]|\\.)*'/g, "''");   // senza commenti né stringhe
  for (const [nome, re] of [['let/const', /\b(let|const)\s/], ['funzione freccia', /=>/], ['template', /`/], ['?. o ??', /\?\.|\?\?/],
    ['class', /\bclass\s/], ['spread', /\.\.\./], ['includes', /\.includes\(/]]) assert.doesNotMatch(codice, re, nome);
  }
});

test('Chromium 94 (e quindi 94-108): non manca niente e la pagina resta a main.js', () => {
  const r = gira(finestra());
  assert.deepEqual(r.mancano(r.w), []);
  assert.equal(r.app.innerHTML, '');
  assert.deepEqual(r.attributi, {});
  for (const [k, v] of Object.entries(CHROMIUM)) assert.ok(v <= 94, `${k}: Chromium ${v}`);
});

test('ogni cosa che il controllo chiede ha la sua versione di Chromium, al massimo la 94', () => {
  const r = gira(finestra());
  const tutte = r.mancano(finestra({ senza: Object.keys(CHROMIUM) }).w);
  assert.deepEqual(tutte.sort(), Object.keys(CHROMIUM).sort());
  for (const k of tutte) assert.ok(CHROMIUM[k] <= 94, `${k}: una TV con Chromium 94 non passerebbe`);
});

test('riconosce una per una le cose che mancano', () => {
  const r = gira(finestra());
  // la sintassi si vede insieme ad at (Chromium 85-91): da sola vuol dire che browser-sintassi.js non è arrivato
  for (const k of Object.keys(CHROMIUM).filter((x) => x !== 'sintassi')) assert.deepEqual(r.mancano(finestra({ senza: [k] }).w), [k], k);
  assert.deepEqual(r.mancano(finestra({ senza: ['sintassi', 'at'] }).w), ['sintassi', 'at']);
});

test('browser-sintassi.js: un motore che capisce la sintassi del build mette il segno; uno che non la capisce non lo fa girare', () => {
  const w = {};
  vm.runInContext(SINTASSI, vm.createContext({ window: w }));
  assert.equal(w.descoSintassi, true, 'node capisce la sintassi');
  // dal 22/12/2026 il build riscrive ?. ?? ||= &&= per le TV del 2021 (Chromium 76): si prova quello che resta
  for (const t of ['async function*', '...{', 'catch {']) assert.ok(SINTASSI.includes(t), `prova ${t}`);
  const vecchio = SINTASSI.replace('catch {', 'catch @{');
  const w2 = {};
  assert.throws(() => vm.runInContext(vecchio, vm.createContext({ window: w2 })), { name: 'SyntaxError' });
  assert.equal(w2.descoSintassi, undefined);
  const r = gira(finestra());
  assert.deepEqual(r.mancano(finestra({ senza: ['sintassi', 'at'] }).w), ['sintassi', 'at']);
});

test('il build scrive la sintassi che capiscono le TV del 2021 (Chromium 76)', () => {
  const vite = readFileSync(new URL('../../vite.config.js', import.meta.url), 'utf8');
  assert.equal([...vite.matchAll(/target: \['es2022', 'chrome76'\]/g)].length, 2, 'il sito in italiano e quello in inglese');
});

test('browser-sintassi.js non arrivato (rete) su un browser nuovo: la pagina non si ferma', () => {
  // ogni browser con Array.prototype.at capisce già la sintassi nuova: senza il segno ma con at non manca niente
  const r = gira(finestra({ senza: ['sintassi'] }));
  assert.deepEqual(r.mancano(r.w), []);
  assert.equal(r.app.innerHTML, '');
  assert.deepEqual(r.attributi, {});
});

test('a un browser vecchio mostra l\'avviso, segna la pagina e lascia fermo main.js', () => {
  const r = gira(finestra({ senza: ['at'] }));
  assert.equal(r.attributi['data-vecchio'], 'at');
  assert.match(r.app.innerHTML, /<h1[^>]*>Browser troppo vecchio<\/h1>/);
  assert.match(r.app.innerHTML, /Aggiornalo oppure apri Desco con un browser più recente, come Chrome, Firefox, Safari o Edge\./);
  assert.match(r.app.innerHTML, /role="alert"/);
  assert.doesNotMatch(r.app.innerHTML, /var\(--/, 'niente proprietà personalizzate: il browser vecchio non le legge');
  const main = readFileSync(new URL('../../apps/hub/src/main.js', import.meta.url), 'utf8');
  assert.match(main, /hasAttribute\('data-vecchio'\)/);
  assert.match(main, /if \(!vecchio\) enter\(route\(\)\);/);
});

test('sulla pagina della TV l\'avviso parla della TV e dei telefoni', () => {
  const r = gira(finestra({ senza: ['moduli', 'sintassi', 'at', 'websocket', 'css'], hash: '#/tv/ABCDE' }));
  assert.equal(r.attributi['data-vecchio'], 'moduli sintassi at websocket css');
  assert.match(r.app.innerHTML, /il browser di questa TV/);
  assert.match(r.app.innerHTML, /continua a giocare dai telefoni/);
});

test('i testi dell\'avviso: brevi, senza parole tecniche né di denaro', () => {
  for (const hash of ['', '#/tv/ABCDE']){
    const { app } = gira(finestra({ senza: ['at'], hash }));
    const testo = app.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const titolo = app.innerHTML.match(/<h1[^>]*>([^<]*)<\/h1>/)[1];
    assert.ok(titolo.split(' ').length <= 3, `titolo: ${titolo}`);
    assert.ok(testo.split(' ').length <= 30, `${testo.split(' ').length} parole: ${testo}`);
    assert.doesNotMatch(testo, /soldi|scommess|vincit|errore|JavaScript|ES20|WebSocket|modul|—|!/i);
  }
});

/** Un contesto vm con le cose che il Chromecast (Chromium 90) non ha: at, Object.hasOwn, structuredClone. */
function chromecast({ moderno = false } = {}){
  const ctx = vm.createContext({});
  ctx.window = ctx;
  if (moderno) ctx.structuredClone = structuredClone;
  else vm.runInContext('delete Array.prototype.at; delete String.prototype.at; delete Object.getPrototypeOf(Int8Array.prototype).at; delete Object.hasOwn;', ctx);
  vm.runInContext(AGGIUNTE, ctx);
  return ctx;
}

test('browser-aggiunte.js: sul Chromecast (Chromium 90) mette at, Object.hasOwn e structuredClone, e lo dice', () => {
  const ctx = chromecast();
  assert.deepEqual([...ctx.descoAggiunte], ['at', 'hasOwn', 'structuredClone']);
  assert.deepEqual(JSON.parse(vm.runInContext(`JSON.stringify([
    [1, 2, 3].at(-1), [1, 2, 3].at(0), [1, 2, 3].at(5) === undefined, [1, 2, 3].at('1'), 'abc'.at(-1), 'abc'.at(1),
    new Int8Array([4, 5]).at(-1), Object.hasOwn({ a: 1 }, 'a'), Object.hasOwn({ a: 1 }, 'toString'),
    Object.keys([1]).concat(Object.keys(Array.prototype)).length, (function () { var n = 0; for (var k in [7]) n++; return n; })()
  ])`, ctx)), [3, 1, true, 2, 'c', 'b', 5, true, false, 1, 1]);
  // la copia è profonda, tiene Date, Map e Set, e i giri (un oggetto che contiene sé stesso)
  const ok = vm.runInContext(`(function () {
    var a = { n: 1, l: [1, { x: 2 }], d: new Date(5), m: new Map([['k', { y: 1 }]]), s: new Set([1, 2]), u: undefined };
    a.io = a;
    var c = structuredClone(a);
    c.l[1].x = 9; c.m.get('k').y = 9;
    return c !== a && a.l[1].x === 2 && a.m.get('k').y === 1 && c.d.getTime() === 5 && c.d !== a.d && c.s.has(2)
      && c.io === c && 'u' in c && structuredClone(null) === null && structuredClone('t') === 't';
  })()`, ctx);
  assert.equal(ok, true);
  assert.throws(() => vm.runInContext('structuredClone({ f: function () {} })', ctx), /funzione/);
});

test('browser-aggiunte.js: dove c\'è già tutto non tocca niente', () => {
  const ctx = chromecast({ moderno: true });
  assert.deepEqual([...ctx.descoAggiunte], []);
  assert.equal(vm.runInContext('structuredClone', ctx), structuredClone);
});

test('Chromecast (Chromium 90): con at messo da browser-aggiunte.js e la sintassi a posto non manca niente', () => {
  const r = gira(finestra({ aggiunte: ['at', 'hasOwn', 'structuredClone'] }));
  assert.deepEqual(r.mancano(r.w), []);
  assert.equal(r.app.innerHTML, '');
  assert.deepEqual(r.attributi, {});
});

test('un at messo da browser-aggiunte.js non dice niente della sintassi: senza il segno, l\'avviso', () => {
  const r = gira(finestra({ senza: ['sintassi'], aggiunte: ['at'] }));
  assert.deepEqual(r.mancano(r.w), ['sintassi']);
  assert.equal(r.attributi['data-vecchio'], 'sintassi');
});

/** browser-misure.js senza pagina: solo il conto. Lo schermo è una TV 1920×1080 (rem 30). */
function misure(){
  const ctx = vm.createContext({}); ctx.window = ctx; vm.runInContext(MISURE, ctx);
  const m = { px: 1, vw: 19.2, vh: 10.8, vmin: 10.8, vmax: 19.2, rem: 30, fissa: (n) => (n === '--fs-1' ? { n: 27, l: 1 } : null) };
  return { conto: (t, extra) => ctx.descoMisure.riscrivi(t, { ...m, ...extra }), ognuno: (t, f) => ctx.descoMisure.riscrivi(t, m, f) };
}

test('browser-misure.js: calcola min, max e clamp con lo schermo della TV e lascia stare il resto', () => {
  const { conto } = misure();
  for (const [da, a] of [
    ['html{font-size:max(16px,1.5625vw)}', 'html{font-size:30px}'],
    ['a{width:min(100vw,50vh)}', 'a{width:540px}'],
    ['a{padding:clamp(1rem, 2vw, 3rem) max(4px,.5vh)}', 'a{padding:38.4px 5.4px}'],
    ['a{width:calc(100% - max(2rem,4vw))}', 'a{width:calc(100% - 76.8px)}'],
    ['a{margin:-max(2px,4px)}', 'a{margin:calc(-1 * 4px)}'],
    ['a{line-height:max(1,1.2)}', 'a{line-height:1.2}'],
    ['a{height:max(calc((100vh - 80px) / 4),min(9vw,40px))}', 'a{height:250px}'],
    ['a{font-size:max(var(--fs-1),12px)}', 'a{font-size:27px}'],
    // non sono misure: minmax, max-width, max-content, le regole @media
    ['@media (max-width:520px){a{grid-template-columns:minmax(0,1fr);width:max-content}}', '@media (max-width:520px){a{grid-template-columns:minmax(0,1fr);width:max-content}}'],
  ]) assert.equal(conto(da), a);
});

test('browser-misure.js: dove la misura cambia da elemento a elemento sceglie un ripiego, o dà una variabile a ognuno', () => {
  const { conto, ognuno } = misure();
  assert.equal(conto('a{border-width:max(1px,calc(var(--cw)*.02))}'), 'a{border-width:calc(var(--cw)*.02)}');
  assert.equal(conto('a{width:min(var(--cw),96px)}'), 'a{width:96px}');
  const visti = [];
  const t = ognuno('@media print{.b .c{color:red;font-size:max(.72em,.9375rem)}}', (...x) => { visti.push(x); return '--mis-0'; });
  assert.deepEqual(visti, [['.b .c', 'font-size', 'max(.72em,.9375rem)']]);
  assert.equal(t, '@media print{.b .c{color:red;font-size:var(--mis-0,.72em)}}');
  assert.equal(conto('max(.72em,.9375rem)', { em: 60 }), '43.2px', 'con la misura dell\'elemento il conto si fa');
});

test('browser-misure.js: tutti i fogli di stile dell\'app ne escono senza più min, max o clamp', () => {
  const { conto } = misure();
  const radici = [new URL('../../apps/hub/src/', import.meta.url), ...readdirSync(new URL('../../games/', import.meta.url), { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => new URL(`../../games/${x.name}/`, import.meta.url))];
  let fogli = 0;
  for (const r of radici) for (const f of readdirSync(r).filter((x) => x.endsWith('.css'))){
    const t = conto(readFileSync(new URL(f, r), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
    fogli++;
    assert.doesNotMatch(t, /(^|[^\w-])(min|max|clamp)\(/, `${r.pathname}${f}`);
    assert.doesNotMatch(t, /\b(NaN|undefined|null)\b/, f);
    assert.equal(t.split('(').length, t.split(')').length, `parentesi in ${f}`);
  }
  assert.ok(fogli > 20);
});

test('browser-aggiunte.js: prima di Chromium 84 completa il primo e l\'ultimo fotogramma di animate', () => {
  const chiesti = [];
  const ctx = vm.createContext({});
  ctx.window = ctx;
  ctx.Element = function Element(){}; ctx.Animation = function Animation(){};
  ctx.Element.prototype.animate = function (kf){ chiesti.push(JSON.parse(JSON.stringify(kf))); return { addEventListener(){} }; };
  ctx.Element.prototype.replaceChildren = () => {};
  ctx.getComputedStyle = () => ({ opacity: '1', transform: 'none' });
  vm.runInContext(AGGIUNTE, ctx);
  assert.ok([...ctx.descoAggiunte].includes('animate'));
  const el = vm.runInContext('new Element()', ctx);
  const a = el.animate(vm.runInContext("[{ opacity: 1 }, { opacity: 0, transform: 'scale(.9)' }]", ctx), {});
  assert.deepEqual(chiesti[0], [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.9)' }]);
  assert.equal(typeof a.finished.then, 'function');
  el.animate(vm.runInContext('[{ opacity: 0 }]', ctx), {});
  assert.deepEqual(chiesti[1], [{ offset: 0, opacity: '1' }, { opacity: 0 }]);
});

test('browser-aggiunte.js: uno spazio perso si rimette una volta sola (la TV del 2021 si fermava in Nomi, cose, città)', () => {
  const js = readFileSync(new URL('../../apps/public/browser-aggiunte.js', import.meta.url), 'utf8');
  const perso = vm.runInNewContext(`(${/function perso\(el\) \{[\s\S]*?\n  \}/.exec(js)[0]})`);
  // la pagina ha riscritto lo stile e la fila ora è nell'altro verso: marginTop non lo rimette più nessuno
  const el = { __gap: { marginTop: true, marginLeft: true }, style: { marginTop: '', marginLeft: '12px' } };
  assert.equal(perso(el), true);
  assert.equal(perso(el), false, 'la seconda volta non è più perso: altrimenti la pagina ricomincia per sempre');
  assert.deepEqual(el.__gap, { marginTop: false, marginLeft: true });
});
