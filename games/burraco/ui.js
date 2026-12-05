// Burraco · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): i giochi calati delle due parti, tallone, pozzetti, monte
// degli scarti, turno e punti; a fine mano il riepilogo dei punti. hand(): la mano del giocatore, solo sul telefono.
// Pelle «Sul tavolo» (09): pedine, conti a pillola, frasi corte; sul telefono il tuo nome non è al tavolo (i punti della
// tua parte sono nella barra), e lo stato di pozzetto e burraco si vede solo quando è fatto.
//
// sel (tenuto dall'app tra un tocco e l'altro): { c: [carte scelte], o: 'seme' | 'valore' }. Valori dei tocchi:
//   data-play="c:<carta>"  sceglie o toglie una carta        data-play="o:seme" | "o:valore"  ordina la mano
//   data-play="cala"       cala le carte scelte              data-play="scarta"               scarta la carta scelta
//   data-play="m:<id>"     attacca le carte scelte a quel gioco (pulsanti nella mano e giochi sul tavolo del telefono)
//   data-play="via"        toglie la scelta
//   data-act="pesca" | "raccogli" | "avanti"  (non dipendono dalla scelta)
// Le mosse si costruiscono con canonMove di rules.js: la stessa forma che il tavolo elenca tra le mosse valide.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, tocca, daLeCarte, perche, scena, rigaFine, conta, pedina, dettagli, tuoTurno } from '../../apps/hub/src/frasi.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
const FR52 = { deck: 'fr52' }; // dorso del mazzo francese da 52 (proporzione e colore francesi)
import { cardName } from '../../packages/engine/src/cards.js';
import { canonMove, meldInfo, isWild, isJoker, rankOf, cmpCards, baseOf, SUITS } from './rules.js';

const SUIT_NAME = { H: 'cuori', Q: 'quadri', F: 'fiori', P: 'picche' };
const TYPE = { pulito: 'Burraco pulito', sporco: 'Burraco sporco', semipulito: 'Burraco semipulito', super: 'Super burraco', reale: 'Burraco reale' };
// la scena di un burraco (13 §5): i puliti (e super, reale) sono di livello 3, sporco e semipulito di livello 2
const LIVELLO = { pulito: 3, super: 3, reale: 3, semipulito: 2, sporco: 2 };
let lastOrder = 'seme';       // se l'app azzera sel, l'ordine scelto non si perde

const nameOf = (st, seat) => st.table?.members?.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const seatsOf = (v, team) => Array.from({ length: v.seats }, (_, i) => i).filter((i) => v.teams[i] === team);
const teamName = (st, team) => seatsOf(st.view, team).map((i) => nameOf(st, i)).join(' e ');
const teamsCount = (v) => (v.seats === 4 ? 2 : v.seats);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const label = (c) => (isJoker(c) ? 'jolly' : cardName(baseOf(c)));
const norm = (sel) => (sel && typeof sel === 'object' && Array.isArray(sel.c) ? { c: sel.c, o: sel.o === 'valore' ? 'valore' : sel.o === 'seme' ? 'seme' : lastOrder } : { c: [], o: lastOrder });
// carte disegnate dentro i pulsanti: non sono «la» carta, quindi niente data-card (l'app fa scorrere le carte con lo
// stesso data-card da un aggiornamento all'altro)
const mini = (c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=');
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

function meldHTML(m, { target = false, tap = false, recent = false, deal = 0 } = {}){
  const cls = `bu-gioco ${m.burraco ? `bu-burraco bu-${m.burraco}` : ''} ${target ? 'bu-bersaglio' : ''} ${recent ? 'bu-recente' : ''} ${m.cards.length > 10 ? 'bu-lungo' : ''}`;
  const attrs = tap ? `data-play="m:${m.id}" role="button" tabindex="0"` : '';
  return `<div class="${cls}" ${attrs} aria-label="${esc(meldLabel(m))}"><span class="bu-fila-gioco">${m.cards.map((c) => cardHTML(c)).join('')}</span>${m.burraco ? `<span class="bu-tipo">${TYPE[m.burraco]}</span>${scena({ livello: LIVELLO[m.burraco] || 2, titolo: TYPE[m.burraco], chiave: `bu-${deal}-${m.id}-${m.burraco}` })}` : ''}</div>`;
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
    row(v.target ? `Partita (si vince a ${v.target})` : 'Partita', (_, t) => v.scores[t], 'bu-partita'),
  ].join('');
  const why = s.reason === 'chiusura' ? `${esc(nameOf(st, s.closer))} ha chiuso.` : s.reason === 'tallone' ? 'Il tallone è finito: nessuno ha chiuso.' : 'Stallo: tutti hanno solo cambiato la carta degli scarti.';
  const top = Math.max(...v.scores);
  const pari = v.phase === 'smazzata' && v.target && top >= v.target ? '<p class="bu-nota">Punteggio pari in testa: si gioca un’altra mano.</p>' : '';
  // in vista i punti della mano di ognuno; il conto voce per voce nei dettagli (aperti sulla TV)
  // la chiusura (13 §5, livello 3) si annuncia sul riepilogo della mano; se chiude la partita c'è già la fine (livello 4)
  const chiude = title && s.reason === 'chiusura' && s.closer != null ? scena({ livello: 3, titolo: 'Chiusura', sotto: st.me?.seat === s.closer ? '' : nameOf(st, s.closer), chiave: `bu-${s.deal}-chiusura` }) : '';
  const chi = title ? `${chiude}<ul class="bu-smazzata">${cols.map((t) => `<li><span class="chi-nome">${esc(teamName(st, t))}</span>${conta('punti', signed(s.teams[t].total), `${signed(s.teams[t].total)} punti nella mano`)}</li>`).join('')}</ul>` : '';
  return `<div class="bu-riepilogo">${title ? `<h3 class="bu-titolo">Mano ${s.deal}</h3>` : ''}${chi}
    ${dettagli(title ? 'Punti' : 'Ultima mano', `<p class="bu-nota">${why}</p><table class="bu-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col">${esc(teamName(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${pari}`)}</div>`;
}

/** Una parte del tavolo: nomi, carte in mano, pozzetto, punti e giochi calati. */
function sideHTML(st, team, { where, targets, tap }){
  const v = st.view, me = st.me?.seat;
  const melds = v.melds.filter((m) => m.team === team);
  // le persone: pedina, nome e carte in mano a pillola; sul telefono tu non ci sei (le tue carte sono sotto)
  const people = seatsOf(v, team).filter((seat) => seat !== me).map((seat) => {
    const turn = v.phase === 'play' && v.turn === seat;
    const covered = v.covered[seat] ? ', pozzetto coperto' : '';
    return `<span class="bu-chi chi${turn ? ' turno' : ''}">${pedina(st, seat)}<span class="bu-nome chi-nome">${esc(nameOf(st, seat))}</span>${conta('carte', v.handCounts[seat], `${count(v.handCounts[seat], 'carta', 'carte')}${covered}`, { piccola: true })}</span>`;
  }).join('');
  const pz = v.pozzetto[team];
  const fatto = melds.some((m) => m.burraco);
  // il pozzetto preso si annuncia una volta per mano (13 §5, livello 2), sulla parte di chi l'ha preso
  const pozzScena = pz ? scena({ livello: 2, titolo: 'Pozzetto', sotto: v.last?.pozzetto && v.teams[v.last.seat] === team && v.last.seat !== me ? nameOf(st, v.last.seat) : '', chiave: `bu-${v.deal}-pozzetto-${team}` }) : '';
  const pozz = `${pozzScena}<span class="bu-stato ${pz ? 'bu-fatto' : ''}">${pz ? 'pozzetto preso' : 'pozzetto da prendere'}</span><span class="bu-stato ${fatto ? 'bu-fatto' : ''}">${fatto ? 'burraco fatto' : 'burraco da fare'}</span>`;
  const recent = v.last && (v.last.type === 'cala' || v.last.type === 'attacca') ? v.last.meld : null;
  const list = melds.length
    ? melds.map((m) => meldHTML(m, { target: targets.has(m.id), tap: tap && m.team === team, recent: m.id === recent, deal: v.deal })).join('')
    : '<span class="bu-vuoto">Nessun gioco</span>';
  return `<section class="bu-lato bu-${where} ${melds.length > 8 ? 'bu-fitto' : ''}" aria-label="Giochi di ${esc(teamName(st, team))}">
    <header class="bu-testa">${people}${pozz}${v.scores[team] ? conta('punti', v.scores[team], count(v.scores[team], 'punto', 'punti'), { piccola: true, classe: 'bu-punti' }) : ''}</header>
    <div class="bu-giochi">${list}</div></section>`;
}

function centreHTML(st){
  const v = st.view;
  if (v.summary && v.phase !== 'play') return `<div class="bu-centro bu-fine">${summaryHTML(st)}</div>`;
  const pile = v.pile.map((c, i) => cardHTML(c, { extra: i === v.pile.length - 1 ? 'bu-cima' : '' })).join('');
  return `<div class="bu-centro">
    <div class="bu-mucchio bu-tallone">${v.stockCount ? backHTML(FR52) : ''}<span>${v.lastTurn ? 'Ultimo giro' : `Tallone ${v.stockCount}`}</span></div>
    <div class="bu-mucchio bu-pozzetti">${backHTML(FR52).repeat(v.pozzettiLeft)}<span>${v.pozzettiLeft === 1 ? 'Pozzetto' : `Pozzetti ${v.pozzettiLeft}`}</span></div>
    <div class="bu-mucchio bu-scarti ${v.pile.length > 9 ? 'bu-fitti' : ''}"><span class="bu-fila-scarti" aria-label="Monte degli scarti, ${count(v.pile.length, 'carta', 'carte')}${v.pile.length ? `, in cima ${label(v.pile[v.pile.length - 1])}` : ''}">${pile || '<span class="bu-vuoto">vuoto</span>'}</span><span class="bu-scarti-n">Scarti ${v.pile.length}</span></div>
    ${lastText(st) ? `<p class="bu-ultima">${lastText(st)}</p>` : ''}
  </div>`;
}

export default {
  frames(prev, next){ return [{ state: next, ms: 0 }]; },

  /** I tuoi conti nella barra (09 §4): i punti della tua parte, quando non sono 0 (anche negativi). */
  conti(st){
    const v = st.view, p = v.scores[v.teams[st.me.seat]];
    return p ? conta('punti', p, count(p, 'punto', 'punti')) : '';
  },

  /** Il momento della TV (tv.js): di chi è il turno e che cosa deve fare; la fine della smazzata. */
  moment(st){
    const v = st.view;
    if (v.summary && v.phase !== 'play') return `Fine della smazzata <small>${daLeCarte(st)}</small>`;
    return v.turn != null ? `${tocca(st, v.turn)}${v.drawn ? '' : ' <small>pesca o prende gli scarti</small>'}` : '';
  },

  /** sel (solo sul telefono): le carte scelte; i propri giochi dove si possono attaccare si evidenziano e si toccano. */
  table(st, sel){
    const v = st.view, me = st.me?.seat ?? null;
    const T = teamsCount(v), mine = me != null ? v.teams[me] : 0;
    const others = Array.from({ length: T }, (_, t) => t).filter((t) => t !== mine);
    const myTurn = me != null && v.phase === 'play' && v.turn === me && v.drawn;
    const cards = me != null ? norm(sel).c.filter((c) => (v.hand || []).includes(c)) : [];
    const targets = new Set(myTurn ? choices(st, cards).attacca.map((a) => a.meld) : []);
    const top = others.map((t) => sideHTML(st, t, { where: 'loro', targets, tap: false })).join('');
    const bottom = sideHTML(st, mine, { where: 'nostri', targets, tap: myTurn });
    return `<div class="bu n${v.seats}">${top}${centreHTML(st)}${bottom}</div>`;
  },

  hand(st, sel){
    const v = st.view, me = st.me?.seat;
    if (me == null) return `${momento('Guardi la partita.')}${azioni()}`;
    const s = norm(sel), hand = v.hand || [];
    const legal = st.legal || [];
    if (v.phase === 'smazzata'){
      const r = v.summary?.teams[v.teams[me]];
      const can = legal.some((a) => a.type === 'avanti');
      const fa = r ? `${v.seats === 4 ? 'Fate' : 'Fai'} ${signed(r.total)} punti` : 'Mano finita';
      return `${momento(`${fa}${can ? '' : `<small>${daLeCarte(st)}</small>`}`, { turno: can })}
        ${azioni([can ? `<button class="btn" type="button" data-act="avanti">${icona('carte')}Dai le carte</button>` : ''])}`;
    }
    const partner = v.seats === 4 ? (me + 2) % 4 : (me + 1) % v.seats;
    const myTurn = v.phase === 'play' && v.turn === me;
    const cards = s.c.filter((c) => hand.includes(c));
    const ch = choices(st, cards);
    const taken = v.pozzetto[v.teams[me]] != null;
    let hint, btns = [], go = false;
    if (v.covered[me]){
      hint = `Pozzetto preso<small>Lo vedi dopo lo scarto di ${esc(nameOf(st, partner))}</small>`;
    } else if (!myTurn){
      hint = v.turn != null ? tocca(st, v.turn) : 'Un attimo…';
    } else if (!v.drawn){
      go = true;
      hint = tuoTurno();
      const pesca = legal.some((a) => a.type === 'pesca'), racc = legal.some((a) => a.type === 'raccogli');
      btns = [pesca ? '<button class="btn" type="button" data-act="pesca">Pesca</button>' : '',
        racc ? `<button class="btn ${pesca ? 'chiaro' : ''}" type="button" data-act="raccogli" aria-label="Prendi gli scarti: ${count(v.pile.length, 'carta', 'carte')}">Prendi gli scarti</button>` : ''];
    } else {
      go = true;
      const only = cards.length === 1 ? cards[0] : null;
      if (!cards.length) hint = `${tuoTurno()}${v.vincolo ? `<small>${esc(v.vincolo)}</small>` : ''}`;
      else if (ch.cala && ch.attacca.length) hint = 'Cala o attacca';
      else if (ch.cala) hint = 'Puoi calare';
      else if (ch.attacca.length) hint = ch.attacca.length === 1 ? 'Puoi attaccare' : 'Scegli il gioco';
      else if (ch.scarta) hint = hand.length === 1 ? (taken ? 'Scarta e chiudi!' : 'Scarta e prendi il pozzetto') : 'Puoi scartare';
      // perché una carta o un gioco è fermo (chiusura, carta presa dagli scarti) lo dicono le regole: view.vincolo
      else if (only) hint = perche(st);
      else if (meldInfo(cards)) hint = v.vincolo ? esc(v.vincolo) : 'Ora non si può calare';
      else if (cards.length < 3 && !ch.attacca.length) hint = 'Servono tre carte';
      else hint = 'Non è un gioco';
      // un solo gioco possibile: «Attacca» (il gioco è evidenziato sul tavolo); più giochi: un pulsante per gioco, con le
      // carte alle due estremità (oltre il secondo finiscono in «Altro…», che scorre)
      const targets = ch.attacca.map((a) => {
        const m = v.melds.find((x) => x.id === a.meld);
        if (ch.attacca.length === 1) return `<button class="btn${ch.cala || ch.scarta ? ' chiaro' : ''}" type="button" data-play="m:${a.meld}" aria-label="Attacca a: ${esc(m ? meldLabel(m) : '')}">Attacca</button>`;
        const ends = m ? [m.cards[0], m.cards[m.cards.length - 1]] : [];
        return `<button class="btn chiaro bu-meta" type="button" data-play="m:${a.meld}" aria-label="Attacca a: ${esc(m ? meldLabel(m) : '')}"><span>Attacca a</span><span class="bu-meta-carte">${ends.map(mini).join('<b>…</b>')}</span></button>`;
      });
      btns = [ch.cala ? '<button class="btn" type="button" data-play="cala">Cala</button>' : '',
        ch.scarta ? `<button class="btn${ch.cala ? ' chiaro' : ''}" type="button" data-play="scarta">Scarta</button>` : '', ...targets];
    }
    const fresh = new Set(v.fresh || []);
    const chosen = new Set(cards);
    const rows = v.covered[me]
      ? `<div class="bu-fila">${backHTML(FR52).repeat(Math.min(v.handCounts[me], 11))}</div>`
      : (({ rows: lines, gaps }) => lines.map((row) => `<div class="bu-fila ${row.length > 6 ? 'bu-stretta' : row.length > 4 ? 'bu-media' : ''}">${row.map((c) => cardHTML(c, {
        tag: 'button', extra: `${chosen.has(c) ? 'scelta' : ''} ${fresh.has(c) ? 'bu-nuova' : ''} ${gaps.has(c) ? 'bu-stacco' : ''}`,
        attrs: `type="button" data-play="c:${c}" aria-pressed="${chosen.has(c)}"`,
      })).join('')}</div>`).join(''))(rowsOf(hand, s.o));
    const tools = `<div class="mano-strumenti bu-ordina" role="group" aria-label="Ordina le carte">
      <button type="button" class="bu-pillola ${s.o === 'seme' ? 'attiva' : ''}" data-play="o:seme" aria-pressed="${s.o === 'seme'}" aria-label="Ordina per seme">Seme</button>
      <button type="button" class="bu-pillola ${s.o === 'valore' ? 'attiva' : ''}" data-play="o:valore" aria-pressed="${s.o === 'valore'}" aria-label="Ordina per valore">Valore</button>
      ${cards.length >= 2 ? `<button type="button" class="btn-testo" data-play="via">Togli la scelta (${cards.length})</button>` : conta('carte', v.handCounts[me], `${count(v.handCounts[me], 'carta', 'carte')} in mano`, { piccola: true })}</div>`;
    return `${momento(hint, { turno: go })}${tools}
      <div class="mano-scorre bu-mano ${hand.length > 16 ? 'bu-tante' : ''}">${rows}</div>${azioni(btns)}`;
  },

  /** Tocco: carta (sceglie/toglie), ordine, «cala», «scarta», gioco di destinazione. Restituisce { sel } o { action, sel }. */
  tap(st, key, sel){
    const s = norm(sel);
    const k = String(key), i = k.indexOf(':');
    const kind = i < 0 ? k : k.slice(0, i), arg = i < 0 ? '' : k.slice(i + 1);
    const hand = st.view?.hand || [];
    const cards = s.c.filter((c) => hand.includes(c));
    if (kind === 'c'){
      if (!hand.includes(arg)) return { sel: { c: cards, o: s.o } };
      return { sel: { c: cards.includes(arg) ? cards.filter((x) => x !== arg) : [...cards, arg], o: s.o } };
    }
    if (kind === 'o'){ lastOrder = arg === 'valore' ? 'valore' : 'seme'; return { sel: { c: cards, o: lastOrder } }; }
    if (kind === 'via') return { sel: { c: [], o: s.o } };
    const ch = choices(st, cards);
    const done = (action) => ({ action, sel: { c: [], o: s.o } });
    if (kind === 'cala' && ch.cala) return done(ch.cala);
    if (kind === 'scarta' && ch.scarta) return done(ch.scarta);
    if (kind === 'm'){ const a = ch.attacca.find((x) => x.meld === Number(arg)); if (a) return done(a); }
    return { sel: { c: cards, o: s.o } };
  },

  /** Pulsanti che non dipendono dalle carte scelte. */
  act(st, name){
    if (!['pesca', 'raccogli', 'avanti'].includes(name)) return null;
    return (st.legal || []).find((a) => a.type === name) || null;
  },

  /** Da chiamare a ogni nuovo stato al posto dell'azzeramento: tiene l'ordine e le carte scelte ancora in mano. */
  keep(st, sel){
    const s = norm(sel), hand = st.view?.hand || [];
    return { c: s.c.filter((c) => hand.includes(c)), o: s.o };
  },

  result(st){
    const r = st.status.result, v = st.view;
    const groups = r.points.map((p, team) => ({ p, team, name: teamName(st, team) })).sort((a, b) => b.p - a.p);
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const plural = v.seats === 4;
    const title = r.draw ? 'Pari' : mine == null ? `Vince ${esc(groups[0].name)}` : r.winners.includes(mine) ? (plural ? 'Avete vinto' : 'Hai vinto') : (plural ? 'Avete perso' : 'Hai perso');
    // i punti con la stella (09 §2.3); l'ultima mano voce per voce nei dettagli (aperti sulla TV)
    return `<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: !r.draw && r.winners.includes(g.team), mio: g.team === mine })} aria-label="${esc(g.name)}: ${count(g.p, 'punto', 'punti')}"><span>${esc(g.name)}</span><b>${icona('punti')}${g.p}</b></li>`).join('')}</ol>
      ${summaryHTML(st, { title: false })}`;
  },
};
