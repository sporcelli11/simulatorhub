// Mercante in fiera · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): i pacchetti dei premi, che cosa succede adesso (la figura
//   all'asta, la carta appena uscita, i premi che si aprono), i giocatori (fino a 20) con pedina, gettoni e carte.
//   Gettoni di gioco senza valore (B10): nei testi solo «gettoni». Sul telefono il tuo posto non c'è (i tuoi gettoni e
//   le tue carte sono nella barra).
// hand(): sul telefono le offerte all'asta, le tue figure, il mercato e le trattative.
// Le figure sono disegni nostri in SVG sui soggetti del mazzo tradizionale (figure.js), i pacchetti pure (pacchi.js).
// Tocchi: data-play="<figura>" sceglie una figura (tua: per venderla; di un altro: per fargli un'offerta),
// data-play="mie" e "altri" cambiano scheda; data-act="offri:6", "lotto:2", "vendi:<figura>:<prezzo>", "togli:<figura>",
// "compra:<figura>:<prezzo>", "chiedi:<figura>:<prezzo>", "accetta:<figura>:<chi>:<prezzo>", "rifiuta:<figura>:<chi>",
// "disdici". Il prezzo sta sempre nella mossa: se nel frattempo è cambiato, il tavolo la rifiuta e lo dice (MER-7).
// Gesti (10 §4): durante l'estrazione sopra le tue carte c'è il banco (punto d'arrivo «banco»). Vendere: la carta si
// trascina sul banco (o si tocca) e si sceglie il prezzo; le carte in vendita stanno sul banco con il cartellino e si
// ritirano trascinandole in mano (punto d'arrivo «mano», le tue carte) o toccandole.
// Regia della TV (13 §5; rinnovo del 22/12/2026, docs/gaming-hub/rinnovo/decisioni.md):
//   asta        la figura enorme, chi offre di più, e il martelletto del tavolo: «E uno…», «E due…», «E tre! Venduta»;
//   estrazione  la carta uscita enorme con il timbro «Persa» e chi la perde; due volte il mercante si ferma (orologio);
//   finale      quando restano al massimo dodici figure, tutte in bacheca con la pedina del padrone (MER-2; prima no:
//               Sergio, 10/12, «troppe informazioni»);
//   premi       i pacchetti si aprono dal più piccolo: tremano, vola il coperchio, esce la figura (MER-5).
// «Venduta» e «Persa» sono timbri sulla carta e non scene: una scena accanto al posto copriva le scritte vicine. Restano
// due scene: «Si estrae» alla fine dell'asta e il primo premio con la coppa.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, aNome, rigaFine, conta, pedina, dettagli, scena, GUARDI, targhetta, valoreFine, chiFa, chi as chiDi, persone, chiRiga, segniPosto, conSegno } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { durata } from '../../apps/hub/src/motion.js';
import { tempoTavolo } from '../../apps/hub/src/orologio-tavolo.js';
import { figura, nomeFigura, nomeInFrase, esce, disegnoFigura, FIGURE_IDS } from './figure.js';
import { pacco } from './pacchi.js';
import { APRE_MS } from './rules.js';
import { figurinaUnaVolta, unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';

const memberOf = (st, seat) => st.table.members.find((m) => m.seat === seat);
const nameOf = (st, seat) => memberOf(st, seat)?.name || `Posto ${seat + 1}`;
const who = (st, seat) => esc(nameOf(st, seat));
const aChi = (st, seat) => esc(aNome(nameOf(st, seat)));
export const coinsText = (n) => (n === 1 ? '1 gettone' : `${n} gettoni`);
const cardsText = (n) => (n === 1 ? '1 carta' : `${n} carte`);
const NOTE = 'Sono gettoni di gioco, senza valore.';
/** La bacheca del finale (TV): da quante figure ancora in gioco, e solo quando ne restano poche da estrarre (MER-2). */
export const BACHECA = 12;
/** I posti sulla TV: fino a 10 una fila sola, oltre due. */
const colsFor = (n) => (n <= 10 ? n : Math.ceil(n / 2));
/** Nome del premio: il più ricco è il primo. index 0 = il più piccolo. */
const postoPremio = (v, index) => v.prizes.length - index;
const prizeName = (v, index) => `${postoPremio(v, index)}° premio`;
/** I colpi del martelletto, a parole. Il terzo è il timbro «Venduta». */
const COLPI = ['', 'E uno…', 'E due…'];

/** Una figura scoperta. sotto: un pezzo al posto del nome (la bacheca ci mette il padrone); sopra: timbri e cartellini. */
export function figHTML(id, { tag = 'div', extra = '', attrs = '', sotto = null, sopra = '' } = {}){
  const f = figura(id);
  if (!f) return '';
  const nome = sotto ?? `<span class="mr-fig-nome${f.nome.split(/[ ’]/).some((w) => w.length >= 10) ? ' mr-lungo' : ''}">${f.nome.replace(/^(Il |Lo |La |I |Le |L’)/, '<span class="mr-art">$1</span>').replace('’</span>', '’</span><wbr>')}</span>`;
  return `<${tag} class="mr-fig ${extra}" style="border-color:${f.colore}" data-fig="${f.id}" ${attrs}>${disegnoFigura(f.id)}${nome}${sopra}</${tag}>`;
}
// i punti d'arrivo dei gesti (gesti.js): il banco delle vendite e le tue carte
export const BANCO = 'banco';
export const MANO = 'mano';
/** Le due schede del telefono quando si tratta: le tue figure e quelle degli altri. */
export const MIE = 'mie';
export const ALTRI = 'altri';
const mossaDi = (st, type, card) => (st.legal || []).find((a) => a.type === type && a.card === card) || null;
const siTratta = (v) => v?.phase === 'estrazione' || v?.phase === 'premi';
/** Un numero di gettoni con l'icona e la parola (14 §1: icona + numero solo per persone e minuti). n: numero o «+8». */
const gett = (n) => `<span class="mr-gett">${icona('gettone')}<span class="mr-n">${n}</span> <span class="mr-u">${Math.abs(parseInt(n, 10)) === 1 ? 'gettone' : 'gettoni'}</span></span>`;
/** Le etichette della scena («All’asta», «Estratta»): targhette piatte con il tono dell'attenzione (valutazione 40). */
const etichetta = (t) => targhetta(t, { tono: 'attenzione', classe: 'mr-etichetta' });
/** Un timbro sulla carta («Venduta», «Persa»): cade una volta sola, poi resta. */
const timbro = (parola, chiave, classe = '') => unaVolta(`<span class="mr-timbro ${classe}">${parola}</span>`, `mr-timbro-${chiave}`, { classe: 'mr-timbra' });
/** Le figure ancora in gioco e di chi sono: → [{ card, seat }] */
const vive = (v) => v.hands.flatMap((h, seat) => h.map((card) => ({ card, seat })));
/** L'ultima carta uscita e chi l'ha persa (-1: nessuno). */
const uscita = (v) => { const card = v.drawn[v.drawn.length - 1]; return card ? { card, seat: v.lost.findIndex((h) => h.includes(card)) } : null; };

/** La fine dell'asta, una volta per partita (livello 3): finché non è uscita la prima carta e niente è successo dopo
 *  l'ultima vendita (o l'ultima carta ritirata). Se l'asta non c'è stata (variante «carte»), niente. */
function scenaSiEstrae(st){
  const v = st.view;
  if (v.phase !== 'estrazione' || v.drawn.length || !['venduta', 'invenduta'].includes(v.last?.type)) return '';
  return scena({ livello: 3, titolo: 'Si estrae', icona: 'mazzo', chiave: 'mr-fase-estrazione' });
}

/** Il conto del martelletto: tre tacche e la parola dell'ultimo colpo. */
function battuta(v){
  const n = v.lot.conto ?? 0;
  const tacche = [1, 2, 3].map((k) => `<i class="mr-tacca${k <= n ? ' mr-battuta-si' : ''}"></i>`).join('');
  return `<span class="mr-battuta" data-evita aria-hidden="true">${n ? unaVolta(`<b class="mr-colpo">${COLPI[n]}</b>`, `mr-colpo-${v.auctionLeft}-${v.lot.bid}-${n}`, { classe: 'mr-colpito-ora' }) : ''}<span class="mr-tacche">${tacche}</span></span>`;
}

/** Com'è finita l'ultima vendita: le carte con il timbro, chi le ha prese e per quanto. coda: quello che viene dopo. */
function venduta(st, coda){
  const v = st.view, l = v.last;
  if (l?.type === 'venduta'){
    const chiave = `${l.cards.join('-')}-${l.price}`;
    return `<div class="mr-lotto mr-l${l.cards.length}" data-evita>${l.cards.map((c) => figHTML(c)).join('')}${timbro(l.cards.length > 1 ? 'Vendute' : 'Venduta', `v-${chiave}`)}</div>
      <div class="mr-detto"><b class="mr-tre">${figurinaUnaVolta('martelletto', `mr-v-${chiave}`, { classe: 'segno-figura' })}E tre!</b><span class="mr-chi-grande">${pedina(st, l.seat)}<span class="mr-chi-nome">${who(st, l.seat)}</span></span><b class="mr-offerta">${gett(l.price)}</b>${soloVoce(`${nameOf(st, l.seat)} compra per ${coinsText(l.price)}`)}${coda}</div>`;
  }
  if (l?.type === 'invenduta') return `<div class="mr-lotto mr-l${l.cards.length} mr-ritirate" data-evita>${l.cards.map((c) => figHTML(c)).join('')}</div>
      <div class="mr-detto"><b>${l.cards.length === 1 ? 'Nessuno la vuole' : 'Nessuno le vuole'}</b><span class="mr-poi">${l.cards.length === 1 ? 'Resta fuori dal gioco' : 'Restano fuori dal gioco'}</span>${coda}</div>`;
  return `<div class="mr-lotto mr-dorsi" aria-hidden="true">${'<div class="mr-fig mr-dorso"></div>'.repeat(v.phase === 'asta' ? Math.min(3, v.auctionLeft) : 3)}</div><div class="mr-detto mr-resto">${v.phase === 'asta' ? etichetta('Asta') : ''}${coda}</div>`;
}

/** L'ultimo affare fra due giocatori, in breve; la frase intera per chi ascolta. */
function affare(st){
  const l = st.view.last;
  if (l?.type !== 'comprata') return '';
  return `<span class="mr-affare">${soloVoce(`${nameOf(st, l.seat)} compra ${nomeInFrase(l.card)} da ${nameOf(st, l.from)} per ${coinsText(l.price)}`)}<span class="mr-affare-vista" aria-hidden="true">${pedina(st, l.seat)}<span>compra ${nomeInFrase(l.card)}</span>${gett(l.price)}</span></span>`;
}
/** «Me la vendi?» sulla TV: chi offre, quanto, per che cosa e a chi. Al più le ultime due. */
function trattative(st){
  return (st.view.richieste || []).slice(-2).map((r) => `<span class="mr-fumetto" data-k="mr-tratta-${r.da}-${r.card}">${soloVoce(`${nameOf(st, r.da)} offre ${coinsText(r.price)} ${aNome(nameOf(st, r.a))} per ${nomeInFrase(r.card)}`)}<span class="mr-fumetto-vista" aria-hidden="true">${pedina(st, r.da)}${gett(r.price)}<span>per ${nomeInFrase(r.card)}?</span>${pedina(st, r.a)}</span></span>`).join('');
}
/** Il mercante si ferma: i secondi che restano per trattare, tenuti dal tavolo. */
function orologio(st){
  const t = st.view.ferma ? tempoTavolo(st) : null;
  return t ? `<span class="mr-orologio" data-orologio="${t.fine}" data-poco="5" data-k="mr-ferma-${st.view.drawn.length}" role="timer" aria-label="Secondi per trattare">${icona('clessidra')}<b data-orologio-n>${t.resta}</b></span>` : '';
}
/** Quante carte restano nel mazzo del mercante. */
const mazzo = (v) => conta('mazzo', v.left, `${cardsText(v.left)} ancora da estrarre`, { parola: 'nel mazzo' });

/** Il centro del tavolo: che cosa sta succedendo adesso. tv: il tavolo grande (nel finale c'è la bacheca). */
function centre(st, tv){
  const v = st.view;
  if (v.phase === 'asta' && v.lot){
    const by = v.lot.by;
    return `<div class="mr-scena mr-asta"><div class="mr-lotto mr-l${v.lot.cards.length}" data-evita>${v.lot.cards.map((c) => figHTML(c)).join('')}</div>
      <div class="mr-detto">${etichetta('All’asta')}${by == null ? '<b class="mr-offerta">Nessuna offerta</b>' : `<span class="mr-chi-grande">${pedina(st, by)}<span class="mr-chi-nome">${who(st, by)}</span></span><b class="mr-offerta">${gett(v.lot.bid)}</b>`}${battuta(v)}</div></div>`;
  }
  if (v.phase === 'asta'){
    return `<div class="mr-scena">${venduta(st, conta('carte', v.auctionLeft, `${cardsText(v.auctionLeft)} da vendere`, { parola: 'da vendere' }))}</div>`;
  }
  if (tv && siBacheca(v)) return bacheca(st);
  const aperti = v.prizes.map((p, index) => ({ ...p, index })).filter((p) => p.open);
  if (aperti.length) return tv ? '' : premioAperto(st, aperti[aperti.length - 1]);
  const u = uscita(v), notizie = `${orologio(st)}${affare(st)}${trattative(st)}`;
  const vendite = v.offers.length ? `<span class="mr-vendite" role="group" aria-label="${cardsText(v.offers.length)} in vendita"><b class="mr-vendite-n">${v.offers.length}</b>in vendita</span>` : '';
  if (!u) return `<div class="mr-scena">${scenaSiEstrae(st)}${venduta(st, `${mazzo(v)}${notizie}${vendite}`)}</div>`;
  return `<div class="mr-scena mr-estratta"><div class="mr-lotto mr-l1" data-evita data-k="mr-uscita-${u.card}">${figHTML(u.card)}${u.seat >= 0 ? timbro('Persa', `p-${u.card}`, 'mr-rosso') : ''}</div>
    <div class="mr-detto">${perde(st, u)}${mazzo(v)}${notizie}${vendite}</div></div>`;
}
/** Chi perde la carta appena uscita. */
const perde = (st, u) => (u.seat >= 0
  ? `<span class="mr-perde mr-chi-grande">${pedina(st, u.seat)}<span class="mr-chi-nome">La perde ${who(st, u.seat)}</span></span>`
  : '<span class="mr-perde mr-nessuno">Non era di nessuno</span>');

/** Le figure della bacheca: quelle in gioco, più quella appena uscita (persa) finché non esce la prossima; quando si aprono
 *  i premi, solo quelle che non hanno ancora il loro pacchetto. → [{ card, seat, persa? }] */
export function inBacheca(v){
  const u = v.phase === 'estrazione' ? uscita(v) : null;
  const aperte = v.prizes.filter((p) => p.open).map((p) => p.card);
  return [...vive(v), ...(u && u.seat >= 0 ? [{ ...u, persa: true }] : [])].filter((x) => !aperte.includes(x.card))
    .sort((a, b) => FIGURE_IDS.indexOf(a.card) - FIGURE_IDS.indexOf(b.card));
}
/** Si mostra la bacheca? Quando restano poche figure e poche carte da estrarre, fino all'ultimo premio. */
export function siBacheca(v){
  const n = inBacheca(v).length;
  return n > 0 && n <= BACHECA && (v.phase === 'premi' || (v.phase === 'estrazione' && v.left <= BACHECA));
}
/** La bacheca: le figure ancora in gioco, enormi, con la pedina e il nome di chi le ha. Quella appena uscita resta al suo
 *  posto con il timbro «Persa» fino alla carta dopo. Il prezzo di una in vendita e le offerte stanno sulla figura. */
function bacheca(st){
  const v = st.view, u = v.phase === 'estrazione' ? uscita(v) : null, tutte = inBacheca(v), n = tutte.length;
  const una = ({ card, seat, persa }) => {
    const o = v.offers.find((x) => x.card === card), r = (v.richieste || []).filter((x) => x.card === card).pop();
    const segni = persa ? timbro('Persa', `p-${card}`, 'mr-rosso')
      : `${o ? `<span class="mr-cartello">${icona('gettone')}<b>${o.price}</b></span>` : ''}${r ? `<span class="mr-cartello mr-offre-qui">${pedina(st, r.da)}<b>${r.price}</b></span>` : ''}`;
    const voce = `${nomeFigura(card)}, di ${who(st, seat)}${persa ? ', persa' : ''}${o ? `, in vendita a ${coinsText(o.price)}` : ''}${r ? `, ${who(st, r.da)} offre ${coinsText(r.price)}` : ''}`;
    return figHTML(card, { extra: `mr-viva${persa ? ' mr-uscita' : ''}`, attrs: `data-evita data-k="mr-viva-${card}" role="img" aria-label="${voce}"`,
      sotto: `<span class="mr-padrone" aria-hidden="true">${pedina(st, seat)}<span class="mr-padrone-nome">${who(st, seat)}</span></span>`, sopra: segni });
  };
  const testa = v.phase === 'estrazione' ? `<div class="mr-bacheca-testa">${u ? (u.seat >= 0 ? perde(st, u) : `<span class="mr-perde mr-nessuno">${esce(u.card)}: non era di nessuno</span>`) : ''}${orologio(st)}${affare(st)}${mazzo(v)}</div>` : '';
  return `${testa}<div class="mr-bacheca mr-b${n}" role="group" aria-label="Le figure ancora in gioco">${tutte.map(una).join('')}</div>`;
}

/** Sul telefono: il premio appena scoperto, la figura e chi lo prende. */
function premioAperto(st, p){
  const v = st.view, ultimo = p.index === v.prizes.length - 1;
  return `<div class="mr-scena mr-vince"><div class="mr-lotto mr-l1">${figHTML(p.card)}</div>
    <div class="mr-detto">${etichetta(prizeName(v, p.index))}${p.seat != null ? `${chiFa(chiDi(st, p.seat), { testo: `Lo prende ${who(st, p.seat)}` })}<b class="mr-offerta">${gett(p.amount)}</b>` : `<b>Di nessuno</b><span class="mr-dove">${dove(p, ultimo)}</span>`}</div></div>`;
}
/** Dove vanno i gettoni di un premio senza padrone. */
const dove = (p, ultimo) => `${coinsText(p.amount)} ${ultimo ? (p.amount === 1 ? 'diviso tra tutti' : 'divisi tra tutti') : (p.amount === 1 ? 'passa al prossimo premio' : 'passano al prossimo premio')}`;

/** I premi, dal più ricco: il pacchetto chiuso con i gettoni; scoperto, la figura e chi l'ha preso. */
function prizesHTML(st, tv){
  const v = st.view;
  const next = v.phase === 'premi' ? v.prizes.findIndex((p) => !p.open) : -1;
  return v.prizes.map((p, index) => ({ p, index })).reverse().map(({ p, index }) => {
    const posto = postoPremio(v, index), ultimo = posto === 1;
    const amount = p.open ? p.amount : p.amount + (index === next ? v.carry : 0);
    const chi = p.open ? (p.seat != null ? who(st, p.seat) : 'di nessuno') : '';
    const trema = v.apre === index, chiave = `${index}-${p.card}`;
    // il primo premio, il più ricco, ha la sua scena con la coppa finché è l'ultima cosa successa
    const annuncio = ultimo && p.open && p.seat != null && st.table.phase !== 'fine' && v.last?.type === 'premio'
      ? scena({ livello: 3, titolo: prizeName(v, index), figura: 'coppa', sotto: nameOf(st, p.seat), chiave: `mr-premio-${index}` }) : '';
    const dentro = p.open && tv
      ? `${unaVolta(`${figHTML(p.card, { extra: 'mr-uscito', attrs: 'data-evita' })}${pacco(posto)}<span class="mr-premio-chi">${p.seat != null ? `${pedina(st, p.seat)}<span class="mr-premio-nome-chi">${chi}</span>` : 'Di nessuno'}</span>`, `mr-apri-${chiave}`, { classe: 'mr-apri' })}`
      : trema ? unaVolta(pacco(posto), `mr-trema-${index}`, { classe: 'mr-trema' }) : p.open ? pacco(posto, { aperto: true }) : pacco(posto);
    const sotto = p.open && p.seat == null && tv ? `<span class="mr-premio-dove">${dove(p, ultimo)}</span>` : `<b>${gett(amount)}</b>`;
    return `<div class="mr-premio mr-g${Math.min(3, posto)}${p.open ? ' mr-aperto' : ''}${index === next ? ' mr-prossimo' : ''}" data-k="mr-premio-${index}" role="img" aria-label="${prizeName(v, index)}: ${coinsText(amount)}${p.open ? `, ${nomeFigura(p.card)}, ${chi}` : ''}">${annuncio}
      <span class="mr-premio-cosa">${dentro}</span><span class="mr-premio-dati"><span class="mr-premio-nome">${posto}°<span class="mr-premio-parola"> premio</span></span>${sotto}</span></div>`;
  }).join('');
}

/** Le carte degli altri in vendita, sotto «Compra»: la figura, di chi è e il prezzo, che è il pulsante (spento se non ti
 *  basta). La frase intera è nell'aria-label. corto: sopra le tue carte, più basso, perché si vedano anche quelle. */
function mercato(st, corto = false){
  const v = st.view, seat = st.me?.seat;
  const altri = siTratta(v) ? v.offers.filter((o) => o.seat !== seat) : [];
  if (!altri.length) return '';
  return `<div class="mr-mercato${corto ? ' mr-corto' : ''}"><h3>Compra</h3><div class="mr-mie"${corto ? ' data-scorre data-fila' : ''}>${altri.map((o) => {
    const dentro = `${figHTML(o.card)}<span class="mr-di">${pedina(st, o.seat)}</span>`;
    return (st.legal || []).some((a) => a.type === 'compra' && a.card === o.card)
      ? `<button class="mr-mia mr-voce" data-k="mr-m-${o.card}" type="button" data-act="compra:${o.card}:${o.price}" aria-label="${coinsText(o.price)}: compra ${nomeInFrase(o.card)} da ${who(st, o.seat)}">${dentro}<span class="mr-prezzo">${gett(o.price)}</span></button>`
      : `<div class="mr-mia mr-voce" data-k="mr-m-${o.card}" role="img" aria-label="${nomeFigura(o.card)}, di ${who(st, o.seat)}, ${coinsText(o.price)}: non hai abbastanza gettoni">${dentro}<span class="mr-prezzo mr-caro">${gett(o.price)}</span></div>`;
  }).join('')}</div></div>`;
}

export default {
  /** La suspense dei premi (MER-5): prima il pacchetto trema, con tutto il resto com'era; poi si apre. Lo stato vero non
   *  cambia e il tavolo aspetta (rules.pausa). Con meno movimento si apre subito. */
  frames(prev, next){
    const p = prev?.view, v = next?.view;
    if (!p || !v || v.last?.type !== 'premio' || !['premi', 'finale'].includes(v.phase) || p.phase !== 'premi' || !(durata('--dur-3') > 0)) return [{ state: next, ms: 0 }];
    const index = v.last.index;
    if (p.prizes[index]?.open || !v.prizes[index]?.open) return [{ state: next, ms: 0 }];
    // mentre il pacchetto trema si compra e si vende ancora: le mosse sono quelle di prima, e la figura scelta resta scelta
    const legal = (prev.legal || []).filter((a) => a.type !== 'scopri');
    return [{ state: { ...next, legal, view: { ...p, apre: index } }, ms: APRE_MS }, { state: next, ms: 0 }];
  },

  /** Il momento della TV: che cosa si aspetta. Chi offre di più e chi perde lo dice il centro, in grande. */
  moment(st){
    const v = st.view;
    if (v.phase === 'asta' && !v.lot) return `${chiFa(chiDi(st, v.mercante), { testo: `Sceglie ${who(st, v.mercante)}` })} <small>che cosa vendere</small>`;
    if (v.phase === 'asta') return v.lot.by == null ? 'Fate le offerte dal telefono' : v.lot.conto === 2 ? 'Ultima chiamata' : 'Chi offre di più?';
    if (v.phase === 'estrazione') return v.ferma ? 'Il mercante si ferma <small>si compra e si vende</small>' : 'Escono le carte';
    if (v.phase === 'premi' || v.phase === 'finale'){
      // appena aperto un pacchetto si dice di chi è; poi, quando trema, quale si apre
      const ultimo = v.apre == null && v.last?.type === 'premio' ? v.prizes[v.last.index] : null;
      if (ultimo?.seat != null) return chiFa(chiDi(st, ultimo.seat), { testo: `Il ${prizeName(v, v.last.index)} è di ${who(st, ultimo.seat)}` });
      if (v.phase === 'finale') return `Il ${prizeName(v, v.prizes.length - 1)} si divide tra tutti`;
      const index = v.apre ?? v.prizes.findIndex((p) => !p.open);
      return ultimo ? `Il ${prizeName(v, v.last.index)} non è di nessuno` : `Si apre il ${prizeName(v, index)}`;
    }
    return '';
  },

  /** I tuoi conti nella barra (09 §4): i tuoi gettoni e le tue carte ancora in gioco. */
  conti(st){
    const v = st.view, n = v.hands[st.me.seat].length;
    return conta('gettone', v.chips[st.me.seat], coinsText(v.chips[st.me.seat])) + (n ? conta('carte', n, `${cardsText(n)} in gioco`) : '');
  },

  /** L'arena (arene.js): la fiera. Il martelletto batte a ogni offerta, a ogni colpo dell'asta e a ogni carta estratta;
   *  quando si scopre un premio, festa di luci. */
  arena(st){
    const v = st.view, aperti = v.prizes.filter((p) => p.open).length;
    const mossa = v.phase === 'asta' ? (v.lot && (v.lot.by != null || v.lot.conto) ? `a${v.auctionLeft}-${v.lot.bid}-${v.lot.conto ?? 0}` : null) : v.drawn.length ? `e${v.drawn.length}` : null;
    return arena('fiera', { mossa, grande: aperti || null });
  },

  table(st){
    const v = st.view, me = st.me?.seat, tv = me == null;
    const premi = ['premi', 'finale', 'over'].includes(v.phase);
    const u = v.phase === 'estrazione' && v.last?.type === 'estratta' ? v.last : null;
    const seat = (i) => {
      const mark = v.lot?.by === i ? ' mr-offre' : u?.seat === i ? ' mr-colpito' : '';
      return `<div class="t-posto mr-posto${mark}${v.hands[i].length ? '' : ' mr-senza'}">
        <span class="mr-chi chi${conSegno(st, i)}">${pedina(st, i)}<span class="mr-nome chi-nome">${who(st, i)}</span>${segniPosto(st, i)}${i === v.mercante && (!tv || v.seats < 5) ? targhetta('Mercante', { tono: 'attenzione', classe: 'mr-ruolo' }) : ''}</span>
        <span class="mr-conti conti-riga">${conta('gettone', v.chips[i], coinsText(v.chips[i]), { piccola: true, classe: 'mr-gettoni' })}${v.hands[i].length ? conta('carte', v.hands[i].length, `${cardsText(v.hands[i].length)}: ${v.hands[i].map(nomeFigura).join(', ')}`, { piccola: true, classe: 'mr-conta' }) : ''}</span></div>`;
    };
    // sul telefono il tuo posto non è al tavolo (i tuoi gettoni e le tue carte sono nella barra e sotto)
    const seats = Array.from({ length: v.seats }, (_, i) => i).filter((i) => i !== me);
    const cols = colsFor(seats.length), centro = centre(st, tv);
    return `<div class="mr mr-f-${premi ? 'premi' : v.phase} mr-c${cols}${seats.length > 6 ? ' mr-stretti' : ''}${seats.length > 10 ? ' mr-due-file' : ''}${v.prizes.length > 3 ? ' mr-tanti-premi' : ''}${tv && !premi && siBacheca(v) ? ' mr-con-bacheca' : ''}${premi && !centro ? ' mr-solo-premi' : ''}${seats.length > 3 ? ' mr-scorre' : ''}">
      <div class="mr-premi" role="group" aria-label="Carte premio">${prizesHTML(st, tv && premi)}</div>
      <div class="mr-centro">${centro}</div>
      <div class="mr-giocatori" data-fila>${seats.map(seat).join('')}</div>
    </div>`;
  },

  /** sel: la figura scelta (tua: per venderla; di un altro: per fargli un'offerta), o la scheda aperta. */
  hand(st, sel){
    const v = st.view, seat = st.me?.seat;
    if (seat == null) return momento(GUARDI);
    const legal = st.legal || [];
    let hint = '', buttons = '', go = false;

    if (v.phase === 'asta' && !v.lot){
      const lots = legal.filter((a) => a.type === 'lotto');
      if (lots.length){
        go = true; hint = `Quante carte metti all’asta? <small>${conta('carte', v.auctionLeft, `Ne restano ${v.auctionLeft} da vendere`, { parola: 'da vendere', piccola: true })}</small>`;
        buttons = `<div class="mr-pulsanti" role="group" aria-label="Carte da mettere all’asta">${lots.map((a) => `<button class="btn mr-btn" type="button" data-act="lotto:${a.n}">${icona('carte')}${cardsText(a.n)}</button>`).join('')}</div>`;
      } else hint = chiFa(chiDi(st, v.mercante), { ico: 'clessidra', testo: `Sceglie ${who(st, v.mercante)}` });
    } else if (v.phase === 'asta'){
      const bids = legal.filter((a) => a.type === 'offri');
      // il colpo del martelletto sta anche qui, sopra i pulsanti: chi guarda le dita non guarda il tavolo
      const colpo = v.lot.conto ? `<b class="mr-colpo-tel">${COLPI[v.lot.conto]}</b> ` : '';
      // (i gettoni si vedono una volta: sopra, accanto alla carta all'asta; qui li legge solo il lettore di schermo)
      hint = colpo + (v.lot.by === seat ? `<span class="chi-fa"><span class="chi-fa-testo">Sei in testa</span></span>${soloVoce(` con ${coinsText(v.lot.bid)}`)}`
        : v.lot.by != null ? `${chiFa(chiDi(st, v.lot.by), { testo: `${who(st, v.lot.by)} offre` })}${soloVoce(` ${coinsText(v.lot.bid)}`)}`
        : 'Nessuna offerta');
      if (bids.length){
        go = true;
        buttons = `<div class="mr-pulsanti" role="group" aria-label="Fai un’offerta">${bids.map((a) => `<button class="btn mr-btn mr-btn-offri" type="button" data-act="offri:${a.amount}" aria-label="+${a.amount - v.lot.bid}: offri ${coinsText(a.amount)}"><b>+${a.amount - v.lot.bid}</b><small>${gett(a.amount)}</small></button>`).join('')}</div>`;
      } else if (v.lot.by !== seat) hint += ` <small>${targhetta('Gettoni finiti', { ico: 'gettone' })}</small>`;
    } else if (v.phase === 'estrazione'){
      const u = uscita(v), t = v.ferma ? tempoTavolo(st) : null;
      hint = v.ferma ? `Trattative aperte${t ? ` <span class="mr-orologio-tel" data-orologio="${t.fine}" data-poco="5" data-k="mr-ferma-tel-${v.drawn.length}">${icona('clessidra')}<b data-orologio-n>${t.resta}</b></span>` : ''}`
        : u && u.seat === seat ? 'Era tua: l’hai persa' : u ? esce(u.card) : 'Escono le carte';
    } else if (v.phase === 'premi' || v.phase === 'finale'){
      const p = v.last?.type === 'premio' ? v.prizes[v.last.index] : null;
      hint = v.apre != null ? `Si apre il ${prizeName(v, v.apre)}` : p?.seat === seat ? `Il ${prizeName(v, v.last.index)} è tuo` : v.hands[seat].length ? 'Le tue figure prendono un premio'
        : v.phase === 'finale' ? 'Tutti i premi sono aperti' : 'Si aprono i premi';
    }

    const tratta = siTratta(v), onSale = (c) => v.offers.find((x) => x.card === c);
    const altrui = tratta ? v.hands.flatMap((h, a) => (a === seat ? [] : h.map((card) => ({ card, a })))) : [];
    const scelta = altrui.find((x) => x.card === sel) || null;
    const inAltri = tratta && altrui.length > 0 && (sel === ALTRI || !!scelta || (sel !== MIE && !v.hands[seat].length && !sel));
    // le offerte ricevute: la più alta prima, al più due per volta; la mia, finché aspetta; il «no» appena avuto
    const ricevute = tratta ? (v.richieste || []).filter((r) => r.a === seat).sort((x, y) => y.price - x.price).slice(0, 2) : [];
    const proposte = ricevute.map((r) => { const ok = legal.some((a) => a.type === 'accetta' && a.card === r.card && a.da === r.da);
      return `<div class="mr-proposta" data-k="mr-prop-${r.da}-${r.card}">${figHTML(r.card, { extra: 'mr-piccola' })}<p><b>${who(st, r.da)}</b> offre ${coinsText(r.price)}<small>per ${nomeInFrase(r.card)}</small></p>
        ${ok ? `<span class="mr-si-no"><button class="btn mr-btn" type="button" data-act="accetta:${r.card}:${r.da}:${r.price}" aria-label="Vendi ${nomeInFrase(r.card)} ${aChi(st, r.da)} per ${coinsText(r.price)}">Vendi</button><button class="btn chiaro mr-btn" type="button" data-act="rifiuta:${r.card}:${r.da}" aria-label="Tieni ${nomeInFrase(r.card)}">Tieni</button></span>` : ''}</div>`; }).join('');
    const mia = tratta ? (v.richieste || []).find((r) => r.da === seat) : null, no = tratta ? (v.rifiuti || []).filter((r) => r.da === seat).pop() : null;
    const attesa = mia ? `<div class="mr-mia-offerta"><p>Stai aspettando ${who(st, mia.a)}: ${coinsText(mia.price)} per ${nomeInFrase(mia.card)}</p>${legal.some((a) => a.type === 'disdici') ? '<button class="btn chiaro mr-btn" type="button" data-act="disdici" aria-label="Ritira la tua offerta">Ritira</button>' : ''}</div>`
      : no ? `<div class="mr-mia-offerta"><p>${who(st, no.a)} tiene ${nomeInFrase(no.card)}</p></div>` : '';
    const schede = tratta && altrui.length ? `<div class="mr-schede" role="group" aria-label="Figure"><button type="button" data-play="${MIE}" aria-pressed="${!inAltri}">Le tue <b>${v.hands[seat].length}</b></button><button type="button" data-play="${ALTRI}" aria-pressed="${inAltri}">Degli altri <b>${altrui.length}</b></button></div>` : '';

    let sopra = '', dentro = '';
    if (inAltri){
      // le figure degli altri: se ne tocca una e si sceglie quanto offrire; quelle in vendita hanno già il prezzo
      const prezzi = scelta ? legal.filter((a) => a.type === 'chiedi' && a.card === scelta.card) : [];
      if (prezzi.length) sopra = `<div class="mr-vendi mr-chiedi"><p>${figHTML(scelta.card, { tag: 'span', extra: 'mr-piccola' })}<span>Quanto offri ${aChi(st, scelta.a)}?</span></p><div class="mr-pulsanti" role="group" aria-label="La tua offerta per ${nomeInFrase(scelta.card)}">${prezzi.map((a) => `<button class="btn mr-btn mr-btn-prezzo" type="button" data-act="chiedi:${a.card}:${a.price}" aria-label="Offri ${coinsText(a.price)}">${a.price}</button>`).join('')}</div></div>`;
      const una = ({ card, a }) => {
        const chi = `<span class="mr-di">${pedina(st, a)}</span>`;
        return mossaDi(st, 'chiedi', card) ? `<button class="mr-mia mr-altrui${sel === card ? ' mr-scelta' : ''}" data-k="mr-a-${card}" type="button" data-play="${card}" aria-pressed="${sel === card}" aria-label="${nomeFigura(card)}, di ${who(st, a)}: fai un’offerta">${figHTML(card)}${chi}</button>`
          : `<div class="mr-mia mr-altrui mr-ferma-qui" data-k="mr-a-${card}" role="img" aria-label="${nomeFigura(card)}, di ${who(st, a)}">${figHTML(card)}${chi}</div>`;
      };
      dentro = `${mercato(st)}<div class="mr-mie">${altrui.filter((x) => !onSale(x.card)).map(una).join('')}</div>`;
    } else {
      // la carta scelta per venderla (toccata, o lasciata sul banco): il prezzo si sceglie tra i gettoni
      const mine = tratta && sel && v.hands[seat].includes(sel) && !onSale(sel) ? sel : null;
      const prezzi = mine ? legal.filter((a) => a.type === 'vendi' && a.card === mine) : [];
      const sell = prezzi.length ? `<div class="mr-vendi"><p>Vendi a</p><div class="mr-pulsanti" role="group" aria-label="Prezzo per ${nomeInFrase(mine)}">${prezzi.map((a) => `<button class="btn mr-btn mr-btn-prezzo" type="button" data-act="vendi:${mine}:${a.price}" aria-label="${coinsText(a.price)}">${a.price}</button>`).join('')}</div></div>` : '';
      // durante l'estrazione le carte in vendita stanno sul banco (si trascinano in mano o si toccano per ritirarle), le
      // altre in mano (si trascinano sul banco o si toccano per venderle); il prezzo sta sotto ogni carta
      const live = v.hands[seat].filter((c) => !(tratta && onSale(c))).map((c) => (tratta ? `<button class="mr-mia ${sel === c ? 'mr-scelta' : ''}" data-k="mr-c-${c}" type="button" data-play="${c}" aria-pressed="${sel === c}">${figHTML(c)}</button>` : `<div class="mr-mia">${figHTML(c)}</div>`)).join('');
      const banco = tratta && v.hands[seat].length ? `<div class="mr-banco" data-scorre data-fila data-drop="${BANCO}">${v.hands[seat].filter(onSale).map((c) => {
        const o = onSale(c), togli = mossaDi(st, 'togli', c);
        const tag = `<span class="mr-cartellino">${gett(o.price)}</span>`;
        return togli ? `<button class="mr-mia mr-vende" data-k="mr-v-${c}" type="button" data-trascina="${c}" data-act="togli:${c}" aria-label="${nomeFigura(c)}, in vendita a ${coinsText(o.price)}: ritirala">${figHTML(c)}${tag}</button>`
          : `<div class="mr-mia mr-vende" role="img" aria-label="${nomeFigura(c)}, in vendita a ${coinsText(o.price)}">${figHTML(c)}${tag}</div>`;
      }).join('') || '<span class="mr-banco-vuoto">Porta qui per vendere</span>'}</div>` : '';
      const gone = v.lost[seat].map((c) => `<div class="mr-mia mr-persa" role="img" aria-label="${nomeFigura(c)}: persa">${figHTML(c)}</div>`).join('');
      const won = v.prizes.filter((p) => p.open && p.seat === seat).map((p) => `<div class="mr-mia mr-vinta" role="img" aria-label="${nomeFigura(p.card)}: premio di ${coinsText(p.amount)}">${figHTML(p.card)}<span class="mr-cartellino">${gett(`+${p.amount}`)}</span></div>`).join('');
      // le tue carte sono il punto d'arrivo di quelle che si ritirano dal banco
      const quante = v.hands[seat].length + v.lost[seat].length + v.prizes.filter((p) => p.seat === seat).length;
      const grid = live || gone || won || banco ? `<div class="mr-mie${quante <= 6 && quante !== 4 ? ' mr-poche' : ''}" data-scorre${banco ? ` data-drop="${MANO}"` : ''}>${won}${live}${gone}</div>${gone ? `<p class="mr-perse">Hai perso ${cardsText(v.lost[seat].length)}</p>` : ''}` : '<p class="mr-piccolo">Nessuna carta</p>';
      // il banco (o, scelta la carta, i prezzi) sta fuori dalle carte che scorrono: si vede sempre (04/12). «Compra» sta
      // sopra le tue carte: sotto, con 13 figure in mano, nessuno la trovava (MER-4). Con un'offerta da decidere
      // non c'è: prima si risponde, e le tue figure restano in vista (in «Degli altri» si compra sempre)
      sopra = sell || banco; dentro = `${proposte ? '' : mercato(st, true)}${grid}`;
    }
    return `${momento(hint, { turno: go })}${buttons}${proposte}${/mr-vendi/.test(sopra) ? '' : attesa}${schede}${sopra}
      <div class="mano-scorre"${inAltri ? ' data-entra=".6" data-elenco' : ' data-entra=".62" data-o-fila'}>${dentro}</div>${azioni([])}`;
  },

  /** La scelta resta solo su una carta che si può ancora vendere, o su cui si può ancora fare un'offerta; fatta l'offerta
   *  (o uscita la carta) si torna alla scheda di prima. */
  keep(st, sel){
    if (typeof sel !== 'string' || !siTratta(st.view)) return null;
    if (sel === ALTRI || sel === MIE) return sel;
    if ((st.legal || []).some((a) => (a.type === 'vendi' || a.type === 'chiedi') && a.card === sel)) return sel;
    return st.view.hands.some((h, a) => a !== st.me?.seat && h.includes(sel)) ? ALTRI : null;
  },

  /** Un tocco su una scheda la apre; su una propria carta la sceglie (o la lascia) per la vendita, e il banco si accende;
   *  su una carta di un altro la sceglie per fargli un'offerta. Non manda mosse. */
  tap(st, key, sel){
    if (key === ALTRI || key === MIE) return { sel: key };
    const l = st?.legal || [];
    if (l.some((a) => a.type === 'vendi' && a.card === key)) return { sel: sel !== key ? key : null };
    if (l.some((a) => a.type === 'chiedi' && a.card === key)) return { sel: sel !== key ? key : ALTRI };
    return { sel: null };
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

  /** Nome dell'azione (data-act) → mossa, solo se in questo momento è valida. «compra» con un prezzo che non è più quello
   *  si manda lo stesso: il tavolo la rifiuta e dice il prezzo nuovo, invece di un tocco che non fa niente. */
  act(st, act){
    const [type, a, b, c] = String(act).split(':');
    const m = (st.legal || []).find((x) => x.type === type && (
      type === 'lotto' ? x.n === Number(a)
      : type === 'offri' ? x.amount === Number(a)
      : ['vendi', 'compra', 'chiedi'].includes(type) ? x.card === a && x.price === Number(b)
      : type === 'togli' ? x.card === a
      : type === 'rifiuta' ? x.card === a && x.da === Number(b)
      : type === 'accetta' ? x.card === a && x.da === Number(b) && x.price === Number(c)
      : true)) || null;
    return m || (type === 'compra' && a && b && siTratta(st.view) ? { type, card: a, price: Number(b) } : null);
  },

  result(st){
    const r = st.status.result, me = st.me?.seat;
    const count = r.prizes.length;
    // il titolo come negli altri giochi; i gettoni sono nelle righe (un dato una volta sola)
    const title = r.draw ? `Parità in testa: ${r.winners.map((s) => who(st, s)).join(', ')}` : (r.winners[0] === me ? 'Hai vinto' : `Vince ${who(st, r.winners[0])}`);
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
