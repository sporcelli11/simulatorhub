// Piattaforma · guida della calibrazione a passi GUIDATI DAL MOVIMENTO (richiesta dell'utente del 03/12: «graduale, non
// a countdown»). Nessun tempo che scorre: ogni passo avanza solo quanto si inclina davvero il telefono, e si chiude
// quando l'inclinazione arriva al segno; poi si torna dritti e parte il passo dopo. Puro: riceve la gravità misurata
// (accelerazione con gravità, già con il segno della piattaforma: +y = cima del telefono verso l'alto).
// Angoli: beccheggio + = cima che si allontana da chi gioca (schermo verso l'alto); rollio + = cima verso destra.
export const CAL_GUIDE_DEFAULTS = Object.freeze({
  targetDeg: 28,   // inclinazione che chiude un passo
  restDeg: 10,     // «dritto»: sotto questo angolo su entrambi gli assi
  smooth: .2,      // filtro della gravità per campione (~60 Hz)
  crossMaxDeg: 40, // se l'altro asse supera questo valore il passo non avanza (movimento sbagliato)
});
export const CAL_GUIDE_STEPS = Object.freeze([
  { id: 'avanti', axis: 'pitch', dir: 1 },
  { id: 'indietro', axis: 'pitch', dir: -1 },
  { id: 'destra', axis: 'roll', dir: 1 },
  { id: 'sinistra', axis: 'roll', dir: -1 },
]);
const deg = r => r*180/Math.PI;

export function createCalGuide(opts = {}){
  const C = { ...CAL_GUIDE_DEFAULTS, ...opts };
  let g = null, step = 0, phase = 'go', best = 0, changedAt = null, lastT = null;
  const angles = () => (g ? { pitch: deg(Math.atan2(g[2], g[1])), roll: deg(Math.atan2(-g[0], g[1])) } : { pitch: 0, roll: 0 });
  return {
    /** un campione: gravità [x,y,z] con il segno della piattaforma, tempo in ms */
    feed(accG, t){
      if (!Array.isArray(accG) || accG.length !== 3 || !accG.every(Number.isFinite)) return;
      g = g ? g.map((v, i) => v + (accG[i] - v)*C.smooth) : accG.slice();
      if (Number.isFinite(t)){ lastT = t; if (changedAt == null) changedAt = t; }
      if (step >= CAL_GUIDE_STEPS.length) return;
      const a = angles(), s = CAL_GUIDE_STEPS[step];
      const main = a[s.axis]*s.dir, cross = Math.abs(a[s.axis === 'pitch' ? 'roll' : 'pitch']);
      if (phase === 'go'){
        if (cross <= C.crossMaxDeg && main > best + 1){ best = Math.min(main, C.targetDeg); changedAt = lastT; }
        if (best >= C.targetDeg){ phase = 'back'; changedAt = lastT; }
      } else if (Math.abs(a.pitch) < C.restDeg && Math.abs(a.roll) < C.restDeg){
        step++; phase = 'go'; best = 0; changedAt = lastT;
      }
    },
    get done(){ return step >= CAL_GUIDE_STEPS.length; },
    /** passo corrente (o null se finito), fase 'go' | 'back', avanzamento del passo 0…1 e di tutta la guida 0…1 */
    get state(){
      const n = CAL_GUIDE_STEPS.length, k = phase === 'back' ? 1 : Math.max(0, best)/C.targetDeg;
      return { step: step < n ? CAL_GUIDE_STEPS[step].id : null, index: Math.min(step, n), phase, progress: step < n ? k : 1,
        total: Math.min(1, (step + (step < n ? k*.8 : 0))/n), ...angles() };
    },
    /** ms dall'ultimo progresso (per offrire un'uscita se ci si blocca) */
    idleMs(t = lastT){ return changedAt == null || t == null ? 0 : t - changedAt; },
  };
}
