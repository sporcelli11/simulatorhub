// Scala 40 · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone solo mosse valide.
// table(st, sel): il tavolo comune (TV, e in piccolo sul telefono): giocatori con carte in mano, punti e apertura;
// i giochi calati di tutti, raggruppati per chi li ha calati; tallone e ultima carta del pozzo; a fine mano le carte
// rimaste e i punti. hand(st, sel): la mano sul telefono, i giochi preparati per l'apertura, mazzo e scarto da pescare.
// Pelle «Sul tavolo» (09): pedine, conti a pillola, frasi corte; sul telefono il tuo posto non è al tavolo (i tuoi
// punti e la mano sono nella barra) e le spiegazioni restano sulla TV e nelle regole.
//
// Gesti sulle carte (10 §4, G11; chiavi in apps/hub/src/arrivi.js, come nel Burraco). Pescare: il mazzo
// (data-trascina="mazzo") e lo scarto (data-trascina="pozzo"), sotto la mano al posto dei vecchi pulsanti, si
// trascinano sulle tue carte (data-drop="mano") o si toccano. Giocare: si alzano le carte toccandole e si portano sullo
// spazio «+» del tuo gruppo in tavola (data-drop="nuovo": un gioco nuovo, o prima dell'apertura la sua preparazione),
// su un gioco in tavola (m:<gioco>, attaccare), sul suo jolly (j:<gioco>, prenderlo con la carta vera; se la carta non
// si attacca a quel gioco basta il gioco: il jolly è coperto per metà dalla carta dopo), sul pozzo
// (pozzo: scartare; l'ultima carta chiude). I giochi preparati (data-trascina="prep:<i>") tornano in mano trascinati
// sulle carte o toccati; con 40 punti si apre portandone uno (o i punti, data-trascina="apertura") sul «+», o toccando
// i punti. Se la stessa mossa si fa in più modi (il jolly prima o dopo, l'asso prima del 2 o dopo il re) le carte restano
// alzate con la scelta { carte, su } e sopra la mano compaiono i giochi come verrebbero (data-drop="<su>:<n>").
// Si accende solo ciò che st.legal permette; perché il resto è fermo lo dice il momento (view.vincolo, perche()).
//
// Selezione (sel): le carte alzate, identità separate da virgole ('H7#1,H8#1,J2'); { carte, su } mentre si sceglie
// il modo; 'pozzo' quando si è toccato lo scarto fermo (il momento dice perché); oppure null.
// data-play: l'identità di una carta della mano (la alza o la abbassa), 'pozzo' (lo scarto fermo).
// data-act: tallone · pozzo · apri · avanti · togli|<i>.
// Le carte doppie si riconoscono dalla faccia: la mossa usa la copia che le regole propongono (stesso disegno).
//
// Stampo (creaUI): lo stesso tavolo serve al Ramino (games/ramino/ui.js), che ha le stesse carte, gli stessi giochi e gli
// stessi gesti. Ciò che cambia lo dice la vista (view.soglia: i punti dell'apertura, 0 se è libera, e allora niente
// «Aperto» né «Prepara l’apertura»; view.libere: le carte che si muovono ancora; i giochi preparati con i loro punti) o
// la configurazione (chiavi delle scene, il nome del ramino in mano, la frase del limite). Il default è la Scala 40.
//
// Regia del tavolo (13 §5): all'inizio di ogni mano «Mano 2, comincia Bruno» (livello 2, al centro); «Prende dal pozzo»
// con la carta (livello 2, al pozzo); «Prende il jolly» con la carta messa al suo posto (livello 2, al gioco);
// «Si rimescola il pozzo», o «Ultimo giro» alla seconda rimescolata di fila (livello 2, al tallone); «Apertura»; a fine
// mano, se la partita va avanti, «Esce Bruno» (livello 2) per chi arriva al limite. Ognuna una volta sola e solo finché
// è l'ultima cosa successa. Ai posti la targhetta «1 carta» e, sulla TV, «Mazziere» scritto.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, tocca, daLeCarte, perche, rigaFine, conta, pedina, dettagli, tuoTurno, scena, GUARDI, targhetta, valoreFine, persone, chiRiga, manoN, siVinceA, segniPosto, conSegno, voceChi, comincia as cominciaChi } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { MANO, MAZZO, POZZO, NUOVO, suGioco, sulJolly, variante, leggiChiave, inScelta, facceGruppo } from '../../apps/hub/src/arrivi.js';
const FR52 = { deck: 'fr52' }; // dorso del mazzo francese da 52 (proporzione e colore francesi)
import { cardName } from '../../packages/engine/src/cards.js';
import { face, faceOfAs, isJolly, meldPoints, meldsFrom, UNA_MANO } from './rules.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';

const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const names = (st, seats) => seats.map((s) => esc(nameOf(st, s))).join(', ');
const SYM = { H: '♥', Q: '♦', F: '♣', P: '♠' };
const keyOf = (id) => (isJolly(id) ? 'J' : face(id));
const facesKey = (ids) => ids.map(keyOf).sort().join(',');
/** 'H7' → '7♥', 'H14' → 'A♥' (asso dopo il re). */
export function shortName(as){
  const v = Number(as.slice(1));
  const r = v === 1 || v === 14 ? 'A' : v === 11 ? 'J' : v === 12 ? 'Q' : v === 13 ? 'K' : String(v);
  return `${r}${SYM[as[0]] || ''}`;
}
const longName = (id) => (isJolly(id) ? 'jolly' : cardName(face(id)));
const asName = (as) => `${cardName(faceOfAs(as))}${Number(as.slice(1)) === 14 ? ' (dopo il re)' : ''}`;
const points = (n) => (n === 1 ? '1 punto' : `${n} punti`);
const cardsText = (n) => (n === 1 ? '1 carta' : `${n} carte`);

// le sorgenti che non sono carte della mano: i giochi preparati per l'apertura e i punti dell'apertura
const PREP = 'prep:';
const APERTURA = 'apertura';

/** Le carte alzate: 'id,id' oppure { carte, su } mentre si sceglie il modo; 'pozzo' (lo scarto fermo) non è una carta. */
export const parseSel = (sel) => (inScelta(sel) ? sel.carte.slice() : typeof sel === 'string' && sel !== POZZO ? sel.split(',').filter(Boolean) : []);
const myPool = (v) => { if (v.libere) return v.libere; const st = new Set((v.stage || []).flatMap((m) => m.cards.map((c) => c.id))); return (v.mano || []).filter((id) => !st.has(id)); };
/** I punti dell'apertura (Scala 40: 40; Ramino: 50, oppure 0 se l'apertura è libera). */
const sogliaDi = (v) => v.soglia ?? 40;
const myTurn = (st) => st.me?.seat != null && st.view.turn === st.me.seat && st.view.phase === 'gioca';
const legalOf = (st) => st.legal || [];
const pesca = (st, da) => legalOf(st).find((a) => a.type === 'pesca' && a.da === da) || null;
const togli = (st, i) => legalOf(st).find((a) => a.type === 'togli' && a.i === i) || null;
const apri = (st) => legalOf(st).find((a) => a.type === 'apri') || null;

/** Un gioco calato: carte sovrapposte; sul jolly la carta che rappresenta. drop: punti d'arrivo dei gesti (il gioco, il jolly). */
/** di: il nome di chi l'ha calato, scritto dentro il primo gioco di ognuno; si vede solo sul telefono in verticale, dove
 *  i giochi di tutti stanno in un'unica fila che va a capo (style.css): così il nome non resta mai solo in fondo a una riga.
 *  segno: il segno di una scena che appartiene a questo gioco (il jolly preso), in fondo. */
function meldHTML(m, { drop = false, small = false, di = '', segno = '' } = {}){
  // prova: una carta che chi gioca ha preparato per l'apertura (solo sul suo telefono, games/ramino)
  const cards = m.cards.map((c) => (isJolly(c.id)
    ? `<span class="s4-jolly${c.prova ? ' s4-prova' : ''}"${drop ? ` data-drop="${sulJolly(m.id)}"` : ''}>${cardHTML(c.id)}<span class="s4-vale">${shortName(c.as)}</span></span>`
    : cardHTML(c.id, c.prova ? { extra: 's4-prova' } : undefined))).join('');
  return `<div class="s4-gioco${small ? ' s4-piccolo' : ''}${di ? ' s4-con-nome' : ''}"${drop ? ` data-drop="${suGioco(m.id)}"` : ''} role="group" aria-label="${meldLabel(m)}">${di ? `<span class="s4-di-qui" aria-hidden="true">${esc(di)}</span>` : ''}${cards}${segno}</div>`;
}

/** Il nome di chi ha fatto la mossa sotto una scena: sul suo telefono niente (mai «tu» nelle scene, e il posto è suo). */
const sottoChi = (st, seat) => (st.me?.seat === seat ? '' : nameOf(st, seat));

/**
 * L'avvio della mano (13 §5, livello 2, al centro del tavolo): «Mano 2» e sotto «Comincia Bruno», chi gioca per primo
 * secondo le regole (il posto dopo il mazziere: view.turn, finché nessuno ha mosso). Il segno c'è finché nella mano non
 * è stata fatta nessuna mossa (view.last). Con «una mano sola» solo «Comincia Bruno».
 */
function scenaAvvio(st, c){
  const v = st.view;
  if (v.phase !== 'pesca' || v.last || v.turn == null) return '';
  const comincia = cominciaChi(st, v.turn), chiave = `${c.avvio}-${v.hand}`;
  return v.limit === UNA_MANO ? scena({ livello: 2, titolo: comincia, chiave }) : scena({ livello: 2, titolo: `Mano ${v.hand}`, sotto: comincia, chiave });
}

/** «Prende dal pozzo» (livello 2, al pozzo) con la carta presa (pubblica: era in cima al pozzo), finché è l'ultima mossa. */
function scenaPozzo(st, c){
  const v = st.view, l = v.last;
  if (v.phase !== 'gioca' || l?.type !== 'pesca' || l.da !== 'pozzo' || !l.card) return '';
  return scena({ livello: 2, titolo: 'Prende dal pozzo', sotto: sottoChi(st, l.seat), carte: [l.card], chiave: `${c.segno}-${v.hand}-${l.n}-pozzo` });
}

/** «Prende il jolly» (livello 2, nel gioco da cui l'ha preso) con la carta messa al suo posto, finché è l'ultima mossa. */
function scenaJolly(st, m, c){
  const v = st.view, l = v.last;
  if (v.phase !== 'gioca' || l?.type !== 'sostituisci' || l.meld !== m.id) return '';
  return scena({ livello: 2, titolo: 'Prende il jolly', sotto: sottoChi(st, l.seat), carte: [l.card], chiave: `${c.segno}-${v.hand}-${l.n}-jolly` });
}

/** Il tallone finito (13 §5, livello 2, al tallone): «Si rimescola il pozzo»; alla seconda rimescolata di fila senza giochi
 *  nuovi «Ultimo giro» (view.last.ultimoGiro: al prossimo tallone finito la mano finisce). Finché è l'ultima mossa. */
function scenaRimescola(v, c){
  const l = v.last;
  if (v.phase !== 'pesca' || l?.type !== 'scarta' || !l.rimescola) return '';
  return scena({ livello: 2, titolo: l.ultimoGiro ? 'Ultimo giro' : 'Si rimescola il pozzo', chiave: `${c.segno}-${v.hand}-${l.n}-rimescola` });
}
const meldLabel = (m) => `${m.kind === 'scala' ? 'scala' : 'combinazione'}: ${m.cards.map((c) => shortName(c.as)).join(' ')}`;
/** Un passo dell'apertura preparata (games/ramino): un gioco nuovo, un attacco a un gioco in tavola, una ripresa del jolly. */
const voceLabel = (e) => (e.tipo === 'attacco' ? `attacco: ${shortName(e.as)}` : e.tipo === 'cambio' ? `jolly ripreso con ${[e.card, ...(e.altra ? [e.altra] : [])].map((id) => shortName(face(id))).join(' ')}` : meldLabel(e));
const voceHTML = (e) => (e.tipo === 'attacco' ? meldHTML({ kind: 'scala', cards: [{ id: e.card, as: e.as }] }, { small: true })
  : e.tipo === 'cambio' ? meldHTML({ kind: 'tris', cards: [e.card, ...(e.altra ? [e.altra] : [])].map((id) => ({ id, as: face(id) })) }, { small: true })
  : meldHTML(e, { small: true }));

function lastText(st){
  const l = st.view.last;
  if (!l) return '';
  const who = esc(nameOf(st, l.seat));
  if (l.type === 'pesca') return l.da === 'pozzo' ? `${who} ha preso dal pozzo ${longName(l.card)}.` : `${who} ha pescato dal tallone.`;
  if (l.type === 'apri') return `${who} ha aperto con ${points(l.points)}.`;
  if (l.type === 'cala') return `${who} ha calato un gioco.`;
  if (l.type === 'attacca') return `${who} ha attaccato ${longName(l.card)}${l.owner !== l.seat ? ` a un gioco di ${esc(nameOf(st, l.owner))}` : ''}.`;
  if (l.type === 'sostituisci') return `${who} ha preso il jolly mettendo ${longName(l.card)}${l.altra ? ` e ${longName(l.altra)}` : ''}.`;
  if (l.type === 'scarta') return `${who} ha scartato ${longName(l.card)}.${l.rimescola ? (l.ultimoGiro ? ' Il tallone è finito: si rimescola il pozzo e si fa un tallone nuovo. Se nessuno cala carte, la mano finisce al prossimo turno.' : ' Tallone finito: si rimescola il pozzo.') : ''}`;
  return '';
}

/** Che cosa è successo, scritto sul tavolo accanto al pozzo (non è il momento: quello è nel cassetto e sulla TV). */
function tableText(st, c){
  const v = st.view, s = v.summary;
  if (v.phase === 'pesca' || v.phase === 'gioca') return lastText(st);
  if (!s) return '';
  let text = s.closer != null ? `${esc(nameOf(st, s.closer))} ${c.chiuso(s)}.` : s.stallo ? 'Mano ferma, nessuno può chiudere: si contano le carte in mano.' : 'Tallone e pozzo finiti, nessuno ha chiuso: si contano le carte in mano.';
  if (s.out.length) text += ` ${s.out.length === 1 ? 'Esce' : 'Escono'} ${names(st, s.out)}.`;
  // variante `rientro`: chi ha raggiunto il limite resta, con i punti del più alto tra chi è sotto
  for (const r of s.rientro || []) text += ` ${esc(nameOf(st, r.seat))} rientra a ${r.to}.`;
  if (s.final && s.winners) text += s.winners.length > 1 ? ` Vincono ${names(st, s.winners)}.` : ` Vince ${names(st, s.winners)}.`;
  return text;
}

function summaryHTML(st, c){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const single = v.limit === UNA_MANO;
  const rows = s.hands.map((h, p) => {
    if (!h) return '';
    const closed = s.closer === p;
    const rest = h.length ? h.map((id) => cardHTML(id, { tag: 'span', extra: 'mini-faccia' })).join('') : '<span class="s4-nessuna">nessuna carta</span>';
    const note = closed ? 'ha chiuso' : !s.opened[p] ? (sogliaDi(v) > 0 ? 'non aveva aperto' : 'non aveva calato') : '';
    return `<tr class="${closed ? 's4-chiude' : ''} ${s.out.includes(p) ? 's4-esce' : ''}"><th scope="row">${esc(nameOf(st, p))}<small>${note}</small></th>
      <td class="s4-resto">${rest}</td><td class="s4-num">${closed ? '0' : `+${s.points[p]}`}</td>${single ? '' : `<td class="s4-num"><b>${s.scores[p]}</b>${s.out.includes(p) ? '<small>fuori</small>' : ''}${(s.rientro || []).some((r) => r.seat === p) ? '<small>rientra</small>' : ''}</td>`}</tr>`;
  }).join('');
  // chi arriva al limite ed esce (13 §5, livello 2), se la partita va avanti: «Esce Bruno», «Escono Bruno e Carla», sulla
  // riga del primo (summary.out); dopo la scena della chiusura, che è più importante. All'ultima mano niente: dopo c'è la fine
  const esce = v.phase === 'riepilogo' && !s.final && s.out.length
    ? scena({ livello: 2, titolo: `${s.out.length === 1 ? 'Esce' : 'Escono'} ${s.out.map((p) => nameOf(st, p)).join(' e ')}`, chiave: `${c.segno}-${s.hand}-esce` }) : '';
  // in vista chi ha chiuso e i punti di ognuno; la tabella con le carte rimaste nei dettagli (aperti sulla TV)
  const chi = s.hands.map((h, p) => (h ? `<li class="${s.closer === p ? 's4-chiude' : ''}"><span class="chi-nome">${persone(st, [p])}</span>${s.closer === p ? targhetta('Chiude', { ico: 'spunta', tono: 'ok' }) : conta('punti', `+${s.points[p]}`, `${points(s.points[p])} in questa mano`)}${p === s.out[0] ? esce : ''}</li>` : '')).join('');
  // la chiusura (13 §5, livello 3) si annuncia sul riepilogo della mano; se chiude la partita c'è già la fine (livello 4)
  const chiude = v.phase === 'riepilogo' && s.closer != null ? scena({ livello: 3, titolo: s.inMano ? c.inMano : 'Chiusura', figura: 'stelle', sotto: st.me?.seat === s.closer ? '' : nameOf(st, s.closer), chiave: `${c.segno}-${s.hand}-chiusura` }) : '';
  return `<div class="s4-riepilogo">${chiude}<h3>Mano ${s.hand}</h3><ul class="s4-smazzata">${chi}</ul>
    ${dettagli('Punti', `<table class="s4-conti"><thead><tr><th></th><th scope="col">Carte rimaste</th><th scope="col">Mano</th>${single ? '' : `<th scope="col">Totale (${c.limite(v)} ${v.limit})</th>`}</tr></thead><tbody>${rows}</tbody></table>`)}</div>`;
}

/** Le mosse valide che corrispondono alle carte alzate: giochi (nuovi o preparati), attacchi, sostituzioni, scarto. */
function mosseDi(st, ids){
  const legal = legalOf(st);
  const k = facesKey(ids);
  const groups = ids.length >= 3 ? legal.filter((a) => (a.type === 'prepara' || a.type === 'cala') && facesKey(a.cards) === k) : [];
  const one = ids.length === 1 ? keyOf(ids[0]) : null;
  const attach = one ? legal.filter((a) => a.type === 'attacca' && keyOf(a.card) === one) : [];
  // la ripresa del jolly con una carta, o nel tris di 3 del Ramino con le due che mancano (card e altra)
  const subst = ids.length <= 2 ? legal.filter((a) => a.type === 'sostituisci' && facesKey([a.card, ...(a.altra ? [a.altra] : [])]) === k) : [];
  const discard = one ? legal.find((a) => a.type === 'scarta' && keyOf(a.card) === one) || null : null;
  return { groups, attach, subst, discard };
}

/**
 * Le mosse delle carte alzate su un punto d'arrivo: «nuovo», m:<gioco>, j:<gioco>, «pozzo». Con la variante
 * (<chiave>:<n>, quando le mosse sono più di una) solo l'n-esima. md: mosseDi già calcolato.
 * Il gioco a cui la carta non si attacca ma di cui può prendere il jolly vale come il suo jolly: nel gioco il jolly è
 * coperto per metà dalla carta dopo, e il tocco (o il dito) sul resto del gioco deve arrivare lo stesso.
 */
function mosseSu(st, ids, chiave, md = mosseDi(st, ids)){
  const k = leggiChiave(chiave);
  if (!k) return [];
  const sulGioco = k.su === 'gioco' && md.attach.filter((a) => a.meld === k.id);
  const tutte = k.su === NUOVO ? md.groups : sulGioco ? (sulGioco.length || k.come != null ? sulGioco : md.subst.filter((a) => a.meld === k.id))
    : k.su === 'jolly' ? md.subst.filter((a) => a.meld === k.id) : k.su === POZZO && md.discard ? [md.discard] : [];
  if (k.come == null) return tutte;
  const a = tutte.length > 1 ? tutte[Number(k.come)] : null;
  return a ? [a] : [];
}

/** Una variante da toccare (o su cui portare le carte): il gioco come verrebbe, in piccolo, senza parole. */
function varianteHTML(st, a, chiave){
  let m, label;
  if (a.type === 'attacca'){
    const g = st.view.melds.find((x) => x.id === a.meld);
    const c = { id: a.card, as: a.as };
    const prima = g.kind === 'scala' && Number(a.as.slice(1)) < Number(g.cards[0].as.slice(1));
    m = { ...g, cards: prima ? [c, ...g.cards] : [...g.cards, c] };
    label = `Attacca ${isJolly(a.card) ? 'il jolly come ' : ''}${asName(a.as)}${Number(a.as.slice(1)) === 1 ? ' (prima del 2)' : ''}`;
  } else {
    // un gioco nuovo con il jolly: le carte nell'ordine in cui le regole lo calano (meldsFrom), il jolly al suo posto
    const jollyDi = (x) => x.cards.find((c) => isJolly(c.id))?.as || null;
    m = meldsFrom(a.cards).find((x) => x.cards.map((c) => c.id).join() === a.cards.join() && jollyDi(x) === a.jolly)
      || { kind: 'tris', cards: a.cards.map((id) => ({ id, as: isJolly(id) ? a.jolly : face(id) })) };
    label = `${a.type === 'prepara' ? 'Prepara' : 'Cala'}: ${m.cards.map((c) => shortName(c.as)).join(' ')}`;
  }
  return `<button class="s4-variante" type="button" data-drop="${chiave}" aria-label="${label}">${facceGruppo(meldHTML(m, { small: true }))}</button>`;
}

/** Chi ha una carta sola in mano mentre si gioca (non chi è fuori). */
const unaCarta = (v, p) => (v.phase === 'pesca' || v.phase === 'gioca') && !v.out[p] && v.handCounts[p] === 1;

/** I posti: pedina e nome, carte in mano e punti a pillola, «Aperto» quando ha aperto. Sul telefono il tuo non c'è. */
function players(st){
  const v = st.view, me = st.me?.seat;
  return Array.from({ length: v.seats }, (_, p) => p).filter((p) => p !== me).map((p) => {
    const out = v.out[p];
    // lo stato in una targhetta (parola e tono fisso): fuori dalla partita, ha aperto; il mazziere con la sua icona
    const status = out ? targhetta('Fuori') : v.opened[p] && sogliaDi(v) > 0 ? targhetta('Aperto', { ico: 'spunta', tono: 'ok', voce: 'Aperto', classe: 's4-stato-aperto' }) : '';
    const score = v.limit === UNA_MANO || !v.scores[p] ? '' : conta('punti', v.scores[p], points(v.scores[p]), { piccola: true, classe: 's4-punti' });   // R12: solo se più di 0
    // «1 carta» (tono attenzione) a chi ne ha una sola mentre si gioca: al prossimo turno può chiudere
    const una = unaCarta(v, p) ? targhetta('1 carta', { tono: 'attenzione', classe: 's4-una' }) : '';
    return `<div class="t-posto s4-posto${v.turn === p ? ' turno' : ''}${out ? ' s4-fuori' : ''}">
      <span class="s4-chi chi${conSegno(st, p)}">${pedina(st, p)}<span class="s4-nome chi-nome">${esc(nameOf(st, p))}</span>${segniPosto(st, p)}</span>
      ${p === v.dealer && !out ? targhetta('Mazziere', { ico: 'mazziere', tono: 'attenzione', voce: 'Mazziere', classe: 's4-ruolo' }) : ''}
      <span class="conti-riga">${out ? '' : conta('carte', v.handCounts[p], `${cardsText(v.handCounts[p])} in mano`, { piccola: true, classe: 's4-carte' })}${score}</span>
      ${status}${una}
    </div>`;
  }).join('');
}

/**
 * Sulla TV niente scorre: i giochi in tavola devono stare nel panno (audit visivo del 10/12, punto 6: in sei uscivano in
 * basso). Qui si stima, con le misure di style.css su uno schermo 16:9 (in px a 1920×1080), quanto posto resta sotto la
 * fila dei posti e quante righe servono ai gruppi; si prende la carta più grande che ci sta, su una colonna di gruppi o
 * su due. Sul telefono queste misure non contano (i giochi lì scorrono dentro la loro area).
 * → { k: quanto è larga la carta rispetto a quella del tavolo (--s4-k), col: colonne di gruppi }
 */
const MISURE_TV = [0.72, 0.64, 0.56, 0.5, 0.46, 0.42, 0.38, 0.34, 0.31, 0.28, 0.26].flatMap((k) => [[1, k], [2, k]]);
export function misuraTV(v, owners, nomi = []){
  const n = v.seats;
  const stato = (p) => (v.out[p] || (v.opened[p] && sogliaDi(v) > 0) ? 49 : 0);
  // sulla TV (style.css, «TV, letta da lontano») il posto è basso: pedina e nome 100, sotto le pillole senza parola 79,
  // sotto ancora il segno dello stato 49 quando non sta accanto alle pillole (da quattro in su). La regia del 13/12 ci
  // aggiunge «Mazziere» scritto e la targhetta «1 carta»: da quattro in su stanno nella riga dello stato, e se ci sono
  // tutte e due la riga diventa due; in due e in tre «1 carta» può andare a capo (stima prudente: carte più piccole)
  const una = (p) => (unaCarta(v, p) ? 1 : 0), mazziere = (p) => (p === v.dealer && !v.out[p] ? 1 : 0);
  const posto = (p) => 100 + 79 + (n >= 4 ? Math.max(stato(p) ? 1 : 0, mazziere(p) + una(p)) * 49 : una(p) * 49);
  const fila = Math.max(...Array.from({ length: n }, (_, p) => posto(p)));
  const alto = 773 - fila - 8;
  const gruppi = owners.map((p) => v.melds.filter((m) => m.owner === p).map((m) => m.cards.length)).filter((g) => g.length);
  if (!gruppi.length) return { k: 0.56, col: 1 };
  for (const [col, k] of MISURE_TV){
    const c = 183.6 * k, largo = col === 1 ? 1246 : 534;
    const alti = gruppi.map((g) => {
      let righe = 1, x = 0;
      for (const carte of g){
        const w = c * (1 + 0.38 * (carte - 1));
        if (x && x + 16 + w > largo){ righe++; x = w; } else x += (x ? 16 : 0) + w;
      }
      return righe * 1.9 * c + (righe - 1) * 6;
    });
    let tot = 0, file = 0;
    for (let i = 0; i < alti.length; i += col){ tot += Math.max(...alti.slice(i, i + col)); file++; }
    if (tot + (file - 1) * 13 <= alto) return { k, col };
  }
  return { k: 0.26, col: 2 };
}

/** La configurazione della Scala 40 (il default dello stampo). */
export const SCALA40 = Object.freeze({
  avvio: 'scala-40-avvio',                                           // chiave della scena d'avvio della mano
  segno: 's4',                                                       // prefisso delle chiavi delle altre scene
  inMano: 'In mano!',                                                // la scena della chiusura in mano
  chiuso: (s) => `ha chiuso${s.inMano ? ' in mano: punti doppi' : ''}`,   // la frase sul tavolo a fine mano
  limite: () => 'si esce a',                                         // la frase del limite di punti
});

export function creaUI(cfg = {}){
  const c = { ...SCALA40, ...cfg };
  return {
  /** Il momento della TV (tv.js): di chi è il turno e che cosa deve fare (pescare, poi calare o scartare); il riepilogo
   *  della mano. */
  moment(st){
    const v = st.view;
    if (v.phase === 'pesca') return `${tocca(st, v.turn)} <small>pesca</small>`;
    if (v.phase === 'gioca') return `${tocca(st, v.turn)} <small>cala o scarta</small>`;
    if (v.phase === 'riepilogo') return `Fine della mano <small>${daLeCarte(st)}</small>`;
    return '';
  },

  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** Sul telefono in verticale tutto in uno schermo (partita.js) mentre si pesca e si gioca; il riepilogo
   *  della mano torna al tavolo che scorre. */
  compatto: (st) => st.view?.phase === 'pesca' || st.view?.phase === 'gioca',

  /** I tuoi conti nella barra (09 §4): i tuoi punti (quando ci sono) e a che mano si è. */
  conti(st){
    const v = st.view, p = v.scores[st.me.seat];
    if (v.limit === UNA_MANO) return '';
    return (p ? conta('punti', p, points(p)) : '') + conta('giro', v.hand, `Mano ${v.hand}, ${c.limite(v)} ${v.limit}`, { parola: 'mano', prima: true });
  },

  /** A che punto è la partita, sulla TV (tv.js): la mano e il limite; con «una mano sola» solo quello. */
  avanza(st){
    const v = st.view;
    return v.limit === UNA_MANO ? ['<span class="avanza-traguardo">Una mano sola</span>'] : [manoN(v.hand), siVinceA(v.limit, c.limite(v))];
  },

  table(st){
    const v = st.view, n = v.seats, me = st.me?.seat;
    // i punti d'arrivo dei gesti ci sono solo sul telefono di chi è di turno, mentre gioca: i giochi in tavola (e il loro
    // jolly), il pozzo e lo spazio «+» nel proprio gruppo, che sul telefono viene per primo (si raggiunge sempre)
    const mio = myTurn(st);
    const owners = me != null ? [me] : [];
    for (const m of v.melds) if (!owners.includes(m.owner)) owners.push(m.owner);
    // l'apertura (13 §5, livello 2) si annuncia accanto ai giochi di chi ha aperto
    const apre = (p) => (v.last?.type === 'apri' && v.last.seat === p ? scena({ livello: 2, titolo: 'Apertura', sotto: st.me?.seat === p ? '' : nameOf(st, p), chiave: `${c.segno}-${v.hand}-${v.last.n}-apri` }) : '');
    const groups = owners.map((p) => {
      const giochi = v.melds.filter((m) => m.owner === p).map((m, i) => meldHTML(m, { drop: mio, di: i ? '' : nameOf(st, p), segno: scenaJolly(st, m, c) })).join('')
        + (mio && p === me ? `<button class="s4-nuovo" type="button" data-drop="${NUOVO}" aria-label="${v.opened[me] || !sogliaDi(v) ? 'Nuovo gioco' : 'Prepara l’apertura'}">${icona('piu')}</button>` : '');
      return giochi ? `<div class="s4-gruppo">${apre(p)}<span class="s4-di">${esc(nameOf(st, p))}</span><div class="s4-giochi">${giochi}</div></div>` : '';
    }).join('');
    const pozzo = v.pozzo ? cardHTML(v.pozzo) : '<span class="s4-vuoto"></span>';
    const conto = !!v.summary && (v.phase === 'riepilogo' || v.phase === 'over');
    const centre = conto ? summaryHTML(st, c)
      : `<div class="s4-calate" data-scorre data-entra=".4" role="group" aria-label="Giochi calati">${groups || '<p class="s4-niente">Nessun gioco</p>'}${scenaAvvio(st, c)}</div>`;
    const d = misuraTV(v, owners, Array.from({ length: n }, (_, p) => nameOf(st, p)));
    return `<div class="s4 s4-n${n}${d.col > 1 ? ' s4-col2' : ''}${conto ? ' s4-conto' : ''}"${conto ? ' data-lettura' : ''} style="--s4-k:${d.k}">
      <div class="s4-giocatori">${players(st)}</div>
      <div class="s4-centro">
        ${centre}
        <div class="s4-lato" data-entra=".35">
          <div class="s4-mazzi">
            <div class="s4-mazzo">${v.talloneCount ? backHTML(FR52) : '<span class="s4-vuoto"></span>'}<span class="s4-mazzo-dati"><span class="s4-nome-mazzo">Tallone</span>${conta('mazzo', v.talloneCount, `${cardsText(v.talloneCount)} nel tallone`, { piccola: true })}</span>${scenaRimescola(v, c)}</div>
            <div class="s4-mazzo s4-pozzo"${mio ? ` data-drop="${POZZO}" role="group" aria-label="Pozzo: scarta"` : ''}>${pozzo}<span class="s4-mazzo-dati"><span class="s4-nome-mazzo">Pozzo</span></span>${scenaPozzo(st, c)}</div>
          </div>
          ${tableText(st, c) ? `<p class="s4-ultima">${tableText(st, c)}</p>` : ''}
        </div>
      </div>
    </div>`;
  },

  hand(st, sel){
    const v = st.view, seat = st.me?.seat, legal = legalOf(st);
    if (seat == null) return `${momento(GUARDI, { alto: true })}${azioni()}`;
    if (v.out[seat] && v.phase !== 'riepilogo') return `${momento('Sei fuori')}${azioni()}`;
    const can = (type) => legal.some((a) => a.type === type);
    const turn = myTurn(st);
    const pool = myPool(v);
    const ids = turn ? parseSel(sel).filter((id) => pool.includes(id)) : [];
    // la mano in due file al massimo (10 §2): oltre 7 carte metà per fila; se una fila non sta, la mano scorre di lato
    const cardOf = (id) => (turn
      ? cardHTML(id, { tag: 'button', extra: [ids.includes(id) ? 'scelta' : '', id === v.must ? 's4-presa' : ''].filter(Boolean).join(' '), attrs: `type="button" data-play="${id}" aria-pressed="${ids.includes(id)}"` })
      : cardHTML(id));
    const half = pool.length > 7 ? Math.ceil(pool.length / 2) : pool.length;
    const righe = `<div class="s4-mano"><div class="s4-righe">${[pool.slice(0, half), pool.slice(half)].filter((f) => f.length)
      .map((f) => `<div class="s4-fila">${f.map(cardOf).join('')}</div>`).join('')}</div></div>`;
    // nel tuo turno le tue carte sono il punto d'arrivo del mazzo, dello scarto e dei giochi preparati che si riprendono
    const cardsRow = v.turn === seat && (v.phase === 'pesca' || v.phase === 'gioca') ? `<div class="s4-mie" data-drop="${MANO}">${righe}</div>` : righe;
    let hint = '', btns = [], extra = '', scelte = '', go = false;

    if (v.phase === 'riepilogo'){
      const s = v.summary, mine = s.points[seat];
      // i punti della mano in una pillola con il segno e la parola, accanto a che cosa vogliono dire
      const segnati = conta('punti', `+${mine}`, `Ti segni ${points(mine)}`, { classe: 'conta-momento' });
      hint = s.final && s.winners?.includes(seat) ? 'Hai vinto!' : s.closer === seat ? 'Hai chiuso!' : v.out[seat] ? `Sei fuori${segnati}` : `Ti segni${segnati}`;
      if (can('avanti')){ go = true; btns = [`<button class="btn" type="button" data-act="avanti">${s.final ? 'Classifica' : `${icona('mazziere')}Dai le carte`}</button>`]; }
      else hint += `<small>${daLeCarte(st)}</small>`;
      return `${momento(hint, { turno: go, alto: true })}${azioni(btns)}`;
    }
    if (v.turn !== seat) hint = tocca(st, v.turn);
    else if (v.phase === 'pesca'){
      go = true; hint = tuoTurno();
      const poz = pesca(st, 'pozzo');
      const scarto = v.pozzo ? facceGruppo(cardHTML(v.pozzo, { tag: 'span' })) : '';
      // il mazzo e lo scarto sotto la mano: si trascinano sulle carte o si toccano (10 §4). Lo scarto fermo
      // (view.vincolo) c'è lo stesso, tratteggiato, e un tocco fa dire al momento perché (come le carte ferme, B5); la
      // frase resta nell'etichetta, così sul telefono non si legge a ogni turno (09 §2.5)
      const pile = (pesca(st, 'tallone') ? `<button class="s4-pila" type="button" data-trascina="${MAZZO}" data-act="tallone" aria-label="Pesca dal tallone">${backHTML(FR52)}</button>` : '')
        + (poz ? `<button class="s4-pila" type="button" data-trascina="${POZZO}" data-act="pozzo" aria-label="Prendi lo scarto: ${longName(v.pozzo)}">${scarto}</button>`
          : v.pozzo && v.vincolo ? `<button class="s4-pila s4-fermo" type="button" data-play="pozzo" aria-pressed="${sel === POZZO}" aria-label="Prendi lo scarto: ${esc(v.vincolo)}">${scarto}</button>` : '');
      if (pile) btns = [`<div class="s4-pesca">${pile}</div>`];
      if (v.vincolo && (poz || sel === POZZO)) hint += `<small>${esc(v.vincolo)}</small>`;
    } else {
      go = true;
      const md = mosseDi(st, ids);
      const { groups, attach, subst, discard } = md;
      const stage = v.stage || [];
      if (!v.opened[seat] && stage.length){
        // l'apertura che si prepara: i punti fatti su 40 con l'icona (la regola la dice già il momento) e i giochi
        // preparati, che si riprendono in mano trascinandoli sulle carte o toccandoli; con 40 punti i punti si toccano (o
        // si portano sul «+», come i giochi) per aprire
        const pronta = can('apri'), soglia = sogliaDi(v);
        const punti = `${icona('punti')}<b>${v.stagePoints}</b> <span class="s4-di">di ${soglia}</span> <span class="s4-punti-parola">punti</span>`;
        // sotto i 40 punti «apri» è valido solo per chiudere in mano (variante `inManoSotto40`): lo dice l'etichetta
        const testa = pronta ? `<button class="s4-apri" type="button" data-trascina="${APERTURA}" data-act="apri" aria-label="${v.stagePoints < soglia ? 'Apri e chiudi in mano' : 'Apri'}: cala i giochi, ${points(v.stagePoints)}">${punti}</button>`
          : `<p role="img" aria-label="Apertura: ${v.stagePoints} punti su ${soglia}${v.options?.aperturaSenzaJolly ? ', senza jolly' : ''}">${punti}</p>`;
        // ogni passo con i suoi punti: un gioco, e nel Ramino anche un attacco o una ripresa del jolly (e.punti, dalla vista)
        extra = `<div class="s4-apertura${pronta ? ' s4-pronta' : ''}">${testa}${stage.map((e, i) => { const pt = e.punti ?? meldPoints(e); return `<div class="s4-preparato">${togli(st, i)
          ? `<button class="s4-prep" type="button" data-trascina="${PREP}${i}" data-act="togli|${i}" aria-label="Rimetti in mano: ${voceLabel(e)}">${voceHTML(e)}</button>`
          : voceHTML(e)}${conta('punti', pt, points(pt), { piccola: true })}</div>`; }).join('')}</div>`;
      }
      // la stessa mossa in più modi: le carte restano alzate e sopra la mano ci sono i giochi come verrebbero
      const scelta = inScelta(sel) && ids.length === sel.carte.length ? mosseSu(st, ids, sel.su, md) : [];
      if (scelta.length > 1) scelte = `<div class="s4-varianti" role="group" aria-label="Scegli come">${scelta.map((a, i) => varianteHTML(st, a, variante(sel.su, i))).join('')}</div>`;
      // perché qualcosa è fermo (lo scarto, la carta da usare subito, l'apertura da 40) lo dicono le regole: view.vincolo
      const mosse = groups.length || attach.length || subst.length || discard;
      if (scelte) hint = 'Scegli come';
      else if (!ids.length || mosse) hint = v.vincolo ? `${tuoTurno()} <small>${esc(v.vincolo)}</small>` : tuoTurno();
      else if (ids.length === 1) hint = perche(st);
      else hint = ids.length === 2 ? 'Servono almeno 3 carte' : 'Né scala né tris';
    }
    return `${momento(hint, { turno: go, alto: true })}${scelte}<div class="mano-scorre s4-zona" data-entra=".7">${cardsRow}${extra}</div>${azioni(btns)}`;
  },

  /** Tocco su una carta della mano: la alza o la abbassa (la scelta di un modo si chiude). 'pozzo': lo scarto fermo. */
  tap(st, key, sel){
    key = String(key);
    // lo scarto fermo nella pesca: il tocco fa dire al momento perché (un secondo tocco lo richiude)
    if (key === POZZO) return { sel: st.view.phase === 'pesca' && st.view.turn === st.me?.seat && sel !== POZZO ? POZZO : null };
    if (!myTurn(st)) return { sel: null };
    const pool = myPool(st.view);
    const ids = parseSel(sel).filter((id) => pool.includes(id));
    if (!pool.includes(key)) return { sel: ids.join(',') || null };
    const next = ids.includes(key) ? ids.filter((id) => id !== key) : [...ids, key];
    return { sel: next.join(',') || null };
  },

  /** Che cosa tenere della scelta dopo un aggiornamento: le carte ancora in mano, e la scelta del modo se è ancora aperta. */
  keep(st, sel){
    if (!myTurn(st)) return null;
    const pool = myPool(st.view);
    const ids = parseSel(sel).filter((id) => pool.includes(id));
    if (!ids.length) return null;
    if (inScelta(sel) && ids.length === sel.carte.length && mosseSu(st, ids, sel.su).length > 1) return { carte: ids, su: sel.su };
    return ids.join(',');
  },

  /** Le carte alzate (gesti.js): si trascinano insieme e accendono i punti d'arrivo. */
  alzate: parseSel,

  /**
   * Gesti (10 §3): dove possono andare le carte alzate (o il mazzo, lo scarto, un gioco preparato, i punti
   * dell'apertura). Solo ciò che st.legal permette; le varianti (<chiave>:<n>) si accendono quando sono disegnate.
   */
  bersagli(st, carte){
    if (carte.length === 1){
      const k = String(carte[0]);
      if (k === MAZZO) return pesca(st, 'tallone') ? [MANO] : [];
      if (k === POZZO) return pesca(st, 'pozzo') ? [MANO] : [];
      if (k === APERTURA) return apri(st) ? [NUOVO] : [];
      if (k.startsWith(PREP)) return [...(togli(st, Number(k.slice(PREP.length))) ? [MANO] : []), ...(apri(st) ? [NUOVO] : [])];
    }
    const md = mosseDi(st, carte);
    const out = [];
    const con = (chiave) => {
      const n = mosseSu(st, carte, chiave, md).length;
      if (n) out.push(chiave);
      if (n > 1) for (let i = 0; i < n; i++) out.push(variante(chiave, i));
    };
    con(NUOVO);
    for (const m of new Set([...md.attach, ...md.subst].map((a) => a.meld))) con(suGioco(m));
    for (const m of new Set(md.subst.map((a) => a.meld))) con(sulJolly(m));
    con(POZZO);
    return out;
  },

  /**
   * Le carte lasciate su un punto d'arrivo (o il punto toccato con le carte alzate): { action, sel } se la mossa è una;
   * { sel: { carte, su } } se si fa in più modi (si sceglie la variante); null altrove (tornano in mano).
   */
  lascia(st, carte, chiave, sel){
    const k = String(chiave);
    const fatto = (action) => {
      // le altre carte alzate (se se n'è trascinata una che non lo era) restano alzate
      const resto = parseSel(sel).filter((id) => !carte.includes(id));
      return action ? { action, sel: resto.join(',') || null } : null;
    };
    if (carte.length === 1){
      const c = String(carte[0]);
      if (c === MAZZO) return k === MANO ? fatto(pesca(st, 'tallone')) : null;
      if (c === POZZO) return k === MANO ? fatto(pesca(st, 'pozzo')) : null;
      if (c === APERTURA || c.startsWith(PREP)){
        if (k === NUOVO) return fatto(apri(st));
        return k === MANO && c.startsWith(PREP) ? fatto(togli(st, Number(c.slice(PREP.length)))) : null;
      }
    }
    const mosse = mosseSu(st, carte, k);
    if (mosse.length === 1) return fatto(mosse[0]);
    if (mosse.length > 1) return { sel: { carte: carte.slice(), su: k } };
    return null;
  },

  /** I tocchi che non sono carte: pescare (tallone, pozzo), aprire, riprendere un gioco preparato, dare le carte. */
  act(st, name){
    const [type, a1] = String(name).split('|');
    if (type === 'tallone' || type === 'pozzo') return pesca(st, type);
    if (type === 'apri') return apri(st);
    if (type === 'avanti') return legalOf(st).find((a) => a.type === 'avanti') || null;
    if (type === 'togli') return togli(st, Number(a1));
    return null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const title = r.draw ? `Parità: ${names(st, r.winners)}` : me != null && r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nameOf(st, r.winners[0]))}`;
    const n = (p) => (r.single ? r.points[p] : r.scores[p]);
    const val = (p) => (r.single ? `${points(r.points[p])} in mano` : points(r.scores[p]));
    // i punti con la stella e la parola (09 §2.3, 14 §1); per chi legge con la voce, la riga dice «Anna: 12 punti»; le mani
    // giocate a pillola, la regola che conta in parole
    const nota = r.single ? 'Vince chi chiude' : `${conta('giro', r.hands, `Dopo ${r.hands === 1 ? 'una mano' : `${r.hands} mani`}`, { piccola: true })} <span>Vince chi ha meno punti</span>`;
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><p class="s4-fine-nota">${nota}</p>
      <ol class="fine-punti">${r.ranking.map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === me })} aria-label="${voceChi(st, [p])}: ${val(p)}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valoreFine(n(p))}</li>`).join('')}</ol>`;
  },
  };
}

export default creaUI();
