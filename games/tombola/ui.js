// Tombola · interfaccia. Tabellone e premi sul tavolo comune (TV); cartelle sul telefono; chi tiene il banco estrae.
// Pelle «Sul tavolo» (09): il numero uscito su un disco d'oro, i premi a pillola; sul telefono il tabellone e i più
// vicini restano sulla TV, i numeri nel sacchetto vanno nella barra (conti).
// Regia della TV (13 §5): in basso il momento («Estrae Anna», «Si gioca per il terno», «Manca un numero a Bruno»,
// da view.vicini); sotto il disco i 4 numeri usciti prima; il premio si annuncia accanto al numero che l'ha fatto,
// finché quel numero è l'ultimo uscito; nei più vicini alla tombola chi è a un numero ha «Manca 1»; nella barra
// «12 di 90». Niente scena a ogni numero, niente cartelle sulla TV.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, rigaFine, contaParola, conta, tuoTurno, scena, targhetta, persone, chiFa, voceChi, aNome, chi as chiDi, pedina } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { unaVolta, figuraFine } from '../../apps/hub/src/figurine.js';
import { ricordo } from '../../apps/hub/src/store.js';
import { CASA_MAX } from './rules.js';
import { figuraDi, inLettere, EFFETTI } from './smorfie.js';
import { figuraSVG } from './figure-smorfia.js';
import { arena } from '../../apps/hub/src/arene.js';

const PRIZE_NAMES = { ambo: 'Ambo', terno: 'Terno', quaterna: 'Quaterna', cinquina: 'Cinquina', tombola: 'Tombola', tombolino: 'Tombolino' };
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
/** L’articolo davanti al numero: «il 5», «l’8», «l’11», «l’80». */
const ilNumero = (n) => `${n === 1 || n === 8 || n === 11 || (n >= 80 && n <= 89) ? 'l’' : 'il '}${n}`;
const seatsOf = (p) => [...new Set(p.winners.map((w) => w.seat))];
const who = (st, p) => [...new Set(p.winners.map((w) => w.seat))].map((s) => esc(nameOf(st, s))).join(', ');
/** Chi ha fatto il premio per il lettore di schermo: i computer con «(computer)» (backlog #13). */
const whoVoce = (st, p) => voceChi(st, [...new Set(p.winners.map((w) => w.seat))]);
/** Il premio con l'articolo: «l’ambo», «il terno», «la quaterna». */
const ARTICOLO = { ambo: 'l’ambo', terno: 'il terno', quaterna: 'la quaterna', cinquina: 'la cinquina', tombola: 'la tombola', tombolino: 'il tombolino' };
/** I nomi di un elenco, al più 3, poi quanti altri: «Bruno», «Bruno e Carla», «Bruno, Carla, Dario e altri 2»
 *  («Carla ed Elena»: la d eufonica davanti alla stessa vocale). */
function nomiCorti(nomi){
  const e = (nome) => (/^[eèé]/i.test(nome) ? 'ed' : 'e');
  if (nomi.length <= 3) return nomi.length > 1 ? `${nomi.slice(0, -1).join(', ')} ${e(nomi.at(-1))} ${nomi.at(-1)}` : nomi[0] || '';
  const altri = nomi.length - 3;
  return `${nomi.slice(0, 3).join(', ')} e ${altri === 1 ? 'un altro' : `altri ${altri}`}`;
}
/** I 4 numeri usciti prima di quello nel disco, dal più recente (solo sulla TV: chi si è distratto vede che cosa è
 *  uscito prima). Prima del secondo numero non c'è. */
function prima(v){
  const nums = v.drawn.slice(-5, -1).reverse();
  if (!nums.length) return '';
  // gli spazi fra i pezzi non contano nella fila (flex), ma tengono separati i numeri se il foglio non c'è
  return `<span class="tb-prima" role="img" aria-label="Prima: ${nums.join(', ')}"><span class="tb-prima-parola" aria-hidden="true">Prima</span> ${nums.map((n) => `<span class="tb-prima-n" aria-hidden="true">${n}</span>`).join(' ')}</span>`;
}

/** La figura della Smorfia del numero uscito (opzione `smorfia`), o null: solo il numero, o un numero che la Smorfia di
 *  famiglia lascia senza nome. Le partite salvate prima dell'opzione non l'hanno: valgono come «Smorfia napoletana». */
const figuraUscita = (st) => {
  const n = st.view.last;
  if (n == null) return null;
  // la Smorfia di casa (scritta al tavolo) vale al posto di quella scelta
  const casa = st.view.casa?.[n];
  return casa ? { dial: casa, it: 'Smorfia di casa', fig: '' } : figuraDi(st.table.options?.smorfia ?? 'napoletana', n);
};

// ---- Smorfia di casa: i nomi di famiglia per qualche numero, scritti dal telefono e ricordati sul telefono ----
const CHIAVE_CASA = 'desco.smorfia';
/** I nomi di casa salvati su questo telefono l'ultima volta: { numero: nome }. */
function ricordati(){
  const x = ricordo.json(CHIAVE_CASA, {});
  return x && typeof x === 'object' && !Array.isArray(x) ? x : {};
}
function ricorda(voci){
  const x = ricordati();
  for (const v of voci){ const m = /^(\d{1,2})\s*(.*)$/.exec(v); if (!m) continue; if (m[2].trim()) x[m[1]] = m[2].trim(); else delete x[m[1]]; }
  ricordo.set(CHIAVE_CASA, JSON.stringify(x));
}
/** Il riquadro «Smorfia di casa» sul telefono: i nomi già scritti, un numero e un nome da aggiungere. */
function smorfiaCasa(st){
  const v = st.view;
  if (v.phase !== 'play') return '';
  const casa = Object.entries(v.casa || {}).sort((a, b) => a[0] - b[0]);
  const vecchi = Object.entries(ricordati()).filter(([n, nome]) => v.casa?.[n] !== nome);
  const elenco = casa.length ? `<ul class="tb-casa-elenco">${casa.map(([n, nome]) => `<li><b>${n}</b> ${esc(nome)} <button class="tb-casa-via" type="button" data-act="casa-via:${n}" aria-label="Togli il nome del ${n}">×</button></li>`).join('')}</ul>` : '<p class="tb-casa-nota">Ogni famiglia ha i suoi numeri. Scrivi il nome che date voi a un numero: quando esce, lo leggono tutti.</p>';
  return `<details class="tb-casa"><summary>Smorfia di casa${casa.length ? ` <small>${casa.length}</small>` : ''}</summary>${elenco}
    <div class="tb-casa-riga"><input id="tb-casa-n" type="number" inputmode="numeric" min="1" max="90" placeholder="22" aria-label="Numero">
    <input id="tb-casa-nome" type="text" maxlength="${CASA_MAX}" autocomplete="off" placeholder="Zio Peppe" aria-label="Nome del numero">
    <button class="btn chiaro" type="button" data-act="casa-scrivi">Scrivi</button></div>
    ${vecchi.length ? `<button class="btn chiaro" type="button" data-act="casa-ricorda">Rimetti i nomi dell’altra volta (${vecchi.length})</button>` : ''}</details>`;
}
/** La frase che legge chi estrae: «Novanta: ’a paura!»; senza figura, solo il numero. */
const chiamata = (n, fig) => (fig ? `${inLettere(n)}: ${fig.dial.replace(/^(’?)([AEIOU]) /, (m, ap, a) => `${ap}${a.toLowerCase()} `)}!` : `${inLettere(n)}!`);
/** La carta della figura sotto il numero (TV e telefoni): il disegno, il nome nel dialetto e in italiano. Entra una volta;
 *  la paura fa tremare la carta, Natale fa nevicare (EFFETTI). */
function cartaFigura(st, fig){
  const n = st.view.last, eff = EFFETTI[n];
  const disegno = figuraSVG(fig.fig);
  const it = fig.it.toLowerCase() === fig.dial.replace(/^[’']/, '').toLowerCase() ? '' : `<span class="tb-fig-it">${esc(fig.it)}</span>`;
  const neve = eff === 'neve' ? `<span class="tb-neve" aria-hidden="true">${'<i></i>'.repeat(12)}</span>` : '';
  const carta = `<span class="tb-figura${disegno ? '' : ' senza-disegno'}${eff ? ` eff-${eff}` : ''}" role="img" aria-label="${n}: ${esc(fig.dial)}, ${esc(fig.it)}">${neve}${disegno}<b class="tb-fig-nome" aria-hidden="true">${esc(fig.dial)}</b>${it ? it.replace('<span', '<span aria-hidden="true"') : ''}</span>`;
  return unaVolta(carta, `tb-fig-${n}`, { classe: 'au-carta' });
}

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** Il momento della TV: prima del primo numero chi estrae («Estrae Anna», il banco); poi il premio in palio («Si gioca
   *  per il terno») oppure, se qualcuno è a un numero dal premio (view.vicini), chi è («Manca un numero a Bruno e Carla»,
   *  al più 3 nomi) e per quale premio. */
  moment(st){
    const v = st.view;
    if (v.phase !== 'play' || !v.nextPrize) return '';
    if (v.last == null) return chiFa(chiDi(st, v.banco), { testo: `Estrae ${esc(nameOf(st, v.banco))}` });
    const vicini = (v.vicini || []).map((s) => nameOf(st, s));
    if (!vicini.length) return `Si gioca per ${ARTICOLO[v.nextPrize]}`;
    const nomi = nomiCorti(vicini);
    return `Manca un numero ${esc(aNome(nomi))} <small>per ${ARTICOLO[v.nextPrize]}</small>`;
  },

  /** A che punto è la partita, nella barra della TV: quanti numeri sono usciti («12 di 90»). */
  avanza(st){
    const n = st.view.drawn.length;
    return n ? [conta('giro', n, `${n} ${n === 1 ? 'numero uscito' : 'numeri usciti'} su 90`, { parola: 'di 90' })] : [];
  },

  /** I tuoi conti nella barra (09 §4): quanti numeri restano nel sacchetto («76 nel sacchetto»; senza l'icona del mazzo,
   *  che è delle carte). */
  conti(st){ return contaParola(st.view.left, 'nel sacchetto', `${st.view.left} ${st.view.left === 1 ? 'numero' : 'numeri'} nel sacchetto`); },

  /** L'arena (arene.js): il salotto della tombolata. Il panariello si scuote a ogni numero; alla tombola si apre il sipario. */
  arena(st){
    const v = st.view, t = v.prizes.find((x) => x.prize === 'tombola');
    return arena('salotto', { mossa: v.last, grande: t ? t.number : null });
  },

  table(st){
    const v = st.view, drawn = new Set(v.drawn);
    let cells = '';
    for (let n = 1; n <= 90; n++) cells += `<span class="tb-n ${drawn.has(n) ? 'uscito' : ''} ${v.last === n ? 'ultimo' : ''}">${n}</span>`;
    const prizes = ['ambo', 'terno', 'quaterna', 'cinquina', 'tombola', ...(st.table.options.tombolino ? ['tombolino'] : [])].map((p) => {
      const won = v.prizes.find((x) => x.prize === p);
      // la stessa forma delle righe della fine (valutazione 43): il premio, il numero che l'ha fatto nel suo disco, chi
      // l'ha fatto con la pedina; il premio in palio con la sua targhetta
      return `<li class="${won ? 'fatto' : v.nextPrize === p ? 'prossimo' : ''}"${won ? ` aria-label="${PRIZE_NAMES[p]} con ${ilNumero(won.number)}: ${whoVoce(st, won)}"` : ''}><span>${PRIZE_NAMES[p]}${won ? ` <span class="tb-con">${won.number}</span>` : ''}</span>${won ? `<span class="fine-chi">${persone(st, seatsOf(won))}</span>` : v.nextPrize === p ? targhetta('In palio', { tono: 'attenzione' }) : ''}</li>`;
    }).join('');
    // il premio fatto con l'ultimo numero si annuncia una volta (13 §5) accanto al disco del numero, non sopra l'elenco
    // dei premi: la tombola di livello 3, gli altri di livello 2. Il segno c'è solo finché quel numero è l'ultimo uscito;
    // il premio che chiude la partita lo dice già la fine (livello 4)
    // con lo stesso numero si possono fare due premi (cinquina e tombola, variante «No»): si annuncia il più alto
    const ora = v.last != null && st.table.phase !== 'fine' ? v.prizes.filter((x) => x.number === v.last).at(-1) : null;
    const annuncio = ora ? scena({ livello: ora.prize === 'tombola' ? 3 : 2, titolo: PRIZE_NAMES[ora.prize], figura: ora.prize === 'tombola' ? 'coppa' : 'palline',
      sotto: seatsOf(ora).map((s) => nameOf(st, s)).join(', '), chiave: `tb-${ora.prize}-${ora.number}` }) : '';
    // sul telefono, sotto il numero, solo il premio in palio: una targhetta piatta, senza anello (valutazione 15)
    const inPalio = v.nextPrize ? targhetta(`In palio: ${PRIZE_NAMES[v.nextPrize].toLowerCase()}`, { tono: 'attenzione', classe: 'tb-in-palio' }) : '';
    // i più vicini alla tombola; chi è a un numero ha la riga accesa e «Manca 1», che salta una volta quando ci arriva
    const close = st.table.members.filter((m) => m.seat != null).map((m) => ({ seat: m.seat, name: m.name, miss: v.missing[m.seat] })).sort((a, b) => a.miss - b.miss).slice(0, 5)
      .map((x) => (x.miss === 1
        ? `<li class="tb-manca-uno"><span class="tb-chi">${pedina(st, x.seat)}<span class="tb-nome">${esc(x.name)}</span></span>${unaVolta(targhetta('Manca 1', { tono: 'attenzione', voce: 'manca un numero alla tombola' }), `tb-manca1-${x.seat}`, { classe: 'au-salta' })}</li>`
        : `<li><span class="tb-chi">${pedina(st, x.seat)}<span class="tb-nome">${esc(x.name)}</span></span><b>${x.miss === 0 ? 'tombola' : x.miss}</b></li>`)).join('');
    const fig = figuraUscita(st);
    return `<div class="tb${fig ? ' con-figura' : ''}">
      <div class="tb-ultimo" data-evita><span class="tb-etichetta${v.last == null ? ' tb-inizio' : ''}">${v.last == null ? 'Si comincia' : `È uscito ${ilNumero(v.last).replace(/\d+$/, '').trim()}`}</span><span class="tb-numero">${v.last == null ? '·' : unaVolta(String(v.last), `tb-n-${v.last}`, { classe: 'au-palla' })}</span>${fig ? cartaFigura(st, fig) : ''}${st.me ? '' : prima(v)}<span class="tb-restano">${v.left} nel sacchetto</span>${fig ? '<span class="tb-a-capo" aria-hidden="true"></span>' : ''}${inPalio}${annuncio}</div>
      <div class="tb-tabellone" data-evita role="img" aria-label="Tabellone: ${v.drawn.length} numeri usciti">${cells}</div>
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
    // chi estrae è il tombolaro: il telefono gli dà la frase da leggere ad alta voce («Novanta: ’a paura!»)
    const fig = figuraUscita(st);
    const leggi = banco && v.last != null && fig ? `<p class="tb-leggi"><span>Leggi agli altri</span> «${esc(chiamata(v.last, fig))}»</p>` : '';
    const hint = v.last == null ? (draw ? tuoTurno() : chiFa(chiDi(st, v.banco), { testo: `Estrae ${esc(nameOf(st, v.banco))}` })) : `È uscito ${ilNumero(v.last)}`;
    // i premi che hai fatto: targhette con la spunta (una parola ciascuna)
    const fatti = mine.map((x) => targhetta(x, { ico: 'spunta', tono: 'ok' })).join('');
    return `${momento(`${hint}${mine.length ? ` <small>Hai fatto ${fatti}</small>` : ''}`, { turno: !!draw })}${leggi}<div class="mano-scorre cartelle">${cards}${smorfiaCasa(st)}</div>${azioni([draw])}`;
  },

  tap(){ return { sel: null }; },
  act(st, act, sel, radice){
    if (act === 'estrai') return { type: 'estrai' };
    const casa = (nomi) => { ricorda(nomi); return { type: 'casa', nomi }; };
    if (act === 'casa-scrivi'){
      const n = Number(radice?.querySelector?.('#tb-casa-n')?.value), el = radice?.querySelector?.('#tb-casa-nome'), nome = (el?.value || '').trim();
      if (!(n >= 1 && n <= 90) || !nome) return null;
      el.value = ''; radice.querySelector('#tb-casa-n').value = '';
      return casa([`${n} ${nome}`]);
    }
    if (String(act).startsWith('casa-via:')) return casa([String(act).slice(9)]);
    if (act === 'casa-ricorda'){
      const voci = Object.entries(ricordati()).filter(([n, nome]) => st.view.casa?.[n] !== nome).slice(0, 90).map(([n, nome]) => `${n} ${nome}`.slice(0, 40));
      return voci.length ? { type: 'casa', nomi: voci } : null;
    }
    return null;
  },

  result(st){
    const prizes = st.status.result.prizes;
    const t = prizes.find((p) => p.prize === 'tombola');
    // il premio e il numero che l'ha fatto (a pillola), poi chi l'ha fatto
    // la coppa se qualcuno ha fatto tombola, le palline se il sacchetto è finito prima
    return `${figuraFine(t ? 'coppa' : 'palline')}<h2 class="fine-titolo">${t ? `Tombola di ${who(st, t)}` : 'Sacchetto finito'}</h2><ol class="fine-punti">${prizes.map((p) => `<li${rigaFine({ vince: p.prize === 'tombola', mio: st.me?.seat != null && p.winners.some((w) => w.seat === st.me.seat) })} aria-label="${PRIZE_NAMES[p.prize]} con ${ilNumero(p.number)}: ${whoVoce(st, p)}"><span>${PRIZE_NAMES[p.prize]} <span class="tb-con">${p.number}</span></span><span class="fine-chi">${persone(st, seatsOf(p))}</span></li>`).join('')}</ol>`;
  },
};
