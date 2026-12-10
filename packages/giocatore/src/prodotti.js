// I prodotti di Desco: ogni cosa che un giocatore può avere ha un id che non cambia più (G19,
// docs/gaming-hub/08-monetizzazione.md §4). Oggi è tutto libero: questo file non vende niente. Serve perché ogni
// cosa nuova nasca già con il suo id e passi da un solo punto di controllo, puoUsare().
//   id       · «tipo.nome»: gioco.briscola, mazzo.napoletano, tovaglia.natale, animale.gatto, colore.3
//   accesso  · 'libero' (per tutti) o 'riservato' (serve un diritto: tabella entitlements, migrazione 0005)
// «Si può avere oggi?» (la tovaglia di Natale fuori stagione) è un'altra domanda e resta dove sta
// (tovaglie.js). Qui si risponde solo a «questo giocatore ne ha il diritto?».
// Rendere riservata una cosa è una decisione dell'utente (CLAUDE.md): un agente non lo fa da solo.
import { CATALOG } from '../../../games/catalog.js';
import { ANIMALI, COLORI } from './avatar.js';
import { TOVAGLIE } from './tovaglie.js';

/** I disegni delle carte (gli stessi id di apps/hub/src/cards.js: una prova li tiene uguali). */
export const MAZZI_DISEGNO = Object.freeze(['napoletano', 'moderno', 'francese']);

export const TIPI_PRODOTTO = Object.freeze(['gioco', 'mazzo', 'tovaglia', 'animale', 'colore']);

const voce = (tipo, nome, accesso = 'libero') => Object.freeze({ id: `${tipo}.${nome}`, tipo, accesso });

export const PRODOTTI = Object.freeze([
  ...CATALOG.map((g) => voce('gioco', g.id)),
  ...MAZZI_DISEGNO.map((m) => voce('mazzo', m)),
  ...TOVAGLIE.map((t) => voce('tovaglia', t)),
  ...ANIMALI.map((a) => voce('animale', a.id)),
  ...Array.from({ length: COLORI }, (_, i) => voce('colore', String(i + 1))),
]);

const PER_ID = new Map(PRODOTTI.map((p) => [p.id, p]));

export const prodotto = (id) => PER_ID.get(id) || null;
export const idProdotto = (tipo, nome) => `${tipo}.${nome}`;

/**
 * Questo giocatore può usare questo prodotto?
 * @param {string} id        id del prodotto («mazzo.napoletano»)
 * @param {Array<{prodotto: string, scade?: Date|string|number|null}>} [diritti]  i diritti dell'account (vuoto per l'ospite)
 * @param {Date} [adesso]
 * @param {(id: string) => object|null} [cerca]  solo per le prove: un altro elenco di prodotti
 */
export function puoUsare(id, diritti = [], adesso = new Date(), cerca = prodotto){
  const p = cerca(id);
  if (!p) return false;
  if (p.accesso === 'libero') return true;
  return diritti.some((d) => d && d.prodotto === id && (d.scade == null || new Date(d.scade).getTime() > adesso.getTime()));
}
