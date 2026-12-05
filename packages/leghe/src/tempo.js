// Leghe · il calendario si conta all'ora italiana: il giorno, la settimana (da lunedì a domenica) e il mese finiscono
// a mezzanotte di Roma, anche quando il server gira altrove. Funzioni pure (Intl c'è in Node e nei Workers).

const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

/** Data e ora di Roma di un istante: { y, m, d, h, min, s } (m da 1 a 12). */
export function aRoma(ts){
  const p = Object.fromEntries(FMT.formatToParts(new Date(ts)).filter((x) => x.type !== 'literal').map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute, s: p.second };
}

/** Scarto di Roma rispetto a UTC in quell'istante, in millisecondi (+1 h d'inverno, +2 h d'estate). */
function scarto(ts){
  const r = aRoma(ts);
  return Date.UTC(r.y, r.m - 1, r.d, r.h, r.min, r.s) - Math.floor(ts / 1000) * 1000;
}

/** L'istante della mezzanotte di Roma del giorno (y, m, d); m da 1 a 12, d può uscire dal mese (si riporta). */
export function mezzanotte(y, m, d){
  const guess = Date.UTC(y, m - 1, d);
  return guess - scarto(guess - scarto(guess));
}

const due = (x) => String(x).padStart(2, '0');

/** Mezzanotte di Roma all'inizio del giorno di ts. */
export const inizioGiorno = (ts) => { const r = aRoma(ts); return mezzanotte(r.y, r.m, r.d); };

/** Mezzanotte di Roma all'inizio del giorno che viene n giorni di calendario dopo quello di ts. Si contano i giorni,
 *  non le 24 ore: col cambio dell'ora un giorno ne dura 23 o 25. */
export const giorniDopo = (ts, n) => { const r = aRoma(ts); return mezzanotte(r.y, r.m, r.d + n); };

/** Il giorno di Roma, '2026-12-05'. */
export const giornoDi = (ts) => { const r = aRoma(ts); return `${r.y}-${due(r.m)}-${due(r.d)}`; };

/** Il mese di Roma, '2026-12'. */
export const meseDi = (ts) => { const r = aRoma(ts); return `${r.y}-${due(r.m)}`; };

/** Inizio del mese successivo a quello di ts (mezzanotte di Roma del primo del mese). */
export function inizioMeseDopo(ts){ const r = aRoma(ts); return r.m === 12 ? mezzanotte(r.y + 1, 1, 1) : mezzanotte(r.y, r.m + 1, 1); }

/** Inizio della settimana di ts: lunedì a mezzanotte, ora di Roma. */
export function inizioSettimana(ts){
  const r = aRoma(ts);
  const dow = (new Date(Date.UTC(r.y, r.m - 1, r.d)).getUTCDay() + 6) % 7;   // lunedì 0
  return mezzanotte(r.y, r.m, r.d - dow);
}

/** Settimana ISO di Roma, '2026-W49' (la settimana appartiene all'anno del suo giovedì). */
export function settimanaDi(ts){
  const r = aRoma(ts);
  const d = new Date(Date.UTC(r.y, r.m - 1, r.d));
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow + 3);                        // giovedì della stessa settimana
  const anno = d.getUTCFullYear();
  const n = 1 + Math.floor((d - Date.UTC(anno, 0, 1)) / 86400000 / 7);
  return `${anno}-W${due(n)}`;
}

export const GIORNO = 24 * 3600 * 1000;
