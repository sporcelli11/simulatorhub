// Asino · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// Tutto gira intorno a un gesto: il dito che si ferma su una carta coperta del vicino (rapporto ASI-1). La stessa scena
// c'è su ogni schermo: chi dà (le sue carte coperte, grandi, con il dito sopra), chi pesca, la carta che vola dall'uno
// all'altro. Uno sceglie, l'altro sa che carta è, tutti guardano.
// table(): in alto la fila di tutti (pedina, nome, quante carte, chi è salvo), sotto la scena. Sulla TV, quando restano
// in due, le due mani stanno una di fronte all'altra (as-duello). Sul telefono di chi pesca le carte coperte si toccano:
// il primo tocco alza la carta (mossa `punta`), un altro la cambia, «Prendi» o un secondo tocco sulla stessa la tira.
// hand(): la tua mano; se il vicino ha il dito su una tua carta, quella si alza (view.ditoCarta, solo per te).
// Regia (ui.frames; docs/gaming-hub/redesign/13-movimento-e-feedback.md): il dito (se nessuno l'aveva già posato: il
// computer), il volo, e alla fine l'ultima carta coperta, la carta che si gira, il pannello. I tempi sono in tempi.js.
// Il volo è il FLIP di motion.js: il dorso ha una chiave uguale per ogni carta (VOLO), quindi la TV disegna le stesse
// cose, con gli stessi tempi, qualunque carta passi di mano. La faccia c'è solo per chi la conosce, o se è una coppia.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, rigaFine, conta, pedina, GUARDI, targhetta, chiFa, chi as chiDi, chiRiga, segniPosto, conSegno, voceChi, evento, nomeDi, scena, comincia as cominciaChi } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { cardName } from '../../packages/engine/src/cards.js';
import { striscia } from '../../apps/hub/src/striscia.js';
import { figurinaUnaVolta, figuraFine, unaVolta } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';
import { CORTA } from '../../apps/hub/src/coda.js';
import { colonneFine } from '../../apps/hub/src/fuoco.js';
import { tempoTavolo } from '../../apps/hub/src/orologio-tavolo.js';
import { TEMPI, tempoVolo } from './tempi.js';
import { penitenzaLui, penitenzaTu } from './penitenze.js';

const nome = (st, seat) => esc(nomeDi(st, seat));
const mini = (c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=');
const carteN = (n) => (n === 1 ? '1 carta' : `${n} carte`);
const coppieN = (n) => (n === 1 ? '1 coppia' : `${n} coppie`);
/** Le coppie scartate: l'icona delle carte prese (sono fuori dalla mano), il numero e la parola. */
const coppie = (n, opts = {}) => conta('prese', n, `${coppieN(n)} ${n === 1 ? 'scartata' : 'scartate'}`, { parola: n === 1 ? 'coppia' : 'coppie', classe: 'as-coppie', ...opts });
const salvo = (v, seat) => v.safe.includes(seat);
const pesche = (st) => (st.legal || []).filter((a) => a.type === 'pesca');
const Maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** La variante del cavallo (rules.js, CARTA.ciuccio): l'asino è un cavallo, non si sa quale. */
const CIUCCIO = 'ciuccio';

/** Le chiavi dei due dorsi che volano (motion.js): la carta pescata e l'ultima carta della partita. Non sono carte. */
const VOLO = 'as-volo', RESTA = 'as-resta';
const dorso = (chiave = '', extra = '') => (chiave ? backHTML({ extra }).replace('<div ', `<div data-card="${chiave}" `) : backHTML({ extra }));
/** Una carta che si gira una volta sola: prima il dorso, poi la faccia (html). */
const gira = (faccia, chiave) => unaVolta(`<span class="as-retro">${backHTML()}</span><span class="as-fronte">${faccia}</span>`, chiave, { classe: 'as-giro' });

/** Il dito di chi pesca: una mano con la manica di Babbo Natale, che indica la carta. */
const DITO = `<svg viewBox="0 0 64 80" aria-hidden="true" focusable="false"><g stroke="#2A1710" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path d="M17 24 H47 V39 Q47 48 39 48 V69 Q39 77 32 77 Q25 77 25 69 V48 Q17 47 17 39Z" fill="#FFE0BD"/><path d="M17 28 Q8 32 10 41 Q12 46 17 42" fill="#FFE0BD"/>
  <path d="M39 48 V38 M46 40 Q43 43 39 41" fill="none"/><path d="M29 71 Q32 68 35 71" fill="none" stroke-width="2"/>
  <path d="M17 2 H47 V14 H17Z" fill="#B3261E"/><rect x="12" y="12" width="40" height="13" rx="6.5" fill="#FFF8EA"/></g></svg>`;
/** Le orecchie che spuntano sulla pedina di chi è l'asino. */
const ORECCHIE = `<svg viewBox="0 0 120 60" aria-hidden="true" focusable="false"><g stroke="#2A1710" stroke-width="3.5" stroke-linejoin="round">
  <g class="as-or-s"><path d="M46 58 Q16 44 18 6 Q42 12 56 50Z" fill="#8E8478"/><path d="M44 48 Q26 36 26 16 Q40 24 49 46Z" fill="#D9A3A0" stroke="none"/></g>
  <g class="as-or-d"><path d="M74 58 Q104 44 102 6 Q78 12 64 50Z" fill="#8E8478"/><path d="M76 48 Q94 36 94 16 Q80 24 71 46Z" fill="#D9A3A0" stroke="none"/></g></g></svg>`;
const conOrecchie = (st, seat) => `<span class="as-testa-asino">${unaVolta(ORECCHIE, 'as-orecchie', { classe: 'as-orecchie' })}${pedina(st, seat)}</span>`;

/** Fino a quante carte stanno in una fila sul telefono, con almeno 44 px da toccare per ognuna. */
export const IN_FILA = 6;
/** La posizione alzata su questo schermo: la scelta fatta qui (subito, senza aspettare il tavolo), se no quella del tavolo. */
const ditoSu = (st, sel) => (sel?.dito != null && pesche(st).some((a) => a.pos === sel.dito) ? sel.dito : st.view.dito ?? null);

/**
 * Un ventaglio di k carte coperte. dito: la posizione alzata; chiave: quella del dorso che può volare (sempre in pagina,
 * anche a dito fermo: sulla prima carta, che non dice niente); toccabili: le mosse. data-gira: motion.js non muove i
 * dorsi qui dentro, ne ricorda solo il posto da cui la carta parte.
 */
function ventaglio(k, { dito = null, chiave = '', da = '', toccabili = false, file = 1 } = {}){
  if (!k) return '';
  const per = Math.ceil(k / file), righe = [];
  for (let r = 0; r * per < k; r++){
    const n = Math.min(per, k - r * per), mezzo = (n - 1) / 2;
    const carte = Array.from({ length: n }, (_, i) => {
      const pos = r * per + i, su = pos === dito, x = i - mezzo;
      const stile = `--r: ${(x * Math.min(4, 22 / n)).toFixed(2)}deg; --y: ${(x * x * Math.min(1.6, 12 / n)).toFixed(2)}%`;
      const d = dorso(chiave && pos === (dito ?? 0) ? chiave : '');
      return toccabili ? `<button class="as-coperta${su ? ' as-su' : ''}" type="button" style="${stile}" data-act="dito-${pos}" aria-pressed="${su}" aria-label="Carta ${pos + 1} di ${k}${su ? ', alzata' : ''}">${d}</button>`
        : `<span class="as-coperta${su ? ' as-su' : ''}" style="${stile}">${d}</span>`;
    }).join('');
    const i = dito == null ? -1 : dito - r * per;
    const mano = i >= 0 && i < n ? `<span class="as-dito" data-k="as-dito" style="--i: ${i - mezzo}">${DITO}</span>` : '';
    righe.push(`<div class="as-fila" style="--m: ${Math.max(1, n - 1)}">${carte}${mano}</div>`);
  }
  const attr = toccabili ? ` role="group" aria-label="Carte coperte di ${da}"` : ' aria-hidden="true"';
  return `<div class="as-ventaglio ${k <= 3 ? 'as-poche' : k <= IN_FILA ? 'as-medie' : 'as-tante'}" data-gira data-evita${attr}>${righe.join('')}</div>`;
}

/** La carta appena arrivata a chi pesca (passo «volo»). Chi l'ha data vede partire la sua carta scoperta; chi l'ha presa
 *  la vede girarsi; se fa coppia si gira per tutti e la gemella le si mette accanto; se no per gli altri è un dorso. */
function arrivo(st){
  const v = st.view, l = v.last, me = st.me?.seat, k = `as-gira-${l.n}`;
  if (l.pair){
    const [sua, pescata] = l.pair;
    const x = me === l.from ? cardHTML(pescata) : `<span class="as-carta-volo" data-card="${VOLO}"><span data-gira>${gira(cardHTML(pescata), k)}</span></span>`;
    // la gemella: a chi pesca parte dalla sua mano, per gli altri spunta accanto
    const y = me === l.seat ? cardHTML(sua) : `<span data-gira>${unaVolta(cardHTML(sua), `as-gemella-${l.n}`, { classe: 'as-gemella' })}</span>`;
    return `<div class="as-arrivo as-coppia" data-evita role="img" aria-label="coppia: ${esc(l.pair.map(cardName).join(' e '))}">${x}${y}</div>`;
  }
  const carta = me === l.from && l.card ? cardHTML(l.card)
    : me === l.seat && l.card ? `<span class="as-carta-volo" data-card="${VOLO}"><span data-gira>${gira(cardHTML(l.card), k)}</span></span>`
      : `<span class="as-carta-volo" data-card="${VOLO}">${backHTML()}</span>`;
  return `<div class="as-arrivo" data-evita>${carta}</div>`;
}

/** «Salvo!» (livello 2): chi è appena rimasto senza carte (view.last.salvi: prima chi ha dato la carta, poi chi ha
 *  pescato), con il nome; sul telefono di chi si è salvato da solo, senza. */
function scenaSalvo(st){
  const l = st.view.last, salvi = l?.salvi || [];
  if (!salvi.length) return '';
  const io = salvi.length === 1 && salvi[0] === st.me?.seat;
  const nomi = salvi.map((p) => nomeDi(st, p));
  return scena({ livello: 2, titolo: salvi.length > 1 ? 'Salvi!' : 'Salvo!', sotto: io ? '' : nomi.join(' e '), chiave: `as-salvo-${l.n}` });
}
/** «Comincia Anna» (livello 2, al centro): la partita è una mano sola, comincia chi ha più carte; finché nessuno ha
 *  pescato. Lo stesso testo su tutti gli schermi. */
function scenaAvvio(st){
  const v = st.view;
  return v.phase === 'gioco' && !v.last && v.turn != null ? scena({ livello: 2, titolo: cominciaChi(st, v.turn), chiave: 'asino-avvio-1' }) : '';
}
const rimasti = (v) => v.counts.filter((k) => k > 0).length;
/** «Ultimi due!» (livello 3), una volta sola: in due dall'inizio non si dice. */
const scenaDue = (st) => (st.view.phase === 'gioco' && !st.view.passo && st.view.seats > 2 && rimasti(st.view) === 2 ? scena({ livello: 3, titolo: 'Ultimi due!', chiave: 'as-ultimi-due' }) : '');

/** Chi è, sopra le sue carte. Sul telefono chi guarda è già nella mano: per lui la riga dice che cosa sta succedendo. */
function chiSta(st, seat, { testo = '', classe = '' } = {}){
  return `<span class="as-chi${classe ? ` ${classe}` : ''}" data-evita>${pedina(st, seat)}<span class="as-nome">${testo || nome(st, seat)}</span></span>`;
}

/** La scena della mano: chi dà, chi pesca, la carta tra i due. */
function mano(st, sel){
  const v = st.view, me = st.me?.seat, volo = v.passo === 'volo', tv = me == null;
  const dai = v.from, prende = v.turn;
  if (dai == null || prende == null) return '';
  const dito = volo ? null : ditoSu(st, sel);
  const mio = me === prende, tocco = mio && pesche(st).length > 0;
  // ultimo volo della partita: l'unica carta che resta ha la sua chiave, da qui va al centro (passo «attesa»)
  const resta = volo && v.counts.reduce((a, b) => a + b, 0) === 1;
  const chiaveDai = resta ? RESTA : volo ? '' : VOLO, chiavePrende = resta ? RESTA : '';
  const file = mio && v.counts[dai] > IN_FILA ? 2 : 1;   // due file solo a chi le deve toccare
  const fanDai = ventaglio(v.counts[dai], { dito, chiave: chiaveDai, da: nome(st, dai), toccabili: tocco, file });
  // a chi pesca la carta in volo è già contata: finché vola non sta nel suo ventaglio
  const kPrende = v.counts[prende] - (volo && !v.last.pair ? 1 : 0);
  const cade = volo ? arrivo(st) : '';
  // chi dà vede partire la sua carta vera dalla mano: il dorso resta dov'era, senza misura, così non vola anche lui
  const fermo = volo && me === dai ? `<span class="as-ferma" data-gira aria-hidden="true"><i data-card="${VOLO}"></i></span>` : '';
  // l'ultima pesca non ha etichette: coprirebbero la carta che resta, ed è lei la notizia
  const eventi = volo && !resta ? `${scenaSalvo(st)}${v.last.pair ? evento('Coppia!', `as-${v.last.n}-${v.last.seat}`, { figura: 'coppia' }) : ''}` : '';
  if (tv && rimasti(volo ? { counts: v.counts.map((k, p) => (p === dai || p === prende ? Math.max(1, k) : k)) } : v) === 2){
    // il duello: le due mani restano ferme ai loro posti, cambia solo chi dà e chi pesca
    const lato = (p) => `<div class="as-duellante ${p === dai ? 'as-offre' : 'as-pesca-ora'}${v.seats === 2 && volo && p === prende ? ' prende' : ''}" data-k="as-duello-${p}">${chiSta(st, p)}
      <div class="as-mucchio">${p === dai ? fanDai : `${ventaglio(kPrende, { chiave: chiavePrende })}${cade}`}</div>${p === prende ? eventi : ''}</div>`;
    return `<div class="as-scena as-duello">${[dai, prende].sort((a, b) => a - b).map(lato).join('')}</div>`;
  }
  const testoDai = me === dai ? 'Le tue carte' : mio ? `Pesca da ${nome(st, dai)}` : '';
  const sotto = mio
    ? (tocco ? (dito == null ? '<p class="as-invito">Tocca una carta</p>' : `<button class="bt oro piccolo as-prendi" type="button" data-act="prendi">${icona('carte')}<span>Prendi</span></button>`) : cade)
    : `${chiSta(st, prende)}<div class="as-mucchio">${ventaglio(kPrende, { chiave: chiavePrende })}${cade}</div>`;
  return `<div class="as-scena${mio ? ' as-tocca' : ''}"><div class="as-chi-da" data-k="as-da">${chiSta(st, dai, { testo: testoDai })}</div>${fanDai || '<span class="as-vuota" aria-hidden="true"></span>'}${fermo}
    <div class="as-chi-pesca${mio ? ' as-io' : ''}" data-k="as-pesca">${sotto}${eventi}</div></div>`;
}

/** L'ultima carta: prima coperta, al centro, poi si gira («L'asino è Bruno!»). Dopo resta così, dietro al pannello. */
function finale(st){
  const v = st.view, a = v.asino;
  if (!a) return `<div class="as-scena as-ultima"><div class="as-ultima-carta" data-evita>${dorso(RESTA)}</div></div>`;
  const io = st.me?.seat === a.seat;
  return `<div class="as-scena as-ultima as-rivelata">${conOrecchie(st, a.seat)}
    <div class="as-ultima-carta" data-evita role="img" aria-label="${esc(cardName(a.card))}"><span class="as-carta-volo" data-card="${RESTA}"><span data-gira>${gira(cardHTML(a.card, { extra: 'as-asino-carta' }), 'as-gira-asino')}</span></span></div>
    <p class="as-grido">${unaVolta(`<span>${io ? 'Sei l’asino!' : `L’asino è ${nome(st, a.seat)}!`}</span>`, 'as-grido', { classe: 'as-grida' })}</p></div>`;
}

/** Il tempo per votare, tenuto dal tavolo (orologio-tavolo.js). */
function orologio(st){
  const t = tempoTavolo(st);
  return t ? `<span class="as-tempo" data-orologio="${t.fine}" data-poco="5" data-k="as-tempo" role="timer" aria-label="Secondi per scegliere">${icona('clessidra')}<b data-orologio-n>${t.resta}</b></span>` : '';
}
/** La penitenza sul tavolo: l'asino, le tre proposte, chi ha già scelto; poi quella scelta, da sola in evidenza. Sul
 *  telefono di chi vota le proposte sono i pulsanti nella mano: sul tavolo resta l'asino. */
function penitenza(st){
  const v = st.view, p = v.penitenza, a = v.asino.seat, scelta = p.scelta, vota = v.phase === 'penitenza' && st.me != null && salvo(v, st.me.seat);
  const righe = p.scelte.map((id, k) => `<li class="as-proposta${scelta === id ? ' as-scelta' : scelta ? ' as-scartata' : ''}"><span>${esc(Maiuscola(penitenzaLui(id)))}</span>${p.conti?.[k] ? `<b class="as-voti" role="img" aria-label="${p.conti[k] === 1 ? '1 voto' : `${p.conti[k]} voti`}">${p.conti[k]}</b>` : ''}</li>`).join('');
  const votato = v.safe.map((s) => `<span class="as-voto${p.votato[s] ? ' as-fatto' : ''}">${pedina(st, s)}</span>`).join('');
  // sulla TV il tempo sta grande sotto l'asino; sul telefono accanto a chi ha già scelto, in una riga
  const tempo = scelta ? '' : orologio(st), tv = st.me == null;
  return `<div class="as-scena as-penitenza">
    <div class="as-reo">${conOrecchie(st, a)}<p class="as-domanda">Che cosa fa ${nome(st, a)}?</p>${tv ? tempo : ''}</div>
    ${vota ? '' : `<ul class="as-proposte" data-evita>${righe}</ul>`}
    ${scelta ? '' : `<div class="as-piede">${tv ? '' : tempo}<p class="as-votanti" role="img" aria-label="Scelte fatte: ${p.votato.filter(Boolean).length} su ${v.safe.length}">${votato}</p></div>`}</div>`;
}

/** I passi in fila, ognuno intero: la coda (coda.js, attesaDi) accorcia a CORTA ogni scena che ne ha un'altra dietro. Un
 *  passo lungo si manda quindi a pezzi, e un pezzo uguale a quello di prima non cambia niente sullo schermo. L'ultimo non
 *  serve: dietro non ha più scene. */
const interi = (passi) => passi.flatMap(({ state, ms }, i) => (i === passi.length - 1 ? [{ state, ms }]
  : Array.from({ length: Math.ceil(ms / CORTA) }, (_, k) => ({ state, ms: Math.min(CORTA, ms - k * CORTA) }))));

export default {
  /** Il momento della TV: di chi è il turno e da chi pesca. Durante il volo resta lo stesso, alla fine parla la scena. */
  moment(st){
    const v = st.view;
    if (v.passo === 'attesa') return 'Resta una carta…';
    if (v.phase === 'penitenza') return v.passo ? '' : 'Chi si è salvato sceglie la penitenza';
    if (v.turn == null) return '';
    return `${tocca(st, v.turn)} <small>pesca da ${nome(st, v.from)}</small>`;
  },

  /**
   * I fotogrammi di una pesca. Con il dito già posato la carta vola subito; se no (il computer, il tempo scaduto) prima
   * si vede il dito. All'ultima pesca la partita non dice ancora com'è finita: il volo e la carta coperta non contengono
   * né il nome dell'asino né la sua carta, nemmeno nello stato che ricevono. Dipende tutto da view.last: la stessa
   * scena, con gli stessi tempi, per ogni carta che non fa coppia.
   */
  frames(prev, next){
    const p = prev?.view, v = next?.view, l = v?.last;
    if (!p || !v || !next.table) return [{ state: next, ms: 0 }];
    const finita = v.phase !== 'gioco';
    const out = [], fermo = { ...next, prova: undefined, legal: [], table: { ...next.table, phase: 'partita' }, status: finita ? { over: !!next.status?.over, turn: null } : next.status };
    const passo = (view, ms) => out.push({ state: { ...fermo, view }, ms });
    const coperta = { ...v, phase: 'gioco', asino: null, removed: null, penitenza: null, dito: null, turn: null, from: null };
    delete coperta.ditoCarta;
    // una pesca nuova, vista dal suo inizio (chi si ricollega dopo tante mosse vede il tavolo com'è adesso)
    if (p.phase === 'gioco' && l && l.n === (p.last?.n ?? 0) + 1){
      const me = next.me?.seat;
      if (!l.mirato) passo({ ...p, passo: 'dito', dito: l.pos, ...(me != null && me === l.from ? { ditoCarta: l.card } : {}) }, TEMPI.dito);
      // chi ha pescato vede la carta girarsi sul tavolo: in mano arriva dopo
      const hand = v.hand && me === l.seat && !l.pair ? v.hand.filter((c) => c !== l.card) : v.hand;
      passo({ ...coperta, passo: 'volo', turn: l.seat, from: l.from, ...(hand ? { hand } : {}) }, tempoVolo(l));
    }
    if (p.phase === 'gioco' && finita){
      passo({ ...coperta, passo: 'attesa' }, TEMPI.attesa);
      passo({ ...v, passo: 'rivela' }, TEMPI.rivela);
    }
    if (p.phase === 'penitenza' && v.phase === 'over') passo({ ...v, passo: 'decisa' }, TEMPI.decisa);
    return [...interi(out), { state: next, ms: 0 }];
  },

  /** A che punto è la partita, sulla TV: quale carta è l'asino (con la carta fissa o il cavallo; «Una a caso» non lo
   *  sa nessuno) e quante carte restano in mano a tutti. */
  avanza(st){
    const v = st.view, n = (v.counts || []).reduce((t, k) => t + k, 0);
    const asino = v.fissa ? `l’asino è il ${cardName(v.fissa)}` : v.carta === CIUCCIO ? 'l’asino è un cavallo' : '';
    return [asino && `<span class="avanza-traguardo">${asino}</span>`, `<span class="avanza-traguardo">${n === 1 ? 'resta 1 carta' : `restano ${n} carte`}</span>`].filter(Boolean);
  },

  /** I tuoi conti nella barra: le carte in mano e le coppie scartate. */
  conti(st){
    const v = st.view, me = st.me.seat;
    return conta('carte', v.counts[me], `${carteN(v.counts[me])} in mano`) + coppie(v.pairs[me].length);
  },

  /** L'arena (arene.js): la stalla del presepe. La stella cometa brilla quando qualcuno resta senza carte; quando la
   *  carta si gira l'asinello si affaccia (e se ne va prima del pannello, arene.css). */
  arena(st){
    const v = st.view;
    return arena('stalla', { mossa: v.safe.length || null, grande: v.phase !== 'gioco' && v.asino ? v.asino.seat : null });
  },

  /** La scelta fatta su questo telefono (il dito) vale finché tocca a te e nessuno ha pescato. */
  keep: (st, sel) => (sel?.dito != null && sel.n === (st.view?.last?.n ?? 0) && pesche(st).length ? sel : null),

  table(st, sel){
    const v = st.view, n = v.seats, me = st.me?.seat;
    // sul telefono il tuo posto non è al tavolo; i posti partono da chi gioca dopo di te
    const seats = me == null ? Array.from({ length: n }, (_, seat) => seat) : Array.from({ length: n - 1 }, (_, k) => (me + 1 + k) % n);
    const fila = striscia(seats, me, n, { vista: 7 });
    const volo = v.passo === 'volo';
    const posti = seats.map((seat) => {
      const k = v.counts[seat], asino = v.asino?.seat === seat, t = fila.posto(seat);
      const cls = ['as-posto', v.turn === seat ? 'turno' : '', v.from === seat && v.turn != null ? 'as-offre' : '', volo && v.turn === seat ? 'prende' : '', salvo(v, seat) ? 'as-salvo' : '', asino ? 'as-asino' : ''].filter(Boolean).join(' ');
      const stato = asino ? targhetta('Asino', { tono: 'errore', voce: 'resta con la carta spaiata: è l’asino' }) : salvo(v, seat) ? targhetta('Salvo', { ico: 'spunta', tono: 'ok' })
        : conta('carte', k, `${carteN(k)} in mano`, { piccola: true, classe: 'as-quante' });
      return `<div class="${cls}${t.classe}" style="${t.stile}" data-k="as-posto-${seat}"><span class="as-targa chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="as-nome chi-nome">${nome(st, seat)}</span>${segniPosto(st, seat)}</span><span class="as-conti conti-riga">${stato}</span></div>`;
    }).join('');
    const sceglie = v.penitenza && (v.passo === 'decisa' || (v.phase === 'penitenza' && !v.passo));
    const corpo = sceglie ? penitenza(st) : v.passo === 'attesa' || v.asino ? finale(st) : mano(st, sel);
    // in due la scena dice già tutto, e sul telefono anche la penitenza (sono tutti salvi tranne l'asino): la fila non serve
    return `<div class="as${seats.length > (me == null ? 4 : 5) ? ' as-tanti' : ''}${n === 2 ? ' as-in-due' : ''}${v.passo ? ` as-passo-${v.passo}` : ''}">
      ${n > 2 && !(sceglie && me != null) ? `<div class="as-giocatori${fila.classe}" style="${fila.stile}">${posti}</div>` : ''}
      ${corpo}${scenaAvvio(st)}${scenaDue(st)}
    </div>`;
  },

  hand(st){
    const v = st.view, me = st.me?.seat;
    if (me == null) return momento(GUARDI);
    const hand = v.hand || [], l = v.last, mio = pesche(st).length > 0, volo = v.passo === 'volo';
    const su = me === v.from && v.ditoCarta ? v.ditoCarta : null;
    const presa = l?.card && l.seat === me && !volo && !su ? l.card : null;   // un segno solo per volta sulla mano
    const carte = hand.map((c) => cardHTML(c, { extra: c === su ? 'as-puntata' : c === presa ? 'as-nuova' : '' })).join('');
    let hint;
    if (v.passo === 'attesa') hint = 'Resta una carta…';
    else if (v.asino?.seat === me) hint = v.phase === 'penitenza' && !v.passo ? 'Sceglie chi si è salvato' : 'Sei l’asino';
    else if (v.phase === 'penitenza' && !v.passo) hint = v.voto == null ? 'Scegli' : 'Hai scelto';
    else if (salvo(v, me)) hint = `<span class="chi-fa">${icona('spunta')}<span class="chi-fa-testo">Sei salvo</span></span>`;
    else hint = mio ? 'Tocca a te' : tocca(st, v.turn);
    // chi dà la carta è l'unico a sapere quale hanno puntato: glielo diciamo, il resto è la sua faccia
    let esito = '';
    if (su) esito = su === v.fissa ? 'Ha il dito sull’asino!' : 'Ha il dito su questa carta';
    else if (l?.card && l.from === me && !mio && !v.asino && v.passo !== 'attesa') esito = `${chiFa(chiDi(st, l.seat), { testo: 'ti ha preso' })}${volo ? '' : mini(l.card)}`;
    const voto = v.phase === 'penitenza' && !v.passo && salvo(v, me)
      ? `<div class="as-scelte" role="group" aria-label="Le penitenze">${v.penitenza.scelte.map((id, k) => `<button class="as-scelta-bt${v.voto === k ? ' as-mia' : ''}" type="button" data-act="vota-${k}"${v.voto == null ? '' : ' disabled'} aria-pressed="${v.voto === k}">${v.voto === k ? icona('spunta') : ''}<span>${esc(Maiuscola(penitenzaLui(id)))}</span></button>`).join('')}</div>` : '';
    // la riga c'è sempre finché ti possono pescare: quando il dito arriva il tavolo non cambia altezza
    const riga = esito || (hand.length && !mio && v.turn != null && v.turn !== me) ? `<p class="as-esito">${esito}</p>` : '';
    return `${momento(hint, { turno: mio || (volo && v.turn === me && !salvo(v, me)) || (!!voto && v.voto == null) })}${voto}${riga}${hand.length ? `<div class="as-mano n${hand.length}${hand.length > 6 ? ' as-fitte' : ''}" role="group" aria-label="Le tue carte">${carte}</div>` : ''}`;
  },

  /** dito-<posizione>: alza quella carta, o la prende se è già alzata · prendi: la carta alzata · vota-<n>: la penitenza.
   *  Finiti gli spostamenti che il tavolo racconta agli altri (PUNTA_MAX), la carta si alza solo qui. */
  act(st, name, sel = null){
    const su = ditoSu(st, sel), prendi = (pos) => pesche(st).find((a) => a.pos === pos) || null;
    if (name === 'prendi') return su == null ? null : prendi(su);
    const v = /^vota-(\d+)$/.exec(String(name));
    if (v) return (st.legal || []).find((a) => a.type === 'vota' && a.k === Number(v[1])) || null;
    const m = /^dito-(\d+)$/.exec(String(name));
    if (!m) return null;
    const pos = Number(m[1]);
    if (!prendi(pos)) return null;
    if (pos === su) return prendi(pos);
    return { action: (st.legal || []).find((a) => a.type === 'punta' && a.pos === pos) || null, sel: { dito: pos, n: st.view.last?.n ?? 0 } };
  },

  result(st){
    const r = st.status.result, me = st.me?.seat, v = st.view, io = me != null && r.loser === me, p = v.penitenza;
    const riga = (s) => `<li${rigaFine({ vince: s !== r.loser, mio: s === me })} aria-label="${voceChi(st, [s])}: ${s === r.loser ? 'asino' : 'salvo'}, ${coppieN(r.pairs[s])}"><span class="fine-chi">${chiRiga(st, [s])}</span>${s === r.loser ? targhetta('Asino', { tono: 'errore' }) : targhetta('Salvo', { ico: 'spunta', tono: 'ok' })}</li>`;
    // la penitenza: la frase per l'asino e, per chi quella non la può fare, un'altra delle tre
    const altra = p?.scelta ? p.scelte.filter((id) => id !== p.scelta).sort((a, b) => p.conti[p.scelte.indexOf(b)] - p.conti[p.scelte.indexOf(a)])[0] : null;
    const paga = p?.scelta ? `<p class="as-paga"><b>${io ? '' : `${nome(st, r.loser)}, `}${io ? esc(Maiuscola(penitenzaTu(p.scelta))) : esc(penitenzaTu(p.scelta))}</b>${altra ? `<span>Se non puoi, ${esc(penitenzaTu(altra))}</span>` : ''}</p>` : '';
    // l'asino muove le orecchie accanto al titolo: è la parte divertente della fine (figurine.js)
    return `${figuraFine('asino')}<h2 class="fine-titolo">${io ? 'Sei l’asino' : `L’asino è ${nome(st, r.loser)}`}</h2>${paga}
      <div class="as-fine"><p class="as-fine-carte"><span class="as-fine-carta as-fine-asino">${mini(r.asino)}<span>La carta dell’asino</span></span>${v.removed ? `<span class="as-fine-carta">${mini(v.removed)}<span>Carta tolta</span></span>` : ''}</p>
      <ol class="fine-punti${colonneFine(r.winners.length + 1)}">${[r.loser, ...r.winners].map(riga).join('')}</ol></div>`;
  },
};
