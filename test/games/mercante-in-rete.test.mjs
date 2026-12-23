import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import game, { cardsEach, splitPot, fermate, RAISES, PRICES, LOT_MAX, OFFERTE, RICHIESTA_DURA, TEMPI, ULTIME, APRE_MS } from '../../games/mercante-in-rete/rules.js';
import { FIGURE, FIGURE_IDS, figura, nomeInFrase, SFUMATURE } from '../../games/mercante-in-rete/figure.js';
import ui, { coinsText, siBacheca, inBacheca, BACHECA } from '../../games/mercante-in-rete/ui.js';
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

/** Mossa che fa avanzare la partita: la scelta del mercante o la mossa del tavolo (automatica()), sempre al posto 0. */
const SERVICE = ['lotto', 'batti', 'estrai', 'scopri', 'finisci'];
const service = (legal) => legal.find((a) => SERVICE.includes(a.type));

/** I tre colpi del martelletto: la carta va a chi ha offerto di più, o resta fuori dal gioco. */
const treColpi = (m) => { for (let k = 0; k < 3; k++) m.act(0, { type: 'batti' }); };
const estraiTutto = (m) => { while (m.state().phase === 'estrazione') m.act(0, { type: 'estrai' }); return m; };

/** Porta la partita oltre l'asta: nessuno offre, tutto resta fuori dal gioco. */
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
    if (rnd.next() < 0.45) m.act(0, go);
    else {
      const seat = can[rnd.int(can.length)];
      const legal = m.legal(seat);
      // fra tanti prezzi possibili le risposte alle offerte sono rare: ogni tanto si sceglie prima il tipo di mossa
      const tipi = [...new Set(legal.map((a) => a.type))], tipo = tipi[rnd.int(tipi.length)];
      const tra = rnd.next() < 0.5 ? legal : legal.filter((a) => a.type === tipo);
      m.act(seat, tra[rnd.int(tra.length)]);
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
        // 2. tolte le carte che per regola sono scoperte (quelle dei giocatori, anche se in vendita o chieste, in asta, uscite), nel JSON della
        //    vista non resta il nome di nessuna figura: né premi coperti, né ordine futuro, né carte ancora da vendere
        const rest = { ...v, hands: null, lost: null, lot: null, unsold: null, drawn: null, offers: null, richieste: null, rifiuti: null, last: null,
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
  assert.deepEqual(m.legal(0), [{ type: 'lotto', n: 1 }, { type: 'apri' }], 'una sola carta da vendere; `apri` è la mossa del tavolo');
  assert.deepEqual(m.legal(1), []);
  assert.equal(m.status().turn, 0);
  assert.throws(() => m.act(1, { type: 'lotto', n: 1 }), RuleError);
  assert.throws(() => m.act(0, { type: 'lotto', n: 2 }), RuleError);
  assert.throws(() => m.act(1, { type: 'offri', amount: 1 }), RuleError, 'niente in vendita');
  m.act(0, { type: 'lotto', n: 1 });
  assert.deepEqual(m.view(null).lot, { cards: [lotCard], bid: 0, by: null, conto: 0 });
  assert.equal(m.status().turn, null, 'durante le offerte non c’è un turno');

  // tutti possono offrire insieme, mercante compreso
  for (const seat of [0, 1, 2]) assert.deepEqual(m.legal(seat).filter((a) => a.type === 'offri').map((a) => a.amount), [1, 2, 5]);
  assert.deepEqual(m.legal(0).at(-1), { type: 'batti' });
  for (const type of ['aggiudica', 'ritira']) assert.throws(() => m.act(0, { type }), RuleError, 'il mercante non chiude più l’asta (MER-7)');
  assert.throws(() => m.act(1, { type: 'batti' }), RuleError);
  assert.throws(() => m.act(1, { type: 'offri', amount: 0 }), RuleError);
  assert.throws(() => m.act(1, { type: 'offri', amount: 3 }), RuleError, 'rilanci solo di 1, 2 o 5');

  m.act(2, { type: 'offri', amount: 2 });
  assert.throws(() => m.act(1, { type: 'offri', amount: 2 }), /Qualcuno ha offerto prima di te: adesso siamo a 2 gettoni\./, 'offerta uguale arrivata dopo: rifiutata, e si dice perché');
  assert.throws(() => m.act(1, { type: 'offri', amount: 1 }), RuleError, 'sotto l’offerta più alta');
  assert.deepEqual(m.legal(2), [], 'chi ha l’offerta più alta non rilancia su sé stesso');
  assert.throws(() => m.act(2, { type: 'offri', amount: 3 }), RuleError);
  assert.deepEqual(m.legal(1).map((a) => a.amount), [3, 4, 7]);
  // due colpi, poi un rilancio: il conto torna a zero (MER-1)
  m.act(0, { type: 'batti' }); m.act(0, { type: 'batti' });
  assert.equal(m.view(1).lot.conto, 2);
  assert.equal(total(m.state()), 90, 'le offerte non spostano monete finché la carta non è venduta');
  assert.deepEqual(m.state().chips, [20, 20, 20]);

  m.act(1, { type: 'offri', amount: 7 });
  assert.deepEqual(m.view(null).lot, { cards: [lotCard], bid: 7, by: 1, conto: 0 }, 'dopo un rilancio si ricomincia da uno');
  m.act(0, { type: 'offri', amount: 12 });
  m.act(2, { type: 'offri', amount: 17 });
  assert.deepEqual(m.legal(1).map((a) => a.amount), [18, 19], 'non oltre le monete possedute');
  assert.throws(() => m.act(1, { type: 'offri', amount: 22 }), RuleError);
  m.act(1, { type: 'offri', amount: 19 });
  assert.deepEqual(m.legal(2).map((a) => a.amount), [20]);
  m.act(2, { type: 'offri', amount: 20 });
  assert.deepEqual(m.legal(1), [], 'nessuno può più rilanciare');
  assert.deepEqual(m.legal(0), [{ type: 'batti' }]);
  assert.equal(game.automatica(m.state()).ms, TEMPI.svelto, 'e allora i colpi vengono subito');

  const before = m.state();
  treColpi(m);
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
  assert.deepEqual(m.legal(0), [...[1, 2, 3].map((n) => ({ type: 'lotto', n })), { type: 'apri' }]);
  assert.equal(LOT_MAX, 3);
  m.act(0, { type: 'lotto', n: 3 });
  assert.deepEqual(m.view(4).lot.cards, [a, b, c]);
  assert.equal(m.view(4).auctionLeft, 1);
  assert.throws(() => m.act(0, { type: 'lotto', n: 1 }), RuleError, 'un lotto alla volta');
  m.act(3, { type: 'offri', amount: 5 });
  treColpi(m);
  assert.equal(m.state().hands[3].length, 9, 'il lotto intero va a chi offre di più');
  assert.equal(m.state().phase, 'asta');
  assert.deepEqual(m.legal(0), [{ type: 'lotto', n: 1 }, { type: 'apri' }]);
  m.act(0, { type: 'apri' });                                           // il tavolo, se il mercante non sceglie
  assert.deepEqual(m.view(null).lot.cards, [d]);
  treColpi(m);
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
  treColpi(m);                                                           // tutte le 40 carte hanno un padrone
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
    m.act(0, { type: 'scopri' });
    const s = m.state();
    chips[owner] += start.prizeAmounts[i];
    assert.deepEqual(s.chips, chips);
    assert.deepEqual(s.payouts[i], { index: i, card, seat: owner, amount: start.prizeAmounts[i] });
    assert.deepEqual(m.view(null).prizes[i], { amount: start.prizeAmounts[i], fixed: true, open: true, card, seat: owner });
    assert.equal(total(s), 150);
    assert.equal(m.status().over, false, 'dopo l’ultimo premio il tavolo lo lascia in vista (MER-5)');
  }
  assert.equal(m.state().phase, 'finale');
  assert.deepEqual(m.legal(0), [{ type: 'finisci' }]); assert.deepEqual(m.legal(1), []);
  assert.ok(game.automatica(m.state()).ms + game.pausa(m.state()) >= 6000, 'almeno 6 secondi');
  m.act(0, { type: 'finisci' });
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
  assert.equal(t.phase, 'finale'); assert.equal(t.pot, 0); assert.equal(t.split, null);
  assert.equal(total(t), 200);
  // anche l'ultimo è di nessuno: le monete rimaste si dividono tra tutti, il resto dal mercante in poi
  const last = structuredClone(first);
  last.hands[1] = last.hands[1].filter((c) => c !== 'c3'); last.unsold.push('c3');
  let u = last;
  for (let i = 0; i < 3; i++) u = game.apply(u, 0, { type: 'scopri' });
  assert.deepEqual(u.split, [3, 3, 3, 2], '11 monete in quattro: 3, 3, 3, 2');
  assert.deepEqual(u.chips, last.chips.map((c, i) => c + [3, 3, 3, 2][i] + (i === 2 ? 9 : 0)));
  assert.equal(u.pot, 0); assert.equal(total(u), 200);
  assert.deepEqual(game.status(game.apply(u, 0, { type: 'finisci' })).result.split, [3, 3, 3, 2]);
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
  assert.throws(() => m.act(2, { type: 'compra', card, price: 5 }), RuleError, 'non è in vendita');
  m.act(1, { type: 'vendi', card, price: 30 });
  assert.deepEqual(m.view(null).offers, [{ seat: 1, card, price: 30 }]);
  assert.ok(!m.legal(2).some((a) => a.type === 'compra'), '30 monete non le ha nessuno');
  assert.throws(() => m.act(2, { type: 'compra', card, price: 30 }), RuleError);
  assert.throws(() => m.act(1, { type: 'vendi', card, price: 5 }), RuleError, 'è già in vendita');
  assert.throws(() => m.act(2, { type: 'togli', card }), RuleError);
  m.act(1, { type: 'togli', card });
  assert.deepEqual(m.state().offers, []);
  m.act(1, { type: 'vendi', card, price: 8 });
  assert.throws(() => m.act(1, { type: 'compra', card, price: 8 }), RuleError, 'non si compra la propria carta');
  assert.deepEqual(m.legal(3).filter((a) => a.type === 'compra'), [{ type: 'compra', card, price: 8 }]);
  // il dito è partito quando costava 5: la mossa non vale più e si dice il prezzo nuovo (MER-7)
  assert.throws(() => m.act(3, { type: 'compra', card, price: 5 }), /Il prezzo è cambiato: adesso costa 8 gettoni\./);
  assert.throws(() => m.act(3, { type: 'compra', card }), RuleError, 'senza prezzo non si compra');
  m.act(3, { type: 'compra', card, price: 8 });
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
    [0, null], [0, {}], [0, { type: 'boh' }], [0, { type: 'estrai' }], [0, { type: 'scopri' }], [0, { type: 'aggiudica' }], [0, { type: 'ritira' }], [0, { type: 'batti' }], [0, { type: 'finisci' }], [1, { type: 'apri' }],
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
  for (const [seat, action] of [[1, { type: 'offri', amount: 3 }], [1, { type: 'offri', amount: 46 }], [1, { type: 'offri', amount: '1' }], [1, { type: 'offri' }], [0, { type: 'aggiudica' }], [2, { type: 'batti' }], [0, { type: 'apri' }], [0, { type: 'estrai' }], [1, { type: 'chiedi', card: s.hands[2][0], price: 5 }]]){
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
      const options = { monete: monete[(n + k) % 3], quota: quote[k % 2], premi: premi[(n + k) % 3], carte: carte[k === 3 ? 1 : k === 2 ? 2 : 0] };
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
        for (const q of s.richieste){
          assert.ok(s.hands[q.a].includes(q.card) && q.da !== q.a, 'si chiedono solo carte vive di un altro');
          assert.ok(q.price <= s.chips[q.da], 'un’offerta che non si può pagare non resta');
          assert.ok(!s.offers.some((o) => o.card === q.card));
        }
        assert.equal(new Set(s.richieste.map((q) => q.da)).size, s.richieste.length, 'un’offerta per volta a testa');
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
  treColpi(resumed); treColpi(a);
  assert.deepEqual(resumed.state(), a.state());
});

// ---------- rinnovo del 22/12/2026: tempi del tavolo, trattative, stati salvati ----------
/** Fa la mossa del tavolo (automatica) e dice quanto si è aspettato. */
function tavolo(m){
  const a = game.automatica(m.state()), attesa = a.ms + game.pausa(m.state());
  assert.equal(a.conPersone, true, 'con tutti i telefoni scollegati si aspetta');
  assert.ok(m.legal(a.seat).some((x) => JSON.stringify(x) === JSON.stringify(a.action)), `la mossa del tavolo non è valida: ${a.action.type}`);
  m.act(a.seat, a.action);
  return attesa;
}

test('mercante in fiera: se nessuno tocca niente la partita arriva in fondo da sola (MER-7)', () => {
  for (const [n, carte] of [[3, 'in parti uguali, con asta'], [8, 'in parti uguali, con asta'], [20, 'poche a testa, il resto in vendita']]){
    const m = createMatch(game, { seats: n, seed: seedOf(n), options: { carte } });
    let asta = 0, estrazione = 0, premi = 0, passi = 0;
    while (m.state().phase !== 'over'){
      const f = m.state().phase, ms = tavolo(m);
      if (f === 'asta') asta += ms; else if (f === 'estrazione') estrazione += ms; else premi += ms;
      assert.ok(++passi < 300, 'la partita gira a vuoto');
    }
    assert.ok(asta > 0 && asta < 12 * 60000);
    assert.ok(premi < 60000, `${n} giocatori: i premi in meno di un minuto (${premi})`);
    if (carte !== 'poche a testa, il resto in vendita') assert.ok(estrazione >= 3 * 60000 && estrazione <= 5 * 60000 + 30000, `${n} giocatori: estrazione di ${Math.round(estrazione / 1000)} s`);
  }
});

test('mercante in fiera: le chiavi del tavolo cambiano a ogni attesa nuova, e solo allora', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  const chiave = () => game.automatica(m.state()).chiave;
  const viste = new Set([chiave()]);
  const nuova = (perche) => { assert.ok(!viste.has(chiave()), perche); viste.add(chiave()); };
  m.act(0, { type: 'lotto', n: 1 }); nuova('un lotto nuovo');
  assert.equal(game.automatica(m.state()).ms, TEMPI.prima);
  m.act(1, { type: 'offri', amount: 1 }); nuova('un’offerta fa ripartire i secondi');
  assert.equal(game.automatica(m.state()).ms, TEMPI.attesa);
  m.act(0, { type: 'batti' }); nuova('un colpo');
  assert.equal(game.automatica(m.state()).ms, TEMPI.colpo);
  m.act(2, { type: 'offri', amount: 3 }); nuova('un rilancio dopo il colpo');
  skipAuction(m);
  assert.equal(game.automatica(m.state()).ms, TEMPI.inizio, 'prima della prima carta c’è tempo per la scena «Si estrae»');
  m.act(0, { type: 'estrai' });
  const k = chiave(), carta = m.state().hands[1][0];
  assert.equal(game.automatica(m.state()).ms, TEMPI.carta);
  m.act(1, { type: 'vendi', card: carta, price: 5 }); m.act(2, { type: 'compra', card: carta, price: 5 });
  assert.equal(chiave(), k, 'comprare e vendere non spostano la carta che sta per uscire');
});

test('mercante in fiera: il mercante si ferma due volte, con l’orologio, e rallenta alla fine (MER-3)', () => {
  assert.deepEqual(fermate(37), [13, 25]); assert.deepEqual(fermate(35), [12, 23]);
  const m = createMatch(game, { seats: 3, seed: SEED });
  m.act(0, { type: 'lotto', n: 1 }); m.act(1, { type: 'offri', amount: 1 }); treColpi(m);
  const ferme = [], attese = [];
  while (m.state().phase === 'estrazione'){
    const a = game.automatica(m.state()), v = m.view(1);
    assert.equal(v.ferma, !!a.fisso, 'la vista dice quando ci si ferma');
    if (a.fisso){ ferme.push(v.drawn.length); assert.equal(a.ms, TEMPI.ferma); } else attese.push(a.ms);
    m.act(0, { type: 'estrai' });
  }
  assert.deepEqual(ferme, [13, 25]);
  assert.deepEqual(attese.slice(-ULTIME), Array(ULTIME).fill(TEMPI.ultime), 'le ultime carte più lente');
});

test('mercante in fiera: «Poche a testa, il resto all’asta» è un’opzione spenta, da 3 a 20 (MER-3)', () => {
  const poche = 'poche a testa, il resto in vendita';
  assert.equal(game.options.carte.default, 'in parti uguali, con asta');
  assert.ok(game.options.carte.values.includes(poche));
  for (let n = 3; n <= 20; n++){
    const s = createMatch(game, { seats: n, seed: seedOf(n), options: { carte: poche } }).state();
    assert.ok(s.hands.every((h) => h.length === cardsEach(n, poche)) && s.hands[0].length >= 1 && s.hands[0].length <= 3);
    assert.ok(s.auction.length >= 20, `${n} giocatori: ${s.auction.length} carte all’asta`);
    assert.deepEqual(sorted([...s.hands.flat(), ...s.auction]), ALL);
  }
});

test('mercante in fiera: «Me la vendi?», l’offerta per la carta di un altro (MER-4)', () => {
  const m = skipAuction(createMatch(game, { seats: 4, seed: SEED, options: { monete: 30, quota: 10 } }));   // 20 a testa
  // una figura di Pino che non esce nelle prossime tre carte
  const presto = m.state().deckB.slice(0, RICHIESTA_DURA + 1);
  const [card, altra] = m.state().hands[1].filter((c) => !presto.includes(c));
  assert.deepEqual(m.legal(2).filter((a) => a.type === 'chiedi' && a.card === card).map((a) => a.price), OFFERTE.filter((p) => p <= 20));
  assert.ok(!m.legal(1).some((a) => a.type === 'chiedi' && a.card === card), 'non a sé stessi');
  for (const price of [3, 30, '5']) assert.throws(() => m.act(2, { type: 'chiedi', card, price }), RuleError);
  m.act(2, { type: 'chiedi', card, price: 10 });
  assert.deepEqual(m.view(null).richieste, [{ da: 2, a: 1, card, price: 10 }], 'a carte scoperte anche le offerte le vedono tutti');
  assert.throws(() => m.act(2, { type: 'chiedi', card: altra, price: 2 }), /aspetta la risposta/, 'una per volta');
  assert.ok(m.legal(2).some((a) => a.type === 'disdici') && !m.legal(3).some((a) => a.type === 'accetta'));
  assert.throws(() => m.act(3, { type: 'accetta', card, da: 2, price: 10 }), RuleError, 'risponde solo chi ha la carta');
  assert.throws(() => m.act(1, { type: 'accetta', card, da: 2, price: 5 }), /adesso è di 10 gettoni/, 'il prezzo visto conta anche qui');
  // «Tieni»: per questa carta non può richiedere subito
  m.act(1, { type: 'rifiuta', card, da: 2 });
  assert.deepEqual(m.view(2).rifiuti, [{ da: 2, a: 1, card }]);
  assert.throws(() => m.act(2, { type: 'chiedi', card, price: 20 }), RuleError);
  assert.ok(m.legal(2).some((a) => a.type === 'chiedi' && a.card === altra));
  m.act(0, { type: 'estrai' });
  assert.deepEqual(m.view(2).rifiuti, [], 'dopo una carta nuova sì');
  // «Vendi»: la carta e i gettoni cambiano padrone, il totale no
  m.act(2, { type: 'chiedi', card, price: 10 });
  const prima = m.state().chips;
  m.act(1, { type: 'accetta', card, da: 2, price: 10 });
  const s = m.state();
  assert.ok(s.hands[2].includes(card) && !s.hands[1].includes(card));
  assert.deepEqual(s.chips, [prima[0], prima[1] + 10, prima[2] - 10, prima[3]]);
  assert.deepEqual(s.richieste, []); assert.equal(total(s), 120);
});

test('mercante in fiera: un’offerta senza risposta cade da sola', () => {
  const base = skipAuction(createMatch(game, { seats: 4, seed: SEED }));
  const rifai = () => createMatch(game, { saved: JSON.parse(JSON.stringify(base.snapshot())) });
  const s0 = base.state(), prossime = s0.deckB.slice(0, RICHIESTA_DURA);
  // dopo RICHIESTA_DURA carte
  const lunga = s0.hands[1].find((c) => !prossime.includes(c));
  let m = rifai(); m.act(2, { type: 'chiedi', card: lunga, price: 5 });
  for (let k = 1; k <= RICHIESTA_DURA; k++){ m.act(0, { type: 'estrai' }); assert.equal(m.state().richieste.length, k < RICHIESTA_DURA ? 1 : 0, `dopo ${k} carte`); }
  // se la carta esce
  const esce = s0.deckB.find((c) => s0.hands.flat().includes(c)), di = s0.hands.findIndex((h) => h.includes(esce)), da = (di + 1) % 4;
  m = rifai(); while (m.state().deckB[m.state().drawn] !== esce) m.act(0, { type: 'estrai' });
  m.act(da, { type: 'chiedi', card: esce, price: 5 });
  m.act(0, { type: 'estrai' });
  assert.deepEqual(m.state().richieste, []);
  assert.throws(() => m.act(di, { type: 'accetta', card: esce, da, price: 5 }), RuleError);
  // se chi offriva spende i gettoni altrove
  m = rifai(); m.act(2, { type: 'chiedi', card: lunga, price: 30 });
  const cara = s0.hands[3][0];
  m.act(3, { type: 'vendi', card: cara, price: 20 }); m.act(2, { type: 'compra', card: cara, price: 20 });
  assert.deepEqual(m.state().richieste, [], 'restano 25 gettoni: l’offerta di 30 non vale più');
  // se la carta va in vendita a un prezzo
  m = rifai(); m.act(2, { type: 'chiedi', card: lunga, price: 5 }); m.act(1, { type: 'vendi', card: lunga, price: 8 });
  assert.deepEqual(m.state().richieste, []);
});

test('mercante in fiera: una partita salvata prima del rinnovo va avanti', () => {
  const vecchio = (s) => { const o = structuredClone(s); delete o.richieste; delete o.rifiuti; if (o.lot) delete o.lot.conto; delete o.daSolo; return o; };
  const m = createMatch(game, { seats: 4, seed: SEED });
  m.act(0, { type: 'lotto', n: 2 }); m.act(1, { type: 'offri', amount: 2 });
  for (const fino of ['asta', 'estrazione', 'premi']){
    if (fino === 'estrazione') skipAuction(m); if (fino === 'premi') estraiTutto(m);
    let s = vecchio(m.state());
    for (let k = 0; s.phase !== 'over' && k < 200; k++){
      for (const seat of [null, 0, 2]){
        const st = { table: { members: membersOf(4), options: m.options, game: game.id }, me: seat == null ? null : { seat, id: `g${seat}` }, view: game.view(s, seat), legal: seat == null ? [] : game.legal(s, seat), status: game.status(s) };
        assert.doesNotMatch(ui.table(st) + (s.phase === 'over' ? '' : ui.hand(st, null)) + ui.moment(st), /undefined|NaN|\[object/);
      }
      const a = game.automatica(s); s = game.apply(s, a.seat, a.action);
    }
    assert.equal(s.phase, 'over', `dalla fase ${fino}`);
  }
});

const { createTable, handle, tick, presence, stateFor, wakeAt } = await import('../../services/table/src/table.js');
test('mercante in fiera, al tavolo: un rilancio 100 ms prima del colpo sposta il colpo di almeno 4 secondi (MER-1)', async () => {
  const games = { [game.id]: { rules: game, bot: null } };
  const table = createTable('ABCDE', 1000), atts = [];
  for (const [i, name] of ['Anna', 'Bruno', 'Carla'].entries()){
    const att = { role: 'p' }; atts.push(att);
    assert.ok((await handle(table, att, { t: 'ciao', name, key: `chiave-segreta-numero-${i}`.padEnd(24, 'x') }, { games, now: 1000 })).ok);
  }
  const online = new Set(atts.map((a) => a.id));
  assert.ok((await handle(table, atts[0], { t: 'gioco', game: game.id }, { games, now: 1000 })).ok);
  assert.ok((await handle(table, atts[0], { t: 'via' }, { games, now: 2000, online })).ok);
  for (const [i, att] of atts.entries()) await handle(table, att, { t: 'numero', impronta: table.mescola?.impronta, numero: String(i + 1).repeat(32) }, { games, now: 2000, online });
  presence(table, online, 2000);
  assert.equal(table.phase, 'partita');
  const vista = (att, now) => stateFor(table, att, { games, now, online });
  assert.ok(vista(atts[0], 2000).legal.some((a) => a.type === 'lotto'), 'il mercante sceglie');
  assert.ok(!vista(atts[0], 2000).legal.some((a) => a.type === 'apri' || a.type === 'batti'), 'le mosse del tavolo non arrivano sul telefono');
  assert.ok((await handle(table, atts[0], { t: 'mossa', action: { type: 'lotto', n: 1 } }, { games, now: 3000, online })).ok);
  assert.ok(!vista(atts[0], 3000).legal.some((a) => a.type === 'batti'));
  assert.ok((await handle(table, atts[1], { t: 'mossa', action: { type: 'offri', amount: 1 } }, { games, now: 4000, online })).ok);
  let quando = wakeAt(table, 4000);
  tick(table, { games, now: quando, online });
  assert.equal(vista(null, quando).view.lot.conto, 1, 'E uno…');
  const colpo = wakeAt(table, quando), ora = colpo - 100;
  assert.ok((await handle(table, atts[2], { t: 'mossa', action: { type: 'offri', amount: 2 } }, { games, now: ora, online })).ok);
  assert.ok(wakeAt(table, ora) - ora >= 4000, `il colpo arriva dopo ${wakeAt(table, ora) - ora} ms`);
  assert.equal(tick(table, { games, now: colpo, online }), false, 'il colpo di prima non c’è più');
  // nessuno tocca più niente: l'asta finisce e si estrae
  let now = ora;
  for (let k = 0; k < 40 && vista(null, now).view.phase === 'asta'; k++){ now = wakeAt(table, now); tick(table, { games, now, online }); }
  assert.equal(vista(null, now).view.phase, 'estrazione');
  assert.equal(vista(null, now).view.last.type, 'venduta');
});

// ---------- interfaccia ----------
const NAMES = ['Ada', 'Pino', '<b>Lella', 'Tonino', 'Rosa', 'Gigi'];
function membersOf(n){ return Array.from({ length: n }, (_, seat) => ({ id: `g${seat}`, name: NAMES[seat] || `Amico ${seat + 1}`, seat, bot: null })); }
/** Le mosse come arrivano sul telefono: senza quella del tavolo (table.js, legalAt). */
const mosseTel = (m, seat) => { const a = game.automatica(m.state()); return m.legal(seat).filter((x) => !(a && a.seat === seat && JSON.stringify(a.action) === JSON.stringify(x))); };
const stFor = (m, seat) => ({ table: { members: membersOf(m.seats), options: m.options, game: 'mercante-in-rete' }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: m.view(seat), legal: seat == null ? [] : mosseTel(m, seat), status: m.status() });
const actName = (a) => ({ lotto: () => `lotto:${a.n}`, offri: () => `offri:${a.amount}`, vendi: () => `vendi:${a.card}:${a.price}`, compra: () => `compra:${a.card}:${a.price}`, chiedi: () => `chiedi:${a.card}:${a.price}`,
  togli: () => `togli:${a.card}`, accetta: () => `accetta:${a.card}:${a.da}:${a.price}`, rifiuta: () => `rifiuta:${a.card}:${a.da}` }[a.type]?.() ?? a.type);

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
        const mia = seat != null ? (st.legal.find((a) => a.type === 'vendi' || a.type === 'togli')?.card ?? null) : null;
        const sua = st.legal.find((a) => a.type === 'chiedi')?.card ?? null;
        const viste = mm.status().over ? [ui.result(st)] : seat == null ? [ui.hand(st, null)] : [ui.hand(st, mia), ui.hand(st, sua ?? 'altri')];
        const out = [ui.table(st, mia), ...viste];
        html.push(...out, ui.moment(st));
        // una figura segreta può comparire solo come gemella scoperta (in mano a qualcuno): mai le altre
        for (const id of secret) if (!known.has(id)) assert.ok(!out.join('').includes(`data-fig="${id}"`), 'figura segreta disegnata');
        // ogni pulsante disegnato corrisponde a una mossa valida, e ogni mossa si trova in una delle due schede
        for (const h of viste) for (const [, name] of h.matchAll(/data-act="([^"]+)"/g)) assert.ok(ui.act(st, name), `pulsante senza mossa: ${name}`);
        for (const a of st.legal){
          assert.deepEqual(ui.act(st, actName(a)), a);
          if (a.type === 'chiedi') assert.deepEqual(ui.tap(st, a.card, null), { sel: a.card });
          else if (!['vendi', 'togli', 'disdici'].includes(a.type)) assert.ok(viste.join('').includes(`data-act="${actName(a)}"`), `manca il pulsante ${actName(a)}`);
          else if (a.type === 'disdici') assert.ok(ui.hand(st, null).includes('data-act="disdici"'));
        }
      }
    };
    snap(m);
    playRandom(m, rnd, snap);
    const all = html.join('\n');
    assert.ok(!/undefined|NaN|\[object|null/.test(all), 'testi incompleti');
    const testi = all.replace(/<[^>]*>/g, ' ');
    assert.ok(!/denaro|soldi|euro|scommess|vincit|azzardo|monet|puntat|in fiera|incass/i.test(testi), 'solo gettoni di gioco nel testo (PL-B, B10; le classi sono .mr-gettoni), nome nostro');
    assert.ok(!all.includes('<b>Lella') && all.includes('&lt;b&gt;Lella'), 'i nomi sono protetti');
    assert.match(all, /gettoni di gioco, senza valore/);
    for (const word of ['All’asta', 'E uno…', 'E due…', 'E tre!', 'Persa', 'in vendita', 'Compra', 'Si apre il 5° premio', 'Classifica', 'Mercante']) assert.ok(all.includes(word), `manca «${word}»`);
  }
});

test('mercante in fiera: pulsanti del telefono nelle varie fasi', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  // quante ne restano: il numero con la sua parola, la frase intera per il lettore di schermo
  assert.match(ui.hand(stFor(m, 0)), /Quante carte metti all’asta\? <small><span class="conta piccola(?: conta-lunga)?" data-k="conta-carte" role="img" aria-label="Ne restano 4 da vendere">/);
  assert.match(vede(ui.hand(stFor(m, 0))), /Quante carte metti all’asta\? 4 da vendere/);
  assert.match(vede(ui.hand(stFor(m, 1))), /Sceglie Ada/);
  assert.match(ui.hand(stFor(m, null)), /^<p class="momento" aria-live="polite"><span><span class="chi-fa"><svg[^>]*data-ico="occhio"[^]*<span class="chi-fa-testo">Stai guardando la partita<\/span><\/span><\/span><\/p>$/, 'il momento comune (PL-B, B6)');
  assert.deepEqual(ui.act(stFor(m, 0), 'lotto:1'), { type: 'lotto', n: 1 });
  assert.equal(ui.act(stFor(m, 1), 'lotto:1'), null);
  assert.equal(ui.act(stFor(m, 0), 'estrai'), null);
  m.act(0, { type: 'lotto', n: 1 });
  const h1 = ui.hand(stFor(m, 1));
  for (const x of [1, 2, 5]) assert.ok(h1.includes(`data-act="offri:${x}"`));
  assert.match(h1, /Nessuna offerta/);
  assert.doesNotMatch(ui.hand(stFor(m, 0)), /data-act="(ritira|aggiudica|batti)"/, 'nessuno chiude l’asta a mano');
  assert.match(ui.table(stFor(m, null)), /Nessuna offerta/);
  m.act(1, { type: 'offri', amount: 5 });
  // chi è in testa: le parole e la pedina; i gettoni si vedono sopra, accanto alla carta, e qui li legge la voce
  const voce = (h) => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  assert.match(voce(ui.hand(stFor(m, 1))), /Sei in testa con 5 gettoni/);
  assert.doesNotMatch(vede(ui.hand(stFor(m, 1)).split('<div')[0]), /5 gettoni/, 'nel momento il numero non si ripete');
  assert.ok(!ui.hand(stFor(m, 1)).includes('data-act="offri'));
  assert.match(voce(ui.hand(stFor(m, 2))), /Pino offre 5 gettoni/);
  assert.match(vede(ui.table(stFor(m, null))), /All’asta (P )?Pino 5 gettoni/, 'sulla TV chi offre di più e quanto, in grande');
  // il conto del martelletto si vede anche sul telefono, sopra i pulsanti
  m.act(0, { type: 'batti' });
  assert.match(vede(ui.hand(stFor(m, 2))), /E uno… /); assert.match(vede(ui.table(stFor(m, null))), /E uno…/);
  m.act(0, { type: 'batti' });
  assert.match(vede(ui.hand(stFor(m, 1))), /E due…/);
  assert.equal(ui.moment(stFor(m, null)), 'Ultima chiamata');
  assert.equal(ui.act(stFor(m, 2), 'offri:6').amount, 6);
  assert.equal(ui.act(stFor(m, 2), 'offri:5'), null);
  m.act(0, { type: 'batti' });
  assert.match(voce(ui.table(stFor(m, null))), /E tre!.*Pino compra per 5 gettoni/);
  assert.equal(coinsText(1), '1 gettone'); assert.equal(coinsText(12), '12 gettoni');
});

test('mercante in fiera, telefono: vendere, comprare e fare un’offerta', () => {
  const m = skipAuction(createMatch(game, { seats: 4, seed: SEED }));
  const mine = m.state().hands[2].find((c) => c !== m.state().deckB[0]);
  assert.deepEqual(ui.tap(stFor(m, 2), mine, null), { sel: mine });
  assert.deepEqual(ui.tap(stFor(m, 2), mine, mine), { sel: null }, 'secondo tocco: la lascia');
  const selling = ui.hand(stFor(m, 2), mine);
  assert.ok(selling.includes(`data-act="vendi:${mine}:5"`) && selling.includes(`data-play="${mine}"`));
  assert.deepEqual(ui.act(stFor(m, 2), `vendi:${mine}:5`), { type: 'vendi', card: mine, price: 5 });
  assert.equal(ui.act(stFor(m, 2), `vendi:${mine}:4`), null);
  m.act(2, { type: 'vendi', card: mine, price: 5 });
  assert.ok(ui.hand(stFor(m, 2), mine).includes(`data-act="togli:${mine}"`));
  // «Compra» sta sopra le tue figure (MER-4), con il prezzo nella mossa (MER-7)
  const h3 = ui.hand(stFor(m, 3));
  assert.match(h3, new RegExp(`data-act="compra:${mine}:5" aria-label="5 gettoni: compra [^"]+ da &lt;b&gt;Lella"`));
  assert.ok(h3.indexOf('<h3>Compra</h3>') < h3.indexOf(`data-play="${m.state().hands[3][0]}"`));
  assert.match(h3, new RegExp(`data-k="mr-m-${mine}"`), 'ogni figura in vendita resta il suo pulsante quando l’elenco cambia');
  // il prezzo cambia mentre il dito parte: la mossa vecchia si manda e il tavolo dice il prezzo nuovo
  m.act(2, { type: 'togli', card: mine }); m.act(2, { type: 'vendi', card: mine, price: 8 });
  assert.deepEqual(ui.act(stFor(m, 3), `compra:${mine}:5`), { type: 'compra', card: mine, price: 5 });
  assert.throws(() => m.act(3, { type: 'compra', card: mine, price: 5 }), /adesso costa 8 gettoni/);
  m.act(3, { type: 'compra', card: mine, price: 8 });
  assert.match(String(ui.table(stFor(m, null))).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '), new RegExp(`Tonino compra ${nomeInFrase(mine)} da &lt;b&gt;Lella per 8 gettoni`), 'la frase intera per chi ascolta, il nome protetto una volta');
  // la scheda «Degli altri»: si tocca una figura e si sceglie quanto offrire
  assert.deepEqual(ui.tap(stFor(m, 1), 'altri', null), { sel: 'altri' });
  assert.ok(ui.hand(stFor(m, 1), 'altri').includes(`data-play="${mine}" aria-pressed="false"`));
  assert.deepEqual(ui.tap(stFor(m, 1), mine, 'altri'), { sel: mine });
  assert.deepEqual(ui.tap(stFor(m, 1), mine, mine), { sel: 'altri' });
  const offro = ui.hand(stFor(m, 1), mine);
  assert.match(vede(offro), /Quanto offri a Tonino\?/);
  for (const p of OFFERTE) assert.ok(offro.includes(`data-act="chiedi:${mine}:${p}"`));
  m.act(1, { type: 'chiedi', card: mine, price: 10 });
  assert.equal(ui.keep(stFor(m, 1), mine), 'altri', 'fatta l’offerta si torna alla scheda');
  assert.match(vede(ui.hand(stFor(m, 1), 'altri')), new RegExp(`Stai aspettando Tonino: 10 gettoni per ${nomeInFrase(mine)}`));
  assert.ok(ui.hand(stFor(m, 1)).includes('data-act="disdici"'));
  const riceve = ui.hand(stFor(m, 3));
  assert.match(vede(riceve), /Pino offre 10 gettoni .*Vendi Tieni/);
  assert.ok(riceve.includes(`data-act="accetta:${mine}:1:10"`) && riceve.includes(`data-act="rifiuta:${mine}:1"`));
  assert.match(vede(ui.table(stFor(m, null))), /per .*\?/, 'l’offerta si vede anche sulla TV');
  m.act(3, { type: 'rifiuta', card: mine, da: 1 });
  assert.match(vede(ui.hand(stFor(m, 1))), new RegExp(`Tonino tiene ${nomeInFrase(mine)}`), 'il «no» arriva a chi ha chiesto');
  m.act(0, { type: 'estrai' });
  const s = m.state(), card = s.deckB[0], loser = s.lost.findIndex((h) => h.includes(card));
  const tv = ui.table(stFor(m, null));
  assert.ok(tv.includes(`data-fig="${card}"`) && tv.includes(loser >= 0 ? 'La perde ' : 'Non era di nessuno'));
  if (loser >= 0) assert.match(ui.hand(stFor(m, loser)), /Era tua: l’hai persa/);
  while (!m.status().over) m.act(0, service(m.legal(0)));
  const fine = ui.result(stFor(m, null));
  assert.match(fine, /fine-titolo/); assert.match(fine, /1° premio/); assert.match(fine, /Classifica/);
  assert.equal((fine.match(/<li[ >]/g) || []).length, 3 + 4);   // la riga di chi vince ha class="vince" (PL-B, M10)
});

test('mercante in fiera: file senza richiami al programma TV, senza parole vietate e senza CSS recente', () => {
  const dir = new URL('../../games/mercante-in-rete/', import.meta.url);
  const read = (f) => readFileSync(new URL(f, dir), 'utf8');
  for (const f of ['figure.js', 'ui.js', 'pacchi.js', 'style.css']) assert.ok(!/denaro|soldi|\beuro\b|scommess/i.test(read(f)), f);
  // il nome «Mercante in fiera» è una decisione dell'utente del 10/12/2026 (docs/DECISIONI.md); restano vietati i
  // richiami al programma televisivo e ai mazzi degli editori
  for (const f of ['figure.js', 'ui.js', 'pacchi.js', 'style.css', 'rules.js']) assert.ok(!/programma|televisiv|canale|conduttor|dal negro|modiano|masenghini/i.test(read(f).replace(/\/\/.*$/gm, '')), f);
  assert.ok(!/\beuro\b|scommess|soldi/i.test(read('rules.js')));
  const css = read('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/:has\(|color-mix|@container|@layer|:is\(|:where\(|\binset\b|aspect-ratio/.test(css), 'niente CSS recente');
  assert.ok(!/&\s*[.:{>]/.test(css), 'niente nesting');
  for (const [, sel] of css.replace(/@keyframes [^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '').matchAll(/(?:^|})\s*([^{}@]+)\{/g)){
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
const tvDi = (m) => ui.table(stFor(m, null));

test('mercante in fiera, TV: il momento dice che cosa si aspetta in ogni fase', () => {
  const m = createMatch(game, { seats: 3, seed: SEED });
  const mom = () => testoVisibile(ui.moment(stFor(m, null))).replace(/^([A-Z]|&lt;) /, '');
  assert.equal(mom(), 'Sceglie Ada che cosa vendere');
  m.act(0, { type: 'lotto', n: 1 }); assert.equal(mom(), 'Fate le offerte dal telefono');
  m.act(1, { type: 'offri', amount: 5 }); assert.equal(mom(), 'Chi offre di più?');
  treColpi(m); assert.equal(mom(), 'Escono le carte');
  while (!m.view(null).ferma) m.act(0, { type: 'estrai' });
  assert.equal(mom(), 'Il mercante si ferma si compra e si vende');
  estraiTutto(m); assert.equal(mom(), 'Si apre il 3° premio');
  m.act(0, { type: 'scopri' }); assert.match(mom(), /^Il 3° premio è di (Ada|Pino|&lt;b&gt;Lella)$/);
  const st = stFor(m, null);
  assert.equal(testoVisibile(ui.moment({ ...st, view: { ...st.view, apre: 1 } })), 'Si apre il 2° premio', 'mentre il pacchetto trema');
  m.act(0, { type: 'scopri' }); m.act(0, { type: 'scopri' });
  assert.match(mom(), /^Il 1° premio è di (Ada|Pino|&lt;b&gt;Lella)$/);
});

test('mercante in fiera, TV: «E tre! Venduta» è un timbro sulla carta, non una scena; le scene sono due', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  m.act(0, { type: 'lotto', n: 2 }); m.act(1, { type: 'offri', amount: 5 });
  const titoli = new Set(segni(tvDi(m)).map((s) => s.titolo));
  treColpi(m);
  assert.match(vede(tvDi(m)), /Vendute E tre! (P )?Pino 5 gettoni/);
  assert.match(tvDi(m), /class="anima-una mr-timbra" data-anima="mr-timbro-v-/, 'cade una volta sola');
  while (m.state().auction.length > 1 || m.state().lot) m.act(0, service(m.legal(0)));
  m.act(0, { type: 'lotto', n: 1 }); m.act(3, { type: 'offri', amount: 2 }); treColpi(m);
  assert.equal(m.state().phase, 'estrazione');
  assert.deepEqual(segni(tvDi(m)).map((x) => [x.titolo, x.livello, x.chiave, x.icona]), [['Si estrae', 3, 'scena-mr-fase-estrazione', 'mazzo']]);
  // chi mette una carta in vendita non cambia l'ultima cosa successa; la prima carta estratta sì
  m.act(1, { type: 'vendi', card: m.state().hands[1][0], price: 3 });
  assert.equal(segni(tvDi(m)).length, 1);
  while (!m.status().over){ m.act(0, service(m.legal(0))); for (const s of segni(tvDi(m))) titoli.add(`${s.titolo}/${s.livello}/${s.figura}`); }
  for (const t of titoli) assert.match(t, /^1° premio\/3\/coppa$/, 'durante l’estrazione e i premi piccoli niente scene');
  // senza asta (variante «carte») niente «Si estrae»
  const senza = createMatch(game, { seats: 4, seed: SEED, options: { carte: 'il più possibile, anche senza asta' } });
  assert.deepEqual(segni(tvDi(senza)), []);
});

test('mercante in fiera, TV: la bacheca del finale mostra le figure rimaste, e solo quelle (MER-2)', () => {
  for (const n of [3, 8, 20]){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 7) });
    while (m.state().phase === 'asta'){ m.act(0, service(m.legal(0))); if (m.state().lot && !m.state().lot.by && m.state().lot.conto === 0 && m.legal(1).length) m.act(1, m.legal(1).find((a) => a.type === 'offri') ?? m.legal(1)[0]); }
    let viste = 0;
    while (m.state().phase === 'estrazione'){
      m.act(0, { type: 'estrai' });
      const v = m.view(null), tv = tvDi(m), vive = v.hands.flat();
      if (!siBacheca(v)){ assert.ok(v.left > BACHECA || vive.length >= BACHECA, `${n}: manca la bacheca con ${vive.length} figure`); assert.doesNotMatch(tv, /mr-viva/, 'prima niente figure degli altri sulla TV'); continue; }
      viste++;
      const disegnate = [...tv.matchAll(/class="mr-fig mr-viva([^"]*)"[^>]*data-fig="([^"]+)"/g)];
      assert.ok(disegnate.length <= BACHECA);
      assert.deepEqual(sorted(disegnate.filter((x) => !x[1].includes('mr-uscita')).map((x) => x[2])), sorted(vive), 'le figure in bacheca sono quelle vive della vista');
      assert.deepEqual(disegnate.filter((x) => x[1].includes('mr-uscita')).map((x) => x[2]), v.phase === 'estrazione' && v.last.seat != null ? [v.last.card] : [], 'più quella appena persa');
      // chi guarda la bacheca non deve capire quali sono i premi: il disegno dipende solo dalla vista
      const s = m.state(), altro = structuredClone(s);
      altro.prizeCards.reverse(); altro.deckB = [...s.deckB.slice(0, s.drawn), ...s.deckB.slice(s.drawn).reverse()];
      assert.equal(ui.table({ ...stFor(m, null), view: game.view(altro, null) }), tv);
      assert.doesNotMatch(ui.table(stFor(m, 1)), /mr-viva/, 'sul telefono le figure stanno nelle schede');
    }
    assert.ok(viste >= 3, `${n} giocatori: bacheca per ${viste} carte`);
    while (m.state().phase === 'premi'){ assert.deepEqual(sorted(inBacheca(m.view(null)).map((x) => x.card)), sorted(m.state().hands.flat())); m.act(0, { type: 'scopri' }); }
  }
});

test('mercante in fiera, TV: i pacchetti tremano e poi si aprono; senza movimento subito (MER-5)', () => {
  const m = createMatch(game, { seats: 3, seed: SEED });
  m.act(0, { type: 'lotto', n: 1 }); m.act(1, { type: 'offri', amount: 1 }); treColpi(m); estraiTutto(m);
  const prima = stFor(m, null);
  assert.equal((ui.table(prima).match(/class="mr-pacco"/g) || []).length, 3);
  m.act(0, { type: 'scopri' });
  const dopo = stFor(m, null), card = m.state().payouts[0].card;
  assert.equal(game.pausa(m.state()), APRE_MS, 'il tavolo aspetta che il pacchetto si sia aperto');
  assert.deepEqual(ui.frames(prima, dopo), [{ state: dopo, ms: 0 }], 'fuori dal browser e con meno movimento, un fotogramma solo');
  // il fotogramma del tremito è la vista di prima con il numero del pacchetto: non dice che figura c'è dentro
  const trema = ui.table({ ...dopo, legal: [], view: { ...prima.view, apre: 0 } });
  assert.match(trema, /class="anima-una mr-trema"/);
  assert.doesNotMatch(trema, new RegExp(`mr-uscito[^>]*data-fig="${card}"`));
  const tv = ui.table(dopo);
  assert.match(tv, new RegExp(`mr-uscito[^>]*data-fig="${card}"`));
  assert.match(tv, /class="anima-una mr-apri"/);
  assert.equal((tv.match(/class="mr-premio mr-g[1-3] mr-aperto"/g) || []).length, 1);
});

test('mercante in fiera, TV: il premio senza padrone è «Di nessuno» e dice dove vanno i gettoni', () => {
  let m = null;
  for (let k = 1; k < 200 && !m; k++){
    const c = createMatch(game, { seats: 4, seed: seedOf(k + 500) });
    const s = c.state();
    if (s.prizeCards.slice(0, -1).some((p) => s.auction.includes(p))) m = c;
  }
  assert.ok(m, 'un seme adatto');
  const vuoto = m.state().prizeCards.findIndex((p) => m.state().auction.includes(p));
  estraiTutto(skipAuction(m));
  for (let i = 0; i <= vuoto; i++) m.act(0, { type: 'scopri' });
  const l = m.state().last;
  assert.equal(l.type, 'premio'); assert.equal(l.seat, null);
  assert.deepEqual(segni(tvDi(m)), []);
  assert.match(vede(tvDi(m)), new RegExp(`Di nessuno .*${coinsText(l.amount)} passano al prossimo premio`));
  assert.match(vede(ui.table(stFor(m, 1))), /Di nessuno/, 'anche sul telefono');
});

test('mercante in fiera, TV: il tavolo pesa meno di 60 KB anche in venti, e ogni disegno sta nella pagina una volta', async () => {
  const strati = [];
  const el = () => ({ insertAdjacentHTML(_, h){ strati.push(h); } });
  globalThis.document = { body: { append(){} }, createElement: () => ({ set innerHTML(h){ strati.push(h); }, firstChild: { lastChild: el() } }) };
  try {
    for (const n of [3, 20]){
      const m = createMatch(game, { seats: n, seed: seedOf(n), options: { premi: 5 } });
      while (!m.status().over){
        const h = tvDi(m);
        assert.ok(h.length < 60000, `${n} giocatori, ${m.state().phase}: ${Math.round(h.length / 1024)} KB`);
        m.act(0, service(m.legal(0)));
      }
    }
  } finally { delete globalThis.document; }
  const simboli = strati.join('').match(/<symbol id="[^"]+"/g);
  assert.equal(new Set(simboli).size, simboli.length);
  assert.ok(simboli.length > 10 && simboli.length <= 40);
});
