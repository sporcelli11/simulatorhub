// Tombola · interfaccia. Tabellone e premi sul tavolo comune (TV); cartelle sul telefono; chi tiene il banco estrae.
// Pelle «Sul tavolo» (09): il numero uscito su un disco d'oro, i premi a pillola; sul telefono il tabellone e i più
// vicini restano sulla TV, i numeri nel sacchetto vanno nella barra (conti).
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, rigaFine, contaParola, tuoTurno, scena, targhetta, persone, chiFa, voceChi, chi as chiDi } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { unaVolta, figuraFine } from '../../apps/hub/src/figurine.js';

const PRIZE_NAMES = { ambo: 'Ambo', terno: 'Terno', quaterna: 'Quaterna', cinquina: 'Cinquina', tombola: 'Tombola', tombolino: 'Tombolino' };
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
/** L’articolo davanti al numero: «il 5», «l’8», «l’11», «l’80». */
const ilNumero = (n) => `${n === 1 || n === 8 || n === 11 || (n >= 80 && n <= 89) ? 'l’' : 'il '}${n}`;
const seatsOf = (p) => [...new Set(p.winners.map((w) => w.seat))];
const who = (st, p) => [...new Set(p.winners.map((w) => w.seat))].map((s) => esc(nameOf(st, s))).join(', ');
/** Chi ha fatto il premio per il lettore di schermo: i computer con «(computer)» (backlog #13). */
const whoVoce = (st, p) => voceChi(st, [...new Set(p.winners.map((w) => w.seat))]);

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** I tuoi conti nella barra (09 §4): quanti numeri restano nel sacchetto («76 nel sacchetto»; senza l'icona del mazzo,
   *  che è delle carte). */
  conti(st){ return contaParola(st.view.left, 'nel sacchetto', `${st.view.left} ${st.view.left === 1 ? 'numero' : 'numeri'} nel sacchetto`); },

  table(st){
    const v = st.view, drawn = new Set(v.drawn);
    let cells = '';
    for (let n = 1; n <= 90; n++) cells += `<span class="tb-n ${drawn.has(n) ? 'uscito' : ''} ${v.last === n ? 'ultimo' : ''}">${n}</span>`;
    const prizes = ['ambo', 'terno', 'quaterna', 'cinquina', 'tombola', ...(st.table.options.tombolino ? ['tombolino'] : [])].map((p) => {
      const won = v.prizes.find((x) => x.prize === p);
      // ogni premio si annuncia una volta (13 §5): la tombola di livello 3, gli altri di livello 2; il premio che chiude
      // la partita lo dice già la fine (livello 4)
      const annuncio = won && st.table.phase !== 'fine' ? scena({ livello: p === 'tombola' ? 3 : 2, titolo: PRIZE_NAMES[p], figura: p === 'tombola' ? 'coppa' : 'palline',
        sotto: [...new Set(won.winners.map((w) => w.seat))].map((s) => nameOf(st, s)).join(', '), chiave: `tb-${p}-${won.number}` }) : '';
      // la stessa forma delle righe della fine (valutazione 43): il premio, il numero che l'ha fatto nel suo disco, chi
      // l'ha fatto con la pedina; il premio in palio con la sua targhetta
      return `<li class="${won ? 'fatto' : v.nextPrize === p ? 'prossimo' : ''}"${won ? ` aria-label="${PRIZE_NAMES[p]} con ${ilNumero(won.number)}: ${whoVoce(st, won)}"` : ''}>${annuncio}<span>${PRIZE_NAMES[p]}${won ? ` <span class="tb-con">${won.number}</span>` : ''}</span>${won ? `<span class="fine-chi">${persone(st, seatsOf(won))}</span>` : v.nextPrize === p ? targhetta('In palio', { tono: 'attenzione' }) : ''}</li>`;
    }).join('');
    // sul telefono, sotto il numero, solo il premio in palio: una targhetta piatta, senza anello (valutazione 15)
    const inPalio = v.nextPrize ? targhetta(`In palio: ${PRIZE_NAMES[v.nextPrize].toLowerCase()}`, { tono: 'attenzione', classe: 'tb-in-palio' }) : '';
    const close = st.table.members.filter((m) => m.seat != null).map((m) => ({ name: m.name, miss: v.missing[m.seat] })).sort((a, b) => a.miss - b.miss).slice(0, 5)
      .map((x) => `<li><span>${esc(x.name)}</span><b>${x.miss === 0 ? 'tombola' : x.miss}</b></li>`).join('');
    return `<div class="tb">
      <div class="tb-ultimo"><span class="tb-etichetta${v.last == null ? ' tb-inizio' : ''}">${v.last == null ? 'Si comincia' : `È uscito ${ilNumero(v.last).replace(/\d+$/, '').trim()}`}</span><span class="tb-numero">${v.last == null ? '·' : unaVolta(String(v.last), `tb-n-${v.last}`, { classe: 'au-palla' })}</span><span class="tb-restano">${v.left} nel sacchetto</span>${inPalio}</div>
      <div class="tb-tabellone" role="img" aria-label="Tabellone: ${v.drawn.length} numeri usciti">${cells}</div>
      <div class="tb-lato"><h3>Premi</h3><ul class="tb-premi">${prizes}</ul><h3>Mancano alla tombola</h3><ol class="tb-vicini">${close}</ol></div>
    </div>`;
  },

  hand(st){
    const v = st.view, drawn = new Set(v.drawn);
    const banco = st.me?.seat === v.banco;
    const cards = (v.cards || []).map((card, i) => {
      const hits = card.flat().filter((n) => n && drawn.has(n)).length;
      return `<div class="cartella" role="group" aria-label="Cartella ${i + 1}: ${hits} numeri su 15">${card.map((row) => row.map((n) => `<span class="${n ? (drawn.has(n) ? 'num segnato' : 'num') : 'libera'} ${n && v.last === n ? 'ora' : ''}">${n || ''}</span>`).join('')).join('')}</div>`;
    }).join('');
    const mine = v.prizes.filter((p) => p.winners.some((w) => w.seat === st.me?.seat)).map((p) => PRIZE_NAMES[p.prize]);
    const draw = banco && st.legal.length ? `<button class="btn" type="button" data-act="estrai" aria-label="Estrai un numero">${icona('gioca')}Estrai</button>` : '';
    // i numeri si segnano da soli (lo dicono le regole): il momento dice solo il numero uscito, o chi estrae
    const hint = v.last == null ? (draw ? tuoTurno() : chiFa(chiDi(st, v.banco), { testo: `Estrae ${esc(nameOf(st, v.banco))}` })) : `È uscito ${ilNumero(v.last)}`;
    // i premi che hai fatto: targhette con la spunta (una parola ciascuna)
    const fatti = mine.map((x) => targhetta(x, { ico: 'spunta', tono: 'ok' })).join('');
    return `${momento(`${hint}${mine.length ? ` <small>Hai fatto ${fatti}</small>` : ''}`, { turno: !!draw })}<div class="mano-scorre cartelle">${cards}</div>${azioni([draw])}`;
  },

  tap(){ return { sel: null }; },
  act(st, act){ return act === 'estrai' ? { type: 'estrai' } : null; },

  result(st){
    const prizes = st.status.result.prizes;
    const t = prizes.find((p) => p.prize === 'tombola');
    // il premio e il numero che l'ha fatto (a pillola), poi chi l'ha fatto
    // la coppa se qualcuno ha fatto tombola, le palline se il sacchetto è finito prima
    return `${figuraFine(t ? 'coppa' : 'palline')}<h2 class="fine-titolo">${t ? `Tombola di ${who(st, t)}` : 'Sacchetto finito'}</h2><ol class="fine-punti">${prizes.map((p) => `<li${rigaFine({ vince: p.prize === 'tombola', mio: st.me?.seat != null && p.winners.some((w) => w.seat === st.me.seat) })} aria-label="${PRIZE_NAMES[p.prize]} con ${ilNumero(p.number)}: ${whoVoce(st, p)}"><span>${PRIZE_NAMES[p.prize]} <span class="tb-con">${p.number}</span></span><span class="fine-chi">${persone(st, seatsOf(p))}</span></li>`).join('')}</ol>`;
  },
};
