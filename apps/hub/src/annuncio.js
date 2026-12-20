// Annuncio della console nella pagina d'inizio (backoffice, fase 8; docs/backoffice/09-contenuti.md).
// Arriva con /api/catalogo (sito.annuncio, già filtrato per giorni dal server) e resta sul dispositivo (desco.annuncio:
// dato pubblico, uguale per tutti), così la prima schermata è già giusta. Ogni testo passa da esc().
import { esc } from './cards.js';
import { ricordo } from './store.js';
import { gameInfo } from '../../../games/catalog.js';

const CHIAVE = 'desco.annuncio';
const ID_IMMAGINE = /^[0-9a-f]{24}$/;
let attuale = ricordo.json(CHIAVE, null);

/** Il nuovo annuncio (o null). → true se è cambiato e la pagina va ridisegnata. */
export function impostaAnnuncio(a){
  const nuovo = a && typeof a === 'object' && typeof a.titolo === 'string' && a.titolo.trim() ? a : null;
  const testo = nuovo ? JSON.stringify(nuovo) : null;
  if (testo === (attuale ? JSON.stringify(attuale) : null)) return false;
  attuale = nuovo;
  ricordo.set(CHIAVE, testo);
  return true;
}

/** Il riquadro dell'annuncio, o '' se non c'è. */
export function annuncioHTML(){
  const a = attuale;
  if (!a) return '';
  const g = a.gioco ? gameInfo(a.gioco) : null;
  const img = ID_IMMAGINE.test(a.immagine || '') ? `<img class="annuncio-img" src="/api/media/${a.immagine}" alt="" loading="lazy" decoding="async">` : '';
  const vai = g ? `<a class="bt annuncio-vai" href="#/gioco/${esc(g.id)}" data-nav>Gioca a ${esc(g.name)}</a>` : '';
  return `<section class="annuncio${img ? ' con-img' : ''}" aria-label="Annuncio">${img}<div class="annuncio-testo"><h2 class="annuncio-titolo">${esc(a.titolo)}</h2>${a.testo ? `<p class="annuncio-frase">${esc(a.testo)}</p>` : ''}${vai}</div></section>`;
}
