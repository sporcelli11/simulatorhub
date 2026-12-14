import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import cirulla, { prese, bussate, bonusMazziere, puntiCirulla, MATTA, GRANDE } from '../../games/cirulla/rules.js';
import { chooseMove, valoriTutto } from '../../games/cirulla/bot.js';
import ui from '../../games/cirulla/ui.js';
import { createMatch, replay, validateGame, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { rankOf } from '../../packages/engine/src/cards.js';
import { testoVisibile } from '../../apps/hub/src/frasi.js';

const seedOf = (k) => k.toString(16).padStart(32, '0');
const play = (card, ...take) => ({ type: 'gioca', card, take });
const tavola = (table, over = {}) => ({ table, options: { presa: 'libera', bussate: 'una', ...over.options }, matta: over.matta ?? null });

/** Stato costruito a mano: due giocatori, il mazzo che resta in stock. */
const state = (over = {}) => ({ n: 2, options: { punti: 51, presa: 'libera', bussate: 'una' }, phase: 'play', dealer: 1, turn: 0, dealNo: 1, moveNo: 0,
  stock: [], hands: [[], []], table: [], won: [[], []], sweeps: [0, 0], bussate: [0, 0], lastTaker: null, last: null,
  scores: [0, 0], summary: null, rng: [1, 2, 3, 4], bussato: [false, false], scoperte: [[], []], matta: null, bussata: null, mazziere: null, vince: null, ...over });

function playOut(m, pick = (legal) => legal[0], each = () => {}){
  let guard = 0;
  while (!m.status().over){
    const turn = m.status().turn;
    if (turn == null) m.act(0, { type: 'avanti' }); else m.act(turn, pick(m.legal(turn), turn));
    each(m);
    assert.ok(++guard < 8000, 'la partita non finisce');
  }
  return m.status().result;
}

test('cirulla: il gioco rispetta il contratto e ha le varianti con fonte', () => {
  validateGame(cirulla);
  assert.deepEqual(cirulla.players.allowed, [2, 3, 4]);
  assert.equal(cirulla.options.punti.default, 51);
  assert.deepEqual(cirulla.options.punti.values, [51, 26, 101]);
  assert.deepEqual(cirulla.options.presa.values, ['libera', 'uguale']);
  assert.deepEqual(cirulla.options.bussate.values, ['una', 'somma']);
  for (const o of Object.values(cirulla.options)) assert.ok(o.help.startsWith('Di solito'), o.label);
  assert.equal(MATTA, 'C7');
  assert.deepEqual(GRANDE, ['D8', 'D9', 'D10']);
});

test('cirulla: prese per carta uguale, somma, 15, e si sceglie', () => {
  const t = ['D1', 'S4', 'B10', 'C5'];
  assert.deepEqual(prese(tavola(t), 'S5'), [['C5'], ['D1', 'S4'], ['C5', 'D1', 'S4'], ['B10']], 'uguale, somma, 15 con tre carte, 15 con il re');
  // con «Si prende quella» la carta uguale toglie la somma, non il 15 (Wikipedia)
  assert.deepEqual(prese(tavola(t, { options: { presa: 'uguale' } }), 'S5'), [['C5'], ['C5', 'D1', 'S4'], ['B10']]);
  assert.deepEqual(prese(tavola(['C6', 'S9']), 'D2'), [], 'niente da prendere');
  assert.deepEqual(prese(tavola([]), 'D1'), [], 'in tavola vuota l’asso resta giù');
});

test('cirulla: l’asso prende tutto se in tavola non c’è un asso', () => {
  assert.deepEqual(prese(tavola(['D3', 'S4', 'B10']), 'C1'), [['B10', 'D3', 'S4'], ['B10', 'S4']], 'tutto, oppure 15');
  assert.deepEqual(prese(tavola(['D1', 'S4', 'B10']), 'C1'), [['D1'], ['B10', 'S4']], 'con un asso in tavola: quell’asso o 15');
  // la matta dichiarata asso è un asso anche per prendere tutto, e in tavola ferma l'asso degli altri
  assert.deepEqual(prese(tavola(['D3', 'S4'], { matta: 1 }), MATTA), [['D3', 'S4']]);
  assert.deepEqual(prese(tavola(['C7', 'S4'], { matta: 1 }), 'D1'), [['C7']]);
});

test('cirulla: bussate con la mano di tre carte', () => {
  assert.deepEqual(bussate(['D1', 'S2', 'B3']), [{ scope: 3 }], '6: tre scope');
  assert.deepEqual(bussate(['D2', 'S3', 'B4']), [{ scope: 3 }], '9: tre scope');
  assert.deepEqual(bussate(['D2', 'S3', 'B5']), [], '10: niente');
  assert.deepEqual(bussate(['D5', 'S5', 'B5']), [{ scope: 10 }], 'tre carte uguali: dieci scope');
  assert.deepEqual(bussate(['D2', 'S2', 'B2']), [{ scope: 10 }], 'non tutte e due insieme');
  assert.deepEqual(bussate(['D2', 'S2', 'B2'], { bussate: 'somma' }), [{ scope: 13 }], 'con la variante sì');
  assert.deepEqual(bussate(['D2', 'S2']), [], 'solo con tre carte');
  // la matta vale da 1 a 10: 2 + 2 + matta fa bussare con la matta da 1 a 5, e con la matta 2 sono tre carte uguali
  const conMatta = bussate([MATTA, 'S2', 'B2']);
  assert.deepEqual(conMatta.map((b) => b.valore), [1, 2, 3, 4, 5]);
  assert.equal(conMatta.find((b) => b.valore === 2).scope, 10);
  assert.deepEqual(bussate([MATTA, 'S9', 'B9']).map((b) => [b.valore, b.scope]), [[9, 10]], 'solo come nove');
});

test('cirulla: i 15 e i 30 del mazziere, anche con la matta', () => {
  assert.deepEqual(bonusMazziere(['D1', 'S4', 'B5', 'C5']), { scope: 1 });
  assert.deepEqual(bonusMazziere(['D10', 'S10', 'B9', 'C1']), { scope: 2 });
  assert.deepEqual(bonusMazziere([MATTA, 'S4', 'B5', 'C2']), { scope: 1, valore: 4 });
  assert.deepEqual(bonusMazziere([MATTA, 'S10', 'B10', 'C2']), { scope: 2, valore: 8 });
  assert.equal(bonusMazziere(['D2', 'S4', 'B5', 'C2']), null);
});

test('cirulla: punti di smazzata con piccola, grande e cappotto', () => {
  const tutti = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'];
  let p = puntiCirulla({ won: [['D1', 'D2', 'D3', 'D5', 'D8', 'D9', 'D10', 'C7', 'S7'], ['D4', 'D6', 'D7', 'B1']], sweeps: [1, 0], bussate: [3, 0] });
  assert.deepEqual(p.piccola, [3, 0], 'asso, due, tre: 3 punti');
  assert.equal(p.grande, 0);
  assert.equal(p.settebello, 1);
  assert.equal(p.cappotto, null);
  // scopa 1 + bussate 3 + carte + denari + piccola 3 + grande 5 (+ primiera se c'è)
  assert.equal(p.points[0], 1 + 3 + 1 + 1 + 3 + 5 + (p.winners.primiera === 0 ? 1 : 0));
  p = puntiCirulla({ won: [tutti, ['C1']], sweeps: [0, 0], bussate: [0, 0] });
  assert.equal(p.piccola[0], 6, 'la piccola si ferma al sei');
  assert.equal(p.cappotto, 0);
});

test('cirulla: si bussa solo all’inizio del turno, con le carte appena ricevute; la matta tiene il valore', () => {
  let s = state({ hands: [[MATTA, 'S2', 'B3'], ['C9', 'S9', 'B9']], table: ['D4', 'B10', 'S1'], stock: ['B4', 'B5', 'B6', 'B7', 'B8', 'C8'] });
  const legal = cirulla.legal(s, 0);
  assert.deepEqual(legal.filter((a) => a.type === 'bussa').map((a) => a.valore), [1, 2, 3, 4]);
  s = cirulla.apply(s, 0, { type: 'bussa', valore: 4 });
  assert.equal(s.matta, 4);
  assert.deepEqual(s.scoperte[0], [MATTA, 'S2', 'B3']);
  assert.deepEqual(s.bussate, [3, 0]);
  assert.equal(s.turn, 0, 'chi bussa poi gioca');
  assert.ok(!cirulla.legal(s, 0).some((a) => a.type === 'bussa'), 'una volta sola');
  assert.throws(() => cirulla.apply(s, 0, { type: 'bussa', valore: 4 }), RuleError);
  // la matta vale 4: prende il quattro
  assert.ok(cirulla.legal(s, 0).some((a) => a.card === MATTA && a.take.length === 1 && a.take[0] === 'D4'));
  s = cirulla.apply(s, 0, play('S2'));
  assert.deepEqual(s.scoperte[0], [MATTA, 'B3']);
  // l'altro non ha bussato e gioca: dopo la prima carta non bussa più
  assert.ok(cirulla.legal(s, 1).some((a) => a.type === 'bussa'));
  s = cirulla.apply(s, 1, cirulla.legal(s, 1).find((a) => a.type === 'gioca' && a.card === 'C9'));
  assert.ok(!cirulla.legal(s, 1).some((a) => a.type === 'bussa'));
});

test('cirulla: presa la matta, torna un sette; la frase della presa sa quanto valeva', () => {
  let s = state({ hands: [[MATTA, 'S2', 'B3'], ['C4', 'S9', 'B8']], table: ['D6', 'B10'], stock: ['B4', 'B5', 'B6', 'B7', 'B9', 'C8'], bussato: [true, false], matta: 4, scoperte: [[MATTA, 'S2', 'B3'], []] });
  s = cirulla.apply(s, 0, play(MATTA));             // 4 non prende niente: resta in tavola come 4
  assert.equal(s.matta, 4);
  assert.ok(cirulla.legal(s, 1).some((a) => a.card === 'C4' && a.take.includes(MATTA)), 'il quattro prende la matta');
  s = cirulla.apply(s, 1, cirulla.legal(s, 1).find((a) => a.card === 'C4' && a.take.length === 1 && a.take[0] === MATTA));
  assert.equal(s.matta, null);
  assert.deepEqual(s.last.valori, { [MATTA]: 4 });
});

test('cirulla: il mazziere fa scopa con 15 in tavola; con due assi in tavola si ridà', () => {
  let bonus = 0;
  for (let k = 0; k < 400; k++){
    const m = createMatch(cirulla, { seats: 2 + (k % 3), seed: seedOf(k + 1) });
    const s = m.state();
    if (s.mazziere){
      bonus++;
      assert.equal(s.table.length, 0);
      assert.ok(s.sweeps[s.n === 4 ? s.dealer % 2 : s.dealer] >= 1);
      assert.deepEqual(bonusMazziere(s.mazziere.carte).scope, s.mazziere.scope);
    } else assert.ok(s.table.filter((c) => rankOf(c) === 1).length < 2, 'mai due assi in tavola');
  }
  assert.ok(bonus > 5, `il mazziere ha fatto 15 o 30 ${bonus} volte su 400`);
});

test('cirulla: partite intere con ogni variante, carte sempre 40, fine a 51 o al cappotto', () => {
  for (const options of [{}, { presa: 'uguale' }, { bussate: 'somma' }, { punti: 26 }]) for (const n of [2, 3, 4]){
    const seed = seedOf(n * 131 + JSON.stringify(options).length), rng = createRng(seed);
    const m = createMatch(cirulla, { seats: n, seed, options });
    const r = playOut(m, (legal) => legal[rng.int(legal.length)], (mm) => {
      const s = mm.state(), all = [...s.stock, ...s.hands.flat(), ...s.table, ...s.won.flat()];
      assert.equal(all.length, 40); assert.equal(new Set(all).size, 40);
    });
    assert.equal(r.winners.length, 1);
    if (!r.cappotto) assert.ok(r.points[r.winners[0]] >= (options.punti || 51));
  }
});

test('cirulla: le viste mostrano le carte bussate, mai le altre carte coperte', () => {
  for (const n of [2, 3, 4]){
    const seed = seedOf(n * 17 + 5), rng = createRng(seed);
    const m = createMatch(cirulla, { seats: n, seed });
    let bussate = 0;
    for (let step = 0; step < 120 && !m.status().over; step++){
      const s = m.state(), tv = JSON.stringify(m.view(null));
      const pubbliche = new Set([...s.table, ...s.scoperte.flat(), ...(s.bussata?.carte || []), ...(s.mazziere?.carte || []), ...(s.last ? [s.last.card, ...s.last.take] : []), ...(s.phase === 'play' ? [] : s.won.flat())]);
      for (let seat = 0; seat < n; seat++){
        const v = m.view(seat), json = JSON.stringify(v);
        assert.deepEqual(v.hand, s.hands[seat]);
        const mie = new Set(s.hands[seat]);
        if (s.phase === 'play') assert.equal(v.conto, null);
        const visibili = new Set([...pubbliche, ...mie, ...(v.summary ? [...Object.values(v.summary.primieraCards).flatMap((b) => Object.values(b)), ...(v.summary.rest?.cards || [])] : [])]);
        for (const c of [...s.hands.flat(), ...s.stock, ...s.won.flat()]) if (!visibili.has(c)) assert.ok(!json.includes(`"${c}"`), `la vista del posto ${seat} contiene ${c}`);
        for (const key of ['"stock"', '"rng"', '"hands"', '"won"']) assert.ok(!json.includes(key), `la vista contiene ${key}`);
      }
      for (const c of s.hands.flat()) if (!pubbliche.has(c)) assert.ok(!tv.includes(`"${c}"`), `la TV contiene ${c}`);
      const t = m.status().turn;
      if (t == null) m.act(0, { type: 'avanti' });
      else {
        const l = m.legal(t), b = l.find((a) => a.type === 'bussa');
        if (b) bussate++;
        m.act(t, b || l[rng.int(l.length)]);
      }
    }
    assert.ok(bussate > 0, 'in queste partite qualcuno bussa');
  }
});

test('cirulla: stessa partita dal seme e dal registro, ripresa da salvataggio', () => {
  const m = createMatch(cirulla, { seats: 3, seed: seedOf(77) });
  for (let k = 0; k < 60; k++){ const t = m.status().turn; if (t == null) m.act(0, { type: 'avanti' }); else m.act(t, m.legal(t)[0]); }
  const snap = JSON.parse(JSON.stringify(m.snapshot()));
  assert.deepEqual(snap.state, m.state(), 'lo stato è solo JSON');
  assert.deepEqual(replay(cirulla, snap).state(), m.state());
  const resumed = createMatch(cirulla, { saved: snap });
  assert.deepEqual(playOut(resumed), playOut(m));
});

test('cirulla: il computer bussa sempre, gioca mosse valide e batte mosse a caso', () => {
  let wins = 0;
  const games = 24;
  for (let k = 0; k < games; k++){
    const seed = seedOf(k * 9973 + 11), rng = createRng(seed);
    const m = createMatch(cirulla, { seats: 2, seed, options: { punti: 26 } });
    const bot = k % 2;
    const r = playOut(m, (legal, seat) => {
      if (seat !== bot) return legal.filter((a) => a.type === 'gioca')[rng.int(legal.filter((a) => a.type === 'gioca').length)] || legal[0];
      const a = chooseMove(m.view(bot), legal, { level: 'bravo', rnd: rng.next });
      if (legal.some((x) => x.type === 'bussa')) assert.equal(a.type, 'bussa', 'il computer bussa quando può');
      return a;
    });
    if (r.winners[0] === bot) wins++;
  }
  assert.ok(wins >= games * 0.7, `il computer ha vinto ${wins}/${games}`);
  for (const n of [3, 4]) for (const level of ['facile', 'normale', 'bravo']){
    const seed = seedOf(n * 100 + level.length), rng = createRng(seed);
    const m = createMatch(cirulla, { seats: n, seed, options: { punti: 26 } });
    playOut(m, (legal, seat) => chooseMove(m.view(seat), legal, { level, rnd: rng.next }));
  }
  // con la matta il computer sceglie il valore che fa più scope
  const v = { seats: 2, seat: 0, teams: [0, 1], stockCount: 20, handCounts: [3, 3], table: ['D4'], hand: [MATTA, 'S2', 'B2'], scoperte: [[], []], matta: null };
  const legal = [...bussate(v.hand).map((b) => ({ type: 'bussa', valore: b.valore })), play(MATTA), play('S2'), play('B2')];
  assert.deepEqual(chooseMove(v, legal, { level: 'bravo' }), { type: 'bussa', valore: 2 });
  assert.deepEqual(valoriTutto(['C5'], rankOf).sort((a, b) => a - b), [1, 5, 10]);
});

test('cirulla: interfaccia, «Busso» sopra la mano, la matta che vale, le righe del conto', () => {
  const members = [{ seat: 0, name: 'Anna', colore: 1 }, { seat: 1, name: 'Bruno', colore: 2 }];
  const base = (s, seat) => ({ me: seat == null ? null : { seat }, table: { members, phase: 'partita' }, view: cirulla.view(s, seat), legal: seat == null ? [] : cirulla.legal(s, seat), status: cirulla.status(s) });
  let s = state({ hands: [['D1', 'S2', 'B3'], ['C9', 'S8', 'B6']], table: ['D4', 'B10'], stock: ['B4', 'B5', 'B7', 'C8', 'C10', 'S10'] });
  let st = base(s, 0);
  const mano = ui.hand(st, null);
  assert.match(mano, /data-act="bussa"/);
  assert.match(testoVisibile(mano), /Puoi bussare: 3 scope/);
  assert.deepEqual(ui.act(st, 'bussa'), { type: 'bussa' });
  assert.equal(ui.act(st, 'bussa-3'), null, 'senza matta niente valore');
  s = cirulla.apply(s, 0, { type: 'bussa' });
  // sulla TV e sul telefono dell'altro le carte bussate si vedono scoperte, e c'è la scena «Busso»
  const tv = ui.table(base(s, null));
  assert.equal((tv.match(/cr-scoperta/g) || []).length, 3, 'le tre carte bussate al posto di Anna');
  assert.match(tv, /data-titolo="Busso"/);
  assert.match(testoVisibile(ui.moment(base(s, null))), /Anna bussa: 3 scope/);
  assert.ok(!/data-act="bussa/.test(ui.hand(base(s, 0), null)), 'dopo aver bussato il pulsante non c’è più');
  // con la matta: un pulsante per valore
  const sm = state({ hands: [[MATTA, 'S2', 'B2'], ['C9', 'S8', 'B6']], table: ['D4'], stock: ['B4', 'B5', 'B7', 'C8', 'C10', 'S10'] });
  const stm = base(sm, 0);
  const manoM = ui.hand(stm, null);
  assert.equal((manoM.match(/data-act="bussa-\d+"/g) || []).length, 5);
  assert.match(manoM, /La matta vale 2: 10 scope/);
  assert.deepEqual(ui.act(stm, 'bussa-2'), { type: 'bussa', valore: 2 });
  const dopo = cirulla.apply(sm, 0, { type: 'bussa', valore: 2 });
  assert.match(testoVisibile(ui.table(base(dopo, null))), /La matta vale 2/);
  assert.match(ui.hand(base(dopo, 0), null), /cr-matta/);
  // il conto della smazzata con piccola, grande, bussate
  const fine = state({ phase: 'smazzata', turn: null, scores: [12, 3], bussate: [3, 0],
    summary: { ...puntiCirulla({ won: [['D1', 'D2', 'D3', 'D8', 'D9', 'D10', 'C7'], ['S1']], sweeps: [1, 0], bussate: [3, 0] }), rest: null, deal: 1 } });
  const conto = testoVisibile(ui.table({ ...base(fine, 0), legal: [{ type: 'avanti' }] }));
  for (const parola of ['Piccola', 'Grande', 'Bussate']) assert.match(conto, new RegExp(parola));
});

test('cirulla: stile, le regole di disposizione della Scopa ci sono tutte con il nome del gioco', () => {
  const senzaNote = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocchi = (css) => { const out = []; let i = 0; while (i < css.length){ const a = css.indexOf('{', i); if (a < 0) break; let d = 1, j = a + 1; while (d && j < css.length){ if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; } out.push({ head: css.slice(i, a).trim().replace(/\s+/g, ' '), body: css.slice(a + 1, j - 1) }); i = j; } return out; };
  const regole = (css, re) => blocchi(senzaNote(css)).flatMap((b) => (b.head.startsWith('@media') ? blocchi(b.body).map((r) => `${b.head} ${r.head} {${r.body.trim().replace(/\s+/g, ' ')}}`) : [`${b.head} {${b.body.trim().replace(/\s+/g, ' ')}}`])).filter((r) => re.test(r));
  const scopaCSS = regole(readFileSync(new URL('../../games/scopa/style.css', import.meta.url), 'utf8'), /gioco-scopa(?![\w-])/).map((r) => r.replace(/gioco-scopa(?![\w-])/g, 'gioco-cirulla'));
  const mio = new Set(regole(readFileSync(new URL('../../games/cirulla/style.css', import.meta.url), 'utf8'), /gioco-cirulla/));
  assert.ok(scopaCSS.length > 10);
  for (const r of scopaCSS) assert.ok(mio.has(r), `manca la copia di: ${r.slice(0, 120)}`);
  const css = senzaNote(readFileSync(new URL('../../games/cirulla/style.css', import.meta.url), 'utf8'));
  assert.ok(!/\.tel\.compatto/.test(css), 'mai .tel.compatto da solo');
  assert.ok(!/:has\(|color-mix|&/.test(css), 'niente :has, color-mix o nesting (TV)');
});
