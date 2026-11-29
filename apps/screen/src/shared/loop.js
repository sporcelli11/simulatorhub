// Nucleo dei giochi · ciclo a passo fisso (MS-P3-01). La simulazione avanza sempre di `stepMs` (di base 1/240 s),
// qualunque sia la frequenza dello schermo (30, 60, 120 Hz o una TV lenta): stessi ingressi → stessa partita. Il disegno
// riceve `alpha` (0…1) per interpolare tra lo stato precedente e quello attuale. Lezione del tennis: un passo legato ai
// fotogrammi rende la fisica diversa da un computer all'altro e le prove non ripetibili. Puro: il tempo lo passa chi
// chiama (tick(nowMs)), così le prove non dipendono dall'orologio.

export const LOOP_DEFAULTS = Object.freeze({ stepMs: 1000/240, maxSteps: 24, maxFrameMs: 250 });

export function createFixedLoop({ step, render = () => {}, ...opts } = {}){
  if (typeof step !== 'function') throw new TypeError('createFixedLoop: serve step(dtMs, tick)');
  const C = { ...LOOP_DEFAULTS, ...opts };
  let last = null, acc = 0, ticks = 0, dropped = 0;
  return {
    /** Avanza fino a nowMs; restituisce quanti passi ha fatto. */
    tick(nowMs){
      if (last == null){ last = nowMs; render(0); return 0; }
      let frame = nowMs - last;
      last = nowMs;
      if (!(frame > 0)) { render(acc/C.stepMs); return 0; }
      if (frame > C.maxFrameMs){ dropped += frame - C.maxFrameMs; frame = C.maxFrameMs; }   // scheda in pausa, ritorno: niente valanga di passi
      acc += frame;
      let n = 0;
      while (acc >= C.stepMs && n < C.maxSteps){ step(C.stepMs, ticks++); acc -= C.stepMs; n++; }
      if (n === C.maxSteps && acc >= C.stepMs){ dropped += acc; acc %= C.stepMs; }                 // computer troppo lento
      render(acc/C.stepMs);
      return n;
    },
    /** Dopo una pausa: il prossimo tick riparte senza recuperare il tempo passato. */
    resetClock(){ last = null; acc = 0; },
    get ticks(){ return ticks; },
    /** ms di simulazione saltati (pause lunghe o computer troppo lento): da mostrare negli strumenti */
    get droppedMs(){ return dropped; },
  };
}
