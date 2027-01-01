import test from 'node:test';
import assert from 'node:assert/strict';
import burraco, {
  groupInfo, seqInfo, meldInfo, burracoType, cardPoints, canonMove, deck108, sortCards, meldOptions, attachOptions, baseOf,
  stallTurns,
} from '../../games/burraco/rules.js';
import { chooseMove } from '../../games/burraco/bot.js';
import ui from '../../games/burraco/ui.js';
import { createMatch, replay, RuleError, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { gemelle, carteDellaMossa } from '../../apps/hub/src/gesti.js';

const seedOf = (k) => k.toString(16).padStart(32, '0');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const has = (legal, move) => legal.some((a) => same(a, move));

/** Stato costruito a mano: 2 giocatori, turno del posto 0 che ha già pescato, secondo giro (si può chiudere). */
const P1 = ['F3#1', 'F4#1', 'F5#1', 'F6#1', 'F7#1', 'F8#1', 'F9#1', 'F10#1', 'F11#1', 'F12#1', 'F13#1'];
const P2 = ['P3#1', 'P4#1', 'P5#1', 'P6#1', 'P7#1', 'P8#1', 'P9#1', 'P10#1', 'P11#1', 'P12#1', 'P13#1'];
const state = (over = {}) => ({
  n: 2, options: { punti: 1005, premi: 'base' }, phase: 'play', dealer: 1, dealNo: 1, moveNo: 0, scores: [0, 0], rng: [1, 2, 3, 4],
  hands: [[], ['Q13#2', 'Q12#2']], pozzetti: [P1.slice(), P2.slice()], pile: ['Q9#2'], stock: ['Q3#2', 'Q4#2', 'Q5#2', 'Q6#2', 'Q7#2'],
  melds: [], nextMeld: 1, pozzetto: [null, null], covered: [false, false], turn: 0, turnNo: 4, drawn: true, blocked: null,
  took1: false, melded: false, stall: 0, lastTurn: false, fresh: [], last: null, summary: null, ...over,
});
const meld = (id, team, cards) => {
  const info = meldInfo(cards);
  const m = { id, team, kind: info.kind, cards, burraco: burracoType(info) };
  if (info.kind === 'gruppo') m.rank = info.rank; else m.suit = info.suit;
  return m;
};

const allCards = (s) => [...s.stock, ...s.pile, ...s.hands.flat(), ...s.pozzetti.flat(), ...s.melds.flatMap((m) => m.cards)];
function checkCards(s){
  const all = allCards(s);
  assert.equal(all.length, 108, 'le carte sono sempre 108');
  assert.equal(new Set(all).size, 108, 'nessuna carta doppia o persa');
}
function mulberry(a){ return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Gioca fino alla fine; pick(legal, seat, m) sceglie la mossa. Tra le mani il posto 0 preme «avanti». */
function playOut(m, pick, each = () => {}, limit = 30000){
  let guard = 0;
  while (!m.status().over){
    const turn = m.status().turn;
    if (turn == null) m.act(0, { type: 'avanti' });
    else m.act(turn, pick(m.legal(turn), turn, m));
    each(m);
    assert.ok(++guard < limit, 'la partita non finisce');
  }
  return m.status().result;
}

// ---------------------------------------------------------------- mazzo e distribuzione
test('burraco: 108 carte, due mazzi e quattro jolly, ognuna con la sua identità', () => {
  const d = deck108();
  assert.equal(d.length, 108);
  assert.equal(new Set(d).size, 108);
  assert.equal(d.filter((c) => c[0] === 'J').length, 4);
  assert.equal(d.filter((c) => baseOf(c) === 'H13').length, 2, 'il re di cuori c’è due volte');
  assert.deepEqual(d.filter((c) => baseOf(c) === 'H13'), ['H13#1', 'H13#2']);
});

test('burraco: distribuzione — 11 carte a testa, due pozzetti da 11, una carta scoperta, il resto nel tallone', () => {
  for (const n of [2, 4]){
    const m = createMatch(burraco, { seats: n, seed: seedOf(n) });
    const s = m.state();
    checkCards(s);
    assert.ok(s.hands.every((h) => h.length === 11));
    assert.deepEqual(s.pozzetti.map((p) => p.length), [11, 11]);
    assert.equal(s.pile.length, 1);
    assert.equal(s.stock.length, 108 - 11 * n - 22 - 1);
    assert.equal(m.status().turn, 0, 'comincia chi segue il mazziere');
    assert.deepEqual(m.legal(0), [{ type: 'pesca' }, { type: 'raccogli' }]);
    assert.deepEqual(m.legal(1), []);
  }
  assert.throws(() => createMatch(burraco, { seats: 3 }), RuleError, 'a tre non si gioca');
});

// ---------------------------------------------------------------- combinazioni
test('burraco: gruppi — stesso valore, al più una matta, niente gruppi di matte', () => {
  assert.equal(groupInfo(['H7#1', 'Q7#1', 'F7#1']).rank, 7);
  assert.equal(groupInfo(['H7#1', 'H7#2', 'F7#1']).naturals, 3, 'anche due carte uguali dello stesso seme');
  assert.equal(groupInfo(['H7#1', 'Q7#1', 'J1']).wild, true);
  assert.equal(groupInfo(['H7#1', 'Q7#1', 'F2#1']).wild, true, 'la pinella fa da matta');
  assert.equal(groupInfo(['H7#1', 'J1', 'F2#1']), null, 'due matte: no');
  assert.equal(groupInfo(['H7#1', 'Q7#1', 'J1', 'J2']), null, 'due jolly: no');
  assert.equal(groupInfo(['H2#1', 'Q2#1', 'F2#1']), null, 'gruppo di pinelle: no');
  assert.equal(groupInfo(['J1', 'J2', 'J3']), null);
  assert.equal(groupInfo(['H7#1', 'Q8#1', 'F7#1']), null);
  assert.equal(groupInfo(['H7#1', 'Q7#1']), null, 'almeno tre carte');
  const nine = ['H1#1', 'H1#2', 'Q1#1', 'Q1#2', 'F1#1', 'F1#2', 'P1#1', 'P1#2', 'J4'];
  assert.equal(groupInfo(nine).size, 9, 'otto assi e un jolly');
});

test('burraco: scale — stesso seme in fila, asso alto o basso, niente giro, una matta', () => {
  assert.equal(seqInfo(['H3#1', 'H4#1', 'H5#2']).wild, false);
  assert.equal(seqInfo(['H3#1', 'Q4#1', 'H5#2']), null, 'semi diversi');
  assert.equal(seqInfo(['H3#1', 'H4#1', 'H6#1']), null, 'un buco senza matta');
  assert.deepEqual(seqInfo(['H5#1', 'J1', 'H7#1']).order, ['H5#1', 'J1', 'H7#1'], 'la matta nel buco');
  assert.deepEqual(seqInfo(['H5#1', 'H6#1', 'J1']).order, ['J1', 'H5#1', 'H6#1'], 'la matta libera va in fondo');
  assert.equal(seqInfo(['H5#1', 'H5#2', 'H6#1']), null, 'due carte uguali');
  assert.ok(seqInfo(['H1#1', 'H2#1', 'H3#1']), 'asso basso');
  assert.equal(seqInfo(['H1#1', 'H2#1', 'H3#1']).wild, false, 'il 2 di cuori al suo posto è naturale');
  assert.ok(seqInfo(['H12#1', 'H13#1', 'H1#1']), 'asso alto');
  assert.deepEqual(seqInfo(['H12#1', 'H13#1', 'H1#1']).order, ['H12#1', 'H13#1', 'H1#1']);
  assert.equal(seqInfo(['H13#1', 'H1#1', 'H2#1', 'H3#1']), null, 'niente giro re-asso-due');
  assert.equal(seqInfo(['H12#1', 'H13#1', 'H1#1', 'H2#1', 'H3#1']), null);
  assert.ok(seqInfo(['H13#1', 'H1#1', 'J1']), 'donna (matta), re, asso');
  const full = ['H1#1', 'H2#1', 'H3#1', 'H4#1', 'H5#1', 'H6#1', 'H7#1', 'H8#1', 'H9#1', 'H10#1', 'H11#1', 'H12#1', 'H13#1'];
  assert.equal(seqInfo(full).naturals, 13);
  assert.equal(seqInfo([...full, 'J1']).size, 14, 'tredici naturali più la matta');
  assert.equal(seqInfo([...full, 'J1', 'J2']), null);
  assert.equal(seqInfo([...full, 'H1#2']), null, 'l’asso non sta in basso e in alto insieme');
  assert.equal(seqInfo(['J1', 'J2', 'H2#1']), null, 'niente scale di sole matte');
});

test('burraco: pinella — naturale nella scala del suo seme, matta altrove; due matte rifiutate', () => {
  assert.equal(seqInfo(['H2#1', 'H3#1', 'H4#1']).wild, false, 'pinella naturale');
  assert.equal(seqInfo(['H2#1', 'H3#1', 'H4#1', 'J1']).wild, true, 'pinella naturale più un jolly: ammesso');
  assert.ok(seqInfo(['H2#1', 'H2#2', 'H3#1']), 'una pinella naturale e la gemella da matta');
  assert.ok(seqInfo(['H2#1', 'F2#1', 'H3#1', 'H4#1']), 'pinella naturale e pinella di fiori da matta');
  assert.equal(seqInfo(['H3#1', 'H4#1', 'F2#1', 'J1']), null, 'due matte');
  assert.equal(seqInfo(['H3#1', 'H5#1', 'F2#1', 'J1']), null, 'due matte anche con un buco');
  assert.deepEqual(seqInfo(['H2#1', 'H3#1', 'H5#1']).order, ['H3#1', 'H2#1', 'H5#1'], 'la pinella di cuori fa da 4');
  assert.equal(seqInfo(['Q2#1', 'H3#1', 'H4#1']).wild, true, 'pinella di un altro seme: matta');
  assert.equal(seqInfo(['H2#1', 'H4#1', 'H5#1', 'H6#1']).wild, true, 'pinella di cuori come 3 (matta)');
});

test('burraco: gruppi e scale non si confondono; tipi di burraco con le tre varianti dei premi', () => {
  for (const c of [['H5#1', 'H6#1', 'J1'], ['H5#1', 'Q5#1', 'J1'], ['H2#1', 'H3#1', 'F2#1']]) assert.ok(!(groupInfo(c) && seqInfo(c)));
  const clean = ['H3#1', 'H4#1', 'H5#1', 'H6#1', 'H7#1', 'H8#1', 'H9#1'];
  assert.equal(burracoType(seqInfo(clean)), 'pulito');
  assert.equal(burracoType(seqInfo(clean.slice(0, 6))), null, 'sei carte: non è burraco');
  assert.equal(burracoType(seqInfo(['H2#1', ...clean.slice(0, 6)])), 'pulito', 'pinella al posto del 2');
  assert.equal(burracoType(seqInfo([...clean.slice(0, 6), 'J1'])), 'sporco');
  assert.equal(burracoType(seqInfo([...clean, 'J1']), 'base'), 'sporco');
  assert.equal(burracoType(seqInfo([...clean, 'J1']), 'semipulito'), 'semipulito', 'sette di fila più la matta');
  const split = ['H3#1', 'H4#1', 'H5#1', 'H6#1', 'J1', 'H8#1', 'H9#1', 'H10#1'];
  assert.equal(burracoType(seqInfo(split), 'semipulito'), 'sporco', 'la matta in mezzo spezza i naturali: 4 + 3');
  const sevens = ['H7#1', 'H7#2', 'Q7#1', 'Q7#2', 'F7#1', 'F7#2', 'P7#1'];
  assert.equal(burracoType(groupInfo(sevens)), 'pulito');
  assert.equal(burracoType(groupInfo([...sevens.slice(0, 6), 'J1']), 'semipulito'), 'sporco', '6 + matta');
  assert.equal(burracoType(groupInfo([...sevens, 'J1']), 'semipulito'), 'semipulito', '7 + matta');
  assert.equal(burracoType(groupInfo([...sevens, 'P7#2']), 'completi'), 'super');
  assert.equal(burracoType(groupInfo([...sevens, 'P7#2']), 'base'), 'pulito');
  const full = Array.from({ length: 13 }, (_, i) => `Q${i + 1}#1`);
  assert.equal(burracoType(seqInfo(full), 'completi'), 'reale');
  assert.equal(burracoType(seqInfo(full), 'semipulito'), 'pulito');
});

test('burraco: valori delle carte', () => {
  assert.deepEqual(['J1', 'H2#1', 'H1#1', 'H13#2', 'H8#1', 'H7#1', 'H3#1'].map(cardPoints), [30, 20, 15, 10, 10, 5, 5]);
  assert.equal(deck108().reduce((t, c) => t + cardPoints(c), 0), 2 * (4 * (20 + 15 + 6 * 10 + 5 * 5)) + 4 * 30);
});

// ---------------------------------------------------------------- mosse valide e forma canonica
test('burraco: le calate elencate sono tutte e sole quelle valide (confronto con tutti i sottoinsiemi)', () => {
  const rng = createRng(seedOf(77));
  for (let t = 0; t < 60; t++){
    const d = deck108();
    for (let i = d.length - 1; i > 0; i--){ const j = rng.int(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    const hand = sortCards(t % 2 ? d.filter((c) => c[0] === 'H' || c[0] === 'J').slice(0, 12) : d.slice(0, 12));
    const gen = new Set(meldOptions(hand).map((c) => c.join(',')));
    const brute = new Set();
    for (let k = 1; k < (1 << hand.length); k++){
      const cards = hand.filter((_, i) => k & (1 << i));
      if (cards.length >= 3 && meldInfo(cards)) brute.add(canonMove(hand, { type: 'cala', cards }).cards.join(','));
    }
    assert.deepEqual([...gen].sort(), [...brute].sort(), hand.join(' '));
  }
});

test('burraco: attacchi elencati = quelli validi; la matta si sposta solo quando arriva la sua carta', () => {
  const E = meld(1, 0, ['H5#1', 'J1', 'H7#1']);
  const hand = ['H6#1', 'H8#1', 'H9#1', 'H4#1', 'Q2#1', 'F5#1'];
  const opts = attachOptions(hand, E).map((c) => c.join(','));
  assert.ok(opts.includes('H6#1'), 'il 6 sostituisce il jolly, che torna libero');
  assert.ok(opts.includes('H8#1'));
  assert.ok(!opts.includes('H9#1'), 'il 9 da solo no: il jolly fa già da 6');
  assert.ok(opts.includes('H6#1,H9#1'), '6 e 9 insieme: il jolly passa a fare l’8');
  assert.ok(!opts.some((o) => o.includes('Q2#1')), 'una seconda matta no');
  assert.ok(!opts.some((o) => o.includes('F5')), 'altro seme no');
  const low = meld(2, 0, ['H2#1', 'H3#1', 'H4#1']);
  assert.ok(attachOptions(['H6#1'], low).some((c) => same(c, ['H6#1'])), 'la pinella naturale in fondo fa da matta per allungare in alto');
  const g = meld(3, 0, ['H9#1', 'Q9#1', 'J2']);
  assert.deepEqual(attachOptions(['F9#1', 'J3', 'H2#2'], g), [['F9#1']], 'al gruppo con la matta si attaccano solo naturali');
  // confronto con tutti i sottoinsiemi su casi a caso
  const rng = createRng(seedOf(78));
  let tried = 0;
  for (let t = 0; t < 400 && tried < 80; t++){
    const d = deck108();
    for (let i = d.length - 1; i > 0; i--){ const j = rng.int(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    const melds = meldOptions(d.slice(0, 9));
    if (!melds.length) continue;
    tried++;
    const cards = melds[rng.int(melds.length)];
    const m = meld(9, 0, cards);
    const hand = sortCards(d.filter((c) => !cards.includes(c)).slice(0, 11));
    const gen = new Set(attachOptions(hand, m).map((c) => c.join(',')));
    const brute = new Set();
    for (let k = 1; k < (1 << hand.length); k++){
      const add = hand.filter((_, i) => k & (1 << i));
      const all = [...m.cards, ...add];
      const info = m.kind === 'gruppo' ? groupInfo(all) : seqInfo(all);
      if (info && (m.kind === 'gruppo' ? info.rank === m.rank : info.suit === m.suit)) brute.add(canonMove(hand, { type: 'attacca', meld: 9, cards: add }).cards.join(','));
    }
    assert.deepEqual([...gen].sort(), [...brute].sort());
  }
  assert.ok(tried > 40);
});

test('burraco: forma canonica — le gemelle sono intercambiabili; prima la carta raccolta dal monte', () => {
  const hand = ['H5#1', 'H5#2', 'H6#1', 'H7#2', 'J3', 'J1'];
  assert.deepEqual(canonMove(hand, { type: 'cala', cards: ['H7#2', 'H5#2', 'H6#1'] }), { type: 'cala', cards: ['H5#1', 'H6#1', 'H7#2'] });
  assert.deepEqual(canonMove(hand, { type: 'cala', cards: ['H5#2', 'J3', 'H6#1'] }).cards, ['H5#1', 'H6#1', 'J1'], 'jolly: il primo');
  assert.deepEqual(canonMove(hand, { type: 'cala', cards: ['H5#1', 'H6#1', 'H7#2'] }, 'H5#2').cards, ['H5#2', 'H6#1', 'H7#2'], 'si cala la carta raccolta, si tiene la gemella');
  assert.deepEqual(canonMove(hand, { type: 'scarta', card: 'H5#1' }, 'H5#1'), { type: 'scarta', card: 'H5#2' });
  assert.deepEqual(canonMove(hand, { type: 'attacca', meld: 4, cards: ['H7#2'] }), { type: 'attacca', meld: 4, cards: ['H7#2'] });
});

// ---------------------------------------------------------------- turno
test('burraco: pesca, raccolta di tutto il monte, scarto; il turno passa', () => {
  const s0 = state({ drawn: false, hands: [['H5#1', 'Q9#1', 'F11#1'], ['Q13#2', 'Q12#2']], pile: ['P4#1', 'P5#1'] });
  assert.deepEqual(burraco.legal(s0, 0), [{ type: 'pesca' }, { type: 'raccogli' }]);
  assert.throws(() => burraco.apply(s0, 0, { type: 'scarta', card: 'H5#1' }), RuleError, 'prima si pesca');
  assert.throws(() => burraco.apply(s0, 1, { type: 'pesca' }), RuleError, 'non è il suo turno');
  const a = burraco.apply(s0, 0, { type: 'pesca' });
  assert.deepEqual(a.hands[0], sortCards(['H5#1', 'Q9#1', 'F11#1', 'Q3#2']));
  assert.equal(a.stock.length, 4);
  assert.equal(s0.stock.length, 5, 'apply non modifica lo stato in ingresso');
  assert.ok(!burraco.legal(a, 0).some((x) => x.type === 'pesca'), 'si pesca una volta sola');
  const b = burraco.apply(s0, 0, { type: 'raccogli' });
  assert.deepEqual(b.pile, []);
  assert.equal(b.hands[0].length, 5, 'si prende tutto il monte');
  const c = burraco.apply(a, 0, { type: 'scarta', card: 'Q9#1' });
  assert.deepEqual(c.pile, ['P4#1', 'P5#1', 'Q9#1']);
  assert.equal(c.turn, 1);
  assert.equal(c.drawn, false);
});

test('burraco: monte di una carta — non si scarta subito la stessa carta, la gemella sì', () => {
  const s0 = state({ drawn: false, hands: [['H5#1', 'Q9#2', 'F11#1'], ['Q13#2', 'Q12#2']], pile: ['Q9#1'] });
  const s = burraco.apply(s0, 0, { type: 'raccogli' });
  assert.equal(s.blocked, 'Q9#1');
  const legal = burraco.legal(s, 0);
  assert.ok(has(legal, { type: 'scarta', card: 'Q9#2' }), 'la gemella si può scartare');
  assert.ok(!legal.some((a) => a.type === 'scarta' && a.card === 'Q9#1'));
  assert.throws(() => burraco.apply(s, 0, { type: 'scarta', card: 'Q9#1' }), RuleError);
  const s2 = burraco.apply(state({ drawn: false, hands: [['H5#1', 'F11#1'], ['Q13#2', 'Q12#2']], pile: ['Q9#1'] }), 0, { type: 'raccogli' });
  assert.deepEqual(burraco.legal(s2, 0).filter((a) => a.type === 'scarta').map((a) => a.card), ['H5#1', 'F11#1']);
});

test('burraco: niente due gruppi dello stesso valore nella coppia; si attacca solo ai giochi propri', () => {
  const s = state({ n: 4, pozzetto: [null, null], covered: [false, false, false, false], turnNo: 8,
    hands: [['H9#2', 'Q9#2', 'F9#2', 'P5#1', 'P6#1'], ['Q13#2'], ['F1#1'], ['F12#2']],
    melds: [meld(1, 0, ['H9#1', 'Q9#1', 'F9#1']), meld(2, 1, ['P2#1', 'P3#1', 'P4#1']), meld(3, 0, ['P7#1', 'P8#1', 'P9#1'])], nextMeld: 4 });
  const legal = burraco.legal(s, 0);
  assert.ok(!legal.some((a) => a.type === 'cala' && a.cards.every((c) => c.startsWith('H9') || c.startsWith('Q9') || c.startsWith('F9'))), 'c’è già il gruppo di 9');
  assert.ok(has(legal, { type: 'attacca', meld: 1, cards: ['H9#2', 'Q9#2', 'F9#2'] }));
  assert.ok(!legal.some((a) => a.type === 'attacca' && a.meld === 2), 'la scala di picche è degli avversari');
  assert.ok(has(legal, { type: 'attacca', meld: 3, cards: ['P5#1', 'P6#1'] }));
  assert.throws(() => burraco.apply(s, 0, { type: 'attacca', meld: 2, cards: ['P5#1'] }), RuleError);
  assert.throws(() => burraco.apply(s, 0, { type: 'cala', cards: ['F9#2', 'H9#2', 'Q9#2'] }), RuleError);
  const after = burraco.apply(s, 0, { type: 'attacca', meld: 3, cards: ['P5#1', 'P6#1'] });
  assert.deepEqual(after.melds.find((m) => m.id === 3).cards, ['P5#1', 'P6#1', 'P7#1', 'P8#1', 'P9#1']);
  // il compagno (posto 2) attacca ai giochi della coppia
  const s2 = { ...s, turn: 2, hands: [s.hands[0], ['Q13#2'], ['P10#1', 'H1#1', 'Q1#1'], ['F12#2']] };
  assert.ok(has(burraco.legal(s2, 2), { type: 'attacca', meld: 3, cards: ['P10#1'] }));
});

// ---------------------------------------------------------------- pozzetto e chiusura
test('burraco: pozzetto al volo — chi cala tutto lo prende e continua il turno', () => {
  const s = state({ hands: [['H3#1', 'H4#1', 'H5#1'], ['Q13#2', 'Q12#2']] });
  const mv = { type: 'cala', cards: ['H3#1', 'H4#1', 'H5#1'] };
  assert.ok(has(burraco.legal(s, 0), mv));
  const a = burraco.apply(s, 0, mv);
  assert.deepEqual(a.hands[0], sortCards(P1));
  assert.equal(a.pozzetto[0], 'volo');
  assert.equal(a.pozzetti.length, 1);
  assert.equal(a.turn, 0, 'il turno continua');
  assert.equal(a.drawn, true);
  assert.equal(a.last.pozzetto, 'volo');
  assert.deepEqual(burraco.view(a, 0).hand, sortCards(P1), 'lo vede subito');
  assert.ok(burraco.legal(a, 0).some((x) => x.type === 'scarta'));
  // l'avversario che poi resta senza carte prende il secondo
  const b = burraco.apply({ ...a, turn: 1, hands: [a.hands[0], ['Q11#2', 'Q12#2', 'Q13#2']] }, 1, { type: 'cala', cards: ['Q11#2', 'Q12#2', 'Q13#2'] });
  assert.deepEqual(b.hands[1], sortCards(P2));
  assert.equal(b.pozzetto[1], 'volo');
  assert.equal(b.pozzetti.length, 0);
});

test('burraco: pozzetto con lo scarto — anche scartando una matta; si vede dopo lo scarto altrui', () => {
  const s = state({ hands: [['H3#1', 'H4#1', 'H5#1', 'J1'], ['Q13#2', 'Q12#2']] });
  const a = burraco.apply(s, 0, { type: 'cala', cards: ['H3#1', 'H4#1', 'H5#1'] });
  assert.deepEqual(a.hands[0], ['J1']);
  assert.ok(has(burraco.legal(a, 0), { type: 'scarta', card: 'J1' }), 'si può scartare la matta per prendere il pozzetto');
  const b = burraco.apply(a, 0, { type: 'scarta', card: 'J1' });
  assert.equal(b.pozzetto[0], 'scarto');
  assert.equal(b.covered[0], true);
  assert.equal(b.hands[0].length, 11);
  assert.deepEqual(burraco.view(b, 0).hand, [], 'coperto: non lo vede ancora');
  assert.equal(b.turn, 1);
  const c = burraco.apply(burraco.apply(b, 1, { type: 'pesca' }), 1, { type: 'scarta', card: 'Q12#2' });
  assert.equal(c.covered[0], false);
  assert.deepEqual(burraco.view(c, 0).hand, sortCards(P1));
  // in coppia lo vede dopo lo scarto del compagno, non prima
  const s4 = state({ n: 4, covered: [true, false, false, false], pozzetto: [null, null], turn: 1, drawn: true,
    hands: [P1.slice(), ['Q13#2', 'Q12#2'], ['H6#2', 'H7#2'], ['F1#2', 'F2#2']] });
  const d = burraco.apply(s4, 1, { type: 'scarta', card: 'Q12#2' });
  assert.equal(d.covered[0], true, 'lo scarto dell’avversario non basta');
  const e = burraco.apply({ ...d, drawn: true }, 2, { type: 'scarta', card: 'H6#2' });
  assert.equal(e.covered[0], false, 'dopo lo scarto del compagno');
});

test('burraco: chiusura — servono pozzetto, un burraco e uno scarto che non sia una matta', () => {
  const burr = meld(1, 0, ['H3#2', 'H4#2', 'H5#2', 'H6#2', 'H7#2', 'H8#2', 'H9#2']);
  const base = { pozzetto: ['volo', null], melds: [burr, meld(2, 0, ['Q3#1', 'Q4#1', 'Q5#1'])], nextMeld: 3 };
  // attaccare il 6 lascerebbe una sola carta: si può solo se poi si chiude
  const s = state({ ...base, hands: [['Q6#1', 'F9#1'], ['Q13#2', 'Q12#2']] });
  assert.ok(has(burraco.legal(s, 0), { type: 'attacca', meld: 2, cards: ['Q6#1'] }));
  const a = burraco.apply(s, 0, { type: 'attacca', meld: 2, cards: ['Q6#1'] });
  assert.deepEqual(burraco.legal(a, 0), [{ type: 'scarta', card: 'F9#1' }]);
  const b = burraco.apply(a, 0, { type: 'scarta', card: 'F9#1' });
  assert.equal(b.summary.reason, 'chiusura');
  assert.equal(b.summary.closer, 0);
  assert.equal(b.summary.teams[0].close, 100);
  assert.notEqual(b.phase, 'play');
  // senza burraco: bisogna tenere due carte
  const noB = state({ ...base, melds: [meld(2, 0, ['Q3#1', 'Q4#1', 'Q5#1'])], hands: [['Q6#1', 'F9#1'], ['Q13#2', 'Q12#2']] });
  assert.ok(!burraco.legal(noB, 0).some((x) => x.type === 'attacca'), 'resterebbe una carta che non si può scartare');
  assert.throws(() => burraco.apply(noB, 0, { type: 'attacca', meld: 2, cards: ['Q6#1'] }), RuleError);
  // l'ultima carta è una matta: non si chiude
  const wild = state({ ...base, hands: [['Q6#1', 'J2'], ['Q13#2', 'Q12#2']] });
  const lw = burraco.legal(wild, 0);
  assert.ok(!has(lw, { type: 'attacca', meld: 2, cards: ['Q6#1'] }), 'resterebbe il jolly');
  assert.ok(has(lw, { type: 'attacca', meld: 2, cards: ['J2'] }), 'si attacca il jolly e si chiude con il 6');
  // senza pozzetto non si chiude: scartando l'ultima si prende il pozzetto
  const noP = state({ ...base, pozzetto: [null, null], hands: [['F9#1'], ['Q13#2', 'Q12#2']] });
  const c = burraco.apply(noP, 0, { type: 'scarta', card: 'F9#1' });
  assert.equal(c.phase, 'play');
  assert.equal(c.pozzetto[0], 'scarto');
  // calare tutto quando il pozzetto è già preso: no (senza scarto non si chiude)
  const all = state({ ...base, hands: [['Q6#1', 'Q7#1', 'Q8#1'], ['Q13#2', 'Q12#2']] });
  assert.ok(!burraco.legal(all, 0).some((x) => x.type === 'cala' && x.cards.length === 3));
  // nel primo giro non si chiude
  const early = state({ ...base, turnNo: 1, hands: [['Q6#1', 'F9#1'], ['Q13#2', 'Q12#2']] });
  assert.ok(!has(burraco.legal(early, 0), { type: 'attacca', meld: 2, cards: ['Q6#1'] }));
});

test('burraco: fine del tallone — chi pesca la terzultima finisce il turno, poi la mano si conta senza premio', () => {
  const s = state({ drawn: false, stock: ['Q3#2', 'Q4#2', 'Q5#2'], hands: [['H5#1', 'F11#1'], ['Q13#2', 'Q12#2']] });
  const a = burraco.apply(s, 0, { type: 'pesca' });
  assert.equal(a.lastTurn, true);
  assert.equal(a.stock.length, 2);
  const b = burraco.apply(a, 0, { type: 'scarta', card: 'F11#1' });
  assert.equal(b.summary.reason, 'tallone');
  assert.ok(b.summary.teams.every((r) => r.close === 0));
  assert.equal(b.phase, 'smazzata');
  assert.deepEqual(burraco.legal(b, 0), [{ type: 'avanti' }]);
  assert.deepEqual(burraco.legal(b, 1), [{ type: 'avanti' }]);
  assert.equal(burraco.status(b).turn, null);
  const c = burraco.apply(b, 1, { type: 'avanti' });
  assert.equal(c.phase, 'play');
  assert.equal(c.dealNo, 2);
  assert.equal(c.dealer, 0, 'il mazziere gira');
  assert.equal(c.turn, 1);
  checkCards(c);
});

/** Un «cambio carta»: chi è di turno prende il monte di una carta e scarta la prima carta che può (mai quella presa). */
function cambio(s){
  const seat = s.turn;
  assert.equal(s.pile.length, 1, 'il monte ha una carta sola');
  const a = burraco.apply(s, seat, { type: 'raccogli' });
  const card = burraco.legal(a, seat).find((m) => m.type === 'scarta').card;
  return burraco.apply(a, seat, { type: 'scarta', card });
}
const MANI_LUNGHE = [['H5#1', 'H8#1', 'Q3#1', 'Q6#1', 'Q10#1', 'F4#1', 'F11#1', 'P1#1', 'P7#1', 'P12#1', 'H12#1'],
  ['Q13#2', 'Q8#2', 'H3#2', 'H6#2', 'H10#2', 'F7#2', 'F13#2', 'P4#2', 'P9#2', 'H1#2', 'F1#2']];

const FINE = { punti: 1005, premi: 'base', stallo: 'fine' };   // l'opzione con la regola principale di pagat
const tipi = (legal) => legal.map((a) => a.type);
/** Chi non vuole mai pescare: prende gli scarti quando può, altrimenti pesca; poi scarta la prima carta che può. */
function testardo(s){
  const seat = s.turn;
  const a = burraco.apply(s, seat, { type: tipi(burraco.legal(s, seat)).includes('raccogli') ? 'raccogli' : 'pesca' });
  return burraco.apply(a, seat, burraco.legal(a, seat).find((m) => m.type === 'scarta'));
}

// Segnalazione del 18/12/2026 (Sergio, a due): Kle prende lo scarto e scarta, Sergio prende lo scarto e scarta, e la
// mano finiva per «stallo». Ora vale la variante di pagat (rules.js, «Stallo»): dopo un giro intero di soli cambi chi
// segue deve pescare dal tallone, e la mano va avanti.
test('burraco: a due, dopo un giro di soli cambi carta chi segue pesca dal tallone e la mano va avanti', () => {
  let s = state({ drawn: false, hands: MANI_LUNGHE.map((h) => h.slice()), pile: ['P13#1'], stock: deck108().slice(0, 40).filter((c) => !c.startsWith('J')) });
  assert.equal(stallTurns(s), 2, 'un giro intero, a due, sono due turni');
  s = cambio(s);
  assert.equal(s.phase, 'play');
  assert.equal(burraco.view(s, null).mustDraw, null, 'dopo un turno solo niente obbligo');
  assert.deepEqual(tipi(burraco.legal(s, 1)), ['pesca', 'raccogli']);
  s = cambio(s);                                                 // il caso di Sergio: un giro, tutti e due
  assert.equal(s.phase, 'play', 'dopo un giro di cambi la mano va avanti');
  assert.equal(s.summary, null);
  assert.equal(s.turn, 0);
  assert.deepEqual(burraco.legal(s, 0), [{ type: 'pesca' }], 'gli scarti non si prendono: si pesca dal tallone');
  assert.throws(() => burraco.apply(s, 0, { type: 'raccogli' }), RuleError);
  const obbligo = burraco.view(s, null).mustDraw;
  assert.equal(obbligo, s.last.n, 'l’obbligo porta il numero dello scarto che ha finito il giro');
  assert.deepEqual([burraco.view(s, 0).mustDraw, burraco.view(s, 1).mustDraw], [obbligo, obbligo], 'lo vedono tutti');
  assert.equal(burraco.view(s, 0).vincolo, 'Per un giro tutti hanno preso la carta scartata: ora devi pescare dal mazzo.');
  assert.ok(!burraco.view(s, 1).vincolo, 'l’altro non ha vincoli');
  s = burraco.apply(s, 0, { type: 'pesca' });
  assert.equal(s.stall, 0);
  assert.equal(burraco.view(s, null).mustDraw, null, 'chi pesca toglie l’obbligo');
  s = burraco.apply(s, 0, burraco.legal(s, 0).find((a) => a.type === 'scarta'));
  assert.equal(s.phase, 'play');
  assert.equal(s.pile.length, 2, 'ora gli scarti sono due carte');
  assert.deepEqual(tipi(burraco.legal(s, 1)), ['pesca', 'raccogli'], 'e si possono prendere di nuovo');
});

test('burraco: due giocatori che non vogliono pescare giocano tutta la mano, che finisce solo col tallone', () => {
  let s = state({ drawn: false, hands: MANI_LUNGHE.map((h) => h.slice()), pile: ['P13#1'], stock: deck108().slice(0, 24).filter((c) => !c.startsWith('J')) });
  let turni = 0, obblighi = 0;
  while (s.phase === 'play'){
    if (burraco.view(s, null).mustDraw != null){ obblighi++; assert.deepEqual(burraco.legal(s, s.turn), [{ type: 'pesca' }]); }
    s = testardo(s);
    turni++;
    assert.ok(turni < 200, 'la mano finisce');
  }
  assert.equal(s.summary.reason, 'tallone', 'la mano finisce quando finisce il tallone, mai per stallo');
  assert.ok(obblighi >= 5, `più volte si è dovuto pescare (${obblighi})`);
  assert.ok(turni > 3 * obblighi, `e la mano è andata avanti per molti turni (${turni})`);
});

test('burraco: pescare, calare o attaccare azzera il conto dei cambi', () => {
  const avvio = () => cambio(state({ drawn: false, hands: MANI_LUNGHE.map((h) => h.slice()), pile: ['P13#1'], stock: ['Q2#1', 'F5#1', 'F6#1', 'F8#1', 'F9#1', 'F10#1'] }));
  // chi pesca rompe il giro: subito, prima ancora di scartare
  const p = burraco.apply(avvio(), 1, { type: 'pesca' });
  assert.equal(p.stall, 0);
  const p2 = burraco.apply(p, 1, burraco.legal(p, 1).find((a) => a.type === 'scarta'));
  assert.equal(p2.stall, 0);
  assert.equal(burraco.view(p2, null).mustDraw, null);
  // chi prende lo scarto e cala rompe il giro
  let c = avvio();
  c = { ...c, hands: [c.hands[0], ['Q5#2', 'Q6#2', 'H3#2', 'F7#2']], pile: ['Q7#2'] };
  c = burraco.apply(c, 1, { type: 'raccogli' });
  c = burraco.apply(c, 1, { type: 'cala', cards: ['Q5#2', 'Q6#2', 'Q7#2'] });
  assert.equal(c.stall, 0);
  c = burraco.apply(c, 1, { type: 'scarta', card: 'H3#2' });
  assert.equal(c.phase, 'play');
  assert.equal(c.stall, 0);
  assert.equal(burraco.view(c, null).mustDraw, null, 'nessun obbligo: chi ha calato non ha fatto il cambio');
  assert.deepEqual(tipi(burraco.legal(c, 0)), ['pesca', 'raccogli']);
});

test('burraco: con «La mano finisce» (pagat, regola principale) un giro di soli cambi chiude la mano senza premio di chiusura', () => {
  let s = state({ drawn: false, hands: MANI_LUNGHE.map((h) => h.slice()), pile: ['P13#1'], options: FINE });
  s = cambio(s);
  assert.equal(s.phase, 'play', 'manca un turno al giro intero');
  s = cambio(s);
  assert.equal(s.phase, 'smazzata');
  assert.equal(s.summary.reason, 'stallo');
  assert.equal(s.dealNo, 1);
  assert.ok(s.summary.teams.every((r) => r.close === 0));
  assert.equal(burraco.view(s, null).mustDraw, null);
  assert.equal(resolveOptions(burraco, {}).stallo, 'pesca', 'di base si pesca');
  assert.deepEqual(burraco.options.stallo.values, ['pesca', 'fine']);
});

test('burraco: in quattro il giro intero è di 4 cambi; poi si pesca, oppure con «La mano finisce» la mano finisce', () => {
  const avvio = (options) => {
    const m = createMatch(burraco, { seats: 4, seed: seedOf(11), options });
    const s = structuredClone(m.state());
    // tutti con carte che non fanno giochi: si scambiano solo la carta degli scarti
    s.hands = [
      ['H3#1', 'H7#1', 'H11#1', 'Q4#1', 'Q8#1', 'Q12#1', 'F5#1', 'F9#1', 'F13#1', 'P6#1', 'P10#1'],
      ['H4#1', 'H8#1', 'H12#1', 'Q5#1', 'Q9#1', 'Q13#1', 'F6#1', 'F10#1', 'P3#1', 'P7#1', 'P11#1'],
      ['H5#1', 'H9#1', 'H13#1', 'Q6#1', 'Q10#1', 'Q3#1', 'F7#1', 'F11#1', 'P4#1', 'P8#1', 'P12#1'],
      ['H6#1', 'H10#1', 'H1#1', 'Q7#1', 'Q11#1', 'Q1#1', 'F8#1', 'F12#1', 'P5#1', 'P9#1', 'P13#1'],
    ];
    s.pile = ['F4#1'];
    return s;
  };
  let s = avvio();
  assert.equal(stallTurns(s), 4);
  for (let k = 1; k < 4; k++){
    s = cambio(s);
    assert.equal(burraco.view(s, null).mustDraw, null, `cambio ${k}`);
    assert.ok(tipi(burraco.legal(s, s.turn)).includes('raccogli'));
  }
  s = cambio(s);
  assert.equal(s.phase, 'play');
  assert.deepEqual(burraco.legal(s, s.turn), [{ type: 'pesca' }], 'il quinto pesca dal tallone');
  let f = avvio({ stallo: 'fine' });
  for (let k = 1; k < 4; k++){ f = cambio(f); assert.equal(f.phase, 'play'); }
  f = cambio(f);
  assert.equal(f.summary.reason, 'stallo');
});

test('burraco: conto della mano — carte calate, burrachi, chiusura, carte in mano, pozzetto non preso', () => {
  const s = state({
    pozzetto: ['volo', null], scores: [100, 50],
    melds: [meld(1, 0, ['H3#2', 'H4#2', 'H5#2', 'H6#2', 'H7#2', 'H8#2', 'H9#2']), meld(2, 0, ['Q5#1', 'Q6#1', 'J1', 'Q8#1', 'Q9#1', 'Q10#1', 'Q11#1']),
      meld(3, 1, ['H13#1', 'Q13#1', 'F13#1'])],
    hands: [['F9#1'], ['J2', 'Q1#1']],
  });
  const b = burraco.apply(s, 0, { type: 'scarta', card: 'F9#1' });
  const [r0, r1] = b.summary.teams;
  assert.equal(r0.melded, 45 + 5 + 5 + 30 + 10 * 4);
  assert.deepEqual(r0.burrachi, ['pulito', 'sporco']);
  assert.equal(r0.bonus, 300);
  assert.equal(r0.close, 100);
  assert.equal(r0.inHand, 0);
  assert.equal(r0.pozzetto, 0);
  assert.equal(r0.total, 125 + 300 + 100);
  assert.equal(r1.melded, 30);
  assert.equal(r1.inHand, 45);
  assert.equal(r1.pozzetto, -100);
  assert.equal(r1.total, 30 - 45 - 100);
  assert.deepEqual(b.scores, [100 + 525, 50 - 115]);
  // con i premi «semipulito»: la scala di quadri ha sette naturali di fila? no (2 + 4): resta sporco
  const s2 = { ...s, options: { punti: 1005, premi: 'semipulito' } };
  assert.deepEqual(burraco.apply(s2, 0, { type: 'scarta', card: 'F9#1' }).summary.teams[0].burrachi, ['pulito', 'sporco']);
});

test('burraco: il pozzetto preso con lo scarto e mai visto conta come carte in mano', () => {
  const s = state({ n: 2, pozzetto: ['volo', 'scarto'], covered: [false, true],
    melds: [meld(1, 0, ['H3#2', 'H4#2', 'H5#2', 'H6#2', 'H7#2', 'H8#2', 'H9#2'])], hands: [['F9#1'], P2.slice()] });
  const b = burraco.apply(s, 0, { type: 'scarta', card: 'F9#1' });
  assert.equal(b.summary.teams[1].pozzetto, 0, 'il pozzetto è preso: niente −100');
  assert.equal(b.summary.teams[1].inHand, P2.reduce((t, c) => t + cardPoints(c), 0));
});

test('burraco: fine partita — traguardo, parità in testa, una mano sola', () => {
  const closing = (over) => burraco.apply(state({ pozzetto: ['volo', null],
    melds: [meld(1, 0, ['H3#2', 'H4#2', 'H5#2', 'H6#2', 'H7#2', 'H8#2', 'H9#2'])], hands: [['F9#1'], ['Q13#2']], ...over }), 0, { type: 'scarta', card: 'F9#1' });
  const won = closing({ scores: [800, 0] });
  assert.equal(won.phase, 'over');
  assert.deepEqual(burraco.status(won), { over: true, turn: null, result: { points: won.scores, winners: [0], draw: false, hands: 1 } });
  assert.equal(closing({ scores: [0, 0] }).phase, 'smazzata');
  const one = closing({ options: { punti: 0, premi: 'base' } });
  assert.equal(one.phase, 'over', 'una mano sola');
  assert.deepEqual(resolveOptions(burraco, {}), { punti: 1005, premi: 'semipulito', stallo: 'pesca' }, 'di base il semipulito (FIBur) e, dopo un giro senza pescare, si pesca (pagat)');
  assert.throws(() => resolveOptions(burraco, { punti: 1000 }), RuleError);
});

test('burraco ui: la chiusura si annuncia sul riepilogo della mano, non sopra il pannello della fine (13 §5)', () => {
  const closing = (over) => burraco.apply(state({ pozzetto: ['volo', null],
    melds: [meld(1, 0, ['H3#2', 'H4#2', 'H5#2', 'H6#2', 'H7#2', 'H8#2', 'H9#2'])], hands: [['F9#1'], ['Q13#2']], ...over }), 0, { type: 'scarta', card: 'F9#1' });
  const gente = [0, 1].map((i) => ({ id: `g${i}`, name: ['Ada', 'Pino'][i], seat: i }));
  const vedi = (s, seat) => ({ table: { members: gente, phase: s.phase === 'over' ? 'fine' : 'partita' }, me: { seat }, view: burraco.view(s, seat), legal: [], status: burraco.status(s) });
  // la chiusura di una mano: la scena (livello 3) sul riepilogo
  const mano = closing({ scores: [0, 0] });
  assert.equal(mano.phase, 'smazzata');
  assert.match(ui.table(vedi(mano, 1)), /data-k="scena-bu-1-chiusura" data-livello="3"/);
  // la chiusura che chiude la partita: c'è già il pannello della fine (livello 4), nessuna scena sopra
  const fine = closing({ scores: [800, 0] });
  assert.equal(fine.phase, 'over');
  for (const seat of [0, 1, null]){
    // (i segni del pozzetto e del burraco ci sono ancora, ma sono di prima: già visti, non ripartono)
    assert.doesNotMatch(ui.table(vedi(fine, seat)), /scena-bu-\d+-chiusura/, `posto ${seat}: nessuna scena della chiusura a fine partita`);
    const pannello = ui.result(vedi(fine, seat));
    assert.match(pannello, /Chiusura/, 'il pannello della fine dice la chiusura');
    assert.doesNotMatch(pannello, /scena-segno/);
  }
});

/** Conto della mano con le regole di base: il posto 0 chiude scartando F9#1, con i giochi dati alla sua coppia. */
function closeWithDefaults(melds){
  const s = state({ options: resolveOptions(burraco, {}), pozzetto: ['volo', null], melds, hands: [['F9#1'], ['Q13#2']] });
  return burraco.apply(s, 0, { type: 'scarta', card: 'F9#1' }).summary.teams[0];
}

test('burraco: di base la scala di sette naturali più la matta in fondo è semipulita e vale 150', () => {
  const r = closeWithDefaults([meld(1, 0, ['H3#2', 'H4#2', 'H5#2', 'H6#2', 'H7#2', 'H8#2', 'H9#2', 'J1'])]);
  assert.deepEqual(r.burrachi, ['semipulito']);
  assert.equal(r.bonus, 150);
  assert.equal(r.total, 5 * 5 + 2 * 10 + 30 + 150 + 100, 'carte calate + semipulito + chiusura');
});

test('burraco: di base il gruppo di sette naturali più la matta è semipulito e vale 150; con sei resta sporco', () => {
  const eights = ['H8#1', 'H8#2', 'Q8#1', 'Q8#2', 'F8#2', 'P8#1', 'P8#2'];
  const r = closeWithDefaults([meld(1, 0, [...eights, 'H2#1'])]);
  assert.deepEqual(r.burrachi, ['semipulito']);
  assert.equal(r.bonus, 150);
  const six = closeWithDefaults([meld(1, 0, [...eights.slice(0, 6), 'H2#1'])]);
  assert.deepEqual(six.burrachi, ['sporco']);
  assert.equal(six.bonus, 100);
});

test('burraco: di base il pulito vale 200 e lo sporco 100; la matta in mezzo che spezza 4 + 3 resta sporca', () => {
  const r = closeWithDefaults([
    meld(1, 0, ['Q3#1', 'Q4#1', 'Q5#1', 'Q6#1', 'Q7#1', 'Q8#1', 'Q9#1']),
    meld(2, 0, ['H3#1', 'H4#1', 'H5#1', 'H6#1', 'J1', 'H8#1', 'H9#1', 'H10#1']),
  ]);
  assert.deepEqual(r.burrachi, ['pulito', 'sporco']);
  assert.equal(r.bonus, 300);
});

// ---------------------------------------------------------------- viste
test('burraco: le viste non contengono mai carte altrui, pozzetti o tallone', () => {
  for (const n of [2, 4]){
    const m = createMatch(burraco, { seats: n, seed: seedOf(500 + n), options: { punti: 0 } });
    const rnd = mulberry(n);
    let checks = 0;
    playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { rnd }), (mm) => {
      const s = mm.state();
      if (s.phase !== 'play') return;
      // le carte appena raccolte dal monte erano scoperte per tutti: dire quali sono non svela niente
      const seen = new Set(s.last?.type === 'raccogli' ? s.last.cards : []);
      const others = (seat) => s.hands.flatMap((h, i) => (i === seat && !s.covered[i] ? [] : h));
      for (const seat of [null, ...Array.from({ length: n }, (_, i) => i)]){
        const json = JSON.stringify(mm.view(seat));
        const secret = [...s.stock, ...s.pozzetti.flat(), ...others(seat).filter((c) => !seen.has(c))];
        for (const c of secret) assert.ok(!json.includes(`"${c}"`), `la vista di ${seat} mostra ${c}`);
        checks++;
      }
      checkCards(s);
    });
    assert.ok(checks > 50);
  }
});

// ---------------------------------------------------------------- partite intere
test('burraco: partite con mosse a caso finiscono sempre (2 e 4 giocatori, una mano)', () => {
  for (const n of [2, 4]) for (let g = 0; g < 6; g++){
    const m = createMatch(burraco, { seats: n, seed: seedOf(900 + g * 7 + n), options: { punti: 0 } });
    const rnd = mulberry(g * 31 + n);
    const res = playOut(m, (legal) => legal[Math.floor(rnd() * legal.length)], (mm) => checkCards(mm.state()));
    assert.equal(res.points.length, 2, 'due squadre (o due giocatori)');
  }
});

test('burraco: partite contro il computer finiscono sempre (2 e 4 giocatori, a 1005)', () => {
  for (const n of [2, 4]) for (const level of ['facile', 'normale', 'bravo']){
    const m = createMatch(burraco, { seats: n, seed: seedOf(1200 + n * 10 + level.length), options: { punti: 1005 } });
    const rnd = mulberry(n * 7 + level.length);
    const res = playOut(m, (legal, seat) => {
      const a = chooseMove(m.view(seat), legal, { level, rnd });
      assert.ok(has(legal, a), 'il computer sceglie solo mosse valide');
      return a;
    });
    assert.ok(Math.max(...res.points) >= 1005);
    assert.equal(res.winners.length, 1);
  }
});

test('burraco: replay — dal seme e dal registro si ottiene la stessa partita', () => {
  const m = createMatch(burraco, { seats: 4, seed: seedOf(4242), options: { punti: 505, premi: 'completi' } });
  const rnd = mulberry(9);
  playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { rnd }));
  const r = replay(burraco, { seats: 4, options: m.options, seed: seedOf(4242), log: m.log() });
  assert.deepEqual(r.state(), m.state());
  assert.deepEqual(r.status(), m.status());
});

test('burraco: legal è veloce anche con 38 carte, 8 matte e molti giochi', () => {
  const d = deck108();
  const hand = sortCards([
    ...d.filter((c) => c[0] === 'H' && c.endsWith('#1')), ...d.filter((c) => c[0] === 'P' && c.endsWith('#1') && !c.startsWith('P2#')),
    'J1', 'J2', 'J3', 'J4', 'Q2#1', 'F2#1', 'F2#2', 'H2#2', 'Q7#1', 'F7#1', 'F7#2', 'Q7#2', 'H7#2',
  ]);
  const s = state({ hands: [hand, ['Q1#2']], melds: [meld(1, 0, ['Q3#1', 'Q4#1', 'Q5#1']), meld(2, 0, ['F8#1', 'F9#1', 'F10#1']),
    meld(3, 0, ['Q13#1', 'F13#1', 'F13#2']), meld(4, 0, ['H3#2', 'H4#2', 'H5#2']), meld(5, 0, ['P8#2', 'P9#2', 'P10#2'])], nextMeld: 6 });
  // il tavolo chiama legal per ogni connessione a ogni aggiornamento: si misura il migliore di tre giri
  const fastest = (st) => Math.min(...[0, 1, 2].map(() => { const t = performance.now(); burraco.legal(st, 0); return performance.now() - t; }));
  const legal = burraco.legal(s, 0);
  const ms = fastest(s);
  assert.ok(legal.length > 1000);
  assert.ok(ms < 50, `legal: ${ms.toFixed(1)} ms per ${legal.length} mosse`);
  assert.equal(new Set(legal.map((a) => JSON.stringify(a))).size, legal.length, 'nessuna mossa doppia');
  // e una mano normale da 25 carte con quattro matte
  const hand2 = sortCards([...d.filter((c) => (c[0] === 'Q' || c[0] === 'F') && c.endsWith('#1') && !c.includes('2#')).slice(0, 21), 'J1', 'J2', 'H2#2', 'F2#2']);
  assert.equal(new Set(hand2).size, 25);
  assert.ok(fastest(state({ hands: [hand2, ['Q1#2']] })) < 50);
});

// ---------------------------------------------------------------- interfaccia
const members = (n) => Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: ['Ada', 'Pino', 'Lella', 'Gigi'][i], seat: i }));
const stOf = (m, seat) => ({ table: { members: members(m.seats), game: 'burraco' }, me: seat == null ? null : { seat }, view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });

// G3 (PL-B): le carte si alzano con il tocco e vanno con i gesti (bersagli/lascia di gesti.js) sul «+» (calata), su un
// gioco (attacco) o sul monte degli scarti; niente pulsanti Cala, Attacca, Scarta
test('burraco ui: carte alzate, calata, attacco e scarto nella forma che il tavolo accetta', () => {
  const s = state({ hands: [['H5#1', 'H5#2', 'H6#1', 'H7#1', 'Q9#1', 'F9#1', 'J1'], ['Q13#2', 'Q12#2']], melds: [meld(1, 0, ['P9#1', 'P9#2', 'H9#2'])], nextMeld: 2 });
  const st = { table: { members: members(2) }, me: { seat: 0 }, view: burraco.view(s, 0), legal: burraco.legal(s, 0), status: burraco.status(s) };
  let r = ui.tap(st, 'H7#1', null);
  r = ui.tap(st, 'H5#2', r.sel);
  r = ui.tap(st, 'H6#1', r.sel);
  assert.deepEqual(r.sel.c, ['H7#1', 'H5#2', 'H6#1']);
  assert.deepEqual(ui.alzate(r.sel), ['H7#1', 'H5#2', 'H6#1']);
  assert.deepEqual(ui.bersagli(st, r.sel.c), ['nuovo']);
  const cala = ui.lascia(st, r.sel.c, 'nuovo', r.sel);
  assert.deepEqual(cala.action, { type: 'cala', cards: ['H5#1', 'H6#1', 'H7#1'] }, 'la gemella giusta, in ordine');
  assert.ok(has(st.legal, cala.action));
  assert.deepEqual(cala.sel.c, []);
  assert.deepEqual(ui.bersagli(st, ['Q9#1', 'F9#1']), ['m:1', 'nostri'], 'stanno in un gioco solo: le prende tutta la tua parte');
  const att = ui.lascia(st, ['Q9#1', 'F9#1'], 'm:1', ui.tap(st, 'F9#1', ui.tap(st, 'Q9#1', null).sel).sel);
  assert.deepEqual(att.action, { type: 'attacca', meld: 1, cards: ['Q9#1', 'F9#1'] });
  assert.deepEqual(ui.bersagli(st, ['Q9#1']), ['m:1', 'nostri', 'pozzo']);
  const sc = ui.lascia(st, ['Q9#1'], 'pozzo', null);
  assert.deepEqual(sc.action, { type: 'scarta', card: 'Q9#1' });
  assert.equal(ui.lascia(st, ['Q9#1'], 'nuovo', null), null, 'una carta non si cala');
  assert.equal(ui.tap(st, 'o:valore', null).sel.o, 'valore');
  assert.equal(ui.tap(st, 'H5#1', null).sel.o, 'valore', 'l’ordine scelto resta anche se l’app azzera la scelta');
  ui.tap(st, 'o:seme', null);
  assert.deepEqual(ui.keep({ view: { hand: ['H5#1'] } }, { c: ['H5#1', 'Q9#1'], o: 'seme' }), { c: ['H5#1'], o: 'seme', x: null });
  const html = ui.hand(st, { c: ['H5#1', 'H6#1', 'H7#1'], o: 'seme' });
  assert.match(html, /data-play="H5#2"/);
  assert.doesNotMatch(html, /data-play="(cala|scarta|m:\d+)"/, 'niente pulsanti per le mosse delle carte (G11)');
  assert.match(ui.table(st), /data-drop="nuovo"/, 'il posto «+» per un gioco nuovo');
  assert.match(ui.table(st), /data-drop="m:1"/);
  // richiesta di Sergio del 20/12/2026: tutto il tavolo è il posto per un gioco nuovo (niente scorrere fino al «+»)
  assert.match(ui.table(st), /^<div class="bu [^"]*bu-mio-turno[^"]*" data-drop="nuovo">/, 'il tavolo intero cala un gioco nuovo');
  // un gioco calato si apre toccandolo (sopra il tavolo, intero) e si chiude con un altro tocco
  const aperto = ui.tap(st, 'x:1', { c: [], o: 'seme' }).sel;
  assert.equal(aperto.x, '1');
  assert.match(ui.table(st, aperto), /class="bu-aperto" data-play="x:"/);
  assert.equal(ui.tap(st, 'x:', aperto).sel.x, null);
  assert.equal(ui.tap(st, 'x:1', aperto).sel.x, null, 'toccato di nuovo si chiude');
  assert.equal(ui.keep({ view: { hand: [], melds: [] } }, aperto).x, null, 'il gioco che non c\'è più non resta aperto');
});

// Segnalazione di Sergio dell'1/1/2027: «non si possono aggiungere altre carte ai giochi». Oltre ai giochi fuori dallo
// schermo (colonne.js), due casi non dicevano niente: le carte alzate prima di pescare e quelle che in quel gioco non stanno
test('burraco ui: attaccare si capisce — tutta la tua parte prende le carte, e se non si può la mano dice perché', () => {
  const melds = [{ id: 1, team: 0, kind: 'gruppo', rank: 9, cards: ['H9#1', 'F9#2', 'P9#1'] }];
  const s = state({ drawn: true, hands: [['H5#1', 'Q9#1', 'F9#1', 'P2#1', 'H13#1'], ['P5#1', 'P6#1']], melds });
  const st = vista(s, 0);
  const a = ui.lascia(st, ['Q9#1', 'F9#1'], 'nostri', null);
  assert.equal(a.action.type, 'attacca'); assert.equal(a.action.meld, 1);
  const no = ui.tap(st, 'x:1', { c: ['H5#1'], o: 'seme' }).sel;
  assert.equal(no.x, null, 'non si apre'); assert.equal(no.n, '1');
  assert.match(ui.hand(st, no), /Questa carta non si attacca qui/);
  assert.equal(ui.tap(st, 'x:1', no).sel.x, '1', 'un secondo tocco lo apre');
  const prima = vista(state({ drawn: false, hands: [['H5#1', 'Q9#1'], ['P5#1', 'P6#1']], melds }), 0);
  assert.match(ui.hand(prima, { c: ['Q9#1'], o: 'seme' }), /Prima pesca una carta/);
});

// Segnalazione del 18/12/2026: «se ho due carte uguali e ne scarto una, mi fa vedere la partenza di entrambe e poi una
// torna nella mia mano». Il tavolo vuole la copia di canonMove; lascia dice quale (carte) e gesti.js fa partire quella
// toccata scambiando il nome delle due copie (gemelle): in mano ne resta una sola, ferma.
test('burraco ui: due carte uguali, se ne scarta una e parte solo quella toccata', () => {
  const s = state({ hands: [['H13#1', 'H13#2', 'Q9#1', 'F4#1'], ['Q13#2', 'Q12#2']] });
  const st = { table: { members: members(2) }, me: { seat: 0 }, view: burraco.view(s, 0), legal: burraco.legal(s, 0), status: burraco.status(s) };
  const res = ui.lascia(st, ['H13#2'], 'pozzo', null);
  assert.deepEqual(res.action, { type: 'scarta', card: 'H13#1' }, 'il tavolo vuole la prima copia');
  assert.deepEqual(res.carte, ['H13#1']);
  assert.deepEqual(carteDellaMossa(res), ['H13#1']);
  assert.deepEqual(gemelle(['H13#2'], carteDellaMossa(res)), [['H13#2', 'H13#1']], 'l’elemento toccato prende il nome della carta che parte');
  const dopo = burraco.apply(structuredClone(s), 0, res.action);
  assert.equal(dopo.hands[0].filter((c) => baseOf(c) === 'H13').length, 1, 'in mano resta un re di cuori');
  assert.deepEqual(dopo.pile.slice(-1), ['H13#1']);
  // la copia giusta toccata: niente da scambiare
  assert.deepEqual(gemelle(['H13#1'], carteDellaMossa(ui.lascia(st, ['H13#1'], 'pozzo', null))), []);
  // la carta appena presa dagli scarti non si scarta subito: il tavolo vuole l'altra copia, e parte sempre quella toccata
  const b = state({ hands: [['H13#1', 'H13#2', 'Q9#1', 'F4#1'], ['Q13#2', 'Q12#2']], blocked: 'H13#1', took1: true });
  const stb = { table: { members: members(2) }, me: { seat: 0 }, view: burraco.view(b, 0), legal: burraco.legal(b, 0), status: burraco.status(b) };
  const rb = ui.lascia(stb, ['H13#1'], 'pozzo', null);
  assert.deepEqual(rb.action, { type: 'scarta', card: 'H13#2' });
  assert.deepEqual(gemelle(['H13#1'], carteDellaMossa(rb)), [['H13#1', 'H13#2']]);
  // in una calata si scambia solo la gemella, le altre carte partono con il loro nome
  const c = state({ hands: [['H5#1', 'H5#2', 'H6#1', 'H7#1', 'Q9#1'], ['Q13#2', 'Q12#2']] });
  const stc = { table: { members: members(2) }, me: { seat: 0 }, view: burraco.view(c, 0), legal: burraco.legal(c, 0), status: burraco.status(c) };
  const rc = ui.lascia(stc, ['H7#1', 'H5#2', 'H6#1'], 'nuovo', { c: ['H7#1', 'H5#2', 'H6#1'], o: 'seme' });
  assert.deepEqual(gemelle(['H7#1', 'H5#2', 'H6#1'], carteDellaMossa(rc)), [['H5#2', 'H5#1']]);
});

test('burraco ui: pulsanti pesca, raccogli, avanti; disegno di tavolo e mano in tutte le fasi', () => {
  for (const n of [2, 4]){
    const m = createMatch(burraco, { seats: n, seed: seedOf(31 + n), options: { punti: 0 } });
    const rnd = mulberry(n + 3);
    const st0 = stOf(m, 0);
    assert.deepEqual(ui.act(st0, 'pesca'), { type: 'pesca' });
    assert.deepEqual(ui.act(st0, 'raccogli'), { type: 'raccogli' });
    assert.equal(ui.act(stOf(m, 1), 'pesca'), null);
    // G3: il tallone e gli scarti si toccano o si portano sulla mano
    assert.match(ui.table(st0), /data-trascina="mazzo" data-act="pesca"/);
    assert.match(ui.hand(st0, null), /data-drop="mano"/);
    assert.deepEqual(ui.lascia(st0, ['mazzo'], 'mano', null).action, { type: 'pesca' });
    playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { rnd }), (mm) => {
      const s = mm.state();
      const tv = ui.table(stOf(mm, null));
      assert.match(tv, /class="bu n\d[ "]/);
      for (const c of s.hands.flat()) if (!s.melds.some((x) => x.cards.includes(c))) assert.ok(!tv.includes(`data-card="${c}"`), 'la TV non mostra carte in mano');
      for (let seat = 0; seat < n; seat++){
        const st = stOf(mm, seat);
        ui.table(st, { c: [], o: 'seme' });
        if (!mm.status().over) ui.hand(st, { c: (st.view.hand || []).slice(0, 3), o: seat % 2 ? 'valore' : 'seme' });
      }
    });
    const end = stOf(m, 0);
    assert.match(ui.result(end), /fine-titolo/);
    assert.match(ui.result(end), /Punti della mano/);
  }
});

// ---------------------------------------------------------------- regia del tavolo (13 §5)
/** Lo stato come lo manda il tavolo a chi siede al posto seat (null: la TV), da uno stato costruito a mano. */
const vista = (s, seat) => ({ table: { members: members(s.n), game: 'burraco', phase: s.phase === 'over' ? 'fine' : 'partita' }, me: seat == null ? null : { seat },
  view: burraco.view(s, seat), legal: seat == null ? [] : burraco.legal(s, seat), status: burraco.status(s) });
/** Il segno di una scena nell'HTML (scena.js): { livello, titolo, sotto }, oppure null. */
function segno(html, k){
  const m = html.match(new RegExp(`data-k="scena-${k}" data-livello="(\\d)" data-titolo="([^"]*)"(?: data-sotto="([^"]*)")?`));
  return m ? { livello: Number(m[1]), titolo: m[2], sotto: m[3] || '' } : null;
}
/** Il pezzo di HTML da da (compreso) fino ad a (escluso). */
const pezzo = (html, da, a) => { const i = html.indexOf(da); if (i < 0) return ''; const j = html.indexOf(a, i + da.length); return html.slice(i, j < 0 ? undefined : j); };
/** Le targhe dei posti (una per persona), fino alla targa dopo o alla fine della testa. */
const posti = (html) => html.split('<span class="t-posto bu-chi').slice(1).map((p) => p.split('</header>')[0]);
const postoDi = (html, nome) => posti(html).find((p) => p.includes(`>${nome}<`)) || '';

test('burraco ui: il momento dice che cosa fare, prima e dopo la pescata', () => {
  const s0 = state({ drawn: false, hands: [['H5#1', 'Q9#1', 'F11#1'], ['Q13#2', 'Q12#2']] });
  const a = burraco.apply(s0, 0, { type: 'pesca' });
  for (const seat of [null, 1]){
    assert.match(ui.moment(vista(s0, seat)), /Tocca ad Ada.*<small>pesca o prende gli scarti<\/small>$/s);
    assert.match(ui.moment(vista(a, seat)), /Tocca ad Ada.*<small>cala o scarta<\/small>$/s, 'dopo la pescata: calare o scartare');
  }
});

test('burraco ui: l’avvio della mano, «Mano 1» e chi comincia, al centro e finché nessuno ha mosso (13 §5)', () => {
  const m = createMatch(burraco, { seats: 2, seed: seedOf(5) });
  for (const seat of [null, 0, 1]){
    const html = ui.table(stOf(m, seat));
    assert.deepEqual(segno(html, 'burraco-avvio-1'), { livello: 2, titolo: 'Mano 1', sotto: seat === 0 ? 'Cominci tu' : 'Comincia Ada' }, `posto ${seat}: il nome, «Cominci tu» sul telefono di Ada`);
    assert.ok(segno(pezzo(html, 'class="bu-centro', '<section'), 'burraco-avvio-1'), 'il segno sta nel centro del tavolo');
  }
  m.act(0, { type: 'pesca' });
  assert.equal(segno(ui.table(stOf(m, null)), 'burraco-avvio-1'), null, 'dopo la prima mossa il segno non c’è più');
  // «Una mano sola»: solo chi comincia
  const una = createMatch(burraco, { seats: 4, seed: seedOf(6), options: { punti: 0 } });
  assert.deepEqual(segno(ui.table(stOf(una, null)), 'burraco-avvio-1'), { livello: 2, titolo: 'Comincia Ada', sotto: '' });
  // la mano dopo: «Mano 2», comincia chi segue il nuovo mazziere (non il capotavola che dà le carte)
  const s = burraco.apply(state({ drawn: false, stock: ['Q3#2', 'Q4#2', 'Q5#2'], hands: [['H5#1', 'F11#1'], ['Q13#2', 'Q12#2']] }), 0, { type: 'pesca' });
  const due = burraco.apply(burraco.apply(s, 0, { type: 'scarta', card: 'F11#1' }), 0, { type: 'avanti' });
  assert.equal(due.turn, 1);
  assert.deepEqual(segno(ui.table(vista(due, null)), 'burraco-avvio-2'), { livello: 2, titolo: 'Mano 2', sotto: 'Comincia Pino' });
});

test('burraco ui: «Prende gli scarti» con quante carte, al monte degli scarti, finché è l’ultima mossa (13 §5)', () => {
  const s0 = state({ drawn: false, hands: [['H5#1', 'Q9#1', 'F11#1'], ['Q13#2', 'Q12#2']], pile: ['P4#1', 'P5#1'] });
  const a = burraco.apply(s0, 0, { type: 'raccogli' });
  for (const seat of [null, 0, 1]){
    const html = ui.table(vista(a, seat));
    assert.deepEqual(segno(html, `bu-1-scarti-${a.last.n}`), { livello: 2, titolo: 'Prende gli scarti', sotto: '2 carte' });
    assert.ok(segno(pezzo(html, 'bu-mucchio bu-scarti', '<section'), `bu-1-scarti-${a.last.n}`), 'il segno sta nel monte degli scarti');
  }
  const uno = burraco.apply(state({ drawn: false, hands: [['H5#1', 'F11#1'], ['Q13#2', 'Q12#2']], pile: ['Q9#1'] }), 0, { type: 'raccogli' });
  assert.equal(segno(ui.table(vista(uno, null)), `bu-1-scarti-${uno.last.n}`).sotto, '1 carta');
  assert.doesNotMatch(ui.table(vista(burraco.apply(a, 0, { type: 'scarta', card: 'F11#1' }), null)), /scena-bu-1-scarti/, 'dopo lo scarto il segno non c’è più');
  assert.doesNotMatch(ui.table(vista(burraco.apply(s0, 0, { type: 'pesca' }), null)), /scena-bu-1-scarti/, 'pescare dal tallone non è prendere gli scarti');
});

test('burraco ui: «Ultimo giro» al tallone dopo la pescata, poi «Mazzo finito» o «Nessuno ha pescato» sul riepilogo (13 §5)', () => {
  const s = state({ drawn: false, stock: ['Q3#2', 'Q4#2', 'Q5#2'], hands: [['H5#1', 'F11#1'], ['Q13#2', 'Q12#2']] });
  assert.doesNotMatch(ui.table(vista(s, null)), /scena-bu-1-ultimo-giro/);
  const a = burraco.apply(s, 0, { type: 'pesca' });
  assert.equal(a.lastTurn, true);
  for (const seat of [null, 0, 1]){
    const html = ui.table(vista(a, seat));
    assert.deepEqual(segno(html, 'bu-1-ultimo-giro'), { livello: 2, titolo: 'Ultimo giro', sotto: '' });
    assert.ok(segno(pezzo(html, 'bu-mucchio bu-tallone', 'bu-mucchio bu-pozzetti'), 'bu-1-ultimo-giro'), 'il segno sta nel tallone');
  }
  const b = burraco.apply(a, 0, { type: 'scarta', card: 'F11#1' });
  assert.equal(b.phase, 'smazzata');
  const html = ui.table(vista(b, null));
  assert.doesNotMatch(html, /scena-bu-1-ultimo-giro/, 'la mano è finita: il segno dell’ultimo giro non c’è più');
  assert.deepEqual(segno(html, 'bu-1-tallone'), { livello: 2, titolo: 'Mazzo finito', sotto: '' });
  // a partita finita c'è il pannello della fine: nessuna scena
  const over = burraco.apply({ ...a, options: { punti: 0, premi: 'base' } }, 0, { type: 'scarta', card: 'F11#1' });
  assert.equal(over.phase, 'over');
  assert.doesNotMatch(ui.table(vista(over, null)), /scena-bu-1-tallone/);
  // lo stallo con l'opzione «La mano finisce» (rules.js): un giro di soli cambi carta. La parola «stallo» non si
  // scrive: si dice che cosa è successo
  let t = state({ drawn: false, hands: MANI_LUNGHE.map((h) => h.slice()), pile: ['P13#1'], options: FINE });
  for (let k = 0; k < 2; k++) t = cambio(t);
  assert.equal(t.summary.reason, 'stallo');
  const st = ui.table(vista(t, 1));
  assert.deepEqual(segno(st, 'bu-1-stallo'), { livello: 2, titolo: 'Nessuno ha pescato', sotto: 'per un giro' });
  assert.doesNotMatch(st, /scena-bu-1-tallone/);
  assert.match(st, /<p class="bu-nota">Per un giro intero nessuno ha pescato, calato o attaccato: ognuno ha preso la carta scartata e ne ha scartata un’altra\. Per questo la mano è finita\.<\/p>/);
  assert.doesNotMatch(st.replace(/data-k="[^"]*"/g, ''), /[Ss]tallo/, 'la parola del regolamento non si vede (resta solo nella chiave della scena)');
});

test('burraco ui: dopo un giro senza pescare «Nessuno ha pescato» al tallone e la targhetta «Ora si pesca», finché si pesca', () => {
  let s = cambio(state({ drawn: false, hands: MANI_LUNGHE.map((h) => h.slice()), pile: ['P13#1'] }));
  assert.doesNotMatch(ui.table(vista(s, null)), /bu-si-pesca|scena-bu-1-si-pesca/, 'dopo un cambio solo niente');
  s = cambio(s);
  const k = `bu-1-si-pesca-${s.last.n}`;
  for (const seat of [null, 0, 1]){
    const html = ui.table(vista(s, seat));
    assert.deepEqual(segno(html, k), { livello: 2, titolo: 'Nessuno ha pescato', sotto: 'Ora si pesca dal mazzo' });
    const tallone = pezzo(html, 'bu-mucchio bu-tallone', 'bu-mucchio bu-pozzetti');
    assert.ok(segno(tallone, k), 'la scena sta al tallone');
    assert.match(tallone, /bu-si-pesca"><span aria-hidden="true">Ora si pesca<\/span>/, 'e la targhetta ferma');
    assert.doesNotMatch(html.replace(/data-k="[^"]*"/g, ''), /[Ss]tallo/, 'la parola del regolamento non si vede');
  }
  assert.match(ui.moment(vista(s, null)), /<small>pesca dal mazzo<\/small>/, 'il momento della TV dice solo «pesca»');
  // sul telefono di chi deve pescare: il perché in breve, il tallone si tocca, gli scarti no
  const tel = vista(s, 0);
  assert.match(ui.hand(tel, null), /Ora peschi dal mazzo/);
  const tavolo = ui.table(tel);
  assert.match(tavolo, /data-act="pesca"/);
  assert.doesNotMatch(tavolo, /data-act="raccogli"/, 'gli scarti non si prendono');
  assert.doesNotMatch(ui.hand(vista(s, 1), null), /Ora peschi dal mazzo/, 'l’altro non lo legge');
  const pesca = burraco.apply(s, 0, { type: 'pesca' });
  assert.equal(segno(ui.table(vista(pesca, null)), k), null, 'la mossa dopo: la scena non c’è più');
  assert.doesNotMatch(ui.table(vista(pesca, null)), /bu-si-pesca/, 'chi pesca toglie la targhetta');
  assert.match(ui.moment(vista(cambio(state({ drawn: false, hands: MANI_LUNGHE.map((h) => h.slice()), pile: ['P13#1'] })), null)), /<small>pesca o prende gli scarti<\/small>/);
});

test('burraco ui: «Pozzetto» con chi e come, al volo o con lo scarto, sulla parte di chi l’ha preso (13 §5)', () => {
  const volo = burraco.apply(state({ hands: [['H3#1', 'H4#1', 'H5#1'], ['Q13#2', 'Q12#2']] }), 0, { type: 'cala', cards: ['H3#1', 'H4#1', 'H5#1'] });
  const tv = ui.table(vista(volo, null));
  assert.deepEqual(segno(tv, 'bu-1-pozzetto-0'), { livello: 2, titolo: 'Pozzetto', sotto: 'Ada · al volo' });
  assert.ok(segno(pezzo(tv, 'class="bu-lato bu-nostri', '</section>'), 'bu-1-pozzetto-0'), 'sulla TV la coppia 0 è in basso');
  assert.deepEqual(segno(ui.table(vista(volo, 1)), 'bu-1-pozzetto-0'), { livello: 2, titolo: 'Pozzetto', sotto: 'Ada · al volo' });
  assert.deepEqual(segno(ui.table(vista(volo, 0)), 'bu-1-pozzetto-0'), { livello: 2, titolo: 'Pozzetto', sotto: 'al volo' }, 'sul suo telefono senza il suo nome');
  const dopo = burraco.apply(volo, 0, { type: 'scarta', card: volo.hands[0][0] });
  assert.doesNotMatch(ui.table(vista(dopo, null)), /scena-bu-1-pozzetto/, 'la mossa dopo: il segno non c’è più');
  const t = burraco.apply(state({ hands: [['H3#1', 'H4#1', 'H5#1', 'J1'], ['Q13#2', 'Q12#2']] }), 0, { type: 'cala', cards: ['H3#1', 'H4#1', 'H5#1'] });
  const scarto = burraco.apply(t, 0, { type: 'scarta', card: 'J1' });
  assert.deepEqual(segno(ui.table(vista(scarto, null)), 'bu-1-pozzetto-0'), { livello: 2, titolo: 'Pozzetto', sotto: 'Ada · con lo scarto' });
  assert.doesNotMatch(ui.table(vista(scarto, null)), /scena-bu-1-pozzetto-1/, 'l’altra coppia non ha preso niente');
});

test('burraco ui: «1 carta» sul posto di chi ne ha una sola e, in quattro, il segno della coppia accanto al nome', () => {
  const s = state({ drawn: false, hands: [['H5#1', 'F11#1'], ['Q13#2']] });
  const tv = ui.table(vista(s, null));
  assert.match(postoDi(tv, 'Pino'), /targhetta bu-una[^>]*><span>1 carta<\/span>/);
  assert.doesNotMatch(postoDi(tv, 'Ada'), /1 carta</, 'Ada ne ha due');
  assert.doesNotMatch(ui.table(vista(s, 1)), /bu-una/, 'sul suo telefono il suo posto non c’è');
  assert.doesNotMatch(tv, /class="squadra/, 'in due niente segno della coppia');
  const m = createMatch(burraco, { seats: 4, seed: seedOf(7) });
  const quattro = ui.table(stOf(m, null));
  for (const [nome, b] of [['Ada', ''], ['Pino', ' b'], ['Lella', ''], ['Gigi', ' b']]) assert.match(postoDi(quattro, nome), new RegExp(`<span class="bu-nome chi-nome"><span class="squadra${b}"`), nome);
  assert.match(postoDi(ui.table(stOf(m, 0)), 'Lella'), /<span class="squadra"/, 'anche sul telefono, accanto al compagno');
});

// Foto di Sergio del 18/12/2026 (TV a 1920×1080, fine della mano): il riepilogo era più alto del tavolo, la riga «Partita»
// finiva sotto la fascia del momento, l'impronta copriva i totali e «mano 1» c'era due volte. A fine mano la radice ha
// bu-conto-mano e sulla TV il conto va a destra, alto quanto il tavolo (misurato nel browser a 1920×1080 e 1280×720, in
// Chromium 94: nessuna sovrapposizione con la fascia e con l'impronta). Qui: la classe, e che le regole restino.
test('burraco ui: a fine mano la TV mette il conto a destra, senza titolo né traguardo ripetuti (bu-conto-mano)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../games/burraco/style.css', import.meta.url), 'utf8');
  let s = state({ drawn: false, hands: MANI_LUNGHE.map((h) => h.slice()), pile: ['P13#1'], options: { punti: 2005, premi: 'base' } });
  assert.doesNotMatch(ui.table(vista(s, null)), /bu-conto-mano/, 'in partita no');
  s.options = { ...s.options, stallo: 'fine' };
  for (let k = 0; k < 2; k++) s = cambio(s);
  assert.equal(s.phase, 'smazzata');
  for (const seat of [null, 0]){
    const html = ui.table(vista(s, seat));
    assert.match(html, /^<div class="bu n2[^"]* bu-conto-mano" data-lettura>/);
    assert.match(html, /<th scope="row">Partita <span class="bu-traguardo">\(si vince a 2005\)<\/span><\/th>/, 'il traguardo resta scritto (sul telefono si vede)');
  }
  for (const regola of [
    /\.tv-tavolo \.bu\.bu-conto-mano \{ grid-template-columns: minmax\(0, 1fr\) auto; grid-template-rows: minmax\(0, 1fr\) minmax\(0, 1fr\); \}/,
    /\.tv-tavolo \.bu\.bu-conto-mano > \.bu-centro \{ grid-column: 2; grid-row: 1 \/ span 2;/,
    /\.tv-tavolo \.bu-conto-mano \.bu-titolo \{ display: none; \}/,
    /\.tv-tavolo \.bu-conto-mano \.bu-traguardo \{ display: none; \}/,
  ]) assert.match(css, regola);
  assert.doesNotMatch(css, /:has\(|color-mix\(|&\s*[.:{]/, 'niente CSS che Chromium 94 non conosce');
});
