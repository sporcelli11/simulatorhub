// Desco · lo schermo intero sul telefono e sul tablet (richiesta di Sergio del 18/12/2026: per chi gioca da tablet o
// da telefono, lo schermo intero da accendere a mano). La voce sta nel menu «⋯» del tavolo, in «Questo telefono»
// (menu-tavolo.js), così si accende durante la partita, e in «Come funziona › Altro» (menu.js), per accenderlo prima.
// Mette tutta la pagina a schermo intero con la Fullscreen API; la stessa voce lo toglie. Si esce anche con il gesto o
// il tasto del sistema: il testo della voce segue lo stato vero (fullscreenchange, webkitfullscreenchange).
// La voce si mostra solo:
//  - dove il browser sa mettere la pagina a schermo intero (fullscreenEnabled, o webkitFullscreenEnabled di Safari su
//    iPad). Safari su iPhone lo fa solo per i video: lì la voce non c'è (DA VERIFICARE SU IPHONE);
//  - sui telefoni e sui tablet (uno schermo da toccare): sul computer c'è il tasto del browser, e la TV del computer ha
//    già il suo «Schermo intero» (tv-salotto.js, data-act="pieno");
//  - mai sulla TV (il ricevitore Cast o della Presentation API, la vista #/tv) e mai dentro l'app Desco per Android
//    (DescoApp): lì lo schermo lo gestisce l'app.
// Il tocco arriva a main.js (data-act="schermo-intero"), che chiama cambiaSchermoIntero(). Prove:
// test/hub/schermo-intero.test.mjs.
import { ICON } from './icons.js';

/** Le parole della voce: la stessa di «Schermo intero» sulla TV del computer (una parola per un concetto). */
export const TESTI_SCHERMO_INTERO = Object.freeze({ entra: 'Schermo intero', esci: 'Esci dallo schermo intero' });

const doc = () => globalThis.document;

/** Il browser sa mettere la pagina a schermo intero? */
export const schermoInteroPossibile = (d = doc()) => !!(d && (d.fullscreenEnabled || d.webkitFullscreenEnabled));

/** La pagina è a schermo intero adesso? */
export const aSchermoIntero = (d = doc()) => !!(d && (d.fullscreenElement || d.webkitFullscreenElement));

/** Uno schermo da toccare (telefono, tablet): almeno un puntatore impreciso, il dito. */
const daToccare = () => !!globalThis.matchMedia?.('(any-pointer: coarse)')?.matches;

/** La voce si mostra? opz (per le prove): { d: document, loc: location, tocco: bool, app: il ponte dell'app }. */
export function mostraSchermoIntero({ d = doc(), loc = globalThis.location, tocco = daToccare(), app = globalThis.DescoApp } = {}){
  if (app || !tocco || !schermoInteroPossibile(d)) return false;
  if (d?.documentElement?.dataset?.ricevitore === '1') return false;   // cast.js lo segna sulla TV
  return !/^#\/tv(?:\/|$)/.test(String(loc?.hash || ''));
}

/** Icona e parole della voce per lo stato su (a schermo intero) o no. */
const interno = (su) => `${ICON[su ? 'schermo-normale' : 'schermo-intero']}<span>${su ? TESTI_SCHERMO_INTERO.esci : TESTI_SCHERMO_INTERO.entra}</span>`;

/** La voce: classe «voce» nel menu «⋯» del tavolo, «voce-link» in «Come funziona › Altro». '' dove non si mostra.
 *  Il nome della voce cambia con lo stato: niente aria-pressed (lo direbbe due volte). */
export function voceSchermoInteroHTML(classe = 'voce', opz = {}){
  if (!mostraSchermoIntero(opz)) return '';
  return `<button type="button" class="${classe}" data-act="schermo-intero">${interno(aSchermoIntero(opz.d ?? doc()))}</button>`;
}

/** Accende o spegne lo schermo intero (dal tocco sulla voce: serve il gesto di chi gioca). → Promise<bool> riuscito */
export function cambiaSchermoIntero(d = doc()){
  try {
    if (!d) return Promise.resolve(false);
    if (aSchermoIntero(d)){
      const esci = d.exitFullscreen || d.webkitExitFullscreen;
      return Promise.resolve(esci ? esci.call(d) : null).then(() => !!esci, () => false);
    }
    const el = d.documentElement;
    if (el?.requestFullscreen) return Promise.resolve(el.requestFullscreen({ navigationUI: 'hide' })).then(() => true, () => false);
    // Safari su iPad prima della versione 16.4: solo con il prefisso
    if (el?.webkitRequestFullscreen) return Promise.resolve(el.webkitRequestFullscreen(globalThis.Element?.ALLOW_KEYBOARD_INPUT)).then(() => true, () => false);
  } catch { /* il browser ha detto di no */ }
  return Promise.resolve(false);
}

/** Dopo ogni cambio (anche dal gesto o dal tasto del sistema) le voci sullo schermo dicono lo stato vero. */
export function aggiornaVociSchermoIntero(d = doc()){
  if (!d?.querySelectorAll) return;
  const su = aSchermoIntero(d);
  for (const b of d.querySelectorAll('[data-act="schermo-intero"]')) b.innerHTML = interno(su);
}
const d0 = doc();
if (typeof d0?.addEventListener === 'function'){
  d0.addEventListener('fullscreenchange', () => aggiornaVociSchermoIntero());
  d0.addEventListener('webkitfullscreenchange', () => aggiornaVociSchermoIntero());
}
