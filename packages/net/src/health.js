// Rete · salute del collegamento di un posto, per la macchina a stati del controller (controller-session.observe).
// linkUp: arrivano messaggi (qualunque) negli ultimi silentMs; healthy: arrivano campioni negli ultimi frameGapMs;
// visible: ultima visibilità dichiarata dal telefono (vis). Modulo puro: il tempo lo passa chi chiama.

export const HEALTH_DEFAULTS = Object.freeze({ silentMs: 1500, frameGapMs: 300, rateWindowMs: 2000 });

export function createLinkHealth(opts = {}){
  const C = { ...HEALTH_DEFAULTS, ...opts };
  let lastMsg = null, lastFrame = null, visible = true, frameTimes = [], gaps = 0, lastSeq = null;
  return {
    message(now){ lastMsg = now; },
    frame(now, seq = null){
      lastMsg = now;
      if (lastSeq != null && seq != null && seq > lastSeq + 1) gaps += seq - lastSeq - 1;   // campioni persi in rete
      if (seq != null) lastSeq = Math.max(lastSeq ?? seq, seq);
      lastFrame = now;
      frameTimes.push(now);
      while (frameTimes.length && now - frameTimes[0] > C.rateWindowMs) frameTimes.shift();
    },
    visibility(on){ visible = !!on; },
    status(now){
      return {
        t: now,
        linkUp: lastMsg != null && now - lastMsg < C.silentMs,
        healthy: lastFrame != null && now - lastFrame < C.frameGapMs,
        visible,
      };
    },
    /** campioni al secondo ricevuti negli ultimi rateWindowMs, e campioni persi in totale */
    rate(now){
      const recent = frameTimes.filter(t => now - t <= C.rateWindowMs);
      return { hz: recent.length > 1 ? (recent.length - 1)*1000/(recent[recent.length - 1] - recent[0] || 1) : 0, lost: gaps };
    },
  };
}
