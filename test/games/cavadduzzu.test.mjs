import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import game, { PUNTI, SEMI, STAZIONI, TEMPI, postiCavalli } from '../../games/cavadduzzu/rules.js';
import { chooseMove } from '../../games/cavadduzzu/bot.js';
import ui, { cronaca, tifa } from '../../games/cavadduzzu/ui.js';
import { cavalloSVG } from '../../games/cavadduzzu/cavalli.js';
import { GUIDE } from '../../games/guide.js';
import { createMatch, RuleError } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { createTable, handle, presence, tick, wakeAt } from '../../services/table/src/table.js';

const seedOf = (k) => (k * 2654435761 % 4294967296).toString(16).padStart(32, '0');
const members = (n) => Array.from({ length: n }, (_, seat) => ({ id: `g${seat}`, name: `Gioc ${seat}`, seat }));
const st = (m, seat, tv = 0) => ({ table: { members: members(m.seats), options: m.options, game: 'cavadduzzu', phase: m.status().over ? 'fine' : 'partita', tv }, me: seat == null ? null : { seat, id: `g${seat}` },
  view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() });
/** Fa scegliere un cavallo a caso a chi manca. */
const scegliTutti = (m, rng) => { for (let p = 0; p < m.seats; p++) if (m.view(p).phase === 'puntata' && m.view(p).mio == null) m.act(p, chooseMove(m.view(p), m.legal(p), { rnd: () => rng.next() })); };
/** La mossa che farebbe il tavolo da solo: la carta, o la corsa dopo del palio. */
const avanti = (m) => m.act(0, m.legal(0).find((a) => a.type !== 'punta'));
const testo = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

test('cavadduzzu: si tolgono i quattro cavalli, sette stazioni coperte, la vista non mostra mazzo né stazioni', () => {
  const s = game.setup({ seats: 3, options: {}, rng: createRng(seedOf(1)) });
  assert.equal(s.stazioni.length, STAZIONI);
  assert.equal(s.mazzo.length, 40 - 4 - STAZIONI);
  assert.ok([...s.mazzo, ...s.stazioni].every((c) => rankOf(c) !== 9), 'nessun cavallo nel mazzo');
  const v = JSON.stringify(game.view(s, 1));
  for (const c of [...s.mazzo, ...s.stazioni]) assert.ok(!v.includes(`"${c}"`), `${c} non si vede`);
});

test('cavadduzzu: prima ognuno sceglie il cavallo, poi solo il mazziere scopre; il cavallo del seme avanza', () => {
  const m = createMatch(game, { seats: 3, seed: seedOf(2) });
  assert.equal(m.legal(1).length, 4);
  assert.deepEqual(m.legal(0).map((a) => a.seme), SEMI);
  assert.throws(() => m.act(0, { type: 'scopri' }), RuleError);
  m.act(0, { type: 'punta', seme: 'C' }); m.act(1, { type: 'punta', seme: 'C' });
  assert.deepEqual(m.legal(0), []);
  m.act(2, { type: 'punta', seme: 'S' });
  assert.deepEqual(m.legal(1), []);
  assert.deepEqual(m.legal(0), [{ type: 'scopri' }]);
  m.act(0, { type: 'scopri' });
  const v = m.view(null);
  assert.equal(v.pos[suitOf(v.ultima)], 1);
  assert.equal(Object.values(v.pos).reduce((a, b) => a + b, 0), 1);
});

test('cavadduzzu: la corsa finisce sempre, vince chi ha scelto il cavallo arrivato (anche più persone, anche nessuno)', () => {
  let nessuno = 0, insieme = 0;
  for (let k = 1; k <= 300; k++){
    const m = createMatch(game, { seats: 3, seed: seedOf(k) });
    scegliTutti(m, createRng(seedOf(k + 999)));
    let guard = 0;
    while (!m.status().over && guard++ < 40) avanti(m);
    const r = m.status().result;
    assert.ok(m.status().over, `corsa ${k} finita`);
    assert.equal(r.pos[r.vince], STAZIONI);
    assert.ok(Object.entries(r.pos).every(([s, x]) => s === r.vince || x < STAZIONI));
    const scelte = m.view(null).scelte;
    assert.deepEqual(r.winners, scelte.flatMap((x, i) => (x === r.vince ? [i] : [])));
    if (!r.winners.length) nessuno++;
    if (r.winners.length > 1) insieme++;
  }
  assert.ok(nessuno > 0 && insieme > 0);
});

test('cavadduzzu: le due scelte del tavolo sono spente di base, e la prima corsa del palio ha lo stesso mazzo di una corsa sola', () => {
  assert.equal(game.options.corse.default, 1);
  assert.equal(game.options.stazioni.default, 'ferme');
  const una = game.setup({ seats: 4, options: { corse: 1, stazioni: 'ferme' }, rng: createRng(seedOf(9)) });
  const palio = game.setup({ seats: 4, options: { corse: 3, stazioni: 'ferme' }, rng: createRng(seedOf(9)) });
  assert.deepEqual([una.mazzo, una.stazioni], [palio.mazzo, palio.stazioni]);
  assert.equal(una.punti, undefined);
  assert.equal(una.dopo, undefined);
  assert.match(game.options.corse.help, /regola di Desco/);
  assert.match(game.options.stazioni.help, /internazionale: in Sicilia le stazioni restano coperte/);
});

test('cavadduzzu: il palio, 3 corse, si sceglie ogni volta e i punti sono 3-2-1-0 secondo il posto del cavallo', () => {
  assert.deepEqual(PUNTI, [3, 2, 1, 0]);
  assert.deepEqual(postiCavalli({ D: 7, C: 5, S: 5, B: 0 }), { D: 1, C: 2, S: 2, B: 4 });
  for (let k = 1; k <= 300; k++){
    const m = createMatch(game, { seats: 4, seed: seedOf(k), options: { corse: 3 } }), rng = createRng(seedOf(k + 5000)), conto = Array(4).fill(0);
    for (let corsa = 1; corsa <= 3; corsa++){
      assert.equal(m.view(null).corsa, corsa);
      assert.equal(m.view(null).phase, 'puntata');
      assert.ok(m.view(null).scelte.every((x) => x == null), 'si sceglie di nuovo');
      scegliTutti(m, rng);
      while (m.view(null).phase === 'corsa') avanti(m);
      const v = m.view(null), posti = postiCavalli(v.pos);
      v.scelte.forEach((s, i) => { conto[i] += [3, 2, 1, 0][posti[s] - 1]; });
      assert.deepEqual(v.punti, conto);
      assert.equal(m.status().over, corsa === 3);
      if (corsa < 3){
        assert.equal(v.phase, 'arrivo');
        assert.throws(() => m.act(1, { type: 'riparti' }), RuleError);
        avanti(m);
      }
    }
    const r = m.status().result, max = Math.max(...conto);
    assert.deepEqual(r.winners, max ? conto.flatMap((x, i) => (x === max ? [i] : [])) : []);
    assert.deepEqual(r.ranking.map((p) => conto[p]), [...conto].sort((a, b) => b - a));
  }
});

test('cavadduzzu: nel palio il mazzo, le stazioni e le corse che vengono dopo non escono mai dalla vista', () => {
  let s = game.setup({ seats: 2, options: { corse: 3, stazioni: 'girate' }, rng: createRng(seedOf(12)) });
  let visti = 0;
  for (let k = 0; k < 200 && s.phase !== 'over'; k++){
    for (const seat of [null, 0, 1]){
      const v = game.view(s, seat), pubbliche = new Set([...s.uscite, ...s.stazioni.slice(0, s.girate)]);
      const trovate = (JSON.stringify(v).match(/"[DCSB]\d+"/g) || []).map((x) => x.slice(1, -1));
      assert.ok(trovate.every((c) => pubbliche.has(c)), 'solo carte uscite e stazioni girate');
      assert.ok(!('dopo' in v) && !('mazzo' in v));
      const html = ui.table({ ...st({ seats: 2, options: {}, view: () => v, legal: () => [], status: () => game.status(s) }, seat) });
      const coperta = [...s.mazzo, ...s.stazioni.slice(s.girate)].find((c) => html.includes(`"${c}"`) || html.includes(`#c-${c}"`));
      assert.equal(coperta, undefined, 'nemmeno nel disegno');
      visti++;
    }
    const seat = s.phase === 'puntata' ? s.scelte.indexOf(null) : 0;
    s = game.apply(s, seat, game.legal(s, seat)[k % game.legal(s, seat).length]);
  }
  assert.equal(s.phase, 'over');
  assert.ok(visti > 100);
});

test('cavadduzzu: le stazioni che si girano: si passa tutti, si gira una carta sola, si torna indietro di uno; la corsa finisce sempre', () => {
  let girate = 0;
  for (let k = 1; k <= 10000; k++){
    let s = game.setup({ seats: 2, options: { stazioni: 'girate' }, rng: createRng(seedOf(k)) });
    s = game.apply(game.apply(s, 0, { type: 'punta', seme: 'D' }), 1, { type: 'punta', seme: 'B' });
    while (s.phase === 'corsa'){
      const prima = s, minimo = (x) => Math.min(...SEMI.map((c) => x.pos[c]));
      s = game.apply(s, 0, { type: 'scopri' });
      const seme = suitOf(s.uscite.at(-1)), attesa = { ...prima.pos, [seme]: prima.pos[seme] + 1 };
      if (s.girate > prima.girate){
        girate++;
        assert.equal(s.girate, prima.girate + 1, 'al più una per carta');
        assert.ok(minimo({ pos: attesa }) >= s.girate, 'tutti l’hanno raggiunta');
        assert.equal(s.indietro, suitOf(s.stazioni[s.girate - 1]));
        attesa[s.indietro]--;
      } else assert.equal(s.indietro, null);
      assert.deepEqual(s.pos, attesa);
      assert.ok(minimo(s) >= 0, 'mai dietro la partenza');
    }
    assert.equal(s.phase, 'over');
  }
  assert.ok(girate > 1000);
});

test('cavadduzzu: «Curri!» si manda una volta per carta, da 1 a 9 tocchi, e non cambia la corsa', () => {
  const m = createMatch(game, { seats: 3, seed: seedOf(21) }), g = createMatch(game, { seats: 3, seed: seedOf(21) });
  assert.throws(() => m.act(0, { type: 'tifa', tocchi: '3' }), RuleError, 'prima della corsa non si tifa');
  for (const x of [m, g]) ['D', 'C', 'C'].forEach((seme, p) => x.act(p, { type: 'punta', seme }));
  while (!g.status().over){
    m.act(1, { type: 'tifa', tocchi: '9' });
    assert.throws(() => m.act(1, { type: 'tifa', tocchi: '1' }), /aspetta la prossima carta/);
    m.act(0, { type: 'tifa', tocchi: '2' });
    assert.deepEqual(m.view(2).tifo, [[1, 9], [0, 2]]);
    avanti(m); avanti(g);
    assert.deepEqual(m.view(null).pos, g.view(null).pos);
    assert.deepEqual(m.view(null).uscite, g.view(null).uscite);
    assert.deepEqual(m.view(null).tifo, []);
  }
  assert.deepEqual(m.status().result, g.status().result);
  assert.throws(() => m.act(1, { type: 'tifa', tocchi: '1' }));
  const c = createMatch(game, { seats: 2, seed: seedOf(3) });
  c.act(0, { type: 'punta', seme: 'D' }); c.act(1, { type: 'punta', seme: 'B' });
  for (const tocchi of ['0', '', '10', 'a', 5, null]) assert.throws(() => c.act(1, { type: 'tifa', tocchi }));
  assert.deepEqual(c.legal(1), [], 'il tifo non sta fra le mosse che il tavolo aspetta');
  assert.ok(game.aParte({ type: 'tifa' }) && !game.aParte({ type: 'scopri' }));
});

test('cavadduzzu: i tocchi si contano sul telefono e parte al più una mossa ogni 2 secondi e ogni carta', () => {
  const m = createMatch(game, { seats: 2, seed: seedOf(4) });
  m.act(0, { type: 'punta', seme: 'D' }); m.act(1, { type: 'punta', seme: 'B' });
  let r = tifa(st(m, 1), null, 10000);
  assert.deepEqual(r.action, { type: 'tifa', tocchi: '1' });
  m.act(1, r.action);
  for (let k = 0; k < 14; k++){ r = tifa(st(m, 1), r.sel, 10100 + k * 100); assert.equal(r.action, undefined); }
  assert.equal(r.sel.tocchi, 15);
  avanti(m);   // carta nuova, ma non sono passati due secondi
  r = tifa(st(m, 1), r.sel, 11900);
  assert.equal(r.action, undefined);
  r = tifa(st(m, 1), r.sel, 12000);
  assert.deepEqual(r.action, { type: 'tifa', tocchi: '9' }, 'il conto si ferma a 9');
  assert.equal(tifa(st(m, null), null, 0), null);
  assert.ok(ui.keep(st(m, 1), r.sel), 'il conto resta quando arriva uno stato nuovo');
});

test('cavadduzzu: una partita salvata prima del rinnovo va avanti', () => {
  let s = game.setup({ seats: 2, options: {}, rng: createRng(seedOf(6)) });
  for (const k of ['girano', 'corse', 'corsa', 'girate', 'indietro', 'tifo']) delete s[k];
  s = game.apply(game.apply(s, 0, { type: 'punta', seme: 'D' }), 1, { type: 'punta', seme: 'B' });
  assert.doesNotThrow(() => ui.table(st({ seats: 2, options: {}, view: (p) => game.view(s, p), legal: () => [], status: () => game.status(s) }, null)));
  s = game.apply(s, 1, { type: 'tifa', tocchi: '4' });
  while (s.phase !== 'over') s = game.apply(s, 0, { type: 'scopri' });
  assert.equal(game.view(s, 0).corse, 1);
});

test('cavadduzzu: quattro cavalli disegnati qui, diversi fra loro e tutti verso il traguardo', () => {
  const disegni = SEMI.map((s) => cavalloSVG(s));
  assert.equal(new Set(disegni.map((d) => d.replace(/#[0-9A-Fa-f]{3,6}/g, '').replace(/nap-\w+/g, ''))).size, 4, 'diversi anche senza i colori e senza il seme');
  for (const d of disegni){ assert.ok(!/scale\(-1/.test(d), 'nessuno è girato al contrario'); assert.match(d, /cv-ant/); assert.match(d, /cv-post/); }
});

test('cavadduzzu: sulla TV sette stazioni sole, quattro corsie che non si coprono, la folla che si accende', () => {
  const m = createMatch(game, { seats: 20, seed: seedOf(5) });
  scegliTutti(m, createRng(seedOf(55)));
  avanti(m);
  let tv = ui.table(st(m, null));
  assert.equal((tv.match(/class="cv-stazione/g) || []).length, 7);
  assert.equal((tv.match(/class="cv-corsia[^>]*data-evita/g) || []).length, 4);
  assert.ok(Math.max(...tv.split('class="cv-corsia').slice(1).map((c) => (c.match(/class="pedina/g) || []).length)) <= 4, 'al più quattro pedine per corsia');
  assert.match(tv, /class="cv-altri">\+\d/);
  assert.equal((tv.match(/cv-tifo-0/g) || []).length, 4);
  m.act(1, { type: 'tifa', tocchi: '9' });
  tv = ui.table(st(m, null));
  assert.equal((tv.match(/cv-tifo-0/g) || []).length, 3);
  assert.equal((tv.match(/cv-tifo-2/g) || []).length, 1);
});

test('cavadduzzu: la telecronaca dice una cosa nuova a ogni carta', () => {
  let uguali = 0, carte = 0;
  for (let k = 1; k <= 300; k++){
    const m = createMatch(game, { seats: 2, seed: seedOf(k), options: { stazioni: k % 2 ? 'ferme' : 'girate' } });
    scegliTutti(m, createRng(seedOf(k)));
    let prima = cronaca(m.view(null));
    while (!m.status().over){ avanti(m); const ora = cronaca(m.view(null)); carte++;
      // due stazioni girate di fila per lo stesso cavallo sono lo stesso fatto due volte: lì la frase può tornare
      if (ora === prima && !m.view(null).indietro) uguali++; prima = ora; }
    assert.match(prima, /^Vince (Denari|Coppe|Spade|Bastoni)!$/);
  }
  assert.equal(uguali, 0, `${uguali} su ${carte}`);
});

test('cavadduzzu: l’arrivo si vede per 3 secondi prima del foglio della fine; il tifo non apre fotogrammi', () => {
  for (const opzioni of [{}, { corse: 3 }]){
    const m = createMatch(game, { seats: 2, seed: seedOf(8), options: opzioni });
    scegliTutti(m, createRng(seedOf(8)));
    let prima = st(m, null);
    m.act(1, { type: 'tifa', tocchi: '3' });
    assert.equal(ui.frames(prima, st(m, null)).length, 1);
    while (m.view(null).phase === 'corsa'){ prima = st(m, null); avanti(m); }
    const f = ui.frames(prima, st(m, null));
    assert.equal(f.length, 2);
    assert.ok(f[0].ms >= 2500 && f[0].ms <= 4000);
    assert.equal(f[0].state.table.phase, 'partita', 'il foglio della fine aspetta');
    assert.match(ui.table(f[0].state), /cv-foto[\s\S]*Vince (Denari|Coppe|Spade|Bastoni)!/);
    assert.equal(f[1].state.table.phase, opzioni.corse ? 'partita' : 'fine');
    assert.equal(game.pausa({ phase: 'arrivo' }), TEMPI.arrivo);
  }
});

test('cavadduzzu: il passo indietro si vede dopo il passo avanti', () => {
  let visto = false;
  for (let k = 1; k < 50 && !visto; k++){
    const m = createMatch(game, { seats: 2, seed: seedOf(k), options: { stazioni: 'girate' } });
    scegliTutti(m, createRng(seedOf(k)));
    while (!m.status().over && !visto){
      const prima = st(m, null); avanti(m);
      const v = m.view(null);
      if (!v.indietro) continue;
      const f = ui.frames(prima, st(m, null));
      assert.equal(f[0].state.view.pos[v.indietro], v.pos[v.indietro] + 1);
      assert.equal(f[0].state.view.girate.length, v.girate.length - 1);
      assert.match(ui.table(f[1].state), /torna indietro!/);
      visto = true;
    }
  }
  assert.ok(visto);
});

test('cavadduzzu: la fine con un vincitore ha la coppa; senza, dice con gentilezza chi c’è andato più vicino', () => {
  let con = 0, senza = 0;
  for (let k = 1; k <= 60; k++){
    const m = createMatch(game, { seats: 2, seed: seedOf(k) });
    scegliTutti(m, createRng(seedOf(k + 70)));
    while (!m.status().over) avanti(m);
    const html = ui.result(st(m, null)), r = m.status().result;
    if (r.winners.length){ con++; assert.match(html, /^<p class="fine-figura">/); continue; }
    senza++;
    assert.match(html, /^<h2 class="fine-titolo">Vince (Denari|Coppe|Spade|Bastoni)!<\/h2>/, 'niente coppa');
    assert.match(testo(html), /Nessuno l’aveva scelto\. (Il|I) più vicin[oi] (è|sono) /);
  }
  assert.ok(con && senza);
});

test('cavadduzzu: il telefono', () => {
  const m = createMatch(game, { seats: 2, seed: seedOf(5) });
  const scelta = ui.hand(st(m, 1));
  assert.match(scelta, /Scegli il tuo cavallo/);
  assert.equal((scelta.match(/data-act="punta:[DCSB]"/g) || []).length, 4);
  assert.deepEqual(ui.act(st(m, 1), 'punta:B'), { type: 'punta', seme: 'B' });
  m.act(1, { type: 'punta', seme: 'B' });
  assert.match(ui.hand(st(m, 1)), /Hai scelto Bastoni[\s\S]*Stai aspettando Gioc 0\./);
  m.act(0, { type: 'punta', seme: 'D' });
  avanti(m);
  assert.match(ui.hand(st(m, 1)), /data-act="curri"[\s\S]*non fa correre il cavallo/);
  assert.match(ui.hand(st(m, 1, 1)), /Il tifo si vede sulla TV/);
  assert.equal((ui.table(st(m, 1, 1)).match(/class="cv-corsia/g) || []).length, 1, 'con la TV una pista sola');
  assert.equal((ui.table(st(m, 1)).match(/class="cv-corsia/g) || []).length, 4);
});

test('cavadduzzu: nei testi del gioco e nella guida nessuna parola di denaro', () => {
  const vietate = /\b(sold[io]|scommess\w*|scommett\w*|vincit\w*|denaro|euro|premi[o]?|puntat[ae]|puntare|quot[ae])\b/i;
  assert.doesNotMatch(JSON.stringify(GUIDE.cavadduzzu), vietate);
  assert.doesNotMatch(JSON.stringify(game.options), vietate);
  const m = createMatch(game, { seats: 3, seed: seedOf(31), options: { corse: 3, stazioni: 'girate' } }), rng = createRng(seedOf(31));
  while (!m.status().over){
    for (const seat of [null, 0]) assert.doesNotMatch(testo(ui.table(st(m, seat)) + ui.hand(st(m, seat))), vietate);
    if (m.view(null).phase === 'puntata') scegliTutti(m, rng); else avanti(m);
  }
  assert.doesNotMatch(testo(ui.result(st(m, 0))), vietate);
});

test('cavadduzzu: lo stile regge le TV vecchie', () => {
  const css = readFileSync(new URL('../../games/cavadduzzu/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /:has\(|color-mix|@container|infinite|\d(cq[wh]|dvh|svh)/);
});

test('cavadduzzu: al tavolo vero il tifo non sposta la carta in arrivo, non fa partire attese e il registro resta corto', async () => {
  const giochi = { cavadduzzu: { rules: game, bot: chooseMove } }, atts = [], n = 6, table = createTable('ABCDE', 1000);
  const manda = (i, msg, now, online) => handle(table, atts[i], msg, { games: giochi, now, ...(online ? { online } : {}) });
  for (let i = 0; i < n; i++){ atts.push({ role: 'p' }); assert.ok((await manda(i, { t: 'ciao', name: `Gioc ${i}`, key: `chiave-segreta-numero-${i}`.padEnd(24, 'x') }, 1000)).ok); }
  assert.ok((await manda(0, { t: 'gioco', game: 'cavadduzzu' }, 1000)).ok);
  const tutti = new Set(atts.map((a) => a.id));
  assert.ok((await manda(0, { t: 'via' }, 2000, tutti)).ok);
  for (let i = 0; i < n; i++) await manda(i, { t: 'numero', impronta: table.mescola?.impronta, numero: String(i + 1).repeat(32) }, 2000, tutti);
  presence(table, tutti, 2000);
  for (let i = 0; i < n; i++) assert.ok((await manda(i, { t: 'mossa', action: { type: 'punta', seme: SEMI[i % 4] } }, 2500, tutti)).ok);
  let now = 2500, tifi = 0;
  while (table.phase === 'partita'){
    const quando = wakeAt(table, now);
    for (let i = 0; i < n; i++){ assert.ok((await manda(i, { t: 'mossa', action: { type: 'tifa', tocchi: '7' } }, now + 500 + i, tutti)).ok); tifi++; }
    assert.equal(wakeAt(table, now + 600), quando, 'la carta esce quando doveva');
    assert.equal(table.scade, null);
    now = quando; tick(table, { games: giochi, now });
  }
  assert.equal(table.phase, 'fine');
  assert.ok(tifi > 40);
  assert.ok(JSON.stringify(table.match.log).length / tifi < 60, 'una voce del registro è di poche decine di lettere');
});
