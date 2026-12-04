// Mazzo francese disegnato da zero in SVG (docs/gaming-hub/redesign/06-mazzo-tradizionale.md): indici classici
// negli angoli (valore e seme, ripetuti capovolti), semi nella disposizione classica (quelli in basso capovolti),
// figure J, Q, K a mezzo busto riflesso, jolly a giullare. Nessun disegno di produttori: forme e figure sono nostre.
// Ogni faccia è un <symbol> «frc-C12» (seme di disegno C cuori, D quadri, B fiori, S picche; valore 1-13; viewBox
// 100×160), così una carta nella pagina è un <svg> e un <use>.

const K = '#16181C', W = '#FFFFFF', ROSSO = '#C8202F', NERO = '#16181C';
const R = '#D23A2E', Y = '#F3CF3A', Y2 = '#B8901F', B = '#2C4A9A', B2 = '#1C2F66', P = '#F4D2B0', A = '#C9CED6';
const COL = { C: ROSSO, D: ROSSO, B: NERO, S: NERO };
const n1 = (v) => Math.round(v * 10) / 10;
const FONT = `font-family="'Bricolage Grotesque Variable','Trebuchet MS',sans-serif" font-weight="800" text-anchor="middle"`;

// i quattro semi (viewBox 0 0 48 48): cuore, quadro, fiore, picca
const SEMI = {
  C: '<path d="M24 43C8 31 4 21 4 15a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 6-4 16-20 28z"/>',
  D: '<path d="M24 2l17 22-17 22L7 24z"/>',
  S: '<path d="M24 3C36 15 43 21 43 29a9.4 9.4 0 0 1-17 5.4c.4 4 2.4 7 5.6 9.6H16.4c3.2-2.6 5.2-5.6 5.6-9.6A9.4 9.4 0 0 1 5 29c0-8 7-14 19-26z"/>',
  B: '<path d="M24 4a9.6 9.6 0 0 1 8.2 14.6A9.6 9.6 0 1 1 26.6 36c.6 3.4 2.6 6 5.4 8H16c2.8-2 4.8-4.6 5.4-8a9.6 9.6 0 1 1-5.6-17.4A9.6 9.6 0 0 1 24 4z"/>',
};
const semeSym = Object.entries(SEMI).map(([s, d]) => `<symbol id="frs-${s}" viewBox="0 0 48 48"><g fill="${COL[s]}">${d}</g></symbol>`).join('');
const pip = (s, x, y, w, giu) => `<use href="#frs-${s}" x="${n1(x - w / 2)}" y="${n1(y - w / 2)}" width="${w}" height="${w}"${giu ? ` transform="rotate(180 ${x} ${y})"` : ''}/>`;

// disposizione classica dei semi (centro della carta 50,80); «i» = capovolto
const X1 = 31, X2 = 69, YA = 30, YB = 130;
const PIPS = {
  2: [[50, YA], [50, YB, 1]], 3: [[50, YA], [50, 80], [50, YB, 1]],
  4: [[X1, YA], [X2, YA], [X1, YB, 1], [X2, YB, 1]],
  5: [[X1, YA], [X2, YA], [50, 80], [X1, YB, 1], [X2, YB, 1]],
  6: [[X1, YA], [X2, YA], [X1, 80], [X2, 80], [X1, YB, 1], [X2, YB, 1]],
  7: [[X1, YA], [X2, YA], [50, 55], [X1, 80], [X2, 80], [X1, YB, 1], [X2, YB, 1]],
  8: [[X1, YA], [X2, YA], [50, 55], [X1, 80], [X2, 80], [50, 105, 1], [X1, YB, 1], [X2, YB, 1]],
  9: [[X1, YA], [X2, YA], [X1, 63.4], [X2, 63.4], [50, 80], [X1, 96.6, 1], [X2, 96.6, 1], [X1, YB, 1], [X2, YB, 1]],
  10: [[X1, YA], [X2, YA], [50, 46.6], [X1, 63.4], [X2, 63.4], [X1, 96.6, 1], [X2, 96.6, 1], [50, 113.4, 1], [X1, YB, 1], [X2, YB, 1]],
};
const LETTERA = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
// indice d'angolo: valore sopra, seme piccolo sotto; ripetuto capovolto in basso a destra
const indice = (s, r) => {
  const t = LETTERA[r] || r, dieci = t === 10;
  const one = `<text x="11" y="23" font-size="${dieci ? 18 : 21}"${dieci ? ' letter-spacing="-1.6"' : ''} fill="${COL[s]}">${t}</text>${pip(s, 11, 33.4, 12.6)}`;
  return `<g ${FONT}>${one}<g transform="rotate(180 50 80)">${one}</g></g>`;
};

// figure: mezzo busto (viewBox 0 0 56 70), riflesso sotto la linea di mezzo
const st = `stroke="${K}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
const ln = (d, w = 1, c) => `<path d="${d}" fill="none" stroke-width="${w}"${c ? ` stroke="${c}"` : ''}/>`;
const viso = (barba) => `<ellipse cx="28" cy="29" rx="7.4" ry="9" fill="${P}"/>${ln('M24.4 27.6h2.4M29.2 27.6h2.4M28.4 28.6l-1 4h1.8', 0.9)}
  ${barba ? p('M20.8 30C21 41 35 41 35.2 30C33 34.4 23 34.4 20.8 30Z', Y) + ln('M25 34.6q3-1.6 6 0', 1) : ln('M26 35h4', 0.9, R)}`;
const busti = (R, B) => ({
  13: `${p('M2 70L6 52C10 45 19 43 28 43C37 43 46 45 50 52L54 70Z', R)}${p('M22 44L28 62L34 44Z', B)}
    ${p('M6 52C14 59 42 59 50 52L52.4 60C42 67 14 67 3.6 60Z', W)}${ln('M12 59.6v2M18 61.6v2M24 62.4v2M32 62.4v2M38 61.6v2M44 59.6v2', 1.4)}
    ${p('M20.4 26C19.6 36 21 42 24 44H32C35 42 36.4 36 35.6 26Z', Y)}${viso(true)}
    ${p('M19.6 21L18.4 7L23.4 12.6L26 4L28 11.4L30 4L32.6 12.6L37.6 7L36.4 21Z', Y)}${p('M19.4 17.6H36.6V21.4H19.4Z', R)}
    ${ln('M47 4V44', 3.6)}${ln('M47 4V44', 1.8, A)}${p('M41 40H53V43.4H41Z', Y)}`,
  12: `${p('M2 70L6 52C10 45 19 43 28 43C37 43 46 45 50 52L54 70Z', B)}${p('M14 46C18 56 38 56 42 46L46 50C40 62 16 62 10 50Z', Y)}
    ${p('M19 24C17 36 17 46 14 52L22 50C22 46 21 40 22 34ZM37 24C39 36 39 46 42 52L34 50C34 46 35 40 34 34Z', Y)}${viso(false)}
    ${p('M20 20.4L20.6 11.6L24.6 15.4L28 9.4L31.4 15.4L35.4 11.6L36 20.4Z', Y)}<circle cx="28" cy="18" r="1.4" fill="${R}"/>
    ${ln('M9 62C9 50 9 40 9 30', 1.4)}${p('M9 31C5 27 5 20 9 17C13 20 13 27 9 31Z', R)}${p('M9 40C5 38 3 35 3 31C7 32 9 35 9 40Z', '#2E7D4F')}`,
  11: `${p('M2 70L6 52C10 45 19 43 28 43C37 43 46 45 50 52L54 70Z', B)}${p('M28 43V70H54L50 52C46 45 37 43 28 43Z', R)}${p('M19 46C22 52 34 52 37 46L35 43C32 46 24 46 21 43Z', W)}
    ${p('M20.4 24C19.6 32 20 37 22.4 39H33.6C36 37 36.4 32 35.6 24Z', Y)}${viso(false)}
    ${p('M18.6 22.6C17.6 14 24 10 30 10.4C36 10.8 39 15 37.4 22.6Z', R)}${ln('M18.8 21.8C25 23.4 31 23.4 37.2 21.8', 1.6, Y)}${p('M33 13C37 7 43 5 47 7C43 9 39 12 36 16Z', Y)}
    ${ln('M48 70V12', 1.6)}${p('M48 10L44 16L48 22L52 16Z', A)}${p('M48 18C53 17 55 21 54 26L48 24Z', A)}`,
});
// cuori e fiori con il rosso fuori e il blu dentro, quadri e picche al contrario: le figure non sono tutte uguali
const BUSTI = { C: busti(R, B), B: busti(R, B), D: busti(B, R), S: busti(B, R) };
const figura = (s, r) => `<rect x="21" y="9" width="58" height="142" rx="3" fill="none" stroke="${COL[s]}" stroke-width="1.2"/>
  <svg x="22" y="10" width="56" height="70" viewBox="0 0 56 70" overflow="hidden"><g ${st}>${BUSTI[s][r]}</g></svg>
  <g transform="rotate(180 50 80)"><svg x="22" y="10" width="56" height="70" viewBox="0 0 56 70" overflow="hidden"><g ${st}>${BUSTI[s][r]}</g></svg></g>
  ${pip(s, 30, 20, 10)}${pip(s, 70, 140, 10, 1)}<path d="M22 80H78" stroke="${COL[s]}" stroke-width=".8"/>`;

function faccia(s, r){
  if (r === 1) return pip(s, 50, 80, s === 'S' ? 52 : 40) + (s === 'S' ? `<path d="M50 62.6l4.6 9-4.6 9-4.6-9z" fill="${W}"/>` : '');
  if (r > 10) return figura(s, r);
  return PIPS[r].map(([x, y, giu]) => pip(s, x, y, 19, giu)).join('');
}

// jolly: un giullare con il berretto a due punte e i sonagli; il primo colorato, il secondo in nero
const jollyLettere = (c) => `<g ${FONT} font-size="9.6" fill="${c}">${[...'JOLLY'].map((l, i) => `<text x="10" y="${15 + i * 9.6}">${l}</text>`).join('')}</g>`;
function jolly(c1, c2){
  const lettere = jollyLettere(c1);
  return `${lettere}<g transform="rotate(180 50 80)">${lettere}</g>
  <g ${st} transform="matrix(.86 0 0 .86 7 17)">
    ${p('M26 140L30 104C34 94 42 90 50 90C58 90 66 94 70 104L74 140Z', c1)}${p('M50 90C58 90 66 94 70 104L74 140H50Z', c2)}
    ${p('M32 92C38 100 62 100 68 92L72 98C64 108 36 108 28 98Z', W)}${ln('M34 98l4 4M42 101l2 4M50 102v4M58 101l-2 4M66 98l-4 4', 1)}
    <ellipse cx="50" cy="76" rx="11" ry="13" fill="${P}"/>${ln('M44.6 73.4q2-1.6 4 0M51.4 73.4q2-1.6 4 0M50 75l-1.4 5h2.6M44 82q6 6 12 0', 1.2)}
    <circle cx="43" cy="80" r="2.2" fill="${R}" stroke="none" opacity=".5"/><circle cx="57" cy="80" r="2.2" fill="${R}" stroke="none" opacity=".5"/>
    ${p('M38 70C34 60 26 50 16 48C22 56 26 60 30 70ZM62 70C66 60 74 50 84 48C78 56 74 60 70 70Z', c2)}
    ${p('M37 70C36 58 42 48 50 46C58 48 64 58 63 70C58 66 42 66 37 70Z', c1)}${p('M30 70C34 62 40 58 50 58C60 58 66 62 70 70C62 66 38 66 30 70Z', c2)}
    <circle cx="16" cy="48" r="3.4" fill="${Y}"/><circle cx="84" cy="48" r="3.4" fill="${Y}"/><circle cx="50" cy="44" r="3.4" fill="${Y}"/>
  </g>`;
}

/** I <symbol> del mazzo francese: i semi «frs-C»… e le 52 facce «frc-C1»… «frc-S13», più «frc-J1» e «frc-J2». */
export function francesiSVG(){
  let out = semeSym;
  for (const s of 'CDBS') for (let r = 1; r <= 13; r++) out += `<symbol id="frc-${s}${r}" viewBox="0 0 100 160">${indice(s, r)}${faccia(s, r)}</symbol>`;
  out += `<symbol id="frc-J1" viewBox="0 0 100 160">${jolly(R, Y)}</symbol><symbol id="frc-J2" viewBox="0 0 100 160">${jolly(NERO, '#9AA1AB')}</symbol>`;
  return out;
}
