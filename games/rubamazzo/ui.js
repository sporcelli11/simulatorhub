// Rubamazzo · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): ai posti il nome e il mazzetto, cioè la carta in cima ben
//   visibile e quante carte ci sono sotto; al centro la tavola e il mazzo.
// hand(): le tre carte del giocatore.
// Mosse dal telefono (10 §4): data-play="<carta>" sceglie o gioca una carta (un tocco gioca se la carta può fare una
// cosa sola). Gesti: la carta si trascina sulla carta in tavola da prendere (data-drop="t:<carta>"), sul mazzetto di un
// avversario per rubarlo (data-drop="p:<posto>") o sul tavolo per lasciarla (data-drop="tavolo", la radice del
// tavolo; anche il lancio verso l'alto). Con la carta alzata gli stessi punti d'arrivo accesi si toccano.
// sel: la carta scelta sul telefono (stringa, es. 'C7') oppure null.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, momento, tocca, tuoTurno, perche, aNome, rigaFine, conta, pedina, scena, prende, unAttimo, targhetta, valoreFine, chiFa, chi as chiDi, parolaPrese, chiRiga, vinceChi, segniPosto, conSegno, voceChi } from '../../apps/hub/src/frasi.js';
import { TAVOLO, DROP_TAVOLO, inTavola } from '../../apps/hub/src/arrivi.js';

const PLACES = { 2: ['basso', 'alto'], 3: ['basso', 'destra', 'sinistra'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const movesOf = (st, card) => (st.legal || []).filter((a) => a.type === 'gioca' && a.card === card);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** Il punto d'arrivo del mazzetto di un avversario: lì si lascia la carta per rubarlo. */
const suMazzetto = (seat) => `p:${seat}`;
/** Il punto d'arrivo di una mossa: il mazzetto da rubare, le carte da prendere, oppure il tavolo (la carta si lascia). */
const arriviDi = (m) => (m.ruba != null ? [suMazzetto(m.ruba)] : m.take.length ? m.take.map(inTavola) : [TAVOLO]);

/** Chi ha appena preso o rubato, in poche parole (il momento del telefono e della TV): la sua pedina e la frase. */
const mossa = (st, mv) => (mv.ruba != null ? chiFa(chiDi(st, mv.seat), { testo: `${esc(nameOf(st, mv.seat))} ruba ${esc(aNome(nameOf(st, mv.ruba)))}`, anello: 'prende' }) : prende(st, mv.seat));
/** Le carte del mazzetto: l'icona delle prese con il numero e «carte prese» (la parola «carte» da sola, sotto i
 *  dorsi, si leggeva come le carte in mano). Anche nella barra del telefono
 *  «carte prese»: «prese» da sole sono le mani vinte (revisione del 06/12). */
const mazzetto = (n, etichetta, opts = {}) => conta('prese', n, etichetta, { parola: parolaPrese(n), ...opts });


export default {
  /** Il momento della TV (tv.js): la presa o il furto appena fatti, poi di chi è il turno. */
  moment(st){
    const v = st.view, mv = v.showMove;
    if (mv) return mossa(st, mv);
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** Il tuo mazzetto nella barra (09 §4): quante carte ci sono, quando ce ne sono (R12). */
  conti(st){
    const n = st.view.piles[st.me.seat]?.count;
    return n ? mazzetto(n, `${count(n, 'carta presa', 'carte prese')} nel tuo mazzetto`) : '';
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

  /** sel (facoltativo): la carta scelta sul telefono; se può fare una cosa sola, la si evidenzia sul tavolo.
   *  Ai posti la pedina con il nome, il mazzetto (la carta in cima e il numero) e i dorsi; sul telefono il tuo posto ha
   *  solo il mazzetto (la cima si vede: gli altri possono rubarla). */
  table(st, sel){
    const v = st.view, n = v.seats;
    const viewer = st.me?.seat ?? 0;
    const mv = v.showMove || null;
    const selMoves = sel ? movesOf(st, sel) : [];
    const hint = selMoves.length === 1 ? selMoves[0] : null;
    const seats = Array.from({ length: n }, (_, seat) => {
      const mine = st.me?.seat === seat, pile = v.piles[seat];
      const turn = v.turn === seat, takes = mv?.seat === seat, robbed = mv?.ruba === seat;
      const mark = robbed ? 'rm-rubato' : hint?.ruba === seat ? 'rm-scelta bersaglio' : '';
      const top = pile.top ? cardHTML(pile.top, { extra: `rm-cima ${mark}` }) : '<span class="rm-vuoto" aria-hidden="true"></span>';
      const backs = mine ? '' : `<span class="rm-dorsi" role="img" aria-label="${count(v.handCounts[seat], 'carta', 'carte')} in mano">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>`;
      return `<div class="rm-posto p-${placeOf(seat, viewer, n)}${turn ? ' turno' : ''}${takes ? ' prende' : ''}${robbed ? ' derubato' : ''}${mine ? ' mio' : ''}" data-k="rm-posto-${seat}">
        ${mine ? '' : `<span class="rm-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="rm-nome chi-nome">${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>`}
        <div class="rm-mazzetto"${mine ? '' : ` data-drop="${suMazzetto(seat)}"`} role="group" aria-label="Mazzetto di ${esc(nameOf(st, seat))}: ${count(pile.count, 'carta presa', 'carte prese')}">${top}${!mine ? mazzetto(pile.count, '', { piccola: true, classe: 'rm-conta', nascosta: true }) : ''}</div>
        ${backs}</div>`;
    }).join('');

    let centre;
    if (v.summary){
      const rest = v.summary.rest;
      const ultime = rest ? `${rest.cards.length === 1 ? 'L’ultima carta in tavola va' : `Le ultime ${rest.cards.length} carte in tavola vanno`} ${esc(aNome(nameOf(st, rest.seat)))}` : '';
      centre = `<div class="rm-finito"><p class="rm-finito-titolo">Mazzo finito</p>${rest ? `<p class="rm-ultime chi" role="img" aria-label="${ultime}">${pedina(st, rest.seat)}${mazzetto(`+${rest.cards.length}`, ultime, { piccola: true, nascosta: true })}</p>` : ''}</div>`;
    } else {
      const takeHint = hint?.take || [];
      const cards = v.table.map((c) => cardHTML(c, { extra: `${mv?.take.includes(c) ? 'rm-presa presa' : ''} ${takeHint.includes(c) ? 'rm-scelta bersaglio' : ''} ${!mv && v.last?.card === c ? 'rm-ultima ultima' : ''}`, attrs: `data-drop="${inTavola(c)}"` })).join('');
      // il furto del mazzetto (13 §5, livello 2): accanto alla carta di chi ha rubato, solo nel fotogramma della mossa
      const furto = mv && mv.ruba != null ? scena({ livello: 2, titolo: 'Mazzo rubato', sotto: st.me?.seat === mv.seat ? '' : nameOf(st, mv.seat), carte: [mv.card], chiave: `rm-${mv.n}-furto-${mv.ruba}` }) : '';
      const move = mv ? `<div class="rm-mossa ${mv.ruba != null ? 'rm-furto' : ''}"><span class="rm-chi chi">${pedina(st, mv.seat)}</span>${cardHTML(mv.card, { extra: 'rm-giocata' })}${furto}</div>` : '';
      const stock = `<span class="rm-mazzo">${v.stockCount > 0 ? conta('mazzo', v.stockCount, `${count(v.stockCount, 'carta', 'carte')} nel mazzo`, { piccola: true }) : targhetta('Ultima mano', { tono: 'attenzione' })}</span>`;
      centre = `${move}<div class="rm-tavola${v.table.length > 7 ? ' rm-fitte' : ''}${v.table.length > 5 ? ' rm-molte' : ''}" role="group" aria-label="Carte in tavola">${cards || '<span class="rm-vuota">Tavola vuota</span>'}</div>${stock}`;
    }
    return `<div class="rm n${n}" ${DROP_TAVOLO}>${seats}<div class="rm-centro">${centre}</div></div>`;
  },

  hand(st, sel){
    const v = st.view;
    const hand = v.hand || [];
    const cards = hand.map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, sel, movesOf(st, c)) })).join('');
    const turno = turnoCarta(st);
    const can = new Set((st.legal || []).filter((a) => a.type === 'gioca').map((a) => a.card));
    const moves = turno && sel && hand.includes(sel) ? movesOf(st, sel) : null;
    const must = can.size > 0 && can.size < hand.length;
    // con la carta alzata le scelte sono i punti d'arrivo accesi sul tavolo (gesti.js): niente pulsanti (10 §4)
    let frase;
    if (!turno) frase = v.showMove ? mossa(st, v.showMove) : v.turn != null ? tocca(st, v.turn) : unAttimo();
    else if (!moves) frase = must ? 'Devi prendere' : tuoTurno();
    else if (!moves.length) frase = perche(st);
    else if (moves.length === 1) frase = !moves[0].take.length && moves[0].ruba == null ? 'Non prende niente' : 'Tocca ancora per giocarla';
    else frase = 'Scegli che cosa prendere';
    return `${momento(frase, { turno })}<div class="mano rm-mano n${hand.length}">${cards}</div>`;
  },

  /**
   * Tocco su una carta della mano, §6.3: con una sola mossa possibile «Un tocco» gioca subito («Due tocchi»: il primo
   * alza, il secondo gioca); con più mosse la carta si alza e si gioca toccando il punto d'arrivo acceso (lascia).
   * Una carta ferma si alza e il momento dice perché.
   */
  tap(st, card, sel){
    return toccoCarta(st, card, sel, { mosse: movesOf(st, card) });
  },

  /** Gesti (10 §3): per la carta, le carte in tavola da prendere, i mazzetti da rubare e il tavolo se si può lasciare. */
  bersagli(st, carte){
    const moves = carte.length === 1 ? movesOf(st, carte[0]) : [];
    return [...new Set(moves.flatMap(arriviDi))];
  },

  /** Lasciata (o toccato il punto d'arrivo con la carta alzata): la mossa che ha lì il suo punto d'arrivo. */
  lascia(st, carte, chiave){
    const moves = carte.length === 1 ? movesOf(st, carte[0]).filter((m) => arriviDi(m).includes(chiave)) : [];
    return moves.length === 1 ? { action: moves[0], sel: null } : null;
  },

  result(st){
    const r = st.status.result, n = st.view.seats;
    const rows = Array.from({ length: n }, (_, seat) => ({ seat, c: r.points[seat], name: nameOf(st, seat) })).sort((a, b) => b.c - a.c);
    const mine = st.me?.seat ?? null;
    const names = r.winners.map((s) => esc(nameOf(st, s))).join(' e ');
    let title;
    if (mine == null) title = r.draw ? `Patta tra ${names}` : vinceChi(r.winners.map((s) => nameOf(st, s)));
    else if (r.winners.includes(mine)) title = r.draw ? 'Patta: siete pari' : 'Hai vinto';
    else title = 'Hai perso';
    // chi (pedina e nome) e il numero con l'icona delle prese e «carte prese» (09 §2.3, 14 §1); per chi legge con la
    // voce, la riga dice «Anna: 22 carte prese»
    return `<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${rows.map((x) => `<li${rigaFine({ vince: r.winners.includes(x.seat), mio: x.seat === mine })} aria-label="${voceChi(st, [x.seat])}: ${count(x.c, 'carta presa', 'carte prese')}"><span class="fine-chi">${chiRiga(st, [x.seat])}</span>${valoreFine(x.c, { ico: 'prese', parola: parolaPrese(x.c) })}</li>`).join('')}</ol>`;
  },
};
