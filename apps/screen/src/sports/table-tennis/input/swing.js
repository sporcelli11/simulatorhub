// Tennis tavolo · dal gesto al colpo. Puro (niente DOM): tempo dello swing → voto e direzione, rotazione attorno alla
// verticale → dritto o rovescio, picco → forza (relativa al colpo tipico di chi gioca), rotazione del polso → effetto.
//
// Impostazione ripresa dal simulatore di tennis NATPF, dati di fiera (docs/riferimenti/audit-simulatore-tennis/:
// A1_telefono.md, A2_host_gesti.md §1.7 e §2.2-2.4, A5_evidenze_lezioni.md §3.3). Niente codice copiato: regole e numeri
// sono riscritti qui e adattati al tennis tavolo. Le lezioni applicate:
//  · le persone colpiscono IN ANTICIPO (84–91 % dei colpi, mediana +100…120 ms): lo swing in anticipo resta IN ATTESA e
//    la pallina parte quando arriva al punto di contatto; in ritardo si colpisce subito, finché la pallina è prendibile;
//  · la DIREZIONE viene dal tempo × lato del colpo (in fiera il tempo spiegava il rimbalzo molto meglio dell'orientamento
//    del telefono: rango 0,76–0,86 contro 0,35–0,46);
//  · il LATO (dritto/rovescio) è il verso della rotazione netta attorno alla verticale, non l'asse del telefono;
//  · la FORZA è relativa al colpo tipico di chi gioca, imparato giocando.

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// TUTTE LE COSTANTI DEL COLPO · scelte a tavolino partendo dai valori del tennis: DA VERIFICARE SU UN TELEFONO VERO (L2)
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Finestre di tempo. Secondi sull'orologio dello scambio; «scarto» = istante di contatto − istante dello swing (> 0: in anticipo). */
export const WINDOW = Object.freeze({
  // finestra della direzione: scarto corretto che porta la mira al massimo (tennis: 0,20 / 0,17 / 0,15 s)
  dirS: Object.freeze({ facile: .20, normale: .17, difficile: .15 }),
  // anticipo massimo accettato: oltre è uno swing a vuoto (tennis: 0,50 / 0,42 / 0,40 s; qui la pallina vola meno a lungo)
  earlyS: Object.freeze({ facile: .45, normale: .40, difficile: .36 }),
  // ritardo massimo: dopo il punto più alto si colpisce ancora per tanto, se la pallina non è già al secondo rimbalzo
  lateS: Object.freeze({ facile: .22, normale: .19, difficile: .16 }),
  // le finestre della direzione e del ritardo si moltiplicano per speedRef/velocità della pallina dopo il rimbalzo,
  // tra speedMin e speedMax (tennis: palle lente × 15/|vz| fino a × 1,8). 2,9 m/s = pallina tipica del livello Normale.
  speedRef: 2.9, speedMin: .75, speedMax: 1.4,
  lateEdgeS: .03,        // non si colpisce negli ultimi 30 ms prima del secondo rimbalzo
  centerU: .35,          // «Perfetto»: |t| ≤ 0,35 della finestra della direzione (tennis: ±0,35)
  anticipationS: .10,    // anticipo umano costante tolto allo scarto di uno swing con il telefono (tennis in fiera: 0,1 s)
  keyAnticipationS: .03, // tastiera e mouse: il gesto è un tasto, l'anticipo è molto più piccolo (ipotesi)
  // ritardo dello schermo (ms): chi gioca vede la pallina in ritardo di tanto, quindi tanto si AGGIUNGE allo scarto.
  // 0 finché non c'è una misura. Il tempo dello swing è l'istante del PICCO sul telefono (non l'arrivo del messaggio).
  latencyMs: 0,
  whiffCooldownMs: 160,  // dopo uno swing a vuoto, per tanto gli swing non contano (tennis: 0,16 s)
  serveEarlyS: .85,      // servizio: uno swing fino a tanto prima del punto più alto resta in attesa e serve
  staleMs: 600,          // un candidato arrivato oltre tanto dopo il suo picco non è più un colpo (tennis: 0,6 s)
});

/** Ritmo di chi gioca: mediana degli ultimi scarti (già tolto l'anticipo costante) × guadagno, da un minimo di colpi. */
export const RHYTHM = Object.freeze({ last: 8, from: 4, gain: .8, capS: .12 });

/** Direzione = tempo × lato. */
export const AIM = Object.freeze({
  natural: .1,           // a tempo perfetto il colpo va un poco incrociato (tennis: natural 0,1)
  pushSpan: .6,          // oltre la finestra della direzione la pallina è spinta in fuori: piena dopo altri 0,6 di finestra
  pushOut: .6,           // …fino a +60 % della mira massima (oltre il bordo: fuori di lato)
  pushMax: 1.5,
  bodyX: .05,            // lato sconosciuto: dritto se la pallina è dal lato della mano o entro 5 cm dal centro
});

/** Lato del colpo dal giroscopio: rotazione netta attorno alla verticale in una finestra attorno al picco. */
export const SIDE = Object.freeze({
  bufferMs: 1000,        // campioni tenuti
  spanRatio: .35,        // dal picco si va indietro e avanti finché la velocità resta ≥ 35 % del picco
  minTurnDeg: 4,         // rotazione netta minima
  minRatio: .2,          // rotazione netta / percorso totale minimo
  axisCos: .2,           // senza campioni attorno al picco: asse del picco · verticale, almeno tanto
  calmDps: 80, gTol: 1.5,// la verticale si corregge con accelG solo a telefono calmo (rotazione lenta, |accelG| ≈ g)
  upAlpha: .12,          // passo della correzione
  // segno: rotazione antioraria vista dall'alto (ω·alto > 0) = dritto di un destrimano. DA RILEVARE DAI DATI (L2).
  forehandTurn: 1,
});

/** Forza: metà assoluta, metà relativa al colpo tipico imparato giocando. */
export const POWER = Object.freeze({
  // tennis: 250…1350 °/s e colpo tipico 600 °/s. Il colpo del tennis tavolo è più corto, di polso e avambraccio: qui
  // 230 (soglia del rilevatore)…1150 °/s e colpo tipico di partenza 520 °/s.
  lowDps: 230, highDps: 1150, refDps: 520,
  refLast: 24, refFrom: 3, refMinDps: 200,   // colpo tipico = mediana degli ultimi 24 picchi ≥ 200 °/s, da 3 colpi
  relBase: .6, relGain: .9,                  // rel = 0,6 + 0,9·(picco/tipico − 1)
  softBelow: .06,        // sotto: troppo piano (corta o in rete). Serve un picco al minimo E meno di metà del tipico
  longAbove: .96,        // sopra: troppo forte (lunga). Serve un picco al massimo E oltre 1,4 volte il tipico
  depthCurve: .7,        // profondità = forza^0,7 (curva dolce, tennis: 0,7)
  keyStrength: .5, keyStrong: .8,            // tastiera: Spazio, Maiusc + Spazio
});

/** Arbitraggio tra gesti: doppi, rientri, agitare a caso. */
export const ARBITER = Object.freeze({
  replaceStronger: 1.15, // uno swing in attesa è sostituito da uno ≥ 1,15× più forte…
  replaceCloser: .6,     // …o da uno più vicino al momento giusto con ≥ 0,6× la forza
  recoverMs: 600,        // rientro della mano: verso opposto entro 600 ms…
  recoverStrong: 1.2,    // …e non più forte di 1,2×: non è un colpo nuovo
  recoverDot: -.3,       // «verso opposto»: coseno tra gli assi dei due picchi sotto tanto
  cleanSwings: 3,        // per scambio (dal proprio colpo al successivo): preparazione + colpo. Ogni swing in più…
  mashPush: .5,          // …sporca il colpo di mezza finestra della direzione verso l'esterno (agitare a caso manda fuori)
});

/** Effetto: leggero, facoltativo, non fa mai sbagliare (il colpo è risolto con l'effetto compreso). */
export const SWING = Object.freeze({
  twistWindowMs: 200,                 // prima del picco si integra la rotazione attorno all'asse lungo del telefono (y)
  twistDeadDeg: 30, twistFullDeg: 95, // sotto 30° niente effetto; a 95° effetto pieno
  maxSpin: .45,
  keyStrength: POWER.keyStrength, keyStrong: POWER.keyStrong,
});

/** Dove va il colpo · misure in metri sul campo dell'avversario. */
export const SHOT = Object.freeze({
  maxX: .56,                          // a mira piena la pallina va a 56 cm dal centro (mezzo tavolo: 76 cm)
  depthNear: .55, depthFar: 1.12,     // profondità oltre la rete, dal colpo più piano al più forte tra quelli buoni
  flightSlow: .62, flightFast: .42,   // secondi di volo fino al rimbalzo
  sideX: .15,                         // parole: oltre 15 cm dal centro è «a sinistra» o «a destra»
});
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, k) => a + (b - a)*k;
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1)/2] : (s[n/2 - 1] + s[n/2])/2) : 0; };
const isVec = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const vlen = v => Math.hypot(v[0], v[1], v[2]);
const unit = v => { const l = vlen(v); return l > 1e-9 ? [v[0]/l, v[1]/l, v[2]/l] : [0, 0, 0]; };
const RAD = Math.PI/180, G = 9.80665;

/** Mano: l'UNICO punto in cui destra/sinistra diventa un segno. +1 destrimano, −1 mancino. */
export const HANDS = Object.freeze(['right', 'left']);
export const forehandDirOf = hand => (hand === 'left' ? -1 : 1);

/** Finestre per livello (livello sconosciuto: Facile). */
export function windowFor(level = 'facile'){
  const k = WINDOW.dirS[level] != null ? level : 'facile';
  return { dirS: WINDOW.dirS[k], earlyS: WINDOW.earlyS[k], lateS: WINDOW.lateS[k] };
}

/**
 * Ritmo personale: si aggiungono gli scarti dei colpi riusciti (già tolto l'anticipo costante); value = correzione in
 * secondi da togliere ancora allo scarto (0 finché i colpi sono meno di RHYTHM.from).
 */
export function createRhythm(C = RHYTHM){
  let errs = [];
  return {
    add(errS){ if (Number.isFinite(errS)){ errs.push(errS); if (errs.length > C.last) errs.shift(); } },
    get value(){ return errs.length >= C.from ? clamp(C.gain*median(errs), -C.capS, C.capS) : 0; },
    get count(){ return errs.length; },
    reset(){ errs = []; },
  };
}

/**
 * Tempo corretto e voto. errS = contatto − swing (> 0 in anticipo), già con il ritardo dello schermo.
 * → { ecS (scarto corretto), tRaw (in finestre, senza limite), t (−1…1, > 0 in anticipo), grade: 'perfetto'|'presto'|'tardi' }
 */
export function timingOf(errS, { dirS = WINDOW.dirS.facile, anticipationS = WINDOW.anticipationS, rhythmS = 0 } = {}){
  const ecS = (Number.isFinite(errS) ? errS : 0) - anticipationS - rhythmS, tRaw = ecS/dirS, t = clamp(tRaw, -1, 1);
  return { ecS, tRaw, t, grade: Math.abs(t) <= WINDOW.centerU ? 'perfetto' : t > 0 ? 'presto' : 'tardi' };
}

/**
 * Mira (−1 sinistra … +1 destra) dal tempo e dal lato. c = lato (+1 dritto, −1 rovescio) × mano (+1 destra, −1 sinistra):
 * con c = +1 (dritto di un destrimano) in anticipo si va incrociato (a sinistra), in ritardo lungolinea (a destra).
 */
export function aimFromTiming(t, c = 1, C = AIM){
  const k = clamp(t, -1, 1);
  return clamp(-c*C.natural*(1 - Math.abs(k)) - c*k, -1, 1);
}

/** Spinta in fuori (≥ 1) per uno scarto oltre la finestra della direzione: tRaw in finestre, senza limite. */
export function pushFromTiming(tRaw, C = AIM){
  return 1 + C.pushOut*clamp((Math.abs(tRaw) - 1)/C.pushSpan, 0, C.pushMax);
}

/** Lato quando il gesto non lo dice: dritto (+1) se la pallina è dal lato della mano, rovescio (−1) dall'altro. */
export function sideFromBall(x, forehandDir = 1, C = AIM){
  return (Number.isFinite(x) ? x : 0)*forehandDir >= -C.bodyX ? 1 : -1;
}

/** Forza 0…1 dal picco e dal colpo tipico: { power, abs, rel }. */
export function powerFromPeak(peakDps, refDps = POWER.refDps, C = POWER){
  const p = Number.isFinite(peakDps) ? peakDps : C.lowDps, ref = refDps > 0 ? refDps : C.refDps;
  const abs = clamp((p - C.lowDps)/(C.highDps - C.lowDps), 0, 1), rel = clamp(C.relBase + C.relGain*(p/ref - 1), 0, 1);
  return { power: .5*abs + .5*rel, abs, rel };
}
/** forza assoluta soltanto (per mostrare uno swing di prova) */
export const strengthFromPeak = (peakDps, C = POWER) => clamp(((Number.isFinite(peakDps) ? peakDps : C.lowDps) - C.lowDps)/(C.highDps - C.lowDps), 0, 1);

/** Colpo tipico di chi gioca, imparato giocando. */
export function createPowerModel(C = POWER){
  let peaks = [];
  const api = {
    add(peakDps){ if (Number.isFinite(peakDps) && peakDps >= C.refMinDps){ peaks.push(peakDps); if (peaks.length > C.refLast) peaks.shift(); } },
    get ref(){ return peaks.length >= C.refFrom ? median(peaks) : C.refDps; },
    get count(){ return peaks.length; },
    /** forza di un picco rispetto al colpo tipico di ADESSO (il picco stesso si aggiunge dopo, con add) */
    power(peakDps){ return powerFromPeak(peakDps, api.ref, C); },
    reset(){ peaks = []; },
  };
  return api;
}

export const powerKind = (p, C = POWER) => (p < C.softBelow ? 'soft' : p > C.longAbove ? 'hard' : 'ok');
export const strengthKind = powerKind;

/** Effetto (−maxSpin…maxSpin) dalla rotazione del polso in gradi, con zona morta. Positivo: topspin. */
export function spinFromTwist(deg, C = SWING){
  const a = Math.abs(deg);
  if (!(a > C.twistDeadDeg)) return 0;
  return Math.sign(deg)*C.maxSpin*clamp((a - C.twistDeadDeg)/(C.twistFullDeg - C.twistDeadDeg), 0, 1);
}

/**
 * Dalla mira, dalla forza e dall'effetto al bersaglio del colpo, per chi gioca dal lato 0.
 * { target: {x, y}, flightS, spin, kind: 'soft' | 'ok' | 'hard' }. Troppo piano: il bersaglio è prima della rete (corta
 * o in rete); troppo forte: oltre il fondo (lunga). push (≥ 1) allarga la mira oltre il bordo.
 */
export function shotFromSwing({ aim = 0, push = 1, power = .5, spin = 0 } = {}, half = 1.37){
  const s = clamp(power, 0, 1), kind = powerKind(s);
  const x = clamp(aim, -1, 1)*SHOT.maxX*Math.max(1, push);
  const sp = clamp(spin, -SWING.maxSpin, SWING.maxSpin);
  if (kind === 'soft') return { target: { x, y: -.3 + s/POWER.softBelow*.22 }, flightS: SHOT.flightSlow, spin: sp, kind };
  if (kind === 'hard') return { target: { x, y: half + .12 + (s - POWER.longAbove)/(1 - POWER.longAbove)*.45 }, flightS: SHOT.flightFast, spin: sp, kind };
  const k = Math.pow((s - POWER.softBelow)/(POWER.longAbove - POWER.softBelow), POWER.depthCurve);
  return { target: { x, y: lerp(SHOT.depthNear, SHOT.depthFar, k) }, flightS: lerp(SHOT.flightSlow, SHOT.flightFast, k), spin: sp, kind };
}

/** Uno swing in attesa (old) è sostituito da uno nuovo (neu)? force = picco o forza; absT = |scarto corretto|. */
export function replaces(neu, old, C = ARBITER){
  const fo = Math.max(1e-6, old.force), fn = neu.force;
  return fn >= fo*C.replaceStronger || (Math.abs(neu.ecS) < Math.abs(old.ecS) && fn >= fo*C.replaceCloser);
}

/** Parole per chi gioca. */
export const DIR_TEXT = Object.freeze({ '-1': 'A sinistra', 0: 'Al centro', 1: 'A destra' });
export const GRADE_TEXT = Object.freeze({ perfetto: 'Perfetto', presto: 'Presto', tardi: 'Tardi' });
export const SIDE_TEXT = Object.freeze({ 1: 'dritto', '-1': 'rovescio' });
export const dirOfX = x => (x < -SHOT.sideX ? -1 : x > SHOT.sideX ? 1 : 0);
export function strengthText(s){ return s < .3 ? 'piano' : s < .65 ? 'medio' : 'forte'; }

/**
 * Rotazione netta attorno alla verticale attorno al picco. samples: [{ t ms, w: [°/s], up: [versore nel riferimento del
 * telefono] }] in ordine di tempo. Dal campione più vicino a tPeak si va indietro e avanti finché |ω| ≥ spanRatio × picco.
 * → { netDeg, pathDeg, ratio, sign (+1 antioraria vista dall'alto, −1 oraria, 0 incerta), n }
 */
export function netTurn(samples, tPeak, C = SIDE){
  const none = { netDeg: 0, pathDeg: 0, ratio: 0, sign: 0, n: 0 };
  if (!samples?.length || !Number.isFinite(tPeak)) return none;
  let ip = -1, best = 60;                                   // il picco deve avere un campione entro 60 ms
  for (let i = 0; i < samples.length; i++){ const d = Math.abs(samples[i].t - tPeak); if (d <= best){ best = d; ip = i; } }
  if (ip < 0) return none;
  // il campione più forte nei dintorni (il picco «vero» cade tra due campioni)
  for (let i = Math.max(0, ip - 2), e = Math.min(samples.length - 1, ip + 2); i <= e; i++) if (vlen(samples[i].w) > vlen(samples[ip].w)) ip = i;
  const floor = vlen(samples[ip].w)*C.spanRatio;
  let a = ip, b = ip;
  while (a > 0 && vlen(samples[a - 1].w) >= floor && samples[a].t - samples[a - 1].t < 100) a--;
  while (b < samples.length - 1 && vlen(samples[b + 1].w) >= floor && samples[b + 1].t - samples[b].t < 100) b++;
  let net = 0, path = 0;
  for (let i = a; i <= b; i++){
    const s = samples[i], prev = samples[i - 1], next = samples[i + 1];
    // peso del campione: metà intervallo prima + metà dopo (ai bordi: l'intervallo che c'è, o 1/60 s)
    const d0 = i > a && prev ? s.t - prev.t : null, d1 = i < b && next ? next.t - s.t : null;
    const dt = Math.min(60, d0 != null && d1 != null ? (d0 + d1)/2 : d0 ?? d1 ?? 1000/60)/1000;
    net += dot(s.w, s.up)*dt; path += vlen(s.w)*dt;
  }
  const ratio = path > 0 ? Math.abs(net)/path : 0, ok = Math.abs(net) >= C.minTurnDeg && ratio >= C.minRatio;
  return { netDeg: net, pathDeg: path, ratio, sign: ok ? Math.sign(net) : 0, n: b - a + 1 };
}

/**
 * Ingresso del telefono: tiene ~1 s di campioni con la verticale (stimata da accelG a telefono calmo e portata avanti
 * con il giroscopio durante il gesto), e legge i candidati «angular-peak».
 *  feed(f)   campione (SensorFrame: t ms sull'orologio del telefono, gyro °/s, accelG m/s² che a riposo punta in alto)
 *  read(c)   candidato → { peakDps, strength (assoluta), turn, turnSign, twistDeg, spin, recovery } oppure null
 *            turnSign: +1 antioraria vista dall'alto, −1 oraria, 0 lato non leggibile. recovery: è il rientro della mano.
 *  tilt()    inclinazione del telefono adesso: { roll, pitch } in radianti, oppure null se la verticale non è nota
 *            roll = attorno all'asse lungo (0 con lo schermo verso l'alto), pitch = alzata della punta (+ verso l'alto)
 * SEGNO DELL'EFFETTO DA RILEVARE DAI DATI (L2): qui rotazione positiva attorno a y = topspin, per ipotesi.
 */
export function createSwingInput(opts = {}){
  const C = { ...SWING, ...SIDE, ...ARBITER, ...opts };
  let buf = [], up = null, lastT = null, lastRead = null;
  function feed(f){
    if (!f || !Number.isFinite(f.t)) return;
    if (lastT != null && f.t <= lastT){ if (f.t < lastT - 2000){ buf = []; lastT = null; lastRead = null; } else return; }
    const w = isVec(f.gyro) ? f.gyro : null, g = isVec(f.accelG) ? f.accelG : null;
    const dt = lastT == null ? 0 : Math.min(60, f.t - lastT)/1000; lastT = f.t;
    if (up && w && dt > 0){
      // un vettore fermo nel mondo, visto dal telefono che ruota con ω: dv/dt = −ω × v
      const r = [w[0]*RAD, w[1]*RAD, w[2]*RAD];
      up = unit([up[0] - (r[1]*up[2] - r[2]*up[1])*dt, up[1] - (r[2]*up[0] - r[0]*up[2])*dt, up[2] - (r[0]*up[1] - r[1]*up[0])*dt]);
    }
    if (g && Math.abs(vlen(g) - G) < C.gTol && (!w || vlen(w) < C.calmDps)){
      const m = unit(g);
      up = up ? unit([lerp(up[0], m[0], C.upAlpha), lerp(up[1], m[1], C.upAlpha), lerp(up[2], m[2], C.upAlpha)]) : m;
    } else if (!up && g && vlen(g) > 3) up = unit(g);       // mai stato calmo: stima grezza, meglio di niente
    if (!w) return;
    buf.push({ t: f.t, w: [w[0], w[1], w[2]], up: up ? [up[0], up[1], up[2]] : [0, 0, 0] });
    while (buf.length && f.t - buf[0].t > C.bufferMs) buf.shift();
  }
  function twist(tPeak){
    const end = Number.isFinite(tPeak) ? tPeak : buf[buf.length - 1]?.t;
    if (!Number.isFinite(end)) return 0;
    let deg = 0;
    for (let i = 1; i < buf.length; i++){
      const a = buf[i - 1], b = buf[i];
      if (b.t <= end - C.twistWindowMs || a.t >= end) continue;
      const dt = Math.min(b.t, end) - Math.max(a.t, end - C.twistWindowMs);
      if (dt > 0 && dt < 100) deg += b.w[1]*dt/1000;
    }
    return deg;
  }
  function read(c){
    const peakDps = Number(c?.data?.peakDps);
    if (!Number.isFinite(peakDps)) return null;
    const axis = isVec(c.data.axis) ? unit(c.data.axis) : null;
    let turn = netTurn(buf, c.t, C), turnSign = turn.sign;
    if (!turn.n && axis && up){                             // campioni del picco non ancora arrivati: asse del picco · verticale
      const k = dot(axis, up);
      turnSign = Math.abs(k) >= C.axisCos ? Math.sign(k) : 0;
      turn = { ...turn, axisCos: k };
    }
    // rientro della mano dopo un colpo: verso opposto, poco dopo, non più forte
    const recovery = !!(lastRead && axis && lastRead.axis && Number.isFinite(c.t) && c.t - lastRead.t >= 0 && c.t - lastRead.t <= C.recoverMs
      && dot(axis, lastRead.axis) < C.recoverDot && peakDps <= lastRead.peakDps*C.recoverStrong);
    if (!recovery) lastRead = { t: c.t, axis, peakDps };
    const twistDeg = twist(c.t);
    return { peakDps, strength: strengthFromPeak(peakDps), turn, turnSign, twistDeg, spin: spinFromTwist(twistDeg, C), recovery };
  }
  return {
    feed, read, twist,
    tilt(){ return up ? { roll: Math.atan2(up[0], up[2]), pitch: Math.asin(clamp(up[1], -1, 1)) } : null; },
    get up(){ return up ? [...up] : null; },
    reset(){ buf = []; up = null; lastT = null; lastRead = null; },
  };
}

/** Lato del colpo (+1 dritto, −1 rovescio, 0 sconosciuto) dal verso della rotazione e dalla mano. */
export const sideFromTurn = (turnSign, forehandDir = 1, C = SIDE) => (turnSign ? Math.sign(turnSign)*C.forehandTurn*forehandDir : 0);

/**
 * Dall'orologio del telefono a quello dello schermo, senza toccare la piattaforma: lo scarto è il MINIMO di
 * (arrivo − istante del campione) sugli ultimi secondi (il campione arrivato più in fretta: resta dentro il ritardo
 * minimo di rete, pochi ms). feed(phoneMs, wallMs) a ogni campione; toWall(phoneMs, arrivalMs) per l'istante di un picco:
 * mai dopo l'arrivo, mai oltre `staleMs` prima. Senza campioni: null.
 */
export function createClockMap({ windowMs = 8000, bucketMs = 1000, staleMs = WINDOW.staleMs } = {}){
  let buckets = [];                                         // [{ k, off }]
  return {
    feed(phoneMs, wallMs){
      if (!Number.isFinite(phoneMs) || !Number.isFinite(wallMs)) return;
      const k = Math.floor(wallMs/bucketMs), off = wallMs - phoneMs, last = buckets[buckets.length - 1];
      // orologio del telefono ripartito (pagina ricaricata): scarto molto diverso → si riparte
      if (last && Math.abs(off - last.off) > 2000) buckets = [];
      const cur = buckets[buckets.length - 1];
      if (cur && cur.k === k) cur.off = Math.min(cur.off, off); else buckets.push({ k, off });
      while (buckets.length && k - buckets[0].k > windowMs/bucketMs) buckets.shift();
    },
    get offset(){ return buckets.length ? Math.min(...buckets.map(b => b.off)) : null; },
    toWall(phoneMs, arrivalMs){
      const off = this.offset;
      if (off == null || !Number.isFinite(phoneMs)) return null;
      const w = phoneMs + off;
      return Number.isFinite(arrivalMs) ? clamp(w, arrivalMs - staleMs, arrivalMs) : w;
    },
    reset(){ buckets = []; },
  };
}
