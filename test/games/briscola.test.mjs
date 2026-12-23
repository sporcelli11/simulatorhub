import test from 'node:test';
import assert from 'node:assert/strict';
import briscola, { cardPoints, trickWinner } from '../../games/briscola/rules.js';
import { chooseMove } from '../../games/briscola/bot.js';
import ui from '../../games/briscola/ui.js';
import { testoVisibile } from '../../apps/hub/src/frasi.js';
import { createMatch, replay, resolveOptions, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40 } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const t = (...cards) => cards.map((card, seat) => ({ seat, card }));

/** Chi muove adesso: il posto di turno, oppure tra una smazzata e l'altra (turno null) il posto 0, che dà le carte. */
const chiMuove = (m) => m.status().turn ?? 0;

function playOut(m, pick = (legal) => legal[0]){
  let guard = 0;
  while (!m.status().over){
    const seat = chiMuove(m);
    m.act(seat, pick(m.legal(seat), seat));
    assert.ok(++guard < 1000, 'la partita non finisce');
  }
  return m.status().result;
}

test('briscola: i punti del mazzo sono 120', () => {
  assert.equal(deck40().reduce((s, c) => s + cardPoints(c), 0), 120);
});

test('briscola: chi prende la mano', () => {
  assert.equal(trickWinner(t('D2', 'D1'), 'C'), 1, 'stesso seme: asso batte due');
  assert.equal(trickWinner(t('D3', 'D10'), 'C'), 0, 'il tre batte il re');
  assert.equal(trickWinner(t('D1', 'S7'), 'C'), 0, 'seme diverso senza briscola: prende chi è uscito');
  assert.equal(trickWinner(t('D1', 'C2'), 'C'), 1, 'la briscola più piccola batte l’asso');
  assert.equal(trickWinner(t('C2', 'C3', 'D1', 'C1'), 'C'), 3, 'tra briscole vince la più alta');
  assert.equal(trickWinner(t('S4', 'S2', 'S7', 'S5'), 'C'), 2, 'scartine: 7 batte 5, 4, 2');
});

test('briscola: distribuzione a due, tre e quattro giocatori', () => {
  for (const [n, stock, total] of [[2, 34, 40], [3, 30, 39], [4, 28, 40]]){
    const m = createMatch(briscola, { seats: n, seed: SEED });
    const s = m.state();
    assert.deepEqual(s.hands.map((h) => h.length), Array(n).fill(3));
    assert.equal(s.stock.length, stock);
    assert.equal(s.stock.at(-1), s.briscola, 'la briscola scoperta si pesca per ultima');
    assert.equal(new Set([...s.stock, ...s.hands.flat()]).size, total, 'nessuna carta doppia o mancante');
  }
  const tre = createMatch(briscola, { seats: 3, seed: SEED, options: { dueTolto: 'S' } }).state();
  assert.ok(![...tre.stock, ...tre.hands.flat()].includes('S2'));
});

test('briscola: numero di giocatori e varianti non previste sono rifiutati', () => {
  assert.throws(() => createMatch(briscola, { seats: 5, seed: SEED }), RuleError);
  assert.throws(() => createMatch(briscola, { seats: 2, seed: SEED, options: { inventata: 1 } }), RuleError);
  assert.throws(() => createMatch(briscola, { seats: 3, seed: SEED, options: { dueTolto: 'X' } }), RuleError);
});

test('briscola: la vista del tavolo e degli altri non mostra carte in mano', () => {
  const m = createMatch(briscola, { seats: 4, seed: SEED });
  const table = m.view(null);
  assert.equal(table.hand, undefined);
  assert.equal(JSON.stringify(table).includes(m.state().hands[0][0]) && table.briscola !== m.state().hands[0][0], false);
  const mine = m.view(1);
  assert.deepEqual(mine.hand, m.state().hands[1]);
  for (const other of [0, 2, 3]) for (const c of m.state().hands[other]) assert.ok(!JSON.stringify(mine).includes(`"${c}"`), `la vista del posto 1 contiene ${c}`);
  assert.equal(mine.points, undefined, 'i punti non si vedono durante la partita');
  assert.equal(JSON.stringify(mine).includes('stock"'), false, 'il mazzo non è nella vista');
});

test('briscola: turni, mosse non valide e pescata', () => {
  const m = createMatch(briscola, { seats: 2, seed: SEED });
  assert.deepEqual(m.legal(1), []);
  assert.throws(() => m.act(1, { type: 'gioca', card: m.state().hands[1][0] }), RuleError);
  assert.throws(() => m.act(0, { type: 'gioca', card: m.state().hands[1][0] }), RuleError, 'carta di un altro');
  const before = m.state();
  m.act(0, m.legal(0)[0]);
  assert.equal(before.hands[0].length, 3, 'apply non modifica lo stato precedente');
  assert.equal(m.status().turn, 1);
  m.act(1, m.legal(1)[0]);
  const s = m.state();
  assert.equal(s.trick.length, 0);
  assert.deepEqual(s.hands.map((h) => h.length), [3, 3], 'dopo la presa si pesca');
  assert.equal(s.stock.length, 32);
  assert.equal(s.turn, s.lastTrick.winner, 'chi prende gioca per primo');
  assert.equal(s.hands[s.lastTrick.winner].at(-1), before.stock[0], 'chi prende pesca per primo');
});

test('briscola: partite di una smazzata complete, 120 punti distribuiti, risultato coerente', () => {
  for (const n of [2, 3, 4]) for (let k = 0; k < 20; k++){
    const seed = (k * 7919 + n).toString(16).padStart(32, '0');
    const rng = createRng(seed);
    const m = createMatch(briscola, { seats: n, seed, options: { partita: 1 } });
    const r = playOut(m, (legal) => legal[rng.int(legal.length)]);
    const tolto = n === 3 ? 0 : 0;   // il due non vale punti
    assert.equal(r.points.reduce((a, b) => a + b, 0), 120 - tolto);
    assert.equal(r.points.length, n === 4 ? 2 : n);
    if (r.draw) assert.ok(n !== 3 ? r.winners.length === 0 : true); else assert.equal(r.points[r.winners[0]], Math.max(...r.points));
    if (n === 3) assert.ok(!r.draw, 'in 3, con lo spareggio, la partita non finisce pari');
    assert.equal(m.view(0).won.flat().length, n === 3 ? 39 : 40);
    assert.throws(() => m.act(0, { type: 'gioca', card: 'D1' }), RuleError, 'a partita finita non si gioca');
  }
});

// Con una smazzata e, in 3, «Pari tra i primi»: se i primi sono pari è patta (in 3 anche sotto 60), il titolo dice i loro punti.
test('briscola: il titolo della patta dice i punti dei primi («Parità: 50 punti a testa» in 3, «Parità: 60 punti a testa» in 2 e in 4)', () => {
  const nomi = ['Anna', 'Bruno', 'Carla', 'Dario'];
  const fine = (n, won) => {
    const m = createMatch(briscola, { seats: n, seed: SEED, options: { partita: 1, primiPari: 'pari' } });
    playOut(m);
    const s = { ...m.state(), won }, status = briscola.status(s);
    const members = nomi.slice(0, n).map((name, seat) => ({ seat, name }));
    const titolo = (seat) => ui.result({ table: { members, phase: 'fine' }, me: seat == null ? null : { seat }, view: briscola.view(s, seat), legal: [], status }).match(/<h2 class="fine-titolo">([^<]*)<\/h2>/)[1];
    return { r: status.result, titoli: [...Array.from({ length: n }, (_, seat) => titolo(seat)), titolo(null)] };
  };
  const zero = (tolto) => deck40().filter((c) => c !== tolto && !cardPoints(c));
  // in 3: 50, 50 e 20 (il due di coppe è fuori)
  const tre = fine(3, [['D1', 'C1', 'S1', 'B1', 'D10', 'D8'], ['D3', 'C3', 'S3', 'B3', 'C10', 'S10', 'C8'], ['B10', 'D9', 'C9', 'S9', 'B9', 'S8', 'B8', ...zero('C2')]]);
  assert.deepEqual(tre.r, { points: [50, 50, 20], winners: [0, 1], draw: true }, 'con «La smazzata va a tutti i primi» i primi pari vincono insieme');
  assert.deepEqual(tre.titoli, Array(4).fill('Parità: 50 punti a testa'), 'in 3 i primi sono pari a 50, non a 60');
  // in 2 e in 4: 60 a 60
  const meta = ['D1', 'C1', 'S1', 'B1', 'D3', 'D10', 'D8'];
  const resto = deck40().filter((c) => !meta.includes(c));
  for (const n of [2, 4]){
    const f = fine(n, [meta, resto]);
    assert.deepEqual(f.r, { points: [60, 60], winners: [], draw: true });
    assert.deepEqual(f.titoli, Array(n + 1).fill('Parità: 60 punti a testa'));
  }
});

test('briscola: in quattro, a mazzo finito, i compagni vedono le carte (variante)', () => {
  for (const on of [true, false]){
    const m = createMatch(briscola, { seats: 4, seed: SEED, options: { carteDelCompagno: on } });
    while (m.state().stock.length) { const s = chiMuove(m); m.act(s, m.legal(s)[0]); }
    while (m.state().trick.length) { const s = chiMuove(m); m.act(s, m.legal(s)[0]); }
    if (m.status().over) continue;
    const v = m.view(0);
    if (on) assert.deepEqual(v.partnerHand, m.state().hands[2]); else assert.equal(v.partnerHand, undefined);
  }
});

test('briscola: stessa partita dal seme e dal registro (verificabilità), ripresa da salvataggio', () => {
  const m = createMatch(briscola, { seats: 2, seed: SEED });
  for (let i = 0; i < 9; i++){ const s = chiMuove(m); m.act(s, m.legal(s).at(-1)); }
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  const again = replay(briscola, snap);
  assert.deepEqual(again.state(), m.state());
  const resumed = createMatch(briscola, { saved: snap });
  assert.deepEqual(playOut(resumed), playOut(m));
});

test('briscola: il computer gioca solo mosse valide e il livello normale batte il caso', () => {
  let wins = 0, games = 60;
  for (let k = 0; k < games; k++){
    const seed = (k * 104729 + 17).toString(16).padStart(32, '0');
    const rng = createRng(seed);
    const m = createMatch(briscola, { seats: 2, seed });
    const r = playOut(m, (legal, seat) => (seat === 0 ? chooseMove(m.view(0), legal, { rnd: rng.next }) : legal[rng.int(legal.length)]));
    if (r.winners[0] === 0) wins++;
  }
  assert.ok(wins >= games * 0.7, `il computer ha vinto ${wins}/${games} contro mosse a caso`);
});

test('briscola: il computer non spreca il carico quando non può prendere', () => {
  const view = { seats: 2, seat: 1, briscola: 'C5', stockCount: 20, teams: [0, 1], trick: [{ seat: 0, card: 'C1' }] };
  const legal = ['D1', 'S4', 'B10'].map((card) => ({ type: 'gioca', card }));
  assert.equal(chooseMove(view, legal).card, 'S4');
});

test('briscola: il computer non regala il tre sul liscio dell’avversario se può prendere con una briscola piccola', () => {
  // audit del 18/12/2026 (docs/qa/audit-giochi/prese-a-turno.md): le sole carte che non prendevano erano carichi e il
  // computer buttava il carico (10 punti agli altri) invece di prendere con la briscola che costa meno
  const gioca = (hand) => hand.map((card) => ({ type: 'gioca', card }));
  for (const level of ['normale', 'bravo']){
    const due = { seats: 2, seat: 1, teams: [0, 1], briscola: 'C7', stockCount: 12, played: [], handCounts: [2, 3], hand: ['C9', 'S3', 'C4'], trick: [{ seat: 0, card: 'B5' }] };
    assert.equal(chooseMove(due, gioca(due.hand), { level, rnd: () => 0.9 }).card, 'C4', `${level}, in due`);
    const quattro = { seats: 4, seat: 3, teams: [0, 1, 0, 1], briscola: 'C7', stockCount: 12, played: [], handCounts: [2, 2, 2, 3], hand: ['C9', 'S3', 'C3'],
      trick: [{ seat: 0, card: 'B5' }, { seat: 1, card: 'D10' }, { seat: 2, card: 'B4' }] };
    assert.equal(chooseMove(quattro, gioca(quattro.hand), { level, rnd: () => 0.9 }).card, 'C9', `${level}, in quattro da ultimo`);
  }
  // l'asso di briscola invece costa più del tre: resta in mano
  const asso = { seats: 2, seat: 1, teams: [0, 1], briscola: 'C7', stockCount: 12, played: [], handCounts: [2, 3], hand: ['C1', 'S3', 'D3'], trick: [{ seat: 0, card: 'B5' }] };
  assert.notEqual(chooseMove(asso, gioca(asso.hand), { rnd: () => 0.9 }).card, 'C1');
});

// ---------- vista con le carte uscite (view.played) e compagno con le convenzioni (backlog 8, P14) ----------

test('briscola: la vista ha le carte delle prese chiuse e mai le mani degli altri né il mazzo, in 2, 3 e 4', () => {
  for (const n of [2, 3, 4]) for (const carteDelCompagno of n === 4 ? [true, false] : [true]) for (let k = 0; k < 6; k++){
    const seed = (k * 31337 + n).toString(16).padStart(32, '0');
    const rng = createRng(seed);
    const m = createMatch(briscola, { seats: n, seed, options: n === 4 ? { carteDelCompagno } : {} });
    while (!m.status().over){
      const s = m.state();
      for (const seat of [null, ...Array.from({ length: n }, (_, i) => i)]){
        const v = m.view(seat), text = JSON.stringify(v);
        assert.deepEqual(v.played, s.won.flat().sort(), 'played: le carte delle prese chiuse');
        // la briscola scoperta la vedono tutti, anche quando è già in mano a chi l'ha pescata
        const hidden = s.stock.filter((c) => c !== s.briscola);
        for (let o = 0; o < n; o++) if (o !== seat && !(v.partnerHand && o === (seat + 2) % 4)) hidden.push(...s.hands[o].filter((c) => c !== s.briscola));
        for (const c of hidden) assert.ok(!text.includes(`"${c}"`), `in ${n}, la vista del posto ${seat} contiene ${c}`);
      }
      const seat = chiMuove(m);
      m.act(seat, m.legal(seat)[rng.int(m.legal(seat).length)]);
    }
  }
});

test('briscola: il computer non sbircia: stessa vista, stessa mossa, comunque siano divise le carte che non vede', () => {
  let checked = 0;
  for (let k = 0; k < 12; k++){
    const seed = (k * 7727 + 3).toString(16).padStart(32, '0');
    const m = createMatch(briscola, { seats: 4, seed, options: { partita: 1 } });
    while (!m.status().over){
      const s = m.state(), seat = s.turn;
      // le carte che il posto non vede (mani degli avversari, del compagno se non le mostra, mazzo senza la briscola) rimescolate
      const v = briscola.view(s, seat);
      const blind = [0, 1, 2, 3].filter((o) => o !== seat && !(v.partnerHand && o === (seat + 2) % 4));
      const pool = [...blind.flatMap((o) => s.hands[o]), ...s.stock.slice(0, -1)];
      const mixed = pool.slice().reverse();
      const other = structuredClone(s);
      for (const o of blind) other.hands[o] = mixed.splice(0, s.hands[o].length);
      other.stock = [...mixed, ...s.stock.slice(-1)];
      assert.deepEqual(briscola.view(other, seat), v, 'la vista non dipende dalle carte coperte');
      const legal = m.legal(seat);
      for (const level of ['normale', 'bravo']){
        assert.equal(chooseMove(briscola.view(other, seat), legal, { level }).card, chooseMove(v, legal, { level }).card, `${level}: stessa mossa`);
      }
      checked++;
      m.act(seat, chooseMove(v, legal, { level: 'bravo' }));
    }
  }
  assert.ok(checked >= 400);
});

/** Vista in quattro costruita a mano. others: carte in mano agli altri (anche al compagno se non si vedono; 'x' per
 *  una carta qualsiasi); played: di base tutte le carte che non sono in mano né sul tavolo (a mazzo finito); con
 *  stockCount > 0 si passano le carte uscite. */
function vista({ seat, briscola: br, trick = [], hand, partnerHand, others, stockCount = 0, played }){
  const inGioco = [...hand, ...(partnerHand || []), ...Object.values(others).flat(), ...trick.map((x) => x.card)];
  const handCounts = [0, 1, 2, 3].map((s) => (s === seat ? hand.length : s === (seat + 2) % 4 ? (partnerHand || others[s]).length : others[s].length));
  return { phase: 'play', seats: 4, seat, teams: [0, 1, 0, 1], briscola: br, stockCount, trick, hand, handCounts,
    ...(partnerHand ? { partnerHand } : {}), played: played || deck40().filter((c) => !inGioco.includes(c)).sort() };
}
const gioca = (view, level) => chooseMove(view, view.hand.map((card) => ({ type: 'gioca', card })), { level }).card;

// Le posizioni sotto sono quelle in cui il computer di prima (8b982c5) rompeva la convenzione: la sua mossa è nel commento.
test('briscola a 4: alla penultima non spende l’asso di briscola su 4 punti se il compagno, che gioca dopo, prende sicuro', () => {
  // briscola coppe; di mano un avversario con il re di denari; il compagno ha il tre di coppe (nessuna briscola sopra in giro)
  const v = vista({ seat: 1, briscola: 'C5', trick: [{ seat: 0, card: 'D10' }], hand: ['C1', 'S4'], partnerHand: ['C3', 'B2'],
    others: { 0: ['S2'], 2: ['B4', 'D2'] } });
  for (const level of ['normale', 'bravo']) assert.equal(gioca(v, level), 'S4', level);   // prima: C1
});

test('briscola a 4: da terzo carica la presa del compagno quando nessuna briscola rimasta la batte (conta le briscole)', () => {
  // il compagno è uscito con il tre di coppe; l'asso di coppe è già uscito, il sei è la briscola scoperta sotto il mazzo
  const v = vista({ seat: 2, briscola: 'C6', stockCount: 20, trick: [{ seat: 0, card: 'C3' }, { seat: 1, card: 'S5' }], hand: ['D1', 'B4', 'S7'],
    others: { 0: ['x', 'x'], 1: ['x', 'x'], 3: ['x', 'x', 'x'] }, played: ['B7', 'B8', 'C1', 'D5', 'D7', 'D9', 'S2', 'S6'] });
  for (const level of ['normale', 'bravo']) assert.equal(gioca(v, level), 'D1', level);   // prima: B4
});

test('briscola a 4: secondo di mano, carica se il compagno che gioca per ultimo ha la carta che nessuno batte', () => {
  const v = vista({ seat: 1, briscola: 'C7', trick: [{ seat: 0, card: 'D3' }], hand: ['S1', 'B2'], partnerHand: ['C1', 'D6'],
    others: { 0: ['S10'], 2: ['C3', 'D4'] } });
  for (const level of ['normale', 'bravo']) assert.equal(gioca(v, level), 'S1', level);   // prima: B2
});

test('briscola a 4: secondo di mano, su pochi punti non taglia con la briscola se il compagno dopo può prendere', () => {
  const v = vista({ seat: 1, briscola: 'C7', trick: [{ seat: 0, card: 'D10' }], hand: ['C2', 'S5'], partnerHand: ['D3', 'B6'],
    others: { 0: ['S4'], 2: ['B5', 'S6'] } });
  assert.equal(gioca(v, 'normale'), 'S5');   // prima: C2
});

test('briscola a 4: a mazzo finito tiene l’asso di briscola per la presa con il tre, invece di spenderlo su 4 punti', () => {
  // ultimo di mano; prende un avversario con il re di denari; l'altro avversario ha ancora il tre di briscola
  const v = vista({ seat: 3, briscola: 'C7', trick: [{ seat: 0, card: 'D10' }, { seat: 1, card: 'D4' }, { seat: 2, card: 'D5' }], hand: ['C1', 'S4'],
    partnerHand: ['S2'], others: { 0: ['C3'], 2: ['B10'] } });
  for (const level of ['normale', 'bravo']) assert.equal(gioca(v, level), 'S4', level);   // prima: C1
});

test('briscola a 4: non taglia mai la presa sicura del compagno e da ultimo carica (anche prima era così: resta)', () => {
  const v = vista({ seat: 3, briscola: 'C7', stockCount: 8, trick: [{ seat: 0, card: 'S10' }, { seat: 1, card: 'S1' }, { seat: 2, card: 'S4' }],
    hand: ['C2', 'D3', 'B5'], others: { 0: ['x', 'x'], 1: ['x', 'x'], 2: ['x', 'x'] }, played: [] });
  for (const level of ['facile', 'normale', 'bravo']) assert.equal(chooseMove(v, v.hand.map((card) => ({ type: 'gioca', card })), { level, rnd: () => 0.99 }).card, 'D3', level);
});

test('briscola a 4: il «normale» ricorda anche i carichi usciti: carica se l’asso e il tre del seme del compagno sono già usciti', () => {
  // briscola bastoni, tutte uscite; il compagno gioca per ultimo e ha il re di denari; asso e tre di denari sono nelle prese
  const v = vista({ seat: 1, briscola: 'B7', trick: [{ seat: 0, card: 'D2' }], hand: ['S1', 'C4'], partnerHand: ['D10', 'C2'],
    others: { 0: ['C6'], 2: ['C7', 'S6'] } });
  for (const level of ['normale', 'bravo']) assert.equal(gioca(v, level), 'S1', level);   // prima il «normale»: C4
});

// Superare la presa del compagno a mazzo finito (ricerca del «bravo»): la mossa di 37e5ab0 è nel commento.
test('briscola a 4: da ultimo il «bravo» non supera con la briscola la presa del compagno, carica', () => {
  // briscola spade; il compagno ha giocato il sei di spade e prende; io gioco per ultimo con tre di bastoni, fante e re di
  // spade. La ricerca dava al re di spade 1,8 punti in più in media del tre di bastoni
  const v = vista({ seat: 0, briscola: 'S10', trick: [{ seat: 1, card: 'B2' }, { seat: 2, card: 'S6' }, { seat: 3, card: 'C2' }],
    hand: ['B3', 'S8', 'S10'], partnerHand: ['S1', 'S7'], others: { 1: ['S5', 'S9'], 3: ['D3', 'S3'] } });
  for (const level of ['normale', 'bravo']) assert.equal(gioca(v, level), 'B3', level);   // prima il «bravo»: S10
  // mai, anche quando la ricerca vede di più (qui 11,5 punti in media col cavallo di bastoni): la presa resta comunque
  // alla coppia, si carica l'asso di denari
  const w = vista({ seat: 3, briscola: 'B9', trick: [{ seat: 0, card: 'C6' }, { seat: 1, card: 'B5' }, { seat: 2, card: 'S1' }],
    hand: ['S9', 'D1', 'B9'], partnerHand: ['B1', 'B8'], others: { 0: ['S3', 'C7'], 2: ['B3', 'B7'] } });
  for (const level of ['normale', 'bravo']) assert.equal(gioca(w, level), 'D1', level);   // prima il «bravo»: B9
});

test('briscola a 4: da terzo il «bravo» supera il compagno solo per difendere la presa o per almeno 4 punti in media', () => {
  // briscola bastoni; il compagno prende con il fante di bastoni, l'avversario dopo di me può avere l'asso o no: il tre
  // di bastoni sopra il fante valeva 2 punti in media, sotto OVERTAKE_MARGIN
  const v = vista({ seat: 0, briscola: 'B6', trick: [{ seat: 2, card: 'B8' }, { seat: 3, card: 'S10' }], hand: ['B3', 'S5'],
    partnerHand: ['B9'], others: { 1: ['B7', 'D8'], 3: ['B1'] } });
  assert.equal(gioca(v, 'bravo'), 'S5');   // prima: B3
  // il compagno prende con il sei di coppe (briscola) sopra l'asso di bastoni; l'avversario dopo di me ha due carte tra
  // nove di coppe, tre di coppe e nove di denari: una briscola che batte il sei ce l'ha di sicuro. L'asso di coppe difende
  // la presa (1,7 punti in media: basta il margine solito di un punto)
  const w = vista({ seat: 1, briscola: 'C3', trick: [{ seat: 3, card: 'C6' }, { seat: 0, card: 'B1' }], hand: ['S1', 'C1'],
    partnerHand: ['C10'], others: { 0: ['C9'], 2: ['D9', 'C3'] } });
  assert.equal(gioca(w, 'bravo'), 'C1');   // anche prima
});

test('briscola a 4: da ultimo non supera il compagno con un carico se ne ha un altro con meno di 4 punti in meno', () => {
  // briscola denari, mazzo ancora in tavola; il compagno prende con il cavallo di bastoni: si carica il tre di spade e
  // l'asso di bastoni resta in mano
  const v = vista({ seat: 3, briscola: 'D4', stockCount: 8, trick: [{ seat: 0, card: 'B2' }, { seat: 1, card: 'B9' }, { seat: 2, card: 'B4' }],
    hand: ['D6', 'S3', 'B1'], others: { 0: ['x', 'x'], 1: ['x', 'x'], 2: ['x', 'x'] }, played: [] });
  for (const level of ['normale', 'bravo']) assert.equal(gioca(v, level), 'S3', level);   // prima: B1
  // l'asso sul re del compagno quando l'unico carico che non lo supera è il fante: 9 punti in più, si carica l'asso
  const w = vista({ seat: 3, briscola: 'D4', stockCount: 8, trick: [{ seat: 0, card: 'B2' }, { seat: 1, card: 'B10' }, { seat: 2, card: 'B4' }],
    hand: ['D6', 'S8', 'B1'], others: { 0: ['x', 'x'], 1: ['x', 'x'], 2: ['x', 'x'] }, played: [] });
  for (const level of ['normale', 'bravo']) assert.equal(gioca(w, level), 'B1', level);
});

test('briscola a 4: oltre SEARCH_BUDGET posizioni il «bravo» non cerca e gioca la carta delle regole', () => {
  // prima presa a mazzo finito, di mano, con le carte del compagno: la ricerca guarderebbe 35.334 posizioni e con un tetto
  // di 100.000 sceglierebbe D2. Il tetto tiene corta la sveglia del tavolo sul server: chi lo alza rifà le misure di tempo.
  const v = vista({ seat: 3, briscola: 'D1', hand: ['D6', 'D2', 'C4'], partnerHand: ['D10', 'D3', 'S3'],
    others: { 0: ['C3', 'C1', 'B4'], 2: ['C10', 'D9', 'D1'] } });
  assert.equal(gioca(v, 'normale'), 'C4');
  assert.equal(gioca(v, 'bravo'), 'C4');
});

// Backlog #7 (01-voce-degli-utenti.md §6.1, P02 e P18): il conto si controlla a occhio. A fine partita (la Briscola è una
// smazzata sola) le regole mandano le prese in chiaro, divise per seme, con le carte che valgono punti e un contatore
// che fa 120; durante la partita no: chi ha preso che cosa non si vede (played dice solo quali carte sono uscite).
const ORDINE_BRISCOLA = [1, 3, 10, 9, 8, 7, 6, 5, 4, 2];
test('briscola: le prese in chiaro a fine partita (view.conto), mai durante la partita', () => {
  for (const n of [2, 3, 4]) for (let k = 0; k < 4; k++){
    const seed = (k * 4241 + n).toString(16).padStart(32, '0');
    const rng = createRng(seed);
    const m = createMatch(briscola, { seats: n, seed, options: { partita: 1 } });
    const posti = [null, ...Array.from({ length: n }, (_, i) => i)];
    while (!m.status().over){
      for (const seat of posti) assert.equal(m.view(seat).conto, undefined, `in ${n}, durante la partita il posto ${seat} non vede il conto`);
      const seat = chiMuove(m);
      m.act(seat, m.legal(seat)[rng.int(m.legal(seat).length)]);
    }
    const s = m.state(), r = m.status().result;
    for (const seat of posti){
      const c = m.view(seat).conto;
      assert.equal(c.unita, 'punti');
      assert.equal(c.totale, 120, 'il contatore fa 120 punti');
      assert.deepEqual(c.parti.map((p) => p.n), r.points, 'i punti del conto sono quelli del risultato');
      c.parti.forEach((p, t) => {
        assert.deepEqual(Object.keys(p.semi), ['D', 'C', 'S', 'B'], 'i semi in ordine: denari, coppe, spade, bastoni');
        assert.deepEqual(Object.values(p.semi).flat().sort(), s.won[t].slice().sort(), 'tutte le carte prese dalla parte, nessuna in più');
        for (const [seme, carte] of Object.entries(p.semi)){
          assert.ok(carte.every((x) => x[0] === seme), `${seme}: solo carte del seme`);
          assert.deepEqual(carte.map((x) => ORDINE_BRISCOLA.indexOf(Number(x.slice(1)))), carte.map((x) => ORDINE_BRISCOLA.indexOf(Number(x.slice(1)))).sort((a, b) => a - b), `${seme}: dalla più forte`);
        }
        assert.deepEqual(p.fanno, s.won[t].filter((x) => cardPoints(x) > 0).sort(), 'fanno punto le carte che valgono punti');
        assert.equal(p.fanno.reduce((a, x) => a + cardPoints(x), 0), p.n, 'i punti di una parte sono la somma delle sue carte');
      });
    }
  }
});

test('briscola: interfaccia del conto — «Le prese» con ogni carta presa, quelle che valgono punti accese, 99 + 21 = 120', () => {
  const won = [['D1', 'D3', 'C1', 'C3', 'S1', 'S3', 'B1', 'B3', 'D10', 'C10', 'S10', 'D9', 'D2'], []];
  won[1] = deck40().filter((c) => !won[0].includes(c));
  const m = createMatch(briscola, { seats: 2, seed: SEED });
  playOut(m);
  const s = { ...m.state(), won };
  const members = [{ seat: 0, name: 'Anna' }, { seat: 1, name: 'Bruno' }];
  const st = (seat) => ({ table: { members, phase: 'fine' }, me: seat == null ? null : { seat }, view: briscola.view(s, seat), legal: [], status: briscola.status(s) });
  for (const seat of [0, 1, null]){
    const html = ui.prese(st(seat));
    for (const c of deck40()){
      const faccia = html.match(new RegExp(`<span class="carta[^"]*" data-faccia="${c}"`, 'g')) || [];
      assert.equal(faccia.length, 1, `${c}: una volta`);
      assert.equal(/prese-punto/.test(faccia[0]), cardPoints(c) > 0, `${c}: accesa solo se vale punti`);
    }
    assert.ok(!/data-card=/.test(html), 'le facce non sono «le» carte (motion.js le farebbe scorrere)');
    assert.match(html, /99 \+ 21 =/, 'il contatore somma le parti');
    assert.match(html, /aria-label="In tutto 120 punti: Anna 99, Bruno 21"/);
    assert.match(html, /<b class="conta-n">120<\/b> <span class="conta-parola">punti<\/span>/);
    assert.match(html, /<span class="solo-voce">Denari: asso, tre, re, cavallo, due; fanno punto asso, tre, re, cavallo\.<\/span>/, 'al lettore di schermo tutte le carte per seme');
  }
  // durante la partita non c'è niente da contare
  const mid = createMatch(briscola, { seats: 2, seed: SEED });
  assert.equal(ui.prese({ table: { members, phase: 'partita' }, me: { seat: 0 }, view: mid.view(0), legal: mid.legal(0), status: mid.status() }), '');
});

// ---------- quante smazzate (`partita`) e primi pari in tre (`primiPari`): varianti-regionali.md §4, decisione G13 ----------

/** Una smazzata all'ultima presa: won sono le prese già fatte, last la carta che resta a ogni posto (senza punti). */
function ultimaPresa(n, options, won, last, extra = {}){
  const s = briscola.setup({ seats: n, options: resolveOptions(briscola, options), rng: createRng(SEED) });
  Object.assign(s, { stock: [], hands: last.map((c) => [c]), trick: [], won, leader: 0, turn: 0 }, extra);
  return s;
}
const giocaUltima = (s) => { for (let k = 0; k < s.n; k++) s = briscola.apply(s, k, { type: 'gioca', card: s.hands[k][0] }); return s; };
const META60 = ['D1', 'C1', 'S1', 'B1', 'D3', 'D10', 'D8'];
const ALTRI60 = ['C3', 'S3', 'B3', 'C10', 'S10', 'B10', 'D9', 'C9', 'S9', 'B9', 'C8', 'S8', 'B8'];
const PARI3 = [['D1', 'C1', 'S1', 'D10', 'C10', 'D9', 'C9', 'S9'], ['B1', 'D3', 'C3', 'S3', 'B9', 'D8', 'C8', 'S8'], ['B3', 'S10', 'B10', 'B8']];

test('briscola: «Quante smazzate?», di base al meglio di 3; si vince con 1, 2 o 3 smazzate', () => {
  const o = briscola.options.partita;
  assert.equal(o.default, 3, 'decisione dell’utente: al meglio di 3');
  assert.deepEqual(o.values, [1, 3, 5]);
  assert.deepEqual(o.names, { 1: 'Una smazzata', 3: 'Al meglio di 3', 5: 'Al meglio di 5' });
  assert.equal(resolveOptions(briscola, {}).partita, 3);
  for (const partita of [3, 5]) for (const n of [2, 3, 4]) for (let k = 0; k < 4; k++){
    const seed = (k * 6007 + n * 11 + partita).toString(16).padStart(32, '0');
    const rng = createRng(seed);
    const m = createMatch(briscola, { seats: n, seed, options: { partita } });
    let fini = 0;
    while (!m.status().over){
      const s = m.state();
      if (s.phase === 'smazzata'){
        fini++;
        // fra una smazzata e l'altra: nessun turno, ognuno può dare le carte, il riepilogo e le prese in chiaro
        assert.equal(m.status().turn, null);
        for (let seat = 0; seat < n; seat++) assert.deepEqual(m.legal(seat), [{ type: 'avanti' }]);
        for (const seat of [null, 0]){
          const v = m.view(seat);
          assert.deepEqual(v.summary.vinte, s.vinte);
          assert.equal(v.conto.totale, 120);
          assert.deepEqual(v.points, v.summary.points);
        }
        assert.throws(() => m.act(0, { type: 'gioca', card: 'D1' }), RuleError);
        m.act(n - 1, { type: 'avanti' });
        const d = m.state();
        assert.equal(d.phase, 'play');
        assert.equal(d.dealNo, s.dealNo + 1, 'la smazzata dopo');
        assert.equal(d.dealer, (s.dealer + 1) % n, 'il mazziere gira');
        assert.equal(d.turn, (d.dealer + 1) % n, 'comincia chi segue il mazziere');
        assert.deepEqual(d.hands.map((h) => h.length), Array(n).fill(3));
        assert.equal(new Set([...d.stock, ...d.hands.flat()]).size, n === 3 ? 39 : 40, 'mazzo intero, nuovo');
        assert.ok(d.won.every((w) => w.length === 0), 'prese vuote');
        assert.deepEqual(d.vinte, s.vinte, 'le smazzate vinte restano');
        continue;
      }
      const seat = m.status().turn;
      m.act(seat, m.legal(seat)[rng.int(m.legal(seat).length)]);
    }
    const r = m.status().result, s = m.state();
    const need = (partita + 1) / 2;
    assert.equal(Math.max(...r.smazzate), need, `al meglio di ${partita}: chi vince ne ha ${need}`);
    assert.deepEqual(r.points, r.smazzate, 'i punti della partita sono le smazzate vinte');
    assert.equal(r.winners.length, 1);
    assert.equal(r.smazzate[r.winners[0]], need);
    assert.equal(r.draw, false);
    assert.equal(r.deals, s.dealNo);
    assert.equal(fini, s.dealNo - 1, 'una pausa fra ogni smazzata');
    assert.ok(r.smazzate.reduce((a, b) => a + b, 0) <= r.deals);
    assert.equal(r.smazzate.length, n === 4 ? 2 : n);
    assert.equal(m.view(null).summary.deal, s.dealNo, 'a fine partita il riepilogo dell’ultima smazzata');
  }
});

test('briscola: con 60 pari la smazzata non va a nessuno; con una smazzata sola è patta', () => {
  for (const n of [2, 4]){
    const won = [META60, ALTRI60];
    const tre = giocaUltima(ultimaPresa(n, { partita: 3 }, won.map((w) => w.slice()), ['D4', 'D5', 'D6', 'D7'].slice(0, n)));
    assert.equal(tre.phase, 'smazzata', `in ${n}, al meglio di 3: si gioca un’altra smazzata`);
    assert.deepEqual(tre.vinte, [0, 0]);
    assert.deepEqual(tre.summary.winners, []);
    assert.deepEqual(tre.summary.points, [60, 60]);
    const una = giocaUltima(ultimaPresa(n, { partita: 1 }, won.map((w) => w.slice()), ['D4', 'D5', 'D6', 'D7'].slice(0, n)));
    assert.equal(una.phase, 'over');
    assert.deepEqual(briscola.status(una).result, { points: [60, 60], winners: [], draw: true });
  }
  // più di 60: la smazzata va a quella parte, e con 1 vinta su 2 la partita va avanti
  const vinta = giocaUltima(ultimaPresa(2, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5']));
  assert.deepEqual(vinta.vinte, [1, 0]);
  assert.equal(vinta.phase, 'smazzata');
  const fine = giocaUltima(ultimaPresa(2, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5'], { vinte: [1, 1] }));
  assert.equal(fine.phase, 'over', 'alla seconda smazzata vinta la partita è finita');
  assert.deepEqual(briscola.status(fine).result, { points: [2, 1], winners: [0], draw: false, deals: 1, smazzate: [2, 1] });
});

test('briscola in tre, primi pari: «Si gioca un’altra smazzata» (di base) o «La smazzata va a tutti i primi»', () => {
  const o = briscola.options.primiPari;
  assert.equal(o.default, 'spareggio');
  assert.deepEqual(o.when, { seats: [3] });
  assert.deepEqual(o.names, { spareggio: 'Si gioca un’altra smazzata', pari: 'La smazzata va a tutti i primi' });
  const pari = (options, extra) => giocaUltima(ultimaPresa(3, options, PARI3.map((w) => w.slice()), ['D4', 'D5', 'D6'], extra));
  // spareggio, una smazzata: nessuno la vince, se ne gioca un'altra tra tutti e tre; vince chi vince quella
  let s = pari({ partita: 1 });
  assert.equal(s.phase, 'smazzata');
  assert.deepEqual(s.vinte, [0, 0, 0]);
  assert.deepEqual(s.summary.points, [50, 50, 20]);
  assert.equal(s.summary.pari, true);
  s = briscola.apply(s, 2, { type: 'avanti' });
  assert.equal(s.phase, 'play');
  assert.equal(s.dealNo, 2);
  assert.deepEqual(s.hands.map((h) => h.length), [3, 3, 3], 'la smazzata di spareggio è tra tutti e tre');
  // una partita vera in 3 con una smazzata finisce sempre con un vincitore solo
  for (let k = 0; k < 10; k++) assert.equal(playOut(createMatch(briscola, { seats: 3, seed: (k + 1).toString(16).padStart(32, '0'), options: { partita: 1 } })).winners.length, 1);
  // spareggio al meglio di 3: la smazzata pari non conta
  s = pari({ partita: 3 }, { vinte: [1, 0, 0] });
  assert.equal(s.phase, 'smazzata');
  assert.deepEqual(s.vinte, [1, 0, 0]);
  // pari tra i primi, una smazzata: patta tra i primi, che sono tutti e due tra i vincitori
  s = pari({ partita: 1, primiPari: 'pari' });
  assert.equal(s.phase, 'over');
  assert.deepEqual(briscola.status(s).result, { points: [50, 50, 20], winners: [0, 1], draw: true });
  // pari tra i primi, al meglio di 3: la smazzata va a tutti e due; se arrivano insieme a 2, pari tra loro
  s = pari({ partita: 3, primiPari: 'pari' });
  assert.deepEqual(s.vinte, [1, 1, 0]);
  assert.equal(s.phase, 'smazzata');
  s = pari({ partita: 3, primiPari: 'pari' }, { vinte: [1, 1, 0] });
  assert.equal(s.phase, 'over');
  assert.deepEqual(briscola.status(s).result, { points: [2, 2, 0], winners: [0, 1], draw: true, deals: 1, smazzate: [2, 2, 0] });
  s = pari({ partita: 3, primiPari: 'pari' }, { vinte: [1, 0, 1] });
  assert.deepEqual(briscola.status(s).result.winners, [0], 'chi arriva a 2 da solo vince');
  assert.throws(() => createMatch(briscola, { seats: 3, seed: SEED, options: { primiPari: 'x' } }), RuleError);
});

test('briscola al meglio di 3 e 5: il computer gioca solo mosse valide, dà le carte e batte il caso', () => {
  assert.deepEqual(chooseMove({}, [{ type: 'avanti' }]), { type: 'avanti' });
  let wins = 0;
  for (let k = 0; k < 20; k++){
    const seed = (k * 3571 + 5).toString(16).padStart(32, '0');
    const rng = createRng(seed);
    const n = [2, 3, 4][k % 3];
    const m = createMatch(briscola, { seats: n, seed, options: { partita: k % 2 ? 5 : 3 } });
    const r = playOut(m, (legal, seat) => (seat % (n === 4 ? 2 : n) === 0 ? chooseMove(m.view(seat), legal, { level: 'bravo', rnd: rng.next }) : legal[rng.int(legal.length)]));
    if (r.winners.includes(0)) wins++;
  }
  assert.ok(wins >= 12, `il computer ha vinto ${wins}/20`);
});

test('briscola al meglio di 3: stessa partita dal seme e dal registro, anche dopo più smazzate', () => {
  const m = createMatch(briscola, { seats: 3, seed: SEED });
  playOut(m);
  assert.ok(m.state().dealNo >= 2);
  const again = replay(briscola, JSON.parse(JSON.stringify(m.snapshot())));
  assert.deepEqual(again.state(), m.state());
});

test('briscola, interfaccia con più smazzate: riepilogo fra le smazzate (a chi va, smazzate vinte), «Dai le carte», fine con le smazzate', () => {
  const members = [{ seat: 0, name: 'Anna' }, { seat: 1, name: 'Bruno' }, { seat: 2, name: 'Carla' }];
  const st = (s, seat, legal = []) => ({ table: { members, phase: s.phase === 'over' ? 'fine' : 'partita' }, me: seat == null ? null : { seat }, view: briscola.view(s, seat), legal, status: briscola.status(s) });
  // in 2, Anna vince la prima smazzata con 71
  let s = giocaUltima(ultimaPresa(2, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5']));
  const tv = ui.table(st(s, null));
  assert.match(tv, /Smazzata 1/);
  assert.match(tv, /Smazzate vinte \(ne servono 2\)/);
  assert.match(tv, /La smazzata va ad Anna\./);
  assert.match(tv, /con-prese/, 'sulla TV accanto le prese');
  assert.doesNotMatch(ui.table(st(s, 0)), /con-prese/, 'sul telefono le prese stanno nel foglio');
  assert.match(ui.hand(st(s, 0, [{ type: 'avanti' }])), /data-act="avanti"/);
  assert.doesNotMatch(ui.hand(st(s, 1)), /data-act="avanti"/);
  assert.deepEqual(ui.act(st(s, 0, [{ type: 'avanti' }]), 'avanti'), { type: 'avanti' });
  assert.equal(ui.act(st(s, 1), 'avanti'), null);
  assert.equal(ui.avanza(st(s, null)).length, 2, 'sulla TV: la smazzata e «al meglio di 3»');
  assert.match(ui.avanza(st(s, null)).join(''), /al meglio di 3/);
  // 60 pari in 2; primi pari in 3, con lo spareggio e con «Pari tra i primi»
  s = giocaUltima(ultimaPresa(2, {}, [META60, ALTRI60], ['D4', 'D5']));
  assert.match(ui.table(st(s, null)), /60 a 60: la smazzata non va a nessuno\./);
  s = giocaUltima(ultimaPresa(3, {}, PARI3.map((w) => w.slice()), ['D4', 'D5', 'D6']));
  assert.match(ui.table(st(s, null)), /Primi a pari punti: si gioca un’altra smazzata\./);
  s = giocaUltima(ultimaPresa(3, { primiPari: 'pari' }, PARI3.map((w) => w.slice()), ['D4', 'D5', 'D6']));
  assert.match(ui.table(st(s, null)), /Primi a pari punti: la smazzata va ad Anna e Bruno\./);
  // fine: la classifica dice le smazzate vinte
  s = giocaUltima(ultimaPresa(2, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5'], { vinte: [1, 1] }));
  const fine = ui.result(st(s, 0));
  assert.match(fine, /<h2 class="fine-titolo">Hai vinto<\/h2>/);
  assert.match(fine, /aria-label="[^"]*Anna[^"]*: 2 smazzate"/);
  assert.match(fine, /aria-label="[^"]*Bruno[^"]*: 1 smazzata"/);
  assert.match(fine, /Ultima smazzata/);
  s = giocaUltima(ultimaPresa(3, { primiPari: 'pari' }, PARI3.map((w) => w.slice()), ['D4', 'D5', 'D6'], { vinte: [1, 1, 0] }));
  assert.match(ui.result(st(s, 2)), /<h2 class="fine-titolo">Parità: 2 smazzate a testa<\/h2>/);
});

test('briscola: una partita salvata prima delle smazzate (senza vinte né dealNo) si chiude come allora, senza errori', () => {
  for (const seats of [2, 3, 4]){
    const m0 = createMatch(briscola, { seats, seed: SEED });
    const snap = m0.snapshot();
    const state = structuredClone(snap.state);
    for (const k of ['vinte', 'dealNo', 'dealer', 'rng']) delete state[k];
    delete state.options.partita; delete state.options.primiPari;
    const options = { ...snap.options }; delete options.partita; delete options.primiPari;
    const m = createMatch(briscola, { saved: { ...snap, state, options } });
    playOut(m);
    const r = m.status().result;
    assert.equal(r.draw, r.winners.length !== 1);
    assert.equal(r.points.reduce((a, b) => a + b, 0), 120);
  }
});

// ---------- regia del tavolo (13 §5): avvio, mazzo finito, a chi va la smazzata, l'ultima presa, la barra ----------

/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto, carte }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario'];
/** Lo stato per l'interfaccia: seat null è la TV. */
const stRegia = (s, seat = null) => ({ table: { members: NOMI.slice(0, s.n).map((name, i) => ({ id: `g${i}`, seat: i, name })), phase: s.phase === 'over' ? 'fine' : 'partita' },
  me: seat == null ? null : { seat }, view: briscola.view(s, seat), legal: seat == null ? [] : briscola.legal(s, seat), status: briscola.status(s) });

test('briscola regia: l’ultima presa della smazzata e della partita resta in vista prima del riepilogo e della fine', () => {
  for (const vinte of [[0, 0], [1, 0]]){
    let s = ultimaPresa(2, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5'], { vinte });
    s = briscola.apply(s, 0, { type: 'gioca', card: 'D4' });
    const dopo = briscola.apply(s, 1, { type: 'gioca', card: 'D5' });
    assert.equal(dopo.phase, vinte[0] ? 'over' : 'smazzata');
    for (const seat of [null, 0]){
      const fr = ui.frames(stRegia(s, seat), stRegia(dopo, seat));
      assert.equal(fr.length, 2);
      assert.ok(fr[0].ms >= 1000, 'la presa resta in vista');
      const f = fr[0].state;
      assert.equal(f.view.phase, 'play', 'il fotogramma è di gioco, non il riepilogo');
      assert.equal(f.view.summary, null);
      assert.equal(f.table.phase, 'partita', 'a fine partita il pannello della fine aspetta');
      assert.deepEqual(f.legal, []);
      const html = ui.table(f);
      assert.equal((html.match(/class="bt-giocata /g) || []).length, 2, 'le due carte della presa');
      assert.match(html, /bt-posto[^"]*prende/);
      assert.doesNotMatch(html, /bt-riepilogo/);
      assert.match(testoVisibile(ui.moment(f)), /Prende Bruno/);
      assert.equal(fr[1].state.view.phase, dopo.phase, 'poi lo stato vero');
      assert.equal(fr[1].state.table.phase, dopo.phase === 'over' ? 'fine' : 'partita');
    }
  }
});

test('briscola regia: nella barra della TV le smazzate vinte da ognuno, dalla seconda smazzata e solo durante il gioco', () => {
  const m = createMatch(briscola, { seats: 2, seed: SEED, options: { partita: 3 } });
  const prima = m.state();
  assert.doesNotMatch(ui.avanza(stRegia(prima)).join(''), /bt-vinte/, 'alla prima smazzata sono tutte 0');
  const seconda = { ...prima, dealNo: 2, vinte: [1, 0] };
  const barra = ui.avanza(stRegia(seconda)).join('');
  assert.match(barra, /smazzata/);
  assert.match(barra, /al meglio di 3/);
  assert.match(barra, /role="img" aria-label="Smazzate vinte: Anna 1, Bruno 0">Anna <b>1<\/b> · Bruno <b>0<\/b><\/span>/);
  // in quattro le coppie, con il loro segno
  const q = createMatch(briscola, { seats: 4, seed: SEED, options: { partita: 5 } }).state();
  const quattro = ui.avanza(stRegia({ ...q, dealNo: 3, vinte: [2, 0] })).join('');
  assert.match(quattro, /aria-label="Smazzate vinte: Anna e Carla 2, Bruno e Dario 0"/);
  assert.match(quattro, /class="squadra"[^>]*><\/span>Anna e Carla <b>2<\/b> · <span class="squadra b"/);
  // fra le smazzate c'è la tabella; con una smazzata sola non c'è niente da contare
  const fine = giocaUltima(ultimaPresa(2, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5'], { dealNo: 2 }));
  assert.doesNotMatch(ui.avanza(stRegia(fine)).join(''), /bt-vinte/);
  const una = createMatch(briscola, { seats: 2, seed: SEED, options: { partita: 1 } }).state();
  assert.deepEqual(ui.avanza(stRegia(una)), []);
});

test('briscola regia: all’avvio della smazzata «Smazzata 1, comincia Anna», al centro, finché nessuno ha giocato', () => {
  const m = createMatch(briscola, { seats: 3, seed: SEED, options: { partita: 3 } });
  const s = m.state();
  assert.equal(s.leader, 0);
  for (const seat of [null, 0, 1]){
    const html = ui.table(stRegia(s, seat));
    const [a, ...altri] = segni(html);
    assert.deepEqual(a, { k: 'scena-briscola-avvio-1', livello: '2', titolo: 'Smazzata 1', sotto: seat === 0 ? 'Cominci tu' : 'Comincia Anna' }, `posto ${seat}: sulla TV e sugli altri telefoni il nome, su quello di Anna «Cominci tu»`);
    assert.equal(altri.length, 0);
    assert.ok(html.indexOf('scena-briscola-avvio-1') > html.indexOf('bt-centro'), 'nel centro del tavolo, non in un posto');
  }
  m.act(0, m.legal(0)[0]);
  assert.equal(segni(ui.table(stRegia(m.state()))).length, 0, 'dopo la prima carta il segno non c’è più');
  // una smazzata sola: «Comincia Anna» senza sotto
  const una = createMatch(briscola, { seats: 2, seed: SEED, options: { partita: 1 } }).state();
  assert.deepEqual(segni(ui.table(stRegia(una))), [{ k: 'scena-briscola-avvio-1', livello: '2', titolo: 'Comincia Anna' }]);
  // la smazzata dopo: il mazziere gira e comincia chi lo segue
  let d = giocaUltima(ultimaPresa(2, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5'], { dealNo: 1 }));
  d = briscola.apply(d, 0, { type: 'avanti' });
  assert.deepEqual(segni(ui.table(stRegia(d))), [{ k: 'scena-briscola-avvio-2', livello: '2', titolo: 'Smazzata 2', sotto: `Comincia ${NOMI[d.leader]}` }]);
});

test('briscola regia: «Mazzo finito, ultime 3 prese» al mazzo, una volta, subito dopo l’ultima pescata', () => {
  for (const n of [2, 3, 4]){
    const m = createMatch(briscola, { seats: n, seed: SEED, options: { partita: 1 } });
    let visti = 0;
    while (!m.status().over){
      const prima = stRegia(m.state());
      const seat = m.status().turn;
      m.act(seat, m.legal(seat)[0]);
      const s = m.state(), dopo = stRegia(s);
      const mazzo = segni(ui.table(dopo)).filter((x) => x.titolo === 'Mazzo finito');
      const subito = s.phase === 'play' && s.stock.length === 0 && s.trick.length === 0 && s.hands.every((h) => h.length === 3);
      assert.equal(mazzo.length, subito ? 1 : 0, `in ${n}: il segno solo subito dopo l’ultima pescata`);
      if (subito){
        visti++;
        assert.deepEqual(mazzo[0], { k: 'scena-briscola-mazzo-1', livello: '2', titolo: 'Mazzo finito', sotto: 'Ultime 3 prese' });
        assert.match(ui.table(dopo), /<div class="bt-mazzo finito">[^]*scena-briscola-mazzo-1/, 'al mazzo');
        // nel fotogramma della presa che ha finito il mazzo non c'è ancora: prima si vede chi prende
        const fr = ui.frames(prima, dopo);
        assert.equal(segni(ui.table(fr[0].state)).filter((x) => x.titolo === 'Mazzo finito').length, 0);
      }
    }
    assert.equal(visti, 1, `in ${n}: una volta sola`);
  }
});

test('briscola regia: a fine smazzata, se la partita va avanti, «Smazzata ad Anna» (livello 3) o «60 pari» (livello 2)', () => {
  const vinta = giocaUltima(ultimaPresa(2, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5']));
  for (const seat of [null, 0, 1]) assert.deepEqual(segni(ui.table(stRegia(vinta, seat))), [{ k: 'scena-briscola-smazzata-1', livello: '3', titolo: 'Smazzata ad Anna' }], 'il nome, anche sul telefono di Anna');
  const pari = giocaUltima(ultimaPresa(2, {}, [META60, ALTRI60], ['D4', 'D5']));
  assert.deepEqual(segni(ui.table(stRegia(pari))), [{ k: 'scena-briscola-smazzata-1', livello: '2', titolo: 'Parità a 60' }]);
  // in tre i primi pari: con lo spareggio e con «Pari tra i primi»
  for (const primiPari of ['spareggio', 'pari']){
    const tre = giocaUltima(ultimaPresa(3, { primiPari }, PARI3.map((w) => w.slice()), ['D4', 'D5', 'D6']));
    assert.equal(tre.phase, 'smazzata');
    assert.deepEqual(segni(ui.table(stRegia(tre))).map((x) => [x.livello, x.titolo]), [['2', 'Parità a 50']]);
  }
  // in quattro la coppia
  const quattro = giocaUltima(ultimaPresa(4, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5', 'D6', 'D7']));
  assert.deepEqual(segni(ui.table(stRegia(quattro))).map((x) => [x.livello, x.titolo]), [['3', 'Smazzata ad Anna e Carla']]);
  const bruno = giocaUltima(ultimaPresa(2, {}, [ALTRI60.filter((c) => c !== 'C3'), [...META60, 'C3']], ['D4', 'D5']));
  assert.equal(segni(ui.table(stRegia(bruno)))[0].titolo, 'Smazzata a Bruno');
  // a partita finita c'è la fine, nessuna scena
  const fine = giocaUltima(ultimaPresa(2, {}, [[...META60, 'C3'], ALTRI60.filter((c) => c !== 'C3')], ['D4', 'D5'], { vinte: [1, 0] }));
  assert.equal(fine.phase, 'over');
  assert.equal(segni(ui.table(stRegia(fine))).length, 0);
});
