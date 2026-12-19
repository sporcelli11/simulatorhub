import test from 'node:test';
import assert from 'node:assert/strict';
import { SMORFIE, figuraDi, inLettere, EFFETTI } from '../../games/tombola/smorfie.js';
import { FIGURE, figuraSVG } from '../../games/tombola/figure-smorfia.js';
import tombola from '../../games/tombola/rules.js';

test('smorfie: ogni Smorfia ha i 90 numeri, e ogni figura citata è disegnata', () => {
  for (const [nome, voci] of Object.entries(SMORFIE)){
    assert.equal(voci.length, 91, `${nome}: posto 0 vuoto più 90 numeri`);
    assert.equal(voci[0], null);
    for (let n = 1; n <= 90; n++){
      const v = voci[n];
      if (v === null) continue;
      assert.equal(v.length, 3, `${nome} ${n}`);
      assert.ok(v[0] && v[1], `${nome} ${n}: nome nel dialetto e in italiano`);
      if (v[2]) assert.ok(FIGURE[v[2]], `${nome} ${n}: la figura «${v[2]}» esiste`);
    }
  }
});

test('smorfie: la Smorfia di famiglia lascia fuori le figure da adulti e il denaro', () => {
  const vietate = /impiccat|accis|sparat|scemo|pazz|femmen|culo|piscia\b|denar|soldi|monet/i;
  for (const [nome, voci] of Object.entries(SMORFIE)){
    for (let n = 1; n <= 90; n++){
      const v = voci[n];
      if (v) assert.doesNotMatch(`${v[0]} ${v[1]}`, vietate, `${nome} ${n}`);
    }
  }
  assert.equal(figuraDi('napoletana', 46), null);
  assert.equal(figuraDi('numeri', 15), null, 'con «Solo il numero» nessun nome');
  assert.deepEqual(figuraDi('napoletana', 90), { dial: '’A paura', it: 'la paura', fig: 'paura' });
});

test('smorfie: i numeri in lettere', () => {
  const attesi = { 1: 'Uno', 8: 'Otto', 17: 'Diciassette', 20: 'Venti', 21: 'Ventuno', 23: 'Ventitré', 28: 'Ventotto',
    33: 'Trentatré', 48: 'Quarantotto', 71: 'Settantuno', 88: 'Ottantotto', 90: 'Novanta' };
  for (const [n, s] of Object.entries(attesi)) assert.equal(inLettere(Number(n)), s);
});

test('smorfie: ogni disegno è un SVG da 100 per 100 senza script né collegamenti', () => {
  for (const k of Object.keys(FIGURE)){
    const s = figuraSVG(k);
    assert.match(s, /^<svg class="tb-fig-disegno" viewBox="0 0 100 100"/);
    assert.doesNotMatch(s, /<script|href|on\w+=/i, k);
  }
  assert.equal(figuraSVG('nessuna'), '');
  for (const n of Object.keys(EFFETTI)) assert.ok(Number(n) >= 1 && Number(n) <= 90);
});

test('smorfie: la scelta della Smorfia è un\'opzione del tavolo, non una regola', () => {
  const o = tombola.options.smorfia;
  assert.equal(o.default, 'napoletana');
  assert.deepEqual(o.values, ['napoletana', 'siciliana', 'numeri']);
  assert.equal(o.regola, false);
});
