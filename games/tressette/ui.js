// Tressette · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): posti, carte giocate con i segnali, accuse, punteggio
// delle coppie, ultima presa accanto a chi l'ha fatta, riepilogo a fine smazzata.
// hand(): sul telefono le carte ordinate per seme (giocabili accese, le altre spente per l'obbligo di seme), le
// accuse da dichiarare e, scelta la carta d'uscita, i segnali al compagno.
// Valori dei pulsanti: data-play="<carta>" (le carte della mano), data-act="accusa:<id>" (accusa), data-act="avanti"
// (smazzata successiva). Gesti (10 §4): la carta si trascina sul tavolo (data-drop="tavolo", la radice del tavolo) o
// si lancia verso l'alto; un tocco la gioca. Alzata la carta d'uscita, i segnali al compagno sono tre gettoni sopra la
// mano (data-drop="segnale:busso|striscio|volo"): ci si trascina la carta o li si tocca; un secondo tocco sulla carta
// la gioca senza segnale.
// Nessuna animazione CSS sugli elementi ridisegnati: gli spostamenti delle carte (stesso data-card) li anima l'app.
// Ogni carta compare una volta sola per disegno (mano, tavolo, ultima presa, carta pescata): l'app la riconosce.
// Regia del tavolo (13 §5): all'inizio di ogni smazzata «Smazzata 2, comincia Bruno» (livello 2, al centro); il
// segnale di chi esce («Busso», «Striscio», «Volo», livello 2) al suo posto, oltre all'etichetta sulla carta; in due
// «Monte finito» (livello 2) quando il monte finisce; durante l'ultima presa la targhetta «Ultima presa: 1 punto»
// vicino alla presa (solo sulla TV); a fine smazzata, se la partita va avanti, a chi va e con quanti punti
// («Smazzata ad Anna e Carla», «+7 punti», livello 3). Ognuna una volta sola e solo finché è l'ultima cosa successa.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, conferma, momento, tocca, tuoTurno, perche, fineMano, daLeCarte, rigaFine, conta, pedina, dettagli, conti, scena, prende, unAttimo, targhetta, valoreFine, squadra, chiRiga, vinceChi, smazzataN, presaN, siVinceA, segniPosto, conSegno, voceChi, aNome, comincia as cominciaChi } from '../../apps/hub/src/frasi.js';
import { cardName, rankOf, suitOf, IT_SUITS, IT_SUIT_NAMES } from '../../packages/engine/src/cards.js';
import { STRENGTH } from './rules.js';
import { TAVOLO, DROP_TAVOLO } from '../../apps/hub/src/arrivi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { preseHTML, PULSANTE_PRESE } from '../../apps/hub/src/prese.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';

const PLACES = { 2: ['basso', 'alto'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const TEAM = ['Coppia gialla', 'Coppia azzurra'];
const sideName = (st, team) => (st.view.seats === 4 ? TEAM[team] : nameOf(st, team));
const sidePlayers = (st, team) => st.view.teams.flatMap((t, seat) => (t === team ? [nameOf(st, seat)] : [])).join(' e ');
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** Il segno della coppia (● la gialla, ■ l'azzurra): il nome della coppia sta nell'etichetta (squadra di frasi.js). */
const segno = squadra;
/** I conti di una parte come pillole icona + numero + parola (09 §2.3, 14 §1): punti e prese. Ai posti e nel
 *  segnapunti sempre, anche a 0, così le parti hanno la stessa forma; nella barra del telefono solo se più di 0 (R12). */
const pillole = (v, t, { zeri = true, ...opts } = {}) => [(zeri || v.scores[t]) && conta('punti', v.scores[t], `${v.scores[t]} ${v.scores[t] === 1 ? 'punto' : 'punti'}`, opts),
  (zeri || v.tricks[t]) && conta('prese', v.tricks[t], count(v.tricks[t], 'presa', 'prese'), opts)];
const SIGNALS = {
  busso: ['Busso', 'chiedo la più alta'],
  striscio: ['Striscio', 'ne ho altre'],
  volo: ['Volo', 'è l’ultima'],
};
const PLURAL = { 1: 'assi', 2: 'due', 3: 'tre' };
/** Il punto d'arrivo di un segnale: il gettone. */
const SEGNALE = 'segnale:';
// le icone dei gettoni: busso, striscio e volo stanno in icons.js con le altre (registro dei significati, 14 §3)
const ICONE_SEGNALI = { busso: icona('busso'), striscio: icona('striscio'), volo: icona('volo') };

/** Un'accusa in breve, per il posto al tavolo: «Napoletana», «Tre assi», «Quattro tre» (il resto nell'etichetta). */
const accusaBreve = (a) => (a.kind === 'napoletana' ? 'Napoletana' : `${a.kind === 'quattro' ? 'Quattro' : 'Tre'} ${PLURAL[a.rank]}`);
/** La targhetta di un'accusa (14 §1, valutazione 13): rettangolo piatto, senza bordo, il nome e i punti. Sul telefono
 *  «Napoletana +3», sulla TV «Napoletana · +3 punti»; il testo intero per chi legge con la voce. nome: il nome scritto
 *  (di base quello breve; a fine smazzata quello intero, «Napoletana di denari», perché due napoletane si distinguano). */
const accusaPillola = (a, etichetta = accusaText(a), nome = accusaBreve(a)) => `<span class="ts-accusa stato-etichetta tono-attenzione targhetta" role="img" aria-label="${esc(etichetta)}: ${a.points} punti"><span>${esc(nome)}</span><span class="ts-accusa-punti"><span class="ts-accusa-sep" aria-hidden="true">·</span><b>+${a.points}</b><span class="ts-accusa-unita">punti</span></span></span>`;
/** Più accuse dello stesso giocatore in una targhetta sola: «2 accuse +6» (sul telefono tre nomi di accusa in fila
 *  portavano le parole oltre il tetto e stringevano il tavolo). Il dettaglio resta sulla TV e a fine smazzata; chi legge
 *  con la voce sente tutti i nomi. */
const accuseSomma = (lista, prima = '') => `<span class="ts-accusa ts-accuse-somma stato-etichetta tono-attenzione targhetta" role="img" aria-label="${esc(prima + lista.map(accusaText).join(', '))}: ${lista.reduce((t, a) => t + a.points, 0)} punti"><span>${lista.length} accuse</span><span class="ts-accusa-punti"><b>+${lista.reduce((t, a) => t + a.points, 0)}</b></span></span>`;
/** Testo di un'accusa: «Napoletana di denari», «Tre assi: manca l’asso di spade», «Quattro tre». */
export function accusaText(a){
  if (a.kind === 'napoletana') return `Napoletana di ${IT_SUIT_NAMES[a.suit]}`;
  if (a.kind === 'quattro') return `Quattro ${PLURAL[a.rank]}`;
  const missing = cardName(`${a.suit}${a.rank}`);
  return `Tre ${PLURAL[a.rank]}: manca ${a.rank === 1 ? 'l’' : 'il '}${missing}`;
}
/** Descrittore di un'accusa dal suo id ('napoletana-D', 'tre-2-S', 'quattro-3'), per i pulsanti del telefono. */
export function parseCombo(id){
  const [kind, x, y] = String(id).split('-');
  if (kind === 'napoletana') return { kind, rank: null, suit: x, points: 3 };
  return { kind, rank: Number(x), suit: y || null, points: kind === 'quattro' ? 4 : 3 };
}
/** Terzi in punti e frazione: 20 → «6 ⅔». */
function fmtThirds(t){
  const w = Math.floor(t / 3), r = t % 3;
  const frac = r === 1 ? '⅓' : r === 2 ? '⅔' : '';
  return w && frac ? `${w} ${frac}` : frac || String(w);
}
/** Mano ordinata per seme (denari, coppe, spade, bastoni) e, nel seme, dalla più forte. */
export function sortHand(hand){
  return hand.slice().sort((a, b) => IT_SUITS.indexOf(suitOf(a)) - IT_SUITS.indexOf(suitOf(b)) || STRENGTH[rankOf(b)] - STRENGTH[rankOf(a)]);
}
/** La scelta del telefono mentre si conferma «Chiamati fuori» (non è una carta). */
const FUORI_SEL = 'fuori';
/** Chi si è chiamato fuori e com'è andata: «Anna si chiama fuori con 28 punti su 31: non bastano.» */
export function fuoriText(st){
  const f = st.view.fuori;
  if (!f) return '';
  return `${nameOf(st, f.seat)} si chiama fuori con ${count(f.points, 'punto', 'punti')} su ${st.view.target}: ${f.ok ? 'bastano' : 'non bastano'}.`;
}
const playsOf = (st, card) => (st.legal || []).filter((a) => a.type === 'gioca' && a.card === card);

/** I posti di ogni parte: [[0], [1]] in due, [[0, 2], [1, 3]] in quattro. */
const partiDi = (v) => v.scores.map((_, t) => v.teams.flatMap((x, seat) => (x === t ? [seat] : [])));
/** «Ultima presa» accanto ai punti della parte che l'ha fatta, nel foglio «Le prese» (vale un punto). */
const ultima = (v) => (t) => (v.conto?.parti[t]?.ultima ? targhetta('Ultima presa', { tono: 'attenzione', voce: 'Ha fatto l’ultima presa: un punto in più' }) : '');

/** La presa che si vede adesso: durante il gioco quella in corso; nel fotogramma della presa appena chiusa (showWinner)
 *  quella, che il tavolo ha già contato in trickNo. */
const presaInVista = (v) => (v.showWinner != null ? v.trickNo : v.trickNo + 1);

/**
 * L'avvio della smazzata (13 §5, livello 2, al centro del tavolo): «Smazzata 2» e sotto «Comincia Bruno», chi esce
 * secondo le regole (view.leader). Il segno c'è finché nessuno ha fatto una mossa: né una carta né un'accusa.
 */
function scenaAvvio(st){
  const v = st.view;
  if (v.phase !== 'play' || v.trickNo || v.trick.length || v.accuse.length || v.showWinner != null || v.leader == null) return '';
  // con la variante `manoPovera` le carte ridate si dicono qui: «Carte ridate · Comincia Bruno»
  return scena({ livello: 2, titolo: `Smazzata ${v.deal}`, sotto: `${v.ridate ? 'Carte ridate · ' : ''}${cominciaChi(st, v.leader)}`, chiave: `tressette-avvio-${v.deal}` });
}

/** Il segnale di chi esce (13 §5, livello 2), al suo posto: finché la sua carta è l'unica in tavola. Il nome sotto,
 *  tranne sul suo telefono (mai «tu» nelle scene, e lì il posto è il suo). */
function scenaSegnale(st, seat){
  const v = st.view, apre = v.trick[0];
  if (v.phase !== 'play' || v.showWinner != null || v.trick.length !== 1 || apre.seat !== seat || !SIGNALS[apre.segnale]) return '';
  return scena({ livello: 2, titolo: SIGNALS[apre.segnale][0], sotto: st.me?.seat === seat ? '' : nameOf(st, seat), chiave: `ts-${v.deal}-${presaInVista(v)}-segnale` });
}

/** In due, «Monte finito» (livello 2, al monte), una volta: subito dopo le ultime due carte pescate (view.draws), finché
 *  nessuno ha giocato la carta dopo. */
function scenaMonte(st){
  const v = st.view;
  if (v.seats !== 2 || v.phase !== 'play' || v.stockCount || !(v.draws || []).length || v.trick.length || v.showWinner != null) return '';
  return scena({ livello: 2, titolo: 'Monte finito', chiave: `ts-${v.deal}-monte` });
}

/** Durante l'ultima presa (e nel suo fotogramma) una targhetta ferma vicino alla presa: l'ultima presa vale un punto
 *  (scoreDeal in rules.js: 3 terzi alla parte che la fa). Solo sulla TV (style.css). */
function ultimaPresa(v){
  if (v.phase !== 'play' || presaInVista(v) !== v.tricksPerDeal) return '';
  return `<div class="ts-ultima" data-evita>${targhetta('Ultima presa: 1 punto', { ico: 'punti', tono: 'attenzione' })}</div>`;
}

/**
 * A chi va la smazzata appena finita (13 §5, livello 3), se la partita va avanti: la parte con più punti nella smazzata
 * («Smazzata ad Anna», «Smazzata ad Anna e Carla») e sotto i suoi punti («+7 punti», summary.points). Con gli stessi
 * punti «Smazzata pari», livello 2. A partita finita c'è il pannello della fine.
 */
function scenaSmazzata(st){
  const v = st.view, s = v.summary;
  if (v.phase !== 'smazzata' || !s) return '';
  const chiave = `ts-${s.deal}-smazzata`, top = Math.max(...s.points);
  const primi = s.points.flatMap((p, t) => (p === top ? [t] : []));
  if (primi.length > 1) return scena({ livello: 2, titolo: 'Smazzata in parità', sotto: `+${count(top, 'punto', 'punti')} ${v.seats === 4 ? 'per coppia' : 'a testa'}`, chiave });
  const t = primi[0], chi = v.seats === 4 ? sidePlayers(st, t) : nameOf(st, t);
  return scena({ livello: 3, titolo: `Smazzata ${aNome(chi)}`, sotto: `+${count(top, 'punto', 'punti')}`, chiave });
}

/** Le accuse della smazzata con il nome di chi le ha fatte (backlog #7): a fine smazzata stanno qui, non più ai posti. */
function accuseFine(st){
  const v = st.view, chi = [...new Set(v.accuse.map((a) => a.seat))];
  if (!chi.length) return '';
  return `<ul class="ts-accuse-fine">${chi.map((seat) => `<li>${chiRiga(st, [seat])}<span class="ts-accuse-voci">${v.accuse.filter((a) => a.seat === seat).map((a) => accusaPillola(a, accusaText(a), accusaText(a))).join('')}</span></li>`).join('')}</ul>`;
}

/**
 * Riepilogo dei punti di una smazzata: la tabella «Punti», aperta anche sul telefono (backlog #7: i punti di ognuno
 * stanno nella sua riga, una volta sola), e sotto le accuse con il nome. Sulla TV, a fine smazzata e a fine partita
 * (l'ultima smazzata, sotto la fascia della fine: tv.js), accanto alla tabella le prese di ognuno (prese.js).
 * title: false nella fine del telefono, dove la tabella è «Ultima smazzata», chiusa.
 */
function summaryHTML(st, { title = true } = {}){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const cols = s.points.map((_, t) => t);
  const row = (label, fn, cls = '') => `<tr class="${cls}"><th scope="row">${label}</th>${cols.map((t) => `<td>${fn(t)}</td>`).join('')}</tr>`;
  const rows = [
    row('Prese', (t) => s.tricks[t]),
    row('Carte', (t) => fmtThirds(s.thirds[t])),
    row('Ultima presa', (t) => (s.last === t ? '+1' : '—')),
    row('Accuse', (t) => ((s.cappotto || []).includes(t) ? 'perse, cappotto' : s.accuse[t] ? `+${s.accuse[t]}` : '—')),
    row('Smazzata', (t) => s.points[t], 'ts-somma'),
    // alla fine della partita il totale sta già nelle righe della classifica (sulla TV nella fascia della fine, sopra la
    // tabella): qui non si ripete (ogni dato una volta)
    v.phase !== 'over' ? row(`Totale (a ${v.target})`, (t) => v.scores[t], 'ts-partita') : '',
  ].join('');
  const fuori = v.fuori ? `<p class="ts-nota ts-fuori-esito">${esc(fuoriText(st))} Le carte ancora in mano non contano.</p>` : '';
  const tie = v.phase === 'smazzata' && Math.max(...v.scores) >= v.target ? '<p class="ts-nota">Parità: si gioca un’altra smazzata.</p>' : '';
  const tabella = `<table class="ts-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col">${esc(sideName(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    ${accuseFine(st)}${fuori}<p class="ts-nota">L’asso vale 1 punto. Il tre, il due e le figure valgono un terzo di punto ciascuno. I terzi che avanzano non si contano.</p>${tie}`;
  const prese = title && !st.me && v.phase !== 'play' ? preseHTML(st, partiDi(v), { tv: true, coppie: v.seats === 4, fanno: 'contano' }) : '';
  return `<div class="ts-riepilogo${prese ? ' con-prese' : ''}">${title ? `<h3 class="ts-titolo">Smazzata ${s.deal}</h3>` : ''}${dettagli(title ? 'Punti' : 'Ultima smazzata', tabella, { aperta: title })}${prese}</div>`;
}

export default {
  /** Il momento della TV (tv.js): chi prende la mano, di chi è il turno, la fine della smazzata. */
  moment(st){
    const v = st.view;
    if (v.showWinner != null) return prende(st, v.showWinner);
    if (v.phase === 'smazzata') return daLeCarte(st);
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** Fotogrammi tra uno stato e il successivo: la presa completa resta in tavola un attimo, poi va a chi l'ha fatta. */
  frames(prev, next){
    const v = next.view, lt = v?.lastTrick;
    const key = (x) => (x?.view?.lastTrick ? `${x.view.deal}:${x.view.lastTrick.n}` : '');
    if (!lt || key(prev) === key(next)) return [{ state: next, ms: 0 }];
    const pv = prev?.view || {};
    const draws = v.draws || [];
    const mine = draws.filter((d) => d.seat === v.seat).map((d) => d.card);
    // le carte pescate (in due) arrivano dopo: prima si vede la presa intera
    const shown = { ...next, legal: [], table: { ...next.table, phase: 'partita' },
      view: { ...v, phase: 'play', summary: null, trick: lt.cards, turn: null, showWinner: lt.winner, draws: [],
        lastTrick: pv.deal === v.deal ? pv.lastTrick : null,
        hand: v.hand ? v.hand.filter((c) => !mine.includes(c)) : v.hand,
        handCounts: v.handCounts.map((k, seat) => k - draws.filter((d) => d.seat === seat).length),
        stockCount: v.stockCount + draws.length, pending: [] } };
    return [{ state: shown, ms: 1600 }, { state: next, ms: 0 }];
  },

  /** I tuoi conti nella barra (09 §4): punti e prese tuoi o della tua coppia, quando ci sono (R12). */
  conti(st){
    return pillole(st.view, st.view.teams[st.me.seat], { zeri: false }).filter(Boolean).join('');
  },

  /** A che punto è la partita, sulla TV (tv.js): la smazzata, la presa durante il gioco, il traguardo. Nel fotogramma
   *  di una presa appena chiusa il numero è quello della presa in tavola (prima diceva già la presa dopo). */
  avanza(st){
    const v = st.view;
    return [smazzataN(v.deal), v.phase === 'play' && presaN(Math.min(presaInVista(v), v.tricksPerDeal), v.tricksPerDeal), siVinceA(v.target)];
  },

  /** Il tavolo: gli altri come pedine con il nome, i dorsi e (sul telefono) i conti a pillole; le accuse in breve, la
   *  carta pescata, l'ultima presa. Il segnapunti con le regole della partita è solo sulla TV (sul telefono i tuoi
   *  conti sono nella barra e quelli degli altri ai loro posti). */
  table(st){
    const v = st.view, n = v.seats;
    const viewer = st.me?.seat ?? 0;
    const inHand = new Set(v.hand || []);
    const onTable = new Set(v.trick.map((t) => t.card));
    const lt = v.lastTrick;
    const seats = Array.from({ length: n }, (_, seat) => {
      const where = placeOf(seat, viewer, n);
      const mine = st.me?.seat === seat;
      const team = v.teams[seat];
      const turn = v.turn === seat, wins = v.showWinner === seat;
      const sue = v.accuse.filter((a) => a.seat === seat);
      const acc = sue.length > 1 ? `<span class="ts-accuse-tutte">${sue.map((a) => accusaPillola(a)).join('')}</span>${accuseSomma(sue)}` : sue.map((a) => accusaPillola(a)).join('');
      // ogni accusa si annuncia una volta (13 §5, livello 2), al posto di chi l'ha dichiarata
      const accScene = v.accuse.filter((a) => a.seat === seat).map((a) => scena({ livello: 2, titolo: accusaBreve(a), sotto: mine ? '' : nameOf(st, seat),
        chiave: `ts-${v.deal}-accusa-${seat}-${a.kind}-${a.rank ?? ''}-${a.suit ?? ''}` })).join('');
      const drawn = (v.draws || []).find((d) => d.seat === seat);
      const showDrawn = drawn && !inHand.has(drawn.card) && !onTable.has(drawn.card);
      const pile = lt && lt.winner === seat && v.phase === 'play'
        ? `<span class="ts-pila" role="group" aria-label="Ultima presa">${lt.cards.map((t) => cardHTML(t.card)).join('')}</span>` : '';
      // sul telefono il tuo posto è senza nome (le tue carte sono sotto): restano le tue accuse, la pescata e la presa
      return `<div class="ts-posto p-${where} ${n === 4 ? `sq-${team}` : ''}${turn ? ' turno' : ''}${wins ? ' prende' : ''}${mine ? ' mio' : ' t-posto'}">
        ${mine ? '' : `<span class="ts-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="ts-nome chi-nome">${n === 4 ? segno(team) : ''}${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>
        <span class="ts-dorsi">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>`}
        ${st.me && !mine && (n === 2 || team !== v.teams[st.me.seat]) ? conti(pillole(v, team, { piccola: true }), 'ts-posto-conti') : ''}
        ${acc && v.phase === 'play' ? `<span class="ts-accuse" data-evita>${acc}</span>` : ''}${accScene}${scenaSegnale(st, seat)}
        ${showDrawn ? `<span class="ts-pescata" role="img" aria-label="Carta pescata da ${esc(nameOf(st, seat))}">${cardHTML(drawn.card)}</span>` : ''}${pile}
      </div>`;
    }).join('');

    const score = `<div class="ts-punteggio">${v.scores.map((p, t) => `<span class="ts-parte sq-${t}"><span class="ts-parte-nome">${n === 4 ? segno(t) : ''}${esc(n === 4 ? sidePlayers(st, t) : sideName(st, t))}</span>${pillole(v, t).filter(Boolean).join('')}</span>`).join('')}</div>`;

    let centre;
    const summary = !!(v.summary && v.phase !== 'play');
    if (summary) centre = `${summaryHTML(st)}${scenaSmazzata(st)}`;
    else {
      const played = v.trick.map((t) => {
        const sig = t.segnale ? `<span class="ts-segnale">${SIGNALS[t.segnale][0]}</span>` : '';
        return `<div class="ts-giocata p-${placeOf(t.seat, viewer, n)}">${cardHTML(t.card)}${sig}</div>`;
      }).join('');
      centre = `<div class="ts-giocate">${played}</div>${ultimaPresa(v)}${scenaAvvio(st)}`;
    }
    const stock = n === 2 ? `<div class="ts-monte">${v.stockCount ? conta('mazzo', v.stockCount, `${count(v.stockCount, 'carta', 'carte')} nel monte`, { piccola: true }) : targhetta('Monte finito', { ico: 'mazzo', tono: 'attenzione' })}${scenaMonte(st)}</div>` : '';
    // tavolo comune (tavolo.css): gli altri sono targhe (.t-posto); sul telefono in quattro stanno in fila in alto
    // (.t-fila: sinistra, alto, destra) e il centro prende tutta la larghezza
    return `<div class="ts n${n} ${summary ? 'ts-fine' : ''}${st.me?.seat != null && n === 4 ? ' t-fila' : ''}" ${DROP_TAVOLO}>${score}${seats}<div class="ts-centro t-centro">${centre}</div>${stock}</div>`;
  },

  hand(st, sel){
    const v = st.view;
    if (v.phase === 'smazzata') return `<div class="ts-mano">${fineMano(st, { altri: [v.conto && PULSANTE_PRESE] })}</div>`;
    const legal = st.legal || [];
    const can = new Set(legal.filter((a) => a.type === 'gioca').map((a) => a.card));
    const myTurn = turnoCarta(st);
    const hand = sortHand(v.hand || []);
    const drawn = (v.draws || []).find((d) => d.seat === v.seat)?.card;
    const cards = hand.map((c, i) => {
      const { extra, attrs } = cartaMano(st, c, sel, playsOf(st, c));
      const cls = [extra, myTurn && !can.has(c) ? 'ts-spenta' : '', c === drawn ? 'ts-nuova' : '', i && suitOf(hand[i - 1]) !== suitOf(c) ? 'ts-stacco' : ''].filter(Boolean).join(' ');
      return cardHTML(c, { tag: 'button', extra: cls, attrs });
    }).join('');

    const lead = v.trick[0]?.card;
    const picked = myTurn && sel && hand.includes(sel) ? playsOf(st, sel) : null;
    const sigs = picked ? picked.filter((a) => a.segnale) : [];
    // il nastro dice «Tocca a te»; sotto, piccola, solo la regola che ferma qualche carta (view.vincolo, dal tavolo)
    let hint;
    if (!myTurn) hint = v.showWinner != null ? prende(st, v.showWinner) : v.turn != null ? tocca(st, v.turn) : unAttimo();
    else if (picked && !picked.length) hint = perche(st);
    else if (picked) hint = 'Tocca di nuovo';
    else if (v.vincolo) hint = `${tuoTurno()} <small>${esc(v.vincolo)}</small>`;
    else hint = tuoTurno();

    const accs = legal.filter((a) => a.type === 'accusa');
    if (accs.length && !sel) hint = `${tuoTurno()} <small>Accusa prima di giocare</small>`;
    const accHTML = accs.length ? `<div class="ts-azioni" role="group" aria-label="Accuse">${accs.map((a) => {
      const c = parseCombo(a.combo);
      return `<button class="ts-pulsante ts-accusa-btn" type="button" data-act="accusa:${esc(a.combo)}">${esc(accusaText(c))} <b>+${c.points}</b></button>`;
    }).join('')}</div>` : '';
    // chiamarsi fuori (variante `fuori`): una mossa che chiude la partita e non si annulla. Il primo tocco chiede la
    // conferma con le conseguenze, il secondo («Chiamati fuori») la manda; «Annulla» torna alle carte.
    const fuori = legal.some((a) => a.type === 'fuori');
    const fuoriHTML = !fuori ? '' : sel === FUORI_SEL
      ? `<div class="ts-azioni ts-fuori" role="group" aria-label="Vuoi chiamarti fuori?"><p class="ts-nota">Vuoi chiamarti fuori? Contano le prese già fatte e le accuse. ${v.seats === 4 ? `Se non arrivate a ${v.target}, perdete.` : `Se non arrivi a ${v.target}, perdi.`}</p><button class="ts-pulsante ts-fuori-si" type="button" data-act="fuori-si">Chiamati fuori</button><button class="ts-pulsante ts-fuori-no" type="button" data-act="fuori-no">Annulla</button></div>`
      : `<div class="ts-azioni" role="group" aria-label="Chiamarsi fuori"><button class="ts-pulsante ts-fuori-btn" type="button" data-act="fuori" aria-label="Chiamati fuori: dici che hai i punti per vincere">Chiamati fuori</button></div>`;
    const pending = (v.pending || []).length && myTurn
      ? `<p class="ts-avviso-accusa">${v.pending.length > 1 ? accuseSomma(v.pending, 'Se giochi questa carta accusi: ') : v.pending.map((a) => accusaPillola(a, `Se giochi questa carta accusi: ${accusaText(a)}`)).join('')}</p>` : '';
    // i segnali: tre gettoni d'oro con l'icona e una parola, punti d'arrivo della carta alzata (10 §4); che cosa
    // vogliono dire sta nell'etichetta e nelle regole. Senza segnale: un secondo tocco sulla carta, o la carta sul tavolo.
    const sigHTML = sigs.length ? `<div class="ts-segnali" role="group" aria-label="Segnali al compagno">${sigs.map((a) => `<button class="ts-gettone" type="button" data-drop="${SEGNALE}${a.segnale}" aria-label="${SIGNALS[a.segnale][0]}: ${SIGNALS[a.segnale][1]}">${ICONE_SEGNALI[a.segnale]}<span>${SIGNALS[a.segnale][0]}</span></button>`).join('')}</div>` : '';
    return `<div class="ts-mano ${accHTML || sigHTML || pending || fuoriHTML ? 'ts-con-azioni' : ''}">${momento(hint, { turno: myTurn })}${accHTML}${fuoriHTML}${pending}${sigHTML}
      <div class="mano ts-carte n${hand.length}">${cards}</div></div>`;
  },

  /**
   * Tocco su una carta, §6.3. Senza segnali possibili «Un tocco» gioca subito («Due tocchi»: il primo alza, il secondo
   * gioca). Con i segnali la carta si alza e compaiono i gettoni: si gioca toccando un gettone (lascia) o, senza
   * segnale, con un secondo tocco sulla carta. Una carta ferma si alza e il momento dice perché.
   */
  tap(st, card, sel){
    const moves = playsOf(st, card);
    return toccoCarta(st, card, sel, { mosse: moves, secondo: moves.find((a) => !a.segnale) });
  },

  /** Gesti (10 §3): una carta che si può giocare va sul tavolo (senza segnale) o su uno dei suoi gettoni. */
  bersagli(st, carte){
    const moves = carte.length === 1 ? playsOf(st, carte[0]) : [];
    return moves.length ? [TAVOLO, ...moves.filter((a) => a.segnale).map((a) => SEGNALE + a.segnale)] : [];
  },

  /** Lasciata (o toccato il punto d'arrivo con la carta alzata): sul tavolo senza segnale, sul gettone con quel segnale. */
  lascia(st, carte, chiave){
    const moves = carte.length === 1 ? playsOf(st, carte[0]) : [];
    const k = String(chiave);
    const action = k === TAVOLO ? moves.find((a) => !a.segnale) : k.startsWith(SEGNALE) ? moves.find((a) => a.segnale === k.slice(SEGNALE.length)) : null;
    return action ? { action, sel: null } : null;
  },

  /** Il foglio «Le prese» del telefono (prese.js): a fine smazzata le carte prese da ognuno, per seme. */
  prese(st){
    return preseHTML(st, partiDi(st.view), { tv: false, coppie: st.view.seats === 4, fanno: 'contano', extra: ultima(st.view) });
  },

  /** Pulsanti che non sono carte: «avanti» (smazzata successiva), «accusa:<id>» e chiamarsi fuori in due tocchi
   *  («fuori» chiede la conferma, «fuori-si» manda la mossa, «fuori-no» torna alle carte). */
  act(st, name){
    const legal = st.legal || [];
    if (name === 'avanti') return legal.find((a) => a.type === 'avanti') || null;
    const fuori = legal.find((a) => a.type === 'fuori');
    if (name === 'fuori') return fuori ? { sel: FUORI_SEL } : null;
    if (name === 'fuori-no') return { sel: null };
    if (name === 'fuori-si') return fuori ? { action: fuori, sel: null } : null;
    if (String(name).startsWith('accusa:')){
      const id = String(name).slice('accusa:'.length);
      return legal.find((a) => a.type === 'accusa' && a.combo === id) || null;
    }
    return null;
  },

  result(st){
    const r = st.status.result, v = st.view, n = v.seats;
    const groups = r.points.map((p, team) => ({ p, team, name: n === 4 ? sidePlayers(st, team) : sideName(st, team) }));
    // prima chi vince: chi si chiama fuori e sbaglia perde anche con più punti
    groups.sort((a, b) => r.winners.includes(b.team) - r.winners.includes(a.team) || b.p - a.p);
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const posti = (team) => v.teams.flatMap((t, seat) => (t === team ? [seat] : []));
    const title = mine == null ? vinceChi(posti(groups[0].team).map((seat) => nameOf(st, seat))) : (r.winners[0] === mine ? (n === 4 ? 'Avete vinto' : 'Hai vinto') : (n === 4 ? 'Avete perso' : 'Hai perso'));
    // chi è una forma sola (14 §2): pedina e nome, la coppia con il suo segno e le pedine sovrapposte. Sulla TV la
    // tabella dell'ultima smazzata, le accuse e le prese stanno sul tavolo, sotto la fascia della fine (tv.js): qui no
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2>${v.fuori ? `<p class="ts-nota ts-fuori-esito">${esc(fuoriText(st))}</p>` : ''}<ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.team), mio: g.team === mine })} aria-label="${voceChi(st, posti(g.team))}: ${count(g.p, 'punto', 'punti')}"><span class="fine-chi">${n === 4 ? segno(g.team) : ''}${chiRiga(st, posti(g.team))}</span>${valoreFine(g.p)}</li>`).join('')}</ol>
      ${st.me ? summaryHTML(st, { title: false }) : ''}`;
  },
};
