// Asino · gioco di carte per bambini: si scartano le coppie, chi resta con la carta spaiata è l'asino (da 2 a 8
// giocatori, mazzo italiano da 40).
// Fonti lette il 10/12/2026: https://it.wikipedia.org/wiki/Asino_(gioco_di_carte) (testo integrale della voce) ·
// https://en.wikipedia.org/wiki/Old_maid_(card_game) (lo stesso gioco con le carte francesi, per confronto) ·
// docs/gaming-hub/ricerca/carte-italiane.md scheda 51.
//
// REGOLE (Wikipedia in italiano): il mazziere mette da parte una carta «senza essere vista da nessuno», poi dà tutte
// le altre «una per volta (capita spesso che alcuni ricevano una carta in meno, ma non è un problema)». Ognuno «deve
// scartare le coppie di carte dello stesso valore che ha in mano». Poi «chi ne ha di più inizia a giocare. Il giocatore
// di turno prende una carta a caso (senza vederla) dal giocatore alla sua sinistra. Se la carta presa fa coppia con una
// che ha già in mano allora può scartarle entrambe. Il turno passa poi al giocatore alla sua destra». «Alla fine una
// sola carta rimarrà spaiata»: chi ce l'ha in mano perde ed è l'asino.
//
// Posti in ordine di gioco (0, 1, 2…): il turno va a destra (posto + 1) e si pesca da sinistra (posto − 1), cioè da
// chi ha appena giocato. Chi non ha più carte è salvo e si salta: si pesca dal primo a sinistra che ha ancora carte.
//
// DOVE LA FONTE TACE (scelta fatta):
// - A pari carte comincia il primo dopo il mazziere. Il mazziere è l'ultimo posto: le carte si danno dal posto 0.
// - Lo scarto delle coppie è automatico, all'inizio e dopo ogni pesca. Non toglie scelte: il seme non conta, e tenere
//   una coppia in mano non serve mai (la fonte dice «deve» all'inizio e «può» dopo la pesca; la voce inglese: le
//   coppie si scartano). Con tre carte uguali se ne scartano due, con quattro due coppie (voce inglese).
// - L'ordine delle carte offerte: la fonte dice solo «a caso (senza vederla)». Qui a ogni turno il motore mescola la
//   mano di chi offre (s.offer, mai nella vista): chi pesca sceglie una posizione e la posizione non dice niente.
// - Il dito sulla carta (22/12/2026, interfaccia nostra, nessuna regola cambia): chi pesca può alzare una carta (`punta`)
//   e cambiare idea prima di prenderla. Tutti vedono quale posizione è alzata; che carta è lo sa solo chi la tiene in
//   mano, come al tavolo. `pesca` vale anche senza `punta` (il computer pesca e basta: il gesto lo mostra ui.frames).
//   I «trucchi» della fonte (mettere l'asino un po' più in alto nel ventaglio, le facce) restano alle persone: NON
//   realizzati.
// - Giocatori: Wikipedia «fino a 20», la voce inglese da 2; qui da 2 a 8 (in 8 sono 4 o 5 carte a testa).
//
// VARIANTI REALIZZATE (tutte da Wikipedia in italiano, «Variante»), opzione `carta`:
// - «a caso» (predefinita): la carta tolta non la vede nessuno; l'asino è la carta rimasta senza gemella.
// - «vecia» (Veneto): «l'asino è rappresentato dal fante di spade… Il mazziere scarta, ad inizio del gioco, uno degli
//   altri tre fanti, in modo che non vi sia che una coppia di fanti e la Vecia non possa fare coppia». Qui il fante
//   di spade non fa mai coppia; gli altri due fanti fanno coppia tra loro.
// - «gatto» (Gatto mammone, Campania): «la carta da lasciare isolata è il tre di bastoni». Come per la vecia si
//   toglie un altro tre (la fonte non lo ripete: è l'unico modo di lasciarlo isolato).
// - «ciuccio» (Basilicata): la carta isolata «può essere uno qualsiasi dei quattro cavalli». Qui si toglie un cavallo
//   a caso: tutti sanno che l'asino è un cavallo, non quale (lettura nostra della frase, dichiarata).
// PENITENZA (opzione, spenta di base): che chi perde ne paghi una è della tradizione, come la si sceglie è nostro. A mano
// finita il tavolo propone tre penitenze (penitenze.js) e i salvi votano, una volta sola; vince la più votata, a pari voti
// si tira a sorte. Il computer lascia scegliere le persone (`astieni`). Il tempo lo tiene il tavolo (rules.automatica).
// Il voto non tocca il risultato: l'asino è già deciso.
//
// NON REALIZZATA: «Uomo nero» (carte francesi, fante di picche): un altro mazzo, e ci sono mazzi dedicati in commercio.
import { deck40, rankOf } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { tempoPesca, tempoFinale } from './tempi.js';
import { PENITENZE } from './penitenze.js';

const ZERO_SEED = '0'.repeat(32);       // serve solo alla firma di createRng: lo stato salvato decide tutto
export const CARTA = Object.freeze({ caso: 'a caso', vecia: 'vecia', gatto: 'gatto', ciuccio: 'ciuccio' });
/** La carta fissa di ogni variante (non fa mai coppia). */
export const FISSA = Object.freeze({ [CARTA.vecia]: 'S8', [CARTA.gatto]: 'B3' });
const CAVALLO = 9;
/** Quante volte per turno si può spostare il dito: basta per far soffrire il vicino, e il registro della partita non cresce
 *  senza fine. Dopo, la carta scelta si alza solo sul telefono di chi pesca. */
export const PUNTA_MAX = 8;
/** Quante penitenze si propongono, e quanto tempo hanno i salvi per scegliere (ms). */
export const PROPOSTE = 3;
export const VOTO_MS = 20_000;

/** Toglie dalla mano le coppie di pari valore (mai la carta fissa). → le coppie tolte, in ordine di valore. */
function scartaCoppie(hand, fissa){
  const pairs = [];
  for (let r = 1; r <= 10; r++){
    const same = hand.filter((c) => c !== fissa && rankOf(c) === r);
    while (same.length >= 2){
      const pair = [same.shift(), same.shift()];
      for (const c of pair) hand.splice(hand.indexOf(c), 1);
      pairs.push(pair);
    }
  }
  return pairs;
}

const ordina = (hand) => hand.slice().sort((a, b) => rankOf(a) - rankOf(b) || (a < b ? -1 : 1));
const inGioco = (s, seat) => s.hands[seat].length > 0;
const totale = (s) => s.hands.reduce((t, h) => t + h.length, 0);

/** Il primo posto con carte a partire da `seat` nel verso dir (+1 a destra, −1 a sinistra), escluso `seat`. */
function vicino(s, seat, dir){
  for (let k = 1; k < s.n; k++){ const p = (seat + dir * k + s.n * k) % s.n; if (inGioco(s, p)) return p; }
  return null;
}

/** Chi è appena rimasto senza carte è salvo (in ordine: prima chi ha dato la carta, poi chi ha pescato). */
function salva(s, seats){
  const nuovi = seats.filter((p) => p != null && !inGioco(s, p) && !s.safe.includes(p));
  s.safe.push(...nuovi);
  return nuovi;
}

/** Prepara il turno di `seat`: da chi pesca e l'ordine (mescolato, nascosto) delle carte offerte. */
function turno(s, seat){
  s.dito = null; s.tocchi = 0;
  if (totale(s) <= 1){ s.phase = 'over'; s.turn = null; s.from = null; s.offer = []; if (s.options.penitenza) proponi(s); return; }
  s.turn = seat; s.from = vicino(s, seat, -1);
  const rng = createRng(ZERO_SEED, s.rng);
  s.offer = shuffle(s.hands[s.from], rng);
  s.rng = rng.state();
}

/** A mano finita: tre penitenze a caso, e tocca ai salvi. */
function proponi(s){
  const rng = createRng(ZERO_SEED, s.rng);
  s.phase = 'penitenza';
  s.penitenza = { scelte: shuffle(PENITENZE.slice(), rng).slice(0, PROPOSTE), voti: Array.from({ length: s.n }, () => null), scelta: null };
  s.rng = rng.state();
}
/** La più votata; a pari voti, o se nessuno ha scelto, a sorte tra le prime. */
function decidi(s){
  const p = s.penitenza, conti = p.scelte.map((_, k) => p.voti.filter((x) => x === k).length), top = Math.max(...conti);
  const prime = p.scelte.filter((_, k) => conti[k] === top);
  const rng = createRng(ZERO_SEED, s.rng);
  p.scelta = prime[rng.int(prime.length)];
  s.rng = rng.state();
  s.phase = 'over';
}
/** Chi è l'asino: l'unico con una carta in mano, quando la mano è finita. */
const asinoDi = (s) => (s.phase === 'gioco' ? -1 : s.hands.findIndex((h) => h.length > 0));

/** Il voto di un salvo (o il tempo finito): quando hanno votato tutti si decide subito. */
function votaPenitenza(state, seat, action){
  const s = structuredClone(state), p = s.penitenza;
  if (action?.type === 'tempo' && seat === s.safe[0]){ decidi(s); return s; }
  if (!s.safe.includes(seat)) throw new RuleError('La penitenza la sceglie chi si è salvato.', 'turno');
  if (p.voti[seat] != null) throw new RuleError('Hai già scelto.');
  if (action?.type === 'astieni') p.voti[seat] = -1;
  else if (action?.type === 'vota' && Number.isInteger(action.k) && action.k >= 0 && action.k < p.scelte.length) p.voti[seat] = action.k;
  else throw new RuleError('Questa penitenza non è tra quelle proposte.');
  if (s.safe.every((x) => p.voti[x] != null)) decidi(s);
  return s;
}

export default {
  id: 'asino',
  name: 'Asino',
  players: { min: 2, max: 8 },
  options: {
    // Wikipedia in italiano, «Variante» (testo in testa al file)
    carta: { default: CARTA.caso, values: [CARTA.caso, CARTA.vecia, CARTA.gatto, CARTA.ciuccio], advanced: false,
      label: 'La carta dell’asino',
      names: { [CARTA.caso]: 'Una a caso', [CARTA.vecia]: 'Fante di spade', [CARTA.gatto]: 'Tre di bastoni', [CARTA.ciuccio]: 'Un cavallo' },
      help: 'Con «Una a caso» nessuno sa qual è l’asino. Il fante di spade è la «vecia» del Veneto, il tre di bastoni è il «gatto mammone», il cavallo è il «ciuccio».' },
    penitenza: { default: false, values: [false, true], advanced: false,
      label: 'La penitenza', names: { false: 'No', true: 'La sceglie chi si è salvato' },
      help: 'Con «La sceglie chi si è salvato», a fine partita chi si è salvato vota una penitenza per l’asino, scegliendola fra tre.' },
  },

  setup({ seats, options, rng }){
    const fissa = FISSA[options.carta] || null;
    let deck = shuffle(deck40(), rng);
    // la carta tolta: una qualsiasi; con la carta fissa un'altra dello stesso valore; con il ciuccio un cavallo
    const tolte = deck.filter((c) => (fissa ? c !== fissa && rankOf(c) === rankOf(fissa) : options.carta === CARTA.ciuccio ? rankOf(c) === CAVALLO : true));
    const removed = tolte[rng.int(tolte.length)];
    deck = deck.filter((c) => c !== removed);
    const dealt = Array.from({ length: seats }, () => []);
    deck.forEach((c, i) => dealt[i % seats].push(c));
    const hands = dealt.map((h) => h.slice());
    const pairs = hands.map((h) => scartaCoppie(h, fissa));
    const s = { n: seats, options, phase: 'gioco', dealer: seats - 1, turn: null, from: null, offer: [], moveNo: 0,
      fissa, removed, dealt: dealt.map(ordina), hands: hands.map(ordina), pairs, safe: [], last: null, rng: rng.state() };
    salva(s, s.hands.map((_, p) => p));
    // comincia chi ha più carte; a pari carte il primo dopo il mazziere (posto 0)
    const most = Math.max(...s.hands.map((h) => h.length));
    turno(s, s.hands.findIndex((h) => h.length === most));
    return s;
  },

  legal(s, seat){
    if (s.phase === 'penitenza'){
      const vota = s.safe.includes(seat) && s.penitenza.voti[seat] == null ? [...s.penitenza.scelte.map((_, k) => ({ type: 'vota', k })), { type: 'astieni' }] : [];
      return seat === s.safe[0] ? [...vota, { type: 'tempo' }] : vota;   // `tempo` la fa il tavolo (automatica)
    }
    if (s.phase !== 'gioco' || s.turn !== seat) return [];
    // prima le pesche: chi ha fretta (il tempo scaduto, una mossa sbagliata del computer) prende la prima mossa valida
    const pesche = s.offer.map((_, pos) => ({ type: 'pesca', pos }));
    const punte = (s.tocchi ?? 0) < PUNTA_MAX ? s.offer.map((_, pos) => ({ type: 'punta', pos })).filter((a) => a.pos !== s.dito) : [];
    return [...pesche, ...punte];
  },
  /** Spostare il dito non è la mossa del turno: non dà altro tempo e non rimanda nessuno (table.js). */
  aParte: (action) => action?.type === 'punta',
  /** Per quanto gli schermi mostrano ancora l'ultima pesca (ui.frames): il computer dopo aspetta che finisca. */
  pausa(s){
    if (!s.last || s.phase === 'over') return 0;
    if (s.phase === 'penitenza') return s.penitenza.voti.every((x) => x == null) ? tempoFinale(s.last) : 0;
    return tempoPesca(s.last);
  },
  /** I salvi hanno 20 secondi per la penitenza, poi decide il tavolo con i voti che ci sono. */
  automatica: (s) => (s.phase === 'penitenza' ? { seat: s.safe[0], action: { type: 'tempo' }, ms: VOTO_MS, chiave: 'penitenza', fisso: true, conPersone: true } : null),

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (state.phase === 'penitenza') return votaPenitenza(state, seat, action);
    if (state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (action?.type !== 'pesca' && action?.type !== 'punta') throw new RuleError('Questa mossa non esiste nell’Asino.');
    if (!Number.isInteger(action.pos) || action.pos < 0 || action.pos >= state.offer.length) throw new RuleError('Questa carta non c’è.');
    const s = structuredClone(state);
    if (action.type === 'punta'){
      if ((s.tocchi ?? 0) >= PUNTA_MAX) throw new RuleError('Adesso prendi una carta.');
      s.dito = action.pos; s.tocchi = (s.tocchi ?? 0) + 1;
      return s;
    }
    const mirato = s.dito === action.pos;
    const from = s.from, card = s.offer[action.pos];
    s.hands[from].splice(s.hands[from].indexOf(card), 1);
    s.hands[seat].push(card);
    const pair = scartaCoppie(s.hands[seat], s.fissa)[0] || null;
    if (pair) s.pairs[seat].push(pair);
    s.hands[seat] = ordina(s.hands[seat]);
    const salvi = salva(s, [from, seat]);
    s.last = { n: ++s.moveNo, seat, from, pos: action.pos, card, pair, salvi, mirato };
    // il turno passa a destra, al primo che ha ancora carte
    turno(s, inGioco(s, (seat + 1) % s.n) ? (seat + 1) % s.n : vicino(s, seat, 1) ?? seat);
    return s;
  },

  /**
   * seat null = tavolo comune (TV): quante carte ha ognuno, le coppie scartate (sono sul tavolo, scoperte), chi è
   * salvo. Mai le mani, mai l'ordine delle carte offerte, mai la carta tolta prima della fine. La carta pescata la
   * vedono solo chi l'ha presa e chi l'ha data (last.card); se fa coppia la vedono tutti nella coppia scartata.
   * La carta sotto il dito (dito) è per tutti una posizione, che non dice niente perché la mano offerta è mescolata; solo
   * chi la tiene in mano sa quale delle SUE carte è (ditoCarta).
   * Mentre i salvi votano la penitenza si sa chi ha già votato, non che cosa; i voti si contano dopo.
   * A partita finita: la carta dell'asino, chi ce l'ha e la carta tolta.
   */
  view(s, seat){
    const over = s.phase !== 'gioco', loser = asinoDi(s), p = s.penitenza;
    const last = s.last ? { n: s.last.n, seat: s.last.seat, from: s.last.from, pos: s.last.pos, mirato: !!s.last.mirato, pair: s.last.pair, salvi: s.last.salvi } : null;
    const v = {
      phase: s.phase, seats: s.n, dealer: s.dealer, turn: s.turn, from: s.from, offerCount: s.offer.length, dito: s.dito ?? null,
      carta: s.options.carta, fissa: s.fissa,
      counts: s.hands.map((h) => h.length), pairs: s.pairs.map((p) => p.map((x) => x.slice())),
      safe: s.safe.slice(), last,
      asino: over && loser >= 0 ? { seat: loser, card: s.hands[loser][0] } : null,
      removed: over ? s.removed : null,
      penitenza: p ? { scelte: p.scelte.slice(), votato: p.voti.map((x) => x != null), scelta: p.scelta, conti: p.scelta ? p.scelte.map((_, k) => p.voti.filter((x) => x === k).length) : null } : null,
    };
    if (seat != null){
      v.seat = seat;
      v.hand = s.hands[seat].slice();
      if (seat === s.from && s.dito != null) v.ditoCarta = s.offer[s.dito];
      if (p) v.voto = p.voti[seat];
      if (last && (seat === s.last.seat || seat === s.last.from)) v.last = { ...last, card: s.last.card };
    }
    return v;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const loser = asinoDi(s);
    const winners = s.safe.slice();
    return { over: true, turn: null, result: { winners, ranking: [...winners, ...(loser >= 0 ? [loser] : [])], loser, asino: loser >= 0 ? s.hands[loser][0] : null,
      removed: s.removed, pairs: s.pairs.map((p) => p.length), draw: false, ...(s.penitenza ? { penitenza: s.penitenza.scelta } : {}) } };
  },
};
