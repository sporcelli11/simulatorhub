// Quiz delle feste · regole. Un quiz di casa a scelta multipla, ognuno per sé (ricerca:
// docs/gaming-hub/ricerca/giochi-delle-feste.md §6, riga «Quizzone di casa»). Il quiz non ha un regolamento di
// tradizione: la voce https://it.wikipedia.org/wiki/Quiz (letta il 10/12/2026) dice solo che è «una serie di domande» e
// non dà regole. Qui valgono quelle più semplici, scelte con l'utente:
// - N domande, ognuna con 4 risposte, una sola giusta. La TV mostra domanda e risposte, ognuno risponde dal telefono.
// - Si risponde una volta sola e non si cambia. Quando hanno risposto tutti la risposta giusta si scopre da sola.
// - Chi tarda: il capotavola chiude la domanda («chiudi»); chi non ha risposto non prende punti.
// - Un punto per ogni risposta giusta. NIENTE punti per la velocità: il motore non ha un orologio (lo stato è
//   deterministico, i tempi li tiene solo il tavolo: services/table/src/table.js) e i telefoni non arrivano insieme.
// - Vince chi ha più punti; se i primi sono pari, vincono insieme. Non c'è spareggio.
// Nome e domande sono nostri (games/quiz/domande.js); nessun marchio (proprieta-intellettuale.md §2 e tabella dei quiz).
// La ricerca prevede anche le squadre, la prenotazione e le domande scritte dalla famiglia: NON realizzate.
//
// Mosse: { type: 'rispondi', r: 0..3 } (r = il posto della risposta come si vede al tavolo), 'chiudi' e 'avanti'.
// «chiudi» e «avanti» sono mosse di servizio: le regole le danno a tutti, il tavolo le lascia al capotavola (SERVICE in
// services/table/src/table.js), come «avanti» negli altri giochi.
//
// Segreti dello stato: quali domande verranno, in che ordine, dove sta la risposta giusta (ordine), e fino alla
// scoperta che cosa ha risposto ognuno. Il caso entra solo in setup: scelta e ordine delle domande, ordine delle
// risposte. Lo stato tiene i numeri delle domande, non i testi (li mette view da domande.js).
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { DOMANDE } from './domande.js';

export const RISPOSTE = 4;

/** Il posto, tra le risposte mostrate, di quella giusta (in domande.js è sempre la prima). */
const giustaDi = (d) => d.ordine.indexOf(0);

function scopri(s){
  const g = giustaDi(s.domande[s.q]);
  s.risposte.forEach((r, seat) => { if (r === g) s.punti[seat]++; });
  s.phase = 'scoperta';
}

export default {
  id: 'quiz',
  name: 'Quiz delle feste',
  players: { min: 2, max: 30 },
  rotateDeal: false,
  options: {
    domande: { default: 10, values: [10, 15, 20], advanced: false,
      label: 'Quante domande?', names: { 10: '10 domande', 15: '15 domande', 20: '20 domande' },
      help: 'Ogni domanda dura circa un minuto.' },
  },

  setup({ seats, options, rng }){
    const scelte = shuffle(DOMANDE.map((_, i) => i), rng).slice(0, options.domande);
    const domande = scelte.map((id) => ({ id, ordine: shuffle([0, 1, 2, 3], rng) }));
    return { n: seats, options, phase: 'domanda', q: 0, domande, risposte: Array(seats).fill(null), punti: Array(seats).fill(0) };
  },

  legal(s, seat){
    if (s.phase === 'domanda'){
      const out = s.risposte[seat] == null ? Array.from({ length: RISPOSTE }, (_, r) => ({ type: 'rispondi', r })) : [];
      out.push({ type: 'chiudi' });
      return out;
    }
    return s.phase === 'scoperta' ? [{ type: 'avanti' }] : [];
  },

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (!Number.isInteger(seat) || seat < 0 || seat >= state.n) throw new RuleError('Questo posto non c’è al tavolo.', 'posto');
    const s = structuredClone(state);
    const type = action?.type;
    if (type === 'rispondi'){
      if (s.phase !== 'domanda') throw new RuleError('La domanda è chiusa.', 'turno');
      if (s.risposte[seat] != null) throw new RuleError('Hai già risposto.', 'turno');
      if (!Number.isInteger(action.r) || action.r < 0 || action.r >= RISPOSTE) throw new RuleError('Scegli una delle quattro risposte.');
      s.risposte[seat] = action.r;
      if (s.risposte.every((r) => r != null)) scopri(s);
      return s;
    }
    if (type === 'chiudi'){
      if (s.phase !== 'domanda') throw new RuleError('La domanda è già chiusa.', 'turno');
      scopri(s);
      return s;
    }
    if (type === 'avanti'){
      if (s.phase !== 'scoperta') throw new RuleError('Prima si scopre la risposta giusta.', 'turno');
      if (s.q + 1 >= s.domande.length){ s.phase = 'over'; return s; }
      s.q++;
      s.risposte = Array(s.n).fill(null);
      s.phase = 'domanda';
      return s;
    }
    throw new RuleError('Questa mossa non esiste nel Quiz delle feste.');
  },

  /**
   * Uguale per tutti, TV compresa, tranne `seat` e `mia` (la propria risposta). Finché la domanda è aperta: chi ha
   * risposto (risposto), mai che cosa (scelte: null) né dove sta la giusta (giusta: null). Mai le domande che verranno.
   */
  view(s, seat){
    const d = s.domande[s.q];
    const [testo, ...risposte] = DOMANDE[d.id];
    const aperta = s.phase === 'domanda';
    const v = {
      phase: s.phase, seats: s.n, numero: s.q + 1, tot: s.domande.length,
      domanda: testo, risposte: d.ordine.map((i) => risposte[i]),
      risposto: s.risposte.map((r) => r != null),
      punti: s.punti.slice(),
      giusta: aperta ? null : giustaDi(d),
      scelte: aperta ? null : s.risposte.slice(),
    };
    if (seat != null){ v.seat = seat; v.mia = s.risposte[seat]; }
    return v;
  },

  /** turn: null, tutti rispondono insieme. Fine: points per posto (le leghe ne fanno i piazzamenti, pari compresi). */
  status(s){
    if (s.phase !== 'over') return { over: false, turn: null };
    const max = Math.max(...s.punti);
    const winners = s.punti.map((_, i) => i).filter((i) => s.punti[i] === max);
    return { over: true, turn: null, result: { points: s.punti.slice(), winners, draw: winners.length > 1 } };
  },
};
