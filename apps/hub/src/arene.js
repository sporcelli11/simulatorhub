// Desco · le arene dei giochi di Natale (docs/gaming-hub/redesign/18-arene.md). L'arena è il posto dove si gioca
// davvero: il salotto della tombolata, la veglia davanti al camino, l'ippodromo di paese. Sta intorno al panno, che
// resta al centro e si legge come prima; ogni arena ha un solo oggetto che si muove (quando il gioco fa la sua mossa) e
// un momento grande (una volta per partita o per mano).
// Qui niente regole: il gioco decide QUANDO (ui.arena(st) dalla vista del tavolo, con una chiave per la mossa e una per
// il momento grande), qui c'è solo COME si vede. Disegni fatti da zero, in SVG; niente immagini prese da altri.
// L'arena è solo decorazione: aria-hidden, nessun tocco, nessuna informazione che non sia già sul tavolo.
import { unaVolta } from './figurine.js';

export const ARENE = ['salotto', 'camino', 'ippodromo'];

const INK = '#2A1710';

/** L'oggetto che si muove di ogni arena (in alto a sinistra, accanto al marchio). */
const OGGETTI = {
  // il panariello: il cesto di vimini con i numeri, che si scuote a ogni estrazione e fa saltare fuori una pallina
  salotto: `<svg class="ar-panariello" viewBox="0 0 96 80"><g class="ar-cesto">
      <ellipse cx="48" cy="30" rx="38" ry="9" fill="#5A3416" stroke="${INK}" stroke-width="2.5"/>
      <g stroke="${INK}" stroke-width="1.6"><circle cx="30" cy="27" r="7" fill="#FFF4DC"/><circle cx="46" cy="25" r="7" fill="#F2B33D"/><circle cx="62" cy="27" r="7" fill="#FFF4DC"/><circle cx="38" cy="31" r="6" fill="#F2B33D"/><circle cx="55" cy="31" r="6" fill="#FFF4DC"/></g>
      <path d="M10 30 Q14 70 30 74 L66 74 Q82 70 86 30 Q48 46 10 30Z" fill="#C98A3E" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M14 42 Q48 56 82 42 M17 54 Q48 67 79 54 M24 66 Q48 75 72 66" fill="none" stroke="#8A5520" stroke-width="3"/>
      <path d="M26 36 L30 73 M38 39 L40 75 M48 40 L48 75 M58 39 L56 75 M70 36 L66 73" fill="none" stroke="#8A5520" stroke-width="2"/>
      <ellipse cx="48" cy="30" rx="38" ry="9" fill="none" stroke="#E2AE62" stroke-width="3"/></g>
    <g class="ar-pallina"><circle cx="48" cy="14" r="8" fill="#FFF4DC" stroke="${INK}" stroke-width="2"/><circle cx="45" cy="11" r="2.2" fill="#fff"/></g></svg>`,
  // l'orologio a cucù sopra il camino: lo sportello si apre e l'uccellino esce quando qualcuno dice «cucù»
  camino: `<svg class="ar-orologio" viewBox="0 0 80 96"><path d="M4 34 L40 6 L76 34Z" fill="#7A3B1E" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M14 33 L40 13 L66 33" fill="none" stroke="#B8743A" stroke-width="3"/>
      <rect x="12" y="32" width="56" height="44" rx="4" fill="#9A5428" stroke="${INK}" stroke-width="2.5"/>
      <circle cx="40" cy="60" r="12" fill="#FFF4DC" stroke="${INK}" stroke-width="2"/><path d="M40 60 L40 52 M40 60 L46 63" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="31" y="36" width="18" height="12" rx="2" fill="#2A1710"/>
      <g class="ar-uccello"><path d="M30 42 Q38 34 46 40 Q42 46 34 46Z" fill="#F2B33D" stroke="${INK}" stroke-width="1.6"/><path d="M30 42 L24 41 L30 44Z" fill="#E0662E" stroke="${INK}" stroke-width="1"/><circle cx="34" cy="40.5" r="1.3" fill="${INK}"/></g>
      <rect class="ar-sportello" x="31" y="36" width="18" height="12" rx="2" fill="#C98A3E" stroke="${INK}" stroke-width="1.6"/>
      <path d="M30 76 L30 90 M50 76 L50 86" stroke="${INK}" stroke-width="2"/><path d="M26 88 h8 l-1 6 h-6z M46 84 h8 l-1 6 h-6z" fill="#F2B33D" stroke="${INK}" stroke-width="1.6"/></svg>`,
  // la bandiera del giudice di gara: sventola a ogni carta scoperta
  ippodromo: `<svg class="ar-bandiera" viewBox="0 0 80 96"><path d="M14 8 L14 92" stroke="#E9DFC8" stroke-width="5" stroke-linecap="round"/><path d="M14 8 L14 92" stroke="${INK}" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>
      <g class="ar-drappo"><path d="M16 12 Q36 4 50 12 Q62 18 74 12 L74 46 Q62 52 50 46 Q36 38 16 46Z" fill="#FFF4DC" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M16 12 Q26 8 33 10 L33 27 Q26 25 16 29Z M50 12 Q56 15 62 16 L62 33 Q56 32 50 29Z M33 27 Q42 29 50 29 L50 46 Q42 42 33 43Z M62 33 Q68 32 74 29 L74 46 Q68 49 62 50Z" fill="#B3261E"/></g>
      <circle cx="14" cy="8" r="5" fill="#F2B33D" stroke="${INK}" stroke-width="1.6"/></svg>`,
};

/** I pezzi fermi di ogni arena (sopra il fondale disegnato dal CSS). */
const FONDALI = {
  salotto: '<span class="ar-tenda ar-sx"></span><span class="ar-tenda ar-dx"></span><span class="ar-mantovana"></span><span class="ar-zoccolo"></span>',
  camino: `<span class="ar-trave"></span><span class="ar-pavimento"></span><span class="ar-bagliore"></span>
    <svg class="ar-camino" viewBox="0 0 220 150"><rect x="6" y="6" width="208" height="20" rx="3" fill="#6B3A1E" stroke="${INK}" stroke-width="3"/>
      <path d="M22 26 H198 V150 H22Z" fill="#8E4B2A" stroke="${INK}" stroke-width="3"/>
      <g fill="none" stroke="#6E3519" stroke-width="2"><path d="M22 52 H198 M22 78 H198 M22 104 H198 M22 130 H198"/><path d="M60 26 V52 M120 26 V52 M170 26 V52 M44 52 V78 M96 52 V78 M150 52 V78 M184 52 V78 M40 78 V104 M178 78 V104 M48 104 V130 M172 104 V130 M64 130 V150 M156 130 V150"/></g>
      <path d="M62 150 V86 Q110 46 158 86 V150Z" fill="#1A0E0A" stroke="${INK}" stroke-width="3"/>
      <g class="ar-fuoco"><path d="M80 150 Q78 124 96 108 Q94 126 104 132 Q100 108 116 92 Q118 116 128 124 Q132 112 140 108 Q146 130 140 150Z" fill="#E0662E"/>
      <path d="M92 150 Q92 132 104 122 Q104 136 112 140 Q112 122 122 112 Q126 132 132 136 Q134 144 130 150Z" fill="#F2B33D"/>
      <path d="M104 150 Q106 140 114 134 Q116 142 122 144 Q122 148 120 150Z" fill="#FFF0B8"/></g>
      <g class="ar-faville" fill="#F2B33D"><circle cx="100" cy="96" r="2.5"/><circle cx="122" cy="88" r="2"/><circle cx="134" cy="100" r="2.4"/><circle cx="112" cy="80" r="1.8"/></g>
      <rect x="70" y="140" width="80" height="10" rx="4" fill="#4A2A16" stroke="${INK}" stroke-width="2"/></svg>`,
  ippodromo: '<span class="ar-cielo"></span><span class="ar-tribuna"></span><span class="ar-steccato ar-sx"></span><span class="ar-steccato ar-dx"></span><span class="ar-sabbia"></span>',
};

/** Il momento grande, sopra a tutto ma senza toccare: il sipario che si apre, il fuoco che divampa, il lampo del
 *  fotofinish. Il camino ha il suo momento dentro il fondale (il fuoco è lì). */
const GRANDI = {
  salotto: '<span class="ar-sipario"><span class="ar-telo ar-sx"></span><span class="ar-telo ar-dx"></span></span>',
  ippodromo: '<span class="ar-lampo"></span>',
};

/**
 * L'arena intorno al tavolo. id: una di ARENE; mossa: la chiave dell'ultima mossa (cambia → l'oggetto si muove una
 * volta); grande: la chiave del momento grande (null finché non arriva). → HTML, da mettere come primo figlio della TV
 * o del telefono (tv.js, partita.js): il fondale va dietro a tutto, il momento grande sopra.
 */
export function arena(id, { mossa = null, grande = null } = {}){
  if (!ARENE.includes(id)) return '';
  const oggetto = mossa == null ? `<span class="ar-oggetto ar-fermo">${OGGETTI[id]}</span>` : unaVolta(OGGETTI[id], `ar-${id}-${mossa}`, { classe: 'ar-oggetto' });
  // nel camino il fuoco divampa dentro il fondale: la chiave va sul fondale stesso (data-k nuovo → disegno nuovo)
  const fondale = id === 'camino' && grande != null ? unaVolta(FONDALI[id], `ar-fuoco-${grande}`, { classe: 'ar-divampa' }) : FONDALI[id];
  const sopra = grande != null && GRANDI[id] ? unaVolta(GRANDI[id], `ar-grande-${id}-${grande}`, { classe: `ar-grande ar-grande-${id}` }) : '';
  return `<div class="arena arena-${id}" aria-hidden="true" data-k="arena-${id}">${fondale}${oggetto}</div>${sopra}`;
}

/** L'arena del gioco, se ne ha una (ui.arena). Sul telefono con la TV accesa non serve: lì c'è la mano. */
export const arenaDi = (ui, st) => (ui?.arena ? ui.arena(st) || '' : '');
export const idArena = (html) => (html.match(/class="arena arena-(\w+)"/) || [])[1] || '';
