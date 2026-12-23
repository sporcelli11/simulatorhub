// I posti compatti (G22, scelta dell'utente del 14/12/2026; redesign/17-interfaccia-da-gioco.md §4.5). Nei posti degli
// altri, sul telefono e sul tavolo del computer di chi gioca, restano in vista la pedina, il nome e lo stato di gioco
// («Chiama», «Compagno», «Passo», «Busso», il mazziere, le carte in mano). Prese, punti, gettoni, vite e scope si
// vedono con un tocco su un nome qualsiasi, per tutti i posti insieme, e si nascondono con un altro tocco. La scelta
// resta su questo dispositivo (desco.posti) anche nelle partite dopo. Sulla TV non cambia niente: nessuno la tocca.
// I conti nascosti restano nel documento per il lettore di schermo (partita.css, «posti compatti»).
import { ricordo } from './store.js';

export const CHIAVE = 'desco.posti';
/** Il suggerimento che si vede una volta sola, la prima partita con dei conti nascosti (un aiuto: «Rivedi i suggerimenti»). */
export const AIUTO = 'desco.aiuto.posti';
export const SUGGERIMENTO = 'Tocca un nome per vedere i punteggi di tutti.';
/** I conti (conta() di frasi.js, data-k="conta-…") che nei posti degli altri si vedono solo con un tocco. Restano in
 *  vista le carte in mano, il mazzo e la mano di gioco: dicono come sta andando il giro, non il punteggio. */
export const NASCOSTI = ['punti', 'prese', 'gettone', 'vita', 'scopa', 'traguardo'];
/** I conti nascosti adesso, nel tavolo del telefono (lo stesso selettore della regola di partita.css). */
export const SELETTORE = `.tel:not(.posti-aperti) > .tel-tavolo :is([class*="posto"], .chi):not(.mio) .conta:is(${NASCOSTI.map((k) => `[data-k="conta-${k}"]`).join(', ')})`;

/** I conti degli altri sono in vista? */
export const postiAperti = () => ricordo.get(CHIAVE) === 'aperti';

/** Il nome toccato: la pedina e il nome (.chi) di un posto nel tavolo del telefono, o null. Un nome dentro un pulsante
 *  o una mossa del gioco (pescare da un posto, scegliere a chi) fa quella cosa e non apre i conti. */
export function nomeToccato(el){
  const chi = el?.closest?.('.tel > .tel-tavolo .chi');
  return chi && !chi.closest?.('button, a, [data-play], [data-act]') ? chi : null;
}

/** Il tocco su un nome: apre o chiude i conti di tutti i posti, subito, e lo ricorda. → true se ora sono in vista. */
export function cambiaPosti(doc = globalThis.document){
  const aperti = !postiAperti();
  ricordo.set(CHIAVE, aperti ? 'aperti' : null);
  for (const t of doc?.querySelectorAll?.('.tel') || []) t.classList.toggle('posti-aperti', aperti);
  return aperti;
}

/** I conti dei posti nascosti adesso: quelli della regola comune e quelli che un gioco nasconde con la sua regola (la
 *  Dama, con .dm-chi): un conto nascosto c'è ma è largo al più 1 px. */
export function contiNascosti(doc){
  if (doc?.querySelector?.(SELETTORE)) return true;
  return [...(doc?.querySelectorAll?.('.tel:not(.posti-aperti) > .tel-tavolo .conta') || [])]
    .some((c) => c.getClientRects?.().length > 0 && c.getBoundingClientRect().width <= 1);
}

/** Dopo aver disegnato la partita: la prima volta che ci sono conti nascosti, l'avviso che dice del tocco sul nome. */
export function suggerisciPosti(doc, avviso){
  if (postiAperti() || !contiNascosti(doc)) return false;
  if (!ricordo.conta(AIUTO, 1)) return false;
  avviso(SUGGERIMENTO);
  return true;
}
