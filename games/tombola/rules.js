// Tombola · regole tradizionali (tombola napoletana a 90 numeri). Fonti: docs/gaming-hub/ricerca/giochi-delle-feste.md.
// Cartelle di 3 righe × 9 colonne con 15 numeri (5 per riga); prima colonna 1–9, poi 10–19 … ultima 80–90.
// Le cartelle nascono a serie di sei: una serie contiene tutti i 90 numeri una volta sola.
// Premi, nell'ordine: ambo, terno, quaterna, cinquina (numeri sulla stessa riga) e tombola (tutta la cartella).
// Ogni premio si assegna una volta; se più giocatori lo fanno con lo stesso numero, lo dividono.
// Variante `stessaRiga` (Wikipedia, https://it.wikipedia.org/wiki/Tombola: «talvolta si introduce anche la regola
// secondo la quale chi vince un premio su una riga non può vincere il premio successivo sulla stessa riga della stessa
// cartella. Quindi chi fa un ambo sulla prima riga non può fare terno sulla prima, ma solo sulla seconda o sulla terza,
// ma può comunque fare quaterna sempre sulla prima riga.» Subito dopo: «l'interpretazione più corretta stabilisce che
// l'ambo, il terno, la quaterna e la cinquina possono essere eseguiti sulla stessa riga»). Valori: «Sì, tutti»
// (predefinito, la regola ufficiale) e «No»: la riga di una cartella che ha preso un premio non vale per il premio
// subito dopo (ambo → terno, terno → quaterna, quaterna → cinquina); vale di nuovo per quello dopo ancora. La tombola
// è di tutta la cartella e non cambia. Per questo ogni vincitore di ambo, terno, quaterna e cinquina porta la riga
// (row, da 0 a 2): è un dato pubblico, come al tavolo dove chi grida il premio legge i suoi numeri.
// Fonti: docs/gaming-hub/ricerca/varianti-regionali.md §2.10 e §4.1 n. 11.
// La tombola è della prima cartella piena, anche quando un premio di riga è ancora in palio: con «No» succede (lo stesso
// numero può chiudere la riga della cinquina e la cartella, oppure la cartella sulla riga della quaterna, che per la
// cinquina non vale). Allora con quel numero si fanno i due premi; se la cinquina è ancora in palio quando esce la
// tombola, resta senza nessuno: dopo la tombola si gioca solo per il tombolino. Con la regola di base non succede mai
// (una riga arriva a cinque numeri prima che la cartella arrivi a quindici). Audit del 18/12/2026,
// docs/qa/audit-giochi/feste.md.
// Chi tiene il banco estrae i numeri (posto 0); gli altri segnano. Lo stato tiene l'ordine di estrazione deciso alla
// mescolata: nessuno può sapere il prossimo numero tranne chi detiene lo stato (server o dispositivo-tavolo).
import { shuffle } from '../../packages/engine/src/rng.js';
import { RuleError } from '../../packages/engine/src/match.js';
import { nomeOffensivo } from '../../packages/giocatore/src/nomi.js';

// SMORFIA DI CASA (docs/gaming-hub/ricerca/tombole-regionali.md §3.6): non è una regola. Ogni famiglia ha i suoi nomi
// per qualche numero («il 22 è zio Peppe»): chiunque sia al tavolo li scrive durante la partita (mossa libera 'casa',
// voci «22 Zio Peppe»; con il nome vuoto il numero torna come prima). Il nome di casa vale al posto di quello della
// Smorfia scelta. Li vedono tutti al tavolo (anche la TV), quindi passano dal filtro dei nomi offensivi.
export const CASA_MAX = 30;

export const PRIZES = Object.freeze(['ambo', 'terno', 'quaterna', 'cinquina', 'tombola']);
const NEED = { ambo: 2, terno: 3, quaterna: 4, cinquina: 5 };
/** Il premio in palio: il primo premio di riga non ancora fatto finché non c'è la tombola; poi la tombola; dopo la
 *  tombola solo il tombolino (se si gioca), anche se un premio di riga è rimasto senza nessuno (variante «No»). */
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

/** Chi fa il premio con il numero appena uscito: [{ seat, card }] per la tombola, [{ seat, card, row }] per gli altri.
 *  blocked: le righe che non valgono per questo premio (variante `stessaRiga`), come 'posto:cartella:riga'. */
function winnersOf(prize, s, drawn, last, blocked = new Set()){
  const out = [];
  s.cards.forEach((cards, seat) => cards.forEach((card, i) => {
    if (prize === 'tombola'){
      if (cardHits(card, drawn) === 15 && card.some((row) => row.includes(last))) out.push({ seat, card: i });
      return;
    }
    const r = card.findIndex((row) => row.includes(last));
    if (r >= 0 && rowHits(card[r], drawn) >= NEED[prize] && !blocked.has(`${seat}:${i}:${r}`)) out.push({ seat, card: i, row: r });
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
 * Chi è a un numero dal premio in palio (per la TV, come `missing`: un dato su tutte le cartelle, senza dire quali
 * numeri): i posti che con il numero giusto farebbero il premio all'estrazione dopo, secondo le stesse regole di apply.
 * Ambo, terno, quaterna e cinquina: una riga che vale per quel premio (variante `stessaRiga`) e che con un numero in
 * più arriva ai numeri che servono. Tombola e tombolino: una cartella a cui manca un numero (quella che ha fatto
 * tombola ha tutti i 15 numeri, quindi per il tombolino non conta). → [posti], in ordine di posto
 */
function viciniAl(s, prize, drawn){
  if (!prize) return [];
  const blocked = bloccate(s, prize);
  const out = [];
  s.cards.forEach((cards, seat) => {
    const vicino = cards.some((card, i) => (prize === 'tombola' || prize === 'tombolino'
      ? cardHits(card, drawn) === 14
      : card.some((row, r) => { const h = rowHits(row, drawn); return h < 5 && h + 1 >= NEED[prize] && !blocked.has(`${seat}:${i}:${r}`); })));
    if (vicino) out.push(seat);
  });
  return out;
}

/** Le voci della mossa 'casa' → [[numero, nome]] (nome '' = togli); RuleError se una voce non va. */
function vociCasa(nomi){
  if (!Array.isArray(nomi) || !nomi.length) throw new RuleError('Scrivi un numero e il suo nome.');
  return nomi.map((x) => {
    const m = /^\s*(\d{1,2})\s*(.*)$/s.exec(String(x));
    const n = m ? Number(m[1]) : 0, nome = m ? m[2].replace(/\s+/g, ' ').trim() : '';
    if (!(n >= 1 && n <= 90)) throw new RuleError('Il numero va da 1 a 90.');
    if (nome.length > CASA_MAX) throw new RuleError(`Il nome può avere al massimo ${CASA_MAX} lettere.`);
    if (nome && nomeOffensivo(nome)) throw new RuleError('Questo nome non va bene: scegline un altro.');
    return [n, nome];
  });
}

export default {
  id: 'tombola',
  name: 'Tombola',
  players: { min: 2, max: 30 },
  rotateDeal: false,          // il banco resta a chi apre la partita (il capotavola)
  libere: { casa: { campo: 'nomi', max: 40, voci: 90 } },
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
    // Di base «No» (richiesta di Sergio del 20/12/2026: «solitamente non si può, lascia di default disattivato»): il
    // capotavola può accenderla. Per Wikipedia la lettura più corretta è «Sì»: restano entrambe, cambia solo la base.
    stessaRiga: { default: false, values: [false, true], advanced: false,
      label: 'Più premi sulla stessa riga?', names: { false: 'No, il premio dopo su un’altra riga', true: 'Sì, tutti' },
      help: 'Sì: sulla stessa riga puoi fare ambo, poi terno, poi quaterna. No: dopo un premio, il premio successivo va fatto su un’altra riga.' },
  },

  /** I numeri escono da soli (richiesta di Sergio del 20/12/2026: chi tiene il banco non preme «Estrai»): uno ogni 7
   *  secondi, 10 dopo un premio (la TV lo festeggia), il primo dopo 4. Con il ritmo «calmo» il doppio (table.js). */
  automatica(s){
    if (s.phase !== 'play') return null;
    const premio = s.drawnCount > 0 && s.prizes.some((p) => p.draw === s.drawnCount);
    return { seat: s.banco, action: { type: 'estrai' }, ms: s.drawnCount === 0 ? 4000 : premio ? 10000 : 7000 };
  },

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
    if (seat !== state.banco || action?.type !== 'estrai') throw new RuleError('I numeri li estrae solo chi tiene il banco.', 'turno');
    const s = structuredClone(state);
    const last = s.bag[s.drawnCount++];
    const drawn = new Set(s.bag.slice(0, s.drawnCount));
    const next = inPalio(s);
    const premio = (prize, win) => { if (win.length) s.prizes.push({ prize, number: last, draw: s.drawnCount, winners: win }); };
    if (next && next !== 'tombola' && next !== 'tombolino') premio(next, winnersOf(next, s, drawn, last, bloccate(s, next)));
    if (next && next !== 'tombolino') premio('tombola', winnersOf('tombola', s, drawn, last));      // la prima cartella piena, sempre
    if (next === 'tombolino'){                         // il tombolino non va a una cartella che ha già fatto tombola
      const first = s.prizes.find((p) => p.prize === 'tombola').winners;
      premio('tombolino', winnersOf('tombola', s, drawn, last).filter((w) => !first.some((f) => f.seat === w.seat && f.card === w.card)));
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
      // quanto manca a ciascuno per la tombola (la cartella migliore): tiene viva la serata sulla TV
      missing: s.cards.map((cards) => Math.min(...cards.map((c) => 15 - cardHits(c, drawn)))),
      // chi è a un numero dal premio in palio (la regia della TV: «Manca un numero a Bruno»)
      vicini: s.phase === 'play' ? viciniAl(s, nextPrize, drawn) : [],
      casa: { ...(s.casa || {}) },
    };
    if (seat != null){ v.seat = seat; v.cards = s.cards[seat]; }
    return v;
  },

  status(s){
    if (s.phase !== 'over') return { over: false, turn: s.banco };
    return { over: true, turn: null, result: { prizes: s.prizes, winners: [...new Set((s.prizes.find((p) => p.prize === 'tombola')?.winners || []).map((w) => w.seat))] } };
  },
};
