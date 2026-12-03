// Tennis tavolo · scena 3D (three.js). «Piazza delle Lanterne»: un torneo all'aperto al tramonto, tutto costruito in
// codice. Due portici ai lati, ghirlande di luci tra i palazzi, il fondo aperto su un belvedere con il profilo di un
// paese in collina; pubblico dietro le transenne, tabelloni a bordo campo, tappeto scuro, tavolo blu. Nessun file
// esterno, nessuna ombra calcolata (solo macchie morbide), pubblico in InstancedMesh.
// Chi gioca non si vede: la camera sta bassa dietro il suo lato del tavolo e in scena c'è solo la racchetta.
// Coordinate della scena: X = x del gioco, Y = altezza sopra il piano del tavolo, Z = −y (l'avversario è lontano).
// Tutto ciò che occupa la scheda grafica passa da scope.own / scope.defer: all'uscita non resta nulla.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Fog, HemisphereLight, DirectionalLight, Mesh, Group, Vector3, Object3D, Color,
  PlaneGeometry, BoxGeometry, CircleGeometry, RingGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry,
  IcosahedronGeometry, BufferGeometry, Float32BufferAttribute, InstancedMesh, Points, PointsMaterial, LineSegments, LineBasicMaterial,
  Sprite, SpriteMaterial, MeshLambertMaterial, MeshPhongMaterial, MeshBasicMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace,
  DoubleSide, BackSide, AdditiveBlending,
} from 'three';
import * as PHYSICS from './sim/physics.js';
import * as SWING from './input/swing.js';

// misure del tavolo e del colpo: lette dai moduli del gioco, con valori di riserva se cambiano nome
const TABLE = { length: 2.74, width: 1.525, halfL: 1.37, halfW: .7625, netH: .1525, netOver: .1525, height: .76, ballR: .02, ...(PHYSICS.TABLE || {}) };
const SHOT = { maxX: .55, depthNear: .55, depthFar: 1.15, ...(SWING.SHOT || {}) };

export const LOOK = Object.freeze({
  night: '#0F1433', cream: '#FFF1DA', amber: '#FFC24B', coral: '#FF7A66', court: '#262244', table: '#2468D6', tableEdge: '#123A86',
  line: '#FFFFFF', board: '#141A44', ball: '#FFA21F', mine: '#E5392D', theirs: '#1FC7A4', ok: '#3DDC84', haze: '#D89382',
  ink: '#0F1433', paper: '#FFF1DA',
});

const BALL_SCALE = 2.5;          // la pallina è disegnata più grande del vero: si deve leggere da tre metri
const FLOOR_Y = -TABLE.height;
const DISPLAY = '"Big Shoulders Variable", "Arial Narrow", sans-serif';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// numeri «a caso» ma sempre uguali: la piazza è la stessa a ogni partita
function seeded(seed){ let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s/4294967296; }; }

function canvasOf(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function texOf(own, c, { repeat = false } = {}){
  const t = own(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace;
  if (repeat) t.wrapS = RepeatWrapping;
  return t;
}

// ---------- disegni fatti in codice ----------
function skyTexture(own){
  const [c, g] = canvasOf(1024, 512);
  // metà alta = cielo (in alto lo zenit, a metà l'orizzonte); il gradiente è stretto sui primi 35 gradi, quelli che si vedono
  const el = d => 256 - d/90*256;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  for (const [d, col] of [[90, '#121738'], [42, '#1E2459'], [26, '#4A3B82'], [15, '#9A4F86'], [8, '#E0707A'], [3.5, '#F8A262'], [0, '#FFD592']]) grad.addColorStop(el(d)/256, col);
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#E9A57E'; g.fillRect(0, 256, 1024, 256);
  // stelle rade in alto
  const rnd = seeded(7);
  for (let i = 0; i < 140; i++){
    const y = rnd()*el(24), a = .25 + rnd()*.6*(1 - y/el(24));
    g.fillStyle = `rgba(255,244,220,${a.toFixed(2)})`; g.fillRect(rnd()*1024, y, 1.6, 1.6);
  }
  // il sole è appena sceso dietro le colline: alone caldo sull'orizzonte (u = .75 è il fondo della piazza)
  const sx = .735*1024, halo = g.createRadialGradient(sx, 258, 0, sx, 258, 250);
  halo.addColorStop(0, 'rgba(255,236,170,.95)'); halo.addColorStop(.18, 'rgba(255,190,110,.6)'); halo.addColorStop(.5, 'rgba(255,140,100,.22)'); halo.addColorStop(1, 'rgba(255,140,100,0)');
  g.save(); g.beginPath(); g.rect(0, 0, 1024, 256); g.clip(); g.scale(1, .5); g.fillStyle = halo; g.fillRect(0, 0, 1024, 1024); g.restore();
  // nuvole lunghe e sottili, accese da sotto
  for (let i = 0; i < 9; i++){
    const x = (.56 + rnd()*.38)*1024, y = el(4 + rnd()*13), w = 60 + rnd()*150, h = 3 + rnd()*5;
    const cg = g.createLinearGradient(0, y - h, 0, y + h); cg.addColorStop(0, 'rgba(120,70,120,.0)'); cg.addColorStop(.5, 'rgba(110,62,110,.5)'); cg.addColorStop(1, 'rgba(255,170,110,.55)');
    g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI*2); g.fill();
  }
  return texOf(own, c);
}
// profilo lontano: colline, e sul livello più vicino un paese con campanile, cupola, torri e cipressi
function skylineTexture(own, { seed, color, base, amp, town = false, lights = false }){
  const [c, g] = canvasOf(2048, 256), rnd = seeded(seed), W = 2048, H = 256;
  const ph = [rnd()*6, rnd()*6, rnd()*6];
  const hill = x => base - amp*(.55*Math.sin(x/W*Math.PI*2*3 + ph[0]) + .3*Math.sin(x/W*Math.PI*2*7 + ph[1]) + .15*Math.sin(x/W*Math.PI*2*17 + ph[2]));
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 4) g.lineTo(x, hill(x));
  g.lineTo(W, H); g.closePath(); g.fill();
  if (town){
    const house = (x, w, h) => g.fillRect(x, hill(x + w/2) - h, w, h + 30);
    for (let x = 520; x < 1560; ){
      const w = 10 + rnd()*22, h = 6 + rnd()*16; house(x, w, h);
      if (rnd() < .3){ g.beginPath(); g.moveTo(x - 2, hill(x + w/2) - h); g.lineTo(x + w/2, hill(x + w/2) - h - 6); g.lineTo(x + w + 2, hill(x + w/2) - h); g.fill(); }
      x += w + (rnd() < .2 ? 14 + rnd()*30 : -2);
    }
    // cipressi
    for (let i = 0; i < 46; i++){ const x = 380 + rnd()*1300, h = 12 + rnd()*14; g.beginPath(); g.ellipse(x, hill(x) - h*.5, 3 + rnd()*1.5, h*.62, 0, 0, Math.PI*2); g.fill(); }
    // campanile
    const tx = 905, ty = hill(tx);
    g.fillRect(tx - 9, ty - 78, 18, 90); g.fillRect(tx - 11, ty - 82, 22, 5);
    g.beginPath(); g.moveTo(tx - 10, ty - 82); g.lineTo(tx, ty - 108); g.lineTo(tx + 10, ty - 82); g.fill();
    g.fillRect(tx - .8, ty - 114, 1.6, 8);
    // chiesa con la cupola
    const dx = 1130, dy = hill(dx);
    g.fillRect(dx - 34, dy - 30, 68, 40); g.fillRect(dx - 20, dy - 44, 40, 16);
    g.beginPath(); g.ellipse(dx, dy - 44, 19, 23, 0, Math.PI, 0); g.fill();
    g.fillRect(dx - 3, dy - 76, 6, 10); g.fillRect(dx - .8, dy - 84, 1.6, 9);
    // due torri
    for (const [x, h] of [[700, 46], [1330, 38]]){ const y = hill(x); g.fillRect(x - 6, y - h, 12, h + 10); for (let k = -1; k <= 1; k++) g.fillRect(x - 7.5 + (k + 1)*5.5, y - h - 4, 4, 5); }
    if (lights){
      for (let i = 0; i < 210; i++){
        const x = 500 + rnd()*1100, y = hill(x) - rnd()*20 + 3;
        g.fillStyle = `rgba(255,${200 + Math.floor(rnd()*40)},${120 + Math.floor(rnd()*50)},${(.5 + rnd()*.5).toFixed(2)})`; g.fillRect(x, y, 1.8, 1.8);
      }
      g.fillStyle = 'rgba(255,214,140,.95)'; g.fillRect(tx - 2.5, ty - 74, 5, 7); g.fillRect(dx - 1.5, dy - 72, 3, 4);
    }
  }
  return texOf(own, c);
}
// facciata di un palazzo con il portico: quattro campate, archi illuminati da dentro, due piani di finestre
function facadeTexture(own, { seed, top, bottom, shutter }){
  const [c, g] = canvasOf(512, 512), rnd = seeded(seed);
  const wall = g.createLinearGradient(0, 0, 0, 512); wall.addColorStop(0, top); wall.addColorStop(.55, bottom); wall.addColorStop(1, '#4B3550');
  g.fillStyle = wall; g.fillRect(0, 0, 512, 512);
  // intonaco: macchie leggere
  for (let i = 0; i < 260; i++){ g.fillStyle = `rgba(${rnd() < .5 ? '255,235,210' : '60,30,60'},${(rnd()*.05).toFixed(3)})`; g.fillRect(rnd()*512, rnd()*512, 20 + rnd()*60, 6 + rnd()*20); }
  // cornicione e marcapiano
  g.fillStyle = 'rgba(40,22,48,.55)'; g.fillRect(0, 0, 512, 12);
  g.fillStyle = 'rgba(255,236,206,.5)'; g.fillRect(0, 12, 512, 5); g.fillRect(0, 262, 512, 7);
  g.fillStyle = 'rgba(40,22,48,.35)'; g.fillRect(0, 269, 512, 4); g.fillRect(0, 144, 512, 3);
  for (let b = 0; b < 4; b++){
    const cx = b*128 + 64;
    // arco
    g.save();
    g.beginPath(); g.moveTo(cx - 44, 512); g.lineTo(cx - 44, 352); g.arc(cx, 352, 44, Math.PI, 0); g.lineTo(cx + 44, 512); g.closePath();
    g.fillStyle = '#231733'; g.fill(); g.clip();
    const glow = g.createRadialGradient(cx, 372, 2, cx, 400, 110);
    glow.addColorStop(0, 'rgba(255,226,150,1)'); glow.addColorStop(.12, 'rgba(255,190,96,.9)'); glow.addColorStop(.55, 'rgba(226,120,70,.42)'); glow.addColorStop(1, 'rgba(120,60,80,0)');
    g.fillStyle = glow; g.fillRect(cx - 60, 290, 120, 230);
    g.fillStyle = 'rgba(30,18,44,.5)'; g.fillRect(cx - 44, 470, 88, 42);          // gente e tavolini in controluce
    g.restore();
    g.strokeStyle = 'rgba(255,236,206,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 46, 512); g.lineTo(cx - 46, 352); g.arc(cx, 352, 46, Math.PI, 0); g.lineTo(cx + 46, 512); g.stroke();
    g.fillStyle = 'rgba(255,236,206,.5)'; g.fillRect(cx - 62, 346, 22, 7); g.fillRect(cx + 40, 346, 22, 7);
    // finestre
    for (const [y, h] of [[44, 70], [172, 62]]) for (const dx of [-30, 30]){
      const x = cx + dx - 14, lit = rnd() < .42;
      g.fillStyle = 'rgba(255,236,206,.55)'; g.fillRect(x - 4, y - 5, 36, h + 9);
      if (lit){ const wg = g.createLinearGradient(0, y, 0, y + h); wg.addColorStop(0, '#FFE39A'); wg.addColorStop(1, '#F7A44E'); g.fillStyle = wg; } else g.fillStyle = '#33294A';
      g.fillRect(x, y, 28, h);
      g.fillStyle = lit ? 'rgba(120,60,40,.55)' : 'rgba(255,236,206,.18)'; g.fillRect(x + 13, y, 2, h); g.fillRect(x, y + h*.45, 28, 2);
      if (rnd() < .6){ g.fillStyle = shutter; g.fillRect(x - 13, y, 11, h); g.fillRect(x + 30, y, 11, h); }
    }
  }
  return texOf(own, c, { repeat: true });
}
function pavingTexture(own){
  const [c, g] = canvasOf(256, 256), rnd = seeded(3);
  g.fillStyle = '#5B4A5E'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++){
    const l = 78 + Math.floor(rnd()*20); g.fillStyle = `rgb(${l + 14},${l - 6},${l + 12})`;
    g.fillRect(x*64 + (y % 2 ? 32 : 0) - 64 + 2, y*64 + 2, 60, 60); g.fillRect(x*64 + (y % 2 ? 32 : 0) + 192 + 2, y*64 + 2, 60, 60);
    g.fillRect(x*64 + (y % 2 ? 32 : 0) + 2, y*64 + 2, 60, 60);
  }
  const t = texOf(own, c, { repeat: true }); t.wrapT = RepeatWrapping;
  return t;
}
// tappeto di gioco: scuro e opaco, con la pozza di luce dei fari al centro
function courtTexture(own){
  const [c, g] = canvasOf(256, 512);
  g.fillStyle = LOOK.court; g.fillRect(0, 0, 256, 512);
  const pool = g.createRadialGradient(128, 256, 10, 128, 256, 300);
  pool.addColorStop(0, 'rgba(150,130,210,.34)'); pool.addColorStop(.45, 'rgba(110,96,180,.14)'); pool.addColorStop(1, 'rgba(8,6,30,.42)');
  g.fillStyle = pool; g.fillRect(0, 0, 256, 512);
  const rnd = seeded(11);
  for (let i = 0; i < 1500; i++){ g.fillStyle = `rgba(255,255,255,${(rnd()*.035).toFixed(3)})`; g.fillRect(rnd()*256, rnd()*512, 1.5, 1.5); }
  return texOf(own, c);
}
function boardTexture(own, w, parts){
  const [c, g] = canvasOf(w, 128);
  const draw = () => {
    g.fillStyle = LOOK.board; g.fillRect(0, 0, w, 128);
    const sheen = g.createLinearGradient(0, 0, 0, 128); sheen.addColorStop(0, 'rgba(120,130,255,.22)'); sheen.addColorStop(.5, 'rgba(120,130,255,.04)'); sheen.addColorStop(1, 'rgba(0,0,10,.3)');
    g.fillStyle = sheen; g.fillRect(0, 0, w, 128);
    g.font = `italic 900 78px ${DISPLAY}`; g.textBaseline = 'middle';
    const gap = 56, dot = 16, widths = parts.map(p => g.measureText(p.t).width);
    const total = widths.reduce((a, b) => a + b, 0) + (parts.length - 1)*(gap*2 + dot);
    let x = (w - total)/2;
    parts.forEach((p, i) => {
      g.fillStyle = p.c; g.fillText(p.t, x, 68); x += widths[i];
      if (i < parts.length - 1){ g.fillStyle = LOOK.coral; g.beginPath(); g.arc(x + gap + dot/2, 66, dot/2, 0, Math.PI*2); g.fill(); x += gap*2 + dot; }
    });
  };
  draw();
  const t = texOf(own, c);
  t.userData.redraw = () => { draw(); t.needsUpdate = true; };
  return t;
}
// transenna: tubi chiari su fondo trasparente
function fenceTexture(own){
  const [c, g] = canvasOf(128, 128);
  g.clearRect(0, 0, 128, 128); g.fillStyle = '#FFFFFF';
  g.fillRect(0, 4, 128, 9); g.fillRect(0, 100, 128, 8); g.fillRect(0, 0, 7, 128); g.fillRect(121, 0, 7, 128);
  for (let x = 20; x < 118; x += 14) g.fillRect(x, 10, 4, 92);
  return texOf(own, c, { repeat: true });
}
function balustradeTexture(own){
  const [c, g] = canvasOf(128, 128);
  g.clearRect(0, 0, 128, 128); g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, 128, 22); g.fillRect(0, 108, 128, 20); g.fillRect(0, 0, 16, 128);
  for (let x = 30; x < 128; x += 26){ g.beginPath(); g.ellipse(x + 6, 70, 7.5, 30, 0, 0, Math.PI*2); g.fill(); g.fillRect(x + 2, 20, 8, 90); }
  return texOf(own, c, { repeat: true });
}
function netTexture(own){
  const [c, g] = canvasOf(256, 32);
  g.clearRect(0, 0, 256, 32);
  g.fillStyle = 'rgba(8,10,30,.38)'; g.fillRect(0, 0, 256, 32);
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1;
  for (let x = 0; x <= 256; x += 6){ g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, 32); g.stroke(); }
  for (let y = 0; y <= 32; y += 6){ g.beginPath(); g.moveTo(0, y + .5); g.lineTo(256, y + .5); g.stroke(); }
  return texOf(own, c, { repeat: true });
}
function blobTexture(own, soft = 1){
  const [c, g] = canvasOf(64, 64), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35*soft, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return texOf(own, c);
}
// geometrie unite in una sola, con il colore per vertice (senza indici)
function merged(parts){
  const pos = [], nor = [], col = [];
  for (const [geo, shade] of parts){
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3){ pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(shade, shade, shade); }
    if (g !== geo) g.dispose();
    geo.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new Float32BufferAttribute(nor, 3)); out.setAttribute('color', new Float32BufferAttribute(col, 3));
  return out;
}

export function createScene({ canvas, scope, reducedMotion = false }){
  const own = o => scope.own(o);
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  scope.defer(() => { renderer.dispose(); renderer.forceContextLoss(); });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));

  const scene = new Scene();
  scene.fog = new Fog(LOOK.haze, 26, 150);
  const camera = new PerspectiveCamera(46, 16/9, .2, 600);
  scene.add(new HemisphereLight('#FFE3CC', '#3B3466', 2.1));
  const sun = new DirectionalLight('#FFB486', 1.5); sun.position.set(-4, 3, -9); scene.add(sun);            // l'ultimo sole, da dietro
  const flood = new DirectionalLight('#F4F1FF', 1.7); flood.position.set(1.5, 7, 6); scene.add(flood);      // i fari del torneo

  const mat = (M, o) => own(new M(o));
  const add = (geo, material, x, y, z, parent = scene) => { const m = new Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m; };
  const flat = (w, d) => { const g = own(new PlaneGeometry(w, d)); g.rotateX(-Math.PI/2); return g; };
  const box = (w, h, d) => own(new BoxGeometry(w, h, d));
  const plane = (w, h) => own(new PlaneGeometry(w, h));

  // ---------- cielo e profilo lontano ----------
  const sky = add(own(new SphereGeometry(480, 32, 16)), mat(MeshBasicMaterial, { map: skyTexture(own), side: BackSide, fog: false, depthWrite: false }), 0, 0, 0);
  sky.renderOrder = -30;
  const layer = (radius, height, tex, order) => {
    const g = own(new CylinderGeometry(radius, radius, height, 40, 1, true, Math.PI/2, Math.PI));
    const m = add(g, mat(MeshBasicMaterial, { map: tex, side: BackSide, transparent: true, fog: false, depthWrite: false }), 0, -40 + height/2, 0);
    m.renderOrder = order; m.scale.x = -1;      // visto da dentro il disegno resta dritto
    return m;
  };
  layer(420, 120, skylineTexture(own, { seed: 21, color: '#D08E94', base: 124, amp: 21 }), -24);
  layer(330, 100, skylineTexture(own, { seed: 5, color: '#9E6388', base: 123, amp: 14 }), -22);
  layer(240, 80, skylineTexture(own, { seed: 12, color: '#5C3C6E', base: 112, amp: 8, town: true, lights: true }), -20);

  // ---------- piazza ----------
  const paving = pavingTexture(own); paving.repeat.set(26, 26);
  add(flat(120, 120), mat(MeshLambertMaterial, { map: paving }), 0, FLOOR_Y - .01, 30);                // finisce al belvedere (z = −30)
  const mWhite = mat(MeshBasicMaterial, { color: LOOK.line, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mDark = mat(MeshLambertMaterial, { color: '#1A1C2E' });
  const mStone = mat(MeshLambertMaterial, { color: '#B79AA0' });
  const COURT = { halfW: 4.1, far: -6.7, near: 7.2 };
  const courtLen = COURT.near - COURT.far, courtZ = (COURT.near + COURT.far)/2;
  add(flat(COURT.halfW*2, courtLen), mat(MeshLambertMaterial, { map: courtTexture(own) }), 0, FLOOR_Y, courtZ);
  for (const s of [-1, 1]) add(flat(.05, courtLen - .8), mWhite, s*(COURT.halfW - .4), FLOOR_Y + .003, courtZ);
  add(flat(COURT.halfW*2 - .8, .05), mWhite, 0, FLOOR_Y + .003, COURT.far + .4);
  // belvedere in fondo: balaustra di pietra e lampioni
  const BELV = -30;
  const bal = balustradeTexture(own); bal.repeat.set(46, 1);
  const balMesh = add(plane(46, 1), mat(MeshLambertMaterial, { map: bal, color: '#CDB2B4', alphaTest: .5, side: DoubleSide }), 0, FLOOR_Y + .5, BELV);
  balMesh.renderOrder = 0;
  add(box(46, .12, .34), mStone, 0, FLOOR_Y + 1.04, BELV);
  add(box(46, .16, .4), mStone, 0, FLOOR_Y + .08, BELV);

  // ---------- portici ai lati ----------
  const facades = [
    facadeTexture(own, { seed: 31, top: '#F0B27A', bottom: '#B56E62', shutter: '#3F5E55' }),
    facadeTexture(own, { seed: 47, top: '#F3C9A0', bottom: '#B9806F', shutter: '#5A3F4E' }),
    facadeTexture(own, { seed: 59, top: '#E59A72', bottom: '#A85C5A', shutter: '#3B4F6B' }),
  ];
  const mRoof = mat(MeshLambertMaterial, { color: '#8C4A44' });
  const SIDE_X = 8.6;
  function palazzo(side, zFrom, zTo, h, tex){
    const len = zTo - zFrom, t = tex.clone(); own(t); t.needsUpdate = true; t.repeat.set(len/12.8, 1);
    const front = add(plane(len, h), mat(MeshBasicMaterial, { map: t }), side*SIDE_X, FLOOR_Y + h/2, (zFrom + zTo)/2);
    front.rotation.y = -side*Math.PI/2;
    add(box(8, h, len), mat(MeshLambertMaterial, { color: '#7C5364' }), side*(SIDE_X + 4.02), FLOOR_Y + h/2, (zFrom + zTo)/2);
    add(box(8.9, .35, len + .5), mRoof, side*(SIDE_X + 3.8), FLOOR_Y + h + .17, (zFrom + zTo)/2);
  }
  for (const s of [-1, 1]){
    palazzo(s, BELV + .5, -17.5, s < 0 ? 9.6 : 8.6, facades[s < 0 ? 0 : 2]);
    palazzo(s, -17.3, -4.5, s < 0 ? 8.4 : 10.2, facades[1]);
    palazzo(s, -4.3, 12, 9.2, facades[s < 0 ? 2 : 0]);
  }
  // campanile dietro il portico di sinistra
  const mTower = mat(MeshLambertMaterial, { color: '#B9736A' });
  const tower = new Group(); tower.position.set(-15.5, FLOOR_Y, -24); scene.add(tower);
  add(box(3.4, 17, 3.4), mTower, 0, 8.5, 0, tower);
  add(box(3.9, .4, 3.9), mStone, 0, 17.1, 0, tower);
  add(box(3.1, 2.6, 3.1), mat(MeshLambertMaterial, { color: '#C98A7A' }), 0, 18.6, 0, tower);
  const mHole = mat(MeshBasicMaterial, { color: '#2A1A36' });
  for (const [x, z, r] of [[0, 1.56, 0], [1.56, 0, Math.PI/2]]){ const o = add(plane(1.1, 1.7), mHole, x, 18.6, z, tower); o.rotation.y = r; }
  add(box(3.7, .3, 3.7), mStone, 0, 20.05, 0, tower);
  const spire = add(own(new ConeGeometry(2.5, 3.6, 4)), mRoof, 0, 22, 0, tower); spire.rotation.y = Math.PI/4;

  // ---------- ghirlande di luci tra i palazzi ----------
  const bulbs = [], wire = [];
  function garland(a, b, sag, step = .62){
    const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])/step));
    let prev = null;
    for (let i = 0; i <= n; i++){
      const k = i/n, p = [a[0] + (b[0] - a[0])*k, a[1] + (b[1] - a[1])*k - sag*4*k*(1 - k), a[2] + (b[2] - a[2])*k];
      if (prev) wire.push(...prev, ...p);
      if (i > 0 && i < n) bulbs.push(p);
      prev = p;
    }
  }
  const HANG = FLOOR_Y + 7.2;
  for (const [z, sag, dz] of [[-27.5, 2.6, 0], [-23.5, 3.1, 1.2], [-19.5, 2.7, -1], [-15.5, 3.3, .8], [-11.5, 2.9, -.6], [-7.5, 3.2, 0], [-2, 3, .5], [4, 3.1, 0]]) garland([-SIDE_X, HANG, z], [SIDE_X, HANG + .3, z + dz], sag);
  const gWire = own(new BufferGeometry()); gWire.setAttribute('position', new Float32BufferAttribute(wire, 3));
  scene.add(new LineSegments(gWire, mat(LineBasicMaterial, { color: '#2A1D3A' })));
  // lampioni: sul belvedere e ai quattro angoli del campo
  const lamps = [];
  const gPole = own(new CylinderGeometry(.045, .07, 1, 6));
  const pole = (x, z, h) => { const p = add(gPole, mDark, x, FLOOR_Y + h/2, z); p.scale.y = h; lamps.push([x, FLOOR_Y + h + .16, z]); };
  for (const x of [-6.2, -2.1, 2.1, 6.2]) pole(x, BELV + .1, 3.4);
  const bulbPts = [...bulbs, ...lamps];
  const gBulb = own(new SphereGeometry(1, 6, 4));
  const bulbMesh = own(new InstancedMesh(gBulb, mat(MeshBasicMaterial, { color: '#FFF0C2', fog: false }), bulbPts.length));
  const dummy = new Object3D();
  bulbPts.forEach((p, i) => { dummy.position.set(p[0], p[1], p[2]); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(i < bulbs.length ? .055 : .17); dummy.updateMatrix(); bulbMesh.setMatrixAt(i, dummy.matrix); });
  bulbMesh.frustumCulled = false; scene.add(bulbMesh);
  const blob = blobTexture(own), blobSoft = blobTexture(own, .4);
  const glowAt = (pts, size, opacity) => {
    const g = own(new BufferGeometry()); g.setAttribute('position', new Float32BufferAttribute(pts.flat(), 3));
    const p = new Points(g, mat(PointsMaterial, { map: blobSoft, color: '#FFB868', size, sizeAttenuation: true, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false }));
    p.frustumCulled = false; scene.add(p);
    return p;
  };
  const glowBulbs = glowAt(bulbs, .7, .55);
  glowAt(lamps, 2.6, .6);

  // ---------- tabelloni e transenne attorno al campo ----------
  const boardFar = boardTexture(own, 1312, [{ t: 'SIMULATORHUB OPEN', c: LOOK.cream }, { t: 'TENNIS TAVOLO', c: LOOK.amber }]);
  const boardSide = boardTexture(own, 2048, [{ t: 'TENNIS TAVOLO', c: LOOK.amber }, { t: 'PIAZZA DELLE LANTERNE', c: LOOK.cream }, { t: 'SIMULATORHUB OPEN', c: LOOK.cream }]);
  // i caratteri del sito possono arrivare dopo: le scritte si ridisegnano quando sono pronti
  let alive = true; scope.defer(() => { alive = false; });
  const redraw = () => { if (alive){ boardFar.userData.redraw(); boardSide.userData.redraw(); } };
  try { document.fonts?.load(`italic 900 78px ${DISPLAY}`, 'TENNIS').then(redraw, () => {}); document.fonts?.ready.then(redraw, () => {}); } catch { /* scritte con il carattere di riserva */ }
  const BOARD_H = .82, mCap = mat(MeshBasicMaterial, { color: LOOK.amber });
  const mBoardBack = mat(MeshLambertMaterial, { color: '#0C1030' });
  const farW = COURT.halfW*2;
  add(plane(farW, BOARD_H), mat(MeshBasicMaterial, { map: boardFar }), 0, FLOOR_Y + BOARD_H/2, COURT.far);
  add(box(farW + .1, BOARD_H, .08), mBoardBack, 0, FLOOR_Y + BOARD_H/2, COURT.far - .05);
  add(box(farW + .1, .035, .1), mCap, 0, FLOOR_Y + BOARD_H + .017, COURT.far - .04);
  const mSideBoard = mat(MeshBasicMaterial, { map: boardSide });
  for (const s of [-1, 1]){
    const b = add(plane(courtLen, BOARD_H), mSideBoard, s*COURT.halfW, FLOOR_Y + BOARD_H/2, courtZ); b.rotation.y = -s*Math.PI/2;
    add(box(.08, BOARD_H, courtLen), mBoardBack, s*(COURT.halfW + .05), FLOOR_Y + BOARD_H/2, courtZ);
    add(box(.1, .035, courtLen), mCap, s*(COURT.halfW + .04), FLOOR_Y + BOARD_H + .017, courtZ);
  }
  const FENCE_H = 1.08, fenceGap = .5;
  const fence = fenceTexture(own);
  const fenceOf = len => { const t = fence.clone(); own(t); t.needsUpdate = true; t.repeat.set(Math.round(len/2), 1); return mat(MeshBasicMaterial, { map: t, color: '#C9CDE0', alphaTest: .5, side: DoubleSide }); };
  const fenceFarW = (COURT.halfW + fenceGap)*2;
  add(plane(fenceFarW, FENCE_H), fenceOf(fenceFarW), 0, FLOOR_Y + FENCE_H/2, COURT.far - fenceGap);
  const mFenceSide = fenceOf(courtLen);
  for (const s of [-1, 1]){ const f = add(plane(courtLen + fenceGap, FENCE_H), mFenceSide, s*(COURT.halfW + fenceGap), FLOOR_Y + FENCE_H/2, courtZ - fenceGap/2); f.rotation.y = s*Math.PI/2; }

  // ---------- pubblico: figure semplici, tre file su gradoni, in tre InstancedMesh con la stessa matrice ----------
  const rnd = seeded(2026);
  const people = [];                 // [x, y, z, rotY, scala, vivo]
  const farRows = [COURT.far - 1.1, COURT.far - 1.75, COURT.far - 2.4], sideRows = [COURT.halfW + 1.1, COURT.halfW + 1.75, COURT.halfW + 2.4];
  const STEP = .17;
  farRows.forEach((z, r) => { for (let x = -7.6 + (r % 2)*.27; x <= 7.6; x += .54) if (rnd() > .06) people.push([x + (rnd() - .5)*.16, r*STEP, z + (rnd() - .5)*.14, (rnd() - .5)*.5, .92 + rnd()*.16, 1]); });
  for (const s of [-1, 1]) sideRows.forEach((x, r) => { for (let z = COURT.far - .3 + (r % 2)*.27; z <= 5.6; z += .54) if (rnd() > .06) people.push([s*(x + (rnd() - .5)*.14), r*STEP, z + (rnd() - .5)*.16, -s*Math.PI/2 + (rnd() - .5)*.5, .92 + rnd()*.16, 1]); });
  // qualcuno a passeggio verso il belvedere
  for (let i = 0; i < 26; i++) people.push([(rnd() - .5)*14.5, 0, -11.5 - rnd()*17, rnd()*Math.PI*2, .92 + rnd()*.16, 0]);
  // gradoni sotto la seconda e la terza fila
  const mStep = mat(MeshLambertMaterial, { color: '#2A2440' });
  [1, 2].forEach(r => {
    add(box(15.8, r*STEP, .66), mStep, 0, FLOOR_Y + r*STEP/2, farRows[r]);
    for (const s of [-1, 1]) add(box(.66, r*STEP, 13), mStep, s*sideRows[r], FLOOR_Y + r*STEP/2, -.6);
  });
  const gBody = own(merged([
    [new CylinderGeometry(.15, .2, .62, 6).translate(0, 1.12, 0), 1],
    [new BoxGeometry(.09, .52, .12).translate(-.24, 1.12, 0), .92], [new BoxGeometry(.09, .52, .12).translate(.24, 1.12, 0), .92],
    [new BoxGeometry(.3, .82, .2).translate(0, .41, 0), .26],
  ]));
  const gHead = own(new IcosahedronGeometry(.118, 1)); gHead.translate(0, 1.57, 0);
  const gHair = own(new SphereGeometry(.128, 7, 4, 0, Math.PI*2, 0, Math.PI*.52)); gHair.translate(0, 1.585, -.012);
  const N = people.length;
  const bodies = own(new InstancedMesh(gBody, mat(MeshLambertMaterial, { vertexColors: true, flatShading: true }), N));
  const heads = own(new InstancedMesh(gHead, mat(MeshLambertMaterial, { flatShading: true }), N));
  const hairs = own(new InstancedMesh(gHair, mat(MeshLambertMaterial, { flatShading: true }), N));
  const SHIRTS = ['#E5484D', '#F2F0EA', '#2F6FDE', '#F5B93B', '#2FA36B', '#8F5BD6', '#F08A4B', '#1F2A52', '#E86FA0', '#3CB8C4', '#C9D4E6', '#7A2E3A', '#F2F0EA', '#22335E'];
  const SKINS = ['#F2C9A6', '#E2AC86', '#C98D66', '#A46E4A', '#7A4E34', '#F6D7BC'];
  const HAIRS = ['#2A1E1A', '#4A3020', '#16141C', '#8A5A30', '#C9A45A', '#B9B6B8', '#5E2E22'];
  const tint = new Color();
  const bob = new Float32Array(N*3);          // altezza di base, fase, vivacità
  people.forEach((p, i) => {
    dummy.position.set(p[0], FLOOR_Y + p[1], p[2]); dummy.rotation.set(0, p[3], 0); dummy.scale.set(p[4], p[4]*(.95 + rnd()*.1), p[4]); dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
    bodies.setColorAt(i, tint.set(SHIRTS[Math.floor(rnd()*SHIRTS.length)])); heads.setColorAt(i, tint.set(SKINS[Math.floor(rnd()*SKINS.length)])); hairs.setColorAt(i, tint.set(HAIRS[Math.floor(rnd()*HAIRS.length)]));
    bob[i*3] = FLOOR_Y + p[1]; bob[i*3 + 1] = rnd()*Math.PI*2; bob[i*3 + 2] = p[5] ? .5 + rnd()*.5 : 0;
  });
  heads.instanceMatrix = bodies.instanceMatrix; hairs.instanceMatrix = bodies.instanceMatrix;      // una sola matrice per le tre parti
  for (const m of [bodies, heads, hairs]){ m.frustumCulled = false; scene.add(m); }
  const crowdM = bodies.instanceMatrix.array;
  let cheer = 0;

  // ---------- tavolo ----------
  const mTable = mat(MeshPhongMaterial, { color: LOOK.table, shininess: 26, specular: '#2A3F78' });
  const mEdge = mat(MeshLambertMaterial, { color: LOOK.tableEdge });
  add(flat(TABLE.width, TABLE.length), mTable, 0, 0, 0);
  add(box(TABLE.width, .034, TABLE.length), mEdge, 0, -.019, 0);
  for (const s of [-1, 1]){
    add(flat(.02, TABLE.length), mWhite, s*(TABLE.halfW - .01), .0015, 0);
    add(flat(TABLE.width, .02), mWhite, 0, .0015, s*(TABLE.halfL - .01));
  }
  add(flat(.006, TABLE.length), mWhite, 0, .0015, 0);
  const legH = TABLE.height - .036;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(.05, legH, .05), mDark, sx*.6, -.036 - legH/2, sz*1.02);
  for (const sz of [-1, 1]){ add(box(1.25, .045, .045), mDark, 0, -.56, sz*1.02); add(box(1.25, .05, .03), mDark, 0, -.065, sz*1.02); }
  for (const sx of [-1, 1]) add(box(.03, .05, 2.04), mDark, sx*.6, -.065, 0);
  const mShade = o => mat(MeshBasicMaterial, { map: blob, color: '#05040F', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, ...o });
  const tableShadow = add(flat(1, 1), mShade({ opacity: .62 }), .1, FLOOR_Y + .004, -.06); tableShadow.scale.set(TABLE.width*1.75, 1, TABLE.length*1.5);
  // rete
  const net = netTexture(own); net.repeat.set(7, 1);
  const netW = TABLE.width + TABLE.netOver*2;
  add(plane(netW, TABLE.netH), mat(MeshBasicMaterial, { map: net, transparent: true, side: DoubleSide, depthWrite: false }), 0, TABLE.netH/2, 0);
  add(box(netW, .014, .008), mat(MeshBasicMaterial, { color: '#FFFFFF' }), 0, TABLE.netH - .007, 0);
  for (const s of [-1, 1]){ add(box(.022, TABLE.netH + .04, .022), mDark, s*netW/2, TABLE.netH/2 - .02, 0); add(box(.05, .02, .06), mDark, s*(netW/2 - .02), -.03, 0); }

  // ---------- pallina, ombre, scia ----------
  const r = TABLE.ballR*BALL_SCALE;
  const ball = add(own(new SphereGeometry(r, 18, 12)), mat(MeshLambertMaterial, { color: LOOK.ball, emissive: '#C25E00', emissiveIntensity: .75, fog: false }), 0, .3, 0);
  ball.add(new Mesh(own(new SphereGeometry(r*1.16, 16, 10)), mat(MeshBasicMaterial, { color: '#2A0E05', side: BackSide, fog: false })));   // bordo scuro: si stacca da tutto
  const gBlob = flat(1, 1);
  const mBallShadow = mShade({ opacity: .6 });
  const shadow = add(gBlob, mBallShadow, 0, .003, 0); shadow.renderOrder = 2;
  const mineShadow = add(gBlob, mShade({ opacity: .34 }), 0, .003, 0), theirsShadow = add(gBlob, mShade({ opacity: .34 }), 0, .003, 0);
  const gTrail = own(new SphereGeometry(r*.78, 8, 6));
  const TRAIL = 8, trail = Array.from({ length: TRAIL }, (_, i) => add(gTrail, mat(MeshBasicMaterial, { color: '#FFC36A', transparent: true, opacity: .5*(1 - i/TRAIL), depthWrite: false, fog: false }), 0, -5, 0));
  const hist = [];

  // ---------- racchette: solo loro, sospese (niente corpo) ----------
  const gBlade = own(new CylinderGeometry(.086, .086, .012, 26)); gBlade.rotateX(Math.PI/2); gBlade.scale(1, 1.06, 1);
  const gHandle = box(.03, .105, .024), gThroat = box(.05, .04, .02);
  const mWood = mat(MeshLambertMaterial, { color: '#E2B981' }), mWoodDark = mat(MeshLambertMaterial, { color: '#B98552' });
  function paddle(faceNear, faceFar){
    // faceNear: gomma verso +Z (verso la camera), faceFar: gomma verso −Z
    const g = new Group(), turn = new Group();
    const blade = new Mesh(gBlade, [mWood, mat(MeshLambertMaterial, { color: faceNear }), mat(MeshLambertMaterial, { color: faceFar })]); turn.add(blade);
    add(gThroat, mWoodDark, 0, -.094, 0, turn); add(gHandle, mWood, 0, -.16, 0, turn);
    g.add(turn); scene.add(g);
    return { g, turn };
  }
  const mine = paddle(LOOK.mine, '#343A5E'); mine.g.scale.setScalar(1.12);
  const theirs = paddle(LOOK.theirs, '#343A5E'); theirs.g.scale.setScalar(1.3);
  // macchina lanciapalline per l'allenamento
  const machine = new Group();
  add(box(.5, .34, .4), mat(MeshLambertMaterial, { color: '#E6E0F4' }), 0, .1, 0, machine);
  add(box(.52, .05, .42), mCap, 0, .29, 0, machine);
  const tube = add(own(new CylinderGeometry(.045, .055, .3, 12)), mat(MeshLambertMaterial, { color: LOOK.coral }), 0, .3, .2, machine); tube.rotation.x = Math.PI/2.4;
  add(box(.06, TABLE.height + .1, .06), mDark, 0, -.45, 0, machine);
  add(box(.5, .04, .5), mDark, 0, FLOOR_Y + .02, 0, machine);
  machine.position.set(0, 0, -1.75); scene.add(machine);

  // ---------- indicatori del tempo: anello fisso e anello che si stringe sul punto di contatto, segni sul tavolo ----------
  const over = o => mat(MeshBasicMaterial, { transparent: true, depthTest: false, depthWrite: false, fog: false, ...o });
  const mRingBase = over({ color: '#FFFFFF', opacity: .9 }), mRingMove = over({ color: LOOK.amber, opacity: .95 });
  const ringBase = add(own(new TorusGeometry(.105, .006, 6, 44)), mRingBase, 0, 0, 0);
  const ringMove = add(own(new TorusGeometry(.105, .008, 6, 44)), mRingMove, 0, 0, 0);
  ringBase.renderOrder = 5; ringMove.renderOrder = 6;
  const gRingFlat = own(new RingGeometry(.06, .078, 30)); gRingFlat.rotateX(-Math.PI/2);
  const spot = add(gRingFlat, over({ color: '#FFFFFF', opacity: .85 }), 0, .004, 0);            // dove rimbalzerà la pallina in arrivo
  const gDisc = own(new CircleGeometry(1, 22)); gDisc.rotateX(-Math.PI/2);
  const aimEdge = add(gDisc, over({ color: '#FFFFFF', opacity: .95 }), 0, .004, 0);
  const aimDot = add(gDisc, over({ color: LOOK.amber, opacity: 1 }), 0, .005, 0);                // dove andrebbe il colpo adesso
  aimEdge.renderOrder = 3; aimDot.renderOrder = 4; spot.renderOrder = 3;
  const mPulse = over({ color: '#FFFFFF', opacity: 1 });
  const pulseRing = add(own(new TorusGeometry(.1, .011, 6, 36)), mPulse, 0, -5, 0); pulseRing.renderOrder = 7;
  let pulseT = 9;
  const lastRing = new Vector3(0, .25, 1.4);

  // ---------- scritta breve sospesa al centro della scena ----------
  const [cCall, gCall] = canvasOf(1024, 256);
  const callTex = texOf(own, cCall);
  const mCall = mat(SpriteMaterial, { map: callTex, transparent: true, depthTest: false, depthWrite: false, fog: false, opacity: 0 });
  const callSprite = new Sprite(mCall); callSprite.renderOrder = 20; callSprite.visible = false; scene.add(callSprite);
  const TONES = { info: LOOK.cream, win: LOOK.amber, ok: LOOK.ok, lose: LOOK.coral, bad: LOOK.coral };
  let callT = 9, callText = '', viewCall = '';
  function callout(text, tone = 'info'){
    const s = String(text || '').trim();
    callText = s;
    if (!s){ callT = 9; return; }
    gCall.clearRect(0, 0, 1024, 256);
    let size = 170; gCall.font = `italic 900 ${size}px ${DISPLAY}`;
    const w = gCall.measureText(s).width; if (w > 940){ size = Math.floor(size*940/w); gCall.font = `italic 900 ${size}px ${DISPLAY}`; }
    gCall.textAlign = 'center'; gCall.textBaseline = 'middle'; gCall.lineJoin = 'round';
    gCall.shadowColor = 'rgba(10,8,40,.55)'; gCall.shadowBlur = 18; gCall.shadowOffsetY = 8;
    gCall.strokeStyle = LOOK.night; gCall.lineWidth = Math.max(14, size*.14); gCall.strokeText(s, 512, 132);
    gCall.shadowColor = 'transparent';
    gCall.fillStyle = TONES[tone] || LOOK.cream; gCall.fillText(s, 512, 132);
    callTex.needsUpdate = true; callT = 0;
  }
  // l'interfaccia avvisa la scena passando dal canvas: applausi e segno del colpo, senza altri fili
  scope.listen(canvas, 'tt-cheer', e => { cheer = Math.max(cheer, clamp(Number(e.detail) || 1, 0, 1)); });
  scope.listen(canvas, 'tt-stamp', e => {
    const ok = !!e.detail?.ok;
    if (!reducedMotion){ pulseRing.position.copy(lastRing); mPulse.color.set(ok ? LOOK.ok : LOOK.coral); pulseT = 0; }
    if (!ok) callout('Fuori tempo', 'bad');
  });
  scope.listen(canvas, 'tt-callout', e => callout(e.detail?.text, e.detail?.tone));
  let domCall = false;
  scope.listen(canvas, 'tt-call', e => { domCall = !!e.detail; });      // la chiamata dell'arbitro occupa lo stesso posto: una alla volta

  let lastT = null, first = true, wide = true, sideK = 1, tSec = 0;
  const camPos = new Vector3(0, 1, 3.3), camLook = new Vector3(0, .2, -1), wantPos = new Vector3(), wantLook = new Vector3();
  const pMine = new Vector3(0, .26, 1.55), pTheirs = new Vector3(0, .3, -1.6), want = new Vector3();
  let driftX = 0;

  function resize(w, h){
    if (!(w > 0 && h > 0)) return;
    renderer.setSize(w, h, false);
    camera.aspect = w/h; wide = w/h >= 1.25;
    camera.fov = wide ? 46 : 64;
    camera.updateProjectionMatrix();
    glowBulbs.material.size = wide ? .7 : .6;
  }
  const placeShadow = (m, x, y, z, size) => {
    const onTable = Math.abs(x) <= TABLE.halfW && Math.abs(z) <= TABLE.halfL && y >= 0;
    const ground = onTable ? 0 : FLOOR_Y, hgt = Math.max(0, y - ground);
    m.position.set(x + hgt*.1, ground + .005, z - hgt*.06);
    m.scale.set(size*(1 + Math.min(1.4, hgt)*.7), 1, size*(1 + Math.min(1.4, hgt)*.7));
    return hgt;
  };

  /**
   * view: {
   *   mode: 'beauty' | 'play', training,
   *   ball: {x, y, z} | null   (coordinate del gioco),
   *   mine, theirs: {x, y, z}  dove deve stare la racchetta, swing: secondi dall'ultimo colpo (o null),
   *   ring: { x, y, z, u } | null   punto di contatto e scarto dal momento ideale (unità di finestra),
   *   spot: {x, y} | null, aimU: numero | null (colpo possibile adesso),
   *   — facoltativi, la scena funziona anche senza —
   *   side: +1 diritto | −1 rovescio della nostra racchetta (predefinito +1),
   *   paddle: { roll, pitch } inclinazione viva del telefono, in radianti (roll > 0: la racchetta pende a destra;
   *           pitch > 0: la punta va in avanti, verso l'avversario),
   *   callout: testo breve da mostrare sospeso al centro (compare quando cambia), calloutTone: 'info'|'win'|'ok'|'lose'|'bad',
   *   cheer: 0…1 applauso del pubblico (vale il fronte di salita)
   * }
   */
  function render(tMs, view){
    const dt = lastT == null ? 0 : Math.min(.1, (tMs - lastT)/1000); lastT = tMs; tSec += dt;
    const play = view.mode === 'play';
    // pallina
    const b = view.ball;
    ball.visible = !!b; shadow.visible = !!b;
    if (b){
      ball.position.set(b.x, b.z + (r - TABLE.ballR), -b.y);
      const hgt = placeShadow(shadow, b.x, b.z, -b.y, r*2.5);
      mBallShadow.opacity = Math.max(.2, .7 - hgt*.34);
      hist.unshift([b.x, b.z + (r - TABLE.ballR), -b.y]); if (hist.length > TRAIL*2) hist.length = TRAIL*2;
    } else hist.length = 0;
    for (let i = 0; i < TRAIL; i++){
      const p = hist[(i + 1)*2 - 1], t = trail[i];
      t.visible = !!p && !!b && !reducedMotion;
      if (t.visible){ t.position.set(p[0], p[1], p[2]); t.scale.setScalar(.8*(1 - i/(TRAIL + 1))); }
    }
    // la nostra racchetta: dal lato del diritto o del rovescio, con un filo dell'inclinazione del telefono
    const kP = first ? 1 : 1 - Math.exp(-dt*16);
    const m = view.mine || { x: 0, y: -1.55, z: .26 };
    want.set(m.x, m.z, -m.y); pMine.lerp(want, kP);
    const side = view.side === -1 || view.side < 0 ? -1 : 1;
    sideK += (side - sideK)*(first || reducedMotion ? 1 : 1 - Math.exp(-dt*14));
    const sw = m.swing, swK = sw != null && sw >= 0 && sw < .22 ? Math.sin(sw/.22*Math.PI) : 0;
    const tilt = view.paddle || null, roll = clamp(Number(tilt?.roll) || 0, -.9, .9), pitch = clamp(Number(tilt?.pitch) || 0, -.7, .7);
    mine.g.visible = mineShadow.visible = play;
    if (play){
      mine.g.position.set(pMine.x - sideK*swK*.05, pMine.y + .012, pMine.z + .05 - swK*.17);
      mine.g.rotation.set(-.2 - swK*.5 - pitch*.6, 0, -sideK*(.5 - swK*.35) - roll*.6);
      mine.turn.rotation.y = (1 - sideK)/2*Math.PI;                       // rovescio: si vede l'altra gomma
      placeShadow(mineShadow, mine.g.position.x, mine.g.position.y, mine.g.position.z, .2);
    }
    // racchetta dell'avversario (o macchina in allenamento)
    const th = view.theirs || { x: 0, y: 1.6, z: .3 };
    want.set(th.x, th.z, -th.y); pTheirs.lerp(want, first ? 1 : 1 - Math.exp(-dt*(th.slow ? 4 : 11)));
    const sw2 = th.swing, swK2 = sw2 != null && sw2 >= 0 && sw2 < .22 ? Math.sin(sw2/.22*Math.PI) : 0;
    const rival = play && !view.training;
    theirs.g.visible = theirsShadow.visible = rival; machine.visible = play && !!view.training;
    if (rival){
      const lean = clamp(pTheirs.x*1.6, -1, 1) || .0001;
      theirs.g.position.set(pTheirs.x, pTheirs.y + .012, pTheirs.z - .05 + swK2*.17);
      theirs.g.rotation.set(.2 + swK2*.5, 0, -(lean >= 0 ? 1 : -1)*(.25 + Math.abs(lean)*.25) + swK2*.3*(lean >= 0 ? 1 : -1));
      placeShadow(theirsShadow, theirs.g.position.x, theirs.g.position.y, theirs.g.position.z, .2);
    }
    // indicatori
    const ring = play ? view.ring : null;
    // richiesta dell'utente del 03/12: niente cerchi sul punto di contatto (troppo invasivi). Il tempo si legge dalla
    // pallina e dal segno del rimbalzo sul tavolo; la posizione serve ancora al lampo del colpo.
    ringBase.visible = ringMove.visible = false;
    if (ring){
      const u = ring.u, inside = Math.abs(u) <= 1;
      ringBase.position.set(ring.x, ring.z, -ring.y); ringMove.position.copy(ringBase.position); lastRing.copy(ringBase.position);
      ringBase.quaternion.copy(camera.quaternion); ringMove.quaternion.copy(camera.quaternion);
      ringMove.scale.setScalar(u < 0 ? 1 + Math.min(2.6, -u)*.85 : Math.max(.35, 1 - u*.55));
      mRingMove.color.set(inside ? LOOK.ok : LOOK.amber);
      mRingMove.opacity = inside ? 1 : .55 + .4*clamp(1 - (Math.abs(u) - 1)/2.2, 0, 1);
      mRingBase.opacity = inside ? 1 : .7;
    }
    spot.visible = play && !!view.spot;
    if (spot.visible) spot.position.set(view.spot.x, .004, -view.spot.y);
    const showAim = play && view.aimU != null && Math.abs(view.aimU) <= 1;
    aimDot.visible = aimEdge.visible = showAim;
    if (showAim){
      const x = view.aimU*SHOT.maxX, z = -(SHOT.depthNear + SHOT.depthFar)/2;
      aimDot.position.set(x, .006, z); aimEdge.position.set(x, .005, z);
      aimDot.scale.setScalar(.06); aimEdge.scale.setScalar(.085);
    }
    pulseT += dt;
    pulseRing.visible = pulseT < .3;
    if (pulseRing.visible){ pulseRing.scale.setScalar(.5 + pulseT*2.2); mPulse.opacity = .55*(1 - pulseT/.3); pulseRing.quaternion.copy(camera.quaternion); }

    // pubblico: un dondolio leggero, un salto quando c'è un punto
    const wantCheer = clamp(Number(view.cheer) || 0, 0, 1); if (wantCheer > cheer) cheer = wantCheer;
    if (!reducedMotion){
      for (let i = 0; i < N; i++){
        const live = bob[i*3 + 2]; if (!live) continue;
        const ph = bob[i*3 + 1];
        crowdM[i*16 + 13] = bob[i*3] + Math.sin(tSec*(1.3 + live) + ph)*.012 + cheer*live*Math.abs(Math.sin(tSec*(7.5 + live*3) + ph))*.17;
      }
      bodies.instanceMatrix.needsUpdate = true;
    }
    cheer = Math.max(0, cheer - dt/1.5);

    // camera: in partita bassa e vicina dietro il nostro lato, con una deriva lenta su pallina e racchetta;
    // nei menu guarda la piazza da un po' più in alto e oscilla piano
    if (play){
      const bx = b ? clamp(b.x, -.8, .8) : 0, target = bx*.16 + clamp(pMine.x, -.8, .8)*.12;
      driftX += (target - driftX)*(first || reducedMotion ? 1 : 1 - Math.exp(-dt*2.2));
      if (wide){ wantPos.set(driftX, 1.02, 3.3); wantLook.set(driftX*.45, .22, -1); }
      else { wantPos.set(driftX, 1.5, 4.5); wantLook.set(driftX*.45, .3, -1); }
    } else {
      const a = .44 + (reducedMotion ? 0 : Math.sin(tMs/11000)*.2);
      wantPos.set(Math.sin(a)*5.2 + .4, 1.25, Math.cos(a)*5.2 + .3); wantLook.set(-1.15, .5, -1.6);
      if (!wide){ wantPos.multiplyScalar(1.25); wantLook.set(0, .5, -1.6); }
    }
    const k = first || reducedMotion ? 1 : 1 - Math.exp(-dt*(play ? 4 : 2));
    camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
    camera.position.copy(camPos); camera.lookAt(camLook);

    // scritta sospesa
    const vc = typeof view.callout === 'string' ? view.callout : '';
    if (vc !== viewCall){ viewCall = vc; if (vc) callout(vc, view.calloutTone || 'info'); }
    callT += dt;
    const CALL_S = 1.25;
    callSprite.visible = play && !domCall && callT < CALL_S && !!callText;
    if (callSprite.visible){
      const pop = reducedMotion ? 1 : callT < .12 ? .55 + callT/.12*.6 : callT < .22 ? 1.15 - (callT - .12)/.1*.15 : 1;
      const w = wide ? 2.15 : 1.7;
      callSprite.scale.set(w*pop, w*pop/4, 1);
      callSprite.position.set(camLook.x*.5, 1.12 + (reducedMotion ? 0 : callT*.12), -1.4);
      mCall.opacity = callT > CALL_S - .3 ? (CALL_S - callT)/.3 : 1;
    }
    first = false;
    renderer.render(scene, camera);
  }

  return {
    resize, render,
    /** stacco netto alla prossima immagine (cambio di schermata) */
    cut(){ first = true; hist.length = 0; callT = 9; },
    /** piccolo lampo nel punto del colpo (coordinate del gioco) */
    pulse(p){ if (reducedMotion || !p) return; pulseRing.position.set(p.x, p.z, -p.y); mPulse.color.set('#FFFFFF'); pulseT = 0; },
    /** scritta breve sospesa al centro della scena: tono 'info' | 'win' | 'ok' | 'lose' | 'bad' */
    callout,
    /** applauso del pubblico, da 0 a 1 */
    cheer(k = 1){ cheer = Math.max(cheer, clamp(Number(k) || 0, 0, 1)); },
    renderer,
  };
}
