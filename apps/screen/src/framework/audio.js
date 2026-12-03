// Framework dei giochi · suoni sintetizzati (Web Audio, nessun file audio: tutto originale e leggero). Ogni gioco
// compone i suoi suoni con queste primitive, così ognuno ha la sua voce. Il browser sblocca l'audio solo dopo un gesto
// di chi usa lo schermo (clic o tasto): finché non succede, le chiamate non fanno nulla. Volume ricordato nel browser.
const KEY = 'simhub:audio-off';

export function createAudio({ AudioContextImpl = globalThis.AudioContext || globalThis.webkitAudioContext, storage = globalThis.localStorage } = {}){
  let ctx = null, master = null, off = false;
  try { off = storage?.getItem(KEY) === '1'; } catch { /* */ }
  function ensure(){
    if (ctx || !AudioContextImpl) return ctx;
    try { ctx = new AudioContextImpl(); master = ctx.createGain(); master.gain.value = off ? 0 : .5; master.connect(ctx.destination); } catch { ctx = null; }
    return ctx;
  }
  const env = (g, t, attack, dur, peak) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  return {
    /** da chiamare dentro un clic o un tasto */
    unlock(){ ensure(); ctx?.resume?.(); },
    get muted(){ return off; },
    setMuted(v){ off = !!v; try { storage?.setItem(KEY, off ? '1' : '0'); } catch { /* */ } if (master) master.gain.value = off ? 0 : .5; },
    /** nota: freq Hz, dur s; opts { type, gain, slideTo (Hz), delay (s) } */
    tone(freq, dur = .15, { type = 'sine', gain = .5, slideTo = null, delay = 0 } = {}){
      if (!ensure() || ctx.state !== 'running') return;
      const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      env(g, t, .008, dur, gain);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02);
    },
    /** rumore filtrato (urti, rotolii, fruscii): opts { gain, freq (Hz del filtro), q, type ('lowpass'|'bandpass'|'highpass'), delay } */
    noise(dur = .2, { gain = .5, freq = 1200, q = 1, type = 'bandpass', delay = 0 } = {}){
      if (!ensure() || ctx.state !== 'running') return;
      const t = ctx.currentTime + delay, n = Math.max(1, Math.floor(ctx.sampleRate*dur));
      const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
      let s = 22222;                                                 // rumore con seme: stesso suono a ogni chiamata
      for (let i = 0; i < n; i++){ s = (s*16807) % 2147483647; d[i] = s/1073741823.5 - 1; }
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; f.type = type; f.frequency.value = freq; f.Q.value = q;
      env(g, t, .004, dur, gain);
      src.connect(f).connect(g).connect(master); src.start(t);
    },
    /** piccola melodia: [[freq, durata], …] una dopo l'altra */
    tune(notes, { type = 'triangle', gain = .4, gap = .02 } = {}){ let d = 0; for (const [f, len] of notes){ if (f) this.tone(f, len, { type, gain, delay: d }); d += len + gap; } },
  };
}
