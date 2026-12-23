// Gioco dell'oca · gioco di percorso tradizionale: 63 caselle a spirale, due dadi, una pedina a testa (da 2 a 8).
// Fonte riletta il 10/12/2026: https://it.wikipedia.org/wiki/Gioco_dell'oca (testo della voce, sezione delle regole) ·
// docs/gaming-hub/ricerca/giochi-delle-feste.md §5.9.
//
// REGOLE (Wikipedia):
// - Si parte dalla casella di partenza (qui 0) e a turno si avanza della somma dei due dadi. Vince chi arriva alla 63.
// - «Se la casella di arrivo è occupata dalla pedina di un altro giocatore, la pedina di arrivo prende il posto della
//   pedina di partenza»: chi arriva prende il posto, chi c'era va nella casella da cui è partito chi arriva.
// - Caselle con l'oca, «ogni nove caselle a partire dalle caselle 5 e 9» (5, 14, 23, 32, 41, 50, 59 e 9, 18, 27, 36,
//   45, 54): «consentono di spostarsi subito in avanti di un numero di caselle pari a quelle coperte dal movimento
//   appena effettuato». Se si arriva su un'altra oca si ripete.
// - Con 9 al lancio iniziale si arriverebbe di oca in oca alla 63: per questo «una combinazione di 6 e 3 sul lancio
//   iniziale fa muovere la pedina del giocatore direttamente alla casella 26, mentre 5 e 4 alla casella 53».
// - 6 ponte: si va alla 12. 19 locanda: «si rimane fermi per un turno». 31 pozzo e 52 prigione: «si rimane fermi fino a
//   quando non arriva nella casella un'altra pedina, che viene a sua volta "imprigionata"». 42 labirinto: si torna alla
//   39. 58 scheletro: «si ricomincia daccapo, dalla casella di partenza».
// - «La casella d'arrivo 63 deve essere raggiunta con un lancio di dadi esatto; altrimenti, giunti in fondo, si
//   retrocede dei punti in eccesso.»
// - La posta («si paga la posta» al via, al ponte, alla locanda, al labirinto, allo scheletro): qui NON c'è. Mai denaro
//   sul tavolo (CLAUDE.md); senza un piatto i pedaggi si tolgono e basta (ricerca §5.9). Nessuna opzione «gettoni».
//
// CONFERMATE DA ALTRE FONTI (ricerca del 22/12/2026, docs/gaming-hub/rinnovo/giochi/oca.md §2; lette negli estratti del
// motore di ricerca, non sulla pagina intera):
// - Casella occupata: le due pedine si scambiano il posto (Wikipedia inglese, mastersofgames.com, giochidelloca.it).
// - Oca trovata tornando indietro dalla 63: si va ancora indietro dello stesso tiro (Wikipedia inglese).
// - La locanda: un turno (due fonti). Altre tradizioni dicono due tiri o tre turni, una fonte ciascuna: non realizzate.
//
// DUBBI: DOVE LA FONTE TACE O È AMBIGUA (la scelta fatta):
// - Chi viene spostato non subisce l'effetto della casella in cui va. Lo scambio vale per la casella in cui la mossa
//   finisce (dopo oche, ponte, labirinto); non alla partenza, dove si sta in tanti. Chi viene spostato dalla locanda non
//   resta più fermo.
// - Due nel pozzo (o in prigione): non succede. Chi arriva libera chi c'era (che va nella casella da cui l'altro è
//   partito, come sopra) e resta fermo al suo posto.
// - Tutti bloccati (succede solo in due: uno nel pozzo e uno in prigione): la fonte tace. Qui si liberano tutti e due
//   e si continua (la lettura di casa più diffusa: nessuno può più venire a liberarli).
// - «Lancio iniziale»: qui la regola del 9 (6+3 → 26, 5+4 → 53) vale ogni volta che si lancia dalla partenza, anche
//   dopo lo scheletro: lo scopo detto dalla fonte (non arrivare subito alla 63) è lo stesso.
// - Chi comincia: la fonte tace. Qui lo decide la sorte (il `rng` di setup), poi si gira in ordine di posto.
// - Giocatori: la ricerca dice 2-6 nella tradizione; qui da 2 a 8 (una pedina a testa, le regole non cambiano).
//
// OPZIONI (spente: senza, le partite sono identiche a prima; decisione OCA-5 del 22/12/2026):
// - fermi «Al più due giri»: chi è nel pozzo o in prigione salta al più due turni, poi riparte; chi arriva lo libera
//   anche prima. Per il pozzo è in tre stampe inglesi dello stesso catalogo (Victoria and Albert Museum); per la
//   prigione è una regola nostra, e il testo dell'opzione lo dice.
// - dado «Un dado solo»: chi parte dalla 53 in poi lancia un dado. Una fonte sola: il regolamento dello Zogo de l'Oca di
//   Mirano (giocodelloca.it), letto in estratto.
// NON REALIZZATO (dichiarato): il tabellone da 90 caselle («talvolta»), la posta e il piatto.
//
// IL CASO: i dadi di tutta la partita si tirano in setup con il `rng` del tavolo e stanno nello stato (s.dadi), mai
// nella vista: la partita si rifà dal numero di partenza e dalle mosse (mazzo sigillato, sigillo.js). Sono DADI_PRONTI
// lanci; se finissero (una partita media ne usa meno di cento) si riparte dal primo.
import { RuleError } from '../../packages/engine/src/match.js';

export const ARRIVO = 63;
export const OCHE = Object.freeze([5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59]);
/** Le caselle speciali: numero → nome. Le due con i dadi (26 e 53) sono solo l'arrivo del 9 al primo lancio. */
export const CASELLE = Object.freeze({ 6: 'ponte', 19: 'locanda', 26: 'dadi', 31: 'pozzo', 42: 'labirinto', 52: 'prigione', 53: 'dadi', 58: 'scheletro', 63: 'arrivo' });
const SALTO = { ponte: 12, labirinto: 39, scheletro: 0 };
const DADI_PRONTI = 1000;
/** Da questa casella in poi si lancia un dado solo, con l'opzione «Un dado solo». */
export const DADO_SOLO_DA = 53;
/** I turni che si saltano nel pozzo e in prigione con «Al più due giri». */
export const GIRI_FERMO = 2;

// ---- il tempo di una mossa sullo schermo (rules.pausa e ui.frames usano gli stessi numeri) ----
// Tre tempi: i dadi rotolano da soli, la pedina cammina casella per casella, poi succede la casella. Tutto sta in circa
// tre secondi e mezzo: nei tiri lunghi (due o tre oche di fila) si accorciano il passo e le soste.
export const DADI_MS = 800;       // i dadi rotolano, la pedina è ferma e nessuno dice ancora il numero
export const PASSO_MS = 230;      // un passo, da una casella alla dopo
export const PASSO_MIN = 80;      // un passo nei tiri più lunghi
export const TAPPA_MS = 600;      // la sosta sull'oca, sul ponte, nel labirinto, dallo scheletro
export const TAPPE_MS = 900;      // le soste di un tiro tutte insieme, al più (tre oche di fila si dividono questo tempo)
export const SALTO_MS = 500;      // il volo da una casella a un'altra (ponte, labirinto, scheletro, 9 dal via, scambio)
export const FESTA_MS = 1400;     // la pedina nel giardino, prima del foglio della fine
export const LETTURA_MS = 900;    // la scritta di una casella resta almeno così prima che giochi il computer
export const MOSSA_MS = 3500;     // dadi, passi, soste e voli insieme (con oltre venti passi e due oche si arriva a poco più di quattro secondi)

const isOca = (c) => OCHE.includes(c);

/**
 * La mossa di una pedina: da dove parte, i due dadi. → { tratti, a, effetto }
 * Con un dado solo d2 è 0.
 * tratti: [{ da, a, tipo, giro? }] in ordine: 'tiro' (i dadi), 'dadi' (il 9 dalla partenza), 'oca' (si ripete il tiro),
 * 'ponte', 'labirinto', 'scheletro' (il salto). giro: true se il tratto arriva alla 63 e torna indietro.
 */
export function mossa(da, d1, d2 = 0){
  const t = d1 + d2, tratti = [];
  let p = da;
  if (da === 0 && t === 9 && d2){
    p = d1 === 6 || d2 === 6 ? 26 : 53;
    tratti.push({ da, a: p, tipo: 'dadi' });
  } else {
    let verso = 1;
    for (let k = 0; ; k++){
      let q = p + verso * t, giro = false;
      if (q > ARRIVO){ q = ARRIVO - (q - ARRIVO); verso = -1; giro = true; }
      q = Math.max(0, q);
      tratti.push({ da: p, a: q, tipo: k ? 'oca' : 'tiro', ...(giro ? { giro } : {}) });
      p = q;
      if (!isOca(p)) break;
    }
  }
  const effetto = CASELLE[p] && CASELLE[p] !== 'dadi' ? CASELLE[p] : null;
  if (effetto in SALTO){ tratti.push({ da: p, a: SALTO[effetto], tipo: effetto }); p = SALTO[effetto]; }
  return { tratti, a: p, effetto };
}

/** Le caselle che la pedina tocca, una dopo l'altra (per il movimento sullo schermo): i tratti dei dadi e dell'oca
 *  casella per casella, i salti (ponte, labirinto, scheletro, il 9 dalla partenza) in un passo solo. */
export function percorso(last){
  const out = [];
  for (const t of last?.tratti || []){
    if (t.tipo !== 'tiro' && t.tipo !== 'oca'){ out.push(t.a); continue; }
    if (t.giro){ for (let c = t.da + 1; c <= ARRIVO; c++) out.push(c); for (let c = ARRIVO - 1; c >= t.a; c--) out.push(c); }
    else if (t.a >= t.da) for (let c = t.da + 1; c <= t.a; c++) out.push(c);
    else for (let c = t.da - 1; c >= t.a; c--) out.push(c);
  }
  return out;
}
/**
 * La mossa in fotogrammi: [{ fase, pos, ms, tipo? }] con la casella dove sta la pedina di chi ha lanciato.
 * fase: 'dadi' (rotolano, pedina ferma) · 'passo' · 'tappa' (ferma sulla casella che la fa ripartire; tipo: quale) ·
 * 'salto' (vola a un'altra casella) · 'festa' (è alla 63). Dopo l'ultimo c'è lo stato vero.
 */
export function piano(last){
  const tratti = last?.tratti || [];
  if (!tratti.length) return [];
  const sosta = Math.min(TAPPA_MS, Math.floor(TAPPE_MS / Math.max(1, tratti.length - 1)));
  const out = [{ fase: 'dadi', pos: tratti[0].da, ms: DADI_MS }];
  tratti.forEach((t, i) => {
    if (t.tipo === 'tiro' || t.tipo === 'oca') for (const c of percorso({ tratti: [t] })) out.push({ fase: 'passo', pos: c, ms: 0 });
    else out.push({ fase: 'salto', pos: t.a, ms: SALTO_MS, tipo: t.tipo });
    if (tratti[i + 1]) out.push({ fase: 'tappa', pos: t.a, ms: sosta, tipo: tratti[i + 1].tipo });
  });
  const passi = out.filter((x) => x.fase === 'passo'), resto = out.reduce((s, x) => s + x.ms, 0);
  const ms = passi.length ? Math.max(PASSO_MIN, Math.min(PASSO_MS, Math.floor((MOSSA_MS - resto) / passi.length))) : 0;
  for (const p of passi) p.ms = ms;
  if (last.effetto === 'arrivo') out.push({ fase: 'festa', pos: ARRIVO, ms: FESTA_MS });
  return out;
}
/** Quanto dura il movimento di una mossa, dai dadi all'ultimo passo. */
export const durataMossa = (last) => piano(last).reduce((s, x) => s + x.ms, 0);
/** L'ultima mossa lascia una scritta da leggere (la casella, lo scambio, l'oca)? */
const daLeggere = (l) => !!(l.effetto || l.scambio || l.liberi || l.tratti.length > 1 || l.tratti[0].giro || l.tratti[0].tipo === 'dadi');

/** Quanti dadi lancia chi parte da questa casella. */
export const quantiDadi = (options, casella) => (options?.dado === 'uno' && casella >= DADO_SOLO_DA ? 1 : 2);
const COPPIE = { 2: [1, 1], 3: [2, 1], 4: [3, 1], 5: [4, 1], 6: [5, 1], 7: [6, 1], 8: [6, 2], 10: [6, 4], 11: [6, 5], 12: [6, 6] };
/**
 * Che cosa succede con ogni tiro a chi parte da `da` (la strada davanti, sul telefono): [{ t, a, effetto?, oca?, giro?,
 * dadi? }]. Sono conti sul tabellone, che tutti vedono: i dadi preparati non c'entrano. Dal via il 9 ha due esiti (dadi).
 */
export function esiti(da, quanti = 2){
  const uno = (d1, d2, dadi) => {
    const m = mossa(da, d1, d2);
    return { t: d1 + d2, a: m.a, ...(m.effetto ? { effetto: m.effetto } : {}), ...(m.tratti.some((x) => x.tipo === 'oca') ? { oca: true } : {}), ...(m.tratti.some((x) => x.giro) ? { giro: true } : {}), ...(dadi ? { dadi: [d1, d2] } : {}) };
  };
  if (quanti === 1) return [1, 2, 3, 4, 5, 6].map((d) => uno(d, 0));
  const out = [];
  for (let t = 2; t <= 12; t++){
    if (t !== 9) out.push(uno(...COPPIE[t]));
    else if (da === 0) out.push(uno(6, 3, true), uno(5, 4, true));
    else out.push(uno(6, 3));
  }
  return out;
}

/** A chi tocca dopo `seat`: chi è alla locanda salta un turno, chi è nel pozzo o in prigione non gioca. Se nessuno
 *  può giocare (tutti bloccati) si liberano tutti (dubbio dichiarato in testa). */
function prossimo(s, seat){
  const saltati = [];
  for (let k = 1; k <= 3 * s.n; k++){
    const p = (seat + k) % s.n;
    if (s.fermi[p] === 0){ s.turn = p; return { saltati, liberi: false }; }
    if (s.fermi[p] > 0){ s.fermi[p]--; saltati.push(p); }
  }
  s.fermi = s.fermi.map(() => 0);
  s.turn = (seat + 1) % s.n;
  return { saltati, liberi: true };
}

export default {
  id: 'oca',
  name: 'Gioco dell’oca',
  players: { min: 2, max: 8 },
  options: {
    fermi: { default: 'aspetta', values: ['aspetta', 'giri'], advanced: false,
      label: 'Chi è nel pozzo o in prigione', names: { aspetta: 'Aspetta che arrivi un altro giocatore', giri: 'Al massimo due giri' },
      help: 'Con «Al massimo due giri» chi è fermo salta due turni e poi riparte, anche se non è arrivato nessuno. Per il pozzo la regola è in alcune stampe inglesi, per la prigione è una regola di Desco.' },
    dado: { default: 'due', values: ['due', 'uno'], advanced: false,
      label: 'Dalla casella 53 in poi', names: { due: 'Si lanciano due dadi', uno: 'Un dado solo' },
      help: 'Con «Un dado solo» è più facile fare il numero giusto per la 63. È una regola del palio dell’oca di Mirano.' },
  },

  setup({ seats, options, rng }){
    const turn = rng.int(seats);
    const dadi = Array.from({ length: DADI_PRONTI * 2 }, () => rng.int(6) + 1);
    // fermi: 0 gioca · n > 0 turni da saltare (la locanda; il pozzo e la prigione con «Al più due giri») · −1 fermo finché un altro arriva (pozzo, prigione)
    return { n: seats, options, phase: 'play', turn, pos: Array(seats).fill(0), fermi: Array(seats).fill(0), dadi, tiri: 0, last: null, arrivato: null };
  },

  legal(s, seat){
    return s.phase === 'play' && s.turn === seat ? [{ type: 'lancia' }] : [];
  },

  apply(state, seat, action){
    if (state.phase !== 'play') throw new RuleError('La partita è finita.', 'finita');
    if (state.turn !== seat) throw new RuleError('Non è il tuo turno.', 'turno');
    if (action?.type !== 'lancia') throw new RuleError('Qui si lanciano solo i dadi.');
    const s = structuredClone(state);
    const da = s.pos[seat], solo = quantiDadi(s.options, da) === 1;
    // il lancio prende sempre due dadi dalla scorta, anche quando se ne usa uno: così il conto dei lanci resta uno solo
    const i = (s.tiri * 2) % s.dadi.length, d1 = s.dadi[i], d2 = solo ? 0 : s.dadi[i + 1];
    s.tiri++;
    const m = mossa(da, d1, d2);
    const last = { n: s.tiri, seat, dadi: solo ? [d1] : [d1, d2], da, a: m.a, tratti: m.tratti, effetto: m.effetto, scambio: null, saltati: [], liberi: false };
    // casella occupata: chi c'era va da dove è partito chi arriva (e non è più fermo)
    const altro = m.a > 0 && m.a < ARRIVO ? s.pos.findIndex((c, p) => p !== seat && c === m.a) : -1;
    if (altro >= 0){
      last.scambio = { seat: altro, a: da, ...(s.fermi[altro] && m.effetto !== 'locanda' ? { libero: true } : {}) };
      s.pos[altro] = da; s.fermi[altro] = 0;
    }
    s.pos[seat] = m.a;
    s.fermi[seat] = m.effetto === 'locanda' ? 1 : m.effetto === 'pozzo' || m.effetto === 'prigione' ? (s.options?.fermi === 'giri' ? GIRI_FERMO : -1) : 0;
    if (m.a === ARRIVO){ s.phase = 'over'; s.turn = null; s.arrivato = seat; }
    else Object.assign(last, prossimo(s, seat));
    s.last = last;
    return s;
  },

  /** Tutto il tavolo è pubblico (pedine, ultimo tiro, chi è fermo); i dadi dei prossimi lanci non escono mai.
   *  quanti: quanti dadi lancia ognuno. esiti: che cosa fa ogni tiro di chi è di turno; a chi ha un posto anche miei (i
   *  suoi) e arrivano (chi può finire sulla sua casella, e con quanto): conti sul tabellone, mai sui dadi preparati. */
  view(s, seat){
    const v = { phase: s.phase, seats: s.n, turn: s.turn, pos: s.pos.slice(), fermi: s.fermi.slice(), tiri: s.tiri, last: s.last, arrivato: s.arrivato, quanti: s.pos.map((c) => quantiDadi(s.options, c)) };
    const di = (p) => (s.phase === 'play' ? esiti(s.pos[p], v.quanti[p]) : []);
    v.esiti = s.turn == null ? [] : di(s.turn);
    if (seat != null){
      v.seat = seat;
      v.miei = di(seat);
      v.arrivano = s.pos[seat] ? s.pos.flatMap((_, p) => (p === seat || s.fermi[p] ? [] : di(p).filter((e) => e.a === s.pos[seat]).map((e) => ({ seat: p, t: e.t, ...(e.dadi ? { dadi: e.dadi } : {}) })))) : [];
    }
    return v;
  },

  /** Il computer non lancia mentre la pedina di prima cammina (ui.frames) né prima che si sia letto che cosa è successo. */
  pausa(s){
    if (s.phase !== 'play' || !s.last) return 0;
    return durataMossa(s.last) + (s.last.scambio ? SALTO_MS : 0) + (daLeggere(s.last) ? LETTURA_MS : 0);
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.turn };
    const ranking = s.pos.map((_, p) => p).sort((a, b) => s.pos[b] - s.pos[a] || a - b);
    return { over: true, turn: null, result: { winners: [s.arrivato], ranking, pos: s.pos.slice(), tiri: s.tiri, draw: false } };
  },
};
