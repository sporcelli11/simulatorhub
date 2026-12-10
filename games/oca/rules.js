// Gioco dell'oca · gioco di percorso tradizionale: 63 caselle a spirale, due dadi, una pedina a testa (da 2 a 8).
// Fonte riletta il 10/12/2026: https://it.wikipedia.org/wiki/Gioco_dell'oca (testo della voce, sezione delle regole) ·
// docs/gaming-hub/ricerca/giochi-delle-feste.md §5.9.
//
// REGOLE (Wikipedia):
// - Si parte dalla casella di partenza (qui 0) e a turno si avanza della somma dei due dadi. Vince chi arriva alla 63.
// - «Se la casella di arrivo è occupata dalla pedina di un altro giocatore, la pedina di arrivo prende il posto della
//   pedina di partenza»: chi arriva prende il posto, chi c'era va nella casella da cui è partito chi arriva.
// - Caselle con l'oca, «ogni nove caselle a partire dalle caselle 5 e 9» (5, 14, 23, 32, 41, 50, 59 e 9, 18, 27, 36,
//   45, 54): «consentono di spostarsi subito in avanti di un numero di caselle pari a quelle coperte dal movimento
//   appena effettuato». Se si arriva su un'altra oca si ripete.
// - Con 9 al lancio iniziale si arriverebbe di oca in oca alla 63: per questo «una combinazione di 6 e 3 sul lancio
//   iniziale fa muovere la pedina del giocatore direttamente alla casella 26, mentre 5 e 4 alla casella 53».
// - 6 ponte: si va alla 12. 19 locanda: «si rimane fermi per un turno». 31 pozzo e 52 prigione: «si rimane fermi fino a
//   quando non arriva nella casella un'altra pedina, che viene a sua volta "imprigionata"». 42 labirinto: si torna alla
//   39. 58 scheletro: «si ricomincia daccapo, dalla casella di partenza».
// - «La casella d'arrivo 63 deve essere raggiunta con un lancio di dadi esatto; altrimenti, giunti in fondo, si
//   retrocede dei punti in eccesso.»
// - La posta («si paga la posta» al via, al ponte, alla locanda, al labirinto, allo scheletro): qui NON c'è. Mai denaro
//   sul tavolo (CLAUDE.md); senza un piatto i pedaggi si tolgono e basta (ricerca §5.9). Nessuna opzione «gettoni».
//
// DUBBI: DOVE LA FONTE TACE O È AMBIGUA (la scelta fatta; nessuna è una variante con una fonte, quindi niente options):
// - Casella occupata: la frase della fonte è contorta («prende il posto della pedina di partenza»). Letta nel modo più
//   diffuso: le due pedine si scambiano il posto. Chi viene spostato non subisce l'effetto della casella in cui va (la
//   fonte non lo dice). Vale per la casella in cui la mossa finisce (dopo oche, ponte, labirinto); non alla partenza,
//   dove si sta in tanti. Chi viene spostato dalla locanda non resta più fermo.
// - Due nel pozzo (o in prigione): non succede. Chi arriva libera chi c'era (che va nella casella da cui l'altro è
//   partito, come sopra) e resta fermo al suo posto.
// - Tutti bloccati (succede solo in due: uno nel pozzo e uno in prigione): la fonte tace. Qui si liberano tutti e due
//   e si continua (la lettura di casa più diffusa: nessuno può più venire a liberarli).
// - Oca andando indietro (dopo aver superato la 63 si può finire sulla 59 o sulla 54): la fonte tace. Qui l'oca ripete
//   il movimento appena fatto nello stesso verso: si va ancora indietro dello stesso tiro.
// - «Lancio iniziale»: qui la regola del 9 (6+3 → 26, 5+4 → 53) vale ogni volta che si lancia dalla partenza, anche
//   dopo lo scheletro: lo scopo detto dalla fonte (non arrivare subito alla 63) è lo stesso.
// - La locanda: un turno (Wikipedia). Altre tradizioni di casa dicono due o tre: nessuna fonte riletta, non realizzate.
// - Chi comincia: la fonte tace. Qui lo decide la sorte (il `rng` di setup), poi si gira in ordine di posto.
// - Giocatori: la ricerca dice 2-6 nella tradizione; qui da 2 a 8 (una pedina a testa, le regole non cambiano).
// NON REALIZZATO (dichiarato): il tabellone da 90 caselle («talvolta»), la posta e il piatto.
//
// IL CASO: i dadi di tutta la partita si tirano in setup con il `rng` del tavolo e stanno nello stato (s.dadi), mai
// nella vista: la partita si rifà dal numero di partenza e dalle mosse (mazzo sigillato, sigillo.js). Sono DADI_PRONTI
// lanci; se finissero (una partita media ne usa meno di cento) si riparte dal primo.
import { RuleError } from '../../packages/engine/src/match.js';

export const ARRIVO = 63;
export const OCHE = Object.freeze([5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59]);
/** Le caselle speciali: numero → nome. Le due con i dadi (26 e 53) sono solo l'arrivo del 9 al primo lancio. */
export const CASELLE = Object.freeze({ 6: 'ponte', 19: 'locanda', 26: 'dadi', 31: 'pozzo', 42: 'labirinto', 52: 'prigione', 53: 'dadi', 58: 'scheletro', 63: 'arrivo' });
const SALTO = { ponte: 12, labirinto: 39, scheletro: 0 };
const DADI_PRONTI = 1000;
/** Quanto dura sullo schermo un passo della pedina e, al più, tutta la mossa (rules.pausa e ui.frames: stessi numeri). */
export const PASSO_MS = 170;
export const MOSSA_MS = 2400;

const isOca = (c) => OCHE.includes(c);

/**
 * La mossa di una pedina: da dove parte, i due dadi. → { tratti, a, effetto }
 * tratti: [{ da, a, tipo, giro? }] in ordine: 'tiro' (i dadi), 'dadi' (il 9 dalla partenza), 'oca' (si ripete il tiro),
 * 'ponte', 'labirinto', 'scheletro' (il salto). giro: true se il tratto arriva alla 63 e torna indietro.
 */
export function mossa(da, d1, d2){
  const t = d1 + d2, tratti = [];
  let p = da;
  if (da === 0 && t === 9){
    p = d1 === 6 || d2 === 6 ? 26 : 53;
    tratti.push({ da, a: p, tipo: 'dadi' });
  } else {
    let verso = 1;
    for (let k = 0; ; k++){
      let q = p + verso * t, giro = false;
      if (q > ARRIVO){ q = ARRIVO - (q - ARRIVO); verso = -1; giro = true; }
      q = Math.max(0, q);
      tratti.push({ da: p, a: q, tipo: k ? 'oca' : 'tiro', ...(giro ? { giro } : {}) });
      p = q;
      if (!isOca(p)) break;
    }
  }
  const effetto = CASELLE[p] && CASELLE[p] !== 'dadi' ? CASELLE[p] : null;
  if (effetto in SALTO){ tratti.push({ da: p, a: SALTO[effetto], tipo: effetto }); p = SALTO[effetto]; }
  return { tratti, a: p, effetto };
}

/** Le caselle che la pedina tocca, una dopo l'altra (per il movimento sullo schermo): i tratti dei dadi e dell'oca
 *  casella per casella, i salti (ponte, labirinto, scheletro, il 9 dalla partenza) in un passo solo. */
export function percorso(last){
  const out = [];
  for (const t of last?.tratti || []){
    if (t.tipo !== 'tiro' && t.tipo !== 'oca'){ out.push(t.a); continue; }
    if (t.giro){ for (let c = t.da + 1; c <= ARRIVO; c++) out.push(c); for (let c = ARRIVO - 1; c >= t.a; c--) out.push(c); }
    else if (t.a >= t.da) for (let c = t.da + 1; c <= t.a; c++) out.push(c);
    else for (let c = t.da - 1; c >= t.a; c--) out.push(c);
  }
  return out;
}
/** Quanto dura il movimento di una mossa: PASSO_MS a casella, al più MOSSA_MS. */
export const durataMossa = (last) => Math.min(MOSSA_MS, percorso(last).length * PASSO_MS);

/** A chi tocca dopo `seat`: chi è alla locanda salta un turno, chi è nel pozzo o in prigione non gioca. Se nessuno
 *  può giocare (tutti bloccati) si liberano tutti (dubbio dichiarato in testa). */
function prossimo(s, seat){
  const saltati = [];
  for (let k = 1; k <= 3 * s.n; k++){
    const p = (seat + k) % s.n;
    if (s.fermi[p] === 0){ s.turn = p; return { saltati, liberi: false }; }
    if (s.fermi[p] > 0){ s.fermi[p]--; saltati.push(p); }
  }
  s.fermi = s.fermi.map(() => 0);
  s.turn = (seat + 1) % s.n;
  return { saltati, liberi: true };
}

export default {
  id: 'oca',
  name: 'Gioco dell’oca',
  players: { min: 2, max: 8 },
  options: {},

  setup({ seats, options, rng }){
    const turn = rng.int(seats);
    const dadi = Array.from({ length: DADI_PRONTI * 2 }, () => rng.int(6) + 1);
    // fermi: 0 gioca · n > 0 turni da saltare (locanda) · −1 fermo finché un altro arriva (pozzo, prigione)
    return { n: seats, options, phase: 'play', turn, pos: Array(seats).fill(0), fermi: Array(seats).fill(0), dadi, tiri: 0, last: null, arrivato: null };
  },

  legal(s, seat){
    return s.phase === 'play' && s.turn === seat ? [{ type: 'lancia' }] : [];
  },

  apply(state, seat, action){
    if (state.phase !== 'play') throw new RuleError('La partita è finita.', 'finita');
    if (state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (action?.type !== 'lancia') throw new RuleError('Qui si lanciano solo i dadi.');
    const s = structuredClone(state);
    const i = (s.tiri * 2) % s.dadi.length, d1 = s.dadi[i], d2 = s.dadi[i + 1];
    s.tiri++;
    const da = s.pos[seat], m = mossa(da, d1, d2);
    const last = { n: s.tiri, seat, dadi: [d1, d2], da, a: m.a, tratti: m.tratti, effetto: m.effetto, scambio: null, saltati: [], liberi: false };
    // casella occupata: chi c'era va da dove è partito chi arriva (e non è più fermo)
    const altro = m.a > 0 && m.a < ARRIVO ? s.pos.findIndex((c, p) => p !== seat && c === m.a) : -1;
    if (altro >= 0){ s.pos[altro] = da; s.fermi[altro] = 0; last.scambio = { seat: altro, a: da }; }
    s.pos[seat] = m.a;
    s.fermi[seat] = m.effetto === 'locanda' ? 1 : m.effetto === 'pozzo' || m.effetto === 'prigione' ? -1 : 0;
    if (m.a === ARRIVO){ s.phase = 'over'; s.turn = null; s.arrivato = seat; }
    else Object.assign(last, prossimo(s, seat));
    s.last = last;
    return s;
  },

  /** Tutto il tavolo è pubblico (pedine, ultimo tiro, chi è fermo); i dadi dei prossimi lanci non escono mai. */
  view(s, seat){
    const v = { phase: s.phase, seats: s.n, turn: s.turn, pos: s.pos.slice(), fermi: s.fermi.slice(), tiri: s.tiri, last: s.last, arrivato: s.arrivato };
    if (seat != null) v.seat = seat;
    return v;
  },

  /** Il computer non lancia mentre la pedina di prima sta ancora camminando (ui.frames). */
  pausa(s){
    return s.phase === 'play' && s.last ? durataMossa(s.last) : 0;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const ranking = s.pos.map((_, p) => p).sort((a, b) => s.pos[b] - s.pos[a] || a - b);
    return { over: true, turn: null, result: { winners: [s.arrivato], ranking, pos: s.pos.slice(), tiri: s.tiri, draw: false } };
  },
};
