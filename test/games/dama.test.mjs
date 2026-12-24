import test from 'node:test';
import assert from 'node:assert/strict';
import dama, { mosse, esegui, inizio, coloreDi } from '../../games/dama/rules.js';
import { chooseMove } from '../../games/dama/bot.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
/** Una damiera fatta a mano: { 'r,c': pezzo }. */
const damiera = (pezzi) => { const b = Array(64).fill(null); for (const [k, p] of Object.entries(pezzi)){ const [r, c] = k.split(',').map(Number); assert.equal((r + c) % 2, 1, `${k} è una casella scura`); b[r * 8 + c] = p; } return b; };
const i = (r, c) => r * 8 + c;
const stato = (board, turn = 0) => ({ ...dama.setup(), board, turn, viste: {} });
const paths = (ms) => ms.map((m) => m.path.join('-')).sort();

test('dama: 12 pedine a testa sulle caselle scure, la casella in basso a destra di ognuno è scura, muove il Bianco', () => {
  const s = dama.setup();
  assert.equal(s.board.filter((p) => p === 'b').length, 12);
  assert.equal(s.board.filter((p) => p === 'n').length, 12);
  s.board.forEach((p, k) => { if (p) assert.equal((Math.floor(k / 8) + k % 8) % 2, 1); });
  assert.equal(s.board[i(0, 7)], 'b', 'in basso a destra del Bianco');
  assert.equal(s.board[i(7, 0)], 'n', 'in basso a destra del Nero');
  assert.equal(s.turn, 0);
  assert.equal(mosse(s.board, 0).length, 7, 'sette mosse d’apertura');
  assert.deepEqual(dama.legal(s, 1), []);
});

test('dama: la pedina muove solo in avanti, la dama di una casella in tutte le direzioni', () => {
  assert.deepEqual(paths(mosse(damiera({ '3,2': 'b', '7,0': 'n' }), 0)), [`${i(3, 2)}-${i(4, 1)}`, `${i(3, 2)}-${i(4, 3)}`].sort());
  assert.deepEqual(paths(mosse(damiera({ '3,2': 'n', '0,1': 'b' }), 1)), [`${i(3, 2)}-${i(2, 1)}`, `${i(3, 2)}-${i(2, 3)}`].sort());
  const d = mosse(damiera({ '3,2': 'B', '7,0': 'n' }), 0);
  assert.equal(d.length, 4);
  assert.ok(d.every((m) => Math.abs(Math.floor(m.path[1] / 8) - 3) === 1), 'una sola casella: non è volante');
});

test('dama: la presa è obbligatoria; la pedina prende solo in avanti e non prende la dama', () => {
  const b = damiera({ '2,1': 'b', '3,2': 'n', '0,7': 'b', '7,0': 'n' });
  assert.deepEqual(paths(mosse(b, 0)), [`${i(2, 1)}-${i(4, 3)}`], 'solo la presa');
  const s = stato(b);
  assert.throws(() => dama.apply(s, 0, { type: 'muovi', path: [i(0, 7), i(1, 6)] }), (e) => e instanceof RuleError && e.code === 'presa-obbligatoria');
  const dopo = dama.apply(s, 0, { type: 'muovi', path: [i(2, 1), i(4, 3)] });
  assert.equal(dopo.board[i(3, 2)], null);
  assert.equal(dopo.presi[0], 1);
  assert.equal(s.board[i(3, 2)], 'n', 'lo stato dato non cambia');
  // indietro no
  assert.ok(mosse(damiera({ '4,3': 'b', '3,2': 'n', '7,0': 'n' }), 0).every((m) => !m.presi.length));
  // la dama no
  assert.ok(mosse(damiera({ '2,1': 'b', '3,2': 'N' }), 0).every((m) => !m.presi.length));
  // la dama prende anche indietro, e prende la dama
  assert.deepEqual(paths(mosse(damiera({ '4,3': 'B', '3,2': 'N' }), 0)), [`${i(4, 3)}-${i(2, 1)}`]);
});

test('dama: gerarchia delle prese: più pezzi, poi con la dama, poi più dame, poi la dama incontrata prima', () => {
  // 1. più pezzi: una pedina può prenderne due, un'altra uno
  const b1 = damiera({ '0,1': 'b', '1,2': 'n', '3,4': 'n', '4,1': 'b', '5,2': 'n' });
  assert.deepEqual(paths(mosse(b1, 0)), [`${i(0, 1)}-${i(2, 3)}-${i(4, 5)}`]);
  // 2. a parità con la dama
  const b2 = damiera({ '2,1': 'b', '3,2': 'n', '2,5': 'B', '3,6': 'n' });
  assert.deepEqual(paths(mosse(b2, 0)), [`${i(2, 5)}-${i(4, 7)}`]);
  // 3. a parità più dame
  const b3 = damiera({ '2,1': 'B', '3,2': 'n', '2,5': 'B', '3,6': 'N' });
  assert.deepEqual(paths(mosse(b3, 0)), [`${i(2, 5)}-${i(4, 7)}`]);
  // 4. a parità la dama incontrata prima: due prese da due pezzi, una dama e una pedina in ordine diverso
  const b4 = damiera({ '0,1': 'B', '1,2': 'N', '3,4': 'n', '0,5': 'B', '1,6': 'n', '3,6': 'N' });
  const m4 = mosse(b4, 0);
  assert.ok(m4.length >= 1);
  assert.ok(m4.every((m) => m.path[0] === i(0, 1)), 'quella che incontra subito la dama');
  // la presa lunga toglie tutti i pezzi e lo stesso pezzo non si salta due volte
  const r = esegui(b1, mosse(b1, 0)[0]);
  assert.equal(r.board.filter((p) => p === 'n').length, 1);
});

test('dama: la pedina in fondo diventa dama; chi non ha pezzi o non può muovere perde', () => {
  let s = stato(damiera({ '6,1': 'b', '0,1': 'n', '5,6': 'n' }));
  s = dama.apply(s, 0, { type: 'muovi', path: [i(6, 1), i(7, 0)] });
  assert.equal(s.board[i(7, 0)], 'B');
  assert.equal(s.last.dama, true);
  // ultimo pezzo preso
  let f = stato(damiera({ '2,1': 'b', '3,2': 'n' }));
  f = dama.apply(f, 0, { type: 'muovi', path: [i(2, 1), i(4, 3)] });
  assert.deepEqual(dama.status(f).result, { points: [1, 0], winners: [0], draw: false, motivo: 'pezzi' });
  // bloccato: il nero in (7,0) con davanti (6,1) bianca e (5,2) bianca non può muovere né prendere
  let k = stato(damiera({ '7,0': 'n', '5,0': 'b', '5,2': 'b' }));
  k = dama.apply(k, 0, { type: 'muovi', path: [i(5, 0), i(6, 1)] });
  assert.equal(dama.status(k).result.motivo, 'blocco');
  assert.deepEqual(dama.status(k).result.winners, [0]);
});

test('dama: patta d’accordo (FID 2.1.19: al massimo sei pezzi a testa, con la propria mossa, chi gioca rifiuta), per ripetizione e dopo 40 mosse a testa di sole dame; abbandono', () => {
  // all'inizio (12 pezzi a testa) la patta non si propone
  assert.ok(!dama.legal(dama.setup(), 0).some((a) => a.type === 'offri-patta'));
  assert.throws(() => dama.apply(dama.setup(), 0, { type: 'offri-patta' }), /al massimo 6 pezzi/);
  // sei pezzi a testa: il Bianco propone e muove; il Nero può accettare solo dopo la mossa, al suo turno
  const sei = { '0,1': 'b', '0,3': 'b', '0,5': 'b', '0,7': 'b', '1,0': 'b', '1,2': 'b',
    '7,0': 'n', '7,2': 'n', '7,4': 'n', '7,6': 'n', '6,7': 'n', '6,5': 'n' };
  let s = stato(damiera(sei));
  assert.ok(dama.legal(s, 0).some((a) => a.type === 'offri-patta'));
  s = dama.apply(s, 0, { type: 'offri-patta' });
  assert.equal(s.offerta, 0);
  assert.deepEqual(dama.legal(s, 1), [], 'prima della mossa del Bianco il Nero non risponde');
  assert.ok(!dama.legal(s, 0).some((a) => a.type === 'offri-patta' || a.type === 'accetta-patta'));
  s = dama.apply(s, 0, dama.legal(s, 0).find((a) => a.type === 'muovi'));
  assert.ok(dama.legal(s, 1).some((a) => a.type === 'accetta-patta'));
  const p = dama.apply(s, 1, { type: 'accetta-patta' });
  assert.deepEqual(dama.status(p).result, { points: [0, 0], winners: [0, 1], draw: true, motivo: 'accordo' });
  // chi continua a giocare rifiuta; dopo il rifiuto il Bianco non ripropone finché non l'ha proposta il Nero
  let q = dama.apply(s, 1, dama.legal(s, 1).find((a) => a.type === 'muovi'));
  assert.equal(q.offerta, null);
  assert.deepEqual(q.rifiutata, [true, false]);
  assert.ok(!dama.legal(q, 0).some((a) => a.type === 'offri-patta'));
  assert.throws(() => dama.apply(q, 0, { type: 'offri-patta' }), /dopo che l’ha fatto l’avversario/);
  q = dama.apply(q, 0, dama.legal(q, 0).find((a) => a.type === 'muovi'));
  q = dama.apply(q, 1, { type: 'offri-patta' });
  assert.deepEqual(q.rifiutata, [false, false], 'la proposta del Nero rimette in gioco quella del Bianco');
  q = dama.apply(q, 1, dama.legal(q, 1).find((a) => a.type === 'muovi'));
  q = dama.apply(q, 0, dama.legal(q, 0).find((a) => a.type === 'muovi'));
  assert.deepEqual(q.rifiutata, [false, true]);
  assert.ok(dama.legal(q, 1).every((a) => a.type !== 'offri-patta'));
  q = dama.apply(q, 1, dama.legal(q, 1).find((a) => a.type === 'muovi'));
  assert.ok(dama.legal(q, 0).some((a) => a.type === 'offri-patta'));
  assert.equal(dama.status(dama.apply(dama.setup(), 0, { type: 'abbandona' })).result.winners[0], 1);
  // ripetizione: due dame lontane che vanno avanti e indietro
  let r = stato(damiera({ '0,1': 'B', '7,6': 'N' }));
  const giro = [[0, i(0, 1), i(1, 0)], [1, i(7, 6), i(6, 7)], [0, i(1, 0), i(0, 1)], [1, i(6, 7), i(7, 6)]];
  for (let n = 0; n < 12 && r.phase === 'play'; n++){ const [seat, da, a] = giro[n % 4]; r = dama.apply(r, seat, { type: 'muovi', path: [da, a] }); }
  assert.equal(dama.status(r).result.motivo, 'ripetizione');
  assert.equal(dama.status(r).result.draw, true);
  // 40 mosse: il contatore
  const z = { ...stato(damiera({ '0,1': 'B', '7,6': 'N' })), quiete: 79 };
  assert.equal(dama.status(dama.apply(z, 0, { type: 'muovi', path: [i(0, 1), i(1, 2)] })).result.motivo, '40-mosse');
});

test('dama: la vista è la stessa per tutti e apply accetta solo le mosse di legal', () => {
  const s = dama.setup();
  assert.deepEqual(dama.view(s, 0), dama.view(s, null));
  assert.throws(() => dama.apply(s, 1, dama.legal(s, 0)[0]), RuleError);
  assert.throws(() => dama.apply(s, 0, { type: 'muovi', path: [i(2, 1), i(4, 3)] }), RuleError);
  assert.throws(() => dama.apply(s, 0, { type: 'vola' }), RuleError);
});

test('dama: 150 partite intere fra computer finiscono sempre, il conto dei pezzi torna e il rigioco è uguale', () => {
  const livelli = ['facile', 'normale', 'bravo'];
  const motivi = {};
  for (let k = 0; k < 150; k++){
    const a = livelli[k % 3], b = livelli[(k + (k % 2 ? 1 : 0)) % 3];
    const profondo = k % 15 === 0;                  // poche partite con «bravo» pieno: il resto più svelto
    const m = createMatch(dama, { seats: 2, seed: seedOf(k + 1) });
    let rnd = k + 1; const caso = () => { rnd = (rnd * 1103515245 + 12345) % 2147483648; return rnd / 2147483648; };
    let n = 0;
    while (!m.status().over){
      assert.ok(++n < 700, `partita ${k} senza fine`);
      const seat = m.status().turn, legal = m.legal(seat), v = m.view(seat);
      const mossa = chooseMove(v, legal, { level: profondo ? (seat ? b : a) : (seat ? 'facile' : (a === 'bravo' ? 'normale' : a)), rnd: caso });
      assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(mossa)), 'il computer sceglie una mossa valida');
      m.act(seat, mossa);
      const w = m.view(null);
      assert.equal(w.pezzi[0] + w.presi[1], 12);
      assert.equal(w.pezzi[1] + w.presi[0], 12);
    }
    const r = m.status().result;
    motivi[r.motivo] = (motivi[r.motivo] || 0) + 1;
    assert.equal(r.draw, r.winners.length === 2);
    assert.deepEqual(replay(dama, { seats: 2, options: {}, seed: seedOf(k + 1), log: m.log() }).state(), m.state());
  }
  assert.ok(motivi.pezzi || motivi.blocco, JSON.stringify(motivi));
});

test('dama: il computer «bravo» risponde in fretta e prende quando può vincere un pezzo', () => {
  const s = dama.setup();
  const t0 = Date.now();
  const m = chooseMove(dama.view(s, 0), dama.legal(s, 0), { level: 'bravo' });
  assert.ok(Date.now() - t0 < 1500, `troppo lento: ${Date.now() - t0} ms`);
  assert.equal(m.type, 'muovi');
  assert.equal(coloreDi(s.board[m.path[0]]), 0);
  assert.deepEqual(inizio(), s.board);
});

test('dama: il computer avanti non ripete la stessa posizione per la terza volta (audit del 18/12/2026)', () => {
  // Due dame bianche contro una dama nera. Senza sapere delle posizioni già viste il computer «normale» sceglieva solo
  // 4,3 → 5,2; qui quella posizione è già comparsa due volte, e la terza chiuderebbe la partita in patta (FID 1.1.10).
  const board = damiera({ '3,2': 'B', '4,3': 'B', '7,0': 'N' });
  const dopo = esegui(board, mosse(board, 0).find((m) => m.path.join() === `${i(4, 3)},${i(5, 2)}`)).board;
  const k = `1${dopo.map((p) => p || '.').join('')}`;
  const s = { ...stato(board), quiete: 10, viste: { [`0${board.map((p) => p || '.').join('')}`]: 1, [k]: 2 } };
  // la vista dice quali posizioni possono tornare (pubbliche: le vede anche la TV), non quelle che non tornano più
  const altra = `0${damiera({ '2,1': 'b', '3,2': 'B', '4,3': 'B', '7,0': 'N' }).map((p) => p || '.').join('')}`;
  const v = dama.view({ ...s, viste: { ...s.viste, [altra]: 2 } }, 0);
  assert.equal(v.viste[k], 2);
  assert.equal(v.viste[altra], undefined);
  for (const x of [0, 0.5, 0.999]){
    const m = chooseMove(dama.view(s, 0), dama.legal(s, 0), { level: 'normale', rnd: () => x });
    assert.equal(m.type, 'muovi');
    assert.notEqual(m.path.join(), `${i(4, 3)},${i(5, 2)}`, 'la mossa che ripete la posizione per la terza volta');
  }
});

// ---------- regia del tavolo (13 §5): il momento, le prese, la dama, la TV ----------
const { default: ui, titoloPresa, pezzoHTML } = await import('../../games/dama/ui.js');
/** Lo stato come lo manda il tavolo a chi siede al posto seat (null: la TV). */
const uiState = (s, seat = null) => ({ table: { phase: 'partita', members: [{ id: 'g0', name: 'Anna', seat: 0 }, { id: 'g1', name: 'Bruno', seat: 1 }] },
  me: seat == null ? null : { seat }, view: dama.view(s, seat), legal: seat == null ? [] : dama.legal(s, seat), status: dama.status(s) });
/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto, icona }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Il riquadro di un giocatore (dm-chi) nel tavolo. */
const riquadro = (html, seat) => { const a = html.search(new RegExp(`<div class="dm-chi[^"]*" data-k="dm-chi-${seat}"`)); return html.slice(a, html.indexOf('</div>', a)); };
const testo = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('dama regia: sulla TV il momento dice chi muove e, quando c’è una presa, che deve prendere', () => {
  const s = dama.setup();
  assert.equal(testo(ui.moment(uiState(s))), 'A Tocca ad Anna');
  assert.doesNotMatch(ui.moment(uiState(s)), /<small>/);
  const presa = stato(damiera({ '2,1': 'b', '3,2': 'n', '7,0': 'n' }));
  assert.equal(dama.view(presa, null).devePrendere, true);
  assert.match(ui.moment(uiState(presa)), /Tocca ad Anna<\/span><\/span> <small>deve prendere<\/small>$/);
  const nero = stato(damiera({ '2,1': 'n', '1,2': 'b', '5,6': 'b' }), 1);
  assert.match(ui.moment(uiState(nero)), /Tocca a Bruno<\/span><\/span> <small>deve prendere<\/small>$/);
  assert.equal(ui.moment(uiState(dama.apply(s, 0, { type: 'abbandona' }))), '', 'a partita finita niente');
});

test('dama regia: i pezzi presi svaniscono una volta nella loro casella; la presa di due o più pezzi è un’etichetta al riquadro di chi muove', () => {
  assert.deepEqual([2, 3, 4, 5].map(titoloPresa), ['Presa doppia', 'Presa tripla', 'Presa di 4', 'Presa di 5']);
  // una presa sola: il disco che svanisce, nessuna etichetta
  const una = dama.apply(stato(damiera({ '2,1': 'b', '3,2': 'n', '7,0': 'n' })), 0, { type: 'muovi', path: [i(2, 1), i(4, 3)] });
  const tv1 = ui.table(uiState(una));
  assert.deepEqual(segni(tv1), []);
  assert.equal((tv1.match(/class="anima-una dm-svanisce"/g) || []).length, 1);
  assert.match(tv1, new RegExp(`data-k="dm-${i(3, 2)}" role="img" aria-label="c4, vuota"><span class="anima-una dm-svanisce" data-anima="dm-preso-1-${i(3, 2)}" data-k="anima-dm-preso-1-${i(3, 2)}"><span class="dm-p dm-n"></span></span></span>`));
  // la presa doppia: due dischi che svaniscono e «Presa doppia» al riquadro di Anna, con il nome
  const b = damiera({ '0,1': 'b', '1,2': 'n', '3,4': 'n', '4,1': 'b', '5,2': 'n' });
  const due = dama.apply(stato(b), 0, { type: 'muovi', path: [i(0, 1), i(2, 3), i(4, 5)] });
  assert.equal(due.phase, 'play');
  const tv = ui.table(uiState(due));
  assert.equal((tv.match(/dm-svanisce/g) || []).length, 2);
  for (const k of [i(1, 2), i(3, 4)]) assert.ok(tv.includes(`data-anima="dm-preso-1-${k}"`), `casella ${k}`);
  assert.deepEqual(segni(riquadro(tv, 0)), [{ k: 'scena-dama-1', livello: '2', titolo: 'Presa doppia', sotto: 'Anna' }]);
  assert.equal(segni(tv).length, 1, 'nessun altro segno');
  assert.deepEqual(segni(ui.table(uiState(due, 0))), [{ k: 'scena-dama-1', livello: '2', titolo: 'Presa doppia' }], 'sul telefono di Anna senza nome');
  assert.equal(segni(ui.table(uiState(due, 1)))[0].sotto, 'Anna');
  // la mossa dopo (il Nero prende a sua volta una pedina): i dischi e l'etichetta della presa di prima non ci sono più
  const dopo = dama.apply(due, 1, dama.legal(due, 1).find((a) => a.type === 'muovi'));
  assert.doesNotMatch(ui.table(uiState(dopo)), /dm-preso-1-|scena-dama-1"/);
  assert.equal((ui.table(uiState(dopo)).match(/dm-svanisce/g) || []).length, 1, 'solo il disco preso adesso');
  // la presa di 4 con la dama (in tondo), e la partita va avanti
  const quattro = stato(damiera({ '2,1': 'B', '3,2': 'n', '5,4': 'n', '5,6': 'n', '3,6': 'n', '7,0': 'n' }));
  assert.deepEqual(paths(mosse(quattro.board, 0)), [[i(2, 1), i(4, 3), i(6, 5), i(4, 7), i(2, 5)].join('-')]);
  const q = dama.apply(quattro, 0, dama.legal(quattro, 0)[0]);
  assert.deepEqual(segni(ui.table(uiState(q))).map((x) => x.titolo), ['Presa di 4']);
  // presa che chiude la partita: nessuna scena (c'è il pannello della fine)
  const fine = dama.apply(stato(damiera({ '0,1': 'b', '1,2': 'n', '3,4': 'n' })), 0, { type: 'muovi', path: [i(0, 1), i(2, 3), i(4, 5)] });
  assert.equal(fine.phase, 'over');
  assert.deepEqual(segni(ui.table(uiState(fine))), []);
});

test('dama regia: «Dama!» con la pedina coronata (icona dama) al riquadro di chi è arrivato in fondo, una volta', () => {
  const s = dama.apply(stato(damiera({ '6,1': 'b', '0,1': 'n', '5,6': 'n' })), 0, { type: 'muovi', path: [i(6, 1), i(7, 0)] });
  const tv = ui.table(uiState(s));
  assert.deepEqual(segni(riquadro(tv, 0)), [{ k: 'scena-dama-1-dama', livello: '2', titolo: 'Dama!', sotto: 'Anna', icona: 'dama' }]);
  assert.deepEqual(segni(riquadro(tv, 1)), []);
  // il Nero: al riquadro di Bruno
  const n = dama.apply(stato(damiera({ '1,2': 'n', '7,0': 'b', '5,6': 'b' }), 1), 1, { type: 'muovi', path: [i(1, 2), i(0, 1)] });
  assert.deepEqual(segni(riquadro(ui.table(uiState(n)), 1)).map((x) => [x.titolo, x.sotto]), [['Dama!', 'Bruno']]);
  // una mossa normale: nessun segno
  assert.deepEqual(segni(ui.table(uiState(dama.apply(dama.setup(), 0, dama.legal(dama.setup(), 0)[0])))), []);
});

test('dama: si contano le dame prese; la dama presa svanisce con la corona e va in fila con la corona', () => {
  // il Bianco con la dama prende una dama nera e poi una pedina nera
  const b = damiera({ '2,1': 'B', '3,2': 'N', '5,4': 'n', '7,0': 'n' });
  const s = dama.apply(stato(b), 0, dama.legal(stato(b), 0).find((a) => a.type === 'muovi'));
  assert.deepEqual(s.last.presi, [i(3, 2), i(5, 4)]);
  assert.deepEqual(s.last.presiDama, [true, false]);
  assert.deepEqual(s.presi, [2, 0]);
  assert.deepEqual(s.presiDame, [1, 0]);
  assert.deepEqual(dama.view(s).presiDame, [1, 0]);
  const tv = ui.table(uiState(s));
  // i pezzi sulla damiera sono da non coprire per le scene (quello che svanisce no: è già preso)
  assert.equal((tv.match(/class="dm-p [^"]*" data-evita>/g) || []).length, s.board.filter(Boolean).length);
  assert.ok(tv.includes(`data-anima="dm-preso-1-${i(3, 2)}" data-k="anima-dm-preso-1-${i(3, 2)}">${pezzoHTML('N')}</span>`), 'la dama svanisce con la corona');
  assert.ok(tv.includes(`data-anima="dm-preso-1-${i(5, 4)}" data-k="anima-dm-preso-1-${i(5, 4)}">${pezzoHTML('n')}</span>`), 'la pedina senza');
  assert.ok(riquadro(tv, 0).includes(`${pezzoHTML('N', ' dm-preso')}${pezzoHTML('n', ' dm-preso')}</span>`));
  // una partita salvata prima del conto delle dame: si va avanti, le prese di prima contano come pedine
  const vecchia = stato(damiera({ '2,1': 'b', '3,2': 'n', '7,0': 'n' }));
  delete vecchia.presiDame; vecchia.presi = [2, 0];
  assert.deepEqual(dama.view(vecchia).presiDame, [0, 0]);
  const dopo = dama.apply(vecchia, 0, { type: 'muovi', path: [i(2, 1), i(4, 3)] });
  assert.deepEqual([dopo.presi, dopo.presiDame], [[3, 0], [0, 0]]);
  assert.match(ui.table(uiState(dopo)), new RegExp(`<span class="dm-presi" aria-hidden="true">${'<span class="dm-p dm-n dm-preso"></span>'.repeat(3)}</span>`));
});

test('dama regia: i riquadri dei giocatori: i pezzi presi come dischi dell’altro colore, «Propone la patta», il turno', () => {
  const s = { ...dama.setup(), presi: [3, 1], presiDame: [1, 0], offerta: 1, turn: 0 };
  const tv = ui.table(uiState(s));
  assert.match(riquadro(tv, 0), /<div class="dm-chi turno" data-k="dm-chi-0">/);
  // prima la dama presa (con la corona), poi le pedine
  assert.ok(riquadro(tv, 0).includes(`<span class="dm-presi" aria-hidden="true">${pezzoHTML('N', ' dm-preso')}${'<span class="dm-p dm-n dm-preso"></span>'.repeat(2)}</span>`));
  assert.match(pezzoHTML('N', ' dm-preso'), /^<span class="dm-p dm-n dm-dama dm-preso"><svg class="dm-corona"/);
  assert.match(riquadro(tv, 1), new RegExp(`<span class="dm-presi" aria-hidden="true"><span class="dm-p dm-b dm-preso"></span></span>`));
  assert.match(riquadro(tv, 1), /<span class="stato-etichetta tono-attenzione targhetta dm-offre"><span>Propone la patta<\/span><\/span>/);
  assert.doesNotMatch(riquadro(tv, 0), /Propone la patta/);
  assert.doesNotMatch(ui.table(uiState(dama.setup())), /dm-presi/, 'senza pezzi presi niente fila');
  // sulla TV il Bianco in basso: prima il riquadro del Nero, poi la damiera, poi quello del Bianco (style.css li mette ai lati)
  assert.ok(tv.indexOf('dm-chi-1') < tv.indexOf('dm-damiera') && tv.indexOf('dm-damiera') < tv.indexOf('dm-chi-0'));
});

test('dama regia: il CSS della TV mette i giocatori ai lati, il turno con l’oro degli altri giochi, i dischi presi svaniscono solo con opacity', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../../games/dama/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.tv-tavolo \.dm \{ --dm-lato: min\(76vh, 46vw\); flex-direction: row;/);
  assert.match(css, /\.tv-tavolo \.dm-chi\.turno \{ box-shadow: inset 0 0 0 \.28vw var\(--oro-400\), 0 0 1\.6vw \.2vw rgba\(242, 179, 61, \.38\); \}/);
  assert.match(css, /\.dm-chi\.turno \.pedina\.avatar \{ box-shadow: 0 0 0 3px var\(--oro-400\)/);
  assert.match(css, /@keyframes dm-svanisce \{ from \{ opacity: 1; \} to \{ opacity: 0; \} \}/);
  // Chromium 94: niente :has, color-mix, annidamento; niente animazioni infinite
  const piatto = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{([^{}]*\{[^}]*\})*[^}]*\}/g, '').replace(/@media[^{]*\{/g, '');
  assert.doesNotMatch(piatto, /:has\(|color-mix\(|\binfinite\b|\{[^}]*\{/);
});
