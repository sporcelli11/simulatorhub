// La partita sul telefono sta tutta nello schermo (1/1/2027: foto di Sergio con la pagina che scorreva e le carte in mano
// tagliate in basso). Vale per ogni gioco, con le regole di schermo.css; il gioco non fa niente:
//   - html.in-partita: durante la partita la pagina non scorre e non rimbalza; a fine partita torna normale;
//   - --alto-schermo: l'altezza che si vede davvero, quando il browser non la sa dire (senza «dvh», Chrome prima del 108,
//     100vh comprende anche la barra degli indirizzi e la mano finisce sotto il bordo);
//   - la scritta del sistema ingrandita fa crescere i caratteri fino a dove le carte ci stanno;
//   - se il tavolo del gioco non entra nel suo riquadro, lo schermo si stringe per gradi (data-stretto sull'html): prima i
//     margini e la barra, poi le carte in mano; quello che manca lo fa --k-tavolo, che rimpicciolisce tutto il tavolo, e
//     --k-mano, che rimpicciolisce le carte della mano. Prima il tavolo scorreva in verticale e chi giocava non vedeva metà delle carte.
// Un conto da leggere fra una mano e l'altra (data-lettura sulla radice del gioco) può ancora scorrere. Il tavolo «tutto in
// uno schermo» (.compatto) si misura da sé (colonne.js) e qui riceve solo i margini stretti.
// La misura resta quella più stretta servita finora nella stessa partita, così le carte non cambiano grandezza a ogni mossa.
import { adattaEntra } from './colonne.js';

const PASSO = .04, MINIMO = .48;
// un tavolo che decide da sé la sua altezza (il Cucù, la Tombola) può spingere la mano e i pulsanti sotto il bordo: si abbassa lui,
// mai sotto questi px
const TAVOLO_MINIMO = 120;
/** Il grado 0 è lo schermo normale; ogni grado vale finché il tavolo resta grande almeno così. */
const ACCETTA = [1, .88, MINIMO];

const radice = () => document.documentElement;
let chiave = '', ora = { grado: 0, tavolo: 1, mano: 1, alto: 0 };

/** Quanto è rimpicciolito ciò che contiene el: le animazioni, che spostano in px dello schermo, lo dividono (motion.js). */
export const scalaDi = (el) => (ora.tavolo !== 1 && el.closest('.tel-tavolo') ? ora.tavolo : 1);

function metti(html, m){
  ora = m;
  if (m.grado) html.dataset.stretto = String(m.grado); else delete html.dataset.stretto;
  for (const [nome, k] of [['--k-tavolo', m.tavolo], ['--k-mano', m.mano]]){
    if (k === 1) html.style.removeProperty(nome); else html.style.setProperty(nome, k.toFixed(2));
  }
  html.classList.toggle('scala-tavolo', m.tavolo !== 1);
  if (m.alto) html.style.setProperty('--alto-tavolo', `${m.alto}px`); else html.style.removeProperty('--alto-tavolo');
  html.classList.toggle('tavolo-basso', !!m.alto);
}
const sborda = (el) => !!el && el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 1;
/** Il tavolo rimpicciolito si misura da dentro: fuori conta ancora la sua altezza senza la scala, e sembrerebbe non entrare mai. */
const sbordaTavolo = (el) => (ora.tavolo === 1 ? sborda(el) : !!el && [...el.children].some((c) => !c.matches('.scena-segno, .scena') && sborda(c)));

/** La misura più grande che fa entrare tutto, da quella di prima in giù. */
function cerca(html, tel){
  const tavolo = tel.querySelector(':scope > .tel-tavolo'), mano = tel.querySelector(':scope > .tel-mano');
  const legge = !!tavolo?.querySelector('[data-lettura]');
  // le carte della mano che si stringono da sé (data-entra) e non stanno nemmeno così: si tolgono i margini dello schermo
  const strette = () => !!mano && [...mano.querySelectorAll('[data-entra]:not([data-elenco])')].some(sborda);
  const entra = () => (legge || !sbordaTavolo(tavolo)) && !sborda(mano) && !sborda(tel) && !strette();
  metti(html, ora); adattaEntra(tel);
  if (entra()) return;
  const compatto = tel.classList.contains('compatto');
  for (let grado = ora.grado; grado < ACCETTA.length; grado++){
    const ultimo = grado === ACCETTA.length - 1;
    let k = grado === ora.grado ? ora.tavolo : 1, m = ora.mano, alto = ora.alto;
    const prova = () => { metti(html, { grado, tavolo: k, mano: m, alto }); adattaEntra(tel); };
    prova();
    if (entra()) return;
    if (ultimo){
      // la mano che ha già stretto le sue carte (data-entra) e ha bisogno ancora di posto lo prende dal tavolo, che si rimpicciolisce
      const serve = () => Math.max(0, ...[mano, ...(mano?.querySelectorAll('[data-entra]:not([data-elenco])') || [])].filter(Boolean).map((e) => e.scrollHeight - e.clientHeight));
      if (tavolo && !legge && !compatto && mano?.querySelector('[data-entra]') && serve() > 1){
        alto = Math.round(Math.max(TAVOLO_MINIMO, tavolo.offsetHeight * .62, tavolo.offsetHeight - serve())); prova();
      }
      // la mano che non entra nel suo cassetto: si rimpicciolisce lei, solo nell'ultimo grado
      for (; sborda(mano) && m - PASSO >= MINIMO;){ m -= PASSO; prova(); }
      const manca = () => tel.scrollHeight - tel.clientHeight;
      for (; tavolo && manca() > 1 && tavolo.offsetHeight - manca() < TAVOLO_MINIMO && m - PASSO >= MINIMO;){ m -= PASSO; prova(); }
      if (tavolo && manca() > 1){ alto = Math.max(TAVOLO_MINIMO, tavolo.offsetHeight - manca()); prova(); }
    }
    if (!legge && !compatto) for (; sbordaTavolo(tavolo) && k - PASSO >= ACCETTA[grado] - 1e-9;){ k -= PASSO; prova(); }
    if (entra()) return;
  }
}

export function adattaSchermo(app, nuova = ''){
  const tel = app?.querySelector(':scope > .tel:not(.alla-fine)') || null, html = radice();
  html.classList.toggle('in-partita', !!tel);
  html.style.removeProperty('--alto-schermo');
  if (!tel){ chiave = ''; metti(html, { grado: 0, tavolo: 1, mano: 1, alto: 0 }); return; }
  const alto = globalThis.innerHeight, largo = globalThis.innerWidth;
  if (alto > 0 && tel.getBoundingClientRect().height > alto + 1) html.style.setProperty('--alto-schermo', `${alto}px`);
  // una pagina rimasta scorsa (il telefono girato, la tastiera chiusa) torna in cima: la partita comincia dal bordo
  if (globalThis.scrollY > 0) globalThis.scrollTo(0, 0);
  // sul computer e sul tablet c'è posto, e il tavolo ha le sue regole
  if (!(largo < 600 && alto > largo)){ metti(html, { grado: 0, tavolo: 1, mano: 1, alto: 0 }); return; }
  const classi = [...tel.classList].filter((c) => /^gioco-|^essenziale$|^compatto$|^posti-aperti$/.test(c)).join(' ');
  const qui = `${nuova} ${classi} ${largo}x${alto} ${tel.querySelector('.tel-tavolo [data-lettura]') ? 'conto' : ''}`;
  if (qui !== chiave){ chiave = qui; ora = { grado: 0, tavolo: 1, mano: 1, alto: 0 }; }
  // mentre si scrive si apre la tastiera e lo schermo si dimezza: il tavolo non si rimpicciolisce per quello
  if (/^(input|textarea)$/i.test(document.activeElement?.tagName || '') && app.contains(document.activeElement)){ metti(html, ora); return; }
  cerca(html, tel);
}
