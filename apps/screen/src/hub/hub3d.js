// Hub · il centro sportivo in 3D (three.js, tutto disegnato in codice: nessun asset esterno). Un prato con una piazza
// al centro e un impianto per ogni disciplina; la camera vola da un impianto all'altro. Stile: forme semplici, colori
// pieni, luce di giorno. Leggero: poche centinaia di triangoli, nessuna ombra calcolata, pixel ratio ≤ 2.
import * as THREE from 'three';

const RING = 17;                        // distanza degli impianti dal centro
const SKY = 0xBFE3F2, GRASS = 0x7CC46B, GRASS_2 = 0x6BB45C, PLAZA = 0xEFE6D2, PATH = 0xE2D6BC, WHITE = 0xFBFAF5, WOOD = 0xC9935A, DARK = 0x243447;

const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...o });
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (rt, rb, h, m, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };

function tree(scale = 1){
  const g = new THREE.Group();
  g.add(at(cyl(.12, .16, .8, mat(0x8A5A3A), 6), 0, .4, 0));
  g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(.75, 0), mat(0x4FA35A)), 0, 1.3, 0));
  g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 0), mat(0x5DB868)), .3, 1.75, .1));
  g.scale.setScalar(scale);
  return g;
}

// ── impianti: ognuno con la sua sagoma, riconoscibile senza leggere ──
function bowlingHall(color){
  const g = new THREE.Group();
  g.add(at(box(7, 2.6, 5, mat(WHITE)), 0, 1.3, 0));
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 7.2, 16), mat(color));     // volta a botte lungo la facciata
  roof.rotation.z = Math.PI/2; roof.scale.x = .5;
  g.add(at(roof, 0, 2.6, 0));
  g.add(at(box(2.2, 1.7, .15, mat(DARK)), 0, .85, 2.53));                       // ingresso
  g.add(at(box(7.2, .35, .3, mat(color)), 0, 2.45, 2.55));                       // fascia
  // birillo gigante sul tetto
  const pin = new THREE.Group();
  const pts = [[0, 0], [.42, 0], [.5, .5], [.42, 1.1], [.2, 1.6], [.26, 1.95], [.2, 2.25], [0, 2.35]].map(p => new THREE.Vector2(p[0], p[1]));
  pin.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 12), mat(WHITE)));
  pin.add(at(cyl(.235, .215, .16, mat(0xE04A4A), 12), 0, 1.6, 0));
  g.add(at(pin, 0, 3.75, .2));
  g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(.55, 1), mat(DARK)), -2.4, .55, 3.4));   // boccia
  return g;
}
function tableTennisPavilion(color){
  const g = new THREE.Group();
  g.add(at(cyl(4.2, 4.2, .25, mat(PLAZA), 20), 0, .12, 0));
  for (const [x, z] of [[-3, -2.4], [3, -2.4], [-3, 2.4], [3, 2.4]]) g.add(at(cyl(.14, .14, 3, mat(WHITE), 8), x, 1.6, z));
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(5.2, 1.5, 4), mat(color));
  canopy.rotation.y = Math.PI/4;
  g.add(at(canopy, 0, 3.85, 0));
  g.add(at(box(3.4, .12, 1.9, mat(0x2F6FB0)), 0, 1.05, 0));                      // tavolo
  g.add(at(box(3.42, .02, .06, mat(WHITE)), 0, 1.12, 0));
  g.add(at(box(.05, .28, 1.95, mat(WHITE)), 0, 1.25, 0));                        // rete
  for (const [x, z] of [[-1.4, -.75], [1.4, -.75], [-1.4, .75], [1.4, .75]]) g.add(at(box(.1, .9, .1, mat(DARK)), x, .55, z));
  const paddle = new THREE.Group();
  paddle.add(cyl(.42, .42, .06, mat(0xD9463E), 16)); paddle.add(at(box(.14, .06, .5, mat(WOOD)), 0, 0, .6));
  paddle.rotation.x = -.5;
  g.add(at(paddle, 1, 1.25, .5));
  return g;
}
function pickleballCourt(color){
  const g = new THREE.Group();
  g.add(at(box(9, .12, 5.4, mat(0x3F8FBF)), 0, .06, 0));
  g.add(at(box(2.8, .13, 5.4, mat(color)), 0, .065, 0));                         // «kitchen»
  for (const z of [-2.62, 2.62]) g.add(at(box(9, .14, .1, mat(WHITE)), 0, .07, z));
  for (const x of [-4.45, 4.45, -1.4, 1.4]) g.add(at(box(.1, .14, 5.4, mat(WHITE)), x, .07, 0));
  for (const x of [-2.95, 2.95]) g.add(at(box(3, .14, .1, mat(WHITE)), x, .07, 0));
  g.add(at(box(.06, .95, 5.8, mat(WHITE, { transparent: true, opacity: .85 })), 0, .6, 0));   // rete
  for (const z of [-2.9, 2.9]) g.add(at(cyl(.08, .08, 1.1, mat(DARK), 6), 0, .55, z));
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.3, 1), mat(color));
  g.add(at(ball, 2.4, 1.5, .8));
  g.userData.bob = ball;
  return g;
}
function golfGreen(color){
  const g = new THREE.Group();
  const hill = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 8, 0, Math.PI*2, 0, Math.PI/2), mat(color));
  hill.scale.set(1, .22, .8);
  g.add(hill);
  g.add(at(cyl(1.3, 1.3, .05, mat(0xE9D9A6), 14), -2.6, .62, 1.2));              // bunker
  g.add(at(cyl(.05, .05, 2.4, mat(WHITE), 6), .6, 2.2, 0));
  const flag = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, -.3, 0), new THREE.Vector3(0, -.6, 0)]), new THREE.MeshBasicMaterial({ color: 0xE04A4A, side: THREE.DoubleSide }));
  g.add(at(flag, .65, 3.38, 0));
  g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(.16, 1), mat(WHITE)), 1.6, 1.12, .9));
  g.add(at(cyl(2.2, 2.2, .06, mat(0x6FC3E8), 18), 3.6, .05, -2.6));              // laghetto
  return g;
}
const BUILDERS = { bowling: bowlingHall, 'table-tennis': tableTennisPavilion, pickleball: pickleballCourt, golf: golfGreen };

export function createHub3d({ canvas, games, reducedMotion = false }){
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 45, 95);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 200);
  scene.add(new THREE.HemisphereLight(0xFFFFFF, 0x8FB08A, 1.15));
  const sun = new THREE.DirectionalLight(0xFFF2D6, 1.5); sun.position.set(12, 22, 8); scene.add(sun);

  // terreno, piazza, vialetti
  const ground = new THREE.Mesh(new THREE.CircleGeometry(120, 48), mat(GRASS)); ground.rotation.x = -Math.PI/2; scene.add(ground);
  const lawn = new THREE.Mesh(new THREE.RingGeometry(RING - 7, RING + 8, 48), mat(GRASS_2)); lawn.rotation.x = -Math.PI/2; lawn.position.y = .01; scene.add(lawn);
  scene.add(at(cyl(5.2, 5.2, .16, mat(PLAZA), 28), 0, .08, 0));
  scene.add(at(cyl(1.1, 1.3, .5, mat(WHITE), 16), 0, .3, 0));
  scene.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(.8, 1), mat(0x6FC3E8)), 0, 1.1, 0));     // fontana
  const venues = games.map((g, i) => {
    const a = -Math.PI/2 + (i - (games.length - 1)/2)*(Math.PI*2/Math.max(4, games.length))*.82;       // ventaglio davanti alla piazza
    const x = Math.cos(a)*RING, z = Math.sin(a)*RING;
    const node = (BUILDERS[g.id] || (c => at(box(4, 3, 4, mat(c)), 0, 1.5, 0)))(new THREE.Color(g.color).getHex());
    node.position.set(x, 0, z);
    node.rotation.y = Math.atan2(-x, -z);                                          // guarda verso la piazza
    node.traverse(o => { o.userData.venue = i; });
    scene.add(node);
    const path = box(1.6, .05, RING - 9, mat(PATH)); path.position.set(x*.55, .03, z*.55); path.rotation.y = Math.atan2(x, z); scene.add(path);
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.4, 6.9, 40), new THREE.MeshBasicMaterial({ color: g.color, transparent: true, opacity: 0 }));
    ring.rotation.x = -Math.PI/2; ring.position.set(x, .04, z); scene.add(ring);
    return { game: g, node, ring, pos: new THREE.Vector3(x, 0, z), angle: a };
  });
  // alberi e nuvole, sempre negli stessi posti (niente casualità: l'hub è un luogo, si impara)
  for (let i = 0; i < 26; i++){
    const a = i*2.399963, r = 27 + (i*7 % 13);
    scene.add(at(tree(1 + (i % 3)*.25), Math.cos(a)*r, 0, Math.sin(a)*r));
  }
  const clouds = [];
  for (let i = 0; i < 7; i++){
    const c = new THREE.Group();
    for (let k = 0; k < 3; k++) c.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 - k*.3, 0), mat(0xFFFFFF)), k*1.7 - 1.7, k % 2 ? .4 : 0, 0));
    c.position.set(-50 + i*17, 17 + (i % 3)*3, -32 - (i % 4)*7);
    clouds.push(c); scene.add(c);
  }

  // camera: dalla piazza verso l'impianto scelto; overview dall'alto; tuffo quando si entra
  const cam = { pos: new THREE.Vector3(0, 46, 38), look: new THREE.Vector3(0, 0, -6) };
  const from = { pos: cam.pos.clone(), look: cam.look.clone() }, to = { pos: cam.pos.clone(), look: cam.look.clone() };
  let t0 = 0, dur = 0, selected = -1, visible = true, raf = 0, onArrive = null;
  const ease = k => (k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3)/2);
  function fly(pos, look, ms, done = null){
    from.pos.copy(cam.pos); from.look.copy(cam.look); to.pos.copy(pos); to.look.copy(look);
    t0 = performance.now(); dur = reducedMotion ? 0 : ms; onArrive = done;
  }
  function viewOf(v, dive = false){
    const dir = v.pos.clone().setY(0).normalize();
    const pos = v.pos.clone().sub(dir.clone().multiplyScalar(dive ? 5 : 20)).setY(dive ? 2 : 6.6);
    // si guarda sotto l'impianto: così sta nella metà alta dello schermo e il nome ha posto sotto
    return { pos, look: v.pos.clone().setY(dive ? 1.4 : -.8) };
  }
  function select(i, ms = 850){
    if (i === selected || !venues[i]) return;
    selected = i;
    const v = viewOf(venues[i]);
    fly(v.pos, v.look, ms);
  }
  function overview(){ selected = -1; fly(new THREE.Vector3(0, 46, 38), new THREE.Vector3(0, 0, -6), 900); }
  /** tuffo nell'impianto scelto: la promessa si risolve all'arrivo */
  function dive(){
    return new Promise(ok => { const v = viewOf(venues[selected], true); fly(v.pos, v.look, 600, ok); if (reducedMotion) ok(); });
  }
  function back(){ if (venues[selected]){ const v = viewOf(venues[selected]); fly(v.pos, v.look, 700); } }

  function resize(){
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w/h; camera.fov = w/h < 1 ? 62 : 42;                          // schermi verticali: campo più largo
    camera.updateProjectionMatrix();
  }
  function frame(now){
    raf = requestAnimationFrame(frame);
    if (!visible) return;
    const k = dur ? Math.min(1, (now - t0)/dur) : 1, e = ease(k);
    cam.pos.lerpVectors(from.pos, to.pos, e); cam.look.lerpVectors(from.look, to.look, e);
    if (k >= 1 && onArrive){ const f = onArrive; onArrive = null; f(); }
    const sway = reducedMotion ? 0 : Math.sin(now/2600)*.35;
    camera.position.set(cam.pos.x + sway, cam.pos.y + (reducedMotion ? 0 : Math.sin(now/3100)*.12), cam.pos.z);
    camera.lookAt(cam.look);
    venues.forEach((v, i) => {
      const on = i === selected;
      v.ring.material.opacity += ((on ? .9 : 0) - v.ring.material.opacity)*.12;
      if (!reducedMotion){
        v.ring.scale.setScalar(on ? 1 + Math.sin(now/420)*.025 : 1);
        if (v.node.userData.bob) v.node.userData.bob.position.y = 1.2 + Math.abs(Math.sin(now/380))*1.1;
      }
    });
    if (!reducedMotion) clouds.forEach((c, i) => { c.position.x += .004 + i*.0006; if (c.position.x > 70) c.position.x = -70; });
    renderer.render(scene, camera);
  }
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  /** indice dell'impianto sotto il puntatore (coordinate del client), o -1 */
  function pick(clientX, clientY){
    const r = canvas.getBoundingClientRect();
    ptr.set((clientX - r.left)/r.width*2 - 1, -((clientY - r.top)/r.height*2 - 1));
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(venues.map(v => v.node), true)[0];
    return hit ? hit.object.userData.venue ?? -1 : -1;
  }
  resize();
  raf = requestAnimationFrame(frame);
  return {
    select, overview, dive, back, pick, resize,
    get selected(){ return selected; },
    /** quando un gioco è aperto l'hub non disegna (niente lavoro per la scheda grafica) */
    setVisible(v){ visible = v; },
    dispose(){ cancelAnimationFrame(raf); scene.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); renderer.dispose(); },
  };
}
