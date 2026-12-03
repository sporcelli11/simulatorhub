// Golf · punteggio: nomi dei risultati, scarto dal par, limite di colpi, penalità, giro a turni.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_STROKES, scoreName, relText, scoreTone, createRound } from '../../apps/screen/src/sports/golf/sim/scoring.js';

test('nomi dei risultati', () => {
  assert.equal(scoreName(1, 3), 'Buca in uno');
  assert.equal(scoreName(1, 4), 'Buca in uno');
  assert.equal(scoreName(2, 5), 'Albatross');
  assert.equal(scoreName(2, 4), 'Eagle');
  assert.equal(scoreName(2, 3), 'Birdie');
  assert.equal(scoreName(3, 3), 'Par');
  assert.equal(scoreName(4, 4), 'Par');
  assert.equal(scoreName(4, 3), 'Bogey');
  assert.equal(scoreName(5, 3), 'Doppio bogey');
  assert.equal(scoreName(6, 3), 'Triplo bogey');
  assert.equal(scoreName(7, 3), '4 sopra il par');
  assert.equal(scoreName(0, 3), '');
});

test('scarto dal par e tono', () => {
  assert.equal(relText(0), 'Pari'); assert.equal(relText(3), '+3'); assert.equal(relText(-2), '−2'); assert.equal(relText(NaN), '');
  assert.equal(scoreTone(2, 3), 'under'); assert.equal(scoreTone(3, 3), 'par'); assert.equal(scoreTone(5, 3), 'over');
});

test('un giro da soli: colpi, buca, buca dopo, totale', () => {
  const r = createRound({ pars: [3, 4, 3] });
  assert.equal(r.hole, 0); assert.equal(r.par, 3); assert.equal(r.strokes, 0);
  r.stroke(); assert.deepEqual(r.pass(), { holeOver: false, roundOver: false });
  r.stroke();
  let h = r.holed();
  assert.equal(h.entry.strokes, 2); assert.equal(h.entry.name, 'Birdie'); assert.equal(h.holeOver, true); assert.equal(h.roundOver, false);
  assert.equal(r.stroke(), null, 'a buca chiusa non si contano altri colpi');
  assert.equal(r.nextHole(), true); assert.equal(r.hole, 1); assert.equal(r.par, 4); assert.equal(r.strokes, 0);
  for (let i = 0; i < 5; i++) r.stroke();
  h = r.holed(); assert.equal(h.entry.name, 'Bogey');
  r.nextHole();
  for (let i = 0; i < 3; i++) r.stroke();
  h = r.holed(); assert.equal(h.entry.name, 'Par'); assert.equal(h.roundOver, true); assert.equal(r.over, true);
  assert.deepEqual(r.total(), { strokes: 10, par: 10, diff: 0, holes: 3 });
  assert.equal(r.nextHole(), false);
  assert.deepEqual(r.players[0].card.map(c => c.strokes), [2, 5, 3]);
});

test('penalità: un colpo in più, contato a parte', () => {
  const r = createRound({ pars: [3] });
  r.stroke(); r.penalty(); r.stroke(); r.stroke();
  const h = r.holed();
  assert.equal(h.entry.strokes, 4); assert.equal(h.entry.penalties, 1); assert.equal(h.entry.name, 'Bogey');
});

test('limite di colpi: all\'ottavo si raccoglie la palla', () => {
  const r = createRound({ pars: [3, 3] });
  let last;
  for (let i = 0; i < MAX_STROKES; i++) last = r.stroke();
  assert.deepEqual(last, { strokes: 8, limit: true });
  const h = r.pickUp();
  assert.equal(h.entry.strokes, 8); assert.equal(h.entry.pickedUp, true); assert.equal(h.entry.holed, false); assert.equal(h.entry.name, 'Palla raccolta');
  assert.equal(h.holeOver, true);
  // il limite scatta anche con una penalità
  r.nextHole();
  for (let i = 0; i < 7; i++) r.stroke();
  assert.equal(r.penalty().limit, true);
  // imbucare all'ottavo colpo vale come buca fatta
  const r2 = createRound({ pars: [3] });
  for (let i = 0; i < 8; i++) r2.stroke();
  assert.equal(r2.holed().entry.pickedUp, false);
});

test('a turni: tocca a chi non ha ancora finito la buca', () => {
  const r = createRound({ pars: [3, 3], players: ['Anna', 'Luca'] });
  assert.equal(r.turn, 0);
  r.stroke(); r.pass(); assert.equal(r.turn, 1);
  r.stroke(); r.pass(); assert.equal(r.turn, 0);
  r.stroke(); let h = r.holed();                      // Anna chiude in 2
  assert.equal(h.holeOver, false); assert.equal(r.turn, 1);
  r.stroke(); r.pass(); assert.equal(r.turn, 1, 'Anna ha finito: tocca ancora a Luca');
  r.stroke(); h = r.holed();
  assert.equal(h.holeOver, true); assert.equal(h.roundOver, false);
  assert.equal(r.nextHole(), true); assert.equal(r.turn, 0);
  assert.deepEqual([r.total(0).strokes, r.total(1).strokes], [2, 3]);
  assert.throws(() => createRound({ pars: [] }), RangeError);
});
