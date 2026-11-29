// Nucleo dei giochi · numeri casuali con seme (MS-P3-01). Mai Math.random nella simulazione: con lo stesso seme una
// partita si rigioca uguale (replay, prove, impronte). mulberry32: veloce, 32 bit, sufficiente per un gioco.

export function createRng(seed = 1){
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0)/4294967296;
  };
  return {
    next,
    /** [lo, hi) */
    range: (lo, hi) => lo + (hi - lo)*next(),
    /** intero in [lo, hi] */
    int: (lo, hi) => lo + Math.floor((hi - lo + 1)*next()),
    pick: list => list[Math.floor(next()*list.length)],
    /** normale (Box-Muller) con media e deviazione */
    normal: (mean = 0, sd = 1) => mean + sd*Math.sqrt(-2*Math.log(next() || 1e-12))*Math.cos(2*Math.PI*next()),
    /** stato per salvare e riprendere esattamente da qui */
    get state(){ return a; },
    set state(v){ a = v >>> 0; },
  };
}

/** Seme da un testo (es. id della partita): FNV-1a a 32 bit. */
export function seedFrom(text){
  let h = 0x811c9dc5;
  for (const ch of String(text)){ h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
