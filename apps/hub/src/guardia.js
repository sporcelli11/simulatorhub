// Guardia del tavolo (appunti di Sergio dell'11/12/2026, punto 9): chi è seduto in una partita e passa a un'altra
// schermata di Desco (l'inizio, i giochi, le regole) resta collegato al tavolo. Una striscia in basso dice che la
// partita è in corso e, quando tocca a lui, «Tocca a te» con «Torna al tavolo»: il titolo della pagina cambia e il
// telefono vibra una volta, come al tavolo (turno.js). La guardia non disegna la partita e non manda mosse: ascolta.
// Finisce quando si torna al tavolo, quando la partita finisce o il posto non c'è più, e quando si chiude la pagina
// (dopo una ricarica sulla pagina d'inizio resta il chip «Torna al tavolo» di sempre, senza striscia).
import { TITOLO, TITOLO_TURNO, VIBRAZIONE, puoVibrare } from './turno.js';

/** Le parole della striscia: lo stato (una riga) e il pulsante. */
export const STRISCIA_TURNO = 'Tocca a te';
export const STRISCIA_ATTESA = 'Partita in corso';
export const STRISCIA_TORNA = 'Torna al tavolo';

/** La striscia: un link al tavolo, con lo stato a sinistra e «Torna al tavolo» a destra. */
export const strisciaTavoloHTML = (code, tocca) => `<a class="torna-tavolo${tocca ? ' tocca' : ''}" id="torna-tavolo" href="#/t/${code}" role="status"><span class="torna-stato">${tocca ? STRISCIA_TURNO : STRISCIA_ATTESA}</span><span class="torna-vai">${STRISCIA_TORNA}</span></a>`;

/** Serve ancora la guardia? Solo con un posto in una partita in corso. */
export const daGuardare = (st) => !!(st?.me && st.me.seat != null && st.table?.phase === 'partita');

/**
 * connetti({ code, onState, onLink }) → { close() }: il collegamento al tavolo (main.js passa connectTable);
 * tocca(st): tocca a chi guarda? (main.js lo chiede all'interfaccia del gioco, come il nastro «Tocca a te»);
 * silenzioso(): la vibrazione è spenta. suStato(st): ogni stato della partita
 * (ancora-qui.js). doc e nav si passano nelle prove.
 * → { apri(code), chiudi(), codice(), stato(), manda(msg) }
 */
export function creaGuardia({ connetti, tocca, silenzioso = () => false, doc = globalThis.document, nav = globalThis.navigator, vibra = puoVibrare, suStato = () => {} } = {}){
  let conn = null, code = null, mio = null, ultimo = null;
  const togli = () => { doc?.getElementById('torna-tavolo')?.remove(); };
  function disegna(si){
    togli();
    doc?.body?.insertAdjacentHTML('beforeend', strisciaTavoloHTML(code, si));
    if (doc) doc.title = si ? TITOLO_TURNO : TITOLO;
  }
  function chiudi(){
    if (!code) return;
    conn?.close(); conn = null; code = null; mio = null; ultimo = null;
    togli(); suStato(null);
    if (doc) doc.title = TITOLO;
  }
  function stato(st){
    if (!code) return;
    if (!daGuardare(st)) return chiudi();
    ultimo = st; suStato(st);
    let si = false;
    try { si = !!tocca(st); } catch { si = false; }
    // vibra solo sul passaggio del turno, mai sul primo stato (chi ha appena cambiato schermata sa già a chi tocca)
    if (si && mio === false && !silenzioso() && vibra(nav)) try { nav.vibrate(VIBRAZIONE); } catch { /* niente */ }
    if (si !== mio){ mio = si; disegna(si); }
  }
  return {
    apri(c){ chiudi(); code = c; mio = null; conn = connetti({ code: c, onState: stato, onLink: (s) => { if (s === 'assente') chiudi(); } }); },
    chiudi,
    codice: () => code,
    manda: (msg) => conn?.send(msg),
    /** L'ultimo stato della partita che si sta guardando, o null. */
    stato: () => ultimo,
  };
}
