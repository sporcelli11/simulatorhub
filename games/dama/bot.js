// Dama italiana · il computer al tavolo. Guarda avanti qualche mossa (minimax con potatura alfa-beta) e conta i pezzi:
// una pedina vale 100, una dama 260, più qualcosa per le pedine avanzate e per chi tiene l'ultima riga.
// facile: una mossa avanti e ogni tanto sbaglia · normale: 4 mezze mosse · bravo: 6 mezze mosse.
// Non offre la patta, la accetta solo se sta peggio, non abbandona.
// Quando è avanti non va da solo verso la patta (audit del 18/12/2026, docs/qa/audit-giochi/tavoliere.md: tra due
// «normale», con una dama o tre pedine in più pareggiava una partita su quattro): nella ricerca la posizione che torna per la terza volta e le 40
// mosse di dama senza prese valgono come una patta, la posizione già vista vale un po' meno; nel finale chi ha più
// pezzi va a cercare con le dame i pezzi dell'altro, e con le 40 mosse vicine preferisce muovere una pedina.
import { mosse, esegui, coloreDi, eDama } from './rules.js';

const PROFONDO = { facile: 1, normale: 4, bravo: 6 };

/** Quanto sta bene `posto` su questa damiera. */
export function valuta(board, posto){
  let v = 0;
  const forza = [0, 0], dame = [[], []], tutti = [[], []];
  for (let i = 0; i < 64; i++){
    const p = board[i];
    if (p == null) continue;
    const c = coloreDi(p), r = Math.floor(i / 8), avanti = c === 0 ? r : 7 - r;
    let x = eDama(p) ? 260 : 100 + avanti * 4 + (avanti === 0 ? 8 : 0);
    const col = i % 8;
    if (col >= 2 && col <= 5) x += 3;
    v += c === posto ? x : -x;
    forza[c] += eDama(p) ? 260 : 100;
    tutti[c].push(i);
    if (eDama(p)) dame[c].push(i);
  }
  // il finale: chi è avanti di almeno una pedina, con pochi pezzi, avvicina le sue dame ai pezzi dell'altro
  const n = tutti[0].length + tutti[1].length;
  if (n <= 12 && Math.abs(forza[0] - forza[1]) >= 100){
    const forte = forza[0] > forza[1] ? 0 : 1;
    const dist = (a, b) => Math.max(Math.abs(Math.floor(a / 8) - Math.floor(b / 8)), Math.abs(a % 8 - b % 8));
    let caccia = 0;
    for (const d of dame[forte]) caccia -= Math.min(...tutti[1 - forte].map((x) => dist(d, x)));
    v += (forte === posto ? 1 : -1) * caccia * 4;
  }
  return v;
}

/** Le regole di patta che il computer conosce mentre cerca (rules.js): la stessa posizione per la terza volta e le 40
 *  mosse di dama a testa senza prese. `viste`: le posizioni già comparse che possono tornare (dalla vista) · `quiete`: le
 *  mezze mosse di dama senza prese fatte finora. */
const patta = (board, turno, viste, quiete) => quiete >= 80
  || (viste && (viste[`${turno}${board.map((p) => p || '.').join('')}`] || 0) >= 2);

function cerca(board, turno, posto, profondo, alfa, beta, viste = null, quiete = 0){
  if (patta(board, turno, viste, quiete)) return 0;
  const tutte = mosse(board, turno);
  if (!tutte.length) return turno === posto ? -100000 - profondo : 100000 + profondo;
  if (profondo <= 0 && !tutte[0].presi.length) return valuta(board, posto);
  if (profondo <= -4) return valuta(board, posto);
  let meglio = turno === posto ? -Infinity : Infinity;
  for (const m of tutte){
    // dopo una presa o una mossa di pedina le posizioni di prima non tornano più
    const ferma = !m.presi.length && eDama(board[m.path[0]]);
    const v = cerca(esegui(board, m).board, 1 - turno, posto, profondo - 1, alfa, beta,
      ferma ? viste : null, ferma ? quiete + 1 : 0);
    if (turno === posto){ if (v > meglio) meglio = v; if (v > alfa) alfa = v; }
    else { if (v < meglio) meglio = v; if (v < beta) beta = v; }
    if (alfa >= beta) break;
  }
  return meglio;
}

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  const posto = view.turn, mie = legal.filter((a) => a.type === 'muovi');
  if (posto == null || !mie.length){
    const accetta = legal.find((a) => a.type === 'accetta-patta');
    return accetta || legal[0];
  }
  const accetta = legal.find((a) => a.type === 'accetta-patta');
  if (accetta && valuta(view.board, posto) < -120) return accetta;
  if (level === 'facile' && rnd() < 0.3) return mie[Math.floor(rnd() * mie.length)];
  const tutte = mosse(view.board, posto), profondo = PROFONDO[level] ?? PROFONDO.normale;
  const viste = view.viste || {}, quiete = view.quiete || 0;
  let scelte = [], top = -Infinity;
  for (const a of mie){
    const m = tutte.find((x) => x.path.length === a.path.length && x.path.every((y, i) => y === a.path[i]));
    if (!m) continue;
    const dopo = esegui(view.board, m).board, ferma = !m.presi.length && eDama(view.board[m.path[0]]);
    let v = cerca(dopo, 1 - posto, posto, profondo - 1, -Infinity, Infinity, ferma ? viste : null, ferma ? quiete + 1 : 0);
    // chi è avanti torna volentieri meno su una posizione già vista, e con le 40 mosse vicine muove una pedina
    if (v > 0){
      if (ferma) v -= 40 * (viste[`${1 - posto}${dopo.map((p) => p || '.').join('')}`] || 0);
      if (quiete >= 40 && !ferma && !m.presi.length) v += 30;
    }
    if (v > top){ top = v; scelte = [a]; } else if (v === top) scelte.push(a);
  }
  return scelte.length ? scelte[Math.floor(rnd() * scelte.length)] : mie[0];
}
