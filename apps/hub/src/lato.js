// Desco sul computer (proposta B scelta da Sergio il 19/12/2026, pagina privata «Desco sul computer: tre proposte»):
// da LARGO in su, e mai sulla TV (schermoTV), le pagine del menu hanno un menu fisso a sinistra. In alto il marchio,
// poi Inizio e Tutti i giochi, i filtri del catalogo come voci (#/gioca/natale …), le pagine tue (profilo o progressi,
// leghe, come funziona); in fondo «Hai un codice?» e «Usa questo schermo come TV». Sul telefono, sul tablet in piedi e
// sulla TV non c'è: lì le pagine restano quelle di prima. Solo HTML: gli eventi sono in main.js.
import { ICON, LOGO } from './icons.js';
import { schermoTV } from './conto.js';
import { moduloCodice, pulsanteSchermo, HAI_CODICE } from './menu.js';
import { linguaHTML } from './lingua.js';

/** Da quanti pixel di larghezza c'è il menu a sinistra (sotto, la pagina di prima). */
export const LARGO = 1100;
/** I filtri del catalogo: gli stessi dei chip del telefono (menu.js, FILTRI). */
export const FILTRI_LATO = [['natale', 'Natale', 'feste'], ['due', 'In due', 'ospite'], ['tanti', 'In tanti', 'persone'], ['veloci', 'Veloci', 'lampo']];

/** C'è il menu a sinistra? Uno schermo largo che non è una TV. */
export function largo(win = globalThis){
  if (schermoTV()) return false;
  try { return !!win.matchMedia?.(`(min-width: ${LARGO}px)`).matches; } catch { return false; }
}

/** La classe «largo» sulla radice (html): le regole larghe delle pagine fuori dal menu (il tavolo prima del «Via!»,
 *  la partita sul computer) la usano, così un browser di TV largo non le prende mai. */
export function segnaLargo(doc = globalThis.document){
  doc?.documentElement?.classList.toggle('largo', largo());
}

/** Quale voce è accesa per la rotta del menu. */
export function voceAccesa(r){
  if (r.view === 'inizio') return 'inizio';
  if (r.view === 'gioca') return r.f || 'tutti';
  if (['giochi', 'gioco', 'regole'].includes(r.view)) return 'tutti';
  if (['leghe', 'leghe-come', 'lega-nuova', 'lega', 'classifiche', 'sfida'].includes(r.view)) return 'leghe';
  if (r.view === 'sulla-tv') return 'sulla-tv';
  if (r.view === 'come' || r.view === 'mazzo' || r.view === 'testi') return 'come';
  if (['cammino', 'profilo', 'accedi', 'registrati', 'password-dimenticata', 'nuova-password', 'conferma-email'].includes(r.view)) return 'tu';
  return '';
}

/** Il menu a sinistra. profilo: [href, nome] della voce «tu» (come il tondo del profilo dell'Inizio). */
export function latoHTML(r, { profilo = ['#/cammino', 'I tuoi progressi'] } = {}){
  const su = voceAccesa(r);
  const voce = (k, href, ico, testo) => `<a class="lato-voce${k === su ? ' su' : ''}" href="${href}" data-nav${k === su ? ' aria-current="page"' : ''}><span class="lato-ico" aria-hidden="true">${ICON[ico] || ''}</span><span>${testo}</span></a>`;
  return `<aside class="lato" aria-label="Menu di Desco">
    <a class="lato-marchio" href="#/" data-nav aria-label="Desco: pagina d’inizio"><span class="marchio-tondo">${LOGO}</span><span class="lato-nome" aria-hidden="true">Desco</span></a>
    <nav class="lato-nav" aria-label="Pagine">
      ${voce('inizio', '#/', 'gioca', 'Inizio')}${voce('tutti', '#/gioca', 'carte', 'Tutti i giochi')}${voce('sulla-tv', '#/sulla-tv', 'tv', 'Gioca sulla TV')}
      <p class="lato-gruppo">Scegli per</p>
      ${FILTRI_LATO.map(([f, t, ico]) => voce(f, `#/gioca/${f}`, ico, t)).join('')}
      <p class="lato-gruppo">Tu</p>
      ${voce('tu', profilo[0], 'account', profilo[1])}${voce('leghe', '#/leghe', 'coppa', 'Leghe tra amici')}${voce('come', '#/come', 'aiuto', 'Guida')}
    </nav>
    <div class="lato-fondo">
      ${moduloCodice(HAI_CODICE, 'codice-lato')}
      ${pulsanteSchermo()}
      ${linguaHTML()}
    </div>
  </aside>`;
}

/** Mette il menu a sinistra dentro la pagina (il primo <div class="pagina …">), così le regole di ogni pagina
 *  (.inizio …, .catalogo …) valgono anche per lui. Una pagina senza quel div resta com'è. */
export function conLato(html, aside){
  const m = /<div class="pagina( [^"]*)?"[^>]*>/.exec(html);
  // una pagina che è tutta un <main class="pagina …"> (I tuoi progressi): il menu le va intorno
  if (!m && /^\s*<main class="pagina[ "]/.test(html)) return `<div class="pagina con-lato">${aside}<div class="lato-corpo">${html}</div></div>`;
  if (!m) return html;
  const aperto = m[0].replace('class="pagina', 'class="pagina con-lato');
  return `${html.slice(0, m.index)}${aperto}${aside}<div class="lato-corpo">${html.slice(m.index + m[0].length).replace(/<\/div>\s*$/, '')}</div></div>`;
}
