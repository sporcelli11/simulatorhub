// Ramino · giocatore del computer. Vede soltanto la propria vista: la sua mano, i giochi in tavola, l'ultima carta del
// pozzo. Non conosce le mani degli altri né il tallone. Gioca così:
// - con l'apertura libera prende dal pozzo la carta che fa un gioco con la sua mano o che si attacca in tavola («facile»
//   solo a volte); con l'apertura a 50 la prende quando la regola lo permette (si può usare subito per costruzione);
// - per l'apertura a 50 cerca giochi e attacchi che arrivino ai punti (cercaApertura delle regole) e li prepara uno alla
//   volta, poi apre;
// - se può chiudere in questo turno lo fa: con poche carte cerca una fila di calate e attacchi, jolly compreso
//   (pianoChiusura del computer della Scala 40; audit del 18/12/2026); con tante, se può calare tutto tranne lo scarto
//   (closeInHandPlan della Scala 40);
// - poi cala i giochi più lunghi («bravo»: quelli che tolgono più punti dalla mano), attacca le carte che si attaccano
//   (il jolly solo se deve), riprende i jolly;
// - scarta la carta che serve meno: la più alta tra quelle senza compagne vicine («facile» scarta spesso a caso); se un
//   altro ha 3 carte o meno, non quella che si attacca in tavola (gliela darebbe per chiudere).
// Non si blocca mai: se un piano non riesce più, scarta; se deve usare la carta del pozzo per aprire, rifà il piano da
// capo (riprende in mano ciò che ha preparato).
import { face, isJolly, cardPoints, closeInHandPlan, meldsFrom, attachOptions } from '../scala-40/rules.js';
import { pianoChiusura } from '../scala-40/bot.js';
import { cercaApertura } from './rules.js';

const of = (legal, type) => legal.filter((a) => a.type === type);
const keyOf = (id) => (isJolly(id) ? 'J' : face(id));
const facesKey = (ids) => ids.map(keyOf).sort().join(',');
const suit = (id) => face(id)[0];
const rank = (id) => Number(face(id).slice(1));

/** Quanto serve una carta alla mano: compagne dello stesso valore o vicine nello stesso seme. */
function usefulness(id, hand){
  if (isJolly(id)) return 100;
  let u = 0;
  for (const o of hand){
    if (o === id || isJolly(o) || face(o) === face(id)) continue;
    if (rank(o) === rank(id) && suit(o) !== suit(id)) u += 2;
    else if (suit(o) === suit(id)){
      const d = Math.abs(rank(o) - rank(id));
      const dAce = rank(id) === 1 || rank(o) === 1 ? Math.min(d, 14 - Math.max(rank(o), rank(id))) : d;
      if (dAce === 1) u += 2; else if (dAce === 2) u += 1;
    }
  }
  return u;
}

/** C'è un altro, ancora in gioco, con 3 carte o meno che può prendere lo scarto (per attaccarlo e magari chiudere)? */
const qualcunoVicino = (view) => (view.handCounts || []).some((n, p) => p !== view.seat && !view.out?.[p] && n > 0 && n <= 3 && (view.opened?.[p] || !(view.soglia > 0)));
/** Lo scarto: la carta più alta tra quelle senza compagne vicine, mai il jolly («facile» spesso a caso). Se un altro è
 *  vicino a chiudere, non la carta che si attacca a un gioco in tavola: dal pozzo gliela regalerebbe (audit del
 *  18/12/2026). */
function bestDiscard(legal, hand, level, rnd, view = {}){
  const list = of(legal, 'scarta');
  if (!list.length) return null;
  if (level === 'facile' && rnd() < 0.6) return list[Math.floor(rnd() * list.length)];
  const vicino = qualcunoVicino(view);
  const regalo = (c) => vicino && (view.melds || []).some((m) => attachOptions(m, c).length > 0);
  const score = (a) => cardPoints(a.card) - usefulness(a.card, hand) * 6 - (isJolly(a.card) ? 1000 : 0) - (regalo(a.card) ? 40 : 0);
  return list.reduce((best, a) => (score(a) > score(best) ? a : best), list[0]);
}

/** La mossa valida che corrisponde a un passo di un piano (stesse facce, stesso jolly; stesso gioco e posto). */
function mossaDi(legal, passo){
  if (passo.type === 'attacca') return legal.find((a) => a.type === 'attacca' && a.meld === passo.meld && a.as === passo.as && keyOf(a.card) === keyOf(passo.card)) || null;
  const k = facesKey(passo.cards);
  return legal.find((a) => (a.type === 'prepara' || a.type === 'cala') && facesKey(a.cards) === k && a.jolly === passo.jolly) || null;
}

/** L'apertura a 50 che si prepara: il prossimo passo del piano; se il piano non c'è più, scarta o ricomincia. */
function preparaApertura(view, legal, level, rnd){
  const pool = view.libere || [];
  const target = (view.soglia || 0) - (view.stagePoints || 0);
  const opzioni = { target, must: view.must || null, keep: view.minKeep ?? 1 };
  const plan = cercaApertura(pool, view.melds, opzioni) || (of(legal, 'scarta').length ? null : cercaApertura(pool, view.melds, { ...opzioni, budget: 50000 }));
  const mv = plan?.length ? mossaDi(legal, plan[0]) : null;
  if (mv) return mv;
  const scarta = bestDiscard(legal, pool, level, rnd, view);
  if (scarta) return scarta;
  // deve aprire con la carta del pozzo e il piano preparato non arriva più ai punti: si riprende tutto e si ricomincia
  return legal.find((a) => a.type === 'togli' && a.i === 0) || legal[0];
}

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1) return legal[0];
  const avanti = legal.find((a) => a.type === 'avanti');
  if (avanti) return avanti;
  const hand = view.libere || view.mano || [];

  const draws = of(legal, 'pesca');
  if (draws.length){
    const pozzo = draws.find((a) => a.da === 'pozzo');
    const tallone = draws.find((a) => a.da === 'tallone');
    if (pozzo && (level !== 'facile' || rnd() < 0.5)){
      if (view.soglia > 0 || !tallone) return pozzo;
      // apertura libera: la carta del pozzo serve se fa un gioco con la mano che si può calare lasciando la carta da
      // scartare (minKeep), o se si attacca in tavola. Senza il conto delle carte che restano due computer con un tris
      // possibile in tre carte si passavano lo scarto per sempre (audit del 18/12/2026)
      const top = view.pozzo, con = [...hand, top], keep = view.minKeep ?? 1;
      const fa = meldsFrom(con, top).some((m) => m.cards.some((c) => c.id === top) && con.length - m.cards.length >= keep);
      const attacca = (view.melds || []).some((m) => attachOptions(m, top).length);
      if (fa || (attacca && !isJolly(top))) return pozzo;
    }
    return tallone || draws[0];
  }

  const apri = legal.find((a) => a.type === 'apri');
  if (apri) return apri;
  if (view.soglia > 0 && !view.opened[view.seat]) return preparaApertura(view, legal, level, rnd);

  // chiudere in questo turno, se si può: con poche carte anche attaccando (il jolly compreso)
  if (level !== 'facile' && (view.minKeep ?? 1) <= 1 && hand.length <= 8){
    const piano = pianoChiusura(hand, view.melds || [], { keep: view.minKeep ?? 1, vietata: view.vietata || null, deve: view.must || null });
    const mv = piano?.length ? mossaDi(legal, piano[0]) : null;
    if (mv) return mv;
  }
  // calare tutto tranne lo scarto e chiudere, se si può
  const cala = of(legal, 'cala');
  if (cala.length && level !== 'facile' && !view.must && (view.minKeep ?? 1) <= 1){
    const tutto = closeInHandPlan(hand);
    const mv = tutto?.length ? mossaDi(legal, { cards: tutto[0].cards.map((c) => c.id), jolly: tutto[0].cards.find((c) => isJolly(c.id))?.as || null }) : null;
    if (mv) return mv;
  }
  if (cala.length && level === 'bravo'){
    // «bravo» toglie dalla mano più punti possibile (meno da pagare se chiude un altro), il jolly solo se conviene
    const worth = (a) => a.cards.reduce((t, id) => t + (isJolly(id) ? 0 : cardPoints(id)), 0) - (a.jolly ? 12 : 0);
    return cala.reduce((best, a) => (worth(a) > worth(best) ? a : best), cala[0]);
  }
  if (cala.length && (level !== 'facile' || rnd() < 0.8)){
    return cala.reduce((best, a) => {
      const better = a.cards.length > best.cards.length || (a.cards.length === best.cards.length && !a.jolly && best.jolly);
      return better ? a : best;
    }, cala[0]);
  }
  const attacca = of(legal, 'attacca');
  const real = attacca.filter((a) => !isJolly(a.card));
  if (real.length) return real[0];
  if (attacca.length && (view.must || !of(legal, 'scarta').length || hand.length === 1)) return attacca[0];
  const sost = of(legal, 'sostituisci');
  if (sost.length && level !== 'facile') return sost[0];
  if (cala.length) return cala[0];
  return bestDiscard(legal, hand, level, rnd, view) || legal[0];
}
