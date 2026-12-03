// Golf · il campo «Colle dei Cipressi»: tre buche originali (par 3, par 4, par 3) e il campo pratica. Puro (niente DOM).
// Ogni buca ha le sue coordinate: x verso destra, y in avanti (dal tee verso il green), in metri; il tee è nell'origine.
// La zona di gioco è piana (fisica 2,5D): le colline stanno fuori dai limiti e sono solo scena. Le superfici sono forme
// semplici: il fairway è una striscia attorno a una spezzata, green, bunker e acqua sono ellissi.

/** Ellisse: { x, y, rx, ry, rot (rad, facoltativo) } */
export function inEllipse(e, x, y, grow = 0){
  let dx = x - e.x, dy = y - e.y;
  if (e.rot){ const c = Math.cos(-e.rot), s = Math.sin(-e.rot); [dx, dy] = [dx*c - dy*s, dx*s + dy*c]; }
  const rx = e.rx + grow, ry = e.ry + grow;
  return rx > 0 && ry > 0 && (dx*dx)/(rx*rx) + (dy*dy)/(ry*ry) <= 1;
}

/** Distanza da una spezzata e mezza larghezza interpolata nel punto più vicino: { d, hw, u (0…1 lungo la spezzata) } */
export function nearPath(path, x, y){
  const pts = path.pts, hw = path.hw;
  let best = { d: Infinity, hw: 0, u: 0 };
  for (let i = 0; i < pts.length - 1; i++){
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], vx = bx - ax, vy = by - ay, l2 = vx*vx + vy*vy;
    const k = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax)*vx + (y - ay)*vy)/l2)) : 0;
    const d = Math.hypot(x - (ax + vx*k), y - (ay + vy*k));
    if (d < best.d){
      const w0 = Array.isArray(hw) ? hw[i] : hw, w1 = Array.isArray(hw) ? hw[i + 1] : hw;
      best = { d, hw: w0 + (w1 - w0)*k, u: (i + k)/(pts.length - 1) };
    }
  }
  return best;
}

export const TEE_R = 3.2;         // piazzola di partenza (m)

const hole = h => Object.freeze({ slope: { x: 0, y: 0 }, bunkers: [], water: [], ...h });

export const HOLES = Object.freeze([
  hole({
    id: 'laghetto', name: 'Il Laghetto', par: 3,
    tee: { x: 0, y: 0 }, pin: { x: 2, y: 132 },
    fairway: { pts: [[3, 16], [9, 60], [8, 104], [3, 118]], hw: [7, 8, 9, 8] },
    green: { x: 1, y: 131, rx: 13, ry: 11.5 },
    bunkers: [{ x: 19, y: 128, rx: 5.5, ry: 8, rot: -.25 }],
    water: [{ x: -15, y: 84, rx: 19, ry: 25, rot: .2 }],
    slope: { x: .012, y: -.006 },                       // il green scende piano verso destra e verso chi gioca
    bounds: { x0: -62, x1: 62, y0: -22, y1: 176 },
    wind: { speed: 1.5, deg: 70 },
    clubhouse: { x: 44, y: 172, rot: -.9 }, crowd: { x: -15, y: 136, rot: 1.2 },
    seed: 11,
  }),
  hole({
    id: 'cipressi', name: 'Il Viale dei Cipressi', par: 4,
    tee: { x: 0, y: 0 }, pin: { x: -5, y: 318 },
    fairway: { pts: [[0, 22], [5, 120], [3, 215], [-4, 298]], hw: [13, 17, 16, 12] },
    green: { x: -4, y: 317, rx: 14, ry: 12.5 },
    bunkers: [{ x: 25, y: 208, rx: 7.5, ry: 12, rot: .15 }, { x: -20, y: 300, rx: 6.5, ry: 5, rot: .5 }],
    water: [{ x: -36, y: 176, rx: 15, ry: 30, rot: -.12 }],
    slope: { x: -.01, y: -.008 },
    bounds: { x0: -66, x1: 66, y0: -22, y1: 362 },
    wind: { speed: 2.5, deg: 200 },
    clubhouse: { x: -56, y: 44, rot: .9 }, crowd: { x: 14, y: 322, rot: -1.3 },
    seed: 23,
  }),
  hole({
    id: 'collina', name: 'La Collina', par: 3,
    tee: { x: 0, y: 0 }, pin: { x: 6, y: 158 },
    fairway: { pts: [[0, 18], [1, 80], [3, 126]], hw: [8, 10, 9] },
    green: { x: 4, y: 156, rx: 12.5, ry: 13 },
    bunkers: [{ x: -7, y: 137, rx: 8, ry: 4.6, rot: .3 }, { x: 21, y: 160, rx: 4.6, ry: 8, rot: 0 }],
    water: [{ x: 33, y: 104, rx: 16, ry: 22, rot: -.3 }],
    slope: { x: .008, y: .011 },
    bounds: { x0: -62, x1: 64, y0: -22, y1: 202 },
    wind: { speed: 3, deg: 310 },
    clubhouse: { x: -50, y: 196, rot: 2.2 }, crowd: { x: -14, y: 160, rot: 1.35 },
    seed: 37,
  }),
]);

/** Campo pratica: un prato largo con i cartelli delle distanze e, a sinistra, un green per i colpi corti e i putt. */
export const RANGE = hole({
  id: 'pratica', name: 'Campo pratica', par: 0, range: true,
  tee: { x: 0, y: 0 }, pin: { x: -18, y: 62 },
  fairway: { pts: [[0, 10], [0, 250]], hw: [26, 34] },
  green: { x: -18, y: 62, rx: 10, ry: 9 },
  bunkers: [{ x: 22, y: 88, rx: 6, ry: 5 }],
  water: [],
  slope: { x: .008, y: 0 },
  bounds: { x0: -70, x1: 70, y0: -22, y1: 300 },
  wind: { speed: 1, deg: 90 },
  clubhouse: { x: 48, y: -30, rot: -2.4 }, crowd: null,
  marks: [50, 100, 150, 200],
  seed: 5,
});

/**
 * Stazioni del campo pratica: tre colpi per bastone, poi si passa al successivo. from = dove sta la palla,
 * target = dove si mira di base.
 */
export const STATIONS = Object.freeze([
  { club: 'i7', from: { x: 0, y: 0 }, target: { x: 0, y: 150 }, note: 'Colpo pieno' },
  { club: 'driver', from: { x: 0, y: 0 }, target: { x: 0, y: 220 }, note: 'Colpo lungo' },
  { club: 'pw', from: { x: 0, y: 0 }, target: { x: -18, y: 62 }, note: 'Verso il green' },
  { club: 'putter', from: { x: -17, y: 56 }, target: { x: -18, y: 62 }, note: 'Sul green' },
]);
export const STATION_SHOTS = 3;

/**
 * Superficie in un punto: 'water' | 'bunker' | 'green' | 'tee' | 'fairway' | 'rough' | 'out'.
 * Senza buca (null) tutto è fairway: serve per stimare le distanze dei bastoni.
 */
export function surfaceAt(h, x, y){
  if (!h) return 'fairway';
  const b = h.bounds;
  if (b && (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1)) return 'out';
  for (const w of h.water) if (inEllipse(w, x, y)) return 'water';
  for (const k of h.bunkers) if (inEllipse(k, x, y)) return 'bunker';
  if (inEllipse(h.green, x, y)) return 'green';
  if (Math.hypot(x - h.tee.x, y - h.tee.y) <= TEE_R) return 'tee';
  if (h.fairway){ const n = nearPath(h.fairway, x, y); if (n.d <= n.hw) return 'fairway'; }
  return 'rough';
}

export const distToPin = (h, x, y) => Math.hypot(h.pin.x - x, h.pin.y - y);
export const holeLength = h => Math.round(distToPin(h, h.tee.x, h.tee.y));

/** Vento della buca come vettore (m/s): deg = direzione VERSO cui soffia, 0 = in avanti (+y), 90 = verso destra (+x). */
export function windVector(w){
  if (!w || !(w.speed > 0)) return { x: 0, y: 0 };
  const a = w.deg*Math.PI/180;
  return { x: Math.sin(a)*w.speed, y: Math.cos(a)*w.speed };
}

/** Parole semplici per la superficie su cui sta la palla. */
export const SURFACE_TEXT = Object.freeze({
  tee: 'Partenza', fairway: 'Prato corto', rough: 'Erba alta', green: 'Green', bunker: 'Sabbia', water: 'Acqua', out: 'Fuori campo',
});

export const COURSE = Object.freeze({ name: 'Colle dei Cipressi', par: HOLES.reduce((n, h) => n + h.par, 0) });
