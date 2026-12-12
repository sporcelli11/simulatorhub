// Domino · il computer al tavolo. Vede soltanto la propria vista (view), mai lo stato completo: non può barare.
// «facile»: una mossa valida a caso (ma non pesca se può giocare). «normale»: gioca la tessera più pesante e, a pari
// peso o quasi, un doppio (i doppi attaccano su un numero solo: meglio toglierli presto). «bravo»: oltre al peso guarda
// i numeri su cui gli altri hanno passato o pescato (view.passi) e lascia quegli estremi a chi gioca dopo, tiene in
// mano numeri diversi e non lascia sulla fila un estremo che lui stesso non può più coprire.
// Nessun livello pesca quando ha una tessera che attacca (la fonte lo permette; il computer non lo fa).
import { numeri, punti, doppio } from './rules.js';

/** I due estremi dopo aver giocato la tessera da quel lato. */
function dopo(estremi, tessera, lato){
  const [x, y] = numeri(tessera);
  if (!estremi) return [x, y];
  const [sx, dx] = estremi;
  if (lato === 'sx') return [x === sx ? y : x, dx];
  return [sx, x === dx ? y : x];
}

function voto(view, m){
  const io = view.seat, n = view.seats;
  const resto = view.mano.filter((t) => t !== m.tessera);
  const fine = dopo(view.estremi, m.tessera, m.lato);
  let v = punti(m.tessera) + (doppio(m.tessera) ? 4 : 0);
  if (!resto.length) return 1000;
  // gli estremi che lascio: li so coprire io al prossimo giro?
  const miei = resto.filter((t) => numeri(t).some((x) => fine.includes(x))).length;
  v += miei ? 3 + Math.min(miei, 3) * 1.5 : -8;
  // numeri diversi in mano: più strade aperte
  v += new Set(resto.flatMap(numeri)).size * 0.8;
  // chi gioca dopo di me ha passato (o pescato) su questi numeri?
  for (let k = 1; k < n; k++){
    const p = (io + k) % n, passati = view.passi[p] || [];
    const fermo = fine.every((x) => passati.includes(x));
    const mezzo = fine.some((x) => passati.includes(x));
    const peso = k === 1 ? 1 : 0.4;
    v += (fermo ? 7 : mezzo ? 2 : 0) * peso;
    // chi ha poche tessere è vicino a chiudere: fermarlo vale di più
    if (fermo && view.quante[p] <= 2) v += 5 * peso;
  }
  // un numero quasi finito (sulla fila e in mano mia ci sono quasi tutte e sette le sue tessere) che ho ancora io
  for (const x of new Set(fine)){
    const viste = view.fila.filter((f) => f.a === x || f.b === x).length + 1 + resto.filter((t) => numeri(t).includes(x)).length;
    if (viste >= 6 && resto.some((t) => numeri(t).includes(x))) v += 3;
  }
  return v;
}

/** Sceglie una mossa. rnd: funzione che dà un numero in [0, 1) (per le prove si passa un generatore fisso). */
export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  const giocate = legal.filter((m) => m.type === 'gioca');
  if (!giocate.length) return legal[0];
  if (giocate.length === 1) return giocate[0];
  if (level === 'facile') return giocate[Math.floor(rnd() * giocate.length)];
  const f = level === 'bravo' ? (m) => voto(view, m) : (m) => punti(m.tessera) + (doppio(m.tessera) ? 1.5 : 0);
  let best = giocate[0], top = -Infinity;
  for (const m of giocate){ const v = f(m); if (v > top){ top = v; best = m; } }
  return best;
}
