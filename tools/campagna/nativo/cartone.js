// Cartone: i Reel spiegati a voce, con gli animali di Desco come attori. Una scena SVG di 1080 × 1920 disegnata a ogni istante
// (niente animazioni CSS: frame(t) dice tutto), i musi veri dell'app (apps/hub/src/animali.js), le carte vere del mazzo
// napoletano, le registrazioni del gioco dentro TV e telefoni, le parole a tempo con la voce.
// Si usa dalle pagine in film/: import * as K from '/cartone.js'. La cartella di lavoro ha un collegamento «desco» al repository.
import { disegnoAnimale } from '/desco/apps/hub/src/animali.js';
import { napoletaneSVG } from '/desco/apps/hub/src/carte-napoletane.js';
import { LOGO } from '/desco/apps/hub/src/icons.js';

export const INK = '#10231d', ORO = '#F2B33D', AVORIO = '#FFF8EA', PANNO = '#12594A', PANNO_C = '#1E7462', PANNO_S = '#0C4136', ROSSO = '#C8362B', CORALLO = '#FF6B5A', AZZ = '#8CC4FF', VERDE = '#8FD6A8', ROSA = '#F4A6B4', LEGNO = '#8a4a2c';
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
export const out = (k) => 1 - (1 - k) ** 3, io = (k) => k * k * (3 - 2 * k), back = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, molla = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.cos(k * 14) * Math.exp(-k * 6.5));
/** Rimbalzo che parte in t0 e si spegne: per le scosse e i salti. */
export const botto = (t, t0, forza = 1, freno = 7, vel = 26) => (t < t0 ? 0 : Math.exp(-(t - t0) * freno) * Math.sin((t - t0) * vel) * forza);

export const SUONI = []; export const suono = (t, tipo, x = {}) => { SUONI.push({ t: +t.toFixed(3), tipo, ...x }); };

const css = document.createElement('style');
css.textContent = `@font-face{font-family:P;src:url(/p.woff2);font-weight:300 800;ascent-override:94%;descent-override:24%;line-gap-override:0%}*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1920px;overflow:hidden;background:${INK}}
#f{position:absolute;inset:0;width:1080px;height:1920px}svg text{font-family:P;font-weight:800}
#did{position:absolute;left:40px;right:40px;height:0;display:flex;align-items:center;justify-content:center;font:800 100px/1.1 P;letter-spacing:-.5px;z-index:5}
#did b{display:block;max-width:960px;padding:20px 42px 27px;font-weight:800;text-align:center;text-wrap:balance;background:${AVORIO};color:${INK};border-radius:.36em;box-shadow:0 0 0 8px ${INK},10px 18px 0 8px ${INK}}
#did span{display:inline-block;margin:0 .05em;transform-origin:50% 80%}
#did i{font-style:normal;display:block;height:0}`;
document.head.append(css);
export const NS = 'http://www.w3.org/2000/svg';
document.body.innerHTML = `<svg id="f" viewBox="0 0 1080 1920" xmlns="${NS}"><defs>${napoletaneSVG()}<clipPath id="tvc"><rect x="-480" y="-270" width="960" height="540" rx="14"/></clipPath><clipPath id="telc"><rect x="-200" y="-430" width="400" height="860" rx="44"/></clipPath></defs></svg><div id="did"></div>`;
export const F = document.getElementById('f'), DID = document.getElementById('did');

/** Un pezzo di SVG con una posa: el.posa({ x, y, s, r, sx, sy, o }). */
export function pezzo(dentro = '', padre = F){
  const g = document.createElementNS(NS, 'g'); g.innerHTML = dentro; padre.append(g);
  g.posa = ({ x = 0, y = 0, s = 1, r = 0, sx = 1, sy = 1, o = 1 }) => { const v = o > .003 && s > .001; g.style.display = v ? '' : 'none'; if (v){ g.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${r.toFixed(3)}) scale(${(s * sx).toFixed(4)} ${(s * sy).toFixed(4)})`); g.setAttribute('opacity', o.toFixed(3)); } return g; };
  return g;
}
export const vedi = (el, si) => { el.style.display = si ? '' : 'none'; return si; };
/** Un titolo su una card piena (come le parole a tempo): si legge su ogni fondo. */
const metro = document.createElement('canvas').getContext('2d'); await document.fonts.load('800 80px P');
export const cartello = (s, { px = 130, x = 0, y = 0, sp = -3, col = INK, sfondo = AVORIO } = {}) => { metro.font = `800 ${px}px P`; const w = metro.measureText(s).width + sp * s.length + px * .7, h = px * 1.4, r = (dx, dy, c, b) => `<rect x="${x - w / 2 + dx}" y="${y - px * .98 + dy}" width="${w}" height="${h}" rx="${px * .28}" fill="${c}" stroke="${INK}" stroke-width="${b}"/>`; return r(10, 18, INK, 16) + r(0, 0, sfondo, 16) + testo(s, { px, x, y, sp, col }); };
export const testo = (s, { px = 90, col = AVORIO, bordo = 0, ink = INK, ancora = 'middle', x = 0, y = 0, sp = -1 } = {}) => `<text x="${x}" y="${y}" font-size="${px}" text-anchor="${ancora}" fill="${col}" letter-spacing="${sp}" ${bordo ? `stroke="${ink}" stroke-width="${bordo}" stroke-linejoin="round" paint-order="stroke"` : ''}>${s}</text>`;
/** Fondo pieno con raggi o puntini: il colore del momento. */
export const fondo = (col, { raggi = null, punti = null } = {}) => `<rect width="1080" height="1920" fill="${col}"/>${raggi ? `<g class="raggi" transform="translate(540 1000)">${Array.from({ length: 14 }, (_, i) => `<path d="M0 0L${(1700 * Math.cos((i * 2 - .5) * Math.PI / 14)).toFixed(0)} ${(1700 * Math.sin((i * 2 - .5) * Math.PI / 14)).toFixed(0)}L${(1700 * Math.cos((i * 2 + .5) * Math.PI / 14)).toFixed(0)} ${(1700 * Math.sin((i * 2 + .5) * Math.PI / 14)).toFixed(0)}Z" fill="${raggi}"/>`).join('')}</g>` : ''}${punti ? Array.from({ length: 13 * 23 }, (_, i) => `<circle cx="${(i % 13) * 90}" cy="${Math.floor(i / 13) * 90 + (i % 2 ? 45 : 0)}" r="7" fill="${punti}"/>`).join('') : ''}`;

// ---------- attori ----------
const PELO = { volpe: '#FF8A3D', gatto: '#9AA5B1', orso: '#A0703F', coniglio: '#EFE8DC', gufo: '#8B6B4A', rana: '#6CC46F', panda: '#F4F1EA', cane: '#D9A35F', leone: '#F0B33C', topo: '#B8B8C8', pecora: '#5b4a42', riccio: '#d9b48c', maiale: '#f4a6b4', mucca: '#fff', pinguino: '#2b3440', tigre: '#F28C28', koala: '#a7aeb6', scimmia: '#9b6a43', pulcino: '#FFD23F', lupo: '#7d8794', cervo: '#c08552', tartaruga: '#8fcf86', polpo: '#c86bd6', ape: '#FFC83D' };
// dove stanno gli occhi nel disegno dell'app: servono per le palpebre e le sopracciglia
const OCCHI = { gufo: [52, 11, 10], pecora: [54, 8, 5.4], tartaruga: [60, 8, 5.4], pulcino: [52, 10, 6], lupo: [50, 11, 6], scimmia: [52, 8, 5.4], ape: [54, 10, 5.6], orso: [50, 10, 6], volpe: [52, 10, 6], gatto: [53, 10, 6.2], coniglio: [53, 10, 6], panda: [51, 11, 5] };
const PALP = { gufo: '#c9a77f', scimmia: '#f0d3ad', panda: INK };
/** Un animale a mezzo busto con il maglione. Unità: 100 = la larghezza del muso; l'origine è la base del collo. */
export function attore(id, { maglia = ROSSO, riga = AVORIO, padre = F } = {}){
  const [oy, dx, r] = OCCHI[id] || [52, 10, 6], pel = PELO[id], g = pezzo('', padre), st = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  g.innerHTML = `<g class="dietro"></g><g class="corpo"><path d="M-37 92 C-40 34 -30 4 0 4 C30 4 40 34 37 92Z" fill="${maglia}" ${st}/><path d="M-37.5 60 Q0 72 37.5 60 L37.6 70 Q0 82 -37.6 70Z" fill="${riga}" opacity=".9"/><path d="M-37 92 C-40 34 -30 4 0 4 C30 4 40 34 37 92Z" fill="none" ${st}/><path d="M-16 8 Q0 20 16 8" fill="none" stroke="${INK}" stroke-width="3"/></g>
  <g class="testa"><g transform="translate(-50 -82)"><g class="muso">${disegnoAnimale(id)}</g><g class="palp">${[-1, 1].map((k) => `<ellipse cx="${50 + k * dx}" cy="${oy}" rx="${r}" ry="${r}" fill="${PALP[id] || pel}"/><path d="M${50 + k * dx - r * .8} ${oy + 1} q${r * .8} ${r * .7} ${r * 1.6} 0" fill="none" stroke="${id === 'pecora' ? '#fff' : INK}" stroke-width="2.6" stroke-linecap="round"/>`).join('')}</g><g class="cig">${[-1, 1].map((k) => `<path class="c${k}" d="M-6.5 0H6.5" stroke="${id === 'pecora' ? '#fff' : INK}" stroke-width="3.6" stroke-linecap="round"/>`).join('')}</g><g class="extra"></g></g></g><g class="braccia"></g>`;
  const q = (s) => g.querySelector(s), testa = q('.testa'), palp = q('.palp'), c1 = q('.c-1'), c2 = q('.c1'), br = q('.braccia'), cig = q('.cig'), extra = q('.extra'), corpo = q('.corpo');
  /** x, y, s: posa; tx, ty, tr: la testa; umore: -1 arrabbiato · 0 neutro · 1 sorpreso; occhi 0 chiusi, 1 aperti;
   *  mani: [[x, y], [x, y]] (null: niente braccia); parla: ampiezza della bocca che si muove (la testa molleggia). */
  g.recita = (t, { x = 0, y = 0, s = 3, r = 0, tx = 0, ty = 0, tr = 0, umore = null, occhi = 1, mani = null, parla = 0, respira = 1, seme = 0, spec = 1, o = 1, nota = '' }) => {
    g.posa({ x, y, s, r, sx: spec, o }); const b = Math.sin(t * 2.2 + seme * 1.7) * respira, p = parla * Math.abs(Math.sin(t * 13));
    corpo.setAttribute('transform', `translate(0 92) scale(1 ${(1 + b * .012).toFixed(4)}) translate(0 -92)`);
    testa.setAttribute('transform', `translate(${tx.toFixed(2)} ${(ty - b * 1.1 - p * 3).toFixed(2)}) rotate(${(tr + b * .8).toFixed(2)}) scale(${(1 + p * .015).toFixed(4)} ${(1 - p * .03).toFixed(4)})`);
    const bat = ((t + seme * 1.31) % 3.1) < .13; palp.style.display = occhi < .5 || bat ? '' : 'none';
    cig.style.display = umore == null ? 'none' : ''; if (umore != null){ const a = umore < 0 ? 24 * -umore : -12 * umore, yy = oy - r_(r, id) - (umore > 0 ? 5 * umore : -1.5 * umore * -1); c1.setAttribute('transform', `translate(${50 - dx - .5} ${yy}) rotate(${a})`); c2.setAttribute('transform', `translate(${50 + dx + .5} ${yy}) rotate(${-a})`); }
    br.innerHTML = mani ? mani.map((m, i) => { if (!m) return ''; const sx = i ? 30 : -30, sy = 36, mx = (sx + m[0]) / 2 + (i ? 12 : -12), my = Math.max(sy, m[1]) + 10; const d = `M${sx} ${sy} Q${mx.toFixed(1)} ${my.toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${maglia}" stroke-width="12.5" stroke-linecap="round"/><circle cx="${m[0].toFixed(1)}" cy="${m[1].toFixed(1)}" r="8.6" fill="${pel}" ${st}/>`; }).join('') : '';
    if (extra.dataset.n !== nota){ extra.dataset.n = nota; extra.innerHTML = NOTE[nota] || ''; }
    return g;
  };
  g.dietro = q('.dietro'); if (id === 'tartaruga') g.dietro.innerHTML = `<path d="M-58 80 C-62 20 -30 -8 0 -8 C30 -8 62 20 58 80Z" fill="#4f9a5a" ${st}/><path d="M-46 24 L-34 40 L-52 58 M46 24 L34 40 L52 58" fill="none" stroke="#2f6d3a" stroke-width="3"/>`; return g;
}
const r_ = (r, id) => (id === 'gufo' ? 13 : r + 4.5);
/** Segni da fumetto sopra la testa: goccia di sudore, rabbia, domanda, sonno, cuore. */
const NOTE = {
  sudore: `<path d="M84 26 q9 13 0 18 q-9 -5 0 -18Z" fill="#8CC4FF" stroke="${INK}" stroke-width="2.6"/>`,
  rabbia: `<g transform="translate(84 24)" stroke="${ROSSO}" stroke-width="4.4" fill="none" stroke-linecap="round"><path d="M-8 -3 q5 0 5 -6 M3 -9 q0 6 6 6 M9 3 q-6 0 -6 6 M-3 9 q0 -6 -5 -6"/></g>`,
  domanda: `<text x="84" y="26" font-size="36" fill="${AVORIO}" stroke="${INK}" stroke-width="7" paint-order="stroke" text-anchor="middle" transform="rotate(12 84 26)">?</text>`,
  sonno: `<g fill="${AVORIO}" stroke="${INK}" stroke-width="5" paint-order="stroke"><text x="80" y="30" font-size="20" stroke-width="5">z</text><text x="92" y="14" font-size="28">z</text></g>`,
  cuore: `<path d="M86 34 c-16 -11 -10 -24 0 -16 c10 -8 16 5 0 16Z" fill="${CORALLO}" stroke="${INK}" stroke-width="2.8"/>`,
};

// ---------- oggetti ----------
/** Carta vera del mazzo napoletano di Desco (id «D7»), 100 × 170, centrata; id null: il dorso rosa dell'app. */
export const carta = (id) => `<g><rect x="-50" y="-85" width="100" height="170" rx="8" fill="#fff" stroke="${INK}" stroke-width="3"/>${id ? `<svg x="-50" y="-85" width="100" height="170" viewBox="0 0 100 170"><use href="#nap-${id}"/></svg>` : `<rect x="-42" y="-77" width="84" height="154" rx="5" fill="#f3c9c4"/><path d="M-42 -40L-5 -77M-42 0L35 -77M-42 40L42 -44M-35 77L42 0M5 77L42 40" stroke="#d98b84" stroke-width="5"/><path d="M42 -40L5 -77M42 0L-35 -77M42 40L-42 -44M35 77L-42 0M-5 77L-42 40" stroke="#d98b84" stroke-width="5"/>`}<rect x="-50" y="-85" width="100" height="170" rx="8" fill="none" stroke="${INK}" stroke-width="3"/></g>`;
export const ventaglio = (ids, passo = 14, scala = 1) => ids.map((c, i) => { const a = (i - (ids.length - 1) / 2) * passo; return `<g transform="rotate(${a}) translate(0 ${-95 * scala}) scale(${scala})">${carta(c)}</g>`; }).join('');
const BRILLO = '<circle cx="71.5" cy="67.5" r="1.4" fill="#fff"/>';
export const logo = () => LOGO.replace('<svg class="logo"', '<svg x="-150" y="-138" width="300" height="276"').replace(BRILLO, '')
  .replace(/<ellipse cx="70" cy="69"[^>]*>/, (o) => `<g class="occhio">${o}${BRILLO}</g><path class="occhiolino" d="M64.5 70.5q5.5 -5 11 0" fill="none" stroke="#10231d" stroke-width="2.8" stroke-linecap="round" style="display:none"/>`);
/** L'occhiolino del tavolino (Sergio, 22/12): da t0, per mezzo secondo. g: il pezzo con dentro logo(). */
export const occhiolino = (g, t, t0, d = .5) => { const su = t >= t0 && t < t0 + d; g.querySelector('.occhio').style.display = su ? 'none' : ''; g.querySelector('.occhiolino').style.display = su ? '' : 'none'; return su; };
export const nuvola = (righe, { px = 58, col = AVORIO, ink = INK, punta = [-120, 60] } = {}) => { const w = Math.max(...righe.map((r) => r.length)) * px * .56 + 80, h = righe.length * px * 1.12 + 56; return `<path d="M${-40 + punta[0] * .2} ${h / 2 - 10} L${punta[0]} ${h / 2 + punta[1]} L${30 + punta[0] * .2} ${h / 2 - 10}Z" fill="${col}" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="44" fill="${col}" stroke="${ink}" stroke-width="7"/><path d="M${-34 + punta[0] * .2} ${h / 2 - 14} L${punta[0] * .8} ${h / 2 + punta[1] * .7} L${24 + punta[0] * .2} ${h / 2 - 14}Z" fill="${col}"/>${righe.map((r, i) => testo(r, { px, col: ink, y: -h / 2 + 28 + px * (.95 + i * 1.12) })).join('')}`; };
export const scoppio = (px, punte = 16, a = 1, b = .78, col = ORO) => `<path d="${Array.from({ length: punte * 2 }, (_, i) => { const r = (i % 2 ? b : a) * px, q = i * Math.PI / punte; return `${i ? 'L' : 'M'}${(Math.cos(q) * r).toFixed(1)} ${(Math.sin(q) * r).toFixed(1)}`; }).join('')}Z" fill="${col}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`;

// ---------- schermi veri ----------
const tieni = new Map(), attesa = [];
const immagine = (url) => { if (!tieni.has(url)){ const i = new Image(); i.src = url; tieni.set(url, i.decode().then(() => i, () => i)); if (tieni.size > 90) tieni.delete(tieni.keys().next().value); } return tieni.get(url); };
/** Una registrazione (reg/<dir>/meta.json, schermo tv o telN) dentro un <image>: el.a(ora della partita) mette il fotogramma giusto. */
export async function schermo(dir, nome){
  const m = await (await fetch(`/reg/${dir}/meta.json`)).json(), q = m.schermi[nome];
  return { m, ev: (cosa, n = 0, f = () => true) => m.eventi.filter((e) => e.cosa === cosa && f(e))[n], url: (t) => { let a = 0, b = q.length - 1; while (a < b){ const k = (a + b + 1) >> 1; q[k].t <= t ? a = k : b = k - 1; } return `/reg/${dir}/${nome}/${q[a].file}`; } };
}
const metti = (im, url) => { if (im.dataset.u === url) return; im.dataset.u = url; attesa.push(immagine(url).then(() => { im.setAttribute('href', url); })); };
export function tv(padre = F){ const g = pezzo(`<rect x="-506" y="-296" width="1012" height="592" rx="30" fill="#151b19" stroke="${INK}" stroke-width="9"/><path d="M-120 296 L-150 340 H150 L120 296Z" fill="#151b19" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><g clip-path="url(#tvc)"><g class="z"><image x="-480" y="-270" width="960" height="540" preserveAspectRatio="none"/></g></g><g class="sopra"></g>`, padre), im = g.querySelector('image'), z = g.querySelector('.z');
  g.mostra = (url) => metti(im, url); g.zoom = (k = 1, cx = 800, cy = 450) => z.setAttribute('transform', `translate(${(-(cx * .6 - 480) * (k - 1) * 1).toFixed(2)} ${(-(cy * .6 - 270) * (k - 1)).toFixed(2)}) scale(${k})`); g.sopra = g.querySelector('.sopra'); return g; }
export function telefono(padre = F){ const g = pezzo(`<rect x="-219" y="-449" width="438" height="898" rx="62" fill="#151b19" stroke="${INK}" stroke-width="9"/><g clip-path="url(#telc)"><g class="z"><image x="-200" y="-430" width="400" height="860" preserveAspectRatio="none"/></g></g><g class="sopra"></g>`, padre), im = g.querySelector('image');
  g.mostra = (url) => metti(im, url); g.sopra = g.querySelector('.sopra'); return g; }
/** Il dito: un tondo che arriva, schiaccia e lascia un anello. (x, y) nelle misure dello schermo del telefono, 400 × 860. */
export function dito(tel){ const g = pezzo(`<circle class="a" r="30" fill="none" stroke="${ORO}" stroke-width="8"/><circle class="d" r="27" fill="${AVORIO}" fill-opacity=".85" stroke="${INK}" stroke-width="6"/>`, tel.sopra), a = g.querySelector('.a'), d = g.querySelector('.d');
  g.tocca = (t, t0, x, y) => { const k = seg(t, t0 - .35, t0), v = t > t0 - .35 && t < t0 + .5; if (!vedi(g, v)) return; g.setAttribute('transform', `translate(${x - 200 + (1 - out(k)) * 90} ${y - 430 + (1 - out(k)) * 150})`); d.setAttribute('r', 27 - 7 * (t > t0 ? 1 - seg(t, t0, t0 + .2) : 0)); g.setAttribute('opacity', 1 - seg(t, t0 + .25, t0 + .5)); const q = seg(t, t0, t0 + .45); a.setAttribute('r', 20 + q * 60); a.setAttribute('opacity', t < t0 ? 0 : 1 - q); }; return g; }

// ---------- parole a tempo ----------
/** Le parole della voce (voci/<nome>.json: [{ p, a, z, forte? }]) in gruppi corti su una card piena (regola di Sergio
 *  del 23/12: mai parole posate sullo sfondo colorato). La card entra con il gruppo, la parola detta diventa rossa. y: il centro è 50 px più giù. */
export function parole(lista, { y = 1330, max = 19, col = '#D3301F', coda = .25, px = 100 } = {}){
  const gruppi = [], aMano = lista.some((w) => w.capo); let g = null; // capo: true nel json: i gruppi li decide chi scrive
  for (const w of lista){ const lungo = g ? g.reduce((n, x) => n + x.p.length + 1, 0) + w.p.length : 0; if (aMano ? !g || w.capo : !g || lungo > max || /[.?!:]$/.test(g.at(-1).p) || w.a - g.at(-1).z > .5 || (/,$/.test(g.at(-1).p) && lungo > 11)) gruppi.push(g = []); g.push(w); }
  let ora = null; DID.style.fontSize = px + 'px';
  return (t, { y: yy = y, colore = col, nascondi = false } = {}) => {
    let i = -1; for (let k = 0; k < gruppi.length; k++) if (gruppi[k][0].a - .06 <= t) i = k;
    const q = gruppi[i], fine = q && (gruppi[i + 1] ? Math.min(gruppi[i + 1][0].a - .06, q.at(-1).z + coda + .35) : q.at(-1).z + coda); if (nascondi || !q || t > fine){ DID.innerHTML = ''; ora = null; return; }
    if (ora !== i){ ora = i; DID.innerHTML = `<b>${q.map((w) => `<span>${w.p}</span>`).join(' ')}</b>`;
      const b = DID.firstChild, c = [...b.children], righe = {}; if (c.at(-1).offsetTop > c[0].offsetTop + 20){ for (const e of c){ const r = righe[e.offsetTop] ??= [1e9, 0]; r[0] = Math.min(r[0], e.offsetLeft); r[1] = Math.max(r[1], e.offsetLeft + e.offsetWidth); } b.style.width = Math.max(...Object.values(righe).map((r) => r[1] - r[0])) + 112 + 'px'; b.style.boxSizing = 'border-box'; } }
    const b = DID.firstChild, u = t - q[0].a + .06, e = i ? back(seg(u, 0, .2)) : 1; DID.style.top = yy + 50 + 'px'; b.style.transform = `translateY(${((1 - e) * 70).toFixed(1)}px) rotate(${(i % 2 ? 1.6 : -1.6) + (1 - e) * (i % 2 ? 5 : -5)}deg) scale(${(.8 + .2 * e).toFixed(3)})`;
    [...b.children].forEach((e, k) => { const w = q[k], d = t - w.a + .04, on = d >= 0 && (t < (q[k + 1]?.a ?? w.z + .3)); e.style.color = on ? colore : INK; e.style.transform = `scale(${(d < 0 ? 1 : 1 + .05 * Math.exp(-d * 12)).toFixed(3)})`; });
  };
}
/** Quando si dice una parola (la n-esima volta, dopo l'ora «da»): v('scopa') → secondi. */
const nuda = (p) => p.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
export const quando = (lista) => (p, n = 0, fine = false) => { const w = lista.filter((x) => nuda(x.p) === nuda(p))[n]; if (!w) throw new Error('parola non detta: ' + p + ' ' + n); return fine ? w.z : w.a; };
export const voce = async (n) => (await (await fetch(`/voci/${n}.json`)).json());
/** La chiusura: il tavolino di Desco, il motto, l'indirizzo. */
export function chiusura(padre = F){
  const g = pezzo('', padre), fo = pezzo(fondo(PANNO, { raggi: '#165f50' }), g), lo = pezzo(logo(), g), n = pezzo(testo('Desco', { px: 210, sp: -6 }), g), m = pezzo(testo('Il tuo tavolo da gioco.', { px: 70, col: AVORIO }), g), u = pezzo(`<rect x="-330" y="-78" width="660" height="150" rx="75" fill="${ORO}" stroke="${INK}" stroke-width="8"/>${testo('desco.games', { px: 88, col: INK, y: 28 })}`, g);
  return (t, t0, tu) => { if (!vedi(g, t >= t0)) return; const k = t - t0; fo.querySelector('.raggi').setAttribute('transform', `translate(540 800) rotate(${k * 5})`); lo.posa({ x: 540, y: 640 + (1 - back(seg(k, 0, .45))) * -700, s: 1.7 + .12 * Math.sin(Math.PI * seg(t, tu + .55, tu + 1.05)), r: Math.sin(k * 3) * 2 - 7 * Math.sin(Math.PI * seg(t, tu + .55, tu + 1.05)) }); occhiolino(lo, t, tu + .55); n.posa({ x: 540, y: 1040, s: back(seg(k, .1, .5)) || .001 }); m.posa({ x: 540, y: 1150, o: out(seg(k, .55, .85)) }); u.posa({ x: 540, y: 1320, s: t < tu ? .001 : molla(seg(t, tu, tu + .9)) }); };
}
export function pagina(disegna, durata){ window.DURATA = durata; window.SUONI = SUONI; window.frame = async (t) => { disegna(t); while (attesa.length) await Promise.all(attesa.splice(0)); await new Promise((r) => requestAnimationFrame(r)); }; document.fonts.load('800 80px P').then(() => document.fonts.ready).then(() => window.frame(0)).then(() => { window.PRONTO = true; }); }
