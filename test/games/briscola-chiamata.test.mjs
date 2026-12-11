import test from 'node:test';
import assert from 'node:assert/strict';
import chiamata, { ASTA, scaglione, puntiPartita, chiamateValide } from '../../games/briscola-chiamata/rules.js';
import { chooseMove } from '../../games/briscola-chiamata/bot.js';
import { createMatch, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40 } from '../../packages/engine/src/cards.js';
import { cardPoints } from '../../games/briscola/rules.js';

const SEED = '0123456789abcdef0123456789abcdef';
const nuova = (options) => createMatch(chiamata, { seats: 5, seed: SEED, options });
const chiMuove = (m) => m.status().turn ?? 0;
/** Asta corta: il primo chiama `rank`, gli altri passano; poi sceglie il seme. */
function finoAlGioco(m, rank = 1, suit = 'D'){
  const primo = m.status().turn;
  m.act(primo, { type: 'chiama', rank });
  for (let k = 0; k < 4; k++) m.act(m.status().turn, { type: 'passo' });
  m.act(primo, { type: 'seme', suit });
  return primo;
}
function finoAllaFine(m, scegli = (legal) => legal[0]){
  let guard = 0;
  while (m.status().turn != null && m.state().phase === 'play'){ const s = chiMuove(m); m.act(s, scegli(m.legal(s), s)); assert.ok(++guard < 100); }
}

test('briscola chiamata: 5 giocatori, 8 carte a testa, nessun mazzo; parla per primo chi sta dopo il mazziere', () => {
  const s = nuova().state();
  assert.deepEqual(s.hands.map((h) => h.length), [8, 8, 8, 8, 8]);
  assert.deepEqual(s.hands.flat().sort(), deck40().sort());
  assert.equal(s.phase, 'asta'); assert.equal(s.dealer, 4); assert.equal(s.turn, 0);
  for (const n of [2, 3, 4, 6]) assert.throws(() => createMatch(chiamata, { seats: n, seed: SEED }), RuleError);
});

test('briscola chiamata: nell’asta si scende, asso la chiamata più debole e due la più forte', () => {
  assert.deepEqual(ASTA, [1, 3, 10, 9, 8, 7, 6, 5, 4, 2]);
  assert.deepEqual(chiamateValide(null).map((a) => a.rank), ASTA);
  assert.deepEqual(chiamateValide({ rank: 9, punti: 61 }).map((a) => a.rank), [8, 7, 6, 5, 4, 2]);
  const dopoDue = chiamateValide({ rank: 2, punti: 61 });
  assert.deepEqual(dopoDue[0], { type: 'chiama', rank: 2, punti: 62 });
  assert.equal(dopoDue.at(-1).punti, 120); assert.ok(dopoDue.every((a) => a.rank === 2));
  const m = nuova();
  m.act(0, { type: 'chiama', rank: 10 });
  assert.throws(() => m.act(1, { type: 'chiama', rank: 3 }), /più bassa/);
  assert.throws(() => m.act(1, { type: 'chiama', rank: 10 }), RuleError);
  assert.throws(() => m.act(2, { type: 'chiama', rank: 9 }), RuleError, 'fuori turno');
  m.act(1, { type: 'chiama', rank: 9 });
  assert.deepEqual(m.view(null).asta.offerta, { seat: 1, rank: 9, punti: 61 });
});

test('briscola chiamata: chi passa è fuori; l’asta finisce quando resta uno solo', () => {
  const m = nuova();
  m.act(0, { type: 'chiama', rank: 1 });
  m.act(1, { type: 'passo' });
  m.act(2, { type: 'chiama', rank: 3 });
  m.act(3, { type: 'passo' }); m.act(4, { type: 'passo' });
  assert.equal(m.status().turn, 0, 'il posto 1 ha passato: tocca di nuovo al posto 0');
  m.act(0, { type: 'chiama', rank: 10 });
  assert.equal(m.status().turn, 2, 'chi ha passato non parla più');
  m.act(2, { type: 'passo' });
  const s = m.state();
  assert.equal(s.phase, 'seme'); assert.equal(s.chiamante, 0); assert.equal(s.rank, 10); assert.equal(s.obiettivo, 61);
  assert.deepEqual(m.legal(0).map((a) => a.suit), ['D', 'C', 'S', 'B']);
  assert.deepEqual(m.legal(1), []);
});

test('briscola chiamata: dopo il due si sale con i punti promessi', () => {
  const m = nuova();
  m.act(0, { type: 'chiama', rank: 2 });
  assert.throws(() => m.act(1, { type: 'chiama', rank: 4 }), /ancora il due/);
  assert.throws(() => m.act(1, { type: 'chiama', rank: 2 }), RuleError, 'servono più punti');
  assert.throws(() => m.act(1, { type: 'chiama', rank: 2, punti: 61 }), RuleError);
  m.act(1, { type: 'chiama', rank: 2, punti: 62 });
  m.act(2, { type: 'chiama', rank: 2, punti: 75 });
  for (const seat of [3, 4, 0, 1]) m.act(seat, { type: 'passo' });
  assert.equal(m.state().chiamante, 2); assert.equal(m.state().obiettivo, 75);
});

test('briscola chiamata: se passano tutti, lo stesso mazziere ridà le carte e la smazzata non conta', () => {
  const m = nuova();
  const prima = m.state().hands[0].slice();
  for (let seat = 0; seat < 5; seat++) m.act(seat, { type: 'passo' });
  const s = m.state();
  assert.equal(s.phase, 'asta'); assert.equal(s.dealer, 4); assert.equal(s.turn, 0); assert.equal(s.dealNo, 0);
  assert.notDeepEqual(s.hands[0], prima);
  assert.equal(m.view(null).deal, 1);
});

test('briscola chiamata: il seme scelto è la briscola, chi ha la carta chiamata è il compagno e non si vede', () => {
  const m = nuova();
  const s0 = m.state();
  // il posto 0 chiama un valore che non ha in un seme: il compagno è un altro
  const suit = 'D', rank = ASTA.find((r) => !s0.hands[0].includes(`${suit}${r}`));
  finoAlGioco(m, rank, suit);
  const s = m.state();
  assert.equal(s.phase, 'play'); assert.equal(s.briscola, 'D'); assert.equal(s.chiamata, `D${rank}`);
  assert.ok(s.socio !== 0 && s.hands[s.socio].includes(s.chiamata));
  assert.equal(s.turn, 0, 'esce chi sta dopo il mazziere');
  for (const seat of [null, 0, 1, 2, 3, 4]){
    const v = m.view(seat);
    assert.equal(v.socio, null, `il compagno non si vede (${seat})`);
    assert.equal(v.rivelato, false);
    assert.equal(v.chiamata, `D${rank}`);
  }
  // nessuna vista ha le carte degli altri
  for (let seat = 0; seat < 5; seat++){
    const testo = JSON.stringify(m.view(seat));
    for (let altro = 0; altro < 5; altro++) if (altro !== seat) for (const c of s.hands[altro]) if (c !== s.chiamata) assert.ok(!testo.includes(`"${c}"`), `il posto ${seat} vede ${c}`);
  }
  const tv = JSON.stringify(m.view(null));
  for (const c of s.hands.flat()) if (c !== s.chiamata) assert.ok(!tv.includes(`"${c}"`));
});

test('briscola chiamata: il compagno si vede quando gioca la carta chiamata', () => {
  const m = nuova();
  const s0 = m.state();
  const rank = ASTA.find((r) => !s0.hands[0].includes(`D${r}`));
  finoAlGioco(m, rank, 'D');
  const socio = m.state().socio, carta = m.state().chiamata;
  let guard = 0;
  while (!m.state().rivelato){
    const seat = m.status().turn, legal = m.legal(seat);
    m.act(seat, seat === socio ? legal.find((a) => a.card === carta) : legal[0]);
    assert.ok(++guard < 10);
  }
  assert.equal(m.view(null).socio, socio); assert.equal(m.view(3).rivelato, true);
});

test('briscola chiamata: si può chiamare una carta propria e giocare da soli', () => {
  const m = nuova();
  const mia = m.state().hands[0][0];
  finoAlGioco(m, Number(mia.slice(1)), mia[0]);
  assert.equal(m.state().socio, 0);
  assert.equal(m.view(1).socio, null, 'gli altri all’inizio non lo sanno');
});

test('briscola chiamata: gli scaglioni e i punti di partita', () => {
  assert.deepEqual([61, 70, 71, 80, 81, 90, 91, 100, 101, 120].map(scaglione), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  const p = (x) => puntiPartita({ chiamante: 0, socio: 2, obiettivo: 61, riuscita: true, cappotto: false, ...x });
  assert.deepEqual(p(), [2, -1, 1, -1, -1]);
  assert.deepEqual(p({ riuscita: false }), [-2, 1, -1, 1, 1]);
  assert.deepEqual(p({ obiettivo: 75 }), [4, -2, 2, -2, -2]);
  assert.deepEqual(p({ obiettivo: 85 }), [6, -3, 3, -3, -3]);
  assert.deepEqual(p({ obiettivo: 95 }), [8, -4, 4, -4, -4]);
  assert.deepEqual(p({ obiettivo: 101 }), [10, -5, 5, -5, -5]);
  assert.deepEqual(p({ cappotto: true }), [4, -2, 2, -2, -2], 'il cappotto raddoppia');
  assert.deepEqual(p({ socio: 0 }), [4, -1, -1, -1, -1], 'da soli');
  assert.deepEqual(p({ socio: 0, riuscita: false }), [-4, 1, 1, 1, 1]);
  assert.deepEqual(p({ socio: 0, obiettivo: 71 }), [8, -2, -2, -2, -2]);
  for (const x of [{}, { socio: 0 }, { obiettivo: 99, cappotto: true }, { riuscita: false, socio: 0, obiettivo: 110 }]) assert.equal(p(x).reduce((a, b) => a + b, 0), 0, 'la somma è zero');
});

test('briscola chiamata: la smazzata si conta alla fine; riesce con almeno i punti promessi', () => {
  const m = nuova();
  finoAlGioco(m, 1, 'D');
  finoAllaFine(m);
  const s = m.state(), sm = s.summary;
  assert.equal(s.phase, 'smazzata');
  assert.equal(sm.punti + sm.altri, 120);
  assert.equal(sm.perPosto.reduce((a, b) => a + b, 0), 120);
  const parte = sm.perPosto.reduce((t, x, seat) => t + (seat === sm.chiamante || seat === sm.socio ? x : 0), 0);
  assert.equal(sm.punti, parte);
  assert.equal(sm.riuscita, sm.punti >= 61);
  assert.deepEqual(sm.partita, puntiPartita(sm));
  assert.deepEqual(s.totali, sm.partita);
  assert.equal(m.view(null).socio, s.socio, 'a smazzata finita il compagno si vede');
  assert.deepEqual(m.legal(3), [{ type: 'avanti' }]);
  m.act(3, { type: 'avanti' });
  assert.equal(m.state().dealer, 0); assert.equal(m.state().turn, 1); assert.equal(m.state().phase, 'asta');
});

test('briscola chiamata: un giro sono cinque smazzate; vince chi ha più punti di partita', () => {
  const m = nuova({ giri: 1 });
  const rnd = createRng('a'.repeat(32)).next;
  let guard = 0;
  while (!m.status().over){
    const seat = chiMuove(m), legal = m.legal(seat);
    m.act(seat, chooseMove(m.view(seat), legal, { level: 'normale', rnd }));
    assert.ok(++guard < 2000, 'la partita non finisce');
  }
  const r = m.status().result;
  assert.equal(r.deals, 5);
  assert.equal(r.points.reduce((a, b) => a + b, 0), 0);
  assert.deepEqual(r.winners, r.points.flatMap((x, i) => (x === Math.max(...r.points) ? [i] : [])));
  assert.deepEqual(m.legal(0), []);
  assert.equal(deck40().reduce((t, c) => t + cardPoints(c), 0), 120);
});

test('briscola chiamata: il computer gioca solo mosse valide, a ogni livello, e le partite finiscono', () => {
  for (const level of ['facile', 'normale', 'bravo']) for (let k = 0; k < 8; k++){
    const m = createMatch(chiamata, { seats: 5, seed: (k + 1).toString(16).padStart(32, '0') });
    const rnd = createRng(String(k).padStart(32, '1')).next;
    let guard = 0;
    while (!m.status().over){
      const seat = chiMuove(m), legal = m.legal(seat);
      const a = chooseMove(m.view(seat), legal, { level, rnd });
      assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(a)), `${level}: ${JSON.stringify(a)}`);
      m.act(seat, a);
      assert.ok(++guard < 3000, 'la partita non finisce');
    }
  }
});
