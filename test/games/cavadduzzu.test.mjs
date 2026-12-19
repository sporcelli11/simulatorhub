import test from 'node:test';
import assert from 'node:assert/strict';
import game, { SEMI, STAZIONI } from '../../games/cavadduzzu/rules.js';
import { chooseMove } from '../../games/cavadduzzu/bot.js';
import ui from '../../games/cavadduzzu/ui.js';
import { createMatch, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { rankOf, suitOf } from '../../packages/engine/src/cards.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const members = (n) => Array.from({ length: n }, (_, seat) => ({ id: `g${seat}`, name: `Gioc ${seat}`, seat }));
const st = (m, seat) => ({ table: { members: members(m.seats), options: m.options, game: 'cavadduzzu' }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });

test('cavadduzzu: si tolgono i quattro cavalli, sette stazioni coperte, la vista non mostra mazzo né stazioni', () => {
  const s = game.setup({ seats: 3, options: {}, rng: createRng(seedOf(1)) });
  assert.equal(s.stazioni.length, STAZIONI);
  assert.equal(s.mazzo.length, 40 - 4 - STAZIONI);
  assert.ok([...s.mazzo, ...s.stazioni].every((c) => rankOf(c) !== 9), 'nessun cavallo nel mazzo');
  const v = JSON.stringify(game.view(s, 1));
  for (const c of [...s.mazzo, ...s.stazioni]) assert.ok(!v.includes(`"${c}"`), `${c} non si vede`);
});

test('cavadduzzu: prima ognuno sceglie il cavallo, poi solo il mazziere scopre; il cavallo del seme avanza', () => {
  const m = createMatch(game, { seats: 3, seed: seedOf(2) });
  assert.equal(m.legal(1).length, 4);
  assert.deepEqual(m.legal(0).map((a) => a.seme), SEMI);
  assert.throws(() => m.act(0, { type: 'scopri' }), RuleError);
  m.act(0, { type: 'punta', seme: 'C' }); m.act(1, { type: 'punta', seme: 'C' });
  assert.deepEqual(m.legal(0), []);
  m.act(2, { type: 'punta', seme: 'S' });
  assert.deepEqual(m.legal(1), []);
  assert.deepEqual(m.legal(0), [{ type: 'scopri' }]);
  m.act(0, { type: 'scopri' });
  const v = m.view(null);
  assert.equal(v.pos[suitOf(v.ultima)], 1);
  assert.equal(Object.values(v.pos).reduce((a, b) => a + b, 0), 1);
});

test('cavadduzzu: la corsa finisce sempre, vince chi ha scelto il cavallo arrivato (anche più persone, anche nessuno)', () => {
  let nessuno = 0, insieme = 0;
  for (let k = 1; k <= 300; k++){
    const m = createMatch(game, { seats: 3, seed: seedOf(k) });
    const rng = createRng(seedOf(k + 999));
    for (let p = 0; p < 3; p++) m.act(p, chooseMove(m.view(p), m.legal(p), { rnd: () => rng.next() }));
    let guard = 0;
    while (!m.status().over && guard++ < 40) m.act(0, chooseMove(m.view(0), m.legal(0)));
    const r = m.status().result;
    assert.ok(m.status().over, `corsa ${k} finita`);
    assert.equal(r.pos[r.vince], STAZIONI);
    assert.ok(Object.entries(r.pos).every(([s, x]) => s === r.vince || x < STAZIONI));
    const scelte = m.view(null).scelte;
    assert.deepEqual(r.winners, scelte.flatMap((x, i) => (x === r.vince ? [i] : [])));
    if (!r.winners.length) nessuno++;
    if (r.winners.length > 1) insieme++;
  }
  assert.ok(nessuno > 0 && insieme > 0);
});

test('cavadduzzu: telefono e TV', () => {
  const m = createMatch(game, { seats: 2, seed: seedOf(5) });
  assert.match(ui.hand(st(m, 1)), /Scegli il tuo cavallo/);
  assert.deepEqual(ui.act(st(m, 1), 'punta:B'), { type: 'punta', seme: 'B' });
  m.act(1, { type: 'punta', seme: 'B' });
  assert.match(ui.hand(st(m, 1)), /Hai scelto bastoni/);
  m.act(0, { type: 'punta', seme: 'D' });
  assert.match(ui.hand(st(m, 0)), /data-act="scopri"/);
  m.act(0, ui.act(st(m, 0), 'scopri'));
  const tv = ui.table(st(m, null));
  assert.equal((tv.match(/class="cv-corsia/g) || []).length, 4);
  assert.match(tv, /Avanza (denari|coppe|spade|bastoni)/);
  while (!m.status().over) m.act(0, { type: 'scopri' });
  assert.match(ui.result(st(m, 1)), /Ha vinto il cavallo di/);
});
