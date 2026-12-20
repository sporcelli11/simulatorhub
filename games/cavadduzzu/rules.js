// Cavadduzzu · la corsa dei cavalli, gioco siciliano delle feste (mazzo italiano da 40).
// Fonte: SiciliaPreziosa, «Come si gioca a cavadduzzu, gioco di carte siciliano»
// (https://www.siciliapreziosa.it/curiosita/come-si-gioca-a-cavadduzzu-gioco-di-carte-siciliano/), letta il 19/12/2026;
// in breve anche Balarm (docs/gaming-hub/ricerca/tombole-regionali.md §3.5).
// REGOLE (SiciliaPreziosa): «il mazziere deve togliere le 4 carte riferite ai cavalli e sistemarli sul tavolo una vicina
// all'altra. Il mazziere, dopo aver mescolato le restanti carte, deve disporre in verticale 7 carte coperte che sono
// definite come "stazioni"… (in alcune versioni al posto delle 7 carte si usano altri segnaposto). … i partecipanti
// decidono di puntare su uno dei semi dei 4 cavalli (uno spetta al mazziere)… più giocatori possono puntare sullo
// stesso cavallo. Il gioco inizia con il mazziere che scopre una alla volta le carte rimanenti nel mazzo avanzando il
// cavallo di una posizione in base al seme della carta scoperta… (non si guarda il numero ma il seme)… fino a quando un
// cavallo non avrà raggiunto la stazione finale.» È la «versione familiare»: niente posta. Vince chi ha scelto il
// cavallo che arriva per primo (anche più persone); se nessuno l'ha scelto, non vince nessuno.
// Come si fa qui:
// - Il mazziere è il posto 0 (chi apre il tavolo), come il banco della Tombola: sceglie anche lui un cavallo.
// - Prima della corsa ognuno sceglie il suo cavallo (fase 'puntata', tutti insieme, si vede chi ha scelto che cosa:
//   al tavolo le puntate stanno davanti a tutti). Quando hanno scelto tutti, comincia la corsa.
// - Le 7 stazioni sono 7 carte coperte tolte dal mazzo: non si guardano mai (servono solo a segnare la strada) e non
//   si scoprono. Restano 29 carte da scoprire: almeno un seme ne ha 8, quindi un cavallo arriva sempre.
// - DIVERGENZA: Balarm parla di «altre dieci carte» in verticale. Con 10 stazioni tolte dal mazzo restano 26 carte e
//   nessun seme ne ha più di 9 senza il cavallo: la corsa potrebbe non finire mai. Le fonti non dicono come si fa
//   (rimescolare? scoprire le stazioni?): qui solo le 7 di SiciliaPreziosa, che finiscono sempre.
// Segreti: il mazzo coperto e le stazioni. view() non li dà mai.
import { deck40, suitOf, rankOf } from '../../packages/engine/src/cards.js';
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

/** I quattro cavalli, uno per seme, nell'ordine in cui stanno sul tavolo. */
export const SEMI = Object.freeze(['D', 'C', 'S', 'B']);
export const CAVALLO = 9;
export const STAZIONI = 7;

export default {
  id: 'cavadduzzu',
  name: 'Cavadduzzu',
  players: { min: 2, max: 20 },
  options: {},
  // Le carte le scopre il tavolo da solo, una ogni 3 secondi (richiesta di Sergio del 20/12/2026: chi tiene il mazzo
  // non deve premere niente). Il cavallo lo sceglie ognuno; chi non sceglie per 3 minuti ne riceve uno a caso
  // (aTempoTutti: l'attesa lunga di services/table/src/table.js).
  aTempoTutti: true,
  automatica(s){ return s.phase === 'corsa' ? { seat: s.mazziere, action: { type: 'scopri' }, ms: 3000 } : null; },

  setup({ seats, rng }){
    const resto = shuffle(deck40().filter((c) => rankOf(c) !== CAVALLO), rng);
    const stazioni = resto.splice(0, STAZIONI);
    return { n: seats, phase: 'puntata', mazziere: 0, scelte: Array(seats).fill(null), mazzo: resto, stazioni,
      pos: Object.fromEntries(SEMI.map((s) => [s, 0])), uscite: [], vince: null };
  },

  legal(s, seat){
    if (s.phase === 'puntata') return s.scelte[seat] == null ? SEMI.map((seme) => ({ type: 'punta', seme })) : [];
    if (s.phase === 'corsa' && seat === s.mazziere) return [{ type: 'scopri' }];
    return [];
  },

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La corsa è finita.', 'finita');
    const s = structuredClone(state);
    if (action?.type === 'punta'){
      if (s.phase !== 'puntata') throw new RuleError('La corsa è già partita.', 'turno');
      if (s.scelte[seat] != null) throw new RuleError('Hai già scelto il tuo cavallo.');
      if (!SEMI.includes(action.seme)) throw new RuleError('Quel cavallo non c’è.');
      s.scelte[seat] = action.seme;
      if (s.scelte.every((x) => x != null)) s.phase = 'corsa';
      return s;
    }
    if (action?.type === 'scopri'){
      if (s.phase !== 'corsa' || seat !== s.mazziere) throw new RuleError('Le carte le scopre il mazziere.', 'turno');
      const carta = s.mazzo.shift();
      if (!carta) throw new RuleError('Il mazzo è finito.');
      const seme = suitOf(carta);
      s.pos[seme]++;
      s.uscite.push(carta);
      if (s.pos[seme] >= STAZIONI){ s.vince = seme; s.phase = 'over'; }
      return s;
    }
    throw new RuleError('Questa mossa non esiste nel Cavadduzzu.');
  },

  /** Tutto pubblico tranne il mazzo e le stazioni (coperti). */
  view(s, seat){
    const v = { phase: s.phase, seats: s.n, mazziere: s.mazziere, stazioni: STAZIONI, pos: { ...s.pos },
      scelte: s.scelte.slice(), uscite: s.uscite.slice(), ultima: s.uscite.at(-1) ?? null, restano: s.mazzo.length,
      vince: s.vince, chiAspetta: s.phase === 'puntata' ? s.scelte.flatMap((x, i) => (x == null ? [i] : [])) : [] };
    if (seat != null){ v.seat = seat; v.mio = s.scelte[seat]; }
    return v;
  },

  status(s){
    if (s.phase === 'puntata') return { over: false, turn: null };
    if (s.phase === 'corsa') return { over: false, turn: s.mazziere };
    const winners = s.scelte.flatMap((x, i) => (x === s.vince ? [i] : []));
    // in classifica prima chi ha il vincitore, poi gli altri secondo quanto è arrivato vicino il loro cavallo
    const ranking = Array.from({ length: s.n }, (_, i) => i).sort((a, b) => (s.pos[s.scelte[b]] - s.pos[s.scelte[a]]) || a - b);
    return { over: true, turn: null, result: { winners, ranking, vince: s.vince, pos: { ...s.pos }, draw: winners.length !== 1 } };
  },
};
