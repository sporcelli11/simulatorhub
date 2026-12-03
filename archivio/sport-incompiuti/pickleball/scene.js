// Pickleball · scena 3D (three.js). «Lido dei Pini»: un campo in un parco sul mare, nell'ora dorata, tutto costruito
// in codice. Palme e pini a ombrello, recinzioni basse con gli striscioni, il pubblico sulle panche, un chiosco, gli
// ombrelloni, le bandierine, il mare con le barche a vela e il faro in fondo. Nessun file esterno, nessuna ombra
// calcolata (solo macchie morbide allungate dal sole basso), pubblico e alberi in InstancedMesh.
// Chi gioca non si vede: la camera sta bassa dietro la sua racchetta e in scena ci sono solo le due racchette.
// Coordinate della scena: X = x del gioco, Y = altezza, Z = −y (l'avversario è lontano, verso il mare).
// Tutto ciò che occupa la scheda grafica passa da scope.own / scope.defer: all'uscita non resta nulla.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Fog, HemisphereLight, DirectionalLight, Mesh, Group, Vector3, Object3D, Color,
  PlaneGeometry, BoxGeometry, CircleGeometry, RingGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, IcosahedronGeometry,
  ExtrudeGeometry, Shape, BufferGeometry, Float32BufferAttribute, InstancedMesh, LineSegments, LineBasicMaterial,
  MeshLambertMaterial, MeshBasicMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace, DoubleSide, BackSide,
} from 'three';
import { COURT, netHeightAt } from './sim/physics.js';

export const LOOK = Object.freeze({
  court: '#2F6FB2', kitchen: '#F0794A', apron: '#2B8C7B', line: '#FFFFFF', ball: '#F3F03A', mine: '#FF6B4A', theirs: '#22B8A6',
  ink: '#10353D', cream: '#FFF4DC', sun: '#FFD23F', sand: '#E8C98E', grass: '#8FAE55', sea: '#2E8FA3', haze: '#F7C792',
});

const DISPLAY = '"Big Shoulders Variable", "Arial Narrow", sans-serif';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function seeded(seed){ let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s/4294967296; }; }
function canvasOf(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function texOf(own, c, { repeat = false } = {}){
  const t = own(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace;
  if (repeat){ t.wrapS = RepeatWrapping; t.wrapT = RepeatWrapping; }
  return t;
}

// ---------- disegni fatti in codice ----------
function skyTexture(own){
  const [c, g] = canvasOf(1024, 512), el = d => 256 - d/90*256;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  for (const [d, col] of [[90, '#2C5E93'], [50, '#4F86B0'], [30, '#8FB2B8'], [17, '#F3C58F'], [8, '#FFB56B'], [3, '#FF9A5C'], [0, '#FFC98A']]) grad.addColorStop(el(d)/256, col);
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#F3B985'; g.fillRect(0, 256, 1024, 256);
  // sole basso sul mare (u = .75 è il fondo del campo; il sole è un poco a sinistra)
  const sx = .722*1024, sy = el(7.5);
  const halo = g.createRadialGradient(sx, sy, 0, sx, sy, 300);
  halo.addColorStop(0, 'rgba(255,250,214,1)'); halo.addColorStop(.06, 'rgba(255,238,170,.95)'); halo.addColorStop(.2, 'rgba(255,205,120,.55)'); halo.addColorStop(.55, 'rgba(255,170,110,.18)'); halo.addColorStop(1, 'rgba(255,170,110,0)');
  g.save(); g.beginPath(); g.rect(0, 0, 1024, 256); g.clip(); g.translate(sx, sy); g.scale(1, .55); g.translate(-sx, -sy); g.fillStyle = halo; g.fillRect(0, -300, 1024, 1100); g.restore();
  g.fillStyle = '#FFF9DC'; g.beginPath(); g.arc(sx, sy, 9, 0, Math.PI*2); g.fill();
  // nuvole lunghe, accese da sotto
  const rnd = seeded(9);
  for (let i = 0; i < 16; i++){
    const x = (.5 + rnd()*.5)*1024, y = el(10 + rnd()*26), w = 40 + rnd()*120, h = 2.5 + rnd()*5;
    const cg = g.createLinearGradient(0, y - h, 0, y + h); cg.addColorStop(0, 'rgba(255,235,220,.0)'); cg.addColorStop(.45, 'rgba(255,214,190,.55)'); cg.addColorStop(1, 'rgba(255,150,110,.65)');
    g.fillStyle = cg; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI*2); g.fill();
  }
  return texOf(own, c);
}
// mare: verde-azzurro vicino, dorato verso l'orizzonte, con la scia del sole
function seaTexture(own){
  const [c, g] = canvasOf(512, 512), rnd = seeded(4);
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#F9C690'); grad.addColorStop(.12, '#D9B48C'); grad.addColorStop(.4, '#5FA5A8'); grad.addColorStop(1, '#2A8597');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++){
    const y = Math.pow(rnd(), 1.6)*512, spread = 14 + y*.2, x = 232 + (rnd() - .5)*2*spread, w = 3 + rnd()*(6 + y*.05);
    g.fillStyle = `rgba(255,${228 + Math.floor(rnd()*25)},${160 + Math.floor(rnd()*50)},${(.25 + rnd()*.6).toFixed(2)})`; g.fillRect(x, y, w, 1.4);
  }
  for (let i = 0; i < 500; i++){ g.fillStyle = `rgba(255,255,255,${(rnd()*.12).toFixed(3)})`; g.fillRect(rnd()*512, 60 + rnd()*452, 4 + rnd()*14, 1); }
  return texOf(own, c);
}
// promontorio lontano con il faro e il paese
function headlandTexture(own){
  const [c, g] = canvasOf(1024, 256), rnd = seeded(31);
  const hill = (x, base, amp, ph) => base - amp*(Math.sin(x/1024*Math.PI*1.2 + ph)*.7 + Math.sin(x/1024*Math.PI*5 + ph*2)*.18 + Math.sin(x/1024*Math.PI*13)*.06);
  const shape = (col, base, amp, ph, from, to) => { g.fillStyle = col; g.beginPath(); g.moveTo(from, 256); for (let x = from; x <= to; x += 4){ const edge = Math.min(1, (x - from)/160, (to - x)/160); g.lineTo(x, 256 - (256 - hill(x, base, amp, ph))*Math.max(0, edge)); } g.lineTo(to, 256); g.fill(); };
  shape('#C79AA0', 190, 60, .2, 0, 620);
  shape('#9B7391', 205, 70, 1.1, 420, 1024);
  // paese e faro sul secondo promontorio
  g.fillStyle = '#F7E3CF';
  for (let i = 0; i < 40; i++){ const x = 640 + rnd()*300, y = hill(x, 205, 70, 1.1) + 6 + rnd()*22; g.fillRect(x, y, 5 + rnd()*7, 4 + rnd()*5); }
  const lx = 548, ly = 256 - (256 - hill(548, 205, 70, 1.1))*.8;
  g.fillStyle = '#FFF4E4'; g.beginPath(); g.moveTo(lx - 5, ly + 4); g.lineTo(lx - 3, ly - 44); g.lineTo(lx + 3, ly - 44); g.lineTo(lx + 5, ly + 4); g.fill();
  g.fillStyle = '#E2553D'; g.fillRect(lx - 3.6, ly - 30, 7.2, 7); g.fillRect(lx - 5, ly - 50, 10, 6);
  g.fillStyle = '#FFF3B0'; g.beginPath(); g.arc(lx, ly - 53, 3.2, 0, Math.PI*2); g.fill();
  return texOf(own, c);
}
// superficie del campo: resina opaca con una grana leggera
function grainTexture(own, base, seed, light = .05){
  const [c, g] = canvasOf(256, 256), rnd = seeded(seed);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++){ g.fillStyle = rnd() < .5 ? `rgba(255,255,255,${(rnd()*light).toFixed(3)})` : `rgba(0,20,30,${(rnd()*light).toFixed(3)})`; g.fillRect(rnd()*256, rnd()*256, 1.6, 1.6); }
  return texOf(own, c, { repeat: true });
}
function groundTexture(own){
  const [c, g] = canvasOf(512, 512), rnd = seeded(77);
  g.fillStyle = '#93AD58'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++){ const l = rnd(); g.fillStyle = l < .5 ? `rgba(60,110,50,${(rnd()*.16).toFixed(3)})` : `rgba(230,220,130,${(rnd()*.14).toFixed(3)})`; g.fillRect(rnd()*512, rnd()*512, 2 + rnd()*5, 2 + rnd()*3); }
  return texOf(own, c, { repeat: true });
}
function bannerTexture(own, w, parts, bg, fg, accent){
  const [c, g] = canvasOf(w, 128);
  const draw = () => {
    g.fillStyle = bg; g.fillRect(0, 0, w, 128);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, w, 50);
    g.fillStyle = accent; g.fillRect(0, 0, w, 9); g.fillRect(0, 119, w, 9);
    g.font = `italic 900 76px ${DISPLAY}`; g.textBaseline = 'middle';
    const gap = 46, dot = 22, widths = parts.map(p => g.measureText(p).width);
    const total = widths.reduce((a, b) => a + b, 0) + (parts.length - 1)*(gap*2 + dot);
    let x = (w - total)/2;
    parts.forEach((p, i) => {
      g.fillStyle = i % 2 ? accent : fg; g.fillText(p, x, 67); x += widths[i];
      if (i < parts.length - 1){ g.fillStyle = LOOK.ball; g.beginPath(); g.arc(x + gap + dot/2, 64, dot/2, 0, Math.PI*2); g.fill(); x += gap*2 + dot; }
    });
  };
  draw();
  const t = texOf(own, c);
  t.userData.redraw = () => { draw(); t.needsUpdate = true; };
  return t;
}
function stripesTexture(own, a, b, n = 8){
  const [c, g] = canvasOf(128, 16);
  for (let i = 0; i < n; i++){ g.fillStyle = i % 2 ? a : b; g.fillRect(i*128/n, 0, 128/n + 1, 16); }
  return texOf(own, c, { repeat: true });
}
function meshTexture(own){
  const [c, g] = canvasOf(64, 64);
  g.clearRect(0, 0, 64, 64); g.fillStyle = 'rgba(12,40,48,.16)'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(16,40,48,.6)'; g.lineWidth = 1.6;
  for (let i = 0; i <= 64; i += 8){ g.beginPath(); g.moveTo(i + .5, 0); g.lineTo(i + .5, 64); g.stroke(); g.beginPath(); g.moveTo(0, i + .5); g.lineTo(64, i + .5); g.stroke(); }
  return texOf(own, c, { repeat: true });
}
function blobTexture(own){
  const [c, g] = canvasOf(64, 64), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return texOf(own, c);
}
// geometrie unite in una sola, con il colore per vertice
function merged(parts){
  const pos = [], nor = [], col = [], tint = new Color();
  for (const [geo, color] of parts){
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array;
    tint.set(color);
    for (let i = 0; i < p.length; i += 3){ pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(tint.r, tint.g, tint.b); }
    if (g !== geo) g.dispose();
    geo.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new Float32BufferAttribute(nor, 3)); out.setAttribute('color', new Float32BufferAttribute(col, 3));
  return out;
}
function palmGeometry(seed){
  const rnd = seeded(seed), parts = [], H = 6.2;
  let x = 0;
  for (let i = 0; i < 7; i++){
    const y = i*H/7, lean = Math.sin(i/7*1.3)*.55;
    parts.push([new CylinderGeometry(.15 - i*.008, .18 - i*.008, H/7 + .05, 6).translate(lean, y + H/14, 0), i % 2 ? '#8D6B4B' : '#7A5B40']);
    x = lean;
  }
  parts.push([new IcosahedronGeometry(.3, 0).translate(x, H + .05, 0), '#5F4A30']);
  for (let i = 0; i < 9; i++){
    const az = i/9*Math.PI*2 + rnd()*.4, up = .25 + rnd()*.35, len = 1.5 + rnd()*.5, c1 = i % 3 ? '#3E8E4E' : '#5FA552', c2 = i % 2 ? '#2F7A46' : '#3F8A4A';
    const inner = new ConeGeometry(.34, len, 4).scale(1, 1, .16).translate(0, len/2, 0).rotateZ(-Math.PI/2 + up).rotateY(az).translate(x, H + .1, 0);
    const ex = Math.cos(up)*len*.82, ey = Math.sin(up)*len*.82;
    const outer = new ConeGeometry(.3, len*1.15, 4).scale(1, 1, .14).translate(0, len*1.15/2, 0).rotateZ(-Math.PI/2 - .55 - rnd()*.3).translate(ex, ey, 0).rotateY(az).translate(x, H + .1, 0);
    parts.push([inner, c1], [outer, c2]);
  }
  for (let i = 0; i < 3; i++) parts.push([new SphereGeometry(.13, 6, 5).translate(x + Math.cos(i*2.1)*.22, H - .18, Math.sin(i*2.1)*.22), '#6B4A2A']);
  return merged(parts);
}
function pineGeometry(){
  const parts = [[new CylinderGeometry(.16, .26, 5.4, 6).translate(.15, 2.7, 0).rotateZ(-.05), '#7B4F3A']];
  for (const [x, y, z, r, c] of [[0, 6.1, 0, 2.6, '#2F6E4A'], [1.4, 5.7, .5, 1.9, '#2A6344'], [-1.5, 5.8, -.4, 2.0, '#377A4E'], [.2, 6.6, -.3, 1.8, '#4E9058']])
    parts.push([new IcosahedronGeometry(r, 1).scale(1, .36, 1).translate(x, y, z), c]);
  for (const [x, a] of [[.6, -.6], [-.7, .6]]) parts.push([new CylinderGeometry(.06, .09, 1.6, 5).rotateZ(a).translate(x, 5.2, 0), '#7B4F3A']);
  return merged(parts);
}
function paddleShape(w, h, r){
  const s = new Shape(), x = -w/2, y = -h/2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r*1.6);
  s.quadraticCurveTo(x + w, y + h, x + w - r*1.6, y + h); s.lineTo(x + r*1.6, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r*1.6); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function createScene({ canvas, scope, reducedMotion = false }){
  const own = o => scope.own(o);
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  scope.defer(() => { renderer.dispose(); renderer.forceContextLoss(); });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));

  const scene = new Scene();
  scene.fog = new Fog(LOOK.haze, 40, 260);
  const camera = new PerspectiveCamera(50, 16/9, .2, 900);
  scene.add(new HemisphereLight('#FFE9C7', '#6E7F6A', 1.75));
  const sun = new DirectionalLight('#FFB866', 2.3); sun.position.set(-7, 4.2, -14); scene.add(sun);          // sole basso, da dietro a sinistra
  const fill = new DirectionalLight('#CFE0FF', .75); fill.position.set(4, 7, 9); scene.add(fill);

  const mat = (M, o) => own(new M(o));
  const lam = (color, o = {}) => mat(MeshLambertMaterial, { color, ...o });
  const add = (geo, material, x, y, z, parent = scene) => { const m = new Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m; };
  const flat = (w, d) => { const g = own(new PlaneGeometry(w, d)); g.rotateX(-Math.PI/2); return g; };
  const box = (w, h, d) => own(new BoxGeometry(w, h, d));
  const plane = (w, h) => own(new PlaneGeometry(w, h));
  const dummy = new Object3D(), tint = new Color();

  // ---------- cielo, mare, promontorio ----------
  const sky = add(own(new SphereGeometry(700, 32, 16)), mat(MeshBasicMaterial, { map: skyTexture(own), side: BackSide, fog: false, depthWrite: false }), 0, 0, 0);
  sky.renderOrder = -30;
  const SHORE = -44, SEA_Y = -2.2;
  const sea = add(flat(1400, 640), mat(MeshBasicMaterial, { map: seaTexture(own), fog: false }), -40, SEA_Y, SHORE - 320);
  sea.renderOrder = -20;
  const head = add(plane(520, 62), mat(MeshBasicMaterial, { map: headlandTexture(own), transparent: true, fog: false, depthWrite: false }), 70, SEA_Y + 29, -640);
  head.renderOrder = -19;
  // barche a vela
  const gSail = own(merged([
    [new ConeGeometry(1.5, 5.2, 3).scale(1, 1, .08).translate(.5, 3.4, 0), '#FFF8EA'], [new ConeGeometry(1.0, 3.6, 3).scale(1, 1, .08).translate(-1.1, 2.6, 0), '#FFE2C2'],
    [new BoxGeometry(4.2, .6, 1.1).translate(0, .35, 0), '#E2553D'], [new CylinderGeometry(.05, .05, 5.6, 4).translate(-.25, 3.3, 0), '#5A4636'],
  ]));
  const sails = own(new InstancedMesh(gSail, mat(MeshBasicMaterial, { vertexColors: true, fog: false }), 6));
  [[-60, -120, 1.4, .3], [18, -170, 1.8, -.4], [64, -110, 1.2, .8], [-130, -210, 2.2, .1], [120, -260, 2.4, -.2], [-18, -300, 2.6, .5]].forEach(([x, z, s, r], i) => {
    dummy.position.set(x, SEA_Y, z); dummy.rotation.set(0, r, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); sails.setMatrixAt(i, dummy.matrix);
  });
  sails.frustumCulled = false; scene.add(sails);

  // ---------- parco: prato, vialetti, spiaggia, muretto sul mare ----------
  const ground = groundTexture(own); ground.repeat.set(22, 22);
  add(flat(240, 110), lam('#FFFFFF', { map: ground }), 0, -.02, SHORE + 55 + 12);
  add(flat(240, 12), lam(LOOK.sand), 0, -.6, SHORE - 5.5);                                           // spiaggia sotto il muretto
  const mSand = lam('#E9CF9C'), mWall = lam('#FBEFDC'), mDark = lam('#2A3B40'), mWood = lam('#B9824F');
  add(flat(240, 5), mSand, 0, -.01, SHORE + 3.2);                                                    // lungomare
  add(box(240, .7, .5), mWall, 0, .35, SHORE + .4);
  add(box(240, .1, .7), lam('#F2D9B5'), 0, .75, SHORE + .4);
  for (const s of [-1, 1]) add(flat(4, 70), mSand, s*15.5, -.012, -9);                               // vialetti ai lati
  add(flat(60, 3.4), mSand, 0, -.012, -19.5);

  // ---------- campo ----------
  const APRON = { halfW: 5.6, halfL: 10.2 };
  const gApron = grainTexture(own, LOOK.apron, 5); gApron.repeat.set(8, 14);
  const gCourt = grainTexture(own, LOOK.court, 6); gCourt.repeat.set(5, 9);
  const gKitchen = grainTexture(own, LOOK.kitchen, 7); gKitchen.repeat.set(5, 3);
  const off = (n, o = {}) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n, ...o });
  add(flat(APRON.halfW*2, APRON.halfL*2), lam('#FFFFFF', { map: gApron }), 0, 0, 0);
  add(flat(COURT.width, COURT.length), lam('#FFFFFF', { map: gCourt, ...off(1) }), 0, .002, 0);
  add(flat(COURT.width, COURT.kitchen*2), lam('#FFFFFF', { map: gKitchen, ...off(2) }), 0, .004, 0);
  const mLine = mat(MeshBasicMaterial, { color: '#FFF9EC', ...off(3) });
  const LW = .055;
  for (const s of [-1, 1]){
    add(flat(LW, COURT.length), mLine, s*(COURT.halfW - LW/2), .006, 0);
    add(flat(COURT.width, LW), mLine, 0, .006, s*(COURT.halfL - LW/2));
    add(flat(COURT.width, LW), mLine, 0, .006, s*(COURT.kitchen - LW/2));
    add(flat(LW, COURT.halfL - COURT.kitchen), mLine, 0, .006, s*(COURT.kitchen + COURT.halfL)/2);
  }
  // bordo chiaro attorno alla piattaforma del campo
  for (const s of [-1, 1]){ add(box(.16, .06, APRON.halfL*2 + .16), mWall, s*(APRON.halfW + .08), .03, 0); add(box(APRON.halfW*2, .06, .16), mWall, 0, .03, s*(APRON.halfL + .08)); }

  // rete: più bassa al centro, nastro bianco, pali
  const NET_W = COURT.width + .6;
  const gNet = own(new PlaneGeometry(NET_W, 1, 16, 1));
  { const p = gNet.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0 ? netHeightAt(p.getX(i)) : .04); p.needsUpdate = true; }
  const netTex = meshTexture(own); netTex.repeat.set(46, 6);
  add(gNet, mat(MeshBasicMaterial, { map: netTex, transparent: true, side: DoubleSide, depthWrite: false }), 0, 0, 0).renderOrder = 3;
  for (let i = 0; i < 16; i++){ const x0 = -NET_W/2 + (i + .5)*NET_W/16, m = add(box(NET_W/16 + .01, .05, .02), mat(MeshBasicMaterial, { color: '#FFFFFF' }), x0, netHeightAt(x0) - .02, 0); m.rotation.z = Math.atan2(netHeightAt(x0 + .2) - netHeightAt(x0 - .2), .4); }
  add(box(.045, COURT.netCenter, .02), mat(MeshBasicMaterial, { color: '#FFFFFF' }), 0, COURT.netCenter/2, 0);
  for (const s of [-1, 1]){ add(own(new CylinderGeometry(.04, .04, COURT.netPost + .06, 8)), mDark, s*NET_W/2, (COURT.netPost + .06)/2, 0); add(own(new CylinderGeometry(.16, .2, .05, 10)), mDark, s*NET_W/2, .025, 0); }

  // ---------- ombre finte: macchie morbide, allungate dal sole basso ----------
  const blob = blobTexture(own);
  const mShade = o => mat(MeshBasicMaterial, { map: blob, color: '#12303A', transparent: true, depthWrite: false, ...off(4), ...o });
  const gBlob = flat(1, 1);
  const SUN_DIR = Math.atan2(7, 14);                 // le ombre vanno verso la camera, un poco a destra
  const mLong = mShade({ opacity: .3 });
  const longShadow = (x, z, len, w, y = .012) => { const m = add(gBlob, mLong, x + Math.sin(SUN_DIR)*len*.45, y, z + Math.cos(SUN_DIR)*len*.45); m.scale.set(w, 1, len); m.rotation.y = SUN_DIR; return m; };
  longShadow(0, .3, 2.4, COURT.width + 1.2, .009);                                // la rete

  // ---------- recinzioni basse con gli striscioni (dal lato di chi gioca il campo è aperto) ----------
  const FENCE_H = 1.05;
  const bFar = bannerTexture(own, 2048, ['SIMULATORHUB OPEN', 'PICKLEBALL', 'LIDO DEI PINI'], '#123F49', LOOK.cream, LOOK.sun);
  const bSideA = bannerTexture(own, 2048, ['PICKLEBALL', 'SIMULATORHUB OPEN', 'PICKLEBALL'], '#FF6B4A', '#FFF4DC', '#123F49');
  const bSideB = bannerTexture(own, 2048, ['LIDO DEI PINI', 'PICKLEBALL', 'SIMULATORHUB OPEN'], '#FFF4DC', '#123F49', '#FF6B4A');
  let alive = true; scope.defer(() => { alive = false; });
  const redraw = () => { if (alive) for (const t of [bFar, bSideA, bSideB]) t.userData.redraw(); };
  try { document.fonts?.load(`italic 900 76px ${DISPLAY}`, 'PICKLEBALL').then(redraw, () => {}); document.fonts?.ready.then(redraw, () => {}); } catch { /* scritte con il carattere di riserva */ }
  const mPost = lam('#F7EBD8'), mBack = lam('#0E2F37');
  const farZ = -APRON.halfL - .25, farW = APRON.halfW*2 + .6;
  add(plane(farW, FENCE_H - .12), mat(MeshBasicMaterial, { map: bFar }), 0, FENCE_H/2 + .06, farZ + .03);
  add(box(farW, FENCE_H, .05), mBack, 0, FENCE_H/2, farZ);
  add(box(farW + .1, .06, .1), mPost, 0, FENCE_H + .03, farZ);
  for (let x = -farW/2; x <= farW/2 + .01; x += farW/6) add(box(.09, FENCE_H + .12, .09), mPost, x, (FENCE_H + .12)/2, farZ - .02);
  const sideLen = APRON.halfL*2 + .5;
  for (const s of [-1, 1]){
    const x = s*(APRON.halfW + .3), t = s < 0 ? bSideA : bSideB;
    const b = add(plane(sideLen, FENCE_H - .12), mat(MeshBasicMaterial, { map: t }), x - s*.03, FENCE_H/2 + .06, 0); b.rotation.y = -s*Math.PI/2;
    add(box(.05, FENCE_H, sideLen), mBack, x, FENCE_H/2, 0);
    add(box(.1, .06, sideLen + .1), mPost, x, FENCE_H + .03, 0);
    for (let z = -sideLen/2; z <= sideLen/2 + .01; z += sideLen/8) add(box(.09, FENCE_H + .12, .09), mPost, x + s*.02, (FENCE_H + .12)/2, z);
  }
  longShadow(-APRON.halfW - .3, 0, 1.5, sideLen, .011).rotation.y = 0;

  // ---------- panche con il pubblico ----------
  const rnd = seeded(2026);
  const people = [];                 // [x, y, z, rotY, scala]
  const STEP_H = .34;
  const stand = (cx, cz, rotY, len, rows) => {
    const g = new Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY; scene.add(g);
    for (let r = 0; r < rows; r++){
      add(box(len, .08, .42), mWood, 0, .46 + r*STEP_H, -r*.72, g);
      add(box(len, .44 + r*STEP_H, .1), lam('#EADBC0'), 0, (.44 + r*STEP_H)/2, -r*.72 - .2, g);
      for (let x = -len/2 + .3 + (r % 2)*.28; x <= len/2 - .3; x += .56) if (rnd() > .1){
        const lx = x + (rnd() - .5)*.12, lz = -r*.72 + .02, c = Math.cos(rotY), sn = Math.sin(rotY);
        people.push([cx + lx*c + lz*sn, .5 + r*STEP_H - .42, cz - lx*sn + lz*c, rotY + (rnd() - .5)*.4, .92 + rnd()*.16]);
      }
    }
    return g;
  };
  stand(0, farZ - 1.5, 0, 12, 3);
  stand(-APRON.halfW - 1.7, -3.2, Math.PI/2, 9, 3);
  stand(APRON.halfW + 1.7, -3.2, -Math.PI/2, 9, 3);
  longShadow(0, farZ - 1.2, 3.2, 13);
  // qualcuno a passeggio sul lungomare e sui vialetti
  for (let i = 0; i < 22; i++) people.push([(rnd() - .5)*70, 0, SHORE + 1.6 + rnd()*3.4, rnd()*Math.PI*2, .95 + rnd()*.15, 1]);
  for (let i = 0; i < 8; i++) people.push([(rnd() < .5 ? -1 : 1)*(14.5 + rnd()*2), 0, -30 + rnd()*30, rnd()*Math.PI*2, .95 + rnd()*.15, 1]);
  const gBody = own(merged([
    [new CylinderGeometry(.15, .2, .6, 6).translate(0, 1.1, 0), '#FFFFFF'],
    [new BoxGeometry(.09, .5, .12).translate(-.24, 1.1, 0), '#EDEDED'], [new BoxGeometry(.09, .5, .12).translate(.24, 1.1, 0), '#EDEDED'],
    [new BoxGeometry(.3, .8, .2).translate(0, .4, 0), '#4A5560'],
  ]));
  const gHead = own(new IcosahedronGeometry(.12, 1)); gHead.translate(0, 1.56, 0);
  const gHat = own(new CylinderGeometry(.17, .19, .05, 8)); gHat.translate(0, 1.66, 0);
  const N = people.length;
  const bodies = own(new InstancedMesh(gBody, mat(MeshLambertMaterial, { vertexColors: true, flatShading: true }), N));
  const heads = own(new InstancedMesh(gHead, mat(MeshLambertMaterial, { flatShading: true }), N));
  const hats = own(new InstancedMesh(gHat, mat(MeshLambertMaterial, { flatShading: true }), N));
  const SHIRTS = ['#FF6B4A', '#FFF4DC', '#22B8A6', '#FFD23F', '#2F6FB2', '#F08FB0', '#FFFFFF', '#7BC8F0', '#F0794A', '#9AD06A', '#E9E2F5', '#123F49'];
  const SKINS = ['#F2C9A6', '#E2AC86', '#C98D66', '#A46E4A', '#7A4E34', '#F6D7BC'];
  const HATS = ['#FFF4DC', '#2A1E1A', '#FF6B4A', '#4A3020', '#FFD23F', '#16141C', '#C9A45A', '#22B8A6'];
  const bob = new Float32Array(N*3);
  people.forEach((p, i) => {
    dummy.position.set(p[0], p[1], p[2]); dummy.rotation.set(0, p[3], 0); dummy.scale.set(p[4], p[4], p[4]); dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
    bodies.setColorAt(i, tint.set(SHIRTS[Math.floor(rnd()*SHIRTS.length)])); heads.setColorAt(i, tint.set(SKINS[Math.floor(rnd()*SKINS.length)])); hats.setColorAt(i, tint.set(HATS[Math.floor(rnd()*HATS.length)]));
    bob[i*3] = p[1]; bob[i*3 + 1] = rnd()*Math.PI*2; bob[i*3 + 2] = p[5] ? 0 : .5 + rnd()*.5;
  });
  heads.instanceMatrix = bodies.instanceMatrix; hats.instanceMatrix = bodies.instanceMatrix;
  for (const m of [bodies, heads, hats]){ m.frustumCulled = false; scene.add(m); }
  const crowdM = bodies.instanceMatrix.array;
  let cheer = 0;

  // ---------- palme e pini a ombrello ----------
  const mTree = mat(MeshLambertMaterial, { vertexColors: true, flatShading: true });
  const PALMS = [[-9.6, -14.5, 1.05, .4], [9.8, -15, 1.15, 2.6], [-12.5, -6, .95, 1.2], [12.6, -5.5, 1, 3.6], [-9.2, 3.5, 1.1, 5], [9.4, 4, .95, .9], [-20, -30, 1.2, 2], [21, -31, 1.1, 4.2],
    [-4.5, SHORE + 6, 1.25, 1.5], [6, SHORE + 6.4, 1.1, 3.3], [-30, -20, 1.3, .2], [31, -18, 1.2, 5.4], [-16, SHORE + 5.8, 1.15, 4.4], [18, SHORE + 6, 1.3, .7], [-13, 11, 1.05, 2.2], [13.5, 12, 1.1, 5.8]];
  const palms = own(new InstancedMesh(own(palmGeometry(11)), mTree, PALMS.length));
  PALMS.forEach(([x, z, s, r], i) => { dummy.position.set(x, 0, z); dummy.rotation.set(0, r, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); palms.setMatrixAt(i, dummy.matrix); longShadow(x, z, 7*s, 2.4*s); });
  palms.frustumCulled = false; scene.add(palms);
  const PINES = [[-17, -13, 1.2, 0], [17.5, -12, 1.3, 2], [-24, -4, 1.4, 4], [25, -2, 1.25, 1], [-27, SHORE + 9, 1.5, 3], [28, SHORE + 10, 1.4, 5], [-19, 6, 1.2, 2.4], [20, 8, 1.3, .6], [-36, -12, 1.6, 1.9], [38, -14, 1.5, 3.7]];
  const pines = own(new InstancedMesh(own(pineGeometry()), mTree, PINES.length));
  PINES.forEach(([x, z, s, r], i) => { dummy.position.set(x, 0, z); dummy.rotation.set(0, r, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); pines.setMatrixAt(i, dummy.matrix); longShadow(x, z, 9*s, 5.4*s); });
  pines.frustumCulled = false; scene.add(pines);
  // siepi basse dietro le panche
  const gBush = own(new IcosahedronGeometry(1, 1));
  const bushes = own(new InstancedMesh(gBush, lam('#4E8A4C', { flatShading: true }), 30));
  for (let i = 0; i < 30; i++){
    const far = i < 14, x = far ? -10 + i*1.55 : (i % 2 ? -1 : 1)*(APRON.halfW + 5.2 + rnd()*.4), z = far ? farZ - 4.6 + rnd()*.3 : -9 + Math.floor((i - 14)/2)*1.9;
    dummy.position.set(x, .45, z); dummy.rotation.set(0, rnd()*3, 0); dummy.scale.set(.9 + rnd()*.4, .6 + rnd()*.25, .8 + rnd()*.3); dummy.updateMatrix(); bushes.setMatrixAt(i, dummy.matrix);
  }
  bushes.frustumCulled = false; scene.add(bushes);

  // ---------- chiosco, ombrelloni, bandierine, lampioni ----------
  const kiosk = new Group(); kiosk.position.set(-13.6, 0, -21.5); kiosk.rotation.y = .5; scene.add(kiosk);
  add(box(4.4, 2.5, 3), lam('#FFF4DC'), 0, 1.25, 0, kiosk);
  add(box(4.5, .5, 3.1), lam('#22B8A6'), 0, .25, 0, kiosk);
  const awn = stripesTexture(own, '#FF6B4A', '#FFF4DC'); awn.repeat.set(1.5, 1);
  const aw = add(plane(5, 1.9), lam('#FFFFFF', { map: awn, side: DoubleSide }), 0, 2.75, 1.9, kiosk); aw.rotation.x = -1.15;
  add(box(4.8, .3, 3.4), lam('#FF6B4A'), 0, 2.65, 0, kiosk);
  add(plane(3.2, 1), mat(MeshBasicMaterial, { color: '#123F49' }), 0, 1.55, 1.51, kiosk);
  longShadow(-13.6, -21.5, 6, 5);
  const gUmb = own(new ConeGeometry(1.5, .7, 10, 1, true)), gUmbPole = own(new CylinderGeometry(.035, .035, 2.3, 5));
  const umbTex = [stripesTexture(own, '#FF6B4A', '#FFF4DC', 10), stripesTexture(own, '#FFD23F', '#FFF4DC', 10), stripesTexture(own, '#22B8A6', '#FFF4DC', 10)];
  const umbMat = umbTex.map(t => lam('#FFFFFF', { map: t, side: DoubleSide }));
  [[13.2, -20.5, 0], [16.6, -22.6, 1], [10.6, -23.4, 2], [-18.4, -17.5, 1], [15, -17.2, 2], [-22, SHORE + 8, 0], [24, -24, 0]].forEach(([x, z, k]) => {
    add(gUmbPole, mPost, x, 1.15, z); add(gUmb, umbMat[k], x, 2.5, z).rotation.z = .08;
    add(own(new CylinderGeometry(.5, .5, .06, 10)), mWood, x + .7, .72, z + .3); add(gUmbPole, mDark, x + .7, .36, z + .3).scale.y = .3;
    longShadow(x, z, 3.4, 2.6);
  });
  // bandierine tra i pali, sopra i lati del campo
  const flagPts = [], wire = [], FLAGS = ['#FF6B4A', '#FFD23F', '#22B8A6', '#FFF4DC', '#2F6FB2'];
  const gFlag = own(new BufferGeometry());
  { const v = new Float32Array([-.16, 0, 0, .16, 0, 0, 0, -.36, 0]); gFlag.setAttribute('position', new Float32BufferAttribute(v, 3)); gFlag.computeVertexNormals(); }
  const garland = (a, b, sag) => {
    const n = Math.max(6, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2])/.75)); let prev = null;
    for (let i = 0; i <= n; i++){
      const k = i/n, p = [a[0] + (b[0] - a[0])*k, a[1] + (b[1] - a[1])*k - sag*4*k*(1 - k), a[2] + (b[2] - a[2])*k];
      if (prev) wire.push(...prev, ...p);
      if (i > 0 && i < n) flagPts.push([...p, Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI/2]);
      prev = p;
    }
  };
  const gMast = own(new CylinderGeometry(.05, .07, 1, 6));
  const mast = (x, z, h) => { const p = add(gMast, mPost, x, h/2, z); p.scale.y = h; add(own(new SphereGeometry(.11, 8, 6)), mat(MeshBasicMaterial, { color: '#FFF1B8' }), x, h + .08, z); return [x, h - .1, z]; };
  const MH = 5.2, mx = APRON.halfW + .9;
  const masts = [[-mx, farZ - .4], [mx, farZ - .4], [-mx, 2.2], [mx, 2.2]].map(([x, z]) => mast(x, z, MH));
  garland(masts[0], masts[1], 1.0); garland(masts[0], masts[2], 1.2); garland(masts[1], masts[3], 1.2);
  garland(masts[0], [PALMS[0][0], 6.2, PALMS[0][1]], .8); garland(masts[1], [PALMS[1][0], 6.6, PALMS[1][1]], .8);
  const gWire = own(new BufferGeometry()); gWire.setAttribute('position', new Float32BufferAttribute(wire, 3));
  scene.add(new LineSegments(gWire, mat(LineBasicMaterial, { color: '#4A3B33' })));
  const flags = own(new InstancedMesh(gFlag, mat(MeshBasicMaterial, { side: DoubleSide }), flagPts.length));
  flagPts.forEach((p, i) => { dummy.position.set(p[0], p[1], p[2]); dummy.rotation.set(0, p[3], 0); dummy.scale.setScalar(1.15); dummy.updateMatrix(); flags.setMatrixAt(i, dummy.matrix); flags.setColorAt(i, tint.set(FLAGS[i % FLAGS.length])); });
  flags.frustumCulled = false; scene.add(flags);
  // sedia dell'arbitro e borse a bordo campo: piccoli dettagli
  const chair = new Group(); chair.position.set(COURT.halfW + 1.5, 0, 0); scene.add(chair);
  for (const [x, z] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) add(box(.05, 1.5, .05), mPost, x, .75, z, chair);
  add(box(.7, .06, .7), mWood, 0, 1.5, 0, chair); add(box(.06, .6, .7), mWood, .32, 1.8, 0, chair);
  add(own(new ConeGeometry(.75, .3, 8, 1, true)), umbMat[1], 0, 2.9, 0, chair); add(gUmbPole, mPost, .3, 2.1, .3, chair).scale.y = .7;
  const bag = add(box(.7, .3, .35), lam('#FF6B4A'), -COURT.halfW - 1.6, .15, 1.2); bag.rotation.y = .5;
  add(own(new CylinderGeometry(.13, .13, .5, 8)), lam('#FFD23F'), -COURT.halfW - 1.5, .25, 1.9);

  // ---------- palla, ombra, scia, segno del rimbalzo ----------
  const R = COURT.ballR;
  const ball = add(own(new SphereGeometry(R, 16, 12)), mat(MeshLambertMaterial, { color: LOOK.ball, emissive: '#8E8A00', emissiveIntensity: .55, fog: false }), 0, 1, 0);
  ball.add(new Mesh(own(new SphereGeometry(R*1.2, 14, 10)), mat(MeshBasicMaterial, { color: '#1B2A12', side: BackSide, fog: false })));
  const mBallShadow = mShade({ opacity: .5 });
  const shadow = add(gBlob, mBallShadow, 0, .013, 0); shadow.renderOrder = 2;
  const mineShadow = add(gBlob, mShade({ opacity: .32 }), 0, .013, 0), theirsShadow = add(gBlob, mShade({ opacity: .32 }), 0, .013, 0);
  const gTrail = own(new SphereGeometry(R*.8, 8, 6));
  const TRAIL = 7, trail = Array.from({ length: TRAIL }, (_, i) => add(gTrail, mat(MeshBasicMaterial, { color: '#F6F36A', transparent: true, opacity: .5*(1 - i/TRAIL), depthWrite: false, fog: false }), 0, -5, 0));
  const hist = [];
  // segno piccolo dove rimbalzerà la palla in arrivo, e dove ha appena rimbalzato
  const gMark = own(new RingGeometry(.13, .18, 28)); gMark.rotateX(-Math.PI/2);
  const mMark = mat(MeshBasicMaterial, { color: '#FFFFFF', transparent: true, opacity: .7, depthWrite: false, ...off(5) });
  const mark = add(gMark, mMark, 0, .014, 0);
  const gDot = own(new CircleGeometry(.11, 20)); gDot.rotateX(-Math.PI/2);
  const mDot = mat(MeshBasicMaterial, { color: '#FFFFFF', transparent: true, opacity: 0, depthWrite: false, ...off(5) });
  const dot = add(gDot, mDot, 0, .015, 0);
  let dotT = 9;

  // ---------- racchette: solo loro, sospese (niente corpo) ----------
  const gFace = own(new ExtrudeGeometry(paddleShape(.2, .27, .04), { depth: .016, bevelEnabled: false, curveSegments: 6 })); gFace.translate(0, .135, -.008);
  const gRim = own(new ExtrudeGeometry(paddleShape(.214, .284, .046), { depth: .012, bevelEnabled: false, curveSegments: 6 })); gRim.translate(0, .135, -.006);
  const gGrip = own(new CylinderGeometry(.017, .019, .13, 8)); gGrip.translate(0, -.062, 0);
  const gCap = own(new CylinderGeometry(.023, .023, .02, 8)); gCap.translate(0, -.135, 0);
  const gStripe = plane(.2, .035);
  function paddle(color, stripe){
    const g = new Group(), turn = new Group();
    turn.add(new Mesh(gRim, lam('#16282E'))); turn.add(new Mesh(gFace, lam(color)));
    turn.add(new Mesh(gGrip, lam('#FFF4DC'))); turn.add(new Mesh(gCap, lam('#16282E')));
    const mS = mat(MeshBasicMaterial, { color: stripe, side: DoubleSide });
    for (const z of [-.0085, .0085]) add(gStripe, mS, 0, .2, z, turn);
    for (const z of [-.0085, .0085]) add(own(new CircleGeometry(.03, 14)), mS, 0, .1, z, turn);
    g.add(turn); scene.add(g);
    return { g, turn };
  }
  const mine = paddle(LOOK.mine, LOOK.cream); mine.g.scale.setScalar(1.35);
  const theirs = paddle(LOOK.theirs, LOOK.cream); theirs.g.scale.setScalar(2.3);
  // macchina lanciapalle per l'allenamento
  const machine = new Group();
  add(box(.7, .6, .6), lam('#FFF4DC'), 0, .55, 0, machine); add(box(.74, .08, .64), lam(LOOK.mine), 0, .88, 0, machine);
  const tube = add(own(new CylinderGeometry(.07, .09, .45, 12)), lam('#123F49'), 0, .95, .3, machine); tube.rotation.x = Math.PI/2.5;
  for (const x of [-.3, .3]) add(own(new CylinderGeometry(.14, .14, .08, 12)), mDark, x, .14, 0, machine).rotation.z = Math.PI/2;
  add(box(.5, .22, .5), mDark, 0, .2, 0, machine);
  machine.position.set(0, 0, -(COURT.halfL - .9)); machine.scale.setScalar(1.3); scene.add(machine);

  let lastT = null, first = true, wide = true, tSec = 0;
  const camPos = new Vector3(0, 2.2, 11), camLook = new Vector3(0, 1, 0), wantPos = new Vector3(), wantLook = new Vector3();
  const pMine = new Vector3(0, .8, 7), pTheirs = new Vector3(0, .9, -7), want = new Vector3();
  let leanK = 1, camX = 0, camZ = 7;

  function resize(w, h){
    if (!(w > 0 && h > 0)) return;
    renderer.setSize(w, h, false);
    camera.aspect = w/h; wide = w/h >= 1.25;
    camera.fov = wide ? 50 : 66;
    camera.updateProjectionMatrix();
  }
  const placeShadow = (m, x, y, z, size) => {
    const h = Math.max(0, y);
    m.position.set(x + Math.sin(SUN_DIR)*h*.55, .013, z + Math.cos(SUN_DIR)*h*.55);
    const s = size*(1 + Math.min(3, h)*.25); m.scale.set(s, 1, s*1.25);
    return h;
  };
  const swingK = sw => (sw != null && sw >= 0 && sw < .26 ? Math.sin(sw/.26*Math.PI) : 0);

  /**
   * view: {
   *   mode: 'beauty' | 'play', training,
   *   ball: {x, y, z} | null   (coordinate del gioco),
   *   mine, theirs: { x, y, z, swing (secondi dall'ultimo colpo), lean (+1: la racchetta pende a destra, −1 a sinistra), slow },
   *   mark: {x, y} | null      dove rimbalzerà la palla in arrivo (segno piccolo sul campo),
   *   paddle: { roll, pitch }  inclinazione viva del telefono (radianti), facoltativa,
   *   cheer: 0…1               applauso del pubblico
   * }
   */
  function render(tMs, view){
    const dt = lastT == null ? 0 : Math.min(.1, (tMs - lastT)/1000); lastT = tMs; tSec += dt;
    const play = view.mode === 'play';
    // palla: disegnata più grande quando è lontana, per leggerla da tre metri
    const b = view.ball;
    ball.visible = shadow.visible = !!b;
    if (b){
      const dist = Math.hypot(b.x - camera.position.x, -b.y - camera.position.z), s = clamp(1.25 + dist*.075, 1.3, 2.7);
      ball.scale.setScalar(s);
      ball.position.set(b.x, b.z + R*(s - 1), -b.y);
      const h = placeShadow(shadow, b.x, b.z, -b.y, R*2.6*s);
      mBallShadow.opacity = Math.max(.16, .55 - h*.12);
      hist.unshift([b.x, b.z + R*(s - 1), -b.y, s]); if (hist.length > TRAIL + 1) hist.length = TRAIL + 1;
    } else hist.length = 0;
    for (let i = 0; i < TRAIL; i++){
      const p = hist[i + 1], t = trail[i];
      t.visible = !!p && !!b && !reducedMotion;
      if (t.visible){ t.position.set(p[0], p[1], p[2]); t.scale.setScalar(p[3]*.85*(1 - i/(TRAIL + 1))); }
    }
    // la nostra racchetta
    const kP = first ? 1 : 1 - Math.exp(-dt*13);
    const m = view.mine || { x: 0, y: -COURT.halfL, z: .8 };
    want.set(m.x, m.z, -m.y); pMine.lerp(want, kP);
    const lean = m.lean < 0 ? -1 : 1;
    leanK += (lean - leanK)*(first || reducedMotion ? 1 : 1 - Math.exp(-dt*12));
    const sw = swingK(m.swing);
    const tl = view.paddle || null, roll = clamp(Number(tl?.roll) || 0, -.9, .9), pitch = clamp(Number(tl?.pitch) || 0, -.7, .7);
    mine.g.visible = mineShadow.visible = play;
    if (play){
      // la palla si colpisce con il centro del piatto: la mano sta più in basso e più verso il corpo
      const low = clamp(1 - pMine.y/1.1, 0, 1), ang = leanK*(.55 + low*.75);
      mine.g.rotation.set(-.12 - sw*.7 - pitch*.5 + (m.under ? .5 - sw*.9 : 0), 0, -ang + leanK*sw*.4 - roll*.5);
      mine.g.position.set(pMine.x - Math.sin(ang)*.2 - leanK*sw*.1, Math.max(.2, pMine.y - Math.cos(ang)*.2 + sw*.06), pMine.z + .16 - sw*.36);
      placeShadow(mineShadow, pMine.x, pMine.y, pMine.z, .5);
    }
    // racchetta dell'avversario (o macchina in allenamento)
    const th = view.theirs || { x: 0, y: COURT.halfL, z: .9 };
    want.set(th.x, th.z, -th.y); pTheirs.lerp(want, first ? 1 : 1 - Math.exp(-dt*(th.slow ? 3.5 : 9)));
    const sw2 = swingK(th.swing), rival = play && !view.training;
    theirs.g.visible = theirsShadow.visible = rival; machine.visible = play && !!view.training;
    if (rival){
      const l2 = th.lean < 0 ? -1 : 1, low = clamp(1 - pTheirs.y/1.1, 0, 1), ang = l2*(.5 + low*.6);
      theirs.g.rotation.set(.12 + sw2*.7, 0, -ang + l2*sw2*.4);
      theirs.g.position.set(pTheirs.x - Math.sin(ang)*.3, Math.max(.3, pTheirs.y - Math.cos(ang)*.3 + .1), pTheirs.z - .1 + sw2*.4);
      placeShadow(theirsShadow, pTheirs.x, pTheirs.y, pTheirs.z, .8);
    }
    // segno del rimbalzo: un anellino dove cadrà la palla, un puntino che svanisce dove è caduta
    mark.visible = play && !!view.mark;
    if (mark.visible){ mark.position.set(view.mark.x, .014, -view.mark.y); mMark.opacity = .55 + .2*Math.sin(tSec*9); }
    dotT += dt; dot.visible = play && dotT < .7;
    if (dot.visible) mDot.opacity = .75*(1 - dotT/.7);

    // pubblico: un dondolio leggero, un salto quando c'è un punto
    const wantCheer = clamp(Number(view.cheer) || 0, 0, 1); if (wantCheer > cheer) cheer = wantCheer;
    if (!reducedMotion){
      for (let i = 0; i < N; i++){
        const live = bob[i*3 + 2]; if (!live) continue;
        const ph = bob[i*3 + 1];
        crowdM[i*16 + 13] = bob[i*3] + Math.sin(tSec*(1.3 + live) + ph)*.012 + cheer*live*Math.abs(Math.sin(tSec*(7.5 + live*3) + ph))*.2;
      }
      bodies.instanceMatrix.needsUpdate = true;
    }
    cheer = Math.max(0, cheer - dt/1.5);

    // camera: in partita bassa dietro la nostra racchetta, la segue piano; nei menu guarda il campo e il mare di lato
    if (play){
      const k = first || reducedMotion ? 1 : 1 - Math.exp(-dt*2.6);
      camX += (clamp(pMine.x, -3.4, 3.4)*.5 + (b ? clamp(b.x, -3, 3)*.1 : 0) - camX)*k;
      camZ += (clamp(pMine.z, 2.2, 9.6) - camZ)*k;
      if (wide){ wantPos.set(camX, 2.0 + (camZ - 2)*.035, camZ + 4.1); wantLook.set(camX*.45, .7, camZ - 8); }
      else { wantPos.set(camX, 3.2, camZ + 6.2); wantLook.set(camX*.45, .8, camZ - 9); }
    } else {
      const a = reducedMotion ? 0 : Math.sin(tMs/13000);
      wantPos.set(7.6 + a*1.3, 2.7, 13.2 - a*.6); wantLook.set(-2.2, 1.5, -8);
      if (!wide){ wantPos.set(4, 4.4, 19); wantLook.set(0, 1.2, -6); }
    }
    const k = first || reducedMotion ? 1 : 1 - Math.exp(-dt*(play ? 5 : 2));
    camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
    first = false;
    renderer.render(scene, camera);
  }

  return {
    resize, render,
    /** stacco netto alla prossima immagine (cambio di schermata) */
    cut(){ first = true; hist.length = 0; dotT = 9; },
    /** la palla ha toccato terra qui (coordinate del gioco): un puntino che svanisce */
    bounce(x, y){ if (reducedMotion) return; dot.position.set(x, .015, -y); dotT = 0; },
    /** applauso del pubblico, da 0 a 1 */
    cheer(k = 1){ cheer = Math.max(cheer, clamp(Number(k) || 0, 0, 1)); },
    renderer,
  };
}
