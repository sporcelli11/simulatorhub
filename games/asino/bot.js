// Asino · giocatore del computer. Vede soltanto la propria vista: la sua mano e quante carte hanno gli altri. Le carte
// del vicino sono coperte e mescolate dal tavolo a ogni turno: una posizione vale l'altra, quindi sceglie a caso, a
// ogni livello (nell'Asino non c'è una mossa più brava di un'altra). Pesca e basta: il dito che si posa sulla carta lo
// mostrano gli schermi (ui.frames), così il suo turno non dura il doppio.
export function chooseMove(view, legal, { rnd = Math.random } = {}){
  // la penitenza la scelgono le persone
  const astieni = legal.find((a) => a.type === 'astieni');
  if (astieni) return astieni;
  const pesche = legal.filter((a) => a.type === 'pesca');
  if (!pesche.length) return null;
  // gioca al posto di una persona che aveva già il dito su una carta (tempo scaduto): prende quella
  const puntata = pesche.find((a) => a.pos === view.dito);
  return puntata || pesche[Math.min(pesche.length - 1, Math.floor(rnd() * pesche.length))];
}
