// Desco · gli animali del giocatore (piano «Ora», 07/12/2026): 24 musi disegnati da zero, senza riferimenti a
// personaggi o mascotte esistenti. Ogni disegno sta in un viewBox 0 0 100 100 su fondo trasparente: il tondo colorato
// lo mette la pedina (pedinaHTML di dati.js), con il colore del giocatore. Tratto scuro uniforme, forme semplici,
// leggibili anche a 24 px (la pedina piccola). Gli id sono in packages/giocatore/src/avatar.js (li controlla il tavolo).
import { ANIMALI } from '../../../packages/giocatore/src/avatar.js';

const INK = '#10231d';
const st = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
const occhi = (y = 52, dx = 10, r = 4, col = INK) => `<circle cx="${50 - dx}" cy="${y}" r="${r}" fill="${col}"/><circle cx="${50 + dx}" cy="${y}" r="${r}" fill="${col}"/>`;
const naso = (y = 63, col = INK) => `<ellipse cx="50" cy="${y}" rx="5" ry="3.6" fill="${col}"/>`;
const bocca = (y = 69) => `<path d="M44 ${y} q6 5 12 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
const testa = (col, r = 27, cy = 56) => `<circle cx="50" cy="${cy}" r="${r}" fill="${col}" ${st}/>`;
const muso = (col = '#fff', y = 64, rx = 13, ry = 9) => `<ellipse cx="50" cy="${y}" rx="${rx}" ry="${ry}" fill="${col}" ${st}/>`;
const baffi = (y = 62) => `<path d="M20 ${y - 3} L36 ${y} M20 ${y + 5} L36 ${y + 3} M80 ${y - 3} L64 ${y} M80 ${y + 5} L64 ${y + 3}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
const orecchieTonde = (col, r = 10, dentro = '') => `<circle cx="28" cy="32" r="${r}" fill="${col}" ${st}/><circle cx="72" cy="32" r="${r}" fill="${col}" ${st}/>${dentro ? `<circle cx="28" cy="32" r="${r / 2}" fill="${dentro}"/><circle cx="72" cy="32" r="${r / 2}" fill="${dentro}"/>` : ''}`;
const orecchiePunta = (col, dentro = '') => `<path d="M24 44 L28 14 L46 32Z" fill="${col}" ${st}/><path d="M76 44 L72 14 L54 32Z" fill="${col}" ${st}/>${dentro ? `<path d="M29 36 L30 22 L39 31Z" fill="${dentro}"/><path d="M71 36 L70 22 L61 31Z" fill="${dentro}"/>` : ''}`;
const guance = (col = '#ff8a8a') => `<circle cx="33" cy="64" r="4" fill="${col}" opacity=".55"/><circle cx="67" cy="64" r="4" fill="${col}" opacity=".55"/>`;

/** Il disegno di ogni animale: id → contenuto SVG (viewBox 0 0 100 100). */
const DISEGNI = {
  volpe: () => `${orecchiePunta('#FF8A3D', '#fff3e3')}${testa('#FF8A3D')}<path d="M26 60 Q50 92 74 60 Q62 68 50 68 Q38 68 26 60Z" fill="#fff"/>${occhi(52)}${naso(66)}`,
  gatto: () => `${orecchiePunta('#9AA5B1', '#f4c7c7')}${testa('#9AA5B1')}${occhi(53, 10, 4.2)}<path d="M46 62 L54 62 L50 66Z" fill="#e57a8a" ${st}/>${bocca(68)}${baffi(64)}`,
  orso: () => `${orecchieTonde('#A0703F', 10, '#7a5230')}${testa('#A0703F')}${muso('#e9c9a0')}${occhi(50)}${naso(60)}${bocca(67)}`,
  coniglio: () => `<rect x="31" y="4" width="13" height="36" rx="6.5" fill="#EFE8DC" ${st}/><rect x="56" y="4" width="13" height="36" rx="6.5" fill="#EFE8DC" ${st}/><rect x="35" y="10" width="5" height="24" rx="2.5" fill="#f4b8c0"/><rect x="60" y="10" width="5" height="24" rx="2.5" fill="#f4b8c0"/>${testa('#EFE8DC')}${occhi(53)}<path d="M46 61 L54 61 L50 65Z" fill="#e57a8a"/>${bocca(67)}${guance()}`,
  gufo: () => `<path d="M24 36 L26 14 L42 28Z" fill="#8B6B4A" ${st}/><path d="M76 36 L74 14 L58 28Z" fill="#8B6B4A" ${st}/>${testa('#8B6B4A', 28)}<circle cx="39" cy="52" r="11" fill="#fff" ${st}/><circle cx="61" cy="52" r="11" fill="#fff" ${st}/>${occhi(52, 11, 4.5)}<path d="M45 62 L50 72 L55 62Z" fill="#FFC83D" ${st}/>`,
  rana: () => `${testa('#6CC46F', 27, 60)}<circle cx="35" cy="36" r="11" fill="#6CC46F" ${st}/><circle cx="65" cy="36" r="11" fill="#6CC46F" ${st}/><circle cx="35" cy="36" r="6" fill="#fff"/><circle cx="65" cy="36" r="6" fill="#fff"/>${occhi(37, 15, 3.4)}<path d="M33 66 q17 12 34 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>${guance()}`,
  panda: () => `${orecchieTonde(INK, 10)}${testa('#F4F1EA')}<ellipse cx="39" cy="52" rx="7.5" ry="9.5" fill="${INK}" transform="rotate(-15 39 52)"/><ellipse cx="61" cy="52" rx="7.5" ry="9.5" fill="${INK}" transform="rotate(15 61 52)"/>${occhi(51, 11, 2.8, '#fff')}${naso(63)}${bocca(69)}`,
  cane: () => `<ellipse cx="25" cy="50" rx="9" ry="19" fill="#8a5a2e" ${st} transform="rotate(15 25 50)"/><ellipse cx="75" cy="50" rx="9" ry="19" fill="#8a5a2e" ${st} transform="rotate(-15 75 50)"/>${testa('#D9A35F')}${muso('#f3dcb8', 65, 12, 9)}${occhi(51)}${naso(61)}<path d="M50 64 V68 M44 68 q6 5 12 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
  leone: () => `${Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6; return `<circle cx="${(50 + 31 * Math.cos(a)).toFixed(1)}" cy="${(55 + 31 * Math.sin(a)).toFixed(1)}" r="11" fill="#C9722E" ${st}/>`; }).join('')}${testa('#F0B33C', 26, 55)}${occhi(51)}${muso('#fbe3a8', 64, 10, 7)}${naso(61)}`,
  topo: () => `${orecchieTonde('#B8B8C8', 15, '#f4c7d0')}${testa('#B8B8C8', 25, 58)}${occhi(54, 9, 3.6)}<circle cx="50" cy="66" r="4" fill="#e57a8a" ${st}/>${baffi(66)}`,
  pecora: () => `${Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5; return `<circle cx="${(50 + 28 * Math.cos(a)).toFixed(1)}" cy="${(54 + 26 * Math.sin(a)).toFixed(1)}" r="11" fill="#fff" ${st}/>`; }).join('')}<ellipse cx="50" cy="58" rx="18" ry="21" fill="#5b4a42" ${st}/>${occhi(54, 8, 3.4, '#fff')}<path d="M45 68 q5 4 10 0" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,
  riccio: () => `${Array.from({ length: 9 }, (_, k) => { const a = Math.PI * (1.0 + k * 0.125); const c = Math.cos, s = Math.sin; return `<path d="M${(50 + 22 * c(a - 0.18)).toFixed(1)} ${(56 + 22 * s(a - 0.18)).toFixed(1)} L${(50 + 42 * c(a)).toFixed(1)} ${(56 + 42 * s(a)).toFixed(1)} L${(50 + 22 * c(a + 0.18)).toFixed(1)} ${(56 + 22 * s(a + 0.18)).toFixed(1)}Z" fill="#5a3f2e" ${st}/>`; }).join('')}${testa('#d9b48c', 25, 58)}${occhi(54, 9, 3.6)}${naso(64)}`,
  maiale: () => `${orecchiePunta('#f4a6b4', '#e07f92')}${testa('#f4a6b4')}<ellipse cx="50" cy="64" rx="11" ry="8" fill="#ee8fa1" ${st}/><circle cx="46" cy="64" r="2.2" fill="${INK}"/><circle cx="54" cy="64" r="2.2" fill="${INK}"/>${occhi(50)}`,
  mucca: () => `<path d="M30 34 q-8 -12 -2 -18 M70 34 q8 -12 2 -18" fill="none" stroke="#e9dcc0" stroke-width="6" stroke-linecap="round"/><ellipse cx="22" cy="44" rx="10" ry="6" fill="#fff" ${st}/><ellipse cx="78" cy="44" rx="10" ry="6" fill="#fff" ${st}/>${testa('#fff')}<path d="M30 40 q10 -4 14 6 q-6 8 -16 2Z" fill="${INK}"/>${muso('#f4b8c0', 67, 15, 10)}<circle cx="45" cy="67" r="2.4" fill="${INK}"/><circle cx="55" cy="67" r="2.4" fill="${INK}"/>${occhi(51)}`,
  pinguino: () => `${testa('#2b3440', 28)}<path d="M50 38 C30 38 30 66 50 82 C70 66 70 38 50 38Z" fill="#fff"/>${occhi(52, 9, 3.6)}<path d="M44 60 L56 60 L50 68Z" fill="#FFB02E" ${st}/>${guance()}`,
  tigre: () => `${orecchieTonde('#F28C28', 9, '#fff')}${testa('#F28C28')}<path d="M50 30 V40 M40 32 L43 40 M60 32 L57 40 M23 52 H32 M24 60 H33 M77 52 H68 M76 60 H67" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>${muso('#fff', 65, 12, 8)}${occhi(50)}${naso(61)}`,
  koala: () => `<circle cx="24" cy="38" r="14" fill="#a7aeb6" ${st}/><circle cx="76" cy="38" r="14" fill="#a7aeb6" ${st}/><circle cx="24" cy="38" r="7" fill="#e9dfe6"/><circle cx="76" cy="38" r="7" fill="#e9dfe6"/>${testa('#a7aeb6')}${occhi(50, 11, 3.6)}<ellipse cx="50" cy="61" rx="7" ry="9" fill="#3a3f47" ${st}/>`,
  scimmia: () => `<circle cx="22" cy="54" r="9" fill="#9b6a43" ${st}/><circle cx="78" cy="54" r="9" fill="#9b6a43" ${st}/>${testa('#9b6a43')}<path d="M50 40 C34 36 30 52 38 58 C30 66 38 80 50 80 C62 80 70 66 62 58 C70 52 66 36 50 40Z" fill="#f0d3ad" ${st}/>${occhi(52, 8, 3.6)}${bocca(70)}`,
  pulcino: () => `<path d="M46 30 q4 -10 8 0" fill="#FFD23F" ${st}/>${testa('#FFD23F', 28)}${occhi(52)}<path d="M43 60 L57 60 L50 68Z" fill="#FF8A3D" ${st}/>${guance('#ff7a5a')}`,
  lupo: () => `${orecchiePunta('#7d8794', '#d9dde3')}${testa('#7d8794')}<path d="M30 58 Q50 90 70 58 Q60 64 50 64 Q40 64 30 58Z" fill="#e6e9ed"/>${occhi(50, 11, 3.8)}${naso(64)}`,
  cervo: () => `<path d="M34 34 L26 14 M28 22 L18 18 M30 26 L22 28 M66 34 L74 14 M72 22 L82 18 M70 26 L78 28" stroke="#8a5a2e" stroke-width="4" stroke-linecap="round"/>${orecchiePunta('#c08552')}${testa('#c08552')}${muso('#f3dcb8', 65, 11, 9)}${occhi(51)}${naso(62)}<circle cx="38" cy="40" r="2.5" fill="#fff"/><circle cx="62" cy="42" r="2" fill="#fff"/>`,
  tartaruga: () => `<path d="M24 50 Q50 18 76 50Z" fill="#4f9a5a" ${st}/><path d="M38 40 L50 32 L62 40 M44 50 L50 32 L56 50" fill="none" stroke="#2f6d3a" stroke-width="2.5"/>${testa('#8fcf86', 22, 62)}${occhi(60, 8, 3.4)}${bocca(70)}`,
  polpo: () => `${[26, 38, 50, 62, 74].map((x) => `<path d="M${x} 60 q-4 10 3 17" fill="none" stroke="#c86bd6" stroke-width="7" stroke-linecap="round"/>`).join('')}<ellipse cx="50" cy="46" rx="29" ry="25" fill="#c86bd6" ${st}/>${occhi(48, 10, 4)}${bocca(58)}<circle cx="33" cy="56" r="4" fill="#ffb3d9" opacity=".55"/><circle cx="67" cy="56" r="4" fill="#ffb3d9" opacity=".55"/>`,
  ape: () => `<ellipse cx="30" cy="26" rx="10" ry="13" fill="#dff1ff" ${st} transform="rotate(-30 30 26)"/><ellipse cx="70" cy="26" rx="10" ry="13" fill="#dff1ff" ${st} transform="rotate(30 70 26)"/>${testa('#FFC83D')}<path d="M26 46 H74 M24 62 H76" stroke="${INK}" stroke-width="6"/>${occhi(54, 10, 3.6)}${bocca(70)}`,
};

/** Il disegno di un animale (contenuto SVG, viewBox 0 0 100 100), o '' se l'id non c'è. */
export const disegnoAnimale = (id) => (DISEGNI[id] ? DISEGNI[id]() : '');

/** L'SVG intero, solo per l'occhio. classe: per le misure (la pedina lo stringe al suo tondo). */
export const animaleSVG = (id, { classe = 'animale' } = {}) => (DISEGNI[id] ? `<svg class="${classe}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${DISEGNI[id]()}</svg>` : '');

export { ANIMALI };
