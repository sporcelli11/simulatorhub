// Diecimila · gioco di dadi tradizionale a rischio progressivo: sei dadi, da 2 a 8 giocatori. A ogni lancio si mette
// da parte qualcosa che fa punti e si decide: fermarsi e segnare, o rilanciare i dadi rimasti e rischiare tutto.
//
// FONTI (11/12/2026)
// - https://en.wikipedia.org/wiki/Dice_10000 e la voce tedesca: NON RILETTE. Da questo ambiente Wikipedia non si
//   apre (indirizzo fuori dalla rete permessa alla sessione; provato l'11/12/2026, pagina e testo sorgente).
// - Riletta l'11/12/2026 la ricerca del progetto, docs/gaming-hub/ricerca/internazionali-e-tavolo.md §C22 (scritta
//   il 03/12/2026 su quella voce): è l'unica fonte di ciò che sta sotto «REGOLE». Dice anche che le varianti sono
//   «molte e non uniformi» e che il profilo va scelto sulla fonte: QUESTO RESTA DA FARE (vedi «DA RILEGGERE»).
//
// REGOLE (ricerca §C22: profilo di base)
// - Ogni 1 vale 100, ogni 5 vale 50. Tre dadi uguali valgono cento volte il numero; tre 1 valgono 1000.
// - A ogni lancio si deve mettere da parte almeno un dado a punti (o una combinazione). Poi si sceglie: fermarsi e
//   segnare i punti del turno, oppure rilanciare i dadi rimasti.
// - Se tutti e sei i dadi hanno fatto punti si rilanciano tutti e sei (qui «mano piena»), e i punti del turno restano.
// - Un lancio senza punti azzera i punti del turno e passa la mano.
// - Vince chi arriva a 10 000.
//
// DOVE LA FONTE TACE O NON È STATA RILETTA (la scelta fatta)
// - Combinazioni oltre il tris: la ricerca le dà come varianti senza valori. Opzione `combinazioni`: 'base' (solo 1, 5
//   e tris) è la regola di base; 'ricche' aggiunge scala 1-6 = 1500, tre coppie = 1500, quattro uguali = il doppio
//   del tris, cinque = quattro volte, sei = otto volte. I VALORI DI 'ricche' NON SONO RILETTI SU UNA FONTE: sono
//   quelli che chi scrive ricorda come più diffusi. Vanno controllati sulla voce prima di accendere l'opzione.
// - Soglia d'entrata: variante (ricerca). Opzione `entrata`: 0 (base), 350, 500, 1000. I tre valori sono quelli del
//   compito, non riletti. Chi non è entrato segna solo se in un turno fa almeno la soglia; fino ad allora, messi da
//   parte i dadi, può solo rilanciare.
// - «Arriva a 10 000»: qui basta raggiungerli (10 000 o più); la ricerca scrive «supera». Non riletto. Opzione
//   `traguardo`: 5000 o 10 000 (partita corta: scelta del tavolo, nessuna fonte).
// - Ultimo turno per gli altri: variante (ricerca). Opzione `ultimoGiro`: 'no' (base: la partita finisce quando uno
//   si ferma con i punti del traguardo) o 'si' (gli altri giocano ancora un turno a testa, poi vince chi ha più
//   punti; a pari punti vincono insieme: la fonte tace sugli spareggi).
// - I dadi fanno combinazione solo dentro lo stesso lancio: un 1 messo da parte prima non fa tris con due 1 dopo.
// - In 'base' quattro o cinque dadi uguali valgono un tris più i dadi in più, se sono 1 o 5 (quattro 1 = 1100);
//   il quarto 2, 3, 4 o 6 non fa punti e non si mette da parte. Sei dadi uguali sono due tris.
// - In 'ricche' tre coppie vuol dire tre coppie di numeri diversi (quattro uguali più una coppia non lo sono). Se un
//   insieme si può contare in più modi vale il conto più alto.
// - Si mette da parte una volta per lancio: tutti i dadi scelti insieme, poi si rilancia o ci si ferma.
// - Chi comincia: lo decide la sorte (il `rng` di setup), poi si gira in ordine di posto.
// NON REALIZZATO (dichiarato): la penalità per tre lanci senza punti di fila, dover fare 10 000 esatti, il tris fatto
// in due lanci, ogni altra variante di casa. Nessuna posta.
// CONTROLLO DELL'11/12/2026 CON LA RICERCA SUL WEB (riassunti, non la pagina): le fonti trovate confermano 1 = 100,
// 5 = 50, tris = cento volte il numero, tre 1 = 1000; dicono che la scala vale «di solito 1500» (altrove 1000, 1200,
// 2000, 2500), le tre coppie da 500 a 1500 (la voce di Wikipedia dà 1000 in un profilo e 1500 in un altro), i dadi
// uguali oltre il tris con il raddoppio a ogni dado in più in alcune case e con valori fissi in altre, la soglia
// d'entrata a 350, 400, 500 o 1000. Quindi i valori di 'ricche' sono UNO dei profili riconosciuti, non l'unico.
// DA RILEGGERE su https://en.wikipedia.org/wiki/Dice_10000 appena si apre: i valori di 'ricche', i valori della
// soglia d'entrata, raggiungere o superare, se l'ultimo turno è regola di base.
//
// IL CASO: i dadi di tutta la partita si tirano in setup con il `rng` del tavolo e stanno nello stato (s.dadi), mai
// nella vista prima del lancio: la partita si rifà dal numero di partenza e dalle mosse (mazzo sigillato, sigillo.js).
// Sono DADI_PRONTI dadi; se finissero si riparte dal primo.
import { RuleError } from '../../packages/engine/src/match.js';

export const DADI = 6;
const DADI_PRONTI = 6000;
export const PUNTI_SCALA = 1500;
export const PUNTI_TRE_COPPIE = 1500;
/** Per quanti ms telefoni e TV mostrano l'ultima mossa (rules.pausa): il lancio, il lancio perso, i dadi messi da
 *  parte, i punti segnati. */
export const LANCIO_MS = 1000;
export const PERSO_MS = 2600;
export const TIENI_MS = 500;
export const FERMATI_MS = 1300;

const tris = (f) => (f === 1 ? 1000 : f * 100);
const ricche = (options) => options?.combinazioni === 'ricche';

/** I punti di c dadi uguali di faccia f, tutti contati; 0 se qualcuno resta senza punti. */
function puntiFaccia(f, c, ricco){
  if (c === 0) return 0;
  const solo = f === 1 ? 100 : f === 5 ? 50 : 0;
  if (c < 3) return solo * c;
  if (ricco) return tris(f) * 2 ** (c - 3);
  if (c === 6) return tris(f) * 2;
  return c === 3 || solo ? tris(f) + solo * (c - 3) : 0;
}

/**
 * I punti di un insieme di dadi messi da parte insieme (i valori, in qualsiasi ordine). 0 se l'insieme non vale:
 * ogni dado deve far parte di una combinazione a punti. options: le varianti della partita (conta `combinazioni`).
 */
export function puntiDi(dadi, options){
  if (!Array.isArray(dadi) || !dadi.length || dadi.length > DADI) return 0;
  const conta = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dadi){ if (!Number.isInteger(d) || d < 1 || d > 6) return 0; conta[d]++; }
  const ricco = ricche(options);
  let tot = 0, ok = true;
  for (let f = 1; f <= 6; f++){
    const p = puntiFaccia(f, conta[f], ricco);
    if (conta[f] && !p) ok = false;
    tot += p;
  }
  if (!ok) tot = 0;
  if (ricco && dadi.length === DADI){
    if (conta.slice(1).every((c) => c === 1)) tot = Math.max(tot, PUNTI_SCALA);
    if (conta.slice(1).every((c) => c === 0 || c === 2)) tot = Math.max(tot, PUNTI_TRE_COPPIE);
  }
  return tot;
}

/** Il nome della combinazione che dà i punti a un insieme intero di sei dadi in 'ricche' ('scala', 'coppie') o null. */
export function combinazioneDi(dadi, options){
  if (!ricche(options) || dadi?.length !== DADI) return null;
  const conta = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dadi) conta[d]++;
  if (conta.slice(1).every((c) => c === 1)) return 'scala';
  if (conta.slice(1).every((c) => c === 0 || c === 2) && puntiDi(dadi, options) === PUNTI_TRE_COPPIE) return 'coppie';
  return null;
}

/**
 * Gli indici «in ordine» di una scelta: per ogni valore i dadi più a sinistra del lancio. L'interfaccia lascia toccare
 * i dadi che si vogliono e passa di qui prima di cercare la mossa in `legal` (che elenca ogni insieme una volta sola).
 */
export function inOrdine(lancio, indici){
  const quanti = {};
  for (const i of indici) quanti[lancio[i]] = (quanti[lancio[i]] || 0) + 1;
  const out = [];
  lancio.forEach((v, i) => { if (quanti[v] > 0){ quanti[v]--; out.push(i); } });
  return out;
}

/**
 * Tutti gli insiemi che si possono mettere da parte da un lancio, distinti per valore: [{ dadi: indici crescenti,
 * valori, punti }], dal più ricco. Vuoto = lancio senza punti. Tra dadi uguali si prendono quelli più a sinistra.
 */
export function insiemi(lancio, options){
  const n = lancio.length, out = [];
  for (let m = 1; m < 1 << n; m++){
    const dadi = [];
    for (let i = 0; i < n; i++) if (m & (1 << i)) dadi.push(i);
    if (inOrdine(lancio, dadi).some((x, k) => x !== dadi[k])) continue;
    const valori = dadi.map((i) => lancio[i]), punti = puntiDi(valori, options);
    if (punti) out.push({ dadi, valori, punti });
  }
  return out.sort((a, b) => b.punti - a.punti || a.dadi.length - b.dadi.length || (a.dadi.join() < b.dadi.join() ? -1 : 1));
}

/** Chi non è entrato deve fare la soglia in un turno solo: quanti punti del turno servono per potersi fermare. */
const servono = (s, seat) => (s.entrati[seat] ? 0 : s.options.entrata || 0);
const puoFermarsi = (s) => s.phase === 'scelta' && s.puntiTurno >= servono(s, s.turn);

function passa(s, seat){
  s.lancio = null; s.presi = null; s.parte = []; s.puntiTurno = 0; s.liberi = DADI; s.mano = 0;
  const dopo = (seat + 1) % s.n;
  if (s.finale && dopo === s.finale.da){ s.phase = 'over'; s.turn = null; }
  else { s.phase = 'lancio'; s.turn = dopo; }
}

const chiVince = (s) => { const max = Math.max(...s.punti); return s.punti.map((p, i) => (p === max ? i : -1)).filter((i) => i >= 0); };

export default {
  id: 'diecimila',
  name: 'Diecimila',
  players: { min: 2, max: 8 },
  options: {
    traguardo: { default: 10000, values: [5000, 10000], label: 'A quanti punti si arriva?', regola: false, advanced: false,
      names: { 5000: '5000', 10000: '10 000 (di solito)' },
      help: 'Vince chi arriva per primo a questi punti. Con 5000 la partita dura la metà.' },
    combinazioni: { default: 'base', values: ['base', 'ricche'], label: 'Quali combinazioni fanno punti?', advanced: false,
      names: { base: 'Solo 1, 5 e tris (di solito)', ricche: 'Anche scala, tre coppie e quattro uguali' },
      help: 'Di solito, ogni 1 vale 100 punti e ogni 5 ne vale 50. Tre dadi uguali valgono 100 volte il numero (tre 1 valgono 1.000). La scala da 1 a 6 e le tre coppie valgono 1.500; quattro dadi uguali valgono il doppio del tris, cinque il quadruplo e sei otto volte il tris.' },
    entrata: { default: 0, values: [0, 350, 500, 1000], label: 'Quanti punti servono per entrare?', advanced: true,
      names: { 0: 'Nessuno (di solito)', 350: '350', 500: '500', 1000: '1000' },
      help: 'Per segnare i primi punti devi raggiungere questa soglia in un solo turno. Finché non ci riesci, dopo aver messo da parte i dadi puoi solo rilanciare.' },
    ultimoGiro: { default: 'no', values: ['no', 'si'], label: 'Ultimo turno per gli altri?', advanced: true,
      names: { no: 'No: vince il primo che arriva (di solito)', si: 'Sì: un turno a testa per superarlo' },
      help: 'Quando un giocatore raggiunge il punteggio finale, gli altri fanno ancora un turno a testa. Poi vince chi ha più punti.' },
  },

  setup({ seats, options, rng }){
    const turn = rng.int(seats);
    const dadi = Array.from({ length: DADI_PRONTI }, () => rng.int(6) + 1);
    // lancio: i valori dell'ultimo lancio del turno (null prima del primo) · presi: gli indici messi da parte da quel
    // lancio · parte: i gruppi messi da parte nel turno · liberi: quanti dadi si lanciano al prossimo lancio ·
    // mano: quante mani piene nel turno · finale: { da } chi ha aperto l'ultimo giro
    return { n: seats, options, phase: 'lancio', turn, punti: Array(seats).fill(0), entrati: Array(seats).fill(false),
      lancio: null, presi: null, parte: [], puntiTurno: 0, liberi: DADI, mano: 0, finale: null, dadi, usati: 0, mosse: 0, last: null };
  },

  legal(s, seat){
    if (s.phase === 'over' || s.turn !== seat) return [];
    if (s.phase === 'lancio') return [{ type: 'lancia' }];
    if (s.phase === 'tieni') return insiemi(s.lancio, s.options).map((x) => ({ type: 'tieni', dadi: x.dadi }));
    return puoFermarsi(s) ? [{ type: 'lancia' }, { type: 'fermati' }] : [{ type: 'lancia' }];
  },

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    if (state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    const tipo = action?.type;
    if (tipo !== 'lancia' && tipo !== 'tieni' && tipo !== 'fermati') throw new RuleError('Questa mossa non c’è nel gioco.');
    if (tipo === 'lancia' && Object.keys(action).length !== 1) throw new RuleError('Questa mossa non c’è nel gioco.');
    if (tipo === 'fermati' && Object.keys(action).length !== 1) throw new RuleError('Questa mossa non c’è nel gioco.');
    if (tipo === 'lancia' && state.phase === 'tieni') throw new RuleError('Prima metti da parte almeno un dado che fa punti.');
    if (tipo === 'tieni' && state.phase !== 'tieni') throw new RuleError(state.phase === 'lancio' ? 'Prima lancia i dadi.' : 'Hai già messo da parte i dadi: rilancia o fermati.');
    if (tipo === 'fermati' && state.phase !== 'scelta') throw new RuleError(state.phase === 'lancio' ? 'Prima lancia i dadi.' : 'Prima metti da parte almeno un dado che fa punti.');
    // i dadi futuri non cambiano mai: si passano così come sono, senza copiarli
    const { dadi: sacco, ...resto } = state;
    const s = structuredClone(resto);
    s.dadi = sacco;
    s.mosse++;

    if (tipo === 'lancia'){
      const lancio = Array.from({ length: s.liberi }, (_, i) => sacco[(s.usati + i) % sacco.length]);
      s.usati = (s.usati + s.liberi) % sacco.length;
      if (s.liberi === DADI && s.lancio){ s.mano++; }
      if (!insiemi(lancio, s.options).length){
        s.last = { n: s.mosse, tipo: 'perso', seat, dadi: lancio, persi: s.puntiTurno };
        passa(s, seat);
        return s;
      }
      s.lancio = lancio; s.presi = null; s.phase = 'tieni';
      s.last = { n: s.mosse, tipo: 'lancio', seat, dadi: lancio };
      return s;
    }

    if (tipo === 'tieni'){
      const ind = action.dadi;
      if (Object.keys(action).length !== 2 || !Array.isArray(ind) || !ind.length || ind.some((i, k) => !Number.isInteger(i) || i < 0 || i >= s.lancio.length || (k && i <= ind[k - 1])))
        throw new RuleError('Scegli i dadi da mettere da parte tra quelli del lancio.');
      const valori = ind.map((i) => s.lancio[i]), punti = puntiDi(valori, s.options);
      if (!punti) throw new RuleError('Puoi mettere da parte solo i dadi che danno punti: gli 1, i 5 e le combinazioni.');
      if (inOrdine(s.lancio, ind).some((x, k) => x !== ind[k])) throw new RuleError('Tra due dadi uguali metti da parte quello più a sinistra.');
      const rimasti = s.lancio.length - ind.length, manoPiena = rimasti === 0;
      s.presi = ind.slice();
      s.parte.push({ dadi: valori, punti, mano: s.mano });
      s.puntiTurno += punti;
      s.liberi = manoPiena ? DADI : rimasti;
      s.phase = 'scelta';
      s.last = { n: s.mosse, tipo: 'tieni', seat, dadi: ind.slice(), valori, punti, puntiTurno: s.puntiTurno, manoPiena };
      return s;
    }

    const soglia = servono(s, seat);
    if (s.puntiTurno < soglia) throw new RuleError(`Per entrare servono ${soglia} punti in un turno: ne hai ${s.puntiTurno}. Rilancia.`);
    const punti = s.puntiTurno, entrato = !s.entrati[seat];
    s.punti[seat] += punti;
    s.entrati[seat] = true;
    s.last = { n: s.mosse, tipo: 'fermati', seat, punti, totale: s.punti[seat], entrato, ultimoGiro: false };
    if (!s.finale && s.punti[seat] >= s.options.traguardo){
      if (s.options.ultimoGiro === 'si'){ s.finale = { da: seat }; s.last.ultimoGiro = true; }
      else { s.lancio = null; s.presi = null; s.parte = []; s.puntiTurno = 0; s.liberi = DADI; s.mano = 0; s.phase = 'over'; s.turn = null; return s; }
    }
    passa(s, seat);
    return s;
  },

  /** Tutto il tavolo è pubblico: i dadi lanciati, quelli messi da parte, i punti. I dadi dei prossimi lanci non escono
   *  mai. La vista è uguale per tutti i posti e per la TV (cambia solo `seat`). */
  view(s, seat){
    const over = s.phase === 'over';
    const v = {
      phase: s.phase, seats: s.n, turn: s.turn, options: { ...s.options }, traguardo: s.options.traguardo, entrata: s.options.entrata,
      punti: s.punti.slice(), entrati: s.entrati.slice(),
      lancio: s.lancio ? s.lancio.slice() : null,
      presi: s.presi ? s.presi.slice() : null,
      parte: s.parte.map((g) => ({ dadi: g.dadi.slice(), punti: g.punti, mano: g.mano })),
      mano: s.mano, puntiTurno: s.puntiTurno,
      daLanciare: over ? 0 : s.liberi,
      manoPiena: s.phase === 'scelta' && s.liberi === DADI,
      servono: over ? 0 : servono(s, s.turn),
      puoFermarsi: puoFermarsi(s),
      mosse: s.phase === 'tieni' ? insiemi(s.lancio, s.options) : [],
      ultimoGiro: !!s.finale, finale: s.finale ? { da: s.finale.da } : null,
      last: s.last, chiVince: over ? chiVince(s) : null,
    };
    if (seat != null) v.seat = seat;
    return v;
  },

  /** Il computer aspetta che si veda l'ultima mossa: di più dopo un lancio senza punti. */
  pausa(s){
    const t = s.last?.tipo;
    return t === 'perso' ? PERSO_MS : t === 'lancio' ? LANCIO_MS : t === 'tieni' ? TIENI_MS : t === 'fermati' ? FERMATI_MS : 0;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const winners = chiVince(s);
    const ranking = s.punti.map((_, p) => p).sort((a, b) => s.punti[b] - s.punti[a] || a - b);
    return { over: true, turn: null, result: { points: s.punti.slice(), winners, draw: winners.length > 1, ranking,
      traguardo: s.options.traguardo, motivo: s.finale ? 'ultimo-giro' : 'traguardo', primo: s.finale ? s.finale.da : winners[0] } };
  },
};
