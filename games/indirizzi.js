// Gli indirizzi dei giochi (richiesta di Sergio del 22/12/2026: chi arriva da un Reel deve trovare subito il suo gioco).
// Ogni gioco ha una pagina con il suo indirizzo, desco.games/tombola, e i giochi di Natale insieme stanno su
// desco.games/natale: sono i link da dare fuori (Instagram, WhatsApp, motori di ricerca), con titolo e anteprima propri
// (pagine.js alla radice del progetto li scrive nella build). Dentro l'app si continua a girare con #/gioco/<id>.
// Gli indirizzi pubblicati non si cambiano più: un link già condiviso deve continuare a funzionare.
import { CATALOG } from './catalog.js';

/** I due giochi il cui nome interno non è quello che si legge. */
const DIVERSI = { 'mercante-in-rete': 'mercante-in-fiera', oca: 'gioco-dell-oca' };
/** L'indirizzo dei giochi di Natale. */
export const NATALE = '/natale';

/** «Gioca sulla TV» (apps/hub/src/sulla-tv.js): l'indirizzo corto da scrivere con il telecomando, desco.games/tv. Non è
 *  la pagina di un gioco: non sta in PERCORSI (sitemap, anteprime). Sulla TV la pagina va subito a «Collega questa TV». */
export const SULLA_TV = '/tv';

/** La guida (apps/hub/src/guida.js), da mandare a chi chiede come funziona: desco.games/guida. */
export const GUIDA = '/guida';

/** «/tombola» */
export const percorsoGioco = (id) => `/${DIVERSI[id] || id}`;
const PER_PERCORSO = new Map(CATALOG.filter((g) => g.stato === 'gioca').map((g) => [percorsoGioco(g.id), g.id]));
/** Tutti gli indirizzi delle pagine dei giochi, più /natale. */
export const PERCORSI = Object.freeze([NATALE, ...PER_PERCORSO.keys()]);
/** Come li scrive chi li copia a mano da un video: portano all'indirizzo giusto (301, nel Worker). */
const ALTRI = { '/oca': 'oca', '/mercante': 'mercante-in-rete', '/mercante-in-rete': 'mercante-in-rete', '/cucù': 'cucu', '/quiz-delle-feste': 'quiz', '/nomi-cose-città': 'nomi-cose-citta',
  '/nomicosecitta': 'nomi-cose-citta', '/setteemezzo': 'sette-e-mezzo', '/7-e-mezzo': 'sette-e-mezzo', '/cavadduzzo': 'cavadduzzu', '/scala40': 'scala-40', '/scopa15': 'scopa-15' };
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
  const giusto = PERCORSI.includes(p) ? p : p === '/giochi-di-natale' ? NATALE : ['/come-funziona', '/come-si-gioca'].includes(p) ? GUIDA : ALTRI[p] ? percorsoGioco(ALTRI[p]) : null;
  return giusto && giusto !== pathname ? giusto : null;
}
