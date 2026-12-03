// Bowling · scena 3D (three.js). Sala rétro costruita tutta in codice: pista d'acero laccato, canali color crema, pareti
// bordeaux e petrolio, birilli torniti con la fascia lilla. Nessun file esterno. Tutto ciò che occupa la scheda grafica
// passa da scope.own / scope.defer: all'uscita non resta nulla.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight, Mesh, Group,
  PlaneGeometry, BoxGeometry, CircleGeometry, SphereGeometry, CylinderGeometry, LatheGeometry, ShapeGeometry, Shape,
  MeshLambertMaterial, MeshPhongMaterial, MeshBasicMaterial, CanvasTexture, RepeatWrapping, SRGBColorSpace, Vector2, Vector3,
} from 'three';
import { LANE, PIN_SPOTS } from './sim/physics.js';
import { createRng } from '../../shared/rng.js';

export const LOOK = Object.freeze({
  night: '#1B0C11', burgundy: '#5A1F2B', wine: '#3A141D', teal: '#1F5C5A', tealDeep: '#143F3E', mint: '#A8E6CF',
  cream: '#F6EBD3', maple: '#D9A662', mapleDark: '#B98445', lilac: '#B8A2FF',
});

const PITCH = LANE.halfWidth*2 + LANE.gutterW*2 + .32;      // distanza tra due piste vicine
const LANE_END = 19.45;                                      // fine del piano dei birilli

function woodTexture(own, { boards = 39, base = [217, 166, 98], seed = 7, w = 512, h = 512 }){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), rng = createRng(seed), bw = w/boards;
  for (let i = 0; i < boards; i++){
    const k = rng.range(-14, 12);
    g.fillStyle = `rgb(${base[0] + k | 0},${base[1] + k | 0},${base[2] + k*.7 | 0})`;
    g.fillRect(i*bw, 0, bw + 1, h);
    g.fillStyle = 'rgba(70,35,10,.22)'; g.fillRect(i*bw, 0, 1, h);
    for (let n = 0; n < 5; n++){ g.fillStyle = `rgba(90,50,15,${rng.range(.03, .09)})`; g.fillRect(i*bw + rng.range(1, bw - 2), rng.range(0, h), 1, rng.range(30, 160)); }
  }
  const t = own(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4;
  return t;
}

// fascia sopra i birilli: petrolio con una riga crema e una fila di mezzi soli (motivo da sala anni '60, disegnato qui)
function maskTexture(own){
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = LOOK.teal; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = LOOK.tealDeep; g.fillRect(0, 0, 1024, 40);
  g.fillStyle = LOOK.cream; g.fillRect(0, 196, 1024, 10);
  g.fillStyle = LOOK.burgundy; g.fillRect(0, 214, 1024, 42);
  const cols = [LOOK.cream, LOOK.mint, LOOK.lilac, LOOK.mint];
  for (let i = 0; i < 4; i++){
    const cx = 128 + i*256, cy = 196;
    for (let r = 3; r >= 1; r--){
      g.fillStyle = r === 2 ? LOOK.teal : cols[i];
      g.beginPath(); g.arc(cx, cy, 30*r + 8, Math.PI, 0); g.closePath(); g.fill();
    }
    g.strokeStyle = cols[i]; g.lineWidth = 5;
    for (let k = 0; k < 7; k++){
      const a = Math.PI + (k + .5)*Math.PI/7;
      g.beginPath(); g.moveTo(cx + Math.cos(a)*108, cy + Math.sin(a)*108); g.lineTo(cx + Math.cos(a)*138, cy + Math.sin(a)*138); g.stroke();
    }
  }
  const t = own(new CanvasTexture(c)); t.colorSpace = SRGBColorSpace; t.wrapS = RepeatWrapping; t.anisotropy = 4;
  return t;
}

export function createScene({ canvas, scope, reducedMotion = false }){
  const own = o => scope.own(o);
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  scope.defer(() => { renderer.dispose(); renderer.forceContextLoss(); });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));

  const scene = new Scene();
  scene.background = new Color(LOOK.night);
  scene.fog = new Fog(LOOK.night, 24, 46);
  const camera = new PerspectiveCamera(33, 16/9, .1, 80);
  scene.add(new HemisphereLight('#FFF1D6', '#4A1A24', 1.25));
  const sun = new DirectionalLight('#FFE2B8', 1.9); sun.position.set(2.5, 6, 4); scene.add(sun);

  const mat = (M, o) => own(new M(o));
  const add = (geo, material, x, y, z, parent = scene) => { const m = new Mesh(geo, material); m.position.set(x, y, z); parent.add(m); return m; };
  const flat = (w, d) => { const g = own(new PlaneGeometry(w, d)); g.rotateX(-Math.PI/2); return g; };

  // --- sala ---
  const wood = woodTexture(own, {});
  wood.repeat.set(1, 6);
  const woodNear = woodTexture(own, { base: [196, 140, 80], seed: 11 }); woodNear.repeat.set(1, 2);
  const mLane = mat(MeshPhongMaterial, { map: wood, shininess: 70, specular: '#5a4630' });
  const mApproach = mat(MeshPhongMaterial, { map: woodNear, shininess: 30, specular: '#2a2015' });
  const mGutter = mat(MeshLambertMaterial, { color: LOOK.cream });
  const mRail = mat(MeshLambertMaterial, { color: LOOK.burgundy });
  const mCarpet = mat(MeshLambertMaterial, { color: LOOK.wine });
  const mDark = mat(MeshLambertMaterial, { color: '#120709' });
  const mTeal = mat(MeshLambertMaterial, { color: LOOK.tealDeep });
  const mCream = mat(MeshBasicMaterial, { color: LOOK.cream });
  const mMark = mat(MeshBasicMaterial, { color: '#5A3418' });

  const gLane = flat(LANE.halfWidth*2, LANE_END), gApproach = flat(LANE.halfWidth*2 + LANE.gutterW*2, 5);
  const gGutter = own(new BoxGeometry(LANE.gutterW, .04, LANE_END)), gRail = own(new BoxGeometry(.32, .12, LANE_END + 5));
  add(flat(60, 60), mCarpet, 0, -.05, -8);
  for (let i = -3; i <= 3; i++){
    const x = i*PITCH;
    add(gLane, mLane, x, 0, -LANE_END/2);
    add(gApproach, mApproach, x, 0, 2.5);
    for (const s of [-1, 1]) add(gGutter, mGutter, x + s*(LANE.halfWidth + LANE.gutterW/2), -.045, -LANE_END/2);
    add(gRail, mRail, x + PITCH/2, .02, -LANE_END/2 + 2.5);
  }
  add(own(new BoxGeometry(LANE.halfWidth*2, .004, .05)), mDark, 0, .002, 0);                  // linea di fallo
  // frecce a 4,57 m e punti di partenza: riferimenti per la mira
  const tri = new Shape(); tri.moveTo(0, .16); tri.lineTo(.035, 0); tri.lineTo(-.035, 0); tri.closePath();
  const gTri = own(new ShapeGeometry(tri)); gTri.rotateX(-Math.PI/2);
  for (let k = -3; k <= 3; k++) add(gTri, mMark, k*.135, .003, -4.57 - (3 - Math.abs(k))*.22);
  const gDot = own(new CircleGeometry(.014, 10)); gDot.rotateX(-Math.PI/2);
  for (let k = -3; k <= 3; k++) add(gDot, mMark, k*.135, .003, -2.1);

  // fossa, fascia sopra i birilli, pareti
  add(own(new BoxGeometry(PITCH*7, 1.2, 2)), mDark, 0, -.3, -LANE_END - 1);
  const mask = maskTexture(own); mask.repeat.set(7, 1);
  add(own(new PlaneGeometry(PITCH*7, 1.5)), mat(MeshLambertMaterial, { map: mask }), 0, .62 + .75, -LANE_END + .15);
  add(own(new PlaneGeometry(PITCH*7, 6)), mat(MeshLambertMaterial, { color: LOOK.burgundy }), 0, 2.12 + 3, -LANE_END + .14);
  add(own(new PlaneGeometry(PITCH*7, 3)), mDark, 0, .3, -LANE_END - 1.9);
  for (const s of [-1, 1]){
    const wall = add(own(new PlaneGeometry(30, 8)), mRail, s*PITCH*3.5, 4, -8); wall.rotation.y = -s*Math.PI/2;
    const band = add(own(new PlaneGeometry(30, 1.1)), mTeal, s*(PITCH*3.5 - .01), .55, -8); band.rotation.y = -s*Math.PI/2;
  }

  // --- birilli ---
  const prof = [[0, 0], [.026, 0], [.036, .03], [.055, .09], [.0605, .118], [.055, .16], [.036, .22], [.0245, .27], [.027, .3], [.0335, .335], [.028, .365], [.012, .381], [0, .382]];
  const gPin = own(new LatheGeometry(prof.map(p => new Vector2(p[0], p[1])), 12));
  const gBand = own(new CylinderGeometry(.0275, .0262, .028, 12, 1, true));
  const mPin = mat(MeshPhongMaterial, { color: '#FBF5E8', shininess: 60, specular: '#555555', emissive: '#5e5850' });
  const mBand = mat(MeshLambertMaterial, { color: LOOK.lilac, emissive: '#2a2050' });
  const gShadow = own(new CircleGeometry(1, 16)); gShadow.rotateX(-Math.PI/2);
  const mShadow = mat(MeshBasicMaterial, { color: '#2A1206', transparent: true, opacity: .32, depthWrite: false });
  const pinNodes = PIN_SPOTS.map(() => {
    const g = new Group();
    g.add(new Mesh(gPin, mPin));
    const b = new Mesh(gBand, mBand); b.position.y = .262; g.add(b);
    const b2 = new Mesh(gBand, mBand); b2.position.y = .3; b2.scale.set(1.08, .5, 1.08); g.add(b2);
    scene.add(g);
    const sh = add(gShadow, mShadow, 0, .004, 0); sh.scale.setScalar(.075);
    return { g, sh };
  });

  // --- palla ---
  const ball = new Group();
  ball.add(new Mesh(own(new SphereGeometry(LANE.ballR, 22, 16)), mat(MeshPhongMaterial, { color: LOOK.lilac, shininess: 90, specular: '#ffffff', emissive: '#1c1440' })));
  const gHole = own(new CircleGeometry(.012, 10)), mHole = mat(MeshBasicMaterial, { color: '#1B0C11' });
  for (const [a, b] of [[.0, .22], [.2, .0], [-.2, .0]]){
    const h = new Mesh(gHole, mHole), v = new Vector3(Math.sin(a), Math.sin(b) + .9, Math.cos(a)*.3).normalize();
    h.position.copy(v.clone().multiplyScalar(LANE.ballR + .0008)); h.lookAt(v.multiplyScalar(2)); ball.add(h);
  }
  scene.add(ball);
  const ballShadow = add(gShadow, mShadow, 0, .004, 0); ballShadow.scale.setScalar(.115);

  // --- mira: freccia alla linea di fallo e traccia a punti lungo la pista ---
  const arrowShape = new Shape();
  arrowShape.moveTo(0, .62); arrowShape.lineTo(.13, .34); arrowShape.lineTo(.05, .34); arrowShape.lineTo(.05, 0);
  arrowShape.lineTo(-.05, 0); arrowShape.lineTo(-.05, .34); arrowShape.lineTo(-.13, .34); arrowShape.closePath();
  const gArrow = own(new ShapeGeometry(arrowShape)); gArrow.rotateX(-Math.PI/2);
  const mAim = mat(MeshBasicMaterial, { color: '#FFFDF4', transparent: true, opacity: .95, depthWrite: false });
  const mAimEdge = mat(MeshBasicMaterial, { color: LOOK.tealDeep, depthWrite: false });
  const arrow = new Group(); arrow.position.set(0, .006, -.62); scene.add(arrow);
  const edge = add(gArrow, mAimEdge, 0, 0, .05, arrow); edge.scale.set(1.3, 1, 1.16);
  add(gArrow, mAim, 0, .002, 0, arrow);
  arrow.scale.set(1.25, 1, 1.5);
  const gTrace = own(new CircleGeometry(.04, 12)); gTrace.rotateX(-Math.PI/2);
  const mTrace = mat(MeshBasicMaterial, { color: '#FFFDF4', depthWrite: false });
  const gTraceEdge = own(new CircleGeometry(.056, 12)); gTraceEdge.rotateX(-Math.PI/2);
  const trace = Array.from({ length: 17 }, () => { const g = new Group(); add(gTraceEdge, mAimEdge, 0, 0, 0, g); add(gTrace, mTrace, 0, .002, 0, g); g.position.y = .006; scene.add(g); return g; });

  // --- camera ---
  const camPos = new Vector3(0, 2.05, 6.1), camLook = new Vector3(0, 0, -10), wantPos = new Vector3(), wantLook = new Vector3();
  let first = true, lastT = null, spin = 0;
  const axis = new Vector3(), up = new Vector3(0, 1, 0);

  function resize(w, h){
    if (!(w > 0 && h > 0)) return;
    renderer.setSize(w, h, false);
    camera.aspect = w/h;
    camera.fov = w/h < 1.2 ? 50 : 33;                       // finestre strette: si allarga il campo per tenere la pista intera
    camera.updateProjectionMatrix();
  }

  /**
   * view: { mode: 'beauty' | 'aim' | 'roll' | 'pins', aimX, path: [[x, y]…] | null, hook }
   * sim: { pins, ball } della fisica (o null); alpha e stepS per portare la palla tra un passo e l'altro.
   */
  function render(tMs, sim, view, alpha = 0){
    const dt = lastT == null ? 0 : Math.min(.1, (tMs - lastT)/1000); lastT = tMs;
    const pins = sim?.pins || [];
    for (let i = 0; i < pinNodes.length; i++){
      const p = pins[i], { g, sh } = pinNodes[i];
      const show = !!p && !p.gone && !p.out;
      g.visible = show; sh.visible = show && !p.down;
      if (!show) continue;
      const f = p.fall, e = f*f*(3 - 2*f);
      g.position.set(p.x - p.dx*.16*e, e*.058, -(p.y - p.dy*.16*e));
      if (e > 0){ axis.set(-p.dy, 0, -p.dx).normalize(); g.quaternion.setFromAxisAngle(axis, e*Math.PI/2); } else g.quaternion.identity();
      sh.position.set(p.x, .004, -p.y);
    }
    const b = sim?.ball;
    const showBall = view.mode === 'aim' || (b && (b.active || view.mode === 'roll'));
    ball.visible = ballShadow.visible = !!showBall && !(b && !b.active);
    if (ball.visible){
      let bx = view.aimX || 0, by = -.28, drop = 0;
      if (b && view.mode !== 'aim'){
        bx = b.x + b.vx*alpha*LANE.stepS; by = b.y + b.vy*alpha*LANE.stepS; drop = b.gutter ? .05 : 0;
        const v = Math.hypot(b.vx, b.vy);
        if (v > .01 && dt > 0){ axis.set(-b.vy, 0, -b.vx).normalize(); ball.rotateOnWorldAxis(axis, v*dt/LANE.ballR); spin += dt; }
      }
      ball.position.set(bx, LANE.ballR - drop, -by);
      ballShadow.position.set(bx, .004 - drop, -by);
    }
    const aiming = view.mode === 'aim';
    arrow.visible = aiming;
    if (aiming){ arrow.position.x = view.aimX || 0; arrow.rotation.y = -(view.hook || 0)*.22; }
    mAim.opacity = aiming && !reducedMotion ? .86 + .14*Math.sin(tMs/260) : 1;
    for (let i = 0; i < trace.length; i++){
      const pt = aiming && view.path ? view.path[i + 2] : null;
      trace[i].visible = !!pt;
      if (pt){ trace[i].position.set(pt[0], .006, -pt[1]); trace[i].scale.setScalar(.8 + pt[1]*.07); }
    }

    // camera: dietro la linea di fallo per mirare; segue la palla e si ferma davanti ai birilli
    if (view.mode === 'beauty'){
      const sway = reducedMotion ? 0 : Math.sin(tMs/5200)*.35;
      wantPos.set(1.75 + sway, .9, -15.6); wantLook.set(-1.0, .32, -18.9);
    } else if (view.mode === 'aim' || !b || reducedMotion){
      wantPos.set((view.aimX || 0)*.35, 2.05, 6.1); wantLook.set((view.aimX || 0)*.2, 0, -10);
      if (reducedMotion && view.mode !== 'aim'){ wantPos.set(0, 1.5, -13.2); wantLook.set(0, .1, -18.8); }
    } else {
      const by = Math.min(b.y, 19), z = Math.max(-14.7, Math.min(6.1, -by + 5.2)), k = Math.min(1, by/13);
      wantPos.set(b.x*.25*(1 - k), 2.05 - .75*k, z); wantLook.set(0, .5*k, -(by + (19 - by)*.65));
    }
    const k = first || reducedMotion ? 1 : 1 - Math.exp(-dt*(view.mode === 'roll' ? 7 : 3.2));
    first = false;
    camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
    camera.position.copy(camPos); camera.lookAt(camLook); camera.up.copy(up);
    renderer.render(scene, camera);
  }

  /** stacco netto alla prossima immagine (cambio di schermata) */
  function cut(){ first = true; }

  return { resize, render, cut, renderer, get calls(){ return renderer.info.render.calls; } };
}
