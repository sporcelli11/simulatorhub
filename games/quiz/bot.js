// Quiz delle feste · il computer. Non tira a caso: se risponde giusto lo decide un numero fatto con la domanda, il suo
// posto e il numero della domanda (sempre lo stesso per la stessa partita), confrontato con la bravura del livello.
// La risposta giusta la legge da domande.js, come farebbe chi la sa: nella vista non c'è. Serve per giocare da soli e
// per le prove. «chiudi» e «avanti» li fa solo se non c'è una persona che può farli (lo decide il tavolo).
import { DOMANDE } from './domande.js';

/** Quanto spesso risponde giusto ogni livello. */
export const BRAVURA = Object.freeze({ facile: 0.4, normale: 0.6, bravo: 0.85 });

/** Un numero tra 0 e 1 da un testo (FNV-1a a 32 bit, poi rimescolato): uguale ogni volta. */
export function sorte(testo){
  let h = 0x811c9dc5;
  for (let i = 0; i < testo.length; i++){ h ^= testo.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  // rimescola: senza, due testi che cambiano solo nell'ultima lettera (il posto) danno quasi lo stesso numero
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  return (h >>> 0) / 0x100000000;
}

export function chooseMove(view, legal, { level = 'normale' } = {}){
  const mosse = legal.filter((a) => a.type === 'rispondi');
  if (!mosse.length) return legal[0] || null;
  const d = DOMANDE.find((x) => x[0] === view.domanda);
  const giusta = d ? view.risposte.indexOf(d[1]) : -1;
  const chiave = `${view.domanda}|${view.numero}|${view.seat}`;
  if (giusta >= 0 && sorte(chiave) < (BRAVURA[level] ?? BRAVURA.normale)) return mosse.find((a) => a.r === giusta) || mosse[0];
  const sbagliate = mosse.filter((a) => a.r !== giusta);
  return sbagliate[Math.floor(sorte(`${chiave}|no`) * sbagliate.length)] || mosse[0];
}
