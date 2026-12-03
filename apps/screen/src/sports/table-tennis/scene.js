// Tennis tavolo · scena 3D (three.js). Sala del circolo costruita tutta in codice: luce fredda di giorno, pareti
// chiare con finestre alte, tappeto rosso corallo, tavolo blu, transenne blu notte. Nessun file esterno.
// Coordinate della scena: X = x del gioco, Y = altezza sopra il piano del tavolo, Z = −y (l'avversario è lontano).
// Tutto ciò che occupa la scheda grafica passa da scope.own / scope.defer: all'uscita non resta nulla.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, Mesh, Group, Vector3,
  PlaneGeometry, BoxGeometry, CircleGeometry, RingGeometry, SphereGeometry, CylinderGeometry, TorusGeometry,
  MeshLambertMaterial, MeshPhongMaterial, MeshBasicMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace, DoubleSide, BackSide,
} from 'three';
import { TABLE } from './sim/physics.js';
import { SHOT } from './input/swing.js';

export const LOOK = Object.freeze({
  ink: '#10243E', paper: '#F4F8FB', wall: '#E9F0F4', coral: '#FF7A66', mat: '#DB6451', table: '#1C5DB5', tableEdge: '#123E7C',
  line: '#FFFFFF', floor: '#CBD8DE', barrier: '#17345A', sky: '#BFE3F7', ok: '#19C37D',
});

const BALL_SCALE = 2.1;          // la pallina è disegnata più grande del vero: si deve leggere da tre metri
const FLOOR_Y = -TABLE.height;

function netTexture(own){
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 32);
  g.fillStyle = 'rgba(16,36,62,.28)'; g.fillRect(0, 0, 256, 32);
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1;
  for (let x = 0; x <= 256; x += 6){ g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, 32); g.stroke(); }
  for (let y = 0; y <= 32; y += 6){ g.beginPath(); g.moveTo(0, y + .5); g.lineTo(256, y + .5); g.stroke(); }
  const t = own(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping;
  return t;
}
// finestre alte: cielo chiaro con i montanti
function windowTexture(own){
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#9FD3F2'); grad.addColorStop(1, '#EAF6FD');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, 256, 6); g.fillRect(0, 122, 256, 6); g.fillRect(0, 60, 256, 5);
  for (const x of [0, 82, 168, 250]) g.fillRect(x, 0, 6, 128);
  const t = own(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping;
  return t;
}

export function createScene({ canvas, scope, reducedMotion = false }){
  const own = o => scope.own(o);
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  scope.defer(() => { renderer.dispose(); renderer.forceContextLoss(); });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));

  const scene = new Scene();
  scene.background = new Color(LOOK.wall);
  const camera = new PerspectiveCamera(40, 16/9, .1, 60);
  scene.add(new HemisphereLight('#F7FBFF', '#C9BCB4', 2.7));
  const sun = new DirectionalLight('#FFFFFF', 1.7); sun.position.set(-3, 6, 2.5); scene.add(sun);

  const mat = (M, o) => own(new M(o));
  const add = (geo, material, x, y, z, parent = scene) => { const m = new Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m; };
  const flat = (w, d) => { const g = own(new PlaneGeometry(w, d)); g.rotateX(-Math.PI/2); return g; };
  const box = (w, h, d) => own(new BoxGeometry(w, h, d));

  // --- sala ---
  const mFloor = mat(MeshLambertMaterial, { color: LOOK.floor });
  const mMat = mat(MeshLambertMaterial, { color: LOOK.mat });
  const mWall = mat(MeshLambertMaterial, { color: LOOK.wall });
  const mWhite = mat(MeshBasicMaterial, { color: LOOK.line });
  const mBarrier = mat(MeshLambertMaterial, { color: LOOK.barrier });
  const mCoral = mat(MeshLambertMaterial, { color: LOOK.coral });
  const mDark = mat(MeshLambertMaterial, { color: '#1B2433' });
  add(flat(30, 30), mFloor, 0, FLOOR_Y - .004, 0);
  add(flat(7.2, 12.4), mMat, 0, FLOOR_Y, 0);                                  // tappeto di gioco
  for (const s of [-1, 1]){
    add(flat(.05, 12.4), mWhite, s*3.575, FLOOR_Y + .002, 0);
    add(flat(7.2, .05), mWhite, 0, FLOOR_Y + .002, s*6.175);
  }
  const H = 5.2, wallY = FLOOR_Y + H/2;
  add(own(new PlaneGeometry(30, H)), mWall, 0, wallY, -9.5);
  const back = add(own(new PlaneGeometry(30, H)), mWall, 0, wallY, 9.5); back.rotation.y = Math.PI;
  for (const s of [-1, 1]){ const w = add(own(new PlaneGeometry(30, H)), mWall, s*8, wallY, 0); w.rotation.y = -s*Math.PI/2; }
  const win = windowTexture(own); win.repeat.set(6, 1);
  const mWin = mat(MeshBasicMaterial, { map: win });
  add(own(new PlaneGeometry(22, 1.5)), mWin, 0, FLOOR_Y + 3.6, -9.48);
  const winL = add(own(new PlaneGeometry(17, 1.5)), mWin, -7.98, FLOOR_Y + 3.6, 0); winL.rotation.y = Math.PI/2;
  // fascia corallo sulle pareti, zoccolo blu
  add(own(new PlaneGeometry(30, .16)), mCoral, 0, FLOOR_Y + 2.45, -9.47);
  add(own(new PlaneGeometry(30, .9)), mBarrier, 0, FLOOR_Y + .45, -9.46);
  for (const s of [-1, 1]){
    const a = add(own(new PlaneGeometry(30, .16)), mCoral, s*7.97, FLOOR_Y + 2.45, 0); a.rotation.y = -s*Math.PI/2;
    const b = add(own(new PlaneGeometry(30, .9)), mBarrier, s*7.96, FLOOR_Y + .45, 0); b.rotation.y = -s*Math.PI/2;
  }
  // transenne attorno al campo: pannelli blu con la riga bianca
  const gPanel = box(1.4, .7, .05), gStripe = box(1.4, .07, .054);
  const panel = (x, z, rot) => {
    const g = new Group(); g.position.set(x, FLOOR_Y + .35, z); g.rotation.y = rot;
    add(gPanel, mBarrier, 0, 0, 0, g); add(gStripe, mWhite, 0, .2, 0, g); add(gStripe, mCoral, 0, .09, 0, g);
    scene.add(g);
  };
  for (let i = -2; i <= 2; i++) panel(i*1.44, -6.2, 0);
  for (let i = -4; i <= 3; i++){ panel(-3.62, i*1.44 + .72, Math.PI/2); panel(3.62, i*1.44 + .72, Math.PI/2); }
  // panca e borsa a bordo campo: la sala è abitata
  add(box(1.8, .06, .36), mat(MeshLambertMaterial, { color: '#E8D9BF' }), -5.4, FLOOR_Y + .44, -3);
  for (const s of [-1, 1]) add(box(.06, .44, .32), mDark, -5.4 + s*.8, FLOOR_Y + .22, -3);
  add(box(.5, .26, .28), mCoral, -5.6, FLOOR_Y + .6, -3);

  // --- tavolo ---
  const mTable = mat(MeshPhongMaterial, { color: LOOK.table, shininess: 40, specular: '#33507a' });
  const mEdge = mat(MeshLambertMaterial, { color: LOOK.tableEdge });
  add(flat(TABLE.width, TABLE.length), mTable, 0, 0, 0);
  add(box(TABLE.width, .03, TABLE.length), mEdge, 0, -.016, 0);
  for (const s of [-1, 1]){
    add(flat(.02, TABLE.length), mWhite, s*(TABLE.halfW - .01), .001, 0);
    add(flat(TABLE.width, .02), mWhite, 0, .001, s*(TABLE.halfL - .01));
  }
  add(flat(.008, TABLE.length), mWhite, 0, .001, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]){
    add(box(.05, TABLE.height - .03, .05), mDark, sx*.6, -.03 - (TABLE.height - .03)/2, sz*1.05);
  }
  for (const sz of [-1, 1]) add(box(1.25, .05, .05), mDark, 0, -.5, sz*1.05);
  add(flat(TABLE.width + .2, TABLE.length + .2), mat(MeshBasicMaterial, { color: '#7A2E24', transparent: true, opacity: .42, depthWrite: false }), .12, FLOOR_Y + .003, -.08);
  // rete
  const net = netTexture(own); net.repeat.set(6, 1);
  const netW = TABLE.width + TABLE.netOver*2;
  add(own(new PlaneGeometry(netW, TABLE.netH)), mat(MeshBasicMaterial, { map: net, transparent: true, side: DoubleSide, depthWrite: false }), 0, TABLE.netH/2, 0);
  add(box(netW, .014, .006), mWhite, 0, TABLE.netH - .007, 0);
  for (const s of [-1, 1]) add(box(.02, TABLE.netH + .03, .02), mDark, s*netW/2, TABLE.netH/2 - .015, 0);

  // --- pallina, ombra, scia ---
  const r = TABLE.ballR*BALL_SCALE;
  const ball = add(own(new SphereGeometry(r, 16, 12)), mat(MeshBasicMaterial, { color: '#FFFFFF' }), 0, .3, 0);
  // bordo scuro: la pallina bianca si stacca dalle pareti chiare e dal tappeto
  ball.add(new Mesh(own(new SphereGeometry(r*1.22, 16, 12)), mat(MeshBasicMaterial, { color: LOOK.ink, side: BackSide })));
  const gDisc = own(new CircleGeometry(1, 20)); gDisc.rotateX(-Math.PI/2);
  const mShadow = mat(MeshBasicMaterial, { color: '#06142B', transparent: true, opacity: .5, depthWrite: false });
  const shadow = add(gDisc, mShadow, 0, .003, 0);
  const gTrail = own(new SphereGeometry(r*.8, 8, 6));
  const mTrail = mat(MeshBasicMaterial, { color: '#FFFFFF', transparent: true, opacity: .6, depthWrite: false });
  const TRAIL = 9, trail = Array.from({ length: TRAIL }, () => add(gTrail, mTrail, 0, -5, 0));
  const hist = [];

  // --- racchette ---
  function paddle(colorFace, colorBack, opacity = 1){
    const g = new Group();
    const gBlade = own(new CylinderGeometry(.082, .082, .012, 20)); gBlade.rotateX(Math.PI/2);
    const mFace = mat(MeshLambertMaterial, { color: colorFace, transparent: opacity < 1, opacity });
    const mBack = mat(MeshLambertMaterial, { color: colorBack, transparent: opacity < 1, opacity });
    const blade = new Mesh(gBlade, [mBack, mFace, mBack]); blade.position.y = .02; g.add(blade);
    add(box(.028, .1, .022), mat(MeshLambertMaterial, { color: '#E9C99A', transparent: opacity < 1, opacity }), 0, -.1, 0, g);
    scene.add(g);
    return g;
  }
  const mine = paddle(LOOK.coral, LOOK.coral, .9);
  const theirs = paddle('#C93A2B', '#1B2433');
  // avversario: manichino a tinta unita (nessun personaggio), e macchina lanciapalline per l'allenamento
  const mBody = mat(MeshLambertMaterial, { color: '#2B4C7E' });
  const body = new Group();
  add(own(new CylinderGeometry(.17, .21, .62, 12)), mBody, 0, -.02, 0, body);
  add(own(new SphereGeometry(.17, 12, 8)), mBody, 0, .29, 0, body);
  add(own(new SphereGeometry(.125, 14, 10)), mat(MeshLambertMaterial, { color: '#F2F5F8' }), 0, .62, 0, body);
  add(own(new CylinderGeometry(.127, .127, .035, 14)), mCoral, 0, .66, 0, body);
  add(own(new CylinderGeometry(.19, .16, .78, 12)), mDark, 0, -.72, 0, body);
  scene.add(body);
  const arm = add(own(new CylinderGeometry(.035, .035, 1, 8)), mBody, 0, 0, 0);
  const machine = new Group();
  add(box(.5, .34, .4), mBarrier, 0, .1, 0, machine);
  const tube = add(own(new CylinderGeometry(.045, .055, .3, 12)), mCoral, 0, .27, .2, machine); tube.rotation.x = Math.PI/2.4;
  add(box(.06, TABLE.height + .1, .06), mDark, 0, -.45, 0, machine);
  add(box(.5, .04, .5), mDark, 0, FLOOR_Y - .0 + .02, 0, machine);
  machine.position.set(0, 0, -1.75); scene.add(machine);

  // --- indicatori del tempo: anello fisso e anello che si stringe sul punto di contatto, segni sul tavolo ---
  const over = o => mat(MeshBasicMaterial, { transparent: true, depthTest: false, depthWrite: false, ...o });
  const mRingBase = over({ color: '#FFFFFF', opacity: .95 }), mRingMove = over({ color: LOOK.coral, opacity: .95 });
  const ringBase = add(own(new TorusGeometry(.1, .008, 6, 40)), mRingBase, 0, 0, 0);
  const ringMove = add(own(new TorusGeometry(.1, .012, 6, 40)), mRingMove, 0, 0, 0);
  ringBase.renderOrder = 5; ringMove.renderOrder = 6;
  const gRingFlat = own(new RingGeometry(.055, .075, 28)); gRingFlat.rotateX(-Math.PI/2);
  const spot = add(gRingFlat, over({ color: '#FFFFFF', opacity: .9 }), 0, .004, 0);            // dove rimbalzerà la pallina in arrivo
  const aimEdge = add(gDisc, over({ color: '#FFFFFF', opacity: .95 }), 0, .004, 0);
  const aimDot = add(gDisc, over({ color: LOOK.coral, opacity: 1 }), 0, .005, 0);              // dove andrebbe il colpo adesso
  aimEdge.renderOrder = 3; aimDot.renderOrder = 4; spot.renderOrder = 3;
  const pulseRing = add(own(new TorusGeometry(.1, .012, 6, 32)), over({ color: '#FFFFFF', opacity: 1 }), 0, -5, 0);
  let pulseT = 9, lastT = null, first = true;
  const camPos = new Vector3(0, 1.55, 3.95), camLook = new Vector3(0, 0, -.1), wantPos = new Vector3(), wantLook = new Vector3();
  const pMine = new Vector3(0, .26, 1.55), pTheirs = new Vector3(0, .3, -1.6), want = new Vector3();
  let wide = false;

  function resize(w, h){
    if (!(w > 0 && h > 0)) return;
    renderer.setSize(w, h, false);
    camera.aspect = w/h; wide = w/h >= 1.25;
    camera.fov = wide ? 40 : 58;
    camera.updateProjectionMatrix();
  }

  /**
   * view: {
   *   mode: 'beauty' | 'play', training,
   *   ball: {x, y, z} | null   (coordinate del gioco),
   *   mine, theirs: {x, y, z}  dove deve stare la racchetta, swing: secondi dall'ultimo colpo (o null),
   *   ring: { x, y, z, u } | null   punto di contatto e scarto dal momento ideale (unità di finestra),
   *   spot: {x, y} | null, aimU: numero | null (colpo possibile adesso)
   * }
   */
  function render(tMs, view){
    const dt = lastT == null ? 0 : Math.min(.1, (tMs - lastT)/1000); lastT = tMs;
    const play = view.mode === 'play';
    // pallina
    const b = view.ball;
    ball.visible = !!b; shadow.visible = !!b;
    if (b){
      ball.position.set(b.x, b.z + (r - TABLE.ballR), -b.y);
      const onTable = Math.abs(b.x) <= TABLE.halfW && Math.abs(b.y) <= TABLE.halfL && b.z >= 0;
      const ground = onTable ? 0 : FLOOR_Y, hgt = Math.max(0, b.z - ground);
      shadow.position.set(b.x + hgt*.12, ground + .004, -b.y - hgt*.05);
      shadow.scale.setScalar(r*(1.15 + Math.min(1.2, hgt)*.5));
      mShadow.opacity = Math.max(.16, .55 - hgt*.3);
      hist.unshift([b.x, b.z, -b.y]); if (hist.length > TRAIL*2) hist.length = TRAIL*2;
    } else hist.length = 0;
    for (let i = 0; i < TRAIL; i++){
      const p = hist[(i + 1)*2 - 1], t = trail[i];
      t.visible = !!p && !!b && !reducedMotion;
      if (t.visible){ t.position.set(p[0], p[1], p[2]); t.scale.setScalar(1 - i/(TRAIL + 1)); }
    }
    // racchette
    const kP = first ? 1 : 1 - Math.exp(-dt*16);
    const m = view.mine || { x: 0, y: -1.55, z: .26 };
    want.set(m.x, m.z, -m.y); pMine.lerp(want, kP);
    const sw = view.mine?.swing, swK = sw != null && sw < .22 ? Math.sin(sw/.22*Math.PI) : 0;
    mine.visible = play;
    mine.position.set(pMine.x + .0, pMine.y - .0, pMine.z + .05 - swK*.16);
    mine.rotation.set(-.25 - swK*.5, 0, .35);
    const th = view.theirs || { x: 0, y: 1.6, z: .3 };
    want.set(th.x, th.z, -th.y); pTheirs.lerp(want, first ? 1 : 1 - Math.exp(-dt*(th.slow ? 4 : 11)));
    const sw2 = th.swing, swK2 = sw2 != null && sw2 < .22 ? Math.sin(sw2/.22*Math.PI) : 0;
    const figure = play && !view.training;
    theirs.visible = figure; body.visible = figure; arm.visible = figure; machine.visible = !!view.training;
    if (figure){
      theirs.position.set(pTheirs.x, pTheirs.y, pTheirs.z - .05 + swK2*.16);
      theirs.rotation.set(.25 + swK2*.5, 0, -.35);
      const bx = pTheirs.x + .26, bz = Math.min(-1.75, pTheirs.z - .32);
      body.position.set(bx, .12, bz);
      // braccio: dalla spalla al manico
      const sx = bx - .19, sy = .38, sz = bz + .02, hx = theirs.position.x, hy = theirs.position.y - .1, hz = theirs.position.z;
      arm.position.set((sx + hx)/2, (sy + hy)/2, (sz + hz)/2);
      want.set(hx - sx, hy - sy, hz - sz); const len = want.length() || 1;
      arm.scale.set(1, len, 1); arm.quaternion.setFromUnitVectors(UP, want.multiplyScalar(1/len));
    }
    // indicatori
    const ring = play ? view.ring : null;
    ringBase.visible = ringMove.visible = !!ring;
    if (ring){
      const u = ring.u, inside = Math.abs(u) <= 1;
      ringBase.position.set(ring.x, ring.z, -ring.y); ringMove.position.copy(ringBase.position);
      ringBase.quaternion.copy(camera.quaternion); ringMove.quaternion.copy(camera.quaternion);
      ringMove.scale.setScalar(u < 0 ? 1 + Math.min(2.6, -u)*.85 : Math.max(.35, 1 - u*.55));
      mRingMove.color.set(inside ? LOOK.ok : LOOK.coral);
      mRingBase.opacity = inside ? 1 : .8;
    }
    spot.visible = play && !!view.spot;
    if (spot.visible) spot.position.set(view.spot.x, .004, -view.spot.y);
    const showAim = play && view.aimU != null && Math.abs(view.aimU) <= 1;
    aimDot.visible = aimEdge.visible = showAim;
    if (showAim){
      const x = view.aimU*SHOT.maxX, z = -(SHOT.depthNear + SHOT.depthFar)/2;
      aimDot.position.set(x, .006, z); aimEdge.position.set(x, .005, z);
      aimDot.scale.setScalar(.07); aimEdge.scale.setScalar(.095);
    }
    pulseT += dt;
    pulseRing.visible = pulseT < .28;
    if (pulseRing.visible){ pulseRing.scale.setScalar(.6 + pulseT*7); pulseRing.material.opacity = 1 - pulseT/.28; pulseRing.quaternion.copy(camera.quaternion); }

    // camera: in partita ferma dietro chi gioca, appena più alta del tavolo, con un filo di parallasse sulla pallina;
    // nei menu gira lenta attorno al tavolo
    if (play){
      const bx = b ? Math.max(-.8, Math.min(.8, b.x)) : 0;
      wantPos.set(bx*.14, wide ? 1.55 : 1.9, wide ? 3.95 : 4.7); wantLook.set(bx*.3, 0, -.1);
    } else {
      const a = reducedMotion ? .9 : .9 + tMs/14000;
      wantPos.set(Math.sin(a)*3.9, 1.25, Math.cos(a)*3.9 + .2); wantLook.set(0, .05, 0);
    }
    const k = first || reducedMotion ? 1 : 1 - Math.exp(-dt*(play ? 4 : 2));
    first = false;
    camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
    camera.position.copy(camPos); camera.lookAt(camLook);
    renderer.render(scene, camera);
  }
  const UP = new Vector3(0, 1, 0);

  return {
    resize, render,
    /** stacco netto alla prossima immagine (cambio di schermata) */
    cut(){ first = true; hist.length = 0; },
    /** piccolo lampo nel punto del colpo (coordinate del gioco) */
    pulse(p){ if (reducedMotion || !p) return; pulseRing.position.set(p.x, p.z, -p.y); pulseT = 0; },
    renderer,
  };
}
