// Gesti sulle carte nei giochi (docs/gaming-hub/redesign/10-gesti-sulle-carte.md §3-§4). Su partite intere (seme fisso,
// mosse a caso), in ogni stato e per ogni giocatore, con le viste vere del tavolo:
// - ogni mossa con una carta di st.legal si fa con un gesto: la carta (ferma o alzata da un tocco) lasciata su un punto
//   d'arrivo acceso e disegnato (data-drop in table() o hand()), anche quando serve ancora una scelta ({ sel });
// - e con i soli tocchi (carta, carta di nuovo, punto d'arrivo acceso), sia con «Un tocco» sia con «Due tocchi»;
// - ogni punto d'arrivo dà solo mosse di st.legal; fuori dal proprio turno non si accende niente.
// Il comportamento nella pagina (il dito, la copia in volo, il lancio) lo provano tools/e2e/hub-gesti.mjs e, sui giochi
// veri, tools/e2e/hub-gesti-giochi.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch } from '../../packages/engine/src/match.js';
import { GAMES } from '../../games/index.js';
import { carteDi, conGesti, TAVOLO } from '../../apps/hub/src/gesti.js';
import briscola from '../../games/briscola/ui.js';
import tressette from '../../games/tressette/ui.js';
import rubamazzo from '../../games/rubamazzo/ui.js';
import scopa from '../../games/scopa/ui.js';
import scopone from '../../games/scopone/ui.js';

const SEME = '0123456789abcdef0123456789abcdef';
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario'];

/** Una mossa come chiave, con i campi in ordine (le mosse di lascia e di st.legal sono gli stessi oggetti, ma non sempre). */
const chiave = (a) => JSON.stringify(a, Object.keys(a).sort());
/** Le chiavi data-drop disegnate sul telefono con la scelta sel (il tavolo riceve sel come in partita.js). */
const disegnati = (ui, st, sel) => new Set([...(ui.table(st, sel) + ui.hand(st, sel)).matchAll(/data-drop="([^"]*)"/g)].map((m) => m[1]));
const alzate = (ui, sel) => carteDi(ui.alzate ? ui.alzate(sel) : sel);

/** «Un tocco» o «Due tocchi» (frasi.js, conferma(): nel browser senza chiave vale «Un tocco», in node «Due tocchi»). */
function conConferma(modo, f){
  const g = globalThis, prima = g.window;
  if (modo === 'uno') g.window = { localStorage: { getItem: () => null } }; else delete g.window;
  try { return f(); } finally { if (prima === undefined) delete g.window; else g.window = prima; }
}

/**
 * Le mosse fatte trascinando: la carta ferma, o alzata da un tocco, lasciata sui punti d'arrivo accesi e disegnati;
 * se serve ancora una scelta ({ sel }, per esempio il gruppo della Scopa) la carta si trascina di nuovo. tocco: false,
 * solo dalla carta ferma (senza un tocco prima).
 */
function conGesto(ui, st, { tocco = true } = {}){
  const out = new Map();
  const dalla = (sel, carte, passi) => {
    const dis = disegnati(ui, st, sel);
    for (const k of ui.bersagli(st, carte)){
      if (!dis.has(k)) continue;
      const res = ui.lascia(st, carte, k, sel);
      if (res?.action) out.set(chiave(res.action), res.action);
      else if (res?.sel != null && passi < 3) dalla(res.sel, alzate(ui, res.sel), passi + 1);
    }
  };
  for (const c of st.view.hand || []){
    dalla(null, [c], 0);
    if (!tocco) continue;
    const t = ui.tap(st, c, null);
    if (t?.sel != null && !t.action) dalla(t.sel, alzate(ui, t.sel), 0);
  }
  return out;
}

/** Le mosse fatte solo toccando: la carta, di nuovo la carta, un punto d'arrivo acceso e disegnato. */
function conTocchi(ui, st){
  const out = new Map();
  const segui = (res, passi) => {
    if (!res) return;
    if (res.action){ out.set(chiave(res.action), res.action); return; }
    if (res.sel == null || passi > 3) return;
    const carte = alzate(ui, res.sel);
    const dis = disegnati(ui, st, res.sel);
    for (const k of ui.bersagli(st, carte)) if (dis.has(k)) segui(ui.lascia(st, carte, k, res.sel), passi + 1);
    for (const c of carte) segui(ui.tap(st, c, res.sel), passi + 1);
  };
  for (const c of st.view.hand || []) segui(ui.tap(st, c, null), 0);
  return out;
}

/** Un numero a caso dal seme (mulberry32), per scegliere le mosse. */
const caso = (seme) => () => { seme |= 0; seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/**
 * Gioca una partita intera e in ogni stato controlla i gesti di ogni posto. → quanti stati e quante mosse provate.
 * Con sorgenti false: ogni mossa deve essere raggiungibile anche trascinando la carta ferma (senza tocco prima).
 */
function partita(id, ui, { seats, options = {}, seme = 1, ferme = true } = {}){
  const m = createMatch(GAMES[id].rules, { seats, options, seed: SEME });
  const rnd = caso(seme);
  const members = NOMI.slice(0, seats).map((name, seat) => ({ id: `g${seat}`, name, seat }));
  let stati = 0, mosse = 0;
  for (let giro = 0; giro < 5000 && !m.status().over; giro++){
    let chi = null;
    for (let seat = 0; seat < seats; seat++){
      const legal = m.legal(seat);
      const st = { table: { phase: 'partita', game: id, members }, me: { seat }, view: m.view(seat), legal, status: m.status() };
      const carte = legal.filter((a) => a.card != null);
      const dove = `${id} in ${seats}, mossa ${giro}, posto ${seat}`;
      if (!carte.length){
        // fuori turno (o mosse senza carte): nessuna carta si accende
        for (const c of st.view.hand || []) assert.deepEqual(ui.bersagli(st, [c]), [], `${dove}: ${c} si accende fuori turno`);
        if (legal.length) chi = seat;
        continue;
      }
      chi = seat;
      stati++;
      const validi = new Set(legal.map(chiave));
      const gesto = conGesto(ui, st);
      const uno = conConferma('uno', () => conTocchi(ui, st));
      const due = conConferma('due', () => conTocchi(ui, st));
      for (const [k, a] of [...gesto, ...uno, ...due]) assert.ok(validi.has(k), `${dove}: mossa non valida ${JSON.stringify(a)}`);
      for (const a of carte){
        const k = chiave(a);
        assert.ok(gesto.has(k), `${dove}: ${JSON.stringify(a)} non si fa trascinando`);
        assert.ok(uno.has(k), `${dove}: ${JSON.stringify(a)} non si fa con «Un tocco»`);
        assert.ok(due.has(k), `${dove}: ${JSON.stringify(a)} non si fa con «Due tocchi»`);
        mosse++;
      }
      if (ferme){
        const sola = conGesto(ui, st, { tocco: false });
        for (const a of carte) assert.ok(sola.has(chiave(a)), `${dove}: ${JSON.stringify(a)} non si fa trascinando la carta ferma`);
      }
    }
    assert.ok(chi != null, `${id}: nessuno può muovere`);
    const legal = m.legal(chi);
    m.act(chi, legal[Math.floor(rnd() * legal.length)]);
  }
  assert.ok(m.status().over, `${id} in ${seats}: la partita non finisce`);
  return { stati, mosse };
}

test('i giochi di G2 hanno i gesti (bersagli e lascia)', () => {
  for (const ui of [briscola, tressette, rubamazzo, scopa, scopone]) assert.ok(conGesti(ui));
});

test('briscola: ogni carta giocabile va sul tavolo, trascinata o toccata; il lancio è il tavolo', () => {
  for (const seats of [2, 3, 4]){
    const r = partita('briscola', briscola, { seats, seme: seats });
    assert.ok(r.stati >= 40 / seats && r.mosse > 0, JSON.stringify(r));
  }
  // il tavolo disegnato è il punto d'arrivo «tavolo» (anche per il lancio verso l'alto, gesti.js)
  const m = createMatch(GAMES.briscola.rules, { seats: 2, seed: SEME });
  const st = { table: { phase: 'partita', members: [{ seat: 0, name: 'A' }, { seat: 1, name: 'B' }] }, me: { seat: 0 }, view: m.view(0), legal: m.legal(0), status: m.status() };
  assert.ok(briscola.table(st).includes(`data-drop="${TAVOLO}"`));
  const [c] = st.view.hand;
  assert.deepEqual(briscola.bersagli(st, [c]), [TAVOLO]);
  assert.equal(briscola.lascia(st, [c], 't:D1', null), null, 'altrove torna in mano');
  assert.deepEqual(briscola.bersagli(st, st.view.hand.slice(0, 2)), [], 'una carta alla volta');
});

test('tressette: carta sul tavolo; con la carta d\'uscita alzata i segnali sono gettoni (in quattro)', () => {
  const a = partita('tressette', tressette, { seats: 2, options: { punti: 21 }, seme: 2 });
  assert.ok(a.stati > 20, JSON.stringify(a));
  // in quattro i segnali si fanno solo con la carta alzata (i gettoni compaiono attorno a lei): niente controllo
  // «carta ferma» per le mosse con il segnale, che quindi si prova a parte
  const b = partita('tressette', tressette, { seats: 4, options: { punti: 21, accuse: 'facoltative' }, seme: 4, ferme: false });
  assert.ok(b.stati > 20, JSON.stringify(b));
});

test('rubamazzo: la carta va sulla carta da prendere, sul mazzetto da rubare o sul tavolo; niente scelte a pulsanti', () => {
  for (const seats of [2, 3, 4]){
    const r = partita('rubamazzo', rubamazzo, { seats, seme: 10 + seats });
    assert.ok(r.stati > 10 && r.mosse > r.stati, JSON.stringify(r));
  }
  // «prende tutte le uguali» (variante): una presa con più carte si fa lasciando la carta su una qualunque di loro
  const t = partita('rubamazzo', rubamazzo, { seats: 2, options: { prendeTutte: true }, seme: 7 });
  assert.ok(t.stati > 10, JSON.stringify(t));
});

test('scopa e scopone: la carta sulla carta da prendere; se sta in più prese si tocca il gruppo; senza prese sul tavolo', () => {
  for (const seats of [2, 3, 4]){
    const r = partita('scopa', scopa, { seats, seme: 20 + seats });
    assert.ok(r.stati > 30 && r.mosse > r.stati, JSON.stringify(r));
  }
  const r = partita('scopone', scopone, { seats: 4, seme: 24 });
  assert.ok(r.stati > 30 && r.mosse > r.stati, JSON.stringify(r));
  // scopone scientifico a 9 carte (con le tre carte in tavola): altre prese possibili
  const n = partita('scopone', scopone, { seats: 4, options: { carte: 9 }, seme: 9 });
  assert.ok(n.stati > 30, JSON.stringify(n));
});
