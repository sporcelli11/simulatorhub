import test from 'node:test';
import assert from 'node:assert/strict';
import solitario, { vaSuColonna, vaSuBase, rossa } from '../../games/solitario/rules.js';
import { createMatch, RuleError } from '../../packages/engine/src/match.js';
import { deck52 } from '../../packages/engine/src/cards.js';
import ui, { misuraDi } from '../../games/solitario/ui.js';

const SEED = '0123456789abcdef0123456789abcdef';
const col = (giu, su) => ({ giu, su });
/** Uno stato costruito a mano: le colonne che mancano sono vuote. */
function stato({ cols = [], tallone = [], pozzo = [], basi = {}, gira = 1, passaggi = 0, passaggio = 1 } = {}){
  const c = Array.from({ length: 7 }, (_, i) => cols[i] || col([], []));
  return { n: 1, options: { gira, passaggi }, phase: 'play', cols: c, tallone, pozzo, basi: Object.fromEntries(['H', 'Q', 'F', 'P'].map((x) => [x, Array.from({ length: basi[x] || 0 }, (_, i) => `${x}${i + 1}`)])),
    passaggio, mosse: 0, vinta: false, chiusa: false };
}
const ha = (s, mossa) => solitario.legal(s, 0).some((m) => JSON.stringify(m) === JSON.stringify(mossa));

test('solitario: sette colonne da 1 a 7 carte con l’ultima scoperta, 24 carte nel tallone', () => {
  const s = createMatch(solitario, { seats: 1, seed: SEED }).state();
  assert.deepEqual(s.cols.map((c) => c.giu.length), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(s.cols.map((c) => c.su.length), Array(7).fill(1));
  assert.equal(s.tallone.length, 24);
  const tutte = [...s.tallone, ...s.cols.flatMap((c) => [...c.giu, ...c.su])];
  assert.deepEqual(tutte.slice().sort(), deck52().sort(), 'nessuna carta doppia o mancante');
});

test('solitario: si gioca da soli, e le varianti non previste sono rifiutate', () => {
  assert.throws(() => createMatch(solitario, { seats: 2, seed: SEED }), RuleError);
  assert.throws(() => createMatch(solitario, { seats: 1, seed: SEED, options: { gira: 2 } }), RuleError);
  assert.throws(() => createMatch(solitario, { seats: 1, seed: SEED, options: { passaggi: 1 } }), RuleError);
});

test('solitario: nelle colonne si scende di uno alternando rosso e nero; in una colonna vuota solo un re', () => {
  assert.ok(rossa('H5') && rossa('Q5') && !rossa('F5') && !rossa('P5'));
  assert.ok(vaSuColonna('H5', col([], ['P6'])));
  assert.ok(!vaSuColonna('Q5', col([], ['H6'])), 'rosso su rosso no');
  assert.ok(!vaSuColonna('H4', col([], ['P6'])), 'serve il valore subito sotto');
  assert.ok(!vaSuColonna('H7', col([], ['P6'])), 'non si sale');
  assert.ok(vaSuColonna('F13', col([], [])));
  assert.ok(!vaSuColonna('F12', col([], [])));
  assert.ok(!vaSuColonna('H13', col([], ['P1'])), 'niente sopra un asso');
});

test('solitario: le basi salgono dall’asso al re, seme per seme', () => {
  const basi = { H: 0, Q: 3, F: 12, P: 13 };
  assert.ok(vaSuBase('H1', basi) && !vaSuBase('H2', basi));
  assert.ok(vaSuBase('Q4', basi) && !vaSuBase('Q5', basi) && !vaSuBase('Q3', basi));
  assert.ok(vaSuBase('F13', basi));
  assert.ok(!vaSuBase('P13', basi));
});

test('solitario: la vista non mostra le carte coperte né il tallone, al giocatore e al tavolo', () => {
  const m = createMatch(solitario, { seats: 1, seed: SEED });
  m.act(0, { type: 'gira' });
  const s = m.state();
  const nascoste = [...s.tallone, ...s.cols.flatMap((c) => c.giu)];
  assert.equal(nascoste.length, 23 + 21);
  for (const seat of [0, null]){
    const testo = JSON.stringify(m.view(seat));
    for (const c of nascoste) assert.ok(!new RegExp(`"${c}"`).test(testo), `la carta coperta ${c} è nella vista di ${seat}`);
  }
  assert.equal(m.view(0).nelTallone, 23);
  assert.deepEqual(m.view(null).cols.map((c) => c.giu), [0, 1, 2, 3, 4, 5, 6]);
});

test('solitario: girando una carta o tre, si gioca solo l’ultima girata', () => {
  let s = stato({ tallone: ['H5', 'P9', 'Q1', 'F7'], gira: 3 });
  s = solitario.apply(s, 0, { type: 'gira' });
  assert.deepEqual(s.pozzo, ['H5', 'P9', 'Q1']);
  assert.ok(ha(s, { type: 'sposta', da: 'pozzo', a: 'base', n: 1 }), 'l’asso in cima va alla base');
  s = solitario.apply(s, 0, { type: 'sposta', da: 'pozzo', a: 'base', n: 1 });
  assert.deepEqual(s.pozzo, ['H5', 'P9']);
  assert.deepEqual(s.basi.Q, ['Q1']);
  s = solitario.apply(s, 0, { type: 'gira' });
  assert.deepEqual(s.pozzo, ['H5', 'P9', 'F7'], 'restano meno di tre carte: si girano quelle');
  let u = solitario.apply(stato({ tallone: ['H5', 'P9'] }), 0, { type: 'gira' });
  assert.deepEqual(u.pozzo, ['H5']); assert.deepEqual(u.tallone, ['P9']);
});

test('solitario: finito il tallone il pozzo si rigira nello stesso ordine', () => {
  let s = stato({ cols: [col([], ['P6'])], tallone: ['H9', 'Q9', 'H5'] });
  for (let k = 0; k < 3; k++) s = solitario.apply(s, 0, { type: 'gira' });
  assert.deepEqual(s.pozzo, ['H9', 'Q9', 'H5']);
  s = solitario.apply(s, 0, { type: 'gira' });
  assert.deepEqual(s.tallone, ['H9', 'Q9', 'H5']); assert.deepEqual(s.pozzo, []); assert.equal(s.passaggio, 2);
});

test('solitario: con tre passaggi, dopo il terzo non si rigira più', () => {
  let s = stato({ cols: [col([], ['P6']), col([], ['H5'])], tallone: ['H9'], passaggi: 3 });
  for (let k = 0; k < 5; k++) s = solitario.apply(s, 0, { type: 'gira' });      // gira, rigira, gira, rigira, gira
  assert.equal(s.passaggio, 3); assert.deepEqual(s.pozzo, ['H9']);
  assert.ok(!ha(s, { type: 'gira' }));
  assert.equal(solitario.view(s, 0).rigira, false);
  assert.throws(() => solitario.apply(s, 0, { type: 'gira' }), RuleError);
  assert.equal(s.phase, 'play', 'c’è ancora una mossa: il cinque sul sei');
});

test('solitario: una fila si sposta intera o in parte, e la carta coperta sotto si scopre', () => {
  let s = stato({ cols: [col(['Q2', 'F9'], ['P8', 'H7', 'F6']), col([], ['Q9']), col([], ['Q7'])], tallone: ['H2'] });
  assert.ok(ha(s, { type: 'sposta', da: 'c0', a: 'c1', n: 3 }));
  assert.ok(ha(s, { type: 'sposta', da: 'c0', a: 'c2', n: 1 }));
  assert.ok(!ha(s, { type: 'sposta', da: 'c0', a: 'c1', n: 2 }));
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'c1', n: 2 }), RuleError);
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'c1', n: 4 }), RuleError, 'le carte coperte non si muovono');
  s = solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'c1', n: 3 });
  assert.deepEqual(s.cols[1].su, ['Q9', 'P8', 'H7', 'F6']);
  assert.deepEqual(s.cols[0], { giu: ['Q2'], su: ['F9'] });
});

test('solitario: in una colonna vuota va solo un re, anche con la sua fila', () => {
  const s = stato({ cols: [col(['H2'], ['P13', 'H12']), col([], ['F12']), col([], [])], tallone: ['H3'] });
  assert.ok(ha(s, { type: 'sposta', da: 'c0', a: 'c2', n: 2 }));
  assert.ok(!ha(s, { type: 'sposta', da: 'c1', a: 'c2', n: 1 }));
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'c1', a: 'c2', n: 1 }), /solo un re/);
  const u = solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'c2', n: 2 });
  assert.deepEqual(u.cols[2].su, ['P13', 'H12']); assert.deepEqual(u.cols[0].su, ['H2']);
});

test('solitario: la carta in cima a una base può tornare su una colonna', () => {
  let s = stato({ cols: [col([], ['P4'])], basi: { H: 3 }, tallone: ['F9'] });
  assert.ok(ha(s, { type: 'sposta', da: 'bH', a: 'c0', n: 1 }));
  s = solitario.apply(s, 0, { type: 'sposta', da: 'bH', a: 'c0', n: 1 });
  assert.deepEqual(s.basi.H, ['H1', 'H2']); assert.deepEqual(s.cols[0].su, ['P4', 'H3']);
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'bQ', a: 'c0', n: 1 }), RuleError, 'base vuota');
});

test('solitario: alla base va una carta sola, quella in cima', () => {
  const s = stato({ cols: [col([], ['P3', 'H2'])], basi: { H: 1, P: 2 }, tallone: ['F9'] });
  assert.throws(() => solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'base', n: 2 }), RuleError);
  const u = solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'base', n: 1 });
  assert.deepEqual(u.basi.H, ['H1', 'H2']);
});

test('solitario: riesce quando tutte le carte sono sulle basi', () => {
  let s = stato({ cols: [col([], ['P13'])], basi: { H: 13, Q: 13, F: 13, P: 12 } });
  assert.equal(solitario.status(s).over, false);
  s = solitario.apply(s, 0, { type: 'sposta', da: 'c0', a: 'base', n: 1 });
  const st = solitario.status(s);
  assert.equal(st.over, true);
  assert.deepEqual(st.result.winners, [0]); assert.equal(st.result.riuscito, true); assert.deepEqual(st.result.points, [52]);
  assert.deepEqual(solitario.legal(s, 0), []);
});

test('solitario: chi chiude non ha vinto; senza più mosse si chiude da solo', () => {
  const m = createMatch(solitario, { seats: 1, seed: SEED });
  m.act(0, { type: 'chiudi' });
  assert.equal(m.status().over, true);
  assert.deepEqual(m.status().result.winners, []); assert.equal(m.status().result.riuscito, false);
  // un passaggio rimasto, una carta che non va da nessuna parte: dopo averla girata non c'è più niente da fare
  let s = stato({ cols: [col([], ['P6'])], tallone: ['H9'], passaggi: 3, passaggio: 3 });
  s = solitario.apply(s, 0, { type: 'gira' });
  assert.equal(s.phase, 'over'); assert.equal(s.vinta, false); assert.equal(s.chiusa, false);
});

test('solitario: solo il posto 0 muove', () => {
  const m = createMatch(solitario, { seats: 1, seed: SEED });
  assert.deepEqual(solitario.legal(m.state(), 1), []);
  assert.throws(() => solitario.apply(m.state(), 1, { type: 'gira' }), RuleError);
});

test('solitario: cento partite giocate alla buona finiscono tutte, senza carte perse', () => {
  let riuscite = 0;
  for (let k = 0; k < 100; k++){
    const seed = k.toString(16).padStart(32, '0');
    const m = createMatch(solitario, { seats: 1, seed, options: { passaggi: 3, gira: k % 2 ? 3 : 1 } });
    let guard = 0;
    while (!m.status().over){
      const s = m.state(), legal = m.legal(0);
      // prima le basi, poi il pozzo sulle colonne, poi le file che scoprono una carta o liberano una colonna, poi il tallone
      const mossa = legal.find((x) => x.a === 'base')
        || legal.find((x) => x.da === 'pozzo')
        || legal.find((x) => x.type === 'sposta' && x.da[0] === 'c' && x.n === s.cols[Number(x.da.slice(1))].su.length && s.cols[Number(x.da.slice(1))].giu.length)
        || legal.find((x) => x.type === 'gira') || { type: 'chiudi' };
      m.act(0, mossa);
      const t = m.state();
      const n = t.tallone.length + t.pozzo.length + Object.values(t.basi).reduce((a, b) => a + b.length, 0) + t.cols.reduce((a, c) => a + c.giu.length + c.su.length, 0);
      assert.equal(n, 52);
      assert.ok(++guard < 2000, 'la partita non finisce');
    }
    if (m.status().result.riuscito) riuscite++;
  }
  assert.ok(riuscite >= 1, 'almeno una riesce');
});

// ── l'ultima mossa nella vista e la regia del tavolo (ui.js, 13 §5) ──

const uiState = (s, seat = null) => ({ table: { phase: 'partita', members: [{ id: 'g0', name: 'Anna', seat: 0 }] }, me: seat == null ? null : { seat },
  view: solitario.view(s, seat), legal: seat == null ? [] : solitario.legal(s, seat), status: solitario.status(s) });
/** I segni delle scene (scena.js) in un pezzo di HTML: { k, livello, titolo, sotto }. */
const segni = (html) => [...html.matchAll(/<i class="scena-segno[^"]*" hidden aria-hidden="true" ([^>]*)><\/i>/g)]
  .map(([, a]) => Object.fromEntries([...a.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])));
/** Le carte con l'anello dell'ultima mossa: ['P8:1', …] (carta e so-m0/so-m1). */
const anelli = (html) => [...html.matchAll(/<(?:div|button) class="([^"]*)" data-(?:card|faccia)="([^"]+)"/g)]
  .filter(([, cls]) => /\bso-mossa\b/.test(cls)).map(([, cls, c]) => `${c}:${/\bso-m1\b/.test(cls) ? 1 : 0}`);
/** Il pezzo di HTML della base x, fino alla base dopo (o alle colonne). */
const base = (html, x) => { const i = html.indexOf(`data-k="so-base-${x}"`); const j = html.indexOf('data-k="so-base-', i + 10); return html.slice(i, j < 0 ? html.indexOf('so-colonne', i) : j); };
const sposta = (da, a, n = 1) => ({ type: 'sposta', da, a, n });
const GIRA = { type: 'gira' };

test('solitario: la vista ha l’ultima mossa (last), con le sole carte scoperte', () => {
  assert.equal(solitario.view(stato(), 0).last, null, 'uno stato senza last (o una partita appena data): null');
  assert.equal(createMatch(solitario, { seats: 1, seed: SEED }).view(null).last, null);
  // girare una carta, o tre
  let s = solitario.apply(stato({ tallone: ['H5', 'P9'] }), 0, GIRA);
  assert.deepEqual(solitario.view(s, null).last, { n: 1, type: 'gira', da: 'tallone', a: 'pozzo', carte: ['H5'], scoperta: null });
  s = solitario.apply(stato({ tallone: ['H5', 'P9', 'Q1', 'F7'], gira: 3 }), 0, GIRA);
  assert.deepEqual(s.last.carte, ['H5', 'P9', 'Q1']);
  // rigirare il pozzo: le carte tornano coperte nel tallone e nell'ultima mossa non ci sono
  let r = stato({ cols: [col([], ['P6'])], tallone: ['H9', 'Q9'] });
  for (let k = 0; k < 3; k++) r = solitario.apply(r, 0, GIRA);
  assert.deepEqual(solitario.view(r, 0).last, { n: 3, type: 'rigira', da: 'pozzo', a: 'tallone', carte: [], scoperta: null });
  // spostare una fila: le carte spostate e quella che si scopre sotto
  let f = stato({ cols: [col(['Q2', 'F9'], ['P8', 'H7', 'F6']), col([], ['Q9']), col([], ['H10'])], tallone: ['H2'] });
  f = solitario.apply(f, 0, sposta('c0', 'c1', 3));
  assert.deepEqual(solitario.view(f, 0).last, { n: 1, type: 'sposta', da: 'c0', a: 'c1', carte: ['P8', 'H7', 'F6'], scoperta: 'F9' });
  f = solitario.apply(f, 0, sposta('c0', 'c2'));
  assert.deepEqual(f.last, { n: 2, type: 'sposta', da: 'c0', a: 'c2', carte: ['F9'], scoperta: 'Q2' });
  const b = solitario.apply(stato({ cols: [col([], ['P4'])], basi: { H: 3 }, tallone: ['F9'] }), 0, sposta('bH', 'c0'));
  assert.deepEqual(b.last, { n: 1, type: 'sposta', da: 'bH', a: 'c0', carte: ['H3'], scoperta: null });
  // chiudere non è una mossa del gioco: l'ultima resta quella di prima
  assert.deepEqual(solitario.apply(f, 0, { type: 'chiudi' }).last, f.last);
  // la vista è una copia
  const v = solitario.view(f, 0); v.last.carte.push('X'); assert.deepEqual(f.last.carte, ['F9']);
  // in partite vere l'ultima mossa non mostra mai una carta coperta o del tallone
  for (let k = 0; k < 6; k++){
    const m = createMatch(solitario, { seats: 1, seed: k.toString(16).padStart(32, '0'), options: { passaggi: 3, gira: k % 2 ? 3 : 1 } });
    for (let i = 0; i < 400 && !m.status().over; i++){
      const t = m.state(), legal = m.legal(0);
      const mossa = legal.find((x) => x.a === 'base') || legal.find((x) => x.da === 'pozzo')
        || legal.find((x) => x.type === 'sposta' && x.da[0] === 'c' && x.n === t.cols[Number(x.da.slice(1))].su.length && t.cols[Number(x.da.slice(1))].giu.length)
        || legal.find((x) => x.type === 'gira') || { type: 'chiudi' };
      m.act(0, mossa);
      const u = m.state(), nascoste = new Set([...u.tallone, ...u.cols.flatMap((c) => c.giu)]);
      const l = m.view(null).last;
      if (!l) continue;
      for (const c of [...l.carte, l.scoperta].filter(Boolean)) assert.ok(!nascoste.has(c), `la carta coperta ${c} è nell’ultima mossa`);
      assert.deepEqual(Object.keys(l).sort(), ['a', 'carte', 'da', 'n', 'scoperta', 'type']);
    }
  }
});

test('solitario regia: la frase della TV dice a che punto è il solitario, non «Tocca ad Anna»', () => {
  assert.equal(ui.moment(uiState(stato({ tallone: ['H5', 'P9'] }))), 'Nessuna carta sulle basi <small>2 carte nel tallone</small>');
  assert.equal(ui.moment(uiState(stato({ basi: { H: 3, Q: 9 } }))), '12 carte su 52 sulle basi <small>tallone finito</small>');
  assert.equal(ui.moment(uiState(stato({ basi: { F: 1 }, tallone: ['H9'], passaggi: 3, passaggio: 2 }))), '1 carta su 52 sulle basi <small>1 carta nel tallone, passaggio 2 di 3</small>');
  const fine = solitario.apply(stato({ tallone: ['H9'] }), 0, { type: 'chiudi' });
  assert.equal(ui.moment(uiState(fine)), '');
});

test('solitario regia: le carte appena mosse hanno l’anello d’oro, una volta per mossa', () => {
  let s = stato({ cols: [col(['Q2', 'F9'], ['P8', 'H7', 'F6']), col([], ['Q9'])], tallone: ['H2', 'P5', 'Q6'], gira: 3 });
  assert.deepEqual(anelli(ui.table(uiState(s))), []);
  s = solitario.apply(s, 0, sposta('c0', 'c1', 3));
  assert.deepEqual(anelli(ui.table(uiState(s))), ['P8:1', 'H7:1', 'F6:1'], 'le carte spostate, non quella scoperta sotto');
  assert.deepEqual(anelli(ui.table(uiState(s, 0))), ['P8:1', 'H7:1', 'F6:1'], 'anche sul telefono');
  s = solitario.apply(s, 0, GIRA);
  assert.deepEqual(anelli(ui.table(uiState(s))), ['H2:0', 'P5:0', 'Q6:0'], 'le tre carte girate, anche quelle sotto nel pozzo; l’altra mossa, l’altro nome');
  s = solitario.apply(s, 0, GIRA);
  assert.equal(s.last.type, 'rigira');
  assert.deepEqual(anelli(ui.table(uiState(s))), [], 'rigirando il pozzo non si muove nessuna carta scoperta');
});

test('solitario regia: «Cuori completi» e «Picche complete» sulla base, «Ultimo passaggio» sul tallone (livello 2)', () => {
  let s = stato({ cols: [col([], ['H13']), col([], ['P13'])], basi: { H: 12, P: 12, Q: 3 }, tallone: ['F9'] });
  s = solitario.apply(s, 0, sposta('c0', 'base'));
  const tv = ui.table(uiState(s));
  assert.deepEqual(segni(base(tv, 'H')), [{ k: 'scena-solitario-base-H-1', livello: '2', titolo: 'Cuori completi' }]);
  assert.deepEqual(segni(tv).length, 1);
  assert.deepEqual(segni(ui.table(uiState(s, 0))), [{ k: 'scena-solitario-base-H-1', livello: '2', titolo: 'Cuori completi' }], 'anche sul telefono');
  s = solitario.apply(s, 0, sposta('c1', 'base'));
  assert.deepEqual(segni(ui.table(uiState(s))), [{ k: 'scena-solitario-base-P-2', livello: '2', titolo: 'Picche complete' }], 'la mossa dopo toglie la prima');
  s = solitario.apply(s, 0, GIRA);
  assert.deepEqual(segni(ui.table(uiState(s))), []);
  // l'ultimo re chiude la partita: c'è la fine, non la scena
  const fine = solitario.apply(stato({ cols: [col([], ['P13'])], basi: { H: 13, Q: 13, F: 13, P: 12 } }), 0, sposta('c0', 'base'));
  assert.equal(fine.phase, 'over');
  assert.deepEqual(segni(ui.table(uiState(fine))), []);
  // con tre passaggi: il terzo è l'ultimo; senza limite nessuna scena
  let p = stato({ cols: [col([], ['P6']), col([], ['H5'])], tallone: ['H9'], passaggi: 3 });
  p = solitario.apply(solitario.apply(p, 0, GIRA), 0, GIRA);
  assert.equal(p.passaggio, 2); assert.deepEqual(segni(ui.table(uiState(p))), []);
  p = solitario.apply(solitario.apply(p, 0, GIRA), 0, GIRA);
  assert.equal(p.passaggio, 3);
  const tallone = (html) => html.slice(html.indexOf('so-tallone'), html.indexOf('so-pozzo'));
  assert.deepEqual(segni(tallone(ui.table(uiState(p)))), [{ k: 'scena-solitario-passaggio-3', livello: '2', titolo: 'Ultimo passaggio' }]);
  assert.deepEqual(segni(tallone(ui.table(uiState(p, 0)))), [{ k: 'scena-solitario-passaggio-3', livello: '2', titolo: 'Ultimo passaggio' }], 'anche nel pulsante del telefono');
  assert.deepEqual(segni(ui.table(uiState(solitario.apply(p, 0, GIRA)))), []);
  let q = stato({ cols: [col([], ['P6'])], tallone: ['H9'] });
  q = solitario.apply(solitario.apply(q, 0, GIRA), 0, GIRA);
  assert.equal(q.last.type, 'rigira'); assert.deepEqual(segni(ui.table(uiState(q))), []);
});

test('solitario regia: tre misure delle carte secondo la colonna più lunga', () => {
  assert.deepEqual([1, 7, 9, 10, 12, 13, 19].map(misuraDi), ['so-corta', 'so-corta', 'so-corta', 'so-media', 'so-media', 'so-lunga', 'so-lunga']);
  assert.match(ui.table(uiState(createMatch(solitario, { seats: 1, seed: SEED }).state())), /^<div class="so so-corta">/);
  const lunga = stato({ cols: [col(['H2', 'H3', 'H4', 'H5', 'H6', 'H7'], ['P13', 'H12', 'P11', 'H10', 'P9', 'H8', 'P7'])] });
  assert.match(ui.table(uiState(lunga, 0)), /^<div class="so so-lunga da-telefono" data-entra="\.55">/);
  const media = stato({ cols: [col(['H2', 'H3', 'H4', 'H5', 'H6', 'H7'], ['P13', 'H12', 'P11', 'H10'])] });
  assert.match(ui.table(uiState(media)), /^<div class="so so-media">/);
});

test('solitario regia: la fine dice perché non è riuscito (chiuso o senza più mosse)', () => {
  const chiusa = solitario.apply(stato({ cols: [col([], ['P6'])], tallone: ['H9'] }), 0, { type: 'chiudi' });
  assert.match(ui.result(uiState(chiusa)), /<h2 class="fine-titolo">Solitario non riuscito<\/h2><p class="fine-nota so-fine-nota">Anna ha chiuso la partita<\/p>/);
  assert.match(ui.result(uiState(chiusa, 0)), /<p class="fine-nota so-fine-nota">Hai chiuso la partita<\/p>/);
  const ferma = solitario.apply(stato({ cols: [col([], ['P6'])], tallone: ['H9'], passaggi: 3, passaggio: 3 }), 0, GIRA);
  assert.equal(ferma.chiusa, false); assert.equal(ferma.phase, 'over');
  for (const seat of [null, 0]) assert.match(ui.result(uiState(ferma, seat)), /<h2 class="fine-titolo">Solitario non riuscito<\/h2><p class="fine-nota so-fine-nota">Non ci sono più mosse<\/p>/);
  const vinta = solitario.apply(stato({ cols: [col([], ['P13'])], basi: { H: 13, Q: 13, F: 13, P: 12 } }), 0, sposta('c0', 'base'));
  const html = ui.result(uiState(vinta, 0));
  assert.match(html, /<h2 class="fine-titolo">Solitario riuscito<\/h2><ol/);
  assert.ok(!html.includes('so-fine-nota'));
  for (const h of [ui.result(uiState(chiusa)), ui.result(uiState(ferma)), ui.moment(uiState(stato({ basi: { H: 2 } })))]) assert.ok(!/soldi|scommess|vincit|—|–/i.test(h));
});
