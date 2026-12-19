// Scala 40 · giocatore del computer. Vede soltanto la propria vista: la sua mano, i giochi in tavola, l'ultima carta
// del pozzo. Non conosce le mani degli altri né il tallone. Gioca così:
// - pesca dal pozzo quando la regola lo permette (la carta si può usare subito per costruzione); «facile» solo a volte;
// - per aprire cerca giochi che arrivino a 40 punti (findOpening delle regole) e li prepara uno alla volta, poi apre;
//   con la variante `inManoSotto40` prima prova a calare tutto tranne lo scarto (closeInHandPlan) e chiudere in mano;
// - aperto, prima di tutto chiude se può («normale» e «bravo»): cerca una fila di calate e attacchi, jolly compreso,
//   che lascia in mano solo la carta da scartare (pianoChiusura; audit del 18/12/2026: con il jolly e una carta il
//   computer teneva il jolly e non chiudeva, e preferiva un gioco che vale di più a quelli che chiudono);
// - poi cala i giochi più lunghi («bravo»: quelli che tolgono più punti dalla mano), attacca le carte che si
//   attaccano (il jolly solo se deve), sostituisce i jolly;
// - scarta la carta che serve meno: la più alta tra quelle senza compagne vicine («facile» scarta a caso); se un altro
//   ha 3 carte o meno, non quella che si attacca in tavola (gliela darebbe per chiudere).
// Non si blocca mai: se un piano non riesce più, scarta (e i giochi preparati tornano in mano).
import { face, isJolly, findOpening, closeInHandPlan, meldPoints, cardPoints, hasJolly, meldsFrom, attachOptions, canonical } from './rules.js';

const of = (legal, type) => legal.filter((a) => a.type === type);
const keyOf = (id) => (isJolly(id) ? 'J' : face(id));
const facesKey = (ids) => ids.map(keyOf).sort().join(',');

/**
 * Chiudere in questo turno: una fila di calate e attacchi (jolly compreso) con le carte di pool sui giochi melds che
 * lascia in mano `keep` carte: una da scartare (keep 1) o nessuna (keep 0, il Ramino che chiude anche senza scarto, dove
 * basta anche lasciarne una). vietata: la carta che non si può scartare (Ramino: quella presa dal pozzo). deve: la carta
 * da usare subito (il jolly appena sostituito, la carta del pozzo): il primo passo la usa. Non sostituisce jolly.
 * → [passi] ({ type: 'cala', cards, jolly } o { type: 'attacca', meld, card, as }; il primo passo usa solo giochi già in
 * tavola), [] se pool è già a posto, null se non trova (anche quando la ricerca, limitata, si ferma).
 */
export function pianoChiusura(pool, melds, { keep = 1, vietata = null, deve = null, budget = 400 } = {}){
  if (keep > 1) return null;
  let nodi = 0;
  const fatto = (p) => (p.length === 1 ? p[0] !== vietata : p.length === 0 && keep === 0);
  const walk = (p, ms, primo = false) => {
    if (fatto(p) && !(primo && deve)) return [];
    if (++nodi > budget || p.length <= keep) return null;
    const usa = (ids) => !(primo && deve) || ids.some((id) => keyOf(id) === keyOf(deve));
    for (const m of meldsFrom(p)){
      if (p.length - m.cards.length < keep) continue;
      const usate = m.cards.map((c) => c.id);
      if (!usa(usate)) continue;
      const nuovo = { id: `piano${nodi}`, kind: m.kind, ...(m.kind === 'tris' ? { rank: m.rank } : { suit: m.suit }), cards: m.cards };
      const r = walk(p.filter((id) => !usate.includes(id)), [...ms, nuovo]);
      if (r) return [{ type: 'cala', cards: usate, jolly: m.cards.find((c) => isJolly(c.id))?.as || null }, ...r];
      if (nodi > budget) return null;
    }
    if (p.length - 1 < keep) return null;
    for (const c of canonical(p)){
      if (!usa([c])) continue;
      for (const m of ms){
        for (const as of attachOptions(m, c)){
          const entry = { id: c, as };
          const cards = m.kind === 'scala' && Number(as.slice(1)) < Number(m.cards[0].as.slice(1)) ? [entry, ...m.cards] : [...m.cards, entry];
          const r = walk(p.filter((id) => id !== c), ms.map((x) => (x === m ? { ...m, cards } : x)));
          if (r) return [{ type: 'attacca', meld: m.id, card: c, as }, ...r];
          if (nodi > budget) return null;
        }
      }
    }
    return null;
  };
  return walk(pool.slice(), melds, true);
}
/** La mossa valida che fa un passo di un piano (stesse facce, stesso jolly; stesso gioco e posto). */
export function mossaDelPiano(legal, passo){
  if (passo.type === 'attacca') return legal.find((a) => a.type === 'attacca' && a.meld === passo.meld && a.as === passo.as && keyOf(a.card) === keyOf(passo.card)) || null;
  const k = facesKey(passo.cards);
  return legal.find((a) => (a.type === 'cala' || a.type === 'prepara') && facesKey(a.cards) === k && a.jolly === passo.jolly) || null;
}
const suit = (id) => face(id)[0];
const rank = (id) => Number(face(id).slice(1));

/** Quanto serve una carta alla mano: compagne dello stesso valore o vicine nello stesso seme. */
function usefulness(id, hand){
  if (isJolly(id)) return 100;
  let u = 0;
  for (const o of hand){
    if (o === id || isJolly(o)) continue;
    if (face(o) === face(id)) continue;                          // la gemella non aiuta: stesso seme e valore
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
const qualcunoVicino = (view) => (view.handCounts || []).some((n, p) => p !== view.seat && !view.out?.[p] && n > 0 && n <= 3 && view.opened?.[p]);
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

export function chooseMove(view, legal, { level = 'normale', rnd = Math.random } = {}){
  if (!legal.length) return null;
  if (legal.length === 1) return legal[0];
  const avanti = legal.find((a) => a.type === 'avanti');
  if (avanti) return avanti;

  const draws = of(legal, 'pesca');
  if (draws.length){
    const pozzo = draws.find((a) => a.da === 'pozzo');
    if (pozzo && (level !== 'facile' || rnd() < 0.5)) return pozzo;
    return draws.find((a) => a.da === 'tallone') || draws[0];
  }

  const apri = legal.find((a) => a.type === 'apri');
  if (apri) return apri;
  const hand = view.mano || [];
  const staged = new Set((view.stage || []).flatMap((m) => m.cards.map((c) => c.id)));
  const pool = hand.filter((id) => !staged.has(id));
  const opened = view.opened[view.seat];

  if (!opened){
    const prepara = of(legal, 'prepara');
    if (prepara.length){
      const done = (view.stage || []).filter((m) => !(view.options?.aperturaSenzaJolly && hasJolly(m))).reduce((t, m) => t + meldPoints(m), 0);
      const must = view.must && !staged.has(view.must) ? view.must : null;
      const tutto = view.options?.inManoSotto40 && view.minKeep === 1 && !must && level !== 'facile' ? closeInHandPlan(pool) : null;
      const plan = tutto?.length ? tutto : findOpening(pool, { target: 40 - done, must, minKeep: view.minKeep, clean: !!view.options?.aperturaSenzaJolly });
      if (plan && plan.length){
        const want = plan[0];
        const key = facesKey(want.cards.map((c) => c.id));
        const jolly = want.cards.find((c) => isJolly(c.id))?.as || null;
        const mv = prepara.find((a) => facesKey(a.cards) === key && a.jolly === jolly);
        if (mv) return mv;
      }
      if (must) return prepara[Math.floor(rnd() * prepara.length)];   // deve usare la carta del pozzo: prova
    }
    return bestDiscard(legal, pool, level, rnd, view) || legal[Math.floor(rnd() * legal.length)];
  }

  if (level !== 'facile' && view.minKeep === 1 && pool.length <= 8){
    const piano = pianoChiusura(pool, view.melds || [], { deve: view.must || null });
    const mv = piano?.length ? mossaDelPiano(legal, piano[0]) : null;
    if (mv) return mv;
  }
  const cala = of(legal, 'cala');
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
  if (attacca.length && (view.must || !of(legal, 'scarta').length)) return attacca[0];
  const sost = of(legal, 'sostituisci');
  if (sost.length && level !== 'facile') return sost[0];
  return bestDiscard(legal, pool, level, rnd, view) || legal[0];
}
