import test from 'node:test';
import assert from 'node:assert/strict';
import scacchi, { casa, indice, mosseDa, statoDaFen, perft, posizione, materialeInsufficiente, FEN_INIZIALE, MOSSE_TRA_OFFERTE, PROMOZIONI } from '../../games/scacchi/rules.js';
import { chooseMove, valutaMosse } from '../../games/scacchi/bot.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const KIWIPETE = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
const nuova = () => scacchi.setup({ seats: 2, options: {}, rng: createRng(seedOf(1)) });
/** Una mossa scritta corta: 'e2e4', 'e7e8D'. */
const M = (t) => (t.length > 4 ? { type: 'muovi', da: t.slice(0, 2), a: t.slice(2, 4), promo: t[4] } : { type: 'muovi', da: t.slice(0, 2), a: t.slice(2, 4) });
/** Gioca una serie di mosse a turno, da chi è di turno. */
const gioca = (s, ...mosse) => mosse.reduce((x, t) => scacchi.apply(x, x.turn, typeof t === 'string' ? M(t) : t), s);
const haMossa = (s, t) => scacchi.legal(s, s.turn).some((a) => JSON.stringify(a) === JSON.stringify(M(t)));
const pezzi = (s) => scacchi.legal(s, s.turn).filter((a) => a.type === 'muovi');
const rifiuta = (s, posto, mossa, re) => assert.throws(() => scacchi.apply(s, posto, mossa), (e) => e instanceof RuleError && (!re || re.test(e.message)));

test('scacchi: case e indici', () => {
  assert.equal(casa(0), 'a1'); assert.equal(casa(7), 'h1'); assert.equal(casa(28), 'e4'); assert.equal(casa(63), 'h8');
  assert.equal(indice('a1'), 0); assert.equal(indice('e4'), 28); assert.equal(indice('h8'), 63);
  assert.equal(indice('i1'), -1); assert.equal(indice('e9'), -1); assert.equal(indice(null), -1);
  for (let i = 0; i < 64; i++) assert.equal(indice(casa(i)), i);
});

test('scacchi: la posizione iniziale; il Bianco (posto 0) muove per primo con 20 mosse', () => {
  const s = nuova();
  assert.equal(s.scacchiera.length, 64);
  assert.deepEqual(s.scacchiera.slice(0, 8), ['BT', 'BC', 'BA', 'BD', 'BR', 'BA', 'BC', 'BT']);
  assert.deepEqual(s.scacchiera.slice(8, 16), new Array(8).fill('BP'));
  assert.deepEqual(s.scacchiera.slice(16, 48), new Array(32).fill(null));
  assert.deepEqual(s.scacchiera.slice(48, 56), new Array(8).fill('NP'));
  assert.deepEqual(s.scacchiera.slice(56), ['NT', 'NC', 'NA', 'ND', 'NR', 'NA', 'NC', 'NT']);
  assert.deepEqual(scacchi.status(s), { over: false, turn: 0 });
  assert.equal(pezzi(s).length, 20);
  assert.deepEqual(scacchi.legal(s, 1), [], 'il Nero aspetta');
  assert.deepEqual(scacchi.legal(s, 0).filter((a) => a.type !== 'muovi'), [{ type: 'offri-patta' }, { type: 'abbandona' }]);
  assert.deepEqual(mosseDa(s, 'g1'), [M('g1h3'), M('g1f3')]);
  assert.deepEqual(mosseDa(scacchi.view(s, 0), 'e2'), [M('e2e3'), M('e2e4')]);
  assert.deepEqual(mosseDa(s, 'e7'), [], 'non è il turno del Nero');
  assert.deepEqual(mosseDa(s, 'e4'), []);
});

test('scacchi: conteggio delle mosse (perft) dalla posizione iniziale: 20, 400, 8902', () => {
  const s = nuova();
  assert.equal(perft(s, 1), 20);
  assert.equal(perft(s, 2), 400);
  assert.equal(perft(s, 3), 8902);
});

test('scacchi: conteggio delle mosse (perft) dalla posizione «Kiwipete»: 48, 2039', () => {
  const s = statoDaFen(KIWIPETE);
  assert.equal(perft(s, 1), 48);
  assert.equal(perft(s, 2), 2039);
  assert.equal(pezzi(s).length, 48);
});

test('scacchi: altri conteggi noti (presa al varco con il re in riga, promozioni)', () => {
  // posizioni 3 e 4 delle tabelle di prova più usate
  assert.equal(perft(statoDaFen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'), 1), 14);
  assert.equal(perft(statoDaFen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'), 2), 191);
  assert.equal(perft(statoDaFen('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'), 3), 2812);
  assert.equal(perft(statoDaFen('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1'), 1), 6);
  assert.equal(perft(statoDaFen('r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1'), 2), 264);
});

test('scacchi: il movimento dei pezzi, uno per uno', () => {
  const da = (fen, c) => mosseDa(statoDaFen(fen), c).map((m) => m.a).sort();
  assert.deepEqual(da('4k3/8/8/8/3N4/8/8/4K3 w - - 0 1', 'd4'), ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5']);
  assert.equal(da('4k3/8/8/8/3B4/8/8/4K3 w - - 0 1', 'd4').length, 13);
  assert.equal(da('4k3/8/8/8/3R4/8/8/4K3 w - - 0 1', 'd4').length, 14);
  assert.equal(da('4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1', 'd4').length, 27);
  assert.deepEqual(da('4k3/8/8/8/3K4/8/8/8 w - - 0 1', 'd4'), ['c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5']);
  // i pezzi non saltano (il cavallo sì) e non prendono i propri
  assert.deepEqual(da('4k3/8/8/8/8/8/P7/R3K3 w - - 0 1', 'a1'), ['b1', 'c1', 'd1']);
  assert.deepEqual(da('4k3/8/8/8/8/8/PPP5/1N2K3 w - - 0 1', 'b1'), ['a3', 'c3', 'd2']);
  // il pedone: una casa, due dalla partenza se libere, prende in diagonale
  assert.deepEqual(da('4k3/8/8/8/8/3p1p2/4P3/4K3 w - - 0 1', 'e2'), ['d3', 'e3', 'e4', 'f3']);
  assert.deepEqual(da('4k3/8/8/8/4p3/8/4P3/4K3 w - - 0 1', 'e2'), ['e3'], 'la seconda casa è occupata');
  assert.deepEqual(da('4k3/8/8/8/8/4p3/4P3/4K3 w - - 0 1', 'e2'), [], 'bloccato');
  assert.deepEqual(da('4k3/8/8/8/8/4P3/8/4K3 w - - 0 1', 'e3'), ['e4'], 'due case solo dalla partenza');
  assert.deepEqual(da('4k3/4p3/8/8/8/8/8/4K3 b - - 0 1', 'e7'), ['e5', 'e6'], 'il Nero scende');
  // un pezzo inchiodato non lascia il re sotto scacco
  assert.deepEqual(da('4r2k/8/8/8/8/8/4N3/4K3 w - - 0 1', 'e2'), []);
  // sotto scacco valgono solo le mosse che lo tolgono
  const s = statoDaFen('4r2k/8/8/8/8/8/3N4/4K3 w - - 0 1');
  assert.equal(s.scacco, 'e1');
  assert.deepEqual(mosseDa(s, 'd2').map((m) => m.a), ['e4'], 'il cavallo può solo coprire');
  rifiuta(s, 0, M('d2b3'), /sotto scacco/);
  rifiuta(statoDaFen('4r2k/8/8/8/8/8/4N3/4K3 w - - 0 1'), 0, M('e2c3'), /resterebbe sotto scacco/);
});

test('scacchi: matto dell’imbecille', () => {
  const s = gioca(nuova(), 'f2f3', 'e7e5', 'g2g4', 'd8h4');
  assert.deepEqual(s.esito, { motivo: 'matto', vince: 1 });
  assert.deepEqual(s.mosse, ['f3', 'e5', 'g4', 'Dh4#']);
  assert.equal(s.scacco, 'e1');
  assert.deepEqual(scacchi.status(s), { over: true, turn: null, result: { points: [0, 1], winners: [1], draw: false, motivo: 'matto' } });
  assert.deepEqual(scacchi.legal(s, 0), []); assert.deepEqual(scacchi.legal(s, 1), []);
  rifiuta(s, 0, M('e1f2'), /finita/);
});

test('scacchi: matto del barbiere', () => {
  const s = gioca(nuova(), 'e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7');
  assert.deepEqual(s.esito, { motivo: 'matto', vince: 0 });
  assert.deepEqual(s.mosse, ['e4', 'e5', 'Ac4', 'Cc6', 'Dh5', 'Cf6', 'Dxf7#']);
  assert.deepEqual(s.presi, { B: ['NP'], N: [] });
  assert.deepEqual(scacchi.status(s).result, { points: [1, 0], winners: [0], draw: false, motivo: 'matto' });
  assert.deepEqual(s.last, { posto: 0, da: 'h5', a: 'f7', pezzo: 'BD', presa: 'NP', arrocco: null, varco: false, promo: null, scritta: 'Dxf7#', presaIn: 'f7', torre: null });
});

test('scacchi: stallo, patta', () => {
  const s = gioca(statoDaFen('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1'), 'f1f7');
  assert.deepEqual(s.esito, { motivo: 'stallo', vince: null });
  assert.equal(s.scacco, null);
  assert.deepEqual(scacchi.status(s).result, { points: [0.5, 0.5], winners: [], draw: true, motivo: 'stallo' });
  assert.equal(s.mosse.at(-1), 'Df7', 'né + né #');
});

test('scacchi: la presa al varco vale solo subito', () => {
  let s = gioca(nuova(), 'e2e4', 'a7a6', 'e4e5', 'd7d5');
  assert.equal(s.varco, 'd6');
  assert.ok(haMossa(s, 'e5d6'));
  const presa = gioca(s, 'e5d6');
  assert.equal(presa.scacchiera[indice('d5')], null, 'il pedone preso sparisce dalla sua casa');
  assert.equal(presa.scacchiera[indice('d6')], 'BP');
  assert.equal(presa.scacchiera[indice('e5')], null);
  assert.deepEqual(presa.presi.B, ['NP']);
  assert.equal(presa.last.varco, true); assert.equal(presa.last.presaIn, 'd5'); assert.equal(presa.last.presa, 'NP');
  assert.equal(presa.mosse.at(-1), 'exd6');
  // una mossa dopo non si può più
  s = gioca(s, 'h2h3', 'h7h6');
  assert.equal(s.varco, null);
  assert.ok(!haMossa(s, 'e5d6'));
  rifiuta(s, 0, M('e5d6'), /non può andare/);
  // un pedone avanzato di una casa sola non si prende al varco
  s = gioca(nuova(), 'e2e4', 'd7d6', 'e4e5', 'd6d5');
  assert.ok(!haMossa(s, 'e5d6'));
  // non vale se lascia il re sotto scacco (re e torre sulla stessa riga dei due pedoni)
  s = gioca(statoDaFen('7k/8/8/8/k1p4R/8/3P4/7K w - - 0 1'.replace('7k/', '8/')), 'd2d4');
  assert.equal(s.varco, 'd3');
  assert.ok(!haMossa(s, 'c4d3'), 'tolti i due pedoni la torre darebbe scacco al re');
});

test('scacchi: arrocco corto e lungo, con tutte le condizioni', () => {
  const base = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  let s = statoDaFen(base);
  assert.ok(haMossa(s, 'e1g1')); assert.ok(haMossa(s, 'e1c1'));
  let dopo = gioca(s, 'e1g1');
  assert.equal(dopo.scacchiera[indice('g1')], 'BR'); assert.equal(dopo.scacchiera[indice('f1')], 'BT');
  assert.equal(dopo.scacchiera[indice('e1')], null); assert.equal(dopo.scacchiera[indice('h1')], null);
  assert.equal(dopo.mosse[0], '0-0'); assert.equal(dopo.last.arrocco, 'corto'); assert.deepEqual(dopo.last.torre, { da: 'h1', a: 'f1' });
  assert.deepEqual(dopo.arrocco, { B: { corto: false, lungo: false }, N: { corto: true, lungo: true } });
  dopo = gioca(dopo, 'e8c8');
  assert.equal(dopo.scacchiera[indice('c8')], 'NR'); assert.equal(dopo.scacchiera[indice('d8')], 'NT'); assert.equal(dopo.scacchiera[indice('a8')], null);
  assert.equal(dopo.mosse[1], '0-0-0'); assert.equal(dopo.last.arrocco, 'lungo'); assert.deepEqual(dopo.last.torre, { da: 'a8', a: 'd8' });
  // sotto scacco: nessun arrocco
  s = statoDaFen('4k3/8/8/8/4r3/8/8/R3K2R w KQ - 0 1');
  assert.ok(!haMossa(s, 'e1g1')); assert.ok(!haMossa(s, 'e1c1'));
  rifiuta(s, 0, M('e1g1'), /arroccare/);
  // attraverso una casa attaccata (f1): niente corto, il lungo sì
  s = statoDaFen('4k3/8/8/8/5r2/8/8/R3K2R w KQ - 0 1');
  assert.ok(!haMossa(s, 'e1g1')); assert.ok(haMossa(s, 'e1c1'));
  // casa d'arrivo attaccata (g1)
  s = statoDaFen('4k3/8/8/8/6r1/8/8/R3K2R w KQ - 0 1');
  assert.ok(!haMossa(s, 'e1g1')); assert.ok(haMossa(s, 'e1c1'));
  // d1 attaccata: niente lungo; b1 attaccata: il lungo vale (il re non ci passa); torre attaccata: vale
  assert.ok(!haMossa(statoDaFen('4k3/8/8/8/3r4/8/8/R3K2R w KQ - 0 1'), 'e1c1'));
  assert.ok(haMossa(statoDaFen('4k3/8/8/8/1r6/8/8/R3K2R w KQ - 0 1'), 'e1c1'));
  assert.ok(haMossa(statoDaFen('4k3/8/8/8/r7/8/8/R3K2R w KQ - 0 1'), 'e1c1'));
  assert.ok(haMossa(statoDaFen('4k3/8/8/8/7r/8/8/R3K2R w KQ - 0 1'), 'e1g1'));
  // un pezzo in mezzo
  s = statoDaFen('4k3/8/8/8/8/8/8/RN2K1NR w KQ - 0 1');
  assert.ok(!haMossa(s, 'e1g1')); assert.ok(!haMossa(s, 'e1c1'));
  // dopo aver mosso il re: mai più, anche se torna
  s = gioca(statoDaFen(base), 'e1e2', 'a8a7', 'e2e1', 'a7a8');
  assert.ok(!haMossa(s, 'e1g1')); assert.ok(!haMossa(s, 'e1c1'));
  assert.deepEqual(s.arrocco, { B: { corto: false, lungo: false }, N: { corto: true, lungo: false } });
  // dopo aver mosso una torre: mai più da quel lato
  s = gioca(statoDaFen(base), 'h1h2', 'h8h7', 'h2h1', 'h7h8');
  assert.ok(!haMossa(s, 'e1g1')); assert.ok(haMossa(s, 'e1c1'));
  // torre presa nella sua casa: niente arrocco da quel lato, anche se un'altra torre ci torna
  s = gioca(statoDaFen('r3k2r/8/8/8/8/8/6b1/R3K2R b KQkq - 0 1'), 'g2h1');
  assert.deepEqual(s.arrocco.B, { corto: false, lungo: true });
  // il Nero
  s = statoDaFen('r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1');
  assert.ok(haMossa(s, 'e8g8')); assert.ok(haMossa(s, 'e8c8'));
  assert.ok(!haMossa(statoDaFen('r3k2r/8/8/8/8/8/8/R3K2R b KQ - 0 1'), 'e8g8'), 'senza diritti');
});

test('scacchi: promozione a donna, torre, alfiere o cavallo: quattro mosse distinte', () => {
  const s = statoDaFen('8/P7/8/8/8/8/8/k6K w - - 0 1');
  assert.deepEqual(mosseDa(s, 'a7'), PROMOZIONI.map((p) => ({ type: 'muovi', da: 'a7', a: 'a8', promo: p })));
  rifiuta(s, 0, M('a7a8'), /quale pezzo si trasforma il pedone/);
  rifiuta(s, 0, { type: 'muovi', da: 'a7', a: 'a8', promo: 'R' });
  rifiuta(s, 0, { type: 'muovi', da: 'a7', a: 'a8', promo: 'P' });
  const attesa = { D: ['BD', 'a8=D+'], T: ['BT', 'a8=T+'], A: ['BA', 'a8=A'], C: ['BC', 'a8=C'] };
  for (const p of PROMOZIONI){
    const d = gioca(s, `a7a8${p}`);
    assert.equal(d.scacchiera[indice('a8')], attesa[p][0]);
    assert.equal(d.scacchiera[indice('a7')], null);
    assert.equal(d.mosse[0], attesa[p][1]);
    assert.equal(d.last.promo, p); assert.equal(d.last.pezzo, 'BP');
  }
  // con presa, e del Nero
  const t = gioca(statoDaFen('1n5k/P7/8/8/8/8/7p/K5R1 w - - 0 1'), 'a7b8C', 'h2g1D');
  assert.deepEqual(t.mosse, ['axb8=C', 'hxg1=D+']);
  assert.deepEqual(t.presi, { B: ['NC'], N: ['BT'] });
  assert.equal(t.scacchiera[indice('g1')], 'ND');
});

test('scacchi: la notazione distingue due pezzi uguali', () => {
  assert.equal(gioca(statoDaFen('4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1'), 'b1d2').mosse[0], 'Cbd2');
  assert.equal(gioca(statoDaFen('4k3/8/8/N7/8/8/8/N3K3 w - - 0 1'), 'a1b3').mosse[0], 'C1b3');
  assert.equal(gioca(statoDaFen('7k/8/8/Q7/8/8/8/Q3Q2K w - - 0 1'), 'a1e5').mosse[0], 'Da1e5+');
  assert.equal(gioca(statoDaFen('R6R/8/8/8/8/8/k7/4K3 w - - 0 1'), 'a8d8').mosse[0], 'Tad8');
  assert.equal(gioca(nuova(), 'g1f3').mosse[0], 'Cf3');
  assert.equal(gioca(nuova(), 'e2e4', 'd7d5', 'e4d5').mosse[2], 'exd5');
});

test('scacchi: materiale insufficiente (posizione morta nei casi semplici)', () => {
  const morta = (fen) => materialeInsufficiente(posizione(statoDaFen(fen)).b);
  assert.ok(morta('4k3/8/8/8/8/8/8/4K3 w - - 0 1'), 're contro re');
  assert.ok(morta('4k3/8/8/8/8/8/8/3BK3 w - - 0 1'), 're e alfiere contro re');
  assert.ok(morta('4k3/8/8/8/8/8/8/3NK3 w - - 0 1'), 're e cavallo contro re');
  assert.ok(!morta('4k3/8/8/8/8/8/8/2NNK3 w - - 0 1'), 'due cavalli: il matto è possibile, non è morta');
  assert.ok(!morta('4k3/8/8/8/8/8/8/2NBK3 w - - 0 1'));
  assert.ok(!morta('3nk3/8/8/8/8/8/8/3NK3 w - - 0 1'), 'cavallo contro cavallo: il matto è possibile');
  assert.ok(!morta('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'));
  assert.ok(!morta('4k3/8/8/8/8/8/8/3RK3 w - - 0 1'));
  // in partita: il re prende l'ultimo pedone
  const s = gioca(statoDaFen('8/8/8/8/8/8/1p6/K6k w - - 0 1'), 'a1b2');
  assert.deepEqual(s.esito, { motivo: 'materiale', vince: null });
  assert.equal(scacchi.status(s).result.draw, true);
});

test('scacchi: alfieri dello stesso colore, tanti quanti si vuole, sono materiale insufficiente', () => {
  const morta = (fen) => materialeInsufficiente(posizione(statoDaFen(fen)).b);
  // c1 e f8 sono case scure; c8 e f1 chiare
  assert.ok(morta('4kb2/8/8/8/8/8/8/2B1K3 w - - 0 1'), 'c1 e f8: stesso colore');
  assert.ok(morta('4kb2/8/8/8/8/8/8/B1B1K3 w - - 0 1'), 'a1, c1, f8: tutti scuri');
  assert.ok(!morta('2b1k3/8/8/8/8/8/8/2B1K3 w - - 0 1'), 'c1 scura e c8 chiara');
  assert.ok(!morta('4k3/8/8/8/8/8/8/2B1KB2 w - - 0 1'), 'c1 e f1: colori diversi');
});

test('scacchi: terza ripetizione, patta su richiesta; quinta, patta automatica', () => {
  const giro = ['g1f3', 'g8f6', 'f3g1', 'f6g8'];
  let s = gioca(nuova(), ...giro);
  assert.equal(s.ripetizioni, 2);
  assert.equal(scacchi.view(s, 0).patta, null);
  rifiuta(s, 0, { type: 'patta' }, /patta/);
  s = gioca(s, ...giro);
  assert.equal(s.ripetizioni, 3);
  assert.equal(scacchi.view(s, 0).patta, 'ripetizione');
  assert.ok(scacchi.legal(s, 0).some((a) => a.type === 'patta'));
  assert.deepEqual(scacchi.legal(s, 1), [], 'la chiede solo chi è di turno');
  const chiesta = gioca(s, { type: 'patta' });
  assert.deepEqual(chiesta.esito, { motivo: 'ripetizione', vince: null, richiesta: 0 });
  assert.deepEqual(scacchi.status(chiesta).result, { points: [0.5, 0.5], winners: [], draw: true, motivo: 'ripetizione' });
  // se non la chiede si va avanti; se muove altrove la richiesta non c'è più
  assert.equal(scacchi.view(gioca(s, 'e2e4'), 1).patta, null);
  s = gioca(s, ...giro);
  assert.equal(s.ripetizioni, 4); assert.equal(s.phase, 'play');
  s = gioca(s, ...giro);
  assert.deepEqual(s.esito, { motivo: 'ripetizione', vince: null, automatica: true });
});

test('scacchi: la stessa posizione vuole stessi diritti di arrocco e stessa presa al varco possibile', () => {
  // il re va e torna: i pezzi sono gli stessi ma l'arrocco non c'è più, quindi la prima posizione non conta
  const giro = ['e1e2', 'e8e7', 'e2e1', 'e7e8'];
  let s = gioca(statoDaFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), ...giro);
  assert.equal(s.ripetizioni, 1);
  s = gioca(s, ...giro);
  assert.equal(s.ripetizioni, 2);
  // dopo d2-d4 il Nero può prendere al varco: quando la stessa disposizione torna senza quel diritto è un'altra posizione
  s = gioca(statoDaFen('4k3/8/8/8/2p5/8/3P4/4K3 w - - 0 1'), 'd2d4', 'e8e7', 'e1e2', 'e7e8', 'e2e1');
  assert.equal(s.ripetizioni, 1);
  // se nessun pedone può prendere al varco, la casa del varco non conta
  s = gioca(statoDaFen('4k3/8/8/8/8/8/3P4/4K2R w - - 0 1'), 'd2d4', 'e8e7', 'h1h2', 'e7e8', 'h2h1');
  assert.equal(s.ripetizioni, 2, 'd4 senza presa possibile: la posizione dopo d4 è tornata uguale');
  s = gioca(statoDaFen('4k3/8/8/8/8/8/3P4/4K2R w - - 0 1'), 'd2d4', 'e8e7', 'h1h2', 'e7e8', 'h2h1', 'e8e7', 'h1h2', 'e7e8', 'h2h1');
  assert.equal(s.ripetizioni, 3, 'd4 senza presa possibile: tre volte la stessa posizione');
});

test('scacchi: 50 mosse, patta su richiesta; 75, patta automatica; il matto viene prima', () => {
  let s = statoDaFen('4k3/8/8/8/8/8/8/R3K3 w - - 99 60');
  assert.equal(scacchi.view(s, 0).patta, null);
  s = gioca(s, 'a1a2');
  assert.equal(s.mezze, 100);
  assert.equal(scacchi.view(s, 1).patta, '50-mosse');
  assert.deepEqual(gioca(s, { type: 'patta' }).esito, { motivo: '50-mosse', vince: null, richiesta: 1 });
  // una mossa di pedone o una presa azzera il conto
  assert.equal(gioca(statoDaFen('4k3/8/8/8/8/8/P7/R3K3 w - - 99 60'), 'a2a3').mezze, 0);
  assert.equal(gioca(statoDaFen('4k3/8/8/8/8/8/p7/R3K3 w - - 99 60'), 'a1a2').mezze, 0);
  // 75 mosse
  s = gioca(statoDaFen('4k3/8/8/8/8/8/8/R3K3 w - - 149 90'), 'a1a2');
  assert.deepEqual(s.esito, { motivo: '50-mosse', vince: null, automatica: true });
  // se la 75ª mossa dà matto, è matto
  s = gioca(statoDaFen('7k/8/6K1/8/8/8/8/R7 w - - 149 90'), 'a1a8');
  assert.deepEqual(s.esito, { motivo: 'matto', vince: 0 });
});

test('scacchi: patta d’accordo: si offre al proprio turno, l’altro accetta o muove', () => {
  let s = nuova();
  assert.equal(scacchi.view(s, 0).puoOffrire, true);
  s = gioca(s, { type: 'offri-patta' });
  assert.equal(s.offerta, 0); assert.equal(s.turn, 0, 'chi offre deve ancora muovere');
  assert.equal(scacchi.view(s, null).offerta, 0);
  assert.ok(!scacchi.legal(s, 0).some((a) => a.type === 'offri-patta' || a.type === 'accetta-patta'));
  rifiuta(s, 0, { type: 'offri-patta' }, /già/);
  rifiuta(s, 0, { type: 'accetta-patta' }, /proposta di patta/);
  s = gioca(s, 'e2e4');
  assert.equal(s.offerta, 0, 'l’offerta aspetta la risposta');
  assert.ok(scacchi.legal(s, 1).some((a) => a.type === 'accetta-patta'));
  assert.equal(pezzi(s).length, 20, 'e ha anche le mosse normali');
  assert.ok(!scacchi.legal(s, 1).some((a) => a.type === 'offri-patta'), 'non si offre sopra un’offerta');
  const accordo = gioca(s, { type: 'accetta-patta' });
  assert.deepEqual(accordo.esito, { motivo: 'accordo', vince: null });
  assert.equal(accordo.offerta, null);
  assert.deepEqual(scacchi.status(accordo).result, { points: [0.5, 0.5], winners: [], draw: true, motivo: 'accordo' });
  // muovere è rifiutare
  s = gioca(s, 'e7e5');
  assert.equal(s.offerta, null);
  assert.ok(!scacchi.legal(s, 0).some((a) => a.type === 'accetta-patta'));
  // al massimo un'offerta ogni 10 mosse per giocatore (scelta nostra)
  assert.ok(!scacchi.legal(s, 0).some((a) => a.type === 'offri-patta'));
  rifiuta(s, 0, { type: 'offri-patta' }, /da poco/);
  s = gioca(s, 'g1f3');
  assert.ok(scacchi.legal(s, 1).some((a) => a.type === 'offri-patta'), 'il Nero non ha ancora offerto');
  s = gioca(s, 'b8c6');                                   // mossa 3 al Bianco
  let n = 0;
  while (s.nmossa < 1 + MOSSE_TRA_OFFERTE){
    assert.ok(!scacchi.legal(s, s.turn).some((a) => a.type === 'offri-patta' && s.turn === 0), `mossa ${s.nmossa}`);
    s = gioca(s, ['f1e2', 'f8e7', 'e2f1', 'e7f8', 'a2a3', 'a7a6', 'h2h3', 'h7h6', 'f1e2', 'f8e7', 'e2f1', 'e7f8', 'b2b3', 'b7b6', 'f1e2', 'f8e7'][n++]);
  }
  assert.equal(s.turn, 0); assert.equal(s.nmossa, 11);
  assert.ok(scacchi.legal(s, 0).some((a) => a.type === 'offri-patta'), 'dieci mosse dopo può offrire di nuovo');
});

test('scacchi: abbandono, sempre possibile per chi è di turno', () => {
  let s = gioca(nuova(), { type: 'abbandona' });
  assert.deepEqual(s.esito, { motivo: 'abbandono', vince: 1 });
  assert.deepEqual(scacchi.status(s).result, { points: [0, 1], winners: [1], draw: false, motivo: 'abbandono' });
  s = gioca(nuova(), 'e2e4', { type: 'abbandona' });
  assert.deepEqual(s.esito, { motivo: 'abbandono', vince: 0 });
  rifiuta(nuova(), 1, { type: 'abbandona' }, /turno/);
  // anche sotto scacco e con un'offerta in corso
  s = statoDaFen('4r2k/8/8/8/8/8/3N4/4K3 w - - 0 1');
  assert.deepEqual(scacchi.legal(s, 0).at(-1), { type: 'abbandona' });
});

test('scacchi: abbandono contro il solo re: patta (FIDE 5.1.2, chi resta non può dare matto con nessuna serie di mosse)', () => {
  // audit del 18/12/2026: il motore dava la vittoria all'altro anche quando aveva solo il re
  // il Bianco ha donna e pedone, il Nero solo il re: se il Bianco abbandona, il Nero non può dare matto
  let s = gioca(statoDaFen('4k3/8/8/8/8/8/4P3/Q3K3 w - - 0 1'), { type: 'abbandona' });
  assert.deepEqual(s.esito, { motivo: 'abbandono', vince: null, soloRe: true });
  assert.deepEqual(scacchi.status(s).result, { points: [0.5, 0.5], winners: [], draw: true, motivo: 'abbandono' });
  // con un pezzo in più il matto è possibile (con l'aiuto dei pezzi di chi abbandona): vince l'altro, come sempre
  s = gioca(statoDaFen('4k3/8/8/8/8/8/4P3/Q2NK3 b - - 0 1'), { type: 'abbandona' });
  assert.deepEqual(s.esito, { motivo: 'abbandono', vince: 0 });
  s = gioca(statoDaFen('4k3/4p3/8/8/8/8/8/4K3 w - - 0 1'), { type: 'abbandona' });
  assert.deepEqual(s.esito, { motivo: 'abbandono', vince: 1 }, 'un pedone può ancora diventare donna');
});

test('scacchi: la vista è uguale per i due posti e per la TV, ha tutto per disegnare e non è lo stato', () => {
  const s = gioca(nuova(), 'e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5e5');
  const v = scacchi.view(s, 0);
  assert.deepEqual(scacchi.view(s, 1), v);
  assert.deepEqual(scacchi.view(s, null), v);
  assert.deepEqual(Object.keys(v).sort(), ['arrocco', 'colori', 'esito', 'last', 'mezze', 'mosse', 'nmossa', 'offerta', 'patta', 'phase', 'presi', 'puoOffrire', 'ripetizioni', 'scacchiera', 'scacco', 'storia', 'turn', 'varco'].sort());
  assert.deepEqual(JSON.parse(JSON.stringify(v)), v, 'solo dati JSON');
  assert.equal(v.turn, 0);
  assert.equal(v.scacco, 'e1');
  assert.deepEqual(v.presi, { B: ['NP'], N: ['BP'] });
  assert.deepEqual(v.mosse, ['e4', 'd5', 'exd5', 'Dxd5', 'Cc3', 'De5+']);
  assert.deepEqual(v.last, { posto: 1, da: 'd5', a: 'e5', pezzo: 'ND', presa: null, arrocco: null, varco: false, promo: null, scritta: 'De5+', presaIn: null, torre: null });
  assert.equal(v.esito, null); assert.equal(v.patta, null); assert.equal(v.offerta, null);
  // toccare la vista non tocca lo stato
  const prima = JSON.stringify(s);
  v.scacchiera[0] = 'ND'; v.presi.B.push('NR'); v.arrocco.B.corto = false; v.mosse.push('x'); v.last.da = 'zz'; v.storia.length = 0;
  assert.equal(JSON.stringify(s), prima);
  // dalla vista si ricavano le stesse mosse che dallo stato
  const v2 = scacchi.view(s, 1);
  for (let i = 0; i < 64; i++) assert.deepEqual(mosseDa(v2, casa(i)), mosseDa(s, casa(i)));
  // a partita finita: esito, nessun turno
  const fine = scacchi.view(gioca(nuova(), 'f2f3', 'e7e5', 'g2g4', 'd8h4'), null);
  assert.deepEqual(fine.esito, { motivo: 'matto', vince: 1 });
  assert.equal(fine.turn, null); assert.equal(fine.phase, 'over');
  assert.deepEqual(mosseDa(fine, 'e1'), []);
});

test('scacchi: apply non modifica lo stato dato e rifiuta ciò che non sta in legal', () => {
  const congela = (o) => { if (o && typeof o === 'object'){ Object.freeze(o); Object.values(o).forEach(congela); } return o; };
  const s = congela(gioca(nuova(), 'e2e4', 'e7e5'));
  const prima = JSON.stringify(s);
  for (const a of scacchi.legal(s, 0)){
    const d = scacchi.apply(s, 0, a);
    assert.notEqual(d, s);
    assert.equal(JSON.stringify(s), prima);
  }
  rifiuta(s, 1, M('d7d5'), /turno/);
  rifiuta(s, 0, M('e4e6'), /non può andare/);
  rifiuta(s, 0, M('e7e6'), /non c’è un tuo pezzo/);
  rifiuta(s, 0, M('a3a4'), /non c’è un tuo pezzo/);
  rifiuta(s, 0, M('e1g1'), /arroccare/);
  rifiuta(s, 0, { type: 'muovi', da: 'e2', a: 'z9' });
  rifiuta(s, 0, { type: 'muovi', da: 'g1', a: 'f3', promo: 'D' });
  rifiuta(s, 0, { type: 'muovi', da: 'g1', a: 'f3', altro: 1 });
  rifiuta(s, 0, { type: 'abbandona', perche: 'x' });
  rifiuta(s, 0, { type: 'patta' });
  rifiuta(s, 0, { type: 'accetta-patta' });
  rifiuta(s, 0, { type: 'vola' });
  rifiuta(s, 0, null);
  // ogni mossa di legal è accettata dal motore della partita, le altre no
  const m = createMatch(scacchi, { seats: 2, seed: seedOf(3) });
  assert.throws(() => m.act(0, M('e2e5')), RuleError);
  assert.throws(() => m.act(1, M('e7e5')), RuleError);
  m.act(0, M('e2e4'));
  assert.equal(m.status().turn, 1);
  assert.throws(() => createMatch(scacchi, { seats: 3, seed: seedOf(3) }), RuleError);
});

test('scacchi: il computer sceglie sempre una mossa di legal, a ogni livello; prende la donna in presa e dà matto in una', () => {
  for (const level of ['facile', 'normale', 'bravo']){
    for (const fen of [FEN_INIZIALE, KIWIPETE, '4r2k/8/8/8/8/8/3N4/4K3 w - - 0 1', '8/P7/8/8/8/8/8/k6K w - - 0 1']){
      const s = statoDaFen(fen);
      const rnd = createRng(seedOf(7)).next;
      for (let k = 0; k < 5; k++){
        const legal = scacchi.legal(s, s.turn);
        const a = chooseMove(scacchi.view(s, s.turn), legal, { level, rnd });
        assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(a)), `${level} ${fen}`);
        assert.notEqual(a.type, 'abbandona'); assert.notEqual(a.type, 'offri-patta');
      }
    }
  }
  assert.equal(chooseMove(scacchi.view(nuova(), 0), [], { level: 'bravo' }), null);
  const sempre = () => 0.99;                               // il facile non sbaglia
  for (const level of ['facile', 'normale', 'bravo']){
    let s = statoDaFen('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1');
    assert.deepEqual(chooseMove(scacchi.view(s, 0), scacchi.legal(s, 0), { level, rnd: sempre }), M('e4d5'), level);
    s = statoDaFen('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1');
    assert.deepEqual(chooseMove(scacchi.view(s, 0), scacchi.legal(s, 0), { level, rnd: sempre }), M('a1a8'), `${level}: matto in una`);
  }
  // il normale e il bravo non lasciano la donna in presa
  for (const level of ['normale', 'bravo']){
    const s = statoDaFen('4k3/8/8/8/8/2n5/8/3QK3 w - - 0 1');
    const a = chooseMove(scacchi.view(s, 0), scacchi.legal(s, 0), { level, rnd: sempre });
    const d = scacchi.apply(s, 0, a);
    assert.ok(!scacchi.legal(d, 1).some((x) => x.type === 'muovi' && d.scacchiera[indice(x.a)] === 'BD'), level);
  }
});

test('scacchi: il computer e la patta: accetta o chiede solo se sta peggio, non offre, non abbandona', () => {
  for (const level of ['facile', 'normale', 'bravo']){
    // il Nero ha solo il re contro donna e torre: sta peggio
    let s = gioca(statoDaFen('4k3/8/8/8/8/8/8/Q3K2R w - - 0 1'), { type: 'offri-patta' }, 'h1h2');
    assert.deepEqual(chooseMove(scacchi.view(s, 1), scacchi.legal(s, 1), { level }), { type: 'accetta-patta' }, level);
    // il Nero ha la donna in più: sta meglio e muove
    s = gioca(statoDaFen('3qk3/8/8/8/8/8/8/4K2R w - - 0 1'), { type: 'offri-patta' }, 'h1h2');
    assert.equal(chooseMove(scacchi.view(s, 1), scacchi.legal(s, 1), { level, rnd: () => 0.99 }).type, 'muovi', level);
    // 50 mosse: la chiede chi sta peggio, non chi sta meglio
    s = statoDaFen('4k3/8/8/8/8/8/8/Q3K2R b - - 100 80');
    assert.equal(scacchi.view(s, 1).patta, '50-mosse');
    assert.deepEqual(chooseMove(scacchi.view(s, 1), scacchi.legal(s, 1), { level }), { type: 'patta' }, level);
    s = statoDaFen('4k3/8/8/8/8/8/8/Q3K2R w - - 100 80');
    assert.equal(chooseMove(scacchi.view(s, 0), scacchi.legal(s, 0), { level, rnd: () => 0.99 }).type, 'muovi', level);
  }
});

test('scacchi: il computer «bravo» sceglie in meno di 300 ms in una posizione di mediogioco', () => {
  const posizioni = [KIWIPETE, 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P1B2/2PBPN2/PP1N1PPP/R2Q1RK1 w - - 0 9', 'r2q1rk1/1b1nbppp/p2ppn2/1p6/3NPP2/1BN1B3/PPP1Q1PP/R4RK1 b - - 0 12'];
  // un giro per scaldare, poi si misura
  for (const fen of posizioni){ const s = statoDaFen(fen); chooseMove(scacchi.view(s, s.turn), scacchi.legal(s, s.turn), { level: 'bravo' }); }
  let peggiore = 0;
  for (const fen of posizioni){
    const s = statoDaFen(fen);
    const v = scacchi.view(s, s.turn), legal = scacchi.legal(s, s.turn);
    const t0 = performance.now();
    const a = chooseMove(v, legal, { level: 'bravo' });
    const ms = performance.now() - t0;
    peggiore = Math.max(peggiore, ms);
    assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(a)));
    assert.equal(valutaMosse(v, { level: 'bravo' }).length, legal.filter((x) => x.type === 'muovi').length);
  }
  assert.ok(peggiore < 300, `la mossa più lenta: ${peggiore.toFixed(0)} ms`);
});

test('scacchi: il computer «bravo» dà matto con donna e re contro il re solo prima delle 50 mosse (audit del 18/12/2026)', () => {
  // Nelle partite simulate il «bravo» con una donna in più arrivava alle 50 mosse senza dare matto (una partita su sei
  // tra due «bravo»). Un campione dà questo matto in meno di 10 mosse. Il re solo lo muove anche lui il «bravo».
  const posizioni = ['8/8/8/4k3/6q1/8/7K/8 b - - 0 1', '8/8/8/4K3/8/8/5Q2/2k5 w - - 0 1', '5K2/1q6/8/8/4k3/8/8/8 b - - 0 1',
    '8/8/8/3k4/8/8/8/4K2Q w - - 0 1'];
  for (const fen of posizioni) for (const seme of [1, 2, 3]){
    let s = statoDaFen(fen), r = seme;
    const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    while (s.phase !== 'over' && s.mezze < 100){
      const pezzi = scacchi.legal(s, s.turn).filter((a) => a.type === 'muovi');
      s = scacchi.apply(s, s.turn, chooseMove(scacchi.view(s, s.turn), pezzi, { level: 'bravo', rnd }));
    }
    assert.equal(s.esito?.motivo, 'matto', `${fen} (seme ${seme}): ${s.esito?.motivo || 'nessun matto'} dopo ${s.mosse.length} mezze mosse`);
  }
});

test('scacchi: 200 partite intere computer contro computer finiscono sempre con un risultato coerente; replay le rifà uguali', () => {
  const LIVELLI = ['facile', 'normale', 'bravo'];
  const TETTO = 1500;                                       // mosse (mezze mosse) al più
  const motivi = {};
  let piuLunga = 0, richieste = 0;
  for (let k = 0; k < 200; k++){
    const seed = seedOf(k + 11);
    const rnd = createRng(seedOf(k + 500)).next;
    // il «bravo» è più lento: gioca una partita su dieci (contro tutti i livelli a turno), le altre sono tra facile e normale
    const livelli = k % 10 === 0 ? ['bravo', LIVELLI[(k / 10) % 3]] : [LIVELLI[k % 2], LIVELLI[(k >> 1) % 2]];
    if (k % 20 === 10) livelli.reverse();
    const m = createMatch(scacchi, { seats: 2, seed });
    let n = 0;
    while (!m.status().over){
      assert.ok(n++ < TETTO, `partita ${k}: troppe mosse`);
      const posto = m.status().turn;
      const legal = m.legal(posto);
      assert.ok(legal.length > 0);
      assert.deepEqual(m.legal(1 - posto), []);
      const a = chooseMove(m.view(posto), legal, { level: livelli[posto], rnd });
      m.act(posto, a);
    }
    piuLunga = Math.max(piuLunga, n);
    const st = m.status(), s = m.state(), r = st.result;
    assert.equal(st.turn, null);
    assert.equal(r.motivo, s.esito.motivo);
    motivi[r.motivo] = (motivi[r.motivo] || 0) + 1;
    assert.equal(r.points[0] + r.points[1], 1);
    if (r.draw){
      assert.deepEqual(r.winners, []); assert.deepEqual(r.points, [0.5, 0.5]); assert.equal(s.esito.vince, null);
      assert.ok(['stallo', 'materiale', 'ripetizione', '50-mosse'].includes(r.motivo), r.motivo);
      if (s.esito.richiesta != null) richieste++;
    } else {
      assert.equal(r.motivo, 'matto', 'il computer non abbandona');
      assert.deepEqual(r.winners, [s.esito.vince]); assert.equal(r.points[s.esito.vince], 1);
      assert.equal(s.esito.vince, s.last.posto, 'vince chi ha dato matto');
      assert.ok(s.mosse.at(-1).endsWith('#'));
    }
    // i conti tornano: due re, mai più di 16 pezzi a testa, i presi sono quelli che mancano
    const sulla = s.scacchiera.filter(Boolean);
    assert.equal(sulla.filter((x) => x === 'BR').length, 1); assert.equal(sulla.filter((x) => x === 'NR').length, 1);
    assert.equal(sulla.filter((x) => x[0] === 'N').length + s.presi.B.length, 16);
    assert.equal(sulla.filter((x) => x[0] === 'B').length + s.presi.N.length, 16);
    assert.ok(!s.presi.B.includes('NR') && !s.presi.N.includes('BR'), 'il re non si prende mai');
    const altre = m.log().filter(([, a]) => a.type !== 'muovi').map(([, a]) => a.type);
    assert.equal(s.mosse.length, m.log().length - altre.length);
    assert.ok(altre.every((x) => x === 'patta') && altre.length <= 1, 'il computer non offre e non abbandona; al più chiede la patta');
    if (altre.length) assert.ok(s.esito.richiesta === 0 || s.esito.richiesta === 1);
    assert.deepEqual(m.view(0), m.view(1)); assert.deepEqual(m.view(0), m.view(null));
    if (k % 4 === 0){
      const r2 = replay(scacchi, { seats: 2, options: {}, seed, log: m.log() });
      assert.deepEqual(r2.state(), m.state());
      assert.deepEqual(r2.status(), st);
    }
  }
  assert.ok(motivi.matto > 0, JSON.stringify(motivi));
  console.log(`  scacchi: 200 partite, la più lunga ${piuLunga} mezze mosse, esiti ${JSON.stringify(motivi)}, patte chieste ${richieste}`);
});

// ---------- regia del tavolo (13 §5): il momento, lo scacco, le mosse rare, la TV ----------
const { default: ui, mossaAParole, pezzoHTML } = await import('../../games/scacchi/ui.js');
const { esc } = await import('../../apps/hub/src/cards.js');
/** Lo stato come lo manda il tavolo a chi siede al posto seat (null: la TV). */
const uiState = (s, seat = null) => ({ table: { phase: 'partita', members: [{ id: 'g0', name: 'Anna', seat: 0 }, { id: 'g1', name: 'Bruno', seat: 1 }] },
  me: seat == null ? null : { seat }, view: scacchi.view(s, seat), legal: seat == null ? [] : scacchi.legal(s, seat), status: scacchi.status(s) });
/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Il riquadro di un giocatore (sk-chi) nel tavolo. */
const riquadro = (html, seat) => { const a = html.search(new RegExp(`<div class="sk-chi[^"]*" data-k="sk-chi-${seat}"`)); return html.slice(a, html.indexOf('</div>', a)); };
const testoDi = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('scacchi regia: il momento sulla TV; lo scacco: «Scacco!» al riquadro di chi è sotto scacco, una volta', () => {
  const s0 = scacchi.setup();
  assert.equal(testoDi(ui.moment(uiState(s0))), 'A Tocca ad Anna');
  const s = gioca(s0, 'e2e4', 'e7e5', 'd1h5', 'b8c6', 'h5f7');
  assert.equal(s.scacco, 'e8');
  assert.equal(s.phase, 'play', 'il re prende la donna: non è matto');
  assert.match(ui.moment(uiState(s)), /Tocca a Bruno<\/span><\/span> <small>è sotto scacco<\/small>$/);
  const tv = ui.table(uiState(s));
  assert.deepEqual(segni(riquadro(tv, 1)), [{ k: 'scena-scacchi-5-scacco', livello: '2', titolo: 'Scacco!', sotto: 'Bruno' }]);
  assert.deepEqual(segni(riquadro(tv, 0)), [], 'la presa normale non ha etichetta');
  assert.deepEqual(segni(ui.table(uiState(s, 1))), [{ k: 'scena-scacchi-5-scacco', livello: '2', titolo: 'Scacco!' }], 'sul telefono di Bruno senza nome');
  assert.equal(segni(ui.table(uiState(s, 0)))[0].sotto, 'Bruno');
  // il pezzo preso (il pedone in f7) svanisce una volta, sopra la donna che l'ha preso
  assert.match(tv, /data-k="sk-f7" role="img" aria-label="f7, donna bianca, sotto scacco|data-k="sk-f7" role="img" aria-label="f7, donna bianca">/);
  assert.match(tv, /<svg class="sk-p sk-b"[^>]*>[^]*?<\/svg><span class="anima-una sk-svanisce" data-anima="sk-preso-5" data-k="anima-sk-preso-5"><svg class="sk-p sk-n"/);
  assert.equal((tv.match(/sk-svanisce/g) || []).length, 1);
  // dopo la risposta niente più scacco
  const dopo = gioca(s, 'e8f7');
  assert.deepEqual(segni(ui.table(uiState(dopo))), []);
  assert.doesNotMatch(ui.moment(uiState(dopo)), /scacco/);
  // il matto: nessuna scena (c'è la fine) e il motivo grande nel risultato
  const matto = gioca(scacchi.setup(), 'f2f3', 'e7e5', 'g2g4', 'd8h4');
  assert.equal(matto.phase, 'over');
  assert.deepEqual(segni(ui.table(uiState(matto))), []);
  assert.equal(ui.moment(uiState(matto)), '');
  assert.match(ui.result(uiState(matto)), /<h2 class="fine-titolo">Vince Bruno<\/h2><p class="fine-nota sk-motivo">Scacco matto<\/p>/);
  const stallo = gioca(statoDaFen('7k/8/6K1/8/8/8/8/5Q2 w - - 0 1'), 'f1f7');
  assert.equal(stallo.phase, 'over');
  assert.deepEqual(segni(ui.table(uiState(stallo))), []);
  assert.match(ui.result(uiState(stallo)), /<p class="fine-nota sk-motivo">Stallo: chi deve muovere non ha mosse<\/p>/);
  // l'abbandono contro il solo re è patta (FIDE 5.1.2): il motivo dice perché
  const resa = gioca(statoDaFen('4k3/8/8/8/8/8/4P3/Q3K3 w - - 0 1'), { type: 'abbandona' });
  assert.match(ui.result(uiState(resa)), /<h2 class="fine-titolo">Patta<\/h2><p class="fine-nota sk-motivo">Chi ha abbandonato pareggia: l’avversario ha solo il re e non può dare scacco matto<\/p>/);
  assert.match(ui.result(uiState(gioca(scacchi.setup(), { type: 'abbandona' }))), /<p class="fine-nota sk-motivo">L’avversario ha abbandonato<\/p>/);
});

test('scacchi regia: le mosse rare sono etichette al riquadro di chi le fa: arrocco, promozione, presa al varco', () => {
  const corto = gioca(statoDaFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'e1g1');
  assert.deepEqual(segni(riquadro(ui.table(uiState(corto)), 0)), [{ k: 'scena-scacchi-1-mossa', livello: '2', titolo: 'Arrocco', sotto: 'Anna' }]);
  const lungo = gioca(corto, 'e8c8');
  assert.deepEqual(segni(ui.table(uiState(lungo))), [{ k: 'scena-scacchi-2-mossa', livello: '2', titolo: 'Arrocco', sotto: 'Bruno' }], 'l’arrocco senza disegno');
  assert.deepEqual(segni(ui.table(uiState(lungo, 1))), [{ k: 'scena-scacchi-2-mossa', livello: '2', titolo: 'Arrocco' }]);
  const promo = gioca(statoDaFen('8/P7/8/8/8/8/7k/4K3 w - - 0 1'), 'a7a8D');
  assert.equal(promo.scacco, null);
  // la promozione porta il disegno del pezzo nuovo, del colore di chi ha mosso
  assert.deepEqual(segni(ui.table(uiState(promo))), [{ k: 'scena-scacchi-1-mossa', livello: '2', titolo: 'Promozione a donna', sotto: 'Anna', disegno: esc(pezzoHTML('BD')) }]);
  assert.match(pezzoHTML('BD'), /^<svg class="sk-p sk-b" viewBox="0 0 24 24" aria-hidden="true"><circle/);
  // i pezzi sulla scacchiera sono da non coprire per le scene (la scena della promozione copriva un pedone in g2)
  const pezziTv = (ui.table(uiState(promo)).match(/<svg class="sk-p sk-[bn]" data-evita /g) || []).length;
  assert.equal(pezziTv, 3, 'donna, re bianco, re nero');
  const cavallo = gioca(statoDaFen('8/P7/8/8/8/7p/7k/4K3 w - - 0 1'), 'a7a8C');
  assert.equal(cavallo.phase, 'play');
  assert.deepEqual(segni(ui.table(uiState(cavallo)))[0], { k: 'scena-scacchi-1-mossa', livello: '2', titolo: 'Promozione a cavallo', sotto: 'Anna', disegno: esc(pezzoHTML('BC')) });
  // il Nero promuove: il pezzo nero
  const nero = gioca(statoDaFen('4k3/8/8/8/8/8/p7/4K3 b - - 0 1'), 'a2a1T');
  assert.equal(segni(ui.table(uiState(nero)))[0].disegno, esc(pezzoHTML('NT')));
  const varco = gioca(statoDaFen('k7/8/8/3pP3/8/8/8/4K3 w - d6 0 1'), 'e5d6');
  const tv = ui.table(uiState(varco));
  assert.deepEqual(segni(tv), [{ k: 'scena-scacchi-1-mossa', livello: '2', titolo: 'Presa al varco', sotto: 'Anna' }]);
  assert.match(tv, /data-k="sk-d5" role="img" aria-label="d5, vuota"><span class="anima-una sk-svanisce" data-anima="sk-preso-1"/, 'il pedone preso svanisce dove stava');
  // una mossa rara che dà scacco: le due etichette, ognuna al suo riquadro
  const conScacco = gioca(statoDaFen('8/P7/8/8/8/8/k7/4K3 w - - 0 1'), 'a7a8D');
  assert.deepEqual(segni(ui.table(uiState(conScacco))).map((x) => x.titolo).sort(), ['Promozione a donna', 'Scacco!']);
  assert.deepEqual(segni(riquadro(ui.table(uiState(conScacco)), 1)).map((x) => x.titolo), ['Scacco!']);
  // la mossa dopo: l'etichetta non c'è più
  assert.deepEqual(segni(ui.table(uiState(gioca(promo, 'h2h3')))), []);
});

test('scacchi regia: l’ultima mossa a parole (sulla TV) accanto alla notazione', () => {
  const casi = [
    [gioca(scacchi.setup(), 'g1f3'), 'Cavallo in f3', 'Cf3'],
    [gioca(scacchi.setup(), 'e2e4'), 'Pedone in e4', 'e4'],
    [gioca(scacchi.setup(), 'e2e4', 'e7e5', 'd1h5', 'b8c6', 'h5f7'), 'Donna in f7, prende il pedone', 'Dxf7+'],
    [gioca(statoDaFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'e1c1'), 'Arrocco lungo', '0-0-0'],
    [gioca(statoDaFen('k7/8/8/3pP3/8/8/8/4K3 w - d6 0 1'), 'e5d6'), 'Pedone in d6, presa al varco', 'exd6'],
    [gioca(statoDaFen('1r6/P7/8/8/8/8/7k/4K3 w - - 0 1'), 'a7b8T'), 'Pedone in b8, prende la torre e diventa torre', 'axb8=T'],
    [gioca(statoDaFen('k7/p7/8/8/8/8/P7/4K1B1 w - - 0 1'), 'g1c5'), 'Alfiere in c5', 'Ac5'],
  ];
  for (const [s, parole, scritta] of casi){
    assert.equal(mossaAParole(s.last), parole);
    assert.equal(s.last.scritta, scritta);
    const r = riquadro(ui.table(uiState(s)), s.last.posto);
    // «Pedone in e4» con «e4»: la notazione ripete la casa, sulla TV si nasconde (sk-ovvia)
    const ovvia = parole.endsWith(` ${scritta}`) ? ' sk-ovvia' : '';
    assert.ok(r.includes(`<span class="sk-mossa${ovvia}" role="img" aria-label="Ultima mossa: ${parole}, ${scritta}"><span class="sk-parole">${parole}</span><span class="sk-scritta">${scritta}</span></span>`), parole);
  }
  assert.equal(mossaAParole({ pezzo: 'NA', a: 'c3', presa: 'BC' }), 'Alfiere in c3, prende il cavallo');
  assert.equal(mossaAParole({ pezzo: 'BT', a: 'a8', presa: 'NA' }), 'Torre in a8, prende l’alfiere');
  assert.equal(mossaAParole(null), '');
  // l'offerta di patta: sul riquadro di chi la fa (sul telefono prende il posto dell'ultima mossa, style.css)
  const offerta = { ...gioca(scacchi.setup(), 'e2e4'), offerta: 0 };
  assert.match(riquadro(ui.table(uiState(offerta)), 0), /<div class="sk-chi con-offerta" data-k="sk-chi-0">[^]*<span class="stato-etichetta tono-attenzione targhetta sk-offre"><span>Propone la patta<\/span><\/span><span class="sk-mossa[ "]/);
});

test('scacchi regia: il CSS della TV mette i giocatori ai lati, il turno con l’oro degli altri giochi, il pezzo preso svanisce solo con opacity', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../../games/scacchi/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.tv-tavolo \.sk \{ --sk-lato: min\(76vh, 46vw\); flex-direction: row;/);
  assert.match(css, /\.tv-tavolo \.sk-chi\.turno \{ box-shadow: inset 0 0 0 \.28vw var\(--oro-400\), 0 0 1\.6vw \.2vw rgba\(242, 179, 61, \.38\); \}/);
  assert.match(css, /\.sk-chi\.turno \.pedina\.avatar \{ box-shadow: 0 0 0 3px var\(--oro-400\)/);
  assert.match(css, /\.tv-tavolo \.sk-presi \.sk-p \{ width: 2em; height: 2em;/);
  assert.match(css, /@keyframes sk-svanisce \{ from \{ opacity: 1; \} to \{ opacity: 0; \} \}/);
  const piatto = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{([^{}]*\{[^}]*\})*[^}]*\}/g, '').replace(/@media[^{]*\{/g, '');
  assert.doesNotMatch(piatto, /:has\(|color-mix\(|\binfinite\b|\{[^}]*\{/);
});
