// Controller · sensori del browser (devicemotion), permessi, frequenza misurata, schermo acceso.
// docs/MOTION_CONTROLLER_SPEC.md §1. Su iPhone il permesso va chiesto DENTRO il tocco, prima di ogni `await`
// (R-SEN-4): requestMotionPermission() va chiamata come prima istruzione del gestore del tocco.
// DA VERIFICARE SU IPHONE (L4): permesso, ordine degli assi, segno, frequenza, Wake Lock (docs/VALIDAZIONE.md I1–I9).

const xyz = o => (o && [o.x, o.y, o.z].every(Number.isFinite) ? [o.x, o.y, o.z] : null);
const abg = o => (o && [o.alpha, o.beta, o.gamma].every(Number.isFinite) ? [o.alpha, o.beta, o.gamma] : null);

/** Da chiamare come PRIMA cosa nel gestore del tocco. Restituisce una promessa: 'granted' | 'denied' | 'not-needed'. */
export function requestMotionPermission(win = globalThis){
  const DME = win.DeviceMotionEvent;
  if (!DME) return Promise.resolve('unsupported');
  if (typeof DME.requestPermission !== 'function') return Promise.resolve('not-needed');
  try { return DME.requestPermission().then(r => (r === 'granted' ? 'granted' : 'denied'), () => 'denied'); }
  catch { return Promise.resolve('denied'); }
}

/**
 * Ascolta devicemotion (e deviceorientation per l'angolo beta, se il browser lo dà senza permesso) e chiama onSample
 * con il campione grezzo { t, rot, acc, accG, interval, beta }. t è event.timeStamp (ms, stesso orologio di
 * performance.now()). Misura la frequenza reale.
 */
export function startSensors({ onSample, win = globalThis, useOrientation = true } = {}){
  let beta = null, times = [], count = 0, gyroSeen = false;
  const onOrient = e => { if (Number.isFinite(e.beta)) beta = e.beta; };
  const onMotion = e => {
    const s = { t: e.timeStamp, rot: abg(e.rotationRate), acc: xyz(e.acceleration), accG: xyz(e.accelerationIncludingGravity),
      interval: Number.isFinite(e.interval) ? e.interval : null, beta };
    if (!s.rot && !s.accG) return;
    if (s.rot) gyroSeen = true;
    count++;
    times.push(s.t);
    while (times.length && s.t - times[0] > 2000) times.shift();
    onSample(s);
  };
  win.addEventListener('devicemotion', onMotion);
  // su iOS deviceorientation chiede un permesso a parte: non lo si chiede (un solo prompt); se arriva, si usa
  if (useOrientation) win.addEventListener('deviceorientation', onOrient);
  return {
    stop(){ win.removeEventListener('devicemotion', onMotion); win.removeEventListener('deviceorientation', onOrient); },
    get count(){ return count; },
    get hasGyro(){ return gyroSeen; },
    /** campioni al secondo negli ultimi 2 s */
    hz(){ return times.length > 1 ? Math.round((times.length - 1)*10000/(times[times.length - 1] - times[0]))/10 : 0; },
  };
}

/** Wake Lock: schermo acceso durante il gioco; va richiesto di nuovo quando la pagina torna visibile. */
export function createWakeLock(nav = globalThis.navigator){
  let lock = null;
  const supported = !!nav?.wakeLock?.request;
  return {
    supported,
    get active(){ return !!lock && !lock.released; },
    async request(){
      if (!supported) return false;
      try { lock = await nav.wakeLock.request('screen'); return true; } catch { return false; }
    },
    release(){ try { lock?.release(); } catch { /* */ } lock = null; },
  };
}

/** Motivo per cui i sensori potrebbero non funzionare, prima ancora di provarli. */
export function sensorBlockers(win = globalThis, device = {}){
  const out = [];
  if (!win.isSecureContext) out.push('insicuro');           // i sensori chiedono HTTPS
  if (!('DeviceMotionEvent' in win)) out.push('nomotion');
  if (device.inApp) out.push('inapp');
  return out;
}
