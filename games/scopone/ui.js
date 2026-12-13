// Scopone · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono): i quattro posti, le due coppie con punti e scope, la tavola;
//   a fine smazzata il riepilogo dei punti. Le prese restano coperte: non si mostra quante carte ha preso ogni coppia.
// hand(): le carte del giocatore (fino a dieci, in ordine di valore, su due file) e, quando serve, i gruppi fra cui
//   scegliere la presa.
// Mosse dal telefono (10 §4): data-play="<carta>" alza o gioca una carta; data-act="avanti" dà le carte della smazzata
// successiva. Gesti (apps/hub/src/arrivi.js, prese): la carta sulla carta in tavola da prendere (data-drop="t:<carta>");
// se quella carta sta in più prese, sopra la mano i gruppi possibili (data-drop="g:<i>") da toccare; la carta che non
// prende niente sul tavolo (data-drop="tavolo", anche il lancio verso l'alto). Con la carta alzata gli stessi punti
// d'arrivo accesi si toccano. sel: la carta alzata (es. 'D7'), { carta, su } mentre si sceglie il gruppo, oppure null.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, momento, tocca, tuoTurno, perche, fineMano, daLeCarte, aNome, scena, rigaFine, conta, pedina, dettagli, conti, unAttimo, valoreFine, squadra, chiRiga, vinceChi, smazzataN, siVinceA, segniPosto, conSegno, voceChi } from '../../apps/hub/src/frasi.js';
import { scenePresa, primieraCarte, frasePresa, segniSmazzata } from '../scopa/ui.js';
import { PAUSA_PRESA, PAUSA_SCOPA } from '../scopa/rules.js';
import { preseHTML, PULSANTE_PRESE } from '../../apps/hub/src/prese.js';
import { DROP_TAVOLO, inTavola, inGruppo, cartaScelta, bersagliPresa, lasciaPresa, gruppiPresa, tieniPresa, alzataPresa } from '../../apps/hub/src/arrivi.js';
import { cardName, rankOf, suitOf } from '../../packages/engine/src/cards.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';

const PLACES = ['basso', 'destra', 'alto', 'sinistra'];
const placeOf = (seat, viewer) => PLACES[(seat - viewer + 4) % 4];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
const teamName = (st, team) => `${nameOf(st, team)} e ${nameOf(st, team + 2)}`;
const COLORE = ['gialla', 'azzurra'];
const movesOf = (st, card) => (st.legal || []).filter((a) => a.type === 'gioca' && a.card === card);
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
// carte disegnate dentro i gruppi e i riepiloghi: non sono «la» carta, quindi niente data-card (l'app fa scorrere le
// carte con lo stesso data-card da un aggiornamento all'altro: una copia la confonderebbe)
const face = (c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=');
const faces = (cards) => cards.map(face).join('');
const SUIT_ORDER = { D: 0, C: 1, S: 2, B: 3 };
const sorted = (cards) => cards.slice().sort((a, b) => rankOf(a) - rankOf(b) || SUIT_ORDER[suitOf(a)] - SUIT_ORDER[suitOf(b)]);

/** Chi ha appena preso e che cosa, come nella Scopa: la pedina e la frase («Anna prende 3 + 4 con il 7», «Scopa di
 *  Anna!»; a chi ha preso «Prendi 3 + 4», «Scopa!»). */
const presa = frasePresa;
/** I conti di una coppia come pillole icona + numero + parola (09 §2.3, 14 §1): scope e punti. Negli angoli del tavolo
 *  sempre, anche a 0, così le due coppie hanno la stessa forma; nella barra del telefono solo se più di 0 (R12). */
const pillole = (v, t, { zeri = true, ...opts } = {}) => [(zeri || v.sweeps[t]) && conta('scopa', v.sweeps[t], count(v.sweeps[t], 'scopa', 'scope'), opts),
  (zeri || v.scores[t]) && conta('punti', v.scores[t], count(v.scores[t], 'punto', 'punti'), opts)];

const PARTI = [[0, 2], [1, 3]];

/**
 * Riepilogo dei punti di una smazzata: la tabella «Punti», aperta anche sul telefono (backlog #7: i punti delle coppie
 * stanno nella sua riga, una volta sola); la primiera con le sue carte. Sulla TV, a fine smazzata e a fine partita
 * (l'ultima smazzata, sotto la fascia della fine: tv.js), accanto alla tabella le prese delle coppie (prese.js).
 * title: false nella fine del telefono, dove la tabella è «Ultima smazzata», chiusa.
 */
function summaryHTML(st, { title = true } = {}){
  const v = st.view, s = v.summary, rules = v.rules || {};
  if (!s) return '';
  const cols = [0, 1];
  // la napola (13 §5, livello 2) si annuncia nel riepilogo della smazzata, nella sua riga, accanto alla coppia che l'ha
  // fatta; nell'ultima smazzata (fase 'over') la dice già il pannello della fine: nessuna scena sopra
  const napola = (t) => (title && v.phase !== 'over' && rules.napola && s.napola?.[t] > 0 ? scena({ livello: 2, titolo: 'Napola', sotto: teamName(st, t), carte: ['D1', 'D2', 'D3'], chiave: `sn-${s.deal}-napola-${t}` }) : '');
  const cell = (text, wins, plus = 1) => `<td class="${wins ? 'sn-vince' : ''}">${text}${wins ? ` <span class="sn-punto">+${plus}</span>` : ''}</td>`;
  const row = (label, fn) => `<tr><th scope="row">${label}</th>${cols.map(fn).join('')}</tr>`;
  const rows = [
    row('Carte', (t) => cell(s.cards[t], s.winners.cards === t)),
    row('Denari', (t) => cell(s.coins[t], s.winners.coins === t)),
    row('Settebello', (t) => cell(s.settebello === t ? 'sì' : '—', s.settebello === t)),
    row('Primiera', (t) => cell(`${s.primiera[t] == null ? 'manca un seme' : s.primiera[t]}${primieraCarte(teamName(st, t), s.primieraCards?.[t])}`, s.winners.primiera === t)),
    rules.reBello ? row('Re bello', (t) => cell(s.reBello === t ? 'sì' : '—', s.reBello === t)) : '',
    rules.napola ? row('Napola', (t) => cell(`${s.napola[t] ? `fino al ${s.napola[t]}` : '—'}${napola(t)}`, s.napola[t] > 0, s.napola[t])) : '',
    row('Scope', (t) => cell(s.sweeps[t], s.sweeps[t] > 0, s.sweeps[t])),
    `<tr class="sn-somma"><th scope="row">Punti della smazzata</th>${cols.map((t) => `<td>${s.points[t]}</td>`).join('')}</tr>`,
    // alla fine della partita il totale sta già nelle righe della classifica (sulla TV nella fascia della fine, sopra la
    // tabella): qui non si ripete (ogni dato una volta)
    v.phase !== 'over' ? `<tr class="sn-partita"><th scope="row">Partita (si vince a ${v.target})</th>${cols.map((t) => `<td>${v.scores[t]}</td>`).join('')}</tr>` : '',
  ].join('');
  const rest = s.rest ? `<p class="sn-nota">${s.rest.cards.length === 1 ? 'L’ultima carta in tavola va' : `Le ultime ${s.rest.cards.length} carte in tavola vanno`} ${esc(aNome(nameOf(st, s.rest.seat)))}, che ha preso per ultimo.</p>` : '';
  const nap = s.napoleone != null ? `<p class="sn-nota sn-forte">Napoleone: ${esc(teamName(st, s.napoleone))} hanno preso tutti i denari e vincono la partita.</p>` : '';
  const pari = v.phase === 'smazzata' && Math.max(...v.scores) >= v.target ? '<p class="sn-nota">Punteggio pari: si gioca un’altra smazzata.</p>' : '';
  const tabella = `<table class="sn-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col">${squadra(t)}${esc(teamName(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${rest}${pari}`;
  const prese = title && !st.me && v.phase !== 'play' ? preseHTML(st, PARTI, { tv: true, coppie: true }) : '';
  return `<div class="sn-riepilogo${prese ? ' con-prese' : ''}">${title ? `<h3 class="sn-titolo">Smazzata ${s.deal}</h3>` : ''}${nap}${dettagli(title ? 'Punti' : 'Ultima smazzata', tabella, { aperta: title })}${prese}</div>`;
}

export default {
  /** Il momento della TV (tv.js): la presa appena fatta, di chi è il turno, la fine della smazzata. */
  moment(st){
    const v = st.view, mv = v.showMove;
    if (mv) return presa(st, mv);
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
    return [{ state: shown, ms: last.sweep ? PAUSA_SCOPA : PAUSA_PRESA }, { state: next, ms: 0 }];
  },

  /** I conti della tua coppia nella barra (09 §4): scope e punti, quando ci sono (R12). */
  conti(st){
    return pillole(st.view, st.view.teams[st.me.seat], { zeri: false }).filter(Boolean).join('');
  },

  /** A che punto è la partita, sulla TV (tv.js): la smazzata e il traguardo. */
  avanza(st){
    return [smazzataN(st.view.deal), siVinceA(st.view.target)];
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
      return `<div class="t-posto sn-posto p-${placeOf(seat, viewer)}${turn ? ' turno' : ''}${takes ? ' prende' : ''}" data-k="sn-posto-${seat}">
        <span class="sn-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="sn-nome chi-nome">${squadra(team)}${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>${backs}</div>`;
    }).join('');
    // le due coppie negli angoli, sempre, con scope e punti anche a 0 (46); sullo schermo comune accanto al segno i nomi
    // della coppia («● Anna e Carla»): da lontano non si deve risalire ai posti per sapere chi è la gialla
    const chi = (t) => (st.me ? squadra(t) : `<span class="sn-coppia-chi">${squadra(t)}<span class="sn-coppia-nomi"><span>${esc(nameOf(st, t))}</span> <span>e ${esc(nameOf(st, t + 2))}</span></span></span>`);
    const teams = [0, 1].map((t) => `<div class="sn-coppia c-${t}${myTeam === t ? ' mia' : ''}" data-k="sn-coppia-${t}" role="group" aria-label="Coppia ${COLORE[t]}">
      ${chi(t)}${conti(pillole(v, t, { piccola: true }), 'sn-coppia-conti')}</div>`).join('');
    const extra = [v.rules?.reBello && 're bello', v.rules?.napola && 'napola', v.rules?.napoleone && 'napoleone', v.rules?.primiera === 'scalate' && 'figure 10, 9, 8 nella primiera'].filter(Boolean);
    // smazzata e traguardo stanno nella striscia della TV (avanza); qui solo le regole scelte, che sono una condizione
    const info = extra.length ? `<div class="sn-info" data-k="sn-info"><span>Con ${extra.join(', ')}</span></div>` : '';

    let centre, gioco = '';
    if (v.summary && v.phase !== 'play') centre = summaryHTML(st);
    else {
      const selMoves = sel ? movesOf(st, cartaScelta(sel)) : [];
      const hint = selMoves.length === 1 ? selMoves[0].take : [];
      const cards = v.table.map((c) => cardHTML(c, { extra: `${mv?.take.includes(c) ? 'sn-presa presa' : ''} ${hint.includes(c) ? 'sn-scelta bersaglio' : ''} ${!mv && v.last?.card === c ? 'sn-ultima ultima' : ''}`, attrs: `data-drop="${inTavola(c)}"` })).join('');
      // scene (13 §5), solo nel fotogramma della presa: scopa (livello 3) e settebello (livello 2), come nella Scopa
      const ev = scenePresa(st, mv, `sn-${v.deal}`);
      const move = mv ? `<div class="sn-mossa ${mv.sweep ? 'sn-scopa' : ''}"><span class="sn-chi chi">${pedina(st, mv.seat)}</span>${cardHTML(mv.card, { extra: 'sn-giocata' })}${ev}</div>` : '';
      // sn-kN: quante carte ci sono in tavola (15 = 15 o più): lo stile ne ricava file e misura, perché si vedano tutte
      // intere; la presa in mostra sta sotto la tavola sul telefono, a sinistra sulla TV
      gioco = ` sn-gioco sn-k${Math.min(v.table.length, 15)}${mv ? ' sn-con-mossa' : ''}`;
      // al centro, una volta (13 §5, livello 2): l'inizio della smazzata («Smazzata 2», «Comincia Bruno») e l'ultimo giro,
      // quando a ognuno resta una carta sola (dopo il fotogramma della presa, non durante)
      const ultimo = !mv && v.handCounts.every((c) => c === 1) ? scena({ livello: 2, titolo: 'Ultimo giro', chiave: `sn-${v.deal}-ultimo-giro` }) : '';
      const segni = `${segniSmazzata(st, { id: 'scopone', base: `sn-${v.deal}`, nuove: false })}${ultimo}`;
      centre = `<div class="sn-tavola" role="group" aria-label="Carte in tavola">${cards || '<span class="sn-vuota">Tavola vuota</span>'}</div>${move}${segni}`;
    }
    // sn-mano-lunga: sul telefono la mano va su due file (più di 5 carte) e al tavolo resta meno altezza
    // sn-fine: a fine smazzata il riepilogo (la tabella aperta, sulla TV anche le prese) prende tutta la larghezza e i
    // posti di lato si tolgono, come nel Tressette (.ts-fine)
    const fine = v.summary && v.phase !== 'play' ? ' sn-fine' : '';
    return `<div class="sn${(v.hand || []).length > 5 ? ' sn-mano-lunga' : ''}${fine}${st.me?.seat != null ? ' t-fila' : ''}" ${DROP_TAVOLO}>${teams}${seats}<div class="t-centro sn-centro${gioco}">${centre}</div>${info}</div>`;
  },

  hand(st, sel){
    const v = st.view;
    if (v.phase === 'smazzata') return fineMano(st, { altri: [v.conto && PULSANTE_PRESE] });
    const hand = sorted(v.hand || []);
    const carta = cartaScelta(sel);
    const cards = hand.map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, carta, movesOf(st, c)) })).join('');
    const turno = turnoCarta(st);
    const moves = turno && carta && hand.includes(carta) ? movesOf(st, carta) : null;
    // con la carta alzata le prese sono i punti d'arrivo accesi in tavola (gesti.js); se la carta in tavola scelta sta
    // in più prese, sopra la mano compaiono i gruppi possibili, con le sole facce (10 §4: niente «Prendi», «Lasciala»)
    const gruppi = moves ? gruppiPresa(moves, sel) : [];
    let frase, choice = '';
    const mv = v.showMove;
    if (!turno) frase = mv ? presa(st, mv) : v.turn != null ? tocca(st, v.turn) : unAttimo();
    else if (!moves) frase = tuoTurno();
    else if (!moves.length) frase = perche(st);
    else if (gruppi.length > 1){
      frase = 'Scegli la presa';
      choice = `<div class="sn-gruppi" role="group" aria-label="Prese possibili">${gruppi.map(([m, i]) => `<button class="sn-gruppo" type="button" data-drop="${inGruppo(i)}" aria-label="Prendi ${m.take.map(cardName).join(', ')}">${faces(m.take)}</button>`).join('')}</div>`;
    } else if (moves.length === 1) frase = moves[0].take.length ? 'Tocca di nuovo' : 'Non prendi niente';
    else frase = 'Scegli la presa';
    return `${momento(frase, { turno })}${choice}<div class="mano sn-mano n${hand.length}">${cards}</div>`;
  },

  /**
   * Tocco su una carta della mano, §6.3: con una sola mossa possibile «Un tocco» gioca subito («Due tocchi»: il primo
   * alza, il secondo gioca); con più prese la carta si alza e si gioca toccando la carta da prendere accesa in tavola
   * (lascia). Restituisce { sel } oppure { action, sel }.
   */
  tap(st, card, sel){
    return toccoCarta(st, card, cartaScelta(sel), { mosse: movesOf(st, card) });
  },

  /** Gesti (10 §3-§4): le carte da prendere, il tavolo se la carta non prende niente, i gruppi mentre si sceglie. */
  bersagli(st, carte){
    return carte.length === 1 ? bersagliPresa(movesOf(st, carte[0])) : [];
  },

  /** Lasciata (o toccato il punto d'arrivo): la presa che contiene la carta in tavola, oppure la scelta del gruppo. */
  lascia(st, carte, chiave){
    return carte.length === 1 ? lasciaPresa(movesOf(st, carte[0]), carte[0], chiave) : null;
  },

  /** Le carte alzate (gesti.js): la carta, anche mentre si sceglie il gruppo ({ carta, su }). */
  alzate: alzataPresa,

  /** La scelta che resta dopo un aggiornamento del tavolo (main.js). */
  keep(st, sel){
    return tieniPresa(movesOf(st, cartaScelta(sel)), sel);
  },

  /** Il foglio «Le prese» del telefono (prese.js): a fine smazzata le carte prese da ogni coppia, per seme. */
  prese(st){
    return preseHTML(st, PARTI, { tv: false, coppie: true });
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
    const title = mine == null ? vinceChi([groups[0].team, groups[0].team + 2].map((s) => nameOf(st, s))) : (r.winners[0] === mine ? 'Avete vinto' : 'Avete perso');
    // sulla TV la tabella dell'ultima smazzata (con il napoleone) e le prese stanno sul tavolo, sotto la fascia della
    // fine (tv.js): qui non si ripetono
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2>${r.napoleone && st.me ? '<p class="sn-nota sn-forte">Napoleone: tutti i denari in una smazzata.</p>' : ''}
      <ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.team), mio: g.team === mine })} aria-label="${voceChi(st, [g.team, g.team + 2])}: ${count(g.p, 'punto', 'punti')}"><span class="fine-chi">${squadra(g.team)}${chiRiga(st, [g.team, g.team + 2])}</span>${valoreFine(g.p)}</li>`).join('')}</ol>
      ${st.me ? summaryHTML(st, { title: false }) : ''}`;
  },
};
