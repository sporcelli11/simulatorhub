// Scacchi · in due, il Bianco (posto 0) muove per primo, il Nero è il posto 1. Niente di privato: la vista è uguale
// per i due posti e per la TV.
//
// FONTI (11/12/2026)
// - Regole FIDE degli Scacchi, in vigore dal 1° gennaio 2023: https://handbook.fide.com/chapter/E012023 (aperta e
//   riletta il 18/12/2026 per l'audit docs/qa/audit-giochi/tavoliere.md: articoli 3.7-3.10, 5, 9.1-9.6 e 11.5)
// - https://it.wikipedia.org/wiki/Regole_degli_scacchi · https://en.wikipedia.org/wiki/Rules_of_chess
// NON RILETTO SU UNA FONTE: l'11/12/2026 nessuno dei tre indirizzi si apre da questo ambiente (la rete della sessione
// non li lascia passare). Le regole qui sotto sono scritte a memoria dagli articoli FIDE citati tra parentesi e vanno
// riconfrontate con il testo prima di dirle «verificate». La generazione delle mosse però è controllata con i conteggi
// noti («perft»): posizione iniziale 20, 400, 8902; «Kiwipete» 48, 2039 (test/games/scacchi.test.mjs).
// RILETTURA DEL 18/12/2026: il testo FIDE si apre e gli articoli citati qui sotto sono stati riconfrontati uno per
// uno. Combaciano, tranne due punti: l'abbandono contro il solo re (5.1.2, corretto) e la patta d'accordo prima che
// tutti e due abbiano mosso (5.2.3, non corretto: vedi «Offerta di patta» qui sotto e il rapporto dell'audit). Il
// conteggio delle mosse («perft») è stato rifatto su sette posizioni note, fino a 5 mezze mosse: tutto uguale.
//
// REGOLE (articoli FIDE)
// - Movimento (art. 3): alfiere in diagonale, torre in riga e colonna, donna in tutti e due i modi, senza saltare;
//   cavallo a «L», salta; re di una casa. Pedone: avanti di una casa libera, di due dalla sua casa di partenza se sono
//   libere tutte e due, prende in diagonale in avanti.
// - Presa al varco (3.7.3): un pedone che attacca una casa attraversata da un pedone avversario avanzato di due case
//   può prenderlo come se fosse avanzato di una sola. Solo alla mossa subito dopo.
// - Promozione (3.7.3.3): il pedone che arriva in fondo diventa, nella stessa mossa, donna, torre, alfiere o cavallo
//   del suo colore, a scelta di chi muove.
// - Arrocco (3.8.2): re di due case verso la torre, la torre scavalca il re. Mai se il re o quella torre hanno già
//   mosso. Non in quel momento se: il re è sotto scacco, la casa che il re attraversa o quella dove arriva è attaccata,
//   c'è un pezzo tra il re e la torre. (La torre può essere attaccata; nell'arrocco lungo la casa b può essere
//   attaccata.)
// - Scacco (3.9): nessuna mossa può lasciare o mettere il proprio re sotto scacco.
// - Scacco matto (5.1.1): re sotto scacco e nessuna mossa valida: vince chi ha dato matto. Abbandono (5.1.2): vince
//   l'altro, «unless the position is such that the opponent cannot checkmate the player's king by any possible series
//   of legal moves. In this case the result of the game is a draw» (riletto il 18/12/2026). Qui la patta vale nel caso
//   certo: l'altro ha solo il re (esito.soloRe). Con un pezzo in più il matto con l'aiuto dei pezzi di chi abbandona
//   è possibile, e l'abbandono resta una sconfitta.
// - Patta: stallo (5.2.1: nessuna mossa valida e re non sotto scacco); posizione morta (5.2.2: nessuno dei due può più
//   dare matto con nessuna serie di mosse); accordo (5.2.3 e 9.1); stessa posizione per la terza volta, su richiesta
//   di chi è di turno (9.2); 50 mosse a testa senza muovere un pedone e senza prese, su richiesta (9.3); stessa
//   posizione per la quinta volta o 75 mosse, in automatico (9.6), ma se l'ultima mossa dà matto vale il matto.
// - «Stessa posizione» (9.2.3): stesso giocatore di turno, pezzi dello stesso tipo e colore nelle stesse case, stesse
//   mosse possibili per tutti i pezzi (quindi stessi diritti di arrocco e stessa presa al varco possibile).
//
// DOVE LE FONTI DIVERGONO O TACCIONO (la scelta fatta)
// - Posizione morta: la FIDE chiede «nessuna serie di mosse valide», che in generale non si calcola. Qui si riconoscono
//   solo i casi semplici: re contro re; re e un alfiere o un cavallo contro re; re e alfieri contro re e alfieri con
//   tutti gli alfieri su case dello stesso colore. Le altre posizioni morte (catene di pedoni bloccate) finiscono
//   con le ripetizioni o le 75 mosse.
// - Presa al varco e ripetizioni: la casa del varco conta nella «stessa posizione» solo se c'è davvero una presa al
//   varco valida (lettura della 9.2.3: contano le mosse possibili).
// - Richiesta di patta (9.2.1 e 9.3.1): la FIDE permette anche di chiederla annunciando la mossa che porterà alla
//   terza ripetizione o alla cinquantesima mossa. Qui si chiede solo quando la condizione c'è già sulla scacchiera,
//   al proprio turno: `{ type: 'patta' }`.
// - Offerta di patta (9.1.2.1): per la FIDE si offre dopo aver mosso e prima di premere l'orologio. Qui l'orologio non
//   c'è: chi è di turno offre (`offri-patta`) e poi fa la sua mossa; l'altro al suo turno può accettare
//   (`accetta-patta`) o muovere, e muovendo rifiuta. L'offerta non si ritira. SCELTA NOSTRA, non della fonte: al
//   massimo un'offerta per giocatore ogni 10 mosse (per non disturbare). SCOSTAMENTO NOTO (audit del 18/12/2026): la
//   FIDE 5.2.3 vuole la patta d'accordo solo «provided both players have made at least one move»; qui il Bianco può
//   offrirla prima della sua prima mossa e il Nero accettarla prima di muovere. Resta così finché non decide l'utente.
// - Punti: 1 a chi vince, 0 a chi perde, mezzo punto a testa con la patta (uso dei tornei).
// - Notazione: algebrica italiana corta (R re, D donna, T torre, A alfiere, C cavallo; x presa; 0-0 e 0-0-0; =D
//   promozione; + scacco; # matto). La presa al varco si scrive come una presa di pedone, senza «e.p.».
//
// NON REALIZZATO (dichiarato): l'orologio e tutto ciò che ne dipende (tempo scaduto, 6.9); la richiesta di patta
// annunciando la mossa; il riconoscimento completo delle posizioni morte; Chess960; la regola del pezzo toccato e le
// mosse irregolari (qui una mossa non valida non si può proprio fare). Nessuna variante: `options` è vuoto.
import { RuleError } from '../../packages/engine/src/match.js';

// ---------------------------------------------------------------------------------------------------------------
// Case e pezzi
// ---------------------------------------------------------------------------------------------------------------
const COLONNE = 'abcdefgh';
/** Il nome di una casa dall'indice: 0 → «a1», 63 → «h8». */
export const casa = (i) => COLONNE[i & 7] + ((i >> 3) + 1);
/** L'indice di una casa dal nome: «e4» → 28. −1 se il nome non è una casa. */
export const indice = (nome) => (typeof nome === 'string' && /^[a-h][1-8]$/.test(nome) ? COLONNE.indexOf(nome[0]) + 8 * (Number(nome[1]) - 1) : -1);

/** Le lettere dei pezzi: P pedone, C cavallo, A alfiere, T torre, D donna, R re. */
export const PEZZI = Object.freeze(['P', 'C', 'A', 'T', 'D', 'R']);
/** I pezzi della promozione, nell'ordine in cui stanno in `legal`. */
export const PROMOZIONI = Object.freeze(['D', 'T', 'A', 'C']);
export const NOMI_PEZZI = Object.freeze({ P: 'pedone', C: 'cavallo', A: 'alfiere', T: 'torre', D: 'donna', R: 're' });
/** Il colore di ogni posto. */
export const COLORI = Object.freeze(['B', 'N']);

// Dentro il motore i pezzi sono numeri: 1 pedone, 2 cavallo, 3 alfiere, 4 torre, 5 donna, 6 re; positivi i bianchi,
// negativi i neri. Lo stato e la vista usano le sigle ('BP', 'ND'…).
const LETTERE = ' PCATDR';
const sigla = (x) => (x === 0 ? null : (x > 0 ? 'B' : 'N') + LETTERE[Math.abs(x)]);
const numero = (s) => (s ? (s[0] === 'B' ? 1 : -1) * LETTERE.indexOf(s[1]) : 0);

const DIREZIONI = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];   // le prime 4: torre
const SALTI_CAVALLO = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const RAGGI = [], CAVALLO = [], RE = [];
for (let c = 0; c < 64; c++){
  const f = c & 7, r = c >> 3;
  const dentro = (ff, rr) => ff >= 0 && ff < 8 && rr >= 0 && rr < 8;
  RAGGI.push(DIREZIONI.map(([df, dr]) => { const l = []; for (let ff = f + df, rr = r + dr; dentro(ff, rr); ff += df, rr += dr) l.push(ff + 8 * rr); return l; }));
  CAVALLO.push(SALTI_CAVALLO.filter(([df, dr]) => dentro(f + df, r + dr)).map(([df, dr]) => f + df + 8 * (r + dr)));
  RE.push(DIREZIONI.filter(([df, dr]) => dentro(f + df, r + dr)).map(([df, dr]) => f + df + 8 * (r + dr)));
}
// diritti di arrocco in un numero: 1 Bianco corto, 2 Bianco lungo, 4 Nero corto, 8 Nero lungo
const DIRITTI = new Array(64).fill(15);
DIRITTI[0] = 15 & ~2; DIRITTI[7] = 15 & ~1; DIRITTI[4] = 15 & ~3;
DIRITTI[56] = 15 & ~8; DIRITTI[63] = 15 & ~4; DIRITTI[60] = 15 & ~12;

// Una mossa dentro il motore è un numero: da | a << 6 | promozione << 12 | tipo << 15.
const M_VARCO = 1, M_CORTO = 2, M_LUNGO = 3, M_DOPPIO = 4;
export const mDa = (m) => m & 63;
export const mA = (m) => (m >> 6) & 63;
export const mPromo = (m) => (m >> 12) & 7;
const mTipo = (m) => (m >> 15) & 7;

// ---------------------------------------------------------------------------------------------------------------
// Il motore: posizione { b, lato, cast, ep, mezze, re }, mosse, scacco
// ---------------------------------------------------------------------------------------------------------------
/**
 * La posizione su cui lavora il motore, da uno stato o da una vista (hanno gli stessi campi: scacchiera, turn,
 * arrocco, varco, mezze). → { b: pezzi come numeri, lato: 1 Bianco | −1 Nero, cast, ep: casa del varco o −1, mezze,
 * re: [casa del re bianco, casa del re nero] }. Serve al computer per provare le mosse a partire dalla vista.
 */
export function posizione(vs){
  const b = new Array(64);
  const re = [-1, -1];
  for (let i = 0; i < 64; i++){
    b[i] = numero(vs.scacchiera[i]);
    if (b[i] === 6) re[0] = i; else if (b[i] === -6) re[1] = i;
  }
  const d = vs.arrocco || {};
  const cast = (d.B?.corto ? 1 : 0) | (d.B?.lungo ? 2 : 0) | (d.N?.corto ? 4 : 0) | (d.N?.lungo ? 8 : 0);
  return { b, lato: vs.turn === 1 ? -1 : 1, cast, ep: vs.varco ? indice(vs.varco) : -1, mezze: vs.mezze || 0, re };
}

/** La casa `c` è attaccata da un pezzo del colore `da` (1 Bianco, −1 Nero)? */
export function attaccata(b, c, da){
  const f = c & 7;
  if (da > 0){ if ((f > 0 && b[c - 9] === 1) || (f < 7 && b[c - 7] === 1)) return true; }
  else if ((f > 0 && b[c + 7] === -1) || (f < 7 && b[c + 9] === -1)) return true;
  const cv = CAVALLO[c], k = 2 * da;
  for (let i = 0; i < cv.length; i++) if (b[cv[i]] === k) return true;
  const rr = RE[c], kr = 6 * da;
  for (let i = 0; i < rr.length; i++) if (b[rr[i]] === kr) return true;
  const raggi = RAGGI[c];
  for (let d = 0; d < 8; d++){
    const l = raggi[d];
    for (let i = 0; i < l.length; i++){
      const x = b[l[i]];
      if (x === 0) continue;
      if (x * da > 0){ const t = x * da; if (t === 5 || t === (d < 4 ? 4 : 3)) return true; }
      break;
    }
  }
  return false;
}

/** Il re di chi è di turno è sotto scacco? */
export const inScacco = (p) => { const r = p.re[p.lato > 0 ? 0 : 1]; return r >= 0 && attaccata(p.b, r, -p.lato); };

function pedone(out, da, a, ultima, tipo){
  if (ultima){ for (let t = 5; t >= 2; t--) out.push(da | (a << 6) | (t << 12)); }
  else out.push(da | (a << 6) | (tipo << 15));
}

/**
 * Le mosse «quasi valide» di chi è di turno: seguono il movimento dei pezzi ma possono lasciare il re sotto scacco
 * (lo si controlla dopo, con fai e reLasciato). soloPrese: solo prese e promozioni.
 */
export function quasiValide(p, soloPrese = false){
  const { b, lato } = p, out = [];
  for (let da = 0; da < 64; da++){
    const t = b[da] * lato;
    if (!(t > 0)) continue;
    if (t === 1){
      const f = da & 7, r = da >> 3, av = da + 8 * lato;
      const ultima = lato > 0 ? r === 6 : r === 1;
      if (b[av] === 0){
        if (ultima) pedone(out, da, av, true, 0);
        else if (!soloPrese){
          out.push(da | (av << 6));
          if ((lato > 0 ? r === 1 : r === 6) && b[av + 8 * lato] === 0) out.push(da | ((av + 8 * lato) << 6) | (M_DOPPIO << 15));
        }
      }
      for (let df = -1; df <= 1; df += 2){
        if (f + df < 0 || f + df > 7) continue;
        const a = av + df;
        if (b[a] * lato < 0) pedone(out, da, a, ultima, 0);
        else if (a === p.ep && b[a] === 0 && b[a - 8 * lato] === -lato) out.push(da | (a << 6) | (M_VARCO << 15));
      }
    } else if (t === 2 || t === 6){
      const l = t === 2 ? CAVALLO[da] : RE[da];
      for (let i = 0; i < l.length; i++){
        const x = b[l[i]] * lato;
        if (x < 0 || (x === 0 && !soloPrese)) out.push(da | (l[i] << 6));
      }
    } else {
      const raggi = RAGGI[da], d0 = t === 3 ? 4 : 0, d1 = t === 4 ? 4 : 8;
      for (let d = d0; d < d1; d++){
        const l = raggi[d];
        for (let i = 0; i < l.length; i++){
          const x = b[l[i]] * lato;
          if (x === 0){ if (!soloPrese) out.push(da | (l[i] << 6)); continue; }
          if (x < 0) out.push(da | (l[i] << 6));
          break;
        }
      }
    }
  }
  if (!soloPrese){
    // arrocco: re e torre mai mossi (diritti), case libere in mezzo, re non sotto scacco, né di passaggio né all'arrivo
    const e = lato > 0 ? 4 : 60, corto = lato > 0 ? 1 : 4, lungo = lato > 0 ? 2 : 8;
    if (b[e] === 6 * lato && (p.cast & (corto | lungo))){
      if ((p.cast & corto) && b[e + 1] === 0 && b[e + 2] === 0 && b[e + 3] === 4 * lato
        && !attaccata(b, e, -lato) && !attaccata(b, e + 1, -lato) && !attaccata(b, e + 2, -lato)) out.push(e | ((e + 2) << 6) | (M_CORTO << 15));
      if ((p.cast & lungo) && b[e - 1] === 0 && b[e - 2] === 0 && b[e - 3] === 0 && b[e - 4] === 4 * lato
        && !attaccata(b, e, -lato) && !attaccata(b, e - 1, -lato) && !attaccata(b, e - 2, -lato)) out.push(e | ((e - 2) << 6) | (M_LUNGO << 15));
    }
  }
  return out;
}

/** Fa la mossa sulla posizione (la modifica) e restituisce ciò che serve a `disfa` per tornare indietro. */
export function fai(p, m){
  const b = p.b, da = m & 63, a = (m >> 6) & 63, promo = (m >> 12) & 7, tipo = (m >> 15) & 7;
  const pz = b[da], lato = p.lato;
  const u = { presa: b[a], cast: p.cast, ep: p.ep, mezze: p.mezze, pz };
  b[da] = 0;
  b[a] = promo ? promo * lato : pz;
  if (tipo === M_VARCO){ u.presa = b[a - 8 * lato]; b[a - 8 * lato] = 0; }
  else if (tipo === M_CORTO){ b[a + 1] = 0; b[a - 1] = 4 * lato; }
  else if (tipo === M_LUNGO){ b[a - 2] = 0; b[a + 1] = 4 * lato; }
  p.ep = tipo === M_DOPPIO ? (da + a) >> 1 : -1;
  p.cast &= DIRITTI[da] & DIRITTI[a];
  p.mezze = (pz === lato || u.presa !== 0) ? 0 : p.mezze + 1;
  if (pz === 6 * lato) p.re[lato > 0 ? 0 : 1] = a;
  p.lato = -lato;
  return u;
}

/** Torna a prima della mossa. */
export function disfa(p, m, u){
  const b = p.b, da = m & 63, a = (m >> 6) & 63, tipo = (m >> 15) & 7;
  const lato = -p.lato;
  p.lato = lato;
  b[da] = u.pz;
  if (tipo === M_VARCO){ b[a] = 0; b[a - 8 * lato] = u.presa; }
  else {
    b[a] = u.presa;
    if (tipo === M_CORTO){ b[a - 1] = 0; b[a + 1] = 4 * lato; }
    else if (tipo === M_LUNGO){ b[a + 1] = 0; b[a - 2] = 4 * lato; }
  }
  if (u.pz === 6 * lato) p.re[lato > 0 ? 0 : 1] = da;
  p.cast = u.cast; p.ep = u.ep; p.mezze = u.mezze;
}

/** Dopo `fai`: chi ha appena mosso ha lasciato il suo re sotto scacco? (Allora la mossa non vale.) */
export const reLasciato = (p) => { const r = p.re[p.lato > 0 ? 1 : 0]; return r >= 0 && attaccata(p.b, r, p.lato); };

/** Tutte le mosse valide di chi è di turno (numeri: vedi mDa, mA, mPromo, mossaDaNumero). */
export function valide(p){
  const out = [];
  for (const m of quasiValide(p)){
    const u = fai(p, m);
    if (!reLasciato(p)) out.push(m);
    disfa(p, m, u);
  }
  return out;
}

/** La mossa come la vuole `legal`: { type: 'muovi', da, a } e `promo` solo per la promozione. */
export function mossaDaNumero(m){
  const promo = mPromo(m);
  return promo ? { type: 'muovi', da: casa(mDa(m)), a: casa(mA(m)), promo: LETTERE[promo] } : { type: 'muovi', da: casa(mDa(m)), a: casa(mA(m)) };
}

/** La mossa è una presa (anche al varco)? Sulla posizione prima della mossa. */
export const ePresa = (p, m) => p.b[mA(m)] !== 0 || mTipo(m) === M_VARCO;

/**
 * La «stessa posizione» delle ripetizioni (FIDE 9.2.3): pezzi, chi muove, diritti di arrocco e la casa del varco, ma
 * solo se una presa al varco è davvero valida.
 */
export function chiave(p, mosseValide = null){
  let k = '';
  for (let i = 0; i < 64; i++){ const x = p.b[i]; k += x === 0 ? '.' : x > 0 ? LETTERE[x] : LETTERE[-x].toLowerCase(); }
  let ep = '-';
  if (p.ep >= 0 && (mosseValide || valide(p)).some((m) => mTipo(m) === M_VARCO)) ep = casa(p.ep);
  return `${k}${p.lato > 0 ? 'B' : 'N'}${p.cast.toString(16)}${ep}`;
}

/** Posizione morta, nei casi semplici: re contro re, un solo pezzo leggero, soli alfieri su case dello stesso colore. */
export function materialeInsufficiente(b){
  let cavalli = 0, chiari = 0, scuri = 0;
  for (let i = 0; i < 64; i++){
    const t = Math.abs(b[i]);
    if (t === 0 || t === 6) continue;
    if (t === 1 || t === 4 || t === 5) return false;
    if (t === 2) cavalli++;
    else if (((i & 7) + (i >> 3)) % 2) chiari++; else scuri++;
  }
  if (cavalli === 0) return chiari === 0 || scuri === 0;
  return cavalli === 1 && chiari + scuri === 0;
}

/** Quante posizioni si raggiungono in `prof` mosse (il conteggio «perft»: controlla la generazione delle mosse). */
export function perft(vs, prof){
  const conta = (p, d) => {
    if (d === 0) return 1;
    let n = 0;
    for (const m of quasiValide(p)){
      const u = fai(p, m);
      if (!reLasciato(p)) n += d === 1 ? 1 : conta(p, d - 1);
      disfa(p, m, u);
    }
    return n;
  };
  return conta(posizione(vs), prof);
}

/** La mossa scritta in notazione italiana corta, senza + e #. `tutte`: le mosse valide della posizione. */
function notazione(p, m, tutte){
  const tipo = mTipo(m);
  if (tipo === M_CORTO) return '0-0';
  if (tipo === M_LUNGO) return '0-0-0';
  const da = mDa(m), a = mA(m), t = Math.abs(p.b[da]), presa = ePresa(p, m);
  if (t === 1) return (presa ? `${COLONNE[da & 7]}x` : '') + casa(a) + (mPromo(m) ? `=${LETTERE[mPromo(m)]}` : '');
  // due pezzi uguali possono andare nella stessa casa: si aggiunge la colonna, o la riga, o tutte e due
  const altri = tutte.filter((x) => x !== m && mA(x) === a && mDa(x) !== da && p.b[mDa(x)] === p.b[da]).map(mDa);
  let quale = '';
  if (altri.length){
    if (!altri.some((x) => (x & 7) === (da & 7))) quale = COLONNE[da & 7];
    else if (!altri.some((x) => (x >> 3) === (da >> 3))) quale = String((da >> 3) + 1);
    else quale = casa(da);
  }
  return LETTERE[t] + quale + (presa ? 'x' : '') + casa(a);
}

// ---------------------------------------------------------------------------------------------------------------
// Lo stato della partita
// ---------------------------------------------------------------------------------------------------------------
const FEN_PEZZI = { p: 'P', n: 'C', b: 'A', r: 'T', q: 'D', k: 'R' };
export const FEN_INIZIALE = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
/** Quante mosse (a testa) devono passare tra un'offerta di patta e la successiva dello stesso giocatore. */
export const MOSSE_TRA_OFFERTE = 10;

/** Uno stato di partita da una posizione scritta in FEN (per le prove e per la posizione iniziale). */
export function statoDaFen(fen, options = {}){
  const [pezzi, lato = 'w', arr = '-', ep = '-', mezze = '0', nm = '1'] = String(fen).trim().split(/\s+/);
  const scacchiera = new Array(64).fill(null);
  const righe = pezzi.split('/');
  if (righe.length !== 8) throw new TypeError('FEN non valida');
  righe.forEach((riga, k) => {
    let f = 0;
    for (const ch of riga){
      if (/[1-8]/.test(ch)){ f += Number(ch); continue; }
      const l = FEN_PEZZI[ch.toLowerCase()];
      if (!l || f > 7) throw new TypeError('FEN non valida');
      scacchiera[(7 - k) * 8 + f++] = (ch === ch.toLowerCase() ? 'N' : 'B') + l;
    }
  });
  const s = {
    n: 2, options, phase: 'play', turn: lato === 'b' ? 1 : 0, scacchiera,
    arrocco: { B: { corto: arr.includes('K'), lungo: arr.includes('Q') }, N: { corto: arr.includes('k'), lungo: arr.includes('q') } },
    varco: indice(ep) >= 0 ? ep : null, mezze: Number(mezze) || 0, nmossa: Number(nm) || 1,
    storia: [], ripetizioni: 1, presi: { B: [], N: [] }, mosse: [], last: null, scacco: null,
    offerta: null, offerte: [null, null], esito: null,
  };
  const p = posizione(s);
  s.storia = [chiave(p)];
  s.scacco = inScacco(p) ? casa(p.re[s.turn]) : null;
  return s;
}

const clona = (s) => JSON.parse(JSON.stringify(s));
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** La patta che chi è di turno può chiedere adesso: 'ripetizione' (terza volta), '50-mosse', oppure null. */
function pattaDisponibile(s){
  if (s.phase !== 'play') return null;
  if (s.ripetizioni >= 3) return 'ripetizione';
  if (s.mezze >= 100) return '50-mosse';
  return null;
}

/** Chi è di turno può offrire la patta adesso? Nessuna offerta in corso e almeno 10 mosse dalla sua ultima. */
function puoOffrire(s, posto){
  if (s.phase !== 'play' || posto !== s.turn || s.offerta != null) return false;
  const ultima = s.offerte[posto];
  return ultima == null || s.nmossa - ultima >= MOSSE_TRA_OFFERTE;
}

function chiudi(s, motivo, vince, altro = {}){
  s.phase = 'over';
  s.offerta = null;
  s.esito = { motivo, vince, ...altro };
}

function legal(s, posto){
  if (s.phase !== 'play' || posto !== s.turn) return [];
  const out = valide(posizione(s)).map(mossaDaNumero);
  if (pattaDisponibile(s)) out.push({ type: 'patta' });
  if (puoOffrire(s, posto)) out.push({ type: 'offri-patta' });
  if (s.offerta === 1 - posto) out.push({ type: 'accetta-patta' });
  out.push({ type: 'abbandona' });
  return out;
}

/**
 * Le mosse valide del pezzo che sta in una casa, per chi è di turno: [{ type: 'muovi', da, a, promo? }]. Da uno stato
 * o da una vista. Vuoto a partita finita o se in quella casa non c'è un pezzo di chi muove.
 */
export function mosseDa(vs, daCasa){
  if (vs.esito || (vs.phase && vs.phase !== 'play')) return [];
  const i = indice(daCasa);
  if (i < 0) return [];
  return valide(posizione(vs)).filter((m) => mDa(m) === i).map(mossaDaNumero);
}

/** Perché questa mossa di pezzo non vale, in una frase. */
function perche(s, p, mossa){
  const da = indice(mossa?.da), a = indice(mossa?.a);
  if (da < 0 || a < 0) return 'Questa mossa non è valida.';
  if (!(p.b[da] * p.lato > 0)) return 'In quella casa non c’è un tuo pezzo.';
  const quasi = quasiValide(p).filter((m) => mDa(m) === da && mA(m) === a);
  if (!quasi.length){
    if (Math.abs(p.b[da]) === 6 && Math.abs(a - da) === 2) return 'Adesso non puoi arroccare.';
    return 'Questo pezzo non può andare lì.';
  }
  const u = fai(p, quasi[0]);
  const lasciato = reLasciato(p);
  disfa(p, quasi[0], u);
  if (lasciato) return s.scacco ? 'Il tuo re è sotto scacco: devi difenderlo.' : 'Così il tuo re resterebbe sotto scacco.';
  if (mPromo(quasi[0])) return 'Scegli in quale pezzo si trasforma il pedone: donna, torre, alfiere o cavallo.';
  return 'Non puoi fare questa mossa in questo momento.';
}

function apply(stato, posto, mossa){
  if (stato.phase !== 'play') throw new RuleError('La partita è finita.', 'finita');
  if (posto !== stato.turn) throw new RuleError('Non è il tuo turno.', 'turno');
  if (!mossa || typeof mossa !== 'object') throw new RuleError('Questa mossa non è valida.');
  const s = clona(stato);
  switch (mossa.type){
    case 'abbandona': {
      if (!uguali(mossa, { type: 'abbandona' })) throw new RuleError('Questa mossa non è valida.');
      // FIDE 5.1.2: se l'altro ha solo il re non può dare matto in nessun modo, e l'abbandono dà la patta
      const altro = COLORI[1 - posto];
      if (!s.scacchiera.some((x) => x && x[0] === altro && x[1] !== 'R')) chiudi(s, 'abbandono', null, { soloRe: true });
      else chiudi(s, 'abbandono', 1 - posto);
      return s;
    }
    case 'patta': {
      const motivo = pattaDisponibile(s);
      if (!motivo || !uguali(mossa, { type: 'patta' })) throw new RuleError('Ora non puoi chiedere la patta. Puoi farlo solo se la stessa posizione si è ripetuta tre volte, o dopo 50 mosse senza prese e senza muovere pedoni.');
      chiudi(s, motivo, null, { richiesta: posto });
      return s;
    }
    case 'offri-patta':
      if (s.offerta != null) throw new RuleError('C’è già una proposta di patta.');
      if (!puoOffrire(s, posto) || !uguali(mossa, { type: 'offri-patta' })) throw new RuleError(`Hai proposto la patta da poco: puoi rifarlo dopo ${MOSSE_TRA_OFFERTE} mosse.`);
      s.offerta = posto;
      s.offerte[posto] = s.nmossa;
      return s;
    case 'accetta-patta':
      if (s.offerta !== 1 - posto || !uguali(mossa, { type: 'accetta-patta' })) throw new RuleError('Non c’è una proposta di patta da accettare.');
      chiudi(s, 'accordo', null);
      return s;
    case 'muovi': break;
    default: throw new RuleError('Questa mossa non è valida.');
  }

  const p = posizione(s);
  const tutte = valide(p);
  const m = tutte.find((x) => uguali(mossaDaNumero(x), mossa));
  if (m == null) throw new RuleError(perche(s, p, mossa));

  const da = mDa(m), a = mA(m), tipo = mTipo(m), promo = mPromo(m);
  const colore = COLORI[posto];
  let scritta = notazione(p, m, tutte);
  const u = fai(p, m);

  // la scacchiera e i diritti dopo la mossa
  s.scacchiera = p.b.map(sigla);
  s.arrocco = { B: { corto: !!(p.cast & 1), lungo: !!(p.cast & 2) }, N: { corto: !!(p.cast & 4), lungo: !!(p.cast & 8) } };
  s.varco = p.ep >= 0 ? casa(p.ep) : null;
  s.mezze = p.mezze;
  if (posto === 1) s.nmossa += 1;
  s.turn = 1 - posto;
  if (u.presa !== 0) s.presi[colore].push(sigla(u.presa));
  if (s.offerta === 1 - posto) s.offerta = null;          // muovere è rifiutare l'offerta dell'altro

  // la nuova posizione: scacco, mosse dell'altro, ripetizioni
  const risposte = valide(p);
  const scacco = inScacco(p);
  s.scacco = scacco ? casa(p.re[s.turn]) : null;
  const k = chiave(p, risposte);
  if (p.mezze === 0) s.storia = [];                         // dopo una presa o una mossa di pedone niente si ripete più
  s.storia.push(k);
  s.ripetizioni = s.storia.filter((x) => x === k).length;

  if (scacco) scritta += risposte.length ? '+' : '#';
  s.mosse.push(scritta);
  s.last = {
    posto, da: casa(da), a: casa(a), pezzo: sigla(u.pz), presa: u.presa !== 0 ? sigla(u.presa) : null,
    arrocco: tipo === M_CORTO ? 'corto' : tipo === M_LUNGO ? 'lungo' : null,
    varco: tipo === M_VARCO, promo: promo ? LETTERE[promo] : null, scritta,
    // per disegnare: la casa del pedone preso al varco e il viaggio della torre nell'arrocco
    presaIn: u.presa !== 0 ? casa(tipo === M_VARCO ? a - 8 * (posto === 0 ? 1 : -1) : a) : null,
    torre: tipo === M_CORTO ? { da: casa(a + 1), a: casa(a - 1) } : tipo === M_LUNGO ? { da: casa(a - 2), a: casa(a + 1) } : null,
  };

  if (!risposte.length) chiudi(s, scacco ? 'matto' : 'stallo', scacco ? posto : null);
  else if (materialeInsufficiente(p.b)) chiudi(s, 'materiale', null);
  else if (s.ripetizioni >= 5) chiudi(s, 'ripetizione', null, { automatica: true });
  else if (s.mezze >= 150) chiudi(s, '50-mosse', null, { automatica: true });
  return s;
}

function view(s) {
  return {
    phase: s.phase,
    colori: COLORI.slice(),
    turn: s.phase === 'play' ? s.turn : null,
    scacchiera: s.scacchiera.slice(),
    arrocco: { B: { ...s.arrocco.B }, N: { ...s.arrocco.N } },
    varco: s.varco,
    mezze: s.mezze,
    nmossa: s.nmossa,
    scacco: s.scacco,
    last: s.last ? { ...s.last, torre: s.last.torre ? { ...s.last.torre } : null } : null,
    presi: { B: s.presi.B.slice(), N: s.presi.N.slice() },
    mosse: s.mosse.slice(),
    ripetizioni: s.ripetizioni,
    storia: s.storia.slice(),
    patta: pattaDisponibile(s),
    offerta: s.offerta,
    puoOffrire: s.phase === 'play' && puoOffrire(s, s.turn),
    esito: s.esito ? { ...s.esito } : null,
  };
}

function status(s){
  if (s.phase !== 'over') return { over: false, turn: s.turn };
  const { motivo, vince } = s.esito;
  return {
    over: true, turn: null,
    result: { points: vince == null ? [0.5, 0.5] : [vince === 0 ? 1 : 0, vince === 1 ? 1 : 0], winners: vince == null ? [] : [vince], draw: vince == null, motivo },
  };
}

export default {
  id: 'scacchi',
  name: 'Scacchi',
  players: { min: 2, max: 2 },
  options: {},
  setup: ({ options } = {}) => statoDaFen(FEN_INIZIALE, options || {}),
  legal, apply, view, status,
};
