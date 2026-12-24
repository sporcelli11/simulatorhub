// Trentuno · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune, sulla TV e sul telefono: mazzo e pozzo grandi, i giocatori (fino a 8) con le vite, chi ha
// bussato. Sul telefono mazzo e pozzo si toccano lì, sul panno; il tuo posto non c'è (vite e mano nella barra).
// hand(): le tue carte, il punteggio grande, la tavola su cui si bussa; per chi è fuori, il numero per rientrare.
// Gesti (10 §4, chiavi di apps/hub/src/arrivi.js): pescare = tocco sul mazzo o sul pozzo (data-act), o trascinati sulle
// tue carte (data-drop="mano"); scartare = tocco sulla carta (data-play), o la carta trascinata sul pozzo
// (data-drop="pozzo"); bussare = due colpi sulla tavola (COLPO_MS). data-act: mazzo · pozzo · bussa · basta · avanti ·
// numero:N · scelgo. Scelta (sel): una carta, { colpo: quando } dopo il primo colpo, { numero: N } per chi è fuori.
// Regia (13-movimento-e-feedback.md §5; docs/gaming-hub/rinnovo/giochi/trentuno.md):
// - la bussata ferma la stanza (rules.pausa): il pugno batte al centro, «Bussa Anna». Poi, per tutto l'ultimo giro,
//   davanti a chi deve ancora giocare c'è una candela accesa: ha giocato, si spegne. Si conta da lontano, senza parole;
// - la scoperta (giroMani, frames): le mani si girano una alla volta, chi ha bussato per ultimo. Un cuore incrinato sta
//   sul più basso finora e salta su chi scende sotto; dopo l'ultima mano si rompe dove si è fermato;
// - il perché, in poche parole e una volta sola (esito): «Pari: perde chi ha bussato»;
// - «Prende dal pozzo» con la carta al pozzo (la carta l'hanno vista tutti), «Mazzo finito» al mazzo, livello 2.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, tuoTurno, azioni, evento, rigaFine, conta, pedina, toccoCarta, cartaMano, mosseDi, perche, GUARDI, targhetta, valoreFine, chiRiga, manoN, segniPosto, conSegno, voceChi, chiFa, chi as chiDi, scena } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { MANO, MAZZO, POZZO } from '../../apps/hub/src/arrivi.js';
import { striscia } from '../../apps/hub/src/striscia.js';
import { figurina, figurinaUnaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';
import { fuoco, colonneFine } from '../../apps/hub/src/fuoco.js';
import { durata } from '../../apps/hub/src/motion.js';
import { IT_SUITS, IT_SUIT_NAMES } from '../../packages/engine/src/cards.js';
import { punteggio, ordineScoperta, tempiScoperta, BUSSATA_MS, RIENTRO } from './rules.js';

const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const names = (st, seats) => { const l = seats.map((s) => esc(nameOf(st, s))); return l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`; };
const livesText = (n) => (n === 1 ? '1 vita' : `${n} vite`);
const legalOf = (st) => st.legal || [];
// «daSe» è la mossa del tavolo (rules.automatica): non è mai un pulsante
const mossa = (st, type, da) => legalOf(st).find((a) => a.type === type && !a.daSe && (da == null || a.da === da)) || null;
const perSemeOrdine = (cards) => cards.slice().sort((a, b) => IT_SUITS.indexOf(a[0]) - IT_SUITS.indexOf(b[0]) || Number(b.slice(1)) - Number(a.slice(1)));
/** Una carta scoperta di un altro: data-faccia e non data-card, così nella mano dopo motion.js non la fa volare via. */
const facciaDi = (c) => cardHTML(c, { tag: 'span' }).replace(' data-card=', ' data-faccia=');

/** Entro quanto deve arrivare il secondo colpo (ms). Un colpo solo non fa niente: nessuno bussa per sbaglio. */
export const COLPO_MS = 2000;

/** Colonne della griglia dei giocatori: fino a quattro in una fila (in quattro prima stavano due per due, con le carte
 *  piccole come in otto), cinque e sei su due file da tre, sette e otto su due file da quattro. */
export const colsFor = (n) => (n <= 4 ? n : n <= 6 ? 3 : 4);

const vite = (lives, max, opts = {}) => (lives > 0 ? conta('vita', lives, `${livesText(lives)} su ${max}`, { ...opts, classe: 'tr-vite' }) : '');

// ---------- disegni del gioco (originali): la candela, le nocche, il cuore incrinato ----------
const CANDELA = `<svg viewBox="0 0 32 64" aria-hidden="true" focusable="false"><path d="M16 27V20" stroke="#2A1A10" stroke-width="2" stroke-linecap="round"/><path d="M9 28Q16 24 23 28V56H9Z" fill="#FFF1D6"/><path d="M9 28Q16 24 23 28L23 33Q20 32 19.5 37Q19 41 17.5 37Q17 32 13 33Q11 33 9 36Z" fill="#E9CFA0"/><ellipse cx="16" cy="57" rx="13" ry="4.5" fill="#A8700E"/><ellipse cx="16" cy="55.5" rx="13" ry="4" fill="#F2B33D"/><path d="M9 55Q16 58 23 55V50H9Z" fill="#FFF1D6"/><g class="tr-fumo"><path d="M16 19Q12 14 16 10T15 2" stroke="#D9D2C5" stroke-width="2.2" fill="none" stroke-linecap="round"/></g><g class="tr-fiamma"><circle cx="16" cy="13" r="12" fill="#FFD27A" opacity=".32"/><path d="M16 1C21 8 23 11 23 15A7 7 0 0 1 9 15C9 11 11 8 16 1Z" fill="#F58A2C"/><path d="M16 8C18.5 12 19.5 13.5 19.5 16A3.5 3.5 0 0 1 12.5 16C12.5 13.5 13.5 12 16 8Z" fill="#FFF3C4"/></g></svg>`;
/** Le nocche: il segno di chi ha bussato e della tavola. */
const PUGNO = '<svg class="tr-nocche" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M7 11Q7 7 10 7Q12.5 7 13 9Q13.5 6 16 6Q18.5 6 19 8.5Q20 7 22 7Q24.5 7 25 10Q28 10 28 14V19Q28 26 20 26H14Q6 26 6 18Z" fill="currentColor"/><path d="M13 9V15M19 8.5V15M25 10V15M7 17H15Q17 17 17 19.5Q17 22 14 22H11" fill="none" stroke="var(--tr-riga, #F2B33D)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CUORE = '<svg viewBox="0 0 64 60" aria-hidden="true" focusable="false"><path d="M32 56L11 34C2 25 8 10 21 10C27 10 30 14 32 18C34 14 37 10 43 10C56 10 62 25 53 34Z" fill="#E4574B" stroke="#1D1D1B" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 18L28 29L35 36L30 47" fill="none" stroke="#1D1D1B" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/></svg>';

/** Dopo la bussata, la candela davanti a un posto: 'accesa' chi è di turno o deve ancora giocare (view.coda), 'spenta'
 *  chi ha già giocato; '' chi ha bussato, chi è fuori, e quando le carte si scoprono. */
export function candela(v, seat){
  if (v.knocker == null || v.knocker === seat || !v.players[seat].in || (v.phase !== 'pesca' && v.phase !== 'scarta')) return '';
  return v.turn === seat || v.coda?.includes(seat) ? 'accesa' : 'spenta';
}
const candelaHTML = (come) => (come ? `<span class="tr-candela tr-${come}" role="img" aria-label="${come === 'accesa' ? 'Deve ancora giocare' : 'Ha già giocato'}">${CANDELA}</span>` : '');

/** Che cosa è appena successo, in poche parole. */
function lastText(st){
  const l = st.view.last, v = st.view;
  if (!l) return '';
  const who = esc(nameOf(st, l.seat)), tu = st.me?.seat === l.seat;
  // a chi ha fatto la mossa si dà del tu («Peschi dal mazzo», non «Tu pesca»)
  if (l.type === 'pesca') return l.da === 'pozzo' ? (tu ? 'Prendi dal pozzo' : `${who} prende dal pozzo`) : tu ? 'Peschi dal mazzo' : `${who} pesca dal mazzo`;
  if (l.type === 'scarta') return tu ? 'Scarti' : `${who} scarta`;
  if (l.type === 'bussa') return tu ? 'Bussi: ultimo giro' : `${who} bussa: ultimo giro`;
  if (l.type === 'basta') return v.knocker != null ? (tu ? 'Passi' : `${who} passa`) : 'Il mazzo è finito: giù le carte';
  return '';
}

/** Com'è finita la mano: { chi: la frase grande, perche: il motivo quando non è ovvio, poi: chi esce, chi rientra }.
 *  Il motivo si dice una volta sola: a pari punti, o dopo un 31, sembrava un errore che qualcuno si salvasse. */
export function esito(st){
  const v = st.view, s = v.summary;
  if (!s) return null;
  const poi = [];
  let chi, perche = '';
  if (s.replay){ chi = 'Parità all’ultima vita'; perche = 'Si rigioca la mano'; }
  else if (s.motivo === 'trentuno'){
    chi = `Trentuno di ${names(st, s.chi)}`;
    if (s.knocker != null && !s.chi.includes(s.knocker) && !s.delta[s.knocker]) perche = 'Chi ha bussato è al riparo';
  } else {
    chi = `${s.losers.length > 1 ? 'Perdono' : 'Perde'} ${names(st, s.losers)}`;
    const bassi = v.order.filter((p) => s.scores[p] === s.low);
    if (s.knocker != null && s.delta[s.knocker] === -2) perche = 'Chi ha bussato perde due vite';
    else if (bassi.length > 1 && bassi.includes(s.knocker)) perche = s.losers.includes(s.knocker) ? 'Parità: perde chi ha bussato' : 'Parità: chi ha bussato è salvo';
    else if (bassi.length > 1) perche = 'Parità: perdono insieme';
  }
  if (s.winners?.length) poi.push(`Vince ${names(st, s.winners)}`);
  else if (s.out.length) poi.push(`${s.out.length === 1 ? 'Esce' : 'Escono'} ${names(st, s.out)}`);
  if (s.rientra) poi.push(`Rientra ${names(st, [s.rientra.chi])}`);
  return { chi, perche, poi };
}

const TRA_POCO = 'Tra poco si ridanno le carte';
/** Il passo del turno e, dopo la bussata, l'ultimo giro: «pesca · ultimo giro» (prima l'ultimo giro prendeva il posto
 *  del passo e non si sapeva più se pescare o scartare). */
const passo = (v) => `${v.phase}${v.knocker != null ? ' · ultimo giro' : ''}`;

function moment(st){
  const v = st.view;
  if (v.phase === 'pesca' || v.phase === 'scarta') return `${tocca(st, v.turn)} <small>${passo(v)}</small>`;
  // le carte si stanno girando (frames): il riepilogo arriva con l'ultima
  if (!v.summary) return v.phase === 'scoperta' ? 'Si girano le carte' : '';
  return v.summary.winners ? 'Fine della partita' : TRA_POCO;
}

const VITE = { '-2': ['−2 vite', 'perde due vite'], '-1': ['−1 vita', 'perde una vita'] };
const viteDelta = (d) => targhetta(VITE[d][0], { ico: 'vita', tono: 'errore', voce: VITE[d][1], classe: 'tr-delta' });

/** Lo stato di un posto: una targhetta di una o due parole, solo se cambia qualcosa (chi è salvo non ne ha). */
function badge(st, seat){
  const v = st.view, p = v.players[seat], s = v.summary;
  const fuori = () => targhetta('Fuori');
  if (s){
    if (s.rientra?.chi === seat) return targhetta('Rientra', { ico: 'vita', tono: 'ok' });
    if (!p.in) return fuori();
    const d = s.delta[seat];
    if (s.out.includes(seat)) return `${d === -2 ? viteDelta(-2) : ''}${fuori()}`;
    if (VITE[d]) return viteDelta(d);
    if (s.chi.includes(seat)) return targhetta('Trentuno!', { tono: 'ok' });
    return (s.winners || []).includes(seat) ? targhetta('Vince', { tono: 'ok' }) : '';
  }
  return p.out ? fuori() : '';
}

/** «Ultima vita»: chi ha una vita sola, finché si gioca la mano (a fine mano parlano le vite perse). */
const ultimaVita = (v, p) => (!v.summary && v.phase !== 'scoperta' && p.in && p.lives === 1 ? targhetta('Ultima vita', { tono: 'errore', classe: 'tr-ultima-vita' }) : '');

/** Il biglietto di chi è fuori (variante `rientro`): chiuso finché si gioca (si vede solo che ha scelto), aperto con il
 *  numero quando le carte sono scoperte. */
function biglietto(st, seat){
  const v = st.view, s = v.summary, n = s?.numeri?.[seat];
  if (n != null) return `<span class="tr-biglietto tr-aperto${n === s.low ? ' tr-giusto' : ''}" role="img" aria-label="Aveva scelto ${n}">${n}</span>`;
  return !s && v.rientro?.scelti.includes(seat) ? '<span class="tr-biglietto" role="img" aria-label="Ha scelto un numero">?</span>' : '';
}

/** «Prende dal pozzo» (livello 2, al pozzo): la carta presa dal pozzo l'hanno vista tutti (view.last.card). Solo
 *  sulla TV: sui telefoni lo dice la riga sotto le pile, e la scena copriva il pozzo appena cambiato. Pescare dal mazzo e
 *  scartare non hanno scena. */
function scenaPozzo(st){
  const v = st.view, l = v.last;
  if (!l || l.type !== 'pesca' || l.da !== 'pozzo' || !l.card || st.me?.seat != null) return '';
  return scena({ livello: 2, titolo: 'Prende dal pozzo', sotto: nameOf(st, l.seat), carte: [l.card], chiave: `tr-pozzo-${v.hand}-${l.n}` });
}

/** «Mazzo finito» (livello 2, al mazzo): la mano finisce perché il mazzo è finito (summary.motivo 'mazzo'). Mentre le
 *  carte si girano il riepilogo non c'è ancora: lo dice l'ultima mossa, «basta» senza bussata (rules.js, settle). */
function scenaMazzo(st){
  const v = st.view, s = v.summary;
  const finito = s ? s.motivo === 'mazzo' : v.phase === 'scoperta' && v.last?.type === 'basta' && v.knocker == null;
  return finito ? scena({ livello: 2, titolo: 'Mazzo finito', chiave: `tr-mazzo-${v.hand}` }) : '';
}

/** La bussata: il panno si scurisce e il pugno batte due volte al centro, una volta sola (la chiave è la mano). Resta nella
 *  pagina, invisibile, per tutto l'ultimo giro: la mossa dopo non la interrompe; alla scoperta c'è solo
 *  se è stata la bussata a chiudere la mano. Non usa unaVolta (figurine.js): lì un secondo disegno della pagina (una
 *  reazione, qualcuno che si ricollega) ferma l'animazione, e questa dura due secondi. */
function bussata(st){
  const v = st.view;
  if (v.knocker == null || v.summary || (v.phase === 'scoperta' && v.last?.type !== 'bussa')) return '';
  const tu = st.me?.seat === v.knocker;
  return `<div class="tr-bussata" data-k="tr-bussata-${v.hand}"><span class="tr-bussata-dentro">${figurina('bussa')}<b>${tu ? 'Hai bussato' : `Bussa ${esc(nameOf(st, v.knocker))}`}</b></span></div>`;
}

/**
 * La scoperta: le mani che si girano con questo aggiornamento, una alla volta, chi ha bussato per ultimo
 * (rules.ordineScoperta, tempiScoperta: gli stessi tempi del tavolo). Sul telefono la tua mano non è al tavolo ma il suo
 * momento c'è lo stesso, così TV e telefoni girano insieme. Se la mano la chiude la bussata stessa, prima si vede il
 * pugno. d: quanto dura il giro di una mano su questo schermo (--dur-ampio; 0 con meno movimento: niente giro). Niente regole: legge la
 * vista, che a mano finita è uguale per tutti.
 * cuori: { posto: [da, a] } quando il cuore incrinato arriva sul posto e quando salta via (a null: resta).
 * → { gira: { mano, ritardi: { posto: ms }, cuori }, nuove: posti in ordine, tot: ms fino all'ultima } oppure null
 */
export function giroMani(prev, next, d){
  const v = next?.view, pv = prev?.view, s = v?.summary;
  if (!(d > 0) || !s || !pv || v.phase !== 'scoperta') return null;
  if (pv.hand === v.hand && pv.phase === 'scoperta') return pv.gira?.mano === v.hand ? { gira: pv.gira, nuove: [], tot: 0 } : null;
  const nuove = ordineScoperta(v.order, s.knocker, s.chi), t = tempiScoperta(nuove.length, { svelto: s.motivo === 'trentuno' });
  const prima = v.last?.type === 'bussa' ? BUSSATA_MS : 0;
  const ritardi = {}, cuori = {};
  let basso = Infinity;
  nuove.forEach((p, k) => {
    ritardi[p] = prima + t.ritardi[k];
    if (s.motivo === 'trentuno' || s.scores[p] > basso) return;
    const quando = ritardi[p] + d;
    if (s.scores[p] < basso) for (const q of Object.keys(cuori)) if (cuori[q][1] == null) cuori[q] = [cuori[q][0], quando];
    cuori[p] = [quando, null];
    basso = s.scores[p];
  });
  return { gira: { mano: v.hand, ritardi, cuori }, nuove, tot: prima + t.tot };
}
/** La mano che si gira sul posto: le facce e, dietro, i dorsi; .tr-gira-dentro fa mezzo giro (style.css) una volta,
 *  dopo il suo ritardo. data-gira: motion.js non fa volare le carte. data-k con la mano: nella mano dopo è nuovo. */
const giraMano = (cards, hand, seat, ritardo) => `<div class="tr-gira" data-gira data-k="tr-gira-${hand}-${seat}" style="--tr-ritardo: ${ritardo}ms"><div class="tr-gira-dentro"><div class="tr-gira-faccia">${perSemeOrdine(cards).map(facciaDi).join('')}</div><div class="tr-gira-dorso">${cards.map(() => backHTML()).join('')}</div></div></div>`;

/** Il cuore di un posto: mentre le carte si girano, incrinato, sul più basso finora; poi si rompe su chi perde. */
function cuoreDi(v, seat){
  if (v.summary) return v.summary.delta[seat] < 0 ? figurinaUnaVolta('cuore', `tr-perde-${v.hand}-${seat}`, { classe: 'tr-cuore' }) : '';
  const c = v.gira?.mano === v.hand ? v.gira.cuori?.[seat] : null;
  return c ? `<span class="tr-cuore tr-scotta${c[1] != null ? ' tr-salta' : ''}" style="--tr-da: ${c[0]}ms${c[1] != null ? `; --tr-a: ${c[1]}ms` : ''}">${CUORE}</span>` : '';
}
/** Il punteggio di un posto, grande: compare quando la sua mano si è girata. */
function totale(v, seat){
  const p = v.players[seat], r = v.gira?.mano === v.hand ? v.gira.ritardi[seat] : null;
  if (!p.cards) return '';
  return `<div class="tr-tot" data-k="tr-tot-${v.hand}-${seat}"${r != null ? ` style="--tr-ritardo: ${r}ms"` : ''}><b${r != null ? ' class="tr-compare"' : ''} role="img" aria-label="${punteggio(p.cards)} punti">${punteggio(p.cards)}</b>${cuoreDi(v, seat)}</div>`;
}

/** Mazzo e pozzo al centro: il mazzo con quante carte restano, la carta in cima al pozzo (la più grande del tavolo: è la
 *  sola che vedono tutti). Sul telefono di chi è di turno si toccano o si trascinano; il pozzo riceve lo scarto. */
function centro(st, aperte){
  const v = st.view, seat = st.me?.seat;
  const pescaMazzo = mossa(st, 'pesca', 'mazzo'), pescaPozzo = mossa(st, 'pesca', 'pozzo');
  const vuoto = '<span class="tr-vuoto"></span>';
  const mazzo = v.stockCount ? backHTML() : vuoto;
  // la carta che sta per essere coperta (o tolta con la mano nuova) non vola via da nessuna parte: motion.js la trova
  // ancora nella pagina (il segno nascosto) e non ne fa una copia in volo
  const copre = v.phase === 'scarta' || !!v.summary;
  const pozzo = !v.pozzo ? vuoto : copre ? `${facciaDi(v.pozzo)}<i data-card="${esc(v.pozzo)}" hidden></i>` : cardHTML(v.pozzo, { tag: 'span' });
  const scarta = seat != null && v.turn === seat && v.phase === 'scarta';
  const pila = (nome, carta, tocca, voce, drop) => (tocca
    ? `<button class="tr-pila-carta tr-pesca" type="button" data-trascina="${nome}" data-act="${nome}" aria-label="${voce}">${carta}</button>`
    : `<div class="tr-pila-carta"${drop ? ` data-drop="${nome}"` : ''}>${carta}</div>`);
  const ultimo = v.knocker != null && !aperte ? `<div class="tr-giro-ultimo" data-evita>${targhetta('Ultimo giro', { tono: 'attenzione' })}</div>` : '';
  return `<div class="tr-centro">
    <div class="tr-pila tr-mazzo mazzo-tavolo">${pila(MAZZO, mazzo, pescaMazzo, 'Pesca dal mazzo')}${conta('mazzo', v.stockCount, v.stockCount === 1 ? '1 carta nel mazzo' : `${v.stockCount} carte nel mazzo`, { piccola: true })}${scenaMazzo(st)}</div>
    <div class="tr-pila tr-pozzo" data-evita>${pila(POZZO, pozzo, pescaPozzo, 'Prendi dal pozzo', scarta)}${scenaPozzo(st)}</div>
  </div>${ultimo}`;
}

/** Il tuo punteggio: un numero grande («24 a spade») e gli altri semi piccoli. */
function punti(v){
  const p = v.punti || {}, semi = IT_SUITS.filter((s) => p[s]).sort((a, b) => p[b] - p[a]);
  if (!semi.length) return '';
  const [primo, ...altri] = semi;
  return `<p class="tr-punti"><b>${p[primo]}</b> <span>a ${IT_SUIT_NAMES[primo]}</span>${altri.length ? ` <small>${altri.map((s) => `${p[s]} a ${IT_SUIT_NAMES[s]}`).join(' · ')}</small>` : ''}</p>`;
}

/** Quanti punti restano se si scarta questa carta (un conto sulle proprie carte: rules.punteggio). */
const restano = (mano, via) => punteggio(mano.filter((c) => c !== via));

/** La tavola su cui si bussa: due colpi, come sul tavolo vero. Dopo il primo si muove e dice «Ancora uno». */
function tavola(sel){
  const colpo = sel?.colpo;
  const su = `<span class="tr-tavola-su"${colpo ? ` data-k="tr-colpo-${colpo}"` : ''}>${PUGNO}<span>Bussa</span></span>`;
  return `<button class="tr-tavola${colpo ? ' tr-colpo' : ''}" type="button" data-act="bussa" aria-label="${colpo ? 'Ancora un colpo per bussare' : 'Bussa. Servono due colpi'}">${su}${colpo ? `<span class="tr-ancora" data-k="tr-ancora-${colpo}" aria-hidden="true">Ancora uno</span>` : ''}</button>`;
}

/** Il telefono di chi è fuori, con la variante `rientro`: il numero da scegliere, o che cosa aspetta. */
function numeri(st, sel){
  const r = st.view.rientro;
  if (!r || st.view.phase === 'scoperta' || st.view.phase === 'over') return '';
  if (r.mio != null) return `<div class="tr-rientro"><span class="tr-biglietto tr-aperto" aria-hidden="true">${r.mio}</span><p>Hai scelto ${r.mio}. Se il punteggio più basso è ${r.mio}, rientri con una vita.</p></div>`;
  if (r.chiuso) return '<p class="tr-rientro">Sono rimasti in 2: non si rientra più.</p>';
  if (!mossa(st, 'numero')) return '<p class="tr-rientro">Hanno già bussato. Scegli il numero nella prossima mano.</p>';
  const tutti = Array.from({ length: RIENTRO.a - RIENTRO.da + 1 }, (_, k) => RIENTRO.da + k);
  return `<div class="tr-numeri" role="group" aria-label="Quale sarà il punteggio più basso?">${tutti.map((n) => `<button class="tr-numero" type="button" data-act="numero:${n}" aria-pressed="${sel?.numero === n}">${n}</button>`).join('')}</div>`;
}

/** Com'è andata per te, grande: vale per tutti la stessa frase. */
function perTe(st, seat){
  const s = st.view.summary, d = s.delta[seat];
  if (s.replay) return 'Si rigioca la mano';
  if (s.winners?.includes(seat)) return 'Hai vinto!';
  if (s.out.includes(seat)) return 'Sei fuori';
  if (d < 0) return d === -2 ? 'Perdi due vite' : 'Perdi una vita';
  if (s.chi.includes(seat)) return 'Trentuno!';
  const di = s.low == null ? 0 : s.scores[seat] - s.low;
  return di > 0 ? `Sei salvo per ${di === 1 ? 'un punto' : `${di} punti`}` : 'Sei salvo';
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

  /** A fine mano le mani si girano una alla volta (giroMani); il riepilogo e le vite perse arrivano dopo l'ultima.
   *  Mentre girano le vite sono quelle di prima della mano (summary.before) e chi rientra non si sa ancora. Un solo
   *  fotogramma con la sua pausa: due in fila la coda li accorcerebbe (coda.js). Con meno movimento il token vale 0:
   *  niente giro, tutto subito. */
  frames(prev, next){
    const g = giroMani(prev, next, durata('--dur-3'));
    if (!g) return [{ state: next, ms: 0 }];
    const view = { ...next.view, gira: g.gira }, fine = { ...next, view };
    if (!g.nuove.length) return [{ state: fine, ms: 0 }];
    const prima = next.view.summary.before;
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
    // tavolo comune: ogni posto è una targa (.t-posto); sul telefono le targhe stanno in una striscia in alto. A fine
    // mano no: una griglia dove si vedono tutti, anche in otto, perché chi ha perso non resti fuori dalla fila
    const fila = aperte ? { classe: '', stile: '', posto: () => ({ classe: ' t-posto', stile: '' }) } : striscia(seats, me, n, { vista: 7 });
    // vista dinamica (fuoco.js): con tanti posti, chi aspetta non disegna i tre dorsi (le carte sono sempre tre a
    // testa, non dicono niente); a fine mano le carte scoperte tornano per tutti
    const fu = fuoco(seats.length, { turno: v.turn, fase: aperte ? 'risultato' : 'gioco' });
    const tiles = seats.map((seat) => {
      const p = v.players[seat], t = fila.posto(seat);
      const carte = !p.in ? '' : p.cards ? (ritardi[seat] != null ? giraMano(p.cards, v.hand, seat, ritardi[seat]) : perSemeOrdine(p.cards).map(facciaDi).join('')) : Array.from({ length: p.count }, () => backHTML()).join('');
      const lost = s && s.delta[seat] < 0, won = s && ((s.winners || []).includes(seat) || s.chi.includes(seat) || s.rientra?.chi === seat);
      // chi pesca: la carta che prende dal pozzo vola verso la sua pedina (.prende è il segno che cerca motion.js, M2)
      const verso = v.phase === 'pesca' && v.turn === seat ? '<i class="prende tr-verso" aria-hidden="true"></i>' : '';
      const come = candela(v, seat), busso = v.knocker === seat;
      const cls = ['tr-posto', v.turn === seat ? 'turno' : '', !p.in && !(s?.rientra?.chi === seat) ? 'tr-fuori' : '', lost ? 'tr-perde' : '', won ? 'tr-vince' : '',
        busso ? 'tr-bussa' : '', p.cards ? 'tr-scoperte' : ''].filter(Boolean).join(' ');
      const segni = `${busso ? `<span class="tr-segno tr-pugno" role="img" aria-label="Ha bussato">${PUGNO}</span>` : ''}${seat === v.dealer && !p.out && !aperte ? `<span class="tr-segno tr-mazziere" role="img" aria-label="Mazziere">${icona('mazziere')}</span>` : ''}`;
      return `<div class="${cls}${t.classe}${fu.posto(seat)}" style="${t.stile}"${fu.apri(seat)}>
        <div class="tr-dati">
          <span class="tr-chi chi${conSegno(st, seat)}">${pedina(st, seat)}${verso}<span class="tr-nome chi-nome">${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>
          ${aperte ? '' : vite(p.lives, v.maxLives, { piccola: true })}${segni}
        </div>
        ${p.in ? `<div class="tr-carte tr-k${p.cards ? p.cards.length : p.count}${p.cards ? '' : ' fu-extra'}"${p.cards ? ' data-evita' : ''}>${carte}</div>` : ''}${totale(v, seat)}${candelaHTML(come)}
        <span class="tr-stato">${aperte ? vite(p.lives, v.maxLives, { piccola: true }) : ''}${ultimaVita(v, p)}${biglietto(st, seat)}${badge(st, seat)}</span>${s && s.motivo === 'trentuno' && s.chi[0] === seat ? evento('Trentuno!', `tr-31-${v.hand}`, { livello: 3, figura: 'stelle' }) : ''}${s?.rientra?.chi === seat ? evento(`Rientra ${nameOf(st, seat)}`, `tr-rientra-${v.hand}`, { livello: 3, figura: 'stelle', sotto: `Aveva scelto ${s.low}` }) : ''}
      </div>`;
    }).join('');
    // l'ultima mossa con la pedina di chi l'ha fatta (17-interfaccia-da-gioco.md §8); «Mazzo finito» non è di nessuno.
    // Mentre le carte si girano la riga aspetta il riepilogo
    const ul = v.last, testo = lastText(st), e = esito(st);
    const info = e ? `<b class="tr-esito">${e.chi}</b>${e.perche ? `<span class="tr-perche">${e.perche}</span>` : ''}${e.poi.map((x) => `<span class="tr-poi">${x}</span>`).join('')}`
      : aperte ? '' : ul && testo && !(ul.type === 'basta' && v.knocker == null) ? chiFa(chiDi(st, ul.seat), { testo }) : testo;
    return `<div class="tr tr-c${cols} tr-r${rows}${aperte ? ` tr-aperte tr-t${seats.length}` : ''}${v.knocker != null && !aperte ? ' tr-ultimo' : ''}${mossa(st, 'numero') ? ' tr-scegli' : ''}${fu.classe}">
      <div class="tr-testa">${centro(st, aperte)}<div class="tr-ultima">${info}</div></div>
      <div class="tr-giocatori${fila.classe}" style="${fila.stile}">${tiles}</div>
      ${bussata(st)}
    </div>`;
  },

  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    const p = v.players[seat], s = v.summary, aperte = !!s || v.phase === 'scoperta';
    const avanti = mossa(st, 'avanti'), btnAvanti = avanti ? [`<button class="btn" type="button" data-act="avanti">${s?.winners ? 'Classifica' : 'Prossima mano'}</button>`] : [];
    // com'è andata per te, grande e uguale per tutti; chi ha «Prossima mano» non ha bisogno di leggere che si ridà da sé
    const fraPoco = s && !s.winners && !avanti ? ` <small>${TRA_POCO}</small>` : '';
    if (!p.in){
      const n = sel?.numero, scegli = mossa(st, 'numero');
      const testo = s?.rientra?.chi === seat ? 'Rientri con una vita!' : scegli ? 'Quale sarà il punteggio più basso?' : 'Sei fuori';
      return `${momento(`${testo}${fraPoco}`, { turno: !!avanti || !!scegli, nastro: false })}${numeri(st, sel)}${azioni(scegli ? [`<button class="btn" type="button" data-act="scelgo"${n ? '' : ' disabled'}>${n ? `Scelgo ${n}` : 'Scegli un numero'}</button>`] : btnAvanti)}`;
    }
    const mio = v.turn === seat, mano = v.mano || [], devoScartare = mio && v.phase === 'scarta';
    // le carte: nel tuo turno di scarto si toccano (o si portano sul pozzo) e sotto c'è quanto resta senza quella carta;
    // quella appena presa dal pozzo è ferma
    const cardOf = (c) => {
      let carta = cardHTML(c), sotto = '';
      if (devoScartare){
        const k = cartaMano(st, c, sel);
        carta = cardHTML(c, { tag: 'button', extra: `${k.extra}${c === v.pescata ? ' tr-pescata' : ''}`, attrs: `${k.attrs} aria-pressed="${sel === c}"` });
        sotto = scarto(st, c) ? `<small class="tr-restano${sel === c ? ' tr-scelta' : ''}"><b>${restano(mano, c)}</b></small>` : '<small class="tr-restano">presa ora</small>';
      }
      return `<span class="tr-mia" data-k="tr-mia-${c}">${carta}${sotto}</span>`;
    };
    const pescabile = mossa(st, 'pesca', 'mazzo') || mossa(st, 'pesca', 'pozzo');
    const g = v.gira?.mano === v.hand && !s ? cuoreDi(v, seat) : '';
    const carte = `<div class="tr-mie tr-n${mano.length}${aperte ? ' tr-fine' : ''}"${pescabile ? ` data-drop="${MANO}"` : ''}>${mano.map(cardOf).join('')}</div>`;
    const conto = devoScartare ? '<p class="tr-conto tr-aiuto">I punti che ti restano se la scarti</p>' : `<div class="tr-conto">${punti(v)}${s && s.delta[seat] < 0 ? cuoreDi(v, seat) : g}</div>`;
    let hint = '', go = false;
    const btns = [];
    if (s){
      go = !!avanti;
      hint = `<span class="tr-per-te">${perTe(st, seat)}</span>${fraPoco}`;
      btns.push(...btnAvanti);
    } else if (aperte) hint = 'Si girano le carte';   // le carte si stanno girando (frames): il riepilogo arriva dopo
    else if (!mio) hint = v.knocker === seat ? `Hai bussato <small>${tocca(st, v.turn)}</small>` : `${tocca(st, v.turn)}${v.knocker != null ? ' <small>ultimo giro</small>' : ''}`;
    else if (v.phase === 'pesca'){
      go = true;
      hint = `${tuoTurno()} <small>${passo(v)}</small>`;
      // con il mazzo finito: dopo una bussata si passa e basta, altrimenti la mano finisce per tutti
      if (mossa(st, 'basta')) btns.push(`<button class="btn chiaro" type="button" data-act="basta">${v.knocker != null ? 'Passo' : 'Carte in tavola'}</button>`);
    } else {
      go = true;
      // la carta ferma alzata: il momento dice perché (view.vincolo)
      const dentro = typeof sel === 'string' && mano.includes(sel);
      hint = dentro && !scarto(st, sel) ? perche(st) : dentro ? `Ti restano ${restano(mano, sel)} punti <small>toccala ancora per scartarla</small>` : `${tuoTurno()} <small>${passo(v)}</small>`;
    }
    const bussa = mossa(st, 'bussa') ? tavola(sel) : '';
    return `${momento(hint, { turno: go, nastro: go && !s })}<div class="mano-scorre tr-zona${aperte ? ' tr-zona-fine' : ''}">${carte}${conto}${bussa}</div>${azioni(btns)}`;
  },

  keep(st, sel){
    if (sel?.colpo) return mossa(st, 'bussa') ? sel : null;
    if (sel?.numero) return mossa(st, 'numero') ? sel : null;
    return typeof sel === 'string' && (st.view?.mano || []).includes(sel) && st.view.phase === 'scarta' && st.view.turn === st.me?.seat ? sel : null;
  },
  /** Le carte che la scelta tiene alzate (gesti.js, prova.js): il colpo e il numero non sono carte. */
  alzate: (sel) => (typeof sel === 'string' ? [sel] : []),

  tap(st, card, sel){
    return toccoCarta(st, card, typeof sel === 'string' ? sel : null, { mano: st.view?.mano || [] });
  },

  bersagli,

  lascia(st, carte, chiave){
    if (!bersagli(st, carte).includes(String(chiave))) return null;
    const k = String(carte[0]);
    const action = k === MAZZO ? mossa(st, 'pesca', 'mazzo') : k === POZZO ? mossa(st, 'pesca', 'pozzo') : scarto(st, k);
    return action ? { action, sel: null } : null;
  },

  /** «bussa»: il primo colpo muove la tavola, il secondo entro COLPO_MS bussa davvero. Il numero prima si sceglie, poi si
   *  conferma con «Scelgo 17». */
  act(st, name, sel, app, adesso = Date.now()){
    const [type, n] = String(name).split(':');
    if (type === 'mazzo' || type === 'pozzo') return mossa(st, 'pesca', type);
    if (type === 'bussa'){
      const action = mossa(st, 'bussa');
      if (!action) return null;
      const passati = adesso - (sel?.colpo ?? -Infinity);
      return passati >= 0 && passati <= COLPO_MS ? { action, sel: null } : { sel: { colpo: adesso } };
    }
    if (type === 'numero') return legalOf(st).some((a) => a.type === 'numero' && a.n === Number(n)) ? { sel: { numero: Number(n) } } : null;
    if (type === 'scelgo'){
      const action = legalOf(st).find((a) => a.type === 'numero' && a.n === sel?.numero);
      return action ? { action, sel: null } : null;
    }
    return ['basta', 'avanti'].includes(type) ? mossa(st, type) : null;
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
