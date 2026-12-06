// Disegna un'icona di icons.js a 24 px in scala di grigi, in node, senza browser: serve alla prova «due icone sulla
// stessa schermata si distinguono a 24 px in scala di grigi» (14 §1, regola 5; VICINE in icons.js).
// Capisce solo ciò che usano le icone: rect (anche con rx), circle, path (M L H V C S Q T A Z, assoluti e relativi),
// fill="currentColor", stroke="none", transform="rotate(a cx cy)". Il tratto è largo 2,2 come nell'svg; i tratteggi
// si disegnano pieni. Il risultato è una griglia 24 × 24 di grigi da 0 (vuoto) a 1 (pieno), con 4 × 4 campioni per
// pixel, poi sfumata di un pixel: due disegni uguali ma spostati di un pixel restano simili, come li vede l'occhio.

const N = 24, S = 4, W = N * S;
const num = (s) => (s.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) || []).map(Number);
const attr = (tag, a) => { const m = tag.match(new RegExp(`\\s${a}="([^"]*)"`)); return m ? m[1] : null; };

/** Un arco ellittico di SVG (forma con i due estremi) in punti, con la conversione al centro di SVG 1.1 F.6.5. */
function arco(x1, y1, rx, ry, phi, fa, fs, x2, y2){
  if (!rx || !ry) return [[x2, y2]];
  rx = Math.abs(rx); ry = Math.abs(ry);
  const f = (phi * Math.PI) / 180, c = Math.cos(f), s = Math.sin(f);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const xp = c * dx + s * dy, yp = -s * dx + c * dy;
  const l = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (l > 1){ rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const k = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp) / (rx * rx * yp * yp + ry * ry * xp * xp)));
  const cxp = (k * rx * yp) / ry, cyp = (-k * ry * xp) / rx;
  const cx = c * cxp - s * cyp + (x1 + x2) / 2, cy = s * cxp + c * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => { const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; };
  const t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!fs && dt > 0) dt -= 2 * Math.PI;
  if (fs && dt < 0) dt += 2 * Math.PI;
  const passi = Math.max(4, Math.ceil(Math.abs(dt) / (Math.PI / 24)));
  const out = [];
  for (let i = 1; i <= passi; i++){
    const t = t1 + (dt * i) / passi;
    out.push([cx + rx * Math.cos(t) * c - ry * Math.sin(t) * s, cy + rx * Math.cos(t) * s + ry * Math.sin(t) * c]);
  }
  return out;
}
const bezier = (p0, p1, p2, p3) => Array.from({ length: 12 }, (_, i) => { const t = (i + 1) / 12, u = 1 - t;
  return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; });

/** Il d di un path → sottotracciati [{ punti, chiuso }]. */
function tracciati(d){
  const out = [];
  let cur = null, x = 0, y = 0, sx = 0, sy = 0, ctrl = null, cmdPrec = '';
  const nuovo = () => { cur = { punti: [[x, y]], chiuso: false }; out.push(cur); };
  for (const [, cmd, args] of d.matchAll(/([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g)){
    const a = num(args), rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    const ox = () => (rel ? x : 0), oy = () => (rel ? y : 0);
    if (C === 'Z'){ if (cur){ cur.chiuso = true; x = sx; y = sy; } cmdPrec = C; continue; }
    const per = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 }[C];
    for (let i = 0; i + per <= a.length; i += per){
      const v = a.slice(i, i + per);
      let c = C;
      if (c === 'M' && i > 0) c = 'L';
      if (c === 'M'){ x = v[0] + ox(); y = v[1] + oy(); sx = x; sy = y; nuovo(); ctrl = null; }
      else {
        if (!cur) nuovo();
        if (c === 'L'){ x = v[0] + ox(); y = v[1] + oy(); cur.punti.push([x, y]); ctrl = null; }
        else if (c === 'H'){ x = v[0] + (rel ? x : 0); cur.punti.push([x, y]); ctrl = null; }
        else if (c === 'V'){ y = v[0] + (rel ? y : 0); cur.punti.push([x, y]); ctrl = null; }
        else if (c === 'C' || c === 'S'){
          const p0 = [x, y];
          const p1 = c === 'C' ? [v[0] + ox(), v[1] + oy()] : (ctrl && /[CS]/.test(cmdPrec) ? [2 * x - ctrl[0], 2 * y - ctrl[1]] : [x, y]);
          const r = c === 'C' ? v.slice(2) : v;
          const p2 = [r[0] + ox(), r[1] + oy()], p3 = [r[2] + ox(), r[3] + oy()];
          cur.punti.push(...bezier(p0, p1, p2, p3)); ctrl = p2; x = p3[0]; y = p3[1];
        } else if (c === 'Q' || c === 'T'){
          const p0 = [x, y];
          const q = c === 'Q' ? [v[0] + ox(), v[1] + oy()] : (ctrl && /[QT]/.test(cmdPrec) ? [2 * x - ctrl[0], 2 * y - ctrl[1]] : [x, y]);
          const r = c === 'Q' ? v.slice(2) : v;
          const p3 = [r[0] + ox(), r[1] + oy()];
          cur.punti.push(...bezier(p0, [p0[0] + (2 / 3) * (q[0] - p0[0]), p0[1] + (2 / 3) * (q[1] - p0[1])], [p3[0] + (2 / 3) * (q[0] - p3[0]), p3[1] + (2 / 3) * (q[1] - p3[1])], p3));
          ctrl = q; x = p3[0]; y = p3[1];
        } else if (c === 'A'){
          const nx = v[5] + ox(), ny = v[6] + oy();
          cur.punti.push(...arco(x, y, v[0], v[1], v[2], v[3], v[4], nx, ny)); x = nx; y = ny; ctrl = null;
        }
      }
      cmdPrec = c;
    }
  }
  return out;
}

/** Un rettangolo con gli angoli tondi in punti (chiuso). */
function rettangolo(x, y, w, h, rx){
  const r = Math.min(rx || 0, w / 2, h / 2);
  if (!r) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const p = [];
  const quarto = (cx, cy, a0) => { for (let i = 0; i <= 6; i++){ const t = a0 + (i / 6) * (Math.PI / 2); p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } };
  quarto(x + w - r, y + r, -Math.PI / 2); quarto(x + w - r, y + h - r, 0); quarto(x + r, y + h - r, Math.PI / 2); quarto(x + r, y + r, Math.PI);
  return p;
}

/** Le forme di un disegno (l'interno dell'svg): [{ tracciati, pieno, tratto }]. */
function forme(svg){
  const out = [];
  for (const m of svg.matchAll(/<(rect|circle|path)\b([^>]*)\/?>/g)){
    const [, tipo, t] = m;
    const fill = attr(t, 'fill'), stroke = attr(t, 'stroke');
    let tr;
    if (tipo === 'rect') tr = [{ punti: rettangolo(+attr(t, 'x') || 0, +attr(t, 'y') || 0, +attr(t, 'width'), +attr(t, 'height'), +(attr(t, 'rx') || 0)), chiuso: true }];
    else if (tipo === 'circle'){ const cx = +attr(t, 'cx'), cy = +attr(t, 'cy'), r = +attr(t, 'r'); tr = [{ punti: Array.from({ length: 48 }, (_, i) => [cx + r * Math.cos((i / 48) * 2 * Math.PI), cy + r * Math.sin((i / 48) * 2 * Math.PI)]), chiuso: true }]; }
    else tr = tracciati(attr(t, 'd') || '');
    const rot = (attr(t, 'transform') || '').match(/rotate\(([^)]*)\)/);
    if (rot){
      const [a, cx = 0, cy = 0] = num(rot[1]), f = (a * Math.PI) / 180, c = Math.cos(f), s = Math.sin(f);
      for (const x of tr) x.punti = x.punti.map(([px, py]) => [cx + (px - cx) * c - (py - cy) * s, cy + (px - cx) * s + (py - cy) * c]);
    }
    out.push({ tracciati: tr, pieno: fill === 'currentColor', tratto: stroke !== 'none' });
  }
  return out;
}

const distSeg = (px, py, [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
};
const dentro = (px, py, poli) => { let d = false; for (let i = 0, j = poli.length - 1; i < poli.length; j = i++){ const [xi, yi] = poli[i], [xj, yj] = poli[j];
  if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) d = !d; } return d; };

/** L'icona (l'svg intero di ICON) → Float32Array 24 × 24 di grigi 0…1, sfumata di un pixel. */
export function grigi(svg, { sfuma = true } = {}){
  const fs = forme(svg.replace(/^<svg[^>]*>|<\/svg>$/g, ''));
  const alto = new Uint8Array(W * W);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++){
    const px = (i + .5) / S, py = (j + .5) / S;
    let su = false;
    for (const f of fs){
      if (f.pieno && f.tracciati.some((t) => t.punti.length > 2 && dentro(px, py, t.punti))){ su = true; break; }
      if (f.tratto && f.tracciati.some((t) => { const p = t.chiuso ? [...t.punti, t.punti[0]] : t.punti; if (p.length === 1) return Math.hypot(px - p[0][0], py - p[0][1]) <= 1.1; for (let k = 1; k < p.length; k++) if (distSeg(px, py, p[k - 1], p[k]) <= 1.1) return true; return false; })){ su = true; break; }
    }
    alto[j * W + i] = su ? 1 : 0;
  }
  const g = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
    let s = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) s += alto[(y * S + j) * W + x * S + i];
    g[y * N + x] = s / (S * S);
  }
  if (!sfuma) return g;
  const b = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){
    let s = 0, k = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++){ const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < N && yy < N){ s += g[yy * N + xx] * (dx || dy ? 1 : 2); k += dx || dy ? 1 : 2; } }
    b[y * N + x] = s / k;
  }
  return b;
}

/** Quanto si somigliano due icone in grigio: 1 uguali, 0 nessun pixel in comune (somma dei minimi / somma dei massimi). */
export function somiglianza(a, b){
  let min = 0, max = 0;
  for (let i = 0; i < a.length; i++){ min += Math.min(a[i], b[i]); max += Math.max(a[i], b[i]); }
  return max ? min / max : 1;
}

/** La somiglianza più alta spostando la prima icona fino a 3 px in ogni verso: lo stesso disegno messo un po' più in là
 *  resta lo stesso disegno (il vecchio mazzo era le carte in mano spostate in basso a destra). */
export function somiglianzaSpostata(a, b, passo = 3){
  const sposta = (dx, dy) => { const o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ const xx = x - dx, yy = y - dy; if (xx >= 0 && yy >= 0 && xx < N && yy < N) o[y * N + x] = a[yy * N + xx]; } return o; };
  let m = 0;
  for (let dy = -passo; dy <= passo; dy++) for (let dx = -passo; dx <= passo; dx++) m = Math.max(m, somiglianza(sposta(dx, dy), b));
  return m;
}
