// Rete · orologio telefono → schermo (docs/MULTISPORT_ARCHITECTURE.md §5.3). Stile NTP: lo schermo manda ping con il
// suo tempo a, il telefono risponde con il suo tempo b, lo schermo riceve al tempo c. Tra gli ultimi `window` scambi
// vale quello con il giro (RTT) più corto: è quello con meno attesa nelle code. Modulo puro.

export function createClock({ window = 12 } = {}){
  let samples = [];
  return {
    /** a: invio (schermo), b: tempo del telefono, c: ricezione (schermo). Scarta i campioni impossibili. */
    add({ a, b, c }){
      if (![a, b, c].every(Number.isFinite) || c < a) return false;
      samples = [...samples, { rtt: c - a, offset: b - (a + c)/2 }].slice(-window);
      return true;
    },
    /** differenza telefono − schermo (ms) dal campione migliore, o null */
    get offset(){ return best()?.offset ?? null; },
    get rtt(){ return best()?.rtt ?? null; },
    /** istante del telefono → istante dello schermo */
    toLocal(phoneT){ const b = best(); return b ? phoneT - b.offset : null; },
    stats(){
      if (!samples.length) return null;
      const r = samples.map(s => s.rtt).sort((x, y) => x - y);
      const q = p => r[Math.min(r.length - 1, Math.floor(p*(r.length - 1) + .5))];
      return { n: r.length, min: r[0], p50: q(.5), p90: q(.9), max: r[r.length - 1] };
    },
    reset(){ samples = []; },
  };
  function best(){ return samples.reduce((m, s) => (!m || s.rtt < m.rtt ? s : m), null); }
}
