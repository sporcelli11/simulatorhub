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
