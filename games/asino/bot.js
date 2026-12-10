// Asino · giocatore del computer. Vede soltanto la propria vista: la sua mano e quante carte hanno gli altri. Le carte
// del vicino sono coperte e mescolate dal tavolo a ogni turno: una posizione vale l'altra, quindi sceglie a caso, a
// ogni livello (nell'Asino non c'è una mossa più brava di un'altra).
export function chooseMove(view, legal, { rnd = Math.random } = {}){
  if (!legal.length) return null;
  return legal[Math.min(legal.length - 1, Math.floor(rnd() * legal.length))];
}
