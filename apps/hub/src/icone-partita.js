// Icone della partita (pelle «Sul tavolo», 09 §2.3 e §5): ogni numero dei conti ha la sua icona. Dal 05/12/2026 tutte
// le icone stanno in icons.js, con il registro dei significati (14-informazioni-come-entita.md): qui resta il nome che
// i giochi già usano, icona('gettone'), per non toccare ogni ui.js.
import { ICON } from './icons.js';

export const ICONE = ICON;

/** Le icone che un gioco può chiedere per i suoi conti (conta() in frasi.js). */
export const icona = (nome) => ICONE[nome] || '';
