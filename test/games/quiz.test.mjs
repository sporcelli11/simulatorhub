// Quiz delle feste: domande, motore, viste senza segreti, computer, interfaccia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMatch, RuleError, replay } from '../../packages/engine/src/match.js';
import quiz, { RISPOSTE } from '../../games/quiz/rules.js';
import { DOMANDE } from '../../games/quiz/domande.js';
import { chooseMove, BRAVURA, sorte } from '../../games/quiz/bot.js';
import ui, { classifica, LETTERE } from '../../games/quiz/ui.js';

const seedOf = (k) => (k * 2654435761 + 97).toString(16).padStart(32, '0').slice(-32);
const giustaDi = (s) => s.domande[s.q].ordine.indexOf(0);
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco'];
const membri = (n) => Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: NOMI[i] || `Ospite ${i + 1}`, bot: null, capo: i === 0, on: true, seat: i }));
const stDi = (m, seat, { legal } = {}) => ({ table: { members: membri(m.seats), options: m.options, game: 'quiz', phase: m.status().over ? 'fine' : 'partita' },
  me: seat == null ? null : { seat, id: `g${seat}`, capo: seat === 0 }, view: m.view(seat), legal: legal ?? (seat == null ? [] : m.legal(seat)), status: m.status() });

test('quiz: almeno 80 domande, corte, con quattro risposte diverse e senza parole vietate', () => {
  assert.ok(DOMANDE.length >= 80, `${DOMANDE.length} domande`);
  assert.equal(new Set(DOMANDE.map((d) => d[0])).size, DOMANDE.length, 'nessuna domanda ripetuta');
  for (const d of DOMANDE){
    assert.equal(d.length, 1 + RISPOSTE, d[0]);
    for (const t of d) assert.ok(typeof t === 'string' && t.trim() === t && t.length > 0, d[0]);
    assert.ok(d[0].length <= 90, `domanda lunga (${d[0].length}): ${d[0]}`);
    assert.match(d[0], /\?$/, d[0]);
    for (const r of d.slice(1)) assert.ok(r.length <= 32, `risposta lunga (${r.length}): ${r}`);
    assert.equal(new Set(d.slice(1).map((r) => r.toLowerCase())).size, RISPOSTE, `risposte ripetute: ${d[0]}`);
    assert.doesNotMatch(d.join(' '), /soldi|scommess|vincit|\beuro\b|['"]/i, `parola o apostrofo dritto: ${d[0]}`);
  }
});

test('quiz: contratto, giocatori da 2 a 30, opzione delle domande', () => {
  assert.equal(quiz.id, 'quiz');
  assert.deepEqual(quiz.players, { min: 2, max: 30 });
  assert.deepEqual(quiz.options.domande.values, [10, 15, 20]);
  assert.throws(() => createMatch(quiz, { seats: 1, seed: seedOf(1) }), RuleError);
  assert.throws(() => createMatch(quiz, { seats: 31, seed: seedOf(1) }), RuleError);
  assert.throws(() => createMatch(quiz, { seats: 3, seed: seedOf(1), options: { domande: 12 } }), RuleError);
  for (const n of [10, 15, 20]){
    const s = createMatch(quiz, { seats: 30, seed: seedOf(n), options: { domande: n } }).state();
    assert.equal(s.domande.length, n);
    assert.equal(new Set(s.domande.map((d) => d.id)).size, n, 'domande tutte diverse');
    for (const d of s.domande) assert.deepEqual([...d.ordine].sort(), [0, 1, 2, 3]);
  }
});

test('quiz: stesso seme stessa partita; semi diversi domande e ordini diversi; lo stato è solo JSON', () => {
  const a = createMatch(quiz, { seats: 4, seed: seedOf(5) }).state();
  assert.deepEqual(createMatch(quiz, { seats: 4, seed: seedOf(5) }).state(), a);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), a);
  const diversi = new Set(), posti = new Set();
  for (let k = 0; k < 40; k++){
    const s = createMatch(quiz, { seats: 2, seed: seedOf(k) }).state();
    diversi.add(s.domande.map((d) => d.id).join());
    for (const d of s.domande) posti.add(d.ordine.indexOf(0));
  }
  assert.equal(diversi.size, 40);
  assert.deepEqual([...posti].sort(), [0, 1, 2, 3], 'la giusta finisce in tutti e quattro i posti');
});

test('quiz: si risponde una volta; quando hanno risposto tutti si scopre; un punto a chi ha risposto giusto', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(2) });
  const g = giustaDi(m.state());
  assert.deepEqual(m.legal(1), [0, 1, 2, 3].map((r) => ({ type: 'rispondi', r })).concat({ type: 'chiudi' }));
  assert.deepEqual(m.status(), { over: false, turn: null });
  m.act(0, { type: 'rispondi', r: g });
  assert.deepEqual(m.legal(0), [{ type: 'chiudi' }], 'chi ha risposto non cambia');
  assert.throws(() => m.act(0, { type: 'rispondi', r: (g + 1) % 4 }), /Hai già risposto/);
  assert.throws(() => m.act(1, { type: 'rispondi', r: 4 }), RuleError);
  assert.throws(() => m.act(1, { type: 'avanti' }), RuleError);
  m.act(1, { type: 'rispondi', r: (g + 1) % 4 });
  assert.equal(m.state().phase, 'domanda');
  m.act(2, { type: 'rispondi', r: g });
  assert.equal(m.state().phase, 'scoperta', 'hanno risposto tutti');
  assert.deepEqual(m.state().punti, [1, 0, 1]);
  for (const seat of [0, 1, 2]) assert.deepEqual(m.legal(seat), [{ type: 'avanti' }]);
  assert.throws(() => m.act(1, { type: 'chiudi' }), RuleError);
  m.act(0, { type: 'avanti' });
  assert.equal(m.state().phase, 'domanda');
  assert.equal(m.state().q, 1);
  assert.deepEqual(m.state().risposte, [null, null, null]);
});

test('quiz: «chiudi» scopre la risposta anche se manca qualcuno; chi non ha risposto non prende punti', () => {
  const m = createMatch(quiz, { seats: 4, seed: seedOf(3) });
  const g = giustaDi(m.state());
  m.act(2, { type: 'rispondi', r: g });
  m.act(3, { type: 'chiudi' });
  assert.equal(m.state().phase, 'scoperta');
  assert.deepEqual(m.state().punti, [0, 0, 1, 0]);
  assert.deepEqual(m.view(null).scelte, [null, null, g, null]);
  // anche senza nessuna risposta
  m.act(0, { type: 'avanti' });
  m.act(0, { type: 'chiudi' });
  assert.deepEqual(m.state().punti, [0, 0, 1, 0]);
});

test('quiz: apply non modifica lo stato dato e rifiuta mosse sconosciute', () => {
  const m = createMatch(quiz, { seats: 2, seed: seedOf(4) });
  const prima = JSON.stringify(m.state());
  quiz.apply(m.state(), 0, { type: 'rispondi', r: 1 });
  quiz.apply(m.state(), 0, { type: 'chiudi' });
  assert.equal(JSON.stringify(m.state()), prima);
  assert.throws(() => quiz.apply(m.state(), 0, { type: 'salta' }), RuleError);
  assert.throws(() => quiz.apply(m.state(), 5, { type: 'chiudi' }), RuleError);
});

test('quiz: la vista non dice dov’è la risposta giusta né che cosa hanno risposto gli altri, prima della scoperta', () => {
  for (let k = 0; k < 30; k++){
    const n = 2 + (k % 7);
    const m = createMatch(quiz, { seats: n, seed: seedOf(k + 50) });
    while (!m.status().over){
      const s = m.state();
      if (s.phase === 'scoperta'){ m.act(0, { type: 'avanti' }); continue; }
      // qualcuno risponde, non tutti
      const chi = (s.q + k) % n;
      if (s.risposte[chi] == null && s.risposte.filter((r) => r != null).length < n - 1){ m.act(chi, { type: 'rispondi', r: (s.q + chi) % 4 }); }
      const ora = m.state();
      for (const seat of [null, ...Array.from({ length: n }, (_, i) => i)]){
        const v = m.view(seat);
        assert.deepEqual(Object.keys(v).sort(), ['domanda', 'giusta', 'numero', 'phase', 'punti', 'risposte', 'risposto', 'scelte', 'seats', 'tot', ...(seat == null ? [] : ['mia', 'seat'])].sort());
        assert.equal(v.giusta, null);
        assert.equal(v.scelte, null);
        assert.deepEqual(v.risposto, ora.risposte.map((r) => r != null), 'solo il segno');
        if (seat != null) assert.equal(v.mia, ora.risposte[seat]);
        // la vista non cambia se cambia dove sta la giusta (a parità di testi mostrati) o che cosa hanno risposto gli altri
        const altro = structuredClone(ora);
        altro.risposte = altro.risposte.map((r, i) => (i === seat || r == null ? r : (r + 1) % 4));
        assert.deepEqual(quiz.view(altro, seat), v, 'le risposte degli altri non entrano nella vista');
        const testo = JSON.stringify(v);
        assert.ok(!/ordine|domande/.test(testo));
        // nessuna domanda futura
        for (const d of ora.domande.slice(ora.q + 1)) assert.ok(!testo.includes(JSON.stringify(DOMANDE[d.id][0])), 'una domanda che deve ancora venire');
        // la TV e i telefoni vedono lo stesso, a parte la propria risposta
        if (seat != null){ const { seat: _s, mia: _m, ...comune } = v; assert.deepEqual(comune, m.view(null)); }
      }
      m.act(0, { type: 'chiudi' });
      const v = m.view(null);
      assert.equal(v.giusta, giustaDi(m.state()));
      assert.equal(v.risposte[v.giusta], DOMANDE[m.state().domande[m.state().q].id][1], 'la giusta è la prima di domande.js');
    }
  }
});

test('quiz: fra tante partite la giusta sta in tutti e quattro i posti; la vista mostra i quattro testi della domanda', () => {
  const m = createMatch(quiz, { seats: 2, seed: seedOf(9) });
  const v = m.view(0);
  // i testi mostrati sono in ordine mescolato: fra tante partite la giusta non sta sempre allo stesso posto nella vista
  const conta = [0, 0, 0, 0];
  for (let k = 0; k < 200; k++){ const s = createMatch(quiz, { seats: 2, seed: seedOf(k + 300) }).state(); conta[giustaDi(s)]++; }
  for (const c of conta) assert.ok(c > 25 && c < 75, `posti della giusta su 200 partite: ${conta}`);
  assert.equal(v.risposte.length, 4);
  assert.deepEqual([...v.risposte].sort(), DOMANDE[m.state().domande[0].id].slice(1).sort());
});

test('quiz: partite intere da 2 a 30 giocatori; vince chi ha più punti, i primi pari vincono insieme; si rigioca dal registro', () => {
  for (let k = 0; k < 40; k++){
    const n = k < 29 ? 2 + k : [2, 30, 7, 13][k % 4];
    const domande = [10, 15, 20][k % 3];
    const seed = seedOf(k + 700);
    const m = createMatch(quiz, { seats: n, seed, options: { domande } });
    let passi = 0;
    while (!m.status().over){
      assert.ok(++passi < 5000);
      const s = m.state();
      if (s.phase === 'scoperta'){ m.act(k % n, { type: 'avanti' }); continue; }
      const manca = s.risposte.findIndex((r) => r == null);
      // ogni tanto il capotavola chiude prima
      if ((s.q + k) % 5 === 4 && manca > 0){ m.act(0, { type: 'chiudi' }); continue; }
      m.act(manca, chooseMove(m.view(manca), m.legal(manca), { level: ['facile', 'normale', 'bravo'][manca % 3] }));
    }
    const r = m.status().result;
    assert.equal(r.points.length, n);
    const max = Math.max(...r.points);
    assert.ok(max <= domande);
    assert.deepEqual(r.winners, r.points.map((_, i) => i).filter((i) => r.points[i] === max));
    assert.equal(r.draw, r.winners.length > 1);
    assert.deepEqual(m.legal(0), []);
    assert.throws(() => m.act(0, { type: 'avanti' }), RuleError);
    assert.deepEqual(replay(quiz, { seats: n, options: m.options, seed, log: m.log() }).status(), m.status());
    // si riprende da un salvataggio
    assert.deepEqual(createMatch(quiz, { saved: JSON.parse(JSON.stringify(m.snapshot())) }).status(), m.status());
  }
});

test('quiz: il computer sceglie sempre una mossa valida, in modo uguale ogni volta, e «bravo» sa più di «facile»', () => {
  const giuste = { facile: 0, normale: 0, bravo: 0 };
  let tot = 0;
  for (let k = 0; k < 60; k++){
    const m = createMatch(quiz, { seats: 2, seed: seedOf(k + 900), options: { domande: 20 } });
    while (!m.status().over){
      if (m.state().phase === 'scoperta'){ m.act(0, { type: 'avanti' }); continue; }
      const v = m.view(1), legal = m.legal(1);
      for (const level of Object.keys(giuste)){
        const a = chooseMove(v, legal, { level, rnd: Math.random });
        assert.ok(legal.some((x) => JSON.stringify(x) === JSON.stringify(a)));
        assert.deepEqual(chooseMove(v, legal, { level, rnd: Math.random }), a, 'stessa vista, stessa mossa');
        assert.equal(a.type, 'rispondi', 'prima risponde, non chiude');
        if (a.r === giustaDi(m.state())) giuste[level]++;
      }
      tot++;
      m.act(0, { type: 'chiudi' });
    }
  }
  for (const [level, n] of Object.entries(giuste)) assert.ok(Math.abs(n / tot - BRAVURA[level]) < 0.06, `${level}: ${(n / tot).toFixed(2)} giuste, attese ${BRAVURA[level]}`);
  // senza risposte da dare fa la mossa di servizio che il tavolo gli lascia
  assert.deepEqual(chooseMove({}, [{ type: 'avanti' }]), { type: 'avanti' });
  assert.equal(chooseMove({}, []), null);
  assert.ok(sorte('a') >= 0 && sorte('a') < 1 && sorte('a') === sorte('a') && sorte('a') !== sorte('b'));
});

test('quiz: il telefono ha quattro pulsanti con il testo intero; dopo la scoperta giusta o sbagliata; mai la giusta prima', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(11) });
  const g = giustaDi(m.state());
  let h = ui.hand(stDi(m, 1));
  assert.equal((h.match(/<button class="qz-btn"/g) || []).length, 4);
  for (const [i, t] of m.view(1).risposte.entries()) assert.ok(h.includes(`data-act="rispondi:${i}"`) && h.includes(`>${LETTERE[i]}<`) && h.includes(t.replace(/&/g, '&amp;')), t);
  assert.match(h, /class="momento tocca[^>]*><span class="nastro">Tocca a te/);
  assert.ok(!/qz-giusta|qz-errata|data-act="chiudi"|data-act="avanti"/.test(h));
  assert.deepEqual(ui.act(stDi(m, 1), 'rispondi:2'), { type: 'rispondi', r: 2 });
  assert.equal(ui.act(stDi(m, 1), 'rispondi:7'), null);
  // ha risposto: la sua scelta segnata, niente pulsanti da toccare; il capotavola (che ha «chiudi» dal tavolo) può chiudere
  m.act(0, { type: 'rispondi', r: (g + 1) % 4 });
  h = ui.hand(stDi(m, 0));
  assert.match(h, /Hai risposto <small>Hanno risposto 1 di 3<\/small>/);
  assert.equal((h.match(/qz-scelta/g) || []).length, 1);
  assert.ok(!/data-act="rispondi/.test(h) && !/qz-giusta|qz-errata/.test(h));
  assert.ok(!/<button class="qz-btn|disabled/.test(h), 'niente pulsanti spenti: le risposte restano da leggere');
  assert.match(h, /data-act="chiudi" aria-label="Chiudi la domanda"/);
  assert.deepEqual(ui.act(stDi(m, 0), 'chiudi'), { type: 'chiudi' });
  // chi non ha «chiudi» tra le mosse (il tavolo lo lascia al capotavola) non ha il pulsante
  m.act(1, { type: 'rispondi', r: g });
  assert.ok(!/data-act="chiudi"/.test(ui.hand(stDi(m, 1, { legal: [] }))));
  // la TV e gli altri telefoni: solo il segno di chi ha risposto
  const tv = ui.table(stDi(m, null));
  assert.equal((tv.match(/qz-fatto/g) || []).length, 2);
  assert.ok(!/qz-giusta|qz-spenta|qz-quanti|qz-su|qz-giu/.test(tv), 'niente risposta giusta prima della scoperta');
  assert.match(tv, /aria-label="Hanno risposto 2 di 3"/);
  assert.equal(ui.moment(stDi(m, null)), 'Hanno risposto 2 di 3');
  // scoperta
  m.act(2, { type: 'rispondi', r: (g + 2) % 4 });
  h = ui.hand(stDi(m, 1, { legal: [] }));
  assert.match(h, /Risposta giusta/); assert.match(h, /Avanti: decide Anna/);
  assert.ok(!/data-act=/.test(h));
  h = ui.hand(stDi(m, 0));
  assert.match(h, /Risposta sbagliata/);
  assert.equal((h.match(/class="qz-btn qz-giusta"/g) || []).length, 1);
  assert.equal((h.match(/class="qz-btn qz-errata"/g) || []).length, 1);
  assert.match(h, /data-act="avanti">.*Avanti<\/button>/);
  const tv2 = ui.table(stDi(m, null));
  assert.equal((tv2.match(/class="qz-r qz-giusta"/g) || []).length, 1);
  assert.equal((tv2.match(/qz-posto qz-su/g) || []).length, 1);
  assert.match(tv2, /aria-label="Classifica"/);
  assert.match(ui.conti(stDi(m, 1)), /aria-label="1 punto"/);
  assert.match(ui.conti(stDi(m, 0)), /aria-label="0 punti"/);
  assert.match(ui.avanza(stDi(m, null))[0], /aria-label="Domanda 1 di 10"/);
  // chi non ha risposto
  m.act(0, { type: 'avanti' }); m.act(0, { type: 'chiudi' });
  assert.match(ui.hand(stDi(m, 2)), /Non hai risposto/);
});

test('quiz: la fine con la classifica; all’ultima domanda il pulsante dice «Classifica»', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(12) });
  while (m.state().q < 9 || m.state().phase === 'domanda'){
    const s = m.state();
    if (s.phase === 'scoperta'){ m.act(0, { type: 'avanti' }); continue; }
    m.act(1, { type: 'rispondi', r: giustaDi(s) });
    m.act(0, { type: 'chiudi' });
  }
  assert.match(ui.hand(stDi(m, 0)), /data-act="avanti">.*Classifica<\/button>/);
  m.act(0, { type: 'avanti' });
  assert.deepEqual(m.status().result, { points: [0, 10, 0], winners: [1], draw: false });
  const fine = ui.result(stDi(m, 0));
  assert.match(fine, /<h2 class="fine-titolo">Vince Bruno<\/h2>/);
  assert.match(ui.result(stDi(m, 1)), /<h2 class="fine-titolo">Hai vinto<\/h2>/);
  assert.equal((fine.match(/<li[ >]/g) || []).length, 3);
  assert.match(fine, /<li class="vince" aria-label="Bruno: 10 punti">/);
  assert.match(fine, /<li class="mio" aria-label="Anna: 0 punti">/);
  assert.deepEqual(classifica([2, 5, 5, 0]), [1, 2, 0, 3]);
  // pari
  const p = createMatch(quiz, { seats: 2, seed: seedOf(13) });
  while (!p.status().over) p.act(0, p.legal(0).at(-1));
  assert.deepEqual(p.status().result, { points: [0, 0], winners: [0, 1], draw: true });
  assert.match(ui.result(stDi(p, 0)), /Primi pari con 0 punti/);
});

test('quiz: file senza marchi, senza parole vietate e senza CSS recente', () => {
  const dir = new URL('../../games/quiz/', import.meta.url);
  const read = (f) => readFileSync(new URL(f, dir), 'utf8');
  for (const f of ['rules.js', 'bot.js', 'ui.js', 'style.css', 'domande.js']){
    assert.ok(!/trivial|kahoot|soldi|scommess|vincit|\beuro\b/i.test(read(f)), f);
  }
  const css = read('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/:has\(|color-mix|@container|@layer|:is\(|:where\(|\binset\b|aspect-ratio|animation|@keyframes/.test(css), 'niente CSS recente, niente animazioni');
  assert.ok(!/&\s*[.:{>]/.test(css), 'niente nesting');
  for (const [, t] of css.matchAll(/transition:[^;]*?(\d+m?s)/g)) assert.fail(`durata scritta a mano: ${t}`);
  for (const [, sel] of css.matchAll(/(?:^|})\s*([^{}@]+)\{/g)){
    for (const part of sel.split(',')) assert.ok(/\.qz[-\s.:]|\.qz$|gioco-quiz/.test(part.trim()), `selettore fuori dal prefisso: ${part.trim()}`);
  }
});
