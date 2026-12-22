// QA · audit delle regole in partita: Scala 40, Ramino, Asino, Cucù, Trentuno. Rapporto: docs/qa/audit-giochi/pesca-e-scarto.md.
// Gioca molte partite intere direttamente sul motore (packages/engine/src/match.js), senza browser e senza tavolo, con
// giocatori diversi: il computer del gioco (bot.js) e giocatori «da campione» scritti qui, che giocano come un esperto
// e cercano apposta i casi limite (prendere sempre lo scarto, tenere le carte per chiudere in mano, bussare subito,
// mai bussare, scambiare sempre…). A ogni mossa controlla, con conti suoi e non con le funzioni del motore:
//   carte        le carte in gioco sono sempre quelle del mazzo, nessuna sparisce e nessuna si duplica
//   gioco        ogni gioco in tavola è valido (scala in fila dello stesso seme, tris di semi diversi, un jolly al più)
//   regola       una regola delle fonti violata (scarto che si attacca, chiusura al primo giro, carta del pozzo
//                riscartata, apertura sotto la soglia, bussata al primo giro, 31 non dichiarato…)
//   punti        i punti o le vite a fine mano, ricalcolati qui dalle regole delle fonti, sono diversi da quelli del motore
//   fine-mano    la mano finisce per una causa che le fonti (o una decisione scritta dell'utente) non prevedono
//   ferma        la partita non è finita e nessuno ha una mossa valida
//   infinita     la partita non finisce entro il tetto di mosse
//   rifiutata    una mossa presa dall'elenco delle mosse valide viene rifiutata
//   errore       il motore lancia un errore
// Conta anche, senza farne un errore, le cause di fine mano (chiusura, tallone finito, «mano ferma», 31, bussata…) e
// le mosse del computer che un esperto non farebbe (non chiude quando può, regala la chiusura al vicino, nel Cucù cambia
// la carta quando sa già di essere salvo).
// Per la «mano ferma» della Scala 40 e del Ramino (decisione dell'utente del 10/12/2026) rigioca la stessa mano senza
// quella regola e guarda se qualcuno avrebbe chiuso.
//
// Uso:  node tools/qa/audit-giochi/pesca-e-scarto.mjs [--partite 40] [--giochi scala-40,ramino] [--seme a]
//                                                      [--json file] [--rifai gioco:configurazione:seme]
// Esce con 1 se trova anomalie (non conta le cause di fine mano e le mosse del computer, che sono solo misure).
import { writeFileSync } from 'node:fs';
import { createMatch } from '../../../packages/engine/src/match.js';
import { createRng } from '../../../packages/engine/src/rng.js';
import scala40, { findOpening, closeInHandPlan, meldsFrom } from '../../../games/scala-40/rules.js';
import { chooseMove as botScala40 } from '../../../games/scala-40/bot.js';
import ramino, { cercaApertura } from '../../../games/ramino/rules.js';
import { chooseMove as botRamino } from '../../../games/ramino/bot.js';
import asino from '../../../games/asino/rules.js';
import { chooseMove as botAsino } from '../../../games/asino/bot.js';
import cucu from '../../../games/cucu/rules.js';
import { chooseMove as botCucu } from '../../../games/cucu/bot.js';
import trentuno from '../../../games/trentuno/rules.js';
import { chooseMove as botTrentuno } from '../../../games/trentuno/bot.js';

const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Un seme di 32 cifre esadecimali da un testo qualunque (FNV-1a ripetuto). */
export function semeDa(testo){
  let h = 0x811c9dc5; const out = [];
  for (let k = 0; k < 4; k++){ for (const ch of `${testo}/${k}`) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0; out.push(h.toString(16).padStart(8, '0')); }
  return out.join('');
}

// ===================================================================================================================
// Carte francesi (Scala 40, Ramino): conti indipendenti dal motore
// ===================================================================================================================
const isJ = (id) => id[0] === 'J';
const fac = (id) => id.split('#')[0];
const semeF = (id) => fac(id)[0];
const valF = (id) => Number(fac(id).slice(1));
const asSeme = (as) => as[0];
const asVal = (as) => Number(as.slice(1));
const SEMI_F = ['H', 'Q', 'F', 'P'];
/** Punti di una carta rimasta in mano (FISCA art. 7; Ramino, Brombal/Agimeg): jolly 25, asso 11, figure 10. */
const puntiManoF = (id) => (isJ(id) ? 25 : valF(id) === 1 ? 11 : valF(id) >= 11 ? 10 : valF(id));
const costoF = (ids) => ids.reduce((t, c) => t + puntiManoF(c), 0);
/** Valore di una posizione in un gioco (FISCA art. 4): asso basso 1, alto 11 o nel tris 11, figure 10. */
const puntoPos = (kind, v) => (v === 1 ? (kind === 'tris' ? 11 : 1) : v === 14 ? 11 : v >= 11 ? 10 : v);
const mazzoFrancese = (jolly = 4) => {
  const out = [];
  for (let k = 1; k <= 2; k++) for (const s of SEMI_F) for (let r = 1; r <= 13; r++) out.push(`${s}${r}#${k}`);
  for (let j = 1; j <= jolly; j++) out.push(`J${j}`);
  return out;
};

/** null se il gioco è valido, altrimenti il motivo. */
export function giocoValido(m){
  const c = m.cards, n = c.length;
  if (!Array.isArray(c) || !n) return 'gioco vuoto';
  if (c.filter((x) => isJ(x.id)).length > 1) return 'più di un jolly';
  for (const x of c){
    if (isJ(x.id)) continue;
    const v = asVal(x.as), dove = v === 14 ? `${asSeme(x.as)}1` : x.as;
    if (fac(x.id) !== dove) return `la carta ${x.id} sta al posto di ${x.as}`;
  }
  if (m.kind === 'tris'){
    if (n < 3 || n > 4) return `tris di ${n} carte`;
    if (!c.every((x) => asVal(x.as) === m.rank)) return 'valori diversi nel tris';
    if (new Set(c.map((x) => asSeme(x.as))).size !== n) return 'seme ripetuto nel tris';
    return null;
  }
  if (m.kind === 'scala'){
    if (n < 3 || n > 14) return `scala di ${n} carte`;
    if (!c.every((x) => asSeme(x.as) === m.suit)) return 'semi diversi nella scala';
    for (let i = 1; i < n; i++) if (asVal(c[i].as) !== asVal(c[i - 1].as) + 1) return 'scala non in fila';
    if (asVal(c[0].as) < 1 || asVal(c[n - 1].as) > 14) return 'scala fuori dai limiti';
    if (c.filter((x) => !isJ(x.id) && valF(x.id) === 1).length > 1) return 'due assi veri nella scala';
    return null;
  }
  return 'gioco di tipo sconosciuto';
}

/** La carta id si attacca al gioco m? (prova ogni posto e controlla il gioco che ne viene) */
export function siAttaccaF(m, id){
  const prove = [];
  if (m.kind === 'tris'){
    if (isJ(id)){ for (const s of SEMI_F.filter((x) => !m.cards.some((c) => asSeme(c.as) === x))) prove.push([...m.cards, { id, as: `${s}${m.rank}` }]); }
    else prove.push([...m.cards, { id, as: fac(id) }]);
  } else {
    const lo = asVal(m.cards[0].as), hi = asVal(m.cards[m.cards.length - 1].as);
    for (const v of [lo - 1, hi + 1]){
      if (v < 1 || v > 14) continue;
      const as = `${m.suit}${v}`;
      if (!isJ(id) && fac(id) !== (v === 14 ? `${m.suit}1` : as)) continue;
      prove.push(v < lo ? [{ id, as }, ...m.cards] : [...m.cards, { id, as }]);
    }
  }
  return prove.some((cards) => !giocoValido({ ...m, cards }));
}

/** Punti di un gioco per l'apertura (Scala 40, FISCA art. 4: il jolly vale la carta che sostituisce). */
const puntiGiocoScala40 = (m) => m.cards.reduce((t, c) => t + puntoPos(m.kind, asVal(c.as)), 0);
/** Punti per l'apertura a 50 del Ramino (Wikipedia): il jolly 25, il resto come sopra. */
const puntoRamino = (kind, id, as) => (isJ(id) ? 25 : puntoPos(kind, asVal(as)));

/** Tutte le carte tenute dallo stato (mani, tallone, pozzo, giochi in tavola). */
const carteFrancesi = (s) => [...s.hands.flat(), ...s.tallone, ...s.pozzo, ...s.melds.flatMap((m) => m.cards.map((c) => c.id))];

// ---------- giocatori per Scala 40 e Ramino ----------
/** Carte che potrebbero servire a chiudere (un sovrainsieme: serve solo a non cercare quando è inutile). */
function forseUtili(pool, melds){
  const inGiochi = new Set(meldsFrom(pool).flatMap((m) => m.cards.map((c) => fac(c.id))));
  let n = 0;
  for (const id of pool){
    if (isJ(id) || inGiochi.has(fac(id))){ n++; continue; }
    const ok = melds.some((m) => {
      if (m.cards.some((c) => isJ(c.id) && (asVal(c.as) === 14 ? `${asSeme(c.as)}1` : c.as) === fac(id))) return true;
      if (m.kind === 'tris') return m.rank === valF(id) && m.cards.length < 4 && !m.cards.some((c) => asSeme(c.as) === semeF(id));
      if (m.suit !== semeF(id)) return false;
      const lo = asVal(m.cards[0].as), hi = asVal(m.cards[m.cards.length - 1].as), v = valF(id), d = pool.length;
      return (v < lo && lo - v <= d) || (v > hi && v - hi <= d) || (v === 1 && 14 - hi <= d);
    });
    if (ok) n++;
  }
  return n;
}

/**
 * Cerca una sequenza di mosse che porta seat a chiudere in questo turno (calare, attaccare, sostituire, preparare e
 * aprire, poi scartare l'ultima carta o restare senza carte). → [mosse] o null. Ricerca limitata (budget).
 */
export function cercaChiusura(rules, s, seat, { budget = 250, profondita = 12 } = {}){
  let nodi = 0;
  const visita = (st, d) => {
    if (++nodi > budget) return null;
    const legal = rules.legal(st, seat);
    if (st.hands[seat].length === 1){ const sc = legal.find((a) => a.type === 'scarta'); if (sc) return [sc]; }
    if (d >= profondita) return null;
    for (const a of legal){
      if (a.type === 'scarta' || a.type === 'togli' || a.type === 'pesca' || a.type === 'avanti') continue;
      let s2; try { s2 = rules.apply(st, seat, a); } catch { continue; }
      if (s2.phase !== 'gioca') { if (s2.summary?.closer === seat) return [a]; continue; }
      const r = visita(s2, d + 1);
      if (r) return [a, ...r];
      if (nodi > budget) return null;
    }
    return null;
  };
  return visita(s, 0);
}
const poolDi = (s, seat) => {
  // le carte libere: la mano meno quelle preparate (Scala 40: giochi; Ramino: giochi, attacchi e scambi)
  const pool = s.hands[seat].slice();
  const via = (id) => { const i = pool.indexOf(id); if (i >= 0) pool.splice(i, 1); };
  for (const e of s.stage || []){
    if (e.tipo === 'attacco') via(e.card);
    else if (e.tipo === 'cambio'){ via(e.card); if (e.altra) via(e.altra); pool.push(e.jolly); }
    else for (const c of e.cards) via(c.id);
  }
  return pool;
};
function chiusuraPossibile(rules, s, seat, maxPool = 6, budget = 250){
  const pool = poolDi(s, seat);
  if (pool.length > maxPool) return null;
  if (forseUtili(pool, s.melds) < pool.length - 1) return null;
  return cercaChiusura(rules, s, seat, { budget });
}

/** Quanto serve una carta alla mano: compagne dello stesso valore o vicine nello stesso seme. */
function utilita(id, hand){
  if (isJ(id)) return 100;
  let u = 0;
  for (const o of hand){
    if (o === id || isJ(o) || fac(o) === fac(id)) continue;
    if (valF(o) === valF(id)) u += 2;
    else if (semeF(o) === semeF(id)){
      const d = Math.abs(valF(o) - valF(id));
      const dA = valF(id) === 1 || valF(o) === 1 ? Math.min(d, 14 - Math.max(valF(o), valF(id))) : d;
      if (dA === 1) u += 2; else if (dA === 2) u += 1;
    }
  }
  return u;
}
/** Lo scarto da esperto: la carta che costa di più e serve meno; mai il jolly; mai, se si può, una carta che si attacca
 *  (il vicino la prenderebbe dal pozzo per attaccarla). */
function scartoEsperto(legal, s, seat){
  const list = legal.filter((a) => a.type === 'scarta');
  if (!list.length) return null;
  const hand = poolDi(s, seat);
  const voto = (c) => puntiManoF(c) - 6 * utilita(c, hand) - (isJ(c) ? 1000 : 0) - (s.melds.some((m) => siAttaccaF(m, c)) ? 60 : 0);
  return list.reduce((b, a) => (voto(a.card) > voto(b.card) ? a : b), list[0]);
}
const chiaveFacce = (ids) => ids.map((id) => (isJ(id) ? 'J' : fac(id))).sort().join(',');
function mossaDelPiano(legal, passo){
  if (passo.type === 'attacca') return legal.find((a) => a.type === 'attacca' && a.meld === passo.meld && a.as === passo.as && (isJ(a.card) ? 'J' : fac(a.card)) === (isJ(passo.card) ? 'J' : fac(passo.card))) || null;
  const k = chiaveFacce(passo.cards);
  return legal.find((a) => (a.type === 'prepara' || a.type === 'cala') && chiaveFacce(a.cards) === k && a.jolly === passo.jolly) || null;
}
const comeMossa = (m) => ({ type: 'prepara', cards: m.cards.map((c) => c.id), jolly: m.cards.find((c) => isJ(c.id))?.as || null });

/**
 * Giocatore «da campione» per Scala 40 e Ramino. stile:
 *  campione   prende lo scarto quando gli serve, apre appena può, cala e attacca tutto quello che toglie punti dalla mano,
 *             chiude appena può (cerca la chiusura fino in fondo), scarta la carta che costa di più e non regala attacchi;
 *  pozzo      come il campione, ma prende SEMPRE lo scarto quando la regola lo lascia fare;
 *  trattiene  non cala e non attacca niente finché non può chiudere tutto in un turno (chiusura in mano): fa finire il
 *             tallone, rimescolare il pozzo e arrivare alla «mano ferma».
 */
function campioneFrancese(stile){
  return function scegli({ rules, gioco, s, seat, legal }){
    if (legal.length === 1) return legal[0];
    const avanti = legal.find((a) => a.type === 'avanti'); if (avanti) return avanti;
    const pesche = legal.filter((a) => a.type === 'pesca');
    const scala = gioco === 'scala-40';
    if (pesche.length){
      const pozzo = pesche.find((a) => a.da === 'pozzo'), tallone = pesche.find((a) => a.da === 'tallone');
      if (pozzo && stile === 'pozzo') return pozzo;
      if (pozzo && stile === 'trattiene'){
        const s2 = rules.apply(s, seat, pozzo);
        if (chiusuraPossibile(rules, s2, seat, 9, 600)) return pozzo;
        return tallone || pozzo;
      }
      if (pozzo){
        if (scala || s.options.apertura > 0) return pozzo;              // si prende solo se si usa subito: conviene sempre
        // serve solo se il gioco si può calare lasciando la carta da scartare (altrimenti ci si passa lo scarto per sempre)
        const top = s.pozzo[s.pozzo.length - 1], hand = s.hands[seat], keep = rules.view(s, seat).minKeep ?? 1;
        const fa = meldsFrom([...hand, top], top).some((m) => m.cards.some((c) => c.id === top) && hand.length + 1 - m.cards.length >= keep);
        if (isJ(top) || fa || s.melds.some((m) => siAttaccaF(m, top))) return pozzo;
      }
      return tallone || pozzo;
    }
    // chiudere, se si può
    const ch = chiusuraPossibile(rules, s, seat, stile === 'trattiene' ? 9 : 7, stile === 'trattiene' ? 600 : 300);
    if (ch) return ch[0];
    const pool = poolDi(s, seat);
    const aperto = s.opened[seat];
    const conApertura = scala || s.options.apertura > 0;
    if (stile === 'trattiene'){
      // chiusura in mano: giochi con tutte le carte tranne lo scarto (Scala 40: che valgano almeno 40, FISCA art. 9b;
      // Ramino con l'apertura a 50: almeno 50)
      const apri = legal.find((a) => a.type === 'apri'); if (apri && pool.length <= 1) return apri;
      if (!s.must && (!aperto || pool.length > 9)){
        const piano = closeInHandPlan(pool);
        let ok = !!piano?.length;
        if (ok && scala && !aperto) ok = piano.reduce((t, m) => t + puntiGiocoScala40(m), 0) + (s.stage || []).reduce((t, m) => t + puntiGiocoScala40(m), 0) >= 40 || !!s.options.inManoSotto40;
        if (ok && !scala && conApertura && !aperto) ok = piano.reduce((t, m) => t + m.cards.reduce((x, c) => x + puntoRamino(m.kind, c.id, c.as), 0), 0) + (rules.view(s, seat).stagePoints || 0) >= s.options.apertura;
        if (ok){ const mv = mossaDel(legal, comeMossa(piano[0])); if (mv) return mv; }
      }
      if (s.must) return legal.find((a) => a.type !== 'scarta' && a.type !== 'togli') || legal[0];
      return scartoEsperto(legal, s, seat) || legal.find((a) => a.type === 'togli') || legal[0];
    }
    if (conApertura && !aperto){
      const apri = legal.find((a) => a.type === 'apri'); if (apri) return apri;
      let piano = null;
      if (scala){
        const fatti = (s.stage || []).filter((m) => !(s.options.aperturaSenzaJolly && m.cards.some((c) => isJ(c.id)))).reduce((t, m) => t + puntiGiocoScala40(m), 0);
        const must = s.must && pool.includes(s.must) ? s.must : null;
        const minKeep = s.turns[seat] >= 1 ? 1 : 2;
        const tutto = s.options.inManoSotto40 && minKeep === 1 && !must ? closeInHandPlan(pool) : null;
        piano = tutto?.length ? tutto.map(comeMossa) : (findOpening(pool, { target: 40 - fatti, must, minKeep, clean: !!s.options.aperturaSenzaJolly, budget: 20000 }) || []).map(comeMossa);
      } else {
        const view = rules.view(s, seat);
        piano = cercaApertura(view.libere, view.melds, { target: s.options.apertura - (view.stagePoints || 0), must: view.must || null, keep: view.minKeep ?? 1, budget: 20000 }) || [];
      }
      const mv = piano.length ? mossaDel(legal, piano[0]) : null;
      if (mv) return mv;
      const sc = scartoEsperto(legal, s, seat);
      if (sc) return sc;
      return legal.find((a) => a.type === 'togli' && a.i === 0) || legal[0];
    }
    // aperto (o Ramino con l'apertura libera): togliere dalla mano più punti possibile
    const urgente = pool.length <= 4 || s.hands.some((h, p) => p !== seat && !(s.out?.[p]) && h.length <= 3);
    const mosse = legal.filter((a) => a.type === 'cala' || a.type === 'attacca' || a.type === 'sostituisci' || a.type === 'prepara');
    let meglio = null, voto = 0;
    const prima = costoF(poolDi(s, seat));
    for (const a of mosse){
      let s2; try { s2 = rules.apply(s, seat, a); } catch { continue; }
      if (s2.phase !== 'gioca') return a;                                   // chiude (Ramino senza scarto)
      let v = prima - costoF(poolDi(s2, seat));
      if (a.type === 'sostituisci') v = 15;
      const usaJolly = (a.cards || [a.card]).some((c) => c && isJ(c)) && !(s.must && isJ(s.must));
      if (usaJolly && !urgente) v -= 20;
      if (v > voto){ voto = v; meglio = a; }
    }
    if (meglio) return meglio;
    if (s.must) return mosse[0] || legal[0];
    return scartoEsperto(legal, s, seat) || legal[0];
  };
}
const mossaDel = (legal, passo) => mossaDelPiano(legal, passo);

/** Mosse a caso fra quelle valide (con un freno: dopo tante mosse nello stesso turno, scarta). */
function aCaso({ legal, rnd, nelTurno }){
  const scarti = legal.filter((a) => a.type === 'scarta' || a.type === 'basta');
  if (scarti.length && (nelTurno > 20 || rnd() < 0.3)) return scarti[Math.floor(rnd() * scarti.length)];
  return legal[Math.floor(rnd() * legal.length)];
}

// ---------- controlli per Scala 40 e Ramino ----------
function controlliFrancesi(gioco){
  const scala = gioco === 'scala-40';
  return {
    nuovaPartita(t, s){ t.punteggi = s.scores.slice(); t.fuori = s.out.slice(); nuovaMano(t, s); },
    mossa(t, prima, dopo, seat, mossa, segna){
      const o = prima.options;
      // 1. carte
      const attese = mazzoFrancese(scala || o.mazzo !== 106 ? 4 : 2);
      const ora = carteFrancesi(dopo);
      if (ora.length !== attese.length || new Set(ora).size !== ora.length || !attese.every((c) => ora.includes(c))){
        const doppie = ora.filter((c, i) => ora.indexOf(c) !== i), perse = attese.filter((c) => !ora.includes(c));
        segna('carte', `dopo ${JSON.stringify(mossa)}: ${ora.length} carte invece di ${attese.length}; doppie ${doppie.join(' ')}; mancano ${perse.join(' ')}`);
      }
      // 2. giochi in tavola
      for (const m of dopo.melds){ const e = giocoValido(m); if (e) segna('gioco', `${m.id}: ${e} (${m.cards.map((c) => `${c.id}=${c.as}`).join(' ')})`); }
      // 3. chi gioca è in gioco
      if ((prima.phase === 'pesca' || prima.phase === 'gioca') && prima.out[seat]) segna('regola', `gioca il posto ${seat}, che è fuori`);
      const tavolaCambiata = !uguali(prima.melds, dopo.melds);
      switch (mossa.type){
        case 'pesca':
          t.turno++; t.nelTurno = 0;
          t.presa = mossa.da === 'pozzo' ? prima.pozzo[prima.pozzo.length - 1] : null;
          t.jollyPresi = [];
          if (scala && mossa.da === 'pozzo' && !t.aperto[seat] && !o.aperturaConScarto) segna('regola', 'prende lo scarto senza aver aperto (FISCA art. 5)');
          break;
        case 'sostituisci':
          if (tavolaCambiata){ const j = dopo.hands[seat].find((c) => isJ(c) && !prima.hands[seat].includes(c)); if (j) t.jollyPresi.push(j); }
          break;
        case 'apri': {
          const punti = scala ? puntiAperturaScala40(prima) : puntiAperturaRamino(prima);
          const resta = dopo.hands[seat].length;
          if (scala){
            const tutto = o.inManoSotto40 && resta === 1 && t.giocati[seat] >= 1;
            if (punti < 40 && !tutto) segna('regola', `apre con ${punti} punti (FISCA art. 4: almeno 40)`);
          } else if (punti < o.apertura) segna('regola', `apre con ${punti} punti (servono ${o.apertura})`);
          t.aperto[seat] = true; t.apertura[seat] ??= t.turno;
          if (t.primaAzione[seat] == null) t.primaAzione[seat] = t.turno;
          break;
        }
        case 'cala': case 'attacca':
          if (tavolaCambiata){
            if (scala && !t.aperto[seat]) segna('regola', `${mossa.type} prima di aprire (FISCA art. 4)`);
            if (t.primaAzione[seat] == null) t.primaAzione[seat] = t.turno;
            if (!scala && !t.aperto[seat]) t.aperto[seat] = true;
          }
          break;
        default: break;
      }
      if (mossa.type === 'sostituisci' && tavolaCambiata){
        if (scala && !t.aperto[seat]) segna('regola', 'sostituisce un jolly prima di aprire (FISCA art. 5.3)');
        if (t.primaAzione[seat] == null) t.primaAzione[seat] = t.turno;
        if (!scala) t.aperto[seat] = true;
      }
      if (mossa.type === 'scarta'){
        const mano = prima.hands[seat];
        if (!mano.includes(mossa.card)) segna('regola', `scarta ${mossa.card}, che non ha`);
        const chiude = dopo.summary && dopo.phase === 'riepilogo' && dopo.summary.closer === seat;
        if (scala){
          // la carta presa dal pozzo e il jolly ripreso vanno usati subito (FISCA art. 5.3 e 5.4)
          if (t.presa && dopo.hands[seat].includes(t.presa) && !chiude) segna('regola', `la carta del pozzo ${t.presa} resta in mano`);
          for (const j of t.jollyPresi) if (dopo.hands[seat].includes(j) || mossa.card === j) segna('regola', `il jolly ripreso ${j} non è stato usato`);
          // non si scarta una carta che si attacca, salvo chiudere; in due chi ha aperto può (FISCA art. 5.4)
          const vivi = prima.out.filter((x) => !x).length;
          const pool = poolDi(prima, seat);
          if (pool.length > 1 && prima.melds.some((m) => siAttaccaF(m, mossa.card)) && !(vivi === 2 && t.aperto[seat])){
            const tutte = pool.every((c) => prima.melds.some((m) => siAttaccaF(m, c)));
            if (!tutte) segna('regola', `scarta ${mossa.card}, che si attacca in tavola (FISCA art. 5.4)`);
            else t.misure.scartoTutteAttaccano = (t.misure.scartoTutteAttaccano || 0) + 1;
          }
          if (chiude && t.giocati[seat] < 1) segna('regola', 'chiude al primo giro (FISCA art. 6.5)');
        } else {
          if (t.presa && mossa.card === t.presa) segna('regola', `riscarta la carta ${t.presa} appena presa dal pozzo`);
          if (chiude && !o.primoGiro && t.giocati[seat] < 1) segna('regola', 'chiude al primo turno con «Ramino in mano al primo giro: No»');
        }
        t.giocati[seat]++;
        // tallone finito: il pozzo meno l'ultimo scarto torna tallone
        if (!prima.tallone.length && dopo.phase !== 'riepilogo'){
          if (dopo.pozzo.length !== 1 || dopo.pozzo[0] !== mossa.card || dopo.tallone.length !== prima.pozzo.length) segna('regola', `rimescolata strana: pozzo ${dopo.pozzo.length}, tallone ${dopo.tallone.length} (prima pozzo ${prima.pozzo.length})`);
          t.rimescolate++; t.fermeDiFila++;
        }
      }
      if (tavolaCambiata) t.fermeDiFila = 0;
      // 4. fine della mano
      if (prima.phase !== 'riepilogo' && dopo.phase === 'riepilogo') fineMano(t, prima, dopo, seat, mossa, segna);
      if (mossa.type === 'avanti'){
        if (prima.final){ if (dopo.phase !== 'over') segna('fine-mano', 'partita finita ma la fase non è «over»'); }
        else nuovaMano(t, dopo);
      }
    },
  };

  function nuovaMano(t, s){
    t.turno = 0; t.presa = null; t.jollyPresi = []; t.rimescolate = 0; t.fermeDiFila = 0;
    t.aperto = Array(s.n).fill(false); t.apertura = Array(s.n).fill(null); t.primaAzione = Array(s.n).fill(null);
    t.giocati = Array(s.n).fill(0); t.misure ||= {};
    const vivi = s.out.flatMap((x, i) => (x ? [] : [i]));
    for (const p of vivi) if (s.hands[p].length !== (scala ? 13 : s.options.carte)) t.segnaFuori?.('regola', `il posto ${p} ha ${s.hands[p].length} carte all'inizio della mano`);
  }

  function puntiAperturaScala40(s){
    const conJolly = s.stage.some((m) => m.cards.some((c) => isJ(c.id)));
    const contati = s.options.aperturaSenzaJolly && conJolly ? s.stage.filter((m) => !m.cards.some((c) => isJ(c.id))) : s.stage;
    return contati.reduce((t, m) => t + puntiGiocoScala40(m), 0);
  }
  function puntiAperturaRamino(s){
    let tot = 0;
    const melds = structuredClone(s.melds);
    for (const e of s.stage){
      if (e.tipo === 'cambio') continue;                                   // lo scambio del jolly non conta (Wikipedia)
      if (e.tipo === 'attacco'){ const m = melds.find((x) => x.id === e.meld); tot += puntoRamino(m.kind, e.card, e.as); continue; }
      tot += e.cards.reduce((x, c) => x + puntoRamino(e.kind, c.id, c.as), 0);
    }
    return tot;
  }

  function fineMano(t, prima, dopo, seat, mossa, segna){
    const sm = dopo.summary, o = prima.options;
    const vivi = prima.out.flatMap((x, i) => (x ? [] : [i]));
    let causa;
    if (sm.closer != null){
      causa = 'chiusura';
      if (dopo.hands[sm.closer].length) segna('fine-mano', `chi chiude ha ancora ${dopo.hands[sm.closer].length} carte`);
      if (sm.closer !== seat) segna('fine-mano', 'chiude un giocatore che non ha mosso');
      if (mossa.type !== 'scarta' && !(gioco === 'ramino' && o.chiusura === 'libera')) segna('regola', `si chiude senza scartare (${mossa.type})`);
    } else if (sm.stallo){
      causa = 'mano-ferma';
      if (!(mossa.type === 'scarta' && !prima.tallone.length && t.fermeDiFila >= 2)) segna('fine-mano', `mano ferma senza due rimescolate di fila (rimescolate di fila: ${t.fermeDiFila}, tallone ${prima.tallone.length})`);
    } else {
      causa = 'tallone-e-pozzo';
      if (!(mossa.type === 'scarta' && !prima.tallone.length && prima.pozzo.length === 0)) segna('fine-mano', `mano finita senza chiusura con tallone ${prima.tallone.length} e pozzo ${prima.pozzo.length}`);
    }
    t.cause[causa] = (t.cause[causa] || 0) + 1;
    t.ultimaCausa = causa;
    // punti ricalcolati
    const closer = sm.closer;
    const pts = Array(prima.n).fill(0);
    if (scala){
      const inMano = closer != null && o.chiusuraInMano && t.apertura[closer] === t.turno;
      for (const p of vivi){
        if (p === closer) continue;
        pts[p] = !t.aperto[p] && (o.nonApertoCento || inMano) ? 100 : costoF(dopo.hands[p]) * (inMano ? 2 : 1);
      }
    } else {
      const inMano = closer != null && t.primaAzione[closer] === t.turno;
      const doppio = inMano && o.inMano === 'doppio';
      for (const p of vivi) if (p !== closer) pts[p] = costoF(dopo.hands[p]) * (doppio ? 2 : 1);
    }
    if (!uguali(pts, sm.points)) segna('punti', `punti della mano: motore ${JSON.stringify(sm.points)}, fonti ${JSON.stringify(pts)} (causa ${causa})`);
    // punteggi, uscite, rientri
    const sc = t.punteggi.map((x, i) => x + pts[i]);
    const unaMano = o.uscita === 'una mano sola';
    const fuori = t.fuori.slice();
    let finale;
    if (unaMano) finale = true;
    else if (!scala && o.fine === 'stop') finale = vivi.some((p) => sc[p] >= o.uscita);
    else {
      let arrivati = vivi.filter((p) => sc[p] >= o.uscita);
      const sotto = vivi.filter((p) => !arrivati.includes(p));
      const rientro = scala ? o.rientro : o.fine === 'rientra';
      if (rientro && arrivati.length && sotto.length >= 2){ const top = Math.max(...sotto.map((p) => sc[p])); for (const p of arrivati) sc[p] = top; arrivati = []; }
      for (const p of arrivati) fuori[p] = true;
      finale = fuori.filter((x) => !x).length <= 1;
    }
    if (!uguali(sc, dopo.scores)) segna('punti', `punteggi: motore ${JSON.stringify(dopo.scores)}, fonti ${JSON.stringify(sc)}`);
    if (!uguali(fuori, dopo.out)) segna('punti', `usciti: motore ${JSON.stringify(dopo.out)}, fonti ${JSON.stringify(fuori)}`);
    if (finale !== !!dopo.final) segna('punti', `fine partita: motore ${dopo.final}, fonti ${finale}`);
    t.punteggi = dopo.scores.slice(); t.fuori = dopo.out.slice();
  }
}

// ===================================================================================================================
// Asino
// ===================================================================================================================
const rankIt = (c) => Number(c.slice(1));
function controlliAsino(){
  return {
    nuovaPartita(t, s){
      t.deck = new Set(); for (const se of ['D', 'C', 'S', 'B']) for (let r = 1; r <= 10; r++) t.deck.add(`${se}${r}`);
      if (!t.deck.has(s.removed)) t.segnaFuori('carte', `carta tolta strana: ${s.removed}`);
      const fissa = s.fissa;
      if (s.options.carta === 'vecia' && (fissa !== 'S8' || rankIt(s.removed) !== 8 || s.removed === 'S8')) t.segnaFuori('regola', `vecia: fissa ${fissa}, tolta ${s.removed}`);
      if (s.options.carta === 'gatto' && (fissa !== 'B3' || rankIt(s.removed) !== 3 || s.removed === 'B3')) t.segnaFuori('regola', `gatto: fissa ${fissa}, tolta ${s.removed}`);
      if (s.options.carta === 'ciuccio' && rankIt(s.removed) !== 9) t.segnaFuori('regola', `ciuccio: tolta ${s.removed}`);
      // chi comincia: chi ha più carte (a pari, il primo dopo il mazziere)
      const most = Math.max(...s.hands.map((h) => h.length));
      if (s.turn != null && s.hands[s.turn].length !== most) t.segnaFuori('regola', `comincia il posto ${s.turn} con ${s.hands[s.turn].length} carte, ma c'è chi ne ha ${most}`);
      controllaStato(t, s, (tipo, d) => t.segnaFuori(tipo, d));
    },
    mossa(t, prima, dopo, seat, mossa, segna){
      if (mossa.type === 'punta'){                                         // il dito sulla carta (22/12/2026): non cambia la partita
        const nudo = ({ dito, tocchi, ...x }) => x;
        if (JSON.stringify(nudo(prima)) !== JSON.stringify(nudo(dopo))) segna('regola', 'il dito sulla carta cambia la partita');
        if (dopo.dito !== mossa.pos) segna('regola', `il dito è sulla ${dopo.dito}, non sulla ${mossa.pos}`);
        return;
      }
      // si pesca dal primo a sinistra che ha carte
      let da = null;
      for (let k = 1; k < prima.n; k++){ const p = (seat - k + prima.n * k) % prima.n; if (prima.hands[p].length){ da = p; break; } }
      if (prima.from !== da) segna('regola', `il posto ${seat} pesca dal ${prima.from}, ma il primo a sinistra con carte è ${da}`);
      if (!prima.hands[seat].length) segna('regola', `gioca il posto ${seat}, che non ha carte`);
      const card = prima.offer[mossa.pos];
      if (!prima.hands[prima.from].includes(card)) segna('carte', `la carta offerta ${card} non è del posto ${prima.from}`);
      if (!dopo.hands[prima.from].length && !dopo.safe.includes(prima.from)) segna('regola', `il posto ${prima.from} è senza carte ma non è salvo`);
      if (!dopo.hands[seat].length && !dopo.safe.includes(seat)) segna('regola', `il posto ${seat} è senza carte ma non è salvo`);
      controllaStato(t, dopo, segna);
      if (dopo.phase !== 'over'){
        // il turno passa a destra, al primo che ha carte
        let atteso = null;
        for (let k = 1; k <= prima.n; k++){ const p = (seat + k) % prima.n; if (dopo.hands[p].length){ atteso = p; break; } }
        if (dopo.turn !== atteso) segna('regola', `dopo il posto ${seat} tocca a ${dopo.turn}, atteso ${atteso}`);
      } else {
        const resto = dopo.hands.flat();
        if (resto.length !== 1) segna('fine-mano', `la partita finisce con ${resto.length} carte in mano`);
        const asinoCarta = resto[0];
        const o = dopo.options;
        if (o.carta === 'vecia' && asinoCarta !== 'S8') segna('fine-mano', `vecia: l'asino è ${asinoCarta}`);
        if (o.carta === 'gatto' && asinoCarta !== 'B3') segna('fine-mano', `gatto: l'asino è ${asinoCarta}`);
        if (o.carta === 'ciuccio' && rankIt(asinoCarta) !== 9) segna('fine-mano', `ciuccio: l'asino è ${asinoCarta}`);
        if (o.carta === 'a caso' && rankIt(asinoCarta) !== rankIt(dopo.removed)) segna('fine-mano', `l'asino ${asinoCarta} non è la gemella della carta tolta ${dopo.removed}`);
        t.cause.asino = (t.cause.asino || 0) + 1;
      }
    },
  };
  function controllaStato(t, s, segna){
    const inMano = s.hands.flat(), coppie = s.pairs.flat(2);
    const tutte = [...inMano, ...coppie, s.removed];
    if (tutte.length !== 40 || new Set(tutte).size !== 40) segna('carte', `${tutte.length} carte, ${new Set(tutte).size} diverse`);
    for (const p of s.pairs.flat()){ if (p.length !== 2 || rankIt(p[0]) !== rankIt(p[1]) || p.includes(s.fissa)) segna('regola', `coppia non valida: ${p.join(' ')}`); }
    for (const [i, h] of s.hands.entries()){
      const valori = h.filter((c) => c !== s.fissa).map(rankIt);
      if (new Set(valori).size !== valori.length) segna('regola', `il posto ${i} tiene una coppia in mano: ${h.join(' ')}`);
    }
  }
}

// ===================================================================================================================
// Cucù
// ===================================================================================================================
function controlliCucu(){
  return {
    nuovaPartita(t, s){ t.scarti = 0; inizioMano(t, s, (tipo, d) => t.segnaFuori(tipo, d)); },
    mossa(t, prima, dopo, seat, mossa, segna){
      const o = prima.options;
      if (mossa.type === 'avanti'){
        if (prima.final){ if (dopo.phase !== 'over') segna('fine-mano', 'partita finita ma la fase non è «over»'); return; }
        t.scarti = 0;
        inizioMano(t, dopo, segna);
        return;
      }
      if (mossa.type === 'gira' || mossa.type === 'giratutte'){
        if (dopo.phase === 'scoperta') controllaConto(t, prima, dopo, segna);
        return;
      }
      // il giro: tocca a chi segue nell'ordine
      if (prima.turn !== seat || prima.order[t.prossimo] !== seat) segna('regola', `gioca il posto ${seat}, atteso ${prima.order[t.prossimo]}`);
      if (prima.lives[seat] <= 0) segna('regola', `gioca il posto ${seat}, che è fuori`);
      t.prossimo++;
      const c = prima.cards.slice();
      const atteso = c.slice();
      const isKing = (x) => rankIt(x) === 10, isHorse = (x) => rankIt(x) === 9;
      if (mossa.type === 'scambio'){
        let i = prima.order.indexOf(seat) + 1, to = prima.order[i];
        while (o.ponte && isHorse(c[to]) && to !== prima.dealer){ i++; to = prima.order[i]; }
        if (o.ponte && isHorse(c[to]) && to === prima.dealer){
          if (prima.stock.length){ atteso[seat] = prima.stock[0]; t.scarti++; }
        } else if (!isKing(c[to])) [atteso[seat], atteso[to]] = [c[to], c[seat]];
      } else if (mossa.type === 'mazzo'){
        if (seat !== prima.dealer) segna('regola', 'cambia con il mazzo chi non è il mazziere');
        const top = prima.stock[0];
        if (!isKing(top)){ atteso[seat] = top; t.scarti++; }
        else if (dopo.cut !== top) segna('regola', `il re ${top} pescato dal mazziere non resta scoperto (cut ${dopo.cut})`);
      }
      if (!uguali(atteso, dopo.cards)) segna('regola', `dopo ${JSON.stringify(mossa)} del posto ${seat}: carte ${JSON.stringify(dopo.cards)}, attese ${JSON.stringify(atteso)}`);
      controllaCarte(t, dopo, segna);
      if (dopo.phase === 'scoperta') controllaConto(t, prima, dopo, segna);
      else if (dopo.phase === 'giro' && t.prossimo >= prima.order.length) segna('regola', 'il giro è finito ma la mano non si chiude');
    },
  };
  function inizioMano(t, s, segna){
    t.prossimo = 0;
    const vite = s.summary?.before || s.lives;                          // con il re del mazziere la mano è già contata
    const vivi = vite.flatMap((l, i) => (l > 0 ? [i] : []));
    if (!uguali([...s.order].sort((a, b) => a - b), vivi)) segna('regola', `ordine ${JSON.stringify(s.order)}, vivi ${JSON.stringify(vivi)}`);
    if (s.order[s.order.length - 1] !== s.dealer) segna('regola', 'il mazziere non gioca per ultimo');
    controllaCarte(t, s, segna);
    if (s.phase === 'scoperta' || s.phase === 'girata'){
      if (!(s.options.mazziereRe && rankIt(s.cards[s.dealer]) === 10)) segna('fine-mano', 'la mano finisce prima del giro senza il re del mazziere');
      else t.cause['mazziere-re'] = (t.cause['mazziere-re'] || 0) + 1;
      if (s.phase === 'scoperta') controllaConto(t, { ...s, lives: s.summary.before }, s, segna);
    }
  }
  function controllaCarte(t, s, segna){
    const tutte = [...s.order.map((p) => s.cards[p]), ...s.stock, ...(s.cut ? [s.cut] : [])];
    if (new Set(tutte).size !== tutte.length || tutte.length + t.scarti !== 40) segna('carte', `${tutte.length} carte (+${t.scarti} scartate col ponte), ${new Set(tutte).size} diverse`);
  }
  function controllaConto(t, prima, dopo, segna){
    const o = prima.options, sm = dopo.summary;
    const vivi = prima.order.slice(), before = prima.lives.slice();
    const low = Math.min(...vivi.map((p) => rankIt(dopo.cards[p])));
    const perdono = vivi.filter((p) => rankIt(dopo.cards[p]) === low);
    const delta = Array(prima.n).fill(0);
    for (const p of perdono) delta[p] = o.assoDenari && dopo.cards[p] === 'D1' ? -2 : -1;
    if (o.dieciDenari){ const p = vivi.find((x) => dopo.cards[x] === 'D10'); if (p != null && !perdono.includes(p) && before[p] < o.vite) delta[p] = 1; }
    let vite = before.map((l, i) => Math.max(0, l + delta[i]));
    let insieme = false;
    if (vivi.every((p) => vite[p] <= 0)){ if (o.ultimaParita === 'vincono insieme') insieme = true; else { vite = before.slice(); } }
    if (!uguali(vite, dopo.lives)) segna('punti', `vite: motore ${JSON.stringify(dopo.lives)}, fonti ${JSON.stringify(vite)} (carte ${JSON.stringify(dopo.cards)})`);
    if (vite.some((l) => l > o.vite)) segna('punti', 'più vite di quelle iniziali');
    const rimasti = vite.filter((l) => l > 0).length;
    if ((rimasti <= 1 || insieme) !== !!dopo.final) segna('punti', `fine partita: motore ${dopo.final}, fonti ${rimasti <= 1 || insieme}`);
    if (sm.low !== low) segna('punti', `carta più bassa: motore ${sm.low}, fonti ${low}`);
    t.cause.mano = (t.cause.mano || 0) + 1;
  }
}

/** Il giocatore «da campione» del Cucù: dopo il suo turno la sua carta non cambia più (lo scambio va sempre in avanti),
 *  quindi conta solo che non sia la più bassa alla fine. Se sa che uno che ha già giocato ha una carta più bassa, tiene;
 *  altrimenti cambia sotto una soglia che scende quando i giocatori sono tanti. Il mazziere, che vede tutto il giro, fa
 *  lo stesso con il mazzo. */
function campioneCucu({ view, legal }){
  if (legal.length === 1) return legal[0];
  const keep = legal.find((a) => a.type === 'tengo'), swap = legal.find((a) => a.type === 'scambio' || a.type === 'mazzo');
  const gira = legal.find((a) => a.type === 'gira'); if (gira) return gira;
  if (legal.some((a) => a.type === 'avanti')) return legal.find((a) => a.type === 'avanti');
  if (!keep || !swap || view.card == null) return legal[0];
  const r = rankIt(view.card);
  if (r === 10) return keep;
  const io = view.order.indexOf(view.seat);
  const giaGiocato = view.order.slice(0, io);
  const noti = giaGiocato.map((p) => view.players[p].card).filter(Boolean).map(rankIt);
  // la carta che ho appena dato a chi mi ha chiesto lo scambio: ora è sua, e lui ha già giocato
  if (view.ceduta && (view.last?.type === 'scambia' || view.last?.type === 'ponte') && view.last.to === view.seat) noti.push(rankIt(view.ceduta));
  if (noti.some((x) => x < r)) return keep;
  const vivi = view.lives.filter((l) => l > 0).length;
  const soglia = vivi >= 9 ? 3 : vivi >= 5 ? 4 : 5;
  if (noti.some((x) => x === r)) return r <= 7 ? swap : keep;
  return r <= soglia ? swap : keep;
}

// ===================================================================================================================
// Trentuno
// ===================================================================================================================
const valT = (c) => { const r = rankIt(c); return r === 1 ? 11 : r >= 8 ? 10 : r; };
const puntiT = (cards) => { const per = {}; for (const c of cards) per[c[0]] = (per[c[0]] || 0) + valT(c); return Math.max(0, ...Object.values(per)); };
function controlliTrentuno(){
  return {
    nuovaPartita(t, s){ inizioMano(t, s, (tipo, d) => t.segnaFuori(tipo, d)); },
    mossa(t, prima, dopo, seat, mossa, segna){
      const o = prima.options;
      if (mossa.type === 'avanti'){
        if (prima.final){ if (dopo.phase !== 'over') segna('fine-mano', 'partita finita ma la fase non è «over»'); return; }
        inizioMano(t, dopo, segna);
        return;
      }
      if (prima.lives[seat] <= 0) segna('regola', `gioca il posto ${seat}, che è fuori`);
      if (t.bussato != null && seat === t.bussato) segna('regola', `chi ha bussato (${seat}) gioca ancora`);
      if (mossa.type === 'pesca'){
        t.presa = mossa.da === 'pozzo' ? prima.pile[prima.pile.length - 1] : null;
        if (mossa.da === 'mazzo' && dopo.hands[seat][dopo.hands[seat].length - 1] !== prima.stock[0]) segna('carte', 'la carta pescata non è quella in cima al mazzo');
      }
      if (mossa.type === 'scarta'){
        if (t.presa && mossa.card === t.presa) segna('regola', `riscarta ${t.presa}, appena presa dal pozzo (pagat)`);
        t.giocato[seat] = true;
        if (t.bussato != null) t.dopoBussata.push(seat);
        const tre = dopo.hands[seat];
        if (tre.length !== 3) segna('carte', `dopo lo scarto il posto ${seat} ha ${tre.length} carte`);
        if (puntiT(tre) === 31 && dopo.phase !== 'scoperta') segna('regola', `il posto ${seat} ha 31 e la mano non finisce`);
        if (puntiT(tre) !== 31 && dopo.phase === 'scoperta' && dopo.summary.motivo === 'trentuno') segna('fine-mano', 'mano finita per un 31 che non c\'è');
      }
      if (mossa.type === 'bussa'){
        if (t.bussato != null) segna('regola', 'si bussa due volte');
        if (!o.primoGiro && !t.giocato[seat]) segna('regola', 'bussa al primo giro (Wikipedia: non si può)');
        t.bussato = seat; t.giocato[seat] = true; t.dopoBussata = [];
        const k = prima.order.indexOf(seat);
        t.coda = o.ultimoGiro === 'fino al mazziere' ? prima.order.slice(k + 1) : [...prima.order.slice(k + 1), ...prima.order.slice(0, k)];
      }
      if (mossa.type === 'basta'){
        if (prima.stock.length) segna('regola', '«Carte in tavola» con il mazzo non finito');
        if (t.bussato == null) t.basta = true; else t.dopoBussata.push(seat);
      }
      controllaCarte(dopo, segna);
      if (dopo.phase === 'scoperta') conto(t, prima, dopo, segna);
    },
  };
  function inizioMano(t, s, segna){
    t.presa = null; t.bussato = null; t.coda = null; t.dopoBussata = []; t.basta = false;
    t.giocato = Array(s.n).fill(false);
    controllaCarte(s, segna);
    const subito = s.order.filter((p) => puntiT(s.hands[p]) === 31);
    if (subito.length && s.phase !== 'scoperta') segna('regola', '31 con le carte appena date e la mano va avanti');
    if (s.phase === 'scoperta') conto(t, { ...s, lives: s.summary.before, phase: 'pesca' }, s, segna);
  }
  function controllaCarte(s, segna){
    const tutte = [...s.order.flatMap((p) => s.hands[p]), ...s.stock, ...s.pile];
    if (tutte.length !== 40 || new Set(tutte).size !== 40) segna('carte', `${tutte.length} carte, ${new Set(tutte).size} diverse`);
    for (let p = 0; p < s.n; p++) if (!s.order.includes(p) && s.hands[p].length) segna('carte', `il posto ${p}, fuori, ha carte`);
  }
  function conto(t, prima, dopo, segna){
    const o = prima.options, sm = dopo.summary;
    const vivi = prima.order.slice(), before = prima.lives.slice();
    const punti = dopo.hands.map((h, p) => (vivi.includes(p) ? puntiT(h) : null));
    const delta = Array(prima.n).fill(0);
    const trentuno = vivi.filter((p) => punti[p] === 31);
    let motivo;
    if (trentuno.length){
      motivo = 'trentuno';
      for (const p of vivi) if (!trentuno.includes(p) && !(o.coperto && p === t.bussato)) delta[p] = -1;
    } else {
      motivo = t.bussato != null ? 'bussata' : 'mazzo';
      const low = Math.min(...vivi.map((p) => punti[p]));
      let perdono = vivi.filter((p) => punti[p] === low);
      if (t.bussato != null && perdono.includes(t.bussato)){
        if (perdono.length === 1) delta[t.bussato] = -o.bussataBassa;
        else perdono = o.pariBussata === 'perde chi ha bussato' ? [t.bussato] : perdono.filter((p) => p !== t.bussato);
      }
      for (const p of perdono) if (!delta[p]) delta[p] = -1;
      if (motivo === 'bussata' && !t.basta && !uguali(t.dopoBussata, t.coda)) segna('regola', `dopo la bussata hanno giocato ${JSON.stringify(t.dopoBussata)}, dovevano giocare ${JSON.stringify(t.coda)}`);
      if (motivo === 'mazzo' && !t.basta) segna('fine-mano', 'mano finita senza bussata, senza 31 e senza «Carte in tavola»');
    }
    if (sm.motivo !== motivo) segna('fine-mano', `motivo: motore ${sm.motivo}, fonti ${motivo}`);
    let vite = before.map((l, i) => Math.max(0, l + delta[i]));
    if (vivi.every((p) => vite[p] <= 0)) vite = before.slice();       // pagat: si rigioca
    if (!uguali(vite, dopo.lives)) segna('punti', `vite: motore ${JSON.stringify(dopo.lives)}, fonti ${JSON.stringify(vite)} (motivo ${motivo}, punti ${JSON.stringify(punti)}, bussa ${t.bussato})`);
    const rimasti = vite.filter((l) => l > 0).length;
    if ((rimasti <= 1) !== !!dopo.final) segna('punti', `fine partita: motore ${dopo.final}, fonti ${rimasti <= 1}`);
    t.cause[motivo] = (t.cause[motivo] || 0) + 1;
  }
}

/** Il giocatore «da campione» del Trentuno. stile: campione · bussa-subito · mai-bussa · pozzo-sempre. */
function campioneTrentuno(stile){
  return function scegli({ view, legal, t }){
    if (legal.length === 1) return legal[0];
    const mano = view.mano || [];
    const scarti = legal.filter((a) => a.type === 'scarta');
    if (scarti.length){
      const per = {}; for (const c of mano) per[c[0]] = (per[c[0]] || 0) + 1;
      const voto = (a) => puntiT(mano.filter((c) => c !== a.card)) * 1000 - per[a.card[0]] * 20 - valT(a.card);
      return scarti.reduce((b, a) => (voto(a) > voto(b) ? a : b), scarti[0]);
    }
    const ora = puntiT(mano);
    const mazzo = legal.find((a) => a.type === 'pesca' && a.da === 'mazzo'), pozzo = legal.find((a) => a.type === 'pesca' && a.da === 'pozzo');
    const bussa = legal.find((a) => a.type === 'bussa'), basta = legal.find((a) => a.type === 'basta');
    const meglio = pozzo && view.pozzo ? Math.max(...mano.map((via) => puntiT([...mano.filter((c) => c !== via), view.pozzo]))) : 0;
    const vivi = view.lives.filter((l) => l > 0).length;
    const soglia = vivi <= 2 ? 25 : vivi <= 4 ? 23 : 21;
    if (stile === 'bussa-subito' && bussa) return bussa;
    if (pozzo && meglio === 31) return pozzo;
    if (stile !== 'mai-bussa' && bussa && ora >= soglia) return bussa;
    if (stile === 'pozzo-sempre' && pozzo && (mazzo || (t.pozzoAMazzoFinito = (t.pozzoAMazzoFinito || 0) + 1) < 25)) return pozzo;
    if (pozzo && meglio > ora) return pozzo;
    if (mazzo) return mazzo;
    if (stile !== 'mai-bussa' && bussa && ora >= soglia - 4) return bussa;
    return basta || pozzo || legal[0];
  };
}

// ===================================================================================================================
// Partite
// ===================================================================================================================
const GIOCHI = {
  'scala-40': { rules: scala40, bot: botScala40, controlli: () => controlliFrancesi('scala-40'), tetto: 60000, tettoMano: 3000 },
  ramino: { rules: ramino, bot: botRamino, controlli: () => controlliFrancesi('ramino'), tetto: 60000, tettoMano: 3000 },
  asino: { rules: asino, bot: botAsino, controlli: controlliAsino, tetto: 20000, tettoMano: 20000 },
  cucu: { rules: cucu, bot: botCucu, controlli: controlliCucu, tetto: 20000, tettoMano: 500 },
  trentuno: { rules: trentuno, bot: botTrentuno, controlli: controlliTrentuno, tetto: 20000, tettoMano: 2000 },
};

/** I giocatori, per nome. */
function giocatore(nome, gioco){
  if (nome.startsWith('computer')){
    const level = nome.split('-')[1] || 'bravo';
    return ({ view, legal, rnd }) => GIOCHI[gioco].bot(view, legal, { level, rnd });
  }
  if (nome === 'caso') return aCaso;
  if (gioco === 'scala-40' || gioco === 'ramino') return campioneFrancese(nome);
  if (gioco === 'cucu'){
    if (nome === 'scambia-sempre') return ({ legal }) => legal.find((a) => a.type === 'scambio' || a.type === 'mazzo' || a.type === 'gira' || a.type === 'avanti') || legal[0];
    if (nome === 'tiene-sempre') return ({ legal }) => legal.find((a) => a.type === 'tengo' || a.type === 'gira' || a.type === 'avanti') || legal[0];
    return campioneCucu;
  }
  if (gioco === 'trentuno') return campioneTrentuno(nome);
  if (gioco === 'asino'){
    // il primo a volte alza una carta con il dito prima di pescare (`punta`), poi pesca
    const pesche = (legal) => legal.filter((a) => a.type === 'pesca');
    if (nome === 'primo') return ({ legal, rnd }) => (rnd() < 0.3 && legal.find((a) => a.type === 'punta')) || pesche(legal)[0] || legal[0];
    if (nome === 'ultimo') return ({ legal }) => pesche(legal).at(-1) || legal.at(-1);
    return ({ view, legal, rnd }) => botAsino(view, legal, { rnd });
  }
  throw new Error(`giocatore sconosciuto: ${nome} (${gioco})`);
}

/**
 * Gioca una partita. → { anomalie, mosse, mani, cause, computer, misure, ferme }
 * cfg: { gioco, nome, posti, opzioni, giocatori: [nome per posto] }
 */
export function giocaPartita(cfg, seme, { log = false } = {}){
  const G = GIOCHI[cfg.gioco];
  const rnd = createRng(semeDa(`audit:${cfg.gioco}:${cfg.nome}:${seme}:giocatori`)).next;
  const anomalie = [];
  const t = { cause: {}, misure: {} };
  let mosse = 0;
  const segna = (tipo, dettaglio) => { if (anomalie.length < 8) anomalie.push({ tipo, mossa: mosse, dettaglio: String(dettaglio).slice(0, 500) }); };
  t.segnaFuori = segna;
  // nelle configurazioni fatte apposta per girare in tondo (tutti prendono sempre lo scarto) la mano infinita è una misura
  const nota = (tipo, dettaglio) => { t.cause.ciclo = (t.cause.ciclo || 0) + 1; t.misure.cicloEsempio ||= String(dettaglio).slice(0, 200); };
  const m = createMatch(G.rules, { seats: cfg.posti, options: cfg.opzioni, seed: semeDa(`audit:${cfg.gioco}:${cfg.nome}:${seme}`) });
  const ctl = G.controlli();
  const teste = cfg.giocatori.map((n) => giocatore(n, cfg.gioco));
  const computer = { turni: 0, poteva: 0, nonChiude: 0, regalo: 0, esempi: [] };
  const ferme = [];
  const registro = [];
  ctl.nuovaPartita(t, m.state());
  let nelTurno = 0, turnoDi = null, potevaChiudere = false, controllato = false, nellaMano = 0;
  const francese = cfg.gioco === 'scala-40' || cfg.gioco === 'ramino';
  while (!m.status().over){
    if (++mosse > G.tetto){ (cfg.ciclo ? nota : segna)('infinita', `oltre ${G.tetto} mosse (mani ${t.cause ? JSON.stringify(t.cause) : ''})`); break; }
    const st = m.status();
    let seat = st.turn;
    if (seat == null){
      for (let p = 0; p < cfg.posti; p++) if (m.legal(p).length){ seat = p; break; }
      // nella «girata» del Cucù ognuno gira la sua prima di «giratutte»
      if (cfg.gioco === 'cucu' && m.state().phase === 'girata'){ for (let p = 0; p < cfg.posti; p++) if (m.legal(p).some((a) => a.type === 'gira')){ seat = p; break; } }
    }
    if (seat == null){ segna('ferma', `nessuno ha una mossa (fase ${m.state().phase})`); break; }
    const legal = m.legal(seat);
    if (!legal.length){ segna('ferma', `tocca al posto ${seat} e non ha mosse (fase ${m.state().phase})`); break; }
    const s = m.state();
    if (seat !== turnoDi || s.phase === 'pesca' || s.phase === 'riepilogo'){ turnoDi = seat; nelTurno = 0; potevaChiudere = false; controllato = false; }
    nelTurno++;
    if (nelTurno > 400){ segna('infinita', `il posto ${seat} fa più di 400 mosse nello stesso turno`); break; }
    if (++nellaMano > G.tettoMano){ (cfg.ciclo ? nota : segna)('infinita', `una mano dura più di ${G.tettoMano} mosse (fase ${s.phase}, tallone ${s.tallone?.length ?? s.stock?.length})`); break; }
    const nome = cfg.giocatori[seat];
    // il computer: poteva chiudere in questo turno?
    if (francese && nome.startsWith('computer') && s.phase === 'gioca' && !controllato){
      controllato = true;
      computer.turni++;
      if (chiusuraPossibile(G.rules, s, seat, 6, 300)){ potevaChiudere = true; computer.poteva++; }
    }
    const view = m.view(seat);
    let mossa;
    try { mossa = teste[seat]({ rules: G.rules, gioco: cfg.gioco, s, seat, legal, view, rnd, nelTurno, t }); }
    catch (e){ segna('errore', `giocatore ${nome}: ${e?.stack?.split('\n').slice(0, 3).join(' | ')}`); mossa = legal[0]; }
    if (!legal.some((a) => uguali(a, mossa))){ segna('errore', `il giocatore ${nome} sceglie una mossa che non è valida: ${JSON.stringify(mossa)}`); mossa = legal[0]; }
    // Cucù: il computer cambia la carta anche quando sa di essere salvo (uno che ha già giocato ha una carta più bassa)?
    if (cfg.gioco === 'cucu' && nome.startsWith('computer') && legal.some((a) => a.type === 'tengo') && legal.length > 1 && view.card){
      computer.turni++;
      const r = rankIt(view.card), io = view.order.indexOf(seat);
      const noti = view.order.slice(0, io).map((p) => view.players[p].card).filter(Boolean).map(rankIt);
      if (view.ceduta && (view.last?.type === 'scambia' || view.last?.type === 'ponte') && view.last.to === seat) noti.push(rankIt(view.ceduta));
      if (noti.some((x) => x < r) && mossa.type !== 'tengo'){ computer.scambioInutile = (computer.scambioInutile || 0) + 1; if (computer.esempi.length < 6) computer.esempi.push({ tipo: 'scambio inutile', mossa: mosse, carta: view.card, noti }); }
    }
    const prima = s;
    try { m.act(seat, mossa); }
    catch (e){ segna(e?.name === 'RuleError' ? 'rifiutata' : 'errore', `${JSON.stringify(mossa)}: ${e?.message} ${e?.name === 'RuleError' ? '' : e?.stack?.split('\n').slice(1, 3).join(' | ')}`); break; }
    if (log) registro.push([seat, mossa]);
    if (mossa.type === 'avanti') nellaMano = 0;
    const dopo = m.state();
    try { ctl.mossa(t, prima, dopo, seat, mossa, segna); }
    catch (e){ segna('errore', `controllo: ${e?.stack?.split('\n').slice(0, 3).join(' | ')}`); }
    if (francese){
      // il computer non ha chiuso quando poteva
      if (potevaChiudere && (mossa.type === 'scarta' || dopo.phase === 'riepilogo')){
        if (!(dopo.phase === 'riepilogo' && dopo.summary?.closer === seat)){ computer.nonChiude++; if (computer.esempi.length < 3) computer.esempi.push({ tipo: 'non chiude', mossa: mosse, mano: poolDi(prima, seat), giochi: prima.melds.length }); }
        potevaChiudere = false;
      }
      // regalo: lo scarto fa chiudere subito chi viene dopo, che ha in vista poche carte
      if (mossa.type === 'scarta' && dopo.phase === 'pesca' && nome.startsWith('computer')){
        const prossimo = dopo.turn;
        if (dopo.hands[prossimo].length <= 2 && prima.melds.some((x) => siAttaccaF(x, mossa.card))){
          const presa = G.rules.legal(dopo, prossimo).find((a) => a.type === 'pesca' && a.da === 'pozzo');
          if (presa){
            const s2 = G.rules.apply(dopo, prossimo, presa);
            if (cercaChiusura(G.rules, s2, prossimo, { budget: 200 })){
              const altre = G.rules.legal(prima, seat).filter((a) => a.type === 'scarta' && !prima.melds.some((x) => siAttaccaF(x, a.card)));
              computer.regalo++;
              if (computer.esempi.length < 6) computer.esempi.push({ tipo: 'regalo', mossa: mosse, carta: mossa.card, altreScelte: altre.map((a) => a.card) });
            }
          }
        }
      }
      // mano ferma: si rigioca la stessa mano senza la regola
      if (t.ultimaCausa === 'mano-ferma' && prima.phase !== 'riepilogo' && dopo.phase === 'riepilogo'){
        ferme.push(senzaManoFerma(G.rules, prima, seat, mossa, teste, cfg, rnd));
      }
    }
    t.ultimaCausa = null;
  }
  const res = m.status().result;
  return { anomalie, mosse, cause: t.cause, misure: t.misure, computer, ferme, risultato: res, registro };
}

/** Rigioca la mano rimasta ferma senza la regola della «mano ferma» (s.fermo sempre a zero): chi chiude, e quando? */
function senzaManoFerma(rules, prima, seat, mossa, teste, cfg, rnd){
  const libera = (s) => ({ ...s, fermo: 0 });
  let s = rules.apply(libera(prima), seat, mossa);
  const info = { carte: prima.hands.map((h, p) => (prima.out[p] ? null : h.length)), aperti: prima.opened.slice(), giochi: prima.melds.length, pozzo: prima.pozzo.length + 1 };
  let mosse = 0, rimescolate = 0;
  while (s.phase !== 'riepilogo' && mosse < 6000){
    mosse++;
    const p = s.turn;
    const legal = rules.legal(s, p);
    if (!legal.length) return { ...info, esito: 'ferma', mosse };
    let a = teste[p]({ rules, gioco: cfg.gioco, s, seat: p, legal, view: rules.view(s, p), rnd, nelTurno: 1, t: {} });
    if (!legal.some((x) => uguali(x, a))) a = legal[0];
    const tallonePrima = s.tallone.length;
    s = rules.apply(libera(s), p, a);
    if (a.type === 'scarta' && !tallonePrima && s.phase !== 'riepilogo') rimescolate++;
  }
  if (s.phase !== 'riepilogo') return { ...info, esito: 'non finisce', mosse, rimescolate };
  return { ...info, esito: s.summary.closer != null ? 'chiude' : 'tallone-e-pozzo', chi: s.summary.closer, mosse, rimescolate };
}

// ===================================================================================================================
// Le configurazioni provate
// ===================================================================================================================
const tutti = (n, nome) => Array(n).fill(nome);
export const CONFIGURAZIONI = {
  'scala-40': [
    { nome: 'computer-2', posti: 2, opzioni: {}, giocatori: tutti(2, 'computer-bravo') },
    { nome: 'computer-normale-4', posti: 4, opzioni: {}, giocatori: tutti(4, 'computer-normale') },
    { nome: 'campioni-2', posti: 2, opzioni: {}, giocatori: tutti(2, 'campione') },
    { nome: 'campione-computer-2', posti: 2, opzioni: {}, giocatori: ['campione', 'computer-bravo'] },
    { nome: 'campioni-4', posti: 4, opzioni: {}, giocatori: tutti(4, 'campione') },
    { nome: 'campioni-6', posti: 6, opzioni: { uscita: 'una mano sola' }, giocatori: tutti(6, 'campione') },
    { nome: 'pozzo-2', posti: 2, opzioni: { aperturaConScarto: true }, giocatori: tutti(2, 'pozzo') },
    { nome: 'trattiene-campione-2', posti: 2, opzioni: {}, giocatori: ['trattiene', 'campione'] },
    { nome: 'trattiene-2', posti: 2, opzioni: { uscita: 'una mano sola' }, giocatori: tutti(2, 'trattiene') },
    { nome: 'varianti-3', posti: 3, opzioni: { chiusuraInMano: true, nonApertoCento: true, inManoSotto40: true, rientro: true }, giocatori: ['campione', 'computer-bravo', 'trattiene'] },
    { nome: 'senza-jolly-2', posti: 2, opzioni: { aperturaSenzaJolly: true, uscita: 201 }, giocatori: ['campione', 'computer-bravo'] },
    { nome: 'caso-3', posti: 3, opzioni: { uscita: 'una mano sola' }, giocatori: tutti(3, 'caso') },
  ],
  ramino: [
    { nome: 'computer-2', posti: 2, opzioni: {}, giocatori: tutti(2, 'computer-bravo') },
    { nome: 'computer-normale-4', posti: 4, opzioni: {}, giocatori: tutti(4, 'computer-normale') },
    { nome: 'campioni-2', posti: 2, opzioni: {}, giocatori: tutti(2, 'campione') },
    { nome: 'campione-computer-2', posti: 2, opzioni: {}, giocatori: ['campione', 'computer-bravo'] },
    { nome: 'campioni-4', posti: 4, opzioni: {}, giocatori: tutti(4, 'campione') },
    { nome: 'pozzo-2', posti: 2, opzioni: {}, giocatori: tutti(2, 'pozzo'), ciclo: true },
    { nome: 'trattiene-2', posti: 2, opzioni: { uscita: 'una mano sola' }, giocatori: tutti(2, 'trattiene') },
    { nome: 'apertura50-2', posti: 2, opzioni: { apertura: 50 }, giocatori: ['campione', 'computer-bravo'] },
    { nome: 'apertura50-pozzo-3', posti: 3, opzioni: { apertura: 50, uscita: 'una mano sola' }, giocatori: tutti(3, 'pozzo') },
    { nome: 'libera-13-3', posti: 3, opzioni: { chiusura: 'libera', carte: 13, fine: 'rientra' }, giocatori: ['campione', 'computer-bravo', 'pozzo'] },
    { nome: 'varianti-4', posti: 4, opzioni: { primoGiro: false, jollyTris: 'una', mazzo: 106, carte: 7, fine: 'stop' }, giocatori: ['campione', 'computer-bravo', 'trattiene', 'pozzo'] },
    { nome: 'caso-3', posti: 3, opzioni: { uscita: 'una mano sola' }, giocatori: tutti(3, 'caso') },
  ],
  asino: [2, 3, 4, 5, 8].flatMap((n) => ['a caso', 'vecia', 'gatto', 'ciuccio'].map((carta) => ({ nome: `${carta}-${n}`, posti: n, opzioni: { carta }, giocatori: Array.from({ length: n }, (_, i) => ['computer', 'primo', 'ultimo'][i % 3]) }))),
  cucu: [
    { nome: 'computer-3', posti: 3, opzioni: {}, giocatori: tutti(3, 'computer-bravo') },
    { nome: 'computer-8', posti: 8, opzioni: {}, giocatori: tutti(8, 'computer-normale') },
    { nome: 'campioni-4', posti: 4, opzioni: {}, giocatori: tutti(4, 'campione') },
    { nome: 'campioni-wikipedia-5', posti: 5, opzioni: { ponte: false, scoperte: 'allo scambio' }, giocatori: tutti(5, 'campione') },
    { nome: 'scambia-sempre-6', posti: 6, opzioni: { mazziereRe: true, assoDenari: true, dieciDenari: true }, giocatori: tutti(6, 'scambia-sempre') },
    { nome: 'misti-20', posti: 20, opzioni: { vite: 1, ultimaParita: 'vincono insieme' }, giocatori: Array.from({ length: 20 }, (_, i) => ['campione', 'computer-bravo', 'scambia-sempre', 'tiene-sempre'][i % 4]) },
    { nome: 'girata-3', posti: 3, opzioni: { girata: 'ognuno la sua', vite: 2 }, giocatori: ['campione', 'tiene-sempre', 'scambia-sempre'] },
    { nome: 'ponte-allo-scambio-10', posti: 10, opzioni: { scoperte: 'allo scambio', dieciDenari: true }, giocatori: Array.from({ length: 10 }, (_, i) => (i % 2 ? 'scambia-sempre' : 'campione')) },
  ],
  trentuno: [
    { nome: 'computer-2', posti: 2, opzioni: {}, giocatori: tutti(2, 'computer-bravo') },
    { nome: 'computer-6', posti: 6, opzioni: {}, giocatori: tutti(6, 'computer-normale') },
    { nome: 'campioni-2', posti: 2, opzioni: {}, giocatori: tutti(2, 'campione') },
    { nome: 'campioni-4', posti: 4, opzioni: {}, giocatori: tutti(4, 'campione') },
    { nome: 'bussa-subito-3', posti: 3, opzioni: { primoGiro: true }, giocatori: ['bussa-subito', 'campione', 'computer-bravo'] },
    { nome: 'mai-bussa-8', posti: 8, opzioni: {}, giocatori: tutti(8, 'mai-bussa') },
    { nome: 'pozzo-sempre-2', posti: 2, opzioni: {}, giocatori: tutti(2, 'pozzo-sempre'), ciclo: true },
    { nome: 'pagat-5', posti: 5, opzioni: { ultimoGiro: 'fino al mazziere', coperto: false, pariBussata: 'perdono gli altri', bussataBassa: 2, primoGiro: true }, giocatori: ['campione', 'bussa-subito', 'mai-bussa', 'computer-bravo', 'pozzo-sempre'] },
    { nome: 'caso-4', posti: 4, opzioni: {}, giocatori: tutti(4, 'caso') },
  ],
};

// ===================================================================================================================
// Da riga di comando
// ===================================================================================================================
const arg = (k, d = null) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]; };
if (import.meta.url === `file://${process.argv[1]}`){
  const quante = Number(arg('partite', 40));
  const giochi = String(arg('giochi', Object.keys(CONFIGURAZIONI).join(','))).split(',');
  const base = String(arg('seme', 'a'));
  const rifai = arg('rifai');
  if (rifai){
    const [g, nome, seme] = rifai.split(':');
    const cfg = { gioco: g, ...CONFIGURAZIONI[g].find((c) => c.nome === nome) };
    const x = giocaPartita(cfg, seme, { log: true });
    console.log(JSON.stringify({ ...x, registro: x.registro.length > 400 ? `${x.registro.length} mosse` : x.registro }, null, 1));
    process.exit(x.anomalie.length ? 1 : 0);
  }
  const out = { quando: new Date().toISOString(), partite: quante, seme: base, giochi: {} };
  let anomalieTot = 0;
  for (const g of giochi){
    const righe = [];
    for (const c of CONFIGURAZIONI[g]){
      const cfg = { gioco: g, ...c };
      const r = { nome: c.nome, posti: c.posti, opzioni: c.opzioni, giocatori: c.giocatori, partite: 0, mosse: 0, maxMosse: 0, cause: {}, anomalie: [], computer: { turni: 0, poteva: 0, nonChiude: 0, regalo: 0, esempi: [] }, ferme: [], misure: {}, ms: 0 };
      const t0 = Date.now();
      for (let i = 0; i < quante; i++){
        const seme = `${base}-${i}`;
        let x;
        try { x = giocaPartita(cfg, seme); }
        catch (e){ x = { anomalie: [{ tipo: 'errore', mossa: -1, dettaglio: e?.stack?.split('\n').slice(0, 4).join(' | ') }], mosse: 0, cause: {}, misure: {}, computer: { turni: 0, poteva: 0, nonChiude: 0, regalo: 0, esempi: [] }, ferme: [] }; }
        r.partite++; r.mosse += x.mosse; r.maxMosse = Math.max(r.maxMosse, x.mosse);
        for (const [k, v] of Object.entries(x.cause)) r.cause[k] = (r.cause[k] || 0) + v;
        for (const [k, v] of Object.entries(x.misure || {})) r.misure[k] = typeof v === 'number' ? (r.misure[k] || 0) + v : (r.misure[k] ?? `${seme}: ${v}`);
        for (const a of x.anomalie) r.anomalie.push({ seme, ...a });
        for (const k of ['turni', 'poteva', 'nonChiude', 'regalo', 'scambioInutile']) r.computer[k] = (r.computer[k] || 0) + (x.computer[k] || 0);
        for (const e of x.computer.esempi) if (r.computer.esempi.length < 6) r.computer.esempi.push({ seme, ...e });
        for (const f of x.ferme) r.ferme.push({ seme, ...f });
      }
      r.ms = Date.now() - t0;
      anomalieTot += r.anomalie.length;
      righe.push(r);
      const ferme = r.ferme.length ? ` · mano ferma ${r.ferme.length} (senza la regola: ${r.ferme.filter((f) => f.esito === 'chiude').length} chiudono)` : '';
      const comp = !r.computer.turni ? '' : g === 'cucu' ? ` · computer: ${r.computer.turni} scelte, scambi inutili ${r.computer.scambioInutile}` : ` · computer: poteva chiudere ${r.computer.poteva}, non ha chiuso ${r.computer.nonChiude}, regali ${r.computer.regalo}`;
      console.log(`${r.anomalie.length ? 'NO ' : 'ok '} ${g.padEnd(9)} ${c.nome.padEnd(24)} ${r.partite} partite · ${r.mosse} mosse (max ${r.maxMosse}) · ${JSON.stringify(r.cause)}${ferme}${comp} · ${r.ms} ms`);
      for (const a of r.anomalie.slice(0, 5)) console.log(`      [${a.tipo}] seme ${a.seme} mossa ${a.mossa}: ${a.dettaglio}`);
    }
    out.giochi[g] = righe;
  }
  const j = arg('json');
  if (j) writeFileSync(j, JSON.stringify(out, null, 1));
  process.exit(anomalieTot ? 1 : 0);
}
