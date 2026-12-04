// Cucù · gioco delle feste a eliminazione, una carta a testa (da 3 a 20 giocatori, mazzo italiano da 40).
// Fonti lette il 04/12/2026: https://it.wikipedia.org/wiki/Cucù_(gioco_di_carte) (testo integrale della voce) ·
// https://www.pagat.com/cuckoo/ e https://www.pagat.com/cuckoo/cuckoo.html (lo stesso gioco con le carte francesi) ·
// https://www.pagat.com/cuckoo/cucu.html (il cucù con il mazzo dedicato di Campli: NON è questo gioco, serve solo
// da confronto) · docs/gaming-hub/ricerca/giochi-delle-feste.md §5.1 e carte-italiane.md scheda 47.
//
// REGOLE (Wikipedia; pagat concorda): valori dall'asso (1, la più bassa) al re (10, la più alta): asso, 2…7, fante,
// cavallo, re; il seme non conta. Una carta coperta a testa. Comincia chi sta dopo il mazziere e si va avanti in
// ordine di gioco: al proprio turno ognuno TIENE la carta o la SCAMBIA con il giocatore successivo, che non può
// rifiutare, a meno che abbia un re: lo mostra dicendo «cucù» e lo scambio non avviene («il cucù si gira solo se il
// precedente giocatore chiede di cambiare»). Il mazziere gioca per ultimo: tiene la sua carta oppure «spacca il
// mazzo» e prende una carta a caso, «ferma restando la clausola del cucù»: come scrive pagat, se la carta presa dal
// mazzo è un re il mazziere tiene la sua (qui il re pescato si mostra a tutti). Poi si scoprono tutte le carte: chi
// ha la carta più bassa perde una vita; se sono più d'uno a pari merito, la perde ciascuno (entrambe le fonti). Chi
// finisce le vite è eliminato; l'ultimo rimasto vince.
//
// DOVE LE FONTI DIFFERISCONO O TACCIONO (scelta fatta → variante, se c'è):
// - Il mazziere non guarda la propria carta fino al termine del giocatore precedente (Wikipedia); pagat lascia
//   guardare a tutti. Qui Wikipedia: sul telefono del mazziere la carta resta coperta finché non tocca a lui.
// - Un giocatore che ha il re può comunque scambiare (nessuna fonte lo vieta: è solo una mossa sciocca).
// - Pari all'ultima vita: se TUTTI quelli rimasti perderebbero l'ultima vita nella stessa mano, Wikipedia non dice
//   niente; pagat elenca cinque soluzioni senza sceglierne una. Variante `ultimaParita`: «si rigioca» (pagat, regola
//   2: tengono l'ultima vita e si ridà; predefinita) oppure «vincono insieme» (pagat, regola 1). Le regole 3-5 di
//   pagat riguardano il piatto in denaro: non realizzate.
// - Chi dà le carte nella mano successiva: le fonti non lo dicono. Qui il mazzo passa al primo dopo il mazziere che
//   è ancora in gioco (come nella maggior parte dei giochi di carte). Il primo mazziere è l'ultimo posto: comincia il
//   posto 0. Il mazzo intero si rimescola a ogni mano.
// - Il numero di giocatori: Wikipedia «da 2 a 20»; qui da 3 a 20, come nel catalogo (in due si arriva comunque
//   giocando, quando gli altri sono stati eliminati).
//
// VARIANTI REALIZZATE (tutte da Wikipedia, «Situazioni limite e varianti»):
// - `vite`: 3 (predefinito) o 5. Le vite sono segnalini senza alcun valore: niente piatto, niente denaro.
// - `mazziereRe`: se il mazziere ha un re, la mano si chiude subito senza scambi (il re si mostra).
// - `assoDenari`: l'asso di denari fa perdere due vite invece di una.
// - `dieciDenari`: chi a fine mano ha il re di denari (il «dieci di denari») guadagna una vita, se non ne ha già il
//   numero iniziale («chi ha tre vite non può usufruire di questa regola»). Non vale se nella mano perde anche lui
//   (succede solo se hanno tutti un re).
// NON REALIZZATE (dichiarate): «ponte» o saltacavallo (il cavallo fa saltare lo scambio: troppi casi che la fonte non
// chiarisce), «bussata» e «morto» (regole di comportamento al tavolo), dieci di denari che blocca tutti gli scambi,
// «Mamone» (3 di bastoni), il cucù di Campli con il mazzo dedicato, il rientro a pagamento.
//
// Posti in ordine di gioco (0, 1, 2…): dal vivo si gira in senso antiorario, cominciando alla destra del mazziere.
import { deck40, rankOf } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const ZERO_SEED = '0'.repeat(32);       // serve solo alla firma di createRng: lo stato salvato decide tutto
export const KING = 10;
export const ASSO_DENARI = 'D1';
export const DIECI_DENARI = 'D10';
export const OPT = Object.freeze({ rigioca: 'si rigioca', insieme: 'vincono insieme' });
const isKing = (card) => rankOf(card) === KING;
const aliveSeats = (s) => s.lives.flatMap((l, i) => (l > 0 ? [i] : []));

/** Il primo posto dopo `seat` che ha ancora vite (in ordine di gioco). */
function nextAlive(s, seat){
  for (let k = 1; k <= s.n; k++){ const p = (seat + k) % s.n; if (s.lives[p] > 0) return p; }
  return seat;
}

function deal(s){
  const rng = createRng(ZERO_SEED, s.rng);
  const deck = shuffle(deck40(), rng);
  s.rng = rng.state();
  s.order = [];
  for (let p = nextAlive(s, s.dealer); ; p = nextAlive(s, p)){ s.order.push(p); if (p === s.dealer) break; }
  s.cards = Array(s.n).fill(null);
  for (const p of s.order) s.cards[p] = deck.shift();
  s.stock = deck;
  s.shown = Array(s.n).fill(false);
  s.acts = Array(s.n).fill(null);
  s.cut = null; s.summary = null; s.last = null;
  s.phase = 'giro'; s.turn = s.order[0];
  if (s.options.mazziereRe && isKing(s.cards[s.dealer])){
    s.shown[s.dealer] = true;
    s.last = { n: ++s.moveNo, seat: s.dealer, type: 'mazziere-re' };
    settle(s);
  }
}

/** Fine della mano: si scopre tutto, chi ha la carta più bassa perde una vita (a pari merito tutti). */
function settle(s){
  const alive = s.order.slice();
  const low = Math.min(...alive.map((p) => rankOf(s.cards[p])));
  const losers = alive.filter((p) => rankOf(s.cards[p]) === low);
  const delta = Array(s.n).fill(0);
  for (const p of losers) delta[p] = -(s.options.assoDenari && s.cards[p] === ASSO_DENARI ? 2 : 1);
  if (s.options.dieciDenari){
    const p = alive.find((x) => s.cards[x] === DIECI_DENARI);
    if (p != null && !losers.includes(p) && s.lives[p] < s.options.vite) delta[p] = 1;
  }
  const after = s.lives.map((l, i) => Math.max(0, l + delta[i]));
  let replay = false, together = false;
  if (after.every((l) => l <= 0)){                                   // tutti fuori nella stessa mano
    if (s.options.ultimaParita === OPT.insieme) together = true;
    else { replay = true; delta.fill(0); }
  }
  const lives = replay ? s.lives.slice() : after;
  const out = alive.filter((p) => s.lives[p] > 0 && lives[p] <= 0);
  s.lives = lives;
  if (out.length) s.outOrder.push(out);
  const left = aliveSeats(s);
  s.final = left.length <= 1 || together;
  s.summary = { hand: s.hand, cards: s.cards.slice(), low, losers, delta, out, replay, together,
    winners: s.final ? (left.length ? left : out) : null };
  s.phase = 'scoperta'; s.turn = null;
}

function next(s, seat){
  const i = s.order.indexOf(seat);
  if (i < s.order.length - 1) s.turn = s.order[i + 1];
  else settle(s);
}

export default {
  id: 'cucu',
  name: 'Cucù',
  players: { min: 3, max: 20 },
  options: {
    vite: { default: 3, values: [3, 5], advanced: false,
      label: 'Vite a testa', names: { 3: '3 vite', 5: '5 vite' },
      help: 'Con 5 vite la partita dura di più. Le vite sono segnalini senza valore.' },
    mazziereRe: { default: false, values: [false, true], advanced: true,
      label: 'Se il mazziere ha un re', names: { false: 'Si gioca lo stesso', true: 'La mano finisce subito' },
      help: 'Con «La mano finisce subito» il mazziere mostra il re e nessuno scambia la carta.' },
    assoDenari: { default: false, values: [false, true], advanced: true,
      label: 'Asso di denari', names: { false: 'Come le altre carte', true: 'Fa perdere due vite' },
      help: 'Chi resta con l’asso di denari perde due vite invece di una.' },
    dieciDenari: { default: false, values: [false, true], advanced: true,
      label: 'Re di denari', names: { false: 'Come le altre carte', true: 'Fa riprendere una vita' },
      help: 'Chi finisce la mano con il re di denari riprende una vita, se ne ha perse.' },
    ultimaParita: { default: OPT.rigioca, values: [OPT.rigioca, OPT.insieme], advanced: true,
      label: 'Se tutti perdono l’ultima vita insieme', names: { [OPT.rigioca]: 'Si rigioca la mano', [OPT.insieme]: 'Vincono insieme' },
      help: 'Capita alla fine, quando restano in pochi.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'giro', hand: 1, dealer: seats - 1, turn: null, moveNo: 0,
      lives: Array(seats).fill(options.vite), rng: rng.state(), order: [], cards: [], stock: [], shown: [], acts: [],
      cut: null, last: null, summary: null, final: false, outOrder: [] };
    deal(s);
    return s;
  },

  legal(s, seat){
    if (s.phase === 'scoperta') return [{ type: 'avanti' }];
    if (s.phase !== 'giro' || s.turn !== seat) return [];
    if (seat === s.dealer) return s.stock.length ? [{ type: 'tengo' }, { type: 'mazzo' }] : [{ type: 'tengo' }];
    return [{ type: 'tengo' }, { type: 'scambio' }];
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    const s = structuredClone(state);
    if (type === 'avanti'){
      if (s.phase !== 'scoperta') throw new RuleError('La mano non è ancora finita.', 'turno');
      if (s.final){ s.phase = 'over'; s.turn = null; return s; }
      s.dealer = nextAlive(s, s.dealer); s.hand++;
      deal(s);
      return s;
    }
    if (s.phase !== 'giro' || s.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (type === 'tengo'){
      s.acts[seat] = 'tiene';
      s.last = { n: ++s.moveNo, seat, type: 'tiene' };
    } else if (type === 'scambio'){
      if (seat === s.dealer) throw new RuleError('Dopo il mazziere non c’è nessuno: puoi cambiare la carta con il mazzo.');
      const to = s.order[s.order.indexOf(seat) + 1];
      if (isKing(s.cards[to])){
        s.shown[to] = true; s.acts[seat] = 'bloccato';
        s.last = { n: ++s.moveNo, seat, type: 'cucu', to };
      } else {
        [s.cards[seat], s.cards[to]] = [s.cards[to], s.cards[seat]];
        s.acts[seat] = 'scambia';
        s.last = { n: ++s.moveNo, seat, type: 'scambia', to };
      }
    } else if (type === 'mazzo'){
      if (seat !== s.dealer) throw new RuleError('Con il mazzo cambia solo il mazziere.');
      if (!s.stock.length) throw new RuleError('Il mazzo è finito.');
      const card = s.stock.shift();
      if (isKing(card)){
        s.cut = card; s.acts[seat] = 'mazzo-re';
        s.last = { n: ++s.moveNo, seat, type: 'mazzo-re' };
      } else {
        s.cards[seat] = card; s.acts[seat] = 'mazzo';
        s.last = { n: ++s.moveNo, seat, type: 'mazzo' };
      }
    } else throw new RuleError('Questa mossa non esiste nel Cucù.');
    next(s, seat);
    return s;
  },

  /**
   * seat null = tavolo comune (TV). Le carte si vedono solo alla scoperta; prima, solo i re mostrati con il «cucù».
   * Ognuno vede la propria carta, tranne il mazziere finché non tocca a lui (Wikipedia). Mai il mazzo.
   */
  view(s, seat){
    const open = s.phase === 'scoperta' || s.phase === 'over';
    const players = s.lives.map((l, i) => {
      const inHand = s.cards[i] != null;
      const visible = inHand && (open || s.shown[i]);
      return { in: l > 0 || (open && inHand), card: visible ? s.cards[i] : null, shown: !!s.shown[i], act: s.acts[i], lives: l, out: l <= 0 };
    });
    const v = {
      phase: s.phase, seats: s.n, hand: s.hand, dealer: s.dealer, turn: s.turn, order: s.order.slice(),
      lives: s.lives.slice(), maxLives: s.options.vite, players, stockCount: s.stock.length,
      cut: s.cut, last: s.last, summary: open ? s.summary : null, final: open ? s.final : false,
      next: s.phase === 'giro' && s.turn != null && s.turn !== s.dealer ? s.order[s.order.indexOf(s.turn) + 1] : null,
    };
    if (seat != null){
      v.seat = seat;
      const blind = seat === s.dealer && s.phase === 'giro' && s.turn !== seat && !s.shown[seat];
      v.card = s.cards[seat] != null && !blind ? s.cards[seat] : null;
      v.blind = blind && s.cards[seat] != null;
    }
    return v;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'giro' ? s.turn : null };
    const winners = s.summary?.winners || aliveSeats(s);
    const ranking = [...winners];
    for (let k = s.outOrder.length - 1; k >= 0; k--) for (const p of s.outOrder[k]) if (!ranking.includes(p)) ranking.push(p);
    for (let p = 0; p < s.n; p++) if (!ranking.includes(p)) ranking.push(p);
    return { over: true, turn: null, result: { winners, ranking, lives: s.lives.slice(), hands: s.hand, draw: winners.length > 1 } };
  },
};
