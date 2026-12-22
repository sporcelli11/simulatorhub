// Desco · le scene dei giochi classici e da tavolo (richiesta di Sergio del 22/12/2026: «alcune schermate non le hai
// aggiornate»). Prima avevano una fascia di un colore con due carte; adesso ogni gioco ha il suo posto e il suo oggetto,
// come i giochi di Natale (locandine.js, che le unisce alle sue). Stesse misure: 320 × 180, ciò che conta nei 220 al
// centro. Solo disegni di Desco: carte vere del mazzo, scope, dadi e pezzi disegnati da zero.
import { figurina } from './figurine.js';
import { animaleSVG } from './animali.js';
import { INK, AVORIO, ORO, ROSSO, metti, carta, cartaFr, scritto, stelle } from './locandine-pezzi.js';

const listoni = (y, c1, c2) => `<rect y="${y}" width="320" height="${180 - y}" fill="${c1}"/><path d="M0 ${y}H320" stroke="${INK}" stroke-width="2.4"/>${[0, 1, 2].map((i) => `<path d="M${40 + i * 96} ${y + 14}h74M${i * 110 - 20} ${y + 30}h90" stroke="${c2}" stroke-width="2.4" stroke-linecap="round"/>`).join('')}`;
const raggi = (cx, cy, colore, n = 14) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n, b = a + Math.PI / n; return `<path d="M${cx} ${cy}L${(cx + 340 * Math.cos(a)).toFixed(0)} ${(cy + 340 * Math.sin(a)).toFixed(0)}L${(cx + 340 * Math.cos(b)).toFixed(0)} ${(cy + 340 * Math.sin(b)).toFixed(0)}Z" fill="${colore}"/>`; }).join('');
const bollo = (t, x, y, r = 25, corpo = 25, fondo = ORO) => `<g class="lo-pulsa"><circle cx="${x + 1}" cy="${y + 4}" r="${r}" fill="#000" opacity=".25"/><circle cx="${x}" cy="${y}" r="${r}" fill="${fondo}" stroke="${INK}" stroke-width="2.6"/>${scritto(t, x, y + corpo * .35, corpo, fondo === ORO ? INK : AVORIO)}</g>`;
/** Una scopa di saggina: il manico e le setole, girata di quanto serve. */
const scopa = (x, y, giro, s = 1) => `<g class="lo-scuoti"><g transform="translate(${x} ${y}) rotate(${giro}) scale(${s})"><rect x="-4" y="-104" width="8" height="96" rx="4" fill="#C98A4A" stroke="${INK}" stroke-width="2.4"/>
  <path d="M-15 -10H15L25 44Q0 54 -25 44Z" fill="${ORO}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M-9 4L-13 44M-2 4L-4 47M5 4L6 47M11 4L16 44" stroke="#A8762E" stroke-width="2.2" stroke-linecap="round"/><rect x="-17" y="-14" width="34" height="13" rx="4" fill="${ROSSO}" stroke="${INK}" stroke-width="2.4"/></g></g>`;
const dorso = (x, y, w, giro = 0) => `<g transform="translate(${x} ${y}) rotate(${giro} ${w / 2} ${w * .8})"><rect x="1.5" y="3" width="${w}" height="${w * 1.6}" rx="${w * .1}" fill="#000" opacity=".28"/><rect width="${w}" height="${w * 1.6}" rx="${w * .1}" fill="#FFFDF6" stroke="${INK}" stroke-width="1.4"/><rect x="${w * .09}" y="${w * .09}" width="${w * .82}" height="${w * 1.42}" rx="${w * .06}" fill="${ROSSO}"/><path d="M${w * .5} ${w * .3}L${w * .75} ${w * .8}L${w * .5} ${w * 1.3}L${w * .25} ${w * .8}Z" fill="none" stroke="${AVORIO}" stroke-width="2"/></g>`;
/** Un dado di faccia: i puntini di n. */
const PUNTI = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const dado = (n, x, y, l, giro = 0, classe = '') => `<g${classe ? ` class="${classe}"` : ''}><g transform="translate(${x} ${y}) rotate(${giro})"><rect x="${-l / 2 + 1.5}" y="${-l / 2 + 4}" width="${l}" height="${l}" rx="${l * .2}" fill="#000" opacity=".28"/><rect x="${-l / 2}" y="${-l / 2}" width="${l}" height="${l}" rx="${l * .2}" fill="${AVORIO}" stroke="${INK}" stroke-width="2.4"/>${PUNTI[n].map(([a, b]) => `<circle cx="${a * l * .27}" cy="${b * l * .27}" r="${l * .095}" fill="${n === 1 ? ROSSO : INK}"/>`).join('')}</g></g>`;
/** Una pedina tonda vista di tre quarti. */
const pedina = (x, y, r, sopra, sotto, classe = '') => `<g${classe ? ` class="${classe}"` : ''}><ellipse cx="${x + 2}" cy="${y + r * .5}" rx="${r}" ry="${r * .5}" fill="#000" opacity=".28"/><path d="M${x - r} ${y}v${r * .34}a${r} ${r * .5} 0 0 0 ${2 * r} 0v${-r * .34}Z" fill="${sotto}" stroke="${INK}" stroke-width="2.2"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .5}" fill="${sopra}" stroke="${INK}" stroke-width="2.2"/><ellipse cx="${x}" cy="${y}" rx="${r * .62}" ry="${r * .3}" fill="none" stroke="${sotto}" stroke-width="2.4"/></g>`;
/** La scacchiera in prospettiva: 8 × 5 caselle che si allargano verso chi guarda. */
const scacchiera = (chiaro, scuro) => { const righe = 5, x = (c, r) => 160 + (c - 4) * (26 + r * 7), y = (r) => 58 + r * 20 + r * r * 1.6; let s = '';
  for (let r = 0; r < righe; r++) for (let c = 0; c < 8; c++) s += `<path d="M${x(c, r)} ${y(r)}H${x(c + 1, r)}L${x(c + 1, r + 1)} ${y(r + 1)}H${x(c, r + 1)}Z" fill="${(r + c) % 2 ? scuro : chiaro}"/>`;
  return `<path d="M${x(0, 0) - 9} ${y(0) - 7}H${x(8, 0) + 9}L${x(8, righe) + 14} 184H${x(0, righe) - 14}Z" fill="#6B3A1E" stroke="${INK}" stroke-width="2.6"/>${s}`; };
/** I pezzi degli scacchi di Desco (le stesse sagome di games/scacchi/ui.js). */
const SAGOMA = { P: '<circle cx="12" cy="7.2" r="3.1"/><path d="M8.4 18.6c.2-3.6 1.7-4.6 2.2-7.6h2.8c.5 3 2 4 2.2 7.6z"/>',
  C: '<path d="M8.2 18.6c0-3.8 2.6-5.4 2.6-7.8l-2.7 1.5-1.5-2 3.6-4.9.9-2.2 1.7 1.9c3 .9 4.7 3.9 4.7 7.6v5.9z"/>',
  R: '<path d="M11.1 1.8h1.8v1.7h1.7v1.7h-1.7v1.9h-1.8V5.2H9.4V3.5h1.7z"/><path d="M12 7.6c2.2 0 5.6 1 5.6 4.4 0 2.1-1.1 3.6-1.9 6.6H8.3c-.8-3-1.9-4.5-1.9-6.6 0-3.4 3.4-4.4 5.6-4.4z"/>',
  T: '<path d="M7 4h2.3v1.9h1.6V4h2.2v1.9h1.6V4H17v4.4l-1.6 1.4v6.2l1.4 2.6H7.2l1.4-2.6V9.8L7 8.4z"/>' };
const pezzo = (p, x, y, w, colore, classe = '') => `<g class="${classe}"><ellipse cx="${x + w / 2 + 2}" cy="${y + w * .9}" rx="${w * .3}" ry="${w * .07}" fill="#000" opacity=".35"/><svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 24 24"><g fill="${colore}" stroke="${INK}" stroke-width="1" stroke-linejoin="round">${SAGOMA[p]}<rect x="6" y="19.2" width="12" height="2.3" rx="1"/></g></svg></g>`;
/** Una tessera del domino in piedi. */
const tessera = (a, b, x, y, w, giro = 0, classe = '') => { const met = (n, dy) => (n ? PUNTI[n].map(([i, j]) => `<circle cx="${w / 2 + i * w * .26}" cy="${dy + j * w * .26}" r="${w * .09}" fill="${INK}"/>`).join('') : '');
  return `<g${classe ? ` class="${classe}"` : ''}><g transform="translate(${x} ${y}) rotate(${giro} ${w / 2} ${w})"><rect x="2" y="4" width="${w}" height="${w * 2}" rx="${w * .16}" fill="#000" opacity=".28"/><rect width="${w}" height="${w * 2}" rx="${w * .16}" fill="${AVORIO}" stroke="${INK}" stroke-width="2.4"/><path d="M${w * .16} ${w}H${w * .84}" stroke="${INK}" stroke-width="2"/>${met(a, w * .5)}${met(b, w * 1.5)}</g></g>`; };
/** Chi gioca: la pedina tonda con uno degli animali di Desco, come al tavolo. */
const testa = (chi, x, y, r, colore) => `<g><circle cx="${x + 1}" cy="${y + 4}" r="${r}" fill="#000" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r}" fill="${colore}" stroke="${INK}" stroke-width="2.4"/>${metti(animaleSVG(chi), x - r * .92, y - r * .92, r * 1.84, r * 1.84)}</g>`;

export const SCENE_CLASSICHE = {
  // la briscola: la carta che comanda, girata sotto il mazzo e con i raggi; l'asso che la gioca
  briscola: () => `<rect width="320" height="180" fill="#2456B8"/>${raggi(118, 84, '#1E4AA0')}${listoni(142, '#8A5520', '#6B3A1E')}
    ${carta('B3', 100, 42, 58, 90, 'lo-va')}${dorso(66, 40, 56, -4)}${dorso(69, 37, 56, -2)}
    ${carta('D10', 160, 52, 58, -8)}${carta('B1', 200, 46, 62, 10, 'lo-viene')}`,
  // la scopa: il cortile al sole, la scopa di saggina che porta via le carte, il settebello
  scopa: () => `<rect width="320" height="180" fill="#E39A2E"/><circle cx="160" cy="80" r="120" fill="#F2B33D" opacity=".6"/>${listoni(146, '#B4531B', '#8C3C12')}
    ${carta('C4', 60, 74, 48, -24)}${carta('B3', 96, 66, 48, -10)}${carta('D7', 142, 38, 66, 6, 'lo-viene')}<g class="lo-stella"><path d="M214 34l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="${AVORIO}" stroke="${INK}" stroke-width="1.8"/></g>${scopa(236, 122, 28, 1.05)}`,
  // lo scopone: il tavolo visto dall'alto, due coppie una di fronte all'altra, dieci carte a testa
  scopone: () => `<rect width="320" height="180" fill="#9A3B1C"/>${Array.from({ length: 6 }, (_, i) => `<path d="M0 ${i * 32 + 14}H320" stroke="#7E2E14" stroke-width="3"/>`).join('')}
    <ellipse cx="160" cy="94" rx="104" ry="66" fill="#000" opacity=".25"/><ellipse cx="160" cy="90" rx="104" ry="66" fill="#1E7462" stroke="#5A2E14" stroke-width="9"/><ellipse cx="160" cy="90" rx="104" ry="66" fill="none" stroke="${INK}" stroke-width="1.6"/>
    ${carta('D7', 128, 56, 40, -9)}${carta('S4', 156, 58, 40, 8, 'lo-viene')}${testa('volpe', 66, 44, 23, '#99CCFF')}${testa('gufo', 254, 44, 23, '#FFE3A0')}${testa('gatto', 254, 136, 23, '#99CCFF')}${testa('orso', 66, 136, 23, '#FFE3A0')}`,
  // la scopa a 15: la stessa scopa di sera e le carte che fanno quindici
  'scopa-15': () => `<rect width="320" height="180" fill="#6B2E6B"/>${raggi(160, 90, '#5B235B')}${listoni(148, '#4A1C4A', '#381438')}
    ${carta('S8', 70, 46, 58, -10)}${carta('D7', 122, 42, 58, 4, 'lo-viene')}${scopa(244, 116, 24)}${bollo('15', 126, 140, 27, 28)}`,
  // la cirulla: Genova, la Lanterna, il mare e l'asso che prende tutto
  cirulla: () => `<rect width="320" height="180" fill="#8FD0EE"/><circle cx="60" cy="36" r="17" fill="#FFF0B8"/><path d="M0 104Q60 78 120 100Q200 74 320 96V120H0Z" fill="#7DA98A"/>
    <rect y="112" width="320" height="68" fill="#1F6FA8"/>${[124, 142, 160].map((y, k) => `<path d="M${-20 + k * 12} ${y}q12 -8 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0" fill="none" stroke="#BFE6F2" stroke-width="2.6"/>`).join('')}
    <path d="M196 122L208 52H246L258 122Z" fill="#F1E8D6" stroke="${INK}" stroke-width="2.4"/><rect x="200" y="70" width="54" height="9" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/><rect x="214" y="24" width="26" height="30" fill="#F1E8D6" stroke="${INK}" stroke-width="2.4"/><path d="M210 24H244L227 8Z" fill="${ROSSO}" stroke="${INK}" stroke-width="2.4"/><rect x="220" y="30" width="14" height="14" rx="2" fill="${ORO}" stroke="${INK}" stroke-width="1.8"/><path d="M234 34L320 14V56Z" fill="#FFF0B8" opacity=".55"/><path d="M186 122H268L276 136H180Z" fill="#6B5A4A" stroke="${INK}" stroke-width="2.4"/>
    ${carta('C5', 56, 62, 54, -13)}${carta('D1', 104, 52, 60, 4, 'lo-viene')}`,
  // il tressette: Napoli al tramonto, il Vesuvio e i tre che comandano
  tressette: () => `<rect width="320" height="180" fill="#E0662E"/><rect width="320" height="70" fill="#C8362B" opacity=".55"/><circle cx="238" cy="66" r="24" fill="#FFF0B8"/>
    <path d="M-10 132L74 60Q88 50 98 62L112 60Q122 54 132 66L330 140V180H-10Z" fill="#5A2E5E"/><path class="lo-stella" d="M98 50q-8 -14 4 -22q12 -8 6 -20" fill="none" stroke="#FFF0B8" stroke-width="6" stroke-linecap="round" opacity=".55"/><rect y="136" width="320" height="44" fill="#26356B"/><path d="M0 148H320M30 162H290" stroke="#E0662E" stroke-width="2.4" stroke-dasharray="26 18" opacity=".7"/>
    ${carta('C3', 88, 58, 56, -15)}${carta('D3', 132, 46, 58, 0)}${carta('S3', 176, 58, 56, 15, 'lo-viene')}`,
  // il traversone: a perdere, l'asso di bastoni che vale undici e nessuno lo vuole
  traversone: () => `<rect width="320" height="180" fill="#25604A"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${i * 40 - 60} 180L${i * 40} 0" stroke="#1D4F3C" stroke-width="13"/>`).join('')}${listoni(150, '#6B3A1E', '#4A2A16')}
    ${carta('C10', 58, 56, 52, -14)}${carta('D9', 208, 58, 52, 14)}${carta('B1', 128, 34, 66, 0, 'lo-salta')}${metti(figurina('sbagliato'), 172, 20, 42, 42, { giro: 10 })}${bollo('11', 124, 134, 22, 22, ROSSO)}`,
  // la briscola chiamata: in cinque intorno al tavolo, uno chiama la carta e il compagno è segreto
  'briscola-chiamata': () => `<rect width="320" height="180" fill="#1C5F8A"/>${raggi(92, 96, '#18527A')}${listoni(146, '#8A5520', '#6B3A1E')}
    <g class="lo-fumetto"><path d="M118 16H258Q270 16 270 28V68Q270 80 258 80H146L120 98L126 80H118Q106 80 106 68V28Q106 16 118 16Z" fill="${AVORIO}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>${scritto('Chiamo', 162, 45, 21, INK)}${scritto('il re!', 158, 68, 21, ROSSO)}</g>${carta('D10', 214, 22, 34, 6)}
    ${testa('leone', 82, 116, 33, AVORIO)}${[['coniglio', '#8FE0B0', 148], ['gatto', '#99CCFF', 190], ['volpe', '#C9A5F2', 232], ['panda', '#FF8A6B', 274]].map(([a, c, x]) => testa(a, x, 134, 20, c)).join('')}`,
  // il rubamazzo: di notte, il mazzetto con la mascherina che scappa
  rubamazzo: () => `<rect width="320" height="180" fill="#2C2F66"/>${stelle([[28, 26], [70, 14], [112, 34], [206, 18, 2], [292, 70], [40, 74]])}<circle cx="264" cy="40" r="22" fill="#FFF0B8"/><circle cx="273" cy="34" r="18" fill="#2C2F66"/><path d="M0 132H36V112H70V126H112V104H150V124H214V108H252V130H320V180H0Z" fill="#1D1F4A"/>${listoni(150, '#4A3A78', '#3A2C62')}
    ${dorso(118, 58, 62, -7)}${dorso(122, 54, 62, -4)}${carta('D5', 126, 48, 62, 0)}<g class="lo-scuoti"><path d="M116 84Q157 68 198 84L196 104Q180 114 168 98H146Q134 114 118 104Z" fill="${INK}"/><path d="M198 88l22 -10 -4 12 8 10 -26 0Z" fill="${INK}"/><ellipse cx="138" cy="93" rx="8.5" ry="6" fill="#fff"/><ellipse cx="176" cy="93" rx="8.5" ry="6" fill="#fff"/><circle cx="141" cy="93" r="3.4" fill="${INK}"/><circle cx="179" cy="93" r="3.4" fill="${INK}"/></g>
    <path d="M58 84H98M50 104H96M62 124H102" stroke="${AVORIO}" stroke-width="4" stroke-linecap="round" opacity=".7"/>${carta('S5', 216, 92, 42, 16, 'lo-viene')}`,
  // il burraco: il gazebo d'estate, sette carte in fila dello stesso seme con il jolly
  burraco: () => `<rect width="320" height="180" fill="#2E8C57"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 32} 0H${i * 32 + 32}V20Q${i * 32 + 16} 36 ${i * 32} 20Z" fill="${i % 2 ? AVORIO : '#1D6B40'}" stroke="${INK}" stroke-width="1.8"/>`).join('')}<ellipse cx="160" cy="168" rx="200" ry="44" fill="#24784A"/>
    ${[4, 5, 6, 0, 8, 9, 10].map((n, i) => cartaFr(n ? `C${n}` : 'J1', 44 + i * 29, 62 - Math.sin((i + .5) / 7 * Math.PI) * 14, 54, (i - 3) * 5, n ? '' : 'lo-salta')).join('')}`,
  // scala 40: le carte che salgono come gradini
  'scala-40': () => `<rect width="320" height="180" fill="#B83A5E"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${i * 56 - 8}" width="28" height="180" fill="#A8304F"/>`).join('')}
    ${[['S9', 0], ['S10', 1], ['S11', 2], ['S12', 3]].map(([c, i]) => `<rect x="${58 + i * 46}" y="${158 - i * 25}" width="${266 - i * 46}" height="${60 + i * 25}" fill="${i % 2 ? '#7E1F3A' : '#8F2645'}" stroke="${INK}" stroke-width="2"/>${cartaFr(c, 60 + i * 46, 86 - i * 25, 44, 0, i === 3 ? 'lo-salta' : '')}`).join('')}${bollo('40', 82, 44, 29, 29)}`,
  // il ramino: tris di re e di regine calati sul panno
  ramino: () => `<rect width="320" height="180" fill="#167A7A"/><circle cx="160" cy="96" r="130" fill="#1B8A88"/><circle cx="160" cy="96" r="92" fill="#219A96" opacity=".7"/>
    ${cartaFr('C13', 58, 30, 50, -8)}${cartaFr('S13', 88, 26, 50, 0)}${cartaFr('D13', 118, 30, 50, 8)}${cartaFr('B5', 160, 82, 48, -8)}${cartaFr('B6', 188, 78, 48, 0)}${cartaFr('B7', 216, 82, 48, 8, 'lo-viene')}`,
  // il solitario: la sera sul tavolino, le colonne e il gatto che guarda
  solitario: () => `<rect width="320" height="180" fill="#3B4F7A"/><rect x="196" y="14" width="96" height="78" rx="4" fill="#1D2B52" stroke="${INK}" stroke-width="3"/><path d="M244 14V92M196 52H292" stroke="#6B3A1E" stroke-width="5"/>${stelle([[214, 32], [268, 30, 2], [226, 74], [276, 72]])}${listoni(126, '#8A5520', '#6B3A1E')}
    ${[['S13'], ['C12', 'S11'], ['D13', 'B12', 'C11']].map((col, i) => col.map((c, j) => cartaFr(c, 56 + i * 48, 46 + j * 20, 44)).join('')).join('')}
    <g class="lo-scuoti"><path d="M214 140Q206 96 232 90L228 72L242 80H256L270 72L266 90Q290 98 284 140Z" fill="#E0862E" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M284 134Q306 128 298 104" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="M284 134Q306 128 298 104" fill="none" stroke="#E0862E" stroke-width="6.5" stroke-linecap="round"/><circle cx="242" cy="92" r="2.8" fill="${INK}"/><circle cx="257" cy="92" r="2.8" fill="${INK}"/><path d="M247 99l2.5 3 2.5 -3Z" fill="${INK}"/><path d="M226 98H238M260 98H272" stroke="${INK}" stroke-width="1.5"/></g>`,
  // la dama: la damiera e una dama con la corona
  dama: () => `<rect width="320" height="180" fill="#6B4FA0"/>${raggi(160, 60, '#5F4592')}${scacchiera('#F1E0BE', '#4A6B3A')}
    ${pedina(94, 92, 15, '#3A2A22', '#1F1410')}${pedina(226, 86, 15, '#3A2A22', '#1F1410')}${pedina(208, 140, 21, AVORIO, '#CDB88E')}${pedina(118, 136, 21, AVORIO, '#CDB88E')}${pedina(118, 126, 21, AVORIO, '#CDB88E')}
    <g class="lo-salta"><path d="M102 116L98 92L110 101L118 86L126 101L138 92L134 116Z" fill="${ORO}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g>`,
  // gli scacchi: il re bianco, il cavallo nero, la luce di lato
  scacchi: () => `<rect width="320" height="180" fill="#2E3440"/><path d="M160 -20L40 180H280Z" fill="#FFF0B8" opacity=".13"/>${scacchiera('#E8D5AE', '#7A4A2A')}
    ${pezzo('P', 58, 48, 56, AVORIO)}${pezzo('T', 214, 34, 66, '#4A4F5C')}${pezzo('C', 164, 44, 104, '#4A4F5C', 'lo-salta')}${pezzo('R', 68, 28, 122, AVORIO)}`,
  // il domino: le tessere che cadono una sull'altra
  domino: () => `<rect width="320" height="180" fill="#1F7F9E"/><path d="M0 40Q80 10 160 40T320 40V0H0Z" fill="#1A6F8B"/>${listoni(138, '#C98A4A', '#A8703A')}
    ${tessera(6, 4, 54, 70, 38, 38)}${tessera(4, 2, 94, 62, 38, 26)}${tessera(2, 5, 134, 56, 38, 14)}${tessera(5, 5, 178, 54, 38, 3, 'lo-va')}${tessera(5, 1, 226, 54, 38, 0)}`,
  // il backgammon: il tavoliere aperto, le punte, due dadi
  backgammon: () => `<rect width="320" height="180" fill="#8C3C12"/><rect x="26" y="12" width="268" height="172" rx="8" fill="#5A2E14" stroke="${INK}" stroke-width="2.6"/><rect x="38" y="24" width="116" height="160" fill="#2C8757"/><rect x="166" y="24" width="116" height="160" fill="#2C8757"/>
    ${[38, 166].map((x0) => Array.from({ length: 5 }, (_, i) => `<path d="M${x0 + i * 23.2} 24h23.2L${x0 + i * 23.2 + 11.6} 92Z" fill="${i % 2 ? AVORIO : ROSSO}"/><path d="M${x0 + i * 23.2} 184h23.2L${x0 + i * 23.2 + 11.6} 122Z" fill="${i % 2 ? ROSSO : AVORIO}"/>`).join('')).join('')}
    ${[[96, 36], [96, 56], [96, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10.5" fill="${INK}"/><circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#6B5A4A" stroke-width="2"/>`).join('')}${[[224, 38], [224, 59]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10.5" fill="${AVORIO}" stroke="${INK}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="6" fill="none" stroke="#C9A87A" stroke-width="2"/>`).join('')}
    ${dado(6, 142, 112, 42, -12, 'lo-tira')}${dado(5, 190, 124, 42, 16, 'lo-salta')}`,
  // il diecimila: il bussolotto di cuoio e i sei dadi che volano
  diecimila: () => `<rect width="320" height="180" fill="#C4572A"/>${raggi(120, 120, '#B54C22')}${listoni(150, '#6B3A1E', '#4A2A16')}
    <g class="lo-scuoti"><g transform="translate(92 98) rotate(58)"><path d="M-34 -44H34L26 48Q0 58 -26 48Z" fill="#8A4A1E" stroke="${INK}" stroke-width="2.8"/><path d="M-31 -14H31M-28 26H28" stroke="${ORO}" stroke-width="4"/><ellipse cy="-44" rx="34" ry="11" fill="#3A1D0E" stroke="${INK}" stroke-width="2.8"/></g></g>
    ${dado(1, 166, 60, 36, 18, 'lo-salta')}${dado(5, 210, 40, 32, -16, 'lo-salta lo-dopo')}${dado(1, 214, 94, 38, -8, 'lo-tira')}${dado(6, 166, 116, 34, 24, 'lo-salta lo-poi')}${dado(5, 250, 128, 34, 12)}${dado(3, 206, 144, 30, -20)}`,
};
