// Sette e mezzo · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): il banco sopra, al centro, e i giocatori in griglia (fino a
// 11), ognuno con la pedina, il nome, le carte e il gettone che ha in gioco. Sul telefono il tuo posto non c'è: i tuoi
// gettoni sono nella barra (conti), le tue carte nella mano. hand(): le tue carte, il totale e i pulsanti. Gettoni di
// gioco senza alcun valore (nei testi solo «gettoni», B10).
//
// Le tre scene della mano (rinnovo del 22/12/2026, docs/gaming-hub/rinnovo/giochi/sette-e-mezzo.md):
// 1. La carta si sfila (SEM-1). Una carta chiesta passa prima da un fotogramma (frames, view.sfila): al posto di chi
//    gioca c'è un dorso che scivola di lato e il totale è ancora quello di prima. La carta non è in quel disegno: ce
//    l'ha solo il telefono di chi l'ha chiesta. Quanto dura lo dicono le regole (tempoCarta), uguale per tutti.
// 2. La resa dei conti (SEM-2). Prima il banco con il suo numero enorme, poi un posto alla volta: si gira la coperta e il
//    gettone vola verso il banco o verso chi l'ha preso. È un disegno solo con ritardi CSS (--sm-r, da tempiResa): la
//    coda degli stati accorcia i fotogrammi in fila (coda.js, CORTA), i ritardi no.
// 3. La mano nuova parte da sola (rules.automatica): un fotogramma senza carte (raccolta), poi si danno.
// Ciò che si anima una volta usa unaVolta (figurine.js): la posa finale è quella scritta nel CSS, quindi un ridisegno,
// una pagina ricaricata e «meno movimento» mostrano subito com'è andata.
//
// «Chiudi la partita» chiede conferma (B10): il primo tocco sceglie 'chiudi' (sel), il secondo «Chiudi» manda la mossa.
// Gesti (10 §4): nel tuo turno accanto alle tue carte c'è il mazzo: lo si trascina sulle carte (punto d'arrivo «mano») o lo
// si tocca. Dal 22/12/2026 c'è anche il pulsante «Carta», accanto a «Sto»: come nel Cucù, con il solo gesto chi gioca la
// prima volta non capiva come chiedere. Chi aspetta può gridare «Carta!» o «Stai!» a chi è di turno (il coro): sono due
// reazioni pronte, non cambiano la mano e il capotavola le spegne con le altre.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, aNome, evento, scena, chiFa, chi as chiDi, rigaFine, conta, pedina, GUARDI, targhetta, valoreFine, persone, chiRiga, manoN, segniPosto, conSegno, voceChi } from '../../apps/hub/src/frasi.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { fuoco, colonneFine } from '../../apps/hub/src/fuoco.js';
import { fattoreRitmo } from '../../apps/hub/src/coda.js';
import { coppaFine, unaVolta } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';
import { CORO } from '../../packages/giocatore/src/reazioni.js';
import { MATTA, RACCOLTA, SCOPERTA, tempiResa } from './rules.js';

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
/** Punti in breve, per le pillole e i posti (09 §2.5, poche parole): 7.5 «7½», 0.5 «½». Le frasi usano pointsText. */
const puntiBrevi = (total) => (total == null ? '' : total % 1 ? `${Math.floor(total) || ''}½` : String(total));
/** I punti di una mano come pillola, una forma sola per banco, posti e la tua mano (valutazione 39b): la stella, il
 *  numero e la parola («½ punto», «9 punti»); per chi legge con la voce «7 e mezzo punti» diventa «7 e mezzo». */
const puntiMano = (total, etichetta = `${pointsText(total)} ${total > 1 ? 'punti' : 'punto'}`, opts = {}) => (total == null ? ''
  : conta('punti', puntiBrevi(total), etichetta, { ...opts, parola: total > 1 ? 'punti' : 'punto' }));

// lo stato di un posto mentre si gioca: una targhetta piatta con la parola e il suo tono (14 §1: mai un pallino). Chi
// sballa e chi fa sette e mezzo non ce l'hanno: lo dicono i loro punti, grandi (puntiGrandi)
const STATE = { sta: ['Sta', 'spento'], fuori: ['Senza gettoni', 'spento'] };
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const inMs = (n) => `${Math.round(n)}ms`;

/** I punti di una mano scoperta: solo il numero, grande (rosso se ha sballato). La chiave cambia con i punti: un numero
 *  nuovo entra una volta sola. */
const puntiGrandi = (v, seat, classe = '') => {
  const p = v.players[seat], voce = `${pointsText(p.total)}${p.state === 'sballato' ? ', sballato' : ''}`;
  return unaVolta(`<b class="sm-punti${p.state === 'sballato' ? ' sm-rosso' : ''}" role="img" aria-label="${voce}">${puntiBrevi(p.total)}</b>`, `sm-p-${v.hand}-${seat}-${p.total}`, { classe: `sm-appare ${classe}` });
};
/** I gettoni presi o ceduti nella mano: «+1», «−1», «+2», senza pillola. */
const segno = (st, seat, d, classe = '') => unaVolta(`<b class="sm-segno ${d > 0 ? 'sm-verde' : d < 0 ? 'sm-rosso' : ''}" role="img" aria-label="${esc(nameOf(st, seat))} ${d >= 0 ? 'prende' : 'perde'} ${chipsText(Math.abs(d))}">${signed(d)}</b>`,
  `sm-d-${st.view.hand}-${seat}`, { classe: `sm-appare ${classe}` });

/** Le scene grandi di un posto, una volta per mano (SEM-5). Il reale: le due carte e «Vale doppio» (non per il banco: il
 *  suo reale non raddoppia niente). Il sette e mezzo semplice: l'etichetta. Chi sballa non ha una scena, che sembrava una
 *  festa: tremano le sue carte, il numero è rosso e il gettone se ne va (style.css), la lampada ha un guizzo (arena). */
const settemezzo = (v, seat) => {
  const p = v.players[seat];
  if (p?.state !== 'settemezzo') return '';
  return p.reale ? evento('Sette e mezzo reale!', `sm-${v.hand}-${seat}`, { livello: 3, carte: p.cards, sotto: seat === v.banco ? 'Lo ha fatto il banco' : 'Vale doppio' })
    : evento('Sette e mezzo!', `sm-${v.hand}-${seat}`, { figura: 'stelle' });
};
/** I gettoni di un posto: pillola con l'icona e il numero; il testo intero per chi legge con la voce. */
const gettoni = (v, seat, opts = {}) => conta('gettone', v.chips[seat], chipsText(v.chips[seat]), opts);
/** Pedina e nome di un posto. */
const chi = (st, seat) => `<span class="sm-chi chi${conSegno(st, seat)}" data-evita>${pedina(st, seat)}<span class="sm-nome chi-nome">${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>`;
// colonne della griglia dei posti sulla TV: fino a 6 in una fila sola; da 7 a 11 due file (.sm-molti, più compatte)
const colsFor = (n) => (n <= 6 ? Math.max(n, 1) : n <= 8 ? 4 : n <= 10 ? 5 : 6);

/** I tempi della resa dei conti nella vista di adesso (rules.js, tempiResa; il ritmo «calmo» li raddoppia come le altre
 *  attese): di(posto) è quando tocca a lui, fine quando è finita. Chi ha sballato è già a posto dall'inizio. */
function tempi(st){
  const v = st.view, reg = v.summary ? v.order.filter((p) => v.summary.esiti[p] !== 'sballato') : [];
  const t = tempiResa(reg.length), f = fattoreRitmo(st);
  return { di: (seat) => (reg.includes(seat) ? (t.inizio + t.passo * reg.indexOf(seat)) * f : 0), fine: t.fine * f };
}

/** «vale 7» sulla matta: solo a chi vede tutta la mano (mattaVale è null per gli altri: direbbe la carta coperta). */
const vale = (v, seat, c) => { const x = v.players[seat].mattaVale; return c === MATTA && x != null ? unaVolta(`vale ${puntiBrevi(x)}`, `sm-v-${v.hand}-${seat}-${x}`, { classe: 'sm-vale sm-appare' }) : ''; };

/**
 * Le carte di un posto al tavolo, con la classe del loro numero (sm-k1…sm-k8: più sono, più si sovrappongono). Ogni carta
 * sta in un .sm-c che il gioco muove da sé (data-gira: motion.js non la fa volare):
 *  - la carta che si sfila (view.sfila): una carta bianca sotto il dorso che scivola. Bianca davvero: qui il valore non
 *    c'è, nemmeno negli attributi;
 *  - l'ultima carta chiesta, scoperta: il dorso finisce di uscire;
 *  - la prima carta, quando si scopre per tutti: si gira (alla resa dei conti dopo il ritardo del posto, --sm-r).
 */
function carteBox(st, seat){
  const v = st.view, p = v.players[seat], sf = v.sfila?.seat === seat ? v.sfila : null;
  const extra = p.state === 'sballato' ? 'ferma' : '', ultima = p.cards.length - 1;
  // fra una mano e l'altra le carte vecchie tornano verso il banco; il posto resta alto uguale, così i nomi non saltano
  if (st.raccolta) return unaVolta(p.cards.map((c) => `<span class="sm-c" data-gira>${c ? cardHTML(c, { extra }) : backHTML()}</span>`).join(''), `sm-racc-${v.hand}-${seat}`, { classe: `sm-carte sm-raccolta sm-k${Math.min(Math.max(p.cards.length, 1), 8)}` });
  const pezzi = p.cards.map((c, i) => {
    if (!c) return unaVolta(backHTML(), `sm-dai-${v.hand}-${seat}`, { classe: 'sm-dai' });
    const carta = cardHTML(c, { extra }) + vale(v, seat, c);
    if (i === 0) return unaVolta(`${carta}${backHTML()}`, `sm-gira-${v.hand}-${seat}`, { classe: 'sm-gira' });
    return i === ultima && v.mossa?.type === 'carta' && v.mossa.seat === seat ? unaVolta(`${carta}${backHTML()}`, `sm-esce-${v.mossa.n}`, { classe: 'sm-esce' }) : carta;
  });
  if (sf) pezzi.push(unaVolta(`<span class="carta sm-bianca" aria-hidden="true"></span>${backHTML()}`, `sm-sfila-${sf.n}`, { classe: 'sm-sfila' }));
  const sballa = p.state === 'sballato' ? ' sm-trema' : '';
  return `<div class="sm-carte sm-k${Math.min(Math.max(pezzi.length, 1), 8)}${sballa}">${pezzi.map((x, i) => `<span class="sm-c" data-gira data-k="sm-c${i}">${x}</span>`).join('')}</div>`;
}

/** Il gettone che un posto ha in gioco, grande davanti alle sue carte (sulla TV: style.css). Chi sballa lo vede partire
 *  subito verso il banco; alla resa parte quello di chi perde e a chi prende ne arrivano uno o due. */
function pila(st, seat){
  const v = st.view, p = v.players[seat], d = v.summary?.deltas[seat] ?? 0;
  if (!p.in || st.raccolta || v.bets[seat] == null) return '';
  const via = p.state === 'sballato' || (v.summary && d < 0);
  const mio = via ? unaVolta('<i class="sm-gettone"></i>', `sm-via-${v.hand}-${seat}`, { classe: 'sm-via' }) : '<i class="sm-gettone"></i>';
  const nuovi = d > 0 ? Array.from({ length: Math.min(d, 2) }, (_, k) => unaVolta('<i class="sm-gettone"></i>', `sm-ecco-${v.hand}-${seat}-${k}`, { classe: `sm-ecco sm-ecco-${k + 1}` })).join('') : '';
  return `<span class="sm-pila" aria-hidden="true">${mio}${nuovi}</span>`;
}

// i punti dei gesti (gesti.js): il mazzo (sorgente data-trascina) e le tue carte (punto d'arrivo)
export const MAZZO = 'mazzo';
export const MANO = 'mano';
const cartaDalMazzo = (st) => (st.legal || []).find((a) => a.type === 'carta') || null;
/** Variante `cambio`: chi ha cambiato la carta coperta. La carta cambiata c'è nella vista solo per chi l'ha cambiata,
 *  per il banco e, a fine mano, per tutti: qui si disegna solo se c'è. */
const cambiataHTML = (p) => (p.cambiata ? `<span class="sm-cambiata">${targhetta('Cambiata', { tono: 'spento' })}${p.bruciata ? `<span role="img" aria-label="Carta cambiata">${cardHTML(p.bruciata, { tag: 'span', extra: 'mini-faccia' })}</span>` : ''}</span>` : '');
/** Il coro: chi aspetta grida a chi è di turno. Solo se al tavolo c'è almeno un'altra persona e le reazioni sono accese. */
const coro = (st, seat) => {
  const v = st.view;
  if (v.sfila || v.turn == null || v.turn === seat || st.table.reazioni === false || st.table.members.filter((m) => !m.bot && m.seat != null).length < 2) return '';
  return `<div class="sm-coro" role="group" aria-label="Grida ${esc(aNome(nameOf(st, v.turn)))}"><span aria-hidden="true">Grida ${esc(aNome(nameOf(st, v.turn)))}</span>${CORO.map((r) => `<button class="btn chiaro" type="button" data-act="reazione" data-r="${r.id}">${r.testo}</button>`).join('')}</div>`;
};
/** Il mazzo da cui si chiede carta: due dorsi in pila; un pulsante (si tocca, si raggiunge con la tastiera). */
const mazzoHTML = () => `<button class="sm-mazzo" type="button" data-trascina="${MAZZO}" data-act="carta" aria-label="Carta dal mazzo">${backHTML({ extra: 'pila' })}${backHTML()}</button>`;

/** I punti delle carte scoperte di chi è di turno (view.players[].open: le vedono tutti), finché la carta coperta resta
 *  coperta: una pillola con la stella, il numero e «scoperti» (sulla TV la parola si legge, style.css). Con la matta
 *  scoperta solo «Matta»: quanto vale dipende dalla coperta, e un numero direbbe una cosa sbagliata. */
const scoperti = (p) => {
  if (p.mattaAperta && p.total == null) return targhetta('Matta', { tono: 'attenzione' });
  const o = p.open, w = Math.floor(o);
  // per chi legge con la voce: «3 punti e mezzo nelle carte scoperte», «mezzo punto…»
  const detti = w ? `${w} ${w > 1 ? 'punti' : 'punto'}${o !== w ? ' e mezzo' : ''}` : 'mezzo punto';
  return o > 0 && p.total == null && p.state === 'gioca'
    ? conta('punti', puntiBrevi(o), `${detti} nelle carte scoperte`, { piccola: true, parola: o > 1 ? 'scoperti' : 'scoperto', classe: 'sm-scoperti' }) : '';
};

/** Nessuno ha ancora mosso in questa mano: nessun gettone scelto (posta libera) o il primo giocatore con la sola carta
 *  coperta, senza averla cambiata (posta fissa). */
const nessunaMossa = (v) => (v.phase === 'puntate' ? v.waiting.length === v.order.length
  : v.phase === 'giro' && v.posta === 'fissa' && v.turn === v.order[0] && v.players[v.turn]?.cards.length === 1 && !v.players[v.turn].cambiata);

/** «Il banco passa ad Anna» (livello 2, nella testa del tavolo): all'inizio di una mano con un banco diverso da quello
 *  della mano prima (il reale, o il banco senza gettoni), finché nessuno ha mosso; mai alla prima mano. La vista dice chi
 *  tiene il banco, non chi lo teneva: lo aggiunge frames() allo stato che apre la mano nuova (bancoPrima, solo
 *  interfaccia), e lo stato della mossa dopo arriva senza. */
function scenaBanco(st){
  const v = st.view;
  if (st.bancoPrima == null || st.bancoPrima === v.banco || v.hand < 2 || !nessunaMossa(v)) return '';
  return scena({ livello: 2, titolo: `Il banco passa ${aNome(nameOf(st, v.banco))}`, chiave: `sette-e-mezzo-banco-${v.hand}-${v.banco}` });
}

/** «Il banco sballa» (una volta per mano): a mano finita, se il banco ha sballato e dà un gettone a chi è rimasto. Sotto,
 *  chi tiene il banco. Livello 2: subito dopo comincia la resa dei conti, e una scena grande la coprirebbe. */
const scenaBancoSballa = (st) => {
  const v = st.view;
  return v.phase === 'riepilogo' && v.players[v.banco]?.state === 'sballato'
    ? scena({ livello: 2, titolo: 'Il banco sballa', sotto: nameOf(st, v.banco), figura: 'sballato', chiave: `sm-${v.hand}-banco-sballa` }) : '';
};

/** «Tocca al banco», sotto il nome di chi lo tiene: con la pedina e l'anello del turno, come tocca() di frasi.js; sul
 *  telefono del banco «Tocca a te». */
function toccaBanco(st){
  const v = st.view;
  if (st.me?.seat != null && st.me.seat === v.banco) return `${tocca(st, v.banco)} <small>chiede carta o sta</small>`;
  const p = chiDi(st, v.banco);
  const frase = chiFa(p, { testo: `Tocca al banco${p.bot ? soloVoce(', computer') : ''}`, anello: 'turno' });
  return `${frase}${p.assente ? segniPosto(st, v.banco) : ''} <small>${esc(p.nome)}</small>`;
}

/** Come ha finito il banco: «Il banco ha 6 e mezzo», «Il banco sballa». */
const fineBanco = (v) => (v.players[v.banco].state === 'sballato' ? 'Il banco sballa' : `Il banco ha ${pointsText(v.players[v.banco].total)}`);
/** Chi tiene il banco nella mano dopo, se cambia (null: resta, o la partita finisce). Le partite salvate prima del
 *  22/12/2026 non hanno `prossimo` nel riepilogo. */
const passaA = (v) => { const x = v.last ? null : v.summary?.prossimo ?? v.summary?.passa ?? null; return x === v.banco ? null : x; };

/** Il momento della TV (tv.js), e sul telefono di chi non siede: una frase su che cosa succede al tavolo. */
function moment(st){
  const v = st.view;
  if (st.raccolta) return 'Si danno le carte';
  if (v.sfila){
    const banco = v.sfila.seat === v.banco, p = chiDi(st, v.sfila.seat);
    return chiFa(p, { testo: banco ? 'Il banco chiede carta' : `${esc(p.nome)} chiede carta`, anello: 'turno' });
  }
  if (v.phase === 'puntate') return `Si scelgono i gettoni <small>${v.waiting.length === 1 ? 'Manca' : 'Mancano'} ${persone(st, v.waiting)}</small>`;
  if (v.phase === 'giro') return `${tocca(st, v.turn)} <small>chiede carta o sta</small>`;
  if (v.phase === 'banco') return toccaBanco(st);
  if (v.phase === 'riepilogo'){
    const tutti = v.order.every((p) => v.summary.esiti[p] === 'sballato'), x = passaA(v);
    return `${!tutti ? fineBanco(v) : v.order.length === 1 ? `${esc(nameOf(st, v.order[0]))} ha sballato` : 'Hanno sballato tutti'}${x != null ? ` <small>il banco passa ${esc(aNome(nameOf(st, x)))}</small>` : ''}`;
  }
  return 'Partita finita';
}

export default {
  moment,

  /**
   * I fotogrammi fra uno stato e l'altro. Uno solo con una pausa per volta: due di fila si accorciano (coda.js, CORTA).
   *  - Una carta chiesta: prima il dorso che si sfila (view.sfila), con la vista di PRIMA della mossa. La carta nuova la
   *    mette solo per chi l'ha chiesta; il totale nuovo per nessuno.
   *  - Una mano nuova: prima si raccolgono le carte (raccolta), poi lo stato vero. Se il banco è cambiato, lo stato che
   *    apre la mano ricorda chi lo teneva (bancoPrima, solo per la scena «Il banco passa a…»).
   */
  frames(prev, next){
    const pv = prev?.view, nv = next.view;
    if (!pv || !nv) return [{ state: next, ms: 0 }];
    const m = nv.mossa;
    if (nv.hand === pv.hand && m?.type === 'carta' && m.n === (pv.mossa?.n ?? 0) + 1){
      const sfila = { seat: m.seat, n: m.n, ms: m.ms, ...(m.seat === next.me?.seat ? { carta: nv.players[m.seat].cards.at(-1) } : {}) };
      return [{ state: { ...next, legal: [], view: { ...pv, sfila } }, ms: m.ms }, { state: next, ms: 0 }];
    }
    if (nv.hand > pv.hand){
      const arrivo = nv.banco !== pv.banco ? { ...next, bancoPrima: pv.banco } : next;
      return pv.phase === 'riepilogo' ? [{ state: { ...next, legal: [], view: pv, raccolta: true }, ms: RACCOLTA }, { state: arrivo, ms: 0 }] : [{ state: arrivo, ms: 0 }];
    }
    return [{ state: next, ms: 0 }];
  },

  /** I tuoi conti nella barra (09 §4): i tuoi gettoni e a che mano si è. Alla resa dei conti il numero nuovo arriva quando
   *  tocca a te: prima resta quello vecchio (altrimenti la barra direbbe com'è andata prima del tavolo). */
  conti(st){
    const v = st.view, seat = st.me.seat, d = v.phase === 'riepilogo' && v.players[seat].state !== 'sballato' ? v.summary.deltas[seat] : 0;
    const k = `sm-miei-${v.hand}`, miei = gettoni(v, seat, { classe: 'sm-miei-gettoni' });
    return (d ? miei.replace(/<b class="conta-n">[^<]*<\/b>/, `<b class="conta-n anima-una sm-cambia" data-anima="${k}" data-k="anima-${k}" style="--sm-r:${inMs(v.banco === seat ? tempi(st).fine : tempi(st).di(seat))}" data-poi="${v.chips[seat]}"><span>${v.chips[seat] - d}</span></b>`) : miei)
      + conta('giro', v.hands > 0 ? `${v.hand} di ${v.hands}` : v.hand, v.hands > 0 ? `Mano ${v.hand} di ${v.hands}` : `Mano ${v.hand}`, { parola: 'mano', prima: true });
  },

  /** A che punto è la partita, sulla TV (tv.js): la mano («mano 4 di 10») e, quando è l'ultima (view.last: le mani
   *  scelte, o un solo giocatore con i gettoni), «Ultima mano». */
  avanza(st){
    const v = st.view;
    return [manoN(v.hand, v.hands > 0 ? v.hands : 0), v.last ? '<span class="avanza-traguardo">Ultima mano</span>' : ''].filter(Boolean);
  },

  /** L'arena (arene.js): il banco. La lampada dondola a ogni carta data. La luce si accende piena appena esce un sette e
   *  mezzo (la chiave cambia a ogni posto che ci arriva); quando qualcuno sballa ha un guizzo (.sm-guizzo, style.css). */
  arena(st){
    const v = st.view, carte = v.players.reduce((t, p) => t + (p.cards ? p.cards.length : 0), 0);
    const sette = v.players.map((p, i) => (p.total === 7.5 && (p.state === 'settemezzo' || v.summary) ? i : -1)).filter((i) => i >= 0);
    const giu = v.players.map((p, i) => (p.state === 'sballato' ? i : -1)).filter((i) => i >= 0);
    return arena('banco', { mossa: carte ? `${v.hand}-${carte}` : null, grande: sette.length ? `${v.hand}-${sette.join('-')}` : null })
      + (giu.length ? unaVolta('', `sm-guizzo-${v.hand}-${giu.join('-')}`, { classe: 'sm-guizzo' }) : '');
  },

  table(st){
    const v = st.view, sum = !st.raccolta && (v.phase === 'riepilogo' || v.phase === 'over') ? v.summary : null;
    const me = st.me?.seat, free = v.posta === 'libera', t = tempi(st);
    const bank = v.players[v.banco];
    // sul telefono il tuo posto non è al tavolo (le tue carte sono nella mano, i tuoi gettoni nella barra)
    const others = Array.from({ length: v.seats - 1 }, (_, k) => (v.banco + 1 + k) % v.seats).filter((s) => s !== me);
    const cols = colsFor(others.length), molti = others.length > 6;
    // da 8 giocatori (sulla TV più di 6 posti oltre al banco, .sm-molti) il posto di chi è di turno un po' più grande
    // (fuoco.js: .fu-folla, .fu-turno; style.css). Niente .fu-extra: i posti che aspettano non perdono niente
    const fu = fuoco(others.length, { turno: v.phase === 'giro' ? v.turn : null, fase: v.summary ? 'risultato' : 'gioco', soglia: 6 });
    /** Una riga per posto: mentre si gioca lo stato; quando le carte sono scoperte i punti e i gettoni presi o ceduti. */
    const statoDi = (seat, turno) => {
      const p = v.players[seat];
      if (!p.in) return targhetta(STATE.fuori[0], { tono: STATE.fuori[1] });
      if (st.raccolta) return '';
      if (p.state === 'sballato') return puntiGrandi(v, seat) + segno(st, seat, (sum || v).deltas[seat]);
      if (sum) return puntiGrandi(v, seat) + (sum.esiti[seat] === 'pari' ? unaVolta(targhetta('Parità'), `sm-d-${v.hand}-${seat}`, { classe: 'sm-appare' }) : segno(st, seat, sum.deltas[seat]));
      if (p.state === 'settemezzo') return puntiGrandi(v, seat) + (p.reale ? targhetta('Reale', { tono: 'ok' }) : '');
      return (STATE[p.state] ? targhetta(STATE[p.state][0], { tono: STATE[p.state][1] }) : '') + (turno || p.mattaAperta ? scoperti(p) : '');
    };
    const seatBox = (seat, i) => {
      const p = v.players[seat], turn = v.turn === seat && v.phase === 'giro', out = sum?.esiti[seat];
      const bet = free && p.in ? (v.bets[seat] != null ? conta('gettone', v.bets[seat], `${chipsText(v.bets[seat])} in gioco`, { parola: 'in gioco', piccola: true }) : 'sceglie i gettoni') : '';
      // --sm-r: quando si scopre questo posto (alla resa dei conti il suo turno; chi sballa subito, appena vista la
      // carta); --sm-o: in che ordine riceve la carta; --sm-vx, --sm-vy: da qui al banco, per il gettone che vola
      const ritardo = sum && out !== 'sballato' ? t.di(seat) : SCOPERTA;
      const stile = `--sm-r:${inMs(ritardo)};--sm-o:${inMs(i * 40)};--sm-vx:${((cols - 1) / 2 - (i % cols)).toFixed(2)};--sm-vy:${Math.floor(i / cols) + 1};${v.sfila?.seat === seat ? `--sm-ms:${inMs(v.sfila.ms * fattoreRitmo(st))}` : ''}`;
      return `<div class="sm-posto${turn ? ' turno' : ''} sm-st-${st.raccolta && p.in ? 'gioca' : p.state}${out ? ` sm-es-${out}` : ''} t-posto${fu.posto(seat)}" style="${stile}">
        ${chi(st, seat)}
        <span class="sm-riga"><span class="sm-stato">${statoDi(seat, turn)}</span>${gettoni(v, seat, { piccola: true, classe: 'sm-gettoni' })}${free ? `<span class="sm-posta">${bet}</span>` : ''}</span>
        <div class="sm-tavola${p.cards.length + (v.sfila?.seat === seat ? 1 : 0) > (cols < 5 ? 3 : molti ? 2 : 1) ? ' sm-tante' : ''}">${pila(st, seat)}${carteBox(st, seat)}</div>${st.raccolta ? '' : cambiataHTML(p) + settemezzo(v, seat)}
      </div>`;
    };
    // il banco: il suo numero, enorme, appena gioca a carte scoperte; i gettoni presi o dati alla fine della resa
    const bankState = !st.raccolta && bank.total != null && (sum || v.phase === 'banco') ? puntiGrandi(v, v.banco)
      + (sum && sum.deltas[v.banco] ? segno(st, v.banco, sum.deltas[v.banco], 'sm-in-fondo') : '') + (sum?.saltato ? targhetta('Senza gettoni') : '') : '';
    // tavolo comune (tavolo.css): banco e giocatori sono targhe (.t-posto). Sul telefono il banco sta fermo a sinistra e
    // gli altri in una striscia accanto, nell'ordine in cui giocano (dal primo dopo il banco); le targhe sono larghe
    // quanto le loro carte e, quando non ci stanno (da tre in su), la striscia scorre di lato (.sm-scorre: la freccia)
    // le scene della testa (il banco che passa, il banco che sballa) stanno in .sm-info, che c'è su ogni schermo; la nota
    // sui gettoni solo alla prima mano (D14)
    return `<div class="sm sm-c${cols} ${molti ? 'sm-molti' : ''}${others.length > (v.banco === me ? 3 : 2) ? ' sm-scorre' : ''}${sum ? ' sm-fine-mano' : ''}${fu.classe}">
      <div class="sm-testa">
        ${v.banco === me ? '' : `<div class="sm-banco${v.phase === 'banco' ? ' turno' : ''} sm-st-${bank.state}${bankState ? ' sm-coi-punti' : ''} t-posto" style="--sm-r:${inMs(v.mossa?.type === 'carta' && v.mossa.seat === v.banco ? SCOPERTA : 0)};--sm-fine:${inMs(t.fine)};${v.sfila?.seat === v.banco ? `--sm-ms:${inMs(v.sfila.ms * fattoreRitmo(st))}` : ''}">
          <span class="sm-chi-banco">${targhetta('Banco', { tono: 'attenzione', classe: 'sm-etichetta' })}${chi(st, v.banco)}${gettoni(v, v.banco, { piccola: true, classe: 'sm-gettoni' })}</span>
          ${carteBox(st, v.banco)}<span class="sm-stato">${bankState}</span>${st.raccolta ? '' : settemezzo(v, v.banco)}
        </div>`}
        <div class="sm-info">
          ${v.hand === 1 && !sum && !st.raccolta ? `<p class="sm-nota">${free ? '' : '1 gettone a mano. '}Gettoni di gioco, senza valore.</p>` : ''}${scenaBanco(st)}${st.raccolta ? '' : scenaBancoSballa(st)}
        </div>
      </div>
      <div class="sm-giocatori t-striscia" style="--t-n: ${Math.max(others.length, 1)}">${others.map(seatBox).join('')}</div>
    </div>`;
  },

  /** La conferma di «Chiudi la partita» resta aperta finché chiudere si può ancora. */
  keep(st, sel){ return sel === 'chiudi' && (st.legal || []).some((a) => a.type === 'chiudi') ? 'chiudi' : null; },

  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    const p = v.players[seat], banco = seat === v.banco, free = v.posta === 'libera';
    const can = (type) => st.legal.some((a) => a.type === type);
    if (!p.in) return momento('Gettoni finiti');
    if (st.raccolta) return `${momento('Si danno le carte')}<div class="mano-scorre"><div class="sm-gioco sm-vuoto"></div></div>${azioni([])}`;

    // la coperta la vedi solo tu: si riconosce dal filo d'oro e dalla parola sotto. Quando la vedono tutti (hai sballato,
    // hai fatto sette e mezzo, tieni il banco e tocca a te, la mano è finita) filo e parola non ci sono più
    const segreta = (p.state === 'gioca' || p.state === 'sta') && v.phase !== 'riepilogo' && !(banco && v.phase === 'banco');
    const mia = v.sfila?.seat === seat ? v.sfila : null, extra0 = p.state === 'sballato' ? 'ferma' : '';
    const carte = p.cards.map((c, i) => `<div class="sm-mia${i === 0 ? ' sm-coperta' : ''}${i === 0 && segreta ? ' sm-segreta' : ''}">${c ? cardHTML(c, { extra: extra0 }) + vale(v, seat, c) : backHTML()}${i === 0 && segreta ? targhetta('Coperta', { tono: 'attenzione' }) : ''}</div>`);
    // la carta che arriva: il dorso scivola via da solo nel tempo di tutti gli altri schermi; chi vuole lo sposta prima
    // con il dito (.sm-dito è un riquadro che scorre di lato: lo fa il telefono, qui non si manda nessuna mossa)
    if (mia) carte.push(`<div class="sm-mia sm-arriva" data-gira style="--sm-ms:${inMs(mia.ms * fattoreRitmo(st))}">${cardHTML(mia.carta)}<span class="sm-dito">${unaVolta(backHTML(), `sm-mia-${mia.n}`, { classe: 'sm-dorso-mio' })}<i></i></span></div>`);
    const nCarte = Math.min(Math.max(carte.length, 1), 8);
    // il totale a pillola (09 §2.3), «hai 7½», poi i segni: reale, quanto hai in gioco (posta libera), il banco se lo
    // tieni tu (targhette: una parola, un tono)
    const segni = [puntiMano(p.total, `Hai ${pointsText(p.total)}`, { classe: 'sm-tuo-totale' }),
      p.reale && targhetta('Reale', { tono: 'ok' }), free && v.bets[seat] != null && conta('gettone', v.bets[seat], `${chipsText(v.bets[seat])} in gioco`, { parola: 'in gioco' }),
      banco && targhetta('Banco', { tono: 'attenzione' })].filter(Boolean).join('');
    let total = segni ? `<p class="sm-totale">${segni}</p>` : '', hint = '', extra = '', go = false, mazzo = '';
    const btns = [];
    /** Il banco e te, uno accanto all'altro, con i numeri grandi (SEM-4); alla fine anche il gettone preso o ceduto. */
    const confronto = (mio, suo, esito = '') => `<div class="sm-confronto"><span class="sm-lato"><span>Il banco</span><b${v.players[v.banco].state === 'sballato' ? ' class="sm-rosso"' : ''}>${puntiBrevi(suo)}</b></span><span class="sm-lato sm-tu"><span>Tu</span><b${p.state === 'sballato' ? ' class="sm-rosso"' : ''}>${puntiBrevi(mio)}</b></span>${esito}</div>`;

    const frase = (x) => `<span class="sm-frase">${x}</span>`;

    if (v.phase === 'puntate'){
      const bets = st.legal.filter((a) => a.type === 'punta');
      if (bets.length){
        go = true; hint = 'Quanti gettoni?';
        extra = `<div class="sm-scegli-gettoni" role="group" aria-label="Quanti gettoni">${bets.map((a) => `<button class="btn sm-btn-punta" type="button" data-act="punta:${a.amount}">${a.amount}</button>`).join('')}</div>`;
      } else hint = `${v.waiting.length === 1 ? 'Manca' : 'Mancano'} ${persone(st, v.waiting)}`;
    } else if (v.phase === 'giro' || v.phase === 'banco'){
      if (mia){
        // la tua carta sta arrivando: mazzo e «Sto» restano al loro posto, spenti, così sotto il dito non si sposta niente
        go = true; hint = 'Ecco la tua carta';
        mazzo = `<span class="sm-mazzo sm-spento" aria-hidden="true">${backHTML({ extra: 'pila' })}${backHTML()}</span>`;
        btns.push('<button class="btn" type="button" disabled>Carta</button>', '<button class="btn chiaro sm-btn-sto" type="button" disabled>Sto</button>');
      } else if (can('sto')){
        go = true; hint = 'Tocca a te';
        // la carta si chiede con il pulsante, o dal mazzo: trascinandolo sulle tue carte o toccandolo (10 §4)
        if (can('carta')){ mazzo = mazzoHTML(); btns.push('<button class="btn sm-btn-carta" type="button" data-act="carta">Carta</button>'); }
        btns.push('<button class="btn chiaro sm-btn-sto" type="button" data-act="sto">Sto</button>');
        if (can('cambia')) extra = '<button class="btn chiaro sm-btn-cambia" type="button" data-act="cambia">Cambia la carta coperta</button>';
        if (!can('carta')) extra += `<p class="sm-nota">${targhetta('Mazzo finito', { ico: 'mazzo', tono: 'attenzione' })}</p>`;
      } else if (v.confronto){
        // gioca il banco, a carte scoperte: come sei messo contro di lui. Il confronto lo fanno le regole
        const c = v.confronto;
        hint = frase({ vinci: 'Per ora vinci', perdi: 'Per ora vince il banco', pari: 'Per ora siete pari' }[c.esito]);
        total = confronto(c.tu, c.banco);
      } else if (p.state === 'sballato') hint = 'Hai sballato';
      else if (p.state === 'settemezzo') hint = 'Sette e mezzo!';
      else if (v.phase === 'banco') hint = v.sfila ? 'Il banco chiede carta' : 'Gioca il banco';
      else {
        hint = v.sfila ? moment(st) : tocca(st, v.turn);
        if (v.order[v.order.indexOf(v.turn) + 1] === seat) hint += ' <small>poi tocca a te</small>';
        else if (banco) hint += ` <small>tieni tu il banco: giochi per ultimo</small>`;
      }
      extra ||= coro(st, seat);
    } else if (v.phase === 'riepilogo' && sel === 'chiudi' && can('chiudi')){
      // B10: chiudere finisce la partita per tutti, quindi si chiede conferma; il secondo «Chiudi» manda la mossa
      go = true; hint = 'Vuoi chiudere la partita per tutti?';
      btns.push('<button class="btn sm-btn-chiudi-si" type="button" data-act="chiudi">Chiudi</button>',
        '<button class="btn chiaro sm-btn-chiudi-no" type="button" data-act="chiudi-no">Continua a giocare</button>');
    } else if (v.phase === 'riepilogo'){
      // la resa dei conti sul tuo telefono: prima com'è andata al banco, poi, quando sul tavolo tocca a te, com'è andata a
      // te. La mano nuova parte da sola: da premere resta solo «Chiudi», per chi può
      const d = v.summary.deltas[seat], out = v.summary.esiti[seat], t = tempi(st), subito = out === 'sballato';
      const poi = banco ? (d > 0 ? `Prendi ${chipsText(d)}` : d < 0 ? `Dai ${chipsText(-d)}` : 'Parità')
        : { doppio: 'Il reale vale doppio', vince: 'Hai vinto', pari: 'Parità con il banco', sballato: 'Hai sballato' }[out] || 'Vince il banco';
      const x = passaA(v);
      const sotto = [v.summary.saltato && 'banco senza gettoni', v.last ? 'poi la classifica' : x === seat ? 'il banco passa a te' : x != null ? `il banco passa ${esc(aNome(nameOf(st, x)))}` : 'tra poco comincia la prossima mano'].filter(Boolean).join(' · ');
      const finale = `${frase(poi)} <small>${sotto}</small>`;
      hint = subito ? finale : `<span class="sm-tempi" style="--sm-r:${inMs(banco ? t.fine : t.di(seat))}">${unaVolta(frase(banco ? `Hai ${pointsText(p.total)}` : fineBanco(v)), `sm-t1-${v.hand}`, { classe: 'sm-prima' })}${unaVolta(finale, `sm-t2-${v.hand}`, { classe: 'sm-poi' })}</span>`;
      const gett = d ? `<span class="sm-lato" style="--sm-r:${inMs(subito ? 0 : banco ? t.fine : t.di(seat))}"><span>Gettoni</span>${segno(st, seat, d)}</span>` : '';
      total = banco ? `<div class="sm-confronto"><span class="sm-lato sm-tu"><span>Il banco</span><b${p.state === 'sballato' ? ' class="sm-rosso"' : ''}>${puntiBrevi(p.total)}</b></span>${gett}</div>` : confronto(p.total, v.players[v.banco].total, gett);
      if (can('chiudi') && !v.last) btns.push('<button class="btn chiaro sm-btn-chiudi" type="button" data-act="chiudi" aria-label="Chiudi la partita">Chiudi</button>');
    }
    // le tue carte sono il punto d'arrivo del mazzo (si accendono quando lo si trascina); il mazzo sta alla loro destra
    return `${momento(hint, { turno: go })}
      <div class="mano-scorre" data-entra=".7"><div class="sm-gioco${mazzo ? ' sm-con-mazzo' : ''}${v.phase === 'riepilogo' ? ' sm-riepilogo' : ''}"><div class="sm-mie sm-n${nCarte}${p.state === 'sballato' ? ' sm-trema' : ''}" data-drop="${MANO}">${carte.join('')}</div>${mazzo}</div>${total}${cambiataHTML(p)}${extra}</div>${azioni(btns)}`;
  },

  tap(){ return { sel: null }; },

  /** Gesti (10 §3): il mazzo, nel tuo turno, va sulle tue carte. Le carte della mano non si muovono. */
  bersagli(st, carte){
    return carte.length === 1 && carte[0] === MAZZO && cartaDalMazzo(st) ? [MANO] : [];
  },

  /** Il mazzo lasciato sulle tue carte (o toccato: data-act) chiede una carta. */
  lascia(st, carte, chiave){
    const m = carte.length === 1 && carte[0] === MAZZO && chiave === MANO ? cartaDalMazzo(st) : null;
    return m ? { action: m, sel: null } : null;
  },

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
    const title = r.draw ? `Parità in testa: ${names(st, r.winners)}` : (me == null ? `Vince ${esc(nameOf(st, r.winners[0]))}` : (r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nameOf(st, r.winners[0]))}`));
    // i gettoni con l'icona e la parola (09 §2.3, 14 §1); per chi legge con la voce, la riga dice «Anna: 12 gettoni»
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><p class="sm-fine-nota">${conta('giro', r.hands, `Dopo ${r.hands === 1 ? 'una mano' : `${r.hands} mani`}`, { parola: r.hands === 1 ? 'mano' : 'mani', piccola: true })}</p>
      <ol class="fine-punti${colonneFine(r.ranking.length)}">${r.ranking.map((s) => `<li${rigaFine({ vince: r.winners.includes(s), mio: s === me })} aria-label="${voceChi(st, [s])}: ${chipsText(r.chips[s])}"><span class="fine-chi">${chiRiga(st, [s])}</span>${valoreFine(r.chips[s], { ico: 'gettone' })}</li>`).join('')}</ol>`;
  },
};
