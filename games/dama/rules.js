// Dama italiana · due giocatori, damiera 8×8, 12 pedine a testa.
// FONTI rilette l'11/12/2026 (con la ricerca in rete: le pagine non si aprono da qui, lette nei risultati):
// - https://en.wikipedia.org/wiki/Italian_draughts (prima mossa al Bianco; «the rightmost square on both sides of the
//   board is black»; le pedine non prendono le dame; la gerarchia delle prese);
// - https://www.studenti.it/come-si-gioca-a-dama-ecco-le-regole-base-spiegate-in-1-minuto.html e
//   https://www.ildolomiti.it/societa/dama-le-curiosita-di-un-gioco-che-risale-al-1300 (12 pedine per parte, «ogni
//   giocatore abbia in basso alla propria destra una casella nera»; presa obbligatoria; il «soffio» abolito dalla
//   Federazione nel 1934; la pedina muove in avanti di una casella, la dama in tutte le direzioni);
// - docs/gaming-hub/ricerca/internazionali-e-tavolo.md §C2.
// Il regolamento tecnico della Federazione Italiana Dama NON è stato riletto (pagina non raggiunta).
//
// REGOLE:
// - Si gioca sulle caselle scure. Ognuno ha in basso a destra una casella scura. Muove per primo il Bianco.
// - La pedina muove di una casella in diagonale, solo in avanti. Arrivata sull'ultima riga diventa dama.
// - La dama muove di una casella in diagonale, avanti e indietro (non è «volante»).
// - Si prende saltando un pezzo avversario vicino, con la casella dietro libera; dalla casella d'arrivo si continua a
//   prendere finché si può. La pedina prende solo in avanti e NON prende la dama. La dama prende in tutte le direzioni.
// - Prendere è obbligatorio. Se le prese possibili sono più d'una si deve, nell'ordine:
//   1. prendere il maggior numero di pezzi; 2. a parità, prendere con la dama; 3. a parità, prendere più dame;
//   4. a parità, la presa in cui la dama avversaria si incontra per prima.
// - Il «soffio» non c'è (abolito nel 1934): il gioco propone solo le prese dovute.
// - Perde chi resta senza pezzi o non può muovere.
//
// DOVE LE FONTI TACCIONO (scelta fatta, da rileggere sul regolamento federale):
// - La pedina che arriva sull'ultima riga prendendo: la mossa finisce lì (prende solo in avanti: non avrebbe altro).
// - I pezzi presi si tolgono a mossa finita; lo stesso pezzo non si salta due volte.
// - Patta: d'accordo («offri-patta», «accetta-patta»); da sola alla terza volta della stessa posizione con lo stesso
//   giocatore di turno, e dopo 40 mosse a testa senza prese e senza mosse di pedina. I numeri sono quelli che
//   ricordiamo del regolamento federale: NON riletti su una fonte.
// - Un'offerta di patta per giocatore ogni 10 mosse sue (scelta nostra, perché non diventi un disturbo).
// NON REALIZZATO: l'orologio, le aperture sorteggiate dei tornei, la notazione numerata delle caselle.
//
// LO STATO: board = 64 caselle, indice = riga * 8 + colonna; la riga 0 è quella del Bianco (posto 0), la colonna 0 è
// alla sua sinistra. Scure le caselle con (riga + colonna) dispari: la (0,7), in basso a destra del Bianco, è scura.
// 'b' pedina bianca, 'B' dama bianca, 'n' pedina nera, 'N' dama nera, null vuota.
// MOSSE: { type: 'muovi', path: [da, a] } oppure, per una presa, tutte le caselle toccate [da, a1, a2, …];
// { type: 'offri-patta' } · { type: 'accetta-patta' } · { type: 'abbandona' }.
import { RuleError } from '../../packages/engine/src/match.js';

export const LATO = 8;
const DIREZIONI = [[1, -1], [1, 1], [-1, -1], [-1, 1]];
const MOSSE_PATTA = 80;      // 40 a testa
const OGNI_OFFERTA = 10;

export const coloreDi = (p) => (p == null ? null : p === 'b' || p === 'B' ? 0 : 1);
export const eDama = (p) => p === 'B' || p === 'N';
const dentro = (r, c) => r >= 0 && r < LATO && c >= 0 && c < LATO;
const verso = (posto) => (posto === 0 ? 1 : -1);

/** La damiera all'inizio: tre righe di pedine a testa sulle caselle scure. */
export function inizio(){
  const b = Array(64).fill(null);
  for (let r = 0; r < LATO; r++) for (let c = 0; c < LATO; c++){
    if ((r + c) % 2 !== 1) continue;
    if (r < 3) b[r * 8 + c] = 'b'; else if (r > 4) b[r * 8 + c] = 'n';
  }
  return b;
}

/** Tutte le prese che partono da una casella: [{ path, presi: [caselle], dame: [vero/falso per ogni preso] }]. */
function preseDa(board, da){
  const pezzo = board[da], posto = coloreDi(pezzo), dama = eDama(pezzo), out = [];
  const passo = (qui, path, presi) => {
    const r = Math.floor(qui / 8), c = qui % 8;
    let continua = false;
    for (const [dr, dc] of DIREZIONI){
      if (!dama && dr !== verso(posto)) continue;
      const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
      if (!dentro(r2, c2)) continue;
      const in1 = r1 * 8 + c1, in2 = r2 * 8 + c2, preda = board[in1];
      if (preda == null || coloreDi(preda) === posto || presi.includes(in1)) continue;
      if (!dama && eDama(preda)) continue;                       // la pedina non prende la dama
      if (board[in2] != null && in2 !== da) continue;            // la casella dietro deve essere libera
      continua = true;
      passo(in2, [...path, in2], [...presi, in1]);
    }
    if (!continua && presi.length) out.push({ path, presi, dame: presi.map((i) => eDama(board[i])) });
  };
  passo(da, [da], []);
  return out;
}

/** Confronto fra due prese secondo la gerarchia: > 0 se a viene prima di b. */
function meglio(a, b){
  if (a.presi.length !== b.presi.length) return a.presi.length - b.presi.length;
  if (a.conDama !== b.conDama) return (a.conDama ? 1 : 0) - (b.conDama ? 1 : 0);
  const da = a.dame.filter(Boolean).length, db = b.dame.filter(Boolean).length;
  if (da !== db) return da - db;
  const pa = a.dame.indexOf(true), pb = b.dame.indexOf(true);
  if (pa !== pb) return (pb < 0 ? 99 : pb) - (pa < 0 ? 99 : pa);   // la dama incontrata prima
  return 0;
}

/** Le mosse di un posto su una damiera: le prese dovute (già scelte con la gerarchia) oppure le mosse semplici.
 *  → [{ path, presi }] */
export function mosse(board, posto){
  let prese = [];
  for (let i = 0; i < 64; i++){
    if (coloreDi(board[i]) !== posto) continue;
    for (const p of preseDa(board, i)) prese.push({ ...p, conDama: eDama(board[i]) });
  }
  if (prese.length){
    const top = prese.reduce((m, p) => (meglio(p, m) > 0 ? p : m));
    return prese.filter((p) => meglio(p, top) === 0).map(({ path, presi }) => ({ path, presi }));
  }
  const out = [];
  for (let i = 0; i < 64; i++){
    const pezzo = board[i];
    if (coloreDi(pezzo) !== posto) continue;
    const r = Math.floor(i / 8), c = i % 8;
    for (const [dr, dc] of DIREZIONI){
      if (!eDama(pezzo) && dr !== verso(posto)) continue;
      const r1 = r + dr, c1 = c + dc;
      if (dentro(r1, c1) && board[r1 * 8 + c1] == null) out.push({ path: [i, r1 * 8 + c1], presi: [] });
    }
  }
  return out;
}

/** La damiera dopo una mossa (non controlla che sia valida). → { board, dama: è diventata dama } */
export function esegui(board, m){
  const b = board.slice(), da = m.path[0], a = m.path.at(-1), pezzo = b[da], posto = coloreDi(pezzo);
  b[da] = null;
  for (const i of m.presi) b[i] = null;
  const fondo = Math.floor(a / 8) === (posto === 0 ? LATO - 1 : 0);
  const dama = !eDama(pezzo) && fondo;
  b[a] = dama ? (posto === 0 ? 'B' : 'N') : pezzo;
  return { board: b, dama };
}

const uguali = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const chiave = (board, turn) => `${turn}${board.map((p) => p || '.').join('')}`;
const conta = (board, posto) => board.reduce((n, p) => n + (coloreDi(p) === posto ? 1 : 0), 0);

function chiudi(s, motivo, vince){
  s.phase = 'over'; s.turn = null; s.offerta = null;
  s.esito = { motivo, vince };
  return s;
}

export default {
  id: 'dama',
  name: 'Dama',
  players: { allowed: [2] },
  options: {},

  setup(){
    const board = inizio();
    return { phase: 'play', turn: 0, board, n: 0, quiete: 0, viste: { [chiave(board, 0)]: 1 }, last: null, presi: [0, 0],
      presiDame: [0, 0], offerta: null, offerte: [null, null], esito: null };
  },

  legal(s, seat){
    if (s.phase !== 'play') return [];
    if (s.offerta != null && seat === 1 - s.offerta && seat !== s.turn) return [{ type: 'accetta-patta' }];
    if (seat !== s.turn) return [];
    const out = mosse(s.board, seat).map((m) => ({ type: 'muovi', path: m.path }));
    if (s.offerta != null && s.offerta !== seat) out.push({ type: 'accetta-patta' });
    const ultima = s.offerte[seat];
    if (s.offerta == null && (ultima == null || s.n - ultima >= OGNI_OFFERTA * 2)) out.push({ type: 'offri-patta' });
    out.push({ type: 'abbandona' });
    return out;
  },

  apply(state, seat, action){
    if (state.phase !== 'play') throw new RuleError('La partita è finita.');
    const s = structuredClone(state);
    if (action?.type === 'accetta-patta'){
      if (s.offerta == null || s.offerta === seat) throw new RuleError('Nessuno ha offerto la patta.');
      return chiudi(s, 'accordo', null);
    }
    if (seat !== s.turn) throw new RuleError('Non tocca a te.');
    if (action?.type === 'abbandona') return chiudi(s, 'abbandono', 1 - seat);
    if (action?.type === 'offri-patta'){
      const ultima = s.offerte[seat];
      if (s.offerta != null || (ultima != null && s.n - ultima < OGNI_OFFERTA * 2)) throw new RuleError('Hai già offerto la patta da poco.');
      s.offerta = seat; s.offerte[seat] = s.n;
      return s;
    }
    if (action?.type !== 'muovi' || !Array.isArray(action.path)) throw new RuleError('Questa mossa non vale.');
    const tutte = mosse(s.board, seat);
    const m = tutte.find((x) => uguali(x.path, action.path));
    if (!m){
      if (tutte[0]?.presi.length) throw new RuleError('Devi prendere: la presa è obbligatoria.', 'presa-obbligatoria');
      throw new RuleError('Questa mossa non si può fare.');
    }
    const pezzo = s.board[m.path[0]];
    // quali pezzi presi erano dame: si guarda prima di toglierli (le partite salvate prima non avevano il conto)
    const presiDama = m.presi.map((i) => eDama(s.board[i]));
    const r = esegui(s.board, m);
    s.board = r.board;
    s.presi[seat] += m.presi.length;
    s.presiDame = s.presiDame || [0, 0];
    s.presiDame[seat] += presiDama.filter(Boolean).length;
    s.quiete = m.presi.length || !eDama(pezzo) ? 0 : s.quiete + 1;
    s.last = { seat, path: m.path, presi: m.presi, presiDama, dama: r.dama };
    if (s.offerta != null && s.offerta !== seat) s.offerta = null;      // chi muove rifiuta l'offerta
    s.n++;
    const altro = 1 - seat;
    if (conta(s.board, altro) === 0) return chiudi(s, 'pezzi', seat);
    if (!mosse(s.board, altro).length) return chiudi(s, 'blocco', seat);
    s.turn = altro;
    const k = chiave(s.board, altro);
    s.viste[k] = (s.viste[k] || 0) + 1;
    if (s.viste[k] >= 3) return chiudi(s, 'ripetizione', null);
    if (s.quiete >= MOSSE_PATTA) return chiudi(s, '40-mosse', null);
    return s;
  },

  /** Niente è privato: la vista è la stessa per i due posti e per la TV. */
  view(s){
    return { phase: s.phase, turn: s.turn, board: s.board, n: s.n, last: s.last, presi: s.presi,
      presiDame: s.presiDame || [0, 0], quiete: s.quiete,
      pezzi: [conta(s.board, 0), conta(s.board, 1)], offerta: s.offerta, esito: s.esito,
      devePrendere: s.phase === 'play' && mosse(s.board, s.turn)[0]?.presi.length > 0 };
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const v = s.esito.vince;
    return { over: true, turn: null, result: { points: [v === 0 ? 1 : 0, v === 1 ? 1 : 0], winners: v == null ? [0, 1] : [v], draw: v == null, motivo: s.esito.motivo } };
  },

  /** La mossa (e la presa lunga) resta in vista un attimo prima che muova il computer. */
  pausa(s){ return s.last ? 400 + 250 * Math.max(0, s.last.path.length - 2) : 0; },
};
