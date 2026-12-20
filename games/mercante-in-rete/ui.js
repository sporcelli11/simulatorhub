// Mercante in fiera · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): i gettoni in tavola, carte premio coperte con il loro
//   valore, la carta in asta o la carta appena estratta, i giocatori (fino a 20) con pedina, gettoni e carte a pillola
//   (pelle «Sul tavolo», 09). Gettoni di gioco senza valore (B10): nei testi solo «gettoni» e «in tavola».
//   Sul telefono il tuo posto non c'è (i tuoi gettoni e le tue carte sono nella barra) e le spiegazioni sono nascoste.
// hand(): sul telefono, le proprie figure, i pulsanti d'offerta, la compravendita, i comandi del mercante; frasi corte.
// Le figure sono disegni nostri in SVG sui soggetti del mazzo tradizionale (vedi figure.js).
// Tocchi: data-play="<figura>" sceglie una propria carta da vendere; data-act="offri:6", "lotto:2",
// "vendi:<figura>:<prezzo>", "togli:<figura>", "compra:<figura>", "aggiudica", "ritira", "estrai", "scopri".
// Gesti (10 §4): durante l'estrazione sopra le tue carte c'è il banco (punto d'arrivo «banco»). Vendere: la carta si
// trascina sul banco (o si tocca) e si sceglie il prezzo tra i gettoni; le carte in vendita stanno sul banco con il
// cartellino e si ritirano trascinandole in mano (punto d'arrivo «mano», le tue carte) o toccandole. Niente pulsante
// «Togli dalla vendita»; restano i gettoni (asta, lotti, prezzi, «Compra»).
// Regia della TV (13 §5): in basso il momento dice chi fa che cosa («Sceglie Anna», «Fate le offerte dal telefono»,
// «Offre di più Bruno», «Estrae Anna», «Anna scopre il 3° premio»), così il centro non lo ripete e la figura resta
// grande. Scene, ognuna una volta e solo finché è l'ultima cosa successa: «Venduta» con il martelletto (livello 2, al
// centro), «Persa» accanto al posto di chi perde la carta estratta (2), il premio senza padrone «Di nessuno» (2),
// «Si estrae» alla fine dell'asta (3, una volta per partita). Niente scena per le offerte e per le carte in vendita.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, aNome, rigaFine, conta, pedina, dettagli, tuoTurno, scena, GUARDI, targhetta, valoreFine, chiFa, chi as chiDi, persone, chiRiga, segniPosto, conSegno } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { figura, nomeFigura, disegnoFigura } from './figure.js';
import { figurinaUnaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';

const memberOf = (st, seat) => st.table.members.find((m) => m.seat === seat);
const nameOf = (st, seat) => memberOf(st, seat)?.name || `Posto ${seat + 1}`;
const who = (st, seat) => esc(nameOf(st, seat));
export const coinsText = (n) => (n === 1 ? '1 gettone' : `${n} gettoni`);
const cardsText = (n) => (n === 1 ? '1 carta' : `${n} carte`);
const NOTE = 'Sono gettoni di gioco, senza valore.';
// fino a 6 posti una fila sola: in due file (6 posti in quattro colonne) i posti salivano sopra premi e asta (valutazione 31)
const colsFor = (n) => (n <= 6 ? n : n <= 8 ? 4 : n <= 10 ? 5 : n <= 12 ? 6 : n <= 14 ? 7 : n <= 16 ? 8 : n <= 18 ? 9 : 10);
/** Nome del premio: il più ricco è il primo. index 0 = il più piccolo. */
const prizeName = (v, index) => `${v.prizes.length - index}° premio`;
/** Il premio in breve: l'ordinale «1°» (sul telefono basta quello accanto al dorso; la parola «premio» resta sulla TV). */
/** Da quante carte in vendita la fila delle vendite va su tre righe sulla TV (1920×1080, da 7 posti): allora la testa e
 *  i posti si stringono (style.css, .mr-tante), altrimenti la terza riga finiva sotto i posti (hub-partita B-7). */
const TANTE_VENDITE = 10;
/** Da qui le vendite vanno su due righe sulla TV: la testa perde le carte coperte dei premi, altrimenti con i nomi
 *  di chi vende la seconda riga finiva sui posti (hub-partita B-7, Mercante in 8 con 7 vendite). */
const PARECCHIE_VENDITE = 5;
/** Da qui le vendite perdono anche il nome della carta (resta il disegno; il nome è nell'etichetta): style.css,
 *  .mr-tantissime. Uguale a TANTE_VENDITE: con i nomi delle carte, da 10 a 12 vendite su una riga ciascuna arrivavano
 *  ancora ai posti (hub-partita B-7, 1 volta su 4). */
const TANTISSIME_VENDITE = 10;
/** Da qui (TV) le vendite sono una folla: del prezzo restano il gettone e il numero (la parola è nell'etichetta), così
 *  stanno in tre righe e non salgono sopra i posti (audit visivo del 10/12: 25 vendite in otto). */
const FOLLA_VENDITE = 16;
const prizeOrd = (v, index) => `${v.prizes.length - index}°<span class="mr-premio-parola"> premio</span>`;

/** Una figura scoperta. */
export function figHTML(id, { tag = 'div', extra = '', attrs = '' } = {}){
  const f = figura(id);
  if (!f) return '';
  return `<${tag} class="mr-fig ${extra}" style="border-color:${f.colore}" data-fig="${f.id}" ${attrs}>${disegnoFigura(f.id)}<span class="mr-fig-nome${f.nome.split(/[ ’]/).some((w) => w.length >= 11) ? ' mr-lungo' : ''}">${f.nome.replace('’', '’<wbr>')}</span></${tag}>`;
}
const backHTML = (extra = '') => `<div class="mr-fig mr-dorso ${extra}" aria-hidden="true"></div>`;
const figs = (cards, extra = '') => cards.map((c) => figHTML(c, { extra })).join('');
const names = (cards) => cards.map(nomeFigura).join(', ');
// i punti d'arrivo dei gesti (gesti.js): il banco delle vendite e le tue carte
export const BANCO = 'banco';
export const MANO = 'mano';
const mossaDi = (st, type, card) => (st.legal || []).find((a) => a.type === type && a.card === card) || null;
/** Un numero di gettoni con l'icona e la parola (14 §1: icona + numero solo per persone e minuti). n: numero o «+8». */
const gett = (n) => `<span class="mr-gett">${icona('gettone')}<span class="mr-n">${n}</span> <span class="mr-u">${Math.abs(parseInt(n, 10)) === 1 ? 'gettone' : 'gettoni'}</span></span>`;
/** Le etichette della scena («In tavola», «In vendita», «Estratta», il premio): targhette piatte con il tono
 *  dell'attenzione (valutazione 40), non nastri con lo spessore: non si toccano. */
const etichetta = (t) => targhetta(t, { tono: 'attenzione', classe: 'mr-etichetta' });
/** Le carte in vendita tra giocatori, sulla TV (valutazione 38): ognuna come un'entità, la figura con il suo nome
 *  scritto, la pedina di chi la vende e il prezzo con l'icona e la parola; il nome intero per chi legge con la voce.
 *  Revisione del 06/12: senza il nome da lontano non si sapeva che cosa è in vendita; quando due persone al tavolo
 *  hanno la stessa iniziale (Mariangela e Massimiliano), accanto alla pedina c'è anche il nome di chi vende. */
const offertaHTML = (st, o, doppie) => `<span class="mr-offerta-voce" role="img" aria-label="${esc(nomeFigura(o.card))} di ${who(st, o.seat)}: ${coinsText(o.price)}">${figHTML(o.card, { tag: 'span', extra: 'mr-mini-fig' })}<span class="mr-offerta-dati"><span class="mr-offerta-nome">${esc(nomeFigura(o.card))}</span><span class="mr-offerta-chi">${pedina(st, o.seat)}${doppie.has(o.seat) ? `<span class="mr-offerta-di">${who(st, o.seat)}</span>` : ''}${gett(o.price)}</span></span></span>`;
/** I posti di chi ha la stessa iniziale di un altro al tavolo: la pedina da sola non basta a dire chi è. → Set */
function iniziali(st){
  const ms = (st.table.members || []).filter((m) => m.seat != null);
  const lettera = (m) => String(m.name || '?')[0].toUpperCase();
  return new Set(ms.filter((m) => ms.some((x) => x !== m && lettera(x) === lettera(m))).map((m) => m.seat));
}

/** La carta (o le carte) appena aggiudicata all'asta, finché è l'ultima cosa successa: «Venduta» con il martelletto e
 *  sotto chi l'ha comprata e per quanto (livello 2, al centro: è il momento dell'asta). */
function scenaVenduta(st){
  const l = st.view.last;
  if (l?.type !== 'venduta' || st.view.lot) return '';
  return scena({ livello: 2, titolo: l.cards.length > 1 ? 'Vendute' : 'Venduta', figura: 'martelletto', sotto: `${nameOf(st, l.seat)} · ${coinsText(l.price)}`, chiave: `mr-venduta-${l.cards.join('-')}` });
}
/** La fine dell'asta, una volta per partita (livello 3): finché non è uscita la prima carta e niente è successo dopo
 *  l'ultima vendita (o l'ultima carta ritirata). Se l'asta non c'è stata (variante «carte»), niente. */
function scenaSiEstrae(st){
  const v = st.view;
  if (v.phase !== 'estrazione' || v.drawn.length || !['venduta', 'invenduta'].includes(v.last?.type)) return '';
  return scena({ livello: 3, titolo: 'Si estrae', icona: 'mazzo', chiave: 'mr-fase-estrazione' });
}

/** Il centro del tavolo: che cosa sta succedendo adesso. Chi fa che cosa lo dice il momento della TV (moment). */
function centre(st){
  const v = st.view, last = v.last;
  if (v.phase === 'asta'){
    if (v.lot){
      const top = v.lot.by == null ? '<b class="mr-offerta">Nessuna offerta</b><span class="mr-poi">Si parte da 1 gettone</span>'
        : `<b class="mr-offerta">${gett(v.lot.bid)}</b>`;
      return `<div class="mr-scena mr-asta">${etichetta('In vendita')}<div class="mr-lotto">${figs(v.lot.cards, v.lot.cards.length > 1 ? 'mr-media' : 'mr-grande')}</div>
        <div class="mr-detto">${top}<span class="mr-poi">${v.auctionLeft ? `Poi ne restano ${v.auctionLeft} da vendere` : 'È l’ultima vendita'}</span></div></div>`;
    }
    const before = last?.type === 'venduta' ? `<div class="mr-lotto">${figs(last.cards, 'mr-media')}</div><b class="mr-venduta">${figurinaUnaVolta('martelletto', `mr-v-${last.cards.join('-')}-${last.price}`, { classe: 'segno-figura' })}${chiFa(chiDi(st, last.seat), { testo: `${who(st, last.seat)} compra per` })}${gett(last.price)}</b>`
      : last?.type === 'invenduta' ? `<div class="mr-lotto">${figs(last.cards, 'mr-media mr-fuori')}</div><b>${last.cards.length === 1 ? 'Nessuno la vuole: resta fuori dal gioco' : 'Nessuno le vuole: restano fuori dal gioco'}</b>` : '';
    return `<div class="mr-scena">${scenaVenduta(st)}${etichetta('Asta')}${before}
      <div class="mr-detto"><span class="mr-poi">${cardsText(v.auctionLeft)} da vendere</span></div></div>`;
  }
  if (v.phase === 'estrazione' || (v.phase === 'premi' && !v.prizes.some((p) => p.open))){
    const card = v.drawn[v.drawn.length - 1];
    const trade = last?.type === 'comprata' ? `<span class="mr-affare">${who(st, last.seat)} compra ${nomeFigura(last.card)} da ${who(st, last.from)} per ${coinsText(last.price)}</span>` : '';
    // quante carte restano: il mazzo con il numero e la parola (14 §1), non una frase
    // (chi estrae, e nella fase dei premi chi li scopre, lo dice il momento della TV)
    const rest = v.phase === 'premi' ? '' : `<span class="mr-poi">${conta('mazzo', v.left, `${cardsText(v.left)} ancora da estrarre`, { piccola: true })}</span>`;
    // prima carta: lo stato («Asta finita»; valutazione 38: via «I premi sono fissati»), l'ultima vendita, la fine dell'asta
    if (!card) return `<div class="mr-scena">${scenaVenduta(st)}${scenaSiEstrae(st)}${etichetta('Estrazione')}<div class="mr-detto">${targhetta('Asta finita', { ico: 'spunta', classe: 'mr-fase' })}${trade}${rest}</div></div>`;
    const loser = v.lost.findIndex((h) => h.includes(card));
    // con carte in vendita la fila delle vendite prende posto: la carta estratta si fa media (valutazione 31)
    return `<div class="mr-scena mr-estratta">${etichetta('Estratta')}${figHTML(card, { extra: v.offers.length ? 'mr-media' : 'mr-grande' })}
      <div class="mr-detto"><span class="mr-perde">${loser >= 0 ? chiFa(chiDi(st, loser), { testo: `La perde ${who(st, loser)}` }) : 'Non era di nessuno'}</span>${trade}${rest}</div></div>`;
  }
  const open = v.prizes.map((p, index) => ({ ...p, index })).filter((p) => p.open);
  const p = open[open.length - 1];
  const ultimo = p.index === v.prizes.length - 1;
  const dove = ultimo ? 'divisi tra tutti' : 'passano al prossimo premio';
  const text = p.seat != null ? `${chiFa(chiDi(st, p.seat), { testo: `${who(st, p.seat)} incassa` })}${gett(p.amount)}` : `Non è di nessuno: ${coinsText(p.amount)} ${dove}`;
  // il premio scoperto si annuncia una volta (13 §5), finché è l'ultima cosa successa: il primo premio (il più ricco) di
  // livello 3, gli altri di livello 2; senza padrone «Di nessuno» e dove vanno i gettoni (2). L'ultimo, che chiude la
  // partita, lo dice già la fine (livello 4)
  const ora = st.table.phase !== 'fine' && last?.type === 'premio' && last.index === p.index;
  const annuncio = !ora ? '' : p.seat != null ? scena({ livello: ultimo ? 3 : 2, titolo: prizeName(v, p.index), figura: ultimo ? 'coppa' : 'stelle',
    sotto: st.me?.seat === p.seat ? '' : nameOf(st, p.seat), chiave: `mr-premio-${p.index}` })
    : scena({ livello: 2, titolo: 'Di nessuno', icona: 'gettone', sotto: `${coinsText(p.amount)} ${dove}`, chiave: `mr-premio-${p.index}` });
  return `<div class="mr-scena mr-vince">${annuncio}${etichetta(prizeName(v, p.index))}${figHTML(p.card, { extra: 'mr-grande' })}
    <div class="mr-detto"><span class="mr-incassa">${text}</span></div></div>`;
}

function prizesHTML(st){
  const v = st.view;
  const next = v.phase === 'premi' ? v.prizes.findIndex((p) => !p.open) : -1;
  return v.prizes.map((p, index) => ({ p, index })).reverse().map(({ p, index }) => {
    const amount = p.open ? p.amount : p.amount + (index === next ? v.carry : 0);
    const under = p.open ? (p.seat != null ? who(st, p.seat) : 'di nessuno') : (p.fixed ? 'coperta' : 'per ora');
    return `<div class="mr-premio ${p.open ? 'mr-aperto' : ''} ${index === next ? 'mr-prossimo' : ''}" role="img" aria-label="${prizeName(v, index)}: ${coinsText(amount)}, ${under}">
      <span class="mr-premio-nome">${prizeOrd(v, index)}</span>${p.open ? figHTML(p.card, { extra: 'mr-piccola' }) : backHTML('mr-piccola')}
      <b>${gett(amount)}</b><span class="mr-premio-chi">${under}</span></div>`;
  }).join('');
}

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** Il momento della TV: chi fa che cosa. Asta: il mercante sceglie le carte da vendere («Sceglie Anna»), poi tutti
   *  offrono dal telefono («Offre di più Bruno · 6 gettoni»); estrazione: «Estrae Anna»; premi: «Anna scopre il 3°
   *  premio». */
  moment(st){
    const v = st.view, boss = chiDi(st, v.mercante), capo = who(st, v.mercante);
    if (v.phase === 'asta' && !v.lot) return `${chiFa(boss, { testo: `Sceglie ${capo}` })} <small>che cosa vendere</small>`;
    if (v.phase === 'asta') return v.lot.by == null ? 'Fate le offerte dal telefono'
      : `${chiFa(chiDi(st, v.lot.by), { testo: `Offre di più ${who(st, v.lot.by)}` })} <small>${coinsText(v.lot.bid)}</small>`;
    // le carte e i premi escono da soli (rules.automatica)
    if (v.phase === 'estrazione') return 'Le carte escono da sole <small>intanto si compra e si vende</small>';
    if (v.phase === 'premi'){
      const index = v.prizes.findIndex((p) => !p.open);
      return index < 0 ? '' : `Si scopre il ${prizeName(v, index)}`;
    }
    return '';
  },

  /** I tuoi conti nella barra (09 §4): i tuoi gettoni e le tue carte ancora in gioco. */
  conti(st){
    const v = st.view, n = v.hands[st.me.seat].length;
    return conta('gettone', v.chips[st.me.seat], coinsText(v.chips[st.me.seat])) + (n ? conta('carte', n, `${cardsText(n)} in gioco`) : '');
  },

  /** L'arena (arene.js): la fiera. Il martelletto batte a ogni offerta e a ogni carta estratta; quando si scopre un
   *  premio, festa di luci. */
  arena(st){
    const v = st.view, aperti = v.prizes.filter((p) => p.open).length;
    const mossa = v.phase === 'asta' ? (v.lot && v.lot.by != null ? `a${v.auctionLeft}-${v.lot.bid}` : null) : v.drawn.length ? `e${v.drawn.length}` : null;
    return arena('fiera', { mossa, grande: aperti || null });
  },

  table(st){
    const v = st.view, me = st.me?.seat;
    const lastLost = v.phase === 'estrazione' && v.drawn.length ? v.lost.findIndex((h) => h.includes(v.drawn[v.drawn.length - 1])) : -1;
    const seat = (i) => {
      const price = (c) => v.offers.find((o) => o.card === c)?.price;
      // le figure di chi gioca, in piccolo; quelle in vendita sul fondo chiaro (il prezzo sta una volta sola, fra le
      // carte in vendita: valutazione 38, niente numeri nudi accanto alle figure)
      const minis = v.hands[i].map((c) => `<span class="mr-mini ${price(c) != null ? 'mr-vende' : ''}" title="${nomeFigura(c)}">${disegnoFigura(c, 'mr-dis mr-dis-mini')}</span>`).join('');
      const mark = v.lot?.by === i ? 'mr-offre' : lastLost === i ? 'mr-colpito' : '';
      // la carta appena estratta era sua: «Persa» accanto al suo posto, finché è l'ultima cosa successa
      const persa = v.last?.type === 'estratta' && v.last.seat === i ? scena({ livello: 2, titolo: 'Persa', sotto: nameOf(st, i), chiave: `mr-persa-${v.last.card}` }) : '';
      return `<div class="t-posto mr-posto ${mark} ${v.hands[i].length ? '' : 'mr-senza'}">${persa}
        <span class="mr-chi chi${conSegno(st, i)}">${pedina(st, i)}<span class="mr-nome chi-nome">${who(st, i)}</span>${segniPosto(st, i)}${i === v.mercante ? targhetta('Mercante', { tono: 'attenzione', classe: 'mr-ruolo' }) : ''}</span>
        <span class="mr-conti conti-riga">${conta('gettone', v.chips[i], coinsText(v.chips[i]), { piccola: true, classe: 'mr-gettoni' })}${v.hands[i].length ? conta('carte', v.hands[i].length, cardsText(v.hands[i].length), { piccola: true, classe: 'mr-conta' }) : ''}</span>
        <span class="mr-minis" role="img" aria-label="Carte di ${who(st, i)}: ${v.hands[i].length ? names(v.hands[i]) : 'nessuna'}">${minis}</span></div>`;
    };
    // sul telefono il tuo posto non è al tavolo (i tuoi gettoni e le tue carte sono nella barra e sotto)
    const seats = Array.from({ length: v.seats }, (_, i) => i).filter((i) => i !== me);
    const doppie = iniziali(st);
    const sale = v.offers.length ? `<div class="mr-vendite" role="group" aria-label="In vendita tra giocatori">${etichetta('In vendita')}<b class="mr-vendite-n" aria-hidden="true">${v.offers.length}</b>${v.offers.map((o) => offertaHTML(st, o, doppie)).join('')}</div>` : '';
    const cols = colsFor(seats.length);
    return `<div class="mr mr-f-${v.phase} mr-c${cols}${seats.length > cols ? ' mr-file' : ''} ${seats.length > 10 ? 'mr-molti' : seats.length > cols ? 'mr-tessere' : ''}${v.offers.length >= PARECCHIE_VENDITE ? ' mr-parecchie' : ''}${v.offers.length >= TANTE_VENDITE ? ' mr-tante' : ''}${v.offers.length >= TANTISSIME_VENDITE ? ' mr-tantissime' : ''}${v.offers.length >= FOLLA_VENDITE ? ' mr-folla' : ''}${seats.length > 3 ? ' mr-scorre' : ''}">
      <div class="mr-testa">
        <div class="mr-monte">${etichetta('In tavola')}<b>${gett(v.pot)}</b></div>
        <div class="mr-premi" role="group" aria-label="Carte premio">${prizesHTML(st)}</div>
      </div>
      <div class="mr-centro">${centre(st)}</div>
      ${sale}
      <div class="mr-giocatori">${seats.map(seat).join('')}</div>
      <p class="mr-nota">${NOTE}${v.unsold.length ? `<span class="mr-fuori"> Fuori dal gioco, di nessuno: ${names(v.unsold)}.</span>` : ''}</p>
    </div>`;
  },

  /** sel: la propria carta scelta per metterla in vendita. */
  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    const legal = st.legal || [];
    const can = (type) => legal.some((a) => a.type === type);
    const boss = seat === v.mercante, bossName = who(st, v.mercante);
    let hint = '', buttons = '', go = false;
    const btns = [];   // i comandi del mercante, nella barra delle azioni

    if (v.phase === 'asta' && !v.lot){
      const lots = legal.filter((a) => a.type === 'lotto');
      if (lots.length){
        go = true; hint = `Quante carte vendi? <small>${conta('carte', v.auctionLeft, `Ne restano ${v.auctionLeft} da vendere`, { parola: 'da vendere', piccola: true })}</small>`;
        buttons = `<div class="mr-pulsanti" role="group" aria-label="Carte da mettere in vendita">${lots.map((a) => `<button class="btn mr-btn" type="button" data-act="lotto:${a.n}">${icona('carte')}${cardsText(a.n)}</button>`).join('')}</div>`;
      } else hint = chiFa(chiDi(st, v.mercante), { ico: 'clessidra', testo: `Sceglie ${bossName}` });
    } else if (v.phase === 'asta'){
      const bids = legal.filter((a) => a.type === 'offri');
      // che cosa è in vendita lo dice il tavolo (figure grandi); qui solo l'offerta più alta
      // l'offerta più alta: chi (la pedina e il nome)
      // (i gettoni si vedono una volta: sopra, accanto alla carta all'asta; qui li legge solo il lettore di schermo)
      hint = v.lot.by === seat ? `<span class="chi-fa"><span class="chi-fa-testo">In testa</span></span>${soloVoce(` con ${coinsText(v.lot.bid)}`)}`
        : v.lot.by != null ? `${chiFa(chiDi(st, v.lot.by), { testo: `${who(st, v.lot.by)} offre` })}${soloVoce(` ${coinsText(v.lot.bid)}`)}`
        : 'Nessuna offerta';
      if (bids.length){
        go = true;
        buttons = `<div class="mr-pulsanti" role="group" aria-label="Fai un’offerta">${bids.map((a) => `<button class="btn mr-btn mr-btn-offri" type="button" data-act="offri:${a.amount}" aria-label="+${a.amount - v.lot.bid}: offri ${coinsText(a.amount)}"><b>+${a.amount - v.lot.bid}</b><small>${gett(a.amount)}</small></button>`).join('')}</div>`;
      } else if (v.lot.by !== seat) hint += ` <small>${targhetta('Gettoni finiti', { ico: 'gettone' })}</small>`;
      // il verbo e il nome su una riga (un nome lungo finisce con i puntini), il prezzo sotto: prima la riga andava a capo
      // a metà del nome e i gettoni restavano soli a destra (schermate del 13/12)
      if (can('aggiudica')){ go = true; btns.push(`<button class="btn mr-btn-mercante mr-aggiudica" type="button" data-act="aggiudica"><span class="mr-aggiudica-chi">Aggiudica ${esc(aNome(nameOf(st, v.lot.by)))}</span><span class="mr-aggiudica-prezzo">per ${gett(v.lot.bid)}</span></button>`); }
      else if (can('ritira')) btns.push('<button class="btn chiaro mr-btn-mercante" type="button" data-act="ritira" aria-label="Nessuno la vuole: ritira la carta">Ritira</button>');
    } else if (v.phase === 'estrazione'){
      const card = v.drawn[v.drawn.length - 1];
      const lostNow = card && v.lost[seat].includes(card);
      // prima carta: che l'asta è finita lo dice il tavolo; qui chi estrae
      // le carte escono da sole (rules.automatica): nessuno preme «Estrai»
      hint = lostNow ? 'L’avevi tu, è persa' : card ? `È uscita ${nomeFigura(card)}` : can('estrai') ? tuoTurno() : 'Le carte escono da sole';
      if (can('estrai')){ go = true; btns.push(`<button class="btn mr-btn-mercante" type="button" data-act="estrai" aria-label="${card ? 'Estrai la prossima' : 'Estrai la prima carta'}">Estrai</button>`); buttons = `<p class="mr-piccolo">${conta('mazzo', v.left, `${cardsText(v.left)} ancora da estrarre`)}</p>`; }
    } else if (v.phase === 'premi'){
      const index = v.prizes.findIndex((p) => !p.open);
      hint = v.hands[seat].length ? 'Le tue carte vincono!' : 'Si scoprono i premi';
      if (can('scopri')){ go = true; btns.push(`<button class="btn mr-btn-mercante" type="button" data-act="scopri">Scopri il ${prizeName(v, index)}</button>`); }
    }

    // compravendita tra giocatori
    let market = '', sell = '';
    const trade = v.phase === 'estrazione' || v.phase === 'premi';
    if (trade){
      const others = v.offers.filter((o) => o.seat !== seat);
      if (others.length){
        // le carte degli altri in vendita, sotto «Compra»: figura, di chi è e il prezzo con l'icona del gettone, che è il
        // pulsante (spento se non ti basta); la frase intera è nell'aria-label
        market = `<div class="mr-mercato"><h3>Compra</h3>${others.map((o) => {
          const ok = legal.some((a) => a.type === 'compra' && a.card === o.card);
          return `<div class="mr-voce">${figHTML(o.card, { extra: 'mr-piccola' })}<span class="mr-chi chi">${pedina(st, o.seat)}<span class="chi-nome">${who(st, o.seat)}</span></span>
            ${ok ? `<button class="btn mr-btn mr-btn-compra" type="button" data-act="compra:${o.card}" aria-label="${coinsText(o.price)}: compra ${nomeFigura(o.card)} da ${who(st, o.seat)}">${gett(o.price)}</button>` : `<span class="mr-caro" role="img" aria-label="${coinsText(o.price)}: non ti bastano">${gett(o.price)}</span>`}</div>`;
        }).join('')}</div>`;
      }
      // la carta scelta per venderla (toccata, o lasciata sul banco): il prezzo si sceglie tra i gettoni
      const mine = sel && v.hands[seat].includes(sel) && !v.offers.some((o) => o.card === sel) ? sel : null;
      if (mine){
        const prices = legal.filter((a) => a.type === 'vendi' && a.card === mine);
        sell = `<div class="mr-vendi"><p>Vendi a</p><div class="mr-pulsanti" role="group" aria-label="Prezzo di ${nomeFigura(mine)}">${prices.map((a) => `<button class="btn mr-btn mr-btn-prezzo" type="button" data-act="vendi:${mine}:${a.price}" aria-label="${coinsText(a.price)}">${a.price}</button>`).join('')}</div></div>`;
      }
    }

    // durante l'estrazione le carte in vendita stanno sul banco (si trascinano in mano o si toccano per ritirarle),
    // le altre in mano (si trascinano sul banco o si toccano per venderle). Il banco dice «In vendita» con la parola
    // (valutazione 3: il gettone da solo non lo diceva); il prezzo sta sotto ogni carta, non sopra i nomi
    const onSale = (c) => v.offers.find((x) => x.card === c);
    const live = v.hands[seat].filter((c) => !(trade && onSale(c))).map((c) => {
      const o = onSale(c);
      const tag = o ? `<span class="mr-cartellino" role="img" aria-label="in vendita a ${coinsText(o.price)}">${gett(o.price)}</span>` : '';
      const inner = `${figHTML(c)}${tag}`;
      return trade ? `<button class="mr-mia ${sel === c ? 'mr-scelta' : ''}" type="button" data-play="${c}" aria-pressed="${sel === c}">${inner}</button>` : `<div class="mr-mia">${inner}</div>`;
    }).join('');
    const banco = trade && v.hands[seat].length ? `<div class="mr-banco" data-drop="${BANCO}">${etichetta('In vendita')}${v.hands[seat].filter(onSale).map((c) => {
      const o = onSale(c), togli = mossaDi(st, 'togli', c);
      const tag = `<span class="mr-cartellino">${gett(o.price)}</span>`;
      return togli ? `<button class="mr-mia mr-vende" type="button" data-trascina="${c}" data-act="togli:${c}" aria-label="${nomeFigura(c)}, in vendita a ${coinsText(o.price)}: ritirala">${figHTML(c)}${tag}</button>`
        : `<div class="mr-mia mr-vende" role="img" aria-label="${nomeFigura(c)}, in vendita a ${coinsText(o.price)}">${figHTML(c)}${tag}</div>`;
    }).join('') || '<span class="mr-banco-vuoto" aria-hidden="true"></span>'}</div>` : '';
    const gone = v.lost[seat].map((c) => `<div class="mr-mia mr-persa" role="img" aria-label="${nomeFigura(c)}: persa">${figHTML(c)}</div>`).join('');
    const won = v.prizes.filter((p) => p.open && p.seat === seat).map((p) => `<div class="mr-mia mr-vinta" role="img" aria-label="${nomeFigura(p.card)}: premio di ${coinsText(p.amount)}">${figHTML(p.card)}<span class="mr-cartellino">${gett(`+${p.amount}`)}</span></div>`).join('');
    // le tue carte sono il punto d'arrivo di quelle che si ritirano dal banco
    const grid = live || gone || won || banco ? `<div class="mr-mie"${banco ? ` data-drop="${MANO}"` : ''}>${won}${live}${gone}</div>` : '<p class="mr-piccolo">Nessuna carta</p>';
    // il banco (o, scelta la carta, i prezzi) sta fuori dalle carte che scorrono: si vede sempre, anche con la mano
    // scorsa fino in fondo per prendere l'ultima carta (prima scorreva via insieme a loro e il dito non sapeva dove
    // andare, 04/12)
    return `${momento(hint, { turno: go })}${buttons}${sell || banco}
      <div class="mano-scorre">${grid}${market}</div>${azioni(btns)}`;
  },

  /** La scelta resta solo su una carta che si può ancora vendere: messa in vendita (o comprata, o estratta) si lascia. */
  keep(st, sel){
    return typeof sel === 'string' && (st.legal || []).some((a) => a.type === 'vendi' && a.card === sel) ? sel : null;
  },

  /** Tocco su una propria carta: la sceglie (o la lascia) per la vendita, e il banco si accende. Non manda mosse. */
  tap(st, key, sel){
    const mine = (st?.legal || []).some((a) => a.type === 'vendi' && a.card === key);
    return { sel: mine && sel !== key ? key : null };
  },

  /** Gesti (10 §3): una carta da vendere va sul banco; una carta in vendita (dal banco) torna in mano. */
  bersagli(st, carte){
    if (carte.length !== 1) return [];
    if (mossaDi(st, 'togli', carte[0])) return [MANO];
    return (st.legal || []).some((a) => a.type === 'vendi' && a.card === carte[0]) ? [BANCO] : [];
  },

  /** Sul banco: la carta resta scelta e compaiono i prezzi ({ sel }); in mano dal banco: la ritira. Altrove torna. */
  lascia(st, carte, chiave){
    if (carte.length !== 1) return null;
    const c = carte[0];
    if (chiave === MANO){ const m = mossaDi(st, 'togli', c); return m ? { action: m, sel: null } : null; }
    if (chiave === BANCO && (st.legal || []).some((a) => a.type === 'vendi' && a.card === c)) return { sel: c };
    return null;
  },

  /** Nome dell'azione (data-act) → mossa, solo se in questo momento è valida. */
  act(st, act){
    const [type, a, b] = String(act).split(':');
    return (st.legal || []).find((m) => m.type === type && (
      type === 'lotto' ? m.n === Number(a)
      : type === 'offri' ? m.amount === Number(a)
      : type === 'vendi' ? m.card === a && m.price === Number(b)
      : type === 'togli' || type === 'compra' ? m.card === a
      : true)) || null;
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const count = r.prizes.length;
    // il titolo come negli altri giochi; i gettoni sono nelle righe (un dato una volta sola)
    const title = r.draw ? `Pari in testa: ${r.winners.map((s) => who(st, s)).join(', ')}` : (r.winners[0] === me ? 'Hai vinto' : `Vince ${who(st, r.winners[0])}`);
    // in tanti la classifica va in due colonne lette per righe (1° e 2° nella prima riga): il posto si scrive (valutazione 32)
    const pos = (k) => `<span class="mr-pos">${k + 1}°</span>`;
    // i premi: l'ordinale, la figura (con il suo nome), chi l'ha presa (pedina e nome) e i gettoni con la parola
    const prizes = r.prizes.slice().reverse().map((p) => `<li aria-label="${count - p.index}° premio, ${nomeFigura(p.card)}: ${p.seat != null ? `${who(st, p.seat)}, ${coinsText(p.amount)}` : 'di nessuno'}"><span>${count - p.index}° ${figHTML(p.card, { tag: 'span', extra: 'mr-piccola' })}</span>${p.seat != null ? `<span class="mr-fine-chi">${persone(st, [p.seat])}${valoreFine(p.amount, { ico: 'gettone' })}</span>` : '<b>di nessuno</b>'}</li>`).join('');
    const split = r.split ? '<p class="mr-fine-nota">Il premio senza padrone si divide tra tutti</p>' : '';
    // la classifica (09: la riga che conta) prima, senza titoletto (la lista è la classifica); i premi nei dettagli
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2>
      <ol class="fine-punti mr-fine-classifica${r.ranking.length > 6 ? ' mr-due' : ''}" aria-label="Classifica">${r.ranking.map((s, k) => `<li${rigaFine({ vince: r.winners.includes(s), mio: s === me })} aria-label="${k + 1}°, ${who(st, s)}: ${coinsText(r.chips[s])}"><span class="fine-chi">${pos(k)}${chiRiga(st, [s])}</span>${valoreFine(r.chips[s], { ico: 'gettone' })}</li>`).join('')}</ol>
      ${dettagli('Premi', `<ol class="fine-punti mr-fine-premi">${prizes}</ol>${split}`)}
      <p class="mr-fine-nota mr-solo-tv">${NOTE}</p>`;
  },
};
