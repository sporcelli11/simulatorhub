// Motore · numeri casuali riproducibili. Ogni partita nasce da un seme (32 caratteri esadecimali, generato con il
// generatore sicuro del sistema): con lo stesso seme e le stesse mosse la partita si ripete identica, quindi la
// distribuzione delle carte è verificabile a posteriori. Il generatore è sfc32 (pubblico dominio), più che
// sufficiente per mescolare; l'imprevedibilità viene dal seme, che resta su chi detiene lo stato (server o host) per
// tutta la partita. Al tavolo il seme nasce dal numero di partenza e dai numeri dei telefoni (mazzo sigillato,
// sigillo.js) e a partita finita va a tutti, con le mosse, per ricontrollarla.

/** Seme nuovo dal generatore sicuro (browser, Node, Workers). */
export function newSeed(){
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export function isSeed(s){ return typeof s === 'string' && /^[0-9a-f]{32}$/.test(s); }

/** Generatore dal seme. state() restituisce lo stato interno (serializzabile) per i giochi che tirano dadi a metà. */
export function createRng(seed, saved){
  if (!isSeed(seed)) throw new TypeError('seme non valido');
  let [a, b, c, d] = saved || [0, 8, 16, 24].map((i) => parseInt(seed.slice(i, i + 8), 16) | 0);
  const next = () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  if (!saved) for (let i = 0; i < 16; i++) next();
  return {
    next,
    /** Intero uniforme in [0, n). */
    int(n){ return Math.floor(next() * n); },
    state(){ return [a, b, c, d]; },
  };
}

/** Mescolata di Fisher–Yates: restituisce una copia. */
export function shuffle(list, rng){
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--){
    const j = rng.int(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
