import test from 'node:test';
import assert from 'node:assert/strict';
import tombola, { makeSeries, PRIZES, cardHits } from '../../games/tombola/rules.js';
import { createMatch, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const colOf = (n) => (n === 90 ? 8 : Math.floor(n / 10));

test('tombola: ogni serie di sei cartelle è valida e contiene i 90 numeri una volta', () => {
  for (let k = 1; k <= 300; k++){
    const series = makeSeries(createRng(seedOf(k)));
    assert.equal(series.length, 6);
    const all = series.flat(2).filter(Boolean);
    assert.equal(all.length, 90); assert.equal(new Set(all).size, 90);
    for (const card of series){
      assert.equal(card.length, 3);
      for (const row of card){ assert.equal(row.length, 9); assert.equal(row.filter(Boolean).length, 5, 'cinque numeri per riga'); }
      for (let c = 0; c < 9; c++){
        const col = card.map((r) => r[c]).filter(Boolean);
        assert.ok(col.length >= 1, 'nessuna colonna vuota');
        assert.deepEqual(col, col.slice().sort((a, b) => a - b), 'colonna in ordine crescente');
        for (const n of col) assert.equal(colOf(n), c, `il ${n} è nella colonna giusta`);
      }
    }
  }
});

test('tombola: solo il banco estrae; la vista del tavolo non contiene cartelle né i numeri futuri', () => {
  const m = createMatch(tombola, { seats: 4, seed: seedOf(7) });
  assert.deepEqual(m.legal(1), []);
  assert.throws(() => m.act(1, { type: 'estrai' }), RuleError);
  m.act(0, { type: 'estrai' });
  const tv = m.view(null);
  assert.equal(tv.cards, undefined); assert.equal(tv.bag, undefined);
  assert.equal(tv.drawn.length, 1); assert.equal(tv.left, 89);
  assert.equal(m.view(2).cards.length, 2);
  assert.equal(m.view(2).bag, undefined);
});

test('tombola: premi nell’ordine, uno per estrazione, fatti con l’ultimo numero uscito', () => {
  for (let k = 1; k <= 60; k++){
    const m = createMatch(tombola, { seats: 2 + (k % 9), seed: seedOf(k), options: { cartelle: [1, 2, 3, 4, 6][k % 5] } });
    let prev = 0;
    while (!m.status().over){
      m.act(0, { type: 'estrai' });
      const now = m.state().prizes.length;
      assert.ok(now - prev <= 1, 'al massimo un premio per numero');
      prev = now;
    }
    const s = m.state();
    assert.deepEqual(s.prizes.map((p) => p.prize), PRIZES, 'ambo, terno, quaterna, cinquina, tombola');
    const need = { ambo: 2, terno: 3, quaterna: 4, cinquina: 5 };
    for (const p of s.prizes){
      const drawn = new Set(s.bag.slice(0, p.draw));
      assert.equal(s.bag[p.draw - 1], p.number);
      for (const w of p.winners){
        const card = s.cards[w.seat][w.card];
        if (p.prize === 'tombola') assert.equal(cardHits(card, drawn), 15);
        else assert.ok(card.some((row) => row.includes(p.number) && row.filter((n) => n && drawn.has(n)).length >= need[p.prize]));
      }
    }
    assert.ok(m.status().result.winners.length >= 1);
    assert.throws(() => m.act(0, { type: 'estrai' }), RuleError);
  }
});

test('tombola: con il tombolino si continua e vince un’altra cartella', () => {
  const m = createMatch(tombola, { seats: 5, seed: seedOf(3), options: { tombolino: true } });
  while (!m.status().over) m.act(0, { type: 'estrai' });
  const prizes = m.state().prizes;
  assert.equal(prizes.at(-1).prize, 'tombolino');
  const first = prizes.find((p) => p.prize === 'tombola').winners;
  for (const w of prizes.at(-1).winners) assert.ok(!first.some((f) => f.seat === w.seat && f.card === w.card));
});

test('tombola: trenta giocatori con sei cartelle', () => {
  const m = createMatch(tombola, { seats: 30, seed: seedOf(11), options: { cartelle: 6 } });
  assert.equal(m.state().cards.flat().length, 180);
  assert.equal(m.view(null).missing.length, 30);
});
