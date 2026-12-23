import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng, isSeed, newSeed, shuffle } from '../../packages/engine/src/rng.js';
import { cardName, deck40, deck52 } from '../../packages/engine/src/cards.js';
import { createMatch, replay, formaLibera, resolveOptions, seatsAllowed, seatsPhrase, validateGame, RuleError } from '../../packages/engine/src/match.js';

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

// ---- mosse con testo libero (contratto `libere`) ----
/** Un gioco finto: «scrivi» porta un testo, «lista» fino a tre testi; «passa» è una mossa normale. */
const LIBERO = {
  id: 'libero', players: { min: 1, max: 2 },
  libere: { scrivi: { campo: 'testo', max: 5 }, lista: { campo: 'voci', max: 3, voci: 3 } },
  setup: () => ({ testi: [], fine: false }),
  legal: (s) => (s.fine ? [] : [{ type: 'passa' }, { type: 'scrivi', testo: '' }]),
  apply(s, seat, a){
    if (a.type === 'passa') return { ...s, fine: true };
    if (a.type === 'scrivi'){ if (a.testo === 'no') throw new RuleError('Questa parola no.'); return { ...s, testi: [...s.testi, a.testo] }; }
    if (a.type === 'lista') return { ...s, testi: [...s.testi, ...a.voci] };
    throw new RuleError('Mossa sconosciuta.');
  },
  view: (s) => ({ testi: s.testi }),
  status: (s) => ({ over: s.fine, turn: null }),
};

test('motore: una mossa con testo libero passa se ha la forma giusta, poi decide apply; il rigioco la rifà', () => {
  const SEED = '0123456789abcdef0123456789abcdef';
  const m = createMatch(LIBERO, { seats: 1, seed: SEED });
  m.act(0, { type: 'scrivi', testo: 'ciao' });           // non è in legal così com'è: passa per la forma
  m.act(0, { type: 'scrivi', testo: '' });               // la mossa d'esempio di legal vale così com'è
  m.act(0, { type: 'lista', voci: ['a', 'bb', 'ccc'] });
  m.act(0, { type: 'lista', voci: [] });
  assert.deepEqual(m.state().testi, ['ciao', '', 'a', 'bb', 'ccc']);
  const forma = (a) => assert.throws(() => m.act(0, a), (e) => e instanceof RuleError && e.code === 'testo' && e.message === 'Questo testo non si può inviare.', JSON.stringify(a));
  forma({ type: 'scrivi', testo: 'troppo' });            // più lungo di max
  forma({ type: 'scrivi', testo: 5 });                   // non è un testo
  forma({ type: 'scrivi', testo: ['a'] });
  forma({ type: 'scrivi', testo: { toString: () => 'a' } });
  forma({ type: 'scrivi' });                             // manca il campo
  forma({ type: 'scrivi', testo: 'a', altro: 1 });       // un campo in più
  forma({ type: 'scrivi', testo: 'a\nb' });              // caratteri di controllo
  forma({ type: 'scrivi', testo: 'a\u0000' });
  forma({ type: 'scrivi', testo: 'a ' });
  forma({ type: 'lista', voci: 'abc' });                 // serve una lista
  forma({ type: 'lista', voci: ['a', 'b', 'c', 'd'] });  // troppe voci
  forma({ type: 'lista', voci: ['a', 'bbbb'] });         // una voce troppo lunga
  forma({ type: 'lista', voci: ['a', 1] });
  // la forma è giusta ma le regole dicono no: il motivo è quello di apply
  assert.throws(() => m.act(0, { type: 'scrivi', testo: 'no' }), (e) => e instanceof RuleError && e.message === 'Questa parola no.');
  assert.deepEqual(m.state().testi, ['ciao', '', 'a', 'bb', 'ccc'], 'una mossa rifiutata non cambia niente');
  assert.equal(m.log().length, 4);
  // le mosse normali dello stesso gioco restano come prima: solo quelle elencate
  assert.throws(() => m.act(0, { type: 'passa', testo: 'x' }), (e) => e.message === 'Non puoi fare questa mossa in questo momento.');
  m.act(0, { type: 'passa' });
  assert.throws(() => m.act(0, { type: 'scrivi', testo: 'a' }), (e) => e.code === 'finita');
  const r = replay(LIBERO, { seats: 1, seed: SEED, log: m.log() });
  assert.deepEqual(r.state(), m.state());
  assert.equal(JSON.stringify(m.snapshot()), JSON.stringify(JSON.parse(JSON.stringify(m.snapshot()))), 'lo stato resta JSON');
});

test('motore: senza `libere` niente cambia; un tipo ereditato (constructor, toString) non è una mossa libera', () => {
  const SEED = '0123456789abcdef0123456789abcdef';
  const senza = { ...LIBERO, libere: undefined };
  const a = createMatch(senza, { seats: 1, seed: SEED });
  assert.throws(() => a.act(0, { type: 'scrivi', testo: 'ciao' }), (e) => e.message === 'Non puoi fare questa mossa in questo momento.');
  a.act(0, { type: 'scrivi', testo: '' });
  const b = createMatch(LIBERO, { seats: 1, seed: SEED });
  for (const type of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) assert.throws(() => b.act(0, { type, testo: 'a' }), (e) => e instanceof RuleError && e.code !== 'testo', type);
  assert.throws(() => b.act(0, null), RuleError);
  assert.throws(() => b.act(0, 'scrivi'), RuleError);
  assert.equal(formaLibera({ type: 'scrivi', testo: 'a' }, { campo: 'testo', max: 0 }), false);
  assert.equal(formaLibera({ type: 'scrivi', testo: 'a' }, null), false);
  assert.equal(formaLibera(['scrivi', 'a'], { campo: 'testo', max: 5 }), false);
});
