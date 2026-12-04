// Burraco · avversario del computer. Vede soltanto la propria vista (view), mai lo stato completo: non può barare.
// Regole pratiche: raccoglie il monte solo se le carte gli servono (e il monte di una carta solo se la usa subito);
// cala e attacca quando può, tenendo da parte le matte per i giochi lunghi, il burraco e il pozzetto; va a pozzetto e
// chiude appena può; scarta la carta che gli serve meno e che non si attacca ai giochi degli avversari.
// «facile» sbaglia spesso di proposito; «normale» e «bravo» seguono le regole; «bravo» pesa anche i punti in mano
// quando gli avversari possono chiudere.
import { meldInfo, groupInfo, seqInfo, isWild, rankOf, cardPoints, sumPoints } from './rules.js';

const sameMeld = (m, info) => info && info.kind === m.kind && (m.kind === 'gruppo' ? info.rank === m.rank : info.suit === m.suit);
/** La carta c si attacca al gioco m? (stesse regole del tavolo, sulle carte visibili) */
function fits(m, cards){
  const all = [...m.cards, ...cards];
  return sameMeld(m, m.kind === 'gruppo' ? groupInfo(all) : seqInfo(all));
}

/** Quante carte della mano formano un gioco insieme a c (stima veloce). */
function partners(c, hand){
  if (isWild(c)) return 2;
  const r = rankOf(c);
  let n = 0;
  for (const x of hand){
    if (x === c || isWild(x)) continue;
    if (rankOf(x) === r) n += 1;
    else if (x[0] === c[0]){
      const d = Math.abs(rankOf(x) - r);
      if (d === 1 || (r === 1 && rankOf(x) === 13) || (r === 13 && rankOf(x) === 1)) n += 1;
      else if (d === 2) n += 0.6;
    }
  }
  return n;
}

function chooseDraw(view, legal, level, rnd){
  const pesca = legal.find((a) => a.type === 'pesca'), racc = legal.find((a) => a.type === 'raccogli');
  if (!racc) return pesca || legal[0];
  if (!pesca) return racc;
  if (level === 'facile' && rnd() < 0.3) return rnd() < 0.5 ? racc : pesca;
  const hand = view.hand || [], team = view.teams[view.seat];
  const own = view.melds.filter((m) => m.team === team);
  const usable = (c) => own.some((m) => fits(m, [c])) || partners(c, hand) >= 2 || (partners(c, hand) >= 1 && hand.some(isWild));
  if (view.pile.length === 1){
    const c = view.pile[0];
    return !isWild(c) && (own.some((m) => fits(m, [c])) || partners(c, hand) >= 2) ? racc : pesca;
  }
  let gain = 0;
  for (const c of view.pile) gain += isWild(c) ? 2 : usable(c) ? 1.2 : -0.35;
  return gain >= 1.5 ? racc : pesca;
}

function meldValue(view, a){
  const hand = view.hand || [], team = view.teams[view.seat];
  const taken = view.pozzetto[team] != null;
  const n = a.cards.length, left = hand.length - n;
  let v = n * 2 + sumPoints(a.cards) * 0.02;
  let wildNow, wildBefore = false, before = 0, after;
  if (a.type === 'attacca'){
    const m = view.melds.find((x) => x.id === a.meld);
    before = m.cards.length; after = before + n;
    wildBefore = !!meldInfo(m.cards)?.wild;
    wildNow = !!meldInfo([...m.cards, ...a.cards])?.wild;
  } else { after = n; wildNow = !!meldInfo(a.cards)?.wild; }
  if (before < 7 && after >= 7) v += wildNow ? 14 : 22;              // nasce un burraco
  if (wildNow && !wildBefore) v -= left <= 1 ? 1 : before >= 4 ? 10 : 7;   // la matta si spende solo se serve
  if (left === 0) v += 30;                                             // pozzetto al volo
  if (left === 1 && taken) v += 40;                                    // poi chiude con l'ultima carta
  return v;
}

function chooseDiscard(view, discards, level, rnd){
  const hand = view.hand || [], team = view.teams[view.seat];
  const theirs = view.melds.filter((m) => m.team !== team);
  const own = view.melds.filter((m) => m.team === team);
  const danger = theirs.some((m) => m.cards.length >= 7) && view.pozzetto.some((p, t) => t !== team && p != null);
  if (level === 'facile' && rnd() < 0.35){
    const plain = discards.filter((a) => !isWild(a.card));
    const pool = plain.length ? plain : discards;
    return pool[Math.floor(rnd() * pool.length)];
  }
  let best = discards[0], low = Infinity;
  for (const a of discards){
    const c = a.card;
    let keep = partners(c, hand) * 3.5;
    if (isWild(c)) keep += 60;
    if (own.some((m) => fits(m, [c]))) keep += 5;
    if (theirs.some((m) => fits(m, [c]))) keep += 25;                // non regalare carte agli avversari
    keep -= cardPoints(c) * (danger || level === 'bravo' ? 0.25 : 0.08);  // a parità, via le carte che pesano di più
    keep += rnd() * 0.01;
    if (keep < low){ low = keep; best = a; }
  }
  return best;
}

/** Sceglie una mossa tra quelle valide. rnd: funzione che dà un numero in [0, 1) (nelle prove un generatore fisso). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1) return legal[0];
  const avanti = legal.find((a) => a.type === 'avanti');
  if (avanti) return avanti;
  if (legal.some((a) => a.type === 'pesca' || a.type === 'raccogli')) return chooseDraw(view, legal, level, rnd);
  const melds = legal.filter((a) => a.type === 'cala' || a.type === 'attacca');
  const discards = legal.filter((a) => a.type === 'scarta');
  let best = null, top = 0;
  for (const a of melds){
    const v = meldValue(view, a);
    if (v > top){ top = v; best = a; }
  }
  if (best && !(level === 'facile' && top < 25 && rnd() < 0.3)) return best;
  if (discards.length) return chooseDiscard(view, discards, level, rnd);
  return best || legal[0];
}
