// Rubamazzo (rubamazzetto) · da 2 a 4 giocatori, ognuno per sé. Una partita è una smazzata: vince chi ha più carte.
// Fonti rilette il 04/12/2026:
//   - Wikipedia it, «Rubamazzetto» (la voce «Rubamazzo» rimanda qui; voce segnalata «senza fonti»):
//     https://it.wikipedia.org/wiki/Rubamazzetto
//   - pagat.com, «Stealing Bundles»: https://www.pagat.com/fishing/bundle.html (il Rubamazzo italiano è «lo stesso
//     gioco» in senso antiorario con il mazzo da 40; il gioco base usa 52 carte e 4 in mano)
//   - Repubblica e Cantone Ticino, DECS, «Giochiamo con le carte» (pratiche didattiche, 2021), scheda «Rubamazzetto»:
//     https://mama.edu.ti.ch/wp-content/uploads/2021/11/MD_Pratiche-didattiche_I-V_Giochiamo-con-le-carte.pdf
//   - docs/gaming-hub/ricerca/carte-italiane.md, scheda 24 · giochi-delle-feste.md, §5.8
//
// REGOLE SEGUITE
// - 40 carte; 3 a testa e 4 scoperte in tavola (Wikipedia, Ticino; pagat ne dà 4 a testa nel gioco a 52: per il
//   Rubamazzo si seguono le fonti italiane). Finite le carte in mano se ne danno altre 3 a testa, niente in tavola
//   (Ticino, pagat), finché il mazzo finisce (36 carte: in 2, 3 o 4 il conto torna sempre). Senso antiorario: i posti
//   sono numerati in ordine di gioco, comincia chi segue il mazziere.
// - Si gioca una carta. Prende una carta di PARI VALORE dalla tavola (fante 8, cavallo 9, re 10): «esclusivamente una
//   carta dello stesso valore» (Wikipedia; così il Ticino e pagat). Qui NON si prende per somma. La presa per somma
//   però ha delle fonti, lette per docs/gaming-hub/redesign/02-benchmark-regole.md §3.7: Rubamazzo Più, «versione
//   classica», prende anche per somma come nella scopa, con la carta uguale obbligatoria
//   (https://www.rubamazzopiu.it/regole-del-gioco-rubamazzetto, verificato in 02); l'app OutOfTheBit fa scegliere
//   tra «sommando le carte» e «solo associando il valore» (dalla scheda dello store). Diventerà la variante `somma`,
//   spenta di base (la carta uguale ha la precedenza, si ruba solo con la carta uguale), dopo l'unione del redesign
//   (docs/gaming-hub/redesign/00-direzione-creativa.md §7).
// - Con più carte uguali in tavola se ne prende una a scelta (Wikipedia); pagat le fa prendere tutte: variante
//   `prendeTutte`.
// - Le prese formano un mazzetto davanti a chi prende, con la carta giocata scoperta in cima (pagat; Wikipedia e
//   Ticino: «l'ultima carta scoperta»). Si vede solo la carta in cima.
// - RUBARE: chi gioca una carta di pari valore alla carta in cima al mazzetto di un avversario prende tutto il
//   mazzetto e lo mette sul proprio, con la carta giocata in cima (pagat). Se la carta potrebbe prendere sia dalla
//   tavola sia un mazzetto, si sceglie (Wikipedia: «si prende quella che si preferisce»); con più mazzetti rubabili se
//   ne sceglie uno (le fonti non ne parlano: una carta, una presa).
// - OBBLIGO: chi ha in mano una carta uguale a una in tavola deve prendere («È obbligatorio prendere se una carta è
//   la "doppione"…», Wikipedia, frase aggiunta senza fonte nel 2020; Ticino: «In questo caso la prende», testo ripreso
//   da regoledelgioco.com). pagat dice un'altra cosa: obbligata è la carta giocata («must»), non il giocatore, che può
//   giocare una carta che non prende (variante da offrire come opzione). Anche il furto è una presa: chi deve prendere
//   può prendere dalla tavola o rubare, con qualunque carta. Questo NON lo dice nessuna fonte: è una scelta del motore
//   (rilette il 05/12, docs/gaming-hub/ricerca/dubbi-regole.md). Il furto in sé non è obbligatorio («può rubare»:
//   Wikipedia, Ticino): chi non può prendere dalla tavola può lasciare in tavola qualunque carta.
// - Fine: le carte rimaste in tavola vanno a chi ha preso per ultimo, anche rubando (Ticino: «l'ultimo giocatore che
//   abbia preso una carta dal tavolo o che abbia rubato il mazzo altrui»; Wikipedia, pagat). Vanno sotto il mazzetto.
// - Vince chi ha più carte (tutte le fonti). In parità tra i primi le fonti non dicono nulla: è patta tra loro.
// NON REALIZZATE: «asso piglia tutto» (Wikipedia: l'asso prende la tavola o il mazzetto del giocatore seguente; la
//   fonte stessa segnala il problema dell'ultima mano e non dice che cosa prende l'asso se in tavola c'è un asso);
//   presa per somma (per ora: le fonti ci sono, vedi sopra; la variante arriva dopo l'unione del redesign).
import { deck40, rankOf } from '../../packages/engine/src/cards.js';
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const sameCards = (a, b) => a.length === b.length && a.every((c, i) => c === b[i]);
const move = (card, take, ruba) => ({ type: 'gioca', card, take, ruba });

function dealHands(s){
  const first = (s.dealer + 1) % s.n;
  for (let r = 0; r < 3; r++) for (let k = 0; k < s.n; k++) s.hands[(first + k) % s.n].push(s.stock.shift());
}

/** Mosse valide: prese dalla tavola, furti, e (solo se nessuna carta prende dalla tavola) le carte lasciate in tavola. */
export function movesFor(s, seat){
  const hand = s.hands[seat];
  const mustTake = hand.some((c) => s.table.some((t) => rankOf(t) === rankOf(c)));
  return hand.flatMap((card) => {
    const v = rankOf(card), out = [];
    const equal = s.table.filter((t) => rankOf(t) === v).sort();
    if (equal.length) for (const take of (s.options.prendeTutte ? [equal] : equal.map((c) => [c]))) out.push(move(card, take, null));
    for (let k = 1; k < s.n; k++){
      const o = (seat + k) % s.n, top = s.piles[o].at(-1);
      if (top && rankOf(top) === v) out.push(move(card, [], o));
    }
    if (!mustTake) out.push(move(card, [], null));
    return out;
  });
}

function finish(s){
  let rest = null;
  if (s.table.length && s.lastTaker != null){
    rest = { seat: s.lastTaker, cards: s.table };
    s.piles[s.lastTaker] = [...s.table, ...s.piles[s.lastTaker]];     // sotto: la carta in cima resta quella
    s.table = [];
  }
  const counts = s.piles.map((p) => p.length);
  const top = Math.max(...counts);
  s.summary = { counts, rest, winners: counts.flatMap((c, i) => (c === top ? [i] : [])) };
  s.phase = 'over'; s.turn = null;
}

export default {
  id: 'rubamazzo',
  name: 'Rubamazzo',
  players: { min: 2, max: 4 },
  options: {
    prendeTutte: { default: false, values: [false, true], advanced: true,
      label: 'Più carte uguali in tavola?', names: { false: 'Se ne prende una', true: 'Si prendono tutte' },
      help: 'Se in tavola ci sono due 5 e giochi un 5: ne prendi uno solo, oppure tutti e due.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'play', dealer: seats - 1, turn: 0, moveNo: 0,
      stock: shuffle(deck40(), rng), hands: Array.from({ length: seats }, () => []), table: [],
      piles: Array.from({ length: seats }, () => []), lastTaker: null, last: null, summary: null };
    dealHands(s);
    s.table = s.stock.splice(0, 4);
    return s;
  },

  legal(s, seat){
    if (s.phase !== 'play' || s.turn !== seat) return [];
    return movesFor(s, seat);
  },

  apply(state, seat, action){
    if (state.phase !== 'play' || state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (action?.type !== 'gioca' || !state.hands[seat].includes(action.card)) throw new RuleError('Non hai questa carta in mano.');
    const take = Array.isArray(action.take) ? action.take : null;
    const ruba = action.ruba ?? null;
    const ok = take && movesFor(state, seat).some((m) => m.card === action.card && m.ruba === ruba && sameCards(m.take, take));
    if (!ok) throw new RuleError('Con questa carta non puoi prendere così.');
    const s = structuredClone(state);
    s.hands[seat].splice(s.hands[seat].indexOf(action.card), 1);
    let stolen = 0, stolenTop = null;
    if (take.length){
      s.table = s.table.filter((c) => !take.includes(c));
      s.piles[seat].push(...take, action.card);                // la carta giocata in cima
      s.lastTaker = seat;
    } else if (ruba != null){
      const pile = s.piles[ruba];
      stolen = pile.length; stolenTop = pile.at(-1);
      s.piles[ruba] = [];
      s.piles[seat].push(...pile, action.card);
      s.lastTaker = seat;
    } else s.table.push(action.card);
    s.moveNo++;
    s.last = { seat, card: action.card, take: take.slice(), ruba, stolen, stolenTop, n: s.moveNo };
    const empty = s.hands.every((h) => h.length === 0);
    if (empty && s.stock.length === 0) finish(s);
    else {
      if (empty) dealHands(s);
      s.turn = (seat + 1) % s.n;
    }
    return s;
  },

  /** seat null = tavolo comune (TV). Dei mazzetti si vedono solo la carta in cima e quante carte sono: il resto è coperto. */
  view(s, seat){
    const v = {
      phase: s.phase, turn: s.turn, dealer: s.dealer, seats: s.n,
      table: s.table, stockCount: s.stock.length,
      handCounts: s.hands.map((h) => h.length),
      piles: s.piles.map((p) => ({ count: p.length, top: p.length ? p[p.length - 1] : null })),
      rules: { prendeTutte: s.options.prendeTutte },
      last: s.last, summary: s.phase === 'over' ? s.summary : null,
    };
    if (seat != null){ v.seat = seat; v.hand = s.hands[seat]; }
    return v;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const { counts, winners } = s.summary;
    return { over: true, turn: null, result: { points: counts, winners, draw: winners.length > 1 } };
  },
};
