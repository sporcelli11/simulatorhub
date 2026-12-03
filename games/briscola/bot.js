// Briscola · avversario del computer. Vede soltanto la propria vista (view), mai lo stato completo: non può barare.
// Tre livelli con la stessa logica di base: «facile» sceglie spesso a caso, «normale» segue le regole pratiche
// (non sprecare carichi e briscole, prendere quando conviene), «bravo» conta anche le carte uscite.
import { rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { cardPoints, trickWinner } from './rules.js';

const STRENGTH = [0, 10, 1, 9, 2, 3, 4, 5, 6, 7, 8];
const cost = (card, bs) => cardPoints(card) * 2 + (suitOf(card) === bs ? 12 : 0) + STRENGTH[rankOf(card)] * 0.2;

/** Sceglie una mossa. rnd: funzione che dà un numero in [0, 1) (per le prove si passa un generatore fisso). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1) return legal[0];
  if (level === 'facile' && rnd() < 0.45) return legal[Math.floor(rnd() * legal.length)];
  const bs = suitOf(view.briscola);
  const cards = legal.map((a) => a.card);
  const cheapest = (list) => list.slice().sort((a, b) => cost(a, bs) - cost(b, bs))[0];
  const pick = (card) => legal.find((a) => a.card === card);
  const trick = view.trick;

  if (trick.length === 0){
    // di mano: la carta che costa meno; il «bravo» evita di uscire con un carico anche se è l'unica non briscola
    const plain = cards.filter((c) => suitOf(c) !== bs && cardPoints(c) < 10);
    return pick(cheapest(plain.length ? plain : cards));
  }
  const onTable = trick.reduce((t, x) => t + cardPoints(x.card), 0);
  const winningNow = trick[trickWinner(trick, bs)].seat;
  const partnerWinning = view.seats === 4 && view.teams[winningNow] === view.teams[view.seat];
  const last = trick.length === view.seats - 1;
  const wins = cards.filter((c) => trickWinner([...trick, { seat: view.seat, card: c }], bs) === trick.length);

  if (partnerWinning){
    // il compagno sta prendendo: se sono l'ultimo carico, altrimenti scarto senza regalare
    if (last){ const load = cards.filter((c) => suitOf(c) !== bs).sort((a, b) => cardPoints(b) - cardPoints(a))[0]; if (load && cardPoints(load) > 0) return pick(load); }
    return pick(cheapest(cards));
  }
  if (wins.length){
    const noTrump = wins.filter((c) => suitOf(c) !== bs);
    // prendere senza briscola conviene quasi sempre: da ultimo con la carta più ricca, altrimenti con la più forte
    if (noTrump.length){
      const best = last ? noTrump.sort((a, b) => cardPoints(b) - cardPoints(a))[0] : noTrump.sort((a, b) => STRENGTH[rankOf(b)] - STRENGTH[rankOf(a)])[0];
      if (last || onTable > 0 || cardPoints(best) < 10) return pick(best);
    }
    // con la briscola solo se sul tavolo c'è abbastanza (soglia più bassa a fine partita)
    const need = view.stockCount === 0 ? 3 : level === 'bravo' ? 7 : 10;
    if (onTable >= need) return pick(cheapest(wins));
  }
  // non prendo: scarto la carta che vale meno
  const losers = cards.filter((c) => !wins.includes(c));
  return pick(cheapest(losers.length ? losers : cards));
}
