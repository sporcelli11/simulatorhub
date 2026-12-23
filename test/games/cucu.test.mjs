import test from 'node:test';
import assert from 'node:assert/strict';
import game, { OPT, GIRATA, SCOPERTE, FRASI_MORTO, CHIAMATE_MAX, VIVO_MS, ARBITRO_MS, LEGGI_MS, GIRA_MS, scopertaMs } from '../../games/cucu/rules.js';
import { chooseMove } from '../../games/cucu/bot.js';
import ui, { siScoprono, chiRischia, misuraDi } from '../../games/cucu/ui.js';
import { createMatch, replay, RuleError, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { rankOf } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const seatsOf = (n) => Array.from({ length: n }, (_, i) => i);

/** Le regole di Wikipedia (fino al 13/12/2026 erano quelle di base): il cavallo si scambia come le altre carte e il re si
 *  mostra solo quando il vicino chiede lo scambio. Le prove scritte per quelle regole le usano; le regole della casa
 *  dell'utente (G23: cavallo che salta, re e cavallo scoperti subito) hanno le loro prove più in basso. */
const CLASSICHE = Object.freeze({ ponte: false, scoperte: SCOPERTE.scambio });

/** Stato preparato: carte decise dalla prova (cards[posto]), mazzo dato, vite date. Di base con le regole CLASSICHE;
 *  con le regole della casa lo scoperto si rifà come nella distribuzione (re e cavallo in vista). */
function rigged({ seats = 4, options = {}, cards, stock = ['C5', 'S6', 'B7'], lives, dealer }){
  const opts = resolveOptions(game, { ...CLASSICHE, ...options });
  const s = structuredClone(game.setup({ seats, options: opts, rng: createRng(SEED) }));
  if (lives) s.lives = lives.slice();
  if (dealer != null) s.dealer = dealer;
  s.order = [];
  for (let k = 1; k <= seats; k++){ const p = (s.dealer + k) % seats; if (s.lives[p] > 0) s.order.push(p); }
  s.cards = Array(seats).fill(null);
  s.order.forEach((p) => { s.cards[p] = cards[p]; });
  s.stock = stock.slice();
  s.shown = Array(seats).fill(false); s.acts = Array(seats).fill(null);
  if (opts.scoperte === SCOPERTE.subito) s.order.forEach((p) => { s.shown[p] = rankOf(cards[p]) === 10 || (opts.ponte && rankOf(cards[p]) === 9); });
  s.phase = 'giro'; s.turn = s.order[0]; s.summary = null; s.last = null; s.final = false;
  return s;
}
const run = (s, moves) => moves.reduce((st, [seat, type]) => game.apply(st, seat, { type }), s);

/** Gioca fino alla fine; pick(legal, seat, m) sceglie la mossa. */
function playOut(m, pick){
  let guard = 0;
  while (!m.status().over){
    const turn = m.status().turn;
    const seat = turn ?? seatsOf(m.seats).find((i) => m.legal(i).length);
    assert.ok(seat != null, 'partita ferma: nessuno può muovere');
    m.act(seat, pick(m.legal(seat), seat, m));
    assert.ok(++guard < 20000, 'la partita non finisce');
  }
  return m.status().result;
}

test('cucù: distribuzione, una carta a testa, mazziere ultimo, comincia il posto 0', () => {
  for (let n = 3; n <= 20; n++){
    const s = createMatch(game, { seats: n, seed: seedOf(n) }).state();
    assert.equal(s.dealer, n - 1);
    assert.deepEqual(s.order, seatsOf(n));
    assert.equal(s.turn, 0);
    assert.ok(s.cards.every((c) => typeof c === 'string'));
    assert.equal(s.stock.length, 40 - n);
    assert.equal(new Set([...s.stock, ...s.cards]).size, 40, 'mazzo da 40 senza doppioni');
    assert.deepEqual(s.lives, Array(n).fill(3));
  }
  assert.deepEqual(createMatch(game, { seats: 5, seed: SEED, options: { vite: 5 } }).state().lives, Array(5).fill(5));
  assert.throws(() => createMatch(game, { seats: 2, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 21, seed: SEED }), RuleError);
  // vite da 1 a 10 (11/12/2026); zero non c'è
  assert.deepEqual(createMatch(game, { seats: 4, seed: SEED, options: { vite: 1 } }).state().lives, Array(4).fill(1));
  assert.deepEqual(createMatch(game, { seats: 4, seed: SEED, options: { vite: 10 } }).state().lives, Array(4).fill(10));
  for (const vite of [0, 11, 2.5]) assert.throws(() => createMatch(game, { seats: 4, seed: SEED, options: { vite } }), RuleError);
});

test('cucù: mosse valide, solo a chi tocca; il mazziere cambia con il mazzo', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  assert.deepEqual(m.legal(0), [{ type: 'tengo' }, { type: 'scambio' }]);
  for (const p of [1, 2, 3]) assert.deepEqual(m.legal(p), []);
  assert.throws(() => m.act(1, { type: 'tengo' }), RuleError, 'non è il suo turno');
  assert.throws(() => m.act(0, { type: 'mazzo' }), RuleError, 'solo il mazziere cambia con il mazzo');
  m.act(0, { type: 'tengo' }); m.act(1, { type: 'tengo' }); m.act(2, { type: 'tengo' });
  assert.deepEqual(m.legal(3), [{ type: 'tengo' }, { type: 'mazzo' }]);
  assert.throws(() => game.apply(m.state(), 3, { type: 'scambio' }), RuleError, 'dopo il mazziere non c’è nessuno');
});

test('cucù: lo scambio con il vicino e il re che lo blocca («cucù»)', () => {
  let s = rigged({ cards: ['C2', 'S5', 'B10', 'D4'] });
  s = game.apply(s, 0, { type: 'scambio' });
  assert.deepEqual(s.cards, ['S5', 'C2', 'B10', 'D4'], 'scambio fatto: il vicino non può rifiutare');
  assert.equal(s.last.type, 'scambia');
  s = game.apply(s, 1, { type: 'scambio' });
  assert.deepEqual(s.cards, ['S5', 'C2', 'B10', 'D4'], 'il re blocca lo scambio');
  assert.equal(s.last.type, 'cucu');
  assert.ok(s.shown[2], 'il re si mostra');
  assert.equal(game.view(s, null).players[2].card, 'B10', 'la TV vede il re mostrato');
  assert.equal(game.view(s, null).players[1].card, null, 'non la carta di chi ha chiesto');
  assert.equal(s.turn, 2);
});

test('cucù: chi ha il re può comunque scambiare (nessuna fonte lo vieta)', () => {
  let s = rigged({ cards: ['C10', 'S5', 'B3', 'D4'] });
  s = game.apply(s, 0, { type: 'scambio' });
  assert.deepEqual(s.cards.slice(0, 2), ['S5', 'C10']);
});

test('cucù: il mazziere taglia il mazzo; se esce un re tiene la sua carta', () => {
  let s = rigged({ cards: ['C7', 'S8', 'B9', 'D1'], stock: ['C3', 'S2'] });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'mazzo']]);
  assert.equal(s.cards[3], 'C3', 'prende la carta del mazzo');
  assert.equal(s.phase, 'scoperta');
  assert.deepEqual(s.summary.losers, [3], 'il 3 è il più basso');
  let k = rigged({ cards: ['C7', 'S8', 'B9', 'D1'], stock: ['S10', 'C3'] });
  k = run(k, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'mazzo']]);
  assert.equal(k.cards[3], 'D1', 'con il re dal mazzo tiene la sua');
  assert.equal(k.cut, 'S10');
  assert.equal(game.view(k, null).cut, 'S10', 'il re pescato si vede');
  assert.deepEqual(k.summary.losers, [3]);
  assert.deepEqual(k.lives, [3, 3, 3, 2]);
});

test('cucù: la carta più bassa perde una vita, a pari merito tutti; ordine dall’asso al re', () => {
  let s = rigged({ cards: ['C1', 'S8', 'B9', 'D10'] });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(s.summary.low, 1, 'l’asso è la carta più bassa');
  assert.deepEqual(s.lives, [2, 3, 3, 3]);
  let f = rigged({ cards: ['C8', 'S9', 'B10', 'D8'] });
  f = run(f, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(f.summary.losers, [0, 3], 'i due fanti: fante sotto cavallo e re');
  assert.deepEqual(f.lives, [2, 3, 3, 2]);
  let t = rigged({ cards: ['C7', 'S6', 'B5', 'D5'] });
  t = run(t, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(t.summary.losers, [2, 3], 'parità tra semi diversi: il seme non conta');
});

test('cucù: eliminazione, chi è fuori non riceve carte, vince l’ultimo rimasto', () => {
  let s = rigged({ cards: ['C1', 'S8', 'B9', 'D10'], lives: [1, 3, 3, 1] });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(s.summary.out, [0]);
  assert.equal(s.final, false);
  s = game.apply(s, 2, { type: 'avanti' });
  assert.equal(s.dealer, 1, 'il mazzo passa al primo ancora in gioco dopo il mazziere (3 → 0 fuori → 1)');
  assert.deepEqual(s.order, [2, 3, 1]);
  assert.equal(s.cards[0], null, 'chi è fuori non ha carta');
  assert.deepEqual([...new Set(game.legal(s, 0).map((a) => a.type))], ['pronostico'], 'chi è fuori non gioca: può solo indovinare');
  // ultima mano: in due
  let e = rigged({ cards: [null, 'S2', null, 'D9'], lives: [0, 1, 0, 2], dealer: 3 });
  e = run(e, [[1, 'tengo'], [3, 'tengo']]);
  assert.ok(e.final);
  assert.deepEqual(e.summary.winners, [3]);
  assert.equal(game.status(e).over, false, 'la scoperta resta in vista fino ad «avanti»');
  e = game.apply(e, 0, { type: 'avanti' });
  const r = game.status(e);
  assert.ok(r.over);
  assert.deepEqual(r.result.winners, [3]);
  assert.equal(r.result.ranking[0], 3);
  assert.equal(r.result.draw, false);
});

test('cucù: pari all’ultima vita — si rigioca (predefinito) oppure vincono insieme', () => {
  const cards = [null, 'S2', 'C2', null];
  let s = rigged({ cards, lives: [0, 1, 1, 0], dealer: 2 });
  s = run(s, [[1, 'tengo'], [2, 'tengo']]);
  assert.ok(s.summary.replay);
  assert.deepEqual(s.lives, [0, 1, 1, 0], 'nessuno perde: si rigioca');
  assert.equal(s.final, false);
  let t = rigged({ cards, lives: [0, 1, 1, 0], dealer: 2, options: { ultimaParita: OPT.insieme } });
  t = run(t, [[1, 'tengo'], [2, 'tengo'], [0, 'avanti']]);
  const r = game.status(t).result;
  assert.deepEqual(r.winners, [1, 2]);
  assert.ok(r.draw);
});

test('cucù: varianti — mazziere con il re, asso di denari, re di denari', () => {
  // la variante agisce alla distribuzione: il re al mazziere chiude subito la mano
  const opts = resolveOptions(game, { mazziereRe: true });
  let found2 = null;
  for (let k = 1; k < 400 && !found2; k++){
    const st = game.setup({ seats: 4, options: opts, rng: createRng(seedOf(k)) });
    if (st.phase === 'scoperta') found2 = st;
  }
  assert.ok(found2, 'qualche distribuzione dà il re al mazziere');
  assert.equal(Number(found2.cards[found2.dealer].slice(1)), 10);
  assert.equal(found2.last.type, 'mazziere-re');
  assert.ok(found2.shown[found2.dealer]);
  assert.ok(found2.acts.every((a) => a == null), 'nessuno scambio');
  let a = rigged({ cards: ['D1', 'S1', 'B9', 'D9'], options: { assoDenari: true } });
  a = run(a, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(a.lives, [1, 2, 3, 3], 'l’asso di denari toglie due vite, l’altro asso una');
  let d = rigged({ cards: ['C2', 'D10', 'B9', 'S9'], lives: [3, 2, 3, 3], options: { dieciDenari: true } });
  d = run(d, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(d.lives, [2, 3, 3, 3], 'il re di denari regala una vita');
  let full = rigged({ cards: ['C2', 'D10', 'B9', 'S9'], options: { dieciDenari: true } });
  full = run(full, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(full.lives[1], 3, 'chi ha tutte le vite non ne guadagna');
  let off = rigged({ cards: ['D1', 'S1', 'B9', 'D9'] });
  off = run(off, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(off.lives, [2, 2, 3, 3], 'senza variante l’asso di denari vale come gli altri');
});

test('cucù: viste — la propria carta sì, quelle altrui solo alla scoperta; il mazziere guarda al suo turno', () => {
  for (const n of [3, 4, 5, 8, 13, 20]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 40) });
    let guard = 0;
    while (!m.status().over && guard++ < 160){
      const st = m.state();
      const open = st.phase === 'scoperta';
      for (const seat of [null, ...seatsOf(n)]){
        const v = m.view(seat);
        const json = JSON.stringify(v);
        assert.ok(!json.includes('"stock"') && !json.includes('rng'), 'mai il mazzo');
        for (const c of st.stock) if (c !== st.cut) assert.ok(!json.includes(`"${c}"`), `carta del mazzo ${c} visibile`);
        for (let p = 0; p < n; p++){
          const c = st.cards[p];
          // si mostrano solo il re e, con il ponte (di base dal 14/12/2026), il cavallo; con «Si vedono subito» (di base)
          // sono scoperti da quando arrivano in mano, anche al mazziere prima del suo turno
          if (c && st.shown[p]) assert.ok(rankOf(c) === 10 || (st.options.ponte && rankOf(c) === 9), `posto ${p}: si vede solo un re o un cavallo mostrato a quel posto`);
          if (c && !open && st.options.scoperte === SCOPERTE.subito && (rankOf(c) === 10 || rankOf(c) === 9)) assert.ok(st.shown[p], `posto ${p}: il re e il cavallo sono scoperti`);
          if (!c || open || st.shown[p]) continue;
          if (seat === p && !(p === st.dealer && st.turn !== p)) assert.equal(v.card, c, 'la propria carta');
          // la carta che hai appena dato a p (ceduta) la conoscevi già: è l'unica carta altrui che può stare nella tua vista
          else if (seat == null || c !== v.ceduta) assert.ok(!json.includes(`"${c}"`), `carta di ${p} visibile a ${seat}`);
        }
        if (open && seat == null) for (const p of st.order) assert.equal(v.players[p].card, st.cards[p], 'alla scoperta si vede tutto');
      }
      const seat = m.status().turn ?? 0;
      m.act(seat, m.legal(seat)[guard % m.legal(seat).length]);
    }
  }
});

test('cucù: partite complete casuali e con il computer, da 3 a 20 giocatori, e replay', () => {
  for (let n = 3; n <= 20; n++){
    for (const [k, mode] of [[0, 'caso'], [1, 'facile'], [2, 'normale'], [3, 'bravo']]){
      const seed = seedOf(n * 10 + k);
      const options = k === 1 ? { vite: 5, dieciDenari: true } : k === 2 ? { assoDenari: true, mazziereRe: true } : k === 3 ? { ultimaParita: OPT.insieme } : {};
      const m = createMatch(game, { seats: n, seed, options });
      const rng = createRng(seedOf(n * 10 + k + 5));
      let lifeTotal = m.state().lives.reduce((a, b) => a + b, 0);
      const result = playOut(m, (legal, seat, mm) => {
        if (mode === 'caso') return legal[rng.int(legal.length)];
        const mv = chooseMove(mm.view(seat), legal, { level: mode, rnd: rng.next });
        assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(mv)), 'il computer sceglie una mossa valida');
        const total = mm.state().lives.reduce((a, b) => a + b, 0);
        if (!options.dieciDenari) assert.ok(total <= lifeTotal, 'le vite non crescono'); lifeTotal = total;
        return mv;
      });
      assert.ok(result.winners.length >= 1);
      assert.equal(result.ranking.length, n);
      assert.equal(new Set(result.ranking).size, n);
      if (!result.draw) assert.ok(result.lives[result.winners[0]] > 0, 'il vincitore ha ancora vite');
      const again = replay(game, { seats: n, options, seed, log: m.log() });
      assert.deepEqual(again.status(), m.status(), 'il replay dà lo stesso risultato');
    }
  }
});

test('cucù: apply non modifica lo stato in ingresso; stato solo JSON; mosse sconosciute rifiutate', () => {
  const m = createMatch(game, { seats: 5, seed: SEED });
  const before = JSON.stringify(m.state());
  const after = game.apply(m.state(), 0, { type: 'scambio' });
  assert.equal(JSON.stringify(m.state()), before);
  assert.deepEqual(JSON.parse(JSON.stringify(after)), after);
  assert.throws(() => game.apply(m.state(), 0, { type: 'vola' }), RuleError);
  assert.throws(() => game.apply(m.state(), 0, { type: 'avanti' }), RuleError, 'la mano non è finita');
  assert.throws(() => m.act(0, { type: 'tengo', extra: 1 }), RuleError, 'solo mosse in forma esatta');
});

test('cucù: il computer non chiede lo scambio a chi ha mostrato il re e tiene il re', () => {
  let s = rigged({ cards: ['C2', 'S10', 'B3', 'D4'] });
  s = game.apply(s, 0, { type: 'scambio' });                 // cucù: il posto 1 mostra il re
  const v1 = game.view(s, 1);
  assert.deepEqual(chooseMove(v1, game.legal(s, 1), { level: 'normale', rnd: () => 0.5 }), { type: 'tengo' }, 'tiene il re');
  const t = rigged({ cards: ['C2', 'S10', 'B3', 'D4'] });
  t.shown[1] = true;                                          // il vicino del posto 0 ha già mostrato il re
  assert.deepEqual(chooseMove(game.view(t, 0), game.legal(t, 0), { level: 'bravo', rnd: () => 0.5 }), { type: 'tengo' });
  const low = rigged({ cards: ['C2', 'S3', 'B9', 'D4'] });
  assert.deepEqual(chooseMove(game.view(low, 0), game.legal(low, 0), { level: 'normale', rnd: () => 0.5 }), { type: 'scambio' });
  assert.equal(chooseMove(game.view(low, 1), [], {}), null);
});

test('cucù: il computer tiene la carta quando sa di essere salvo — chi gli ha appena preso la sua ne ha una più bassa (audit del 18/12/2026)', () => {
  // il posto 0 ha il 4 e lo cambia con il 2 del posto 1: ora il posto 0 tiene il 2 e il suo turno è passato, quindi il
  // posto 1, con il 4, non può avere la carta più bassa. Cambiarla di nuovo vorrebbe dire rischiare senza motivo.
  let s = rigged({ cards: ['C4', 'S2', 'B9', 'D6'] });
  s = game.apply(s, 0, { type: 'scambio' });
  assert.equal(game.view(s, 1).card, 'C4');
  assert.equal(game.view(s, 1).ceduta, 'S2');
  for (const level of ['normale', 'bravo'])
    assert.deepEqual(chooseMove(game.view(s, 1), game.legal(s, 1), { level, rnd: () => 0.5 }), { type: 'tengo' }, level);
  // il contrario: ha ricevuto una carta più bassa di quella che ha dato, e la cambia come prima
  let t = rigged({ cards: ['C2', 'S6', 'B9', 'D6'] });
  t = game.apply(t, 0, { type: 'scambio' });
  assert.equal(game.view(t, 1).ceduta, 'S6');
  for (const level of ['normale', 'bravo'])
    assert.deepEqual(chooseMove(game.view(t, 1), game.legal(t, 1), { level, rnd: () => 0.5 }), { type: 'scambio' }, level);
});

// ---------- le carte a fine mano: «Si girano da sole» (predefinita) o «Ognuno gira la sua» ----------
const OGNUNO = { girata: GIRATA.ognuno };
const tutti = (s) => seatsOf(s.n);

test('cucù: le carte a fine mano — l’opzione c’è, «Si girano da sole» di solito, e le regole non cambiano', () => {
  const o = game.options.girata;
  assert.equal(o.default, GIRATA.sole);
  assert.deepEqual(o.values, [GIRATA.sole, GIRATA.ognuno]);
  assert.equal(o.advanced, false, 'non è una regola: sta tra le scelte di base');
  assert.equal(o.names[GIRATA.sole], 'Si girano da sole');
  assert.equal(o.names[GIRATA.ognuno], 'Ognuno gira la sua');
  // predefinita: con l'ultima mossa del giro la mano si chiude come prima, senza fase in più
  let s = rigged({ cards: ['C2', 'S5', 'B9', 'D4'] });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(s.phase, 'scoperta');
  // stesso giro con «Ognuno gira la sua»: stessa mano, stesso riepilogo, stesse vite
  let o2 = rigged({ cards: ['C2', 'S5', 'B9', 'D4'], options: OGNUNO });
  o2 = run(o2, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(o2.phase, 'girata');
  o2 = run(o2, [[2, 'gira'], [0, 'gira'], [3, 'gira'], [1, 'gira']]);
  assert.equal(o2.phase, 'scoperta');
  assert.deepEqual(o2.summary, s.summary);
  assert.deepEqual(o2.lives, s.lives);
  assert.deepEqual(o2.lives, [2, 3, 3, 3]);
});

/** Le mosse senza quella che fa il tavolo da solo (daSe): è di un posto solo e nessun telefono la vede. */
const mosseViste = (s, p) => game.legal(s, p).filter((a) => !a.daSe);
test('cucù: «Ognuno gira la sua» — chi si distrae non ferma il tavolo: dopo un po’ le carte rimaste si girano da sole', () => {
  const s = run(rigged({ cards: ['C2', 'S5', 'B9', 'D4'], options: OGNUNO }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(s.phase, 'girata');
  const a = game.automatica(s);
  assert.deepEqual([a.seat, a.action, a.ms, a.conPersone], [s.dealer, { type: 'giratutte', daSe: true }, GIRA_MS, true]);
  assert.equal(game.apply(s, a.seat, a.action).phase, 'scoperta');
});

test('cucù: «Ognuno gira la sua» — la girata: ognuno la sua, una volta, nessun turno; con l’ultima si chiude la mano', () => {
  let s = rigged({ cards: ['C2', 'S5', 'B9', 'D4'], options: OGNUNO });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(s.phase, 'girata');
  assert.equal(s.summary, null, 'nessun riepilogo prima che siano girate tutte');
  assert.deepEqual(s.lives, [3, 3, 3, 3], 'nessuna vita persa');
  assert.deepEqual(game.status(s), { over: false, turn: null }, 'nella girata non c’è un turno');
  for (const p of tutti(s)) assert.deepEqual(mosseViste(s, p), [{ type: 'gira' }, { type: 'giratutte' }]);
  assert.deepEqual(game.view(s, null).daGirare, [0, 1, 2, 3], 'chi deve girare, in ordine di gioco');
  s = game.apply(s, 2, { type: 'gira' });
  assert.ok(s.girate[2]);
  assert.deepEqual(mosseViste(s, 2), [{ type: 'giratutte' }], 'girata la sua, resta solo «giratutte»');
  assert.throws(() => game.apply(s, 2, { type: 'gira' }), RuleError, 'non si gira due volte');
  assert.throws(() => game.apply(s, 1, { type: 'tengo' }), RuleError, 'nella girata non si tiene');
  assert.throws(() => game.apply(s, 1, { type: 'avanti' }), RuleError, 'la mano non è finita');
  assert.equal(game.view(s, null).players[2].card, 'B9', 'la carta girata si vede sulla TV');
  assert.deepEqual(game.view(s, 0).daGirare, [0, 1, 3]);
  s = run(s, [[0, 'gira'], [1, 'gira']]);
  assert.equal(s.phase, 'girata');
  s = game.apply(s, 3, { type: 'gira' });
  assert.equal(s.phase, 'scoperta', 'girata l’ultima, la mano si chiude');
  assert.deepEqual(s.summary.losers, [0]);
  assert.deepEqual(game.legal(s, 1), [{ type: 'avanti' }]);
  // fuori dalla girata le due mosse non ci sono
  const g = rigged({ cards: ['C2', 'S5', 'B9', 'D4'], options: OGNUNO });
  assert.throws(() => game.apply(g, 0, { type: 'gira' }), RuleError, 'nel giro non si gira');
  assert.throws(() => game.apply(s, 0, { type: 'giratutte' }), RuleError, 'alla scoperta non si scopre');
  assert.ok(!game.legal(g, 0).some((a) => a.type === 'gira' || a.type === 'giratutte'));
});

test('cucù: «Ognuno gira la sua» — «giratutte» gira tutte quelle rimaste (per chi non c’è), da qualunque posto', () => {
  let s = rigged({ cards: ['C2', 'S5', 'B9', 'D4'], options: OGNUNO });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo'], [1, 'gira']]);
  const t = game.apply(s, 1, { type: 'giratutte' });
  assert.equal(t.phase, 'scoperta');
  assert.deepEqual(t.girate, [true, true, true, true]);
  assert.deepEqual(t.summary.losers, [0]);
  // anche chi è fuori dalla partita (il tavolo la lascia a chi fa le mosse di servizio)
  let f = rigged({ cards: [null, 'S5', 'B9', 'D4'], lives: [0, 3, 3, 3], options: OGNUNO });
  f = run(f, [[1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(mosseViste(f, 0), [{ type: 'giratutte' }], 'chi è fuori non ha carta da girare');
  assert.throws(() => game.apply(f, 0, { type: 'gira' }), RuleError);
  assert.equal(game.apply(f, 0, { type: 'giratutte' }).phase, 'scoperta');
});

test('cucù: «Ognuno gira la sua» — le carte già mostrate contano come girate: re del cucù, re del mazziere; il re pescato non è di nessuno', () => {
  // cucù: il posto 1 mostra il re
  let s = rigged({ cards: ['C2', 'S10', 'B9', 'D4'], options: OGNUNO });
  s = run(s, [[0, 'scambio'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(s.phase, 'girata');
  assert.deepEqual(game.view(s, null).daGirare, [0, 2, 3], 'il re mostrato non si gira');
  assert.deepEqual(mosseViste(s, 1), [{ type: 'giratutte' }]);
  assert.throws(() => game.apply(s, 1, { type: 'gira' }), RuleError);
  s = run(s, [[0, 'gira'], [2, 'gira'], [3, 'gira']]);
  assert.equal(s.phase, 'scoperta');
  // due re mostrati su tre: gira solo il posto 0; se fossero tutte già scoperte la mano si chiuderebbe subito
  const k = rigged({ seats: 3, cards: ['C2', 'S10', 'B10'], options: OGNUNO });
  k.shown = [false, true, true];
  const kk = run(k, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo']]);
  assert.equal(kk.phase, 'girata', 'il posto 0 deve ancora girare');
  assert.deepEqual(game.view(kk, null).daGirare, [0]);
  assert.equal(game.apply(kk, 0, { type: 'gira' }).phase, 'scoperta');
  const z = rigged({ seats: 3, cards: ['C10', 'S10', 'B10'], options: OGNUNO });
  z.shown = [true, true, true];
  assert.equal(run(z, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo']]).phase, 'scoperta', 'niente da girare: niente girata');
  // il re pescato dal mazziere resta scoperto com'è; il mazziere gira la sua carta
  let c = rigged({ cards: ['C7', 'S8', 'B9', 'D1'], stock: ['S10', 'C3'], options: OGNUNO });
  c = run(c, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'mazzo']]);
  assert.equal(c.phase, 'girata');
  assert.equal(game.view(c, null).cut, 'S10');
  assert.ok(game.view(c, null).daGirare.includes(3), 'il mazziere deve girare la sua');
  assert.equal(game.view(c, null).players[3].card, null, 'la carta del mazziere resta coperta');
  // mazziereRe: il re del mazziere si mostra alla distribuzione e conta come girato; gli altri girano le loro
  const opts = resolveOptions(game, { mazziereRe: true, ...OGNUNO });
  let st = null;
  for (let k2 = 1; k2 < 400 && !st; k2++){ const x = game.setup({ seats: 4, options: opts, rng: createRng(seedOf(k2)) }); if (x.last?.type === 'mazziere-re') st = x; }
  assert.ok(st, 'qualche distribuzione dà il re al mazziere');
  assert.equal(st.phase, 'girata');
  assert.ok(!game.view(st, null).daGirare.includes(st.dealer));
  assert.equal(game.view(st, null).players[st.dealer].card, st.cards[st.dealer], 'il re del mazziere si vede');
  assert.deepEqual(mosseViste(st, st.dealer), [{ type: 'giratutte' }]);
  for (const p of st.order.filter((x) => x !== st.dealer)) st = game.apply(st, p, { type: 'gira' });
  assert.equal(st.phase, 'scoperta');
  assert.equal(st.last.type, 'mazziere-re');
});

test('cucù: «Ognuno gira la sua» — ultima mano e pari all’ultima vita (si rigioca) si chiudono come sempre', () => {
  let e = rigged({ cards: [null, 'S2', null, 'D9'], lives: [0, 1, 0, 2], dealer: 3, options: OGNUNO });
  e = run(e, [[1, 'tengo'], [3, 'tengo']]);
  assert.equal(e.phase, 'girata');
  assert.equal(e.final, false);
  e = run(e, [[3, 'gira'], [1, 'gira']]);
  assert.ok(e.final);
  assert.deepEqual(e.summary.winners, [3]);
  e = game.apply(e, 0, { type: 'avanti' });
  assert.deepEqual(game.status(e).result.winners, [3]);
  let r = rigged({ cards: [null, 'S2', 'C2', null], lives: [0, 1, 1, 0], dealer: 2, options: OGNUNO });
  r = run(r, [[1, 'tengo'], [2, 'tengo'], [2, 'gira'], [1, 'gira']]);
  assert.ok(r.summary.replay, 'si rigioca');
  assert.deepEqual(r.lives, [0, 1, 1, 0]);
  r = game.apply(r, 0, { type: 'avanti' });
  assert.equal(r.phase, 'giro', 'la mano si ridà');
  assert.deepEqual(r.girate, [false, false, false, false], 'nella mano nuova nessuna carta è girata');
  let t = rigged({ cards: [null, 'S2', 'C2', null], lives: [0, 1, 1, 0], dealer: 2, options: { ...OGNUNO, ultimaParita: OPT.insieme } });
  t = run(t, [[1, 'tengo'], [2, 'tengo'], [1, 'giratutte'], [0, 'avanti']]);
  assert.deepEqual(game.status(t).result.winners, [1, 2]);
});

test('cucù: «Ognuno gira la sua» — viste: una carta non girata non la vede nessun altro, né la TV né gli altri telefoni', () => {
  for (const n of [3, 4, 7, 12, 20]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 70), options: OGNUNO });
    const rng = createRng(seedOf(n + 71));
    let guard = 0, girate = 0;
    while (!m.status().over && guard++ < 4000){
      const st = m.state();
      if (st.phase === 'girata'){
        girate++;
        for (const seat of [null, ...seatsOf(n)]){
          const v = m.view(seat), json = JSON.stringify(v);
          assert.ok(!json.includes('"stock"') && !json.includes('rng') && !json.includes('girate'), 'mai il mazzo né lo stato interno');
          for (const p of st.order){
            const c = st.cards[p];
            if (st.shown[p]) assert.ok(rankOf(c) === 10 || (st.options.ponte && rankOf(c) === 9), `posto ${p}: mostrata vuol dire un re (o un cavallo, con il ponte) mostrato a quel posto`);
            if (st.shown[p] || st.girate[p]) assert.equal(v.players[p].card, c, 'girata (o mostrata): la vede tutto il tavolo');
            else if (seat === p) assert.equal(v.card, c, 'la propria carta, anche se non è girata');
            else assert.ok(!json.includes(`"${c}"`), `carta non girata di ${p} visibile a ${seat}`);
          }
        }
      }
      const chi = seatsOf(n).filter((p) => m.legal(p).length);
      const seat = m.status().turn ?? chi[rng.int(chi.length)];
      const legal = m.legal(seat);
      // nella girata «giratutte» di rado, così si vedono tante viste a metà
      const scelte = st.phase === 'girata' && legal.some((a) => a.type === 'gira') && rng.next() < 0.9 ? legal.filter((a) => a.type === 'gira') : legal;
      m.act(seat, scelte[rng.int(scelte.length)]);
    }
    assert.ok(girate > 3, `in ${n}: viste della girata provate ${girate}`);
  }
});

test('cucù: «Ognuno gira la sua» — partite intere a caso e con il computer, da 3 a 20, e replay', () => {
  for (const n of [3, 5, 9, 14, 20]){
    for (const [k, mode] of [[0, 'caso'], [1, 'normale'], [2, 'bravo']]){
      const seed = seedOf(n * 13 + k);
      const options = { ...OGNUNO, ...(k === 2 ? { mazziereRe: true, assoDenari: true } : {}) };
      const m = createMatch(game, { seats: n, seed, options });
      const rng = createRng(seedOf(n * 13 + k + 3));
      let fasi = 0;
      const result = playOut(m, (legal, seat, mm) => {
        if (mm.state().phase === 'girata') fasi++;
        if (mode === 'caso') return legal[rng.int(legal.length)];
        // il computer al tavolo non vede «giratutte» (table.js la lascia a chi fa le mosse di servizio)
        const mie = legal.filter((a) => a.type !== 'giratutte');
        const mv = chooseMove(mm.view(seat), mie.length ? mie : legal, { level: mode, rnd: rng.next });
        assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(mv)), 'il computer sceglie una mossa valida');
        if (mie.length === 1 && mie[0].type === 'gira') assert.deepEqual(mv, { type: 'gira' }, 'il computer gira la sua');
        return mv;
      });
      assert.ok(fasi > 0, 'la girata c’è stata');
      assert.equal(result.ranking.length, n);
      const again = replay(game, { seats: n, options, seed, log: m.log() });
      assert.deepEqual(again.status(), m.status(), 'il replay dà lo stesso risultato');
    }
  }
});

// ---------- interfaccia ----------
const membersOf = (n) => seatsOf(n).map((seat) => ({ id: `g${seat}`, name: seat === 1 ? '<b>Pino' : `Gioc ${seat}`, seat, bot: null }));
const stFor = (m, seat) => ({ table: { members: membersOf(m.seats), options: m.options, game: 'cucu' }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });

test('cucù: interfaccia — TV senza carte coperte, telefono con la propria, pulsanti e azioni', () => {
  const m = createMatch(game, { seats: 6, seed: SEED });
  const st = m.state();
  const tv = ui.table(stFor(m, null));
  // il re e il cavallo sono scoperti dalla distribuzione (regole della casa, G23): la TV li disegna, le altre no
  st.cards.forEach((c, p) => assert.equal(tv.includes(`data-card="${c}"`), st.shown[p], st.shown[p] ? `la TV disegna la carta scoperta di ${p}` : 'la TV non disegna carte coperte'));
  assert.ok(st.shown.some(Boolean), 'in questa mano c’è un re o un cavallo scoperto');
  assert.ok(tv.includes('&lt;b&gt;Pino') && !tv.includes('<b>Pino'), 'i nomi sono protetti');
  assert.ok(!/soldi|scommess|vincit/i.test(tv));
  assert.ok(ui.hand(stFor(m, 2)).includes(`data-card="${st.cards[2]}"`), 'il telefono mostra la propria carta');
  assert.equal(ui.hand(stFor(m, 5)).includes(`data-card="${st.cards[5]}"`), st.shown[5], 'il mazziere non la vede ancora, se non è scoperta');
  const h0 = ui.hand(stFor(m, 0));
  // dall'11/12/2026 (richiesta dell'utente): due pulsanti chiari, «Sto» e «Cambio», con una riga che dice con chi si
  // cambia e la riga del giro (da chi ricevi, a chi dai). La carta si tocca e si trascina ancora (10 §4).
  assert.ok(h0.includes(`data-play="${st.cards[0]}"`), 'la propria carta si tocca e si trascina');
  assert.match(h0, /data-act="tengo">Sto</);
  assert.match(h0, /data-act="scambio">Cambio</);
  assert.match(h0, /Cambio<small>con &lt;b&gt;Pino/, 'il pulsante dice con chi');
  assert.ok(!/data-act="(tengo|scambio|mazzo)"/.test(ui.hand(stFor(m, 1))), 'chi non è di turno non ha pulsanti');
  assert.match(ui.table(stFor(m, 0)), /data-drop="posto:1"/, 'il posto del vicino è il punto d\'arrivo dello scambio');
  assert.deepEqual(ui.act(stFor(m, 0), 'scambio'), { type: 'scambio' });
  assert.equal(ui.act(stFor(m, 1), 'scambio'), null, 'non è il suo turno');
  assert.equal(ui.act(stFor(m, 0), 'mazzo'), null);
  assert.deepEqual(ui.tap(), { sel: null });
  assert.deepEqual(ui.frames(null, stFor(m, null)).map((f) => f.ms), [0]);
  for (const p of [0, 1, 2, 3, 4]) m.act(p, { type: 'tengo' });
  assert.match(ui.hand(stFor(m, 5)), /data-act="mazzo"/);
  assert.match(ui.hand(stFor(m, 5)), /data-act="tengo">Sto</);
  assert.match(ui.hand(stFor(m, 5)), /data-act="mazzo" aria-label="Pesco dal mazzo">Pesco</, 'il mazziere ha «Sto» e «Pesco»');
  assert.ok(ui.hand(stFor(m, 5)).includes(`data-card="${st.cards[5]}"`), 'al suo turno il mazziere vede la carta');
  m.act(5, { type: 'tengo' });
  const open = ui.table(stFor(m, null));
  for (const c of st.cards) assert.ok(open.includes(`data-card="${c}"`), 'alla scoperta la TV mostra tutte le carte');
  assert.match(ui.hand(stFor(m, 3)), /data-act="avanti"/);
  assert.match(ui.hand(stFor(m, 3)), /La carta più bassa è .+: ce l’(ha|hai|hanno|avete) /, 'a fine mano il telefono dice chi ha la più bassa');
  assert.deepEqual(ui.act(stFor(m, 3), 'avanti'), { type: 'avanti' });
});

test('cucù: interfaccia — tutte le fasi con ogni numero di giocatori, fino al risultato', () => {
  assert.deepEqual([3, 4, 6, 8, 10, 13, 15, 20].map(misuraDi), [4, 4, 6, 9, 13, 13, 16, 20]);
  for (const n of [3, 7, 12, 20]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 99), options: { vite: 3 } });
    let guard = 0;
    while (!m.status().over && guard++ < 3000){
      for (const seat of [null, ...seatsOf(n)]){
        const st = stFor(m, seat);
        const html = ui.table(st) + ui.hand(st);
        assert.ok(!html.includes('undefined') && !html.includes('NaN'), html.slice(0, 200));
        for (const a of st.legal.filter((x) => !x.daSe)) assert.deepEqual(ui.act(st, a.type === 'pronostico' ? `pronostico:${a.a}` : a.type), a, 'ogni mossa valida ha il suo pulsante');
      }
      const seat = m.status().turn ?? 0;
      const legal = m.legal(seat);
      m.act(seat, chooseMove(m.view(seat), legal, { level: 'normale', rnd: () => 0.3 }));
    }
    assert.ok(m.status().over);
    for (const seat of [null, 0]){
      const res = ui.result(stFor(m, seat));
      assert.match(res, /fine-titolo/);
      assert.ok(!res.includes('undefined'));
    }
  }
});

// ---------- interfaccia: le carte a fine mano ----------
/** Una partita a «Ognuno gira la sua» portata alla girata (tutti tengono la carta). */
function allaGirata(n = 4, seed = SEED){
  const m = createMatch(game, { seats: n, seed, options: { ...CLASSICHE, ...OGNUNO } });
  while (m.state().phase === 'giro') m.act(m.status().turn, { type: 'tengo' });
  return m;
}
/** Come stFor, ma con le mosse che il tavolo lascia al posto: «giratutte» solo a chi fa le mosse di servizio. */
const alTavolo = (m, seat, servizio = 0) => { const st = stFor(m, seat); if (seat != null && seat !== servizio) st.legal = st.legal.filter((a) => a.type !== 'giratutte'); return st; };

test('cucù: interfaccia — la girata: la tua carta si tocca o va sul tavolo, «Gira tutte» per chi fa le mosse di servizio', () => {
  const m = allaGirata(4);
  assert.equal(m.state().phase, 'girata');
  const card1 = m.state().cards[1];
  const st1 = alTavolo(m, 1);
  const h1 = ui.hand(st1);
  assert.ok(h1.includes(`data-play="${card1}"`), 'la tua carta si tocca e si trascina');
  assert.match(h1, /class="momento tocca"[^>]*><span class="nastro">Gira la tua carta</, 'il nastro: tocca a te');
  assert.ok(!h1.includes('data-act="giratutte"'), '«Gira tutte» non è per tutti');
  assert.match(ui.table(st1), /^<div class="cu [^"]*" data-drop="tavolo">/, 'il tavolo è il punto d’arrivo');
  assert.deepEqual(ui.bersagli(st1, [card1]), ['tavolo']);
  assert.deepEqual(ui.lascia(st1, [card1], 'tavolo', null), { action: { type: 'gira' }, sel: null });
  assert.equal(ui.lascia(st1, [card1], 'posto:2', null), null, 'altrove torna in mano');
  assert.deepEqual(ui.tap(st1, card1, null), { sel: card1 }, '«Due tocchi» (in node): il primo la alza');
  assert.match(ui.hand(st1, card1), /Tocca ancora per girarla/);
  assert.deepEqual(ui.tap(st1, card1, card1), { action: { type: 'gira' }, sel: null });
  assert.deepEqual(ui.act(st1, 'gira'), { type: 'gira' });
  assert.equal(ui.keep(st1, card1), card1);
  // chi fa le mosse di servizio ha anche «Gira tutte»
  const st0 = alTavolo(m, 0);
  assert.match(ui.hand(st0), /data-act="giratutte"[^>]*>Gira tutte</);
  assert.deepEqual(ui.act(st0, 'giratutte'), { type: 'giratutte' });
  // la TV: le carte coperte non ci sono, chi deve girare ha la sua targhetta e l'anello
  const tv = ui.table(alTavolo(m, null));
  for (const c of m.state().cards) assert.ok(!tv.includes(`data-card="${c}"`), 'nessuna carta prima di girarla');
  assert.equal((tv.match(/Da girare/g) || []).length, 4);
  assert.match(ui.moment(alTavolo(m, null)), /^Ognuno gira la sua <small>.*4<\/b> <span class="conta-parola">da girare/);
  // girano in tre: la TV dice a chi tocca; la carta girata si vede
  m.act(1, { type: 'gira' }); m.act(0, { type: 'gira' }); m.act(3, { type: 'gira' });
  const tv2 = ui.table(alTavolo(m, null));
  for (const p of [0, 1, 3]) assert.ok(tv2.includes(`data-card="${m.state().cards[p]}"`), `la carta girata di ${p} si vede`);
  assert.ok(!tv2.includes(`data-card="${m.state().cards[2]}"`), 'quella del posto 2 no');
  assert.match(ui.moment(alTavolo(m, null)), /Tocca a Gioc 2/);
  // chi ha girato aspetta: niente carta da toccare, il momento dice chi manca
  const h1b = ui.hand(alTavolo(m, 1));
  assert.ok(!h1b.includes('data-play'), 'girata: la carta non si tocca più');
  assert.match(h1b, /Tocca a Gioc 2/);
  assert.deepEqual(ui.bersagli(alTavolo(m, 1), [card1]), []);
  m.act(2, { type: 'gira' });
  assert.equal(m.state().phase, 'scoperta');
  assert.match(ui.hand(alTavolo(m, 0)), /data-act="avanti"/, 'poi «Prossima mano» come sempre');
  for (const seat of [null, 0, 1, 2, 3]){ const st = alTavolo(m, seat); const html = ui.table(st) + ui.hand(st); assert.ok(!/undefined|NaN/.test(html)); }
});

test('cucù: interfaccia — non applica la regola: disegna solo le mosse che il tavolo dà', () => {
  const m = allaGirata(4);
  const card1 = m.state().cards[1];
  // la vista è quella della girata, ma il tavolo non dà «gira»: la carta non si tocca e non va da nessuna parte
  const senza = { ...stFor(m, 1), legal: [] };
  assert.ok(!ui.hand(senza).includes('data-play'));
  assert.ok(!ui.table(senza).includes('data-drop="tavolo"'));
  assert.deepEqual(ui.bersagli(senza, [card1]), []);
  assert.deepEqual(ui.tap(senza, card1, null), { sel: null });
  assert.equal(ui.act(senza, 'gira'), null);
  assert.ok(!ui.hand(senza).includes('data-act="giratutte"'), 'senza «giratutte» tra le mosse, niente «Gira tutte»');
  // il tavolo dà «giratutte» anche a chi ha già girato: il pulsante c'è perché c'è la mossa
  const solo = { ...stFor(m, 1), legal: [{ type: 'giratutte' }] };
  assert.match(ui.hand(solo), /data-act="giratutte"/);
  assert.ok(!ui.hand(solo).includes('data-play'));
  // nel giro, «gira» tra le mosse non cambia niente a chi non ha la vista della girata: decide la vista del tavolo
  const g = createMatch(game, { seats: 4, seed: SEED, options: OGNUNO });
  assert.ok(!ui.hand(stFor(g, 1)).includes('data-play'), 'fuori turno nel giro: niente carta da toccare');
});

/** Le carte che ogni fotogramma scopre, in ordine: i posti che si vedono in più rispetto al fotogramma prima. */
const viste = (st) => new Set(st.view.players.map((p, i) => (p.card ? i : -1)).filter((i) => i >= 0));
test('cucù: le carte si scoprono una alla volta in ordine di gioco, con gli stessi tempi su ogni schermo, entro 5 s anche in 20', () => {
  conIlGiro(() => {
    for (const n of [3, 4, 8, 20]){
      const m = createMatch(game, { seats: n, seed: seedOf(n + 5) });
      while (m.state().phase === 'giro' && m.status().turn !== m.state().dealer) m.act(m.status().turn, { type: 'tengo' });
      const prima = [null, 0].map((x) => stFor(m, x));
      m.act(m.state().dealer, { type: 'tengo' });
      const dopo = [null, 0].map((x) => stFor(m, x)), v = dopo[0].view;
      const daScoprire = v.order.filter((p) => !v.players[p].shown);
      assert.deepEqual(siScoprono(prima[0], dopo[0]), daScoprire, 'in ordine di gioco, senza i re già mostrati');
      const [tv, tel] = [0, 1].map((k) => ui.frames(prima[k], dopo[k]));
      assert.deepEqual(tv.map((f) => f.ms), tel.map((f) => f.ms), 'TV e telefono vanno insieme');
      assert.equal(tv.length, daScoprire.length + 1, 'un fotogramma per carta, poi il riepilogo');
      const tot = tv.reduce((a, f) => a + f.ms, 0);
      assert.equal(tot, scopertaMs(daScoprire.length), 'il tavolo aspetta lo stesso tempo');
      assert.ok(tot <= 5000, `in ${n} finito entro 5 s (${tot} ms)`);
      let gia = viste(prima[0]);
      for (const [k, p] of daScoprire.entries()){
        const ora = viste(tv[k].state);
        assert.deepEqual([...ora].filter((x) => !gia.has(x)), [p], 'una carta per volta');
        assert.equal(tv[k].state.view.summary, null, 'chi perde non si dice prima dell’ultima carta');
        assert.ok(!/cu-perde|−1 vita|cu-rischio-perde/.test(ui.table(tv[k].state)));
        gia = ora;
      }
      assert.ok(tv[tv.length - 1].state.view.summary);
    }
  });
  // con meno movimento (il token vale 0, come in node): un solo fotogramma, tutto subito
  const m = createMatch(game, { seats: 3, seed: SEED });
  while (m.state().phase === 'giro' && m.status().turn !== m.state().dealer) m.act(m.status().turn, { type: 'tengo' });
  const prima = stFor(m, null);
  m.act(m.state().dealer, { type: 'tengo' });
  assert.deepEqual(ui.frames(prima, stFor(m, null)).map((f) => f.ms), [0]);
});

test('cucù: «chi rischia» è sempre la carta più bassa tra quelle già scoperte', () => {
  conIlGiro(() => {
    const prima = run(rigged({ cards: ['C7', 'S4', 'B4', 'D2'], options: CLASSICHE }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo']]);
    assert.equal(chiRischia(game.view(prima, null)), null, 'durante il giro non rischia nessuno');
    const fr = ui.frames(stDi(prima), stDi(run(prima, [[3, 'tengo']])));
    assert.deepEqual(fr.map((f) => chiRischia(f.state.view)), [{ basso: 7, chi: [0] }, { basso: 4, chi: [1] }, { basso: 4, chi: [1, 2] }, { basso: 2, chi: [3] }, { basso: 2, chi: [3] }]);
    assert.match(ui.table(fr[2].state), /cu-rischio/);
    assert.match(ui.table(fr[4].state), /cu-rischio-perde/, 'con il riepilogo chi rischiava perde la vita');
  });
});

test('cucù: la scoperta nella pagina — le vite di prima finché non è finita, il dorso dietro la faccia, le chiavi che non cambiano', () => {
  conIlGiro(() => {
    const m = createMatch(game, { seats: 4, seed: SEED, options: CLASSICHE });
    for (const p of [0, 1, 2]) m.act(p, { type: 'tengo' });
    const prima = stFor(m, null);
    m.act(3, { type: 'tengo' });
    const dopo = stFor(m, null);
    const fr = ui.frames(prima, dopo), giro = fr[3], fine = fr[4];
    assert.deepEqual(giro.state.legal, [], 'mentre si scopre niente «Prossima mano»');
    const vite = (st) => st.view.players.map((p) => p.lives);
    assert.notDeepEqual(vite(dopo), vite(prima), 'la mano toglie una vita');
    assert.deepEqual(vite(giro.state), vite(prima), 'le vite di prima');
    assert.deepEqual(giro.state.view.lives, prima.view.lives);
    assert.ok(giro.state.view.players.every((p) => !p.out), 'nessuno è già fuori');
    assert.deepEqual(fine.state, dopo);
    const html = ui.table(giro.state);
    for (const p of [0, 1, 2, 3]) assert.ok(html.includes(`data-k="cu-gira-1-${p}"`) && ui.table(fine.state).includes(`data-k="cu-gira-1-${p}"`), `posto ${p}: la stessa chiave, il giro non riparte`);
    assert.ok(html.includes('cu-gira-dorso'), 'dietro la faccia c’è il dorso');
    assert.match(ui.moment(giro.state), /Chi ha la carta più bassa\?/);
    // un aggiornamento dopo (lo stesso stato): niente di nuovo da scoprire
    assert.equal(ui.frames(fine.state, stFor(m, null)).length, 1);
    // sul telefono: «Sei salvo» appena esce una carta più bassa della tua, mai prima
    const s = run(rigged({ cards: ['C7', 'S4', 'B9', 'D2'], options: CLASSICHE }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo']]);
    const tel = ui.frames(stDi(s, 0), stDi(run(s, [[3, 'tengo']]), 0)).map((f) => ui.hand(f.state));
    assert.match(tel[0], /Sei a rischio!/);
    assert.match(tel[1], /Sei salvo/);
    // «Ognuno gira la sua»: ogni carta girata si vede da sola; «Gira tutte» scopre le altre in ordine
    const o = allaGirata(4);
    let prev = stFor(o, null);
    o.act(2, { type: 'gira' });
    let f = ui.frames(prev, stFor(o, null));
    assert.equal(f.length, 1);
    prev = f[0].state;
    o.act(0, { type: 'giratutte' });
    f = ui.frames(prev, stFor(o, null));
    assert.equal(f.length, 4, 'le tre rimaste, poi il riepilogo');
    // l'ultima mano: chi vince arriva dopo l'ultima carta, come nelle altre mani
    const u = createMatch(game, { seats: 3, seed: SEED });
    let ultima = null;
    for (let k = 0; k < 200 && !ultima; k++){
      const p0 = stFor(u, null);
      u.act(u.status().turn ?? 0, u.state().phase === 'scoperta' ? { type: 'avanti' } : { type: 'tengo' });
      if (u.view(null).final) ultima = [p0, stFor(u, null)];
    }
    assert.ok(ultima, 'la partita arriva all’ultima mano');
    const fu = ui.frames(...ultima);
    for (const x of fu.slice(0, -1)){
      assert.equal(x.state.view.final, false);
      assert.ok(!/Vince|Vincono/.test(ui.table(x.state)), 'chi vince non si vede prima');
      assert.deepEqual(vite(x.state), vite(ultima[0]));
    }
    assert.match(ui.table(fu[fu.length - 1].state), /Vince|Vincono/);
  });
});

/** Lo stato al tavolo di uno stato preparato (rigged): la TV o il telefono di un posto. */
const stDi = (s, seat = null) => ({ table: { members: membersOf(s.n), options: s.options, game: 'cucu' }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: game.view(s, seat), legal: seat == null ? [] : game.legal(s, seat) });

test('cucù: il re mostrato che passa al vicino va coperto, e la carta ricevuta resta coperta per la TV e gli altri telefoni', () => {
  for (const options of [{}, OGNUNO]){
    let s = rigged({ cards: ['C2', 'S10', 'B4', 'D7'], options });
    s = run(s, [[0, 'scambio']]);
    assert.equal(s.last.type, 'cucu');
    assert.equal(game.view(s, null).players[1].card, 'S10', 'il re del «cucù» si vede');
    // il posto 1 scambia il re mostrato con il vicino (si può: è solo una mossa sciocca)
    s = run(s, [[1, 'scambio']]);
    assert.deepEqual(s.cards, ['C2', 'B4', 'S10', 'D7']);
    assert.deepEqual(s.shown, [false, false, false, false], 'nessuna carta è mostrata al posto dove sta');
    for (const seat of [null, 0, 2, 3]){
      const v = game.view(s, seat), json = JSON.stringify(v);
      assert.equal(v.players[1].card, null, `la carta ricevuta dal posto 1 non la vede ${seat}`);
      if (seat === 2) assert.equal(v.ceduta, 'B4', 'il posto 2 sa che cosa ha appena dato');
      else assert.ok(!json.includes('"B4"'), `B4 nella vista di ${seat}`);
      if (seat !== 2) assert.ok(!json.includes('"S10"'), `il re passato coperto nella vista di ${seat}`);
    }
    assert.equal(game.view(s, 1).card, 'B4', 'il posto 1 vede la sua carta');
    assert.equal(game.view(s, 2).card, 'S10', 'chi riceve il re lo vede');
    assert.equal(ui.table(stDi(s)).includes('Cucù!'), false, 'il segno del «cucù» non resta sulla carta nuova');
    const prima = run(s, [[2, 'tengo']]);
    s = run(prima, [[3, 'tengo']]);
    if (options.girata){
      assert.equal(s.phase, 'girata');
      assert.deepEqual(game.view(s, null).daGirare, [0, 1, 2, 3], 'si girano tutte, anche quella del posto 1');
      assert.deepEqual(game.legal(s, 1), [{ type: 'gira' }, { type: 'giratutte' }]);
      for (const seat of [null, 0, 2, 3]) assert.equal(game.view(s, seat).players[1].card, null);
      s = game.apply(s, 1, { type: 'gira' });
      assert.equal(game.view(s, null).players[1].card, 'B4', 'girata, la vede tutto il tavolo');
    } else {
      assert.equal(s.phase, 'scoperta');
      // «Si girano da sole»: la carta del posto 1 fa il suo giro con le altre
      assert.deepEqual(siScoprono(stDi(prima), stDi(s)), [0, 1, 2, 3]);
    }
  }
  // il mazziere che ha mostrato il re e cambia con il mazzo: la carta nuova resta coperta
  let d = rigged({ cards: ['C2', 'S5', 'B4', 'D10'], stock: ['C3', 'S6'], options: OGNUNO });
  d = run(d, [[0, 'tengo'], [1, 'tengo'], [2, 'scambio']]);
  assert.equal(d.last.type, 'cucu');
  assert.ok(d.shown[3]);
  d = game.apply(d, 3, { type: 'mazzo' });
  assert.equal(d.cards[3], 'C3');
  assert.equal(d.shown[3], false);
  assert.equal(d.phase, 'girata');
  for (const seat of [null, 0, 1, 2]) assert.ok(!JSON.stringify(game.view(d, seat)).includes('"C3"'), `C3 nella vista di ${seat}`);
  assert.ok(game.view(d, null).daGirare.includes(3), 'il mazziere gira la sua');
});

test('cucù: il riepilogo porta le vite di prima della mano (summary.before), in tutte e due le scelte', () => {
  for (const options of [{}, OGNUNO]){
    let s = rigged({ cards: ['C2', 'S5', 'B9', 'D4'], lives: [2, 3, 1, 3], options });
    s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
    if (s.phase === 'girata') s = game.apply(s, 0, { type: 'giratutte' });
    assert.deepEqual(s.summary.before, [2, 3, 1, 3]);
    assert.deepEqual(s.lives, [1, 3, 1, 3]);
    assert.deepEqual(game.view(s, 2).summary.before, [2, 3, 1, 3], 'le vite di prima le vede tutto il tavolo');
  }
});

test('cucù: il giro dopo «Ancora» — la mano nuova che si chiude subito mostra le sue vite di prima, non la fine della partita vecchia', () => {
  globalThis.getComputedStyle = () => ({ getPropertyValue: (k) => (k === '--dur-3' ? '400ms' : '') });
  globalThis.document = { documentElement: {} };
  try {
    const options = { mazziereRe: true };
    // la partita vecchia finisce: qualcuno è fuori
    const vecchia = createMatch(game, { seats: 4, seed: SEED, options });
    playOut(vecchia, (legal) => legal.find((a) => a.type === 'avanti') || legal.find((a) => a.type === 'tengo') || legal[0]);
    const fine = stFor(vecchia, null);
    assert.equal(fine.view.phase, 'over');
    assert.ok(fine.view.players.some((p) => p.out), 'nella partita vecchia c’è chi è fuori');
    // la partita nuova: alla prima distribuzione il mazziere ha il re, la mano si chiude subito
    let nuova = null;
    for (let k = 1; k < 400 && !nuova; k++){ const x = createMatch(game, { seats: 4, seed: seedOf(k + 500), options }); if (x.state().phase === 'scoperta') nuova = x; }
    assert.ok(nuova, 'qualche distribuzione dà il re al mazziere');
    const dopo = stFor(nuova, null);
    assert.equal(dopo.view.hand, 1);
    for (const st of [fine, { ...fine, me: { seat: 0, id: 'g0' }, view: vecchia.view(0) }]){
      const next = st.me ? stFor(nuova, 0) : dopo;
      const fr = ui.frames(st, next);
      assert.ok(fr.length > 1, 'prima le carte, poi il riepilogo');
      const giro = fr[0].state.view;
      assert.deepEqual(giro.players.map((p) => p.lives), [3, 3, 3, 3], 'le vite di prima della mano nuova');
      assert.deepEqual(giro.lives, [3, 3, 3, 3]);
      assert.deepEqual(giro.lives, next.view.summary.before);
      assert.ok(giro.players.every((p) => !p.out), 'nessuno è fuori nella partita nuova');
      assert.ok(!/Fuori/.test(ui.table(fr[0].state)), 'niente «Fuori» della partita vecchia');
      assert.deepEqual(fr[fr.length - 1].state.view.lives, next.view.lives, 'con il riepilogo le vite dopo la mano');
    }
  } finally { delete globalThis.getComputedStyle; delete globalThis.document; }
});

// Variante `ponte` (saltacavallo; varianti-regionali.md §2.9 e §4.1 n. 10; Wikipedia, pagat Campli): il cavallo di chi
// riceve la richiesta si mostra e lo scambio passa al giocatore dopo; il cavallo del mazziere manda al mazzo.
const PONTE = { ponte: true };
test('cucù ponte: di base il cavallo salta (G23, 14/12/2026); senza ponte (Wikipedia) si scambia come le altre carte', () => {
  assert.equal(game.options.ponte.default, true);
  let s = rigged({ cards: ['C2', 'S9', 'B5', 'D6'] });
  s = run(s, [[0, 'scambio']]);
  assert.deepEqual(s.cards, ['S9', 'C2', 'B5', 'D6']);
  assert.equal(s.last.type, 'scambia');
});

test('cucù ponte: il cavallo salta lo scambio, due cavalli saltano due volte (Wikipedia), il re dopo il cavallo dice cucù', () => {
  // 0 chiede a 1, che ha il cavallo: scambia con 2
  let s = run(rigged({ cards: ['C2', 'S9', 'B5', 'D6'], options: PONTE }), [[0, 'scambio']]);
  assert.deepEqual(s.cards, ['B5', 'S9', 'C2', 'D6']);
  assert.deepEqual(s.last, { n: s.last.n, seat: 0, type: 'ponte', to: 2, salti: [1] });
  assert.equal(s.shown[1], true, 'il cavallo si mostra');
  assert.equal(s.turn, 1, 'poi tocca a chi ha il cavallo, come sempre');
  // due cavalli di fila: si scambia con il secondo giocatore dopo il cavallo
  let t = run(rigged({ seats: 5, cards: ['C2', 'S9', 'B9', 'D5', 'C6'], options: PONTE }), [[0, 'scambio']]);
  assert.deepEqual(t.cards, ['D5', 'S9', 'B9', 'C2', 'C6']);
  assert.deepEqual(t.last.salti, [1, 2]);
  // dopo il cavallo un re: cucù, niente scambio
  let u = run(rigged({ cards: ['C2', 'S9', 'B10', 'D6'], options: PONTE }), [[0, 'scambio']]);
  assert.deepEqual(u.cards, ['C2', 'S9', 'B10', 'D6']);
  assert.equal(u.last.type, 'cucu');
  assert.deepEqual(u.last.salti, [1]);
  assert.ok(u.shown[1] && u.shown[2]);
});

test('cucù ponte: il cavallo del mazziere — chi scambia prende la carta in cima al mazzo, il mazziere tiene il cavallo', () => {
  // 4 giocatori, mazziere 3 con il cavallo: 2 chiede a 3
  let s = rigged({ cards: ['C7', 'S8', 'B2', 'D9'], stock: ['C5', 'S6'], options: PONTE });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'scambio']]);
  assert.deepEqual(s.cards, ['C7', 'S8', 'C5', 'D9']);
  assert.deepEqual(s.stock, ['S6']);
  assert.equal(s.last.type, 'ponte-mazzo');
  assert.deepEqual(s.last.salti, [3]);
  assert.equal(s.turn, 3, 'poi gioca il mazziere');
  // cavallo dopo cavallo fino al mazziere: lo stesso
  let w = run(rigged({ cards: ['C2', 'S9', 'B9', 'D9'], stock: ['C5'], options: PONTE }), [[0, 'scambio']]);
  assert.deepEqual(w.cards, ['C5', 'S9', 'B9', 'D9']);
  assert.deepEqual(w.last.salti, [1, 2, 3]);
});

test('cucù ponte: il cavallo del mazziere con il mazzo finito — niente scambio, anche dopo altri cavalli (SCELTA NOSTRA)', () => {
  let s = rigged({ cards: ['C7', 'S8', 'B2', 'D9'], stock: [], options: PONTE });
  s = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'scambio']]);
  assert.deepEqual(s.cards, ['C7', 'S8', 'B2', 'D9'], 'nessuno scambia');
  assert.equal(s.last.type, 'ponte-fermo');
  assert.deepEqual(s.last.salti, [3]);
  assert.equal(s.shown[3], true, 'il mazziere mostra il cavallo');
  assert.equal(s.turn, 3, 'poi gioca il mazziere');
  let w = run(rigged({ cards: ['C2', 'S9', 'B9', 'D9'], stock: [], options: PONTE }), [[0, 'scambio']]);
  assert.deepEqual(w.cards, ['C2', 'S9', 'B9', 'D9']);
  assert.equal(w.last.type, 'ponte-fermo');
  assert.deepEqual(w.last.salti, [1, 2, 3]);
  // senza il ponte il cavallo del mazziere si scambia come sempre, anche a mazzo finito
  let x = run(rigged({ cards: ['C7', 'S8', 'B2', 'D9'], stock: [] }), [[0, 'tengo'], [1, 'tengo'], [2, 'scambio']]);
  assert.deepEqual(x.cards, ['C7', 'S8', 'D9', 'B2']);
});

test('cucù ponte: viste — si vedono solo i cavalli mostrati, mai la carta presa dal mazzo o quelle scambiate', () => {
  let s = run(rigged({ cards: ['C2', 'S9', 'B5', 'D6'], options: PONTE }), [[0, 'scambio']]);
  for (const seat of [null, 1, 3]){
    const json = JSON.stringify(game.view(s, seat));
    assert.ok(json.includes('"S9"'), `posto ${seat}: il cavallo mostrato`);
    assert.ok(!json.includes('"B5"') && !json.includes('"C2"'), `posto ${seat}: le carte scambiate restano coperte`);
  }
  assert.equal(game.view(s, 0).card, 'B5');
  assert.equal(game.view(s, 2).card, 'C2');
  let t = run(rigged({ cards: ['C7', 'S8', 'B2', 'D9'], stock: ['C5', 'S6'], options: PONTE }), [[0, 'tengo'], [1, 'tengo'], [2, 'scambio']]);
  for (const seat of [null, 0, 1, 3]){
    const json = JSON.stringify(game.view(t, seat));
    assert.ok(!json.includes('"C5"') && !json.includes('"B2"'), `posto ${seat}: né la carta del mazzo né quella data`);
  }
  assert.equal(game.view(t, 2).card, 'C5');
  // la TV: «Cavallo», non «Cucù!»
  const tv = ui.table(stDi(s));
  assert.ok(tv.includes('Cavallo') && tv.includes('ha scambiato con'));
  assert.ok(!tv.includes('Cucù!'));
  const phone = ui.hand(stDi(s, 1));
  assert.ok(!/ha il re/.test(phone));
});

test('cucù ponte: il computer gioca solo mosse valide, scambia oltre un cavallo mostrato; partite intere senza carte altrui nella vista', () => {
  // posto 2 ha un 3; il vicino 3 ha mostrato il cavallo: con il ponte lo scambio passa, il computer scambia
  let s = run(rigged({ seats: 5, cards: ['C2', 'S9', 'B3', 'D9', 'C6'], options: PONTE }), [[0, 'scambio']]);
  s = run(s, [[1, 'tengo']]);
  assert.equal(s.turn, 2);
  assert.deepEqual(chooseMove(game.view(s, 2), game.legal(s, 2), { level: 'normale', rnd: () => 0.5 }), { type: 'scambio' });
  let ponti = 0;
  for (const n of [3, 5, 8, 13]) for (const options of [PONTE, { ...PONTE, ...OGNUNO }]){
    const seed = seedOf(n * 17 + (options.girata ? 1 : 0));
    const m = createMatch(game, { seats: n, seed, options });
    const rng = createRng(seed);
    let guard = 0;
    while (!m.status().over){
      const st = m.state();
      if (st.phase === 'giro') for (const viewer of [null, ...seatsOf(n)]){
        const vv = m.view(viewer), json = JSON.stringify(vv);
        for (let p = 0; p < n; p++){
          const c = st.cards[p];
          if (!c || p === viewer || st.shown[p] || (viewer != null && c === vv.ceduta)) continue;   // ceduta: l'hai data tu
          assert.ok(!json.includes(`"${c}"`), `carta di ${p} visibile a ${viewer}`);
        }
        for (let p = 0; p < n; p++) if (st.cards[p] && st.shown[p]) assert.ok([9, 10].includes(rankOf(st.cards[p])), 'si mostrano solo re e cavalli');
      }
      const seat = m.status().turn ?? seatsOf(n).find((i) => m.legal(i).length);
      const legal = m.legal(seat);
      const mv = chooseMove(m.view(seat), legal, { level: ['facile', 'normale', 'bravo'][seat % 3], rnd: rng.next });
      assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(mv)), 'mossa valida');
      m.act(seat, mv);
      if (m.state().last?.salti && m.state().last.seat === seat && mv.type === 'scambio') ponti++;
      assert.ok(++guard < 20000, 'la partita non finisce');
    }
  }
  assert.ok(ponti > 0, 'il cavallo ha fatto saltare qualche scambio');
});

test('cucù telefono: la riga sotto la carta dice che carta hai; nello scambio chi riceve legge che cosa ha dato e che cosa ha preso', () => {
  // la distribuzione: ognuno legge la sua carta in parole; il mazziere sa perché la sua è coperta
  let s = rigged({ cards: ['C7', 'S3', 'B10', 'D5'], options: { ponte: true, scoperte: SCOPERTE.subito } });
  assert.match(ui.hand(stDi(s, 0)), /<p class="cu-tua">Hai <b>il 7 di coppe<\/b>\.<\/p>/);
  assert.match(ui.hand(stDi(s, 2)), /<p class="cu-tua">Hai <b>il re di bastoni<\/b>: blocca lo scambio\.<\/p>/);
  assert.match(ui.hand(stDi(s, 3)), /<p class="cu-tua">Sei il mazziere: guardi la carta al tuo turno\.<\/p>/);
  const h = rigged({ cards: ['C9', 'S3', 'B4', 'D5'], options: { ponte: true } });
  assert.match(ui.hand(stDi(h, 0)), /Hai <b>il cavallo di coppe<\/b>: fa saltare lo scambio\./);
  const senza = rigged({ cards: ['C9', 'S3', 'B4', 'D5'] });
  assert.match(ui.hand(stDi(senza, 0)), /Hai <b>il cavallo di coppe<\/b>\.<\/p>/, 'senza ponte il cavallo è una carta come le altre');
  // lo scambio: 0 dà il 7 a 1 e prende il 3
  s = run(s, [[0, 'scambio']]);
  assert.equal(game.view(s, 1).ceduta, 'S3', 'il posto 1 sa che cosa ha lasciato');
  assert.equal(game.view(s, 0).ceduta, 'C7');
  assert.equal(game.view(s, 2).ceduta, null, 'gli altri no');
  assert.ok(!JSON.stringify(game.view(s, null)).includes('ceduta'), 'la TV non ha la carta lasciata');
  const h1 = ui.hand(stDi(s, 1));
  assert.match(h1, /<p class="cu-fatto cu-per-te">Gioc 0 ti ha preso il 3 e ti ha dato il 7\.<\/p>/);
  assert.match(h1, /class="cu-mia cu-cambiata" data-k="cu-mia-1-\d+"/, 'la carta nuova fa il suo salto una volta');
  assert.match(h1, /Hai <b>il 7 di coppe<\/b>/);
  assert.match(ui.hand(stDi(s, 0)), /<p class="cu-fatto cu-per-te">Hai dato il 7 a &lt;b&gt;Pino e hai preso il 3\.<\/p>/);
  assert.match(ui.hand(stDi(s, 2)), /<p class="cu-fatto">Gioc 0 ha scambiato con &lt;b&gt;Pino\.<\/p>/, 'chi guarda legge la frase del tavolo');
  // dopo la mossa successiva la riga non si accende più
  s = run(s, [[1, 'tengo']]);
  assert.ok(!ui.hand(stDi(s, 1)).includes('cu-per-te'));
  assert.ok(!ui.hand(stDi(s, 1)).includes('cu-cambiata'));
  // il cavallo che salta: chi riceve lo legge con il cavallo
  let t = rigged({ cards: ['C2', 'S9', 'B5', 'D6'], options: { ponte: true, scoperte: SCOPERTE.subito } });
  t = run(t, [[0, 'scambio']]);
  assert.match(ui.hand(stDi(t, 2)), /&lt;b&gt;Pino ha il cavallo: Gioc 0 ti ha preso il 5 e ti ha dato il 2\./);
  // il mazziere che cambia con il mazzo
  let d = rigged({ cards: ['C7', 'S8', 'B6', 'D2'], stock: ['C5'] });
  d = run(d, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'mazzo']]);
  assert.equal(d.phase, 'scoperta');
  let e = rigged({ cards: ['C7', 'S8', 'B6', 'D2'], stock: ['C5'], dealer: 0 });
  e = run(e, [[1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(e.turn, 0);
  const st0 = stDi(e, 0);
  assert.ok(!/Sei il mazziere: guardi/.test(ui.hand(st0)), 'al suo turno il mazziere vede la carta');
  assert.match(ui.hand(st0), /Hai <b>il 7 di coppe<\/b>/);
  assert.ok(!/soldi|scommess|vincit/i.test(h1));
});

// ---------- regole della casa dell'utente (G23, 14/12/2026): «il 9 salta e il 10 blocca», scoperti dalla distribuzione ----------
const CASA = Object.freeze({ ponte: true, scoperte: SCOPERTE.subito });

test('cucù casa: di base il cavallo salta e il re e il cavallo si vedono subito; «Si mostrano allo scambio» resta la regola di Wikipedia', () => {
  assert.equal(game.options.ponte.default, true);
  assert.equal(game.options.scoperte.default, SCOPERTE.subito);
  assert.deepEqual(game.options.scoperte.values, [SCOPERTE.subito, SCOPERTE.scambio]);
  assert.equal(game.options.scoperte.names[SCOPERTE.subito], 'Si vedono subito');
  assert.equal(game.options.scoperte.names[SCOPERTE.scambio], 'Si mostrano allo scambio');
  assert.ok(!/soldi|scommess|vincit/i.test(JSON.stringify(game.options.scoperte)));
  // nella distribuzione vera: in ogni mano i re e i cavalli sono scoperti per tutti, le altre carte no
  for (let k = 0; k < 30; k++){
    const m = createMatch(game, { seats: 8, seed: seedOf(k + 900) });
    const st = m.state();
    if (st.phase !== 'giro') continue;
    for (const p of st.order){
      const forte = [9, 10].includes(rankOf(st.cards[p]));
      assert.equal(st.shown[p], forte, `posto ${p}: scoperta solo se è un re o un cavallo`);
      for (const chi of [null, ...seatsOf(8)]){
        if (chi === p) continue;
        assert.equal(m.view(chi).players[p].card, forte ? st.cards[p] : null, `la carta di ${p} vista da ${chi}`);
      }
    }
  }
});

test('cucù casa: il re scoperto non si chiede (solo «tengo»), neanche dopo un cavallo scoperto; il cavallo scoperto fa passare lo scambio', () => {
  // 0 ha il 2, 1 ha il re scoperto: lo scambio non si offre e non si accetta
  let s = rigged({ cards: ['C2', 'S10', 'B5', 'D6'], options: CASA });
  assert.deepEqual(s.shown, [false, true, false, false]);
  assert.deepEqual(game.legal(s, 0), [{ type: 'tengo' }]);
  assert.throws(() => game.apply(s, 0, { type: 'scambio' }), RuleError, 'il re scoperto ferma lo scambio prima di chiederlo');
  // cavallo scoperto e poi re scoperto: lo scambio finirebbe sul re, non si offre
  s = rigged({ seats: 5, cards: ['C2', 'S9', 'B10', 'D5', 'C6'], options: CASA });
  assert.deepEqual(game.legal(s, 0), [{ type: 'tengo' }]);
  // cavallo scoperto e poi una carta qualsiasi: lo scambio passa oltre il cavallo
  s = rigged({ cards: ['C2', 'S9', 'B5', 'D6'], options: CASA });
  assert.deepEqual(game.legal(s, 0), [{ type: 'tengo' }, { type: 'scambio' }]);
  s = run(s, [[0, 'scambio']]);
  assert.deepEqual(s.cards, ['B5', 'S9', 'C2', 'D6']);
  assert.deepEqual(s.last, { n: s.last.n, seat: 0, type: 'ponte', to: 2, salti: [1] });
  assert.deepEqual(s.shown, [false, true, false, false], 'il cavallo resta scoperto, le carte scambiate restano coperte');
  // il computer non lo chiede e gioca sempre mosse valide
  const k = rigged({ cards: ['C2', 'S10', 'B5', 'D6'], options: CASA });
  assert.deepEqual(chooseMove(game.view(k, 0), game.legal(k, 0), { level: 'normale', rnd: () => 0.5 }), { type: 'tengo' });
});

test('cucù casa: un re dato via resta scoperto da chi lo riceve; il mazziere vede il suo re prima del turno; un re pescato si vede', () => {
  // 0 ha il re scoperto e lo scambia (mossa sciocca ma permessa): il re passa scoperto a 1, il 2 di 1 arriva coperto a 0
  let s = rigged({ cards: ['C10', 'S2', 'B5', 'D6'], options: CASA });
  assert.deepEqual(game.legal(s, 0), [{ type: 'tengo' }, { type: 'scambio' }]);
  s = run(s, [[0, 'scambio']]);
  assert.deepEqual(s.cards, ['S2', 'C10', 'B5', 'D6']);
  assert.deepEqual(s.shown, [false, true, false, false]);
  assert.equal(game.view(s, 2).players[1].card, 'C10', 'tutti vedono dove è andato il re');
  assert.equal(game.view(s, 2).players[0].card, null, 'la carta ricevuta da 0 resta coperta');
  // il mazziere (3) ha il re: lo vede tutto il tavolo, e quindi anche lui prima del suo turno
  const d = rigged({ cards: ['C2', 'S3', 'B5', 'D10'], options: CASA });
  assert.equal(game.view(d, 3).card, 'D10');
  assert.equal(game.view(d, 3).blind, false);
  // senza re il mazziere non guarda la sua carta fino al suo turno (Wikipedia), anche con le regole della casa
  const e = rigged({ cards: ['C2', 'S3', 'B5', 'D6'], options: CASA });
  assert.equal(game.view(e, 3).card, null);
  assert.equal(game.view(e, 3).blind, true);
  // il cavallo del mazziere: chi gli chiede lo scambio prende la carta in cima al mazzo; un re pescato così è scoperto
  let f = rigged({ cards: ['C2', 'S3', 'B5', 'D9'], stock: ['C10', 'S6'], options: CASA });
  assert.deepEqual(f.shown, [false, false, false, true]);
  f = run(f, [[0, 'tengo'], [1, 'tengo'], [2, 'scambio']]);
  assert.equal(f.last.type, 'ponte-mazzo');
  assert.equal(f.cards[2], 'C10');
  assert.equal(f.shown[2], true, 'il re preso dal mazzo si vede subito');
});

test('cucù casa: «Ognuno gira la sua» non fa girare il re e il cavallo, già scoperti; partite intere con il computer senza carte altrui nella vista', () => {
  const g = createMatch(game, { seats: 6, seed: SEED, options: OGNUNO });
  while (g.state().phase === 'giro') g.act(g.status().turn, { type: 'tengo' });
  const st = g.state();
  assert.equal(st.phase, 'girata');
  for (const p of st.order) assert.equal(g.view(null).daGirare.includes(p), !st.shown[p], `posto ${p}`);
  for (const n of [3, 6, 11]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 333) });
    const rng = createRng(seedOf(n + 334));
    let guard = 0;
    while (!m.status().over){
      const turn = m.status().turn;
      const seat = turn ?? seatsOf(n).find((i) => m.legal(i).length);
      const legal = m.legal(seat);
      const t = m.state();
      if (t.phase === 'giro') for (const viewer of [null, ...seatsOf(n)]){
        const vv = m.view(viewer), json = JSON.stringify(vv);
        for (const p of t.order){
          const c = t.cards[p];
          if (!c || p === viewer || t.shown[p] || (viewer != null && c === vv.ceduta)) continue;   // ceduta: l'hai data tu
          assert.ok(!json.includes(`"${c}"`), `carta coperta di ${p} visibile a ${viewer}`);
        }
      }
      const mv = chooseMove(m.view(seat), legal, { level: ['facile', 'normale', 'bravo'][seat % 3], rnd: rng.next });
      assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(mv)), 'mossa valida');
      m.act(seat, mv);
      assert.ok(++guard < 20000, 'la partita non finisce');
    }
  }
});

test('cucù Wikipedia: con il ponte e il re mostrato dopo un cavallo, chi viene dopo non può chiedergli lo scambio (stesso risultato di «tengo»)', () => {
  let s = rigged({ seats: 5, cards: ['C2', 'S9', 'B10', 'D5', 'C6'], options: PONTE });
  assert.deepEqual(s.shown, [false, false, false, false, false], 'con «Si mostrano allo scambio» niente è scoperto');
  s = run(s, [[0, 'scambio']]);
  assert.equal(s.last.type, 'cucu');
  assert.deepEqual(game.legal(s, 1), [{ type: 'tengo' }]);
});

test('cucù: con 1 vita chi perde la prima mano è fuori; la pausa lascia vedere ogni mossa del giro', () => {
  const m = createMatch(game, { seats: 3, seed: SEED, options: { vite: 1 } });
  assert.equal(game.pausa(m.state()), 0, 'prima della prima mossa niente pausa');
  m.act(m.status().turn, { type: 'tengo' });
  assert.ok(game.pausa(m.state()) >= 1000, 'dopo «tengo» la mossa resta in vista');
  while (m.view(0).phase === 'giro') m.act(m.status().turn, { type: 'tengo' });
  const v = m.view(0);
  assert.ok(v.summary.out.length >= 1, 'chi perde l’unica vita esce');
  assert.equal(game.pausa(m.state()), scopertaMs(siScoprono(null, stFor(m, null)).length || 3), 'a mano chiusa si aspetta che le carte siano tutte scoperte');
});

// ---------- regia del tavolo (13 §5): scambio, re dal mazzo, re del mazziere, la più bassa, fuori, si rigioca ----------

/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto, carte }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Dove sta il segno con quel titolo nel tavolo: il numero della casella nella pagina, 'taglio' (la carta dal mazzo),
 *  'centro' (dopo i posti) o null. */
function dove(html, titolo){
  const i = html.indexOf(`data-titolo="${titolo}"`);
  if (i < 0) return null;
  if (i > html.lastIndexOf('</div></div>')) return 'centro';
  if (i > html.indexOf('class="cu-taglio"') && i < html.indexOf('class="cu-giocatori')) return 'taglio';
  return [...html.matchAll(/<div class="cu-posto[ "]/g)].filter((m) => m.index < i).length - 1;
}
/** Lo stato al tavolo dopo il browser finto: il giro delle carte dura come sulla TV (--dur-3 400 ms). */
function conIlGiro(fn){
  globalThis.getComputedStyle = () => ({ getPropertyValue: (k) => (k === '--dur-3' ? '400ms' : '') });
  globalThis.document = { documentElement: {} };
  try { return fn(); } finally { delete globalThis.getComputedStyle; delete globalThis.document; }
}

test('cucù regia: lo scambio si vede (le due carte si incrociano, le pedine reagiscono) e non ha una scritta che copre', () => {
  const tiene = run(rigged({ cards: ['C2', 'S5', 'B9', 'D4'] }), [[0, 'tengo']]);
  const s = run(tiene, [[1, 'tengo'], [2, 'scambio']]);
  assert.deepEqual(s.last, { n: 3, seat: 2, type: 'scambia', to: 3 });
  const posto = (html, p) => html.split(/<div class="cu-posto[ "]/).slice(1)[p];
  const tv = ui.table(stDi(s));
  assert.deepEqual(segni(tv), [], 'nessuna scena');
  for (const p of [2, 3]) assert.match(posto(tv, p), /cu-passa-a/, `la carta del posto ${p} viaggia`);
  assert.match(posto(tv, 2), /cu-salta-a/); assert.match(posto(tv, 3), /cu-sobbalza-a/);
  for (const p of [0, 1]) assert.ok(!/cu-passa|cu-salta|cu-sobbalza/.test(posto(tv, p)));
  // due mosse di fila: la classe cambia, così l'animazione riparte
  assert.match(posto(ui.table(stDi(run(rigged({ cards: ['C2', 'S5', 'B9', 'D4'] }), [[0, 'scambio'], [1, 'scambio']]))), 1), /cu-passa-b/);
  // il re blocca lo scambio: «Cucù!», la carta torna indietro e chi ha chiesto scuote la testa
  const cucu = ui.table(stDi(run(rigged({ cards: ['C2', 'S10', 'B9', 'D4'] }), [[0, 'scambio']])));
  assert.deepEqual(segni(cucu).map((x) => x.titolo), ['Cucù!']);
  assert.match(posto(cucu, 0), /cu-torna-a/); assert.match(posto(cucu, 0), /cu-scuote-a/);
  // variante `ponte`: il cavallo si abbassa e lo scambio passa sopra di lui
  const ponte = ui.table(stDi(run(rigged({ cards: ['C2', 'S9', 'B5', 'D6'], options: PONTE }), [[0, 'scambio']])));
  assert.deepEqual(segni(ponte).map((x) => x.titolo), ['Cavallo!']);
  assert.match(posto(ponte, 1), /cu-abbassa-a/); assert.match(posto(ponte, 2), /cu-passa-a/);
});

test('cucù: il tavolo è rotondo con ogni numero di posti, chi segue è alla destra di chi gioca e nessuno cambia posto', () => {
  const posti = (html) => [...html.matchAll(/<div class="cu-posto[^>]*style="--x:(-?[\d.]+);--y:(-?[\d.]+)"/g)].map((x) => [Number(x[1]), Number(x[2])]);
  for (let n = 3; n <= 20; n++){
    const m = createMatch(game, { seats: n, seed: seedOf(n) });
    const tv = posti(ui.table(stFor(m, null)));
    assert.equal(tv.length, n);
    for (const [x, y] of tv) assert.ok(Math.abs(x * x + y * y - 1) < .01, 'tutti sullo stesso cerchio');
    // il giro va in un verso solo: ogni posto è avanti di un passo rispetto a quello prima
    for (let i = 0; i < n; i++){ const [a, b] = tv[i], [c, d] = tv[(i + 1) % n]; assert.ok(b * c - a * d > 0, `in ${n}: il posto ${i + 1} viene dopo il ${i}`); }
    const tel = posti(ui.table(stFor(m, 1)));
    assert.equal(tel.length, n - 1);
    assert.ok(tel[0][0] > 0, 'sul telefono il vicino con cui si scambia è a destra');
    assert.ok(tel[n - 2][0] < 0, 'e chi scambia con te è a sinistra');
  }
  // chi esce resta al suo posto
  const s = rigged({ cards: ['C2', 'S5', null, 'D4'], lives: [3, 3, 0, 3] });
  assert.deepEqual(posti(ui.table(stDi(s))), posti(ui.table(stDi(rigged({ cards: ['C2', 'S5', 'B9', 'D4'] })))));
});

test('cucù: la TV è identica qualunque sia la carta coperta, prima e dopo uno scambio', () => {
  const tavolo = (cards, mosse) => ui.table(stDi(run(rigged({ cards }), mosse)));
  for (const mosse of [[], [[0, 'tengo']], [[0, 'scambio']], [[0, 'scambio'], [1, 'scambio']]])
    assert.equal(tavolo(['C2', 'S5', 'B7', 'D4'], mosse), tavolo(['B8', 'D1', 'S3', 'C6'], mosse), `dopo ${mosse.length} mosse`);
});

test('cucù regia: alla scoperta la carta più bassa resta al centro con chi ce l’ha; «Fuori» (livello 2) al posto di chi esce', () => {
  const s = run(rigged({ cards: ['C1', 'S8', 'B9', 'D10'], lives: [1, 3, 3, 1] }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(s.summary.out, [0]);
  const tv = ui.table(stDi(s)), centro = (html) => html.slice(html.indexOf('class="cu-centro"'));
  assert.deepEqual(segni(tv), [{ k: 'scena-cu-fuori-1', livello: '2', titolo: 'Fuori', sotto: 'Gioc 0' }]);
  assert.equal(dove(tv, 'Fuori'), 0, 'al posto di chi esce');
  assert.match(centro(tv), /cu-rischio-perde[\s\S]*data-card="C1"[\s\S]*Gioc 0/);
  // sul telefono di chi esce il suo posto non c'è: «Fuori» al centro, con il nome
  const tel = ui.table(stDi(s, 0));
  assert.equal(dove(tel, 'Fuori'), 'centro');
  assert.equal(segni(tel).find((x) => x.titolo === 'Fuori').sotto, 'Gioc 0');
  // a pari merito tutti i nomi e tutte le carte; due fuori: una scena sola, al centro
  const pari = run(rigged({ cards: ['C8', 'S9', 'B10', 'D8'], lives: [1, 3, 3, 1] }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  const tvp = ui.table(stDi(pari));
  assert.deepEqual(segni(tvp).map((x) => [x.titolo, x.sotto]), [['Fuori', 'Gioc 0 e Gioc 3']]);
  assert.equal(dove(tvp, 'Fuori'), 'centro');
  for (const x of ['data-card="C8"', 'data-card="D8"', 'Gioc 0', 'Gioc 3']) assert.ok(centro(tvp).includes(x), x);
  // la mano dopo: il centro è libero
  assert.ok(!/cu-rischio/.test(ui.table(stDi(game.apply(s, 1, { type: 'avanti' })))));
});


test('cucù regia: pari all’ultima vita — «Si rigioca» (livello 2, al centro), niente carta più bassa né «Fuori»; vincono insieme: niente «Fuori»', () => {
  const r = run(rigged({ cards: [null, 'S2', 'C2', null], lives: [0, 1, 1, 0], dealer: 2 }), [[1, 'tengo'], [2, 'tengo']]);
  assert.ok(r.summary.replay);
  const tv = ui.table(stDi(r));
  assert.deepEqual(segni(tv), [{ k: 'scena-cu-rigioca-1', livello: '2', titolo: 'Si rigioca' }]);
  assert.equal(dove(tv, 'Si rigioca'), 'centro');
  const t = run(rigged({ cards: [null, 'S2', 'C2', null], lives: [0, 1, 1, 0], dealer: 2, options: { ultimaParita: OPT.insieme } }), [[1, 'tengo'], [2, 'tengo']]);
  assert.ok(t.summary.together);
  assert.deepEqual(segni(ui.table(stDi(t))), []);
  assert.ok(!ui.table(stDi(t)).includes('<b>Pino'), 'i nomi sono protetti');
});

test('cucù regia: il re pescato dal mazziere («Re dal mazzo», livello 2, alla carta tagliata) prima della scoperta', () => {
  const prima = run(rigged({ cards: ['C7', 'S8', 'B9', 'D1'], stock: ['S10', 'C3'] }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo']]);
  const s = run(prima, [[3, 'mazzo']]);
  assert.equal(s.last.type, 'mazzo-re');
  // con il riepilogo conta la carta più bassa
  assert.deepEqual(segni(ui.table(stDi(s))), []);
  conIlGiro(() => {
    const fr = ui.frames(stDi(prima), stDi(s)), giro = fr[0], fine = fr[fr.length - 1];
    const html = ui.table(giro.state);
    assert.deepEqual(segni(html), [{ k: 'scena-cu-mazzore-1', livello: '2', titolo: 'Re dal mazzo', sotto: 'Gioc 3', carte: 'S10' }], 'mentre le carte girano');
    assert.ok(!segni(ui.table(fine.state)).some((x) => x.titolo === 'Re dal mazzo'));
  });
  // «Ognuno gira la sua»: il segno c'è nella girata; sul telefono del mazziere senza nome
  const o = run(rigged({ cards: ['C7', 'S8', 'B9', 'D1'], stock: ['S10', 'C3'], options: OGNUNO }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'mazzo']]);
  assert.equal(o.phase, 'girata');
  assert.deepEqual(segni(ui.table(stDi(o))).map((x) => [x.titolo, x.sotto]), [['Re dal mazzo', 'Gioc 3']]);
  assert.deepEqual(segni(ui.table(stDi(o, 3))), [{ k: 'scena-cu-mazzore-1', livello: '2', titolo: 'Re dal mazzo', carte: 'S10' }]);
  // il mazzo senza re: nessuna scena
  const n = run(rigged({ cards: ['C7', 'S8', 'B9', 'D1'], stock: ['C3', 'S10'], options: OGNUNO }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'mazzo']]);
  assert.deepEqual(segni(ui.table(stDi(n))), []);
});

test('cucù regia: il mazziere con il re chiude la mano («Il mazziere ha il re», livello 2, al suo posto)', () => {
  const opts = resolveOptions(game, { mazziereRe: true });
  let s = null;
  for (let k = 1; k < 400 && !s; k++){ const x = game.setup({ seats: 4, options: opts, rng: createRng(seedOf(k)) }); if (x.last?.type === 'mazziere-re') s = x; }
  assert.ok(s);
  const tv = ui.table(stDi(s));
  const re = segni(tv).find((x) => x.titolo === 'Il mazziere ha il re');
  assert.deepEqual(re, { k: 'scena-cu-mazziere-re-1', livello: '2', titolo: 'Il mazziere ha il re', sotto: `Gioc ${s.dealer}` });
  assert.equal(dove(tv, 'Il mazziere ha il re'), s.dealer, 'al posto del mazziere, dove si vede il re');
  assert.match(tv, /cu-rischio-perde/, 'e al centro chi perde la vita');
  assert.equal(dove(ui.table(stDi(s, s.dealer)), 'Il mazziere ha il re'), 'centro', 'sul suo telefono il suo posto non c’è');
});

test('cucù regia: la targhetta «Ultima vita» su chi ha una vita sola, durante la mano; non a una vita per tutti', () => {
  const s = rigged({ cards: ['C2', 'S5', 'B9', 'D4'], lives: [1, 3, 2, 1] });
  const tv = ui.table(stDi(s));
  const caselle = tv.split(/<div class="cu-posto[ "]/).slice(1);
  assert.deepEqual(caselle.map((c) => c.includes('Ultima vita')), [true, false, false, true]);
  assert.match(tv, /<span class="stato-etichetta tono-errore targhetta cu-ultima-vita"><span>Ultima vita<\/span><\/span>/);
  // nel riepilogo ci sono le vite perse
  const fine = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.doesNotMatch(ui.table(stDi(fine)), /Ultima vita/);
  // a una vita per tutti non direbbe niente
  assert.doesNotMatch(ui.table(stDi(rigged({ cards: ['C2', 'S5', 'B9', 'D4'], lives: [1, 1, 1, 1], options: { vite: 1 } }))), /Ultima vita/);
  // la classe del giro (sulla TV, con più di 12 giocatori, carta più grande per chi sceglie e il vicino)
  assert.match(ui.table(stDi(s)), /^<div class="cu cu-p4 cu-in-giro/);
  assert.doesNotMatch(ui.table(stDi(fine)), /cu-in-giro/);
});

// ── Varianti di Bari: il Mamone e il gioco del morto (docs/gaming-hub/ricerca/tombole-regionali.md §3.3) ──

test('cucù: con il Mamone chi ha il 3 di bastoni perde una vita anche se non ha la carta più bassa', () => {
  const s = rigged({ options: { mamone: true }, cards: ['C1', 'B3', 'S7', 'D9'] });
  const fine = run(s, [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(fine.summary.delta, [-1, -1, 0, 0]);
  assert.equal(fine.summary.mamone, 1);
  const senza = run(rigged({ cards: ['C1', 'B3', 'S7', 'D9'] }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(senza.summary.delta, [-1, 0, 0, 0]);
  // se il 3 di bastoni è anche la carta più bassa, le vite sono due
  const due = run(rigged({ options: { mamone: true }, cards: ['C5', 'B3', 'S7', 'D9'] }), [[0, 'tengo'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.deepEqual(due.summary.delta, [0, -2, 0, 0]);
});

test('cucù: senza il gioco del morto chi è fuori può solo fare il pronostico', () => {
  const s = rigged({ seats: 5, lives: [3, 3, 3, 3, 0], dealer: 3, cards: ['C5', 'S6', 'B7', 'D2'] });
  assert.deepEqual(game.legal(s, 4), [0, 1, 2, 3].map((a) => ({ type: 'pronostico', a })));
  assert.throws(() => game.apply(s, 4, { type: 'chiama', a: 0, frase: 0 }), RuleError);
});

test('cucù: il morto chiama un vivo; se il vivo risponde gli cede una vita', () => {
  const s = rigged({ seats: 5, options: { morto: true }, lives: [3, 3, 3, 3, 0], dealer: 3, cards: ['C5', 'S6', 'B7', 'D2'] });
  const l = game.legal(s, 4);
  assert.ok(l.some((a) => a.type === 'chiama' && a.a === 1 && a.frase === 0));
  assert.ok(!l.some((a) => a.type !== 'pronostico' && a.a === 3), 'il mazziere non si chiama e non si accusa: è lui che giudica');
  const c = game.apply(s, 4, { type: 'chiama', a: 1, frase: 2 });
  assert.deepEqual(game.view(c, null).chiamate, [{ da: 4, a: 1, frase: 2 }]);
  assert.ok(game.legal(c, 1).some((a) => a.type === 'rispondi' && a.da === 4));
  assert.ok(!game.legal(c, 2).some((a) => a.type === 'rispondi'), 'risponde solo chi è chiamato');
  const r = game.apply(c, 1, { type: 'rispondi', da: 4 });
  assert.equal(r.lives[1], 2); assert.equal(r.lives[4], 1);
  assert.deepEqual(r.order, [0, 1, 2, 3], 'il morto torna vivo e avrà la carta alla mano dopo');
  assert.equal(r.turn, 0);
  assert.ok(FRASI_MORTO.length >= 3);
});

test('cucù: chi cede l’ultima vita al morto gli cede anche la carta e il posto nel giro', () => {
  const s = rigged({ seats: 5, options: { morto: true }, lives: [3, 1, 3, 3, 0], dealer: 3, cards: ['C5', 'S6', 'B7', 'D2'] });
  const a = game.apply(game.apply(s, 0, { type: 'tengo' }), 4, { type: 'sentito', a: 1 });
  assert.equal(a.turn, 1);
  assert.ok(game.legal(a, 1).some((x) => x.type === 'conferma' && x.si === true));
  const b = game.apply(a, 1, { type: 'conferma', da: 4, si: true });
  assert.equal(b.lives[1], 0); assert.equal(b.lives[4], 1);
  assert.deepEqual(b.order, [0, 4, 2, 3]);
  assert.equal(b.cards[4], 'S6'); assert.equal(b.cards[1], null);
  assert.equal(b.turn, 4, 'il resuscitato continua il giro');
  assert.ok(game.legal(b, 4).some((x) => x.type === 'tengo'));
  assert.ok(game.legal(b, 1).some((x) => x.type === 'chiama'), 'chi è uscito adesso è un morto');
});

test('cucù: il vivo può dire che non ha parlato; il morto ha al più tre chiamate a mano', () => {
  let s = rigged({ seats: 5, options: { morto: true }, lives: [3, 3, 3, 3, 0], dealer: 3, cards: ['C5', 'S6', 'B7', 'D2'] });
  s = game.apply(s, 4, { type: 'sentito', a: 2 });
  assert.ok(!game.legal(s, 4).some((x) => x.type === 'sentito'), 'una sola accusa alla volta');
  s = game.apply(s, 2, { type: 'conferma', da: 4, si: false });
  assert.equal(s.lives[2], 3); assert.equal(s.lives[4], 0);
  for (let k = 0; k < CHIAMATE_MAX; k++) s = game.apply(s, 4, { type: 'chiama', a: 0, frase: k });
  assert.ok(!game.legal(s, 4).some((x) => x.type === 'chiama'));
  assert.equal(game.view(s, null).chiamate.length, 1, 'resta solo l’ultima chiamata del morto');
});

test('cucù: con due vivi il gioco del morto non vale più', () => {
  const s = rigged({ seats: 4, options: { morto: true }, lives: [3, 0, 0, 3], dealer: 3, cards: ['C5', null, null, 'D2'] });
  assert.ok(game.legal(s, 1).every((a) => a.type === 'pronostico'));
  assert.equal(game.view(s, null).morto, false);
});

test('cucù: con il gioco del morto le partite arrivano sempre alla fine (mosse a caso)', () => {
  for (let k = 1; k <= 40; k++){
    const m = createMatch(game, { seats: 5, seed: seedOf(k), options: { morto: true, mamone: true, vite: 2 } });
    const rng = createRng(seedOf(k + 500));
    let guard = 0;
    while (!m.status().over && guard++ < 3000){
      const chi = seatsOf(5).filter((p) => m.legal(p).length);
      const seat = rng.next() < 0.7 && m.status().turn != null ? m.status().turn : chi[Math.floor(rng.next() * chi.length)];
      const legal = m.legal(seat);
      m.act(seat, legal[Math.floor(rng.next() * legal.length)]);
      const v = m.state().lives;
      assert.ok(v.every((x) => x >= 0));
    }
    assert.ok(m.status().over, `partita ${k} finita`);
  }
});

test('cucù: il fantasma sul telefono e sulla TV (gioco del morto)', () => {
  let s = rigged({ seats: 5, options: { morto: true }, lives: [3, 3, 3, 3, 0], dealer: 3, cards: ['C5', 'S6', 'B7', 'D2'] });
  const fantasma = ui.hand(stDi(s, 4));
  assert.match(fantasma, /Sei un fantasma/);
  assert.match(fantasma, /data-act="chiama:0:\d"/);
  assert.doesNotMatch(fantasma, /data-act="chiama:3:/, 'il mazziere non si chiama');
  const azione = ui.act(stDi(s, 4), fantasma.match(/data-act="(chiama:1:\d)"/)[1]);
  assert.equal(azione.type, 'chiama'); assert.equal(azione.a, 1);
  s = game.apply(s, 4, azione);
  const tv = ui.table(stDi(s));
  assert.match(tv, /Il fantasma di Gioc 4 chiama &lt;b&gt;Pino/);
  assert.match(tv, /Fantasma/);
  const vivo = ui.hand(stDi(s, 1));
  assert.match(vivo, /<b>Gioc 4<\/b> «.+»<\/p><button[^>]*>Rispondi</, 'la chiamata sta sopra la carta, con il suo pulsante');
  assert.deepEqual(ui.act(stDi(s, 1), 'rispondi:4'), { type: 'rispondi', da: 4 });
  s = game.apply(s, 4, { type: 'sentito', a: 2 });
  assert.deepEqual(ui.act(stDi(s, 2), 'conferma:4:no'), { type: 'conferma', da: 4, si: false });
  assert.match(ui.hand(stDi(s, 2)), /È vero\?/);
});

// ── Il rinnovo del 22/12/2026 (docs/gaming-hub/rinnovo/giochi/cucu.md): chi decide sull'accusa, i tempi, i rientri ──
const MORTO5 = { seats: 5, options: { morto: true }, lives: [3, 3, 3, 3, 0], dealer: 3, cards: ['C5', 'S6', 'B7', 'D2'] };
const fai = (s, ...mosse) => mosse.reduce((x, [seat, a]) => game.apply(x, seat, a), s);

test('cucù morto: se l’accusato dice di no decide il mazziere; se tace decide chi non è coinvolto; ogni rientro resta scritto', () => {
  const s = fai(rigged(MORTO5), [4, { type: 'sentito', a: 1 }]);
  assert.deepEqual(game.view(s, null).accusa, { da: 4, a: 1, fase: 'vivo' });
  // solo l'accusato risponde: né il morto, né il mazziere, né gli altri
  for (const p of [0, 2, 3, 4]) assert.throws(() => game.apply(s, p, { type: 'conferma', da: 4, si: true }), RuleError);
  assert.throws(() => game.apply(s, 3, { type: 'giudica', da: 4, si: true }), RuleError, 'il mazziere aspetta la risposta');
  const no = fai(s, [1, { type: 'conferma', da: 4, si: false }]);
  assert.equal(game.view(no, null).accusa.fase, 'arbitro');
  assert.throws(() => game.apply(no, 0, { type: 'giudica', da: 4, si: true }), RuleError);
  const si = fai(no, [3, { type: 'giudica', da: 4, si: true }]);
  assert.deepEqual([si.lives[1], si.lives[4]], [2, 1]);
  assert.deepEqual(si.rientri, [{ mano: 1, morto: 4, vivo: 1, chi: 'arbitro', giudice: 3 }]);
  assert.equal(game.view(si, null).accusa, null);
  const falso = fai(no, [3, { type: 'giudica', da: 4, si: false }]);
  assert.deepEqual(falso.lives, [3, 3, 3, 3, 0]);
  assert.deepEqual(falso.rientri, []);
  assert.ok(!game.legal(falso, 4).some((a) => a.type === 'sentito'), 'un’accusa per mano');
  // il silenzio: prima passa al mazziere, poi a chi non c'entra, poi cade
  const muto = fai(s, [1, { type: 'scade', da: 4 }]), ospite = fai(muto, [3, { type: 'scade', da: 4 }]);
  assert.equal(muto.sentiti[0].fase, 'arbitro'); assert.equal(ospite.sentiti[0].fase, 'ospite');
  assert.deepEqual([0, 1, 2, 3, 4].filter((p) => game.legal(ospite, p).some((a) => a.type === 'decidi')), [0, 2, 3]);
  assert.equal(fai(ospite, [0, { type: 'decidi', da: 4, si: true }]).rientri[0].chi, 'ospite');
  assert.equal(fai(ospite, [3, { type: 'scade', da: 4 }]).sentiti.length, 0);
});

test('cucù morto: i tempi dell’accusa li tiene il tavolo e il turno non si ferma', () => {
  const s = fai(rigged(MORTO5), [4, { type: 'sentito', a: 1 }]);
  assert.deepEqual([game.automatica(s).ms, game.automatica(s).seat, game.automatica(s).fisso], [VIVO_MS, 1, true]);
  assert.equal(game.automatica(fai(s, [1, { type: 'conferma', da: 4, si: false }])).ms, ARBITRO_MS);
  assert.equal(s.turn, 0);
  assert.equal(fai(s, [0, { type: 'tengo' }]).turn, 1, 'chi è di turno gioca anche con un’accusa aperta');
  for (const type of ['chiama', 'sentito', 'conferma', 'giudica', 'decidi', 'scade', 'pronostico']) assert.ok(game.aParte({ type }));
  for (const type of ['tengo', 'scambio', 'mazzo', 'avanti']) assert.ok(!game.aParte({ type }));
  // a fine mano prima si decide l'accusa, poi si ridà
  const fine = fai(s, ...[0, 1, 2, 3].map((p) => [p, { type: 'tengo' }]));
  assert.equal(fine.phase, 'scoperta');
  assert.ok(!game.legal(fine, 0).some((a) => a.type === 'avanti'));
  const dopo = fai(fine, [1, { type: 'conferma', da: 4, si: true }]);
  assert.equal(dopo.lives[4], 1);
  assert.ok(game.legal(dopo, 0).some((a) => a.type === 'avanti'));
  assert.deepEqual(game.automatica(dopo).action, { type: 'avanti', daSe: true });
  assert.ok(game.automatica(dopo).ms >= LEGGI_MS && game.automatica(dopo).conPersone);
});

test('cucù morto: chi rientra al posto di un altro non viene a sapere la carta che quello aveva dato via', () => {
  let s = rigged({ ...MORTO5, lives: [3, 1, 3, 3, 0] });
  s = fai(s, [0, { type: 'tengo' }], [1, { type: 'scambio' }]);
  assert.equal(game.view(s, 1).ceduta, 'S6');
  s = fai(s, [4, { type: 'sentito', a: 1 }], [1, { type: 'conferma', da: 4, si: true }]);
  assert.equal(game.view(s, 4).card, 'B7', 'la carta passa a chi rientra');
  assert.equal(game.view(s, 4).ceduta, null);
  assert.ok(!JSON.stringify(game.view(s, 4)).includes('"S6"'), 'quella data al vicino no');
  assert.equal(game.view(s, 1).card, null);
});

test('cucù: il pronostico di chi è fuori resta segreto fino alla scoperta e non cambia la partita', () => {
  let s = rigged({ seats: 5, lives: [3, 3, 3, 3, 0], dealer: 3, cards: ['C5', 'S6', 'B7', 'D2'] });
  s = fai(s, [4, { type: 'pronostico', a: 1 }], [4, { type: 'pronostico', a: 3 }]);
  assert.equal(game.view(s, 4).pronostico, 3);
  for (const seat of [null, 0, 1, 2, 3]){ const v = game.view(s, seat); assert.ok(!v.pronostico && !v.pronostici, `${seat} non lo vede`); }
  assert.throws(() => game.apply(s, 0, { type: 'pronostico', a: 1 }), RuleError, 'chi gioca non fa pronostici');
  s = fai(s, ...[0, 1, 2, 3].map((p) => [p, { type: 'tengo' }]));
  assert.deepEqual(s.summary.pronostici, [{ da: 4, a: 3, giusto: true }]);
  assert.deepEqual(s.lives, [3, 3, 3, 2, 0], 'nessuna vita per chi indovina');
  assert.deepEqual(game.view(s, null).veggenti, [0, 0, 0, 0, 1]);
  assert.match(ui.hand(stDi(s, 4)), /Avevi detto Gioc 3: hai indovinato!/);
});

test('cucù: tutti pari all’ultima vita — «Rientrano tutti» vale una volta sola, «Vince il mazziere» solo se è tra i pari', () => {
  const pari = { cards: [null, 'S2', 'C2', null], lives: [0, 1, 1, 0], dealer: 2 };
  const s = run(rigged({ ...pari, options: { ultimaParita: OPT.tutti } }), [[1, 'tengo'], [2, 'tengo']]);
  assert.deepEqual(s.lives, [1, 1, 1, 1]);
  assert.deepEqual(s.summary.rientrano, [0, 3]);
  assert.equal(s.final, false);
  assert.match(ui.table(stDi(s)), /Tutti in gioco!/);
  const dopo = game.apply(s, 0, { type: 'avanti' });
  assert.equal(dopo.order.length, 4, 'la mano dopo giocano tutti');
  // la seconda volta nella stessa partita si rigioca
  const due = structuredClone(dopo);
  Object.assign(due, { lives: [0, 1, 1, 0], cards: [null, 'S2', 'C2', null], order: [1, 2], dealer: 2, turn: 1, shown: [false, false, false, false] });
  const r = run(due, [[1, 'tengo'], [2, 'tengo']]);
  assert.ok(r.summary.replay && !r.summary.rientrano);
  const m = run(rigged({ ...pari, options: { ultimaParita: OPT.mazziere } }), [[1, 'tengo'], [2, 'tengo']]);
  assert.ok(m.final); assert.deepEqual(m.summary.winners, [2]);
  assert.match(ui.hand(stDi(m, 2)), /Hai vinto!/);
});

test('cucù: i tre regolamenti si possono scegliere e ognuno cambia le regole che dice', () => {
  const r = game.regolamenti;
  assert.deepEqual(Object.keys(r), ['casa', 'morto', 'classico']);
  for (const x of Object.values(r)){
    assert.ok(x.nome && x.frase);
    for (const [k, val] of Object.entries(x.valori)) assert.ok(game.options[k].values.includes(val), `${x.nome}: ${k}`);
    assert.doesNotThrow(() => resolveOptions(game, x.valori));
  }
  assert.deepEqual(resolveOptions(game, r.casa.valori), resolveOptions(game, {}), '«Di casa» sono le regole di partenza');
});

test('cucù: partite intere a caso con ogni regolamento — le vite non si creano, le viste non dicono le carte, la fine arriva', () => {
  for (const reg of ['morto', 'classico', 'casa']) for (let k = 1; k <= 12; k++){
    const n = 4 + (k % 5), options = { ...game.regolamenti[reg].valori, vite: 1 + (k % 3), ...(k % 4 === 0 ? { girata: GIRATA.ognuno } : {}) };
    const m = createMatch(game, { seats: n, seed: seedOf(k * 31), options }), rng = createRng(seedOf(k + 900));
    let guard = 0, rientri = 0;
    while (!m.status().over && guard++ < 4000){
      const st = m.state(), tutte = st.lives.reduce((a, b) => a + b, 0);
      if (guard % 7 === 0 && st.phase === 'giro') for (const seat of [null, ...seatsOf(n)]){
        const v = m.view(seat), json = JSON.stringify(v);
        st.cards.forEach((c, p) => { if (c && !st.shown[p] && p !== seat && v.ceduta !== c && !(st.cut === c)) assert.ok(!json.includes(`"${c}"`), `${reg}: la carta di ${p} nella vista di ${seat}`); });
        const html = ui.table(stFor(m, seat)) + ui.hand(stFor(m, seat));
        assert.ok(!/undefined|NaN/.test(html));
      }
      const chi = seatsOf(n).filter((p) => m.legal(p).length);
      const seat = rng.next() < 0.6 && m.status().turn != null ? m.status().turn : chi[rng.int(chi.length)], legal = m.legal(seat);
      const a = legal[rng.int(legal.length)];
      m.act(seat, a);
      const ora = m.state();
      if (game.aParte(a)) assert.equal(ora.lives.reduce((x, y) => x + y, 0), tutte, 'una vita passa di mano, non nasce');
      rientri = ora.rientri.length;
    }
    assert.ok(m.status().over, `${reg} ${k}: finita in ${guard} mosse`);
    const res = m.status().result;
    assert.equal(new Set(res.ranking).size, n);
    assert.equal(res.rientri?.length || 0, rientri, 'il risultato racconta i rientri');
    if (reg !== 'morto') assert.equal(rientri, 0);
    const again = replay(game, { seats: n, options: m.options, seed: seedOf(k * 31), log: m.log() });
    assert.deepEqual(again.status(), m.status());
  }
});

test('cucù: lo stato di una partita cominciata prima del 22/12/2026 si legge e si gioca ancora', () => {
  const s = rigged({ cards: ['C2', 'S5', 'B9', 'D4'], lives: [3, 3, 3, 3] });
  for (const k of ['rientri', 'rientrati', 'veggenti', 'pronostici', 'accusato', 'ceduta']) delete s[k];
  const f = run(s, [[0, 'scambio'], [1, 'tengo'], [2, 'tengo'], [3, 'tengo']]);
  assert.equal(f.phase, 'scoperta');
  assert.doesNotThrow(() => ui.table(stDi(f)) + ui.hand(stDi(f, 0)));
  assert.equal(game.apply(f, 0, { type: 'avanti' }).hand, 2);
});
