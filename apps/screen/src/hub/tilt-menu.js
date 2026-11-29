// Hub · scelta del campo inclinando il telefono (concept di design del 29/11): telefono dritto davanti, schermo verso
// chi gioca; inclinando la cima a destra o a sinistra (rollio) si passa al campo vicino; per passare ancora si torna
// prima al centro (isteresi), così un'inclinazione lunga non fa scorrere tutta la lista. Puro: riceve i campioni
// (accelG nel riferimento del dispositivo, segno di Android: a riposo punta in alto) con il loro tempo.

export const TILT_DEFAULTS = Object.freeze({
  onDeg: 25,       // rollio oltre cui scatta il passo
  offDeg: 12,      // rollio sotto cui si «riarma»
  holdMs: 300,     // il rollio deve restare oltre la soglia per tanto (niente scatti durante un colpo)
  minUpRatio: .5,  // il telefono deve essere abbastanza dritto: componente nel piano x-y ≥ 50% della gravità
  maxDps: 150,     // durante un gesto veloce non si sceglie
});

/** Rollio in gradi: positivo con la cima del telefono inclinata a destra. null se il telefono è troppo steso. */
export function rollDeg(accelG, minUpRatio = TILT_DEFAULTS.minUpRatio){
  if (!Array.isArray(accelG)) return null;
  const [x, y, z] = accelG, g = Math.hypot(x, y, z), inPlane = Math.hypot(x, y);
  if (!(g > 5) || inPlane < minUpRatio*g) return null;
  return Math.atan2(-x, y)*180/Math.PI;
}

export function createTiltMenu({ count, index = 0, onMove = () => {}, ...opts } = {}){
  const C = { ...TILT_DEFAULTS, ...opts };
  let armed = true, side = 0, since = null, i = index;
  return {
    get index(){ return i; },
    set index(v){ i = Math.max(0, Math.min(count - 1, v)); },
    feed(f){
      if (!f || !Number.isFinite(f.t)) return;
      const r = rollDeg(f.accelG, C.minUpRatio);
      const fast = Array.isArray(f.gyro) && Math.hypot(...f.gyro) > C.maxDps;
      if (r == null || fast){ since = null; return; }
      if (!armed){ if (Math.abs(r) < C.offDeg){ armed = true; } return; }
      const s = r > C.onDeg ? 1 : r < -C.onDeg ? -1 : 0;
      if (s !== side){ side = s; since = s ? f.t : null; return; }
      if (s && f.t - since >= C.holdMs){
        armed = false; since = null; side = 0;
        const next = Math.max(0, Math.min(count - 1, i + s));
        if (next !== i){ i = next; onMove(i, s); }
      }
    },
    reset(){ armed = true; side = 0; since = null; },
  };
}
