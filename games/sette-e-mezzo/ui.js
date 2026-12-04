// Sette e mezzo · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): banco in evidenza, giocatori in griglia (fino a 11 più
// il banco). hand(): la carta coperta, il totale e i pulsanti, solo sul telefono. Gettoni di gioco senza alcun valore (nei
// testi solo «gettoni», B10); con la posta fissa (l'unica che si può scegliere) nei testi non si parla di quanto si mette.
// «Chiudi la partita» chiede conferma (B10): il primo tocco sceglie 'chiudi' (sel), il secondo «Chiudi» manda la mossa.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, aNome, evento, rigaFine } from '../../apps/hub/src/frasi.js';

const memberOf = (st, seat) => st.table.members.find((m) => m.seat === seat);
const nameOf = (st, seat) => memberOf(st, seat)?.name || `Posto ${seat + 1}`;
const chipsText = (n) => (n === 1 ? '1 gettone' : `${n} gettoni`);
const names = (st, seats) => seats.map((s) => esc(nameOf(st, s))).join(', ');

/** Punti in parole: 0.5 «mezzo», 7.5 «7 e mezzo». */
export function pointsText(total){
  if (total == null) return '';
  const whole = Math.floor(total), half = total !== whole;
  return half ? (whole ? `${whole} e mezzo` : 'mezzo') : String(whole);
}

const STATE = { sta: 'sta', sballato: 'sballato', settemezzo: 'sette e mezzo', fuori: 'senza gettoni' };
const stateText = (p) => (p.reale ? 'sette e mezzo reale' : p.state === 'gioca' ? '' : STATE[p.state] || '');
const OUTCOME = { vince: 'vince', doppio: 'paga doppio', perde: 'perde', pari: 'pari', sballato: 'sballato' };
const signed = (n) => (n > 0 ? `+${n}` : String(n));
// chi ha sballato: carte spente come le carte ferme (.ferma), non trasparenti (05 P0-7)
const cardsHTML = (p) => p.cards.map((c) => (c ? cardHTML(c, { extra: p.state === 'sballato' ? 'ferma' : '' }) : backHTML())).join('');
/** M9: «Sette e mezzo!» sul tavolo quando un posto ci arriva (una volta per mano e posto). */
const settemezzo = (v, seat) => (v.players[seat]?.state === 'settemezzo' ? evento(v.players[seat].reale ? 'Sette e mezzo reale!' : 'Sette e mezzo!', `sm-${v.hand}-${seat}`) : '');
/** Stato e punti in una riga, senza il « · » davanti quando lo stato è vuoto. */
const riga = (...parti) => parti.filter(Boolean).join(' · ');
const colsFor = (n) => (n <= 4 ? Math.max(n, 1) : n <= 6 ? 3 : n <= 8 ? 4 : n <= 10 ? 5 : 6);

/** Il momento della TV (tv.js), e sul telefono di chi non siede: una frase su che cosa succede al tavolo. */
function moment(st){
  const v = st.view;
  if (v.phase === 'puntate') return `Si scelgono i gettoni <small>${v.waiting.length === 1 ? 'Manca' : 'Mancano'}: ${names(st, v.waiting)}</small>`;
  if (v.phase === 'giro') return tocca(st, v.turn);
  if (v.phase === 'banco') return `${tocca(st, v.banco)} <small>il banco</small>`;
  if (v.phase === 'riepilogo') return v.summary.passa != null ? `Mano finita <small>Il banco passa ${esc(aNome(nameOf(st, v.summary.passa)))}</small>` : 'Mano finita';
  return 'Partita finita';
}

export default {
  moment,

  /** Se il banco è il computer, il riepilogo della mano resta visibile qualche secondo prima della mano nuova. */
  frames(prev, next){
    const pv = prev?.view, nv = next.view;
    if (pv?.phase === 'riepilogo' && nv && nv.phase !== 'riepilogo' && memberOf(prev, pv.banco)?.bot){
      return [{ state: { ...prev, legal: [] }, ms: 3500 }, { state: next, ms: 0 }];
    }
    return [{ state: next, ms: 0 }];
  },

  table(st){
    const v = st.view, sum = v.phase === 'riepilogo' || v.phase === 'over' ? v.summary : null;
    const me = st.me?.seat, free = v.posta === 'libera';
    const bank = v.players[v.banco];
    const others = Array.from({ length: v.seats - 1 }, (_, k) => (v.banco + 1 + k) % v.seats);
    const seatBox = (seat) => {
      const p = v.players[seat], turn = v.turn === seat && (v.phase === 'giro');
      const out = sum?.esiti[seat];
      const d = sum ? sum.deltas[seat] : 0;
      const badge = sum && out ? (out === 'doppio' ? `paga doppio: ${chipsText(d)}` : `${OUTCOME[out]}${d ? ` ${chipsText(Math.abs(d))}` : ''}`) : stateText(p);
      const bet = free && p.in ? (v.bets[seat] != null ? `${v.bets[seat]} in gioco` : 'sceglie i gettoni') : '';
      return `<div class="sm-posto ${turn ? 'sm-turno' : ''} sm-st-${p.state} ${out ? `sm-es-${out}` : ''}">
        <span class="sm-nome">${esc(nameOf(st, seat))}${seat === me ? ' (tu)' : ''}</span>
        <span class="sm-monete">${chipsText(v.chips[seat])}</span>
        ${free ? `<span class="sm-puntata">${bet}</span>` : ''}
        <div class="sm-carte">${cardsHTML(p)}</div>${settemezzo(v, seat)}
        <span class="sm-stato">${riga(badge, p.in && p.total != null && p.state !== 'gioca' && !p.reale ? pointsText(p.total) : '')}</span>
      </div>`;
    };
    const bankState = sum ? `${signed(sum.deltas[v.banco])} in questa mano${sum.saltato ? ' · banco senza gettoni' : ''}` : stateText(bank);
    const hands = v.hands > 0 ? `Mano ${v.hand} di ${v.hands}` : `Mano ${v.hand}`;
    return `<div class="sm sm-c${colsFor(others.length)} ${others.length > 6 ? 'sm-molti' : ''}">
      <div class="sm-testa">
        <div class="sm-banco ${v.phase === 'banco' ? 'sm-turno' : ''} sm-st-${bank.state}">
          <span class="sm-etichetta">Banco</span>
          <span class="sm-nome">${esc(nameOf(st, v.banco))}${v.banco === me ? ' (tu)' : ''}</span>
          <span class="sm-monete">${chipsText(v.chips[v.banco])}</span>
          <div class="sm-carte">${cardsHTML(bank)}</div>${settemezzo(v, v.banco)}
          <span class="sm-stato">${riga(bankState, bank.total != null && (sum || v.phase === 'banco') ? pointsText(bank.total) : '')}</span>
        </div>
        <div class="sm-info">
          <p class="sm-mano">${hands}</p>
          <p class="sm-nota">${free ? '' : '1 gettone a mano. '}Gettoni di gioco, senza valore.</p>
        </div>
      </div>
      <div class="sm-giocatori">${others.map(seatBox).join('')}</div>
    </div>`;
  },

  /** La conferma di «Chiudi la partita» resta aperta finché chiudere si può ancora. */
  keep(st, sel){ return sel === 'chiudi' && (st.legal || []).some((a) => a.type === 'chiudi') ? 'chiudi' : null; },

  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento('Guardi la partita.');
    const p = v.players[seat], banco = seat === v.banco, free = v.posta === 'libera';
    const can = (type) => st.legal.some((a) => a.type === type);
    const chips = `<p class="sm-mie-monete">Hai <b>${chipsText(v.chips[seat])}</b>${free && v.bets[seat] != null ? ` · in gioco <b>${v.bets[seat]}</b>` : ''}${banco ? ' · tieni il banco' : ''}</p>`;
    if (!p.in) return `${momento('Gettoni finiti: guardi la partita.')}${chips}`;

    const cards = p.cards.map((c, i) => `<div class="sm-mia ${i === 0 ? 'sm-coperta' : ''}">${c ? cardHTML(c) : backHTML()}<span>${i === 0 ? (c ? 'coperta: la vedi solo tu' : 'coperta') : 'scoperta'}</span></div>`).join('');
    const total = p.total != null ? `<p class="sm-totale">Hai <b>${pointsText(p.total)}</b>${p.reale ? ' · sette e mezzo reale' : ''}</p>` : '<p class="sm-totale">Si punta prima di vedere la carta</p>';
    let hint = '', extra = '', go = false;
    const btns = [];

    if (v.phase === 'puntate'){
      const bets = st.legal.filter((a) => a.type === 'punta');
      if (bets.length){
        go = true; hint = 'Quanti gettoni metti?';
        extra = `<div class="sm-puntate" role="group" aria-label="Quanti gettoni">${bets.map((a) => `<button class="btn sm-btn-punta" type="button" data-act="punta:${a.amount}">${a.amount}</button>`).join('')}</div>`;
      } else hint = `${banco ? 'Sei il banco: aspetta.' : 'Fatto: aspetta gli altri.'} <small>${v.waiting.length === 1 ? 'Manca' : 'Mancano'}: ${names(st, v.waiting)}</small>`;
    } else if (v.phase === 'giro' || v.phase === 'banco'){
      if (can('sto')){
        go = true; hint = banco ? 'Tocca a te <small>Sei il banco: carta o stai?</small>' : 'Tocca a te: carta o stai?';
        if (can('carta')) btns.push('<button class="btn sm-btn-carta" type="button" data-act="carta">Carta</button>');
        btns.push('<button class="btn chiaro sm-btn-sto" type="button" data-act="sto">Sto</button>');
        if (!can('carta')) extra = '<p class="sm-nota">Il mazzo è finito: non si può chiedere carta.</p>';
      } else if (p.state === 'sballato') hint = `Hai sballato <small>${free ? 'I tuoi gettoni vanno' : 'Il tuo gettone va'} al banco.</small>`;
      else if (p.state === 'settemezzo') hint = 'Sette e mezzo! Aspetta il banco.';
      else if (p.state === 'sta') hint = v.phase === 'banco' ? 'Stai <small>Ora gioca il banco.</small>' : `${tocca(st, v.turn)} <small>Tu stai.</small>`;
      else hint = v.phase === 'banco' ? 'Gioca il banco' : `${tocca(st, v.turn)} <small>Poi ${banco ? 'giochi tu per ultimo' : 'arriva il tuo turno'}.</small>`;
    } else if (v.phase === 'riepilogo' && sel === 'chiudi' && can('chiudi')){
      // B10: chiudere finisce la partita per tutti, quindi si chiede conferma; il secondo «Chiudi» manda la mossa
      go = true; hint = 'Chiudi la partita per tutti?';
      btns.push('<button class="btn sm-btn-chiudi-si" type="button" data-act="chiudi">Chiudi</button>',
        '<button class="btn chiaro sm-btn-chiudi-no" type="button" data-act="chiudi-no">Continua</button>');
    } else if (v.phase === 'riepilogo'){
      const d = v.summary.deltas[seat], out = v.summary.esiti[seat];
      hint = banco ? (d > 0 ? `Il banco prende ${chipsText(d)}.` : d < 0 ? `Il banco paga ${chipsText(-d)}.` : 'Il banco fa pari.')
        : out === 'doppio' ? `Sette e mezzo reale, paga doppio: prendi ${chipsText(d)}${v.summary.passa === seat ? ' e il banco passa a te' : ''}.`
        : out === 'vince' ? `Hai vinto la mano: prendi ${chipsText(d)}.`
        : out === 'pari' ? `Pari con il banco: tieni ${free ? 'i gettoni' : 'il gettone'}.`
        : out === 'sballato' ? `Hai sballato: perdi ${chipsText(-d)}.` : `Vince il banco: perdi ${chipsText(-d)}.`;
      if (v.summary.saltato) hint += ' Il banco ha finito i gettoni.';
      if (can('avanti')){ go = true; btns.push(`<button class="btn" type="button" data-act="avanti">${v.last ? 'Vedi la classifica' : 'Dai la prossima mano'}</button>`); }
      else hint += ` <small>${esc(nameOf(st, v.banco))} dà la prossima mano.</small>`;
      if (can('chiudi') && !v.last) btns.push('<button class="btn chiaro sm-btn-chiudi" type="button" data-act="chiudi">Chiudi la partita</button>');
    }
    return `${momento(hint, { turno: go })}
      <div class="mano-scorre"><div class="sm-mie">${cards}</div>${total}${chips}${extra}</div>${azioni(btns)}`;
  },

  tap(){ return { sel: null }; },

  /**
   * Nome dell'azione (data-act) → mossa, solo se in questo momento è valida. I gettoni scelti arrivano come «punta:5».
   * «chiudi» non manda nulla al primo tocco: apre la conferma ({ sel: 'chiudi' }); con la conferma aperta manda la mossa.
   */
  act(st, act, sel){
    if (act === 'chiudi-no') return { sel: null };
    if (act === 'chiudi'){
      const move = (st.legal || []).find((a) => a.type === 'chiudi');
      if (!move) return null;
      return sel === 'chiudi' ? { action: move, sel: null } : { sel: 'chiudi' };
    }
    const [type, arg] = String(act).split(':');
    const wanted = type === 'punta' ? { type, amount: Number(arg) } : { type };
    return (st.legal || []).find((a) => a.type === wanted.type && (type !== 'punta' || a.amount === wanted.amount)) || null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const title = r.draw ? `Pari in testa: ${names(st, r.winners)}` : (me == null ? `Vince ${esc(nameOf(st, r.winners[0]))}` : (r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nameOf(st, r.winners[0]))}`));
    return `<h2 class="fine-titolo">${title}</h2><p class="sm-fine-nota">Classifica dopo ${r.hands === 1 ? 'una mano' : `${r.hands} mani`}. Gettoni di gioco, senza valore.</p>
      <ol class="fine-punti">${r.ranking.map((s) => `<li${rigaFine({ vince: r.winners.includes(s), mio: s === me })}><span>${esc(nameOf(st, s))}${s === me ? ' (tu)' : ''}</span><b>${chipsText(r.chips[s])}</b></li>`).join('')}</ol>`;
  },
};
