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
// - Le 7 stazioni sono 7 carte coperte tolte dal mazzo: servono solo a segnare la strada e, senza la variante qui
//   sotto, non si scoprono. Restano 29 carte da scoprire: almeno un seme ne ha 8, quindi un cavallo arriva sempre.
// - DIVERGENZA: Balarm parla di «altre dieci carte» in verticale. Con 10 stazioni tolte dal mazzo restano 26 carte e
//   nessun seme ne ha più di 9 senza il cavallo: la corsa potrebbe non finire mai. Le fonti non dicono come si fa
//   (rimescolare? scoprire le stazioni?): qui solo le 7 di SiciliaPreziosa, che finiscono sempre.
// Due scelte del tavolo, spente di base (22/12/2026, docs/gaming-hub/rinnovo/decisioni.md):
// - CORSE: 3 corse di fila, il palio. Più corse di fila sono tradizione della corsa dei cavalli napoletana (una fonte:
//   rapporto docs/gaming-hub/rinnovo/giochi/cavadduzzu.md §2); prima di ogni corsa si sceglie di nuovo e si rifanno mazzo
//   e stazioni. I PUNTI SONO NOSTRI, nessuna fonte li dice: 3, 2, 1 e 0 secondo il posto del proprio cavallo (a pari
//   stazione gli stessi punti). Vince chi ne ha di più; se sono pari vincono insieme.
// - STAZIONI CHE SI GIRANO: regola della corsa dei cavalli INTERNAZIONALE (mazzo francese), non trovata in Sicilia: quando
//   tutti e quattro i cavalli hanno raggiunto una stazione, la sua carta si gira e il cavallo di quel seme torna indietro
//   di uno. Ogni stazione si gira una volta sola. La corsa finisce sempre anche così: per non arrivare, un seme deve
//   avere almeno 2 carte fra le stazioni (9 carte in tutto, ne servono 7), e con 7 stazioni non può succedere a tutti
//   e quattro.
// IL TIFO («Curri!», proposta nostra): non è una regola, è un applauso. Una mossa fuori dal giro (aParte) che non tocca né
// il mazzo né i cavalli. Ognuno ne manda al più una per carta scoperta (una ogni 3 secondi o più), con dentro quanti
// tocchi ha fatto: così il registro delle mosse resta corto anche in 20. È una mossa «libera» (match.js) apposta: se
// stesse in legal, il tavolo penserebbe che la corsa aspetta qualcuno.
// Segreti: il mazzo coperto, le stazioni non girate e le corse che vengono dopo. view() non li dà mai.
import { deck40, suitOf, rankOf } from '../../packages/engine/src/cards.js';
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

/** I quattro cavalli, uno per seme, nell'ordine in cui stanno sul tavolo. */
export const SEMI = Object.freeze(['D', 'C', 'S', 'B']);
export const CAVALLO = 9;
export const STAZIONI = 7;
/** I punti del palio per il primo, il secondo, il terzo e il quarto cavallo (nostri, vedi sopra). */
export const PUNTI = Object.freeze([3, 2, 1, 0]);
/** I tempi (ms): una carta ogni 3 secondi; più lenta quando un cavallo è a una stazione dal traguardo; quanto telefoni e
 *  TV mostrano l'arrivo e il passo indietro (i fotogrammi di ui.js); quanto resta la classifica fra due corse. */
export const TEMPI = Object.freeze({ carta: 3000, ultima: 4500, arrivo: 3200, indietro: 1500, classifica: 6000 });

/** Il posto di ogni cavallo (1 = primo): quanti gli stanno davanti, più uno. A pari stazione, stesso posto. */
export const postiCavalli = (pos) => Object.fromEntries(SEMI.map((s) => [s, 1 + SEMI.filter((x) => pos[x] > pos[s]).length]));

/** Il mazzo e le stazioni di una corsa. */
function corsaNuova(rng){
  const mazzo = shuffle(deck40().filter((c) => rankOf(c) !== CAVALLO), rng);
  return { stazioni: mazzo.splice(0, STAZIONI), mazzo };
}
const aiNastri = () => ({ pos: Object.fromEntries(SEMI.map((s) => [s, 0])), uscite: [], vince: null, girate: 0, indietro: null, tifo: [] });

export default {
  id: 'cavadduzzu',
  name: 'Cavadduzzu',
  players: { min: 2, max: 20 },
  options: {
    corse: { default: 1, values: [1, 3], advanced: false,
      label: 'Quante corse si fanno?', names: { 1: 'Una corsa', 3: 'Il palio, 3 corse' },
      help: 'Nel palio si sceglie un cavallo a ogni corsa. Il primo dà 3 punti, il secondo 2, il terzo 1. Questi punti sono una regola di Desco.' },
    stazioni: { default: 'ferme', values: ['ferme', 'girate'], advanced: true,
      label: 'Le stazioni si girano?', names: { ferme: 'No', girate: 'Sì' },
      help: 'Quando tutti i cavalli hanno raggiunto una stazione, la sua carta si gira e il cavallo di quel seme torna indietro di uno. È una regola della corsa dei cavalli internazionale: in Sicilia le stazioni restano coperte.' },
  },
  // Le carte le scopre il tavolo da solo (richiesta di Sergio del 20/12/2026: chi tiene il mazzo non deve premere
  // niente), e da solo passa dalla classifica alla corsa dopo. Il cavallo lo sceglie ognuno; chi non sceglie per 3
  // minuti ne riceve uno a caso (aTempoTutti: l'attesa lunga di services/table/src/table.js).
  aTempoTutti: true,
  automatica(s){
    if (s.phase === 'arrivo') return { seat: s.mazziere, action: { type: 'riparti' }, ms: TEMPI.classifica };
    if (s.phase !== 'corsa') return null;
    const vicino = SEMI.some((x) => s.pos[x] === STAZIONI - 1);
    return { seat: s.mazziere, action: { type: 'scopri' }, ms: vicino ? TEMPI.ultima : TEMPI.carta };
  },
  pausa(s){ return s.phase === 'arrivo' ? TEMPI.arrivo : s.phase === 'corsa' && s.indietro ? TEMPI.indietro : 0; },
  libere: Object.freeze({ tifa: Object.freeze({ campo: 'tocchi', max: 1 }) }),
  aParte: (a) => a?.type === 'tifa',

  setup({ seats, options = {}, rng }){
    // il primo mescolamento è quello di sempre: con una corsa sola la partita è identica a prima del palio
    const { stazioni, mazzo } = corsaNuova(rng), corse = options.corse || 1;
    return { n: seats, phase: 'puntata', mazziere: 0, scelte: Array(seats).fill(null), mazzo, stazioni, ...aiNastri(),
      girano: options.stazioni === 'girate', corse, corsa: 1,
      ...(corse > 1 ? { punti: Array(seats).fill(0), guadagno: null, dopo: Array.from({ length: corse - 1 }, () => corsaNuova(rng)) } : {}) };
  },

  legal(s, seat){
    if (s.phase === 'puntata') return s.scelte[seat] == null ? SEMI.map((seme) => ({ type: 'punta', seme })) : [];
    if (s.phase === 'corsa' && seat === s.mazziere) return [{ type: 'scopri' }];
    if (s.phase === 'arrivo' && seat === s.mazziere) return [{ type: 'riparti' }];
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
    if (action?.type === 'tifa'){
      if (s.phase !== 'corsa') throw new RuleError('Si tifa durante la corsa.', 'turno');
      const tocchi = /^[1-9]$/.test(action.tocchi) ? Number(action.tocchi) : 0;
      if (!tocchi) throw new RuleError('Non puoi inviare questo incitamento.');
      s.tifo ||= [];
      if (s.tifo.some(([p]) => p === seat)) throw new RuleError('Hai già tifato: aspetta la prossima carta.');
      s.tifo.push([seat, tocchi]);
      return s;
    }
    if (action?.type === 'riparti'){
      if (s.phase !== 'arrivo' || seat !== s.mazziere) throw new RuleError('La prossima corsa parte da sola.', 'turno');
      return { ...s, ...aiNastri(), ...s.dopo[0], dopo: s.dopo.slice(1), corsa: s.corsa + 1, guadagno: null, phase: 'puntata', scelte: Array(s.n).fill(null) };
    }
    if (action?.type === 'scopri'){
      if (s.phase !== 'corsa' || seat !== s.mazziere) throw new RuleError('Le carte le scopre il mazziere.', 'turno');
      const carta = s.mazzo.shift();
      if (!carta) throw new RuleError('Il mazzo è finito.');
      const seme = suitOf(carta);
      s.pos[seme]++;
      s.uscite.push(carta);
      s.tifo = []; s.indietro = null;
      if (s.pos[seme] >= STAZIONI) return arrivo(s, seme);
      // l'ultimo dei quattro ha raggiunto una stazione ancora coperta: si gira (al più una per carta scoperta)
      if (s.girano && Math.min(...SEMI.map((x) => s.pos[x])) > s.girate){
        s.indietro = suitOf(s.stazioni[s.girate++]);
        s.pos[s.indietro]--;
      }
      return s;
    }
    throw new RuleError('Questa mossa non esiste nel Cavadduzzu.');
  },

  /** Tutto pubblico tranne il mazzo, le stazioni coperte e le corse che vengono dopo (di loro si sa solo quante sono).
   *  I «??» sono per le partite salvate prima del palio, che non hanno i campi nuovi. */
  view(s, seat){
    const v = { phase: s.phase, seats: s.n, mazziere: s.mazziere, stazioni: STAZIONI, pos: { ...s.pos },
      scelte: s.scelte.slice(), uscite: s.uscite.slice(), ultima: s.uscite.at(-1) ?? null, restano: s.mazzo.length,
      vince: s.vince, chiAspetta: s.phase === 'puntata' ? s.scelte.flatMap((x, i) => (x == null ? [i] : [])) : [],
      corse: s.corse ?? 1, corsa: s.corsa ?? 1, girano: !!s.girano, girate: s.stazioni.slice(0, s.girate ?? 0), indietro: s.indietro ?? null,
      tifo: (s.tifo ?? []).map((x) => x.slice()) };
    if (s.punti){ v.punti = s.punti.slice(); v.guadagno = s.guadagno?.slice() ?? null; }
    if (seat != null){ v.seat = seat; v.mio = s.scelte[seat]; }
    return v;
  },

  status(s){
    if (s.phase === 'puntata') return { over: false, turn: null };
    if (s.phase !== 'over') return { over: false, turn: s.mazziere };
    const tutti = Array.from({ length: s.n }, (_, i) => i), base = { vince: s.vince, pos: { ...s.pos } };
    if (s.punti){
      // il palio: chi ha più punti (chi non ne ha nessuno non ha vinto, nemmeno se sono tutti a zero)
      const max = Math.max(...s.punti), winners = max > 0 ? tutti.filter((i) => s.punti[i] === max) : [];
      return { over: true, turn: null, result: { winners, ranking: tutti.sort((a, b) => s.punti[b] - s.punti[a] || a - b), ...base, punti: s.punti.slice(), draw: winners.length !== 1 } };
    }
    const winners = s.scelte.flatMap((x, i) => (x === s.vince ? [i] : []));
    // in classifica prima chi ha il vincitore, poi gli altri secondo quanto è arrivato vicino il loro cavallo
    return { over: true, turn: null, result: { winners, ranking: tutti.sort((a, b) => (s.pos[s.scelte[b]] - s.pos[s.scelte[a]]) || a - b), ...base, draw: winners.length !== 1 } };
  },
};

/** Un cavallo ha tagliato il traguardo: nel palio si danno i punti; dopo l'ultima corsa la partita è finita. */
function arrivo(s, seme){
  s.vince = seme;
  if (s.punti){
    const posti = postiCavalli(s.pos);
    s.guadagno = s.scelte.map((x) => PUNTI[posti[x] - 1]);
    s.punti = s.punti.map((p, i) => p + s.guadagno[i]);
  }
  s.phase = (s.corsa ?? 1) < (s.corse ?? 1) ? 'arrivo' : 'over';
  return s;
}
