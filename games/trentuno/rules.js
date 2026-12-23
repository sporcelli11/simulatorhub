// Trentuno · gioco delle feste a eliminazione: tre carte, pesca e scarta, bussata (da 2 a 8, mazzo italiano da 40).
// Fonti rilette il 10/12/2026: https://it.wikipedia.org/wiki/Trentuno_(gioco) (testo integrale della voce; ha l'avviso
// «senza fonti») · https://www.pagat.com/draw/scat.html (Thirty-One / Scat: lo stesso gioco con le carte francesi, con
// una nota sulla versione italiana a 40 carte) · docs/gaming-hub/ricerca/giochi-delle-feste.md §5.2, carte-italiane.md
// schede 40-41.
//
// REGOLE (le due fonti concordano): asso 11, figure 10, dal 2 al 7 il loro numero. Il punteggio di una mano è la somma
// più alta delle carte di UN solo seme (asso di denari, asso di bastoni e re di spade: 11; asso, re e fante di coppe:
// 31). Tre carte coperte a testa, il mazzo in mezzo e una carta scoperta accanto (il pozzo). Comincia chi sta dopo il
// mazziere. Al proprio turno si prende la carta in cima al mazzo o quella in cima al pozzo, poi se ne scarta una sul
// pozzo. Chi fa 31 mostra subito le carte e la mano finisce («anche se fa trentuno nel primo giro»): gli altri
// perdono una vita. Al proprio turno, INVECE di pescare, si può bussare: è l'ultimo giro, poi si scoprono le carte e
// chi ha il punteggio più basso perde una vita; se i più bassi sono più d'uno, la perde ciascuno. Tre vite a testa;
// chi le finisce esce; vince l'ultimo rimasto. Le vite sono segnalini senza alcun valore: niente piatto.
//
// DOVE LE FONTI DIFFERISCONO O TACCIONO (scelta fatta → variante, se c'è):
// - Che cosa fa chi bussa. pagat: non pesca e non scarta, tiene le carte che ha. Wikipedia: «pone nel mazzo degli
//   scarti la carta che avrebbe potuto pescare» (frase oscura). Qui pagat.
// - Bussare al primo giro. Wikipedia: «è impossibile effettuare la bussata alla prima mano»; pagat non lo vieta (e nota
//   che alcuni programmi lo vietano). Variante `primoGiro`: «No» (Wikipedia, predefinita) / «Sì» (pagat).
//   Wikipedia vieta anche di bussare «dopo che il giocatore precedente ha scartato una figura»: NON realizzato
//   (nessun'altra fonte lo conosce).
// - Quanto dura l'ultimo giro. pagat: ogni altro giocatore gioca ancora una volta, fino a chi sta prima di chi ha
//   bussato. Wikipedia: «la mano termina al mazziere» (chi viene dopo il mazziere non gioca più). Variante
//   `ultimoGiro`: «Un turno a testa» (pagat, predefinita: tutti hanno le stesse occasioni) / «Fino al mazziere».
// - Pari tra chi ha bussato e un altro, tutti e due i più bassi. Wikipedia: «perde chi ha bussato» (solo lui). pagat:
//   chi ha bussato è salvo e la vita la perdono gli altri a pari con lui. Variante `pariBussata`: «Perde chi ha
//   bussato» (Wikipedia, predefinita) / «Perdono gli altri» (pagat).
// - Chi ha bussato è il più basso da solo. Wikipedia: una vita, come tutti. pagat: due vite. Variante `bussataBassa`:
//   1 (predefinita) / 2.
// - Un 31 dopo la bussata. Wikipedia: «uno dei vantaggi del bussare è che si è coperti da un eventuale 31 … Tutti
//   pagano indistintamente, tranne chi ha bussato». pagat: anche chi ha bussato perde una vita. Variante `coperto`:
//   «Sì» (Wikipedia, predefinita) / «No» (pagat).
// - Il 31 con le carte appena date. pagat: si mostra subito, senza giocare; se sono più d'uno, quelli sono salvi e gli
//   altri perdono una vita. Wikipedia: il 31 vale «anche nel primo giro». Qui pagat. Il 31 si mostra sempre (pagat:
//   un 31 non dichiarato subito non vale più; Wikipedia: «si interrompe la mano mostrando le proprie carte»): il
//   motore lo dichiara da solo dopo lo scarto.
// - La carta presa dal pozzo non si può scartare nello stesso turno; quella presa dal mazzo sì (pagat; Wikipedia tace).
// - Mazzo finito. Wikipedia tace. pagat: si va avanti solo finché ognuno prende lo scarto di chi lo precede; quando
//   chi è di turno non lo vuole, la mano finisce e si scoprono le carte: il più basso perde una vita (a pari, tutti).
//   Qui: con il mazzo finito chi è di turno può prendere dal pozzo, bussare, oppure «Carte in tavola» (mossa 'basta').
//   Se qualcuno ha già bussato 'basta' vuol dire «Passo»: tocca al prossimo e la mano si chiude quando hanno giocato
//   tutti (un turno a testa). Fino al 22/12/2026 chiudeva la mano per tutti, e chi doveva ancora giocare saltava il suo
//   ultimo turno: un errore nostro (in otto succedeva in quasi una mano su cinque). La frase di pagat sul mazzo finito
//   parla di quando nessuno ha bussato; sul caso con la bussata le fonti tacciono.
//   In 8 il mazzo ha 15 carte dopo la distribuzione (40 − 24 − 1): basta sempre per dare le carte.
// - Tutti i rimasti perderebbero l'ultima vita insieme (succede solo a mazzo finito, senza bussata, tutti pari).
//   pagat: la mano si rigioca. Wikipedia ha una regola sua (rientrano tutti gli eliminati con una vita): non
//   realizzata. Qui pagat: nessuno perde la vita e si ridanno le carte.
// - Chi dà le carte: Wikipedia, il mazziere cambia a ogni mano passando al giocatore a fianco. Qui passa al primo
//   ancora in gioco dopo di lui. Il primo mazziere è l'ultimo posto: comincia il posto 0.
// - Tornare in vita (Wikipedia, «Per tornare in vita», riletta il 22/12/2026): quelli che sono fuori scelgono un numero
//   tra 2 e 31; se è uguale al punteggio più basso della mano dopo, uno di loro rientra con una vita (a sorte se sono più
//   d'uno); vale finché in vita sono almeno tre. Variante `rientro`, spenta. SCELTE NOSTRE: sulla pagina quelli che sono
//   fuori si accordano su un numero solo, qui ognuno sceglie il suo dal telefono (chi è lontano non si può accordare) e
//   si tira a sorte solo tra chi l'ha preso; il numero si sceglie una volta per mano e prima che qualcuno bussi; resta
//   segreto fino alla scoperta; se la mano la chiude un 31 non c'è un punteggio più basso e nessuno rientra; se resta
//   uno solo in vita la partita è finita.
// - Giocatori: Wikipedia «2+» in testa e «da 4 a 7» nel testo; pagat «da 2 a 9 o più». Qui da 2 a 8.
//
// NON REALIZZATE (dichiarate): il 31 «alla prima e alla seconda mano» che fa ridare le carte (Wikipedia); 3 e 5 dello stesso seme = 30 e mezzo
// (Wikipedia: solo a Servigliano); tre carte uguali = 30 e mezzo, punteggio minimo per bussare, giocare ancora a zero
// vite (pagat, varianti americane); la vita persa da chi tocca le carte prima del segnale del mazziere (Wikipedia: è
// una regola di comportamento al tavolo); la versione italiana descritta in una nota di pagat (riletta il 18/12/2026:
// tre carte uguali battono il 31, i tris si confrontano dall'asso in giù, e chi ha 31 non chiude la mano ma bussa come
// gli altri). Wikipedia, che descrive il gioco italiano, non la conosce: resta una scelta per l'utente
// (docs/qa/audit-giochi/pesca-e-scarto.md).
//
// Posti in ordine di gioco (0, 1, 2…): dal vivo si gira in senso antiorario, cominciando alla destra del mazziere.
import { deck40, rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const ZERO_SEED = '0'.repeat(32);       // serve solo alla firma di createRng: lo stato salvato decide tutto
export const TRENTUNO = 31;
export const GIRO = Object.freeze({ tutti: 'un turno a testa', mazziere: 'fino al mazziere' });
/** Il rientro di chi è fuori: i numeri che si possono scegliere e quanti devono essere ancora in vita (Wikipedia). */
export const RIENTRO = Object.freeze({ da: 2, a: 31, vivi: 3 });
export const PARI = Object.freeze({ bussa: 'perde chi ha bussato', altri: 'perdono gli altri' });

/** Quanto vale una carta: asso 11, figure 10, le altre il loro numero. */
export const valore = (card) => { const r = rankOf(card); return r === 1 ? 11 : r >= 8 ? 10 : r; };
/** I punti seme per seme: { C: 21, D: 7 } (solo i semi che ci sono). */
export function perSeme(cards){
  const out = {};
  for (const c of cards) out[suitOf(c)] = (out[suitOf(c)] || 0) + valore(c);
  return out;
}
/** Il punteggio di una mano: la somma più alta in un solo seme. */
export const punteggio = (cards) => Math.max(0, ...Object.values(perSeme(cards)));

// ---------- i tempi della regia: gli stessi per il tavolo (rules.pausa) e per gli schermi (ui.frames) ----------
/** Dopo una bussata la stanza si ferma: il pugno sulla TV, poi gioca il prossimo. */
export const BUSSATA_MS = 2200;
/** La scoperta delle carte dura al più così, anche in otto. */
export const SCOPERTA_MAX = 4000;
/** Il tempo per leggere com'è andata, prima che le carte si ridiano da sole. */
export const LEGGI_MS = 7000;
const GIRO_CARTE = 400;   // quanto dura il giro di una mano sulla TV (--dur-ampio)
const FERMI = 400;        // un attimo per leggere l'ultimo punteggio, prima che il cuore si rompa
/** In che ordine si scoprono le mani: chi ha fatto 31 per primo, poi il giro, chi ha bussato per ultimo. */
export function ordineScoperta(order, knocker, chi = []){
  const primi = order.filter((p) => chi.includes(p));
  const ultimo = order.filter((p) => p === knocker && !chi.includes(p));
  return [...primi, ...order.filter((p) => !primi.includes(p) && !ultimo.includes(p)), ...ultimo];
}
/** Quando comincia a girarsi ognuna delle n mani (ms) e quando è finito tutto. L'ultima si fa aspettare un poco di più;
 *  dopo un 31 il giro è svelto: si sa già com'è andata. */
export function tempiScoperta(n, { svelto = false } = {}){
  const passo = Math.min(svelto ? 280 : 700, (SCOPERTA_MAX - GIRO_CARTE - FERMI) / Math.max(1, n - 0.4));
  const ritardi = Array.from({ length: n }, (_, k) => Math.round(k === n - 1 && n > 1 ? (k + 0.6) * passo : k * passo));
  return { ritardi, tot: (ritardi[n - 1] || 0) + GIRO_CARTE + FERMI };
}

const aliveSeats = (s) => s.lives.flatMap((l, i) => (l > 0 ? [i] : []));
function nextAlive(s, seat){
  for (let k = 1; k <= s.n; k++){ const p = (seat + k) % s.n; if (s.lives[p] > 0) return p; }
  return seat;
}
const dopo = (s, seat) => s.order[(s.order.indexOf(seat) + 1) % s.order.length];

function deal(s){
  const rng = createRng(ZERO_SEED, s.rng);
  const deck = shuffle(deck40(), rng);
  s.rng = rng.state();
  s.order = [];
  for (let p = nextAlive(s, s.dealer); ; p = nextAlive(s, p)){ s.order.push(p); if (p === s.dealer) break; }
  s.hands = Array.from({ length: s.n }, () => []);
  for (let k = 0; k < 3; k++) for (const p of s.order) s.hands[p].push(deck.shift());
  s.pile = [deck.shift()];
  s.stock = deck;
  s.turni = Array(s.n).fill(0);
  s.knocker = null; s.coda = null; s.presa = null; s.pescata = null; s.summary = null; s.last = null;
  if (s.options.rientro) s.numeri = Array(s.n).fill(null);
  s.phase = 'pesca'; s.turn = s.order[0];
  const subito = s.order.filter((p) => punteggio(s.hands[p]) === TRENTUNO);
  if (subito.length) settle(s, 'trentuno', subito);
}

/** Chi è fuori può scegliere il numero adesso? (variante `rientro`): finché nessuno ha bussato, con almeno tre in vita. */
const numeriAperti = (s) => !!s.options.rientro && (s.phase === 'pesca' || s.phase === 'scarta') && s.knocker == null && s.order.length >= RIENTRO.vivi;
/** Questo posto è fuori e non ha ancora scelto. */
const puoScegliere = (s, seat) => numeriAperti(s) && !s.order.includes(seat) && s.numeri[seat] == null;

/** Chi è fuori e ha preso il punteggio più basso: ne rientra uno, a sorte (lo stato del caso è nella partita: il rigioco
 *  dà lo stesso). → { candidati, chi } o null */
function rientra(s, low){
  const candidati = s.numeri.flatMap((n, p) => (n != null && n === low ? [p] : []));
  if (!candidati.length) return null;
  let chi = candidati[0];
  if (candidati.length > 1){
    const rng = createRng(ZERO_SEED, s.rng);
    chi = shuffle(candidati, rng)[0];
    s.rng = rng.state();
  }
  s.lives[chi] = 1;
  s.outOrder = s.outOrder.map((g) => g.filter((p) => p !== chi)).filter((g) => g.length);
  return { candidati, chi };
}

/** Fine della mano. motivo: 'trentuno' (chi: quelli che l'hanno fatto), 'bussata' (ultimo giro finito), 'mazzo'
 *  (mazzo finito, nessuno ha bussato e chi è di turno non vuole lo scarto). */
function settle(s, motivo, chi = []){
  const alive = s.order.slice(), before = s.lives.slice(), o = s.options;
  const scores = s.hands.map((h, p) => (alive.includes(p) ? punteggio(h) : null));
  const delta = Array(s.n).fill(0);
  let low = null, losers;
  if (motivo === 'trentuno'){
    losers = alive.filter((p) => !chi.includes(p) && !(o.coperto && p === s.knocker));
    for (const p of losers) delta[p] = -1;
  } else {
    low = Math.min(...alive.map((p) => scores[p]));
    losers = alive.filter((p) => scores[p] === low);
    if (s.knocker != null && losers.includes(s.knocker)){
      if (losers.length === 1) delta[s.knocker] = -o.bussataBassa;
      else if (o.pariBussata === PARI.bussa) losers = [s.knocker];
      else losers = losers.filter((p) => p !== s.knocker);
    }
    for (const p of losers) if (!delta[p]) delta[p] = -1;
  }
  let replay = false;
  if (alive.every((p) => s.lives[p] + delta[p] <= 0)){ replay = true; delta.fill(0); }   // pagat: si rigioca
  s.lives = s.lives.map((l, i) => Math.max(0, l + delta[i]));
  const out = alive.filter((p) => s.lives[p] <= 0);
  if (out.length) s.outOrder.push(out);
  const left = aliveSeats(s);
  s.final = left.length <= 1;
  s.summary = { hand: s.hand, motivo, chi, knocker: s.knocker, hands: s.hands.map((h) => h.slice()), scores, low,
    losers: replay ? [] : losers, pari: replay ? losers : [], delta, out, replay, winners: s.final ? left : null, before };
  if (o.rientro){
    s.summary.numeri = s.numeri.slice();
    s.summary.rientra = low != null && !replay && !s.final ? rientra(s, low) : null;
  }
  s.phase = 'scoperta'; s.turn = null; s.presa = null; s.pescata = null;
}

/** Dopo lo scarto (o la bussata): tocca al prossimo; nell'ultimo giro, finita la coda, si scoprono le carte. */
function avanza(s, seat){
  if (s.coda){
    if (!s.coda.length) return settle(s, 'bussata');
    s.turn = s.coda.shift();
  } else s.turn = dopo(s, seat);
  s.phase = 'pesca';
}

const puoBussare = (s, seat) => s.knocker == null && (s.options.primoGiro || s.turni[seat] > 0);

export default {
  id: 'trentuno',
  name: 'Trentuno',
  players: { min: 2, max: 8 },
  options: {
    primoGiro: { default: false, values: [false, true], advanced: false,
      label: 'Si può bussare al primo giro?', names: { false: 'No', true: 'Sì' },
      help: 'Con «No» ognuno gioca almeno un turno prima che qualcuno bussi.' },
    rientro: { default: false, values: [false, true], advanced: false,
      label: 'Chi è fuori può rientrare?', names: { false: 'No', true: 'Sì' },
      help: 'Con «Sì» chi è fuori sceglie un numero da 2 a 31. Se è il punteggio più basso della mano, rientra con una vita. Vale finché giocano almeno in 3.' },
    ultimoGiro: { default: GIRO.tutti, values: [GIRO.tutti, GIRO.mazziere], advanced: true,
      label: 'Dopo la bussata', names: { [GIRO.tutti]: 'Un turno a testa', [GIRO.mazziere]: 'Si arriva al mazziere' },
      help: 'Con «Si arriva al mazziere» chi viene dopo il mazziere non gioca più.' },
    coperto: { default: true, values: [true, false], advanced: true,
      label: 'Chi ha bussato è al riparo dal 31?', names: { true: 'Sì', false: 'No' },
      help: 'Con «Sì», se un altro fa 31 nell’ultimo giro chi ha bussato non perde la vita.' },
    pariBussata: { default: PARI.bussa, values: [PARI.bussa, PARI.altri], advanced: true,
      label: 'Chi ha bussato ha il punteggio più basso, alla pari con un altro', names: { [PARI.bussa]: 'Perde solo lui', [PARI.altri]: 'Perdono gli altri' },
      help: 'Vale quando chi ha bussato e un altro hanno gli stessi punti, e sono i più bassi.' },
    bussataBassa: { default: 1, values: [1, 2], advanced: true,
      label: 'Chi ha bussato ha il punteggio più basso di tutti', names: { 1: 'Perde una vita', 2: 'Perde due vite' },
      help: 'Con «Perde due vite» bussare con pochi punti è un rischio.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'pesca', hand: 1, dealer: seats - 1, turn: null, moveNo: 0,
      lives: Array(seats).fill(3), rng: rng.state(), order: [], hands: [], stock: [], pile: [], turni: [],
      knocker: null, coda: null, presa: null, pescata: null, last: null, summary: null, final: false, outOrder: [] };
    deal(s);
    return s;
  },

  legal(s, seat){
    // «da sé» è la mossa del tavolo (automatica), sul posto di chi ha dato le carte: così il capotavola tiene la sua
    if (s.phase === 'scoperta') return seat === s.dealer ? [{ type: 'avanti' }, { type: 'avanti', daSe: true }] : [{ type: 'avanti' }];
    if (puoScegliere(s, seat)) return Array.from({ length: RIENTRO.a - RIENTRO.da + 1 }, (_, k) => ({ type: 'numero', n: RIENTRO.da + k }));
    if (s.turn !== seat) return [];
    if (s.phase === 'pesca'){
      const out = [];
      if (s.stock.length) out.push({ type: 'pesca', da: 'mazzo' });
      if (s.pile.length) out.push({ type: 'pesca', da: 'pozzo' });
      if (puoBussare(s, seat)) out.push({ type: 'bussa' });
      if (!s.stock.length) out.push({ type: 'basta' });
      return out;
    }
    if (s.phase === 'scarta') return s.hands[seat].filter((c) => c !== s.presa).map((card) => ({ type: 'scarta', card }));
    return [];
  },

  apply(state, seat, action){
    const type = action?.type;
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    const s = structuredClone(state);
    if (type === 'avanti'){
      if (s.phase !== 'scoperta') throw new RuleError('La mano non è ancora finita.', 'turno');
      if (s.final){ s.phase = 'over'; s.turn = null; return s; }
      if (!s.summary.replay) s.dealer = nextAlive(s, s.dealer);
      s.hand++;
      deal(s);
      return s;
    }
    if (type === 'numero'){
      if (!s.options.rientro) throw new RuleError('In questa partita chi è fuori non rientra.');
      if (s.order.includes(seat)) throw new RuleError('Il numero lo sceglie chi è fuori.');
      if (s.phase === 'scoperta') throw new RuleError('La mano è finita.');
      if (s.order.length < RIENTRO.vivi) throw new RuleError('Sono rimasti in due: non si rientra più.');
      if (s.knocker != null) throw new RuleError('Qualcuno ha bussato: il numero non si sceglie più.');
      if (s.numeri[seat] != null) throw new RuleError('Hai già scelto il numero di questa mano.');
      if (!Number.isInteger(action.n) || action.n < RIENTRO.da || action.n > RIENTRO.a) throw new RuleError('Il numero va da 2 a 31.');
      // fuori dal giro: non è l'ultima mossa del tavolo e non dice il numero a nessuno
      s.numeri[seat] = action.n;
      return s;
    }
    if (s.phase === 'scoperta' || s.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (type === 'pesca'){
      if (s.phase !== 'pesca') throw new RuleError('Hai già pescato: ora scarta una carta.');
      const da = action.da;
      if (da === 'mazzo'){
        if (!s.stock.length) throw new RuleError('Il mazzo è finito.');
        s.pescata = s.stock.shift(); s.presa = null;
      } else if (da === 'pozzo'){
        if (!s.pile.length) throw new RuleError('Il pozzo è vuoto.');
        s.pescata = s.pile.pop(); s.presa = s.pescata;
      } else throw new RuleError('Si pesca dal mazzo o dal pozzo.');
      s.hands[seat].push(s.pescata);
      s.phase = 'scarta';
      s.last = { n: ++s.moveNo, seat, type: 'pesca', da, ...(da === 'pozzo' ? { card: s.pescata } : {}) };
      return s;
    }
    if (type === 'scarta'){
      if (s.phase !== 'scarta') throw new RuleError('Prima pesca una carta, dal mazzo o dal pozzo.');
      const i = s.hands[seat].indexOf(action.card);
      if (i < 0) throw new RuleError('Non hai questa carta in mano.');
      if (action.card === s.presa) throw new RuleError('La carta presa dal pozzo non si scarta subito.');
      s.hands[seat].splice(i, 1);
      s.pile.push(action.card);
      s.presa = null; s.pescata = null; s.turni[seat]++;
      s.last = { n: ++s.moveNo, seat, type: 'scarta', card: action.card };
      if (punteggio(s.hands[seat]) === TRENTUNO) settle(s, 'trentuno', [seat]);
      else avanza(s, seat);
      return s;
    }
    if (type === 'bussa'){
      if (s.phase !== 'pesca') throw new RuleError('Puoi bussare solo prima di pescare.');
      if (s.knocker != null) throw new RuleError('Qualcuno ha già bussato: è l’ultimo giro.');
      if (!puoBussare(s, seat)) throw new RuleError('Al primo giro non si bussa.');
      s.knocker = seat; s.turni[seat]++;
      const k = s.order.indexOf(seat), giro = [...s.order.slice(k + 1), ...s.order.slice(0, k)];
      s.coda = s.options.ultimoGiro === GIRO.mazziere ? s.order.slice(k + 1) : giro;
      s.last = { n: ++s.moveNo, seat, type: 'bussa' };
      avanza(s, seat);
      return s;
    }
    if (type === 'basta'){
      if (s.phase !== 'pesca') throw new RuleError('Hai già pescato: ora scarta una carta.');
      if (s.stock.length) throw new RuleError('Il mazzo non è finito: pesca una carta.');
      s.last = { n: ++s.moveNo, seat, type: 'basta' };
      // dopo la bussata è un «Passo»: gli altri giocano lo stesso il loro ultimo turno
      if (s.knocker != null) avanza(s, seat); else settle(s, 'mazzo');
      return s;
    }
    throw new RuleError('Questa mossa non esiste nel Trentuno.');
  },

  /**
   * seat null = tavolo comune (TV). Le carte in mano si vedono solo a mano finita. Prima: quante carte ha ognuno, la
   * carta in cima al pozzo, quante ne restano nel mazzo, chi ha bussato, chi deve ancora giocare. Ognuno vede le sue
   * carte e i suoi punti seme per seme. Una carta
   * pescata dal mazzo non esce mai dal telefono di chi l'ha pescata; quella presa dal pozzo l'hanno vista tutti.
   * Con la variante `rientro`: di chi è fuori si sa solo che ha scelto; il numero lo vede lui, gli altri alla scoperta.
   */
  view(s, seat){
    const open = s.phase === 'scoperta' || s.phase === 'over';
    const players = s.lives.map((l, i) => {
      const inHand = s.order.includes(i);
      return { in: inHand, lives: l, out: l <= 0, count: inHand ? s.hands[i].length : 0,
        cards: open && inHand ? s.hands[i].slice() : null, score: open && inHand ? s.summary.scores[i] : null };
    });
    const v = {
      phase: s.phase, seats: s.n, hand: s.hand, dealer: s.dealer, turn: s.turn, order: s.order.slice(),
      lives: s.lives.slice(), maxLives: 3, players, stockCount: s.stock.length,
      pozzo: s.pile.length ? s.pile[s.pile.length - 1] : null, pozzoCount: s.pile.length,
      knocker: s.knocker, coda: s.coda ? s.coda.slice() : null, presa: s.presa,
      last: s.last, summary: open ? s.summary : null, final: open ? s.final : false,
    };
    if (s.options.rientro){
      v.rientro = { aperto: numeriAperti(s), chiuso: s.order.length < RIENTRO.vivi, scelti: s.numeri.flatMap((n, p) => (n != null ? [p] : [])),
        ...(seat != null ? { mio: s.numeri[seat] } : {}) };
    }
    if (seat != null){
      v.seat = seat;
      const mano = s.hands[seat] || [];
      v.mano = mano.slice();
      v.punti = perSeme(mano);
      v.punteggio = mano.length === 3 ? punteggio(mano) : null;
      v.pescata = s.turn === seat ? s.pescata : null;
      v.vincolo = s.turn === seat && s.phase === 'pesca' && s.knocker == null && !puoBussare(s, seat) ? 'Al primo giro non si bussa.'
        : s.turn === seat && s.phase === 'scarta' && s.presa ? 'La carta presa dal pozzo non si scarta subito.' : null;
    }
    return v;
  },

  /** Per quanto telefoni e TV mostrano ancora l'ultima mossa: la bussata, le carte che si scoprono. */
  pausa(s){
    const bussata = s.last?.type === 'bussa' ? BUSSATA_MS : 0;
    if (s.phase !== 'scoperta') return bussata;
    return bussata + tempiScoperta(s.order.length, { svelto: s.summary.motivo === 'trentuno' }).tot;
  },

  /** Le carte si ridanno da sole (Sergio, 20/12: ciò che è automatico va da sé): nessuno deve toccare niente. */
  automatica(s){
    return s.phase === 'scoperta' ? { seat: s.dealer, action: { type: 'avanti', daSe: true }, ms: LEGGI_MS, chiave: `mano ${s.hand}`, conPersone: true } : null;
  },
  /** Il numero di chi è fuori non sposta il tempo di chi gioca. */
  aParte: (action) => action?.type === 'numero',
  /** Anche i computer fuori scelgono il loro numero mentre gli altri giocano (services/table, botMove). */
  fuoriGiro: true,

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.phase === 'scoperta' ? null : s.turn };
    const winners = s.summary?.winners || aliveSeats(s);
    const ranking = [...winners];
    for (let k = s.outOrder.length - 1; k >= 0; k--) for (const p of s.outOrder[k]) if (!ranking.includes(p)) ranking.push(p);
    for (let p = 0; p < s.n; p++) if (!ranking.includes(p)) ranking.push(p);
    return { over: true, turn: null, result: { winners, ranking, lives: s.lives.slice(), hands: s.hand, draw: false } };
  },
};
