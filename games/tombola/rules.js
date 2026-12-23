// Tombola · regole tradizionali (tombola napoletana a 90 numeri). Fonti: docs/gaming-hub/ricerca/giochi-delle-feste.md.
// Cartelle di 3 righe × 9 colonne con 15 numeri (5 per riga); prima colonna 1–9, poi 10–19 … ultima 80–90.
// Le cartelle nascono a serie di sei: una serie contiene tutti i 90 numeri una volta sola.
// Premi, nell'ordine: ambo, terno, quaterna, cinquina (numeri sulla stessa riga) e tombola (tutta la cartella).
// Ogni premio si assegna una volta; se più giocatori lo fanno con lo stesso numero, lo dividono.
// Variante `stessaRiga` (Wikipedia, https://it.wikipedia.org/wiki/Tombola: «talvolta si introduce anche la regola
// secondo la quale chi vince un premio su una riga non può vincere il premio successivo sulla stessa riga della stessa
// cartella. Quindi chi fa un ambo sulla prima riga non può fare terno sulla prima, ma solo sulla seconda o sulla terza,
// ma può comunque fare quaterna sempre sulla prima riga.» Subito dopo: «l'interpretazione più corretta stabilisce che
// l'ambo, il terno, la quaterna e la cinquina possono essere eseguiti sulla stessa riga»). Valori: «Sì, tutti» e «No»
// (predefinito, scelta di Sergio del 20/12/2026): la riga di una cartella che ha preso un premio non vale per il premio
// subito dopo (ambo → terno, terno → quaterna, quaterna → cinquina); vale di nuovo per quello dopo ancora. La tombola
// è di tutta la cartella e non cambia. Per questo ogni vincitore di ambo, terno, quaterna e cinquina porta la riga
// (row, da 0 a 2): è un dato pubblico, come al tavolo dove chi grida il premio legge i suoi numeri.
// Fonti: docs/gaming-hub/ricerca/varianti-regionali.md §2.10 e §4.1 n. 11.
// LA RIGA GIÀ PRONTA (22/12/2026, docs/gaming-hub/rinnovo/decisioni.md, TOM-E1): quando un premio entra in palio, una riga
// che vale e che ha già i suoi numeri lo prende subito, con lo stesso numero; se sono più di una, lo dividono. Con «No»
// succede: una riga ferma per il terno arriva a 4 numeri e, quando la quaterna entra in palio, è già una quaterna. Prima
// il premio andava solo a chi aveva il numero appena uscito, e quella riga lo poteva perdere. È una lettura della regola:
// sta scritta nelle regole del gioco (games/guide.js).
// La tombola è della prima cartella piena. Con la riga già pronta la cinquina arriva sempre prima, anche con «No»: in una
// cartella piena almeno una riga l'avrebbe già presa. Prima del 22/12/2026 potevano cadere sullo stesso numero, o la
// cinquina restare senza nessuno (audit del 18/12/2026, docs/qa/audit-giochi/feste.md): per una partita salvata allora la
// tombola si controlla a ogni numero, qualunque premio sia in palio.
// I numeri escono da soli (automatica); il banco (posto 0) è il posto a cui il tavolo intesta l'estrazione. Lo stato
// tiene l'ordine di estrazione deciso alla mescolata: nessuno può sapere il prossimo numero tranne chi detiene lo stato (server o dispositivo-tavolo).
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { nomeOffensivo } from '../../packages/giocatore/src/nomi.js';
import { nomeNumero } from './smorfie.js';
import { durataNumero, durataPremio, RESPIRO_MS } from './voce.js';

// SMORFIA DI CASA (docs/gaming-hub/ricerca/tombole-regionali.md §3.6): non è una regola. Ogni famiglia ha i suoi nomi
// per qualche numero («il 22 è zio Peppe»): chiunque sia al tavolo li scrive durante la partita (mossa libera 'casa',
// voci «22 Zio Peppe»; con il nome vuoto il numero torna come prima). Il nome di casa vale al posto di quello della
// Smorfia scelta. Li vedono tutti al tavolo (anche la TV), quindi passano dal filtro dei nomi offensivi.
export const CASA_MAX = 30;

// MOSSE CHE NON CAMBIANO I PREMI (rinnovo del 22/12/2026), di chiunque sia al tavolo e in ogni momento:
//  - 'numero': «il mio numero» (TOM-F1), uno a testa: sul tabellone quella casella ha la sua pedina;
//  - 'grido': chi ha fatto un premio lo grida (TOM-D). Il premio è già suo: il grido dice solo alla TV di non aspettare.

/** Quanto resta in vista la sola figura con «Prima la figura, poi il numero» (ui.js, frames). */
export const FIGURA_MS = 2500;
/** Quanto la TV aspetta il grido di chi ha fatto il premio, e quanto resta un premio se subito dopo ce n'è un altro. */
export const GRIDO_MS = 3000;
export const PREMIO_MS = 2200;

export const PRIZES = Object.freeze(['ambo', 'terno', 'quaterna', 'cinquina', 'tombola']);
const NEED = { ambo: 2, terno: 3, quaterna: 4, cinquina: 5 };
/** Il premio in palio: il primo premio di riga non ancora fatto finché non c'è la tombola; poi la tombola; dopo la
 *  tombola solo il tombolino (se si gioca). */
function inPalio(s){
  const done = s.prizes.map((p) => p.prize);
  if (done.includes('tombola')) return s.options.tombolino && !done.includes('tombolino') ? 'tombolino' : null;
  return PRIZES.find((p) => !done.includes(p));
}
const colOf = (n) => (n === 90 ? 8 : Math.floor(n / 10));

/** Quanti numeri riceve ogni cartella della serie in ogni colonna: 6×9, somma 15 per cartella, da 1 a 3 per casella. */
function seriesCounts(rng){
  const extraPerCol = [3, 4, 4, 4, 4, 4, 4, 4, 5];
  for (let attempt = 0; attempt < 500; attempt++){
    const counts = Array.from({ length: 6 }, () => Array(9).fill(1));
    const need = Array(6).fill(6);
    let ok = true;
    for (const col of shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], rng)){
      for (let e = 0; e < extraPerCol[col]; e++){
        const open = [0, 1, 2, 3, 4, 5].filter((c) => need[c] > 0 && counts[c][col] < 3);
        if (!open.length){ ok = false; break; }
        const most = Math.max(...open.map((c) => need[c]));               // prima chi ha più posti da riempire
        const pool = open.filter((c) => need[c] === most);
        const c = pool[rng.int(pool.length)];
        counts[c][col]++; need[c]--;
      }
      if (!ok) break;
    }
    if (ok && need.every((x) => x === 0)) return counts;
  }
  throw new Error('serie di cartelle non generata');
}

/** Dispone le caselle piene di una cartella: 5 per riga, rispettando i conteggi per colonna. */
function layout(colCounts, rng){
  for (let attempt = 0; attempt < 200; attempt++){
    const rows = [Array(9).fill(false), Array(9).fill(false), Array(9).fill(false)];
    const left = [5, 5, 5];
    let ok = true;
    const order = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], rng).sort((a, b) => colCounts[b] - colCounts[a]);
    for (const col of order){
      const pick = shuffle([0, 1, 2], rng).sort((a, b) => left[b] - left[a]).slice(0, colCounts[col]);
      for (const r of pick){ if (left[r] === 0){ ok = false; break; } rows[r][col] = true; left[r]--; }
      if (!ok) break;
    }
    if (ok && left.every((x) => x === 0)) return rows;
  }
  throw new Error('cartella non disposta');
}

/** Una serie di sei cartelle valide. Cartella = 3 righe di 9 caselle, 0 = casella vuota. */
export function makeSeries(rng){
  const counts = seriesCounts(rng);
  const byCol = Array.from({ length: 9 }, () => []);
  for (let n = 1; n <= 90; n++) byCol[colOf(n)].push(n);
  const pools = byCol.map((list) => shuffle(list, rng));
  return counts.map((colCounts) => {
    const cells = layout(colCounts, rng);
    const card = [Array(9).fill(0), Array(9).fill(0), Array(9).fill(0)];
    for (let col = 0; col < 9; col++){
      const nums = pools[col].splice(0, colCounts[col]).sort((a, b) => a - b);
      for (let r = 0; r < 3; r++) if (cells[r][col]) card[r][col] = nums.shift();
    }
    return card;
  });
}

const rowHits = (row, drawn) => row.reduce((t, n) => t + (n && drawn.has(n) ? 1 : 0), 0);
export const cardHits = (card, drawn) => card.reduce((t, row) => t + rowHits(row, drawn), 0);

/** Chi ha il premio adesso: [{ seat, card }] per la tombola, [{ seat, card, row }] per gli altri. Non conta quale numero è
 *  appena uscito: una riga già pronta quando il premio entra in palio vale come quella che si completa ora.
 *  blocked: le righe che non valgono per questo premio (variante `stessaRiga`), come 'posto:cartella:riga'. */
function winnersOf(prize, s, drawn, blocked = new Set()){
  const out = [];
  s.cards.forEach((cards, seat) => cards.forEach((card, i) => {
    if (prize === 'tombola'){ if (cardHits(card, drawn) === 15) out.push({ seat, card: i }); return; }
    card.forEach((row, r) => { if (rowHits(row, drawn) >= NEED[prize] && !blocked.has(`${seat}:${i}:${r}`)) out.push({ seat, card: i, row: r }); });
  }));
  return out;
}
/** Variante `stessaRiga` «No»: le righe che hanno preso il premio subito prima di questo. */
function bloccate(s, prize){
  const prev = PRIZES[PRIZES.indexOf(prize) - 1];
  if (s.options.stessaRiga !== false || !prev || prize === 'tombola') return new Set();
  const p = s.prizes.find((x) => x.prize === prev);
  return new Set((p?.winners || []).map((w) => `${w.seat}:${w.card}:${w.row}`));
}

/**
 * I numeri che darebbero a un posto il premio in palio, se uscissero adesso, secondo le stesse regole di apply. Ambo,
 * terno, quaterna e cinquina: una riga che vale per quel premio (variante `stessaRiga`) e che con un numero in più arriva ai
 * numeri che servono. Tombola e tombolino: una cartella a cui manca un numero (quella che ha fatto tombola ha tutti i 15
 * numeri, quindi per il tombolino non conta). → [numeri], in ordine
 */
function attesiDi(s, seat, prize, drawn, blocked){
  const out = new Set(), mancano = (nums) => { for (const n of nums) if (n && !drawn.has(n)) out.add(n); };
  s.cards[seat].forEach((card, i) => {
    if (prize === 'tombola' || prize === 'tombolino'){ if (cardHits(card, drawn) === 14) mancano(card.flat()); return; }
    card.forEach((row, r) => { if (rowHits(row, drawn) + 1 >= NEED[prize] && !blocked.has(`${seat}:${i}:${r}`)) mancano(row); });
  });
  return [...out].sort((a, b) => a - b);
}
/** Una riga di questo posto ha appena fatto i numeri del premio in palio, ma non vale perché ha preso il premio prima
 *  (variante `stessaRiga` «No»): il telefono lo spiega, se no sembra un premio perso. */
function rigaFerma(s, seat, prize, drawn){
  const last = s.bag[s.drawnCount - 1];
  return [...bloccate(s, prize)].some((k) => {
    const [posto, i, r] = k.split(':').map(Number);
    return posto === seat && s.cards[seat][i][r].includes(last) && rowHits(s.cards[seat][i][r], drawn) >= NEED[prize];
  });
}
/** I posti a un numero dal premio in palio: un dato per tutti (la TV), senza dire quali numeri. */
function viciniAl(s, prize, drawn){
  if (!prize) return [];
  const blocked = bloccate(s, prize);
  return s.cards.map((_, seat) => seat).filter((seat) => attesiDi(s, seat, prize, drawn, blocked).length);
}
const usciti = (s) => new Set(s.bag.slice(0, s.drawnCount));
/** La figura dell'ultimo numero uscito, con i nomi di casa al loro posto (null: solo il numero). */
const figuraUltimo = (s) => (s.drawnCount ? nomeNumero(s.options.smorfia, s.casa, s.bag[s.drawnCount - 1]) : null);

/** Le voci della mossa 'casa' → [[numero, nome]] (nome '' = togli); RuleError se una voce non va. */
function vociCasa(nomi){
  if (!Array.isArray(nomi) || !nomi.length) throw new RuleError('Scrivi un numero e il suo nome.');
  return nomi.map((x) => {
    const m = /^\s*(\d{1,2})\s*(.*)$/s.exec(String(x));
    const n = m ? Number(m[1]) : 0, nome = m ? m[2].replace(/\s+/g, ' ').trim() : '';
    if (!(n >= 1 && n <= 90)) throw new RuleError('Il numero va da 1 a 90.');
    if (nome.length > CASA_MAX) throw new RuleError(`Il nome può avere al massimo ${CASA_MAX} lettere.`);
    if (nome && nomeOffensivo(nome)) throw new RuleError('Non puoi usare questo nome: scegline un altro.');
    return [n, nome];
  });
}

export default {
  id: 'tombola',
  name: 'Tombola',
  players: { min: 2, max: 30 },
  rotateDeal: false,          // il banco resta a chi apre la partita (il capotavola)
  libere: { casa: { campo: 'nomi', max: 40, voci: 90 }, numero: { campo: 'n', max: 2 }, grido: { campo: 'premio', max: 12 } },
  /** Le mosse che non cambiano i premi non danno altro tempo a nessuno e non rimandano il numero dopo. */
  aParte: (action) => action?.type === 'casa' || action?.type === 'numero' || action?.type === 'grido',
  options: {
    // Quante cartelle: «La Tombola!» da una a tre [da fonte], Wikipedia numero variabile (02-benchmark-regole.md §3.8).
    cartelle: { default: 2, values: [1, 2, 3, 4, 6], advanced: false,
      label: 'Cartelle a testa', names: { 1: '1 cartella', 2: '2 cartelle', 3: '3 cartelle', 4: '4 cartelle', 6: '6 cartelle' },
      help: 'Con più cartelle hai più numeri da seguire. Con 6 hai tutti i 90 numeri.' },
    // Tradizione diffusa: dopo la tombola si continua per una seconda tombola più piccola, il «tombolino» («La Tombola!»:
    // facoltativo [da fonte], 02 §3.8).
    tombolino: { default: false, values: [false, true], advanced: false,
      label: 'Dopo la tombola', names: { false: 'Si finisce', true: 'Si continua per il tombolino' },
      help: 'Con il tombolino si gioca ancora per una seconda tombola.' },
    // Come si chiama il numero: con la Smorfia napoletana o siciliana (versione di famiglia), o solo il numero. Non cambia
    // le regole (regola: false): cambia l'annuncio sulla TV e la frase che legge chi estrae. games/tombola/smorfie.js,
    // ricerca in docs/gaming-hub/ricerca/tombole-regionali.md (richiesta di Sergio del 19/12/2026).
    smorfia: { default: 'napoletana', values: ['napoletana', 'siciliana', 'numeri'], advanced: false, regola: false,
      label: 'Come si chiamano i numeri?', names: { napoletana: 'Smorfia napoletana', siciliana: 'Smorfia siciliana', numeri: 'Solo il numero' },
      help: 'Con la Smorfia ogni numero ha la sua figura, come nelle tombole di casa. È la versione per famiglie.' },
    // Alla napoletana chi chiama dice la figura, e la stanza risponde con il numero (TOM-B2). Non cambia le regole.
    primaFigura: { default: false, values: [false, true], advanced: false, regola: false,
      label: 'Come esce il numero?', names: { false: 'Subito', true: 'Prima la figura, poi il numero' },
      help: 'Prima si vede solo la figura della Smorfia, e chi la conosce dice il numero ad alta voce. Il numero compare dopo 2 secondi e mezzo.' },
    // Di base «No» (richiesta di Sergio del 20/12/2026: «solitamente non si può, lascia di default disattivato»): il
    // capotavola può accenderla. Per Wikipedia la lettura più corretta è «Sì»: restano entrambe, cambia solo la base.
    // Il 22/12/2026 Sergio ha ridetto la regola («se puoi fare ambo non puoi fare terno sulla stessa linea ma puoi fare la
    // quaterna»): era già così, ma il testo di prima («il premio dopo su un'altra riga») non diceva della quaterna.
    stessaRiga: { default: false, values: [false, true], advanced: false,
      label: 'Si possono fare ambo e terno sulla stessa riga?', names: { false: 'No, ma la quaterna sì', true: 'Sì, tutti i premi' },
      help: 'Con «No, ma la quaterna sì» chi fa ambo su una riga non può fare il terno su quella riga, ma può fare la quaterna. Allo stesso modo, dopo il terno si salta la quaterna e dopo la quaterna si salta la cinquina. Con «Sì, tutti i premi» sulla stessa riga si possono fare tutti i premi.' },
  },

  /** Ogni quanti secondi esce un numero: lo sceglie il capotavola, prima della partita o mentre si gioca (richiesta di
   *  Sergio del 22/12/2026; messaggio «passo» di table.js). Nella Tombola vale questo e non il ritmo «calmo». */
  passo: Object.freeze({ base: 8, min: 3, max: 60, scelte: Object.freeze([3, 5, 8, 10, 15, 20]) }),
  /** I numeri escono da soli (richiesta di Sergio del 20/12/2026: chi tiene il banco non preme «Estrai»): il primo dopo 4
   *  secondi, poi uno ogni `passo`. Dopo un premio 3 in più (la TV aspetta il grido e lo festeggia), 2 in più per ogni
   *  altro premio fatto con lo stesso numero. Da 5 secondi in su la stanza ha i suoi tempi: 2 in più se si gioca per la
   *  tombola e a qualcuno manca un numero, 4 con il caffè (42). Con la voce accesa il numero dopo non esce mai prima che
   *  la chiamata sia finita (voce.js), anche se i secondi scelti sono meno. passo e audio li dà il tavolo (table.js). */
  automatica(s, { passo = 8, audio = null } = {}){
    if (s.phase !== 'play') return null;
    const estrai = { seat: s.banco, action: { type: 'estrai' } };
    if (!s.drawnCount) return { ...estrai, ms: 4000 };
    const premi = s.prizes.filter((p) => p.draw === s.drawnCount), voce = audio?.voce ? durataNumero(s.bag[s.drawnCount - 1]) : 0;
    if (premi.length){
      const festa = Math.max(GRIDO_MS, voce) + premi.reduce((t, p) => t + Math.max(PREMIO_MS, audio?.voce ? durataPremio(p.prize) + RESPIRO_MS : 0), 0);
      return { ...estrai, ms: Math.max(passo * 1000 + 3000 + 2000 * (premi.length - 1), festa + RESPIRO_MS) };
    }
    const finale = passo >= 5 && inPalio(s) === 'tombola' && viciniAl(s, 'tombola', usciti(s)).length > 0;
    const caffe = passo >= 5 && figuraUltimo(s)?.fig === 'caffe';
    return { ...estrai, ms: Math.max(passo * 1000 + (finale ? 2000 : 0) + (caffe ? 4000 : 0), voce ? voce + RESPIRO_MS : 0) };
  },
  /** «Prima la figura, poi il numero»: il tempo della figura non toglie niente all'attesa del numero dopo. */
  pausa: (s) => (s.phase === 'play' && s.options.primaFigura && figuraUltimo(s) ? FIGURA_MS : 0),

  setup({ seats, options, rng }){
    const perSeat = options.cartelle;
    const all = [];
    while (all.length < seats * perSeat) all.push(...makeSeries(rng));
    const cards = Array.from({ length: seats }, (_, p) => all.slice(p * perSeat, (p + 1) * perSeat));
    const bag = shuffle(Array.from({ length: 90 }, (_, i) => i + 1), rng);
    return { n: seats, options, phase: 'play', banco: 0, bag, drawnCount: 0, cards, prizes: [] };
  },

  legal(s, seat){
    return s.phase === 'play' && seat === s.banco ? [{ type: 'estrai' }] : [];
  },

  apply(state, seat, action){
    if (state.phase !== 'play') throw new RuleError('La partita è finita.', 'finita');
    if (action?.type === 'casa'){
      const voci = vociCasa(action.nomi);
      const s = structuredClone(state);
      s.casa = { ...(s.casa || {}) };
      for (const [n, nome] of voci) if (nome) s.casa[n] = nome; else delete s.casa[n];
      return s;
    }
    if (action?.type === 'numero'){
      const n = Number(/^\d{1,2}$/.test(action.n) ? action.n : NaN), mio = state.numeri?.[seat], fuori = usciti(state);
      if (!(n >= 1 && n <= 90)) throw new RuleError('Il numero va da 1 a 90.');
      if (mio && fuori.has(mio)) throw new RuleError('Il tuo numero è già uscito.');
      if (fuori.has(n)) throw new RuleError('Questo numero è già uscito: scegline un altro.');
      return { ...structuredClone(state), numeri: { ...(state.numeri || {}), [seat]: n } };
    }
    if (action?.type === 'grido'){
      const p = state.prizes.find((x) => x.prize === action.premio), gia = state.gridi?.[action.premio] || [];
      if (!p || !p.winners.some((w) => w.seat === seat)) throw new RuleError('Questo premio non è tuo.');
      if (gia.includes(seat)) return state;                  // un secondo tocco non è un errore
      return { ...structuredClone(state), gridi: { ...(state.gridi || {}), [p.prize]: [...gia, seat] } };
    }
    if (seat !== state.banco || action?.type !== 'estrai') throw new RuleError('I numeri li estrae solo chi tiene il banco.', 'turno');
    const s = structuredClone(state);
    const last = s.bag[s.drawnCount++];
    const drawn = usciti(s), inizio = inPalio(s);
    const premio = (prize, win) => { if (win.length) s.prizes.push({ prize, number: last, draw: s.drawnCount, winners: win }); return win.length > 0; };
    // i premi di riga, uno dopo l'altro: il premio dopo entra in palio adesso, e se una riga è già pronta lo prende
    for (let p = inizio; NEED[p] && premio(p, winnersOf(p, s, drawn, bloccate(s, p))); ) p = inPalio(s);
    if (inizio && inizio !== 'tombolino') premio('tombola', winnersOf('tombola', s, drawn));      // la prima cartella piena, sempre
    if (inizio === 'tombolino'){                       // il tombolino non va a una cartella che ha già fatto tombola
      const first = s.prizes.find((p) => p.prize === 'tombola').winners;
      premio('tombolino', winnersOf('tombola', s, drawn).filter((w) => !first.some((f) => f.seat === w.seat && f.card === w.card)));
    }
    const closing = s.options.tombolino ? 'tombolino' : 'tombola';
    if (s.prizes.some((p) => p.prize === closing) || s.drawnCount === 90) s.phase = 'over';
    return s;
  },

  /** seat null = tavolo comune (TV): tabellone, ultimo numero, premi. Le cartelle stanno sui telefoni. */
  view(s, seat){
    const drawnList = s.bag.slice(0, s.drawnCount);
    const drawn = new Set(drawnList);
    const nextPrize = inPalio(s);
    const v = {
      phase: s.phase, seats: s.n, banco: s.banco,
      drawn: drawnList, last: drawnList.at(-1) ?? null, left: 90 - s.drawnCount,
      prizes: s.prizes, nextPrize,
      // chi è a un numero dal premio in palio: sulla TV la sua pedina sta accanto al premio
      vicini: s.phase === 'play' ? viciniAl(s, nextPrize, drawn) : [],
      casa: { ...(s.casa || {}) }, numeri: { ...(s.numeri || {}) }, gridi: { ...(s.gridi || {}) },
    };
    if (seat != null){
      v.seat = seat; v.cards = s.cards[seat];
      // «Ti serve il 37»: i numeri che servono li sa solo il telefono di chi li aspetta. Con l'ambo in palio no: dopo il
      // primo numero sulla riga ne andrebbero bene quasi tutti
      v.attesi = s.phase === 'play' && nextPrize && nextPrize !== 'ambo' ? attesiDi(s, seat, nextPrize, drawn, bloccate(s, nextPrize)) : [];
      v.ferma = s.phase === 'play' && !!NEED[nextPrize] && s.drawnCount > 0 && rigaFerma(s, seat, nextPrize, drawn);
    }
    return v;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.banco };
    return { over: true, turn: null, result: { prizes: s.prizes, winners: [...new Set((s.prizes.find((p) => p.prize === 'tombola')?.winners || []).map((w) => w.seat))] } };
  },
};
