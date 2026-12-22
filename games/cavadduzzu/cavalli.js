// Cavadduzzu · i quattro cavalli, disegnati da zero in SVG: di profilo, al galoppo, tutti rivolti a destra, verso il
// traguardo (il cavallo delle carte napoletane di denari e bastoni guarda a sinistra: sulla pista correva all'indietro).
// Si riconoscono in quattro modi, non solo dal colore: il seme grande sulla gualdrappa (lo stesso disegno delle carte,
// i simboli nap-… di apps/hub/src/carte-napoletane.js), la forma della gualdrappa, quello che hanno in testa e la
// criniera. Ornamenti e pennacchi vengono dai cavalli dei carretti siciliani.
// Le zampe stanno in due gruppi (cv-ant davanti, cv-post dietro): il galoppo lo fa style.css con un transform.
const INK = '#2A1710';
const n = (v) => Math.round(v * 10) / 10;

/** Le tinte e gli ornamenti di ogni cavallo. seme: { id, w, h, giro } il simbolo della carta sulla gualdrappa. */
const TIPI = {
  // denari: baio scuro, tre penne d'oro a ventaglio, gualdrappa tonda
  D: { manto: '#9A5A2E', ombra: '#6E3C1C', crine: '#2E1A10', panno: '#F2B33D', orlo: '#B3261E', seme: { id: 'nap-sole', w: 30, h: 30 },
    gualdrappa: 'M74 52Q100 55 126 52Q132 78 121 92Q100 105 79 92Q68 78 74 52Z',
    crini: 'M171 15Q150 16 141 33Q134 46 120 54Q138 60 148 46Q157 34 173 24Z',
    testa: `<g fill="#F2B33D"><path d="M168 16Q150 8 146 -12Q166 -8 172 13Z"/><path d="M174 14Q184 -4 200 -8Q198 10 179 17Z"/></g><path d="M171 15Q160 -8 173 -20Q187 -7 176 15Z" fill="#B3261E"/>` },
  // coppe: bianco, criniera lunga e mossa, nastro rosso con i fiocchi, gualdrappa a onde
  C: { manto: '#F6EFE2', ombra: '#CDBFA8', crine: '#D9B68A', panno: '#D63C2F', orlo: '#F6D93A', seme: { id: 'nap-coppa', w: 23, h: 32 },
    gualdrappa: 'M73 52Q100 55 127 52L131 89Q123 102 116 91Q108 104 100 92Q92 104 84 91Q77 102 69 89Z',
    crini: 'M172 14Q152 10 140 22Q124 24 122 38Q108 40 104 50Q120 58 134 52Q150 50 152 38Q164 34 174 24Z',
    testa: `<g fill="#D63C2F"><circle cx="171" cy="9" r="8"/><circle cx="158" cy="13" r="6.5"/><circle cx="147" cy="22" r="5.5"/></g>` },
  // spade: palomino, criniera tagliata dritta a punte, frontale con la punta, gualdrappa a punta
  S: { manto: '#EDBE55', ombra: '#B9862A', crine: '#FFF8E6', panno: '#2D55B0', orlo: '#FFF8E6', seme: { id: 'nap-spadina', w: 14, h: 42, giro: 40 },
    gualdrappa: 'M72 52Q100 55 128 52L131 79L100 110L69 79Z',
    crini: 'M172 20L164 7L160 20L150 12L149 27L138 22L139 36L128 34L130 46L117 45L120 55L140 52L154 38L174 26Z',
    testa: `<path d="M168 17L185 -14L183 19Z" fill="#2D55B0"/><path d="M165 19Q176 13 188 24L186 30Q176 21 164 25Z" fill="#D7DBE0"/>` },
  // bastoni: pezzato, ghirlanda di foglie al collo e in testa, gualdrappa quadrata con le frange
  B: { manto: '#FBF3E4', ombra: '#C98F5E', crine: '#A5562A', panno: '#2F8A3E', orlo: '#F6D93A', seme: { id: 'nap-bastoncino', w: 15, h: 37, giro: 24 }, pezze: true,
    gualdrappa: 'M72 52Q100 55 128 52L130 91L70 91Z', frange: true,
    crini: 'M171 15Q153 14 144 30Q136 44 122 54Q140 58 150 46Q158 36 173 25Z',
    testa: `<g fill="#2F8A3E"><path d="M170 15Q160 2 148 4Q152 17 168 19Z"/><path d="M173 14Q172 -4 182 -10Q190 4 179 17Z"/><path d="M166 20Q152 18 146 28Q158 34 169 25Z"/></g><circle cx="172" cy="16" r="4.5" fill="#D63C2F"/>` },
};

const CORPO = 'M57 64Q66 51 86 52Q104 55 120 54Q134 52 143 38Q152 22 167 17L169 4Q178 9 180 20Q188 27 195 37Q202 44 207 49Q212 56 205 62Q198 66 190 60Q182 57 175 55Q168 60 166 70Q163 88 148 95Q132 102 112 98Q92 96 80 101Q62 106 53 92Q47 76 57 64Z';
const CODA = 'M58 62Q40 48 22 54Q8 58 -4 50Q0 66 16 70Q4 76 -2 74Q10 88 32 82Q48 78 56 78Z';
/** Una zampa: coscia larga e stinco sottile, con il contorno; pts: anca, ginocchio, zoccolo. */
function zampa([a, k, z], c){
  const d = `M${a}L${k}L${z}`, stinco = `M${k}L${z}`;
  const [kx, ky] = k.split(' ').map(Number), [zx, zy] = z.split(' ').map(Number), l = Math.hypot(zx - kx, zy - ky), ux = (zx - kx) / l, uy = (zy - ky) / l;
  const zoccolo = `M${n(zx - uy * 6 - ux * 2)} ${n(zy + ux * 6 - uy * 2)}L${n(zx + uy * 6 - ux * 2)} ${n(zy - ux * 6 - uy * 2)}L${n(zx + uy * 7.5 + ux * 9)} ${n(zy - ux * 7.5 + uy * 9)}L${n(zx - uy * 7.5 + ux * 9)} ${n(zy + ux * 7.5 + uy * 9)}Z`;
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${INK}" stroke-width="16"/><path d="M${a}L${k}" stroke="${INK}" stroke-width="24"/>
    <path d="${stinco}" stroke="${c}" stroke-width="10"/><path d="M${a}L${k}" stroke="${c}" stroke-width="18"/></g><path d="${zoccolo}" fill="${INK}"/>`;
}

/**
 * Il cavallo di un seme, rivolto a destra. → <svg>, decorativo: quale cavallo è e dove sta lo dice il testo accanto
 */
export function cavalloSVG(seme, { classe = '' } = {}){
  const t = TIPI[seme];
  if (!t) return '';
  const { id, w, h, giro = 0 } = t.seme;
  return `<svg class="cv-cav cv-cav-${seme}${classe ? ` ${classe}` : ''}" viewBox="-8 -24 224 168" aria-hidden="true" focusable="false">
    <g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <g class="cv-ant" stroke="none">${zampa(['142 84', '166 106', '190 114'], t.ombra)}</g>
      <g class="cv-post" stroke="none">${zampa(['74 88', '58 114', '30 122'], t.ombra)}</g>
      <path class="cv-coda" d="${CODA}" fill="${t.crine}"/>
      <g class="cv-ant" stroke="none">${zampa(['144 82', '178 92', '204 84'], t.manto)}</g>
      <g class="cv-post" stroke="none">${zampa(['70 84', '40 102', '14 98'], t.manto)}</g>
      <path d="${CORPO}" fill="${t.manto}"/>
      ${t.pezze ? `<g fill="#B8622F" stroke="none"><path d="M59 66Q66 54 76 54Q72 74 62 84Q52 84 59 66Z"/><path d="M128 53Q140 48 146 38Q158 48 160 66Q148 82 134 76Q124 66 128 53Z"/><path d="M183 27Q192 34 197 41L188 46Q180 38 183 27Z"/></g>` : ''}
      <path d="M62 98Q84 92 112 95Q136 98 156 84Q150 95 132 98Q92 96 80 100Q68 103 62 98Z" fill="${t.ombra}" stroke="none"/>
      <path d="${t.crini}" fill="${t.crine}"/>
      <path d="M186 57L189 45M168 48L189 45L196 37" fill="none" stroke="${t.panno}" stroke-width="4"/>
      <circle cx="181" cy="35" r="3.6" fill="${INK}" stroke="none"/><circle cx="182.2" cy="33.8" r="1.2" fill="#fff" stroke="none"/>
      <circle cx="203" cy="53" r="1.8" fill="${INK}" stroke="none"/>
      ${t.testa}
      <path d="${t.gualdrappa}" fill="${t.panno}"/>
      <path d="${t.gualdrappa}" fill="none" stroke="${t.orlo}" stroke-width="2.6" transform="translate(100 73) scale(.88 .86) translate(-100 -73)"/>
      ${t.frange ? `<path d="M75 93V101M85 93V102M95 93V102M105 93V102M115 93V102M125 93V101" stroke="${t.orlo}" stroke-width="4"/>` : ''}
      <circle cx="100" cy="74" r="17" fill="#FFFDF6" stroke-width="2.4"/>
      <use href="#${id}" x="${n(100 - w / 2)}" y="${n(74 - h / 2)}" width="${w}" height="${h}"${giro ? ` transform="rotate(${giro} 100 74)"` : ''}/>
    </g></svg>`;
}
