// Cucù · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): tutti i giocatori in griglia (fino a 20, leggibili da
// lontano), le vite, chi tocca, i re mostrati, la scoperta finale. hand(): la propria carta e due pulsanti grandi.
// Le vite sono segnalini senza alcun valore. Valori di data-act: tengo, scambio, mazzo, avanti. Nessuna selezione.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, daLeCarte, azioni, evento, rigaFine } from '../../apps/hub/src/frasi.js';
import { rankOf } from '../../packages/engine/src/cards.js';

const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const names = (st, seats) => seats.map((s) => esc(nameOf(st, s))).join(', ');
const RANK = ['', 'l’asso', 'il 2', 'il 3', 'il 4', 'il 5', 'il 6', 'il 7', 'il fante', 'il cavallo', 'il re'];
const livesText = (n) => (n === 1 ? '1 vita' : `${n} vite`);
const can = (st, type) => (st.legal || []).some((a) => a.type === type);
/** Colonne della griglia: in 20 restano quattro righe da cinque. */
export const colsFor = (n) => (n <= 4 ? n : n <= 6 ? 3 : n <= 8 ? 4 : n <= 10 ? 5 : n <= 12 ? 4 : 5);

function dots(lives, max){
  const shown = Math.max(max, lives);
  let out = '';
  for (let i = 0; i < shown; i++) out += `<span class="cu-vita ${i < lives ? 'piena' : ''}"></span>`;
  return `<span class="cu-vite" role="img" aria-label="${livesText(lives)} su ${max}">${out}</span>`;
}

/** Che cosa è appena successo, in una frase. */
function lastText(st){
  const v = st.view, l = v.last;
  if (!l) return '';
  const who = esc(nameOf(st, l.seat));
  if (l.type === 'tiene') return `${who} tiene la sua carta.`;
  if (l.type === 'scambia') return `${who} ha scambiato con ${esc(nameOf(st, l.to))}.`;
  if (l.type === 'cucu') return `Cucù! ${esc(nameOf(st, l.to))} ha il re: niente scambio.`;
  if (l.type === 'mazzo') return `${who} ha cambiato la carta con il mazzo.`;
  if (l.type === 'mazzo-re') return `Dal mazzo è uscito un re: ${who} tiene la sua carta.`;
  if (l.type === 'mazziere-re') return `Il mazziere ${who} ha un re: la mano si chiude subito.`;
  return '';
}

/** Il momento della TV (tv.js): di chi è il turno; a fine mano chi ridà le carte. */
function moment(st){
  const v = st.view;
  if (v.phase === 'giro') return `${tocca(st, v.turn)} <small>${v.turn === v.dealer ? 'il mazziere tiene o cambia con il mazzo' : 'tiene o scambia'}</small>`;
  if (!v.summary) return '';
  return v.summary.final ? 'Fine della partita' : `Fine della mano <small>${daLeCarte(st)}</small>`;
}

/** A fine mano, sul tavolo: chi ha la carta più bassa e perde le vite, chi esce, chi vince. */
function summaryText(st){
  const v = st.view, s = v.summary;
  if (!s) return '';
  if (s.replay) return 'Sono tutti all’ultima vita e pari: la mano non conta, si rigioca.';
  let text = `${lastText(st) && st.view.last?.type !== 'tiene' ? `${lastText(st)} ` : ''}La più bassa è ${RANK[s.low]}: ${s.losers.length === 1 ? 'perde una vita' : 'perdono una vita'} ${names(st, s.losers)}.`;
  if (s.out.length && !s.together) text += ` ${s.out.length === 1 ? 'Esce' : 'Escono'} ${names(st, s.out)}.`;
  if (s.final) text += s.winners.length > 1 ? ` Vincono insieme ${names(st, s.winners)}!` : ` Vince ${names(st, s.winners)}!`;
  return text;
}

function badge(st, seat){
  const v = st.view, p = v.players[seat], s = v.summary;
  if (s){
    if (s.replay) return p.in ? 'si rigioca' : 'fuori';
    const d = s.delta[seat];
    if (s.out.includes(seat)) return s.together ? 'vince insieme' : d === -2 ? 'due vite: fuori' : 'fuori';
    if (d === -2) return 'perde due vite';
    if (d === -1) return 'perde una vita';
    if (d === 1) return 'guadagna una vita';
    return p.out ? 'fuori' : (s.winners || []).includes(seat) ? 'vince!' : 'salvo';
  }
  if (p.out) return 'fuori';
  if (v.turn === seat) return 'sceglie';
  if (p.shown) return 'cucù!';
  return { tiene: 'tiene', scambia: 'ha scambiato', bloccato: 'ha chiesto: cucù', mazzo: 'ha cambiato con il mazzo', 'mazzo-re': 're nel mazzo: tiene' }[p.act] || '';
}

export default {
  moment,

  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  table(st){
    const v = st.view, n = v.seats, me = st.me?.seat, s = v.summary;
    const cols = colsFor(n), rows = Math.ceil(n / cols);
    const tiles = Array.from({ length: n }, (_, seat) => {
      const p = v.players[seat];
      const card = !p.in ? '<span class="cu-carta-vuota"></span>' : p.card ? cardHTML(p.card) : backHTML();
      const lost = s && !s.replay && s.delta[seat] < 0, won = s && (s.winners || []).includes(seat);
      const cls = ['cu-posto', v.turn === seat ? 'cu-turno' : '', p.out && !(s && p.in) ? 'cu-fuori' : '', lost ? 'cu-perde' : '', won ? 'cu-vince' : '', p.shown && !s ? 'cu-mostra' : '', seat === v.dealer ? 'cu-mazziere' : ''].filter(Boolean).join(' ');
      return `<div class="${cls}">
        <div class="cu-carta">${card}</div>
        <div class="cu-dati">
          <span class="cu-nome">${esc(nameOf(st, seat))}${seat === me ? ' (tu)' : ''}</span>
          ${seat === v.dealer && !p.out ? '<span class="cu-etichetta">mazziere</span>' : ''}
          ${dots(p.lives, v.maxLives)}
          <span class="cu-stato">${badge(st, seat)}</span>
        </div>${p.shown && !s ? evento('Cucù!', `cu-${v.hand}-${seat}`) : ''}
      </div>`;
    }).join('');
    const cut = v.cut ? `<div class="cu-taglio">${cardHTML(v.cut)}<span>dal mazzo</span></div>` : '';
    return `<div class="cu cu-c${cols} cu-r${rows}">
      <div class="cu-testa">
        <div class="cu-info">
          <p class="cu-mano">Mano ${v.hand} · mazziere ${esc(nameOf(st, v.dealer))}</p>
          ${v.phase === 'giro' && lastText(st) ? `<p class="cu-ultima">${lastText(st)}</p>` : s ? `<p class="cu-ultima">${summaryText(st)}</p>` : ''}
          <p class="cu-nota">La carta più bassa perde una vita. Il re dice «cucù» e non si scambia. Vite: segnalini senza alcun valore.</p>
        </div>${cut}
      </div>
      <div class="cu-giocatori">${tiles}</div>
    </div>`;
  },

  hand(st){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento('Guardi la partita.');
    const p = v.players[seat], s = v.summary;
    const mine = `<div class="cu-mia">${v.card ? cardHTML(v.card) : p.in ? backHTML() : ''}</div>`;
    const life = `<p class="cu-mie-vite">${dots(p.lives, v.maxLives)} <span>Hai <b>${livesText(p.lives)}</b></span></p>`;
    let hint = '', spiega = '', go = false;
    const btns = [];
    if (v.phase === 'giro'){
      if (!p.in) hint = 'Sei fuori: guardi la partita fino alla fine.';
      else if (can(st, 'tengo')){
        go = true;
        const nextName = v.next != null ? esc(nameOf(st, v.next)) : '';
        if (seat === v.dealer){
          hint = 'Tocca a te <small>Sei il mazziere: tieni la carta o la cambi con una del mazzo?</small>';
          btns.push('<button class="btn" type="button" data-act="tengo">Tengo</button>');
          if (can(st, 'mazzo')) btns.push('<button class="btn chiaro" type="button" data-act="mazzo">Cambio con il mazzo</button>');
          spiega = `<p class="cu-spiega">Se dal mazzo esce un re, tieni la tua carta.</p>`;
        } else {
          const blocked = v.next != null && v.players[v.next].shown;
          hint = 'Tocca a te: tieni la carta o la scambi?';
          btns.push('<button class="btn" type="button" data-act="tengo">Tengo</button>', `<button class="btn chiaro" type="button" data-act="scambio">Scambio con ${nextName}</button>`);
          spiega = `<p class="cu-spiega">${blocked ? `${nextName} ha già mostrato il re: lo scambio non passerebbe.` : `Se ${nextName} ha un re, dice «cucù» e tieni la tua.`}</p>`;
        }
      } else {
        const done = { tiene: 'Hai tenuto la tua carta.', scambia: 'Hai scambiato la carta.', bloccato: 'Cucù: hai tenuto la tua carta.', mazzo: 'Hai cambiato con il mazzo.', 'mazzo-re': 'Dal mazzo è uscito un re: tieni la tua.' }[p.act] || '';
        const wait = `${tocca(st, v.turn)}${v.turn === v.dealer ? ', il mazziere' : ''}`;
        const asked = v.next === seat ? ' Può scambiare con te.' : '';
        hint = v.blind ? `${wait} <small>Sei il mazziere: guarderai la carta quando tocca a te.</small>` : `${wait} <small>${`${done}${asked}`.trim()}</small>`;
        if (p.shown && !p.act) hint = `${wait} <small>Hai mostrato il re: cucù!</small>`;
      }
    } else if (s){
      const d = s.delta[seat];
      if (s.replay) hint = 'Tutti pari all’ultima vita: la mano non conta.';
      else if (s.together && s.winners.includes(seat)) hint = 'Pari all’ultima vita: vincete insieme!';
      else if (s.out.includes(seat)) hint = 'Hai finito le vite: sei fuori.';
      else if (d < 0) hint = d === -2 ? 'L’asso di denari: perdi due vite.' : 'Hai la carta più bassa: perdi una vita.';
      else if (d > 0) hint = 'Il re di denari: guadagni una vita.';
      else if (!p.in) hint = 'Sei fuori: guardi la partita.';
      else hint = s.final && s.winners.includes(seat) ? 'Hai vinto!' : 'Sei salvo.';
      if (can(st, 'avanti')){ go = true; btns.push(`<button class="btn" type="button" data-act="avanti">${s.final ? 'Vedi la classifica' : 'Prossima mano'}</button>`); }
      else if (!s.final) hint += ` <small>${daLeCarte(st)}.</small>`;
    }
    return `${momento(hint, { turno: go })}<div class="mano-scorre">${mine}${life}${spiega}</div>${azioni(btns)}`;
  },

  tap(){ return { sel: null }; },

  act(st, name){
    const type = String(name);
    return ['tengo', 'scambio', 'mazzo', 'avanti'].includes(type) ? (st.legal || []).find((a) => a.type === type) || null : null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat, v = st.view;
    const title = r.draw ? `Vincono insieme: ${names(st, r.winners)}` : me != null && r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nameOf(st, r.winners[0]))}`;
    const s = v.summary;
    const last = s ? `<p class="cu-fine-nota">Ultima mano: ${(v.order || []).filter((p) => s.cards[p]).map((p) => `${esc(nameOf(st, p))} ${RANK[rankOf(s.cards[p])].replace(/^l’|^il /, '')}`).join(' · ')}</p>` : '';
    return `<h2 class="fine-titolo">${title}</h2><p class="cu-fine-nota">Dopo ${r.hands === 1 ? 'una mano' : `${r.hands} mani`}. Vite: segnalini senza alcun valore.</p>
      <ol class="fine-punti">${r.ranking.map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === me })}><span>${esc(nameOf(st, p))}${p === me ? ' (tu)' : ''}</span><b>${r.lives[p] > 0 ? livesText(r.lives[p]) : r.winners.includes(p) ? 'ultima vita' : 'fuori'}</b></li>`).join('')}</ol>${last}`;
  },
};
