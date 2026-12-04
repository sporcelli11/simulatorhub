// Tombola · interfaccia. Tabellone e premi sul tavolo comune (TV); cartelle sul telefono; chi tiene il banco estrae.
import { esc } from '../../apps/hub/src/cards.js';

const PRIZE_NAMES = { ambo: 'Ambo', terno: 'Terno', quaterna: 'Quaterna', cinquina: 'Cinquina', tombola: 'Tombola', tombolino: 'Tombolino' };
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const who = (st, p) => [...new Set(p.winners.map((w) => w.seat))].map((s) => esc(nameOf(st, s))).join(', ');

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  table(st){
    const v = st.view, drawn = new Set(v.drawn);
    let cells = '';
    for (let n = 1; n <= 90; n++) cells += `<span class="tb-n ${drawn.has(n) ? 'uscito' : ''} ${v.last === n ? 'ultimo' : ''}">${n}</span>`;
    const prizes = ['ambo', 'terno', 'quaterna', 'cinquina', 'tombola', ...(st.table.options.tombolino ? ['tombolino'] : [])].map((p) => {
      const won = v.prizes.find((x) => x.prize === p);
      return `<li class="${won ? 'fatto' : v.nextPrize === p ? 'prossimo' : ''}"><span>${PRIZE_NAMES[p]}</span><b>${won ? `${who(st, won)} con il ${won.number}` : v.nextPrize === p ? 'in palio' : ''}</b></li>`;
    }).join('');
    const close = st.table.members.filter((m) => m.seat != null).map((m) => ({ name: m.name, miss: v.missing[m.seat] })).sort((a, b) => a.miss - b.miss).slice(0, 5)
      .map((x) => `<li><span>${esc(x.name)}</span><b>${x.miss === 0 ? 'tombola' : `ne mancano ${x.miss}`}</b></li>`).join('');
    return `<div class="tb">
      <div class="tb-ultimo" aria-live="polite"><span class="tb-etichetta">${v.last == null ? 'Si comincia' : 'È uscito il'}</span><span class="tb-numero">${v.last ?? '·'}</span><span class="tb-restano">${v.left} numeri nel sacchetto</span></div>
      <div class="tb-tabellone" role="img" aria-label="Tabellone: ${v.drawn.length} numeri usciti">${cells}</div>
      <div class="tb-lato"><h3>Premi</h3><ul class="tb-premi">${prizes}</ul><h3>Più vicini alla tombola</h3><ol class="tb-vicini">${close}</ol></div>
    </div>`;
  },

  hand(st){
    const v = st.view, drawn = new Set(v.drawn);
    const banco = st.me?.seat === v.banco;
    const cards = (v.cards || []).map((card, i) => {
      const hits = card.flat().filter((n) => n && drawn.has(n)).length;
      return `<div class="cartella" aria-label="Cartella ${i + 1}: ${hits} numeri su 15">${card.map((row) => row.map((n) => `<span class="${n ? (drawn.has(n) ? 'num segnato' : 'num') : 'libera'} ${n && v.last === n ? 'ora' : ''}">${n || ''}</span>`).join('')).join('')}</div>`;
    }).join('');
    const mine = v.prizes.filter((p) => p.winners.some((w) => w.seat === st.me?.seat)).map((p) => PRIZE_NAMES[p.prize]);
    const draw = banco && st.legal.length ? '<button class="btn grande" type="button" data-act="estrai">Estrai un numero</button>' : '';
    const hint = v.last == null ? (banco ? 'Tieni tu il banco: estrai il primo numero.' : `${esc(nameOf(st, v.banco))} tiene il banco ed estrae i numeri.`) : `È uscito il ${v.last}. I numeri si segnano da soli.`;
    return `<p class="mano-avviso" role="status">${hint}${mine.length ? ` Hai fatto: ${mine.join(', ')}.` : ''}</p>${draw}<div class="cartelle">${cards}</div>`;
  },

  tap(){ return { sel: null }; },
  act(st, act){ return act === 'estrai' ? { type: 'estrai' } : null; },

  result(st){
    const prizes = st.status.result.prizes;
    const t = prizes.find((p) => p.prize === 'tombola');
    return `<h2 class="fine-titolo">${t ? `Tombola di ${who(st, t)}` : 'Sacchetto finito'}</h2><ol class="fine-punti">${prizes.map((p) => `<li><span>${PRIZE_NAMES[p.prize]} con il ${p.number}</span><b>${who(st, p)}</b></li>`).join('')}</ol>`;
  },
};
