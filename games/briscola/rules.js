// Briscola · regole tradizionali (2 giocatori, 3 giocatori, 4 in coppia). Fonti: docs/gaming-hub/ricerca/carte-italiane.md.
// 40 carte; tre a testa e una scoperta sul tavolo che indica la briscola; non c'è obbligo di rispondere al seme;
// prende la briscola più alta, altrimenti la carta più alta del seme d'uscita; chi prende pesca per primo e gioca
// per primo; l'ultima carta pescata è la briscola scoperta. Punti: asso 11, tre 10, re 4, cavallo 3, fante 2
// (120 in tutto): in 2 e in 4 vince chi supera 60 e 60 pari è patta; in 3 vince chi ha più punti, e se i primi sono
// pari è patta.
// Posti in ordine di gioco (0, 1, 2…): nel gioco dal vivo si gira in senso antiorario. In quattro i compagni sono
// 0+2 e 1+3. In tre si toglie un due (variante: quale) e ognuno gioca per sé.
import { deck40, rankOf, suitOf, perSeme } from '../../packages/engine/src/cards.js';
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const POINTS = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 };
const STRENGTH = [0, 10, 1, 9, 2, 3, 4, 5, 6, 7, 8];   // forza di presa per valore: asso, tre, re, cavallo, fante, 7…2
export const cardPoints = (card) => POINTS[rankOf(card)] || 0;
export const teamOf = (state, seat) => (state.n === 4 ? seat % 2 : seat);
const teams = (n) => (n === 4 ? 2 : n);

/**
 * Il conto in chiaro a fine partita (01-voce-degli-utenti.md §6.1, voce 7: come al tavolo, a fine smazzata le prese si
 * contano a carte scoperte): per ogni parte le carte prese divise per seme (dalla più forte), quelle che valgono punti
 * (fanno) e i punti (n); totale: la somma, 120. L'interfaccia lo disegna e non conta niente.
 */
export function contoPrese(won){
  const parti = won.map((w) => ({ semi: perSeme(w, (r) => STRENGTH[r]), fanno: w.filter((c) => cardPoints(c) > 0).sort(), n: w.reduce((t, c) => t + cardPoints(c), 0) }));
  return { unita: 'punti', totale: parti.reduce((t, p) => t + p.n, 0), parti };
}

/** Chi prende la mano: indice dentro trick (carte in ordine di gioco). */
export function trickWinner(trick, briscolaSuit){
  let best = 0;
  for (let i = 1; i < trick.length; i++){
    const a = trick[best].card, b = trick[i].card;
    const sa = suitOf(a), sb = suitOf(b);
    if (sb === sa){ if (STRENGTH[rankOf(b)] > STRENGTH[rankOf(a)]) best = i; }
    else if (sb === briscolaSuit) best = i;
  }
  return best;
}

function finishTrick(s){
  const w = s.trick[trickWinner(s.trick, suitOf(s.briscola))].seat;
  s.won[teamOf(s, w)].push(...s.trick.map((t) => t.card));
  s.lastTrick = { cards: s.trick, winner: w };
  s.trick = [];
  // si pesca una carta a testa cominciando da chi ha preso; l'ultima del mazzo è la briscola scoperta
  if (s.stock.length) for (let k = 0; k < s.n; k++) s.hands[(w + k) % s.n].push(s.stock.shift());
  s.leader = w; s.turn = w;
  if (s.hands.every((h) => h.length === 0)){ s.phase = 'over'; s.turn = null; }
}

export default {
  id: 'briscola',
  name: 'Briscola',
  players: { allowed: [2, 3, 4] },
  options: {
    // In tre si gioca con 39 carte: per tradizione si toglie un due; quale cambia da tavolo a tavolo (WP: «il 2 di coppe
    // o fiori»; pagat: si toglie un 2. docs/gaming-hub/redesign/02-benchmark-regole.md §3.1).
    dueTolto: { default: 'C', values: ['D', 'C', 'S', 'B'], advanced: true, when: { seats: [3] },
      label: 'In tre: quale due si toglie?',
      names: { D: 'Il due di denari', C: 'Il due di coppe', S: 'Il due di spade', B: 'Il due di bastoni' },
      help: 'In tre si gioca con 39 carte, così ognuno ne ha lo stesso numero. Cambia solo quale carta resta fuori.' },
    // In quattro, all'ultima mano (mazzo finito) i compagni si mostrano le carte: uso diffuso, non universale (Briscola
    // Più: «i compagni si scambiano le carte per qualche istante»; WP: secondo gli usi, silenzio oppure scambio; 02 §3.1).
    carteDelCompagno: { default: true, values: [true, false], advanced: true, when: { seats: [4] },
      label: 'In quattro: all’ultima mano vedi le carte del compagno?',
      names: { true: 'Sì', false: 'No' },
      help: 'Sì: finito il mazzo vedi le carte del compagno e potete giocare d’accordo. No: ognuno vede solo le sue.' },
  },

  setup({ seats, options, rng }){
    let cards = deck40();
    if (seats === 3) cards = cards.filter((c) => c !== `${options.dueTolto}2`);
    const stock = shuffle(cards, rng);
    const hands = Array.from({ length: seats }, () => []);
    for (let r = 0; r < 3; r++) for (let p = 0; p < seats; p++) hands[p].push(stock.shift());
    const briscola = stock.shift();
    stock.push(briscola);                                  // resta scoperta sotto il mazzo: è l'ultima carta pescata
    return { n: seats, options, phase: 'play', stock, briscola, hands, trick: [], leader: 0, turn: 0,
      won: Array.from({ length: teams(seats) }, () => []), lastTrick: null };
  },

  legal(s, seat){
    if (s.phase !== 'play' || s.turn !== seat) return [];
    return s.hands[seat].map((card) => ({ type: 'gioca', card }));
  },

  apply(state, seat, action){
    if (state.phase !== 'play' || state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (action?.type !== 'gioca' || !state.hands[seat].includes(action.card)) throw new RuleError('Non hai questa carta in mano.');
    const s = structuredClone(state);
    s.hands[seat].splice(s.hands[seat].indexOf(action.card), 1);
    s.trick.push({ seat, card: action.card });
    if (s.trick.length === s.n) finishTrick(s);
    else s.turn = (seat + 1) % s.n;
    return s;
  },

  /**
   * seat null = tavolo comune (TV): nessuna carta in mano. I punti si contano alla fine, come al tavolo.
   * played: le carte delle prese chiuse, che tutti hanno visto sul tavolo, ordinate per nome e non per presa: dicono
   * quali carte sono uscite, non chi le ha prese. Mai il mazzo né le mani degli altri. A partita finita le prese si
   * contano in chiaro (conto, contoPrese): solo allora si sa chi ha preso che cosa.
   */
  view(s, seat){
    const over = s.phase === 'over';
    const v = {
      phase: s.phase, turn: s.turn, leader: s.leader, seats: s.n,
      briscola: s.briscola, stockCount: s.stock.length,
      trick: s.trick, lastTrick: s.lastTrick, played: s.won.flat().sort(),
      handCounts: s.hands.map((h) => h.length),
      wonCounts: s.won.map((w) => w.length),
      teams: Array.from({ length: s.n }, (_, i) => teamOf(s, i)),
    };
    if (over){ v.points = s.won.map((w) => w.reduce((t, c) => t + cardPoints(c), 0)); v.won = s.won; v.conto = contoPrese(s.won); }
    if (seat != null){
      v.seat = seat; v.hand = s.hands[seat];
      if (s.n === 4 && s.options.carteDelCompagno && s.stock.length === 0 && !over) v.partnerHand = s.hands[(seat + 2) % 4];
    }
    return v;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const points = s.won.map((w) => w.reduce((t, c) => t + cardPoints(c), 0));
    const top = Math.max(...points);
    const winners = points.flatMap((p, i) => (p === top ? [i] : []));
    return { over: true, turn: null, result: { points, winners: winners.length === 1 ? winners : [], draw: winners.length > 1 } };
  },
};
