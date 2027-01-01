// Quiz: domande, motore, viste senza segreti, computer, interfaccia.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMatch, RuleError, replay } from '../../packages/engine/src/match.js';
import quiz, { RISPOSTE, VELOCI, SPAREGGI, TEMPI, LETTURA, MISTI, livelloDi } from '../../games/quiz/rules.js';
import { DOMANDE, CATEGORIA, CATEGORIE, LIVELLO, RIPOSO, ALTROVE } from '../../games/quiz/domande.js';
import { passiScoperta, durataScoperta, TEMPI_SCOPERTA } from '../../games/quiz/scoperta.js';
import { createTable, handle, tick, stateFor, presence, wakeAt } from '../../services/table/src/table.js';
import { segnaArrivo } from '../../apps/hub/src/orologio-tavolo.js';
import { attesaDi } from '../../apps/hub/src/coda.js';
import { chooseMove, BRAVURA, sorte } from '../../games/quiz/bot.js';
import ui, { classifica, LETTERE, PEDINE, PRIMI, fotogrammi, nuovoPrimo } from '../../games/quiz/ui.js';
import { SEGNI } from '../../games/quiz/segni.js';
import { testoVisibile } from '../../apps/hub/src/frasi.js';
/** Il testo del momento senza le iniziali delle pedine. */
const parole = (html) => testoVisibile(String(html).replace(/<span class="pedina[^>]*>[^<]*<\/span>/g, ''));

/** Le regole di prima del 20/12/2026: un punto a ogni risposta giusta, senza spareggio e senza tempo. */
const VECCHIE = Object.freeze({ velocita: 'no', spareggio: 'no', tempo: 0 });
const seedOf = (k) => (k * 2654435761 + 97).toString(16).padStart(32, '0').slice(-32);
const giustaDi = (s) => s.domande[s.q].ordine.indexOf(0);
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco'];
const membri = (n) => Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: NOMI[i] || `Ospite ${i + 1}`, bot: null, capo: i === 0, on: true, seat: i }));
/** Le mosse che arrivano al telefono: il tavolo toglie quella che farà da solo e lascia le mosse di servizio al capotavola. */
const mosseDi = (m, seat) => (seat == null ? [] : m.legal(seat).filter((a) => !a.tavolo && (seat === 0 || !['chiudi', 'avanti'].includes(a.type))));
/** Chiude la domanda: il tavolo se c'è un tempo, il capotavola se si gioca senza fretta. */
const chiudi = (m) => m.act(0, m.legal(0).find((a) => a.type === 'chiudi'));
/** L'insegna accanto al tempo, se è una di quelle che si vedono di rado. */
const insegna = (html) => (html.match(/<p class="qz-numero qz-grido"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '').replace(/<[^>]*>/g, '');
/** I passi della scoperta senza le ripetizioni (la coda li vuole a pezzi): [{ state, ms }]. */
const passi = (f) => f.reduce((out, x) => { const u = out.at(-1); if (u && u.state === x.state) u.ms += x.ms; else out.push({ ...x }); return out; }, []);
const stDi = (m, seat, { legal } = {}) => ({ table: { members: membri(m.seats), options: m.options, game: 'quiz', phase: m.status().over ? 'fine' : 'partita' },
  me: seat == null ? null : { seat, id: `g${seat}`, capo: seat === 0 }, view: m.view(seat), legal: legal ?? mosseDi(m, seat), status: m.status() });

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

test('quiz: la difficoltà: un livello solo, oppure dalle domande facili alle difficili', () => {
  assert.deepEqual(quiz.options.difficolta.values, ['crescente', 'facile', 'media', 'difficile']);
  assert.equal(quiz.options.difficolta.default, 'crescente');
  const conta = (c, l) => DOMANDE.filter((_, i) => CATEGORIA[i] === c && LIVELLO[i] === l).length;
  // la partita più lunga con lo spareggio (23 domande) sta in un argomento e in un livello soli
  for (const c of CATEGORIE) for (const l of [1, 2, 3]) assert.ok(conta(c, l) >= 20 + SPAREGGI, `${c}, livello ${l}: ${conta(c, l)}`);
  for (const categoria of ['tutte', ...CATEGORIE]) for (const domande of [10, 15, 20]) for (const difficolta of quiz.options.difficolta.values){
    const s = createMatch(quiz, { seats: 3, seed: seedOf(domande + 7), options: { categoria, domande, difficolta } }).state();
    const tutte = [...s.domande, ...s.riserva].map((d) => d.id);
    assert.equal(tutte.length, domande + SPAREGGI);
    assert.equal(new Set(tutte).size, tutte.length, 'nessuna ripetuta');
    assert.deepEqual(tutte.map((i) => LIVELLO[i]), tutte.map((_, i) => livelloDi(difficolta, i, domande)));
  }
  assert.deepEqual(Array.from({ length: 10 }, (_, i) => livelloDi('crescente', i, 10)), [1, 1, 1, 2, 2, 2, 2, 3, 3, 3]);
  for (const [nome, l] of [['facile', 1], ['media', 2], ['difficile', 3]]) assert.equal(livelloDi(nome, 0, 10), l);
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
  for (const seat of [1, 2]) assert.deepEqual(m.legal(seat), [{ type: 'avanti' }]);
  assert.deepEqual(m.legal(0), [{ type: 'avanti' }, { type: 'avanti', tavolo: true }], 'la seconda la fa il tavolo da solo');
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
  chiudi(m);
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
      if (m.legal(chi).some((x) => x.type === 'rispondi') && (!s.spareggio || s.spareggio.chi.includes(chi)) && s.risposte.filter((r) => r != null).length < (s.spareggio ? s.spareggio.chi.length : n) - 1){ m.act(chi, { type: 'rispondi', r: (s.q + chi) % 4 }); }
      const ora = m.state();
      for (const seat of [null, ...Array.from({ length: n }, (_, i) => i)]){
        const v = m.view(seat);
        assert.deepEqual(Object.keys(v).sort(), ['categoria', 'domanda', 'giusta', 'guadagni', 'livello', 'numero', 'phase', 'primo', 'punti', 'q', 'risposte', 'risposto', 'scelte', 'seats', 'spareggio', 'tempo', 'tot', 'velocita', ...(seat == null ? [] : ['mia', 'seat'])].sort());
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
        assert.ok(!/"(ordine|domande|riserva)":/.test(testo));   // i campi: le stesse parole possono stare in una domanda
        // nessuna domanda futura, né dello spareggio
        for (const d of [...ora.domande.slice(ora.q + 1), ...ora.riserva]) assert.ok(!testo.includes(JSON.stringify(DOMANDE[d.id][0])), 'una domanda che deve ancora venire');
        // la TV e i telefoni vedono lo stesso, a parte la propria risposta
        if (seat != null){ const { seat: _s, mia: _m, ...comune } = v; assert.deepEqual(comune, m.view(null)); }
      }
      chiudi(m);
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
      if ((s.q + k) % 5 === 4 && manca > 0){ chiudi(m); continue; }
      m.act(manca, chooseMove(m.view(manca), m.legal(manca), { level: ['facile', 'normale', 'bravo'][manca % 3] }));
    }
    const r = m.status().result;
    assert.equal(r.points.length, n);
    const max = Math.max(...r.points);
    assert.ok(max <= domande * VELOCI[0] + SPAREGGI);
    assert.deepEqual(r.winners, max ? r.points.map((_, i) => i).filter((i) => r.points[i] === max) : []);
    assert.equal(r.draw, r.winners.length !== 1);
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
      chiudi(m);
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
  assert.match(h, /Hai risposto <small>Risposte: 1 su 3<\/small>/);
  assert.equal((h.match(/qz-scelta/g) || []).length, 1);
  assert.ok(!/data-act="rispondi/.test(h) && !/qz-giusta|qz-errata/.test(h));
  assert.ok(!/<button class="qz-btn|disabled/.test(h), 'niente pulsanti spenti: le risposte restano da leggere');
  assert.match(ui.table(stDi(m, 0)), /<button type="button" class="qz-tempo qz-tocca" data-act="chiudi" aria-label="Chiudi la domanda">/);
  assert.deepEqual(ui.act(stDi(m, 0), 'chiudi'), { type: 'chiudi' });
  // chi non ha «chiudi» tra le mosse (il tavolo lo lascia al capotavola) non ha il pulsante
  m.act(1, { type: 'rispondi', r: g });
  assert.ok(!/data-act=/.test(ui.table(stDi(m, 1)) + ui.hand(stDi(m, 1))));
  // la TV e gli altri telefoni: solo il segno di chi ha risposto
  const tv = ui.table(stDi(m, null));
  assert.equal((tv.match(/qz-fatto/g) || []).length, 2);
  assert.ok(!/qz-giusta|qz-spenta|qz-quanti|qz-su|qz-giu/.test(tv), 'niente risposta giusta prima della scoperta');
  assert.match(tv, /aria-label="Risposte: 2 su 3"/);
  assert.equal(parole(ui.moment(stDi(m, null))), 'Manca Carla 2 di 3');
  // scoperta
  m.act(2, { type: 'rispondi', r: (g + 2) % 4 });
  h = ui.hand(stDi(m, 1, { legal: [] }));
  assert.match(h, /Risposta giusta/);
  assert.ok(!/data-act=/.test(h + ui.table(stDi(m, 1))), 'la domanda dopo arriva da sola: nessun pulsante');
  h = ui.hand(stDi(m, 0));
  assert.match(h, /Risposta sbagliata/);
  assert.equal((h.match(/class="qz-btn qz-giusta"/g) || []).length, 1);
  assert.equal((h.match(/class="qz-btn qz-errata"/g) || []).length, 1);
  assert.match(ui.table(stDi(m, 0)), /<button type="button" class="qz-tempo qz-prossima qz-tocca" data-act="avanti" aria-label="Avanti: prossima domanda">.*Avanti/);
  assert.deepEqual(ui.act(stDi(m, 0), 'avanti'), { type: 'avanti' });
  const tv2 = ui.table(stDi(m, null));
  assert.equal((tv2.match(/class="qz-r qz-giusta"/g) || []).length, 1);
  assert.equal((tv2.match(/qz-posto qz-su/g) || []).length, 1);
  assert.match(tv2, /aria-label="Classifica"/);
  assert.match(ui.conti(stDi(m, 1)), /aria-label="1 punto"/);
  assert.match(ui.conti(stDi(m, 0)), /aria-label="0 punti"/);
  assert.match(ui.avanza(stDi(m, null))[0], /aria-label="Domanda 1 di 10"/);
  // chi non ha risposto
  m.act(0, { type: 'avanti' }); chiudi(m);
  assert.match(ui.hand(stDi(m, 2)), /Non hai risposto/);
});

test('quiz: la fine con la classifica; dopo l’ultima domanda si annuncia «Classifica»; a zero punti non vince nessuno', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(12), options: VECCHIE });
  while (m.state().q < 9 || m.state().phase === 'domanda'){
    const s = m.state();
    if (s.phase === 'scoperta'){ m.act(0, { type: 'avanti' }); continue; }
    m.act(1, { type: 'rispondi', r: giustaDi(s) });
    chiudi(m);
  }
  assert.match(ui.table(stDi(m, null)), /class="qz-tempo-parola">Classifica</);
  assert.match(ui.table(stDi(m, 0)), /aria-label="Avanti: classifica"/);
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
  assert.deepEqual(p.status().result, { points: [0, 0], winners: [], draw: true });
  assert.match(ui.result(stDi(p, 0)), /^<h2 class="fine-titolo">Nessuno ha fatto punti<\/h2>/, 'senza coppa');
});

// La regia della TV (13-movimento-e-feedback §5): la scoperta in due tempi, chi ha scelto che cosa, la classifica breve,
// il momento a domanda aperta, le etichette rare.
test('quiz: i passi della scoperta: le pedine, le sbagliate che si spengono, mai la giusta; una scelta sola è più corta', () => {
  assert.deepEqual(passiScoperta({ scelte: [2, 0, 2, null, 1], giusta: 2 }).map((x) => [x.passo, x.spente.join('')]),
    [['chiusa', ''], ['scelte', ''], ['spente', '3'], ['spente', '30'], ['spente', '301']]);
  assert.deepEqual(passiScoperta({ scelte: [1, 1], giusta: 3 }).map((x) => x.passo), ['chiusa', 'scelte']);
  assert.deepEqual(passiScoperta({ scelte: [null, null], giusta: 3 }).map((x) => x.passo), ['chiusa']);
  assert.deepEqual(passiScoperta({ scelte: [1, 2, 3], giusta: 3 }, { breve: true }).map((x) => x.passo), ['chiusa', 'scelte']);
  for (let k = 0; k < 256; k++) for (let giusta = 0; giusta < 4; giusta++){
    const x = { scelte: [k & 3, (k >> 2) & 3, (k >> 4) & 3, (k >> 6) & 3], giusta };
    assert.ok(passiScoperta(x).every((p) => !p.spente.includes(giusta)));
    assert.ok(durataScoperta(x) >= 1500 && durataScoperta(x) <= 4800, `${durataScoperta(x)}`);
  }
});

test('quiz: la scoperta sulla TV: le pedine, le sbagliate spente, poi la giusta; niente dice prima il verdetto', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(21) });
  const g = giustaDi(m.state());
  m.act(0, { type: 'rispondi', r: g });
  m.act(1, { type: 'rispondi', r: (g + 1) % 4 });
  const prima = { tv: stDi(m, null), carla: stDi(m, 2) };
  m.act(2, { type: 'rispondi', r: g });
  const dopo = { tv: stDi(m, null), carla: stDi(m, 2) };
  const f = fotogrammi(prima.tv, dopo.tv), p = passi(f);
  assert.equal(f.at(-1).state, dopo.tv, 'l’ultimo fotogramma è lo stato vero');
  assert.deepEqual(p.slice(0, -1).map((x) => x.state.view.passo), ['chiusa', 'scelte', 'spente', 'spente']);
  assert.deepEqual(p.slice(0, -1).map((x) => ui.moment(x.state)), ['Tutti hanno risposto', 'Le vostre risposte', 'La risposta giusta è…', 'La risposta giusta è…']);
  for (const { state } of f.slice(0, -1)){
    const v = state.view, tv = ui.table(state), tel = ui.hand({ ...state, me: { seat: 1 } });
    assert.deepEqual([v.giusta, v.guadagni, v.primo], [null, null, null]);
    assert.deepEqual(v.punti, [0, 0, 0], 'i punti di prima');
    assert.deepEqual(state.legal, []);
    assert.ok(!/qz-giusta|qz-errata|qz-classifica|qz-piu|data-act=|Tocca a te/.test(tv + tel));
    assert.equal(/qz-chi/.test(tv), v.passo !== 'chiusa', 'le pedine dal secondo passo');
    assert.ok(!(v.spente || []).includes(g));
  }
  assert.match(ui.table(dopo.tv), /class="qz-r qz-giusta"/);
  assert.match(ui.moment(dopo.tv), /^La risposta giusta è (la )?<span class="qz-ecco">/);
  // con una TV collegata il telefono non dice il verdetto prima di lei; con meno movimento la TV lo mostra subito
  const conTv = (x) => ({ ...x, table: { ...x.table, tv: 1 } });
  const tel = fotogrammi(conTv(prima.carla), conTv(dopo.carla));
  assert.equal(tel.reduce((n, x) => n + x.ms, 0), f.reduce((n, x) => n + x.ms, 0), 'telefono e TV insieme');
  assert.match(ui.hand(tel[0].state), /Hai risposto <small>Guarda la TV<\/small>/);
  assert.deepEqual(fotogrammi(prima.tv, dopo.tv, false), [{ state: dopo.tv, ms: 0 }]);
  const fermo = passi(fotogrammi(conTv(prima.carla), conTv(dopo.carla), false));
  assert.ok(fermo.length === 2 && fermo[0].state.view.passo === 'chiusa' && fermo[0].ms > 1000, 'il telefono aspetta fermo');
  // un ridisegno, o una domanda che resta aperta: un fotogramma solo
  assert.deepEqual(ui.frames(dopo.tv, dopo.tv), [{ state: dopo.tv, ms: 0 }]);
  assert.deepEqual(ui.frames(prima.tv, prima.tv), [{ state: prima.tv, ms: 0 }]);
  // chiusa prima che rispondano tutti: «Domanda chiusa», o «Tempo scaduto» se il tempo è finito; niente «Tocca a te»
  m.act(0, { type: 'avanti' });
  m.act(1, { type: 'rispondi', r: 0 });
  const aperta = { tv: stDi(m, null), carla: stDi(m, 2) };
  m.act(0, { type: 'chiudi', tavolo: true });
  assert.equal(ui.moment(fotogrammi(aperta.tv, stDi(m, null))[0].state), 'Domanda chiusa');
  aperta.tv.table.orologio = { restano: 0, ms: 20000, chiave: 'domanda 1' };
  assert.equal(ui.moment(fotogrammi(aperta.tv, stDi(m, null))[0].state), 'Tempo scaduto');
  const hc = ui.hand(fotogrammi(aperta.carla, stDi(m, 2))[0].state);
  assert.match(hc, /<span>Domanda chiusa<\/span>/);
  assert.ok(!/Tocca a te|data-act=/.test(hc));
});

test('quiz: la scoperta dura quanto dice al tavolo (`pausa`), anche con il ritmo calmo e con la coda che accorcia', () => {
  for (const ritmo of ['normale', 'calmo']) for (let k = 0; k < 12; k++){
    const m = createMatch(quiz, { seats: 5, seed: seedOf(k + 60) });
    const st = () => { const x = stDi(m, null); x.table.ritmo = ritmo; return x; };
    for (let p = 0; p < 4; p++) m.act(p, { type: 'rispondi', r: (p * k) % 4 });
    assert.equal(quiz.pausa(m.state()), 0, 'a domanda aperta il tavolo non aspetta niente');
    const a = st();
    m.act(4, { type: 'rispondi', r: k % 4 });
    const f = fotogrammi(a, st());
    const visti = f.reduce((n, x, i) => n + attesaDi(x, f.slice(i + 1), ritmo === 'calmo' ? 2 : 1), 0);
    assert.ok(Math.abs(visti - quiz.pausa(m.state())) < 1, `${ritmo}: ${visti} invece di ${quiz.pausa(m.state())}`);
  }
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

test('quiz: alla scoperta le pedine di chi ha scelto ogni risposta (al più PEDINE, poi «+N») e la classifica breve con «+1»', () => {
  const m = createMatch(quiz, { seats: 14, seed: seedOf(24), options: VECCHIE });
  const g = giustaDi(m.state());
  // in 11 sulla giusta, in 2 su un'altra, uno non risponde e il capotavola chiude
  for (let p = 0; p < 11; p++) m.act(p, { type: 'rispondi', r: g });
  m.act(11, { type: 'rispondi', r: (g + 1) % 4 });
  m.act(12, { type: 'rispondi', r: (g + 1) % 4 });
  chiudi(m);
  const tv = ui.table(stDi(m, null));
  const risposte = [...tv.matchAll(/<li class="qz-r[^"]*"[\s\S]*?<\/li>/g)].map(([x]) => x);
  assert.equal(risposte.length, 4);
  const giusta = risposte[g];
  assert.equal((giusta.match(/class="pedina/g) || []).length, PEDINE);
  assert.ok(giusta.includes(`<span class="qz-altri">+${11 - PEDINE}</span>`));
  assert.equal((risposte[(g + 1) % 4].match(/class="pedina/g) || []).length, 2);
  assert.ok(!/qz-altri/.test(risposte[(g + 1) % 4]));
  for (const i of [(g + 2) % 4, (g + 3) % 4]) assert.ok(!/qz-chi/.test(risposte[i]), 'nessuno: niente pedine');
  // la classifica breve: i primi, con il nome scritto e «+1» su chi ha appena preso il punto
  const cl = tv.match(/<ol class="qz-posti qz-classifica" aria-label="Classifica">([\s\S]*?)<\/ol>/)[1];
  assert.equal((cl.match(/<li /g) || []).length, PRIMI);
  assert.equal((cl.match(/class="qz-piu" aria-hidden="true"><span class="anima-una au-salta" data-anima="qz-piu-1-\d+"[^>]*>\+1<\/span>/g) || []).length, PRIMI);
  assert.match(cl, /<span class="qz-nome" aria-hidden="true">Anna<\/span><b class="qz-punti" aria-hidden="true">1<\/b>/);
  assert.ok(!/class="qz-posti" aria-label="Hanno risposto/.test(tv), 'la fila lascia il posto alla classifica');
  // la domanda dopo: la fila torna; chi ha preso il punto prima non ha più «+1»
  m.act(0, { type: 'avanti' });
  for (let p = 0; p < 14; p++) m.act(p, { type: 'rispondi', r: (giustaDi(m.state()) + (p === 13 ? 0 : 1)) % 4 });
  const tv2 = ui.table(stDi(m, null));
  const cl2 = tv2.match(/<ol class="qz-posti qz-classifica"[^>]*>([\s\S]*?)<\/ol>/)[1];
  // in testa chi ha 1 punto; il «+1» solo su chi ha risposto giusto adesso (Ospite 14, che non è fra i primi)
  assert.ok(!/qz-piu/.test(cl2));
});

test('quiz: le insegne «Ultima domanda», «Tutti giusti!», «Nessuno!», «In testa» stanno accanto al tempo, solo quando succedono', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(25) });
  const tv = () => ui.table(stDi(m, null));
  assert.equal(insegna(tv()), '', 'una domanda qualunque: niente');
  for (const p of [0, 1, 2]) m.act(p, { type: 'rispondi', r: giustaDi(m.state()) });
  assert.equal(insegna(tv()), 'Tutti giusti!');
  assert.ok(!/scena-segno/.test(tv()), 'nessuna etichetta che copre la domanda o i nomi');
  // due sbagliano e uno non risponde
  m.act(0, { type: 'avanti' });
  m.act(0, { type: 'rispondi', r: (giustaDi(m.state()) + 1) % 4 });
  m.act(1, { type: 'rispondi', r: (giustaDi(m.state()) + 2) % 4 });
  chiudi(m);
  assert.equal(insegna(tv()), 'Nessuno!');
  // Anna era prima con 3 punti: Carla ne prende 3 e arriva a 4
  m.act(0, { type: 'avanti' });
  m.act(2, { type: 'rispondi', r: giustaDi(m.state()) });
  chiudi(m);
  assert.equal(nuovoPrimo(m.view(null)), 2);
  assert.equal(insegna(tv()), 'In testa: Carla');
  // ancora lei: non è una novità
  m.act(0, { type: 'avanti' });
  m.act(2, { type: 'rispondi', r: giustaDi(m.state()) });
  chiudi(m);
  assert.equal(insegna(tv()), '');
  while (m.state().q < 8 || m.state().phase === 'domanda') { if (m.state().phase === 'scoperta') m.act(0, { type: 'avanti' }); else chiudi(m); }
  assert.match(tv(), /class="qz-tempo-parola">Ultima domanda</, 'si annuncia mentre si aspetta');
  m.act(0, { type: 'avanti' });
  assert.equal(m.view(null).numero, 10);
  assert.equal(insegna(tv()), 'Ultima domanda');
});

test('quiz: file senza marchi, senza parole vietate e senza CSS recente', () => {
  const dir = new URL('../../games/quiz/', import.meta.url);
  const read = (f) => readFileSync(new URL(f, dir), 'utf8');
  for (const f of ['rules.js', 'scoperta.js', 'bot.js', 'ui.js', 'style.css', 'domande.js', 'segni.js']){
    assert.ok(!/trivial|kahoot|soldi|scommess|vincit|\beuro\b/i.test(read(f)), f);
  }
  const css = read('style.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/:has\(|color-mix|@container|@layer|:is\(|:where\(|\binset\b|aspect-ratio|infinite|\bease\b/.test(css), 'niente CSS recente, niente movimenti senza fine');
  for (const [, dentro] of css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})*)/g)) for (const [, prop] of dentro.matchAll(/[{;]\s*([a-z-]+)\s*:/g)) assert.match(prop, /^(transform|opacity|visibility)$/);
  assert.ok(!/&\s*[.:{>]/.test(css), 'niente nesting');
  for (const [, t] of css.matchAll(/(?:transition|animation):[^;]*?\b(\d+m?s)/g)) assert.fail(`durata scritta a mano: ${t}`);
  for (const [, sel] of css.replace(/@keyframes [\w-]+ \{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '').matchAll(/(?:^|})\s*([^{}@]+)\{/g)){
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
    if (m.state().phase === 'domanda') chiudi(m);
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
  assert.throws(() => createMatch(quiz, { seats: 2, seed: seedOf(1), options: { categoria: 'astrologia' } }), RuleError);
});

test('quiz: le domande a riposo non escono mai; RIPOSO e ALTROVE non si pestano', () => {
  const spostate = [...RIPOSO, ...Object.values(ALTROVE).flat()];
  assert.equal(new Set(spostate).size, spostate.length);
  for (const i of spostate) assert.ok(DOMANDE[i], String(i));
  // i numeri sono quelli giusti: una domanda presa da ogni gruppo
  assert.equal(CATEGORIA[DOMANDE.findIndex(([t]) => t === 'In che giorno si festeggia il Natale?')], null);
  assert.equal(CATEGORIA[DOMANDE.findIndex(([t]) => t === 'Chi ha scritto «Canto di Natale»?')], 'libri');
  const riposo = new Set(CATEGORIA.flatMap((c, i) => (c == null ? [i] : [])));
  assert.ok(riposo.size >= 50);
  for (let k = 0; k < 60; k++){
    const s = createMatch(quiz, { seats: 2, seed: seedOf(k + 1500), options: { categoria: k % 2 ? 'feste' : 'tutte', domande: 20 } }).state();
    for (const d of [...s.domande, ...s.riserva]) assert.ok(!riposo.has(d.id), DOMANDE[d.id][0]);
  }
  // una partita salvata con una domanda a riposo si vede lo stesso, senza argomento
  const s = createMatch(quiz, { seats: 2, seed: seedOf(1) }).state();
  s.domande[0].id = [...riposo][0];
  assert.equal(quiz.view(s, 0).categoria, null);
});

test('quiz: con gli argomenti misti c’è una domanda per argomento prima di ricominciare, e mai le feste', () => {
  for (let k = 0; k < 40; k++){
    const s = createMatch(quiz, { seats: 2, seed: seedOf(k + 1600), options: { domande: 20 } }).state();
    const args = [...s.domande, ...s.riserva].map((d) => CATEGORIA[d.id]);
    assert.ok(!args.includes('feste'));
    assert.equal(new Set(args.slice(0, MISTI.length)).size, MISTI.length);
    for (let i = 1; i < args.length; i++) assert.notEqual(args[i], args[i - 1], 'mai due di fila dello stesso argomento');
    assert.equal(new Set([...s.domande, ...s.riserva].map((d) => d.id)).size, 23);
  }
});

test('quiz: un tavolo rimasto aperto con un argomento di prima comincia lo stesso', () => {
  for (const c of ['storie', 'casa']){
    const s = createMatch(quiz, { seats: 2, seed: seedOf(3), options: { categoria: c } }).state();
    assert.equal(s.options.categoria, 'feste');
    for (const d of s.domande) assert.equal(CATEGORIA[d.id], 'feste');
  }
});

test('quiz: la domanda dice il suo argomento, prima e dopo la scoperta, sul telefono e sulla TV', () => {
  const m = createMatch(quiz, { seats: 2, seed: seedOf(8), options: { categoria: 'scienza' } });
  const vede = (seat) => /class="qz-argomento"[^>]*>.*?<span>Scienza e natura<\/span>/.test(ui.table(stDi(m, seat)));
  assert.ok(vede(0) && vede(null));
  m.act(0, { type: 'rispondi', r: 0 }); m.act(1, { type: 'rispondi', r: 1 });
  assert.equal(m.state().phase, 'scoperta');
  assert.ok(vede(0) && vede(null));
  assert.deepEqual([...SEGNI].sort(), [...quiz.options.categoria.values].sort(), 'un disegno per ogni argomento');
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
  assert.ok(!/qz-rapido/.test(ui.table(stDi(n, null))));
  assert.match(ui.hand(stDi(n, 2)), /qz-esito-piu">\+1</);
});

test('quiz: il computer «pensa» qualche secondo prima di rispondere, sempre uguale per la stessa partita', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(32) });
  const a = quiz.pensa(m.state());
  assert.ok(a >= 3500 && a <= 7000, `prima risposta: ${a}`);
  assert.equal(quiz.pensa(m.state()), a);
  m.act(0, { type: 'rispondi', r: 0 });
  const b = quiz.pensa(m.state());
  assert.ok(b >= 1000 && b <= 2500, `dopo la prima: ${b}`);
  chiudi(m);
  assert.equal(quiz.pensa(m.state()), 0, 'a domanda chiusa niente');
});

test('quiz: spareggio fra i primi pari; contano solo loro, vince chi indovina per primo; gli altri rispondono per gioco', () => {
  // Anna e Bruno sempre giusti, Carla mai: pari in testa
  const m = createMatch(quiz, { seats: 3, seed: seedOf(33), options: { velocita: 'no' } });
  finoAllUltima(m, () => [0, 1]);
  assert.deepEqual(m.state().punti, [10, 10, 0]);
  assert.match(ui.table(stDi(m, null)), /class="qz-tempo-parola">Spareggio</);
  m.act(0, { type: 'avanti' });
  const s = m.state();
  assert.equal(s.phase, 'domanda');
  assert.deepEqual(s.spareggio, { chi: [0, 1], n: 1, vince: null });
  assert.equal(m.legal(2).length, 4, 'Carla può rispondere anche lei');
  const v = m.view(null);
  assert.equal(v.numero, 10); assert.equal(v.q, 11);
  assert.match(ui.avanza(stDi(m, null))[0], /Spareggio/);
  assert.equal(insegna(ui.table(stDi(m, null))), 'Spareggio');
  assert.equal(ui.moment(stDi(m, null)), 'Contano le risposte di Anna e Bruno');
  assert.match(ui.hand(stDi(m, 2)), /Spareggio tra Anna e Bruno <small>Rispondi per gioco<\/small>/);
  assert.equal((ui.table(stDi(m, null)).match(/class="qz-posto/g) || []).length, 2, 'solo i posti dei pari');
  // Bruno sbaglia per primo, Anna indovina: vince Anna, con un punto in più
  const g = giustaDi(s);
  m.act(2, { type: 'rispondi', r: g });   // Carla indovina per prima, per gioco: non vince e non prende punti
  assert.deepEqual(m.state().ordine, []);
  assert.match(ui.table(stDi(m, null)), /aria-label="Risposte: 0 su 2"/, 'nessuno la aspetta');
  m.act(1, { type: 'rispondi', r: (g + 1) % 4 });
  m.act(0, { type: 'rispondi', r: g });
  assert.equal(m.state().phase, 'scoperta', 'hanno risposto i due pari');
  assert.equal(m.state().spareggio.vince, 0);
  assert.equal(insegna(ui.table(stDi(m, null))), 'Vince Anna');
  assert.equal(m.view(null).primo, 0);
  assert.match(ui.table(stDi(m, null)), /class="qz-tempo-parola">Classifica</);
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
    chiudi(m);
    assert.equal(insegna(ui.table(stDi(m, null))), 'Nessuno!');
    assert.ok(ui.table(stDi(m, null)).includes(`qz-tempo-parola">${k < SPAREGGI ? 'Un’altra domanda' : 'Classifica'}<`));
    m.act(0, { type: 'avanti' });
  }
  const r = m.status().result;
  assert.equal(r.draw, true);
  assert.deepEqual(r.winners, [0, 1]);
  // spento
  const n = createMatch(quiz, { seats: 2, seed: seedOf(35), options: { spareggio: 'no', velocita: 'no' } });
  assert.deepEqual(n.state().riserva, []);
  finoAllUltima(n, () => [0, 1]);
  assert.match(ui.table(stDi(n, null)), /class="qz-tempo-parola">Classifica</);
  n.act(0, { type: 'avanti' });
  assert.equal(n.status().result.draw, true);
});

// ---- dal 22/12/2026: il tempo lo tiene il tavolo ----

test('quiz: con un tempo la domanda la chiude solo il tavolo; dopo la scoperta si va avanti da soli, anche senza fretta', () => {
  assert.deepEqual(quiz.options.tempo.values, TEMPI);
  assert.equal(quiz.options.tempo.default, 20);
  for (const tempo of TEMPI){
    const m = createMatch(quiz, { seats: 3, seed: seedOf(36), options: { tempo } });
    const a = quiz.automatica(m.state());
    if (tempo){
      assert.deepEqual(a, { seat: 0, action: { type: 'chiudi', tavolo: true }, ms: tempo * 1000, chiave: 'domanda 0', fisso: true, conPersone: true });
      for (const p of [0, 1, 2]) assert.ok(!m.legal(p).some((x) => x.type === 'chiudi' && !x.tavolo), 'nessuna persona chiude la domanda');
      assert.ok(m.legal(0).some((x) => x.type === 'chiudi' && x.tavolo), 'la mossa del tavolo è valida');
    } else assert.equal(a, null, 'senza fretta aspetta le risposte');
    m.act(1, { type: 'rispondi', r: 0 });
    assert.deepEqual(quiz.automatica(m.state()), a, 'chi risponde non sposta il tempo');
    m.act(0, tempo ? a.action : { type: 'chiudi' });
    assert.throws(() => m.act(2, { type: 'rispondi', r: 1 }), /chiusa/, 'una risposta arrivata tardi non entra');
    assert.deepEqual(quiz.automatica(m.state()), { seat: 0, action: { type: 'avanti', tavolo: true }, ms: LETTURA, chiave: 'scoperta 0', fisso: true, conPersone: true });
    m.act(0, { type: 'avanti', tavolo: true });
    assert.equal(m.state().q, 1);
    if (tempo) assert.equal(quiz.automatica(m.state()).chiave, 'domanda 1');
  }
});

test('quiz: il tempo sullo schermo: scende, diventa rosso, poi conta la domanda dopo; il capotavola lo tocca per andare avanti', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(36) });
  const con = (seat, restano) => { const x = stDi(m, seat), a = quiz.automatica(m.state()); x.table.orologio = { restano, ms: a.ms, chiave: a.chiave }; return segnaArrivo(x); };
  assert.match(ui.table(con(null, 12000)), /<div class="qz-tempo" data-orologio="\d+" data-poco="5" data-evita role="timer" aria-label="Secondi per rispondere">.*data-orologio-n>12<\/span><\/div>/);
  assert.match(ui.table(con(null, 4000)), /class="qz-tempo poco"/);
  assert.match(ui.hand(con(1, 12000)), /<div class="qz-mano" data-orologio="\d+">/);
  const tardi = ui.hand(con(1, 0));
  assert.match(tardi, /Tempo scaduto/);
  assert.ok(!/data-act=/.test(tardi), 'finito il tempo non si tocca più niente');
  m.act(0, { type: 'chiudi', tavolo: true });
  assert.match(ui.table(con(null, 5000)), /class="qz-tempo qz-prossima" data-orologio="\d+" data-poco="0".*Prossima domanda<\/span><span class="qz-tempo-n" data-orologio-n>5</);
  assert.match(ui.table(con(0, 5000)), /<button type="button" class="qz-tempo qz-prossima qz-tocca" data-act="avanti"/);
  assert.ok(!/data-act=/.test(ui.table(con(1, 5000))));
  const z = createMatch(quiz, { seats: 3, seed: seedOf(36), options: { tempo: 0 } });
  assert.match(ui.table(stDi(z, null)), /Nessun limite di tempo/);
  assert.ok(!/data-orologio=/.test(ui.table(stDi(z, null)) + ui.hand(stDi(z, 1))));
});

const chiave = (n) => `chiave-segreta-numero-${n}`.padEnd(24, 'x');
/** Un tavolo vero (table.js) con il quiz cominciato: { table, atts, o(now) }. */
async function tavolo({ persone = 1, bots = 0, ritmo = null, options = {} } = {}){
  const games = { quiz: { nome: 'Quiz', rules: quiz, bot: chooseMove } };
  const table = createTable('ABCDE', 1000), atts = [], o = { games, now: 1000 };
  for (let i = 0; i < persone; i++){
    const att = { role: 'p' };
    assert.ok((await handle(table, att, { t: 'ciao', name: NOMI[i], key: chiave(i) }, o)).ok);
    atts.push(att);
  }
  assert.ok((await handle(table, atts[0], { t: 'gioco', game: 'quiz', options }, o)).ok);
  for (let k = 0; k < bots; k++) assert.ok((await handle(table, atts[0], { t: 'bot', level: 'normale' }, o)).ok);
  if (ritmo) assert.ok((await handle(table, atts[0], { t: 'ritmo', ritmo }, o)).ok);
  const online = new Set(atts.map((a) => a.id));
  await handle(table, atts[0], { t: 'via' }, { games, now: 1000, online });
  for (const [i, att] of atts.entries()) await handle(table, att, { t: 'numero', impronta: table.mescola?.impronta, numero: String(i + 1).repeat(32) }, { games, now: 1000, online });
  assert.equal(table.phase, 'partita');
  presence(table, online, 1000);
  return { table, atts, online, o: (now) => ({ games, now, online }) };
}

test('quiz al tavolo: la partita arriva alla fine anche se nessuno tocca niente', async () => {
  const { table, o } = await tavolo({ persone: 2, options: { tempo: 10, spareggio: 'no' } });
  let now = 1000, passi = 0;
  while (table.phase === 'partita'){
    assert.ok(++passi < 200, 'il quiz si è fermato');
    now = Math.max(now, wakeAt(table, now) ?? now + 1000);
    tick(table, o(now));
  }
  assert.ok(now - 1000 < 10 * (10000 + LETTURA + 5000) + 5000, `${Math.round(now / 1000)} secondi`);
  assert.deepEqual(quiz.status(table.match.state).result.winners, [], 'nessuno ha risposto: non vince nessuno');
});

test('quiz al tavolo: il capotavola va avanti prima, gli altri no; con i telefoni scollegati il quiz aspetta', async () => {
  const { table, atts, o } = await tavolo({ persone: 2, options: { tempo: 20 } });
  const g = () => giustaDi(table.match.state);
  for (const att of atts) assert.ok(!stateFor(table, att, o(1100)).legal.some((a) => a.type === 'chiudi'), 'nessuno chiude');
  assert.ok((await handle(table, atts[1], { t: 'mossa', action: { type: 'rispondi', r: g() } }, o(3000))).ok);
  assert.equal(table.auto.at, 21000);
  assert.ok((await handle(table, atts[0], { t: 'mossa', action: { type: 'rispondi', r: g() } }, o(4000))).ok);
  assert.equal(table.match.state.phase, 'scoperta');
  // i secondi per la domanda dopo si contano da quando è finita la scoperta sulla TV
  assert.equal(table.auto.at, 4000 + quiz.pausa(table.match.state) + LETTURA);
  assert.deepEqual(stateFor(table, atts[0], o(5000)).legal, [{ type: 'avanti' }], 'il capotavola tiene il suo «Avanti»');
  assert.deepEqual(stateFor(table, atts[1], o(5000)).legal, []);
  assert.ok((await handle(table, atts[0], { t: 'mossa', action: { type: 'avanti' } }, o(6000))).ok);
  assert.equal(table.match.state.q, 1);
  assert.equal(table.auto.at, 26000, 'la domanda nuova ha il suo tempo intero');
  presence(table, new Set(), 10000);
  tick(table, { ...o(26000), online: new Set() });
  assert.equal(table.match.state.phase, 'domanda', 'nessuno è collegato: si aspetta');
});

test('quiz: i computer rispondono in ordine diverso a ogni domanda, sempre uguale per la stessa partita', () => {
  const primo = (m) => { return 1 + quiz.giroComputer(m.state()) % (m.seats - 1); };   // i posti da 1 in su sono i computer
  const conta = [0, 0, 0, 0, 0];
  for (let k = 0; k < 400; k++){
    const m = createMatch(quiz, { seats: 5, seed: seedOf(k + 3000) }), uguale = createMatch(quiz, { seats: 5, seed: seedOf(k + 3000) });
    const visti = new Set();
    for (let q = 0; q < 10; q++){
      assert.equal(quiz.giroComputer(m.state()), quiz.giroComputer(uguale.state()));
      const p = primo(m); conta[p]++; visti.add(p);
      for (const x of [m, uguale]){ chiudi(x); if (q < 9) x.act(0, { type: 'avanti' }); }
    }
    assert.ok(visti.size > 1, 'non sempre lo stesso');
  }
  for (const c of conta.slice(1)) assert.ok(c / 4000 > .22 && c / 4000 < .28, `chi risponde per primo: ${conta}`);
});

test('quiz: con bravura uguale vince ogni computer più o meno lo stesso numero di volte', async () => {
  const vinte = [0, 0, 0, 0, 0];
  let tot = 0;
  for (let k = 0; k < 400; k++){
    const m = createMatch(quiz, { seats: 5, seed: seedOf(k + 5000), options: { tempo: 0 } });
    while (!m.status().over){
      if (m.state().phase === 'scoperta'){ m.act(0, { type: 'avanti' }); continue; }
      const giro = quiz.giroComputer(m.state());
      const pronti = [1, 2, 3, 4].filter((i) => m.legal(i).some((a) => a.type === 'rispondi')), p = pronti[giro % pronti.length];
      if (p) m.act(p, chooseMove(m.view(p), m.legal(p))); else chiudi(m);
    }
    const w = m.status().result.winners;
    if (w.length === 1){ vinte[w[0]]++; tot++; }
  }
  for (const v of vinte.slice(1)) assert.ok(v / tot > .18 && v / tot < .32, `vittorie: ${vinte}`);
});

test('quiz al tavolo: i computer rispondono tutti prima che il tempo finisca', async () => {
  for (const { tempo, bots, ritmo } of [{ tempo: 10, bots: 7 }, { tempo: 20, bots: 7 }, { tempo: 30, bots: 5 }, { tempo: 20, bots: 5, ritmo: 'calmo' }, { tempo: 10, bots: 2, ritmo: 'calmo' }]){
    const { table, o } = await tavolo({ bots, ritmo, options: { tempo } });
    for (let q = 0; q < 6; q++){
      const via = table.auto.at - tempo * 1000;
      while (table.botAt && table.botAt < table.auto.at && table.match.state.phase === 'domanda' && table.match.state.risposte.some((r, i) => i && r == null)) tick(table, o(table.botAt));
      assert.ok(table.match.state.risposte.slice(1).every((r) => r != null), `${tempo} s, ${bots} computer, ${ritmo || 'normale'}: domanda ${q + 1} cominciata a ${via}`);
      tick(table, o(table.auto.at));
      assert.equal(table.match.state.phase, 'scoperta');
      tick(table, o(table.auto.at));
    }
  }
});

test('quiz: una partita salvata prima del 22/12 riparte; niente campi nuovi nello stato', () => {
  const m = createMatch(quiz, { seats: 3, seed: seedOf(40) });
  m.act(1, { type: 'rispondi', r: 2 });
  const s = JSON.parse(JSON.stringify(m.state()));
  assert.deepEqual(Object.keys(s).sort(), ['domande', 'fase', 'guadagni', 'n', 'options', 'ordine', 'phase', 'punti', 'q', 'riserva', 'risposte', 'spareggio', 'tot'].filter((x) => x !== 'fase').sort(), 'nessun campo nuovo nello stato');
  delete s.options.tempo;
  assert.equal(quiz.automatica(s), null, 'senza l’opzione del tempo: senza fretta');
  assert.ok(quiz.pensa(s) > 0 && quiz.giroComputer(s) >= 0);
});
