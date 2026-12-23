// Domino · le 28 tessere dal doppio zero al doppio sei, da 2 a 4 giocatori, ognuno per sé. Due giochi riconosciuti:
// «con la pesca» (Draw) e «a blocco» (Block). Ricerca: docs/gaming-hub/ricerca/internazionali-e-tavolo.md §C6.
//
// FONTI
// - pagat, «Block Dominoes: rules and variations» (https://www.pagat.com/domino/line/block.html)
// - pagat, «Draw Dominoes: rules and variations» (https://www.pagat.com/domino/line/draw.html)
// - pagat, «Domino Games» (https://www.pagat.com/domino/)
// Le pagine NON si aprono da questo ambiente (www.pagat.com non è tra gli indirizzi permessi alla sessione). Le regole
// sono state rilette l'11/12/2026 dai riassunti della ricerca sul web limitata a pagat.com, che citano quelle due
// pagine. Quello che i riassunti non riportano è scritto sotto come «non riletto».
//
// REGOLE (pagat, Block)
// - Tessere a testa: in 2 sette, in 3 cinque, in 4 cinque. Le altre restano coperte nel mucchio e non si usano.
// - Chi comincia la prima mano si tira a sorte; a turno si attacca una tessera a uno dei due estremi della fila, con
//   il numero uguale. Chi non può giocare passa.
// - La mano finisce quando uno gioca l'ultima tessera («domino») o quando nessuno può più giocare (gioco bloccato).
// - Punti: ognuno conta i punti delle tessere che ha in mano. Chi ne ha meno vince la mano e segna la somma dei punti
//   degli altri meno i suoi (chi chiude ha zero: segna tutta la somma). «If there is a tie for lowest score, then
//   nobody gets a score»: a pari per il minimo non segna nessuno.
// - La mano dopo la comincia chi sta alla sinistra di chi ha cominciato questa (qui: il posto dopo).
// - Si gioca a 100 punti in due (o a coppie), a 61 in tre o in quattro.
// - Variante riconosciuta: comincia chi ha il doppio più alto, e lo deve giocare (opzione `apertura`: 'doppio').
// REGOLE (pagat, Draw): come sopra, ma
// - tessere a testa: «2 players get 7 tiles each, 3 players get 7 tiles each, 4 players get 6 tiles each» (riletto
//   sulla pagina il 18/12/2026; prima qui erano 5 in tre e in quattro come nel blocco, senza fonte). Nel mucchio ne
//   restano 14, 7 o 4.
// - chi non può o non vuole giocare pesca dal mucchio, e continua a pescare finché gioca una tessera o nel mucchio ne
//   restano due. Le ultime due tessere del mucchio non si pescano: con due sole tessere chi non può giocare passa.
// - È permesso pescare anche avendo una tessera buona, e pescare ancora dopo averne trovata una.
// - La mano finisce quando uno chiude o quando nel mucchio restano due tessere e nessuno può giocare.
// - Chi vince segna i punti rimasti in mano agli altri; a gioco bloccato vince chi ha meno punti («ci sono vari modi
//   di segnare»).
//
// DOVE LE FONTI DIVERGONO O TACCIONO (la scelta fatta)
// - Quale gioco di base: quale dei due sia il più comune i riassunti riletti non lo dicono (non riletto). Qui il
//   predefinito è `gioco` 'pesca' (il mucchio da cui si pesca è il domino che si gioca di solito in casa: scelta del
//   tavolo, NON confermata da una fonte); 'blocco' è l'altro.
// - Punti del gioco bloccato con la pesca: la fonte dice «vari modi». Qui come nel blocco: chi ha meno punti segna la
//   somma degli altri meno i suoi; a pari per il minimo nessuno segna. Le tessere rimaste nel mucchio non contano
//   (non riletto: la fonte parla solo delle tessere in mano).
// - Dopo una mano senza punti (pari): la fonte del blocco non fa eccezioni, la mano dopo la comincia il posto dopo.
// - `apertura` 'doppio': vale per la prima mano (dalla seconda la mano gira, come dice la fonte). Se nessuno ha un
//   doppio (può succedere: non tutte le tessere sono in mano) comincia chi ha la tessera più pesante, e la gioca; a
//   pari punti quella con il numero più alto (6-3 prima di 5-4). pagat elenca
//   «la tessera più alta» come l'altra variante dell'apertura.
// - Chi comincia la mano gioca la tessera che vuole e non può pescare prima di aver giocato (la fonte parla di pesca
//   solo per chi «non può o non vuole giocare» su una fila che c'è già).
// - Punti per vincere: la fonte dice 100 in due e 61 in tre o quattro. Qui li sceglie il tavolo (`punti`: 50, 61,
//   100, 150; predefinito 100 per tutti).
// - Tessera che va bene su tutti e due gli estremi quando i due estremi hanno lo stesso numero: il risultato è lo
//   stesso, `legal` la offre solo a destra ('dx'). Fila vuota: solo 'dx'.
// - Il verso del gioco: posti in ordine (0, 1, 2…).
// NON REALIZZATO (dichiarato): il gioco a coppie in quattro, il domino a punti sugli estremi (multipli di cinque), i
// doppi di traverso che aprono quattro bracci, le tessere fino al doppio nove, la variante in cui si pesca tutto il
// mucchio, la variante in cui si pesca una tessera sola.
//
// IL CASO: le tessere si mescolano con il `rng` del tavolo. Lo stato tiene il generatore (s.rng) per le mani dopo e
// il mucchio in ordine (s.mucchio): sono PRIVATI, mai nella vista. La partita si rifà dal numero di partenza e dalle
// mosse (mazzo sigillato, sigillo.js).
import { createRng, shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';

const ZERO_SEED = '0'.repeat(32);
/** Le 28 tessere, 'a-b' con a ≤ b. */
export const TESSERE = Object.freeze(Array.from({ length: 7 }, (_, a) => Array.from({ length: 7 - a }, (_, k) => `${a}-${a + k}`)).flat());
/** Le ultime tessere del mucchio che non si pescano (gioco con la pesca). */
export const RISERVA = 2;
/** Tessere a testa (pagat): a blocco 7 in due, 5 in tre o in quattro; con la pesca 7 in due o in tre, 6 in quattro. */
export const aTesta = (n, gioco = 'blocco') => (gioco === 'pesca' ? (n === 4 ? 6 : 7) : (n === 2 ? 7 : 5));
/** I due numeri di una tessera. */
export const numeri = (t) => [Number(t[0]), Number(t[2])];
export const punti = (t) => Number(t[0]) + Number(t[2]);
export const doppio = (t) => t[0] === t[2];
export const conto = (mano) => mano.reduce((x, t) => x + punti(t), 0);
/** I due estremi della fila: [sinistro, destro]; null se è vuota. */
export const estremi = (fila) => (fila.length ? [fila[0].a, fila[fila.length - 1].b] : null);

/** Dove si può attaccare una tessera: [] | ['dx'] | ['sx'] | ['sx', 'dx']. */
export function lati(fila, tessera){
  const e = estremi(fila);
  if (!e) return ['dx'];
  const [x, y] = numeri(tessera);
  const sx = x === e[0] || y === e[0], dx = x === e[1] || y === e[1];
  if (sx && dx && e[0] === e[1]) return ['dx'];
  return [...(sx ? ['sx'] : []), ...(dx ? ['dx'] : [])];
}
const puoGiocare = (fila, mano) => mano.some((t) => lati(fila, t).length > 0);

/** La tessera con cui si apre con `apertura` 'doppio': il doppio più alto, o senza doppi la più pesante. → { seat, tessera } */
export function tesseraDiApertura(mani){
  const forza = (t) => (doppio(t) ? 100 : 0) + punti(t) * 7 + Number(t[2]);
  let best = null;
  mani.forEach((mano, seat) => mano.forEach((t) => { if (!best || forza(t) > forza(best.tessera)) best = { seat, tessera: t }; }));
  return best;
}

function nuovaMano(s, rng){
  const sacco = shuffle(TESSERE, rng), k = aTesta(s.n, s.options.gioco);
  s.mani = Array.from({ length: s.n }, (_, p) => sacco.slice(p * k, (p + 1) * k));
  s.mucchio = sacco.slice(s.n * k);
  s.rng = rng.state();
  s.smazzata++;
  s.fila = [];
  s.passi = Array.from({ length: s.n }, () => []);
  s.esito = null;
  s.last = null;
  s.apertura = null;
  if (s.smazzata === 1){
    if (s.options.apertura === 'doppio'){
      const a = tesseraDiApertura(s.mani);
      s.primo = a.seat; s.apertura = a.tessera;
    } else { s.primo = rng.int(s.n); s.rng = rng.state(); }
  } else s.primo = (s.primo + 1) % s.n;
  s.turn = s.primo;
  s.phase = 'gioco';
}

/** Si può ancora pescare. */
const siPesca = (s) => s.options.gioco === 'pesca' && s.fila.length > 0 && s.mucchio.length > RISERVA;

/** Il conto di una mano finita: → { motivo, chi, conti, presi, pari }. chi: posto che vince la mano o null (pari). */
export function contoMano(mani, motivo){
  const conti = mani.map(conto), min = Math.min(...conti);
  const primi = conti.flatMap((c, p) => (c === min ? [p] : []));
  if (primi.length > 1) return { motivo, chi: null, conti, presi: 0, pari: true };
  const chi = primi[0];
  return { motivo, chi, conti, presi: conti.reduce((x, c) => x + c, 0) - 2 * conti[chi], pari: false };
}

function chiudiMano(s, motivo){
  s.esito = contoMano(s.mani, motivo);
  if (s.esito.chi != null) s.punti[s.esito.chi] += s.esito.presi;
  if (s.esito.chi != null && s.punti[s.esito.chi] >= s.options.punti){ s.phase = 'over'; s.turn = null; }
  else { s.phase = 'riepilogo'; s.turn = (s.primo + 1) % s.n; }
}

/** Dopo una mossa: se nessuno può più fare niente la mano è bloccata. */
function bloccata(s){
  return !siPesca(s) && !s.mani.some((mano) => puoGiocare(s.fila, mano));
}

function mosse(s, seat){
  if (s.phase === 'riepilogo') return [{ type: 'avanti' }];
  if (s.phase !== 'gioco' || s.turn !== seat) return [];
  const out = [];
  for (const t of s.mani[seat]){
    if (s.apertura && !s.fila.length && t !== s.apertura) continue;
    for (const lato of lati(s.fila, t)) out.push({ type: 'gioca', tessera: t, lato });
  }
  if (siPesca(s)) out.push({ type: 'pesca' });
  if (!out.length) out.push({ type: 'passa' });
  return out;
}

export default {
  id: 'domino',
  name: 'Domino',
  players: { min: 2, max: 4 },
  options: {
    gioco: { default: 'pesca', values: ['pesca', 'blocco'], advanced: false,
      label: 'Chi non può giocare…', names: { pesca: 'Pesca dal mucchio', blocco: 'Passa (gioco a blocco)' },
      help: 'Con «Pesca dal mucchio», chi non può giocare pesca finché non trova una tessera che si può attaccare. Le ultime due tessere restano coperte. Nel gioco a blocco non si pesca: chi non può giocare passa.' },
    punti: { default: 100, values: [50, 61, 100, 150], advanced: false,
      label: 'A quanti punti si vince?', names: { 50: '50 punti', 61: '61 punti', 100: '100 punti', 150: '150 punti' },
      help: 'Chi vince la mano segna i punti delle tessere rimaste agli altri. Di solito si gioca fino a 100 punti in due e a 61 in tre o quattro.' },
    apertura: { default: 'sorte', values: ['sorte', 'doppio'], advanced: true,
      label: 'Chi comincia la prima mano?', names: { sorte: 'Si tira a sorte', doppio: 'Chi ha il doppio più alto' },
      help: 'Se si tira a sorte, chi comincia gioca la tessera che vuole. Se comincia chi ha il doppio più alto, deve giocare quel doppio. Dalla mano successiva comincia il giocatore seguente.' },
  },

  setup({ seats, options, rng }){
    const s = { n: seats, options, phase: 'gioco', smazzata: 0, primo: 0, turn: 0, punti: Array(seats).fill(0),
      fila: [], mani: [], mucchio: [], passi: [], apertura: null, esito: null, last: null, mosse: 0, rng: null };
    nuovaMano(s, rng);
    return s;
  },

  legal(s, seat){
    return Number.isInteger(seat) && seat >= 0 && seat < s.n ? mosse(s, seat) : [];
  },

  apply(state, seat, action){
    if (state.phase === 'over') throw new RuleError('La partita è finita.', 'finita');
    const valide = mosse(state, seat);
    if (state.phase === 'riepilogo'){
      if (action?.type !== 'avanti') throw new RuleError('La mano è finita: ora si danno le tessere.');
      const s = structuredClone(state);
      s.mosse++;
      nuovaMano(s, createRng(ZERO_SEED, s.rng));
      return s;
    }
    if (state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    const e = estremi(state.fila);
    if (action?.type === 'gioca'){
      const { tessera, lato } = action;
      if (!state.mani[seat].includes(tessera)) throw new RuleError('Questa tessera non è tra le tue.');
      if (state.apertura && !state.fila.length && tessera !== state.apertura) throw new RuleError('Si comincia con il doppio più alto.');
      if (lato !== 'sx' && lato !== 'dx') throw new RuleError('Scegli da che parte attaccare la tessera.');
      if (!valide.some((m) => m.type === 'gioca' && m.tessera === tessera && m.lato === lato)){
        throw new RuleError(lati(state.fila, tessera).length ? 'Questa tessera va dall’altra parte.' : 'Questa tessera non si può attaccare: serve un numero uguale a uno dei due estremi.');
      }
      const s = structuredClone(state);
      s.mosse++;
      const [x, y] = numeri(tessera);
      s.mani[seat] = s.mani[seat].filter((t) => t !== tessera);
      if (!e) s.fila.push({ tessera, a: x, b: y });
      else if (lato === 'sx') s.fila.unshift(y === e[0] ? { tessera, a: x, b: y } : { tessera, a: y, b: x });
      else s.fila.push(x === e[1] ? { tessera, a: x, b: y } : { tessera, a: y, b: x });
      s.last = { n: s.mosse, seat, type: 'gioca', tessera, lato };
      if (!s.mani[seat].length) chiudiMano(s, 'domino');
      else if (bloccata(s)) chiudiMano(s, 'blocco');
      else s.turn = (seat + 1) % s.n;
      return s;
    }
    if (action?.type === 'pesca'){
      if (state.options.gioco !== 'pesca') throw new RuleError('In questo gioco non si pesca: chi non può giocare passa.');
      if (!state.fila.length) throw new RuleError('Chi comincia gioca una tessera: non si pesca.');
      if (state.mucchio.length <= RISERVA) throw new RuleError('Le ultime due tessere del mucchio non si pescano.');
      const s = structuredClone(state);
      s.mosse++;
      const tessera = s.mucchio.shift();
      s.mani[seat].push(tessera);
      for (const x of e) if (!s.passi[seat].includes(x)) s.passi[seat].push(x);
      s.last = { n: s.mosse, seat, type: 'pesca', tessera, estremi: e };
      if (bloccata(s)) chiudiMano(s, 'blocco');
      return s;
    }
    if (action?.type === 'passa'){
      if (!valide.some((m) => m.type === 'passa')) throw new RuleError(siPesca(state) ? 'Non puoi passare: gioca una tessera o pesca.' : 'Non puoi passare: hai una tessera che si può attaccare.');
      const s = structuredClone(state);
      s.mosse++;
      for (const x of e) if (!s.passi[seat].includes(x)) s.passi[seat].push(x);
      s.last = { n: s.mosse, seat, type: 'passa', estremi: e };
      s.turn = (seat + 1) % s.n;
      return s;
    }
    throw new RuleError('Questa mossa non esiste nel Domino.');
  },

  view(s, seat){
    const scoperte = s.phase !== 'gioco';
    // la tessera pescata la vede solo chi l'ha pescata (a mano finita le mani sono scoperte comunque)
    let last = s.last;
    if (last?.type === 'pesca' && last.seat !== seat && !scoperte){ const { tessera, ...resto } = last; last = resto; }
    return {
      seat, seats: s.n, phase: s.phase, gioco: s.options.gioco, obiettivo: s.options.punti,
      smazzata: s.smazzata, primo: s.primo, turn: s.turn,
      fila: s.fila.map((x) => ({ ...x })), estremi: estremi(s.fila),
      mano: seat == null ? [] : s.mani[seat].slice(),
      quante: s.mani.map((m) => m.length),
      mucchio: s.mucchio.length,
      pescabili: s.options.gioco === 'pesca' ? Math.max(0, s.mucchio.length - RISERVA) : 0,
      punti: s.punti.slice(),
      passi: s.passi.map((p) => p.slice()),
      apertura: s.phase === 'gioco' && !s.fila.length ? s.apertura : null,
      last: last ? { ...last } : null,
      esito: s.esito ? { ...s.esito, conti: s.esito.conti.slice() } : null,
      mani: scoperte ? s.mani.map((m) => m.slice()) : null,
    };
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const top = Math.max(...s.punti);
    const winners = s.punti.flatMap((x, p) => (x === top ? [p] : []));
    return { over: true, turn: null, result: { points: s.punti.slice(), winners, draw: winners.length > 1, motivo: s.esito.motivo, smazzate: s.smazzata, obiettivo: s.options.punti } };
  },
};
