// Asino · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): ogni giocatore con le sue carte coperte (quante sono), le
// coppie scartate, chi pesca, chi è salvo, alla fine l'asino con la sua carta. Sul telefono il tuo posto non c'è: i tuoi
// conti sono nella barra, le tue carte nella mano.
// hand(): la tua mano e, quando tocca a te, le carte COPERTE del vicino a ventaglio: ne tocchi una. La scelta è per
// posizione (data-act="pesca-<posizione>", dalle mosse valide): la vista dice solo quante sono, mai quali.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, rigaFine, conta, pedina, GUARDI, targhetta, chiFa, chi as chiDi, chiRiga, segniPosto, conSegno, voceChi, evento, nomeDi } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { cardName } from '../../packages/engine/src/cards.js';
import { striscia } from '../../apps/hub/src/striscia.js';
import { figurinaUnaVolta, figuraFine } from '../../apps/hub/src/figurine.js';
import { fuoco, colonneFine } from '../../apps/hub/src/fuoco.js';

const nome = (st, seat) => esc(nomeDi(st, seat));
const mini = (c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=');
const carteN = (n) => (n === 1 ? '1 carta' : `${n} carte`);
const coppieN = (n) => (n === 1 ? '1 coppia' : `${n} coppie`);
/** Le coppie scartate: l'icona delle carte prese (sono fuori dalla mano), il numero e la parola. */
const coppie = (n, opts = {}) => conta('prese', n, `${coppieN(n)} ${n === 1 ? 'scartata' : 'scartate'}`, { parola: n === 1 ? 'coppia' : 'coppie', classe: 'as-coppie', ...opts });
const salvo = (v, seat) => v.safe.includes(seat);
/** Le mosse «pesca» del tuo turno, una per carta coperta del vicino. */
const pesche = (st) => (st.legal || []).filter((a) => a.type === 'pesca');

/** Colonne della griglia dei posti. */
export const colsFor = (n) => (n <= 4 ? n : n <= 6 ? 3 : 4);
/** Sul telefono (senza il tuo posto): due colonne fino a quattro posti, poi tre. */
const fitti = (n) => n > 4;

/** Lo stato di un posto, in una targhetta. */
function badge(st, seat){
  const v = st.view;
  if (v.asino?.seat === seat) return targhetta('Asino', { tono: 'errore', voce: 'resta con la carta spaiata: è l’asino' });
  if (salvo(v, seat)) return targhetta('Salvo', { ico: 'spunta', tono: 'ok' });
  if (v.turn === seat) return targhetta('Pesca', { ico: 'clessidra', tono: 'attenzione' });
  return '';
}

/** Che cosa è appena successo (solo sulla TV): chi ha pescato da chi e, se c'è, la coppia scartata. */
function ultima(st){
  const v = st.view, l = v.last;
  if (v.asino) return `<p class="as-ultima">${chiFa(chiDi(st, v.asino.seat), { testo: `L’asino è ${nome(st, v.asino.seat)}` })}</p>`;
  if (!l) return '';
  // chi pesca e da chi, con le pedine: si riconosce a colpo d'occhio (17-interfaccia-da-gioco.md §8)
  return `<p class="as-ultima">${chiFa(chiDi(st, l.seat), { testo: st.me?.seat === l.seat ? 'Peschi da' : `${nome(st, l.seat)} pesca da` })}${chiFa(chiDi(st, l.from))}${l.pair ? `<span class="as-coppia-ora" role="img" aria-label="coppia: ${esc(l.pair.map(cardName).join(' e '))}">${l.pair.map(mini).join('')}</span>` : ''}</p>`;
}

export default {
  /** Il momento della TV: di chi è il turno e da chi pesca. */
  moment(st){
    const v = st.view;
    if (v.turn == null) return '';
    return `${tocca(st, v.turn)} <small>pesca da ${nome(st, v.from)}</small>`;
  },

  /** I tuoi conti nella barra: le carte in mano e le coppie scartate. */
  conti(st){
    const v = st.view, me = st.me.seat;
    return conta('carte', v.counts[me], `${carteN(v.counts[me])} in mano`) + coppie(v.pairs[me].length);
  },

  table(st){
    const v = st.view, n = v.seats, me = st.me?.seat, l = v.last;
    // sul telefono il tuo posto non è al tavolo; i posti partono da chi gioca dopo di te
    const seats = me == null ? Array.from({ length: n }, (_, seat) => seat) : Array.from({ length: n - 1 }, (_, k) => (me + 1 + k) % n);
    const cols = colsFor(seats.length), rows = Math.ceil(seats.length / cols);
    // tavolo comune: ogni posto è una targa (.t-posto); sul telefono le targhe stanno in una striscia in alto
    const fila = striscia(seats, me, n);
    // vista dinamica (fuoco.js): con tanti posti, chi aspetta non disegna i dorsi uno per uno (il conto delle carte
    // resta); chi pesca e chi offre le carte si vedono interi
    const fu = fuoco(seats.length, { turno: v.turn, vicini: [v.from], fase: v.asino ? 'fine' : 'gioco' });
    const tiles = seats.map((seat) => {
      const k = v.counts[seat], pp = v.pairs[seat], asino = v.asino?.seat === seat;
      const carte = asino ? cardHTML(v.asino.card, { extra: 'as-asino-carta' })
        : k ? `<span class="as-dorsi fu-extra" aria-hidden="true">${backHTML({ extra: 'as-dorso' }).repeat(k)}</span>` : '';
      const pila = pp.length ? `<span class="as-pila" aria-hidden="true">${pp.at(-1).map(mini).join('')}</span>` : '';
      const cls = ['as-posto', v.turn === seat ? 'turno' : '', v.from === seat ? 'as-offre' : '', salvo(v, seat) ? 'as-salvo' : '', asino ? 'as-asino' : ''].filter(Boolean).join(' ');
      const t = fila.posto(seat);
      return `<div class="${cls}${t.classe}${fu.posto(seat)}" style="${t.stile}" data-k="as-posto-${seat}"${fu.apri(seat)}>
        <span class="as-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="as-nome chi-nome">${nome(st, seat)}</span>${segniPosto(st, seat)}</span>
        <div class="as-carte">${carte}${pila}</div>
        <div class="as-conti conti-riga">${k && !asino ? conta('carte', k, `${carteN(k)} in mano`, { piccola: true, classe: 'as-quante' }) : ''}${coppie(pp.length, { piccola: true })}</div>
        <span class="as-stato">${badge(st, seat)}${asino ? figurinaUnaVolta('asino', `as-asino-${seat}`, { classe: 'segno-figura' }) : ''}</span>${l?.pair && l.seat === seat && !v.asino ? evento('Coppia!', `as-${l.n}-${seat}`, { figura: 'coppia' }) : ''}
      </div>`;
    }).join('');
    const tolta = v.removed ? `<span class="as-tolta">${mini(v.removed)}<span>Carta tolta</span></span>` : '';
    return `<div class="as as-c${cols} as-r${rows}${fitti(seats.length) ? ' as-tanti' : ''}${fu.classe}">
      <div class="as-testa">${ultima(st)}${tolta}</div>
      <div class="as-giocatori${fila.classe}" style="${fila.stile}">${tiles}</div>
    </div>`;
  },

  hand(st){
    const v = st.view, me = st.me?.seat;
    if (me == null) return momento(GUARDI);
    const hand = v.hand || [], l = v.last, mosse = pesche(st);
    const mio = mosse.length > 0;
    // l'ultima pesca che ti riguarda: la carta che hai preso (accesa in mano, o la coppia che ha fatto) o che ti hanno preso
    const presa = l?.card && l.seat === me ? l.card : null;
    const carte = hand.map((c) => cardHTML(c, { extra: c === presa ? 'as-nuova' : '' })).join('');
    let esito = '';
    if (l?.seat === me && l.pair) esito = `<p class="as-esito"><span>Coppia!</span>${l.pair.map(mini).join('')}</p>`;
    else if (l?.card && l.from === me && !mio) esito = `<p class="as-esito">${chiFa(chiDi(st, l.seat), { testo: 'ti ha preso' })}${mini(l.card)}</p>`;
    let hint;
    if (salvo(v, me)) hint = `<span class="chi-fa">${icona('spunta')}<span class="chi-fa-testo">Sei salvo</span></span>`;
    else hint = mio ? 'Tocca a te' : tocca(st, v.turn);
    // le carte coperte del vicino: una per posizione, tutte uguali
    const ventaglio = mio ? `<div class="as-pesca">
        <p class="as-da">${chiFa(chiDi(st, v.from), { testo: `Pesca da ${nome(st, v.from)}` })}</p>
        <div class="as-ventaglio as-v${mosse.length > 6 ? 'molte' : 'poche'}" role="group" aria-label="Carte coperte di ${nome(st, v.from)}">${mosse.map((m, i) => `<button class="as-coperta" type="button" data-act="pesca-${m.pos}" aria-label="Carta ${i + 1} di ${mosse.length}">${backHTML()}</button>`).join('')}</div>
      </div>` : '';
    return `${momento(hint, { turno: mio })}${ventaglio}${esito}<div class="as-mano n${hand.length}${hand.length > 6 ? ' as-fitte' : ''}" role="group" aria-label="Le tue carte">${carte}</div>`;
  },

  /** data-act="pesca-<posizione>": la mossa valida con quella posizione. */
  act(st, name){
    const m = /^pesca-(\d+)$/.exec(String(name));
    return m ? pesche(st).find((a) => a.pos === Number(m[1])) || null : null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat, v = st.view;
    const title = me != null && r.loser === me ? 'Sei l’asino' : `L’asino è ${nome(st, r.loser)}`;
    const riga = (p) => `<li${rigaFine({ vince: p !== r.loser, mio: p === me })} aria-label="${voceChi(st, [p])}: ${p === r.loser ? 'asino' : 'salvo'}, ${coppieN(r.pairs[p])}"><span class="fine-chi">${chiRiga(st, [p])}</span>${p === r.loser ? targhetta('Asino', { tono: 'errore' }) : targhetta('Salvo', { ico: 'spunta', tono: 'ok' })}</li>`;
    // l'asino muove le orecchie accanto al titolo: è la parte divertente della fine (figurine.js)
    return `${figuraFine('asino')}<h2 class="fine-titolo">${title}</h2>
      <p class="as-fine-carte"><span class="as-fine-carta">${mini(r.asino)}<span>La carta dell’asino</span></span>${v.removed ? `<span class="as-fine-carta">${mini(v.removed)}<span>Carta tolta</span></span>` : ''}</p>
      <ol class="fine-punti${colonneFine(r.winners.length + 1)}">${[r.loser, ...r.winners].map(riga).join('')}</ol>`;
  },
};
