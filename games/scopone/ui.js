// Scopone · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): i quattro posti, le due coppie con punti e scope, la tavola;
//   a fine smazzata il riepilogo dei punti. Le prese restano coperte: non si mostra quante carte ha preso ogni coppia.
// hand(): le carte del giocatore (fino a dieci, in ordine di valore, su due file) e la scelta della presa.
// Mosse dal telefono: data-play="<carta>" sceglie o gioca una carta; data-play="<carta>#<i>" gioca la i-esima mossa
// valida di quella carta (scelta tra più prese); data-act="avanti" dà le carte della smazzata successiva.
// sel: la carta scelta sul telefono (stringa, es. 'D7') oppure null.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, momento, tocca, tuoTurno, perche, fineMano, daLeCarte, aNome, evento, rigaFine, conta, pedina, dettagli, conti } from '../../apps/hub/src/frasi.js';
import { cardName, rankOf, suitOf } from '../../packages/engine/src/cards.js';

const PLACES = ['basso', 'destra', 'alto', 'sinistra'];
const placeOf = (seat, viewer) => PLACES[(seat - viewer + 4) % 4];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const teamName = (st, team) => `${nameOf(st, team)} e ${nameOf(st, team + 2)}`;
const COLORE = ['gialla', 'blu'];
const movesOf = (st, card) => (st.legal || []).filter((a) => a.type === 'gioca' && a.card === card);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
// carte disegnate dentro pulsanti e riepiloghi: non sono «la» carta, quindi niente data-card (l'app fa scorrere le
// carte con lo stesso data-card da un aggiornamento all'altro: una copia la confonderebbe)
const face = (c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=');
const faces = (cards) => cards.map(face).join('');
const SUIT_ORDER = { D: 0, C: 1, S: 2, B: 3 };
const sorted = (cards) => cards.slice().sort((a, b) => rankOf(a) - rankOf(b) || SUIT_ORDER[suitOf(a)] - SUIT_ORDER[suitOf(b)]);

/** I conti di una coppia come pillole icona + numero (09 §2.3): scope e punti, solo se più di 0 (R12). */
const pillole = (v, t, opts = {}) => [v.sweeps[t] && conta('scopa', v.sweeps[t], count(v.sweeps[t], 'scopa', 'scope'), opts),
  v.scores[t] && conta('punti', v.scores[t], count(v.scores[t], 'punto', 'punti'), opts)];

/** Riepilogo dei punti di una smazzata: in vista i punti delle coppie, la tabella nei dettagli (aperti sulla TV). */
function summaryHTML(st, { title = true } = {}){
  const v = st.view, s = v.summary, rules = v.rules || {};
  if (!s) return '';
  const cols = [0, 1];
  const cell = (text, wins, plus = 1) => `<td class="${wins ? 'sn-vince' : ''}">${text}${wins ? ` <span class="sn-punto">+${plus}</span>` : ''}</td>`;
  const row = (label, fn) => `<tr><th scope="row">${label}</th>${cols.map(fn).join('')}</tr>`;
  const rows = [
    row('Carte', (t) => cell(s.cards[t], s.winners.cards === t)),
    row('Denari', (t) => cell(s.coins[t], s.winners.coins === t)),
    row('Settebello', (t) => cell(s.settebello === t ? 'sì' : '—', s.settebello === t)),
    row('Primiera', (t) => cell(s.primiera[t] == null ? 'manca un seme' : s.primiera[t], s.winners.primiera === t)),
    rules.reBello ? row('Re bello', (t) => cell(s.reBello === t ? 'sì' : '—', s.reBello === t)) : '',
    rules.napola ? row('Napola', (t) => cell(s.napola[t] ? `fino al ${s.napola[t]}` : '—', s.napola[t] > 0, s.napola[t])) : '',
    row('Scope', (t) => cell(s.sweeps[t], s.sweeps[t] > 0, s.sweeps[t])),
    `<tr class="sn-somma"><th scope="row">Punti della smazzata</th>${cols.map((t) => `<td>${s.points[t]}</td>`).join('')}</tr>`,
    `<tr class="sn-partita"><th scope="row">Partita (si vince a ${v.target})</th>${cols.map((t) => `<td>${v.scores[t]}</td>`).join('')}</tr>`,
  ].join('');
  const rest = s.rest ? `<p class="sn-nota">${s.rest.cards.length === 1 ? 'L’ultima carta' : `Le ultime ${s.rest.cards.length} carte`} in tavola: ${esc(aNome(nameOf(st, s.rest.seat)))}, che ha preso per ultimo.</p>` : '';
  const nap = s.napoleone != null ? `<p class="sn-nota sn-forte">Napoleone: ${esc(teamName(st, s.napoleone))} hanno preso tutti i denari e vincono la partita.</p>` : '';
  const pari = v.phase === 'smazzata' && Math.max(...v.scores) >= v.target ? '<p class="sn-nota">Punteggio pari: si gioca un’altra smazzata.</p>' : '';
  const tabella = `<table class="sn-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col"><i class="sn-pallino sq-${t}"></i>${esc(teamName(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${rest}${pari}`;
  const chi = title ? `<ul class="sn-smazzata">${cols.map((t) => `<li><span><i class="sn-pallino sq-${t}"></i>${esc(teamName(st, t))}</span>${conta('punti', s.points[t], `${count(s.points[t], 'punto', 'punti')} nella smazzata`)}</li>`).join('')}</ul>` : '';
  return `<div class="sn-riepilogo">${title ? `<h3 class="sn-titolo">Smazzata ${s.deal}</h3>` : ''}${nap}${chi}${dettagli(title ? 'Punti' : 'Ultima smazzata', tabella)}</div>`;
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

  /** I conti della tua coppia nella barra (09 §4): scope e punti, quando ci sono (R12). */
  conti(st){
    return pillole(st.view, st.view.teams[st.me.seat]).filter(Boolean).join('');
  },

  /** sel (facoltativo): la carta scelta sul telefono; se ha una sola presa possibile, la presa si evidenzia in tavola.
   *  Gli altri tre come pedine con il nome e i dorsi; le coppie con il loro segno e i conti a pillole. Sul telefono il
   *  tuo posto e la tua coppia non ci sono (le tue carte sotto, i tuoi conti nella barra), né le regole della partita. */
  table(st, sel){
    const v = st.view;
    const viewer = st.me?.seat ?? 0;
    const myTeam = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const mv = v.showMove || null;
    const seats = [0, 1, 2, 3].map((seat) => {
      if (st.me?.seat === seat) return '';
      const team = v.teams[seat];
      const turn = v.turn === seat, takes = mv?.seat === seat;
      const backs = `<span class="sn-dorsi" role="img" aria-label="${count(v.handCounts[seat], 'carta', 'carte')} in mano">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>`;
      return `<div class="sn-posto p-${placeOf(seat, viewer)}${turn ? ' turno' : ''}${takes ? ' prende' : ''}" data-k="sn-posto-${seat}">
        <span class="sn-chi chi">${pedina(st, seat)}<span class="sn-nome chi-nome"><i class="sn-pallino sq-${team}" role="img" aria-label="Coppia ${COLORE[team]}"></i>${esc(nameOf(st, seat))}</span></span>${backs}</div>`;
    }).join('');
    // la coppia negli angoli solo quando ha qualcosa da contare (R12): un riquadro con il solo pallino non dice nulla
    const teams = [0, 1].map((t) => pillole(v, t).some(Boolean) ? `<div class="sn-coppia c-${t}${myTeam === t ? ' mia' : ''}" data-k="sn-coppia-${t}" role="group" aria-label="Coppia ${COLORE[t]}">
      <i class="sn-pallino sq-${t}"></i>${conti(pillole(v, t, { piccola: true }), 'sn-coppia-conti')}</div>` : '').join('');
    const extra = [v.rules?.reBello && 're bello', v.rules?.napola && 'napola', v.rules?.napoleone && 'napoleone'].filter(Boolean);
    const info = `<div class="sn-info" data-k="sn-info"><span>Smazzata ${v.deal}</span><span>Si vince a ${v.target}</span>${extra.length ? `<span>Con ${extra.join(', ')}</span>` : ''}</div>`;

    let centre, gioco = '';
    if (v.summary && v.phase !== 'play') centre = summaryHTML(st);
    else {
      const selMoves = sel ? movesOf(st, sel) : [];
      const hint = selMoves.length === 1 ? selMoves[0].take : [];
      const cards = v.table.map((c) => cardHTML(c, { extra: `${mv?.take.includes(c) ? 'sn-presa presa' : ''} ${hint.includes(c) ? 'sn-scelta bersaglio' : ''} ${!mv && v.last?.card === c ? 'sn-ultima ultima' : ''}` })).join('');
      // M9: «Scopa!» o «Settebello» sul tavolo, solo nel fotogramma della presa
      const ev = !mv ? '' : mv.sweep ? evento('Scopa!', `sn-${v.deal}-${mv.n}`) : [mv.card, ...mv.take].includes('D7') ? evento('Settebello', `sn-${v.deal}-${mv.n}`) : '';
      const move = mv ? `<div class="sn-mossa ${mv.sweep ? 'sn-scopa' : ''}"><span class="sn-chi chi">${pedina(st, mv.seat)}</span>${cardHTML(mv.card, { extra: 'sn-giocata' })}</div>` : '';
      // sn-kN: quante carte ci sono in tavola (15 = 15 o più): lo stile ne ricava file e misura, perché si vedano tutte
      // intere; la presa in mostra sta sotto la tavola sul telefono, a sinistra sulla TV
      gioco = ` sn-gioco sn-k${Math.min(v.table.length, 15)}${mv ? ' sn-con-mossa' : ''}`;
      centre = `${ev}<div class="sn-tavola" aria-label="Carte in tavola">${cards || '<span class="sn-vuota">Tavola vuota</span>'}</div>${move}`;
    }
    // sn-mano-lunga: sul telefono la mano va su due file (più di 5 carte) e al tavolo resta meno altezza
    return `<div class="sn${(v.hand || []).length > 5 ? ' sn-mano-lunga' : ''}">${teams}${seats}<div class="sn-centro${gioco}">${centre}</div>${info}</div>`;
  },

  hand(st, sel){
    const v = st.view;
    if (v.phase === 'smazzata') return fineMano(st);
    const hand = sorted(v.hand || []);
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
      choice = `<div class="sn-prendi"><button class="sn-presa-btn sn-lascia" type="button" data-play="${sel}#0">Lasciala</button></div>`;
    } else if (moves.length === 1){
      frase = 'Tocca di nuovo';
      choice = `<div class="sn-prendi"><button class="sn-presa-btn" type="button" data-play="${sel}#0" aria-label="Prendi ${moves[0].take.map(cardName).join(', ')}"><span class="sn-presa-testo">Prendi</span>${faces(moves[0].take)}</button></div>`;
    } else {
      frase = 'Scegli la presa';
      choice = `<div class="sn-prendi" role="group" aria-label="Prese possibili">${moves.map((m, i) => `<button class="sn-presa-btn" type="button" data-play="${sel}#${i}" aria-label="Prendi ${m.take.map(cardName).join(', ')}"><span class="sn-presa-testo">Prendi</span>${faces(m.take)}</button>`).join('')}</div>`;
    }
    return `${momento(frase, { turno })}${choice}<div class="mano sn-mano n${hand.length}">${cards}</div>`;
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
    const r = st.status.result, v = st.view;
    const groups = [0, 1].map((team) => ({ team, p: r.points[team], name: teamName(st, team) }));
    groups.sort((a, b) => (b.team === r.winners[0]) - (a.team === r.winners[0]));
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const title = mine == null ? `Vincono ${esc(groups[0].name)}` : (r.winners[0] === mine ? 'Avete vinto' : 'Avete perso');
    return `<h2 class="fine-titolo">${title}</h2>${r.napoleone ? '<p class="sn-nota sn-forte">Napoleone: tutti i denari in una smazzata.</p>' : ''}
      <ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.team), mio: g.team === mine })}><span><i class="sn-pallino sq-${g.team}"></i>${esc(g.name)}</span><b>${g.p}</b></li>`).join('')}</ol>
      ${summaryHTML(st, { title: false })}`;
  },
};
