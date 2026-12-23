import test from 'node:test';
import assert from 'node:assert/strict';
import game, { puntiApertura, cercaApertura, UNA_MANO } from '../../games/ramino/rules.js';
import { chooseMove } from '../../games/ramino/bot.js';
import ui from '../../games/ramino/ui.js';
import { readFileSync } from 'node:fs';
import { NUOVO, POZZO, suGioco, sulJolly, variante } from '../../apps/hub/src/arrivi.js';
import { face } from '../../games/scala-40/rules.js';
import { createMatch, RuleError, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { gemelle, carteDellaMossa } from '../../apps/hub/src/gesti.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const asList = (m) => m.cards.map((c) => c.as).join(' ');

/** Gioco calato in tavola, per le prove: cards = [[id, come]] (come = faccia, se manca). */
const meld = (id, owner, kind, x, cards) => ({ id, owner, kind, ...(kind === 'tris' ? { rank: x } : { suit: x }), cards: cards.map(([cid, as]) => ({ id: cid, as: as || face(cid) })) });

/** Stato preparato dalla prova. hands[posto] = carte; il tallone si pesca dalla fine. */
function rigged({ seats = 3, options = {}, hands, tallone = ['P9#2', 'F2#2', 'Q3#2'], pozzo = ['F12#2'], melds = [], opened, turns, turn = 0, phase = 'gioca', scores }){
  const s = structuredClone(game.setup({ seats, options: resolveOptions(game, options), rng: createRng(SEED) }));
  s.hands = hands.map((h) => h.slice());
  s.tallone = tallone.slice(); s.pozzo = pozzo.slice(); s.melds = structuredClone(melds); s.nextMeld = 50;
  s.opened = opened ? opened.slice() : Array(seats).fill(false);
  s.turns = turns ? turns.slice() : Array(seats).fill(1);
  s.turn = turn; s.phase = phase; s.stage = []; s.must = null; s.vietata = null; s.openedNow = false;
  if (scores) s.scores = scores.slice();
  return s;
}
function act(s, seat, a){
  assert.ok(game.legal(s, seat).some((x) => same(x, a)), `mossa non valida: ${JSON.stringify(a)}`);
  return game.apply(s, seat, a);
}
const legalOf = (s, seat, type) => game.legal(s, seat).filter((a) => a.type === type);
const can = (s, seat, a) => game.legal(s, seat).some((x) => same(x, a));

test('ramino: 108 carte, 10 a testa, pozzo senza jolly, comincia chi sta dopo il mazziere; carte e mazzo nelle varianti', () => {
  for (let n = 2; n <= 6; n++){
    for (let k = 0; k < 4; k++){
      const s = createMatch(game, { seats: n, seed: seedOf(n * 10 + k) }).state();
      assert.ok(s.hands.every((h) => h.length === 10));
      assert.equal(s.pozzo.length, 1);
      assert.notEqual(s.pozzo[0][0], 'J', 'se la carta scoperta è un jolly torna nel tallone');
      assert.equal(s.tallone.length, 108 - 10 * n - 1);
      assert.equal(new Set([...s.tallone, ...s.pozzo, ...s.hands.flat()]).size, 108);
      assert.equal(s.dealer, n - 1);
      assert.equal(s.turn, 0);
      // apertura libera: anche il primo di mano può prendere la carta scoperta (Brombal)
      assert.deepEqual(game.legal(s, 0), [{ type: 'pesca', da: 'tallone' }, { type: 'pesca', da: 'pozzo' }]);
    }
  }
  for (const carte of [7, 8, 13]){
    const s = createMatch(game, { seats: 6, seed: SEED, options: { carte } }).state();
    assert.ok(s.hands.every((h) => h.length === carte));
  }
  const s = createMatch(game, { seats: 4, seed: SEED, options: { mazzo: 106 } }).state();
  const tutte = [...s.tallone, ...s.pozzo, ...s.hands.flat()];
  assert.equal(tutte.length, 106);
  assert.equal(tutte.filter((c) => c[0] === 'J').length, 2, 'un jolly per mazzo');
  assert.throws(() => createMatch(game, { seats: 1, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 7, seed: SEED }), RuleError);
  assert.throws(() => resolveOptions(game, { apertura: 30 }), RuleError, 'l’apertura a 30 non ha fonti italiane');
});

test('ramino: apertura libera, si cala e si attacca dal primo turno; la carta presa dal pozzo non si riscarta (la gemella sì)', () => {
  let s = rigged({ seats: 2, turns: [0, 0], phase: 'pesca', pozzo: ['H5#1'],
    hands: [['H3#1', 'H4#1', 'Q9#1', 'F9#1', 'P9#1', 'H5#2', 'F13#1', 'Q2#1', 'P7#1', 'F4#1'], ['Q5#1', 'Q6#1', 'Q7#1', 'F8#1', 'P12#1', 'H1#1', 'F1#1', 'P3#1', 'Q11#1', 'H10#1']],
    melds: [meld('m1', 1, 'scala', 'Q', [['Q3#2'], ['Q4#2'], ['Q5#2']])] });
  s = act(s, 0, { type: 'pesca', da: 'pozzo' });
  assert.equal(s.vietata, 'H5#1');
  // la carta presa non si scarta; la gemella H5#2 sì
  assert.ok(!legalOf(s, 0, 'scarta').some((a) => a.card === 'H5#1'));
  assert.ok(can(s, 0, { type: 'scarta', card: 'H5#2' }));
  assert.equal(game.view(s, 0).vincolo, 'La carta presa dal pozzo non si scarta in questo turno.');
  // senza punti minimi: un tris da 27 punti al primo turno, e un attacco al gioco dell'avversario
  const tris = legalOf(s, 0, 'cala').find((a) => same(a.cards.map(face).sort(), ['F9', 'P9', 'Q9']));
  assert.ok(tris, 'un tris si cala subito');
  s = act(s, 0, tris);
  assert.ok(s.opened[0]);
  assert.ok(can(s, 0, { type: 'attacca', meld: 'm1', card: 'Q2#1', as: 'Q2' }), 'si attacca ai giochi degli altri');
  // nessun divieto di scartare una carta che si attacca (regola della Scala 40, non del Ramino)
  assert.ok(can(s, 0, { type: 'scarta', card: 'Q2#1' }));
});

test('ramino: un jolly per gioco; il jolly ripreso si cala subito; nel tris di 3 servono le due carte che mancano', () => {
  const base = { seats: 2, opened: [true, true],
    melds: [meld('m1', 1, 'tris', 7, [['H7#1'], ['Q7#1'], ['J1', 'F7']]), meld('m2', 1, 'scala', 'P', [['P4#1'], ['J2', 'P5'], ['P6#1']])] };
  // scala: la carta vera che il jolly rappresenta; il jolly va usato subito (qui si attacca al tris o fa una scala)
  let s = rigged({ ...base, hands: [['P5#1', 'H10#1', 'H11#1', 'Q2#1'], ['F2#1']] });
  const ripresa = { type: 'sostituisci', meld: 'm2', card: 'P5#1' };
  assert.ok(can(s, 0, ripresa));
  s = act(s, 0, ripresa);
  assert.equal(s.must, 'J2');
  assert.deepEqual([...new Set(game.legal(s, 0).map((a) => a.type))].sort(), ['attacca', 'cala'], 'finché il jolly non è usato si può solo usarlo');
  assert.equal(game.view(s, 0).vincolo, 'Devi usare subito il jolly: calalo o attaccalo.');
  assert.ok(!legalOf(s, 0, 'attacca').some((a) => a.meld === 'm1'), 'il tris ha già un jolly: uno per gioco');
  s = act(s, 0, legalOf(s, 0, 'cala').find((a) => a.cards.includes('J2')));
  assert.equal(s.must, null);

  // tris di 3 con il jolly: con una carta sola no («Servono 2 carte», Agimeg); con le due sì, e il tris diventa quaterna
  s = rigged({ ...base, hands: [['F7#1', 'H9#1', 'H10#1', 'Q2#1'], ['F2#1']] });
  assert.ok(!legalOf(s, 0, 'sostituisci').some((a) => a.meld === 'm1'));
  s = rigged({ ...base, hands: [['F7#1', 'P7#1', 'H9#1', 'H10#1', 'Q2#1'], ['F2#1']] });
  const due = { type: 'sostituisci', meld: 'm1', card: 'F7#1', altra: 'P7#1' };
  assert.ok(can(s, 0, due));
  s = act(s, 0, due);
  assert.equal(asList(s.melds.find((m) => m.id === 'm1')), 'H7 Q7 F7 P7');
  assert.equal(s.must, 'J1');
  // «Basta 1 carta» (Wikipedia): una delle due carte che mancano
  s = rigged({ ...base, options: { jollyTris: 'una' }, hands: [['P7#1', 'H9#1', 'H10#1', 'Q2#1'], ['F2#1']] });
  const una = { type: 'sostituisci', meld: 'm1', card: 'P7#1' };
  assert.ok(can(s, 0, una));
  s = act(s, 0, una);
  assert.equal(asList(s.melds.find((m) => m.id === 'm1')), 'H7 Q7 P7', 'la carta prende il posto del jolly');
  // quaterna con il jolly: serve la carta che manca, con qualunque variante
  s = rigged({ ...base, melds: [meld('m3', 1, 'tris', 8, [['H8#1'], ['Q8#1'], ['F8#1'], ['J3', 'P8']])], hands: [['P8#1', 'H9#1', 'H10#1', 'H2#1'], ['F2#1']] });
  assert.ok(can(s, 0, { type: 'sostituisci', meld: 'm3', card: 'P8#1' }));
  // niente ripresa se poi il jolly non si può usare subito (niente vicoli ciechi)
  s = rigged({ ...base, melds: [meld('m3', 1, 'tris', 8, [['H8#1'], ['Q8#1'], ['F8#1'], ['J3', 'P8']])], hands: [['P8#1', 'H2#1'], ['F2#1']] });
  assert.ok(!can(s, 0, { type: 'sostituisci', meld: 'm3', card: 'P8#1' }));
});

test('ramino: si chiude con lo scarto; con «anche senza scarto» calare l’ultima carta chiude; ramino in mano conta doppio', () => {
  const hands = [['H3#1', 'H4#1', 'H5#1', 'F9#1'], ['Q13#1', 'P1#1', 'H2#2']];
  // con lo scarto: il gioco si cala solo se resta una carta da scartare
  let s = rigged({ seats: 2, hands: [['H3#1', 'H4#1', 'H5#1'], ['Q13#1', 'P1#1']], opened: [true, false] });
  assert.equal(legalOf(s, 0, 'cala').length, 0, 'senza scarto non si resta senza carte');
  s = rigged({ seats: 2, hands: [['H3#1', 'H4#1', 'H5#1'], ['Q13#1', 'P1#1']], opened: [true, false], options: { chiusura: 'libera' } });
  s = act(s, 0, legalOf(s, 0, 'cala')[0]);
  assert.equal(s.phase, 'riepilogo');
  assert.equal(s.summary.closer, 0);
  assert.equal(s.summary.inMano, false, 'aveva già calato: chiusura qualunque');
  assert.deepEqual(s.summary.points, [0, 21]);

  // ramino in mano: tutto in un turno, senza aver calato prima → punti doppi (Brombal)
  s = rigged({ seats: 2, hands });
  s = act(s, 0, legalOf(s, 0, 'cala').find((a) => a.cards.length === 3));
  s = act(s, 0, { type: 'scarta', card: 'F9#1' });
  assert.equal(s.summary.inMano, true);
  assert.equal(s.summary.doppio, true);
  assert.deepEqual(s.summary.points, [0, (10 + 11 + 2) * 2]);
  // «No»: conta come una chiusura qualunque
  s = rigged({ seats: 2, hands, options: { inMano: 'semplice' } });
  s = act(s, 0, legalOf(s, 0, 'cala').find((a) => a.cards.length === 3));
  s = act(s, 0, { type: 'scarta', card: 'F9#1' });
  assert.equal(s.summary.inMano, true);
  assert.equal(s.summary.doppio, false);
  assert.deepEqual(s.summary.points, [0, 23]);
  // al primo giro sì (di solito); con `primoGiro` «No» al primo turno restano due carte
  s = rigged({ seats: 2, hands, turns: [0, 0] });
  assert.ok(legalOf(s, 0, 'cala').some((a) => a.cards.length === 3));
  s = rigged({ seats: 2, hands, turns: [0, 0], options: { primoGiro: false } });
  assert.equal(legalOf(s, 0, 'cala').length, 0);
  assert.equal(game.view(s, 0).minKeep, 2);
});

test('ramino: apertura a 50, giochi e attacchi contano, jolly 25, lo scambio non conta; la TV non vede niente', () => {
  const melds = [meld('m1', 1, 'scala', 'Q', [['Q7#1'], ['Q8#1'], ['Q9#1']]), meld('m2', 1, 'tris', 4, [['H4#2'], ['Q4#2'], ['J4', 'F4']])];
  let s = rigged({ seats: 2, options: { apertura: 50 }, opened: [false, true], melds,
    hands: [['H11#1', 'H12#1', 'H13#1', 'J1', 'Q10#1', 'F4#1', 'P4#1', 'P2#1', 'F6#1'], ['H2#2']] });
  assert.deepEqual(legalOf(s, 0, 'cala'), [], 'prima dell’apertura si prepara, non si cala');
  assert.equal(game.view(s, 0).vincolo, 'Per aprire servono 50 punti.');
  // J-Q-K di cuori con il jolly come asso dopo il re: 10+10+10+25 = 55 (il jolly vale 25 per aprire, Wikipedia)
  const scala = legalOf(s, 0, 'prepara').find((a) => a.cards.length === 4 && a.jolly === 'H14');
  assert.ok(scala);
  assert.equal(puntiApertura({ kind: 'scala', cards: [{ id: 'H11#1', as: 'H11' }, { id: 'J1', as: 'H14' }] }), 35);
  s = act(s, 0, scala);
  assert.equal(game.view(s, 0).stagePoints, 55);
  // l'attacco preparato conta e si vede già al suo posto, solo sul telefono di chi prepara
  s = act(s, 0, { type: 'attacca', meld: 'm1', card: 'Q10#1', as: 'Q10' });
  const mia = game.view(s, 0), tv = game.view(s, null), altro = game.view(s, 1);
  assert.equal(mia.stagePoints, 65);
  assert.equal(asList(mia.melds.find((m) => m.id === 'm1')), 'Q7 Q8 Q9 Q10');
  assert.ok(mia.melds.find((m) => m.id === 'm1').cards.at(-1).prova);
  assert.equal(asList(tv.melds.find((m) => m.id === 'm1')), 'Q7 Q8 Q9', 'la TV vede solo il tavolo vero');
  for (const v of [tv, altro]){ assert.deepEqual(v.stage || [], []); assert.ok(!JSON.stringify(v).includes('H11#1')); }
  // lo scambio del jolly si prepara ma non conta; il jolly ripreso va usato nell'apertura
  s = act(s, 0, { type: 'sostituisci', meld: 'm2', card: 'F4#1', altra: 'P4#1' });
  assert.equal(game.view(s, 0).stagePoints, 65);
  assert.equal(game.view(s, 0).must, 'J4');
  assert.ok(!game.legal(s, 0).some((a) => a.type === 'apri'), 'il jolly ripreso non è ancora usato');
  s = act(s, 0, legalOf(s, 0, 'attacca').find((a) => a.card === 'J4' && a.meld === 'm1'));
  assert.equal(game.view(s, 0).stagePoints, 65 + 25);
  // togliere uno scambio porta via anche ciò che è venuto dopo
  const t = act(s, 0, { type: 'togli', i: 2 });
  assert.equal(t.stage.length, 2);
  s = act(s, 0, { type: 'apri' });
  assert.ok(s.opened[0]);
  assert.equal(s.last.type, 'apri');
  assert.equal(s.last.points, 90);
  assert.equal(asList(s.melds.find((m) => m.id === 'm2')), 'H4 Q4 F4 P4');
  assert.deepEqual(s.hands[0].sort(), ['F6#1', 'P2#1']);
});

test('ramino: con l’apertura a 50 la carta del pozzo si prende solo per usarla subito', () => {
  const melds = [meld('m1', 1, 'scala', 'Q', [['Q7#1'], ['Q8#1'], ['Q9#1']])];
  const hand = ['H11#1', 'H12#1', 'P13#1', 'F13#1', 'Q13#1', 'F5#1', 'P8#1', 'H2#1', 'F9#1', 'Q4#1'];
  // non ha aperto: il tris di re vale 30; il re di cuori del pozzo fa anche J-Q-K di cuori (30) → 60: lo prende, ma deve
  // aprire con quello
  let s = rigged({ seats: 2, options: { apertura: 50 }, phase: 'pesca', pozzo: ['H13#2'], opened: [false, true], melds, hands: [hand, ['H2#2']] });
  assert.ok(can(s, 0, { type: 'pesca', da: 'pozzo' }));
  s = act(s, 0, { type: 'pesca', da: 'pozzo' });
  assert.equal(s.must, 'H13#2');
  assert.equal(legalOf(s, 0, 'scarta').length, 0, 'presa la carta del pozzo, si deve aprire');
  assert.ok(legalOf(s, 0, 'prepara').every((a) => a.cards.includes('H13#2')), 'prima si usa la carta del pozzo');
  const plan = cercaApertura(s.hands[0], s.melds, { target: 50, must: 'H13#2' });
  assert.ok(plan && plan[0].cards?.includes('H13#2'));
  // un 3 di quadri non serve per aprire: niente pozzo
  s = rigged({ seats: 2, options: { apertura: 50 }, phase: 'pesca', pozzo: ['Q3#2'], opened: [false, true], melds, hands: [hand, ['H2#2']] });
  assert.ok(!can(s, 0, { type: 'pesca', da: 'pozzo' }));
  assert.equal(game.view(s, 0).vincolo, 'Puoi prendere lo scarto solo se lo usi subito per aprire.');
  // ha aperto: il 10 di quadri si attacca, quindi si prende e si deve attaccare subito
  s = rigged({ seats: 2, options: { apertura: 50 }, phase: 'pesca', pozzo: ['Q10#2'], opened: [true, true], melds, hands: [hand, ['H2#2']] });
  s = act(s, 0, { type: 'pesca', da: 'pozzo' });
  assert.deepEqual(game.legal(s, 0), [{ type: 'attacca', meld: 'm1', card: 'Q10#2', as: 'Q10' }]);
});

test('ramino: fine della partita a 101 con eliminazione, con il rientro, al primo che arriva, con una mano sola', () => {
  const chiude = (options, scores) => {
    let s = rigged({ seats: 3, options, opened: [true, true, true], scores,
      hands: [['H3#1', 'H4#1', 'H5#1', 'F9#1'], ['Q13#1', 'P1#1'], ['H2#2', 'Q3#1']] });
    s = act(s, 0, legalOf(s, 0, 'cala')[0]);
    return act(s, 0, { type: 'scarta', card: 'F9#1' });
  };
  // 21 al posto 1 e 5 al posto 2: con 90 il posto 1 arriva a 111 ed esce
  let s = chiude({}, [0, 90, 20]);
  assert.deepEqual(s.summary.out, [1]);
  assert.equal(s.summary.final, false);
  s = chiude({ fine: 'rientra' }, [0, 90, 20]);
  assert.deepEqual(s.summary.out, []);
  assert.deepEqual(s.summary.rientro, [{ seat: 1, from: 111, to: 25 }]);
  s = chiude({ fine: 'stop' }, [30, 90, 20]);
  assert.equal(s.summary.final, true);
  assert.deepEqual(s.summary.winners, [2], 'vince chi ha meno punti');
  s = act(s, 0, { type: 'avanti' });
  assert.deepEqual(game.status(s).result.ranking, [2, 0, 1]);
  s = chiude({ uscita: UNA_MANO }, [0, 0, 0]);
  assert.deepEqual(s.summary.winners, [0]);
});

test('ramino: finito il tallone si rimescolano gli scarti tranne l’ultimo', () => {
  let s = rigged({ seats: 2, phase: 'gioca', tallone: [], pozzo: ['F2#1', 'F3#1', 'F4#1'], opened: [true, true],
    hands: [['H9#1', 'P2#1'], ['Q13#1', 'P1#1']] });
  s = act(s, 0, { type: 'scarta', card: 'H9#1' });
  assert.deepEqual(s.pozzo, ['H9#1']);
  assert.deepEqual(s.tallone.slice().sort(), ['F2#1', 'F3#1', 'F4#1']);
  assert.ok(s.last.rimescola);
});

test('ramino: il computer chiude quando può — attacca anche il jolly, e preferisce chiudere ai giochi che valgono di più (audit del 18/12/2026)', () => {
  const turno = (s, level) => {
    for (let k = 0; k < 12 && s.turn === 0 && s.phase === 'gioca'; k++) s = act(s, 0, chooseMove(game.view(s, 0), game.legal(s, 0), { level, rnd: () => 0.5 }));
    return s;
  };
  // con due carte, il jolly che si attacca e una carta da scartare: un esperto attacca il jolly e chiude
  const scala = meld('m1', 1, 'scala', 'H', [['H5#1'], ['H6#1'], ['H7#1']]);
  for (const level of ['normale', 'bravo']){
    const s = turno(rigged({ hands: [['F2#1', 'J1'], ['Q3#1', 'Q4#1'], ['P3#1', 'P4#1']], melds: [scala], opened: [true, true, true] }), level);
    assert.equal(s.summary?.closer, 0, `${level}: ha chiuso il computer`);
  }
  // il tris dei 6 con il jolly lascia due carte che non si usano; la scala con il jolly, l'attacco del 6 di quadri e lo
  // scarto del 6 di picche chiudono la mano
  const quadri = meld('m1', 1, 'scala', 'Q', [['Q7#1'], ['Q8#1'], ['Q9#1'], ['Q10#1']]);
  for (const level of ['normale', 'bravo']){
    const s = turno(rigged({ hands: [['P6#2', 'F2#1', 'Q6#1', 'F3#1', 'J3'], ['H3#1', 'H4#1'], ['P3#1', 'P4#1']], melds: [quadri], opened: [true, true, true] }), level);
    assert.equal(s.summary?.closer, 0, `${level}: ha chiuso il computer`);
  }
  // la carta presa dal pozzo non si riscarta: con il jolly e quella carta, il jolly si attacca solo se poi si può scartare
  const v = rigged({ hands: [['F2#1', 'J1'], ['Q3#1', 'Q4#1'], ['P3#1', 'P4#1']], melds: [scala], opened: [true, true, true] });
  v.vietata = 'F2#1';
  const a = chooseMove(game.view(v, 0), game.legal(v, 0), { level: 'bravo', rnd: () => 0.5 });
  assert.ok(game.legal(v, 0).some((x) => same(x, a)), 'una mossa valida');
});

test('ramino: il computer usa per chiudere il jolly appena sostituito, che va usato subito (audit del 18/12/2026)', () => {
  // ha appena sostituito un jolly e lo deve usare in questo turno. Attaccarlo ai picche (6 o 2) non porta a niente;
  // attaccarlo ai fiori come 3 lascia attaccare il 2 di fiori e scartare il 6: la mano si chiude
  const picche = meld('m1', 1, 'scala', 'P', [['P3#1'], ['P4#1'], ['P5#1']]);
  const fiori = meld('m2', 1, 'scala', 'F', [['F4#2'], ['F5#1'], ['F6#2']]);
  for (const level of ['normale', 'bravo']){
    let s = rigged({ hands: [['F6#1', 'F2#1', 'J1'], ['Q3#1', 'Q4#1'], ['H3#1', 'H4#1']], melds: [picche, fiori], opened: [true, true, true] });
    s.must = 'J1';
    for (let k = 0; k < 12 && s.turn === 0 && s.phase === 'gioca'; k++) s = act(s, 0, chooseMove(game.view(s, 0), game.legal(s, 0), { level, rnd: () => 0.5 }));
    assert.equal(s.summary?.closer, 0, `${level}: ha chiuso il computer`);
  }
});

test('ramino: due computer non si passano lo scarto per sempre — la carta del pozzo si prende solo se si può usare (audit del 18/12/2026)', () => {
  // ognuno ha un jolly o un 3 e un altro 3: il 3 nel pozzo farebbe un tris, ma calarlo lascerebbe senza carte da scartare.
  // Prima il computer lo prendeva lo stesso, scartava l'altro 3 e l'avversario faceva uguale: la mano non finiva più
  // (partita ramino:computer-2, seme b-8 dello strumento tools/qa/audit-giochi/pesca-e-scarto.mjs)
  const base = () => rigged({ seats: 2, phase: 'pesca', hands: [['J4', 'H3#2'], ['Q3#2', 'P3#1']], opened: [true, true],
    tallone: ['H9#1', 'F12#1', 'P7#2', 'Q10#1', 'H13#2', 'F6#2', 'P11#1', 'Q8#2'], pozzo: ['H5#1', 'F3#1'] });
  for (const level of ['normale', 'bravo']){
    assert.deepEqual(chooseMove(game.view(base(), 0), game.legal(base(), 0), { level, rnd: () => 0.5 }), { type: 'pesca', da: 'tallone' }, level);
    let s = base(), k = 0;
    for (; k < 400 && s.phase !== 'riepilogo' && s.phase !== 'over'; k++){
      const seat = s.turn;
      s = act(s, seat, chooseMove(game.view(s, seat), game.legal(s, seat), { level, rnd: () => 0.5 }));
    }
    assert.ok(k < 400, `${level}: la mano finisce (${k} mosse, fase ${s.phase})`);
  }
  // con la chiusura senza scarto il tris si cala tutto e chiude: lì il 3 del pozzo serve
  const libera = rigged({ seats: 2, phase: 'pesca', options: { chiusura: 'libera' }, hands: [['J4', 'H3#2'], ['Q3#2', 'P3#1']], opened: [true, true],
    tallone: ['H9#1', 'F12#1', 'P7#2'], pozzo: ['H5#1', 'F3#1'] });
  assert.deepEqual(chooseMove(game.view(libera, 0), game.legal(libera, 0), { level: 'bravo', rnd: () => 0.5 }), { type: 'pesca', da: 'pozzo' });
});

test('ramino: il computer non scarta la carta che si attacca quando un altro ha poche carte (audit del 18/12/2026)', () => {
  // apertura a 50, il computer non ha aperto e non può attaccare; l'altro ha una carta sola: il 10 di cuori nel pozzo gli
  // basterebbe per attaccarlo e chiudere. Un esperto scarta il 9 di fiori, che vale quasi lo stesso
  const scala = meld('m1', 1, 'scala', 'H', [['H7#1'], ['H8#1'], ['H9#1']]);
  for (const level of ['normale', 'bravo']){
    const s = rigged({ seats: 2, options: { apertura: 50 }, hands: [['H10#2', 'Q2#1', 'F5#1', 'P3#1', 'F9#1'], ['P6#1']], melds: [scala], opened: [false, true] });
    const a = chooseMove(game.view(s, 0), game.legal(s, 0), { level, rnd: () => 0.5 });
    assert.deepEqual(a, { type: 'scarta', card: 'F9#1' }, level);
  }
  // senza nessuno vicino alla chiusura scarta come prima, la carta che vale di più
  const s = rigged({ seats: 2, options: { apertura: 50 }, hands: [['H10#2', 'Q2#1', 'F5#1', 'P3#1', 'F9#1'], ['P6#1', 'P7#1', 'Q8#1', 'Q11#1']], melds: [scala], opened: [false, true] });
  assert.deepEqual(chooseMove(game.view(s, 0), game.legal(s, 0), { level: 'bravo', rnd: () => 0.5 }), { type: 'scarta', card: 'H10#2' });
});

test('ramino: partite a caso con il computer, tutte le varianti: finiscono, valide e senza carte altrui nelle viste', () => {
  const OPTS = [{}, { apertura: 50 }, { chiusura: 'libera', jollyTris: 'una' }, { primoGiro: false, fine: 'rientra' }, { fine: 'stop', carte: 13 }, { carte: 7, mazzo: 106, apertura: 50 }];
  const rng = createRng(SEED, 'bot');
  const rnd = () => rng.int(1e9) / 1e9;
  for (let g = 0; g < 18; g++){
    const seats = 2 + (g % 5), options = OPTS[g % OPTS.length];
    let s = createMatch(game, { seats, seed: seedOf(g), options }).state();
    let n = 0;
    while (s.phase !== 'over'){
      assert.ok(++n < 20000, 'la partita finisce');
      const seat = s.phase === 'riepilogo' ? 0 : s.turn;
      const legal = game.legal(s, seat);
      assert.ok(legal.length, 'chi è di turno ha sempre una mossa');
      const a = chooseMove(game.view(s, seat), legal, { level: ['facile', 'normale', 'bravo'][(seat + g) % 3], rnd });
      s = game.apply(s, seat, a);
      if (n % 7 === 0 && (s.phase === 'pesca' || s.phase === 'gioca')){
        const pubbliche = new Set([...s.melds.flatMap((m) => m.cards.map((c) => c.id)), s.pozzo.at(-1), s.last?.card, s.last?.altra, s.last?.jolly]);
        for (let p = -1; p < seats; p++){
          const v = JSON.stringify(game.view(s, p < 0 ? null : p));
          for (let q = 0; q < seats; q++) if (q !== p) for (const id of s.hands[q]) if (!pubbliche.has(id)) assert.ok(!v.includes(`"${id}"`), `${id} di ${q} nella vista di ${p}`);
        }
      }
    }
    const r = game.status(s).result;
    assert.ok(r.winners.length >= 1);
  }
});

// ---------- interfaccia (lo stampo della Scala 40, games/scala-40/ui.js) ----------
const membersOf = (n) => Array.from({ length: n }, (_, seat) => ({ id: `g${seat}`, name: seat === 1 ? 'Pino' : `Gioc ${seat}`, seat, bot: null }));
const stOf = (state, seat) => ({ table: { members: membersOf(state.n), options: state.options, game: 'ramino' }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: game.view(state, seat), legal: seat == null ? [] : game.legal(state, seat), status: game.status(state) });
/** Il gesto che fa la mossa a (10 §4): trascinare le carte sul punto d'arrivo, con la variante se i modi sono più di uno. */
function gesto(st, a){
  if (a.type === 'pesca') return ui.act(st, a.da === 'pozzo' ? 'pozzo' : 'tallone');
  if (a.type === 'togli') return ui.act(st, `togli|${a.i}`);
  if (a.type === 'apri' || a.type === 'avanti') return ui.act(st, a.type);
  const carte = a.type === 'scarta' || a.type === 'attacca' ? [a.card] : a.type === 'sostituisci' ? [a.card, ...(a.altra ? [a.altra] : [])] : a.cards;
  const chiave = a.type === 'scarta' ? POZZO : a.type === 'attacca' ? suGioco(a.meld) : a.type === 'sostituisci' ? sulJolly(a.meld) : NUOVO;
  assert.ok(ui.bersagli(st, carte).includes(chiave), `${chiave} acceso per ${carte}`);
  const r = ui.lascia(st, carte, chiave, null);
  if (r?.action) return r.action;
  assert.deepEqual(r?.sel, { carte, su: chiave }, `più modi per ${JSON.stringify(a)}`);
  for (let i = 0; i < 6; i++){ const x = ui.lascia(st, carte, variante(chiave, i), r.sel); if (same(x?.action, a)) return x.action; }
  return null;
}

test('ramino, interfaccia: con l’apertura libera niente «Aperto» né «Prepara l’apertura»; ogni mossa ha il suo gesto', () => {
  let s = rigged({ seats: 3, opened: [false, true, false],
    melds: [meld('m1', 1, 'tris', 7, [['H7#1'], ['Q7#1'], ['J1', 'F7']]), meld('m2', 1, 'scala', 'P', [['P4#1'], ['P5#1'], ['P6#1']])],
    hands: [['F7#1', 'P7#1', 'P3#1', 'H3#1', 'Q3#1', 'F13#1'], ['F2#1', 'H2#2'], ['Q13#2', 'H9#2']] });
  const tv = ui.table(stOf(s, null), null), mio = stOf(s, 0);
  assert.ok(!/s4-stato-aperto|>Aperto</.test(tv), 'chi ha calato non porta «Aperto»: l’apertura è libera');
  assert.match(ui.table(mio, null), /aria-label="Nuovo gioco"/);
  const legal = game.legal(s, 0);
  for (const t of ['cala', 'attacca', 'sostituisci', 'scarta']) assert.ok(legal.some((a) => a.type === t), t);
  assert.ok(legal.some((a) => a.type === 'sostituisci' && a.altra), 'il jolly del tris con le due carte che mancano');
  for (const a of legal) assert.deepEqual(gesto(mio, a), a, `gesto per ${JSON.stringify(a)}`);
});

// Segnalazione del 18/12/2026 (Burraco): fra due carte uguali parte solo quella toccata (gesti.js, gemelle). Qui la carta
// presa dal pozzo non si riscarta: toccandola si scarta la gemella, e l'elemento toccato prende il suo nome.
test('ramino, interfaccia: due carte uguali, la presa dal pozzo non si riscarta e parte quella toccata', () => {
  let s = rigged({ seats: 2, turns: [0, 0], phase: 'pesca', pozzo: ['H5#1'],
    hands: [['H5#2', 'Q9#1', 'F13#1', 'P7#1'], ['Q5#1', 'Q6#1', 'F8#1']] });
  s = act(s, 0, { type: 'pesca', da: 'pozzo' });
  const st = stOf(s, 0);
  const res = ui.lascia(st, ['H5#1'], POZZO, null);
  assert.deepEqual(res.action, { type: 'scarta', card: 'H5#2' }, 'la gemella, non la carta appena presa');
  assert.deepEqual(gemelle(['H5#1'], carteDellaMossa(res)), [['H5#1', 'H5#2']]);
  assert.deepEqual(gemelle(['H5#2'], carteDellaMossa(ui.lascia(st, ['H5#2'], POZZO, null))), [], 'la copia giusta: niente da scambiare');
  const dopo = game.apply(structuredClone(s), 0, res.action);
  assert.deepEqual(dopo.hands[0].filter((c) => face(c) === 'H5'), ['H5#1'], 'in mano resta la carta presa');
});

test('ramino, interfaccia: l’apertura a 50 si prepara sul telefono, con le carte al loro posto; la TV non la vede', () => {
  const melds = [meld('m1', 1, 'scala', 'Q', [['Q7#1'], ['Q8#1'], ['Q9#1']]), meld('m2', 1, 'tris', 4, [['H4#2'], ['Q4#2'], ['J4', 'F4']])];
  let s = rigged({ seats: 2, options: { apertura: 50 }, opened: [false, true], melds,
    hands: [['H11#1', 'H12#1', 'H13#1', 'J1', 'Q10#1', 'F4#1', 'P4#1', 'P2#1', 'F6#1'], ['H2#2']] });
  assert.match(ui.table(stOf(s, 0), null), /aria-label="Prepara l’apertura"/);
  s = act(s, 0, game.legal(s, 0).find((a) => a.type === 'prepara' && a.cards.length === 4 && a.jolly === 'H14'));
  s = act(s, 0, { type: 'attacca', meld: 'm1', card: 'Q10#1', as: 'Q10' });
  const mio = stOf(s, 0), h = ui.hand(mio, null), t = ui.table(mio, null);
  assert.match(h, /<b>65<\/b> <span class="s4-di">di 50<\/span>/, 'i punti dell’apertura su 50');
  assert.match(h, /aria-label="Rimetti in mano: attacco: 10♦"/, 'l’attacco preparato si riprende');
  assert.match(h, /data-act="apri"/, 'con 65 punti si apre');
  assert.match(t, /s4-prova[^>]*data-card="Q10#1"|data-card="Q10#1"[^>]*s4-prova|class="[^"]*s4-prova[^"]*"[^>]*>/, 'il 10 è già al suo posto, segnato');
  const tv = ui.table(stOf(s, null), null) + ui.table(stOf(s, 1), null);
  assert.ok(!/s4-prova|Q10#1|H11#1/.test(tv), 'la TV e gli altri non vedono l’apertura preparata');
  for (const a of game.legal(s, 0)) assert.deepEqual(gesto(mio, a), a, `gesto per ${JSON.stringify(a)}`);
});

test('ramino, interfaccia: a fine mano «Ramino!» per il ramino in mano, «ha chiuso» per una chiusura qualunque', () => {
  const hands = [['H3#1', 'H4#1', 'H5#1', 'F9#1'], ['Q13#1', 'P1#1', 'H2#2']];
  const chiudi = (o, opened) => { let s = rigged({ seats: 2, hands, options: o, opened }); s = act(s, 0, game.legal(s, 0).find((a) => a.type === 'cala')); return act(s, 0, { type: 'scarta', card: 'F9#1' }); };
  let tv = ui.table(stOf(chiudi({}), null), null);
  assert.match(tv, /Ramino!/);
  assert.match(tv, /Gioc 0 ha fatto ramino: punti doppi\./);
  tv = ui.table(stOf(chiudi({ inMano: 'semplice' }), null), null);
  assert.match(tv, /Gioc 0 ha fatto ramino\./);
  tv = ui.table(stOf(chiudi({}, [true, false]), null), null);
  assert.match(tv, /Gioc 0 ha chiuso\./);
  assert.match(tv, /Chiusura/);
  assert.match(tv, /non aveva calato/, 'con l’apertura libera chi non ha calato niente');
  assert.match(tv, /Totale \(si esce a 101\)/);
  const stop = stOf(rigged({ seats: 2, hands, options: { fine: 'stop' } }), 0);
  assert.match(ui.conti(stop), /si gioca fino a 101/);
  assert.match(ui.avanza(stop).join(''), /si gioca fino a 101/);
});

test('ramino, interfaccia: partite con il computer disegnate a ogni mossa, senza carte altrui sui telefoni', () => {
  const rng = createRng(SEED, 'ui');
  const rnd = () => rng.int(1e9) / 1e9;
  for (const [g, options] of [[0, {}], [1, { apertura: 50 }], [2, { chiusura: 'libera', fine: 'stop' }]]){
    let s = createMatch(game, { seats: 3, seed: seedOf(40 + g), options }).state();
    let n = 0;
    while (s.phase !== 'over' && n < 400){
      n++;
      const seat = s.phase === 'riepilogo' ? 0 : s.turn;
      if (n % 3 === 0){
        const html = ui.table(stOf(s, null), null);
        assert.ok(html.length > 100);
        for (let p = 0; p < 3; p++){
          const st = stOf(s, p), mio = ui.table(st, null) + ui.hand(st, null);
          const pubbliche = new Set([...s.melds.flatMap((m) => m.cards.map((c) => c.id)), s.pozzo.at(-1)]);
          if (s.phase === 'pesca' || s.phase === 'gioca') for (let q = 0; q < 3; q++) if (q !== p) for (const id of s.hands[q]) if (!pubbliche.has(id)) assert.ok(!mio.includes(`data-card="${id}"`), `${id} di ${q} sul telefono di ${p}`);
        }
      }
      s = game.apply(s, seat, chooseMove(game.view(s, seat), game.legal(s, seat), { rnd }));
    }
    if (s.phase === 'over') assert.match(ui.result(stOf(s, 0)), /fine-punti/);
  }
});

test('ramino, stile: le regole di disposizione della Scala 40 ci sono tutte con il nome del Ramino', () => {
  const senzaNote = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocchi = (css) => { const out = []; let i = 0; while (i < css.length){ const a = css.indexOf('{', i); if (a < 0) break; let d = 1, j = a + 1; while (d && j < css.length){ if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; } out.push({ head: css.slice(i, a).trim().replace(/\s+/g, ' '), body: css.slice(a + 1, j - 1) }); i = j; } return out; };
  const regole = (css, nome) => blocchi(senzaNote(css)).flatMap((b) => (b.head.startsWith('@media') ? blocchi(b.body).map((r) => `${b.head} ${r.head} {${r.body.trim().replace(/\s+/g, ' ')}}`) : [`${b.head} {${b.body.trim().replace(/\s+/g, ' ')}}`])).filter((r) => r.includes(nome));
  const s40 = regole(readFileSync(new URL('../../games/scala-40/style.css', import.meta.url), 'utf8'), 'gioco-scala-40').map((r) => r.replaceAll('gioco-scala-40', 'gioco-ramino'));
  const ram = new Set(regole(readFileSync(new URL('../../games/ramino/style.css', import.meta.url), 'utf8'), 'gioco-ramino'));
  assert.ok(s40.length > 40);
  for (const r of s40) assert.ok(ram.has(r), `manca nel Ramino: ${r.slice(0, 120)}`);
  assert.ok(!/\.tel\.compatto/.test(senzaNote(readFileSync(new URL('../../games/ramino/style.css', import.meta.url), 'utf8'))), 'mai .tel.compatto da solo');
});
