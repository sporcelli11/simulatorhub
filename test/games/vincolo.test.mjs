// view.vincolo (contratto del redesign, 00-direzione-creativa §9.1): una frase breve che dice perché una carta o
// un'azione è ferma, solo per chi è di turno; per tutti gli altri, TV compresa, null. Tressette (rispondere al seme),
// Scala 40 (apertura da 40, scarto, carta da usare subito), Burraco (chiusura, carta raccolta). La frase la scrivono le
// regole: l'interfaccia la mostra e basta. Le prove guardano anche che le viste non mostrino le carte altrui.
import test from 'node:test';
import assert from 'node:assert/strict';
import tressette from '../../games/tressette/rules.js';
import scala40, { face, isJolly } from '../../games/scala-40/rules.js';
import { chooseMove as scalaBot } from '../../games/scala-40/bot.js';
import burraco, { meldInfo, burracoType } from '../../games/burraco/rules.js';
import { chooseMove as burracoBot } from '../../games/burraco/bot.js';
import { IT_SUIT_NAMES, suitOf } from '../../packages/engine/src/cards.js';
import { createMatch, resolveOptions } from '../../packages/engine/src/match.js';
import { createRng } from '../../packages/engine/src/rng.js';

const SEED = '0123456789abcdef0123456789abcdef';
const seedOf = (k) => (k * 7919 + 13).toString(16).padStart(32, '0');
const CARD = /\b(?:[DCSBHQFP]\d{1,2}(?:#\d)?|J\d)\b/;               // un codice di carta: non deve finire nella frase
const DENARO = /monet|soldi|scommess|vincit|puntat|montepremi|paga/i;
const BURRACO = {
  burraco: 'Per chiudere serve almeno un burraco.',
  giro: 'Non si può chiudere nel primo giro.',
  matta: 'Non si può chiudere scartando una matta.',
  scarto: 'Per chiudere devi tenere una carta da scartare.',
  raccolta: 'Non puoi scartare la carta appena presa dagli scarti.',
};

/** Le regole comuni a tutti: vincolo solo per chi è di turno, frase breve e pulita. Restituisce il vincolo di turno. */
function common(m, n){
  const turn = m.status().turn;
  assert.equal(m.view(null).vincolo, null, 'la TV non ha vincoli');
  let mine = null;
  for (let seat = 0; seat < n; seat++){
    const v = m.view(seat);
    assert.ok('vincolo' in v, 'il campo c’è sempre');
    if (seat !== turn){ assert.equal(v.vincolo, null, `il posto ${seat} non è di turno: niente vincolo`); continue; }
    if (v.vincolo == null) continue;
    assert.equal(typeof v.vincolo, 'string');
    assert.ok(v.vincolo.length <= 70, `frase breve: «${v.vincolo}»`);
    assert.match(v.vincolo, /^[A-ZÀÈÉÌÒÙ].*\.$/, `maiuscola e punto: «${v.vincolo}»`);
    assert.doesNotMatch(v.vincolo, CARD, `nessuna carta nella frase: «${v.vincolo}»`);
    assert.doesNotMatch(v.vincolo, DENARO);
    mine = v.vincolo;
  }
  return mine;
}
const tally = (map, k) => { if (k) map.set(k, (map.get(k) || 0) + 1); };

// ---------------------------------------------------------------- Tressette
test('vincolo · tressette: «Devi rispondere a …» solo a chi ha il seme e altre carte', () => {
  const opts = resolveOptions(tressette, {});
  const s0 = tressette.setup({ seats: 4, options: opts, rng: createRng(SEED) });
  s0.hands = [['D4', 'D5', 'C1'], ['D9', 'S2', 'S3'], ['C10', 'S4', 'B4'], ['B1', 'B2', 'B3']];
  s0.stock = []; s0.turn = 0; s0.leader = 0; s0.trick = [];
  assert.equal(tressette.view(s0, 0).vincolo, null, 'chi esce gioca quello che vuole');
  const s1 = tressette.apply(s0, 0, { type: 'gioca', card: 'D4' });
  assert.equal(tressette.view(s1, 1).vincolo, 'Devi rispondere a denari.');
  for (const seat of [null, 0, 2, 3]) assert.equal(tressette.view(s1, seat).vincolo, null);
  const s2 = tressette.apply(s1, 1, { type: 'gioca', card: 'D9' });
  assert.equal(tressette.view(s2, 2).vincolo, null, 'senza denari: tutte le carte vanno bene, niente di fermo');
  const s3 = structuredClone(s1); s3.hands[1] = ['D9', 'D1', 'D2'];
  assert.equal(tressette.view(s3, 1).vincolo, null, 'solo denari in mano: nessuna carta ferma');
});

test('vincolo · tressette: in partita, a ogni passo, vincolo ⇔ carte ferme; nessuna carta altrui nelle viste', () => {
  let seen = 0;
  for (const n of [4, 2]){
    const m = createMatch(tressette, { seats: n, seed: seedOf(n) });
    const rng = createRng(seedOf(n + 1));
    for (let step = 0; step < 400 && !m.status().over; step++){
      const s = m.state(), turn = m.status().turn;
      const mine = common(m, n);
      if (turn == null){ m.act(0, { type: 'avanti' }); continue; }
      const legal = m.legal(turn);
      const playable = new Set(legal.filter((a) => a.type === 'gioca').map((a) => a.card));
      const ferme = s.hands[turn].filter((c) => !playable.has(c));
      assert.equal(mine != null, ferme.length > 0, 'vincolo se e solo se ci sono carte ferme');
      if (mine){
        assert.equal(mine, `Devi rispondere a ${IT_SUIT_NAMES[suitOf(s.trick[0].card)]}.`);
        seen++;
        for (const viewer of [null, ...Array.from({ length: n }, (_, i) => i)]){
          const json = JSON.stringify(m.view(viewer));
          const shown = new Set((s.draws || []).map((d) => d.card));
          for (let p = 0; p < n; p++) if (p !== viewer) for (const c of s.hands[p]) if (!shown.has(c)) assert.ok(!json.includes(`"${c}"`), `${viewer} vede ${c}`);
        }
      }
      m.act(turn, legal[rng.int(legal.length)]);
    }
  }
  assert.ok(seen > 20, `situazioni con il vincolo: ${seen}`);
});

// ---------------------------------------------------------------- Scala 40
function scalaState({ phase = 'gioca', hand, opened = false, pozzo = ['F12#2'], melds = [], options = {}, must = null }){
  const s = structuredClone(scala40.setup({ seats: 3, options: resolveOptions(scala40, options), rng: createRng(SEED) }));
  s.hands = [hand.slice(), ['P2#2', 'P3#2'], ['Q2#2', 'Q3#2']];
  s.tallone = ['P9#2', 'F2#2', 'Q3#1']; s.pozzo = pozzo.slice(); s.melds = structuredClone(melds); s.nextMeld = 50;
  s.opened = [opened, true, true]; s.turns = [1, 1, 1]; s.turn = 0; s.phase = phase; s.stage = []; s.must = must; s.openedNow = false;
  return s;
}
const tris = (id, rank, ids) => ({ id, owner: 1, kind: 'tris', rank, cards: ids.map((c) => ({ id: c, as: face(c) })) });

test('vincolo · scala 40: apertura da 40, scarto che non si prende, carta da usare subito, scarti che si attaccano', () => {
  const hand = ['H5#1', 'H6#1', 'H7#1', 'P13#1', 'F1#1'];
  assert.equal(scala40.view(scalaState({ hand }), 0).vincolo, 'Prima devi aprire con 40 punti.');
  assert.equal(scala40.view(scalaState({ hand, options: { aperturaSenzaJolly: true } }), 0).vincolo, 'Prima devi aprire con 40 punti senza jolly.');
  for (const seat of [null, 1, 2]) assert.equal(scala40.view(scalaState({ hand }), seat).vincolo, null);
  // pesca: lo scarto non si prende prima di aver aperto (o, con la variante, solo per aprire subito)
  assert.equal(scala40.view(scalaState({ hand, phase: 'pesca' }), 0).vincolo, 'Puoi prendere lo scarto solo dopo aver aperto.');
  assert.equal(scala40.view(scalaState({ hand, phase: 'pesca', options: { aperturaConScarto: true } }), 0).vincolo, 'Puoi prendere lo scarto solo se lo usi subito per aprire.');
  assert.equal(scala40.view(scalaState({ hand, phase: 'pesca', opened: true }), 0).vincolo, 'Puoi prendere lo scarto solo se lo usi subito.');
  const usable = scalaState({ hand: ['H5#1', 'H6#1', 'P13#1'], phase: 'pesca', opened: true, pozzo: ['H7#2'] });
  assert.ok(scala40.legal(usable, 0).some((a) => a.da === 'pozzo'));
  assert.equal(scala40.view(usable, 0).vincolo, null, 'lo scarto si può prendere: niente di fermo');
  // la carta presa dal pozzo, o il jolly, va usata subito
  assert.equal(scala40.view(scalaState({ hand: [...hand, 'H8#2'], opened: true, must: 'H8#2' }), 0).vincolo, 'Devi usare subito la carta del pozzo: calala o attaccala.');
  assert.equal(scala40.view(scalaState({ hand: [...hand, 'J2'], opened: true, must: 'J2' }), 0).vincolo, 'Devi usare subito il jolly: calalo o attaccalo.');
  // dopo l'apertura: una carta che si attacca non si scarta (art. 5.4)
  const melds = [tris('m1', 13, ['H13#1', 'Q13#1', 'F13#1'])];
  const att = scalaState({ hand, opened: true, melds });
  assert.ok(!scala40.legal(att, 0).some((a) => a.type === 'scarta' && face(a.card) === 'P13'), 'il re di picche non si scarta');
  assert.equal(scala40.view(att, 0).vincolo, 'Non puoi scartare una carta che si può attaccare a un gioco in tavola.');
  assert.equal(scala40.view(scalaState({ hand, opened: true }), 0).vincolo, null, 'niente in tavola: si scarta tutto');
});

test('vincolo · scala 40: partite con il computer, vincolo solo di chi è di turno e coerente con le mosse valide', () => {
  const counts = new Map();
  const runs = [[3, {}, 'normale'], [2, { aperturaConScarto: true, aperturaSenzaJolly: true }, 'bravo'], [4, {}, 'facile']];
  runs.forEach(([n, options, level], k) => {
    const m = createMatch(scala40, { seats: n, seed: seedOf(40 + k), options });
    const rng = createRng(seedOf(50 + k));
    for (let step = 0; step < 900 && !m.status().over; step++){
      const s = m.state(), turn = m.status().turn;
      const mine = common(m, n);
      tally(counts, mine);
      if (turn == null){ m.act(0, { type: 'avanti' }); continue; }
      const legal = m.legal(turn);
      const staged = new Set(s.stage.flatMap((x) => x.cards.map((c) => c.id)));
      const mustActive = s.must && !staged.has(s.must);
      if (s.phase === 'pesca'){
        const noPozzo = s.pozzo.length > 0 && !legal.some((a) => a.da === 'pozzo');
        assert.equal(mine != null, noPozzo, 'in pesca il vincolo c’è solo se lo scarto non si prende');
      } else if (mustActive) assert.match(mine, /^Devi usare subito/);
      else if (!s.opened[turn]) assert.equal(mine, `Prima devi aprire con 40 punti${options.aperturaSenzaJolly ? ' senza jolly' : ''}.`);
      else {
        const kind = (c) => (isJolly(c) ? 'J' : face(c));
        const pool = new Set(s.hands[turn].filter((c) => !staged.has(c)).map(kind));
        const out = new Set(legal.filter((a) => a.type === 'scarta').map((a) => kind(a.card)));
        assert.equal(mine != null, out.size < pool.size, 'dopo l’apertura il vincolo c’è solo se uno scarto è fermo');
      }
      if (mine){
        const pub = new Set([s.last?.card, s.last?.jolly].filter(Boolean));
        for (let viewer = 0; viewer < n; viewer++){
          const json = JSON.stringify(m.view(viewer));
          for (let p = 0; p < n; p++) if (p !== viewer) for (const c of s.hands[p]) if (!pub.has(c)) assert.ok(!json.includes(`"${c}"`), `${viewer} vede ${c}`);
          for (const c of s.tallone) assert.ok(!json.includes(`"${c}"`), 'tallone visibile');
        }
      }
      const mv = scalaBot(m.view(turn), legal, { level, rnd: rng.next });
      m.act(turn, mv);
    }
  });
  assert.ok(counts.get('Prima devi aprire con 40 punti.') > 10, [...counts].join(' | '));
  assert.ok(counts.get('Puoi prendere lo scarto solo dopo aver aperto.') > 5, [...counts].join(' | '));
});

// ---------------------------------------------------------------- Burraco
const P1 = ['F3#1', 'F4#1', 'F5#1', 'F6#1', 'F7#1', 'F8#1', 'F9#1', 'F10#1', 'F11#1', 'F12#1', 'F13#1'];
const P2 = ['P3#1', 'P4#1', 'P5#1', 'P6#1', 'P7#1', 'P8#1', 'P9#1', 'P10#1', 'P11#1', 'P12#1', 'P13#1'];
/** 2 giocatori, turno del posto 0 che ha già pescato; secondo giro; la sua parte ha già preso il pozzetto. */
const buState = (over = {}) => ({
  n: 2, options: { punti: 1005, premi: 'semipulito' }, phase: 'play', dealer: 1, dealNo: 1, moveNo: 0, scores: [0, 0], rng: [1, 2, 3, 4],
  hands: [[], ['Q13#2', 'Q12#2']], pozzetti: [P2.slice()], pile: ['Q9#2'], stock: ['Q3#2', 'Q4#2', 'Q5#2', 'Q6#2', 'Q7#2'],
  melds: [], nextMeld: 1, pozzetto: ['volo', null], covered: [false, false], turn: 0, turnNo: 4, drawn: true, blocked: null,
  took1: false, melded: false, stall: 0, lastTurn: false, fresh: [], last: null, summary: null, ...over,
});
const buMeld = (id, team, cards) => {
  const info = meldInfo(cards);
  const m = { id, team, kind: info.kind, cards, burraco: burracoType(info, 'semipulito') };
  if (info.kind === 'gruppo') m.rank = info.rank; else m.suit = info.suit;
  return m;
};
const scala7 = buMeld('m9', 0, ['P3#2', 'P4#2', 'P5#2', 'P6#2', 'P7#2', 'P8#2', 'P9#2']);

test('vincolo · burraco: le regole di chiusura e la carta raccolta dicono perché qualcosa è fermo', () => {
  const v = (over, seat = 0) => burraco.view(buState(over), seat).vincolo;
  const three = ['H3#2', 'H4#2', 'H5#2'];
  // senza burraco: calare tre carte e lasciarne una non si può
  assert.equal(v({ hands: [[...three, 'Q9#1'], ['Q13#2']] }), BURRACO.burraco);
  assert.ok(!burraco.legal(buState({ hands: [[...three, 'Q9#1'], ['Q13#2']] }), 0).some((a) => a.type === 'cala'));
  // primo giro (in due: turnNo < 2)
  assert.equal(v({ hands: [[...three, 'Q9#1'], ['Q13#2']], turnNo: 1 }), BURRACO.giro);
  // con il burraco: resterebbe una matta da scartare
  assert.equal(v({ hands: [[...three, 'J1'], ['Q13#2']], melds: [scala7] }), BURRACO.matta);
  // con il burraco: calare tutto senza tenere lo scarto
  assert.equal(v({ hands: [three.slice(), ['Q13#2']], melds: [scala7] }), BURRACO.scarto);
  // la carta raccolta dagli scarti (monte di una carta) non si scarta subito
  assert.equal(v({ hands: [['Q9#2', 'H9#1', 'F2#1'], ['Q13#2']], pozzetto: [null, null], blocked: 'Q9#2', took1: true }), BURRACO.raccolta);
  // niente di fermo: pozzetto non preso (si va a pozzetto al volo), o mano lunga
  assert.equal(v({ hands: [three.slice(), ['Q13#2']], pozzetto: [null, null], pozzetti: [P1.slice(), P2.slice()] }), null);
  assert.equal(v({ hands: [['H9#1', 'F2#1', 'Q11#1', 'P1#1'], ['Q13#2']] }), null);
  // prima di pescare, fuori turno, la TV: null
  assert.equal(v({ hands: [[...three, 'Q9#1'], ['Q13#2']], drawn: false }), null);
  for (const seat of [null, 1]) assert.equal(v({ hands: [[...three, 'Q9#1'], ['Q13#2']] }, seat), null);
});

test('vincolo · burraco: partite con il computer, vincolo solo di chi è di turno e coerente; nessuna carta altrui', () => {
  const counts = new Map();
  for (const [n, level, k] of [[2, 'normale', 1], [4, 'bravo', 2], [2, 'facile', 3]]){
    const m = createMatch(burraco, { seats: n, seed: seedOf(70 + k), options: { punti: 0 } });
    let a = 1000 + k;
    const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let step = 0; step < 3000 && !m.status().over; step++){
      const s = m.state(), turn = m.status().turn;
      const mine = common(m, n);
      tally(counts, mine);
      if (turn == null){ m.act(0, { type: 'avanti' }); continue; }
      const team = turn % (n === 4 ? 2 : n);
      if (!s.drawn || s.covered[turn]) assert.equal(mine, null, 'prima di pescare niente vincolo');
      if (mine) assert.ok(Object.values(BURRACO).includes(mine), mine);
      if (mine === BURRACO.burraco) assert.ok(s.pozzetto[team] != null && !s.melds.some((x) => x.team === team && x.cards.length >= 7));
      if (mine === BURRACO.giro) assert.ok(s.pozzetto[team] != null && s.turnNo < n);
      if (mine === BURRACO.raccolta) assert.ok(s.blocked && s.hands[turn].includes(s.blocked));
      if (s.pozzetto[team] == null && !s.blocked) assert.equal(mine, null, 'senza pozzetto e senza carta raccolta niente vincolo');
      if (mine){
        // carte pubbliche: quelle appena raccolte dal monte e la carta raccolta da sola (view.blocked), che tutti hanno visto
        const seen = new Set([...(s.last?.type === 'raccogli' ? s.last.cards : []), s.blocked].filter(Boolean));
        for (const viewer of [null, ...Array.from({ length: n }, (_, i) => i)]){
          const json = JSON.stringify(m.view(viewer));
          const others = s.hands.flatMap((h, i) => (i === viewer && !s.covered[i] ? [] : h));
          for (const c of [...s.stock, ...s.pozzetti.flat(), ...others.filter((c) => !seen.has(c))]) assert.ok(!json.includes(`"${c}"`), `${viewer} vede ${c}`);
        }
      }
      m.act(turn, burracoBot(m.view(turn), m.legal(turn), { level, rnd }));
    }
  }
  const chiusura = (counts.get(BURRACO.burraco) || 0) + (counts.get(BURRACO.scarto) || 0) + (counts.get(BURRACO.giro) || 0) + (counts.get(BURRACO.matta) || 0);
  assert.ok(chiusura > 0, `vincoli di chiusura trovati: ${[...counts].join(' | ')}`);
  assert.ok(counts.get(BURRACO.raccolta) > 0, [...counts].join(' | '));
});
