// Cirulla · avversario del computer. Vede soltanto la propria vista e le mosse valide: non può barare.
// Bussa sempre quando può (le scope delle bussate valgono più di qualunque presa), con la matta al valore che fa più
// scope e, a parità, all'asso se in tavola l'asso prende tutto. Nel gioco segue la Scopa (games/scopa/bot.js): valore
// delle carte prese, la scopa, il rischio di lasciare una scopa a chi gioca dopo; in più piccola e grande di denari e
// l'asso che prende tutto.
import { rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { worth } from '../scopa/bot.js';
import { GRANDE, MATTA } from './rules.js';

/** Quanto vale una carta nel mazzetto della Cirulla: quella della Scopa, più denari bassi (piccola) e figure di denari. */
export function valoreCarta(card){
  let w = worth(card);
  if (suitOf(card) === 'D' && rankOf(card) <= 6) w += 1.2;
  if (GRANDE.includes(card)) w += 1.6;
  return w;
}

/** I valori delle carte che prendono tutta la tavola rest: la somma, il complemento a 15, l'asso se non c'è un asso. */
export function valoriTutto(rest, vale){
  const sum = rest.reduce((t, c) => t + vale(c), 0), out = new Set();
  if (sum <= 10) out.add(sum);
  if (sum < 15 && 15 - sum <= 10) out.add(15 - sum);
  if (!rest.some((c) => vale(c) === 1)) out.add(1);
  return [...out];
}

function evaluate(view, a, level){
  const vale = (c) => (c === MATTA && view.matta != null ? view.matta : rankOf(c));
  const taking = a.take.length > 0;
  const rest = taking ? view.table.filter((c) => !a.take.includes(c)) : [...view.table, a.card];
  const lastCard = view.stockCount === 0 && view.handCounts.reduce((x, y) => x + y, 0) === 1;
  let v = 0;
  if (taking){
    for (const c of [a.card, ...a.take]) v += valoreCarta(c);
    if (!rest.length && !lastCard) v += 12;
  } else v -= valoreCarta(a.card) - 0.4 + rankOf(a.card) * 0.02;
  if (rest.length && !lastCard){
    const visti = [...view.table, ...(view.hand || []), ...(view.scoperte || []).flat()];
    for (const x of valoriTutto(rest, vale)){
      const fuori = Math.max(0, 4 - visti.filter((c) => vale(c) === x).length);
      v -= level === 'bravo' ? (fuori ? 1.5 + fuori * 1.5 : 0) : 4;
    }
    for (const c of rest) if (valoreCarta(c) > 3) v -= 1.5;
  }
  return v;
}

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1 || legal[0].type === 'avanti') return legal[0];
  const buss = legal.filter((a) => a.type === 'bussa');
  if (buss.length){
    // la bussata che fa più scope: la stessa lista del motore, qui ricostruita dalla mano che si vede
    const scopeDi = (a) => {
      const r = (view.hand || []).map((c) => (c === MATTA && a.valore != null ? a.valore : rankOf(c)));
      return r[0] === r[1] && r[1] === r[2] ? 10 : 3;
    };
    const asso = view.table.length > 0 && !view.table.some((c) => rankOf(c) === 1);
    return buss.slice().sort((x, y) => scopeDi(y) - scopeDi(x) || ((y.valore === 1 && asso) - (x.valore === 1 && asso)))[0];
  }
  if (level === 'facile' && rnd() < 0.45) return legal[Math.floor(rnd() * legal.length)];
  let best = legal[0], top = -Infinity;
  for (const a of legal){
    const v = evaluate(view, a, level);
    if (v > top){ top = v; best = a; }
  }
  return best;
}
