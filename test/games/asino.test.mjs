// Asino · prove del motore, delle viste (niente carte altrui, mai l'ordine delle carte offerte), del computer e
// dell'interfaccia. Regole: games/asino/rules.js (Wikipedia in italiano, letta il 10/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import game, { CARTA, FISSA } from '../../games/asino/rules.js';
import { chooseMove } from '../../games/asino/bot.js';
import ui, { FINE_MS } from '../../games/asino/ui.js';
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
  assert.deepEqual(game.legal(s, 0), [pesca(0), pesca(1), pesca(2)]);
  assert.deepEqual(game.legal(s, 1), []);
  assert.throws(() => game.apply(s, 1, pesca(0)), (e) => e instanceof RuleError && e.code === 'turno');
  assert.throws(() => game.apply(s, 0, pesca(3)), RuleError);
  assert.throws(() => game.apply(s, 0, { type: 'scarta' }), RuleError);
  const a = game.apply(s, 0, pesca(0));                           // S2: coppia con D2
  assert.deepEqual(a.hands, [['C5'], ['S7', 'B9'], ['C9', 'D4']]);
  assert.deepEqual(a.pairs[0], [['D2', 'S2']]);
  assert.deepEqual([a.turn, a.from], [1, 0], 'tocca a destra, che pesca da chi ha appena giocato');
  assert.deepEqual(a.last, { n: 1, seat: 0, from: 2, pos: 0, card: 'S2', pair: ['D2', 'S2'], salvi: [] });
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
        if (seat == null || (s.last && seat !== s.last.seat && seat !== s.last.from)) assert.ok(!v.last || !('card' in v.last) && !('pos' in v.last), 'la carta pescata non è pubblica');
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

test('asino: interfaccia — il telefono di turno ha le carte coperte del vicino, una per posizione; la mossa viene dalle mosse valide', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  const s = m.state(), t = s.turn, altro = (t + 1) % 4;
  const h = ui.hand(stFor(m, t));
  assert.equal((h.match(/data-act="pesca-\d+"/g) || []).length, s.offer.length, 'una carta coperta per posizione');
  assert.ok(!/data-card=|data-faccia=/.test(h.split('as-mano')[0]), 'le carte del vicino sono solo dorsi');
  assert.match(h, /Tocca a te/);
  assert.match(h, /Pesca da /);
  for (const c of s.hands[t]) assert.ok(h.includes(`data-card="${c}"`), 'la tua mano');
  assert.deepEqual(ui.act(stFor(m, t), 'pesca-1'), pesca(1));
  assert.equal(ui.act(stFor(m, t), `pesca-${s.offer.length}`), null, 'una posizione che non c’è');
  assert.equal(ui.act(stFor(m, altro), 'pesca-0'), null, 'non è il suo turno');
  assert.equal(ui.act(stFor(m, t), 'altro'), null);
  assert.ok(!/data-act=/.test(ui.hand(stFor(m, altro))), 'fuori turno niente da toccare');
  assert.ok(!/data-act=/.test(ui.hand({ ...stFor(m, t), legal: [] })), 'senza mosse valide niente carte coperte: l’interfaccia non applica regole');
  const tv = ui.table(stFor(m, null));
  assert.ok(tv.includes('&lt;b&gt;Pino') && !tv.includes('<b>Pino'), 'i nomi sono protetti');
  assert.equal((tv.match(/class="as-posto/g) || []).length, 4);
  assert.equal((ui.table(stFor(m, 0)).match(/class="as-posto/g) || []).length, 3, 'sul telefono il tuo posto non c’è');
  assert.match(ui.moment(stFor(m, null)), /Tocca a.*pesca da/);
  assert.match(ui.conti(stFor(m, 0)), /in mano/);
  assert.match(ui.hand(stFor(m, null)), /Guardi la partita/);
});

test('asino: interfaccia — tutte le fasi con ogni numero di giocatori, fino al risultato; niente parole di denaro', () => {
  for (let n = 2; n <= 8; n++){
    const m = createMatch(game, { seats: n, seed: seedOf(n + 40) });
    let html = '';
    const disegna = () => { for (const seat of [null, ...Array(n).keys()]){ const st = stFor(m, seat); html += ui.table(st) + ui.hand(st) + ui.moment(st) + (seat != null ? ui.conti(st) : ''); } };
    disegna();
    const r = finisci(m, (l) => l[0], disegna);
    assert.match(html, /Coppia!/);
    assert.match(html, /Sei salvo/);
    assert.match(html, /ti ha preso/);
    const tv = ui.table(stFor(m, null));
    assert.match(tv, /L’asino è /);
    assert.ok(tv.includes(`data-card="${r.asino}"`), 'alla fine la TV mostra la carta dell’asino');
    assert.match(tv, /Carta tolta/);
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

// ---------- regia del tavolo (13 §5): avvio, barra, «Dà una carta», «Salvo!» prima di «Coppia!», fine ----------

/** Lo stato come lo riceve uno schermo, da uno stato a mano (stato()). */
const stDi = (s, seat = null) => ({ view: game.view(s, seat), legal: seat == null ? [] : game.legal(s, seat), status: game.status(s), me: seat == null ? null : { seat },
  table: { members: Array.from({ length: s.n }, (_, i) => ({ seat: i, name: NAMES[i], id: `m${i}` })) } });
/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Dove sta il segno con quel titolo: il numero della casella nella pagina o 'centro' (dopo i posti). */
function dove(html, titolo){
  const i = html.indexOf(`data-titolo="${titolo}"`);
  if (i < 0) return null;
  if (i > html.lastIndexOf('\n      </div></div>')) return 'centro';   // la fine dell'ultimo posto e di .as-giocatori
  return [...html.matchAll(/<div class="as-posto[ "]/g)].filter((m) => m.index < i).length - 1;
}
const escHTML = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

test('asino regia: all’inizio «Comincia Anna» (livello 2, al centro), sul telefono di chi comincia «Cominci tu», finché nessuno ha pescato', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  const t = m.status().turn, attesa = [{ k: 'scena-asino-avvio-1', livello: '2', titolo: escHTML(`Comincia ${NAMES[t]}`) }];
  const tv = ui.table(stFor(m, null));
  assert.deepEqual(segni(tv), attesa);
  assert.equal(dove(tv, attesa[0].titolo), 'centro');
  for (const seat of [0, 1, 2, 3]) assert.deepEqual(segni(ui.table(stFor(m, seat))), seat === t ? [{ ...attesa[0], titolo: 'Cominci tu' }] : attesa, `telefono ${seat}`);
  m.act(t, m.legal(t)[0]);
  assert.ok(!segni(ui.table(stFor(m, null))).some((x) => x.k === 'scena-asino-avvio-1'), 'dopo la prima pesca non c’è più');
});

test('asino regia: nella barra della TV quale carta è l’asino (varianti) e quante carte restano', () => {
  const quante = (m) => m.view(null).counts.reduce((a, b) => a + b, 0);
  const b = createMatch(game, { seats: 3, seed: SEED });
  assert.deepEqual(ui.avanza(stFor(b, null)), [`<span class="avanza-traguardo">restano ${quante(b)} carte</span>`], '«Una a caso»: l’asino non lo sa nessuno');
  const v = createMatch(game, { seats: 3, seed: SEED, options: { carta: CARTA.vecia } });
  assert.equal(ui.avanza(stFor(v, null))[0], '<span class="avanza-traguardo">l’asino è il fante di spade</span>');
  const g = createMatch(game, { seats: 3, seed: SEED, options: { carta: CARTA.gatto } });
  assert.equal(ui.avanza(stFor(g, null))[0], '<span class="avanza-traguardo">l’asino è il tre di bastoni</span>');
  const c = createMatch(game, { seats: 3, seed: SEED, options: { carta: CARTA.ciuccio } });
  assert.deepEqual(ui.avanza(stFor(c, null)), ['<span class="avanza-traguardo">l’asino è un cavallo</span>', `<span class="avanza-traguardo">restano ${quante(c)} carte</span>`]);
  const t = b.status().turn; b.act(t, b.legal(t)[0]);
  assert.equal(ui.avanza(stFor(b, null))[0], `<span class="avanza-traguardo">restano ${quante(b)} carte</span>`, 'il numero segue la partita');
  assert.deepEqual(ui.avanza({ view: { counts: [1, 0, 0], carta: CARTA.caso, fissa: null } }), ['<span class="avanza-traguardo">resta 1 carta</span>']);
});

test('asino regia: «Dà una carta» sul posto da cui si pesca, «Pesca» su chi pesca', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  const { turn, from } = m.view(null);
  const posti = ui.table(stFor(m, null)).split(/<div class="as-posto[ "]/).slice(1);
  assert.deepEqual(posti.map((x) => x.includes('<span>Dà una carta</span>')), [0, 1, 2, 3].map((p) => p === from));
  assert.ok(posti[from].includes('<span class="stato-etichetta tono-attenzione targhetta as-da-carta">'));
  assert.match(posti[turn], /<span>Pesca<\/span>/);
  assert.ok(!ui.table(stFor(m, from)).includes('Dà una carta'), 'sul telefono di chi dà la carta il suo posto non c’è');
});

test('asino regia: «Salvo!» (livello 2) con il nome di chi resta senza carte, prima di «Coppia!» della stessa mossa', () => {
  // 2 pesca l'unica carta di 1: Bruno è salvo, niente coppia
  const x = game.apply(stato({ hands: [['D2', 'C5'], ['S7'], ['S3', 'D4']], turn: 2, from: 1 }), 2, pesca(0));
  assert.deepEqual(x.last.salvi, [1]);
  const tv = ui.table(stDi(x));
  assert.deepEqual(segni(tv), [{ k: 'scena-as-salvo-1', livello: '2', titolo: 'Salvo!', sotto: 'Bruno' }]);
  assert.equal(dove(tv, 'Salvo!'), 1, 'al posto di Bruno');
  assert.equal(dove(ui.table(stDi(x, 0)), 'Salvo!'), 0, 'sul telefono di Anna il posto di Bruno è il primo');
  assert.deepEqual(segni(ui.table(stDi(x, 1))), [{ k: 'scena-as-salvo-1', livello: '2', titolo: 'Salvo!' }], 'sul telefono di Bruno senza nome');
  assert.equal(dove(ui.table(stDi(x, 1)), 'Salvo!'), 'centro');
  // 0 pesca l'unica carta di 1 e fa coppia: «Salvo!» (al posto di Bruno, dopo quello di Anna) e poi «Coppia!» al centro
  const y = game.apply(stato({ hands: [['D2', 'C5'], ['S2'], ['S3', 'D4'], ['B6', 'C7']], turn: 0, from: 1 }), 0, pesca(0));
  assert.deepEqual([y.last.salvi, y.last.pair], [[1], ['D2', 'S2']]);
  const ty = ui.table(stDi(y));
  assert.deepEqual(segni(ty).map((s) => s.titolo), ['Salvo!', 'Coppia!']);
  assert.deepEqual([dove(ty, 'Salvo!'), dove(ty, 'Coppia!')], [1, 'centro']);
  // 3 pesca l'unica carta di 2 e fa coppia: «Salvo!» al posto di 2, «Coppia!» al suo posto, dopo
  const z = game.apply(stato({ hands: [['C5', 'B6'], ['D7'], ['S2'], ['D2', 'C4']], turn: 3, from: 2 }), 3, pesca(0));
  const tz = ui.table(stDi(z));
  assert.deepEqual(segni(tz).map((s) => [s.titolo, s.sotto]), [['Salvo!', escHTML(NAMES[2])], ['Coppia!', undefined]]);
  assert.deepEqual([dove(tz, 'Salvo!'), dove(tz, 'Coppia!')], [2, 3]);
  // tutti e due salvi: «Salvi!» con i due nomi, al centro, prima di «Coppia!»
  const w = game.apply(stato({ hands: [['D2'], ['S2'], ['S3', 'D4'], ['B6', 'C7']], turn: 0, from: 1 }), 0, pesca(0));
  assert.deepEqual(w.last.salvi, [1, 0]);
  const tw = ui.table(stDi(w));
  assert.deepEqual(segni(tw).map((s) => [s.titolo, s.sotto]), [['Salvi!', 'Bruno e Anna'], ['Coppia!', undefined]]);
  assert.deepEqual([dove(tw, 'Salvi!'), dove(tw, 'Coppia!')], ['centro', 'centro']);
  // l'ultima mossa della partita: niente scene (c'è la fine)
  const o = game.apply(stato({ hands: [['D2'], ['B9'], ['S2']], turn: 0, from: 2 }), 0, pesca(0));
  assert.equal(o.phase, 'over');
  assert.deepEqual(segni(ui.table(stDi(o))), []);
});

test('asino regia: alla fine il tavolo resta 2 s con l’asino in evidenza, poi il pannello', () => {
  const m = createMatch(game, { seats: 4, seed: SEED });
  let prima, primaTel;
  const r = finisci(m, (l) => l[0], () => {});
  // rifà la partita per tenere lo stato prima dell'ultima pesca
  const n = createMatch(game, { seats: 4, seed: SEED });
  while (!n.status().over){ prima = stFor(n, null); primaTel = stFor(n, r.loser); const t = n.status().turn; n.act(t, n.legal(t)[0]); }
  const fine = stFor(n, null);
  const fr = ui.frames(prima, fine);
  assert.equal(fr.length, 2);
  assert.equal(fr[0].ms, FINE_MS);
  assert.equal(FINE_MS, 2000);
  assert.equal(fr[0].state.table.phase, 'partita', 'il tavolo, non ancora la fine');
  assert.deepEqual(fr[0].state.legal, []);
  assert.deepEqual(fr[1], { state: fine, ms: 0 });
  const html = ui.table(fr[0].state);
  assert.match(html, new RegExp(`<div class="as-posto[^"]* as-asino[^"]*"[^>]*data-k="as-posto-${r.loser}"`));
  assert.ok(html.includes(`data-card="${r.asino}"`) && html.includes('as-asino-carta'));
  assert.deepEqual(segni(html), [], 'niente scene alla fine');
  assert.ok(!html.includes('Dà una carta'));
  assert.match(ui.hand(ui.frames(primaTel, stFor(n, r.loser))[0].state), /Sei l’asino/);
  assert.match(ui.hand(stFor(n, r.winners[0])), /Sei salvo/);
  // già finita, o senza lo stato di prima, o a metà partita: nessun fotogramma in più
  assert.equal(ui.frames(fine, fine).length, 1);
  assert.equal(ui.frames(null, fine).length, 1);
  const k = createMatch(game, { seats: 4, seed: SEED });
  assert.equal(ui.frames(stFor(k, null), stFor(k, null)).length, 1);
});
