// L'avviso breve (toast, apps/hub/src/avviso.js): entra, resta 4 s, se ne va. Un avviso nuovo che arriva mentre il
// precedente se ne va non deve sparire con lui. Un documento finto e animazioni finte: si decide noi quando finiscono.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { avviso } from '../../apps/hub/src/avviso.js';

function documentoFinto(){
  const animazioni = [];
  let toast = null;
  const elemento = () => ({
    hidden: false, textContent: '', attributi: {}, setAttribute(n, v){ this.attributi[n] = v; },
    animate(keyframes, opts){
      // come il browser: un'animazione annullata non chiama onfinish
      const a = { keyframes, opts, onfinish: null, annullata: false, cancel(){ this.annullata = true; }, finisci(){ if (!this.annullata) this.onfinish?.(); } };
      animazioni.push(a);
      return a;
    },
  });
  Object.assign(globalThis, {
    document: { getElementById: (id) => (id === 'toast' ? toast : null), createElement: elemento, body: { append(el){ toast = el; } }, documentElement: {} },
    getComputedStyle: () => ({ getPropertyValue: (n) => ({ '--dur-base': '200ms', '--dur-rapido': '100ms' })[n] ?? '' }),
  });
  return { animazioni, toast: () => toast };
}
function via(){ for (const k of ['document', 'getComputedStyle']) delete globalThis[k]; }
const entra = (a) => a.keyframes[0].opacity === 0;
const esce = (a) => a.keyframes[0].opacity === 1;

test('avviso: entra, resta 4 s e se ne va; poi è nascosto', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const d = documentoFinto();
  try {
    avviso('Link copiato: mandalo a chi vuoi.');
    const t = d.toast();
    assert.equal(t.hidden, false);
    assert.equal(t.textContent, 'Link copiato: mandalo a chi vuoi.');
    assert.equal(t.attributi.role, 'status');
    assert.ok(d.animazioni.some(entra), 'entra dal basso');
    mock.timers.tick(3999);
    assert.ok(!d.animazioni.some(esce), 'prima dei 4 s resta');
    mock.timers.tick(1);
    const uscita = d.animazioni.find(esce);
    assert.ok(uscita, 'a 4 s se ne va');
    assert.equal(t.hidden, false, 'durante l\'uscita si vede ancora');
    uscita.finisci();
    assert.equal(t.hidden, true);
  } finally { mock.timers.reset(); via(); }
});

test('avviso: uno nuovo durante l\'uscita del precedente resta in vista i suoi 4 s', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const d = documentoFinto();
  try {
    avviso('Primo');
    mock.timers.tick(4000);
    const vecchia = d.animazioni.find(esce);
    assert.ok(vecchia, 'il primo se ne sta andando');
    const prima = d.animazioni.length;
    avviso('Secondo');                     // a metà dell'uscita del primo
    vecchia.finisci();                     // l'uscita del primo arriva in fondo (o è stata fermata)
    const t = d.toast();
    assert.equal(t.textContent, 'Secondo');
    assert.equal(t.hidden, false, 'il secondo non sparisce con l\'uscita del primo');
    assert.ok(d.animazioni.slice(prima).some(entra), 'il secondo entra di nuovo dal basso');
    mock.timers.tick(3999);
    assert.equal(t.hidden, false, 'resta in vista i suoi 4 s');
    mock.timers.tick(1);
    const nuova = d.animazioni.slice(prima).find(esce);
    assert.ok(nuova, 'poi se ne va');
    nuova.finisci();
    assert.equal(t.hidden, true);
  } finally { mock.timers.reset(); via(); }
});

test('avviso: con meno movimento (token a 0) compare e sparisce senza animazioni', () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const d = documentoFinto();
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => '0ms' });
  try {
    avviso('Ora non si può.');
    assert.equal(d.toast().hidden, false);
    mock.timers.tick(4000);
    assert.equal(d.toast().hidden, true);
    assert.equal(d.animazioni.length, 0);
  } finally { mock.timers.reset(); via(); }
});
