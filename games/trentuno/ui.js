// Trentuno · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): mazzo e pozzo, i giocatori in griglia (fino a 8) con le
// vite, il mazziere, chi ha bussato; a fine mano le carte di tutti e il punteggio. Sul telefono il tuo posto non c'è
// (vite e mano nella barra, carte nella mano) e nemmeno mazzo e pozzo, che stanno accanto alle tue carte.
// hand(): le tue carte grandi, i punti seme per seme, il mazzo e il pozzo da toccare, «Bussa».
// Gesti (10 §4, chiavi di apps/hub/src/arrivi.js): pescare = tocco sul mazzo o sul pozzo (data-act), o trascinati sulle
// tue carte (data-drop="mano"); scartare = tocco sulla carta (data-play), o la carta trascinata sul pozzo
// (data-drop="pozzo"). data-act: mazzo · pozzo · bussa · basta · avanti.
// Regia (docs/gaming-hub/redesign/13-movimento-e-feedback.md §5): «Prende dal pozzo» con la carta al pozzo (livello 2;
// la carta presa dal pozzo l'hanno vista tutti); dopo «Busso!» la targhetta ferma «Ultimo giro» sotto mazzo e pozzo e
// «Deve giocare» su chi deve ancora giocare (view.coda); a fine mano le mani si girano posto per posto (giroMani,
// frames) e solo dopo arrivano anelli, vite perse e riepilogo; «Mazzo finito» al mazzo (livello 2, summary.motivo
// 'mazzo'); «Ultima vita» su chi ha una vita sola. Niente scena per chi pesca dal mazzo o scarta: il pozzo che cambia
// è già il segno.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, tuoTurno, prossimaMano, azioni, evento, rigaFine, conta, pedina, toccoCarta, cartaMano, mosseDi, perche, GUARDI, targhetta, valoreFine, chiRiga, manoN, segniPosto, conSegno, voceChi, chiFa, chi as chiDi, scena } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { MANO, MAZZO, POZZO } from '../../apps/hub/src/arrivi.js';
import { striscia } from '../../apps/hub/src/striscia.js';
import { figurinaUnaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';
import { fuoco, colonneFine } from '../../apps/hub/src/fuoco.js';
import { durata } from '../../apps/hub/src/motion.js';
import { IT_SUITS, IT_SUIT_NAMES } from '../../packages/engine/src/cards.js';

const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const names = (st, seats) => seats.map((s) => esc(nameOf(st, s))).join(', ');
const livesText = (n) => (n === 1 ? '1 vita' : `${n} vite`);
const legalOf = (st) => st.legal || [];
const mossa = (st, type, da) => legalOf(st).find((a) => a.type === type && (da == null || a.da === da)) || null;
const maiuscola = (s) => s[0].toUpperCase() + s.slice(1);
const perSemeOrdine = (cards) => cards.slice().sort((a, b) => IT_SUITS.indexOf(a[0]) - IT_SUITS.indexOf(b[0]) || Number(b.slice(1)) - Number(a.slice(1)));

/** Colonne della griglia dei giocatori: fino a quattro in una fila (in quattro prima stavano due per due, con le carte
 *  piccole come in otto), cinque e sei su due file da tre, sette e otto su due file da quattro. */
export const colsFor = (n) => (n <= 4 ? n : n <= 6 ? 3 : 4);

const vite = (lives, max, opts = {}) => (lives > 0 ? conta('vita', lives, `${livesText(lives)} su ${max}`, { ...opts, classe: 'tr-vite' }) : '');
const punti = (n, opts = {}) => conta('punti', n, `${n} punti`, { ...opts, classe: 'tr-punti', parola: '' });

/** Che cosa è appena successo, in poche parole. */
function lastText(st){
  const l = st.view.last;
  if (!l) return '';
  const who = esc(nameOf(st, l.seat));
  // a chi ha fatto la mossa si dà del tu («Peschi dal mazzo.», non «Tu pesca»)
  if (st.me?.seat === l.seat){
    if (l.type === 'pesca') return l.da === 'pozzo' ? 'Prendi dal pozzo.' : 'Peschi dal mazzo.';
    if (l.type === 'scarta') return 'Scarti.';
    if (l.type === 'bussa') return 'Bussi: ultimo giro.';
  }
  if (l.type === 'pesca') return l.da === 'pozzo' ? `${who} prende dal pozzo.` : `${who} pesca dal mazzo.`;
  if (l.type === 'scarta') return `${who} scarta.`;
  if (l.type === 'bussa') return `${who} bussa: ultimo giro.`;
  if (l.type === 'basta') return 'Il mazzo è finito: giù le carte.';
  return '';
}

function summaryText(st){
  const s = st.view.summary;
  if (!s) return '';
  let text;
  if (s.replay) text = 'Tutti pari all’ultima vita: si rigioca.';
  else if (s.motivo === 'trentuno') text = `Trentuno di ${names(st, s.chi)}!`;
  else text = `Il più basso: ${names(st, s.losers)}, ${s.low} punti.`;
  if (s.out.length) text += ` ${s.out.length === 1 ? 'Esce' : 'Escono'} ${names(st, s.out)}.`;
  if (s.winners?.length) text += ` Vince ${names(st, s.winners)}!`;
  return text;
}

/** Il passo del turno e, dopo la bussata, l'ultimo giro: «pesca · ultimo giro» (prima l'ultimo giro prendeva il posto
 *  del passo e non si sapeva più se pescare o scartare). */
const passo = (v) => `${v.phase}${v.knocker != null ? ' · ultimo giro' : ''}`;

function moment(st){
  const v = st.view;
  if (v.phase === 'pesca' || v.phase === 'scarta') return `${tocca(st, v.turn)} <small>${passo(v)}</small>`;
  // le carte si stanno girando (frames): il riepilogo arriva con l'ultima
  if (!v.summary) return v.phase === 'scoperta' ? 'Si girano le carte' : '';
  return v.summary.winners ? 'Fine della partita' : prossimaMano(st);
}

const VITE = { '-2': ['−2 vite', 'perde due vite'], '-1': ['−1 vita', 'perde una vita'] };
const viteDelta = (d) => targhetta(VITE[d][0], { ico: 'vita', tono: 'errore', voce: VITE[d][1], classe: 'tr-delta' });

/** Lo stato di un posto: una targhetta di una o due parole. */
function badge(st, seat){
  const v = st.view, p = v.players[seat], s = v.summary;
  const fuori = () => targhetta('Fuori');
  if (s){
    if (!p.in) return fuori();
    if (s.replay) return targhetta('Si rigioca', { tono: 'attenzione' });
    const d = s.delta[seat];
    if (s.out.includes(seat)) return `${d === -2 ? viteDelta(-2) : ''}${fuori()}`;
    if (VITE[d]) return viteDelta(d);
    if (s.chi.includes(seat)) return targhetta('Trentuno!', { tono: 'ok' });
    return (s.winners || []).includes(seat) ? targhetta('Vince', { tono: 'ok' }) : targhetta('Salvo', { ico: 'spunta', tono: 'ok' });
  }
  if (p.out) return fuori();
  if (v.knocker === seat) return targhetta('Ha bussato', { tono: 'attenzione' });
  if (inCoda(v, seat)) return targhetta('Deve giocare', { ico: 'clessidra', voce: 'deve ancora giocare l’ultimo giro' });
  return '';
}

/** Dopo la bussata: chi deve ancora giocare l'ultimo giro (view.coda; chi è di turno ha già l'anello). */
const inCoda = (v, seat) => v.phase !== 'scoperta' && v.phase !== 'over' && !!v.coda?.includes(seat);

/** «Ultima vita»: chi ha una vita sola, finché si gioca la mano (a fine mano parlano le vite perse). */
const ultimaVita = (v, p) => (!v.summary && v.phase !== 'scoperta' && p.in && p.lives === 1 ? targhetta('Ultima vita', { tono: 'errore', classe: 'tr-ultima-vita' }) : '');

/** «Prende dal pozzo» (livello 2, al pozzo): la carta presa dal pozzo l'hanno vista tutti (view.last.card). Non sul
 *  telefono di chi l'ha presa: la carta gli arriva nella mano. Pescare dal mazzo e scartare non hanno scena. */
function scenaPozzo(st){
  const v = st.view, l = v.last;
  if (!l || l.type !== 'pesca' || l.da !== 'pozzo' || !l.card || l.seat === st.me?.seat) return '';
  return scena({ livello: 2, titolo: 'Prende dal pozzo', sotto: nameOf(st, l.seat), carte: [l.card], chiave: `tr-pozzo-${v.hand}-${l.n}` });
}

/** «Mazzo finito» (livello 2, al mazzo): la mano finisce perché il mazzo è finito (summary.motivo 'mazzo'). Mentre le
 *  carte si girano il riepilogo non c'è ancora: lo dice l'ultima mossa, «basta» senza bussata (rules.js, settle). */
function scenaMazzo(st){
  const v = st.view, s = v.summary;
  const finito = s ? s.motivo === 'mazzo' : v.phase === 'scoperta' && v.last?.type === 'basta' && v.knocker == null;
  return finito ? scena({ livello: 2, titolo: 'Mazzo finito', chiave: `tr-mazzo-${v.hand}` }) : '';
}

/** Il tetto della girata a fine mano (13 §11, come il Cucù): anche in otto l'ultima mano ha finito di girarsi entro 2,8 s. */
export const GIRO_MAX = 2800;
/**
 * Le mani che si girano con questo aggiornamento (modello: giroCarte del Cucù): quelle che su questo schermo erano
 * coperte e ora si vedono, nella stessa mano; in una mano nuova già scoperta (un trentuno servito) tutte. Mai la tua sul
 * telefono (il tuo posto non è al tavolo). In ordine di gioco (view.order), una dopo l'altra, l'ultima finita entro
 * GIRO_MAX ms; le mani già in giro tengono il loro ritardo. d: quanto dura il giro di una mano (--dur-ampio; 0 con meno
 * movimento: niente giro). Niente regole: legge la vista.
 * → { gira: { mano, ritardi: { posto: ms } }, nuove: [posti in ordine], tot: ms fino all'ultima girata } oppure null
 */
export function giroMani(prev, next, d){
  const v = next?.view, pv = prev?.view;
  if (!(d > 0) || !v?.players || !pv || v.phase !== 'scoperta') return null;
  const stessa = pv.hand === v.hand, me = next.me?.seat;
  const ritardi = stessa && pv.gira?.mano === v.hand ? { ...pv.gira.ritardi } : {};
  const nuove = (v.order || []).filter((p) => p !== me && v.players[p]?.cards && ritardi[p] == null && (!stessa || !pv.players?.[p]?.cards));
  const ogni = nuove.length > 1 ? Math.min(d * 0.8, (GIRO_MAX - d) / (nuove.length - 1)) : 0;
  nuove.forEach((p, k) => { ritardi[p] = Math.round(k * ogni); });
  if (!Object.keys(ritardi).length) return null;
  return { gira: { mano: v.hand, ritardi }, nuove, tot: nuove.length ? Math.round((nuove.length - 1) * ogni + d) : 0 };
}
/** La mano che si gira sul posto: le facce e, dietro, i dorsi; .tr-gira-dentro fa mezzo giro (style.css) una volta,
 *  dopo il suo ritardo. data-gira: motion.js non fa volare le carte. data-k con la mano: nella mano dopo è nuovo. */
const giraMano = (cards, hand, seat, ritardo) => `<div class="tr-gira" data-gira data-k="tr-gira-${hand}-${seat}" style="--tr-ritardo: ${ritardo}ms"><div class="tr-gira-dentro"><div class="tr-gira-faccia">${perSemeOrdine(cards).map((c) => cardHTML(c)).join('')}</div><div class="tr-gira-dorso">${cards.map(() => backHTML()).join('')}</div></div></div>`;

/** Mazzo e pozzo al centro (TV): il mazzo con quante carte restano, la carta in cima al pozzo (la più grande del
 *  tavolo: è la sola carta che vedono tutti). Dopo la bussata, sotto, la targhetta ferma «Ultimo giro». */
function centro(st, aperte){
  const v = st.view;
  const mazzo = v.stockCount ? backHTML() : '<span class="tr-vuoto"></span>';
  const pozzo = v.pozzo ? cardHTML(v.pozzo) : '<span class="tr-vuoto"></span>';
  const ultimo = v.knocker != null && !aperte ? `<div class="tr-giro-ultimo" data-evita>${targhetta('Ultimo giro', { ico: 'busso', tono: 'attenzione' })}</div>` : '';
  return `<div class="tr-centro">
    <div class="tr-pila tr-mazzo"><div class="tr-pila-carta">${mazzo}</div><span class="tr-pila-nome">Mazzo</span>${conta('mazzo', v.stockCount, `${v.stockCount} carte nel mazzo`, { piccola: true })}${scenaMazzo(st)}</div>
    <div class="tr-pila tr-pozzo"><div class="tr-pila-carta">${pozzo}</div><span class="tr-pila-nome">Pozzo</span>${scenaPozzo(st)}</div>
  </div>${ultimo}`;
}

/** I punti seme per seme: il seme migliore è acceso. */
function puntiSemi(v){
  const p = v.punti || {}, semi = IT_SUITS.filter((s) => p[s]);
  const max = Math.max(0, ...semi.map((s) => p[s]));
  return `<div class="tr-semi" role="group" aria-label="I tuoi punti">${semi.map((s) => `<span class="tr-seme${p[s] === max ? ' tr-meglio' : ''}"><span class="tr-seme-nome">${maiuscola(IT_SUIT_NAMES[s])}</span> <b>${p[s]}</b></span>`).join('')}</div>`;
}

/** Le carte di cui si parla nei gesti: la carta della mano che si può scartare. */
const scarto = (st, card) => mosseDi(st, card).find((a) => a.type === 'scarta') || null;

function bersagli(st, carte){
  if (carte.length !== 1) return [];
  const k = String(carte[0]);
  if (k === MAZZO) return mossa(st, 'pesca', 'mazzo') ? [MANO] : [];
  if (k === POZZO) return mossa(st, 'pesca', 'pozzo') ? [MANO] : [];
  return scarto(st, k) ? [POZZO] : [];
}

export default {
  moment,

  /** A fine mano le mani si girano posto per posto (giroMani); il riepilogo, gli anelli e le vite perse arrivano dopo
   *  l'ultima. Mentre girano le vite sono quelle di prima della mano (summary.before). Con meno movimento il token vale
   *  0: niente giro, tutto subito. */
  frames(prev, next){
    const g = giroMani(prev, next, durata('--dur-3'));
    if (!g) return [{ state: next, ms: 0 }];
    const view = { ...next.view, gira: g.gira }, fine = { ...next, view };
    const prima = next.view.summary?.before;
    if (!g.nuove.length || !prima) return [{ state: fine, ms: 0 }];
    const players = view.players.map((p, i) => ({ ...p, lives: prima[i], out: !(prima[i] > 0), score: null }));
    const giro = { ...view, summary: null, final: false, players, lives: prima.slice() };
    return [{ state: { ...next, legal: [], view: giro }, ms: g.tot }, { state: fine, ms: 0 }];
  },

  conti(st){
    const v = st.view;
    return vite(v.players[st.me.seat].lives, v.maxLives) + conta('giro', v.hand, `Mano ${v.hand}`, { parola: 'mano', prima: true });
  },

  avanza(st){
    return [manoN(st.view.hand)];
  },

  /** L'arena (arene.js): l'osteria. Il fiasco trema quando qualcuno bussa; quando qualcuno fa trentuno salta il tappo. */
  arena(st){
    const v = st.view, s = v.summary;
    return arena('osteria', { mossa: v.knocker != null ? `${v.hand}` : null, grande: s && s.motivo === 'trentuno' ? s.hand : null });
  },

  table(st){
    const v = st.view, n = v.seats, me = st.me?.seat, s = v.summary;
    // le carte sono scoperte a fine mano e mentre si girano (frames: lì il riepilogo non c'è ancora)
    const aperte = !!s || v.phase === 'scoperta';
    const ritardi = v.gira?.mano === v.hand ? v.gira.ritardi : {};
    const seats = me == null ? Array.from({ length: n }, (_, seat) => seat) : Array.from({ length: n - 1 }, (_, k) => (me + 1 + k) % n);
    const cols = colsFor(seats.length), rows = Math.ceil(seats.length / cols);
    // tavolo comune: ogni posto è una targa (.t-posto); sul telefono le targhe stanno in una striscia in alto
    // (a fine mano, con le carte scoperte, le targhe sono più larghe: ne stanno tre)
    const fila = striscia(seats, me, n, { vista: aperte ? 3 : 6 });
    // vista dinamica (fuoco.js): con tanti posti, chi aspetta non disegna i tre dorsi (le carte sono sempre tre a
    // testa, non dicono niente); a fine mano le carte scoperte tornano per tutti
    const fu = fuoco(seats.length, { turno: v.turn, fase: aperte ? 'risultato' : 'gioco' });
    const tiles = seats.map((seat) => {
      const p = v.players[seat], t = fila.posto(seat);
      const carte = !p.in ? '' : p.cards ? (ritardi[seat] != null ? giraMano(p.cards, v.hand, seat, ritardi[seat]) : perSemeOrdine(p.cards).map((c) => cardHTML(c)).join('')) : Array.from({ length: p.count }, () => backHTML()).join('');
      const lost = s && s.delta[seat] < 0, won = s && ((s.winners || []).includes(seat) || s.chi.includes(seat));
      const cls = ['tr-posto', v.turn === seat ? 'turno' : '', p.out && !(s && p.in) ? 'tr-fuori' : '', lost ? 'tr-perde' : '', won ? 'tr-vince' : '',
        v.knocker === seat && !s ? 'tr-bussa' : '', inCoda(v, seat) ? 'tr-coda' : '', p.cards ? 'tr-scoperte' : ''].filter(Boolean).join(' ');
      return `<div class="${cls}${t.classe}${fu.posto(seat)}" style="${t.stile}"${fu.apri(seat)}>
        <div class="tr-dati">
          <span class="tr-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="tr-nome chi-nome">${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>
          ${vite(p.lives, v.maxLives, { piccola: true })}${ultimaVita(v, p)}
        </div>
        <div class="tr-carte tr-k${p.in ? (p.cards ? p.cards.length : p.count) : 0}${p.cards ? '' : ' fu-extra'}">${carte}</div>
        <span class="tr-stato">${p.score != null ? punti(p.score, { piccola: true }) : ''}${badge(st, seat)}${seat === v.dealer && !p.out ? targhetta('Mazziere', { ico: 'mazziere', tono: 'attenzione', classe: 'tr-mazziere' }) : ''}${lost ? figurinaUnaVolta('cuore', `tr-perde-${v.hand}-${seat}`, { classe: 'segno-figura' }) : ''}</span>${s && s.motivo === 'trentuno' && s.chi[0] === seat ? evento('Trentuno!', `tr-31-${v.hand}`, { livello: 3, figura: 'stelle' }) : ''}${v.knocker === seat && !aperte && v.last?.type === 'bussa' ? evento('Busso!', `tr-${v.hand}-${v.last.n}`, { figura: 'bussa' }) : ''}
      </div>`;
    }).join('');
    // l'ultima mossa con la pedina di chi l'ha fatta (17-interfaccia-da-gioco.md §8); «Mazzo finito» non è di nessuno
    const ul = v.last;
    // mentre le carte si girano la riga aspetta il riepilogo
    const info = s ? summaryText(st) : aperte ? '' : ul && ul.type !== 'basta' && lastText(st) ? chiFa(chiDi(st, ul.seat), { testo: lastText(st).replace(/\.$/, '') }) : lastText(st);
    return `<div class="tr tr-c${cols} tr-r${rows}${aperte ? ' tr-aperte' : ''}${fu.classe}">
      <div class="tr-testa">${centro(st, aperte)}<p class="tr-ultima">${info}</p></div>
      <div class="tr-giocatori${fila.classe}" style="${fila.stile}">${tiles}</div>
    </div>`;
  },

  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    const p = v.players[seat], s = v.summary, aperte = !!s || v.phase === 'scoperta';
    if (!p.in) return `${momento(s && !s.winners && !mossa(st, 'avanti') ? `Sei fuori <small>${prossimaMano(st)}</small>` : 'Sei fuori', { turno: !!mossa(st, 'avanti') })}${azioni(mossa(st, 'avanti') ? [`<button class="btn" type="button" data-act="avanti">${s?.winners ? 'Classifica' : 'Prossima mano'}</button>`] : [])}`;
    const mio = v.turn === seat, mano = v.mano || [];
    const pescaMazzo = mossa(st, 'pesca', 'mazzo'), pescaPozzo = mossa(st, 'pesca', 'pozzo');
    // le carte: nel tuo turno di scarto si toccano (o si portano sul pozzo); quella appena presa dal pozzo è ferma
    const cardOf = (c) => {
      if (!(mio && v.phase === 'scarta')) return cardHTML(c);
      const k = cartaMano(st, c, sel);
      return cardHTML(c, { tag: 'button', extra: `${k.extra}${c === v.pescata ? ' tr-pescata' : ''}`, attrs: `${k.attrs} aria-pressed="${sel === c}"` });
    };
    const carte = `<div class="tr-mie tr-n${mano.length}${aperte ? ' tr-fine' : ''}"${pescaMazzo || pescaPozzo ? ` data-drop="${MANO}"` : ''}>${mano.map(cardOf).join('')}</div>`;
    // mazzo e pozzo accanto alle carte: si toccano per pescare; il pozzo riceve lo scarto
    const mazzo = pescaMazzo ? `<button class="tr-pesca" type="button" data-trascina="${MAZZO}" data-act="mazzo" aria-label="Pesca dal mazzo">${backHTML()}</button>`
      : `<span class="tr-pesca">${v.stockCount ? backHTML() : '<span class="tr-vuoto"></span>'}</span>`;
    const faccia = v.pozzo ? cardHTML(v.pozzo, { tag: 'span' }).replace(' data-card=', ' data-faccia=') : '<span class="tr-vuoto"></span>';
    const pozzo = pescaPozzo ? `<button class="tr-pesca" type="button" data-trascina="${POZZO}" data-act="pozzo" aria-label="Prendi dal pozzo">${faccia}</button>`
      : `<span class="tr-pesca"${mio && v.phase === 'scarta' ? ` data-drop="${POZZO}"` : ''}>${faccia}</span>`;
    const pile = `<div class="tr-pile">${aperte ? '' : `${mazzo}${pozzo}`}${puntiSemi(v)}${mossa(st, 'bussa') ? '<button class="btn chiaro tr-bussa-btn" type="button" data-act="bussa">Bussa</button>' : ''}</div>`;
    let hint = '', go = false;
    const btns = [];
    if (s){
      const d = s.delta[seat];
      if (s.replay) hint = 'Si rigioca la mano';
      else if (s.winners?.includes(seat)) hint = 'Hai vinto!';
      else if (s.out.includes(seat)) hint = 'Sei fuori';
      else if (d < 0) hint = `Perdi${conta('vita', -d, d === -2 ? 'Perdi due vite' : 'Perdi una vita', { tono: 'meno', classe: 'conta-momento' })}`;
      else hint = s.chi.includes(seat) ? 'Trentuno!' : `<span class="chi-fa">${icona('spunta')}<span class="chi-fa-testo">Sei salvo</span></span>`;
      if (mossa(st, 'avanti')){ go = true; btns.push(`<button class="btn" type="button" data-act="avanti">${s.winners ? 'Classifica' : 'Prossima mano'}</button>`); }
      else if (!s.winners) hint += ` <small>${prossimaMano(st)}</small>`;
    } else if (aperte) hint = 'Si girano le carte';   // le carte si stanno girando (frames): il riepilogo arriva dopo
    else if (!mio) hint = `${tocca(st, v.turn)}${v.knocker != null ? ' <small>ultimo giro</small>' : ''}`;
    else if (v.phase === 'pesca'){
      go = true;
      hint = `${tuoTurno()} <small>${passo(v)}</small>`;
      if (mossa(st, 'basta')) btns.push(`<button class="btn chiaro" type="button" data-act="basta">Carte in tavola</button>`);
    } else {
      go = true;
      // la carta ferma alzata: il momento dice perché (view.vincolo)
      hint = sel && mano.includes(sel) && !scarto(st, sel) ? perche(st) : sel && scarto(st, sel) ? 'Tocca ancora per scartarla' : `${tuoTurno()} <small>${passo(v)}</small>`;
    }
    return `${momento(hint, { turno: go })}<div class="mano-scorre tr-zona${aperte ? ' tr-zona-fine' : ''}">${carte}${pile}</div>${azioni(btns)}`;
  },

  keep(st, sel){ return typeof sel === 'string' && (st.view?.mano || []).includes(sel) && st.view.phase === 'scarta' && st.view.turn === st.me?.seat ? sel : null; },

  tap(st, card, sel){
    return toccoCarta(st, card, sel, { mano: st.view?.mano || [] });
  },

  bersagli,

  lascia(st, carte, chiave){
    if (!bersagli(st, carte).includes(String(chiave))) return null;
    const k = String(carte[0]);
    const action = k === MAZZO ? mossa(st, 'pesca', 'mazzo') : k === POZZO ? mossa(st, 'pesca', 'pozzo') : scarto(st, k);
    return action ? { action, sel: null } : null;
  },

  act(st, name){
    const type = String(name);
    if (type === 'mazzo' || type === 'pozzo') return mossa(st, 'pesca', type);
    return ['bussa', 'basta', 'avanti'].includes(type) ? mossa(st, type) : null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat, v = st.view, s = v.summary;
    const title = me != null && r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nameOf(st, r.winners[0]))}`;
    const ultimi = s ? (v.order || []).filter((p) => s.hands[p]?.length) : [];
    const last = ultimi.length ? `<div class="tr-fine-nota tr-ultima-mano"><span class="tr-ultima-titolo">Ultima mano</span>${ultimi.map((p) => `<span class="tr-chi-carte"><span>${esc(nameOf(st, p))}</span><span class="tr-fine-carte" aria-hidden="true">${perSemeOrdine(s.hands[p]).map((c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=')).join('')}</span><b>${s.scores[p]}</b></span>`).join('')}</div>` : '';
    const fine = (p) => (r.lives[p] > 0 ? livesText(r.lives[p]) : 'fuori');
    const valore = (p) => (r.lives[p] > 0 ? valoreFine(r.lives[p], { ico: 'vita' }) : targhetta('Fuori'));
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><p class="tr-fine-nota">${conta('giro', r.hands, `Dopo ${r.hands === 1 ? 'una mano' : `${r.hands} mani`}`)}</p>
      <ol class="fine-punti${colonneFine(r.ranking.length)}">${r.ranking.map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === me })} aria-label="${voceChi(st, [p])}: ${fine(p)}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valore(p)}</li>`).join('')}</ol>${last}`;
  },
};
