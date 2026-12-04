// Punti d'arrivo dei gesti sulle carte (docs/gaming-hub/redesign/10-gesti-sulle-carte.md §3-§4), per i giochi: le
// chiavi data-drop che table() e hand() disegnano e che bersagli() e lascia() usano. Niente regole: tutto si ricava
// dalle mosse che il tavolo ha già dichiarato valide in st.legal. Il livello dei gesti è apps/hub/src/gesti.js.

/** Il tavolo: il lancio verso l'alto vale come lasciare la carta qui (gesti.js). */
export const TAVOLO = 'tavolo';

/** La chiave di una carta in tavola. */
export const inTavola = (carta) => `t:${carta}`;

/** L'attributo del punto d'arrivo «tavolo», per la radice del tavolo del gioco. */
export const DROP_TAVOLO = `data-drop="${TAVOLO}"`;

/** La carta alzata da una scelta: la carta stessa (stringa) oppure { carta, … } quando la scelta aspetta ancora un tocco. */
export const cartaScelta = (sel) => (typeof sel === 'string' ? sel : sel && typeof sel.carta === 'string' ? sel.carta : null);

/** La mossa unica fra quelle date, oppure null. */
export const unica = (mosse) => (mosse.length === 1 ? mosse[0] : null);
