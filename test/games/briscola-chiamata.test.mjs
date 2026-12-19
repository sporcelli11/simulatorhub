import test from 'node:test';
import assert from 'node:assert/strict';
import chiamata, { ASTA, scaglione, puntiPartita, chiamateValide } from '../../games/briscola-chiamata/rules.js';
import { chooseMove } from '../../games/briscola-chiamata/bot.js';
import { createMatch, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { deck40 } from '../../packages/engine/src/cards.js';
import { cardPoints } from '../../games/briscola/rules.js';
import ui from '../../games/briscola-chiamata/ui.js';
import { testoVisibile } from '../../apps/hub/src/frasi.js';

const SEED = '0123456789abcdef0123456789abcdef';
const nuova = (options) => createMatch(chiamata, { seats: 5, seed: SEED, options });
const chiMuove = (m) => m.status().turn ?? 0;
/** Asta corta: il primo chiama `rank`, gli altri passano; poi sceglie il seme. */
function finoAlGioco(m, rank = 1, suit = 'D'){
  const primo = m.status().turn;
  m.act(primo, { type: 'chiama', rank });
  for (let k = 0; k < 4; k++) m.act(m.status().turn, { type: 'passo' });
  m.act(primo, { type: 'seme', suit });
  return primo;
}
function finoAllaFine(m, scegli = (legal) => legal[0]){
  let guard = 0;
  while (m.status().turn != null && m.state().phase === 'play'){ const s = chiMuove(m); m.act(s, scegli(m.legal(s), s)); assert.ok(++guard < 100); }
}

test('briscola chiamata: 5 giocatori, 8 carte a testa, nessun mazzo; parla per primo chi sta dopo il mazziere', () => {
  const s = nuova().state();
  assert.deepEqual(s.hands.map((h) => h.length), [8, 8, 8, 8, 8]);
  assert.deepEqual(s.hands.flat().sort(), deck40().sort());
  assert.equal(s.phase, 'asta'); assert.equal(s.dealer, 4); assert.equal(s.turn, 0);
  for (const n of [2, 3, 4, 6]) assert.throws(() => createMatch(chiamata, { seats: n, seed: SEED }), RuleError);
});

test('briscola chiamata: nell’asta si scende, asso la chiamata più debole e due la più forte', () => {
  assert.deepEqual(ASTA, [1, 3, 10, 9, 8, 7, 6, 5, 4, 2]);
  assert.deepEqual(chiamateValide(null).map((a) => a.rank), ASTA);
  assert.deepEqual(chiamateValide({ rank: 9, punti: 61 }).map((a) => a.rank), [8, 7, 6, 5, 4, 2]);
  const dopoDue = chiamateValide({ rank: 2, punti: 61 });
  assert.deepEqual(dopoDue[0], { type: 'chiama', rank: 2, punti: 62 });
  assert.equal(dopoDue.at(-1).punti, 120); assert.ok(dopoDue.every((a) => a.rank === 2));
  const m = nuova();
  m.act(0, { type: 'chiama', rank: 10 });
  assert.throws(() => m.act(1, { type: 'chiama', rank: 3 }), /più bassa/);
  assert.throws(() => m.act(1, { type: 'chiama', rank: 10 }), RuleError);
  assert.throws(() => m.act(2, { type: 'chiama', rank: 9 }), RuleError, 'fuori turno');
  m.act(1, { type: 'chiama', rank: 9 });
  assert.deepEqual(m.view(null).asta.offerta, { seat: 1, rank: 9, punti: 61 });
});

test('briscola chiamata: chi passa è fuori; l’asta finisce quando resta uno solo', () => {
  const m = nuova();
  m.act(0, { type: 'chiama', rank: 1 });
  m.act(1, { type: 'passo' });
  m.act(2, { type: 'chiama', rank: 3 });
  m.act(3, { type: 'passo' }); m.act(4, { type: 'passo' });
  assert.equal(m.status().turn, 0, 'il posto 1 ha passato: tocca di nuovo al posto 0');
  m.act(0, { type: 'chiama', rank: 10 });
  assert.equal(m.status().turn, 2, 'chi ha passato non parla più');
  m.act(2, { type: 'passo' });
  const s = m.state();
  assert.equal(s.phase, 'seme'); assert.equal(s.chiamante, 0); assert.equal(s.rank, 10); assert.equal(s.obiettivo, 61);
  assert.deepEqual(m.legal(0).map((a) => a.suit), ['D', 'C', 'S', 'B']);
  assert.deepEqual(m.legal(1), []);
});

test('briscola chiamata: dopo il due si sale con i punti promessi', () => {
  const m = nuova();
  m.act(0, { type: 'chiama', rank: 2 });
  assert.throws(() => m.act(1, { type: 'chiama', rank: 4 }), /ancora il due/);
  assert.throws(() => m.act(1, { type: 'chiama', rank: 2 }), RuleError, 'servono più punti');
  assert.throws(() => m.act(1, { type: 'chiama', rank: 2, punti: 61 }), RuleError);
  m.act(1, { type: 'chiama', rank: 2, punti: 62 });
  m.act(2, { type: 'chiama', rank: 2, punti: 75 });
  for (const seat of [3, 4, 0, 1]) m.act(seat, { type: 'passo' });
  assert.equal(m.state().chiamante, 2); assert.equal(m.state().obiettivo, 75);
});

test('briscola chiamata: se passano tutti, lo stesso mazziere ridà le carte e la smazzata non conta', () => {
  const m = nuova();
  const prima = m.state().hands[0].slice();
  for (let seat = 0; seat < 5; seat++) m.act(seat, { type: 'passo' });
  const s = m.state();
  assert.equal(s.phase, 'asta'); assert.equal(s.dealer, 4); assert.equal(s.turn, 0); assert.equal(s.dealNo, 0);
  assert.notDeepEqual(s.hands[0], prima);
  assert.equal(m.view(null).deal, 1);
});

test('briscola chiamata: il seme scelto è la briscola, chi ha la carta chiamata è il compagno e non si vede', () => {
  const m = nuova();
  const s0 = m.state();
  // il posto 0 chiama un valore che non ha in un seme: il compagno è un altro
  const suit = 'D', rank = ASTA.find((r) => !s0.hands[0].includes(`${suit}${r}`));
  finoAlGioco(m, rank, suit);
  const s = m.state();
  assert.equal(s.phase, 'play'); assert.equal(s.briscola, 'D'); assert.equal(s.chiamata, `D${rank}`);
  assert.ok(s.socio !== 0 && s.hands[s.socio].includes(s.chiamata));
  assert.equal(s.turn, 0, 'esce chi sta dopo il mazziere');
  for (const seat of [null, 0, 1, 2, 3, 4]){
    const v = m.view(seat);
    assert.equal(v.socio, null, `il compagno non si vede (${seat})`);
    assert.equal(v.rivelato, false);
    assert.equal(v.chiamata, `D${rank}`);
  }
  // nessuna vista ha le carte degli altri
  for (let seat = 0; seat < 5; seat++){
    const testo = JSON.stringify(m.view(seat));
    for (let altro = 0; altro < 5; altro++) if (altro !== seat) for (const c of s.hands[altro]) if (c !== s.chiamata) assert.ok(!testo.includes(`"${c}"`), `il posto ${seat} vede ${c}`);
  }
  const tv = JSON.stringify(m.view(null));
  for (const c of s.hands.flat()) if (c !== s.chiamata) assert.ok(!tv.includes(`"${c}"`));
});

test('briscola chiamata: il compagno si vede quando gioca la carta chiamata', () => {
  const m = nuova();
  const s0 = m.state();
  const rank = ASTA.find((r) => !s0.hands[0].includes(`D${r}`));
  finoAlGioco(m, rank, 'D');
  const socio = m.state().socio, carta = m.state().chiamata;
  let guard = 0;
  while (!m.state().rivelato){
    const seat = m.status().turn, legal = m.legal(seat);
    m.act(seat, seat === socio ? legal.find((a) => a.card === carta) : legal[0]);
    assert.ok(++guard < 10);
  }
  assert.equal(m.view(null).socio, socio); assert.equal(m.view(3).rivelato, true);
});

test('briscola chiamata: si può chiamare una carta propria e giocare da soli', () => {
  const m = nuova();
  const mia = m.state().hands[0][0];
  finoAlGioco(m, Number(mia.slice(1)), mia[0]);
  assert.equal(m.state().socio, 0);
  assert.equal(m.view(1).socio, null, 'gli altri all’inizio non lo sanno');
});

test('briscola chiamata: gli scaglioni e i punti di partita', () => {
  assert.deepEqual([61, 70, 71, 80, 81, 90, 91, 100, 101, 120].map(scaglione), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  const p = (x) => puntiPartita({ chiamante: 0, socio: 2, obiettivo: 61, riuscita: true, cappotto: false, ...x });
  assert.deepEqual(p(), [2, -1, 1, -1, -1]);
  assert.deepEqual(p({ riuscita: false }), [-2, 1, -1, 1, 1]);
  assert.deepEqual(p({ obiettivo: 75 }), [4, -2, 2, -2, -2]);
  assert.deepEqual(p({ obiettivo: 85 }), [6, -3, 3, -3, -3]);
  assert.deepEqual(p({ obiettivo: 95 }), [8, -4, 4, -4, -4]);
  assert.deepEqual(p({ obiettivo: 101 }), [10, -5, 5, -5, -5]);
  assert.deepEqual(p({ cappotto: true }), [4, -2, 2, -2, -2], 'il cappotto raddoppia');
  assert.deepEqual(p({ socio: 0 }), [4, -1, -1, -1, -1], 'da soli');
  assert.deepEqual(p({ socio: 0, riuscita: false }), [-4, 1, 1, 1, 1]);
  assert.deepEqual(p({ socio: 0, obiettivo: 71 }), [8, -2, -2, -2, -2]);
  for (const x of [{}, { socio: 0 }, { obiettivo: 99, cappotto: true }, { riuscita: false, socio: 0, obiettivo: 110 }]) assert.equal(p(x).reduce((a, b) => a + b, 0), 0, 'la somma è zero');
});

test('briscola chiamata: la smazzata si conta alla fine; riesce con almeno i punti promessi', () => {
  const m = nuova();
  finoAlGioco(m, 1, 'D');
  finoAllaFine(m);
  const s = m.state(), sm = s.summary;
  assert.equal(s.phase, 'smazzata');
  assert.equal(sm.punti + sm.altri, 120);
  assert.equal(sm.perPosto.reduce((a, b) => a + b, 0), 120);
  const parte = sm.perPosto.reduce((t, x, seat) => t + (seat === sm.chiamante || seat === sm.socio ? x : 0), 0);
  assert.equal(sm.punti, parte);
  assert.equal(sm.riuscita, sm.punti >= 61);
  assert.deepEqual(sm.partita, puntiPartita(sm));
  assert.deepEqual(s.totali, sm.partita);
  assert.equal(m.view(null).socio, s.socio, 'a smazzata finita il compagno si vede');
  assert.deepEqual(m.legal(3), [{ type: 'avanti' }]);
  m.act(3, { type: 'avanti' });
  assert.equal(m.state().dealer, 0); assert.equal(m.state().turn, 1); assert.equal(m.state().phase, 'asta');
});

test('briscola chiamata: un giro sono cinque smazzate; vince chi ha più punti di partita', () => {
  const m = nuova({ giri: 1 });
  const rnd = createRng('a'.repeat(32)).next;
  let guard = 0;
  while (!m.status().over){
    const seat = chiMuove(m), legal = m.legal(seat);
    m.act(seat, chooseMove(m.view(seat), legal, { level: 'normale', rnd }));
    assert.ok(++guard < 2000, 'la partita non finisce');
  }
  const r = m.status().result;
  assert.equal(r.deals, 5);
  assert.equal(r.points.reduce((a, b) => a + b, 0), 0);
  assert.deepEqual(r.winners, r.points.flatMap((x, i) => (x === Math.max(...r.points) ? [i] : [])));
  assert.deepEqual(m.legal(0), []);
  assert.equal(deck40().reduce((t, c) => t + cardPoints(c), 0), 120);
});

test('briscola chiamata: il computer gioca solo mosse valide, a ogni livello, e le partite finiscono', () => {
  for (const level of ['facile', 'normale', 'bravo']) for (let k = 0; k < 8; k++){
    const m = createMatch(chiamata, { seats: 5, seed: (k + 1).toString(16).padStart(32, '0') });
    const rnd = createRng(String(k).padStart(32, '1')).next;
    let guard = 0;
    while (!m.status().over){
      const seat = chiMuove(m), legal = m.legal(seat);
      const a = chooseMove(m.view(seat), legal, { level, rnd });
      assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(a)), `${level}: ${JSON.stringify(a)}`);
      m.act(seat, a);
      assert.ok(++guard < 3000, 'la partita non finisce');
    }
  }
});

test('briscola chiamata: il computer non regala un carico al chiamante avversario se può prendere con una briscola piccola', () => {
  // audit del 18/12/2026 (docs/qa/audit-giochi/prese-a-turno.md): da ultimo, con in mano solo un tre e una briscola
  // piccola, il computer dava il tre alla presa del chiamante (che è contro di lui) invece di prendere con la briscola
  const view = { phase: 'play', seats: 5, seat: 4, chiamante: 0, socio: null, rivelato: false, briscola: 'C', chiamata: 'C1',
    hand: ['D3', 'C6'], played: [], trick: [{ seat: 0, card: 'B7' }, { seat: 1, card: 'B5' }, { seat: 2, card: 'S7' }, { seat: 3, card: 'B4' }] };
  const legal = view.hand.map((card) => ({ type: 'gioca', card }));
  for (const level of ['normale', 'bravo']) assert.equal(chooseMove(view, legal, { level, rnd: () => 0.9 }).card, 'C6', level);
});

test('briscola chiamata: nell’asta il computer passa invece di chiamare una carta che ha, se la mano non è fortissima', () => {
  // audit del 18/12/2026: arrivato al suo limite (il fante) con il fante del suo seme in mano, il computer lo chiamava e
  // giocava da solo contro quattro con una mano media (in 1.500 smazzate: 147 da solo, 111 perse)
  const view = { phase: 'asta', seats: 5, seat: 2, hand: ['D1', 'D8', 'D5', 'D4', 'C4', 'S6', 'B7', 'C2'],
    asta: { dentro: [true, true, true, false, true], offerta: { seat: 1, rank: 9, punti: 61 }, storia: [] } };
  const legal = [{ type: 'passo' }, ...chiamateValide(view.asta.offerta)];
  for (const level of ['normale', 'bravo']) assert.deepEqual(chooseMove(view, legal, { level, rnd: () => 0.5 }), { type: 'passo' }, level);
  // rimasto l'ultimo, senza chiamate degli altri, chiama lo stesso: altrimenti si ridanno le carte
  const ultimo = { ...view, asta: { dentro: [false, false, true, false, false], offerta: null, storia: [] }, hand: ['D1', 'D3', 'D5', 'D4', 'C4', 'S6', 'B7', 'C2'] };
  assert.equal(chooseMove(ultimo, [{ type: 'passo' }, ...chiamateValide(null)], { level: 'normale', rnd: () => 0.5 }).type, 'chiama');
});

// ---- Regia del tavolo (13 §5): chiamata al centro, «Passano tutti», «Chiama Bruno», fascia della parte, esito ----

/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto, carte }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena'];
/** Lo stato per l'interfaccia: seat null è la TV. */
const stRegia = (s, seat = null) => ({ table: { members: NOMI.map((name, i) => ({ id: `g${i}`, seat: i, name })), phase: s.phase === 'over' ? 'fine' : 'partita' },
  me: seat == null ? null : { seat }, view: chiamata.view(s, seat), legal: seat == null ? [] : chiamata.legal(s, seat), status: chiamata.status(s) });
/** I posti disegnati: { seat, classi, html }. */
const posti = (html) => [...html.matchAll(/<div class="bc-posto([^"]*)"[^>]*data-k="bc-posto-(\d)">([\s\S]*?)<\/div>\s*<\/div>/g)]
  .map(([, classi, seat, dentro]) => ({ seat: Number(seat), classi: classi.trim().split(/\s+/), html: dentro }));
const passanoTutti = (m) => { for (let k = 0; k < 5; k++) m.act(m.status().turn, { type: 'passo' }); };

test('briscola chiamata regia: la vista dice quante volte si sono date le carte (mano), anche quando passano tutti', () => {
  const m = nuova();
  for (const seat of [null, 0, 1, 2, 3, 4]) assert.equal(chiamata.view(m.state(), seat).mano, 1);
  passanoTutti(m);
  const v = chiamata.view(m.state(), null);
  assert.equal(v.mano, 2); assert.equal(v.deal, 1, 'la smazzata non conta'); assert.equal(v.phase, 'asta'); assert.equal(v.dealer, 4, 'ridà lo stesso mazziere');
  finoAlGioco(m); finoAllaFine(m);
  assert.equal(chiamata.view(m.state(), 2).mano, 2, 'a fine smazzata non cambia');
  m.act(0, { type: 'avanti' });
  assert.deepEqual([chiamata.view(m.state(), 3).mano, chiamata.view(m.state(), 3).deal], [3, 2]);
});

test('briscola chiamata regia: nella barra della TV chi deve chiamare o scegliere la briscola, con che cosa fa', () => {
  const m = nuova();
  const asta = ui.moment(stRegia(m.state()));
  assert.match(asta, /<small>chiama o passa<\/small>$/);
  assert.match(testoVisibile(asta), /Tocca ad Anna chiama o passa$/);
  m.act(0, { type: 'chiama', rank: 10 });
  for (let k = 0; k < 4; k++) m.act(m.status().turn, { type: 'passo' });
  const seme = ui.moment(stRegia(m.state()));
  assert.match(seme, /<small>sceglie la briscola<\/small>$/);
  assert.match(testoVisibile(seme), /Tocca ad Anna sceglie la briscola$/);
  m.act(0, { type: 'seme', suit: 'D' });
  assert.match(testoVisibile(ui.moment(stRegia(m.state()))), /Tocca ad Anna$/, 'nel gioco solo di chi è il turno');
});

test('briscola chiamata regia: nell’asta e nella scelta del seme la chiamata in corso sta al centro, in grande', () => {
  const m = nuova();
  const centro = (s, seat = null) => {
    const c = /<div class="bc-contratto bc-chiamata" data-evita>([\s\S]*?)<\/div>/.exec(ui.table(stRegia(s, seat)));
    return c ? testoVisibile(c[1]) : null;
  };
  assert.equal(centro(m.state()), 'Chi chiama?');
  m.act(0, { type: 'chiama', rank: 1 });
  for (const seat of [null, 3]) assert.equal(centro(m.state(), seat), 'Si chiama l’asso di Anna');
  assert.equal(centro(m.state(), 0), 'Si chiama l’asso hai chiamato tu', 'a chi ha chiamato, senza il suo nome (il giro di prova lo chiama «Tu»)');
  m.act(1, { type: 'chiama', rank: 10 });
  assert.equal(centro(m.state()), 'Si chiama il re di Bruno');
  m.act(2, { type: 'chiama', rank: 2 });
  assert.equal(centro(m.state()), 'Si chiama il due di Carla', 'il due a 61 si dice senza punti');
  m.act(3, { type: 'chiama', rank: 2, punti: 65 });
  assert.equal(centro(m.state()), 'Si chiama il due a 65 di Dario');
  for (const seat of [4, 0, 1, 2]) m.act(seat, { type: 'passo' });
  assert.equal(m.state().phase, 'seme');
  assert.equal(centro(m.state()), 'Si chiama il due a 65 di Dario', 'nella scelta del seme resta la chiamata');
  m.act(3, { type: 'seme', suit: 'C' });
  assert.equal(centro(m.state()), null, 'nel gioco c’è la riga della carta chiamata');
  assert.match(ui.table(stRegia(m.state())), /<div class="bc-contratto" data-evita>/);
});

test('briscola chiamata regia: se passano tutti, un fotogramma con tutti a «Passo» e la scena «Passano tutti»', () => {
  const m = nuova();
  for (let k = 0; k < 4; k++) m.act(m.status().turn, { type: 'passo' });
  const prima = m.state();
  m.act(m.status().turn, { type: 'passo' });
  const dopo = m.state();
  for (const seat of [null, 0, 4]){
    const fr = ui.frames(stRegia(prima, seat), stRegia(dopo, seat));
    assert.equal(fr.length, 2); assert.equal(fr[0].ms, 1500); assert.equal(fr[1].ms, 0);
    const f = fr[0].state;
    assert.deepEqual(f.legal, []); assert.equal(f.view.turn, null);
    assert.deepEqual(f.view.asta.dentro, [false, false, false, false, false]);
    assert.deepEqual(f.view.hand, prima.hands[seat] ?? undefined, 'nel fotogramma le carte di prima');
    const html = ui.table(f);
    assert.deepEqual(segni(html), [{ k: 'scena-bc-passano-1', livello: '2', titolo: 'Passano tutti', sotto: 'Si ridanno le carte' }]);
    const p = posti(html);
    assert.equal(p.length, seat == null ? 5 : 4);
    assert.ok(p.every((x) => /Passo/.test(x.html)), 'tutti hanno passato');
    assert.doesNotMatch(html, /bc-chiamata/, 'al centro non c’è la chiamata');
    assert.equal(ui.moment(f), '');
    assert.equal(fr[1].state.view.mano, 2);
    assert.deepEqual(segni(ui.table(fr[1].state)), [], 'con le carte nuove la scena non c’è più');
  }
  const una = nuova(), p0 = una.state();
  una.act(0, { type: 'passo' });
  assert.deepEqual(ui.frames(stRegia(p0), stRegia(una.state())).map((f) => f.ms), [0], 'un passo solo: niente fotogramma');
  passanoTutti(una);
  const due = una.state(); passanoTutti(una);
  assert.deepEqual(segni(ui.table(ui.frames(stRegia(due), stRegia(una.state()))[0].state)).map((x) => x.k), ['scena-bc-passano-2'], 'ogni volta una chiave nuova');
});

test('briscola chiamata regia: all’inizio del gioco «Chiama Anna», i punti da fare e la carta chiamata, finché nessuno gioca', () => {
  const m = nuova();
  finoAlGioco(m, 10, 'D');
  for (const seat of [null, 0, 2]){
    assert.deepEqual(segni(ui.table(stRegia(m.state(), seat))), [{ k: 'scena-bc-1-chiama', livello: '3', titolo: 'Chiama Anna', sotto: '61 punti da fare', carte: 'D10' }]);
  }
  m.act(0, { type: 'gioca', card: m.legal(0).find((a) => a.card !== 'D10').card });
  assert.deepEqual(segni(ui.table(stRegia(m.state()))).filter((x) => /-chiama$/.test(x.k)), []);

  const d = nuova();
  d.act(0, { type: 'chiama', rank: 2 });
  d.act(1, { type: 'chiama', rank: 2, punti: 70 });
  for (let k = 0; k < 4; k++) d.act(d.status().turn, { type: 'passo' });
  d.act(1, { type: 'seme', suit: 'S' });
  assert.deepEqual(segni(ui.table(stRegia(d.state()))), [{ k: 'scena-bc-1-chiama', livello: '3', titolo: 'Chiama Bruno', sotto: '70 punti da fare', carte: 'S2' }]);
});

test('briscola chiamata regia: svelato il compagno, lui e il chiamante hanno la stessa fascia; prima nessuno', () => {
  const m = nuova();
  finoAlGioco(m, 10, 'D');
  let guard = 0;
  while (chiamata.view(m.state(), null).socio == null){
    for (const seat of [null, 0, 1, 2, 3, 4]) assert.ok(posti(ui.table(stRegia(m.state(), seat))).every((p) => !p.classi.includes('bc-parte')));
    const s = chiMuove(m); m.act(s, m.legal(s)[0]); assert.ok(++guard < 50);
  }
  const v = chiamata.view(m.state(), null);
  const parte = [...new Set([v.chiamante, v.socio])].sort();
  assert.deepEqual(posti(ui.table(stRegia(m.state()))).filter((p) => p.classi.includes('bc-parte')).map((p) => p.seat).sort(), parte);
  for (const seat of [0, 1, 2, 3, 4]){
    assert.deepEqual(posti(ui.table(stRegia(m.state(), seat))).filter((p) => p.classi.includes('bc-parte')).map((p) => p.seat).sort(), parte.filter((x) => x !== seat));
  }
});

test('briscola chiamata regia: il mazziere ha la sua targhetta, solo lui', () => {
  const m = nuova();
  const conMazziere = (s, seat) => posti(ui.table(stRegia(s, seat))).filter((p) => /bc-mazziere/.test(p.html)).map((p) => p.seat);
  assert.deepEqual(conMazziere(m.state(), null), [4]);
  assert.match(posti(ui.table(stRegia(m.state()))).find((p) => p.seat === 4).html, />Mazziere</);
  assert.deepEqual(conMazziere(m.state(), 0), [4]);
  assert.deepEqual(conMazziere(m.state(), 4), [], 'sul telefono del mazziere il suo posto non c’è');
  finoAlGioco(m); finoAllaFine(m); m.act(0, { type: 'avanti' });
  assert.deepEqual(conMazziere(m.state(), null), [0], 'alla smazzata dopo il mazzo passa');
});

test('briscola chiamata regia: l’ultima presa della smazzata e della partita resta in vista, poi l’esito della chiamata', () => {
  const m = nuova();
  finoAlGioco(m, 10, 'D');
  let guard = 0;
  while (m.state().hands.some((h) => h.length > 0) && !(m.state().trick.length === 4 && m.state().hands.flat().length === 1)){
    const s = chiMuove(m); m.act(s, m.legal(s)[0]); assert.ok(++guard < 60);
  }
  const prima = m.state(), ultimo = chiMuove(m), carta = m.legal(ultimo)[0];
  const fine = chiamata.apply(prima, ultimo, carta);
  const partitaFinita = chiamata.apply({ ...prima, dealNo: 4 }, ultimo, carta);
  assert.equal(fine.phase, 'smazzata'); assert.equal(partitaFinita.phase, 'over');
  for (const dopo of [fine, partitaFinita]) for (const seat of [null, 1]){
    const fr = ui.frames(stRegia(prima, seat), stRegia(dopo, seat));
    assert.equal(fr.length, 2); assert.equal(fr[0].ms, 1500);
    const f = fr[0].state;
    assert.equal(f.table.phase, 'partita', 'il tavolo resta in partita');
    assert.equal(f.view.phase, 'play'); assert.equal(f.view.showWinner, dopo.lastTrick.winner);
    const html = ui.table(f);
    assert.equal((html.match(/class="bc-giocata/g) || []).length, 5);
    assert.deepEqual(posti(html).filter((p) => p.classi.includes('prende')).map((p) => p.seat), seat === dopo.lastTrick.winner ? [] : [dopo.lastTrick.winner]);
    assert.match(testoVisibile(ui.moment(f)), seat === dopo.lastTrick.winner ? /Prendi$/ : new RegExp(`Prende ${NOMI[dopo.lastTrick.winner]}$`));
    assert.equal(fr[1].state.table.phase, dopo.phase === 'over' ? 'fine' : 'partita');
  }
  // l'esito della chiamata, se la partita va avanti
  const esito = (s) => segni(ui.table(stRegia(s)));
  const sm = fine.summary;
  assert.deepEqual(esito(fine), [{ k: 'scena-bc-1-esito', livello: '3', titolo: sm.riuscita ? 'Chiamata riuscita' : 'Chiamata fallita', ...(sm.cappotto ? { sotto: 'Cappotto: vale doppio' } : {}) }]);
  assert.deepEqual(esito({ ...fine, summary: { ...sm, riuscita: true, cappotto: false } }), [{ k: 'scena-bc-1-esito', livello: '3', titolo: 'Chiamata riuscita' }]);
  assert.deepEqual(esito({ ...fine, summary: { ...sm, riuscita: false, cappotto: true } }), [{ k: 'scena-bc-1-esito', livello: '3', titolo: 'Chiamata fallita', sotto: 'Cappotto: vale doppio' }]);
  assert.deepEqual(segni(ui.table(stRegia(fine, 3))).map((x) => x.titolo), [sm.riuscita ? 'Chiamata riuscita' : 'Chiamata fallita'], 'la stessa sui telefoni');
  assert.deepEqual(esito(partitaFinita), [], 'a partita finita c’è il pannello della fine');
});
