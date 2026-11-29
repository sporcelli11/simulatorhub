// Laboratorio · piani della prova guidata (MS-P3-08): i gesti chiave dei quattro giochi (docs/SPORTS_COMPARISON.md
// §4.1 e i GDD), più un tratto di movimenti normali senza colpi per contare i falsi positivi. 30 ripetizioni per gesto
// è l'obiettivo del dataset (MS-P3-11); qui 10 per sessione, così una sessione dura pochi minuti e si ripete.
// Testi per chi gioca in italiano, ≤ 80 caratteri; nessuna parola che inviti a lanciare il telefono.

export const LAB_PLANS = Object.freeze([
  { id: 'table-tennis', game: 'table-tennis', title: 'Tennis tavolo', grip: 'Telefono come una racchetta da ping pong, presa a stretta di mano.',
    space: 'Spazio libero: 1 m attorno a te.', steps: [
      { gesture: 'dritto-corto', say: 'Dritto corto, di polso', reps: 10, windowMs: 2500, restMs: 1500 },
      { gesture: 'rovescio-corto', say: 'Rovescio corto, di polso', reps: 10, windowMs: 2500, restMs: 1500 },
    ] },
  { id: 'pickleball', game: 'pickleball', title: 'Pickleball', grip: 'Telefono come una paletta, ben chiuso nella mano.',
    space: 'Spazio libero: 1,5 m attorno a te.', steps: [
      { gesture: 'dink', say: 'Colpo morbido (dink): corto e lento', reps: 10, windowMs: 2500, restMs: 1500 },
      { gesture: 'drive', say: 'Colpo deciso (drive): ampio e veloce', reps: 10, windowMs: 2500, restMs: 1500 },
    ] },
  { id: 'golf', game: 'golf', title: 'Golf', grip: 'Telefono tra le due mani come il manico di una mazza.',
    space: 'Spazio libero: 1,5 m attorno a te, nessuno vicino. Usa il laccio.', steps: [
      { gesture: 'mezzo-swing', say: 'Mezzo swing lento, con tutte e due le mani', reps: 10, windowMs: 6000, restMs: 3000 },
    ] },
  { id: 'bowling', game: 'bowling', title: 'Bowling', grip: 'Telefono in una mano, braccio rilassato lungo il fianco.',
    space: 'Spazio libero davanti e dietro di te. Usa il laccio: il telefono resta in mano.', steps: [
      { gesture: 'pendolo', say: 'Braccio indietro e poi avanti, come un pendolo', reps: 10, windowMs: 6000, restMs: 3000 },
    ] },
  { id: 'riposo', game: 'debug', title: 'Movimenti normali (nessun colpo)', grip: 'Tieni il telefono come vuoi.',
    space: 'Muoviti come faresti tra un colpo e l\'altro.', steps: [
      { gesture: 'nessun-colpo', say: 'Muoviti normalmente, senza fare colpi', reps: 1, windowMs: 30000, restMs: 0, neg: true },
    ] },
]);

/** Versione corta per le prove automatiche (?labfast): 2 ripetizioni, finestre brevi. */
export function fastPlan(plan){
  return { ...plan, steps: plan.steps.map(s => ({ ...s, reps: Math.min(2, s.reps), windowMs: Math.min(1500, s.windowMs), restMs: 300 })) };
}
