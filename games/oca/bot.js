// Gioco dell'oca · il computer al tavolo. La mossa è una sola: lanciare i dadi. Non c'è niente da scegliere, quindi
// i livelli (facile, normale, bravo) giocano uguale.
export function chooseMove(view, legal){
  return legal[0] || null;
}
