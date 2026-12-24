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
//   carta dello stesso valore» (Wikipedia; così il Ticino e pagat). Di base NON si prende per somma.
// - VARIANTE `somma` («Si prende per somma?», decisione dell'utente G13; docs/gaming-hub/ricerca/varianti-regionali.md
//   §2.5 e §4.1, dubbi-regole.md «Rubamazzo»): si prende dalla tavola anche per somma, come a scopa (si usano le prese
//   della scopa, captures di games/scopa/rules.js). La carta uguale ha la precedenza: Rubamazzo Più, «sarai obbligato a
//   prendere la carta dello stesso valore della tua in mano» (https://www.rubamazzopiu.it/regole-del-gioco-rubamazzetto).
//   Il mazzetto si ruba solo con la carta uguale: regoledelgioco.com, centro-nord, «si possono svolgere delle addizioni
//   solo per prendere le carte in tavola, mentre per rubare il mazzo è necessario avere lo stesso valore»
//   (https://regoledelgioco.com/giochi-di-carte/rubamazzo/). Predefinita «No, solo carte uguali»: è il punto su cui
//   tutte le fonti concordano, con pagat e la Wikipedia di oggi (per numero di fonti sarebbe la somma: detto
//   all'utente). Con prendeTutte e più carte uguali si prendono tutte, come senza somma.
// - Con più carte uguali in tavola se ne prende una a scelta (Wikipedia); pagat le fa prendere tutte: variante
//   `prendeTutte`.
// - Le prese formano un mazzetto davanti a chi prende, con la carta giocata scoperta in cima (pagat; Wikipedia e
//   Ticino: «l'ultima carta scoperta»). Si vede solo la carta in cima.
// - RUBARE: chi gioca una carta di pari valore alla carta in cima al mazzetto di un avversario prende tutto il
//   mazzetto e lo mette sul proprio, con la carta giocata in cima (pagat). Se la carta potrebbe prendere sia dalla
//   tavola sia un mazzetto, si sceglie (Wikipedia: «si prende quella che si preferisce»); con più mazzetti rubabili se
//   ne sceglie uno (le fonti non ne parlano: una carta, una presa).
// - OBBLIGO (variante `obbligo`, «Chi deve prendere?», decisione dell'utente G13; varianti-regionali.md §2.5 e §4.1):
//   - «Chi può prendere» (predefinita, `chi`): chi ha in mano una carta che prende dalla tavola deve prendere («È
//     obbligatorio prendere se una carta è la "doppione"…», Wikipedia, frase aggiunta senza fonte nel 2020; Ticino: «In
//     questo caso la prende», testo ripreso da regoledelgioco.com; implicito in comesigioca). Anche il furto è una
//     presa: chi deve prendere può prendere dalla tavola o rubare, con qualunque carta. Questo NON lo dice nessuna
//     fonte: è una scelta del motore (rilette il 05/12, docs/gaming-hub/ricerca/dubbi-regole.md).
//   - «Solo la carta giocata» (`carta`): obbligata è la carta giocata, non il giocatore. pagat, «If the card you play
//     matches the rank of any of the face up centre cards, you must take the card you played and any matched cards»
//     (https://www.pagat.com/fishing/bundle.html); agimeg: «Si sceglie però quale carta calare, e chi ha un 5 in mano può
//     tenerlo per dopo e giocare un’altra carta.» Si sceglie liberamente la carta; se quella prende dalla tavola deve
//     prendere, oppure rubare con la stessa carta (agimeg: «la prende, a meno che non la usi per rubare un mazzetto»).
//   Con la somma l'obbligo vale per ogni presa dalla tavola, anche per somma (come nella scopa: «If a played card
//   captures anything, the player must make the capture», pagat, Scopa): una scelta del motore per tenere insieme le
//   due varianti, nessuna fonte del rubamazzo ne parla.
//   Il furto in sé non è obbligatorio («può rubare»: Wikipedia, Ticino): chi non deve prendere può lasciare in tavola.
// - Fine: le carte rimaste in tavola vanno a chi ha preso per ultimo, anche rubando (Ticino: «l'ultimo giocatore che
//   abbia preso una carta dal tavolo o che abbia rubato il mazzo altrui»; Wikipedia, pagat). Vanno sotto il mazzetto.
// - Vince chi ha più carte (tutte le fonti). In parità tra i primi le fonti non dicono nulla: è patta tra loro.
// NON REALIZZATE: «asso piglia tutto» (Wikipedia: l'asso prende la tavola o il mazzetto del giocatore seguente; la
//   fonte stessa segnala il problema dell'ultima mano e non dice che cosa prende l'asso se in tavola c'è un asso);
//   furto per somma (sud: regoledelgioco, comesigioca; prima riserva di varianti-regionali.md §4.2); «prima la tavola»
//   (Wikipedia 2019, agimeg, assopoker: priorità bassa).
import { deck40, rankOf } from '../../packages/engine/src/cards.js';
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { captures } from '../scopa/rules.js';

const sameCards = (a, b) => a.length === b.length && a.every((c, i) => c === b[i]);
const move = (card, take, ruba) => ({ type: 'gioca', card, take, ruba });

function dealHands(s){
  const first = (s.dealer + 1) % s.n;
  for (let r = 0; r < 3; r++) for (let k = 0; k < s.n; k++) s.hands[(first + k) % s.n].push(s.stock.shift());
}

/** Le prese dalla tavola di una carta: le carte uguali (una a scelta, o tutte con prendeTutte); con la somma, se non
 *  c'è la carta uguale, i gruppi che sommati fanno il suo valore (le prese della scopa). */
function preseDi(s, card){
  const v = rankOf(card);
  const equal = s.table.filter((t) => rankOf(t) === v).sort();
  if (equal.length) return s.options.prendeTutte ? [equal] : equal.map((c) => [c]);
  return s.options.somma ? captures(card, s.table) : [];
}

/** Mosse valide: prese dalla tavola, furti (solo con la carta uguale alla cima), e le carte lasciate in tavola. Con
 *  l'obbligo di chi può prendere (`chi`) si lascia in tavola solo se nessuna carta prende dalla tavola; con l'obbligo
 *  della carta giocata (`carta`) si lascia ogni carta che non prende dalla tavola. */
export function movesFor(s, seat){
  const hand = s.hands[seat];
  const prese = new Map(hand.map((c) => [c, preseDi(s, c)]));
  const mustTake = (s.options.obbligo ?? 'chi') === 'chi' && hand.some((c) => prese.get(c).length);
  return hand.flatMap((card) => {
    const v = rankOf(card), out = [];
    for (const take of prese.get(card)) out.push(move(card, take, null));
    for (let k = 1; k < s.n; k++){
      const o = (seat + k) % s.n, top = s.piles[o].at(-1);
      if (top && rankOf(top) === v) out.push(move(card, [], o));
    }
    if (!mustTake && !prese.get(card).length) out.push(move(card, [], null));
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
      label: 'Che cosa si fa se in tavola ci sono più carte uguali?', names: { false: 'Se ne prende una', true: 'Si prendono tutte' },
      help: 'Se in tavola ci sono due cinque e giochi un cinque, ne prendi uno solo oppure tutti e due.' },
    // decisione dell'utente G13: «No, solo carte uguali» di base (le fonti più sicure, non le più numerose)
    somma: { default: false, values: [false, true], advanced: false,
      label: 'Si può prendere la somma?', names: { false: 'No, solo carte uguali', true: 'Sì, come nella Scopa' },
      help: 'Con «Sì» puoi prendere anche più carte che sommate fanno il numero della tua, come nella Scopa. Se in tavola c’è una carta uguale, prendi quella. Per rubare un mazzetto serve invece una carta uguale a quella in cima.' },
    obbligo: { default: 'chi', values: ['chi', 'carta'], advanced: true,
      label: 'Chi deve prendere?', names: { chi: 'Chi può prendere', carta: 'Solo la carta giocata' },
      help: 'Con «Chi può prendere», se hai una carta con cui puoi prendere dalla tavola, devi fare una presa. Con «Solo la carta giocata» giochi la carta che vuoi ma, se con quella puoi prendere, devi farlo.' },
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
      rules: { prendeTutte: s.options.prendeTutte, somma: !!s.options.somma, obbligo: s.options.obbligo ?? 'chi' },
      last: s.last, summary: s.phase === 'over' ? s.summary : null,
    };
    if (seat != null){ v.seat = seat; v.hand = s.hands[seat]; }
    return v;
  },

  /** Il computer non gioca sopra la presa o il mazzetto rubato (studio «Dove e contro chi», P2): i ms di ui.frames. */
  pausa(s){
    if (s.phase !== 'play' || !s.last) return 0;
    return s.last.ruba != null ? 1900 : s.last.take?.length ? 1300 : 0;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const { counts, winners } = s.summary;
    return { over: true, turn: null, result: { points: counts, winners, draw: winners.length > 1 } };
  },
};
