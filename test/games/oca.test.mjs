import test from 'node:test';
import assert from 'node:assert/strict';
import oca, { mossa, percorso, piano, durataMossa, esiti, quantiDadi, OCHE, CASELLE, ARRIVO, MOSSA_MS, DADI_MS, SALTO_MS, FESTA_MS, LETTURA_MS, GIRI_FERMO, DADO_SOLO_DA } from '../../games/oca/rules.js';
import { chooseMove } from '../../games/oca/bot.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const LANCIA = { type: 'lancia' };
/** Uno stato fatto a mano: pedine, a chi tocca, i dadi che usciranno. */
const stato = ({ pos, turn = 0, dadi, fermi, options = {} }) => ({ n: pos.length, options, phase: 'play', turn, pos, fermi: fermi || pos.map(() => 0), dadi, tiri: 0, last: null, arrivato: null });
const gioca = (s, ...posti) => posti.reduce((x, p) => oca.apply(x, p, LANCIA), s);

test('oca: le oche sono ogni nove caselle dalla 5 e dalla 9; le caselle speciali sono quelle della fonte', () => {
  const attese = [];
  for (let c = 5; c < ARRIVO; c += 9) attese.push(c);
  for (let c = 9; c < ARRIVO; c += 9) attese.push(c);
  assert.deepEqual([...OCHE], attese.sort((a, b) => a - b));
  assert.deepEqual(CASELLE, { 6: 'ponte', 19: 'locanda', 26: 'dadi', 31: 'pozzo', 42: 'labirinto', 52: 'prigione', 53: 'dadi', 58: 'scheletro', 63: 'arrivo' });
  for (const c of OCHE) assert.equal(CASELLE[c], undefined, `la ${c} è un’oca e basta`);
});

test('oca: si avanza della somma; sull’oca ancora dello stesso tiro, anche due volte', () => {
  assert.deepEqual(mossa(10, 1, 2), { tratti: [{ da: 10, a: 13, tipo: 'tiro' }], a: 13, effetto: null });
  assert.equal(mossa(7, 1, 1).a, 11, '7 + 2 = 9 (oca) + 2 = 11');
  const due = mossa(5 - 5 + 1, 2, 2);                 // 1 + 4 = 5 (oca) + 4 = 9 (oca) + 4 = 13
  assert.equal(due.a, 13);
  assert.deepEqual(due.tratti.map((t) => t.tipo), ['tiro', 'oca', 'oca']);
  // nessuna mossa finisce su un'oca, da nessuna casella con nessun tiro
  for (let da = 0; da < ARRIVO; da++) for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++){
    const m = mossa(da, a, b);
    assert.ok(!OCHE.includes(m.a) && m.a >= 0 && m.a <= ARRIVO, `da ${da} con ${a}+${b}`);
    assert.ok(![6, 42, 58].includes(m.a), 'ponte, labirinto e scheletro spostano subito');
  }
});

test('oca: dal via 6+3 porta alla 26 e 5+4 alla 53 (in qualunque ordine); un altro tiro no', () => {
  assert.equal(mossa(0, 6, 3).a, 26); assert.equal(mossa(0, 3, 6).a, 26);
  assert.equal(mossa(0, 5, 4).a, 53); assert.equal(mossa(0, 4, 5).a, 53);
  assert.deepEqual(mossa(0, 6, 3).tratti, [{ da: 0, a: 26, tipo: 'dadi' }]);
  assert.equal(mossa(0, 4, 4).a, 8);
  assert.equal(mossa(9 - 9 + 3, 3, 3).a, 15, 'non dal via: 3 + 6 = 9 (oca) + 6 = 15');
});

test('oca: ponte, labirinto, scheletro, locanda, pozzo e prigione', () => {
  assert.deepEqual(mossa(2, 1, 3), { tratti: [{ da: 2, a: 6, tipo: 'tiro' }, { da: 6, a: 12, tipo: 'ponte' }], a: 12, effetto: 'ponte' });
  assert.equal(mossa(38, 2, 2).a, 39); assert.equal(mossa(38, 2, 2).effetto, 'labirinto');
  assert.equal(mossa(55, 1, 2).a, 0); assert.equal(mossa(55, 1, 2).effetto, 'scheletro');
  // locanda: un turno fermo (Wikipedia)
  let s = gioca(stato({ pos: [15, 1, 1], dadi: [2, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2] }), 0);
  assert.equal(s.pos[0], 19); assert.equal(s.fermi[0], 1); assert.equal(s.turn, 1);
  s = gioca(s, 1, 2);
  assert.equal(s.turn, 1, 'il posto 0 salta un turno'); assert.deepEqual(s.last.saltati, [0]); assert.equal(s.fermi[0], 0);
  assert.deepEqual(oca.legal(s, 0), []);
  s = gioca(s, 1, 2);
  assert.equal(s.turn, 0, 'poi gioca di nuovo');
  // pozzo: fermo finché arriva un altro
  s = gioca(stato({ pos: [27, 1, 2], dadi: [2, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2] }), 0);
  assert.equal(s.pos[0], 31); assert.equal(s.fermi[0], -1);
  for (let k = 0; k < 2; k++){ s = gioca(s, 1, 2); assert.equal(s.turn, 1, 'chi è nel pozzo non gioca'); }
  assert.throws(() => oca.apply(s, 0, LANCIA), RuleError);
  assert.equal(mossa(48, 2, 2).effetto, 'prigione');
});

test('oca: chi arriva nel pozzo libera chi c’era, che va da dove l’altro è partito; mai due nel pozzo', () => {
  let s = stato({ pos: [31, 28], turn: 1, fermi: [-1, 0], dadi: [1, 2, 3, 4] });
  s = gioca(s, 1);
  assert.deepEqual(s.pos, [28, 31]); assert.deepEqual(s.fermi, [0, -1]);
  assert.deepEqual(s.last.scambio, { seat: 0, a: 28, libero: true }, 'chi era fermo riparte'); assert.equal(s.turn, 0);
});

test('oca: casella occupata, le due pedine si scambiano; al via si sta in tanti', () => {
  let s = gioca(stato({ pos: [10, 13, 0], dadi: [1, 2] }), 0);
  assert.deepEqual(s.pos, [13, 10, 0]); assert.deepEqual(s.last.scambio, { seat: 1, a: 10 });
  // chi era alla locanda e viene spostato non resta fermo
  s = gioca(stato({ pos: [15, 19, 1], fermi: [0, 1, 0], dadi: [2, 2] }), 0);
  assert.deepEqual(s.pos, [19, 15, 1]); assert.deepEqual(s.fermi, [1, 0, 0]); assert.equal(s.turn, 1);
  // lo scheletro manda al via, dove c'è già un altro: nessuno scambio
  s = gioca(stato({ pos: [55, 0], dadi: [1, 2] }), 0);
  assert.deepEqual(s.pos, [0, 0]); assert.equal(s.last.scambio, null);
});

test('oca: tutti bloccati (in due, pozzo e prigione): tornano liberi e si continua', () => {
  let s = stato({ pos: [31, 48], turn: 1, fermi: [-1, 0], dadi: [2, 2, 1, 1, 1, 1] });
  s = gioca(s, 1);
  assert.deepEqual(s.pos, [31, 52]);
  assert.deepEqual(s.fermi, [0, 0]); assert.equal(s.last.liberi, true); assert.equal(s.turn, 0);
  s = gioca(s, 0);
  assert.equal(s.pos[0], 33);
});

test('oca: alla 63 con il tiro giusto; i punti in più all’indietro; l’oca all’indietro fa andare ancora indietro', () => {
  assert.deepEqual(mossa(60, 1, 2), { tratti: [{ da: 60, a: 63, tipo: 'tiro' }], a: 63, effetto: 'arrivo' });
  assert.deepEqual(mossa(60, 3, 2).tratti, [{ da: 60, a: 61, tipo: 'tiro', giro: true }]);
  assert.deepEqual(percorso({ tratti: mossa(60, 3, 2).tratti }), [61, 62, 63, 62, 61]);
  // 60 + 7 = 67 → 59 (oca): ancora indietro di 7 → 52, la prigione
  const m = mossa(60, 3, 4);
  assert.deepEqual(m.tratti, [{ da: 60, a: 59, tipo: 'tiro', giro: true }, { da: 59, a: 52, tipo: 'oca' }]);
  assert.equal(m.effetto, 'prigione');
  assert.deepEqual(percorso({ tratti: m.tratti }), [61, 62, 63, 62, 61, 60, 59, 58, 57, 56, 55, 54, 53, 52]);
  assert.equal(mossa(45, 4, 5).a, 63, '45 + 9 = 54 (oca) + 9 = 63');
  const s = gioca(stato({ pos: [60, 3], dadi: [1, 2] }), 0);
  assert.equal(s.phase, 'over'); assert.equal(s.arrivato, 0); assert.deepEqual(oca.legal(s, 1), []);
  assert.deepEqual(oca.status(s).result, { winners: [0], ranking: [0, 1], pos: [63, 3], tiri: 1, draw: false });
  assert.throws(() => oca.apply(s, 1, LANCIA), RuleError);
});

/** Le caselle dove una pedina può stare ferma: mai un'oca, il ponte, il labirinto o lo scheletro. */
const FERMATE = Array.from({ length: ARRIVO }, (_, c) => c).filter((c) => !OCHE.includes(c) && ![6, 42, 58].includes(c));

test('oca: il tiro in tre tempi; i dadi da soli, la pedina casella per casella, poi la casella; circa tre secondi e mezzo', () => {
  assert.deepEqual(percorso({ tratti: mossa(2, 1, 3).tratti }), [3, 4, 5, 6, 12]);
  assert.deepEqual(percorso({ tratti: mossa(0, 6, 3).tratti }), [26]);
  assert.deepEqual(piano(mossa(2, 1, 3)).map((x) => [x.fase, x.pos]), [['dadi', 2], ['passo', 3], ['passo', 4], ['passo', 5], ['passo', 6], ['tappa', 6], ['salto', 12]]);
  assert.deepEqual(piano(mossa(60, 1, 2)).map((x) => x.fase), ['dadi', 'passo', 'passo', 'passo', 'festa']);
  let tanti = 0, lunghi = 0;
  for (const da of FERMATE) for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++){
    const m = mossa(da, a, b), p = piano(m), ms = durataMossa(m) - (m.effetto === 'arrivo' ? FESTA_MS : 0);
    assert.equal(p[0].fase, 'dadi'); assert.equal(p[0].pos, da, 'mentre i dadi rotolano la pedina è ferma'); assert.equal(p[0].ms, DADI_MS);
    assert.deepEqual(p.filter((x) => x.fase === 'passo' || x.fase === 'salto').map((x) => x.pos), percorso(m));
    assert.equal(p.at(-1).pos, m.a); assert.ok(p.every((x) => x.ms >= 80));
    assert.ok(ms <= 4200, `da ${da} con ${a}+${b}: ${ms} ms`);
    tanti++; if (ms > MOSSA_MS) lunghi++;
  }
  assert.ok(lunghi / tanti < .01, `oltre i tre secondi e mezzo: ${lunghi} tiri su ${tanti}`);
});

test('oca: il computer aspetta che la mossa sia finita e letta', () => {
  const m = createMatch(oca, { seats: 2, seed: seedOf(3) });
  assert.equal(oca.pausa(m.state()), 0);
  const attesa = (pos, dadi) => { const s = gioca(stato({ pos, dadi }), 0); return oca.pausa(s) - durataMossa(s.last); };
  assert.equal(attesa([10, 1], [1, 2]), 0, 'un tiro normale non ha niente da leggere');
  assert.equal(attesa([7, 1], [1, 1]), LETTURA_MS);
  assert.equal(attesa([10, 13], [1, 2]), SALTO_MS + LETTURA_MS, 'lo scambio ha anche il volo dell’altra pedina');
  assert.equal(attesa([60, 1], [1, 2]) <= 0, true, 'a partita finita non si aspetta nessuno');
});

test('oca, «Al massimo due giri»: chi è nel pozzo o in prigione salta due turni e riparte; un altro lo libera anche prima', () => {
  assert.equal(oca.options.fermi.default, 'aspetta'); assert.equal(oca.options.dado.default, 'due');
  assert.match(oca.options.fermi.help, /regola di Desco/);
  const options = { fermi: 'giri' }, dadi = [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2];
  for (const [da, casa] of [[28, 31], [49, 52]]){
    let s = gioca(stato({ pos: [da, 1], dadi, options }), 0);
    assert.equal(s.pos[0], casa); assert.equal(s.fermi[0], GIRI_FERMO); assert.equal(s.turn, 1);
    s = gioca(s, 1); assert.equal(s.turn, 1); assert.deepEqual(s.last.saltati, [0]);
    s = gioca(s, 1); assert.equal(s.turn, 1); assert.equal(s.fermi[0], 0);
    s = gioca(s, 1); assert.equal(s.turn, 0, 'al terzo giro riparte');
  }
  const s = gioca(stato({ pos: [31, 28], turn: 1, fermi: [2, 0], dadi: [1, 2], options }), 1);
  assert.deepEqual(s.fermi, [0, 2]); assert.equal(s.last.scambio.libero, true);
  // senza opzione, o in una partita cominciata prima che ci fosse, si aspetta un altro
  assert.equal(gioca({ ...stato({ pos: [28, 1], dadi }), options: undefined }, 0).fermi[0], -1);
});

test('oca, «Un dado solo»: dalla 53 in poi si lancia un dado; prima e senza opzione due', () => {
  const options = { dado: 'uno' };
  assert.deepEqual([52, 53, 62].map((c) => quantiDadi(options, c)), [2, 1, 1]);
  assert.equal(quantiDadi({}, 62), 2); assert.equal(quantiDadi(undefined, 62), 2); assert.equal(DADO_SOLO_DA, 53);
  let s = gioca(stato({ pos: [60, 1], dadi: [2, 6, 1, 1], options }), 0);
  assert.deepEqual(s.last.dadi, [2]); assert.equal(s.pos[0], 62);
  s = gioca(s, 1);
  assert.deepEqual(s.last.dadi, [1, 1], 'il lancio dopo riparte dalla coppia seguente');
  assert.deepEqual(oca.view(s, 0).quanti, [1, 2]);
  assert.deepEqual(esiti(60, 1).map((e) => e.t), [1, 2, 3, 4, 5, 6]);
  assert.equal(esiti(60, 1).find((e) => e.effetto === 'arrivo').t, 3);
  assert.deepEqual(gioca(stato({ pos: [60, 1], dadi: [2, 6] }), 0).last.dadi, [2, 6]);
});

test('oca: con le opzioni le partite finiscono e si rifanno dal registro', () => {
  for (const options of [{ fermi: 'giri' }, { dado: 'uno' }, { fermi: 'giri', dado: 'uno' }]) for (let k = 1; k <= 30; k++){
    const n = 2 + (k % 7), seed = seedOf(k), m = createMatch(oca, { seats: n, seed, options });
    for (let i = 0; !m.status().over; i++){ assert.ok(i < 5000); m.act(m.status().turn, LANCIA); }
    assert.deepEqual(replay(oca, { seats: n, options, seed, log: m.log() }).state(), m.state());
  }
});

test('oca: che cosa fa ogni tiro (la strada davanti) è lo stesso conto della mossa', () => {
  for (const da of FERMATE) for (const e of esiti(da)){
    const [a, b] = e.dadi || [Math.min(6, e.t - 1), e.t - Math.min(6, e.t - 1)], m = mossa(da, a, b);
    assert.equal(e.a, m.a); assert.equal(e.effetto || null, m.effetto);
  }
  assert.deepEqual(esiti(0).filter((e) => e.t === 9).map((e) => [e.dadi, e.a]), [[[6, 3], 26], [[5, 4], 53]]);
  // chi può finire sulla mia casella: chi è fermo no
  const s = stato({ pos: [31, 28, 27], turn: 1, fermi: [-1, 0, 1], dadi: [1, 1] });
  assert.deepEqual(oca.view(s, 0).arrivano, [{ seat: 1, t: 3 }]);
  assert.deepEqual(oca.view(stato({ pos: [0, 0], dadi: [1, 1] }), 0).arrivano, [], 'al via non si scambia');
});

test('oca: i dadi futuri non escono mai dalla vista (né del tavolo né dei posti); la vista è uguale per tutti', () => {
  const m = createMatch(oca, { seats: 4, seed: seedOf(11) });
  for (let k = 0; k < 12; k++){
    for (const seat of [null, 0, 1, 2, 3]){
      const v = m.view(seat), testo = JSON.stringify(v);
      assert.equal(v.dadi, undefined);
      assert.ok(!testo.includes(JSON.stringify(m.state().dadi.slice(m.state().tiri * 2, m.state().tiri * 2 + 12)).slice(1, -1)), 'i prossimi sei lanci non sono nella vista');
      assert.deepEqual(Object.keys(v).filter((x) => x !== 'seat').sort(), ['arrivato', 'esiti', 'fermi', 'last', 'phase', 'pos', 'quanti', 'seats', 'tiri', 'turn', ...(seat != null ? ['arrivano', 'miei'] : [])].sort());
      if (seat != null){ const { seat: _s, miei, arrivano, ...resto } = v; assert.deepEqual(resto, m.view(null)); }
      // la strada davanti è un conto sul tabellone: con altri dadi preparati la vista è la stessa
      assert.deepEqual(oca.view({ ...m.state(), dadi: m.state().dadi.map((d) => 7 - d) }, seat), v);
    }
    const t = m.status().turn;
    for (let p = 0; p < 4; p++) assert.deepEqual(m.legal(p), p === t ? [LANCIA] : []);
    m.act(t, LANCIA);
    assert.deepEqual(m.view(null).last.dadi, m.state().dadi.slice((m.state().tiri - 1) * 2, m.state().tiri * 2), 'si vede solo il tiro fatto');
  }
});

test('oca: stesso numero di partenza, stessa partita; lo stato è solo JSON; apply non tocca lo stato dato', () => {
  const a = oca.setup({ seats: 5, options: {}, rng: createRng(seedOf(5)) });
  const b = oca.setup({ seats: 5, options: {}, rng: createRng(seedOf(5)) });
  assert.deepEqual(a, b);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  assert.ok(a.dadi.every((d) => Number.isInteger(d) && d >= 1 && d <= 6));
  assert.notDeepEqual(oca.setup({ seats: 5, options: {}, rng: createRng(seedOf(6)) }).dadi, a.dadi);
  const prima = JSON.stringify(a);
  oca.apply(a, a.turn, LANCIA);
  assert.equal(JSON.stringify(a), prima);
});

test('oca: partite intere con il computer da 2 a 8, sempre con un arrivato; una pedina per casella; si rifanno dal registro', () => {
  let lanci = 0, partite = 0, primi = new Set();
  for (let k = 1; k <= 160; k++){
    const n = 2 + (k % 7), seed = seedOf(k);
    const m = createMatch(oca, { seats: n, seed });
    primi.add(m.status().turn);
    for (let i = 0; !m.status().over; i++){
      assert.ok(i < 5000, `partita ${k}: non finisce`);
      const t = m.status().turn;
      m.act(t, chooseMove(m.view(t), m.legal(t)));
      const s = m.state(), occupate = s.pos.filter((c) => c > 0);
      assert.equal(new Set(occupate).size, occupate.length, 'mai due pedine nella stessa casella (tranne il via)');
      s.pos.forEach((c, p) => { if (s.fermi[p] < 0) assert.ok(c === 31 || c === 52); if (s.fermi[p] > 0) assert.equal(c, 19); });
      if (!m.status().over) assert.equal(s.fermi[s.turn], 0, 'non tocca a chi è fermo');
    }
    const r = m.status().result;
    assert.equal(m.state().pos[r.winners[0]], ARRIVO);
    assert.equal(r.ranking.length, n); assert.equal(r.ranking[0], r.winners[0]);
    assert.deepEqual(replay(oca, { seats: n, options: {}, seed, log: m.log() }).state(), m.state());
    lanci += r.tiri; partite++;
  }
  assert.ok(primi.size >= 5, 'chi comincia lo decide la sorte');
  assert.ok(lanci / partite < 400, `lanci a partita: ${Math.round(lanci / partite)}`);
});

test('oca: da 2 a 8 giocatori', () => {
  assert.throws(() => createMatch(oca, { seats: 1, seed: seedOf(1) }), RuleError);
  assert.throws(() => createMatch(oca, { seats: 9, seed: seedOf(1) }), RuleError);
  assert.equal(createMatch(oca, { seats: 8, seed: seedOf(1) }).view(null).pos.length, 8);
});

// ---- la strada (strada.js) e il tabellone (tabellone.js): solo misure e disegni ----
const { LARGA, ALTA, davanti, DAVANTI } = await import('../../games/oca/strada.js');
const { tabelloneSVG, tabelloneURL, DISEGNI } = await import('../../games/oca/tabellone.js');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('oca, tabellone: 63 caselle una dopo l’altra, in senso antiorario, dal basso a sinistra al giardino', () => {
  for (const f of [LARGA, ALTA]){
    assert.equal(f.caselle.length, 64); assert.equal(f.via.length, 8);
    f.caselle.slice(1).forEach((c, i) => assert.equal(c.n, i + 1));
    for (let n = 2; n < ARRIVO; n++) assert.ok(dist(f.caselle[n].ped, f.caselle[n - 1].ped) < f.alta * 2.1, `${f.nome}: la ${n} è accanto alla ${n - 1}`);
    assert.ok(f.caselle[1].ped.y > f.H * .85 && f.caselle[2].ped.x > f.caselle[1].ped.x, 'parte in basso e va a destra: antiorario');
    // tutto dentro il foglio
    for (const c of f.caselle.slice(1)) for (const p of [c.num, c.ped]) assert.ok(p.x > f.num * .55 && p.x < f.W - f.num * .55 && p.y > f.num * .4 && p.y < f.H - f.num * .4, `${f.nome} ${c.n}`);
  }
});

test('oca, tabellone: la pedina non copre il numero della sua casella e due pedine non si toccano mai', () => {
  const viste = Array.from({ length: 52 }, (_, i) => [davanti(i), davanti(i, true)]).flat();
  for (const f of [LARGA, ALTA, ...viste]){
    const cs = f.caselle.filter(Boolean).filter((c) => !OCHE.includes(c.n) && ![6, 42, 58].includes(c.n));   // qui ci si può fermare
    for (const c of cs){
      // il numero come rettangolo (le cifre dei titoli: larghe .6, alte .72 del corpo), la pedina come tondo
      const lungo = String(c.n).length * .3 * f.num, dx = Math.max(0, Math.abs(c.ped.x - c.num.x) - lungo), dy = Math.max(0, Math.abs(c.ped.y - c.num.y) - .36 * f.num);
      assert.ok(Math.hypot(dx, dy) >= f.ped / 2 - 3, `${f.nome} ${c.n}: ${Math.round(Math.hypot(dx, dy))} contro ${f.ped / 2}`);
    }
    const posti = [...cs.map((c) => c.ped), ...(f.via || [])];
    for (let i = 0; i < posti.length; i++) for (let j = 0; j < i; j++) assert.ok(dist(posti[i], posti[j]) >= f.ped, `${f.nome}: due pedine si toccano`);
  }
});

test('oca, tabellone: sulla TV a 1080p numeri e pedine si leggono da tre metri', () => {
  // il disegno largo è quasi in pixel: il panno a 1080p misura 1804 × 790
  assert.ok(LARGA.num >= 40 && LARGA.ped >= 56);
});

test('oca, tabellone: un disegno solo e fermo, leggero, senza animazioni né filtri', () => {
  for (const f of [LARGA, ALTA]){
    const svg = tabelloneSVG(f);
    assert.ok(svg.length < 110000, `${f.nome}: ${svg.length}`);
    assert.doesNotMatch(svg, /<animate|<filter|<style|<script|href=/);
    assert.equal(tabelloneURL(f), tabelloneURL(f)); assert.match(tabelloneURL(f), /^data:image\/svg\+xml/);
  }
});

test('oca, telefono: la strada davanti ha la propria casella e le dodici dopo, al più fino alla 63', () => {
  assert.equal(DAVANTI, 12);
  assert.deepEqual(davanti(20).caselle.map((c) => c.n), Array.from({ length: 13 }, (_, i) => 20 + i));
  assert.equal(davanti(0).caselle[0].n, 0); assert.equal(davanti(62).caselle.at(-1).n, 63); assert.equal(davanti(62).caselle[0].n, 51);
  for (const f of [davanti(30), davanti(30, true)]) for (const c of f.caselle) for (const p of [c.num, c.ped]) assert.ok(p.x > 15 && p.x < f.W - 15 && p.y > 15 && p.y < f.H - 15);
});

// ---- interfaccia: disegna la vista, non applica regole ----
const { default: ui, fotogrammi, scritta, inRiga, notizie } = await import('../../games/oca/ui.js');
const { CORTA } = await import('../../apps/hub/src/coda.js');
const { testoVisibile } = await import('../../apps/hub/src/frasi.js');
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco', 'Gina', 'Ivo'];
function st(m, seat, { tv = 0 } = {}){
  const members = Array.from({ length: m.seats }, (_, i) => ({ id: `g${i}`, name: NOMI[i], bot: null, capo: i === 0, on: true, seat: i }));
  return { t: 'stato', table: { code: 'ABCDE', phase: m.status().over ? 'fine' : 'partita', game: 'oca', options: m.options, members, tv },
    me: seat == null ? null : { id: `g${seat}`, name: NOMI[seat], capo: seat === 0, seat }, view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() };
}
/** Lo stato come lo riceve chi guarda, da uno stato del motore: seat null è la TV; tv: il telefono con la TV accesa. */
function tav(s, seat = null, { tv = 0 } = {}){
  const members = NOMI.slice(0, s.n).map((name, i) => ({ id: `g${i}`, name, bot: null, capo: i === 0, on: true, seat: i }));
  return { t: 'stato', table: { code: 'ABCDE', phase: s.phase === 'over' ? 'fine' : 'partita', game: 'oca', options: {}, members, tv },
    me: seat == null ? null : { id: `g${seat}`, name: NOMI[seat], seat }, view: oca.view(s, seat), legal: oca.legal(s, seat), status: oca.status(s) };
}
const quanti = (h, re) => (h.match(re) || []).length;

test('oca, interfaccia: il tabellone è un’immagine sola, con 63 numeri e una pedina a testa anche al via', () => {
  const m = createMatch(oca, { seats: 8, seed: seedOf(9) }), t = m.status().turn, altro = (t + 1) % 8;
  const tv = ui.table(st(m, null));
  assert.equal(quanti(tv, /<img /g), 1);
  const numeri = [...tv.matchAll(/class="oc-n[^"]*"[^>]*>(\d+|Via)</g)].map((x) => x[1]);
  assert.deepEqual(numeri, [...Array.from({ length: 63 }, (_, i) => String(i + 1)), 'Via']);
  assert.equal(quanti(tv, /data-k="oc-p-/g), 8, 'in otto si vedono tutti');
  assert.equal(new Set([...tv.matchAll(/data-k="oc-p-\d" style="transform:([^;]+)/g)].map((x) => x[1])).size, 8, 'ognuno al suo posto');
  assert.doesNotMatch(ui.hand(st(m, altro)), /data-act="lancia"/);
  assert.deepEqual(ui.act(st(m, t), 'lancia'), LANCIA); assert.equal(ui.act(st(m, altro), 'lancia'), null);
  while (!m.status().over) m.act(m.status().turn, LANCIA);
  const w = m.status().result.winners[0];
  assert.match(ui.result(st(m, w)), /Hai vinto/);
  assert.match(ui.result(st(m, null)), new RegExp(`Vince ${NOMI[w]}`));
  assert.equal(quanti(ui.result(st(m, w)), /<li class="vince/g), 1);
});

test('oca, interfaccia: i dadi si toccano, si tirano con il dito o si lancia con il pulsante; è sempre la stessa mossa', () => {
  const m = createMatch(oca, { seats: 3, seed: seedOf(9) }), t = m.status().turn, altro = (t + 1) % 3;
  for (const tv of [0, 1]){
    const mio = st(m, t, { tv }), suo = st(m, altro, { tv });
    assert.match(ui.hand(mio), /<button class="oc-tira" type="button" data-trascina="dadi" data-act="lancia" aria-label="Lancia i dadi">/);
    assert.match(ui.hand(mio), /<button class="btn oc-lancia" type="button" data-act="lancia">Lancia i dadi<\/button>/);
    assert.match(ui.table(mio), /data-drop="tavolo"/); assert.doesNotMatch(ui.table(suo), /data-drop/);
    assert.deepEqual(ui.bersagli(mio, ['dadi']), ['tavolo']); assert.deepEqual(ui.bersagli(suo, ['dadi']), []); assert.deepEqual(ui.bersagli(mio, ['altro']), []);
    assert.deepEqual(ui.lascia(mio, ['dadi'], 'tavolo'), { action: LANCIA, sel: null });
    assert.equal(ui.lascia(suo, ['dadi'], 'tavolo'), null);
    assert.doesNotMatch(ui.hand(suo), /data-trascina/);
  }
  // i dadi in mano non dicono il numero che uscirà: sono uguali con qualunque dado preparato
  const s = stato({ pos: [10, 1], dadi: [1, 2] });
  assert.equal(ui.hand(tav(s, 0)), ui.hand(tav({ ...s, dadi: [6, 6] }, 0)));
  // con «Un dado solo», dalla 53 in poi in mano ce n'è uno
  const uno = ui.hand(tav(stato({ pos: [55, 1], dadi: [1, 2], options: { dado: 'uno' } }), 0));
  assert.match(uno, />Lancia il dado</); assert.equal(quanti(uno, /class="oc-dado oc-dado/g), 1);
});

test('oca, interfaccia: i fotogrammi fanno prima rotolare i dadi, poi camminare chi ha lanciato, e finiscono sullo stato vero', () => {
  const m = createMatch(oca, { seats: 3, seed: seedOf(4) });
  for (let k = 0; k < 30 && !m.status().over; k++){
    const prima = st(m, 0), primaTv = st(m, null), t = m.status().turn;
    m.act(t, LANCIA);
    const dopo = st(m, 0), l = dopo.view.last, f = fotogrammi(prima, dopo), p = piano(l), passi = f.slice(0, -1).filter((x, i, a) => x.state !== a[i - 1]?.state);
    assert.equal(f.at(-1).state, dopo); assert.equal(f.at(-1).ms, 0); assert.equal(passi.length, p.length);
    assert.ok(f.every((x) => x.ms <= CORTA), 'la coda non ne taglia nessuno');
    assert.equal(f.reduce((s, x) => s + x.ms, 0), durataMossa(l), 'gli stessi tempi di rules.pausa');
    passi.forEach((x, i) => {
      assert.equal(x.state.view.pos[l.seat], p[i].pos); assert.equal(x.state.view.cammina, l.seat);
      assert.deepEqual(x.state.view.pos.filter((_, q) => q !== l.seat), prima.view.pos.filter((_, q) => q !== l.seat), 'gli altri fermi');
      assert.deepEqual(x.state.legal, []); assert.equal(inRiga(x.state), '');
      assert.doesNotMatch(ui.hand(x.state), /data-act="lancia"/);
      assert.doesNotMatch(ui.table(x.state), /oc-turno-/, 'mentre una pedina cammina il turno non c’è');
      ui.table({ ...x.state, table: { ...x.state.table, tv: 1 } });
    });
    // finché i dadi rotolano nessuno dice il numero
    const primo = fotogrammi(primaTv, st(m, null))[0].state;
    assert.doesNotMatch(ui.table(primo), /oc-somma|oc-titolo/); assert.equal(testoVisibile(ui.moment(primo)).includes(`${NOMI[l.seat]} lancia`), true);
    assert.deepEqual(fotogrammi(prima, dopo, false), [{ state: dopo, ms: 0 }], 'con meno movimento arriva subito');
    assert.deepEqual(fotogrammi(dopo, dopo), [{ state: dopo, ms: 0 }], 'lo stesso stato non si rifà');
  }
});

test('oca, interfaccia: una partita cominciata prima del rinnovo si disegna (la vista senza i dati nuovi)', () => {
  const s = gioca(stato({ pos: [10, 13, 0], dadi: [1, 2, 3, 4] }), 0);
  for (const seat of [null, 0, 1]) for (const tv of [0, 1]){
    const x = tav(s, seat, { tv }), { quanti: _q, esiti: _e, miei: _m, arrivano: _a, ...view } = x.view;
    const vecchio = { ...x, view };
    ui.table(vecchio); ui.moment(vecchio); ui.arena(vecchio); ui.hand(vecchio);
  }
});

test('oca, TV: in mezzo al laghetto una scritta sola per tiro, la più importante', () => {
  const dopo = (pos, dadi, fermi, options) => { const x = scritta(tav(gioca(stato({ pos, dadi, fermi, options }), 0))); return x && [x.titolo, x.sotto]; };
  assert.equal(dopo([10, 1], [1, 2]), null, 'il tiro normale non ha scritta');
  assert.deepEqual(dopo([55, 1], [1, 2]), ['Scheletro!', 'Anna torna al via']);
  assert.deepEqual(dopo([50, 1], [1, 3]), ['Scheletro!', 'Anna torna al via'], 'oca e poi scheletro: vince lo scheletro');
  assert.deepEqual(dopo([28, 1], [1, 2]), ['Nel pozzo!', 'Anna aspetta un altro giocatore']);
  assert.deepEqual(dopo([49, 1], [1, 2]), ['In prigione!', 'Anna aspetta un altro giocatore']);
  assert.deepEqual(dopo([28, 1], [1, 2], null, { fermi: 'giri' }), ['Nel pozzo!', 'Anna salta 2 turni']);
  assert.deepEqual(dopo([28, 31], [1, 2], [0, -1]), ['Riparte Bruno!', 'Anna resta nel pozzo'], 'la liberazione si festeggia');
  assert.deepEqual(dopo([10, 13], [1, 2]), ['Scambio!', 'Bruno va alla 10']);
  assert.deepEqual(dopo([0, 11], [5, 6]), ['Scambio!', 'Bruno torna al via']);
  assert.deepEqual(dopo([16, 19], [1, 2], [0, 1]), ['Scambio!', 'Bruno va alla 16'], 'lo scambio vince sulla locanda');
  assert.deepEqual(dopo([16, 1], [1, 2]), ['Locanda', 'Anna salta un turno']);
  assert.deepEqual(dopo([39, 1], [1, 2]), ['Labirinto', 'Anna torna alla 39']);
  assert.deepEqual(dopo([2, 1], [1, 3]), ['Ponte!', 'Anna va alla 12']);
  assert.deepEqual(dopo([60, 1], [3, 2]), ['Oltre la 63', 'Anna torna alla 61']);
  assert.deepEqual(dopo([0, 1], [3, 6]), ['6 e 3!', 'Anna vola alla 26']);
  assert.deepEqual(dopo([7, 1], [1, 1]), ['Oca!', 'Anna arriva alla 11']);
  assert.deepEqual(dopo([61, 1], [1, 1]), ['Arriva Anna!', '']);
  const tutti = gioca(stato({ pos: [31, 49], turn: 1, dadi: [1, 2], fermi: [-1, 0] }), 1);
  assert.deepEqual([scritta(tav(tutti)).titolo, scritta(tav(tutti)).sotto], ['Liberi tutti!', 'Erano tutti fermi']);
  for (const t of Object.values(DISEGNI)) assert.ok(t.length);
});

test('oca, TV: durante la sosta si dice perché la pedina riparte, anche quando torna indietro', () => {
  const soste = (pos, dadi) => { const a = stato({ pos, dadi }); return fotogrammi(tav(a), tav(gioca(a, 0))).filter((f) => f.state.view.passo?.fase === 'tappa').filter((f, i, a) => f.state !== a[i - 1]?.state).map((f) => { const x = scritta(f.state); return `${x.titolo} ${x.sotto}`; }); };
  assert.deepEqual(soste([1, 1], [2, 2]), ['Oca! Ancora 4 per Anna', 'Oca! Ancora 4 per Anna']);
  assert.deepEqual(soste([2, 1], [1, 3]), ['Ponte! Anna va alla 12']);
  // oltre la 63 si torna indietro, e l'oca fa andare ancora indietro
  assert.deepEqual(soste([60, 1], [3, 4]), ['Oca! Anna va indietro di 7']);
});

test('oca, telefono: la stessa cosa in una riga; il tiro normale dice dove si arriva', () => {
  const riga = (pos, dadi) => inRiga(tav(gioca(stato({ pos, dadi }), 0), 1));
  assert.equal(riga([10, 1], [1, 2]), 'Anna arriva alla 13');
  assert.equal(riga([16, 1], [1, 2]), 'Locanda: Anna salta un turno');
  assert.equal(riga([60, 1], [3, 2]), 'Oltre la 63: Anna torna alla 61');
  assert.equal(riga([61, 1], [1, 1]), 'Arriva Anna!');
});

test('oca, telefono con la TV: niente tabellone, la strada davanti con al più due notizie, mai una probabilità', () => {
  const dice = (pos, seat, extra = {}) => notizie(tav(stato({ pos, dadi: [1, 1], ...extra }), seat, { tv: 1 })).map((x) => testoVisibile(x.html).replace(/ ,/g, ','));
  assert.deepEqual(dice([57, 1], 0), ['Con 6 vinci', 'Con 11 torni al via']);
  assert.deepEqual(dice([26, 1], 0), ['Con 6 o 10 voli sull’oca', 'Con 5 cadi nel pozzo']);
  assert.deepEqual(dice([0, 0], 0), ['Con 6 e 3 voli alla 26, con 5 e 4 alla 53', 'Con 5 voli sull’oca']);
  assert.deepEqual(dice([20, 17], 0, { turn: 1 })[0], 'Se Bruno fa 3, ti prende il posto: vai alla 17');
  assert.deepEqual(dice([31, 28], 0, { turn: 1, fermi: [-1, 0] }), ['Ti libera Bruno con 3']);
  assert.deepEqual(dice([31, 40], 0, { turn: 1, fermi: [-1, 0] }), ['Riparti quando un altro giocatore arriva alla 31']);
  assert.deepEqual(dice([31, 40], 0, { turn: 1, fermi: [2, 0] }), ['Salti ancora 2 turni']);
  assert.match(dice([19, 40], 0, { turn: 1, fermi: [1, 0] })[0], /^Salti un turno ?, poi riparti$/);
  const t = ui.table(tav(stato({ pos: [20, 25, 40], dadi: [1, 1] }), 0, { tv: 1 }));
  assert.doesNotMatch(t, /<img |oc-mappa/);
  assert.equal(quanti(t, /<text class="oc-n/g), 13); assert.equal(quanti(t, /data-k="oc-p-/g), 2, 'si vedono le pedine che stanno su quel pezzo di strada');
  const m = createMatch(oca, { seats: 4, seed: seedOf(21) });
  while (!m.status().over){
    for (let p = 0; p < 4; p++){ const n = notizie(st(m, p, { tv: 1 })); assert.ok(n.length <= 2); for (const x of n) assert.doesNotMatch(x.html, /%|probab|undefined|NaN/); }
    m.act(m.status().turn, LANCIA);
  }
});

test('oca, TV: accanto ai dadi la loro somma; prima del primo tiro niente', () => {
  const tv = ui.table(tav(gioca(stato({ pos: [10, 1], dadi: [6, 5] }), 0)));
  assert.match(tv, /class="oc-somma"[^>]*aria-label="in tutto 11"/);
  assert.doesNotMatch(ui.table(tav(stato({ pos: [0, 0], dadi: [1, 1] }))), /oc-somma/);
});

test('oca, TV: nel momento chi salta il turno alla locanda, e con quanto vince chi è vicino', () => {
  // Bruno è alla locanda: Anna tira, Bruno salta, tocca a Carla
  const s = gioca(stato({ pos: [10, 19, 1], dadi: [1, 2], fermi: [0, 1, 0] }), 0);
  assert.deepEqual(s.last.saltati, [1]); assert.equal(s.turn, 2);
  const m = ui.moment(tav(s));
  assert.match(m, /<span class="chi-fa-testo">Tocca a Carla<\/span><\/span> <small>Bruno salta il turno<\/small>$/);
  assert.doesNotMatch(ui.moment(tav(gioca(s, 2))), /salta/, 'il turno dopo non lo dice più');
  // in due, con Bruno nel pozzo: Anna salta il turno della locanda e rigioca; non si scrive «Tocca ad Anna · Anna salta»
  const due = gioca(stato({ pos: [16, 31], dadi: [1, 2], fermi: [0, -1] }), 0);
  assert.deepEqual(due.last.saltati, [0]); assert.equal(due.turn, 0);
  assert.match(ui.moment(tav(due)), /Tocca ad Anna<\/span><\/span>$/);
  const v = tav(s);
  assert.match(ui.moment({ ...v, view: { ...v.view, turn: 0, last: { ...v.view.last, saltati: [1, 2] } } }), /<small>Bruno e Carla saltano il turno<\/small>$/);
  assert.match(ui.moment(tav(stato({ pos: [57, 1], dadi: [1, 1] }))), /<small>vince con 6<\/small>$/);
});

test('oca, TV: la pedina di turno salta una volta quando tocca a lei, le altre no', () => {
  const m = createMatch(oca, { seats: 3, seed: seedOf(4) });
  for (let k = 0; k < 6; k++){
    m.act(m.status().turn, LANCIA);
    const v = st(m, null).view;
    if (v.turn == null) break;
    const tv = ui.table(st(m, null)), salti = [...tv.matchAll(/data-anima="oc-turno-(\d+)"/g)].map((x) => +x[1]);
    assert.deepEqual(salti, [v.tiri]);
    assert.match(tv.split(`data-k="oc-p-${v.turn}"`)[1].split('data-k=')[0], /oc-turno-/, 'è la pedina di chi tocca');
  }
});
