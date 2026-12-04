// Scopa · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono), con il riepilogo a fine smazzata.
// hand(): le carte del giocatore e la scelta della presa, solo sul telefono.
// La scelta tra più prese passa da data-play="<carta>#<indice>" (l'indice è tra le mosse valide di quella carta):
// così basta il gestore dei tocchi che l'app usa già per le carte.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, momento, tocca, tuoTurno, perche, fineMano, daLeCarte, aNome, evento, conti, rigaFine, conta, pedina, dettagli } from '../../apps/hub/src/frasi.js';
import { cardName } from '../../packages/engine/src/cards.js';

const PLACES = { 2: ['basso', 'alto'], 3: ['basso', 'destra', 'sinistra'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const teamName = (st, team) => {
  const v = st.view;
  const seats = Array.from({ length: v.seats }, (_, i) => i).filter((i) => v.teams[i] === team);
  return seats.map((i) => nameOf(st, i)).join(' e ');
};
const movesOf = (st, card) => (st.legal || []).filter((a) => a.type === 'gioca' && a.card === card);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const faces = (cards) => cards.map((c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' })).join('');

/** I conti di una coppia o di un giocatore come pillole icona + numero (09 §2.3), solo quelli più grandi di 0 (R12). */
function pillole(v, team, opts = {}){
  const prese = v.wonCounts[team], scope = v.sweeps[team], punti = v.scores[team];
  return [scope && conta('scopa', scope, count(scope, 'scopa', 'scope'), opts), prese && conta('carte', prese, count(prese, 'carta presa', 'carte prese'), opts),
    punti && conta('punti', punti, count(punti, 'punto', 'punti'), { ...opts, classe: 'sc-punti' })];
}

/** Riepilogo dei punti di una smazzata: in vista i punti di ognuno, la tabella nei dettagli (aperti sulla TV). */
function summaryHTML(st, { title = true } = {}){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const cols = s.points.map((_, t) => t);
  const cell = (t, text, wins) => `<td class="${wins ? 'sc-vince' : ''}">${text}${wins ? ' <span class="sc-punto">+1</span>' : ''}</td>`;
  const row = (label, fn) => `<tr><th scope="row">${label}</th>${cols.map(fn).join('')}</tr>`;
  const rows = [
    row('Carte', (t) => cell(t, s.cards[t], s.winners.cards === t)),
    row('Denari', (t) => cell(t, s.coins[t], s.winners.coins === t)),
    row('Settebello', (t) => cell(t, s.settebello === t ? 'sì' : '—', s.settebello === t)),
    row('Primiera', (t) => cell(t, s.primiera[t] == null ? 'manca un seme' : s.primiera[t], s.winners.primiera === t)),
    row('Scope', (t) => `<td class="${s.sweeps[t] ? 'sc-vince' : ''}">${s.sweeps[t]}${s.sweeps[t] ? ` <span class="sc-punto">+${s.sweeps[t]}</span>` : ''}</td>`),
    `<tr class="sc-somma"><th scope="row">Punti della smazzata</th>${cols.map((t) => `<td>${s.points[t]}</td>`).join('')}</tr>`,
    `<tr class="sc-partita"><th scope="row">Partita (si vince a ${v.target})</th>${cols.map((t) => `<td>${v.scores[t]}</td>`).join('')}</tr>`,
  ].join('');
  const rest = s.rest ? `<p class="sc-nota">${s.rest.cards.length === 1 ? 'L’ultima carta' : `Le ultime ${s.rest.cards.length} carte`} in tavola: ${esc(aNome(nameOf(st, s.rest.seat)))}, che ha preso per ultimo.</p>` : '';
  const pari = v.phase === 'smazzata' && Math.max(...v.scores) >= v.target ? '<p class="sc-nota">Punteggio pari: si gioca un’altra smazzata.</p>' : '';
  const tabella = `<table class="sc-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col">${esc(teamName(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${rest}${pari}`;
  const chi = title ? `<ul class="sc-smazzata">${cols.map((t) => `<li><span>${esc(teamName(st, t))}</span>${conta('punti', s.points[t], `${count(s.points[t], 'punto', 'punti')} nella smazzata`)}</li>`).join('')}</ul>` : '';
  return `<div class="sc-riepilogo">${title ? `<h3 class="sc-titolo">Smazzata ${s.deal}</h3>` : ''}${chi}${dettagli(title ? 'Punti' : 'Ultima smazzata', tabella)}</div>`;
}

export default {
  /** Il momento della TV (tv.js): la presa appena fatta, di chi è il turno, la fine della smazzata. */
  moment(st){
    const v = st.view, mv = v.showMove;
    if (mv) return mv.sweep ? `Scopa di ${esc(nameOf(st, mv.seat))}!` : `Prende ${esc(nameOf(st, mv.seat))}`;
    if (v.phase === 'smazzata') return daLeCarte(st);
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** Fotogrammi tra uno stato e il successivo: dopo una presa si vede per un attimo che cosa è stato preso. */
  frames(prev, next){
    const last = next.view?.last, before = prev?.view;
    const fresh = last && before?.last?.n !== last.n && before?.deal === next.view.deal;
    if (!fresh || !last.take.length || !last.take.every((c) => (before.table || []).includes(c))) return [{ state: next, ms: 0 }];
    const shown = { ...next, legal: [], table: { ...next.table, phase: 'partita' },
      view: { ...next.view, phase: 'play', summary: null, table: before.table, turn: null, showMove: last } };
    return [{ state: shown, ms: last.sweep ? 2200 : 1500 }, { state: next, ms: 0 }];
  },

  /** I tuoi conti nella barra (09 §4): scope, carte prese e punti tuoi o della tua coppia, quando ci sono (R12). */
  conti(st){
    return pillole(st.view, st.view.teams[st.me.seat]).filter(Boolean).join('');
  },

  /** sel (facoltativo): la carta scelta sul telefono; se ha una sola presa possibile, la presa si evidenzia in tavola.
   *  Gli altri sono pedine con il nome, i dorsi e i conti a pillole; sul telefono il tuo posto non c'è (barra e mano). */
  table(st, sel){
    const v = st.view, n = v.seats;
    const viewer = st.me?.seat ?? 0;
    const mv = v.showMove || null;
    const seats = Array.from({ length: n }, (_, seat) => {
      if (st.me?.seat === seat) return '';
      const where = placeOf(seat, viewer, n);
      const team = v.teams[seat];
      const turn = v.turn === seat, takes = mv?.seat === seat;
      const label = n === 4 ? `<span class="squadra${team ? ' b' : ''}" role="img" aria-label="${team === 0 ? 'Coppia gialla' : 'Coppia blu'}"></span>` : '';
      return `<div class="sc-posto p-${where}${turn ? ' turno' : ''}${takes ? ' prende' : ''}">
        <span class="sc-chi chi">${pedina(st, seat)}<span class="sc-nome chi-nome">${label}${esc(nameOf(st, seat))}</span></span>
        <span class="sc-dorsi">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>
        ${conti(pillole(v, team, { piccola: true }), 'sc-prese')}
      </div>`;
    }).join('');

    let centre, gioco = '';
    if (v.summary && v.phase !== 'play') centre = summaryHTML(st);
    else {
      const selMoves = sel ? movesOf(st, sel) : [];
      const hint = selMoves.length === 1 ? selMoves[0].take : [];
      const cards = v.table.map((c) => cardHTML(c, { extra: `${mv?.take.includes(c) ? 'sc-presa presa' : ''} ${hint.includes(c) ? 'sc-scelta bersaglio' : ''} ${!mv && v.last?.card === c ? 'sc-ultima ultima' : ''}` })).join('');
      // M9: «Scopa!» o «Settebello» sul tavolo, solo nel fotogramma della presa
      const ev = !mv ? '' : mv.sweep ? evento('Scopa!', `sc-${v.deal}-${mv.n}`) : [mv.card, ...mv.take].includes('D7') ? evento('Settebello', `sc-${v.deal}-${mv.n}`) : '';
      const move = mv ? `<div class="sc-mossa ${mv.sweep ? 'sc-scopa' : ''}"><span class="sc-chi chi">${pedina(st, mv.seat)}</span>${cardHTML(mv.card, { extra: 'sc-giocata' })}</div>` : '';
      const stock = `<span class="sc-mazzo">${v.stockCount > 0 ? conta('mazzo', v.stockCount, `${count(v.stockCount, 'carta', 'carte')} nel mazzo`, { piccola: true }) : 'Ultima mano'}</span>`;
      // sc-kN: quante carte ci sono in tavola (15 = 15 o più): lo stile ne ricava file e misura, perché si vedano tutte
      // intere; la presa in mostra e il mazzo stanno nel piede (sul telefono una riga sotto la tavola, sulla TV la
      // presa va a sinistra della tavola e il mazzo sotto)
      gioco = ` sc-gioco sc-k${Math.min(v.table.length, 15)}${mv ? ' sc-con-mossa' : ''}`;
      centre = `${ev}<div class="sc-tavola" aria-label="Carte in tavola">${cards || '<span class="sc-vuota">Tavola vuota</span>'}</div><div class="sc-piede">${move}${stock}</div>`;
    }
    return `<div class="sc n${n}">${seats}<div class="sc-centro${gioco}">${centre}</div></div>`;
  },

  hand(st, sel){
    const v = st.view;
    if (v.phase === 'smazzata') return fineMano(st);
    const hand = v.hand || [];
    const cards = hand.map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, sel, movesOf(st, c)) })).join('');
    const turno = turnoCarta(st);
    const moves = turno && sel && hand.includes(sel) ? movesOf(st, sel) : null;
    let frase, choice = '';
    const mv = v.showMove;
    if (!turno) frase = mv ? (mv.sweep ? `Scopa di ${esc(nameOf(st, mv.seat))}!` : `Prende ${esc(nameOf(st, mv.seat))}`) : v.turn != null ? tocca(st, v.turn) : 'Un attimo…';
    else if (!moves) frase = tuoTurno();
    else if (!moves.length) frase = perche(st);
    else if (moves.length === 1 && !moves[0].take.length){
      frase = 'Non prende niente';
      choice = `<div class="sc-prendi"><button class="sc-presa-btn sc-lascia" type="button" data-play="${sel}#0">Lasciala</button></div>`;
    } else if (moves.length === 1){
      frase = 'Tocca di nuovo';
      choice = `<div class="sc-prendi"><button class="sc-presa-btn" type="button" data-play="${sel}#0" aria-label="Prendi ${moves[0].take.map(cardName).join(', ')}"><span class="sc-presa-testo">Prendi</span>${faces(moves[0].take)}</button></div>`;
    } else {
      frase = 'Scegli la presa';
      choice = `<div class="sc-prendi" role="group" aria-label="Prese possibili">${moves.map((m, i) => `<button class="sc-presa-btn" type="button" data-play="${sel}#${i}" aria-label="Prendi ${m.take.map(cardName).join(', ')}"><span class="sc-presa-testo">Prendi</span>${faces(m.take)}</button>`).join('')}</div>`;
    }
    return `${momento(frase, { turno })}${choice}<div class="mano n${hand.length}">${cards}</div>`;
  },

  /**
   * Tocco su una carta della mano (key = carta) o su una presa proposta (key = carta#indice), §6.3: con una sola
   * mossa possibile «Un tocco» gioca subito («Due tocchi»: il primo alza, il secondo gioca); con più prese la carta si
   * alza e si gioca toccando una delle prese proposte. Restituisce { sel } oppure { action, sel }.
   */
  tap(st, key, sel){
    const [card, idx] = String(key).split('#');
    const moves = movesOf(st, card);
    if (idx != null){
      const action = sel === card ? moves[Number(idx)] : null;
      return action ? { action, sel: null } : { sel: moves.length ? card : null };
    }
    return toccoCarta(st, card, sel, { mosse: moves });
  },

  /** Pulsanti che non sono carte: «avanti» dà le carte della smazzata successiva. */
  act(st, name){
    if (name === 'avanti' && (st.legal || []).some((a) => a.type === 'avanti')) return { type: 'avanti' };
    return null;
  },

  result(st){
    const r = st.status.result, v = st.view, n = v.seats;
    const groups = r.points.map((p, team) => ({ p, team, name: teamName(st, team) }));
    groups.sort((a, b) => b.p - a.p);
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const title = mine == null ? `Vince ${esc(groups[0].name)}` : (r.winners[0] === mine ? (n === 4 ? 'Avete vinto' : 'Hai vinto') : (n === 4 ? 'Avete perso' : 'Hai perso'));
    return `<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.team), mio: g.team === mine })}><span>${esc(g.name)}</span><b>${g.p}</b></li>`).join('')}</ol>
      ${summaryHTML(st, { title: false })}`;
  },
};
