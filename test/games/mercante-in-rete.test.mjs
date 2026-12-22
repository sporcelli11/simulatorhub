import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import game, { cardsEach, splitPot, RAISES, PRICES, LOT_MAX } from '../../games/mercante-in-rete/rules.js';
import { FIGURE, FIGURE_IDS, figura, SFUMATURE } from '../../games/mercante-in-rete/figure.js';
import ui, { coinsText } from '../../games/mercante-in-rete/ui.js';
import { createMatch, replay, RuleError, validateGame, seatsAllowed } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const SEED = '0123456789abcdef0123456789abcdef';
/** Il testo che si vede a parole: senza i tag, il testo per il lettore di schermo e l'iniziale nella pedina. */
const vede = (h) => String(h).replace(/<span class="pedina[^"]*" aria-hidden="true">[^<]*<\/span>/g, '').replace(/<span class="solo-voce">[\s\S]*?<\/span>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const sum = (list) => list.reduce((a, b) => a + b, 0);
const seatsOf = (m) => Array.from({ length: m.seats }, (_, i) => i);
const total = (s) => sum(s.chips) + s.pot;
const sorted = (list) => list.slice().sort();
const ALL = sorted(FIGURE_IDS);

/** Mossa "di servizio" del mercante, se c'è: fa avanzare la partita. */
const SERVICE = ['lotto', 'aggiudica', 'ritira', 'estrai', 'scopri'];
const service = (legal) => legal.find((a) => SERVICE.includes(a.type));

/** Porta la partita oltre l'asta: nessuno offre, il mercante ritira tutto. */
function skipAuction(m){
  while (m.state().phase === 'asta') m.act(0, service(m.legal(0)));
  return m;
}

/** Partita casuale: a ogni passo un posto a caso tra quelli che possono muovere, con una mossa a caso (il mercante
 *  di tanto in tanto fa avanzare il gioco). `each` controlla gli invarianti dopo ogni mossa. */
function playRandom(m, rnd, each){
  let guard = 0;
  while (!m.status().over){
    const can = seatsOf(m).filter((i) => m.legal(i).length);
    assert.ok(can.includes(0), 'il mercante può sempre far proseguire la partita');
    const go = service(m.legal(0));
    assert.ok(go, 'il mercante ha sempre una mossa che fa avanzare');
    if (go.type === 'ritira' ? rnd.next() < 0.25 : rnd.next() < 0.45) m.act(0, go);
    else {
      const seat = can[rnd.int(can.length)];
      const legal = m.legal(seat).filter((a) => a.type !== 'ritira' || rnd.next() < 0.3);
      if (legal.length) m.act(seat, legal[rnd.int(legal.length)]);
    }
    each?.(m);
    assert.ok(++guard < 5000, 'la partita non finisce');
  }
  return m.status().result;
}

/** Dove si trova ogni carta del primo mazzo. */
const deckAOf = (s) => [...s.hands.flat(), ...s.lost.flat(), ...s.auction, ...(s.lot?.cards || []), ...s.unsold, ...s.payouts.filter((p) => p.seat != null).map((p) => p.card)];

test('mercante in fiera: contratto del gioco e numero di giocatori', () => {
  validateGame(game);
  assert.equal(game.id, 'mercante-in-rete');
  assert.equal(game.rotateDeal, false);
  assert.ok(!seatsAllowed(game, 2) && seatsAllowed(game, 3) && seatsAllowed(game, 20) && !seatsAllowed(game, 21));
  assert.throws(() => createMatch(game, { seats: 2, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 4, seed: SEED, options: { premi: 6 } }), RuleError);
  assert.throws(() => createMatch(game, { seats: 4, seed: SEED, options: { quota: 0 } }), RuleError);
});

test('mercante in fiera: 40 figure della tradizione, disegnate da noi, tutte diverse', () => {
  assert.equal(FIGURE.length, 40);
  assert.equal(new Set(FIGURE.map((f) => f.id)).size, 40);
  assert.equal(new Set(FIGURE.map((f) => f.nome)).size, 40);
  assert.equal(new Set(FIGURE.map((f) => f.disegno)).size, 40);
  const tinte = ['#FFC53D', '#F0524B', '#3F7CF0', '#2FA66A'];
  for (const f of FIGURE){
    assert.match(f.id, /^[a-z]+$/);
    assert.ok(f.nome && tinte.includes(f.colore));
    // il disegno è nostro, in SVG semplice: niente testo, niente stili, niente filtri (TV vecchie); i soli riferimenti
    // sono le sfumature della pagina (figure.js, SFUMATURE), che devono esistere
    assert.ok(f.disegno.length > 80, `${f.id}: manca il disegno`);
    assert.ok(!/<text|<defs|<image|\bid=|style=|<script|href|<filter|filter=|<mask|mask=|<animate/.test(f.disegno), `${f.id}: SVG non semplice`);
    for (const [, ref] of f.disegno.matchAll(/url\(([^)]*)\)/g)){
      assert.match(ref, /^#mf-[a-z0-9-]+$/, `${f.id}: riferimento ${ref}`);
      assert.ok(SFUMATURE.includes(`id="${ref.slice(1)}"`), `${f.id}: manca la sfumatura ${ref}`);
    }
    assert.ok(f.disegno.length < 9000, `${f.id}: disegno troppo pesante (${f.disegno.length} caratteri)`);
    assert.equal(figura(f.id), f);
  }
  assert.equal(figura('niente'), null);
});

test('mercante in fiera: distribuzione, 80 carte e nessuna persa', () => {
  for (let n = 3; n <= 20; n++){
    for (const premi of [3, 4, 5]){
      const m = createMatch(game, { seats: n, seed: seedOf(n * 10 + premi), options: { premi } });
      const s = m.state();
      const each = cardsEach(n);
      assert.ok(each >= 1);
      assert.ok(s.hands.every((h) => h.length === each), `${n} giocatori: stesse carte a testa`);
      assert.deepEqual(sorted([...s.hands.flat(), ...s.auction]), ALL, 'primo mazzo: 40 figure, una volta sola');
      assert.equal(s.auction.length, 40 - n * each);
      assert.ok(s.auction.length >= 1, 'con la variante predefinita c’è sempre un’asta');
      assert.equal(s.prizeCards.length, premi);
      assert.deepEqual(sorted([...s.prizeCards, ...s.deckB]), ALL, 'secondo mazzo: 40 figure, una volta sola');
      assert.equal(s.phase, 'asta');
      assert.equal(s.pot, n * 5);
      assert.ok(s.chips.every((c) => c === 45));
      assert.equal(total(s), n * 50);
    }
  }
  assert.equal(cardsEach(3), 13); assert.equal(cardsEach(4), 9); assert.equal(cardsEach(6), 6); assert.equal(cardsEach(20), 1);
});

test('mercante in fiera: variante senza asta e quote', () => {
  const m = createMatch(game, { seats: 4, seed: SEED, options: { carte: 'il più possibile, anche senza asta', quota: 10, monete: 30, premi: 4 } });
  const s = m.state();
  assert.ok(s.hands.every((h) => h.length === 10));
  assert.equal(s.auction.length, 0);
  assert.equal(s.phase, 'estrazione', 'niente da vendere: si passa subito all’estrazione');
  assert.deepEqual(s.prizeAmounts, [4, 8, 12, 16]);
  assert.equal(s.pot, 40);
  assert.ok(s.chips.every((c) => c === 20));
  const m7 = createMatch(game, { seats: 7, seed: SEED, options: { carte: 'il più possibile, anche senza asta' } });
  assert.equal(m7.state().auction.length, 5, 'se avanzano carte, l’asta c’è comunque');
});

test('mercante in fiera: ripartizione dei premi', () => {
  assert.deepEqual(splitPot(60, 3), [10, 20, 30]);
  assert.deepEqual(splitPot(100, 4), [10, 20, 30, 40]);
  assert.deepEqual(splitPot(15, 5), [1, 2, 3, 4, 5]);
  for (let pot = 0; pot <= 400; pot++){
    for (const k of [3, 4, 5]){
      const p = splitPot(pot, k);
      assert.equal(sum(p), pot, 'non si perde nessuna moneta');
      for (let i = 1; i < k; i++) assert.ok(p[i] >= p[i - 1], 'premi crescenti');
    }
  }
});

test('mercante in fiera: lo stato segreto non entra in nessuna vista', () => {
  for (const n of [3, 7, 20]){
    const m = createMatch(game, { seats: n, seed: seedOf(n), options: { premi: 5 } });
    const rnd = createRng(seedOf(n + 100));
    const check = (mm) => {
      const s = mm.state();
      const covered = s.prizeCards.slice(s.revealed);
      const future = s.deckB.slice(s.drawn);
      for (const seat of [null, ...seatsOf(mm)]){
        const v = mm.view(seat);
        // 1. i campi delle carte premio coperte sono vuoti
        v.prizes.forEach((p, i) => { if (i >= s.revealed) assert.deepEqual([p.open, p.card, p.seat], [false, null, null]); });
        assert.equal(v.drawn.length, s.drawn);
        assert.equal(v.left, future.length);
        assert.ok(!('prizeCards' in v) && !('deckB' in v) && !('auction' in v));
        // 2. tolte le carte che per regola sono scoperte (quelle dei giocatori, in asta, uscite), nel JSON della
        //    vista non resta il nome di nessuna figura: né premi coperti, né ordine futuro, né carte ancora da vendere
        const rest = { ...v, hands: null, lost: null, lot: null, unsold: null, drawn: null, offers: null, last: null,
          prizes: v.prizes.map((p) => (p.open ? null : p)) };
        const json = JSON.stringify(rest);
        for (const id of FIGURE_IDS) assert.ok(!json.includes(`"${id}"`), `la vista contiene ${id} fuori posto`);
        // 3. prova forte: cambiando solo ciò che è segreto la vista non cambia di una virgola
        if (covered.length && future.length){
          const other = structuredClone(s);
          other.prizeCards[s.revealed] = future[future.length - 1];
          other.deckB[other.deckB.length - 1] = covered[0];
          other.prizeCards = [...other.prizeCards.slice(0, s.revealed), ...other.prizeCards.slice(s.revealed).reverse()];
          other.deckB = [...other.deckB.slice(0, s.drawn), ...other.deckB.slice(s.drawn).reverse()];
          other.auction.reverse();
          assert.deepEqual(game.view(other, seat), v, 'la vista dipende da carte coperte');
          assert.deepEqual(game.legal(other, seat ?? 0), game.legal(s, seat ?? 0), 'le mosse valide dipendono da carte coperte');
        }
        if (seat != null) assert.equal(v.seat, seat); else assert.ok(!('seat' in v));
      }
    };
    check(m);
    playRandom(m, rnd, check);
  }
});

test('mercante in fiera: asta con offerte contemporanee, rilancio minimo e limite delle monete', () => {
  const m = createMatch(game, { seats: 3, seed: SEED, options: { monete: 30, quota: 10 } });   // 20 monete a testa
  const lotCard = m.state().auction[0];
  assert.deepEqual(m.legal(0), [{ type: 'lotto', n: 1 }], 'una sola carta da vendere');
  assert.deepEqual(m.legal(1), []);
  assert.equal(m.status().turn, 0);
  assert.throws(() => m.act(1, { type: 'lotto', n: 1 }), RuleError);
  assert.throws(() => m.act(0, { type: 'lotto', n: 2 }), RuleError);
  assert.throws(() => m.act(1, { type: 'offri', amount: 1 }), RuleError, 'niente in vendita');
  m.act(0, { type: 'lotto', n: 1 });
  assert.deepEqual(m.view(null).lot, { cards: [lotCard], bid: 0, by: null });
  assert.equal(m.status().turn, null, 'durante le offerte non c’è un turno');

  // tutti possono offrire insieme, mercante compreso
  for (const seat of [0, 1, 2]) assert.deepEqual(m.legal(seat).filter((a) => a.type === 'offri').map((a) => a.amount), [1, 2, 5]);
  assert.deepEqual(m.legal(0).at(-1), { type: 'ritira' });
  assert.ok(!m.legal(0).some((a) => a.type === 'aggiudica'), 'senza offerte non si aggiudica');
  assert.throws(() => m.act(1, { type: 'ritira' }), RuleError);
  assert.throws(() => m.act(1, { type: 'offri', amount: 0 }), RuleError);
  assert.throws(() => m.act(1, { type: 'offri', amount: 3 }), RuleError, 'rilanci solo di 1, 2 o 5');

  m.act(2, { type: 'offri', amount: 2 });
  assert.throws(() => m.act(1, { type: 'offri', amount: 2 }), RuleError, 'offerta uguale arrivata dopo: rifiutata');
  assert.throws(() => m.act(1, { type: 'offri', amount: 1 }), RuleError, 'sotto l’offerta più alta');
  assert.deepEqual(m.legal(2), [], 'chi ha l’offerta più alta non rilancia su sé stesso');
  assert.throws(() => m.act(2, { type: 'offri', amount: 3 }), RuleError);
  assert.deepEqual(m.legal(1).map((a) => a.amount), [3, 4, 7]);
  assert.throws(() => m.act(0, { type: 'ritira' }), RuleError, 'con un’offerta non si ritira');
  assert.equal(total(m.state()), 90, 'le offerte non spostano monete finché non si aggiudica');
  assert.deepEqual(m.state().chips, [20, 20, 20]);

  m.act(1, { type: 'offri', amount: 7 });
  m.act(0, { type: 'offri', amount: 12 });
  m.act(2, { type: 'offri', amount: 17 });
  assert.deepEqual(m.legal(1).map((a) => a.amount), [18, 19], 'non oltre le monete possedute');
  assert.throws(() => m.act(1, { type: 'offri', amount: 22 }), RuleError);
  m.act(1, { type: 'offri', amount: 19 });
  assert.deepEqual(m.legal(2).map((a) => a.amount), [20]);
  m.act(2, { type: 'offri', amount: 20 });
  assert.deepEqual(m.legal(1), [], 'nessuno può più rilanciare');
  assert.deepEqual(m.legal(0), [{ type: 'aggiudica' }]);
  assert.throws(() => m.act(2, { type: 'aggiudica' }), RuleError, 'aggiudica solo il mercante');

  const before = m.state();
  m.act(0, { type: 'aggiudica' });
  const s = m.state();
  assert.deepEqual(s.chips, [20, 20, 0]);
  assert.equal(s.pot, 50, 'il ricavato va nel montepremi');
  assert.ok(s.hands[2].includes(lotCard) && s.hands[2].length === 14);
  assert.equal(s.lot, null);
  assert.equal(s.phase, 'estrazione', 'finite le carte, finisce l’asta');
  assert.deepEqual(s.prizeAmounts, splitPot(50, 3), 'i premi si fissano a fine asta sul montepremi completo');
  assert.deepEqual(s.last, { type: 'venduta', cards: [lotCard], seat: 2, price: 20 });
  assert.equal(total(s), 90);
  assert.equal(before.lot.bid, 20, 'apply non modifica lo stato precedente');
});

test('mercante in fiera: lotti di più carte e carte che nessuno vuole', () => {
  const m = createMatch(game, { seats: 6, seed: SEED });                 // 6 carte a testa, 4 all'asta
  const [a, b, c, d] = m.state().auction;
  assert.deepEqual(m.legal(0), [1, 2, 3].map((n) => ({ type: 'lotto', n })));
  assert.equal(LOT_MAX, 3);
  m.act(0, { type: 'lotto', n: 3 });
  assert.deepEqual(m.view(4).lot.cards, [a, b, c]);
  assert.equal(m.view(4).auctionLeft, 1);
  assert.throws(() => m.act(0, { type: 'lotto', n: 1 }), RuleError, 'un lotto alla volta');
  m.act(3, { type: 'offri', amount: 5 });
  m.act(0, { type: 'aggiudica' });
  assert.equal(m.state().hands[3].length, 9, 'il lotto intero va a chi offre di più');
  assert.equal(m.state().phase, 'asta');
  assert.deepEqual(m.legal(0), [{ type: 'lotto', n: 1 }]);
  m.act(0, { type: 'lotto', n: 1 });
  m.act(0, { type: 'ritira' });
  const s = m.state();
  assert.deepEqual(s.unsold, [d], 'la carta invenduta resta fuori dal gioco, di nessuno');
  assert.ok(!s.hands.flat().includes(d));
  assert.deepEqual(s.last, { type: 'invenduta', cards: [d] });
  assert.equal(s.phase, 'estrazione');
  assert.equal(s.pot, 35);
  assert.deepEqual(m.view(null).unsold, [d]);
});

test('mercante in fiera: le figure estratte si perdono, poi tocca ai premi', () => {
  const m = skipAuction(createMatch(game, { seats: 5, seed: SEED, options: { premi: 4 } }));
  const start = m.state();
  assert.equal(start.deckB.length, 36);
  assert.deepEqual(m.legal(0).filter((a) => SERVICE.includes(a.type)), [{ type: 'estrai' }]);
  assert.throws(() => m.act(1, { type: 'estrai' }), RuleError, 'estrae solo il mercante');
  assert.throws(() => m.act(0, { type: 'scopri' }), RuleError, 'i premi si scoprono per ultimi');
  for (let k = 0; k < 36; k++){
    const before = m.state();
    const card = before.deckB[k];
    const owner = before.hands.findIndex((h) => h.includes(card));
    assert.equal(m.state().phase, 'estrazione');
    m.act(0, { type: 'estrai' });
    const s = m.state();
    assert.ok(!s.hands.flat().includes(card), 'la figura estratta non è più in mano a nessuno');
    assert.deepEqual(s.last, { type: 'estratta', card, seat: owner >= 0 ? owner : null });
    if (owner >= 0){
      assert.equal(s.lost[owner].at(-1), card);
      assert.equal(s.hands[owner].length, before.hands[owner].length - 1);
    } else assert.ok(s.unsold.includes(card), 'era una carta di nessuno');
    assert.deepEqual(m.view(2).drawn, s.deckB.slice(0, k + 1));
    assert.deepEqual(s.chips, before.chips, 'estrarre non sposta monete');
  }
  const s = m.state();
  assert.equal(s.phase, 'premi');
  assert.deepEqual(sorted([...s.hands.flat(), ...s.unsold.filter((c) => s.prizeCards.includes(c))]), sorted(s.prizeCards), 'restano in gioco solo le gemelle delle carte premio');
  assert.throws(() => m.act(0, { type: 'estrai' }), RuleError);
  assert.deepEqual(m.legal(0).filter((a) => SERVICE.includes(a.type)), [{ type: 'scopri' }]);
});

test('mercante in fiera: i premi si scoprono dal più piccolo e chi ha la figura incassa', () => {
  const m = createMatch(game, { seats: 3, seed: SEED, options: { premi: 3 } });
  m.act(0, { type: 'lotto', n: 1 });
  m.act(1, { type: 'offri', amount: 5 });
  m.act(0, { type: 'aggiudica' });                                       // tutte le 40 carte hanno un padrone
  while (m.state().phase === 'estrazione') m.act(0, { type: 'estrai' });
  const start = m.state();
  assert.equal(start.pot, 20);
  assert.deepEqual(start.prizeAmounts, [3, 6, 11]);
  assert.deepEqual(m.view(null).prizes.map((p) => [p.amount, p.fixed, p.open]), [[3, true, false], [6, true, false], [11, true, false]]);
  assert.throws(() => m.act(2, { type: 'scopri' }), RuleError, 'scopre solo il mercante');
  const chips = start.chips.slice();
  for (let i = 0; i < 3; i++){
    const before = m.state();
    const card = before.prizeCards[i];
    const owner = before.hands.findIndex((h) => h.includes(card));
    assert.ok(owner >= 0);
    const st = m.act(0, { type: 'scopri' });
    const s = m.state();
    chips[owner] += start.prizeAmounts[i];
    assert.deepEqual(s.chips, chips);
    assert.deepEqual(s.payouts[i], { index: i, card, seat: owner, amount: start.prizeAmounts[i] });
    assert.deepEqual(m.view(null).prizes[i], { amount: start.prizeAmounts[i], fixed: true, open: true, card, seat: owner });
    assert.equal(total(s), 150);
    assert.equal(st.over, i === 2);
  }
  const end = m.state(), r = m.status().result;
  assert.equal(end.pot, 0, 'il montepremi è stato distribuito tutto');
  assert.equal(sum(end.chips), 150);
  assert.deepEqual(end.hands.flat(), [], 'a fine partita non restano carte in gioco');
  assert.deepEqual(r.chips, end.chips);
  assert.deepEqual(r.ranking, [0, 1, 2].sort((a, b) => end.chips[b] - end.chips[a] || a - b));
  assert.ok(r.winners.every((w) => end.chips[w] === Math.max(...end.chips)));
  assert.equal(r.draw, r.winners.length > 1);
  assert.equal(r.prizes.length, 3);
  assert.throws(() => m.act(0, { type: 'scopri' }), RuleError, 'partita finita');
  assert.throws(() => game.apply(end, 0, { type: 'scopri' }), RuleError);
});

test('mercante in fiera: premio di una carta di nessuno (adattamento dichiarato)', () => {
  const base = skipAuction(createMatch(game, { seats: 4, seed: SEED, options: { premi: 3 } })).state();   // 9 a testa, 4 invendute
  let s = structuredClone(base);
  while (s.phase === 'estrazione') s = game.apply(s, 0, { type: 'estrai' });
  assert.deepEqual(s.prizeAmounts, [3, 6, 11]);
  // il premio più piccolo è di nessuno: passa al successivo
  const first = structuredClone(s);
  first.unsold = first.unsold.filter((c) => !first.prizeCards.includes(c));
  first.hands = first.hands.map((h) => h.filter((c) => !first.prizeCards.includes(c)));
  first.prizeCards = ['a1', 'b2', 'c3'];
  first.unsold.push('a1'); first.hands[2].push('b2'); first.hands[1].push('c3');
  let t = game.apply(first, 0, { type: 'scopri' });
  assert.deepEqual(t.payouts[0], { index: 0, card: 'a1', seat: null, amount: 3 });
  assert.equal(t.carry, 3);
  assert.deepEqual(t.chips, first.chips);
  assert.equal(game.view(t, null).carry, 3);
  t = game.apply(t, 0, { type: 'scopri' });
  assert.equal(t.chips[2], first.chips[2] + 9, 'il secondo premio porta con sé il primo');
  t = game.apply(t, 0, { type: 'scopri' });
  assert.equal(t.chips[1], first.chips[1] + 11);
  assert.equal(t.phase, 'over'); assert.equal(t.pot, 0); assert.equal(t.split, null);
  assert.equal(total(t), 200);
  // anche l'ultimo è di nessuno: le monete rimaste si dividono tra tutti, il resto dal mercante in poi
  const last = structuredClone(first);
  last.hands[1] = last.hands[1].filter((c) => c !== 'c3'); last.unsold.push('c3');
  let u = last;
  for (let i = 0; i < 3; i++) u = game.apply(u, 0, { type: 'scopri' });
  assert.deepEqual(u.split, [3, 3, 3, 2], '11 monete in quattro: 3, 3, 3, 2');
  assert.deepEqual(u.chips, last.chips.map((c, i) => c + [3, 3, 3, 2][i] + (i === 2 ? 9 : 0)));
  assert.equal(u.pot, 0); assert.equal(total(u), 200);
  assert.deepEqual(game.status(u).result.split, [3, 3, 3, 2]);
});

test('mercante in fiera: compravendita tra giocatori', () => {
  const m = skipAuction(createMatch(game, { seats: 4, seed: SEED, options: { monete: 30, quota: 10 } }));   // 20 monete a testa
  const s0 = m.state();
  const card = s0.hands[1][0];
  const mine = m.legal(1);
  assert.equal(mine.filter((a) => a.type === 'vendi').length, s0.hands[1].length * PRICES.length);
  assert.ok(!mine.some((a) => a.type === 'compra' || a.type === 'togli'));
  assert.throws(() => m.act(2, { type: 'vendi', card, price: 5 }), RuleError, 'non è una sua carta');
  assert.throws(() => m.act(1, { type: 'vendi', card, price: 4 }), RuleError, 'prezzo fuori elenco');
  assert.throws(() => m.act(2, { type: 'compra', card }), RuleError, 'non è in vendita');
  m.act(1, { type: 'vendi', card, price: 30 });
  assert.deepEqual(m.view(null).offers, [{ seat: 1, card, price: 30 }]);
  assert.ok(!m.legal(2).some((a) => a.type === 'compra'), '30 monete non le ha nessuno');
  assert.throws(() => m.act(2, { type: 'compra', card }), RuleError);
  assert.throws(() => m.act(1, { type: 'vendi', card, price: 5 }), RuleError, 'è già in vendita');
  assert.throws(() => m.act(2, { type: 'togli', card }), RuleError);
  m.act(1, { type: 'togli', card });
  assert.deepEqual(m.state().offers, []);
  m.act(1, { type: 'vendi', card, price: 8 });
  assert.throws(() => m.act(1, { type: 'compra', card }), RuleError, 'non si compra la propria carta');
  assert.deepEqual(m.legal(3).filter((a) => a.type === 'compra'), [{ type: 'compra', card }]);
  m.act(3, { type: 'compra', card });
  const s = m.state();
  assert.deepEqual(s.chips, [20, 28, 20, 12], 'paga chi compra, incassa chi vende');
  assert.ok(s.hands[3].includes(card) && !s.hands[1].includes(card));
  assert.deepEqual(s.offers, []);
  assert.equal(s.pot, s0.pot, 'la compravendita non tocca il montepremi');
  assert.deepEqual(s.last, { type: 'comprata', card, from: 1, seat: 3, price: 8 });
  assert.equal(total(s), 120);
  // una carta in vendita che viene estratta sparisce dal mercato
  const next = s.deckB[s.drawn];
  const owner = s.hands.findIndex((h) => h.includes(next));
  if (owner >= 0){
    m.act(owner, { type: 'vendi', card: next, price: 1 });
    m.act(0, { type: 'estrai' });
    assert.deepEqual(m.state().offers, []);
    assert.ok(!seatsOf(m).some((i) => m.legal(i).some((a) => a.card === next)));
  }
  // durante l'asta non si vende tra giocatori
  const fresh = createMatch(game, { seats: 4, seed: SEED });
  assert.throws(() => game.apply(fresh.state(), 1, { type: 'vendi', card: fresh.state().hands[1][0], price: 5 }), RuleError);
});

test('mercante in fiera: mosse non valide rifiutate, lo stato dato non cambia', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  const s = m.state(), copy = JSON.stringify(s);
  const bad = [
    [0, null], [0, {}], [0, { type: 'boh' }], [0, { type: 'estrai' }], [0, { type: 'scopri' }], [0, { type: 'aggiudica' }], [0, { type: 'ritira' }],
    [0, { type: 'lotto' }], [0, { type: 'lotto', n: 0 }], [0, { type: 'lotto', n: 4 }], [0, { type: 'lotto', n: 1.5 }], [1, { type: 'lotto', n: 1 }],
    [1, { type: 'offri', amount: 1 }], [-1, { type: 'lotto', n: 1 }], [4, { type: 'lotto', n: 1 }], [1.5, { type: 'lotto', n: 1 }],
  ];
  for (const [seat, action] of bad){
    assert.throws(() => game.apply(s, seat, action), RuleError, JSON.stringify([seat, action]));
    if (Number.isInteger(seat) && seat >= 0 && seat < 4) assert.throws(() => m.act(seat, action), RuleError);
  }
  assert.equal(JSON.stringify(s), copy);
  const open = game.apply(s, 0, { type: 'lotto', n: 2 });
  assert.equal(JSON.stringify(s), copy, 'apply restituisce uno stato nuovo');
  assert.equal(JSON.stringify(JSON.parse(JSON.stringify(open))), JSON.stringify(open), 'stato solo JSON');
  for (const [seat, action] of [[1, { type: 'offri', amount: 3 }], [1, { type: 'offri', amount: 46 }], [1, { type: 'offri', amount: '1' }], [1, { type: 'offri' }], [0, { type: 'aggiudica' }], [2, { type: 'ritira' }], [0, { type: 'estrai' }]]){
    assert.throws(() => game.apply(open, seat, action), RuleError, JSON.stringify([seat, action]));
  }
  // ogni mossa dichiarata valida viene accettata, e nessuna porta le monete sotto zero
  for (const seat of [0, 1, 2, 3]) for (const a of game.legal(open, seat)) assert.ok(game.apply(open, seat, a).chips.every((c) => c >= 0));
});

test('mercante in fiera: partite complete casuali da 3 a 20 giocatori, le monete si conservano', () => {
  const monete = [30, 50, 100], quote = [5, 10], premi = [3, 4, 5];
  const carte = game.options.carte.values;
  let games = 0;
  for (let n = 3; n <= 20; n++){
    for (let k = 0; k < 4; k++){
      const options = { monete: monete[(n + k) % 3], quota: quote[k % 2], premi: premi[(n + k) % 3], carte: carte[k === 3 ? 1 : 0] };
      const seed = seedOf(n * 31 + k);
      const m = createMatch(game, { seats: n, seed, options });
      const expected = n * options.monete;
      const rnd = createRng(seedOf(n * 97 + k));
      const r = playRandom(m, rnd, (mm) => {
        const s = mm.state();
        assert.equal(total(s), expected, 'il totale delle monete non cambia mai');
        assert.ok(s.chips.every((c) => Number.isInteger(c) && c >= 0), 'nessuno va sotto zero');
        assert.ok(s.pot >= 0);
        assert.deepEqual(sorted(deckAOf(s)), ALL, 'nessuna carta del primo mazzo persa o doppia');
        assert.equal(JSON.stringify(JSON.parse(JSON.stringify(s))), JSON.stringify(s), 'stato solo JSON');
        for (const o of s.offers) assert.ok(s.hands[o.seat].includes(o.card), 'si vendono solo carte vive e proprie');
      });
      const end = m.state();
      assert.equal(end.phase, 'over');
      assert.equal(end.pot, 0);
      assert.equal(sum(r.chips), expected);
      assert.equal(end.drawn, 40 - options.premi);
      assert.equal(end.revealed, options.premi);
      assert.deepEqual(end.hands.flat(), []);
      assert.equal(r.ranking.length, n);
      for (let i = 1; i < n; i++) assert.ok(r.chips[r.ranking[i - 1]] >= r.chips[r.ranking[i]], 'classifica per monete');
      // i premi pagati (più l'eventuale divisione) sono tutto il montepremi di fine asta
      assert.equal(sum(r.prizes.filter((p) => p.seat != null).map((p) => p.amount)) + sum(r.split || []), sum(end.prizeAmounts));
      for (const p of r.prizes) if (p.seat != null) assert.ok(!end.unsold.includes(p.card));
      // riproducibilità: stesso seme e stesse mosse, stessa partita
      const again = replay(game, { seats: n, options, seed, log: m.log() });
      assert.deepEqual(again.state(), end);
      assert.deepEqual(again.status(), m.status());
      games++;
    }
  }
  assert.equal(games, 72);
});

test('mercante in fiera: stesso seme stessa mescolata, semi diversi mescolate diverse; si riprende da un salvataggio', () => {
  const a = createMatch(game, { seats: 8, seed: SEED }), b = createMatch(game, { seats: 8, seed: SEED });
  assert.deepEqual(a.state(), b.state());
  const c = createMatch(game, { seats: 8, seed: seedOf(5) });
  assert.notDeepEqual(c.state().deckB, a.state().deckB);
  assert.notDeepEqual(a.state().deckB.slice().sort(), a.state().deckB, 'il mazzo è mescolato');
  a.act(0, { type: 'lotto', n: 2 }); a.act(3, { type: 'offri', amount: 2 });
  const resumed = createMatch(game, { saved: JSON.parse(JSON.stringify(a.snapshot())) });
  resumed.act(0, { type: 'aggiudica' }); a.act(0, { type: 'aggiudica' });
  assert.deepEqual(resumed.state(), a.state());
});

// ---------- interfaccia ----------
const NAMES = ['Ada', 'Pino', '<b>Lella', 'Tonino', 'Rosa', 'Gigi'];
const membersOf = (n) => Array.from({ length: n }, (_, seat) => ({ id: `g${seat}`, name: NAMES[seat] || `Amico ${seat + 1}`, seat, bot: null }));
const stFor = (m, seat) => ({ table: { members: membersOf(m.seats), options: m.options, game: 'mercante-in-rete' }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });
const actName = (a) => (a.type === 'lotto' ? `lotto:${a.n}` : a.type === 'offri' ? `offri:${a.amount}` : a.type === 'vendi' ? `vendi:${a.card}:${a.price}` : a.type === 'togli' || a.type === 'compra' ? `${a.type}:${a.card}` : a.type);

test('mercante in fiera: l’interfaccia disegna tutta la partita, senza carte coperte e senza parole vietate', () => {
  for (const n of [3, 6, 20]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 40), options: { premi: 5 } });
    const rnd = createRng(seedOf(n + 41));
    const html = [];
    const snap = (mm) => {
      const s = mm.state();
      const secret = [...s.prizeCards.slice(s.revealed), ...s.deckB.slice(s.drawn)];
      const known = new Set([...s.hands.flat(), ...s.lost.flat(), ...(s.lot?.cards || []), ...s.unsold, ...s.deckB.slice(0, s.drawn), ...s.prizeCards.slice(0, s.revealed), ...(s.last?.cards || [])]);
      for (const seat of [null, 0, 1, n - 1]){
        const st = stFor(mm, seat);
        const sel = seat != null ? (st.legal.find((a) => a.type === 'vendi' || a.type === 'togli')?.card ?? null) : null;
        const out = [ui.table(st, sel), mm.status().over ? ui.result(st) : ui.hand(st, sel)];
        html.push(...out);
        // una figura segreta può comparire solo come gemella scoperta (in mano a qualcuno): mai le altre
        for (const id of secret) if (!known.has(id)) assert.ok(!out.join('').includes(`data-fig="${id}"`), 'figura segreta disegnata');
        // ogni pulsante disegnato corrisponde a una mossa valida, e ogni mossa di servizio ha il suo pulsante
        for (const [, name] of out[1].matchAll(/data-act="([^"]+)"/g)) assert.ok(ui.act(st, name), `pulsante senza mossa: ${name}`);
        for (const a of st.legal){
          assert.deepEqual(ui.act(st, actName(a)), a);
          if (a.type !== 'vendi' && a.type !== 'togli') assert.ok(out[1].includes(`data-act="${actName(a)}"`), `manca il pulsante ${actName(a)}`);
        }
      }
    };
    snap(m);
    playRandom(m, rnd, snap);
    const all = html.join('\n');
    assert.ok(!/undefined|NaN|\[object|null/.test(all), 'testi incompleti');
    assert.ok(!/denaro|soldi|euro|scommess|vincit|azzardo|monet|puntat|in fiera/i.test(all.replace(/<[^>]*>/g, ' ')), 'solo gettoni di gioco nel testo (PL-B, B10; le classi sono .mr-gettoni), nome nostro');
    assert.ok(!all.includes('<b>Lella') && all.includes('&lt;b&gt;Lella'), 'i nomi sono protetti');
    assert.match(all, /gettoni di gioco, senza valore/);
    for (const word of ['In tavola', 'In vendita', 'Estratta', 'Estrai la prossima', 'Scopri il 1° premio', 'Classifica', 'mercante']) assert.ok(all.includes(word), `manca «${word}»`);
  }
});

test('mercante in fiera: pulsanti del telefono nelle varie fasi', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  // quante ne restano: il numero con la sua parola, la frase intera per il lettore di schermo
  assert.match(ui.hand(stFor(m, 0)), /Quante carte vendi\? <small><span class="conta piccola(?: conta-lunga)?" data-k="conta-carte" role="img" aria-label="Ne restano 4 da vendere">/);
  assert.match(vede(ui.hand(stFor(m, 0))), /Quante carte vendi\? 4 da vendere/);
  assert.match(vede(ui.hand(stFor(m, 1))), /Sceglie Ada/);
  assert.match(ui.hand(stFor(m, null)), /^<p class="momento" aria-live="polite"><span><span class="chi-fa"><svg[^>]*data-ico="occhio"[^]*<span class="chi-fa-testo">Guardi la partita<\/span><\/span><\/span><\/p>$/, 'il momento comune (PL-B, B6)');
  assert.deepEqual(ui.act(stFor(m, 0), 'lotto:1'), { type: 'lotto', n: 1 });
  assert.equal(ui.act(stFor(m, 1), 'lotto:1'), null);
  assert.equal(ui.act(stFor(m, 0), 'estrai'), null);
  m.act(0, { type: 'lotto', n: 1 });
  const h1 = ui.hand(stFor(m, 1));
  for (const x of [1, 2, 5]) assert.ok(h1.includes(`data-act="offri:${x}"`));
  assert.match(h1, /Nessuna offerta/);
  assert.match(ui.hand(stFor(m, 0)), /data-act="ritira"/);
  assert.match(ui.table(stFor(m, null)), /Nessuna offerta/);
  m.act(1, { type: 'offri', amount: 5 });
  // chi è in testa: le parole e la pedina; i gettoni si vedono sopra, accanto alla carta, e qui li legge la voce
  const voce = (h) => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  assert.match(voce(ui.hand(stFor(m, 1))), /In testa con 5 gettoni/);
  assert.doesNotMatch(vede(ui.hand(stFor(m, 1)).split('<div')[0]), /5 gettoni/, 'nel momento il numero non si ripete');
  assert.ok(!ui.hand(stFor(m, 1)).includes('data-act="offri'));
  assert.match(voce(ui.hand(stFor(m, 2))), /Pino offre 5 gettoni/);
  // il verbo e il nome su una riga, il prezzo sotto (schermate del 13/12: la frase andava a capo a metà del nome)
  assert.match(ui.hand(stFor(m, 0)), /data-act="aggiudica"><span class="mr-aggiudica-chi">Aggiudica a Pino<\/span><span class="mr-aggiudica-prezzo">per <span class="mr-gett">/);
  assert.match(vede(ui.hand(stFor(m, 0))), /Aggiudica a Pino per 5 gettoni/);
  // sulla TV i gettoni dell'offerta accanto alla carta; chi offre di più lo dice il momento, non il centro
  assert.match(vede(ui.table(stFor(m, null))), /In vendita .* 5 gettoni Poi ne restano/);
  assert.doesNotMatch(vede(ui.table(stFor(m, null))), /offerta più alta/);
  assert.equal(ui.act(stFor(m, 2), 'offri:6').amount, 6);
  assert.equal(ui.act(stFor(m, 2), 'offri:5'), null);
  assert.equal(ui.act(stFor(m, 2), 'aggiudica'), null);
  m.act(0, { type: 'aggiudica' });
  assert.match(vede(ui.table(stFor(m, null))), /Pino compra per 5 gettoni/);
  skipAuction(m);
  // estrazione e vendita: tocco su una propria carta
  const mine = m.state().hands[2][0];
  assert.match(ui.hand(stFor(m, 0)), /data-act="estrai" aria-label="Estrai la prima carta">Estrai</);
  assert.ok(!ui.hand(stFor(m, 2)).includes('data-act="estrai"'));
  assert.deepEqual(ui.tap(stFor(m, 2), mine, null), { sel: mine });
  assert.deepEqual(ui.tap(stFor(m, 2), mine, mine), { sel: null }, 'secondo tocco: la lascia');
  assert.deepEqual(ui.tap(stFor(m, 1), mine, null), { sel: null }, 'non è una sua carta');
  const selling = ui.hand(stFor(m, 2), mine);
  assert.ok(selling.includes(`data-act="vendi:${mine}:5"`) && selling.includes(`data-play="${mine}"`));
  assert.deepEqual(ui.act(stFor(m, 2), `vendi:${mine}:5`), { type: 'vendi', card: mine, price: 5 });
  assert.equal(ui.act(stFor(m, 2), `vendi:${mine}:4`), null);
  m.act(2, { type: 'vendi', card: mine, price: 5 });
  assert.ok(ui.hand(stFor(m, 2), mine).includes(`data-act="togli:${mine}"`));
  assert.match(ui.hand(stFor(m, 3)), new RegExp(`data-act="compra:${mine}" aria-label="5 gettoni: compra [^"]+ da &lt;b&gt;Lella"`));
  // sulla TV ogni carta in vendita è un'entità: la figura, la pedina di chi vende, il prezzo con la parola
  assert.match(ui.table(stFor(m, null)), /class="mr-offerta-voce" role="img" aria-label="[^"]+ di &lt;b&gt;Lella: 5 gettoni">.*?class="mr-u">gettoni</);
  m.act(3, { type: 'compra', card: mine });
  assert.match(ui.table(stFor(m, null)), /Tonino compra .* da &lt;b&gt;Lella per 5 gettoni/);
  m.act(0, { type: 'estrai' });
  const s = m.state(), card = s.deckB[0], loser = s.lost.findIndex((h) => h.includes(card));
  const tv = ui.table(stFor(m, null));
  assert.ok(tv.includes(`data-fig="${card}"`) && tv.includes(loser >= 0 ? 'La perde ' : 'Non era di nessuno'));
  if (loser >= 0) assert.match(ui.hand(stFor(m, loser)), /L’avevi tu, è persa/);
  assert.equal(coinsText(1), '1 gettone'); assert.equal(coinsText(12), '12 gettoni');
  assert.deepEqual(ui.frames(null, stFor(m, null)).map((f) => f.ms), [0]);
  while (!m.status().over) m.act(0, service(m.legal(0)));
  const fine = ui.result(stFor(m, null));
  assert.match(fine, /fine-titolo/); assert.match(fine, /1° premio/); assert.match(fine, /Classifica/);
  assert.equal((fine.match(/<li[ >]/g) || []).length, 3 + 4);   // la riga di chi vince ha class="vince" (PL-B, M10)
});

test('mercante in fiera: file senza richiami al programma TV, senza parole vietate e senza CSS recente', () => {
  const dir = new URL('../../games/mercante-in-rete/', import.meta.url);
  const read = (f) => readFileSync(new URL(f, dir), 'utf8');
  for (const f of ['figure.js', 'ui.js', 'style.css']) assert.ok(!/denaro|soldi|\beuro\b|scommess/i.test(read(f)), f);
  // il nome «Mercante in fiera» è una decisione dell'utente del 10/12/2026 (docs/DECISIONI.md); restano vietati i
  // richiami al programma televisivo e ai mazzi degli editori
  for (const f of ['figure.js', 'ui.js', 'style.css', 'rules.js']) assert.ok(!/programma|televisiv|canale|conduttor|dal negro|modiano|masenghini/i.test(read(f).replace(/\/\/.*$/gm, '')), f);
  assert.ok(!/\beuro\b|scommess|soldi/i.test(read('rules.js')));
  const css = read('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/:has\(|color-mix|@container|@layer|:is\(|:where\(|\binset\b|aspect-ratio/.test(css), 'niente CSS recente');
  assert.ok(!/&\s*[.:{>]/.test(css), 'niente nesting');
  for (const [, sel] of css.matchAll(/(?:^|})\s*([^{}@]+)\{/g)){
    for (const part of sel.split(',')) assert.ok(/\.mr[-\s.:]|\.mr$|\.mr-|gioco-mercante-in-rete/.test(part.trim()), `selettore fuori dal prefisso: ${part.trim()}`);
  }
  assert.deepEqual(RAISES, [1, 2, 5]);
});

// ---------- regia della TV (13 §5) ----------
const { testoVisibile } = await import('../../apps/hub/src/frasi.js');
/** I segni delle scene in un pezzo di HTML: { chiave, livello, titolo, sotto }. */
const segni = (h) => [...String(h).matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)].map(([, a]) => {
  const at = (k) => a.match(new RegExp(`data-${k}="([^"]*)"`))?.[1];
  return { chiave: at('k'), livello: Number(at('livello')), titolo: at('titolo'), sotto: at('sotto') ?? '', figura: at('figura') ?? '', icona: at('icona') ?? '' };
});
/** Il posto di un giocatore sulla TV (il riquadro .mr-posto con il suo nome). */
const postoDi = (h, nome) => String(h).split('<div class="t-posto mr-posto').find((x) => x.includes(`class="mr-nome chi-nome">${nome}<`)) || '';

test('mercante in fiera, TV: il momento dice chi fa che cosa in ogni fase', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  const mom = () => ui.moment(stFor(m, null));
  assert.equal(testoVisibile(mom()), 'A Sceglie Ada che cosa vendere');
  assert.match(mom(), /<span class="chi-fa-testo">Sceglie Ada<\/span><\/span> <small>che cosa vendere<\/small>$/);
  m.act(0, { type: 'lotto', n: 1 });
  assert.equal(mom(), 'Fate le offerte dal telefono');
  m.act(1, { type: 'offri', amount: 5 });
  assert.match(mom(), /class="pedina[^"]*"[^>]*>P<\/span><span class="chi-fa-testo">Offre di più Pino<\/span><\/span> <small>5 gettoni<\/small>$/);
  m.act(3, { type: 'offri', amount: 6 });
  assert.match(mom(), /Offre di più Tonino<\/span><\/span> <small>6 gettoni<\/small>$/);
  m.act(0, { type: 'aggiudica' });
  skipAuction(m);
  // dopo l'asta le carte e i premi escono da soli (rules.automatica, 20/12): nessuno «estrae»
  assert.equal(mom(), 'Le carte escono da sole <small>intanto si compra e si vende</small>');
  while (m.state().phase === 'estrazione') m.act(0, { type: 'estrai' });
  assert.equal(mom(), 'Si scopre il 3° premio');
  m.act(0, { type: 'scopri' });
  assert.equal(mom(), 'Si scopre il 2° premio');
  for (const f of [mom()]) assert.doesNotMatch(f, /montepremi|vincit|soldi/i);
});

test('mercante in fiera, TV: il centro non ripete il momento (chi sceglie, chi estrae, chi offre di più)', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  assert.doesNotMatch(vede(ui.table(stFor(m, null))), /sceglie che cosa vendere/);
  assert.match(vede(ui.table(stFor(m, null))), /4 carte da vendere/, 'quante ne restano da vendere resta');
  skipAuction(m);
  const centro = (h) => h.split('<div class="mr-centro">')[1].split('<div class="mr-giocatori">')[0];
  assert.match(vede(centro(ui.table(stFor(m, null)))), /Asta finita/);
  assert.doesNotMatch(vede(centro(ui.table(stFor(m, null)))), /Estrae/);
  while (m.state().phase === 'estrazione') m.act(0, { type: 'estrai' });
  assert.doesNotMatch(vede(ui.table(stFor(m, null))), /vincono tutte|si scoprono i premi/);
});

test('mercante in fiera, TV: «Venduta» con il martelletto e chi compra, finché è l’ultima cosa successa', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  m.act(0, { type: 'lotto', n: 2 }); m.act(1, { type: 'offri', amount: 5 });
  assert.deepEqual(segni(ui.table(stFor(m, null))), [], 'niente scena per le offerte');
  m.act(0, { type: 'aggiudica' });
  const carte = m.state().last.cards;
  for (const seat of [null, 2]){
    const tv = ui.table(stFor(m, seat));
    assert.deepEqual(segni(tv), [{ chiave: `scena-mr-venduta-${carte.join('-')}`, livello: 2, titolo: 'Vendute', sotto: 'Pino · 5 gettoni', figura: 'martelletto', icona: '' }]);
    assert.ok(tv.split('<div class="mr-centro">')[1].includes('scena-segno'), 'al centro, dove si è fatta l’asta');
  }
  m.act(0, { type: 'lotto', n: 1 });
  assert.deepEqual(segni(ui.table(stFor(m, null))), [], 'un lotto nuovo: la vendita non è più l’ultima cosa');
  m.act(2, { type: 'offri', amount: 1 }); m.act(0, { type: 'aggiudica' });
  assert.equal(segni(ui.table(stFor(m, null)))[0].titolo, 'Venduta', 'una carta sola');
  assert.equal(segni(ui.table(stFor(m, null)))[0].sotto, '&lt;b&gt;Lella · 1 gettone', 'il nome protetto');
});

test('mercante in fiera, TV: alla fine dell’asta «Si estrae» (livello 3) insieme all’ultima vendita, una volta', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  while (m.state().auction.length > 1 || m.state().lot) m.act(0, service(m.legal(0)));
  m.act(0, { type: 'lotto', n: 1 }); m.act(3, { type: 'offri', amount: 2 }); m.act(0, { type: 'aggiudica' });
  assert.equal(m.state().phase, 'estrazione');
  const s = segni(ui.table(stFor(m, null)));
  assert.deepEqual(s.map((x) => [x.titolo, x.livello]), [['Venduta', 2], ['Si estrae', 3]]);
  assert.equal(s[1].chiave, 'scena-mr-fase-estrazione'); assert.equal(s[1].icona, 'mazzo');
  // chi mette una carta in vendita non cambia l'ultima cosa successa; la prima carta estratta sì
  const mia = m.state().hands[1][0];
  m.act(1, { type: 'vendi', card: mia, price: 3 });
  assert.equal(segni(ui.table(stFor(m, null))).length, 2);
  m.act(0, { type: 'estrai' });
  assert.ok(!segni(ui.table(stFor(m, null))).some((x) => x.titolo === 'Si estrae'));
  // con l'asta ritirata («Nessuno la vuole») c'è lo stesso; senza asta (variante «carte») no
  const r = skipAuction(createMatch(game, { seats: 4, seed: seedOf(3) }));
  assert.deepEqual(segni(ui.table(stFor(r, null))).map((x) => x.titolo), ['Si estrae']);
  const senza = createMatch(game, { seats: 4, seed: SEED, options: { carte: 'il più possibile, anche senza asta' } });
  assert.equal(senza.state().phase, 'estrazione');
  assert.deepEqual(segni(ui.table(stFor(senza, null))), []);
});

test('mercante in fiera, TV: la carta estratta di qualcuno è «Persa» accanto al suo posto; di nessuno, niente', () => {
  const m = skipAuction(createMatch(game, { seats: 4, seed: SEED }));
  let persa = 0, nessuno = 0;
  while (m.state().phase === 'estrazione'){
    m.act(0, { type: 'estrai' });
    const l = m.state().last, tv = ui.table(stFor(m, null));
    if (l.seat == null){ nessuno++; assert.deepEqual(segni(tv), []); continue; }
    persa++;
    const nome = NAMES[l.seat].replace('<', '&lt;').replace('>', '&gt;');
    assert.deepEqual(segni(postoDi(tv, nome)), [{ chiave: `scena-mr-persa-${l.card}`, livello: 2, titolo: 'Persa', sotto: nome, figura: '', icona: '' }]);
    assert.equal(segni(tv).length, 1, 'solo lì');
    // sul telefono di chi l'ha persa il suo posto non c'è (lo dice il suo momento); sugli altri sì
    assert.deepEqual(segni(ui.table(stFor(m, l.seat))), []);
    assert.equal(segni(ui.table(stFor(m, (l.seat + 1) % 4))).length, 1);
  }
  assert.ok(persa > 0 && nessuno > 0);
  // la carta estratta resta l'ultima cosa anche all'inizio dei premi; il premio scoperto la sostituisce
  m.act(0, { type: 'scopri' });
  assert.ok(!segni(ui.table(stFor(m, null))).some((x) => x.titolo === 'Persa'));
});

test('mercante in fiera, TV: il premio senza padrone è «Di nessuno» e dice dove vanno i gettoni', () => {
  // un premio che non è l'ultimo, con la gemella fra le carte dell'asta: il mercante la ritira e resta di nessuno
  let m = null;
  for (let k = 1; k < 200 && !m; k++){
    const c = createMatch(game, { seats: 4, seed: seedOf(k + 500) });
    const s = c.state();
    if (s.prizeCards.slice(0, -1).some((p) => s.auction.includes(p))) m = c;
  }
  assert.ok(m, 'un seme adatto');
  const vuoto = m.state().prizeCards.findIndex((p) => m.state().auction.includes(p));
  skipAuction(m);
  while (m.state().phase === 'estrazione') m.act(0, { type: 'estrai' });
  for (let i = 0; i <= vuoto; i++) m.act(0, { type: 'scopri' });
  const l = m.state().last;
  assert.equal(l.type, 'premio'); assert.equal(l.seat, null);
  const tv = ui.table(stFor(m, null));
  assert.deepEqual(segni(tv), [{ chiave: `scena-mr-premio-${vuoto}`, livello: 2, titolo: 'Di nessuno', sotto: `${coinsText(l.amount)} passano al prossimo premio`, figura: '', icona: 'gettone' }]);
  assert.match(vede(tv), new RegExp(`Non è di nessuno: ${coinsText(l.amount)} passano al prossimo premio`));
  // una compravendita dopo: il premio non è più l'ultima cosa successa
  const vivo = m.state().hands.findIndex((h) => h.length);
  const altro = (vivo + 1) % 4;
  m.act(vivo, { type: 'vendi', card: m.state().hands[vivo][0], price: 1 });
  m.act(altro, { type: 'compra', card: m.state().offers[0].card });
  assert.deepEqual(segni(ui.table(stFor(m, null))), []);
});
