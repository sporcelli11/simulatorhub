// Quiz delle feste · il tempo per rispondere. Il motore non ha un orologio e il tavolo non manda nessun istante: il
// conto alla rovescia è LOCALE a ogni schermo, come nei Mimi (games/mimi/orologio.js). Ogni telefono e ogni TV fa
// partire il suo quando disegna per la prima volta una domanda aperta, e lo tiene in sessionStorage, così un
// ricaricamento della pagina non lo fa ripartire.
// Allo scadere:
// - il telefono che ha la mossa «chiudi» (chi fa le mosse di servizio: il capotavola, o il primo collegato) la manda da
//   sé (tocca il pulsante nascosto [data-act="chiudi"][data-qz-auto]); riprova ogni ATTESA_MS se il tavolo non risponde;
// - sugli altri telefoni i pulsanti delle risposte si spengono (classe qz-scaduto sul tempo e sulla mano): una
//   risposta mandata dopo lo scadere il motore la prenderebbe ancora, finché la domanda non si chiude.
// Sotto POCO secondi il tempo diventa rosso e dà un solo impulso (Web Animations, fermo con «meno movimento»).
// LIMITI: gli schermi possono differire di qualche decimo; uno schermo che si collega a domanda già aperta conta da
// capo, quindi resta indietro: fa fede il telefono che chiude. Il motore non verifica il tempo.
// Fuori dal browser (le prove in node) non c'è orologio: tempoDi() dà il tempo intero.

/** Dopo lo scadere, ogni quanto il telefono che chiude riprova. */
export const ATTESA_MS = 3000;
/** Sotto questi secondi il tempo si accende (classe qz-poco). */
export const POCO = 5;
const CHIAVE = 'desco.quiz.domanda';
const nelBrowser = () => typeof document !== 'undefined';

let memoria = null;   // { k, fine } dell'ultima domanda vista (anche senza sessionStorage)
function leggi(){
  if (memoria) return memoria;
  try { memoria = JSON.parse(globalThis.sessionStorage?.getItem(CHIAVE) || 'null'); } catch { memoria = null; }
  return memoria;
}
function scrivi(x){
  memoria = x;
  try { globalThis.sessionStorage?.setItem(CHIAVE, JSON.stringify(x)); } catch { /* navigazione privata: resta in memoria */ }
}

/** Il nome di una domanda: tavolo, partita e numero della domanda (spareggio compreso). */
export const chiaveDomanda = (st) => `${st.table?.code}:${st.table?.played}:${st.table?.impronta || ''}:${st.view.q}`;

/** L'istante (ms) in cui la domanda aperta scade su questo schermo; null senza tempo, a domanda chiusa o fuori dal browser. */
export function fineDomanda(st, now = Date.now()){
  const v = st?.view;
  if (!nelBrowser() || !v?.tempo || v.phase !== 'domanda' || v.svela || st.table?.phase !== 'partita') return null;
  const k = chiaveDomanda(st), x = leggi();
  if (x?.k === k && Number.isFinite(x.fine)) return x.fine;
  const fine = now + v.tempo * 1000;
  scrivi({ k, fine });
  return fine;
}

/** I secondi che restano, per eccesso (20 … 1, poi 0). */
export const secondi = (fine, now) => Math.max(0, Math.ceil((fine - now) / 1000));

/** Quello che serve per disegnare il tempo: { fine, resta (secondi), scaduto }. */
export function tempoDi(st, now = Date.now()){
  const fine = fineDomanda(st, now);
  if (fine == null) return { fine: null, resta: st?.view?.tempo ?? 0, scaduto: false };
  return { fine, resta: secondi(fine, now), scaduto: now >= fine };
}

// ---------- l'impulso degli ultimi secondi ----------
/** Il movimento dell'impulso: il tempo si gonfia e torna, una volta (solo transform). */
export const IMPULSO = Object.freeze({ fotogrammi: [{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], ms: 600 });
const menoMovimento = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
let soglia = { k: '', stato: '' };
function impulso(el, k, s, now, fine){
  if (soglia.k !== k) soglia = { k, stato: '' };
  if (s > POCO){ soglia.stato = 'sopra'; return; }
  if (soglia.stato !== 'sopra' || now >= fine) return;
  soglia.stato = 'fatto';
  if (!menoMovimento()) el.animate?.(IMPULSO.fotogrammi, { duration: IMPULSO.ms, easing: 'cubic-bezier(.34, 1.4, .64, 1)' });
}

// ---------- il battito: aggiorna i numeri già disegnati e, allo scadere, chiude la domanda ----------
let mandato = { k: '', at: 0 };
/** Un battito. Si chiama da solo ogni 250 ms nel browser; nelle prove si chiama a mano con un documento finto. */
export function battito(doc = globalThis.document, now = Date.now()){
  const els = doc?.querySelectorAll?.('[data-qz-fine]') || [];
  for (const el of els){
    const fine = Number(el.dataset.qzFine);
    if (!Number.isFinite(fine)) continue;
    const s = secondi(fine, now);
    const n = el.querySelector('.qz-tempo-n');
    if (n && n.textContent !== String(s)) n.textContent = String(s);
    impulso(el, el.dataset.qzFine, s, now, fine);
    el.classList.toggle('qz-poco', s <= POCO);
    el.classList.toggle('qz-scaduto', now >= fine);
    if (now < fine) continue;
    for (const m of doc.querySelectorAll('.qz-mano')) m.classList.add('qz-scaduto');
    for (const b of doc.querySelectorAll('.qz-mano button.qz-btn')) b.disabled = true;
    const b = doc.querySelector('[data-act="chiudi"][data-qz-auto]');
    const k = el.dataset.qzFine;
    if (b && (mandato.k !== k || now - mandato.at >= ATTESA_MS)){ mandato = { k, at: now }; b.click(); }
  }
}
// (unref: nelle prove con un documento finto il battito non tiene sveglio node)
if (nelBrowser() && typeof setInterval === 'function') setInterval(battito, 250)?.unref?.();
