// Suoni e voce (scelta D10, revisione UX del 06/12). Pochi suoni, sintetizzati con Web Audio (niente file da scaricare):
//   carta   un colpetto breve quando giochi una carta
//   turno   due note che salgono quando tocca a te
//   fine    tre note a fine partita
// Sono spenti di base: si accendono dal menu «⋯» (store.js, suoni). Con «meno movimento» il sistema non c'entra: il suono è
// una scelta a parte. La voce dei numeri della Tombola sta sulla TV (tv): legge il numero uscito, in italiano; si spegne
// scrivendo tavolata.voce = 'no' sul dispositivo della TV. Se il browser non ha l'audio o non lo lascia partire (serve un
// tocco prima), non succede niente: nessun errore, nessun avviso.

let contesto = null;
function audio(){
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
/** La voce: legge un testo in italiano. → true se ha provato a parlare. */
export function leggi(testo, sintesi = globalThis.speechSynthesis, Frase = globalThis.SpeechSynthesisUtterance){
  if (!sintesi || !Frase || !testo) return false;
  try {
    sintesi.cancel();
    const f = new Frase(String(testo));
    f.lang = 'it-IT'; f.rate = 0.9;
    sintesi.speak(f);
    return true;
  } catch { return false; }
}
