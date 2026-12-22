// Desco · le locandine dei giochi di Natale (richiesta di Sergio del 22/12/2026: «non voglio card tutte identiche»).
// Ogni gioco ha la sua scena, con i colori e gli oggetti della sua arena (arene.js) e i disegni veri del gioco: il
// panariello e le palline della Tombola, l'orologio del Cucù, i cavalli del Cavadduzzu, le figure del Mercante… Si vedono
// nell'Inizio, nel catalogo e in testa alla pagina del gioco; le stesse scene fanno le anteprime dei link
// (tools/e2e/foto-sito.mjs). Solo disegno: aria-hidden, il nome e i dati stanno accanto, nella scheda (menu.js).
// La scena è larga 320 e alta 180 e riempie il riquadro («slice»): ciò che conta sta nei 220 al centro, così va bene
// anche nelle schede quasi quadrate. Le parti che si muovono hanno la classe lo-… (locandine.css).
import { oggettoArena } from './arene.js';
import { figurina } from './figurine.js';
import { cavalloSVG } from '../../../games/cavadduzzu/cavalli.js';
import { disegnoFigura } from '../../../games/mercante-in-rete/figure.js';

const INK = '#2A1710', AVORIO = '#FFF8EA', ORO = '#F2B33D', ROSSO = '#C8362B';

/** Un disegno già fatto (<svg …>) messo nella scena: x, y, larghezza, altezza e giro in gradi. */
function metti(svg, x, y, w, h, { giro = 0, classe = '' } = {}){
  const s = svg.match(/<svg[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>/);
  if (!s) return '';
  const dentro = `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${s[1]}">${s[2]}</svg>`;
  return `<g${classe ? ` class="${classe}"` : ''}><g${giro ? ` transform="rotate(${giro} ${x + w / 2} ${y + h / 2})"` : ''}>${dentro}</g></g>`;
}
/** Una carta napoletana vera di Desco (i simboli nap-… di carte-napoletane.js). */
const carta = (c, x, y, w, giro = 0, classe = '') => `<g${classe ? ` class="${classe}"` : ''}><g transform="translate(${x} ${y}) rotate(${giro} ${w / 2} ${w * .85})">
  <rect x="1.5" y="3" width="${w}" height="${w * 1.7}" rx="${w * .09}" fill="#000" opacity=".28"/><rect width="${w}" height="${w * 1.7}" rx="${w * .09}" fill="#FFFDF6" stroke="${INK}" stroke-width="1.4"/>
  <svg x="${w * .05}" y="${w * .07}" width="${w * .9}" height="${w * 1.56}" viewBox="0 0 100 170"><use href="#nap-${c}"/></svg></g></g>`;
/** Una pallina con il numero. */
const pallina = (n, x, y, r, fondo = AVORIO, classe = '') => `<g${classe ? ` class="${classe}"` : ''}><circle cx="${x + 1.5}" cy="${y + 3}" r="${r}" fill="#000" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fondo}" stroke="${INK}" stroke-width="2.4"/>
  <circle cx="${x}" cy="${y}" r="${r * .68}" fill="#fff" stroke="${INK}" stroke-width="1.2"/>${scritto(n, x, y + r * .3, r * .86, INK)}</g>`;
const scritto = (t, x, y, corpo, colore = AVORIO, extra = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${corpo}" fill="${colore}" ${extra}>${t}</text>`;
const gettoni = (x, y, n, colore) => Array.from({ length: n }, (_, i) => `<g transform="translate(${x} ${y - i * 6})"><ellipse rx="15" ry="6.5" cy="4" fill="${INK}"/><ellipse rx="15" ry="6.5" fill="${colore}" stroke="${INK}" stroke-width="1.8"/><ellipse rx="8.5" ry="3.4" fill="none" stroke="${AVORIO}" stroke-width="1.8" stroke-dasharray="4 3"/></g>`).join('');
const luci = (y, da = 0, a = 320, giu = 14) => { const n = 9, passo = (a - da) / n; let d = `M${da} ${y}`, l = '';
  for (let i = 0; i < n; i++){ const x = da + i * passo; d += ` Q${x + passo / 2} ${y + giu} ${x + passo} ${y}`; l += `<circle class="lo-luce" cx="${x + passo / 2}" cy="${y + giu * .72}" r="4.6" fill="${[ORO, '#FF8A6B', '#8FE0B0', '#99CCFF'][i % 4]}" stroke="${INK}" stroke-width="1.2"/>`; }
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2"/>${l}`; };
const stelle = (punti) => punti.map(([x, y, r = 1.6]) => `<circle class="lo-stella" cx="${x}" cy="${y}" r="${r}" fill="#FFF0B8"/>`).join('');

const SCENE = {
  // il salotto della tombolata: il sipario rosso, il panariello che si scuote, le palline, un pezzo di cartella
  tombola: () => `<rect width="320" height="180" fill="#A8261D"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40 - 6} 0 Q${i * 40 + 8} 90 ${i * 40 - 4} 180 H${i * 40 + 14} Q${i * 40 + 22} 90 ${i * 40 + 12} 0Z" fill="#8A1C15"/>`).join('')}
    <path d="M0 0H320V16 Q300 34 280 18 Q260 36 240 18 Q220 36 200 18 Q180 36 160 18 Q140 36 120 18 Q100 36 80 18 Q60 36 40 18 Q20 34 0 16Z" fill="${ORO}" stroke="${INK}" stroke-width="2"/>
    <rect y="150" width="320" height="30" fill="#6B3A1E"/><rect y="150" width="320" height="4" fill="#8A5520"/>
    <g transform="translate(176 62) rotate(7)"><rect x="3" y="5" width="112" height="78" rx="7" fill="#000" opacity=".28"/><rect width="112" height="78" rx="7" fill="#FFF4DC" stroke="${INK}" stroke-width="2.2"/>
      ${[[0, 0, 7], [2, 0, 41], [3, 0, 77], [1, 1, 22], [2, 1, 48], [0, 2, 9], [3, 2, 90]].map(([c, r, n], i) => `<rect x="${7 + c * 25}" y="${7 + r * 22}" width="22" height="19" rx="3" fill="${[1, 3, 6].includes(i) ? ORO : '#fff'}" stroke="#C9A87A" stroke-width="1"/>${scritto(n, 18 + c * 25, 21 + r * 22, 13, INK)}`).join('')}
      ${[[1, 0], [0, 1], [3, 1], [1, 2], [2, 2]].map(([c, r]) => `<rect x="${7 + c * 25}" y="${7 + r * 22}" width="22" height="19" rx="3" fill="#E9D9B8"/>`).join('')}</g>
    ${metti(oggettoArena('salotto').replace(/<g class="ar-pallina">[\s\S]*?<\/g>/, ''), 38, 60, 128, 106, { classe: 'lo-scuoti' })}
    ${pallina(77, 66, 50, 17, ORO, 'lo-salta')}${pallina(90, 118, 38, 23, AVORIO, 'lo-salta lo-dopo')}${pallina(22, 160, 66, 14, ORO, 'lo-salta lo-poi')}`,
  // la veglia davanti al camino, di notte: l'orologio con l'uccellino fuori, il re che dice «cucù», la carta bassa
  cucu: () => `<rect width="320" height="180" fill="#1F3A63"/><rect width="320" height="180" fill="#16294A" opacity=".5"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 44} 0V180" stroke="#16294A" stroke-width="3"/>`).join('')}
    <circle cx="160" cy="92" r="96" fill="#F2B33D" opacity=".16"/><circle cx="160" cy="92" r="66" fill="#F2B33D" opacity=".18"/><rect y="156" width="320" height="24" fill="#4A2A16"/>
    ${carta('C2', 42, 62, 56, -13, 'lo-va')}${carta('B10', 222, 58, 60, 11, 'lo-viene')}
    ${metti(oggettoArena('camino').replace(/<rect class="ar-sportello"[^>]*>/, ''), 104, 6, 122, 146)}
    <g class="lo-uccello"><path d="M133 66 Q148 50 164 62 Q158 76 142 76Z" fill="${ORO}" stroke="${INK}" stroke-width="2.2"/><path d="M133 66 L122 64 L133 71Z" fill="#E0662E" stroke="${INK}" stroke-width="1.6"/><circle cx="141" cy="63.5" r="2" fill="${INK}"/></g>
    <g class="lo-fumetto"><g transform="translate(12 -2)"><path d="M58 14 H114 Q122 14 122 22 V40 Q122 48 114 48 H112 L120 60 L98 48 H58 Q50 48 50 40 V22 Q50 14 58 14Z" fill="${AVORIO}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>${scritto('Cucù!', 86, 37, 19, ROSSO)}</g></g>`,
  // l'ippodromo di paese: quattro cavalli, quattro corsie
  cavadduzzu: () => `<rect width="320" height="180" fill="#8FD0EE"/><circle cx="262" cy="30" r="17" fill="#FFF0B8"/>
    <path d="M0 62 Q50 34 104 56 Q160 30 214 54 Q270 34 320 58 V90 H0Z" fill="#7DB36A"/><path d="M0 58H320" stroke="${INK}" stroke-width="0"/>
    ${Array.from({ length: 17 }, (_, i) => `<rect x="${i * 20 - 4}" y="52" width="10" height="26" fill="${i % 2 ? ROSSO : AVORIO}" stroke="${INK}" stroke-width="1.2"/>`).join('')}<path d="M0 60H320" stroke="${INK}" stroke-width="3"/>
    <rect y="76" width="320" height="104" fill="#DDA45C"/>${[102, 128, 154].map((y) => `<path d="M0 ${y}H320" stroke="#FFF0D0" stroke-width="2" stroke-dasharray="12 9"/>`).join('')}
    <g class="lo-corre">${metti(cavalloSVG('D'), 96, 46, 78, 59)}</g><g class="lo-corre lo-dopo">${metti(cavalloSVG('S'), 176, 66, 84, 63)}</g>
    <g class="lo-corre lo-poi">${metti(cavalloSVG('C'), 46, 88, 90, 68)}</g><g class="lo-corre lo-dopo">${metti(cavalloSVG('B'), 134, 108, 98, 74)}</g>
    <g transform="translate(272 60)">${Array.from({ length: 24 }, (_, i) => `<rect x="${(i % 2) * 9}" y="${(i >> 1) * 10}" width="9" height="10" fill="${(i + (i >> 1)) % 2 ? INK : AVORIO}"/>`).join('')}</g>`,
  // la fiera di sera: le luminarie, tre figure vere all'asta, il martelletto
  'mercante-in-rete': () => `<rect width="320" height="180" fill="#5B3A86"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 20} 148 H${i * 20 + 20} V166 Q${i * 20 + 10} 178 ${i * 20} 166Z" fill="${i % 2 ? '#7A4FAE' : ORO}" stroke="${INK}" stroke-width="1.6"/>`).join('')}<rect y="142" width="320" height="8" fill="#6B3A1E" stroke="${INK}" stroke-width="1.8"/>${luci(10, 0, 320, 22)}
    ${[['castello', 58, 50, -11], ['fenicottero', 194, 50, 11], ['gondola', 124, 38, 0]].map(([f, x, y, g]) => figura(f, x, y, 72, g)).join('')}
    ${metti(oggettoArena('fiera'), 176, 112, 82, 66, { classe: 'lo-batte' })}`,
  // lo studio del quiz: i raggi, il punto di domanda, il campanello
  quiz: () => `<rect width="320" height="180" fill="#2456B8"/>${Array.from({ length: 12 }, (_, i) => `<path d="M160 96 L${160 + 260 * Math.cos(i * Math.PI / 6)} ${96 + 260 * Math.sin(i * Math.PI / 6)} L${160 + 260 * Math.cos((i + .5) * Math.PI / 6)} ${96 + 260 * Math.sin((i + .5) * Math.PI / 6)}Z" fill="#1B459A"/>`).join('')}
    <circle cx="160" cy="76" r="52" fill="${ORO}" stroke="${INK}" stroke-width="3"/><circle cx="160" cy="76" r="42" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/><g class="lo-pulsa">${scritto('?', 160, 103, 76, ROSSO)}</g>
    ${metti(figurina('giusto'), 62, 30, 50, 50, { giro: -8 })}${metti(figurina('sbagliato'), 212, 34, 44, 44, { giro: 10 })}
    <rect y="156" width="320" height="24" fill="#12306E"/>${metti(oggettoArena('studio'), 112, 100, 96, 80, { classe: 'lo-batte' })}`,
  // il banco: la lampada verde, un sette e una figura fanno sette e mezzo, i gettoni
  'sette-e-mezzo': () => `<rect width="320" height="180" fill="#1E6B45"/><path d="M160 34 L20 180 H300Z" fill="#F7E6A6" opacity=".2"/><ellipse cx="160" cy="150" rx="150" ry="34" fill="#2C8757"/>
    ${carta('C7', 94, 56, 60, -9)}${carta('D8', 156, 54, 60, 8)}
    ${metti(oggettoArena('banco'), 122, -20, 76, 92, { classe: 'lo-dondola' })}
    ${gettoni(66, 154, 4, ROSSO)}${gettoni(252, 156, 6, '#2456B8')}${gettoni(224, 164, 2, ORO)}
    <g><circle cx="160" cy="150" r="25" fill="${ORO}" stroke="${INK}" stroke-width="2.6"/>${scritto('7½', 160, 159, 25, INK)}</g>`,
  // il cortile: la strada di caselle, l'oca, i dadi
  oca: () => `<rect width="320" height="180" fill="#BFE6F2"/><path d="M0 60 Q80 26 160 54 Q240 24 320 58 V180 H0Z" fill="#7DBB62"/><path d="M0 112 Q90 86 180 110 Q260 92 320 110 V180 H0Z" fill="#5FA34B"/>
    <path d="M-10 162 Q70 176 120 150 Q176 118 236 140 Q286 156 330 128" fill="none" stroke="${INK}" stroke-width="36"/><path d="M-10 162 Q70 176 120 150 Q176 118 236 140 Q286 156 330 128" fill="none" stroke="#FFE9BE" stroke-width="31"/>
    <path d="M-10 162 Q70 176 120 150 Q176 118 236 140 Q286 156 330 128" fill="none" stroke="${INK}" stroke-width="31" stroke-dasharray="2 30"/>
    ${[[7, 165, 4], [39, 167, 5], [71, 165, 6], [102, 158, 7], [224, 136, 11], [255, 145, 12], [287, 145, 13], [317, 135, 14]].map(([x, y, n]) => scritto(n, x, y + 5, 13, INK)).join('')}
    ${metti(oggettoArena('cortile'), 92, 26, 136, 113, { classe: 'lo-saltella' })}${metti(figurina('dadi'), 206, 30, 70, 70, { giro: 10, classe: 'lo-tira' })}`,
  // il teatro: il sipario verde petrolio, il fascio di luce, le due maschere, le mani
  mimi: () => `<rect width="320" height="180" fill="#167A7A"/><path d="M160 -10 L66 180 H254Z" fill="#FFF0B8" opacity=".3"/><path d="M0 0H44 Q58 90 30 180 H0Z M320 0H276 Q262 90 290 180 H320Z" fill="#0F5A5C" stroke="${INK}" stroke-width="2"/>
    <ellipse cx="160" cy="160" rx="110" ry="18" fill="#0F5A5C"/><ellipse cx="160" cy="157" rx="92" ry="13" fill="#FFF0B8" opacity=".5"/>
    ${metti(oggettoArena('albero'), 86, 22, 152, 124, { classe: 'lo-inchino' })}
    ${metti(figurina('stop'), 52, 82, 56, 56, { giro: -16 })}${metti(figurina('applauso'), 218, 86, 56, 56, { giro: 12 })}`,
  // la stalla di notte: l'asinello che si affaccia, la cometa, la carta spaiata
  asino: () => `<rect width="320" height="180" fill="#243B6B"/>${stelle([[30, 24], [66, 48], [98, 18], [132, 36], [208, 20, 2], [290, 66], [276, 22], [48, 84], [250, 88]])}
    ${metti(oggettoArena('stalla'), 206, 6, 92, 66)}
    <path d="M0 180V138 Q30 120 62 134 Q104 112 160 130 Q214 112 262 134 Q296 120 320 138 V180Z" fill="#E0A83C" stroke="${INK}" stroke-width="2.4"/><path d="M18 150 L34 134 M52 158 L70 140 M92 146 L112 132 M214 148 L232 132 M252 160 L270 142 M286 152 L302 138" stroke="#A8762E" stroke-width="3" stroke-linecap="round"/>
    ${carta('S9', 204, 74, 52, 14, 'lo-viene')}${metti(oggettoArena('stalla', true), 88, 14, 128, 149, { classe: 'lo-affaccia' })}
    <path d="M60 180 V160 Q110 146 160 158 Q214 146 262 162 V180Z" fill="#F2C463"/>`,
  // l'osteria: la tovaglia a quadri, asso, re e cavallo dello stesso seme (11 + 10 + 10), il fiasco
  trentuno: () => `<rect width="320" height="180" fill="#B4531B"/><g fill="${AVORIO}" opacity=".3">${Array.from({ length: 6 }, (_, r) => `<rect y="${r * 32 + 4}" width="320" height="14"/>`).join('')}${Array.from({ length: 10 }, (_, c) => `<rect x="${c * 34 + 6}" width="14" height="180"/>`).join('')}</g>
    ${carta('C9', 82, 48, 58, -17)}${carta('C10', 126, 36, 58, 0)}${carta('C1', 168, 48, 58, 16)}
    ${metti(oggettoArena('osteria'), 222, 36, 84, 102)}
    <g><rect x="122" y="128" width="72" height="42" rx="21" fill="${ORO}" stroke="${INK}" stroke-width="2.6"/>${scritto('31', 158, 160, 31, INK)}</g>`,
  // la lavagna: la lettera e le parole a gesso
  'nomi-cose-citta': () => `<rect width="320" height="180" fill="#6B3A1E"/><rect x="9" y="9" width="302" height="162" rx="5" fill="#26443A" stroke="${INK}" stroke-width="2.4"/><path d="M40 146 Q130 122 180 152 M200 26 Q250 40 290 24" stroke="#FFF8EA" stroke-width="13" opacity=".06" fill="none"/>
    <circle cx="104" cy="86" r="42" fill="none" stroke="${ORO}" stroke-width="4" stroke-dasharray="230 12"/>${scritto('B', 104, 111, 68, AVORIO)}
    ${[['Bianca', 50], ['bussola', 84], ['Bari', 118]].map(([t, y], i) => `<g class="lo-scrive lo-s${i}"><text x="160" y="${y + 6}" font-size="23" fill="${AVORIO}">${t}</text><path d="M160 ${y + 14}H252" stroke="${AVORIO}" stroke-width="1.6" opacity=".35"/></g>`).join('')}
    ${metti(oggettoArena('lavagna').replace(/<path class="ar-riga"[^>]*>/, ''), 206, 92, 76, 64, { classe: 'lo-saltella' })}`,
};
function figura(id, x, y, w, giro){
  const dis = disegnoFigura(id);
  return `<g transform="translate(${x} ${y}) rotate(${giro} ${w / 2} ${w * .7})"><rect x="2" y="4" width="${w}" height="${w * 1.36}" rx="6" fill="#000" opacity=".3"/><rect width="${w}" height="${w * 1.36}" rx="6" fill="#FFFDF6" stroke="${INK}" stroke-width="1.8"/>${metti(dis, 4, 8, w - 8, w - 8)}<rect x="${w * .2}" y="${w * 1.12}" width="${w * .6}" height="${w * .09}" rx="3" fill="#C9A87A"/></g>`;
}

/** I giochi con la locandina. */
export const LOCANDINE = Object.freeze(Object.keys(SCENE));
/** La scena del gioco, o '' se non ne ha una. */
export const locandina = (id) => (SCENE[id] ? `<svg class="locandina lo-${id}" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${SCENE[id]()}</svg>` : '');

/** Due personaggi senza fondo per la testata delle feste: l'asinello che si affaccia e l'oca. */
export const personaggio = (nome) => (nome === 'asinello' ? oggettoArena('stalla', true) : nome === 'oca' ? oggettoArena('cortile') : '');

// ---- i tre passi di «Come funziona»: il telefono con i giochi, il codice QR, il tavolo sulla TV ----
const telefono = (x, y, giro, dentro, colore = '#F1E8D6') => `<g transform="translate(${x} ${y}) rotate(${giro})"><rect x="2" y="3" width="50" height="92" rx="9" fill="#000" opacity=".28"/><rect width="50" height="92" rx="9" fill="#15302A" stroke="${INK}" stroke-width="2"/><rect x="4" y="7" width="42" height="78" rx="5" fill="${colore}"/>${dentro}</g>`;
const cartina = (x, y, giro, seme) => `<g transform="translate(${x} ${y}) rotate(${giro})"><rect width="15" height="24" rx="2.5" fill="#fff" stroke="${INK}" stroke-width="1.2"/><circle cx="7.5" cy="12" r="4" fill="${seme}" stroke="${INK}" stroke-width=".8"/></g>`;
const QR = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [1, 2], [2, 2], [6, 0], [7, 0], [8, 0], [6, 1], [8, 1], [6, 2], [7, 2], [8, 2], [0, 6], [1, 6], [2, 6], [0, 7], [2, 7], [0, 8], [1, 8], [2, 8], [4, 1], [4, 3], [3, 4], [5, 4], [7, 4], [1, 4], [4, 6], [6, 5], [8, 6], [5, 7], [7, 7], [6, 8], [8, 8], [4, 8]];
const qr = (x, y, q) => `<g transform="translate(${x} ${y})"><rect x="${-q}" y="${-q}" width="${q * 11}" height="${q * 11}" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.6"/>${QR.map(([c, r]) => `<rect x="${c * q}" y="${r * q}" width="${q + .2}" height="${q + .2}" fill="${INK}"/>`).join('')}</g>`;
const PASSI = [
  () => telefono(75, 8, 0, `${[['#A8261D', 0, 0], ['#1F3A63', 1, 0], ['#DDA45C', 0, 1], ['#2456B8', 1, 1], ['#1E6B45', 0, 2], ['#5B3A86', 1, 2]].map(([c, a, b]) => `<rect x="${7 + a * 19}" y="${11 + b * 24}" width="17" height="21" rx="3" fill="${c}" stroke="${a === 1 && b === 0 ? ORO : INK}" stroke-width="${a === 1 && b === 0 ? 2.6 : 1}"/>`).join('')}<path d="M37 38 V28 a3.4 3.4 0 0 1 6.8 0 V40 l8 2.4 q4 1.4 3.4 5.6 l-1.6 11 H38 L31 48 q-2-4 2-5Z" fill="#F3C9A0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`),
  () => `${telefono(28, 8, -5, qr(15, 34, 2.3))}<g class="lo-inquadra"><path d="M92 40 L118 26 M92 62 L118 78" stroke="${ORO}" stroke-width="2.4" stroke-dasharray="5 5"/></g>${telefono(118, 8, 6, `<path d="M11 30 v-7 h8 M31 23 h8 v7 M39 56 v7 h-8 M19 63 h-8 v-7" fill="none" stroke="${ORO}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${qr(16.5, 34, 1.9)}`, '#0E5A4F')}`,
  () => `<rect x="37" y="5" width="126" height="76" rx="7" fill="#15302A" stroke="${INK}" stroke-width="2"/><rect x="42" y="10" width="116" height="66" rx="4" fill="#1E7462"/><ellipse cx="100" cy="43" rx="44" ry="24" fill="#12594A" stroke="#6B3F22" stroke-width="4"/>${cartina(80, 30, -12, ORO)}${cartina(94, 31, 2, ROSSO)}${cartina(109, 32, 12, '#2F8A4E')}<rect x="82" y="81" width="36" height="6" fill="${INK}"/>
    <g transform="translate(20 44) scale(.62)">${telefono(0, 0, -7, `${cartina(7, 40, -14, ORO)}${cartina(18, 37, 0, '#2456B8')}${cartina(29, 38, 14, ROSSO)}`, '#0E5A4F')}</g><g transform="translate(150 40) scale(.62)">${telefono(0, 0, 7, `${cartina(7, 40, -14, '#2F8A4E')}${cartina(18, 37, 0, ROSSO)}${cartina(29, 38, 14, ORO)}`, '#0E5A4F')}</g>`,
];
export const disegnoPasso = (i) => `<svg class="disegno-passo" viewBox="0 0 200 108" aria-hidden="true" focusable="false">${PASSI[i]()}</svg>`;
