// Mazzo napoletano disegnato da zero in SVG (docs/gaming-hub/redesign/06-mazzo-tradizionale.md).
// Segue il MODELLO tradizionale (semi, disposizioni, figure intere in piedi su una base, colori): forme e tratti sono
// nostri, nessun contorno ricalcato o vettorializzato da mazzi stampati. Ogni carta è un <symbol> «nap-D1»… «nap-B10»
// (viewBox 100×170) fatto di <use> che richiamano i pezzi (denari, coppe, bastoni, spade, figure): nella pagina una
// carta costa un <svg> e un <use>. Tutto si genera una volta sola, in installCardSymbols().

// tavolozza tradizionale: rosso, giallo, verde, blu, carne, con il contorno scuro della stampa
const K = '#1F1A16', W = '#FFFDF6';
const R = '#D63C2F', R2 = '#9E2620', Y = '#F6D93A', Y2 = '#C99A1C', G = '#2E5B31', G2 = '#1C3A1F';
const B = '#2D3E92', B2 = '#1C2760', B3 = '#7083CF', P = '#F5CFA9', P2 = '#D49B74', H = '#D39A5E', H2 = '#9C6334';
const A = '#D7DBE0', CAP = '#7A4A22', BIONDO = '#C9902E';
export const TINTA_NAP = { D: Y, C: R, B: G, S: B };

const n1 = (v) => Math.round(v * 10) / 10;
const ang = (k, n, off = -90) => ((off + k * 360 / n) * Math.PI) / 180;
const stella = (ro, ri, n) => 'M' + Array.from({ length: n * 2 }, (_, k) => {
  const r = k % 2 ? ri : ro, a = ang(k, n * 2);
  return `${n1(r * Math.cos(a))} ${n1(r * Math.sin(a))}`;
}).join('L') + 'Z';
const giro = (r, n, off, f) => Array.from({ length: n }, (_, k) => f(n1(r * Math.cos(ang(k, n, off))), n1(r * Math.sin(ang(k, n, off))))).join('');
// pezzi di disegno: tratto scuro ereditato dal gruppo, solo forma e colore
const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
const ln = (d, w = 1, c) => `<path d="${d}" fill="none" stroke-width="${w}"${c ? ` stroke="${c}"` : ''}/>`;
// arto o nastro: un tratto largo scuro e sopra il colore, così il contorno viene da sé
const arto = (d, c, w) => `<path d="${d}" fill="none" stroke-width="${w + 2}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const G0 = `stroke="${K}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round"`;
const sym = (id, vb, body) => `<symbol id="${id}" viewBox="${vb}"><g ${G0}>${body}</g></symbol>`;
const use = (id, x, y, w, h, rot = 0) => `<use href="#${id}" x="${n1(x - w / 2)}" y="${n1(y - h / 2)}" width="${w}" height="${h}"${rot ? ` transform="rotate(${rot} ${n1(x)} ${n1(y)})"` : ''}/>`;
// rametto di foglie gialle (nervatura dei bastoni): da (x,y) verso l'alto per «len», foglie appuntite sui due lati
function rametto(x, y, len, s = 1){
  let f = '';
  for (let t = 2.6 * s, i = 0; t < len - 2 * s; t += 3.3 * s, i++){
    const k = s * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, t / len))), lato = i % 2 ? 1 : -1, yy = n1(y - t);
    f += `M${x} ${yy}q${n1(lato * 3.9 * k)} ${n1(-0.4 * k)} ${n1(lato * 4.4 * k)} ${n1(-4.6 * k)}q${n1(-lato * 3.9 * k)} ${n1(0.4 * k)} ${n1(-lato * 4.4 * k)} ${n1(4.6 * k)}z`;
  }
  return `<path d="${f}" fill="${Y}" stroke-width=".5"/>` + ln(`M${x} ${y}V${n1(y - len + 1)}`, 0.8, Y2);
}
// <use> che rispetta le proporzioni del pezzo: si dà l'altezza, la larghezza segue
const ASPETTO = { 'nap-sole': 1, 'nap-rosa': 1, 'nap-coppa': 40 / 56, 'nap-coppa-larga': 64 / 50, 'nap-bastone': 26 / 112, 'nap-bastoncino': 22 / 54,
  'nap-spada': 24 / 122, 'nap-spadina': 24 / 72, 'nap-maschera': 30 / 32, 'nap-stemma': 64 / 52 };
const useH = (id, x, y, h, rot = 0) => use(id, x, y, n1(h * ASPETTO[id]), h, rot);

// ---------- i semi ----------
const faccina = (s = 1) => ln(`M${-3.4 * s} ${-1.4 * s}h${2.1 * s}M${1.3 * s} ${-1.4 * s}h${2.1 * s}M${0.2 * s} ${-0.8 * s}l${-0.7 * s} ${2.8 * s}h${1.4 * s}M${-1.9 * s} ${3.5 * s}q${1.9 * s} ${1.1 * s} ${3.8 * s} 0`, 0.8 * s);
const SOLE = sym('nap-sole', '-25 -25 50 50', `<circle r="23.4" fill="${W}" stroke-width="1.7"/><circle r="20.6" fill="${K}"/>
  ${p(stella(19.6, 9.6, 8), Y)}<g fill="${Y}" stroke="none">${giro(16.2, 8, -67.5, (x, y) => `<circle cx="${x}" cy="${y}" r="2"/>`)}</g>
  <circle r="9.4" fill="${Y}" stroke-width="1.6"/>${faccina()}`);
const ROSA = sym('nap-rosa', '-25 -25 50 50', `<circle r="24" fill="${W}" stroke-width="1.5"/><circle r="22.1" fill="none" stroke-width=".7"/><circle r="20.6" fill="${K}"/>
  <g fill="${Y}" stroke-width=".8">${giro(13.8, 8, -90, (x, y) => `<circle cx="${x}" cy="${y}" r="6.3"/>`)}</g>
  <g fill="${K}" stroke="none">${giro(18.2, 8, -90, (x, y) => `<circle cx="${x}" cy="${y}" r=".9"/>`)}</g>
  <circle r="11.2" fill="${K}"/><circle r="9.4" fill="${Y}" stroke="${Y2}" stroke-width="1.2"/>${faccina(1.2)}`);

// coppa alta (anfora a due anse): bocca rossa, corpo giallo, fondo verde baccellato, fiocco e piede rossi
const MANICI_C = `M10.6 9.4C3.6 8.6 3.2 15.2 6.6 18.2C9 20.4 10.2 22.4 9.7 25.4M29.4 9.4C36.4 8.6 36.8 15.2 33.4 18.2C31 20.4 29.8 22.4 30.3 25.4`;
const COPPA = sym('nap-coppa', '0 0 40 56', `${ln(MANICI_C, 2.8)}${ln(MANICI_C, 1.2, A)}
  ${p('M10 7C10 11 12 13 12 16C12 20 9 23 9 28C9 35 14 39 20 39C26 39 31 35 31 28C31 23 28 20 28 16C28 13 30 11 30 7Z', Y)}
  ${ln('M12.2 16.4H27.8M11 21.4H29', 0.6)}${p('M28 16C28 20 31 23 31 28L27 27C27.5 23 26 20 26 16Z', Y2).replace('<path', '<path stroke="none"')}
  ${p('M9.6 24.4q2.6 3.3 5.2 0q2.6 3.3 5.2 0q2.6 3.3 5.2 0q2.6 3.3 5.2 0C31 26 31 27 31 28C31 35 26 39 20 39C14 39 9 35 9 28C9 27 9.2 25.6 9.6 24.4Z', G)}
  <ellipse cx="20" cy="7" rx="10" ry="2.8" fill="${R}" stroke-width="1.1"/><ellipse cx="20" cy="7.7" rx="7.4" ry="1.5" fill="${R2}" stroke="none"/>
  ${p('M17.4 39h5.2l-.8 4h-3.6z', R)}${p('M20 44L14.4 41v6.2zM20 44L25.6 41v6.2z', R)}<circle cx="20" cy="44" r="1.6" fill="${R}"/>
  ${p('M12.4 48h15.2v5.2H12.4z', R)}${ln('M15 49.6v2M18 49.6v2M21 49.6v2M24 49.6v2', 0.6, R2)}`);
// coppa larga (il due di coppe)
const MANICI_L = `M13 11C4 9.5 1.6 17.5 6 21.6C9.4 24.8 8 30 4 29.6M51 11C60 9.5 62.4 17.5 58 21.6C54.6 24.8 56 30 60 29.6`;
const COPPA_L = sym('nap-coppa-larga', '0 0 64 50', `${ln(MANICI_L, 3)}${ln(MANICI_L, 1.4, A)}
  ${p('M12.4 9C12.4 13 10.2 15 10.2 20C10.2 29 20 33.4 32 33.4C44 33.4 53.8 29 53.8 20C53.8 15 51.6 13 51.6 9Z', Y)}
  ${p('M10.4 19.4q2.7 3.4 5.4 0q2.7 3.4 5.4 0q2.7 3.4 5.4 0q2.7 3.4 5.4 0q2.7 3.4 5.4 0q2.7 3.4 5.4 0q2.7 3.4 5.4 0q2.7 3.4 5.4 0C53.8 29 44 33.4 32 33.4C20 33.4 10.2 29 10.4 19.4Z', G)}
  <ellipse cx="32" cy="9" rx="19.6" ry="4.2" fill="${R}" stroke-width="1.2"/><ellipse cx="32" cy="10" rx="16" ry="2.4" fill="${R2}" stroke="none"/>
  ${p('M28.6 33.2C28 37 24 39 23.4 42.6H40.6C40 39 36 37 35.4 33.2Z', R)}${ln('M32 34.6V42M29 38.6l3 3 3-3', 0.7, R2)}
  ${p('M20.6 42.6h22.8v5.4H20.6z', R)}${ln('M24 44.4v2M28 44.4v2M32 44.4v2M36 44.4v2M40 44.4v2', 0.6, R2)}`);

// bastone lungo (due e tre): testa tonda in alto, rosso sul fianco, rametto giallo, nodo e taglio in basso
const BASTONE = sym('nap-bastone', '0 0 26 112', `${p('M13 2C21 2 24.2 9 23.6 18.6C22.8 36 19 60 17.6 84L17.4 104.6C15 107 12 108.4 8.8 108.6L8.6 84C7 60 3.2 36 2.4 18.6C1.8 9 5 2 13 2Z', G)}
  ${p('M3.2 22C3.6 40 6.6 62 8.6 84L11.2 84C9.8 62 7.6 40 6.8 20C6.4 12 8 6 11 3C5.4 4.4 3 12 3.2 22Z', R)}
  ${rametto(13.4, 78, 70, 1.25)}<ellipse cx="7.8" cy="84.6" rx="2.6" ry="2" fill="${G}"/><ellipse cx="18.4" cy="84.6" rx="2.6" ry="2" fill="${G}"/>
  <ellipse cx="13.1" cy="106.4" rx="4.2" ry="1.7" fill="#D9B07A" transform="rotate(-18 13.1 106.4)"/>`);
// bastoncino (dal quattro al sette): pezzo corto a goccia, metà rosso e metà verde, rametto giallo
const BASTONCINO = sym('nap-bastoncino', '0 0 22 54', `${p('M11.4 2C18.6 2 21.2 8.4 20.6 16.4C20 27 16.6 37 15.2 47.6L14.8 51C12.6 52.4 10 52.6 7.6 51.6L7.6 47.6C6 37 2 27 1.6 16.4C1.2 8.4 4.2 2 11.4 2Z', G)}
  ${p('M1.6 16.4C1.2 8.4 4.2 2 11.4 2C7.6 9 8.4 30 11.6 51.8L7.6 51.6L7.6 47.6C6 37 2 27 1.6 16.4Z', R)}
  ${rametto(11.2, 44, 36, 0.95)}<ellipse cx="11.2" cy="51.2" rx="3.7" ry="1.5" fill="#D9B07A"/>`);

// spada lunga (punta in alto): lama blu dritta, guardia gialla a trifoglio, impugnatura tortile, pomo
const ELSA = (y) => `${p(`M5.6 ${y}h12.8v5.6H5.6z`, Y)}<circle cx="4" cy="${y + 2.8}" r="3.4" fill="${Y}"/><circle cx="20" cy="${y + 2.8}" r="3.4" fill="${Y}"/>
  <circle cx="4" cy="${y + 2.8}" r="1.2" fill="${Y2}"/><circle cx="20" cy="${y + 2.8}" r="1.2" fill="${Y2}"/><circle cx="12" cy="${y + 2.8}" r="2.2" fill="${Y2}"/>
  ${p(`M12 ${y + 5.6}C16 ${y + 9} 16 ${y + 17} 12 ${y + 21}C8 ${y + 17} 8 ${y + 9} 12 ${y + 5.6}Z`, Y)}${ln(`M9.4 ${y + 10}l5 3M9.2 ${y + 14}l5.4 3.2M9.8 ${y + 18}l4 2.4`, 0.6, Y2)}
  <circle cx="12" cy="${y + 24}" r="2.8" fill="${Y}"/><circle cx="8.6" cy="${y + 22.4}" r="2" fill="${Y}"/><circle cx="15.4" cy="${y + 22.4}" r="2" fill="${Y}"/>`;
const SPADA = sym('nap-spada', '0 0 24 122', `${p('M12 2L15.8 9V88H8.2V9Z', B)}${ln('M12 9V86', 1.3, B3)}${ELSA(87)}`);
const SPADINA = sym('nap-spadina', '0 0 24 72', `${p('M12 2L15.8 9V38H8.2V9Z', B)}${ln('M12 9V36', 1.3, B3)}${ELSA(37)}`);

// ---------- dettagli delle carte numerate ----------
const MASCHERA = sym('nap-maschera', '-15 -16 30 32', `${p('M-11 -6C-14 -12 -8 -16 -3 -13C0 -16 4 -16 6 -13C11 -15 15 -10 11 -5C14 0 12 6 9 8C8 13 4 15.6 0 15.6C-4 15.6 -8 13 -9 8C-12 6 -14 0 -11 -6Z', Y)}
  ${ln('M-7 -4.6q3.4-2.4 6 0M1 -4.6q3.4-2.4 6 0', 1.1)}<circle cx="-4" cy="-2" r="1.2" fill="${K}"/><circle cx="4" cy="-2" r="1.2" fill="${K}"/>
  ${p('M0 -2.6L-2 4.4H2Z', Y2)}${p('M-1 5C-4 4 -8 5 -9 8C-6 7.4 -3 7.6 -1 7ZM1 5C4 4 8 5 9 8C6 7.4 3 7.6 1 7Z', Y2)}${p('M-3 8.6Q0 13.6 3 8.6Z', R2)}
  ${ln('M-10 -8q2 2 1 5M10 -8q-2 2-1 5M-9 4q2 4 1 7M9 4q-2 4-1 7', 0.8, Y2)}`);
const STEMMA = sym('nap-stemma', '-32 -26 64 52', `${ln('M-24 14C-30 4 -28 -12 -18 -20M24 14C30 4 28 -12 18 -20', 2.4, G)}
${[-1, 1].map((s) => [0, 1, 2, 3].map((i) => `<ellipse cx="${s * (26 - i * 2.4)}" cy="${8 - i * 7.4}" rx="2" ry="4" fill="${G}" stroke-width=".7" transform="rotate(${s * (-30 + i * 14)} ${s * (26 - i * 2.4)} ${8 - i * 7.4})"/>`).join('')).join('')}
  ${p('M-12 -14H12V2C12 10 6 15 0 18C-6 15 -12 10 -12 2Z', R)}${p('M-8.6 -10.6H8.6V1.6C8.6 7.6 4.4 11.4 0 13.6C-4.4 11.4 -8.6 7.6 -8.6 1.6Z', W)}
  <use href="#nap-sole" x="-7" y="-8" width="14" height="14"/>
  ${p('M-11 -15L-12 -23L-6.6 -19L0 -25L6.6 -19L12 -23L11 -15Z', Y)}<circle cx="0" cy="-20" r="1.2" fill="${R}"/>
  ${p('M-26 12C-18 18 -8 20 0 20C8 20 18 18 26 12L28 18C18 24 8 25.6 0 25.6C-8 25.6 -18 24 -28 18Z', Y)}`);

// ---------- gli assi ----------
const ASSO_D = sym('nap-asso-D', '0 0 100 170', `
  ${p('M31 100C22 112 19.6 132 22.6 150H29C27 134 28 116 36 104ZM69 100C78 112 80.4 132 77.4 150H71C73 134 72 116 64 104Z', Y)}
  ${ln('M24.6 110l4 3M22.6 120l5 2.4M21.8 130l5.4 1.6M22 140l5.6 1M75.4 110l-4 3M77.4 120l-5 2.4M78.2 130l-5.4 1.6M78 140l-5.6 1', 0.7, Y2)}
  <circle cx="25.8" cy="152.4" r="2.6" fill="${Y}"/><circle cx="74.2" cy="152.4" r="2.6" fill="${Y}"/>
  <circle cx="50" cy="125" r="23.4" fill="none" stroke-width="9.6"/><circle cx="50" cy="125" r="23.4" fill="none" stroke="${Y}" stroke-width="7"/>
  <circle cx="50" cy="66" r="27.6" fill="none" stroke-width="11"/>
  ${p('M26 48C14 50 9 66 12.6 82C15 94 22 102 31 101C26 93 22 81 22.4 69C22.8 60 25 54 30 48.6ZM74 48C86 50 91 66 87.4 82C85 94 78 102 69 101C74 93 78 81 77.6 69C77.2 60 75 54 70 48.6Z', R)}
  ${ln('M14 58q4.6 2 9 .6M12.4 68q5 2 10 .4M12.8 78q5 2 10 .2M15 88q4.6 2 9.4 0M86 58q-4.6 2-9 .6M87.6 68q-5 2-10 .4M87.2 78q-5 2-10 .2M85 88q-4.6 2-9.4 0', 0.8, R2)}
  <circle cx="50" cy="66" r="21.4" fill="${W}" stroke-width=".9"/>
  ${arto('M43.6 40.4C41 33 37 29 31.6 26.6', Y, 5.4)}${arto('M56.4 40.4C59 33 63 29 68.4 26.6', Y, 5.4)}
  <circle cx="29.6" cy="24.4" r="6.6" fill="${Y}"/><circle cx="70.4" cy="24.4" r="6.6" fill="${Y}"/>
  ${p('M24.4 21.4C19 19.6 14.6 22 13.4 27.6C16.6 25.6 19.6 26 23.6 28.4ZM75.6 21.4C81 19.6 85.4 22 86.6 27.6C83.4 25.6 80.4 26 76.4 28.4Z', Y)}
  ${p('M29.4 18L30.4 12L32.8 17.6ZM70.6 18L69.6 12L67.2 17.6ZM33.4 19.6L36.6 14.6L36.2 21ZM66.6 19.6L63.4 14.6L63.8 21Z', Y)}
  <circle cx="27.6" cy="22.8" r="1.3" fill="${K}"/><circle cx="72.4" cy="22.8" r="1.3" fill="${K}"/>
  ${p('M36 88C31 92 30 99 33 104H42L47 95ZM64 88C69 92 70 99 67 104H58L53 95Z', R)}${ln('M33.6 92q3 1 6 0M33 97q3 1 6.4-.4M66.4 92q-3 1-6 0M67 97q-3 1-6.4-.4', 0.7, R2)}
  ${ln('M34.6 104l-1.2 4.4M38 104.4l-.4 4.4M41.4 104l.6 4M65.4 104l1.2 4.4M62 104.4l.4 4.4M58.6 104l-.6 4', 1.3)}`);

const MANICI_A = `M33 48C20 44 13 54 18 62C21 66 24 70 20 74C16 77 12 72 15 69M67 48C80 44 87 54 82 62C79 66 76 70 80 74C84 77 88 72 85 69`;
const ASSO_C = sym('nap-asso-C', '0 0 100 170', `${ln(MANICI_A, 4)}${ln(MANICI_A, 2.2, A)}
  ${p('M50 10C54.6 14 55 19 50 23C45 19 45.4 14 50 10Z', R)}${p('M45.4 23H54.6L53.4 29H46.6Z', G)}
  ${p('M33 42C33 32 41 28 50 28C59 28 67 32 67 42Z', Y)}${ln('M38 36q12-6 24 0', 0.8, Y2)}
  ${p('M30.6 42H69.4V46.4H30.6Z', G2)}${p('M31.4 46.4H68.6L69.6 60H30.4Z', R)}${ln('M36 48v10M41 48v10M46 48v10M51 48v10M56 48v10M61 48v10M66 48v10', 0.6, R2)}
  ${p('M30.4 60H69.6C72 64.6 72 69.4 69.6 74H30.4C28 69.4 28 64.6 30.4 60Z', B)}
  <g fill="${B3}" stroke-width=".7">${[34.6, 41.6, 48.6, 55.6, 62.6].map((x) => `<ellipse cx="${x + 1.4}" cy="67" rx="2.6" ry="5.2"/>`).join('')}</g>
  ${p('M30.4 74H69.6C77 82 77 98 69 108H31C23 98 23 82 30.4 74Z', Y)}
  ${p('M34 86C38 80 44 84 44 88C44 84 47 80 50 80C53 80 56 84 56 88C56 84 62 80 66 86C62 86 60 90 60 92C56 96 44 96 40 92C40 90 38 86 34 86Z', Y2)}
  <ellipse cx="50" cy="89" rx="5.4" ry="6.4" fill="${Y}" stroke-width=".9"/>${ln('M47.6 88h1.6M50.8 88h1.6M50 89l-.6 2h1.2M48.4 93q1.6 .8 3.2 0', 0.7)}
  ${p('M31 108q2.4 3.4 4.8 0q2.4 3.4 4.8 0q2.4 3.4 4.8 0q2.4 3.4 4.8 0q2.4 3.4 4.8 0q2.4 3.4 4.8 0q2.4 3.4 4.8 0q2.4 3.4 4.6 0C66 116 58 122 50 122C42 122 34 116 31 108Z', G)}
  ${p('M45 122H55L54 132H46Z', R)}${p('M36.6 142C40 137 45 135.6 46 132H54C55 135.6 60 137 63.4 142Z', Y)}${ln('M50 133V141M44 140l3-4M56 140l-3-4', 0.7, Y2)}
  ${p('M32 142H68V150.6H32Z', R)}${ln('M36 144v4.6M40 144v4.6M44 144v4.6M48 144v4.6M52 144v4.6M56 144v4.6M60 144v4.6M64 144v4.6', 0.6, R2)}`);

const ASSO_B = sym('nap-asso-B', '0 0 100 170', `<g transform="rotate(24 50 88)">
    ${arto('M44 130C36 124 26 126 25 135C24.4 142 31 146 35 141C38 137 34 132 30 134', R, 4.2)}
    ${p('M56 122C62 115 71 115 76 120C71 125 62 127 56 122Z', G)}${ln('M57 122q9-3 18-2', 0.7, G2)}
    ${p('M50 10C62 10 66 20 65 34C64 56 58 92 56 124L56 156C53 159 47 159 44 156L44 124C42 92 36 56 35 34C34 20 38 10 50 10Z', G)}
    ${p('M36 38C37 60 42 94 44 124H48C46 94 42 60 41 36C40.6 24 43 15 47 11C39 13 35.6 24 36 38Z', R)}
    ${rametto(51, 112, 98, 1.9)}
    ${ln('M43 128C47 132 53 132 57 128M43 136C47 140 53 140 57 136M43 144C47 148 53 148 57 144', 3.4, R)}
    ${p('M40 86C33 87 26 84 23 77C26 78 28 77 29 75C25 73 22.6 68 23 62C26 66 29 67 31.4 66C29 62 29.6 56 32 52C34 58 37 62 39 63Z', Y)}${ln('M39.6 84C33 82 28 74 27 66M31 71l-5-1M33 62l-2-6', 0.7, Y2)}
    ${p('M58.6 104C66 106 73 103 77 96C74 97 72 96 71 94C75 92 77.6 87 77 81C74 85 71 86 68.6 85C71 81 70.4 75 68 71C66 77 63 81 60.6 82Z', Y)}${ln('M59.4 102C66 100 71 92 72.6 84M69 90l5-1M67 81l2-6', 0.7, Y2)}
  </g>`);

const CINTURONE = `M24 46C14 36 20 20 32 22C44 24 42 44 32 54C22 64 24 82 38 84M60 70C74 62 84 74 76 86C68 98 72 116 84 126`;
const ASSO_S = sym('nap-asso-S', '0 0 100 170', `${arto(CINTURONE, G, 7)}${ln('M38 84C46 84 52 78 60 70', 9)}${ln('M38 84C46 84 52 78 60 70', 7, Y)}
  ${ln('M21 30l4 4M25 30l-4 4M80 118l4 4M84 118l-4 4', 1.2, B3)}
  <g transform="rotate(28 50 85)">
    ${p('M45 14H55V108H45Z', R)}${p('M45 14L50 6L55 14Z', B)}<circle cx="50" cy="5" r="2.6" fill="${A}"/>
    ${p('M50 22L53.4 30L50 38L46.6 30ZM50 46L53.4 54L50 62L46.6 54ZM50 70L53.4 78L50 86L46.6 78Z', K)}${ln('M45 40H55M45 64H55M45 88H55', 1.4, Y)}
    ${p('M40 108H60V114H40Z', Y)}<circle cx="38" cy="111" r="4.6" fill="${Y}"/><circle cx="62" cy="111" r="4.6" fill="${Y}"/><circle cx="50" cy="116" r="5" fill="${Y}"/>
    <circle cx="38" cy="111" r="1.8" fill="${Y2}"/><circle cx="62" cy="111" r="1.8" fill="${Y2}"/><circle cx="50" cy="116" r="2.2" fill="${Y2}"/>
    ${p('M46.4 120H53.6L53 150H47Z', B2)}${ln('M47 126l6 3M47 134l6 3M47 142l6 3', 0.8, B3)}<circle cx="50" cy="154" r="3.6" fill="${A}"/>
  </g>`);

// ---------- le figure: in piedi su una base del colore del seme ----------
const base = (c, tiles) => `${p('M20 146.4H84L80 155H16Z', c)}${ln('M22 148.6H82', 0.6, '#0002')}${tiles ? ln('M28 148.6l-1.8 5M40 148.6l-1.8 5M52 148.6l-1.8 5M64 148.6l-1.8 5M76 148.6l-1.8 5', 0.8) : ''}`;
// testa vista di fronte: capelli a caschetto, occhi, naso, bocca; barba facoltativa
function viso(x, y, { capelli = CAP, barba = false } = {}){
  return `${p(`M${x - 7.4} ${y - 2}C${x - 8.4} ${y + 6} ${x - 6.6} ${y + 10} ${x - 3} ${y + 10}H${x + 3}C${x + 6.6} ${y + 10} ${x + 8.4} ${y + 6} ${x + 7.4} ${y - 2}Z`, capelli)}
    <ellipse cx="${x}" cy="${y}" rx="6" ry="7.6" fill="${P}"/>
    ${ln(`M${x - 3.6} ${y - 1.2}h2M${x + 1.6} ${y - 1.2}h2M${x + 0.3} ${y - 0.4}l-.9 3.4h1.6`, 0.9)}${ln(`M${x - 4} ${y - 3.2}q1.4-.9 2.8 0M${x + 1.2} ${y - 3.2}q1.4-.9 2.8 0`, 0.6)}
    ${barba ? p(`M${x - 5.8} ${y + 1.4}C${x - 5.4} ${y + 11} ${x + 5.4} ${y + 11} ${x + 5.8} ${y + 1.4}C${x + 3.4} ${y + 5.6} ${x - 3.4} ${y + 5.6} ${x - 5.8} ${y + 1.4}Z`, capelli) + ln(`M${x - 2.6} ${y + 4.4}q2.6-1.2 5.2 0`, 1) : ln(`M${x - 1.8} ${y + 4.2}h3.6`, 0.9, R2)}`;
}
const mano = (x, y) => `<circle cx="${x}" cy="${y}" r="2.9" fill="${P}"/>`;
// le figure in piedi si ingrandiscono un poco verso l'alto, tenendo i piedi sulla base
const grande = (body) => `<g transform="matrix(1.07 0 0 1.07 -3.5 -10.5)">${body}</g>`;
// gambe, scarpe e calzoni a sbuffo del fante
const gambeFante = (calze, scarpe, calzoni, giarr) => `${p('M44.4 139.8L39.6 141.6L35 144C34 146 35 147.6 37 147.6H46.2L46.4 141Z', scarpe)}${p('M55.6 139.8L60.4 141.6L65 144C66 146 65 147.6 63 147.6H53.8L53.6 141Z', scarpe)}
  ${arto('M45.4 114L44.6 128L44.8 140.4', calze, 5.4)}${arto('M54.6 114L55.4 128L55.2 140.4', calze, 5.4)}
  ${p('M36.6 94C33 102 34 112 38.6 118C41 119.6 46 119.6 48.6 117.6L50 108L51.4 117.6C54 119.6 59 119.6 61.4 118C66 112 67 102 63.4 94Z', calzoni)}
  ${ln('M41 98.6L40.6 114M45 97.6L45.4 116M55 97.6L54.6 116M59 98.6L59.4 114', 0.6)}
  ${giarr ? p('M40.6 118.4l-3 -2.4v5zM49.4 118.4l3 -2.4v5zM50.6 118.4l-3 -2.4v5zM59.4 118.4l3 -2.4v5z', giarr) : ''}`;
const busto = (giubba, collo = W) => `${p('M39 60C37.6 70 37 80 37.6 89L35.6 100H64.4L62.4 89C63 80 62.4 70 61 60C57 57.6 43 57.6 39 60Z', giubba)}
  ${p('M37.4 88.6H62.6L62.8 92.2H37.2Z', Y)}<rect x="48" y="88.2" width="4" height="4.4" fill="${Y2}"/>${ln('M50 61V88M50 92.4V99', 0.7)}
  <rect x="47.4" y="49" width="5.2" height="8" fill="${P}"/>${p('M42 58.4C45 62.4 55 62.4 58 58.4L56.4 55.4C53 57.4 47 57.4 43.6 55.4Z', collo)}`;
const berretto = (c, piuma) => `${p('M40.4 37.6C39 31 47 27.4 54 28C61 28.6 64 32 62.6 36C58 38.6 46 39.6 40.4 37.6Z', c)}${ln('M41 37.4C47 39 57 38.6 62.4 35.8', 0.8)}
  ${p('M55 30C59 24 66 21 70.6 23C66 25 62 28.6 58.4 32.4Z', piuma)}`;
const corona = (c = Y) => `${p('M41.2 37L40.2 25L44.8 30.4L47.6 22.6L50 29.6L52.4 22.6L55.2 30.4L59.8 25L58.8 37Z', c)}${p('M41 33.4H59V37.2H41Z', c)}<circle cx="50" cy="35.3" r="1.1" fill="${c === R ? Y : R}"/><circle cx="44.6" cy="35.3" r=".9" fill="${G}"/><circle cx="55.4" cy="35.3" r=".9" fill="${G}"/>`;

// fante: giovane in piedi, un braccio alzato con il seme
function fante(o){
  return grande(`${base(o.base)}${gambeFante(o.calze, o.scarpe, o.calzoni, o.giarr)}${o.dietro || ''}${busto(o.giubba)}${o.risvolti || ''}
    ${arto(o.bracSx || 'M40.4 62L33 54L30 41', o.maniche, 6.4)}${arto(o.bracDx || 'M59.6 62L64 76L63.6 88', o.maniche2 || o.maniche, 6.4)}
    ${mano(...(o.manoSx || [29.8, 38.4]))}${mano(...(o.manoDx || [63.6, 90.4]))}${viso(50, 43, { capelli: o.capelli || CAP })}${berretto(o.cappello, o.piuma)}${o.davanti || ''}`);
}
// re: corona, mantello lungo fino a terra, tunica, calze gialle
function re(o){
  return grande(`${base(o.base)}${p('M37 58C27 80 21 120 15.6 146.6H84.4C79 120 73 80 63 58Z', o.mantello)}${p('M63 58C73 80 79 120 84.4 146.6H77C72 120 67 88 60.6 62Z', o.fodera)}
    ${p('M44.6 140L41 141.6L38 144.6C37.6 146.4 38.6 147.6 40 147.6H47L47 141ZM55.4 140L59 141.6L62 144.6C62.4 146.4 61.4 147.6 60 147.6H53L53 141Z', W)}
    ${arto('M46 114L45.2 128L45.4 140.4', o.calze || Y, 5.6)}${arto('M54 114L54.8 128L54.6 140.4', o.calze || Y, 5.6)}
    ${p('M39 60C37.6 72 37 84 36.6 116H63.4C63 84 62.4 72 61 60C57 57.6 43 57.6 39 60Z', o.tunica)}${ln('M50 61V115', 0.7)}
    ${p('M37.4 86H62.6L62.8 89.6H37.2Z', Y)}<rect x="48" y="85.6" width="4" height="4.4" fill="${Y2}"/>
    <rect x="47.4" y="49" width="5.2" height="8" fill="${P}"/>${p(o.collo || 'M39.6 58C43 63 57 63 60.4 58L58 54.6C54 57 46 57 42 54.6Z', o.bavero || Y)}
    ${o.dietro || ''}${arto(o.bracSx || 'M40.4 62L35 76L34 88', o.maniche, 6.6)}${arto(o.bracDx || 'M59.6 62L65 76L66 88', o.maniche, 6.6)}
    ${mano(...(o.manoSx || [34, 90.6]))}${mano(...(o.manoDx || [66, 90.6]))}${viso(50, 43, { capelli: o.capelli || CAP, barba: o.barba })}${corona(o.corona)}${o.davanti || ''}`);
}

// cavallo di profilo verso sinistra (le parti si uniscono in una sola sagoma: prima il contorno, poi il colore)
const CAV_FORME = `<path d="M33 96C38 89 50 90 60 91C70 91 78 88 82 94C86 100 85 110 80 114C72 118 62 116 52 117C44 118 36 116 32 110Z"/>
  <path d="M30 108C27 98 24 88 22.4 80L33 63C39 70 45 82 48.6 94Z"/><path d="M33.4 63C30 59.6 26 60.4 24 63.6L12.6 83C11.4 87 14 91 18 90L23.6 84.6C26 82.4 28.4 80 30.4 76Z"/>
  <path d="M30.4 62.6L32.6 55.4L35.4 63.6Z"/>
  <path d="M33 108L39.6 108L38.6 130L38.4 144.4H34L33.8 130Z"/><path d="M41 108L48 109L45.4 121L37.6 127.6L40.6 135.4L37 137L32.4 128.4Z"/>
  <path d="M69 108L77.6 108L77 124L75.6 131L75.8 144.4H71.4L71.4 131L70.4 122Z"/><path d="M76 106L84.6 104.6L86.6 121L84.4 130.4L86.8 144.4H82.4L80.4 131.6L79.4 121Z"/>`;
const CAVALLO = `<symbol id="nap-cav-forme" viewBox="0 0 100 170">${CAV_FORME}</symbol>
  ${sym('nap-cavallo', '0 0 100 170', `${p('M82.4 94.4C92 96 92.6 112 89 126C88 131 84.4 133 84 127C85.6 116 86 106 79.8 100.6Z', H2)}
    <use href="#nap-cav-forme" fill="${K}" stroke="${K}" stroke-width="2.2"/><use href="#nap-cav-forme" fill="${H}" stroke="none"/>
    ${ln('M37 112q4 8 2 16M74 112q2 8 1 14M55 112q8 3 18 0M46 98q-6 0-10 4', 0.6, H2)}
    ${p('M33.4 63C37.6 70 43.6 80 47.6 92L44 93C41 82 36 72 31.4 65.4Z', H2)}
    ${p('M33.8 144H39L39.6 148.4H33.2ZM71 144H76.4L77 148.4H70.4ZM82 144H87.4L88 148.4H81.4Z', K)}${p('M36.2 135.6L40.8 134.6L41.8 138L37.4 139Z', K)}
    <circle cx="25.6" cy="68.4" r="1.1" fill="${K}"/>${ln('M15.6 85.4l2.4-1.6', 0.8)}`)}`;
// cavaliere seduto sulla sella (centro x 62): una mano tiene le briglie, l'altra alza il seme
function cavallo(o){
  const fig = `${base(o.base, true)}<use href="#nap-cavallo"/>
    ${p('M51 88.6H73.4L74.4 109L53 111Z', o.gualdrappa)}${ln('M52.6 106.4L73.8 105', 1.6, o.gualdrappa === Y ? R : Y)}${p('M55 87.4C59 84 68 84 72 87.6L71 92H56Z', o.sella || R)}
    ${arto('M63 89L55 99L56.4 112.6', o.calze, 6.2)}${p('M52.6 111.4L60 111.6L60.6 117H51.6Z', o.scarpe || K)}${ln('M52.6 115.4h9', 1.1)}
    ${p('M54.4 62C53 72 53.2 82 54.4 91H69.6C70.8 82 71 72 69.6 62C66 59.6 58 59.6 54.4 62Z', o.giubba)}${p('M54 86.4H70V89.8H54Z', Y)}${ln('M62 63V86', 0.7)}
    <rect x="59.4" y="50" width="5.2" height="9" fill="${P}"/>${p('M55.4 61C58 65 66 65 68.6 61L67 57.6C64 59.4 60 59.4 57 57.6Z', o.collo || W)}
    ${ln('M16.6 86.8L24 82L30.4 74.6M24 82C34 88 46 86 55.6 82.6', 1, R2)}${arto('M56 65L50.4 76L55 82', o.maniche, 6.2)}${mano(55.6, 82.6)}
    ${arto(o.bracS || 'M68 65L75 55L73.4 42', o.maniche2 || o.maniche, 6.2)}${mano(...(o.manoS || [73.4, 39.6]))}
    <g transform="translate(12 1)">${viso(50, 43, { capelli: o.capelli || CAP })}${o.cappello}</g>${o.davanti || ''}`;
  const g = `<g transform="matrix(1.1 0 0 1.1 -5 -15.5)">${fig}</g>`;
  return o.destra ? `<g transform="translate(100 0) scale(-1 1)">${g}</g>` : g;
}

const FIGURE = {
  D8: fante({ base: Y, calze: R, scarpe: Y, calzoni: G, giubba: R, maniche: R, cappello: R, piuma: Y,
    risvolti: p('M42.6 58.6C44 70 46 80 48.4 88.4H51.6C54 80 56 70 57.4 58.6C55 61 45 61 42.6 58.6Z', G) + p('M42.6 58.6L48.4 88.4L44.6 88.4L39.6 62ZM57.4 58.6L51.6 88.4L55.4 88.4L60.4 62Z', W),
    davanti: useH('nap-sole', 28.4, 27.6, 18) + p('M61 92C59 96 60 101 64 101C68 101 69 96 67 92Z', Y) }),
  C8: fante({ base: R, calze: G, scarpe: W, calzoni: Y, giubba: G, maniche: R, cappello: G, piuma: R, giarr: R,
    dietro: ln('M62 92L73 112', 2.6) + ln('M62 92L73 112', 1.2, A), davanti: useH('nap-coppa', 29.4, 25, 24) }),
  B8: fante({ base: G, calze: Y, scarpe: A, calzoni: R, giubba: Y, maniche: B, maniche2: B, cappello: G2, piuma: R,
    risvolti: p('M50 60V99H64.4L62.4 89C63 80 62.4 70 61 60C57.4 58 53 57.6 50 58Z', G2),
    bracSx: 'M40.4 62L35 72L33 80', manoSx: [33, 82], davanti: useH('nap-bastoncino', 30.6, 56, 48, -8) + mano(33, 81) }),
  S8: fante({ base: B, calze: W, scarpe: W, calzoni: G2, giubba: R, maniche: Y, cappello: Y, piuma: B,
    dietro: useH('nap-spada', 64.6, 110, 64, 180), bracSx: 'M40.4 62L35 74L33 84', manoSx: [33, 86], bracDx: 'M59.6 62L64 72L64.4 80', manoDx: [64.6, 82.4],
    davanti: p('M33 86C31 70 28 56 31.4 40C34 52 35 70 33.6 86Z', G) + ln('M31.6 46l-4-3M32 54l-4.6-2.4M32.4 62l-4.6-2M32.8 70l-4.4-1.6M32 50l3.4-3.4M32.4 58l3.6-3M32.8 66l3.2-2.4', 1.2, G) + mano(33, 86) }),
  D10: re({ base: Y, mantello: B, fodera: R, tunica: G, maniche: Y, calze: Y, bavero: Y,
    bracDx: 'M59.6 62L65 74L68 84', manoDx: [68.6, 86], davanti: ln('M70 87L83 106', 2.6) + ln('M70 87L83 106', 1.2, A) + p('M66.4 84.4L72.4 89.2L71 90.6L65.2 86Z', Y) + useH('nap-sole', 74.6, 27, 18) }),
  C10: re({ base: R, mantello: R, fodera: R2, tunica: B, maniche: Y, calze: Y, bavero: W, barba: true,
    collo: 'M36.6 60C42 66 58 66 63.4 60L60 54C54 58 46 58 40 54Z', corona: R,
    davanti: p('M66 74L69.4 73L72.4 104L69 105Z', Y) + mano(67, 88) + useH('nap-coppa', 25, 30, 27) }),
  B10: re({ base: G, mantello: R, fodera: R2, tunica: G, maniche: Y, calze: Y, bavero: W,
    bracDx: 'M59.6 62L66 74L68 82', manoDx: [68.4, 84], davanti: useH('nap-bastoncino', 70, 64, 50, 6) + mano(68.4, 84) }),
  S10: re({ base: B, mantello: R, fodera: R2, tunica: B, maniche: Y, calze: Y, bavero: R, barba: true,
    bracSx: 'M40.4 62L33 72L30 77', manoSx: [29.6, 78.4], bracDx: 'M59.6 62L68 70L76 72', manoDx: [77, 72.4],
    davanti: useH('nap-spada', 29.6, 50, 72) + mano(29.6, 77.6) + useH('nap-sole', 50, 72, 8) }),
  D9: cavallo({ base: Y, gualdrappa: G, sella: Y, calze: R, giubba: G, maniche: R, cappello: berretto(Y, Y), davanti: useH('nap-sole', 74, 29, 17) }),
  C9: cavallo({ base: R, gualdrappa: R, sella: Y, calze: G, giubba: Y, maniche: G, cappello: berretto(R, G), destra: true, davanti: useH('nap-coppa', 74, 27, 22) }),
  B9: cavallo({ base: G, gualdrappa: Y, sella: R, calze: R, giubba: Y, maniche: Y, cappello: berretto(G2, R),
    bracS: 'M68 65L76 70L75 58', manoS: [75, 57], davanti: useH('nap-bastoncino', 77.6, 44, 44, 14) + mano(75, 58) }),
  S9: cavallo({ base: B, gualdrappa: Y, sella: R, calze: R, giubba: G, maniche: R, cappello: berretto(B, Y), destra: true,
    davanti: p('M71.4 42C70.4 34 73.6 27 84.6 21C78.6 28 76.4 34 76.4 42Z', B) + ln('M73.4 38C73.2 32 75.4 28 80 24.4', 0.8, B3) + p('M68 41.4H79.4V44.6H68Z', Y) + p('M72 44.6h3.4v4H72Z', Y2) }),
};

// ---------- composizione delle 40 carte (posizioni in unità della carta, 100×170) ----------
const C_SOLE = (x, y, d) => useH('nap-sole', x, y, d);
const C_COPPA = (x, y, h) => useH('nap-coppa', x, y, h);
const C_BAST = (x, y, h, rot) => useH('nap-bastoncino', x, y, h, rot);
const C_SPAD = (x, y, h, rot) => useH('nap-spadina', x, y, h, rot);
const COMPOSIZIONI = {
  D1: use('nap-asso-D', 50, 85, 100, 170),
  D2: useH('nap-rosa', 50, 45, 52) + useH('nap-rosa', 50, 125, 52),
  D3: C_SOLE(66, 40, 44) + C_SOLE(34, 85, 44) + C_SOLE(66, 130, 44),
  D4: [[27, 29], [73, 29], [27, 141], [73, 141]].map(([x, y]) => C_SOLE(x, y, 31)).join('') + useH('nap-stemma', 50, 85, 58),
  D5: [[26, 27], [74, 27], [26, 143], [74, 143]].map(([x, y]) => C_SOLE(x, y, 28)).join('') + useH('nap-rosa', 50, 85, 56),
  D6: [29, 85, 141].map((y) => C_SOLE(28, y, 24) + C_SOLE(72, y, 24)).join(''),
  D7: [27, 87, 143].map((y) => C_SOLE(28, y, 23) + C_SOLE(72, y, 23)).join('') + C_SOLE(50, 57, 23),
  C1: use('nap-asso-C', 50, 85, 100, 170),
  C2: useH('nap-coppa-larga', 50, 46, 58) + useH('nap-coppa-larga', 50, 124, 58),
  C3: C_COPPA(31, 36, 48) + C_COPPA(69, 85, 48) + C_COPPA(31, 134, 48),
  C4: [[28, 36], [72, 36], [28, 134], [72, 134]].map(([x, y]) => C_COPPA(x, y, 46)).join(''),
  C5: [[27, 31], [73, 31], [50, 85], [27, 139], [73, 139]].map(([x, y]) => C_COPPA(x, y, 41)).join(''),
  C6: [31, 85, 139].map((y) => C_COPPA(28, y, 39) + C_COPPA(72, y, 39)).join(''),
  C7: [29, 89, 143].map((y) => C_COPPA(28, y, 35) + C_COPPA(72, y, 35)).join('') + C_COPPA(50, 59, 35),
  B1: use('nap-asso-B', 50, 85, 100, 170),
  B2: useH('nap-bastone', 36, 85, 144, -3) + useH('nap-bastone', 64, 85, 144, 3),
  B3: [-27, 27, 0].map((r) => `<g transform="rotate(${r} 50 102)">${useH('nap-bastone', 50, 82, 130)}</g>`).join('') + useH('nap-maschera', 50, 102, 36),
  B4: C_BAST(30, 42, 60, -30) + C_BAST(70, 42, 60, 30) + C_BAST(30, 128, 60, 210) + C_BAST(70, 128, 60, 150),
  B5: C_BAST(26, 38, 50, 188) + C_BAST(74, 38, 50, 172) + C_BAST(50, 85, 50, -94) + C_BAST(26, 132, 50, 8) + C_BAST(74, 132, 50, -8),
  B6: C_BAST(23, 43, 50, 186) + C_BAST(50, 43, 50, -4) + C_BAST(77, 43, 50, 6) + C_BAST(23, 127, 50, 186) + C_BAST(50, 127, 50, 176) + C_BAST(77, 127, 50, 6),
  B7: C_BAST(23, 36, 46, 186) + C_BAST(50, 36, 46, 176) + C_BAST(77, 36, 46, 6) + C_BAST(50, 85, 46, -94) + C_BAST(23, 134, 46, 186) + C_BAST(50, 134, 46, 4) + C_BAST(77, 134, 46, 6),
  S1: use('nap-asso-S', 50, 85, 100, 170),
  S2: useH('nap-spada', 31, 85, 140) + useH('nap-spada', 69, 85, 140, 180)
    + arto('M21 79C26 77 30.6 79 30.6 84C30.6 100 69.4 100 69.4 84C69.4 79 74 77 79 79', R, 5) + p('M19 75.6l4.8 1.8-.6 4.8zM81 75.6l-4.8 1.8.6 4.8z', R),
  S3: useH('nap-spada', 22, 85, 136) + useH('nap-spada', 50, 85, 136, 180) + useH('nap-spada', 78, 85, 136)
    + arto('M11 99C15 95 19.6 95 22 97L50 79L78 97C80.4 95 85 95 89 99', R, 4.8) + p('M9 97l3 6.4 2.4-4.4zM91 97l-3 6.4-2.4-4.4z', R),
  S4: C_SPAD(28, 44, 70, 148) + C_SPAD(72, 44, 70, 212) + C_SPAD(28, 126, 70, 32) + C_SPAD(72, 126, 70, -32)
    + arto('M20 86C35 80 65 80 80 86', G, 1.6) + [[22, 84], [30, 80], [42, 79], [58, 79], [70, 80], [78, 84]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y + (i % 2 ? 4 : -2)}" rx="4.4" ry="2" fill="${G}" stroke-width=".6" transform="rotate(${i % 2 ? 20 : -20} ${x} ${y})"/>`).join('')
    + [[33, 83], [50, 81], [67, 83]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${Y}" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="1.6" fill="${R}" stroke="none"/>`).join(''),
  S5: C_SPAD(21, 40, 66, 0) + C_SPAD(21, 130, 66, 180) + C_SPAD(79, 40, 66, 0) + C_SPAD(79, 130, 66, 180) + C_SPAD(50, 85, 60, 270),
  S6: [23, 50, 77].map((x) => C_SPAD(x, 43, 64, 180) + C_SPAD(x, 127, 64, 0)).join(''),
  S7: [23, 50, 77].map((x) => C_SPAD(x, 38, 60, 0) + C_SPAD(x, 132, 60, 180)).join('') + C_SPAD(50, 85, 58, 270),
};

/** I <symbol> del mazzo napoletano (pezzi, figure e le 40 facce «nap-D1»…«nap-B10»). */
export function napoletaneSVG(){
  const facce = Object.entries(COMPOSIZIONI).map(([id, body]) => sym(`nap-${id}`, '0 0 100 170', body)).join('')
    + Object.entries(FIGURE).map(([id, body]) => sym(`nap-${id}`, '0 0 100 170', body)).join('');
  return SOLE + ROSA + COPPA + COPPA_L + BASTONE + BASTONCINO + SPADA + SPADINA + MASCHERA + STEMMA + CAVALLO
    + ASSO_D + ASSO_C + ASSO_B + ASSO_S + facce;
}
