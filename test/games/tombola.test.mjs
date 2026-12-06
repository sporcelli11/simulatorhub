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

// Variante `stessaRiga` (varianti-regionali.md §2.10 e §4.1 n. 11; Wikipedia): «No» vuol dire che la riga di una
// cartella che ha preso un premio non vale per il premio subito dopo; vale di nuovo per quello dopo ancora.
test('tombola stessaRiga: di base tutti i premi sulla stessa riga; con «No» il premio dopo va su un’altra riga', () => {
  assert.equal(tombola.options.stessaRiga.default, true);
  const pad = (nums) => [...nums, 0, 0, 0, 0];
  const cards = [[[pad([1, 10, 20, 30, 40]), pad([2, 11, 21, 31, 41]), pad([3, 12, 22, 32, 42])]],
    [[pad([50, 60, 70, 80, 90]), pad([51, 61, 71, 81, 89]), pad([52, 62, 72, 82, 88])]]];
  const first = [1, 10, 20, 2, 11, 21, 30, 40, 31, 41];
  const bag = [...first, ...Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => !first.includes(n))];
  const play = (stessaRiga, draws) => {
    let s = tombola.setup({ seats: 2, options: { cartelle: 1, tombolino: false, stessaRiga }, rng: createRng(seedOf(1)) });
    s = { ...s, cards, bag };
    for (let i = 0; i < draws; i++) s = tombola.apply(s, 0, { type: 'estrai' });
    return s.prizes.map((p) => `${p.prize}@${p.number}:${p.winners.map((w) => w.row).join()}`);
  };
  assert.deepEqual(play(true, 10), ['ambo@10:0', 'terno@20:0', 'quaterna@30:0', 'cinquina@40:0']);
  // ambo sulla prima riga: il terno no (il 20 non basta), lo fa la seconda con il 21; la quaterna torna sulla prima
  // (Wikipedia: «può comunque fare quaterna sempre sulla prima riga»); la cinquina allora non può stare sulla prima
  assert.deepEqual(play(false, 10), ['ambo@10:0', 'terno@21:1', 'quaterna@30:0', 'cinquina@41:1']);
  // la tombola è di tutta la cartella: arriva lo stesso
  let s = tombola.setup({ seats: 2, options: { cartelle: 1, tombolino: false, stessaRiga: false }, rng: createRng(seedOf(1)) });
  s = { ...s, cards, bag };
  while (s.phase === 'play') s = tombola.apply(s, 0, { type: 'estrai' });
  assert.equal(s.prizes.at(-1).prize, 'tombola');
  // la TV non vede le cartelle anche con la variante; la riga dei premi è pubblica
  const tv = tombola.view(s, null);
  assert.equal(tv.cards, undefined);
  assert.deepEqual(tombola.view(s, 1).cards, cards[1], 'il posto 1 vede solo la sua cartella');
  assert.ok(!JSON.stringify(tombola.view(s, 1)).includes('[3,12,22'), 'non la riga del posto 0 che non ha fatto premi');
});

test('tombola stessaRiga: partite intere con «No» — ogni premio rispetta la riga del premio prima', () => {
  for (let k = 1; k <= 40; k++){
    const m = createMatch(tombola, { seats: 2 + (k % 7), seed: seedOf(k + 100), options: { cartelle: [1, 2, 3, 6][k % 4], stessaRiga: false } });
    while (!m.status().over) m.act(0, { type: 'estrai' });
    const prizes = m.state().prizes;
    assert.deepEqual(prizes.map((p) => p.prize), PRIZES);
    for (let i = 1; i < 4; i++){
      const prev = new Set(prizes[i - 1].winners.map((w) => `${w.seat}:${w.card}:${w.row}`));
      for (const w of prizes[i].winners) assert.ok(!prev.has(`${w.seat}:${w.card}:${w.row}`), `${prizes[i].prize} sulla riga del premio prima`);
    }
  }
});
