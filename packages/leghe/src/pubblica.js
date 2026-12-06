// Lega Tavolata (pubblica) · logica pura di divisioni, gironi settimanali, punti, promozioni e retrocessioni.
// Progetto: docs/gaming-hub/leghe/01-progetto.md §5. Richiede l'account (G10) e l'abbinamento automatico: le partite
// in stanza, su invito o contro il computer non contano qui (contano nelle leghe tra amici). Il collegamento al
// server arriva con la piattaforma (infra/fondamenta): qui ci sono le regole, provate da test/leghe/pubblica.test.mjs.
//
// Settimana da lunedì a domenica, ora di Roma; gironi da 20 persone della stessa divisione e di livello simile;
// contano le 10 migliori partite della settimana; salire è facile in basso, scendere è raro e protetto.

import { ordinale } from './rating.js';
import { settimanaDi } from './tempo.js';

/** Le sette divisioni, dalla più bassa alla più alta. Nomi dei metalli, scelti dall'utente il 06/12/2026
 *  (docs/DECISIONI.md G13: «I nomi vanno bene, Diamante, come in molte app»): Diamante in cima. */
export const DIVISIONI = Object.freeze([
  { n: 1, nome: 'Legno', salgono: 8, scendono: 0 },
  { n: 2, nome: 'Ferro', salgono: 8, scendono: 0 },
  { n: 3, nome: 'Bronzo', salgono: 6, scendono: 0 },
  { n: 4, nome: 'Argento', salgono: 5, scendono: 3 },
  { n: 5, nome: 'Oro', salgono: 4, scendono: 3 },
  { n: 6, nome: 'Platino', salgono: 3, scendono: 3 },
  { n: 7, nome: 'Diamante', salgono: 0, scendono: 3 },
]);

export const PUBBLICA = Object.freeze({
  girone: 20,            // persone per girone
  migliori: 10,          // partite che contano nella settimana (al massimo 30 punti)
  perSalire: 5,          // partite minime per essere promossi
  stessiAvversari: 2,    // partite a settimana che contano con gli stessi avversari
  settimaneStagione: 13,  // 4 stagioni l'anno (l'ultima di 14 negli anni con 53 settimane)
  caloStagione: 2,       // a fine stagione si scende di 2 divisioni, mai sotto la prima
});

export const divisione = (n) => DIVISIONI[Math.min(Math.max(n, 1), DIVISIONI.length) - 1];

/** Punti di un membro del girone: la somma delle sue 10 partite migliori. */
export function puntiSettimana(risultati){
  return risultati.map((r) => r.punti).sort((a, b) => b - a).slice(0, PUBBLICA.migliori).reduce((s, p) => s + p, 0);
}

/** Crea un girone vuoto. */
export const nuovoGirone = (id, settimana, div) => ({ id, settimana, div, membri: [] });

/**
 * Sceglie il girone per chi gioca la prima partita di lega della settimana: della sua divisione, non pieno, con il
 * livello medio più vicino al suo. Se non c'è, ne serve uno nuovo (restituisce null).
 */
export function scegliGirone(gironi, { div, rating }){
  const liberi = gironi.filter((g) => g.div === div && g.membri.length < PUBBLICA.girone);
  if (!liberi.length) return null;
  const io = ordinale(rating);
  const media = (g) => (g.membri.length ? g.membri.reduce((s, m) => s + m.livello, 0) / g.membri.length : io);
  return liberi.sort((a, b) => Math.abs(media(a) - io) - Math.abs(media(b) - io) || b.membri.length - a.membri.length)[0];
}

/** Entra nel girone (alla prima partita della settimana). protetto: è appena salito e questa settimana non scende. */
export function entraGirone(g, { id, nome, rating, protetto = false, now = Date.now() }){
  if (g.membri.some((m) => m.id === id)) return g.membri.find((m) => m.id === id);
  if (g.membri.length >= PUBBLICA.girone) throw new Error('girone pieno');
  const m = { id, nome, livello: ordinale(rating), protetto, risultati: [], punti: 0, quando: now, contro: {} };
  g.membri.push(m);
  return m;
}

/**
 * Una partita di lega di un membro. avversari: gli id degli avversari (contano al massimo 2 partite a settimana con
 * gli stessi avversari: le altre valgono 0). Restituisce i punti che contano davvero.
 */
export function aggiungiRisultato(g, { id, punti, avversari = [], partita, now = Date.now() }){
  const m = g.membri.find((x) => x.id === id);
  if (!m) throw new Error('non è nel girone');
  if (m.risultati.some((r) => r.partita === partita)) return 0;
  const chiave = avversari.slice().sort().join(',');
  m.contro[chiave] = (m.contro[chiave] || 0) + 1;
  const vale = m.contro[chiave] > PUBBLICA.stessiAvversari ? 0 : punti;
  m.risultati.push({ partita, punti: vale, at: now });
  const prima = m.punti;
  m.punti = puntiSettimana(m.risultati);
  if (m.punti > prima) m.quando = now;
  return vale;
}

/** Classifica del girone: punti, poi livello della settimana (chi ha battuto avversari più forti), poi chi è arrivato
 *  prima al punteggio. */
export function classificaGirone(g){
  return g.membri.slice().sort((a, b) => b.punti - a.punti || b.livello - a.livello || a.quando - b.quando)
    .map((m, i) => ({ id: m.id, nome: m.nome, punti: m.punti, partite: m.risultati.length, pos: i + 1 }));
}

/**
 * Fine settimana: chi sale, chi resta, chi scende. Per salire servono almeno 5 partite; chi è appena salito non scende;
 * si scende di una sola divisione; nelle prime tre divisioni non scende nessuno.
 * Restituisce [{ id, da, a, esito: 'sale' | 'resta' | 'scende' }].
 */
export function chiudiGirone(g){
  const d = divisione(g.div);
  const cl = classificaGirone(g);
  const n = cl.length;
  const candidati = cl.filter((r) => r.partite >= PUBBLICA.perSalire);
  const salgono = new Set(d.salgono ? candidati.slice(0, d.salgono).map((r) => r.id) : []);
  // con gironi piccoli (inizio, settimane tranquille) scendono in proporzione, e mai chi è protetto
  const quanti = d.scendono ? Math.floor(d.scendono * n / PUBBLICA.girone) : 0;
  const scendono = new Set(cl.slice().reverse().filter((r) => !g.membri.find((m) => m.id === r.id).protetto && !salgono.has(r.id)).slice(0, quanti).map((r) => r.id));
  return cl.map((r) => {
    const esito = salgono.has(r.id) ? 'sale' : scendono.has(r.id) ? 'scende' : 'resta';
    return { id: r.id, da: g.div, a: esito === 'sale' ? Math.min(g.div + 1, DIVISIONI.length) : esito === 'scende' ? g.div - 1 : g.div, esito, pos: r.pos, punti: r.punti };
  });
}

/** Stagione di una settimana ('2026-W49' → '2026-S4'): 4 stagioni l'anno, di 13 settimane (14 l'ultima negli anni con 53). */
export function stagioneDi(ts){
  const [anno, w] = settimanaDi(ts).split('-W').map(Number);
  return `${anno}-S${Math.min(4, Math.floor((w - 1) / PUBBLICA.settimaneStagione) + 1)}`;
}

/** Ripartenza morbida a fine stagione: due divisioni sotto, mai sotto la prima. */
export const divisioneNuovaStagione = (div) => Math.max(1, div - PUBBLICA.caloStagione);
