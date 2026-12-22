// Sette e mezzo · le prove del rinnovo del 22/12/2026 (docs/gaming-hub/rinnovo/giochi/sette-e-mezzo.md): la carta che si
// sfila (SEM-1), la resa dei conti e la mano nuova da sola (SEM-2), il banco che gira (SEM-3), come sei messo contro il
// banco (SEM-4), i momenti grandi e la matta (SEM-5). Le regole di base sono in sette-e-mezzo.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import game, { GIRO, MATTA, RACCOLTA, SCOPERTA, tempiResa, tempoCarta } from '../../games/sette-e-mezzo/rules.js';
import { chooseMove } from '../../games/sette-e-mezzo/bot.js';
import ui from '../../games/sette-e-mezzo/ui.js';
import { createMatch, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { createTable, handle, stateFor, tick } from '../../services/table/src/table.js';

const NOMI = ['Ada', 'Pino', 'Lella', 'Ugo', 'Rosa', 'Tina', 'Vera', 'Luca', 'Nico', 'Olga', 'Sara', 'Dino'];
const sum = (l) => l.reduce((a, b) => a + b, 0);
/** Uno stato con le carte coperte e il mazzo decisi dalla prova. */
function prepara({ nascoste, mazzo = [], options = {}, chips }){
  const s = structuredClone(game.setup({ seats: nascoste.length, options: { ...resolveOptions(game, options) }, rng: createRng('0123456789abcdef0123456789abcdef') }));
  nascoste.forEach((c, i) => { s.hands[i].cards = [c]; });
  s.stock = mazzo.slice();
  if (chips) s.chips = chips.slice();
  return s;
}
const run = (s, mosse) => mosse.reduce((x, [seat, type]) => game.apply(x, seat, { type }), s);
const stato = (s, seat = null, ritmo) => ({ table: { members: Array.from({ length: s.n }, (_, i) => ({ id: `g${i}`, name: NOMI[i], seat: i, bot: null })), options: s.options, game: 'sette-e-mezzo', ...(ritmo ? { ritmo } : {}) },
  me: seat == null ? null : { seat, id: `g${seat}` }, view: game.view(s, seat), legal: seat == null ? [] : game.legal(s, seat).filter((a) => a.type !== 'avanti'), status: game.status(s) });
/** Tutto ciò che uno schermo disegna di uno stato. */
const disegno = (st) => [ui.table(st), ui.moment(st), ui.arena(st), st.me ? ui.hand(st) + ui.conti(st) : ''].join('\n');
const posto = (html, nome) => html.split('<div class="sm-posto').find((p) => p.includes(`chi-nome">${nome}<`)) || '';
const passaggio = (a, b, seat = null) => ui.frames(stato(a, seat), stato(b, seat));

// ---- SEM-1: la carta si sfila
test('sette e mezzo sfila: mentre la carta è coperta TV e telefoni degli altri non hanno né la carta né il totale nuovo', () => {
  const prima = prepara({ nascoste: ['B5', 'C2', 'S6'], mazzo: ['D7', 'B1'] });
  for (const mazzo of [['D7', 'B1'], ['D4', 'B1'], [MATTA, 'B1']]){              // sballa, resta in gioco, sette e mezzo
    const a = { ...structuredClone(prima), stock: mazzo }, b = game.apply(a, 1, { type: 'carta' });
    for (const seat of [null, 0, 2]){
      const [f, dopo] = passaggio(a, b, seat);
      const testo = JSON.stringify([f.state.view, f.state.legal]) + disegno(f.state);
      assert.ok(!testo.includes(mazzo[0]), `${seat}: la carta che arriva non c’è`);
      assert.ok(!disegno(f.state).includes('data-card="C2"'), `${seat}: nemmeno la coperta`);
      assert.match(posto(ui.table(f.state), 'Pino'), /sm-sfila/);
      assert.doesNotMatch(posto(ui.table(f.state), 'Pino'), /sm-punti|sm-via|sm-trema/, `${seat}: niente che dica com’è andata`);
      assert.match(ui.moment(f.state), /Pino chiede carta/);
      assert.ok(posto(ui.table(dopo.state), 'Pino').includes(`data-card="${mazzo[0]}"`), 'poi si vede');
      assert.equal(dopo.ms, 0);
    }
    // chi l'ha chiesta vede la sua, sotto il dorso che scivola; il totale nuovo no
    const [mia] = passaggio(a, b, 1), html = ui.hand(mia.state);
    assert.ok(html.includes(`data-card="${mazzo[0]}"`));
    assert.match(html, /sm-dorso-mio/); assert.match(html, /Hai 2"/); assert.doesNotMatch(html, /data-act=/, 'intanto non si tocca niente');
  }
});

test('sette e mezzo sfila: quanto dura non dipende dalla coperta né dalla carta pescata, ed è uguale su ogni schermo', () => {
  const durate = new Set();
  for (const coperta of ['C1', 'C4', 'C7', 'C9', MATTA]) for (const pescata of ['B8', 'B2', 'B7']){
    const a = prepara({ nascoste: ['B5', coperta, 'S6'], mazzo: [pescata, 'S1'] }), b = game.apply(a, 1, { type: 'carta' });
    for (const seat of [null, 0, 1, 2]) durate.add(passaggio(a, b, seat)[0].ms);
    assert.equal(b.mossa.ms, tempoCarta({ aperti: 0, carte: 1, posti: 3 }));
  }
  assert.deepEqual([...durate], [900]);
  // contano solo i punti scoperti e il numero di carte: con le stesse scoperte, stessa durata
  assert.equal(tempoCarta({ aperti: 5, carte: 2, posti: 4 }), 1500);
  assert.equal(tempoCarta({ aperti: 1, carte: 4, posti: 4 }), 1500);
  assert.equal(tempoCarta({ aperti: 5, carte: 2, posti: 8 }), 1000);
  assert.equal(tempoCarta({ aperti: 0, carte: 1, posti: 12 }), 600);
  for (const coperta of ['C1', 'C2']){
    const s = run(prepara({ nascoste: ['B5', coperta, 'S6'], mazzo: ['D5', 'B8', 'S1'] }), [[1, 'carta'], [1, 'carta']]);
    assert.equal(s.mossa.ms, 1500, coperta);
  }
});

test('sette e mezzo sfila: con meno movimento la pausa resta; il registro delle mosse è quello di sempre', () => {
  const m = createMatch(game, { seats: 3, seed: 'ab'.repeat(16) });
  m.act(1, { type: 'carta' });
  assert.ok(game.pausa(m.state()) >= 900 + SCOPERTA);
  assert.deepEqual(m.log(), [[1, { type: 'carta' }]], 'nel registro solo la mossa, nessun tempo');
  // la posa finale è scritta fuori dalle animazioni: chi le spegne vede subito com'è andata
  const css = readFileSync(new URL('../../games/sette-e-mezzo/style.css', import.meta.url), 'utf8');
  assert.match(css, /\.sm-esce > \.dorso \{[^}]*opacity: 0/);
  assert.match(css, /\.sm-prima, \.sm-cambia > span \{ opacity: 0; \}/);
});

test('sette e mezzo sfila: una partita ripresa a metà o una vista vecchia non rifanno la carta', () => {
  const a = prepara({ nascoste: ['B5', 'C2', 'S6'], mazzo: ['B1', 'B3', 'S1'] }), b = game.apply(a, 1, { type: 'carta' }), c = game.apply(b, 1, { type: 'carta' });
  assert.deepEqual(passaggio(b, b).map((f) => f.ms), [0]);
  assert.deepEqual(passaggio(a, c).map((f) => f.ms), [0], 'due mosse in un colpo (rientro): si va allo stato vero');
  assert.deepEqual(ui.frames(null, stato(b)).map((f) => f.ms), [0]);
});

// ---- SEM-2: la resa dei conti e la mano nuova
test('sette e mezzo resa: al massimo 3,5 secondi con qualunque numero di giocatori, un posto alla volta in ordine di gioco', () => {
  for (let n = 0; n <= 11; n++){
    const t = tempiResa(n);
    assert.ok(t.fine <= 3500, `${n}: ${t.fine}`);
    if (n > 1) assert.ok(t.passo >= 150, `${n}: i posti non partono insieme`);
  }
  const s = run(prepara({ nascoste: ['B6', 'C7', 'S6', 'B5'], mazzo: ['C9', 'S5'] }), [[1, 'carta'], [2, 'sto'], [3, 'carta'], [0, 'sto']]);
  assert.equal(s.phase, 'riepilogo');
  const tv = ui.table(stato(s)), ritardo = (nome) => Number(posto(tv, nome).match(/--sm-r:(\d+)ms/)[1]);
  const t = tempiResa(2);
  assert.equal(ritardo('Pino'), t.inizio); assert.equal(ritardo('Lella'), t.inizio + t.passo);
  assert.match(posto(tv, 'Ugo'), /sm-via/, 'chi ha sballato ha già dato il suo gettone');
  assert.ok(ritardo('Ugo') < t.inizio);
  // il numero del banco viene prima di tutti
  assert.match(tv, /<div class="sm-banco[^>]*--sm-r:0ms/);
  assert.equal(sum(s.chips), 80); assert.equal(sum(s.summary.deltas), 0);
});

test('sette e mezzo resa: sul telefono i gettoni nella barra e la frase cambiano quando tocca a te, non prima', () => {
  const s = run(prepara({ nascoste: ['B6', 'C7', 'S5'], mazzo: ['C9'] }), [[1, 'carta'], [2, 'sto'], [0, 'sto']]);
  const conti = ui.conti(stato(s, 2));
  assert.match(conti, /sm-cambia"[^>]*data-poi="19"><span>20<\/span>/);
  const mano = ui.hand(stato(s, 2));
  assert.match(mano, / sm-prima"[^]*?Il banco ha 6<[^]*? sm-poi"[^]*?Vince il banco</);
  assert.match(mano, /<span>Il banco<\/span><b>6<\/b>[^]*?<span>Tu<\/span><b>5<\/b>[^]*?>−1<\/b>/);
  assert.doesNotMatch(mano, /<button/, 'niente da premere');
  assert.match(ui.hand(stato(s, 0)), /data-act="chiudi"/, '«Chiudi» resta al banco e al capotavola');
});

test('sette e mezzo mano nuova: parte da sola circa 6 secondi dopo la resa dei conti', () => {
  let s = prepara({ nascoste: ['B6', 'C7', 'S5'], mazzo: ['C9'] });
  assert.equal(game.automatica(s), null, 'mentre si gioca il tavolo non fa niente da solo');
  s = run(s, [[1, 'carta'], [2, 'sto'], [0, 'sto']]);
  assert.deepEqual(game.automatica(s), { seat: 0, action: { type: 'avanti' }, ms: 6000, chiave: 'mano 1', conPersone: true });
  assert.equal(game.pausa(s), tempiResa(2).fine);
  const n = game.apply(s, 0, { type: 'avanti' });
  assert.equal(game.automatica(n), null);
  assert.equal(game.pausa(n), RACCOLTA + 800, 'il banco è passato (reale): un momento in più');
  assert.equal(game.automatica(game.apply(s, 0, { type: 'chiudi' })), null);
});

const chiave = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
/** Un tavolo vero (services/table) con due persone e un computer, a Sette e mezzo. */
async function tavolo(options){
  const games = { 'sette-e-mezzo': { rules: game, bot: chooseMove } }, t = createTable('ABCDE', 0), atts = [];
  for (const [i, name] of ['Anna', 'Bruno'].entries()){
    const att = { role: 'p' }; atts.push(att);
    assert.ok((await handle(t, att, { t: 'ciao', name, key: chiave(i) }, { games, now: 0 })).ok);
  }
  const di = (att, msg, now) => handle(t, att, msg, { games, now });
  await di(atts[0], { t: 'gioco', game: 'sette-e-mezzo' }, 0);
  if (options) await di(atts[0], { t: 'opzioni', options }, 0);
  await di(atts[0], { t: 'bot' }, 0); await di(atts[0], { t: 'via' }, 0);
  return { t, atts, di, games };
}

test('sette e mezzo al tavolo vero: la mano nuova parte anche se il banco è scollegato; il computer aspetta che la carta si sia vista', async () => {
  const { t, atts, di, games } = await tavolo();
  let now = 1000, giri = 0;
  while (t.match.state.phase !== 'riepilogo'){
    const S = t.match.state;
    if (S.turn === 2){ assert.ok(t.botAt >= now + game.pausa(S), 'il computer non muove durante la pausa'); now = t.botAt; tick(t, { games, now, rnd: () => 0.5 }); }
    else { now += 5000; assert.ok((await di(atts[S.turn], { t: 'mossa', action: { type: game.view(S, S.turn).players[S.turn].total < 5 ? 'carta' : 'sto' } }, now)).ok); }
    assert.ok(++giri < 60);
  }
  const S = t.match.state, atteso = now + game.pausa(S) + 6000, soloBruno = new Set([atts[1].id]);
  assert.equal(t.auto.at, atteso);
  assert.deepEqual(stateFor(t, atts[0], { games }).legal, [{ type: 'chiudi' }], '«avanti» non è una mossa di nessuno');
  assert.equal(t.botAt, null);
  tick(t, { games, now: atteso - 1, online: soloBruno });
  assert.equal(t.match.state.hand, 1);
  tick(t, { games, now: atteso, online: soloBruno });                            // Anna, il banco, ha il telefono spento
  assert.equal(t.match.state.hand, 2); assert.equal(t.match.state.phase, 'giro');
  // con il banco al computer è lo stesso: niente fretta e niente tavolo fermo
  t.match.state.banco = 2; t.match.state.turn = 0; t.match.state.order = [0, 1];
  now = atteso + 20000;
  for (const i of [0, 1]) assert.ok((await di(atts[i], { t: 'mossa', action: { type: 'sto' } }, now)).ok);
  while (t.match.state.phase !== 'riepilogo'){ now = t.botAt; assert.ok(now != null); tick(t, { games, now, rnd: () => 0.5 }); }
  assert.equal(t.botAt, null); assert.equal(t.auto.at, now + game.pausa(t.match.state) + 6000);
});

// ---- SEM-3: il banco che gira
/** Una partita intera fra computer. → { mani, tenuto, chips, s } */
function partita(n, options, k){
  const m = createMatch(game, { seats: n, seed: (k * 7919 + 13).toString(16).padStart(32, '0'), options });
  const rnd = createRng(`${k}`.padStart(32, 'f')).next;
  const tenuto = Array(n).fill(0); let mano = 0, guard = 0;
  while (!m.status().over){
    const v = m.view(null);
    if (v.hand !== mano){ mano = v.hand; tenuto[v.banco]++; }
    const seat = m.status().turn, legal = m.legal(seat);
    m.act(seat, v.phase === 'riepilogo' ? { type: 'avanti' } : chooseMove(m.view(seat), legal, { level: 'normale', rnd }) || legal[0]);
    assert.equal(sum(m.state().chips), n * m.options.monete, 'i gettoni si conservano');
    assert.ok(++guard < 5000);
  }
  return { mani: mano, tenuto, s: m.state(), r: m.status().result };
}

test('sette e mezzo banco che gira: di base passa solo con il reale; a ogni mano tutti lo tengono le stesse volte', () => {
  assert.equal(resolveOptions(game, {}).giroBanco, GIRO.reale);
  for (const n of [2, 3, 4, 5, 7, 12]) for (let k = 0; k < 6; k++){
    const { tenuto, s, mani } = partita(n, { giroBanco: GIRO.mano, monete: 50 }, k);
    const vivi = tenuto.filter((_, i) => s.chips[i] > 0);
    assert.ok(vivi.length < 2 || new Set(vivi).size === 1, `${n} giocatori: ${tenuto}`);
    if (s.chips.every((c) => c > 0)) assert.equal(mani, Math.ceil(10 / n) * n, 'le mani scelte sono un minimo: si finisce il giro');
  }
  const v = game.view(prepara({ nascoste: ['B6', 'C7', 'S5', 'B3'], options: { giroBanco: GIRO.mano } }), null);
  assert.equal(v.hands, 12, 'la barra dice le mani vere');
  assert.equal(game.view(prepara({ nascoste: ['B6', 'C7', 'S5', 'B3'] }), null).hands, 10);
});

test('sette e mezzo banco che gira: il reale vale doppio ma non lo sposta; chi è senza gettoni si salta', () => {
  let s = run(prepara({ nascoste: ['B6', 'C5', 'S7', 'B3'], mazzo: ['C9'], options: { giroBanco: GIRO.mano } }), [[1, 'sto'], [2, 'carta'], [3, 'sto'], [0, 'sto']]);
  assert.equal(s.summary.esiti[2], 'doppio'); assert.equal(s.summary.deltas[2], 2);
  assert.equal(s.summary.passa, null); assert.equal(s.summary.prossimo, 1);
  assert.equal(game.apply(s, 0, { type: 'avanti' }).banco, 1, 'il primo dopo, non chi ha fatto il reale');
  s = run(prepara({ nascoste: ['B6', 'C5', 'S7', 'B3'], mazzo: ['C9'], options: { giroBanco: GIRO.mano }, chips: [20, 1, 20, 39] }), [[1, 'sto'], [2, 'carta'], [3, 'sto'], [0, 'sto']]);
  assert.equal(s.chips[1], 0);
  assert.equal(game.apply(s, 0, { type: 'avanti' }).banco, 2);
});

test('sette e mezzo banco che gira: in 4 nessun posto vince molto più degli altri', () => {
  // la misura della decisione SEM-3 (1500 partite, ogni posto entro 5 punti dal 25%) si fa a mano: qui 400, con più margine
  const vinte = [0, 0, 0, 0], N = 400;
  for (let k = 0; k < N; k++){ const { r } = partita(4, { giroBanco: GIRO.mano }, k); for (const w of r.winners) vinte[w] += 1 / r.winners.length; }
  for (const x of vinte) assert.ok(Math.abs(x / N - 0.25) < 0.1, vinte.map((y) => (100 * y / N).toFixed(1)).join(' '));
});

test('sette e mezzo: una partita salvata prima del rinnovo si continua', () => {
  const s = prepara({ nascoste: ['B6', 'C7', 'S5'], mazzo: ['C9', 'S1', 'S2'] });
  delete s.mossa; delete s.tenuto; delete s.options.giroBanco;
  for (const seat of [null, 0, 1, 2]) assert.ok(disegno(stato(s, seat)));
  assert.equal(game.pausa(s), 0); assert.equal(game.view(s, null).hands, 10);
  let x = run(s, [[1, 'carta'], [2, 'sto'], [0, 'sto']]);
  delete x.summary.prossimo;                                                       // un riepilogo già salvato
  assert.match(ui.moment(stato(x)), /il banco passa a Pino/);
  x = game.apply(x, 0, { type: 'avanti' });
  assert.equal(x.banco, 1); assert.equal(x.hand, 2);
  const vecchio = structuredClone(run(prepara({ nascoste: ['B6', 'C7', 'S5'], mazzo: ['C9'] }), [[1, 'carta'], [2, 'sto'], [0, 'sto']]));
  delete vecchio.mossa;
  assert.equal(game.pausa(vecchio), 0); assert.ok(game.automatica(vecchio));
});

// ---- SEM-4 e SEM-5: che cosa sa chi
test('sette e mezzo confronto: come sei messo contro il banco lo sa solo il tuo telefono', () => {
  const s = run(prepara({ nascoste: ['B3', 'C6', 'S2', 'B5'], mazzo: ['S6'] }), [[1, 'sto'], [2, 'sto'], [3, 'carta']]);
  assert.equal(s.phase, 'banco'); assert.equal(s.hands[3].state, 'sballato');
  assert.deepEqual(game.view(s, 1).confronto, { banco: 3, tu: 6, esito: 'vinci' });
  assert.deepEqual(game.view(s, 2).confronto, { banco: 3, tu: 2, esito: 'perdi' });
  for (const seat of [null, 0, 3]) assert.equal(game.view(s, seat).confronto, undefined, `${seat}`);
  assert.match(ui.hand(stato(s, 1)), /Per ora vinci/); assert.match(ui.hand(stato(s, 2)), /Per ora vince il banco/);
  for (const seat of [null, 0, 2, 3]) assert.doesNotMatch(JSON.stringify(game.view(s, seat)), /"C6"/, `${seat}: la coperta di Pino`);
  // a pari punti vince il banco, se non si è scelto di tenere ognuno il suo gettone
  for (const [pari, esito] of [['vince il banco', 'perdi'], ['nessuno paga', 'pari']]){
    const x = run(prepara({ nascoste: ['B6', 'C6'], options: { pari } }), [[1, 'sto']]);
    assert.equal(game.view(x, 1).confronto.esito, esito);
  }
});

test('sette e mezzo matta: quanto vale si dice solo a chi vede tutta la mano', () => {
  const s = run(prepara({ nascoste: ['B3', 'C5', 'S2'], mazzo: [MATTA, 'S6'] }), [[1, 'carta']]);
  assert.equal(s.turn, 1, 'con il 5 la matta vale 2: fa 7');
  assert.equal(game.view(s, 1).players[1].mattaVale, 2);
  assert.match(ui.hand(stato(s, 1)), /vale 2/);
  for (const seat of [null, 0, 2]){
    const p = game.view(s, seat).players[1];
    assert.equal(p.mattaVale, null); assert.equal(p.mattaAperta, true); assert.equal(p.open, 0, 'nessun numero sbagliato («7 scoperti»)');
    assert.match(posto(ui.table(stato(s, seat)), 'Pino'), /Matta/); assert.doesNotMatch(ui.table(stato(s, seat)), /vale \d/);
  }
  const fine = run(s, [[1, 'sto'], [2, 'sto'], [0, 'sto']]);
  assert.equal(game.view(fine, null).players[1].mattaVale, 2);
  assert.match(ui.table(stato(fine)), /vale 2/);
});

test('sette e mezzo: la luce si accende nello stato in cui esce il sette e mezzo, non alla fine', () => {
  const a = prepara({ nascoste: ['B3', 'C7', 'S2'], mazzo: ['C9'] }), b = game.apply(a, 1, { type: 'carta' });
  assert.equal(b.phase, 'giro');
  const grande = (st) => ui.arena(st).match(/1-1\b/g)?.length ?? 0;
  assert.notEqual(ui.arena(stato(a)), ui.arena(stato(b)));
  assert.ok(grande(stato(b)) > 0, 'la chiave dice mano e posto');
  assert.doesNotMatch(ui.arena(passaggio(a, b)[0].state), /"[^"]*grande[^"]*1-1/, 'non mentre la carta è ancora coperta');
  assert.match(ui.table(stato(b)), /data-livello="3"[^>]*data-titolo="Sette e mezzo reale!"|Sette e mezzo reale!/);
  // pedine e nomi sono fra le cose che le scene evitano
  assert.equal((ui.table(stato(b)).match(/class="sm-chi chi[^"]*" data-evita/g) || []).length, 3);
});

test('sette e mezzo mano: «Coperta» solo finché la carta è davvero coperta; la nota sui gettoni solo alla prima mano', () => {
  const a = prepara({ nascoste: ['B3', 'C5', 'S2'], mazzo: ['S6'] });
  assert.match(ui.hand(stato(a, 1)), /Coperta/);
  const b = game.apply(a, 1, { type: 'carta' }), h = ui.hand(stato(b, 1));
  assert.doesNotMatch(h, /Coperta/); assert.match(h, /Hai sballato/);
  assert.equal((h.match(/class="carta[^"]*ferma/g) || []).length, 2, 'le carte di chi ha sballato si spengono');
  const nota = /Gettoni di gioco, senza valore/;
  assert.match(ui.table(stato(a)), nota);
  assert.doesNotMatch(ui.table(stato({ ...a, hand: 2 })), nota);
});

test('sette e mezzo computer: da banco con la matta scoperta sa che i punti degli altri possono essere sette', () => {
  // Pino ha la matta scoperta e sta: ha almeno 7. Il banco con 6 perde di sicuro, quindi chiede
  const s = run(prepara({ nascoste: ['B6', 'C5'], mazzo: [MATTA, 'S1'] }), [[1, 'carta'], [1, 'sto']]);
  assert.equal(s.phase, 'banco');
  for (const level of ['facile', 'normale', 'difficile'].slice(1)) assert.deepEqual(chooseMove(game.view(s, 0), game.legal(s, 0), { level, rnd: () => 0.5 }), { type: 'carta' }, level);
});

test('sette e mezzo testi: niente parole di denaro nel codice che si vede', () => {
  const testi = Object.values(game.options).flatMap((o) => [o.label, o.help, ...Object.values(o.names)]).join(' ');
  assert.doesNotMatch(testi, /denaro|soldi|euro|scommess|vincit|premi\b|monet/i);
});

// ---- il coro (SEM-4): chi aspetta grida a chi è di turno
test('sette e mezzo coro: chi aspetta ha «Carta!» e «Stai!», chi gioca no; con le reazioni spente o da soli non c’è', async () => {
  const s = prepara({ nascoste: ['B5', 'C2', 'S6'], mazzo: ['D7', 'B1'] });
  const turno = game.status(s).turn, altro = [0, 1, 2].find((p) => p !== turno);
  assert.match(ui.hand(stato(s, altro)), /Grida a Pino[\s\S]*data-r="coro-carta">Carta!<[\s\S]*data-r="coro-stai">Stai!</);
  assert.doesNotMatch(ui.hand(stato(s, turno)), /sm-coro/);
  const spente = stato(s, altro); spente.table.reazioni = false;
  assert.doesNotMatch(ui.hand(spente), /sm-coro/);
  const soli = stato(s, altro); soli.table.members.forEach((m) => { if (m.seat !== altro) m.bot = 'normale'; });
  assert.doesNotMatch(ui.hand(soli), /sm-coro/, 'i computer non sentono');
  // il tavolo le accetta come le altre reazioni e la mano non cambia
  const { reazioneValida, reazione } = await import('../../packages/giocatore/src/reazioni.js');
  assert.equal(reazioneValida('coro-stai'), 'coro-stai'); assert.equal(reazione('coro-carta').testo, 'Carta!');
});
