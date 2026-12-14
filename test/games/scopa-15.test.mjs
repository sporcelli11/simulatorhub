import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import scopa15, { prese15, gruppi, OPZIONI_SCOPA_15 } from '../../games/scopa-15/rules.js';
import scopa from '../../games/scopa/rules.js';
import { chooseMove, valoriScopa } from '../../games/scopa/bot.js';
import { createMatch, replay, validateGame } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';
import { rankOf } from '../../packages/engine/src/cards.js';

const seedOf = (k) => k.toString(16).padStart(32, '0');
const somma = (cs) => cs.reduce((t, c) => t + rankOf(c), 0);

function playOut(m, pick = (legal) => legal[0], each = () => {}){
  let guard = 0;
  while (!m.status().over){
    const turn = m.status().turn;
    if (turn == null) m.act(0, { type: 'avanti' }); else m.act(turn, pick(m.legal(turn), turn));
    each(m);
    assert.ok(++guard < 5000, 'la partita non finisce');
  }
  return m.status().result;
}

test('scopa a 15: il gioco rispetta il contratto e ha le varianti con fonte', () => {
  validateGame(scopa15);
  assert.equal(scopa15.id, 'scopa-15');
  assert.deepEqual(scopa15.players.allowed, [2, 3, 4]);
  // la base è «Solo a 15» (pagat, prima versione; le piattaforme e le app, ricerca del 14/12/2026)
  assert.equal(OPZIONI_SCOPA_15.presa.default, 'solo15');
  assert.deepEqual(OPZIONI_SCOPA_15.presa.values, ['solo15', 'libera', 'quindici', 'asso', 'undici']);
  assert.deepEqual(OPZIONI_SCOPA_15.punti.values, [11, 16, 21, 31]);
  assert.ok(!('treRe' in scopa15.options), 'la regola dei tre re qui non c’è');
  assert.ok(OPZIONI_SCOPA_15.presa.help.startsWith('Di solito'));
  // la Scopa non cambia: le sue prese sono quelle di sempre
  assert.deepEqual(Object.keys(scopa.options), ['punti', 'treRe', 'reBello', 'napola']);
});

test('scopa a 15: i gruppi che fanno un numero', () => {
  assert.deepEqual(gruppi(['D1', 'S4', 'B5', 'C10'], 5), [['D1', 'S4'], ['B5']]);
  assert.deepEqual(gruppi(['D1', 'S4', 'B5'], 5, 2), [['D1', 'S4']]);
  assert.deepEqual(gruppi(['D1'], 0), []);
});

test('scopa a 15: di solito solo a 15, e fra le prese si sceglie', () => {
  // l'esempio della guida: in tavola sette, otto, cinque e tre; il sette prende l'otto o il cinque e il tre, mai il sette
  assert.deepEqual(prese15('D7', ['C7', 'S8', 'B5', 'C3']).map((g) => g.join()).sort(), ['B5,C3', 'S8']);
  // l'esempio di BGA: il re prende il cinque, oppure l'asso e il quattro
  assert.deepEqual(prese15('D10', ['C5', 'S1', 'B4']).map((g) => g.join()).sort(), ['B4,S1', 'C5']);
  // a scelta anche il gruppo con più carte: asso, tre e cinque con il sei
  assert.deepEqual(prese15('S6', ['D1', 'S3', 'B4', 'C5', 'D8']).length, 3);
  assert.deepEqual(prese15('D7', ['C7']), [], 'la carta uguale non prende');
  assert.deepEqual(prese15('D7', ['C3', 'S4']), [], 'la somma non prende');
});

test('scopa a 15: «Con meno carte», uguale, somma o 15, e fra le prese quella con meno carte', () => {
  // l'esempio di Wikipedia: in tavola asso, tre, quattro, cinque e fante; il sei prende asso e fante o quattro e cinque
  const t = ['D1', 'S3', 'B4', 'C5', 'D8'];
  const meno = { presa: 'quindici' };
  // (asso e cinque è la presa per somma, anche questa di due carte; l'esempio di Wikipedia parla solo dei 15)
  assert.deepEqual(prese15('S6', t, meno), [['C5', 'D1'], ['D1', 'D8'], ['B4', 'C5']], 'non asso, tre e cinque');
  assert.deepEqual(prese15('S6', t, { presa: 'libera' }).length, 4, 'a scelta anche asso, tre e cinque e il gruppo da 6');
  // la carta uguale è una presa di una carta sola: vince sul resto
  assert.deepEqual(prese15('D7', ['C7', 'S3', 'B4', 'C8'], meno), [['C7'], ['C8']]);
  // il re prende il cinque (15) anche con tre re in tavola
  assert.deepEqual(prese15('D10', ['C10', 'S10', 'B10', 'C5'], meno), [['B10'], ['C10'], ['S10'], ['C5']]);
  assert.deepEqual(prese15('D2', ['C5', 'S6'], meno), [], 'niente da prendere');
  for (const g of prese15('D3', ['C1', 'C2', 'S4', 'B5', 'B6', 'S9'], { presa: 'libera' })) assert.ok(somma(g) === 3 || somma(g) === 12);
});

test('scopa a 15: «Solo a 15», «L’asso prende tutto», «A 11 invece che a 15»', () => {
  assert.deepEqual(prese15('D7', ['C7', 'S8'], { presa: 'solo15' }), [['S8']], 'la carta uguale non prende');
  assert.deepEqual(prese15('D7', ['C7'], { presa: 'solo15' }), []);
  assert.deepEqual(prese15('D1', ['C7', 'S8', 'B3'], { presa: 'asso' }), [['B3', 'C7', 'S8']], 'l’asso prende tutto');
  assert.deepEqual(prese15('D1', ['C1', 'S4', 'B10'], { presa: 'asso' }), [['C1'], ['B10', 'S4']], 'con un asso in tavola no');
  assert.deepEqual(prese15('D1', [], { presa: 'asso' }), [], 'in tavola vuota resta giù');
  // a 11: le prese della scopa (con la carta uguale si prende quella) più i gruppi che con la carta fanno 11
  assert.deepEqual(prese15('D7', ['C7', 'S4', 'B3'], { presa: 'undici' }), [['C7'], ['S4']]);
  assert.deepEqual(prese15('D7', ['S4', 'B3'], { presa: 'undici' }), [['B3', 'S4'], ['S4']]);
});

test('scopa a 15: il computer vede le scope possibili con le prese della variante', () => {
  assert.deepEqual(valoriScopa(['C5'], undefined), [5], 'nella Scopa solo la somma');
  assert.deepEqual(valoriScopa(['C5'], { presa: 'quindici' }).sort((a, b) => a - b), [5, 10]);
  assert.deepEqual(valoriScopa(['C5'], { presa: 'solo15' }), [10]);
  assert.ok(valoriScopa(['C5'], { presa: 'asso' }).includes(1), 'senza assi in tavola l’asso fa scopa');
  assert.deepEqual(valoriScopa(['C5'], { presa: 'undici' }).sort((a, b) => a - b), [5, 6]);
});

test('scopa a 15: partite intere con ogni variante, carte sempre 40, mosse solo valide', () => {
  for (const presa of OPZIONI_SCOPA_15.presa.values) for (const n of [2, 3, 4]){
    const seed = seedOf(n * 31 + presa.length);
    const rng = createRng(seed);
    const m = createMatch(scopa15, { seats: n, seed, options: { presa } });
    const r = playOut(m, (legal) => legal[rng.int(legal.length)], (mm) => {
      const s = mm.state(), all = [...s.stock, ...s.hands.flat(), ...s.table, ...s.won.flat()];
      assert.equal(new Set(all).size, 40);
      if (s.last?.take?.length && presa !== 'asso' && presa !== 'undici'){
        const v = rankOf(s.last.card), t = somma(s.last.take);
        assert.ok(presa === 'solo15' ? t + v === 15 : t === v || t + v === 15, `presa ${presa} non valida`);
      }
    });
    assert.equal(r.points.filter((p) => p === Math.max(...r.points)).length, 1);
  }
});

test('scopa a 15: le viste non mostrano le carte degli altri, il mazzo o i mazzetti', () => {
  for (const n of [2, 3, 4]){
    const seed = seedOf(n * 7 + 1), rng = createRng(seed);
    const m = createMatch(scopa15, { seats: n, seed });
    for (let step = 0; step < 50 && !m.status().over; step++){
      const s = m.state(), tv = JSON.stringify(m.view(null));
      for (let seat = 0; seat < n; seat++){
        const v = m.view(seat), json = JSON.stringify(v);
        assert.deepEqual(v.hand, s.hands[seat]);
        const visible = new Set([...s.table, ...s.hands[seat], ...(s.last ? [s.last.card, ...s.last.take] : []), ...(s.phase === 'play' ? [] : s.won.flat()), ...(v.summary ? [...Object.values(v.summary.primieraCards).flatMap((b) => Object.values(b)), ...(v.summary.rest?.cards || [])] : [])]);
        for (const c of [...s.hands.flatMap((h, i) => (i === seat ? [] : h)), ...s.stock, ...s.won.flat()]) if (!visible.has(c)) assert.ok(!json.includes(`"${c}"`), `la vista del posto ${seat} contiene ${c}`);
        for (const c of s.hands[seat]) assert.ok(!tv.includes(`"${c}"`), `la TV contiene ${c}`);
        for (const key of ['"stock"', '"rng"', '"hands"', '"won"']) assert.ok(!json.includes(key), `la vista contiene ${key}`);
      }
      assert.equal(m.view(null).rules.presa, 'solo15');
      const t = m.status().turn;
      if (t == null) m.act(0, { type: 'avanti' }); else { const l = m.legal(t); m.act(t, l[rng.int(l.length)]); }
    }
  }
});

test('scopa a 15: stessa partita dal seme e dal registro', () => {
  const m = createMatch(scopa15, { seats: 3, seed: seedOf(5), options: { presa: 'libera', punti: 16 } });
  playOut(m, (legal) => legal.at(-1));
  const again = replay(scopa15, m.snapshot());
  assert.deepEqual(again.state(), m.state());
});

test('scopa a 15: il computer gioca solo mosse valide e batte mosse a caso', () => {
  let wins = 0;
  const games = 30;
  for (let k = 0; k < games; k++){
    const seed = seedOf(k * 7717 + 3), rng = createRng(seed);
    const presa = OPZIONI_SCOPA_15.presa.values[k % 5];
    const m = createMatch(scopa15, { seats: 2, seed, options: { presa } });
    const bot = k % 2;
    const r = playOut(m, (legal, seat) => (seat === bot ? chooseMove(m.view(bot), legal, { level: 'bravo', rnd: rng.next }) : legal[rng.int(legal.length)]));
    if (r.winners[0] === bot) wins++;
  }
  assert.ok(wins >= games * 0.7, `il computer ha vinto ${wins}/${games}`);
});

test('scopa a 15: stile, le regole di disposizione della Scopa ci sono tutte con il nome del gioco', () => {
  const senzaNote = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocchi = (css) => { const out = []; let i = 0; while (i < css.length){ const a = css.indexOf('{', i); if (a < 0) break; let d = 1, j = a + 1; while (d && j < css.length){ if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; } out.push({ head: css.slice(i, a).trim().replace(/\s+/g, ' '), body: css.slice(a + 1, j - 1) }); i = j; } return out; };
  const regole = (css, re) => blocchi(senzaNote(css)).flatMap((b) => (b.head.startsWith('@media') ? blocchi(b.body).map((r) => `${b.head} ${r.head} {${r.body.trim().replace(/\s+/g, ' ')}}`) : [`${b.head} {${b.body.trim().replace(/\s+/g, ' ')}}`])).filter((r) => re.test(r));
  const scopaCSS = regole(readFileSync(new URL('../../games/scopa/style.css', import.meta.url), 'utf8'), /gioco-scopa(?![\w-])/).map((r) => r.replace(/gioco-scopa(?![\w-])/g, 'gioco-scopa-15'));
  const mio = new Set(regole(readFileSync(new URL('../../games/scopa-15/style.css', import.meta.url), 'utf8'), /gioco-scopa-15/));
  assert.ok(scopaCSS.length > 10);
  for (const r of scopaCSS) assert.ok(mio.has(r), `manca la copia di: ${r.slice(0, 120)}`);
  assert.ok(!/\.tel\.compatto/.test(senzaNote(readFileSync(new URL('../../games/scopa-15/style.css', import.meta.url), 'utf8'))), 'mai .tel.compatto da solo');
});
