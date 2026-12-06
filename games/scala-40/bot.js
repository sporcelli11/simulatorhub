// Scala 40 · giocatore del computer. Vede soltanto la propria vista: la sua mano, i giochi in tavola, l'ultima carta
// del pozzo. Non conosce le mani degli altri né il tallone. Gioca così:
// - pesca dal pozzo quando la regola lo permette (la carta si può usare subito per costruzione); «facile» solo a volte;
// - per aprire cerca giochi che arrivino a 40 punti (findOpening delle regole) e li prepara uno alla volta, poi apre;
//   con la variante `inManoSotto40` prima prova a calare tutto tranne lo scarto (closeInHandPlan) e chiudere in mano;
// - aperto, cala i giochi più lunghi («bravo»: quelli che tolgono più punti dalla mano), attacca le carte che si
//   attaccano (il jolly solo se deve), sostituisce i jolly;
// - scarta la carta che serve meno: la più alta tra quelle senza compagne vicine («facile» scarta a caso).
// Non si blocca mai: se un piano non riesce più, scarta (e i giochi preparati tornano in mano).
import { face, isJolly, findOpening, closeInHandPlan, meldPoints, cardPoints, hasJolly } from './rules.js';

const of = (legal, type) => legal.filter((a) => a.type === type);
const facesKey = (ids) => ids.map((id) => (isJolly(id) ? 'J' : face(id))).sort().join(',');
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

function bestDiscard(legal, hand, level, rnd){
  const list = of(legal, 'scarta');
  if (!list.length) return null;
  if (level === 'facile' && rnd() < 0.6) return list[Math.floor(rnd() * list.length)];
  const score = (a) => cardPoints(a.card) - usefulness(a.card, hand) * 6 - (isJolly(a.card) ? 1000 : 0);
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
    return bestDiscard(legal, pool, level, rnd) || legal[Math.floor(rnd() * legal.length)];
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
  return bestDiscard(legal, pool, level, rnd) || legal[0];
}
