import test from 'node:test';
import assert from 'node:assert/strict';
import ts, { thirdsOf, trickWinner, playable, combos, comboCards, scoreDeal, STRENGTH, manoPovera } from '../../games/tressette/rules.js';
import { chooseMove } from '../../games/tressette/bot.js';
import ui, { accusaText, parseCombo, sortHand } from '../../games/tressette/ui.js';
import { createMatch, replay, resolveOptions, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40 } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const t = (...cards) => cards.map((card, seat) => ({ seat, card }));
const seedOf = (k) => (k * 104729 + 31).toString(16).padStart(32, '0');

/** Stato costruito a mano: mani e monte dati, posto 0 di mano. */
function crafted(n, hands, { options = {}, stock = [] } = {}){
  const s = ts.setup({ seats: n, options: resolveOptions(ts, options), rng: createRng(SEED) });
  s.hands = hands.map((h) => h.slice());
  s.stock = stock.slice();
  return s;
}
/** Le 40 carte divise: il posto 0 riceve `first` più carte in ordine di mazzo, gli altri le successive; il resto è monte. */
function partition(n, first){
  const rest = deck40().filter((c) => !first.includes(c));
  const hands = [first.concat(rest.splice(0, 10 - first.length))];
  for (let k = 1; k < n; k++) hands.push(rest.splice(0, 10));
  return { hands, stock: rest };
}
const turnOf = (s) => ts.status(s).turn;
const playFirst = (s) => { const seat = turnOf(s); return ts.apply(s, seat, ts.legal(s, seat).find((a) => a.type === 'gioca' && !a.segnale)); };

/** Gioca fino alla fine; pick(legal, seat). Restituisce risultato e riepiloghi delle smazzate. */
function playOut(m, pick){
  const deals = [];
  let guard = 0;
  while (!m.status().over){
    const seat = m.status().turn ?? 0;                 // a fine smazzata «avanti» può premerlo chiunque
    m.act(seat, pick(m.legal(seat), seat));
    const s = m.state();
    if (s.phase !== 'play' && s.summary && deals.at(-1) !== s.summary) deals.push(s.summary);
    assert.ok(++guard < 6000, 'la partita non finisce');
  }
  return { result: m.status().result, deals };
}
const random = (rng) => (legal) => legal[rng.int(legal.length)];

test('tressette: forza delle carte e chi prende', () => {
  const order = [3, 2, 1, 10, 9, 8, 7, 6, 5, 4];
  for (let i = 1; i < order.length; i++) assert.ok(STRENGTH[order[i - 1]] > STRENGTH[order[i]], `${order[i - 1]} batte ${order[i]}`);
  assert.equal(trickWinner(t('D4', 'D3', 'D2', 'D1')), 1, 'il tre batte tutto');
  assert.equal(trickWinner(t('C1', 'C10', 'C2', 'C9')), 2, 'il due batte asso e re');
  assert.equal(trickWinner(t('S10', 'S9', 'S8', 'S7')), 0, 're, cavallo, fante, sette');
  assert.equal(trickWinner(t('B5', 'D3', 'C3', 'S3')), 0, 'senza briscola prende solo il seme d’uscita');
  assert.equal(trickWinner(t('B5', 'B4')), 0);
  assert.equal(trickWinner(t('B5', 'B6')), 1);
});

test('tressette: punti in terzi, ultima presa, 11 punti a smazzata', () => {
  assert.equal(deck40().reduce((a, c) => a + thirdsOf(c), 0), 32, '10 punti e 2/3 nelle carte');
  assert.deepEqual(['D1', 'D2', 'D3', 'D10', 'D9', 'D8', 'D7', 'D4'].map(thirdsOf), [3, 1, 1, 1, 1, 1, 0, 0]);
  for (let a = 0; a <= 32; a++){
    // Wikipedia scarta i terzi e poi aggiunge l'ultima presa, pagat arrotonda il totale: stesso risultato
    assert.equal(Math.floor(a / 3) + 1, Math.floor((a + 3) / 3));
    for (const lastTeam of [0, 1]){
      const won = [[], []];
      let left = a;
      for (const c of deck40()){ const th = thirdsOf(c); if (th && left >= th){ won[0].push(c); left -= th; } else won[1].push(c); }
      if (left) continue;                            // somma non componibile con queste carte
      const sum = scoreDeal({ won, lastTeam, accuse: [0, 0] });
      assert.equal(sum.points[0] + sum.points[1], 11, `${a} terzi: in tutto 11`);
    }
  }
  const sum = scoreDeal({ won: [['D1', 'C1', 'D3', 'S10'], deck40().filter((c) => !['D1', 'C1', 'D3', 'S10'].includes(c))], lastTeam: 0, accuse: [3, 4] });
  assert.deepEqual(sum.thirds, [8, 24]);
  assert.deepEqual(sum.cards, [3, 8], '8 terzi + ultima presa = 3 punti e 2/3 → 3');
  assert.deepEqual(sum.points, [6, 12], 'le accuse si sommano');
});

test('tressette: distribuzione in quattro e in due, comincia chi segue il mazziere', () => {
  for (const [n, stock] of [[4, 0], [2, 20]]){
    const s = createMatch(ts, { seats: n, seed: SEED }).state();
    assert.deepEqual(s.hands.map((h) => h.length), Array(n).fill(10));
    assert.equal(s.stock.length, stock);
    assert.equal(new Set([...s.stock, ...s.hands.flat()]).size, 40, 'nessuna carta doppia o mancante');
    assert.equal(s.dealer, n - 1);
    assert.equal(ts.status(s).turn, 0);
  }
  assert.throws(() => createMatch(ts, { seats: 3, seed: SEED }), RuleError);
  assert.throws(() => createMatch(ts, { seats: 4, seed: SEED, options: { punti: 25 } }), RuleError);
  assert.throws(() => createMatch(ts, { seats: 4, seed: SEED, options: { cappotto: 'doppio' } }), RuleError);
});

test('tressette: obbligo di rispondere al seme; chi non ha il seme gioca quello che vuole', () => {
  const s0 = crafted(4, [['D4', 'D5', 'C1'], ['D9', 'S2', 'S3'], ['C10', 'S4', 'B4'], ['B1', 'B2', 'B3']]);
  assert.equal(ts.legal(s0, 0).filter((a) => !a.segnale).length, 3, 'chi esce gioca qualsiasi carta');
  assert.deepEqual(ts.legal(s0, 1), [], 'non è il suo turno');
  const s1 = ts.apply(s0, 0, { type: 'gioca', card: 'D4' });
  assert.deepEqual(ts.legal(s1, 1), [{ type: 'gioca', card: 'D9' }], 'ha denari: deve rispondere, e non fa segnali');
  assert.throws(() => ts.apply(s1, 1, { type: 'gioca', card: 'S3' }), (e) => e instanceof RuleError && e.code === 'seme');
  const s2 = ts.apply(s1, 1, { type: 'gioca', card: 'D9' });
  assert.equal(ts.legal(s2, 2).length, 3, 'senza denari: qualsiasi carta');
  const s3 = ts.apply(ts.apply(s2, 2, { type: 'gioca', card: 'C10' }), 3, { type: 'gioca', card: 'B3' });
  assert.equal(s3.lastTrick.winner, 1, 'il cavallo di denari batte il quattro; il tre di bastoni non conta');
  assert.equal(turnOf(s3), 1, 'chi prende esce');
  assert.equal(s0.hands[0].length, 3, 'apply non modifica lo stato dato');
  assert.deepEqual(playable(['D1', 'C2'], [{ seat: 0, card: 'S4' }]), ['D1', 'C2']);
});

test('tressette: segnali di chi esce (busso, striscio, volo) e varianti', () => {
  const hands = [['D4', 'D5', 'C1'], ['D9', 'S2', 'S3'], ['C10', 'S4', 'B4'], ['B1', 'B2', 'B3']];
  const sig = (s, card) => ts.legal(s, 0).filter((a) => a.card === card && a.segnale).map((a) => a.segnale);
  const all = crafted(4, hands);
  assert.deepEqual(sig(all, 'D4'), ['busso', 'striscio'], 'ha altri denari: niente volo');
  assert.deepEqual(sig(all, 'C1'), ['busso', 'volo'], 'ultima di coppe: niente striscio');
  assert.deepEqual(sig(crafted(4, hands, { options: { segnali: 'busso e volo' } }), 'D4'), ['busso']);
  assert.deepEqual(sig(crafted(4, hands, { options: { segnali: 'nessuno' } }), 'C1'), []);
  assert.throws(() => ts.apply(all, 0, { type: 'gioca', card: 'C1', segnale: 'striscio' }), RuleError, 'segnale falso');
  const led = ts.apply(all, 0, { type: 'gioca', card: 'D4', segnale: 'busso' });
  assert.deepEqual(led.trick[0], { seat: 0, card: 'D4', segnale: 'busso' });
  assert.equal(JSON.stringify(ts.view(led, null).trick).includes('busso'), true, 'il segnale è pubblico');
  assert.throws(() => ts.apply(led, 1, { type: 'gioca', card: 'D9', segnale: 'volo' }), RuleError, 'solo chi esce');
  const two = crafted(2, [['D4', 'D5', 'C1'], ['D9', 'S2', 'S3']]);
  assert.equal(ts.legal(two, 0).some((a) => a.segnale), false, 'in due niente segnali');
});

test('tressette: accuse possibili in una mano', () => {
  const ids = (hand) => combos(hand).map((c) => c.id).sort();
  assert.deepEqual(ids(['D1', 'C1', 'S1', 'B7']), ['tre-1-B']);
  assert.deepEqual(ids(['D3', 'C3', 'S3', 'B3', 'D2']), ['quattro-3']);
  assert.deepEqual(ids(['C1', 'C2', 'C3', 'S1']), ['napoletana-C']);
  assert.deepEqual(ids(['D1', 'D2', 'D3', 'C3', 'S3']), ['napoletana-D', 'tre-3-B'], 'una carta può stare in due accuse');
  assert.deepEqual(ids(['D1', 'D2', 'C3', 'S10']), []);
  assert.deepEqual(combos(['D1', 'D2', 'D3', 'C3', 'S3']).map((c) => c.points).sort(), [3, 3]);
  assert.deepEqual(comboCards({ kind: 'tre', rank: 1, suit: 'B' }), ['D1', 'C1', 'S1']);
  assert.deepEqual(comboCards({ kind: 'napoletana', suit: 'S' }), ['S1', 'S2', 'S3']);
});

test('tressette: accuse obbligatorie — le segna il tavolo alla prima giocata e contano a fine smazzata', () => {
  const { hands } = partition(4, ['D1', 'D2', 'D3', 'C3', 'S3']);   // il posto 3 riceve tutti i bastoni: napoletana
  let s = crafted(4, hands);
  assert.deepEqual(ts.view(s, 0).pending.map((a) => a.id).sort(), ['napoletana-D', 'tre-3-B'], 'il giocatore sa che cosa verrà accusato');
  assert.deepEqual(ts.view(s, null).accuse, [], 'prima di giocare non si sa niente');
  assert.equal(ts.legal(s, 0).some((a) => a.type === 'accusa'), false, 'nessuna mossa da fare a mano');
  assert.throws(() => ts.apply(s, 0, { type: 'accusa', combo: 'napoletana-D' }), RuleError);
  s = playFirst(s);
  assert.deepEqual(s.accuse.map((a) => [a.seat, a.kind, a.suit, a.points]).sort(), [[0, 'napoletana', 'D', 3], [0, 'tre', 'B', 3]]);
  while (s.phase === 'play') s = playFirst(s);
  assert.deepEqual(s.accuse.filter((a) => a.seat === 3).map((a) => a.kind), ['napoletana'], 'anche il posto 3');
  assert.deepEqual(s.summary.accuse, [6, 3]);
  assert.equal(s.summary.points[0] + s.summary.points[1], 11 + 9);
  assert.deepEqual(s.scores, s.summary.points);
  const none = (() => { let x = crafted(4, hands, { options: { accuse: 'no' } }); while (x.phase === 'play') x = playFirst(x); return x; })();
  assert.deepEqual(none.accuse, [], 'variante senza accuse');
  assert.equal(none.summary.points[0] + none.summary.points[1], 11);
});

test('tressette: accuse facoltative — solo al primo turno, prima di giocare la carta', () => {
  const { hands } = partition(4, ['D1', 'D2', 'D3', 'C3', 'S3']);
  let s = crafted(4, hands, { options: { accuse: 'facoltative' } });
  const acc = (x, seat) => ts.legal(x, seat).filter((a) => a.type === 'accusa').map((a) => a.combo).sort();
  assert.deepEqual(acc(s, 0), ['napoletana-D', 'tre-3-B']);
  s = ts.apply(s, 0, { type: 'accusa', combo: 'napoletana-D' });
  assert.equal(s.turn, 0, 'accusare non passa il turno');
  assert.deepEqual(acc(s, 0), ['tre-3-B'], 'la stessa accusa non si ripete');
  assert.throws(() => ts.apply(s, 0, { type: 'accusa', combo: 'napoletana-D' }), RuleError);
  assert.throws(() => ts.apply(s, 0, { type: 'accusa', combo: 'napoletana-C' }), RuleError, 'accusa che non c’è');
  s = ts.apply(s, 0, { type: 'gioca', card: 'D4' });
  assert.deepEqual(s.accuse.map((a) => a.kind), ['napoletana'], 'chi gioca senza accusare ci rinuncia');
  s = ts.apply(s, 1, { type: 'gioca', card: 'D9' });
  s = ts.apply(s, 2, ts.legal(s, 2)[0]);
  assert.deepEqual(acc(s, 3), ['napoletana-B']);
  s = ts.apply(s, 3, ts.legal(s, 3).find((a) => a.type === 'gioca'));
  for (let seat = 0; seat < 4; seat++) assert.deepEqual(acc(s, seat), [], 'dopo la prima presa niente accuse in quattro');
});

test('tressette in due: chi prende pesca per primo, la carta pescata si mostra, accuse con la carta pescata', () => {
  const hands = [['C3', 'D1', 'D2', 'S1', 'B1', 'S4', 'S5', 'S6', 'B4', 'B5'], ['C4', 'C5', 'S8', 'S9', 'S10', 'B7', 'B8', 'B9', 'B10', 'D4']];
  const stock = ['D3', 'C10', 'C9', 'C8'];
  for (const accuse of ['facoltative', 'obbligatorie']){
    let s = crafted(2, hands, { options: { accuse }, stock });
    if (accuse === 'facoltative') assert.deepEqual(ts.legal(s, 0).filter((a) => a.type === 'accusa').map((a) => a.combo), ['tre-1-C'], 'tre assi prima della prima presa');
    s = ts.apply(s, 0, { type: 'gioca', card: 'C3' });         // facoltative: non accusa i tre assi e ci rinuncia
    assert.deepEqual(ts.legal(s, 1).map((a) => a.card), ['C4', 'C5'], 'anche in due si risponde al seme');
    s = ts.apply(s, 1, { type: 'gioca', card: 'C4' });
    assert.equal(s.lastTrick.winner, 0);
    assert.deepEqual(s.draws, [{ seat: 0, card: 'D3' }, { seat: 1, card: 'C10' }], 'pesca prima chi ha preso');
    assert.deepEqual(s.stock, ['C9', 'C8']);
    assert.deepEqual(s.hands.map((h) => h.length), [10, 10]);
    assert.deepEqual(ts.view(s, 1).draws, s.draws, 'la carta pescata si mostra all’altro');
    if (accuse === 'facoltative'){
      assert.deepEqual(ts.legal(s, 0).filter((a) => a.type === 'accusa').map((a) => a.combo), ['napoletana-D'], 'solo accuse con la carta pescata');
      s = ts.apply(s, 0, { type: 'accusa', combo: 'napoletana-D' });
    } else {
      assert.deepEqual(ts.view(s, 0).pending.map((a) => a.id), ['napoletana-D']);
      assert.deepEqual(ts.view(s, 1).pending, [], 'l’altro non vede le accuse in arrivo');
      s = ts.apply(s, 0, { type: 'gioca', card: 'S4' });
    }
    const expected = [[0, 'napoletana', 'D', 1]];
    if (accuse === 'obbligatorie') expected.unshift([0, 'tre', 'C', 0]);               // segnata dal tavolo alla prima giocata
    assert.deepEqual(s.accuse.map((a) => [a.seat, a.kind, a.suit, a.trick]), expected);
  }
});

test('tressette: fine smazzata — riepilogo, «avanti» da qualunque posto, il mazziere gira; partita al punteggio', () => {
  let m = createMatch(ts, { seats: 4, seed: SEED, options: { punti: 41 } });
  while (m.state().phase === 'play'){ const seat = m.status().turn; m.act(seat, m.legal(seat)[0]); }
  const s = m.state();
  assert.equal(s.phase, 'smazzata');
  assert.equal(m.status().turn, null);
  assert.equal(s.played.length, 40);
  assert.deepEqual([0, 1, 2, 3].map((seat) => m.legal(seat)), Array(4).fill([{ type: 'avanti' }]));
  assert.ok(m.view(null).summary, 'il riepilogo si vede sul tavolo');
  assert.throws(() => m.act(2, { type: 'gioca', card: 'D1' }), RuleError);
  m.act(2, { type: 'avanti' });
  const s2 = m.state();
  assert.equal(s2.dealer, 0);
  assert.equal(m.status().turn, 1, 'esce chi segue il nuovo mazziere');
  assert.equal(s2.dealNo, 2);
  assert.deepEqual(s2.scores, s.scores, 'i punti restano');
  assert.notDeepEqual(s2.hands, s.hands);

  // pari sopra il punteggio: si gioca ancora; uno solo sopra: vince
  let x = createMatch(ts, { seats: 4, seed: SEED }).state();
  while (x.hands.flat().length > 1) x = playFirst(x);
  const p = playFirst(x).summary.points;
  const target = x.options.punti;
  const tie = playFirst({ ...x, scores: [target - p[0] + 2, target - p[1] + 2] });
  assert.equal(tie.phase, 'smazzata', 'pari sopra il punteggio: un’altra smazzata');
  const win = playFirst({ ...x, scores: [target - p[0] + 3, target - p[1] + 2] });
  assert.equal(win.phase, 'over');
  assert.deepEqual(ts.status(win).result.winners, [0]);
  const under = playFirst({ ...x, scores: [target - p[0] - 1, 0] });
  assert.equal(under.phase, 'smazzata', 'nessuno al punteggio');
});

test('tressette: mano povera (variante, Modiano) — sotto un punto in mano le carte si ridanno, solo in quattro', () => {
  assert.equal(manoPovera(['D4', 'D5', 'D6', 'D7', 'C4', 'C5', 'C6', 'C7', 'S2', 'S10']), true, 'due terzi: meno di un punto');
  assert.equal(manoPovera(['D4', 'D5', 'D6', 'D7', 'C4', 'C5', 'C6', 'S3', 'S2', 'S10']), false, 'tre terzi fanno un punto');
  assert.equal(manoPovera(['D1', 'D5', 'D6', 'D7', 'C4', 'C5', 'C6', 'C7', 'S4', 'S5']), false, 'l’asso da solo fa un punto');
  let ridate = 0;
  for (let k = 0; k < 400; k++){
    const s = createMatch(ts, { seats: 4, seed: seedOf(k), options: { manoPovera: true } }).state();
    assert.ok(!s.hands.some(manoPovera), 'nessuna mano sotto un punto');
    assert.equal(new Set(s.hands.flat()).size, 40);
    ridate += s.ridate;
    assert.equal(ts.view(s, null).ridate, s.ridate);
    if (s.ridate){
      // la stessa partita senza la variante comincia con una mano povera; il mazziere non cambia
      const base = createMatch(ts, { seats: 4, seed: seedOf(k) }).state();
      assert.ok(base.hands.some(manoPovera)); assert.equal(s.dealer, base.dealer); assert.equal(base.ridate, 0);
      const html = ui.table(uiState(s, null));
      assert.ok(segni(html).some((x) => x.titolo === 'Smazzata 1' && /^Carte ridate · Comincia /.test(x.sotto)), 'la TV dice che le carte sono state ridate');
    }
  }
  assert.ok(ridate > 0, 'in 400 smazzate capita');
  // in due non vale (la variante non si offre: when.seats = [4])
  assert.deepEqual(ts.options.manoPovera.when, { seats: [4] });
  for (let k = 0; k < 200; k++) assert.equal(createMatch(ts, { seats: 2, seed: seedOf(k), options: { manoPovera: true } }).state().ridate, 0);
});

test('tressette: cappotto (variante, Bibbia del tressette) — chi finisce senza punti di carte non segna le accuse', () => {
  // ultima presa: la coppia 0 (posti 0 e 2) ha già preso tutte le altre carte; la coppia 1 ha accusato tre tre (3 punti)
  const ultime = ['D1', 'D5', 'D2', 'D4'];
  for (const cappotto of [false, true]){
    let s = crafted(4, ultime.map((c) => [c]), { options: { cappotto } });
    s = { ...s, turn: 0, leader: 0, trickNo: 9, trick: [], acc: [0, 1, 2, 3].map(() => ({ open: false, need: null, done: [] })),
      won: [deck40().filter((c) => !ultime.includes(c)), []], tricks: [9, 0],
      accuse: [{ seat: 1, team: 1, kind: 'tre', rank: 3, suit: 'B', points: 3, trick: 0 }] };
    for (const seat of [0, 1, 2, 3]) s = ts.apply(s, seat, { type: 'gioca', card: ultime[seat] });
    assert.equal(s.phase, 'smazzata');
    assert.deepEqual(s.summary.cards, [11, 0], 'il due prende l’ultima presa: tutto alla coppia 0');
    assert.deepEqual(s.summary.accuse, cappotto ? [0, 0] : [0, 3]);
    assert.deepEqual(s.summary.points, cappotto ? [11, 0] : [11, 3]);
    assert.deepEqual(s.summary.cappotto, cappotto ? [1] : undefined);
    assert.equal(/perse, cappotto/.test(ui.table(uiState(s, null))), cappotto);
  }
});

test('tressette: partite complete casuali in due e in quattro, con tutte le varianti', () => {
  let games = 0;
  for (const n of [2, 4]) for (const accuse of ['obbligatorie', 'facoltative', 'no']) for (const segnali of ['busso, striscio, volo', 'nessuno']) for (let k = 0; k < 4; k++){
    const seed = seedOf(k + n * 10 + games);
    const rng = createRng(seed);
    const varianti = n === 4 && games % 3 === 0 ? { manoPovera: true, cappotto: true } : games % 3 === 1 ? { cappotto: true } : {};
    const m = createMatch(ts, { seats: n, seed, options: { accuse, segnali, punti: 21, ...varianti } });
    const { result, deals } = playOut(m, random(rng));
    for (const d of deals){
      assert.equal(d.thirds.reduce((a, b) => a + b, 0), 32);
      assert.equal(d.points.reduce((a, b) => a + b, 0), 11 + d.accuse.reduce((a, b) => a + b, 0), 'in tutto 11 più le accuse');
      assert.equal(d.tricks.reduce((a, b) => a + b, 0), 40 / n);
      if (accuse === 'no') assert.deepEqual(d.accuse, [0, 0]);
      for (const t of d.cappotto || []) assert.ok(d.cards[t] === 0 && d.accuse[t] === 0, 'cappotto: niente accuse a chi non fa punti');
    }
    const totals = deals.reduce((acc, d) => acc.map((x, i) => x + d.points[i]), [0, 0]);
    assert.deepEqual(result.points, totals, 'il punteggio è la somma delle smazzate');
    assert.ok(Math.max(...result.points) >= 21);
    assert.equal(result.points[result.winners[0]], Math.max(...result.points));
    assert.equal(result.points.filter((p) => p === Math.max(...result.points)).length, 1);
    assert.throws(() => m.act(0, { type: 'avanti' }), RuleError, 'a partita finita non si gioca');
    games++;
  }
});

test('tressette: le viste non mostrano le carte degli altri, il monte, le prese o il generatore', () => {
  for (const n of [4, 2]){
    const rng = createRng(SEED);
    const m = createMatch(ts, { seats: n, seed: SEED });
    for (let step = 0; step < 31; step++){
      const s = m.state();
      for (const viewer of [null, ...Array.from({ length: n }, (_, i) => i)]){
        const v = m.view(viewer);
        const text = JSON.stringify(v);
        const shown = new Set((v.draws || []).map((d) => d.card));       // in due: la carta pescata si mostra per regola
        for (let seat = 0; seat < n; seat++){
          if (seat === viewer) continue;
          for (const c of s.hands[seat]) if (!shown.has(c)) assert.ok(!text.includes(`"${c}"`), `posto ${viewer}: vede ${c} del posto ${seat}`);
        }
        for (const c of s.stock) assert.ok(!text.includes(`"${c}"`), `posto ${viewer}: vede ${c} del monte`);
        for (const k of ['stock"', 'won"', 'rng"', 'hands"', 'acc"']) assert.ok(!text.includes(`"${k}`), `posto ${viewer}: ${k}`);
        if (viewer == null) assert.equal(v.hand, undefined); else assert.deepEqual(v.hand, s.hands[viewer]);
      }
      const seat = m.status().turn ?? 0;
      const legal = m.legal(seat);
      m.act(seat, legal[rng.int(legal.length)]);
    }
  }
});

test('tressette: stessa partita dal seme e dal registro, ripresa da salvataggio', () => {
  const rng = createRng(SEED);
  const m = createMatch(ts, { seats: 4, seed: SEED, options: { accuse: 'facoltative' } });
  for (let i = 0; i < 70; i++){ const seat = m.status().turn ?? 0; const legal = m.legal(seat); m.act(seat, legal[rng.int(legal.length)]); }
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  assert.deepEqual(replay(ts, snap).state(), m.state());
  const resumed = createMatch(ts, { saved: snap });
  const a = playOut(resumed, (legal) => legal[0]).result, b = playOut(m, (legal) => legal[0]).result;
  assert.deepEqual(a, b);
});

test('tressette: mosse non valide rifiutate', () => {
  const m = createMatch(ts, { seats: 4, seed: SEED });
  const s = m.state();
  assert.throws(() => m.act(1, { type: 'gioca', card: s.hands[1][0] }), RuleError, 'fuori turno');
  assert.throws(() => m.act(0, { type: 'gioca', card: s.hands[1][0] }), RuleError, 'carta di un altro');
  assert.throws(() => m.act(0, { type: 'avanti' }), RuleError, 'avanti durante il gioco');
  assert.throws(() => m.act(0, { type: 'gioca', card: s.hands[0][0], segnale: 'urlo' }), RuleError, 'segnale inventato');
  assert.throws(() => m.act(0, { type: 'accusa', combo: 'quattro-1' }), RuleError);
  assert.throws(() => m.act(7, m.legal(0)[0]), RuleError, 'posto inesistente');
  assert.throws(() => ts.apply(s, 0, { type: 'passo' }), RuleError);
  m.act(0, m.legal(0)[0]);
  assert.equal(m.log().length, 1);
});

test('tressette: il computer gioca solo mosse valide e batte il caso', () => {
  for (const [n, level, games, min] of [[4, 'normale', 50, 0.75], [4, 'bravo', 30, 0.8], [2, 'normale', 50, 0.62], [2, 'bravo', 40, 0.75]]){
    let wins = 0;
    for (let k = 0; k < games; k++){
      const seed = seedOf(k * 3 + n);
      const rng = createRng(seed);
      const m = createMatch(ts, { seats: n, seed, options: { accuse: k % 2 ? 'facoltative' : 'obbligatorie' } });
      const { result } = playOut(m, (legal, seat) => {
        if (m.view(seat).teams[seat] !== 0) return legal[rng.int(legal.length)];
        const move = chooseMove(m.view(seat), legal, { level, rnd: rng.next });
        assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(move)), 'mossa del computer valida');
        return move;
      });
      if (result.winners[0] === 0) wins++;
    }
    assert.ok(wins >= games * min, `in ${n}, livello ${level}: il computer ha vinto ${wins}/${games} contro mosse a caso`);
  }
});

test('tressette: il computer accusa, carica il compagno, non regala l’asso, risponde al busso', () => {
  const base = { seats: 4, seat: 3, teams: [0, 1, 0, 1], played: [] };
  const g = (...cards) => cards.map((card) => ({ type: 'gioca', card }));
  assert.equal(chooseMove({ ...base, trick: [], hand: ['D1'] }, [{ type: 'accusa', combo: 'tre-1-B' }, ...g('D1')]).type, 'accusa');
  // il compagno (posto 1) prende con il tre e io sono l'ultimo: gli do l'asso
  const carica = { ...base, hand: ['C1', 'C6'], trick: t('C4', 'C3', 'C5') };
  assert.equal(chooseMove(carica, g('C1', 'C6')).card, 'C1');
  // prendono gli avversari e non ho coppe: non butto l'asso
  const scarta = { ...base, hand: ['D1', 'S4'], trick: t('C3', 'C4', 'C5') };
  assert.equal(chooseMove(scarta, g('D1', 'S4')).card, 'S4');
  // posso prendere da ultimo con l'asso: lo metto al sicuro
  const prendi = { ...base, hand: ['B1', 'B2', 'B7'], trick: t('B10', 'B4', 'B5') };
  assert.equal(chooseMove(prendi, g('B1', 'B2', 'B7')).card, 'B1');
  // il compagno esce bussando: gioco la mia più alta di quel seme
  const trick = [{ seat: 1, card: 'S5', segnale: 'busso' }, { seat: 2, card: 'S4' }];
  const busso = { ...base, hand: ['S2', 'S6'], trick };
  assert.equal(chooseMove(busso, g('S2', 'S6')).card, 'S2');
  assert.notEqual(chooseMove({ ...busso, trick: [{ seat: 1, card: 'S5' }, { seat: 2, card: 'S4' }] }, g('S2', 'S6')).card, 'S2', 'senza busso tiene il due');
  assert.deepEqual(chooseMove({ ...base, trick: [], hand: [] }, [{ type: 'avanti' }]), { type: 'avanti' });
});

/** Stato per l'interfaccia: quattro giocatori, io al posto 0. */
function uiState(s, seat = 0){
  const members = ['Anna', 'Bruno', 'Carla', 'Dario'].slice(0, s.n).map((name, i) => ({ id: `g${i}`, name, seat: i }));
  return { table: { phase: 'partita', members }, me: seat == null ? null : { seat }, view: ts.view(s, seat), legal: seat == null ? [] : ts.legal(s, seat), status: ts.status(s) };
}

test('tressette: interfaccia — testi, mano ordinata, tocchi, segnali, accuse', () => {
  assert.equal(accusaText({ kind: 'tre', rank: 1, suit: 'S' }), 'Tre assi: manca l’asso di spade');
  assert.equal(accusaText({ kind: 'tre', rank: 2, suit: 'C' }), 'Tre due: manca il due di coppe');
  assert.equal(accusaText({ kind: 'napoletana', suit: 'D' }), 'Napoletana di denari');
  assert.equal(accusaText({ kind: 'quattro', rank: 3 }), 'Quattro tre');
  assert.deepEqual(parseCombo('tre-2-S'), { kind: 'tre', rank: 2, suit: 'S', points: 3 });
  assert.deepEqual(parseCombo('quattro-1'), { kind: 'quattro', rank: 1, suit: null, points: 4 });
  assert.deepEqual(sortHand(['B4', 'D1', 'D3', 'C10', 'D10']), ['D3', 'D1', 'D10', 'C10', 'B4']);

  const hands = [['D4', 'D5', 'C1', 'S1', 'S2', 'S3'], ['D9', 'S4', 'S5'], ['C10', 'S6', 'B4'], ['B1', 'B2', 'B3']];
  const s = crafted(4, hands, { options: { accuse: 'facoltative' } });
  const st = uiState(s);
  assert.deepEqual(ui.tap(st, 'D4', null), { sel: 'D4' });
  assert.deepEqual(ui.tap(st, 'D4', 'D4'), { action: { type: 'gioca', card: 'D4' }, sel: null });
  // i segnali (10 §4): la carta sul gettone, o il gettone toccato con la carta alzata (lascia); sul tavolo senza segnale
  assert.deepEqual(ui.bersagli(st, ['D4']), ['tavolo', 'segnale:busso', 'segnale:striscio']);
  assert.deepEqual(ui.lascia(st, ['D4'], 'segnale:striscio', 'D4'), { action: { type: 'gioca', card: 'D4', segnale: 'striscio' }, sel: null });
  assert.deepEqual(ui.lascia(st, ['D4'], 'tavolo', null), { action: { type: 'gioca', card: 'D4' }, sel: null });
  assert.equal(ui.lascia(st, ['D4'], 'segnale:volo', 'D4'), null, 'segnale non ammesso: niente mossa');
  assert.equal(ui.lascia(st, ['D4', 'D5'], 'tavolo', null), null, 'una carta alla volta');
  assert.deepEqual(ui.bersagli(st, ['B1']), [], 'carta non mia');
  assert.deepEqual(ui.tap(st, 'B1', null), { sel: null }, 'carta non mia');
  assert.deepEqual(ui.act(st, 'accusa:napoletana-S'), { type: 'accusa', combo: 'napoletana-S' });
  assert.equal(ui.act(st, 'accusa:napoletana-D'), null);
  assert.equal(ui.act(st, 'avanti'), null);
  const h = ui.hand(st, 'C1');
  assert.ok(h.includes('data-act="accusa:napoletana-S"') && h.includes('Napoletana di spade'));
  assert.ok(h.includes('data-drop="segnale:volo"') && h.includes('data-drop="segnale:busso"') && !h.includes('segnale:striscio'));
  assert.ok(!/data-play="[^"]*#/.test(h) && !h.includes('>Gioca<'), 'niente pulsanti di testo per giocare (10 §4)');
  assert.ok(!ui.hand(st, null).includes('ts-gettone'), 'i gettoni solo con la carta alzata');
  assert.ok(h.indexOf('data-card="D4"') < h.indexOf('data-card="C1"') && h.indexOf('data-card="S3"') < h.indexOf('data-card="S1"'), 'ordinata per seme e forza');

  // chi deve rispondere vede accese solo le carte del seme
  const s1 = ts.apply(ts.apply(s, 0, { type: 'accusa', combo: 'napoletana-S' }), 0, { type: 'gioca', card: 'S1', segnale: 'striscio' });
  const st1 = uiState(s1, 1);
  const h1 = ui.hand(st1, null);
  assert.ok(/class="[^"]*ts-spenta[^"]*"[^>]*data-card="D9"/.test(h1), 'il nove di denari è spento');
  assert.ok(!/class="[^"]*ts-spenta[^"]*"[^>]*data-card="S4"/.test(h1));
  assert.ok(h1.includes('Devi rispondere a spade'));
  const waiting = ui.hand(uiState(s1, 2), null);
  assert.ok(!waiting.includes('ts-spenta'), 'quando non tocca a me le carte non si spengono');

  // la TV: niente carte in mano, accuse e segnale in chiaro
  const tv = ui.table(uiState(s1, null));
  assert.ok(tv.includes('Napoletana di spade') && tv.includes('Striscio') && tv.includes('data-card="S1"'));
  for (const seat of [0, 1, 2, 3]) for (const c of s1.hands[seat]) assert.ok(!tv.includes(`data-card="${c}"`), `la TV mostra ${c}`);
  // nessuna carta disegnata due volte nello stesso schermo del telefono (l'app la riconosce dal data-card)
  const phone = ui.table(st1) + ui.hand(st1, null);
  for (const c of deck40()) assert.ok((phone.match(new RegExp(`data-card="${c}"`, 'g')) || []).length <= 1, `${c} doppia`);
});

test('tressette: interfaccia — fotogrammi della presa, riepilogo, fine partita', () => {
  const hands = [['D4', 'C1'], ['D9', 'S4'], ['C10', 'B4'], ['B1', 'B3']];
  let s = crafted(4, hands);
  s = ts.apply(ts.apply(ts.apply(s, 0, { type: 'gioca', card: 'D4' }), 1, { type: 'gioca', card: 'D9' }), 2, { type: 'gioca', card: 'C10' });
  const before = uiState(s, 3);
  const after = uiState(ts.apply(s, 3, { type: 'gioca', card: 'B1' }), 3);
  const fr = ui.frames(before, after);
  assert.equal(fr.length, 2);
  assert.ok(fr[0].ms >= 1000, 'la presa resta in vista');
  assert.equal(fr[0].state.view.showWinner, 1);
  assert.deepEqual(fr[0].state.view.trick.map((x) => x.card), ['D4', 'D9', 'C10', 'B1']);
  assert.ok(ui.table(fr[0].state).includes('prende'));
  assert.ok(ui.table(after).includes('ts-pila'), 'poi la presa va accanto a chi l’ha fatta');
  assert.equal(ui.frames(after, after).length, 1, 'stesso stato: nessuna attesa');

  // in due la carta pescata arriva dopo la presa
  const two = crafted(2, [['C3', 'D1'], ['C4', 'D4']], { stock: ['S1', 'S2', 'S3', 'S4'] });
  const t1 = ts.apply(two, 0, { type: 'gioca', card: 'C3' });
  const t2 = ts.apply(t1, 1, { type: 'gioca', card: 'C4' });
  const f2 = ui.frames(uiState(t1, 1), uiState(t2, 1));
  assert.deepEqual(f2[0].state.view.hand, ['D4'], 'la carta pescata non è ancora in mano');
  assert.equal(f2[0].state.view.stockCount, 4);
  assert.ok(ui.table(uiState(t2, 1)).includes('ts-pescata'), 'la carta pescata dall’altro si vede');

  // fine smazzata e fine partita
  let m = createMatch(ts, { seats: 4, seed: SEED, options: { punti: 21 } });
  while (m.state().phase === 'play'){ const seat = m.status().turn; m.act(seat, m.legal(seat)[0]); }
  const sm = uiState(m.state(), 0);
  assert.ok(ui.table(sm).includes('Smazzata 1'));
  assert.ok(ui.hand(sm).includes('data-act="avanti"'));
  assert.deepEqual(ui.act(sm, 'avanti'), { type: 'avanti' });
  playOut(m, (legal) => legal[0]);
  const end = uiState(m.state(), 0);
  const html = ui.result(end);
  assert.ok(/Avete (vinto|perso)/.test(html) && html.includes('Coppia gialla'));
  // chi guarda senza giocare: in quattro vince una coppia, il verbo al plurale (vinceChi)
  assert.match(ui.result({ ...end, me: null }), /<h2 class="fine-titolo">Vincono [^<]+ e [^<]+<\/h2>/);
});

// Backlog #7 (01-voce-degli-utenti.md §6.1, P02 e P18): a fine smazzata le prese di ogni parte si contano in chiaro, per
// seme e dalla più forte, con le carte che contano accese (asso, tre, due, figure), i terzi, l'ultima presa e il
// contatore che fa 11 punti (i terzi che avanzano non contano). Le accuse si leggono con il nome di chi le ha fatte.
// Durante la smazzata il conto non c'è (played dice quali carte sono uscite, non chi le ha prese).
const ORDINE_TS = [3, 2, 1, 10, 9, 8, 7, 6, 5, 4];
test('tressette: le prese in chiaro a fine smazzata (view.conto), mai durante la smazzata', () => {
  let fini = 0;
  for (const n of [2, 4]) for (let k = 0; k < 3; k++){
    const seed = seedOf(k + n * 7 + 300);
    const rng = createRng(seed);
    const m = createMatch(ts, { seats: n, seed, options: { punti: 21 } });
    const posti = [null, ...Array.from({ length: n }, (_, i) => i)];
    let guard = 0;
    while (!m.status().over){
      const s = m.state();
      for (const viewer of posti){
        const v = m.view(viewer);
        if (s.phase === 'play'){ assert.equal(v.conto, null, `durante la smazzata il posto ${viewer} non vede il conto`); continue; }
        const c = v.conto, sum = s.summary;
        assert.equal(c.unita, 'punti');
        assert.equal(c.totale, 11, 'il contatore fa 11 punti');
        assert.deepEqual(c.parti.map((p) => p.n), sum.cards, 'i punti delle carte (con l’ultima presa) del riepilogo');
        assert.deepEqual(c.parti.map((p) => p.terzi), sum.thirds);
        assert.deepEqual(c.parti.map((p) => p.ultima), c.parti.map((_, t) => sum.last === t));
        c.parti.forEach((p, t) => {
          assert.deepEqual(Object.values(p.semi).flat().sort(), s.won[t].slice().sort(), 'tutte le carte prese dalla parte');
          for (const carte of Object.values(p.semi)){
            const f = carte.map((x) => ORDINE_TS.indexOf(Number(x.slice(1))));
            assert.deepEqual(f, f.slice().sort((a, b) => a - b), 'dalla più forte');
          }
          assert.deepEqual(p.fanno, s.won[t].filter((x) => thirdsOf(x) > 0).sort(), 'contano asso, tre, due e figure');
          assert.equal(p.fanno.reduce((a, x) => a + thirdsOf(x), 0), p.terzi);
        });
        fini++;
      }
      const seat = m.status().turn ?? 0;
      m.act(seat, m.legal(seat)[rng.int(m.legal(seat).length)]);
      assert.ok(++guard < 6000);
    }
  }
  assert.ok(fini > 10);
});

test('tressette ui: a fine smazzata «Le prese», la tabella «Punti» aperta e le accuse con il nome di chi le ha fatte', () => {
  const { hands } = partition(4, ['D1', 'D2', 'D3', 'C3', 'S3']);   // Anna: napoletana di denari e tre tre; Dario: napoletana di bastoni
  let s = crafted(4, hands);
  while (s.phase === 'play') s = playFirst(s);
  assert.equal(s.phase, 'smazzata');
  const st = uiState(s, 1);
  const t = ui.table(st);
  assert.match(t, /<details class="dettagli" open><summary>Punti<\/summary>/);
  const acc = t.match(/<ul class="ts-accuse-fine">([\s\S]*?)<\/ul>/)?.[1] || '';
  assert.ok(/Anna[\s\S]*Napoletana di denari: 3 punti/.test(acc) && /Anna[\s\S]*Tre tre: manca il tre di bastoni: 3 punti/.test(acc) && /Dario[\s\S]*Napoletana di bastoni: 3 punti/.test(acc), acc);
  assert.ok(!/class="ts-accuse"/.test(t), 'a fine smazzata le accuse non si ripetono ai posti');
  const html = ui.prese(st);
  for (const c of deck40()){
    const f = html.match(new RegExp(`<span class="carta[^"]*" data-faccia="${c}"`, 'g')) || [];
    assert.equal(f.length, 1, `${c}: una volta`);
    assert.equal(/prese-punto/.test(f[0]), thirdsOf(c) > 0, `${c}: accesa solo se conta`);
  }
  const [a, b] = s.summary.cards;
  assert.match(html, new RegExp(`${a} \\+ ${b} =`));
  assert.match(html, /<b class="conta-n">11<\/b> <span class="conta-parola">punti<\/span>/);
  assert.match(ui.hand(st, null), /data-act="prese"/);
  // sulla TV il conto sta aperto accanto ai punti
  assert.ok(ui.table(uiState(s, null)).includes('prese-tv'));
});

// Backlog #7 sulla TV a fine partita: il conto dell'ultima smazzata (la tabella, le accuse e le prese) sta sul tavolo,
// sotto la fascia della fine (tv.js); la fascia non ripete la tabella, la tabella non ripete il totale della partita.
test('tressette: a fine partita la TV ha il conto dell’ultima smazzata sotto la fascia della fine', async () => {
  const { tvScreen } = await import('../../apps/hub/src/tv.js');
  for (const n of [2, 4]){
    const seed = seedOf(n + 40), rng = createRng(seed);
    const m = createMatch(ts, { seats: n, seed, options: { punti: 21 } });
    playOut(m, random(rng));
    const members = Array.from({ length: n }, (_, i) => ({ seat: i, name: ['Anna', 'Bruno', 'Carla', 'Dario'][i] }));
    const st = (seat) => ({ table: { code: 'ABCDE', game: 'tressette', members, phase: 'fine' }, me: seat == null ? null : { seat }, view: m.view(seat), legal: [], status: m.status() });
    const tv = tvScreen({ code: 'ABCDE' }, st(null), ui).html;
    assert.ok(tv.includes('<div class="tv-fine fascia">'), `in ${n}: la fine è una fascia`);
    const fascia = tv.slice(tv.indexOf('<div class="tv-fine fascia">'));
    assert.match(fascia, /<ol class="fine-punti">/);
    assert.doesNotMatch(fascia, /<table|prese-tv/);
    const tavolo = tv.slice(tv.indexOf('<main class="tv-tavolo">'), tv.indexOf('</main>'));
    assert.match(tavolo, /<table class="ts-conti">/);
    assert.doesNotMatch(tavolo, /ts-partita/, 'il totale della partita sta nella classifica, una volta');
    const s = m.view(null).summary;
    const prese = tavolo.slice(tavolo.indexOf('class="prese prese-tv'));
    assert.equal((prese.match(/data-faccia="/g) || []).length, 40, `in ${n}: tutte le 40 carte`);
    assert.match(prese, new RegExp(`${s.cards.join(' \\+ ')} =`), 'gli addendi sono i punti delle carte del riepilogo');
    assert.match(prese, new RegExp(`<b class="conta-n">${s.cards[0] + s.cards[1]}</b> <span class="conta-parola">punti</span>`));
    const tel = ui.result(st(0));
    assert.match(tel, /<summary>Ultima smazzata<\/summary>/);
    assert.ok(!tel.includes('ts-partita') && !tel.includes('prese-tv'));
  }
});

// Variante `fuori` (varianti-regionali.md §2.4 e §4.1 n. 5; BIB, PG-TR, WP-TR): chi è di mano può dire di avere i
// punti per vincere. Vero: vince subito la sua parte. Falso: vince l'altra. Predefinito «No» (G13).
test('tressette fuori: di base non ci si chiama fuori; con «Sì, quando sei di mano» solo chi apre la presa', () => {
  assert.equal(ts.options.fuori.default, 'no');
  assert.deepEqual(ts.options.fuori.values, ['no', 'mano']);
  const hands = [['D4', 'C1'], ['D9', 'S4'], ['C10', 'B4'], ['B1', 'B3']];
  const base = crafted(4, hands);
  assert.ok(!ts.legal(base, 0).some((a) => a.type === 'fuori'));
  assert.throws(() => ts.apply(base, 0, { type: 'fuori' }), RuleError);
  const s = crafted(4, hands, { options: { fuori: 'mano' } });
  assert.deepEqual(ts.legal(s, 0).filter((a) => a.type === 'fuori'), [{ type: 'fuori' }], 'chi è di mano');
  assert.deepEqual(ts.legal(s, 1), [], 'non tocca a lui');
  const s1 = ts.apply(s, 0, { type: 'gioca', card: 'D4' });
  assert.ok(!ts.legal(s1, 1).some((a) => a.type === 'fuori'), 'chi risponde non è di mano');
  assert.throws(() => ts.apply(s1, 1, { type: 'fuori' }), RuleError);
  // anche in due
  const two = crafted(2, [['D4', 'C1'], ['D9', 'S4']], { options: { fuori: 'mano' }, stock: [] });
  assert.ok(ts.legal(two, 0).some((a) => a.type === 'fuori'));
});

test('tressette fuori: il conto (partita + prese già fatte senza i terzi che avanzano + accuse); vero vince, falso perde', () => {
  const hands = [['D4', 'C1'], ['D9', 'S4'], ['C10', 'B4'], ['B1', 'B3']];
  const s = crafted(4, hands, { options: { fuori: 'mano', punti: 21 } });
  s.scores = [17, 12];
  s.won = [['D1', 'D2', 'D3', 'C2', 'C3'], ['S1', 'S5', 'S6', 'S7']];   // 0+2: 3 + 4 terzi = 7 terzi = 2 punti; 1+3: l’asso, 1 punto
  s.tricks = [2, 1];
  s.accuse = [{ seat: 2, team: 0, kind: 'tre', rank: 1, suit: 'B', points: 3, trick: 0 }];
  // 17 + 2 + 3 = 22: bastano
  const ok = ts.apply(s, 0, { type: 'fuori' });
  assert.equal(ok.phase, 'over');
  assert.deepEqual(ok.fuori, { seat: 0, team: 0, points: 22, ok: true });
  assert.deepEqual(ts.status(ok), { over: true, turn: null, result: { points: [22, 13], winners: [0], draw: false, deals: 1 } });
  assert.equal(ok.summary.last, -1, 'l’ultima presa non c’è ancora');
  assert.deepEqual(ok.summary.points, [5, 1]);
  assert.deepEqual(ts.legal(ok, 0), [], 'la partita è finita');
  // senza l’accusa: 17 + 2 = 19, non bastano (il terzo che avanza non conta): vince l’altra coppia, anche con meno punti
  const no = ts.apply({ ...s, accuse: [] }, 0, { type: 'fuori' });
  assert.deepEqual(no.fuori, { seat: 0, team: 0, points: 19, ok: false });
  assert.deepEqual(ts.status(no).result.winners, [1]);
  // la coppia azzurra (posto 1 di mano): 12 + 1 = 13 su 21
  const az = ts.apply({ ...s, turn: 1, leader: 1 }, 1, { type: 'fuori' });
  assert.deepEqual([az.fuori.team, az.fuori.ok, ts.status(az).result.winners], [1, false, [0]]);
});

test('tressette fuori: con le accuse che segna il gioco contano anche quelle di chi si chiama fuori; in due parla per sé', () => {
  // posto 0 con tre assi alla prima presa, a 3 punti dal traguardo
  const s = crafted(4, [['D1', 'C1', 'S1', 'D4'], ['D9', 'S4', 'C4', 'B4'], ['C10', 'B5', 'C5', 'S5'], ['B1', 'B3', 'D5', 'D6']], { options: { fuori: 'mano', punti: 21 } });
  s.scores = [18, 10];
  const f = ts.apply(s, 0, { type: 'fuori' });
  assert.deepEqual(f.fuori, { seat: 0, team: 0, points: 21, ok: true });
  assert.equal(f.accuse.length, 1, 'il tavolo ha segnato i tre assi');
  // con «Le dichiari tu» le accuse non dichiarate non contano
  const g = ts.apply({ ...s, options: { ...s.options, accuse: 'facoltative' } }, 0, { type: 'fuori' });
  assert.deepEqual(g.fuori.ok, false);
  // in due: il posto 1 parla per sé
  const two = crafted(2, [['D4', 'C1'], ['D9', 'S4']], { options: { fuori: 'mano', punti: 21 }, stock: [] });
  two.scores = [20, 21]; two.turn = 1; two.leader = 1;
  const t = ts.apply(two, 1, { type: 'fuori' });
  assert.deepEqual([t.fuori.team, t.fuori.ok, ts.status(t).result.winners], [1, true, [1]]);
});

test('tressette fuori: le viste non mostrano carte altrui, prima e dopo; il computer si chiama fuori solo quando ha ragione', () => {
  let claims = 0, games = 0;
  for (const n of [2, 4]) for (const accuse of ['obbligatorie', 'facoltative']) for (let k = 0; k < 12; k++){
    const seed = seedOf(k + n * 100);
    const m = createMatch(ts, { seats: n, seed, options: { fuori: 'mano', accuse, punti: 21 } });
    let guard = 0;
    while (!m.status().over){
      const st = m.state();
      for (const viewer of [null, ...Array.from({ length: n }, (_, i) => i)]){
        const text = JSON.stringify(m.view(viewer));
        const shown = new Set((m.view(viewer).draws || []).map((d) => d.card));
        for (let seat = 0; seat < n; seat++) if (seat !== viewer) for (const c of st.hands[seat]) if (!shown.has(c)) assert.ok(!text.includes(`"${c}"`), `posto ${viewer} vede ${c}`);
      }
      const seat = m.status().turn ?? 0;
      const legal = m.legal(seat);
      const move = chooseMove(m.view(seat), legal, { level: k % 2 ? 'bravo' : 'normale', rnd: () => 0.5 });
      assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(move)), 'mossa del computer valida');
      m.act(seat, move);
      assert.ok(++guard < 6000);
    }
    const end = m.state();
    if (end.fuori){ claims++; assert.ok(end.fuori.ok, 'il computer si chiama fuori solo con i punti giusti'); }
    for (const viewer of [null, 0, 1]){
      const v = m.view(viewer);
      for (const key of Object.keys(v.fuori || {})) assert.ok(['seat', 'team', 'points', 'ok'].includes(key));
    }
    games++;
  }
  assert.ok(claims >= games / 2, `il computer si chiama fuori: ${claims} partite su ${games}`);
});

test('tressette fuori: interfaccia — «Chiamati fuori», la conferma con le conseguenze, l’esito alla fine', () => {
  const hands = [['D4', 'C1'], ['D9', 'S4'], ['C10', 'B4'], ['B1', 'B3']];
  const s = crafted(4, hands, { options: { fuori: 'mano', punti: 21 } });
  s.scores = [18, 12];
  const st = uiState(s, 0);
  const h = ui.hand(st, null);
  assert.ok(h.includes('data-act="fuori"') && h.includes('Chiamati fuori'));
  assert.ok(!ui.hand(uiState(crafted(4, hands), 0), null).includes('data-act="fuori"'), 'di base il pulsante non c’è');
  assert.ok(!ui.hand(uiState(s, 1), null).includes('data-act="fuori"'), 'solo a chi è di mano');
  assert.deepEqual(ui.act(st, 'fuori'), { sel: 'fuori' }, 'il primo tocco chiede la conferma');
  const c = ui.hand(st, 'fuori');
  assert.ok(c.includes('data-act="fuori-si"') && c.includes('data-act="fuori-no"') && c.includes('Se non arrivate a 21, perdete.') && c.includes('data-act="fuori-si">Chiamati fuori<'));
  assert.deepEqual(ui.act(st, 'fuori-no'), { sel: null });
  assert.deepEqual(ui.act(st, 'fuori-si'), { action: { type: 'fuori' }, sel: null });
  assert.equal(ui.act(uiState(crafted(4, hands), 0), 'fuori-si'), null, 'di base niente mossa');
  // alla fine: chi si è chiamato fuori e se bastano; chi vince in cima anche con meno punti
  const end = ts.apply(s, 0, { type: 'fuori' });
  const r = ui.result(uiState(end, 1));
  assert.match(r, /Avete vinto/);
  assert.ok(r.includes('Anna si chiama fuori con 18 punti su 21: non bastano.'));
  const lista = r.slice(r.indexOf('<ol'));
  assert.ok(lista.indexOf('Bruno') < lista.indexOf('Anna'), 'la coppia che vince in cima');
  assert.ok(ui.table(uiState(end, null)).includes('non bastano'), 'anche sulla TV');
  for (const t of [h, c, r]) assert.doesNotMatch(t, /soldi|scommess|vincit/i);
});

// ---------- regia del tavolo (13 §5): avvio, segnali, monte finito, ultima presa, a chi va la smazzata ----------

/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto, carte }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Come segni, senza le accuse: i loro segni restano per tutta la smazzata (si annunciano una volta, per chiave). */
const regia = (html) => segni(html).filter((x) => !x.k.includes('-accusa-'));
/** Il pezzo di HTML del posto in basso (chi guarda; sulla TV il posto 0), fino al posto dopo. */
const postoBasso = (html) => { const i = html.indexOf('<div class="ts-posto p-basso'); return html.slice(i, html.indexOf('<div class="ts-posto', i + 10)); };

test('tressette regia: all’avvio della smazzata «Smazzata 1, comincia Anna», al centro, finché nessuno ha fatto una mossa', () => {
  const hands = [['D4', 'D5', 'C1'], ['D9', 'S2', 'S3'], ['C10', 'S4', 'B4'], ['B1', 'B2', 'B3']];
  const s = crafted(4, hands);
  for (const seat of [null, 0, 2]){
    const html = ui.table(uiState(s, seat));
    assert.deepEqual(segni(html), [{ k: 'scena-tressette-avvio-1', livello: '2', titolo: 'Smazzata 1', sotto: seat === 0 ? 'Cominci tu' : 'Comincia Anna' }], `posto ${seat}: il nome, «Cominci tu» sul telefono di Anna`);
    assert.ok(html.indexOf('scena-tressette-avvio-1') > html.indexOf('ts-centro'), 'nel centro del tavolo');
  }
  assert.equal(segni(ui.table(uiState(playFirst(s), null))).filter((x) => x.titolo === 'Smazzata 1').length, 0, 'dopo la prima carta no');
  // con le accuse da dichiarare, anche l'accusa è una mossa
  const acc = crafted(4, [['D1', 'D2', 'D3'], ...hands.slice(1)], { options: { accuse: 'facoltative' } });
  const dopo = ts.apply(acc, 0, { type: 'accusa', combo: 'napoletana-D' });
  assert.deepEqual(segni(ui.table(uiState(dopo, null))).map((x) => x.titolo), ['Napoletana'], 'resta solo l’accusa');
  // la smazzata dopo: il mazziere gira, comincia chi lo segue
  const m = createMatch(ts, { seats: 4, seed: SEED, options: { punti: 41 } });
  while (m.state().phase === 'play'){ const seat = m.status().turn; m.act(seat, m.legal(seat)[0]); }
  m.act(0, { type: 'avanti' });
  assert.deepEqual(segni(ui.table(uiState(m.state(), null))), [{ k: 'scena-tressette-avvio-2', livello: '2', titolo: 'Smazzata 2', sotto: 'Comincia Bruno' }]);
});

test('tressette regia: il segnale di chi esce al suo posto (livello 2), una volta per presa; l’etichetta sulla carta resta', () => {
  const hands = [['D4', 'D5', 'C1'], ['D9', 'S2', 'S3'], ['C10', 'S4', 'B4'], ['B1', 'B2', 'B3']];
  const led = ts.apply(crafted(4, hands), 0, { type: 'gioca', card: 'D4', segnale: 'busso' });
  const tv = ui.table(uiState(led, null));
  assert.deepEqual(segni(postoBasso(tv)), [{ k: 'scena-ts-1-1-segnale', livello: '2', titolo: 'Busso', sotto: 'Anna' }], 'al posto di chi esce, con il nome');
  assert.equal(segni(tv).length, 1, 'nessun altro segno');
  assert.match(tv, /<span class="ts-segnale">Busso<\/span>/, 'l’etichetta sulla carta');
  assert.deepEqual(segni(ui.table(uiState(led, 0))), [{ k: 'scena-ts-1-1-segnale', livello: '2', titolo: 'Busso' }], 'sul telefono di Anna senza nome');
  assert.equal(segni(ui.table(uiState(led, 1)))[0].sotto, 'Anna');
  // dopo la seconda carta il segnale non è più l'ultima cosa successa
  const due = ts.apply(led, 1, { type: 'gioca', card: 'D9' });
  assert.equal(segni(ui.table(uiState(due, null))).length, 0);
  assert.match(ui.table(uiState(due, null)), /<span class="ts-segnale">Busso<\/span>/);
  // la presa dopo ha la sua chiave; senza segnale nessun segno
  let s = ts.apply(ts.apply(due, 2, { type: 'gioca', card: 'C10' }), 3, { type: 'gioca', card: 'B3' });
  assert.equal(turnOf(s), 1);
  const volo = ts.apply(s, 1, { type: 'gioca', card: 'S2', segnale: 'striscio' });
  assert.deepEqual(regia(ui.table(uiState(volo, null))).map((x) => [x.k, x.titolo, x.sotto]), [['scena-ts-1-2-segnale', 'Striscio', 'Bruno']]);
  assert.equal(regia(ui.table(uiState(ts.apply(s, 1, { type: 'gioca', card: 'S2' }), null))).length, 0);
});

test('tressette regia: in due «Monte finito» (livello 2) al monte, una volta, subito dopo le ultime carte pescate', () => {
  const m = createMatch(ts, { seats: 2, seed: SEED, options: { punti: 21 } });
  let visti = 0;
  while (m.state().phase === 'play'){
    const prima = uiState(m.state(), null);
    const seat = m.status().turn;
    m.act(seat, ts.legal(m.state(), seat).find((a) => a.type === 'gioca'));
    const s = m.state();
    if (s.phase !== 'play') break;
    const dopo = uiState(s, null), html = ui.table(dopo);
    const monte = segni(html).filter((x) => x.titolo === 'Monte finito');
    const subito = s.stock.length === 0 && s.draws.length > 0 && s.trick.length === 0;
    assert.equal(monte.length, subito ? 1 : 0, `presa ${s.trickNo}: il segno solo subito dopo l’ultima pescata`);
    if (subito){
      visti++;
      assert.deepEqual(monte[0], { k: 'scena-ts-1-monte', livello: '2', titolo: 'Monte finito' });
      assert.match(html, /<div class="ts-monte">[^]*scena-ts-1-monte/, 'al monte');
      assert.equal(segni(ui.table(ui.frames(prima, dopo)[0].state)).filter((x) => x.titolo === 'Monte finito').length, 0, 'nel fotogramma della presa no: prima chi prende');
    }
  }
  assert.equal(visti, 1);
  // in quattro non c'è monte
  const q = crafted(4, [['D4'], ['D9'], ['C10'], ['B1']]);
  assert.doesNotMatch(ui.table(uiState(q, null)), /Monte finito/);
});

test('tressette regia: durante l’ultima presa la targhetta «Ultima presa: 1 punto» (solo lì e nel suo fotogramma)', () => {
  for (const n of [4, 2]){
    const hands = n === 4 ? [['D4'], ['D9'], ['C10'], ['B1']] : [['D4'], ['D9']];
    const tpd = 40 / n;
    const ultima = { ...crafted(n, hands), trickNo: tpd - 1 };
    const html = ui.table(uiState(ultima, null));
    assert.match(html, /<div class="ts-ultima" data-evita><span class="stato-etichetta tono-attenzione targhetta">[^]*<span>Ultima presa: 1 punto<\/span><\/span><\/div>/);
    assert.ok(html.indexOf('ts-ultima') > html.indexOf('ts-centro'), 'vicino alla presa');
    assert.doesNotMatch(ui.table(uiState({ ...ultima, trickNo: tpd - 2 }, null)), /Ultima presa: 1 punto/, 'la penultima no');
    // il fotogramma dell'ultima presa la tiene; quello della penultima non ce l'ha
    let s = ultima;
    for (let k = 0; k < n - 1; k++) s = playFirst(s);
    const fine = playFirst(s);
    const fr = ui.frames(uiState(s, null), uiState(fine, null));
    assert.equal(fr.length, 2);
    assert.match(ui.table(fr[0].state), /Ultima presa: 1 punto/);
    assert.match(ui.avanza(fr[0].state).join(''), new RegExp(`aria-label="Presa ${tpd} di ${tpd}"`));
  }
  // nel fotogramma di una presa qualsiasi il numero nella barra è quello della presa in tavola, non della dopo
  const hands = [['D4', 'D5'], ['D9', 'S2'], ['C10', 'S4'], ['B1', 'B2']];
  let s = crafted(4, hands);
  for (let k = 0; k < 3; k++) s = playFirst(s);
  const fr = ui.frames(uiState(s, null), uiState(playFirst(s), null));
  assert.match(ui.avanza(fr[0].state).join(''), /aria-label="Presa 1 di 10"/);
  assert.doesNotMatch(ui.table(fr[0].state), /Ultima presa/);
  assert.match(ui.avanza(fr[1].state).join(''), /aria-label="Presa 2 di 10"/);
  // l'ultima presa vale davvero un punto (rules.js)
  assert.deepEqual(scoreDeal({ won: [[], []], lastTeam: 0, accuse: [0, 0] }).points, [1, 0]);
});

test('tressette regia: a fine smazzata, se la partita va avanti, a chi va e con quanti punti (livello 3)', () => {
  const { hands } = partition(4, ['D1', 'D2', 'D3', 'C3', 'S3']);
  let s = crafted(4, hands);
  while (s.phase === 'play') s = playFirst(s);
  assert.equal(s.phase, 'smazzata');
  const [a, b] = s.summary.points;
  assert.notEqual(a, b);
  const atteso = { k: 'scena-ts-1-smazzata', livello: '3', titolo: a > b ? 'Smazzata ad Anna e Carla' : 'Smazzata a Bruno e Dario', sotto: `+${Math.max(a, b)} punti` };
  for (const seat of [null, 0, 1]) assert.deepEqual(regia(ui.table(uiState(s, seat))), [atteso], `posto ${seat}`);
  // con gli stessi punti: «Smazzata pari», livello 2
  const pari = { ...s, summary: { ...s.summary, points: [6, 6] } };
  assert.deepEqual(regia(ui.table(uiState(pari, null))), [{ k: 'scena-ts-1-smazzata', livello: '2', titolo: 'Smazzata in parità', sotto: '+6 punti per coppia' }]);
  // in due il nome
  const due = { ...s, n: 2, summary: { ...s.summary, points: [3, 8] } };
  const st2 = { ...uiState(s, null), view: { ...ts.view(s, null), seats: 2, teams: [0, 1], summary: due.summary } };
  st2.table = { ...st2.table, members: st2.table.members.slice(0, 2) };
  assert.deepEqual(regia(ui.table(st2)).map((x) => [x.livello, x.titolo, x.sotto]), [['3', 'Smazzata a Bruno', '+8 punti']]);
  // a partita finita: nessuna scena (c'è la fine)
  assert.equal(regia(ui.table(uiState({ ...s, phase: 'over' }, null))).length, 0);
});
