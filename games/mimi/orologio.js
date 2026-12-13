// Mimi · il tempo del turno. Il motore non ha un orologio e il tavolo non manda nessun istante (services/table,
// stateFor): il conto alla rovescia è LOCALE a ogni schermo. Ogni telefono e ogni TV fa partire il suo quando disegna
// per la prima volta il turno in fase «mima» (cioè appena arriva lo stato dopo il «Via» del mimo) e lo tiene in
// sessionStorage, così un ricaricamento della pagina non lo fa ripartire.
// Allo scadere il telefono del mimo manda la mossa «tempo» (tocca da sé il pulsante nascosto [data-act="tempo"], che
// passa dalla strada di tutte le mosse in main.js). Se il telefono del mimo è sparito, dopo ATTESA_MS il capotavola
// vede «Chiudi il turno» (mossa di servizio «avanti»). Quando il tempo passa sotto i 10 secondi diventa rosso e dà un
// solo impulso (IMPULSO, con le Web Animations: nessuna animazione nel CSS, nessun battito continuo; ferma con «meno
// movimento»).
// LIMITI: gli schermi possono differire di qualche decimo (il ritardo della rete); uno schermo che si collega a turno
// già partito conta da capo, quindi resta indietro: fa fede il telefono del mimo. Il motore non verifica il tempo.
// Fuori dal browser (le prove in node) non c'è orologio: resta() dà il tempo intero.

/** Dopo lo scadere, quanto si aspetta il telefono del mimo prima di offrire «Chiudi il turno» al capotavola. */
export const ATTESA_MS = 3000;
/** Sotto questi secondi il tempo si accende (classe mm-poco). */
export const POCO = 10;
const CHIAVE = 'desco.mimi.turno';
const nelBrowser = () => typeof document !== 'undefined';

let memoria = null;   // { k, fine } dell'ultimo turno visto (anche senza sessionStorage)
function leggi(){
  if (memoria) return memoria;
  try { memoria = JSON.parse(globalThis.sessionStorage?.getItem(CHIAVE) || 'null'); } catch { memoria = null; }
  return memoria;
}
function scrivi(x){
  memoria = x;
  try { globalThis.sessionStorage?.setItem(CHIAVE, JSON.stringify(x)); } catch { /* navigazione privata: resta in memoria */ }
}

/** Il nome di un turno: tavolo, partita e numero del turno. */
export const chiaveTurno = (st) => `${st.table.code}:${st.table.played}:${st.table.impronta || ''}:${st.view.turno}`;

/** L'istante (ms) in cui il turno in corso scade su questo schermo; null se nessuno sta mimando o non c'è orologio. */
export function fineTurno(st, now = Date.now()){
  if (!nelBrowser() || st?.view?.phase !== 'mima' || st.table?.phase !== 'partita') return null;
  const k = chiaveTurno(st), x = leggi();
  if (x?.k === k && Number.isFinite(x.fine)) return x.fine;
  const fine = now + st.view.tempo * 1000;
  scrivi({ k, fine });
  return fine;
}

/** I secondi che restano, per eccesso (60 … 1, poi 0). */
export const secondi = (fine, now) => Math.max(0, Math.ceil((fine - now) / 1000));
/** «1:05», «0:45». */
export const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Quello che serve per disegnare il tempo di uno stato: { fine, resta (secondi), scaduto, tardi }. */
export function tempoDi(st, now = Date.now()){
  const fine = fineTurno(st, now);
  if (fine == null) return { fine: null, resta: st?.view?.tempo ?? 0, scaduto: false, tardi: false };
  return { fine, resta: secondi(fine, now), scaduto: now >= fine, tardi: now >= fine + ATTESA_MS };
}

// ---------- l'impulso degli ultimi 10 secondi ----------
/** Il movimento dell'impulso: il tempo si gonfia e torna, una volta (solo transform, 13 §3). */
export const IMPULSO = Object.freeze({ fotogrammi: [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], ms: 600 });
const menoMovimento = () => { try { return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
// il turno (data-mm-fine) di cui questo schermo ha visto il tempo sopra i 10 secondi, e se l'impulso è già partito:
// l'impulso parte una volta sola, quando il tempo passa sotto i 10 secondi davanti agli occhi (non a una pagina
// riaperta a turno quasi finito, non a ogni ridisegno)
let soglia = { k: '', stato: '' };
function impulso(el, k, s, now, fine){
  if (soglia.k !== k) soglia = { k, stato: '' };
  if (s > POCO){ soglia.stato = 'sopra'; return; }
  if (soglia.stato !== 'sopra' || now >= fine) return;
  soglia.stato = 'fatto';
  if (!menoMovimento()) el.animate?.(IMPULSO.fotogrammi, { duration: IMPULSO.ms, easing: 'cubic-bezier(.34, 1.4, .64, 1)' });
}

// ---------- il battito: aggiorna i numeri già disegnati e, allo scadere, manda «tempo» ----------
let mandato = { k: '', at: 0 };
/** Un battito. Si chiama da solo ogni 250 ms nel browser; nelle prove si chiama a mano con un documento finto. */
export function battito(doc = globalThis.document, now = Date.now()){
  const els = doc?.querySelectorAll?.('[data-mm-fine]') || [];
  for (const el of els){
    const fine = Number(el.dataset.mmFine);
    if (!Number.isFinite(fine)) continue;
    const s = secondi(fine, now);
    const n = el.querySelector('.mm-tempo-n');
    if (n && n.textContent !== mmss(s)) n.textContent = mmss(s);
    impulso(el, el.dataset.mmFine, s, now, fine);
    el.classList.toggle('mm-poco', s <= POCO);
    el.classList.toggle('mm-scaduto', now >= fine);
    if (now < fine) continue;
    // il telefono del mimo chiude il turno (una volta; riprova ogni 3 secondi se il tavolo non ha risposto)
    const b = doc.querySelector('[data-act="tempo"]');
    const k = el.dataset.mmFine;
    if (b && (mandato.k !== k || now - mandato.at >= ATTESA_MS)){ mandato = { k, at: now }; try { globalThis.navigator?.vibrate?.(300); } catch { /* niente */ } b.click(); }
    if (now >= fine + ATTESA_MS) for (const d of doc.querySelectorAll('[data-mm-dopo][hidden]')) d.hidden = false;
  }
}
// (unref: nelle prove con un documento finto il battito non tiene sveglio node)
if (nelBrowser() && typeof setInterval === 'function') setInterval(battito, 250)?.unref?.();
