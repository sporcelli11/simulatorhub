// Leghe · livello nascosto di ogni giocatore, per gioco e formato (per esempio Scopa a 2 e Scopone a 4 sono separati).
// Serve a formare gironi tra simili e a sciogliere le parità, non si mostra come numero: chi gioca vede una fascia.
// Modello Bayesiano di Weng e Lin (2011, «A Bayesian Approximation Method for Online Ranking», JMLR 12), variante
// Plackett-Luce, la stessa della libreria OpenSkill: vale per partite a due, a coppie e a più giocatori, con pari.
// Ogni giocatore ha mu (livello stimato) e sigma (incertezza); il valore prudente per ordinare è mu - 3 sigma.

export const RATING = Object.freeze({ mu: 25, sigma: 25 / 3, beta: 25 / 6, kappa: 0.0001 });

export const nuovoRating = () => ({ mu: RATING.mu, sigma: RATING.sigma, partite: 0 });

/** Valore prudente (ordinale): parte da 0 e sale man mano che il sistema è sicuro. */
export const ordinale = (r) => r.mu - 3 * r.sigma;

/**
 * Aggiorna i rating dopo una partita.
 * squadre: array di lati, ognuno un array di rating ({ mu, sigma }); in una partita a due, due lati da uno.
 * ranks: piazzamento di ogni lato (1 = primo, pari con lo stesso numero).
 * Restituisce nuovi lati con nuovi rating (non modifica quelli dati).
 */
export function aggiornaRating(squadre, ranks, { beta = RATING.beta, kappa = RATING.kappa } = {}){
  const k = squadre.length;
  if (k < 2 || ranks.length !== k) throw new Error('servono almeno due lati, ognuno con il suo piazzamento');
  const lati = squadre.map((t, i) => ({ mu: t.reduce((s, r) => s + r.mu, 0), s2: t.reduce((s, r) => s + r.sigma ** 2, 0), rank: ranks[i] }));
  const c = Math.sqrt(lati.reduce((s, l) => s + l.s2 + beta ** 2, 0));
  const e = lati.map((l) => Math.exp(l.mu / c));
  const sumQ = lati.map((q) => lati.reduce((s, l, i) => (l.rank >= q.rank ? s + e[i] : s), 0));
  const A = lati.map((q) => lati.filter((l) => l.rank === q.rank).length);
  return squadre.map((t, i) => {
    const li = lati[i];
    let omega = 0, delta = 0;
    for (let q = 0; q < k; q++){
      if (lati[q].rank > li.rank) continue;
      const quot = e[i] / sumQ[q];
      omega += ((q === i ? 1 : 0) - quot) / A[q];
      delta += (quot * (1 - quot)) / A[q];
    }
    const gamma = Math.sqrt(li.s2) / c;
    const Omega = omega * (li.s2 / c);
    const Delta = gamma * delta * (li.s2 / c ** 2);
    return t.map((r) => {
      const s2 = r.sigma ** 2;
      return { ...r, mu: r.mu + (s2 / li.s2) * Omega, sigma: r.sigma * Math.sqrt(Math.max(1 - (s2 / li.s2) * Delta, kappa)), partite: (r.partite || 0) + 1 };
    });
  });
}

/**
 * Fascia mostrata a chi gioca: «Principiante» fino alla prima vittoria, poi cinque fasce per valore prudente.
 * provvisoria: finché l'incertezza è alta la fascia ha un punto interrogativo (come il rating provvisorio di Lichess).
 */
export const FASCE = Object.freeze([
  { da: -Infinity, nome: 'Apprendista' },
  { da: 5, nome: 'Giocatore' },
  { da: 12, nome: 'Esperto' },
  { da: 20, nome: 'Campione' },
  { da: 27, nome: 'Maestro' },
]);

export function fasciaDi(r, { vinte = 1 } = {}){
  if (!vinte) return { nome: 'Principiante', provvisoria: false };
  const v = ordinale(r);
  const f = FASCE.reduce((x, y) => (v >= y.da ? y : x), FASCE[0]);
  return { nome: f.nome, provvisoria: r.sigma > 5 };
}
