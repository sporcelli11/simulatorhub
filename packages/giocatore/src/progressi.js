// Desco · punti esperienza, livelli, traguardi e Descoin (G14). Regole pure, uguali per il telefono dell'ospite
// («Il cammino su questo telefono», apps/hub/src/cammino.js) e per il server con l'account (services/api/src/partite.js,
// che le applica nella transazione della partita). Il livello misura quanto hai giocato: si sale sempre, non si scende
// mai, e non serve ad abbinare i giocatori (per quello c'è il livello nascosto delle leghe).
//
// Descoin (G14): oggi si ricevono giocando. Non si mettono in gioco sulle partite e non si cambiano in denaro (legge).
// Comprarli, spenderli nel negozio o riceverli in altri modi resta possibile (G19, docs/gaming-hub/08-monetizzazione.md):
// lo decide l'utente. Valgono solo con l'account; li scrive solo il server.

/** Punti esperienza di una partita: finita, vinta, un gioco mai fatto prima. */
export const PUNTI = Object.freeze({ partita: 40, vittoria: 60, giocoNuovo: 20 });

/** Punti per passare dal livello l al successivo: 100 il primo, poi 50 in più ogni livello. */
export const perLivello = (l) => 100 + 50 * (l - 1);

/** Dai punti al livello: { livello, dentro (punti nel livello), serve (punti del livello) }. */
export function livelloDi(xp){
  let l = 1, resto = Math.max(0, Math.floor(Number(xp) || 0));
  while (resto >= perLivello(l)){ resto -= perLivello(l); l++; }
  return { livello: l, dentro: resto, serve: perLivello(l) };
}

/**
 * I traguardi: id, nome, Descoin che dà (solo con l'account) e la condizione sui conti dopo la partita.
 * conti: { partite, vinte, giochi (quanti giochi diversi) }; extra: { vinto, bravo (al tavolo un computer bravo), serata }.
 */
export const TRAGUARDI = Object.freeze([
  { id: 'prima-partita', nome: 'Prima partita', premio: 50, se: (c) => c.partite >= 1 },
  { id: 'prima-vittoria', nome: 'Prima vittoria', premio: 50, se: (c) => c.vinte >= 1 },
  { id: 'partite-10', nome: '10 partite', premio: 100, se: (c) => c.partite >= 10 },
  { id: 'partite-50', nome: '50 partite', premio: 150, se: (c) => c.partite >= 50 },
  { id: 'vinte-10', nome: '10 vittorie', premio: 100, se: (c) => c.vinte >= 10 },
  { id: 'giochi-3', nome: '3 giochi diversi', premio: 100, se: (c) => c.giochi >= 3 },
  { id: 'giochi-6', nome: '6 giochi diversi', premio: 200, se: (c) => c.giochi >= 6 },
  { id: 'serata', nome: 'Una serata: 3 partite allo stesso tavolo', premio: 100, se: (c, x) => x.serata >= 3 },
  { id: 'computer-bravo', nome: 'Hai battuto il computer esperto', premio: 150, se: (c, x) => !!(x.vinto && x.bravo) },
].map((t) => Object.freeze(t)));

/** I traguardi presi adesso: quelli non ancora presi la cui condizione è vera. */
export const traguardiNuovi = (presi, conti, extra) => TRAGUARDI.filter((t) => !presi.includes(t.id) && t.se(conti, extra));

// ── Descoin ─────────────────────────────────────────────────────────────────────────────────────────────────────

export const DESCOIN = Object.freeze({
  /** quanti ne ha chi apre l'account */
  inizio: 500,
  /** per una partita finita, secondo la durata del gioco; chi vince ne riceve altrettanti */
  partita: Object.freeze({ corta: 10, media: 15, lunga: 25 }),
  /** tetti della settimana (da lunedì, ora italiana) per partite e vittorie: con altre persone, contro il computer */
  tetto: Object.freeze({ persone: 1500, computer: 500 }),
  /** oltre il tetto, a partita */
  oltre: 2,
  /** contro il computer, la vittoria vale di più se è più bravo: quota della parte «vittoria» */
  bravura: Object.freeze({ facile: 1, normale: 1.5, bravo: 2 }),
  /** stesso gruppo di persone: dalla 7ª partita in 24 ore la vittoria vale metà (contro gli scambi di vittorie) */
  gruppo: Object.freeze({ da: 7, ore: 24, quota: 0.5 }),
});

/** La durata di un gioco dalla stima del catalogo (durata: [min, max] minuti): corta fino a 12, media fino a 25. */
export function durataGioco(info){
  const d = Array.isArray(info?.durata) && info.durata.length === 2 ? (info.durata[0] + info.durata[1]) / 2 : 20;
  return d <= 12 ? 'corta' : d <= 25 ? 'media' : 'lunga';
}

/**
 * I Descoin di una partita per una persona con l'account. Tutto quello che serve lo decide il server.
 * @param {object} o
 * @param {'corta'|'media'|'lunga'} o.durata
 * @param {boolean} o.vinto
 * @param {boolean} o.computer     true se al tavolo c'era una persona sola (le altre erano computer)
 * @param {'facile'|'normale'|'bravo'|null} [o.bravura]  il computer più bravo al tavolo (conta solo con computer)
 * @param {number} o.settimana     Descoin già ricevuti questa settimana dalle partite dello stesso tipo
 * @param {number} [o.gruppo]      partite con lo stesso gruppo di persone nelle ultime 24 ore, questa compresa
 * @param {boolean} [o.lasciato]   il computer ha giocato al suo posto (scollegato): niente
 * @returns {{ voci: { voce: 'partita'|'vittoria', descoin: number }[], totale: number, tetto: boolean }}
 */
export function descoinPartita({ durata, vinto, computer, bravura = null, settimana = 0, gruppo = 1, lasciato = false }){
  if (lasciato) return { voci: [], totale: 0, tetto: false };
  const base = DESCOIN.partita[durata] ?? DESCOIN.partita.media;
  const tetto = computer ? DESCOIN.tetto.computer : DESCOIN.tetto.persone;
  let vittoria = 0;
  if (vinto){
    vittoria = base;
    if (computer) vittoria = Math.round(base * (DESCOIN.bravura[bravura] ?? 1));
    else if (gruppo >= DESCOIN.gruppo.da) vittoria = Math.round(base * DESCOIN.gruppo.quota);
  }
  const resto = Math.max(0, tetto - Math.max(0, settimana));
  if (resto <= 0) return { voci: [{ voce: 'partita', descoin: DESCOIN.oltre }], totale: DESCOIN.oltre, tetto: true };
  // sotto il tetto: si dà fino al tetto, prima la partita poi la vittoria
  const p = Math.min(base, resto), v = Math.min(vittoria, resto - p);
  const voci = [{ voce: 'partita', descoin: p }, ...(v > 0 ? [{ voce: 'vittoria', descoin: v }] : [])];
  return { voci, totale: p + v, tetto: p + v < base + vittoria };
}
