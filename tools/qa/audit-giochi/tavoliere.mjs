// QA · audit dei giochi da tavoliere e di dadi: Dama, Scacchi, Backgammon, Domino, Diecimila.
// node tools/qa/audit-giochi/tavoliere.mjs [--giochi dama,scacchi] [--solo bravo] [--scala 1] [--seme a] [--json file] [--perft]
// (--solo: solo le configurazioni il cui nome contiene quel testo)
//
// Perché: una mano di Burraco finiva con uno «stallo» che le regole vere non prevedono (dicembre 2026). Qui ogni
// gioco si gioca per intero, direttamente sul motore (packages/engine/src/match.js), senza browser e senza tavolo, con
// due giocatori che conoscono le regole come un campione e cercano apposta i casi limite. A ogni mossa si ricontrolla
// la partita con un conto scritto qui da zero, dalle fonti (docs/qa/audit-giochi/tavoliere.md), e NON con le funzioni
// del motore: le mosse valide, i pezzi, i punti, le fini della partita.
//
// Le condotte (posti):
//   bot:<livello>   il computer del gioco (games/<id>/bot.js) con la vista del suo posto, come al tavolo vero
//   campione        una condotta scritta qui: cerca qualche mossa avanti e gioca come un esperto
//   cercatore       mosse valide scelte apposta per arrivare ai casi rari (prese lunghe, arrocchi, prese al varco,
//                   promozioni minori, doppi non giocabili, mucchio vuoto, mani piene di fila, offerte di patta…)
//   ripetitore      (Scacchi) torna sulle posizioni già viste: patta per ripetizione su richiesta e automatica
// Ogni partita nasce da un seme: con lo stesso seme si rifà uguale (--seme, e il seme è scritto in ogni anomalia).
// Esce con 1 se trova anomalie delle regole (non quelle del computer, che sono notizie per il rapporto).
import { writeFileSync } from 'node:fs';
import { createMatch, replay } from '../../../packages/engine/src/match.js';
import { createRng } from '../../../packages/engine/src/rng.js';
import dama from '../../../games/dama/rules.js';
import { chooseMove as damaBot } from '../../../games/dama/bot.js';
import scacchi, { statoDaFen, perft as perftMotore, posizione, quasiValide, fai, disfa, reLasciato, inScacco, valide as valideScacchi, mossaDaNumero, mA, mDa, mPromo, chiave as chiaveScacchi } from '../../../games/scacchi/rules.js';
import { chooseMove as scacchiBot } from '../../../games/scacchi/bot.js';
import backgammon from '../../../games/backgammon/rules.js';
import { chooseMove as backgammonBot } from '../../../games/backgammon/bot.js';
import domino from '../../../games/domino/rules.js';
import { chooseMove as dominoBot } from '../../../games/domino/bot.js';
import diecimila from '../../../games/diecimila/rules.js';
import { chooseMove as diecimilaBot } from '../../../games/diecimila/bot.js';

const arg = (k, d = null) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const J = (x) => JSON.stringify(x);
const semeDa = (testo) => { let h = 0x811c9dc5; const out = []; for (let k = 0; k < 4; k++){ for (const ch of `${testo}/${k}`) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0; out.push(h.toString(16).padStart(8, '0')); } return out.join(''); };
const scegli = (lista, rnd) => lista[Math.floor(rnd() * lista.length)];
const pesata = (voci, rnd) => { const tot = voci.reduce((t, [, p]) => t + p, 0); let x = rnd() * tot; for (const [v, p] of voci){ x -= p; if (x <= 0) return v; } return voci.at(-1)[0]; };

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Il giro di una partita
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/**
 * Gioca una partita intera. g: il modulo del gioco qui sotto; conf: { seats, options, condotte: [nome per posto],
 * tetto }. → { anomalie: [], computer: [], esito, mosse, stat }
 */
function partita(g, conf, seme){
  const seed = semeDa(`${g.id}|${seme}`), rnd = createRng(semeDa(`rnd|${g.id}|${seme}`)).next;
  const m = createMatch(g.rules, { seats: conf.seats, options: conf.options, seed });
  const anomalie = [], computer = [], stat = {};
  const nota = (tipo, dettaglio) => { if (anomalie.length < 8) anomalie.push({ gioco: g.id, seme, conf: conf.nome, mossa: m.log().length, tipo, dettaglio }); };
  const notaBot = (tipo, dettaglio) => { if (computer.length < 30) computer.push({ gioco: g.id, seme, conf: conf.nome, mossa: m.log().length, tipo, dettaglio }); };
  // rnd: le scelte delle condotte (e del computer) · rndControllo: i controlli fatti a campione (non tocca le scelte)
  const ctx = { m, rnd, rndControllo: createRng(semeDa(`ctrl|${g.id}|${seme}`)).next, nota, notaBot, stat, options: m.options, seats: conf.seats, conf };
  const ctrl = g.controllo(ctx);
  let passi = 0;
  for (;;){
    const st = m.status();
    if (st.over) break;
    if (++passi > (conf.tetto || 5000)){ nota('infinita', `nessuna fine dopo ${conf.tetto || 5000} mosse`); break; }
    let seat = st.turn, legal = seat != null ? m.legal(seat) : [];
    if (!legal.length){
      // fasi senza turno (riepilogo): il primo posto che ha una mossa
      const altri = Array.from({ length: conf.seats }, (_, i) => i).filter((i) => m.legal(i).length);
      if (!altri.length){ nota('ferma', `partita non finita e nessuno ha una mossa (turno ${st.turn})`); break; }
      seat = altri[0]; legal = m.legal(seat);
    }
    for (let i = 0; i < conf.seats; i++) if (i !== seat && st.turn != null && m.legal(i).length && !g.senzaTurno?.(m.state())) nota('fuori-turno', `il posto ${i} ha mosse ma è di turno ${seat}`);
    try { ctrl.prima?.(seat, legal); } catch (e){ nota('controllo', e.stack.split('\n').slice(0, 3).join(' | ')); }
    const condotta = conf.condotte[seat];
    let mossa;
    try { mossa = g.condotte[condotta.split(':')[0]](ctx, seat, legal, condotta.split(':')[1]); }
    catch (e){ nota('condotta', `${condotta}: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); mossa = legal[0]; }
    if (!legal.some((a) => J(a) === J(mossa))){ if (!condotta.startsWith('bot')) nota('condotta', `${condotta} ha scelto una mossa fuori da legal: ${J(mossa)}`); else notaBot('mossa-non-valida', J(mossa)); mossa = legal[0]; }
    const prima = structuredClone(m.state());
    try { m.act(seat, mossa); }
    catch (e){ nota('rifiutata', `mossa di legal rifiutata: ${J(mossa)} → ${e.message}`); break; }
    try { ctrl.dopo?.(prima, seat, mossa); } catch (e){ nota('controllo', e.stack.split('\n').slice(0, 3).join(' | ')); }
  }
  try { ctrl.fine?.(); } catch (e){ nota('controllo', e.stack.split('\n').slice(0, 3).join(' | ')); }
  // il rigioco dal seme e dal registro rifà la stessa partita
  const st = m.status();
  if (st.over){
    const r = replay(g.rules, { seats: conf.seats, options: m.options, seed, log: m.log() });
    if (J(r.status()) !== J(st)) nota('rigioco', 'il rigioco dal registro non dà lo stesso risultato');
  }
  return { anomalie, computer, esito: st.result || null, mosse: m.log().length, stat };
}

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// DAMA ITALIANA · Regolamento tecnico FID 2025, cap. 1 §1.1 (riletto il 18/12/2026 dal PDF della FID)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const dColore = (p) => (p == null ? null : p === 'b' || p === 'B' ? 0 : 1);
const dDama = (p) => p === 'B' || p === 'N';
const dDentro = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
/**
 * Le mosse di un posto, scritte da capo dal regolamento: prese (1.1.5.3: la pedina solo in avanti e mai la dama; la
 * dama in tutte le direzioni), presa obbligatoria (1.1.6.1), si continua finché si può (1.1.5.7, 1.1.5.9), mai due
 * volte lo stesso pezzo (1.1.6.4), i pezzi presi restano fino alla fine della presa (1.1.5.12), la pedina arrivata in
 * fondo si ferma (1.1.6.5); precedenze 1.1.6.6-1.1.6.9. → { mosse: [{ path, presi, valori, conDama }], lessico } dove
 * `lessico` dice se la lettura «pezzo per pezzo» del 1.1.6.9 avrebbe tolto qualcuna delle prese ammesse.
 */
function damaGenera(board, posto){
  const fondo = posto === 0 ? 7 : 0, avanti = posto === 0 ? 1 : -1, prese = [];
  for (let i = 0; i < 64; i++){
    const p = board[i];
    if (dColore(p) !== posto) continue;
    const conDama = dDama(p), b = board.slice();
    b[i] = null;
    const saltati = new Set();
    const giro = (r, c, path, presi, valori) => {
      let oltre = false;
      if (!(conDama || !presi.length || r !== fondo)){ prese.push({ path, presi, valori, conDama }); return; }
      const dirs = conDama ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[avanti, 1], [avanti, -1]];
      for (const [dr, dc] of dirs){
        const rm = r + dr, cm = c + dc, ra = r + 2 * dr, ca = c + 2 * dc;
        if (!dDentro(ra, ca)) continue;
        const im = rm * 8 + cm, ia = ra * 8 + ca, x = b[im];
        if (x == null || dColore(x) === posto || saltati.has(im) || b[ia] != null) continue;
        if (!conDama && dDama(x)) continue;
        oltre = true;
        saltati.add(im);
        giro(ra, ca, [...path, ia], [...presi, im], [...valori, dDama(x)]);
        saltati.delete(im);
      }
      if (!oltre && presi.length) prese.push({ path, presi, valori, conDama });
    };
    giro(Math.floor(i / 8), i % 8, [i], [], []);
  }
  if (prese.length){
    let resto = prese;
    const tieni = (f) => { const top = Math.max(...resto.map(f)); resto = resto.filter((x) => f(x) === top); };
    tieni((x) => x.presi.length);                                  // 1.1.6.6
    tieni((x) => (x.conDama ? 1 : 0));                             // 1.1.6.7
    tieni((x) => x.valori.filter(Boolean).length);                 // 1.1.6.8
    tieni((x) => { const k = x.valori.indexOf(true); return k < 0 ? 0 : 100 - k; });   // 1.1.6.9, prima dama
    // l'altra lettura del 1.1.6.9: confronto dama per dama, in ordine
    const lex = (x) => x.valori.map((v) => (v ? '1' : '0')).join('');
    const migliore = resto.map(lex).sort().at(-1);
    return { mosse: resto, lessico: resto.some((x) => lex(x) !== migliore) };
  }
  const out = [];
  for (let i = 0; i < 64; i++){
    const p = board[i];
    if (dColore(p) !== posto) continue;
    const r = Math.floor(i / 8), c = i % 8;
    for (const [dr, dc] of dDama(p) ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[avanti, 1], [avanti, -1]]){
      if (dDentro(r + dr, c + dc) && board[(r + dr) * 8 + c + dc] == null) out.push({ path: [i, (r + dr) * 8 + c + dc], presi: [], valori: [], conDama: dDama(p) });
    }
  }
  return { mosse: out, lessico: false };
}
function damaEsegui(board, m){
  const b = board.slice(), da = m.path[0], a = m.path.at(-1), p = b[da], posto = dColore(p);
  b[da] = null;
  for (const i of m.presi) b[i] = null;
  b[a] = !dDama(p) && Math.floor(a / 8) === (posto === 0 ? 7 : 0) ? (posto === 0 ? 'B' : 'N') : p;
  return b;
}
function damaValuta(board, posto){
  let v = 0;
  const conta = [0, 0];
  for (let i = 0; i < 64; i++){
    const p = board[i];
    if (p == null) continue;
    const c = dColore(p), r = Math.floor(i / 8), col = i % 8, av = c === 0 ? r : 7 - r;
    conta[c]++;
    let x = dDama(p) ? 290 : 100 + av * av * 1.5;
    if (!dDama(p) && av === 0 && (col === 2 || col === 4 || col === 6 || col === 1 || col === 5)) x += 10;   // ultima riga a guardia
    if (col === 0 || col === 7) x -= 4;
    if (dDama(p)) x += 6 - Math.abs(3.5 - r) - Math.abs(3.5 - col);
    v += c === posto ? x : -x;
  }
  // in vantaggio si cambia: meno pezzi in tutto, più vale il pezzo in più
  const diff = conta[posto] - conta[1 - posto];
  if (diff) v += diff * (24 - conta[0] - conta[1]) * 3;
  return v;
}
function damaCerca(board, turno, posto, prof, alfa, beta, ctx){
  if (++ctx.nodi > ctx.tetto) return damaValuta(board, posto);
  const { mosse } = damaGenera(board, turno);
  if (!mosse.length) return turno === posto ? -100000 - prof : 100000 + prof;
  if (prof <= 0 && (!mosse[0].presi.length || prof <= -6)) return damaValuta(board, posto);
  let meglio = turno === posto ? -Infinity : Infinity;
  for (const mv of mosse){
    const v = damaCerca(damaEsegui(board, mv), 1 - turno, posto, prof - 1, alfa, beta, ctx);
    if (turno === posto){ if (v > meglio) meglio = v; if (v > alfa) alfa = v; }
    else { if (v < meglio) meglio = v; if (v < beta) beta = v; }
    if (alfa >= beta) break;
  }
  return meglio;
}

const DAMA = {
  id: 'dama', rules: dama,
  configurazioni: [
    { nome: 'computer normale contro computer normale', condotte: ['bot:normale', 'bot:normale'], partite: 60 },
    { nome: 'computer bravo contro computer facile', condotte: ['bot:bravo', 'bot:facile'], partite: 30 },
    { nome: 'campione contro campione', condotte: ['campione', 'campione'], partite: 60 },
    { nome: 'campione contro computer bravo', condotte: ['campione', 'bot:bravo'], partite: 30 },
    { nome: 'cercatore contro cercatore', condotte: ['cercatore', 'cercatore'], partite: 400 },
  ],
  condotte: {
    bot: (ctx, seat, legal, level) => damaBot(ctx.m.view(seat), legal, { level, rnd: ctx.rnd }),
    campione(ctx, seat, legal){
      const s = ctx.m.state(), mie = legal.filter((a) => a.type === 'muovi');
      const ora = damaValuta(s.board, seat);
      if (legal.some((a) => a.type === 'accetta-patta') && ora <= 15) return { type: 'accetta-patta' };
      if (legal.some((a) => a.type === 'offri-patta') && Math.abs(ora) < 40 && ctx.rnd() < 0.3) return { type: 'offri-patta' };
      const { mosse } = damaGenera(s.board, seat);
      const viste = s.viste || {};
      let top = -Infinity, scelte = [];
      for (const a of mie){
        const mv = mosse.find((x) => J(x.path) === J(a.path));
        const b = damaEsegui(s.board, mv);
        let v = damaCerca(b, 1 - seat, seat, 4, -Infinity, Infinity, { nodi: 0, tetto: 60000 });
        // chi è avanti non torna sulle posizioni già viste e non lascia passare le 40 mosse (regole di patta)
        const k = `${1 - seat}${b.map((p) => p || '.').join('')}`;
        if (v > 60 && viste[k]) v -= 50 * viste[k];
        if (v < -60 && viste[k]) v += 30;
        if (v > top + 3){ top = v; scelte = [a]; } else if (v >= top - 3) scelte.push(a);
      }
      return scelte.length ? scegli(scelte, ctx.rnd) : legal[0];
    },
    cercatore(ctx, seat, legal){
      const s = ctx.m.state(), mie = legal.filter((a) => a.type === 'muovi');
      if (legal.some((a) => a.type === 'accetta-patta') && ctx.rnd() < 0.3) return { type: 'accetta-patta' };
      if (legal.some((a) => a.type === 'offri-patta') && ctx.rnd() < 0.15) return { type: 'offri-patta' };
      if (ctx.rnd() < 0.0005) return { type: 'abbandona' };
      if (!mie.length) return legal[0];
      // preferisce le prese lunghe, le prese con la dama e le mosse che portano a dama: i casi delle precedenze
      return pesata(mie.map((a) => {
        const da = a.path[0], a1 = a.path.at(-1), fondo = Math.floor(a1 / 8) === (seat === 0 ? 7 : 0);
        return [a, 1 + (a.path.length - 2) * 6 + (dDama(s.board[da]) ? 3 : 0) + (fondo && !dDama(s.board[da]) ? 5 : 0)];
      }), ctx.rnd);
    },
  },
  controllo(ctx){
    const { m, nota, stat } = ctx;
    const viste = new Map();
    let quiete = 0;
    const chiave = (s) => `${s.turn}${s.board.join(',')}`;
    viste.set(chiave(m.state()), 1);
    stat.lessico = stat.lessico || 0;
    return {
      prima(seat, legal){
        const s = m.state();
        const { mosse, lessico } = damaGenera(s.board, seat);
        if (lessico) stat.lessico++;
        const attese = mosse.map((x) => J(x.path)).sort(), date = legal.filter((a) => a.type === 'muovi').map((a) => J(a.path)).sort();
        if (J(attese) !== J(date)) nota('mosse', `mosse diverse dal regolamento. Attese ${attese.join(' ')} · motore ${date.join(' ')}`);
        if (!date.length) nota('senza-mosse', 'partita aperta ma chi è di turno non ha mosse di pezzo');
        // offerta di patta (FID 2.1.19)
        const pezzi = [0, 1].map((c) => s.board.filter((p) => dColore(p) === c).length);
        const puo = s.offerta == null && !(s.rifiutata || [])[seat] && pezzi[0] <= 6 && pezzi[1] <= 6;
        if (puo !== legal.some((a) => a.type === 'offri-patta')) nota('patta', `offerta di patta ${puo ? 'mancante' : 'di troppo'} (pezzi ${pezzi})`);
        if ((s.offerta != null && s.offerta !== seat) !== legal.some((a) => a.type === 'accetta-patta')) nota('patta', 'accetta-patta non corrisponde all’offerta in sospeso');
      },
      dopo(prima, seat, mossa){
        const s = m.state();
        const pezzi = (b, c) => b.filter((p) => dColore(p) === c).length;
        if (mossa.type === 'muovi'){
          const mv = damaGenera(prima.board, seat).mosse.find((x) => J(x.path) === J(mossa.path));
          const atteso = damaEsegui(prima.board, mv);
          if (J(atteso) !== J(s.board)) nota('damiera', `damiera diversa dopo ${J(mossa.path)}`);
          if (pezzi(s.board, seat) !== pezzi(prima.board, seat)) nota('pezzi', 'chi muove ha perso o guadagnato pezzi');
          if (pezzi(prima.board, 1 - seat) - pezzi(s.board, 1 - seat) !== mv.presi.length) nota('pezzi', 'i pezzi presi non tornano');
          if (12 - pezzi(s.board, 1 - seat) !== s.presi[seat]) nota('pezzi', `conto delle prese ${s.presi[seat]} contro ${12 - pezzi(s.board, 1 - seat)}`);
          for (let i = 0; i < 64; i++) if (s.board[i] != null && (Math.floor(i / 8) + i % 8) % 2 !== 1) nota('damiera', `pezzo su una casella chiara (${i})`);
          if (s.board.some((p, i) => (p === 'b' && Math.floor(i / 8) === 7) || (p === 'n' && Math.floor(i / 8) === 0))) nota('damiera', 'pedina in fondo non diventata dama');
          quiete = mv.presi.length || !dDama(prima.board[mv.path[0]]) ? 0 : quiete + 1;
          if (mv.presi.length >= 3) stat.preseLunghe = (stat.preseLunghe || 0) + 1;
          if (mv.valori.some(Boolean)) stat.dameprese = (stat.dameprese || 0) + 1;
          if (mv.presi.length && !dDama(prima.board[mv.path[0]]) && Math.floor(mv.path.at(-1) / 8) === (seat === 0 ? 7 : 0)) stat.damaPrendendo = (stat.damaPrendendo || 0) + 1;
          const altro = 1 - seat, k = `${altro}${s.board.join(',')}`;
          viste.set(k, (viste.get(k) || 0) + 1);
          // fine attesa, secondo le regole: senza pezzi o senza mosse (1.1.9.2), ripetizione (1.1.9.3), 40 mosse (1.1.10)
          let fine = null;
          if (!pezzi(s.board, altro)) fine = 'pezzi';
          else if (!damaGenera(s.board, altro).mosse.length) fine = 'blocco';
          else if (viste.get(k) >= 3) fine = 'ripetizione';
          else if (quiete >= 80) fine = '40-mosse';
          if (fine === '40-mosse' && !(s.board.some((p) => p === 'B') && s.board.some((p) => p === 'N'))) nota('patta', '40 mosse senza una dama per parte');
          const dato = s.phase === 'over' ? s.esito.motivo : null;
          if (fine !== dato) nota('fine', `fine attesa ${fine || 'nessuna'}, motore ${dato || 'nessuna'}`);
          if (dato && dato !== 'ripetizione' && dato !== '40-mosse' && s.esito.vince !== seat) nota('fine', 'vince il posto sbagliato');
          if (dato) stat[`fine:${dato}`] = (stat[`fine:${dato}`] || 0) + 1;
        } else if (mossa.type === 'abbandona' || mossa.type === 'accetta-patta'){
          stat[`fine:${s.esito.motivo}`] = (stat[`fine:${s.esito.motivo}`] || 0) + 1;
        } else if (mossa.type === 'offri-patta') stat.offerte = (stat.offerte || 0) + 1;
      },
      fine(){
        const s = m.state();
        if (s.phase === 'over'){
          const r = m.status().result;
          const v = s.esito.vince;
          if (v != null){
            const pz = [0, 1].map((c) => s.board.filter((p) => dColore(p) === c).length);
            if (pz[v] - pz[1 - v] <= -3 && s.esito.motivo !== 'abbandono') stat.vintaSotto = (stat.vintaSotto || 0) + 1;
          }
          if (r.draw !== (v == null)) nota('risultato', 'risultato incoerente');
          // il computer che patta con molti pezzi in più (40 mosse o ripetizione)
          if (v == null && (s.esito.motivo === 'ripetizione' || s.esito.motivo === '40-mosse')){
            const val = (c) => s.board.reduce((t, p) => t + (dColore(p) === c ? (dDama(p) ? 3 : 1) : 0), 0);
            const d = val(0) - val(1);
            if (Math.abs(d) >= 3){
              const forte = d > 0 ? 0 : 1, chi = ctx.conf.condotte[forte];
              const tav = [7, 6, 5, 4, 3, 2, 1, 0].map((r) => s.board.slice(r * 8, r * 8 + 8).map((x) => x || '.').join('')).join('/');
              if (chi.startsWith('bot')) ctx.notaBot('patta-in-vantaggio', `${chi} pareggia (${s.esito.motivo}) con ${Math.abs(d)} punti di materiale in più (dama = 3) · ${tav}`);
              stat.pattaInVantaggio = (stat.pattaInVantaggio || 0) + 1;
            }
          }
        }
      },
    };
  },
};

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// SCACCHI · Regole FIDE in vigore dal 1° gennaio 2023 (handbook.fide.com/chapter/E012023, letto il 18/12/2026)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const VAL = { P: 100, C: 320, A: 330, T: 500, D: 900, R: 0 };
const sIdx = (nome) => 'abcdefgh'.indexOf(nome[0]) + 8 * (Number(nome[1]) - 1);
/** Scritto da capo: la casa `c` (indice 0-63) è attaccata dal colore `col` ('B' o 'N') sulla scacchiera a sigle? */
function sAttaccata(sc, c, col){
  const f = c % 8, r = Math.floor(c / 8), at = (ff, rr) => (ff >= 0 && ff < 8 && rr >= 0 && rr < 8 ? sc[rr * 8 + ff] : undefined);
  const pr = col === 'B' ? -1 : 1;                                 // il pedone che attacca sta dietro
  if (at(f - 1, r + pr) === col + 'P' || at(f + 1, r + pr) === col + 'P') return true;
  for (const [df, dr] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) if (at(f + df, r + dr) === col + 'C') return true;
  for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) if ((df || dr) && at(f + df, r + dr) === col + 'R') return true;
  for (const [df, dr, tipi] of [[1, 0, 'TD'], [-1, 0, 'TD'], [0, 1, 'TD'], [0, -1, 'TD'], [1, 1, 'AD'], [1, -1, 'AD'], [-1, 1, 'AD'], [-1, -1, 'AD']]){
    for (let k = 1; k < 8; k++){
      const x = at(f + k * df, r + k * dr);
      if (x === undefined) break;
      if (x == null) continue;
      if (x[0] === col && tipi.includes(x[1])) return true;
      break;
    }
  }
  return false;
}
const sReSottoScacco = (sc, col) => { const i = sc.indexOf(col + 'R'); return i >= 0 && sAttaccata(sc, i, col === 'B' ? 'N' : 'B'); };
/** Posizione morta nei casi che la FIDE dà per certi (5.2.2): re contro re, re e un pezzo leggero contro re, soli alfieri sullo stesso colore. */
function sMorta(sc){
  const altri = sc.map((p, i) => [p, i]).filter(([p]) => p && p[1] !== 'R');
  if (!altri.length) return true;
  if (altri.some(([p]) => 'PTD'.includes(p[1]))) return false;
  if (altri.length === 1) return true;                             // un solo cavallo o un solo alfiere
  if (altri.every(([p]) => p[1] === 'A')){ const c = new Set(altri.map(([, i]) => (i % 8 + Math.floor(i / 8)) % 2)); return c.size === 1; }
  return false;
}
/** Il re di chi vince da solo, senza altri pezzi: la FIDE 5.1.2 vuole la patta anche se l'altro abbandona. */
const sSoloRe = (sc, col) => !sc.some((p) => p && p[0] === col && p[1] !== 'R');
const sMateriale = (sc, col) => sc.reduce((t, p) => t + (p && p[0] === col ? VAL[p[1]] : 0), 0);

/** Il campione: negamax con alfa-beta a profondità fissa e prese fino in fondo, sopra le primitive del motore (verificate con perft). */
const S_CENTRO = Array.from({ length: 64 }, (_, c) => { const f = c & 7, r = c >> 3; return 3.5 - Math.max(Math.abs(3.5 - f), Math.abs(3.5 - r)); });
function sValuta(p){
  let v = 0, pesanti = 0;
  for (let c = 0; c < 64; c++){ const x = Math.abs(p.b[c]); if (x > 1 && x < 6) pesanti += [0, 100, 320, 330, 500, 900][x]; }
  const finale = pesanti < 2600;
  for (let c = 0; c < 64; c++){
    const x = p.b[c];
    if (!x) continue;
    const t = Math.abs(x), segno = x > 0 ? 1 : -1, r = c >> 3, av = x > 0 ? r : 7 - r;
    let w = [0, 100, 320, 330, 500, 900, 0][t];
    if (t === 1) w += av * (finale ? 12 : 5) + (S_CENTRO[c] >= 2.5 ? 15 : 0);
    else if (t === 2 || t === 3) w += S_CENTRO[c] * 8;
    else if (t === 5) w += S_CENTRO[c] * 2;
    else if (t === 6) w += finale ? S_CENTRO[c] * 12 : (av === 0 ? 15 : -20 * av);
    v += segno * w;
  }
  return v * p.lato;
}
const S_ORD = (p, ms) => ms.map((m) => [(p.b[mA(m)] ? 10 * Math.abs(p.b[mA(m)]) - Math.abs(p.b[mDa(m)]) + 100 : 0) + (mPromo(m) ? 50 : 0), m]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
function sQuiete(p, alfa, beta, ctx){
  const fermo = sValuta(p);
  if (fermo >= beta || ++ctx.nodi > ctx.tetto) return fermo;
  if (fermo > alfa) alfa = fermo;
  for (const m of S_ORD(p, quasiValide(p, true))){
    const u = fai(p, m);
    if (reLasciato(p)){ disfa(p, m, u); continue; }
    const v = -sQuiete(p, -beta, -alfa, ctx);
    disfa(p, m, u);
    if (v >= beta) return v;
    if (v > alfa) alfa = v;
  }
  return alfa;
}
function sNegamax(p, prof, alfa, beta, piano, ctx){
  if (prof <= 0) return sQuiete(p, alfa, beta, ctx);
  let una = false, meglio = -1e9;
  for (const m of S_ORD(p, quasiValide(p))){
    const u = fai(p, m);
    if (reLasciato(p)){ disfa(p, m, u); continue; }
    una = true;
    const v = -sNegamax(p, prof - 1, -beta, -Math.max(alfa, meglio), piano + 1, ctx);
    disfa(p, m, u);
    if (v > meglio){ meglio = v; if (v >= beta) return v; }
  }
  if (!una) return inScacco(p) ? -100000 + piano : 0;
  return meglio;
}
/** Le mosse di pezzo con il voto del campione. → [{ a, v }] */
function sVoti(s, prof){
  const p = posizione(s), out = [], gia = new Set(s.storia);
  for (const m of S_ORD(p, valideScacchi(p))){
    const u = fai(p, m);
    let v = -sNegamax(p, prof - 1, -1e9, 1e9, 1, { nodi: 0, tetto: 40000 });
    // chi è avanti non ripete e non lascia correre le 50 mosse; chi è sotto cerca la ripetizione
    if (gia.has(chiaveScacchi(p))) v = v > 80 ? v - 200 : v < -80 ? 0 : v;
    if (v > 150 && s.mezze > 60 && p.mezze > 0) v -= (s.mezze - 60);
    disfa(p, m, u);
    out.push({ a: mossaDaNumero(m), v });
  }
  return out.sort((x, y) => y.v - x.v);
}

const SCACCHI = {
  id: 'scacchi', rules: scacchi,
  configurazioni: [
    { nome: 'computer normale contro computer normale', condotte: ['bot:normale', 'bot:normale'], partite: 30, tetto: 1200 },
    { nome: 'computer bravo contro computer bravo', condotte: ['bot:bravo', 'bot:bravo'], partite: 12, tetto: 1200 },
    { nome: 'campione contro computer bravo', condotte: ['campione', 'bot:bravo'], partite: 12, tetto: 1200 },
    { nome: 'computer bravo contro campione', condotte: ['bot:bravo', 'campione'], partite: 12, tetto: 1200 },
    { nome: 'cercatore contro cercatore', condotte: ['cercatore', 'cercatore'], partite: 300, tetto: 3000 },
    { nome: 'ripetitore contro ripetitore', condotte: ['ripetitore', 'ripetitore'], partite: 40, tetto: 3000 },
    { nome: 'cercatore contro campione', condotte: ['cercatore', 'campione'], partite: 20, tetto: 1200 },
  ],
  condotte: {
    bot: (ctx, seat, legal, level) => scacchiBot(ctx.m.view(seat), legal, { level, rnd: ctx.rnd }),
    campione(ctx, seat, legal){
      const s = ctx.m.state(), voti = sVoti(s, 2);
      const top = voti[0].v;
      if (legal.some((a) => a.type === 'accetta-patta') && top < -150) return { type: 'accetta-patta' };
      if (legal.some((a) => a.type === 'patta') && top < -50) return { type: 'patta' };
      if (legal.some((a) => a.type === 'offri-patta') && top < -300 && ctx.rnd() < 0.5) return { type: 'offri-patta' };
      const pari = voti.filter((x) => x.v >= top - 8);
      return scegli(pari, ctx.rnd).a;
    },
    cercatore(ctx, seat, legal){
      const s = ctx.m.state(), r = ctx.rnd;
      const col = seat === 0 ? 'B' : 'N';
      if (legal.some((a) => a.type === 'patta') && r() < 0.2) return { type: 'patta' };
      if (legal.some((a) => a.type === 'accetta-patta') && r() < 0.2) return { type: 'accetta-patta' };
      if (legal.some((a) => a.type === 'offri-patta') && r() < 0.03) return { type: 'offri-patta' };
      // abbandona apposta quando l'altro ha solo il re (FIDE 5.1.2), e di rado negli altri casi
      if (sSoloRe(s.scacchiera, col === 'B' ? 'N' : 'B') && r() < 0.05) return { type: 'abbandona' };
      if (r() < 0.0005) return { type: 'abbandona' };
      const pezzi = legal.filter((a) => a.type === 'muovi');
      if (!pezzi.length) return legal[0];
      return pesata(pezzi.map((a) => {
        const id = sIdx(a.da), ia = sIdx(a.a), da = s.scacchiera[id];
        let w = 1;
        if (da?.[1] === 'R' && Math.abs(ia - id) === 2) w += 40;                     // arrocco
        if (da?.[1] === 'P' && a.a === s.varco) w += 60;                              // presa al varco
        if (a.promo) w += a.promo === 'D' ? 20 : 25;                                  // promozioni, anche minori
        if (s.scacchiera[ia]) w += 3;
        if (da?.[1] === 'P') w += 1;
        return [a, w];
      }), r);
    },
    ripetitore(ctx, seat, legal){
      const s = ctx.m.state(), r = ctx.rnd;
      if (legal.some((a) => a.type === 'patta') && r() < 0.25) return { type: 'patta' };
      const pezzi = legal.filter((a) => a.type === 'muovi');
      if (!pezzi.length) return legal[0];
      const gia = new Set(s.storia);
      const tornano = pezzi.filter((a) => { const t = scacchi.apply(s, seat, a); return gia.has(t.storia.at(-1)); });
      if (tornano.length && r() < 0.85) return scegli(tornano, r);
      // senza pedoni e senza prese per arrivare alle 50 e alle 75 mosse
      const quiete = pezzi.filter((a) => { const i = 'abcdefgh'.indexOf(a.da[0]) + 8 * (a.da[1] - 1), ia = 'abcdefgh'.indexOf(a.a[0]) + 8 * (a.a[1] - 1); return s.scacchiera[i]?.[1] !== 'P' && !s.scacchiera[ia]; });
      return quiete.length && r() < 0.8 ? scegli(quiete, r) : scegli(pezzi, r);
    },
  },
  controllo(ctx){
    const { m, nota, stat } = ctx;
    // conti indipendenti: posizioni dalla mossa irreversibile, mezze mosse senza pedoni né prese
    const chiave = (s, legal) => {
      const ep = s.varco && legal.some((a) => a.type === 'muovi' && a.a === s.varco && s.scacchiera['abcdefgh'.indexOf(a.da[0]) + 8 * (a.da[1] - 1)]?.[1] === 'P') ? s.varco : '-';
      return `${s.scacchiera.map((x) => x || '..').join('')}|${s.turn}|${J(s.arrocco)}|${ep}`;
    };
    let storia = [chiave(m.state(), m.legal(m.state().turn))], mezze = 0;
    return {
      prima(seat, legal){
        const s = m.state(), col = seat === 0 ? 'B' : 'N';
        const muove = legal.filter((a) => a.type === 'muovi');
        if (!muove.length) nota('senza-mosse', 'partita aperta senza mosse di pezzo');
        // ogni mossa offerta non lascia il re sotto scacco (controllo scritto qui): sempre sotto scacco, a campione negli altri casi
        if (s.scacco || ctx.rndControllo() < 0.08) for (const a of muove){
          const t = scacchi.apply(s, seat, a);
          if (sReSottoScacco(t.scacchiera, col)) nota('scacco', `la mossa ${J(a)} lascia il re sotto scacco`);
        }
        const tre = storia.filter((k) => k === storia.at(-1)).length >= 3, cinquanta = mezze >= 100;
        if ((tre || cinquanta) !== legal.some((a) => a.type === 'patta')) nota('patta', `richiesta di patta ${tre || cinquanta ? 'mancante' : 'di troppo'} (ripetizioni ${storia.filter((k) => k === storia.at(-1)).length}, mezze ${mezze})`);
        if (!legal.some((a) => a.type === 'abbandona')) nota('abbandono', 'manca l’abbandono');
      },
      dopo(prima, seat, mossa){
        const s = m.state(), col = seat === 0 ? 'B' : 'N', altro = col === 'B' ? 'N' : 'B';
        if (mossa.type === 'muovi'){
          const i = 'abcdefgh'.indexOf(mossa.da[0]) + 8 * (mossa.da[1] - 1), ia = 'abcdefgh'.indexOf(mossa.a[0]) + 8 * (mossa.a[1] - 1);
          const pz = prima.scacchiera[i], presa = prima.scacchiera[ia] || (pz[1] === 'P' && mossa.a === prima.varco);
          mezze = pz[1] === 'P' || presa ? 0 : mezze + 1;
          if (mezze !== s.mezze) nota('50-mosse', `contatore ${s.mezze}, atteso ${mezze}`);
          if (pz[1] === 'R' && Math.abs(ia - i) === 2) stat.arrocchi = (stat.arrocchi || 0) + 1;
          if (pz[1] === 'P' && mossa.a === prima.varco && !prima.scacchiera[ia]) stat.varco = (stat.varco || 0) + 1;
          if (mossa.promo && mossa.promo !== 'D') stat.promoMinori = (stat.promoMinori || 0) + 1;
          // invarianti: un re a testa, niente pedoni sulla prima e sull'ottava traversa, al più 16 pezzi
          for (const c of ['B', 'N']){
            if (s.scacchiera.filter((x) => x === c + 'R').length !== 1) nota('pezzi', `il ${c} non ha un re solo`);
            if (s.scacchiera.filter((x) => x && x[0] === c).length > 16) nota('pezzi', 'più di 16 pezzi');
            if (s.scacchiera.filter((x) => x === c + 'P').length > 8) nota('pezzi', 'più di 8 pedoni');
          }
          if (s.scacchiera.some((x, k) => x?.[1] === 'P' && (k < 8 || k >= 56))) nota('pezzi', 'pedone sulla prima o sull’ultima traversa');
          if (sReSottoScacco(s.scacchiera, col)) nota('scacco', 'chi ha mosso ha il re sotto scacco');
          const contaPrima = prima.scacchiera.filter((x) => x && x[0] === altro).length, contaDopo = s.scacchiera.filter((x) => x && x[0] === altro).length;
          if (contaPrima - contaDopo !== (presa ? 1 : 0)) nota('pezzi', 'pezzi dell’altro spariti o comparsi');
          // fine attesa
          const legalAltro = s.phase === 'play' ? m.legal(s.turn) : scacchi.legal({ ...s, phase: 'play', esito: null }, 1 - seat);
          const muoveAltro = legalAltro.filter((a) => a.type === 'muovi');
          if (pz[1] === 'P' || presa) storia = [];
          storia.push(chiave({ ...s, turn: 1 - seat }, legalAltro));
          const rip = storia.filter((k) => k === storia.at(-1)).length;
          const scacco = sReSottoScacco(s.scacchiera, altro);
          let fine = null;
          if (!muoveAltro.length) fine = scacco ? 'matto' : 'stallo';
          else if (sMorta(s.scacchiera)) fine = 'materiale';
          else if (rip >= 5) fine = 'ripetizione';
          else if (mezze >= 150) fine = '50-mosse';
          const dato = s.phase === 'over' ? s.esito.motivo : null;
          if (fine !== dato) nota('fine', `fine attesa ${fine || 'nessuna'}, motore ${dato || 'nessuna'} dopo ${s.mosse.at(-1)}`);
          if (dato === 'matto' && s.esito.vince !== seat) nota('fine', 'il matto non vince');
          if (Boolean(scacco) !== Boolean(s.scacco) && s.phase === 'play') nota('scacco', 'lo scacco nella vista non corrisponde');
          if (dato) stat[`fine:${dato}`] = (stat[`fine:${dato}`] || 0) + 1;
          // il computer: matto in una lasciato, stallo dato con molto materiale in più
          const chi = ctx.conf.condotte[seat];
          if (chi.startsWith('bot') && chi !== 'bot:facile' && dato == null){
            const voti = sVoti(prima, 2), mio = voti.find((x) => J(x.a) === J(mossa));
            // svista: la mossa scelta perde almeno 300 centesimi rispetto alla migliore e non tiene un vantaggio netto
            if (mio && voti[0].v - mio.v >= 300 && mio.v < 200 && voti[0].v < 50000) ctx.notaBot('svista', `${chi} gioca ${s.mosse.at(-1)} (voto ${mio.v}) invece di ${J(voti[0].a)} (voto ${voti[0].v}): perde almeno ${voti[0].v - mio.v} centesimi`);
          }
          if (chi.startsWith('bot')){
            const legalPrima = scacchi.legal(prima, seat).filter((a) => a.type === 'muovi');
            if (dato !== 'matto'){
              const matto = legalPrima.find((a) => { const t = scacchi.apply(prima, seat, a); return t.phase === 'over' && t.esito.motivo === 'matto'; });
              if (matto) ctx.notaBot('matto-in-una-mancato', `${chi}: poteva dare matto con ${J(matto)}, ha giocato ${s.mosse.at(-1)}`);
            }
            if (dato === 'stallo' && sMateriale(s.scacchiera, col) - sMateriale(s.scacchiera, altro) >= 300) ctx.notaBot('stallo-in-vantaggio', `${chi} dà stallo con ${sMateriale(s.scacchiera, col) - sMateriale(s.scacchiera, altro)} centesimi di materiale in più`);
          }
        } else {
          if (s.phase === 'over') stat[`fine:${s.esito.motivo}`] = (stat[`fine:${s.esito.motivo}`] || 0) + 1;
          if (mossa.type === 'abbandona'){
            // FIDE 5.1.2: se chi resta non può dare matto con nessuna serie di mosse, è patta. Caso certo: ha solo il re.
            if (sSoloRe(prima.scacchiera, altro)){
              stat.abbandonoControSoloRe = (stat.abbandonoControSoloRe || 0) + 1;
              if (s.esito.vince != null) nota('abbandono', 'abbandono contro il solo re: la FIDE 5.1.2 dà la patta, il motore dà la vittoria');
            }
          }
          if (mossa.type === 'patta') stat[`richiesta:${s.esito.motivo}`] = (stat[`richiesta:${s.esito.motivo}`] || 0) + 1;
          if (mossa.type === 'accetta-patta' && prima.mosse.length < 2) stat.accordoPrimaDelleMosse = (stat.accordoPrimaDelleMosse || 0) + 1;
        }
      },
      fine(){
        const s = m.state();
        if (s.phase !== 'over') return;
        const v = s.esito.vince;
        if (v == null && ['ripetizione', '50-mosse'].includes(s.esito.motivo)){
          const d = sMateriale(s.scacchiera, 'B') - sMateriale(s.scacchiera, 'N');
          if (Math.abs(d) >= 500){
            const forte = d > 0 ? 0 : 1, chi = ctx.conf.condotte[forte];
            stat.pattaInVantaggio = (stat.pattaInVantaggio || 0) + 1;
            const fen = [7, 6, 5, 4, 3, 2, 1, 0].map((r) => s.scacchiera.slice(r * 8, r * 8 + 8).map((x) => (x ? (x[0] === 'B' ? x[1] : x[1].toLowerCase()) : '.')).join('')).join('/');
            if (chi.startsWith('bot')) ctx.notaBot('patta-in-vantaggio', `${chi} pareggia (${s.esito.motivo}${s.esito.automatica ? ', automatica' : ''}${s.esito.richiesta != null ? `, chiesta dal posto ${s.esito.richiesta}` : ''}) con ${Math.abs(d)} centesimi in più dopo ${s.mosse.length} mezze mosse · ${fen} · ultime ${s.mosse.slice(-12).join(' ')}`);
          }
        }
      },
    };
  },
  /** perft: i conteggi noti delle posizioni standard (chessprogramming.org, «Perft Results»), dal motore e da apply. */
  perft(){
    const casi = [
      ['iniziale', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902, 197281]],
      ['Kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
      ['posizione 3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238, 674624]],
      ['posizione 4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467, 422333]],
      ['posizione 4 a specchio', 'r2q1rk1/pP1p2pp/Q4n2/bbp1p3/Np6/1B3NBn/pPPP1PPP/R3K2R b KQ - 0 1', [6, 264, 9467, 422333]],
      ['posizione 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
      ['posizione 6', 'r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890]],
    ];
    const out = [];
    for (const [nome, fen, attesi] of casi){
      const s = statoDaFen(fen);
      attesi.forEach((n, k) => { const x = perftMotore(s, k + 1); out.push({ nome, prof: k + 1, atteso: n, motore: x, ok: x === n }); });
      // lo stesso conteggio passando da legal e apply (lo stato vero: diritti di arrocco, varco, turno)
      const perApply = (st, d) => { if (d === 0) return 1; let t = 0; for (const a of scacchi.legal(st, st.turn)){ if (a.type !== 'muovi') continue; t += d === 1 ? 1 : perApply(scacchi.apply(st, st.turn, a), d - 1); } return t; };
      const d = Math.min(attesi.length, nome === 'posizione 3' ? 4 : 3);
      const x = perApply(s, d);
      out.push({ nome: `${nome} (apply)`, prof: d, atteso: attesi[d - 1], motore: x, ok: x === attesi[d - 1] });
    }
    return out;
  },
};

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// BACKGAMMON · USBGF «How to play», bkgm.com rules e FAQ, WBGF Tournament Rules 2.1, USBGF Ruling Guide 2025
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** La posizione nei numeri propri di `posto`: mia[q] (q = passi per uscire, 25 = barra, 0 = fuori), sua[q] sulla mia punta q. */
function bgPropria(s, posto){
  const mia = new Array(26).fill(0), sua = new Array(26).fill(0);
  s.punte.forEach((p, i) => { if (!p.n) return; const q = posto === 0 ? i + 1 : 24 - i; (p.posto === posto ? mia : sua)[q] = p.n; });
  mia[25] = s.barra[posto]; mia[0] = s.fuori[posto]; sua[0] = s.barra[1 - posto];
  return { mia, sua };
}
/** Una mossa di un dado, dalle regole: dalla barra prima di tutto; punta aperta; uscita solo con tutte in casa, dado
 *  esatto o, se più alto, solo dalla punta più alta occupata. → nuova posizione o null. */
function bgUnDado(pos, q, d){
  const { mia, sua } = pos;
  if (!mia[q] || (mia[25] && q !== 25)) return null;
  const t = q - d;
  if (t >= 1){
    if (sua[t] >= 2) return null;
    const m2 = mia.slice(), s2 = sua.slice();
    m2[q]--; m2[t]++;
    let colpo = 0;
    if (s2[t] === 1){ s2[t] = 0; s2[0]++; colpo = 1; }
    return { mia: m2, sua: s2, colpo };
  }
  for (let x = 7; x <= 25; x++) if (mia[x]) return null;
  if (t < 0) for (let x = q + 1; x <= 6; x++) if (mia[x]) return null;
  const m2 = mia.slice(); m2[q]--; m2[0]++;
  return { mia: m2, sua: sua.slice(), colpo: 0 };
}
/** Tutti i modi di giocare i dadi (ogni ordine), con la regola del massimo e del dado più alto. → [{ mosse:[[q,d]…], fine, colpi }] */
function bgSequenze(pos, dadi){
  const tutte = [];
  const giro = (p, resto, fatte, colpi) => {
    let mosso = false;
    const provati = new Set();
    for (let k = 0; k < resto.length; k++){
      const d = resto[k];
      if (provati.has(d)) continue;
      provati.add(d);
      for (let q = 25; q >= 1; q--){
        const n = bgUnDado(p, q, d);
        if (!n) continue;
        mosso = true;
        giro(n, [...resto.slice(0, k), ...resto.slice(k + 1)], [...fatte, [q, d]], colpi + n.colpo);
      }
    }
    if (!mosso) tutte.push({ mosse: fatte, fine: p, colpi });
  };
  giro(pos, dadi, [], 0);
  const max = Math.max(...tutte.map((x) => x.mosse.length));
  let buone = tutte.filter((x) => x.mosse.length === max);
  if (max === 1 && dadi.length === 2 && dadi[0] !== dadi[1]){
    const alto = Math.max(...dadi);
    if (buone.some((x) => x.mosse[0][1] === alto)) buone = buone.filter((x) => x.mosse[0][1] === alto);
  }
  return max ? buone : [];
}
const bgComune = (posto, q) => (q === 25 ? 'barra' : posto === 0 ? q : 25 - q);
function bgPip(pos){ let t = 0; for (let q = 1; q <= 25; q++) t += pos.mia[q] * q; return t; }
function bgPipSuo(pos){ let t = pos.sua[0] * 25; for (let q = 1; q <= 24; q++) t += pos.sua[q] * (25 - q); return t; }
/** Il voto del campione: corsa, punte fatte, primi, ancore, rischio delle pedine sole (colpi diretti e indiretti). */
function bgVoto(pos){
  const { mia, sua } = pos;
  let miaLontana = mia[25] ? 25 : 0, suaIndietro = sua[0] ? 0 : 25;
  for (let q = 1; q <= 24; q++){ if (mia[q]) miaLontana = Math.max(miaLontana, q); if (sua[q]) suaIndietro = Math.min(suaIndietro, q); }
  const pipMio = bgPip(pos), pipSuo = bgPipSuo(pos);
  let v = (pipSuo - pipMio) * 1.0 + mia[0] * 3;
  if (miaLontana <= suaIndietro){
    let fuoriCasa = 0, spreco = 0;
    for (let q = 7; q <= 24; q++) fuoriCasa += mia[q] * (q - 6);
    for (let q = 1; q <= 6; q++) spreco += mia[q] > 3 ? mia[q] - 3 : 0;
    return v + mia[0] * 12 - fuoriCasa * 1.5 - spreco;
  }
  let fila = 0;
  for (let q = 1; q <= 24; q++){
    if (mia[q] >= 2){
      v += 3 + (q <= 6 ? 3 : 0) + (q >= 4 && q <= 8 ? 3 : 0) + (q >= 18 && q <= 21 ? 3 : 0);
      fila++; if (fila >= 3) v += fila * 2;
    } else fila = 0;
  }
  let casa = 0; for (let q = 1; q <= 6; q++) if (mia[q] >= 2) casa++;
  v += sua[0] * (6 + casa * 3) - mia[25] * 8;
  // pedine sole: quante combinazioni dei 36 lanci le colpiscono, per quanto costano
  for (let q = 1; q <= 24; q++){
    if (mia[q] !== 1) continue;
    let colpi = 0;
    for (let r = 0; r < q; r++){
      if (!(r === 0 ? sua[0] : sua[r])) continue;
      const dist = q - r;
      colpi += dist <= 6 ? 11 : dist <= 12 ? 3 : dist <= 24 ? 1 : 0;
    }
    v -= Math.min(36, colpi) / 36 * (q + 8);
  }
  return v;
}
function bgProb(s, posto){
  const pos = bgPropria(s, posto), mio = bgPip(pos), suo = bgPipSuo(pos);
  let miaLontana = pos.mia[25] ? 25 : 0, suaIndietro = pos.sua[0] ? 0 : 25;
  for (let q = 1; q <= 24; q++){ if (pos.mia[q]) miaLontana = Math.max(miaLontana, q); if (pos.sua[q]) suaIndietro = Math.min(suaIndietro, q); }
  const z = miaLontana <= suaIndietro ? (suo - mio + 4) / (1.4 * Math.sqrt(mio + suo + 1)) : bgVoto(pos) / 30;
  return 1 / (1 + Math.exp(-1.7 * z));
}

const BACKGAMMON = {
  id: 'backgammon', rules: backgammon,
  senzaTurno: (s) => s.phase === 'riepilogo',
  configurazioni: [
    { nome: 'computer normale contro computer normale, ai 5 punti', condotte: ['bot:normale', 'bot:normale'], options: { punti: 5 }, partite: 40 },
    { nome: 'computer bravo contro computer facile, ai 3 punti', condotte: ['bot:bravo', 'bot:facile'], options: { punti: 3 }, partite: 40 },
    { nome: 'computer bravo contro computer bravo, una partita', condotte: ['bot:bravo', 'bot:bravo'], options: { punti: 1 }, partite: 60 },
    { nome: 'campione contro computer bravo, ai 5 punti', condotte: ['campione', 'bot:bravo'], options: { punti: 5 }, partite: 40 },
    { nome: 'campione contro campione, ai 5 punti senza raddoppio', condotte: ['campione', 'campione'], options: { punti: 5, raddoppio: 'no' }, partite: 30 },
    { nome: 'cercatore contro cercatore, ai 5 punti', condotte: ['cercatore', 'cercatore'], options: { punti: 5 }, partite: 200, tetto: 60000 },
    { nome: 'cercatore contro computer normale, ai 3 punti', condotte: ['cercatore', 'bot:normale'], options: { punti: 3 }, partite: 100, tetto: 60000 },
  ],
  condotte: {
    bot: (ctx, seat, legal, level) => backgammonBot(ctx.m.view(seat), legal, { level, rnd: ctx.rnd }),
    campione(ctx, seat, legal){
      const s = ctx.m.state(), di = (t) => legal.find((a) => a.type === t);
      if (di('raddoppia')){
        const p = bgProb(s, seat), dietroCrawford = s.punteggio[1 - seat] === s.options.punti - 1;
        return dietroCrawford || (p >= 0.68 && p <= 0.92) ? di('raddoppia') : di('lancia');
      }
      if (di('accetta')){
        const p = 1 - bgProb(s, 1 - seat);
        return s.punteggio[1 - seat] + (s.cubo?.valore || 1) >= s.options.punti || p >= 0.25 ? di('accetta') : di('rifiuta');
      }
      if (legal[0].type !== 'muovi') return legal[0];
      const seq = bgSequenze(bgPropria(s, seat), s.resto);
      let top = -Infinity, best = null;
      for (const x of seq){ const v = bgVoto(x.fine) + ctx.rnd() * 0.01; if (v > top){ top = v; best = x; } }
      const [q, d] = best.mosse[0];
      return { type: 'muovi', da: bgComune(seat, q), dado: d };
    },
    cercatore(ctx, seat, legal){
      const s = ctx.m.state(), r = ctx.rnd, di = (t) => legal.find((a) => a.type === t);
      if (di('raddoppia')) return r() < 0.35 ? di('raddoppia') : di('lancia');
      if (di('accetta')) return r() < 0.6 ? di('accetta') : di('rifiuta');
      if (legal[0].type !== 'muovi') return legal[0];
      // colpisce quando può, lascia pedine sole, esce con il dado più alto: barra, rientri, gammon e backgammon
      const seq = bgSequenze(bgPropria(s, seat), s.resto);
      const x = pesata(seq.map((x) => [x, 1 + x.colpi * 6 + (x.fine.mia[0] - s.fuori[seat]) * 2]), r);
      const [q, d] = x.mosse[0];
      return { type: 'muovi', da: bgComune(seat, q), dado: d };
    },
  },
  controllo(ctx){
    const { m, nota, stat } = ctx;
    const o = m.options, conDado = o.raddoppio !== 'no' && o.punti > 1;
    let crawfordFatta = false, crawfordOra = false, punteggio = [0, 0], cubo = 1, padrone = null, dadiUsati = 0, partite = 0, turnoBot = null;
    const inizioPartita = () => {
      partite++;
      crawfordOra = conDado && punteggio.some((p) => p === o.punti - 1) && !crawfordFatta;
      if (crawfordOra) crawfordFatta = true;
      cubo = 1; padrone = null;
      const s = m.state();
      if (Boolean(s.crawford) !== crawfordOra) nota('crawford', `partita ${partite}: Crawford ${crawfordOra ? 'attesa' : 'non attesa'}, motore ${s.crawford}`);
    };
    inizioPartita();
    return {
      prima(seat, legal){
        const s = m.state();
        // pedine: 15 a testa tra punte, barra e fuori; mai due colori sulla stessa punta
        for (const posto of [0, 1]){
          const n = s.punte.reduce((t, p) => t + (p.posto === posto ? p.n : 0), 0) + s.barra[posto] + s.fuori[posto];
          if (n !== 15) nota('pedine', `il posto ${posto} ha ${n} pedine`);
        }
        if (s.punte.some((p) => (p.n > 0) !== (p.posto != null) || p.n < 0)) nota('pedine', 'punta incoerente');
        if (s.phase === 'mossa' && !s.mosse.length && ctx.conf.condotte[seat].startsWith('bot') && ctx.conf.condotte[seat] !== 'bot:facile'){
          const pos = bgPropria(s, seat);
          let alto = pos.mia[25] ? 25 : 0, basso = pos.sua[0] ? 0 : 25;
          for (let q = 1; q <= 24; q++){ if (pos.mia[q]) alto = Math.max(alto, q); if (pos.sua[q]) basso = Math.min(basso, q); }
          const seq0 = bgSequenze(pos, s.resto);
          turnoBot = alto <= basso && seq0.length ? { seat, fuori: s.fuori[seat], max: Math.max(...seq0.map((x) => x.fine.mia[0])) - s.fuori[seat], dadi: s.resto.slice() } : null;
        }
        if (s.phase === 'mossa'){
          const seq = bgSequenze(bgPropria(s, seat), s.resto);
          const attese = [...new Set(seq.map((x) => J({ type: 'muovi', da: bgComune(seat, x.mosse[0][0]), dado: x.mosse[0][1] })))].sort();
          const date = legal.filter((a) => a.type === 'muovi').map(J).sort();
          if (J(attese) !== J(date)) nota('mosse', `dadi ${s.resto}: attese ${attese.join(' ')} · motore ${date.join(' ')}`);
          if (!attese.length && !(legal.length === 1 && legal[0].type === 'passa')) nota('mosse', 'senza mosse ma «passa» non è l’unica mossa');
          if (s.resto.length === 4 && seq.length && seq[0].mosse.length < 4) stat.doppiNonInteri = (stat.doppiNonInteri || 0) + 1;
          if (s.resto.length === 2 && s.resto[0] !== s.resto[1] && seq.length && seq[0].mosse.length === 1) stat.unDadoSolo = (stat.unDadoSolo || 0) + 1;
        }
        if (s.phase === 'lancio'){
          const puo = conDado && !crawfordOra && (padrone == null || padrone === seat) && punteggio[seat] + cubo < o.punti;
          if (puo !== legal.some((a) => a.type === 'raddoppia')) nota('raddoppio', `raddoppio ${puo ? 'mancante' : 'di troppo'} (cubo ${cubo} di ${padrone}, punteggio ${punteggio}, Crawford ${crawfordOra})`);
        }
      },
      dopo(prima, seat, mossa){
        const s = m.state();
        if (mossa.type === 'lancia'){
          const n = prima.phase === 'apertura' ? 1 : 2;
          const attesi = Array.from({ length: n }, (_, k) => Number(prima.dadi[(prima.i + k) % prima.dadi.length]));
          const usciti = prima.phase === 'apertura' ? [s.apertura.lanci[seat] ?? s.last.dadi[0]] : s.lancio;
          if (J(attesi) !== J(usciti)) nota('dadi', `dadi ${usciti} invece di ${attesi}`);
          dadiUsati += n;
          if (prima.i + n > prima.dadi.length) stat.dadiRiciclati = (stat.dadiRiciclati || 0) + 1;
        }
        if (mossa.type === 'raddoppia'){ stat.raddoppi = (stat.raddoppi || 0) + 1; }
        if (mossa.type === 'accetta'){ cubo *= 2; padrone = seat; if ((s.cubo?.valore || 1) !== cubo || s.cubo.di !== seat) nota('raddoppio', 'il dado non vale il doppio o non passa a chi accetta'); stat.cuboMax = Math.max(stat.cuboMax || 1, cubo); }
        if (mossa.type === 'muovi' && s.mosse.at(-1)?.colpita) stat.colpite = (stat.colpite || 0) + 1;
        if (turnoBot && turnoBot.seat === seat && (s.turn !== seat || s.phase !== 'mossa')){
          const fatte = s.fuori[seat] - turnoBot.fuori;
          if (fatte < turnoBot.max) ctx.notaBot('uscita-mancata', `${ctx.conf.condotte[seat]} nella corsa con ${turnoBot.dadi}: esce con ${fatte} pedine, ne poteva togliere ${turnoBot.max}`);
          turnoBot = null;
        }
        const finita = (prima.phase !== 'riepilogo' && prima.phase !== 'over') && (s.phase === 'riepilogo' || s.phase === 'over');
        if (finita){
          const e = s.esito;
          let valore;
          if (mossa.type === 'rifiuta'){ valore = cubo; if (e.tipo !== 'rifiuto' || e.vincitore !== 1 - seat) nota('fine', 'rifiuto non chiuso per chi ha raddoppiato'); }
          else {
            const perde = 1 - seat, f = s.fuori[perde];
            let tipo = 1;
            if (!f){
              tipo = 2;
              const pos = bgPropria(s, perde);
              if (pos.mia[25] || [19, 20, 21, 22, 23, 24].some((q) => pos.mia[q])) tipo = 3;
            }
            if (s.fuori[seat] !== 15) nota('fine', 'la partita finisce senza 15 pedine fuori');
            valore = tipo * cubo;
            if (e.base !== tipo) nota('fine', `tipo di vittoria ${e.base}, atteso ${tipo}`);
            stat[`tipo:${tipo}`] = (stat[`tipo:${tipo}`] || 0) + 1;
          }
          if (e.valore !== valore) nota('fine', `valore ${e.valore}, atteso ${valore}`);
          punteggio[e.vincitore] += valore;
          if (J(punteggio) !== J(s.punteggio)) nota('punteggio', `punteggio ${s.punteggio}, atteso ${punteggio}`);
          if ((s.phase === 'over') !== punteggio.some((p) => p >= o.punti)) nota('fine', 'l’incontro finisce (o continua) al punteggio sbagliato');
        }
        if (prima.phase === 'riepilogo' && mossa.type === 'avanti') inizioPartita();
        if (s.phase === 'over') stat.dadi = Math.max(stat.dadi || 0, s.i);
      },
      fine(){ stat.partiteIncontro = (stat.partiteIncontro || 0) + partite; },
    };
  },
};

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// DOMINO · pagat, Draw Dominoes e Block Dominoes (rilette il 18/12/2026)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const dNum = (t) => [Number(t[0]), Number(t[2])];
const dPunti = (t) => Number(t[0]) + Number(t[2]);
/** pagat: «2 players get 7 tiles each, 3 players get 7 tiles each, 4 players get 6 tiles each» (Draw); 7, 5, 5 (Block). */
const DOMINO_A_TESTA = { pesca: { 2: 7, 3: 7, 4: 6 }, blocco: { 2: 7, 3: 5, 4: 5 } };
function dominoMosse(s, seat){
  const e = s.fila.length ? [s.fila[0].a, s.fila.at(-1).b] : null, out = [];
  for (const t of s.mani[seat]){
    if (s.apertura && !s.fila.length && t !== s.apertura) continue;
    if (!e){ out.push({ type: 'gioca', tessera: t, lato: 'dx' }); continue; }
    const [x, y] = dNum(t), sx = x === e[0] || y === e[0], dx = x === e[1] || y === e[1];
    if (sx && dx && e[0] === e[1]) out.push({ type: 'gioca', tessera: t, lato: 'dx' });
    else { if (sx) out.push({ type: 'gioca', tessera: t, lato: 'sx' }); if (dx) out.push({ type: 'gioca', tessera: t, lato: 'dx' }); }
  }
  if (s.options.gioco === 'pesca' && s.fila.length && s.mucchio.length > 2) out.push({ type: 'pesca' });
  if (!out.length) out.push({ type: 'passa' });
  return out;
}
function dominoVoto(view, a){
  const resto = view.mano.filter((t) => t !== a.tessera);
  if (!resto.length) return 1e6;
  const e = view.estremi, [x, y] = dNum(a.tessera);
  let fine;
  if (!e) fine = [x, y];
  else if (a.lato === 'sx') fine = [x === e[0] ? y : x, e[1]];
  else fine = [e[0], x === e[1] ? y : x];
  let v = dPunti(a.tessera) * 1.2 + (x === y ? 6 : 0);
  v += new Set(resto.flatMap(dNum)).size * 1.5;
  if (!resto.some((t) => dNum(t).some((n) => fine.includes(n)))) v -= 10;
  const dopo = (view.seat + 1) % view.seats;
  if (fine.every((n) => (view.passi[dopo] || []).includes(n))) v += 12 + (view.quante[dopo] <= 2 ? 10 : 0);
  return v;
}

const DOMINO = {
  id: 'domino', rules: domino,
  senzaTurno: (s) => s.phase === 'riepilogo',
  configurazioni: [
    ...[2, 3, 4].flatMap((n) => [
      { nome: `computer normale in ${n}, con la pesca`, seats: n, condotte: Array(n).fill('bot:normale'), options: { gioco: 'pesca' }, partite: 60 },
      { nome: `computer bravo in ${n}, a blocco`, seats: n, condotte: Array(n).fill('bot:bravo'), options: { gioco: 'blocco', punti: 61 }, partite: 60 },
      { nome: `campione contro computer bravo in ${n}, con la pesca e il doppio più alto`, seats: n, condotte: ['campione', ...Array(n - 1).fill('bot:bravo')], options: { gioco: 'pesca', apertura: 'doppio' }, partite: 40 },
      { nome: `cercatori in ${n}, con la pesca`, seats: n, condotte: Array(n).fill('cercatore'), options: { gioco: 'pesca', punti: 50 }, partite: 120 },
      { nome: `cercatori in ${n}, a blocco`, seats: n, condotte: Array(n).fill('cercatore'), options: { gioco: 'blocco', punti: 50, apertura: 'doppio' }, partite: 80 },
    ]),
  ],
  condotte: {
    bot: (ctx, seat, legal, level) => dominoBot(ctx.m.view(seat), legal, { level, rnd: ctx.rnd }),
    campione(ctx, seat, legal){
      const view = ctx.m.view(seat), gioca = legal.filter((a) => a.type === 'gioca');
      if (!gioca.length) return legal[0];
      let top = -Infinity, best = gioca[0];
      for (const a of gioca){ const v = dominoVoto(view, a) + ctx.rnd() * 0.01; if (v > top){ top = v; best = a; } }
      return best;
    },
    cercatore(ctx, seat, legal){
      const r = ctx.rnd;
      // pesca anche quando potrebbe giocare (pagat lo permette): mucchio vuoto fino alla riserva, mani bloccate
      if (legal.some((a) => a.type === 'pesca') && r() < 0.35) return { type: 'pesca' };
      return scegli(legal, r);
    },
  },
  controllo(ctx){
    const { m, nota, stat } = ctx;
    const n = ctx.seats, o = m.options;
    let punti = Array(n).fill(0), primo = null, passiDiFila = 0;
    const inizioMano = () => {
      const s = m.state(), attese = DOMINO_A_TESTA[o.gioco][n];
      const date = s.mani.map((x) => x.length);
      if (date.some((x) => x !== attese)) nota('distribuzione', `${o.gioco === 'pesca' ? 'con la pesca' : 'a blocco'} in ${n}: ${date[0]} tessere a testa, pagat ne dà ${attese}`);
      if (primo != null && s.primo !== (primo + 1) % n) nota('turno', `la mano dopo la comincia ${s.primo}, attesa ${(primo + 1) % n}`);
      primo = s.primo;
      passiDiFila = 0;
    };
    inizioMano();
    return {
      prima(seat, legal){
        const s = m.state();
        if (s.phase !== 'gioco') return;
        // 28 tessere tutte diverse tra mani, fila e mucchio
        const tutte = [...s.mani.flat(), ...s.fila.map((x) => x.tessera), ...s.mucchio];
        if (tutte.length !== 28 || new Set(tutte).size !== 28) nota('tessere', `${tutte.length} tessere, ${new Set(tutte).size} diverse`);
        for (let i = 0; i < s.fila.length; i++){
          const f = s.fila[i];
          if (J([f.a, f.b].sort()) !== J(dNum(f.tessera).sort())) nota('fila', `tessera ${f.tessera} scritta ${f.a}-${f.b}`);
          if (i && s.fila[i - 1].b !== f.a) nota('fila', `la fila non combacia alla tessera ${i}`);
        }
        const attese = dominoMosse(s, seat).map(J).sort(), date = legal.map(J).sort();
        if (J(attese) !== J(date)) nota('mosse', `attese ${attese.join(' ')} · motore ${date.join(' ')}`);
      },
      dopo(prima, seat, mossa){
        const s = m.state();
        if (mossa.type === 'avanti'){ inizioMano(); return; }
        if (mossa.type === 'passa') passiDiFila++; else passiDiFila = 0;
        if (mossa.type === 'pesca') stat.pescate = (stat.pescate || 0) + 1;
        if (mossa.type === 'pesca' && dominoMosse(prima, seat).some((a) => a.type === 'gioca')) stat.pescaConTesseraBuona = (stat.pescaConTesseraBuona || 0) + 1;
        if (passiDiFila >= n && s.phase === 'gioco') nota('stallo', `${passiDiFila} «passo» di fila e la mano non finisce`);
        if (prima.phase === 'gioco' && s.phase !== 'gioco'){
          // fine della mano: chi ha chiuso, o nessuno può più giocare né pescare
          const chiuso = s.mani.some((x) => !x.length);
          const nessuno = s.mani.every((x, p) => dominoMosse({ ...s, phase: 'gioco', turn: p }, p).every((a) => a.type === 'passa'));
          const motivo = chiuso ? 'domino' : nessuno ? 'blocco' : null;
          if (motivo !== s.esito.motivo) nota('fine-mano', `motivo ${s.esito.motivo}, atteso ${motivo}`);
          stat[`mano:${s.esito.motivo}`] = (stat[`mano:${s.esito.motivo}`] || 0) + 1;
          // il conto di pagat: «The lowest scoring player is the winner and is credited with the sum of the scores of the
          // losers, minus his own total. If there is a tie for lowest score, then nobody gets a score.»
          const conti = s.mani.map((x) => x.reduce((t, y) => t + dPunti(y), 0)), min = Math.min(...conti);
          const primi = conti.map((c, p) => (c === min ? p : -1)).filter((p) => p >= 0);
          if (primi.length === 1){ const w = primi[0]; punti[w] += conti.reduce((t, c) => t + c, 0) - 2 * conti[w]; }
          else stat.maniPari = (stat.maniPari || 0) + 1;
          if (J(punti) !== J(s.punti)) nota('punti', `punti ${s.punti}, attesi ${punti}`);
          const vinto = punti.some((p) => p >= o.punti);
          if (vinto !== (s.phase === 'over')) nota('fine', 'la partita finisce (o continua) ai punti sbagliati');
        } else if (s.phase === 'gioco' && prima.phase === 'gioco'){
          // la mano non deve continuare se nessuno può fare niente
          const nessuno = s.mani.every((x, p) => dominoMosse({ ...s, turn: p }, p).every((a) => a.type === 'passa'));
          if (nessuno) nota('stallo', 'nessuno può giocare né pescare ma la mano continua');
          if (mossa.type === 'gioca' && s.turn !== (seat + 1) % n) nota('turno', 'dopo una tessera il turno non passa al seguente');
          if (mossa.type === 'pesca' && s.turn !== seat) nota('turno', 'chi pesca deve continuare finché gioca o finisce il mucchio');
        }
      },
      fine(){
        const s = m.state();
        if (s.phase === 'over'){
          const r = m.status().result, top = Math.max(...s.punti);
          if (J(r.winners) !== J(s.punti.map((p, i) => (p === top ? i : -1)).filter((i) => i >= 0))) nota('risultato', 'chi vince è sbagliato');
        }
      },
    };
  },
};

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// DIECIMILA · Busche e Neller 2017 (regolamento più semplice), Wikipedia EN «Farkle», Wikipedia DE «Zehntausend»
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
/** I punti di un insieme di dadi messi da parte insieme, dalle tabelle delle fonti; 0 se un dado non fa punti. */
function dmValore(valori, ricche){
  const c = [0, 0, 0, 0, 0, 0, 0];
  for (const v of valori) c[v]++;
  let tot = 0, valido = true;
  for (let f = 1; f <= 6 && valido; f++){
    const n = c[f];
    if (!n) continue;
    const tris = f === 1 ? 1000 : f * 100, solo = f === 1 ? 100 : f === 5 ? 50 : 0;
    let p;
    if (n < 3) p = solo * n;                                   // 2, 3, 4, 6 da soli non valgono niente
    else if (ricche) p = tris * 2 ** (n - 3);                  // quattro, cinque, sei uguali: raddoppio
    else if (n === 6) p = 2 * tris;                            // due tris nello stesso lancio
    else if (n === 3) p = tris;
    else p = solo ? tris + solo * (n - 3) : 0;                 // il quarto o il quinto 2, 3, 4, 6 non fa punti
    if (!p) valido = false;
    tot += p;
  }
  let migliore = valido ? tot : 0;
  if (ricche && valori.length === 6){
    if (c.slice(1).every((x) => x === 1)) migliore = Math.max(migliore, 1500);
    if (c.slice(1).every((x) => x === 0 || x === 2)) migliore = Math.max(migliore, 1500);
  }
  return migliore;
}
function dmInsiemi(lancio, ricche){
  const out = new Map();
  for (let mask = 1; mask < 1 << lancio.length; mask++){
    const v = [];
    for (let i = 0; i < lancio.length; i++) if (mask & (1 << i)) v.push(lancio[i]);
    const k = v.slice().sort().join('');
    if (out.has(k)) continue;
    const p = dmValore(v, ricche);
    if (p) out.set(k, p);
  }
  return out;
}

const DIECIMILA = {
  id: 'diecimila', rules: diecimila,
  configurazioni: [
    { nome: 'computer normale in 2', seats: 2, condotte: ['bot:normale', 'bot:normale'], partite: 80 },
    { nome: 'computer bravo contro facile in 3, combinazioni ricche', seats: 3, condotte: ['bot:bravo', 'bot:facile', 'bot:normale'], options: { combinazioni: 'ricche' }, partite: 60 },
    { nome: 'computer bravo in 4, entrata 1000 e minimo 350', seats: 4, condotte: Array(4).fill('bot:bravo'), options: { entrata: 1000, minimo: 350 }, partite: 40 },
    { nome: 'campione contro computer bravo in 2, finale secco', seats: 2, condotte: ['campione', 'bot:bravo'], options: { ultimoGiro: 'no' }, partite: 80 },
    { nome: 'campione in 6, a 5000', seats: 6, condotte: Array(6).fill('campione'), options: { traguardo: 5000, combinazioni: 'ricche' }, partite: 40 },
    { nome: 'cercatori in 8 (prudenti e temerari)', seats: 8, condotte: ['cercatore:prudente', 'cercatore:temerario', 'cercatore:prudente', 'cercatore:temerario', 'cercatore:prudente', 'cercatore:temerario', 'cercatore:prudente', 'cercatore:temerario'], partite: 40, tetto: 40000 },
    { nome: 'cercatori prudenti in 8, entrata 1000, minimo 350', seats: 8, condotte: Array(8).fill('cercatore:prudente'), options: { entrata: 1000, minimo: 350 }, partite: 20, tetto: 60000 },
    { nome: 'computer normale in 8, entrata 1000 e minimo 350', seats: 8, condotte: Array(8).fill('bot:normale'), options: { entrata: 1000, minimo: 350 }, partite: 20, tetto: 60000 },
    { nome: 'cercatori in 2, combinazioni ricche', seats: 2, condotte: ['cercatore:temerario', 'cercatore:prudente'], options: { combinazioni: 'ricche' }, partite: 100, tetto: 40000 },
  ],
  condotte: {
    bot: (ctx, seat, legal, level) => diecimilaBot(ctx.m.view(seat), legal, { level, rnd: ctx.rnd }),
    campione(ctx, seat, legal){
      const v = ctx.m.view(seat);
      if (legal.length === 1) return legal[0];
      if (legal[0].type === 'tieni'){
        const voci = legal.map((a) => ({ a, p: v.mosse.find((x) => J(x.dadi) === J(a.dadi)).punti, n: a.dadi.length }));
        const tutti = voci.filter((x) => x.n === v.lancio.length);
        if (tutti.length) return tutti.sort((x, y) => y.p - x.p)[0].a;             // mano piena
        // con un turno piccolo tiene un dado solo (1 o 5) e rilancia di più; con un turno grande tiene tutto
        voci.sort((x, y) => y.p - x.p || x.n - y.n);
        if (v.puntiTurno < 300 && v.lancio.length >= 4){
          const uno = voci.filter((x) => x.n === 1).sort((x, y) => y.p - x.p)[0];
          if (uno && voci[0].p < 300) return uno.a;
        }
        return voci[0].a;
      }
      const t = v.puntiTurno, n = v.daLanciare, io = v.seat, primo = Math.max(...v.punti);
      if (v.ultimoGiro && v.punti[io] < primo && v.punti[io] + t <= primo) return { type: 'lancia' };
      if (v.punti[io] + t >= v.traguardo && !v.ultimoGiro) return { type: 'fermati' };
      const soglia = { 1: 300, 2: 300, 3: 400, 4: 1000, 5: 2000, 6: 99999 }[n];
      return t >= soglia ? { type: 'fermati' } : { type: 'lancia' };
    },
    cercatore(ctx, seat, legal, modo){
      const v = ctx.m.view(seat), r = ctx.rnd;
      if (legal.length === 1) return legal[0];
      if (legal[0].type === 'tieni'){
        // il temerario tiene tutto per arrivare alla mano piena; il prudente tiene il minimo
        const ord = legal.slice().sort((a, b) => b.dadi.length - a.dadi.length);
        return modo === 'temerario' ? ord[0] : ord.at(-1);
      }
      if (modo === 'prudente') return { type: 'fermati' };
      return v.puntiTurno >= 1500 || (v.daLanciare <= 2 && r() < 0.5) ? { type: 'fermati' } : { type: 'lancia' };
    },
  },
  controllo(ctx){
    const { m, nota, stat } = ctx;
    const o = m.options, n = ctx.seats, ricche = o.combinazioni === 'ricche';
    let punti = Array(n).fill(0), entrati = Array(n).fill(false), turno = 0, finale = null, giocatiDopo = 0, dadi = 0, maniPiene = 0;
    return {
      prima(seat, legal){
        const s = m.state();
        if (s.phase === 'tieni'){
          const attese = dmInsiemi(s.lancio, ricche);
          const date = new Map(legal.map((a) => { const v = a.dadi.map((i) => s.lancio[i]); return [v.slice().sort().join(''), diecimila.apply(s, seat, a).last.punti]; }));
          if (J([...attese].sort()) !== J([...date].sort())) nota('punti', `lancio ${s.lancio}: attesi ${J([...attese].sort())} · motore ${J([...date].sort())}`);
        }
        if (s.phase === 'scelta' && ctx.conf.condotte[seat].startsWith('bot')){
          const chi = ctx.conf.condotte[seat], top = Math.max(...punti.filter((_, p) => p !== seat));
          const puoFermarsi = legal.some((a) => a.type === 'fermati');
          ctx.ultimaScelta = { seat, chi, vince: puoFermarsi && finale == null && o.ultimoGiro === 'no' && punti[seat] + turno >= o.traguardo,
            perde: puoFermarsi && finale != null && punti[seat] + turno <= top, turno };
        } else if (s.phase === 'scelta') ctx.ultimaScelta = null;
        if (s.phase === 'scelta'){
          const serve = Math.max(entrati[seat] ? 0 : o.entrata || 0, o.minimo || 0);
          if ((turno >= serve) !== legal.some((a) => a.type === 'fermati')) nota('soglia', `fermarsi ${turno >= serve ? 'non permesso' : 'permesso'} con ${turno} punti (servono ${serve})`);
        }
      },
      dopo(prima, seat, mossa){
        const s = m.state();
        const us = ctx.ultimaScelta;
        if (us && us.seat === seat && prima.phase === 'scelta'){
          if (us.vince && mossa.type === 'lancia') ctx.notaBot('non-si-ferma', `${us.chi} rilancia con ${us.turno} punti nel turno: fermandosi vinceva la partita`);
          if (us.perde && mossa.type === 'fermati') ctx.notaBot('si-ferma-sotto', `${us.chi} si ferma nell’ultimo giro senza passare il primo`);
          ctx.ultimaScelta = null;
        }
        if (mossa.type === 'lancia'){
          const quanti = prima.liberi;
          dadi += quanti;
          if (prima.usati + quanti > prima.dadi.length) stat.dadiRiciclati = (stat.dadiRiciclati || 0) + 1;
          const lancio = s.last.dadi;
          if (lancio.length !== quanti) nota('dadi', `lanciati ${lancio.length} dadi invece di ${quanti}`);
          const punteggio = dmInsiemi(lancio, ricche).size > 0;
          if (punteggio !== (s.last.tipo === 'lancio')) nota('perso', `lancio ${lancio}: ${punteggio ? 'fa punti ma il motore lo dà perso' : 'non fa punti ma il motore lo tiene'}`);
          if (!punteggio){ turno = 0; giocatiDopo += finale != null && seat !== finale ? 1 : 0; stat.lanciPersi = (stat.lanciPersi || 0) + 1; }
          if (quanti === 6 && prima.lancio) maniPiene++;
        }
        if (mossa.type === 'tieni'){
          const v = mossa.dadi.map((i) => prima.lancio[i]);
          turno += dmValore(v, ricche);
          if (s.puntiTurno !== turno) nota('punti', `punti del turno ${s.puntiTurno}, attesi ${turno}`);
          const restano = prima.lancio.length - v.length;
          if (s.liberi !== (restano || 6)) nota('dadi', `dadi da lanciare ${s.liberi}, attesi ${restano || 6}`);
        }
        if (mossa.type === 'fermati'){
          punti[seat] += turno; entrati[seat] = true;
          if (finale != null && seat !== finale) giocatiDopo++;
          if (finale == null && punti[seat] >= o.traguardo){ finale = seat; if (o.ultimoGiro === 'no') giocatiDopo = n - 1; }
          turno = 0;
          if (J(punti) !== J(s.punti)) nota('punti', `punti ${s.punti}, attesi ${punti}`);
        }
        const attesaFine = finale != null && giocatiDopo >= n - 1;
        if (attesaFine !== (s.phase === 'over')) nota('fine', `fine ${attesaFine ? 'attesa' : 'non attesa'} (finale di ${finale}, ${giocatiDopo} turni dopo), motore ${s.phase}`);
        if (s.phase === 'over'){
          const top = Math.max(...punti), w = punti.map((p, i) => (p === top ? i : -1)).filter((i) => i >= 0);
          if (J(m.status().result.winners) !== J(w)) nota('risultato', `vincono ${m.status().result.winners}, attesi ${w}`);
          if (w.length > 1) stat.pari = (stat.pari || 0) + 1;
          stat.dadiMax = Math.max(stat.dadiMax || 0, dadi);
          stat.maniPiene = (stat.maniPiene || 0) + maniPiene;
        }
      },
    };
  },
};

// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const GIOCHI = { dama: DAMA, scacchi: SCACCHI, backgammon: BACKGAMMON, domino: DOMINO, diecimila: DIECIMILA };
const scelti = arg('giochi') ? String(arg('giochi')).split(',') : Object.keys(GIOCHI);
const scala = Number(arg('scala', 1));
const base = String(arg('seme', 'a'));
const tutte = [], bot = [], righe = [];
if (arg('perft') && scelti.includes('scacchi')){
  const t0 = Date.now();
  for (const x of SCACCHI.perft()){
    console.log(`${x.ok ? 'ok ' : 'NO '} perft ${x.nome} profondità ${x.prof}: ${x.motore} (atteso ${x.atteso})`);
    if (!x.ok) tutte.push({ gioco: 'scacchi', tipo: 'perft', dettaglio: `${x.nome} ${x.prof}: ${x.motore} invece di ${x.atteso}` });
  }
  console.log(`perft in ${Date.now() - t0} ms`);
}
for (const id of scelti){
  const g = GIOCHI[id];
  for (const conf0 of g.configurazioni){
    if (arg('solo') && !conf0.nome.includes(String(arg('solo')))) continue;
    const conf = { seats: 2, options: {}, tetto: 5000, ...conf0 };
    const quante = Math.max(1, Math.round(conf.partite * scala));
    const t0 = Date.now();
    let mosse = 0, max = 0, anomale = 0;
    const esiti = {}, stat = {}, vinte = Array(conf.seats).fill(0);
    for (let k = 0; k < quante; k++){
      const seme = `${base}-${conf.nome}-${k}`;
      const x = partita(g, conf, seme);
      mosse += x.mosse; max = Math.max(max, x.mosse);
      if (x.anomalie.length){ anomale++; tutte.push(...x.anomalie); }
      bot.push(...x.computer);
      const motivo = x.esito?.motivo || x.esito?.tipo || (x.esito ? 'fine' : 'non finita');
      esiti[motivo] = (esiti[motivo] || 0) + 1;
      if (x.esito?.winners?.length === 1) vinte[x.esito.winners[0]]++;
      for (const [k2, v] of Object.entries(x.stat)) if (typeof v === 'number') stat[k2] = /Max$|^dadi$|^cuboMax$/.test(k2) ? Math.max(stat[k2] || 0, v) : (stat[k2] || 0) + v;
    }
    const riga = { gioco: id, conf: conf.nome, partite: quante, anomale, mosse, media: Math.round(mosse / quante), max, esiti, vinte, stat, ms: Date.now() - t0 };
    righe.push(riga);
    console.log(`${anomale ? 'NO ' : 'ok '} ${id} · ${conf.nome}: ${quante} partite, ${anomale} con anomalie · mosse media ${riga.media}, massimo ${max} · esiti ${J(esiti)} · vinte per posto ${J(vinte)} · ${J(stat)} · ${riga.ms} ms`);
  }
}
const perTipo = {};
for (const a of tutte) perTipo[`${a.gioco}:${a.tipo}`] = (perTipo[`${a.gioco}:${a.tipo}`] || 0) + 1;
console.log(`\nAnomalie delle regole: ${tutte.length} ${J(perTipo)}`);
const viste = new Set();
for (const a of tutte){ const k = `${a.gioco}${a.tipo}${a.dettaglio.slice(0, 40)}`; if (viste.has(k)) continue; viste.add(k); console.log(`  [${a.gioco}:${a.tipo}] seme «${a.seme}» mossa ${a.mossa}: ${a.dettaglio}`); if (viste.size > 40) break; }
const perBot = {};
for (const a of bot) perBot[`${a.gioco}:${a.tipo}`] = (perBot[`${a.gioco}:${a.tipo}`] || 0) + 1;
console.log(`\nAnomalie del computer: ${bot.length} ${J(perBot)}`);
for (const a of bot.slice(0, Number(arg('righe', 25)))) console.log(`  [${a.gioco}:${a.tipo}] seme «${a.seme}» mossa ${a.mossa}: ${a.dettaglio}`);
const file = arg('json');
if (file && file !== true) writeFileSync(file, J({ righe, anomalie: tutte, computer: bot }, null, 1));
process.exitCode = tutte.length ? 1 : 0;
