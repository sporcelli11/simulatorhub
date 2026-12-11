// Mercante in fiera · figure disegnate da zero (gruppo 3): frutta e fiori come nature morte su un tavolo di legno,
// le figure femminili e l'Artista come stampe ottocentesche colorate a mano. Stile e metodo dello Struzzo (gruppo 1):
// fondo, terreno o tavolo, ombra, soggetto grande con contorno marrone sottile e volumi sovrapposti, vignetta.
// Le piccole funzioni qui sotto scrivono solo testo SVG (forma + la sua copia con la luce), per non ripetere ogni path.
const T = 'stroke="#3B2A1E" stroke-width=".7" stroke-linejoin="round" stroke-linecap="round"';
/** forma colorata e, sopra, la stessa forma con la luce (mf-volume, mf-volume-lato o mf-tondo) */
const V = (d, c, l = 'mf-volume') => `<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#${l})"/>`;
/** tratti sottili senza contorno: pieghe, venature, riflessi */
const L = (d, c, w = 0.5, o = 0.5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`;
const VIGNETTA = '<rect width="100" height="100" fill="url(#mf-vignetta)"/>';
const n1 = (x) => Math.round(x * 10) / 10;

// la natura morta: parete chiara, piano del tavolo da y 64, bordo davanti più scuro, venature tenui
const TAVOLO = '<rect width="100" height="100" fill="url(#mf-interno)"/><rect width="100" height="64" fill="url(#mf-volume-lato)" opacity=".5"/>'
  + '<path d="M0 64H100V91H0Z" fill="url(#mf-legno)"/><path d="M0 64H100V91H0Z" fill="#F2D6AE" opacity=".25"/>'
  + '<path d="M0 91H100V100H0Z" fill="#5E3B1D"/><path d="M0 91H100V100H0Z" fill="url(#mf-volume)"/>'
  + L('M0 69C20 68 45 70 70 69S95 68 100 69M0 75C30 74 50 77 100 75M0 82C18 81 40 83 62 81S90 82 100 82M8 87C30 86 60 88 96 86', '#4A2C14', 0.4, 0.35)
  + '<path d="M0 64H100" stroke="#3B2A1E" stroke-width=".5" opacity=".6"/><path d="M0 91.3H100" stroke="#E8C394" stroke-width=".6" opacity=".6"/>';

/** una carota distesa, dal colletto (a) alla punta (b), larga w al colletto, con gli anelli e le foglie che salgono */
const carota = (ax, ay, bx, by, w, foglie) => {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), px = -dy / l * w, py = dx / l * w;
  const p = (t, s) => `${n1(ax + dx * t + px * s)} ${n1(ay + dy * t + py * s)}`;
  const d = `M${p(0, 1)}C${p(0.45, 0.85)} ${p(0.8, 0.35)} ${n1(bx)} ${n1(by)}C${p(0.8, -0.35)} ${p(0.45, -0.85)} ${p(0, -1)}C${p(-0.08, -0.7)} ${p(-0.08, 0.7)} ${p(0, 1)}Z`;
  const anelli = [0.18, 0.32, 0.47, 0.62, 0.76].map((t, i) => { const s = (1 - t * 0.9) * (i % 2 ? 0.7 : -0.8); return `M${p(t, s)}L${p(t + 0.03, s * 0.25)}`; }).join('');
  const f = foglie.map(([ex, ey]) => {
    const mx = (ax + ex) / 2 + (ey - ay) * 0.12, my = (ay + ey) / 2 - (ex - ax) * 0.12;
    let r = `M${n1(ax)} ${n1(ay)}Q${n1(mx)} ${n1(my)} ${ex} ${ey}`;
    for (let k = 1; k <= 6; k++) {
      const t = k / 7, qx = (1 - t) * (1 - t) * ax + 2 * t * (1 - t) * mx + t * t * ex, qy = (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * my + t * t * ey;
      const s = 3.4 - k * 0.3;
      r += `M${n1(qx)} ${n1(qy)}l${n1(-s)} ${n1(-s * 0.4)}M${n1(qx)} ${n1(qy)}l${n1(s * 0.5)} ${n1(-s)}`;
    }
    return r;
  }).join('');
  return `<path d="${f}" fill="none" stroke="#557F35" stroke-width="1.1"/>${V(d, '#DD7A2A', 'mf-volume')}${L(anelli, '#8A3F12', 0.45, 0.7)}`;
};

/** il grappolo: file di acini dall'alto in basso, sempre più strette, con un piccolo scarto fisso; ogni acino ha la luce
 *  sopra (mf-tondo) e un riflesso, tutti i riflessi in un solo tratto a puntini */
const grappolo = () => {
  const file = [6, 7, 6, 6, 5, 5, 4, 3, 2, 1], tinte = ['#4E2C52', '#3E2242', '#5A3460', '#462848'];
  let r = '', luci = '', k = 0;
  file.forEach((n, i) => {
    const y = 29 + i * 5.7, x0 = 50 - (n - 1) * 3.9 + (i % 2 ? 1.2 : -0.6), ra = n1(4.3 - i * 0.07);
    for (let j = 0; j < n; j++) {
      k++;
      const x = n1(x0 + j * 7.8 + ((k * 37) % 7 - 3) * 0.35), yy = n1(y + ((k * 53) % 5 - 2) * 0.4);
      r += `<circle cx="${x}" cy="${yy}" r="${ra}" fill="${tinte[k % 4]}"/><circle cx="${x}" cy="${yy}" r="${ra}" fill="url(#mf-tondo)"/>`;
      luci += `M${n1(x - 1.6)} ${n1(yy - 1.8)}h.5`;
    }
  });
  return r + `<path d="${luci}" stroke="#EBDDEE" stroke-width="1.1" opacity=".6"/>`;
};
/** una mela di raggio r, con il picciolo e qualche striatura: c è la sfumatura propria (mf-mele-…) */
const mela = (x, y, r, c, rot = 0) => {
  const p = (a, b) => `${n1(x + a * r)} ${n1(y + b * r)}`;
  const d = `M${p(0, -0.62)}C${p(-0.35, -1)} ${p(-1, -0.95)} ${p(-1, -0.15)}C${p(-1, 0.6)} ${p(-0.5, 1)} ${p(0, 0.9)}C${p(0.5, 1)} ${p(1, 0.6)} ${p(1, -0.15)}C${p(1, -0.95)} ${p(0.35, -1)} ${p(0, -0.62)}Z`;
  return `<g transform="rotate(${rot} ${x} ${y})"><path d="${d}" fill="url(#${c})"/>`
    + L(`M${p(-0.5, -0.6)}C${p(-0.75, -0.1)} ${p(-0.6, 0.5)} ${p(-0.3, 0.8)}M${p(-0.15, -0.55)}C${p(-0.3, 0)} ${p(-0.2, 0.5)} ${p(-0.05, 0.85)}M${p(0.3, -0.58)}C${p(0.4, 0)} ${p(0.35, 0.5)} ${p(0.25, 0.85)}M${p(0.65, -0.5)}C${p(0.85, 0)} ${p(0.7, 0.45)} ${p(0.5, 0.75)}`, '#7A1A14', 0.45, 0.35)
    + `<path d="${d}" fill="url(#mf-tondo)"/>`
    + `<path d="M${p(-0.3, -0.62)}C${p(-0.1, -0.5)} ${p(0.1, -0.5)} ${p(0.3, -0.62)}" fill="none" stroke="#5A2A10" stroke-width=".6" opacity=".5"/>`
    + `<path d="M${p(0, -0.6)}Q${p(0.05, -0.95)} ${p(0.22, -1.18)}" fill="none" stroke="#5A3A1C" stroke-width="1.1"/>`
    + `<ellipse cx="${n1(x - r * 0.45)}" cy="${n1(y - r * 0.3)}" rx="${n1(r * 0.2)}" ry="${n1(r * 0.12)}" fill="#FFF" opacity=".4" stroke="none" transform="rotate(-35 ${n1(x - r * 0.45)} ${n1(y - r * 0.3)})"/></g>`;
};
/** le squame dell'ananasso, disposte sul cilindro del frutto (centro 50,68, raggi 17 e 21) */
const squame = () => {
  let r = '', spine = '';
  for (let j = 0; j < 9; j++) {
    const y = 50.5 + j * 4.5, R = 17 * Math.sqrt(Math.max(0, 1 - ((y - 68) / 21.5) ** 2));
    for (let a = -1.35 + (j % 2) * 0.27; a < 1.4; a += 0.54) {
      const x = 50 + R * Math.sin(a), w = 3.4 * Math.cos(a) * (R / 17) + 0.3, h = 2.5;
      if (w < 0.7) continue;
      r += `M${n1(x)} ${n1(y - h)}L${n1(x + w)} ${n1(y)}L${n1(x)} ${n1(y + h)}L${n1(x - w)} ${n1(y)}Z`;
      spine += `M${n1(x)} ${n1(y - 0.2)}v.3`;
    }
  }
  return `<path d="${r}" fill="url(#mf-ananasso-squama)" stroke="#6A4218" stroke-width=".5"/><path d="${spine}" stroke="#3E2610" stroke-width="1.1" opacity=".75"/>`;
};
/** una foglia lunga e appuntita della corona: dalla base (bx,by) alla punta (px,py), larga w */
const fogliaLunga = (bx, by, px, py, w, c) => {
  const dx = px - bx, dy = py - by, l = Math.hypot(dx, dy), ox = -dy / l * w, oy = dx / l * w;
  const d = `M${n1(bx + ox)} ${n1(by + oy)}Q${n1(bx + dx * 0.5 + ox * 0.8)} ${n1(by + dy * 0.5 + oy * 0.8)} ${px} ${py}Q${n1(bx + dx * 0.5 - ox * 0.6)} ${n1(by + dy * 0.5 - oy * 0.6)} ${n1(bx - ox)} ${n1(by - oy)}Z`;
  return V(d, c, 'mf-volume-lato') + L(`M${bx} ${by}Q${n1(bx + dx * 0.5 + ox * 0.1)} ${n1(by + dy * 0.5 + oy * 0.1)} ${px} ${py}`, '#DCE8C8', 0.4, 0.45);
};

/** il volto, alto 10 (circa 1/7 della figura), girato appena verso sinistra: centro (x,y), poi capelli o copricapo
 *  in coordinate del volto. Occhi piccoli, sopracciglia, naso e bocca a tratti sottili. */
const VOLTO = 'M0 -4.9C2.6 -4.9 3.9 -3 3.9 -.4C3.9 2.6 2.3 4.9 -.1 4.9C-2.3 4.9 -3.9 2.6 -3.9 -.4C-3.9 -3 -2.5 -4.9 0 -4.9Z';
const volto = (x, y, sopra = '', pelle = 'url(#mf-pelle)', labbra = '#B8605A') => `<g transform="translate(${x} ${y})">`
  + `<path d="M3.4 -.6C4.8 -1 5 1.4 3.5 2Z" fill="#E2AE8C" stroke-width=".4"/><path d="${VOLTO}" fill="${pelle}" stroke-width=".55"/><path d="${VOLTO}" fill="url(#mf-tondo)" opacity=".5" stroke="none"/>`
  + '<ellipse cx="-2.4" cy="1.6" rx="1" ry=".6" fill="#E08A7A" opacity=".3" stroke="none"/><ellipse cx="1.8" cy="1.6" rx="1" ry=".6" fill="#E08A7A" opacity=".25" stroke="none"/>'
  + '<g fill="none" stroke-width=".4"><path d="M-2.7 -1.7Q-1.8 -2.3 -.8 -1.8M.5 -1.8Q1.4 -2.3 2.3 -1.7" stroke="#5A3E2B"/><path d="M-2.4 -.5Q-1.7 -1 -.9 -.5M.5 -.5Q1.3 -1 2 -.5" stroke="#3B2A1E"/>'
  + `<path d="M-.3 -.3Q-.6 1.3 -.8 1.8Q-.3 2.2 .3 1.9" stroke="#A06A4E" stroke-width=".35"/><path d="M-1.2 3.1Q-.3 3.5 .8 3.1" stroke="${labbra}" stroke-width=".55"/></g>`
  + '<ellipse cx="-1.65" cy="-.25" rx=".45" ry=".4" fill="#2B1D14" stroke="none"/><ellipse cx="1.25" cy="-.25" rx=".45" ry=".4" fill="#2B1D14" stroke="none"/>'
  + sopra + '</g>';

/** l'ombrellino di carta oliata, visto un po' da sotto: dodici spicchi su un'ellisse inclinata, con le stecche */
const ombrellino = (cx, cy, rx, ry, rot) => {
  const c = Math.cos(rot * Math.PI / 180), sn = Math.sin(rot * Math.PI / 180);
  const pt = (a, k = 1) => { const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k; return `${n1(cx + x * c - y * sn)} ${n1(cy + x * sn + y * c)}`; };
  let bordo = '', stecche = '';
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; bordo += (i ? 'L' : 'M') + pt(a); stecche += `M${n1(cx)} ${n1(cy)}L${pt(a, 0.97)}`; }
  let anello = '';
  for (let i = 0; i < 12; i++) anello += (i ? 'L' : 'M') + pt(i * Math.PI / 6, 0.3);
  return V(bordo + 'Z', '#B4473A', 'mf-tondo') + L(stecche, '#5E1E16', 0.45, 0.6)
    + `<path d="${anello}Z" fill="#E2C07E" opacity=".9"/>` + L(`M${pt(0, 0.86)}` + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => 'L' + pt(i * Math.PI / 6, 0.86)).join(''), '#E2C07E', 0.8, 0.7);
};

/** le spighe di grano: per ognuna (x, y, angolo) un chicco allungato a scaglie con le reste lunghe e sottili */
const spighe = (lista) => {
  let corpi = '', reste = '', chicchi = '';
  for (const [x, y, a] of lista) {
    const r = a * Math.PI / 180, ux = Math.sin(r), uy = -Math.cos(r), vx = -uy, vy = ux;
    const p = (t, s) => `${n1(x + ux * t + vx * s)} ${n1(y + uy * t + vy * s)}`;
    corpi += `M${p(0, 0)}C${p(1.5, 1.4)} ${p(4.5, 1.3)} ${p(6.2, 0)}C${p(4.5, -1.3)} ${p(1.5, -1.4)} ${p(0, 0)}Z`;
    chicchi += `M${p(1.4, 0)}L${p(5.4, 0)}`;
    reste += `M${p(5.6, 0.3)}L${p(10, 1.4)}M${p(6, 0)}L${p(10.6, 0)}M${p(5.6, -0.3)}L${p(10, -1.4)}`;
  }
  return `<path d="${reste}" stroke="#B8923E" stroke-width=".3" opacity=".9"/><path d="${corpi}" fill="#D9B45A" stroke="#8A6424" stroke-width=".4"/><path d="${chicchi}" stroke="#9A7430" stroke-width=".35" opacity=".8"/>`;
};

export const sfumature = '<radialGradient id="mf-mele-rossa" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#E9744A"/><stop offset=".55" stop-color="#B32E22"/><stop offset="1" stop-color="#6E1712"/></radialGradient>'
  + '<radialGradient id="mf-mele-gialla" cx=".38" cy=".35" r=".72"><stop offset="0" stop-color="#EFDB86"/><stop offset=".5" stop-color="#CDAA48"/><stop offset=".8" stop-color="#C0602E"/><stop offset="1" stop-color="#86321C"/></radialGradient>'
  + '<radialGradient id="mf-mele-verde" cx=".4" cy=".35" r=".72"><stop offset="0" stop-color="#D9E08A"/><stop offset=".6" stop-color="#93A845"/><stop offset="1" stop-color="#5A6C22"/></radialGradient>'
  + '<radialGradient id="mf-ananasso-squama" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#E9C46A"/><stop offset=".7" stop-color="#C49038"/><stop offset="1" stop-color="#8E5E22"/></radialGradient>';

export default {
  rosa: TAVOLO
    + '<ellipse cx="52" cy="89.5" rx="15" ry="2.6" fill="url(#mf-ombra)"/>'
    + `<g ${T}>`
    // lo stelo, le spine e le foglie
    + V('M49 47C48.4 60 49.6 74 49 88H51C51.6 74 51.6 60 51 47Z', '#5A7636', 'mf-volume-lato')
    + '<path d="M49.2 55L47.6 54.2L49.1 57ZM50.9 61L52.6 60.4L50.9 63Z" fill="#7A5A30"/>'
    + '<path d="M49.4 57C47 55.6 45.6 55 44 54.6" fill="none" stroke="#4A6A2C" stroke-width=".8"/>'
    + V('M44 54.6C40 48.6 33 47.6 26.5 49.8C30 55.4 37.6 57.6 44 54.6Z', '#4F7234')
    + L('M44 54.6C38 52.4 32 51 27.5 50M40 53.4L37.6 50.4M36 52.4L33 49.6M37.6 53.6L35 55.4M33 52L30 53.8', '#2E4A1C', 0.4, 0.7)
    + '<path d="M50.6 62C53 60.6 54.6 60 56.2 59.6" fill="none" stroke="#4A6A2C" stroke-width=".8"/>'
    + V('M56.2 59.6C60.4 53.8 67.4 53 73.6 55.4C69.8 60.8 62.4 62.6 56.2 59.6Z', '#557A38')
    + L('M56.2 59.6C62 57.6 68 56.4 72.6 55.6M60 58.6L62.6 55.8M64.6 57.6L67.4 55M62.6 59.2L65.2 61M67 58.2L70 59.6', '#2E4A1C', 0.4, 0.7)
    // il calice e la corolla: petali dietro, bocciolo a spirale, petali che si aprono e si arrotolano sul bordo
    + '<path d="M43.5 46L38.4 51.6L46 49L50 55L54 49L61.6 51.6L56.5 46Z" fill="#5C7A3A"/>'
    + '<g stroke-width=".55">'
    + V('M50 19C44.6 14 36 14.6 31.6 19.6C29 23 28.6 27.4 29.6 31C34 27.4 41 25 50 25Z', '#8A1626', 'mf-volume-lato')
    + V('M50 19C55.4 14 64 14.6 68.4 19.6C71 23 71.4 27.4 70.4 31C66 27.4 59 25 50 25Z', '#7A1222', 'mf-volume-lato')
    + '<path d="M29 29C29 42 38 49.4 50 49.4C62 49.4 71 42 71 29C64 25 36 25 29 29Z" fill="#7A1020"/>'
    + V('M42.4 27C41.6 21 44.4 15.6 50.6 13.8C55.4 15.4 58.6 20 57.6 27C54.6 30 45.4 30 42.4 27Z', '#A01C33', 'mf-tondo')
    + L('M46.4 20.6C47.6 17.6 52.6 17.4 54 20.2C53.4 22.6 49.6 23.4 47.8 22C47 20.6 48.8 19.2 51 19.8', '#5E0C1A', 0.5, 0.9)
    + V('M41.4 21.6C38.4 25 38.4 31 42.4 34C46.4 36.4 52.4 35.4 55.4 31.4C50.4 32.2 45.4 30.4 43.6 25.6Z', '#B5263D', 'mf-volume-lato')
    + V('M58.8 20.8C62 24 62.6 31 59 34C56 36.4 50 36.4 47 33.4C52 33.2 56 30.4 57.2 25Z', '#A32038', 'mf-volume-lato')
    + V('M33 26.4C29.6 33 31 41 37 45C42 47.6 47 46.4 49.4 43C42 41.4 37 36 36.4 28.6Z', '#BA2E44', 'mf-volume-lato')
    + V('M67 26.4C70.4 33 69 41 63 45C58 47.6 53 46.4 50.6 43C58 41.4 63 36 63.6 28.6Z', '#A8283E', 'mf-volume-lato')
    + V('M29.4 27.6C26 30.4 25.2 36.4 27.2 41.4C29.4 46.4 35.4 49.8 41.4 49.2C36.4 46.2 32.4 41.2 31.8 35.2C31.6 32 31 29.4 29.4 27.6Z', '#C33A4E', 'mf-volume-lato')
    + V('M70.6 27.6C74 30.4 74.8 36.4 72.8 41.4C70.6 46.4 64.6 49.8 58.6 49.2C63.6 46.2 67.6 41.2 68.2 35.2C68.4 32 69 29.4 70.6 27.6Z', '#B2324A', 'mf-volume-lato')
    + '<path d="M29.4 27.6C27.6 26.6 25.6 27 24.4 28.4C26.4 28.4 27.8 29.2 28.4 30.6ZM70.6 27.6C72.4 26.6 74.4 27 75.6 28.4C73.6 28.4 72.2 29.2 71.6 30.6Z" fill="#D85A6C"/>'
    + V('M36 35C40 39 46 40 50 39C54 40 60 39 64 35C65 43.4 59 49.8 50 49.8C41 49.8 35 43.4 36 35Z', '#C63A4E')
    + '<path d="M36 35C40 39 46 40 50 39C54 40 60 39 64 35C63 37.4 60 40.6 55 41.4C52 41.8 48 41.8 45 41.4C40 40.6 37 37.6 36 35Z" fill="#E27482"/>'
    + L('M38.4 38.4C42 40.4 46 40.8 50 40.6C54 40.8 58 40.4 61.6 38.4M41.6 33.6C44 35 47 35.4 49 34.8M27.6 33C27.4 37 28.6 41 31 44M72.4 33C72.6 37 71.4 41 69 44', '#F6A6B0', 0.5, 0.7)
    + L('M44 44C46 47 48 48.4 50 49M56 44C54 47 52 48.4 50 49M33 36C34.6 40 37 43 40 45.4M67 36C65.4 40 63 43 60 45.4', '#6E0F1E', 0.4, 0.45)
    + '</g>'
    // il vaso di vetro con l'acqua, i riflessi e un petalo caduto
    + '<path d="M42.4 89C40.4 85 41.4 80.6 44.4 77.6C46.8 75 47.6 72 47 68.4L46 66.2H54L53 68.4C52.4 72 53.2 75 55.6 77.6C58.6 80.6 59.6 85 57.6 89Z" fill="#DCEBE8" opacity=".38"/>'
    + '<path d="M42 82C41.6 84.6 41.8 87 42.6 89H57.4C58.2 87 58.4 84.6 58 82C53 83 47 83 42 82Z" fill="#9CC2BE" opacity=".35" stroke="none"/>'
    + '<path d="M42.4 89C40.4 85 41.4 80.6 44.4 77.6C46.8 75 47.6 72 47 68.4L46 66.2H54L53 68.4C52.4 72 53.2 75 55.6 77.6C58.6 80.6 59.6 85 57.6 89Z" fill="none" stroke-width=".55" opacity=".8"/>'
    + '<ellipse cx="50" cy="66.2" rx="4" ry=".9" fill="#E8F2F0" opacity=".5" stroke-width=".45"/>'
    + L('M44.6 79.6C43.2 81.6 43 84.6 43.8 87.2M47.8 68.6C48.2 71.6 47.6 74 46.4 75.6', '#FFF', 0.8, 0.85)
    + L('M55.2 80C56.4 82 56.6 85 56 87.4', '#6E8E8A', 0.5, 0.5)
    + V('M64 86.4C66 83.4 71.4 83 73.4 85.2C71.4 88.2 66 88.6 64 86.4Z', '#B42840', 'mf-tondo')
    + L('M65.6 86.2C67.6 85.2 70 85 72 85.4', '#F49AA4', 0.4, 0.7)
    + '</g>' + VIGNETTA,

  fungo: TAVOLO
    + '<ellipse cx="52" cy="89" rx="40" ry="4.2" fill="url(#mf-ombra)"/>'
    // le foglie delle carote salgono dietro i funghi, le carote distese a destra
    + `<g ${T}>`
    + carota(84, 64, 58, 78, 3, [[78, 22], [88, 26], [96, 36], [70, 30]])
    + carota(91, 72, 63, 88, 3.4, [[94, 30], [99, 44], [86, 34]])
    + carota(80, 76, 56, 90.5, 2.6, [[70, 40]])
    // il porcino grande: gambo panciuto con il reticolo, pori gialli sotto il cappello bruno
    + V('M27 86.6C21.6 84.6 21.6 76 24.6 68C26.6 61 28.6 54 29.6 47.6H46.4C47.4 54 49.4 61 51.4 68C54.4 76 54.4 84.6 49 86.6C42 88 34 88 27 86.6Z', '#E9DFC6', 'mf-volume-lato')
    + L('M31.6 51L34.4 55.4L37.6 51.2L40.6 55.4L43.6 51.2M30.6 56L33.6 60.6L36.6 56.2L39.6 60.8L42.6 56.4L45.6 60.6M33.4 55.4L33.6 60.6M40.6 55.4L39.6 60.8M29.6 61L32 65L35 61.4L38 65.4L41 61.4L44.4 65.6L47 61.6', '#A88E66', 0.35, 0.4)
    + L('M25.6 79C30 83 44 84 51.6 79M27.6 70C28.6 76 28.6 80 28 84', '#B7A47E', 0.5, 0.5)
    + '<path d="M26 85.6C30 87.4 44 87.6 50 85.6" fill="none" stroke="#6E5236" stroke-width=".8" opacity=".6"/>'
    + V('M16.6 45.6C24 50.6 52 50.6 59.4 45.6C55 52.6 21 52.6 16.6 45.6Z', '#D6C27E', 'mf-volume')
    + V('M15 45.4C13.6 33 24 23.6 38 23.6C52 23.6 62.4 33 61 45.4C54 49.6 22 49.6 15 45.4Z', '#7A4826', 'mf-tondo')
    + L('M15.4 45.6C22 49.2 54 49.2 60.6 45.6', '#C99E66', 0.8, 0.8)
    + '<path d="M22 32C26 27 33 25.6 38 26" fill="none" stroke="#E8C79C" stroke-width="1.4" opacity=".35"/>'
    // il porcino piccolo, davanti
    + V('M50 90.4C47.8 88.6 47.8 83.4 49.8 79.4C51 76.4 52 73.4 52 70.4H60C60 73.4 61 76.4 62.2 79.4C64.2 83.4 64.2 88.6 62 90.4C58 91.2 54 91.2 50 90.4Z', '#EDE3CB', 'mf-volume-lato')
    + L('M53 73L54.8 75.8L56.8 73.2L58.8 75.8M52.6 77L54.4 79.6L56.6 77.2L58.6 79.8L60.6 77.4', '#A88E66', 0.35, 0.6)
    + V('M46.6 70.6C47.4 71.6 64.6 71.6 65.4 70.6C63.6 73.6 48.4 73.6 46.6 70.6Z', '#D8C684')
    + V('M45.4 70.8C45 63 50 58 56 58C62 58 67 63 66.6 70.8C62.6 73.2 49.4 73.2 45.4 70.8Z', '#8A5530', 'mf-tondo')
    + L('M45.8 71C50 72.8 62 72.8 66.2 71', '#CFA66E', 0.7, 0.8)
    + '<path d="M49 63.6C51 61 54 60 56.6 60.2" fill="none" stroke="#EAC9A0" stroke-width="1.1" opacity=".35"/>'
    // terriccio e un po' di muschio sul tavolo
    + '<path d="M23 87.6C26 86.4 29 87.8 27 89C25 89.6 22.6 89 23 87.6ZM46 90.6C48 89.8 50 90.6 49 91.2Z" fill="#6A5236" opacity=".7" stroke="none"/>'
    + '<path d="M18 88.4C20 86.4 23 86.8 24 88.4C22 89.4 19.6 89.4 18 88.4Z" fill="#6E8A3E" stroke-width=".4"/>'
    + '</g>' + VIGNETTA,
  uva: TAVOLO
    + '<ellipse cx="50" cy="88" rx="34" ry="4" fill="url(#mf-ombra)"/>'
    + `<g ${T}>`
    // il piatto di peltro
    + '<ellipse cx="50" cy="85" rx="31" ry="6.2" fill="url(#mf-argento)"/><ellipse cx="50" cy="84.6" rx="23" ry="4.2" fill="#9AA0A6"/><ellipse cx="50" cy="84.6" rx="23" ry="4.2" fill="url(#mf-volume)"/>'
    + L('M22 83.4C30 80.6 42 79.6 52 79.8', '#FFF', 0.8, 0.7)
    // la foglia di vite dietro, il tralcio legnoso e il viticcio
    + V('M50 24C46 18 40 15 33 16L35 12.6C30 11.6 25 13.6 23 17.4L26.6 18.6C21.6 21 19.6 26 21 30.6L24.6 28.6C24 33 26 37 30 38.6L31 34.6C35 37.6 41 37 44.6 33.6C48 30.6 50 27.6 50 24Z', '#6E8A3E')
    + L('M50 24L27 16M50 24L23 25M50 24L31 35M38 20L36 14.6M36 26L30 30.6M40 29L38 35', '#2F4A1A', 0.45, 0.6)
    + V('M54 25C58 19 64 17 70 18.6L68.6 15.4C73 15 77 17.6 78 21.4L75 22C78 25 78.6 29.4 76.6 32.4L73.6 30C72.6 33.6 69 36 65 35.6L65.4 32.4C61.4 33.6 57 31.6 55 28.4Z', '#7C9548')
    + L('M54 25L75 20M54 25L74 29M62 23L66 16.6M64 27L70 33', '#2F4A1A', 0.45, 0.6)
    + '<path d="M50.6 27C51 22 52 18 54.6 13.6L57 14.6C55 18.4 53.6 22 53.4 27Z" fill="#7A5634"/><path d="M50.6 13.6C53 12.4 57.6 12.4 60 13.8" fill="none" stroke="#7A5634" stroke-width="1.6"/>'
    + L('M59.6 13.8C63 12 66 13 66 15.4C66 17.6 63.6 17.6 63.4 16C63.2 14.6 65 14.4 65 15.4', '#6A7E34', 0.7, 0.9)
    + '</g>'
    // gli acini, ognuno con il suo volume e il suo riflesso
    + `<g stroke="#2A1A2A" stroke-width=".4" stroke-linecap="round">${grappolo()}</g>`
    + '<rect width="100" height="100" fill="url(#mf-vignetta)"/>',

  mele: TAVOLO
    + '<ellipse cx="50" cy="88.6" rx="38" ry="4.2" fill="url(#mf-ombra)"/>'
    + `<g ${T}>`
    + '<ellipse cx="50" cy="64" rx="33" ry="4" fill="#C9BC9E"/>'
    + mela(33, 57, 12.5, 'mf-mele-rossa', -8)
    + mela(67, 58, 12, 'mf-mele-gialla', 10)
    + mela(50, 38, 12.5, 'mf-mele-rossa', 4)
    + mela(50, 62, 12.5, 'mf-mele-verde', -3)
    // la ciotola di maiolica, bianca con le righe blu
    + V('M17 64C18 76 30 87.6 50 87.6C70 87.6 82 76 83 64Z', '#ECE5D4', 'mf-volume-lato')
    + L('M19.6 70.6C30 74 70 74 80.4 70.6M24 78C34 81 66 81 76 78', '#3F5E8C', 1, 0.7)
    + L('M30 74.6Q33 76.6 36 74.6Q39 76.6 42 74.6M58 74.6Q61 76.6 64 74.6Q67 76.6 70 74.6', '#3F5E8C', 0.6, 0.55)
    + '<path d="M17 64C26 68 74 68 83 64" fill="none" stroke-width=".6"/>'
    + L('M20 66C30 70 70 70 80 66', '#FFF', 0.7, 0.6)
    // la foglia e una mela sul tavolo, davanti
    + V('M13 86C17 81 24 80 28 82.6C24 86.6 18 88 13 86Z', '#5E7E36')
    + L('M13.4 85.6C18 84 23 83 27.4 82.8', '#2F4A1A', 0.4, 0.7)
    + mela(81, 82.4, 8.6, 'mf-mele-rossa', 18)
    + '</g>' + VIGNETTA,

  ananasso: TAVOLO
    + '<ellipse cx="51" cy="88.6" rx="24" ry="3.6" fill="url(#mf-ombra)"/>'
    + `<g ${T}>`
    // la corona: foglie lunghe, dure e appuntite, verde grigio, dalle più lontane alle più vicine
    + fogliaLunga(47, 49, 28.1, 33.4, 3.4, '#4A6A42') + fogliaLunga(54, 49, 72.9, 32.6, 3.4, '#46643E') + fogliaLunga(47, 48, 33.1, 22.6, 3.4, '#55764A') + fogliaLunga(54, 48, 67.9, 21.8, 3.4, '#4F6E46') + fogliaLunga(48, 48, 39.8, 16, 3.4, '#62844F') + fogliaLunga(53, 48, 60.4, 15.2, 3.4, '#5A7C4C') + fogliaLunga(50, 48, 50, 11.9, 3.6, '#6A8C56') + fogliaLunga(48, 49, 43.1, 23.6, 3.6, '#749460') + fogliaLunga(52, 49, 57.7, 22.8, 3.6, '#6A8A58') + fogliaLunga(47, 50, 34.7, 38.5, 3.4, '#7B9A64') + fogliaLunga(54, 50, 66.3, 37.7, 3.4, '#6E8E5C') + fogliaLunga(49, 50, 44.9, 33.6, 3.4, '#86A46C') + fogliaLunga(51, 50, 55.9, 32.8, 3.4, '#7E9C66')
    + fogliaLunga(46, 51, 30.4, 44.4, 2.9, '#5E7E4E') + fogliaLunga(55, 51, 70.6, 43.6, 2.9, '#58784A') + fogliaLunga(47, 50, 38, 41.8, 2.9, '#8AA870') + fogliaLunga(53, 50, 62.8, 41, 2.9, '#82A06A')
    // il frutto: buccia a squame, ognuna con la sua punta scura
    + '<path d="M50 46.6C60 46.6 67.4 56 67.4 68C67.4 80.6 60 89.4 50 89.4C40 89.4 32.6 80.6 32.6 68C32.6 56 40 46.6 50 46.6Z" fill="#9C6A2A"/>'
    + squame()
    + '<path d="M50 46.6C60 46.6 67.4 56 67.4 68C67.4 80.6 60 89.4 50 89.4C40 89.4 32.6 80.6 32.6 68C32.6 56 40 46.6 50 46.6Z" fill="url(#mf-tondo)"/>'
    + '<path d="M50 46.6C60 46.6 67.4 56 67.4 68C67.4 80.6 60 89.4 50 89.4C40 89.4 32.6 80.6 32.6 68C32.6 56 40 46.6 50 46.6Z" fill="none"/>'
    + fogliaLunga(48, 50, 42, 44, 1.6, '#86A46C') + fogliaLunga(52, 50, 58, 44, 1.6, '#7C9A64')
    + '</g>' + VIGNETTA,
  castellana: '<rect width="100" height="100" fill="url(#mf-cielo)"/>'
    // in lontananza un colle con il castello, poi il prato fiorito
    + '<path d="M0 60C10 52 22 50 34 56C46 60 60 55 74 57C86 58 94 55 100 56V68H0Z" fill="#A7B488" opacity=".8"/>'
    + '<path d="M9 52V43H11V41.6H12.4V43H14V46H17V40H16V38.4H17.4V39.6H18.6V38.4H20V40H19V46H22V44.4H23.4V46H24.6V44.4H26V52Z" fill="#9BA2A2" opacity=".85"/>'
    + '<path d="M17.4 36L18.2 33L19 36ZM18.2 33V31" fill="#8A3A3A" stroke="#6E6E6E" stroke-width=".3" opacity=".8"/>'
    + '<path d="M0 66C20 62 40 63 60 62C76 61 90 62 100 61V100H0Z" fill="url(#mf-prato)"/>'
    + L('M4 74C10 72 16 73 22 72M70 76C78 74 86 75 94 73M10 86C20 84 28 85 34 84', '#E8F0C8', 0.6, 0.35)
    + '<path d="M12 79h.1M18 82h.1M84 80h.1M90 86h.1M8 90h.1M26 92h.1" stroke="#F2E6A8" stroke-width="1.4" stroke-linecap="round"/><path d="M15 85h.1M80 88h.1M88 77h.1" stroke="#E6A0A8" stroke-width="1.4" stroke-linecap="round"/>'
    + '<ellipse cx="54" cy="90" rx="30" ry="4" fill="url(#mf-ombra)"/>'
    + `<g ${T}>`
    // il velo che scende dal copricapo, dietro alla figura
    + '<path d="M61.4 3.4C65.4 14 66.4 32 63.4 52C61 50 58.6 47 57 44C59 32 59.6 18 61.4 3.4Z" fill="#F4F0E6" opacity=".6"/>'
    + L('M62 8C63.6 20 63.8 34 62 48M60.4 14C61 24 60.6 34 59.4 42', '#B8B0A0', 0.4, 0.6)
    // la veste lunga, blu, con lo strascico e le pieghe
    + V('M43.6 43C41 55 36 72 30 90.4C44 91.6 58 91.6 70 90.4C75 90.6 80 90.4 85 91.4C81 88 75 86 70.4 84C64.6 70 58.4 55 55.4 43Z', '#3E5776', 'mf-volume-lato')
    + L('M46 46C45 60 42 76 39 90M49.4 46C49.4 62 48.6 78 48 90.6M52.6 46C54 60 57 76 59 90.4M54.6 47C58 60 63 74 66 88M44.6 50C42 64 38 78 34 89', '#1E2E44', 0.55, 0.5)
    + L('M47.6 47C47.2 62 45.4 76 43.6 90M51 47C51.6 62 53 76 54 90.6', '#9DB2CC', 0.5, 0.45)
    + '<path d="M30 90.4C44 91.6 58 91.6 70 90.4L70.6 92.2C58 93.4 44 93.4 29.4 92.2Z" fill="#F2EEE4" stroke-width=".5"/>'
    + '<path d="M34 91.8h.1M40 92.2h.1M46 92.4h.1M52 92.4h.1M58 92.2h.1M64 92h.1" stroke="#2B2420" stroke-width=".8" stroke-linecap="round"/>'
    // il busto, il collo di pelliccia, la cintura d'oro
    + V('M43.2 33C44.8 31.4 47 31 49.2 31.6C51.6 31 54 31.4 56 33L55.4 43.4H43.6Z', '#435E7E')
    + V('M47.6 27.4L47.2 32H51.6L51 27.2Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + '<path d="M43.4 32.8C45.6 31.8 47.6 32.4 49.3 36.6C51 32.4 53.2 31.8 55.8 32.8L54.8 35.2C52.6 35.2 51 37.4 49.3 40C47.6 37.4 46 35.2 44.2 35.2Z" fill="#F2EEE4" stroke-width=".5"/>'
    + '<path d="M45.4 33.6h.1M53.4 33.6h.1M47.6 36.4h.1M51 36.4h.1" stroke="#2B2420" stroke-width=".7" stroke-linecap="round"/>'
    + V('M43.4 41.4C47 42.2 52 42.2 55.6 41.4L55.8 43.6C52 44.4 47 44.4 43.2 43.6Z', 'url(#mf-oro)')
    + '<path d="M46.4 31.8Q49.3 35 52.2 31.8" fill="none" stroke="#D5A33A" stroke-width=".5"/><circle cx="49.3" cy="34.6" r=".6" fill="#B03030" stroke-width=".3"/>'
    // le maniche larghe e lunghe, orlate di pelliccia; le mani giunte in vita
    + V('M43.6 33C40.6 36 39.6 42 40.2 47C37.6 56 36.6 64 37.6 71C41 72 44 71 46 69C46 61 46.6 53 47.6 47.6L46.4 36Z', '#3A5270', 'mf-volume-lato')
    + V('M55.4 33C58.4 36 59.4 42 58.8 47C61.4 56 62.4 64 61.4 71C58 72 55 71 53 69C53 61 52.4 53 51.4 47.6L52.6 36Z', '#344B68', 'mf-volume-lato')
    + L('M41.6 40C41 50 40 60 39.6 70M57.4 40C58 50 59 60 59.4 70M44 50C43.6 58 43.6 64 44 70', '#1E2E44', 0.5, 0.5)
    + '<path d="M37.6 71C41 72 44 71 46 69L46.4 70.8C44.4 73 41 74 37.4 73Z" fill="#F2EEE4" stroke-width=".5"/><path d="M61.4 71C58 72 55 71 53 69L52.6 70.8C54.6 73 58 74 61.6 73Z" fill="#F2EEE4" stroke-width=".5"/>'
    + '<path d="M45.4 44.4L48 43.8L48.4 46.6L45.8 47.4ZM53.4 44.4L50.8 43.8L50.4 46.6L53 47.4Z" fill="#F2EEE4" stroke-width=".45"/>'
    + V('M47.6 44.6C48.6 43.8 50.4 43.8 51.2 44.6C51.4 46.6 50.4 48.2 49.4 48.4C48.4 48.2 47.4 46.6 47.6 44.6Z', 'url(#mf-pelle)', 'mf-tondo')
    + L('M48.6 45.6L48.8 47.6M49.6 45.4L49.8 47.8M50.4 45.6L50.2 47.4', '#A87458', 0.3, 0.7)
    // il volto e il copricapo a cono (hennin) con la fascia di velluto
    + volto(49, 23.4, V('M-4.4 -1.8C-3.6 -4.4 1 -6.2 4.6 -4.6L12.2 -20.2C11.6 -19.8 11 -19.8 10.6 -20Z', '#86303C', 'mf-volume-lato')
      + L('M-2 -3.6L10.8 -19.4M1.4 -5L11.4 -19.6', '#E8A0A8', 0.4, 0.55)
      + '<path d="M-4.4 -1.8C-3.6 -4.4 1 -6.2 4.6 -4.6L4.4 -3.2C1 -4.4 -2.6 -3.2 -3.6 -.8Z" fill="#2B1E1A"/>'
      + '<path d="M-3.8 -1.2C-3.9 0 -3.9 1 -3.6 1.8" fill="none" stroke="#8A6236" stroke-width=".6"/>'
      + '<path d="M3.9 -2.6C5 -1 5.4 2 4.6 5" fill="none" stroke="#F4F0E6" stroke-width=".8" opacity=".7"/>')
    + '</g>' + VIGNETTA,
  giapponesina: '<rect width="100" height="100" fill="url(#mf-tramonto)"/>'
    // un ramo di ciliegio in fiore, monti lontani, il vialetto di ghiaia con le pietre
    + '<path d="M0 60C12 50 22 46 30 52C38 46 48 50 56 56C68 50 82 48 100 56V68H0Z" fill="#B8A898" opacity=".45"/>'
    + '<path d="M0 64C20 62 40 63 60 62C76 61 90 62 100 62V100H0Z" fill="url(#mf-sabbia)"/>'
    + L('M0 70C30 68 70 70 100 69M0 79C26 77 72 79 100 78', '#A58A62', 0.4, 0.4)
    + '<ellipse cx="22" cy="80" rx="8" ry="2.2" fill="#A69C88" opacity=".7"/><ellipse cx="80" cy="84" rx="9" ry="2.4" fill="#A69C88" opacity=".7"/><ellipse cx="16" cy="92" rx="10" ry="2.6" fill="#A69C88" opacity=".6"/>'
    + '<path d="M0 10C8 12 14 16 20 15C24 14.6 27 16 30 19M12 14C14 9 18 7 22 7M20 15C22 19 21 23 24 26" fill="none" stroke="#4A3226" stroke-width="1.2" stroke-linecap="round"/>'
    + '<path d="M6 10h.1M10 15h.1M15 11h.1M18 8h.1M22 7.6h.1M24 15h.1M27 18h.1M30 19.4h.1M21 20h.1M23.6 25.4h.1M3 12.6h.1M13 17h.1" stroke="#EFC4CC" stroke-width="2.4" stroke-linecap="round"/>'
    + '<path d="M8 12h.1M17 13h.1M26 16h.1M22 23h.1M20 9h.1" stroke="#F8E2E6" stroke-width="1.8" stroke-linecap="round"/>'
    + '<ellipse cx="50" cy="90.6" rx="18" ry="3" fill="url(#mf-ombra)"/>'
    + `<g ${T}>`
    + ombrellino(66, 20, 22, 14, -18)
    + '<path d="M66 20L55.4 48" fill="none" stroke="#6A4A2A" stroke-width="1"/>'
    // il kimono lungo e stretto, verde acqua scuro, con la fodera rossa all'orlo
    + '<path d="M40.4 88C40 89 39.8 90 39.6 90.6H58.6L58.2 88Z" fill="#A6343A"/>'
    + V('M42.4 32C41 44 40.6 60 40.4 76C40.2 82 40.2 85 40 88.4C46 89.4 52 89.4 58.2 88.4C58 84 57.6 80 57.4 74C57 60 56.6 44 55.6 32C52 30.6 46 30.6 42.4 32Z', '#2E5A68', 'mf-volume-lato')
    + L('M45.4 47C46 60 46.8 75 47.4 88.8M50 48C50.6 62 51.6 76 52.6 89M43 52C42.6 64 42.4 76 42.4 88M55 52C55.6 64 56 76 56.6 88', '#15323C', 0.5, 0.5)
    + '<path d="M44.6 47C45.4 62 46.4 76 47 88.8" fill="none" stroke="#E8D8C0" stroke-width=".6"/>'
    + '<path d="M44 56h.1M51 60h.1M42.6 70h.1M54 72h.1M48 78h.1M44 84h.1M55.6 84h.1M49 66h.1M53 52h.1" stroke="#F2E2E4" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>'
    + '<path d="M44 56.6h.1M51 60.6h.1M54 72.6h.1M48 78.6h.1" stroke="#D89AA4" stroke-width=".8" stroke-linecap="round"/>'
    // le calze bianche e i sandali
    + '<path d="M44.6 90.6C44.4 89.4 45.4 88.6 47 88.8C48.4 89 48.6 90.2 48.4 91.2ZM50.4 91C50.4 89.8 51.6 89 53 89.2C54.4 89.4 54.6 90.4 54.4 91.4Z" fill="#F4F0E6" stroke-width=".5"/>'
    + '<path d="M44 91.2H49M50 91.6H55" stroke="#5A3A24" stroke-width="1.1"/>'
    // il collo del kimono a «y», l'obi largo con il cordoncino
    + V('M47.6 26.6L47.2 31.4H51L50.6 26.4Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + '<path d="M46.4 31.2L49.2 35.6L52.4 31M45 31.6L48.6 38.4M53.8 31.4L46.6 40" fill="none" stroke="#F4EEE2" stroke-width="1.2"/>'
    + V('M41.8 39.4C46 40.4 52 40.4 56.2 39.4L56.6 46.6C52 47.6 46 47.6 41.6 46.6Z', '#C9A04A')
    + L('M42 41.2C46 42 52 42 56.2 41.2M41.8 45C46 45.8 52 45.8 56.4 45', '#8C6418', 0.5, 0.7)
    + '<path d="M41.8 43.2C46 44 52 44 56.4 43.2" fill="none" stroke="#A6343A" stroke-width=".9"/><ellipse cx="49" cy="43.8" rx="1.2" ry=".8" fill="#5E9A8A" stroke-width=".4"/>'
    // le maniche lunghe; la mano sinistra regge il manico dell'ombrellino, la destra tiene la manica
    + V('M42.4 32C39.6 36 38.6 43 38.8 49C38.2 57 38.6 65 40.2 70C43.2 71 45.6 70 46.6 68L46.2 50L44.6 38Z', '#2B5462', 'mf-volume-lato')
    + L('M40.6 44C40 54 40.2 62 41 69M43.4 50C43.2 58 43.4 64 44 68.6', '#15323C', 0.5, 0.5)
    + '<path d="M40.2 70C43.2 71 45.6 70 46.6 68" fill="none" stroke="#A6343A" stroke-width=".9"/>'
    + V('M44.6 47.6C45.6 46.8 47.6 47 48 48C48 49.6 47 50.6 46 50.6C45 50.4 44.4 49.2 44.6 47.6Z', 'url(#mf-pelle)', 'mf-tondo')
    + V('M55.6 32C58.6 34 60.2 38.6 59.4 42.6C59.8 50 59.4 58 58 64C55.4 65 53 64 52 62.4L52.8 46L54 38Z', '#2B5462', 'mf-volume-lato')
    + L('M57.6 44C58 52 57.6 58 56.6 63', '#15323C', 0.5, 0.5)
    + '<path d="M58 64C55.4 65 53 64 52 62.4" fill="none" stroke="#A6343A" stroke-width=".9"/>'
    + V('M53.4 41.8C54.4 40.8 56.6 41 57.2 42.2C57.4 43.8 56.4 45 55.2 45C54 44.8 53.2 43.4 53.4 41.8Z', 'url(#mf-pelle)', 'mf-tondo')
    + '<path d="M56.4 42.2L57.6 39.8" fill="none" stroke="#6A4A2A" stroke-width="1"/>'
    // il volto e l'acconciatura raccolta, nera, con il pettine e il fermaglio a fiore
    + volto(49, 21.8, V('M-3.9 -1C-4.8 -4.6 -2.6 -6.8 0 -6.8C2.8 -6.8 4.8 -4.6 3.9 -1C3.4 -3 2 -4.2 0 -4.2C-1.8 -4.2 -3.2 -3.2 -3.9 -1Z', '#1E1A1C', 'mf-tondo')
      + V('M-4 -3.4C-6.4 -3 -6.8 0 -4.4 1.2C-4.2 -.4 -4 -2 -3.6 -3.2ZM4 -3.4C6.4 -3 6.8 0 4.4 1.2C4.2 -.4 4 -2 3.6 -3.2Z', '#1E1A1C', 'mf-tondo')
      + V('M-3.6 -7C-3.6 -10.4 3.6 -10.4 3.6 -7C2 -6 -2 -6 -3.6 -7Z', '#1E1A1C', 'mf-tondo')
      + L('M-2.6 -5.6C-1 -6.2 1 -6.2 2.6 -5.6M-2.4 -8.4C-1 -9.2 1 -9.2 2.4 -8.4', '#7A7A86', 0.4, 0.6)
      + '<path d="M-3.4 -6.4C-1 -7.2 1 -7.2 3.4 -6.4" fill="none" stroke="#C9A04A" stroke-width=".8"/>'
      + '<circle cx="4" cy="-7.4" r="1.4" fill="#E8A0AC" stroke-width=".4"/><circle cx="4" cy="-7.4" r=".5" fill="#F8E6A0" stroke="none"/><path d="M4.8 -6.6L6.6 -3.8" stroke="#C9A04A" stroke-width=".5"/>'
      + '<path d="M-2.6 -.6Q-1.8 -.9 -1 -.6M.7 -.6Q1.4 -.9 2.1 -.6" fill="none" stroke="#2B1D14" stroke-width=".35"/>', 'url(#mf-pelle)', '#B04A4E')
    + '</g>' + VIGNETTA,
  mietitrice: '<rect width="100" height="100" fill="url(#mf-cielo)"/>'
    // la campagna d'estate: filare d'alberi lontano, il campo di grano, i covoni già fatti, le stoppie davanti
    + '<path d="M0 60C6 56 10 57 14 58C18 54 24 55 28 58C34 55 40 56 46 59C60 57 74 58 84 56C90 54 96 56 100 57V64H0Z" fill="#7C8A5A" opacity=".75"/>'
    + '<path d="M0 62C20 60 40 61 60 60C76 59 90 60 100 60V100H0Z" fill="#D2B064"/><path d="M0 62C20 60 40 61 60 60C76 59 90 60 100 60V100H0Z" fill="url(#mf-volume)" opacity=".7"/>'
    + L('M0 66C30 64 70 66 100 64M0 72C26 70 74 72 100 71', '#F2DC9A', 0.6, 0.5)
    + '<path d="M10 66L13 58L16 66ZM20 65L22.6 58.6L25 65ZM80 65L83 57.6L86 65ZM90 66L92.6 59L95 66Z" fill="#C49A48" stroke="#8A6424" stroke-width=".3" opacity=".8"/>'
    + L('M4 80l1 -4M14 78l1 -3.6M20 88l1 -4M74 82l1 -4M86 86l1 -4M92 80l.8 -4M6 92l1 -4M70 94l1 -4', '#8A6424', 0.6, 0.6)
    + '<ellipse cx="50" cy="90.4" rx="22" ry="3.4" fill="url(#mf-ombra)"/>'
    + `<g ${T}>`
    // la gonna lunga color tabacco e il grembiule azzurro stinto
    + V('M43.2 42.6C41 56 38.4 72 36.4 88.4C44 89.6 54 89.6 61.6 88.4C59.6 72 57 56 55 42.6Z', '#8A5A34', 'mf-volume-lato')
    + L('M44.6 50C43 62 41 76 39.6 88.6M57 56C58 66 59.4 78 60 88M51 60C51.4 70 51.8 80 52 89', '#4A2E18', 0.5, 0.5)
    + V('M44.6 43.6C43.6 56 42.6 70 41.8 84.4C46 85.6 52 85.6 56 84.4C55.4 70 54.6 56 53.6 43.6Z', '#7A8CA0', 'mf-volume-lato')
    + L('M46.4 48C45.8 60 45.2 72 44.8 84.8M50 48C50 60 50.2 72 50.4 85.2M52.4 50C52.8 62 53.4 74 53.8 84.8', '#3E4E62', 0.5, 0.5)
    + '<path d="M43 88.6C42.4 90 43.4 91 45.6 91C47.4 91 48 90 47.6 88.8ZM52.4 89C52 90.2 53 91.2 55.2 91.2C57 91.2 57.6 90.2 57.2 89Z" fill="#4A3424"/>'
    // la camicia bianca, il corpetto allacciato
    + V('M47.6 26.6L47.2 31.4H51L50.6 26.4Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + V('M42 32C44.6 30.6 47 30.4 49 31.2C51.4 30.4 53.6 30.6 56 32L55.4 39H42.6Z', '#EEE8DA')
    + '<path d="M46.4 31L49 34.4L51.8 31" fill="none" stroke-width=".5"/>'
    + V('M43.4 35.4C47 36.4 51 36.4 54.8 35.4L55.2 43.4C51 44.4 47 44.4 43 43.4Z', '#6E2E24')
    + L('M47.4 36.4L50.4 38.6M50.4 36.4L47.4 38.6M47.4 39.2L50.4 41.4M50.4 39.2L47.4 41.4', '#E8DCC0', 0.4, 0.9)
    // il braccio destro lungo il fianco con la falce: manico di legno, lama curva d'acciaio
    + V('M42 32C40 33.6 39 37 39 40.4L42.6 41.4C43 38 43.4 35 43.6 33Z', '#EEE8DA', 'mf-volume-lato')
    + L('M39.4 39.6C40.6 40.4 41.6 40.6 42.6 40.6', '#9A8E78', 0.5, 0.8)
    + V('M39.2 40.4C38.4 44 38 47 38.2 50.4L40.6 50.6C41 47.4 41.8 44.4 42.6 41.4Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + V('M38.4 49.6C30 50.4 23.8 44.4 24.8 36C25.4 33 27.4 31 30 30.8C27.4 34 27.2 39 29.6 42.4C31.8 45.4 35 47.2 38.6 47.4Z', 'url(#mf-argento)', 'mf-volume')
    + L('M30 32C28.4 36 28.6 40.4 31 43.6C33 46 35.6 47.2 38 47.4', '#4A4E54', 0.4, 0.7)
    + '<path d="M37.6 47.2L39.6 47.4L40 59L37.6 59.2Z" fill="#7A4E2B"/>'
    + V('M37.2 49.4C38.2 48.4 40.4 48.6 40.8 49.8C41 51.6 40 52.8 38.8 52.8C37.6 52.6 37 51.2 37.2 49.4Z', 'url(#mf-pelle)', 'mf-tondo')
    // il covone sotto il braccio sinistro: steli legati a metà, spighe in alto
    + V('M57.4 84C58 74 59 64 60.6 57C59.6 50 58.6 42 59 35L71 32.4C69.4 40 67.4 49 64.8 57C65.6 65 66 75 66.4 84C63.4 85 60.4 85 57.4 84Z', '#CDA44E', 'mf-volume-lato')
    + L('M60 84C60.4 74 61 64 62 57M63 84C63.2 74 63.4 64 63.6 57M61.4 35C61.8 42 62 50 62.4 56M64.6 34C64.4 42 64 50 63.4 56M67.8 33.4C67 42 65.8 50 64.6 56', '#8A6424', 0.4, 0.6)
    + '<path d="M60 55.6C62 56.6 64 56.6 65.6 55.6L65.4 58.4C63.6 59.4 61.8 59.4 60 58.4Z" fill="#9A7430"/>'
    + spighe([[59.6, 35, -28], [61.4, 34.4, -14], [63.2, 34, -4], [65, 33.6, 6], [66.8, 33, 16], [68.6, 32.6, 26], [70.4, 32.2, 38], [62.4, 35.6, -20], [66, 34.8, 10], [69.4, 34, 32], [60.2, 36.4, -40]])
    + V('M56 32C58.4 33.6 59.4 37 59.4 40.4L56 41.6C55.6 38 55.2 35 54.8 33Z', '#EEE8DA', 'mf-volume-lato')
    + V('M59.4 40.4C60.6 44 61 47 60.4 49.4L57.2 50C57.2 47 56.6 44 56 41.6Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + V('M57.2 49.4C58.4 47.8 61.4 47.8 62.6 48.8C62.8 50.4 61.6 51.4 60 51.6C58.6 51.6 57.4 51 57.2 49.4Z', 'url(#mf-pelle)', 'mf-tondo')
    // il volto e il fazzoletto rosso annodato dietro, con i capelli castani sulla fronte
    + volto(49, 21.8, '<path d="M-3.8 -1.6C-3.4 -2.8 -1.6 -3.6 0 -3.4C1.8 -3.6 3.4 -2.8 3.8 -1.6C3.6 -2.6 2 -3.2 0 -3C-2 -3.2 -3.6 -2.6 -3.8 -1.6Z" fill="#6A4026"/>'
      + V('M-4.6 -1C-5.2 -6 -2.6 -7.8 0 -7.8C2.8 -7.8 5.4 -6 4.6 -1L4 .4C4 -2 2.6 -3.6 0 -3.6C-2.6 -3.6 -4 -2 -4 .4Z', '#A8423A', 'mf-tondo')
      + '<path d="M4.4 -1.6L7.4 1.6L6 2.4L4.6 .6L5.4 3.6L4 3.4Z" fill="#963A32"/>'
      + '<path d="M-2.6 -5.6h.1M.4 -6.4h.1M2.8 -5.4h.1M-1.2 -4.4h.1M1.6 -4.4h.1" stroke="#F2E6D8" stroke-width=".8" stroke-linecap="round"/>')
    + '</g>' + VIGNETTA,
  ancella: '<rect width="100" height="100" fill="url(#mf-cielo)"/>'
    // il cortile antico: muro basso, cipresso e colline, due colonne, il pavimento di lastre
    + '<path d="M0 50C14 46 30 47 44 49C60 46 80 47 100 49V60H0Z" fill="#A8B08A" opacity=".6"/>'
    + '<path d="M28 50C27 42 28.6 32 30.4 26C32.2 32 33.6 42 32.6 50Z" fill="#4E6A44" stroke="#3B2A1E" stroke-width=".4"/>'
    + '<path d="M0 52H100V66H0Z" fill="url(#mf-pietra)"/><path d="M0 52H100" stroke="#8A8070" stroke-width=".6"/>'
    + L('M0 57H100M0 61.6H100M12 52V57M30 52V57M48 52V57M66 52V57M84 52V57M21 57V61.6M39 57V61.6M57 57V61.6M75 57V61.6M93 57V61.6', '#8A8070', 0.4, 0.5)
    + '<path d="M0 66H100V100H0Z" fill="#CFC4AE"/><path d="M0 66H100V100H0Z" fill="url(#mf-volume)" opacity=".7"/>'
    + L('M0 72H100M0 80H100M0 90H100M20 66L10 100M42 66L38 100M60 66L64 100M80 66L92 100', '#8A8070', 0.45, 0.5)
    + V('M7 66V8H17V66Z', '#E2DBCB', 'mf-volume-lato') + V('M83 66V8H93V66Z', '#DCD4C2', 'mf-volume-lato')
    + L('M9.4 10V64M12 10V64M14.6 10V64M85.4 10V64M88 10V64M90.6 10V64', '#9A9080', 0.4, 0.6)
    + '<path d="M5 8H19V5H5ZM81 8H95V5H81ZM5.6 66H18.4V68.4H5.6ZM81.6 66H94.4V68.4H81.6Z" fill="#D6CEBC" stroke="#3B2A1E" stroke-width=".4"/>'
    + '<ellipse cx="50" cy="90.4" rx="20" ry="3.2" fill="url(#mf-ombra)"/>'
    + `<g ${T}>`
    // il chitone lungo di lino chiaro, con le pieghe fitte
    + '<path d="M42.6 88.6C42 90 43 91 45 91C46.6 91 47.2 90 47 89ZM51.6 89C51.2 90.2 52.2 91.2 54.2 91.2C55.8 91.2 56.4 90.2 56.2 89.2Z" fill="url(#mf-pelle)"/>'
    + '<path d="M43 90.4L46.6 89.8M52 90.6L55.8 90" stroke="#6A4A2A" stroke-width=".6"/>'
    + V('M42.4 32C41 44 40 60 38.8 76C38.2 82 37.8 86 37.6 89.4C45 90.6 54 90.6 61.4 89.4C61 84 60.4 78 59.6 72C58.4 58 57 44 55.6 32C52 30.6 46 30.6 42.4 32Z', '#E9E2D0', 'mf-volume-lato')
    + L('M44 40C43 56 41.6 72 40.4 89.4M46.4 40C46 56 45.4 72 44.6 90M49 40C49 56 48.8 72 48.6 90.4M51.6 40C52 56 52.6 72 53 90.4M54 40C55 56 56.4 72 57.4 90', '#8A8070', 0.45, 0.6)
    + L('M45.2 42C44.6 58 43.4 74 42.4 89.6M50.4 42C50.6 58 50.8 74 51 90.4', '#FFF', 0.6, 0.6)
    + '<path d="M42.8 38.4C47 39.4 51.6 39.4 55.6 38.4" fill="none" stroke="#9A4A36" stroke-width=".9"/>'
    // il mantello rosso mattone, dalla spalla sinistra al fianco destro
    + V('M55.6 32C57.6 40 58.8 50 59.6 62C60 70 59.6 76 58.6 80C54.4 78 50.4 72 47 64.4C45.2 60.4 43 58.4 41.2 57.8C44.4 52 49 44 52.4 35Z', '#9A4A36', 'mf-volume-lato')
    + L('M53.6 36C50 44 46.6 52 43.4 57.6M55.6 40C52.6 50 49.6 58 47.2 63M57.4 46C55.6 56 53.6 66 52.8 72M58.6 56C58 66 57.6 72 57.6 78', '#5A2418', 0.5, 0.6)
    + L('M54.6 34C51 42 47.6 50 44.4 56', '#E0907A', 0.5, 0.6)
    // il braccio destro lungo il fianco, la mano che tiene la veste
    + V('M42.4 32C40.4 33.4 39.6 36 39.6 38.6L43 39.4C43.2 37 43.4 34.6 43.6 33Z', '#E9E2D0', 'mf-volume-lato')
    + V('M39.6 38.4C39 42 38.8 46 39.4 50.6L41.8 50.4C41.6 46.4 42.2 42.4 43 39.2Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + V('M38.6 50.2C39.4 49 41.8 49 42.4 50.4C42.6 52 41.6 53.4 40.4 53.4C39.2 53.2 38.4 51.8 38.6 50.2Z', 'url(#mf-pelle)', 'mf-tondo')
    // il braccio sinistro alzato che regge la brocca sulla spalla
    + V('M55.6 32C57.6 32.6 59.6 34 60.6 36.4L58.4 38.6C57.4 37 56.4 35.6 55 34.6Z', '#E9E2D0', 'mf-volume-lato')
    + V('M58.4 38.6C60 39.6 61.6 39.4 62.6 38.2C63.4 35.4 63.2 31.6 62.4 28.4L60 28.6C60.4 31.4 60.6 34.4 60.4 36.4Z', 'url(#mf-pelle)', 'mf-volume-lato')
    // la brocca di terracotta, con la fascia scura decorata e l'ansa
    + '<g transform="rotate(-12 61 20)">'
    + V('M67.4 15.4C70.6 15.6 71.6 19 70.6 22.6C70 24.6 68.6 25.6 67 25.8" fill="none', 'none', 'mf-volume').replace('fill="none"/>', 'fill="none" stroke="#7A3A20" stroke-width="1.6"/>')
    + V('M58.6 10.6H64.4L64 13.4C68 15 69.4 19 68.6 23C67.8 27 64.8 29.4 61.4 29.4C58 29.4 55 27 54.2 23C53.4 19 55 15 59 13.4Z', '#B5603A', 'mf-tondo')
    + '<path d="M57.6 9.6H65.4L64.8 11H58.2Z" fill="#9A4A2C"/>'
    + '<path d="M54.6 19.4C58 20.6 65 20.6 68.4 19.4L68.6 22.8C65 24 58 24 54.4 22.8Z" fill="#2E2420" stroke-width=".4"/>'
    + L('M56 21.2h2v1h2v-1h2v1h2v-1h2v1h1.6', '#D88A5A', 0.4, 0.9)
    + L('M57 15.6C56 18 55.8 20 56 22', '#F2B48A', 0.7, 0.7)
    + '</g>'
    + V('M59.4 28.6C59.6 27.2 61.8 26.6 63 27.6C63.6 29 62.8 30.4 61.4 30.6C60.2 30.6 59.4 29.8 59.4 28.6Z', 'url(#mf-pelle)', 'mf-tondo')
    // il volto e i capelli castano ramati, raccolti sulla nuca con un nastro
    + V('M47.6 26.6L47.2 31.6H51L50.6 26.4Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + '<path d="M44.6 32C46.4 31.4 47.6 31.4 49 33.6C50.4 31.4 51.8 31.4 53.6 32" fill="none" stroke="#8A8070" stroke-width=".5"/>'
    + volto(49, 21.8, V('M-4 0C-4.8 -4.6 -2.4 -6.2 .2 -6.2C3 -6.2 4.8 -4.4 4.2 -.6C3.6 -2.6 2.4 -3.8 .4 -3.6C-1 -3.8 -2.6 -2.8 -3.4 -1C-3.6 -.6 -3.8 -.2 -4 0Z', '#7A3E22', 'mf-tondo')
      + V('M3.4 -2C6.6 -2.2 7.6 1 5.6 3C4.6 3.6 3.8 3 3.8 2C4.2 .6 4 -1 3.4 -2Z', '#7A3E22', 'mf-tondo')
      + L('M-2.8 -4.4C-1.4 -5.2 1 -5.4 3 -4.6M-3.6 -2.4C-2.4 -3.4 -.6 -3.8 .6 -3.6M1 -3.6C2.4 -3.4 3.4 -2.4 4 -1.2', '#C27A50', 0.4, 0.7)
      + '<path d="M-3.6 -3.2C-1.6 -5 2 -5.2 4.2 -3.2" fill="none" stroke="#E8DCC0" stroke-width=".7"/>')
    + '</g>' + VIGNETTA,
  artista: '<rect width="100" height="100" fill="url(#mf-interno)"/><rect width="100" height="66" fill="url(#mf-volume-lato)" opacity=".45"/>'
    // lo studio: un quadro appeso, la luce della finestra sul muro, il pavimento di assi
    + '<ellipse cx="22" cy="26" rx="22" ry="20" fill="url(#mf-luce)" opacity=".5"/>'
    + '<path d="M5 12H19V28H5Z" fill="#8A6A40" stroke="#3B2A1E" stroke-width=".4" opacity=".7"/><path d="M6.6 13.6H17.4V26.4H6.6Z" fill="#B8A57E" opacity=".7"/><path d="M6.6 22C9 19 12 20 17.4 18V26.4H6.6Z" fill="#7E8A5C" opacity=".6"/>'
    + '<path d="M0 66H100V100H0Z" fill="url(#mf-legno)"/><path d="M0 66H100V100H0Z" fill="url(#mf-volume)" opacity=".6"/>'
    + L('M0 72H100M0 80H100M0 90H100M14 66L4 100M34 66L30 100M54 66L56 100M74 66L82 100M94 66L100 80', '#3E2410', 0.45, 0.5)
    + '<path d="M0 66H100" stroke="#3B2A1E" stroke-width=".5" opacity=".6"/>'
    + '<ellipse cx="36" cy="90" rx="16" ry="3" fill="url(#mf-ombra)"/><ellipse cx="74" cy="90" rx="17" ry="2.6" fill="url(#mf-ombra)"/>'
    + `<g ${T}>`
    // il cavalletto di legno con la tela: un paesaggio appena dipinto
    + V('M73.2 90.4L74.6 10H76.4L76.6 90.4Z', '#6A4424', 'mf-volume-lato')
    + V('M60 90.6L71.6 12H73.6L62.6 90.6ZM88.6 90.6L78.2 12H76.2L86 90.6Z', '#8A5A30', 'mf-volume-lato')
    + '<path d="M70.8 11H79L78.6 13.4H71.2Z" fill="#7A4E2B"/>'
    + '<path d="M57.4 21.6L89 18.6V53L57.4 54.4Z" fill="#F4EEDF"/>'
    + '<path d="M59 23L87.4 20.4V38C80 36 70 37 59 40Z" fill="#A9C4D6" stroke="none"/>'
    + '<path d="M59 40C66 35 72 35 78 37.6C82 36 85 35.4 87.4 36V51.4L59 52.6Z" fill="#7E9A5A" stroke="none"/>'
    + '<path d="M59 46C68 43 78 44 87.4 42.4V51.4L59 52.6Z" fill="#B8A05A" stroke="none" opacity=".8"/>'
    + '<path d="M80 41V33.6M80 34C77.4 34 76.6 30.6 78.6 29C79 27 81.6 26.6 82.6 28.4C84.6 28.8 84.6 32.4 82.4 33.4C81.6 34.4 80.6 34.2 80 34Z" fill="#4E6A3A" stroke="#3B4A2A" stroke-width=".4"/>'
    + '<path d="M66 27.4C67 26.2 69 26.4 69.4 27.6C70.6 27.4 71.4 28.4 70.6 29.2H65.6C65 28.6 65.4 27.6 66 27.4Z" fill="#FFF" stroke="none" opacity=".85"/>'
    + '<path d="M57.4 21.6L89 18.6V53L57.4 54.4Z" fill="url(#mf-volume-lato)" opacity=".5"/><path d="M57.4 21.6L89 18.6V53L57.4 54.4Z" fill="none" stroke-width=".8"/>'
    + V('M55.4 54.2L90.6 52.6L90.6 55L55.4 56.8Z', '#7A4E2B')
    // il pittore: camiciotto lungo, pantaloni scuri, scarpe
    + V('M29.6 61L30.4 88.6H35.4L36.6 63ZM37.4 63L39.4 88.6H44.4L43.4 61Z', '#4A3C32', 'mf-volume-lato')
    + '<path d="M29.4 88.2C29 90 30 91 32.6 91C35.4 91 36.6 90.4 36 88.4ZM38.8 88.4C38.4 90 39.6 91 42.4 91C45.2 91 46.6 90.2 45.8 88.2Z" fill="#2E241E"/>'
    + V('M29.6 32C27 42 25.6 52 25 61.4C30 63 40 63 45.6 61.4C45 52 44 42 43 32C39 30.4 33.4 30.4 29.6 32Z', '#93A6B4', 'mf-volume-lato')
    + L('M31 38C29.6 46 28.8 54 28.6 62M35 40C34.4 48 34.4 56 34.6 62.6M39.6 40C40.4 48 41.2 56 41.6 62.4', '#4A5A68', 0.5, 0.55)
    + '<path d="M30 52h.1M38 56h.1M42 48h.1M33 58h.1" stroke="#B34A3A" stroke-width="1.2" stroke-linecap="round"/><path d="M40 52h.1M31 45h.1" stroke="#3F6E9A" stroke-width="1.2" stroke-linecap="round"/>'
    // la mano sinistra tiene la tavolozza con i colori
    + V('M29.6 32C27.6 34 26.6 38 26.4 42L29.6 43.2C30 39.6 30.6 36 31.4 33.4Z', '#8FA2B0', 'mf-volume-lato')
    + V('M26.4 42C26 44.4 26.4 46.6 27.6 48.4L30.2 47C29.6 45.6 29.4 44.4 29.6 43.2Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + V('M14.6 46.4C16 42 22 40.4 27 41.4C31.4 42.4 32.4 46 30.6 48.4C29 50.6 25.6 50 24.6 51.6C23.6 53.6 19.6 54.4 16.6 52.6C14.6 51.2 14 48.6 14.6 46.4Z', '#C8945C', 'mf-tondo')
    + '<ellipse cx="27.4" cy="45.2" rx="1.4" ry="1" fill="#8A6A40" stroke-width=".4"/>'
    + '<path d="M18 45.4h.1M21.4 43.6h.1M17.4 49.2h.1M20.4 51.6h.1M24.8 43.4h.1" stroke="#B34A3A" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M21.4 43.6h.1" stroke="#E8C24A" stroke-width="2" stroke-linecap="round"/><path d="M17.4 49.2h.1" stroke="#3F6E9A" stroke-width="2" stroke-linecap="round"/><path d="M20.4 51.6h.1" stroke="#5E8A4A" stroke-width="2" stroke-linecap="round"/><path d="M24.8 43.4h.1" stroke="#F4EEDF" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M19 47L28 52M20 46L29.4 51" stroke="#6A4A2A" stroke-width=".7"/>'
    + V('M27 44.4C28.2 43.4 30.4 43.8 30.6 45.2C30.6 46.8 29.6 47.8 28.4 47.6C27.4 47.4 26.8 46 27 44.4Z', 'url(#mf-pelle)', 'mf-tondo')
    // la mano destra alzata con il pennello verso la tela
    + V('M43 32C45.4 34 47 37.6 47.6 41.4L44.6 42.4C44 39.4 43 36.6 41.6 34.6Z', '#8FA2B0', 'mf-volume-lato')
    + V('M44.6 42.4C47.6 42.2 50.6 40.4 52.6 37.6L51 35.6C49.2 37.6 47.4 38.8 45.6 39.2Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + '<path d="M51.6 36.4L58.4 31.2" fill="none" stroke="#7A4E2B" stroke-width=".9"/><path d="M58 31.4L59.6 30.2" fill="none" stroke="#B34A3A" stroke-width="1.2"/>'
    + V('M50.4 35.4C51.4 34.4 53.4 34.6 53.8 35.8C54 37.4 53 38.4 51.8 38.4C50.6 38.2 50.2 37 50.4 35.4Z', 'url(#mf-pelle)', 'mf-tondo')
    // il collo con il fiocco rosso, il volto con barba e baffi, il basco
    + V('M34.4 26.6L34.8 31.4H38.6L38 26.4Z', 'url(#mf-pelle)', 'mf-volume-lato')
    + '<path d="M36.4 31.4L32 29.6L32.4 34L36.4 32.4L40.6 34.4L41 29.8Z" fill="#A8342E"/><path d="M36.4 32.4L34.6 37M36.6 32.4L38.2 36.8" fill="none" stroke="#A8342E" stroke-width="1"/>'
    + '<g transform="translate(72.8 0) scale(-1 1)">'
    + volto(36.4, 21.8, V('M-3.8 1.4C-3.4 4.6 -1.6 6.4 .2 6.4C2.2 6.4 3.8 4.6 3.9 1.4C3 3 1.8 3.2 .2 3C-1.6 3.2 -3 3 -3.8 1.4Z', '#6A4630', 'mf-volume')
      + '<path d="M-1.8 2.8C-1 2.2 1 2.2 1.8 2.8C1.2 3.2 -1.2 3.2 -1.8 2.8Z" fill="#5A3A26"/>'
      + V('M-4.8 -2.4C-5.6 -5 -2.6 -7.2 1.2 -7C4.6 -6.8 6.6 -4.6 5.2 -2.6C3.6 -2.2 -2.4 -2 -4.8 -2.4Z', '#2E2A2E', 'mf-tondo')
      + '<path d="M1 -7L1.4 -8.2" stroke="#2E2A2E" stroke-width=".8"/>'
      + '<path d="M3.6 -2.4C4.2 -1 4.2 0 3.9 1" fill="none" stroke="#6A4630" stroke-width=".9"/>')
    + '</g>'
    + '</g>' + VIGNETTA,
};
