// Leghe · dal risultato di una partita al piazzamento di ogni posto e ai punti di lega. Logica pura, la stessa per
// le leghe tra amici (services/lega) e per la Lega Desco pubblica (pubblica.js). Progetto:
// docs/gaming-hub/leghe/01-progetto.md §3.
//
// Il risultato è quello di status().result del gioco (packages/engine/src/match.js). Tre forme:
//   - points per posto o per coppia (Briscola, Scopa, Scopone, Tressette, Rubamazzo, Burraco): più punti, più su;
//     se points ha meno voci dei posti, si gioca a coppie e la coppia di un posto è posto % coppie;
//   - ranking, l'ordine dei posti dal primo all'ultimo (Scala 40, Cucù, Sette e mezzo, Mercante in fiera);
//   - solo winners (Tombola): chi ha fatto tombola è primo, gli altri vengono dopo, pari tra loro.
// winners, quando c'è, ha sempre l'ultima parola sul primo posto (anche pari tra più posti).

const range = (n) => Array.from({ length: n }, (_, i) => i);

/** Quanti «lati» ha la partita: le coppie se si gioca a coppie, altrimenti i posti. */
export function lati(result, n){
  const len = Array.isArray(result?.points) ? result.points.length : n;
  return len > 1 && len < n && n % len === 0 ? len : n;
}

/** Il lato di un posto: la coppia (posto % coppie) o il posto stesso. */
export const latoDi = (seat, nLati, n) => (nLati < n ? seat % nLati : seat);

/**
 * Piazzamento di ogni posto: 1 è il primo; chi finisce pari ha lo stesso numero, e chi viene dopo salta i posti
 * (due primi, poi un terzo). Restituisce { posti: [rank per posto], lati: [rank per lato], nLati }.
 */
export function piazzamenti(result, n){
  if (!result || !Number.isInteger(n) || n < 2) throw new Error('risultato o numero di posti non valido');
  const nLati = lati(result, n);
  const vinti = new Set((Array.isArray(result.winners) ? result.winners : []).filter((w) => Number.isInteger(w) && w >= 0 && w < nLati));
  let valore;                                     // più alto è meglio
  if (nLati === n && Array.isArray(result.ranking) && result.ranking.length === n) valore = (l) => -result.ranking.indexOf(l);
  else if (Array.isArray(result.points) && result.points.length === nLati) valore = (l) => Number(result.points[l]) || 0;
  else valore = () => 0;
  const ranks = range(nLati).map((l) => {
    if (vinti.has(l)) return 1;
    const meglio = range(nLati).filter((o) => o !== l && (vinti.has(o) || valore(o) > valore(l)));
    return 1 + meglio.length;
  });
  return { posti: range(n).map((s) => ranks[latoDi(s, nLati, n)]), lati: ranks, nLati };
}

/** Chi ha vinto da solo, chi è pari al primo posto, chi ha perso: per le statistiche della classifica. */
export function esitoDi(rank, ranksLati){
  if (rank !== 1) return 'persa';
  return ranksLati.filter((r) => r === 1).length > 1 ? 'pari' : 'vinta';
}

/**
 * Formati di punteggio delle leghe tra amici.
 *   vittorie  3 a chi vince (il lato primo senza pari: da solo o in coppia, 3 a testa), 1 a testa a chi finisce pari
 *             al primo posto (è un pari, non una vittoria: esitoDi), 0 agli altri (consigliato)
 *   posizione l'ultima posizione vale 1, ogni posizione più su uno in più (in due: 2 e 1; in quattro: 4, 3, 2, 1);
 *             chi finisce pari prende i punti della posizione più alta tra quelle che divide (due secondi in quattro:
 *             4, 3, 3, 1; in Tombola chi non fa tombola è secondo: in cinque 5 e 4 agli altri)
 */
export const FORMATI = Object.freeze({
  vittorie: { nome: 'Vittorie', spiega: 'Chi vince riceve 3 punti. In caso di parità al primo posto, ogni giocatore a pari merito riceve 1 punto; gli altri non ricevono punti.' },
  posizione: { nome: 'Posizione', spiega: 'L’ultimo in classifica prende 1 punto. Ogni posizione più in alto vale un punto in più. In caso di parità, tutti ricevono i punti della posizione più alta.' },
});

export function puntiPartita(rank, ranksLati, formato = 'vittorie'){
  const nLati = ranksLati.length;
  if (formato === 'posizione') return nLati - rank + 1;
  const esito = esitoDi(rank, ranksLati);
  return esito === 'vinta' ? 3 : esito === 'pari' ? 1 : 0;
}

/**
 * Punti della Lega Desco pubblica (sempre positivi: una partita finita vale sempre qualcosa).
 * In due lati: vittoria 3, pari 2, sconfitta 1. In più lati: da 3 al primo a 1 all'ultimo, in proporzione.
 */
export function puntiPubblici(rank, ranksLati){
  const nLati = ranksLati.length;
  if (nLati === 2){ const e = esitoDi(rank, ranksLati); return e === 'vinta' ? 3 : e === 'pari' ? 2 : 1; }
  return Math.round((1 + 2 * (nLati - rank) / (nLati - 1)) * 10) / 10;
}
