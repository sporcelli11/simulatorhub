// Framework dei giochi · «scope» delle risorse di un gioco. Tutto ciò che un gioco accende (ascoltatori, timer,
// fotogrammi, sottoscrizioni al controller, oggetti con dispose) passa da qui: all'uscita dispose() spegne tutto, così
// un gioco chiuso non lascia nulla di attivo. Target, timer e raf iniettabili per le prove.
export function createScope({ timers = globalThis, raf = globalThis.requestAnimationFrame?.bind(globalThis), caf = globalThis.cancelAnimationFrame?.bind(globalThis) } = {}){
  let undo = [], dead = false;
  const add = fn => { if (dead) { try { fn(); } catch { /* */ } } else undo.push(fn); return fn; };
  return {
    get disposed(){ return dead; },
    get size(){ return undo.length; },
    listen(target, type, fn, opts){ target.addEventListener(type, fn, opts); add(() => target.removeEventListener(type, fn, opts)); },
    timeout(fn, ms){ const id = timers.setTimeout(() => { if (!dead) fn(); }, ms); add(() => timers.clearTimeout(id)); return id; },
    interval(fn, ms){ const id = timers.setInterval(() => { if (!dead) fn(); }, ms); add(() => timers.clearInterval(id)); return id; },
    /** ciclo di disegno: fn(tMs) a ogni fotogramma finché lo scope vive */
    frames(fn){ let id = null; const tick = t => { if (dead) return; fn(t); id = raf(tick); }; id = raf(tick); add(() => caf?.(id)); },
    /** sottoscrizione che restituisce la funzione per annullarla (bus della piattaforma) */
    sub(unsubscribe){ add(unsubscribe); },
    /** oggetto con dispose() (geometrie, materiali, renderer, audio) */
    own(obj){ add(() => obj?.dispose?.()); return obj; },
    defer: add,
    dispose(){ if (dead) return; dead = true; for (const fn of undo.reverse()){ try { fn(); } catch { /* */ } } undo = []; },
  };
}

/** Bus minimo della piattaforma: on(type, fn) → funzione per annullare. */
export function createBus(){
  const m = new Map();
  return {
    on(type, fn){ if (!m.has(type)) m.set(type, new Set()); m.get(type).add(fn); return () => m.get(type)?.delete(fn); },
    emit(type, ...a){ for (const fn of [...(m.get(type) || [])]){ try { fn(...a); } catch (e){ console.error(e); } } },
    count(type){ return type ? (m.get(type)?.size || 0) : [...m.values()].reduce((n, s) => n + s.size, 0); },
  };
}
