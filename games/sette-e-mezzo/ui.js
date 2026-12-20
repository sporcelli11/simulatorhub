// Sette e mezzo · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): banco in evidenza, giocatori in griglia (fino a 11 più
// il banco), ognuno con la pedina, il nome e i gettoni a pillola (pelle «Sul tavolo», 09). Sul telefono il tuo posto
// non c'è: i tuoi gettoni e la mano sono nella barra (conti), le tue carte nella mano. hand(): la carta coperta, il
// totale e i pulsanti, solo sul telefono, senza frasi di spiegazione (stanno nelle regole). Gettoni di gioco senza
// alcun valore (nei testi solo «gettoni», B10); con la posta fissa (l'unica che si può scegliere) nei testi non si parla
// di quanto si mette. Il sette e mezzo reale «dà il doppio».
// «Chiudi la partita» chiede conferma (B10): il primo tocco sceglie 'chiudi' (sel), il secondo «Chiudi» manda la mossa.
// Gesti (10 §4): «Carta» non è un pulsante. Nel tuo turno accanto alle tue carte c'è il mazzo: lo si trascina sulle
// carte (punto d'arrivo «mano») o lo si tocca. Restano pulsanti le scelte che non sono una carta: gettoni, «Sto», «Chiudi».
// Regia del tavolo (13 §5, 13/12): il momento dice che cosa si fa («Tocca ad Anna <small>carta o sta</small>», «Tocca al
// banco <small>Anna</small>»); al posto di chi è di turno la pillola con i punti delle sue carte scoperte (view.players[].
// open, pubblici); «Il banco passa a Bruno» (livello 2) all'inizio di una mano con un banco nuovo, finché nessuno ha
// mosso; «Il banco sballa» (livello 3) a mano finita; «Ultima mano» nella barra; da 8 giocatori il posto di chi è di
// turno un po' più grande sulla TV (fuoco.js, style.css). Nessuna scena per «Sto» o per una carta.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, aNome, evento, scena, chiFa, chi as chiDi, rigaFine, conta, pedina, GUARDI, targhetta, valoreFine, persone, chiRiga, manoN, segniPosto, conSegno, voceChi } from '../../apps/hub/src/frasi.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { fuoco, colonneFine } from '../../apps/hub/src/fuoco.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';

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

// lo stato di un posto: una targhetta piatta con la parola e il suo tono (14 §1: mai un pallino); il sette e mezzo lo
// dicono i punti accanto («7½»), il reale la sua parola
const STATE = { sta: ['Sta', 'spento'], sballato: ['Sballato', 'errore'], fuori: ['Senza gettoni', 'spento'] };
const stateText = (p) => { const x = p.reale ? ['Reale', 'ok'] : p.state === 'gioca' ? null : STATE[p.state]; return x ? targhetta(x[0], { tono: x[1] }) : ''; };
const OUTCOME = { vince: ['Vince', 'ok'], perde: ['Perde', 'errore'], pari: ['Pari', 'spento'], sballato: ['Sballato', 'errore'] };
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
/** I gettoni vinti o persi nella mano: pillola con il segno, il numero e la parola («+2 gettoni»), verde o rossa. */
const delta = (d, chi = '') => (d ? conta('gettone', signed(d), `${chi}${d > 0 ? 'prende' : 'perde'} ${chipsText(Math.abs(d))}`.replace(/^./, (c) => c.toUpperCase()), { piccola: true, tono: d > 0 ? 'piu' : 'meno' }) : '');
// chi ha sballato: carte spente come le carte ferme (.ferma), non trasparenti (05 P0-7)
const cardsHTML = (p) => p.cards.map((c) => (c ? cardHTML(c, { extra: p.state === 'sballato' ? 'ferma' : '' }) : backHTML())).join('');
/** M9: «Sette e mezzo!» sul tavolo quando un posto ci arriva (una volta per mano e posto). */
const settemezzo = (v, seat) => (v.players[seat]?.state === 'settemezzo' ? evento(v.players[seat].reale ? 'Sette e mezzo reale!' : 'Sette e mezzo!', `sm-${v.hand}-${seat}`, { livello: v.players[seat].reale ? 3 : 2, figura: 'stelle' })
  // chi sballa: la carta che trema con lo sbuffo (figurine.js), una volta per mano e posto
  : v.players[seat]?.state === 'sballato' ? evento('Sballato', `sm-sb-${v.hand}-${seat}`, { figura: 'sballato' }) : '');
/** Stato e punti in una riga: le targhette e i punti, separati da uno spazio. */
const riga = (...parti) => parti.filter(Boolean).join(' ');
/** I gettoni di un posto: pillola con l'icona e il numero; il testo intero per chi legge con la voce. */
const gettoni = (v, seat, opts = {}) => conta('gettone', v.chips[seat], chipsText(v.chips[seat]), opts);
/** Pedina e nome di un posto. */
const chi = (st, seat) => `<span class="sm-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="sm-nome chi-nome">${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>`;
// colonne della griglia dei posti sulla TV: fino a 6 in una fila sola; da 7 a 11 due file (.sm-molti, più compatte)
const colsFor = (n) => (n <= 6 ? Math.max(n, 1) : n <= 8 ? 4 : n <= 10 ? 5 : 6);
/** Le carte di un posto, con la classe del loro numero (sm-k1…sm-k8): sulla TV si sovrappongono di più quando sono tante. */
const carteBox = (p) => `<div class="sm-carte sm-k${Math.min(Math.max(p.cards.length, 1), 8)}">${cardsHTML(p)}</div>`;

// i punti dei gesti (gesti.js): il mazzo (sorgente data-trascina) e le tue carte (punto d'arrivo)
export const MAZZO = 'mazzo';
export const MANO = 'mano';
const cartaDalMazzo = (st) => (st.legal || []).find((a) => a.type === 'carta') || null;
/** Variante `cambio`: chi ha cambiato la carta coperta. La carta cambiata c'è nella vista solo per chi l'ha cambiata,
 *  per il banco e, a fine mano, per tutti: qui si disegna solo se c'è. */
const cambiataHTML = (p) => (p.cambiata ? `<span class="sm-cambiata">${targhetta('Cambiata', { tono: 'spento' })}${p.bruciata ? `<span role="img" aria-label="Carta cambiata">${cardHTML(p.bruciata, { tag: 'span', extra: 'mini-faccia' })}</span>` : ''}</span>` : '');
/** Il mazzo da cui si chiede carta: due dorsi in pila; un pulsante (si tocca, si raggiunge con la tastiera). */
const mazzoHTML = () => `<button class="sm-mazzo" type="button" data-trascina="${MAZZO}" data-act="carta" aria-label="Carta dal mazzo">${backHTML({ extra: 'pila' })}${backHTML()}</button>`;

/** I punti delle carte scoperte di chi è di turno (view.players[].open: le vedono tutti), finché la carta coperta resta
 *  coperta: una pillola con la stella, il numero e «scoperti» (sulla TV la parola si legge, style.css). */
const scoperti = (p) => {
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

/** «Il banco sballa» (livello 3, una volta per mano): a mano finita, se il banco ha sballato e paga chi è rimasto. Sotto,
 *  chi tiene il banco. Prende il posto dell'etichetta «Sballato» del banco: lo stesso evento, detto una volta. */
const scenaBancoSballa = (st) => {
  const v = st.view;
  return v.phase === 'riepilogo' && v.players[v.banco]?.state === 'sballato'
    ? scena({ livello: 3, titolo: 'Il banco sballa', sotto: nameOf(st, v.banco), figura: 'sballato', chiave: `sm-${v.hand}-banco-sballa` }) : '';
};

/** «Tocca al banco», sotto il nome di chi lo tiene: con la pedina e l'anello del turno, come tocca() di frasi.js; sul
 *  telefono del banco «Tocca a te». */
function toccaBanco(st){
  const v = st.view;
  if (st.me?.seat != null && st.me.seat === v.banco) return `${tocca(st, v.banco)} <small>carta o sta</small>`;
  const p = chiDi(st, v.banco);
  const frase = chiFa(p, { testo: `Tocca al banco${p.bot ? soloVoce(', computer') : ''}`, anello: 'turno' });
  return `${frase}${p.assente ? segniPosto(st, v.banco) : ''} <small>${esc(p.nome)}</small>`;
}

/** Il momento della TV (tv.js), e sul telefono di chi non siede: una frase su che cosa succede al tavolo. */
function moment(st){
  const v = st.view;
  if (v.phase === 'puntate') return `Si scelgono i gettoni <small>${v.waiting.length === 1 ? 'Manca' : 'Mancano'} ${persone(st, v.waiting)}</small>`;
  if (v.phase === 'giro') return `${tocca(st, v.turn)} <small>carta o sta</small>`;
  if (v.phase === 'banco') return toccaBanco(st);
  if (v.phase === 'riepilogo') return v.summary.passa != null ? `Mano finita <small>il banco passa ${esc(aNome(nameOf(st, v.summary.passa)))}</small>` : 'Mano finita';
  return 'Partita finita';
}

export default {
  moment,

  /** Se il banco è il computer, il riepilogo della mano resta visibile qualche secondo prima della mano nuova. Quando la
   *  mano nuova ha un altro banco, lo stato che la apre ricorda chi lo teneva prima (bancoPrima, solo per la scena «Il
   *  banco passa a…»: lo stato vero non cambia). */
  frames(prev, next){
    const pv = prev?.view, nv = next.view;
    const arrivo = pv && nv && nv.hand > pv.hand && nv.banco !== pv.banco ? { ...next, bancoPrima: pv.banco } : next;
    if (pv?.phase === 'riepilogo' && nv && nv.phase !== 'riepilogo' && memberOf(prev, pv.banco)?.bot){
      return [{ state: { ...prev, legal: [] }, ms: 3500 }, { state: arrivo, ms: 0 }];
    }
    return [{ state: arrivo, ms: 0 }];
  },

  /** I tuoi conti nella barra (09 §4): i tuoi gettoni e a che mano si è. */
  conti(st){
    const v = st.view;
    return gettoni(v, st.me.seat, { classe: 'sm-miei-gettoni' })
      + conta('giro', v.hands > 0 ? `${v.hand} di ${v.hands}` : v.hand, v.hands > 0 ? `Mano ${v.hand} di ${v.hands}` : `Mano ${v.hand}`, { parola: 'mano', prima: true });
  },

  /** A che punto è la partita, sulla TV (tv.js): la mano («mano 4 di 10») e, quando è l'ultima (view.last: le mani
   *  scelte, o un solo giocatore con i gettoni), «Ultima mano». */
  avanza(st){
    const v = st.view;
    return [manoN(v.hand, v.hands > 0 ? v.hands : 0), v.last ? '<span class="avanza-traguardo">Ultima mano</span>' : ''].filter(Boolean);
  },

  /** L'arena (arene.js): il banco. La lampada dondola a ogni carta data; quando qualcuno fa sette e mezzo, a fine mano,
   *  la luce si accende piena. */
  arena(st){
    const v = st.view, carte = v.players.reduce((t, p) => t + (p.cards ? p.cards.length : 0), 0);
    const sette = v.summary && v.players.some((p) => p.total === 7.5);
    return arena('banco', { mossa: carte ? `${v.hand}-${carte}` : null, grande: sette ? v.hand : null });
  },

  table(st){
    const v = st.view, sum = v.phase === 'riepilogo' || v.phase === 'over' ? v.summary : null;
    const me = st.me?.seat, free = v.posta === 'libera';
    const bank = v.players[v.banco];
    // sul telefono il tuo posto non è al tavolo (le tue carte sono nella mano, i tuoi gettoni nella barra)
    const others = Array.from({ length: v.seats - 1 }, (_, k) => (v.banco + 1 + k) % v.seats).filter((s) => s !== me);
    // da 8 giocatori (sulla TV più di 6 posti oltre al banco, .sm-molti) il posto di chi è di turno un po' più grande
    // (fuoco.js: .fu-folla, .fu-turno; style.css). Niente .fu-extra: i posti che aspettano non perdono niente
    const fu = fuoco(others.length, { turno: v.phase === 'giro' ? v.turn : null, fase: sum ? 'risultato' : 'gioco', soglia: 6 });
    const seatBox = (seat) => {
      const p = v.players[seat], turn = v.turn === seat && (v.phase === 'giro');
      const out = sum?.esiti[seat];
      const d = sum ? sum.deltas[seat] : 0;
      const pill = delta(d, `${nameOf(st, seat)} `);
      // l'esito: la targhetta e i gettoni con il segno; il reale: la frase intera, sulla TV con 8-12 giocatori (posti
      // stretti, style.css) la forma breve «Doppio +2 gettoni»
      const badge = sum && out ? (out === 'doppio' ? `<span class="sm-lungo">il reale dà il doppio: ${chipsText(d)}</span><span class="sm-breve">${targhetta('Doppio', { tono: 'ok' })}${pill}</span>`
        : `${targhetta(OUTCOME[out][0], { tono: OUTCOME[out][1] })}${pill}`) : stateText(p);
      const bet = free && p.in ? (v.bets[seat] != null ? conta('gettone', v.bets[seat], `${chipsText(v.bets[seat])} in gioco`, { parola: 'in gioco', piccola: true }) : 'sceglie i gettoni') : '';
      // lo stato subito sotto il nome (valutazione 16): sul telefono basso (360×640) sotto le carte finiva tagliato
      return `<div class="sm-posto${turn ? ' turno' : ''} sm-st-${p.state}${out ? ` sm-es-${out}` : ''} t-posto${fu.posto(seat)}">
        ${chi(st, seat)}<span class="sm-stato">${riga(badge, p.in && p.total != null && p.state !== 'gioca' ? puntiMano(p.total, undefined, { piccola: true }) : '', turn ? scoperti(p) : '')}</span>
        ${gettoni(v, seat, { piccola: true, classe: 'sm-gettoni' })}
        ${free ? `<span class="sm-posta">${bet}</span>` : ''}
        ${carteBox(p)}${cambiataHTML(p)}${settemezzo(v, seat)}
      </div>`;
    };
    const bankState = sum ? `${delta(sum.deltas[v.banco], 'Il banco ')}${sum.saltato ? targhetta('Senza gettoni') : ''}` : stateText(bank);
    // tavolo comune (tavolo.css): banco e giocatori sono targhe (.t-posto). Sul telefono il banco sta fermo a sinistra e
    // gli altri in una striscia accanto, nell'ordine in cui giocano (dal primo dopo il banco); le targhe sono larghe
    // quanto le loro carte e, quando non ci stanno (da tre in su), la striscia scorre di lato (.sm-scorre: la freccia)
    // il banco che sballa lo dice «Il banco sballa» (scenaBancoSballa), non l'etichetta «Sballato» del suo posto
    // le scene della testa (il banco che passa, il banco che sballa) stanno in .sm-info, che c'è su ogni schermo
    return `<div class="sm sm-c${colsFor(others.length)} ${others.length > 6 ? 'sm-molti' : ''}${others.length > (v.banco === me ? 3 : 2) ? ' sm-scorre' : ''}${sum ? ' sm-fine-mano' : ''}${fu.classe}">
      <div class="sm-testa">
        ${v.banco === me ? '' : `<div class="sm-banco${v.phase === 'banco' ? ' turno' : ''} sm-st-${bank.state} t-posto">
          ${targhetta('Banco', { tono: 'attenzione', classe: 'sm-etichetta' })}
          ${chi(st, v.banco)}<span class="sm-stato">${riga(bankState, bank.total != null && (sum || v.phase === 'banco') ? puntiMano(bank.total, undefined, { piccola: true }) : '')}</span>
          ${gettoni(v, v.banco, { piccola: true, classe: 'sm-gettoni' })}
          ${carteBox(bank)}${bank.state === 'sballato' ? '' : settemezzo(v, v.banco)}
        </div>`}
        <div class="sm-info">
          <p class="sm-nota">${free ? '' : '1 gettone a mano. '}Gettoni di gioco, senza valore.</p>${scenaBanco(st)}${scenaBancoSballa(st)}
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

    // la coperta la vedi solo tu: si riconosce dal filo d'oro e dalla parola sotto
    // a mano finita si vede tutto: la parola «Coperta» serve solo mentre si gioca
    const coperta = v.phase !== 'riepilogo';
    const cards = p.cards.map((c, i) => `<div class="sm-mia${i === 0 ? ' sm-coperta' : ''}">${c ? cardHTML(c) : backHTML()}${i === 0 && coperta ? targhetta('Coperta', { tono: 'attenzione' }) : ''}</div>`).join('');
    const nCarte = Math.min(Math.max(p.cards.length, 1), 8);
    // il totale a pillola (09 §2.3), «hai 7½», poi i segni: reale, quanto hai in gioco (posta libera), il banco se lo
    // tieni tu (targhette: una parola, un tono)
    const segni = [puntiMano(p.total, `Hai ${pointsText(p.total)}`, { classe: 'sm-tuo-totale' }),
      p.reale && targhetta('Reale', { tono: 'ok' }), free && v.bets[seat] != null && conta('gettone', v.bets[seat], `${chipsText(v.bets[seat])} in gioco`, { parola: 'in gioco' }),
      banco && targhetta('Banco', { tono: 'attenzione' })].filter(Boolean).join('');
    const total = segni ? `<p class="sm-totale">${segni}</p>` : '';
    let hint = '', extra = '', go = false, mazzo = '';
    const btns = [];

    if (v.phase === 'puntate'){
      const bets = st.legal.filter((a) => a.type === 'punta');
      if (bets.length){
        go = true; hint = 'Quanti gettoni?';
        extra = `<div class="sm-scegli-gettoni" role="group" aria-label="Quanti gettoni">${bets.map((a) => `<button class="btn sm-btn-punta" type="button" data-act="punta:${a.amount}">${a.amount}</button>`).join('')}</div>`;
      } else hint = `${v.waiting.length === 1 ? 'Manca' : 'Mancano'} ${persone(st, v.waiting)}`;
    } else if (v.phase === 'giro' || v.phase === 'banco'){
      if (can('sto')){
        go = true; hint = 'Tocca a te';
        // la carta si chiede dal mazzo: trascinandolo sulle tue carte o toccandolo (10 §4)
        if (can('carta')) mazzo = mazzoHTML();
        btns.push('<button class="btn chiaro sm-btn-sto" type="button" data-act="sto">Sto</button>');
        if (can('cambia')) btns.push('<button class="btn chiaro sm-btn-cambia" type="button" data-act="cambia" aria-label="Cambia la carta coperta">Cambia</button>');
        if (!can('carta')) extra = `<p class="sm-nota">${targhetta('Mazzo finito', { ico: 'mazzo', tono: 'attenzione' })}</p>`;
      } else if (p.state === 'sballato') hint = 'Hai sballato';
      else if (p.state === 'settemezzo') hint = 'Sette e mezzo!';
      else hint = v.phase === 'banco' ? 'Gioca il banco' : tocca(st, v.turn);
    } else if (v.phase === 'riepilogo' && sel === 'chiudi' && can('chiudi')){
      // B10: chiudere finisce la partita per tutti, quindi si chiede conferma; il secondo «Chiudi» manda la mossa
      go = true; hint = 'Chiudi la partita per tutti?';
      btns.push('<button class="btn sm-btn-chiudi-si" type="button" data-act="chiudi">Chiudi</button>',
        '<button class="btn chiaro sm-btn-chiudi-no" type="button" data-act="chiudi-no">Continua</button>');
    } else if (v.phase === 'riepilogo'){
      const d = v.summary.deltas[seat], out = v.summary.esiti[seat];
      // una riga: com'è andata (parole) e quanti gettoni (la pillola con il segno); il resto (chi passa il banco, chi dà
      // la mano) piccolo sotto
      const sotto = [];
      const pill = d ? conta('gettone', signed(d), `${d > 0 ? 'Prendi' : banco ? 'Dai' : 'Perdi'} ${chipsText(Math.abs(d))}`, { tono: d > 0 ? 'piu' : 'meno', classe: 'conta-momento' }) : '';
      hint = (banco ? (d > 0 ? 'Prendi' : d < 0 ? 'Dai' : 'Pari')
        : out === 'doppio' ? 'Il reale dà il doppio'
        : out === 'vince' ? 'Hai vinto'
        : out === 'pari' ? 'Pari con il banco'
        : out === 'sballato' ? 'Sballato' : 'Vince il banco') + pill;
      if (!banco && v.summary.passa === seat) sotto.push('il banco passa a te');
      if (v.summary.saltato) sotto.push('banco senza gettoni');
      if (can('avanti')){ go = true; btns.push(`<button class="btn" type="button" data-act="avanti">${v.last ? 'Classifica' : 'Prossima mano'}</button>`); }
      else sotto.push(`dà le carte ${esc(nameOf(st, v.banco))}`);
      if (sotto.length) hint += ` <small>${sotto.join(' · ')}</small>`;
      if (can('chiudi') && !v.last) btns.push('<button class="btn chiaro sm-btn-chiudi" type="button" data-act="chiudi" aria-label="Chiudi la partita">Chiudi</button>');
    }
    // le tue carte sono il punto d'arrivo del mazzo (si accendono quando lo si trascina); il mazzo sta alla loro destra
    return `${momento(hint, { turno: go })}
      <div class="mano-scorre"><div class="sm-gioco${mazzo ? ' sm-con-mazzo' : ''}${v.phase === 'riepilogo' ? ' sm-riepilogo' : ''}"><div class="sm-mie sm-n${nCarte}" data-drop="${MANO}">${cards}</div>${mazzo}</div>${total}${cambiataHTML(p)}${extra}</div>${azioni(btns)}`;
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
    const title = r.draw ? `Pari in testa: ${names(st, r.winners)}` : (me == null ? `Vince ${esc(nameOf(st, r.winners[0]))}` : (r.winners[0] === me ? 'Hai vinto' : `Vince ${esc(nameOf(st, r.winners[0]))}`));
    // i gettoni con l'icona e la parola (09 §2.3, 14 §1); per chi legge con la voce, la riga dice «Anna: 12 gettoni»
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><p class="sm-fine-nota">${conta('giro', r.hands, `Dopo ${r.hands === 1 ? 'una mano' : `${r.hands} mani`}`, { parola: r.hands === 1 ? 'mano' : 'mani', piccola: true })}</p>
      <ol class="fine-punti${colonneFine(r.ranking.length)}">${r.ranking.map((s) => `<li${rigaFine({ vince: r.winners.includes(s), mio: s === me })} aria-label="${voceChi(st, [s])}: ${chipsText(r.chips[s])}"><span class="fine-chi">${chiRiga(st, [s])}</span>${valoreFine(r.chips[s], { ico: 'gettone' })}</li>`).join('')}</ol>`;
  },
};
