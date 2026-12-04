// Icone della partita (pelle «Sul tavolo», 09 §2.3 e §5): ogni numero dei conti ha la sua icona. Stesso disegno di
// icons.js (viewBox 24, tratto 2,2, estremi tondi, currentColor); qui solo quelle che servono ai conti dei giochi, in
// un file a sé per non toccare icons.js (PL-A). Se un giorno servono anche fuori dalla partita, si spostano là.
import { ICON } from './icons.js';

const ico = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const ICONE = {
  ...ICON,
  // un gettone di gioco: disco con il bordo a tacche
  gettone: ico('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3"/>'),
  // una vita (Cucù)
  vita: ico('<path d="M12 20s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.3a4.1 4.1 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" fill="currentColor" stroke="none"/>'),
  // punti: la stella piena
  punti: ICON.stella,
  // il mazzo da cui si pesca: tre carte una sull'altra
  mazzo: ico('<rect x="5" y="7" width="11" height="14" rx="2"/><path d="M8 4h9a2 2 0 0 1 2 2v12"/>'),
  // le mani giocate (Sette e mezzo, Cucù): un giro di frecce
  giro: ico('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.8 4.5v3.8H16"/>'),
};

/** Le icone che un gioco può chiedere per i suoi conti (conta() in frasi.js). */
export const icona = (nome) => ICONE[nome] || '';
