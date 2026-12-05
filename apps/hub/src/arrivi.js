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

// ---- prese (Scopa, Scopone): mosse { card, take } di una carta ----
// La carta va sulla carta in tavola da prendere (t:…). Se quella carta sta in una presa sola, si prende quella; se sta
// in più prese, la carta resta alzata con la scelta { carta, su } e sopra la mano compaiono i gruppi possibili (g:i,
// i = l'indice della presa fra le mosse della carta), che si toccano (o ci si porta sopra la carta). Una carta che non
// prende niente va sul tavolo (o si lancia in alto). 10 §4.

/** La chiave del gruppo i fra le prese di una carta. */
export const inGruppo = (i) => `g:${i}`;

/** I punti d'arrivo delle mosse di una carta: le carte da prendere, il tavolo se si posa, i gruppi (accesi solo se disegnati). */
export function bersagliPresa(mosse){
  const carte = new Set(mosse.flatMap((m) => m.take.map(inTavola)));
  const posa = mosse.some((m) => !m.take.length) ? [TAVOLO] : [];
  return [...carte, ...posa, ...mosse.flatMap((m, i) => (m.take.length ? [inGruppo(i)] : []))];
}

/** La carta lasciata (o toccato il punto d'arrivo): { action, sel: null }; { sel: { carta, su } } se la carta in tavola
 *  sta in più prese (si sceglie il gruppo); null altrove (torna in mano). */
export function lasciaPresa(mosse, carta, chiave){
  const k = String(chiave);
  let scelte = [];
  if (k === TAVOLO) scelte = mosse.filter((m) => !m.take.length);
  else if (/^g:\d+$/.test(k)){ const m = mosse[Number(k.slice(2))]; scelte = m?.take.length ? [m] : []; }
  else if (k.startsWith('t:')){
    const su = k.slice(2);
    scelte = mosse.filter((m) => m.take.includes(su));
    if (scelte.length > 1) return { sel: { carta, su } };
  }
  return scelte.length === 1 ? { action: scelte[0], sel: null } : null;
}

/** I gruppi da mostrare per la scelta sel ({ carta, su }): [presa, indice] delle prese della carta che contengono su. */
export const gruppiPresa = (mosse, sel) => (sel && typeof sel === 'object' && sel.su != null
  ? mosse.map((m, i) => [m, i]).filter(([m]) => m.take.includes(sel.su)) : []);

/** La scelta dopo un aggiornamento del tavolo: la carta se ha ancora mosse, la scelta del gruppo se è ancora aperta. */
export function tieniPresa(mosse, sel){
  const carta = cartaScelta(sel);
  if (!carta || !mosse.length) return null;
  return gruppiPresa(mosse, sel).length > 1 ? sel : carta;
}

/** Le carte alzate da una scelta (per gesti.js, ui.alzate): la carta, anche quando aspetta la scelta del gruppo. */
export const alzataPresa = (sel) => { const c = cartaScelta(sel); return c ? [c] : []; };

/** Le facce piccole delle carte di un gruppo: non sono «le» carte, quindi data-faccia invece di data-card (motion.js
 *  fa scorrere da un disegno all'altro gli elementi con lo stesso data-card). */
export const facceGruppo = (html) => html.replace(/ data-card=/g, ' data-faccia=');

// ---- giochi con combinazioni (Scala 40, Burraco; 10 §4) ----
// Pescare: il mazzo (data-trascina="mazzo") o il pozzo (data-trascina="pozzo") si trascinano sulle proprie carte
// (data-drop="mano") o si toccano (data-act). Giocare: le carte si alzano con il tocco e si portano sullo spazio «+» del
// proprio tavolo (gioco nuovo, o apertura), su un gioco in tavola (attaccare), sul jolly di un gioco (prenderlo con la
// carta vera), sul pozzo (scartare). Quando la stessa mossa si può fare in più modi (dove va il jolly, l'asso prima del
// 2 o dopo il re) le carte restano alzate con la scelta { carte, su } e si tocca una delle varianti disegnate
// (data-drop = variante(su, come)).

/** Le proprie carte: dove arrivano il mazzo e il pozzo (e ciò che si riprende in mano). */
export const MANO = 'mano';
/** Il mazzo (tallone): una sorgente data-trascina. */
export const MAZZO = 'mazzo';
/** Il pozzo (gli scarti): sorgente data-trascina quando si pesca, punto d'arrivo data-drop quando si scarta. */
export const POZZO = 'pozzo';
/** Lo spazio «+» del proprio tavolo: un gioco nuovo (o la sua preparazione per l'apertura). */
export const NUOVO = 'nuovo';
/** Un gioco in tavola: ci si attacca. */
export const suGioco = (id) => `m:${id}`;
/** Il jolly di un gioco in tavola: lo si prende mettendo la carta vera. */
export const sulJolly = (id) => `j:${id}`;
/** Una variante della mossa su un punto d'arrivo (come: per esempio la carta che il jolly rappresenta). */
export const variante = (chiave, come) => `${chiave}:${come}`;

/** Che cosa dice una chiave: { su: 'mano' | 'pozzo' | 'nuovo' | 'gioco' | 'jolly', id?, come? }, oppure null. */
export function leggiChiave(chiave){
  const [a, b, c, ...resto] = String(chiave ?? '').split(':');
  if (resto.length) return null;
  if ((a === MANO || a === POZZO) && b == null) return { su: a };
  if (a === NUOVO && c == null) return b == null ? { su: NUOVO } : b ? { su: NUOVO, come: b } : null;
  if ((a === 'm' || a === 'j') && b){
    const su = a === 'm' ? 'gioco' : 'jolly';
    return c == null ? { su, id: b } : c ? { su, id: b, come: c } : null;
  }
  return null;
}

/** La scelta di una variante in corso: { carte: [...], su: chiave }. */
export const inScelta = (sel) => !!sel && typeof sel === 'object' && Array.isArray(sel.carte) && typeof sel.su === 'string';
