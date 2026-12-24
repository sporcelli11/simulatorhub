// Desco che si racconta da solo (richiesta di Sergio del 22/12/2026): chi non lo conosce deve capire in pochi secondi che
// cos'è, come si collega alla TV, come si gioca con il telefono, quali giochi ci sono e perché provarlo. Qui ci sono i
// pezzi dell'Inizio: la scena della testata, «Come si gioca» in tre passi, «Perché Desco», «Si gioca anche così»; la guida
// intera è in guida.js. Solo HTML: funziona anche prima che parta il programma (pagine.js).
// Regola delle immagini: le schermate sono vere (public/racconto/, tools/e2e/foto-racconto.mjs), tutte della stessa
// partita di Cucù, e ogni telefono mostra la schermata di chi lo tiene in mano. Le persone sono disegnate e si vedono di
// spalle: nessuna foto finta. Il perché delle scelte: docs/gaming-hub/presentazione.md.
import { ICON } from './icons.js';
import { giochiDi, SCAFFALI_PRONTI } from '../../../games/catalog.js';

const INK = '#2A1710', LEGNO = '#1B0E09', ORO = '#F2B33D', AVORIO = '#FFF8EA', PELLE = '#F0C39A';
const file = (nome) => `/racconto/${nome}.webp`;
/** Una schermata vera, nell'HTML: si scarica quando serve. */
export const foto = (nome, alt = '') => `<img src="${file(nome)}" alt="${alt}" ${nome.startsWith('tv') ? 'width="800" height="450"' : 'width="300" height="610"'} loading="lazy" decoding="async">`;
/** La TV e il telefono con dentro una schermata vera (racconto.css). */
export const tvVera = (nome, alt) => `<span class="ra-tv">${foto(nome, alt)}</span>`;
export const telVero = (nome, alt, sopra = '') => `<span class="ra-tel">${foto(nome, alt)}${sopra}</span>`;
/** «Scegli il gioco» con il dito sul pulsante «Gioca» della prima locandina. */
export const telScegli = () => telVero('tel-giochi', '', '<span class="ra-tocco"></span>');

// ---------- i disegni: persone di spalle, TV e telefoni con le schermate vere ----------
const tvSVG = (x, y, w, dentro) => { const h = w * 9 / 16; return `<rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" rx="9" fill="${LEGNO}"/><svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 640 360">${dentro}</svg>`; };
const schermoTV = (nome, classe = '') => `<image${classe ? ` class="${classe}"` : ''} href="${file(nome)}" width="640" height="360"/>`;
/** Un telefono largo w con la schermata, e la mano che lo tiene. */
function telSVG(x, y, w, giro, dentro, pelle = PELLE, mano = true){
  const h = w * 2.034;
  return `<g transform="translate(${x} ${y}) rotate(${giro} ${w / 2} ${h / 2})">${mano ? `<path d="M${-w * .16} ${h * .62}q${-w * .06} ${h * .3} ${w * .3} ${h * .46}h${w * .5}q${w * .4} ${-h * .14} ${w * .36} ${-h * .46}z" fill="${pelle}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` : ''}
    <rect x="${-w * .06}" y="${-w * .06}" width="${w * 1.12}" height="${h + w * .12}" rx="${w * .17}" fill="${LEGNO}"/><svg width="${w}" height="${h}" viewBox="0 0 300 610">${dentro}</svg><rect x="${-w * .03}" y="${-w * .03}" width="${w * 1.06}" height="${h + w * .06}" rx="${w * .14}" fill="none" stroke="${LEGNO}" stroke-width="${w * .07}"/><rect x="${-w * .06}" y="${-w * .06}" width="${w * 1.12}" height="${h + w * .12}" rx="${w * .17}" fill="none" stroke="${AVORIO}" stroke-opacity=".4" stroke-width="1.2"/>
    ${mano ? `<path d="M${w * 1.13} ${h * .7}q${-w * .02} ${h * .12} ${-w * .24} ${h * .13}q${-w * .14} 0 ${-w * .08} ${-h * .055}q${w * .09} ${-h * .02} ${w * .14} ${-h * .1}z" fill="${pelle}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` : ''}</g>`;
}
const schermoTel = (nome, classe = '') => `<image${classe ? ` class="${classe}"` : ''} href="${file(nome)}" width="300" height="610"/>`;
/** Il telefono che inquadra il QR della TV: la fotocamera vede la TV vera, con i quattro angoli del mirino. */
const mirino = (classe = '') => `<g${classe ? ` class="${classe}"` : ''}><rect width="300" height="610" fill="#0B0F0E"/><svg y="70" width="300" height="430" viewBox="275 3 196 281" preserveAspectRatio="xMidYMid slice"><image href="${file('tv-entra')}" width="640" height="360"/></svg>
  <path d="M42 180v-46h46M212 134h46v46M258 344v46h-46M88 390H42v-46" fill="none" stroke="${ORO}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="150" cy="556" r="30" fill="none" stroke="#fff" stroke-width="7"/><circle cx="150" cy="556" r="19" fill="#fff"/></g>`;
const braccio = (d, maglia) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="23" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${maglia}" stroke-width="18.5" stroke-linecap="round"/>`;
/** Una persona di spalle: x è il centro, y la base delle spalle. chi: nonna, papa, ragazza, bimbo. */
const TESTE = {
  nonna: `<circle cx="0" cy="-109" r="12" fill="#D9D4CC" stroke="${INK}" stroke-width="2.2"/><path d="M-7 -112q7-6 14 0M-8 -106q8-5 16 0" fill="none" stroke="#A8A198" stroke-width="1.8"/><path d="M-24 -76c-2-34 50-34 48 0c0 20-10 29-24 29s-24-9-24-29z" fill="#D9D4CC" stroke="${INK}" stroke-width="2.2"/><path d="M-14 -90q14-13 28 0M-17 -78q17-15 34 0M-14 -65q14-11 28 0" fill="none" stroke="#A8A198" stroke-width="1.8"/>`,
  papa: `<path d="M-22 -74c0-32 44-32 44 0c0 20-9 29-22 29s-22-9-22-29z" fill="${PELLE}" stroke="${INK}" stroke-width="2.2"/><path d="M-24 -72c-5-42 53-42 48 0c-3 9-9 12-24 12s-21-3-24-12z" fill="#4A2F1F" stroke="${INK}" stroke-width="2.2"/>`,
  ragazza: `<path d="M-25 -76c-3-37 53-37 50 0c1 22 5 30 6 42c-14 9-48 9-62 0c1-12 5-20 6-42z" fill="#8C3B1E" stroke="${INK}" stroke-width="2.2"/><path d="M-12 -92c-6 18-6 38-9 54M2 -96c1 20 0 40 1 58M14 -90c5 16 5 34 9 50" fill="none" stroke="#6B2A14" stroke-width="1.8"/>`,
  bimbo: `<path d="M-22 -74c0-32 44-32 44 0c0 20-9 29-22 29s-22-9-22-29z" fill="${PELLE}" stroke="${INK}" stroke-width="2.2"/><path d="M-24 -70c-6-44 54-44 48 0c-2 6-5 9-9 10l-4-5-5 7-6-6-6 6-5-7-4 5c-4-1-7-4-9-10z" fill="#B5762E" stroke="${INK}" stroke-width="2.2"/>`,
};
const CAPPELLO = `<path d="M-25 -82c0-30 30-46 46-30c10 9 12 20 14 30l-8 2c-3-8-7-12-11-14c3 6 5 12 5 16z" fill="#C8362B" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><rect x="-28" y="-87" width="56" height="13" rx="6.5" fill="${AVORIO}" stroke="${INK}" stroke-width="2.2"/><circle cx="33" cy="-77" r="7" fill="${AVORIO}" stroke="${INK}" stroke-width="2.2"/>`;
const persona = (chi, x, y, maglia, { scala = 1, cappello = false } = {}) => `<g transform="translate(${x} ${y}) scale(${scala})"><rect x="-10" y="-54" width="20" height="26" fill="${PELLE}" stroke="${INK}" stroke-width="2.2"/><circle cx="-23.5" cy="-70" r="5" fill="${PELLE}" stroke="${INK}" stroke-width="2"/><circle cx="23.5" cy="-70" r="5" fill="${PELLE}" stroke="${INK}" stroke-width="2"/>
  <path d="M-48 12c0-34 10-45 34-49q14 9 28 0c24 4 34 15 34 49z" fill="${maglia}" stroke="${INK}" stroke-width="2.4"/>${TESTE[chi]}${cappello ? CAPPELLO : ''}</g>`;

/** La scena della testata: la famiglia davanti alla TV. Prima inquadrano il QR, poi il tavolo è sulla TV e ognuno ha la
 *  sua carta sul telefono (le due immagini si danno il cambio in racconto.css; ferme, si vede la partita). */
export const scenaFamiglia = ({ feste = false } = {}) => `<svg class="ra-famiglia" viewBox="0 0 400 236" aria-hidden="true" focusable="false">
  <rect x="104" y="163" width="192" height="11" rx="3" fill="#6B3F22" stroke="${INK}" stroke-width="2"/><rect x="180" y="152" width="40" height="12" fill="${LEGNO}"/>
  ${tvSVG(72, 10, 256, `${schermoTV('tv-tavolo', 'ra-gioca')}${schermoTV('tv-entra', 'ra-inquadra')}`)}
  <g class="ra-inquadra ra-raggi"><path d="M218 68 L60 112" stroke="${ORO}" stroke-width="3" stroke-dasharray="7 6" fill="none"/></g>
  ${braccio('M62 226 Q34 226 36 208', '#5B3A86')}${persona('nonna', 98, 236, '#5B3A86')}${telSVG(6, 92, 54, -5, `${schermoTel('tel-nonna', 'ra-gioca')}${mirino('ra-inquadra')}`)}
  ${persona('bimbo', 200, 244, '#E0A12C', { scala: .8, cappello: feste })}
  ${braccio('M338 226 Q366 226 364 208', '#1F57C3')}${persona('papa', 302, 236, '#1F57C3')}${telSVG(340, 92, 54, 5, `${schermoTel('tel-marco', 'ra-gioca')}${schermoTel('tel-tavolo', 'ra-inquadra')}`)}
</svg>`;

// ---------- «Come si gioca», in tre passi ----------
/** I tre passi: [titolo, testo, disegno]. Si parte dal telefono perché molte TV non hanno un browser (Sergio, 22/12). */
const PASSI = [
  ['Scegli un gioco sul telefono', 'Apri desco.games e tocca il gioco.',
    telScegli],
  ['Porta il tavolo sulla TV', 'Tocca «Collega la TV» e trasmetti. Oppure apri desco.games/tv sulla TV e inquadra il QR.',
    () => `${tvVera('tv-collega')}${telVero('tel-collega-tv')}`],
  ['Giocate ognuno dal proprio telefono', 'Gli altri entrano con il QR. Sulla TV c’è il tavolo, sul telefono le tue carte.',
    () => `${tvVera('tv-tavolo')}${['nonna', 'marco', 'giulia'].map((n) => telVero(`tel-${n}`)).join('')}`],
];
export const passiHTML = () => `<ol class="passi-veri">${PASSI.map(([titolo, testo, disegno], i) => `<li class="passo-vero"><span class="ra-quadro ra-q${i + 1}" aria-hidden="true">${disegno()}</span><span class="passo-testo"><b>${titolo}</b><span>${testo}</span></span></li>`).join('')}</ol>`;

// ---------- «Perché Desco» ----------
const pronti = () => SCAFFALI_PRONTI.flatMap(giochiDi).filter((g) => g.stato === 'gioca');
const joypad = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M6 0h22c7 0 9 18 4 19c-4 1-5-5-8-5H10c-3 0-4 6-8 5C-3 18-1 0 6 0z" fill="${c}" stroke="${INK}" stroke-width="1.8"/><path d="M8 4v6M5 7h6" stroke="#fff" stroke-width="2"/><circle cx="25" cy="7" r="2.4" fill="#fff"/></g>`;
const DA_SOLI = `<svg viewBox="0 0 150 96" aria-hidden="true" focusable="false">${[['ragazza', 26, '#7B3F61'], ['papa', 75, '#1F7272'], ['bimbo', 124, '#B4531B']].map(([chi, x, c]) => `${persona(chi, x, 88, c, { scala: .5 })}<g transform="translate(${x - 8} 4)"><rect width="16" height="28" rx="3" fill="${LEGNO}"/><rect x="2" y="3" width="12" height="21" rx="1.5" fill="#99CCFF"/></g>`).join('')}</svg>`;
const CONSOLE = `<svg viewBox="0 0 150 96" aria-hidden="true" focusable="false"><rect x="38" y="4" width="74" height="44" rx="4" fill="${LEGNO}"/><rect x="42" y="8" width="66" height="36" fill="#3A7BE0"/><rect x="56" y="52" width="38" height="9" rx="2" fill="#F1E8D6" stroke="${INK}" stroke-width="1.8"/>${joypad(4, 70, '#6A4C9C')}${joypad(40, 70, '#C8362B')}${joypad(76, 70, '#1F7272')}${joypad(112, 70, '#B07A12')}</svg>`;
const CON_DESCO = `<svg viewBox="0 0 150 96" aria-hidden="true" focusable="false">${tvSVG(32, 7, 86, schermoTV('tv-tavolo'))}${telSVG(12, 36, 25, -6, schermoTel('tel-nonna'), PELLE, false)}${telSVG(62, 42, 25, 0, schermoTel('tel-giulia'), PELLE, false)}${telSVG(113, 36, 25, 6, schermoTel('tel-marco'), PELLE, false)}</svg>`;
const CONFRONTO = [
  [DA_SOLI, 'Un gioco sul telefono', 'Ognuno guarda il suo schermo.'],
  [CONSOLE, 'Una console', 'Servono la console e un controller a testa.'],
  [CON_DESCO, 'Desco', 'Guardate tutti la TV e giocate con i telefoni che avete già.'],
];
/** I motivi per provarlo: solo cose vere e controllabili, con i numeri presi dal catalogo. */
export function motivi(){
  const list = pronti(), max = Math.max(...list.flatMap((g) => (String(g.giocatori || '').match(/\d+/g) || []).map(Number)));
  return [
    ['carte', `${list.length} giochi`, 'Di carte, da tavolo e di Natale.'],
    ['persone', `Fino a ${max} persone`, 'Alla Tombola e al Quiz delle feste.'],
    ['mondo', 'Niente da installare', 'Si gioca dal browser del telefono.'],
    ['occhio', 'Le tue carte le vedi solo tu', 'Sulla TV restano coperte.'],
    ['regole', 'Impari le regole giocando', 'Il giro di prova spiega una mossa alla volta.'],
    ['condividi', 'Anche chi è lontano', 'Può entrare con il link che gli invii.'],
  ];
}
export const percheHTML = () => `<section class="perche" aria-labelledby="perche-t"><h2 class="vetrina-titolo" id="perche-t">Perché Desco</h2>
    <ul class="confronto">${CONFRONTO.map(([d, t, s], i) => `<li${i === 2 ? ' class="su"' : ''}><span class="confronto-disegno">${d}</span><span><b>${t}</b><span>${s}</span></span></li>`).join('')}</ul>
    <ul class="motivi">${motivi().map(([ico, t, s]) => `<li>${ICON[ico]}<b>${t}</b><span>${s}</span></li>`).join('')}</ul></section>`;

// ---------- «Si gioca anche così» ----------
const manica = (x, y, giro, c) => `<g transform="translate(${x} ${y}) rotate(${giro})"><path d="M-9 60V26q0-8 9-8t9 8v34z" fill="${c}" stroke="${INK}" stroke-width="2"/><path d="M-8 24q-3-14 8-15t8 15z" fill="${PELLE}" stroke="${INK}" stroke-width="2"/></g>`;
/** Quattro amici intorno al tavolo, visto dall'alto: senza TV il tavolo si vede su ogni telefono. */
const SENZA_TV = () => `<svg viewBox="0 0 320 180" aria-hidden="true" focusable="false"><rect width="320" height="180" fill="#12594A"/><rect x="34" y="16" width="252" height="148" rx="26" fill="#A9713F" stroke="${INK}" stroke-width="3"/><path d="M52 52h216M46 92h228M52 130h216" stroke="#8C5A2E" stroke-width="2" opacity=".6"/>
  <g stroke="${INK}" stroke-width="2"><circle cx="112" cy="50" r="17" fill="${AVORIO}"/><path d="M112 35l4 10 10-1-7 8 5 9-11-3-9 6 1-11-9-6 11-2z" fill="${ORO}"/><circle cx="214" cy="126" r="9" fill="#F08A24"/><circle cx="230" cy="133" r="9" fill="#F08A24"/><circle cx="226" cy="118" r="9" fill="#F08A24"/><circle cx="212" cy="46" r="10" fill="#99CCFF"/><circle cx="108" cy="132" r="10" fill="#C8362B"/></g>
  ${manica(160, 146, 0, '#1F57C3')}${telSVG(142, 88, 36, 0, schermoTel('tel-marco'), PELLE, false)}${manica(160, 34, 180, '#7B3F61')}${telSVG(142, 9, 36, 180, schermoTel('tel-giulia'), PELLE, false)}
  ${manica(46, 90, 90, '#5B3A86')}${telSVG(62, 53, 36, 90, schermoTel('tel-nonna'), PELLE, false)}${manica(274, 90, -90, '#E0A12C')}${telSVG(222, 53, 36, -90, schermoTel('tel-leo'), PELLE, false)}</svg>`;
const finestra = (x, y) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="2"><rect width="38" height="44" rx="3" fill="#1B2A52"/><path d="M19 0v44M0 22h38" stroke="${AVORIO}" stroke-width="3"/><g fill="#fff" stroke="none"><circle cx="8" cy="10" r="1.8"/><circle cx="28" cy="14" r="1.8"/><circle cx="11" cy="33" r="1.8"/><circle cx="30" cy="36" r="1.8"/></g></g>`;
/** La nonna a casa sua e il resto della famiglia davanti alla TV: la stessa partita, lo stesso momento. */
const LONTANI = () => `<svg viewBox="0 0 320 180" aria-hidden="true" focusable="false"><rect width="320" height="180" fill="#1D3358"/><path d="M0 0h138l-22 180H0z" fill="#8A4A24"/>${finestra(14, 14)}
  ${tvSVG(156, 14, 146, schermoTV('tv-tavolo'))}
  ${braccio('M92 176 Q106 172 104 158', '#5B3A86')}${persona('nonna', 44, 184, '#5B3A86', { scala: .9 })}${telSVG(74, 58, 46, 4, schermoTel('tel-nonna'))}
  ${persona('ragazza', 184, 186, '#7B3F61', { scala: .72 })}${persona('papa', 240, 186, '#1F57C3', { scala: .76 })}${telSVG(272, 96, 36, 5, schermoTel('tel-marco'))}
  <path d="M138 0l-22 180" stroke="${AVORIO}" stroke-width="5"/></svg>`;
const MODI_DI_GIOCARE = [
  [SENZA_TV, 'Senza TV, intorno a un tavolo', 'Il tavolo si vede su ogni telefono.'],
  [LONTANI, 'Ognuno a casa sua', 'Invia il link e giocate insieme.'],
];
export const modiHTML = () => `<section class="modi-giocare" aria-labelledby="modi-t"><h2 class="vetrina-titolo" id="modi-t">Si gioca anche così</h2>
    <ul>${MODI_DI_GIOCARE.map(([d, t, s]) => `<li>${d()}<b>${t}</b><span>${s}</span></li>`).join('')}</ul></section>`;
