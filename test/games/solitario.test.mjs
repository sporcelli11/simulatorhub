import test from 'node:test';
import assert from 'node:assert/strict';
import solitario, { vaSuColonna, vaSuBase, rossa } from '../../games/solitario/rules.js';
import { createMatch, RuleError } from '../../packages/engine/src/match.js';
import { deck52 } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const col = (giu, su) => ({ giu, su });
/** Uno stato costruito a mano: le colonne che mancano sono vuote. */
function stato({ cols = [], tallone = [], pozzo = [], basi = {}, gira = 1, passaggi = 0, passaggio = 1 } = {}){
  const c = Array.from({ length: 7 }, (_, i) => cols[i] || col([], []));
  return { n: 1, options: { gira, passaggi }, phase: 'play', cols: c, tallone, pozzo, basi: Object.fromEntries(['H', 'Q', 'F', 'P'].map((x) => [x, Array.from({ length: basi[x] || 0 }, (_, i) => `${x}${i + 1}`)])),
    passaggio, mosse: 0, vinta: false, chiusa: false };
}
const ha = (s, mossa) => solitario.legal(s, 0).some((m) => JSON.stringify(m) === JSON.stringify(mossa));

test('solitario: sette colonne da 1 a 7 carte con l’ultima scoperta, 24 carte nel tallone', () => {
  const s = createMatch(solitario, { seats: 1, seed: SEED }).state();
  assert.deepEqual(s.cols.map((c) => c.giu.length), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(s.cols.map((c) => c.su.length), Array(7).fill(1));
  assert.equal(s.tallone.length, 24);
  const tutte = [...s.tallone, ...s.cols.flatMap((c) => [...c.giu, ...c.su])];
  assert.deepEqual(tutte.slice().sort(), deck52().sort(), 'nessuna carta doppia o mancante');
});

test('solitario: si gioca da soli, e le varianti non previste sono rifiutate', () => {
  assert.throws(() => createMatch(solitario, { seats: 2, seed: SEED }), RuleError);
  assert.throws(() => createMatch(solitario, { seats: 1, seed: SEED, options: { gira: 2 } }), RuleError);
  assert.throws(() => createMatch(solitario, { seats: 1, seed: SEED, options: { passaggi: 1 } }), RuleError);
});

test('solitario: nelle colonne si scende di uno alternando rosso e nero; in una colonna vuota solo un re', () => {
  assert.ok(rossa('H5') && rossa('Q5') && !rossa('F5') && !rossa('P5'));
  assert.ok(vaSuColonna('H5', col([], ['P6'])));
  assert.ok(!vaSuColonna('Q5', col([], ['H6'])), 'rosso su rosso no');
  assert.ok(!vaSuColonna('H4', col([], ['P6'])), 'serve il valore subito sotto');
  assert.ok(!vaSuColonna('H7', col([], ['P6'])), 'non si sale');
  assert.ok(vaSuColonna('F13', col([], [])));
  assert.ok(!vaSuColonna('F12', col([], [])));
  assert.ok(!vaSuColonna('H13', col([], ['P1'])), 'niente sopra un asso');
});

test('solitario: le basi salgono dall’asso al re, seme per seme', () => {
  const basi = { H: 0, Q: 3, F: 12, P: 13 };
  assert.ok(vaSuBase('H1', basi) && !vaSuBase('H2', basi));
  assert.ok(vaSuBase('Q4', basi) && !vaSuBase('Q5', basi) && !vaSuBase('Q3', basi));
  assert.ok(vaSuBase('F13', basi));
  assert.ok(!vaSuBase('P13', basi));
});

test('solitario: la vista non mostra le carte coperte né il tallone, al giocatore e al tavolo', () => {
  const m = createMatch(solitario, { seats: 1, seed: SEED });
  m.act(0, { type: 'gira' });
  const s = m.state();
  const nascoste = [...s.tallone, ...s.cols.flatMap((c) => c.giu)];
  assert.equal(nascoste.length, 23 + 21);
  for (const seat of [0, null]){
    const testo = JSON.stringify(m.view(seat));
    for (const c of nascoste) assert.ok(!new RegExp(`"${c}"`).test(testo), `la carta coperta ${c} è nella vista di ${seat}`);
  }
  assert.equal(m.view(0).nelTallone, 23);
  assert.deepEqual(m.view(null).cols.map((c) => c.giu), [0, 1, 2, 3, 4, 5, 6]);
});

test('solitario: girando una carta o tre, si gioca solo l’ultima girata', () => {
  let s = stato({ tallone: ['H5', 'P9', 'Q1', 'F7'], gira: 3 });
  s = solitario.apply(s, 0, { type: 'gira' });
  assert.deepEqual(s.pozzo, ['H5', 'P9', 'Q1']);
  assert.ok(ha(s, { type: 'sposta', da: 'pozzo', a: 'base', n: 1 }), 'l’asso in cima va alla base');
  s = solitario.apply(s, 0, { type: 'sposta', da: 'pozzo', a: 'base', n: 1 });
  assert.deepEqual(s.pozzo, ['H5', 'P9']);
  assert.deepEqual(s.basi.Q, ['Q1']);
  s = solitario.apply(s, 0, { type: 'gira' });
  assert.deepEqual(s.pozzo, ['H5', 'P9', 'F7'], 'restano meno di tre carte: si girano quelle');
  let u = solitario.apply(stato({ tallone: ['H5', 'P9'] }), 0, { type: 'gira' });
  assert.deepEqual(u.pozzo, ['H5']); assert.deepEqual(u.tallone, ['P9']);
});

test('solitario: finito il tallone il pozzo si rigira nello stesso ordine', () => {
  let s = stato({ cols: [col([], ['P6'])], tallone: ['H9', 'Q9', 'H5'] });
  for (let k = 0; k < 3; k++) s = solitario.apply(s, 0, { type: 'gira' });
  assert.deepEqual(s.pozzo, ['H9', 'Q9', 'H5']);
  s = solitario.apply(s, 0, { type: 'gira' });
  assert.deepEqual(s.tallone, ['H9', 'Q9', 'H5']); assert.deepEqual(s.pozzo, []); assert.equal(s.passaggio, 2);
});

test('solitario: con tre passaggi, dopo il terzo non si rigira più', () => {
  let s = stato({ cols: [col([], ['P6']), col([], ['H5'])], tallone: ['H9'], passaggi: 3 });
  for (let k = 0; k < 5; k++) s = solitario.apply(s, 0, { type: 'gira' });      // gira, rigira, gira, rigira, gira
  assert.equal(s.passaggio, 3); assert.deepEqual(s.pozzo, ['H9']);
  assert.ok(!ha(s, { type: 'gira' }));
  assert.equal(solitario.view(s, 0).rigira, false);
  assert.throws(() => solitario.apply(s, 0, { type: 'gira' }), RuleError);
  assert.equal(s.phase, 'play', 'c’è ancora una mossa: il cinque sul sei');
});

test('solitario: una fila si sposta intera o in parte, e la carta coperta sotto si scopre', () => {
  let s = stato({ cols: [col(['Q2', 'F9'], ['P8', 'H7', 'F6']), col([], ['Q9']), col([], ['Q7'])], tallone: ['H2'] });
  assert.ok(ha(s, { type: 'sposta', da: 'c0', a: 'c1', n: 3 }));
  assert.ok(ha(s, { type: 'sposta', da: 'c0', a: 'c2', n: 1 }));
  assert.ok(!ha(s, { type: 'sposta', da: 'c0', a: 'c1', n: 2 }));
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'c1', n: 2 }), RuleError);
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'c1', n: 4 }), RuleError, 'le carte coperte non si muovono');
  s = solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'c1', n: 3 });
  assert.deepEqual(s.cols[1].su, ['Q9', 'P8', 'H7', 'F6']);
  assert.deepEqual(s.cols[0], { giu: ['Q2'], su: ['F9'] });
});

test('solitario: in una colonna vuota va solo un re, anche con la sua fila', () => {
  const s = stato({ cols: [col(['H2'], ['P13', 'H12']), col([], ['F12']), col([], [])], tallone: ['H3'] });
  assert.ok(ha(s, { type: 'sposta', da: 'c0', a: 'c2', n: 2 }));
  assert.ok(!ha(s, { type: 'sposta', da: 'c1', a: 'c2', n: 1 }));
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'c1', a: 'c2', n: 1 }), /solo un re/);
  const u = solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'c2', n: 2 });
  assert.deepEqual(u.cols[2].su, ['P13', 'H12']); assert.deepEqual(u.cols[0].su, ['H2']);
});

test('solitario: la carta in cima a una base può tornare su una colonna', () => {
  let s = stato({ cols: [col([], ['P4'])], basi: { H: 3 }, tallone: ['F9'] });
  assert.ok(ha(s, { type: 'sposta', da: 'bH', a: 'c0', n: 1 }));
  s = solitario.apply(s, 0, { type: 'sposta', da: 'bH', a: 'c0', n: 1 });
  assert.deepEqual(s.basi.H, ['H1', 'H2']); assert.deepEqual(s.cols[0].su, ['P4', 'H3']);
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'bQ', a: 'c0', n: 1 }), RuleError, 'base vuota');
});

test('solitario: alla base va una carta sola, quella in cima', () => {
  const s = stato({ cols: [col([], ['P3', 'H2'])], basi: { H: 1, P: 2 }, tallone: ['F9'] });
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'base', n: 2 }), RuleError);
  const u = solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'base', n: 1 });
  assert.deepEqual(u.basi.H, ['H1', 'H2']);
});

test('solitario: riesce quando tutte le carte sono sulle basi', () => {
  let s = stato({ cols: [col([], ['P13'])], basi: { H: 13, Q: 13, F: 13, P: 12 } });
  assert.equal(solitario.status(s).over, false);
  s = solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'base', n: 1 });
  const st = solitario.status(s);
  assert.equal(st.over, true);
  assert.deepEqual(st.result.winners, [0]); assert.equal(st.result.riuscito, true); assert.deepEqual(st.result.points, [52]);
  assert.deepEqual(solitario.legal(s, 0), []);
});

test('solitario: chi chiude non ha vinto; senza più mosse si chiude da solo', () => {
  const m = createMatch(solitario, { seats: 1, seed: SEED });
  m.act(0, { type: 'chiudi' });
  assert.equal(m.status().over, true);
  assert.deepEqual(m.status().result.winners, []); assert.equal(m.status().result.riuscito, false);
  // un passaggio rimasto, una carta che non va da nessuna parte: dopo averla girata non c'è più niente da fare
  let s = stato({ cols: [col([], ['P6'])], tallone: ['H9'], passaggi: 3, passaggio: 3 });
  s = solitario.apply(s, 0, { type: 'gira' });
  assert.equal(s.phase, 'over'); assert.equal(s.vinta, false); assert.equal(s.chiusa, false);
});

test('solitario: solo il posto 0 muove', () => {
  const m = createMatch(solitario, { seats: 1, seed: SEED });
  assert.deepEqual(solitario.legal(m.state(), 1), []);
  assert.throws(() => solitario.apply(m.state(), 1, { type: 'gira' }), RuleError);
});

test('solitario: cento partite giocate alla buona finiscono tutte, senza carte perse', () => {
  let riuscite = 0;
  for (let k = 0; k < 100; k++){
    const seed = k.toString(16).padStart(32, '0');
    const m = createMatch(solitario, { seats: 1, seed, options: { passaggi: 3, gira: k % 2 ? 3 : 1 } });
    let guard = 0;
    while (!m.status().over){
      const s = m.state(), legal = m.legal(0);
      // prima le basi, poi il pozzo sulle colonne, poi le file che scoprono una carta o liberano una colonna, poi il tallone
      const mossa = legal.find((x) => x.a === 'base')
        || legal.find((x) => x.da === 'pozzo')
        || legal.find((x) => x.type === 'sposta' && x.da[0] === 'c' && x.n === s.cols[Number(x.da.slice(1))].su.length && s.cols[Number(x.da.slice(1))].giu.length)
        || legal.find((x) => x.type === 'gira') || { type: 'chiudi' };
      m.act(0, mossa);
      const t = m.state();
      const n = t.tallone.length + t.pozzo.length + Object.values(t.basi).reduce((a, b) => a + b.length, 0) + t.cols.reduce((a, c) => a + c.giu.length + c.su.length, 0);
      assert.equal(n, 52);
      assert.ok(++guard < 2000, 'la partita non finisce');
    }
    if (m.status().result.riuscito) riuscite++;
  }
  assert.ok(riuscite >= 1, 'almeno una riesce');
});
