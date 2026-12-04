// Prove del guscio della partita (apps/hub/src/partita.js, tv.js): le zone del §6.1 in ogni gioco, la fine con il
// piede fisso, la TV senza mani. Si gioca ogni gioco con mosse valide a caso fino a metà e fino alla fine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../../games/index.js';
import { createMatch, resolveOptions } from '../../packages/engine/src/match.js';

const { phoneGameHTML, finePiede } = await import('../../apps/hub/src/partita.js');
const { tvScreen } = await import('../../apps/hub/src/tv.js');
const UI = {};
for (const id of Object.keys(GAMES)) UI[id] = (await import(`../../games/${id}/ui.js`)).default;
const UI_ESC = await import('../../apps/hub/src/cards.js');

const NAMES = ['Anna', 'Bruno', 'Carla', 'Dario', 'Elena', 'Franco'];
const SEATS = { briscola: 2, scopa: 2, scopone: 4, rubamazzo: 2, tressette: 2, 'sette-e-mezzo': 3, cucu: 3, 'mercante-in-rete': 3, 'scala-40': 2, burraco: 4, tombola: 2 };
const OPTS = { tressette: { punti: 21 }, 'scala-40': { uscita: 'una mano sola' }, burraco: { punti: 0 }, 'sette-e-mezzo': { monete: 10 }, 'mercante-in-rete': { monete: 30 }, tombola: { cartelle: 1 } };
const rng = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

/** Lo stato come lo manda il tavolo (stateFor) a chi siede al posto seat (null: la TV). */
function stateFor(id, m, seat, phase){
  const n = SEATS[id];
  const members = Array.from({ length: n }, (_, i) => ({ id: `g${i}`, name: NAMES[i], bot: null, capo: i === 0, on: true, seat: i }));
  return { t: 'stato', table: { code: 'ABCDE', phase, game: id, options: m.options, members },
    me: seat == null ? null : { id: `g${seat}`, name: NAMES[seat], capo: seat === 0, seat },
    view: m.view(seat), legal: seat == null ? [] : m.legal(seat), status: m.status() };
}
function play(id, { until = () => false, max = 20000 } = {}){
  const g = GAMES[id], n = SEATS[id];
  const m = createMatch(g.rules, { seats: n, options: resolveOptions(g.rules, OPTS[id] || {}) });
  const rnd = rng(17);
  for (let k = 0; k < max && !m.status().over && !until(m, k); k++){
    const who = Array.from({ length: n }, (_, s) => s).filter((s) => m.legal(s).length);
    if (!who.length) break;
    const s = who[Math.floor(rnd() * who.length)], legal = m.legal(s);
    m.act(s, legal[Math.floor(rnd() * legal.length)]);
  }
  return m;
}

for (const id of Object.keys(SEATS)){
  test(`${id}: il guscio della partita ha barra, tavolo e cassetto`, () => {
    const m = play(id, { until: (mm, k) => k > 12 && mm.legal(0).length > 0 });
    const html = phoneGameHTML({ code: 'ABCDE' }, stateFor(id, m, 0, 'partita'), UI[id], null);
    assert.match(html, /<header class="tel-barra">\s*<button class="tel-menu" type="button" data-act="menu-tavolo"/);
    // la barra ha solo «⋯» e il nome con il codice: «Come giocate» si sceglie prima, in partita niente pulsante TV
    assert.match(html, /<span class="tel-gioco">[^<]+<small>Tavolo ABCDE<\/small><\/span>\s*<\/header>/);
    assert.doesNotMatch(html, /tel-tv|data-act="(cast|ferma-tv)"/);
    assert.match(html, /<section class="tel-tavolo"/);
    assert.match(html, /<section class="tel-mano cassetto"/);
  });

  test(`${id}: un solo momento con aria-live in ogni momento della partita, mai «a lui» né «a» davanti a vocale`, () => {
    const seen = new Set();
    play(id, { max: 4000, until: (mm, k) => {
      if (k % 3) return false;
      for (const seat of [0, 1]){
        const st = stateFor(id, mm, seat, mm.status().over ? 'fine' : 'partita');
        if (st.table.phase === 'fine') return true;
        const html = phoneGameHTML({ code: 'ABCDE' }, st, UI[id], null);
        assert.equal((html.match(/class="momento[ "]/g) || []).length, 1, `un .momento: ${html.match(/class="momento[^>]*>.{0,60}/g)}`);
        assert.equal((html.match(/aria-live=/g) || []).length, 1, 'una sola zona aria-live sul telefono');
        assert.doesNotMatch(html, /role="status"|mano-avviso/);
        const testo = html.match(/class="momento[^"]*" aria-live="polite"><span>(.*?)<\/span><\/p>/s)?.[1].replace(/<[^>]+>/g, ' ') || '';
        seen.add(testo.split(' ')[0]);
        assert.doesNotMatch(testo, /a lui|a lei|\ba [AEIOUÈ]/, testo);
        assert.doesNotMatch(html, /tocca a (lui|lei)|tocca al mazziere/i, 'niente «tocca a» nei posti');
      }
      const tv = tvScreen({ code: 'ABCDE' }, stateFor(id, mm, null, 'partita'), UI[id]).html;
      assert.ok((tv.match(/aria-live=/g) || []).length <= 1, 'al massimo una zona aria-live sulla TV');
      assert.doesNotMatch(tv, /\ba [AEIOUÈ]|a lui/);
      return false;
    } });
    assert.ok(seen.size > 0);
  });

  test(`${id}: la fine ha il pannello che scorre e il piede con le due azioni giuste`, () => {
    const m = play(id);
    assert.ok(m.status().over, 'la partita finisce');
    const capo = phoneGameHTML({ code: 'ABCDE' }, stateFor(id, m, 0, 'fine'), UI[id], null);
    assert.match(capo, /<div class="tel-fine-corpo fine">/);
    assert.match(capo, /<div class="tel-fine-piede"><button class="btn" type="button" data-act="ancora">Un’altra partita<\/button><button class="btn chiaro" type="button" data-act="salotto">Cambia gioco o regole<\/button><\/div>/);
    const ospite = phoneGameHTML({ code: 'ABCDE' }, stateFor(id, m, 1, 'fine'), UI[id], null);
    assert.match(ospite, /data-act="regole">Regole<\/button><button class="btn chiaro" type="button" data-act="esci">Lascia il tavolo<\/button>/);
    assert.doesNotMatch(ospite, /data-act="ancora"/);
  });

  test(`${id}: chi arriva senza posto (seat null, legal vuoto) vede il tavolo e la fine, nessuna mano`, () => {
    const senzaPosto = (m, phase) => ({ ...stateFor(id, m, null, phase), me: { id: 'g9', name: 'Zoe', capo: false, seat: null }, legal: [] });
    const m = play(id, { until: (mm, k) => k > 12 });
    const html = phoneGameHTML({ code: 'ABCDE' }, senzaPosto(m, 'partita'), UI[id], null);
    assert.match(html, /<section class="tel-tavolo"/);
    assert.doesNotMatch(html, /data-play=/, 'nessuna carta da toccare');
    assert.match(html, /class="momento"[^>]*>.*Guardi la partita/);
    const end = play(id);
    const fin = phoneGameHTML({ code: 'ABCDE' }, senzaPosto(end, 'fine'), UI[id], null);
    assert.match(fin, /data-act="regole">Regole<\/button><button class="btn chiaro" type="button" data-act="esci">Lascia il tavolo/);
    assert.match(fin, /Ti siedi alla prossima partita/);
  });

  test(`${id}: la TV disegna il tavolo e la fine, mai una mano`, () => {
    const m = play(id, { until: (mm, k) => k > 12 });
    const st = stateFor(id, m, null, 'partita');
    const { html } = tvScreen({ code: 'ABCDE' }, st, UI[id]);
    assert.match(html, /<main class="tv-tavolo">/);
    assert.doesNotMatch(html, /tel-mano|data-play=/);
    const end = play(id);
    const fin = tvScreen({ code: 'ABCDE' }, stateFor(id, end, null, 'fine'), UI[id]).html;
    assert.match(fin, /class="tv-fine"/);
    assert.match(fin, /Il capotavola può ridare le carte dal telefono\./);
  });
}

// view.vincolo (PL-C, C8): perché qualcosa è fermo lo scrivono le regole; il momento lo mostra senza riscriverlo.
for (const id of ['tressette', 'scala-40', 'burraco']){
  test(`${id}: il momento mostra view.vincolo a chi è di turno, e solo a lui`, () => {
    const { esc } = UI_ESC;
    let visti = 0;
    play(id, { max: 4000, until: (mm) => {
      for (let seat = 0; seat < SEATS[id]; seat++){
        const st = stateFor(id, mm, seat, 'partita');
        const v = st.view.vincolo;
        if (!v) continue;
        assert.ok(st.legal.length > 0, 'il vincolo c\'è solo nel proprio turno');
        const h = UI[id].hand(st, null);
        // Tressette: «Prima accusa, poi gioca» viene prima (le accuse si fanno giocando la prima carta)
        if (id === 'tressette' && st.legal.some((a) => a.type === 'accusa')) continue;
        assert.ok(h.includes(esc(v)), `${seat}: «${v}» nel momento`);
        visti++;
        if (id === 'tressette'){
          // il tocco su una carta ferma la alza e il momento ripete il vincolo
          const ferma = st.view.hand.find((c) => !st.legal.some((a) => a.card === c));
          assert.ok(ferma, 'con il vincolo c\'è almeno una carta ferma');
          assert.deepEqual(UI[id].tap(st, ferma, null), { sel: ferma });
          assert.ok(UI[id].hand(st, ferma).includes(esc(v)));
        }
      }
      return false;
    } });
    assert.ok(visti > 0, 'almeno un vincolo visto in partita');
  });
}

test('striscia del contesto: il posto è sopra il momento, vuoto se nessuno la passa', () => {
  const m = play('briscola', { until: (mm, k) => k > 4 && mm.legal(0).length > 0 });
  const st = stateFor('briscola', m, 0, 'partita');
  const vuota = phoneGameHTML({ code: 'ABCDE' }, st, UI.briscola, null);
  assert.doesNotMatch(vuota, /tel-striscia/);
  const s = '<p class="tel-striscia">La TV si è scollegata<button class="btn-testo" type="button">Ricollega</button></p>';
  const html = phoneGameHTML({ code: 'ABCDE' }, st, UI.briscola, null, { striscia: s });
  assert.ok(html.indexOf('tel-striscia') < html.indexOf('class="momento'), 'la striscia sta sopra il momento');
  assert.ok(html.indexOf('tel-mano cassetto') < html.indexOf('tel-striscia'), 'dentro il cassetto');
  assert.equal((html.match(/aria-live=/g) || []).length, 1, 'resta una sola zona aria-live');
});

test('piede della fine: capotavola e ospite', () => {
  assert.match(finePiede({ me: { capo: true } }), /data-act="ancora".*data-act="salotto"/);
  assert.match(finePiede({ me: { capo: false } }), /data-act="regole".*data-act="esci"/);
});
