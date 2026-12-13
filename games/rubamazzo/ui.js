// Rubamazzo · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): ai posti il nome e il mazzetto, cioè la carta in cima ben
//   visibile e quante carte ci sono sotto; al centro la tavola e il mazzo.
// hand(): le tre carte del giocatore.
// Mosse dal telefono (10 §4): data-play="<carta>" sceglie o gioca una carta (un tocco gioca se la carta può fare una
// cosa sola). Gesti: la carta si trascina sulla carta in tavola da prendere (data-drop="t:<carta>"), sul mazzetto di un
// avversario per rubarlo (data-drop="p:<posto>") o sul tavolo per lasciarla (data-drop="tavolo", la radice del
// tavolo; anche il lancio verso l'alto). Con la carta alzata gli stessi punti d'arrivo accesi si toccano.
// Con la presa per somma (opzione somma) una carta in tavola può stare in più prese: come nella Scopa la carta resta
// alzata con la scelta { carta, su } e sopra la mano compaiono i gruppi possibili (data-drop="g:<i>"), che si toccano.
// sel: la carta scelta sul telefono (stringa, es. 'C7'), { carta, su } mentre si sceglie il gruppo, oppure null.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, momento, tocca, tuoTurno, perche, aNome, rigaFine, conta, pedina, scena, prende, unAttimo, targhetta, valoreFine, chiFa, chi as chiDi, parolaPrese, chiRiga, vinceChi, segniPosto, conSegno, voceChi } from '../../apps/hub/src/frasi.js';
import { TAVOLO, DROP_TAVOLO, inTavola, inGruppo, cartaScelta, gruppiPresa, alzataPresa, facceGruppo } from '../../apps/hub/src/arrivi.js';
import { cardName } from '../../packages/engine/src/cards.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';
import { segniSmazzata } from '../scopa/ui.js';

const PLACES = { 2: ['basso', 'alto'], 3: ['basso', 'destra', 'sinistra'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const movesOf = (st, card) => (st.legal || []).filter((a) => a.type === 'gioca' && a.card === card);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** Il punto d'arrivo del mazzetto di un avversario: lì si lascia la carta per rubarlo. */
const suMazzetto = (seat) => `p:${seat}`;
/** Il punto d'arrivo di una mossa: il mazzetto da rubare, le carte da prendere, oppure il tavolo (la carta si lascia). */
const arriviDi = (m) => (m.ruba != null ? [suMazzetto(m.ruba)] : m.take.length ? m.take.map(inTavola) : [TAVOLO]);
/** Con la somma una carta in tavola può stare in più prese della stessa carta: allora servono i gruppi (g:i). */
const gruppiServono = (moves) => moves.some((m) => m.take.some((c) => moves.filter((x) => x.take.includes(c)).length > 1));
// le facce nei gruppi non sono «le» carte: data-faccia, non data-card (arrivi.js, facceGruppo)
const faces = (cards) => facceGruppo(cards.map((c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' })).join(''));

/** Chi ha appena preso o rubato, in poche parole (il momento del telefono e della TV): la sua pedina e la frase. */
const mossa = (st, mv) => (mv.ruba != null ? chiFa(chiDi(st, mv.seat), { testo: `${st.me?.seat === mv.seat ? 'Rubi' : `${esc(nameOf(st, mv.seat))} ruba`} ${esc(aNome(nameOf(st, mv.ruba)))}`, anello: 'prende' }) : prende(st, mv.seat));
/** Le carte del mazzetto: l'icona delle prese con il numero e «carte prese» (la parola «carte» da sola, sotto i
 *  dorsi, si leggeva come le carte in mano). Anche nella barra del telefono
 *  «carte prese»: «prese» da sole sono le mani vinte (revisione del 06/12). */
const mazzetto = (n, etichetta, opts = {}) => conta('prese', n, etichetta, { parola: parolaPrese(n), ...opts });
/** Quanto resta in vista il fotogramma delle ultime carte, a partita finita, prima del pannello della fine. */
const PAUSA_ULTIME = 1800;
/** A chi vanno le carte rimaste in tavola a partita finita (il fotogramma di frames, view.ultime = summary.rest):
 *  «Le ultime 3 carte vanno ad Anna», «L’ultima carta va a Bruno»; a chi le prende «… vanno a te». */
const ultimeCarte = (st, r) => {
  const n = r.cards.length, a = st.me?.seat === r.seat ? 'a te' : esc(aNome(nameOf(st, r.seat)));
  return chiFa(chiDi(st, r.seat), { testo: n === 1 ? `L’ultima carta va ${a}` : `Le ultime ${n} carte vanno ${a}`, anello: 'prende' });
};

/** Il fotogramma delle ultime carte (frames): lo stato finito mostrato ancora in gioco, in tavola le carte rimaste,
 *  il mazzetto di chi le prende ancora senza di loro (vanno sotto: la carta in cima resta quella). → [] o [{ state, ms }] */
function ultimeFrame(next){
  const v = next.view, rest = v.phase === 'over' ? v.summary?.rest : null;
  if (!rest?.cards?.length) return [];
  const piles = v.piles.map((p, i) => {
    if (i !== rest.seat) return p;
    const count = p.count - rest.cards.length;
    return { count, top: count > 0 ? p.top : null };
  });
  const view = { ...v, phase: 'play', summary: null, table: rest.cards, piles, turn: null, showMove: null, ultime: rest };
  return [{ state: { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view }, ms: PAUSA_ULTIME }];
}

export default {
  /** Il momento della TV (tv.js): la presa o il furto appena fatti, poi di chi è il turno. */
  moment(st){
    const v = st.view, mv = v.showMove;
    if (v.ultime) return ultimeCarte(st, v.ultime);
    if (mv) return mossa(st, mv);
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** A che punto è la partita, sulla TV (tv.js): quante carte restano nel mazzo, poi «Ultima mano». Il gioco non ha
   *  smazzate e il mazzo è l'unico orologio; sulla TV sta qui e non più sotto la tavola (lì faceva posto ai mazzetti). */
  avanza(st){
    const v = st.view;
    if (v.phase !== 'play' || v.ultime) return [];
    return [v.stockCount > 0 ? conta('mazzo', v.stockCount, `${count(v.stockCount, 'carta', 'carte')} nel mazzo`, { parola: 'nel mazzo' }) : '<span class="avanza-traguardo">Ultima mano</span>'];
  },

  /** Il tuo mazzetto nella barra (09 §4): quante carte ci sono, quando ce ne sono (R12). */
  conti(st){
    const n = st.view.piles[st.me.seat]?.count;
    return n ? mazzetto(n, `${count(n, 'carta presa', 'carte prese')} nel tuo mazzetto`) : '';
  },

  /** Fotogrammi: dopo una presa o un furto si vede per un attimo che cosa è stato preso, poi le carte vanno al mazzetto.
   *  A partita finita, prima del pannello della fine, le carte rimaste in tavola si vedono andare a chi ha preso per
   *  ultimo (summary.rest, view.ultime: un campo del solo fotogramma). Se prima c'è la presa, coda.js la accorcia
   *  (CORTA), perché dietro aspetta un'altra scena. */
  frames(prev, next){
    const last = next.view?.last, before = prev?.view;
    if (!last || !before || before.last?.n === last.n || !before.piles) return [{ state: next, ms: 0 }];
    const ultime = ultimeFrame(next);
    const took = last.take.length > 0 && last.take.every((c) => (before.table || []).includes(c));
    const stole = last.ruba != null && before.piles[last.ruba]?.top === last.stolenTop;
    if (!took && !stole) return [...ultime, { state: next, ms: 0 }];
    // se dopo la mossa si sono date le carte nuove, nel fotogramma si vedono ancora le mani di prima
    const dealt = next.view.stockCount !== before.stockCount;
    const view = { ...next.view, phase: 'play', summary: null, table: before.table, piles: before.piles, turn: null, showMove: last };
    if (dealt){
      view.stockCount = before.stockCount;
      view.handCounts = before.handCounts.map((c, i) => (i === last.seat ? c - 1 : c));
      if (before.hand) view.hand = before.hand.filter((c) => c !== last.card);
    }
    const shown = { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view };
    return [{ state: shown, ms: stole ? 1900 : 1300 }, ...ultime, { state: next, ms: 0 }];
  },

  /** sel (facoltativo): la carta scelta sul telefono; se può fare una cosa sola, la si evidenzia sul tavolo.
   *  Ai posti la pedina con il nome, il mazzetto (la carta in cima e il numero) e i dorsi; sul telefono il tuo posto ha
   *  solo il mazzetto (la cima si vede: gli altri possono rubarla). */
  table(st, sel){
    const v = st.view, n = v.seats;
    const viewer = st.me?.seat ?? 0;
    const mv = v.showMove || null;
    const selMoves = sel ? movesOf(st, cartaScelta(sel)) : [];
    const hint = selMoves.length === 1 ? selMoves[0] : null;
    // sullo schermo comune (la TV) il mazzetto è il protagonista del posto: il conto con la parola («12 carte») e la
    // targhetta «In testa» su chi ne ha di più, se è uno solo; sul telefono com'era (il conto senza parola nella fila)
    const tv = !st.me;
    const counts = v.piles.map((p) => p.count), top = Math.max(...counts);
    const testa = tv && v.phase === 'play' && top > 0 && counts.filter((c) => c === top).length === 1 ? counts.indexOf(top) : -1;
    const finali = v.ultime || null;
    const seats = Array.from({ length: n }, (_, seat) => {
      const mine = st.me?.seat === seat, pile = v.piles[seat];
      const turn = v.turn === seat, takes = mv?.seat === seat || finali?.seat === seat, robbed = mv?.ruba === seat;
      const mark = robbed ? 'rm-rubato' : hint?.ruba === seat ? 'rm-scelta bersaglio' : '';
      const cima = pile.top ? cardHTML(pile.top, { extra: `rm-cima ${mark}` }) : '<span class="rm-vuoto" aria-hidden="true"></span>';
      const conto = mazzetto(pile.count, '', { piccola: true, classe: 'rm-conta', nascosta: true, ...(tv ? { parola: pile.count === 1 ? 'carta' : 'carte' } : {}) });
      const dati = tv ? `<span class="rm-dati">${conto}${seat === testa ? targhetta('In testa', { tono: 'ok', classe: 'rm-testa' }) : ''}</span>` : !mine ? conto : '';
      const backs = mine ? '' : `<span class="rm-dorsi" role="img" aria-label="${count(v.handCounts[seat], 'carta', 'carte')} in mano">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>`;
      return `<div class="${mine ? '' : 't-posto '}rm-posto p-${placeOf(seat, viewer, n)}${turn ? ' turno' : ''}${takes ? ' prende' : ''}${robbed ? ' derubato' : ''}${mine ? ' mio' : ''}" data-k="rm-posto-${seat}">
        ${mine ? '' : `<span class="rm-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="rm-nome chi-nome">${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>`}
        <div class="rm-mazzetto"${mine ? '' : ` data-drop="${suMazzetto(seat)}"`} role="group" aria-label="Mazzetto di ${esc(nameOf(st, seat))}: ${count(pile.count, 'carta presa', 'carte prese')}">${cima}${dati}</div>
        ${backs}</div>`;
    }).join('');

    let centre;
    if (v.summary){
      const rest = v.summary.rest;
      const ultime = rest ? `${rest.cards.length === 1 ? 'L’ultima carta in tavola va' : `Le ultime ${rest.cards.length} carte in tavola vanno`} ${esc(aNome(nameOf(st, rest.seat)))}` : '';
      centre = `<div class="rm-finito"><p class="rm-finito-titolo">Mazzo finito</p>${rest ? `<p class="rm-ultime chi" role="img" aria-label="${ultime}">${pedina(st, rest.seat)}${mazzetto(`+${rest.cards.length}`, ultime, { piccola: true, nascosta: true })}</p>` : ''}</div>`;
    } else {
      const takeHint = hint?.take || [];
      const presa = (c) => mv?.take.includes(c) || finali?.cards.includes(c);
      const cards = v.table.map((c) => cardHTML(c, { extra: `${presa(c) ? 'rm-presa presa' : ''} ${takeHint.includes(c) ? 'rm-scelta bersaglio' : ''} ${!mv && !finali && v.last?.card === c ? 'rm-ultima ultima' : ''}`, attrs: `data-drop="${inTavola(c)}"` })).join('');
      // il furto del mazzetto (13 §5, livello 2): accanto alla carta di chi ha rubato, solo nel fotogramma della mossa;
      // sotto quante carte aveva il mazzetto rubato (last.stolen): chi ha rubato lo dicono la pedina e il momento
      const furto = mv && mv.ruba != null ? scena({ livello: 2, titolo: 'Mazzo rubato', sotto: count(mv.stolen, 'carta', 'carte'), figura: 'ruba', carte: [mv.card], chiave: `rm-${mv.n}-furto-${mv.ruba}` }) : '';
      const move = mv ? `<div class="rm-mossa ${mv.ruba != null ? 'rm-furto' : ''}"><span class="rm-chi chi">${pedina(st, mv.seat)}</span>${cardHTML(mv.card, { extra: 'rm-giocata' })}${furto}</div>` : '';
      // il mazzo: sul telefono sotto la tavola; sulla TV nella barra in alto (avanza), così i mazzetti hanno posto
      const stock = tv || finali ? '' : `<span class="rm-mazzo">${v.stockCount > 0 ? conta('mazzo', v.stockCount, `${count(v.stockCount, 'carta', 'carte')} nel mazzo`, { piccola: true }) : targhetta('Ultima mano', { tono: 'attenzione' })}</span>`;
      // al centro, una volta (13 §5, livello 2): chi comincia, finché nessuno ha giocato; «Carte nuove» quando si danno
      // di nuovo tre carte a testa, «Ultima mano» con le ultime carte del mazzo (dopo il fotogramma della presa)
      const segni = segniSmazzata(st, { id: 'rubamazzo', base: 'rm', titolo: false });
      centre = `${move}<div class="rm-tavola${v.table.length > 7 ? ' rm-fitte' : ''}${v.table.length > 5 ? ' rm-molte' : ''}${v.table.length === 6 ? ' rm-sei' : ''}" role="group" aria-label="Carte in tavola">${cards || '<span class="rm-vuota">Tavola vuota</span>'}</div>${stock}${segni}`;
    }
    // t-fila (tavolo.css): sul telefono, in tre e in quattro, gli altri stanno in fila in alto con il loro mazzetto
    const fila = st.me?.seat != null && n > 2 ? ' t-fila' : '';
    return `<div class="rm n${n}${fila}" ${DROP_TAVOLO}>${seats}<div class="t-centro rm-centro">${centre}</div></div>`;
  },

  hand(st, sel){
    const v = st.view;
    const hand = v.hand || [];
    const carta = cartaScelta(sel);
    const cards = hand.map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, carta, movesOf(st, c)) })).join('');
    const turno = turnoCarta(st);
    const can = new Set((st.legal || []).filter((a) => a.type === 'gioca').map((a) => a.card));
    const moves = turno && carta && hand.includes(carta) ? movesOf(st, carta) : null;
    // presa per somma: la carta in tavola scelta sta in più prese, sopra la mano i gruppi possibili (solo le facce)
    const gruppi = moves ? gruppiPresa(moves, sel) : [];
    if (turno && gruppi.length > 1){
      const choice = `<div class="rm-gruppi" role="group" aria-label="Prese possibili">${gruppi.map(([m, i]) => `<button class="rm-gruppo" type="button" data-drop="${inGruppo(i)}" aria-label="Prendi ${m.take.map(cardName).join(', ')}">${faces(m.take)}</button>`).join('')}</div>`;
      return `${momento('Scegli la presa', { turno })}${choice}<div class="mano rm-mano n${hand.length}">${cards}</div>`;
    }
    const must = can.size > 0 && can.size < hand.length;
    // con la carta alzata le scelte sono i punti d'arrivo accesi sul tavolo (gesti.js): niente pulsanti (10 §4)
    let frase;
    if (!turno) frase = v.ultime ? ultimeCarte(st, v.ultime) : v.showMove ? mossa(st, v.showMove) : v.turn != null ? tocca(st, v.turn) : unAttimo();
    else if (!moves) frase = must ? 'Devi prendere' : tuoTurno();
    else if (!moves.length) frase = perche(st);
    else if (moves.length === 1) frase = !moves[0].take.length && moves[0].ruba == null ? 'Non prendi niente' : 'Tocca di nuovo';
    else frase = 'Scegli che cosa prendere';
    return `${momento(frase, { turno })}<div class="mano rm-mano n${hand.length}">${cards}</div>`;
  },

  /**
   * Tocco su una carta della mano, §6.3: con una sola mossa possibile «Un tocco» gioca subito («Due tocchi»: il primo
   * alza, il secondo gioca); con più mosse la carta si alza e si gioca toccando il punto d'arrivo acceso (lascia).
   * Una carta ferma si alza e il momento dice perché.
   */
  tap(st, card, sel){
    return toccoCarta(st, card, cartaScelta(sel), { mosse: movesOf(st, card) });
  },

  /** Gesti (10 §3): per la carta, le carte in tavola da prendere, i mazzetti da rubare e il tavolo se si può lasciare;
   *  con la somma, se una carta in tavola sta in più prese, anche i gruppi (accesi solo se disegnati). */
  bersagli(st, carte){
    const moves = carte.length === 1 ? movesOf(st, carte[0]) : [];
    const gruppi = gruppiServono(moves) ? moves.flatMap((m, i) => (m.take.length ? [inGruppo(i)] : [])) : [];
    return [...new Set(moves.flatMap(arriviDi)), ...gruppi];
  },

  /** Lasciata (o toccato il punto d'arrivo con la carta alzata): la mossa che ha lì il suo punto d'arrivo. Se la carta in
   *  tavola sta in più prese (somma), la carta resta alzata e si sceglie il gruppo: { sel: { carta, su } }. */
  lascia(st, carte, chiave){
    if (carte.length !== 1) return null;
    const all = movesOf(st, carte[0]), k = String(chiave);
    if (/^g:\d+$/.test(k)){ const m = all[Number(k.slice(2))]; return m?.take.length ? { action: m, sel: null } : null; }
    const moves = all.filter((m) => arriviDi(m).includes(k));
    if (moves.length > 1 && k.startsWith('t:')) return { sel: { carta: carte[0], su: k.slice(2) } };
    return moves.length === 1 ? { action: moves[0], sel: null } : null;
  },

  /** Le carte alzate (gesti.js): la carta, anche mentre si sceglie il gruppo ({ carta, su }). */
  alzate: alzataPresa,

  /** La scelta che resta dopo un aggiornamento del tavolo (main.js): la carta se ha ancora mosse, la scelta del gruppo
   *  se è ancora aperta. */
  keep(st, sel){
    const carta = cartaScelta(sel), moves = movesOf(st, carta);
    if (!carta || !moves.length) return null;
    return gruppiPresa(moves, sel).length > 1 ? sel : carta;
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
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${rows.map((x) => `<li${rigaFine({ vince: r.winners.includes(x.seat), mio: x.seat === mine })} aria-label="${voceChi(st, [x.seat])}: ${count(x.c, 'carta presa', 'carte prese')}"><span class="fine-chi">${chiRiga(st, [x.seat])}</span>${valoreFine(x.c, { ico: 'prese', parola: parolaPrese(x.c) })}</li>`).join('')}</ol>`;
  },
};
