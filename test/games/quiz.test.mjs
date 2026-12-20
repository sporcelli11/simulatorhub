// Quiz delle feste: domande, motore, viste senza segreti, computer, interfaccia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMatch, RuleError, replay } from '../../packages/engine/src/match.js';
import quiz, { RISPOSTE, VELOCI, SPAREGGI, TEMPI } from '../../games/quiz/rules.js';
import { DOMANDE, CATEGORIA, CATEGORIE } from '../../games/quiz/domande.js';
import { tempoDi, battito } from '../../games/quiz/orologio.js';
import { chooseMove, BRAVURA, sorte } from '../../games/quiz/bot.js';
import ui, { classifica, LETTERE, ATTESA, PEDINE, PRIMI } from '../../games/quiz/ui.js';
import { testoVisibile } from '../../apps/hub/src/frasi.js';
/** Il testo del momento senza le iniziali delle pedine. */
const parole = (html) => testoVisibile(String(html).replace(/<span class="pedina[^>]*>[^<]*<\/span>/g, ''));

/** Le regole di prima del 20/12/2026: un punto a ogni risposta giusta, senza spareggio e senza tempo. */
const VECCHIE = Object.freeze({ velocita: 'no', spareggio: 'no', tempo: 0 });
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
  const m = createMatch(quiz, { seats: 3, seed: seedOf(2), options: VECCHIE });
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
  const m = createMatch(quiz, { seats: 4, seed: seedOf(3), options: VECCHIE });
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
      if (m.legal(chi).some((x) => x.type === 'rispondi') && s.risposte.filter((r) => r != null).length < (s.spareggio ? s.spareggio.chi.length : n) - 1){ m.act(chi, { type: 'rispondi', r: (s.q + chi) % 4 }); }
      const ora = m.state();
      for (const seat of [null, ...Array.from({ length: n }, (_, i) => i)]){
        const v = m.view(seat);
        assert.deepEqual(Object.keys(v).sort(), ['categoria', 'domanda', 'giusta', 'guadagni', 'numero', 'phase', 'primo', 'punti', 'q', 'risposte', 'risposto', 'scelte', 'seats', 'spareggio', 'tempo', 'tot', 'velocita', ...(seat == null ? [] : ['mia', 'seat'])].sort());
        assert.equal(v.giusta, null);
        assert.equal(v.scelte, null);
        assert.equal(v.guadagni, null);
        assert.equal(v.primo, null);
        assert.deepEqual(v.risposto, ora.risposte.map((r) => r != null), 'solo il segno');
        if (seat != null) assert.equal(v.mia, ora.risposte[seat]);
        // la vista non cambia se cambia dove sta la giusta (a parità di testi mostrati) o che cosa hanno risposto gli altri
        const altro = structuredClone(ora);
        altro.risposte = altro.risposte.map((r, i) => (i === seat || r == null ? r : (r + 1) % 4));
        assert.deepEqual(quiz.view(altro, seat), v, 'le risposte degli altri non entrano nella vista');
        const testo = JSON.stringify(v);
        assert.ok(!/ordine|domande|riserva/.test(testo));
        // nessuna domanda futura, né dello spareggio
        for (const d of [...ora.domande.slice(ora.q + 1), ...ora.riserva]) assert.ok(!testo.includes(JSON.stringify(DOMANDE[d.id][0])), 'una domanda che deve ancora venire');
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
      const manca = Array.from({ length: n }, (_, i) => i).find((i) => m.legal(i).some((a) => a.type === 'rispondi'));
      // ogni tanto il capotavola chiude prima
      if ((s.q + k) % 5 === 4 && manca > 0){ m.act(0, { type: 'chiudi' }); continue; }
      m.act(manca, chooseMove(m.view(manca), m.legal(manca), { level: ['facile', 'normale', 'bravo'][manca % 3] }));
    }
    const r = m.status().result;
    assert.equal(r.points.length, n);
    const max = Math.max(...r.points);
    assert.ok(max <= domande * VELOCI[0] + SPAREGGI);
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
  const m = createMatch(quiz, { seats: 3, seed: seedOf(11), options: VECCHIE });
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
  assert.equal(parole(ui.moment(stDi(m, null))), 'Manca Carla 2 di 3');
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
  const m = createMatch(quiz, { seats: 3, seed: seedOf(12), options: VECCHIE });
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
  const p = createMatch(quiz, { seats: 2, seed: seedOf(13), options: VECCHIE });
  while (!p.status().over) p.act(0, p.legal(0).at(-1));
  assert.deepEqual(p.status().result, { points: [0, 0], winners: [0, 1], draw: true });
  assert.match(ui.result(stDi(p, 0)), /Primi pari con 0 punti/);
});

// La regia della TV (13-movimento-e-feedback §5): la scoperta in due tempi, chi ha scelto che cosa, la classifica breve,
// il momento a domanda aperta, le etichette rare.
const segni = (html) => [...html.matchAll(/class="scena-segno[^"]*"[^>]*data-k="scena-([^"]+)"[^>]*data-livello="(\d)" data-titolo="([^"]*)"/g)].map(([, k, l, t]) => ({ k, livello: Number(l), titolo: t }));

test('quiz: la scoperta in due tempi; prima tutto fermo con «Tutti hanno risposto» o «Domanda chiusa», poi la giusta', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(21) });
  const g = giustaDi(m.state());
  m.act(0, { type: 'rispondi', r: g });
  m.act(1, { type: 'rispondi', r: (g + 1) % 4 });
  const prima = { tv: stDi(m, null), carla: stDi(m, 2), anna: stDi(m, 0) };
  m.act(2, { type: 'rispondi', r: g });
  const dopo = { tv: stDi(m, null), carla: stDi(m, 2), anna: stDi(m, 0) };
  const f = ui.frames(prima.tv, dopo.tv);
  assert.equal(f.length, 2);
  assert.equal(f[0].ms, ATTESA);
  assert.ok(ATTESA >= 700 && ATTESA <= 1200, 'circa 900 ms');
  assert.equal(f[1].state, dopo.tv, 'il secondo tempo è lo stato vero');
  const ferma = f[0].state;
  assert.equal(ferma.view.svela, 'tutti');
  assert.equal(ferma.view.giusta, null);
  assert.equal(ferma.view.scelte, null);
  assert.deepEqual(ferma.view.punti, [0, 0, 0], 'i punti di prima: il punto nuovo non anticipa la risposta');
  assert.deepEqual(ferma.legal, []);
  assert.equal(ui.moment(ferma), 'Tutti hanno risposto');
  const tv = ui.table(ferma);
  assert.ok(!/qz-giusta|qz-spenta|qz-quanti|qz-chi|qz-classifica/.test(tv), 'risposte neutre, posti fermi');
  assert.equal((tv.match(/qz-fatto/g) || []).length, 3);
  // il telefono nel primo tempo: niente «Tocca a te», nessun pulsante da toccare, i punti di prima nella barra
  const telCarla = ui.frames(prima.carla, dopo.carla)[0].state;
  const h = ui.hand(telCarla);
  assert.match(h, /Hai risposto <small>Tutti hanno risposto<\/small>/);
  assert.ok(!/class="momento tocca|data-act=|qz-giusta|qz-errata/.test(h));
  assert.match(ui.conti(telCarla), /aria-label="0 punti"/);
  // secondo tempo: la giusta accesa
  assert.match(ui.table(f[1].state), /class="qz-r qz-giusta"/);
  // un ridisegno della scoperta, o una domanda che resta aperta: un fotogramma solo
  assert.deepEqual(ui.frames(dopo.tv, dopo.tv), [{ state: dopo.tv, ms: 0 }]);
  assert.deepEqual(ui.frames(prima.tv, prima.tv), [{ state: prima.tv, ms: 0 }]);
  // chiusa dal capotavola con qualcuno che non ha risposto: «Domanda chiusa»; chi non ha risposto non ha «Tocca a te»
  m.act(0, { type: 'avanti' });
  m.act(1, { type: 'rispondi', r: 0 });
  const aperta = { tv: stDi(m, null), carla: stDi(m, 2) };
  m.act(0, { type: 'chiudi' });
  const c = ui.frames(aperta.tv, stDi(m, null));
  assert.equal(c[0].state.view.svela, 'chiusa');
  assert.equal(ui.moment(c[0].state), 'Domanda chiusa');
  const hc = ui.hand(ui.frames(aperta.carla, stDi(m, 2))[0].state);
  assert.match(hc, /class="momento momento-alto" aria-live="polite"><span>Domanda chiusa<\/span>/);
  assert.ok(!/Tocca a te|data-act=/.test(hc));
});

test('quiz: a domanda aperta il momento dice di rispondere dal telefono; quando ne mancano uno o due, chi manca', () => {
  const m = createMatch(quiz, { seats: 6, seed: seedOf(22) });
  const mom = () => ui.moment(stDi(m, null));
  assert.equal(mom(), 'Rispondete dal telefono <small>0 di 6</small>');
  for (const seat of [0, 1, 2]) m.act(seat, { type: 'rispondi', r: 0 });
  assert.equal(mom(), 'Rispondete dal telefono <small>3 di 6</small>');
  m.act(3, { type: 'rispondi', r: 1 });
  assert.equal(parole(mom()), 'Mancano Elena e Franco 4 di 6');
  assert.equal((mom().match(/class="pedina/g) || []).length, 2, 'le pedine di chi manca');
  assert.match(mom(), /<small>4 di 6<\/small>$/);
  m.act(5, { type: 'rispondi', r: 2 });
  assert.equal(parole(mom()), 'Manca Elena 5 di 6');
  // con due giocatori, all'inizio mancano tutti: si dice di rispondere
  const due = createMatch(quiz, { seats: 2, seed: seedOf(23) });
  assert.equal(ui.moment(stDi(due, null)), 'Rispondete dal telefono <small>0 di 2</small>');
  due.act(1, { type: 'rispondi', r: 3 });
  assert.equal(parole(ui.moment(stDi(due, null))), 'Manca Anna 1 di 2');
});

test('quiz: alla scoperta le pedine di chi ha scelto ogni risposta (al più 8, poi «+N») e la classifica breve con «+1»', () => {
  const m = createMatch(quiz, { seats: 14, seed: seedOf(24), options: VECCHIE });
  const g = giustaDi(m.state());
  // in 11 sulla giusta, in 2 su un'altra, uno non risponde e il capotavola chiude
  for (let p = 0; p < 11; p++) m.act(p, { type: 'rispondi', r: g });
  m.act(11, { type: 'rispondi', r: (g + 1) % 4 });
  m.act(12, { type: 'rispondi', r: (g + 1) % 4 });
  m.act(0, { type: 'chiudi' });
  const tv = ui.table(stDi(m, null));
  const risposte = [...tv.matchAll(/<li class="qz-r[^"]*"[\s\S]*?<\/li>/g)].map(([x]) => x);
  assert.equal(risposte.length, 4);
  const giusta = risposte[g];
  assert.equal(PEDINE, 8);
  assert.equal((giusta.match(/class="pedina/g) || []).length, 8);
  assert.match(giusta, /<span class="qz-altri">\+3<\/span>/);
  assert.equal((risposte[(g + 1) % 4].match(/class="pedina/g) || []).length, 2);
  assert.ok(!/qz-altri/.test(risposte[(g + 1) % 4]));
  for (const i of [(g + 2) % 4, (g + 3) % 4]) assert.ok(!/qz-chi/.test(risposte[i]), 'nessuno: niente pedine');
  // la classifica breve: i primi 5, con il nome scritto e «+1» su chi ha appena preso il punto
  const cl = tv.match(/<ol class="qz-posti qz-classifica" aria-label="Classifica">([\s\S]*?)<\/ol>/)[1];
  assert.equal(PRIMI, 5);
  assert.equal((cl.match(/<li /g) || []).length, 5);
  assert.equal((cl.match(/class="qz-piu" aria-hidden="true"><span class="anima-una au-salta" data-anima="qz-piu-1-\d+"[^>]*>\+1<\/span>/g) || []).length, 5);
  assert.match(cl, /<span class="qz-nome" aria-hidden="true">Anna<\/span><b class="qz-punti" aria-hidden="true">1<\/b>/);
  assert.match(tv, /<p class="qz-esito" data-evita>Giusta per 11 su 14<\/p>/);
  assert.ok(!/class="qz-posti" aria-label="Hanno risposto/.test(tv), 'la fila lascia il posto alla classifica');
  // la domanda dopo: la fila torna; chi ha preso il punto prima non ha più «+1»
  m.act(0, { type: 'avanti' });
  for (let p = 0; p < 14; p++) m.act(p, { type: 'rispondi', r: (giustaDi(m.state()) + (p === 13 ? 0 : 1)) % 4 });
  const tv2 = ui.table(stDi(m, null));
  const cl2 = tv2.match(/<ol class="qz-posti qz-classifica"[^>]*>([\s\S]*?)<\/ol>/)[1];
  // in testa i 5 con 1 punto; il «+1» solo su chi ha risposto giusto adesso (Ospite 14, che non è fra i primi 5)
  assert.ok(!/qz-piu/.test(cl2));
  assert.match(tv2, /Giusta per 1 su 14/);
});

test('quiz: le etichette rare «Ultima domanda», «Tutti giusti!», «Nessuno!», una volta e solo quando succedono', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(25) });
  const tv = () => ui.table(stDi(m, null));
  assert.deepEqual(segni(tv()), [], 'una domanda qualunque: nessuna scena');
  // tutti giusti
  for (const p of [0, 1, 2]) m.act(p, { type: 'rispondi', r: giustaDi(m.state()) });
  assert.deepEqual(segni(tv()), [{ k: 'qz-tutti-1', livello: 2, titolo: 'Tutti giusti!' }]);
  assert.match(tv(), /<div class="qz-fondo"><i class="scena-segno"/, 'accanto alla classifica');
  // nessuno: due sbagliano e uno non risponde
  m.act(0, { type: 'avanti' });
  m.act(0, { type: 'rispondi', r: (giustaDi(m.state()) + 1) % 4 });
  m.act(1, { type: 'rispondi', r: (giustaDi(m.state()) + 2) % 4 });
  m.act(0, { type: 'chiudi' });
  assert.deepEqual(segni(tv()), [{ k: 'qz-nessuno-2', livello: 2, titolo: 'Nessuno!' }]);
  assert.match(tv(), /Giusta per nessuno/);
  // una scoperta qualunque: niente
  m.act(0, { type: 'avanti' });
  m.act(0, { type: 'rispondi', r: giustaDi(m.state()) });
  m.act(0, { type: 'chiudi' });
  assert.deepEqual(segni(tv()), []);
  // fino all'ultima: «Ultima domanda» finché nessuno ha risposto
  while (m.state().q < 9){
    if (m.state().phase === 'scoperta'){ m.act(0, { type: 'avanti' }); continue; }
    assert.deepEqual(segni(tv()), [], `domanda ${m.state().q + 1}`);
    m.act(0, { type: 'chiudi' });
  }
  assert.equal(m.view(null).numero, 10);
  assert.deepEqual(segni(tv()), [{ k: 'qz-ultima-10', livello: 2, titolo: 'Ultima domanda' }]);
  assert.match(tv(), /<p class="qz-testo" data-evita><i class="scena-segno"/);
  m.act(2, { type: 'rispondi', r: 0 });
  assert.deepEqual(segni(tv()), [], 'qualcuno ha risposto: non è più l’ultima cosa successa');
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

// ---- dal 20/12/2026: categorie, tempo, velocità, spareggio ----

/** Gioca fino alla scoperta dell'ultima domanda: ogni domanda la risponde giusta chi è in `chi` (in quell'ordine). */
function finoAllUltima(m, chiDi){
  while (!(m.state().q === m.state().tot - 1 && m.state().phase === 'scoperta')){
    const s = m.state();
    if (s.phase === 'scoperta'){ m.act(0, { type: 'avanti' }); continue; }
    for (const p of chiDi(s.q)) m.act(p, { type: 'rispondi', r: giustaDi(s) });
    if (m.state().phase === 'domanda') m.act(0, { type: 'chiudi' });
  }
}

test('quiz: le categorie hanno almeno 23 domande; con una categoria escono solo le sue', () => {
  assert.equal(CATEGORIA.length, DOMANDE.length);
  assert.deepEqual(quiz.options.categoria.values, ['tutte', ...CATEGORIE]);
  for (const c of quiz.options.categoria.values) assert.ok(quiz.options.categoria.names[c], c);
  for (const c of CATEGORIE){
    assert.ok(CATEGORIA.filter((x) => x === c).length >= 20 + SPAREGGI, c);
    for (let k = 0; k < 10; k++){
      const s = createMatch(quiz, { seats: 2, seed: seedOf(k + 1200), options: { categoria: c, domande: 20 } }).state();
      assert.equal(s.domande.length, 20);
      assert.equal(s.riserva.length, SPAREGGI);
      const ids = [...s.domande, ...s.riserva].map((d) => d.id);
      assert.equal(new Set(ids).size, ids.length, 'nessuna domanda due volte, spareggio compreso');
      for (const id of ids) assert.equal(CATEGORIA[id], c);
    }
  }
  assert.equal(createMatch(quiz, { seats: 2, seed: seedOf(1) }).view(null).categoria in quiz.options.categoria.names, true);
  assert.throws(() => createMatch(quiz, { seats: 2, seed: seedOf(1), options: { categoria: 'sport' } }), RuleError);
});

test('quiz: con la velocità la prima risposta giusta vale 3, la seconda 2, le altre 1; senza, 1 a tutti', () => {
  const m = createMatch(quiz, { seats: 5, seed: seedOf(31) });
  assert.equal(quiz.options.velocita.default, 'si');
  const g = giustaDi(m.state());
  m.act(4, { type: 'rispondi', r: (g + 1) % 4 });     // il primo a rispondere sbaglia: non conta
  m.act(2, { type: 'rispondi', r: g });
  m.act(0, { type: 'rispondi', r: g });
  m.act(1, { type: 'rispondi', r: g });
  m.act(3, { type: 'rispondi', r: g });
  assert.deepEqual(m.state().punti, [2, 1, 3, 1, 0]);
  const v = m.view(null);
  assert.deepEqual(v.guadagni, [2, 1, 3, 1, 0]);
  assert.equal(v.primo, 2);
  assert.equal(v.velocita, true);
  // la TV: il lampo e «+3» su chi è stato più rapido
  const tv = ui.table(stDi(m, null));
  assert.match(tv, /qz-posto qz-su qz-rapido/);
  assert.match(tv, /data-anima="qz-piu-1-2"[^>]*>\+3</);
  assert.match(ui.hand(stDi(m, 2)), /Risposta giusta <span class="qz-esito-piu">\+3<\/span>/);
  // senza velocità
  const n = createMatch(quiz, { seats: 3, seed: seedOf(31), options: { velocita: 'no' } });
  for (const p of [2, 0, 1]) n.act(p, { type: 'rispondi', r: giustaDi(n.state()) });
  assert.deepEqual(n.state().punti, [1, 1, 1]);
  assert.ok(!/qz-rapido|qz-esito-piu/.test(ui.table(stDi(n, null)) + ui.hand(stDi(n, 2))));
});

test('quiz: il computer «pensa» qualche secondo prima di rispondere, sempre uguale per la stessa partita', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(32) });
  const a = quiz.pensa(m.state());
  assert.ok(a >= 3500 && a <= 7000, `prima risposta: ${a}`);
  assert.equal(quiz.pensa(m.state()), a);
  m.act(0, { type: 'rispondi', r: 0 });
  const b = quiz.pensa(m.state());
  assert.ok(b >= 1000 && b <= 2500, `dopo la prima: ${b}`);
  m.act(0, { type: 'chiudi' });
  assert.equal(quiz.pensa(m.state()), 0, 'a domanda chiusa niente');
});

test('quiz: spareggio fra i primi pari; risponde solo chi è pari, vince chi indovina per primo', () => {
  // Anna e Bruno sempre giusti, Carla mai: pari in testa
  const m = createMatch(quiz, { seats: 3, seed: seedOf(33), options: { velocita: 'no' } });
  finoAllUltima(m, () => [0, 1]);
  assert.deepEqual(m.state().punti, [10, 10, 0]);
  assert.match(ui.hand(stDi(m, 0)), /data-act="avanti">.*Spareggio<\/button>/);
  m.act(0, { type: 'avanti' });
  const s = m.state();
  assert.equal(s.phase, 'domanda');
  assert.deepEqual(s.spareggio, { chi: [0, 1], n: 1, vince: null });
  assert.deepEqual(m.legal(2), [{ type: 'chiudi' }], 'Carla non risponde');
  assert.throws(() => m.act(2, { type: 'rispondi', r: 0 }), /solo i primi/);
  const v = m.view(null);
  assert.equal(v.numero, 10); assert.equal(v.q, 11);
  assert.match(ui.table(stDi(m, null)), /<p class="qz-numero">Spareggio<\/p>/);
  assert.match(ui.avanza(stDi(m, null))[0], /Spareggio/);
  assert.equal(segni(ui.table(stDi(m, null)))[0].titolo, 'Spareggio');
  assert.equal(ui.moment(stDi(m, null)), 'Spareggio: rispondono Anna e Bruno');
  const carla = ui.hand(stDi(m, 2, { legal: [] }));
  assert.match(carla, /Spareggio tra Anna e Bruno <small>Guarda la TV<\/small>/);
  assert.ok(!/<button class="qz-btn/.test(carla));
  assert.equal((ui.table(stDi(m, null)).match(/class="qz-posto/g) || []).length, 2, 'solo i posti dei pari');
  // Bruno sbaglia per primo, Anna indovina: vince Anna, con un punto in più
  const g = giustaDi(s);
  m.act(1, { type: 'rispondi', r: (g + 1) % 4 });
  m.act(0, { type: 'rispondi', r: g });
  assert.equal(m.state().phase, 'scoperta', 'hanno risposto i due pari');
  assert.equal(m.state().spareggio.vince, 0);
  assert.equal(segni(ui.table(stDi(m, null)))[0].titolo, 'Vince Anna');
  assert.match(ui.hand(stDi(m, 0)), /Classifica<\/button>/);
  m.act(0, { type: 'avanti' });
  assert.deepEqual(m.status().result, { points: [11, 10, 0], winners: [0], draw: false });
  assert.match(ui.result(stDi(m, 1)), /Vince Anna<\/h2><p class="qz-fine-sotto">Allo spareggio<\/p>/);
});

test('quiz: spareggio senza risposte giuste: un’altra domanda, al più tre; poi vincono insieme. Spento: pari subito', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(34) });
  finoAllUltima(m, (q) => (q % 2 ? [0, 1] : [1, 0]));   // un po' prima Anna, un po' prima Bruno: pari
  assert.equal(m.state().punti[0], m.state().punti[1]);
  m.act(0, { type: 'avanti' });
  for (let k = 1; k <= SPAREGGI; k++){
    assert.equal(m.state().spareggio.n, k);
    m.act(0, { type: 'chiudi' });
    assert.equal(segni(ui.table(stDi(m, null)))[0].titolo, 'Nessuno!');
    m.act(0, { type: 'avanti' });
  }
  const r = m.status().result;
  assert.equal(r.draw, true);
  assert.deepEqual(r.winners, [0, 1]);
  // spento
  const n = createMatch(quiz, { seats: 2, seed: seedOf(35), options: { spareggio: 'no', velocita: 'no' } });
  assert.deepEqual(n.state().riserva, []);
  finoAllUltima(n, () => [0, 1]);
  assert.match(ui.hand(stDi(n, 0)), /Classifica<\/button>/);
  n.act(0, { type: 'avanti' });
  assert.equal(n.status().result.draw, true);
});

test('quiz: il tempo per rispondere; il pulsante nascosto per chiudere solo a chi ha «chiudi»', () => {
  assert.deepEqual(quiz.options.tempo.values, TEMPI);
  assert.equal(quiz.options.tempo.default, 20);
  const m = createMatch(quiz, { seats: 3, seed: seedOf(36) });
  assert.equal(m.view(null).tempo, 20);
  // fuori dal browser non c'è orologio: il tempo intero, mai scaduto
  assert.deepEqual(tempoDi(stDi(m, null)), { fine: null, resta: 20, scaduto: false });
  assert.match(ui.table(stDi(m, null)), /<div class="qz-tempo" role="timer" aria-label="Secondi per rispondere">.*<span class="qz-tempo-n">20<\/span><\/div>/);
  assert.match(ui.hand(stDi(m, 0)), /data-act="chiudi" data-qz-auto hidden/);
  assert.ok(!/data-qz-auto/.test(ui.hand(stDi(m, 1, { legal: m.legal(1).filter((a) => a.type !== 'chiudi') }))));
  // senza fretta: niente tempo e niente pulsante nascosto
  const z = createMatch(quiz, { seats: 3, seed: seedOf(36), options: { tempo: 0 } });
  assert.ok(!/qz-tempo|data-qz-auto/.test(ui.table(stDi(z, null)) + ui.hand(stDi(z, 0))));
  // a domanda chiusa il tempo sparisce
  m.act(0, { type: 'chiudi' });
  assert.ok(!/qz-tempo/.test(ui.table(stDi(m, null))));
  // il battito con un documento finto: allo scadere spegne i pulsanti e tocca il pulsante nascosto una volta
  const classi = new Set(), toccato = [], btn = { disabled: false };
  const el = { dataset: { qzFine: '1000' }, querySelector: () => ({ textContent: '' }), classList: { toggle: (c, on) => (on ? classi.add(c) : classi.delete(c)) } };
  const mano = { classList: { add: (c) => classi.add(`mano:${c}`) } };
  const doc = { querySelectorAll: (q) => (q === '[data-qz-fine]' ? [el] : q === '.qz-mano' ? [mano] : q === '.qz-mano button.qz-btn' ? [btn] : []),
    querySelector: (q) => (q === '[data-act="chiudi"][data-qz-auto]' ? { click: () => toccato.push(1) } : null) };
  battito(doc, 500);
  assert.deepEqual(toccato, []); assert.ok(classi.has('qz-poco') && !classi.has('qz-scaduto'));
  battito(doc, 1000); battito(doc, 1500);
  assert.deepEqual(toccato, [1], 'una volta');
  assert.ok(classi.has('qz-scaduto') && classi.has('mano:qz-scaduto') && btn.disabled);
  battito(doc, 4100);
  assert.deepEqual(toccato, [1, 1], 'riprova dopo 3 secondi se il tavolo non ha chiuso');
});
