// Rubamazzo · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): ai posti il nome e il mazzetto, cioè la carta in cima ben
//   visibile e quante carte ci sono sotto; al centro la tavola e il mazzo.
// hand(): le tre carte del giocatore e, se una carta può fare più cose, la scelta (prendere, rubare, lasciare).
// Mosse dal telefono: data-play="<carta>" sceglie o gioca una carta; data-play="<carta>#<i>" gioca la i-esima mossa
// valida di quella carta (prendere una carta, rubare un mazzetto, lasciarla in tavola).
// sel: la carta scelta sul telefono (stringa, es. 'C7') oppure null.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, momento, tocca, tuoTurno, perche, aNome, rigaFine } from '../../apps/hub/src/frasi.js';
import { cardName } from '../../packages/engine/src/cards.js';

const PLACES = { 2: ['basso', 'alto'], 3: ['basso', 'destra', 'sinistra'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const movesOf = (st, card) => (st.legal || []).filter((a) => a.type === 'gioca' && a.card === card);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
// carte disegnate dentro i pulsanti: non sono «la» carta, quindi niente data-card (l'app fa scorrere le carte con lo
// stesso data-card da un aggiornamento all'altro: una copia la confonderebbe)
const face = (c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=');

/** Testo e contenuto di un pulsante di scelta per una mossa. */
function choiceOf(st, m){
  const pile = m.ruba != null ? st.view.piles[m.ruba] : null;
  if (pile) return { label: `Ruba ${esc(aNome(nameOf(st, m.ruba)))} (${count(pile.count, 'carta', 'carte')})`, aria: `Ruba il mazzetto di ${esc(nameOf(st, m.ruba))}`, cards: [pile.top], kind: 'ruba' };
  if (m.take.length) return { label: 'Prendi', aria: `Prendi ${m.take.map(cardName).join(', ')}`, cards: m.take, kind: 'prendi' };
  return { label: 'Lasciala in tavola', aria: 'Lasciala in tavola', cards: [], kind: 'lascia' };
}

export default {
  /** Il momento della TV (tv.js): la presa o il furto appena fatti, poi di chi è il turno. */
  moment(st){
    const v = st.view, mv = v.showMove;
    if (mv) return mv.ruba != null ? `${esc(nameOf(st, mv.seat))} ruba il mazzetto di ${esc(nameOf(st, mv.ruba))}` : `Prende ${esc(nameOf(st, mv.seat))}`;
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** Fotogrammi: dopo una presa o un furto si vede per un attimo che cosa è stato preso, poi le carte vanno al mazzetto. */
  frames(prev, next){
    const last = next.view?.last, before = prev?.view;
    if (!last || !before || before.last?.n === last.n || !before.piles) return [{ state: next, ms: 0 }];
    const took = last.take.length > 0 && last.take.every((c) => (before.table || []).includes(c));
    const stole = last.ruba != null && before.piles[last.ruba]?.top === last.stolenTop;
    if (!took && !stole) return [{ state: next, ms: 0 }];
    // se dopo la mossa si sono date le carte nuove, nel fotogramma si vedono ancora le mani di prima
    const dealt = next.view.stockCount !== before.stockCount;
    const view = { ...next.view, phase: 'play', summary: null, table: before.table, piles: before.piles, turn: null, showMove: last };
    if (dealt){
      view.stockCount = before.stockCount;
      view.handCounts = before.handCounts.map((c, i) => (i === last.seat ? c - 1 : c));
      if (before.hand) view.hand = before.hand.filter((c) => c !== last.card);
    }
    const shown = { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view };
    return [{ state: shown, ms: stole ? 1900 : 1300 }, { state: next, ms: 0 }];
  },

  /** sel (facoltativo): la carta scelta sul telefono; se può fare una cosa sola, la si evidenzia sul tavolo. */
  table(st, sel){
    const v = st.view, n = v.seats;
    const viewer = st.me?.seat ?? 0;
    const mv = v.showMove || null;
    const selMoves = sel ? movesOf(st, sel) : [];
    const hint = selMoves.length === 1 ? selMoves[0] : null;
    const seats = Array.from({ length: n }, (_, seat) => {
      const mine = st.me?.seat === seat, pile = v.piles[seat];
      const turn = v.turn === seat, takes = mv?.seat === seat, robbed = mv?.ruba === seat;
      const badge = takes ? `<span class="rm-badge">${mv.ruba != null ? 'Ruba!' : 'prende'}</span>`
        : robbed ? '<span class="rm-badge">derubato</span>' : '';
      const mark = robbed ? 'rm-rubato' : hint?.ruba === seat ? 'rm-scelta bersaglio' : '';
      const top = pile.top ? cardHTML(pile.top, { extra: `rm-cima ${mark}` }) : '<span class="rm-vuoto" aria-hidden="true"></span>';
      const backs = mine ? '' : `<span class="rm-dorsi" role="img" aria-label="${count(v.handCounts[seat], 'carta', 'carte')} in mano">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>`;
      return `<div class="rm-posto p-${placeOf(seat, viewer, n)} ${turn ? 'turno' : ''} ${takes ? 'prende' : ''}" data-k="rm-posto-${seat}">
        <span class="rm-nome">${esc(nameOf(st, seat))}${mine ? ' (tu)' : ''}</span>
        <div class="rm-mazzetto" aria-label="Mazzetto di ${esc(nameOf(st, seat))}: ${count(pile.count, 'carta', 'carte')}">${top}${pile.count ? `<span class="rm-conta">${count(pile.count, 'carta', 'carte')}</span>` : ''}</div>
        ${backs}${badge}</div>`;
    }).join('');

    let centre;
    if (v.summary){
      const rest = v.summary.rest;
      centre = `<div class="rm-finito"><p class="rm-finito-titolo">Mazzo finito</p>${rest ? `<p>${rest.cards.length === 1 ? 'L’ultima carta' : `Le ultime ${rest.cards.length} carte`} in tavola ${esc(aNome(nameOf(st, rest.seat)))}, che ha preso per ultimo.</p>` : ''}</div>`;
    } else {
      const takeHint = hint?.take || [];
      const cards = v.table.map((c) => cardHTML(c, { extra: `${mv?.take.includes(c) ? 'rm-presa presa' : ''} ${takeHint.includes(c) ? 'rm-scelta bersaglio' : ''} ${!mv && v.last?.card === c ? 'rm-ultima ultima' : ''}` })).join('');
      const label = mv ? (mv.ruba != null ? `${esc(nameOf(st, mv.seat))} ruba il mazzetto di ${esc(nameOf(st, mv.ruba))} con` : `${esc(nameOf(st, mv.seat))} prende con`) : '';
      const move = mv ? `<div class="rm-mossa ${mv.ruba != null ? 'rm-furto' : ''}"><span class="rm-etichetta">${label}</span>${cardHTML(mv.card, { extra: 'rm-giocata' })}</div>` : '';
      const stock = `<span class="rm-mazzo">${v.stockCount > 0 ? `${backHTML({ extra: 'mini' })} ${count(v.stockCount, 'carta', 'carte')} nel mazzo` : 'Mazzo finito: ultima mano'}</span>`;
      centre = `${move}<div class="rm-tavola ${v.table.length > 7 ? 'rm-fitte' : ''}" aria-label="Carte in tavola">${cards || '<span class="rm-vuota">Tavola vuota</span>'}</div>${stock}`;
    }
    return `<div class="rm n${n}">${seats}<div class="rm-centro">${centre}</div></div>`;
  },

  hand(st, sel){
    const v = st.view;
    const hand = v.hand || [];
    const cards = hand.map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, sel, movesOf(st, c)) })).join('');
    const turno = turnoCarta(st);
    const can = new Set((st.legal || []).filter((a) => a.type === 'gioca').map((a) => a.card));
    const moves = turno && sel && hand.includes(sel) ? movesOf(st, sel) : null;
    const must = can.size > 0 && can.size < hand.length;
    let frase, choice = '';
    if (!turno) frase = v.turn != null ? tocca(st, v.turn) : 'Un attimo…';
    else if (!moves) frase = must ? 'Tocca a te <small>Hai una carta uguale a una in tavola: devi prendere</small>' : tuoTurno();
    else if (!moves.length) frase = perche(st);
    else {
      const opts = moves.map((m) => choiceOf(st, m));
      if (moves.length === 1){
        frase = opts[0].kind === 'lascia' ? 'Questa carta non prende niente' : opts[0].kind === 'ruba' ? 'Tocca di nuovo la carta per rubare il mazzetto' : 'Tocca di nuovo la carta per prendere';
      } else frase = 'Scegli che cosa fare con questa carta';
      choice = `<div class="rm-scegli" role="group" aria-label="Che cosa fare">${opts.map((o, i) => `<button class="rm-scelta-btn rm-${o.kind}" type="button" data-play="${sel}#${i}" aria-label="${o.aria}"><span class="rm-scelta-testo">${o.label}</span>${o.cards.map(face).join('')}</button>`).join('')}</div>`;
    }
    return `${momento(frase, { turno })}${choice}<div class="mano rm-mano n${hand.length}">${cards}</div>`;
  },

  /**
   * Tocco su una carta della mano (key = carta) o su una scelta proposta (key = carta#indice), §6.3: con una sola
   * mossa possibile «Un tocco» gioca subito («Due tocchi»: il primo alza, il secondo gioca); con più mosse la carta
   * si alza e si gioca toccando una delle scelte. Una carta ferma si alza e il momento dice perché.
   */
  tap(st, key, sel){
    const [card, idx] = String(key).split('#');
    const moves = movesOf(st, card);
    if (idx != null){
      const action = sel === card ? moves[Number(idx)] : null;
      return action ? { action, sel: null } : { sel: moves.length ? card : null };
    }
    return toccoCarta(st, card, sel, { mosse: moves });
  },

  result(st){
    const r = st.status.result, n = st.view.seats;
    const rows = Array.from({ length: n }, (_, seat) => ({ seat, c: r.points[seat], name: nameOf(st, seat) })).sort((a, b) => b.c - a.c);
    const mine = st.me?.seat ?? null;
    const names = r.winners.map((s) => esc(nameOf(st, s))).join(' e ');
    let title;
    if (mine == null) title = r.draw ? `Patta tra ${names}` : `Vince ${names}`;
    else if (r.winners.includes(mine)) title = r.draw ? 'Patta: siete pari' : 'Hai vinto';
    else title = 'Hai perso';
    const rest = st.view.summary?.rest;
    return `<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${rows.map((x) => `<li${rigaFine({ vince: r.winners.includes(x.seat), mio: x.seat === mine })}><span>${esc(x.name)}${x.seat === mine ? ' (tu)' : ''}</span><b>${count(x.c, 'carta', 'carte')}</b></li>`).join('')}</ol>
      ${rest ? `<p class="rm-nota">${rest.cards.length === 1 ? 'L’ultima carta' : `Le ultime ${rest.cards.length} carte`} in tavola ${esc(aNome(nameOf(st, rest.seat)))}, che ha preso per ultimo.</p>` : ''}`;
  },
};
