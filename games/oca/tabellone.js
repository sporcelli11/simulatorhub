// Gioco dell'oca · il tabellone disegnato: un paesaggio italiano sotto la neve con la strada a spirale in mezzo (il
// borgo della partenza, il ponte, la locanda, il pozzo, il labirinto, la prigione, il cimitero con lo scheletro che
// saluta, il giardino dell'arrivo). Disegni nostri, da zero; niente immagini di altri. Solo SVG fermo: diventa una sola
// immagine (data:), così la TV lo disegna una volta e poi muove soltanto le pedine. I numeri e «Via» non sono qui,
// perché un'immagine non può usare i caratteri della pagina: li scrive ui.js sopra.
// I disegni delle caselle servono anche alla strada del telefono (ui.js): sono centrati sullo zero, alti circa 100.

const INK = '#1d2320', NEVE = '#ffffff', LEGNO = '#8a5a34', PIETRA = '#cfc6b8', ROSSO = '#c8362b', ORO = '#f2b33d', VERDE = '#2f7a4e';
const tratto = (w) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const T = tratto(2.6);
const punto = (x, y, r = 3.6, f = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const PUNTI = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const dadino = (n, x, y, g, l = 40) => `<g transform="translate(${x} ${y}) rotate(${g})"><rect x="${-l / 2}" y="${-l / 2}" width="${l}" height="${l}" rx="${l * .2}" fill="#fffdf8" ${T}/>${PUNTI[n].map((k) => punto((k % 3 - 1) * l * .27, (Math.floor(k / 3) - 1) * l * .27, l * .085)).join('')}</g>`;
const abete = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-4 0V-10H4V0Z" fill="${LEGNO}" ${T}/><path d="M0 -74L15 -50H8L23 -30H13L29 -8H-29L-13 -30H-23L-8 -50H-15Z" fill="${VERDE}" ${T}/><path d="M0 -74L15 -50Q8 -54 3 -50Q-4 -46 -8 -52L-15 -50ZM8 -50M23 -30Q14 -36 7 -30Q-2 -25 -9 -32Q-16 -34 -23 -30L-13 -43Q0 -38 13 -43Z" fill="${NEVE}"/></g>`;
const casa = (x, y, w, h, muro, { tetto = '#a5452f', luci = 2, porta = true } = {}) => {
  const c = Array.from({ length: luci }, (_, i) => `<rect x="${x + w * (i + .5) / luci - 5}" y="${y - h + 12}" width="10" height="12" rx="1.5" fill="#ffd66b" ${tratto(2)}/>`).join('');
  return `<path d="M${x} ${y}V${y - h}H${x + w}V${y}Z" fill="${muro}" ${T}/>${c}${porta ? `<path d="M${x + w / 2 - 6} ${y}V${y - 13}Q${x + w / 2} ${y - 20} ${x + w / 2 + 6} ${y - 13}V${y}Z" fill="${LEGNO}" ${tratto(2)}/>` : ''}
    <path d="M${x - 6} ${y - h + 2}L${x + w / 2} ${y - h - w * .42}L${x + w + 6} ${y - h + 2}Z" fill="${tetto}" ${T}/><path d="M${x + 3} ${y - h - 6}L${x + w / 2} ${y - h - w * .42}L${x + w - 3} ${y - h - 6}Q${x + w * .75} ${y - h - 2} ${x + w * .62} ${y - h - 7}Q${x + w * .45} ${y - h - 13} ${x + w * .3} ${y - h - 6}Q${x + w * .15} ${y - h - 1} ${x + 3} ${y - h - 6}Z" fill="${NEVE}"/>`;
};

/** I disegni delle caselle speciali, centrati sullo zero (circa da −50 a 50 in altezza). */
export const DISEGNI = Object.freeze({
  oca: `<path d="M-8 32L-11 45H-20M-11 45H-3M9 31L10 45H1M10 45H19" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8 32L-11 45H-20M-11 45H-3M9 31L10 45H1M10 45H19" fill="none" stroke="#f28c38" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-32 6L-48 -7L-44 14C-40 28 -26 35 -8 35C14 35 31 24 31 3C31 -8 28 -18 33 -26C40 -34 36 -47 25 -48C14 -49 9 -40 11 -29C12 -20 11 -14 3 -10C-10 -14 -24 -8 -32 6Z" fill="#ffffff" ${T}/>
    <path d="M-25 8C-14 -3 6 -2 16 8C8 25 -16 27 -25 8Z" fill="#dfe6ec" ${T}/><path d="M36 -42L50 -36L35 -32Z" fill="#f28c38" ${tratto(2.2)}/>${punto(27, -38, 2.7)}
    <path d="M10 -25Q21 -18 32 -25L31 -16Q20 -10 11 -16Z" fill="${ROSSO}" ${tratto(2.2)}/><path d="M13 -18L-5 -20L-7 -10L13 -11Z" fill="${ROSSO}" ${tratto(2.2)}/>`,
  ponte: `<path d="M-68 34Q-50 24 -34 34T0 34T34 34T68 34V46Q50 38 34 46T0 46T-34 46T-68 46Z" fill="#6fb4dc"/><path d="M-60 40Q-46 33 -32 40M-6 42Q8 35 22 42M36 38Q48 32 60 39" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M-66 30V6Q0 -46 66 6V30H42Q36 -6 0 -6Q-36 -6 -42 30Z" fill="${PIETRA}" ${T}/><path d="M-66 6Q0 -46 66 6V-3Q0 -56 -66 -3Z" fill="#e6dfd2" ${T}/>
    <path d="M-66 -4Q0 -58 66 -4Q48 -8 32 -20Q0 -34 -30 -20Q-50 -8 -66 -4Z" fill="${NEVE}"/><path d="M-50 12L-46 24M-30 -2L-22 6M-10 -18V-7M12 -18V-7M31 -2L23 6M51 12L46 24" stroke="${INK}" stroke-width="2" opacity=".55" stroke-linecap="round"/>`,
  locanda: `<path d="M22 -36V-50H34V-28" fill="#b9654a" ${T}/><path d="M20 -50H36" stroke="${NEVE}" stroke-width="5" stroke-linecap="round"/><path d="M28 -56Q20 -62 28 -68Q36 -74 30 -80" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <path d="M-34 44V-10H34V44Z" fill="#fff1d2" ${T}/><path d="M-44 -6L0 -46L44 -6Z" fill="#a5452f" ${T}/><path d="M-37 -13L0 -46L37 -13Q26 -9 18 -16Q6 -25 -6 -17Q-18 -8 -37 -13Z" fill="${NEVE}"/>
    <path d="M-10 44V22Q0 10 10 22V44Z" fill="${LEGNO}" ${T}/>${punto(6, 33, 1.8, ORO)}<path d="M-28 4H-14V20H-28ZM14 4H28V20H14Z" fill="#ffd257" ${T}/><path d="M-21 4V20M-28 12H-14M21 4V20M14 12H28" stroke="${INK}" stroke-width="1.8"/>
    <path d="M34 -2H50" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M39 2H55V20H39Z" fill="${ORO}" ${tratto(2.2)}/><path d="M43 7H49V15H43ZM49 9H52V13H49" fill="none" stroke="${INK}" stroke-width="1.9"/>`,
  pozzo: `<path d="M-26 -14V16M26 -14V16" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M-26 -14V16M26 -14V16" stroke="${LEGNO}" stroke-width="4" stroke-linecap="round"/><path d="M0 -18V-2" stroke="${INK}" stroke-width="2"/><path d="M-8 -3H8L6 11H-6Z" fill="#9fb4c4" ${tratto(2.2)}/>
    <path d="M-34 14V34Q-34 46 0 46Q34 46 34 34V14Z" fill="${PIETRA}" ${T}/><ellipse cx="0" cy="14" rx="34" ry="9" fill="#26313c" ${T}/><path d="M-34 25Q0 38 34 25M-20 33V44M4 36V46M22 32V42M-8 20V34M14 20V34" fill="none" stroke="${INK}" stroke-width="1.8" opacity=".55"/>
    <path d="M-42 -14L-22 -42H22L42 -14Z" fill="#a5452f" ${T}/><path d="M-37 -21L-22 -42H22L37 -21Q26 -15 14 -23Q0 -31 -13 -22Q-26 -15 -37 -21Z" fill="${NEVE}"/><path d="M-33 13Q-20 4 -9 7" fill="none" stroke="${NEVE}" stroke-width="5" stroke-linecap="round"/>`,
  labirinto: `<rect x="-47" y="-47" width="94" height="94" rx="10" fill="#f4f8fb" ${T}/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-8 38H-37V-37H37V38H10M-20 22V-20H20V6M20 22H-4V2H4" stroke="${INK}" stroke-width="14"/><path d="M-8 38H-37V-37H37V38H10M-20 22V-20H20V6M20 22H-4V2H4" stroke="${VERDE}" stroke-width="9"/><path d="M-8 36H-20M-37 30V20M-37 0V-14M-30 -38H-12M6 -38H24M36 -20V-6M36 14V26M-20 8V-6M-8 -21H8" stroke="#fff" stroke-width="4.5"/></g>`,
  prigione: `<path d="M-36 46V-26H36V46Z" fill="#b9b3c4" ${T}/><path d="M-42 -24V-46H-26V-36H-9V-46H9V-36H26V-46H42V-24Z" fill="#cbc6d6" ${T}/><path d="M-42 -46H-26M-9 -46H9M26 -46H42M-26 -36H-9M9 -36H26" stroke="${NEVE}" stroke-width="6" stroke-linecap="round"/>
    <path d="M-20 46V6Q-20 -14 0 -14Q20 -14 20 6V46Z" fill="#2b2a33" ${T}/><path d="M-10 -11V46M0 -14V46M10 -11V46M-20 16H20" stroke="#e8ebef" stroke-width="4" stroke-linecap="round"/><path d="M-32 -12H-26M27 6H33M-33 24H-27M26 28H33" stroke="${INK}" stroke-width="2" opacity=".5" stroke-linecap="round"/>`,
  scheletro: `<path d="M-64 46V6Q-64 -16 -42 -16Q-20 -16 -20 6V46Z" fill="#d6d2df" ${T}/><path d="M-63 -2Q-60 -17 -42 -17Q-24 -17 -21 -2Q-32 4 -42 -3Q-52 3 -63 -2Z" fill="${NEVE}"/><path d="M-42 8V28M-50 15H-34" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6V38M0 16H28M3 25H25M14 38L6 48M14 38L23 48M28 14L46 2L56 -22M0 14L-10 30" stroke="${INK}" stroke-width="10"/><path d="M14 6V38M0 16H28M3 25H25M14 38L6 48M14 38L23 48M28 14L46 2L56 -22M56 -22L50 -30M56 -22L58 -33M56 -22L65 -29M0 14L-10 30" stroke="#fffdf4" stroke-width="5"/></g>
    <path d="M14 -34C-4 -34 -10 -22 -8 -11C-7 -5 -3 -3 -1 -1V8H29V-1C31 -3 35 -5 36 -11C38 -22 32 -34 14 -34Z" fill="#fffdf4" ${T}/><ellipse cx="5" cy="-13" rx="5.4" ry="6.6" fill="${INK}"/><ellipse cx="23" cy="-13" rx="5.4" ry="6.6" fill="${INK}"/>${punto(7, -15, 1.8, '#fff')}${punto(25, -15, 1.8, '#fff')}<path d="M4 0Q14 7 24 0M9 1V5M14 3V7M19 1V5" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M-9 -24Q-4 -52 22 -50Q40 -48 44 -32Q36 -40 30 -36L36 -24Z" fill="${ROSSO}" ${T}/><path d="M-10 -22Q14 -34 37 -22" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M-10 -22Q14 -34 37 -22" fill="none" stroke="#fff" stroke-width="8.4" stroke-linecap="round"/><circle cx="45" cy="-29" r="6" fill="#fff" ${tratto(2.2)}/>`,
  arrivo: `<path d="M-6 44V32H6V44Z" fill="${LEGNO}" ${T}/><path d="M0 -38L22 -12H12L32 12H20L42 36H-42L-20 12H-32L-12 -12H-22Z" fill="${VERDE}" ${T}/><path d="M0 -38L22 -12Q12 -18 3 -12Q-8 -7 -22 -12ZM32 12Q20 4 8 11Q-4 17 -16 9Q-24 8 -32 12L-17 -6Q0 1 17 -6Z" fill="#fff"/>${[[-20, 27, ROSSO], [2, 24, ORO], [22, 27, '#8cc4ff'], [-4, 2, ROSSO]].map(([a, b, c]) => `<circle cx="${a}" cy="${b}" r="5" fill="${c}" ${tratto(2)}/>`).join('')}<path d="M0 -58L6 -45L20 -44L9 -35L13 -21L0 -29L-13 -21L-9 -35L-20 -44L-6 -45Z" fill="${ORO}" ${T}/>`,
  scambio: `<path d="M-38 -8Q-34 -36 0 -36H18V-50L46 -26L18 -2V-16H0Q-14 -16 -18 -8Z" fill="${ORO}" ${T}/><path d="M38 8Q34 36 0 36H-18V50L-46 26L-18 2V16H0Q14 16 18 8Z" fill="#8cc4ff" ${T}/>`,
  indietro: `<path d="M44 34H4Q-20 34 -20 8V-4H-40L-8 -44L24 -4H4V8Q4 12 8 12H44Z" transform="rotate(-90)" fill="#8cc4ff" ${T}/>`,
  via: `<path d="M-30 44V-24H30V44H15V6Q15 -8 0 -8Q-15 -8 -15 6V44Z" fill="#d9b48a" ${T}/><path d="M-35 -22V-40H-22V-31H-8V-40H8V-31H22V-40H35V-22Z" fill="#e6c59d" ${T}/><path d="M-35 -40H-22M-8 -40H8M22 -40H35" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  dadi26: dadino(6, -18, 12, -10, 46) + dadino(3, 22, -12, 12, 46),
  dadi53: dadino(5, -18, 12, -10, 46) + dadino(4, 22, -12, 12, 46),
});
/** La tinta della pietra di ogni casella (le oche verdi, le altre ognuna la sua). */
export const TINTE = Object.freeze({ oca: '#1e7462', ponte: '#bfe0f0', locanda: '#ffdc8f', pozzo: '#b7cde0', labirinto: '#cfe6bd', prigione: '#d9d3e6', scheletro: '#6a5490', dadi: '#ffb3a3', arrivo: '#ffd27a', via: '#e9d3b0' });
/** Il numero è chiaro sulle pietre scure. */
export const CHIARO = Object.freeze(['oca', 'scheletro']);
export const disegnoDi = (n, tipo) => (tipo === 'dadi' ? DISEGNI[`dadi${n}`] : DISEGNI[tipo]) || '';
const posa = (x, y, k, dentro, verso = 1) => `<g transform="translate(${x} ${y}) scale(${Math.round(k * verso * 1000) / 1000} ${Math.round(k * 1000) / 1000})">${dentro}</g>`;

/** Il segno che dice da che parte va la strada: due punte leggere sulla pietra, sotto la pedina. */
const verso = (c) => { const g = Math.round(Math.atan2(c.ped.ty, c.ped.tx) * 180 / Math.PI); return `<path d="M-12 -9L-3 0L-12 9M3 -9L12 0L3 9" transform="translate(${c.ped.x} ${c.ped.y}) rotate(${g})"/>`; };

/** Il giardino dell'arrivo: la siepe tonda con le luci, il cancello, l'albero addobbato e lo spiazzo per chi vince. */
function giardino({ x, y, r }){
  const luci = Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8 + .2; return `<circle cx="${Math.round(Math.cos(a) * 126)}" cy="${Math.round(Math.sin(a) * 126)}" r="6.5" fill="${[ORO, ROSSO, '#8cc4ff'][i % 3]}" stroke="${INK}" stroke-width="2"/>`; }).join('');
  const raggi = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, b = a + Math.PI / 12; return `M0 26L${Math.round(Math.cos(a) * 108)} ${Math.round(26 + Math.sin(a) * 84)}L${Math.round(Math.cos(b) * 108)} ${Math.round(26 + Math.sin(b) * 84)}Z`; }).join('');
  return posa(x, y, r / 138, `<circle r="136" fill="#eef5fa"/><circle r="126" fill="none" stroke="${INK}" stroke-width="27"/><circle r="126" fill="none" stroke="${VERDE}" stroke-width="22"/><path d="M-100 -84A130 130 0 0 1 -46 -123M-10 -132A132 132 0 0 1 60 -118M92 -94A130 130 0 0 1 128 -30M-129 -26A130 130 0 0 0 -128 24" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>${luci}
    <circle r="112" fill="#ffe3a3" stroke="${INK}" stroke-width="2.6"/><clipPath id="g"><circle r="111"/></clipPath><path d="${raggi}" fill="#ffd27a" clip-path="url(#g)"/>
    <path d="M-7 -10V-24H7V-10Z" fill="${LEGNO}" ${T}/><path d="M0 -112L26 -82H14L40 -52H26L54 -20H-54L-26 -52H-40L-14 -82H-26Z" fill="${VERDE}" ${T}/><path d="M0 -112L26 -82Q14 -88 4 -82Q-10 -76 -26 -82ZM40 -52Q26 -62 12 -54Q-4 -46 -18 -56Q-30 -58 -40 -52L-22 -73Q0 -64 22 -73Z" fill="#fff"/>
    <path d="M-34 -30Q0 -14 36 -34" fill="none" stroke="${ORO}" stroke-width="4" stroke-linecap="round"/>${[[-24, -34, ROSSO], [4, -24, '#8cc4ff'], [28, -32, ROSSO], [-8, -62, ORO], [14, -60, ROSSO]].map(([a, b, c]) => `<circle cx="${a}" cy="${b}" r="5.4" fill="${c}" stroke="${INK}" stroke-width="2"/>`).join('')}
    <path d="M0 -132L6 -119L20 -118L9 -109L13 -95L0 -103L-13 -95L-9 -109L-20 -118L-6 -119Z" fill="${ORO}" ${T}/><path d="M-46 -6H46L38 13L46 32H-46L-38 13Z" fill="${ROSSO}" ${T}/>
    <circle cx="0" cy="85" r="36" fill="#fffaf0" stroke="${ORO}" stroke-width="5"/>`);
}
/** Il pupazzo di neve. */
const pupazzo = (x, y, k) => posa(x, y, k, `<path d="M-16 -44L-38 -58M16 -44L38 -60" stroke="${LEGNO}" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="-20" r="25" fill="#fff" ${T}/><circle cx="0" cy="-60" r="18" fill="#fff" ${T}/><path d="M-13 -74H13V-94H-13Z" fill="#2b2a33" ${T}/><path d="M-20 -74H20" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M-13 -80H13" stroke="${ROSSO}" stroke-width="5"/>${punto(-6, -63, 2.4)}${punto(6, -63, 2.4)}<path d="M0 -58L15 -54L0 -52Z" fill="#f28c38" ${tratto(1.8)}/><path d="M-16 -46Q0 -36 16 -46" fill="none" stroke="${ROSSO}" stroke-width="7" stroke-linecap="round"/>${punto(0, -26, 2.6)}${punto(0, -14, 2.6)}`);
const monti = (x, y, k) => posa(x, y, k, `<path d="M-130 0L-78 -72L-52 -40L-8 -104L34 -46L62 -76L130 0Z" fill="#8fa9c6" ${T}/><path d="M-78 -72L-52 -40L-62 -34L-74 -44L-84 -34L-98 -44ZM-8 -104L34 -46L18 -52L6 -42L-6 -58L-20 -46L-40 -57ZM62 -76L92 -42L78 -46L66 -36L52 -48L44 -55Z" fill="#fff"/>`);

/** Il laghetto ghiacciato in mezzo alla strada: qui cadono i dadi. */
function laghetto(x0, y0, x1, y1){
  const r = (y1 - y0) / 2, w = x1 - x0;
  const riva = (k, f) => `<rect x="${x0 - k}" y="${y0 - k}" width="${w + 2 * k}" height="${y1 - y0 + 2 * k}" rx="${r + k}" fill="${f}"/>`;
  return `${riva(18, '#aac3d8')}${riva(13, '#ffffff')}${riva(0, '#a9d4ea')}<rect x="${x0 + 7}" y="${y0 + 9}" width="${w - 14}" height="${y1 - y0 - 12}" rx="${r - 8}" fill="#cfe9f5"/>
    <g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"><path d="M${x0 + 90} ${y0 + 58}Q${x0 + 170} ${y0 + 30} ${x0 + 250} ${y0 + 50}M${x1 - 260} ${y1 - 46}Q${x1 - 180} ${y1 - 26} ${x1 - 96} ${y1 - 60}M${x0 + 76} ${y1 - 74}Q${x0 + 116} ${y1 - 46} ${x0 + 168} ${y1 - 42}"/></g>`;
}
const canne = (x, y, k = 1) => posa(x, y, k, `<path d="M-10 0Q-12 -20 -18 -34M0 0V-46M10 0Q12 -18 20 -30" fill="none" stroke="#7d6a45" stroke-width="3.4" stroke-linecap="round"/><path d="M-18 -34L-21 -46M0 -46V-60M20 -30L25 -42" stroke="#6b3f22" stroke-width="7" stroke-linecap="round"/><path d="M-16 1Q0 -8 18 1Z" fill="#fff"/>`);

/** Il borgo da cui si parte: il campanile, le case e la porta con la strada che comincia. */
const borgo = (x, y, k) => posa(x, y, k, `<path d="M-44 0V-62H-16V0Z" fill="#e8dcc6" ${T}/><path d="M-36 -42V-52Q-30 -60 -24 -52V-42Z" fill="#26313c" ${tratto(2)}/><path d="M-49 -61L-30 -90L-11 -61Z" fill="#a5452f" ${T}/><path d="M-42 -71L-30 -90L-18 -71Q-24 -67 -29 -72Q-36 -67 -42 -71Z" fill="#fff"/><circle cx="-30" cy="-25" r="7.5" fill="#fff" ${tratto(2)}/><path d="M-30 -30V-25L-26 -23" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>${casa(-14, 0, 40, 26, '#f0b98a')}${casa(32, 0, 38, 20, '#f6d79a', { tetto: '#8f3f2c' })}`);
const porta = (x, y, k) => posa(x, y, k, `<path d="M-40 62V-34H40V62H20V8Q20 -10 0 -10Q-20 -10 -20 8V62Z" fill="#d9b48a" ${T}/><path d="M-46 -32V-52H-30V-42H-12V-52H12V-42H30V-52H46V-32Z" fill="#e6c59d" ${T}/><path d="M-46 -52H-30M-12 -52H12M30 -52H46" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`);

const tinta = (cs, col) => `<path d="${cs.map((c) => c.forma).join('')}" fill="${col}" stroke="${col}" stroke-width="5" stroke-linejoin="round"/>`;
/** Quanto è grande il disegno di ogni casella rispetto alla pista (la strada stretta del telefono li vuole più piccoli). */
const MISURE = { larga: { oca: .86, ponte: .98, scheletro: 1, labirinto: .98, locanda: 1.02, dadi: .92 }, alta: { oca: .82, ponte: .9, scheletro: .8, labirinto: .92, dadi: .92 },
  davanti: { oca: .84, ponte: .84, scheletro: .84, labirinto: .88, locanda: .98, pozzo: .96, prigione: .96, dadi: .88, arrivo: .8, via: .9 } };
/** La pista con le sue pietre: la neve ai lati, il fondo, le caselle, il verso di marcia. */
function pista(f, caselle){
  const k = f.alta / 112, chiare = caselle.filter((c) => !c.tipo), speciali = Object.keys(TINTE).map((t) => [t, caselle.filter((c) => c.tipo === t)]).filter(([, cs]) => cs.length);
  return `<path d="${f.asse}" fill="none" stroke="#a5bfd4" stroke-width="${f.alta + 18 * k}" stroke-linejoin="round" transform="translate(0 ${5 * k})"/><path d="${f.asse}" fill="none" stroke="#fff" stroke-width="${f.alta + 14 * k}" stroke-linejoin="round"/><path d="${f.asse}" fill="none" stroke="#5d4a3e" stroke-width="${f.alta + 2 * k}" stroke-linejoin="round"/>
    ${tinta(chiare.filter((c) => c.n % 2), '#faf5ea')}${tinta(chiare.filter((c) => !(c.n % 2)), '#efe3cb')}${speciali.map(([t, cs]) => tinta(cs, TINTE[t])).join('')}
    <g fill="none" stroke="#cdbb98" stroke-width="${tr(5 * k)}" stroke-linecap="round" stroke-linejoin="round">${chiare.map(verso).join('')}</g>`;
}
const tr = (x) => Math.round(x * 100) / 100;
const figure = (f, caselle) => caselle.filter((c) => c.tipo).map((c) => posa(c.dis.x, c.dis.y, f.alta / 112 * (MISURE[f.nome][c.tipo] || 1), disegnoDi(c.n, c.tipo), c.tipo === 'oca' || c.tipo === 'scheletro' ? c.dis.verso : 1)).join('');
/** La strada davanti a una pedina (strada.js, davanti): la pista e i disegni, da mettere in un SVG con le sue misure. */
export const trattoSVG = (f) => pista(f, f.caselle) + figure(f, f.caselle);

/** Il tabellone intero di una forma della strada (strada.js), in un SVG con le sue misure. */
export function tabelloneSVG(f){
  const pietre = f.caselle.slice(1), larga = f.nome === 'larga', k = f.alta / 112;
  const siepe = (l, col, w, da, a) => { const out = []; for (let s = da; s < a; s += 21 * k){ const p = f.punto(s, l); out.push(`M${p.x} ${p.y}h.01`); } return `<path d="${out.join('')}" stroke="${col}" stroke-width="${tr(w)}" stroke-linecap="round"/>`; };
  // la siepe sta fra un giro e l'altro, sul bordo interno della strada finché dentro c'è un altro giro
  const lato = -(f.passo / 2), [sDa, sA] = f.siepe;
  const fondo = larga
    ? `${monti(110, 92, .86)}${abete(38, 128, .8)}${abete(74, 104, .6)}${monti(1706, 96, .84)}${abete(1768, 138, .84)}${abete(1730, 112, .6)}${abete(1712, 752, .74)}${pupazzo(1758, 772, .78)}`
    : `${monti(58, 60, .5)}${abete(26, 84, .5)}${monti(664, 58, .5)}${abete(694, 84, .5)}${abete(640, 872, .5)}${pupazzo(684, 886, .52)}`;
  const mezzo = larga
    ? `${laghetto(520, 280, 1530, 516)}${canne(548, 512, .9)}${canne(1502, 306, .8)}${abete(486, 316, .72)}${abete(456, 298, .5)}${abete(470, 536, .8)}${abete(500, 540, .55)}${posa(1466, 470, .6, DISEGNI.oca, -1)}`
    : `${abete(236, 618, .8)}${abete(268, 626, .55)}${abete(414, 620, .72)}${pupazzo(330, 622, .62)}`;
  const v0 = f.via[0], v7 = f.via[7];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f.W} ${f.H}" width="${f.W}" height="${f.H}"><defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3d9ea"/><stop offset=".45" stop-color="#e3eef6"/><stop offset="1" stop-color="#d3e3ef"/></linearGradient></defs>
    <rect width="${f.W}" height="${f.H}" rx="${tr(36 * k)}" fill="url(#c)"/>${fondo}${pista(f, pietre)}
    <rect x="${tr(v0.x - f.ped * .62)}" y="${tr(v0.y - f.ped * .62)}" width="${tr(f.inizio - v0.x + f.ped * .62)}" height="${tr(v7.y - v0.y + f.ped * 1.24)}" rx="${tr(16 * k)}" fill="#e9d3b0" stroke="#5d4a3e" stroke-width="${tr(5 * k)}"/>
    ${siepe(lato, INK, 17 * k, sDa, sA)}${siepe(lato, VERDE, 12.5 * k, sDa, sA)}<g transform="translate(${tr(-1.5 * k)} ${tr(-3 * k)})">${siepe(lato, NEVE, 6 * k, sDa, sA)}</g>
    ${mezzo}${giardino(f.giardino)}${figure(f, pietre.slice(0, 62))}${larga ? borgo(50, 663, .8) : borgo(34, 796, .56)}${larga ? porta(290, 726, .94) : porta(226, 846, .72)}</svg>`;
}
/** Lo stesso, come indirizzo di un'immagine. Si prepara una volta sola per forma. */
const pronte = new Map();
export function tabelloneURL(f){
  if (!pronte.has(f.nome)) pronte.set(f.nome, `data:image/svg+xml,${encodeURIComponent(tabelloneSVG(f).replace(/\s*\n\s*/g, '')).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',')}`);
  return pronte.get(f.nome);
}
