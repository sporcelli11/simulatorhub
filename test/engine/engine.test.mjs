import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng, isSeed, newSeed, shuffle } from '../../packages/engine/src/rng.js';
import { cardName, deck40, deck52 } from '../../packages/engine/src/cards.js';
import { createMatch, resolveOptions, seatsAllowed, seatsPhrase, validateGame } from '../../packages/engine/src/match.js';

test('motore: semi validi e sequenza riproducibile', () => {
  const s = newSeed();
  assert.ok(isSeed(s)); assert.notEqual(s, newSeed());
  const a = createRng(s), b = createRng(s);
  assert.deepEqual(Array.from({ length: 20 }, a.next), Array.from({ length: 20 }, b.next));
  const c = createRng(s, a.state());
  assert.equal(c.next(), a.next(), 'riprende dallo stato salvato');
  assert.throws(() => createRng('abc'), TypeError);
});

test('motore: mescolata uniforme abbastanza e senza perdere carte', () => {
  const rng = createRng('00000000000000000000000000000001');
  const first = Array(40).fill(0);
  for (let i = 0; i < 4000; i++){
    const d = shuffle(deck40(), rng);
    assert.equal(new Set(d).size, 40);
    first[deck40().indexOf(d[0])]++;
  }
  for (const n of first) assert.ok(n > 55 && n < 150, `prima carta: ${n} volte su 4000 (attese 100)`);
});

test('motore: mazzi e nomi delle carte', () => {
  assert.equal(deck40().length, 40);
  assert.equal(deck52().length, 52);
  assert.equal(deck52({ copies: 2, jokers: 4 }).length, 108);
  assert.equal(cardName('D10'), 're di denari');
  assert.equal(cardName('B8'), 'fante di bastoni');
  assert.equal(cardName('P12'), 'donna di picche');
  assert.equal(cardName('J1'), 'jolly');
});

test('motore: contratto del gioco, posti e varianti', () => {
  assert.throws(() => validateGame({ id: 'x' }), TypeError);
  assert.ok(seatsAllowed({ players: { min: 2, max: 6 } }, 6));
  assert.ok(!seatsAllowed({ players: { min: 2, max: 6 } }, 7));
  assert.ok(!seatsAllowed({ players: { allowed: [2, 4] } }, 3));
  const g = { options: { a: { default: 1, values: [1, 2] } } };
  assert.deepEqual(resolveOptions(g, {}), { a: 1 });
  assert.deepEqual(resolveOptions(g, { a: 2 }), { a: 2 });
  assert.throws(() => createMatch({ id: 'x', players: { min: 1 }, setup(){}, legal(){}, apply(){}, view(){}, status(){} }, { seats: 1, seed: 'no' }), TypeError);
});

test('motore: quanti giocatori, in parole', () => {
  assert.equal(seatsPhrase({ players: { allowed: [4] } }), 'in 4');
  assert.equal(seatsPhrase({ players: { allowed: [2, 4] } }), 'in 2 o 4');
  assert.equal(seatsPhrase({ players: { allowed: [2, 3, 4] } }), 'in 2, 3 o 4');
  assert.equal(seatsPhrase({ players: { min: 3, max: 20 } }), 'da 3 a 20');
  assert.equal(seatsPhrase({ players: { min: 2, max: 2 } }), 'in 2');
});
