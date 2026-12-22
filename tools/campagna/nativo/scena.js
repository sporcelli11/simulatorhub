// La scena dei Reel «Stai già giocando»: le registrazioni vere (registra.mjs) dentro TV e telefoni, un mondo di luci per
// ogni gioco, parole che si muovono. Aggiunge a movimento/lib.js (modelli, parole, chiusura) gli schermi che si muovono,
// gli ingrandimenti presi dallo schermo vero, le particelle e la camera. Niente qui disegna una schermata di gioco.
import * as D from './lib.js';
export * from './lib.js';
const { THREE, scene, cam, renderer, W, H, PI, clamp, lerp, seg, io, out, rnd, piano, SUONI } = D;

/** Un blocco di parole (lib.js) che sta sempre dentro il margine: se una riga è troppo lunga, si rimpicciolisce tutto. */
export function blocco(righe, o){
  const g = D.blocco(righe, o); let w = 0; for (const m of g.children) w = Math.max(w, Math.abs(m.userData.x) + m.userData.w / 2);
  const max = 1.36 * (10.6 - (o.z ?? .9)) / 10.6 / w; if (o.misura > max) g.scale.setScalar(max); return g;
}

// ---------- registrazioni ----------
const attese = [];   // ogni schermo aggiunge qui il fotogramma da caricare: pagina() li aspetta prima di disegnare
export async function film(dir){
  const meta = await (await fetch(`reg/${dir}/meta.json`)).json();
  const ev = (cosa, i = 0) => meta.eventi.filter((e) => e.cosa === cosa).at(i);
  return { meta, ev, t: (cosa, i = 0) => ev(cosa, i).t, schermo: (nome, larga) => schermo(dir, nome, meta.schermi[nome], larga) };
}
function schermo(dir, nome, quadri, larga){
  const tel = nome !== 'tv', w = larga || (tel ? 800 : 2400), h = Math.round(tel ? w * 860 / 400 : w * 9 / 16);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { alpha: false }); x.imageSmoothingQuality = 'high';
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  let ora = null; const cache = new Map();
  const prendi = (f) => { if (!cache.has(f)){ cache.set(f, fetch(`reg/${dir}/${nome}/${f}`).then((r) => r.blob()).then((b) => createImageBitmap(b))); if (cache.size > 6){ const k = cache.keys().next().value; cache.get(k).then((b) => b.close()); cache.delete(k); } } return cache.get(f); };
  return { tex, w, h, quadri, x,
    /** Mostra il fotogramma dell'ora di gioco t (l'ultimo preso prima di t). */
    a(t){
      let lo = 0, hi = quadri.length - 1; while (lo < hi){ const m = (lo + hi + 1) >> 1; if (quadri[m].t <= t) lo = m; else hi = m - 1; }
      const f = quadri[lo].file; if (f === ora) return; ora = f;
      attese.push(prendi(f).then((b) => { x.drawImage(b, 0, 0, w, h); tex.needsUpdate = true; }));
    } };
}
/** Da ora del Reel a ora della partita: chiavi [reel, partita], lineare tra l'una e l'altra (tagli e accelerazioni). */
export const orologio = (keys) => (t) => D.kf(t, keys, (k) => k);

// ---------- mondo ----------
/** Fondo a tre colori, file di lampadine e particelle ('neve', 'polvere', 'coriandoli'). Copre il feltro di lib.js. */
export function mondo({ col = ['#16786B', '#0E5A4F', '#062e29'], lucine = 2, lampada = '#FFC871', particelle = 'polvere', quante = 90, seme = 5 }){
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d');
  const g = x.createRadialGradient(256, 430, 0, 256, 470, 620); g.addColorStop(0, col[0]); g.addColorStop(.52, col[1]); g.addColorStop(1, col[2]); x.fillStyle = g; x.fillRect(0, 0, 512, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(6, 10), new THREE.MeshBasicMaterial({ map: t })); muro.position.z = -1.18; scene.add(muro);
  const alone = macchia(lampada), r = rnd(seme), luci = [];
  for (let f = 0; f < lucine; f++){
    const y0 = 3.3 - f * .22, n = 11, pts = [];
    for (let i = 0; i <= n; i++){ const k = i / n, px = lerp(-2.2, 2.2, k), arco = Math.abs(Math.sin((k * 2 + f * .5) * PI)); pts.push(new THREE.Vector3(px, y0 - arco * .34 + .1, -.95 + f * .05)); }
    const cavo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, .006, 6), new THREE.MeshBasicMaterial({ color: 0x160d08 })); scene.add(cavo);
    for (const p of pts){
      const l = new THREE.Mesh(new THREE.SphereGeometry(.036, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1cf })); l.position.copy(p); l.position.y -= .05; scene.add(l);
      const a = new THREE.Mesh(new THREE.PlaneGeometry(.46, .46), new THREE.MeshBasicMaterial({ map: alone, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); a.position.copy(l.position); a.position.z += .04; scene.add(a);
      luci.push({ l, a, f: r() * 6.28, v: .7 + r() });
    }
  }
  // particelle: la posizione è una funzione del tempo, così ogni fotogramma si può disegnare da solo
  const P = []; const fiocco = macchia('#ffffff');
  for (let i = 0; i < quante; i++){
    const cori = particelle === 'coriandoli', geo = cori ? new THREE.PlaneGeometry(.07, .045) : new THREE.PlaneGeometry(.09, .09);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(cori ? { color: ['#F2B33D', '#FFF8EA', '#C8362B', '#2A9D8F'][i % 4], side: THREE.DoubleSide, transparent: true } : { map: fiocco, transparent: true, depthWrite: false, opacity: particelle === 'neve' ? .75 : .25, blending: THREE.AdditiveBlending }));
    m.userData = { x: lerp(-2, 2, r()), y: r(), z: lerp(-.9, 2.2, r()), v: lerp(.05, .13, r()) * (cori ? 2.2 : 1), f: r() * 6.28, s: lerp(.4, 1.3, r()) }; m.renderOrder = m.userData.z > .8 ? 58 : 0; scene.add(m); P.push(m);
  }
  let battito = [];
  return { muro, luci, P, batti: (l) => { battito = l; }, muovi(t){
    const colpo = battito.reduce((m, b) => t >= b ? Math.max(m, Math.exp(-(t - b) * 5)) : m, 0);
    for (const { a, f, v } of luci){ a.material.opacity = .42 + .16 * Math.sin(t * v * 2 + f) + colpo * .35; a.scale.setScalar(1 + colpo * .35); }
    for (const m of P){ const u = m.userData, k = particelle === 'polvere' ? (u.y + t * u.v * .35) % 1 : 1 - (u.y + t * u.v) % 1; m.position.set(u.x + Math.sin(t * .8 + u.f) * .16, lerp(-3.2, 3.2, k), u.z); m.scale.setScalar(u.s); if (particelle === 'coriandoli') m.rotation.set(t * 3 * u.s + u.f, t * 2 + u.f, u.f); }
  } };
}
export function macchia(col){ const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, col); g.addColorStop(.18, col + 'aa'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---------- TV, telefoni, ingrandimenti ----------
/** Una TV con lo schermo registrato e la sua luce sul muro. */
export function tv(s, luceCol = '#2fa58d'){
  const o = D.creaTv([s.tex]); const a = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.6), new THREE.MeshBasicMaterial({ map: macchia(luceCol), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); a.position.z = -.3; o.g.add(a); o.alone = a; return o;
}
export const telefono = (s) => D.creaTelefono([s.tex]);
/** Un pezzo dello schermo vero, ritagliato e ingrandito: x, y, w, h nei punti dello schermo (1600×900 la TV, 400×860 il telefono). */
export function lente(s, x, y, w, h, larga, r = .04){
  const tel = s.h > s.w, LW = tel ? 400 : 1600, LH = tel ? 860 : 900, alta = larga * h / w;
  const g = new THREE.Group(), m = new THREE.Mesh(piano(larga, alta, r, [x / LW, 1 - (y + h) / LH, (x + w) / LW, 1 - y / LH]), new THREE.MeshBasicMaterial({ map: s.tex, transparent: true }));
  const b = new THREE.Mesh(piano(larga + .05, alta + .05, r + .02), new THREE.MeshBasicMaterial({ color: 0xFFF8EA, transparent: true })); b.position.z = -.004;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(larga * 1.5, alta * 1.5), new THREE.MeshBasicMaterial({ map: macchia('#000000'), transparent: true, opacity: .55, depthWrite: false })); o.position.set(.03, -.08, -.02);
  b.renderOrder = 30; m.renderOrder = 31; o.renderOrder = 29; for (const k of [m, b, o]) k.material.depthTest = false;
  const uv0 = m.geometry.attributes.uv.array.slice();
  // sposta la finestra in giù di dy punti (lo schermo vero si muove, la lente lo segue)
  const segui = (dy) => { const u = m.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, uv0[i * 2 + 1] - dy / LH); u.needsUpdate = true; };
  g.add(o, b, m); scene.add(g); return { g, m, b, o, alta, segui, forza(k){ m.material.opacity = b.material.opacity = k; o.material.opacity = k * .55; g.visible = k > 0; } };
}
/** Una targa gialla (o del colore dato) con la scritta scura: per i nomi e le cose da fare. */
export function targa(testo, { fondo = '#F2B33D', scritta = '#10231d', px = 96 } = {}){
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = `800 ${px}px P`; const w = Math.ceil(x.measureText(testo).width) + px * 1.1, h = px * 1.7; c.width = w; c.height = h;
  const y = c.getContext('2d'); y.fillStyle = fondo; y.beginPath(); y.roundRect(0, 0, w, h, h / 2); y.fill(); y.font = `800 ${px}px P`; y.fillStyle = scritta; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(testo, w / 2, h * .53);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / h, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); m.renderOrder = 62; m.visible = false; scene.add(m);
  return { m, entra(t, da, a, xx, yy, s, z = 1){ const k = D.back(seg(t, da, da + .32)), u = seg(t, a, a + .16); m.visible = t > da && u < 1; m.position.set(xx, yy, z); m.scale.setScalar(Math.max(.001, s * k * (1 - u))); m.rotation.z = (1 - k) * .35; } };
}
/** Un conto alla rovescia ad anello: k da 1 (pieno) a 0. */
export function anelloTempo(r = .3){
  const g = new THREE.Group(); scene.add(g); const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); m.renderOrder = 61; g.add(m); g.visible = false;
  return { g, segna(k, testo, rosso = false){ x.clearRect(0, 0, 512, 512); x.fillStyle = 'rgba(6,30,26,.82)'; x.beginPath(); x.arc(256, 256, 236, 0, 7); x.fill(); x.lineWidth = 38; x.lineCap = 'round'; x.strokeStyle = 'rgba(255,248,234,.18)'; x.beginPath(); x.arc(256, 256, 214, 0, 7); x.stroke(); x.strokeStyle = rosso ? '#FF6A55' : '#FFC83D'; x.beginPath(); x.arc(256, 256, 214, -PI / 2, -PI / 2 + 2 * PI * k); x.stroke(); x.fillStyle = '#FFF8EA'; x.font = '800 260px P'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(testo, 256, 275); t.needsUpdate = true; } };
}
/** Coriandoli che scoppiano a t0 dal punto dato. */
export function scoppio(t0, x0, y0, n = 70, seme = 9, z0 = .6){
  const r = rnd(seme), P = []; for (let i = 0; i < n; i++){ const m = new THREE.Mesh(new THREE.PlaneGeometry(.075, .05), new THREE.MeshBasicMaterial({ color: ['#F2B33D', '#FFF8EA', '#C8362B', '#2A9D8F', '#FFD978'][i % 5], side: THREE.DoubleSide, transparent: true, depthTest: false })); m.renderOrder = 57; const an = lerp(.12, .88, r()) * PI, v = lerp(2.2, 5.4, r()); m.userData = { vx: Math.cos(an) * v * .62, vy: Math.sin(an) * v, vz: lerp(-.5, 1.6, r()), g: r() * 9, s: lerp(.6, 1.4, r()) }; m.visible = false; scene.add(m); P.push(m); }
  return (t) => { const u = t - t0; for (const m of P){ m.visible = u > 0 && u < 2.2; if (!m.visible) continue; const q = m.userData, f = (1 - Math.exp(-u * 2.2)) / 2.2; m.position.set(x0 + q.vx * f, y0 + q.vy * f - 1.5 * u * u, z0 + q.vz * f); m.rotation.set(u * 7 + q.g, u * 5 + q.g, q.g); m.scale.setScalar(q.s); m.material.opacity = 1 - seg(u, 1.5, 2.2); } };
}
/** Lampo bianco sul taglio. */
const lampo = document.createElement('div'); lampo.style.cssText = 'position:absolute;inset:0;background:#FFF1CF;opacity:0;pointer-events:none'; document.body.insertBefore(lampo, document.getElementById('fine'));
export function lampi(t, tempi, forza = .55){ lampo.style.opacity = tempi.reduce((m, a) => t >= a ? Math.max(m, forza * Math.exp(-(t - a) * 11)) : m, 0).toFixed(3); }
/** Camera: dalla lista [t, x, y, z] (sguardo dritto), più una deriva appena visibile e i colpi. */
export function macchina(t, chiavi, colpi = []){
  const f = (i) => D.kf(t, chiavi.map((k) => [k[0], k[i], k[4]])); let u = 0; for (const a of colpi) if (t >= a) u += Math.exp(-(t - a) * 9);
  const x = f(1), y = f(2), z = f(3), d = z / 11; cam.position.set(x + Math.sin(t * .7) * .05 * d + Math.sin(t * 61) * u * .012, y + Math.cos(t * .5) * .04 * d + Math.cos(t * 53) * u * .014, z - u * .06); cam.lookAt(x, y, 0);
}
const buio = document.createElement('div'); buio.style.cssText = 'position:absolute;inset:0;opacity:0;pointer-events:none;background:radial-gradient(circle at 50% 42%,#16786B,#0C4136 55%,#072B24)'; document.body.insertBefore(buio, document.getElementById('fine'));
/** La chiusura di Desco: il feltro copre la scena con un cerchio che si apre, poi logo, nome, motto, indirizzo. */
export function chiudi(t, t0){ const k = io(seg(t, t0 - .35, t0 + .15)); buio.style.opacity = k > 0 ? 1 : 0; buio.style.clipPath = `circle(${k * 118}% at 50% 42%)`; D.chiusura(t, t0 + .05); }
export const scrivi = (id, testo) => { document.getElementById(id).textContent = testo; };

export async function pagina(frame, durata){
  window.DURATA = durata; window.SUONI = SUONI;
  window.frame = async (t) => { const dopo = frame(t); D.muoviBlocchi(t); while (attese.length) await Promise.all(attese.splice(0)); if (typeof dopo === 'function') dopo(); renderer.render(scene, cam); };
  await window.frame(0); window.PRONTO = true;
}
/** Un tocco sul telefono nel punto registrato: anello e puntino (il dito di chi gioca, mai un punto inventato). */
export function dito(tel, t, t0, e, col = 0xFFC83D){
  if (!tel.punto){ tel.punto = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthTest: false })); tel.punto.renderOrder = 51; tel.g.add(tel.punto); tel.punto.position.z = .013; tel.tocchi = 0; }
  tel.punto.material.opacity = 0; tel.an.material.opacity = 0;
  const k = seg(t, t0 - .4, t0 - .02), u = seg(t, t0, t0 + .45); if (t < t0 - .4 || u >= 1) return; const [x, y] = D.suTel(e.x, e.y);
  tel.punto.position.set(x, y, .013); tel.punto.scale.setScalar(lerp(.075, .034, io(k)) * (1 - u * .3)); tel.punto.material.opacity = .62 * Math.min(1, k * 2) * (1 - u);
  if (u > 0){ tel.an.position.set(x, y, .014); tel.an.scale.setScalar(lerp(.03, .16, out(u))); tel.an.material.opacity = 1 - u; }
}
