// Cucù · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): tutti i giocatori in griglia (fino a 20, leggibili da
// lontano), le vite a pillola, chi tocca, i re mostrati, la scoperta finale (pelle «Sul tavolo», 09). Sul telefono il
// tuo posto non c'è: le tue vite e la mano sono nella barra (conti), la tua carta nella mano. hand(): la propria carta
// e due pulsanti grandi, senza frasi di spiegazione (stanno nelle regole). Le vite sono segnalini senza alcun valore.
// Al tuo turno ci sono due pulsanti chiari: «Sto» e «Cambio» (per il mazziere «Sto» e «Pesco»), con una riga che dice
// con chi cambi; sopra, la riga del giro dice da chi ricevi e a chi dai («Elena › Tu › Bruno»). Fino all'11/12/2026 i
// pulsanti non c'erano (10 §4, solo gesti): l'utente, giocando, non capiva come stare o cambiare. I gesti restano: la
// tua carta si trascina **sul posto del vicino** per scambiarla (punto d'arrivo posto:<n> nel tavolo); un tocco la alza
// e accende il vicino, un secondo tocco la tiene. Il mazziere trascina il mazzo sulla sua carta (punto d'arrivo «mia»),
// o la carta sul mazzo, o tocca il mazzo.
// Valori di data-act: tengo («Sto»), scambio («Cambio»), mazzo («Pesco» e il mazzo), avanti, giratutte («Gira tutte»);
// gira resta per la tastiera e le prove. Scelta: la tua carta.
// Fine della mano (opzione `girata` di rules.js, 13 §10 n. 5 e §11): le carte che si scoprono fanno un giro vero sul
// posto (rotateY), una dopo l'altra in ordine di gioco (giroCarte, frames). Con «Ognuno gira la sua» c'è la fase
// 'girata': la tua carta si tocca o si trascina sul tavolo (punto d'arrivo «tavolo», anche il lancio in alto) e si
// gira; chi fa le mosse di servizio ha anche «Gira tutte» (per chi non c'è). Tutto dalle mosse valide.
// Regia del tavolo (13 §5, 13/12): lo scambio appena fatto si legge al posto di chi riceve («Scambia con Anna», livello
// 2); il re pescato dal mazziere («Re dal mazzo») e il re del mazziere che chiude la mano («Il mazziere ha il re»),
// livello 2; alla scoperta, dopo l'ultima carta girata, «La più bassa» con il nome e la carta (livello 3), poi «Fuori»
// (livello 2, in coda); a pari all'ultima vita «Si rigioca». Ognuna una volta sola e solo finché è l'ultima cosa
// successa. Chi ha una vita sola ha la targhetta «Ultima vita». Nessuna scena per «Tiene».
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, prossimaMano, azioni, evento, rigaFine, conta, contaParola, pedina, toccoCarta, GUARDI, targhetta, valoreFine, chiFa, chi as chiDi, chiRiga, manoN, segniPosto, conSegno, voceChi, scena } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { TAVOLO, DROP_TAVOLO } from '../../apps/hub/src/arrivi.js';
import { durata } from '../../apps/hub/src/motion.js';
import { postiTondi, puntoTondo, stileTondo } from '../../apps/hub/src/tondo.js';
import { figurinaUnaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { fuoco, colonneFine } from '../../apps/hub/src/fuoco.js';
import { rankOf, cardName } from '../../packages/engine/src/cards.js';
import { FRASI_MORTO } from './rules.js';
import { arena } from '../../apps/hub/src/arene.js';

const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const names = (st, seats) => seats.map((s) => esc(nameOf(st, s))).join(', ');
/** «Anna», «Anna e Bruno», «Anna, Bruno e Carla»: i nomi di più posti per le scene (testo semplice). */
const elenco = (st, seats) => { const l = seats.map((p) => nameOf(st, p)); return l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}` : l[0] || ''; };
const RANK = ['', 'l’asso', 'il 2', 'il 3', 'il 4', 'il 5', 'il 6', 'il 7', 'il fante', 'il cavallo', 'il re'];
const livesText = (n) => (n === 1 ? '1 vita' : `${n} vite`);
/** La carta con il seme, per la riga sotto la tua carta: «il 7 di denari», «l’asso di coppe», «il re di bastoni». */
const nomeCarta = (card) => `${RANK[rankOf(card)]} di ${cardName(card).split(' di ')[1]}`;
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const can = (st, type) => (st.legal || []).some((a) => a.type === type);
// i punti dei gesti (gesti.js): il posto di un giocatore, il mazzo del mazziere, la propria carta
export const POSTO = 'posto:';
export const MAZZO = 'mazzo';
export const MIA = 'mia';
const mossa = (st, type) => (st.legal || []).find((a) => a.type === type) || null;
/** Le mosse che si fanno con la carta: tenerla, scambiarla con il vicino, cambiarla con il mazzo. */
const mosseCarta = (st) => (st.legal || []).filter((a) => a.type === 'tengo' || a.type === 'scambio' || a.type === 'mazzo');
/** La tua carta, se ci si può fare qualcosa: nel tuo turno del giro, o nella girata finché non l'hai girata. */
const cartaMia = (st) => (st.view?.card && (mossa(st, 'tengo') || mossa(st, 'gira')) ? st.view.card : null);
/** Gesti (10 §3): la tua carta va sul posto del vicino (scambio) o sul mazzo (mazziere); il mazzo va sulla tua carta.
 *  Nella girata la tua carta va sul tavolo (o si lancia in alto): si gira. */
function bersagli(st, carte){
  if (carte.length !== 1) return [];
  const mia = cartaMia(st), v = st.view;
  if (carte[0] === MAZZO) return mia && mossa(st, 'mazzo') ? [MIA] : [];
  if (!mia || carte[0] !== mia) return [];
  if (mossa(st, 'gira')) return [TAVOLO];
  if (mossa(st, 'scambio') && v.next != null) return [`${POSTO}${v.next}`];
  if (mossa(st, 'mazzo')) return [MAZZO];
  return [];
}
/** Il tetto della girata a fine mano (13 §11): anche in 20 l'ultima carta ha finito di girarsi entro 2,8 s. */
export const GIRO_MAX = 2800;
/**
 * Le carte che si girano con questo aggiornamento (13 §10 n. 5, §11): quelle che su questo schermo erano coperte e ora
 * si vedono, nella stessa mano; in una mano nuova già scoperta (il mazziere con il re) quelle non mostrate. Mai le carte
 * già mostrate (i re) e mai la tua sul telefono (il tuo posto non è al tavolo). In ordine di gioco (view.order: il primo
 * dopo il mazziere, il mazziere per ultimo), una dopo l'altra, l'ultima finita entro GIRO_MAX ms. Le carte già in giro
 * nella mano tengono il loro ritardo: un ritardo che cambia rifarebbe il giro. d: quanto dura il giro di una carta (il
 * token --dur-ampio; 0 con meno movimento: niente giro, le carte compaiono e basta). Niente regole: legge la vista.
 * → { gira: { mano, ritardi: { posto: ms } }, nuove: [posti in ordine], tot: ms fino all'ultima girata } oppure null
 */
export function giroCarte(prev, next, d){
  const v = next?.view, pv = prev?.view;
  if (!(d > 0) || !v?.players || !pv || v.phase === 'giro') return null;
  const stessa = pv.hand === v.hand, me = next.me?.seat;
  const ritardi = stessa && pv.gira?.mano === v.hand ? { ...pv.gira.ritardi } : {};
  const nuove = (v.order || []).filter((p) => p !== me && v.players[p]?.card && !v.players[p].shown && ritardi[p] == null && (!stessa || !pv.players?.[p]?.card));
  const passo = nuove.length > 1 ? Math.min(d * 0.8, (GIRO_MAX - d) / (nuove.length - 1)) : 0;
  nuove.forEach((p, k) => { ritardi[p] = Math.round(k * passo); });
  if (!Object.keys(ritardi).length) return null;
  return { gira: { mano: v.hand, ritardi }, nuove, tot: nuove.length ? Math.round((nuove.length - 1) * passo + d) : 0 };
}
/** La carta che si gira sul posto: la faccia e, dietro, il dorso; .cu-gira-dentro fa mezzo giro (style.css) una volta,
 *  quando entra nella pagina, dopo il suo ritardo. data-gira: motion.js non la fa volare né entrare dal mazzo. data-k
 *  con la mano: nella mano dopo è un elemento nuovo (morph), e il giro riparte. */
const giraCarta = (card, hand, seat, ritardo) => `<div class="cu-gira" data-gira data-k="cu-gira-${hand}-${seat}" style="--cu-ritardo: ${ritardo}ms"><div class="cu-gira-dentro">${cardHTML(card)}${backHTML({ extra: 'cu-gira-dorso' })}</div></div>`;
/** Chi deve ancora girare la sua carta (fase 'girata', dalla vista). */
const daGirare = (v) => (v.phase === 'girata' ? v.daGirare || [] : []);
/** Quante carte restano da girare: il numero e la parola (14 §2, «quante ne restano»). */
const restano = (n) => contaParola(n, 'da girare', n === 1 ? 'una carta da girare' : `${n} carte da girare`);
/** Il momento della girata (TV e telefono, quando non tocca a te): chi manca se è uno solo, altrimenti quanti. */
const momentoGirata = (st) => { const da = daGirare(st.view); return da.length === 1 ? tocca(st, da[0]) : `Ognuno gira la sua <small>${restano(da.length)}</small>`; };

// ---- il tavolo rotondo (22/12/2026, richiesta dell'utente: «la rappresentazione del tavolo deve essere sempre circolare») ----
// Tutti i posti stanno attorno al tavolo, sempre nello stesso punto (tondo.js): chi gioca dopo di te è alla tua destra. La
// pedina sta sul bordo, la carta davanti a lei, il mazzo al centro. Le vite, chi ha già giocato e chi è fuori si leggono
// al posto; la freccia d'oro va da chi sceglie verso il vicino con cui può scambiare.
/** Quanto è larga l'ellisse rispetto alla sua altezza: sulla TV e sul telefono (style.css usa gli stessi raggi). */
const RAPPORTO = { tv: 2.05, tel: 1.42 };
/** La misura delle carte e delle pedine secondo quanti sono i posti: 4, 6, 9, 13 o 20 (style.css, .cu-p…). */
export const misuraDi = (n) => [4, 6, 9, 13].find((x) => n <= x) || 20;

/**
 * Che cosa fa la carta di ogni posto con l'ultima mossa (solo il movimento: la carta resta coperta, e il tavolo non dice
 * mai quale sia). Le carte si danno dal mazzo quando la mano comincia; in uno scambio le due carte si incrociano lungo il
 * bordo (con il cavallo passano sopra chi è saltato); con il re la carta parte, trova chiuso e torna indietro; dal mazzo la
 * carta nuova arriva dal centro. La classe cambia tra -a e -b a ogni mossa, così due mosse di fila allo stesso posto
 * si animano tutte e due. → { classe, stile } oppure null
 */
function movimento(v, seat, posti){
  const l = v.last;
  if (v.phase !== 'giro') return null;
  if (!l){
    const k = (v.order || []).indexOf(seat);
    return k < 0 ? null : { classe: 'cu-data', stile: `--k:${k}` };
  }
  const ab = l.n % 2 ? 'a' : 'b';
  const da = (x, verso) => {
    const p = posti[seat], q = posti[x];
    return `--dx:${Math.round((q.x - p.x) * 1000) / 1000};--dy:${Math.round((q.y - p.y) * 1000) / 1000};--s:${verso}${l.salti?.length ? ';--alto:1.6' : ''}`;
  };
  if (l.type === 'scambia' || l.type === 'ponte'){
    if (seat === l.to) return { classe: `cu-passa-${ab}`, stile: da(l.seat, 1) };
    if (seat === l.seat) return { classe: `cu-passa-${ab}`, stile: da(l.to, -1) };
  }
  if (seat !== l.seat) return null;
  if (l.type === 'cucu' && l.to != null) return { classe: `cu-torna-${ab}`, stile: da(l.to, 1) };
  if (l.type === 'mazzo' || l.type === 'ponte-mazzo') return { classe: `cu-pesca-${ab}`, stile: '' };
  if (l.type === 'tiene' || l.type === 'mazzo-re' || l.type === 'ponte-fermo') return { classe: `cu-tiene-${ab}`, stile: '' };
  return null;
}
/** Come reagisce la pedina di chi c'entra con l'ultima mossa: chi scambia salta, chi riceve sobbalza, chi trova il re
 *  scuote la testa. Dipende solo dalla mossa, che vedono tutti, mai dalle carte. */
function reazione(v, seat){
  const l = v.last;
  if (v.phase !== 'giro' || !l) return '';
  const ab = l.n % 2 ? 'a' : 'b';
  if (l.type === 'scambia' || l.type === 'ponte') return seat === l.seat ? ` cu-salta-${ab}` : seat === l.to ? ` cu-sobbalza-${ab}` : '';
  if (l.type === 'cucu') return seat === l.seat ? ` cu-scuote-${ab}` : seat === l.to ? ` cu-salta-${ab}` : '';
  return '';
}

/** Le vite di un posto: pillola con il cuore e il numero (09 §2.3); a 0 vite niente pillola (il posto dice «fuori»). */
const vite = (lives, max, opts = {}) => (lives > 0 ? conta('vita', lives, `${livesText(lives)} su ${max}`, { ...opts, classe: 'cu-vite' }) : '');

/** Che cosa è appena successo, in una frase. */
function lastText(st){
  const v = st.view, l = v.last;
  if (!l) return '';
  const who = esc(nameOf(st, l.seat));
  // variante `ponte`: i cavalli mostrati, poi con chi si è scambiato (o il mazzo)
  const cavalli = l.salti?.length ? `${names(st, l.salti)} ${l.salti.length === 1 ? 'ha' : 'hanno'} il cavallo` : '';
  if (l.type === 'ponte') return `${cavalli}: ${who} ha scambiato con ${esc(nameOf(st, l.to))}.`;
  if (l.type === 'ponte-mazzo') return `${cavalli}: ${who} ha preso una carta dal mazzo.`;
  if (l.type === 'ponte-fermo') return `${cavalli}: niente scambio.`;
  if (l.type === 'cucu' && cavalli) return `${cavalli}. Cucù! ${esc(nameOf(st, l.to))} ha il re: niente scambio.`;
  if (l.type === 'tiene') return `${who} tiene la sua carta.`;
  if (l.type === 'scambia') return `${who} ha scambiato con ${esc(nameOf(st, l.to))}.`;
  if (l.type === 'cucu') return `Cucù! ${esc(nameOf(st, l.to))} ha il re: niente scambio.`;
  if (l.type === 'mazzo') return `${who} ha cambiato la carta con il mazzo.`;
  if (l.type === 'mazzo-re') return `Dal mazzo è uscito un re: ${who} tiene la sua carta.`;
  if (l.type === 'mazziere-re') return `Il mazziere ${who} ha un re: la mano si chiude subito.`;
  return '';
}

// ---- Il gioco del morto (variante `morto`, Bari): chi è fuori è un fantasma che prova a far parlare i vivi ----

/** L'ultima cosa detta tra un morto e un vivo, se è più recente dell'ultima mossa del giro. */
const voceOra = (v) => (v.voce && v.phase === 'giro' && (!v.last || v.voce.n > v.last.n) ? v.voce : null);
/** La stessa cosa in una frase per il tavolo (mai «tu»: la vede tutto il tavolo). */
function voceText(st){
  const x = voceOra(st.view);
  if (!x) return '';
  const da = esc(nameOf(st, x.da)), a = esc(nameOf(st, x.a));
  if (x.type === 'chiama') return `Il fantasma di ${da} chiama ${a}: «${esc(FRASI_MORTO[x.frase] || '')}»`;
  if (x.type === 'sentito') return `${da} dice che ${a} gli ha risposto. Tocca a ${a} dire se è vero.`;
  if (x.type === 'nega') return `${da} dice di non aver parlato con il fantasma di ${a}.`;
  if (x.type === 'cede') return x.ultima ? `${da} ha parlato con il fantasma di ${a}: gli cede l’ultima vita e la carta. ${a} torna in gioco!` : `${da} ha parlato con il fantasma di ${a} e gli cede una vita. ${a} torna in gioco alla prossima mano.`;
  return '';
}
/** La scena al centro del tavolo: la frase del fantasma, o chi torna in gioco. */
function scenaMorto(st){
  const x = voceOra(st.view);
  if (!x) return '';
  if (x.type === 'chiama') return evento(`«${FRASI_MORTO[x.frase] || ''}»`, `cu-voce-${x.n}`);
  if (x.type === 'cede') return evento(`${nameOf(st, x.a)} torna in gioco!`, `cu-voce-${x.n}`);
  return '';
}
/** Sul telefono: i pulsanti del fantasma (chiamare un vivo, dire che ha risposto) e quelli del vivo chiamato. */
function bottoniMorto(st){
  const v = st.view, seat = st.me.seat, out = [];
  const chiama = (st.legal || []).filter((a) => a.type === 'chiama');
  // la frase cambia a ogni chiamata (quante ne restano dice il numero di mosse): la sceglie il telefono, non il tavolo
  const vivi = [...new Set(chiama.map((a) => a.a))];
  const frase = vivi.length ? (v.hand + (v.chiamate || []).length + seat) % FRASI_MORTO.length : 0;
  for (const a of vivi) out.push(`<button class="btn chiaro" type="button" data-act="chiama:${a}:${frase}">Chiama ${esc(nameOf(st, a))}</button>`);
  for (const x of (st.legal || []).filter((a) => a.type === 'sentito')) out.push(`<button class="btn chiaro" type="button" data-act="sentito:${x.a}">${esc(nameOf(st, x.a))} mi ha risposto</button>`);
  let righe = '';
  for (const c of (v.chiamate || []).filter((c) => c.a === seat)){
    righe += `<p class="cu-fatto cu-morto-chiama">Il fantasma di ${esc(nameOf(st, c.da))} ti dice: «${esc(FRASI_MORTO[c.frase] || '')}»</p>`;
    if (can(st, 'rispondi')) out.push(`<button class="btn chiaro" type="button" data-act="rispondi:${c.da}">Rispondi a ${esc(nameOf(st, c.da))}</button>`);
  }
  for (const x of (v.sentiti || []).filter((x) => x.a === seat)){
    righe += `<p class="cu-fatto cu-morto-chiama">${esc(nameOf(st, x.da))} dice che gli hai risposto. È vero?</p>`;
    out.push(`<button class="btn" type="button" data-act="conferma:${x.da}:si">Sì, ho parlato</button>`, `<button class="btn chiaro" type="button" data-act="conferma:${x.da}:no">No</button>`);
  }
  if (out.length && vivi.length) righe = `<p class="cu-fatto">Sei un fantasma: fai parlare chi è in gioco e gli prendi una vita.</p>${righe}`;
  return { righe, out };
}

/** L'ultima mossa detta a chi guarda il suo telefono: «con te», «hai» al posto del proprio nome. */
function fattoPerMe(st, seat){
  const v = st.view, l = v.last;
  if (!l) return '';
  // che cosa hai dato e che cosa hai preso, con le carte (richiesta dell'utente del 14/12/2026: «troppo poco chiaro il
  // messaggio quando qualcuno scambia la carta con me»). La carta lasciata (ceduta) la conosci già: viene dalla tua vista
  const tolta = v.ceduta, presa = v.card;
  if (tolta && presa){
    const cavalli = l.salti?.length ? `${names(st, l.salti)} ${l.salti.length === 1 ? 'ha' : 'hanno'} il cavallo: ` : '';
    const frase = (t) => (cavalli ? `${cavalli}${t}` : maiuscola(t));
    if ((l.type === 'scambia' || l.type === 'ponte') && l.to === seat) return frase(`${esc(nameOf(st, l.seat))} ti ha preso ${RANK[rankOf(tolta)]} e ti ha dato ${RANK[rankOf(presa)]}.`);
    if ((l.type === 'scambia' || l.type === 'ponte') && l.seat === seat) return frase(`hai dato ${RANK[rankOf(tolta)]} a ${esc(nameOf(st, l.to))} e hai preso ${RANK[rankOf(presa)]}.`);
    if ((l.type === 'mazzo' || l.type === 'ponte-mazzo') && l.seat === seat) return frase(`hai lasciato ${RANK[rankOf(tolta)]} e hai preso ${RANK[rankOf(presa)]} dal mazzo.`);
  }
  if (l.salti?.length) return lastText(st);
  const io = l.seat === seat, altro = l.to != null ? esc(nameOf(st, l.to)) : '';
  if (l.type === 'scambia') return io ? `Hai scambiato con ${altro}.` : l.to === seat ? `${esc(nameOf(st, l.seat))} ha scambiato con te: hai una carta nuova.` : lastText(st);
  // sul telefono le mosse degli altri con il verbo dei pulsanti («Sto», «Cambio», «Pesco»): una riga corta
  // (17-interfaccia-da-gioco.md); la TV tiene la frase intera di lastText
  if (l.type === 'tiene') return io ? 'Tieni la tua carta.' : `${esc(nameOf(st, l.seat))} sta.`;
  if (l.type === 'cucu' && l.to === seat) return `Cucù! Hai il re: ${esc(nameOf(st, l.seat))} non scambia.`;
  if (l.type === 'mazzo') return io ? 'Hai cambiato la carta con il mazzo.' : `${esc(nameOf(st, l.seat))} pesca dal mazzo.`;
  if (l.type === 'mazzo-re' && io) return 'Dal mazzo è uscito un re: tieni la tua carta.';
  return lastText(st);
}

/** La tua carta è appena cambiata per una mossa (tua o di chi ha scambiato con te): la riga si accende e la carta fa un
 *  piccolo salto, una volta (style.css, cu-cambiata, la chiave della mossa). */
const cambiataOra = (st) => st.view.phase === 'giro' && !!st.view.ceduta && !!st.view.card;

/** La riga sotto la tua carta: che carta hai, in parole (richiesta dell'utente del 14/12/2026: «non riesco a capire che
 *  carta mi viene assegnata nella distribuzione»). Il re ferma lo scambio; il cavallo, con il ponte, lo fa saltare. Il
 *  mazziere non guarda la sua carta fino al suo turno (Wikipedia): la riga lo dice. */
function rigaTua(st){
  const v = st.view, p = v.players[st.me.seat];
  if (!p?.in || v.summary || (v.phase !== 'giro' && v.phase !== 'girata')) return '';
  if (v.blind) return '<p class="cu-tua">Sei il mazziere: guardi la carta al tuo turno.</p>';
  if (!v.card) return '';
  const r = rankOf(v.card), ponte = !!st.table?.options?.ponte;
  const perche = r === 10 ? ': blocca lo scambio' : r === 9 && ponte ? ': fa saltare lo scambio' : '';
  return `<p class="cu-tua">Hai <b>${nomeCarta(v.card)}</b>${perche}.</p>`;
}

/** La fine della mano detta a chi guarda il suo telefono: qual è la carta più bassa e di chi («tu» al posto del nome). */
function fineManoPerMe(st, seat){
  const s = st.view.summary;
  if (s.replay) return 'Tutti all’ultima vita e pari: si rigioca la mano.';
  const chi = s.losers.filter((p) => p !== seat).map((p) => esc(nameOf(st, p)));
  if (s.losers.includes(seat)) chi.push('tu');
  const elenco = chi.length > 1 ? `${chi.slice(0, -1).join(', ')} e ${chi[chi.length - 1]}` : chi[0];
  const io = s.losers.includes(seat), verbo = io ? (chi.length > 1 ? 'avete' : 'hai') : chi.length > 1 ? 'hanno' : 'ha';
  const mamone = s.mamone == null ? '' : s.mamone === seat ? ' Hai il Mamone, il tre di bastoni: perdi una vita.' : ` ${esc(nameOf(st, s.mamone))} ha il Mamone, il tre di bastoni: perde una vita.`;
  return `La carta più bassa è ${RANK[s.low]}: ce l’${verbo} ${elenco}.${mamone}`;
}

/** Il momento della TV (tv.js): di chi è il turno; a fine mano chi fa partire la prossima (la corona di chi decide:
 *  il mazziere della mano dopo ha la sua targhetta al posto). */
function moment(st){
  const v = st.view;
  if (v.phase === 'giro') return `${tocca(st, v.turn)} <small>${v.turn === v.dealer ? 'tiene o cambia con il mazzo' : 'tiene o scambia'}</small>`;
  if (v.phase === 'girata') return momentoGirata(st);
  if (!v.summary) return v.gira ? 'Si girano le carte' : '';
  return v.summary.final ? 'Fine della partita' : prossimaMano(st);
}

/** A fine mano, sul tavolo: chi ha la carta più bassa e perde le vite, chi esce, chi vince. */
function summaryText(st){
  const v = st.view, s = v.summary;
  if (!s) return '';
  if (s.replay) return 'Tutti all’ultima vita e pari: si rigioca la mano.';
  let text = `${lastText(st) && st.view.last?.type !== 'tiene' ? `${lastText(st)} ` : ''}La più bassa è ${RANK[s.low]}: ${s.losers.length === 1 ? 'perde una vita' : 'perdono una vita'} ${names(st, s.losers)}.`;
  if (s.mamone != null) text += ` ${names(st, [s.mamone])} ha il Mamone, il tre di bastoni: perde una vita.`;
  if (s.out.length && !s.together) text += ` ${s.out.length === 1 ? 'Esce' : 'Escono'} ${names(st, s.out)}.`;
  if (s.final) text += s.winners.length > 1 ? ` Vincono insieme ${names(st, s.winners)}!` : ` Vince ${names(st, s.winners)}!`;
  return text;
}

// Lo stato di un posto (14 §1): una targhetta di una o due parole, sempre dello stesso colore per lo stesso stato. Le
// vite perse o guadagnate sono una targhetta con il cuore («−1 vita» nel tono dell'errore, «+1 vita» in quello che va):
// piatta, diversa dalla pillola delle vite, così la variazione non sembra un secondo conto (revisione del 06/12). La
// frase intera, dove la parola non basta, va al lettore di schermo.
const VITE = { '-2': ['−2 vite', 'perde due vite'], '-1': ['−1 vita', 'perde una vita'], 1: ['+1 vita', 'guadagna una vita'] };
const viteDelta = (d) => targhetta(VITE[d][0], { ico: 'vita', tono: d > 0 ? 'ok' : 'errore', voce: VITE[d][1], classe: 'cu-delta' });
const MOSSA = {
  tiene: ['Tiene'], scambia: ['Scambiato', 'ha scambiato'], bloccato: ['Niente scambio', 'ha chiesto lo scambio: cucù, niente scambio'],
  mazzo: ['Dal mazzo', 'ha cambiato con il mazzo'], 'mazzo-re': ['Tiene', 're nel mazzo: tiene'],
  'ponte-mazzo': ['Dal mazzo', 'il mazziere ha il cavallo: ha preso una carta dal mazzo'],
};
/** Variante `ponte`: la carta mostrata è un cavallo (lo scambio salta), non un re (cucù). */
const cavallo = (p) => !!p.card && rankOf(p.card) === 9;
function badge(st, seat){
  const v = st.view, p = v.players[seat], s = v.summary;
  const fuori = (voce) => targhetta('Fuori', { voce });
  if (s){
    if (s.replay) return p.in ? targhetta('Si rigioca', { tono: 'attenzione' }) : fuori();
    const d = s.delta[seat];
    if (s.out.includes(seat)) return s.together ? targhetta('Vince insieme', { tono: 'ok' }) : d === -2 ? `${viteDelta(-2)}${fuori('due vite perse: fuori')}` : fuori();
    if (VITE[d]) return viteDelta(d);
    return p.out ? fuori() : (s.winners || []).includes(seat) ? targhetta('Vince', { tono: 'ok' }) : targhetta('Salvo', { ico: 'spunta', tono: 'ok' });
  }
  if (p.out) return v.morto ? targhetta('Fantasma', { tono: 'attenzione', voce: 'fuori: può far parlare chi è in gioco' }) : fuori();
  if (v.turn === seat) return targhetta('Sceglie', { ico: 'clessidra', tono: 'attenzione' });
  if (daGirare(v).includes(seat)) return targhetta('Da girare', { ico: 'clessidra', tono: 'attenzione', voce: 'deve girare la sua carta' });
  if (p.shown && cavallo(p)) return targhetta('Cavallo', { tono: 'attenzione', voce: 'ha il cavallo: lo scambio salta' });
  if (p.shown) return targhetta('Cucù!', { tono: 'attenzione', voce: 'ha il re: cucù' });
  const m = MOSSA[p.act];
  return m ? targhetta(m[0], { voce: m[1] || '' }) : '';
}

// ---- regia del tavolo (13 §5): i segni delle scene. Ognuno ha la sua chiave e c'è solo finché il suo evento è
// l'ultima cosa successa nella mano; mai «tu» nelle scene (le vede tutto il tavolo) ----

/** Lo scambio appena fatto (livello 2), al posto di chi riceve la carta: «Scambia con Anna» e sotto chi ha scambiato
 *  (sul suo telefono senza nome). Solo nel giro, finché lo scambio è l'ultima mossa (last.to); anche quando un cavallo
 *  lo ha fatto saltare avanti (variante `ponte`). Sul telefono di chi riceve il suo posto non c'è: lo dice la riga
 *  sotto la sua carta. */
function scenaScambio(st, seat){
  const v = st.view, l = v.last;
  if (v.phase !== 'giro' || !l || (l.type !== 'scambia' && l.type !== 'ponte') || l.to !== seat) return '';
  return scena({ livello: 2, titolo: `Scambia con ${nameOf(st, seat)}`, sotto: st.me?.seat === l.seat ? '' : nameOf(st, l.seat), chiave: `cu-scambio-${v.hand}-${l.n}` });
}

/** Il re che il mazziere trova nel mazzo (livello 2, alla carta tagliata): «Re dal mazzo», sotto il mazziere (sul suo
 *  telefono senza nome). Finché la mano non ha il riepilogo: alla scoperta conta «La più bassa». */
function scenaReMazzo(st){
  const v = st.view, l = v.last;
  if (l?.type !== 'mazzo-re' || v.summary || !v.cut) return '';
  return scena({ livello: 2, titolo: 'Re dal mazzo', sotto: st.me?.seat === l.seat ? '' : nameOf(st, l.seat), chiave: `cu-mazzore-${v.hand}` });
}

/** Il mazziere ha un re (variante `mazziereRe`): la mano si chiude subito, senza scambi (livello 2). È il motivo della
 *  scoperta, quindi resta anche nel riepilogo (con meno movimento arriva in coda a «La più bassa»). */
function scenaMazziereRe(st){
  const v = st.view, l = v.last;
  if (l?.type !== 'mazziere-re') return '';
  return scena({ livello: 2, titolo: 'Il mazziere ha il re', sotto: nameOf(st, l.seat), chiave: `cu-mazziere-re-${v.hand}` });
}

/** Alla scoperta, dopo l'ultima carta girata (il riepilogo arriva con l'ultimo fotogramma): la carta più bassa, di chi
 *  è (a pari merito tutti) e la carta (livello 3). Non quando si rigioca: nessuno perde. */
function scenaBassa(st){
  const s = st.view.summary;
  if (!s || s.replay || !s.losers?.length) return '';
  return scena({ livello: 3, titolo: 'La più bassa', sotto: elenco(st, s.losers), carte: s.losers.map((p) => s.cards[p]), chiave: `cu-bassa-${s.hand}` });
}

/** Chi esce in questa mano (livello 2), in coda alla carta più bassa. Non quando vincono insieme (sono fuori tutti). */
function scenaFuori(st){
  const s = st.view.summary;
  if (!s || s.replay || s.together || !s.out.length) return '';
  return scena({ livello: 2, titolo: 'Fuori', sotto: elenco(st, s.out), chiave: `cu-fuori-${s.hand}` });
}

/** Tutti pari all'ultima vita, con «Si rigioca la mano» (variante `ultimaParita`): livello 2, al centro. */
function scenaRigioca(st){
  const s = st.view.summary;
  return s?.replay ? scena({ livello: 2, titolo: 'Si rigioca', chiave: `cu-rigioca-${s.hand}` }) : '';
}

/** «Ultima vita» su chi ha una vita sola, durante la mano (nel riepilogo c'è «−1 vita»). Non se la partita è a una vita:
 *  l'avrebbero tutti e non direbbe niente. */
const ultimaVita = (v, p) => (!v.summary && p.in && p.lives === 1 && v.maxLives > 1 ? targhetta('Ultima vita', { tono: 'errore', classe: 'cu-ultima-vita' }) : '');

export default {
  moment,

  /** Le carte che si scoprono si girano una dopo l'altra (giroCarte); se la mano finisce, il riepilogo e «Prossima mano»
   *  arrivano dopo l'ultima. Con meno movimento il token vale 0: niente giro, tutto subito. Mentre girano il risultato
   *  non si vede ancora: le vite sono quelle di prima della mano, che il riepilogo porta con sé (summary.before), mai
   *  quelle della vista precedente: dopo «Ancora» quella è la fine della partita di prima, con altri posti. */
  frames(prev, next){
    const g = giroCarte(prev, next, durata('--dur-3'));
    if (!g) return [{ state: next, ms: 0 }];
    const view = { ...next.view, gira: g.gira }, fine = { ...next, view };
    const prima = next.view.summary?.before;
    if (!g.nuove.length || !prima) return [{ state: fine, ms: 0 }];
    const players = view.players.map((p, i) => ({ ...p, lives: prima[i], out: !(prima[i] > 0) }));
    const giro = { ...view, summary: null, final: false, players, lives: prima.slice() };
    return [{ state: { ...next, legal: [], view: giro }, ms: g.tot }, { state: fine, ms: 0 }];
  },

  /** I tuoi conti nella barra (09 §4): le tue vite e a che mano si è (il numero sopra la parola, come gli altri). */
  conti(st){
    const v = st.view;
    return vite(v.players[st.me.seat].lives, v.maxLives) + conta('giro', v.hand, `Mano ${v.hand}`, { parola: 'mano', prima: true });
  },

  /** A che punto è la partita, sulla TV (tv.js): la mano. Il mazziere ha la sua targhetta al posto. */
  avanza(st){
    return [manoN(st.view.hand)];
  },

  /** L'arena (arene.js): la veglia davanti al camino. L'orologio fa cucù quando qualcuno mostra il re; quando si
   *  scopre la carta più bassa il fuoco divampa (una volta per mano). */
  arena(st){
    const v = st.view, s = v.summary;
    const cucu = (v.players || []).map((p, seat) => (p.shown && !cavallo(p) ? seat : null)).filter((x) => x != null);
    return arena('camino', { mossa: cucu.length ? `${v.hand}-${cucu.join('-')}` : null, grande: s && !s.replay ? s.hand : null });
  },

  table(st){
    const v = st.view, n = v.seats, me = st.me?.seat, s = v.summary;
    // sul telefono il tuo posto è in basso, con la scritta «Tu» (la tua carta è nella mano, le tue vite nella barra), e i
    // posti partono da chi ti segue: il vicino con cui scambi è il primo nella pagina e sta alla tua destra
    const seats = me == null ? Array.from({ length: n }, (_, seat) => seat) : Array.from({ length: n - 1 }, (_, k) => (me + 1 + k) % n);
    // il posto del vicino è il punto d'arrivo della tua carta quando puoi scambiare
    const vicino = me != null && mossa(st, 'scambio') && v.next != null ? v.next : null;
    const rapporto = me == null ? RAPPORTO.tv : RAPPORTO.tel, primo = me ?? 0;
    const posti = postiTondi(n, { rapporto, primo });
    // le carte che si girano adesso (frames): il giro sul posto, ognuna con il suo ritardo
    const ritardi = v.gira?.mano === v.hand ? v.gira.ritardi : {};
    // vista dinamica (fuoco.js): con tanti posti chi aspetta è più piccolo; chi è di turno e chi riceve si vedono grandi
    const fu = fuoco(seats.length, { turno: [v.turn, ...daGirare(v)], vicini: v.turn != null ? [v.next] : [], fase: s || Object.keys(ritardi).length ? 'risultato' : 'gioco' });
    // regia: gli eventi di un posto stanno nel suo posto (l'etichetta nasce lì vicino); se il posto non c'è (sul
    // telefono il tuo) o gli eventi sono di più posti, al centro del tavolo, dopo i posti
    const mazziereRe = scenaMazziereRe(st), fuori = scenaFuori(st);
    const fuoriUno = s && s.out.length === 1 && seats.includes(s.out[0]) ? s.out[0] : null;
    const alPosto = (seat) => `${scenaScambio(st, seat)}${seat === v.dealer ? mazziereRe : ''}${seat === fuoriUno ? fuori : ''}`;
    const centro = `${scenaMorto(st)}${scenaBassa(st)}${seats.includes(v.dealer) ? '' : mazziereRe}${fuoriUno == null ? fuori : ''}${scenaRigioca(st)}`;
    const tiles = seats.map((seat) => {
      const p = v.players[seat];
      const card = !p.in ? '' : p.card ? (ritardi[seat] != null ? giraCarta(p.card, v.hand, seat, ritardi[seat]) : cardHTML(p.card)) : backHTML();
      const lost = s && !s.replay && s.delta[seat] < 0, won = s && (s.winners || []).includes(seat);
      const fatto = v.phase === 'giro' && p.in && p.act && v.turn !== seat;
      const cls = ['cu-posto', v.turn === seat || daGirare(v).includes(seat) ? 'turno' : '', p.out && !(s && p.in) ? 'cu-fuori' : '', lost ? 'cu-perde' : '', won ? 'cu-vince' : '', p.shown && !s ? 'cu-mostra' : '', seat === v.dealer ? 'cu-mazziere' : '', posti[seat].x < -.02 ? 'cu-sx' : '', fatto ? 'cu-ha-giocato' : ''].filter(Boolean).join(' ');
      const m = p.in ? movimento(v, seat, posti) : null;
      return `<div class="${cls}${fu.posto(seat)}"${seat === vicino ? ` data-drop="${POSTO}${seat}"` : ''} style="${stileTondo(posti[seat])}"${fu.apri(seat)}>
        ${card ? `<div class="cu-carta"><div class="cu-mossa${m ? ` ${m.classe}` : ''}"${m?.stile ? ` style="${m.stile}"` : ''}>${card}</div></div>` : ''}
        <div class="cu-dati${reazione(v, seat)}">
          <span class="cu-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="cu-nome chi-nome">${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>
          ${seat === v.dealer && !p.out ? targhetta('Mazziere', { ico: 'mazziere', tono: 'attenzione', classe: 'cu-segno-mazziere' }) : ''}
          ${vite(p.lives, v.maxLives, { piccola: true })}
          <span class="cu-stato">${badge(st, seat)}${ultimaVita(v, p)}${lost ? figurinaUnaVolta('cuore', `cu-perde-${v.hand}-${seat}`, { classe: 'segno-figura' }) : ''}</span>
        </div>${p.shown && !s ? evento(cavallo(p) ? 'Cavallo!' : 'Cucù!', `cu-${v.hand}-${seat}`, cavallo(p) ? {} : { figura: 'cucu' }) : ''}${alPosto(seat)}
      </div>`;
    }).join('');
    // il tuo posto sul telefono: la pedina in basso con «Tu», per sapere da che parte sono la destra e la sinistra
    const io = me == null ? '' : `<div class="cu-io${v.turn === me ? ' turno' : ''}${v.players[me].out ? ' cu-fuori' : ''}" style="${stileTondo(posti[me])}" aria-hidden="true">${pedina(st, me)}<span class="cu-nome">Tu</span></div>`;
    const cut = v.cut ? `<div class="cu-taglio">${cardHTML(v.cut)}<span class="cu-taglio-nome">Dal mazzo</span>${scenaReMazzo(st)}</div>` : '';
    // la freccia: lungo il bordo, dal posto di chi sceglie verso il vicino; il mazziere ha il mazzo al centro
    let freccia = '';
    if (v.phase === 'giro' && v.turn != null){
      const q = v.turn === v.dealer ? null : puntoTondo(((((v.turn - primo) % n) + n) % n + .5) / n, rapporto);
      const a = posti[v.turn];
      freccia = q ? `<span class="cu-freccia" data-k="cu-freccia-${v.hand}-${v.turn}" style="${stileTondo(q)};--giro:${q.giro}deg" aria-hidden="true"><i></i><i></i><i></i></span>`
        : `<span class="cu-freccia cu-al-mazzo" data-k="cu-freccia-${v.hand}-${v.turn}" style="${stileTondo(a)};--giro:${Math.round(Math.atan2(-a.y, -a.x * rapporto) * 180 / Math.PI)}deg" aria-hidden="true"><i></i><i></i></span>`;
    }
    const info = s ? summaryText(st) : voceText(st) || lastText(st);
    // nella girata la tua carta va sul tavolo (gesti.js): il tavolo intero è il punto d'arrivo
    return `<div class="cu cu-p${misuraDi(n)}${v.phase === 'giro' ? ' cu-in-giro' : ''}${s && !s.replay ? ' cu-esito' : ''}${fu.classe}"${me != null && mossa(st, 'gira') ? ` ${DROP_TAVOLO}` : ''}>
      ${info ? `<p class="cu-ultima solo-voce">${info}</p>` : ''}
      <div class="cu-tondo"><div class="cu-panno" aria-hidden="true"></div>
        <div class="cu-centro"><div class="cu-pila" aria-hidden="true">${backHTML()}${backHTML()}</div>${cut}</div>${freccia}
        <div class="cu-giocatori">${tiles}</div>${io}
      </div>${centro}
    </div>`;
  },

  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    const p = v.players[seat], s = v.summary;
    // nel tuo turno la carta si tocca e si trascina (data-play); alzata dal primo tocco quando può anche andare altrove
    const mia = cartaMia(st), alzata = mia && sel === mia;
    const carta = mia ? cardHTML(mia, { tag: 'button', extra: `gioca${alzata ? ' scelta' : ''}`, attrs: `type="button" data-play="${esc(mia)}" aria-pressed="${alzata}"` })
      : v.card ? cardHTML(v.card) : p.in ? backHTML() : '';
    // il mazzo del mazziere: si trascina sulla sua carta (che allora si accende) o si tocca; è anche il punto d'arrivo della carta
    const mazzo = mia && seat === v.dealer && can(st, 'mazzo')
      ? `<button class="cu-mazzo" type="button" data-trascina="${MAZZO}" data-drop="${MAZZO}" data-act="mazzo" aria-label="Cambia con il mazzo">${backHTML({ extra: 'pila' })}${backHTML()}</button>` : '';
    // la carta appena cambiata ha una chiave nuova (la mossa): entra nella pagina e fa il suo salto una volta sola
    const nuova = cambiataOra(st) ? ` cu-cambiata" data-k="cu-mia-${v.hand}-${v.last.n}` : '';
    const mine = `<div class="cu-gioco${v.phase === 'giro' || s ? ' cu-con-righe' : ''}"><div class="cu-mia${nuova}"${mazzo ? ` data-drop="${MIA}"` : ''}>${carta}</div>${mazzo}</div>${rigaTua(st)}`;
    let hint = '', spiega = '', go = false, fatto = '';
    const btns = [];
    if (v.phase === 'girata'){
      if (!p.in) hint = 'Sei fuori';
      // la tua carta si tocca o si trascina sul tavolo; con «Due tocchi» il primo la alza
      else if (can(st, 'gira')){ go = true; hint = alzata ? 'Tocca ancora per girarla' : 'Gira la tua carta'; }
      else hint = momentoGirata(st);
      // chi fa le mosse di servizio gira anche le carte di chi non c'è
      if (can(st, 'giratutte')) btns.push('<button class="btn chiaro" type="button" data-act="giratutte">Gira tutte</button>');
    } else if (v.phase === 'scoperta' && !s){
      hint = 'Si girano le carte';   // le carte si stanno girando (frames): il riepilogo arriva con l'ultima
    } else if (v.phase === 'giro'){
      // che cosa è appena successo, anche sul telefono (il tavolo in piccolo non ha la frase)
      if (fattoPerMe(st, seat)) fatto = `<p class="cu-fatto${cambiataOra(st) ? ' cu-per-te' : ''}">${fattoPerMe(st, seat)}</p>`;
      if (!p.in) hint = 'Sei fuori';
      else if (can(st, 'tengo')){
        go = true;
        const nextName = v.next != null ? esc(nameOf(st, v.next)) : '';
        // sotto la parola, che cosa succede: con chi cambi si legge sul pulsante (prima era dietro una «i»)
        btns.push('<button class="btn cu-btn" type="button" data-act="tengo">Sto<small>tengo la carta</small></button>');
        if (can(st, 'scambio')) btns.push(`<button class="btn cu-btn" type="button" data-act="scambio">Cambio<small>con ${nextName}</small></button>`);
        else if (can(st, 'mazzo')) btns.push('<button class="btn cu-btn" type="button" data-act="mazzo">Pesco<small>dal mazzo</small></button>');
        // alzata: il secondo tocco la tiene (con «Un tocco» anche quando tenerla è l'unica mossa: la tiene subito)
        hint = alzata ? 'Tocca ancora per tenerla' : 'Tocca a te';
        // solo quando conta: chi segue ha già mostrato il re, lo scambio non passerebbe
        if (seat !== v.dealer && v.next != null && v.players[v.next].shown) spiega = `<p class="cu-spiega">${chiFa(chiDi(st, v.next), { testo: `${nextName} ha ${cavallo(v.players[v.next]) ? 'il cavallo: lo scambio salta' : 'il re'}` })}</p>`;
      } else hint = tocca(st, v.turn);
      if (v.morto){
        const mo = bottoniMorto(st);
        fatto += mo.righe;
        btns.push(...mo.out);
        if (!p.in && mo.out.length) hint = 'Sei un fantasma';
      }
    } else if (s){
      // chi perde la vita e perché, a parole (richiesta dell'11/12: «non si capisce chi paga»)
      fatto = `<p class="cu-fatto">${fineManoPerMe(st, seat)}</p>`;
      const d = s.delta[seat];
      if (s.replay) hint = 'Si rigioca la mano';
      else if (s.together && s.winners.includes(seat)) hint = 'Vincete insieme!';
      else if (s.out.includes(seat)) hint = 'Sei fuori';
      // il verbo che si conosce già e le vite a pillola, rosse o verdi (14 §1: la parola resta accanto alla forma nuova)
      else if (d < 0) hint = `Perdi${conta('vita', -d, d === -2 ? 'Perdi due vite' : 'Perdi una vita', { tono: 'meno', classe: 'conta-momento' })}`;
      else if (d > 0) hint = `Guadagni${conta('vita', 1, 'Guadagni una vita', { tono: 'piu', classe: 'conta-momento' })}`;
      else if (!p.in) hint = 'Sei fuori';
      else hint = s.final && s.winners.includes(seat) ? 'Hai vinto!' : `<span class="chi-fa">${icona('spunta')}<span class="chi-fa-testo">Sei salvo</span></span>`;
      if (can(st, 'avanti')){ go = true; btns.push(`<button class="btn" type="button" data-act="avanti">${s.final ? 'Classifica' : 'Prossima mano'}</button>`); }
      else if (!s.final) hint += ` <small>${prossimaMano(st)}</small>`;
    }
    return `${momento(hint, { turno: go })}<div class="mano-scorre">${mine}${fatto}${spiega}</div>${azioni(btns)}`;
  },

  /** La carta alzata resta alzata finché ci puoi fare qualcosa e la carta è la tua (le mosse del Cucù non hanno carta). */
  keep(st, sel){ return sel != null && sel === cartaMia(st) ? sel : null; },

  /**
   * Tocco sulla tua carta (10 §1.3). Se tenerla è l'unica mossa: con «Un tocco» la tiene, con «Due tocchi» il primo la
   * alza e il secondo la tiene. Se può anche andare al vicino o al mazzo: il primo tocco la alza e accende dove può
   * andare, il secondo la tiene.
   */
  tap(st, card, sel){
    const mia = st && cartaMia(st);
    if (!mia || card !== mia) return { sel: null };
    // nella girata girarla è l'unica mossa della carta: «Un tocco» la gira, «Due tocchi» la alza e poi la gira
    const gira = mossa(st, 'gira');
    if (gira) return toccoCarta(st, card, sel, { mano: [mia], mosse: [gira] });
    return toccoCarta(st, card, sel, { mano: [mia], mosse: mosseCarta(st).length > 1 ? mosseCarta(st) : [mossa(st, 'tengo')], secondo: mossa(st, 'tengo') });
  },

  bersagli,

  /** Lasciata (o toccato il punto d'arrivo acceso con la carta alzata): la mossa di quel punto; altrove torna. */
  lascia(st, carte, chiave){
    if (!bersagli(st, carte).includes(String(chiave))) return null;
    const m = chiave === TAVOLO ? mossa(st, 'gira') : carte[0] === MAZZO || chiave === MAZZO ? mossa(st, 'mazzo') : mossa(st, 'scambio');
    return m ? { action: m, sel: null } : null;
  },

  act(st, name){
    const type = String(name);
    const [t, x, y] = type.split(':');
    if (['chiama', 'sentito', 'rispondi', 'conferma'].includes(t)){
      const n = Number(x), k = t === 'conferma' ? { da: n, si: y === 'si' } : t === 'rispondi' ? { da: n } : t === 'sentito' ? { a: n } : { a: n, frase: Number(y) };
      return (st.legal || []).find((a) => a.type === t && Object.keys(k).every((c) => a[c] === k[c])) || null;
    }
    return ['tengo', 'scambio', 'mazzo', 'avanti', 'gira', 'giratutte'].includes(type) ? (st.legal || []).find((a) => a.type === type) || null : null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat, v = st.view;
    const title = r.draw ? `Vincono insieme: ${names(st, r.winners)}` : me != null && r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nameOf(st, r.winners[0]))}`;
    const s = v.summary;
    // l'ultima mano: ognuno con la faccia della sua carta (l'immagine vera al posto della parola «cavallo»)
    const ultimi = s ? (v.order || []).filter((p) => s.cards[p]) : [];
    // «Ultima mano» si legge (valutazione 11): l'icona del giro da sola non diceva che cosa sono quelle carte
    const last = ultimi.length ? `<p class="cu-fine-nota cu-ultima-mano"><span class="cu-ultima-titolo" aria-hidden="true">Ultima mano</span><span aria-hidden="true">${ultimi.map((p) => `<span class="cu-chi-carta">${esc(nameOf(st, p))}${cardHTML(s.cards[p], { tag: 'span', extra: 'mini-faccia' })}</span>`).join('')}</span>${soloVoce(`Ultima mano: ${ultimi.map((p) => `${nameOf(st, p)} ${RANK[rankOf(s.cards[p])].replace(/^l’|^il /, '')}`).join(', ')}`)}</p>` : '';
    // le vite con il cuore e la parola (14 §1); fuori, la targhetta; per chi legge con la voce, la riga dice «2 vite»
    const fine = (p) => (r.lives[p] > 0 ? livesText(r.lives[p]) : r.winners.includes(p) ? 'ultima vita' : 'fuori');
    const valore = (p) => (r.lives[p] > 0 ? valoreFine(r.lives[p], { ico: 'vita' }) : r.winners.includes(p) ? `<b class="fine-valore">${icona('vita')}<span class="fine-parola">ultima vita</span></b>` : targhetta('Fuori'));
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><p class="cu-fine-nota">${conta('giro', r.hands, `Dopo ${r.hands === 1 ? 'una mano' : `${r.hands} mani`}`)}</p>
      <ol class="fine-punti${colonneFine(r.ranking.length)}">${r.ranking.map((p) => `<li${rigaFine({ vince: r.winners.includes(p), mio: p === me })} aria-label="${voceChi(st, [p])}: ${fine(p)}"><span class="fine-chi">${chiRiga(st, [p])}</span>${valore(p)}</li>`).join('')}</ol>${last}`;
  },
};
