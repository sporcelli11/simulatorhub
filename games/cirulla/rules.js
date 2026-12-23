// Cirulla · la scopa genovese (2 giocatori, 3 ognuno per sé, 4 in coppia: posti 0+2 e 1+3), con 40 carte.
// Fonti lette il 14/12/2026 (scelte e citazioni in docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §7):
//   [P] pagat, «Cirulla» (https://www.pagat.com/fishing/cirulla.html): regole raccolte da Andrea Angiolino, Gabriele
//       Boccone, Paolo Ronzoni, Jean Maillard, da Davide Manzi (tornei settimanali dei Giardini Luzzati a Genova) e da
//       libri. È la fonte più completa e la base.
//   [W] Wikipedia, «Cirulla» (https://it.wikipedia.org/wiki/Cirulla): conferma quasi tutto; dove diverge si dice.
// Con il mazzo italiano (quello di Desco) la matta è il sette di coppe e piccola, grande e settebello sono di denari
// ([P]: «If using Latin cards, the wild card is the 7 of cups, and the suit of the sette bello and the sequence
// bonuses is coins»); nel mazzo francese di Desco le coppe sono i cuori e i denari i quadri, come a Genova.
//
// LE CARTE E IL TURNO
// - Valori: asso 1, dal due al sette il numero, fante 8, cavallo (donna) 9, re 10 [P][W].
// - Il mazziere dà 3 carte a testa, una alla volta, e 4 scoperte in tavola; finite le carte in mano ne dà altre 3 a
//   testa, senza carte nuove in tavola, finché il mazzo finisce [P][W]. Comincia chi sta dopo il mazziere; il mazziere
//   gira a ogni smazzata. (Il senso antiorario di [P][W] qui è l'ordine dei posti.)
// - Con due o più assi fra le 4 carte in tavola si rimescola e si ridà [P][W] (la matta qui non conta come asso [P]).
// - Se le 4 carte in tavola fanno 15 il mazziere le prende e fa una scopa, se fanno 30 due [P][W]; per questo conto
//   la matta può valere da 1 a 10 [P][W].
// - Al proprio turno si gioca una carta. Prende [P][W]: (1) la carta di pari valore; (2) un gruppo la cui somma è il
//   suo valore; (3) un gruppo che con lei fa 15; (4) l'asso prende tutta la tavola se in tavola non c'è un asso (con un
//   asso in tavola l'asso prende quell'asso o fa 15; in tavola vuota resta giù [W]).
// - Fra le prese possibili si sceglie [P]: «In Cirulla, unlike Scopa, if several different captures are available
//   with the played card, the player is free to choose». DIVERGENZA: [W] scrive che con una carta uguale in tavola si
//   prende quella e non una somma (la presa a 15 resta): è l'opzione `presa` 'uguale'.
// - Se la carta giocata può prendere, si deve prendere [P][W]; si può giocare un'altra carta che non prende [P].
// - Chi svuota la tavola fa scopa, 1 punto; con l'ultima carta della smazzata no; le carte rimaste vanno a chi ha preso
//   per ultimo [P][W].
//
// LE BUSSATE [P][W]
// - All'inizio del proprio turno, con le 3 carte appena ricevute, chi ha 3 carte che sommano 9 o meno bussa, le mette
//   scoperte e fa 3 scope; con 3 carte uguali 10 scope; non tutte e due insieme (2-2-2 fa 10) [P]. Le carte restano
//   scoperte e si giocano come le altre. Bussare è una scelta («can claim» [P]): chi gioca senza bussare ci rinuncia.
//   [P] dice «at the start of their turn» il modo «most widespread»: qui si bussa prima di giocare la prima delle tre.
// - La matta (sette di coppe) può valere da 1 a 10 per fare una bussata o i 15 e 30 del mazziere; chi bussa dice
//   quanto vale e la matta tiene quel valore anche per prendere finché qualcuno non la prende [P][W]; altrimenti è un
//   sette come gli altri. Nel conto dei punti è sempre il sette di coppe [P][W].
//
// I PUNTI DI SMAZZATA [P][W]: ogni scopa (anche del mazziere e delle bussate) 1; carte (di più) 1; denari (di più) 1;
// settebello 1; primiera (tabella della scopa: 7 21, 6 18, asso 16, 5 15, 4 14, 3 13, 2 12, figure 10; servono i
// quattro semi) 1; in parità il punto non si dà. Piccola: asso, due e tre di denari, un punto per carta della fila fino
// al sei (6 punti) [P]; grande: fante, cavallo e re di denari, 5 punti. Chi prende tutti i denari vince la partita
// (cappotto) [P][W].
// FINE: si gioca fino a 51 [P][W]; a fine smazzata, chi ha raggiunto 51 ed è primo vince; con due primi pari si gioca
// un'altra smazzata [P][W].
//
// VARIANTI CON FONTE (`options`): punti 51 (di solito), 26 o 101 [P]; `presa` 'libera' (di solito, [P]) o 'uguale'
// ([W]); `bussate` 'una' (di solito, [P]) o 'somma': tre carte uguali che sommano 9 o meno fanno 13 scope ([P] «Some
// allow», [W] «Varianti»).
// NON REALIZZATE (dichiarate): il mazziere con 9 o meno in tavola (Fantini e Santelia, citati da [P]: nessun giocatore
// sentito da Maillard la conosceva), le regole di torneo dei Giardini Luzzati sulle carte uguali in tavola, la matta
// alla donna di cuori, la piccola fino al sette, i dieci punti al posto del cappotto, re bello e «buffoni», la grande in
// mano da 30 scope, i punti di Dossena, il Cirullone, la cirulla a cinque.
import { deck40, rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { primiera, napolaOf, SETTEBELLO, contoPrese, PAUSA_PRESA, PAUSA_SCOPA } from '../scopa/rules.js';

const ZERO_SEED = '0'.repeat(32);
export const MATTA = 'C7';
export const GRANDE = Object.freeze(['D8', 'D9', 'D10']);
export const teamOf = (s, seat) => (s.n === 4 ? seat % 2 : seat);
const teams = (n) => (n === 4 ? 2 : n);
const same = (a, b) => a.length === b.length && a.every((c, i) => c === b[i]);

/** Il valore di una carta per prendere: la matta dichiarata vale quello che ha detto chi ha bussato. */
export const valore = (s, card) => (card === MATTA && s.matta != null ? s.matta : rankOf(card));

/** I gruppi di table (in ordine alfabetico) con somma target, di almeno min carte; val: il valore di una carta. */
export function gruppi(table, target, min, val){
  if (target <= 0) return [];
  const carte = table.slice().sort((a, b) => val(a) - val(b) || (a < b ? -1 : 1));
  const out = [];
  const giro = (da, resta, acc) => {
    if (resta === 0){ if (acc.length >= min) out.push(acc.slice().sort()); return; }
    for (let k = da; k < carte.length; k++){
      const r = val(carte[k]);
      if (r > resta) break;
      acc.push(carte[k]); giro(k + 1, resta - r, acc); acc.pop();
    }
  };
  giro(0, target, []);
  return out;
}

/** Le prese possibili giocando card (con il valore della vista o dello stato). → [[carte]] */
export function prese(s, card){
  const val = (c) => valore(s, c), v = val(card), T = s.table;
  if (!T.length) return [];
  const out = [];
  if (v === 1 && !T.some((c) => val(c) === 1)) out.push(T.slice().sort());     // l'asso prende tutto
  const uguali = T.filter((c) => val(c) === v).map((c) => [c]);
  out.push(...uguali);
  if (!(s.options.presa === 'uguale' && uguali.length)) out.push(...gruppi(T, v, 2, val));
  out.push(...gruppi(T, 15 - v, 1, val));
  const visti = new Set();
  return out.filter((g) => { const k = g.join(','); if (visti.has(k)) return false; visti.add(k); return true; });
}

/** Le bussate possibili con una mano di 3 carte: [{ scope, valore? }] (valore: quanto vale la matta, se c'è). */
export function bussate(hand, options = {}){
  if (hand.length !== 3) return [];
  const conMatta = hand.includes(MATTA);
  const valori = conMatta ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [null];
  const out = [];
  for (const m of valori){
    const r = hand.map((c) => (c === MATTA && m != null ? m : rankOf(c)));
    const tris = r[0] === r[1] && r[1] === r[2], basse = r[0] + r[1] + r[2] <= 9;
    const scope = tris ? (basse && options.bussate === 'somma' ? 13 : 10) : basse ? 3 : 0;
    if (scope) out.push(m == null ? { scope } : { scope, valore: m });
  }
  return out;
}

function dealHands(s){
  const first = (s.dealer + 1) % s.n;
  for (let r = 0; r < 3; r++) for (let k = 0; k < s.n; k++) s.hands[(first + k) % s.n].push(s.stock.shift());
  s.bussato = Array(s.n).fill(false);
  s.scoperte = Array.from({ length: s.n }, () => []);
}

/** Quanto fanno le 4 carte in tavola per il mazziere: 1 scopa con 15, 2 con 30 (la matta da 1 a 10). → { scope, valore } */
export function bonusMazziere(table){
  const altri = table.filter((c) => c !== MATTA).reduce((t, c) => t + rankOf(c), 0);
  if (!table.includes(MATTA)) return altri === 15 ? { scope: 1 } : altri === 30 ? { scope: 2 } : null;
  for (const [somma, scope] of [[15, 1], [30, 2]]) if (somma - altri >= 1 && somma - altri <= 10) return { scope, valore: somma - altri };
  return null;
}

function newDeal(s, rng){
  let stock;
  do {
    stock = shuffle(deck40(), rng);
  } while (stock.slice(3 * s.n, 3 * s.n + 4).filter((c) => rankOf(c) === 1).length >= 2);   // due assi in tavola: si ridà
  s.stock = stock;
  s.hands = Array.from({ length: s.n }, () => []);
  dealHands(s);
  s.table = s.stock.splice(0, 4);
  s.won = Array.from({ length: teams(s.n) }, () => []);
  s.sweeps = Array(teams(s.n)).fill(0);
  s.bussate = Array(teams(s.n)).fill(0);
  s.lastTaker = null; s.last = null; s.summary = null; s.bussata = null; s.matta = null; s.mazziere = null;
  const bonus = bonusMazziere(s.table);
  if (bonus){
    const t = teamOf(s, s.dealer);
    s.mazziere = { seat: s.dealer, carte: s.table.slice(), scope: bonus.scope, ...(bonus.valore != null ? { valore: bonus.valore } : {}) };
    s.won[t].push(...s.table); s.sweeps[t] += bonus.scope; s.table = []; s.lastTaker = s.dealer;
  }
  s.phase = 'play'; s.turn = (s.dealer + 1) % s.n;
  s.dealNo++;
  s.rng = rng.state();
}

const single = (values) => {
  const top = Math.max(...values), who = values.flatMap((v, i) => (v === top ? [i] : []));
  return who.length === 1 ? who[0] : null;
};

/** I punti di una smazzata. won: mazzetti per parte; sweeps: scope (tavola e mazziere); bussate: scope delle bussate. */
export function puntiCirulla({ won, sweeps, bussate: buss }){
  const cards = won.map((w) => w.length), coins = won.map((w) => w.filter((c) => suitOf(c) === 'D').length);
  const prime = won.map((w) => primiera(w));
  const totals = prime.map((p) => p.total);
  const sette = won.findIndex((w) => w.includes(SETTEBELLO));
  const winners = { cards: single(cards), coins: single(coins), settebello: sette < 0 ? null : sette,
    primiera: totals.every((t) => t == null) ? null : single(totals.map((t) => t ?? -1)) };
  const piccola = won.map((w) => Math.min(napolaOf(w), 6));
  const g = won.findIndex((w) => GRANDE.every((c) => w.includes(c)));
  const cappotto = coins.findIndex((n) => n === 10);
  const points = won.map((_, i) => sweeps[i] + buss[i] + Object.values(winners).filter((x) => x === i).length + piccola[i] + (g === i ? 5 : 0));
  return { cards, coins, settebello: winners.settebello, primiera: totals, primieraCards: prime.map((p) => p.best), sweeps: sweeps.slice(), bussate: buss.slice(),
    winners, piccola, napola: piccola, grande: g < 0 ? null : g, cappotto: cappotto < 0 ? null : cappotto, points };
}

function finishDeal(s){
  let rest = null;
  if (s.table.length && s.lastTaker != null){
    rest = { seat: s.lastTaker, cards: s.table };
    s.won[teamOf(s, s.lastTaker)].push(...s.table);
    s.table = [];
  }
  const sum = puntiCirulla({ won: s.won, sweeps: s.sweeps, bussate: s.bussate });
  s.scores = s.scores.map((p, i) => p + sum.points[i]);
  s.summary = { ...sum, rest, deal: s.dealNo };
  s.turn = null; s.matta = null;
  const top = Math.max(...s.scores), first = s.scores.flatMap((p, i) => (p === top ? [i] : []));
  if (sum.cappotto != null){ s.phase = 'over'; s.vince = sum.cappotto; return; }
  s.phase = top >= s.options.punti && first.length === 1 ? 'over' : 'smazzata';
  if (s.phase === 'over') s.vince = first[0];
}

export default {
  id: 'cirulla',
  name: 'Cirulla',
  players: { allowed: [2, 3, 4] },
  options: {
    punti: { default: 51, values: [51, 26, 101], advanced: false,
      label: 'Si gioca fino a', names: { 51: '51 punti', 26: '26 punti', 101: '101 punti' },
      help: 'Di solito si gioca fino a 51 punti. Con 26 la partita è breve, con 101 è lunga.' },
    presa: { default: 'libera', values: ['libera', 'uguale'], advanced: true,
      label: 'Che cosa si fa se in tavola c’è la carta uguale?', names: { libera: 'Si sceglie la presa', uguale: 'Si prende quella' },
      help: 'Di solito chi gioca sceglie fra tutte le prese. Con «Si prende quella», se in tavola c’è una carta uguale non si prende una somma (la presa a 15 resta).' },
    bussate: { default: 'una', values: ['una', 'somma'], advanced: true,
      label: 'Quanto valgono tre carte uguali e basse?', names: { una: '10 scope', somma: '13 scope' },
      help: 'Di solito tre carte uguali fanno 10 scope anche se in tutto valgono 9 o meno. Con «13 scope» si contano tutte e due le bussate: 10 più 3.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'play', dealer: seats - 1, turn: 0, dealNo: 0, moveNo: 0,
      stock: [], hands: [], table: [], won: [], sweeps: [], bussate: [], lastTaker: null, last: null,
      scores: Array(teams(seats)).fill(0), summary: null, rng: null, bussato: [], scoperte: [], matta: null, bussata: null, mazziere: null, vince: null };
    newDeal(s, rng);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'smazzata') return [{ type: 'avanti' }];
    if (s.phase !== 'play' || s.turn !== seat) return [];
    const out = [];
    if (!s.bussato[seat]) for (const b of bussate(s.hands[seat], s.options)) out.push({ type: 'bussa', ...(b.valore != null ? { valore: b.valore } : {}) });
    for (const card of s.hands[seat]){
      const caps = prese(s, card);
      if (caps.length) for (const take of caps) out.push({ type: 'gioca', card, take });
      else out.push({ type: 'gioca', card, take: [] });
    }
    return out;
  },

  apply(state, seat, action){
    if (state.phase === 'smazzata'){
      if (action?.type !== 'avanti') throw new RuleError('La mano è finita: ora si danno le carte.');
      const s = structuredClone(state);
      s.dealer = (s.dealer + 1) % s.n;
      newDeal(s, createRng(ZERO_SEED, s.rng));
      return s;
    }
    if (state.phase !== 'play' || state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (action?.type === 'bussa'){
      if (state.bussato[seat]) throw new RuleError('Hai già bussato.');
      const b = bussate(state.hands[seat], state.options).find((x) => (x.valore ?? null) === (action.valore ?? null));
      if (!b) throw new RuleError('Con queste carte non puoi bussare.');
      const s = structuredClone(state);
      s.bussato[seat] = true;
      s.scoperte[seat] = s.hands[seat].slice();
      if (b.valore != null) s.matta = b.valore;
      s.bussate[teamOf(s, seat)] += b.scope;
      s.moveNo++;
      s.bussata = { seat, carte: s.hands[seat].slice(), scope: b.scope, ...(b.valore != null ? { valore: b.valore } : {}), n: s.moveNo };
      return s;
    }
    if (action?.type !== 'gioca' || !state.hands[seat].includes(action.card)) throw new RuleError('Non hai questa carta in mano.');
    const caps = prese(state, action.card);
    const take = Array.isArray(action.take) ? action.take : null;
    if (!take || (caps.length ? !caps.some((c) => same(c, take)) : take.length > 0)) throw new RuleError('Con questa carta non puoi prendere così.');
    const s = structuredClone(state);
    s.bussato[seat] = true;                                    // dopo la prima carta non si bussa più
    s.hands[seat].splice(s.hands[seat].indexOf(action.card), 1);
    s.scoperte[seat] = s.scoperte[seat].filter((c) => c !== action.card);
    const lastCard = s.stock.length === 0 && s.hands.every((h) => h.length === 0);
    // la matta dichiarata bussando vale quel numero anche nella frase della presa (la UI della Scopa legge last.valori)
    const valori = (action.card === MATTA || take.includes(MATTA)) && state.matta != null && state.matta !== 7 ? { [MATTA]: state.matta } : null;
    let sweep = false;
    if (take.length){
      s.table = s.table.filter((c) => !take.includes(c));
      s.won[teamOf(s, seat)].push(action.card, ...take);
      s.lastTaker = seat;
      if (action.card === MATTA || take.includes(MATTA)) s.matta = null;     // presa, la matta torna un sette
      sweep = s.table.length === 0 && !lastCard;
      if (sweep) s.sweeps[teamOf(s, seat)]++;
    } else s.table.push(action.card);
    s.moveNo++;
    s.last = { seat, card: action.card, take: take.slice(), sweep, n: s.moveNo, ...(valori ? { valori } : {}) };
    if (lastCard) finishDeal(s);
    else {
      if (s.hands.every((h) => h.length === 0)) dealHands(s);
      s.turn = (seat + 1) % s.n;
    }
    return s;
  },

  /** Le carte bussate sono di tutti (scoperte sul tavolo), il valore della matta l'ha detto chi ha bussato. Mai il
   *  mazzo, i mazzetti coperti o il generatore; a fine smazzata i mazzetti si contano in chiaro. */
  view(s, seat){
    const v = {
      phase: s.phase, turn: s.turn, dealer: s.dealer, seats: s.n, deal: s.dealNo,
      table: s.table, stockCount: s.stock.length,
      handCounts: s.hands.map((h) => h.length),
      wonCounts: s.won.map((w) => w.length),
      sweeps: s.sweeps, bussate: s.bussate, scores: s.scores, target: s.options.punti,
      rules: { presa: s.options.presa, bussate: s.options.bussate, piccola: true, grande: true, cirulla: true },
      teams: Array.from({ length: s.n }, (_, i) => teamOf(s, i)),
      scoperte: s.scoperte, matta: s.matta, bussata: s.bussata, mazziere: s.mazziere,
      last: s.last, summary: s.phase === 'play' ? null : s.summary,
      conto: s.phase === 'play' || !s.summary ? null : contoPrese(s.won, s.summary, s.summary.grande == null ? [] : s.won.map((_, t) => (t === s.summary.grande ? GRANDE : []))),
    };
    if (seat != null){ v.seat = seat; v.hand = s.hands[seat]; }
    return v;
  },

  pausa(s){
    return s.phase === 'play' && s.last?.take?.length ? (s.last.sweep ? PAUSA_SCOPA : PAUSA_PRESA) : 0;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'play' ? s.turn : null };
    return { over: true, turn: null, result: { points: s.scores, winners: [s.vince], draw: false, deals: s.dealNo, ...(s.summary?.cappotto != null ? { cappotto: true } : {}) } };
  },
};
