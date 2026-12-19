// Briscola · avversario del computer. Vede soltanto la propria vista (view), mai lo stato completo: non può barare.
// «facile» quasi una volta su due (45%) gioca una carta a caso; le altre usa le regole pratiche (regolePratiche): non
// sprecare carichi e briscole, prendere quando sul tavolo c'è abbastanza, caricare il compagno che prende quando gioca
// per ultimo, non regalare un carico agli avversari se si può prendere con una briscola piccola (audit del 18/12/2026).
// «normale» e «bravo» usano le stesse regole pratiche (finché c'è il mazzo il «bravo» prende con la briscola
// già da 7 punti sul tavolo, gli altri da 10) e in quattro, con almeno una carta sul tavolo, le convenzioni della coppia
// (coppia). Le carte delle prese chiuse (view.played) servono in due punti. In coppia, per sapere se qualcuno può ancora
// battere la carta del compagno: il «normale» ricorda le briscole e i carichi (assi e tre), il «bravo» tutte. In finale,
// solo per il «bravo» a mazzo finito in due o in quattro: prova i modi in cui le carte che non vede possono essere divise
// e cambia la carta scelta con le regole di sopra solo se con un'altra la sua squadra fa in media più di un punto in più.
// In quattro, quando la presa è del compagno, superarlo ha limiti (OVERTAKE_MARGIN, 4 punti). Nelle convenzioni, tra due
// carichi, quello che lo supera solo se ha almeno 4 punti più del più ricco che non lo supera. In finale la ricerca
// cambia la carta delle convenzioni con una che lo supera solo se porta in media almeno 4 punti più della migliore che
// non lo supera, e da ultimo mai con la briscola; da terzo il limite non vale se l'avversario dopo ha di sicuro una
// carta che batte quella del compagno (allora superarlo è difendere la presa).
// Quando i modi sono più di MAX_DEALS, quando le posizioni da guardare sono più di SEARCH_BUDGET e in tre, resta la carta
// scelta con le regole.
import { deck40, rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { cardPoints, trickWinner } from './rules.js';

const STRENGTH = [0, 10, 1, 9, 2, 3, 4, 5, 6, 7, 8];
const cost = (card, bs) => cardPoints(card) * 2 + (suitOf(card) === bs ? 12 : 0) + STRENGTH[rankOf(card)] * 0.2;
const cheapest = (list, bs) => list.slice().sort((a, b) => cost(a, bs) - cost(b, bs))[0];
/** La carta c, giocata dopo w che sta prendendo, prende lei. */
const beats = (c, w, bs) => (suitOf(c) === suitOf(w) ? STRENGTH[rankOf(c)] > STRENGTH[rankOf(w)] : suitOf(c) === bs);

/** Sceglie una mossa. rnd: funzione che dà un numero in [0, 1) (per le prove si passa un generatore fisso). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1) return legal[0];
  if (level === 'facile' && rnd() < 0.45) return legal[Math.floor(rnd() * legal.length)];
  const cards = legal.map((a) => a.card);
  if (level === 'facile') return legal.find((a) => a.card === regolePratiche(view, cards, level));
  const preferred = coppia(view, cards, level);
  const card = (level === 'bravo' && finale(view, cards, preferred)) || preferred;
  return legal.find((a) => a.card === card);
}

function regolePratiche(view, cards, level){
  const bs = suitOf(view.briscola);
  const trick = view.trick;
  if (trick.length === 0){
    // di mano: la carta che costa meno, evitando briscole e carichi se si può
    const plain = cards.filter((c) => suitOf(c) !== bs && cardPoints(c) < 10);
    return cheapest(plain.length ? plain : cards, bs);
  }
  const onTable = trick.reduce((t, x) => t + cardPoints(x.card), 0);
  const winningNow = trick[trickWinner(trick, bs)].seat;
  const partnerWinning = view.seats === 4 && view.teams[winningNow] === view.teams[view.seat];
  const last = trick.length === view.seats - 1;
  const wins = cards.filter((c) => trickWinner([...trick, { seat: view.seat, card: c }], bs) === trick.length);

  if (partnerWinning){
    // il compagno sta prendendo: se sono l'ultimo carico, altrimenti scarto senza regalare
    if (last){ const load = cards.filter((c) => suitOf(c) !== bs).sort((a, b) => cardPoints(b) - cardPoints(a))[0]; if (load && cardPoints(load) > 0) return load; }
    return cheapest(cards, bs);
  }
  if (wins.length){
    const noTrump = wins.filter((c) => suitOf(c) !== bs);
    // prendere senza briscola conviene quasi sempre: da ultimo con la carta più ricca, altrimenti con la più forte
    if (noTrump.length){
      const best = last ? noTrump.sort((a, b) => cardPoints(b) - cardPoints(a))[0] : noTrump.sort((a, b) => STRENGTH[rankOf(b)] - STRENGTH[rankOf(a)])[0];
      if (last || onTable > 0 || cardPoints(best) < 10) return best;
    }
    // con la briscola solo se sul tavolo c'è abbastanza (soglia più bassa a fine partita e per il «bravo»)
    const need = view.stockCount === 0 ? 3 : level === 'bravo' ? 7 : 10;
    if (onTable >= need) return cheapest(wins, bs);
  }
  // non prendo: scarto la carta che vale meno. Se le sole carte che non prendono sono carichi (asso o tre), il carico
  // non si regala: si prende con la carta che costa meno, se costa meno del carico (una briscola piccola, non l'asso)
  const losers = cards.filter((c) => !wins.includes(c));
  const discard = cheapest(losers.length ? losers : cards, bs);
  if (wins.length && cardPoints(discard) >= 10){ const take = cheapest(wins, bs); if (cost(take, bs) < cost(discard, bs)) return take; }
  return discard;
}

/** Le carte che per quanto ricordo possono essere in mano agli altri o nel mazzo: tutte tranne le mie, quelle sul
 *  tavolo, quelle del compagno se le vedo, la briscola scoperta finché c'è il mazzo e quelle delle prese chiuse che
 *  ricordo («normale» le briscole e i carichi, «bravo» tutte). */
function unseenCards(view, cards, level, bs){
  const remembered = (view.played || []).filter((c) => level === 'bravo' || suitOf(c) === bs || cardPoints(c) >= 10);
  const out = new Set([...(view.hand || cards), ...view.trick.map((t) => t.card), ...(view.partnerHand || []), ...remembered]);
  if (view.stockCount > 0) out.add(view.briscola);
  return deck40().filter((c) => !out.has(c));
}

/** In quattro, con almeno una carta sul tavolo: le convenzioni della coppia sopra le regole pratiche. Di mano, e in due
 *  o in tre, le regole pratiche. */
function coppia(view, cards, level){
  const base = regolePratiche(view, cards, level);
  const trick = view.trick;
  if (view.seats !== 4 || !trick.length) return base;
  const bs = suitOf(view.briscola);
  const unseen = unseenCards(view, cards, level, bs);
  const safe = (card) => !unseen.some((u) => beats(u, card, bs));   // nessuna carta che gli altri possono avere la batte
  const top = trick[trickWinner(trick, bs)];
  const onTable = trick.reduce((t, x) => t + cardPoints(x.card), 0);
  const plain = cards.filter((c) => suitOf(c) !== bs);
  const richest = plain.slice().sort((a, b) => cardPoints(b) - cardPoints(a))[0];
  const load = richest && cardPoints(richest) > 0 ? richest : null;
  const under = cards.filter((c) => !beats(c, top.card, bs));     // carte che lasciano la presa a chi la sta facendo

  if (view.teams[top.seat] === view.teams[view.seat]){
    // la presa è del compagno. Il carico è la carta senza briscola più ricca; se supera quella del compagno e c'è un
    // carico che non la supera con meno di OVERTAKE_MARGIN punti in meno, si gioca quest'ultimo (per esempio l'asso sul
    // suo cavallo resta in mano e si carica il tre di un altro seme)
    const richestUnder = plain.filter((c) => under.includes(c)).sort((a, b) => cardPoints(b) - cardPoints(a))[0];
    const loadUnder = richestUnder && cardPoints(richestUnder) > 0 ? richestUnder : null;
    const carico = load && loadUnder && beats(load, top.card, bs) && cardPoints(load) - cardPoints(loadUnder) < OVERTAKE_MARGIN
      ? loadUnder : load;
    // sicura (gioco per ultimo, o nessuna carta che resta la batte): carico; senza carichi la carta che costa meno tra
    // quelle che non gliela tolgono
    if (trick.length === 3 || safe(top.card)) return carico || cheapest(under.length ? under : cards, bs);
    // gioco terzo: carico anche se la probabilità che l'avversario dopo di me abbia una carta che la batte è al più 1/3
    if (carico && trick.length === 2){
      const beaters = unseen.filter((u) => beats(u, top.card, bs)).length, n = unseen.length;
      let clear = 1;
      for (let i = 0; i < (view.handCounts?.[(view.seat + 1) % 4] ?? 3); i++) clear *= (n - beaters - i) / (n - i);
      if (1 - clear <= 1 / 3) return carico;
    }
    // altrimenti le regole pratiche: la carta che costa meno, anche se supera quella del compagno
    return base;
  }
  if (trick.length === 1 && view.partnerHand){
    // gioco secondo, il compagno gioca per ultimo e vedo le sue carte
    const partnerTakes = view.partnerHand.filter((c) => beats(c, top.card, bs));
    // ha una carta che prende e che nessuno batte: carico, oppure scarto senza briscola
    if (partnerTakes.some(safe)) return load || cheapest(plain.length ? plain : cards, bs);
    // può prendere e sul tavolo ci sono meno di 10 punti: non prendo con la briscola, decide lui
    if (partnerTakes.length && onTable < 10 && suitOf(base) === bs){ const calm = plain.filter((c) => cardPoints(c) < 10); if (calm.length) return cheapest(calm, bs); }
  }
  // a mazzo finito non spendo l'asso di briscola su meno di 10 punti se posso scartare una carta da 4 punti o meno
  const ace = `${bs}1`;
  if (view.stockCount === 0 && base === ace && onTable < 10){ const calm = cards.filter((c) => c !== ace && cardPoints(c) <= 4); if (calm.length) return cheapest(calm, bs); }
  return base;
}

/** Tutti i modi di scegliere k carte da list. */
function combinations(list, k){
  const out = [];
  const rec = (start, acc) => {
    if (acc.length === k){ out.push(acc.slice()); return; }
    for (let i = start; i < list.length; i++){ acc.push(list[i]); rec(i + 1, acc); acc.pop(); }
  };
  rec(0, []);
  return out;
}

/** Tutti i modi di dividere cards in mani di counts[0], counts[1]… carte (la somma di counts è cards.length). */
function splits(cards, counts){
  if (counts.length === 1) return [[cards]];
  return combinations(cards, counts[0])
    .flatMap((first) => splits(cards.filter((c) => !first.includes(c)), counts.slice(1)).map((rest) => [first, ...rest]));
}

/** Quante posizioni search può guardare per una mossa; oltre, finale restituisce null e vale la carta delle convenzioni.
 *  Il computer gioca sul server, nella sveglia del tavolo (services/table), che ha un tetto di tempo di calcolo: il
 *  limite è un numero di posizioni e non un tempo, perché lì Date.now() non avanza durante il calcolo. */
const SEARCH_BUDGET = 10000;
/** Quanti modi di dividere le carte che non vedo si provano al massimo. */
const MAX_DEALS = 250;
/** Superare la presa del compagno: in finale, punti che la ricerca deve far guadagnare in media rispetto alla migliore
 *  carta che non la supera (salvo quando, da terzo, l'avversario dopo ha di sicuro una carta che batte quella del
 *  compagno); nelle convenzioni, punti in più che il carico che la supera deve avere rispetto al carico più ricco che
 *  non la supera. */
const OVERTAKE_MARGIN = 4;
/** Seme, forza di presa e punti di ogni carta, per i conti di search. */
const INFO = Object.fromEntries(deck40().map((c) => [c, { s: suitOf(c), k: STRENGTH[rankOf(c)], p: cardPoints(c) }]));

/**
 * Punti che la mia squadra (ctx.ours[posto]) fa da qui alla fine se tutti giocano al meglio conoscendo le carte di
 * tutti (potatura alfa-beta). hands: carte (INFO) per posto; nella presa in corso count carte, pts punti, prende top
 * giocata da topSeat.
 */
function search(hands, ctx, turn, count, topSeat, top, pts, alpha, beta){
  if (--ctx.budget < 0) return 0;
  if (count === ctx.n){
    const mine = ctx.ours[topSeat] ? pts : 0;
    return hands[topSeat].length ? mine + search(hands, ctx, topSeat, 0, -1, null, 0, alpha - mine, beta - mine) : mine;
  }
  if (count === 0 && hands[turn].length === 1){
    // l'ultima presa: una carta a testa, nessuna scelta
    let t = turn, c = hands[turn][0], p = c.p;
    for (let k = 1; k < ctx.n; k++){
      const seat = (turn + k) % ctx.n, x = hands[seat][0];
      p += x.p;
      if (x.s === c.s ? x.k > c.k : x.s === ctx.bs){ t = seat; c = x; }
    }
    return ctx.ours[t] ? p : 0;
  }
  const hand = hands[turn], max = ctx.ours[turn];
  let v = max ? -Infinity : Infinity;
  for (let i = 0; i < hand.length; i++){
    const c = hand[i];
    const takes = count === 0 || (c.s === top.s ? c.k > top.k : c.s === ctx.bs);
    hand.splice(i, 1);
    const r = search(hands, ctx, (turn + 1) % ctx.n, count + 1, takes ? turn : topSeat, takes ? c : top, pts + c.p, alpha, beta);
    hand.splice(i, 0, c);
    if (ctx.budget < 0) return 0;
    if (max){ if (r > v) v = r; if (v > alpha) alpha = v; } else { if (r < v) v = r; if (v < beta) beta = v; }
    if (alpha >= beta) break;
  }
  return v;
}

/**
 * A mazzo finito, in due o in quattro: le carte che non vedo (degli avversari, e del compagno se non me le mostra)
 * sono quelle che non sono uscite. Per ogni modo di dividerle gioco fino in fondo con search. Resta la carta scelta
 * con le convenzioni (preferred), a meno che un'altra porti in media più di un punto in più; tra le altre, a parità,
 * quella che costa meno. In quattro, con la presa del compagno, valgono in più i limiti per superarla (vedi sotto e
 * OVERTAKE_MARGIN). Restituisce null se i conti non tornano (carte uscite non complete), se i modi di dividerle
 * sono più di MAX_DEALS o se search supera SEARCH_BUDGET.
 */
function finale(view, cards, preferred){
  const n = view.seats;
  if (view.stockCount !== 0 || !view.played || !view.hand || n === 3) return null;
  const bs = suitOf(view.briscola), me = view.seat;
  const out = new Set([...view.played, ...view.trick.map((t) => t.card), ...view.hand, ...(view.partnerHand || [])]);
  const hidden = deck40().filter((c) => !out.has(c));
  const blind = n === 2 ? [1 - me] : [1, 2, 3].map((k) => (me + k) % 4).filter((s) => !(view.partnerHand && s === (me + 2) % 4));
  const counts = blind.map((s) => view.handCounts[s]);
  if (hidden.length !== counts.reduce((a, b) => a + b, 0)) return null;
  let ways = 1, left = hidden.length;
  for (const k of counts){ for (let i = 0; i < k; i++) ways = ways * (left - i) / (i + 1); left -= k; }
  if (ways > MAX_DEALS) return null;
  const deals = splits(hidden, counts);
  const ours = Array.from({ length: n }, (_, s) => (n === 4 ? s % 2 === me % 2 : s === me));
  const ctx = { n, bs, ours, budget: SEARCH_BUDGET };
  const order = [preferred, ...cards.filter((c) => c !== preferred).sort((a, b) => cost(a, bs) - cost(b, bs))];
  const info = (list) => list.map((c) => INFO[c]);
  // la presa in corso prima della mia carta: chi prende e quanti punti ci sono
  const topNow = view.trick.length ? view.trick[trickWinner(view.trick, bs)] : null;
  const onTable = view.trick.reduce((t, x) => t + cardPoints(x.card), 0);
  // in quattro, da terzo o da ultimo, con la presa del compagno: le carte che superano la sua (over). Da ultimo la presa
  // resta comunque alla coppia: se ho un'altra carta, le briscole che la superano non si provano. Da
  // terzo superarlo è difendere la presa se l'avversario che gioca dopo ha di sicuro (in tutti i modi di dividere le
  // carte) una carta che batte quella del compagno. Negli altri casi una carta che lo supera prende il posto di quella
  // delle convenzioni solo se porta in media almeno OVERTAKE_MARGIN punti più della migliore tra quelle che non lo superano.
  const partnerTop = n === 4 && view.trick.length >= 2 && topNow.seat % 2 === me % 2 ? INFO[topNow.card] : null;
  const over = (c) => !!partnerTop && (INFO[c].s === partnerTop.s ? INFO[c].k > partnerTop.k : INFO[c].s === bs);
  const last = view.trick.length === n - 1;
  const trumpOver = (c) => over(c) && INFO[c].s === bs;
  const banned = (c) => last && trumpOver(c) && cards.some((x) => !trumpOver(x));
  const under = cards.filter((c) => !over(c));
  const defends = !last && deals.every((deal) => deal[0].some((x) => over(x)));   // deal[0]: l'avversario dopo di me
  const strict = !!partnerTop && under.length > 0 && !defends;
  const values = new Map();
  for (const c of order){
    if (c !== preferred && banned(c)) continue;
    const mine = INFO[c];
    const takes = !topNow || (mine.s === INFO[topNow.card].s ? mine.k > INFO[topNow.card].k : mine.s === bs);
    let v = 0;
    for (const deal of deals){
      const hands = [];
      hands[me] = info(view.hand.filter((x) => x !== c));
      if (view.partnerHand) hands[(me + 2) % 4] = info(view.partnerHand);
      blind.forEach((s, i) => { hands[s] = info(deal[i]); });
      v += search(hands, ctx, (me + 1) % n, view.trick.length + 1, takes ? me : topNow.seat, takes ? mine : INFO[topNow.card],
        onTable + mine.p, -Infinity, Infinity);
      if (ctx.budget < 0) return null;
    }
    values.set(c, v);
  }
  const bestUnder = strict ? Math.max(...under.map((c) => values.get(c))) : -Infinity;
  let best = preferred, bestV = values.get(preferred);
  for (const [c, v] of values){
    if (c === preferred || (strict && over(c) && v < bestUnder + OVERTAKE_MARGIN * deals.length)) continue;
    if (v > bestV + (best === preferred ? deals.length : 1e-9)){ bestV = v; best = c; }
  }
  return best;
}
