// Bowling · punteggio dei dieci birilli per N frame (10 la partita, 5 la partita veloce: l'ultimo frame vale come il
// decimo, con il terzo tiro dopo strike o spare). Puro: riceve l'elenco dei birilli abbattuti a ogni tiro.

const mark = n => n === 0 ? '–' : String(n);

/** Stato completo della partita dai tiri fatti finora. */
export function scoreGame(rolls, nFrames = 10){
  const frames = [];
  let i = 0, running = 0, open = true, strikes = 0, spares = 0, complete = false;
  for (let f = 0; f < nFrames; f++){
    const last = f === nFrames - 1;
    const fr = { rolls: [], marks: [], score: null, total: null, done: false };
    frames.push(fr);
    if (i < rolls.length){
      if (!last){
        const a = rolls[i];
        if (a === 10){
          fr.rolls = [10]; fr.marks = ['X']; fr.done = true; strikes++;
          if (i + 2 < rolls.length) fr.score = 10 + rolls[i + 1] + rolls[i + 2];
          i += 1;
        } else if (i + 1 < rolls.length){
          const b = rolls[i + 1];
          fr.rolls = [a, b]; fr.done = true;
          if (a + b === 10){ fr.marks = [mark(a), '/']; spares++; if (i + 2 < rolls.length) fr.score = 10 + rolls[i + 2]; }
          else { fr.marks = [mark(a), mark(b)]; fr.score = a + b; }
          i += 2;
        } else { fr.rolls = [a]; fr.marks = [mark(a)]; i += 1; }
      } else {
        const r = rolls.slice(i, i + 3), [a, b, c] = r;
        const bonus = a === 10 || (r.length > 1 && a + b === 10);
        const n = bonus ? 3 : 2;
        fr.rolls = r.slice(0, n);
        fr.marks.push(a === 10 ? 'X' : mark(a));
        if (r.length > 1) fr.marks.push(a === 10 ? (b === 10 ? 'X' : mark(b)) : a + b === 10 ? '/' : mark(b));
        if (bonus && r.length > 2) fr.marks.push(a === 10 && b !== 10 ? (b + c === 10 ? '/' : mark(c)) : c === 10 ? 'X' : mark(c));
        for (const m of fr.marks){ if (m === 'X') strikes++; else if (m === '/') spares++; }
        if (fr.rolls.length === n){ fr.done = true; fr.score = fr.rolls.reduce((s, v) => s + v, 0); complete = true; }
        i += fr.rolls.length;
      }
    }
    if (open && fr.score != null){ running += fr.score; fr.total = running; } else open = false;
  }
  return { frames, total: running, complete, strikes, spares, nFrames };
}

/** Il prossimo tiro: frame e tiro (da 0), birilli in piedi prima del tiro, rastrelliera nuova o no, partita finita. */
export function nextRoll(rolls, nFrames = 10){
  const s = scoreGame(rolls, nFrames);
  if (s.complete) return { over: true, frame: nFrames - 1, roll: s.frames[nFrames - 1].rolls.length, fresh: false, standing: 0 };
  const f = s.frames.findIndex(fr => !fr.done), fr = s.frames[f], r = fr.rolls;
  if (r.length === 0) return { over: false, frame: f, roll: 0, fresh: true, standing: 10 };
  if (f < nFrames - 1) return { over: false, frame: f, roll: 1, fresh: false, standing: 10 - r[0] };
  // ultimo frame
  if (r.length === 1) return r[0] === 10 ? { over: false, frame: f, roll: 1, fresh: true, standing: 10 } : { over: false, frame: f, roll: 1, fresh: false, standing: 10 - r[0] };
  const fresh = r[0] === 10 ? r[1] === 10 : true;         // dopo due strike o dopo uno spare la rastrelliera è nuova
  return { over: false, frame: f, roll: 2, fresh, standing: fresh ? 10 : 10 - r[1] };
}

/** true se `pins` è un tiro possibile adesso. */
export function canRoll(rolls, pins, nFrames = 10){
  const n = nextRoll(rolls, nFrames);
  return !n.over && Number.isInteger(pins) && pins >= 0 && pins <= n.standing;
}
