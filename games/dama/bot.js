// Dama italiana · il computer al tavolo. Guarda avanti qualche mossa (minimax con potatura alfa-beta) e conta i pezzi:
// una pedina vale 100, una dama 260, più qualcosa per le pedine avanzate e per chi tiene l'ultima riga.
// facile: una mossa avanti e ogni tanto sbaglia · normale: 4 mezze mosse · bravo: 6 mezze mosse.
// Non offre la patta, la accetta solo se sta peggio, non abbandona.
import { mosse, esegui, coloreDi, eDama } from './rules.js';

const PROFONDO = { facile: 1, normale: 4, bravo: 6 };

/** Quanto sta bene `posto` su questa damiera. */
export function valuta(board, posto){
  let v = 0;
  for (let i = 0; i < 64; i++){
    const p = board[i];
    if (p == null) continue;
    const c = coloreDi(p), r = Math.floor(i / 8), avanti = c === 0 ? r : 7 - r;
    let x = eDama(p) ? 260 : 100 + avanti * 4 + (avanti === 0 ? 8 : 0);
    const col = i % 8;
    if (col >= 2 && col <= 5) x += 3;
    v += c === posto ? x : -x;
  }
  return v;
}

function cerca(board, turno, posto, profondo, alfa, beta){
  const tutte = mosse(board, turno);
  if (!tutte.length) return turno === posto ? -100000 - profondo : 100000 + profondo;
  if (profondo <= 0 && !tutte[0].presi.length) return valuta(board, posto);
  if (profondo <= -4) return valuta(board, posto);
  let meglio = turno === posto ? -Infinity : Infinity;
  for (const m of tutte){
    const v = cerca(esegui(board, m).board, 1 - turno, posto, profondo - 1, alfa, beta);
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
  let scelte = [], top = -Infinity;
  for (const a of mie){
    const m = tutte.find((x) => x.path.length === a.path.length && x.path.every((y, i) => y === a.path[i]));
    if (!m) continue;
    const v = cerca(esegui(view.board, m).board, 1 - posto, posto, profondo - 1, -Infinity, Infinity);
    if (v > top){ top = v; scelte = [a]; } else if (v === top) scelte.push(a);
  }
  return scelte.length ? scelte[Math.floor(rnd() * scelte.length)] : mie[0];
}
