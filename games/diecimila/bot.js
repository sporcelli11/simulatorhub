// Diecimila · il computer al tavolo. Usa solo la vista del suo posto (tutta pubblica) e sceglie tra le mosse valide.
// - facile: mette da parte il minimo (meno dadi, meno punti) e, quando può, si ferma presto e un po' a caso.
// - normale: mette da parte tutto ciò che fa punti e si ferma quando i punti del turno passano una soglia che dipende
//   da quanti dadi lancerebbe (300 con 1 o 2, 400 con 3, 600 con 4, 1000 con 5 o 6).
// - bravo: fa i conti. Per ogni «punti del turno, dadi da lanciare» calcola una volta quanti punti rende in media
//   rilanciare giocando al meglio (tutte le uscite dei dadi, dal turno più ricco al più povero), e sceglie che cosa
//   tenere e quando fermarsi su quel conto: così tiene un solo 1 quando rilanciare più dadi rende di più. Se è indietro
//   e qualcuno è vicino al traguardo, un turno piccolo non gli basta: toglie 300 punti a ciò che segnerebbe e così rischia di più.
// Tutti: si fermano se con i punti del turno arrivano al traguardo; nell'ultimo giro non si fermano sotto il primo.
import { insiemi, DADI } from './rules.js';

const SOGLIE = [0, 300, 300, 400, 600, 1000, 1000];
const PASSO = 50;

/** Per ogni numero di dadi (1-6): le uscite distinte con il loro peso e, per ogni quanti dadi si tengono, il meglio. */
const USCITE = new Map();
function uscite(n, options){
  const chiave = `${options?.combinazioni === 'ricche' ? 'r' : 'b'}${n}`;
  if (USCITE.has(chiave)) return USCITE.get(chiave);
  const fatt = [1, 1, 2, 6, 24, 120, 720], out = [];
  const giro = (da, acc) => {
    if (acc.length === n){
      const conta = {};
      for (const d of acc) conta[d] = (conta[d] || 0) + 1;
      const peso = Object.values(conta).reduce((p, c) => p / fatt[c], fatt[n]) / 6 ** n;
      const meglio = Array(n + 1).fill(0);
      for (const x of insiemi(acc, options)) meglio[x.dadi.length] = Math.max(meglio[x.dadi.length], x.punti);
      const tenute = [];
      meglio.forEach((p, k) => { if (p) tenute.push([k, p]); });
      out.push({ peso, tenute });
      return;
    }
    for (let d = da; d <= 6; d++) giro(d, [...acc, d]);
  };
  giro(1, []);
  USCITE.set(chiave, out);
  return out;
}

/**
 * Il conto del «bravo». minimo: sotto questi punti del turno fermarsi non vale niente (la soglia d'entrata, o i punti
 * che mancano per passare il primo nell'ultimo giro); tara: punti tolti a ciò che si segna (0; di più se deve rischiare: i turni piccoli non gli servono).
 * → { vale(t, n), rilancio(t, n), fermo(t) }: il valore di avere t punti e n dadi da lanciare dopo aver tenuto.
 */
const CONTI = new Map();
function conto(options, minimo, tara){
  const ricco = options?.combinazioni === 'ricche';
  const chiave = `${ricco ? 'r' : 'b'}|${minimo}|${tara}`;
  if (CONTI.has(chiave)) return CONTI.get(chiave);
  if (CONTI.size > 300) CONTI.clear();
  const tetto = Math.ceil(Math.max(5000, minimo + 3000) / PASSO);
  const fermo = (t) => (t >= minimo ? Math.max(0, t - tara) : 0);
  const W = [], R = [];
  const vale = (ti, n) => (ti >= tetto ? fermo(ti * PASSO) : W[ti][n]);
  for (let ti = tetto - 1; ti >= 0; ti--){
    W[ti] = Array(DADI + 1).fill(0); R[ti] = Array(DADI + 1).fill(0);
    for (let n = 1; n <= DADI; n++){
      let ev = 0;
      for (const u of uscite(n, options)){
        let m = 0;
        for (const [k, p] of u.tenute) m = Math.max(m, vale(ti + p / PASSO, n - k || DADI));
        ev += u.peso * m;
      }
      R[ti][n] = ev;
      W[ti][n] = Math.max(fermo(ti * PASSO), ev);
    }
  }
  const idx = (t) => Math.round(t / PASSO);
  const c = {
    fermo,
    vale: (t, n) => vale(idx(t), n),
    rilancio: (t, n) => (idx(t) >= tetto ? 0 : R[idx(t)][n]),
  };
  CONTI.set(chiave, c);
  return c;
}

/** Sceglie una mossa. rnd: funzione che dà un numero in [0, 1) (per le prove si passa un generatore fisso). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1) return legal[0];
  const io = view.seat ?? view.turn;
  const miei = view.punti[io], primo = Math.max(...view.punti);
  const lancia = legal.find((a) => a.type === 'lancia'), fermati = legal.find((a) => a.type === 'fermati');
  // nell'ultimo giro fermarsi sotto il primo non serve a niente
  const perPassare = view.ultimoGiro && miei < primo ? primo - miei + PASSO : 0;

  if (legal[0].type === 'tieni'){
    const punti = (a) => view.mosse.find((m) => m.dadi.join() === a.dadi.join())?.punti ?? 0;
    const ordinate = legal.slice().sort((a, b) => punti(b) - punti(a) || a.dadi.length - b.dadi.length);
    if (level === 'facile') return legal.slice().sort((a, b) => a.dadi.length - b.dadi.length || punti(a) - punti(b))[0];
    if (level !== 'bravo') return ordinate[0];
    const c = conto(view.options, minimoDi(view, perPassare), taraDi(view, io));
    const n = view.lancio.length;
    let best = ordinate[0], bestV = -1;
    for (const a of ordinate){
      const t = view.puntiTurno + punti(a);
      // chi arriva al traguardo con questi dadi li prende e basta
      const v = miei + t >= view.traguardo && !perPassare && t >= view.servono ? 1e9 + t : c.vale(t, n - a.dadi.length || DADI);
      if (v > bestV + 1e-9){ best = a; bestV = v; }
    }
    return best;
  }

  if (!fermati) return lancia;
  const t = view.puntiTurno, n = view.daLanciare;
  if (perPassare && t < perPassare) return lancia;
  if (miei + t >= view.traguardo) return fermati;
  if (level === 'facile') return t >= 300 || rnd() < 0.6 ? fermati : lancia;
  if (level !== 'bravo') return t >= SOGLIE[n] ? fermati : lancia;
  const c = conto(view.options, minimoDi(view, perPassare), taraDi(view, io));
  return c.rilancio(t, n) > c.fermo(t) ? lancia : fermati;
}

const minimoDi = (view, perPassare) => Math.max(view.servono || 0, perPassare);

/** Indietro di tanto mentre un altro è vicino al traguardo: un punto segnato vale meno, si rilancia di più. */
function taraDi(view, io){
  const miei = view.punti[io], altri = Math.max(...view.punti.filter((_, p) => p !== io));
  const vicino = altri >= view.traguardo * 0.8, indietro = altri - miei >= view.traguardo * 0.2;
  return vicino && indietro ? 300 : 0;
}
