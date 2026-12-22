// Desco · le arene dei giochi di Natale (docs/gaming-hub/redesign/18-arene.md). L'arena è il posto dove si gioca
// davvero: il salotto della tombolata, la veglia davanti al camino, l'ippodromo di paese. Sta intorno al panno, che
// resta al centro e si legge come prima; ogni arena ha un solo oggetto che si muove (quando il gioco fa la sua mossa) e
// un momento grande (una volta per partita o per mano).
// Qui niente regole: il gioco decide QUANDO (ui.arena(st) dalla vista del tavolo, con una chiave per la mossa e una per
// il momento grande), qui c'è solo COME si vede. Disegni fatti da zero, in SVG; niente immagini prese da altri.
// L'arena è solo decorazione: aria-hidden, nessun tocco, nessuna informazione che non sia già sul tavolo.
import { unaVolta } from './figurine.js';

export const ARENE = ['salotto', 'camino', 'ippodromo', 'banco', 'fiera', 'stalla', 'osteria', 'cortile', 'studio', 'lavagna', 'albero'];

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
  // la lampada del banco, appesa sopra il tavolo: dondola a ogni carta data
  banco: `<svg class="ar-lampadario" viewBox="0 0 80 96"><g class="ar-lampada">
      <path d="M40 0 L40 34" stroke="${INK}" stroke-width="2.5"/><rect x="35" y="30" width="10" height="8" rx="2" fill="#B98222" stroke="${INK}" stroke-width="1.8"/>
      <path d="M14 66 L28 38 L52 38 L66 66Z" fill="#2E6B4E" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M22 60 L31 42 M58 60 L49 42" stroke="#4E9A72" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M12 66 H68" stroke="#F2C463" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="40" cy="70" rx="9" ry="6" fill="#FFF0B8" stroke="${INK}" stroke-width="1.8"/></g></svg>`,
  // il martelletto del banditore: batte a ogni offerta e a ogni carta estratta
  fiera: `<svg class="ar-martelletto" viewBox="0 0 96 80"><rect x="8" y="64" width="44" height="10" rx="3" fill="#6B3A1E" stroke="${INK}" stroke-width="2.2"/>
      <g class="ar-martello"><path d="M44 52 L86 18" stroke="#8A5520" stroke-width="6" stroke-linecap="round"/><path d="M44 52 L86 18" stroke="${INK}" stroke-width="1.4" stroke-linecap="round" opacity=".45"/>
      <g transform="rotate(-39 34 52)"><rect x="16" y="42" width="36" height="20" rx="5" fill="#B8743A" stroke="${INK}" stroke-width="2.4"/>
      <rect x="22" y="42" width="5" height="20" fill="#F2C463" stroke="${INK}" stroke-width="1.2"/><rect x="41" y="42" width="5" height="20" fill="#F2C463" stroke="${INK}" stroke-width="1.2"/></g></g></svg>`,
  // la stella cometa sopra la stalla: brilla quando qualcuno resta senza carte
  stalla: `<svg class="ar-cometa" viewBox="0 0 110 80"><path d="M44 36 Q72 30 108 8 Q80 40 46 44Z" fill="#F2C463" opacity=".55"/>
      <path d="M44 38 Q70 38 104 26 Q78 46 46 44Z" fill="#FFF0B8" opacity=".7"/>
      <circle class="ar-alone" cx="38" cy="40" r="22" fill="#FFF0B8" opacity=".35"/>
      <path class="ar-stella" d="M38 18 L43.5 33 L59 33 L46.5 42.5 L51 58 L38 48.5 L25 58 L29.5 42.5 L17 33 L32.5 33Z" fill="#F2C463" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
  // il fiasco sul tavolo dell'osteria: trema quando qualcuno bussa; al trentuno salta il tappo
  osteria: `<svg class="ar-fiasco" viewBox="0 0 80 96"><g class="ar-bottiglia">
      <rect class="ar-tappo" x="34" y="2" width="12" height="11" rx="2.5" fill="#C98A3E" stroke="${INK}" stroke-width="2"/>
      <path d="M35 12 H45 V34 Q66 42 66 66 Q66 92 40 92 Q14 92 14 66 Q14 42 35 34Z" fill="#3E7A3A" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M38 16 V34" stroke="#8CC47E" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
      <path d="M15.5 60 Q40 52 64.5 60 L65 70 Q64 92 40 92 Q16 92 15 70Z" fill="#E2B865" stroke="${INK}" stroke-width="2.2"/>
      <path d="M20 64 L24 88 M28 61 L30 91 M36 59 L37 92 M44 59 L43 92 M52 61 L50 91 M60 64 L56 88" stroke="#A8762E" stroke-width="2"/>
      <path d="M16 72 Q40 64 64 72 M18 82 Q40 75 62 82" fill="none" stroke="#A8762E" stroke-width="2"/></g></svg>`,  // l'oca del cortile: saltella e sbatte l'ala a ogni tiro di dadi
  cortile: `<svg class="ar-oca" viewBox="0 0 96 80"><g class="ar-ocacorpo">
      <path d="M20 50 Q18 70 44 72 Q72 74 80 56 Q84 44 70 44 L54 46 Q52 30 56 18 Q58 8 48 8 Q38 8 40 20 Q42 34 38 44 Q24 40 20 50Z" fill="#FFF4DC" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M39 13 L28 15 L39 19Z" fill="#F2A33D" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="46" cy="13" r="2" fill="${INK}"/>
      <path class="ar-ala" d="M40 52 Q52 40 74 48 Q66 62 46 62Z" fill="#E6DDD0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M40 72 L38 78 M52 73 L52 78" stroke="#F2A33D" stroke-width="3" stroke-linecap="round"/>
      <path d="M44 24 Q50 30 56 26" fill="none" stroke="#B3261E" stroke-width="3" stroke-linecap="round"/></g></svg>`,
  // il campanello del presentatore: suona a ogni risposta data
  studio: `<svg class="ar-campanello" viewBox="0 0 96 80"><g class="ar-onde" fill="none" stroke="#F2C463" stroke-width="3" stroke-linecap="round"><path d="M14 30 Q8 42 14 54"/><path d="M82 30 Q88 42 82 54"/><path d="M6 24 Q-2 42 6 60"/><path d="M90 24 Q98 42 90 60"/></g>
      <rect x="16" y="64" width="64" height="10" rx="4" fill="#6B3A1E" stroke="${INK}" stroke-width="2.2"/>
      <path d="M22 64 Q22 32 48 30 Q74 32 74 64Z" fill="#F2C463" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M30 56 Q31 40 44 36" fill="none" stroke="#FFF0B8" stroke-width="3.5" stroke-linecap="round"/>
      <g class="ar-pulsante"><rect x="44" y="20" width="8" height="11" fill="#B98222" stroke="${INK}" stroke-width="1.8"/><ellipse cx="48" cy="19" rx="9" ry="4" fill="#B3261E" stroke="${INK}" stroke-width="2"/></g></svg>`,
  // la matita: scrive a ogni lettera nuova
  lavagna: `<svg class="ar-scrittura" viewBox="0 0 96 80"><path class="ar-riga" d="M8 70 Q20 62 30 70 Q40 78 50 68 Q58 60 66 70" fill="none" stroke="#FFF4DC" stroke-width="3.5" stroke-linecap="round"/>
      <g class="ar-matita"><path d="M56 62 L84 10 L94 16 L66 68Z" fill="#F2C463" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M84 10 L88 3 L98 9 L94 16Z" fill="#E08A9A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M56 62 L66 68 L58 76Z" fill="#E9C99A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M57 72 L58 76 L61 74Z" fill="${INK}"/>
      <path d="M61 64 L88 13" stroke="#C98A1E" stroke-width="2"/></g></svg>`,
  // le maschere del teatro: si inchinano a ogni «Via» (prima era una clessidra: girava per conto suo e sembrava il tempo)
  albero: `<svg class="ar-maschere" viewBox="0 0 118 96">
      <g class="ar-maschera ar-triste"><path d="M58 18 Q84 28 110 16 Q116 58 92 82 Q82 90 74 82 Q54 58 58 18Z" fill="#8FC6F5" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M68 42 Q74 36 81 41 M91 40 Q98 34 104 38" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M76 67 Q86 55 96 65" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/></g>
      <g class="ar-maschera ar-allegra"><path d="M6 12 Q36 24 66 12 Q70 56 46 80 Q36 88 26 80 Q2 56 6 12Z" fill="#F2C463" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M16 38 Q23 30 30 38 M42 38 Q49 30 56 38" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M18 52 Q36 60 54 52 Q50 72 36 72 Q22 72 18 52Z" fill="#7C1420" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/></g></svg>`,
};

/** I pezzi fermi di ogni arena (sopra il fondale disegnato dal CSS). */
const FONDALI = {
  salotto: '<span class="ar-tenda ar-sx"></span><span class="ar-tenda ar-dx"></span><span class="ar-mantovana ar-cima"></span><span class="ar-zoccolo"></span>',
  camino: `<span class="ar-trave ar-cima"></span><span class="ar-pavimento"></span><span class="ar-bagliore"></span>
    <svg class="ar-camino" viewBox="0 0 220 150"><rect x="6" y="6" width="208" height="20" rx="3" fill="#6B3A1E" stroke="${INK}" stroke-width="3"/>
      <path d="M22 26 H198 V150 H22Z" fill="#8E4B2A" stroke="${INK}" stroke-width="3"/>
      <g fill="none" stroke="#6E3519" stroke-width="2"><path d="M22 52 H198 M22 78 H198 M22 104 H198 M22 130 H198"/><path d="M60 26 V52 M120 26 V52 M170 26 V52 M44 52 V78 M96 52 V78 M150 52 V78 M184 52 V78 M40 78 V104 M178 78 V104 M48 104 V130 M172 104 V130 M64 130 V150 M156 130 V150"/></g>
      <path d="M62 150 V86 Q110 46 158 86 V150Z" fill="#1A0E0A" stroke="${INK}" stroke-width="3"/>
      <g class="ar-fuoco"><path d="M80 150 Q78 124 96 108 Q94 126 104 132 Q100 108 116 92 Q118 116 128 124 Q132 112 140 108 Q146 130 140 150Z" fill="#E0662E"/>
      <path d="M92 150 Q92 132 104 122 Q104 136 112 140 Q112 122 122 112 Q126 132 132 136 Q134 144 130 150Z" fill="#F2B33D"/>
      <path d="M104 150 Q106 140 114 134 Q116 142 122 144 Q122 148 120 150Z" fill="#FFF0B8"/></g>
      <g class="ar-faville" fill="#F2B33D"><circle cx="100" cy="96" r="2.5"/><circle cx="122" cy="88" r="2"/><circle cx="134" cy="100" r="2.4"/><circle cx="112" cy="80" r="1.8"/></g>
      <rect x="70" y="140" width="80" height="10" rx="4" fill="#4A2A16" stroke="${INK}" stroke-width="2"/></svg>`,
  ippodromo: '<span class="ar-cielo"></span><span class="ar-tribuna ar-cima"></span><span class="ar-steccato ar-sx"></span><span class="ar-steccato ar-dx"></span><span class="ar-sabbia"></span>',
  banco: '<span class="ar-cornice ar-cima"></span><span class="ar-boiserie"></span>',
  fiera: '<span class="ar-cielo"></span><span class="ar-luminarie ar-cima"></span><span class="ar-tendone ar-sx"></span><span class="ar-tendone ar-dx"></span><span class="ar-banchi"></span>',
  stalla: '<span class="ar-cielo"></span><span class="ar-trave ar-cima"></span><span class="ar-assi ar-sx"></span><span class="ar-assi ar-dx"></span><span class="ar-paglia"></span>',
  osteria: '<span class="ar-travi ar-cima"></span><span class="ar-tovaglia"></span>',
  cortile: '<span class="ar-colline"></span><span class="ar-festone ar-cima"></span><span class="ar-staccionata"></span>',
  studio: '<span class="ar-raggi"></span><span class="ar-insegna ar-cima"></span><span class="ar-palco"></span>',
  lavagna: '<span class="ar-gessetti"></span><span class="ar-cornice ar-cima"></span><span class="ar-cimasa"></span>',
  albero: `<span class="ar-fiocchi"></span><span class="ar-stelline ar-cima"></span><span class="ar-parquet"></span>
    <svg class="ar-abete" viewBox="0 0 160 200"><rect x="70" y="170" width="20" height="24" fill="#6B3A1E" stroke="${INK}" stroke-width="3"/>
      <path d="M80 18 L128 82 L106 82 L144 132 L118 132 L156 176 L4 176 L42 132 L16 132 L54 82 L32 82Z" fill="#2E6B4E" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M44 96 Q80 112 116 92 M30 146 Q80 164 132 142" fill="none" stroke="#F2C463" stroke-width="3"/>
      <g class="ar-lucine"><circle cx="58" cy="102" r="5" fill="#E0662E"/><circle cx="96" cy="104" r="5" fill="#F2C463"/><circle cx="80" cy="64" r="5" fill="#FFF4DC"/><circle cx="46" cy="150" r="5" fill="#F2C463"/><circle cx="84" cy="156" r="5" fill="#B3261E"/><circle cx="120" cy="148" r="5" fill="#FFF4DC"/></g>
      <path d="M80 2 L85 14 L98 14 L88 22 L92 34 L80 27 L68 34 L72 22 L62 14 L75 14Z" fill="#F2C463" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="112" y="178" width="28" height="18" rx="2" fill="#B3261E" stroke="${INK}" stroke-width="2.4"/><path d="M126 178 V196 M112 186 H140" stroke="#F2C463" stroke-width="3"/></svg>`,
};

/** Il momento grande, sopra a tutto ma senza toccare: il sipario che si apre, il fuoco che divampa, il lampo del
 *  fotofinish, la luce della lampada, la festa della fiera, l'asinello che si affaccia. Il camino ha il suo momento
 *  dentro il fondale (il fuoco è lì), l'osteria dentro l'oggetto (il tappo del fiasco). */
const GRANDI = {
  salotto: '<span class="ar-sipario"><span class="ar-telo ar-sx"></span><span class="ar-telo ar-dx"></span></span>',
  ippodromo: '<span class="ar-lampo"></span>',
  banco: '<span class="ar-luce"></span>',
  fiera: '<span class="ar-festa"></span>',
  // l'asinello che si affaccia dal bordo, a fine partita
  stalla: `<svg class="ar-asinello" viewBox="0 0 120 140"><path d="M40 30 L30 2 Q46 8 52 30Z M74 30 L86 2 Q70 8 64 30Z" fill="#8E8478" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M37 26 L33 10 Q43 14 47 28Z M77 26 L82 10 Q73 14 69 28Z" fill="#D9A3A0"/>
      <path d="M28 54 Q28 24 58 24 Q88 24 88 54 L92 100 Q94 132 58 134 Q22 132 24 100Z" fill="#A49A8E" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M50 24 Q58 12 66 24 Q60 34 50 24Z" fill="#4A4038"/>
      <ellipse cx="58" cy="110" rx="30" ry="22" fill="#E6DDD0" stroke="${INK}" stroke-width="2.5"/>
      <ellipse cx="48" cy="108" rx="4" ry="6" fill="${INK}"/><ellipse cx="68" cy="108" rx="4" ry="6" fill="${INK}"/>
      <path d="M48 122 Q58 128 68 122" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>
      <circle cx="44" cy="64" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="72" cy="64" r="6" fill="#fff" stroke="${INK}" stroke-width="2"/>
      <circle cx="45" cy="65" r="3" fill="${INK}"/><circle cx="71" cy="65" r="3" fill="${INK}"/></svg>`,  cortile: '<span class="ar-piume"></span>',
  studio: '<span class="ar-riflettori"></span>',
  lavagna: '<span class="ar-polvere"></span>',
  albero: '<span class="ar-accese"></span>',
};

/**
 * L'arena intorno al tavolo. id: una di ARENE; mossa: la chiave dell'ultima mossa (cambia → l'oggetto si muove una
 * volta); grande: la chiave del momento grande (null finché non arriva). → HTML, da mettere come primo figlio della TV
 * o del telefono (tv.js, partita.js): il fondale va dietro a tutto, il momento grande sopra.
 */
export function arena(id, { mossa = null, grande = null } = {}){
  if (!ARENE.includes(id)) return '';
  // nell'osteria il momento grande è il tappo che salta dal fiasco: la chiave va sull'oggetto stesso
  const botto = id === 'osteria' && grande != null;
  const oggetto = botto ? unaVolta(OGGETTI[id], `ar-botto-${grande}`, { classe: 'ar-oggetto ar-botto' })
    : mossa == null ? `<span class="ar-oggetto ar-fermo">${OGGETTI[id]}</span>` : unaVolta(OGGETTI[id], `ar-${id}-${mossa}`, { classe: 'ar-oggetto' });
  // nel camino il fuoco divampa dentro il fondale: la chiave va sul fondale stesso (data-k nuovo → disegno nuovo)
  const fondale = id === 'camino' && grande != null ? unaVolta(FONDALI[id], `ar-fuoco-${grande}`, { classe: 'ar-divampa' }) : FONDALI[id];
  const sopra = grande != null && GRANDI[id] ? unaVolta(GRANDI[id], `ar-grande-${id}-${grande}`, { classe: `ar-grande ar-grande-${id}` }) : '';
  return `<div class="arena arena-${id}" aria-hidden="true" data-k="arena-${id}">${fondale}${oggetto}</div>${sopra}`;
}

/** Il disegno dell'oggetto di un'arena, da solo (locandine.js); affacciato: l'asinello della stalla. */
export const oggettoArena = (id, affacciato = false) => (affacciato ? GRANDI[id] : OGGETTI[id]) || '';

/** L'arena del gioco, se ne ha una (ui.arena). Sul telefono con la TV accesa non serve: lì c'è la mano. */
export const arenaDi = (ui, st) => (ui?.arena ? ui.arena(st) || '' : '');
export const idArena = (html) => (html.match(/class="arena arena-(\w+)"/) || [])[1] || '';
