// Il tempo di un gioco, tenuto dal tavolo (22/12/2026: Quiz, Mimi, Nomi, cose, città). Il server decide quando il tempo è
// finito (rules.automatica con fisso: true, services/table/src/table.js) e manda a tutti quanto resta:
// st.table.orologio = { restano, ms, chiave }. Qui ogni schermo lo trasforma nel proprio istante di fine e fa scendere il
// numero. Nessuno schermo manda niente allo scadere: un telefono bloccato non ferma più il gioco, e chi si collega a
// metà vede il tempo giusto. Differenza tra due schermi: il solo ritardo della rete.
//
// Nel disegno del gioco:   <div data-orologio="${t.fine}" data-poco="5" role="timer">…<span data-orologio-n>${t.resta}</span></div>
// Il battito (ogni 250 ms) riscrive il numero, mette la classe `poco` negli ultimi secondi (con un solo impulso) e
// `scaduto` alla fine. data-formato="mmss" per «1:05». Fuori dal browser (prove in node) non c'è battito.

/** I secondi che restano, per eccesso (20 … 1, poi 0). */
export const secondi = (fine, now) => Math.max(0, Math.ceil((fine - now) / 1000));
/** «1:05», «0:45». */
export const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Segna sullo stato appena arrivato l'istante di fine su questo schermo. Si chiama all'arrivo (main.js): uno stato che
 *  aspetta in coda mentre si vede la mossa di prima non regala secondi. */
export function segnaArrivo(st, now = Date.now()){
  const o = st?.table?.orologio;
  if (o && o.fine == null) o.fine = now + o.restano;
  return st;
}

/** Quello che serve per disegnare il tempo: { fine, resta (secondi), ms, chiave, scaduto } o null se non c'è un tempo. */
export function tempoTavolo(st, now = Date.now()){
  const o = st?.table?.orologio;
  if (!o) return null;
  segnaArrivo(st, now);
  // la pausa della mossa di prima sta dentro l'attesa del tavolo: non si mostra mai più del tempo intero
  const resta = Math.min(secondi(o.fine, now), Math.ceil(o.ms / 1000));
  return { fine: o.fine, resta, ms: o.ms, chiave: o.chiave ?? null, scaduto: now >= o.fine };
}

/** L'impulso degli ultimi secondi: il numero si gonfia e torna, una volta (solo transform). */
export const IMPULSO = Object.freeze({ fotogrammi: [{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], ms: 600 });
const menoMovimento = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const dato = new Set();   // le scadenze che hanno già avuto il loro impulso

/** Un battito: si chiama da solo ogni 250 ms nel browser, a mano nelle prove con un documento finto. */
export function battito(doc = globalThis.document, now = Date.now()){
  for (const el of doc?.querySelectorAll?.('[data-orologio]') || []){
    const fine = Number(el.dataset.orologio);
    if (!Number.isFinite(fine) || !fine) continue;
    const s = secondi(fine, now), poco = Number(el.dataset.poco) || 0;
    const n = el.querySelector('[data-orologio-n]'), t = el.dataset.formato === 'mmss' ? mmss(s) : String(s);
    if (n && n.textContent !== t) n.textContent = t;
    const chiave = `${el.dataset.k || ''}:${fine}`;
    if (s <= poco && s > 0 && !dato.has(chiave)){
      if (dato.size > 200) dato.clear();
      dato.add(chiave);
      if (!menoMovimento()) el.animate?.(IMPULSO.fotogrammi, { duration: IMPULSO.ms, easing: 'cubic-bezier(.34, 1.4, .64, 1)' });
    }
    el.classList.toggle('poco', s <= poco);
    el.classList.toggle('scaduto', now >= fine);
  }
}
if (typeof document !== 'undefined' && typeof setInterval === 'function') setInterval(battito, 250)?.unref?.();
