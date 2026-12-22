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
import setteEMezzo from '../../games/sette-e-mezzo/ui.js';
import cucu from '../../games/cucu/ui.js';
import mercante from '../../games/mercante-in-rete/ui.js';
import { PRICES } from '../../games/mercante-in-rete/rules.js';
import scala40 from '../../games/scala-40/ui.js';
import { chooseMove as botScala40 } from '../../games/scala-40/bot.js';
import burraco from '../../games/burraco/ui.js';

const SEME = '0123456789abcdef0123456789abcdef';
const NOMI = ['Anna', 'Bruno', 'Carla', 'Dario'];

/** Una mossa come chiave, con i campi in ordine (le mosse di lascia e di st.legal sono gli stessi oggetti, ma non sempre). */
const chiave = (a) => JSON.stringify(a, Object.keys(a).sort());
/** Le chiavi data-drop disegnate sul telefono con la scelta sel (il tavolo riceve sel come in partita.js). */
// table() e hand() non hanno stato: lo stesso stato con la stessa scelta dà lo stesso disegno. La prova lo chiede decine
// di volte per stato (ogni carta, ogni punto d'arrivo), e nel Mercante un disegno pesa 250 kB: si tiene da parte.
const DISEGNI = new WeakMap();
function disegno(ui, st, sel){
  let perStato = DISEGNI.get(st);
  if (!perStato) DISEGNI.set(st, perStato = new Map());
  const k = (globalThis.window ? 'uno' : 'due') + JSON.stringify(sel ?? null);   // conConferma cambia il modo dei tocchi
  let d = perStato.get(k);
  if (!d){
    const html = ui.table(st, sel) + ui.hand(st, sel);
    const tutti = (re) => [...new Set([...html.matchAll(re)].map((m) => m[1]))];
    d = { html, drop: new Set(tutti(/data-drop="([^"]*)"/g)), play: tutti(/data-play="([^"]*)"/g), trascina: tutti(/data-trascina="([^"]*)"/g) };
    perStato.set(k, d);
  }
  return d;
}
const disegnati = (ui, st, sel) => disegno(ui, st, sel).drop;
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

// ---------- G3 (10 §4): Sette e mezzo, Cucù, Mercante, Scala 40, Burraco ----------
// Qui le sorgenti non sono solo carte della mano (il mazzo, gli scarti, la carta sul banco: data-trascina) e le mosse
// spesso non hanno una carta (type 'carta', 'tengo', 'pesca'…). Ogni gioco dice quali mosse di st.legal si fanno con i
// gesti (gesto) e, per ognuna, come (piano): la via del trascinamento e quella dei soli tocchi, passo per passo.
// La prova esegue i passi sulle viste vere, come main.js e gesti.js:
//   { carta: c }        tocco su una carta (data-play disegnata) → ui.tap
//   { act: nome }       tocco su un pulsante o una sorgente che si tocca (data-act disegnato) → ui.act
//   { drop: k }         tocco sul punto d'arrivo k, disegnato e acceso per le carte alzate → ui.lascia
//   { trascina: s, su: k } la sorgente s (data-play o data-trascina disegnata; se è alzata partono tutte le alzate)
//                       lasciata su k, disegnato e acceso → ui.lascia
// e controlla che arrivi proprio la mossa (dopo un passo che ha già mandato la mossa si smette, come nel browser).
// In più, in ogni stato: ogni punto d'arrivo acceso da una sorgente disegnata dà solo mosse valide (o una scelta), ogni
// tocco su una carta disegnata dà solo mosse valide, fuori turno non si accende niente e i pulsanti che 10 §4 toglie
// non ci sono.

/** Le sorgenti disegnate con la scelta sel: carte (data-play) e altre sorgenti (data-trascina). */
function sorgenti(ui, st, sel){
  const { play, trascina, html } = disegno(ui, st, sel);
  return { play, trascina, html };
}
/** Le carte che partono trascinando la sorgente s con la scelta sel (gesti.js: le alzate a ventaglio, se s è fra loro). */
function inVolo(ui, st, s, sel){
  const su = alzate(ui, sel);
  return su.includes(s) ? su : [s];
}

/** Esegue i passi di un piano. → la mossa mandata (o null), con i passi fatti; lancia se un passo non si può fare. */
function esegui(ui, st, passi, dove){
  let sel = null;
  for (const [i, p] of passi.entries()){
    const { html, play, trascina } = sorgenti(ui, st, sel);
    const tag = `${dove}, passo ${i + 1} ${JSON.stringify(p)}`;
    let res;
    if (p.carta != null){
      assert.ok(play.includes(p.carta), `${tag}: la carta non è disegnata`);
      res = ui.tap(st, p.carta, sel);
    } else if (p.act != null){
      assert.ok(html.includes(`data-act="${p.act}"`), `${tag}: il pulsante non è disegnato`);
      res = ui.act(st, p.act, sel);
      if (res && !('sel' in res) && !('action' in res)) res = { action: res, sel: null };   // act può dare la mossa sola
    } else if (p.drop != null){
      const carte = alzate(ui, sel);
      assert.ok(carte.length, `${tag}: nessuna carta alzata`);
      assert.ok(ui.bersagli(st, carte).includes(p.drop), `${tag}: il punto d'arrivo non è acceso`);
      assert.ok(disegnati(ui, st, sel).has(p.drop), `${tag}: il punto d'arrivo non è disegnato`);
      res = ui.lascia(st, carte, p.drop, sel);
    } else {
      assert.ok(play.includes(p.trascina) || trascina.includes(p.trascina), `${tag}: la sorgente non è disegnata`);
      const carte = inVolo(ui, st, p.trascina, sel);
      assert.ok(ui.bersagli(st, carte).includes(p.su), `${tag}: il punto d'arrivo non si accende`);
      assert.ok(disegnati(ui, st, sel).has(p.su), `${tag}: il punto d'arrivo non è disegnato`);
      res = ui.lascia(st, carte, p.su, sel);
    }
    assert.ok(res, `${tag}: niente`);
    if (res.action) return res.action;
    sel = res.sel;
  }
  return null;
}

/** Ogni punto d'arrivo acceso dalle sorgenti disegnate (con la scelta sel) e ogni tocco su una carta danno mosse valide. */
function soloValide(ui, st, sel, validi, dove){
  const { play, trascina } = sorgenti(ui, st, sel);
  const dis = disegnati(ui, st, sel);
  for (const s of [...play, ...trascina]){
    const carte = inVolo(ui, st, s, sel);
    for (const k of ui.bersagli(st, carte)){
      if (!dis.has(k)) continue;
      const r = ui.lascia(st, carte, k, sel);
      if (r?.action) assert.ok(validi.has(chiave(r.action)), `${dove}: ${s} su ${k} dà una mossa non valida ${JSON.stringify(r.action)}`);
    }
  }
  for (const c of play){
    const r = ui.tap(st, c, sel);
    if (r?.action) assert.ok(validi.has(chiave(r.action)), `${dove}: il tocco su ${c} dà una mossa non valida ${JSON.stringify(r.action)}`);
  }
}

/**
 * Una partita intera (seme fisso, mosse a caso) con i gesti di G3 provati in ogni stato e per ogni posto.
 * gesto(a, st): la mossa si fa con i gesti · piano(a, st) → { trascina: passi | null, tocca: passi } · vietati: le
 * espressioni che non devono comparire nella mano o nel tavolo del telefono (i pulsanti tolti da 10 §4) · evita(a): mosse
 * da non scegliere a caso quando ce ne sono altre (per esempio chiudere la partita) · scegli(m, rnd): una mossa
 * { seat, action } che fa andare avanti la partita, oppure null (si sceglie a caso). → quanti stati e mosse provate.
 */
function partitaG3(id, ui, { seats, options = {}, seme = 1, gesto, piano, vietati = [], evita = () => false, scegli = () => null } = {}){
  const m = createMatch(GAMES[id].rules, { seats, options, seed: SEME });
  const rnd = caso(seme);
  const members = NOMI.concat(['Elena', 'Franco', 'Gina', 'Ugo']).slice(0, seats).map((name, seat) => ({ id: `g${seat}`, name, seat }));
  let stati = 0, mosse = 0, trascinate = 0;
  for (let giro = 0; giro < 5000 && !m.status().over; giro++){
    const chi = [];
    for (let seat = 0; seat < seats; seat++){
      const legal = m.legal(seat);
      if (legal.length) chi.push(seat);
      const st = { table: { phase: 'partita', game: id, members }, me: { seat }, view: m.view(seat), legal, status: m.status() };
      const dove = `${id} in ${seats}, mossa ${giro}, posto ${seat}`;
      const html = ui.table(st, null) + ui.hand(st, null);
      for (const re of vietati) assert.ok(!re.test(html), `${dove}: c'è ancora ${re}`);
      const conGesto = legal.filter((a) => gesto(a, st));
      if (!conGesto.length){
        // niente da fare con i gesti: nessuna sorgente disegnata si accende
        const { play, trascina } = sorgenti(ui, st, null);
        for (const s of [...play, ...trascina]) assert.deepEqual(ui.bersagli(st, [s]), [], `${dove}: ${s} si accende senza mosse da fare`);
        continue;
      }
      stati++;
      const validi = new Set(legal.map(chiave));
      soloValide(ui, st, null, validi, dove);
      for (const a of conGesto){
        const k = chiave(a);
        for (const modo of ['uno', 'due']){
          const p = conConferma(modo, () => piano(a, st));
          const fatta = conConferma(modo, () => esegui(ui, st, p.tocca, `${dove}, ${JSON.stringify(a)} toccando (${modo})`));
          assert.ok(fatta && chiave(fatta) === k, `${dove}: toccando (${modo}) voluta ${JSON.stringify(a)}, fatta ${JSON.stringify(fatta)}`);
          if (p.trascina){
            const t = conConferma(modo, () => esegui(ui, st, p.trascina, `${dove}, ${JSON.stringify(a)} trascinando (${modo})`));
            assert.ok(t && chiave(t) === k, `${dove}: trascinando (${modo}) voluta ${JSON.stringify(a)}, fatta ${JSON.stringify(t)}`);
            if (modo === 'uno') trascinate++;
          }
          // le scelte a metà piano (carte alzate) danno anche loro solo mosse valide
          conConferma(modo, () => { let sel = null; for (const q of p.tocca){ if (q.carta == null) break; const r = ui.tap(st, q.carta, sel); if (!r || r.action) break; sel = r.sel; soloValide(ui, st, sel, validi, `${dove}, con ${JSON.stringify(sel)} alzata`); } });
        }
        mosse++;
      }
    }
    assert.ok(chi.length, `${id}: nessuno può muovere`);
    const avanti = scegli(m, rnd);
    if (avanti){ m.act(avanti.seat, avanti.action); continue; }
    const seat = chi[Math.floor(rnd() * chi.length)];
    const legal = m.legal(seat);
    const scelte = legal.some((a) => !evita(a)) ? legal.filter((a) => !evita(a)) : legal;
    m.act(seat, scelte[Math.floor(rnd() * scelte.length)]);
  }
  assert.ok(m.status().over, `${id} in ${seats}: la partita non finisce`);
  return { stati, mosse, trascinate };
}

test('i giochi di G3 hanno i gesti (bersagli e lascia)', () => {
  for (const ui of [setteEMezzo, cucu, mercante, scala40, burraco]) assert.ok(conGesti(ui));
});

test('sette e mezzo: «Carta» è il mazzo, trascinato sulle tue carte o toccato; dal 22/12/2026 anche un pulsante', () => {
  const piano = () => ({ trascina: [{ trascina: 'mazzo', su: 'mano' }], tocca: [{ act: 'carta' }] });
  for (const seats of [2, 4, 7]){
    const r = partitaG3('sette-e-mezzo', setteEMezzo, { seats, seme: seats, gesto: (a) => a.type === 'carta', piano,
      evita: (a) => a.type === 'chiudi' });
    assert.ok(r.stati > 10 && r.mosse === r.stati && r.trascinate === r.mosse, JSON.stringify(r));
  }
  // il mazzo c'è solo quando si può chiedere carta; le tue carte sono il punto d'arrivo; altrove il mazzo torna
  const m = createMatch(GAMES['sette-e-mezzo'].rules, { seats: 2, seed: SEME });
  const members = [{ seat: 0, name: 'A' }, { seat: 1, name: 'B' }];
  const stOf = (seat) => ({ table: { phase: 'partita', members }, me: { seat }, view: m.view(seat), legal: m.legal(seat), status: m.status() });
  while (!m.legal(1).some((a) => a.type === 'carta') && !m.legal(0).some((a) => a.type === 'carta')){
    const seat = m.legal(0).length ? 0 : 1;
    m.act(seat, m.legal(seat).find((a) => a.type === 'punta') || m.legal(seat)[0]);
  }
  const io = m.legal(0).some((a) => a.type === 'carta') ? 0 : 1;
  const st = stOf(io), h = setteEMezzo.hand(st);
  assert.match(h, /<button class="btn sm-btn-carta"[^>]*data-act="carta">Carta<\/button><button[^>]*data-act="sto"/, 'chi non conosce il gesto ha due pulsanti chiari');
  assert.match(h, /data-trascina="mazzo"[^>]*data-act="carta"/);
  assert.match(h, /class="sm-mie[^"]*" data-drop="mano"/);
  assert.deepEqual(setteEMezzo.bersagli(st, ['mazzo']), ['mano']);
  assert.equal(setteEMezzo.lascia(st, ['mazzo'], 'tavolo', null), null, 'altrove torna');
  assert.deepEqual(setteEMezzo.bersagli(stOf(1 - io), ['mazzo']), [], 'fuori turno non si accende');
  assert.ok(!setteEMezzo.hand(stOf(1 - io)).includes('data-trascina'), 'fuori turno il mazzo non c\'è');
});

test('cucù: la carta sul posto del vicino scambia, un tocco la alza e il secondo la tiene; il mazziere usa il mazzo', () => {
  const tengo = (st) => [{ carta: st.view.card }, { carta: st.view.card }];
  const piano = (a, st) => {
    const mia = st.view.card;
    if (a.type === 'tengo') return { trascina: null, tocca: tengo(st) };
    if (a.type === 'scambio') return { trascina: [{ trascina: mia, su: `posto:${st.view.next}` }], tocca: [{ carta: mia }, { drop: `posto:${st.view.next}` }] };
    // il mazziere: il mazzo sulla sua carta, o la carta sul mazzo; toccando, il mazzo (o la carta alzata, poi il mazzo)
    return { trascina: [{ trascina: 'mazzo', su: 'mia' }], tocca: [{ act: 'mazzo' }] };
  };
  // dall'11/12/2026 i pulsanti «Sto», «Cambio» e «Pesco» ci sono (richiesta dell'utente): i gesti restano tutti
  const vietati = [/>Tengo<|Scambio con|svg>Dal mazzo/];   // «Dal mazzo» resta sotto la carta tagliata
  for (const seats of [3, 6]){
    const r = partitaG3('cucu', cucu, { seats, options: { vite: 3 }, seme: seats, gesto: (a) => a.type !== 'avanti' && a.type !== 'pronostico', evita: (a) => a.type === 'pronostico', piano, vietati });   // il pronostico di chi è fuori sono pulsanti
    assert.ok(r.stati > 10 && r.trascinate > 0, JSON.stringify(r));
  }
  // le altre vie: la carta del mazziere trascinata sul mazzo; con la carta alzata il tocco sul mazzo; con «Un tocco» e la
  // sola mossa «tengo» (mazzo finito) il primo tocco la tiene
  const m = createMatch(GAMES.cucu.rules, { seats: 3, seed: SEME, options: { vite: 3 } });
  const members = [0, 1, 2].map((seat) => ({ seat, name: NOMI[seat] }));
  const stOf = (seat) => ({ table: { phase: 'partita', members }, me: { seat }, view: m.view(seat), legal: m.legal(seat), status: m.status() });
  m.act(0, { type: 'tengo' }); m.act(1, { type: 'tengo' });
  const st = stOf(2), mia = st.view.card;
  assert.equal(st.view.dealer, 2);
  assert.deepEqual(cucu.bersagli(st, [mia]), ['mazzo']);
  assert.deepEqual(cucu.lascia(st, [mia], 'mazzo', null), { action: { type: 'mazzo' }, sel: null });
  assert.ok(cucu.hand(st, mia).includes('data-drop="mazzo"'), 'con la carta alzata il mazzo è un punto d\'arrivo');
  assert.equal(cucu.lascia(st, [mia], 'posto:0', null), null, 'il mazziere non scambia');
  assert.deepEqual(conConferma('uno', () => cucu.tap(st, mia, null)), { sel: mia }, 'con due mosse il primo tocco alza');
  assert.deepEqual(conConferma('uno', () => cucu.tap(st, mia, mia)), { action: { type: 'tengo' }, sel: null });
  const solo = { ...st, legal: [{ type: 'tengo' }] };
  assert.deepEqual(conConferma('uno', () => cucu.tap(solo, mia, null)), { action: { type: 'tengo' }, sel: null }, 'una mossa sola: un tocco');
  assert.deepEqual(conConferma('due', () => cucu.tap(solo, mia, null)), { sel: mia }, '«Due tocchi»: il primo alza');
  assert.deepEqual(cucu.bersagli(stOf(0), [mia]), [], 'fuori turno non si accende');
  // sul telefono il vicino è il primo posto del tavolo
  const m2 = createMatch(GAMES.cucu.rules, { seats: 3, seed: SEME, options: { vite: 3 } });
  const st0 = { table: { phase: 'partita', members }, me: { seat: 0 }, view: m2.view(0), legal: m2.legal(0), status: m2.status() };
  // il primo posto disegnato è quello del vicino, e il bersaglio è un riquadro vero dentro il posto (il posto è un punto
  // di 0×0: con data-drop lì la mano che insegna il gesto non compariva)
  const primo = cucu.table(st0).split('class="cu-giocatori')[1].split('class="cu-posto')[1];
  assert.match(primo, /<div class="cu-arrivo[^"]*" data-drop="posto:1"/);
});

test('cucù con «Ognuno gira la sua»: la propria carta si gira toccandola o lasciandola sul tavolo', () => {
  const piano = (a, st) => {
    const mia = st.view.card;
    if (a.type === 'gira') return { trascina: [{ trascina: mia, su: 'tavolo' }], tocca: [{ carta: mia }, { carta: mia }] };
    if (a.type === 'tengo') return { trascina: null, tocca: [{ carta: mia }, { carta: mia }] };
    if (a.type === 'scambio') return { trascina: [{ trascina: mia, su: `posto:${st.view.next}` }], tocca: [{ carta: mia }, { drop: `posto:${st.view.next}` }] };
    return { trascina: [{ trascina: 'mazzo', su: 'mia' }], tocca: [{ act: 'mazzo' }] };
  };
  // «Gira tutte» (giratutte) resta un pulsante del capotavola: non è un gesto
  for (const seats of [3, 5]){
    let girate = 0;
    const r = partitaG3('cucu', cucu, { seats, options: { vite: 3, girata: 'ognuno la sua' }, seme: seats,
      gesto: (a) => { if (a.type === 'gira') girate++; return !['avanti', 'giratutte', 'pronostico'].includes(a.type); }, piano, evita: (a) => a.type === 'giratutte' || a.type === 'pronostico' });
    assert.ok(r.stati > 10 && r.trascinate > 0 && girate > 0, JSON.stringify({ ...r, girate }));
  }
});

test('mercante in rete: la carta sul banco e il prezzo in gettoni per venderla, dal banco in mano per ritirarla', () => {
  const piano = (a) => (a.type === 'vendi'
    ? { trascina: [{ trascina: a.card, su: 'banco' }, { act: `vendi:${a.card}:${a.price}` }], tocca: [{ carta: a.card }, { act: `vendi:${a.card}:${a.price}` }] }
    : { trascina: [{ trascina: a.card, su: 'mano' }], tocca: [{ act: `togli:${a.card}` }] });
  // ogni carta da vendere con il prezzo più basso e il più alto (gli altri prezzi sono gli stessi pulsanti); il mercante
  // fa andare avanti la partita quasi una volta su due (estrae, scopre, chiude l'asta), come nelle prove del gioco
  const PREZZI = new Set([PRICES[0], PRICES[PRICES.length - 1]]);
  const SERVIZIO = ['lotto', 'batti', 'estrai', 'scopri', 'finisci'];
  const scegli = (m, rnd) => {
    const go = m.legal(0).find((a) => SERVIZIO.includes(a.type));
    return go && rnd() < 0.45 ? { seat: 0, action: go } : null;
  };
  const t0 = Date.now();
  for (const seats of [3, 5]){
    const r = partitaG3('mercante-in-rete', mercante, { seats, options: { premi: 3 }, seme: seats, scegli, piano, vietati: [/Togli dalla vendita/],
      gesto: (a) => (a.type === 'vendi' && PREZZI.has(a.price)) || a.type === 'togli' });
    assert.ok(r.stati > 10 && r.trascinate === r.mosse, JSON.stringify(r));
  }
  assert.ok(Date.now() - t0 < 60000, `troppo lenta: ${Date.now() - t0} ms`);
  // messa in vendita, la carta non resta scelta (keep): un tocco sulle tue carte poi non la ritirerebbe per sbaglio
  const m = createMatch(GAMES['mercante-in-rete'].rules, { seats: 3, options: { premi: 3 }, seed: SEME });
  const members = [0, 1, 2].map((seat) => ({ seat, name: NOMI[seat] }));
  const stOf = (seat) => ({ table: { phase: 'partita', members }, me: { seat }, view: m.view(seat), legal: m.legal(seat), status: m.status() });
  for (let k = 0; k < 200 && !m.legal(1).some((a) => a.type === 'vendi'); k++) m.act(0, m.legal(0).find((a) => SERVIZIO.includes(a.type)));
  const v = m.legal(1).find((a) => a.type === 'vendi');
  assert.ok(v, 'si arriva all\'estrazione');
  assert.deepEqual(mercante.lascia(stOf(1), [v.card], 'banco', null), { sel: v.card }, 'sul banco: si sceglie il prezzo');
  assert.ok(mercante.hand(stOf(1), v.card).includes(`data-act="vendi:${v.card}:${v.price}"`));
  m.act(1, v);
  assert.equal(mercante.keep(stOf(1), v.card), null);
  assert.deepEqual(mercante.bersagli(stOf(1), [v.card]), ['mano']);
  assert.match(mercante.hand(stOf(1), null), new RegExp(`data-trascina="${v.card}" data-act="togli:${v.card}"`));
  assert.deepEqual(mercante.lascia(stOf(1), [v.card], 'mano', null), { action: { type: 'togli', card: v.card }, sel: null });
  assert.equal(mercante.lascia(stOf(1), [v.card], 'banco', null), null, 'già sul banco');
});

/**
 * Scala 40 (10 §4): il piano di una mossa. Le carte alzate (un tocco ciascuna) vanno sul «+» (nuovo gioco o apertura
 * preparata), su un gioco in tavola (m:<id>, attaccare), sul suo jolly (j:<id>, prenderlo) o sul pozzo (scartare); se la
 * stessa mossa si fa in più modi (il jolly prima o dopo, l'asso 1 o 14) si sceglie la variante (<chiave>:<n>). Il mazzo
 * e lo scarto si trascinano sulle tue carte, i giochi preparati sulle carte (riprenderli) o sul «+» (aprire).
 * Si trascina la prima carta alzata: partono tutte le alzate (gesti.js).
 */
function pianoScala40(a, st){
  if (a.type === 'pesca') return { trascina: [{ trascina: a.da === 'tallone' ? 'mazzo' : 'pozzo', su: 'mano' }], tocca: [{ act: a.da }] };
  if (a.type === 'togli') return { trascina: [{ trascina: `prep:${a.i}`, su: 'mano' }], tocca: [{ act: `togli|${a.i}` }] };
  if (a.type === 'apri') return { trascina: [{ trascina: 'apertura', su: 'nuovo' }], tocca: [{ act: 'apri' }] };
  const carte = a.type === 'prepara' || a.type === 'cala' ? a.cards : [a.card];
  const su = a.type === 'prepara' || a.type === 'cala' ? 'nuovo' : a.type === 'attacca' ? `m:${a.meld}` : a.type === 'sostituisci' ? `j:${a.meld}` : 'pozzo';
  // la variante: l'indice della mossa fra quelle che le stesse carte fanno su quel punto d'arrivo (lascia → { sel })
  const res = scala40.lascia(st, carte, su, null);
  let come = null;
  if (res && !res.action){
    const tutte = scala40.bersagli(st, carte).filter((k) => k.startsWith(`${su}:`));
    come = tutte.find((k) => { const r = scala40.lascia(st, carte, k, res.sel); return r?.action && chiave(r.action) === chiave(a); }) ?? null;
  }
  const alza = carte.map((c) => ({ carta: c }));
  return {
    trascina: [...(carte.length > 1 ? alza : []), { trascina: carte[0], su }, ...(come ? [{ trascina: carte[0], su: come }] : [])],
    tocca: [...alza, { drop: su }, ...(come ? [{ drop: come }] : [])],
  };
}

test('scala 40: le carte sul «+», su un gioco, sul jolly o sul pozzo; il mazzo e lo scarto sulle tue carte; niente pulsanti', () => {
  // i pulsanti di testo che 10 §4 toglie (restano «Dai le carte» e «Classifica»)
  const vietati = [/>\s*(Pesca|Prendi|Apri|Cala|Attacca|Scarta|Togli)\b/, /data-act="(cala|attacca|sostituisci|scarta|prepara)/, /s4-btn-|s4-togli|s4-mini/];
  // quasi sempre la mossa del computer «bravo» (la partita va avanti e si chiude), a volte una a caso
  const scegli = (m, rnd) => {
    if (rnd() < 0.25) return null;
    for (let seat = 0; seat < m.seats; seat++){
      const legal = m.legal(seat);
      if (legal.length) return { seat, action: botScala40(m.view(seat), legal, { level: 'bravo', rnd }) || legal[0] };
    }
    return null;
  };
  const conti = { prepara: 0, cala: 0, attacca: 0, sostituisci: 0, togli: 0, apri: 0, pozzo: 0, varianti: 0 };
  const gesto = (a, st) => {
    if (a.type === 'avanti') return false;
    if (a.type in conti) conti[a.type]++;
    if (a.type === 'pesca' && a.da === 'pozzo') conti.pozzo++;
    if (pianoScala40(a, st).tocca.some((p) => /:\d+$/.test(p.drop ?? ''))) conti.varianti++;
    return true;
  };
  const t0 = Date.now();
  for (const [seats, seme] of [[2, 2], [4, 4], [6, 6]]){
    const r = partitaG3('scala-40', scala40, { seats, options: { uscita: 'una mano sola' }, seme, gesto, piano: pianoScala40, vietati,
      evita: (a) => a.type === 'togli', scegli });
    assert.ok(r.stati > 20 && r.trascinate === r.mosse, JSON.stringify(r));
  }
  // ogni tipo di mossa è passato almeno una volta (con il seme fisso: 2 + 4 + 6 giocatori)
  for (const [k, n] of Object.entries(conti)) assert.ok(n > 0, `${k}: mai (${JSON.stringify(conti)})`);
  assert.ok(Date.now() - t0 < 60000, `troppo lenta: ${Date.now() - t0} ms`);
});

test('burraco: tallone e scarti sulla mano; le carte alzate sul «+», su un gioco o (una) sugli scarti; niente pulsanti', () => {
  // le carte si alzano con un tocco ciascuna; trascinandone una alzata partono tutte (a ventaglio)
  const piano = (a) => {
    if (a.type === 'pesca') return { trascina: [{ trascina: 'mazzo', su: 'mano' }], tocca: [{ act: 'pesca' }] };
    if (a.type === 'raccogli') return { trascina: [{ trascina: 'pozzo', su: 'mano' }], tocca: [{ act: 'raccogli' }] };
    if (a.type === 'scarta') return { trascina: [{ trascina: a.card, su: 'pozzo' }], tocca: [{ carta: a.card }, { drop: 'pozzo' }] };
    const su = a.type === 'cala' ? 'nuovo' : `m:${a.meld}`, alza = a.cards.map((c) => ({ carta: c }));
    return { trascina: [...alza, { trascina: a.cards[a.cards.length - 1], su }], tocca: [...alza, { drop: su }] };
  };
  // calate e attacchi possono essere centinaia: se ne provano i primi quattro di ogni stato (gli altri sono gli stessi gesti)
  const gesto = (a, st) => a.type !== 'avanti' && (!a.cards || st.legal.filter((x) => x.cards).indexOf(a) < 4);
  const vietati = [/data-play="(cala|scarta|m:\d+)"/, />(Pesca|Prendi gli scarti|Cala|Scarta|Attacca)</, /Togli la scelta/];
  const t0 = Date.now();
  for (const seats of [2, 4]){
    const r = partitaG3('burraco', burraco, { seats, options: { punti: 0 }, seme: seats, gesto, piano, vietati });
    assert.ok(r.stati > 20 && r.trascinate === r.mosse, JSON.stringify(r));
  }
  assert.ok(Date.now() - t0 < 90000, `troppo lenta: ${Date.now() - t0} ms`);
  // fra due gemelle il tavolo vuole quella di canonMove: lascia() dice quali carte lasciano davvero la mano (carte)
  const m = createMatch(GAMES.burraco.rules, { seats: 2, options: { punti: 0 }, seed: SEME });
  const members = [0, 1].map((seat) => ({ seat, name: NOMI[seat] }));
  const stOf = (seat) => ({ table: { phase: 'partita', members }, me: { seat }, view: m.view(seat), legal: m.legal(seat), status: m.status() });
  const io = m.legal(0).length ? 0 : 1;
  assert.deepEqual(burraco.bersagli(stOf(io), ['mazzo']), ['mano']);
  assert.deepEqual(burraco.bersagli(stOf(1 - io), ['mazzo']), [], 'fuori turno non si accende');
  assert.match(burraco.hand(stOf(io), null), /data-drop="mano"/);
  assert.ok(!burraco.hand(stOf(1 - io), null).includes('data-drop'), 'fuori turno la mano non è un punto d\'arrivo');
  m.act(io, { type: 'pesca' });
  const st = stOf(io), sc = st.legal.find((a) => a.type === 'scarta');
  const r = burraco.lascia(st, [sc.card], 'pozzo', null);
  assert.deepEqual(r.action, sc);
  assert.deepEqual(r.carte, [sc.card]);
  assert.match(burraco.table(st), /data-drop="pozzo"/);
  assert.match(burraco.table(st), /data-drop="nuovo"/);
  assert.ok(!burraco.table(st).includes('data-trascina'), 'dopo aver pescato tallone e scarti non si prendono');
});
