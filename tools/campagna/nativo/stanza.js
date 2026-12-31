// Una stanza di sera vista da chi gioca: la TV accesa sopra, il telefono nella mano sinistra sotto, il dito della destra che tocca.
// Gli schermi sono le registrazioni vere (scena.js). Stanza e mani sono disegnate qui, in codice: nessuna foto, nessuna immagine
// generata. Le mani sono un volume di capsule fuse tra loro (distanza con segno), trasformato in una superficie liscia.
import * as S from './scena.js';
const { THREE, scene, cam, PW, PH, TVW, TVH, lerp, clamp, seg, io, out, rnd } = S;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- da capsule fuse a superficie ----------
/** pezzi: [x0,y0,z0,r0, x1,y1,z1,r1, fusione]. passo: lato dei cubetti. */
function carne(pezzi, passo = .013){
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const p of pezzi) for (const [o, r] of [[0, p[3]], [4, p[7]]]) for (let i = 0; i < 3; i++){ lo[i] = Math.min(lo[i], p[o + i] - r - .05); hi[i] = Math.max(hi[i], p[o + i] + r + .05); }
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / passo) + 1), [nx, ny, nz] = n;
  const d = (x, y, z) => {
    let s = 9; for (const [ax, ay, az, ra, bx, by, bz, rb, k = .03] of pezzi){
      const ux = bx - ax, uy = by - ay, uz = bz - az, h = clamp(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz || 1));
      const q = Math.hypot(x - ax - ux * h, y - ay - uy * h, z - az - uz * h) - lerp(ra, rb, h), m = Math.max(k - Math.abs(s - q), 0) / k; s = Math.min(s, q) - m * m * k * .25; }
    return s; };
  const F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = d(lo[0] + i * passo, lo[1] + j * passo, lo[2] + k * passo);
  const pos = [], idx = [], cella = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++){
    let c = 0, x = 0, y = 0, z = 0; const v = (a, b, e) => F[id(i + a, j + b, k + e)];
    const lato = (a, b) => { const p = v(...a), q = v(...b); if ((p < 0) === (q < 0)) return; const t = p / (p - q); x += lerp(a[0], b[0], t); y += lerp(a[1], b[1], t); z += lerp(a[2], b[2], t); c++; };
    for (const [u, w] of [[0, 0], [0, 1], [1, 0], [1, 1]]){ lato([0, u, w], [1, u, w]); lato([u, 0, w], [u, 1, w]); lato([u, w, 0], [u, w, 1]); }
    if (c){ cella[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / c) * passo, lo[1] + (j + y / c) * passo, lo[2] + (k + z / c) * passo); }
  }
  const quad = (a, b, c, e, giro) => { if (giro) idx.push(a, b, c, a, c, e); else idx.push(a, c, b, a, e, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++){
    const p = F[id(i, j, k)] < 0;
    if (p !== F[id(i + 1, j, k)] < 0) quad(cella[id(i, j - 1, k - 1)], cella[id(i, j, k - 1)], cella[id(i, j, k)], cella[id(i, j - 1, k)], p);
    if (p !== F[id(i, j + 1, k)] < 0) quad(cella[id(i - 1, j, k - 1)], cella[id(i - 1, j, k)], cella[id(i, j, k)], cella[id(i, j, k - 1)], p);
    if (p !== F[id(i, j, k + 1)] < 0) quad(cella[id(i - 1, j - 1, k)], cella[id(i, j - 1, k)], cella[id(i, j, k)], cella[id(i - 1, j, k)], p);
  }
  const nor = new Float32Array(pos.length), e = passo * .6;
  for (let i = 0; i < pos.length; i += 3){ const [x, y, z] = pos.slice(i, i + 3), a = d(x + e, y, z) - d(x - e, y, z), b = d(x, y + e, z) - d(x, y - e, z), c = d(x, y, z + e) - d(x, y, z - e), l = Math.hypot(a, b, c) || 1; nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const catena = (punti, k) => punti.slice(1).map((p, i) => [...punti[i], ...p, k]);
const pelle = new THREE.MeshPhysicalMaterial({ color: 0xc88a68, roughness: .58, sheen: .5, sheenColor: new THREE.Color(0xff8a60), sheenRoughness: .5, side: THREE.DoubleSide });
const unghia = new THREE.MeshPhysicalMaterial({ color: 0xe0a68c, roughness: .3, clearcoat: .4 });
const lana = (() => { // una manica di maglia a coste
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 256; i++){ const k = .5 + .5 * Math.sin(i / 256 * Math.PI * 2 * 8); x.fillStyle = `rgb(${60 + k * 150},${60 + k * 150},${60 + k * 150})`; x.fillRect(i, 0, 1, 64); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 1); return new THREE.MeshStandardMaterial({ color: 0xa8382c, roughness: .95, bumpMap: t, bumpScale: 3, map: t }); })();
function manica(g, a, b, r0, r1){ const A = V(...a), B = V(...b), l = A.distanceTo(B), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, l, 48, 1, true), lana); m.material.side = THREE.DoubleSide; m.position.copy(A).lerp(B, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); g.add(m);
  const o = new THREE.Mesh(new THREE.TorusGeometry(r0 * .985, .022, 12, 48), lana); o.position.copy(A); o.quaternion.setFromUnitVectors(V(0, 0, 1), B.clone().sub(A).normalize()); g.add(o); }
function ung(g, p, verso, su, w = .026, h = .032){ const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), unghia); const z = V(...verso).normalize(), y = V(...su).addScaledVector(z, -V(...su).dot(z)).normalize(), x = y.clone().cross(z); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); m.scale.set(w, h, .009); m.position.set(...p); g.add(m); }

/** La mano sinistra che regge il telefono: sta nel gruppo del telefono, nelle sue misure. */
export function regge(tel){
  const g = new THREE.Group(), P = [];
  for (const [y, r, lungo] of [[.07, .042, .006], [-.045, .044, .0], [-.155, .042, .008], [-.25, .036, .02]]) P.push(...catena([[-.02, y - .1, -.15, .06], [.15, y - .01, -.16, r + .006], [.262 - lungo, y, -.09, r + .002], [.262 - lungo, y + .006, -.01, r], [.216 - lungo * .5, y + .012, .035, r - .006]], .02));
  P.push(...catena([[-.05, -.2, -.17, .12], [-.03, -.42, -.19, .125], [-.08, -.72, -.2, .098], [-.14, -1.2, -.24, .11]], .09));       // palmo e polso
  P.push(...catena([[-.1, -.4, -.14, .1], [-.225, -.24, -.075, .068], [-.262, -.06, -.012, .05], [-.222, .075, .04, .04]], .05));      // pollice
  g.add(new THREE.Mesh(carne(P), pelle)); ung(g, [-.226, .075, .077], [-.25, .1, 1], [.28, 1, 0], .025, .034); manica(g, [-.082, -.7, -.205], [-.45, -3, -.4], .128, .24); tel.g.add(g); return g;
}
/** La mano destra: la punta dell'indice è nell'origine del gruppo. */
export function indica(tel){
  const g = new THREE.Group(), P = [];
  P.push(...catena([[.004, -.012, .034, .031], [.035, -.085, .085, .038], [.095, -.2, .15, .042], [.215, -.37, .165, .052]], .02));   // indice
  for (const [dx, dy, r] of [[.075, -.02, .044], [.145, -.065, .042], [.205, -.125, .036]]) P.push(...catena([[.225 + dx, -.375 + dy, .15 - dx * .15, .052], [.13 + dx, -.235 + dy, .115 - dx * .2, r], [.12 + dx, -.28 + dy, .035, r - .003], [.165 + dx, -.36 + dy, .035, r - .006]], .016));
  P.push(...catena([[.235, -.41, .13, .075], [.36, -.62, .13, .1], [.5, -.86, .14, .088], [.72, -1.25, .15, .1]], .07), ...catena([[.41, -.52, .1, .06], [.42, -.66, .11, .095]], .07));
  P.push(...catena([[.3, -.62, .08, .07], [.16, -.5, .05, .05], [.115, -.36, .055, .04]], .04));                                         // pollice
  g.add(new THREE.Mesh(carne(P), pelle)); ung(g, [.018, -.02, .066], [-.1, .52, 1], [-.35, 1, -.4], .02, .027); manica(g, [.5, -.86, .14], [1.75, -3.1, .2], .122, .24); tel.g.add(g); return g;
}

// ---------- la stanza ----------
export function stanza({ seme = 4 } = {}){
  for (const o of [...scene.children]) if (o.isMesh || o.isLight) scene.remove(o);
  scene.environmentIntensity = .035; scene.background = new THREE.Color(0x050403);
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), new THREE.MeshStandardMaterial({ color: 0x8f7a63, roughness: .95 })); muro.position.set(0, 1, -.9); scene.add(muro);
  const legno = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'), r = rnd(3); x.fillStyle = '#6b4327'; x.fillRect(0, 0, 1024, 256); for (let i = 0; i < 260; i++){ x.strokeStyle = `rgba(${r() < .5 ? '30,15,6' : '150,100,62'},${.05 + r() * .12})`; x.lineWidth = 1 + r() * 3; const y = r() * 256; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(340, y + r() * 14 - 7, 680, y + r() * 14 - 7, 1024, y + r() * 8 - 4); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: .55 }); })();
  const mobile = new THREE.Mesh(new THREE.BoxGeometry(6, .07, .8), legno); mobile.position.set(0, .03, -.45); scene.add(mobile);
  const sotto = new THREE.Mesh(new THREE.BoxGeometry(6, 1.7, .7), new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: .7 })); sotto.position.set(0, -.86, -.5); scene.add(sotto);
  const fessura = new THREE.MeshBasicMaterial({ color: 0x080503 }), pomo = new THREE.MeshStandardMaterial({ color: 0xb98a4a, roughness: .35, metalness: .8 });
  for (const x of [-1.05, 1.05]){ const f = new THREE.Mesh(new THREE.PlaneGeometry(.014, 1.6), fessura); f.position.set(x, -.86, -.148); scene.add(f); for (const d of [-.12, .12]){ const m = new THREE.Mesh(new THREE.SphereGeometry(.028, 20, 14), pomo); m.position.set(x + d, -.62, -.13); scene.add(m); } }
  const terra = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: .9 })); terra.rotation.x = -1.15; terra.position.set(0, -2.75, .4); scene.add(terra);
  // le luci dell'albero, fuori fuoco, in un angolo
  const r = rnd(seme), B = []; for (let i = 0; i < 26; i++){ const m = new THREE.Mesh(new THREE.CircleGeometry(.05 + r() * .045, 32), new THREE.MeshBasicMaterial({ color: ['#ffb347', '#ffd58a', '#ff7a4a', '#ffca6a'][i % 4], transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false })); const h = r(); m.position.set(-1.62 + (r() - .3) * lerp(.75, .1, h), lerp(1.75, 3.1, h), -.8); m.userData = { f: r() * 6, o: .1 + r() * .22 }; scene.add(m); B.push(m); }
  const amb = new THREE.AmbientLight(0xffc890, .07), calda = new THREE.PointLight(0xffa860, 1.1, 6, 1.6), daTv = new THREE.PointLight(0xffffff, 3, 7, 1.4), daTel = new THREE.PointLight(0xffffff, .75, 2.4, 1.6); calda.position.set(-1.7, 2.7, .2); scene.add(amb, calda, daTv, daTel);
  const taglio = new THREE.DirectionalLight(0xffb070, .42); taglio.position.set(3, 1.5, 3); scene.add(taglio);
  const C = document.createElement('canvas'); C.width = C.height = 4; const cx = C.getContext('2d', { willReadFrequently: true });
  const media = (s, su) => { cx.drawImage(s.x.canvas, 0, 0, 4, 4); const d = cx.getImageData(0, 0, 4, 4).data; let a = 0, b = 0, c = 0; for (let i = 0; i < 64; i += 4){ a += d[i]; b += d[i + 1]; c += d[i + 2]; } su.setRGB(a / 4080, b / 4080, c / 4080, THREE.SRGBColorSpace); return su; };
  // la grana del telefono che riprende al buio
  const gr = document.createElement('canvas'); gr.width = gr.height = 256; { const x = gr.getContext('2d'), im = x.createImageData(256, 256), q = rnd(8); for (let i = 0; i < im.data.length; i += 4){ const v = q() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); }
  const grana = document.createElement('div'); grana.style.cssText = `position:absolute;inset:0;pointer-events:none;opacity:.055;mix-blend-mode:screen;background:url(${gr.toDataURL()})`; document.body.insertBefore(grana, document.getElementById('fine'));
  return { daTv, daTel, calda, muovi(t, tv, tel, sTv, sTel){
    for (const m of B) m.material.opacity = m.userData.o * (.8 + .2 * Math.sin(t * 1.7 + m.userData.f));
    tv.g.updateWorldMatrix(true, false); daTv.position.setFromMatrixPosition(tv.g.matrixWorld); daTv.position.z += .75; daTv.position.y -= .2; media(sTv, daTv.color); media(sTel, daTel.color); daTel.position.copy(S.nelMondo(tel.g, .05, .1, .34));
    const k = Math.floor(t * 24); grana.style.backgroundPosition = `${(k * 97) % 256}px ${(k * 57) % 256}px`;
  } };
}
/** La camera in mano a chi riprende: un respiro lento e un tremito piccolo. */
export function aMano(t, z = 11, k = 1){
  const x = (Math.sin(t * .83) * .035 + Math.sin(t * 2.1 + 1) * .012 + Math.sin(t * 5.3) * .003) * k, y = (Math.cos(t * .71) * .03 + Math.sin(t * 1.7 + 2) * .012 + Math.sin(t * 6.1) * .003) * k;
  cam.position.set(x, y, z); cam.lookAt(x * .35, y * .35, 0); cam.rotateZ((Math.sin(t * .6) * .006 + Math.sin(t * 1.9) * .002) * k);
}
