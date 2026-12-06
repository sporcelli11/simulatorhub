// Tressette · avversario del computer. Vede soltanto la propria vista (view), mai lo stato completo: non può barare.
// «facile» gioca spesso a caso; «normale» segue le regole pratiche (accusa sempre, incassa le carte sicure, esce di
// liscio dal seme lungo, carica il compagno che prende, non regala assi, tre e due agli avversari, risponde al busso
// del compagno con la sua carta più alta); «bravo» in più ricorda le carte uscite nelle prese di questa smazzata
// (view.played, carte che tutti hanno visto) per sapere quali carte sono ormai le più alte del loro seme.
import { rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { ORDER, STRENGTH, thirdsOf, trickWinner } from './rules.js';

const str = (c) => STRENGTH[rankOf(c)];
const maxBy = (list, f) => list.reduce((b, x) => (f(x) > f(b) ? x : b), list[0]);
const isHonour = (c) => rankOf(c) <= 3;          // asso, due, tre: le carte che fanno le prese

/** La carta è la più alta ancora in gioco del suo seme: tutte le più forti sono in mano mia o già viste. */
const isMaster = (card, seen) => ORDER.slice(0, ORDER.indexOf(rankOf(card))).every((r) => seen.has(`${suitOf(card)}${r}`));

function leadCard(view, cards, seen){
  const hand = view.hand || [];
  const len = (s) => hand.filter((c) => suitOf(c) === s).length;
  return maxBy(cards, (c) => {
    const th = thirdsOf(c), s = suitOf(c);
    // carta sicura: si incassa, prima quelle che portano punti con sé (l'asso) e quelle dei semi lunghi
    if (isMaster(c, seen)) return 20 + th * 2 + len(s) * 0.3 + str(c) * 0.05;
    // liscio dal seme lungo: costringe gli altri a rispondere e lascia al compagno la possibilità di prendere
    if (th === 0) return 8 + len(s) * 0.8 - str(c) * 0.2;
    // asso, due, tre o figura che non è la più alta: uscirne la regala a chi ha la carta sopra
    return 2 - th * 2 - (isHonour(c) ? 2 : 0) - str(c) * 0.2 + len(s) * 0.2;
  });
}

function followCard(view, cards, seen){
  const trick = view.trick, n = view.seats;
  const lead = suitOf(trick[0].card);
  const best = trick[trickWinner(trick)];
  const last = trick.length === n - 1;
  const partnerWinning = n === 4 && view.teams[best.seat] === view.teams[view.seat];
  const onTable = trick.reduce((t, x) => t + thirdsOf(x.card), 0);
  const follows = suitOf(cards[0]) === lead;
  const beats = (c) => suitOf(c) === lead && str(c) > str(best.card);
  const partnerSafe = partnerWinning && (last || isMaster(best.card, seen));

  // il compagno è uscito bussando: vuole la mia carta più alta di quel seme
  if (n === 4 && trick[0].seat === (view.seat + 2) % 4 && trick[0].segnale === 'busso' && follows && !partnerSafe) return maxBy(cards, str);

  // per ogni carta: probabilità che la presa sia nostra, punti in gioco (in terzi), forza che si consuma
  return maxBy(cards, (c) => {
    let p;
    if (beats(c)) p = last || isMaster(c, seen) ? 1 : 0.55;
    else if (partnerWinning) p = partnerSafe ? 1 : 0.5;
    else p = last ? 0 : n === 4 && trick.length === 1 ? 0.3 : 0.15;
    const stake = onTable + thirdsOf(c) + (p === 1 && beats(c) ? 0.5 : 0);   // chi prende esce: un piccolo vantaggio
    const spend = (isMaster(c, seen) ? 1.2 : 0) + (rankOf(c) === 3 || rankOf(c) === 2 ? 0.6 : 0) + str(c) * 0.02;
    return (2 * p - 1) * stake - spend;
  });
}

/** Segnale di chi esce, sempre vero: volo con l'ultima carta del seme; busso se ho il due o l'asso ma non il tre. */
function signal(view, card, legal){
  const opts = legal.filter((a) => a.type === 'gioca' && a.card === card && a.segnale);
  if (!opts.length) return null;
  const volo = opts.find((a) => a.segnale === 'volo');
  if (volo) return volo;
  const mine = (view.hand || []).filter((c) => suitOf(c) === suitOf(card)).map(rankOf);
  if (thirdsOf(card) === 0 && !mine.includes(3) && (mine.includes(2) || mine.includes(1))) return opts.find((a) => a.segnale === 'busso') || null;
  return null;
}

/**
 * Chiamarsi fuori (variante `fuori`): il computer conta, come a memoria al tavolo, i punti della sua parte con quello
 * che tutti hanno visto. Le prese chiuse (view.played, in ordine) si rifanno una per una: la prima la apre chi segue
 * il mazziere, le altre chi ha preso la precedente. Si chiama fuori solo se il conto arriva di sicuro al punteggio.
 */
export function puntiFuori(view){
  const n = view.seats, team = view.teams[view.seat], played = view.played || [];
  let leader = (view.dealer + 1) % n, thirds = 0;
  for (let i = 0; i + n <= played.length; i += n){
    const trick = played.slice(i, i + n).map((card) => ({ card }));
    const winner = (leader + trickWinner(trick)) % n;
    if (view.teams[winner] === team) thirds += trick.reduce((t, x) => t + thirdsOf(x.card), 0);
    leader = winner;
  }
  const accuse = (view.accuse || []).filter((a) => a.team === team).reduce((t, a) => t + a.points, 0)
    + (view.pending || []).reduce((t, a) => t + a.points, 0);
  return view.scores[team] + Math.floor(thirds / 3) + accuse;
}

/** Sceglie una mossa. rnd: funzione che dà un numero in [0, 1) (per le prove si passa un generatore fisso). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  const service = legal.find((a) => a.type === 'avanti');
  if (service) return service;
  const accusa = legal.find((a) => a.type === 'accusa');           // accusare porta sempre punti
  if (accusa) return accusa;
  const fuori = legal.find((a) => a.type === 'fuori');
  if (fuori && level !== 'facile' && puntiFuori(view) >= view.target) return fuori;
  const plain = legal.filter((a) => a.type === 'gioca' && !a.segnale);
  if (!plain.length) return legal[0];
  if (level === 'facile' && rnd() < 0.45) return plain[Math.floor(rnd() * plain.length)];
  const seen = new Set([...(view.hand || []), ...view.trick.map((t) => t.card)]);
  if (level === 'bravo') for (const c of view.played || []) seen.add(c);
  const cards = plain.map((a) => a.card);
  const card = cards.length === 1 ? cards[0] : view.trick.length ? followCard(view, cards, seen) : leadCard(view, cards, seen);
  return (level !== 'facile' && !view.trick.length && signal(view, card, legal)) || plain.find((a) => a.card === card);
}
