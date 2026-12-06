// Browser troppo vecchi (backlog 32 di docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1): gli script classici
// apps/public/browser-sintassi.js e browser-vecchio.js (caricati da apps/hub/index.html prima di main.js; file e non
// script nella pagina per la CSP) riconoscono che cosa manca e mostrano un avviso al posto della pagina bianca. Qui
// girano in una sandbox di node con finestre finte; tools/e2e/hub-tavolo.mjs prova che il Chromium vero passa e che
// senza Array.prototype.at compare l'avviso. Le TV con Chromium 94-108 devono passare tutte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const HTML = readFileSync(new URL('../../apps/hub/index.html', import.meta.url), 'utf8');
const SCRIPT = readFileSync(new URL('../../apps/public/browser-vecchio.js', import.meta.url), 'utf8');
const SINTASSI = readFileSync(new URL('../../apps/public/browser-sintassi.js', import.meta.url), 'utf8');
// la prima versione di Chromium con ognuna delle cose che il controllo chiede (MDN, compatibilità dei browser)
const CHROMIUM = { moduli: 61, sintassi: 85, at: 92, websocket: 16, css: 49 };

/** Una finestra finta: di base ha tutto quello che ha Chromium 94; tolto toglie una cosa alla volta. */
function finestra({ senza = [], hash = '' } = {}){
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
    ...(senza.includes('sintassi') ? {} : { tavolataSintassi: true }),
    Array: { prototype: senza.includes('at') ? {} : { at(){} } },
    WebSocket: senza.includes('websocket') ? undefined : function(){},
    CSS: senza.includes('css') ? undefined : { supports: () => true },
  };
  return { w, app, attributi };
}
/** Fa girare lo script come in una pagina: la finestra è il contesto globale (window e le funzioni globali). */
function gira(f){
  const ctx = vm.createContext({ window: f.w });
  vm.runInContext(SCRIPT, ctx);
  return { ...f, mancano: (w) => [...ctx.browserMancano(w)] };
}

test('gli script ci sono, sono classici e prima del modulo della pagina: prima la sintassi, poi il controllo', () => {
  const sintassi = HTML.indexOf('src="/browser-sintassi.js"'), vecchio = HTML.indexOf('src="/browser-vecchio.js"');
  assert.ok(sintassi > 0 && vecchio > sintassi, 'browser-sintassi.js e poi browser-vecchio.js in apps/hub/index.html');
  assert.ok(vecchio < HTML.indexOf('type="module"'), 'prima di main.js');
  for (const [, attr] of HTML.matchAll(/<script\b([^>]*src="\/browser-[a-z]+\.js"[^>]*)>/g))
    assert.doesNotMatch(attr, /\b(type|async|defer)=?/, 'senza type, async né defer: girano in ordine, anche dove i moduli non ci sono');
});

test('lo script è scritto in ES5: gira proprio sui browser che deve riconoscere', () => {
  const codice = SCRIPT.replace(/\/\*[\s\S]*?\*\//g, '').replace(/'(?:[^'\\]|\\.)*'/g, "''");   // senza commenti né stringhe
  for (const [nome, re] of [['let/const', /\b(let|const)\s/], ['funzione freccia', /=>/], ['template', /`/], ['?. o ??', /\?\.|\?\?/],
    ['class', /\bclass\s/], ['spread', /\.\.\./], ['includes', /\.includes\(/]]) assert.doesNotMatch(codice, re, nome);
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

test('browser-sintassi.js: un motore che capisce ?. ?? ||= &&= mette il segno; uno che non li capisce non lo fa girare', () => {
  const w = {};
  vm.runInContext(SINTASSI, vm.createContext({ window: w }));
  assert.equal(w.tavolataSintassi, true, 'node capisce la sintassi nuova');
  for (const t of ['?.', '??', '||=', '&&=']) assert.ok(SINTASSI.includes(t), `prova ${t}`);
  // un motore vecchio: la stessa sintassi gli è sconosciuta (qui la si rende sconosciuta anche a node)
  const vecchio = SINTASSI.replace(/\?\?|\?\.|\|\|=|&&=/g, '@');
  const w2 = {};
  assert.throws(() => vm.runInContext(vecchio, vm.createContext({ window: w2 })), { name: 'SyntaxError' });
  assert.equal(w2.tavolataSintassi, undefined);
  const r = gira(finestra());
  assert.deepEqual(r.mancano(finestra({ senza: ['sintassi', 'at'] }).w), ['sintassi', 'at']);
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
  assert.match(r.app.innerHTML, /Aggiornalo, oppure apri la pagina con un altro browser aggiornato: Chrome, Firefox, Safari o Edge\./);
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
  assert.match(r.app.innerHTML, /giocate dai telefoni/);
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
