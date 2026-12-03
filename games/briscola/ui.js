// Briscola · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono). hand(): le carte del giocatore, solo sul telefono.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';

const PLACES = { 2: ['basso', 'alto'], 3: ['basso', 'destra', 'sinistra'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;

export default {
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
        <span class="bt-prese">${v.wonCounts[v.teams[seat]]} carte prese</span>
        ${won ? '<span class="bt-badge">prende</span>' : turn ? '<span class="bt-badge">tocca a lei</span>'.replace('a lei', mine ? 'a te' : `a ${esc(nameOf(st, seat))}`) : ''}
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
    const can = new Set(st.legal.map((a) => a.card));
    const cards = (v.hand || []).map((c) => cardHTML(c, { tag: 'button', extra: `${can.has(c) ? 'gioca' : 'ferma'} ${sel === c ? 'scelta' : ''}`, attrs: `type="button" data-play="${c}" ${can.has(c) ? '' : 'aria-disabled="true"'}` })).join('');
    const partner = v.partnerHand ? `<div class="mano-compagno"><span>Le carte del tuo compagno</span>${v.partnerHand.map((c) => cardHTML(c, { extra: 'mini-faccia' })).join('')}</div>` : '';
    const hint = st.legal.length ? (sel ? 'Tocca di nuovo la carta per giocarla' : 'Tocca a te: scegli una carta') : (v.turn != null ? `Tocca a ${esc(nameOf(st, v.turn))}` : 'Un attimo…');
    return `${partner}<p class="mano-avviso ${st.legal.length ? 'tocca' : ''}" role="status">${hint}</p><div class="mano n${(v.hand || []).length}">${cards}</div>`;
  },

  /** Tocco su una carta: il primo la sceglie, il secondo la gioca. Restituisce { sel } oppure { action }. */
  tap(st, card, sel){
    const action = st.legal.find((a) => a.card === card);
    if (!action) return { sel: null };
    return sel === card ? { action, sel: null } : { sel: card };
  },

  result(st){
    const r = st.status.result, v = st.view, n = v.seats;
    const groups = r.points.map((p, team) => ({ p, team, names: st.table.members.filter((m) => m.seat != null && v.teams[m.seat] === team).map((m) => m.name) }));
    groups.sort((a, b) => b.p - a.p);
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const title = r.draw ? 'Patta: 60 pari' : (mine == null ? `Vince ${esc(groups[0].names.join(' e '))}` : (r.winners[0] === mine ? (n === 4 ? 'Avete vinto' : 'Hai vinto') : (n === 4 ? 'Avete perso' : 'Hai perso')));
    return `<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${groups.map((g) => `<li><span>${esc(g.names.join(' e '))}</span><b>${g.p}</b></li>`).join('')}</ol>`;
  },
};
