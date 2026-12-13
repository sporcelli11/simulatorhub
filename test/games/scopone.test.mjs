import test from 'node:test';
import assert from 'node:assert/strict';
import scopone, { napolaOf, scoreScopone, distribute } from '../../games/scopone/rules.js';
import { chooseMove } from '../../games/scopone/bot.js';
import ui from '../../games/scopone/ui.js';
import { captures, scoreDeal } from '../../games/scopa/rules.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40, rankOf, suitOf } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => k.toString(16).padStart(32, '0');
const play = (card, ...take) => ({ type: 'gioca', card, take });
const OPTS = { carte: 10, punti: 11, reBello: false, napola: false, napoleone: false, treRe: true };

/** Stato costruito a mano (posti 0+2 contro 1+3). */
const state = ({ options = {}, ...over } = {}) => ({ n: 4, options: { ...OPTS, ...options }, phase: 'play', dealer: 3, turn: 0, dealNo: 1, moveNo: 0,
  hands: [[], [], [], []], table: [], won: [[], []], sweeps: [0, 0], lastTaker: null, last: null,
  scores: [0, 0], summary: null, winner: null, rng: [1, 2, 3, 4], ...over });

const allCards = (s) => [...s.hands.flat(), ...s.table, ...s.won.flat()];
function checkCards(s){
  const all = allCards(s);
  assert.equal(all.length, 40, 'le carte sono sempre 40');
  assert.equal(new Set(all).size, 40, 'nessuna carta doppia');
}

function playOut(m, pick = (legal) => legal[0], each = () => {}){
  let guard = 0;
  while (!m.status().over){
    const turn = m.status().turn;
    if (turn == null) m.act(0, { type: 'avanti' }); else m.act(turn, pick(m.legal(turn), turn));
    each(m);
    assert.ok(++guard < 5000, 'la partita non finisce');
  }
  return m.status().result;
}

test('scopone: distribuzione a 10 carte (tavola vuota) e a 9 carte (4 in tavola); comincia chi segue il mazziere', () => {
  const ten = createMatch(scopone, { seats: 4, seed: SEED }).state();
  assert.deepEqual(ten.hands.map((h) => h.length), [10, 10, 10, 10]);
  assert.deepEqual(ten.table, []);
  assert.equal(ten.dealer, 3);
  assert.equal(ten.turn, 0);
  checkCards(ten);
  const nine = createMatch(scopone, { seats: 4, seed: SEED, options: { carte: 9 } }).state();
  assert.deepEqual(nine.hands.map((h) => h.length), [9, 9, 9, 9]);
  assert.equal(nine.table.length, 4);
  checkCards(nine);
  // pagat: 3 a testa, 2 in tavola, 3 a testa, 2 in tavola, 3 a testa, cominciando da chi segue il mazziere
  const d = distribute(deck40(), 3, 9);
  assert.deepEqual(d.hands[0], ['D1', 'D2', 'D3', 'C5', 'C6', 'C7', 'S9', 'S10', 'B1']);
  assert.deepEqual(d.table, ['C3', 'C4', 'S7', 'S8']);
  assert.deepEqual(distribute(deck40(), 0, 9).hands[1].slice(0, 3), ['D1', 'D2', 'D3'], 'con il mazziere 0 comincia il posto 1');
  const d10 = distribute(deck40(), 3, 10);
  assert.deepEqual(d10.table, []);
  assert.deepEqual(d10.hands.map((h) => h.length), [10, 10, 10, 10]);
});

test('scopone: solo in quattro; varianti non previste rifiutate', () => {
  for (const n of [2, 3, 5]) assert.throws(() => createMatch(scopone, { seats: n, seed: SEED }), RuleError);
  assert.throws(() => createMatch(scopone, { seats: 4, seed: SEED, options: { carte: 8 } }), RuleError);
  assert.throws(() => createMatch(scopone, { seats: 4, seed: SEED, options: { punti: 31 } }), RuleError);
  assert.throws(() => createMatch(scopone, { seats: 4, seed: SEED, options: { assoPigliatutto: true } }), RuleError);
  const v = createMatch(scopone, { seats: 4, seed: SEED, options: { punti: 21, napola: true } }).view(null);
  assert.equal(v.target, 21);
  assert.equal(v.rules.napola, true);
});

test('scopone: a 9 carte con tre o quattro re in tavola si ridanno le carte (variante)', () => {
  const kings = (s) => s.table.filter((c) => rankOf(c) === 10).length;
  let found = null;
  for (let k = 0; k < 20000 && !found; k++){
    const seed = seedOf(k * 31 + 5);
    if (kings(createMatch(scopone, { seats: 4, seed, options: { carte: 9, treRe: false } }).state()) >= 3) found = seed;
  }
  assert.ok(found, 'nessun seme con tre re in tavola tra quelli provati');
  const s = createMatch(scopone, { seats: 4, seed: found, options: { carte: 9 } }).state();
  assert.ok(kings(s) < 3);
  assert.equal(s.dealer, 3, 'stesso mazziere');
  checkCards(s);
});

test('scopone: prese come la scopa — carta uguale prima della somma, presa obbligatoria, scelta tra più prese', () => {
  const s = state({ hands: [['D7', 'D2', 'S10'], ['C1'], ['C9'], ['B9']], table: ['S3', 'B4', 'C5', 'C2'] });
  assert.deepEqual(scopone.legal(s, 0), [play('D7', 'B4', 'S3'), play('D7', 'C2', 'C5'), play('D2', 'C2'), play('S10', 'C2', 'C5', 'S3')]);
  for (const seat of [1, 2, 3]) assert.deepEqual(scopone.legal(s, seat), [], 'non è il suo turno');
  assert.throws(() => scopone.apply(s, 0, play('D7')), RuleError, 'una carta che prende non si lascia in tavola');
  assert.throws(() => scopone.apply(s, 0, play('D7', 'S3')), RuleError, 'somma sbagliata');
  assert.throws(() => scopone.apply(s, 0, play('C1')), RuleError, 'carta di un altro');
  assert.throws(() => scopone.apply(s, 1, play('C1')), RuleError, 'non è il suo turno');
  assert.throws(() => scopone.apply(s, 0, { type: 'avanti' }), RuleError);
  const eq = state({ hands: [['D7'], ['C1'], ['C9'], ['B9']], table: ['C7', 'S3', 'B4'] });
  assert.deepEqual(scopone.legal(eq, 0), [play('D7', 'C7')], 'con la carta uguale non si prende la somma');
  const none = state({ hands: [['D8'], ['C1'], ['C9'], ['B9']], table: ['S3', 'B9'] });
  assert.deepEqual(scopone.legal(none, 0), [play('D8')]);
  const after = scopone.apply(none, 0, play('D8'));
  assert.deepEqual(after.table, ['S3', 'B9', 'D8']);
  assert.deepEqual(none.table, ['S3', 'B9'], 'apply non modifica lo stato in ingresso');
  assert.equal(after.turn, 1);
  const empty = state({ hands: [['D8', 'C1'], ['C2'], ['C9'], ['B9']], table: [] });
  assert.deepEqual(scopone.legal(empty, 0), [play('D8'), play('C1')], 'a tavola vuota si cala');
});

test('scopone: prese e scope vanno alla coppia; con l’ultima carta della smazzata non si fa scopa', () => {
  const s = state({ turn: 2, hands: [['D1'], ['C1'], ['D7', 'C2'], ['B9']], table: ['S3', 'B4'] });
  const a = scopone.apply(s, 2, play('D7', 'B4', 'S3'));
  assert.deepEqual(a.sweeps, [1, 0], 'la scopa del posto 2 è della coppia 0+2');
  assert.deepEqual(a.won[0], ['D7', 'B4', 'S3']);
  assert.equal(a.lastTaker, 2);
  assert.equal(a.turn, 3);
  const b = scopone.apply(state({ turn: 1, hands: [['D1'], ['C7', 'C2'], ['D2'], ['B9']], table: ['S7'] }), 1, play('C7', 'S7'));
  assert.deepEqual(b.sweeps, [0, 1]);
  // l'ultima carta (del mazziere, posto 3) prende tutto ma non è scopa
  const rest = deck40().filter((c) => !['C7', 'S3', 'B4'].includes(c));
  const fin = state({ turn: 3, hands: [[], [], [], ['C7']], table: ['S3', 'B4'], won: [rest, []], lastTaker: 0 });
  const c = scopone.apply(fin, 3, play('C7', 'B4', 'S3'));
  assert.deepEqual(c.sweeps, [0, 0]);
  assert.equal(c.last.sweep, false);
  assert.notEqual(c.phase, 'play');
  assert.deepEqual(c.summary.cards, [37, 3]);
});

test('scopone: a fine smazzata le carte rimaste vanno a chi ha preso per ultimo (non è scopa)', () => {
  const rest = ['C7', 'S3', 'B9', 'B10'];
  const s = state({ turn: 3, hands: [[], [], [], ['C7']], table: ['S3', 'B9', 'B10'], lastTaker: 1, won: [deck40().filter((c) => !rest.includes(c)), []] });
  const a = scopone.apply(s, 3, play('C7'));
  assert.equal(a.won[1].length, 4, 'all’ultimo che ha preso, della coppia 1+3');
  assert.deepEqual(a.summary.rest, { seat: 1, cards: ['S3', 'B9', 'B10', 'C7'] });
  assert.deepEqual(a.sweeps, [0, 0]);
  assert.deepEqual(a.table, []);
  checkCards(a);
});

test('scopone: napola, re bello, napoleone', () => {
  assert.equal(napolaOf(['D1', 'D2', 'D3']), 3);
  assert.equal(napolaOf(['D3', 'D1', 'C4', 'D2', 'D4', 'D5']), 5, 'Wikipedia: 1, 2, 3, 4, 5 di denari = 5');
  assert.equal(napolaOf(['D1', 'D2', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10']), 0, 'senza il tre niente napola');
  assert.equal(napolaOf(['D1', 'D2']), 0);
  assert.equal(napolaOf(deck40().filter((c) => suitOf(c) === 'D')), 10);
  const D = deck40();
  const a = ['D1', 'D2', 'D3', 'D4', 'D10', 'C7', 'S7', 'B6', 'C1', 'C2', 'C3', 'C4', 'C5', 'S1', 'S2', 'S3', 'S4', 'S5', 'B1', 'B2'];
  const b = D.filter((c) => !a.includes(c));
  const plain = scoreScopone({ won: [a, b], sweeps: [0, 1] }, OPTS);
  assert.deepEqual(plain.points, scoreDeal({ won: [a, b], sweeps: [0, 1] }).points, 'senza varianti è la scopa');
  assert.equal(plain.reBello, null);
  assert.deepEqual(plain.napola, [0, 0]);
  const rich = scoreScopone({ won: [a, b], sweeps: [0, 1] }, { ...OPTS, reBello: true, napola: true });
  assert.equal(rich.reBello, 0);
  assert.deepEqual(rich.napola, [4, 0]);
  assert.deepEqual(rich.points, [plain.points[0] + 1 + 4, plain.points[1]]);
  const coins = D.filter((c) => suitOf(c) === 'D');
  const all = scoreScopone({ won: [[...coins, 'C1'], D.filter((c) => suitOf(c) !== 'D' && c !== 'C1')], sweeps: [0, 0] }, { ...OPTS, napoleone: true });
  assert.equal(all.napoleone, 0);
  assert.equal(scoreScopone({ won: [coins, []], sweeps: [0, 0] }, OPTS).napoleone, null, 'senza la variante non conta');
  // a fine smazzata napoleone vince la partita anche con meno punti
  const won = [coins.filter((c) => c !== 'D10'), D.filter((c) => suitOf(c) !== 'D' && c !== 'C5')];
  const s = state({ options: { napoleone: true }, turn: 3, hands: [[], [], [], ['D10']], table: ['C5'], scores: [0, 10], won, lastTaker: 0 });
  const end = scopone.apply(s, 3, play('D10'));
  assert.equal(end.phase, 'over');
  assert.equal(end.summary.napoleone, 0);
  assert.deepEqual(scopone.status(end).result.winners, [0]);
  assert.equal(scopone.status(end).result.napoleone, true);
});

test('scopone: fine smazzata — riepilogo, «avanti», il mazziere gira; in parità sopra la soglia si continua', () => {
  const m = createMatch(scopone, { seats: 4, seed: SEED });
  let guard = 0;
  while (m.state().phase === 'play'){ const t = m.status().turn; m.act(t, m.legal(t)[0]); assert.ok(++guard < 100); }
  assert.equal(guard, 40, 'si giocano tutte e 40 le carte');
  const s = m.state();
  if (s.phase === 'smazzata'){
    assert.equal(m.status().turn, null);
    for (const seat of [0, 1, 2, 3]) assert.deepEqual(m.legal(seat), [{ type: 'avanti' }]);
    assert.deepEqual(m.view(null).summary.points, s.summary.points);
    assert.deepEqual(s.scores, s.summary.points);
    m.act(2, { type: 'avanti' });
    const n = m.state();
    assert.equal(n.phase, 'play');
    assert.equal(n.dealer, 0);
    assert.equal(n.turn, 1, 'gioca per primo chi segue il mazziere');
    assert.equal(n.dealNo, 2);
    assert.deepEqual(n.sweeps, [0, 0]);
    assert.deepEqual(n.hands.map((h) => h.length), [10, 10, 10, 10]);
    checkCards(n);
  }
  // 10 pari, poi 1 punto a testa: 11 pari, si gioca ancora
  const a = ['D1', 'D2', 'D3', 'D4', 'D7', 'C7', 'S7', 'B6', 'C1', 'C2', 'C3', 'C4', 'S1', 'S2', 'S3', 'S4', 'B1', 'B2', 'B3'];
  const b = deck40().filter((c) => !a.includes(c) && !['C5', 'S5'].includes(c));
  const mk = (scores, sweeps) => state({ scores, sweeps, turn: 3, hands: [[], [], [], ['C5']], table: ['S5'], won: [a.slice(), b.slice()], lastTaker: 0 });
  const even = scopone.apply(mk([9, 9], [0, 1]), 3, play('C5', 'S5'));
  assert.deepEqual(even.summary.points, [2, 2]);
  assert.deepEqual(even.scores, [11, 11]);
  assert.equal(even.phase, 'smazzata');
  const both = scopone.apply(mk([10, 9], [0, 1]), 3, play('C5', 'S5'));
  assert.deepEqual(both.scores, [12, 11]);
  assert.equal(both.phase, 'over');
  assert.deepEqual(scopone.status(both).result.winners, [0]);
  assert.deepEqual(scopone.legal(both, 0), []);
  assert.equal(scopone.apply({ ...mk([10, 9], [0, 1]), options: { ...OPTS, punti: 21 } }, 3, play('C5', 'S5')).phase, 'smazzata');
});

test('scopone ui: la napola si annuncia nel riepilogo della smazzata, non sopra il pannello della fine (13 §5)', () => {
  // la coppia 0+2 ha preso asso, due, tre e quattro di denari: napola fino al 4
  const a = ['D1', 'D2', 'D3', 'D4', 'D7', 'C7', 'S7', 'B6', 'C1', 'C2', 'C3', 'C4', 'S1', 'S2', 'S3', 'S4', 'B1', 'B2', 'B3'];
  const b = deck40().filter((c) => !a.includes(c) && !['C5', 'S5'].includes(c));
  const mk = (scores) => state({ options: { napola: true }, scores, turn: 3, hands: [[], [], [], ['C5']], table: ['S5'], won: [a.slice(), b.slice()], lastTaker: 0 });
  const gente = [0, 1, 2, 3].map((seat) => ({ seat, name: ['Ada', 'Pino', 'Gigi', 'Rosa'][seat] }));
  const vedi = (s, seat) => ({ table: { members: gente, phase: s.phase === 'over' ? 'fine' : 'partita' }, me: { seat }, view: scopone.view(s, seat), legal: [], status: scopone.status(s) });
  const mano = scopone.apply(mk([0, 0]), 3, play('C5', 'S5'));
  assert.equal(mano.phase, 'smazzata');
  assert.deepEqual(mano.summary.napola, [4, 0]);
  assert.match(ui.table(vedi(mano, 1)), /data-k="scena-sn-1-napola-0" data-livello="2"/);
  // l'ultima smazzata: la napola è nel pannello della fine (livello 4), nessuna scena sopra
  const fine = scopone.apply(mk([10, 9]), 3, play('C5', 'S5'));
  assert.equal(fine.phase, 'over');
  for (const seat of [0, 1, null]){
    assert.doesNotMatch(ui.table(vedi(fine, seat)), /scena-sn-\d+-napola/, `posto ${seat}: nessuna scena della napola a fine partita`);
    const pannello = ui.result(vedi(fine, seat));
    assert.match(pannello, /Napola/, 'il pannello della fine dice la napola');
    assert.doesNotMatch(pannello, /scena-segno/);
  }
});

test('scopone: partite complete casuali con tutte le varianti, 40 carte sempre contate', () => {
  const variants = [{}, { carte: 9 }, { carte: 9, treRe: false, punti: 16 }, { reBello: true, napola: true, napoleone: true }, { carte: 9, napola: true, punti: 21 }];
  variants.forEach((opts, vi) => {
    for (let k = 0; k < 5; k++){
      const seed = seedOf(k * 7919 + vi * 101 + 4);
      const rng = createRng(seed);
      const m = createMatch(scopone, { seats: 4, seed, options: opts });
      const r = playOut(m, (legal) => legal[rng.int(legal.length)], (mm) => {
        const s = mm.state();
        checkCards(s);
        if (s.phase === 'play'){
          assert.ok(s.hands[s.turn].length > 0, 'chi è di turno ha carte');
          const h = s.hands.map((x) => x.length);
          assert.ok(Math.max(...h) - Math.min(...h) <= 1, 'le mani calano insieme');
        }
      });
      assert.equal(r.points.length, 2);
      const s = m.state();
      if (!r.napoleone){
        const top = Math.max(...r.points);
        assert.ok(top >= m.options.punti);
        assert.equal(r.points.filter((p) => p === top).length, 1, 'un solo vincitore');
        assert.equal(r.points[r.winners[0]], top);
      }
      assert.equal(s.won.flat().length + s.table.length, 40);
      assert.throws(() => m.act(0, { type: 'avanti' }), RuleError, 'a partita finita non si gioca');
    }
  });
});

test('scopone: le viste non mostrano le mani altrui, i mazzetti (né quante carte hanno) o il generatore', () => {
  for (const carte of [10, 9]){
    const seed = seedOf(carte * 97 + 3);
    const rng = createRng(seed);
    const m = createMatch(scopone, { seats: 4, seed, options: { carte } });
    for (let step = 0; step < 90 && !m.status().over; step++){
      const s = m.state();
      const tvView = m.view(null), tv = JSON.stringify(tvView);
      assert.equal(tvView.hand, undefined);
      for (let seat = 0; seat < 4; seat++){
        const v = m.view(seat), json = JSON.stringify(v);
        assert.deepEqual(v.hand, s.hands[seat]);
        // a fine smazzata le prese si contano in chiaro (view.conto, backlog #7); durante la smazzata il conto non c'è
        if (s.phase === 'play') assert.equal(v.conto, null, 'durante la smazzata niente conto');
        const visible = new Set([...s.table, ...s.hands[seat], ...(s.last ? [s.last.card, ...s.last.take] : []),
          ...(v.summary ? [...Object.values(v.summary.primieraCards).flatMap((b) => Object.values(b)), ...(v.summary.rest?.cards || [])] : []),
          ...(s.phase === 'play' ? [] : s.won.flat())]);
        const hidden = [...s.hands.flatMap((h, i) => (i === seat ? [] : h)), ...s.won.flat()];
        for (const c of hidden) if (!visible.has(c)) assert.ok(!json.includes(`"${c}"`), `la vista del posto ${seat} contiene ${c}`);
        for (const c of s.hands[seat]) assert.ok(!tv.includes(`"${c}"`), `la vista della TV contiene ${c}`);
        for (const key of ['"rng"', '"hands"', '"won"', '"wonCounts"']) assert.ok(!json.includes(key) && !tv.includes(key), `la vista contiene ${key}`);
      }
      const t = m.status().turn;
      if (t == null) m.act(0, { type: 'avanti' }); else { const l = m.legal(t); m.act(t, l[rng.int(l.length)]); }
    }
  }
});

test('scopone: stessa partita dal seme e dal registro, ripresa da salvataggio', () => {
  const m = createMatch(scopone, { seats: 4, seed: SEED, options: { carte: 9 } });
  while (m.state().dealNo < 2 || m.state().moveNo % 36 < 9){
    const t = m.status().turn;
    if (t == null) m.act(1, { type: 'avanti' }); else m.act(t, m.legal(t).at(-1));
    assert.ok(!m.status().over);
  }
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  assert.deepEqual(snap.state, m.state(), 'lo stato è solo JSON');
  assert.deepEqual(replay(scopone, snap).state(), m.state());
  assert.notDeepEqual(createMatch(scopone, { seats: 4, seed: seedOf(99) }).state().hands, createMatch(scopone, { seats: 4, seed: SEED }).state().hands);
  const resumed = createMatch(scopone, { saved: snap });
  assert.deepEqual(playOut(resumed), playOut(m));
  assert.deepEqual(resumed.state(), m.state());
});

test('scopone: il computer gioca solo mosse valide e in coppia batte mosse a caso', () => {
  let wins = 0;
  const games = 24;
  for (let k = 0; k < games; k++){
    const seed = seedOf(k * 104729 + 17);
    const rng = createRng(seed);
    const m = createMatch(scopone, { seats: 4, seed, options: k % 2 ? { carte: 9 } : {} });
    const team = k % 2;
    const r = playOut(m, (legal, seat) => (seat % 2 === team ? chooseMove(m.view(seat), legal, { level: k % 4 < 2 ? 'normale' : 'bravo', rnd: rng.next }) : legal[rng.int(legal.length)]));
    if (r.winners[0] === team) wins++;
  }
  assert.ok(wins >= games * 0.8, `il computer ha vinto ${wins}/${games} contro mosse a caso`);
  for (const level of ['facile', 'normale', 'bravo']){
    const seed = seedOf(4000 + level.length);
    const rng = createRng(seed);
    const m = createMatch(scopone, { seats: 4, seed, options: { reBello: true, napola: true } });
    playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { level, rnd: rng.next }));
  }
});

test('scopone: il computer fa scopa, prende il settebello e il re bello, non regala la scopa', () => {
  const view = (over) => ({ seats: 4, seat: 0, teams: [0, 1, 0, 1], handCounts: [5, 5, 5, 5], table: [], hand: [], rules: { ...OPTS }, ...over });
  const legalOf = (v) => v.hand.flatMap((card) => { const c = captures(card, v.table); return c.length ? c.map((take) => ({ type: 'gioca', card, take })) : [{ type: 'gioca', card, take: [] }]; });
  let v = view({ table: ['S3', 'B4'], hand: ['C7', 'B3', 'S10'] });
  assert.deepEqual(chooseMove(v, legalOf(v)), play('C7', 'B4', 'S3'), 'scopa');
  v = view({ table: ['D7', 'C5', 'S2', 'B10'], hand: ['C7', 'B5', 'S9'] });
  assert.deepEqual(chooseMove(v, legalOf(v)), play('C7', 'D7'), 'settebello');
  v = view({ table: ['D10', 'S10', 'C4', 'B5'], hand: ['C10', 'B6', 'S2'], rules: { ...OPTS, reBello: true } });
  assert.deepEqual(chooseMove(v, legalOf(v)), play('C10', 'D10'), 're bello');
  v = view({ table: ['S3'], hand: ['C2', 'S9', 'B8'] });
  assert.notEqual(chooseMove(v, legalOf(v)).card, 'C2', 'tre più due fa cinque: regala la scopa');
  assert.deepEqual(chooseMove(v, [{ type: 'avanti' }]), { type: 'avanti' });
  assert.equal(chooseMove(v, []), null);
});

test('scopone: interfaccia — tocchi, scelta della presa, mano ordinata, fotogrammi, riepilogo e fine', () => {
  const members = [0, 1, 2, 3].map((seat) => ({ seat, name: ['Ada', 'Pino <b>', 'Gigi', 'Rosa'][seat] }));
  const s0 = state({ hands: [['S10', 'D7', 'D2', 'B8', 'C1', 'C9'], ['C10'], ['B9'], ['B10']], table: ['S3', 'B4', 'C5', 'C2'] });
  const st = { table: { members, phase: 'partita' }, me: { seat: 0 }, view: scopone.view(s0, 0), legal: scopone.legal(s0, 0), status: scopone.status(s0) };
  assert.deepEqual(ui.tap(st, 'D2', null), { sel: 'D2' });
  assert.deepEqual(ui.tap(st, 'D2', 'D2'), { action: play('D2', 'C2'), sel: null });
  assert.deepEqual(ui.tap(st, 'D7', 'D7'), { sel: 'D7' }, 'più prese: il secondo tocco non gioca');
  assert.deepEqual(ui.tap(st, 'C10', null), { sel: null }, 'carta non mia');
  // gesti (10 §4): la carta sulla carta da prendere; niente pulsanti «Prendi» o «Lasciala»
  assert.deepEqual(ui.bersagli(st, ['D7']), ['t:B4', 't:S3', 't:C2', 't:C5', 'g:0', 'g:1']);
  assert.deepEqual(ui.lascia(st, ['D7'], 't:C2', 'D7'), { action: play('D7', 'C2', 'C5'), sel: null });
  assert.deepEqual(ui.lascia(st, ['D7'], 't:B4', null), { action: play('D7', 'B4', 'S3'), sel: null });
  assert.equal(ui.lascia(st, ['D7'], 'tavolo', null), null, 'chi può prendere deve prendere');
  const hand = ui.hand(st, 'D7');
  assert.ok(!hand.includes('data-play="D7#') && !/>Prendi|Lasciala/.test(hand) && !hand.includes('data-drop'), 'niente pulsanti di presa');
  assert.ok(ui.table(st, 'D7').includes('data-drop="tavolo"') && ui.table(st, 'D7').includes('data-drop="t:C5"'));
  // la carta in tavola sta in più prese: i gruppi sopra la mano, solo facce
  const s2 = state({ hands: [['D7', 'D2'], ['C10'], ['B9'], ['B10']], table: ['S3', 'B4', 'C5', 'C2', 'B1'] });
  const st2 = { ...st, view: scopone.view(s2, 0), legal: scopone.legal(s2, 0), status: scopone.status(s2) };
  const scelta = { carta: 'D7', su: 'C2' };
  assert.deepEqual(ui.lascia(st2, ['D7'], 't:C2', null), { sel: scelta });
  const gruppi = ui.hand(st2, scelta);
  assert.deepEqual([...gruppi.matchAll(/data-drop="(g:\d+)"/g)].map((x) => x[1]), ['g:0', 'g:2'], 'le due prese con il due');
  assert.ok(!/class="carta[^"]*mini-faccia[^"]*" data-card/.test(gruppi), 'le facce nei gruppi non hanno data-card');
  assert.ok(gruppi.includes('Scegli la presa') && !/>Prendi/.test(gruppi));
  assert.deepEqual(ui.lascia(st2, ['D7'], 'g:2', scelta), { action: play('D7', 'C2', 'C5'), sel: null });
  assert.deepEqual(ui.keep(st2, scelta), scelta);
  assert.deepEqual(ui.alzate(scelta), ['D7']);
  const order = [...ui.hand(st, null).matchAll(/data-play="([A-Z]\d+)"/g)].map((x) => x[1]);
  assert.deepEqual(order, ['C1', 'D2', 'D7', 'B8', 'C9', 'S10'], 'la mano è in ordine di valore');
  assert.ok(ui.hand(st, null).includes('sn-mano n6'));
  assert.ok(ui.hand(st, 'D2').includes('Tocca di nuovo'));
  const html = ui.table(st);
  assert.ok(html.includes('Pino &lt;b&gt;') && !html.includes('Pino <b>'), 'i nomi sono protetti');
  for (const c of s0.table) assert.ok(html.includes(`data-card="${c}"`));
  for (const word of ['Coppia gialla', 'Coppia azzurra']) assert.ok(html.includes(word), word);
  // smazzata e traguardo stanno nella striscia della TV (avanza), non più in una riga del tavolo
  assert.ok(ui.avanza(st).join('').includes('si vince a 11') && !html.includes('Si vince a'), 'il traguardo nella striscia della TV');
  assert.ok(ui.table(st, 'D2').includes('sn-scelta'), 'una sola presa: si evidenzia in tavola');
  // fotogrammi
  const s1 = scopone.apply(s0, 0, play('D7', 'C2', 'C5'));
  const next = { ...st, view: scopone.view(s1, 0), legal: scopone.legal(s1, 0), status: scopone.status(s1) };
  const fr = ui.frames(st, next);
  assert.equal(fr.length, 2);
  assert.ok(fr[0].ms > 0 && fr[1].state === next);
  assert.deepEqual(fr[0].state.view.table, s0.table);
  assert.ok(ui.table(fr[0].state).includes('sn-presa'));
  assert.equal(ui.frames(next, next).length, 1);
  assert.equal(ui.frames(null, next).length, 1);
  const drop = scopone.apply(state({ hands: [['B8'], ['C1'], ['C3'], ['C4']], table: ['S3'] }), 0, play('B8'));
  assert.equal(ui.frames(st, { ...st, view: scopone.view(drop, 0) }).length, 1, 'senza presa nessuna attesa');
  // fine smazzata: riepilogo con le varianti attive, «avanti» sul telefono
  const end = createMatch(scopone, { seats: 4, seed: SEED, options: { reBello: true, napola: true } });
  while (end.state().phase === 'play'){ const t = end.status().turn; end.act(t, end.legal(t)[0]); }
  const es = { table: { members, phase: end.status().over ? 'fine' : 'partita' }, me: { seat: 1 }, view: end.view(1), legal: end.legal(1), status: end.status() };
  const sum = ui.table(es);
  for (const word of ['Carte', 'Denari', 'Settebello', 'Primiera', 'Re bello', 'Napola', 'Scope']) assert.ok(sum.includes(word), word);
  if (!end.status().over){
    assert.ok(ui.hand(es, null).includes('data-act="avanti"'));
    assert.deepEqual(ui.act(es, 'avanti'), { type: 'avanti' });
    assert.equal(ui.act(st, 'avanti'), null);
  }
  const fin = createMatch(scopone, { seats: 4, seed: SEED });
  playOut(fin);
  const w = fin.status().result.winners[0];
  const res = ui.result({ table: { members, phase: 'fine' }, me: { seat: w }, view: fin.view(w), legal: [], status: fin.status() });
  assert.ok(res.includes('Avete vinto'));
  assert.ok(ui.result({ table: { members, phase: 'fine' }, me: { seat: 1 - w }, view: fin.view(1 - w), legal: [], status: fin.status() }).includes('Avete perso'));
  assert.ok(ui.result({ table: { members, phase: 'fine' }, me: null, view: fin.view(null), legal: [], status: fin.status() }).includes(w === 0 ? 'Ada e Gigi' : 'Pino &lt;b&gt; e Rosa'));
});

// Backlog #7 (01-voce-degli-utenti.md §6.1, P02 e P18): nello Scopone le prese restano coperte durante la smazzata (la
// memoria è il gioco: la vista non dice nemmeno quante carte ha preso una coppia); a fine smazzata si contano in chiaro.
test('scopone: le prese in chiaro solo a fine smazzata (view.conto), con re bello e napola fra le carte che fanno punto', () => {
  let fini = 0;
  for (const opts of [{}, { reBello: true, napola: true }, { carte: 9, reBello: true, napola: true, napoleone: true }]) for (let k = 0; k < 3; k++){
    const seed = seedOf(k * 3571 + 11);
    const rng = createRng(seed);
    const m = createMatch(scopone, { seats: 4, seed, options: opts });
    playOut(m, (legal) => legal[rng.int(legal.length)], (mm) => {
      const s = mm.state();
      for (const seat of [null, 0, 1, 2, 3]){
        const v = mm.view(seat);
        if (s.phase === 'play'){ assert.equal(v.conto, null, `durante la smazzata il posto ${seat} non vede il conto`); continue; }
        const c = v.conto, sum = s.summary;
        assert.equal(c.unita, 'carte');
        assert.equal(c.totale, 40);
        assert.deepEqual(c.parti.map((p) => p.n), sum.cards);
        c.parti.forEach((p, t) => {
          assert.deepEqual(Object.values(p.semi).flat().sort(), s.won[t].slice().sort());
          const attese = [...(sum.settebello === t ? ['D7'] : []), ...(sum.winners.primiera === t ? Object.values(sum.primieraCards[t]) : []),
            ...(sum.reBello === t ? ['D10'] : []), ...Array.from({ length: sum.napola[t] }, (_, i) => `D${i + 1}`)];
          assert.deepEqual(p.fanno, [...new Set(attese)].sort());
        });
        fini++;
      }
    });
  }
  assert.ok(fini > 20);
});

test('scopone ui: «Le prese» a fine smazzata, la tabella «Punti» aperta con le carte della primiera', () => {
  const a = ['D1', 'D2', 'D3', 'D4', 'D7', 'C7', 'S7', 'B6', 'C1', 'C2', 'C3', 'C4', 'S1', 'S2', 'S3', 'S4', 'B1', 'B2', 'B3'];
  const b = deck40().filter((c) => !a.includes(c) && !['C5', 'S5'].includes(c));
  const s = scopone.apply(state({ options: { napola: true }, turn: 3, hands: [[], [], [], ['C5']], table: ['S5'], won: [a.slice(), b.slice()], lastTaker: 0 }), 3, play('C5', 'S5'));
  const gente = [0, 1, 2, 3].map((seat) => ({ seat, name: ['Ada', 'Pino', 'Gigi', 'Rosa'][seat] }));
  const st = (seat) => ({ table: { members: gente, phase: 'partita' }, me: seat == null ? null : { seat }, view: scopone.view(s, seat), legal: scopone.legal(s, seat ?? 0), status: scopone.status(s) });
  const html = ui.prese(st(1));
  const accese = ['D7', 'C7', 'S7', 'B6', 'D1', 'D2', 'D3', 'D4'];   // settebello, primiera e napola fino al 4
  for (const c of deck40()){
    const f = html.match(new RegExp(`<span class="carta[^"]*" data-faccia="${c}"`, 'g')) || [];
    assert.equal(f.length, 1, `${c}: una volta`);
    assert.equal(/prese-punto/.test(f[0]), accese.includes(c), `${c}: accesa solo se ha fatto punto`);
  }
  assert.match(html, /aria-label="In tutto 40 carte prese: Ada e Gigi 19, Pino e Rosa 21"/);
  assert.match(ui.table(st(1)), /<details class="dettagli" open><summary>Punti<\/summary>/);
  assert.match(ui.hand(st(1), null), /data-act="prese"/);
});

// Backlog #7 sulla TV a fine partita: il conto dell'ultima smazzata (la tabella e le prese) sta sul tavolo, sotto la
// fascia della fine (tv.js); la fascia non ripete la tabella né il napoleone, la tabella non ripete il totale.
test('scopone: a fine partita la TV ha il conto dell’ultima smazzata sotto la fascia della fine', async () => {
  const { tvScreen } = await import('../../apps/hub/src/tv.js');
  for (const [k, options] of [[1, {}], [2, { reBello: true, napola: true }]]){
    const seed = seedOf(k * 7919 + 5), rng = createRng(seed);
    const m = createMatch(scopone, { seats: 4, seed, options });
    playOut(m, (legal) => legal[rng.int(legal.length)]);
    const members = [0, 1, 2, 3].map((i) => ({ seat: i, name: ['Anna', 'Bruno', 'Carla', 'Dario'][i] }));
    const st = (seat) => ({ table: { code: 'ABCDE', game: 'scopone', members, phase: 'fine' }, me: seat == null ? null : { seat }, view: m.view(seat), legal: [], status: m.status() });
    const tv = tvScreen({ code: 'ABCDE' }, st(null), ui).html;
    assert.ok(tv.includes('<div class="tv-fine fascia">'), 'la fine è una fascia');
    const fascia = tv.slice(tv.indexOf('<div class="tv-fine fascia">'));
    assert.match(fascia, /<ol class="fine-punti">/);
    assert.doesNotMatch(fascia, /<table|prese-tv|Napoleone/);
    const tavolo = tv.slice(tv.indexOf('<main class="tv-tavolo">'), tv.indexOf('</main>'));
    assert.match(tavolo, /<table class="sn-conti">/);
    assert.doesNotMatch(tavolo, /sn-partita/, 'il totale della partita sta nella classifica, una volta');
    const prese = tavolo.slice(tavolo.indexOf('class="prese prese-tv'));
    const cards = m.view(null).summary.cards;
    assert.equal((prese.match(/data-faccia="/g) || []).length, 40, 'tutte le 40 carte');
    assert.match(prese, new RegExp(`${cards.join(' \\+ ')} =`));
    assert.match(prese, /<b class="conta-n">40<\/b> <span class="conta-parola">carte prese<\/span>/);
    const tel = ui.result(st(0));
    assert.match(tel, /<summary>Ultima smazzata<\/summary>/);
    assert.ok(!tel.includes('sn-partita') && !tel.includes('prese-tv'));
  }
});

// ---------- «Le figure nella primiera» (varianti-regionali.md §2.3 e §4, 5): la funzione della primiera sta nella Scopa ----------

test('scopone: «Le figure nella primiera», di base tutte 10; con re 10, cavallo 9, fante 8 cambia chi ha solo figure in un seme', async () => {
  const { primiera, PRIMIERA_FIGURE } = await import('../../games/scopa/rules.js');
  const o = scopone.options.primiera;
  assert.equal(o.default, 'dieci');
  assert.deepEqual(o.names, { dieci: 'Tutte 10', scalate: 'Re 10, cavallo 9, fante 8' });
  assert.equal(primiera(['D8', 'C9', 'S10', 'B2']).total, 10 + 10 + 10 + 12);
  assert.equal(primiera(['D8', 'C9', 'S10', 'B2'], PRIMIERA_FIGURE).total, 8 + 9 + 10 + 12);
  assert.deepEqual(primiera(['S8', 'S10', 'S9'], PRIMIERA_FIGURE).best, { S: 'S10' }, 'il re è la figura migliore');
  assert.equal(primiera(['D7', 'C6', 'S1', 'B5']).total, primiera(['D7', 'C6', 'S1', 'B5'], PRIMIERA_FIGURE).total, 'senza figure non cambia niente');
  // la coppia 0 ha solo il fante di spade, la 1 solo il re: con tutte 10 la primiera va alla 0, con 10, 9, 8 alla 1
  const a = ['D7', 'C6', 'S8', 'B1'], b = ['D6', 'C7', 'S10', 'B5'];
  assert.equal(scoreScopone({ won: [a, b], sweeps: [0, 0] }, OPTS).winners.primiera, 0);
  const scal = scoreScopone({ won: [a, b], sweeps: [0, 0] }, { ...OPTS, primiera: 'scalate' });
  assert.equal(scal.winners.primiera, 1);
  assert.deepEqual(scal.primiera, [21 + 18 + 8 + 16, 18 + 21 + 10 + 15]);
  // nella partita vera: le scelte arrivano al conto di fine smazzata e alla vista
  const m = createMatch(scopone, { seats: 4, seed: SEED, options: { primiera: 'scalate' } });
  assert.equal(m.view(null).rules.primiera, 'scalate');
  playOut(m);
  assert.ok(m.status().over);
});

// ---- Regia della TV (13/12) ----
const segni = (html) => Object.fromEntries([...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)].map(([, a]) => {
  const at = Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
  return [at.k.replace(/^scena-/, ''), { livello: Number(at.livello), titolo: at.titolo, sotto: at.sotto ?? '', carte: at.carte ?? '' }];
}));
const gente4 = [0, 1, 2, 3].map((seat) => ({ seat, name: ['Anna', 'Bruno', 'Carla', 'Dario'][seat] }));
const vedi4 = (s, seat = null) => ({ table: { members: gente4, phase: s.phase === 'over' ? 'fine' : 'partita' }, me: seat == null ? null : { seat },
  view: scopone.view(s, seat), legal: seat == null ? [] : scopone.legal(s, seat), status: scopone.status(s) });

test('scopone, regia: «Smazzata N» e «Comincia …» al centro finché nella smazzata nessuno ha giocato («Cominci tu» sul telefono di chi comincia)', () => {
  const m = createMatch(scopone, { seats: 4, seed: SEED });
  for (const seat of [null, 0, 2]){
    const html = ui.table(vedi4(m.state(), seat));
    assert.deepEqual(segni(html.slice(html.indexOf('sn-centro')))['scopone-avvio-1'], { livello: 2, titolo: 'Smazzata 1', sotto: seat === 0 ? 'Cominci tu' : 'Comincia Anna', carte: '' }, `posto ${seat}`);
  }
  m.act(0, m.legal(0)[0]);
  assert.equal(segni(ui.table(vedi4(m.state())))['scopone-avvio-1'], undefined, 'dopo la prima carta non c’è più');
  while (m.state().phase === 'play'){ const t = m.status().turn; m.act(t, m.legal(t)[0]); }
  if (m.state().phase === 'smazzata'){
    assert.equal(Object.keys(segni(ui.table(vedi4(m.state())))).filter((k) => /avvio/.test(k)).length, 0, 'a fine smazzata nessun inizio');
    m.act(0, { type: 'avanti' });
    assert.deepEqual(segni(ui.table(vedi4(m.state())))['scopone-avvio-2'], { livello: 2, titolo: 'Smazzata 2', sotto: 'Comincia Bruno', carte: '' }, 'comincia chi segue il nuovo mazziere');
  }
});

test('scopone, regia: «Ultimo giro» una volta quando a ognuno resta una carta, dopo il fotogramma della presa', () => {
  const ultimo = (s) => segni(ui.table(vedi4(s)))['sn-1-ultimo-giro'];
  const last = { seat: 2, card: 'B9', take: [], sweep: false, n: 35 };
  const prima = state({ hands: [['D1'], ['C2'], ['S3'], ['B4', 'D6']], table: ['C6', 'S9'], turn: 3, last, moveNo: 35 });
  assert.equal(ultimo(prima), undefined, 'a Dario restano due carte');
  const dopo = scopone.apply(prima, 3, play('D6', 'C6'));
  assert.deepEqual(dopo.hands.map((h) => h.length), [1, 1, 1, 1]);
  assert.deepEqual(ultimo(dopo), { livello: 2, titolo: 'Ultimo giro', sotto: '', carte: '' });
  const fr = ui.frames(vedi4(prima), vedi4(dopo));
  assert.equal(fr.length, 2);
  assert.equal(segni(ui.table(fr[0].state))['sn-1-ultimo-giro'], undefined, 'nel fotogramma della presa no');
  assert.ok(segni(ui.table(fr[1].state))['sn-1-ultimo-giro'], 'dopo sì');
  // a ognuno una carta anche sul telefono; la stessa chiave per tutti
  assert.ok(segni(ui.table(vedi4(dopo, 0)))['sn-1-ultimo-giro']);
  assert.equal(ultimo(scopone.apply(dopo, 0, play('D1'))), undefined, 'dopo la prima carta dell’ultimo giro non c’è più');
});

test('scopone, regia: negli angoli della TV i nomi della coppia accanto al segno; sul telefono solo il segno', () => {
  const m = createMatch(scopone, { seats: 4, seed: SEED });
  const html = ui.table(vedi4(m.state()));
  const angolo = (t) => html.match(new RegExp(`<div class="sn-coppia c-${t}[^"]*"[\\s\\S]*?</div>`))[0];
  assert.match(angolo(0), /<span class="sn-coppia-chi"><span class="squadra" role="img" aria-label="Coppia gialla"><\/span><span class="sn-coppia-nomi"><span>Anna<\/span> <span>e Carla<\/span><\/span><\/span>/);
  assert.match(angolo(1), /<span class="sn-coppia-chi"><span class="squadra b" role="img" aria-label="Coppia azzurra"><\/span><span class="sn-coppia-nomi"><span>Bruno<\/span> <span>e Dario<\/span><\/span><\/span>/);
  const tel = ui.table(vedi4(m.state(), 1));
  assert.doesNotMatch(tel, /sn-coppia-nomi/, 'sul telefono il segno basta');
  assert.match(tel, /aria-label="Coppia gialla"/);
});

test('scopone, regia: la presa dice che cosa si prende, come nella Scopa; «Re bello» con l’opzione', () => {
  const prima = state({ hands: [['D7', 'B1'], ['C10'], ['B9'], ['B10']], table: ['C3', 'S4', 'D10', 'B2'], last: { seat: 3, card: 'B2', take: [], sweep: false, n: 4 }, moveNo: 4 });
  const dopo = scopone.apply(prima, 0, play('D7', 'C3', 'S4'));
  const fr = ui.frames(vedi4(prima), vedi4(dopo));
  assert.equal(fr.length, 2);
  assert.match(ui.moment(fr[0].state), />Anna prende 3 \+ 4 con il 7</);
  const mio = (s, seat) => ({ ...vedi4(s, seat), view: { ...scopone.view(s, seat), showMove: s.last } });
  assert.match(ui.hand(mio(dopo, 0)), />Prendi 3 \+ 4</, 'a chi prende');
  assert.match(ui.hand(mio(dopo, 2)), />Anna prende 3 \+ 4 con il 7</, 'agli altri');
  // il re di denari preso: «Re bello» solo se vale (opzione scelta prima del via)
  const re = (reBello) => {
    const s = scopone.apply(state({ options: { reBello }, hands: [['C10', 'B1'], ['C1'], ['B9'], ['B8']], table: ['D10', 'S2'] }), 0, play('C10', 'D10'));
    return segni(ui.table({ ...vedi4(s), view: { ...scopone.view(s, null), showMove: s.last } }))[`sn-1-${s.last.n}-rebello`];
  };
  assert.deepEqual(re(true), { livello: 2, titolo: 'Re bello', sotto: 'Anna', carte: 'D10' });
  assert.equal(re(false), undefined, 'senza l’opzione niente');
});
