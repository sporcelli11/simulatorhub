// Scopa · regole tradizionali (2 giocatori, 3 giocatori ognuno per sé, 4 in coppia: posti 0+2 e 1+3).
// Fonti verificate il 03/12/2026: https://www.pagat.com/fishing/scopa.html · https://it.wikipedia.org/wiki/Scopa_(gioco)
// · docs/gaming-hub/ricerca/carte-italiane.md (scheda 19).
// 40 carte; 3 a testa e 4 scoperte in tavola; finite le carte in mano se ne danno altre 3 finché il mazzo finisce.
// Si gioca una carta: prende la carta di pari valore (fante 8, cavallo 9, re 10) oppure, se non c'è, un gruppo di
// carte la cui somma è uguale. Chi svuota la tavola fa scopa (1 punto), ma non con l'ultima carta della smazzata.
// Le carte rimaste in tavola alla fine vanno a chi ha preso per ultimo. Punti di smazzata: carte, denari,
// settebello, primiera, più le scope. Partita a 11 (varianti 16 e 21).
//
// Punti in cui si segue la fonte (annotati perché non ovvi o diversi dalla richiesta iniziale):
// - PRESA OBBLIGATORIA: «If a played card captures anything, the player must make the capture» (pagat; così anche
//   la scheda di ricerca). Chi gioca una carta che può prendere deve prendere: «lasciare in tavola» (take vuoto) è
//   una mossa valida solo per le carte che non prendono niente. Resta libera la scelta di quale carta giocare.
// - CARTA UGUALE: se in tavola c'è una carta di pari valore si prende quella e non una somma; con più carte uguali
//   si sceglie quale (una sola).
// - PRIMIERA: serve almeno una carta per ogni seme; chi non ha un seme non può fare la primiera (pagat e Wikipedia).
//   In parità, o se nessuno ha i quattro semi, il punto non si assegna.
// - CARTE e DENARI: il punto va a chi ne ha più di tutti; in parità tra i primi non si assegna. In tre giocatori si
//   segue pagat (il maggior numero); Wikipedia scrive «almeno 14 in tre» e, in due, «almeno 21» carte e «almeno 6»
//   denari: l'esito è lo stesso, perché chi ne ha più di tutti da solo ne ha per forza almeno tante (con 40 carte in tre
//   almeno 14, in due almeno 21; con 10 denari in due almeno 6). Dubbio chiuso dall'audit del 18/12/2026
//   (docs/qa/audit-giochi/prese.md).
// - FINE PARTITA: vince chi a fine smazzata ha raggiunto il punteggio e ne ha più degli altri; se i primi sono
//   pari si gioca un'altra smazzata. Non c'è il «chiamarsi fuori» a metà smazzata (variante, non fatta).
// - TRE O QUATTRO RE in tavola alla distribuzione: si ridanno le carte (entrambe le fonti); è una variante
//   disattivabile (`treRe`). Wikipedia: punteggio 11 in due, 16 in tre, 21 a squadre; pagat: 11, oppure 16 o 21
//   per accordo. Qui 11 è il predefinito per tutti e si sceglie tra 11, 16 e 21.
//
// Posti in ordine di gioco (0, 1, 2…). Il mazziere gira a ogni smazzata; gioca per primo chi lo segue: alla prima
// smazzata il mazziere è l'ultimo posto, quindi comincia il posto 0.
//
// VARIANTI DEI PUNTI (spente di base; docs/gaming-hub/ricerca/varianti-regionali.md §2.2 e §4, rilette il 06/12/2026):
// - `reBello`: il re di denari vale un punto, come il settebello. pagat, «Some award an extra point to the player or
//   team that wins the King of coins/diamonds.»; Wikipedia, «Prima della partita si può decidere se metterlo in vigore
//   oppure no» (in Sicilia al posto della primiera: qui si aggiunge, non sostituisce). Stessa regola dello Scopone.
// - `napola`: chi ha asso, due e tre di denari fa tanti punti quanto è lunga la fila di denari che parte dall'asso
//   (pagat, «Some award additional points for a sequence of at least three consecutive coins/diamonds beginning with
//   the Ace»; Wikipedia la lega alla scopa d'assi). Stessa regola dello Scopone; il napoleone resta solo nello Scopone,
//   finché una fonte sulla scopa non dice quanto vale.
// - Primiera con le figure re 10, cavallo 9, fante 8 (pagat, Scopone: «in southern Italy»): la tabella PRIMIERA_FIGURE.
//   Qui il parametro delle funzioni (primiera, scoreDeal); l'opzione per ora è solo dello Scopone (`primiera`).
// Il calcolo sta qui e lo Scopone lo importa (re bello, napola, primiera): una funzione sola per i due giochi.
//
// DA FARE (giochi o varianti successive, qui NON implementati): scopa d'assi / asso pigliatutto, scopone e scopone
// scientifico, scopa di quindici, chiamarsi fuori, altri sistemi di calcolo della primiera (veneta, milanese).
import { deck40, rankOf, suitOf, IT_SUITS, perSeme } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const ZERO_SEED = '0'.repeat(32);       // serve solo alla firma di createRng: lo stato salvato decide tutto
export const PRIMIERA = Object.freeze({ 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 8: 10, 9: 10, 10: 10 });
// figure 10, 9, 8 (re, cavallo, fante): le altre carte come sopra
export const PRIMIERA_FIGURE = Object.freeze({ ...PRIMIERA, 8: 8, 9: 9, 10: 10 });
/** La tabella della primiera per le scelte della partita (opzione `primiera` dello Scopone: 'scalate' = 10, 9, 8). */
export const valoriPrimiera = (options) => (options?.primiera === 'scalate' ? PRIMIERA_FIGURE : PRIMIERA);
export const SETTEBELLO = 'D7';
export const RE_BELLO = 'D10';
export const teamOf = (state, seat) => ((state.n ?? state.seats) === 4 ? seat % 2 : seat);
const teams = (n) => (n === 4 ? 2 : n);
const sameCards = (a, b) => a.length === b.length && a.every((c, i) => c === b[i]);

/**
 * Prese possibili giocando card su table: elenco di gruppi (ognuno in ordine alfabetico). Se c'è una carta di pari
 * valore valgono solo le prese singole; altrimenti tutti i gruppi la cui somma è il valore della carta.
 */
export function captures(card, table){
  const v = rankOf(card);
  const equal = table.filter((c) => rankOf(c) === v).sort();
  if (equal.length) return equal.map((c) => [c]);
  const small = table.filter((c) => rankOf(c) < v).sort();
  const out = [];
  const walk = (from, left, acc) => {
    if (left === 0){ out.push(acc.slice()); return; }
    for (let k = from; k < small.length; k++){
      const r = rankOf(small[k]);
      if (r <= left){ acc.push(small[k]); walk(k + 1, left - r, acc); acc.pop(); }
    }
  };
  walk(0, v, []);
  return out;
}

/** Primiera di un mazzetto: la carta migliore per seme e il totale (null se manca un seme). valori: la tabella
 *  (PRIMIERA, oppure PRIMIERA_FIGURE con re, cavallo e fante a 10, 9, 8). */
export function primiera(cards, valori = PRIMIERA){
  const best = {};
  for (const c of cards){
    const s = suitOf(c);
    if (!best[s] || valori[rankOf(c)] > valori[rankOf(best[s])]) best[s] = c;
  }
  const complete = IT_SUITS.every((s) => best[s]);
  return { total: complete ? IT_SUITS.reduce((t, s) => t + valori[rankOf(best[s])], 0) : null, best };
}

/** Napola: lunghezza della fila di denari che parte dall'asso, se arriva almeno al tre; altrimenti 0. */
export function napolaOf(cards){
  let k = 0;
  while (k < 10 && cards.includes(`D${k + 1}`)) k++;
  return k >= 3 ? k : 0;
}

/** Indice del valore più alto se è uno solo, altrimenti null (parità: il punto non si assegna). */
function single(values){
  const top = Math.max(...values);
  const who = values.flatMap((v, i) => (v === top ? [i] : []));
  return who.length === 1 ? who[0] : null;
}

/**
 * Punti di una smazzata. won: mazzetti per squadra; sweeps: scope per squadra; options: le varianti della partita
 * (reBello, napola, primiera), spente se mancano. reBello: chi ha il re di denari se vale (altrimenti null); napola: la
 * lunghezza della fila di denari di ognuno (0 se non c'è o non vale).
 */
export function scoreDeal({ won, sweeps }, options = {}){
  const cards = won.map((w) => w.length);
  const coins = won.map((w) => w.filter((c) => suitOf(c) === 'D').length);
  const prime = won.map((w) => primiera(w, valoriPrimiera(options)));
  const primeTotals = prime.map((p) => p.total);
  const sette = won.findIndex((w) => w.includes(SETTEBELLO));
  const winners = {
    cards: single(cards),
    coins: single(coins),
    settebello: sette < 0 ? null : sette,
    primiera: primeTotals.every((t) => t == null) ? null : single(primeTotals.map((t) => t ?? -1)),
  };
  const rb = options.reBello ? won.findIndex((w) => w.includes(RE_BELLO)) : -1;
  const napola = won.map((w) => (options.napola ? napolaOf(w) : 0));
  const points = won.map((_, i) => sweeps[i] + Object.values(winners).filter((w) => w === i).length + (rb === i ? 1 : 0) + napola[i]);
  return { cards, coins, settebello: winners.settebello, primiera: primeTotals, primieraCards: prime.map((p) => p.best), sweeps: sweeps.slice(), winners,
    reBello: rb < 0 ? null : rb, napola, points };
}

/**
 * Il conto in chiaro a fine smazzata (01-voce-degli-utenti.md §6.1, voce 7): per ogni parte le carte prese divise per
 * seme, in ogni seme dalla carta migliore per la primiera (la prima è quella che conta); le carte che hanno fatto punto
 * (fanno: il settebello, le quattro della primiera vinta, il re bello e la fila della napola se valgono, e quelle che il
 * gioco aggiunge in altre); n: quante carte; totale: la somma, 40. L'interfaccia lo disegna e non conta niente.
 */
export function contoPrese(won, sum, altre = []){
  const parti = won.map((w, t) => {
    const varianti = [...(sum.reBello === t ? [RE_BELLO] : []), ...Array.from({ length: sum.napola?.[t] || 0 }, (_, i) => `D${i + 1}`)];
    const fanno = [...(sum.settebello === t ? [SETTEBELLO] : []), ...(sum.winners.primiera === t ? Object.values(sum.primieraCards[t]) : []), ...varianti, ...(altre[t] || [])];
    return { semi: perSeme(w, (r) => PRIMIERA[r] * 100 + r), fanno: [...new Set(fanno)].sort(), n: w.length };
  });
  return { unita: 'carte', totale: parti.reduce((t, p) => t + p.n, 0), parti };
}

/** Re bello e napola: le stesse opzioni (chiavi, domande, testi) nella Scopa e nello Scopone, spente di base. */
export const OPZIONE_RE_BELLO = Object.freeze({ default: false, values: [false, true], advanced: true,
  label: 'Vale il re bello?', names: { false: 'No', true: 'Sì' },
  help: 'Con «Sì» chi prende il re di denari fa un punto, come per il settebello.' });
export const OPZIONE_NAPOLA = Object.freeze({ default: false, values: [false, true], advanced: true,
  label: 'Vale la napola?', names: { false: 'No', true: 'Sì' },
  help: 'Con «Sì» chi prende l’asso, il due e il tre di denari fa un punto per ogni carta di denari in fila a partire dall’asso.' });

function dealHands(s){
  const first = (s.dealer + 1) % s.n;
  for (let r = 0; r < 3; r++) for (let k = 0; k < s.n; k++) s.hands[(first + k) % s.n].push(s.stock.shift());
}

/** Nuova smazzata: mescola con il generatore dato e salva il suo stato per la smazzata successiva. */
function newDeal(s, rng){
  let stock, table;
  do {
    stock = shuffle(deck40(), rng);
    table = stock.slice(3 * s.n, 3 * s.n + 4);
  } while (s.options.treRe && table.filter((c) => rankOf(c) === 10).length >= 3);
  s.stock = stock;
  s.hands = Array.from({ length: s.n }, () => []);
  dealHands(s);
  s.table = s.stock.splice(0, 4);
  s.won = Array.from({ length: teams(s.n) }, () => []);
  s.sweeps = Array(teams(s.n)).fill(0);
  s.lastTaker = null; s.last = null; s.summary = null;
  s.phase = 'play'; s.turn = (s.dealer + 1) % s.n;
  s.dealNo++;
  s.rng = rng.state();
}

function finishDeal(s){
  let rest = null;
  if (s.table.length && s.lastTaker != null){
    rest = { seat: s.lastTaker, cards: s.table };
    s.won[teamOf(s, s.lastTaker)].push(...s.table);
    s.table = [];
  }
  const sum = scoreDeal({ won: s.won, sweeps: s.sweeps }, s.options);
  s.scores = s.scores.map((p, i) => p + sum.points[i]);
  s.summary = { ...sum, rest, deal: s.dealNo };
  s.turn = null;
  const top = Math.max(...s.scores);
  const first = s.scores.flatMap((p, i) => (p === top ? [i] : []));
  s.phase = top >= s.options.punti && first.length === 1 ? 'over' : 'smazzata';
}

/** Quanto resta in vista la presa intera prima di andare a chi l'ha fatta (Scopa e Scopone: rules.pausa e ui.frames
 *  usano gli stessi numeri): 0,9 s, e 1,6 s per la scopa, che ha la sua scena. Prima erano 1,5 s e 2,2 s: sul telefono
 *  sembrava che il gioco si fermasse (commento dell'utente del 10/12). Il ritmo «calmo» le raddoppia (coda.js). */
export const PAUSA_PRESA = 900;
export const PAUSA_SCOPA = 1600;

/** Le scelte della Scopa: le altre scope (Scopa a 15) le riprendono e cambiano solo quello che serve. */
export const OPZIONI_SCOPA = Object.freeze({
  punti: { default: 11, values: [11, 16, 21], advanced: false,
    label: 'Si gioca fino a', names: { 11: '11 punti', 16: '16 punti', 21: '21 punti' },
    help: 'Con più punti si gioca più a lungo.' },
  treRe: { default: true, values: [true, false], advanced: true,
    label: 'Che cosa si fa se all’inizio in tavola ci sono tre o quattro re?', names: { true: 'Si ridanno le carte', false: 'Si gioca lo stesso' },
    help: 'Se fra le 4 carte scoperte all’inizio ci sono tre o quattro re, si rimescola e si ridanno le carte.' },
  // le stesse dello Scopone (vedi in testa): la regola è la stessa, e lo Scopone le importa da qui
  reBello: OPZIONE_RE_BELLO,
  napola: OPZIONE_NAPOLA,
});

/**
 * Il gioco della scopa con un modo di prendere dato (Scopa a 15: games/scopa-15/rules.js). prese(carta, tavola,
 * options) → i gruppi che la carta può prendere (ognuno in ordine alfabetico); se l'elenco non è vuoto si deve prendere
 * uno di quelli. Il resto (carte, scope, punti, fine) è la scopa di sempre. Di base: la Scopa.
 */
export function creaScopa({ id = 'scopa', name = 'Scopa', options = OPZIONI_SCOPA, prese = (card, table) => captures(card, table) } = {}){
  return {
  id,
  name,
  players: { allowed: [2, 3, 4] },
  options,

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'play', dealer: seats - 1, turn: 0, dealNo: 0, moveNo: 0,
      stock: [], hands: [], table: [], won: [], sweeps: [], lastTaker: null, last: null,
      scores: Array(teams(seats)).fill(0), summary: null, rng: null };
    newDeal(s, rng);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'smazzata') return [{ type: 'avanti' }];
    if (s.phase !== 'play' || s.turn !== seat) return [];
    return s.hands[seat].flatMap((card) => {
      const caps = prese(card, s.table, s.options);
      return caps.length ? caps.map((take) => ({ type: 'gioca', card, take })) : [{ type: 'gioca', card, take: [] }];
    });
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
    if (action?.type !== 'gioca' || !state.hands[seat].includes(action.card)) throw new RuleError('Non hai questa carta in mano.');
    const caps = prese(action.card, state.table, state.options);
    const take = Array.isArray(action.take) ? action.take : null;
    if (!take || (caps.length ? !caps.some((c) => sameCards(c, take)) : take.length > 0)) throw new RuleError('Con questa carta non puoi prendere così.');
    const s = structuredClone(state);
    s.hands[seat].splice(s.hands[seat].indexOf(action.card), 1);
    const lastCard = s.stock.length === 0 && s.hands.every((h) => h.length === 0);
    let sweep = false;
    if (take.length){
      s.table = s.table.filter((c) => !take.includes(c));
      s.won[teamOf(s, seat)].push(action.card, ...take);
      s.lastTaker = seat;
      sweep = s.table.length === 0 && !lastCard;        // l'ultima carta della smazzata non fa mai scopa
      if (sweep) s.sweeps[teamOf(s, seat)]++;
    } else s.table.push(action.card);
    s.moveNo++;
    s.last = { seat, card: action.card, take: take.slice(), sweep, n: s.moveNo };
    if (lastCard) finishDeal(s);
    else {
      if (s.hands.every((h) => h.length === 0)) dealHands(s);
      s.turn = (seat + 1) % s.n;
    }
    return s;
  },

  /**
   * seat null = tavolo comune (TV): nessuna carta in mano. Mai il mazzo, i mazzetti coperti o il generatore. A fine
   * smazzata i mazzetti si contano in chiaro (conto, contoPrese), come al tavolo vero.
   */
  view(s, seat){
    const v = {
      phase: s.phase, turn: s.turn, dealer: s.dealer, seats: s.n, deal: s.dealNo,
      table: s.table, stockCount: s.stock.length,
      handCounts: s.hands.map((h) => h.length),
      wonCounts: s.won.map((w) => w.length),
      sweeps: s.sweeps, scores: s.scores, target: s.options.punti,
      rules: { reBello: !!s.options.reBello, napola: !!s.options.napola, ...(s.options.presa ? { presa: s.options.presa } : {}) },
      teams: Array.from({ length: s.n }, (_, i) => teamOf(s, i)),
      last: s.last, summary: s.phase === 'play' ? null : s.summary,
      conto: s.phase === 'play' || !s.summary ? null : contoPrese(s.won, s.summary),
    };
    if (seat != null){ v.seat = seat; v.hand = s.hands[seat]; }
    return v;
  },

  /** Studio «Dove e contro chi» (07/12, P2): dopo una presa i telefoni la mostrano 1,5 s (la scopa 2,2 s, ui.js
   *  frames): il computer non gioca sopra la presa di chi ha appena giocato. */
  pausa(s){
    return s.phase === 'play' && s.last?.take?.length ? (s.last.sweep ? PAUSA_SCOPA : PAUSA_PRESA) : 0;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'play' ? s.turn : null };
    const top = Math.max(...s.scores);
    return { over: true, turn: null, result: { points: s.scores, winners: [s.scores.indexOf(top)], draw: false, deals: s.dealNo } };
  },
  };
}

export default creaScopa();
