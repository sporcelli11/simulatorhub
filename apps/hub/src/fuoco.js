// Desco · vista dinamica (brief dell'11/12/2026: «mostrare solo ciò che serve nel momento giusto»).
// Con pochi posti si vede tutto. Quando i posti sono tanti (più della soglia) ogni posto ha un ruolo nel momento:
//   fu-turno   tocca a lui: si vede tutto, più in evidenza;
//   fu-vicino  conta adesso anche lui (chi offre la carta, il vicino con cui si scambia): si vede tutto;
//   fu-quieto  aspetta: restano pedina, nome e il dato che serve (vite, gettoni, carte in mano come numero);
//              il resto (le carte coperte disegnate una per una, i segni ripetuti) è .fu-extra e sparisce.
// La fase della partita (preparazione, gioco, risultato, fine) è una classe sulla radice: a fine mano, quando le carte
// si scoprono, tutto torna in vista (fase «risultato»). Qui non ci sono regole di gioco: chi è di turno lo dice la vista
// del tavolo, il gioco passa i posti. Le informazioni che servono a decidere non sono mai .fu-extra: un numero resta
// sempre (i dorsi spariscono, il conto «3 carte» resta), e sul telefono un posto quieto toccato si apre (fuoco.css).

/** Quanti posti stanno bene tutti in vista: oltre, la vista diventa dinamica. */
export const SOGLIA = 4;

/**
 * n: i posti disegnati; turno: il posto (o i posti) di turno; vicini: i posti che contano adesso; fase: 'gioco' |
 * 'preparazione' | 'risultato' | 'fine'; soglia: oltre quanti posti si alleggerisce.
 * → { folla, classe (per la radice, con lo spazio davanti), posto(seat) → classe del posto (con lo spazio davanti) }
 */
export function fuoco(n, { turno = [], vicini = [], fase = 'gioco', soglia = SOGLIA } = {}){
  const t = new Set([].concat(turno).filter((x) => x != null));
  const vi = new Set([].concat(vicini).filter((x) => x != null));
  // a fine mano (o di partita) tutto torna in vista: le carte scoperte sono la cosa da guardare
  const folla = n > soglia && fase === 'gioco';
  return {
    folla,
    classe: ` fu-fase-${fase}${folla ? ' fu-folla' : ''}`,
    posto(seat){
      if (t.has(seat)) return ' fu-turno';
      if (vi.has(seat)) return ' fu-vicino';
      return folla ? ' fu-quieto' : '';
    },
    /** Attributi del posto: un posto quieto si può toccare (o raggiungere con la tastiera) per aprirlo. */
    apri(seat){ return folla && !t.has(seat) && !vi.has(seat) ? ' tabindex="0"' : ''; },
  };
}

/** La classifica della fine con tanti giocatori: sulla TV, che non si scorre, va in due colonne da 6 righe e in tre da
 *  11 (tv.css), così ogni nome resta in vista (audit visivo dell'11/12/2026: il Cucù in 12 ne mostrava 4). Sul
 *  telefono la fine scorre e resta una colonna. → classe da aggiungere a .fine-punti (con lo spazio davanti) */
export const colonneFine = (n) => (n > 10 ? ' fine-tre' : n > 5 ? ' fine-due' : '');
