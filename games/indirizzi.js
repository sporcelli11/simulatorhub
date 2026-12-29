// Gli indirizzi dei giochi (richiesta di Sergio del 22/12/2026: chi arriva da un Reel deve trovare subito il suo gioco).
// Ogni gioco ha una pagina con il suo indirizzo, desco.games/tombola, e i giochi di Natale insieme stanno su
// desco.games/natale: sono i link da dare fuori (Instagram, WhatsApp, motori di ricerca), con titolo e anteprima propri
// (pagine.js alla radice del progetto li scrive nella build). Dentro l'app si continua a girare con #/gioco/<id>.
// Gli indirizzi pubblicati non si cambiano più: un link già condiviso deve continuare a funzionare.
//
// Le due lingue (29/12/2026, docs/gaming-hub/inglese.md): l'italiano sta alla radice (/scacchi), l'inglese sotto /en
// (/en/chess). La copia in inglese (tools/testi/inglese.mjs) cambia solo LINGUA: tutto il resto segue.
import { CATALOG } from './catalog.js';

/** La lingua di questa copia del sito: 'it' o 'en'. */
export const LINGUA = 'it';
/** La pagina d'inizio di una lingua: «/» o «/en/». */
export const casaDi = (l) => (l === 'en' ? '/en/' : '/');
export const CASA = casaDi(LINGUA);
/** Gli indirizzi che in inglese hanno un altro nome; gli altri giochi tengono il loro (/en/scopa). */
const IN_INGLESE = { '/natale': '/christmas', '/guida': '/guide', '/scacchi': '/chess', '/solitario': '/solitaire', '/dama': '/italian-draughts', '/domino': '/dominoes',
  '/mimi': '/charades', '/gioco-dell-oca': '/game-of-the-goose', '/quiz': '/holiday-quiz', '/nomi-cose-citta': '/names-things-cities', '/diecimila': '/ten-thousand' };
/** L'indirizzo italiano di una pagina, nella lingua l. */
export const nellaLingua = (p, l = LINGUA) => (l !== 'en' ? p : p === '/' ? '/en/' : `/en${IN_INGLESE[p] || p}`);

/** I due giochi il cui nome interno non è quello che si legge. */
const DIVERSI = { 'mercante-in-rete': 'mercante-in-fiera', oca: 'gioco-dell-oca' };
/** L'indirizzo dei giochi di Natale. */
export const NATALE = nellaLingua('/natale');

/** «Gioca sulla TV» (apps/hub/src/sulla-tv.js): l'indirizzo corto da scrivere con il telecomando, desco.games/tv. Non è
 *  la pagina di un gioco: non sta in PERCORSI (sitemap, anteprime). Sulla TV la pagina va subito a «Collega questa TV». */
export const SULLA_TV = nellaLingua('/tv');

/** La guida (apps/hub/src/guida.js), da mandare a chi chiede come funziona: desco.games/guida. */
export const GUIDA = nellaLingua('/guida');

/** «/tombola» · nella lingua di questa copia, o in quella chiesta («/en/tombola») */
export const percorsoGioco = (id, l = LINGUA) => nellaLingua(`/${DIVERSI[id] || id}`, l);
const PER_PERCORSO = new Map(CATALOG.filter((g) => g.stato === 'gioca').map((g) => [percorsoGioco(g.id), g.id]));
/** Tutti gli indirizzi delle pagine dei giochi, più /natale. */
export const PERCORSI = Object.freeze([NATALE, ...PER_PERCORSO.keys()]);
/** Come li scrive chi li copia a mano da un video: portano all'indirizzo giusto (301, nel Worker). */
const ALTRI = { '/oca': 'oca', '/mercante': 'mercante-in-rete', '/mercante-in-rete': 'mercante-in-rete', '/cucù': 'cucu', '/quiz-delle-feste': 'quiz', '/nomi-cose-città': 'nomi-cose-citta',
  '/nomicosecitta': 'nomi-cose-citta', '/setteemezzo': 'sette-e-mezzo', '/7-e-mezzo': 'sette-e-mezzo', '/cavadduzzo': 'cavadduzzu', '/scala40': 'scala-40', '/scopa15': 'scopa-15' };
/** Tutte le pagine nelle due lingue: [italiano, inglese]. L'inizio, Natale, la TV, la guida e i giochi. */
export const COPPIE = Object.freeze([['/', '/en/'], ...['/natale', '/tv', '/guida'].map((p) => [p, nellaLingua(p, 'en')]), ...CATALOG.filter((g) => g.stato === 'gioca').map((g) => [percorsoGioco(g.id, 'it'), percorsoGioco(g.id, 'en')])]);
/** La stessa pagina nell'altra lingua (l'inizio, se l'indirizzo non è di una pagina). */
export function nellAltraLingua(pathname, verso = LINGUA === 'en' ? 'it' : 'en'){
  const p = pulito(pathname), c = COPPIE.find((x) => x.includes(p) || (p === '/en' && x[1] === '/en/'));
  return c ? c[verso === 'en' ? 1 : 0] : casaDi(verso);
}
const pulito = (p) => String(p || '').toLowerCase().replace(/\.html$/, '').replace(/(.)\/+$/, '$1');

/** La rotta di un indirizzo senza #: { page, view, id } o null se non è di un gioco. */
export function rottaDaPercorso(pathname){
  const p = pulito(pathname);
  if (p === NATALE) return { page: 'menu', view: 'gioca', f: 'natale' };
  if (p === GUIDA) return { page: 'menu', view: 'come' };
  if (p === SULLA_TV) return { page: 'menu', view: 'sulla-tv' };
  const id = PER_PERCORSO.get(p);
  return id ? { page: 'menu', view: 'gioco', id } : null;
}

/** «/Tombola», «/oca», «/cucù»: l'indirizzo giusto a cui rimandare, o null se è già giusto o non è di un gioco. */
export function rimandoGioco(pathname){
  let p; try { p = pulito(decodeURIComponent(pathname)).normalize('NFC'); } catch { return null; }
  if (p === '/en' || p.startsWith('/en/')) return rimandoInglese(p, pathname);
  const giusto = PERCORSI.includes(p) ? p : p === '/giochi-di-natale' ? NATALE : ['/come-funziona', '/come-si-gioca'].includes(p) ? GUIDA : ALTRI[p] ? percorsoGioco(ALTRI[p]) : null;
  return giusto && giusto !== pathname ? giusto : null;
}
/** Gli indirizzi sotto /en: «/en», «/en/Scopa», «/en/scacchi» (il nome italiano), «/en/goose». */
const ALTRI_EN = { '/goose': 'oca', '/quiz': 'quiz', '/draughts': 'dama', '/checkers': 'dama', '/italian-checkers': 'dama', '/christmas-games': 'natale', '/how-it-works': 'guida', '/how-to-play': 'guida' };
function rimandoInglese(p, pathname){
  const resto = p.slice(3) || '/', c = COPPIE.find(([it, en]) => en === p || it === resto || (en === '/en/' && resto === '/'));
  const altro = ALTRI_EN[resto] || (ALTRI[resto] ? ALTRI[resto] : null);
  const giusto = c ? c[1] : ['natale', 'guida'].includes(altro) ? nellaLingua(`/${altro}`, 'en') : altro ? percorsoGioco(altro, 'en') : null;
  return giusto && giusto !== pathname ? giusto : null;
}
