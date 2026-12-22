// Suoni e voce (scelta D10, revisione UX del 06/12). Pochi suoni, sintetizzati con Web Audio (niente file da scaricare):
//   carta   un colpetto breve quando giochi una carta
//   turno   due note che salgono quando tocca a te
//   fine    tre note a fine partita
// Sono spenti di base: si accendono dal menu «⋯» (store.js, suoni). Con «meno movimento» il sistema non c'entra: il suono è
// una scelta a parte. Sulla TV (22/12/2026) ci sono gli effetti, con il loro volume (EFFETTI: il sacchetto della Tombola, un
// premio, la fine) e la voce narrante (voce-tavolo.js); leggi() è la voce del dispositivo, che parla quando una battuta non è
// registrata. Se il browser non ha l'audio o non lo lascia partire (serve un tocco prima), non succede niente: nessun errore.

let contesto = null;
/** L'audio del browser, uno solo per suoni, effetti e voce. */
export function audio(){
  const C = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!C) return null;
  if (!contesto){ try { contesto = new C(); } catch { return null; } }
  if (contesto.state === 'suspended') { try { contesto.resume(); } catch { /* serve un tocco */ } }
  return contesto;
}
/** Una nota: frequenza, quando comincia (secondi da adesso), quanto dura, forma d'onda e volume. */
function nota(a, freq, inizio, durata, { tipo = 'sine', vol = 0.1 } = {}){
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + inizio;
  o.type = tipo; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
  o.connect(g); g.connect(a.destination);
  o.start(t); o.stop(t + durata + 0.02);
}
export const SUONI = Object.freeze({
  carta: (a) => nota(a, 220, 0, 0.07, { tipo: 'triangle', vol: 0.14 }),
  turno: (a) => { nota(a, 660, 0, 0.12); nota(a, 880, 0.12, 0.18); },
  fine: (a) => { nota(a, 523, 0, 0.16); nota(a, 659, 0.16, 0.16); nota(a, 784, 0.32, 0.3); },
});
/** Suona un suono se è acceso. attivo: () => boolean (store.js, suoni). → true se è partito. */
export function suona(nome, attivo = () => true){
  if (!SUONI[nome] || !attivo()) return false;
  const a = audio();
  if (!a) return false;
  try { SUONI[nome](a); return true; } catch { return false; }
}
/** Gli effetti della TV: k è il volume scelto (0-1). Bassi e corti: la voce viene sopra. */
export const EFFETTI = Object.freeze({
  // i numeri di legno che si scuotono nel panariello
  sacchetto: (a, k) => { for (let i = 0; i < 6; i++) nota(a, 900 + ((i * 370) % 700), i * 0.045, 0.05, { tipo: 'triangle', vol: 0.12 * k }); },
  premio: (a, k) => { nota(a, 659, 0, 0.14, { vol: 0.22 * k }); nota(a, 880, 0.12, 0.14, { vol: 0.22 * k }); nota(a, 1175, 0.24, 0.3, { vol: 0.22 * k }); },
  festa: (a, k) => [523, 659, 784, 1047].forEach((f, i) => nota(a, f, i * 0.14, i === 3 ? 0.5 : 0.18, { vol: 0.24 * k })),
});
export function effetto(nome, k = 1){
  const a = k > 0 && EFFETTI[nome] ? audio() : null;
  if (!a || a.state !== 'running') return false;
  try { EFFETTI[nome](a, k); return true; } catch { return false; }
}
/** La voce del dispositivo: legge un testo in italiano. volume 0-1; fine: quando ha finito. → true se ha provato a parlare. */
export function leggi(testo, { volume = 1, fine = null, sintesi = globalThis.speechSynthesis, Frase = globalThis.SpeechSynthesisUtterance } = {}){
  if (!sintesi || !Frase || !testo) return false;
  try {
    sintesi.cancel();
    const f = new Frase(String(testo));
    f.lang = 'it-IT'; f.rate = 0.9; f.volume = volume;
    if (fine) f.onend = f.onerror = fine;
    sintesi.speak(f);
    return true;
  } catch { return false; }
}
/** Ferma la voce del dispositivo. */
export function zittisci(){ try { globalThis.speechSynthesis?.cancel(); } catch { /* non c'è */ } }
