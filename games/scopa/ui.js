// Scopa · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono), con il riepilogo a fine smazzata.
// hand(): le carte del giocatore e, quando serve, i gruppi fra cui scegliere la presa; solo sul telefono.
// Mosse dal telefono (10 §4): data-play="<carta>" alza o gioca una carta. Gesti (apps/hub/src/arrivi.js, prese): la
// carta si porta sulla carta in tavola da prendere (data-drop="t:<carta>"); se quella carta sta in più prese, sopra la
// mano compaiono i gruppi possibili (data-drop="g:<i>") e se ne tocca uno; la carta che non prende niente va sul
// tavolo (data-drop="tavolo", la radice del tavolo; anche il lancio verso l'alto). Con la carta alzata gli stessi
// punti d'arrivo accesi si toccano. sel: la carta alzata, oppure { carta, su } mentre si sceglie il gruppo.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, momento, tocca, tuoTurno, perche, fineMano, daLeCarte, aNome, scena, conti, rigaFine, conta, pedina, dettagli, prende, unAttimo, targhetta, valoreFine, squadra, chiFa, chi as chiDi, parolaPrese, chiRiga, vinceChi, smazzataN, siVinceA, segniPosto, conSegno, voceChi } from '../../apps/hub/src/frasi.js';
import { DROP_TAVOLO, inTavola, inGruppo, cartaScelta, bersagliPresa, lasciaPresa, gruppiPresa, tieniPresa, alzataPresa, facceGruppo } from '../../apps/hub/src/arrivi.js';
import { cardName, IT_SUITS } from '../../packages/engine/src/cards.js';
import { preseHTML, PULSANTE_PRESE } from '../../apps/hub/src/prese.js';
import { soloVoce } from '../../apps/hub/src/dati.js';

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
// le facce nei gruppi non sono «le» carte: data-faccia, non data-card (arrivi.js, facceGruppo)
const faces = (cards) => facceGruppo(cards.map((c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' })).join(''));

/** I conti di una coppia o di un giocatore come pillole icona + numero + parola (09 §2.3, 14 §1): ai posti sempre
 *  tutti e tre, anche a 0, così ogni posto ha gli stessi dati nello stesso ordine; nella barra del telefono solo quelli
 *  più grandi di 0 (R12, zeri: false). Le carte prese sono «carte prese» anche nella barra (revisione del 06/12). */
function pillole(v, team, { zeri = true, ...opts } = {}){
  const prese = v.wonCounts[team], scope = v.sweeps[team], punti = v.scores[team];
  const c = (n) => zeri || n;
  return [c(scope) && conta('scopa', scope, count(scope, 'scopa', 'scope'), opts),
    c(prese) && conta('prese', prese, `${prese} ${parolaPrese(prese)}`, { ...opts, parola: parolaPrese(prese) }),
    c(punti) && conta('punti', punti, count(punti, 'punto', 'punti'), { ...opts, classe: 'sc-punti' })];
}

/** Chi ha appena preso: la pedina e la frase («Prende Anna», «Scopa di Anna!»; a chi ha preso «Prendi», «Scopa!»). */
const presa = (st, mv) => (mv.sweep ? chiFa(chiDi(st, mv.seat), { testo: st.me?.seat === mv.seat ? 'Scopa!' : `Scopa di ${esc(nameOf(st, mv.seat))}!`, anello: 'prende' }) : prende(st, mv.seat));

/** Le scene di una presa (13 §5): «Scopa!» (livello 3, con la carta che l'ha fatta) e «Settebello» (livello 2). Chi
 *  l'ha fatta sotto il titolo, se non sei tu. base: la parte della chiave che dice la smazzata. → html dei segni */
export function scenePresa(st, mv, base){
  if (!mv) return '';
  const chi = st.me?.seat === mv.seat ? '' : nameOf(st, mv.seat);
  const sette = [mv.card, ...mv.take].includes('D7') && mv.take.length > 0;
  return (mv.sweep ? scena({ livello: 3, titolo: 'Scopa!', sotto: chi, carte: [mv.card], chiave: `${base}-${mv.n}-scopa` }) : '')
    + (sette ? scena({ livello: 2, titolo: 'Settebello', sotto: chi, carte: ['D7'], chiave: `${base}-${mv.n}-sette` }) : '');
}

/**
 * La disposizione della tavola (studio della Scopa del 07/12: dopo una presa la tavola non si ridispone). prima: i posti
 * di prima (carte e buchi, null), oppure la tavola di prima; tavola: le carte di adesso. Le carte rimaste restano al loro
 * posto, al posto di ogni carta presa resta un buco; una carta nuova va nel primo buco, altrimenti in fondo. Quando la
 * tavola si vuota (una scopa, la fine della smazzata) si ricomincia. → [carta | null]
 */
export function disponi(prima, tavola){
  if (!tavola.length) return [];
  if (!prima?.length) return tavola.slice();
  const resta = new Set(tavola);
  const posti = prima.map((c) => (c && resta.has(c) ? c : null));
  const dentro = new Set(posti.filter(Boolean));
  for (const c of tavola){
    if (dentro.has(c)) continue;
    const i = posti.indexOf(null);
    if (i >= 0) posti[i] = c; else posti.push(c);
  }
  return posti;
}

/** I posti da disegnare: view.posti (ui.frames) se ha proprio le carte della tavola, altrimenti la tavola com'è. */
function postiDi(v){
  const p = v.posti;
  if (!Array.isArray(p)) return v.table;
  const carte = p.filter(Boolean);
  return carte.length === v.table.length && carte.every((c) => v.table.includes(c)) ? p : v.table;
}

/** I posti di ogni parte (in quattro le coppie): [[0], [1]] oppure [[0, 2], [1, 3]]. */
const partiDi = (v) => v.scores.map((_, t) => Array.from({ length: v.seats }, (_, i) => i).filter((i) => v.teams[i] === t));

/** La primiera di una parte con le sue carte (backlog #7: il numero da solo non si controlla): le facce piccole, una
 *  per seme, e per il lettore di schermo «Primiera di Anna: sette di denari, …». best: la carta migliore per seme. */
export function primieraCarte(nome, best){
  const carte = IT_SUITS.map((s) => best?.[s]).filter(Boolean);
  if (!carte.length) return '';
  return `<span class="primiera-carte" aria-hidden="true">${faces(carte)}</span>${soloVoce(`Primiera di ${nome}: ${carte.map(cardName).join(', ')}`)}`;
}

/**
 * Riepilogo dei punti di una smazzata: la tabella «Punti», aperta anche sul telefono (backlog #7: il conto si controlla
 * senza cercarlo; i punti della smazzata stanno nella sua riga, una volta sola). Sulla TV, a fine smazzata e a fine
 * partita (l'ultima smazzata, sotto la fascia della fine: tv.js), accanto alla tabella le prese di ognuno (prese.js).
 * title: false nella fine del telefono, dove la tabella è «Ultima smazzata», chiusa.
 */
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
    row('Primiera', (t) => cell(t, `${s.primiera[t] == null ? 'manca un seme' : s.primiera[t]}${primieraCarte(teamName(st, t), s.primieraCards?.[t])}`, s.winners.primiera === t)),
    // re bello e napola, se scelti prima del via (le stesse righe dello Scopone)
    v.rules?.reBello && row('Re bello', (t) => cell(t, s.reBello === t ? 'sì' : '—', s.reBello === t)),
    v.rules?.napola && row('Napola', (t) => `<td class="${s.napola?.[t] ? 'sc-vince' : ''}">${s.napola?.[t] ? `fino al ${s.napola[t]} <span class="sc-punto">+${s.napola[t]}</span>` : '—'}</td>`),
    row('Scope', (t) => `<td class="${s.sweeps[t] ? 'sc-vince' : ''}">${s.sweeps[t]}${s.sweeps[t] ? ` <span class="sc-punto">+${s.sweeps[t]}</span>` : ''}</td>`),
    `<tr class="sc-somma"><th scope="row">Punti della smazzata</th>${cols.map((t) => `<td>${s.points[t]}</td>`).join('')}</tr>`,
    // alla fine della partita il totale sta già nelle righe della classifica (sulla TV nella fascia della fine, sopra la
    // tabella): qui non si ripete (ogni dato una volta)
    v.phase !== 'over' && `<tr class="sc-partita"><th scope="row">Partita (si vince a ${v.target})</th>${cols.map((t) => `<td>${v.scores[t]}</td>`).join('')}</tr>`,
  ].filter(Boolean).join('');
  const rest = s.rest ? `<p class="sc-nota">${s.rest.cards.length === 1 ? 'L’ultima carta in tavola va' : `Le ultime ${s.rest.cards.length} carte in tavola vanno`} ${esc(aNome(nameOf(st, s.rest.seat)))}, che ha preso per ultimo.</p>` : '';
  const pari = v.phase === 'smazzata' && Math.max(...v.scores) >= v.target ? '<p class="sc-nota">Punteggio pari: si gioca un’altra smazzata.</p>' : '';
  const tabella = `<table class="sc-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col">${esc(teamName(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>${rest}${pari}`;
  const prese = title && !st.me && v.phase !== 'play' ? preseHTML(st, partiDi(v), { tv: true, coppie: v.seats === 4 }) : '';
  return `<div class="sc-riepilogo${prese ? ' con-prese' : ''}">${title ? `<h3 class="sc-titolo">Smazzata ${s.deal}</h3>` : ''}${dettagli(title ? 'Punti' : 'Ultima smazzata', tabella, { aperta: title })}${prese}</div>`;
}

export default {
  /** Il momento della TV (tv.js): la presa appena fatta, di chi è il turno, la fine della smazzata. */
  moment(st){
    const v = st.view, mv = v.showMove;
    if (mv) return presa(st, mv);
    if (v.phase === 'smazzata') return daLeCarte(st);
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** Fotogrammi tra uno stato e il successivo: dopo una presa si vede per un attimo che cosa è stato preso. Se dopo la
   *  mossa si sono date le carte nuove, nel fotogramma si vedono ancora le mani di prima: le carte nuove arrivano
   *  dopo la presa, non durante (13 §4: un movimento alla volta). */
  frames(prev, next){
    const last = next.view?.last, before = prev?.view;
    // la disposizione della tavola passa da uno stato all'altro (disponi): nella stessa smazzata le carte restano ferme
    const prima = before && before.deal === next.view?.deal && Array.isArray(before.table) ? postiDi(before) : null;
    if (next.view?.table) next = { ...next, view: { ...next.view, posti: disponi(prima, next.view.table) } };
    const fresh = last && before?.last?.n !== last.n && before?.deal === next.view.deal;
    if (!fresh || !last.take.length || !last.take.every((c) => (before.table || []).includes(c))) return [{ state: next, ms: 0 }];
    const view = { ...next.view, phase: 'play', summary: null, table: before.table, posti: prima, turn: null, showMove: last };
    if (next.view.stockCount !== before.stockCount){
      view.stockCount = before.stockCount;
      view.handCounts = before.handCounts.map((c, i) => Math.max(0, i === last.seat ? c - 1 : c));
      if (before.hand) view.hand = before.hand.filter((c) => c !== last.card);
    }
    const shown = { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view };
    return [{ state: shown, ms: last.sweep ? 2200 : 1500 }, { state: next, ms: 0 }];
  },

  /** I tuoi conti nella barra (09 §4): scope, carte prese e punti tuoi o della tua coppia, quando ci sono (R12). */
  conti(st){
    return pillole(st.view, st.view.teams[st.me.seat], { zeri: false }).filter(Boolean).join('');
  },

  /** A che punto è la partita, sulla TV (tv.js): la smazzata e il traguardo. */
  avanza(st){
    return [smazzataN(st.view.deal), siVinceA(st.view.target)];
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
      const label = n === 4 ? squadra(team) : '';
      return `<div class="sc-posto p-${where}${turn ? ' turno' : ''}${takes ? ' prende' : ''}">
        <span class="sc-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="sc-nome chi-nome">${label}${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>
        <span class="sc-dorsi">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>
        ${conti(pillole(v, team, { piccola: true }), 'sc-prese')}
      </div>`;
    }).join('');

    let centre, gioco = '';
    if (v.summary && v.phase !== 'play') centre = summaryHTML(st);
    else {
      const selMoves = sel ? movesOf(st, cartaScelta(sel)) : [];
      const hint = selMoves.length === 1 ? selMoves[0].take : [];
      // i buchi (disponi) tengono il posto delle carte prese: le altre non si spostano e non cambiano misura
      const posti = postiDi(v);
      // (il buco è un dorso nascosto del mazzo scelto: stessa misura delle carte, qualunque mazzo)
      const cards = posti.map((c) => (c == null ? backHTML({ extra: 'sc-buco' })
        : cardHTML(c, { extra: `${mv?.take.includes(c) ? 'sc-presa presa' : ''} ${hint.includes(c) ? 'sc-scelta bersaglio' : ''} ${!mv && v.last?.card === c ? 'sc-ultima ultima' : ''}`, attrs: `data-drop="${inTavola(c)}"` }))).join('');
      // scene (13 §5), solo nel fotogramma della presa: la scopa è di livello 3, il settebello di livello 2, vicino a chi
      // l'ha preso; se nella stessa mossa ci sono tutti e due si vede la scopa
      const ev = scenePresa(st, mv, `sc-${v.deal}`);
      const move = mv ? `<div class="sc-mossa ${mv.sweep ? 'sc-scopa' : ''}"><span class="sc-chi chi">${pedina(st, mv.seat)}</span>${cardHTML(mv.card, { extra: 'sc-giocata' })}${ev}</div>` : '';
      const stock = `<span class="sc-mazzo">${v.stockCount > 0 ? conta('mazzo', v.stockCount, `${count(v.stockCount, 'carta', 'carte')} nel mazzo`, { piccola: true }) : targhetta('Ultima mano', { tono: 'attenzione' })}</span>`;
      // sc-kN: quante carte ci sono in tavola (15 = 15 o più): lo stile ne ricava file e misura, perché si vedano tutte
      // intere; la presa in mostra e il mazzo stanno nel piede (sul telefono una riga sotto la tavola, sulla TV la
      // presa va a sinistra della tavola e il mazzo sotto)
      gioco = ` sc-gioco sc-k${Math.min(posti.length, 15)}${mv ? ' sc-con-mossa' : ''}`;
      centre = `<div class="sc-tavola" role="group" aria-label="Carte in tavola">${v.table.length ? cards : '<span class="sc-vuota">Tavola vuota</span>'}</div><div class="sc-piede">${move}${stock}</div>`;
    }
    // sc-fine: a fine smazzata il riepilogo (la tabella aperta, sulla TV anche le prese) prende tutta la larghezza e i
    // posti di lato si tolgono, come nel Tressette (.ts-fine)
    const fine = v.summary && v.phase !== 'play' ? ' sc-fine' : '';
    return `<div class="sc n${n}${fine}" ${DROP_TAVOLO}>${seats}<div class="sc-centro${gioco}">${centre}</div></div>`;
  },

  hand(st, sel){
    const v = st.view;
    if (v.phase === 'smazzata') return fineMano(st, { altri: [v.conto && PULSANTE_PRESE] });
    const hand = v.hand || [];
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
      choice = `<div class="sc-gruppi" role="group" aria-label="Prese possibili">${gruppi.map(([m, i]) => `<button class="sc-gruppo" type="button" data-drop="${inGruppo(i)}" aria-label="Prendi ${m.take.map(cardName).join(', ')}">${faces(m.take)}</button>`).join('')}</div>`;
    } else if (moves.length === 1) frase = moves[0].take.length ? 'Tocca ancora per giocarla' : 'Non prende niente';
    else frase = 'Scegli la presa';
    // la mano vuota (prima che si ridiano le carte) tiene la sua altezza: il tavolo sopra non si sposta (studio del 07/12)
    return `${momento(frase, { turno })}${choice}<div class="mano n${hand.length}${hand.length ? '' : ' sc-mano-vuota'}">${cards}</div>`;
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

  /** Il foglio «Le prese» del telefono (prese.js): a fine smazzata le carte prese da ognuno, per seme. */
  prese(st){
    return preseHTML(st, partiDi(st.view), { tv: false, coppie: st.view.seats === 4 });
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
    const posti = (team) => Array.from({ length: n }, (_, i) => i).filter((i) => v.teams[i] === team);
    const title = mine == null ? vinceChi(posti(groups[0].team).map((i) => nameOf(st, i))) : (r.winners[0] === mine ? (n === 4 ? 'Avete vinto' : 'Hai vinto') : (n === 4 ? 'Avete perso' : 'Hai perso'));
    // chi (pedina e nome, le coppie con il loro segno e le pedine sovrapposte) e i punti con l'icona e la parola (14 §1).
    // Sulla TV la tabella dell'ultima smazzata e le prese stanno sul tavolo, sotto la fascia della fine (tv.js): qui no
    return `<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.team), mio: g.team === mine })} aria-label="${voceChi(st, posti(g.team))}: ${count(g.p, 'punto', 'punti')}"><span class="fine-chi">${n === 4 ? squadra(g.team) : ''}${chiRiga(st, posti(g.team))}</span>${valoreFine(g.p)}</li>`).join('')}</ol>
      ${st.me ? summaryHTML(st, { title: false }) : ''}`;
  },
};
