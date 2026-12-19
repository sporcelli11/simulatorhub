import test from 'node:test';
import assert from 'node:assert/strict';
import game, { deck108, meldsFrom, meldPoints, attachOptions, findOpening, closeInHandPlan, handPoints, cardPoints, face, sortHand, UNA_MANO } from '../../games/scala-40/rules.js';
import { chooseMove } from '../../games/scala-40/bot.js';
import ui, { parseSel, shortName } from '../../games/scala-40/ui.js';
import { createMatch, replay, RuleError, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { gemelle, carteDellaMossa } from '../../apps/hub/src/gesti.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const seatsOf = (n) => Array.from({ length: n }, (_, i) => i);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const asList = (m) => m.cards.map((c) => c.as).join(' ');
const has = (melds, text) => melds.some((m) => asList(m) === text);

/** Gioco calato in tavola, per le prove: cards = [[id, come]] (come = faccia, se manca). */
const meld = (id, owner, kind, x, cards) => ({ id, owner, kind, ...(kind === 'tris' ? { rank: x } : { suit: x }), cards: cards.map(([cid, as]) => ({ id: cid, as: as || face(cid) })) });

/** Stato preparato dalla prova. hands[posto] = carte; il tallone si pesca dalla fine. */
function rigged({ seats = 3, options = {}, hands, tallone = ['P9#2', 'F2#2', 'Q3#2'], pozzo = ['F12#2'], melds = [], opened, turns, turn = 0, phase = 'gioca', scores }){
  const s = structuredClone(game.setup({ seats, options: resolveOptions(game, options), rng: createRng(SEED) }));
  s.hands = hands.map((h) => h.slice());
  s.tallone = tallone.slice(); s.pozzo = pozzo.slice(); s.melds = structuredClone(melds); s.nextMeld = 50;
  s.opened = opened ? opened.slice() : Array(seats).fill(false);
  s.turns = turns ? turns.slice() : Array(seats).fill(1);
  s.turn = turn; s.phase = phase; s.stage = []; s.must = null; s.openedNow = false;
  if (scores) s.scores = scores.slice();
  return s;
}
/** Applica una mossa controllando che sia tra quelle valide (come fa il motore). */
function act(s, seat, a){
  assert.ok(game.legal(s, seat).some((x) => same(x, a)), `mossa non valida: ${JSON.stringify(a)}`);
  return game.apply(s, seat, a);
}
const types = (s, seat) => [...new Set(game.legal(s, seat).map((a) => a.type))];
const find = (s, seat, pred) => game.legal(s, seat).find(pred);

test('scala 40: mazzo da 108 carte, distribuzione da 13, pozzo senza jolly, comincia il posto 0', () => {
  const d = deck108();
  assert.equal(d.length, 108);
  assert.equal(new Set(d).size, 108, 'ogni carta ha la sua identità');
  assert.equal(d.filter((c) => c[0] === 'J').length, 4);
  assert.equal(d.filter((c) => face(c) === 'H13').length, 2, 'due re di cuori: H13#1 e H13#2');
  for (let n = 2; n <= 6; n++){
    for (let k = 0; k < 6; k++){
      const s = createMatch(game, { seats: n, seed: seedOf(n * 10 + k) }).state();
      assert.ok(s.hands.every((h) => h.length === 13));
      assert.equal(s.pozzo.length, 1);
      assert.notEqual(s.pozzo[0][0], 'J', 'il pozzo non comincia con un jolly');
      assert.equal(s.tallone.length, 108 - 13 * n - 1);
      assert.equal(new Set([...s.tallone, ...s.pozzo, ...s.hands.flat()]).size, 108);
      assert.equal(s.dealer, n - 1);
      assert.equal(s.turn, 0);
      assert.deepEqual(game.legal(s, 0), [{ type: 'pesca', da: 'tallone' }], 'chi non ha aperto pesca solo dal tallone');
      for (let p = 1; p < n; p++) assert.deepEqual(game.legal(s, p), []);
    }
  }
  assert.throws(() => createMatch(game, { seats: 1, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 7, seed: SEED }), RuleError);
});

test('scala 40: combinazioni — stesso valore, semi diversi, da 3 a 4, un jolly dichiarato', () => {
  const four = meldsFrom(['H7#1', 'Q7#1', 'F7#1', 'P7#1']);
  assert.equal(four.filter((m) => m.kind === 'tris' && m.cards.length === 3).length, 4);
  assert.equal(four.filter((m) => m.kind === 'tris' && m.cards.length === 4).length, 1);
  assert.equal(meldsFrom(['H7#1', 'H7#2', 'Q7#1']).length, 0, 'due carte dello stesso seme non fanno combinazione');
  const j = meldsFrom(['H7#1', 'Q7#1', 'J3']);
  assert.deepEqual(j.map(asList).sort(), ['H7 Q7 F7', 'H7 Q7 P7'], 'il jolly dichiara il seme che manca');
  assert.ok(j.every((m) => m.cards.some((c) => c.id === 'J3')));
  assert.equal(meldsFrom(['H7#1', 'J1', 'J2']).length, 0, 'niente giochi con due jolly');
  const j4 = meldsFrom(['H7#1', 'Q7#1', 'F7#1', 'J1']);
  assert.ok(has(j4, 'H7 Q7 F7 P7') && !j4.some((m) => m.cards.length > 4), 'al massimo quattro carte');
});

test('scala 40: scale — stesso seme in fila, asso prima del 2 o dopo il re, mai in mezzo', () => {
  assert.ok(has(meldsFrom(['H5#1', 'H6#1', 'H7#1']), 'H5 H6 H7'));
  assert.ok(has(meldsFrom(['H1#1', 'H2#1', 'H3#1']), 'H1 H2 H3'));
  assert.ok(has(meldsFrom(['H12#1', 'H13#1', 'H1#1']), 'H12 H13 H14'), 'asso dopo il re');
  assert.equal(meldsFrom(['H13#1', 'H1#1', 'H2#1']).length, 0, 'K-A-2 non vale');
  assert.equal(meldsFrom(['H5#1', 'H6#1', 'Q7#1']).length, 0, 'semi diversi');
  assert.ok(has(meldsFrom(['H5#1', 'H7#1', 'J1']), 'H5 H6 H7'), 'il jolly nel buco');
  const ends = meldsFrom(['H5#1', 'H6#1', 'J1']).map(asList).sort();
  assert.deepEqual(ends, ['H4 H5 H6', 'H5 H6 H7'], 'il jolly in fondo: la posizione lo dichiara');
  const suit = ['H1#1', 'H2#1', 'H3#1', 'H4#1', 'H5#1', 'H6#1', 'H7#1', 'H8#1', 'H9#1', 'H10#1', 'H11#1', 'H12#1', 'H13#1'];
  const all = meldsFrom([...suit, 'J1']);
  assert.ok(all.some((m) => m.cards.length === 14), 'tutto il seme più il jolly: 14 carte');
  assert.ok(all.every((m) => m.cards.length <= 14));
  assert.ok(!meldsFrom(suit).some((m) => m.cards.length > 13), 'senza jolly al massimo 13');
  assert.ok(!meldsFrom([...suit, 'H1#2']).some((m) => m.cards.length > 13), 'mai due assi veri nella stessa scala');
  const dup = meldsFrom(['H5#2', 'H5#1', 'H6#1', 'H7#1']).find((m) => asList(m) === 'H5 H6 H7');
  assert.equal(dup.cards[0].id, 'H5#1', 'delle carte doppie si usa la copia più bassa');
});

test('scala 40: valori — asso 1 o 11, figure 10, jolly come la carta che sostituisce; i 40 punti dell’apertura', () => {
  const pts = (ids, text) => meldPoints(meldsFrom(ids).find((m) => asList(m) === text));
  assert.equal(pts(['H1#1', 'H2#1', 'H3#1'], 'H1 H2 H3'), 6);
  assert.equal(pts(['H12#1', 'H13#1', 'H1#1'], 'H12 H13 H14'), 31);
  assert.equal(pts(['H1#1', 'Q1#1', 'F1#1'], 'H1 Q1 F1'), 33);
  assert.equal(pts(['H9#1', 'Q9#1', 'J1'], 'H9 Q9 F9'), 27, 'il jolly vale 9');
  assert.equal(pts(['P11#1', 'P13#1', 'J1'], 'P11 P12 P13'), 30);
  // gli esempi del regolamento FISCA (art. 4.1)
  assert.equal(pts(['H9#1', 'Q9#1', 'F9#1'], 'H9 Q9 F9') + pts(['P11#1', 'P12#1', 'P13#1'], 'P11 P12 P13'), 57);
  assert.equal(pts(['H4#1', 'Q4#1', 'F4#1'], 'H4 Q4 F4') + pts(['P3#1', 'P4#1', 'P5#1', 'P6#1', 'P7#1'], 'P3 P4 P5 P6 P7'), 37);
  assert.deepEqual(['J2', 'H1#1', 'Q13#2', 'F7#1', 'P10#1'].map(cardPoints), [25, 11, 10, 7, 10]);
  assert.equal(handPoints(['J2', 'H1#1', 'Q13#2']), 46);
  const plan = findOpening(['H9#1', 'Q9#1', 'F9#1', 'P11#1', 'P12#1', 'P13#1', 'Q2#1', 'F4#1'], { minKeep: 1 });
  assert.ok(plan && plan.reduce((t, m) => t + meldPoints(m), 0) >= 40);
  assert.equal(findOpening(['H4#1', 'Q4#1', 'F4#1', 'P3#1', 'P4#1', 'P5#1', 'P6#1', 'P7#1', 'Q9#2'], { minKeep: 1 }), null, '37 punti non bastano');
  const twins = findOpening(['H8#1', 'Q8#1', 'F8#1', 'H8#2', 'Q8#2', 'P8#2', 'F2#1'], { minKeep: 1 });
  assert.equal(twins?.length, 2, 'due combinazioni di otto con le carte gemelle');
  assert.equal(new Set(twins.flatMap((m) => m.cards.map((c) => c.id))).size, 6);
});

test('scala 40: attaccare — combinazione al quarto seme, scala alle due estremità, asso e jolly', () => {
  const tris = meld('m1', 1, 'tris', 7, [['H7#1'], ['Q7#1'], ['F7#1']]);
  assert.deepEqual(attachOptions(tris, 'P7#2'), ['P7']);
  assert.deepEqual(attachOptions(tris, 'H7#2'), [], 'seme già presente');
  assert.deepEqual(attachOptions(tris, 'J1'), ['P7'], 'il jolly prende il seme che manca');
  const full = meld('m2', 1, 'tris', 7, [['H7#1'], ['Q7#1'], ['F7#1'], ['P7#1']]);
  assert.deepEqual(attachOptions(full, 'J1'), [], 'combinazione piena');
  const trisJ = meld('m3', 1, 'tris', 5, [['H5#1'], ['Q5#1'], ['J2', 'F5']]);
  assert.deepEqual(attachOptions(trisJ, 'J1'), [], 'un solo jolly per gioco');
  assert.deepEqual(attachOptions(trisJ, 'P5#1'), ['P5']);
  const seq = meld('m4', 0, 'scala', 'H', [['H2#1'], ['H3#1'], ['H4#1'], ['H5#1'], ['H6#1'], ['H7#1'], ['H8#1'], ['H9#1'], ['H10#1'], ['H11#1'], ['H12#1'], ['H13#1']]);
  assert.deepEqual(attachOptions(seq, 'H1#2'), ['H1', 'H14'], 'l’asso prima del 2 o dopo il re');
  assert.deepEqual(attachOptions(seq, 'J1'), ['H1', 'H14']);
  assert.deepEqual(attachOptions(seq, 'Q1#2'), [], 'altro seme');
  const low = meld('m5', 0, 'scala', 'H', [['H1#1'], ['H2#1'], ['H3#1']]);
  assert.deepEqual(attachOptions(low, 'H4#1'), ['H4']);
  assert.deepEqual(attachOptions(low, 'H13#1'), [], 'non si gira dopo l’asso');
  const almost = meld('m6', 0, 'scala', 'Q', [['Q1#1', 'Q1'], ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((r) => [`Q${r}#1`])]);
  assert.deepEqual(attachOptions(almost, 'Q1#2'), [], 'mai due assi veri nella stessa scala');
  assert.deepEqual(attachOptions(almost, 'J4'), ['Q14'], 'il jolly sì: 14 carte');
});

test('scala 40: apertura composta in privato — prepara, togli, apri con almeno 40 punti', () => {
  const hand0 = ['H9#1', 'Q9#1', 'F9#1', 'P11#1', 'P12#1', 'P13#1', 'Q2#1', 'F4#1', 'H6#2', 'P3#2', 'Q5#1', 'F8#1', 'H3#1', 'P10#1'];
  const other = ['F13#1', 'F13#2', 'Q11#1', 'H2#2', 'Q6#2', 'F6#1', 'P4#1', 'H8#2', 'Q8#1', 'F10#1', 'H12#2', 'Q12#2', 'P5#2'];
  let s = rigged({ hands: [hand0, other, other.map((c) => c.replace('#1', '#x').replace('#2', '#1').replace('#x', '#2'))] });
  assert.ok(!types(s, 0).includes('attacca') && !types(s, 0).includes('apri'));
  const tris9 = find(s, 0, (a) => a.type === 'prepara' && a.cards.join() === 'H9#1,Q9#1,F9#1');
  const jqk = find(s, 0, (a) => a.type === 'prepara' && a.cards.join() === 'P11#1,P12#1,P13#1');
  assert.ok(tris9 && jqk);
  s = act(s, 0, tris9);
  assert.equal(game.view(s, 0).stagePoints, 27);
  assert.ok(!types(s, 0).includes('apri'), '27 punti non bastano');
  for (const seat of [null, 1, 2]){
    const json = JSON.stringify(game.view(s, seat));
    assert.ok(!json.includes('H9#1') && !json.includes('Q9#1'), 'i giochi preparati restano privati');
  }
  assert.equal(game.view(s, null).handCounts[0], 14, 'il conto delle carte non tradisce la preparazione');
  s = act(s, 0, { type: 'togli', i: 0 });
  assert.equal(s.stage.length, 0);
  s = act(s, 0, tris9); s = act(s, 0, jqk);
  assert.equal(game.view(s, 0).stagePoints, 57);
  s = act(s, 0, { type: 'apri' });
  assert.ok(s.opened[0]);
  assert.equal(s.melds.length, 2);
  assert.equal(s.hands[0].length, 8);
  assert.deepEqual(s.last, { n: s.last.n, seat: 0, type: 'apri', melds: ['m50', 'm51'], points: 57 });
  assert.ok(find(s, 0, (a) => a.type === 'attacca' && a.card === 'P10#1' && a.as === 'P10'), 'dopo l’apertura si attacca, anche nello stesso turno');
  // scartare senza aprire: i giochi preparati tornano in mano senza che nessuno li veda
  let t = rigged({ hands: [hand0, other, other] });
  t = act(t, 0, find(t, 0, (a) => a.type === 'prepara' && a.cards.join() === 'H9#1,Q9#1,F9#1'));
  assert.ok(!find(t, 0, (a) => a.type === 'scarta' && a.card === 'H9#1'), 'una carta preparata non si scarta');
  t = act(t, 0, { type: 'scarta', card: 'Q2#1' });
  assert.equal(t.stage.length, 0);
  assert.ok(['H9#1', 'Q9#1', 'F9#1'].every((c) => t.hands[0].includes(c)));
  assert.equal(t.opened[0], false);
  assert.ok(!JSON.stringify(game.view(t, null)).includes('H9#1'));
});

test('scala 40: pozzo — solo dopo l’apertura e solo se la carta si usa subito', () => {
  const tris = meld('m1', 1, 'tris', 7, [['H7#1'], ['Q7#1'], ['F7#1']]);
  const hand = ['H2#1', 'Q9#1', 'F11#1', 'P13#2'];
  let s = rigged({ hands: [hand, ['H3#1', 'H4#1'], ['Q3#1', 'Q4#1']], melds: [tris], pozzo: ['Q12#1', 'P7#2'], phase: 'pesca', opened: [true, true, false] });
  assert.deepEqual(game.legal(s, 0), [{ type: 'pesca', da: 'tallone' }, { type: 'pesca', da: 'pozzo' }]);
  s = act(s, 0, { type: 'pesca', da: 'pozzo' });
  assert.equal(s.must, 'P7#2');
  assert.deepEqual(game.legal(s, 0), [{ type: 'attacca', meld: 'm1', card: 'P7#2', as: 'P7' }], 'si deve usare subito: niente scarto');
  assert.deepEqual(game.view(s, null).last.card, 'P7#2', 'la carta presa dal pozzo è pubblica');
  s = act(s, 0, game.legal(s, 0)[0]);
  assert.equal(s.must, null);
  assert.ok(types(s, 0).includes('scarta'));
  const useless = rigged({ hands: [hand, ['H3#1'], ['Q3#1']], melds: [tris], pozzo: ['P12#1'], phase: 'pesca', opened: [true, true, false] });
  assert.deepEqual(game.legal(useless, 0), [{ type: 'pesca', da: 'tallone' }], 'carta che non si usa: niente pozzo');
  const closed = rigged({ hands: [hand, ['H3#1'], ['Q3#1']], melds: [tris], pozzo: ['P7#2'], phase: 'pesca', opened: [false, true, false] });
  assert.deepEqual(game.legal(closed, 0), [{ type: 'pesca', da: 'tallone' }], 'senza apertura niente pozzo');
  // con un gioco nuovo: la carta del pozzo ha la precedenza sulla gemella in mano
  let g = rigged({ hands: [['Q9#1', 'Q10#1', 'Q11#2', 'H5#1', 'P2#1'], ['H3#1'], ['Q3#1']], melds: [], pozzo: ['Q11#1'], phase: 'pesca', opened: [true, true, false] });
  g = act(g, 0, { type: 'pesca', da: 'pozzo' });
  assert.ok(game.legal(g, 0).every((a) => a.type === 'cala' && a.cards.includes('Q11#1')), 'si usa proprio la carta del pozzo');
});

test('scala 40: sostituire il jolly — con la carta vera, poi il jolly va usato subito', () => {
  const seq = meld('m1', 1, 'scala', 'H', [['H5#1'], ['J2', 'H6'], ['H7#1']]);
  let s = rigged({ hands: [['H6#2', 'Q9#1', 'F9#1', 'P2#1', 'F13#1'], ['H3#1'], ['Q3#1']], melds: [seq], opened: [true, true, false] });
  const sub = find(s, 0, (a) => a.type === 'sostituisci');
  assert.deepEqual(sub, { type: 'sostituisci', meld: 'm1', card: 'H6#2' });
  s = act(s, 0, sub);
  assert.equal(s.must, 'J2');
  assert.deepEqual(s.melds[0].cards.map((c) => c.id), ['H5#1', 'H6#2', 'H7#1']);
  const after = game.legal(s, 0);
  assert.ok(after.length && after.every((a) => (a.type === 'cala' && a.cards.includes('J2')) || (a.type === 'attacca' && a.card === 'J2')), 'solo mosse che usano il jolly');
  assert.ok(!after.some((a) => a.type === 'scarta'));
  s = act(s, 0, after.find((a) => a.type === 'cala'));
  assert.equal(s.must, null);
  // se poi il jolly non si potrebbe usare, la sostituzione non si propone
  const four = meld('m2', 1, 'tris', 9, [['H9#1'], ['Q9#1'], ['F9#1'], ['J1', 'P9']]);
  const stuck = rigged({ hands: [['P9#2', 'H2#1'], ['H3#1'], ['Q3#1']], melds: [four], opened: [true, true, false] });
  assert.ok(!types(stuck, 0).includes('sostituisci'));
  const notOpened = rigged({ hands: [['H6#2', 'Q9#1', 'F9#1', 'P2#1'], ['H3#1'], ['Q3#1']], melds: [seq], opened: [false, true, false] });
  assert.ok(!types(notOpened, 0).includes('sostituisci') && !types(notOpened, 0).includes('attacca'), 'prima si apre');
});

test('scala 40: scarto — non una carta che si attacca (salvo chiudere; in due chi ha aperto può)', () => {
  const tris = meld('m1', 1, 'tris', 7, [['H7#1'], ['Q7#1'], ['F7#1']]);
  const s3 = rigged({ hands: [['P7#1', 'H2#1', 'Q9#2'], ['H3#1'], ['Q3#1']], melds: [tris], opened: [true, true, false] });
  const d3 = game.legal(s3, 0).filter((a) => a.type === 'scarta').map((a) => a.card);
  assert.deepEqual(d3.sort(), ['H2#1', 'Q9#2'], 'in tre il 7 che attacca non si scarta');
  const j3 = rigged({ hands: [['J1', 'H2#1', 'Q9#2'], ['H3#1'], ['Q3#1']], melds: [tris], opened: [true, true, false] });
  assert.ok(!game.legal(j3, 0).some((a) => a.type === 'scarta' && a.card === 'J1'), 'anche il jolly si attacca');
  const s2 = rigged({ seats: 2, hands: [['P7#1', 'H2#1', 'Q9#2'], ['H3#1']], melds: [tris], opened: [true, true] });
  assert.ok(game.legal(s2, 0).some((a) => a.type === 'scarta' && a.card === 'P7#1'), 'in due chi ha aperto può');
  const u2 = rigged({ seats: 2, hands: [['P7#1', 'H2#1', 'Q9#2'], ['H3#1']], melds: [tris], opened: [false, true] });
  assert.ok(!game.legal(u2, 0).some((a) => a.type === 'scarta' && a.card === 'P7#1'), 'in due chi non ha aperto no');
  const last = rigged({ hands: [['P7#1'], ['H3#1'], ['Q3#1']], melds: [tris], opened: [true, true, false] });
  assert.deepEqual(game.legal(last, 0).filter((a) => a.type === 'scarta'), [{ type: 'scarta', card: 'P7#1' }], 'chiudendo si scarta anche una carta che attacca');
  const all = rigged({ hands: [['P7#1', 'P7#2', 'J1'], ['H3#1'], ['Q3#1']], melds: [tris], opened: [false, true, false] });
  assert.equal(game.legal(all, 0).filter((a) => a.type === 'scarta').length, 2, 'se tutte attaccano si scarta comunque (una per faccia)');
});

test('scala 40: al primo giro non si chiude — si tengono almeno due carte', () => {
  const hand = ['H5#1', 'H6#1', 'H7#1', 'Q2#1'];
  const first = rigged({ hands: [hand, ['H3#1'], ['Q3#1']], opened: [true, false, false], turns: [0, 0, 0] });
  assert.ok(!types(first, 0).includes('cala'), 'calare tre carte su quattro lascerebbe la sola carta dello scarto');
  const second = rigged({ hands: [hand, ['H3#1'], ['Q3#1']], opened: [true, false, false], turns: [1, 1, 1] });
  assert.ok(types(second, 0).includes('cala'));
  const noEmpty = rigged({ hands: [['H5#1', 'H6#1', 'H7#1'], ['H3#1'], ['Q3#1']], opened: [true, false, false] });
  assert.ok(!types(noEmpty, 0).includes('cala'), 'non si resta senza carte senza scartare (art. 6.2)');
});

test('scala 40: chiusura, punti delle carte in mano, eliminazione a 101 e fine partita', () => {
  let s = rigged({ hands: [['H5#1'], ['J1', 'H1#2', 'Q13#1', 'F7#1'], ['F2#1', 'F3#1']], opened: [true, true, true], scores: [20, 60, 99] });
  s = act(s, 0, { type: 'scarta', card: 'H5#1' });
  assert.equal(s.phase, 'riepilogo');
  assert.equal(s.summary.closer, 0);
  assert.deepEqual(s.summary.points, [0, 53, 5]);
  assert.deepEqual(s.scores, [20, 113, 104]);
  assert.deepEqual(s.summary.out, [1, 2]);
  assert.ok(s.final);
  assert.deepEqual(s.summary.winners, [0]);
  assert.equal(game.status(s).over, false, 'il riepilogo resta finché qualcuno va avanti');
  assert.deepEqual(game.legal(s, 2), [{ type: 'avanti' }], 'anche chi è uscito può andare avanti');
  s = act(s, 2, { type: 'avanti' });
  const r = game.status(s).result;
  assert.deepEqual(r.winners, [0]);
  assert.deepEqual(r.ranking, [0, 2, 1]);
  // si continua: il mazzo passa a sinistra, chi è uscito non riceve carte
  let c = rigged({ seats: 4, hands: [['H5#1'], ['F7#1'], ['J1', 'J2', 'J3', 'J4', 'H1#1'], ['F2#1']], opened: [true, true, true, true] });
  c = act(c, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(c.summary.out, [2]);
  assert.ok(!c.final);
  c = act(c, 1, { type: 'avanti' });
  assert.equal(c.dealer, 0, 'il mazziere era il posto 3: passa al posto 0');
  assert.equal(c.turn, 1);
  assert.equal(c.hands[2].length, 0);
  assert.ok([0, 1, 3].every((p) => c.hands[p].length === 13));
  assert.equal(c.handNo, 2);
});

test('scala 40: varianti — chi non ha aperto paga 100, chiusura in mano, 201, una mano sola', () => {
  const hands = [['H5#1'], ['F7#1', 'F8#1'], ['Q2#1', 'Q3#1']];
  let s = rigged({ hands, opened: [true, true, false], options: { nonApertoCento: true } });
  s = act(s, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(s.summary.points, [0, 15, 100]);
  // chiusura in mano: apre e chiude nello stesso turno
  const suit = ['H1#1', 'H2#1', 'H3#1', 'H4#1', 'H5#1', 'H6#1', 'H7#1', 'H8#1', 'H9#1', 'H10#1', 'H11#1', 'H12#1', 'H13#1'];
  let m = rigged({ hands: [[...suit, 'Q5#1'], ['F7#1', 'F8#1'], ['Q2#1', 'Q3#1']], opened: [false, true, false], options: { chiusuraInMano: true } });
  m = act(m, 0, find(m, 0, (a) => a.type === 'prepara' && a.cards.length === 13));
  m = act(m, 0, { type: 'apri' });
  m = act(m, 0, { type: 'scarta', card: 'Q5#1' });
  assert.ok(m.summary.inMano);
  assert.deepEqual(m.summary.points, [0, 30, 100], 'doppio a chi ha aperto, 100 a chi ha ancora tutte le carte');
  let plain = rigged({ hands: [[...suit, 'Q5#1'], ['F7#1', 'F8#1'], ['Q2#1', 'Q3#1']], opened: [false, true, false] });
  plain = act(plain, 0, find(plain, 0, (a) => a.type === 'prepara' && a.cards.length === 13));
  plain = act(plain, 0, { type: 'apri' });
  plain = act(plain, 0, { type: 'scarta', card: 'Q5#1' });
  assert.deepEqual(plain.summary.points, [0, 15, 5], 'senza variante si conta normalmente');
  let d2 = rigged({ hands: [['H5#1'], ['F7#1'], ['J1', 'J2']], opened: [true, true, true], scores: [0, 0, 120], options: { uscita: 201 } });
  d2 = act(d2, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(d2.summary.out, [], 'a 170 con il limite 201 si resta');
  let d3 = rigged({ hands: [['H5#1'], ['F7#1'], ['J1', 'J2']], opened: [true, true, true], scores: [0, 0, 160], options: { uscita: 201 } });
  d3 = act(d3, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(d3.summary.out, [2], 'a 210 si esce');
  let one = rigged({ hands: [['H5#1'], ['F7#1'], ['J1', 'J2']], opened: [true, true, true], options: { uscita: UNA_MANO } });
  one = act(one, 0, { type: 'scarta', card: 'H5#1' });
  assert.ok(one.final);
  one = act(one, 1, { type: 'avanti' });
  const r = game.status(one).result;
  assert.deepEqual(r.winners, [0]);
  assert.ok(r.single);
  assert.deepEqual(r.ranking, [0, 1, 2], 'poi chi ha meno punti in mano');
});

test('scala 40: varianti — apertura con lo scarto, apertura senza jolly', () => {
  const hand = ['H9#1', 'Q9#1', 'P11#1', 'P12#1', 'P13#1', 'Q2#1', 'F4#1', 'H6#2', 'P3#2', 'Q5#1', 'F8#1', 'H3#1', 'Q13#1'];
  const others = [['H3#2'], ['Q3#2']];
  const off = rigged({ hands: [hand, ...others], pozzo: ['F9#1'], phase: 'pesca' });
  assert.deepEqual(game.legal(off, 0), [{ type: 'pesca', da: 'tallone' }]);
  let s = rigged({ hands: [hand, ...others], pozzo: ['F9#1'], phase: 'pesca', options: { aperturaConScarto: true } });
  assert.ok(game.legal(s, 0).some((a) => a.da === 'pozzo'), 'con il nove dal pozzo si aprono 57 punti');
  s = act(s, 0, { type: 'pesca', da: 'pozzo' });
  assert.ok(game.legal(s, 0).filter((a) => a.type === 'prepara').every((a) => a.cards.includes('F9#1')), 'si comincia dal gioco con la carta del pozzo');
  assert.ok(!types(s, 0).includes('scarta'));
  s = act(s, 0, find(s, 0, (a) => a.type === 'prepara' && a.cards.join() === 'H9#1,Q9#1,F9#1'));
  s = act(s, 0, find(s, 0, (a) => a.type === 'prepara' && a.cards.join() === 'P11#1,P12#1,P13#1'));
  assert.ok(!types(s, 0).includes('scarta'), 'finché non apre non scarta');
  s = act(s, 0, { type: 'apri' });
  assert.equal(s.must, null);
  assert.ok(types(s, 0).includes('scarta'));
  const nope = rigged({ hands: [hand, ...others], pozzo: ['H2#2'], phase: 'pesca', options: { aperturaConScarto: true } });
  assert.deepEqual(game.legal(nope, 0), [{ type: 'pesca', da: 'tallone' }], 'carta che non serve ad aprire');
  // senza jolly: il gioco con il jolly non conta per i 40
  const hj = ['H9#1', 'Q9#1', 'J1', 'P11#1', 'P12#1', 'P13#1', 'Q2#1', 'F4#1', 'H6#2', 'P3#2', 'Q5#1', 'F8#1', 'H3#1', 'Q13#1'];
  let nj = rigged({ hands: [hj, ...others], options: { aperturaSenzaJolly: true } });
  nj = act(nj, 0, find(nj, 0, (a) => a.type === 'prepara' && a.cards.join() === 'H9#1,Q9#1,J1,P9#1'.replace(',P9#1', '') && a.jolly === 'F9'));
  nj = act(nj, 0, find(nj, 0, (a) => a.type === 'prepara' && a.cards.join() === 'P11#1,P12#1,P13#1'));
  assert.ok(!types(nj, 0).includes('apri'), '30 punti puliti non bastano');
  let yj = rigged({ hands: [hj, ...others] });
  yj = act(yj, 0, find(yj, 0, (a) => a.type === 'prepara' && a.cards.join() === 'H9#1,Q9#1,J1' && a.jolly === 'F9'));
  yj = act(yj, 0, find(yj, 0, (a) => a.type === 'prepara' && a.cards.join() === 'P11#1,P12#1,P13#1'));
  assert.ok(types(yj, 0).includes('apri'), 'senza la variante il jolly conta');
});

test('scala 40: tallone finito — il pozzo, tranne l’ultimo scarto, torna tallone; se non c’è niente la mano finisce', () => {
  let s = rigged({ hands: [['H2#1', 'Q9#2'], ['H3#1', 'Q4#1'], ['Q3#1', 'F5#1']], tallone: ['F11#1'], pozzo: ['P5#1', 'P6#2', 'H8#2'], phase: 'pesca', opened: [true, true, true] });
  s = act(s, 0, { type: 'pesca', da: 'tallone' });
  assert.equal(s.tallone.length, 0);
  s = act(s, 0, { type: 'scarta', card: 'F11#1' });
  assert.deepEqual(s.pozzo, ['F11#1']);
  assert.deepEqual(s.tallone.slice().sort(), ['H8#2', 'P5#1', 'P6#2']);
  assert.equal(s.phase, 'pesca');
  assert.equal(s.turn, 1);
  let e = rigged({ hands: [['H2#1', 'Q9#2'], ['H3#1', 'Q4#1'], ['Q3#1', 'F5#1']], tallone: ['F11#1'], pozzo: [], phase: 'pesca', opened: [true, true, false] });
  e = act(e, 0, { type: 'pesca', da: 'tallone' });
  e = act(e, 0, { type: 'scarta', card: 'F11#1' });
  assert.equal(e.phase, 'riepilogo');
  assert.equal(e.summary.closer, null);
  assert.deepEqual(e.summary.points, [11, 7, 8], 'ognuno paga le carte che ha');
});

/** Gioca fino alla fine. pick(legal, seat, m). each(m): controlli a ogni passo. */
function playOut(m, pick, { each, guardMax = 40000 } = {}){
  let guard = 0, slow = 0;
  while (!m.status().over){
    const seat = m.status().turn ?? seatsOf(m.seats).find((i) => m.legal(i).length);
    assert.ok(seat != null, 'partita ferma: nessuno può muovere');
    const t0 = performance.now();
    const legal = m.legal(seat);
    slow = Math.max(slow, performance.now() - t0);
    assert.ok(legal.length, `il posto di turno ${seat} non ha mosse (fase ${m.state().phase})`);
    m.act(seat, pick(legal, seat, m));
    each?.(m);
    assert.ok(++guard < guardMax, 'la partita non finisce');
  }
  return { result: m.status().result, slow, moves: guard };
}
/** Caso «guidato»: a caso, ma apre quando può e preferisce calare e attaccare allo scartare. */
function randomPick(rng){
  return (legal) => {
    const apri = legal.find((a) => a.type === 'apri');
    if (apri && rng.next() < 0.9) return apri;
    return legal[rng.int(legal.length)];
  };
}

test('scala 40: partite complete a caso e con il computer, da 2 a 6 giocatori; replay; legal veloce', () => {
  let slowest = 0;
  for (let n = 2; n <= 6; n++){
    const runs = [
      ['caso', { uscita: UNA_MANO }], ['caso', { aperturaConScarto: true, nonApertoCento: true }],
      ['facile', {}], ['normale', { chiusuraInMano: true, aperturaSenzaJolly: true }], ['bravo', { aperturaConScarto: true }],
    ];
    runs.forEach(([mode, options], k) => {
      const seed = seedOf(n * 31 + k);
      const m = createMatch(game, { seats: n, seed, options });
      const rng = createRng(seedOf(n * 31 + k + 7));
      const pick = mode === 'caso' ? randomPick(rng) : (legal, seat, mm) => {
        const mv = chooseMove(mm.view(seat), legal, { level: mode, rnd: rng.next });
        assert.ok(legal.some((a) => same(a, mv)), 'il computer sceglie una mossa valida');
        return mv;
      };
      const { result, slow } = playOut(m, pick, { each: (mm) => {
        const s = mm.state();
        if (s.phase === 'over') return;
        const total = s.hands.flat().length + s.tallone.length + s.pozzo.length + s.melds.reduce((t, x) => t + x.cards.length, 0);
        assert.equal(total, 108, 'nessuna carta si perde o si duplica');
        for (const x of s.melds) assert.ok(x.cards.filter((c) => c.id[0] === 'J').length <= 1, 'un jolly per gioco');
      } });
      slowest = Math.max(slowest, slow);
      assert.ok(result.winners.length >= 1);
      assert.equal(new Set(result.ranking).size, n);
      const again = replay(game, { seats: n, options, seed, log: m.log() });
      assert.deepEqual(again.status(), m.status(), 'il replay dà lo stesso risultato');
    });
  }
  assert.ok(slowest < 50, `legal troppo lento: ${slowest.toFixed(1)} ms`);
});

test('scala 40: viste — mai le carte degli altri, il tallone o il pozzo sotto l’ultima; a fine mano le mani si mostrano', () => {
  for (const n of [2, 3, 6]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 500), options: { aperturaConScarto: true } });
    const rng = createRng(seedOf(n + 501));
    let guard = 0;
    while (!m.status().over && guard++ < 700){
      const s = m.state();
      const open = s.phase === 'riepilogo';
      const pub = new Set([s.last?.card, s.last?.jolly].filter(Boolean));
      for (const seat of [null, ...seatsOf(n)]){
        const v = m.view(seat);
        const json = JSON.stringify(v);
        assert.ok(!json.includes('"tallone":') && !json.includes('"rng"') && !json.includes('"hands":[[') || open, 'niente tallone, rng o mani nella vista');
        for (const c of s.tallone) assert.ok(!json.includes(`"${c}"`), `tallone visibile: ${c}`);
        for (const c of s.pozzo.slice(0, -1)) if (!pub.has(c)) assert.ok(!json.includes(`"${c}"`), `pozzo coperto visibile: ${c}`);
        for (let p = 0; p < n; p++){
          if (p === seat) continue;
          for (const c of s.hands[p]) if (!pub.has(c) && !(open)) assert.ok(!json.includes(`"${c}"`), `carta di ${p} visibile a ${seat}: ${c}`);
        }
        if (seat != null) assert.deepEqual(v.mano, sortHand(s.hands[seat]), 'la propria mano');
        if (open && seat == null) for (const p of seatsOf(n)) if (!s.out[p] || s.summary.out.includes(p)) assert.deepEqual(v.summary.hands[p], sortHand(s.hands[p]));
      }
      const seat = m.status().turn ?? 0;
      const legal = m.legal(seat);
      m.act(seat, chooseMove(m.view(seat), legal, { level: 'normale', rnd: rng.next }));
    }
  }
});

test('scala 40: mosse non valide rifiutate; apply puro; stato solo JSON', () => {
  const m = createMatch(game, { seats: 3, seed: SEED });
  assert.throws(() => m.act(1, { type: 'pesca', da: 'tallone' }), RuleError, 'non è il suo turno');
  assert.throws(() => m.act(0, { type: 'pesca', da: 'pozzo' }), RuleError, 'senza apertura niente pozzo');
  assert.throws(() => m.act(0, { type: 'scarta', card: m.state().hands[0][0] }), RuleError, 'prima si pesca');
  assert.throws(() => game.apply(m.state(), 0, { type: 'vola' }), RuleError);
  const before = JSON.stringify(m.state());
  const after = game.apply(m.state(), 0, { type: 'pesca', da: 'tallone' });
  assert.equal(JSON.stringify(m.state()), before, 'apply non modifica lo stato in ingresso');
  assert.deepEqual(JSON.parse(JSON.stringify(after)), after);
  m.act(0, { type: 'pesca', da: 'tallone' });
  const hand = m.state().hands[0];
  assert.throws(() => m.act(0, { type: 'scarta', card: 'J9' }), RuleError, 'carta che non c’è');
  assert.throws(() => m.act(0, { type: 'cala', cards: hand.slice(0, 3), jolly: null }), RuleError, 'senza apertura non si cala');
  assert.throws(() => m.act(0, { type: 'apri' }), RuleError, 'niente da aprire');
  const sc = m.legal(0).find((a) => a.type === 'scarta');
  assert.throws(() => m.act(0, { card: sc.card, type: 'scarta' }), RuleError, 'solo mosse in forma esatta');
  m.act(0, sc);
  assert.equal(m.status().turn, 1);
});

test('scala 40: il computer apre quando può, usa la carta del pozzo e non si blocca', () => {
  const hand = ['H9#1', 'Q9#1', 'F9#1', 'P11#1', 'P12#1', 'P13#1', 'Q2#1', 'F4#1', 'H6#2', 'P3#2', 'Q5#1', 'F8#1', 'H3#1', 'P10#1'];
  let s = rigged({ hands: [hand, ['H3#2', 'Q4#1'], ['Q3#2', 'F5#1']] });
  for (let k = 0; k < 6 && !s.opened[0]; k++) s = act(s, 0, chooseMove(game.view(s, 0), game.legal(s, 0), { level: 'normale', rnd: () => 0.5 }));
  assert.ok(s.opened[0], 'ha aperto');
  const tris = meld('m1', 1, 'tris', 7, [['H7#1'], ['Q7#1'], ['F7#1']]);
  const p = rigged({ hands: [['H2#1', 'Q9#1', 'F11#1', 'P13#2'], ['H3#1'], ['Q3#1']], melds: [tris], pozzo: ['P7#2'], phase: 'pesca', opened: [true, true, false] });
  assert.deepEqual(chooseMove(game.view(p, 0), game.legal(p, 0), { level: 'bravo', rnd: () => 0.5 }), { type: 'pesca', da: 'pozzo' });
  const d = rigged({ hands: [['J1', 'H13#1', 'H2#1', 'Q5#1'], ['H3#1'], ['Q3#1']], opened: [true, true, false] });
  const mv = chooseMove(game.view(d, 0), game.legal(d, 0), { level: 'normale', rnd: () => 0.5 });
  assert.equal(mv.type, 'scarta');
  assert.notEqual(mv.card, 'J1', 'il jolly non si butta');
  assert.equal(mv.card, 'H13#1', 'si scarta la carta alta senza compagne');
  assert.equal(chooseMove(game.view(d, 1), [], {}), null);
});

/** Il computer gioca il suo turno fino allo scarto; → lo stato dopo. */
function turnoDelComputer(s, seat, level){
  for (let k = 0; k < 12 && s.turn === seat && s.phase === 'gioca'; k++) s = act(s, seat, chooseMove(game.view(s, seat), game.legal(s, seat), { level, rnd: () => 0.5 }));
  return s;
}

test('scala 40: il computer chiude quando può — attacca anche il jolly, e preferisce chiudere ai giochi che valgono di più (audit del 18/12/2026)', () => {
  // con due carte, il jolly che si attacca e una carta da scartare: un esperto attacca il jolly e chiude
  const scala = meld('m1', 1, 'scala', 'H', [['H5#1'], ['H6#1'], ['H7#1']]);
  for (const level of ['normale', 'bravo']){
    const s = turnoDelComputer(rigged({ hands: [['F2#1', 'J1'], ['Q3#1', 'Q4#1'], ['P3#1', 'P4#1']], melds: [scala], opened: [true, true, true] }), 0, level);
    assert.equal(s.phase, 'riepilogo', `${level}: la mano è finita`);
    assert.equal(s.summary.closer, 0, `${level}: ha chiuso il computer`);
  }
  // il tris dei 6 con il jolly toglie più punti, ma lascia due carte che non si usano: la scala con il jolly, l'attacco
  // del 6 di quadri e lo scarto del 6 di picche chiudono la mano
  const quadri = meld('m1', 1, 'scala', 'Q', [['Q7#1'], ['Q8#1'], ['Q9#1'], ['Q10#1']]);
  for (const level of ['normale', 'bravo']){
    const s = turnoDelComputer(rigged({ hands: [['P6#2', 'F2#1', 'Q6#1', 'F3#1', 'J3'], ['H3#1', 'H4#1'], ['P3#1', 'P4#1']], melds: [quadri], opened: [true, true, true] }), 0, level);
    assert.equal(s.summary?.closer, 0, `${level}: ha chiuso il computer`);
  }
});

test('scala 40: il computer usa per chiudere il jolly appena sostituito, che va usato subito (audit del 18/12/2026)', () => {
  // ha appena sostituito un jolly e lo deve usare in questo turno. Attaccarlo ai picche (6 o 2) non porta a niente;
  // attaccarlo ai fiori come 3 lascia attaccare il 2 di fiori e scartare il 6: la mano si chiude
  const picche = meld('m1', 1, 'scala', 'P', [['P3#1'], ['P4#1'], ['P5#1']]);
  const fiori = meld('m2', 1, 'scala', 'F', [['F4#2'], ['F5#1'], ['F6#2']]);
  for (const level of ['normale', 'bravo']){
    let s = rigged({ hands: [['F6#1', 'F2#1', 'J1'], ['Q3#1', 'Q4#1'], ['H3#1', 'H4#1']], melds: [picche, fiori], opened: [true, true, true] });
    s.must = 'J1';
    s = turnoDelComputer(s, 0, level);
    assert.equal(s.summary?.closer, 0, `${level}: ha chiuso il computer`);
  }
});

// ---------- interfaccia ----------
const membersOf = (n) => seatsOf(n).map((seat) => ({ id: `g${seat}`, name: seat === 1 ? '<b>Pino' : `Gioc ${seat}`, seat, bot: null }));
const stOf = (state, seat, n = state.n) => ({ table: { members: membersOf(n), options: state.options, game: 'scala-40' }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: game.view(state, seat), legal: seat == null ? [] : game.legal(state, seat), status: game.status(state) });
/**
 * La strada dei gesti per una mossa valida (10 §4): che cosa si trascina e dove; se la mossa si fa in più modi, la
 * variante disegnata sopra la mano. Controlla che il punto d'arrivo sia acceso (bersagli) e disegnato, e che le sorgenti
 * che si toccano (data-act) diano la stessa mossa. → la mossa che ne esce
 */
function conGesto(st, a, html = ui.table(st, null) + ui.hand(st, null)){
  const disegnato = (attr, k) => html.includes(`${attr}="${k}"`);
  const porta = (carte, chiave) => {
    const accesi = ui.bersagli(st, carte);
    assert.ok(accesi.includes(chiave), `${chiave} acceso per ${carte}: ${accesi}`);
    assert.ok(disegnato('data-drop', chiave), `${chiave} disegnato`);
    let r = ui.lascia(st, carte, chiave, null);
    if (r && !r.action){
      // più modi: la scelta resta aperta e le varianti sono disegnate sopra la mano
      assert.deepEqual(r.sel, { carte, su: chiave });
      const h = ui.hand(st, r.sel);
      const k = accesi.filter((x) => x.startsWith(`${chiave}:`)).find((x) => same(ui.lascia(st, carte, x, r.sel)?.action, a));
      assert.ok(k && h.includes(`data-drop="${k}"`), `variante per ${JSON.stringify(a)}`);
      assert.deepEqual(ui.keep(st, r.sel), r.sel, 'la scelta resta aperta');
      r = ui.lascia(st, carte, k, r.sel);
    }
    return r?.action;
  };
  const sorgente = (k, act) => {
    assert.ok(disegnato('data-trascina', k), `sorgente ${k}`);
    assert.deepEqual(ui.act(st, act), a, `data-act ${act}`);
  };
  switch (a.type){
    case 'pesca': { const k = a.da === 'tallone' ? 'mazzo' : 'pozzo'; sorgente(k, a.da); return porta([k], 'mano'); }
    case 'prepara': case 'cala': return porta(a.cards, 'nuovo');
    case 'attacca': return porta([a.card], `m:${a.meld}`);
    case 'sostituisci': return porta([a.card], `j:${a.meld}`);
    case 'scarta': return porta([a.card], 'pozzo');
    case 'togli': sorgente(`prep:${a.i}`, `togli|${a.i}`); return porta([`prep:${a.i}`], 'mano');
    case 'apri': sorgente('apertura', 'apri'); assert.deepEqual(porta(['prep:0'], 'nuovo'), a); return porta(['apertura'], 'nuovo');
    case 'avanti': return ui.act(st, 'avanti');
    default: return null;
  }
}
// i pulsanti di testo che i gesti hanno sostituito (10 §4): non ci sono più, in nessun momento
const VIA = /\b(Pesca|Prendi|Apri|Prepara|Cala|Attacca|Scarta|Togli)\b/;
const testo = (html) => html.replace(/<[^>]*>/g, ' ');

test('scala 40: interfaccia — ogni mossa valida si fa con un gesto (o un tocco); la TV non disegna carte in mano né punti d’arrivo', () => {
  for (const n of [2, 4, 6]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 900) });
    const rng = createRng(seedOf(n + 901));
    let guard = 0, varianti = 0;
    while (!m.status().over && guard++ < 1500){
      const s = m.state();
      for (const seat of [null, ...seatsOf(n)]){
        const st = stOf(s, seat);
        const html = ui.table(st, null) + (seat == null ? '' : ui.hand(st, null));
        assert.ok(!html.includes('undefined') && !html.includes('NaN'), html.slice(0, 300));
        assert.doesNotMatch(testo(html), VIA, 'niente pulsanti di testo per le mosse');
        if (seat == null){
          assert.ok(!/data-drop=|data-trascina=/.test(html), 'la TV non ha punti d’arrivo né sorgenti');
          if (s.phase !== 'riepilogo'){
            const pub = new Set([s.last?.card, s.last?.jolly].filter(Boolean));
            for (const c of s.hands.flat()) if (!pub.has(c)) assert.ok(!html.includes(`data-card="${c}"`), `la TV mostra una carta in mano: ${c}`);
          }
          continue;
        }
        for (const a of st.legal){
          assert.deepEqual(conGesto(st, a, html), a, `gesto per ${JSON.stringify(a)}`);
          if (['prepara', 'cala', 'attacca'].includes(a.type) && ui.lascia(st, a.cards || [a.card], a.type === 'attacca' ? `m:${a.meld}` : 'nuovo', null)?.sel) varianti++;
        }
        // ciò che si accende per una carta è disegnato (le varianti solo durante la scelta)
        for (const id of st.view.mano || []){
          for (const k of ui.bersagli(st, [id])) if (!/^(nuovo|m:[^:]+):\d+$/.test(k)) assert.ok(html.includes(`data-drop="${k}"`), `${k} per ${id}`);
        }
      }
      const seat = m.status().turn ?? 0;
      m.act(seat, chooseMove(m.view(seat), m.legal(seat), { level: 'bravo', rnd: rng.next }));
    }
    assert.ok(m.status().over, 'partita finita');
    assert.ok(varianti > 0, `${n} giocatori: almeno una mossa in più modi (il jolly), con la scelta`);
    for (const seat of [null, 0]){
      const res = ui.result(stOf(m.state(), seat));
      assert.match(res, /fine-titolo/);
      assert.ok(!res.includes('undefined'));
    }
  }
});

// Segnalazione del 18/12/2026 (Burraco, lo stesso vale qui con due mazzi): fra due carte uguali il tavolo vuole la prima
// copia; gesti.js scambia il nome delle due copie in mano (gemelle), così parte quella toccata e l'altra resta ferma.
test('scala 40: due carte uguali, se ne scarta una e parte solo quella toccata', () => {
  const s = rigged({ hands: [['H9#1', 'H9#2', 'Q2#1', 'F4#1'], ['F13#1', 'Q4#2'], ['F2#2', 'Q6#2']] });
  const st = stOf(s, 0);
  const res = ui.lascia(st, ['H9#2'], 'pozzo', null);
  assert.deepEqual(res.action, { type: 'scarta', card: 'H9#1' }, 'il tavolo vuole la prima copia');
  assert.deepEqual(gemelle(['H9#2'], carteDellaMossa(res)), [['H9#2', 'H9#1']], 'l’elemento toccato prende il nome della carta che parte');
  assert.deepEqual(gemelle(['H9#1'], carteDellaMossa(ui.lascia(st, ['H9#1'], 'pozzo', null))), [], 'la copia giusta: niente da scambiare');
  const dopo = game.apply(structuredClone(s), 0, res.action);
  assert.equal(dopo.hands[0].filter((c) => face(c) === 'H9').length, 1, 'in mano resta un nove di cuori');
});

test('scala 40: interfaccia — carte alzate, il «+» per preparare e aprire, attaccare, scartare, pescare con i gesti', () => {
  const hand0 = ['H9#1', 'Q9#1', 'F9#1', 'P11#1', 'P12#1', 'P13#1', 'Q2#1', 'F4#1', 'H6#2', 'P3#2', 'Q5#1', 'F8#1', 'H3#1', 'P10#1'];
  const others = [['F13#1', 'Q4#2'], ['F2#2', 'Q6#2']];
  let s = rigged({ hands: [hand0, ...others] });
  let st = stOf(s, 0);
  assert.ok(ui.hand(st, null).includes('data-play="H9#1"'), 'le carte della mano si toccano');
  assert.ok(!ui.hand(stOf(s, 1), null).includes('data-play='), 'fuori turno le carte non si scelgono');
  assert.ok(!/data-drop=/.test(ui.table(stOf(s, 1), null)), 'fuori turno niente punti d’arrivo');
  let r = ui.tap(st, 'H9#1', null); assert.equal(r.sel, 'H9#1');
  r = ui.tap(st, 'Q9#1', r.sel); r = ui.tap(st, 'F9#1', r.sel);
  assert.deepEqual(parseSel(r.sel), ['H9#1', 'Q9#1', 'F9#1']);
  assert.deepEqual(ui.alzate(r.sel), ['H9#1', 'Q9#1', 'F9#1'], 'si trascinano insieme');
  const tbl = ui.table(st, r.sel);
  assert.match(tbl, /<button class="s4-nuovo" type="button" data-drop="nuovo" aria-label="Prepara l’apertura">/, 'il «+» nel proprio gruppo');
  assert.ok(tbl.indexOf('data-drop="nuovo"') < tbl.indexOf('data-drop="pozzo"'));
  assert.deepEqual(ui.bersagli(st, ['H9#1', 'Q9#1', 'F9#1']), ['nuovo'], 'prima dell’apertura niente pozzo per tre carte, niente giochi in tavola');
  const tris9 = find(s, 0, (a) => a.type === 'prepara' && a.cards.join() === 'H9#1,Q9#1,F9#1');
  assert.deepEqual(ui.lascia(st, ['F9#1', 'H9#1', 'Q9#1'], 'nuovo', r.sel), { action: tris9, sel: null }, 'l’ordine dei tocchi non conta');
  assert.equal(ui.lascia(st, ['F9#1', 'H9#1', 'Q9#1'], 'pozzo', r.sel), null, 'altrove tornano in mano');
  assert.equal(ui.tap(st, 'Q9#1', 'Q9#1').sel, null, 'secondo tocco: la carta torna giù');
  assert.equal(ui.keep(st, 'H9#1,ZZ#9'), 'H9#1');
  assert.equal(ui.keep(stOf(s, 1), 'F13#1'), null);
  // una carta sola prima dell'apertura: solo lo scarto; il momento dice perché il resto è fermo
  assert.deepEqual(ui.bersagli(st, ['Q2#1']), ['pozzo']);
  assert.match(ui.hand(st, 'Q2#1'), /Prima devi aprire con 40 punti/);
  assert.match(ui.hand(st, 'H9#1,Q9#1'), /Servono almeno 3 carte/);
  // un'altra carta trascinata da sola: le alzate restano alzate
  assert.deepEqual(ui.lascia(st, ['Q2#1'], 'pozzo', 'H9#1,Q9#1'), { action: { type: 'scarta', card: 'Q2#1' }, sel: 'H9#1,Q9#1' });
  // preparati due giochi: si riprendono in mano (trascinati sulle carte o toccati); con 57 punti si apre
  s = act(s, 0, tris9);
  s = act(s, 0, find(s, 0, (a) => a.type === 'prepara' && a.cards.join() === 'P11#1,P12#1,P13#1'));
  st = stOf(s, 0);
  const h = ui.hand(st, null);
  assert.match(h, /data-trascina="prep:1" data-act="togli\|1"/);
  assert.match(h, /<button class="s4-apri" type="button" data-trascina="apertura" data-act="apri"/);
  assert.match(h, /<div class="s4-mie" data-drop="mano"><div class="s4-mano">/);
  assert.doesNotMatch(testo(h), VIA);
  assert.deepEqual(ui.bersagli(st, ['prep:1']), ['mano', 'nuovo']);
  assert.deepEqual(ui.lascia(st, ['prep:1'], 'mano', null), { action: { type: 'togli', i: 1 }, sel: null });
  assert.deepEqual(ui.lascia(st, ['prep:0'], 'nuovo', null), { action: { type: 'apri' }, sel: null });
  assert.deepEqual(ui.act(st, 'togli|1'), { type: 'togli', i: 1 });
  assert.deepEqual(ui.act(st, 'apri'), { type: 'apri' });
  s = act(s, 0, { type: 'apri' });
  st = stOf(s, 0);
  // dopo l'apertura: la carta va sul gioco che la accoglie, lo scarto sul pozzo
  const aperto = ui.table(st, 'P10#1');
  assert.match(aperto, /data-drop="m:m50"/); assert.match(aperto, /data-drop="m:m51"/);
  assert.match(aperto, /aria-label="Nuovo gioco"/);
  assert.deepEqual(ui.bersagli(st, ['P10#1']), ['m:m51'], 'solo il gioco che la accoglie si accende (e non il pozzo: si attacca)');
  assert.deepEqual(ui.lascia(st, ['P10#1'], 'm:m51', 'P10#1'), { action: { type: 'attacca', meld: 'm51', card: 'P10#1', as: 'P10' }, sel: null });
  assert.equal(ui.lascia(st, ['P10#1'], 'm:m50', 'P10#1'), null);
  assert.deepEqual(ui.lascia(st, ['Q2#1'], 'pozzo', 'Q2#1'), { action: { type: 'scarta', card: 'Q2#1' }, sel: null });
  assert.equal(shortName('H14'), 'A♥');
  assert.equal(shortName('P12'), 'Q♠');
  const tv = ui.table(stOf(s, null), null);
  assert.ok(tv.includes('&lt;b&gt;Pino') && !tv.includes('<b>Pino'), 'i nomi sono protetti');
  assert.ok(!/data-drop=|data-trascina=/.test(tv), 'la TV non ha punti d’arrivo');
  assert.ok(!/soldi|scommess|vincit/i.test(tv + ui.hand(st, null)));
  assert.deepEqual(ui.frames(null, st).map((f) => f.ms), [0]);
  // la pesca: il mazzo e lo scarto sotto la mano, sulle carte o con un tocco
  const tris = meld('m1', 1, 'tris', 7, [['H7#1'], ['Q7#1'], ['F7#1']]);
  const p = rigged({ hands: [['H2#1', 'Q9#1', 'F11#1', 'P13#2'], ['H3#1', 'H4#1'], ['Q3#1', 'Q4#1']], melds: [tris], pozzo: ['Q12#1', 'P7#2'], phase: 'pesca', opened: [true, true, false] });
  const sp = stOf(p, 0), hp = ui.hand(sp, null);
  assert.match(hp, /data-trascina="mazzo" data-act="tallone"/);
  assert.match(hp, /data-trascina="pozzo" data-act="pozzo"/);
  assert.match(hp, /data-drop="mano"/);
  assert.ok(!hp.includes('data-card="P7#2"') && hp.includes('data-faccia="P7#2"'), 'lo scarto sotto la mano non è «la» carta (motion.js)');
  assert.doesNotMatch(testo(hp), VIA);
  assert.deepEqual(ui.bersagli(sp, ['mazzo']), ['mano']);
  assert.deepEqual(ui.lascia(sp, ['pozzo'], 'mano', null), { action: { type: 'pesca', da: 'pozzo' }, sel: null });
  assert.deepEqual(ui.lascia(sp, ['mazzo'], 'mano', null), { action: { type: 'pesca', da: 'tallone' }, sel: null });
  assert.equal(ui.lascia(sp, ['mazzo'], 'pozzo', null), null);
  assert.ok(!/data-drop="(nuovo|pozzo|m:)/.test(ui.table(sp, null)), 'nella pesca i giochi e il pozzo non sono punti d’arrivo');
});

test('scala 40: interfaccia — il jolly: prenderlo con la carta vera, attaccarlo o calarlo scegliendo dove va', () => {
  // prendere il jolly: la carta vera sul jolly del gioco
  const seq = meld('m1', 1, 'scala', 'H', [['H5#1'], ['J2', 'H6'], ['H7#1']]);
  let s = rigged({ hands: [['H6#2', 'Q9#1', 'F9#1', 'P2#1', 'F13#1'], ['H3#1'], ['Q3#1']], melds: [seq], opened: [true, true, false] });
  let st = stOf(s, 0);
  assert.match(ui.table(st, null), /<span class="s4-jolly" data-drop="j:m1">/);
  assert.ok(ui.bersagli(st, ['H6#2']).includes('j:m1'));
  assert.deepEqual(ui.lascia(st, ['H6#2'], 'j:m1', 'H6#2'), { action: { type: 'sostituisci', meld: 'm1', card: 'H6#2' }, sel: null });
  // il jolly è coperto per metà dalla carta dopo: anche il resto del gioco (a cui il 6 non si attacca) lo prende
  assert.ok(ui.bersagli(st, ['H6#2']).includes('m:m1'));
  assert.deepEqual(ui.lascia(st, ['H6#2'], 'm:m1', 'H6#2'), { action: { type: 'sostituisci', meld: 'm1', card: 'H6#2' }, sel: null });
  assert.equal(ui.lascia(st, ['Q9#1'], 'm:m1', 'Q9#1'), null);
  // attaccare il jolly a una scala: prima del 5 o dopo l'8, si sceglie toccando il gioco come verrebbe
  const sc = meld('m1', 1, 'scala', 'Q', [['Q5#1'], ['Q6#1'], ['Q7#1'], ['Q8#1']]);
  s = rigged({ hands: [['J1', 'H2#1', 'P9#2', 'F12#1'], ['H3#1'], ['Q3#1']], melds: [sc], opened: [true, true, false] });
  st = stOf(s, 0);
  assert.deepEqual(ui.bersagli(st, ['J1']), ['m:m1', 'm:m1:0', 'm:m1:1']);
  const r = ui.lascia(st, ['J1'], 'm:m1', 'J1');
  assert.deepEqual(r, { sel: { carte: ['J1'], su: 'm:m1' } });
  const h = ui.hand(st, r.sel);
  assert.match(h, /Scegli come/);
  assert.match(h, /<button class="s4-variante" type="button" data-drop="m:m1:0" aria-label="Attacca il jolly come quattro di quadri">/);
  assert.match(h, /data-drop="m:m1:1" aria-label="Attacca il jolly come nove di quadri"/);
  assert.ok(!/data-card=/.test(h.slice(h.indexOf('s4-varianti'), h.indexOf('mano-scorre'))), 'le varianti non sono «le» carte');
  assert.match(h, /<span class="s4-vale">4♦<\/span>/);
  assert.match(h, /class="[^"]*scelta[^"]*" data-card="J1"/, 'il jolly resta alzato');
  assert.deepEqual(ui.alzate(r.sel), ['J1']);
  assert.deepEqual(ui.keep(st, r.sel), r.sel);
  assert.deepEqual(ui.lascia(st, ['J1'], 'm:m1:1', r.sel), { action: { type: 'attacca', meld: 'm1', card: 'J1', as: 'Q9' }, sel: null });
  assert.equal(ui.tap(st, 'J1', r.sel).sel, null, 'un tocco sul jolly lo abbassa e chiude la scelta');
  assert.equal(ui.tap(st, 'H2#1', r.sel).sel, 'J1,H2#1', 'un tocco su un’altra carta chiude la scelta');
  // calare con il jolly: il 5 e il 6 di quadri con il jolly come 4 o come 7
  s = rigged({ hands: [['Q5#1', 'Q6#1', 'J1', 'H2#1', 'P9#2'], ['H3#1'], ['Q3#1']], opened: [true, true, false] });
  st = stOf(s, 0);
  const g = ui.lascia(st, ['Q5#1', 'Q6#1', 'J1'], 'nuovo', 'Q5#1,Q6#1,J1');
  assert.deepEqual(g, { sel: { carte: ['Q5#1', 'Q6#1', 'J1'], su: 'nuovo' } });
  const hg = ui.hand(st, g.sel);
  const legali = game.legal(s, 0).filter((a) => a.type === 'cala');
  assert.equal(legali.length, 2);
  legali.forEach((a, i) => {
    assert.match(hg, new RegExp(`data-drop="nuovo:${i}" aria-label="Cala: ${a.jolly === 'Q4' ? '4♦ 5♦ 6♦' : '5♦ 6♦ 7♦'}"`));
    assert.deepEqual(ui.lascia(st, ['Q5#1', 'Q6#1', 'J1'], `nuovo:${i}`, g.sel).action, a);
  });
  assert.equal(ui.lascia(st, ['Q5#1', 'Q6#1', 'J1'], 'nuovo:7', g.sel), null);
});

// Variante `inManoSotto40` (varianti-regionali.md §2.6 e §4.1 n. 6; Wikipedia, Scala 40 Più; contro FISCA art. 4.1):
// chi non ha aperto può chiudere in mano anche con meno di 40 punti, solo calando tutto tranne lo scarto.
test('scala 40: chiusura in mano sotto i 40 — di base no (FISCA); con «Sì» solo calando tutto tranne lo scarto', () => {
  const low = ['H3#1', 'H4#1', 'H5#1', 'Q2#1', 'F2#1', 'P2#1', 'Q9#1'];       // scala 3-4-5 (12) e tris di 2 (6): 18 punti
  const others = [['F7#1', 'F8#1'], ['Q10#1', 'Q11#1']];
  const prep = (s) => {
    s = act(s, 0, find(s, 0, (a) => a.type === 'prepara' && a.cards.join() === 'H3#1,H4#1,H5#1'));
    return act(s, 0, find(s, 0, (a) => a.type === 'prepara' && a.cards.join() === 'Q2#1,F2#1,P2#1'));
  };
  assert.equal(game.options.inManoSotto40.default, false);
  let base = prep(rigged({ hands: [low, ...others] }));
  assert.equal(game.view(base, 0).stagePoints, 18);
  assert.ok(!types(base, 0).includes('apri'), 'FISCA: servono 40 punti');
  assert.throws(() => game.apply(base, 0, { type: 'apri' }), RuleError);

  let s = prep(rigged({ hands: [low, ...others], options: { inManoSotto40: true } }));
  assert.ok(types(s, 0).includes('apri'), 'resta solo lo scarto: si apre sotto i 40');
  s = act(s, 0, { type: 'apri' });
  assert.deepEqual(game.legal(s, 0), [{ type: 'scarta', card: 'Q9#1' }], 'poi si chiude scartando');
  s = act(s, 0, { type: 'scarta', card: 'Q9#1' });
  assert.equal(s.summary.closer, 0);
  assert.deepEqual(s.summary.points, [0, 15, 20]);

  // con una carta in più in mano non basta: la regola vale solo calando tutto
  let more = rigged({ hands: [[...low, 'F13#1'], ...others], options: { inManoSotto40: true } });
  more = prep(more);
  assert.ok(!types(more, 0).includes('apri'), 'restano due carte: servono 40 punti');
  // al primo giro non si chiude: neanche in mano
  let first = rigged({ hands: [low, ...others], options: { inManoSotto40: true }, turns: [0, 0, 0] });
  first = act(first, 0, find(first, 0, (a) => a.type === 'prepara' && a.cards.join() === 'H3#1,H4#1,H5#1'));
  assert.ok(!find(first, 0, (a) => a.type === 'prepara' && a.cards.join() === 'Q2#1,F2#1,P2#1'), 'al primo giro si tengono due carte');
  assert.ok(!types(first, 0).includes('apri'));
  // con la variante dei punti doppi: chiusura in mano anche sotto i 40, e gli altri contano doppio
  let dbl = prep(rigged({ hands: [low, ...others], options: { inManoSotto40: true, chiusuraInMano: true }, opened: [false, true, true] }));
  dbl = act(act(dbl, 0, { type: 'apri' }), 0, { type: 'scarta', card: 'Q9#1' });
  assert.ok(dbl.summary.inMano);
  assert.deepEqual(dbl.summary.points, [0, 30, 40]);
  // i giochi preparati restano privati anche qui
  const staged = prep(rigged({ hands: [low, ...others], options: { inManoSotto40: true } }));
  for (const seat of [null, 1, 2]) assert.ok(!JSON.stringify(game.view(staged, seat)).includes('H2#1'), 'i giochi preparati restano privati');
  // l’etichetta del telefono dice che si chiude in mano
  const st = { table: { phase: 'partita', members: [0, 1, 2].map((i) => ({ id: `g${i}`, name: ['Anna', 'Bruno', 'Carla'][i], seat: i })) }, me: { seat: 0 } };
  const ready = prep(rigged({ hands: [low, ...others], options: { inManoSotto40: true } }));
  const h = ui.hand({ ...st, view: game.view(ready, 0), legal: game.legal(ready, 0), status: game.status(ready) }, null);
  assert.ok(h.includes('aria-label="Apri e chiudi in mano'), 'l’apertura sotto i 40 si chiama per nome');
});

test('scala 40: chiusura in mano sotto i 40 — il computer la trova (closeInHandPlan) e gioca solo mosse valide', () => {
  assert.deepEqual(closeInHandPlan(['H3#1', 'H4#1', 'H5#1', 'Q2#1', 'F2#1', 'P2#1', 'Q9#1']).map((m) => m.cards.length), [3, 3]);
  assert.equal(closeInHandPlan(['H2#1', 'H3#1', 'H4#1', 'Q9#1', 'Q5#1']), null, 'due carte sciolte: no');
  let s = rigged({ hands: [['H3#1', 'H4#1', 'H5#1', 'Q2#1', 'F2#1', 'P2#1', 'Q9#1'], ['F7#1', 'F8#1'], ['Q10#1', 'Q11#1']], options: { inManoSotto40: true } });
  for (let i = 0; i < 6 && s.phase === 'gioca'; i++){
    const legal = game.legal(s, 0);
    const mv = chooseMove(game.view(s, 0), legal, { level: 'normale', rnd: () => 0.5 });
    assert.ok(legal.some((a) => same(a, mv)));
    s = game.apply(s, 0, mv);
  }
  assert.equal(s.summary?.closer, 0, 'il computer ha chiuso in mano');
});

// Variante `rientro` (varianti-regionali.md §2.6 e §4.1 n. 7; pagat «Many people play»; FISCA art. 8 per «Esce»).
test('scala 40: rientro — chi arriva al limite riprende i punti del più alto tra chi è sotto, finché sotto ne restano 2', () => {
  assert.equal(game.options.rientro.default, false);
  const hands = [['H5#1'], ['J1', 'H1#2', 'Q13#1', 'F7#1'], ['F2#1', 'F3#1'], ['Q4#1']];
  const opened = [true, true, true, true];
  // senza rientro: il posto 1 (60 + 53) esce
  let a = rigged({ seats: 4, hands, opened, scores: [20, 60, 70, 30] });
  a = act(a, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(a.summary.out, [1]);
  // con il rientro: sotto restano 0 (20), 2 (75) e 3 (34): il posto 1 rientra a 75
  let b = rigged({ seats: 4, hands, opened, scores: [20, 60, 70, 30], options: { rientro: true } });
  b = act(b, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(b.summary.out, []);
  assert.deepEqual(b.summary.rientro, [{ seat: 1, from: 113, to: 75 }]);
  assert.deepEqual(b.scores, [20, 75, 75, 34]);
  assert.ok(!b.final);
  assert.ok(!b.out[1]);
  // sotto ne resta uno solo: si esce come sempre e vince lui
  let c = rigged({ seats: 3, hands: [['H5#1'], ['J1', 'H1#2'], ['F2#1', 'F3#1']], opened: [true, true, true], scores: [20, 80, 99], options: { rientro: true } });
  c = act(c, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(c.summary.out, [1, 2]);
  assert.deepEqual(c.summary.rientro, []);
  assert.ok(c.final);
  assert.deepEqual(c.summary.winners, [0]);
  // con 201 vale lo stesso; con una mano sola non cambia niente
  let d = rigged({ seats: 3, hands: [['H5#1'], ['J1', 'H1#2'], ['F2#1', 'F3#1']], opened: [true, true, true], scores: [20, 180, 10], options: { rientro: true, uscita: 201 } });
  d = act(d, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(d.summary.rientro, [{ seat: 1, from: 216, to: 20 }]);
  // la TV lo scrive
  const st = { table: { phase: 'partita', members: ['Anna', 'Bruno', 'Carla', 'Dario'].map((name, i) => ({ id: `g${i}`, name, seat: i })) }, me: null };
  const tv = ui.table({ ...st, view: game.view(b, null), legal: [], status: game.status(b) });
  assert.ok(tv.includes('Bruno rientra a 75.'), 'il riepilogo dice chi rientra');
  assert.ok(tv.includes('<small>rientra</small>'));
});

test('scala 40: rientro — la partita finisce sempre (a caso e con il computer, da 3 a 6 giocatori)', () => {
  let rientri = 0;
  for (let n = 3; n <= 6; n++) for (let k = 0; k < 6; k++){
    const seed = seedOf(n * 97 + k);
    const m = createMatch(game, { seats: n, seed, options: { rientro: true, ...(k % 3 === 2 ? { inManoSotto40: true } : {}) } });
    const rng = createRng(seedOf(n * 97 + k + 3));
    const mode = k % 2 ? 'caso' : 'normale';
    let hands = 0;
    const { result } = playOut(m, (legal, seat, mm) => {
      if (mode === 'caso') return randomPick(rng)(legal);
      const mv = chooseMove(mm.view(seat), legal, { level: 'normale', rnd: rng.next });
      assert.ok(legal.some((a) => same(a, mv)), 'il computer sceglie una mossa valida');
      return mv;
    }, { each: (mm) => {
      const s = mm.state();
      if (s.phase === 'riepilogo' && s.summary.hand > hands){
        hands = s.summary.hand;
        rientri += s.summary.rientro.length;
        const low = s.scores.filter((_, p) => !s.out[p]).sort((x, y) => x - y);
        if (!s.final) assert.ok(low.length >= 2 && low.every((x) => x < 101), 'chi resta è sotto il limite');
      }
    } });
    assert.ok(hands <= 101, `al massimo un limite di mani: ${hands}`);
    assert.ok(result.winners.length >= 1);
  }
  assert.ok(rientri > 0, 'il rientro è successo davvero');
});

test('scala 40: mano ferma — dopo due rimescolate di fila senza giochi nuovi, al tallone finito la mano finisce e ognuno paga le sue carte (scelta dell’utente del 10/12/2026)', () => {
  // tutti con una carta, in tavola solo una combinazione completa: nessuno può attaccare, calare o chiudere
  const quartetto = [{ id: 'm1', owner: 0, kind: 'tris', rank: 13, cards: [{ id: 'H13#1', as: 'H13' }, { id: 'Q13#1', as: 'Q13' }, { id: 'F13#1', as: 'F13' }, { id: 'P13#1', as: 'P13' }] }];
  let s = rigged({ seats: 2, hands: [['H2#1'], ['Q9#2']], tallone: ['F5#1', 'P7#1'], pozzo: ['F3#2', 'H6#2'], melds: quartetto, phase: 'pesca', opened: [true, true] });
  let rimescolate = 0, guard = 0;
  while (s.phase !== 'riepilogo'){
    const seat = s.turn;
    s = act(s, seat, { type: 'pesca', da: 'tallone' });
    const scarto = game.legal(s, seat).find((a) => a.type === 'scarta');
    s = act(s, seat, scarto);
    if (s.last.rimescola){ rimescolate++; assert.equal(!!s.last.ultimoGiro, rimescolate === 2, 'alla seconda si avvisa'); }
    assert.ok(++guard < 200, 'la mano deve finire');
  }
  assert.equal(rimescolate, 2, 'due rimescolate, la terza non c’è');
  assert.equal(s.summary.closer, null);
  assert.equal(s.summary.stallo, true);
  assert.ok(s.summary.points.every((p) => p >= 2), 'ognuno paga la carta che ha');
  assert.equal(s.summary.points.reduce((a, b) => a + b, 0) > 0, true);
});

test('scala 40: mano ferma — un gioco calato o attaccato azzera il conto delle rimescolate', () => {
  const scala = [{ id: 'm1', owner: 0, kind: 'scala', suit: 'H', cards: [{ id: 'H3#1', as: 'H3' }, { id: 'H4#1', as: 'H4' }, { id: 'H5#1', as: 'H5' }] }];
  let s = rigged({ seats: 2, hands: [['H6#1', 'Q9#1'], ['Q2#2', 'P12#1']], tallone: ['F5#1'], pozzo: ['F3#2'], melds: scala, phase: 'pesca', opened: [true, true] });
  s.fermo = 2;
  s = act(s, 0, { type: 'pesca', da: 'tallone' });
  const attacca = game.legal(s, 0).find((a) => a.type === 'attacca' && a.card === 'H6#1');
  assert.ok(attacca, 'il 6 di cuori si attacca alla scala');
  s = act(s, 0, attacca);
  assert.equal(s.fermo, 0);
  s = act(s, 0, game.legal(s, 0).find((a) => a.type === 'scarta'));
  assert.equal(s.phase, 'pesca', 'il tallone è finito ma la mano continua: il pozzo si rimescola');
  assert.equal(s.fermo, 1);
});

// ---------------------------------------------------------------- regia del tavolo (13 §5)
/** Il segno di una scena nell'HTML (scena.js): { livello, titolo, sotto, carte }, oppure null. */
function segno(html, k){
  const m = html.match(new RegExp(`data-k="scena-${k}" data-livello="(\\d)" data-titolo="([^"]*)"(?: data-sotto="([^"]*)")?(?: data-carte="([^"]*)")?`));
  return m ? { livello: Number(m[1]), titolo: m[2], sotto: m[3] || '', carte: m[4] || '' } : null;
}
/** Il pezzo di HTML da da (compreso) fino ad a (escluso). */
const pezzo = (html, da, a) => { const i = html.indexOf(da); if (i < 0) return ''; const j = html.indexOf(a, i + da.length); return html.slice(i, j < 0 ? undefined : j); };
/** Il posto di chi si chiama nome (HTML già sicuro), fino al posto dopo. */
const postoDi = (html, nome) => html.split('<div class="t-posto s4-posto').slice(1).find((p) => p.includes(`>${nome}<`)) || '';
const PINO = '&lt;b&gt;Pino';

test('scala 40 ui: il momento dice che cosa fare, pescare e poi calare o scartare', () => {
  let s = rigged({ hands: [['H2#1', 'Q9#2'], ['H3#1'], ['Q3#1']], phase: 'pesca', opened: [true, true, false] });
  for (const seat of [null, 1]) assert.match(ui.moment(stOf(s, seat)), /Gioc 0.*<small>pesca<\/small>$/s);
  s = act(s, 0, { type: 'pesca', da: 'tallone' });
  for (const seat of [null, 1]) assert.match(ui.moment(stOf(s, seat)), /Tocca a Gioc 0.*<small>cala o scarta<\/small>$/s);
});

test('scala 40 ui: l’avvio della mano, «Mano 1» e chi comincia, al centro e finché nessuno ha mosso (13 §5)', () => {
  const m = createMatch(game, { seats: 3, seed: seedOf(41) });
  for (const seat of [null, 0, 1]){
    const html = ui.table(stOf(m.state(), seat));
    assert.deepEqual(segno(html, 'scala-40-avvio-1'), { livello: 2, titolo: 'Mano 1', sotto: seat === 0 ? 'Cominci tu' : 'Comincia Gioc 0', carte: '' }, `posto ${seat}: il nome, «Cominci tu» sul telefono di chi comincia`);
    assert.ok(segno(pezzo(html, 'class="s4-calate', 'class="s4-lato'), 'scala-40-avvio-1'), 'il segno sta al centro, dove vanno i giochi');
  }
  m.act(0, { type: 'pesca', da: 'tallone' });
  assert.equal(segno(ui.table(stOf(m.state(), null)), 'scala-40-avvio-1'), null, 'dopo la prima mossa il segno non c’è più');
  // una mano sola: solo chi comincia
  const una = createMatch(game, { seats: 2, seed: seedOf(42), options: { uscita: UNA_MANO } });
  assert.deepEqual(segno(ui.table(stOf(una.state(), null)), 'scala-40-avvio-1'), { livello: 2, titolo: 'Comincia Gioc 0', sotto: '', carte: '' });
  // la mano dopo: il mazziere passa al posto 0 e comincia il posto 1 (il nome è scritto sicuro)
  let c = rigged({ seats: 4, hands: [['H5#1'], ['F7#1'], ['F8#1'], ['F2#1']], opened: [true, true, true, true] });
  c = act(act(c, 0, { type: 'scarta', card: 'H5#1' }), 1, { type: 'avanti' });
  assert.deepEqual(segno(ui.table(stOf(c, null)), 'scala-40-avvio-2'), { livello: 2, titolo: 'Mano 2', sotto: `Comincia ${PINO}`, carte: '' });
});

test('scala 40 ui: «Prende dal pozzo» con la carta, al pozzo, finché è l’ultima mossa (13 §5)', () => {
  const tris = meld('m1', 1, 'tris', 7, [['H7#1'], ['Q7#1'], ['F7#1']]);
  let s = rigged({ hands: [['H2#1', 'Q9#1', 'F11#1', 'P13#2'], ['H3#1', 'H4#1'], ['Q3#1', 'Q4#1']], melds: [tris], pozzo: ['Q12#1', 'P7#2'], phase: 'pesca', opened: [true, true, false] });
  s = act(s, 0, { type: 'pesca', da: 'pozzo' });
  const k = `s4-1-${s.last.n}-pozzo`;
  for (const [seat, sotto] of [[null, 'Gioc 0'], [1, 'Gioc 0'], [0, '']]){
    const html = ui.table(stOf(s, seat));
    assert.deepEqual(segno(html, k), { livello: 2, titolo: 'Prende dal pozzo', sotto, carte: 'P7#2' }, `posto ${seat}`);
    assert.ok(segno(pezzo(html, 's4-mazzo s4-pozzo', 'class="s4-ultima'), k), 'il segno sta nel pozzo');
  }
  s = act(s, 0, game.legal(s, 0)[0]);
  assert.doesNotMatch(ui.table(stOf(s, null)), /scena-s4-1-\d+-pozzo/, 'la mossa dopo: il segno non c’è più');
  const t = act(rigged({ hands: [['H2#1', 'Q9#2'], ['H3#1'], ['Q3#1']], phase: 'pesca', opened: [true, true, false] }), 0, { type: 'pesca', da: 'tallone' });
  assert.doesNotMatch(ui.table(stOf(t, null)), /scena-s4-1-\d+-pozzo/, 'dal tallone niente scena');
});

test('scala 40 ui: «Prende il jolly» con la carta messa al suo posto, nel gioco (13 §5)', () => {
  const seq = meld('m1', 1, 'scala', 'H', [['H5#1'], ['J2', 'H6'], ['H7#1']]);
  let s = rigged({ hands: [['H6#2', 'Q9#1', 'F9#1', 'P2#1', 'F13#1'], ['H3#1'], ['Q3#1']], melds: [seq], opened: [true, true, false] });
  s = act(s, 0, find(s, 0, (a) => a.type === 'sostituisci'));
  const k = `s4-1-${s.last.n}-jolly`;
  for (const [seat, sotto] of [[null, 'Gioc 0'], [0, '']]){
    const html = ui.table(stOf(s, seat));
    assert.deepEqual(segno(html, k), { livello: 2, titolo: 'Prende il jolly', sotto, carte: 'H6#2' });
    assert.match(html, new RegExp(`aria-label="scala: 5♥ 6♥ 7♥">(?:(?!class="s4-gioco).)*scena-${k}`, 's'), 'il segno sta nel gioco del jolly');
  }
  s = act(s, 0, game.legal(s, 0).find((a) => a.type === 'cala'));
  assert.doesNotMatch(ui.table(stOf(s, null)), /scena-s4-1-\d+-jolly/, 'la mossa dopo: il segno non c’è più');
});

test('scala 40 ui: tallone finito, «Si rimescola il pozzo» e poi «Ultimo giro», al tallone (13 §5)', () => {
  let s = rigged({ hands: [['H2#1', 'Q9#2'], ['H3#1', 'Q4#1'], ['Q3#1', 'F5#1']], tallone: ['F11#1'], pozzo: ['P5#1', 'P6#2', 'H8#2'], phase: 'pesca', opened: [true, true, true] });
  s = act(act(s, 0, { type: 'pesca', da: 'tallone' }), 0, { type: 'scarta', card: 'F11#1' });
  assert.equal(s.last.rimescola, true);
  const k = `s4-1-${s.last.n}-rimescola`;
  const html = ui.table(stOf(s, null));
  assert.deepEqual(segno(html, k), { livello: 2, titolo: 'Si rimescola il pozzo', sotto: '', carte: '' });
  assert.ok(segno(pezzo(html, 'class="s4-mazzo"', 's4-mazzo s4-pozzo'), k), 'il segno sta nel tallone');
  assert.doesNotMatch(ui.table(stOf(act(s, 1, { type: 'pesca', da: 'tallone' }), null)), /scena-s4-1-\d+-rimescola/, 'la mossa dopo: il segno non c’è più');
  // la seconda rimescolata di fila senza giochi nuovi: «Ultimo giro»
  const quartetto = [{ id: 'm1', owner: 0, kind: 'tris', rank: 13, cards: [{ id: 'H13#1', as: 'H13' }, { id: 'Q13#1', as: 'Q13' }, { id: 'F13#1', as: 'F13' }, { id: 'P13#1', as: 'P13' }] }];
  let f = rigged({ seats: 2, hands: [['H2#1'], ['Q9#2']], tallone: ['F5#1', 'P7#1'], pozzo: ['F3#2', 'H6#2'], melds: quartetto, phase: 'pesca', opened: [true, true] });
  const titoli = [];
  for (let guard = 0; f.phase !== 'riepilogo' && guard < 200; guard++){
    f = act(f, f.turn, { type: 'pesca', da: 'tallone' });
    f = act(f, f.turn, game.legal(f, f.turn).find((a) => a.type === 'scarta'));
    if (f.last.rimescola) titoli.push(segno(ui.table(stOf(f, null)), `s4-1-${f.last.n}-rimescola`).titolo);
  }
  assert.deepEqual(titoli, ['Si rimescola il pozzo', 'Ultimo giro']);
});

test('scala 40 ui: «Esce Bruno» sul riepilogo quando qualcuno arriva al limite e la partita va avanti (13 §5)', () => {
  let c = rigged({ seats: 4, hands: [['H5#1'], ['F7#1'], ['J1', 'J2', 'J3', 'J4', 'H1#1'], ['F2#1']], opened: [true, true, true, true] });
  c = act(c, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(c.summary.out, [2]);
  for (const seat of [null, 2, 0]){
    const html = ui.table(stOf(c, seat));
    assert.deepEqual(segno(html, 's4-1-esce'), { livello: 2, titolo: 'Esce Gioc 2', sotto: '', carte: '' });
    assert.ok(segno(html, 's4-1-chiusura'), 'prima la chiusura (livello 3), poi chi esce');
  }
  assert.match(ui.table(stOf(c, null)), /<li class="">(?:(?!<li).)*Gioc 2(?:(?!<li).)*scena-s4-1-esce/s, 'sulla riga di chi esce');
  // due escono insieme
  let d = rigged({ seats: 4, hands: [['H5#1'], ['F7#1'], ['Q9#1'], ['F2#1']], opened: [true, true, true, true], scores: [0, 95, 95, 0] });
  d = act(d, 0, { type: 'scarta', card: 'H5#1' });
  assert.deepEqual(d.summary.out, [1, 2]);
  assert.equal(segno(ui.table(stOf(d, null)), 's4-1-esce').titolo, `Escono ${PINO} e Gioc 2`);
  // all'ultima mano niente: dopo c'è la fine
  const fine = act(rigged({ hands: [['H5#1'], ['J1', 'H1#2', 'Q13#1', 'F7#1'], ['F2#1', 'F3#1']], opened: [true, true, true], scores: [20, 60, 99] }), 0, { type: 'scarta', card: 'H5#1' });
  assert.ok(fine.final);
  assert.doesNotMatch(ui.table(stOf(fine, null)), /scena-s4-1-esce/);
});

test('scala 40 ui: «1 carta» sul posto di chi ne ha una sola mentre si gioca', () => {
  const s = rigged({ hands: [['H2#1', 'Q9#2'], ['H3#1'], ['Q3#1', 'F5#1']], phase: 'pesca', opened: [true, true, true] });
  const tv = ui.table(stOf(s, null));
  assert.match(postoDi(tv, PINO), /targhetta s4-una[^>]*><span>1 carta<\/span>/);
  assert.doesNotMatch(postoDi(tv, 'Gioc 0'), /s4-una/);
  assert.doesNotMatch(ui.table(stOf(s, 1)), /s4-una/, 'sul suo telefono il suo posto non c’è');
  const fine = act(rigged({ hands: [['H5#1'], ['F7#1'], ['F2#1', 'F3#1']], opened: [true, true, true] }), 0, { type: 'scarta', card: 'H5#1' });
  assert.doesNotMatch(ui.table(stOf(fine, null)), /s4-una/, 'nel riepilogo no');
  // «Mazziere» c'è con la parola (sulla TV non è più nascosta: style.css)
  assert.match(postoDi(tv, 'Gioc 2'), /s4-ruolo"><svg[^]*?<span aria-hidden="true">Mazziere<\/span>/);
});
