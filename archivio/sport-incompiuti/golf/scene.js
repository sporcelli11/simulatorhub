// Golf · scena 3D (three.js). «Colle dei Cipressi»: una mattina limpida in collina, tutta disegnata in codice. Il prato
// di gioco è un'unica immagine dipinta qui (prato corto a strisce, green, sabbia, acqua, ombre degli alberi) stesa sul
// terreno; fuori dai limiti il terreno sale in colline. Cipressi, pini a ombrello e alberi tondi in InstancedMesh, il
// laghetto che luccica, la club house con il tetto di coppi, qualche spettatore vicino al green, la bandiera che si
// muove nel vento. Nessun file esterno, nessuna mappa di ombre (ombre dipinte o a macchia), densità di pixel ≤ 2.
// Coordinate del gioco (x destra, y avanti, z alto) → three (x, z, −y). Tutto ciò che occupa la scheda grafica passa
// da scope.own / scope.defer; ciò che appartiene a una buca viene rilasciato al cambio di buca.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight, Mesh, Group, InstancedMesh, Sprite,
  BufferGeometry, BufferAttribute, Float32BufferAttribute, PlaneGeometry, BoxGeometry, CircleGeometry, SphereGeometry, CylinderGeometry,
  ConeGeometry, LatheGeometry, IcosahedronGeometry, CapsuleGeometry,
  MeshLambertMaterial, MeshPhongMaterial, MeshBasicMaterial, SpriteMaterial, LineBasicMaterial, Line,
  CanvasTexture, SRGBColorSpace, Vector2, Vector3, Quaternion, Object3D, BackSide, DoubleSide, AdditiveBlending, DynamicDrawUsage,
} from 'three';
import { inEllipse, nearPath, surfaceAt, TEE_R } from './sim/course.js';
import { createRng } from '../../shared/rng.js';

export const LOOK = Object.freeze({
  skyTop: '#4F9BE0', skyMid: '#A9D4F2', horizon: '#FFE9BF', haze: '#E4E7CF',
  rough: '#5E9642', roughDark: '#4E8438', roughLight: '#74A84C', hill: '#86B257', hillFar: '#9DBE8B',
  fairA: '#84C85A', fairB: '#77BC50', cut: '#6AAA48', fringe: '#8ACB5C', greenA: '#9ADB66', greenB: '#8ED35E',
  sand: '#F3E4B4', sandShade: '#D9C48A', lip: '#4C7C36', water: '#3C8DCB', waterDeep: '#2C6FAE', shore: '#6F8C4C',
  cypress: '#2F5E3C', pine: '#3E7C40', round: '#5F9C46', olive: '#86A56E', trunk: '#6B4A32',
  wall: '#F6E8C9', roof: '#C8643C', flag: '#E8452E', cream: '#FFF6DF',
});
const DISPLAY = '"Big Shoulders Variable", "Arial Narrow", sans-serif';
const SUN = new Vector3(.78, .58, -.24).normalize();          // da destra, un po' davanti: luce del mattino
const BALL_R = .052;                                           // più grande del vero: si deve vedere dal divano
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smooth = (a, b, v) => { const k = clamp((v - a)/(b - a), 0, 1); return k*k*(3 - 2*k); };
const lerp = (a, b, k) => a + (b - a)*k;

function makeNoise(seed){
  const hash = (i, j) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0)/4294967296; };
  return (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx*fx*(3 - 2*fx), sy = fy*fy*(3 - 2*fy);
    return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), sx), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), sx), sy);
  };
}

/** distanza (m) fuori dai limiti della buca: 0 dentro */
function outside(h, x, y){ const b = h.bounds; return Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1)); }

export function createScene({ canvas, scope, reducedMotion = false }){
  const own = o => scope.own(o);
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  scope.defer(() => { renderer.dispose(); renderer.forceContextLoss(); });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 1);

  const scene = new Scene();
  scene.background = new Color(LOOK.horizon);
  scene.fog = new Fog(LOOK.haze, 160, 1150);
  const camera = new PerspectiveCamera(40, 16/9, .3, 3200);
  scene.add(new HemisphereLight('#FFFFFF', '#8FA867', 2.25));
  const sun = new DirectionalLight('#FFE7BE', 2.3); sun.position.copy(SUN).multiplyScalar(100); scene.add(sun);

  // ---------- cielo, sole, nuvole, monti: restano per tutte le buche ----------
  {
    const g = own(new SphereGeometry(2600, 28, 14)), pos = g.attributes.position, col = new Float32Array(pos.count*3);
    const top = new Color(LOOK.skyTop), mid = new Color(LOOK.skyMid), hor = new Color(LOOK.horizon), c = new Color();
    for (let i = 0; i < pos.count; i++){
      const k = clamp(pos.getY(i)/2600, -.1, 1);
      if (k < .16) c.copy(hor).lerp(mid, smooth(0, .16, k)); else c.copy(mid).lerp(top, smooth(.16, .75, k));
      c.toArray(col, i*3);
    }
    g.setAttribute('color', new BufferAttribute(col, 3));
    const m = new Mesh(g, own(new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false })));
    m.renderOrder = -10; scene.add(m);
  }
  {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,252,236,1)'); gr.addColorStop(.1, 'rgba(255,246,206,1)'); gr.addColorStop(.16, 'rgba(255,232,170,.55)'); gr.addColorStop(.45, 'rgba(255,226,160,.16)'); gr.addColorStop(1, 'rgba(255,226,160,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = own(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace;
    const s = new Sprite(own(new SpriteMaterial({ map: t, fog: false, depthWrite: false, blending: AdditiveBlending })));
    s.position.copy(SUN).multiplyScalar(2300); s.scale.setScalar(900); s.renderOrder = -9; scene.add(s);
  }
  const clouds = new Group(); scene.add(clouds);
  {
    const rng = createRng(77), g = own(new IcosahedronGeometry(1, 1));
    const m = own(new MeshLambertMaterial({ color: '#FFFFFF', emissive: '#C9D3E2', emissiveIntensity: .55, fog: false, flatShading: true }));
    const puffs = new InstancedMesh(g, m, 60), o = new Object3D();
    let n = 0;
    for (let k = 0; k < 11; k++){
      const a = rng.range(0, Math.PI*2), r = rng.range(700, 1700), cx = Math.cos(a)*r, cz = Math.sin(a)*r, cy = rng.range(240, 430), s = rng.range(38, 80);
      for (let j = 0; j < 5 && n < 60; j++){
        o.position.set(cx + (j - 2)*s*.8 + rng.range(-10, 10), cy + rng.range(-6, 10)*(j === 2 ? 2 : 1), cz + rng.range(-s*.3, s*.3));
        const w = s*rng.range(.7, 1.15)*(1 - Math.abs(j - 2)*.16);
        o.scale.set(w*1.25, w*.5, w*.9); o.rotation.set(0, rng.range(0, 3), 0); o.updateMatrix(); puffs.setMatrixAt(n++, o.matrix);
      }
    }
    puffs.count = n; puffs.frustumCulled = false; clouds.add(puffs); scope.defer(() => puffs.dispose());
  }
  for (const [radius, base, amp, colTop, colBot, seed] of [[2100, 150, 230, '#9FB9D2', '#D5DFD6', 5], [1500, 70, 150, '#86AC9A', '#C9D8B8', 9]]){
    const N = 96, noise = makeNoise(seed), p = [], col = [], idx = [], cT = new Color(colTop), cB = new Color(colBot);
    for (let i = 0; i <= N; i++){
      const a = i/N*Math.PI*2, k = i % N, hgt = base + amp*(.55*noise(k*.11, 1) + .3*noise(k*.31, 7) + .15*noise(k*.9, 3));
      p.push(Math.cos(a)*radius, -30, Math.sin(a)*radius, Math.cos(a)*radius, hgt, Math.sin(a)*radius);
      col.push(cB.r, cB.g, cB.b, cT.r, cT.g, cT.b);
      if (i < N) idx.push(i*2, i*2 + 1, i*2 + 2, i*2 + 1, i*2 + 3, i*2 + 2);
    }
    const g = own(new BufferGeometry()); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new Mesh(g, own(new MeshBasicMaterial({ vertexColors: true, fog: false, side: DoubleSide })));
    m.renderOrder = -8; scene.add(m);
  }

  // ---------- oggetti che seguono il gioco: palla, ombra, scia, bastone, linea di mira ----------
  const ball = new Mesh(own(new SphereGeometry(BALL_R, 18, 14)), own(new MeshLambertMaterial({ color: '#FFFFFF', emissive: '#8A8A80', emissiveIntensity: .5 })));
  scene.add(ball);
  const mBlob = own(new MeshBasicMaterial({ color: '#12240F', transparent: true, opacity: .38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const ballShadow = new Mesh(own(new CircleGeometry(.075, 16)), mBlob); ballShadow.rotation.x = -Math.PI/2; ballShadow.renderOrder = 3; scene.add(ballShadow);

  const TRAIL = 160, trailPos = new Float32Array(TRAIL*3), trailCol = new Float32Array(TRAIL*3);
  const trailGeo = own(new BufferGeometry());
  trailGeo.setAttribute('position', new BufferAttribute(trailPos, 3).setUsage(DynamicDrawUsage));
  trailGeo.setAttribute('color', new BufferAttribute(trailCol, 3).setUsage(DynamicDrawUsage));
  const trail = new Line(trailGeo, own(new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false, blending: AdditiveBlending, fog: false })));
  trail.frustumCulled = false; trail.visible = false; scene.add(trail);
  let trailN = 0, trailLast = null;

  // linea di mira: un nastro sottile a terra, che si allarga piano con la distanza per restare un filo sullo schermo
  const LINE_N = 28, linePos = new Float32Array((LINE_N + 1)*2*3), lineCol = new Float32Array((LINE_N + 1)*2*4);
  const lineGeo = own(new BufferGeometry());
  lineGeo.setAttribute('position', new BufferAttribute(linePos, 3).setUsage(DynamicDrawUsage));
  lineGeo.setAttribute('color', new BufferAttribute(lineCol, 4).setUsage(DynamicDrawUsage));
  { const idx = []; for (let i = 0; i < LINE_N; i++){ const a = i*2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } lineGeo.setIndex(idx); }
  const aimLine = new Mesh(lineGeo, own(new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })));
  aimLine.frustumCulled = false; aimLine.renderOrder = 4; scene.add(aimLine);
  let lineKey = '';
  function layLine(len, ready){
    const key = `${len.toFixed(1)}|${ready ? 1 : 0}`;
    if (key === lineKey) return; lineKey = key;
    const start = .55;
    for (let i = 0; i <= LINE_N; i++){
      const u = i/LINE_N, d = start + (len - start)*u*u*.999 + (len - start)*u*.001, w = .011 + d*.0024;
      linePos.set([-w, .03, -d, w, .03, -d], i*6);
      const a = Math.min(1, u*9)*(1 - smooth(.72, 1, u))*(ready ? .95 : .62);
      const c = ready ? [1, .93, .55] : [1, 1, .96];
      lineCol.set([...c, a, ...c, a], i*8);
    }
    lineGeo.attributes.position.needsUpdate = true; lineGeo.attributes.color.needsUpdate = true;
  }

  // bastone sospeso: solo il bastone, nessun giocatore. Impugnatura in alto a sinistra della palla, testa dietro la palla.
  const club = new Group(); scene.add(club);
  const CLUB_L = 1.02;
  {
    const steel = own(new MeshPhongMaterial({ color: '#D8DEE4', specular: '#FFFFFF', shininess: 70 }));
    const grip = own(new MeshLambertMaterial({ color: '#1F2A24' }));
    const shaft = new Mesh(own(new CylinderGeometry(.011, .008, CLUB_L - .25, 8)), steel); shaft.position.y = -(.25 + (CLUB_L - .25)/2); club.add(shaft);
    const gr = new Mesh(own(new CylinderGeometry(.017, .014, .27, 8)), grip); gr.position.y = -.125; club.add(gr);
  }
  const heads = {
    wood: new Mesh(own(new SphereGeometry(.062, 14, 10)), own(new MeshPhongMaterial({ color: '#23302B', specular: '#B8E8D0', shininess: 60 }))),
    iron: new Mesh(own(new BoxGeometry(.1, .058, .03)), own(new MeshPhongMaterial({ color: '#C9D0D6', specular: '#FFFFFF', shininess: 90 }))),
    putter: new Mesh(own(new BoxGeometry(.13, .03, .036)), own(new MeshPhongMaterial({ color: '#E6C25A', specular: '#FFF6D0', shininess: 80 }))),
  };
  heads.wood.scale.set(.85, .62, 1.05);
  for (const hd of Object.values(heads)){ hd.position.set(.03, -CLUB_L, 0); club.add(hd); }

  // ---------- la buca: terreno dipinto, alberi, acqua, club house, spettatori, bandiera ----------
  let hole = null, holeGroup = null, holeOwned = [], heightAt = () => 0;
  let flag = null, flagCloth = null, flagBase = null, crowd = null, waters = [];
  const hOwn = o => { holeOwned.push(o); return o; };
  function clearHole(){
    if (holeGroup) scene.remove(holeGroup);
    for (const o of holeOwned){ try { o.dispose?.(); } catch { /* */ } }
    holeOwned = []; holeGroup = null; flag = flagCloth = crowd = null; waters = [];
  }
  scope.defer(clearHole);

  function placeTrees(h, rng){
    const list = [], b = h.bounds;
    const clear = (x, y, margin) => {
      if (Math.hypot(x - h.tee.x, y - h.tee.y) < 15 + margin) return false;
      if (Math.abs(x - h.tee.x) < 9 && y < 34 && y > -30) return false;                       // niente davanti e dietro la partenza
      if (inEllipse(h.green, x, y, 11 + margin)) return false;
      for (const e of [...h.bunkers, ...h.water]) if (inEllipse(e, x, y, 5 + margin)) return false;
      if (h.fairway){ const n = nearPath(h.fairway, x, y); if (n.d < n.hw + 8 + margin) return false; }
      if (h.clubhouse && Math.hypot(x - h.clubhouse.x, y - h.clubhouse.y) < 22) return false;
      if (h.crowd && Math.hypot(x - h.crowd.x, y - h.crowd.y) < 9) return false;
      // la vista dal tee verso la bandiera resta aperta
      const L = Math.hypot(h.pin.x, h.pin.y), u = (x*h.pin.x + y*h.pin.y)/(L*L), dLine = Math.abs(x*h.pin.y - y*h.pin.x)/L;
      if (u > 0 && u < 1.05 && dLine < 11) return false;
      return true;
    };
    const add = (x, y, kind) => list.push({ x, y, kind, s: rng.range(.8, 1.3), rot: rng.range(0, 6.28), tone: rng.range(-.07, .07) });
    const kinds = ['cypress', 'cypress', 'pine', 'pine', 'round', 'round', 'olive'];
    // dentro i limiti: radi, ai lati del gioco
    for (let i = 0, n = 0; i < 900 && n < (h.range ? 36 : 64); i++){
      const x = rng.range(b.x0 + 2, b.x1 - 2), y = rng.range(b.y0 + 2, b.y1 - 2);
      if (surfaceAt(h, x, y) !== 'rough' || !clear(x, y, 0)) continue;
      add(x, y, rng.pick(kinds)); n++;
    }
    // fuori dai limiti: boschetti sulle colline, più fitti vicino
    for (let i = 0, n = 0; i < 2600 && n < 300; i++){
      const x = rng.range(b.x0 - 230, b.x1 + 230), y = rng.range(b.y0 - 140, b.y1 + 330), d = outside(h, x, y);
      if (d <= 1 || rng.next() > 1.05 - d/250 || !clear(x, y, 0)) continue;
      add(x, y, rng.pick(kinds)); n++;
    }
    // il viale: due file di cipressi lungo il prato corto
    if (h.id === 'cipressi' || h.id === 'pratica'){
      const pts = h.fairway.pts;
      for (let i = 0; i < pts.length - 1; i++){
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), nx = (by - ay)/L, ny = -(bx - ax)/L;
        for (let s = 6; s < L; s += h.range ? 22 : 13) for (const side of [-1, 1]){
          const k = s/L, hw = Array.isArray(h.fairway.hw) ? lerp(h.fairway.hw[i], h.fairway.hw[i + 1], k) : h.fairway.hw;
          const x = ax + (bx - ax)*k + nx*side*(hw + 9.5), y = ay + (by - ay)*k + ny*side*(hw + 9.5);
          if (surfaceAt(h, x, y) === 'rough' && clear(x, y, -6)) list.push({ x, y, kind: 'cypress', s: rng.range(1.05, 1.3), rot: 0, tone: rng.range(-.04, .04) });
        }
      }
    }
    return list;
  }

  function people(h, rng){
    if (!h.crowd) return [];
    const out = [], c = h.crowd, shirts = ['#E8452E', '#F2B632', '#FFFFFF', '#3C6FD0', '#F28FB0', '#2E8B6A', '#FF9A4A', '#7E57C2', '#F6E8C9'], skins = ['#F2C9A0', '#D9A273', '#8E5B3A', '#F6D7B8'];
    // due file lungo il bordo del green, rivolte alla bandiera
    let ox = c.x - h.green.x, oy = c.y - h.green.y; const l = Math.hypot(ox, oy) || 1; ox /= l; oy /= l;
    for (let i = 0; i < 16; i++){
      const row = i < 9 ? 0 : 1, k = row ? (i - 9)/6 - .5 : i/8 - .5;
      const along = k*(row ? 9 : 12) + rng.range(-.25, .25), back = row*1.3 + rng.range(-.2, .2);
      const x = c.x - oy*along + ox*back, y = c.y + ox*along + oy*back;
      if (surfaceAt(h, x, y) !== 'rough') continue;
      out.push({ x, y, hgt: rng.range(.86, 1.08), shirt: rng.pick(shirts), skin: rng.pick(skins), ph: rng.range(0, 6.28) });
    }
    return out;
  }

  function paintGround(h, trees, folk){
    const b = h.bounds, W = b.x1 - b.x0, L = b.y1 - b.y0, ppm = Math.min(12, 3072/L);
    const c = document.createElement('canvas'); c.width = Math.round(W*ppm); c.height = Math.round(L*ppm);
    const g = c.getContext('2d'), rng = createRng(h.seed*7 + 1), noise = makeNoise(h.seed);
    const X = x => (x - b.x0)*ppm, Y = y => (b.y1 - y)*ppm, S = m => m*ppm;
    const ell = (e, grow = 0) => { g.beginPath(); g.ellipse(X(e.x), Y(e.y), S(e.rx + grow), S(e.ry + grow), -(e.rot || 0), 0, Math.PI*2); };   // la y dell'immagine è capovolta: la rotazione cambia verso
    g.fillStyle = LOOK.rough; g.fillRect(0, 0, c.width, c.height);
    // erba alta: chiazze chiare e scure, poi fili d'erba
    for (let i = 0; i < W*L/26; i++){
      const x = rng.range(b.x0, b.x1), y = rng.range(b.y0, b.y1), n = noise(x/23, y/23);
      g.fillStyle = n > .5 ? `rgba(126,176,84,${(.05 + rng.next()*.09).toFixed(3)})` : `rgba(58,104,44,${(.05 + rng.next()*.1).toFixed(3)})`;
      g.beginPath(); g.ellipse(X(x), Y(y), S(rng.range(1.5, 6)), S(rng.range(1, 3.5)), rng.range(0, 3), 0, Math.PI*2); g.fill();
    }
    for (let i = 0; i < W*L/3; i++){
      g.fillStyle = rng.next() < .5 ? 'rgba(150,196,96,.16)' : 'rgba(44,88,36,.14)';
      g.fillRect(X(rng.range(b.x0, b.x1)), Y(rng.range(b.y0, b.y1)), Math.max(1, S(.08)), Math.max(1.5, S(.3)));
    }
    // prato corto: striscia attorno alla spezzata, con un primo taglio più scuro attorno e le strisce del tosaerba
    if (h.fairway){
      const m = document.createElement('canvas'); m.width = c.width; m.height = c.height;
      const mg = m.getContext('2d'), pts = h.fairway.pts, hwOf = (i, k) => (Array.isArray(h.fairway.hw) ? lerp(h.fairway.hw[i], h.fairway.hw[i + 1], k) : h.fairway.hw);
      const stamp = (grow, fill) => {
        mg.fillStyle = fill;
        for (let i = 0; i < pts.length - 1; i++){
          const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay)/.6);
          for (let s = 0; s <= n; s++){ const k = s/n; mg.beginPath(); mg.arc(X(lerp(ax, bx, k)), Y(lerp(ay, by, k)), S(hwOf(i, k) + grow), 0, Math.PI*2); mg.fill(); }
        }
      };
      stamp(1.6, LOOK.cut);
      g.drawImage(m, 0, 0);
      mg.clearRect(0, 0, m.width, m.height);
      stamp(0, LOOK.fairA);
      mg.globalCompositeOperation = 'source-atop';
      mg.fillStyle = LOOK.fairB;
      const band = h.range ? 10 : 7;
      for (let y = Math.floor(b.y0/band)*band; y < b.y1; y += band*2) mg.fillRect(0, Y(y + band), m.width, S(band));
      for (let i = 0; i < W*L/14; i++){ mg.fillStyle = rng.next() < .5 ? 'rgba(170,220,120,.1)' : 'rgba(60,120,50,.08)'; mg.fillRect(X(rng.range(b.x0, b.x1)), Y(rng.range(b.y0, b.y1)), S(.5), S(.9)); }
      mg.globalCompositeOperation = 'source-over';
      g.drawImage(m, 0, 0);
      m.width = m.height = 1;
    }
    // partenza
    g.fillStyle = LOOK.fringe; g.beginPath(); g.arc(X(h.tee.x), Y(h.tee.y), S(TEE_R), 0, Math.PI*2); g.fill();
    g.strokeStyle = 'rgba(60,110,48,.5)'; g.lineWidth = Math.max(1, S(.12)); g.stroke();
    // acqua: riva, poi acqua con il fondo più scuro al centro
    for (const w of h.water){
      g.fillStyle = LOOK.shore; ell(w, 1.3); g.fill();
      g.fillStyle = '#A9B77A'; ell(w, .5); g.fill();
      const gr = g.createRadialGradient(X(w.x), Y(w.y), 0, X(w.x), Y(w.y), S(Math.max(w.rx, w.ry)));
      gr.addColorStop(0, LOOK.waterDeep); gr.addColorStop(.75, LOOK.water); gr.addColorStop(1, '#6FB4DC');
      g.fillStyle = gr; ell(w); g.fill();
    }
    // green: bordo, poi il green con il disegno del taglio a rombi
    g.fillStyle = LOOK.fringe; ell(h.green, 1.9); g.fill();
    g.save(); ell(h.green); g.clip();
    g.fillStyle = LOOK.greenA; g.fillRect(0, 0, c.width, c.height);
    g.translate(X(h.green.x), Y(h.green.y)); g.rotate(.6);
    g.fillStyle = LOOK.greenB;
    const R = S(Math.max(h.green.rx, h.green.ry)) + 4, st = S(1.7);
    for (let x = -R; x < R; x += st*2) g.fillRect(x, -R, st, R*2);
    g.fillStyle = 'rgba(190,240,140,.2)';
    for (let y = -R; y < R; y += st*2) g.fillRect(-R, y, R*2, st);
    g.restore();
    // sabbia: labbro d'erba, sabbia con l'ombra dal lato del sole e le righe del rastrello
    for (const k of h.bunkers){
      g.fillStyle = LOOK.lip; ell(k, .9); g.fill();
      const gr = g.createRadialGradient(X(k.x - k.rx*.25), Y(k.y - k.ry*.1), S(Math.min(k.rx, k.ry)*.2), X(k.x), Y(k.y), S(Math.max(k.rx, k.ry)));
      gr.addColorStop(0, '#FBF0CC'); gr.addColorStop(.6, LOOK.sand); gr.addColorStop(1, LOOK.sandShade);
      g.fillStyle = gr; ell(k); g.fill();
      g.save(); ell(k); g.clip(); g.strokeStyle = 'rgba(190,165,105,.3)'; g.lineWidth = Math.max(1, S(.07));
      for (let o = -k.ry - k.rx; o < k.ry + k.rx; o += .55){ g.beginPath(); g.moveTo(X(k.x - k.rx - 2), Y(k.y + o)); g.lineTo(X(k.x + k.rx + 2), Y(k.y + o + 2)); g.stroke(); }
      g.restore();
    }
    // campo pratica: righe e archi delle distanze
    for (const d of h.marks || []){
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = S(.35); g.beginPath(); g.arc(X(h.tee.x), Y(h.tee.y), S(d), Math.PI*1.5 - .14, Math.PI*1.5 + .14); g.stroke();
    }
    // ombre dipinte (niente mappe di ombre): alberi, spettatori, asta della bandiera; cadono dal lato opposto al sole
    const sx = -SUN.x/SUN.y, sy = SUN.z/SUN.y;                    // spostamento a terra per metro di altezza (coordinate del gioco)
    const shade = (x, y, hgt, rx, ry, a = .26) => {
      const ox = sx*hgt*.5, oy = sy*hgt*.5;
      g.fillStyle = `rgba(22,48,24,${a})`; g.beginPath(); g.ellipse(X(x + ox), Y(y + oy), S(rx + Math.abs(ox)), S(ry + Math.abs(oy)*.5 + .1), 0, 0, Math.PI*2); g.fill();
    };
    for (const t of trees){
      if (outside(h, t.x, t.y) > 0) continue;
      if (t.kind === 'cypress') shade(t.x, t.y, 6.5*t.s, 1.1*t.s, 1.1*t.s);
      else if (t.kind === 'pine'){ shade(t.x + sx*5*t.s, t.y + sy*5*t.s, 2, 3.4*t.s, 2.6*t.s); shade(t.x, t.y, 5*t.s, .3, .3, .2); }
      else shade(t.x, t.y, 3*t.s, 2.3*t.s, 2*t.s);
    }
    for (const p of folk) shade(p.x, p.y, 1.5, .28, .22, .3);
    shade(h.pin.x, h.pin.y, 2.6, .05, .05, .3);
    // bordo: gli ultimi metri sfumano nel colore pieno dell'erba alta, che continua uguale sulle colline
    const m = S(5);
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, m, 0, 0, 0, m, c.height], [c.width, 0, c.width - m, 0, c.width - m, 0, m, c.height], [0, 0, 0, m, 0, 0, c.width, m], [0, c.height, 0, c.height - m, 0, c.height - m, c.width, m]]){
      const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, LOOK.rough); gr.addColorStop(.12, LOOK.rough); gr.addColorStop(1, 'rgba(94,150,66,0)');
      g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
    }
    const t = hOwn(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  }

  function signTexture(text){
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#16402A'; g.fillRect(0, 0, 256, 128); g.strokeStyle = LOOK.cream; g.lineWidth = 8; g.strokeRect(6, 6, 244, 116);
    g.fillStyle = LOOK.cream; g.font = `900 92px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 70);
    const t = hOwn(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace; return t;
  }

  function buildHole(h){
    clearHole();
    hole = h;
    const G = holeGroup = new Group(); scene.add(G);
    const rng = createRng(h.seed), noise = makeNoise(h.seed + 100), b = h.bounds;
    heightAt = (x, y) => {
      const d = outside(h, x, y);
      if (d <= 6) return 0;
      const k = smooth(6, 95, d), far = smooth(110, 330, d);
      const n = .58*noise(x/97, y/97) + .3*noise(x/43, y/43) + .12*noise(x/17, y/17);
      return k*(1.5 + 24*n) + far*(10 + 46*noise(x/170 + 9, y/170));
    };
    const trees = placeTrees(h, rng), folk = people(h, rng);
    const ground = paintGround(h, trees, folk);

    // terreno: una griglia; dentro i limiti è piano e prende l'immagine dipinta, fuori sale e prende il colore delle colline
    {
      const x0 = b.x0 - 320, x1 = b.x1 + 320, y0 = b.y0 - 240, y1 = b.y1 + 460, step = 6.5;
      const nx = Math.ceil((x1 - x0)/step), ny = Math.ceil((y1 - y0)/step), pos = new Float32Array((nx + 1)*(ny + 1)*3), uv = new Float32Array((nx + 1)*(ny + 1)*2), col = new Float32Array((nx + 1)*(ny + 1)*3);
      const base = new Color(LOOK.rough), hill = new Color(LOOK.hill), farC = new Color(LOOK.hillFar), dark = new Color(LOOK.roughDark), c = new Color();
      let i = 0;
      for (let iy = 0; iy <= ny; iy++) for (let ix = 0; ix <= nx; ix++, i++){
        const x = lerp(x0, x1, ix/nx), y = lerp(y0, y1, iy/ny), hh = heightAt(x, y), d = outside(h, x, y);
        pos.set([x, hh, -y], i*3);
        uv.set([(x - b.x0)/(b.x1 - b.x0), (y - b.y0)/(b.y1 - b.y0)], i*2);
        c.copy(base);
        if (d > 0){
          const n = noise(x/31 + 40, y/31);
          c.lerp(n > .5 ? hill : dark, smooth(2, 60, d)*Math.abs(n - .5)*1.5).lerp(hill, smooth(4, 30, hh)*.55).lerp(farC, smooth(160, 420, d)*.7);
        }
        col.set([c.r/base.r, c.g/base.g, c.b/base.b], i*3);            // tinta rispetto al colore del bordo dell'immagine
      }
      const idx = new Uint32Array(nx*ny*6);
      for (let iy = 0, k = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++){
        const a = iy*(nx + 1) + ix, bb = a + 1, cc = a + nx + 1, dd = cc + 1;
        idx.set([a, bb, cc, bb, dd, cc], k); k += 6;
      }
      const g = hOwn(new BufferGeometry());
      g.setAttribute('position', new BufferAttribute(pos, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2)); g.setAttribute('color', new BufferAttribute(col, 3));
      g.setIndex(new BufferAttribute(idx, 1)); g.computeVertexNormals();
      const m = hOwn(new MeshLambertMaterial({ map: ground, vertexColors: true }));
      // fili d'erba vicino alla camera: un disegno fine calcolato nello shader, che sfuma con la distanza
      m.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGolfWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGolfWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGolfWp;\nfloat golfHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }')
          .replace('#include <map_fragment>', `#include <map_fragment>
            { float gd = length(cameraPosition - vGolfWp);
              float gn = golfHash(floor(vGolfWp.xz * vec2(90.0, 26.0))) * .55 + golfHash(floor(vGolfWp.xz * vec2(31.0, 11.0) + 7.0)) * .45;
              diffuseColor.rgb *= 1.0 + (gn - .5) * .17 * (1.0 - smoothstep(3.0, 30.0, gd)); }`);
      };
      G.add(new Mesh(g, m));
    }

    // acqua che luccica sopra quella dipinta
    for (const w of h.water){
      const m = new Mesh(hOwn(new CircleGeometry(1, 48)), hOwn(new MeshPhongMaterial({ color: LOOK.water, specular: '#FFF4D2', shininess: 26, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })));
      m.rotation.x = -Math.PI/2; m.rotation.z = w.rot || 0; m.scale.set(w.rx - .15, w.ry - .15, 1); m.position.set(w.x, .02, -w.y); m.renderOrder = 2; G.add(m);
      waters.push(m);
    }

    // alberi
    {
      const o = new Object3D(), c = new Color();
      const by = k => trees.filter(t => (k === 'round' ? t.kind === 'round' || t.kind === 'olive' : t.kind === k));
      const inst = (geo, mat, list, place, tint) => {
        if (!list.length) return;
        const im = new InstancedMesh(hOwn(geo), hOwn(mat), list.length);
        list.forEach((t, i) => { place(t); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (tint){ tint(t); im.setColorAt(i, c); } });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.frustumCulled = false; G.add(im); hOwn(im);
      };
      const leaf = () => new MeshLambertMaterial({ color: '#FFFFFF', flatShading: true });
      const wood = () => new MeshLambertMaterial({ color: LOOK.trunk, flatShading: true });
      const tone = (hex, t) => { c.set(hex); c.offsetHSL(t.tone*.25, 0, t.tone); };
      const at = (t, y, sx, sy, sz) => { o.position.set(t.x, heightAt(t.x, t.y) + y*t.s, -t.y); o.scale.set(sx*t.s, sy*t.s, sz*t.s); o.rotation.set(0, t.rot, 0); };
      const prof = [[0, 0], [.62, .5], [.95, 2.2], [.86, 4.6], [.52, 7.2], [.16, 9.2], [0, 9.9]].map(([r, y]) => new Vector2(r, y));
      inst(new LatheGeometry(prof, 7), leaf(), by('cypress'), t => at(t, .5, 1, 1, 1), t => tone(LOOK.cypress, t));
      inst(new CylinderGeometry(.14, .2, .9, 5), wood(), by('cypress'), t => at(t, .3, 1, 1, 1));
      inst(new CylinderGeometry(.2, .34, 6.4, 6), wood(), by('pine'), t => at(t, 3.2, 1, 1, 1));
      inst(new IcosahedronGeometry(1, 1), leaf(), by('pine'), t => at(t, 7, 3.7, 1.35, 3.7), t => tone(LOOK.pine, t));
      inst(new CylinderGeometry(.16, .26, 2.6, 6), wood(), by('round'), t => at(t, 1.3, 1, 1, 1));
      inst(new IcosahedronGeometry(1, 1), leaf(), by('round'), t => at(t, 3.7, 2.5, 2.15, 2.5), t => tone(t.kind === 'olive' ? LOOK.olive : LOOK.round, t));
    }

    // club house: muri chiari, tetto di coppi a padiglione, portico, ombrelloni
    if (h.clubhouse){
      const ch = new Group(), k = h.clubhouse; ch.position.set(k.x, heightAt(k.x, k.y), -k.y); ch.rotation.y = k.rot; G.add(ch);
      const wall = hOwn(new MeshLambertMaterial({ color: LOOK.wall })), roof = hOwn(new MeshLambertMaterial({ color: LOOK.roof, flatShading: true })), dark = hOwn(new MeshLambertMaterial({ color: '#3B4A5C' })), woodM = hOwn(new MeshLambertMaterial({ color: '#8A5A3A' }));
      const box = (w, hh, d, x, y, z, m) => { const me = new Mesh(hOwn(new BoxGeometry(w, hh, d)), m); me.position.set(x, y, z); ch.add(me); return me; };
      const hip = (w, hh, d, x, y, z) => { const me = new Mesh(hOwn(new ConeGeometry(.7072, hh, 4)), roof); me.rotation.y = Math.PI/4; me.scale.set(w, 1, d); me.position.set(x, y + hh/2, z); ch.add(me); };
      box(16, 5.2, 9, 0, 2.6, 0, wall); hip(18, 3.4, 11, 0, 5.2, 0);
      box(8, 3.8, 7, -11, 1.9, 1, wall); hip(9.6, 2.6, 8.6, -11, 3.8, 1);
      box(1.1, 2.6, 1.1, 4.5, 8, -1.5, wall);                                          // comignolo
      box(16, .3, 3.6, 0, 3.5, 6.2, roof);                                              // tettoia del portico
      for (let i = -3; i <= 3; i++) box(.32, 3.4, .32, i*2.5, 1.7, 7.7, wall);
      box(18, .25, 5, 0, .12, 6.5, hOwn(new MeshLambertMaterial({ color: '#D9C7A3' })));     // terrazza
      box(1.6, 2.6, .12, 0, 1.3, 4.56, woodM);
      for (const x of [-6, -3.4, 3.4, 6]) box(1.3, 1.6, .1, x, 2.3, 4.56, dark);
      for (const x of [-12.6, -9.4]) box(1.2, 1.4, .1, x, 2, 4.56, dark);
      const umb = hOwn(new ConeGeometry(1.5, .7, 8)), pole = hOwn(new CylinderGeometry(.04, .04, 2.2, 5));
      for (const [x, z, colr] of [[-5, 10.6, LOOK.flag], [0, 11.4, LOOK.cream], [5, 10.6, '#F2B632']]){
        const u = new Mesh(umb, hOwn(new MeshLambertMaterial({ color: colr, flatShading: true }))); u.position.set(x, 2.4, z); ch.add(u);
        const p = new Mesh(pole, woodM); p.position.set(x, 1.1, z); ch.add(p);
      }
    }

    // spettatori vicino al green: corpi e teste in InstancedMesh; al colpo riuscito saltano
    if (folk.length){
      const bodies = new InstancedMesh(hOwn(new CapsuleGeometry(.2, .78, 3, 8)), hOwn(new MeshLambertMaterial({ color: '#FFFFFF' })), folk.length);
      const legs = new InstancedMesh(hOwn(new CylinderGeometry(.17, .15, .7, 6)), hOwn(new MeshLambertMaterial({ color: '#33415A' })), folk.length);
      const headsI = new InstancedMesh(hOwn(new SphereGeometry(.135, 10, 8)), hOwn(new MeshLambertMaterial({ color: '#FFFFFF' })), folk.length);
      const c = new Color();
      folk.forEach((p, i) => { bodies.setColorAt(i, c.set(p.shirt)); headsI.setColorAt(i, c.set(p.skin)); });
      for (const im of [bodies, legs, headsI]){ im.frustumCulled = false; G.add(im); hOwn(im); }
      crowd = { folk, bodies, legs, heads: headsI, cheer: 0, dirty: true };
    }

    // bandiera: asta, drappo che ondeggia nel verso del vento, buca
    {
      flag = new Group(); flag.position.set(h.pin.x, 0, -h.pin.y); G.add(flag);
      const pole = new Mesh(hOwn(new CylinderGeometry(.022, .022, 2.6, 6)), hOwn(new MeshLambertMaterial({ color: '#FFF8E6', emissive: '#6A6658', emissiveIntensity: .4 }))); pole.position.y = 1.3; flag.add(pole);
      const cg = hOwn(new PlaneGeometry(.95, .58, 9, 3)); cg.translate(.475, 0, 0);
      flagBase = Float32Array.from(cg.attributes.position.array);
      flagCloth = new Mesh(cg, hOwn(new MeshLambertMaterial({ color: LOOK.flag, side: DoubleSide, emissive: '#5A150C', emissiveIntensity: .5 })));
      flagCloth.position.y = 2.28; flag.add(flagCloth);
      const a = (h.wind?.deg ?? 90)*Math.PI/180;                    // il drappo punta dove soffia il vento
      flagCloth.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
      const cup = new Mesh(hOwn(new CircleGeometry(.11, 20)), hOwn(new MeshBasicMaterial({ color: '#10160F', polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })));
      cup.rotation.x = -Math.PI/2; cup.position.set(h.pin.x, .012, -h.pin.y); cup.renderOrder = 2; G.add(cup);
    }

    // segnaposto della partenza
    {
      const g = hOwn(new SphereGeometry(.085, 10, 8)), m = hOwn(new MeshLambertMaterial({ color: LOOK.flag }));
      for (const s of [-1, 1]){ const t = new Mesh(g, m); t.position.set(h.tee.x + s*1.7, .08, -(h.tee.y + 1.1)); G.add(t); }
    }
    // cartelli delle distanze (campo pratica)
    for (const d of h.marks || []){
      const s = new Mesh(hOwn(new PlaneGeometry(5.6, 2.8)), hOwn(new MeshBasicMaterial({ map: signTexture(String(d)) })));
      s.position.set(h.tee.x + 21 + d*.045, 2.6, -(h.tee.y + d)); s.rotation.y = -.25; G.add(s);
      const p = new Mesh(hOwn(new CylinderGeometry(.09, .09, 1.4, 6)), hOwn(new MeshLambertMaterial({ color: '#16402A' }))); p.position.set(s.position.x, .7, s.position.z); G.add(p);
    }
    lineKey = ''; first = true;
  }

  function resize(w, h){
    if (!(w > 0 && h > 0)) return;
    renderer.setSize(w, h, false);
    camera.aspect = w/h;
    camera.fov = w/h < 1.2 ? 54 : 40;
    camera.updateProjectionMatrix();
  }

  const camPos = new Vector3(0, 8, 20), camLook = new Vector3(0, 1, -40), wantPos = new Vector3(), wantLook = new Vector3();
  const fwd = new Vector3(), right = new Vector3(), up = new Vector3(0, 1, 0), tmp = new Vector3(), tmp2 = new Vector3(), tmp3 = new Vector3();
  const qBase = new Quaternion(), qSwing = new Quaternion(), qAim = new Quaternion(), down = new Vector3(0, -1, 0), o = new Object3D();
  let first = true, lastMs = 0, cheerUntil = 0, followDir = new Vector3(0, 0, -1), lastMode = '';

  /**
   * view: { mode: 'beauty'|'intro'|'aim'|'flight'|'rest'|'holed', ball {x,y,z}, from {x,y}, aim (rad, 0 = avanti, + destra),
   *         putt, clubKind 'wood'|'iron'|'putter', ready, charge (0…1), swingMs (ms dal colpo, o null), lineLen (m), showBall }
   */
  function render(tMs, view){
    if (!hole) return;
    const dt = Math.min(.1, Math.max(0, (tMs - lastMs)/1000)); lastMs = tMs;
    const b = view.ball || { x: hole.tee.x, y: hole.tee.y, z: 0 }, from = view.from || b, mode = view.mode;
    const aim = view.aim || 0;
    fwd.set(Math.sin(aim), 0, -Math.cos(aim)); right.set(Math.cos(aim), 0, Math.sin(aim));
    const bx = b.x, by = Math.max(0, b.z || 0), bz = -b.y;

    // palla e ombra: la palla cresce un poco con la distanza dalla camera per restare visibile
    const showBall = view.showBall !== false && mode !== 'beauty';
    ball.visible = ballShadow.visible = showBall;
    if (showBall){
      const dCam = camera.position.distanceTo(tmp.set(bx, by, bz)), s = clamp(dCam/10, 1, 14);
      ball.scale.setScalar(s); ball.position.set(bx, by + BALL_R*s, bz);
      ballShadow.position.set(bx - SUN.x/SUN.y*by*.25, .025, bz - SUN.z/SUN.y*by*.25); ballShadow.scale.setScalar(s*(1 + by*.05)); mBlob.opacity = .4/(1 + by*.12);
    }
    // scia in volo
    if (mode === 'flight' && by > .25){
      if (lastMode !== 'flight'){ trailN = 0; trailLast = null; }
      if (!trailLast || trailLast.distanceToSquared(tmp.set(bx, by, bz)) > .6){
        if (trailN === TRAIL){ trailPos.copyWithin(0, 3); trailN--; }
        trailPos.set([bx, by + .05, bz], trailN*3); trailN++;
        (trailLast ||= new Vector3()).set(bx, by, bz);
        for (let i = 0; i < trailN; i++){ const k = (i + 1)/trailN*.8; trailCol.set([k, k, k*.86], i*3); }
        trailGeo.setDrawRange(0, trailN); trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
      }
      trail.visible = trailN > 1;
    } else if (mode !== 'flight') trail.visible = false;

    // linea di mira e bastone
    const aiming = mode === 'aim';
    aimLine.visible = aiming && (view.lineLen || 0) > 1;
    if (aimLine.visible){ layLine(view.lineLen, !!view.ready); aimLine.position.set(from.x, 0, -from.y); aimLine.rotation.y = -aim; }
    const swingMs = view.swingMs;
    club.visible = (aiming || (swingMs != null && swingMs < 1400)) && mode !== 'beauty' && mode !== 'holed';
    if (club.visible){
      for (const [k, hd] of Object.entries(heads)) hd.visible = k === (view.clubKind || 'iron');
      // posa calcolata con la mira a zero (destra = +x, avanti = −z), poi girata tutta insieme attorno alla verticale
      const putt = !!view.putt;
      tmp2.set(-.03, .045, .15);                                                            // testa, appena dietro la palla
      tmp.set(putt ? -.2 : -.44, putt ? .98 : .86, .02);                                 // verso l'impugnatura
      tmp3.copy(tmp2).sub(tmp).normalize();
      qBase.setFromUnitVectors(down, tmp3);
      let ang;
      if (swingMs != null){ const k = clamp(swingMs/(putt ? 320 : 240), 0, 1), e = 1 - (1 - k)*(1 - k); ang = putt ? lerp(.3, -.42, e) : lerp(1.35, -1.9, e); }
      else if (view.charge > 0) ang = view.charge*(putt ? .45 : 1.5);
      else ang = view.ready ? 0 : (putt ? .07 : .16) + (reducedMotion ? 0 : Math.sin(tMs/420)*.035);
      qSwing.setFromAxisAngle(tmp.set(0, 0, -1).cross(tmp3).normalize(), ang);
      qAim.setFromAxisAngle(up, -aim);
      club.quaternion.copy(qAim).multiply(qSwing).multiply(qBase);
      tmp.copy(tmp2).addScaledVector(tmp3, -CLUB_L).applyQuaternion(qAim);               // l'impugnatura sta a un bastone dalla testa
      club.position.set(from.x + tmp.x, tmp.y, -from.y + tmp.z);
      const lean = Math.atan2(tmp3.x, -tmp3.y);
      for (const hd of Object.values(heads)) hd.rotation.z = -lean;                      // la testa resta piatta a terra
    }

    // bandiera: ondeggia, e da lontano cresce per restare leggibile
    if (flag){
      const d = camera.position.distanceTo(flag.position), s = mode === 'beauty' ? 1.5 : clamp(d/32, 1, 4.2);
      flag.scale.set(s, s, s);
      if (!reducedMotion){
        const p = flagCloth.geometry.attributes.position, wsp = 5 + (hole.wind?.speed || 0)*1.6;
        for (let i = 0; i < p.count; i++){ const x = flagBase[i*3]; p.setZ(i, Math.sin(x*7 - tMs/1000*wsp)*.09*x + Math.sin(x*3 + tMs/700)*.03*x); p.setY(i, flagBase[i*3 + 1] - x*x*.07); }
        p.needsUpdate = true;
      }
    }
    // spettatori
    if (crowd){
      const cheering = tMs < cheerUntil && !reducedMotion;
      if (cheering || crowd.dirty){
        crowd.folk.forEach((p, i) => {
          const j = cheering ? Math.abs(Math.sin(tMs/150 + p.ph))*.3 : 0, gy = heightAt(p.x, p.y) + j;
          o.rotation.set(0, Math.atan2(hole.pin.x - p.x, -(hole.pin.y - p.y)) + Math.PI, 0);
          o.scale.set(1, p.hgt, 1); o.position.set(p.x, gy + 1.08*p.hgt, -p.y); o.updateMatrix(); crowd.bodies.setMatrixAt(i, o.matrix);
          o.position.set(p.x, gy + .35*p.hgt, -p.y); o.updateMatrix(); crowd.legs.setMatrixAt(i, o.matrix);
          o.scale.setScalar(1); o.position.set(p.x, gy + 1.76*p.hgt, -p.y); o.updateMatrix(); crowd.heads.setMatrixAt(i, o.matrix);
        });
        for (const im of [crowd.bodies, crowd.legs, crowd.heads]) im.instanceMatrix.needsUpdate = true;
        crowd.dirty = cheering;
        if (!cheering && tMs >= cheerUntil) crowd.dirty = false;
      }
    }
    if (!reducedMotion) clouds.rotation.y = tMs/1000*.0016;

    // ---------- camera ----------
    let rate = 3;
    const pin = hole.pin;
    if (mode === 'beauty'){
      const a = (hole.id === 'laghetto' ? 3.75 : 4.2) + (reducedMotion ? 0 : Math.sin(tMs/11000)*.3), gx = hole.green.x, gz = -hole.green.y;
      wantPos.set(gx + Math.cos(a)*30, 5.2, gz - Math.sin(a)*30); wantLook.set(gx - 4, 2.6, gz + 4); rate = 1.2;
    } else if (mode === 'intro'){
      wantPos.set(from.x, 0, -from.y).addScaledVector(fwd, -24); wantPos.y = 12.5;
      wantLook.set(from.x, 0, -from.y).addScaledVector(fwd, 70); wantLook.y = 1; rate = 1.3;
    } else if (mode === 'aim'){
      const putt = !!view.putt;
      wantPos.set(from.x, 0, -from.y).addScaledVector(fwd, putt ? -3.7 : -5.5).addScaledVector(right, putt ? .12 : .3); wantPos.y = putt ? 2.0 : 1.75;
      wantLook.set(from.x, 0, -from.y).addScaledVector(fwd, putt ? 3.2 : 12); wantLook.y = putt ? .1 : .62; rate = 3.2;
    } else if (mode === 'flight'){
      tmp.set(bx - from.x, 0, bz + from.y);
      if (tmp.lengthSq() > 1) followDir.copy(tmp).normalize(); else followDir.copy(fwd);
      if (view.putt){
        wantPos.set(from.x, 0, -from.y).addScaledVector(followDir, -3.7).addScaledVector(right, .12); wantPos.y = 2.2;
        wantLook.set(bx, .1, bz); rate = 4;
      } else {
        wantPos.set(bx, 0, bz).addScaledVector(followDir, -(8 + by*.5)); wantPos.y = 2.4 + by*.62;
        wantLook.set(bx, by*.92, bz).addScaledVector(followDir, 5); rate = 2.3;
      }
    } else if (mode === 'holed'){
      const a = tMs/2600;
      wantPos.set(pin.x + Math.cos(a)*6.5, 2.3, -pin.y + Math.sin(a)*6.5); wantLook.set(pin.x, 1.25, -pin.y); rate = 2.2;
    } else {                                                        // 'rest': dove si è fermata la palla, guardando verso la bandiera
      tmp.set(pin.x - b.x, 0, -(pin.y - b.y)); const dPin = tmp.length();
      if (dPin > .5) tmp.multiplyScalar(1/dPin); else tmp.copy(fwd);
      tmp2.set(-tmp.z, 0, tmp.x);
      wantPos.set(bx, 0, bz).addScaledVector(tmp, -6.5).addScaledVector(tmp2, 1.6); wantPos.y = 2.5;
      wantLook.set(bx, .3, bz).addScaledVector(tmp, Math.min(8, dPin*.5)); rate = 2.6;
    }
    wantPos.y = Math.max(wantPos.y, heightAt(wantPos.x, -wantPos.z) + 1.4);
    const k = first || (reducedMotion && mode !== 'flight') ? 1 : 1 - Math.exp(-dt*rate);
    first = false; lastMode = mode;
    camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
    camPos.y = Math.max(camPos.y, heightAt(camPos.x, -camPos.z) + 1.1);
    camera.position.copy(camPos); camera.up.copy(up); camera.lookAt(camLook);
    renderer.render(scene, camera);
  }

  return {
    resize, render, renderer,
    /** costruisce la buca (rilascia la precedente) */
    setHole(h){ if (h !== hole) buildHole(h); },
    /** stacco netto alla prossima immagine (cambio di schermata o di palla) */
    cut(){ first = true; },
    /** gli spettatori esultano per `ms` */
    cheer(ms = 2600){ cheerUntil = lastMs + ms; if (crowd) crowd.dirty = true; },
    get calls(){ return renderer.info.render.calls; },
    get hole(){ return hole; },
  };
}
