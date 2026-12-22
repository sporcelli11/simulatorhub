// La voce narrante: la coda (packages/narratore/src/narratore.js) e le impostazioni del tavolo, con un orologio finto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creaNarratore, RESPIRO } from '../../packages/narratore/src/narratore.js';
import { audioDelTavolo, unisciAudio, siSente, VOLUME } from '../../packages/narratore/src/impostazioni.js';

/** Un tavolo finto: orologio, e una voce che segna quando comincia e quando finisce ogni battuta. */
function scena({ dura = {}, imp = {} } = {}){
  let ora = 0, n = 0;
  const timer = new Map(), detto = [];
  const s = { voce: true, volume: 90, livello: 'normale', ...imp };
  const orologio = { adesso: () => ora, dopo: (fn, ms) => { timer.set(++n, { fn, at: ora + ms }); return n; }, ferma: (t) => timer.delete(t) };
  const durata = (b) => dura[b] ?? 1000;
  const narr = creaNarratore({ durata, impostazioni: () => s, orologio, suona(b, { fine }){
    const d = { b, da: ora, a: null }; detto.push(d);
    const t = orologio.dopo(() => { d.a = ora; fine(); }, durata(b));
    return { ferma(){ orologio.ferma(t); d.a = ora; d.tagliata = true; } };
  } });
  const passa = (ms) => {
    const fino = ora + ms;
    for (;;){
      const p = [...timer].filter(([, x]) => x.at <= fino).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!p) break;
      timer.delete(p[0]); ora = p[1].at; p[1].fn();
    }
    ora = fino;
  };
  const nette = () => detto.every((d, i) => i === 0 || detto[i - 1].a <= d.da);
  return { narr, passa, detto, s, nette, dette: () => detto.map((d) => d.b) };
}
const a = (chiave, classe = 'segue', altro = {}) => ({ chiave, dice: chiave, classe, ...altro });

test('una voce alla volta: gli annunci si dicono in fila, con un respiro, mai uno sopra l’altro', () => {
  const x = scena();
  x.narr.di([a('uno'), a('due')]); x.passa(5000);
  assert.deepEqual(x.dette(), ['uno', 'due']);
  assert.ok(x.nette()); assert.equal(x.detto[1].da - x.detto[0].a, RESPIRO);
});

test('ogni annuncio si dice una volta sola, e ciò che serve viene prima del resto', () => {
  const x = scena({ imp: { livello: 'tanto' } });
  x.narr.di([a('scherzo', 'gioca', { scade: 9000 }), a('contesto', 'segue', { scade: 9000 }), a('serve', 'serve')]);
  x.passa(100); x.narr.di([a('serve', 'serve')]); x.passa(9000);
  assert.deepEqual(x.dette(), ['serve', 'contesto', 'scherzo']);
});

test('i tre livelli: poco dice solo ciò che serve, tanto dice anche le battute; con la voce spenta non si dice niente', () => {
  const tutti = () => [a('s', 'serve'), a('c', 'segue', { scade: 9000 }), a('g', 'gioca', { scade: 9000 })];
  for (const [livello, atteso] of [['poco', ['s']], ['normale', ['s', 'c']], ['tanto', ['s', 'c', 'g']]]){
    const x = scena({ imp: { livello } }); x.narr.di(tutti()); x.passa(9000); assert.deepEqual(x.dette(), atteso, livello);
  }
  for (const imp of [{ voce: false }, { volume: 0 }]){ const x = scena({ imp }); x.narr.di(tutti()); x.passa(9000); assert.deepEqual(x.dette(), []); }
  // riaccesa, non racconta ciò che è passato
  const x = scena({ imp: { voce: false } }); x.narr.di([a('s', 'serve')]); x.s.voce = true; x.narr.di([a('s', 'serve')]); x.passa(2000); assert.deepEqual(x.dette(), []);
});

test('ciò che è vecchio non si racconta: scade, e il numero nuovo toglie quello di prima', () => {
  const x = scena({ dura: { lunga: 5000 } });
  x.narr.di([a('lunga', 'serve')]); x.passa(100); x.narr.di([a('tardi', 'segue', { scade: 1000 })]); x.passa(9000);
  assert.deepEqual(x.dette(), ['lunga']);
  const y = scena({ dura: { 'n-1': 3000 } });
  y.narr.di([a('n-1', 'serve', { gruppo: 'numero' }), a('fig-1', 'segue', { gruppo: 'numero', scade: 9000 })]); y.passa(1000);
  y.narr.di([a('n-2', 'serve', { gruppo: 'numero' })]); y.passa(9000);
  assert.deepEqual(y.dette(), ['n-1', 'n-2']); assert.ok(y.detto[0].tagliata); assert.ok(y.nette());
});

test('una battuta che non farebbe in tempo a finire non comincia', () => {
  for (const [entro, atteso] of [[2100, ['n']], [2200, ['n', 'figura']]]){
    const x = scena(); x.narr.di([a('n', 'serve', { gruppo: 'g' }), a('figura', 'segue', { gruppo: 'g', scade: 9000, entro })]); x.passa(9000);
    assert.deepEqual(x.dette(), atteso, String(entro));
  }
});

test('ciò che serve taglia una battuta, ma non un altro annuncio che serve', () => {
  const x = scena({ dura: { b: 3000, s: 3000 }, imp: { livello: 'tanto' } });
  x.narr.di([a('b', 'gioca')]); x.passa(500); x.narr.di([a('s', 'serve')]); x.passa(500); x.narr.di([a('t', 'serve')]); x.passa(9000);
  assert.deepEqual(x.dette(), ['b', 's', 't']); assert.ok(x.detto[0].tagliata); assert.ok(!x.detto[1].tagliata); assert.ok(x.nette());
});

test('l’attesa (tra) ritarda l’annuncio, zitto() svuota tutto, e un suono che non parte non ferma la coda', () => {
  const x = scena(); x.narr.di([a('dopo', 'serve', { tra: 250 })]); x.passa(249); assert.equal(x.detto.length, 0); x.passa(1); assert.equal(x.detto[0].da, 250);
  x.narr.di([a('altro', 'serve')]); x.narr.zitto(); x.passa(9000); assert.deepEqual(x.dette(), ['dopo']); assert.equal(x.narr.inCoda(), 0);
  let prove = 0; const orologio = { adesso: () => 0, dopo: (fn) => { queueMicrotask(fn); return 1; }, ferma(){} };
  const muto = creaNarratore({ suona: () => { prove++; return null; }, orologio });
  muto.di([a('x', 'serve'), a('y', 'serve')]);
  return new Promise((ok) => setTimeout(() => { assert.equal(prove, 2); ok(); }, 5));
});

test('impostazioni: voce e livello gioco per gioco, volumi per il tavolo; i valori sbagliati si rifiutano', () => {
  assert.deepEqual(audioDelTavolo(null, 'tombola'), { voce: true, livello: 'normale', volume: VOLUME.voce, effetti: VOLUME.effetti, stile: 'casa' });
  let x = unisciAudio(null, { voce: false }, 'scopa');
  x = unisciAudio(x, { volume: 60, effetti: 0 }, 'tombola'); x = unisciAudio(x, { livello: 'tanto' }, 'tombola');
  assert.equal(audioDelTavolo(x, 'scopa').voce, false); assert.equal(audioDelTavolo(x, 'tombola').voce, true);
  assert.equal(audioDelTavolo(x, 'tombola').livello, 'tanto'); assert.equal(audioDelTavolo(x, 'scopa').livello, 'normale');
  assert.equal(audioDelTavolo(x, 'scopa').volume, 60); assert.equal(audioDelTavolo(x, 'scopa').effetti, 0);
  for (const male of [null, [], 'x', { volume: 101 }, { volume: 50.5 }, { effetti: '3' }, { voce: 'si' }, { livello: 'urla' }, { stile: 'boh' }, { giochi: 1 }, { giochi: { '__proto__x!': {} } }, { giochi: { scopa: { voce: 1 } } }])
    assert.equal(unisciAudio(null, male, 'scopa'), null, JSON.stringify(male));
  assert.equal(unisciAudio(null, { voce: true }, null), null, 'senza un gioco non si sa di quale voce si parla');
  assert.ok(siSente('serve', 'poco') && !siSente('segue', 'poco') && siSente('gioca', 'tanto'));
});
