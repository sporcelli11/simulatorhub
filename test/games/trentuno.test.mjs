import test from 'node:test';
import assert from 'node:assert/strict';
import game, { punteggio, perSeme, valore, GIRO, PARI } from '../../games/trentuno/rules.js';
import { chooseMove } from '../../games/trentuno/bot.js';
import ui, { colsFor, GIRO_MAX } from '../../games/trentuno/ui.js';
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

test('trentuno: interfaccia — la TV non disegna carte coperte, il telefono ha mazzo, pozzo, punti e «Bussa»', () => {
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
  assert.match(mia, /data-act="mazzo"/); assert.match(mia, /data-act="pozzo"/); assert.match(mia, /data-act="bussa"/);
  assert.match(mia, /Denari<\/span> <b>13<\/b>/);
  assert.ok(!ui.hand(stOf(1), null).includes('data-act="mazzo"'), 'fuori turno niente da toccare');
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
  assert.match(ui.hand(st2, null), /data-drop="pozzo"/);
});

// ---------- regia del tavolo (13 §5): passo e ultimo giro, pozzo, bussata, mani che si girano, mazzo finito ----------

const H4 = [['D7', 'D6', 'S4'], ['B2', 'B3', 'C4'], ['S10', 'S9', 'C2'], ['C3', 'S2', 'B4']];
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
  assert.deepEqual(segni(ui.table(stDi(t, 2))).map((x) => [x.titolo, x.sotto]), [['Prende dal pozzo', 'G0']], 'gli altri telefoni la vedono');
  assert.deepEqual(segni(ui.table(stDi(t, 0))), [], 'chi l’ha presa non la rivede');
  assert.deepEqual(segni(ui.table(stDi(act(s, 0, 'pesca', { da: 'mazzo' })))), [], 'dal mazzo niente scena');
  assert.deepEqual(segni(ui.table(stDi(act(t, 0, 'scarta', { card: 'S4' })))), [], 'dopo lo scarto non è più l’ultima mossa');
});

test('trentuno regia: dopo la bussata «Ultimo giro» sotto mazzo e pozzo e «Deve giocare» su chi deve ancora giocare', () => {
  let s = rigged({ seats: 4, hands: H4, stock: BASSE });
  assert.ok(!ui.table(stDi(s)).includes('Ultimo giro'), 'prima della bussata niente');
  s = passa(s, 0); s = act(s, 1, 'bussa');
  assert.deepEqual(s.coda, [3, 0]);
  const tv = ui.table(stDi(s));
  assert.equal((tv.match(/Ultimo giro/g) || []).length, 1);
  assert.ok(tv.includes(`<div class="tr-giro-ultimo" data-evita><span class="stato-etichetta tono-attenzione targhetta">`), 'targhetta ferma, da non coprire');
  assert.ok(tv.indexOf('tr-giro-ultimo') < tv.indexOf('class="tr-giocatori'), 'sta nella testa, sotto mazzo e pozzo');
  assert.deepEqual(posti(tv).map((x) => /Deve giocare/.test(x)), [true, false, false, true]);
  assert.deepEqual(posti(tv).map((x) => /^[^>]*tr-coda/.test(x)), [true, false, false, true]);
  assert.match(posti(tv)[1], /Ha bussato/);
  s = passa(s, 2);
  assert.deepEqual(posti(ui.table(stDi(s))).map((x) => /Deve giocare/.test(x)), [true, false, false, false]);
  s = passa(s, 3);
  assert.deepEqual(posti(ui.table(stDi(s))).map((x) => /Deve giocare/.test(x)), [false, false, false, false], 'l’ultimo ha l’anello del turno');
  assert.ok(ui.table(stDi(s)).includes('Ultimo giro'));
  s = passa(s, 0);
  assert.equal(s.phase, 'scoperta');
  const fine = ui.table(stDi(s));
  assert.ok(!fine.includes('Ultimo giro') && !fine.includes('Deve giocare'), 'a fine mano niente');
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
  k = act(k, 0, 'bussa'); k = act(k, 1, 'basta');
  assert.equal(k.summary.motivo, 'bussata');
  assert.ok(!segni(ui.table(stDi(k))).some((x) => x.titolo === 'Mazzo finito'));
});

test('trentuno regia: a fine mano le mani si girano posto per posto (frames), poi anelli e vite perse', () => {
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
    const [giro, fine] = fr;
    assert.deepEqual(giro.state.view.gira, { mano: 1, ritardi: { 0: 0, 1: 320, 2: 640, 3: 960 } }, 'in ordine di gioco');
    assert.equal(giro.ms, 1360);
    assert.ok(giro.ms <= GIRO_MAX);
    assert.deepEqual(giro.state.legal, []);
    assert.equal(giro.state.view.summary, null);
    assert.deepEqual(giro.state.view.players.map((p) => p.lives), [3, 3, 3, 3], 'le vite di prima della mano');
    const html = ui.table(giro.state);
    assert.equal((html.match(/ data-gira /g) || []).length, 4);
    assert.match(html, /data-k="tr-gira-1-3" style="--tr-ritardo: 960ms"/);
    assert.match(html, /^<div class="tr tr-c4 tr-r1 tr-aperte/);
    assert.ok(!/tr-perde|tr-vince|tr-delta|Salvo/.test(html), 'anelli, vite perse e «Salvo» dopo il giro');
    assert.equal(ui.moment(giro.state), 'Si girano le carte');
    assert.match(html, /<p class="tr-ultima"><\/p>/, 'la riga aspetta il riepilogo');
    assert.ok(!html.includes('Ultimo giro'));
    // il telefono: la sua mano non è al tavolo e non si gira; niente da toccare
    const [tel] = ui.frames(stDi(prima, 1), stDi(s, 1));
    assert.deepEqual(tel.state.view.gira.ritardi, { 0: 0, 2: 320, 3: 640 });
    const mano = ui.hand(tel.state, null);
    assert.match(mano, /Si girano le carte/);
    assert.ok(!mano.includes('data-act'));
    // poi il riepilogo, con gli stessi ritardi (la carta non rifà il giro)
    assert.equal(fine.ms, 0);
    assert.deepEqual(fine.state.view.gira, giro.state.view.gira);
    const f = ui.table(fine.state);
    assert.match(f, /data-k="tr-gira-1-3" style="--tr-ritardo: 960ms"/);
    assert.match(posti(f)[3], /^[^>]*tr-perde/);
    assert.match(ui.moment(fine.state), /Prossima mano|decide/);
    // un altro aggiornamento della stessa mano: niente giro nuovo
    const ancora = ui.frames(fine.state, stDi(s));
    assert.equal(ancora.length, 1);
    assert.deepEqual(ancora[0].state.view.gira, fine.state.view.gira);
    // la mano dopo: niente
    const dopo = act(s, 0, 'avanti');
    assert.deepEqual(ui.frames(fine.state, stDi(dopo)), [{ state: stDi(dopo), ms: 0 }]);
  });
});
