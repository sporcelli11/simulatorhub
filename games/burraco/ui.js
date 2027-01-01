// Burraco · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): i giochi calati delle due parti, tallone, pozzetti, monte
// degli scarti, turno e punti; a fine mano il riepilogo dei punti. hand(): la mano del giocatore, solo sul telefono.
// Pelle «Sul tavolo» (09): pedine, conti a pillola, frasi corte; sul telefono il tuo nome non è al tavolo (i punti della
// tua parte sono nella barra), e del pozzetto si vede solo un'icona quando è preso.
//
// Gesti sulle carte (10 §4, G3; le stesse convenzioni della Scala 40). Niente pulsanti per le mosse delle carte (G11):
//   il tallone (data-trascina="mazzo", data-act="pesca") e il monte degli scarti (data-trascina="pozzo",
//   data-act="raccogli") si portano sulla mano (data-drop="mano") o si toccano;
//   le carte si toccano per alzarle, anche più d'una; le carte alzate portate (o, alzate, toccando il punto d'arrivo)
//   sul posto tratteggiato «+» della tua parte (data-drop="nuovo") calano un gioco nuovo, su un gioco della tua parte
//   (data-drop="m:<id>") lo attaccano; una carta sola sul monte degli scarti (data-drop="pozzo") si scarta.
//
// sel (tenuto dall'app tra un tocco e l'altro): { c: [carte alzate], o: 'seme' | 'valore' }. Valori dei tocchi:
//   data-play="<carta>"    alza o abbassa una carta         data-play="o:seme" | "o:valore"  ordina la mano
//   data-play="via"        abbassa tutte le carte alzate
//   data-act="pesca" | "raccogli" | "avanti"
// Le mosse si costruiscono con canonMove di rules.js: la stessa forma che il tavolo elenca tra le mosse valide.
//
// Regia del tavolo (13 §5): all'inizio di ogni mano «Mano 2, comincia Carla» (livello 2, al centro); «Prende gli
// scarti, 7 carte» (livello 2, agli scarti) quando qualcuno li prende; «Ultimo giro» (livello 2, al tallone) quando chi
// pesca lascia nel tallone le ultime due carte; «Pozzetto», con chi e come («al volo», «con lo scarto»); «Nessuno ha
// pescato · Ora si pesca dal tallone» (livello 2, al tallone) quando per un giro ognuno ha preso la carta scartata
// (lo stallo, view.mustDraw, rules.js) e, finché chi è di turno non pesca, la targhetta ferma «Ora si pesca» sul
// tallone; a fine mano senza chiusura, se la partita va avanti, «Tallone finito» o, con l'opzione `stallo: 'fine'`,
// «Nessuno ha pescato · per un giro» (livello 2). Ognuna una volta sola e solo finché è l'ultima cosa successa. Ai
// posti la targhetta «1 carta» e, in quattro, il segno della coppia accanto al nome. La parola «stallo» del
// regolamento non si scrive: si dice che cosa è successo (richiesta di Sergio del 18/12/2026, «non capisco cosa
// significhi stallo»).
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, tocca, daLeCarte, scena, rigaFine, conta, pedina, dettagli, tuoTurno, FERMA, unAttimo, GUARDI, targhetta, valoreFine, tonoDi, chiFa, chi as chiDi, chiRiga, vinceChi, manoN, siVinceA, squadra, contaParola, segniPosto, conSegno, voceChi, comincia as cominciaChi } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
const FR52 = { deck: 'fr52' }; // dorso del mazzo francese da 52 (proporzione e colore francesi)
import { cardName } from '../../packages/engine/src/cards.js';
import { canonMove, meldInfo, isWild, isJoker, rankOf, cmpCards, baseOf, SUITS } from './rules.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';

const SUIT_NAME = { H: 'cuori', Q: 'quadri', F: 'fiori', P: 'picche' };
const TYPE = { pulito: 'Burraco pulito', sporco: 'Burraco sporco', semipulito: 'Burraco semipulito', super: 'Super burraco', reale: 'Burraco reale' };
// la scena di un burraco (13 §5): i puliti (e super, reale) sono di livello 3, sporco e semipulito di livello 2
const LIVELLO = { pulito: 3, super: 3, reale: 3, semipulito: 2, sporco: 2 };
let lastOrder = 'seme';       // se l'app azzera sel, l'ordine scelto non si perde

// i punti dei gesti (gesti.js): le sorgenti che non sono carte della mano e i punti d'arrivo
export const MAZZO = 'mazzo';      // il tallone (sorgente)
export const POZZO = 'pozzo';      // il monte degli scarti (sorgente quando si raccoglie, punto d'arrivo quando si scarta)
export const MANO = 'mano';        // la tua mano (punto d'arrivo del tallone e degli scarti)
export const NUOVO = 'nuovo';      // il posto «+» della tua parte: un gioco nuovo
export const NOSTRI = 'nostri';    // la tua parte del tavolo: prende le carte che stanno in un gioco solo
export const inGioco = (id) => `m:${id}`;   // un gioco calato della tua parte

// Le frasi di view.vincolo (rules.js) in cinque parole al più: il momento ne ha cinque (frasi.js) e il telefono in
// partita dodici in tutto (09 §2.5). Una frase che non è qui si mostra com'è.
const BREVE = {
  'Per chiudere serve almeno un burraco.': 'Per chiudere serve un burraco',
  'Non si può chiudere nel primo giro.': 'Primo giro: non si chiude',
  'Non si può chiudere scartando una matta.': 'Non si chiude con la matta',
  'Per chiudere devi tenere una carta da scartare.': 'Tieni una carta da scartare',
  'Non puoi scartare la carta appena presa dagli scarti.': 'Non scartare la carta presa',
  'Per un giro tutti hanno preso la carta scartata: ora devi pescare dal mazzo.': 'Ora peschi dal mazzo',
};
export const vincoloBreve = (v) => (v ? BREVE[v] || v : '');
/** Perché qualcosa è fermo, in breve (HTML sicuro). */
const fermo = (st) => esc(vincoloBreve(st.view.vincolo) || FERMA);
/** Il pozzetto preso: con poco posto sul telefono resta l'ultima parola (style.css, .bu-poz). */
const PRESO = 'Pozzetto preso';
/** «Tocca a te», grande sul telefono (style.css, .bu-tuo): richiesta di Sergio del 20/12/2026. */
const tuo = (fa) => `<span class="bu-tuo">${tuoTurno()}</span><small class="bu-cosa">${fa}</small>`;

const nameOf = (st, seat) => st.table?.members?.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const seatsOf = (v, team) => Array.from({ length: v.seats }, (_, i) => i).filter((i) => v.teams[i] === team);
const teamName = (st, team) => seatsOf(st.view, team).map((i) => nameOf(st, i)).join(' e ');
const teamsCount = (v) => (v.seats === 4 ? 2 : v.seats);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const label = (c) => (isJoker(c) ? 'jolly' : cardName(baseOf(c)));
const norm = (sel) => (sel && typeof sel === 'object' && Array.isArray(sel.c) ? { c: sel.c, o: sel.o === 'valore' ? 'valore' : sel.o === 'seme' ? 'seme' : lastOrder, x: sel.x || null, ...(sel.n ? { n: sel.n } : {}) } : { c: [], o: lastOrder, x: null });
/** Un gioco toccato con le carte alzate che non ci stanno (sel.n): la mano dice perché non si attaccano, e un secondo
 *  tocco apre il gioco. Prima il tocco lo apriva subito, senza dire niente: sembrava che attaccare non funzionasse
 *  (segnalazione di Sergio dell'1/1/2027). */
const SEGNO = { H: '♥', Q: '♦', F: '♣', P: '♠' };
const signed = (x) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0');

/** Che cosa si può fare con le carte scelte: calata, scarto, attacchi (solo mosse presenti tra quelle valide). */
function choices(st, cards){
  const v = st.view, legal = st.legal || [], hand = v.hand || [];
  const out = { cala: null, scarta: null, attacca: [] };
  if (!cards.length) return out;
  const keys = new Set(legal.map((a) => JSON.stringify(a)));
  const cala = canonMove(hand, { type: 'cala', cards }, v.blocked);
  if (keys.has(JSON.stringify(cala))) out.cala = cala;
  if (cards.length === 1){
    const sc = canonMove(hand, { type: 'scarta', card: cards[0] }, v.blocked);
    if (keys.has(JSON.stringify(sc))) out.scarta = sc;
  }
  const key = (cala.cards || []).join(',');
  out.attacca = legal.filter((a) => a.type === 'attacca' && a.cards.join(',') === key);
  return out;
}

/** Righe della mano: per seme o per valore, le matte (jolly e pinelle) sempre in fondo. I gruppi (un seme, un valore,
 *  le matte) restano interi e vicini; più gruppi piccoli stanno nella stessa riga, separati da uno stacco, così la mano
 *  occupa poche righe e sul telefono resta spazio per il tavolo. Al massimo due righe (10 §2): se con ROW_MAX carte per
 *  riga ne servono di più, le righe si allungano e la mano scorre di lato (style.css). Restituisce le righe e le carte
 *  che aprono un gruppo. */
export const ROW_MAX = 8;
export const RIGHE_MAX = 2;
// sul telefono in verticale (.tel.compatto) la mano sta in una fila sola finché ogni carta mostra 28 px: fino a 11 carte
// (10 sui telefoni sotto i 390 px, .bu-11); oltre, due file una sull'altra (style.css)
export const MANO_UNA_FILA = 11;
export function rowsOf(hand, order){
  for (let max = Math.max(ROW_MAX, Math.ceil(hand.length / RIGHE_MAX)); ; max++){
    const r = packRows(hand, order, max);
    if (r.rows.length <= RIGHE_MAX || max >= hand.length) return r;
  }
}
function packRows(hand, order, rowMax){
  const wild = hand.filter(isWild).sort((a, b) => Number(isJoker(a)) - Number(isJoker(b)) || cmpCards(a, b));
  const nat = hand.filter((c) => !isWild(c));
  let groups = [];
  if (order === 'valore'){
    const key = (c) => (rankOf(c) === 1 ? 14 : rankOf(c));
    for (const c of nat.slice().sort((a, b) => key(a) - key(b) || cmpCards(a, b))){
      const g = groups[groups.length - 1];
      if (g && key(g[0]) === key(c)) g.push(c); else groups.push([c]);
    }
  } else groups = SUITS.map((s) => nat.filter((c) => c[0] === s).sort(cmpCards));
  groups.push(wild);
  const rows = [], gaps = new Set();
  let row = [];
  for (const g of groups.filter((x) => x.length)){
    for (let i = 0; i < g.length; i += rowMax){
      const part = g.slice(i, i + rowMax);
      if (row.length && row.length + part.length > rowMax){ rows.push(row); row = []; }
      if (row.length) gaps.add(part[0]);
      row.push(...part);
    }
  }
  if (row.length) rows.push(row);
  return { rows, gaps };
}

const RANKS = ['', 'assi', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'fanti', 'donne', 're'];
function meldLabel(m){
  const what = m.kind === 'gruppo' ? `Gruppo di ${RANKS[m.rank]}` : `Scala di ${SUIT_NAME[m.suit]}`;
  return `${what}, ${count(m.cards.length, 'carta', 'carte')}${m.burraco ? `, ${TYPE[m.burraco].toLowerCase()}` : ''}`;
}

/** Un gioco calato. drop: è della tua parte nel tuo turno, le carte alzate ci si attaccano (data-drop="m:<id>"). Il
 *  tipo di burraco è scritto sulla TV; sul telefono è una corona (poche parole, 09 §2.5): il nome è nell'etichetta.
 *  Il burraco fatto si annuncia una volta (13 §5): pulito, super e reale di livello 3, gli altri di livello 2. */
function meldHTML(m, { drop = false, recent = false, deal = 0, apri = false } = {}){
  const cls = `bu-gioco ${m.burraco ? `bu-burraco bu-${m.burraco}` : ''} ${recent ? 'bu-recente' : ''} ${m.cards.length > 10 ? 'bu-lungo' : ''}`;
  // sul telefono (apri): il gioco si apre toccandolo (data-play="x:<id>", tap); in colonna, quando i giochi non stanno
  // nella loro area, i più lunghi si chiudono a mazzetto (data-chiudi, colonne.js) con il seme e quante carte sono
  const attrs = `${drop ? `data-drop="${inGioco(m.id)}"` : ''}${apri ? ` data-play="x:${m.id}"${m.cards.length >= 6 ? ' data-chiudi' : ''}` : ''}`;
  const quante = apri ? `<span class="bu-quante" aria-hidden="true">${m.kind === 'gruppo' ? '' : `<b class="bu-seme-${m.suit}">${SEGNO[m.suit] || ''}</b>`}${m.cards.length}</span>` : '';
  return `<div class="${cls}" ${attrs} style="--n:${m.cards.length}" role="group" aria-label="${esc(meldLabel(m))}"><span class="bu-fila-gioco">${m.cards.map((c) => cardHTML(c)).join('')}</span>${quante}${m.burraco ? `<span class="bu-tipo" aria-hidden="true">${icona('burraco')}<span class="bu-tipo-testo">${TYPE[m.burraco]}</span></span>${scena({ livello: LIVELLO[m.burraco] || 2, titolo: TYPE[m.burraco], chiave: `bu-${deal}-${m.id}-${m.burraco}` })}` : ''}</div>`;
}

/** Che cosa è appena successo, in una frase. */
function lastText(st){
  const l = st.view.last;
  if (!l) return '';
  const who = esc(nameOf(st, l.seat));
  if (l.pozzetto === 'volo') return `${who} va a pozzetto al volo!`;
  if (l.pozzetto === 'scarto') return `${who} va a pozzetto con lo scarto!`;
  if (l.close) return `${who} chiude!`;
  if (l.type === 'pesca') return `${who} ha pescato.`;
  if (l.type === 'raccogli') return `${who} ha preso gli scarti: ${count(l.cards.length, 'carta', 'carte')}.`;
  if (l.type === 'cala') return `${who} ha calato ${count(l.cards.length, 'carta', 'carte')}.`;
  if (l.type === 'attacca') return `${who} ha attaccato ${count(l.cards.length, 'carta', 'carte')}.`;
  if (l.type === 'scarta') return `${who} ha scartato.`;
  return '';
}

/** Riepilogo dei punti di una mano: una colonna per giocatore o coppia. */
function summaryHTML(st, { title = true } = {}){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const cols = s.teams.map((_, t) => t);
  const row = (lab, fn, cls = '') => `<tr class="${cls}"><th scope="row">${lab}</th>${cols.map((t) => `<td>${fn(s.teams[t], t)}</td>`).join('')}</tr>`;
  const rows = [
    row('Carte calate', (r) => signed(r.melded)),
    row('Burrachi', (r) => (r.bonus ? `${signed(r.bonus)}<small>${r.burrachi.join(', ')}</small>` : '—')),
    row('Chiusura', (r) => (r.close ? signed(r.close) : '—')),
    row('Carte rimaste in mano', (r) => (r.inHand ? `${signed(-r.inHand)}<small>${count(r.cardsLeft, 'carta', 'carte')}</small>` : '0')),
    row('Pozzetto', (r) => (r.pozzetto ? `${signed(r.pozzetto)}<small>non preso</small>` : 'preso')),
    row('Punti della mano', (r) => signed(r.total), 'bu-somma'),
    // alla fine della partita il totale sta già nelle righe della classifica: qui non si ripete (ogni dato una volta)
    // il traguardo fra parentesi: sulla TV è già nella barra, lì non si ripete (style.css, bu-conto-mano)
    title && row(v.target ? `Partita <span class="bu-traguardo">(si vince a ${v.target})</span>` : 'Partita', (_, t) => v.scores[t], 'bu-partita'),
  ].filter(Boolean).join('');
  const why = s.reason === 'chiusura' ? `${esc(nameOf(st, s.closer))} ha chiuso.` : s.reason === 'tallone' ? 'Il mazzo è finito: nessuno ha chiuso.'
    : 'Per un giro intero nessuno ha pescato, calato o attaccato: ognuno ha preso la carta scartata e ne ha scartata un’altra. Per questo la mano è finita.';
  const top = Math.max(...v.scores);
  const pari = v.phase === 'smazzata' && v.target && top >= v.target ? '<p class="bu-nota">I primi sono a pari punti: si gioca un’altra mano.</p>' : '';
  // in vista i punti della mano di ognuno; il conto voce per voce nei dettagli (aperti sulla TV)
  // la chiusura (13 §5, livello 3) si annuncia sul riepilogo della mano; se chiude la partita (fase 'over') c'è già il
  // pannello della fine (livello 4): nessuna scena sopra
  const chiude = title && v.phase !== 'over' && s.reason === 'chiusura' && s.closer != null ? scena({ livello: 3, titolo: 'Chiusura', figura: 'stelle', sotto: st.me?.seat === s.closer ? '' : nameOf(st, s.closer), chiave: `bu-${s.deal}-chiusura` }) : '';
  // la mano finita senza chiusura (livello 2), se la partita va avanti: il tallone è finito, oppure lo stallo con
  // l'opzione `stallo: 'fine'` (rules.js, summary.reason), detto con che cosa è successo. A partita finita c'è il
  // pannello della fine
  const senza = title && v.phase === 'smazzata' && (s.reason === 'tallone' || s.reason === 'stallo')
    ? scena(s.reason === 'tallone' ? { livello: 2, titolo: 'Mazzo finito', chiave: `bu-${s.deal}-tallone` }
      : { livello: 2, titolo: 'Nessuno ha pescato', sotto: 'per un giro', chiave: `bu-${s.deal}-stallo` }) : '';
  const chi = title ? `${chiude}${senza}<ul class="bu-smazzata">${cols.map((t) => `<li aria-label="${voceChi(st, seatsOf(v, t))}: ${signed(s.teams[t].total)} punti nella mano"><span class="fine-chi" aria-hidden="true">${v.seats === 4 ? squadra(t) : ''}${chiRiga(st, seatsOf(v, t))}</span>${conta('punti', signed(s.teams[t].total), `${signed(s.teams[t].total)} punti nella mano`, { nascosta: true, tono: tonoDi(s.teams[t].total) })}</li>`).join('')}</ul>` : '';
  // la mano è un contatore (14 §2), come nella barra: il giro e «mano 3»
  return `<div class="bu-riepilogo">${title ? `<h3 class="bu-titolo">${conta('giro', s.deal, `Fine della mano ${s.deal}`, { parola: 'mano', prima: true })}</h3>` : ''}${chi}
    ${dettagli(title ? 'Punti' : 'Ultima mano', `<p class="bu-nota">${why}</p><table class="bu-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col">${esc(teamName(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${pari}`)}</div>`;
}

/** Una parte del tavolo: nomi, carte in mano, pozzetto, punti e giochi calati. drops: è la tua parte nel tuo turno,
 *  dopo aver pescato: i giochi sono punti d'arrivo e in fondo c'è il posto «+» per un gioco nuovo. */
function sideHTML(st, team, { where, drops = false }){
  const v = st.view, me = st.me?.seat, apri = me != null && v.phase === 'play';
  const melds = v.melds.filter((m) => m.team === team);
  // le persone: pedina, nome e carte in mano a pillola; sul telefono tu non ci sei (le tue carte sono sotto). In quattro
  // il segno della coppia accanto al nome (lo stesso del riepilogo e della fine); chi ha una carta sola ha la targhetta
  // «1 carta» (può andare a pozzetto o chiudere al prossimo turno)
  const people = seatsOf(v, team).filter((seat) => seat !== me).map((seat) => {
    const turn = v.phase === 'play' && v.turn === seat;
    const covered = v.covered[seat] ? ', pozzetto coperto' : '';
    const una = v.phase === 'play' && v.handCounts[seat] === 1 ? targhetta('1 carta', { tono: 'attenzione', classe: 'bu-una' }) : '';
    return `<span class="t-posto bu-chi chi${turn ? ' turno' : ''}${una ? ' bu-ultima-carta' : ''}${conSegno(st, seat)}">${pedina(st, seat)}<span class="bu-nome chi-nome">${v.seats === 4 ? squadra(team) : ''}${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}${conta('carte', v.handCounts[seat], `${count(v.handCounts[seat], 'carta', 'carte')}${covered}`, { piccola: true })}${una}</span>`;
  }).join('');
  const pz = v.pozzetto[team];
  const fatto = melds.some((m) => m.burraco);
  // pozzetto e burraco (valutazione 47): targhette piatte con la loro icona e il nome scritto, «Pozzetto da prendere» /
  // «Pozzetto preso» e «Burraco da fare» / «Burraco fatto» (revisione del 06/12: senza il nome la targhetta diceva un
  // verbo senza oggetto); sul telefono solo il pozzetto preso (il burraco fatto lo dicono l'anello d'oro e il gioco)
  // il pozzetto preso si annuncia una volta per mano (13 §5, livello 2), sulla parte di chi l'ha preso, finché la presa
  // del pozzetto è l'ultima mossa (view.last): sotto chi l'ha preso (non sul suo telefono) e come, «al volo» calando
  // tutte le carte o «con lo scarto» (last.pozzetto)
  const lp = v.last;
  const come = lp?.pozzetto === 'volo' ? 'al volo' : 'con lo scarto';
  const pozzScena = pz && lp?.pozzetto && v.teams[lp.seat] === team
    ? scena({ livello: 2, titolo: 'Pozzetto', sotto: lp.seat !== me ? `${nameOf(st, lp.seat)} · ${come}` : come, chiave: `bu-${v.deal}-pozzetto-${team}` }) : '';
  const pozz = `${pozzScena}${targhetta(pz ? PRESO : 'Pozzetto da prendere', { ico: 'pozzetto', tono: pz ? 'ok' : 'spento', voce: pz ? PRESO : 'Pozzetto da prendere', classe: `bu-stato bu-stato-pozzetto${pz ? ' bu-fatto' : ''}` }).replace(`>${PRESO}</span><`, `>${PRESO.replace(/^(.* )(\S+)$/, '<span class="bu-poz">$1</span><span class="bu-preso">$2</span>')}</span><`)}`
    + targhetta(fatto ? 'Burraco fatto' : 'Burraco da fare', { ico: 'burraco', tono: fatto ? 'ok' : 'spento', classe: `bu-stato bu-stato-burraco${fatto ? ' bu-fatto' : ''}` });
  const recent = v.last && (v.last.type === 'cala' || v.last.type === 'attacca') ? v.last.meld : null;
  const nuovo = drops ? `<button type="button" class="bu-nuovo" data-drop="${NUOVO}" aria-label="Gioco nuovo: porta qui le carte alzate">${icona('piu')}</button>` : '';
  const list = melds.length || nuovo
    ? melds.map((m) => meldHTML(m, { drop: drops, recent: m.id === recent, deal: v.deal, apri })).join('') + nuovo
    : '<span class="bu-vuoto">Nessun gioco</span>';
  // tavolo comune (11 §4.6): ogni parte è un'area del panno con la sua testa (chi è, il pozzetto, i punti della coppia)
  // e sotto i suoi giochi, ognuno un ventaglio; sul telefono l'area scorre dentro di sé (style.css)
  // sul telefono le due parti si dividono l'altezza secondo il gioco più lungo di ognuna (--lungo, style.css)
  // (fra 5 e 8: oltre, il gioco si chiude a mazzetto, e la parte con i giochi corti non deve restare schiacciata)
  const lungo = Math.min(8, Math.max(5, ...melds.map((m) => m.cards.length)));
  return `<section class="bu-lato bu-${where} ${melds.length > 8 ? 'bu-fitto' : ''}${melds.length > 11 ? ' bu-pieno' : ''}" style="--lungo:${lungo}"${drops ? ` data-drop="${NOSTRI}"` : ''} aria-label="Giochi di ${esc(teamName(st, team))}">
    <header class="bu-testa" data-evita>${people}${pozz}${v.scores[team] ? conta('punti', v.scores[team], count(v.scores[team], 'punto', 'punti'), { piccola: true, classe: 'bu-punti' }) : ''}</header>
    <div class="bu-giochi"${apri ? ' data-colonne="62"' : ''}>${list}</div></section>`;
}

/**
 * L'avvio della mano (13 §5, livello 2, al centro del tavolo): «Mano 2» e sotto «Comincia Carla», chi gioca per primo
 * secondo le regole (il posto dopo il mazziere: view.turn, finché nessuno ha mosso). Il segno c'è finché nella mano non
 * è stata fatta nessuna mossa (view.last). Con «Una mano sola» solo «Comincia Carla».
 */
function scenaAvvio(st){
  const v = st.view;
  if (v.phase !== 'play' || v.last || v.turn == null) return '';
  const comincia = cominciaChi(st, v.turn), chiave = `burraco-avvio-${v.deal}`;
  return v.target ? scena({ livello: 2, titolo: `Mano ${v.deal}`, sotto: comincia, chiave }) : scena({ livello: 2, titolo: comincia, chiave });
}

/** «Prende gli scarti» (livello 2, al monte degli scarti), con quante carte: finché la presa è l'ultima mossa. */
function scenaScarti(v){
  const l = v.last;
  if (v.phase !== 'play' || l?.type !== 'raccogli') return '';
  return scena({ livello: 2, titolo: 'Prende gli scarti', sotto: count(l.cards.length, 'carta', 'carte'), chiave: `bu-${v.deal}-scarti-${l.n}` });
}

/** «Ultimo giro» (livello 2, al tallone), una volta per mano: subito dopo la pescata che lascia nel tallone le ultime
 *  due carte (view.lastTurn, rules.js), finché è l'ultima mossa. La targhetta ferma «Ultimo giro» resta sul tallone. */
function scenaUltimoGiro(v){
  if (v.phase !== 'play' || !v.lastTurn || v.last?.type !== 'pesca') return '';
  return scena({ livello: 2, titolo: 'Ultimo giro', chiave: `bu-${v.deal}-ultimo-giro` });
}

/** «Nessuno ha pescato · Ora si pesca dal tallone» (livello 2, al tallone): per un giro ognuno ha preso la carta
 *  scartata e ne ha scartata un'altra, e chi è di turno deve pescare dal tallone (lo stallo, view.mustDraw, rules.js).
 *  La scena una volta, finché lo scarto che ha finito il giro è l'ultima mossa; la targhetta ferma «Ora si pesca»
 *  resta sul tallone finché chi è di turno non pesca. */
function scenaSiPesca(v){
  if (v.phase !== 'play' || v.mustDraw == null || v.last?.n !== v.mustDraw) return '';
  return scena({ livello: 2, titolo: 'Nessuno ha pescato', sotto: 'Ora si pesca dal mazzo', chiave: `bu-${v.deal}-si-pesca-${v.mustDraw}` });
}
const siPesca = (v) => (v.phase === 'play' && v.mustDraw != null
  ? targhetta('Ora si pesca', { tono: 'attenzione', classe: 'bu-si-pesca', voce: 'Per un giro nessuno ha pescato: ora si pesca dal mazzo' }) : '');

/** Il centro: tallone, pozzetti, monte degli scarti. Nel tuo turno (telefono) tallone e scarti sono le sorgenti dei
 *  gesti quando si può pescare o raccogliere (pesca, raccogli), e il monte degli scarti è il punto d'arrivo dello
 *  scarto dopo aver pescato (scarta). */
function centreHTML(st, { pesca = false, raccogli = false, scarta = false } = {}){
  const v = st.view;
  if (v.summary && v.phase !== 'play') return `<div class="bu-centro bu-fine">${summaryHTML(st)}</div>`;
  const pile = v.pile.map((c, i) => cardHTML(c, { extra: i === v.pile.length - 1 ? 'bu-cima' : '' })).join('');
  const cima = v.pile.length ? `, in cima ${label(v.pile[v.pile.length - 1])}` : '';
  // il tallone: il dorso, il nome e il conto a pillola (come il mazzo di Scopa e Briscola); finito, la targhetta
  // «Ultimo giro». Dentro il pulsante la pillola è solo per l'occhio: il nome intero è quello del pulsante
  const tallone = `${v.stockCount ? backHTML(FR52) : ''}${v.lastTurn ? targhetta('Ultimo giro', { tono: 'attenzione', voce: 'Ultimo giro: il mazzo è finito' }) : `<span class="bu-nome-mucchio">Mazzo</span>${conta('mazzo', v.stockCount, `Mazzo: ${count(v.stockCount, 'carta', 'carte')}`, { piccola: true, nascosta: pesca })}`}${siPesca(v)}${scenaUltimoGiro(v)}${scenaSiPesca(v)}`;
  // --n: quante carte ha il monte (sul telefono si stringono per stare in una fila con tallone e pozzetti, style.css)
  // le tre pile hanno la stessa forma (valutazione 47): il disegno, il nome, quante sono con la parola; vuoto, il monte
  // degli scarti è un posto tratteggiato (niente «vuoto» scritto). I pozzetti hanno il nome nella pillola, «2 pozzetti»
  // (revisione del 06/12: «Pozzetti» e «2 da prendere» si confondevano con la targhetta «Pozzetto da prendere»)
  // --nc: sul telefono un monte lungo va su due o tre file, così di ogni carta si leggono il numero e il seme
  const file = v.pile.length > 18 ? 3 : v.pile.length > 8 ? 2 : 1;
  const scarti = `<span class="bu-fila-scarti${file > 1 ? ` bu-file bu-file-${file}` : ''}" style="--n:${v.pile.length};--nc:${Math.max(1, Math.ceil(v.pile.length / file))}"${raccogli ? '' : ` role="group" aria-label="Monte degli scarti, ${count(v.pile.length, 'carta', 'carte')}${cima}"`}>${pile || '<span class="bu-posto" aria-hidden="true"></span>'}</span><span class="bu-nome-mucchio">Scarti</span>${conta('carte', v.pile.length, `Scarti: ${count(v.pile.length, 'carta', 'carte')}`, { piccola: true, nascosta: true, classe: 'bu-scarti-n' })}${scenaScarti(v)}`;
  const cls = `bu-mucchio bu-scarti ${v.pile.length > 9 ? 'bu-fitti' : ''}`;
  return `<div class="bu-centro">
    ${pesca ? `<button type="button" class="bu-mucchio bu-tallone" data-trascina="${MAZZO}" data-act="pesca" aria-label="Mazzo, ${count(v.stockCount, 'carta', 'carte')}: pesca">${tallone}</button>` : `<div class="bu-mucchio bu-tallone">${tallone}</div>`}
    <div class="bu-mucchio bu-pozzetti" role="group" aria-label="Pozzetti da prendere: ${v.pozzettiLeft}"><span class="bu-pila">${backHTML(FR52).repeat(v.pozzettiLeft) || '<span class="bu-posto" aria-hidden="true"></span>'}</span>${contaParola(v.pozzettiLeft, v.pozzettiLeft === 1 ? 'pozzetto' : 'pozzetti', '', { piccola: true, nascosta: true, classe: 'bu-pozzetti-n' })}</div>
    ${raccogli ? `<button type="button" class="${cls}" data-trascina="${POZZO}" data-act="raccogli" aria-label="Scarti, prendili: ${count(v.pile.length, 'carta', 'carte')}${cima}">${scarti}</button>`
    : `<div class="${cls}"${scarta ? ` data-drop="${POZZO}"` : ''}>${scarti}</div>`}
    ${lastText(st) ? `<p class="bu-ultima">${lastText(st)}</p>` : ''}${scenaAvvio(st)}
  </div>`;
}

/** I punti d'arrivo di carte (alzate o trascinate): solo quelli delle mosse valide. */
function bersagli(st, carte){
  const legal = st.legal || [];
  if (carte.length === 1 && carte[0] === MAZZO) return legal.some((a) => a.type === 'pesca') ? [MANO] : [];
  if (carte.length === 1 && carte[0] === POZZO) return legal.some((a) => a.type === 'raccogli') ? [MANO] : [];
  const hand = st.view?.hand || [];
  if (!carte.length || !carte.every((c) => hand.includes(c))) return [];
  const ch = choices(st, carte);
  // se le carte stanno in un gioco solo, tutta la tua parte del tavolo lo prende: non serve centrare la colonna
  return [...(ch.cala ? [NUOVO] : []), ...ch.attacca.map((a) => inGioco(a.meld)), ...(!ch.cala && ch.attacca.length === 1 ? [NOSTRI] : []), ...(ch.scarta ? [POZZO] : [])];
}

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** Sul telefono in verticale tutto in uno schermo (partita.js, colonne.js) mentre si gioca; il riepilogo della mano
   *  e la fine tornano al tavolo che scorre. */
  compatto: (st) => st.view?.phase === 'play',

  /** I tuoi conti nella barra (09 §4): i punti della tua parte, quando non sono 0 (anche negativi). */
  conti(st){
    const v = st.view, p = v.scores[v.teams[st.me.seat]];
    return p ? conta('punti', p, count(p, 'punto', 'punti')) : '';
  },

  /** A che punto è la partita, sulla TV (tv.js): la mano e, se c'è, il traguardo. */
  avanza(st){
    const v = st.view;
    return [v.deal && manoN(v.deal), v.target && siVinceA(v.target)];
  },

  /** Il momento della TV (tv.js): di chi è il turno e che cosa deve fare (prima pescare o prendere gli scarti, poi
   *  calare o scartare: view.drawn; dopo un giro senza pescare, solo pescare: view.mustDraw); la fine della smazzata. */
  moment(st){
    const v = st.view;
    if (v.summary && v.phase !== 'play') return `Fine della mano <small>${daLeCarte(st)}</small>`;
    const fa = v.drawn ? 'cala o scarta' : v.mustDraw != null ? 'pesca dal mazzo' : 'pesca o prende gli scarti';
    return v.turn != null ? `${tocca(st, v.turn)} <small>${fa}</small>` : '';
  },

  /** Sul telefono, nel tuo turno: le sorgenti e i punti d'arrivo dei gesti (tallone, scarti, i tuoi giochi, «+»). Quali
   *  si accendono lo decidono bersagli() e gesti.js, dalle mosse valide. */
  table(st, sel){
    const v = st.view, me = st.me?.seat ?? null;
    const T = teamsCount(v), mine = me != null ? v.teams[me] : 0;
    const others = Array.from({ length: T }, (_, t) => t).filter((t) => t !== mine);
    const legal = st.legal || [];
    const myTurn = me != null && v.phase === 'play' && v.turn === me && !v.covered[me];
    const giocate = myTurn && v.drawn;   // dopo aver pescato: calare, attaccare, scartare
    const top = others.map((t) => sideHTML(st, t, { where: 'loro' })).join('');
    const bottom = sideHTML(st, mine, { where: 'nostri', drops: giocate });
    const centre = centreHTML(st, { pesca: myTurn && legal.some((a) => a.type === 'pesca'), raccogli: myTurn && legal.some((a) => a.type === 'raccogli'), scarta: giocate });
    // una parte con più di otto giochi va su due righe sulla TV: la radice lo dice al CSS (bu-folla, bu-folla-2); a fine
    // mano il centro è il conto della mano (bu-conto-mano: sulla TV va a destra, alto quanto il tavolo, style.css)
    const fitte = [0, 1].filter((t) => v.melds.filter((m) => m.team === t).length > 8).length;
    const conto = v.summary && v.phase !== 'play' ? ' bu-conto-mano' : '';
    // dopo aver pescato tutto il tavolo è il posto «+» (richiesta di Sergio del 20/12/2026: per calare bastava toccare il
    // «+», che sul telefono stava in fondo e bisognava scorrere): le carte alzate portate o toccate ovunque sul tavolo
    // calano un gioco nuovo; i tuoi giochi (attacco) e gli scarti (scarto) restano punti d'arrivo più piccoli, e vincono
    const drop = giocate ? ` data-drop="${NUOVO}"` : '';
    // un gioco aperto (sel.x): sopra il tavolo, intero, con il suo nome; un tocco ovunque lo chiude
    const s = norm(sel), aperto = me != null && v.phase === 'play' && s.x ? v.melds.find((m) => String(m.id) === String(s.x)) : null;
    const apertoHTML = aperto ? `<div class="bu-aperto" data-play="x:" role="dialog" aria-label="${esc(meldLabel(aperto))}"><div class="bu-aperto-scheda"><p class="bu-aperto-nome">${esc(meldLabel(aperto))}</p><span class="bu-fila-gioco" style="--n:${aperto.cards.length}">${aperto.cards.map((c) => cardHTML(c)).join('')}</span></div></div>` : '';
    return `<div class="bu n${v.seats}${fitte ? ' bu-folla' : ''}${fitte > 1 ? ' bu-folla-2' : ''}${conto}${myTurn ? ' bu-mio-turno' : ''}"${conto ? ' data-lettura' : ''}${drop}>${top}${centre}${bottom}${apertoHTML}</div>`;
  },

  hand(st, sel){
    const v = st.view, me = st.me?.seat;
    if (me == null) return `${momento(GUARDI, { alto: true })}${azioni()}`;
    const s = norm(sel), hand = v.hand || [];
    const legal = st.legal || [];
    if (v.phase === 'smazzata'){
      const r = v.summary?.teams[v.teams[me]];
      const can = legal.some((a) => a.type === 'avanti');
      const fa = r ? conta('punti', signed(r.total), `${v.seats === 4 ? 'Fate' : 'Fai'} ${signed(r.total)} punti in questa mano`, { tono: tonoDi(r.total), classe: 'conta-momento' }) : 'Mano finita';
      return `${momento(`${fa}${can ? '' : `<small>${daLeCarte(st)}</small>`}`, { turno: can, alto: true })}
        ${azioni([can ? `<button class="btn" type="button" data-act="avanti">${icona('mazziere')}Dai le carte</button>` : ''])}`;
    }
    const partner = v.seats === 4 ? (me + 2) % 4 : (me + 1) % v.seats;
    const myTurn = v.phase === 'play' && v.turn === me;
    const cards = s.c.filter((c) => hand.includes(c));
    const ch = choices(st, cards);
    const taken = v.pozzetto[v.teams[me]] != null;
    // la mano accoglie il tallone e gli scarti (gesti): nel tuo turno, prima di pescare
    const pesca = myTurn && legal.some((a) => a.type === 'pesca' || a.type === 'raccogli');
    let hint, go = false;
    if (v.covered[me]){
      hint = `<span class="chi-fa">${icona('pozzetto')}<span class="chi-fa-testo">Pozzetto preso</span></span><small>${chiFa(chiDi(st, partner), { testo: `Lo vedrai dopo il turno di ${esc(nameOf(st, partner))}` })}</small>`;   // dopo il suo scarto
    } else if (!myTurn){
      hint = v.turn != null ? tocca(st, v.turn) : unAttimo();
    } else if (!v.drawn){
      go = true;
      // il tallone o gli scarti sulla mano, o toccati; dopo un giro senza pescare solo il tallone (view.vincolo)
      // con le carte già alzate: prima si pesca, poi si calano o si attaccano
      hint = cards.length ? (legal.some((a) => a.type === 'pesca') ? 'Prima pesca una carta' : 'Prima prendi gli scarti') : v.vincolo ? fermo(st) : tuo(legal.some((a) => a.type === 'raccogli') ? 'Pesca o prendi gli scarti' : 'Pesca dal mazzo');
    } else {
      go = true;
      // le carte alzate: che cosa si può fare (i punti d'arrivo si accendono, gesti.js); perché una carta o un gioco è
      // fermo (chiusura, carta presa dagli scarti) lo dicono le regole (view.vincolo), qui in breve
      if (!cards.length) hint = v.vincolo ? fermo(st) : tuo('Cala, attacca o scarta');
      else if (s.n) hint = cards.length === 1 ? 'Questa carta non si attacca qui' : 'Queste carte non si attaccano qui';
      else if (ch.cala && ch.attacca.length) hint = 'Cala o attacca';
      else if (ch.cala) hint = 'Puoi calare';
      else if (ch.attacca.length) hint = ch.scarta ? 'Attacca o scarta' : 'Puoi attaccare';
      else if (ch.scarta) hint = hand.length === 1 ? (taken ? 'Scarta e chiudi!' : 'Scarta e prendi il pozzetto') : 'Puoi scartare';
      else if (cards.length === 1) hint = fermo(st);
      else if (meldInfo(cards)) hint = v.vincolo ? fermo(st) : 'Ora non si può calare';
      else if (cards.length < 3) hint = 'Servono almeno 3 carte';
      else hint = 'Né scala né tris';
    }
    const chosen = new Set(cards);
    // --nx: quante carte ha la fila più lunga (lo stile ne ricava la misura delle carte: ognuna mostra almeno 28 px)
    let piuLunga = 1;
    const rows = v.covered[me]
      ? `<div class="bu-fila">${backHTML(FR52).repeat(Math.min(v.handCounts[me], 11))}</div>`
      : (({ rows: lines, gaps }) => (piuLunga = Math.max(1, ...lines.map((row) => row.length)), lines).map((row) => `<div class="bu-fila ${row.length > 6 ? 'bu-stretta' : row.length > 4 ? 'bu-media' : ''}" style="--nr:${row.length}">${row.map((c) => cardHTML(c, {
        tag: 'button', extra: `${chosen.has(c) ? 'scelta' : ''} ${gaps.has(c) ? 'bu-stacco' : ''}`,
        attrs: `type="button" data-play="${c}" aria-pressed="${chosen.has(c)}"`,
      })).join('')}</div>`).join(''))(rowsOf(hand, s.o));
    // con due carte alzate o più, al posto del conto delle carte: abbassale tutte («Abbassa 2»; sui telefoni compatti
    // la croce e il numero, perché accanto a «Seme | Valore» e al momento la parola non ci sta)
    const tools = `<div class="mano-strumenti bu-ordina" role="group" aria-label="Ordina le carte">
      <span class="bu-scambio">${['seme', 'valore'].map((o) => `<button type="button" class="bu-ord ${s.o === o ? 'attiva' : ''}" data-play="o:${o}" aria-pressed="${s.o === o}"><span>${o === 'seme' ? 'Seme' : 'Valore'}</span></button>`).join('')}</span>
      ${cards.length >= 2 ? `<button type="button" class="bu-pillola bu-via" data-play="via" aria-label="Abbassa le ${cards.length} carte alzate">${icona('chiudi')}<span class="bu-via-parola">Abbassa</span> ${cards.length}</button>` : conta('carte', v.handCounts[me], `${count(v.handCounts[me], 'carta', 'carte')} in mano`, { piccola: true })}</div>`;
    return `${momento(hint, { turno: go, alto: true })}${tools}
      <div class="mano-scorre bu-mano ${hand.length > 16 ? 'bu-tante' : ''} ${hand.length > MANO_UNA_FILA ? 'bu-righe' : hand.length === MANO_UNA_FILA ? 'bu-11' : ''}" style="--nm:${v.covered[me] ? Math.min(v.handCounts[me], 11) : hand.length};--nx:${piuLunga}"${pesca ? ` data-drop="${MANO}"` : ''}>${rows}</div>`;
  },

  /** Tocco: una carta (la alza o la abbassa), l'ordine, «via» (abbassa tutte). Non manda mosse: { sel }. */
  tap(st, key, sel){
    const s = norm(sel), k = String(key);
    const hand = st.view?.hand || [];
    const cards = s.c.filter((c) => hand.includes(c));
    if (hand.includes(k)) return { sel: { c: cards.includes(k) ? cards.filter((x) => x !== k) : [...cards, k], o: s.o, x: null } };
    if (k === 'o:seme' || k === 'o:valore'){ lastOrder = k.slice(2); return { sel: { c: cards, o: lastOrder, x: null } }; }
    if (k === 'via') return { sel: { c: [], o: s.o, x: s.x } };
    // apre o chiude un gioco calato (sopra il tavolo); «x:» lo chiude
    if (k.startsWith('x:')){
      const id = k.slice(2);
      // con le carte alzate, dopo aver pescato, chi tocca un suo gioco vuole attaccarle: se non ci stanno la mano lo dice
      // (bersagli() ha già preso il tocco quando ci stanno); un secondo tocco lo apre
      const mio = (st.view?.melds || []).find((m) => String(m.id) === id);
      if (mio && cards.length && st.view.drawn && st.me && mio.team === st.view.teams[st.me.seat] && st.view.turn === st.me.seat && String(s.n) !== id && !s.x) return { sel: { c: cards, o: s.o, x: null, n: id } };
      return { sel: { c: cards, o: s.o, x: id && id !== String(s.x) ? id : null } };
    }
    return { sel: { c: cards, o: s.o, x: s.x } };
  },

  /** Gesti (gesti.js): i punti d'arrivo delle carte alzate o trascinate. Il tallone e gli scarti vanno sulla mano; le
   *  carte della mano sul posto «+» (calata), sui giochi della tua parte (attacco), sul monte degli scarti (una sola). */
  bersagli,

  /** La sorgente o le carte lasciate sul punto d'arrivo chiave: { action, sel } (le carte giocate non sono più alzate),
   *  oppure null (tornano dov'erano). carte: le carte che lasciano davvero la mano (fra due gemelle il tavolo vuole
   *  quella di canonMove, che può non essere quella trascinata). */
  lascia(st, carte, chiave, sel){
    const s = norm(sel), k = String(chiave), legal = st.legal || [];
    const fatto = (action) => (action ? { action, sel: { c: s.c.filter((c) => !carte.includes(c)), o: s.o, x: null }, carte: action.cards || (action.card ? [action.card] : []) } : null);
    if (!bersagli(st, carte).includes(k)) return null;
    if (carte[0] === MAZZO || carte[0] === POZZO) return fatto(legal.find((a) => a.type === (carte[0] === MAZZO ? 'pesca' : 'raccogli')));
    const ch = choices(st, carte);
    if (k === NUOVO) return fatto(ch.cala);
    if (k === POZZO) return fatto(ch.scarta);
    if (k === NOSTRI) return fatto(ch.attacca[0]);
    return fatto(ch.attacca.find((a) => inGioco(a.meld) === k));
  },

  /** Le carte alzate (gesti.js): si trascinano insieme, a ventaglio. */
  alzate: (sel) => norm(sel).c,

  /** Tocchi che non dipendono dalle carte alzate: il tallone (pesca), gli scarti (raccogli), «Dai le carte». */
  act(st, name){
    if (!['pesca', 'raccogli', 'avanti'].includes(name)) return null;
    return (st.legal || []).find((a) => a.type === name) || null;
  },

  /** Da chiamare a ogni nuovo stato al posto dell'azzeramento: tiene l'ordine e le carte scelte ancora in mano. */
  keep(st, sel){
    const s = norm(sel), hand = st.view?.hand || [];
    const x = s.x != null && (st.view?.melds || []).some((m) => String(m.id) === String(s.x)) ? s.x : null;
    return { c: s.c.filter((c) => hand.includes(c)), o: s.o, x };
  },

  result(st){
    const r = st.status.result, v = st.view;
    const groups = r.points.map((p, team) => ({ p, team, name: teamName(st, team) })).sort((a, b) => b.p - a.p);
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const plural = v.seats === 4;
    const title = r.draw ? 'Parità' : mine == null ? vinceChi(seatsOf(v, groups[0].team).map((i) => nameOf(st, i))) : r.winners.includes(mine) ? (plural ? 'Avete vinto' : 'Hai vinto') : (plural ? 'Avete perso' : 'Hai perso');
    // i punti con la stella e la parola (14 §1); chi è una forma sola (valutazione 4): in coppia il segno, le due pedine
    // sovrapposte e «Anna e Carla» su una riga; l'ultima mano voce per voce nei dettagli
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: !r.draw && r.winners.includes(g.team), mio: g.team === mine })} aria-label="${voceChi(st, seatsOf(v, g.team))}: ${count(g.p, 'punto', 'punti')}"><span class="fine-chi">${plural ? squadra(g.team) : ''}${chiRiga(st, seatsOf(v, g.team))}</span>${valoreFine(g.p)}</li>`).join('')}</ol>
      ${summaryHTML(st, { title: false })}`;
  },
};
