// Golf · punteggio a colpi. Puro. Per ogni buca si contano i colpi (penalità comprese) e si confrontano con il par.
// Dopo MAX_STROKES colpi senza imbucare si raccoglie la palla e si passa alla buca dopo: nessuno resta bloccato.
// Il giro è già a turni (più giocatori, uno alla volta), anche se per ora si gioca da soli.

export const MAX_STROKES = 8;

/** Nome del risultato di una buca, come si dice in Italia sui campi. */
export function scoreName(strokes, par){
  if (!(strokes > 0) || !(par > 0)) return '';
  if (strokes === 1) return 'Buca in uno';
  const d = strokes - par;
  if (d <= -3) return 'Albatross';
  if (d === -2) return 'Eagle';
  if (d === -1) return 'Birdie';
  if (d === 0) return 'Par';
  if (d === 1) return 'Bogey';
  if (d === 2) return 'Doppio bogey';
  if (d === 3) return 'Triplo bogey';
  return `${d} sopra il par`;
}

/** Scarto dal par in breve: «Pari», «+2», «−1». */
export function relText(diff){
  if (!Number.isFinite(diff)) return '';
  return diff === 0 ? 'Pari' : diff > 0 ? `+${diff}` : `−${-diff}`;
}

/** 'under' | 'par' | 'over': per i colori del cartellino */
export const scoreTone = (strokes, par) => (strokes < par ? 'under' : strokes === par ? 'par' : 'over');

/**
 * Un giro: pars = par delle buche, players = nomi. Ogni giocatore ha i suoi colpi; il turno passa al successivo che
 * non ha ancora finito la buca. stroke() conta un colpo, penalty() un colpo di penalità, holed() chiude la buca;
 * a MAX_STROKES la buca si chiude da sola («palla raccolta»).
 */
export function createRound({ pars, players = ['Tu'], maxStrokes = MAX_STROKES } = {}){
  if (!Array.isArray(pars) || !pars.length) throw new RangeError('createRound: servono le buche');
  const P = players.map(name => ({ name, card: [], strokes: 0, done: false, penalties: 0 }));
  let hole = 0, turn = 0, over = false;
  const cur = () => P[turn];
  function close(p, holed){
    p.done = true;
    p.card.push({ hole, par: pars[hole], strokes: p.strokes, holed, pickedUp: !holed, penalties: p.penalties, name: holed ? scoreName(p.strokes, pars[hole]) : 'Palla raccolta' });
  }
  function advance(){
    if (P.every(p => p.done)){
      if (hole + 1 >= pars.length){ over = true; return { holeOver: true, roundOver: true }; }
      return { holeOver: true, roundOver: false };
    }
    do { turn = (turn + 1) % P.length; } while (P[turn].done);
    return { holeOver: false, roundOver: false };
  }
  const api = {
    get hole(){ return hole; },
    get par(){ return pars[hole]; },
    get turn(){ return turn; },
    get over(){ return over; },
    get strokes(){ return cur().strokes; },
    get players(){ return P.map(p => ({ name: p.name, strokes: p.strokes, done: p.done, card: p.card.map(c => ({ ...c })) })); },
    /** un colpo giocato: { strokes, limit } (limit: non ne restano altri) */
    stroke(){ const p = cur(); if (over || p.done) return null; p.strokes++; return { strokes: p.strokes, limit: p.strokes >= maxStrokes }; },
    /** colpo di penalità (acqua, fuori campo) */
    penalty(){ const p = cur(); if (over || p.done) return null; p.strokes++; p.penalties++; return { strokes: p.strokes, limit: p.strokes >= maxStrokes }; },
    /** palla in buca: chiude la buca per chi sta giocando */
    holed(){ const p = cur(); if (over || p.done) return null; close(p, true); return { entry: { ...p.card.at(-1) }, ...advance() }; },
    /** palla raccolta (limite di colpi) */
    pickUp(){ const p = cur(); if (over || p.done) return null; p.strokes = Math.max(p.strokes, maxStrokes); close(p, false); return { entry: { ...p.card.at(-1) }, ...advance() }; },
    /** il colpo è finito senza imbucare: tocca al prossimo che deve ancora finire (da soli: sempre lo stesso) */
    pass(){ if (over) return null; return advance(); },
    /** buca successiva (dopo holeOver) */
    nextHole(){
      if (over || !P.every(p => p.done)) return false;
      hole++; turn = 0;
      for (const p of P){ p.strokes = 0; p.penalties = 0; p.done = false; }
      return true;
    },
    /** totale di un giocatore: { strokes, par (delle buche giocate), diff } */
    total(i = 0){
      const card = P[i].card, strokes = card.reduce((n, c) => n + c.strokes, 0), par = card.reduce((n, c) => n + c.par, 0);
      return { strokes, par, diff: strokes - par, holes: card.length };
    },
  };
  return api;
}
