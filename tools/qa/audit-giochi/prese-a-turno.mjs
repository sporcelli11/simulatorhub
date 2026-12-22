// QA · audit dei giochi a turno con carte italiane: Briscola, Briscola chiamata, Tressette, Traversone, Sette e mezzo,
// Mercante in fiera. Gioca molte partite intere direttamente sul motore (packages/engine/src/match.js), senza tavolo e
// senza browser, e a ogni mossa controlla che il motore faccia quello che dicono le regole delle fonti.
// Rapporto: docs/qa/audit-giochi/prese-a-turno.md.
//
// POLITICHE (chi gioca):
//   computer    il computer del gioco (games/<id>/bot.js) contro se stesso, a livelli misti («facile», «normale», «bravo»)
//   campione    una politica da giocatore esperto scritta qui, indipendente dal computer: conta le carte uscite, tiene i
//               carichi, taglia i carichi, strozza le figure, a mazzo finito in due gioca a carte scoperte (Briscola);
//               esce dai semi lunghi, incassa le carte più alte rimaste e risponde al seme (Tressette); scarica l'asso di
//               bastoni e sta sotto (Traversone); da banco calcola quanto rende stare o chiedere carta (Sette e mezzo)
//   cacciatore  un campione che cerca apposta i casi limite: chiama la carta che ha in mano, sale a 120 punti, passa
//               con tutti (Briscola chiamata); si chiama fuori a torto, non dichiara le accuse (Tressette); prende tutto
//               per fare la sola (Traversone); sta a mezzo punto, chiede carta a 7, cambia il 4, chiude la partita
//               (Sette e mezzo); offre tutti i gettoni e compra a qualsiasi prezzo (Mercante). Ogni tanto prova anche
//               mosse non valide (fuori turno, senza rispondere al seme, carte che non ha, dopo la fine): il motore le
//               deve rifiutare senza cambiare lo stato
//   sfida       i posti pari giocano da campione, quelli dispari con il computer (in quattro: coppia contro coppia)
//
// CONTROLLI (ogni voce è un «difetto» nel rapporto, con il seme e la mossa per rifarlo):
//   carte       le carte in gioco non sono quelle del mazzo (una persa, una doppia, una in più)
//   gettoni     i gettoni non tornano (il totale cambia o qualcuno va sotto zero)
//   ferma       la partita non è finita e nessuno ha una mossa valida
//   turno       la partita dice che tocca a un posto che non ha mosse
//   infinita    la partita supera il tetto di mosse
//   rifiutata   una mossa presa dall'elenco delle mosse valide viene rifiutata
//   impura      apply ha cambiato lo stato che ha ricevuto
//   mosse       l'elenco delle mosse valide non è quello delle regole (per esempio manca l'obbligo di rispondere al seme)
//   passata     una mossa non valida è stata accettata (anche chiamando apply direttamente)
//   cambiata    una mossa rifiutata ha cambiato lo stato
//   presa       la presa va a un posto diverso da quello che dicono le regole, o il turno dopo la presa è sbagliato
//   pescata     dopo la presa le carte del mazzo non vanno nell'ordine giusto (chi prende pesca per primo)
//   punti       i punti ricalcolati qui, con le regole delle fonti, non sono quelli del motore
//   fine        la mano o la partita finisce per una causa che le fonti non prevedono, o non finisce quando dovrebbe,
//               o il risultato non è quello giusto
//   segreto     la vista della TV contiene una carta che sta solo nella mano di qualcuno
//
// Uso:
//   node tools/qa/audit-giochi/prese-a-turno.mjs [--partite 150] [--giochi briscola,tressette] [--politiche campione]
//        [--seme audit-1] [--json percorso.json] [--rifai gioco:politica:indice]
// Ogni partita nasce da un testo (seme base, gioco, politica, indice): con lo stesso testo si rifà uguale. Esce con 1 se
// trova difetti.
import { createMatch, RuleError } from '../../../packages/engine/src/match.js';
import { createRng } from '../../../packages/engine/src/rng.js';
import { deck40, rankOf, suitOf, IT_SUITS } from '../../../packages/engine/src/cards.js';
import briscola from '../../../games/briscola/rules.js';
import { chooseMove as botBriscola } from '../../../games/briscola/bot.js';
import chiamata from '../../../games/briscola-chiamata/rules.js';
import { chooseMove as botChiamata } from '../../../games/briscola-chiamata/bot.js';
import tressette from '../../../games/tressette/rules.js';
import { chooseMove as botTressette } from '../../../games/tressette/bot.js';
import traversone from '../../../games/traversone/rules.js';
import { chooseMove as botTraversone } from '../../../games/traversone/bot.js';
import setteMezzo from '../../../games/sette-e-mezzo/rules.js';
import { chooseMove as botSette } from '../../../games/sette-e-mezzo/bot.js';
import mercante from '../../../games/mercante-in-rete/rules.js';
import { FIGURE_IDS } from '../../../games/mercante-in-rete/figure.js';
import { writeFileSync } from 'node:fs';

// ───────────────────────────── utilità ─────────────────────────────
const J = (x) => JSON.stringify(x);
const semeDa = (testo) => { let h = 0x811c9dc5; const out = []; for (let k = 0; k < 4; k++){ for (const ch of `${testo}/${k}`) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0; out.push(h.toString(16).padStart(8, '0')); } return out.join(''); };
const somma = (list, f = (x) => x) => list.reduce((t, x) => t + f(x), 0);
const conta = (ctx, chiave, k = 1) => { ctx.eventi[chiave] = (ctx.eventi[chiave] || 0) + k; };
const insiemeUguale = (a, b) => a.length === b.length && J(a.map(J).sort()) === J(b.map(J).sort());
function difetto(ctx, tipo, dettaglio){
  if (ctx.difetti.length < 20) ctx.difetti.push({ tipo, mossa: ctx.mosse, dettaglio });
}
/** Una mossa del computer che un esperto non farebbe. Il livello «facile» sbaglia apposta: si conta a parte. */
function anomalia(ctx, tipo, dettaglio){
  if (ctx.livello === 'facile') tipo = `${tipo} (facile)`;
  ctx.anomalie[tipo] = (ctx.anomalie[tipo] || 0) + 1;
  if (!ctx.esempi[tipo]) ctx.esempi[tipo] = { mossa: ctx.mosse, dettaglio };
}
/** Le carte sono proprio quelle del mazzo, ognuna una volta. */
function conserva(ctx, carte, mazzo, dove){
  const visti = new Set();
  for (const c of carte){ if (visti.has(c)){ difetto(ctx, 'carte', `${dove}: ${c} compare due volte`); return false; } visti.add(c); }
  const manca = mazzo.filter((c) => !visti.has(c)), troppe = carte.filter((c) => !mazzo.includes(c));
  if (manca.length || troppe.length){ difetto(ctx, 'carte', `${dove}: mancano ${manca.join(' ') || 'nessuna'}, in più ${troppe.join(' ') || 'nessuna'}`); return false; }
  return true;
}
/** La vista della TV (posto null) non contiene carte delle mani. */
function tvSenzaMani(ctx, game, s, mani){
  const tv = J(game.view(s, null));
  for (const c of mani) if (tv.includes(`"${c}"`)){ difetto(ctx, 'segreto', `la TV vede ${c}, che è in una mano`); return; }
}

// ─────────────── regole scritte qui dalle fonti (non importate dai motori) ───────────────
// Briscola [pagat, Wikipedia]: asso 11, tre 10, re 4, cavallo 3, fante 2; forza asso, tre, re, cavallo, fante, 7, 6, 5, 4, 2
const B_PUNTI = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 };
const B_ORDINE = [1, 3, 10, 9, 8, 7, 6, 5, 4, 2];
const bPunti = (c) => B_PUNTI[rankOf(c)] || 0;
const bForza = (c) => 10 - B_ORDINE.indexOf(rankOf(c));
const bBatte = (c, w, bs) => (suitOf(c) === suitOf(w) ? bForza(c) > bForza(w) : suitOf(c) === bs);
/** Indice della carta che prende: la briscola più alta, altrimenti la più alta del seme d'uscita. */
function bVince(carte, bs){
  let best = 0;
  for (let i = 1; i < carte.length; i++) if (bBatte(carte[i], carte[best], bs)) best = i;
  return best;
}
// Tressette [pagat, Wikipedia]: forza 3, 2, asso, re, cavallo, fante, 7, 6, 5, 4; asso un punto (3 terzi), tre, due e
// figure un terzo, 7-4 niente; ultima presa un punto; i terzi che avanzano non si contano
const T_ORDINE = [3, 2, 1, 10, 9, 8, 7, 6, 5, 4];
const tForza = (c) => 10 - T_ORDINE.indexOf(rankOf(c));
const tTerzi = (c) => { const r = rankOf(c); return r === 1 ? 3 : (r === 2 || r === 3 || r >= 8) ? 1 : 0; };
/** Indice della carta che prende: la più alta del seme d'uscita (niente briscola). */
function tVince(carte){
  const lead = suitOf(carte[0]);
  let best = 0;
  for (let i = 1; i < carte.length; i++) if (suitOf(carte[i]) === lead && tForza(carte[i]) > tForza(carte[best])) best = i;
  return best;
}
/** Le carte che si possono giocare con l'obbligo di rispondere al seme. */
const tGiocabili = (mano, presa) => {
  if (!presa.length) return mano.slice();
  const s = mano.filter((c) => suitOf(c) === suitOf(presa[0]));
  return s.length ? s : mano.slice();
};
/** Le accuse di una mano [pagat, Wikipedia]: tre assi, tre due, tre tre 3 punti, quattro 4; napoletana 3. */
function tAccuse(mano){
  const out = [];
  for (const r of [3, 2, 1]){
    const semi = IT_SUITS.filter((s) => mano.includes(`${s}${r}`));
    if (semi.length === 4) out.push({ id: `quattro-${r}`, punti: 4, carte: semi.map((s) => `${s}${r}`) });
    if (semi.length === 3) out.push({ id: `tre-${r}-${IT_SUITS.find((s) => !semi.includes(s))}`, punti: 3, carte: semi.map((s) => `${s}${r}`) });
  }
  for (const s of IT_SUITS) if ([1, 2, 3].every((r) => mano.includes(`${s}${r}`))) out.push({ id: `napoletana-${s}`, punti: 3, carte: [1, 2, 3].map((r) => `${s}${r}`) });
  return out;
}
// Sette e mezzo [pagat, Wikipedia]: asso 1, dal 2 al 7 il numero, figure mezzo; la matta (re di denari) mezzo o un intero
// da 1 a 7, quello che conviene
const MATTA = 'D10';
const sValore = (carte, mattaSolaMezzo = false) => {
  const base = (c) => (rankOf(c) <= 7 ? rankOf(c) : 0.5);
  const altre = carte.filter((c) => c !== MATTA), sum = somma(altre, base);
  if (altre.length === carte.length) return sum;
  if (carte.length === 1 && mattaSolaMezzo) return 0.5;
  let best = sum + 0.5;
  for (let v = 1; v <= 7; v++) if (sum + v <= 7.5 && sum + v > best) best = sum + v;
  return best;
};

// ───────────────────────────── i giochi ─────────────────────────────
const GIOCHI = {};

// ═══════════════════════ BRISCOLA ═══════════════════════
GIOCHI.briscola = {
  rules: briscola, bot: botBriscola, posti: [2, 3, 4], tetto: 2500,
  // la briscola scoperta, pescata per ultima, è di tutti anche quando è in mano
  private: (s) => s.hands.flat().filter((c) => c !== s.briscola),
  controlli(ctx){
    const n = ctx.seats, o = ctx.options, squadra = (p) => (n === 4 ? p % 2 : p);
    const mazzo = n === 3 ? deck40().filter((c) => c !== `${o.dueTolto}2`) : deck40();
    const servono = Math.floor((o.partita ?? 1) / 2) + 1;
    const vinte = Array(n === 4 ? 2 : n).fill(0);
    let ultimaFine = null;
    const nuovaSmazzata = (s, prevDealer) => {
      if (s.hands.some((h) => h.length !== 3)) difetto(ctx, 'carte', `a inizio smazzata le mani non hanno 3 carte: ${s.hands.map((h) => h.length)}`);
      if (s.stock.at(-1) !== s.briscola) difetto(ctx, 'pescata', 'la briscola scoperta non è l’ultima carta del mazzo');
      if (prevDealer != null && s.dealer !== (prevDealer + 1) % n) difetto(ctx, 'fine', 'il mazziere non è passato al posto dopo');
      if (s.turn !== (s.dealer + 1) % n) difetto(ctx, 'presa', 'non comincia chi sta dopo il mazziere');
      conserva(ctx, [...s.hands.flat(), ...s.stock], mazzo, 'distribuzione');
    };
    return {
      inizio(s){ nuovaSmazzata(s, null); },
      prima(s, seat, legal){
        if (s.phase === 'play' && !insiemeUguale(legal, s.hands[seat].map((card) => ({ type: 'gioca', card })))) difetto(ctx, 'mosse', 'nella briscola si gioca qualunque carta: l’elenco non è la mano');
      },
      dopo(p, s, seat, a){
        if (a.type === 'avanti'){ nuovaSmazzata(s, p.dealer); return; }
        if (s.phase === 'play' || p.trick.length + 1 < n) conserva(ctx, [...s.hands.flat(), ...s.stock, ...s.trick.map((t) => t.card), ...s.won.flat()], mazzo, 'gioco');
        const trick = [...p.trick, { seat, card: a.card }];
        if (trick.length < n){
          if (s.turn !== (seat + 1) % n) difetto(ctx, 'presa', 'il turno non passa al posto dopo');
          return;
        }
        const w = trick[bVince(trick.map((t) => t.card), suitOf(p.briscola))].seat;
        if (s.lastTrick?.winner !== w) difetto(ctx, 'presa', `presa a ${s.lastTrick?.winner}, per le regole a ${w}: ${trick.map((t) => t.card).join(' ')} briscola ${p.briscola}`);
        if (s.won[squadra(w)].length !== p.won[squadra(w)].length + n) difetto(ctx, 'presa', 'le carte della presa non vanno a chi prende');
        if (p.stock.length){
          for (let k = 0; k < n; k++) if (!s.hands[(w + k) % n].includes(p.stock[k])) difetto(ctx, 'pescata', `il posto ${(w + k) % n} doveva pescare ${p.stock[k]}`);
          if (p.stock.length === n) conta(ctx, 'ultima pescata (briscola scoperta)');
        }
        if (!s.hands.every((h) => h.length === 0)){
          if (s.phase !== 'play' || s.turn !== w) difetto(ctx, 'fine', `dopo la presa deve uscire chi ha preso (${w}); fase ${s.phase}, turno ${s.turn}`);
          if (s.hands.some((h, i) => h.length !== s.hands[0].length)) difetto(ctx, 'carte', 'le mani non hanno lo stesso numero di carte');
          return;
        }
        // fine smazzata: punti, a chi va, se la partita finisce
        if (s.stock.length) difetto(ctx, 'fine', 'mani vuote ma mazzo non finito');
        const punti = (n === 4 ? [0, 1] : [...Array(n).keys()]).map((t) => somma(s.won[t], bPunti));
        if (somma(punti) !== 120) difetto(ctx, 'punti', `i punti non fanno 120: ${punti}`);
        if (J(punti) !== J(s.summary?.points)) difetto(ctx, 'punti', `punti ${s.summary?.points}, per le regole ${punti}`);
        const top = Math.max(...punti), primi = punti.flatMap((x, i) => (x === top ? [i] : []));
        let vince;
        if (n === 3) vince = primi.length === 1 ? primi : o.primiPari === 'pari' ? primi : [];
        else vince = top > 60 ? primi : [];
        if (n !== 3 && top === 60) conta(ctx, '60 pari');
        if (n === 3 && primi.length > 1) conta(ctx, `in tre primi pari (${o.primiPari})`);
        if (J(vince) !== J(s.summary?.winners)) difetto(ctx, 'fine', `la smazzata va a ${s.summary?.winners}, per le regole a ${vince} (punti ${punti})`);
        for (const v of vince) vinte[v]++;
        const patta = (o.partita ?? 1) === 1 && !vince.length && n !== 3;
        const finita = Math.max(...vinte) >= servono || patta;
        if ((s.phase === 'over') !== finita) difetto(ctx, 'fine', `fase ${s.phase}, per le regole ${finita ? 'finita' : 'altra smazzata'} (vinte ${vinte})`);
        ultimaFine = { punti, vince };
      },
      fine(s, st){
        if (!st.over) return;
        const r = st.result;
        if ((o.partita ?? 1) === 1){
          if (J(r.points) !== J(ultimaFine?.punti) || J(r.winners) !== J(ultimaFine?.vince) || r.draw !== (ultimaFine?.vince.length !== 1)) difetto(ctx, 'fine', `risultato ${J(r)}, per le regole ${J(ultimaFine)}`);
        } else {
          const top = Math.max(...vinte), w = vinte.flatMap((x, i) => (x === top ? [i] : []));
          if (J(r.points) !== J(vinte) || J(r.winners) !== J(w)) difetto(ctx, 'fine', `risultato ${J(r)}, smazzate vinte per le regole ${vinte}`);
        }
      },
    };
  },
  giudica: giudicaBriscola,
  campione: (view, legal, mem, ctx) => campioneBriscola(view, legal, ctx.rng, false),
  cacciatore: (view, legal, mem, ctx) => campioneBriscola(view, legal, ctx.rng, true),
  nonValide: nonValideCarte,
};

/** La carta con meno valore da perdere: punti, briscola, forza. */
const bCosto = (c, bs) => bPunti(c) * 3 + (suitOf(c) === bs ? 8 + bForza(c) : 0) + bForza(c) * 0.1;
const bMenoCara = (list, bs) => list.slice().sort((a, b) => bCosto(a, bs) - bCosto(b, bs))[0];

/** A mazzo finito in due tutto è noto: la carta migliore a carte scoperte (minimax). */
function bFinaleDue(mie, sue, bs, inTavola){
  const valore = (h, turno, tavola) => {
    if (tavola.length === 2){
      const w = tavola[bVince(tavola.map((x) => x.c), bs)].p;
      const pts = bPunti(tavola[0].c) + bPunti(tavola[1].c);
      const mio = w === 0 ? pts : 0;
      return h[0].length ? mio + valore(h, w, []) : mio;
    }
    let best = turno === 0 ? -1 : 999;
    for (const c of h[turno]){
      const h2 = [h[0], h[1]]; h2[turno] = h[turno].filter((x) => x !== c);
      const v = valore(h2, 1 - turno, [...tavola, { p: turno, c }]);
      if (turno === 0 ? v > best : v < best) best = v;
    }
    return best;
  };
  let scelta = null, best = -1;
  for (const c of mie){
    const v = valore([mie.filter((x) => x !== c), sue], 1, inTavola ? [{ p: 1, c: inTavola }, { p: 0, c }] : [{ p: 0, c }]);
    if (v > best || (v === best && bCosto(c, bs) < bCosto(scelta, bs))){ best = v; scelta = c; }
  }
  return scelta;
}

/**
 * Una presa della famiglia briscola, da esperto. hand, trick [{seat, card}], bs seme di briscola, n posti, io, ignote
 * (carte che non vedo), amico(posto) → è dalla mia parte, mazzoFinito.
 */
function bPresa({ hand, trick, bs, n, io, ignote, amico, mazzoFinito, chiamata = null }){
  const nessunoBatte = (c) => !ignote.some((u) => bBatte(u, c, bs));
  const nonChiamata = (list) => (chiamata ? list.filter((c) => c !== chiamata) : list);
  if (!trick.length){
    const lisci = hand.filter((c) => suitOf(c) !== bs && bPunti(c) === 0);
    if (lisci.length) return bMenoCara(lisci, bs);
    const sicuri = hand.filter((c) => suitOf(c) !== bs && bPunti(c) >= 10 && nessunoBatte(c));
    if (sicuri.length) return sicuri[0];
    const figure = hand.filter((c) => suitOf(c) !== bs && bPunti(c) < 10);
    if (figure.length) return bMenoCara(figure, bs);
    const briscolette = hand.filter((c) => suitOf(c) === bs && bPunti(c) < 10);
    if (briscolette.length) return bMenoCara(briscolette, bs);
    return bMenoCara(hand, bs);
  }
  const top = trick[bVince(trick.map((t) => t.card), bs)];
  const inTavola = somma(trick, (x) => bPunti(x.card));
  const ultimo = trick.length === n - 1;
  const vincenti = hand.filter((c) => bBatte(c, top.card, bs));
  // chi gioca dopo di me e sta dalla mia parte
  const dopo = Array.from({ length: n - 1 - trick.length }, (_, k) => (io + 1 + k) % n);
  const solaAmici = dopo.every((p) => amico(p));
  if (amico(top.seat)){
    const sicura = ultimo || solaAmici || nessunoBatte(top.card);
    if (sicura){
      const carichi = nonChiamata(hand.filter((c) => suitOf(c) !== bs && !bBatte(c, top.card, bs) && bPunti(c) > 0));
      const tutti = nonChiamata(hand.filter((c) => suitOf(c) !== bs && bPunti(c) > 0));
      const lista = carichi.length ? carichi : tutti;
      if (lista.length) return lista.sort((a, b) => bPunti(b) - bPunti(a))[0];
    }
    const sotto = hand.filter((c) => !bBatte(c, top.card, bs));
    return bMenoCara(sotto.length ? sotto : hand, bs);
  }
  if (vincenti.length){
    const tengono = vincenti.filter((c) => ultimo || solaAmici || nessunoBatte(c));
    // strozzo: si prende con il carico dello stesso seme (l'asso sul tre, il carico sulla figura)
    const strozzo = tengono.filter((c) => suitOf(c) === suitOf(top.card) && suitOf(c) !== bs).sort((a, b) => bPunti(b) - bPunti(a))[0];
    if (strozzo && (bPunti(strozzo) < 10 || inTavola > 0 || ultimo)) return strozzo;
    const lisce = tengono.filter((c) => suitOf(c) !== bs).sort((a, b) => bPunti(b) - bPunti(a));
    if (lisce.length) return lisce[0];
    // con la briscola: i carichi si tagliano sempre, le figure con una briscola piccola, a mazzo finito quasi tutto
    const briscole = (tengono.length ? tengono : vincenti).filter((c) => suitOf(c) === bs);
    const piccole = briscole.filter((c) => bPunti(c) < 10);
    if (briscole.length){
      if (inTavola >= 10) return bMenoCara(briscole, bs);
      if (piccole.length && (inTavola >= 3 || (mazzoFinito && inTavola > 0))) return bMenoCara(piccole, bs);
      if (mazzoFinito && inTavola >= 2) return bMenoCara(briscole, bs);
    }
  }
  const perdenti = hand.filter((c) => !vincenti.includes(c));
  return bMenoCara(nonChiamata(perdenti).length ? nonChiamata(perdenti) : perdenti.length ? perdenti : hand, bs);
}

function campioneBriscola(view, legal, rng, cacciatore){
  if (legal.length === 1 || legal[0].type === 'avanti') return legal[0];
  if (cacciatore && rng.next() < 0.15) return legal[rng.int(legal.length)];
  const bs = suitOf(view.briscola), n = view.seats, io = view.seat, hand = view.hand;
  const visti = new Set([...view.played, ...view.trick.map((t) => t.card), ...hand, ...(view.partnerHand || [])]);
  if (view.stockCount > 0) visti.add(view.briscola);
  const ignote = deck40().filter((c) => !visti.has(c));
  let card;
  if (n === 2 && view.stockCount === 0 && ignote.length === view.handCounts[1 - io]) card = bFinaleDue(hand, ignote, bs, view.trick[0]?.card);
  else card = bPresa({ hand, trick: view.trick, bs, n, io, ignote, amico: (p) => (n === 4 ? p % 2 === io % 2 : p === io), mazzoFinito: view.stockCount === 0 });
  return legal.find((a) => a.card === card) || legal[0];
}

/** Le mosse del computer che un esperto di briscola non farebbe. */
function giudicaBriscola(ctx, view, legal, a){
  if (a.type !== 'gioca' || legal.length < 2) return;
  const bs = suitOf(view.briscola), n = view.seats, io = view.seat, trick = view.trick, hand = view.hand;
  const c = a.card;
  const amico = (p) => (n === 4 ? p % 2 === io % 2 : p === io);
  const ultimo = trick.length === n - 1;
  if (!trick.length){
    const lisci = hand.filter((x) => suitOf(x) !== bs && bPunti(x) === 0);
    if (suitOf(c) !== bs && bPunti(c) >= 10 && lisci.length && view.stockCount > 0) anomalia(ctx, 'briscola: esce di carico con un liscio in mano', `${c} con ${hand.join(' ')}, briscola ${view.briscola}`);
    return;
  }
  const dopo = trick.concat({ seat: io, card: c });
  const w = dopo[bVince(dopo.map((t) => t.card), bs)].seat;
  const inTavola = somma(trick, (x) => bPunti(x.card));
  if (ultimo && !amico(w) && suitOf(c) !== bs && bPunti(c) >= 10 && hand.some((x) => bPunti(x) < bPunti(c) && x !== c)) anomalia(ctx, 'briscola: regala un carico all’avversario', `${c} su ${trick.map((t) => t.card).join(' ')}, mano ${hand.join(' ')}, briscola ${view.briscola}`);
  if (ultimo && !amico(w) && inTavola >= 10){
    const prende = hand.filter((x) => { const d = trick.concat({ seat: io, card: x }); return d[bVince(d.map((t) => t.card), bs)].seat === io && bPunti(x) < inTavola; });
    if (prende.length) anomalia(ctx, 'briscola: da ultimo lascia una presa ricca che poteva fare', `${c} su ${trick.map((t) => t.card).join(' ')} (${inTavola} punti), poteva con ${prende.join(' ')}`);
  }
  if (n === 4 && ultimo){
    const top = trick[bVince(trick.map((t) => t.card), bs)];
    if (amico(top.seat) && suitOf(c) === bs && bBatte(c, top.card, bs) && hand.some((x) => suitOf(x) !== bs)) anomalia(ctx, 'briscola: da ultimo taglia la presa del compagno', `${c} su ${trick.map((t) => t.card).join(' ')}`);
  }
}

/** Mosse non valide per i giochi di carte: fuori turno, carta che non ha, mossa che non esiste. */
function nonValideCarte(ctx, s, game, chi, legal){
  const out = [];
  const n = ctx.seats;
  for (let p = 0; p < n; p++){
    if (p === chi) continue;
    const altra = s.hands?.[p]?.cards?.[0] ?? s.hands?.[p]?.[0];
    if (altra && game.legal(s, p).length === 0) out.push([p, { type: 'gioca', card: altra }, 'fuori turno']);
  }
  const mia = s.hands?.[chi];
  if (Array.isArray(mia)){
    const nonMia = deck40().find((c) => !mia.includes(c));
    out.push([chi, { type: 'gioca', card: nonMia }, 'carta che non ha']);
  }
  out.push([chi, { type: 'mossa-inventata' }, 'mossa che non esiste']);
  return out;
}

// ═══════════════════════ BRISCOLA CHIAMATA ═══════════════════════
// Asta [pagat]: si chiama un valore, più basso è più alta la chiamata (asso il più debole, due il più forte); chi passa è
// fuori; dopo il due si promettono più punti. Punti di partita [pagat]: scaglioni 61-70, 71-80, 81-90, 91-100, 101+.
const ASTA = [1, 3, 10, 9, 8, 7, 6, 5, 4, 2];
const C_TAB = { 1: { c: 2, s: 1, a: 1, solo: 4 }, 2: { c: 4, s: 2, a: 2, solo: 8 }, 3: { c: 6, s: 3, a: 3, solo: 12 }, 4: { c: 8, s: 4, a: 4, solo: 16 }, 5: { c: 10, s: 5, a: 5, solo: 20 } };
const cScaglione = (p) => (p <= 70 ? 1 : p <= 80 ? 2 : p <= 90 ? 3 : p <= 100 ? 4 : 5);
GIOCHI['briscola-chiamata'] = {
  rules: chiamata, bot: botChiamata, posti: [5], tetto: 6000,
  // la carta chiamata la sanno tutti (non chi ce l'ha)
  private: (s) => s.hands.flat().filter((c) => c !== s.chiamata),
  controlli(ctx){
    const N = 5, o = ctx.options;
    const totali = Array(N).fill(0);
    let smazzate = 0;
    const attesa = (asta) => {
      const out = [{ type: 'passo' }];
      const off = asta.offerta;
      if (!off) for (const rank of ASTA) out.push({ type: 'chiama', rank });
      else if (off.rank !== 2) for (const rank of ASTA.slice(ASTA.indexOf(off.rank) + 1)) out.push({ type: 'chiama', rank });
      else for (let p = off.punti + 1; p <= 120; p++) out.push({ type: 'chiama', rank: 2, punti: p });
      return out;
    };
    const distribuzione = (s) => {
      if (s.hands.some((h) => h.length !== 8)) difetto(ctx, 'carte', 'a inizio smazzata non ci sono 8 carte a testa');
      conserva(ctx, s.hands.flat(), deck40(), 'distribuzione');
      if (s.turn !== (s.dealer + 1) % N) difetto(ctx, 'mosse', 'l’asta non comincia da chi sta dopo il mazziere');
    };
    return {
      inizio(s){ distribuzione(s); },
      prima(s, seat, legal){
        if (s.phase === 'asta' && !insiemeUguale(legal, attesa(s.asta))) difetto(ctx, 'mosse', `asta: mosse ${legal.length}, per le regole ${attesa(s.asta).length}`);
        if (s.phase === 'play' && !insiemeUguale(legal, s.hands[seat].map((card) => ({ type: 'gioca', card })))) difetto(ctx, 'mosse', 'nella briscola chiamata si gioca qualunque carta');
      },
      dopo(p, s, seat, a){
        if (a.type === 'avanti'){
          if (s.dealer !== (p.dealer + 1) % N) difetto(ctx, 'fine', 'il mazziere non gira');
          distribuzione(s); return;
        }
        if (p.phase === 'asta'){
          const dentro = p.asta.dentro.slice(); if (a.type === 'passo') dentro[seat] = false;
          const off = a.type === 'chiama' ? { seat, rank: a.rank } : p.asta.offerta;
          const rimasti = dentro.filter(Boolean).length;
          if (rimasti === 0){
            conta(ctx, 'passano tutti: si ridanno le carte');
            if (s.phase !== 'asta' || s.manoNo !== p.manoNo + 1 || s.dealNo !== p.dealNo || s.dealer !== p.dealer) difetto(ctx, 'fine', 'passano tutti: lo stesso mazziere doveva ridare le carte senza contare la smazzata');
            distribuzione(s);
          } else if (rimasti === 1 && off){
            if (s.phase !== 'seme' || s.chiamante !== off.seat) difetto(ctx, 'fine', `asta finita: chiama ${off.seat}, il motore dice ${s.chiamante} (fase ${s.phase})`);
            if (a.type === 'chiama' && a.rank === 2) conta(ctx, `asta chiusa sul due a ${s.obiettivo} punti`);
          } else if (s.phase !== 'asta') difetto(ctx, 'fine', 'l’asta finisce con più di uno ancora dentro');
          return;
        }
        if (p.phase === 'seme'){
          const chiamata = `${a.suit}${p.rank}`;
          const socio = p.hands.findIndex((h) => h.includes(chiamata));
          if (s.chiamata !== chiamata || s.socio !== socio || s.briscola !== a.suit) difetto(ctx, 'fine', 'carta chiamata o compagno sbagliati');
          if (socio === p.chiamante) conta(ctx, 'chiamante da solo (ha la carta chiamata)');
          if (s.turn !== (s.dealer + 1) % N) difetto(ctx, 'presa', 'non esce per primo chi sta dopo il mazziere');
          return;
        }
        conserva(ctx, [...s.hands.flat(), ...s.trick.map((t) => t.card), ...s.won.flat()], deck40(), 'gioco');
        const trick = [...p.trick, { seat, card: a.card }];
        if (trick.length < N){ if (s.turn !== (seat + 1) % N) difetto(ctx, 'presa', 'il turno non passa al posto dopo'); return; }
        const w = trick[bVince(trick.map((t) => t.card), p.briscola)].seat;
        if (s.lastTrick?.winner !== w) difetto(ctx, 'presa', `presa a ${s.lastTrick?.winner}, per le regole a ${w}`);
        if (!s.hands.every((h) => !h.length)){ if (s.turn !== w) difetto(ctx, 'presa', 'dopo la presa deve uscire chi ha preso'); return; }
        // fine smazzata: punti della parte, riuscita, cappotto, punti di partita [pagat]
        const parte = (x) => x === p.chiamante || x === p.socio;
        const won = s.won.map((list) => somma(list, bPunti));
        if (somma(won) !== 120) difetto(ctx, 'punti', 'i punti delle prese non fanno 120');
        const fatti = somma(won.filter((_, x) => parte(x)));
        const prese = somma(s.prese.filter((_, x) => parte(x)));
        const riuscita = fatti >= p.obiettivo, cappotto = prese === 8 || prese === 0;
        const t = C_TAB[cScaglione(p.obiettivo)], segno = riuscita ? 1 : -1, k = cappotto ? 2 : 1, solo = p.socio === p.chiamante;
        const attesi = Array.from({ length: N }, (_, x) => segno * k * (x === p.chiamante ? (solo ? t.solo : t.c) : x === p.socio ? t.s : -t.a));
        if (somma(attesi) !== 0) difetto(ctx, 'punti', 'i punti di partita delle regole non fanno zero (errore dello strumento)');
        if (J(attesi) !== J(s.summary?.partita)) difetto(ctx, 'punti', `punti di partita ${s.summary?.partita}, per le regole ${attesi} (fatti ${fatti} su ${p.obiettivo}, prese ${prese}, da solo ${solo})`);
        attesi.forEach((x, i) => { totali[i] += x; });
        if (J(totali) !== J(s.totali)) difetto(ctx, 'punti', 'i totali non sono la somma delle smazzate');
        smazzate++;
        conta(ctx, riuscita ? 'chiamata riuscita' : 'chiamata fallita');
        if (solo) conta(ctx, riuscita ? 'da solo: riuscita' : 'da solo: fallita');
        if (p.obiettivo > 61) conta(ctx, riuscita ? 'oltre 61: riuscita' : 'oltre 61: fallita');
        if (cappotto) conta(ctx, 'cappotto (tutte le prese o nessuna)');
        const finita = smazzate >= o.giri * N;
        if ((s.phase === 'over') !== finita) difetto(ctx, 'fine', `dopo ${smazzate} smazzate la partita ${s.phase === 'over' ? 'finisce' : 'continua'}`);
      },
      fine(s, st){
        if (!st.over) return;
        const top = Math.max(...totali), w = totali.flatMap((x, i) => (x === top ? [i] : []));
        if (J(st.result.winners) !== J(w) || J(st.result.points) !== J(totali)) difetto(ctx, 'fine', `risultato ${J(st.result)}, per le regole vincono ${w}`);
      },
    };
  },
  giudica: giudicaChiamata,
  campione: (view, legal, mem, ctx) => campioneChiamata(view, legal, mem, ctx.rng, false),
  cacciatore: (view, legal, mem, ctx) => campioneChiamata(view, legal, mem, ctx.rng, true),
  nonValide(ctx, s, game, chi, legal){
    const out = nonValideCarte(ctx, s, game, chi, legal);
    if (s.phase === 'asta' && s.asta.offerta && s.asta.offerta.rank !== 1) out.push([chi, { type: 'chiama', rank: 1 }, 'chiamata più debole dell’ultima']);
    if (s.phase === 'asta') out.push([chi, { type: 'seme', suit: 'D' }, 'seme durante l’asta']);
    if (s.phase === 'asta' && s.asta.offerta?.rank === 2) out.push([chi, { type: 'chiama', rank: 2, punti: s.asta.offerta.punti }, 'due con gli stessi punti']);
    return out;
  },
};

/** Il seme più forte per un chiamante: quante carte, quanti punti, asso e tre. */
function cForzaSemi(hand){
  return IT_SUITS.map((s) => {
    const mie = hand.filter((c) => suitOf(c) === s);
    return { s, f: mie.length * 4 + somma(mie, bPunti) / 3 + (mie.some((c) => rankOf(c) === 1) ? 3 : 0) + (mie.some((c) => rankOf(c) === 3) ? 2 : 0) };
  }).sort((a, b) => b.f - a.f);
}

// Quanto il campione scende nell'asta: più la soglia è bassa, più chiama. Provate il 18/12/2026, 80 partite in sfida:
// con 8 il campione vince il 22% a posto contro l'11% del computer; con 11 il 18% contro il 18%; con 16 il 14% contro
// il 24%; con 19 il 10% contro il 31%. Si cambia con la variabile SOGLIA_CHIAMATA.
const SOGLIA_CHIAMATA = Number(process.env.SOGLIA_CHIAMATA || 8);
function campioneChiamata(view, legal, mem, rng, cacciatore){
  if (legal.length === 1 || legal[0].type === 'avanti') return legal[0];
  const hand = view.hand;
  if (view.phase === 'asta'){
    if (mem.astaNo !== view.mano){ mem.astaNo = view.mano; mem.modo = cacciatore ? ['passa', 'punti', 'normale', 'normale'][rng.int(4)] : 'normale'; }
    const passo = legal.find((a) => a.type === 'passo');
    if (mem.modo === 'passa') return passo;
    const [best] = cForzaSemi(hand);
    const fuori = somma(hand.filter((c) => suitOf(c) !== best.s), bPunti) / 6;
    const forza = best.f + fuori;
    const limite = mem.modo === 'punti' ? 9 : Math.max(-1, Math.min(9, Math.floor((forza - SOGLIA_CHIAMATA) / 2)));
    const chiamate = legal.filter((a) => a.type === 'chiama');
    const semplici = chiamate.filter((a) => a.punti == null && ASTA.indexOf(a.rank) <= limite);
    // un esperto chiama una carta che non ha nel suo seme (così ha un compagno); da solo va solo con una mano fortissima
    const senza = semplici.filter((a) => !hand.includes(`${best.s}${a.rank}`));
    if (senza.length) return senza[0];
    if (semplici.length && (forza >= 30 || mem.modo === 'punti')) return semplici[0];
    const piu = chiamate.find((a) => a.punti != null);
    if (piu && (mem.modo === 'punti' ? rng.next() < 0.7 : forza >= 32 && piu.punti <= 68)) return mem.modo === 'punti' && rng.next() < 0.2 ? chiamate.at(-1) : piu;
    // ultimo rimasto, nessuno ha chiamato: un esperto con una mano decente chiama l'asso
    if (!view.asta.offerta && view.asta.dentro.filter(Boolean).length === 1 && forza >= 12) return chiamate[0];
    return passo;
  }
  if (view.phase === 'seme'){
    const forti = cForzaSemi(hand);
    const voglio = cacciatore && rng.next() < 0.5
      ? forti.find((x) => hand.includes(`${x.s}${view.rank}`))       // da solo, apposta
      : forti.find((x) => !hand.includes(`${x.s}${view.rank}`));
    const s = (voglio || forti[0]).s;
    return legal.find((a) => a.suit === s);
  }
  if (cacciatore && rng.next() < 0.1) return legal[rng.int(legal.length)];
  const io = view.seat, bs = view.briscola;
  const hoChiamata = hand.includes(view.chiamata);
  const amico = (x) => {
    if (x === io) return true;
    if (io === view.chiamante) return !hoChiamata && view.rivelato && x === view.socio;
    if (hoChiamata || (view.rivelato && view.socio === io)) return x === view.chiamante;
    return x !== view.chiamante && !(view.rivelato && x === view.socio);
  };
  const visti = new Set([...view.played, ...view.trick.map((t) => t.card), ...hand]);
  const ignote = deck40().filter((c) => !visti.has(c));
  // il chiamante, con molte briscole, esce di briscola per farle uscire
  let card;
  const mieBriscole = hand.filter((c) => suitOf(c) === bs);
  if (!view.trick.length && io === view.chiamante && mieBriscole.length >= 3 && ignote.some((c) => suitOf(c) === bs)) card = bMenoCara(mieBriscole, bs);
  else card = bPresa({ hand, trick: view.trick, bs, n: 5, io, ignote, amico, mazzoFinito: true, chiamata: hoChiamata && io !== view.chiamante && !view.rivelato ? view.chiamata : null });
  return legal.find((a) => a.card === card) || legal[0];
}

function giudicaChiamata(ctx, view, legal, a){
  if (view.phase !== 'play' || a.type !== 'gioca' || legal.length < 2) return;
  const io = view.seat, bs = view.briscola, trick = view.trick;
  if (trick.length !== 4) return;
  const hoChiamata = view.hand.includes(view.chiamata);
  // so con certezza da che parte stanno tutti solo se sono il chiamante a carta svelata o se il compagno si è visto
  const noto = view.rivelato || hoChiamata;
  if (!noto) return;
  const socio = view.rivelato ? view.socio : io;
  const parte = (x) => x === view.chiamante || x === socio;
  const dopo = trick.concat({ seat: io, card: a.card });
  const w = dopo[bVince(dopo.map((t) => t.card), bs)].seat;
  if (parte(w) !== parte(io) && suitOf(a.card) !== bs && bPunti(a.card) >= 10 && view.hand.some((x) => bPunti(x) < 10)) anomalia(ctx, 'chiamata: da ultimo regala un carico agli avversari', `${a.card} su ${trick.map((t) => t.card).join(' ')}`);
  if (parte(w) === parte(io) && w !== io && bPunti(a.card) === 0 && view.hand.some((x) => suitOf(x) !== bs && bPunti(x) >= 10)) anomalia(ctx, 'chiamata: da ultimo non carica la presa della sua parte', `${a.card} su ${trick.map((t) => t.card).join(' ')}`);
}

// ═══════════════════════ TRESSETTE ═══════════════════════
GIOCHI.tressette = {
  rules: tressette, bot: botTressette, posti: [2, 4], tetto: 12000,
  // in due la carta pescata si mostra all'altro [pagat]: è pubblica
  private: (s) => s.hands.flat().filter((c) => !s.draws.some((d) => d.card === c)),
  controlli(ctx){
    const n = ctx.seats, o = ctx.options, squadra = (p) => (n === 4 ? p % 2 : p);
    const scores = [0, 0];
    let finestre;
    const apri = () => { finestre = Array.from({ length: n }, () => ({ open: o.accuse !== 'no', need: null, done: new Set() })); };
    const ammesse = (s, seat) => {
      const w = finestre[seat];
      if (!w.open || o.accuse === 'no') return [];
      return tAccuse(s.hands[seat]).filter((c) => !w.done.has(c.id) && (!w.need || c.carte.includes(w.need)));
    };
    const segnaliAttesi = (s, mano, card) => {
      if (n !== 4 || o.segnali === 'nessuno') return [];
      const altre = mano.some((c) => c !== card && suitOf(c) === suitOf(card));
      const out = ['busso'];
      if (altre && o.segnali === 'busso, striscio, volo') out.push('striscio');
      if (!altre) out.push('volo');
      return out;
    };
    const smazzata = (s) => {
      apri();
      if (s.hands.some((h) => h.length !== 10)) difetto(ctx, 'carte', 'a inizio smazzata non ci sono 10 carte a testa');
      if (s.stock.length !== (n === 2 ? 20 : 0)) difetto(ctx, 'carte', `monte di ${s.stock.length} carte`);
      if (n === 4 && o.manoPovera && s.hands.some((h) => somma(h, tTerzi) < 3)) difetto(ctx, 'fine', 'mano povera non ridata');
      if (s.ridate) conta(ctx, 'mani povere ridate', s.ridate);
      if (s.turn !== (s.dealer + 1) % n) difetto(ctx, 'presa', 'non esce chi segue il mazziere');
    };
    return {
      inizio(s){ smazzata(s); },
      prima(s, seat, legal){
        if (s.phase !== 'play') return;
        const mano = s.hands[seat];
        const attese = [];
        if (o.accuse === 'facoltative') for (const c of ammesse(s, seat)) attese.push({ type: 'accusa', combo: c.id });
        if (o.fuori === 'mano' && !s.trick.length) attese.push({ type: 'fuori' });
        for (const card of tGiocabili(mano, s.trick.map((t) => t.card))){
          attese.push({ type: 'gioca', card });
          if (!s.trick.length) for (const segnale of segnaliAttesi(s, mano, card)) attese.push({ type: 'gioca', card, segnale });
        }
        if (!insiemeUguale(legal, attese)){
          const di = legal.filter((x) => !attese.some((y) => J(x) === J(y))).map(J), mancano = attese.filter((x) => !legal.some((y) => J(x) === J(y))).map(J);
          difetto(ctx, 'mosse', `mosse in più ${di.slice(0, 3).join(' ')}; mancano ${mancano.slice(0, 3).join(' ')}`);
        }
      },
      dopo(p, s, seat, a){
        if (a.type === 'avanti'){
          if (s.dealer !== (p.dealer + 1) % n) difetto(ctx, 'fine', 'il mazziere non gira');
          smazzata(s); return;
        }
        if (a.type === 'accusa'){ finestre[seat].done.add(a.combo); conta(ctx, 'accuse dichiarate a mano'); return; }
        if (a.type === 'fuori'){
          const acc = [0, 0];
          const nuove = o.accuse === 'obbligatorie' ? ammesse(p, seat) : [];
          for (const x of p.accuse) acc[x.team] += x.points;
          for (const c of nuove) acc[squadra(seat)] += c.punti;
          const terzi = [0, 1].map((t) => somma(p.won[t] || [], tTerzi));
          const tot = [0, 1].map((t) => scores[t] + Math.floor(terzi[t] / 3) + acc[t]);
          const ok = tot[squadra(seat)] >= o.punti;
          conta(ctx, ok ? 'chiamata fuori giusta' : 'chiamata fuori sbagliata');
          if (s.phase !== 'over' || s.fuori?.ok !== ok || s.fuori?.points !== tot[squadra(seat)]) difetto(ctx, 'fine', `fuori: il motore dice ${J(s.fuori)}, per le regole ${tot[squadra(seat)]} punti (${ok ? 'vince' : 'perde'})`);
          ctx.atteso = { winners: [ok ? squadra(seat) : 1 - squadra(seat)] };
          return;
        }
        // una carta giocata: accuse segnate dal tavolo, finestra che si chiude
        if (o.accuse === 'obbligatorie'){
          const nuove = s.accuse.slice(p.accuse.length);
          const attese = ammesse(p, seat);
          if (!insiemeUguale(nuove.map((x) => x.points).sort(), attese.map((x) => x.punti).sort())) difetto(ctx, 'punti', `accuse segnate ${J(nuove)}, per le regole ${J(attese.map((x) => x.id))}`);
          if (attese.length) conta(ctx, 'accuse segnate dal gioco', attese.length);
        } else if (s.accuse.length !== p.accuse.length) difetto(ctx, 'punti', 'giocando la carta il tavolo ha segnato accuse non dichiarate');
        finestre[seat] = { open: false, need: null, done: new Set() };
        conserva(ctx, [...s.hands.flat(), ...s.stock, ...s.trick.map((t) => t.card), ...s.won.flat()], deck40(), 'gioco');
        const trick = [...p.trick, { seat, card: a.card }];
        if (trick.length < n){ if (s.turn !== (seat + 1) % n) difetto(ctx, 'presa', 'il turno non passa al posto dopo'); return; }
        const w = trick[tVince(trick.map((t) => t.card))].seat;
        if (s.lastTrick?.winner !== w) difetto(ctx, 'presa', `presa a ${s.lastTrick?.winner}, per le regole a ${w}: ${trick.map((t) => t.card).join(' ')}`);
        if (p.stock.length){
          for (let k = 0; k < n; k++){
            const x = (w + k) % n;
            if (!s.hands[x].includes(p.stock[k])) difetto(ctx, 'pescata', `il posto ${x} doveva pescare ${p.stock[k]}`);
            if (o.accuse !== 'no') finestre[x] = { open: true, need: p.stock[k], done: new Set() };
          }
        }
        if (!s.hands.every((h) => !h.length)){ if (s.phase !== 'play' || s.turn !== w) difetto(ctx, 'fine', 'dopo la presa deve uscire chi ha preso'); return; }
        // fine smazzata [pagat, Wikipedia]: terzi per parte, ultima presa un punto, i terzi che avanzano non contano
        const terzi = [0, 1].map((t) => somma(s.won[t], tTerzi));
        const carte = terzi.map((x, t) => Math.floor((x + (t === squadra(w) ? 3 : 0)) / 3));
        if (somma(carte) !== 11) difetto(ctx, 'punti', `i punti di carte non fanno 11: ${carte}`);
        const acc = [0, 0];
        for (const x of s.accuse) acc[x.team] += x.points;
        const capp = o.cappotto ? [0, 1].filter((t) => carte[t] === 0 && acc[t] > 0) : [];
        for (const t of capp){ acc[t] = 0; conta(ctx, 'cappotto: accuse perse'); }
        const punti = carte.map((x, t) => x + acc[t]);
        if (J(punti) !== J(s.summary?.points)) difetto(ctx, 'punti', `punti ${s.summary?.points}, per le regole ${punti} (terzi ${terzi}, ultima ${squadra(w)})`);
        punti.forEach((x, t) => { scores[t] += x; });
        if (J(scores) !== J(s.scores)) difetto(ctx, 'punti', `totali ${s.scores}, per le regole ${scores}`);
        const top = Math.max(...scores), primi = scores.filter((x) => x === top).length;
        if (primi > 1 && top >= o.punti) conta(ctx, 'pari sopra il punteggio: altra smazzata');
        const finita = top >= o.punti && primi === 1;
        if ((s.phase === 'over') !== finita) difetto(ctx, 'fine', `fase ${s.phase} con ${scores} a ${o.punti}`);
        ctx.atteso = { winners: [scores.indexOf(top)] };
      },
      fine(s, st){
        if (st.over && J(st.result.winners) !== J(ctx.atteso?.winners)) difetto(ctx, 'fine', `vincono ${st.result.winners}, per le regole ${ctx.atteso?.winners}`);
      },
    };
  },
  giudica: giudicaTressette,
  campione: (view, legal, mem, ctx) => campioneTressette(view, legal, mem, ctx.rng, false),
  cacciatore: (view, legal, mem, ctx) => campioneTressette(view, legal, mem, ctx.rng, true),
  nonValide(ctx, s, game, chi, legal){
    const out = nonValideCarte(ctx, s, game, chi, legal);
    if (s.phase === 'play' && s.trick.length){
      const fuoriSeme = s.hands[chi].find((c) => !tGiocabili(s.hands[chi], s.trick.map((t) => t.card)).includes(c));
      if (fuoriSeme) out.push([chi, { type: 'gioca', card: fuoriSeme }, 'non risponde al seme', true]);
    }
    if (s.phase === 'play' && !s.trick.length && s.n === 2) out.push([chi, { type: 'gioca', card: s.hands[chi][0], segnale: 'busso' }, 'segnale in due']);
    return out;
  },
};

/** Conto di chi si chiama fuori, da quello che ha visto: prese rifatte una per una dall'ordine delle carte uscite. */
function tContoFuori(view){
  const n = view.seats, squadra = (p) => (n === 4 ? p % 2 : p), mia = squadra(view.seat);
  let leader = (view.dealer + 1) % n, terzi = 0;
  for (let i = 0; i + n <= view.played.length; i += n){
    const carte = view.played.slice(i, i + n);
    const w = (leader + tVince(carte)) % n;
    if (squadra(w) === mia) terzi += somma(carte, tTerzi);
    leader = w;
  }
  return view.scores[mia] + Math.floor(terzi / 3) + somma(view.accuse.filter((x) => x.team === mia), (x) => x.points) + somma(view.pending || [], (x) => x.points);
}

function campioneTressette(view, legal, mem, rng, cacciatore){
  const avanti = legal.find((a) => a.type === 'avanti'); if (avanti) return avanti;
  const acc = legal.find((a) => a.type === 'accusa');
  if (acc && !(cacciatore && rng.next() < 0.3)) return acc;
  const fuori = legal.find((a) => a.type === 'fuori');
  if (fuori){
    if (tContoFuori(view) >= view.target) return fuori;
    if (cacciatore && rng.next() < 0.03) return fuori;          // a torto, apposta: deve perdere
  }
  const giocate = legal.filter((a) => a.type === 'gioca' && !a.segnale);
  if (giocate.length === 1) return giocate[0];
  if (cacciatore && rng.next() < 0.1) return giocate[rng.int(giocate.length)];
  const n = view.seats, io = view.seat, hand = view.hand, trick = view.trick;
  const cards = giocate.map((a) => a.card);
  const visti = new Set([...view.played, ...trick.map((t) => t.card), ...hand]);
  const maestra = (c) => T_ORDINE.slice(0, T_ORDINE.indexOf(rankOf(c))).every((r) => visti.has(`${suitOf(c)}${r}`));
  const lung = (s) => hand.filter((c) => suitOf(c) === s).length;
  const amico = (p) => (n === 4 ? p % 2 === io % 2 : p === io);
  let card;
  if (!trick.length){
    // incassa le carte più alte rimaste (prima quelle che portano punti), poi liscio dal seme più lungo
    const maestre = cards.filter(maestra).sort((a, b) => tTerzi(b) - tTerzi(a) || tForza(b) - tForza(a));
    if (maestre.length) card = maestre[0];
    else {
      const lisci = cards.filter((c) => tTerzi(c) === 0).sort((a, b) => lung(suitOf(b)) - lung(suitOf(a)) || tForza(a) - tForza(b));
      card = lisci[0] || cards.slice().sort((a, b) => tTerzi(a) - tTerzi(b) || tForza(a) - tForza(b))[0];
    }
    // segnale vero: volo con l'ultima carta del seme, altrimenti niente
    const volo = legal.find((a) => a.card === card && a.segnale === 'volo');
    if (volo && rng.next() < 0.5) return volo;
    return giocate.find((a) => a.card === card);
  }
  const lead = suitOf(trick[0].card);
  const best = trick[tVince(trick.map((t) => t.card))];
  const ultimo = trick.length === n - 1;
  const inTavola = somma(trick, (x) => tTerzi(x.card));
  const rispondo = suitOf(cards[0]) === lead;
  const vince = (c) => suitOf(c) === lead && tForza(c) > tForza(best.card);
  const dopoAmici = Array.from({ length: n - 1 - trick.length }, (_, k) => (io + 1 + k) % n).every(amico);
  const sicuroCompagno = amico(best.seat) && (ultimo || dopoAmici || maestra(best.card));
  if (sicuroCompagno){
    // carico: la carta con più terzi che non serve tenere (mai sprecare una maestra se ho altro)
    card = cards.slice().sort((a, b) => tTerzi(b) - tTerzi(a) || (maestra(a) - maestra(b)) || tForza(a) - tForza(b))[0];
  } else if (rispondo){
    const vinc = cards.filter(vince);
    const sicure = vinc.filter((c) => ultimo || dopoAmici || maestra(c));
    if (sicure.length && (inTavola > 0 || ultimo || tTerzi(sicure[0]) > 0)) card = sicure.sort((a, b) => tForza(a) - tForza(b))[0];
    else if (amico(best.seat)) card = cards.slice().sort((a, b) => tTerzi(a) - tTerzi(b) || tForza(a) - tForza(b))[0];
    else {
      const sotto = cards.filter((c) => !vince(c)).sort((a, b) => tTerzi(a) - tTerzi(b) || tForza(a) - tForza(b));
      card = sotto[0] || cards.slice().sort((a, b) => tForza(a) - tForza(b))[0];
    }
  } else {
    // volo: scarto un liscio dal seme più corto, tengo assi e carte alte
    card = cards.slice().sort((a, b) => tTerzi(a) - tTerzi(b) || lung(suitOf(a)) - lung(suitOf(b)) || tForza(a) - tForza(b))[0];
  }
  return giocate.find((a) => a.card === card) || giocate[0];
}

function giudicaTressette(ctx, view, legal, a){
  if (a.type !== 'gioca' || !view.trick.length) return;
  const giocate = legal.filter((x) => x.type === 'gioca' && !x.segnale).map((x) => x.card);
  if (giocate.length < 2) return;
  const n = view.seats, io = view.seat, trick = view.trick;
  if (trick.length !== n - 1) return;                       // solo da ultimo il risultato della presa è certo
  const amico = (p) => (n === 4 ? p % 2 === io % 2 : p === io);
  const conMia = (c) => { const d = trick.concat({ seat: io, card: c }); return d[tVince(d.map((t) => t.card))].seat; };
  const w = conMia(a.card);
  const inTavola = somma(trick, (x) => tTerzi(x.card));
  if (!amico(w) && rankOf(a.card) === 1 && giocate.some((c) => rankOf(c) !== 1)) anomalia(ctx, 'tressette: da ultimo dà l’asso agli avversari', `${a.card} su ${trick.map((t) => t.card).join(' ')}, poteva ${giocate.join(' ')}`);
  if (!amico(w) && inTavola >= 3 && giocate.some((c) => amico(conMia(c)))) anomalia(ctx, 'tressette: da ultimo lascia una presa da un punto che poteva fare', `${a.card} su ${trick.map((t) => t.card).join(' ')}, poteva ${giocate.filter((c) => amico(conMia(c))).join(' ')}`);
  if (amico(w) && w !== io && tTerzi(a.card) === 0 && giocate.some((c) => rankOf(c) === 1)) anomalia(ctx, 'tressette: da ultimo non carica l’asso sulla presa del compagno', `${a.card} su ${trick.map((t) => t.card).join(' ')}`);
}

// ═══════════════════════ TRAVERSONE ═══════════════════════
const B1 = 'B1';
GIOCHI.traversone = {
  rules: traversone, bot: botTraversone, posti: [3, 4, 5, 6, 7, 8], tetto: 20000,
  private: (s) => s.hands.flat(),
  controlli(ctx){
    const n = ctx.seats, o = ctx.options;
    const undici = o.asso === 'undici', T = undici ? 21 : 11;
    const terzi = (c) => (c === B1 && undici ? 33 : tTerzi(c));
    const attivi = Array(n).fill(true), totali = Array(n).fill(0);
    let finita = false, vincitori = null;
    const smazzata = (s) => {
      const k = attivi.filter(Boolean).length;
      const quattro = s.scarti.filter((c) => rankOf(c) === 4).length, cinque = s.scarti.filter((c) => rankOf(c) === 5).length;
      const atteso = k === 3 ? [1, 0] : k === 6 ? [4, 0] : k === 7 ? [4, 1] : [0, 0];
      if (quattro !== atteso[0] || cinque !== atteso[1] || s.scarti.length !== atteso[0] + atteso[1]) difetto(ctx, 'carte', `in ${k} gli scarti sono ${s.scarti.join(' ')}`);
      const quante = (40 - s.scarti.length) / k;
      s.hands.forEach((h, i) => { if (h.length !== (attivi[i] ? quante : 0)) difetto(ctx, 'carte', `il posto ${i} ha ${h.length} carte, ne servono ${attivi[i] ? quante : 0}`); });
      conserva(ctx, [...s.hands.flat(), ...s.scarti], deck40(), 'distribuzione');
      if (!attivi[s.leader]) difetto(ctx, 'presa', 'esce un posto che non gioca più');
    };
    const chiudi = (s) => {
      // chi raggiunge il limite [pagat «31 or more»]
      const prima = attivi.flatMap((x, i) => (x ? [i] : []));
      const arrivati = prima.filter((i) => totali[i] >= o.punti);
      const meno = (posti) => { const m = Math.min(...posti.map((i) => totali[i])); return posti.filter((i) => totali[i] === m); };
      if (!arrivati.length) return;
      if (o.fine === 'primo'){ finita = true; vincitori = meno(prima); return; }
      for (const i of arrivati) attivi[i] = false;
      conta(ctx, 'giocatori eliminati', arrivati.length);
      const restano = attivi.flatMap((x, i) => (x ? [i] : []));
      if (restano.length < 3){ finita = true; vincitori = restano.length ? meno(restano) : meno(arrivati); }
    };
    return {
      inizio(s){ smazzata(s); },
      prima(s, seat, legal){
        if (s.phase === 'play' && !insiemeUguale(legal, tGiocabili(s.hands[seat], s.trick.map((t) => t.card)).map((card) => ({ type: 'gioca', card })))) difetto(ctx, 'mosse', 'non è l’elenco con l’obbligo di rispondere al seme');
      },
      dopo(p, s, seat, a){
        if (a.type === 'avanti'){ smazzata(s); return; }
        if (a.type === 'sola'){
          if (a.scelta === 'togli') totali[seat] -= T; else attivi.forEach((x, i) => { if (x && i !== seat) totali[i] += T; });
          conta(ctx, `sola: ${a.scelta}`);
          chiudi(s);
        } else {
          conserva(ctx, [...s.hands.flat(), ...s.trick.map((t) => t.card), ...s.won.flat(), ...s.scarti], deck40(), 'gioco');
          const vivi = attivi.filter(Boolean).length;
          const trick = [...p.trick, { seat, card: a.card }];
          if (trick.length < vivi){
            let dopo = (seat + 1) % n; while (!attivi[dopo]) dopo = (dopo + 1) % n;
            if (s.turn !== dopo) difetto(ctx, 'presa', 'il turno non passa al prossimo in gioco');
            return;
          }
          const w = trick[tVince(trick.map((t) => t.card))].seat;
          if (s.lastTrick?.winner !== w) difetto(ctx, 'presa', `presa a ${s.lastTrick?.winner}, per le regole a ${w}`);
          if (!s.hands.every((h) => !h.length)){ if (s.turn !== w || s.phase !== 'play') difetto(ctx, 'presa', 'dopo la presa deve uscire chi ha preso'); return; }
          // fine smazzata [Wikipedia]: ognuno tranne chi ha preso l'ultima conta i suoi punti senza i terzi; l'ultima prende il resto
          const punti = s.won.map((list, i) => (attivi[i] && i !== w ? Math.floor(somma(list, terzi) / 3) : null));
          punti[w] = T - somma(punti.filter((x) => x != null));
          if (J(punti) !== J(s.summary?.punti)) difetto(ctx, 'punti', `punti ${s.summary?.punti}, per le regole ${punti}`);
          if (punti[w] === T){
            conta(ctx, undici ? 'sola' : 'cappotto (asso a 1)');
            if (!undici){ attivi.forEach((x, i) => { if (x && i !== w) totali[i] += T; }); chiudi(s); }
            else if (totali[w] >= T){
              if (s.phase !== 'sola' || s.turn !== w) difetto(ctx, 'fine', `sola con ${totali[w]} punti: doveva scegliere ${w}`);
              return;
            } else { attivi.forEach((x, i) => { if (x && i !== w) totali[i] += T; }); chiudi(s); }
          } else {
            punti.forEach((x, i) => { if (x != null) totali[i] += x; });
            chiudi(s);
          }
        }
        if (J(totali) !== J(s.totali)) difetto(ctx, 'punti', `totali ${s.totali}, per le regole ${totali}`);
        if (J(attivi) !== J(s.attivi)) difetto(ctx, 'fine', `in gioco ${s.attivi}, per le regole ${attivi}`);
        if ((s.phase === 'over') !== finita) difetto(ctx, 'fine', `fase ${s.phase}, per le regole ${finita ? 'finita' : 'continua'}`);
        if (totali.some((x) => x < 0)) difetto(ctx, 'punti', 'un punteggio sotto zero');
      },
      fine(s, st){
        if (st.over && J(st.result.winners) !== J(vincitori)) difetto(ctx, 'fine', `vincono ${st.result.winners}, per le regole ${vincitori}`);
      },
    };
  },
  giudica: giudicaTraversone,
  campione: (view, legal, mem, ctx) => campioneTraversone(view, legal, mem, ctx.rng, false),
  cacciatore: (view, legal, mem, ctx) => campioneTraversone(view, legal, mem, ctx.rng, true),
  nonValide(ctx, s, game, chi, legal){
    const out = nonValideCarte(ctx, s, game, chi, legal);
    if (s.phase === 'play' && s.trick.length){
      const fuoriSeme = s.hands[chi].find((c) => !tGiocabili(s.hands[chi], s.trick.map((t) => t.card)).includes(c));
      if (fuoriSeme) out.push([chi, { type: 'gioca', card: fuoriSeme }, 'non risponde al seme', true]);
    }
    if (s.phase === 'play') out.push([chi, { type: 'sola', scelta: 'togli' }, 'sola senza averla fatta']);
    return out;
  },
};

function campioneTraversone(view, legal, mem, rng, cacciatore){
  if (legal.length === 1 || legal[0].type === 'avanti') return legal[0];
  const undici = view.rules.asso === 'undici';
  const terzi = (c) => (c === B1 && undici ? 33 : tTerzi(c));
  if (legal[0].type === 'sola'){
    // dare i punti conviene se così la partita finisce e vinco io, oppure se esce qualcuno
    const io = view.seat, lim = view.limite, T = view.rules.totale;
    const vivi = view.attivi.flatMap((x, i) => (x ? [i] : []));
    const dopoDai = view.totali.map((t, i) => (view.attivi[i] && i !== io ? t + T : t));
    const escono = vivi.filter((i) => i !== io && dopoDai[i] >= lim);
    if (cacciatore) return legal[rng.int(2)];
    return legal.find((a) => a.scelta === (escono.length ? 'dai' : 'togli'));
  }
  // il cacciatore fa il «prenditutto» con il posto 0: gioca sempre la carta più alta, per arrivare alla sola
  if (cacciatore && view.seat === 0) return legal.slice().sort((a, b) => tForza(b.card) - tForza(a.card))[0];
  if (cacciatore && rng.next() < 0.1) return legal[rng.int(legal.length)];
  const cards = legal.map((a) => a.card), trick = view.trick;
  let card;
  if (!trick.length){
    const visti = new Set([...cards, ...(view.scarti || [])]);
    // esce basso: la carta più bassa, dove restano fuori tante carte dello stesso seme (gli altri devono rispondere)
    card = cards.slice().sort((a, b) => (terzi(a) * 3 + tForza(a) * 2 + (a === B1 ? 1000 : 0)) - (terzi(b) * 3 + tForza(b) * 2 + (b === B1 ? 1000 : 0))
      || deck40().filter((c) => suitOf(c) === suitOf(b) && !visti.has(c)).length - deck40().filter((c) => suitOf(c) === suitOf(a) && !visti.has(c)).length)[0];
  } else {
    const lead = suitOf(trick[0].card);
    const best = Math.max(...trick.filter((x) => suitOf(x.card) === lead).map((x) => tForza(x.card)));
    const vivi = view.attivi.filter(Boolean).length;
    const ultimo = trick.length === vivi - 1;
    if (suitOf(cards[0]) !== lead){
      // scarto: l'asso di bastoni, poi gli assi, i tre, i due, le figure alte
      card = cards.slice().sort((a, b) => (terzi(b) * 4 + tForza(b)) - (terzi(a) * 4 + tForza(a)))[0];
    } else {
      const sotto = cards.filter((c) => tForza(c) < best);
      if (sotto.length) card = sotto.sort((a, b) => (b === B1) - (a === B1) || tForza(b) - tForza(a))[0];
      else if (ultimo) card = cards.slice().sort((a, b) => (terzi(a) - tForza(a) * 0.4) - (terzi(b) - tForza(b) * 0.4))[0];
      else card = cards.slice().sort((a, b) => terzi(a) - terzi(b) || tForza(a) - tForza(b))[0];
    }
  }
  return legal.find((a) => a.card === card) || legal[0];
}

function giudicaTraversone(ctx, view, legal, a){
  if (a.type !== 'gioca' || !view.trick.length || legal.length < 2) return;
  const undici = view.rules.asso === 'undici';
  const trick = view.trick, lead = suitOf(trick[0].card), cards = legal.map((x) => x.card);
  const best = Math.max(...trick.filter((x) => suitOf(x.card) === lead).map((x) => tForza(x.card)));
  if (undici && cards.includes(B1) && a.card !== B1 && suitOf(cards[0]) !== lead) anomalia(ctx, 'traversone: senza il seme non scarta l’asso di bastoni', `${a.card} su ${trick.map((t) => t.card).join(' ')}, mano ${view.hand.join(' ')}`);
  if (undici && a.card === B1 && suitOf(B1) === lead && tForza(B1) > best && cards.some((c) => tForza(c) < best)) anomalia(ctx, 'traversone: mette l’asso di bastoni sopra quando poteva stare sotto', `${trick.map((t) => t.card).join(' ')}, mano ${view.hand.join(' ')}`);
  const vivi = view.attivi.filter(Boolean).length;
  if (trick.length === vivi - 1 && suitOf(a.card) === lead && tForza(a.card) > best && cards.some((c) => suitOf(c) === lead && tForza(c) < best) && somma(trick, (x) => (x.card === B1 && undici ? 33 : tTerzi(x.card))) >= 3) anomalia(ctx, 'traversone: da ultimo prende punti che poteva lasciare', `${a.card} su ${trick.map((t) => t.card).join(' ')}, mano ${view.hand.join(' ')}`);
}

// ═══════════════════════ SETTE E MEZZO ═══════════════════════
GIOCHI['sette-e-mezzo'] = {
  rules: setteMezzo, bot: botSette, posti: [2, 3, 4, 5, 6, 7, 8, 10, 12], tetto: 4000,
  // le carte coperte: la prima di ogni mano finché non si scopre
  private: (s) => s.phase === 'riepilogo' || s.phase === 'over' ? [] : s.hands.flatMap((h) => (h && !h.shown ? [h.cards[0]] : [])),
  controlli(ctx){
    const n = ctx.seats, o = ctx.options;
    const tot = n * o.monete;
    const solaMezzo = o.mattaDaSola === 'mezzo punto';
    const val = (carte) => sValore(carte, solaMezzo);
    const reale = (carte) => carte.length === 2 && sValore(carte) === 7.5 && (o.reale !== 'sette e figura dello stesso seme' || carte.includes(MATTA) || suitOf(carte[0]) === suitOf(carte[1]));
    const forza = (h) => (h.state === 'sballato' ? -1 : reale(h.cards) ? 8 : val(h.cards));
    let mani = 1;
    const mano = (s) => {
      const tutte = [...s.stock, ...s.hands.flatMap((h) => (h ? [...h.cards, ...(h.bruciata ? [h.bruciata] : [])] : []))];
      conserva(ctx, tutte, deck40(), 'mano');
    };
    // giroBanco «a ogni mano» (22/12/2026): il banco va al posto dopo che ha gettoni, il reale non lo sposta, e si finisce
    // il giro: dopo le mani scelte si va avanti finché tutti quelli con i gettoni l'hanno tenuto le stesse volte
    const gira = o.giroBanco === 'a ogni mano', tenuto = Array(n).fill(0);
    const giroFinito = (chips) => new Set(tenuto.filter((_, x) => chips[x] > 0)).size <= 1;
    return {
      inizio(s){ tenuto[s.banco]++; mano(s); },
      prima(s, seat, legal){
        if ((s.phase === 'giro' || s.phase === 'banco') && s.turn === seat){
          const h = s.hands[seat];
          const cambio = o.cambio && o.cambio !== 'no' && s.phase === 'giro' && seat !== s.banco && s.stock.length && h.cards.length === 1 && !h.bruciata
            && (rankOf(h.cards[0]) === 4 || (rankOf(h.cards[0]) === 3 && o.cambio === 'il 3 e il 4'));
          const attese = [...(s.stock.length ? [{ type: 'carta' }, { type: 'sto' }] : [{ type: 'sto' }]), ...(cambio ? [{ type: 'cambia' }] : [])];
          if (!insiemeUguale(legal, attese)) difetto(ctx, 'mosse', `mosse ${J(legal)}, per le regole ${J(attese)}`);
        }
      },
      dopo(p, s, seat, a){
        if (somma(s.chips) !== tot || s.chips.some((x) => x < 0)) difetto(ctx, 'gettoni', `gettoni ${s.chips} (totale ${somma(s.chips)} su ${tot})`);
        if (s.phase === 'over'){
          const ultima = (o.mani > 0 && p.hand >= o.mani && (!gira || giroFinito(p.chips))) || p.chips.filter((x) => x > 0).length < 2;
          if (a.type === 'avanti' && !ultima) difetto(ctx, 'fine', 'la partita finisce prima delle mani scelte');
          if (a.type === 'chiudi') conta(ctx, 'partita chiusa dal riepilogo');
          return;
        }
        if (a.type === 'avanti'){
          if (o.mani > 0 && p.hand >= o.mani && (!gira || giroFinito(p.chips))) difetto(ctx, 'fine', 'la partita va avanti dopo l’ultima mano');
          let b = gira ? (p.banco + 1) % n : p.summary.passa ?? p.banco;
          while (p.chips[b] <= 0) b = (b + 1) % n;
          if (s.banco !== b) difetto(ctx, 'fine', `il banco va a ${s.banco}, per le regole a ${b}`);
          tenuto[b]++; if (gira) conta(ctx, 'il banco gira'); if (gira && p.hand >= o.mani && o.mani) conta(ctx, 'mani in più per finire il giro');
          if (p.summary.passa != null) conta(ctx, 'il banco passa per il reale');
          mani++;
          const ordine = []; for (let k = 1; k < n; k++){ const x = (b + k) % n; if (s.chips[x] > 0) ordine.push(x); }
          if (J(ordine) !== J(s.order)) difetto(ctx, 'mosse', 'l’ordine di gioco non comincia dopo il banco');
          mano(s); return;
        }
        if (a.type === 'cambia'){ conta(ctx, 'prima carta cambiata'); mano(s); return; }
        mano(s);
        const h = s.hands[seat], banker = p.phase === 'banco';
        if (a.type === 'carta'){
          const v = val(h.cards);
          if (v > 7.5){
            if (h.state !== 'sballato') difetto(ctx, 'fine', `${v} punti ma non sballato`);
            if (!banker && s.chips[seat] !== p.chips[seat] - p.bets[seat]) difetto(ctx, 'gettoni', 'chi sballa non dà subito il gettone al banco');
            conta(ctx, banker ? 'il banco sballa' : 'un giocatore sballa');
          } else if (v === 7.5){ if (h.state !== 'settemezzo') difetto(ctx, 'fine', 'sette e mezzo non fermato'); conta(ctx, reale(h.cards) ? 'sette e mezzo reale' : 'sette e mezzo con più carte'); }
          else if (s.turn !== seat) difetto(ctx, 'fine', `a ${v} punti il turno passa senza «sto»`);
        }
        if (s.phase === 'riepilogo' && p.phase !== 'riepilogo'){
          // conto della mano [pagat]: chi sballa ha già pagato; il banco vince i pari; il reale si paga doppio
          const b = s.banco, banca = forza(s.hands[b]);
          const chips = p.chips.slice();
          if (a.type === 'carta' && !banker && h.state === 'sballato'){ chips[seat] -= p.bets[seat]; chips[b] += p.bets[seat]; }
          const pari = o.pari === 'nessuno paga';
          const vincenti = [];
          for (const x of s.order){
            const hh = s.hands[x];
            if (hh.state === 'sballato') continue;
            const mia = forza(hh);
            if (mia > banca) vincenti.push(x);
            else if (mia === banca && pari){ /* pari */ } else { chips[x] -= s.bets[x]; chips[b] += s.bets[x]; }
          }
          let passa = null;
          for (const x of vincenti){
            const r = reale(s.hands[x].cards), dovuto = s.bets[x] * (r ? 2 : 1), dato = Math.min(dovuto, chips[b]);
            chips[b] -= dato; chips[x] += dato;
            if (dato < dovuto) conta(ctx, 'banco saltato');
            if (r && passa == null && !gira) passa = x;
          }
          if (J(chips) !== J(s.chips)) difetto(ctx, 'gettoni', `dopo il conto ${s.chips}, per le regole ${chips}`);
          if ((s.summary.passa ?? null) !== passa) difetto(ctx, 'fine', `il banco passa a ${s.summary.passa}, per le regole a ${passa}`);
          if (s.order.every((x) => s.hands[x].state === 'sballato')) conta(ctx, 'sballano tutti: il banco non gioca');
        }
      },
      fine(s, st){
        if (!st.over) return;
        const top = Math.max(...s.chips), w = s.chips.flatMap((x, i) => (x === top ? [i] : []));
        if (J([...st.result.winners].sort((a, b) => a - b)) !== J(w)) difetto(ctx, 'fine', `vincono ${st.result.winners}, per le regole ${w}`);
      },
    };
  },
  giudica: giudicaSette,
  campione: (view, legal, mem, ctx) => campioneSette(view, legal, mem, ctx, false),
  cacciatore: (view, legal, mem, ctx) => campioneSette(view, legal, mem, ctx, true),
  nonValide(ctx, s, game, chi, legal){
    const out = [];
    for (let p = 0; p < ctx.seats; p++) if (p !== chi && game.legal(s, p).length === 0) out.push([p, { type: 'carta' }, 'carta fuori turno']);
    if (s.phase === 'giro' && !legal.some((x) => x.type === 'cambia')) out.push([chi, { type: 'cambia' }, 'cambio non ammesso']);
    if (s.phase !== 'riepilogo') out.push([chi, { type: 'avanti' }, 'avanti a mano in corso']);
    if (s.phase === 'riepilogo') for (let p = 0; p < ctx.seats; p++) if (p !== s.banco) out.push([p, { type: 'avanti' }, 'avanti di chi non è il banco']);
    return out;
  },
};

/** Le carte che il posto non vede: tutte meno le sue, quelle scoperte degli altri e quella cambiata che vede. */
function sIgnote(view){
  const visti = new Set();
  view.players.forEach((p) => { for (const c of p.cards) if (c) visti.add(c); if (p.bruciata) visti.add(p.bruciata); });
  return deck40().filter((c) => !visti.has(c));
}

function campioneSette(view, legal, mem, ctx, cacciatore){
  const rng = ctx.rng;
  if (legal.every((a) => a.type === 'chiudi')) return cacciatore && rng.next() < 0.01 ? legal[0] : null;
  if (legal.some((a) => a.type === 'avanti')) return cacciatore && rng.next() < 0.01 ? legal.find((a) => a.type === 'chiudi') : legal.find((a) => a.type === 'avanti');
  if (legal.length === 1) return legal[0];
  const cambia = legal.find((a) => a.type === 'cambia');
  if (cambia) return cambia;                                    // un 3 o un 4 coperto: la carta che promette meno
  const me = view.players[view.seat], tot = me.total;
  const carta = legal.find((a) => a.type === 'carta'), sto = legal.find((a) => a.type === 'sto');
  if (!carta) return sto;
  if (cacciatore){
    const r = rng.next();
    if (r < 0.08) return sto;                                   // sta a qualunque punto, anche a mezzo
    if (r < 0.16) return carta;                                 // chiede anche a 7
  }
  const ignote = sIgnote(view);
  const mie = me.cards;
  const pSballo = ignote.filter((c) => sValore([...mie, c]) > 7.5).length / ignote.length;
  if (view.phase !== 'banco' || view.seat !== view.banco){
    if (tot < 5) return carta;
    if (tot === 5) return pSballo < 0.45 ? carta : sto;
    return sto;
  }
  // da banco: quanto rende stare e quanto rende chiedere una carta (poi stare), sulle carte che non vedo
  const rivali = view.order.map((x) => ({ x, p: view.players[x], bet: view.bets[x] })).filter((r) => r.p.state !== 'sballato');
  const distr = rivali.map((r) => {
    if (r.p.total != null) return [{ v: r.p.state === 'settemezzo' && r.p.reale ? 8 : r.p.total, w: 1 }];
    const scoperte = r.p.cards.filter(Boolean);
    const possibili = ignote.map((c) => [c, ...scoperte]).filter((cc) => sValore(cc) <= 7.5);
    return possibili.map((cc) => ({ v: cc.length === 2 && sValore(cc) === 7.5 ? 8 : sValore(cc), w: 1 / possibili.length }));
  });
  const rende = (banca) => somma(rivali.map((r, i) => somma(distr[i], (d) => d.w * (d.v > banca ? -r.bet * (d.v === 8 ? 2 : 1) : r.bet))));
  const forzaMia = (cc) => (cc.length === 2 && sValore(cc) === 7.5 ? 8 : sValore(cc));
  const stare = rende(forzaMia(mie));
  const chiedere = somma(ignote, (c) => { const cc = [...mie, c]; const v = sValore(cc); return v > 7.5 ? -somma(rivali, (r) => r.bet) : rende(forzaMia(cc)); }) / ignote.length;
  return chiedere > stare ? carta : sto;
}

function giudicaSette(ctx, view, legal, a){
  if (!legal.some((x) => x.type === 'carta') || !legal.some((x) => x.type === 'sto')) return;
  const me = view.players[view.seat], tot = me.total;
  if (tot == null) return;
  const banco = view.seat === view.banco && view.phase === 'banco';
  if (!banco && a.type === 'sto' && tot < 4) anomalia(ctx, 'sette e mezzo: sta sotto 4 punti', `sta a ${tot} con ${me.cards.join(' ')}`);
  if (!banco && a.type === 'carta' && tot >= 6.5) anomalia(ctx, 'sette e mezzo: chiede carta a 6 e mezzo o più', `${tot} con ${me.cards.join(' ')}`);
  if (banco){
    const rivali = view.order.map((x) => view.players[x]).filter((p) => p.state !== 'sballato');
    const tuttiNoti = rivali.every((p) => p.total != null);
    if (a.type === 'carta' && tuttiNoti && rivali.every((p) => p.total <= tot && !p.reale)) anomalia(ctx, 'sette e mezzo: il banco chiede carta quando ha già vinto', `banco ${tot}, rivali ${rivali.map((p) => p.total).join(' ')}`);
    if (a.type === 'sto' && rivali.length && rivali.every((p) => (p.total ?? p.open + 0.5) > tot)) anomalia(ctx, 'sette e mezzo: il banco sta quando perde di sicuro con tutti', `banco ${tot}`);
  }
}

// ═══════════════════════ MERCANTE IN FIERA ═══════════════════════
GIOCHI['mercante-in-rete'] = {
  rules: mercante, bot: null, posti: [3, 4, 5, 6, 8, 10, 15, 20], tetto: 30000,
  controlli(ctx){
    const n = ctx.seats, o = ctx.options;
    const tot = n * o.monete;
    let colpi = 0;
    return {
      inizio(s){
        conserva(ctx, [...s.prizeCards, ...s.deckB], FIGURE_IDS, 'mazzo del mercante');
        conserva(ctx, [...s.hands.flat(), ...s.auction], FIGURE_IDS, 'mazzo dei giocatori');
        const each = s.hands[0].length;
        if (s.hands.some((h) => h.length !== each)) difetto(ctx, 'carte', 'mani di lunghezza diversa');
      },
      dopo(p, s, seat, a){
        if (somma(s.chips) + s.pot !== tot || s.chips.some((x) => x < 0) || s.pot < 0) difetto(ctx, 'gettoni', `gettoni ${s.chips} + premi ${s.pot} su ${tot}`);
        const pagate = s.payouts.filter((x) => x.seat != null).map((x) => x.card);
        conserva(ctx, [...s.hands.flat(), ...s.lost.flat(), ...s.auction, ...(s.lot?.cards || []), ...s.unsold, ...pagate], FIGURE_IDS, 'carte dei giocatori');
        if (p.phase === 'asta' && s.phase !== 'asta'){
          const somme = somma(s.prizeAmounts);
          if (somme !== s.pot) difetto(ctx, 'gettoni', `i premi fanno ${somme}, il montepremi ${s.pot}`);
          if (s.prizeAmounts.some((x, i) => i && x < s.prizeAmounts[i - 1])) difetto(ctx, 'gettoni', `premi non in ordine crescente: ${s.prizeAmounts}`);
        }
        if (a.type === 'estrai'){
          const card = p.deckB[p.drawn], owner = p.hands.findIndex((h) => h.includes(card));
          if (owner >= 0 && (s.hands[owner].includes(card) || !s.lost[owner].includes(card))) difetto(ctx, 'carte', `estratta ${card}: il posto ${owner} doveva perderla`);
          if (s.offers.some((x) => x.card === card)) difetto(ctx, 'carte', 'la carta estratta è ancora in vendita');
          if (owner < 0) conta(ctx, 'carta estratta di nessuno');
        }
        if (a.type === 'scopri'){
          const i = p.revealed, card = p.prizeCards[i], owner = p.hands.findIndex((h) => h.includes(card));
          const amount = p.prizeAmounts[i] + p.carry;
          if (owner >= 0 && s.chips[owner] !== p.chips[owner] + amount) difetto(ctx, 'gettoni', `premio ${i}: ${owner} doveva prendere ${amount}`);
          if (owner < 0){ conta(ctx, 'premio di nessuno'); if (i < p.prizeCards.length - 1 && s.carry !== amount) difetto(ctx, 'gettoni', 'il premio di nessuno non passa al successivo'); }
        }
        // il martelletto: tre colpi senza offerte in mezzo, al terzo la carta va a chi ha offerto di più (o resta fuori)
        if (a.type === 'offri' || a.type === 'lotto' || a.type === 'apri') colpi = 0;
        if (a.type === 'batti'){
          colpi++;
          if ((s.lot == null) !== (colpi === 3)) difetto(ctx, 'asta', `colpo ${colpi} di martelletto, lotto ${s.lot ? 'ancora aperto' : 'chiuso'}`);
          if (!s.lot){
            const { by, bid, cards } = p.lot;
            const chips = p.chips.map((x, i) => (i === by ? x - bid : x));
            if (J(chips) !== J(s.chips) || s.pot !== p.pot + (by == null ? 0 : bid)) difetto(ctx, 'gettoni', `asta chiusa: gettoni ${s.chips}, premi ${s.pot}`);
            if (by != null && cards.some((c) => !s.hands[by].includes(c))) difetto(ctx, 'carte', 'chi vince l’asta non ha le carte');
            conta(ctx, by == null ? 'lotti senza offerte' : 'lotti venduti');
          }
        }
        // una carta passa di mano: al prezzo visto, da chi l'aveva a chi la prende
        const scambio = a.type === 'compra' ? { card: a.card, da: p.offers.find((x) => x.card === a.card)?.seat, a: seat, price: p.offers.find((x) => x.card === a.card)?.price } : a.type === 'accetta' ? { card: a.card, da: seat, a: a.da, price: a.price } : null;
        if (scambio){
          if (a.price !== scambio.price) difetto(ctx, 'gettoni', `prezzo ${a.price}, in vendita a ${scambio.price}`);
          const chips = p.chips.map((x, i) => x - (i === scambio.a ? scambio.price : 0) + (i === scambio.da ? scambio.price : 0));
          if (J(chips) !== J(s.chips)) difetto(ctx, 'gettoni', `scambio: gettoni ${s.chips}, per le regole ${chips}`);
          if (!p.hands[scambio.da].includes(a.card) || !s.hands[scambio.a].includes(a.card)) difetto(ctx, 'carte', 'la carta non passa da chi l’aveva a chi l’ha presa');
          conta(ctx, a.type === 'compra' ? 'carte comprate tra giocatori' : 'richieste accettate');
        }
        if (['chiedi', 'rifiuta', 'disdici'].includes(a.type)) conta(ctx, `mosse «${a.type}»`);
        for (const r of s.richieste) if (!s.hands[r.a].includes(r.card) || s.chips[r.da] < r.price) difetto(ctx, 'carte', `richiesta senza carta o senza gettoni: ${J(r)}`);
        if (s.offers.some((x) => !s.hands[x.seat].includes(x.card))) difetto(ctx, 'carte', 'in vendita una carta che il venditore non ha');
        if (s.phase === 'over'){
          if (s.pot !== 0 || s.carry !== 0) difetto(ctx, 'gettoni', `a fine partita restano ${s.pot} gettoni nei premi`);
          if (s.revealed !== s.prizeCards.length) difetto(ctx, 'fine', 'la partita finisce prima di scoprire tutti i premi');
          if (s.split) conta(ctx, 'premio finale diviso fra tutti');
        }
      },
      fine(s, st){
        if (!st.over) return;
        const top = Math.max(...s.chips), w = s.chips.flatMap((x, i) => (x === top ? [i] : []));
        if (J([...st.result.winners].sort((a, b) => a - b)) !== J(w)) difetto(ctx, 'fine', `vincono ${st.result.winners}, per le regole ${w}`);
      },
    };
  },
  campione: null, cacciatore: null,
  nonValide(ctx, s, game, chi){
    const out = [];
    const altro = (s.mercante + 1) % ctx.seats;
    out.push([altro, { type: 'estrai' }, 'estrae chi non è il mercante']);
    if (s.lot) out.push([altro, { type: 'offri', amount: s.lot.bid + 3 }, 'rilancio di 3']);
    if (s.offers?.length) out.push([s.offers[0].seat, { type: 'compra', card: s.offers[0].card, price: s.offers[0].price }, 'compra la sua carta'],
      [chi, { type: 'compra', card: s.offers[0].card, price: s.offers[0].price - 1 }, 'compra a un prezzo che si è inventato']);
    out.push([altro, { type: 'batti' }, 'batte il martelletto chi non è il mercante'], [altro, { type: 'apri' }, 'apre l’asta chi non è il mercante'], [altro, { type: 'finisci' }, 'finisce chi non è il mercante']);
    out.push([chi, { type: 'accetta', card: 'nessuna', da: altro, price: 2 }, 'accetta una richiesta che non c’è']);
    if (s.hands[chi].length) out.push([chi, { type: 'chiedi', card: s.hands[chi][0], price: 2 }, 'chiede la sua carta']);
    out.push([chi, { type: 'vendi', card: 'nessuna', price: 5 }, 'vende una carta che non ha']);
    return out;
  },
};

/** Quanto vale una figura che non è ancora uscita: i premi che restano diviso le carte del mazzo del mercante ancora coperte. */
function mValore(view){
  const premi = view.prizes.filter((x) => !x.open);
  const coperte = view.left + premi.length;
  return coperte ? (somma(premi, (x) => x.amount) + view.carry) / coperte : 0;
}

/** Un passo del Mercante: chi vuole offre, vende o compra; se nessuno vuole, il mercante va avanti. */
function passoMercante(m, ctx, cacciatore){
  const rng = ctx.rng, n = ctx.seats;
  const ordine = Array.from({ length: n }, (_, i) => i).sort(() => rng.next() - 0.5);
  const s = m.state();
  if (s.phase === 'asta' && s.lot){
    for (const p of ordine){
      const legal = m.legal(p).filter((a) => a.type === 'offri');
      if (!legal.length) continue;
      const view = m.view(p);
      const k = view.lot.cards.length, pot = view.pot;
      // compro finché il valore atteso delle carte (il montepremi cresce con la mia offerta) supera il prezzo
      const vale = (b) => k * (pot + b) / 40 - b;
      const scelta = cacciatore ? (rng.next() < 0.35 ? legal[rng.int(legal.length)] : null) : legal.find((a) => vale(a.amount) > 0.01) || null;
      if (scelta) return [p, scelta];
    }
    return [s.mercante, m.legal(s.mercante).find((a) => a.type === 'batti')];                             // nessuno rilancia: un colpo di martelletto
  }
  if (s.phase === 'finale') return [s.mercante, { type: 'finisci' }];
  if (s.phase === 'asta'){                                        // il mercante sceglie quante carte, o lo fa il tavolo («apri»)
    const lotti = m.legal(s.mercante).filter((a) => a.type === 'lotto' || (cacciatore && a.type === 'apri'));
    return [s.mercante, lotti[cacciatore ? rng.int(lotti.length) : 0]];
  }
  // estrazione e premi: compravendita, al più qualche scambio per carta estratta
  if ((ctx.mem.scambi || 0) < (cacciatore ? 8 : 4)){
    for (const p of ordine){
      const legal = m.legal(p), view = m.view(p), v = mValore(view);
      const compra = legal.filter((a) => a.type === 'compra');
      const buona = cacciatore ? compra[rng.int(compra.length + 2)] : compra.find((a) => view.offers.find((x) => x.card === a.card).price < v);
      if (buona){ ctx.mem.scambi = (ctx.mem.scambi || 0) + 1; return [p, buona]; }
      const mie = view.hands[p].filter((c) => !view.offers.some((x) => x.card === c));
      if (mie.length && rng.next() < (cacciatore ? 0.3 : 0.1)){
        const prezzi = legal.filter((a) => a.type === 'vendi' && a.card === mie[0]);
        const prezzo = cacciatore ? prezzi[rng.int(prezzi.length)] : prezzi.find((a) => a.price >= v) || prezzi.at(-1);
        if (prezzo){ ctx.mem.scambi = (ctx.mem.scambi || 0) + 1; return [p, prezzo]; }
      }
      // le richieste: chi ha la carta accetta se il prezzo supera quello che vale, chi le vuole offre un po' meno
      const chiesta = legal.filter((a) => a.type === 'accetta');
      if (chiesta.length && rng.next() < 0.6){
        const si = cacciatore ? chiesta[rng.int(chiesta.length)] : chiesta.find((a) => a.price >= v);
        const a = si && rng.next() < 0.8 ? si : legal.find((x) => x.type === 'rifiuta');
        ctx.mem.scambi = (ctx.mem.scambi || 0) + 1; return [p, a];
      }
      if (rng.next() < (cacciatore ? 0.15 : 0.05)){
        const chiedi = legal.filter((a) => a.type === 'chiedi' && (cacciatore || a.price < v)), disdici = legal.find((a) => a.type === 'disdici');
        const a = disdici || chiedi[rng.int(chiedi.length || 1)];
        if (a){ ctx.mem.scambi = (ctx.mem.scambi || 0) + 1; return [p, a]; }
      }
      const togli = legal.find((a) => a.type === 'togli');
      if (togli && cacciatore && rng.next() < 0.2){ ctx.mem.scambi = (ctx.mem.scambi || 0) + 1; return [p, togli]; }
    }
  }
  ctx.mem.scambi = 0;
  return [s.mercante, m.legal(s.mercante).find((a) => a.type === 'estrai' || a.type === 'scopri')];
}

// ───────────────────────────── la partita ─────────────────────────────
const LIVELLI = ['facile', 'normale', 'bravo'];

/** Varianti per l'indice i: ogni chiave gira sui suoi valori (con salti diversi), solo dove vale per quei posti. */
function variantiPer(rules, posti, i){
  // ogni opzione prende un valore da un numero mescolato (partita e nome dell'opzione), così con abbastanza partite
  // escono tutti i valori di tutte le opzioni, anche quelle che valgono solo con un certo numero di posti
  const out = {};
  for (const [key, d] of Object.entries(rules.options || {})){
    if (!Array.isArray(d.values) || d.values.length < 2) continue;
    if (d.when?.seats && !d.when.seats.includes(posti)) continue;
    out[key] = d.values[parseInt(semeDa(`${i}/${key}`).slice(0, 8), 16) % d.values.length];
  }
  return out;
}

/**
 * Gioca una partita. politica: computer, campione, cacciatore, sfida. → ctx con difetti, eventi, anomalie del computer.
 */
export function giocaPartita({ id, politica, indice, base = 'audit', partite = 1 }){
  const G = GIOCHI[id];
  const seats = G.posti[indice % G.posti.length];
  const options = variantiPer(G.rules, seats, Math.floor(indice / G.posti.length) + indice);
  const seed = semeDa(`${base}/${id}/${politica}/${indice}`);
  const m = createMatch(G.rules, { seats, options, seed });
  const ctx = { id, seats, options: m.options, seed, politica, indice, rng: createRng(semeDa(`${seed}/mosse`)), difetti: [], eventi: {}, anomalie: {}, esempi: {}, mosse: 0, mem: {} };
  const livelli = Array.from({ length: seats }, (_, p) => LIVELLI[(indice + p) % 3]);
  const mem = Array.from({ length: seats }, () => ({}));
  const chiUsa = (p) => (politica === 'sfida' ? (p % 2 === 0 ? 'campione' : 'computer') : politica);
  const ck = G.controlli(ctx);
  ck.inizio?.(m.state());
  for (;;){
    const st = m.status();
    if (st.over) break;
    if (ctx.mosse >= G.tetto){ difetto(ctx, 'infinita', `oltre ${G.tetto} mosse`); break; }
    const movers = [];
    for (let p = 0; p < seats; p++){ const l = m.legal(p); if (l.length) movers.push([p, l]); }
    if (!movers.length){ difetto(ctx, 'ferma', `fase ${m.state().phase}: nessuno ha mosse`); break; }
    if (st.turn != null && !movers.some(([p]) => p === st.turn)) difetto(ctx, 'turno', `tocca a ${st.turn}, che non ha mosse`);
    let seat, action;
    const stato = m.state();
    if (id === 'mercante-in-rete'){
      [seat, action] = passoMercante(m, ctx, politica === 'cacciatore');
    } else if (id === 'sette-e-mezzo' && stato.options.mani === 0 && stato.hand >= 25 && stato.phase === 'riepilogo'){
      // «Finché volete»: dopo 25 mani il capotavola chiude, come farebbe al tavolo
      seat = 0; action = { type: 'chiudi' };
    } else {
      const turno = movers.find(([p]) => p === st.turn) || movers[ctx.rng.int(movers.length)];
      seat = turno[0];
      const legal = turno[1], view = m.view(seat), uso = chiUsa(seat);
      if (uso === 'computer'){
        action = G.bot(view, legal, { level: livelli[seat], rnd: () => ctx.rng.next() });
        ctx.livello = livelli[seat]; ctx.mosseComputer = (ctx.mosseComputer || 0) + (ctx.livello === 'facile' ? 0 : 1);
        if (G.giudica && action) G.giudica(ctx, view, legal, action);
      } else action = G[uso](view, legal, mem[seat], ctx);
      if (action == null){
        // nessuna scelta (il computer non chiude il Sette e mezzo): tocca a un altro che ha una mossa diversa da «chiudi»
        const altro = movers.find(([p, l]) => p !== seat && l.some((x) => x.type !== 'chiudi')) || [seat, legal];
        seat = altro[0]; action = altro[1].find((x) => x.type !== 'chiudi') || altro[1][0];
      }
    }
    const prima = m.state(), json = J(prima);
    const legal = m.legal(seat);
    if (!legal.some((x) => J(x) === J(action))){ difetto(ctx, 'mosse', `la politica ha scelto una mossa non valida ${J(action)} (errore dello strumento)`); break; }
    ck.prima?.(prima, seat, legal);
    if (politica === 'cacciatore' && ctx.rng.next() < 0.2 && G.nonValide) provaNonValide(ctx, m, G, seat, legal);
    try { m.act(seat, action); } catch (e){ difetto(ctx, 'rifiutata', `${J(action)} del posto ${seat}: ${e.message}`); break; }
    if (J(prima) !== json) difetto(ctx, 'impura', 'apply ha cambiato lo stato ricevuto');
    ctx.mosse++;
    ck.dopo(prima, m.state(), seat, action);
    if (G.private && ctx.mosse % 7 === 0) tvSenzaMani(ctx, G.rules, m.state(), G.private(m.state()));
  }
  const st = m.status();
  ck.fine?.(m.state(), st);
  if (st.over){
    // dopo la fine nessuna mossa
    for (let p = 0; p < seats; p++) if (m.legal(p).some((a) => a.type !== 'chiudi')) { difetto(ctx, 'fine', `a partita finita il posto ${p} ha ancora mosse`); break; }
    const json = J(m.state());
    try { m.act(0, { type: 'avanti' }); difetto(ctx, 'passata', 'una mossa dopo la fine è stata accettata'); } catch (e){ if (!(e instanceof RuleError)) difetto(ctx, 'passata', `dopo la fine: errore non previsto ${e.message}`); }
    if (J(m.state()) !== json) difetto(ctx, 'cambiata', 'una mossa dopo la fine ha cambiato lo stato');
  }
  ctx.risultato = st.over ? st.result : null;
  return ctx;
}

/** Il cacciatore prova mosse non valide: il motore deve rifiutarle (con act e con apply) senza cambiare lo stato. */
function provaNonValide(ctx, m, G, chi, legal){
  const s = m.state(), json = J(s);
  for (const [p, a, cosa, diretta] of G.nonValide(ctx, s, G.rules, chi, legal)){
    if (m.legal(p).some((x) => J(x) === J(a))) continue;
    let passata = false;
    try { m.act(p, a); passata = true; } catch (e){ if (!(e instanceof RuleError)) difetto(ctx, 'passata', `${cosa}: errore non previsto ${e.message}`); }
    if (passata){ difetto(ctx, 'passata', `${cosa}: ${J(a)} del posto ${p} accettata`); return; }
    if (J(m.state()) !== json){ difetto(ctx, 'cambiata', `${cosa}: lo stato è cambiato`); return; }
    if (diretta){
      // il contratto: anche apply, chiamato da solo, rifiuta la mossa
      try { G.rules.apply(s, p, a); difetto(ctx, 'passata', `${cosa}: apply accetta ${J(a)} (act la ferma solo perché non è in legal)`); } catch (e){ if (!(e instanceof RuleError)) difetto(ctx, 'passata', `${cosa}: apply lancia ${e.message}`); }
      if (J(s) !== json) difetto(ctx, 'cambiata', `${cosa}: apply ha cambiato lo stato`);
    }
    conta(ctx, 'mosse non valide rifiutate');
  }
}

// ───────────────────────────── riga di comando ─────────────────────────────
const POLITICHE = ['computer', 'campione', 'cacciatore', 'sfida'];

export function audit({ partite = 150, giochi = Object.keys(GIOCHI), politiche = POLITICHE, base = 'audit' } = {}){
  const out = {};
  for (const id of giochi){
    const G = GIOCHI[id];
    const righe = {};
    for (const politica of politiche){
      if (id === 'mercante-in-rete' && (politica === 'computer' || politica === 'sfida')) continue;
      const r = { partite: 0, finite: 0, mosse: 0, massimo: 0, difetti: [], eventi: {}, anomalie: {}, esempi: {}, posti: new Set(), varianti: new Set(), mosseComputer: 0, vittorie: {} };
      for (let i = 0; i < partite; i++){
        const ctx = giocaPartita({ id, politica, indice: i, base });
        r.partite++; if (ctx.risultato) r.finite++;
        r.mosse += ctx.mosse; r.massimo = Math.max(r.massimo, ctx.mosse); r.mosseComputer += ctx.mosseComputer || 0;
        r.posti.add(ctx.seats);
        for (const [k, v] of Object.entries(ctx.options)) r.varianti.add(`${k}=${v}`);
        for (const d of ctx.difetti) if (r.difetti.length < 30) r.difetti.push({ ...d, rifai: `${id}:${politica}:${i}`, posti: ctx.seats, opzioni: ctx.options });
        for (const [k, v] of Object.entries(ctx.eventi)) r.eventi[k] = (r.eventi[k] || 0) + v;
        for (const [k, v] of Object.entries(ctx.anomalie)){ r.anomalie[k] = (r.anomalie[k] || 0) + v; if (!r.esempi[k]) r.esempi[k] = { ...ctx.esempi[k], rifai: `${id}:${politica}:${i}` }; }
        if (politica === 'sfida' && ctx.risultato){
          // vittorie per posto: in quattro a coppie una parte per lato; altrimenti i posti pari sono campioni, i dispari computer
          const w = ctx.risultato.winners || [];
          const coppie = ctx.seats === 4 && (id === 'briscola' || id === 'tressette');
          const parte = (x) => (x % 2 === 0 ? 'campione' : 'computer');
          const quanti = coppie ? { campione: 1, computer: 1 } : { campione: Math.ceil(ctx.seats / 2), computer: Math.floor(ctx.seats / 2) };
          r.vittorie.postiCampione = (r.vittorie.postiCampione || 0) + quanti.campione;
          r.vittorie.postiComputer = (r.vittorie.postiComputer || 0) + quanti.computer;
          if (w.length !== 1) r.vittorie.pari = (r.vittorie.pari || 0) + 1;
          else r.vittorie[parte(w[0])] = (r.vittorie[parte(w[0])] || 0) + 1;
        }
      }
      r.posti = [...r.posti].sort((a, b) => a - b); r.varianti = [...r.varianti].sort();
      righe[politica] = r;
    }
    out[id] = righe;
  }
  return out;
}

function main(){
  const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d; };
  const rifai = arg('rifai');
  if (rifai){
    const [id, politica, indice] = rifai.split(':');
    const ctx = giocaPartita({ id, politica, indice: Number(indice), base: arg('seme', 'audit') });
    console.log(JSON.stringify({ posti: ctx.seats, opzioni: ctx.options, seme: ctx.seed, mosse: ctx.mosse, difetti: ctx.difetti, eventi: ctx.eventi, anomalie: ctx.anomalie, esempi: ctx.esempi, risultato: ctx.risultato }, null, 2));
    process.exit(ctx.difetti.length ? 1 : 0);
  }
  const t0 = Date.now();
  const res = audit({ partite: Number(arg('partite', 150)), giochi: arg('giochi') ? arg('giochi').split(',') : undefined, politiche: arg('politiche') ? arg('politiche').split(',') : undefined, base: arg('seme', 'audit') });
  let difetti = 0;
  for (const [id, righe] of Object.entries(res)){
    console.log(`\n== ${id}`);
    for (const [pol, r] of Object.entries(righe)){
      difetti += r.difetti.length;
      const v = r.vittorie, quota = (k, posti) => (posti ? `${(100 * (v[k] || 0) / posti).toFixed(0)}% a posto` : '');
      const sfida = v.postiCampione ? ` · vittorie campione ${v.campione || 0} (${quota('campione', v.postiCampione)}), computer ${v.computer || 0} (${quota('computer', v.postiComputer)}), pari ${v.pari || 0}` : '';
      console.log(`  ${pol.padEnd(10)} partite ${r.partite} finite ${r.finite} mosse ${r.mosse} (max ${r.massimo}, computer normale/bravo ${r.mosseComputer}) posti ${r.posti.join(' ')} varianti ${r.varianti.length} difetti ${r.difetti.length}${sfida}`);
      for (const d of r.difetti.slice(0, 8)) console.log(`     DIFETTO ${d.tipo} [${d.rifai}, mossa ${d.mossa}] ${d.dettaglio}`);
      const ev = Object.entries(r.eventi).map(([k, v]) => `${k}: ${v}`).join(' · ');
      if (ev) console.log(`     eventi: ${ev}`);
      for (const [k, v] of Object.entries(r.anomalie)) console.log(`     computer: ${k} ×${v} (es. [${r.esempi[k].rifai}] ${r.esempi[k].dettaglio})`);
    }
  }
  console.log(`\nDifetti: ${difetti}. Tempo: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const file = arg('json');
  if (file) writeFileSync(file, JSON.stringify(res, null, 2));
  process.exit(difetti ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
