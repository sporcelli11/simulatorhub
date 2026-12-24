// Asino · prove del motore, delle viste (niente carte altrui, mai l'ordine delle carte offerte), del computer e
// dell'interfaccia. Regole: games/asino/rules.js (Wikipedia in italiano, letta il 10/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import game, { CARTA, FISSA, PUNTA_MAX, PROPOSTE, VOTO_MS } from '../../games/asino/rules.js';
import { chooseMove } from '../../games/asino/bot.js';
import ui, { IN_FILA } from '../../games/asino/ui.js';
import { TEMPI, tempoPesca, tempoVolo, tempoFinale } from '../../games/asino/tempi.js';
import { PENITENZE, penitenzaLui, penitenzaTu } from '../../games/asino/penitenze.js';
import { GAMES } from '../../games/index.js';
import { createTable, handle } from '../../services/table/src/table.js';
import { createMatch, replay, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40, rankOf } from '../../packages/engine/src/cards.js';
import { raccogli, manoVista, mostraCarte } from '../../games/carte-date.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const NAMES = ['Anna', 'Bruno', '<b>Pino', 'Dora', 'Elio', 'Fede', 'Gino', 'Lia'];
/** Lo stato come lo riceve l'interfaccia: la vista del posto (null = TV), le sue mosse, i nomi. */
const stFor = (m, seat) => ({
  view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status(), me: seat == null ? null : { seat },
  table: { members: Array.from({ length: m.seats }, (_, i) => ({ seat: i, name: NAMES[i], id: `m${i}` })) },
});
const tutte = (s) => [...s.hands.flat(), ...s.pairs.flat(2), s.removed];
function controlla(s){
  const all = tutte(s);
  assert.equal(all.length, 40, 'le carte sono sempre 40');
  assert.equal(new Set(all).size, 40, 'nessuna carta doppia');
  for (const [p, h] of s.hands.entries()){
    const libere = h.filter((c) => c !== s.fissa).map(rankOf);
    assert.equal(new Set(libere).size, libere.length, `posto ${p}: nessuna coppia resta in mano`);
  }
  for (const pp of s.pairs) for (const [a, b] of pp){ assert.equal(rankOf(a), rankOf(b), 'una coppia ha lo stesso valore'); assert.ok(a !== s.fissa && b !== s.fissa, 'la carta fissa non fa coppia'); }
}
/** Uno stato a mano: le mani date, il turno a `turn` che pesca da `from`, le carte offerte nell'ordine della mano. */
const stato = ({ hands, turn = 0, from = hands.length - 1, fissa = null, ...over }) => ({ n: hands.length, options: { carta: CARTA.caso }, phase: 'gioco', dealer: hands.length - 1,
  turn, from, offer: hands[from].slice(), moveNo: 0, fissa, removed: 'D1', dealt: hands, hands, pairs: hands.map(() => []), safe: [], last: null, rng: createRng(SEED).state(), ...over });
const pesca = (pos) => ({ type: 'pesca', pos });
const punta = (pos) => ({ type: 'punta', pos });
function finisci(m, pick = (l) => l[0], each = () => {}){
  let guard = 0;
  while (!m.status().over){ const t = m.status().turn; m.act(t, pick(m.legal(t), t)); each(m); assert.ok(++guard < 2000, 'la partita non finisce'); }
  return m.status().result;
}

test('asino: preparazione da 2 a 8 — una carta tolta, tutte le altre date una per volta, coppie scartate, comincia chi ha più carte', () => {
  for (let n = 2; n <= 8; n++) for (let k = 0; k < 20; k++){
    const s = createMatch(game, { seats: n, seed: seedOf(n * 100 + k) }).state();
    controlla(s);
    const date = s.dealt.map((h) => h.length);
    assert.equal(date.reduce((a, b) => a + b, 0), 39);
    assert.ok(Math.max(...date) - Math.min(...date) <= 1, 'al più una carta in meno');
    assert.deepEqual(date, date.slice().sort((a, b) => b - a), 'le carte in più ai primi posti');
    const quante = s.hands.map((h) => h.length), most = Math.max(...quante);
    assert.equal(s.turn, quante.indexOf(most), 'comincia chi ha più carte; a pari il primo dopo il mazziere');
    assert.equal(s.dealer, n - 1);
    assert.deepEqual([...s.offer].sort(), [...s.hands[s.from]].sort(), 'le carte offerte sono la mano di chi sta a sinistra');
    for (let p = 0; p < n; p++) assert.equal(s.safe.includes(p), quante[p] === 0, 'chi scarta tutto è subito salvo');
  }
  for (const n of [1, 9]) assert.throws(() => createMatch(game, { seats: n, seed: SEED }), RuleError);
  assert.throws(() => createMatch(game, { seats: 3, seed: SEED, options: { carta: 'uomo nero' } }), RuleError);
});

test('asino: si pesca da sinistra (da chi ha appena giocato), il turno va a destra, la coppia si scarta', () => {
  const s = stato({ hands: [['D2', 'C5'], ['S7', 'B9'], ['S2', 'C9', 'D4']], turn: 0, from: 2 });
  assert.deepEqual(game.legal(s, 0), [pesca(0), pesca(1), pesca(2), punta(0), punta(1), punta(2)]);
  assert.deepEqual(game.legal(s, 1), []);
  assert.throws(() => game.apply(s, 1, pesca(0)), (e) => e instanceof RuleError && e.code === 'turno');
  assert.throws(() => game.apply(s, 0, pesca(3)), RuleError);
  assert.throws(() => game.apply(s, 0, { type: 'scarta' }), RuleError);
  const a = game.apply(s, 0, pesca(0));                           // S2: coppia con D2
  assert.deepEqual(a.hands, [['C5'], ['S7', 'B9'], ['C9', 'D4']]);
  assert.deepEqual(a.pairs[0], [['D2', 'S2']]);
  assert.deepEqual([a.turn, a.from], [1, 0], 'tocca a destra, che pesca da chi ha appena giocato');
  assert.deepEqual(a.last, { n: 1, seat: 0, from: 2, pos: 0, card: 'S2', pair: ['D2', 'S2'], salvi: [], mirato: false });
  assert.deepEqual(s.hands[0], ['D2', 'C5'], 'apply non modifica lo stato dato');
  const b = game.apply(s, 0, pesca(2));                           // D4: niente coppia
  assert.deepEqual(b.hands[0], ['D2', 'D4', 'C5']);
  assert.equal(b.last.pair, null);
  assert.equal(JSON.stringify(b), JSON.stringify(JSON.parse(JSON.stringify(b))), 'stato solo JSON');
});

test('asino: chi finisce le carte è salvo e si salta; chi resta con l’ultima è l’asino', () => {
  // 0 pesca l'unica carta di 2 (salvo 2) e fa coppia (salvo 0): resta 1 con la carta spaiata
  const s = stato({ hands: [['D2'], ['B9'], ['S2']], turn: 0, from: 2 });
  const a = game.apply(s, 0, pesca(0));
  assert.equal(a.phase, 'over');
  assert.deepEqual(a.safe, [2, 0], 'prima chi ha dato la carta, poi chi ha pescato');
  assert.deepEqual(game.status(a), { over: true, turn: null, result: { winners: [2, 0], ranking: [2, 0, 1], loser: 1, asino: 'B9', removed: 'D1', pairs: [1, 0, 0], draw: false } });
  assert.throws(() => game.apply(a, 1, pesca(0)), (e) => e.code === 'finita');
  // il salvo si salta: dopo 0 tocca a 2 (1 non ha carte), che pesca da 0
  const t = stato({ hands: [['D2', 'C5'], [], ['S3', 'D4'], ['S2', 'C4', 'B6']], turn: 0, from: 3, safe: [1] });
  const u = game.apply(t, 0, pesca(1));
  assert.deepEqual([u.turn, u.from], [2, 0]);
  // chi dà l'ultima carta è salvo; chi pesca dopo salta lui
  const w = stato({ hands: [['D2', 'C5'], ['S7'], ['S3', 'D4']], turn: 2, from: 1 });
  const x = game.apply(w, 2, pesca(0));
  assert.deepEqual(x.safe, [1]);
  assert.deepEqual([x.turn, x.from], [0, 2]);
});

test('asino: le carte offerte si mescolano a ogni turno, in modo deterministico; la posizione non è quella della mano', () => {
  let diverso = 0;
  for (let k = 0; k < 30; k++){
    const m = createMatch(game, { seats: 3, seed: seedOf(k) }), m2 = createMatch(game, { seats: 3, seed: seedOf(k) });
    assert.deepEqual(m.state(), m2.state(), 'stesso seme, stesso stato');
    finisci(m, (l) => l[l.length - 1], () => {
      const s = m.state();
      if (s.phase === 'over') return;
      assert.deepEqual([...s.offer].sort(), [...s.hands[s.from]].sort());
      if (s.offer.join() !== s.hands[s.from].join()) diverso++;
    });
  }
  assert.ok(diverso > 50, 'l’ordine offerto non è quello della mano ordinata');
});

test('asino: varianti — vecia (fante di spade), gatto mammone (tre di bastoni), ciuccio (un cavallo)', () => {
  assert.deepEqual(FISSA, { vecia: 'S8', gatto: 'B3' });
  for (let k = 0; k < 60; k++) for (const n of [2, 4, 7]){
    for (const carta of [CARTA.vecia, CARTA.gatto]){
      const m = createMatch(game, { seats: n, seed: seedOf(k * 10 + n), options: { carta } });
      const f = FISSA[carta], s = m.state();
      assert.ok(s.removed !== f && rankOf(s.removed) === rankOf(f), 'si toglie un’altra carta dello stesso valore');
      const r = finisci(m, (l) => l[k % l.length], () => controlla(m.state()));
      assert.equal(r.asino, f, 'l’asino è sempre la carta fissa');
    }
    const c = createMatch(game, { seats: n, seed: seedOf(k * 10 + n), options: { carta: CARTA.ciuccio } });
    assert.equal(rankOf(c.state().removed), 9, 'si toglie un cavallo');
    assert.equal(rankOf(finisci(c).asino), 9, 'l’asino è un cavallo');
    const b = createMatch(game, { seats: n, seed: seedOf(k * 10 + n) });
    const tolta = b.state().removed;
    assert.equal(rankOf(finisci(b).asino), rankOf(tolta), 'di base l’asino è la gemella della carta tolta');
  }
  // la carta fissa non fa coppia nemmeno con un altro fante in mano
  const s = stato({ hands: [['S8', 'C5'], ['D5', 'B9'], ['C8', 'D9']], turn: 0, from: 2, fissa: 'S8' });
  const a = game.apply(s, 0, pesca(0));
  assert.deepEqual(a.hands[0], ['C5', 'C8', 'S8']);
  assert.equal(a.last.pair, null);
});

test('asino: viste — la TV e gli altri telefoni non vedono mai le mani, l’ordine offerto, la carta pescata, la carta tolta', () => {
  for (let n = 2; n <= 8; n++) for (const carta of game.options.carta.values){
    const m = createMatch(game, { seats: n, seed: seedOf(n), options: { carta } });
    const guarda = () => {
      const s = m.state(), over = s.phase === 'over';
      const pubbliche = new Set(s.pairs.flat(2));
      if (s.fissa) pubbliche.add(s.fissa);                           // la variante dice qual è, non chi ce l'ha
      for (const seat of [null, ...s.hands.keys()]){
        const v = m.view(seat), txt = JSON.stringify(v);
        assert.ok(!('offer' in v) && !('hands' in v) && !('rng' in v) && !('dealt' in v), 'niente stato nascosto nella vista');
        assert.equal(v.offerCount, s.offer.length);
        if (over){ assert.equal(v.removed, s.removed); continue; }
        assert.equal(v.removed, null, 'la carta tolta solo alla fine');
        const sue = new Set(seat == null ? [] : s.hands[seat]);
        // la carta appena pescata o data: la conoscono chi l'ha presa e chi l'ha data
        if (seat != null && s.last && (seat === s.last.seat || seat === s.last.from)) sue.add(s.last.card);
        for (const c of deck40()) if (!pubbliche.has(c) && !sue.has(c)) assert.ok(!txt.includes(`"${c}"`), `posto ${seat}: vede ${c}`);
        if (seat == null) assert.equal(v.hand, undefined);
        else assert.deepEqual(v.hand, s.hands[seat]);
        if (seat == null || (s.last && seat !== s.last.seat && seat !== s.last.from)) assert.ok(!v.last || !('card' in v.last), 'la carta pescata non è pubblica');
        // l'interfaccia: nessuna faccia che non sia pubblica o tua
        const html = ui.table(stFor(m, seat)) + (seat == null ? '' : ui.hand(stFor(m, seat)));
        for (const c of deck40()) if (!pubbliche.has(c) && !sue.has(c)) assert.ok(!html.includes(`="${c}"`), `posto ${seat}: disegna ${c}`);
      }
    };
    guarda();
    finisci(m, (l) => l[(l.length * 7 + n) % l.length], guarda);
  }
});

test('asino: partite intere a caso e con il computer, da 2 a 8, e replay', () => {
  for (let n = 2; n <= 8; n++) for (let k = 0; k < 25; k++){
    const seed = seedOf(n * 1000 + k), rng = createRng(seedOf(k + 5));
    const m = createMatch(game, { seats: n, seed });
    const r = finisci(m, (legal, t) => {
      const mv = chooseMove(m.view(t), legal, { level: ['facile', 'normale', 'bravo'][k % 3], rnd: rng.next });
      assert.ok(legal.some((a) => JSON.stringify(a) === JSON.stringify(mv)), 'il computer sceglie una mossa valida');
      return mv;
    }, () => controlla(m.state()));
    assert.equal(r.winners.length, n - 1, 'tutti salvi tranne uno');
    assert.ok(!r.winners.includes(r.loser));
    assert.deepEqual([...r.ranking].sort(), [...Array(n).keys()]);
    assert.equal(r.pairs.reduce((a, b) => a + b, 0), 19, '19 coppie scartate');
    assert.deepEqual(replay(game, { seats: n, seed, log: m.log() }).status(), m.status(), 'il replay dà lo stesso risultato');
  }
  assert.equal(chooseMove({}, []), null);
});

/** Lo stato come lo riceve uno schermo, da uno stato a mano (stato()). */
const stDi = (s, seat = null) => ({ view: game.view(s, seat), legal: seat == null ? [] : game.legal(s, seat), status: game.status(s), me: seat == null ? null : { seat },
  table: { phase: s.phase === 'over' ? 'fine' : 'partita', members: Array.from({ length: s.n }, (_, i) => ({ seat: i, name: NAMES[i], id: `m${i}` })) } });

test('asino: interfaccia — chi pesca tocca le carte coperte: il primo tocco alza, un altro cambia, «Prendi» o il secondo tocco prende', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  const s = m.state(), t = s.turn, altro = s.from, terzo = [0, 1, 2, 3].find((p) => p !== t && p !== altro);
  const st = stFor(m, t), h = ui.table(st);
  assert.equal((h.match(/data-act="dito-\d+"/g) || []).length, s.offer.length, 'una carta coperta per posizione');
  assert.ok(!/data-act="prendi"/.test(h), 'senza una carta alzata non si prende');
  assert.match(h, /Pesca da /);
  assert.match(ui.hand(st), /Tocca a te/);
  for (const c of s.hands[t]) assert.ok(ui.hand(st).includes(`data-card="${c}"`), 'la tua mano');
  assert.deepEqual(ui.act(st, 'dito-1'), { action: punta(1), sel: { dito: 1, n: 0 } });
  const sel = { dito: 1, n: 0 };
  assert.match(ui.table(st, sel), /data-act="prendi"/, 'la carta si alza subito, senza aspettare il tavolo');
  assert.equal((ui.table(st, sel).match(/as-su"/g) || []).length, 1);
  assert.deepEqual(ui.act(st, 'dito-0', sel).action, punta(0), 'si può cambiare idea');
  assert.deepEqual(ui.act(st, 'dito-1', sel), pesca(1), 'un secondo tocco sulla stessa la prende');
  assert.deepEqual(ui.act(st, 'prendi', sel), pesca(1));
  assert.equal(ui.act(st, 'prendi'), null);
  assert.equal(ui.act(st, `dito-${s.offer.length}`), null, 'una posizione che non c’è');
  assert.equal(ui.act(st, 'altro'), null);
  // il dito resta finché tocca a te e nessuno ha pescato
  assert.equal(ui.keep(st, sel), sel);
  assert.equal(ui.keep(stFor(m, altro), sel), null);
  assert.equal(ui.keep(st, { dito: 1, n: 7 }), null, 'il dito di un turno passato non vale');
  // finiti gli spostamenti raccontati agli altri la carta si alza solo qui, e si pesca lo stesso
  const senza = { ...st, legal: st.legal.filter((a) => a.type === 'pesca') };
  assert.deepEqual(ui.act(senza, 'dito-0'), { action: null, sel: { dito: 0, n: 0 } });
  for (const p of [altro, terzo]){
    assert.equal(ui.act(stFor(m, p), 'dito-0'), null, 'non è il suo turno');
    assert.ok(!/data-act="(dito|prendi)/.test(ui.table(stFor(m, p))), 'fuori turno niente da toccare');
  }
  assert.ok(!/data-act=/.test(ui.table({ ...st, legal: [] })), 'senza mosse valide niente da toccare: l’interfaccia non applica regole');
  const tv = ui.table(stFor(m, null));
  assert.ok(!/data-act=/.test(tv));
  assert.ok(ui.table(stFor(m, 0)).includes('&lt;b&gt;Pino') && !tv.includes('<b>Pino'), 'i nomi sono protetti');
  assert.equal((tv.match(/class="as-posto/g) || []).length, 4);
  assert.equal((ui.table(stFor(m, 0)).match(/class="as-posto/g) || []).length, 3, 'sul telefono il tuo posto non c’è');
  assert.match(ui.moment(stFor(m, null)), /Tocca a.*pesca da/);
  assert.match(ui.conti(stFor(m, 0)), /in mano/);
  assert.match(ui.hand(stFor(m, null)), /Stai guardando la partita/);
  // tante carte: sul telefono due file, così ognuna si tocca; sulla TV una fila sola
  const tante = stato({ hands: [['D2'], ['S7'], ['D1', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9']], turn: 0, from: 2 });
  assert.ok(tante.offer.length > IN_FILA);
  assert.equal((ui.table(stDi(tante, 0)).match(/class="as-fila"/g) || []).length, 2 );
  assert.equal(ui.table(stDi(tante)).split('as-chi-pesca')[0].match(/class="as-fila"/g).length, 1);
});

test('asino: interfaccia — tutte le fasi con ogni numero di giocatori, fino al risultato; niente parole di denaro', () => {
  for (let n = 2; n <= 8; n++){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 40) });
    let html = '';
    const disegna = () => { for (const seat of [null, ...Array(n).keys()]){ const st = stFor(m, seat); html += ui.table(st) + ui.hand(st) + ui.moment(st) + (seat != null ? ui.conti(st) : ''); } };
    disegna();
    const r = finisci(m, (l) => l[0], disegna);
    assert.match(html, /Sei salvo/);
    if (n > 2) assert.match(html, /ti ha preso/);   // in due, dopo che ti hanno preso una carta tocca a te
    const tv = ui.table(stFor(m, null));
    assert.match(tv, /L’asino è /);
    assert.ok(tv.includes(`data-card="${r.asino}"`), 'alla fine la TV mostra la carta dell’asino');
    assert.match(ui.result(stFor(m, null)), /La carta dell’asino.*Carta tolta/s);
    assert.match(ui.result(stFor(m, r.loser)), /<h2 class="fine-titolo">Sei l’asino<\/h2>/);
    const fine = ui.result(stFor(m, r.winners[0]));
    assert.match(fine, /L’asino è /);
    assert.equal((fine.match(/<li/g) || []).length, n);
    assert.ok(!/soldi|scommess|vincit|undefined|NaN/i.test(html + fine));
  }
});

test('asino: mazzo sigillato — le carte date sono quelle di prima dello scarto; ogni carta vista in mano è tra quelle avute', () => {
  assert.ok(mostraCarte('asino'));
  const m = createMatch(game, { seats: 3, seed: SEED });
  const racc = raccogli('asino', 3);
  racc.osserva(m.state());
  const viste = [0, 1, 2].map((p) => new Set(manoVista('asino', m.view(p))));
  finisci(m, (l) => l[0], () => { racc.osserva(m.state()); for (const p of [0, 1, 2]) for (const c of manoVista('asino', m.view(p))) viste[p].add(c); });
  assert.equal(racc.date.length, 1);
  assert.deepEqual(racc.date[0].posti.map((h) => h.length), [13, 13, 13]);
  for (const p of [0, 1, 2]) for (const c of viste[p]) assert.ok(racc.avute[p].includes(c), `posto ${p}: ${c}`);
});

// ---------- il dito sulla carta (ASI-1) ----------

test('asino, il dito: `punta` non cambia turno né sorte, ha un tetto, e `pesca` vale anche senza', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  const t = m.status().turn, prima = m.state();
  m.act(t, punta(1));
  const s = m.state();
  assert.equal(s.dito, 1);
  for (const k of ['turn', 'from', 'offer', 'rng', 'hands', 'moveNo', 'last']) assert.deepEqual(s[k], prima[k], `${k} non cambia`);
  assert.ok(!m.legal(t).some((a) => a.type === 'punta' && a.pos === 1), 'la carta già alzata non si alza di nuovo');
  assert.throws(() => m.act((t + 1) % 4, punta(0)), RuleError, 'solo chi è di turno');
  for (let k = 1; k < PUNTA_MAX; k++) m.act(t, m.legal(t).find((a) => a.type === 'punta'));
  assert.ok(!m.legal(t).some((a) => a.type === 'punta'), 'finiti gli spostamenti');
  assert.throws(() => game.apply(m.state(), t, punta(0)), RuleError);
  assert.equal(m.legal(t).length, prima.offer.length, 'si pesca sempre');
  const dito = m.state().dito;
  m.act(t, pesca(dito));
  assert.deepEqual([m.state().last.mirato, m.state().last.pos, m.state().dito, m.state().tocchi], [true, dito, null, 0]);
  // un'altra carta da quella alzata si può prendere: gli schermi mostrano il dito che ci va
  const t2 = m.status().turn;
  if (m.state().offer.length > 1){ m.act(t2, punta(0)); m.act(t2, pesca(1)); assert.equal(m.state().last.mirato, false); }
  assert.deepEqual(replay(game, { seats: 4, seed: SEED, log: m.log() }).state(), m.state(), 'il registro ridà la stessa partita');
  assert.equal(game.aParte(punta(0)), true);
  assert.equal(game.aParte(pesca(0)), false);
});

test('asino, il dito: spostarlo non regala tempo (la scadenza della mossa resta quella)', async () => {
  const table = createTable('ABCDE', 1000), atts = [];
  const manda = (att, msg, now) => handle(table, att, msg, { games: GAMES, now });
  for (const [i, name] of ['Anna', 'Bruno', 'Carla'].entries()){ const att = { role: 'p' }; await manda(att, { t: 'ciao', name, key: `chiave-segreta-numero-${i}`.padEnd(24, 'x') }, 1000); atts.push(att); }
  assert.ok((await manda(atts[0], { t: 'gioco', game: 'asino' }, 1100)).ok);
  assert.ok((await manda(atts[0], { t: 'tempo', tempo: 30 }, 1100)).ok);
  const r = await manda(atts[0], { t: 'via' }, 1200);
  assert.ok(r.ok, JSON.stringify(r));
  const m = () => createMatch(game, { saved: table.match }), turno = m().status().turn, att = atts.find((a) => a.id === table.seats[turno]);
  const scade = { ...table.scade };
  assert.equal(scade.seat, turno);
  const p = await manda(att, { t: 'mossa', action: punta(0) }, 9000);
  assert.ok(p.ok, JSON.stringify(p));
  assert.equal(m().state().dito, 0);
  assert.deepEqual({ ...table.scade }, scade, 'la scadenza non si sposta');
});

test('asino, il dito: la carta puntata la sa solo chi la tiene in mano; per gli altri è una posizione', () => {
  for (let n = 2; n <= 8; n++){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 3) });
    let guard = 0;
    while (!m.status().over && guard++ < 40){
      const t = m.status().turn, pos = (guard * 3) % m.state().offer.length;
      m.act(t, punta(pos));
      const s = m.state(), carta = s.offer[pos];
      for (const seat of [null, ...Array(n).keys()]){
        const v = m.view(seat);
        assert.equal(v.dito, pos, 'la posizione la vedono tutti');
        assert.equal(v.ditoCarta, seat === s.from ? carta : undefined, `posto ${seat}`);
        const st = stFor(m, seat), html = ui.table(st) + ui.hand(st);
        assert.equal((html.match(/as-su"/g) || []).length, 1, 'una carta alzata sola');
        assert.equal((html.match(/as-puntata/g) || []).length, seat === s.from ? 1 : 0, 'si alza nella mano solo a chi la tiene');
        if (seat !== s.from && seat !== t) assert.ok(!JSON.stringify(v).includes(`"${carta}"`) || carta === s.fissa || s.last?.card === carta || s.pairs.flat(2).includes(carta), 'niente carta nella vista degli altri');
      }
      m.act(t, pesca(pos));
    }
  }
  // chi ha l'asino fisso lo legge sul suo telefono, e solo lui
  const s = stato({ hands: [['D2', 'C5'], ['D4', 'B9'], ['S8', 'D9']], turn: 0, from: 2, fissa: 'S8', dito: 0 });
  assert.match(ui.hand(stDi(s, 2)), /Ha il dito sull’asino!/);
  for (const seat of [null, 0, 1]) assert.ok(!/sull’asino!/.test(ui.table(stDi(s, seat)) + ui.hand(stDi(s, seat))));
  assert.match(ui.hand(stDi({ ...s, dito: 1 }, 2)), /Ha il dito su questa carta/);
});

const disegno = (st) => ui.moment(st) + ui.table(st);
test('asino, il dito: la TV è identica (disegno e tempi) qualunque sia la carta, anche se è l’asino', () => {
  const carte = ['S8', 'D9', 'B3'];
  const s = stato({ hands: [['D2', 'C5'], ['D4', 'B9'], carte], turn: 0, from: 2, fissa: 'S8' });
  const visto = [0, 1, 2].map((k) => {
    // la stessa posizione, ma sotto c'è ogni volta un'altra carta; nessuna fa coppia
    const x = { ...s, offer: [carte[k], ...carte.filter((_, i) => i !== k)] }, su = game.apply(x, 0, punta(0)), dopo = game.apply(su, 0, pesca(0)), secca = game.apply(x, 0, pesca(0));
    const fr = [...ui.frames(stDi(su), stDi(dopo)), ...ui.frames(stDi(x), stDi(secca))].map((f) => [disegno(f.state), f.ms]);
    return JSON.stringify([disegno(stDi(su)), fr, game.pausa(dopo), game.pausa(secca)]);
  });
  assert.equal(visto[0], visto[1]);
  assert.equal(visto[0], visto[2]);
  // e così il telefono di chi guarda
  const altro = [0, 1].map((k) => { const x = { ...s, offer: [carte[k], ...carte.filter((_, i) => i !== k)] }; return ui.frames(stDi(x, 1), stDi(game.apply(x, 0, pesca(0)), 1)).map((f) => ui.table(f.state) + ui.hand(f.state)).join(); });
  assert.equal(altro[0], altro[1]);
});

const passi = (fr) => fr.map((f) => f.state.view.passo || '');
/** I passi senza ripetizioni, con la loro durata intera (i pezzi della coda sommati). */
const scene = (fr) => fr.reduce((out, f) => { const p = f.state.view.passo || ''; if (out.length && out.at(-1)[0] === p) out.at(-1)[1] += f.ms; else out.push([p, f.ms]); return out; }, []);
test('asino, la pesca: il dito (se nessuno l’aveva posato) e il volo del dorso; il computer aspetta quanto durano', () => {
  const s = stato({ hands: [['D2', 'C5'], ['D4', 'B9'], ['S7', 'D9']], turn: 0, from: 2 });
  const a = game.apply(s, 0, pesca(1)), fr = ui.frames(stDi(s), stDi(a));
  assert.deepEqual(scene(fr), [['dito', TEMPI.dito], ['volo', TEMPI.volo], ['', 0]]);
  assert.equal(game.pausa(a), TEMPI.dito + TEMPI.volo);
  assert.deepEqual(fr.at(-1).state, stDi(a));
  // il dorso che vola ha la stessa chiave prima (nel ventaglio di chi dà) e dopo (da chi pesca)
  const tv = (f) => ui.table(f.state);
  assert.equal(fr[0].state.view.dito, 1);
  assert.match(tv(fr[0]).split('as-chi-pesca')[0], /as-su"[^>]*><div data-card="as-volo"/);
  assert.match(tv(fr[1]).split('as-chi-pesca')[1], /as-arrivo.*data-card="as-volo"/s);
  assert.ok(!/data-card="as-volo"/.test(tv(fr[1]).split('as-chi-pesca')[0]), 'una carta non sta in due posti');
  // con il dito già posato vola subito
  const su = game.apply(s, 0, punta(1)), b = game.apply(su, 0, pesca(1));
  assert.deepEqual(scene(ui.frames(stDi(su), stDi(b))), [['volo', TEMPI.volo], ['', 0]]);
  assert.equal(game.pausa(b), TEMPI.volo);
  // chi pesca vede girarsi la carta, chi la dà la vede partire dalla mano, gli altri un dorso
  const di = (seat) => ui.table(ui.frames(stDi(s, seat), stDi(a, seat))[1].state);
  assert.match(di(0), /as-giro.*data-card="D9"/s);
  assert.match(di(2), /as-arrivo[^>]*><button[^>]*data-card="D9"|as-arrivo[^>]*><[^>]*data-card="D9"/);
  assert.ok(!di(1).includes('D9') && !tv(fr[1]).includes('D9'));
  assert.ok(!ui.hand(ui.frames(stDi(s, 0), stDi(a, 0))[1].state).includes('data-card="D9"'), 'in mano arriva dopo il volo');
  assert.ok(ui.hand(stDi(a, 0)).includes('data-card="D9"'));
  // una coppia e un salvo restano di più, e si vedono tutti e due
  const c = game.apply(stato({ hands: [['D2', 'C5'], ['D4', 'B9'], ['S2', 'D9']], turn: 0, from: 2 }), 0, pesca(0));
  assert.equal(tempoVolo(c.last), TEMPI.coppia);
  const sv = stato({ hands: [['D2', 'C5'], ['S7', 'D6'], ['S3']], turn: 0, from: 2 }), d = game.apply(sv, 0, pesca(0));
  assert.equal(tempoVolo(d.last), TEMPI.salvo);
  const segniVolo = segni(ui.table(ui.frames(stDi(sv), stDi(d))[1].state));
  assert.deepEqual(segniVolo.map((x) => [x.titolo, x.sotto]), [['Salvo!', escHTML(NAMES[2])]]);
  assert.deepEqual(segni(ui.table(ui.frames(stDi(sv, 2), stDi(d, 2))[1].state)).map((x) => [x.titolo, x.sotto]), [['Salvo!', undefined]], 'sul tuo telefono senza nome');
  // due salvi insieme: «Salvi!» e poi «Coppia!»
  const w = stato({ hands: [['D2'], ['S2'], ['S3', 'D4'], ['B6', 'C7']], turn: 0, from: 1 }), z = game.apply(w, 0, pesca(0));
  assert.deepEqual(segni(ui.table(ui.frames(stDi(w), stDi(z))[1].state)).map((x) => [x.titolo, x.sotto]), [['Salvi!', 'Bruno e Anna'], ['Coppia!', undefined]]);
  // chi si ricollega dopo tante mosse vede il tavolo com'è
  assert.equal(ui.frames(stDi(s), stDi({ ...a, last: { ...a.last, n: 9 } })).length, 1);
  assert.equal(ui.frames(null, stDi(a)).length, 1);
  assert.equal(ui.frames(stDi(a), stDi(a)).length, 1);
});

// ---------- la fine (ASI-2) e la regia ----------

/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
const escHTML = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

test('asino regia: all’inizio «Comincia Anna» (livello 2), «Cominci tu» sul telefono di chi comincia, finché nessuno ha pescato', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  const t = m.status().turn, attesa = [{ k: 'scena-asino-avvio-1', livello: '2', titolo: escHTML(`Comincia ${NAMES[t]}`) }];
  assert.deepEqual(segni(ui.table(stFor(m, null))), attesa);
  for (const seat of [0, 1, 2, 3]) assert.deepEqual(segni(ui.table(stFor(m, seat))), seat === t ? [{ ...attesa[0], titolo: 'Cominci tu' }] : attesa, `telefono ${seat}`);
  m.act(t, punta(0));
  assert.deepEqual(segni(ui.table(stFor(m, null))), attesa, 'il dito non cambia la scena');
  m.act(t, m.legal(t)[0]);
  assert.ok(!segni(ui.table(stFor(m, null))).some((x) => x.k === 'scena-asino-avvio-1'), 'dopo la prima pesca non c’è più');
});

test('asino regia: nella barra della TV quale carta è l’asino (varianti) e quante carte restano', () => {
  const quante = (m) => m.view(null).counts.reduce((a, b) => a + b, 0);
  const b = createMatch(game, { seats: 3, seed: SEED });
  assert.deepEqual(ui.avanza(stFor(b, null)), [`<span class="avanza-traguardo">restano ${quante(b)} carte</span>`], '«Una a caso»: l’asino non lo sa nessuno');
  for (const [carta, frase] of [[CARTA.vecia, 'l’asino è il fante di spade'], [CARTA.gatto, 'l’asino è il tre di bastoni'], [CARTA.ciuccio, 'l’asino è un cavallo']]){
    const v = createMatch(game, { seats: 3, seed: SEED, options: { carta } });
    assert.deepEqual(ui.avanza(stFor(v, null)), [`<span class="avanza-traguardo">${frase}</span>`, `<span class="avanza-traguardo">restano ${quante(v)} carte</span>`]);
  }
  assert.deepEqual(ui.avanza({ view: { counts: [1, 0, 0], carta: CARTA.caso, fissa: null } }), ['<span class="avanza-traguardo">resta 1 carta</span>']);
});

test('asino regia: quando restano in due la TV mette le due mani una di fronte all’altra, ferme ai loro posti; «Ultimi due!» una volta', () => {
  const s = stato({ hands: [['D2', 'C5'], [], ['S7', 'D9'], []], turn: 0, from: 2, safe: [1, 3], last: { n: 5, seat: 2, from: 0, pos: 0, card: 'S7', pair: null, salvi: [] } });
  const tv = ui.table(stDi(s));
  assert.match(tv, /as-scena as-duello/);
  assert.ok(tv.indexOf('as-duello-0') < tv.indexOf('as-duello-2'));
  assert.deepEqual(segni(tv).map((x) => [x.livello, x.titolo]), [['3', 'Ultimi due!']]);
  const su = ui.table(stDi(game.apply(s, 0, pesca(0))));
  assert.ok(su.indexOf('as-duello-0') < su.indexOf('as-duello-2'), 'cambia chi pesca, i posti no');
  assert.deepEqual(segni(su).map((x) => x.k), segni(tv).map((x) => x.k), 'la stessa chiave: la scena si vede una volta sola');
  const due = stato({ hands: [['D2', 'C5'], ['S7', 'D9']], turn: 0, from: 1, last: { n: 1, seat: 1, from: 0, pos: 0, card: 'S7', pair: null, salvi: [] } });
  assert.match(ui.table(stDi(due)), /as-duello/);
  assert.ok(!/as-giocatori/.test(ui.table(stDi(due))), 'in due la fila ripeterebbe il duello');
  assert.deepEqual(segni(ui.table(stDi(due))), [], 'in due dall’inizio non si annuncia');
  assert.ok(!/as-duello/.test(ui.table(stDi(s, 1))), 'sul telefono resta la scena di sempre');
});

test('asino regia: la fine tiene il fiato sospeso — la carta coperta non dice chi è l’asino nemmeno nello stato, poi si gira, poi il pannello', () => {
  for (let k = 0; k < 12; k++) for (const carta of [CARTA.caso, CARTA.vecia]){
    const n = 2 + (k % 7), m = createMatch(game, { seats: n, seed: seedOf(k + 60), options: { carta } });
    let prima;
    while (!m.status().over){ prima = [null, ...Array(n).keys()].map((seat) => stFor(m, seat)); const t = m.status().turn; m.act(t, pesca(k % m.state().offer.length)); }
    const s = m.state(), r = m.status().result, nome = escHTML(NAMES[r.loser]);
    [null, ...Array(n).keys()].forEach((seat, i) => {
      const dopo = stFor(m, seat), fr = ui.frames(prima[i], dopo);
      assert.deepEqual(scene(fr), [['dito', TEMPI.dito], ['volo', tempoVolo(s.last)], ['attesa', TEMPI.attesa], ['rivela', TEMPI.rivela], ['', 0]]);
      assert.equal(fr.reduce((t, f) => t + f.ms, 0), tempoFinale(s.last), 'il tavolo e gli schermi contano lo stesso tempo');
      const coperti = fr.filter((f) => f.state.view.passo !== 'rivela').slice(0, -1);
      for (const f of coperti){
        const st = f.state, txt = JSON.stringify({ v: st.view, s: st.status });
        assert.equal(st.table.phase, 'partita');
        assert.deepEqual(st.legal, []);
        assert.ok(!st.view.asino && !st.view.removed && !st.status.result, 'niente finale nello stato');
        assert.ok(!txt.includes(`"${s.removed}"`) || s.pairs.flat(2).includes(s.removed));
        // (il passo «dito» è ancora la vista di prima: chi ha dato quella carta il turno prima la conosce già)
        if (seat !== r.loser && !s.fissa && st.view.passo !== 'dito') assert.ok(!txt.includes(`"${r.asino}"`), 'la carta dell’asino non c’è ancora');
        const html = ui.table(st) + ui.hand(st) + ui.moment(st);
        assert.ok(!/L’asino è|Sei l’asino|as-orecchie/.test(html));
      }
      const att = fr.find((f) => f.state.view.passo === 'attesa').state;
      if (seat == null){ assert.ok(!ui.table(att).split('as-scena')[1].includes(nome)); assert.match(ui.table(att), /data-card="as-resta"/); assert.deepEqual(segni(ui.table(att)), []); }
      const riv = ui.table(fr.find((f) => f.state.view.passo === 'rivela').state);
      assert.ok(riv.includes(seat === r.loser ? 'Sei l’asino!' : `L’asino è ${nome}!`));
      assert.ok(riv.includes(`data-card="${r.asino}"`) && riv.includes('as-orecchie') && riv.includes('data-card="as-resta"'));
      assert.deepEqual(fr.at(-1), { state: dopo, ms: 0 });
      assert.equal(ui.frames(dopo, dopo).length, 1, 'già finita: nessun fotogramma in più');
    });
    // la coda (coda.js) accorcia le scene lunghe che ne hanno un'altra dietro: i pezzi restano sotto quella misura
    const fr = ui.frames(prima[0], stFor(m, null)), ultimo = fr.findLastIndex((f) => f.ms > 0);
    assert.ok(fr.slice(0, ultimo).every((f) => f.ms <= 400), passi(fr).join());
  }
});

test('asino regia: le cose da non coprire portano data-evita; l’asinello si affaccia solo quando la carta si gira', () => {
  const s = stato({ hands: [['D2', 'C5'], ['D4', 'B9'], ['S7', 'D9']], turn: 0, from: 2, dito: 1 });
  const tv = ui.table(stDi(s));
  assert.match(tv, /class="as-ventaglio[^>]*data-evita/);
  assert.match(tv, /class="as-chi"? ?data-evita|class="as-chi" data-evita/);
  const fin = stato({ hands: [['D2'], ['B9'], ['S2']], turn: 0, from: 2 }), over = game.apply(fin, 0, pesca(0));
  const fr = ui.frames(stDi(fin), stDi(over)), grande = (f) => /ar-grande|data-anima="[^"]*grande/.test(ui.arena(f.state));
  assert.deepEqual([...new Set(fr.map((f) => `${f.state.view.passo || 'fine'} ${grande(f)}`))], ['dito false', 'volo false', 'attesa false', 'rivela true', 'fine true']);
  assert.match(ui.table(fr.find((f) => f.state.view.passo === 'rivela').state), /as-ultima-carta" data-evita/);
});

test('asino: una partita salvata prima del 22/12 (senza dito, tocchi, penitenza, posizioni) va avanti', () => {
  const s = stato({ hands: [['D2', 'C5'], ['D4', 'B9'], ['S7', 'D9']], turn: 0, from: 2, last: { n: 3, seat: 2, from: 1, pos: 0, card: 'D9', pair: null, salvi: [] } });
  assert.ok(!('dito' in s) && !('penitenza' in s));
  assert.equal(game.view(s, null).dito, null);
  assert.equal(game.view(s, null).penitenza, null);
  for (const seat of [null, 0, 1, 2]) assert.ok(!/undefined|NaN/.test(ui.table(stDi(s, seat)) + ui.hand(stDi(s, seat)) + ui.moment(stDi(s, seat))));
  assert.equal(game.pausa(s), tempoPesca(s.last));
  assert.equal(game.apply(s, 0, punta(1)).tocchi, 1);
  assert.equal(game.apply(s, 0, pesca(0)).last.n, 1);
});

// ---------- la penitenza (ASI-4) ----------

/** Una partita finita nella scelta della penitenza. */
function allaPenitenza(n, seed, options = {}){
  const m = createMatch(game, { seats: n, seed, options: { penitenza: true, ...options } });
  while (m.view(null).phase === 'gioco'){ const t = m.status().turn; m.act(t, pesca(0)); }
  return m;
}
test('asino, penitenza: spenta non cambia niente; accesa la votano solo i salvi, una volta, e il risultato resta quello', () => {
  assert.equal(game.options.penitenza.default, false);
  for (let n = 2; n <= 8; n++){
    const seed = seedOf(n + 200), senza = createMatch(game, { seats: n, seed });
    while (!senza.status().over) senza.act(senza.status().turn, pesca(0));
    assert.ok(!('penitenza' in senza.status().result) && senza.view(null).penitenza === null);
    const m = allaPenitenza(n, seed), v = m.view(null);
    assert.equal(m.status().over, false);
    assert.equal(v.phase, 'penitenza');
    assert.equal(new Set(v.penitenza.scelte).size, PROPOSTE);
    assert.ok(v.penitenza.scelte.every((id) => PENITENZE.includes(id)));
    const loser = v.asino.seat;
    assert.deepEqual(m.legal(loser), [], 'l’asino non vota');
    assert.throws(() => m.act(loser, { type: 'vota', k: 0 }), RuleError);
    for (const seat of v.safe){
      assert.deepEqual(m.legal(seat).filter((a) => a.type === 'vota').map((a) => a.k), [0, 1, 2]);
      m.act(seat, { type: 'vota', k: 1 });
      const w = m.view(null);
      if (!m.status().over){
        assert.throws(() => m.act(seat, { type: 'vota', k: 2 }), RuleError, 'un voto solo');
        assert.equal(w.penitenza.conti, null, 'i voti si contano alla fine');
        assert.ok(w.penitenza.votato[seat]);
        assert.ok(!('voto' in w) && m.view(loser).voto === null, 'che cosa ha votato lo sa solo lui');
        assert.equal(m.view(seat).voto, 1);
      }
    }
    const { penitenza, ...r } = m.status().result;
    assert.equal(penitenza, v.penitenza.scelte[1], 'la più votata');
    assert.deepEqual(r, senza.status().result, 'stesse carte, stesso risultato');
    assert.deepEqual(m.view(null).penitenza.conti, [0, n - 1, 0]);
    assert.deepEqual(replay(game, { seats: n, seed, options: { penitenza: true }, log: m.log() }).status(), m.status());
  }
});

test('asino, penitenza: a pari voti a sorte tra le prime, a tempo scaduto decide il tavolo, i computer lasciano scegliere le persone', () => {
  const usciti = new Set();
  for (let k = 0; k < 40; k++){
    const m = allaPenitenza(3, seedOf(k + 300)), v = m.view(null);
    m.act(v.safe[0], { type: 'vota', k: 0 }); m.act(v.safe[1], { type: 'vota', k: 2 });
    const x = v.penitenza.scelte.indexOf(m.view(null).penitenza.scelta);
    assert.ok(x === 0 || x === 2, 'mai quella senza voti');
    usciti.add(x);
  }
  assert.equal(usciti.size, 2, 'decide la sorte, non l’ordine');
  // il tempo: 20 secondi, tenuti dal tavolo, dopo la fine della mano
  const m = allaPenitenza(4, seedOf(9)), auto = game.automatica(m.state());
  assert.deepEqual([auto.ms, auto.action.type, auto.fisso], [VOTO_MS, 'tempo', true]);
  assert.ok(m.legal(auto.seat).some((a) => a.type === 'tempo'));
  assert.equal(game.pausa(m.state()), tempoFinale(m.state().last), 'il tempo parte quando gli schermi hanno finito');
  const primo = m.view(null).safe[1];
  m.act(primo, { type: 'vota', k: 2 });
  m.act(auto.seat, { type: 'tempo' });
  assert.equal(m.status().result.penitenza, m.view(null).penitenza.scelte[2], 'vale chi ha votato');
  assert.equal(game.automatica(m.state()), null);
  // tutti computer salvi: si astengono, e la penitenza esce lo stesso
  const c = allaPenitenza(3, seedOf(10));
  for (const seat of c.view(null).safe){ const mv = chooseMove(c.view(seat), c.legal(seat)); assert.deepEqual(mv, { type: 'astieni' }); c.act(seat, mv); }
  assert.ok(c.status().over && PENITENZE.includes(c.status().result.penitenza));
});

test('asino, penitenza: sul tavolo le tre proposte e chi ha scelto; sul telefono dei salvi tre pulsanti; alla fine la frase per l’asino', () => {
  const m = allaPenitenza(4, seedOf(11)), v = m.view(null), loser = v.asino.seat, [a, b] = v.safe;
  const tv = ui.table(stFor(m, null));
  assert.equal((tv.match(/class="as-proposta/g) || []).length, 3);
  assert.match(tv, /Che cosa fa /);
  assert.match(tv, /Scelte fatte: 0 su 3/);
  assert.match(ui.moment(stFor(m, null)), /Chi si è salvato sceglie la penitenza/);
  assert.equal((ui.hand(stFor(m, a)).match(/data-act="vota-\d"/g) || []).length, 3);
  assert.ok(!/data-act=/.test(ui.hand(stFor(m, loser)) + ui.table(stFor(m, loser))), 'l’asino guarda');
  assert.equal((ui.table(stFor(m, loser)).match(/class="as-proposta/g) || []).length, 3, 'le legge anche lui');
  assert.deepEqual(ui.act(stFor(m, a), 'vota-2'), { type: 'vota', k: 2 });
  assert.equal(ui.act(stFor(m, loser), 'vota-2'), null);
  m.act(a, { type: 'vota', k: 2 });
  assert.equal((ui.table(stFor(m, null)).match(/as-voto as-fatto/g) || []).length, 1);
  assert.ok(!/as-voti/.test(ui.table(stFor(m, null)) + ui.table(stFor(m, b))), 'finché si vota i voti non si contano sul tavolo');
  assert.match(ui.hand(stFor(m, a)), /as-mia/);
  assert.equal(ui.act(stFor(m, a), 'vota-1'), null, 'si sceglie una volta');
  const prima = stFor(m, null);
  for (const seat of v.safe.slice(1)) m.act(seat, { type: 'vota', k: 2 });
  const fr = ui.frames(prima, stFor(m, null));
  assert.deepEqual(scene(fr), [['decisa', TEMPI.decisa], ['', 0]]);
  assert.match(ui.table(fr[0].state), /as-scelta.*as-voti/s);
  const id = m.status().result.penitenza, frase = penitenzaTu(id).slice(1).replaceAll('&', '&amp;');
  for (const seat of [null, loser, a]){ const r = ui.result(stFor(m, seat)); assert.ok(r.includes(frase)); assert.match(r, /Se non puoi, /); }
  const senza = createMatch(game, { seats: 3, seed: SEED }); finisci(senza);
  assert.ok(!/as-paga|Se non puoi/.test(ui.result(stFor(senza, null))), 'opzione spenta: nessuna penitenza');
});

test('asino, penitenze: tante, brevi, diverse, per tutti (niente alcol, contatto, denaro, umiliazioni)', () => {
  assert.ok(PENITENZE.length >= 20 && new Set(PENITENZE).size === PENITENZE.length);
  const testi = PENITENZE.flatMap((id) => [penitenzaLui(id), penitenzaTu(id)]);
  assert.equal(new Set(PENITENZE.map(penitenzaLui)).size, PENITENZE.length);
  for (const t of testi){
    assert.ok(t.length >= 8 && t.length <= 52, t);
    assert.ok(/^\p{Ll}/u.test(t) && !/[.!?]$/.test(t), `minuscola e senza punto: ${t}`);
    assert.ok(!/bev|birr|vin[oi]\b|alcol|baci|abbracc|tocc|spogli|sold|euro|paga|scommess|scem|stupid|grass|'/i.test(t), t);
  }
});
