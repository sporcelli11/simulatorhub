// Rubamazzo · avversario del computer. Vede soltanto la propria vista (view): la sua mano, la tavola, la carta in cima a
// ogni mazzetto e quante carte ha ogni mazzetto. Non può barare.
// «facile» sceglie spesso a caso; «normale» ruba il mazzetto più grosso, altrimenti prende, e scarta la carta che
// regala meno; «bravo» pesa anche il rischio che il suo mazzetto venga rubato: conta le carte del valore che metterebbe
// in cima che non vede ancora (in mano, in tavola, in cima ai mazzetti).
import { rankOf } from '../../packages/engine/src/cards.js';

/** Quante carte di valore v non si vedono (possono essere in mano agli altri o nel mazzo). */
function unseen(view, v, also = []){
  const seen = [...(view.hand || []), ...view.table, ...view.piles.map((p) => p.top).filter(Boolean), ...also];
  return Math.max(0, 4 - new Set(seen.filter((c) => rankOf(c) === v)).size);
}

function evaluate(view, a, level){
  const me = view.seat, v = rankOf(a.card);
  const mine = view.piles[me]?.count || 0;
  const others = view.handCounts.reduce((t, c, i) => t + (i === me ? 0 : c), 0);
  let gain = 0, after = mine;
  if (a.ruba != null){
    const n = view.piles[a.ruba].count;
    gain = n + 1 + n * 0.6;                            // le carte prese e quelle tolte all'avversario
    after = mine + n + 1;
  } else if (a.take.length){
    gain = a.take.length + 1;
    after = mine + a.take.length + 1;
  }
  let score = gain;
  if (after > 0 && (a.ruba != null || a.take.length) && others > 0){
    // il mio mazzetto avrà in cima una carta di valore v: chi ne ha un'altra me lo ruba
    const free = unseen(view, v, [a.card, ...a.take]);
    score -= level === 'bravo' ? after * (free / 4) * 0.5 : (free ? after * 0.15 : 0);
  }
  if (!a.take.length && a.ruba == null){
    // lascio in tavola: meglio una carta che nessuno può prendere, e che non ha lo stesso valore della mia cima
    const free = unseen(view, v, [a.card]);
    score -= level === 'bravo' ? free * 0.5 : (free ? 1 : 0);
    if (view.piles[me]?.top && rankOf(view.piles[me].top) === v) score -= 0.5;    // la tengo: difende il mio mazzetto
    score -= v * 0.01;
  }
  return score;
}

/** Sceglie una mossa. rnd: funzione che dà un numero in [0, 1) (per le prove si passa un generatore fisso). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1 || legal[0].type !== 'gioca') return legal[0];
  if (level === 'facile' && rnd() < 0.45) return legal[Math.floor(rnd() * legal.length)];
  let best = legal[0], top = -Infinity;
  for (const a of legal){
    const s = evaluate(view, a, level);
    if (s > top){ top = s; best = a; }
  }
  return best;
}
