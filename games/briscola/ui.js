// Briscola · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono). hand(): le carte del giocatore, solo sul telefono.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, mosseDi, conferma, momento, tocca, tuoTurno, perche, rigaFine } from '../../apps/hub/src/frasi.js';

const PLACES = { 2: ['basso', 'alto'], 3: ['basso', 'destra', 'sinistra'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;

export default {
  /** Il momento della TV (tv.js): chi prende la mano, poi di chi è il turno. */
  moment(st){
    const v = st.view;
    if (v.showWinner != null) return `Prende ${esc(nameOf(st, v.showWinner))}`;
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** Fotogrammi da mostrare passando da uno stato al successivo: la mano completa resta visibile un attimo. */
  frames(prev, next){
    const lt = next.view?.lastTrick;
    if (!lt || JSON.stringify(prev?.view?.lastTrick) === JSON.stringify(lt)) return [{ state: next, ms: 0 }];
    const shown = { ...next, legal: [], view: { ...next.view, trick: lt.cards, turn: null, showWinner: lt.winner, handCounts: next.view.handCounts, stockCount: next.view.stockCount } };
    return [{ state: shown, ms: 1500 }, { state: next, ms: 0 }];
  },

  table(st){
    const v = st.view, n = v.seats;
    const viewer = st.me?.seat ?? 0;
    const seats = Array.from({ length: n }, (_, seat) => {
      const where = placeOf(seat, viewer, n);
      const mine = st.me?.seat === seat;
      const turn = v.turn === seat, won = v.showWinner === seat;
      const team = n === 4 ? `<span class="bt-squadra sq-${v.teams[seat]}">${v.teams[seat] === 0 ? 'Coppia gialla' : 'Coppia blu'}</span>` : '';
      return `<div class="bt-posto p-${where} ${turn ? 'turno' : ''} ${won ? 'prende' : ''}">
        <span class="bt-nome">${esc(nameOf(st, seat))}${mine ? ' (tu)' : ''}</span>${team}
        ${mine ? '' : `<span class="bt-dorsi">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>`}
        ${v.wonCounts[v.teams[seat]] ? `<span class="bt-prese">${v.wonCounts[v.teams[seat]]} carte prese</span>` : ''}
        ${won ? '<span class="bt-badge">prende</span>' : ''}
      </div>`;
    }).join('');
    const played = v.trick.map((t) => `<div class="bt-giocata p-${placeOf(t.seat, viewer, n)}">${cardHTML(t.card)}</div>`).join('');
    const stock = v.stockCount > 0
      ? `<div class="bt-mazzo">${cardHTML(v.briscola, { extra: 'briscola' })}${v.stockCount > 1 ? backHTML({ extra: 'pila' }) : ''}<span class="bt-conta">${v.stockCount} nel mazzo</span></div>`
      : `<div class="bt-mazzo finito"><span class="bt-conta">Briscola: ${cardHTML(v.briscola, { extra: 'mini-faccia' })}</span></div>`;
    return `<div class="bt n${n}">${seats}<div class="bt-centro">${stock}<div class="bt-giocate">${played}</div></div></div>`;
  },

  hand(st, sel){
    const v = st.view;
    const cards = (v.hand || []).map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, sel) })).join('');
    const partner = v.partnerHand ? `<div class="mano-compagno"><span>Le carte del tuo compagno</span>${v.partnerHand.map((c) => cardHTML(c, { extra: 'mini-faccia' })).join('')}</div>` : '';
    const turno = st.legal.length > 0;
    const scelta = turno && sel && (v.hand || []).includes(sel) ? mosseDi(st, sel) : null;
    const frase = !turno ? (v.turn != null ? tocca(st, v.turn) : 'Un attimo…')
      : scelta && !scelta.length ? perche(st)
      : scelta && conferma() === 'due' ? 'Tocca di nuovo la carta per giocarla'
      : tuoTurno();
    return `${partner}${momento(frase, { turno })}<div class="mano n${(v.hand || []).length}">${cards}</div>`;
  },

  /** Tocco su una carta (§6.3): con «Un tocco» la gioca, con «Due tocchi» il primo la alza e il secondo la gioca. */
  tap(st, card, sel){
    return toccoCarta(st, card, sel);
  },

  result(st){
    const r = st.status.result, v = st.view, n = v.seats;
    const groups = r.points.map((p, team) => ({ p, team, names: st.table.members.filter((m) => m.seat != null && v.teams[m.seat] === team).map((m) => m.name) }));
    groups.sort((a, b) => b.p - a.p);
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const title = r.draw ? 'Patta: 60 pari' : (mine == null ? `Vince ${esc(groups[0].names.join(' e '))}` : (r.winners[0] === mine ? (n === 4 ? 'Avete vinto' : 'Hai vinto') : (n === 4 ? 'Avete perso' : 'Hai perso')));
    return `<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: !r.draw && r.winners.includes(g.team), mio: g.team === mine })}><span>${esc(g.names.join(' e '))}</span><b>${g.p}</b></li>`).join('')}</ol>`;
  },
};
