import test from 'node:test';
import assert from 'node:assert/strict';
import rubamazzo, { movesFor } from '../../games/rubamazzo/rules.js';
import { chooseMove } from '../../games/rubamazzo/bot.js';
import ui from '../../games/rubamazzo/ui.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40, rankOf } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => k.toString(16).padStart(32, '0');
const take = (card, ...cards) => ({ type: 'gioca', card, take: cards, ruba: null });
const ruba = (card, seat) => ({ type: 'gioca', card, take: [], ruba: seat });
const lascia = (card) => ({ type: 'gioca', card, take: [], ruba: null });

/** Stato costruito a mano: n giocatori, mazzo vuoto se non detto altrimenti. */
const state = ({ n = 2, options = {}, ...over } = {}) => ({ n, options: { prendeTutte: false, ...options }, phase: 'play', dealer: n - 1, turn: 0, moveNo: 0,
  stock: [], hands: Array.from({ length: n }, () => []), table: [], piles: Array.from({ length: n }, () => []),
  lastTaker: null, last: null, summary: null, ...over });

const allCards = (s) => [...s.stock, ...s.hands.flat(), ...s.table, ...s.piles.flat()];
function checkCards(s){
  const all = allCards(s);
  assert.equal(all.length, 40, 'le carte sono sempre 40');
  assert.equal(new Set(all).size, 40, 'nessuna carta doppia');
}

function playOut(m, pick = (legal) => legal[0], each = () => {}){
  let guard = 0;
  while (!m.status().over){
    const t = m.status().turn;
    m.act(t, pick(m.legal(t), t));
    each(m);
    assert.ok(++guard < 200, 'la partita non finisce');
  }
  return m.status().result;
}

test('rubamazzo: distribuzione a 2, 3 e 4 giocatori — 3 carte a testa e 4 in tavola, comincia chi segue il mazziere', () => {
  for (const n of [2, 3, 4]){
    const s = createMatch(rubamazzo, { seats: n, seed: SEED }).state();
    assert.deepEqual(s.hands.map((h) => h.length), Array(n).fill(3));
    assert.equal(s.table.length, 4);
    assert.equal(s.stock.length, 40 - 4 - 3 * n);
    assert.equal(s.dealer, n - 1);
    assert.equal(s.turn, 0);
    assert.deepEqual(s.piles, Array.from({ length: n }, () => []));
    checkCards(s);
  }
  for (const n of [1, 5]) assert.throws(() => createMatch(rubamazzo, { seats: n, seed: SEED }), RuleError);
  assert.throws(() => createMatch(rubamazzo, { seats: 2, seed: SEED, options: { somme: true } }), RuleError);
  assert.throws(() => createMatch(rubamazzo, { seats: 2, seed: SEED, options: { prendeTutte: 'sì' } }), RuleError);
});

test('rubamazzo: si prende solo la carta di pari valore, una a scelta; mai per somma', () => {
  const s = state({ hands: [['D7', 'C9'], ['B1']], table: ['S7', 'B7', 'S4', 'B5'], stock: ['C1', 'C2'] });
  assert.deepEqual(rubamazzo.legal(s, 0), [take('D7', 'B7'), take('D7', 'S7')], 'il nove non prende quattro più cinque');
  assert.throws(() => rubamazzo.apply(s, 0, take('C9', 'S4', 'B5')), RuleError, 'niente somme');
  assert.throws(() => rubamazzo.apply(s, 0, take('D7', 'B7', 'S7')), RuleError, 'una carta sola');
  const a = rubamazzo.apply(s, 0, take('D7', 'S7'));
  assert.deepEqual(a.piles[0], ['S7', 'D7'], 'la carta giocata in cima');
  assert.deepEqual(a.table, ['B7', 'S4', 'B5']);
  assert.equal(a.lastTaker, 0);
  assert.equal(a.turn, 1);
  assert.deepEqual(s.table, ['S7', 'B7', 'S4', 'B5'], 'apply non modifica lo stato in ingresso');
  // variante: si prendono tutte le carte uguali
  const all = state({ options: { prendeTutte: true }, hands: [['D7'], ['B1']], table: ['S7', 'B7', 'S4'], stock: ['C1', 'C2'] });
  assert.deepEqual(rubamazzo.legal(all, 0), [take('D7', 'B7', 'S7')]);
  assert.deepEqual(rubamazzo.apply(all, 0, take('D7', 'B7', 'S7')).piles[0], ['B7', 'S7', 'D7']);
  assert.deepEqual(movesFor(all, 0), rubamazzo.legal(all, 0));
});

test('rubamazzo: obbligo — chi ha una carta uguale a una in tavola deve prendere (anche rubando); altrimenti cala', () => {
  const s = state({ hands: [['D7', 'C2', 'S9'], ['B1']], table: ['S7', 'B4'], piles: [[], ['C5', 'C9']], stock: ['C1', 'C3'] });
  assert.deepEqual(rubamazzo.legal(s, 0), [take('D7', 'S7'), ruba('S9', 1)], 'il due non si può calare; il nove ruba');
  assert.throws(() => rubamazzo.apply(s, 0, lascia('C2')), RuleError, 'deve prendere');
  assert.throws(() => rubamazzo.apply(s, 0, lascia('D7')), RuleError, 'la carta che prende non si lascia');
  // nessuna presa dalla tavola: si può calare qualunque carta, e il furto è facoltativo
  const free = state({ hands: [['D3', 'S9'], ['B1']], table: ['S7', 'B4'], piles: [[], ['C5', 'C9']], stock: ['C1', 'C3'] });
  assert.deepEqual(rubamazzo.legal(free, 0), [lascia('D3'), ruba('S9', 1), lascia('S9')]);
  const down = rubamazzo.apply(free, 0, lascia('S9'));
  assert.deepEqual(down.table, ['S7', 'B4', 'S9']);
  assert.deepEqual(down.piles[1], ['C5', 'C9'], 'senza furto il mazzetto resta');
  assert.equal(down.lastTaker, null);
});

test('rubamazzo: furto del mazzetto — si prende tutto, la carta giocata va in cima; scelta tra tavola e mazzetti', () => {
  const s = state({ n: 3, turn: 1, hands: [['B1'], ['D9', 'C2'], ['B2']], table: ['S9', 'B4'], piles: [['S1', 'B9'], [], ['C4', 'C3', 'C9']], stock: ['C1', 'C5', 'C6'] });
  assert.deepEqual(rubamazzo.legal(s, 1), [take('D9', 'S9'), ruba('D9', 2), ruba('D9', 0)], 'tavola, oppure uno dei due mazzetti (nell’ordine di gioco)');
  const a = rubamazzo.apply(s, 1, ruba('D9', 2));
  assert.deepEqual(a.piles[1], ['C4', 'C3', 'C9', 'D9']);
  assert.deepEqual(a.piles[2], []);
  assert.deepEqual(a.piles[0], ['S1', 'B9'], 'l’altro mazzetto resta');
  assert.deepEqual(a.table, ['S9', 'B4'], 'la tavola resta');
  assert.equal(a.lastTaker, 1);
  assert.deepEqual(a.last, { seat: 1, card: 'D9', take: [], ruba: 2, stolen: 3, stolenTop: 'C9', n: 1 });
  assert.equal(a.turn, 2);
  // il mazzetto rubato si può rubare di nuovo: ora la cima è il nove giocato
  const again = { ...a, hands: [['B1'], ['C2'], ['S9']], table: ['B4'] };
  assert.deepEqual(rubamazzo.legal(again, 2), [ruba('S9', 0), ruba('S9', 1), lascia('S9')]);
  const b = rubamazzo.apply(again, 2, ruba('S9', 1));
  assert.deepEqual(b.piles[2], ['C4', 'C3', 'C9', 'D9', 'S9']);
  assert.deepEqual(b.piles[1], []);
  assert.throws(() => rubamazzo.apply(s, 1, ruba('D9', 1)), RuleError, 'non si ruba a se stessi');
  assert.throws(() => rubamazzo.apply(s, 1, ruba('C2', 2)), RuleError, 'carta diversa dalla cima');
  assert.throws(() => rubamazzo.apply(state({ hands: [['D9'], ['B1']], table: ['B4'], stock: ['C1', 'C2'] }), 0, ruba('D9', 1)), RuleError, 'mazzetto vuoto');
  assert.throws(() => rubamazzo.apply(s, 1, { type: 'gioca', card: 'D9', take: ['S9'], ruba: 2 }), RuleError, 'non tutte e due le cose');
  assert.throws(() => rubamazzo.apply(s, 0, take('B1')), RuleError, 'non è il suo turno');
  assert.throws(() => rubamazzo.apply(s, 1, take('B2')), RuleError, 'carta non in mano');
  assert.throws(() => rubamazzo.apply(s, 1, { type: 'avanti' }), RuleError);
});

test('rubamazzo: finite le carte se ne danno altre tre, niente in tavola', () => {
  const s = state({ hands: [[], ['B1']], turn: 1, table: ['S3'], stock: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'] });
  const a = rubamazzo.apply(s, 1, lascia('B1'));
  assert.deepEqual(a.hands, [['D1', 'D3', 'D5'], ['D2', 'D4', 'D6']], 'una a testa cominciando da chi segue il mazziere');
  assert.deepEqual(a.table, ['S3', 'B1']);
  assert.deepEqual(a.stock, ['D7', 'D8']);
  assert.equal(a.turn, 0);
});

test('rubamazzo: fine — le carte in tavola a chi ha preso per ultimo (anche rubando), vince chi ha più carte', () => {
  const D = deck40();
  const others = D.filter((c) => rankOf(c) !== 4);                     // 36 carte senza i quattro
  const p0 = [...others.slice(0, 19), 'B4'];                           // 20 carte, in cima il quattro di bastoni
  const table = others.slice(19, 25);                                  // 6 carte, nessun quattro
  const p1 = ['D4', 'C4', ...others.slice(25)];                        // 13 carte
  const s = state({ turn: 1, hands: [[], ['S4']], table, piles: [p0, p1], lastTaker: 0 });
  checkCards(s);
  assert.deepEqual(rubamazzo.legal(s, 1), [ruba('S4', 0), lascia('S4')], 'in tavola nessun quattro: ruba oppure cala');
  // l'ultima presa è un furto: le carte in tavola vanno a chi ha rubato, sotto la cima
  const after = rubamazzo.apply(s, 1, ruba('S4', 0));
  assert.equal(after.phase, 'over');
  assert.deepEqual(after.table, []);
  assert.equal(after.piles[1].at(-1), 'S4', 'la cima resta la carta giocata');
  assert.deepEqual(after.piles[1].slice(0, 6), table, 'le carte della tavola vanno sotto');
  assert.deepEqual(after.summary.rest, { seat: 1, cards: table });
  assert.deepEqual(after.summary.counts, [0, 40]);
  assert.deepEqual(rubamazzo.status(after).result, { points: [0, 40], winners: [1], draw: false });
  assert.deepEqual(rubamazzo.legal(after, 0), []);
  assert.throws(() => rubamazzo.apply(after, 0, lascia('S4')), RuleError);
  checkCards(after);
  // senza il furto le carte in tavola vanno all'ultimo che aveva preso (posto 0)
  const calm = rubamazzo.apply(s, 1, lascia('S4'));
  assert.deepEqual(calm.summary.counts, [27, 13]);
  assert.deepEqual(calm.summary.rest, { seat: 0, cards: [...table, 'S4'] });
  assert.equal(calm.piles[0].at(-1), 'B4');
  // parità: patta tra i primi
  const tie = state({ turn: 1, hands: [[], ['B10']], table: ['C3'], piles: [D.slice(0, 20), D.slice(20, 38)], lastTaker: 1 });
  const t = rubamazzo.apply(tie, 1, lascia('B10'));
  assert.deepEqual(t.summary.counts, [20, 20]);
  assert.deepEqual(rubamazzo.status(t).result, { points: [20, 20], winners: [0, 1], draw: true });
});

test('rubamazzo: partite complete casuali a 2, 3 e 4 giocatori, 40 carte sempre contate', () => {
  for (const n of [2, 3, 4]) for (let k = 0; k < 15; k++){
    const seed = seedOf(k * 7919 + n);
    const rng = createRng(seed);
    const m = createMatch(rubamazzo, { seats: n, seed, options: { prendeTutte: k % 3 === 0 } });
    let moves = 0;
    const r = playOut(m, (legal) => legal[rng.int(legal.length)], (mm) => {
      const s = mm.state();
      checkCards(s);
      moves++;
      if (s.phase === 'play') assert.ok(s.hands[s.turn].length > 0, 'chi è di turno ha carte');
    });
    assert.equal(moves, 36, 'si giocano 36 carte');
    assert.equal(r.points.reduce((a, b) => a + b, 0) + m.state().table.length, 40);
    const top = Math.max(...r.points);
    assert.deepEqual(r.winners, r.points.flatMap((p, i) => (p === top ? [i] : [])));
    assert.equal(r.draw, r.winners.length > 1);
  }
});

test('rubamazzo: le viste mostrano dei mazzetti solo la cima e quante carte; mai le mani altrui, il mazzo, il generatore', () => {
  for (const n of [2, 3, 4]){
    const seed = seedOf(n * 97 + 3);
    const rng = createRng(seed);
    const m = createMatch(rubamazzo, { seats: n, seed });
    while (!m.status().over){
      const s = m.state();
      const tvView = m.view(null), tv = JSON.stringify(tvView);
      assert.equal(tvView.hand, undefined);
      assert.deepEqual(tvView.piles, s.piles.map((p) => ({ count: p.length, top: p.at(-1) ?? null })));
      for (let seat = 0; seat < n; seat++){
        const v = m.view(seat), json = JSON.stringify(v);
        assert.deepEqual(v.hand, s.hands[seat]);
        const visible = new Set([...s.table, ...s.hands[seat], ...s.piles.map((p) => p.at(-1)).filter(Boolean),
          ...(s.last ? [s.last.card, ...s.last.take, s.last.stolenTop].filter(Boolean) : [])]);
        const hidden = [...s.hands.flatMap((h, i) => (i === seat ? [] : h)), ...s.stock, ...s.piles.flatMap((p) => p.slice(0, -1))];
        for (const c of hidden) if (!visible.has(c)) assert.ok(!json.includes(`"${c}"`), `la vista del posto ${seat} contiene ${c}`);
        for (const c of s.hands[seat]) assert.ok(!tv.includes(`"${c}"`), `la vista della TV contiene ${c}`);
        for (const key of ['"stock"', '"rng"', '"hands"']) assert.ok(!json.includes(key) && !tv.includes(key), `la vista contiene ${key}`);
      }
      const t = m.status().turn, l = m.legal(t);
      m.act(t, l[rng.int(l.length)]);
    }
  }
});

test('rubamazzo: stessa partita dal seme e dal registro, ripresa da salvataggio', () => {
  const m = createMatch(rubamazzo, { seats: 3, seed: SEED });
  for (let k = 0; k < 17; k++){ const t = m.status().turn; m.act(t, m.legal(t).at(-1)); }
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  assert.deepEqual(snap.state, m.state(), 'lo stato è solo JSON');
  assert.deepEqual(replay(rubamazzo, snap).state(), m.state());
  assert.notDeepEqual(createMatch(rubamazzo, { seats: 3, seed: seedOf(99) }).state().hands, createMatch(rubamazzo, { seats: 3, seed: SEED }).state().hands);
  const resumed = createMatch(rubamazzo, { saved: snap });
  assert.deepEqual(playOut(resumed), playOut(m));
  assert.deepEqual(resumed.state(), m.state());
});

test('rubamazzo: il computer gioca solo mosse valide e batte mosse a caso', () => {
  let wins = 0;
  const games = 80;
  for (let k = 0; k < games; k++){
    const seed = seedOf(k * 104729 + 17);
    const rng = createRng(seed);
    const m = createMatch(rubamazzo, { seats: 2, seed });
    const bot = k % 2;
    const r = playOut(m, (legal, seat) => (seat === bot ? chooseMove(m.view(bot), legal, { level: k % 4 < 2 ? 'normale' : 'bravo', rnd: rng.next }) : legal[rng.int(legal.length)]));
    if (!r.draw && r.winners[0] === bot) wins++;
  }
  // il rubamazzo dipende molto dalle carte (tre in mano, presa obbligatoria): il margine è minore che nella scopa
  assert.ok(wins >= games * 0.55, `il computer ha vinto ${wins}/${games} contro mosse a caso`);
  for (const n of [3, 4]) for (const level of ['facile', 'normale', 'bravo']){
    const seed = seedOf(n * 1000 + level.length);
    const rng = createRng(seed);
    const m = createMatch(rubamazzo, { seats: n, seed, options: { prendeTutte: level === 'bravo' } });
    playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { level, rnd: rng.next }));
  }
});

test('rubamazzo: il computer ruba il mazzetto più grosso e cala la carta più sicura', () => {
  const view = (over) => ({ seats: 3, seat: 0, handCounts: [3, 3, 3], stockCount: 12, table: [], hand: [], piles: [{ count: 0, top: null }, { count: 0, top: null }, { count: 0, top: null }], ...over });
  const s = (v) => state({ n: 3, hands: [v.hand, ['X1'], ['X2']], table: v.table, piles: v.piles.map((p) => (p.top ? [...Array(p.count - 1).fill('Z'), p.top] : [])) });
  let v = view({ hand: ['D9', 'C4', 'S2'], table: ['B4'], piles: [{ count: 0, top: null }, { count: 2, top: 'C9' }, { count: 9, top: 'B9' }] });
  assert.deepEqual(chooseMove(v, movesFor(s(v), 0)), ruba('D9', 2), 'il mazzetto da nove carte');
  v = view({ hand: ['D9', 'C4', 'S2'], table: ['B4', 'S9'], piles: [{ count: 0, top: null }, { count: 6, top: 'C9' }, { count: 0, top: null }] });
  assert.deepEqual(chooseMove(v, movesFor(s(v), 0)), ruba('D9', 1), 'meglio rubare sei carte che prenderne una');
  // da calare: il cinque (tre cinque visti) è più sicuro del sei (nessuno visto)
  v = view({ hand: ['D5', 'C6'], table: ['B5', 'S5', 'C2'], piles: [{ count: 0, top: null }, { count: 0, top: null }, { count: 0, top: null }] });
  const legal = [lascia('D5'), lascia('C6')];
  for (const level of ['normale', 'bravo']) assert.deepEqual(chooseMove(v, legal, { level }), lascia('D5'));
  assert.equal(chooseMove(v, []), null);
  assert.deepEqual(chooseMove(v, [lascia('D5')]), lascia('D5'));
});

test('rubamazzo: interfaccia — tocchi, gesti (prendi, ruba, lascia: punti d\'arrivo sul tavolo), fotogrammi, fine', () => {
  const members = [{ seat: 0, name: 'Ada' }, { seat: 1, name: 'Pino <b>' }, { seat: 2, name: 'Lella' }];
  const s0 = state({ n: 3, hands: [['D9', 'C3', 'S2'], ['B1'], ['B2']], table: ['S9', 'B4'], piles: [[], ['C4', 'C9'], ['B3', 'B9']], stock: ['C1', 'C5', 'C6', 'C7', 'C8', 'C10'] });
  const st = { table: { members, phase: 'partita' }, me: { seat: 0 }, view: rubamazzo.view(s0, 0), legal: rubamazzo.legal(s0, 0), status: rubamazzo.status(s0) };
  assert.deepEqual(st.legal, [take('D9', 'S9'), ruba('D9', 1), ruba('D9', 2)], 'deve prendere: il tre e il due restano in mano');
  assert.deepEqual(ui.tap(st, 'D9', null), { sel: 'D9' });
  assert.deepEqual(ui.tap(st, 'D9', 'D9'), { sel: 'D9' }, 'più scelte: il secondo tocco non gioca');
  // gesti (10 §4): la carta si lascia sulla carta da prendere, sul mazzetto da rubare o sul tavolo; niente pulsanti
  assert.deepEqual(ui.bersagli(st, ['D9']), ['t:S9', 'p:1', 'p:2']);
  assert.deepEqual(ui.lascia(st, ['D9'], 'p:2', 'D9'), { action: ruba('D9', 2), sel: null }, 'toccato il mazzetto con la carta alzata');
  assert.deepEqual(ui.lascia(st, ['D9'], 'p:1', null), { action: ruba('D9', 1), sel: null });
  assert.deepEqual(ui.lascia(st, ['D9'], 't:S9', null), { action: take('D9', 'S9'), sel: null });
  for (const k of ['t:B4', 'tavolo', 'p:0']) assert.equal(ui.lascia(st, ['D9'], k, null), null, `${k}: torna in mano`);
  assert.deepEqual(ui.bersagli(st, ['C3']), [], 'carta ferma: niente si accende');
  assert.deepEqual(ui.bersagli(st, ['D9', 'C3']), [], 'una carta alla volta');
  assert.deepEqual(ui.tap(st, 'C3', null), { sel: 'C3' }, 'carta che non si può giocare: si alza (PL-B, B5), nessuna mossa');
  assert.ok(!('action' in ui.tap(st, 'C3', 'C3')), 'nemmeno al secondo tocco');
  const hand = ui.hand(st, 'D9');
  assert.ok(!hand.includes('data-play="D9#') && !hand.includes('Prendi') && !hand.includes('Ruba'), 'niente pulsanti di scelta');
  assert.ok(hand.includes('Scegli che cosa prendere'));
  const punti = ui.table(st, 'D9');
  for (const k of ['tavolo', 't:S9', 't:B4', 'p:1', 'p:2']) assert.ok(punti.includes(`data-drop="${k}"`), `${k} disegnato`);
  assert.ok(!punti.includes('data-drop="p:0"'), 'il proprio mazzetto non è un punto d\'arrivo');
  assert.ok(ui.hand(st, null).includes('Devi prendere'));
  assert.ok(ui.hand(st, null).includes('aria-disabled="true"'));
  const html = ui.table(st);
  assert.ok(html.includes('Pino &lt;b&gt;') && !html.includes('Pino <b>'), 'i nomi sono protetti');
  for (const c of ['S9', 'B4', 'C9', 'B9']) assert.ok(html.includes(`data-card="${c}"`), `${c} sul tavolo o in cima a un mazzetto`);
  for (const c of ['C4', 'B3']) assert.ok(!html.includes(`"${c}"`), `${c} è coperta nel mazzetto`);
  // una sola mossa: si evidenzia il bersaglio (il quattro deve prendere, quindi il nove può solo rubare)
  const one = state({ n: 3, hands: [['D9', 'C4'], ['B1'], ['B2']], table: ['B4'], piles: [[], [], ['B3', 'B9']], stock: ['C1', 'C5', 'C6'] });
  const st1 = { ...st, view: rubamazzo.view(one, 0), legal: rubamazzo.legal(one, 0) };
  assert.deepEqual(st1.legal, [ruba('D9', 2), take('C4', 'B4')]);
  assert.ok(/rm-cima rm-scelta/.test(ui.table(st1, 'D9')), 'il mazzetto da rubare');
  assert.ok(/data-card="B4"/.test(ui.table(st1, 'C4')) && ui.table(st1, 'C4').includes('rm-scelta'), 'la carta da prendere');
  assert.ok(!ui.table(st1, null).includes('rm-scelta'));
  assert.deepEqual(ui.tap(st1, 'D9', 'D9'), { action: ruba('D9', 2), sel: null }, 'una sola mossa: il secondo tocco gioca');
  assert.ok(ui.hand(st1, 'D9').includes('Tocca di nuovo'));
  const two = state({ n: 3, hands: [['D9', 'C3'], ['B1'], ['B2']], table: ['B4'], piles: [[], [], ['B3', 'B9']], stock: ['C1', 'C5', 'C6'] });
  const st2 = { ...st, view: rubamazzo.view(two, 0), legal: rubamazzo.legal(two, 0) };
  assert.deepEqual(ui.tap(st2, 'D9', 'D9'), { sel: 'D9' }, 'ruba o cala: due scelte');
  assert.deepEqual(ui.bersagli(st2, ['D9']), ['p:2', 'tavolo']);
  assert.deepEqual(ui.lascia(st2, ['D9'], 'tavolo', 'D9'), { action: lascia('D9'), sel: null }, 'sul tavolo: la carta si lascia');
  assert.ok(ui.hand(st2, 'D9').includes('Scegli che cosa prendere'));
  // fotogrammi: furto e presa si vedono per un attimo, il calo no
  const stole = rubamazzo.apply(s0, 0, ruba('D9', 2));
  const next = { ...st, view: rubamazzo.view(stole, 0), legal: [], status: rubamazzo.status(stole) };
  const fr = ui.frames(st, next);
  assert.equal(fr.length, 2);
  assert.ok(fr[0].ms > 0 && fr[1].state === next);
  assert.deepEqual(fr[0].state.view.piles, st.view.piles, 'nel fotogramma i mazzetti sono quelli di prima');
  const shown = ui.table(fr[0].state);
  assert.ok(shown.includes('rm-rubato') && shown.includes('rm-furto'));
  assert.ok(ui.moment(fr[0].state).match(/(ruba|Rubi) a Lella/), 'il momento dice chi ruba a chi');
  const took = rubamazzo.apply(s0, 0, take('D9', 'S9'));
  const fr2 = ui.frames(st, { ...st, view: rubamazzo.view(took, 0) });
  assert.equal(fr2.length, 2);
  assert.ok(ui.table(fr2[0].state).includes('rm-presa'));
  assert.equal(ui.frames(next, next).length, 1);
  assert.equal(ui.frames(null, next).length, 1);
  const drop = rubamazzo.apply(state({ hands: [['C3'], ['B1']], table: ['B4'], stock: ['C1', 'C2'] }), 0, lascia('C3'));
  assert.equal(ui.frames(st, { ...st, view: rubamazzo.view(drop, 0) }).length, 1);
  // presa che chiude la mano: nel fotogramma si vedono ancora le mani di prima
  const last = state({ hands: [['D9'], ['B1']], table: ['S9'], stock: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'] });
  const lv = { table: { members, phase: 'partita' }, me: { seat: 0 }, view: rubamazzo.view({ ...last, turn: 0, hands: [['D9'], []] }, 0), legal: [] };
  const deal = rubamazzo.apply({ ...last, hands: [['D9'], []] }, 0, take('D9', 'S9'));
  const fr3 = ui.frames(lv, { ...lv, view: rubamazzo.view(deal, 0) });
  assert.deepEqual(fr3[0].state.view.hand, []);
  assert.equal(fr3[0].state.view.stockCount, 6);
  // fine partita
  const fin = createMatch(rubamazzo, { seats: 3, seed: SEED });
  playOut(fin);
  const r = fin.status().result;
  const end = (seat) => ui.result({ table: { members, phase: 'fine' }, me: seat == null ? null : { seat }, view: fin.view(seat), legal: [], status: fin.status() });
  const loser = [0, 1, 2].find((x) => !r.winners.includes(x));
  assert.ok(end(r.winners[0]).includes(r.draw ? 'Patta' : 'Hai vinto'));
  assert.ok(end(loser).includes('Hai perso'));
  assert.ok(end(null).includes(r.draw ? 'Patta tra' : 'Vince'));
  assert.ok(ui.table({ table: { members, phase: 'fine' }, me: null, view: fin.view(null), legal: [], status: fin.status() }).includes('Mazzo finito'));
});

// ---------- «Si prende per somma?» e «Chi deve prendere?» (decisione G13; varianti-regionali.md §2.5 e §4.1) ----------

test('rubamazzo: «Si può prendere la somma?», di base no; con «Sì, come nella Scopa» la carta uguale ha la precedenza e si ruba solo con la carta uguale', () => {
  const o = rubamazzo.options.somma;
  assert.equal(o.default, false, 'decisione dell’utente: solo carte uguali');
  assert.deepEqual(o.names, { false: 'No, solo carte uguali', true: 'Sì, come nella Scopa' });
  const mosse = (options, hands, table, piles) => movesFor(state({ options, hands, table, ...(piles ? { piles } : {}) }), 0);
  // il 5 con 2 e 3 in tavola: senza somma non prende (e si cala), con la somma prende i due
  assert.deepEqual(mosse({}, [['D5'], ['C1']], ['B2', 'S3']), [lascia('D5')]);
  assert.deepEqual(mosse({ somma: true }, [['D5'], ['C1']], ['B2', 'S3']), [take('D5', 'B2', 'S3')]);
  // con la somma più gruppi: si sceglie; la carta uguale ha la precedenza sulla somma
  assert.deepEqual(mosse({ somma: true }, [['D6'], ['C1']], ['B2', 'S4', 'C1', 'S5']), [take('D6', 'B2', 'S4'), take('D6', 'C1', 'S5')]);
  assert.deepEqual(mosse({ somma: true }, [['D5'], ['C1']], ['B2', 'S3', 'C5']), [take('D5', 'C5')], 'c’è il 5: si prende quello');
  // rubare: solo con la carta uguale alla cima, mai per somma
  assert.deepEqual(mosse({ somma: true }, [['D5'], ['C1']], ['B2'], [[], ['S2', 'C3']]), [lascia('D5')], 'il 5 non ruba la cima 3 più il 2');
  assert.deepEqual(mosse({ somma: true }, [['D3'], ['C1']], ['B1', 'S2'], [[], ['S9', 'C3']]), [take('D3', 'B1', 'S2'), ruba('D3', 1)]);
  // l'obbligo vale anche per la presa per somma: il 4 resta in mano
  assert.deepEqual(mosse({ somma: true }, [['D5', 'C4'], ['C1']], ['B2', 'S3']), [take('D5', 'B2', 'S3')]);
  // con prendeTutte e più carte uguali si prendono tutte, come senza somma
  assert.deepEqual(mosse({ somma: true, prendeTutte: true }, [['D5'], ['C1']], ['B5', 'S5', 'B2', 'S3']), [take('D5', 'B5', 'S5')]);
  // la mossa vera: le carte prese vanno nel mazzetto, la carta giocata in cima
  const s = rubamazzo.apply(state({ options: { somma: true }, hands: [['D5'], ['C1']], table: ['B2', 'S3', 'C9'], stock: ['C2'] }), 0, take('D5', 'B2', 'S3'));
  assert.deepEqual(s.piles[0], ['B2', 'S3', 'D5']);
  assert.deepEqual(s.table, ['C9']);
  assert.throws(() => rubamazzo.apply(state({ hands: [['D5'], ['C1']], table: ['B2', 'S3'] }), 0, take('D5', 'B2', 'S3')), RuleError, 'senza somma no');
});

test('rubamazzo: «Chi deve prendere?», di base chi può prendere; con «Solo la carta giocata» si sceglie la carta, ma quella che prende deve prendere', () => {
  const o = rubamazzo.options.obbligo;
  assert.equal(o.default, 'chi');
  assert.deepEqual(o.names, { chi: 'Chi può prendere', carta: 'Solo la carta giocata' });
  const mosse = (options, hands, table, piles) => movesFor(state({ options, hands, table, ...(piles ? { piles } : {}) }), 0).map((m) => `${m.card}:${m.take.join('+') || '-'}:${m.ruba ?? '-'}`).sort();
  const hands = [['D5', 'B10', 'S7'], ['C1']], table = ['C5', 'B2'], piles = [[], ['S1', 'C10']];
  // chi può prendere (motore di prima): il 5 prende o il re ruba; il 7 non si cala
  assert.deepEqual(mosse({}, hands, table, piles), ['B10:-:1', 'D5:C5:-']);
  assert.deepEqual(mosse({ obbligo: 'chi' }, hands, table, piles), ['B10:-:1', 'D5:C5:-']);
  // solo la carta giocata: il 5 deve prendere; il re ruba o si cala; il 7 si cala
  assert.deepEqual(mosse({ obbligo: 'carta' }, hands, table, piles), ['B10:-:-', 'B10:-:1', 'D5:C5:-', 'S7:-:-']);
  // la carta che prende dalla tavola può anche rubare (agimeg), ma non si cala
  assert.deepEqual(mosse({ obbligo: 'carta' }, [['D5', 'S7'], ['C1']], ['C5'], [[], ['S1', 'B5']]), ['D5:-:1', 'D5:C5:-', 'S7:-:-']);
  // con la somma: la carta che prende per somma deve prendere
  assert.deepEqual(mosse({ obbligo: 'carta', somma: true }, [['D5', 'S7'], ['C1']], ['B2', 'S3']), ['D5:B2+S3:-', 'S7:-:-']);
  assert.throws(() => rubamazzo.apply(state({ options: { obbligo: 'carta' }, hands, table, piles }), 0, lascia('D5')), RuleError);
  assert.equal(rubamazzo.apply(state({ options: { obbligo: 'carta' }, hands, table, piles, stock: ['C2', 'C3'] }), 0, lascia('S7')).table.includes('S7'), true);
});

test('rubamazzo con somma e «Solo la carta giocata»: partite complete, 40 carte, viste senza carte nascoste, computer con sole mosse valide', () => {
  for (const options of [{ somma: true }, { obbligo: 'carta' }, { somma: true, obbligo: 'carta', prendeTutte: true }]) for (const n of [2, 3, 4]){
    const seed = seedOf(n * 131 + Object.keys(options).length);
    const rng = createRng(seed);
    const m = createMatch(rubamazzo, { seats: n, seed, options });
    while (!m.status().over){
      const s = m.state();
      checkCards(s);
      for (let seat = 0; seat < n; seat++){
        const json = JSON.stringify(m.view(seat));
        const visible = new Set([...s.table, ...s.hands[seat], ...s.piles.map((p) => p.at(-1)).filter(Boolean), ...(s.last ? [s.last.card, ...s.last.take, s.last.stolenTop].filter(Boolean) : [])]);
        for (const c of [...s.hands.flatMap((h, i) => (i === seat ? [] : h)), ...s.stock, ...s.piles.flatMap((p) => p.slice(0, -1))]) if (!visible.has(c)) assert.ok(!json.includes(`"${c}"`), `${c} nella vista del posto ${seat}`);
      }
      const t = m.status().turn, l = m.legal(t);
      m.act(t, t === 0 ? chooseMove(m.view(t), l, { level: 'bravo' }) : l[rng.int(l.length)]);
    }
    assert.equal(m.status().result.points.reduce((a, b) => a + b, 0), 40);
  }
  // con la somma, fra due prese per somma il computer sceglie una delle due
  const view = { seat: 0, seats: 2, hand: ['D6'], table: ['B2', 'S4', 'C1', 'S5'], piles: [{ count: 0, top: null }, { count: 0, top: null }], handCounts: [1, 3], stockCount: 10, rules: { somma: true } };
  const legal = [take('D6', 'B2', 'S4'), take('D6', 'C1', 'S5')];
  assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(chooseMove(view, legal))));
});

test('rubamazzo, interfaccia con la somma: la carta in tavola in più prese fa scegliere il gruppo', () => {
  const members = [{ seat: 0, name: 'Ada' }, { seat: 1, name: 'Pino' }];
  const s = state({ options: { somma: true }, hands: [['D6', 'C9'], ['B1']], table: ['B2', 'S4', 'C1', 'S5', 'D3', 'C3'], stock: ['C5', 'C6'] });
  const st = { table: { members, phase: 'partita' }, me: { seat: 0 }, view: rubamazzo.view(s, 0), legal: rubamazzo.legal(s, 0), status: rubamazzo.status(s) };
  const sei = movesOf6(st);
  assert.ok(sei.length >= 3);
  // il due sta in più prese (2+4, 2+1+3 con il tre di denari, 2+1+3 con quello di coppe): si sceglie il gruppo
  const r = ui.lascia(st, ['D6'], 't:B2');
  assert.deepEqual(r, { sel: { carta: 'D6', su: 'B2' } });
  const hand = ui.hand(st, r.sel);
  assert.match(hand, /Scegli la presa/);
  assert.match(hand, /class="rm-gruppo"[^>]*data-drop="g:\d+"/);
  assert.ok(ui.bersagli(st, ['D6']).some((k) => /^g:/.test(k)), 'i gruppi sono punti d’arrivo');
  const i = sei.findIndex((m) => m.take.join() === 'B2,S4');
  assert.deepEqual(ui.lascia(st, ['D6'], `g:${i}`), { action: sei[i], sel: null });
  assert.deepEqual(ui.keep(st, r.sel), r.sel, 'la scelta del gruppo resta aperta');
  assert.deepEqual(ui.alzate(r.sel), ['D6']);
  // il cinque sta in una presa sola (1 + 5): prende subito
  const cinque = sei.filter((m) => m.take.includes('S5'));
  assert.equal(cinque.length, 1);
  assert.deepEqual(ui.lascia(st, ['D6'], 't:S5'), { action: cinque[0], sel: null });
  // senza somma niente gruppi
  const plain = state({ hands: [['D9'], ['B1']], table: ['S9'], stock: ['C5', 'C6'] });
  const sp = { ...st, view: rubamazzo.view(plain, 0), legal: rubamazzo.legal(plain, 0) };
  assert.ok(!ui.bersagli(sp, ['D9']).some((k) => /^g:/.test(k)));
});
function movesOf6(st){ return st.legal.filter((a) => a.card === 'D6'); }

// ---------- Regia della TV (13/12) ----------
const segni = (html) => Object.fromEntries([...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)].map(([, a]) => {
  const at = Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]));
  return [at.k.replace(/^scena-/, ''), { livello: Number(at.livello), titolo: at.titolo, sotto: at.sotto ?? '', carte: at.carte ?? '' }];
}));
const gente = (n) => Array.from({ length: n }, (_, seat) => ({ seat, name: ['Anna', 'Bruno', 'Carla', 'Dario'][seat] }));
const vedi = (s, seat = null) => ({ table: { members: gente(s.n), phase: s.phase === 'over' ? 'fine' : 'partita' }, me: seat == null ? null : { seat },
  view: rubamazzo.view(s, seat), legal: seat == null ? [] : rubamazzo.legal(s, seat), status: rubamazzo.status(s) });
const posto = (html, seat) => html.match(new RegExp(`<div class="t-posto rm-posto[^"]*" data-k="rm-posto-${seat}">[\\s\\S]*?(?=<div class="t-posto rm-posto|<div class="t-centro)`))[0];

test('rubamazzo, regia: sulla TV il mazzetto ha il conto con la parola («12 carte») e «In testa» su chi ne ha di più, se è uno solo', () => {
  const s = state({ n: 3, hands: [['D1'], ['C2'], ['S3']], table: ['B4'], stock: ['C1', 'C5', 'C6'],
    piles: [['B1', 'B2', 'B3', 'D4', 'D5'], ['C3'], []] });
  const html = ui.table(vedi(s));
  assert.match(posto(html, 0), /<span class="rm-dati"><span class="conta piccola rm-conta"[^>]*>[\s\S]*?<b class="conta-n">5<\/b> <span class="conta-parola">carte<\/span>[\s\S]*?<span class="stato-etichetta tono-ok targhetta rm-testa">[\s\S]*?In testa/);
  assert.match(posto(html, 1), /<b class="conta-n">1<\/b> <span class="conta-parola">carta<\/span>/, 'una carta: «1 carta»');
  assert.match(posto(html, 2), /class="rm-vuoto"[\s\S]*?<b class="conta-n">0<\/b> <span class="conta-parola">carte<\/span>/, 'il mazzetto vuoto: il posto piccolo e «0 carte»');
  assert.equal((html.match(/In testa/g) || []).length, 1, 'una targhetta sola');
  assert.match(posto(html, 0), /aria-label="Mazzetto di Anna: 5 carte prese"/, 'per chi legge con la voce, com’era');
  // a pari merito nessuno è in testa; a zero nemmeno
  assert.doesNotMatch(ui.table(vedi({ ...s, piles: [['B1', 'B2'], ['C3', 'C4'], []] })), /In testa/);
  assert.doesNotMatch(ui.table(vedi({ ...s, piles: [[], [], []] })), /In testa/);
  // sul telefono com'era: niente parola «carte», niente targhetta, il conto con «carte prese»
  const tel = ui.table(vedi(s, 1));
  assert.doesNotMatch(tel, /rm-dati|In testa/);
  assert.match(posto(tel, 0), /<span class="conta-parola">carte prese<\/span>/);
});

test('rubamazzo, regia: il mazzo sta nella barra della TV («24 nel mazzo», poi «Ultima mano»), non più sotto la tavola; sul telefono dove era', () => {
  const m = createMatch(rubamazzo, { seats: 2, seed: SEED });
  const tv = vedi(m.state());
  const barra = ui.avanza(tv);
  assert.equal(barra.length, 1);
  assert.match(barra[0], /^<span class="conta conta-lunga" data-k="conta-mazzo" role="img" aria-label="30 carte nel mazzo">[\s\S]*<b class="conta-n">30<\/b> <span class="conta-parola">nel mazzo<\/span>/);
  assert.doesNotMatch(ui.table(tv), /rm-mazzo/, 'sulla TV al centro solo la tavola');
  assert.match(ui.table(vedi(m.state(), 0)), /<span class="rm-mazzo">/, 'sul telefono il mazzo resta sotto la tavola');
  const ultima = state({ hands: [['D1'], ['C2']], table: ['B4'], last: { seat: 1, card: 'C9', take: [], ruba: null, stolen: 0, stolenTop: null, n: 33 } });
  assert.deepEqual(ui.avanza(vedi(ultima)), ['<span class="avanza-traguardo">Ultima mano</span>']);
  assert.match(ui.table(vedi(ultima, 0)), /Ultima mano/, 'sul telefono la targhetta di sempre');
  playOut(m);
  assert.deepEqual(ui.avanza(vedi(m.state())), [], 'a partita finita niente');
});

test('rubamazzo, regia: «Comincia Anna» finché nessuno ha giocato; «Carte nuove» e «Ultima mano» una volta, dopo il fotogramma della presa', () => {
  const m = createMatch(rubamazzo, { seats: 3, seed: SEED });
  for (const seat of [null, 0, 2]){
    const html = ui.table(vedi(m.state(), seat));
    assert.deepEqual(segni(html.slice(html.indexOf('rm-centro')))['rubamazzo-avvio-1'], { livello: 2, titolo: seat === 0 ? 'Cominci tu' : 'Comincia Anna', sotto: '', carte: '' }, `posto ${seat}: una partita sola, niente «Smazzata»`);
  }
  m.act(0, m.legal(0)[0]);
  assert.equal(segni(ui.table(vedi(m.state())))['rubamazzo-avvio-1'], undefined, 'dopo la prima carta non c’è più');
  // l'ultima carta della mano prende: si danno tre carte a testa, nel mazzo ne restano 3
  const last = { seat: 0, card: 'B2', take: [], ruba: null, stolen: 0, stolenTop: null, n: 5 };
  const prima = state({ hands: [[], ['D9']], turn: 1, table: ['S9', 'B2'], stock: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C10'], last, moveNo: 5 });
  const dopo = rubamazzo.apply(prima, 1, take('D9', 'S9'));
  assert.deepEqual(dopo.hands.map((h) => h.length), [3, 3]);
  assert.deepEqual(segni(ui.table(vedi(dopo)))['rm-nuove-3'], { livello: 2, titolo: 'Carte nuove', sotto: '', carte: '' });
  const fr = ui.frames(vedi(prima), vedi(dopo));
  assert.equal(fr.length, 2);
  assert.deepEqual(Object.keys(segni(ui.table(fr[0].state))).filter((k) => /nuove|ultima/.test(k)), [], 'nel fotogramma della presa no');
  assert.ok(segni(ui.table(fr[1].state))['rm-nuove-3'], 'dopo sì');
  const dopo2 = rubamazzo.apply(dopo, 0, rubamazzo.legal(dopo, 0)[0]);
  assert.deepEqual(Object.keys(segni(ui.table(vedi(dopo2)))).filter((k) => /nuove|ultima/.test(k)), [], 'dopo la prima carta della mano nuova non c’è più');
  // le ultime carte del mazzo: «Ultima mano», non anche «Carte nuove»
  const fine = rubamazzo.apply({ ...prima, stock: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'] }, 1, take('D9', 'S9'));
  assert.equal(fine.stock.length, 0);
  const sf = segni(ui.table(vedi(fine)));
  assert.deepEqual(sf['rm-ultima-mano'], { livello: 2, titolo: 'Ultima mano', sotto: '', carte: '' });
  assert.equal(Object.keys(sf).filter((k) => /nuove/.test(k)).length, 0);
});

test('rubamazzo, regia: «Mazzo rubato» dice quante carte aveva il mazzetto (last.stolen), uguale per tutti', () => {
  const s0 = state({ n: 3, hands: [['D9', 'C4'], ['B1'], ['B2']], table: ['B4'], piles: [[], [], ['B3', 'C7', 'S7', 'B9']], stock: ['C1', 'C5', 'C6'] });
  const s1 = rubamazzo.apply(s0, 0, ruba('D9', 2));
  assert.equal(s1.last.stolen, 4);
  for (const seat of [null, 0, 1]){
    const fr = ui.frames(vedi(s0, seat), vedi(s1, seat));
    assert.deepEqual(segni(ui.table(fr[0].state))[`rm-${s1.last.n}-furto-2`], { livello: 2, titolo: 'Mazzo rubato', sotto: '4 carte', carte: 'D9' }, `posto ${seat}`);
  }
  const uno = rubamazzo.apply({ ...s0, piles: [[], [], ['B9']] }, 0, ruba('D9', 2));
  assert.equal(segni(ui.table(ui.frames(vedi({ ...s0, piles: [[], [], ['B9']] }), vedi(uno))[0].state))[`rm-${uno.last.n}-furto-2`].sotto, '1 carta');
});

test('rubamazzo, regia: a partita finita un fotogramma fa vedere a chi vanno le ultime carte, prima del pannello della fine', () => {
  // Bruno ha preso per ultimo; Anna cala l'ultima carta: in tavola restano due carte e vanno a Bruno
  const last = { seat: 1, card: 'C9', take: ['S9'], ruba: null, stolen: 0, stolenTop: null, n: 33 };
  const prima = state({ hands: [['D3'], []], table: ['B4'], piles: [['D1'], ['B9', 'S9', 'C9']], lastTaker: 1, last, moveNo: 33 });
  const dopo = rubamazzo.apply(prima, 0, lascia('D3'));
  assert.equal(dopo.phase, 'over');
  assert.deepEqual(dopo.summary.rest, { seat: 1, cards: ['B4', 'D3'] });
  const fr = ui.frames(vedi(prima), vedi(dopo));
  assert.equal(fr.length, 2, 'il fotogramma delle ultime carte, poi la fine');
  const [u, f] = fr;
  assert.equal(u.ms, 1800);
  assert.equal(f.state.view.phase, 'over');
  assert.equal(u.state.table.phase, 'partita', 'niente pannello della fine nel fotogramma');
  assert.deepEqual(u.state.view.table, ['B4', 'D3']);
  assert.deepEqual(u.state.view.piles[1], { count: 3, top: 'C9' }, 'il mazzetto di Bruno ancora senza le ultime carte, con la stessa cima');
  const html = ui.table(u.state);
  for (const c of ['B4', 'D3']) assert.match(html, new RegExp(`class="carta[^"]*rm-presa presa[^"]*"[^>]*data-card="${c}"`), `${c} va a Bruno`);
  assert.match(posto(html, 1), /class="t-posto rm-posto p-alto prende"/, 'il posto di Bruno ha l’anello di chi prende');
  assert.doesNotMatch(html, /Mazzo finito|rm-mazzo|scena-segno/, 'nessuna scena, niente mazzo');
  assert.match(ui.moment(u.state), />Le ultime 2 carte vanno a Bruno</);
  assert.deepEqual(ui.avanza(u.state), []);
  // sul telefono: a Bruno «vanno a te», ad Anna il nome
  assert.match(ui.hand(ui.frames(vedi(prima, 1), vedi(dopo, 1))[0].state), />Le ultime 2 carte vanno a te</);
  assert.match(ui.hand(ui.frames(vedi(prima, 0), vedi(dopo, 0))[0].state), />Le ultime 2 carte vanno a Bruno</);
  // l'ultima carta prende: prima la presa, poi le carte rimaste («L’ultima carta va ad Anna»)
  const p2 = state({ hands: [['D4'], []], table: ['B4', 'S2'], piles: [['D1'], ['B9']], lastTaker: 1, last, moveNo: 33 });
  const d2 = rubamazzo.apply(p2, 0, take('D4', 'B4'));
  const fr2 = ui.frames(vedi(p2), vedi(d2));
  assert.equal(fr2.length, 3);
  assert.ok(fr2[0].state.view.showMove && !fr2[0].state.view.ultime, 'prima la presa');
  assert.match(ui.moment(fr2[1].state), />L’ultima carta va ad Anna</);
  // senza carte rimaste in tavola niente fotogramma in più
  const p3 = state({ hands: [['D4'], []], table: ['B4'], piles: [['D1'], ['B9']], lastTaker: 1, last, moveNo: 33 });
  assert.equal(ui.frames(vedi(p3), vedi(rubamazzo.apply(p3, 0, take('D4', 'B4')))).length, 2);
});
