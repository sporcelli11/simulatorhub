// Ti avvisa quando tocca a te (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 25; P24, P11).
// Sul telefono seduto in partita:
//   - quando il turno passa a te, una vibrazione breve: una volta sola, sul passaggio, mai a ogni disegno e mai sul
//     primo stato dopo il collegamento (chi apre o ricarica la pagina la sta già guardando). Niente vibrazione con
//     «Silenzioso» (menu «⋯», store.js) o dove il browser non la sa fare (Safari su iPhone non ha navigator.vibrate:
//     DA VERIFICARE SU IPHONE). Il browser vibra solo con la pagina in vista;
//   - il titolo della pagina «Tocca a te · Tavolata» finché tocca a te, anche con la pagina nascosta (si legge nella
//     scheda del browser mentre guardi altro); quando hai giocato torna «Tavolata».
// Tocca a te vuol dire: hai almeno una mossa valida. Le mosse valide le manda il tavolo (l'interfaccia non applica
// regole): nelle fasi senza turno (le puntate, l'asta) tocca a tutti quelli che possono muovere.
// main.js chiama mostra() a ogni stato disegnato (step(), anche i fotogrammi delle scene: la vibrazione arriva con il
// nastro «Tocca a te», non prima) e azzera() a ogni cambio di pagina.

export const TITOLO = 'Tavolata';
export const TITOLO_TURNO = 'Tocca a te · Tavolata';
/** Millisecondi della vibrazione: breve, più lunga dei 15 ms del tocco su una carta (main.js), così si distingue. */
export const VIBRAZIONE = 120;

/** Tocca a chi guarda questo stato? Telefono seduto, partita in corso, almeno una mossa valida. */
export const toccaAMe = (st) => !!(st?.me && st.me.seat != null && st.table?.phase === 'partita' && st.legal?.length > 0);

/**
 * L'avviso del turno di una pagina. doc e nav si passano nelle prove; silenzioso() dice se la vibrazione è spenta.
 * → { mostra(st, { telefono }), azzera() }
 */
export function avvisoTurno({ doc = globalThis.document, nav = globalThis.navigator, silenzioso = () => false } = {}){
  let prima = null;   // toccava a me nell'ultimo stato mostrato? null: nessuno stato da questo collegamento
  const titolo = (t) => { if (doc && doc.title !== t) doc.title = t; };
  return {
    /** Uno stato disegnato. telefono: la pagina è quella del telefono (la TV non ha un turno). true se ha vibrato. */
    mostra(st, { telefono = true } = {}){
      const ora = telefono && toccaAMe(st);
      const passa = prima === false && ora;
      prima = ora;
      titolo(ora ? TITOLO_TURNO : TITOLO);
      if (!passa || silenzioso() || typeof nav?.vibrate !== 'function') return false;
      try { return nav.vibrate(VIBRAZIONE) !== false; } catch { return false; }
    },
    /** Pagina nuova (un altro tavolo, il menu, la TV): si riparte senza avviso e con il titolo di sempre. */
    azzera(){ prima = null; titolo(TITOLO); },
  };
}
