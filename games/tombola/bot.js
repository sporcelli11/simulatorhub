// Tombola · il computer al tavolo (studio «Dove e contro chi», 07/12: «Contro il computer» anche nella Tombola). Il
// computer tiene le sue cartelle e i premi gli arrivano da soli, come a tutti (rules.js: i numeri si segnano da soli).
// Non tiene mai il banco: al «Via!» i computer si siedono dopo le persone (services/table, iniziaPartita) e il banco è
// il posto 0. Estrae solo al posto di chi tiene il banco e si è scollegato, se il capotavola ha scelto «Gioca il
// computer» (sostituto, G13): l'unica mossa che c'è.
/** Sceglie una mossa: nella Tombola ce n'è al più una, «estrai». */
export function chooseMove(view, legal){
  return legal[0] || null;
}
