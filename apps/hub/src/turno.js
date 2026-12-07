// Ti avvisa quando tocca a te (docs/gaming-hub/concorrenza/01-voce-degli-utenti.md §6.1, voce 25; P24, P11).
// Sul telefono seduto in partita:
//   - quando il turno passa a te, una vibrazione breve: una volta sola, sul passaggio, mai a ogni disegno e mai sul
//     primo stato dopo il collegamento (chi apre o ricarica la pagina la sta già guardando). Niente vibrazione con
//     «Silenzioso» (menu «⋯», store.js), dove il telefono non la sa fare (puoVibrare) e quando gli altri posti sono
//     tutti del computer: lì non aspetti nessuno, il computer gioca dopo un secondo. Il browser vibra solo con la
//     pagina in vista;
//   - il titolo della pagina «Tocca a te · Tavolata» finché tocca a te: si legge nella scheda del browser mentre guardi
//     altro. Quando hai giocato, o il tavolo non c'è più, torna «Tavolata».
// Tocca a te vuol dire: il nastro «Tocca a te» è sulla tua mano (la classe .tocca di momento(), frasi.js). Lo decide
// l'interfaccia di ogni gioco con le mosse valide che manda il tavolo; avere una mossa valida non basta (nel Mercante
// in rete chi ha carte può sempre venderle, ma il turno è del mercante). L'interfaccia non applica regole: legge.
// main.js chiama mostra() dopo ogni stato disegnato (dalla coda di coda.js, anche i fotogrammi delle scene: la
// vibrazione arriva con il nastro, non prima), azzera() a ogni cambio di pagina e quando il tavolo non c'è più (404).
// Il titolo cambia anche con la pagina nascosta: la coda non guarda document.hidden (prova: tools/e2e/hub-tavolo.mjs).

export const TITOLO = 'Tavolata';
export const TITOLO_TURNO = 'Tocca a te · Tavolata';
/** Millisecondi della vibrazione: breve, più lunga dei 15 ms del tocco su una carta (main.js), così si distingue. */
export const VIBRAZIONE = 120;
/** Il nastro «Tocca a te» nella mano del telefono, dopo il disegno (partita.js mette ui.hand() in .tel-mano). */
export const NASTRO = '.tel-mano .momento.tocca';

/** Il telefono sa vibrare? Serve navigator.vibrate (Safari su iPhone non ce l'ha: DA VERIFICARE SU IPHONE) e un
 *  puntatore grosso, il dito: Chrome sul computer ha navigator.vibrate, ma il computer non vibra. */
export function puoVibrare(nav = globalThis.navigator, media = globalThis.matchMedia){
  if (typeof nav?.vibrate !== 'function' || typeof media !== 'function') return false;
  try { return !!media('(pointer: coarse)')?.matches; } catch { return false; }
}

/** Tocca a chi guarda questo stato? Telefono seduto, partita in corso, il nastro «Tocca a te» sulla sua mano. */
export const toccaAMe = (st, nastro) => !!(nastro && st?.me && st.me.seat != null && st.table?.phase === 'partita');

/** Gli altri posti della partita sono tutti del computer (o non ce ne sono): nessuno da aspettare. */
export const soloComputer = (st) => (st?.table?.members || []).every((m) => m.id === st.me?.id || m.seat == null || !!m.bot);

/**
 * L'avviso del turno di una pagina. doc, nav e media (matchMedia) si passano nelle prove; silenzioso() dice se la
 * vibrazione è spenta. → { mostra(st, { telefono, nastro }), azzera(), giocata(si) }
 */
export function avvisoTurno({ doc = globalThis.document, nav = globalThis.navigator, media = globalThis.matchMedia, silenzioso = () => false, suono = () => {} } = {}){
  let prima = null;   // toccava a me nell'ultimo stato mostrato? null: nessuno stato da questo collegamento
  let inVolo = false;    // la tua carta è partita dalla mano e aspetta il secondo di «Annulla» o la risposta del tavolo
  const titolo = (t) => { if (doc && doc.title !== t) doc.title = t; };
  return {
    /** Uno stato disegnato. telefono: la pagina è quella del telefono (la TV non ha un turno); nastro: il disegno ha
     *  il nastro «Tocca a te» (NASTRO). true se ha vibrato. */
    mostra(st, { telefono = true, nastro = false } = {}){
      const ora = telefono && toccaAMe(st, nastro);
      const passa = prima === false && ora;
      prima = ora; inVolo = false;
      titolo(ora ? TITOLO_TURNO : TITOLO);
      if (passa && !soloComputer(st)) { try { suono(); } catch { /* il suono è un di più */ } }   // la nota di «tocca a te» (suoni.js), se è accesa
      // prima di un tocco sulla pagina il browser non vibra e scrive un errore nella console (Chrome, «Blocked call to
      // navigator.vibrate»): si chiede solo dopo il primo tocco (navigator.userActivation, dove c'è)
      if (!passa || silenzioso() || soloComputer(st) || !puoVibrare(nav, media) || nav.userActivation?.hasBeenActive === false) return false;
      try { return nav.vibrate(VIBRAZIONE) !== false; } catch { return false; }
    },
    /** Pagina nuova (un altro tavolo, il menu, la TV) o tavolo sparito: si riparte senza avviso e con il titolo di
     *  sempre. */
    azzera(){ prima = null; inVolo = false; titolo(TITOLO); },
    /** La carta giocata aspetta il secondo di «Annulla» (main.js, inviaMossa): per te hai già giocato, il titolo torna
     *  «Tavolata» subito, non quando arriva lo stato dopo (prima diceva «Tocca a te» per tutto il secondo e durante la
     *  presa). si = false (hai toccato «Annulla», il tavolo ha rifiutato la mossa): di nuovo come nell'ultimo stato. Il
     *  turno ricordato non cambia, quindi niente vibrazione in più. Il prossimo stato mostrato riparte da sé. */
    giocata(si = true){ inVolo = !!si; titolo(prima && !inVolo ? TITOLO_TURNO : TITOLO); },
  };
}
