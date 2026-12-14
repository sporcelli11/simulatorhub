import test from 'node:test';
import assert from 'node:assert/strict';
import traversone, { puntiSmazzata, scartiPer, terziDi, totaleSmazzata, ASSO_BASTONI } from '../../games/traversone/rules.js';
import { chooseMove } from '../../games/traversone/bot.js';
import ui from '../../games/traversone/ui.js';
import { createMatch, replay, validateGame, RuleError } from '../../packages/engine/src/match.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { deck40, rankOf } from '../../packages/engine/src/cards.js';
import { testoVisibile } from '../../apps/hub/src/frasi.js';

const seedOf = (k) => k.toString(16).padStart(32, '0');
const gioca = (card) => ({ type: 'gioca', card });

function playOut(m, pick = (legal) => legal[0], each = () => {}){
  let guard = 0;
  while (!m.status().over){
    const turn = m.status().turn;
    if (turn == null) m.act(0, { type: 'avanti' }); else m.act(turn, pick(m.legal(turn), turn));
    each(m);
    assert.ok(++guard < 60000, 'la partita non finisce');
  }
  return m.status().result;
}

/** Stato a mano: tre giocatori, a metà o alla fine di una smazzata. */
const state = (over = {}) => ({ n: 3, options: { punti: 31, fine: 'elimina', asso: 'undici' }, phase: 'play', dealer: 2, dealNo: 0,
  attivi: [true, true, true], totali: [0, 0, 0], rng: [1, 2, 3, 4], vincitori: null, hands: [[], [], []], won: [[], [], []],
  trick: [], lastTrick: null, summary: null, sola: null, ultima: null, scarti: [], leader: 0, turn: 0, ...over });

test('traversone: il gioco rispetta il contratto e ha le varianti con fonte', () => {
  validateGame(traversone);
  assert.deepEqual(traversone.players, { min: 3, max: 8 });
  assert.equal(traversone.options.punti.default, 31);
  assert.deepEqual(traversone.options.punti.values, [31, 21, 41, 100]);
  assert.deepEqual(traversone.options.fine.values, ['elimina', 'primo']);
  assert.deepEqual(traversone.options.asso.values, ['undici', 'uno']);
  for (const o of Object.values(traversone.options)) assert.ok(o.help.startsWith('Di solito'), o.label);
});

test('traversone: valori delle carte e totale della smazzata', () => {
  assert.equal(terziDi(ASSO_BASTONI), 33);
  assert.equal(terziDi(ASSO_BASTONI, 'uno'), 3);
  assert.equal(terziDi('D1'), 3);
  for (const c of ['D3', 'D2', 'D10', 'D9', 'D8']) assert.equal(terziDi(c), 1);
  for (const c of ['D7', 'D6', 'D5', 'D4']) assert.equal(terziDi(c), 0);
  const tutti = deck40().reduce((t, c) => t + terziDi(c), 0);
  assert.equal(Math.floor(tutti / 3), 20, '20 e due terzi');
  assert.equal(totaleSmazzata(), 21);
  assert.equal(totaleSmazzata('uno'), 11);
});

test('traversone: carte uguali per tutti, con gli scarti noti a tutti', () => {
  const mazzo = shuffle(deck40(), createRng(seedOf(3)));
  assert.equal(scartiPer(3, mazzo).length, 1);
  assert.equal(rankOf(scartiPer(3, mazzo)[0]), 4);
  assert.deepEqual(scartiPer(6, mazzo).map(rankOf), [4, 4, 4, 4]);
  assert.deepEqual(scartiPer(7, mazzo).map(rankOf).sort(), [4, 4, 4, 4, 5]);
  for (const k of [4, 5, 8]) assert.deepEqual(scartiPer(k, mazzo), []);
  const carte = { 3: 13, 4: 10, 5: 8, 6: 6, 7: 5, 8: 5 };
  for (const n of [3, 4, 5, 6, 7, 8]){
    const m = createMatch(traversone, { seats: n, seed: seedOf(n) });
    const s = m.state();
    assert.ok(s.hands.every((h) => h.length === carte[n]), `in ${n} ${carte[n]} carte a testa`);
    assert.equal(s.hands.flat().length + s.scarti.length, 40);
    assert.ok(!s.scarti.includes(ASSO_BASTONI));
    assert.deepEqual(m.view(null).scarti, s.scarti, 'gli scarti si vedono');
    assert.equal(s.turn, 0, 'esce chi sta dopo il mazziere');
  }
});

test('traversone: si risponde al seme, prende la più alta del seme d’uscita, niente briscola', () => {
  let s = state({ hands: [['S4', 'D7'], ['S3', 'B1'], ['C3', 'C2']] });
  assert.deepEqual(traversone.legal(s, 0), [gioca('S4'), gioca('D7')]);
  s = traversone.apply(s, 0, gioca('S4'));
  assert.deepEqual(traversone.legal(s, 1), [gioca('S3')], 'chi ha spade risponde a spade');
  assert.throws(() => traversone.apply(s, 1, gioca('B1')), /Devi rispondere a spade/);
  assert.equal(traversone.view(s, 1).vincolo, 'Devi rispondere a spade.');
  s = traversone.apply(s, 1, gioca('S3'));
  assert.equal(traversone.legal(s, 2).length, 2, 'chi non ha spade gioca quello che vuole');
  s = traversone.apply(s, 2, gioca('C3'));
  assert.equal(s.lastTrick.winner, 1, 'il tre di spade prende; il tre di coppe non conta');
  assert.equal(s.turn, 1, 'chi prende esce');
});

test('traversone: il conto, l’ultima mano e la sola', () => {
  const attivi = [true, true, true];
  let p = puntiSmazzata({ won: [['B1', 'D1', 'S3'], ['C2', 'C9'], ['D10', 'S8', 'S1']], ultima: 2, attivi });
  assert.deepEqual(p.punti, [12, 0, 9], '37 terzi fanno 12; chi ha l’ultima mano prende quello che manca a 21');
  assert.equal(p.sola, null);
  p = puntiSmazzata({ won: [['C2', 'C9'], ['D10'], deck40().filter((c) => !['C2', 'C9', 'D10'].includes(c))], ultima: 2, attivi });
  assert.equal(p.sola, 2);
  // la sola con meno di 21 punti: 21 a ognuno degli altri
  const tutte = deck40();
  // l'ultima mano: due carte ancora da giocare, posto 2 prende tutto
  let s = state({ hands: [[], ['C5'], ['C6']], won: [[], [], tutte.filter((c) => !['C4', 'C5', 'C6'].includes(c))], trick: [{ seat: 0, card: 'C4' }], turn: 1 });
  s = traversone.apply(traversone.apply(s, 1, gioca('C5')), 2, gioca('C6'));
  assert.equal(s.phase, 'smazzata');
  assert.deepEqual(s.totali, [21, 21, 0], 'con meno di 21 punti la sola si dà agli altri');
  assert.deepEqual(s.summary.sola, { seat: 2, scelta: 'dai' });
  // con 21 punti o più si sceglie
  s = state({ totali: [3, 5, 25], hands: [[], ['C5'], ['C6']], won: [[], [], tutte.filter((c) => !['C4', 'C5', 'C6'].includes(c))], trick: [{ seat: 0, card: 'C4' }], turn: 1 });
  s = traversone.apply(traversone.apply(s, 1, gioca('C5')), 2, gioca('C6'));
  assert.equal(s.phase, 'sola');
  assert.equal(s.turn, 2);
  assert.deepEqual(traversone.legal(s, 2).map((a) => a.scelta), ['togli', 'dai']);
  assert.deepEqual(traversone.apply(s, 2, { type: 'sola', scelta: 'togli' }).totali, [3, 5, 4]);
  const dato = traversone.apply(s, 2, { type: 'sola', scelta: 'dai' });
  assert.deepEqual(dato.totali, [24, 26, 25]);
  assert.throws(() => traversone.apply(s, 2, gioca('C6')), RuleError);
});

test('traversone: con l’asso di bastoni a 1 il cappotto dà 11 a ognuno degli altri', () => {
  const tutte = deck40();
  let s = state({ options: { punti: 31, fine: 'elimina', asso: 'uno' }, hands: [[], ['C5'], ['C6']], won: [[], [], tutte.filter((c) => !['C4', 'C5', 'C6'].includes(c))], trick: [{ seat: 0, card: 'C4' }], turn: 1 });
  s = traversone.apply(traversone.apply(s, 1, gioca('C5')), 2, gioca('C6'));
  assert.deepEqual(s.totali, [11, 11, 0]);
  assert.equal(s.summary.sola.scelta, 'cappotto');
});

test('traversone: chi raggiunge il limite esce; in due vince chi ha meno punti', () => {
  const m = createMatch(traversone, { seats: 5, seed: seedOf(11), options: { punti: 21 } });
  const rng = createRng(seedOf(11));
  let visto = false;
  const r = playOut(m, (legal) => legal[rng.int(legal.length)], (mm) => {
    const s = mm.state();
    const vivi = s.attivi.filter(Boolean).length;
    if (vivi < 5 && s.phase === 'play'){
      visto = true;
      const carte = { 3: 13, 4: 10 }[vivi];
      if (!s.trick.length && !s.lastTrick) assert.ok(s.hands.every((h, i) => h.length === (s.attivi[i] ? carte : 0)), `in ${vivi} ${carte} carte a testa`);
      assert.ok(s.attivi.every((a, i) => a || s.hands[i].length === 0), 'chi è fuori non ha carte');
      assert.ok(s.attivi.every((a, i) => a || s.totali[i] >= 21));
    }
  });
  assert.ok(visto, 'qualcuno è uscito e gli altri hanno continuato');
  const s = m.state();
  const restano = s.attivi.flatMap((a, i) => (a ? [i] : []));
  assert.ok(restano.length <= 2);
  if (restano.length){
    const min = Math.min(...restano.map((i) => s.totali[i]));
    assert.deepEqual(r.winners, restano.filter((i) => s.totali[i] === min));
  }
  assert.equal(r.meno, true);
});

test('traversone: con «La partita finisce» vince chi ha meno punti al primo che raggiunge il limite', () => {
  const m = createMatch(traversone, { seats: 4, seed: seedOf(19), options: { fine: 'primo' } });
  const r = playOut(m);
  const s = m.state();
  assert.ok(s.attivi.every(Boolean), 'nessuno esce');
  assert.ok(Math.max(...s.totali) >= 31);
  const min = Math.min(...s.totali);
  assert.deepEqual(r.winners, s.totali.flatMap((p, i) => (p === min ? [i] : [])));
});

test('traversone: partite intere da 3 a 8, carte sempre 40, punti di smazzata sempre 21', () => {
  for (const n of [3, 4, 5, 6, 7, 8]) for (const options of [{}, { asso: 'uno', fine: 'primo' }]){
    const seed = seedOf(n * 41 + (options.asso ? 1 : 0)), rng = createRng(seed);
    const m = createMatch(traversone, { seats: n, seed, options });
    let deal = 0;
    playOut(m, (legal) => legal[rng.int(legal.length)], (mm) => {
      const s = mm.state();
      const all = [...s.hands.flat(), ...s.won.flat(), ...s.trick.map((x) => x.card), ...s.scarti];
      assert.equal(all.length, 40); assert.equal(new Set(all).size, 40);
      if (s.summary && s.summary.deal !== deal){
        deal = s.summary.deal;
        assert.equal(s.summary.punti.reduce((t, p) => t + (p || 0), 0), totaleSmazzata(options.asso));
      }
    });
  }
});

test('traversone: le viste non mostrano le mani degli altri né le prese durante il gioco', () => {
  for (const n of [3, 5, 8]){
    const seed = seedOf(n * 3 + 2), rng = createRng(seed);
    const m = createMatch(traversone, { seats: n, seed });
    for (let step = 0; step < 150 && !m.status().over; step++){
      const s = m.state(), tv = JSON.stringify(m.view(null));
      const pubbliche = new Set([...s.scarti, ...s.trick.map((x) => x.card), ...(s.lastTrick ? s.lastTrick.cards.map((x) => x.card) : []), ...(s.phase === 'play' ? [] : s.won.flat())]);
      for (let seat = 0; seat < n; seat++){
        const v = m.view(seat), json = JSON.stringify(v);
        assert.deepEqual(v.hand, s.hands[seat]);
        if (s.phase === 'play'){ assert.equal(v.won, undefined, 'le prese non si guardano'); assert.equal(v.summary, null); assert.ok(!('wonCounts' in v)); }
        for (const c of [...s.hands.flat(), ...s.won.flat()]) if (!pubbliche.has(c) && !s.hands[seat].includes(c)) assert.ok(!json.includes(`"${c}"`), `la vista del posto ${seat} contiene ${c}`);
        for (const key of ['"rng"', '"hands"']) assert.ok(!json.includes(key), `la vista contiene ${key}`);
      }
      for (const c of s.hands.flat()) if (!pubbliche.has(c)) assert.ok(!tv.includes(`"${c}"`), `la TV contiene ${c}`);
      const t = m.status().turn;
      if (t == null) m.act(0, { type: 'avanti' }); else { const l = m.legal(t); m.act(t, l[rng.int(l.length)]); }
    }
  }
});

test('traversone: stessa partita dal seme e dal registro, ripresa da salvataggio', () => {
  const m = createMatch(traversone, { seats: 4, seed: seedOf(23) });
  for (let k = 0; k < 70; k++){ const t = m.status().turn; if (t == null) m.act(0, { type: 'avanti' }); else m.act(t, m.legal(t).at(-1)); }
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  assert.deepEqual(snap.state, m.state(), 'lo stato è solo JSON');
  assert.deepEqual(replay(traversone, snap).state(), m.state());
  const resumed = createMatch(traversone, { saved: snap });
  assert.deepEqual(playOut(resumed), playOut(m));
});

test('traversone: il computer gioca mosse valide, prende meno punti e vince più spesso di mosse a caso', () => {
  let wins = 0, suoi = 0, altri = 0;
  const games = 32;
  for (let k = 0; k < games; k++){
    const seed = seedOf(k * 6151 + 7), rng = createRng(seed);
    const m = createMatch(traversone, { seats: 4, seed, options: { fine: 'primo' } });
    const bot = k % 4;
    const r = playOut(m, (legal, seat) => (seat === bot ? chooseMove(m.view(bot), legal, { level: 'bravo', rnd: rng.next }) : legal[rng.int(legal.length)]));
    if (r.winners.includes(bot)) wins++;
    suoi += r.points[bot]; altri += (r.points.reduce((a, b) => a + b, 0) - r.points[bot]) / 3;
  }
  assert.ok(wins >= games * 0.4, `il computer ha vinto ${wins}/${games} (a caso sarebbe un quarto)`);
  assert.ok(suoi < altri * 0.7, `punti del computer ${suoi}, degli altri ${altri.toFixed(0)}`);
  for (const n of [3, 6, 8]) for (const level of ['facile', 'normale', 'bravo']){
    const seed = seedOf(n * 10 + level.length), rng = createRng(seed);
    const m = createMatch(traversone, { seats: n, seed, options: { punti: 21 } });
    playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { level, rnd: rng.next }));
  }
  // la sola: toglie, a meno che dare i punti faccia uscire qualcuno
  const v = { seat: 0, limite: 31, attivi: [true, true, true], totali: [25, 3, 4], rules: { totale: 21 } };
  const legal = [{ type: 'sola', scelta: 'togli' }, { type: 'sola', scelta: 'dai' }];
  assert.equal(chooseMove(v, legal).scelta, 'togli');
  assert.equal(chooseMove({ ...v, totali: [25, 12, 4] }, legal).scelta, 'dai');
  // non ha il seme: scarta l'asso di bastoni; d'uscita non lo gioca
  const w = { seat: 0, seats: 3, attivi: [true, true, true], rules: { asso: 'undici' }, trick: [{ seat: 2, card: 'S5' }], hand: ['B1', 'C4', 'D7'] };
  assert.equal(chooseMove(w, ['B1', 'C4', 'D7'].map(gioca), { level: 'bravo' }).card, 'B1');
  assert.notEqual(chooseMove({ ...w, trick: [] }, ['B1', 'C4', 'D7'].map(gioca), { level: 'bravo' }).card, 'B1');
  // risponde con la più alta che non prende
  const x = { ...w, trick: [{ seat: 2, card: 'S1' }], hand: ['S3', 'S10', 'S5'] };
  assert.equal(chooseMove(x, ['S3', 'S10', 'S5'].map(gioca), { level: 'bravo' }).card, 'S10');
});

test('traversone: interfaccia, la striscia dei posti, gli scarti, la sola, la fine', () => {
  const members = [0, 1, 2, 3, 4].map((seat) => ({ seat, name: ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena'][seat], colore: seat + 1 }));
  const m = createMatch(traversone, { seats: 5, seed: seedOf(31) });
  const st = (seat) => ({ me: seat == null ? null : { seat }, table: { members, phase: 'partita' }, view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });
  const tv = ui.table(st(null));
  assert.equal((tv.match(/class="trv-posto/g) || []).length, 5, 'sulla TV tutti i posti');
  assert.match(tv, /data-titolo="Smazzata 1"/);
  assert.match(testoVisibile(tv), /31 si esce a/);
  const tel = ui.table(st(1));
  assert.equal((tel.match(/class="trv-posto/g) || []).length, 4, 'sul telefono gli altri');
  assert.match(tel, /t-striscia/);
  assert.match(ui.hand(st(0), null), /data-play=/);
  // la sola in attesa: i due pulsanti a chi l'ha fatta
  const tutte = deck40();
  let s = state({ totali: [3, 5, 25], hands: [[], ['C5'], ['C6']], won: [[], [], tutte.filter((c) => !['C4', 'C5', 'C6'].includes(c))], trick: [{ seat: 0, card: 'C4' }], turn: 1 });
  s = traversone.apply(traversone.apply(s, 1, gioca('C5')), 2, gioca('C6'));
  const tre = [0, 1, 2].map((seat) => ({ seat, name: ['Anna', 'Bruno', 'Carla'][seat], colore: seat + 1 }));
  const stS = { me: { seat: 2 }, table: { members: tre, phase: 'partita' }, view: traversone.view(s, 2), legal: traversone.legal(s, 2), status: traversone.status(s) };
  const mano = ui.hand(stS, null);
  assert.match(mano, /data-act="togli"/); assert.match(mano, /data-act="dai"/);
  assert.deepEqual(ui.act(stS, 'togli'), { type: 'sola', scelta: 'togli' });
  assert.match(testoVisibile(ui.table({ ...stS, me: null, legal: [] })), /Carla ha fatto la sola/);
  assert.match(ui.table({ ...stS, me: null, legal: [] }), /data-titolo="Sola"/);
  // la presa con l'asso di bastoni: la scena con chi lo prende
  const prima = state({ hands: [['C7'], ['B3'], ['D2']], trick: [{ seat: 0, card: 'B1' }], turn: 1 });
  const dopo = traversone.apply(traversone.apply(prima, 1, gioca('B3')), 2, gioca('D2'));
  const frames = ui.frames({ view: traversone.view(prima, null) }, { me: null, table: { members: tre, phase: 'partita' }, legal: [], view: traversone.view(dopo, null), status: traversone.status(dopo) });
  assert.equal(frames.length, 2);
  assert.match(ui.table(frames[0].state), /data-titolo="Asso di bastoni"/);
  // la fine: vince chi ha meno punti, in testa
  const fine = createMatch(traversone, { seats: 3, seed: seedOf(37), options: { fine: 'primo', punti: 21 } });
  playOut(fine);
  const r = ui.result({ me: null, table: { members: tre, phase: 'fine' }, view: fine.view(null), legal: [], status: fine.status() });
  assert.match(testoVisibile(r), /Vince chi ha meno punti/);
});

test('CSS: le classi del Traversone (trv-) non sono di nessun altro gioco (il Trentuno usa tr-: prima si pestavano)', async () => {
  const { readFileSync, readdirSync, existsSync } = await import('node:fs');
  const classi = (f) => new Set([...readFileSync(f, 'utf8').matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]));
  const mie = [...classi('games/traversone/style.css')].filter((c) => c === 'trv' || c.startsWith('trv-'));
  assert.ok(mie.length > 10);
  for (const g of readdirSync('games')){
    const f = `games/${g}/style.css`;
    if (g === 'traversone' || !existsSync(f)) continue;
    const altre = classi(f);
    assert.deepEqual(mie.filter((c) => altre.has(c)), [], `${g} usa classi del Traversone`);
  }
  // e il Traversone non disegna le classi del Trentuno
  const html = readFileSync('games/traversone/ui.js', 'utf8');
  assert.equal(/(?<![\w-])tr-|class="tr[ "]/.test(html), false);
});
