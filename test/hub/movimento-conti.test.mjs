// Movimento L1 (13 §5, livello 1; apps/hub/src/motion.js): un conto che cresce, o una pillola nuova, salta sul posto.
// snapshot() annota le pillole .conta per identità e morph() deve tenere la stessa identità da un disegno all'altro:
// qui un DOM finto, quanto basta a morph, snapshot e play, con le pillole vere di conta() (frasi.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { morph, snapshot, play } from '../../apps/hub/src/motion.js';
import { conta, conti } from '../../apps/hub/src/frasi.js';

class Nodo {
  constructor(){ this.childNodes = []; this.parentNode = null; }
  get lastChild(){ return this.childNodes[this.childNodes.length - 1] || null; }
  get textContent(){ return this.childNodes.map((c) => c.textContent).join(''); }
  insertBefore(n, ref){
    n.parentNode?.removeChild(n);
    const i = ref ? this.childNodes.indexOf(ref) : -1;
    if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n);
    n.parentNode = this;
    return n;
  }
  appendChild(n){ return this.insertBefore(n, null); }
  removeChild(n){ const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); n.parentNode = null; return n; }
  /** Solo i selettori di una classe (.conta); gli altri non trovano niente. */
  querySelectorAll(sel){
    const m = /^\.([\w-]+)$/.exec(sel), out = [];
    const giro = (n) => { for (const c of n.childNodes) if (c.nodeType === 1){ if (m && c.classi().includes(m[1])) out.push(c); giro(c); } };
    giro(this);
    return out;
  }
  querySelector(){ return null; }
}
class Testo extends Nodo {
  constructor(v){ super(); this.nodeType = 3; this.nodeValue = v; }
  get textContent(){ return this.nodeValue; }
}
class Elemento extends Nodo {
  constructor(tag){ super(); this.nodeType = 1; this.tagName = tag.toUpperCase(); this.attributes = []; this.salti = 0; }
  getAttribute(n){ return this.attributes.find((a) => a.name === n)?.value ?? null; }
  hasAttribute(n){ return this.attributes.some((a) => a.name === n); }
  setAttribute(n, v){ const a = this.attributes.find((x) => x.name === n); if (a) a.value = String(v); else this.attributes.push({ name: n, value: String(v) }); }
  removeAttribute(n){ this.attributes = this.attributes.filter((a) => a.name !== n); }
  get id(){ return this.getAttribute('id') || ''; }
  classi(){ return (this.getAttribute('class') || '').split(/\s+/); }
  getBoundingClientRect(){ return { left: 0, top: 0, right: 20, bottom: 20, width: 20, height: 20 }; }
  animate(){ this.salti++; return {}; }
}
const VUOTI = new Set(['br', 'img', 'input']);
/** Un HTML semplice (tag, attributi tra virgolette, testo, <x/>) in nodi finti. */
function analizza(html){
  const radice = new Nodo();
  let qui = radice;
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)){
    if (m[5] != null){ qui.appendChild(new Testo(m[5])); continue; }
    if (m[1]){ qui = qui.parentNode; continue; }
    const el = new Elemento(m[2]);
    for (const a of m[3].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) el.setAttribute(a[1], a[2] ?? '');
    qui.appendChild(el);
    if (!m[4] && !VUOTI.has(m[2])) qui = el;
  }
  return radice;
}
function browserFinto(){
  Object.assign(globalThis, {
    document: { createElement: () => ({ set innerHTML(h){ this.content = analizza(h); } }), documentElement: {} },
    getComputedStyle: () => ({ getPropertyValue: (n) => ({ '--dur-2': '200ms', '--dur-3': '320ms', '--dur-4': '480ms' })[n] ?? '' }),
    matchMedia: () => ({ matches: false }),
    Element: { prototype: { animate(){} } },
  });
}
function viaBrowser(){ for (const k of ['document', 'getComputedStyle', 'matchMedia', 'Element']) delete globalThis[k]; }

/** Due disegni di fila della stessa pagina, come paint() di main.js: snapshot, morph, play. → le pillole che saltano. */
function salti(prima, dopo){
  const root = new Elemento('div');
  morph(root, prima);
  const before = snapshot(root);
  morph(root, dopo);
  play(root, before);
  return root.querySelectorAll('.conta').filter((el) => el.salti).map((el) => el.getAttribute('aria-label'));
}
// i conti di un posto della Scopa: scope, carte prese, punti (solo quelli più grandi di 0, R12)
const riga = ({ scope = 0, carte = 0, punti = 0 }) => `<div class="sc-posto">${conti([scope && conta('scopa', scope, `${scope} scope`, { piccola: true }),
  carte && conta('carte', carte, `${carte} carte prese`, { piccola: true }), punti && conta('punti', punti, `${punti} punti`, { piccola: true })], 'sc-prese')}</div>`;

test('L1: la pillola nuova davanti alle altre (la prima scopa prima delle carte) salta lei, non quella delle carte', () => {
  browserFinto();
  try {
    assert.deepEqual(salti(riga({ carte: 5 }), riga({ scope: 1, carte: 5 })), ['1 scope'], 'le carte non sono cambiate: non saltano');
    assert.deepEqual(salti(riga({ carte: 5 }), riga({ scope: 1, carte: 7 })), ['1 scope', '7 carte prese'], 'la scopa e le carte prese');
    assert.deepEqual(salti(riga({ scope: 1, carte: 5 }), riga({ scope: 2, carte: 9 })), ['2 scope', '9 carte prese']);
    assert.deepEqual(salti(riga({ scope: 1, carte: 5 }), riga({ scope: 1, carte: 5, punti: 3 })), ['3 punti'], 'pillola nuova in fondo');
    assert.deepEqual(salti(riga({ scope: 2, carte: 9 }), riga({ carte: 9 })), [], 'la pillola che sparisce non fa saltare le altre');
    assert.deepEqual(salti(riga({ carte: 9 }), riga({ carte: 9 })), [], 'niente cambia, niente salta');
  } finally { viaBrowser(); }
});

test('L1: morph tiene le pillole per identità (data-k), anche quando una nuova entra davanti', () => {
  browserFinto();
  try {
    const root = new Elemento('div');
    morph(root, riga({ carte: 5 }));
    const [carte] = root.querySelectorAll('.conta');
    morph(root, riga({ scope: 1, carte: 5 }));
    const [scopa, carte2] = root.querySelectorAll('.conta');
    assert.equal(carte2, carte, 'la pillola delle carte è la stessa di prima');
    assert.notEqual(scopa, carte);
    assert.equal(scopa.getAttribute('data-k'), 'conta-scopa');
    assert.equal(carte2.getAttribute('data-k'), 'conta-carte');
  } finally { viaBrowser(); }
});
