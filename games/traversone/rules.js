// Traversone · il tressette a perdere: da 3 a 8 giocatori, ognuno per sé, con 40 carte. Si cerca di prendere meno punti
// possibile; l'asso di bastoni vale 11.
// Fonti lette il 14/12/2026 (scelte e citazioni in docs/gaming-hub/ricerca/regole-da-fonti-accertate.md §8):
//   [W] Wikipedia, «Traversone (gioco)» (https://it.wikipedia.org/wiki/Traversone_(gioco)) e «Sola (traversone)»
//       (https://it.wikipedia.org/wiki/Sola_(traversone)): la base.
//   [P] pagat, «Ciapanò, Rovescino, Traversone» (https://www.pagat.com/tressette/ciapano.html): conferma gioco e conto,
//       e riporta la variante di Antonio Di Sebastiano con l'asso di bastoni a 11 e da 3 a 8 giocatori; dà anche il
//       Ciapanò con l'asso a 1 punto (11 punti a smazzata), qui come opzione.
//
// LE CARTE [W][P]: ordine del tressette, dal più alto: 3, 2, asso, re, cavallo, fante, 7, 6, 5, 4. Valori: l'asso 1
// punto, tre, due e figure un terzo di punto, 7, 6, 5 e 4 niente; l'asso di bastoni 11 punti, così ogni smazzata vale
// 21 (20 e due terzi, arrotondati a 21) [W]; con l'opzione «L'asso di bastoni vale 1» la smazzata vale 11 [P].
// LA DISTRIBUZIONE [W]: tutti hanno lo stesso numero di carte. In 3 si scarta un 4, in 6 tutti i 4, in 7 tutti i 4 e un
// 5; gli scarti sono noti a tutti. Così: 3 giocatori 13 carte, 4 10, 5 8, 6 6, 7 5, 8 5. Il 4 o il 5 da scartare quando
// non sono tutti è il primo del mazzo mescolato (a caso); gli scarti non valgono niente e restano fuori. Il mazziere dà
// una carta alla volta cominciando da chi gli sta dopo, che esce per primo; il mazziere gira [W][P] (l'ordine
// antiorario delle fonti qui è l'ordine dei posti).
// IL GIOCO [W][P]: niente briscola; si risponde al seme d'uscita se lo si ha, altrimenti si gioca qualsiasi carta; prende
// la carta più alta del seme d'uscita; chi prende esce. Durante il gioco non si guardano e non si contano le prese [W]:
// la vista non dice quante carte ha preso ognuno.
// IL CONTO [W][P]: a fine smazzata ognuno, tranne chi ha preso l'ultima mano, conta i suoi punti senza i terzi (3 e un
// terzo fa 3); chi ha preso l'ultima mano prende la differenza fra 21 (o 11) e la somma degli altri.
// LA SOLA [W «Sola»]: chi prende tutti e 21 i punti fa la sola. Se prima di questa smazzata aveva 21 punti o più sceglie
// se toglierli dal suo punteggio o darne 21 a ogni altro giocatore; con meno di 21 li riceve ognuno degli altri (fase
// 'sola', una mossa sola per chi sceglie). Anche [P] (Di Sebastiano): «No negative scores are allowed». Con l'asso di
// bastoni a 1 vale il cappotto del Ciapanò [P]: chi ha tutti gli 11 punti prende 0, ognuno degli altri 11.
// LA FINE: si fissa il limite (31 di solito [P]; 21, 41, 100 [W]); lo raggiunge chi arriva al limite o lo supera
// («31 or more» [P]). `fine` 'elimina' (di solito, [W][P]): chi raggiunge il limite esce dal gioco e gli altri
// continuano, con le carte ridistribuite fra chi resta; quando restano in due vince chi ha meno punti [W] (se escono
// tutti insieme, chi di loro ha meno punti). `fine` 'primo' [W][P «Some play»]: al primo che raggiunge il limite vince
// chi ha meno punti. Chi ha meno punti a pari merito vince insieme agli altri.
// NON REALIZZATE (dichiarate): il gioco in due con il pozzo da pescare [W], le varianti regionali di [W] (la carta
// particolare con 3 punti in più, i 10 punti a chi non prende niente, il divieto di giocare bastoni, gli scarti coperti),
// il Ciapa no in tre con le carte passate [W], la Busca e la Mattazza [P], la fine a numero di smazzate.
import { deck40, rankOf, suitOf, IT_SUIT_NAMES } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { STRENGTH, thirdsOf, trickWinner, playable } from '../tressette/rules.js';

const ZERO_SEED = '0'.repeat(32);
export const ASSO_BASTONI = 'B1';

/** I terzi di punto di una carta: l'asso 3, tre, due e figure 1; l'asso di bastoni 33 se vale 11. */
export const terziDi = (card, asso = 'undici') => (card === ASSO_BASTONI && asso === 'undici' ? 33 : thirdsOf(card));
/** Quanto vale una smazzata intera: 21 con l'asso di bastoni a 11, altrimenti 11. */
export const totaleSmazzata = (asso = 'undici') => (asso === 'undici' ? 21 : 11);

/** Le carte da scartare con k giocatori in un mazzo mescolato: in 3 un 4, in 6 tutti i 4, in 7 tutti i 4 e un 5. */
export function scartiPer(k, mazzo){
  const quattro = mazzo.filter((c) => rankOf(c) === 4), cinque = mazzo.filter((c) => rankOf(c) === 5);
  if (k === 3) return quattro.slice(0, 1);
  if (k === 6) return quattro;
  if (k === 7) return [...quattro, cinque[0]];
  return [];
}

/** I posti ancora in gioco, in ordine. */
const inGioco = (s) => s.attivi.flatMap((a, i) => (a ? [i] : []));
/** Il posto in gioco che viene dopo seat. */
function dopo(s, seat){
  for (let k = 1; k <= s.n; k++){ const x = (seat + k) % s.n; if (s.attivi[x]) return x; }
  return seat;
}

function nuovaSmazzata(s, rng){
  const posti = inGioco(s);
  const mazzo = shuffle(deck40(), rng);
  s.scarti = scartiPer(posti.length, mazzo).sort();
  const carte = mazzo.filter((c) => !s.scarti.includes(c));
  s.hands = Array.from({ length: s.n }, () => []);
  s.won = Array.from({ length: s.n }, () => []);
  let seat = dopo(s, s.dealer);
  for (const c of carte){ s.hands[seat].push(c); seat = dopo(s, seat); }
  s.leader = dopo(s, s.dealer); s.turn = s.leader;
  s.trick = []; s.lastTrick = null; s.summary = null; s.sola = null; s.ultima = null;
  s.phase = 'play';
  s.rng = rng.state();
}

/** I punti di una smazzata. won: le carte prese da ogni posto (vuoto per chi non gioca); ultima: chi ha preso l'ultima
 *  mano; attivi: chi gioca. → { terzi, punti (null per chi non gioca), sola (il posto, o null) } */
export function puntiSmazzata({ won, ultima, attivi, asso = 'undici' }){
  const terzi = won.map((w) => w.reduce((t, c) => t + terziDi(c, asso), 0));
  const T = totaleSmazzata(asso);
  const punti = won.map((_, i) => (attivi[i] && i !== ultima ? Math.floor(terzi[i] / 3) : null));
  punti[ultima] = T - punti.reduce((t, p) => t + (p || 0), 0);
  return { terzi, punti, sola: punti[ultima] === T ? ultima : null };
}

/** La sola con la scelta già fatta: 'togli' (i 21 dal proprio punteggio) o 'dai' (21 a ognuno degli altri). */
function applicaSola(s, seat, scelta){
  const T = totaleSmazzata(s.options.asso);
  if (scelta === 'togli') s.totali[seat] -= T;
  else for (const i of inGioco(s)) if (i !== seat) s.totali[i] += T;
  s.summary.sola = { seat, scelta };
  s.summary.totali = s.totali.slice();
  fineSmazzata(s);
}

/** Dopo i punti: chi esce, se la partita è finita, chi ha vinto. */
function fineSmazzata(s){
  const lim = s.options.punti, prima = inGioco(s);
  const arrivati = prima.filter((i) => s.totali[i] >= lim);
  const meno = (posti) => { const m = Math.min(...posti.map((i) => s.totali[i])); return posti.filter((i) => s.totali[i] === m); };
  s.summary.fuori = [];
  s.phase = 'smazzata'; s.turn = null;
  if (!arrivati.length) return;
  if (s.options.fine === 'primo'){ s.phase = 'over'; s.vincitori = meno(prima); return; }
  for (const i of arrivati) s.attivi[i] = false;
  s.summary.fuori = arrivati;
  const restano = inGioco(s);
  if (restano.length >= 3) return;
  s.phase = 'over';
  s.vincitori = restano.length ? meno(restano) : meno(arrivati);
}

function chiudiSmazzata(s){
  const { terzi, punti, sola } = puntiSmazzata({ won: s.won, ultima: s.ultima, attivi: s.attivi, asso: s.options.asso });
  s.dealNo++;
  s.summary = { deal: s.dealNo, terzi, punti, ultima: s.ultima, sola: null, scarti: s.scarti, totali: null, fuori: [] };
  if (sola == null){
    punti.forEach((p, i) => { if (p != null) s.totali[i] += p; });
    s.summary.totali = s.totali.slice();
    fineSmazzata(s);
    return;
  }
  const T = totaleSmazzata(s.options.asso);
  if (s.options.asso !== 'undici'){
    // il cappotto del Ciapanò: chi ha tutti i punti prende 0, ognuno degli altri 11
    for (const i of inGioco(s)) if (i !== sola) s.totali[i] += T;
    s.summary.sola = { seat: sola, scelta: 'cappotto' };
    s.summary.totali = s.totali.slice();
    fineSmazzata(s);
    return;
  }
  if (s.totali[sola] >= T){ s.phase = 'sola'; s.turn = sola; s.sola = { seat: sola }; return; }
  applicaSola(s, sola, 'dai');
}

export default {
  id: 'traversone',
  name: 'Traversone',
  players: { min: 3, max: 8 },
  options: {
    punti: { default: 31, values: [31, 21, 41, 100], advanced: false,
      label: 'Il limite', names: { 31: '31 punti', 21: '21 punti', 41: '41 punti', 100: '100 punti' },
      help: 'Di solito il limite è 31 punti: chi lo raggiunge ha perso. Con 21 la partita è breve, con 100 è lunga.' },
    fine: { default: 'elimina', values: ['elimina', 'primo'], advanced: true,
      label: 'Che cosa succede a chi raggiunge il limite?', names: { elimina: 'Esce dal gioco', primo: 'La partita finisce' },
      help: 'Di solito chi raggiunge il limite esce e gli altri continuano: quando restano in due vince chi ha meno punti. Con «La partita finisce» vince subito chi ha meno punti.' },
    asso: { default: 'undici', values: ['undici', 'uno'], advanced: true,
      label: 'L’asso di bastoni', names: { undici: 'Vale 11 punti', uno: 'Vale 1 punto' },
      help: 'Di solito l’asso di bastoni vale 11 punti e la smazzata 21. Con «Vale 1 punto» è un asso come gli altri, la smazzata vale 11 e chi li prende tutti fa cappotto: ognuno degli altri prende 11 punti.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, dealer: seats - 1, dealNo: 0, attivi: Array(seats).fill(true), totali: Array(seats).fill(0),
      rng: null, vincitori: null, hands: [], won: [], trick: [], lastTrick: null, summary: null, sola: null, ultima: null, scarti: [] };
    nuovaSmazzata(s, rng);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'smazzata') return [{ type: 'avanti' }];
    if (s.turn !== seat) return [];
    if (s.phase === 'sola') return [{ type: 'sola', scelta: 'togli' }, { type: 'sola', scelta: 'dai' }];
    if (s.phase === 'play') return playable(s.hands[seat], s.trick).map((card) => ({ type: 'gioca', card }));
    return [];
  },

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La partita è finita.');
    if (state.phase === 'smazzata'){
      if (action?.type !== 'avanti') throw new RuleError('La smazzata è finita: ora si danno le carte.');
      const s = structuredClone(state);
      s.dealer = dopo(s, s.dealer);
      nuovaSmazzata(s, createRng(ZERO_SEED, s.rng));
      return s;
    }
    if (state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (state.phase === 'sola'){
      if (action?.type !== 'sola' || !['togli', 'dai'].includes(action.scelta)) throw new RuleError('Hai fatto la sola: scegli se togliere i punti o darli agli altri.');
      const s = structuredClone(state);
      s.sola = null;
      applicaSola(s, seat, action.scelta);
      return s;
    }
    if (action?.type !== 'gioca' || !state.hands[seat].includes(action.card)) throw new RuleError('Non hai questa carta in mano.');
    if (!playable(state.hands[seat], state.trick).includes(action.card)) throw new RuleError(`Devi rispondere a ${IT_SUIT_NAMES[suitOf(state.trick[0].card)]}.`);
    const s = structuredClone(state);
    s.hands[seat].splice(s.hands[seat].indexOf(action.card), 1);
    s.trick.push({ seat, card: action.card });
    if (s.trick.length < inGioco(s).length){ s.turn = dopo(s, seat); return s; }
    const w = s.trick[trickWinner(s.trick)].seat;
    s.won[w].push(...s.trick.map((x) => x.card));
    s.lastTrick = { cards: s.trick, winner: w };
    s.trick = [];
    s.leader = w; s.turn = w;
    if (s.hands.every((h) => h.length === 0)){ s.ultima = w; chiudiSmazzata(s); }
    return s;
  },

  /**
   * seat null = tavolo comune (TV). Tutti vedono: chi è ancora in gioco, i punteggi, il limite, gli scarti, le carte in
   * tavola e l'ultima presa appena fatta, quante carte ha in mano ognuno. Non si vede quante carte ha preso ognuno né
   * quali (durante il gioco non si guardano le prese [W]); a fine smazzata il conto e le carte prese sono di tutti.
   * Mai le mani degli altri né il generatore.
   */
  view(s, seat){
    const fine = s.phase === 'smazzata' || s.phase === 'over';
    const v = {
      phase: s.phase, turn: s.turn, leader: s.leader, dealer: s.dealer, seats: s.n,
      deal: s.dealNo + (fine ? 0 : 1), attivi: s.attivi, totali: s.totali, limite: s.options.punti,
      rules: { fine: s.options.fine, asso: s.options.asso, totale: totaleSmazzata(s.options.asso) },
      scarti: s.scarti, trick: s.trick, lastTrick: s.lastTrick,
      handCounts: s.hands.map((h) => h.length), sola: s.sola,
      summary: fine || s.phase === 'sola' ? s.summary : null,
    };
    if (fine) v.won = s.won;
    if (seat != null){
      v.seat = seat; v.hand = s.hands[seat];
      if (s.phase === 'play' && s.turn === seat && s.trick.length && playable(s.hands[seat], s.trick).length < s.hands[seat].length) v.vincolo = `Devi rispondere a ${IT_SUIT_NAMES[suitOf(s.trick[0].card)]}.`;
    }
    return v;
  },

  /** points: i punti di ognuno (meno è meglio); winners: chi ha meno punti fra chi resta (o fra tutti, con «La partita
   *  finisce»). */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'play' || s.phase === 'sola' ? s.turn : null };
    return { over: true, turn: null, result: { points: s.totali.slice(), winners: s.vincitori.slice(), draw: s.vincitori.length > 1, deals: s.dealNo, meno: true } };
  },
};
