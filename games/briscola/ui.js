// Briscola · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono). hand(): le carte del giocatore, solo sul telefono.
// Gesti (10 §4): la carta si trascina sul tavolo (data-drop="tavolo", la radice del tavolo) o si lancia verso l'alto;
// un tocco la gioca (tap, come prima).
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, mosseDi, conferma, momento, tocca, prende, unAttimo, tuoTurno, perche, rigaFine, conta, pedina, squadra, valoreFine, parolaPrese, chiRiga, vinceChi, segniPosto, conSegno, voceChi, dettagli } from '../../apps/hub/src/frasi.js';
import { TAVOLO, DROP_TAVOLO, unica } from '../../apps/hub/src/arrivi.js';
import { preseHTML } from '../../apps/hub/src/prese.js';

const PLACES = { 2: ['basso', 'alto'], 3: ['basso', 'destra', 'sinistra'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
/** I posti di ogni parte: uno per parte in due e in tre, le coppie in quattro. */
const partiDi = (v) => Array.from({ length: Math.max(...v.teams) + 1 }, (_, t) => v.teams.flatMap((x, seat) => (x === t ? [seat] : [])));

export default {
  /** Il momento della TV (tv.js): chi prende la mano, poi di chi è il turno. */
  moment(st){
    const v = st.view;
    if (v.showWinner != null) return prende(st, v.showWinner);
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** Fotogrammi da mostrare passando da uno stato al successivo: la mano completa resta visibile un attimo. */
  frames(prev, next){
    const lt = next.view?.lastTrick;
    if (!lt || JSON.stringify(prev?.view?.lastTrick) === JSON.stringify(lt)) return [{ state: next, ms: 0 }];
    const shown = { ...next, legal: [], view: { ...next.view, trick: lt.cards, turn: null, showWinner: lt.winner, handCounts: next.view.handCounts, stockCount: next.view.stockCount } };
    return [{ state: shown, ms: 1500 }, { state: next, ms: 0 }];
  },

  /** I tuoi conti nella barra (09 §4): le carte prese da te o dalla tua coppia, quando ce ne sono (R12). La parola è
   *  «carte prese» come ai posti degli altri (una cosa, una parola: «prese» sono le mani vinte, revisione del 06/12). */
  conti(st){
    const v = st.view, n = v.wonCounts[v.teams[st.me.seat]];
    return n ? conta('prese', n, `${n} ${parolaPrese(n)}${v.seats === 4 ? ' dalla coppia' : ''}`, { parola: parolaPrese(n) }) : '';
  },

  /** Il tavolo: gli altri come pedine con il nome, i dorsi e le carte prese (icona + numero); al centro il mazzo con la
   *  briscola e le carte giocate. Sul telefono il tuo posto non c'è: le tue carte sono sotto, i tuoi conti nella barra. */
  table(st){
    const v = st.view, n = v.seats;
    const viewer = st.me?.seat ?? 0;
    const seats = Array.from({ length: n }, (_, seat) => {
      if (st.me?.seat === seat) return '';
      const where = placeOf(seat, viewer, n);
      const turn = v.turn === seat, won = v.showWinner === seat;
      const prese = v.wonCounts[v.teams[seat]];
      // in quattro la coppia è un segno (pallino oro, quadratino azzurro), il nome della coppia sta nell'etichetta
      const team = n === 4 ? squadra(v.teams[seat]) : '';
      return `<div class="bt-posto p-${where}${turn ? ' turno' : ''}${won ? ' prende' : ''}">
        <span class="bt-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="bt-nome chi-nome">${team}${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>
        <span class="bt-dorsi">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>
        ${conta('prese', prese, `${prese} ${parolaPrese(prese)}`, { piccola: true, classe: 'bt-prese', parola: parolaPrese(prese) })}
      </div>`;
    }).join('');
    const played = v.trick.map((t) => `<div class="bt-giocata p-${placeOf(t.seat, viewer, n)}">${cardHTML(t.card)}</div>`).join('');
    const stock = v.stockCount > 0
      ? `<div class="bt-mazzo">${cardHTML(v.briscola, { extra: 'briscola' })}${v.stockCount > 1 ? backHTML({ extra: 'pila' }) : ''}${conta('mazzo', v.stockCount, `${v.stockCount} carte nel mazzo`, { piccola: true, classe: 'bt-conta' })}</div>`
      : `<div class="bt-mazzo finito"><span class="bt-conta">Briscola ${cardHTML(v.briscola, { extra: 'mini-faccia' })}</span></div>`;
    return `<div class="bt n${n}${st.me?.seat != null ? ' da-telefono' : ''}" ${DROP_TAVOLO}>${seats}<div class="bt-centro">${stock}<div class="bt-giocate">${played}</div></div></div>`;
  },

  hand(st, sel){
    const v = st.view;
    const cards = (v.hand || []).map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, sel) })).join('');
    const compagno = v.partnerHand && st.me ? (st.me.seat + 2) % 4 : null;
    const partner = v.partnerHand ? `<div class="mano-compagno"><span class="bt-chi chi">${pedina(st, compagno)}<span class="bt-nome chi-nome">${esc(nameOf(st, compagno))}</span></span>${v.partnerHand.map((c) => cardHTML(c, { extra: 'mini-faccia' })).join('')}</div>` : '';
    const turno = st.legal.length > 0;
    const scelta = turno && sel && (v.hand || []).includes(sel) ? mosseDi(st, sel) : null;
    const frase = !turno ? (v.showWinner != null ? prende(st, v.showWinner) : v.turn != null ? tocca(st, v.turn) : unAttimo())
      : scelta && !scelta.length ? perche(st)
      : scelta && conferma() === 'due' ? 'Tocca ancora per giocarla'
      : tuoTurno();
    return `${partner}${momento(frase, { turno })}<div class="mano n${(v.hand || []).length}">${cards}</div>`;
  },

  /** Tocco su una carta (§6.3): con «Un tocco» la gioca, con «Due tocchi» il primo la alza e il secondo la gioca. */
  tap(st, card, sel){
    return toccoCarta(st, card, sel);
  },

  /** Gesti (10 §3): una carta che si può giocare va sul tavolo. */
  bersagli(st, carte){
    return carte.length === 1 && mosseDi(st, carte[0]).length ? [TAVOLO] : [];
  },

  /** Lasciata sul tavolo (o lanciata verso l'alto): la sua mossa; altrove torna in mano. */
  lascia(st, carte, chiave){
    const m = carte.length === 1 && chiave === TAVOLO ? unica(mosseDi(st, carte[0])) : null;
    return m ? { action: m, sel: null } : null;
  },

  /** Il foglio «Le prese» del telefono (prese.js): a fine partita le carte prese da ognuno, per seme, e i 120 punti. */
  prese(st){
    return preseHTML(st, partiDi(st.view), { tv: false, coppie: st.view.seats === 4 });
  },

  result(st){
    const r = st.status.result, v = st.view, n = v.seats;
    const groups = r.points.map((p, team) => ({ p, team, names: st.table.members.filter((m) => m.seat != null && v.teams[m.seat] === team).map((m) => m.name) }));
    groups.sort((a, b) => b.p - a.p);
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    // patta: in 2 e in 4 è 60 a 60; in 3 sono i primi pari (50, 50 e 20), e il titolo dice i loro punti
    const title = r.draw ? `Patta: ${groups[0].p} pari` : (mine == null ? vinceChi(groups[0].names) : (r.winners[0] === mine ? (n === 4 ? 'Avete vinto' : 'Hai vinto') : (n === 4 ? 'Avete perso' : 'Hai perso')));
    // ogni riga: le persone (pedina e nome, come in tutte le fini) e i punti con la stella e la parola (14 §1); in
    // quattro il segno della coppia davanti
    const posti = (team) => Array.from({ length: n }, (_, s) => s).filter((s) => v.teams[s] === team);
    return `<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: !r.draw && r.winners.includes(g.team), mio: g.team === mine })} aria-label="${voceChi(st, posti(g.team))}: ${g.p} ${g.p === 1 ? 'punto' : 'punti'}"><span class="fine-chi">${n === 4 ? squadra(g.team) : ''}${chiRiga(st, posti(g.team))}</span>${valoreFine(g.p)}</li>`).join('')}</ol>${st.me ? '' : dettagli('Le prese', preseHTML(st, partiDi(v), { tv: true, coppie: n === 4 }))}`;
  },
};
