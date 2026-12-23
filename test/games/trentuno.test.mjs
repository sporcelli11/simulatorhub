import test from 'node:test';
import assert from 'node:assert/strict';
import game, { punteggio, perSeme, valore, GIRO, PARI, RIENTRO, BUSSATA_MS, SCOPERTA_MAX, LEGGI_MS, ordineScoperta, tempiScoperta } from '../../games/trentuno/rules.js';
import { chooseMove } from '../../games/trentuno/bot.js';
import ui, { colsFor, candela, esito, giroMani, COLPO_MS } from '../../games/trentuno/ui.js';
import { createMatch, replay, RuleError, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40 } from '../../packages/engine/src/cards.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const seatsOf = (n) => Array.from({ length: n }, (_, i) => i);

/** Stato preparato: mani decise dalla prova; il mazzo è il resto delle 40 carte (o quello dato). */
function rigged({ seats = 3, options = {}, hands, pozzo = 'D2', stock, lives, dealer, turni = 1 }){
  const opts = resolveOptions(game, options);
  const s = structuredClone(game.setup({ seats, options: opts, rng: createRng(SEED) }));
  if (lives) s.lives = lives.slice();
  if (dealer != null) s.dealer = dealer;
  s.order = [];
  for (let k = 1; k <= seats; k++){ const p = (s.dealer + k) % seats; if (s.lives[p] > 0) s.order.push(p); }
  s.hands = hands.map((h, p) => (s.order.includes(p) ? h.slice() : []));
  s.pile = [pozzo];
  const used = new Set([...s.hands.flat(), pozzo]);
  s.stock = stock ? stock.slice() : deck40().filter((c) => !used.has(c));
  s.turni = Array(seats).fill(turni);
  s.knocker = null; s.coda = null; s.presa = null; s.pescata = null;
  s.phase = 'pesca'; s.turn = s.order[0]; s.summary = null; s.last = null; s.final = false; s.outOrder = [];
  return s;
}
const act = (s, seat, type, x = {}) => game.apply(s, seat, { type, ...x });
/** Un turno senza cambiare la mano: pesca dal mazzo e scarta la carta pescata. */
function passa(s, seat){
  const t = act(s, seat, 'pesca', { da: 'mazzo' });
  return act(t, seat, 'scarta', { card: t.pescata });
}
const BASSE = ['D4', 'C5', 'S6', 'B7', 'D5', 'C6', 'S7', 'B4', 'D6', 'C7', 'S4', 'B5'];   // pescate che non fanno 31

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

test('trentuno: il punteggio conta un seme solo; asso 11, figure 10', () => {
  assert.deepEqual(['C1', 'C8', 'C9', 'C10', 'C7', 'C2'].map(valore), [11, 10, 10, 10, 7, 2]);
  assert.equal(punteggio(['C1', 'C10', 'C8']), 31, 'asso, re e fante di coppe (Wikipedia)');
  assert.equal(punteggio(['D1', 'B1', 'S10']), 11, 'due assi di semi diversi e un re: 11 (Wikipedia)');
  assert.equal(punteggio(['D7', 'D6', 'S10']), 13);
  assert.equal(punteggio(['D2', 'C3', 'S4']), 4);
  assert.deepEqual(perSeme(['D7', 'D6', 'S10']), { D: 13, S: 10 });
});

test('trentuno: distribuzione da 2 a 8, tre carte a testa, una al pozzo, il mazzo basta', () => {
  for (let n = 2; n <= 8; n++){
    for (let k = 0; k < 20; k++){
      const s = createMatch(game, { seats: n, seed: seedOf(n * 100 + k) }).state();
      assert.equal(s.dealer, n - 1);
      assert.deepEqual(s.order, seatsOf(n));
      assert.ok(s.hands.every((h) => h.length === 3));
      assert.equal(s.pile.length, 1);
      assert.equal(s.stock.length, 40 - 3 * n - 1);
      assert.ok(s.stock.length >= 15, 'in 8 restano 15 carte');
      assert.equal(new Set([...s.stock, ...s.pile, ...s.hands.flat()]).size, 40, 'mazzo da 40 senza doppioni');
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'lo stato è solo JSON');
      if (s.phase !== 'pesca') continue;   // 31 con le carte appena date: la mano è già finita
      assert.deepEqual(s.lives, Array(n).fill(3));
      assert.equal(s.turn, 0, 'comincia chi sta dopo il mazziere');
    }
  }
  assert.throws(() => createMatch(game, { seats: 1, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 9, seed: SEED }), RuleError);
});

test('trentuno: il turno — si pesca dal mazzo o dal pozzo, poi si scarta; la carta del pozzo non si scarta subito', () => {
  let s = rigged({ hands: [['D7', 'C3', 'S4'], ['B2', 'B3', 'C4'], ['S2', 'S3', 'C2']], pozzo: 'D6', turni: 0 });
  assert.deepEqual(game.legal(s, 0), [{ type: 'pesca', da: 'mazzo' }, { type: 'pesca', da: 'pozzo' }], 'al primo giro non si bussa');
  assert.deepEqual(game.legal(s, 1), []);
  assert.throws(() => act(s, 1, 'pesca', { da: 'mazzo' }), RuleError);
  assert.throws(() => act(s, 0, 'scarta', { card: 'D7' }), /Prima pesca/);
  assert.throws(() => act(s, 0, 'bussa'), /primo giro/);
  s = act(s, 0, 'pesca', { da: 'pozzo' });
  assert.deepEqual(s.hands[0], ['D7', 'C3', 'S4', 'D6']);
  assert.equal(s.pile.length, 0);
  assert.deepEqual(game.legal(s, 0).map((a) => a.card), ['D7', 'C3', 'S4'], 'la carta presa dal pozzo è ferma (pagat)');
  assert.throws(() => act(s, 0, 'scarta', { card: 'D6' }), /non si scarta subito/);
  assert.throws(() => act(s, 0, 'pesca', { da: 'mazzo' }), /Hai già pescato/);
  assert.equal(game.view(s, 0).vincolo, 'La carta presa dal pozzo non si scarta subito.');
  s = act(s, 0, 'scarta', { card: 'S4' });
  assert.deepEqual(s.pile, ['S4']);
  assert.equal(s.turn, 1);
  assert.equal(s.phase, 'pesca');
  // dal mazzo: la carta pescata si può scartare
  const top = s.stock[0];
  s = act(s, 1, 'pesca', { da: 'mazzo' });
  assert.ok(game.legal(s, 1).some((a) => a.card === top));
  assert.equal(s.last.card, undefined, 'la carta pescata dal mazzo non è nel racconto della mossa');
});

test('trentuno: chi fa 31 mostra le carte, gli altri perdono una vita; anche al primo giro', () => {
  let s = rigged({ hands: [['C1', 'C10', 'S4'], ['B2', 'B3', 'D4'], ['S2', 'S3', 'D3']], pozzo: 'C8', turni: 0 });
  s = act(s, 0, 'pesca', { da: 'pozzo' });
  s = act(s, 0, 'scarta', { card: 'S4' });
  assert.equal(s.phase, 'scoperta');
  assert.equal(s.summary.motivo, 'trentuno');
  assert.deepEqual(s.summary.chi, [0]);
  assert.deepEqual(s.lives, [3, 2, 2]);
  assert.deepEqual(game.legal(s, 1), [{ type: 'avanti' }]);
  const v = game.view(s, null);
  assert.deepEqual(v.players[1].cards, ['B2', 'B3', 'D4'], 'a mano finita le carte sono scoperte');
  s = act(s, 2, 'avanti');
  assert.equal(s.hand, 2);
  assert.equal(s.dealer, 0, 'il mazzo passa al giocatore dopo');
});

test('trentuno: 31 con le carte appena date — si mostra subito; più d’uno: quelli sono salvi (pagat)', () => {
  let found = null;
  for (let k = 1; k < 3000 && !found; k++){
    const s = game.setup({ seats: 8, options: resolveOptions(game, {}), rng: createRng(seedOf(k)) });
    if (s.phase === 'scoperta') found = s;
  }
  assert.ok(found, 'qualche distribuzione dà 31');
  assert.equal(found.summary.motivo, 'trentuno');
  assert.ok(found.summary.chi.every((p) => punteggio(found.hands[p]) === 31));
  found.lives.forEach((l, p) => assert.equal(l, found.summary.chi.includes(p) ? 3 : 2));
});

test('trentuno: la bussata — ultimo giro, un turno a testa; il più basso perde una vita, a pari tutti', () => {
  let s = rigged({ seats: 4, hands: [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2'], ['C3', 'S2', 'B4']], stock: BASSE });
  s = passa(s, 0);
  assert.ok(game.legal(s, 1).some((a) => a.type === 'bussa'));
  s = act(s, 1, 'bussa');
  assert.equal(s.knocker, 1);
  assert.deepEqual(s.hands[1], ['B2', 'B3', 'C4'], 'chi bussa non pesca e non scarta (pagat)');
  assert.deepEqual(s.coda, [3, 0], 'dopo 2 giocano ancora 3 e 0');
  assert.equal(s.turn, 2);
  assert.ok(!game.legal(s, 2).some((a) => a.type === 'bussa'), 'non si bussa due volte');
  assert.throws(() => act(s, 2, 'bussa'), /ultimo giro/);
  assert.equal(game.view(s, null).knocker, 1, 'la TV dice chi ha bussato');
  s = passa(s, 2); s = passa(s, 3);
  assert.equal(s.phase, 'pesca');
  s = passa(s, 0);
  assert.equal(s.phase, 'scoperta');
  assert.equal(s.summary.motivo, 'bussata');
  assert.deepEqual(s.summary.scores, [13, 5, 20, 4]);
  assert.deepEqual(s.summary.losers, [3]);
  assert.deepEqual(s.lives, [3, 3, 3, 2]);
  // a pari, non con chi ha bussato: la perdono tutti
  let t = rigged({ seats: 4, hands: [['D7', 'D6', 'S4'], ['B10', 'B3', 'C4'], ['S3', 'S2', 'C2'], ['C3', 'S5', 'B4']], stock: BASSE });
  t = passa(t, 0); t = act(t, 1, 'bussa'); t = passa(t, 2); t = passa(t, 3); t = passa(t, 0);
  assert.deepEqual(t.summary.losers, [2, 3]);
  assert.deepEqual(t.lives, [3, 3, 2, 2]);
});

test('trentuno: varianti — bussare al primo giro, ultimo giro fino al mazziere', () => {
  const hands = [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2'], ['C3', 'S2', 'B4']];
  const primo = rigged({ seats: 4, hands, turni: 0, options: { primoGiro: true } });
  assert.ok(game.legal(primo, 0).some((a) => a.type === 'bussa'));
  // fino al mazziere (Wikipedia): bussa 1, giocano 2 e 3 (il mazziere), 0 non gioca più
  let s = rigged({ seats: 4, hands, stock: BASSE, options: { ultimoGiro: GIRO.mazziere } });
  s = passa(s, 0); s = act(s, 1, 'bussa');
  assert.deepEqual(s.coda, [3]);
  s = passa(s, 2); s = passa(s, 3);
  assert.equal(s.phase, 'scoperta');
  // bussa il mazziere: si scopre subito
  let d = rigged({ seats: 4, hands, stock: BASSE, options: { ultimoGiro: GIRO.mazziere } });
  d = passa(d, 0); d = passa(d, 1); d = passa(d, 2); d = act(d, 3, 'bussa');
  assert.equal(d.phase, 'scoperta');
  assert.deepEqual(d.summary.losers, [3], 'e il mazziere era il più basso');
});

test('trentuno: chi ha bussato è il più basso — alla pari (Wikipedia: lui solo; pagat: gli altri), da solo (1 o 2 vite)', () => {
  const pari = [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S3', 'S2', 'C2'], ['C10', 'C9', 'B4']];
  const gioca = (options, hands) => {
    let s = rigged({ seats: 4, hands, stock: BASSE, options });
    s = passa(s, 0); s = act(s, 1, 'bussa'); s = passa(s, 2); s = passa(s, 3); s = passa(s, 0);
    return s;
  };
  let s = gioca({}, pari);
  assert.deepEqual(s.summary.losers, [1], 'perde chi ha bussato');
  assert.deepEqual(s.lives, [3, 2, 3, 3]);
  s = gioca({ pariBussata: PARI.altri }, pari);
  assert.deepEqual(s.summary.losers, [2], 'chi ha bussato è salvo');
  assert.deepEqual(s.lives, [3, 3, 2, 3]);
  const solo = [['D7', 'D6', 'S4'], ['B2', 'D3', 'C4'], ['S3', 'S2', 'C2'], ['C10', 'C9', 'B4']];
  assert.deepEqual(gioca({}, solo).lives, [3, 2, 3, 3]);
  assert.deepEqual(gioca({ bussataBassa: 2 }, solo).lives, [3, 1, 3, 3]);
  // due vite a chi ne ha una: esce, senza andare sotto zero
  let u = rigged({ seats: 4, hands: solo, stock: BASSE, options: { bussataBassa: 2 }, lives: [3, 1, 3, 3] });
  u = passa(u, 0); u = act(u, 1, 'bussa'); u = passa(u, 2); u = passa(u, 3); u = passa(u, 0);
  assert.deepEqual(u.lives, [3, 0, 3, 3]);
  assert.deepEqual(u.summary.out, [1]);
});

test('trentuno: 31 dopo la bussata — chi ha bussato è al riparo (Wikipedia) oppure no (pagat)', () => {
  const hands = [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['C1', 'C10', 'S2']];
  const gioca = (options) => {
    let s = rigged({ hands, stock: ['D4', 'C8', 'S5'], options });
    s = passa(s, 0); s = act(s, 1, 'bussa');
    s = act(s, 2, 'pesca', { da: 'mazzo' });
    return act(s, 2, 'scarta', { card: 'S2' });
  };
  let s = gioca({});
  assert.equal(s.summary.motivo, 'trentuno');
  assert.deepEqual(s.lives, [2, 3, 3]);
  s = gioca({ coperto: false });
  assert.deepEqual(s.lives, [2, 2, 3]);
});

test('trentuno: mazzo finito (pagat) — dal pozzo, bussare o carte in tavola; tutti pari all’ultima vita: si rigioca', () => {
  let s = rigged({ hands: [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2']], stock: [] });
  assert.deepEqual(game.legal(s, 0), [{ type: 'pesca', da: 'pozzo' }, { type: 'bussa' }, { type: 'basta' }]);
  assert.throws(() => act(s, 0, 'pesca', { da: 'mazzo' }), /finito/);
  s = act(s, 0, 'pesca', { da: 'pozzo' });
  s = act(s, 0, 'scarta', { card: 'S4' });
  s = act(s, 1, 'basta');
  assert.equal(s.summary.motivo, 'mazzo');
  assert.deepEqual(s.summary.losers, [1]);
  assert.deepEqual(s.lives, [3, 2, 3]);
  assert.throws(() => act(rigged({ hands: [['D7'], ['B2'], ['S2']].map((h) => [...h, 'C3', 'C4'].slice(0, 3)) }), 0, 'basta'), /non è finito/);
  // gli ultimi due, una vita a testa, pari: nessuno perde, si ridanno le carte
  let r = rigged({ hands: [['D7', 'C3', 'S4'], ['B7', 'C2', 'S2'], []], stock: [], lives: [1, 1, 0], dealer: 1 });
  r = act(r, 0, 'basta');
  assert.ok(r.summary.replay);
  assert.deepEqual(r.lives, [1, 1, 0]);
  assert.equal(r.final, false);
  r = act(r, 0, 'avanti');
  assert.equal(r.dealer, 1, 'ridà le carte lo stesso mazziere');
  assert.equal(r.hands[2].length, 0, 'chi è fuori non riceve carte');
});

test('trentuno: eliminazione, vince l’ultimo rimasto', () => {
  let s = rigged({ hands: [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2']], stock: BASSE, lives: [1, 1, 2] });
  s = passa(s, 0); s = act(s, 1, 'bussa'); s = passa(s, 2); s = passa(s, 0);
  assert.deepEqual(s.summary.out, [1]);
  assert.equal(s.final, false);
  s = act(s, 0, 'avanti');
  assert.deepEqual(s.order, [2, 0], 'il mazzo passa a 0: comincia 2');
  assert.deepEqual(game.legal(s, 1), [], 'chi è fuori non gioca');
  let e = rigged({ hands: [['D7', 'D6', 'S4'], [], ['S10', 'S9', 'C2']], stock: BASSE, lives: [1, 0, 2], dealer: 0 });
  e = passa(e, 2); e = passa(e, 0); e = act(e, 2, 'bussa'); e = passa(e, 0);
  assert.ok(e.final);
  assert.equal(game.status(e).over, false, 'le carte restano in vista fino ad «avanti»');
  e = act(e, 0, 'avanti');
  const r = game.status(e).result;
  assert.deepEqual(r.winners, [2]);
  assert.deepEqual(r.ranking, [2, 0, 1]);
});

test('trentuno: le viste — mai le carte degli altri, mai il mazzo, mai la carta pescata dal mazzo', () => {
  for (let n = 2; n <= 8; n++){
    const m = createMatch(game, { seats: n, seed: seedOf(500 + n) });
    let guard = 0;
    while (!m.status().over && guard++ < 4000){
      const s = m.state();
      const coperta = s.phase !== 'scoperta';
      for (const seat of [null, ...seatsOf(n)]){
        const v = m.view(seat), txt = JSON.stringify(v);
        assert.equal(v.rng, undefined); assert.equal(v.stock, undefined); assert.equal(v.hands, undefined); assert.equal(v.pile, undefined);
        if (!coperta) continue;
        // pubbliche: la carta in cima al pozzo e, nel turno, quella appena presa dal pozzo
        const pubbliche = new Set([v.pozzo, s.presa].filter(Boolean));
        const mie = seat == null ? [] : s.hands[seat];
        for (const c of deck40()){
          if (pubbliche.has(c) || mie.includes(c)) continue;
          assert.ok(!txt.includes(`"${c}"`), `in ${n}, vista di ${seat}: si vede ${c}`);
        }
        if (seat == null){ assert.equal(v.mano, undefined); assert.equal(v.punti, undefined); assert.equal(v.pescata, undefined); }
        else assert.deepEqual(v.mano, s.hands[seat]);
      }
      const seat = m.status().turn ?? seatsOf(n).find((i) => m.legal(i).length);
      m.act(seat, chooseMove(m.view(seat), m.legal(seat), { level: 'normale', rnd: () => 0.5 }));
    }
    assert.ok(m.status().over, `in ${n} la partita finisce`);
  }
});

test('trentuno: il computer gioca partite intere da 2 a 8, a ogni livello e con ogni variante; si rifà dal registro', () => {
  const varianti = [{}, { primoGiro: true, ultimoGiro: GIRO.mazziere }, { coperto: false, pariBussata: PARI.altri, bussataBassa: 2 }];
  let k = 0;
  for (let n = 2; n <= 8; n++) for (const level of ['facile', 'normale', 'bravo']) for (const options of varianti){
    const seed = seedOf(++k);
    let x = k;
    const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    const m = createMatch(game, { seats: n, seed, options });
    const r = playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { level, rnd }));
    assert.equal(r.winners.length, 1);
    assert.ok(r.lives[r.winners[0]] > 0);
    assert.equal(r.lives.filter((l) => l > 0).length, 1);
    assert.deepEqual(r.ranking.slice().sort((a, b) => a - b), seatsOf(n));
    const again = replay(game, { seats: n, options, seed, log: m.log() });
    assert.deepEqual(again.state(), m.state(), 'stesso seme e stesse mosse: stessa partita');
  }
});

test('trentuno: il computer sceglie solo mosse valide, anche a caso e a mazzo finito', () => {
  let s = rigged({ hands: [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2']], stock: [] });
  for (const level of ['facile', 'normale', 'bravo']){
    const mv = chooseMove(game.view(s, 0), game.legal(s, 0), { level, rnd: () => 0.99 });
    assert.ok(game.legal(s, 0).some((a) => JSON.stringify(a) === JSON.stringify(mv)));
  }
  // con 30 in mano bussa; con asso e re e il fante sul pozzo prende il fante
  s = rigged({ hands: [['C10', 'C9', 'C8'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2']] });
  assert.deepEqual(chooseMove(game.view(s, 0), game.legal(s, 0), { rnd: () => 0.5 }), { type: 'bussa' });
  s = rigged({ hands: [['C1', 'C10', 'S4'], ['B2', 'B3', 'D4'], ['S2', 'S3', 'D3']], pozzo: 'C8' });
  assert.deepEqual(chooseMove(game.view(s, 0), game.legal(s, 0), { rnd: () => 0.5 }), { type: 'pesca', da: 'pozzo' });
  s = act(s, 0, 'pesca', { da: 'pozzo' });
  assert.deepEqual(chooseMove(game.view(s, 0), game.legal(s, 0), { rnd: () => 0.5 }), { type: 'scarta', card: 'S4' });
});

test('trentuno: interfaccia — la TV non disegna carte coperte, il telefono ha mazzo e pozzo sul panno, punti e «Bussa»', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(colsFor), [1, 2, 3, 4, 3, 3, 4, 4], 'in quattro una fila sola');
  const s = rigged({ seats: 4, hands: [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2'], ['C3', 'S2', 'B4']], pozzo: 'D2' });
  const members = seatsOf(4).map((seat) => ({ seat, name: `G${seat}`, bot: false, on: true }));
  const stOf = (seat) => ({ view: game.view(s, seat), legal: seat == null ? [] : game.legal(s, seat), me: seat == null ? null : { seat }, table: { members, game: 'trentuno' }, status: game.status(s) });
  const tv = ui.table(stOf(null));
  assert.ok(tv.includes('data-card="D2"'), 'il pozzo si vede');
  for (const c of s.hands.flat()) assert.ok(!tv.includes(`"${c}"`), `la TV non disegna ${c}`);
  assert.match(ui.moment(stOf(null)), /pesca/);
  const mia = ui.hand(stOf(0), null);
  for (const c of s.hands[0]) assert.ok(mia.includes(`data-card="${c}"`));
  for (const c of [...s.hands[1], ...s.hands[2], ...s.hands[3]]) assert.ok(!mia.includes(`"${c}"`));
  // mazzo e pozzo stanno sul panno, una volta sola, e si toccano o si trascinano da lì
  const panno = ui.table(stOf(0), null), tutto = panno + mia;
  for (const k of ['mazzo', 'pozzo']){
    assert.equal(tutto.split(`data-act="${k}"`).length - 1, 1, `${k} una volta sola`);
    assert.match(panno, new RegExp(`data-trascina="${k}" data-act="${k}"`));
  }
  for (const c of [...s.hands[1], ...s.hands[2], ...s.hands[3]]) assert.ok(!panno.includes(`"${c}"`));
  assert.match(mia, /data-act="bussa"/);
  assert.match(mia, /<b>13<\/b> <span>a denari<\/span> <small>4 a spade<\/small>/, 'un numero grande, gli altri semi piccoli');
  assert.ok(!(ui.table(stOf(1)) + ui.hand(stOf(1), null)).includes('data-act="mazzo"'), 'fuori turno niente da toccare');
  assert.ok(!tv.includes('data-act='), 'sulla TV non si tocca niente');
  assert.deepEqual(ui.act(stOf(0), 'mazzo'), { type: 'pesca', da: 'mazzo' });
  assert.equal(ui.act(stOf(1), 'bussa'), null);
  assert.deepEqual(ui.bersagli(stOf(0), ['pozzo']), ['mano']);
  assert.deepEqual(ui.lascia(stOf(0), ['pozzo'], 'mano'), { action: { type: 'pesca', da: 'pozzo' }, sel: null });
  // dopo la pesca: le carte si toccano per scartare, quella del pozzo è ferma
  const t = act(s, 0, 'pesca', { da: 'pozzo' });
  const st2 = { ...stOf(0), view: game.view(t, 0), legal: game.legal(t, 0) };
  assert.deepEqual(ui.tap(st2, 'S4', 'S4'), { action: { type: 'scarta', card: 'S4' }, sel: null });
  assert.equal(ui.tap(st2, 'D2', null).action, undefined, 'la carta ferma non si scarta');
  assert.deepEqual(ui.bersagli(st2, ['S4']), ['pozzo']);
  assert.deepEqual(ui.bersagli(st2, ['D2']), []);
  assert.match(ui.table(st2, null), /data-drop="pozzo"/);
  // sotto ogni carta che si può scartare, quanti punti restano; il momento lo dice per quella scelta
  assert.deepEqual([...ui.hand(st2, null).matchAll(/tr-restano"><b>(\d+)<\/b>/g)].map((m) => Number(m[1])), [8, 9, 15]);
  assert.match(ui.hand(st2, 'S4'), /Ti restano 15 punti/);
});

test('trentuno: si bussa con due colpi — uno solo non manda niente, il secondo vale entro due secondi', () => {
  const s = rigged({ seats: 4, hands: H4, stock: BASSE }), st = stDi(s, 0);
  const uno = ui.act(st, 'bussa', null, null, 1000);
  assert.deepEqual(uno, { sel: { colpo: 1000 } }, 'nessuna mossa');
  assert.deepEqual(ui.keep(st, uno.sel), uno.sel);
  assert.match(ui.hand(st, uno.sel), /Ancora uno/);
  assert.ok(!ui.hand(st, null).includes('Ancora uno'));
  assert.deepEqual(ui.act(st, 'bussa', uno.sel, null, 1000 + COLPO_MS), { action: { type: 'bussa' }, sel: null });
  assert.deepEqual(ui.act(st, 'bussa', uno.sel, null, 1001 + COLPO_MS), { sel: { colpo: 1001 + COLPO_MS } }, 'troppo tardi: è di nuovo il primo');
  assert.equal(ui.keep(stDi(act(s, 0, 'pesca', { da: 'mazzo' }), 0), uno.sel), null, 'pescata una carta non si bussa più');
  assert.match(ui.hand(st, null), /aria-label="Bussa\. Servono due colpi"/);
});

// ---------- regia del tavolo (13 §5): passo e ultimo giro, pozzo, bussata, mani che si girano, mazzo finito ----------

const H4 = [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2'], ['C3', 'S2', 'B4']];
/** Otto mani tutte diverse, mazzo finito: il più basso è G4 con 6. */
const OTTO = [['C10', 'C9', 'C8'], ['S10', 'S9', 'S5'], ['B10', 'B9', 'B5'], ['D10', 'D9', 'D5'], ['C6', 'S2', 'B3'], ['C7', 'C4', 'D2'], ['S7', 'S6', 'D3'], ['B7', 'B6', 'D4']];
const H3 = [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2']];
/** Lo stato come lo riceve uno schermo: la TV (seat null) o il telefono di quel posto. */
const stDi = (s, seat = null) => ({ view: game.view(s, seat), legal: seat == null ? [] : game.legal(s, seat), me: seat == null ? null : { seat },
  table: { members: seatsOf(s.n).map((p) => ({ seat: p, name: `G${p}`, bot: false, on: true })), game: 'trentuno' }, status: game.status(s) });
/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto, carte }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Dove sta il segno con quel titolo: 'mazzo', 'pozzo', il numero della casella nella pagina, o null. */
function dove(html, titolo){
  const i = html.indexOf(`data-titolo="${titolo}"`);
  if (i < 0) return null;
  if (i < html.indexOf('class="tr-giocatori')) return i > html.indexOf('class="tr-pila tr-pozzo"') ? 'pozzo' : i > html.indexOf('class="tr-pila tr-mazzo"') ? 'mazzo' : 'testa';
  return [...html.matchAll(/<div class="tr-posto[ "]/g)].filter((m) => m.index < i).length - 1;
}
/** Le caselle dei posti, nell'ordine della pagina (ognuna con le sue classi in testa). */
const posti = (html) => html.split(/<div class="tr-posto[ "]/).slice(1);
/** Il browser finto: il giro di una mano dura come sulla TV (--dur-3 400 ms). */
function conIlGiro(fn){
  globalThis.getComputedStyle = () => ({ getPropertyValue: (k) => (k === '--dur-3' ? '400ms' : '') });
  globalThis.document = { documentElement: {} };
  try { return fn(); } finally { delete globalThis.getComputedStyle; delete globalThis.document; }
}

test('trentuno regia: il momento dice il passo e, dopo la bussata, anche l’ultimo giro', () => {
  let s = rigged({ seats: 4, hands: H4, stock: BASSE });
  assert.match(ui.moment(stDi(s)), /<small>pesca<\/small>$/);
  assert.match(ui.moment(stDi(act(s, 0, 'pesca', { da: 'mazzo' }))), /<small>scarta<\/small>$/);
  s = passa(s, 0); s = act(s, 1, 'bussa');
  assert.match(ui.moment(stDi(s)), /<small>pesca · ultimo giro<\/small>$/);
  assert.match(ui.hand(stDi(s, 2), null), /<small>pesca · ultimo giro<\/small>/);
  const t = act(s, 2, 'pesca', { da: 'mazzo' });
  assert.match(ui.moment(stDi(t)), /<small>scarta · ultimo giro<\/small>$/);
  assert.match(ui.hand(stDi(t, 2), null), /<small>scarta · ultimo giro<\/small>/);
  assert.match(ui.hand(stDi(t, 3), null), /<small>ultimo giro<\/small>/, 'chi aspetta legge solo l’ultimo giro');
});

test('trentuno regia: «Prende dal pozzo» con la carta al pozzo (livello 2), finché è l’ultima mossa; niente dal mazzo', () => {
  const s = rigged({ seats: 4, hands: H4, pozzo: 'D2' });
  const t = act(s, 0, 'pesca', { da: 'pozzo' });
  const tv = ui.table(stDi(t));
  assert.deepEqual(segni(tv), [{ k: `scena-tr-pozzo-1-${t.last.n}`, livello: '2', titolo: 'Prende dal pozzo', sotto: 'G0', carte: 'D2' }]);
  assert.equal(dove(tv, 'Prende dal pozzo'), 'pozzo');
  assert.deepEqual(segni(ui.table(stDi(t, 2))), [], 'sui telefoni lo dice la riga sotto le pile');
  assert.match(ui.table(stDi(t, 2)), /G0 prende dal pozzo/);
  assert.match(tv, /class="tr-pila tr-pozzo" data-evita/, 'nessuna scena copre il pozzo');
  assert.deepEqual(segni(ui.table(stDi(act(s, 0, 'pesca', { da: 'mazzo' })))), [], 'dal mazzo niente scena');
  assert.deepEqual(segni(ui.table(stDi(act(t, 0, 'scarta', { card: 'S4' })))), [], 'dopo lo scarto non è più l’ultima mossa');
});

test('trentuno regia: la bussata ferma la stanza; una candela accesa per chi deve ancora giocare', () => {
  let s = rigged({ seats: 4, hands: H4, stock: BASSE });
  const accese = (x) => seatsOf(4).filter((p) => candela(game.view(x, null), p) === 'accesa');
  assert.ok(!ui.table(stDi(s)).includes('Ultimo giro'), 'prima della bussata niente');
  assert.ok(!ui.table(stDi(s)).includes('tr-candela'));
  s = passa(s, 0);
  assert.equal(game.pausa(s), 0, 'dopo uno scarto non si aspetta');
  s = act(s, 1, 'bussa');
  assert.ok(game.pausa(s) >= 2000 && game.pausa(s) === BUSSATA_MS);
  assert.deepEqual(s.coda, [3, 0]);
  const tv = ui.table(stDi(s));
  assert.equal((tv.match(/Ultimo giro/g) || []).length, 1);
  assert.match(tv, /class="tr-bussata" data-k="tr-bussata-1">[\s\S]*Bussa G1/);
  assert.match(ui.table(stDi(s, 1)), /Hai bussato/);
  assert.match(posti(tv)[1], /tr-pugno" role="img" aria-label="Ha bussato"/, 'chi ha bussato ha il pugno');
  // candele accese: chi è di turno più la coda
  for (const chi of [2, 3, 0]){
    assert.deepEqual(accese(s), [...s.coda, s.turn].sort());
    assert.equal(posti(ui.table(stDi(s))).filter((x) => x.includes('tr-candela tr-accesa')).length, s.coda.length + 1);
    assert.match(ui.table(stDi(s)), /data-k="tr-bussata-1"/, 'resta nella pagina: la mossa dopo non la interrompe');
    s = passa(s, chi);
  }
  assert.equal(s.phase, 'scoperta');
  const fine = ui.table(stDi(s));
  assert.ok(!/Ultimo giro|tr-candela|tr-bussata/.test(fine), 'a fine mano niente');
  assert.match(posti(fine)[1], /tr-pugno/, 'chi ha bussato resta segnato');
});

test('trentuno regia: «Ultima vita» su chi ha una vita sola, finché si gioca la mano', () => {
  const s = rigged({ hands: H3, stock: BASSE, lives: [1, 3, 0] });
  const tv = ui.table(stDi(s));
  assert.deepEqual(posti(tv).map((x) => x.includes('Ultima vita')), [true, false, false], 'chi è fuori non ce l’ha');
  assert.ok(tv.includes('<span class="stato-etichetta tono-errore targhetta tr-ultima-vita"><span>Ultima vita</span></span>'));
  assert.deepEqual(posti(ui.table(stDi(s, 1))).map((x) => x.includes('Ultima vita')), [false, true], 'sul telefono di G1: G2, poi G0');
  const r = passa(act(passa(s, 0), 1, 'bussa'), 0);
  assert.equal(r.phase, 'scoperta');
  assert.ok(!ui.table(stDi(r)).includes('Ultima vita'), 'a fine mano parlano le vite perse');
});

test('trentuno regia: «Mazzo finito» al mazzo (livello 2) se la mano finisce per il mazzo, anche mentre le carte si girano', () => {
  let s = rigged({ hands: H3, stock: [] });
  s = act(s, 0, 'pesca', { da: 'pozzo' }); s = act(s, 0, 'scarta', { card: 'S4' });
  const prima = s;
  s = act(s, 1, 'basta');
  assert.equal(s.summary.motivo, 'mazzo');
  const tv = ui.table(stDi(s));
  assert.deepEqual(segni(tv).filter((x) => x.titolo === 'Mazzo finito'), [{ k: 'scena-tr-mazzo-1', livello: '2', titolo: 'Mazzo finito' }]);
  assert.equal(dove(tv, 'Mazzo finito'), 'mazzo');
  assert.ok(segni(ui.table(stDi(s, 2))).some((x) => x.titolo === 'Mazzo finito'), 'anche sui telefoni');
  conIlGiro(() => {
    const [giro, fine] = ui.frames(stDi(prima), stDi(s));
    assert.deepEqual(segni(ui.table(giro.state)).map((x) => x.titolo), ['Mazzo finito'], 'mentre le carte si girano');
    assert.deepEqual(segni(ui.table(fine.state)).filter((x) => x.titolo === 'Mazzo finito').map((x) => x.k), ['scena-tr-mazzo-1'], 'stessa chiave: non si ripete');
  });
  // a mazzo finito dopo la bussata la mano finisce per la bussata: niente scena
  let k = rigged({ hands: H3, stock: [] });
  k = act(k, 0, 'bussa'); k = act(k, 1, 'basta'); k = act(k, 2, 'basta');
  assert.equal(k.summary.motivo, 'bussata');
  assert.ok(!segni(ui.table(stDi(k))).some((x) => x.titolo === 'Mazzo finito'));
});

test('trentuno regia: la scoperta — una mano alla volta, chi ha bussato per ultimo, il cuore salta sul più basso', () => {
  let s = rigged({ seats: 4, hands: H4, stock: BASSE });
  s = passa(s, 0); s = act(s, 1, 'bussa'); s = passa(s, 2); s = passa(s, 3);
  const prima = s;
  s = passa(s, 0);
  assert.deepEqual(s.summary.losers, [3]);
  // senza browser (meno movimento: durata 0) niente giro
  assert.deepEqual(ui.frames(stDi(prima), stDi(s)), [{ state: stDi(s), ms: 0 }]);
  assert.deepEqual(ui.frames(null, stDi(s)), [{ state: stDi(s), ms: 0 }]);
  conIlGiro(() => {
    const fr = ui.frames(stDi(prima), stDi(s));
    assert.equal(fr.length, 2);
    const [giro, fine] = fr, { ritardi, cuori } = giro.state.view.gira;
    assert.equal(giro.ms, game.pausa(s), 'gli stessi tempi del tavolo');
    assert.ok(giro.ms <= SCOPERTA_MAX);
    assert.equal(Object.entries(ritardi).sort((a, b) => b[1] - a[1])[0][0], '1', 'chi ha bussato è l’ultimo');
    // il cuore: su ogni posto che finora è il più basso, finché un altro non scende sotto
    let basso = Infinity;
    const attesi = [];
    for (const p of ordineScoperta(s.order, 1)) if (s.summary.scores[p] <= basso){ basso = s.summary.scores[p]; attesi.push(p); }
    assert.deepEqual(Object.keys(cuori).map(Number).sort(), attesi.sort());
    assert.deepEqual(Object.keys(cuori).filter((p) => cuori[p][1] == null).map(Number), s.summary.losers, 'si ferma su chi perde');
    assert.deepEqual(giro.state.legal, []);
    assert.equal(giro.state.view.summary, null);
    assert.deepEqual(giro.state.view.players.map((p) => p.lives), [3, 3, 3, 3], 'le vite di prima della mano');
    const html = ui.table(giro.state);
    assert.equal((html.match(/ data-gira /g) || []).length, 4);
    assert.match(html, new RegExp(`data-k="tr-gira-1-3" style="--tr-ritardo: ${ritardi[3]}ms"`));
    assert.ok(!/tr-perde|tr-vince|tr-delta/.test(html), 'chi perde si dice dopo il giro');
    assert.equal(ui.moment(giro.state), 'Si girano le carte');
    assert.match(html, /<div class="tr-ultima"><\/div>/, 'la riga aspetta il riepilogo');
    // il telefono: la sua mano non è al tavolo ma i tempi sono quelli della TV; niente da toccare
    const [tel] = ui.frames(stDi(prima, 1), stDi(s, 1));
    assert.deepEqual(tel.state.view.gira, giro.state.view.gira);
    assert.equal((ui.table(tel.state).match(/ data-gira /g) || []).length, 3);
    const mano = ui.hand(tel.state, null);
    assert.match(mano, /Si girano le carte/);
    assert.ok(!mano.includes('data-act'));
    // poi il riepilogo, con gli stessi ritardi (la carta non rifà il giro)
    assert.equal(fine.ms, 0);
    assert.deepEqual(fine.state.view.gira, giro.state.view.gira);
    const f = ui.table(fine.state);
    assert.match(posti(f)[3], /^[^>]*tr-perde/);
    assert.ok(!f.includes('Salvo'), 'chi è salvo non ha una scritta');
    assert.equal(ui.moment(fine.state), 'Tra poco si ridanno le carte');
    // un altro aggiornamento della stessa mano: niente giro nuovo
    const ancora = ui.frames(fine.state, stDi(s));
    assert.equal(ancora.length, 1);
    assert.deepEqual(ancora[0].state.view.gira, fine.state.view.gira);
    // la mano dopo: niente
    const dopo = act(s, 0, 'avanti');
    assert.deepEqual(ui.frames(fine.state, stDi(dopo)), [{ state: stDi(dopo), ms: 0 }]);
  });
});

test('trentuno regia: la scoperta sta in 4 secondi da 2 a 8, anche dopo un 31; se chiude la bussata prima c’è il pugno', () => {
  for (let n = 2; n <= 8; n++) for (const svelto of [false, true]){
    const t = tempiScoperta(n, { svelto });
    assert.equal(t.ritardi.length, n);
    assert.ok(t.tot <= SCOPERTA_MAX, `in ${n}: ${t.tot}`);
    for (let k = 1; k < n; k++) assert.ok(t.ritardi[k] > t.ritardi[k - 1]);
  }
  assert.deepEqual(ordineScoperta([2, 3, 0, 1], 3, [0]), [0, 2, 1, 3], 'il 31 per primo, chi ha bussato per ultimo');
  // «si arriva al mazziere» e bussa il mazziere: la bussata chiude la mano
  let s = rigged({ hands: H3, stock: BASSE, options: { ultimoGiro: GIRO.mazziere, primoGiro: true } });
  s = passa(s, 0); s = passa(s, 1);
  const prima = s;
  s = act(s, 2, 'bussa');
  assert.equal(s.phase, 'scoperta');
  const g = giroMani(stDi(prima), stDi(s), 400);
  assert.equal(Math.min(...Object.values(g.gira.ritardi)), BUSSATA_MS);
  assert.equal(g.tot, game.pausa(s));
});

test('trentuno regia: il perché, in poche parole — pari, al riparo; e «Sei salvo per 2 punti» sul telefono', () => {
  const pari = [['C2', 'D2', 'S10'], ['B10', 'C3', 'D3'], ['C10', 'C7', 'D4']];
  const gioca = (options) => { let s = rigged({ hands: pari, stock: ['D5', 'B4'], options: { primoGiro: true, ...options } });
    s = act(s, 0, 'bussa');
    for (const [p, c] of [[1, 'D5'], [2, 'B4']]){ s = act(s, p, 'pesca', { da: 'mazzo' }); s = act(s, p, 'scarta', { card: c }); }
    return s; };
  let s = gioca({});
  assert.deepEqual(s.summary.losers, [0]);
  assert.deepEqual(esito(stDi(s)), { chi: 'Perde G0', perche: 'Parità: perde chi ha bussato', poi: [] });
  assert.match(ui.hand(stDi(s, 0), null), /Perdi una vita/);
  assert.match(ui.hand(stDi(s, 1), null), /Sei salvo</);
  assert.match(ui.hand(stDi(s, 2), null), /Sei salvo per 7 punti/);
  s = gioca({ pariBussata: PARI.altri });
  assert.deepEqual(esito(stDi(s)), { chi: 'Perde G1', perche: 'Parità: chi ha bussato è salvo', poi: [] });
  // chi perde si vede sul telefono anche in otto: nessuna fila che scorre, tutte le targhe nella griglia
  let o = rigged({ seats: 8, hands: OTTO, stock: [], options: { primoGiro: true } });
  o = act(o, 0, 'bussa');
  for (let p = 1; p < 8; p++) o = act(o, p, 'basta');
  const tel = ui.table(stDi(o, 0));
  assert.equal(posti(tel).length, 7);
  assert.ok(!tel.includes('t-striscia'));
  assert.equal(posti(tel).filter((x) => /^[^>]*tr-perde/.test(x)).length, o.summary.losers.filter((p) => p !== 0).length);
});

// ---------- l'ultimo giro intero (22/12/2026) ----------

test('trentuno: a mazzo finito, dopo la bussata, «Passo» passa: tutti giocano il loro ultimo turno', () => {
  let s = rigged({ hands: H3, stock: [], options: { primoGiro: true } });
  assert.match(ui.hand(stDi(s, 0), null), /data-act="basta">Carte in tavola</);
  s = act(s, 0, 'bussa');
  assert.match(ui.hand(stDi(s, 1), null), /data-act="basta">Passo</);
  s = act(s, 1, 'basta');
  assert.deepEqual([s.phase, s.turn], ['pesca', 2], 'la mano non finisce');
  assert.match(ui.table(stDi(s)), /G1 passa/);
  s = act(s, 2, 'basta');
  assert.deepEqual([s.phase, s.summary.motivo], ['scoperta', 'bussata']);
  // senza bussata chiude per tutti, come prima
  const t = act(rigged({ hands: H3, stock: [] }), 0, 'basta');
  assert.deepEqual([t.phase, t.summary.motivo], ['scoperta', 'mazzo']);
});

test('trentuno: in mille partite da 8, dopo ogni bussata senza 31 ogni posto in coda ha giocato', { timeout: 120000 }, () => {
  let x = 1, bussate = 0;
  const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  for (let k = 0; k < 1000; k++){
    let s = game.setup({ seats: 8, options: resolveOptions(game, {}), rng: createRng(seedOf(9000 + k)) }), attesi = null;
    // tre mani a partita: bastano, e la prova resta svelta
    while (s.hand <= 3 && s.phase !== 'over'){
      if (s.phase === 'scoperta'){
        if (attesi && s.summary.motivo !== 'trentuno'){ assert.deepEqual([...attesi], []); bussate++; }
        attesi = null; s = game.apply(s, 0, { type: 'avanti' }); continue;
      }
      const p = s.turn, a = chooseMove(game.view(s, p), game.legal(s, p), { rnd });
      s = game.apply(s, p, a);
      if (a.type === 'bussa') attesi = new Set(s.order.filter((q) => q !== p)); else if (a.type !== 'pesca') attesi?.delete(p);
    }
  }
  assert.ok(bussate > 1500, `bussate guardate: ${bussate}`);
});

// ---------- la mano nuova da sola ----------

test('trentuno: le carte si ridanno da sole; chi ospita può andare avanti prima; una partita già iniziata continua', () => {
  let s = rigged({ hands: H3, stock: [] });
  assert.equal(game.automatica(s), null);
  s = act(s, 0, 'basta');
  const a = game.automatica(s);
  assert.equal(a.ms, LEGGI_MS);
  assert.ok(a.conPersone && a.chiave === 'mano 1');
  for (const p of seatsOf(3)) assert.ok(game.legal(s, p).some((m) => m.type === 'avanti' && !m.daSe), 'il pulsante resta a tutti');
  assert.deepEqual(ui.act(stDi(s, a.seat), 'avanti'), { type: 'avanti' }, 'il pulsante non è la mossa del tavolo');
  assert.equal(game.apply(s, a.seat, a.action).hand, 2);
  // uno stato salvato prima dell'aggiornamento non ha il campo dei numeri né l'opzione
  const vecchio = structuredClone(s);
  delete vecchio.numeri; delete vecchio.options.rientro;
  for (const p of [null, 0]) assert.equal(game.view(vecchio, p).rientro, undefined);
  assert.equal(game.apply(vecchio, 0, { type: 'avanti' }).phase, 'pesca');
  assert.ok(ui.table(stDi(vecchio)) && ui.hand(stDi(vecchio, 0), null));
});

test('trentuno: senza la variante del rientro la vista non ha campi nuovi (l’impronta delle viste resta quella)', () => {
  const s = act(rigged({ hands: H3, stock: [] }), 0, 'basta');
  assert.deepEqual(Object.keys(game.view(s, 0)).sort(), ['coda', 'dealer', 'final', 'hand', 'knocker', 'last', 'lives', 'mano', 'maxLives', 'order', 'pescata', 'phase', 'players', 'pozzo', 'pozzoCount', 'presa', 'punteggio', 'punti', 'seat', 'seats', 'stockCount', 'summary', 'turn', 'vincolo']);
  assert.deepEqual(Object.keys(s.summary).sort(), ['before', 'chi', 'delta', 'hand', 'hands', 'knocker', 'losers', 'low', 'motivo', 'out', 'pari', 'replay', 'scores', 'winners']);
});

// ---------- chi è fuori può rientrare (Wikipedia, variante `rientro`) ----------

/** Cinque posti, il 3 e il 4 sono fuori; il più basso della mano è G0 con 13. */
const conRientro = (lives = [3, 3, 3, 0, 0], options = {}) => {
  const s = rigged({ seats: 5, hands: [['D7', 'D6', 'S4'], ['B10', 'B9', 'C4'], ['S10', 'S9', 'C2'], [], []], stock: [], lives, options: { rientro: true, primoGiro: true, ...options } });
  s.numeri = Array(5).fill(null); s.outOrder = [[4], [3]];
  return s;
};
const chiudi = (s) => { let t = act(s, 0, 'bussa'); t = act(t, 1, 'basta'); return act(t, 2, 'basta'); };

test('trentuno: rientro — il numero è segreto fino alla scoperta; chi l’ha preso rientra con una vita', () => {
  let s = conRientro();
  assert.equal(game.legal(s, 3).length, RIENTRO.a - RIENTRO.da + 1);
  assert.ok(game.legal(s, 0).every((a) => a.type !== 'numero'), 'chi gioca non sceglie');
  const ultima = s.last;
  s = act(s, 3, 'numero', { n: 13 });
  assert.deepEqual([s.last, s.turn], [ultima, 0], 'non tocca il giro');
  assert.ok(game.aParte({ type: 'numero', n: 13 }) && !game.aParte({ type: 'bussa' }));
  assert.deepEqual(game.legal(s, 3), [], 'una volta per mano');
  assert.throws(() => act(s, 3, 'numero', { n: 14 }), RuleError);
  // segreto: lo vede solo chi l'ha scelto; anche la pagina degli altri è la stessa con un altro numero
  const altro = structuredClone(s); altro.numeri[3] = 27;
  for (const p of [null, 0, 1, 2, 4]){
    assert.deepEqual(game.view(s, p), game.view(altro, p), `vista di ${p}`);
    assert.equal(ui.table(stDi(s, p)), ui.table(stDi(altro, p)));
    assert.deepEqual(game.view(s, p).rientro.scelti, [3]);
  }
  assert.equal(game.view(s, 3).rientro.mio, 13);
  assert.match(ui.hand(stDi(s, 3), null), /Hai scelto 13/);
  // la bussata chiude la scelta
  const b = act(s, 0, 'bussa');
  assert.deepEqual(game.legal(b, 4), []);
  assert.throws(() => act(b, 4, 'numero', { n: 13 }), RuleError);
  s = chiudi(s);
  assert.deepEqual([s.summary.low, s.summary.rientra], [13, { candidati: [3], chi: 3 }]);
  assert.equal(s.lives[3], 1);
  assert.deepEqual(s.outOrder, [[4]], 'non è più tra gli eliminati');
  assert.deepEqual(segni(ui.table(stDi(s))).filter((x) => x.titolo.startsWith('Rientra')).map((x) => [x.titolo, x.livello]), [['Rientra G3', '3']]);
  assert.match(ui.hand(stDi(s, 3), null), /Rientri con una vita/);
  s = act(s, 0, 'avanti');
  assert.ok(s.order.includes(3) && s.hands[3].length === 3, 'riceve le carte dalla mano dopo');
});

test('trentuno: rientro — a sorte se sono in due, mai dopo un 31, mai con due soli in vita; il telefono di chi è fuori', () => {
  let s = act(act(conRientro(), 3, 'numero', { n: 13 }), 4, 'numero', { n: 13 });
  const a = chiudi(s), b = chiudi(s);
  assert.equal(a.lives[3] + a.lives[4], 1, 'ne rientra uno');
  assert.deepEqual(a, b, 'lo stesso sorteggio');
  assert.deepEqual(a.summary.rientra.candidati, [3, 4]);
  // chi non ha indovinato resta fuori
  assert.equal(chiudi(act(conRientro(), 3, 'numero', { n: 14 })).summary.rientra, null);
  // un 31 chiude la mano: non c'è un punteggio più basso
  let t = conRientro(); t.hands[0] = ['C1', 'C10', 'S4']; t.pile = ['C9'];
  t = act(t, 3, 'numero', { n: 13 }); t = act(t, 0, 'pesca', { da: 'pozzo' }); t = act(t, 0, 'scarta', { card: 'S4' });
  assert.deepEqual([t.summary.motivo, t.summary.rientra], ['trentuno', null]);
  // due soli in vita: chiuso
  let d = rigged({ seats: 4, hands: [['D7', 'D6', 'S4'], ['B10', 'B9', 'C4'], [], []], lives: [1, 1, 0, 0], options: { rientro: true } });
  d.numeri = Array(4).fill(null);
  assert.deepEqual(game.legal(d, 2), []);
  assert.match(ui.hand(stDi(d, 2), null), /non si rientra più/);
  // il telefono: prima si sceglie, poi si conferma
  const st = stDi(conRientro(), 3);
  assert.deepEqual(ui.act(st, 'numero:17', null), { sel: { numero: 17 } });
  assert.equal(ui.act(st, 'numero:32', null), null);
  assert.equal(ui.act(st, 'scelgo', null), null);
  assert.deepEqual(ui.act(st, 'scelgo', { numero: 17 }), { action: { type: 'numero', n: 17 }, sel: null });
  const mano = ui.hand(st, { numero: 17 });
  assert.equal((mano.match(/data-act="numero:/g) || []).length, 30);
  assert.match(mano, />Scelgo 17</);
  // la variante è spenta: chi è fuori non ha mosse
  const spenta = rigged({ hands: H3, stock: BASSE, lives: [3, 3, 0] });
  assert.equal(resolveOptions(game, {}).rientro, false);
  assert.deepEqual(game.legal(spenta, 2), []);
});

test('trentuno: rientro — partite intere con chi è fuori che sceglie, rifatte dal registro; qualcuno rientra', () => {
  let rientri = 0;
  for (let k = 0; k < 24; k++){
    const n = 5 + (k % 4), seed = seedOf(700 + k), options = { rientro: true };
    let x = k + 1;
    const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    const m = createMatch(game, { seats: n, seed, options });
    for (let g = 0; g < 9000 && !m.status().over; g++){
      if (m.state().summary?.rientra) rientri++;
      const fuori = seatsOf(n).find((p) => m.legal(p)[0]?.type === 'numero');
      const p = fuori ?? m.status().turn ?? 0;
      m.act(p, chooseMove(m.view(p), m.legal(p), { rnd }));
    }
    const r = m.status().result;
    assert.ok(r, 'la partita finisce');
    assert.deepEqual(r.ranking.slice().sort((a, b) => a - b), seatsOf(n));
    assert.deepEqual(replay(game, { seats: n, options, seed, log: m.log() }).state(), m.state());
  }
  assert.ok(rientri > 3, `rientri: ${rientri}`);
});

test('trentuno, scoperta: il cuore che salta non si vede prima del suo momento (svelerebbe chi è il più basso)', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../../games/trentuno/style.css', import.meta.url), 'utf8');
  const regola = css.match(/\.tr-scotta\.tr-salta \{[^}]*\}/)[0];
  assert.match(regola, /tr-arriva [^,]*var\(--tr-da\) both/);
  assert.match(regola, /tr-via [^,]*var\(--tr-a\) forwards/);
  assert.doesNotMatch(regola, /backwards/, 'con «backwards» l’uscita comanda durante la sua attesa e il cuore è acceso da subito');
});
