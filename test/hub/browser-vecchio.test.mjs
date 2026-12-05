// Browser troppo vecchi (backlog 32 di docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1): lo script classico
// in apps/hub/index.html riconosce che cosa manca e mostra un avviso al posto della pagina bianca. Qui gira in una
// sandbox di node con finestre finte; tools/e2e/hub-tavolo.mjs prova che il Chromium vero passa e che senza
// Array.prototype.at compare l'avviso. Le TV con Chromium 94-108 devono passare tutte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const HTML = readFileSync(new URL('../../apps/hub/index.html', import.meta.url), 'utf8');
const SCRIPT = HTML.match(/<script id="browser-vecchio">([\s\S]*?)<\/script>/)?.[1];
// la prima versione di Chromium con ognuna delle cose che il controllo chiede (MDN, compatibilità dei browser)
const CHROMIUM = { moduli: 61, sintassi: 85, at: 92, websocket: 16, css: 49 };

/** Una finestra finta: di base ha tutto quello che ha Chromium 94; tolto toglie una cosa alla volta. */
function finestra({ senza = [], hash = '', funzione = Function } = {}){
  const attributi = {};
  const app = { innerHTML: '' };
  const w = {
    location: { hash },
    document: {
      createElement: () => (senza.includes('moduli') ? {} : { noModule: false }),
      getElementById: (id) => (id === 'app' ? app : null),
      documentElement: { setAttribute: (k, v) => { attributi[k] = v; } },
    },
    Function: senza.includes('sintassi') ? function(){ const e = new Error('Unexpected token'); e.name = 'SyntaxError'; throw e; } : funzione,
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

test('lo script c\'è, è classico e prima del modulo della pagina', () => {
  assert.ok(SCRIPT, 'script#browser-vecchio in apps/hub/index.html');
  assert.ok(HTML.indexOf('id="browser-vecchio"') < HTML.indexOf('type="module"'), 'prima di main.js');
  assert.doesNotMatch(HTML, /<script id="browser-vecchio"[^>]*type=/, 'senza type: gira anche dove i moduli non ci sono');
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
  for (const k of Object.keys(CHROMIUM)) assert.deepEqual(r.mancano(finestra({ senza: [k] }).w), [k], k);
  // una sintassi vera che manca: il motore di node non conosce questa, e lo script la deve vedere come «sintassi»
  const vecchia = function(a, corpo){ return Function(a, corpo.replace(/\?\?|\?\.|\|\|=|&&=/g, '@')); };
  assert.deepEqual(r.mancano(finestra({ funzione: vecchia }).w), ['sintassi']);
  // una CSP che vieta new Function non è un browser vecchio
  const csp = function(){ const e = new Error('unsafe-eval'); e.name = 'EvalError'; throw e; };
  assert.deepEqual(r.mancano(finestra({ funzione: csp }).w), []);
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
