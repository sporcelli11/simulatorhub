// QA · audit dei giochi delle feste e di gruppo: Tombola, Gioco dell'oca, Solitario, Quiz delle feste, Nomi cose città
// e Mimi. Gioca centinaia di partite intere direttamente sui motori (games/<id>/rules.js, attraverso createMatch di
// packages/engine/src/match.js, come fa il tavolo), senza browser e senza rete.
//
// Due politiche per ogni gioco:
//   computer  la testa del gioco (games/<id>/bot.js) contro se stessa, dove c'è. Il Solitario, Nomi cose città e i Mimi
//             non hanno un computer: al suo posto gioca «caso» (una mossa valida a caso).
//   esperto   un giocatore che conosce le regole come un campione e cerca apposta i casi limite: prova le mosse che un
//             furbo tenterebbe (premi non fatti, dadi scelti, carte coperte, risposte doppie, parole lunghe o con
//             un'altra iniziale, tocchi in ritardo) e controlla che il motore le rifiuti senza cambiare lo stato.
//
// Ogni mossa controlla gli invarianti: numeri, carte e pedine giusti; finché la partita non è finita qualcuno ha una
// mossa; la partita finisce entro un tetto alto di mosse; punti e premi ricalcolati da un ARBITRO scritto qui da capo,
// dalle regole delle fonti (non dal motore), uguali a quelli del motore; la partita finisce solo per una causa
// prevista. Ogni difetto ha il seme e le opzioni per rifarlo.
//
// Uso:
//   node tools/qa/audit-giochi/feste.mjs [--partite 300] [--giochi tombola,oca] [--seme audit] [--json file.json]
//   node tools/qa/audit-giochi/feste.mjs --variante 20000     quante volte, con la Tombola «stessaRiga = No», la cinquina
//                                                             e la tombola escono con lo stesso numero, e quante volte la
//                                                             cinquina resta senza nessuno, e in quante partite una riga
//                                                             ha già i numeri del premio quando entra in palio (lo
//                                                             prende subito, regola del 22/12/2026)
// Esce con 1 se trova difetti. Le anomalie (cose strane ma previste dalle regole del motore, o dubbi per Sergio) non
// fanno uscire con 1: si contano e si scrivono nel rapporto (docs/qa/audit-giochi/feste.md).
import { writeFileSync } from 'node:fs';
import { createMatch, RuleError } from '../../../packages/engine/src/match.js';
import { createRng } from '../../../packages/engine/src/rng.js';
import tombola from '../../../games/tombola/rules.js';
import { chooseMove as tombolaBot } from '../../../games/tombola/bot.js';
import oca, { OCHE } from '../../../games/oca/rules.js';
import { chooseMove as ocaBot } from '../../../games/oca/bot.js';
import solitario from '../../../games/solitario/rules.js';
import quiz from '../../../games/quiz/rules.js';
import { chooseMove as quizBot } from '../../../games/quiz/bot.js';
import { DOMANDE } from '../../../games/quiz/domande.js';
import ncc, { LETTERE, MAX as NCC_MAX } from '../../../games/nomi-cose-citta/rules.js';
import mimi, { turniTotali } from '../../../games/mimi/rules.js';
import { PAROLE } from '../../../games/mimi/parole.js';

const arg = (k, d = null) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Un seme di 32 cifre esadecimali da un testo (FNV-1a a 32 bit, quattro volte): stesso testo, stessa partita. */
export const semeDa = (testo) => { let h = 0x811c9dc5; const out = []; for (let k = 0; k < 4; k++){ for (const ch of `${testo}/${k}`) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0; out.push(h.toString(16).padStart(8, '0')); } return out.join(''); };
const scegli = (r, xs) => xs[r.int(xs.length)];

/** Il registro di un gioco: partite, mosse, difetti (con seme), anomalie (con conteggio ed esempi), casi limite visti. */
function registro(gioco){
  return { gioco, partite: 0, mosse: 0, rifiutateGiuste: 0, politiche: {}, difetti: [], anomalie: {}, casi: {}, extra: {} };
}
function difetto(R, ctx, tipo, dettaglio){ if (R.difetti.length < 200) R.difetti.push({ tipo, dettaglio, ...ctx }); else R.difetti.push({ tipo }); }
function anomalia(R, ctx, tipo, dettaglio){
  const a = (R.anomalie[tipo] ||= { volte: 0, esempi: [] });
  a.volte++;
  if (a.esempi.length < 3) a.esempi.push({ dettaglio, ...ctx });
}
const caso = (R, nome, k = 1) => { R.casi[nome] = (R.casi[nome] || 0) + k; };

/** Una mossa valida (presa da legal o, per i testi liberi, costruita): deve passare. */
function gioca(R, ctx, m, seat, action){
  try { m.act(seat, action); R.mosse++; return true; }
  catch (e){ difetto(R, ctx, 'rifiutata', `${seat} ${JSON.stringify(action)}: ${e.message}`); return false; }
}
/** Una mossa che le regole vietano: il motore deve dire no con un RuleError e non cambiare niente. */
function furbo(R, ctx, m, seat, action, perche){
  // lo stato prima (e quante mosse nel registro): un rifiuto non deve cambiare né l'uno né l'altro
  const prima = JSON.stringify(m.state()), registrate = m.log().length;
  try {
    m.act(seat, action);
    difetto(R, ctx, 'passata', `${perche}: ${seat} ${JSON.stringify(action)} accettata`);
    return true;
  } catch (e){
    if (!(e instanceof RuleError)) difetto(R, ctx, 'errore', `${perche}: ${seat} ${JSON.stringify(action)} → ${e?.stack?.split('\n').slice(0, 2).join(' | ')}`);
    else R.rifiutateGiuste++;
    if (JSON.stringify(m.state()) !== prima || m.log().length !== registrate) difetto(R, ctx, 'cambiata', `${perche}: lo stato è cambiato dopo un rifiuto`);
    return false;
  }
}
/** Finché la partita non è finita qualcuno deve avere una mossa. */
function qualcunoMuove(R, ctx, m){
  if (m.status().over) return true;
  for (let seat = 0; seat < m.seats; seat++) if (m.legal(seat).length) return true;
  difetto(R, ctx, 'ferma', 'nessuno ha una mossa e la partita non è finita');
  return false;
}
/** Le opzioni di un gioco in tutte le combinazioni (prodotto cartesiano dei valori dichiarati). */
function combinazioni(rules){
  let out = [{}];
  for (const [k, d] of Object.entries(rules.options || {})) out = out.flatMap((o) => d.values.map((v) => ({ ...o, [k]: v })));
  return out;
}

// =====================================================================================================================
// TOMBOLA
// Regole (Wikipedia it «Tombola», letta il 18/12/2026; giochi-delle-feste.md §2): cartelle di 3 righe × 9 colonne, 15
// numeri, 5 per riga, colonne per decine (1-9 … 80-90), serie di sei che copre 1-90. Premi in ordine: ambo, terno,
// quaterna, cinquina sulla stessa riga, tombola con tutta la cartella; tombolino = la seconda cartella che fa tombola.
// Ogni premio al primo che lo fa; più vincitori con lo stesso numero lo dividono.
// ARBITRO (indipendente dal motore): per ogni riga gli istanti in cui escono i suoi numeri; il premio a k numeri va
// all'estrazione più piccola in cui una riga arriva a k numeri (statistica d'ordine), la tombola alla prima cartella
// che ha i 15 numeri. Variante «stessaRiga = No»: una riga che ha preso un premio non vale per quello dopo; la tombola,
// dice la fonte, è di tutta la cartella e non cambia.
// =====================================================================================================================
const NEED = { ambo: 2, terno: 3, quaterna: 4, cinquina: 5 };
const ORDINE = ['ambo', 'terno', 'quaterna', 'cinquina'];
const decina = (n) => (n === 90 ? 8 : Math.floor(n / 10));

function controllaCartelle(R, ctx, s){
  const all = s.cards.flat();
  for (const [i, card] of all.entries()){
    const nums = card.flat().filter(Boolean);
    if (card.length !== 3 || card.some((row) => row.length !== 9)) difetto(R, ctx, 'cartella', `cartella ${i}: non è 3 × 9`);
    if (nums.length !== 15) difetto(R, ctx, 'cartella', `cartella ${i}: ${nums.length} numeri`);
    if (card.some((row) => row.filter(Boolean).length !== 5)) difetto(R, ctx, 'cartella', `cartella ${i}: una riga non ha 5 numeri`);
    for (let c = 0; c < 9; c++){
      const col = card.map((row) => row[c]).filter(Boolean);
      if (col.some((n) => decina(n) !== c)) difetto(R, ctx, 'cartella', `cartella ${i}: numero nella colonna sbagliata`);
      if (col.some((n, k) => k && n <= col[k - 1])) difetto(R, ctx, 'cartella', `cartella ${i}: colonna non crescente`);
      if (col.length > 3) difetto(R, ctx, 'cartella', `cartella ${i}: colonna con più di 3 numeri`);
      if (!col.length) caso(R, 'colonna vuota in una cartella');
    }
    if (new Set(nums).size !== 15) difetto(R, ctx, 'cartella', `cartella ${i}: numeri ripetuti`);
  }
  // ogni gruppo di sei cartelle, nell'ordine in cui nascono, è una serie: tutti i 90 numeri una volta
  for (let g = 0; g + 6 <= all.length; g += 6){
    const nums = all.slice(g, g + 6).flat(2).filter(Boolean);
    if (nums.length !== 90 || new Set(nums).size !== 90) difetto(R, ctx, 'serie', `serie ${g / 6}: non copre 1-90 una volta`);
  }
}

/** L'arbitro della Tombola: i premi come li darebbe un tavolo vero, dal sacchetto e dalle cartelle. */
function arbitroTombola(s){
  const quando = new Map(s.bag.map((n, i) => [n, i + 1]));            // numero → estrazione in cui esce (da 1)
  const righe = [];
  s.cards.forEach((cards, seat) => cards.forEach((card, c) => card.forEach((row, r) => {
    righe.push({ seat, card: c, row: r, t: row.filter(Boolean).map((n) => quando.get(n)).sort((a, b) => a - b) });
  })));
  const cartelle = [];
  s.cards.forEach((cards, seat) => cards.forEach((card, c) => cartelle.push({ seat, card: c, piena: Math.max(...card.flat().filter(Boolean).map((n) => quando.get(n))) })));
  const premi = [];
  let dopo = 0, vietate = new Set();
  for (const p of ORDINE){
    const k = NEED[p];
    // la prima estrazione in cui una riga valida ha k numeri; se li aveva già quando il premio entra in palio lo prende
    // subito, con lo stesso numero (guida, 22/12/2026: «una riga che ha già i suoi numeri lo prende subito»)
    let best = Infinity, win = [];
    for (const x of righe){
      if (vietate.has(`${x.seat}:${x.card}:${x.row}`)) continue;
      if (x.t.length < k) continue;
      const d = Math.max(x.t[k - 1], dopo);
      if (d < best){ best = d; win = [x]; } else if (d === best) win.push(x);
    }
    if (best === Infinity) break;
    premi.push({ prize: p, draw: best, number: s.bag[best - 1], winners: win.map((x) => ({ seat: x.seat, card: x.card, row: x.row })) });
    dopo = best;
    vietate = s.options.stessaRiga === false ? new Set(win.map((x) => `${x.seat}:${x.card}:${x.row}`)) : new Set();
  }
  // la tombola: la prima cartella piena, sempre. I premi di riga valgono fino all'estrazione della tombola (compresa):
  // dopo si gioca solo per il tombolino
  const prima = Math.min(...cartelle.map((x) => x.piena));
  const tomb = { prize: 'tombola', draw: prima, number: s.bag[prima - 1], winners: cartelle.filter((x) => x.piena === prima).map((x) => ({ seat: x.seat, card: x.card })) };
  while (premi.length && premi.at(-1).draw > prima) premi.pop();
  premi.push(tomb);
  if (s.options.tombolino){
    const resto = cartelle.filter((x) => x.piena > prima);
    if (resto.length){
      const d = Math.min(...resto.map((x) => x.piena));
      premi.push({ prize: 'tombolino', draw: d, number: s.bag[d - 1], winners: resto.filter((x) => x.piena === d).map((x) => ({ seat: x.seat, card: x.card })) });
    }
  }
  return premi;
}

function partitaTombola(R, { seme, seats, options, politica }){
  const ctx = { seme, seats, options, politica };
  const m = createMatch(tombola, { seats, options, seed: semeDa(seme) });
  const s0 = m.state();
  controllaCartelle(R, ctx, s0);
  if (uguali(s0.bag.slice().sort((a, b) => a - b), Array.from({ length: 90 }, (_, i) => i + 1)) === false) difetto(R, ctx, 'sacchetto', 'il sacchetto non è 1-90');
  const r = createRng(semeDa(`${seme}/esperto`));
  let passi = 0;
  while (!m.status().over){
    if (++passi > 200){ difetto(R, ctx, 'infinita', 'più di 200 estrazioni'); break; }
    if (!qualcunoMuove(R, ctx, m)) break;
    const banco = m.state().banco;
    if (politica === 'esperto'){
      // chi non tiene il banco prova a estrarre e a gridare un premio che non ha (il motore segna e dichiara da solo)
      const altro = seats > 1 ? 1 + r.int(seats - 1) : 0;
      furbo(R, ctx, m, altro, { type: 'estrai' }, 'estrae chi non tiene il banco');
      furbo(R, ctx, m, altro, { type: 'dichiara', premio: scegli(r, ['ambo', 'terno', 'quaterna', 'cinquina', 'tombola']) }, 'dichiara un premio');
      furbo(R, ctx, m, banco, { type: 'tombola' }, 'il banco grida tombola');
      furbo(R, ctx, m, banco, { type: 'estrai', numero: 1 + r.int(90) }, 'il banco sceglie il numero');
    }
    const legal = m.legal(banco);
    const mossa = tombolaBot(m.view(banco), legal);
    if (!mossa){ difetto(R, ctx, 'computer', 'il computer del banco non trova la mossa'); break; }
    if (!gioca(R, ctx, m, banco, mossa)) break;
    const s = m.state();
    const usciti = s.bag.slice(0, s.drawnCount);
    if (new Set(usciti).size !== usciti.length) difetto(R, ctx, 'numeri', 'un numero è uscito due volte');
    const tv = m.view(null);
    if (tv.cards || tv.bag || JSON.stringify(tv).includes('"bag"')) difetto(R, ctx, 'segreto', 'la TV vede cartelle o sacchetto');
    if (tv.drawn.length !== s.drawnCount || tv.left !== 90 - s.drawnCount) difetto(R, ctx, 'numeri', 'il tabellone non torna');
  }
  const s = m.state();
  const fine = m.status();
  R.partite++; R.politiche[politica] = (R.politiche[politica] || 0) + 1;
  // l'arbitro
  const atteso = arbitroTombola(s);
  const chiave = (p) => `${p.prize}@${p.draw}#${p.number}:${p.winners.map((w) => `${w.seat}.${w.card}${w.row != null ? `.${w.row}` : ''}`).sort().join(',')}`;
  const motore = s.prizes.map(chiave);
  const arbitro = atteso.map(chiave);
  const piena = atteso.find((p) => p.prize === 'tombola');
  const cinq = atteso.find((p) => p.prize === 'cinquina');
  if (!uguali(motore, arbitro)){
    const persa = s.prizes.find((p) => p.prize === 'tombola')?.draw !== piena.draw;
    difetto(R, ctx, persa ? 'tombola-persa' : 'premi', `${persa ? `la prima cartella piena (estrazione ${piena.draw}) non ha avuto la tombola; ` : ''}motore: ${motore.join(' | ')} · arbitro: ${arbitro.join(' | ')}`);
  }
  // con la variante «No» la cartella si può riempire mentre la cinquina è ancora in palio (la fonte non regola il caso)
  if (s.options.stessaRiga === false){
    for (let i = 1; i < s.prizes.length; i++) if (s.prizes[i].prize in NEED && s.prizes[i].draw === s.prizes[i - 1].draw) caso(R, 'riga già pronta: prende il premio appena va in palio (variante «No»)');
    if (cinq && cinq.draw === piena.draw) caso(R, 'cinquina e tombola con lo stesso numero (variante «No»)');
    if (!cinq) anomalia(R, { seme, seats, options }, 'cinquina-senza-nessuno-con-stessaRiga-no', `la cartella si è riempita all'estrazione ${piena.draw} sulla riga della quaterna: la cinquina resta senza nessuno; motore: ${motore.join(' | ')}`);
  }
  // la fine: solo con la tombola (o il tombolino), all'estrazione giusta
  const chiude = s.options.tombolino ? 'tombolino' : 'tombola';
  if (!s.prizes.some((p) => p.prize === chiude)) difetto(R, ctx, 'fine', `la partita è finita senza ${chiude} (${s.drawnCount} numeri)`);
  else if (s.prizes.find((p) => p.prize === chiude).draw !== s.drawnCount) difetto(R, ctx, 'fine', `la partita non si è fermata al ${chiude}`);
  const vincitori = [...new Set((s.prizes.find((p) => p.prize === 'tombola')?.winners || []).map((w) => w.seat))];
  if (!uguali(fine.result?.winners, vincitori)) difetto(R, ctx, 'risultato', `winners ${JSON.stringify(fine.result?.winners)} ≠ ${JSON.stringify(vincitori)}`);
  // casi limite visti (per dire che la simulazione li ha davvero toccati)
  for (const p of s.prizes){
    if (new Set(p.winners.map((w) => w.seat)).size > 1) caso(R, `${p.prize} diviso tra più giocatori sullo stesso numero`);
    if (p.winners.length > new Set(p.winners.map((w) => w.seat)).size) caso(R, `${p.prize} con due cartelle dello stesso giocatore`);
  }
  if (s.drawnCount === 90) caso(R, 'partita arrivata al 90° numero');
  R.extra.maxEstrazioni = Math.max(R.extra.maxEstrazioni || 0, s.drawnCount);
  R.extra.minTombola = Math.min(R.extra.minTombola ?? 99, s.prizes.find((p) => p.prize === 'tombola')?.draw ?? 99);
  if (politica === 'esperto') furbo(R, ctx, m, 0, { type: 'estrai' }, 'estrae a partita finita');
}

function auditTombola(R, quante, base){
  const opzioni = combinazioni(tombola);
  const posti = [2, 3, 4, 5, 7, 10, 30];
  for (let i = 0; i < quante; i++){
    const options = opzioni[i % opzioni.length];
    const seats = posti[Math.floor(i / opzioni.length) % posti.length];
    for (const politica of ['computer', 'esperto']) partitaTombola(R, { seme: `${base}-tombola-${i}`, seats, options, politica });
  }
  // la variante «No» sotto la lente: tante partite in due con una cartella, dove il caso è più facile
  for (let i = 0; i < quante * 4; i++) partitaTombola(R, { seme: `${base}-tombola-riga-${i}`, seats: 2, options: { cartelle: 1, tombolino: i % 2 === 1, stessaRiga: false }, politica: 'computer' });
}

// =====================================================================================================================
// GIOCO DELL'OCA
// Regole (Wikipedia it «Gioco dell'oca», letta il 18/12/2026; giochi-delle-feste.md §5.9): 63 caselle, due dadi; oche
// alle 5, 9 e ogni nove (si ripete il tiro); dal via 6+3 → 26 e 5+4 → 53; 6 ponte → 12; 19 locanda (fermi un turno);
// 31 pozzo e 52 prigione (fermi finché arriva un altro, che resta lì); 42 labirinto → 39; 58 scheletro → via; alla 63 con
// il tiro esatto, i punti in più all'indietro; casella occupata: chi arriva prende il posto, l'altro va da dove è
// partito chi arriva. Le scelte dichiarate del motore (scambio senza effetto, tutti bloccati liberi, oca all'indietro)
// l'arbitro le segue: sono i dubbi scritti in testa a games/oca/rules.js.
// ARBITRO: muove la pedina casella per casella (non con la formula del motore) e tiene i turni con un contatore suo.
// =====================================================================================================================
const SPECIALI = { 6: 12, 42: 39, 58: 0 };
function arbitroMossa(da, d1, d2){
  const t = d1 + d2, eventi = [];
  if (da === 0 && t === 9){ eventi.push('nove-dal-via'); return { a: d1 === 6 || d2 === 6 ? 26 : 53, eventi }; }
  let pos = da, verso = 1;
  const cammina = () => { for (let i = 0; i < t; i++){ if (pos === 63){ verso = -1; eventi.push('rimbalzo'); } pos += verso; } };
  cammina();
  let oche = 0;
  while (OCHE.includes(pos)){ oche++; if (verso < 0) eventi.push('oca-all-indietro'); cammina(); if (oche > 20) break; }
  if (oche) eventi.push(oche > 1 ? 'oche-in-fila' : 'oca');
  if (pos in SPECIALI){ eventi.push(pos === 6 ? 'ponte' : pos === 42 ? 'labirinto' : 'scheletro'); pos = SPECIALI[pos]; }
  return { a: pos, eventi };
}

function partitaOca(R, { seme, seats, politica, options = { fermi: 'aspetta', dado: 'due' } }){
  const ctx = { seme, seats, politica, options };
  const m = createMatch(oca, { seats, options, seed: semeDa(seme) });
  const r = createRng(semeDa(`${seme}/esperto`));
  // lo stato dell'arbitro: posizioni, attese (0, turni da saltare, 'fermo' nel pozzo o in prigione), turno
  const ref = { pos: Array(seats).fill(0), attesa: Array(seats).fill(0), turno: m.state().turn };
  let tiri = 0;
  while (!m.status().over){
    if (++tiri > 3000){ difetto(R, ctx, 'infinita', 'più di 3000 lanci'); break; }
    if (!qualcunoMuove(R, ctx, m)) break;
    const s = m.state();
    if (s.turn !== ref.turno){ difetto(R, ctx, 'turno', `tocca a ${s.turn}, l'arbitro dice ${ref.turno} (lancio ${s.tiri})`); break; }
    if (politica === 'esperto'){
      const altro = (s.turn + 1 + r.int(seats - 1)) % seats;
      furbo(R, ctx, m, altro, { type: 'lancia' }, 'lancia chi non è di turno');
      furbo(R, ctx, m, s.turn, { type: 'lancia', dadi: [6, 3] }, 'sceglie i dadi');
      furbo(R, ctx, m, s.turn, { type: 'muovi', a: 63 }, 'sposta la pedina dove vuole');
      const fermo = s.fermi.findIndex((f) => f !== 0);
      if (fermo >= 0 && fermo !== s.turn) furbo(R, ctx, m, fermo, { type: 'lancia' }, 'lancia chi è fermo');
    }
    // «Un dado solo» (opzione): chi parte dalla 53 o più in là ne lancia uno
    const i = (s.tiri * 2) % s.dadi.length, solo = options.dado === 'uno' && ref.pos[s.turn] >= 53, d1 = s.dadi[i], d2 = solo ? 0 : s.dadi[i + 1];
    if (solo) caso(R, 'un dado solo');
    if (s.tiri >= s.dadi.length / 2) anomalia(R, ctx, 'dadi-ricominciano', `oltre ${s.dadi.length / 2} lanci i dadi ricominciano dal primo`);
    const seat = s.turn;
    const mossa = ocaBot(m.view(seat), m.legal(seat));
    if (!mossa){ difetto(R, ctx, 'computer', 'il computer non trova la mossa'); break; }
    if (!gioca(R, ctx, m, seat, mossa)) break;
    // l'arbitro fa la stessa mossa a modo suo
    const da = ref.pos[seat], { a, eventi } = arbitroMossa(da, d1, d2);
    for (const e of eventi) caso(R, e);
    const altro = a > 0 && a < 63 ? ref.pos.findIndex((p, k) => k !== seat && p === a) : -1;
    if (altro >= 0){ ref.pos[altro] = da; ref.attesa[altro] = 0; caso(R, a === 31 || a === 52 ? 'liberato dal pozzo o dalla prigione' : 'scambio di casella'); }
    ref.pos[seat] = a;
    ref.attesa[seat] = a === 19 ? 1 : a === 31 || a === 52 ? (options.fermi === 'giri' ? 2 : 'fermo') : 0;
    if (a === 19) caso(R, 'locanda');
    if (a === 31 || a === 52) caso(R, a === 31 ? 'pozzo' : 'prigione');
    let fine = a === 63;
    if (!fine){
      // il prossimo: si gira; chi ha un turno da saltare lo salta; chi è fermo non gioca; tutti fermi → liberi tutti
      if (ref.attesa.every((x) => x === 'fermo')){ ref.attesa = ref.attesa.map(() => 0); ref.turno = (seat + 1) % seats; caso(R, 'tutti fermi, liberi tutti'); }
      else {
        let k = seat;
        for (let giri = 0; giri < 10 * seats; giri++){
          k = (k + 1) % seats;
          if (ref.attesa[k] === 0) break;
          if (typeof ref.attesa[k] === 'number'){ ref.attesa[k]--; caso(R, 'turno saltato'); }
        }
        ref.turno = k;
      }
    }
    const dopo = m.state();
    if (!uguali(dopo.pos, ref.pos)) { difetto(R, ctx, 'posizioni', `dopo il lancio ${dopo.tiri} (${d1}+${d2} da ${da}): motore ${JSON.stringify(dopo.pos)}, arbitro ${JSON.stringify(ref.pos)}`); break; }
    const fermiRef = ref.attesa.map((x) => (x === 'fermo' ? -1 : x));
    if (!uguali(dopo.fermi, fermiRef)) { difetto(R, ctx, 'fermi', `dopo il lancio ${dopo.tiri}: motore ${JSON.stringify(dopo.fermi)}, arbitro ${JSON.stringify(fermiRef)}`); break; }
    if (!uguali(dopo.last?.dadi, solo ? [d1] : [d1, d2])) difetto(R, ctx, 'dadi', `dadi mostrati ${JSON.stringify(dopo.last?.dadi)}`);
    if (fine !== (dopo.phase === 'over')) { difetto(R, ctx, 'fine', `arrivo alla 63: arbitro ${fine}, motore ${dopo.phase}`); break; }
    // invarianti: caselle 0-63, al più una pedina per casella fuori dal via
    if (dopo.pos.some((p) => !Number.isInteger(p) || p < 0 || p > 63)) difetto(R, ctx, 'posizioni', 'pedina fuori dal tabellone');
    const occupate = dopo.pos.filter((p) => p > 0);
    if (new Set(occupate).size !== occupate.length) difetto(R, ctx, 'posizioni', `due pedine sulla stessa casella: ${JSON.stringify(dopo.pos)}`);
    if ('dadi' in m.view(null)) difetto(R, ctx, 'segreto', 'i dadi futuri sono nella vista');
  }
  const s = m.state();
  R.partite++; R.politiche[politica] = (R.politiche[politica] || 0) + 1;
  const st = m.status();
  if (st.over){
    if (s.pos[s.arrivato] !== 63 || !uguali(st.result.winners, [s.arrivato])) difetto(R, ctx, 'risultato', 'il vincitore non è alla 63');
    if (s.pos.filter((p) => p === 63).length !== 1) difetto(R, ctx, 'risultato', 'più pedine alla 63');
  }
  R.extra.maxTiri = Math.max(R.extra.maxTiri || 0, s.tiri);
  (R.extra.tiri ||= []).push(s.tiri);
  if (politica === 'esperto' && st.over) furbo(R, ctx, m, 0, { type: 'lancia' }, 'lancia a partita finita');
}

function auditOca(R, quante, base){
  const opzioni = combinazioni(oca);
  for (let i = 0; i < quante; i++){
    const seats = 2 + (i % 7), options = opzioni[i % opzioni.length];
    for (const politica of ['computer', 'esperto']) partitaOca(R, { seme: `${base}-oca-${i}`, seats, politica, options });
  }
  // otto pedine, molte partite: la partita più lunga e i dadi che ricominciano
  for (let i = 0; i < quante; i++) partitaOca(R, { seme: `${base}-oca-otto-${i}`, seats: 8, politica: 'computer' });
}

// =====================================================================================================================
// SOLITARIO (Klondike)
// Regole (Wikipedia en «Klondike (solitaire)», GNOME Aisleriot, PySol FC, BVS: internazionali-e-tavolo.md §B1 e testa di
// games/solitario/rules.js): 7 colonne da 1 a 7 carte, l'ultima scoperta; 24 nel tallone; nelle colonne si scende di uno
// alternando rosso e nero, una fila scoperta si sposta intera o in parte, in una colonna vuota solo un re; basi
// dall'asso al re per seme; dal tallone 1 o 3 carte; il pozzo si rigira senza mescolare (senza limite o tre passaggi);
// la carta in cima a una base può tornare su una colonna; la carta coperta in cima si scopre.
// ARBITRO: un generatore di mosse scritto qui da capo, confrontato a ogni passo con le mosse del motore.
// =====================================================================================================================
const SEMI = ['H', 'Q', 'F', 'P'];
const ROSSI = new Set(['H', 'Q']);
const valore = (c) => Number(c.slice(1));
const rossa = (c) => ROSSI.has(c[0]);
const scende = (sotto, sopra) => rossa(sotto) !== rossa(sopra) && valore(sopra) === valore(sotto) - 1;

function mosseArbitro(s){
  const out = [];
  const puoRigirare = !s.tallone.length && s.pozzo.length && (!s.options.passaggi || s.passaggio < s.options.passaggi);
  if (s.tallone.length || puoRigirare) out.push({ type: 'gira' });
  const suBase = (c) => s.basi[c[0]].length === valore(c) - 1;
  const suColonna = (c, j) => {
    const col = s.cols[j];
    if (!col.su.length) return !col.giu.length && valore(c) === 13;
    return scende(col.su.at(-1), c);
  };
  const verso = (da, n, c, allaBase) => {
    if (allaBase && suBase(c)) out.push({ type: 'sposta', da, a: 'base', n: 1 });
    for (let j = 0; j < 7; j++) if (`c${j}` !== da && suColonna(c, j)) out.push({ type: 'sposta', da, a: `c${j}`, n });
  };
  if (s.pozzo.length) verso('pozzo', 1, s.pozzo.at(-1), true);
  s.cols.forEach((col, i) => {
    for (let n = 1; n <= col.su.length; n++){
      const c = col.su[col.su.length - n];
      // il motore non offre di spostare una colonna intera che comincia con un re su un'altra colonna vuota (non cambia
      // niente): l'arbitro fa lo stesso e lo conta
      if (n === col.su.length && !col.giu.length && valore(c) === 13){ if (n === 1 && suBase(c)) out.push({ type: 'sposta', da: `c${i}`, a: 'base', n: 1 }); continue; }
      verso(`c${i}`, n, c, n === 1);
    }
  });
  for (const x of SEMI) if (s.basi[x].length){
    const c = s.basi[x].at(-1);
    for (let j = 0; j < 7; j++) if (suColonna(c, j)) out.push({ type: 'sposta', da: `b${x}`, a: `c${j}`, n: 1 });
  }
  return out;
}
const ordina = (xs) => xs.map((x) => JSON.stringify(x)).sort();

function invariantiSolitario(R, ctx, s){
  const tutte = [...s.cols.flatMap((c) => [...c.giu, ...c.su]), ...s.tallone, ...s.pozzo, ...SEMI.flatMap((x) => s.basi[x])];
  if (tutte.length !== 52 || new Set(tutte).size !== 52) difetto(R, ctx, 'carte', `${tutte.length} carte, ${new Set(tutte).size} diverse`);
  for (const [i, col] of s.cols.entries()){
    if (col.giu.length && !col.su.length) difetto(R, ctx, 'colonna', `colonna ${i}: carte coperte senza una scoperta sopra`);
    for (let k = 1; k < col.su.length; k++) if (!scende(col.su[k - 1], col.su[k])) difetto(R, ctx, 'colonna', `colonna ${i}: fila scoperta non valida ${col.su.join(' ')}`);
  }
  for (const x of SEMI) s.basi[x].forEach((c, k) => { if (c[0] !== x || valore(c) !== k + 1) difetto(R, ctx, 'base', `base ${x}: ${s.basi[x].join(' ')}`); });
  if (s.options.passaggi && s.passaggio > s.options.passaggi) difetto(R, ctx, 'passaggi', `passaggio ${s.passaggio} oltre ${s.options.passaggi}`);
}

/** La politica da esperto: basi prima, poi le mosse che scoprono carte, poi il pozzo, poi il tallone. Niente giri a
 *  vuoto: chiude quando un passaggio intero del tallone non cambia niente. */
function solitarioEsperto(s, legal, mem){
  const mosse = legal.filter((a) => a.type !== 'chiudi');
  const basi = Object.fromEntries(SEMI.map((x) => [x, s.basi[x].length]));
  const sicura = (c) => valore(c) <= 2 || (rossa(c) ? Math.min(basi.F, basi.P) : Math.min(basi.H, basi.Q)) >= valore(c) - 1;
  const cartaDi = (a) => (a.da === 'pozzo' ? s.pozzo.at(-1) : a.da[0] === 'c' ? s.cols[Number(a.da.slice(1))].su.at(-(a.n)) : s.basi[a.da[1]].at(-1));
  const scopre = (a) => a.da[0] === 'c' && a.n === s.cols[Number(a.da.slice(1))].su.length && s.cols[Number(a.da.slice(1))].giu.length > 0;
  const voto = (a) => {
    if (a.type === 'gira') return 1;
    if (a.da[0] === 'b') return -1;                                       // dalla base alla colonna: quasi mai
    const c = cartaDi(a), col = a.da[0] === 'c' ? s.cols[Number(a.da.slice(1))] : null;
    if (a.a === 'base') return (sicura(c) ? 100 : 65) + (col && col.su.length === 1 && col.giu.length ? 30 : 0);
    const dest = s.cols[Number(a.a.slice(1))];
    if (scopre(a)) return 80 + col.giu.length;                            // scopre una carta coperta
    if (!dest.su.length && a.da === 'pozzo') return 30;                    // un re dal pozzo in una colonna vuota
    if (a.da === 'pozzo') return 50;
    // una fila spostata in parte: utile solo se la carta che resta sopra va subito alla base
    if (col && a.n < col.su.length){ const resta = col.su.at(-(a.n + 1)); return resta && basi[resta[0]] === valore(resta) - 1 ? 60 : -1; }
    return -1;                                                            // il resto gira a vuoto
  };
  const chiave = (x) => JSON.stringify([x.cols, x.pozzo.length, x.tallone.length, SEMI.map((y) => x.basi[y].length)]);
  mem.visti.add(chiave(s));
  let best = null, bv = 0;
  for (const a of mosse){
    const v = voto(a);
    if (v <= bv) continue;
    // mai una mossa che riporta il tavolo dove è già stato (un campione non sposta le file avanti e indietro)
    if (a.type !== 'gira' && mem.visti.has(chiave(solitario.apply(s, 0, a)))) continue;
    best = a; bv = v;
  }
  if (!best) return { type: 'chiudi' };
  if (best.type === 'gira'){
    if (!s.tallone.length){                                               // si rigira: c'è stato un progresso?
      if (!mem.progresso) return { type: 'chiudi' };
      mem.progresso = false;
    }
  } else mem.progresso = true;
  return best;
}

function partitaSolitario(R, { seme, options, politica }){
  const ctx = { seme, options, politica };
  const m = createMatch(solitario, { seats: 1, options, seed: semeDa(seme) });
  const r = createRng(semeDa(`${seme}/mano`));
  const mem = { visti: new Set(), progresso: true };
  let passi = 0;
  invariantiSolitario(R, ctx, m.state());
  const s0 = m.state();
  if (s0.cols.some((c, i) => c.giu.length !== i || c.su.length !== 1) || s0.tallone.length !== 24) difetto(R, ctx, 'mano', 'la mano iniziale non è 1-7 con 24 nel tallone');
  while (!m.status().over){
    if (++passi > 5000){ difetto(R, ctx, 'infinita', 'più di 5000 mosse'); break; }
    const s = m.state();
    const legal = m.legal(0);
    // il motore e l'arbitro devono dare le stesse mosse
    const mie = ordina(mosseArbitro(s)), sue = ordina(legal.filter((a) => a.type !== 'chiudi'));
    if (!uguali(mie, sue)){
      difetto(R, ctx, 'mosse', `motore ${sue.filter((x) => !mie.includes(x)).join(' ')} in più; ${mie.filter((x) => !sue.includes(x)).join(' ')} in meno`);
      break;
    }
    if (!legal.some((a) => a.type === 'chiudi')) difetto(R, ctx, 'mosse', '«chiudi» manca');
    if (!sue.length) difetto(R, ctx, 'ferma', 'nessuna mossa ma la partita non si è chiusa da sola');
    if (politica === 'esperto' && passi % 5 === 1){
      // le mosse di un furbo: prese dalle carte vere del tavolo, fuori dall'elenco dell'arbitro
      const tent = [];
      const colN = r.int(7), col = s.cols[colN];
      tent.push([{ type: 'sposta', da: `c${colN}`, a: `c${(colN + 1) % 7}`, n: col.su.length + 1 }, 'prende anche una carta coperta']);
      tent.push([{ type: 'sposta', da: 'pozzo', a: `c${r.int(7)}`, n: 2 }, 'due carte dal pozzo']);
      tent.push([{ type: 'sposta', da: `c${colN}`, a: 'base', n: 2 }, 'due carte alla base']);
      tent.push([{ type: 'sposta', da: `c${colN}`, a: `c${colN}`, n: 1 }, 'sulla stessa colonna']);
      tent.push([{ type: 'sposta', da: `c${colN}`, a: 'c7', n: 1 }, 'colonna che non c’è']);
      tent.push([{ type: 'sposta', da: 'c-1', a: 'base', n: 1 }, 'colonna che non c’è']);
      tent.push([{ type: 'sposta', da: `c${colN}`, a: `c${r.int(7)}`, n: 0 }, 'zero carte']);
      tent.push([{ type: 'sposta', da: `c${colN}`, a: `c${r.int(7)}`, n: 1.5 }, 'mezza carta']);
      tent.push([{ type: 'sposta', da: `c${colN}`, a: `c${r.int(7)}`, n: '1' }, 'numero scritto come testo']);
      tent.push([{ type: 'sposta', da: 'tallone', a: 'base', n: 1 }, 'dal tallone coperto']);
      tent.push([{ type: 'sposta', da: `b${scegli(r, SEMI)}`, a: 'base', n: 1 }, 'da una base a una base']);
      tent.push([{ type: 'sposta', da: 'pozzo', a: 'pozzo', n: 1 }, 'dal pozzo al pozzo']);
      tent.push([{ type: 'vinci' }, 'dichiara la vittoria']);
      for (let j = 0; j < 7; j++) if (!s.cols[j].su.length && s.cols[j].su.length === 0 && s.pozzo.length && valore(s.pozzo.at(-1)) !== 13) tent.push([{ type: 'sposta', da: 'pozzo', a: `c${j}`, n: 1 }, 'non re in colonna vuota']);
      for (const [a, perche] of tent){ if (!mie.includes(JSON.stringify(a))) furbo(R, ctx, m, 0, a, perche); }
      furbo(R, ctx, m, 1, { type: 'gira' }, 'un secondo giocatore');
    }
    let mossa;
    if (politica === 'esperto') mossa = solitarioEsperto(s, legal, mem);
    else mossa = passi > 1500 || !sue.length ? { type: 'chiudi' } : JSON.parse(scegli(r, sue));
    if (mossa.type === 'gira' && !s.tallone.length) caso(R, 'pozzo rigirato');
    if (!gioca(R, ctx, m, 0, mossa)) break;
    const dopo = m.state();
    invariantiSolitario(R, ctx, dopo);
    if (mossa.type === 'gira' && !s.tallone.length && !uguali(dopo.tallone, s.pozzo)) difetto(R, ctx, 'rigira', 'il pozzo rigirato non è nello stesso ordine');
    const tv = JSON.stringify(m.view(null));
    for (const c of [...dopo.tallone, ...dopo.cols.flatMap((x) => x.giu)]) if (tv.includes(`"${c}"`)){ difetto(R, ctx, 'segreto', `la carta coperta ${c} è nella vista`); break; }
  }
  const s = m.state(), st = m.status();
  R.partite++; R.politiche[politica] = (R.politiche[politica] || 0) + 1;
  const inBase = SEMI.reduce((t, x) => t + s.basi[x].length, 0);
  if (!st.over) return;                                                   // interrotta per un difetto già scritto
  if (st.result?.riuscito !== (inBase === 52)) difetto(R, ctx, 'risultato', `riuscito ${st.result?.riuscito} con ${inBase} carte alle basi`);
  if (st.result?.points?.[0] !== inBase) difetto(R, ctx, 'risultato', 'points non è il numero di carte alle basi');
  if (!s.chiusa && !s.vinta && mosseArbitro(s).length) difetto(R, ctx, 'fine', 'chiusa da sola con mosse ancora possibili');
  const k = `${politica} gira ${options.gira} passaggi ${options.passaggi || 'liberi'}`;
  const e = (R.extra[k] ||= { partite: 0, riuscite: 0, carteBasi: 0, chiuseDaSole: 0 });
  e.partite++; if (s.vinta) e.riuscite++; e.carteBasi += inBase; if (!s.chiusa && !s.vinta) e.chiuseDaSole++;
}

function auditSolitario(R, quante, base){
  const opzioni = combinazioni(solitario);
  for (let i = 0; i < quante; i++){
    const options = opzioni[i % opzioni.length];
    for (const politica of ['caso', 'esperto']) partitaSolitario(R, { seme: `${base}-solitario-${i}`, options, politica });
  }
}

// =====================================================================================================================
// QUIZ DELLE FESTE
// Regole (testa di games/quiz/rules.js e docs/gaming-hub/rinnovo/giochi/quiz.md; il quiz non ha un regolamento di
// tradizione): N domande a 4 risposte, una giusta; ognuno risponde una volta; si scopre quando hanno risposto tutti,
// quando il tempo finisce (la chiude il tavolo) o, senza fretta, quando la chiude il capotavola. Con «chi risponde prima
// prende di più» le risposte giuste valgono 3, 2 e poi 1, in ordine di arrivo; senza, 1 a tutti. Spareggio: solo i primi
// pari, al più tre domande, vince la prima risposta giusta. A zero punti non vince nessuno.
// ARBITRO: la risposta giusta si trova dal testo (in domande.js è la prima), punti e spareggio si contano da capo.
// =====================================================================================================================
function partitaQuiz(R, { seme, seats, options, politica, livello }){
  const ctx = { seme, seats, options, politica, livello };
  const m = createMatch(quiz, { seats, options, seed: semeDa(seme) });
  const r = createRng(semeDa(`${seme}/esperto`));
  const punti = Array(seats).fill(0), uscite = [], pari = () => { const x = Math.max(...punti); return punti.map((_, i) => i).filter((i) => punti[i] === x); };
  // come risponde ogni posto in questa partita (esperto): 'giusta', 'tutti-uguale', 'niente', 'caso'
  const stile = Array.from({ length: seats }, () => scegli(r, ['giusta', 'giusta', 'uguale', 'niente', 'caso']));
  let spareggio = null, domanda = 0;                                      // l'arbitro: { chi, n, vince }
  while (!m.status().over){
    if (++domanda > options.domande + 3){ difetto(R, ctx, 'infinita', `${domanda} domande`); break; }
    if (!qualcunoMuove(R, ctx, m)) break;
    const v = m.view(null);
    if (v.phase !== 'domanda'){ difetto(R, ctx, 'fase', `fase inattesa ${v.phase}`); break; }
    const d = DOMANDE.find((x) => x[0] === v.domanda), giusta = v.risposte.indexOf(d[1]);
    uscite.push(v.domanda);
    if (options.categoria !== 'tutte' && v.categoria !== options.categoria) difetto(R, ctx, 'categoria', `${v.categoria} invece di ${options.categoria}`);
    if (v.giusta != null || v.scelte != null || v.primo != null || v.guadagni != null) difetto(R, ctx, 'segreto', 'a domanda aperta la vista dice la giusta, le scelte o i punti');
    if (!uguali(v.spareggio?.chi ?? null, spareggio?.chi ?? null)) difetto(R, ctx, 'spareggio', `motore ${JSON.stringify(v.spareggio)}, arbitro ${JSON.stringify(spareggio)}`);
    // in che ordine arrivano le risposte
    const ordine = Array.from({ length: seats }, (_, i) => i);
    for (let i = ordine.length - 1; i > 0; i--){ const j = r.int(i + 1); [ordine[i], ordine[j]] = [ordine[j], ordine[i]]; }
    const giusti = [];
    for (const seat of ordine){
      let mossa = null;
      if (politica === 'computer'){
        mossa = quizBot(m.view(seat), m.legal(seat).filter((a) => a.type === 'rispondi'), { level: livello });
        if (mossa?.type !== 'rispondi') difetto(R, ctx, 'computer', `il computer con le risposte davanti sceglie ${JSON.stringify(mossa)}`);
      } else {
        if (stile[seat] === 'niente') continue;
        mossa = { type: 'rispondi', r: stile[seat] === 'giusta' ? giusta : stile[seat] === 'uguale' ? 0 : r.int(4) };
        furbo(R, ctx, m, seat, { type: 'rispondi', r: 4 }, 'quinta risposta');
        furbo(R, ctx, m, seat, { type: 'rispondi', r: '1' }, 'risposta scritta come testo');
        furbo(R, ctx, m, seat, { type: 'avanti' }, 'avanti a domanda aperta');
        if (options.tempo && seat) furbo(R, ctx, m, seat, { type: 'chiudi', tavolo: true }, 'chiude la domanda al posto del tavolo');
        if (options.tempo) furbo(R, ctx, m, seat, { type: 'chiudi' }, 'chiude la domanda prima del tempo');
      }
      if (!gioca(R, ctx, m, seat, mossa)) return;
      if (mossa.r === giusta && (!spareggio || spareggio.chi.includes(seat))) giusti.push(seat);
      if (politica === 'esperto') furbo(R, ctx, m, seat, { type: 'rispondi', r: (mossa.r + 1) % 4 }, 'cambia risposta');
      if (m.view(null).phase !== 'domanda') break;
    }
    if (m.view(null).phase === 'domanda'){
      caso(R, options.tempo ? 'domanda chiusa dal tempo' : 'domanda chiusa dal capotavola');
      if (!gioca(R, ctx, m, 0, options.tempo ? { type: 'chiudi', tavolo: true } : { type: 'chiudi' })) return;
    } else caso(R, 'hanno risposto tutti');
    if (spareggio){ if (giusti.length){ spareggio.vince = giusti[0]; punti[giusti[0]]++; } }
    else giusti.forEach((seat, k) => { punti[seat] += options.velocita === 'si' ? Math.max(1, 3 - k) : 1; });
    const sc = m.view(null);
    if (sc.phase !== 'scoperta') difetto(R, ctx, 'fase', `dopo le risposte la fase è ${sc.phase}`);
    if (sc.giusta !== giusta) difetto(R, ctx, 'giusta', `la vista dice ${sc.giusta}, l'arbitro ${giusta}`);
    if (!uguali(sc.punti, punti)) difetto(R, ctx, 'punti', `motore ${JSON.stringify(sc.punti)}, arbitro ${JSON.stringify(punti)}`);
    if (sc.scelte?.every((x) => x == null)) caso(R, 'nessuno ha risposto');
    if (politica === 'esperto') furbo(R, ctx, m, 1, { type: 'rispondi', r: 0 }, 'risponde a domanda chiusa');
    if (!gioca(R, ctx, m, 0, { type: 'avanti', tavolo: true })) return;
    // che cosa viene dopo, secondo l'arbitro
    let finita = false;
    if (spareggio){ if (spareggio.vince != null || spareggio.n === 3) finita = true; else spareggio.n++; }
    else if (domanda === options.domande){ if (options.spareggio === 'si' && pari().length > 1){ spareggio = { chi: pari(), n: 1, vince: null }; caso(R, 'spareggio'); } else finita = true; }
    if (finita !== m.status().over){ difetto(R, ctx, 'fine', `dopo la domanda ${domanda}: arbitro ${finita}, motore ${m.status().over}`); break; }
  }
  R.partite++; R.politiche[politica] = (R.politiche[politica] || 0) + 1;
  const st = m.status();
  if (new Set(uscite).size !== uscite.length) difetto(R, ctx, 'domande', 'una domanda è uscita due volte');
  const vinc = Math.max(...punti) ? pari() : [];
  if (!uguali(st.result?.points, punti) || !uguali(st.result?.winners, vinc)) difetto(R, ctx, 'risultato', `motore ${JSON.stringify(st.result)}, arbitro punti ${JSON.stringify(punti)} vincitori ${JSON.stringify(vinc)}`);
  if (!vinc.length) caso(R, 'tutti a zero, non vince nessuno');
  if (spareggio && spareggio.vince == null) caso(R, 'spareggio senza vincitore, vincono insieme');
}

function auditQuiz(R, quante, base){
  // le domande: testi tutti diversi (il computer cerca la domanda per testo) e quattro risposte diverse
  const testi = DOMANDE.map((d) => d[0]);
  if (new Set(testi).size !== testi.length) difetto(R, {}, 'domande', `domande con lo stesso testo: ${testi.filter((t, i) => testi.indexOf(t) !== i).join(' | ')}`);
  for (const d of DOMANDE) if (new Set(d.slice(1)).size !== 4) difetto(R, {}, 'domande', `risposte ripetute: ${d[0]}`);
  const posti = [2, 3, 4, 6, 10, 30], opzioni = combinazioni(quiz);
  for (let i = 0; i < quante; i++){
    // passo primo con il numero delle combinazioni: anche poche partite toccano tutti i valori
    const options = opzioni[(i * 47) % opzioni.length], seats = posti[i % posti.length];
    partitaQuiz(R, { seme: `${base}-quiz-${i}`, seats, options, politica: 'computer', livello: ['facile', 'normale', 'bravo'][i % 3] });
    partitaQuiz(R, { seme: `${base}-quiz-${i}`, seats, options, politica: 'esperto' });
  }
}

// =====================================================================================================================
// NOMI, COSE, CITTÀ
// Regole (Wikipedia it, letta il 18/12/2026; docs/gaming-hub/rinnovo/giochi/nomi-cose-citta.md): lettera a sorte senza
// H J K Q W X Y Z; il primo che finisce fa partire il conto (o ferma tutti, «Stop subito»); 20 punti se è l'unica parola
// valida della categoria; 10 se nessun altro ha la stessa parola; 5 se un altro ha la stessa; 0 errata o vuota.
// Adattamenti dichiarati (non tradizione): vale una parola con l'iniziale giusta e almeno due lettere; uguali senza
// maiuscole, accenti, spazi e segni. Chi non l'ha scritta la può contestare una volta («non vale», o «è la stessa di»): votano gli
// altri che non l'hanno scritta e decide la maggioranza di chi ha votato; con un solo voto, contrario, decide chi l'ha scritta.
// ARBITRO: parole, voti, unioni e punteggio tenuti da capo, dalle mosse e non dallo stato del motore.
// =====================================================================================================================
const VOCI = ['oro', 'mare', 'pane', 'rosa', 'luna', 'sole'];
const ACCENTO = { A: 'À', E: 'È', I: 'Ì', O: 'Ò', U: 'Ù' };
const chiaveArbitro = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
/** Una parola che un esperto scriverebbe per la lettera e la categoria: dal mazzetto comune (così le stesse parole
 *  capitano a più giocatori), a volte con maiuscole, accenti o spazi diversi, a volte sbagliata o vuota. */
function parolaPer(r, lettera, c){
  const x = r.next();
  const radice = `${lettera}${VOCI[(c + r.int(2)) % VOCI.length]}`;
  if (x < 0.08) return '';
  if (x < 0.14) return `${scegli(r, LETTERE.filter((l) => l !== lettera))}${VOCI[c % VOCI.length]}`;      // iniziale sbagliata
  if (x < 0.22) return radice.toUpperCase();
  if (x < 0.25) return lettera;                                                                          // una lettera sola non vale
  if (x < 0.28) return ` ${radice.slice(0, 2)} ${radice.slice(2)}!`;                                     // spazi e segni
  if (x < 0.32) return `${ACCENTO[lettera] || lettera}${radice.slice(1)}`;                              // accento sull'iniziale
  if (x < 0.42) return `${radice.slice(0, -1)}${'aeio'[r.int(4)]}`;                                       // quasi uguale: singolare e plurale
  if (x < 0.44) return lettera === 'C' ? 'constructor' : lettera === 'P' ? '__proto__' : radice;        // chiavi pericolose
  return radice;
}


/** Il quaderno dell'arbitro: parole della manche, parole tolte, parole unite, totali. */
function quadernoNcc(n, cats){
  const Q = { parole: null, tolte: null, unite: null, decise: null, tot: Array(n).fill(0) };
  Q.nuova = () => { Q.parole = Array.from({ length: n }, () => cats.map(() => '')); Q.tolte = new Set(); Q.unite = new Map(); Q.decise = new Set(); };
  Q.chiave = (c, seat) => { let k = chiaveArbitro(Q.parole[seat][c]); while (Q.unite.has(`${c}/${k}`)) k = Q.unite.get(`${c}/${k}`); return k; };
  Q.scrive = (seat, parole) => { Q.parole[seat] = parole.map((x) => x.trim().replace(/\s+/g, ' ')); };
  Q.conta = (lettera) => {
    const punti = Array(n).fill(0);
    cats.forEach((_, c) => {
      const val = Q.parole.map((p, seat) => { const k = chiaveArbitro(p[c]); if (k[0] !== lettera.toLowerCase() || k.replace(/[^a-z]/g, '').length < 2) return null; const u = Q.chiave(c, seat); return Q.tolte.has(`${c}/${u}`) ? null : u; });
      const buone = val.filter((x) => x != null).length;
      val.forEach((k, seat) => { if (k != null) punti[seat] += buone === 1 ? 20 : val.filter((x) => x === k).length > 1 ? 5 : 10; });
    });
    return punti;
  };
  Q.nuova();
  return Q;
}

function partitaNcc(R, { seme, seats, options, politica }){
  const ctx = { seme, seats, options, politica };
  const m = createMatch(ncc, { seats, options, seed: semeDa(seme) });
  const r = createRng(semeDa(`${seme}/esperto`)), esperto = politica === 'esperto';
  const cats = m.view(null).categorie, Q = quadernoNcc(seats, cats), lettereViste = [];
  const tutti = Array.from({ length: seats }, (_, i) => i);
  let passi = 0;
  while (!m.status().over){
    if (++passi > 5000){ difetto(R, ctx, 'infinita', 'più di 5000 passi'); break; }
    if (!qualcunoMuove(R, ctx, m)) break;
    const v = m.view(null), storia = v.storia.length;
    if (v.phase === 'lettera'){
      if (v.lettera != null) difetto(R, ctx, 'segreto', 'la lettera si vede prima che esca');
      if (esperto) furbo(R, ctx, m, r.int(seats), { type: 'scrivi', parole: cats.map(() => 'casa') }, 'scrive prima della lettera');
      if (!gioca(R, ctx, m, 0, { type: 'tempo' })) return;
      lettereViste.push(m.view(null).lettera);
      continue;
    }
    if (v.phase === 'scrivi'){
      const lettera = v.lettera;
      const mie = tutti.map(() => cats.map((_, c) => (politica === 'caso' && r.next() < 0.3 ? '' : parolaPer(r, lettera, c))));
      const scrive = (seat, type, parole) => { if (gioca(R, ctx, m, seat, { type, parole })) Q.scrive(seat, parole); };
      if (esperto){
        furbo(R, ctx, m, 0, { type: 'finito', parole: cats.map(() => '') }, 'finito con la griglia vuota');
        furbo(R, ctx, m, 0, { type: 'finito', parole: cats.map((_, c) => (c ? `${lettera}x` : `${LETTERE.find((l) => l !== lettera)}x`)) }, 'finito con un’iniziale sbagliata');
        furbo(R, ctx, m, 0, { type: 'scrivi', parole: cats.map(() => 'x'.repeat(NCC_MAX + 1)) }, 'parola troppo lunga');
        furbo(R, ctx, m, 0, { type: 'scrivi', parole: cats.slice(1).map(() => 'x') }, 'una parola in meno');
        furbo(R, ctx, m, 0, { type: 'scrivi', parole: cats.map(() => 'a\nb') }, 'a capo nella parola');
        furbo(R, ctx, m, 0, { type: 'contesta', cat: 0, seat: 1 }, 'contesta prima del confronto');
        furbo(R, ctx, m, 0, { type: 'consegna', parole: cats.map(() => '') }, 'consegna mentre si scrive');
        furbo(R, ctx, m, 0, { type: 'tempo' }, 'fa scadere un tempo che non c’è');
      }
      for (const seat of tutti) scrive(seat, 'scrivi', mie[seat]);
      const buona = (x) => { const k = chiaveArbitro(x); return k[0] === lettera.toLowerCase() && k.replace(/[^a-z]/g, '').length > 1; };
      const pronti = tutti.filter((i) => mie[i].every(buona)), x = r.next();
      let primo = -1;
      if (pronti.length && x < 0.7){ primo = scegli(r, pronti); scrive(primo, 'finito', mie[primo]); caso(R, 'uno ha finito');
        if (esperto){ furbo(R, ctx, m, primo, { type: 'scrivi', parole: mie[primo] }, 'scrive dopo aver finito'); if (!options.conto) furbo(R, ctx, m, (primo + 1) % seats, { type: 'scrivi', parole: mie[primo] }, 'scrive dopo lo stop'); } }
      else if (x < 0.85){ for (const seat of tutti) if (m.view(null).phase === 'scrivi') scrive(seat, 'basta', mie[seat]); caso(R, 'tutti «Non so altro»'); }
      else { gioca(R, ctx, m, 0, { type: 'avanti' }); caso(R, 'manche fermata dal capotavola'); }
      if (m.view(null).phase === 'consegna'){
        const st = m.state(), chiavi = st.parole.flat().map(chiaveArbitro);
        for (const a of tutti) for (const w of st.parole[a]){
          if (w.length < 3 || chiavi.filter((k) => k === chiaveArbitro(w)).length > 1) continue;
          for (const chi of [null, (a + 1) % seats]) if (JSON.stringify(m.view(chi)).includes(JSON.stringify(w))) difetto(R, ctx, 'segreto', `${chi == null ? 'la TV' : `il posto ${chi}`} vede la parola «${w}» del posto ${a} prima del confronto`);
        }
        if ('lettere' in m.view(null)) difetto(R, ctx, 'segreto', 'la vista ha le lettere delle manche future');
        // chi non ha finito scrive ancora durante il conto (o consegna quello che ha); a volte uno è sparito
        for (const seat of tutti) if (m.view(null).phase === 'consegna' && seat !== primo && r.next() < 0.6) scrive(seat, options.conto ? 'scrivi' : 'consegna', options.conto ? mie[seat].map((w, c) => w || parolaPer(r, lettera, c)) : mie[seat]);
        if (m.view(null).phase === 'consegna'){ gioca(R, ctx, m, 0, r.next() < 0.8 ? { type: 'tempo' } : { type: 'avanti' }); caso(R, 'il conto è finito'); }
      }
      if (m.view(null).phase !== 'confronto'){ difetto(R, ctx, 'fase', `dopo la scrittura la fase è ${m.view(null).phase}`); break; }
      continue;
    }
    if (v.phase !== 'confronto'){ difetto(R, ctx, 'fase', `fase inattesa ${v.phase}`); break; }
    const lettera = v.lettera, c = v.cat;
    // una contestazione ogni tanto, tra quelle che il motore offre; l'arbitro controlla che siano giuste e tiene i voti
    const chi = r.int(seats), offerte = m.legal(chi).filter((a) => a.type === 'contesta');
    if (esperto && v.atto === 'contesta'){
      furbo(R, ctx, m, chi, { type: 'contesta', cat: c, seat: chi }, 'contesta la propria parola');
      furbo(R, ctx, m, chi, { type: 'contesta', cat: c + 1, seat: (chi + 1) % seats }, 'contesta un’altra categoria');
      furbo(R, ctx, m, chi, { type: 'contesta', cat: c, seat: seats }, 'contesta un posto che non c’è');
      furbo(R, ctx, m, chi, { type: 'vota', voto: 'togli' }, 'vota senza una contestazione');
    }
    if ((v.atto === 'lettura' || v.atto === 'contesta') && offerte.length && r.next() < 0.35){
      const a = scegli(r, offerte), k = Q.chiave(c, a.seat), con = a.con == null ? null : Q.chiave(c, a.con), autori = tutti.filter((i) => Q.chiave(c, i) === k);
      if (autori.includes(chi)) difetto(R, ctx, 'contesta', `il posto ${chi} contesta la sua parola «${k}»`);
      if (Q.decise.has(`${c}/${k}`)) anomalia(R, ctx, 'parola-contestata-due-volte', `la parola «${k}» era già stata decisa (parole unite dal voto)`);
      if (!gioca(R, ctx, m, chi, a)) return;
      const voti = new Map([[chi, 'togli']]);
      for (const i of tutti){
        if (m.view(null).atto !== 'voto') break;
        if (i === chi || autori.includes(i)){ if (esperto) furbo(R, ctx, m, i, { type: 'vota', voto: 'togli' }, 'vota chi l’ha scritta o ha già votato'); continue; }
        if (r.next() < 0.7){ const voto = r.next() < 0.6 ? 'togli' : 'tieni'; if (gioca(R, ctx, m, i, { type: 'vota', voto })) voti.set(i, voto); }
      }
      if (m.view(null).atto === 'voto') gioca(R, ctx, m, 0, { type: 'tempo' });
      const no = [...voti.values()].filter((x) => x === 'togli').length;
      let via = no * 2 > voti.size;
      if (voti.size === 1){
        if (m.view(null).atto !== 'autore'){ difetto(R, ctx, 'voto', `un solo voto e la fase è ${m.view(null).atto}`); break; }
        via = true;
        for (const i of autori) if (m.view(null).atto === 'autore'){ if (r.next() < 0.75){ const voto = r.next() < 0.7 ? 'togli' : 'tieni'; gioca(R, ctx, m, i, { type: 'vota', voto }); if (voto === 'tieni') via = false; } else via = false; }
        if (m.view(null).atto === 'autore') gioca(R, ctx, m, 0, { type: 'tempo' });
        caso(R, 'decide chi l’ha scritta');
      }
      const esito = m.view(null).caso?.esito;
      if ((esito === 'togli') !== via) difetto(R, ctx, 'voto', `verdetto ${esito}, arbitro ${via ? 'togli' : 'tieni'} (voti ${JSON.stringify([...voti])})`);
      Q.decise.add(`${c}/${k}`);
      if (via && con == null) Q.tolte.add(`${c}/${k}`); else if (via) Q.unite.set(`${c}/${k}`, con);
      caso(R, `${con == null ? 'non vale' : 'è la stessa'}: ${via ? 'accettata' : 'respinta'}`);
      if (esperto && !via) furbo(R, ctx, m, chi, { ...a }, 'contesta due volte la stessa parola');
    }
    // avanti: il tavolo a tempo, o qualcuno con «leggi»
    const adesso = m.view(null), prima = adesso.k;
    if (esperto && prima > 1){ gioca(R, ctx, m, chi, { type: 'leggi', k: prima - 1 }); if (m.view(null).k !== prima) difetto(R, ctx, 'tocco', 'un «leggi» arrivato tardi ha saltato un passo'); }
    if (r.next() < 0.5 ? !gioca(R, ctx, m, 0, { type: 'tempo' }) : !gioca(R, ctx, m, chi, { type: 'leggi', k: prima })) return;
    const dopo = m.view(null).storia;
    if (dopo.length > storia){
      const attesi = Q.conta(lettera);
      if (!uguali(dopo.at(-1).punti, attesi)) difetto(R, ctx, 'punti', `manche ${dopo.length} (${lettera}): motore ${JSON.stringify(dopo.at(-1).punti)}, arbitro ${JSON.stringify(attesi)}; parole ${JSON.stringify(Q.parole)}`);
      attesi.forEach((x, i) => { Q.tot[i] += x; });
      Q.nuova();
    }
  }
  R.partite++; R.politiche[politica] = (R.politiche[politica] || 0) + 1;
  const st = m.status(), max = Math.max(...Q.tot);
  if (!uguali(st.result?.punti, Q.tot)) difetto(R, ctx, 'risultato', `totali motore ${JSON.stringify(st.result?.punti)}, arbitro ${JSON.stringify(Q.tot)}`);
  if (st.result?.manche?.length !== options.manche) difetto(R, ctx, 'manche', `${st.result?.manche?.length} manche invece di ${options.manche}`);
  if (new Set(lettereViste).size !== options.manche || lettereViste.some((l) => !LETTERE.includes(l))) difetto(R, ctx, 'lettere', `lettere ${lettereViste.join('')}`);
  if (!uguali(st.result?.winners, max ? tutti.filter((i) => Q.tot[i] === max) : [])) difetto(R, ctx, 'risultato', `vincitori ${JSON.stringify(st.result?.winners)}, totali ${JSON.stringify(Q.tot)}`);
  if (esperto) furbo(R, ctx, m, 0, { type: 'avanti' }, 'avanti a partita finita');
}

function auditNcc(R, quante, base){
  const opzioni = combinazioni(ncc), posti = [2, 3, 4, 5, 7, 20];
  for (let i = 0; i < quante; i++){
    const options = opzioni[(i * 7) % opzioni.length], seats = posti[i % posti.length];
    for (const politica of ['caso', 'esperto']) partitaNcc(R, { seme: `${base}-ncc-${i}`, seats, options, politica });
  }
}

// =====================================================================================================================
// MIMI
// Regole (giochi-delle-feste.md §6; Wikipedia en «Charades», sezione Rules, dalla testa di games/mimi/rules.js): due
// squadre; uno mima, la sua squadra indovina; un punto a parola; a turno finché hanno mimato tutti; vince chi ha più
// punti. Adattamenti dichiarati: squadre a posti alterni, più parole per turno, «passo» senza limite.
// ARBITRO: chi mima a ogni turno (squadre alterne, in ordine di posto dentro la squadra), punti e parole contati da capo.
// =====================================================================================================================
function partitaMimi(R, { seme, seats, options, politica }){
  const ctx = { seme, seats, options, politica };
  const m = createMatch(mimi, { seats, options, seed: semeDa(seme) });
  const r = createRng(semeDa(`${seme}/esperto`));
  const punti = [0, 0], fatte = Array(seats).fill(0), mimate = Array(seats).fill(0), uscite = [];
  const mazzo = PAROLE.map((p, i) => i).filter((i) => (options.parole === 'piccoli' ? PAROLE[i].livello === 1 : options.parole === 'natale' ? PAROLE[i].categoria === 'natale' : true));
  const turni = turniTotali(seats, options.giri);
  const squadre = [0, 1].map((t) => Array.from({ length: seats }, (_, i) => i).filter((i) => i % 2 === t));
  let turno = 0, passi = 0, ultimaSquadra = null;
  while (!m.status().over){
    if (++passi > 50000){ difetto(R, ctx, 'infinita', 'più di 50000 mosse'); break; }
    if (!qualcunoMuove(R, ctx, m)) break;
    const v = m.view(null);
    // chi mima, secondo l'arbitro: squadra turno % 2, dentro la squadra a giro
    const atteso = squadre[turno % 2][Math.floor(turno / 2) % squadre[turno % 2].length];
    if (v.mimo !== atteso){ difetto(R, ctx, 'mimo', `turno ${turno + 1}: mima ${v.mimo}, l'arbitro dice ${atteso}`); break; }
    if (ultimaSquadra === turno % 2) difetto(R, ctx, 'squadre', 'la stessa squadra mima due volte di fila');
    ultimaSquadra = turno % 2;
    if (v.phase !== 'pronti'){ difetto(R, ctx, 'fase', `inizio turno in fase ${v.phase}`); break; }
    const mimo = v.mimo;
    if (politica === 'esperto'){
      const altro = (mimo + 1) % seats;
      furbo(R, ctx, m, altro, { type: 'via' }, 'via da chi non mima');
      furbo(R, ctx, m, mimo, { type: 'indovinata', parola: 0 }, 'indovinata prima del via');
      furbo(R, ctx, m, mimo, { type: 'tempo' }, 'tempo prima del via');
    }
    // a volte il telefono del mimo è sparito e il capotavola salta il turno
    if (r.next() < 0.05){ caso(R, 'turno saltato prima del via'); gioca(R, ctx, m, 0, { type: 'avanti' }); turno++; mimate[mimo]++; continue; }
    gioca(R, ctx, m, mimo, { type: 'via' });
    mimate[mimo]++;
    // il turno: parole indovinate e passate; a volte un turno lunghissimo che finisce il mazzo
    const quante = r.next() < 0.02 ? mazzo.length + 20 : r.int(12);
    let precedente = null;
    for (let k = 0; k < quante; k++){
      const vm = m.view(mimo);
      const parola = m.legal(mimo).find((a) => a.type === 'indovinata').parola;
      if (PAROLE[parola].testo !== vm.parola?.testo) difetto(R, ctx, 'parola', 'la parola della mossa non è quella che vede il mimo');
      if (!mazzo.includes(parola)) difetto(R, ctx, 'parola', `parola fuori dalla scelta ${options.parole}`);
      if (uscite.includes(parola) && uscite.length < mazzo.length) difetto(R, ctx, 'parola', 'una parola è uscita due volte prima di finire il mazzo');
      if (uscite.length >= mazzo.length) caso(R, 'mazzo finito e ricominciato');
      uscite.push(parola);
      // la parola sta solo nella vista del mimo: né la TV, né un compagno, né un avversario
      const testo = JSON.stringify(PAROLE[parola].testo), gia = [...m.view(null).indovinate, ...(m.view(null).ultimo?.parole || [])];
      for (const chi of [null, (mimo + 1) % seats, (mimo + 2) % seats]){
        const vista = m.view(chi);
        if (vista.parola || (JSON.stringify(vista).includes(testo) && !gia.includes(PAROLE[parola].testo))) difetto(R, ctx, 'segreto', `${chi == null ? 'la TV' : `il posto ${chi}`} vede la parola da mimare`);
      }
      if (politica === 'esperto' && precedente != null) furbo(R, ctx, m, mimo, { type: 'indovinata', parola: precedente }, 'tocco in ritardo sulla parola di prima');
      if (politica === 'esperto') furbo(R, ctx, m, (mimo + 1) % seats, { type: 'indovinata', parola }, 'indovinata dall’altra squadra');
      if (r.next() < 0.7){ gioca(R, ctx, m, mimo, { type: 'indovinata', parola }); punti[mimo % 2]++; fatte[mimo]++; }
      else { gioca(R, ctx, m, mimo, { type: 'passo', parola }); caso(R, 'passo'); }
      precedente = parola;
    }
    // il tempo scade (la parola in mano non vale e non torna), oppure il capotavola chiude il turno
    const inMano = m.legal(mimo).find((a) => a.type === 'indovinata')?.parola;
    if (inMano != null) uscite.push(inMano);
    if (r.next() < 0.1){ caso(R, 'turno chiuso dal capotavola'); gioca(R, ctx, m, 0, { type: 'avanti' }); }
    else gioca(R, ctx, m, mimo, { type: 'tempo' });
    if (politica === 'esperto' && inMano != null && !m.status().over) furbo(R, ctx, m, mimo, { type: 'indovinata', parola: inMano }, 'indovinata dopo il tempo');
    if (m.view(null).phase === 'furto'){
      const si = r.next() < 0.5; caso(R, si ? 'parola rubata' : 'parola salvata');
      gioca(R, ctx, m, mimo, { type: si ? 'rubata' : 'salva', parola: inMano }); if (si) punti[1 - mimo % 2]++;
    }
    turno++;
    if (!uguali(m.view(null).punti, punti)) { difetto(R, ctx, 'punti', `motore ${JSON.stringify(m.view(null).punti)}, arbitro ${JSON.stringify(punti)}`); break; }
  }
  R.partite++; R.politiche[politica] = (R.politiche[politica] || 0) + 1;
  const st = m.status();
  if (turno !== turni) difetto(R, ctx, 'turni', `${turno} turni invece di ${turni}`);
  if (!uguali(st.result?.points, punti) || !uguali(st.result?.fatte, fatte)) difetto(R, ctx, 'risultato', `motore ${JSON.stringify(st.result)}, arbitro ${JSON.stringify({ punti, fatte })}`);
  const atteso = punti[0] === punti[1] ? [] : [punti[0] > punti[1] ? 0 : 1];
  if (!uguali(st.result?.winners, atteso) || st.result?.draw !== (punti[0] === punti[1])) difetto(R, ctx, 'risultato', 'vincitore sbagliato');
  // ognuno ha mimato almeno una volta per giro; nelle squadre pari ognuno lo stesso numero di volte
  if (mimate.some((x) => x < options.giri)) difetto(R, ctx, 'giri', `qualcuno ha mimato meno di ${options.giri} volte: ${JSON.stringify(mimate)}`);
  if (seats % 2 === 0 && mimate.some((x) => x !== options.giri)) difetto(R, ctx, 'giri', `squadre pari ma turni diversi: ${JSON.stringify(mimate)}`);
  if (seats % 2 === 1) caso(R, 'squadre dispari');
  if (punti[0] === punti[1]) caso(R, 'pari');
}

function auditMimi(R, quante, base){
  const opzioni = combinazioni(mimi).filter((o) => o.modo !== 'soli');   // ognuno per sé: test/games/mimi.test.mjs
  const posti = [4, 5, 6, 7, 9, 12, 20];
  for (let i = 0; i < quante; i++){
    const options = opzioni[i % opzioni.length], seats = posti[i % posti.length];
    for (const politica of ['caso', 'esperto']) partitaMimi(R, { seme: `${base}-mimi-${i}`, seats, options, politica });
  }
}

/** La variante «No» contata su tante partite, per tavoli piccoli e grandi. */
export function contaVariante(n){
  const out = [];
  for (const [seats, cartelle] of [[2, 1], [3, 1], [4, 2], [10, 2]]){
    let insieme = 0, senza = 0, pronte = 0; const esempi = [];
    for (let i = 0; i < n; i++){
      const seme = `variante-${seats}-${cartelle}-${i}`;
      const m = createMatch(tombola, { seats, seed: semeDa(seme), options: { cartelle, stessaRiga: false, tombolino: false } });
      while (!m.status().over) m.act(0, { type: 'estrai' });
      const st = m.state(), p = st.prizes, t = p.find((x) => x.prize === 'tombola'), c = p.find((x) => x.prize === 'cinquina');
      if (!c){ senza++; if (esempi.length < 3) esempi.push(seme); } else if (c.draw === t.draw) insieme++;
      // un premio preso con lo stesso numero di quello prima: la riga aveva già i suoi numeri
      const pronta = p.some((q, k) => k && q.prize in NEED && q.draw === p[k - 1].draw);
      if (pronta) pronte++;
    }
    out.push({ seats, cartelle, partite: n, insieme, senza, esempi, pronte });
  }
  return out;
}

// =====================================================================================================================
const AUDIT = { tombola: auditTombola, oca: auditOca, solitario: auditSolitario, quiz: auditQuiz, 'nomi-cose-citta': auditNcc, mimi: auditMimi };

export function audit({ giochi = Object.keys(AUDIT), partite = 300, base = 'audit' } = {}){
  const out = [];
  for (const g of giochi){
    const R = registro(g);
    const t0 = Date.now();
    try { AUDIT[g](R, partite, base); }
    catch (e){ difetto(R, {}, 'errore', e?.stack?.split('\n').slice(0, 4).join(' | ') || String(e)); }
    R.ms = Date.now() - t0;
    if (R.extra.tiri){ const t = R.extra.tiri.sort((a, b) => a - b); R.extra.tiri = { media: Math.round(t.reduce((a, b) => a + b, 0) / t.length), mediana: t[t.length >> 1], max: t.at(-1) }; }
    out.push(R);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}` && arg('variante')){
  for (const x of contaVariante(Number(arg('variante')))) console.log(`${x.seats} giocatori, ${x.cartelle} ${x.cartelle === 1 ? 'cartella' : 'cartelle'}: ${x.partite} partite · cinquina e tombola con lo stesso numero ${x.insieme} · cinquina senza nessuno ${x.senza}${x.esempi.length ? ` (semi: ${x.esempi.join(', ')})` : ''} · partite con una riga già pronta, che prende subito il premio ${x.pronte}`);
  process.exit(0);
}
if (import.meta.url === `file://${process.argv[1]}`){
  const giochi = arg('giochi') ? String(arg('giochi')).split(',') : Object.keys(AUDIT);
  for (const g of giochi) if (!AUDIT[g]){ console.error(`gioco sconosciuto: ${g}`); process.exit(2); }
  const ris = audit({ giochi, partite: Number(arg('partite', 300)), base: String(arg('seme', 'audit')) });
  let male = 0;
  for (const R of ris){
    male += R.difetti.length;
    console.log(`\n== ${R.gioco}: ${R.partite} partite (${Object.entries(R.politiche).map(([k, v]) => `${k} ${v}`).join(', ')}), ${R.mosse} mosse, ${R.rifiutateGiuste} mosse vietate rifiutate, ${(R.ms / 1000).toFixed(1)} s`);
    console.log(`   difetti: ${R.difetti.length}`);
    const perTipo = {};
    for (const d of R.difetti) (perTipo[d.tipo] ||= []).push(d);
    for (const [t, ds] of Object.entries(perTipo)) console.log(`   - ${t} × ${ds.length}: ${JSON.stringify(ds[0]).slice(0, 600)}`);
    for (const [t, a] of Object.entries(R.anomalie)) console.log(`   anomalia ${t} × ${a.volte}: ${JSON.stringify(a.esempi[0]).slice(0, 600)}`);
    console.log(`   casi visti: ${Object.entries(R.casi).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
    if (Object.keys(R.extra).length) console.log(`   altro: ${JSON.stringify(R.extra)}`);
  }
  if (arg('json')) writeFileSync(String(arg('json')), JSON.stringify(ris, null, 1));
  process.exit(male ? 1 : 0);
}
