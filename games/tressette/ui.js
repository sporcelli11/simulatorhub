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
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, conferma, momento, tocca, tuoTurno, perche, fineMano, daLeCarte, rigaFine, conta, pedina, dettagli, conti, scena } from '../../apps/hub/src/frasi.js';
import { cardName, rankOf, suitOf, IT_SUITS, IT_SUIT_NAMES } from '../../packages/engine/src/cards.js';
import { STRENGTH } from './rules.js';
import { TAVOLO, DROP_TAVOLO } from '../../apps/hub/src/arrivi.js';

const PLACES = { 2: ['basso', 'alto'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const TEAM = ['Coppia gialla', 'Coppia azzurra'];
const sideName = (st, team) => (st.view.seats === 4 ? TEAM[team] : nameOf(st, team));
const sidePlayers = (st, team) => st.view.teams.flatMap((t, seat) => (t === team ? [nameOf(st, seat)] : [])).join(' e ');
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** Il segno della coppia (pallino oro, quadratino azzurro): il nome della coppia sta nell'etichetta. */
const segno = (team) => `<span class="squadra${team ? ' b' : ''}" role="img" aria-label="${TEAM[team]}"></span>`;
/** I conti di una parte come pillole icona + numero (09 §2.3): punti e prese, solo se più di 0 (R12). */
const pillole = (v, t, opts = {}) => [v.scores[t] && conta('punti', v.scores[t], `${v.scores[t]} ${v.scores[t] === 1 ? 'punto' : 'punti'}`, opts),
  v.tricks[t] && conta('carte', v.tricks[t], count(v.tricks[t], 'presa', 'prese'), opts)];
const SIGNALS = {
  busso: ['Busso', 'chiedo la più alta'],
  striscio: ['Striscio', 'ne ho altre'],
  volo: ['Volo', 'è l’ultima'],
};
const PLURAL = { 1: 'assi', 2: 'due', 3: 'tre' };
/** Il punto d'arrivo di un segnale: il gettone. */
const SEGNALE = 'segnale:';
// le icone dei gettoni (stesso disegno di icone-partita.js: viewBox 24, tratto 2,2, estremi tondi): busso, le nocche
// che bussano (il pugno e il colpo); striscio, la carta che striscia; volo, la carta che vola via
const svg = (d) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONE_SEGNALI = {
  busso: svg('<rect x="3.5" y="6.5" width="10" height="11" rx="3"/><path d="M3.5 10.5h10M3.5 14h10"/><path d="M17 9a5 5 0 0 1 0 6M20 6.5a8.5 8.5 0 0 1 0 11"/>'),
  striscio: svg('<rect x="11" y="5" width="9" height="13" rx="2"/><path d="M3 9h5M2 12h6M3 15h5"/>'),
  volo: svg('<rect x="3" y="10" width="9" height="11" rx="2"/><path d="M14 10 20 4M15 4h5v5"/>'),
};

/** Un'accusa in breve, per il posto al tavolo: «Napoletana», «Tre assi», «Quattro tre» (il resto nell'etichetta). */
const accusaBreve = (a) => (a.kind === 'napoletana' ? 'Napoletana' : `${a.kind === 'quattro' ? 'Quattro' : 'Tre'} ${PLURAL[a.rank]}`);
/** Un'accusa in cifre, per il telefono (09 §2.5, poche parole): «1·2·3» la napoletana, «3×1» tre assi, «4×3» quattro tre.
 *  Il nome intero è nell'etichetta e sulla TV. */
const accusaCifre = (a) => (a.kind === 'napoletana' ? '1·2·3' : `${a.kind === 'quattro' ? 4 : 3}×${a.rank}`);
/** La pillola di un'accusa: il nome (TV) o le cifre (telefono), i punti; il testo intero per chi legge con la voce. */
const accusaPillola = (a, etichetta = accusaText(a)) => `<span class="ts-accusa" role="img" aria-label="${esc(etichetta)}: ${a.points} punti"><span class="ts-accusa-nome">${accusaBreve(a)}</span><span class="ts-accusa-cifre">${accusaCifre(a)}</span> <b>+${a.points}</b></span>`;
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
const playsOf = (st, card) => (st.legal || []).filter((a) => a.type === 'gioca' && a.card === card);

/** Riepilogo dei punti di una smazzata: in vista i punti di ognuno, la tabella nei dettagli (aperti sulla TV). */
function summaryHTML(st, { title = true } = {}){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const cols = s.points.map((_, t) => t);
  const row = (label, fn, cls = '') => `<tr class="${cls}"><th scope="row">${label}</th>${cols.map((t) => `<td>${fn(t)}</td>`).join('')}</tr>`;
  const rows = [
    row('Prese', (t) => s.tricks[t]),
    row('Carte', (t) => fmtThirds(s.thirds[t])),
    row('Ultima presa', (t) => (s.last === t ? '+1' : '—')),
    row('Accuse', (t) => (s.accuse[t] ? `+${s.accuse[t]}` : '—')),
    row('Smazzata', (t) => s.points[t], 'ts-somma'),
    row(`Totale (a ${v.target})`, (t) => v.scores[t], 'ts-partita'),
  ].join('');
  const tie = v.phase === 'smazzata' && Math.max(...v.scores) >= v.target ? '<p class="ts-nota">Punteggio pari: si gioca un’altra smazzata.</p>' : '';
  const tabella = `<table class="ts-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col">${esc(sideName(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <p class="ts-nota">Carte: l’asso vale 1 punto; tre, due e figure un terzo. I terzi che avanzano non contano.</p>${tie}`;
  const chi = title ? `<ul class="ts-smazzata">${cols.map((t) => `<li><span class="chi-nome">${v.seats === 4 ? segno(t) : ''}${esc(v.seats === 4 ? sidePlayers(st, t) : sideName(st, t))}</span>${conta('punti', s.points[t], `${s.points[t]} ${s.points[t] === 1 ? 'punto' : 'punti'} nella smazzata`)}</li>`).join('')}</ul>` : '';
  return `<div class="ts-riepilogo">${title ? `<h3 class="ts-titolo">Smazzata ${s.deal}</h3>` : ''}${chi}${dettagli(title ? 'Punti' : 'Ultima smazzata', tabella)}</div>`;
}

export default {
  /** Il momento della TV (tv.js): chi prende la mano, di chi è il turno, la fine della smazzata. */
  moment(st){
    const v = st.view;
    if (v.showWinner != null) return `Prende ${esc(nameOf(st, v.showWinner))}`;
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
    return pillole(st.view, st.view.teams[st.me.seat]).filter(Boolean).join('');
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
      const acc = v.accuse.filter((a) => a.seat === seat).map((a) => accusaPillola(a)).join('');
      // ogni accusa si annuncia una volta (13 §5, livello 2), al posto di chi l'ha dichiarata
      const accScene = v.accuse.filter((a) => a.seat === seat).map((a) => scena({ livello: 2, titolo: accusaBreve(a), sotto: mine ? '' : nameOf(st, seat),
        chiave: `ts-${v.deal}-accusa-${seat}-${a.kind}-${a.rank ?? ''}-${a.suit ?? ''}` })).join('');
      const drawn = (v.draws || []).find((d) => d.seat === seat);
      const showDrawn = drawn && !inHand.has(drawn.card) && !onTable.has(drawn.card);
      const pile = lt && lt.winner === seat && v.phase === 'play'
        ? `<span class="ts-pila" aria-label="Ultima presa">${lt.cards.map((t) => cardHTML(t.card)).join('')}</span>` : '';
      // sul telefono il tuo posto è senza nome (le tue carte sono sotto): restano le tue accuse, la pescata e la presa
      return `<div class="ts-posto p-${where} ${n === 4 ? `sq-${team}` : ''}${turn ? ' turno' : ''}${wins ? ' prende' : ''}${mine ? ' mio' : ''}">
        ${mine ? '' : `<span class="ts-chi chi">${pedina(st, seat)}<span class="ts-nome chi-nome">${n === 4 ? segno(team) : ''}${esc(nameOf(st, seat))}</span></span>
        <span class="ts-dorsi">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>`}
        ${st.me && !mine && (n === 2 || team !== v.teams[st.me.seat]) ? conti(pillole(v, team, { piccola: true }), 'ts-posto-conti') : ''}
        ${acc ? `<span class="ts-accuse">${acc}</span>` : ''}${accScene}
        ${showDrawn ? `<span class="ts-pescata" role="img" aria-label="Carta pescata da ${esc(nameOf(st, seat))}">${cardHTML(drawn.card)}</span>` : ''}${pile}
      </div>`;
    }).join('');

    const score = `<div class="ts-punteggio">${v.scores.map((p, t) => `<span class="ts-parte sq-${t}"><span class="ts-parte-nome">${n === 4 ? segno(t) : ''}${esc(n === 4 ? sidePlayers(st, t) : sideName(st, t))}</span>${p ? `<b>${p}</b>` : ''}${v.tricks[t] ? `<small>${count(v.tricks[t], 'presa', 'prese')}</small>` : ''}</span>`).join('')}
      <span class="ts-meta">Si vince a ${v.target} · smazzata ${v.deal}${v.phase === 'play' ? ` · presa ${Math.min(v.trickNo + 1, v.tricksPerDeal)} di ${v.tricksPerDeal}` : ''}</span></div>`;

    let centre;
    const summary = !!(v.summary && v.phase !== 'play');
    if (summary) centre = summaryHTML(st);
    else {
      const played = v.trick.map((t) => {
        const sig = t.segnale ? `<span class="ts-segnale">${SIGNALS[t.segnale][0]}</span>` : '';
        return `<div class="ts-giocata p-${placeOf(t.seat, viewer, n)}">${cardHTML(t.card)}${sig}</div>`;
      }).join('');
      centre = `<div class="ts-giocate">${played}</div>`;
    }
    const stock = n === 2 ? `<div class="ts-monte">${v.stockCount ? conta('mazzo', v.stockCount, `${count(v.stockCount, 'carta', 'carte')} nel monte`, { piccola: true }) : '<span>Monte finito</span>'}</div>` : '';
    return `<div class="ts n${n} ${summary ? 'ts-fine' : ''}" ${DROP_TAVOLO}>${score}${seats}<div class="ts-centro">${centre}</div>${stock}</div>`;
  },

  hand(st, sel){
    const v = st.view;
    if (v.phase === 'smazzata') return `<div class="ts-mano">${fineMano(st)}</div>`;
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
    if (!myTurn) hint = v.showWinner != null ? `Prende ${esc(nameOf(st, v.showWinner))}` : v.turn != null ? tocca(st, v.turn) : 'Un attimo…';
    else if (picked && !picked.length) hint = perche(st);
    else if (picked) hint = 'Tocca ancora per giocarla';
    else if (v.vincolo) hint = `${tuoTurno()} <small>${esc(v.vincolo)}</small>`;
    else hint = tuoTurno();

    const accs = legal.filter((a) => a.type === 'accusa');
    if (accs.length && !sel) hint = `${tuoTurno()} <small>Accusa prima di giocare</small>`;
    const accHTML = accs.length ? `<div class="ts-azioni" role="group" aria-label="Accuse">${accs.map((a) => {
      const c = parseCombo(a.combo);
      return `<button class="ts-pulsante ts-accusa-btn" type="button" data-act="accusa:${esc(a.combo)}">${esc(accusaText(c))} <b>+${c.points}</b></button>`;
    }).join('')}</div>` : '';
    const pending = (v.pending || []).length && myTurn
      ? `<p class="ts-avviso-accusa">${v.pending.map((a) => accusaPillola(a, `Accusi giocando: ${accusaText(a)}`)).join('')}</p>` : '';
    // i segnali: tre gettoni d'oro con l'icona e una parola, punti d'arrivo della carta alzata (10 §4); che cosa
    // vogliono dire sta nell'etichetta e nelle regole. Senza segnale: un secondo tocco sulla carta, o la carta sul tavolo.
    const sigHTML = sigs.length ? `<div class="ts-segnali" role="group" aria-label="Segnali al compagno">${sigs.map((a) => `<button class="ts-gettone" type="button" data-drop="${SEGNALE}${a.segnale}" aria-label="${SIGNALS[a.segnale][0]}: ${SIGNALS[a.segnale][1]}">${ICONE_SEGNALI[a.segnale]}<span>${SIGNALS[a.segnale][0]}</span></button>`).join('')}</div>` : '';
    return `<div class="ts-mano ${accHTML || sigHTML || pending ? 'ts-con-azioni' : ''}">${momento(hint, { turno: myTurn })}${accHTML}${pending}${sigHTML}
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

  /** Pulsanti che non sono carte: «avanti» (smazzata successiva) e «accusa:<id>». */
  act(st, name){
    const legal = st.legal || [];
    if (name === 'avanti') return legal.find((a) => a.type === 'avanti') || null;
    if (String(name).startsWith('accusa:')){
      const id = String(name).slice('accusa:'.length);
      return legal.find((a) => a.type === 'accusa' && a.combo === id) || null;
    }
    return null;
  },

  result(st){
    const r = st.status.result, v = st.view, n = v.seats;
    const groups = r.points.map((p, team) => ({ p, team, name: n === 4 ? sidePlayers(st, team) : sideName(st, team) }));
    groups.sort((a, b) => b.p - a.p);
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const title = mine == null ? `Vince ${esc(groups[0].name)}` : (r.winners[0] === mine ? (n === 4 ? 'Avete vinto' : 'Hai vinto') : (n === 4 ? 'Avete perso' : 'Hai perso'));
    return `<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.team), mio: g.team === mine })}><span>${n === 4 ? segno(g.team) : ''}${esc(g.name)}</span><b>${g.p}</b></li>`).join('')}</ol>
      ${summaryHTML(st, { title: false })}`;
  },
};
