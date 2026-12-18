// Pezzi comuni dei video in grafica animata di Desco: scena, carte, TV, telefoni, parole, chiusura, suoni.
import * as THREE from 'three';
import { RoomEnvironment } from './three/examples/jsm/environments/RoomEnvironment.js';
export { THREE };

export const W = 1080, H = 1920, PI = Math.PI;
export const ORO = '#FFC83D', PANNA = '#FFF8EA';
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const io = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const out = (k) => 1 - Math.pow(1 - k, 3);
export const inn = (k) => k * k * k;
export const back = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export function kf(t, keys, ease = io){
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], (keys[i][2] || ease)(seg(t, keys[i - 1][0], keys[i][0])));
  return keys[keys.length - 1][1];
}
export function rnd(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

// ---------- pagina ----------
document.head.insertAdjacentHTML('beforeend', `<style>
@font-face { font-family: P; src: url(p.woff2) format('woff2-variations'); font-weight: 300 800; }
* { margin: 0; box-sizing: border-box; }
html, body { width: 1080px; height: 1920px; overflow: hidden; background: #0A463D; font-family: P, sans-serif; }
canvas { position: absolute; left: 0; top: 0; }
#fine { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #FFF8EA; pointer-events: none; }
#fine > * { opacity: 0; will-change: transform, opacity; }
#logo svg { width: 330px; height: auto; display: block; }
#nome { font-weight: 800; font-size: 170px; letter-spacing: -3px; line-height: 1; margin-top: 10px; }
#motto { font-weight: 600; font-size: 62px; margin-top: 18px; }
#invito { margin-top: 80px; background: #FFC83D; color: #10231d; font-weight: 780; font-size: 54px; padding: 24px 62px 28px; border-radius: 999px; }
#vign { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,.28) 100%); pointer-events: none; }
</style>`);
document.body.insertAdjacentHTML('beforeend', '<canvas id="c" width="1080" height="1920"></canvas><div id="vign"></div><div id="fine"><div id="logo"></div><div id="nome">Desco</div><div id="motto">Il tuo tavolo da gioco.</div><div id="invito">Gioca dal browser</div></div>');

export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
export const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.22;

const L = new THREE.TextureLoader();
export async function carica(dir, nomi){
  const T = {};
  await Promise.all(nomi.map((n) => new Promise((ok, no) => L.load(`${dir}/${n}.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; T[n] = t; ok(); }, undefined, () => no(new Error('manca ' + n))))));
  return T;
}
export async function pronto(){
  await document.fonts.load('800 100px P'); await document.fonts.load('600 100px P'); await document.fonts.ready;
  document.getElementById('logo').innerHTML = await (await fetch('a/logo.svg')).text();
}

// ---------- suoni: la scena dichiara gli eventi, tools li sintetizza ----------
export const SUONI = [];
export const suono = (t, tipo, o = {}) => { SUONI.push({ t, tipo, ...o }); };

// ---------- geometrie ----------
export function rr(w, h, r){
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
export function piano(w, h, r, uv = [0, 0, 1, 1]){
  const g = new THREE.ShapeGeometry(rr(w, h, r), 10), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, lerp(uv[0], uv[2], p.getX(i) / w + .5), lerp(uv[1], uv[3], p.getY(i) / h + .5));
  return g;
}
export function corpo(w, h, r, d, mat){
  const g = new THREE.ExtrudeGeometry(rr(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: d * .22, bevelSize: d * .22, bevelSegments: 4, curveSegments: 14 });
  g.translate(0, 0, -d); const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}

// ---------- fondo e luci ----------
{
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  const g = x.createRadialGradient(512, 440, 0, 512, 512, 720); g.addColorStop(0, '#16786B'); g.addColorStop(.5, '#0E5A4F'); g.addColorStop(1, '#083A33');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: t })); muro.position.z = -1.2; scene.add(muro);
  const om = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: .24 })); om.position.z = -1.19; om.receiveShadow = true; scene.add(om);
}
scene.add(new THREE.AmbientLight(0xffffff, 0.95));
{
  const sole = new THREE.DirectionalLight(0xfff4e0, 0.75); sole.position.set(-3.5, 6, 9); sole.castShadow = true;
  sole.shadow.mapSize.set(2048, 2048); sole.shadow.radius = 9; sole.shadow.blurSamples = 16; sole.shadow.bias = -0.0006;
  Object.assign(sole.shadow.camera, { left: -5, right: 5, top: 6, bottom: -6, near: 1, far: 30 }); scene.add(sole);
}

// ---------- riflesso che attraversa un vetro ----------
const mappaRiflesso = () => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(200, 0, 312, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 64);
  const t = new THREE.CanvasTexture(c); t.repeat.set(.3, 1); t.offset.x = .1; return t;
};
function riflesso(w, h, r){
  const m = new THREE.Mesh(piano(w, h, r), new THREE.MeshBasicMaterial({ map: mappaRiflesso(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.renderOrder = 12; m.rotation.z = 0; return m;
}
// k da 0 a 1: la luce passa da un lato all'altro
export function luce(m, k, forza = .16){ m.material.map.offset.x = lerp(.6, .1, k); m.material.opacity = k > 0 && k < 1 ? Math.sin(k * PI) * forza : 0; }

// ---------- carte ----------
export const CH = 176.8 / 104;
const gCarta = piano(1, CH, .075), gBordo = new THREE.ExtrudeGeometry(rr(1, CH, .075), { depth: .005, bevelEnabled: false });
export function carta(faccia, dorso){
  const g = new THREE.Group();
  const a = new THREE.Mesh(gCarta, new THREE.MeshBasicMaterial({ map: faccia })); a.position.z = .004;
  const b = new THREE.Mesh(gCarta, new THREE.MeshBasicMaterial({ map: dorso })); b.rotation.y = PI; b.position.z = -.004;
  const bordo = new THREE.Mesh(gBordo, new THREE.MeshStandardMaterial({ color: 0xf3ecdc, roughness: .8 })); bordo.position.z = -.0025; bordo.scale.set(.999, .999, 1);
  a.castShadow = b.castShadow = bordo.castShadow = true;
  g.add(bordo, a, b); scene.add(g); return g;
}

export const anello = (col = 0xFFC83D) => { const m = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthTest: false })); m.renderOrder = 50; return m; };
// un tocco: l'anello si apre e sparisce
export function tocco(an, t, t0, x, y, raggio = .1){ const k = seg(t, t0 - .25, t0 + .2); if (k <= 0 || k >= 1) return; an.position.set(x, y, .014); an.scale.setScalar(lerp(.02, raggio, out(k))); an.material.opacity = 1 - k; }

// strati di schermate: lo strato j compare a tempi[j - 1]
function strati(g, mappe, geo, z){
  return mappe.map((map, j) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: j > 0, opacity: j ? 0 : 1 })); m.position.z = z + j * .0005; m.renderOrder = j; g.add(m); return m; });
}
export function mostra(lista, t, tempi, durata = .09){ lista.forEach((m, j) => { if (j) m.material.opacity = seg(t, tempi[j - 1] - durata / 2, tempi[j - 1] + durata / 2); }); }

// ---------- TV ----------
export const TVW = 2.8, TVH = 1.575;
const nero = new THREE.MeshStandardMaterial({ color: 0x0c0d0f, roughness: .32, metalness: .7 });
export function creaTv(mappe){
  const g = new THREE.Group(); scene.add(g);
  const scocca = new THREE.Group(); g.add(scocca);
  const c = corpo(TVW + .06, TVH + .06, .03, .06, nero); c.position.z = -.012; scocca.add(c);
  const piede = new THREE.Group(); g.add(piede);
  for (const s of [-1, 1]){
    const gamba = new THREE.Mesh(new THREE.BoxGeometry(.035, .2, .035), nero); gamba.position.set(s * .98, -TVH / 2 - .105, -.04); gamba.rotation.z = s * .32; gamba.castShadow = true;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(.06, .02, .42), nero); pad.position.set(s * 1.012, -TVH / 2 - .2, -.02); pad.castShadow = true; piede.add(gamba, pad);
  }
  const schermi = strati(g, mappe, new THREE.PlaneGeometry(TVW, TVH), .008);
  const rif = riflesso(TVW, TVH, .001); rif.position.z = .012; g.add(rif);
  const an = anello(); g.add(an);
  return { g, scocca, piede, schermi, rif, an };
}
export const suTv = (x, y) => [(x / 1600 - .5) * TVW, (.5 - y / 900) * TVH];

// ---------- telefono ----------
export const PW = .40, PH = .86;
const grafite = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .28, metalness: .9 });
const gSchermo = piano(PW, PH, .05);
export function creaTelefono(mappe){
  const g = new THREE.Group(); scene.add(g);
  const c = corpo(PW + .024, PH + .024, .06, .034, grafite); c.position.z = -.006; g.add(c);
  for (const [x, y, h] of [[1, .17, .12], [1, .02, .065], [-1, .15, .05]]){ const b = new THREE.Mesh(new THREE.BoxGeometry(.012, h, .012), grafite); b.position.set(x * (PW / 2 + .019), y, -.024); g.add(b); }
  const vetro = new THREE.Mesh(piano(PW + .018, PH + .018, .057), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: .15, metalness: .4 })); vetro.position.z = .0035; g.add(vetro);
  const schermi = strati(g, mappe, gSchermo, .0045);
  const rif = riflesso(PW, PH, .05); rif.position.z = .0085; g.add(rif);
  const dietro = new THREE.Mesh(piano(PW + .012, PH + .012, .058), new THREE.MeshStandardMaterial({ color: 0x34383e, roughness: .5, metalness: .6 })); dietro.rotation.y = PI; dietro.position.z = -.0505; g.add(dietro);
  const isola = corpo(.17, .17, .045, .012, new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: .35, metalness: .8 })); isola.rotation.y = PI; isola.position.set(.085, PH / 2 - .125, -.054); g.add(isola);
  for (const [x, y] of [[.05, .04], [.12, .04], [.085, -.035]]){ const l = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .012, 32), new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: .1, metalness: .9 })); l.rotation.x = PI / 2; l.position.set(x, PH / 2 - .125 + y, -.07); g.add(l); }
  const an = anello(); g.add(an);
  return { g, schermi, rif, an };
}
export const suTel = (x, y) => [(x / 400 - .5) * PW, (.5 - y / 860) * PH];

// ---------- pose e voli ----------
export const posa = (x, y, z, rx, ry, rz, s) => ({ p: new THREE.Vector3(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'ZYX')), s });
export function mix(o, a, b, k, giro = 0, arco = 0){
  o.position.lerpVectors(a.p, b.p, k); o.position.z += Math.sin(k * PI) * arco;
  o.quaternion.slerpQuaternions(a.q, b.q, k); if (giro) o.rotateY(giro * k);
  o.scale.setScalar(lerp(a.s, b.s, k));
}
const M = new THREE.Matrix4(), S = new THREE.Vector3();
// posa nel mondo di una carta larga `larga` appoggiata su un oggetto nel punto locale (x, y), ruotata di `ang` gradi
export function posaSu(ogg, x, y, larga, ang = 0, z = .012){
  ogg.updateWorldMatrix(true, false);
  M.makeRotationZ(ang * PI / 180).setPosition(x, y, z).premultiply(ogg.matrixWorld);
  const r = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 0 }; M.decompose(r.p, r.q, S); r.s = S.x * larga; return r;
}
// la carta vola da a a b: si alza, fa un giro, atterra
export function vola(c, a, b, k, lato = .35, alzo = 1.5, giri = 1){
  c.position.lerpVectors(a.p, b.p, k); c.position.z += Math.sin(k * PI) * alzo; c.position.x += Math.sin(k * PI) * lato;
  c.quaternion.slerpQuaternions(a.q, b.q, k); c.rotateY(2 * PI * giri * k); c.rotateX(Math.sin(k * PI) * -.5);
  c.scale.setScalar(lerp(a.s, b.s, k) * (1 + Math.sin(k * PI) * .55));
}

// ---------- parole ----------
export function parola(str, colore = PANNA){
  const c = document.createElement('canvas'), x = c.getContext('2d'), px = 190; x.font = `800 ${px}px P`;
  const w = Math.ceil(x.measureText(str).width) + 24; c.width = w; c.height = Math.round(px * 1.3);
  const y = c.getContext('2d'); y.font = `800 ${px}px P`; y.fillStyle = colore; y.textBaseline = 'alphabetic'; y.fillText(str, 12, px * .98);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / c.height, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
  m.userData.w = (w - 24) / c.height; m.renderOrder = 60; return m;
}
const blocchi = [];
// righe: [[testo, colore?], ...]; opzioni: y, misura, da, a, z, passo. Ogni blocco che entra dà un colpo.
export function blocco(righe, o){
  const g = new THREE.Group(); scene.add(g); const ws = []; const spazio = .26, inter = 1.04;
  righe.forEach((riga, r) => {
    const ms = riga.map(([s, col]) => parola(s, col || PANNA)); const tot = ms.reduce((a, m) => a + m.userData.w, 0) + spazio * (ms.length - 1);
    let x = -tot / 2; for (const m of ms){ m.userData.x = x + m.userData.w / 2; m.userData.y = ((righe.length - 1) / 2 - r) * inter; x += m.userData.w + spazio; g.add(m); ws.push(m); }
  });
  g.position.set(o.x || 0, o.y, o.z ?? .9); g.scale.setScalar(o.misura); blocchi.push({ g, ws, o });
  if (!o.muto) suono(o.da, 'parola');
  return g;
}
export function muoviBlocchi(t){
  for (const { g, ws, o } of blocchi){
    g.visible = t > o.da - .02 && t < o.a + .3;
    ws.forEach((m, i) => {
      const p = o.passo ?? .07, e = seg(t, o.da + i * p, o.da + i * p + .34), u = seg(t, o.a, o.a + .22), k = back(e);
      m.position.set(m.userData.x, m.userData.y - (1 - k) * .7 + inn(u) * .5, (1 - out(e)) * -1.2);
      m.rotation.x = (1 - out(e)) * 1.2 - inn(u) * .9; m.scale.setScalar(lerp(.6, 1, out(e)));
      m.material.opacity = clamp(e * 3) * (1 - u);
    });
  }
}

// ---------- chiusura ----------
// Il personaggio di Desco entra, fa l'occhiolino (l'occhio destro si chiude in un arco e si riapre), e solo dopo
// compaiono sotto di lui il nome, il claim e l'invito (richiesta di Sergio del 18/12/2026, per tutte le grafiche).
let occhio = null;
function preparaOcchio(){
  const svg = document.querySelector('#logo svg'); if (!svg) return null;
  const el = svg.querySelectorAll('ellipse'), ci = svg.querySelectorAll('circle');
  const dx = el[2], luce = ci[ci.length - 1], bocca = svg.querySelector('path');
  const arco = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  arco.setAttribute('d', 'M65.2 68.6q4.8 3.6 9.6 0'); arco.setAttribute('fill', 'none'); arco.setAttribute('stroke', '#10231d');
  arco.setAttribute('stroke-width', '2.6'); arco.setAttribute('stroke-linecap', 'round'); arco.style.opacity = '0'; svg.appendChild(arco);
  return { dx, luce, arco, bocca, svg };
}
export const OCCHIOLINO = [.5, .82];   // da quando a quando (secondi dopo l'inizio della chiusura)
export function chiusura(t, t0){
  const F = [['logo', 0], ['nome', .86], ['motto', 1.0], ['invito', 1.2]];
  for (const [id, d] of F){ const e = document.getElementById(id), k = seg(t, t0 + d, t0 + d + .42); e.style.opacity = clamp(k * 2.5); e.style.transform = `translateY(${(1 - back(k)) * 70}px) scale(${lerp(.82, 1, back(k))})`; }
  occhio = occhio || preparaOcchio(); if (!occhio) return;
  // chiusura dell'occhio: 0 aperto, 1 chiuso (si chiude in fretta, resta un attimo, si riapre)
  const [a, b] = OCCHIOLINO, u = t - t0;
  const c = u < a || u > b ? 0 : u < a + .08 ? (u - a) / .08 : u > b - .1 ? (b - u) / .1 : 1;
  occhio.dx.setAttribute('ry', String(lerp(5, .4, c))); occhio.dx.style.opacity = String(1 - clamp((c - .6) * 3));
  occhio.luce.style.opacity = String(1 - c); occhio.arco.style.opacity = String(clamp((c - .5) * 3));
  // con l'occhiolino il sorriso si allarga e il tavolino si piega appena
  occhio.bocca.setAttribute('d', `M${(53 - c).toFixed(2)} 75.5q${(7 + c).toFixed(2)} ${(5 + 1.6 * c).toFixed(2)} ${(14 + 2 * c).toFixed(2)} 0`);
  occhio.svg.style.transform = `rotate(${Math.sin(clamp((u - a) / (b - a + .2)) * Math.PI) * -4}deg)`;
}
export const suonoChiusura = (t0) => { suono(t0, 'fine'); suono(t0 + OCCHIOLINO[0], 'nota', { f: 1568, d: .09, onda: 'sine', vol: .07 }); suono(t0 + OCCHIOLINO[0] + .07, 'nota', { f: 2093, d: .12, onda: 'sine', vol: .06 }); };
// camera di base: una deriva lenta, un colpo agli istanti dati
export function camera(t, colpi = [], z = 11, guarda = 0){
  let urto = 0; for (const a of colpi) if (t >= a) urto += Math.exp(-(t - a) * 9);
  cam.position.set(Math.sin(t * .5) * .09, Math.cos(t * .37) * .06 + urto * .03, z - urto * .05); cam.lookAt(0, guarda, 0);
}

// schermo spento
export const NERO = (() => { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#050506'; x.fillRect(0, 0, 4, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
// una linea gialla tesa fra due punti del mondo (k: quanta se ne vede partendo da a)
export function creaLinea(){ const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xFFC83D, transparent: true, opacity: 0, depthTest: false })); m.renderOrder = 55; scene.add(m); return m; }
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
export function tendi(m, a, b, k, opac = 1, spess = .014){
  V2.lerpVectors(a, b, k); V1.addVectors(a, V2).multiplyScalar(.5); const dx = V2.x - a.x, dy = V2.y - a.y, len = Math.hypot(dx, dy);
  m.visible = opac > 0 && len > .001; m.position.copy(V1); m.rotation.z = Math.atan2(dy, dx); m.scale.set(len, spess, 1); m.material.opacity = opac;
}
export const nelMondo = (ogg, x, y, z = .02) => { ogg.updateWorldMatrix(true, false); return new THREE.Vector3(x, y, z).applyMatrix4(ogg.matrixWorld); };
export const SLOT = [-1.14, -.38, .38, 1.14];
export const pagina = (frame, durata) => { window.DURATA = durata; window.SUONI = SUONI; window.frame = (t) => { frame(t); muoviBlocchi(t); renderer.render(scene, cam); }; window.frame(0); window.PRONTO = true; };
