// Le misure dei tempi delle prove nel browser (tools/e2e/hub-ritmo.mjs): mediana, 95° percentile e massimo di una
// serie di millisecondi. Senza browser: la prova la usa test/hub/tempi.test.mjs.

/** Il percentile p (0-1) di una serie già in ordine, con il rango più vicino: il valore che ha sotto di sé, o pari,
 *  almeno la quota p delle misure. Su 20 misure il 95° è la seconda peggiore; con meno di 20 è il massimo. */
export const percentile = (ordinati, p) => ordinati[Math.min(ordinati.length, Math.max(1, Math.ceil(ordinati.length * p))) - 1];

/** Quante misure servono perché il 95° non sia il massimo: un intoppo solo (una pausa del browser) resta fuori. */
export const MISURE_PER_95 = 20;

/** { n, mediana, p95, max } di una serie di numeri. */
export function statistiche(xs){
  const o = [...xs].sort((a, b) => a - b);
  return { n: o.length, mediana: percentile(o, 0.5), p95: percentile(o, 0.95), max: o.at(-1) };
}

/** Il testo di una riga di misura, per il resoconto della prova. */
export const testo = (s) => `mediana ${s.mediana} ms, 95° ${s.p95} ms, massimo ${s.max} ms su ${s.n}`;

/** La serie sta sotto i tetti: il 95° al più tetto95, il massimo al più tettoMax. */
export const sottoTetti = (s, tetto95, tettoMax) => s.n > 0 && s.p95 <= tetto95 && s.max <= tettoMax;
