import test from 'node:test';
import assert from 'node:assert/strict';
import oca, { mossa, percorso, durataMossa, OCHE, CASELLE, ARRIVO, MOSSA_MS } from '../../games/oca/rules.js';
import { chooseMove } from '../../games/oca/bot.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const LANCIA = { type: 'lancia' };
/** Uno stato fatto a mano: pedine, a chi tocca, i dadi che usciranno. */
const stato = ({ pos, turn = 0, dadi, fermi }) => ({ n: pos.length, options: {}, phase: 'play', turn, pos, fermi: fermi || pos.map(() => 0), dadi, tiri: 0, last: null, arrivato: null });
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
  assert.deepEqual(s.last.scambio, { seat: 0, a: 28 }); assert.equal(s.turn, 0);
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

test('oca: il movimento sullo schermo passa casella per casella e dura al più MOSSA_MS', () => {
  assert.deepEqual(percorso({ tratti: mossa(2, 1, 3).tratti }), [3, 4, 5, 6, 12]);
  assert.deepEqual(percorso({ tratti: mossa(0, 6, 3).tratti }), [26]);
  for (let da = 0; da < ARRIVO; da++) for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++){
    const m = mossa(da, a, b), p = percorso(m);
    assert.equal(p.at(-1), m.a);
    assert.ok(durataMossa(m) > 0 && durataMossa(m) <= MOSSA_MS);
  }
  const m = createMatch(oca, { seats: 2, seed: seedOf(3) });
  assert.equal(oca.pausa(m.state()), 0);
  m.act(m.status().turn, LANCIA);
  assert.equal(oca.pausa(m.state()), durataMossa(m.state().last));
});

test('oca: i dadi futuri non escono mai dalla vista (né del tavolo né dei posti); la vista è uguale per tutti', () => {
  const m = createMatch(oca, { seats: 4, seed: seedOf(11) });
  for (let k = 0; k < 12; k++){
    for (const seat of [null, 0, 1, 2, 3]){
      const v = m.view(seat), testo = JSON.stringify(v);
      assert.equal(v.dadi, undefined);
      assert.ok(!testo.includes(JSON.stringify(m.state().dadi.slice(m.state().tiri * 2, m.state().tiri * 2 + 12)).slice(1, -1)), 'i prossimi sei lanci non sono nella vista');
      assert.deepEqual(Object.keys(v).filter((x) => x !== 'seat').sort(), ['arrivato', 'fermi', 'last', 'phase', 'pos', 'seats', 'tiri', 'turn']);
      if (seat != null) assert.deepEqual({ ...v, seat: undefined }, { ...m.view(null), seat: undefined });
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

// ---- interfaccia: disegna la vista, non applica regole ----
const { default: ui, SPIRALE, fotogrammi, fatto } = await import('../../games/oca/ui.js');
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco', 'Gina', 'Ivo'];
function st(m, seat, { tv = 0 } = {}){
  const members = Array.from({ length: m.seats }, (_, i) => ({ id: `g${i}`, name: NOMI[i], bot: null, capo: i === 0, on: true, seat: i }));
  return { t: 'stato', table: { code: 'ABCDE', phase: m.status().over ? 'fine' : 'partita', game: 'oca', options: m.options, members, tv },
    me: seat == null ? null : { id: `g${seat}`, name: NOMI[seat], capo: seat === 0, seat }, view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() };
}

test('oca, interfaccia: la spirale ha 63 caselle tutte diverse, ognuna accanto alla precedente, la 63 al centro', () => {
  assert.equal(SPIRALE.length, 64);
  assert.equal(new Set(SPIRALE.slice(1).map((p) => `${p.c},${p.r}`)).size, 63);
  for (let n = 2; n <= 63; n++) assert.equal(Math.abs(SPIRALE[n].c - SPIRALE[n - 1].c) + Math.abs(SPIRALE[n].r - SPIRALE[n - 1].r), 1, `la ${n} tocca la ${n - 1}`);
  assert.deepEqual(SPIRALE[1], { c: 0, r: 6 }); assert.equal(SPIRALE[63].r, 3);
});

test('oca, interfaccia: tabellone con 63 caselle e una pedina a testa; il pulsante solo a chi tocca; con la TV niente tabellone sul telefono', () => {
  const m = createMatch(oca, { seats: 8, seed: seedOf(9) });
  const t = m.status().turn, altro = (t + 1) % 8;
  const tv = ui.table(st(m, null));
  assert.equal((tv.match(/class="oc-c /g) || []).length, 63);
  assert.equal((tv.match(/data-k="oc-p-/g) || []).length, 8);
  assert.equal((tv.match(/oc-al-via/g) || []).length, 8);
  assert.match(ui.hand(st(m, t)), /data-act="lancia"/); assert.match(ui.hand(st(m, t)), /Tocca a te/);
  assert.doesNotMatch(ui.hand(st(m, altro)), /data-act="lancia"/);
  assert.deepEqual(ui.act(st(m, t), 'lancia'), LANCIA); assert.equal(ui.act(st(m, altro), 'lancia'), null);
  assert.match(ui.table(st(m, t)), /oc-spirale/);
  assert.doesNotMatch(ui.table(st(m, t, { tv: 1 })), /oc-spirale/);
  m.act(t, LANCIA);
  assert.match(ui.hand(st(m, t)), /class="oc-dado"/);
  assert.match(ui.table(st(m, null)), /class="oc-dado"/);
  while (!m.status().over) m.act(m.status().turn, LANCIA);
  const w = m.status().result.winners[0];
  assert.match(ui.result(st(m, w)), /Hai vinto/);
  assert.match(ui.result(st(m, null)), new RegExp(`Vince ${NOMI[w]}`));
  assert.equal((ui.result(st(m, w)).match(/<li class="vince/g) || []).length, 1);
});

test('oca, interfaccia: i fotogrammi fanno camminare solo chi ha lanciato, casella per casella, e finiscono sullo stato vero', () => {
  const m = createMatch(oca, { seats: 3, seed: seedOf(4) });
  for (let k = 0; k < 30 && !m.status().over; k++){
    const prima = st(m, 0), t = m.status().turn;
    m.act(t, LANCIA);
    const dopo = st(m, 0), l = dopo.view.last, f = fotogrammi(prima, dopo), p = percorso(l);
    assert.equal(f.at(-1).state, dopo); assert.equal(f.at(-1).ms, 0);
    assert.equal(f.length, Math.max(1, p.length));
    assert.ok(f.reduce((s, x) => s + x.ms, 0) <= MOSSA_MS + f.length);
    f.slice(0, -1).forEach((x, i) => {
      assert.equal(x.state.view.pos[l.seat], p[i]);
      assert.deepEqual(x.state.view.pos.filter((_, q) => q !== l.seat), prima.view.pos.filter((_, q) => q !== l.seat), 'gli altri fermi');
      assert.deepEqual(x.state.legal, []); assert.equal(x.state.view.cammina, l.seat);
      assert.equal(fatto(x.state), '', 'che cosa è successo si dice all’arrivo');
      assert.doesNotMatch(ui.hand(x.state), /data-act="lancia"/);
    });
    assert.deepEqual(fotogrammi(prima, dopo, false), [{ state: dopo, ms: 0 }], 'con meno movimento arriva subito');
    assert.deepEqual(fotogrammi(dopo, dopo), [{ state: dopo, ms: 0 }], 'lo stesso stato non si rifà');
  }
});

test('oca, interfaccia: che cosa è successo, in poche parole', () => {
  const con = (s) => ({ table: { members: NOMI.slice(0, 2).map((name, seat) => ({ name, seat })) }, view: oca.view(s, null) });
  assert.equal(fatto(con(gioca(stato({ pos: [7, 1], dadi: [1, 1] }), 0))), 'Oca: ancora 2');
  assert.equal(fatto(con(gioca(stato({ pos: [2, 1], dadi: [1, 3] }), 0))), 'Ponte: vai alla casella 12');
  assert.equal(fatto(con(gioca(stato({ pos: [0, 1], dadi: [3, 6] }), 0))), '6 e 3: alla 26');
  assert.equal(fatto(con(gioca(stato({ pos: [60, 1], dadi: [3, 2] }), 0))), 'Oltre la 63: torna indietro');
  assert.equal(fatto(con(gioca(stato({ pos: [10, 13], dadi: [1, 2] }), 0))), 'Bruno va alla 10');
  assert.equal(fatto(con(gioca(stato({ pos: [55, 1], dadi: [1, 2] }), 0))), 'Scheletro: da capo');
  for (const t of ['Oca: ancora 2', 'Locanda: salta un turno', 'Tutti fermi: liberi tutti']) assert.ok(t.split(' ').length <= 5);
});

// ---- regia della TV (13 §5) ----
const { testoVisibile } = await import('../../apps/hub/src/frasi.js');
/** Lo stato come lo riceve chi guarda, da uno stato del motore: seat null è la TV; tv: il telefono con la TV accesa. */
function tav(s, seat = null, { tv = 0 } = {}){
  const members = NOMI.slice(0, s.n).map((name, i) => ({ id: `g${i}`, name, bot: null, capo: i === 0, on: true, seat: i }));
  return { t: 'stato', table: { code: 'ABCDE', phase: s.phase === 'over' ? 'fine' : 'partita', game: 'oca', options: {}, members, tv },
    me: seat == null ? null : { id: `g${seat}`, name: NOMI[seat], seat }, view: oca.view(s, seat), legal: oca.legal(s, seat), status: oca.status(s) };
}
const segni = (h) => [...String(h).matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)].map(([, a]) => {
  const at = (k) => a.match(new RegExp(`data-${k}="([^"]*)"`))?.[1];
  return { livello: Number(at('livello')), titolo: at('titolo'), sotto: at('sotto') ?? '', figura: at('figura') ?? '', icona: at('icona') ?? '', chiave: at('k') };
});
/** Il segno del tiro: dove sta (la pedina di chi ha tirato) e che cosa dice. */
function scenaDi(s, seat = s.last.seat){
  const tv = ui.table(tav(s));
  const ped = tv.split(`data-k="oc-p-${seat}"`)[1].split('</span><span class="oc-ped')[0].split('</div>')[0];
  assert.deepEqual(segni(tv.split('<div class="oc-tiro">')[1].split('</div>')[0]), [], 'mai sui dadi');
  const tutti = segni(tv).filter((x) => x.titolo !== 'Liberi tutti');
  assert.ok(tutti.length <= 1, 'una scena per tiro');
  if (tutti.length) assert.deepEqual(segni(ped).filter((x) => x.titolo !== 'Liberi tutti'), tutti, 'accanto alla pedina di chi ha tirato');
  return tutti[0] || null;
}

test('oca, TV: una scena per tiro, la più importante, accanto alla pedina di chi ha tirato', () => {
  const tiro = (pos, dadi, fermi) => gioca(stato({ pos, dadi, fermi }), 0);
  const vede = (s) => { const x = scenaDi(s); return x && [x.titolo, x.livello, x.sotto, x.figura || x.icona]; };
  assert.equal(vede(tiro([10, 1], [1, 2])), null, 'il tiro normale non ha scena');
  assert.deepEqual(vede(tiro([55, 1], [1, 2])), ['Scheletro!', 3, 'Anna torna al via', '']);
  assert.deepEqual(vede(tiro([50, 1], [1, 3])), ['Scheletro!', 3, 'Anna torna al via', ''], 'oca e poi scheletro: vince lo scheletro');
  assert.deepEqual(vede(tiro([28, 1], [1, 2])), ['Pozzo', 2, 'Anna', 'gabbia']);
  assert.deepEqual(vede(tiro([49, 1], [1, 2])), ['Prigione', 2, 'Anna', 'gabbia']);
  assert.deepEqual(vede(tiro([28, 31], [1, 2], [0, -1])), ['Pozzo', 2, 'Anna', 'gabbia'], 'il pozzo vince sullo scambio');
  assert.deepEqual(vede(tiro([10, 13], [1, 2])), ['Scambio', 2, 'Anna e Bruno', 'scambia']);
  assert.deepEqual(vede(tiro([16, 19], [1, 2], [0, 1])), ['Scambio', 2, 'Anna e Bruno', 'scambia'], 'lo scambio vince sulla locanda');
  assert.deepEqual(vede(tiro([16, 1], [1, 2])), ['Locanda', 2, 'Anna', 'gabbia']);
  assert.deepEqual(vede(tiro([39, 1], [1, 2])), ['Labirinto', 2, 'Anna', '']);
  assert.deepEqual(vede(tiro([2, 1], [1, 3])), ['Ponte', 2, 'Anna', '']);
  assert.deepEqual(vede(tiro([60, 1], [3, 2])), ['Oltre la 63', 2, 'Anna', '']);
  assert.deepEqual(vede(tiro([0, 1], [3, 6])), ['6 e 3', 2, 'Anna', 'dado']);
  assert.deepEqual(vede(tiro([0, 1], [4, 5])), ['5 e 4', 2, 'Anna', 'dado']);
  assert.deepEqual(vede(tiro([7, 1], [1, 1])), ['Oca!', 2, 'Anna', 'oca']);
  assert.deepEqual(vede(tiro([61, 1], [1, 1])), ['Arrivo!', 3, 'Anna', 'traguardo']);
  // la chiave è del tiro; mentre la pedina cammina il segno non c'è ancora
  const s = tiro([7, 1], [1, 1]);
  assert.equal(scenaDi(s).chiave, `scena-oc-${s.tiri}`);
  for (const f of fotogrammi(tav(stato({ pos: [7, 1], dadi: [1, 1] })), tav(s)).slice(0, -1)) assert.deepEqual(segni(ui.table(f.state)), []);
  // il telefono con la TV non ha il tabellone: il segno sta nella riga di chi ha tirato
  const tel = ui.table(tav(s, 1, { tv: 1 }));
  assert.equal(segni(tel.split('<ol class="oc-posti">')[1].split('</li>')[0]).length, 1);
});

test('oca, TV: «Liberi tutti» quando tutti erano fermi, insieme alla scena del tiro', () => {
  const s = gioca(stato({ pos: [31, 49], turn: 1, dadi: [1, 2], fermi: [-1, 0] }), 1);
  assert.equal(s.last.liberi, true);
  const tv = ui.table(tav(s));
  assert.deepEqual(segni(tv).map((x) => [x.titolo, x.livello]), [['Liberi tutti', 2], ['Prigione', 2]]);
  assert.match(tv, /<div class="oc-lato">\s*<div class="oc-tiro">[\s\S]*?<\/div>\s*<i class="scena-segno evento"[^>]*data-titolo="Liberi tutti"/, 'accanto all’elenco dei posti');
  assert.equal(scenaDi(s).titolo, 'Prigione');
});

test('oca, TV: accanto ai dadi la loro somma, ferma; la riga di che cosa è successo non copre la scena', () => {
  const s = gioca(stato({ pos: [10, 1], dadi: [6, 5] }), 0);
  const tv = ui.table(tav(s));
  assert.match(tv, /<span class="oc-dadi" data-evita data-k="oc-dadi-1">[\s\S]*?<\/svg><\/span><b class="oc-somma" role="img" aria-label="in tutto 11"><span class="oc-uguale" aria-hidden="true">=<\/span>11<\/b><\/span>/);
  assert.match(tv, /<p class="oc-fatto" data-evita>/);
  assert.doesNotMatch(ui.hand(tav(s, 0)), /oc-somma/, 'sul telefono i dadi e basta');
  assert.doesNotMatch(ui.table(tav(stato({ pos: [0, 0], dadi: [1, 1] }))), /oc-somma/, 'prima del primo tiro niente');
});

test('oca, TV: nel momento chi salta il turno alla locanda', () => {
  // Bruno è alla locanda: Anna tira, Bruno salta, tocca a Carla
  const s = gioca(stato({ pos: [10, 19, 1], dadi: [1, 2], fermi: [0, 1, 0] }), 0);
  assert.deepEqual(s.last.saltati, [1]); assert.equal(s.turn, 2);
  const m = ui.moment(tav(s));
  assert.match(m, /<span class="chi-fa-testo">Tocca a Carla<\/span><\/span> <small>Bruno salta il turno<\/small>$/);
  assert.equal(testoVisibile(m), 'C Tocca a Carla Bruno salta il turno');
  // il turno dopo non lo dice più
  assert.doesNotMatch(ui.moment(tav(gioca(s, 2))), /salta/);
  // in due, con Bruno nel pozzo: Anna salta il turno della locanda e rigioca; non si scrive «Tocca ad Anna · Anna salta»
  const due = gioca(stato({ pos: [16, 31], dadi: [1, 2], fermi: [0, -1] }), 0);
  assert.deepEqual(due.last.saltati, [0]); assert.equal(due.turn, 0);
  assert.match(ui.moment(tav(due)), /Tocca ad Anna<\/span><\/span>$/);
  // più nomi (non succede con una sola locanda, ma la frase regge)
  const v = tav(s);
  assert.match(ui.moment({ ...v, view: { ...v.view, turn: 0, last: { ...v.view.last, saltati: [1, 2] } } }), /<small>Bruno e Carla saltano il turno<\/small>$/);
});

test('oca, TV: la pedina di turno salta una volta quando tocca a lei, le altre no', () => {
  const m = createMatch(oca, { seats: 3, seed: seedOf(4) });
  for (let k = 0; k < 6; k++){
    const prima = st(m, null), t = m.status().turn;
    m.act(t, LANCIA);
    const dopo = st(m, null), v = dopo.view;
    if (v.turn == null) break;
    const tv = ui.table(dopo);
    const salti = [...tv.matchAll(/data-k="oc-p-(\d)"[^>]*><span class="anima-una au-salta" data-anima="oc-turno-(\d+)"/g)].map((x) => [+x[1], +x[2]]);
    assert.deepEqual(salti, [[v.turn, v.tiri]], 'solo la pedina di chi tocca, con la chiave del tiro');
    for (const f of fotogrammi(prima, dopo).slice(0, -1)) assert.doesNotMatch(ui.table(f.state), /au-salta/, 'mentre una pedina cammina il turno non c’è');
  }
});
