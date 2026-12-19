// Cavadduzzu · il computer al tavolo. È un gioco di pura fortuna: sceglie un cavallo a caso, e scopre le carte solo
// se tiene lui il mazzo (al posto di chi si è scollegato, se il capotavola ha scelto «Gioca il computer»).
export function chooseMove(view, legal, { rnd = Math.random } = {}){
  if (!legal.length) return null;
  return legal[Math.floor(rnd() * legal.length)] || legal[0];
}
