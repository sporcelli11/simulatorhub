// Scopa · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono), con il riepilogo a fine smazzata.
// hand(): le carte del giocatore e, quando serve, i gruppi fra cui scegliere la presa; solo sul telefono.
// Mosse dal telefono (10 §4): data-play="<carta>" alza o gioca una carta. Gesti (apps/hub/src/arrivi.js, prese): la
// carta si porta sulla carta in tavola da prendere (data-drop="t:<carta>"); se quella carta sta in più prese, sopra la
// mano compaiono i gruppi possibili (data-drop="g:<i>") e se ne tocca uno; la carta che non prende niente va sul
// tavolo (data-drop="tavolo", la radice del tavolo; anche il lancio verso l'alto). Con la carta alzata gli stessi
// punti d'arrivo accesi si toccano. sel: la carta alzata, oppure { carta, su } mentre si sceglie il gruppo.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, turnoCarta, momento, tocca, tuoTurno, perche, fineMano, daLeCarte, aNome, scena, conti, rigaFine, conta, pedina, dettagli, prende, unAttimo, targhetta, valoreFine, squadra, chiFa, chi as chiDi, parolaPrese, chiRiga, vinceChi, smazzataN, siVinceA, segniPosto, conSegno, voceChi, comincia as cominciaChi } from '../../apps/hub/src/frasi.js';
import { DROP_TAVOLO, inTavola, inGruppo, cartaScelta, bersagliPresa, lasciaPresa, gruppiPresa, tieniPresa, alzataPresa, facceGruppo } from '../../apps/hub/src/arrivi.js';
import { cardName, IT_SUITS, rankOf } from '../../packages/engine/src/cards.js';
import { PAUSA_PRESA, PAUSA_SCOPA, SETTEBELLO, RE_BELLO } from './rules.js';
import { preseHTML, PULSANTE_PRESE } from '../../apps/hub/src/prese.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';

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
/** Il colore di una persona (14 §2, --giocatore-N): l'ordine d'arrivo al tavolo, come le pedine (pedina di frasi.js). */
const coloreDi = (st, seat) => { const ms = st?.table?.members || [], i = Math.max(0, ms.findIndex((m) => m.seat === seat)); return ms[i]?.colore || (i % 8) + 1; };

/** Il valore di una carta nelle frasi della presa: «3», «asso», «fante», «cavallo», «re». */
const VALORE = { 1: 'asso', 8: 'fante', 9: 'cavallo', 10: 're' };
const valore = (c, valori) => (valori?.[c] != null ? String(valori[c]) : VALORE[rankOf(c)] || String(rankOf(c)));
const conIl = (c, valori) => (valori?.[c] != null ? 'con la matta' : rankOf(c) === 1 ? 'con l’asso' : `con il ${valore(c)}`);
/** La presa in una riga (studio «Dove e contro chi», P1): per te «Prendi 3 + 4» o «Scopa!», per gli altri «Nonna Ada
 *  prende 3 + 4 con il 7» o «Scopa di Nonna Ada!»; una giocata senza presa dice chi gioca. La stessa frase nello
 *  Scopone (frasePresa). */
export const frasePresa = (st, mv) => {
  // mv.valori: le carte che in questa mossa valevano un altro numero (la matta della Cirulla, dichiarata bussando)
  const io = st.me?.seat === mv.seat, nome = esc(nameOf(st, mv.seat)), prese = mv.take.map((c) => valore(c, mv.valori)).join(' + ');
  if (!mv.take.length) return prende(st, mv.seat);
  const testo = mv.sweep ? (io ? 'Scopa!' : `Scopa di ${nome}!`) : io ? `Prendi ${prese}` : `${nome} prende ${prese} ${conIl(mv.card, mv.valori)}`;
  return chiFa(chiDi(st, mv.seat), { testo, anello: 'prende' });
};
const presa = frasePresa;
/** Il colore di chi prende (--giocatore-N, l'ordine d'arrivo come le pedine): le carte prese hanno il suo anello. */
const colorePresa = (st, mv) => (mv ? ` style="--chi-prende: var(--giocatore-${coloreDi(st, mv.seat)})"` : '');

/** Le scene di una presa (13 §5): «Scopa!» (livello 3, con la carta che l'ha fatta), «Settebello» (livello 2) e, se
 *  il re bello vale (view.rules.reBello, scelto prima del via), «Re bello» (livello 2, come il settebello). Chi l'ha
 *  fatta sotto il titolo, se non sei tu. Anche nello Scopone. base: la parte della chiave che dice la smazzata.
 *  → html dei segni */
export function scenePresa(st, mv, base){
  if (!mv) return '';
  const chi = st.me?.seat === mv.seat ? '' : nameOf(st, mv.seat);
  const presa = mv.take.length > 0 ? [mv.card, ...mv.take] : [];
  const re = !!st.view?.rules?.reBello && presa.includes(RE_BELLO);
  return (mv.sweep ? scena({ livello: 3, titolo: 'Scopa!', sotto: chi, figura: 'scopa', carte: [mv.card], chiave: `${base}-${mv.n}-scopa` }) : '')
    + (presa.includes(SETTEBELLO) ? scena({ livello: 2, titolo: 'Settebello', sotto: chi, carte: [SETTEBELLO], chiave: `${base}-${mv.n}-sette` }) : '')
    + (re ? scena({ livello: 2, titolo: 'Re bello', sotto: chi, carte: [RE_BELLO], chiave: `${base}-${mv.n}-rebello` }) : '');
}

/**
 * I segni sul tavolo all'inizio e a metà smazzata (13 §5, livello 2, al centro), una volta ciascuno. id: il gioco (la
 * chiave dell'avvio è «<id>-avvio-<smazzata>»), base: la parte delle altre chiavi che dice la smazzata.
 * - avvio: finché nella smazzata nessuno ha giocato (view.last è null), «Smazzata 2» e sotto chi gioca per primo
 *   («Comincia Bruno»: il turno del motore). La stessa frase per tutti, anche sul telefono di Bruno.
 * - carte nuove (nuove: true, Scopa e Rubamazzo): finite le carte in mano se ne danno altre tre a testa; finché nessuno
 *   ha giocato una di quelle (tutte le mani a 3, view.last c'è) «Carte nuove», oppure «Ultima mano» se con quelle il
 *   mazzo è finito. Non nel fotogramma della presa: le carte nuove arrivano dopo.
 * titolo: false quando la partita ha una smazzata sola (Rubamazzo): allora il titolo è «Comincia Bruno», senza sotto.
 * → html dei segni
 */
export function segniSmazzata(st, { id, base, nuove = true, titolo = true }){
  const v = st.view;
  if (v.phase !== 'play' || v.showMove) return '';
  if (!v.last){
    if (v.turn == null) return '';
    const comincia = cominciaChi(st, v.turn);
    return scena({ livello: 2, titolo: titolo ? `Smazzata ${v.deal}` : comincia, sotto: titolo ? comincia : '', chiave: `${id}-avvio-${v.deal ?? 1}` });
  }
  if (!nuove || !v.handCounts?.length || !v.handCounts.every((c) => c === 3)) return '';
  return v.stockCount > 0 ? scena({ livello: 2, titolo: 'Carte nuove', chiave: `${base}-nuove-${v.stockCount}` })
    : scena({ livello: 2, titolo: 'Ultima mano', chiave: `${base}-ultima-mano` });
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
 * Riepilogo dei punti di una smazzata (studio «Dove e contro chi» del 07/12, R1 «Chi ha preso i punti»): per ogni
 * parte un numero grande, i punti della smazzata, e sotto le pillole dei punti presi («Denari», «Settebello»,
 * «Primiera», «Scopa»); i pari in una riga grigia («Carte: 20 a 20, pari»); la partita come barra verso il traguardo
 * («Partita a 11»); sul telefono i numeri (carte, denari, la primiera con le sue carte) in «Dettagli», chiusi. Sulla
 * TV al posto dei numeri le prese di ognuno (prese.js), che non si scorre: i dettagli non entrerebbero.
 * title: false nella fine del telefono: solo i numeri dell'ultima smazzata, in «Ultima smazzata» (il totale è nella
 * classifica).
 */
function summaryHTML(st, { title = true } = {}, c = {}){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const cols = s.points.map((_, t) => t);
  const parti = partiDi(v);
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
    // le righe in più di un gioco parente (la Cirulla: piccola, grande, bussate)
    ...(c.righe ? c.righe(st, s, { row, cell }) : []),
    row('Scope', (t) => `<td class="${s.sweeps[t] ? 'sc-vince' : ''}">${s.sweeps[t]}${s.sweeps[t] ? ` <span class="sc-punto">+${s.sweeps[t]}</span>` : ''}</td>`),
  ].filter(Boolean).join('');
  const tabella = `<table class="sc-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col">${esc(teamName(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  if (!title) return `<div class="sc-riepilogo">${dettagli('Ultima smazzata', tabella)}</div>`;
  // le pillole dei punti presi da una parte, nell'ordine del conto
  const presi = (t) => [
    s.winners.cards === t && 'Carte', s.winners.coins === t && 'Denari', s.settebello === t && 'Settebello',
    s.winners.primiera === t && 'Primiera', v.rules?.reBello && s.reBello === t && 'Re bello',
    v.rules?.napola && s.napola?.[t] && `Napola +${s.napola[t]}`,
    ...(c.presi ? c.presi(st, s, t) : []),
    s.sweeps[t] === 1 ? 'Scopa' : s.sweeps[t] > 1 && `${s.sweeps[t]} scope`,
  ].filter(Boolean);
  const meglio = Math.max(...s.points);
  // la napola (13 §5, livello 2, se scelta prima del via) si annuncia nel riepilogo, accanto alla parte che l'ha fatta,
  // come nello Scopone; nell'ultima smazzata (fase 'over') la dice già il pannello della fine: nessuna scena sopra
  const napola = (t) => (v.phase !== 'over' && v.rules?.napola && s.napola?.[t] > 0
    ? scena({ livello: 2, titolo: 'Napola', sotto: teamName(st, t), carte: ['D1', 'D2', 'D3'], chiave: `sc-${s.deal}-napola-${t}` }) : '');
  const parte = (t) => {
    const p = presi(t), vince = s.points[t] === meglio && meglio > 0;
    return `<li class="sc-parte${vince ? ' vince' : ''}" aria-label="${voceChi(st, parti[t])}: ${count(s.points[t], 'punto', 'punti')}${p.length ? `, ${p.join(', ')}` : ''}">
      <span class="sc-parte-chi" aria-hidden="true">${chiRiga(st, parti[t])}</span><b class="sc-parte-n" aria-hidden="true">${s.points[t]}</b>
      ${p.length ? `<span class="sc-presi" aria-hidden="true">${p.map((x) => `<span class="sc-preso">${x}</span>`).join('')}</span>` : ''}${napola(t)}</li>`;
  };
  // i pari: nessuno prende il punto (in due con i numeri, in tre o in quattro solo la parola)
  const due = cols.length === 2;
  const pari = [
    s.winners.cards == null && `Carte: ${due ? `${s.cards[0]} a ${s.cards[1]}, ` : ''}parità`,
    s.winners.coins == null && `Denari: ${due ? `${s.coins[0]} a ${s.coins[1]}, ` : ''}parità`,
    s.winners.primiera == null && 'Primiera: parità',
  ].filter(Boolean);
  const grigio = pari.length ? `<p class="sc-pari">${pari.join(' · ')}</p>` : '';
  // la partita verso il traguardo (non alla fine: il totale sta nella classifica)
  const partita = v.phase !== 'over' ? `<div class="sc-partita"><p class="sc-sez">Partita a ${v.target}</p><ol class="sc-barre">${cols.map((t) => `<li aria-label="${voceChi(st, parti[t])}: ${count(v.scores[t], 'punto', 'punti')} su ${v.target}"><span class="sc-barra-chi" aria-hidden="true">${esc(teamName(st, t))}</span><span class="sc-barra" aria-hidden="true"><i class="sc-barra-g${coloreDi(st, parti[t][0])}" style="width:${Math.min(100, Math.round(100 * v.scores[t] / v.target))}%"></i></span><b aria-hidden="true">${v.scores[t]}</b></li>`).join('')}</ol></div>` : '';
  const rest = s.rest ? `<p class="sc-nota">${s.rest.cards.length === 1 ? 'L’ultima carta rimasta va' : `Le ${s.rest.cards.length} carte rimaste vanno`} ${esc(aNome(nameOf(st, s.rest.seat)))}.</p>` : '';
  const ancora = v.phase === 'smazzata' && Math.max(...v.scores) >= v.target ? '<p class="sc-nota">Parità: si gioca un’altra smazzata.</p>' : '';
  const prese = !st.me && v.phase !== 'play' ? preseHTML(st, parti, { tv: true, coppie: v.seats === 4 }) : '';
  return `<div class="sc-riepilogo${prese ? ' con-prese' : ''}"><ul class="sc-parti n${cols.length}">${cols.map(parte).join('')}</ul>${grigio}${partita}${rest}${ancora}${st.me ? dettagli('Dettagli', tabella) : ''}${prese}</div>`;
}

/**
 * L'interfaccia della Scopa, che serve anche ai giochi parenti (Scopa a 15 così com'è, Cirulla con le sue aggiunte).
 * c: id (le chiavi delle scene) e, se servono, i pezzi in più, tutti facoltativi:
 * - momento(st): il momento della TV prima di quello della Scopa (null: quello della Scopa);
 * - dorsi(st, seat): le carte in mano di un altro posto (di solito i dorsi; la Cirulla mostra le carte bussate);
 * - classeCarta(st, carta): classi in più di una carta, in tavola e in mano (la matta che vale un altro numero);
 * - piede(st): html in più nel piede della tavola; segni(st): scene in più al centro;
 * - righe(st, summary, { row, cell }) e presi(st, summary, parte): righe e pillole in più nel conto della smazzata;
 * - sopraMano(st, sel) e fraseMano(st, sel): pulsanti sopra la mano e la frase del momento (null: quella della Scopa);
 * - act(st, nome): pulsanti in più; fine(st): html in più nella fine della partita.
 */
export function creaScopaUI(c = {}){
  const id = c.id || 'scopa';
  const extra = (st, carta) => (c.classeCarta ? c.classeCarta(st, carta) : '');
  return {
  /** Il momento della TV (tv.js): la presa appena fatta, di chi è il turno, la fine della smazzata. */
  moment(st){
    const proprio = c.momento ? c.momento(st) : null;
    if (proprio) return proprio;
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
    return [{ state: shown, ms: last.sweep ? PAUSA_SCOPA : PAUSA_PRESA }, { state: next, ms: 0 }];
  },

  /** I tuoi conti nella barra (09 §4): scope, carte prese e punti tuoi o della tua coppia, quando ci sono (R12). */
  conti(st){
    // a fine smazzata i conti li dice il riepilogo (R1): qui e ai posti non si ripetono (ridondanze, 07/12)
    if (st.view.summary && st.view.phase !== 'play') return '';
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
    const riepilogo = !!(v.summary && v.phase !== 'play');
    // sullo schermo comune, in quattro, i conti di ogni coppia stanno una volta sola, con i nomi, nella striscia in alto
    // (come nel Tressette): ai posti restano pedina, nome e dorsi. In due e in tre, e sui telefoni, restano ai posti
    const striscia = !st.me && n === 4 && !riepilogo;
    const seats = Array.from({ length: n }, (_, seat) => {
      if (st.me?.seat === seat) return '';
      const where = placeOf(seat, viewer, n);
      const team = v.teams[seat];
      const turn = v.turn === seat, takes = mv?.seat === seat;
      const label = n === 4 ? squadra(team) : '';
      return `<div class="t-posto sc-posto p-${where}${turn ? ' turno' : ''}${takes ? ' prende' : ''}">
        <span class="sc-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="sc-nome chi-nome">${label}${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>
        <span class="sc-dorsi">${c.dorsi ? c.dorsi(st, seat) : backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>
        ${riepilogo || striscia ? '' : conti(pillole(v, team, { piccola: true }), 'sc-prese')}
      </div>`;
    }).join('');
    const punteggio = striscia ? `<div class="sc-punteggio">${[0, 1].map((t) => `<span class="sc-coppia-tv">
      <span class="sc-coppia-nomi">${squadra(t)}${esc(teamName(st, t))}</span>${pillole(v, t).filter(Boolean).join('')}</span>`).join('')}</div>` : '';

    let centre, gioco = '';
    if (v.summary && v.phase !== 'play') centre = summaryHTML(st, {}, c);
    else {
      const selMoves = sel ? movesOf(st, cartaScelta(sel)) : [];
      const hint = selMoves.length === 1 ? selMoves[0].take : [];
      // i buchi (disponi) tengono il posto delle carte prese: le altre non si spostano e non cambiano misura
      const posti = postiDi(v);
      // (il buco è un dorso nascosto del mazzo scelto: stessa misura delle carte, qualunque mazzo)
      const cards = posti.map((c) => (c == null ? backHTML({ extra: 'sc-buco' })
        : cardHTML(c, { extra: `${mv?.take.includes(c) ? 'sc-presa presa' : ''} ${hint.includes(c) ? 'sc-scelta bersaglio' : ''} ${!mv && v.last?.card === c ? 'sc-ultima ultima' : ''} ${extra(st, c)}`, attrs: `data-drop="${inTavola(c)}"` }))).join('');
      // scene (13 §5), solo nel fotogramma della presa: la scopa è di livello 3, il settebello e il re bello di livello 2,
      // vicino a chi li ha presi; se nella stessa mossa ce n'è più d'uno si vede prima la scopa, gli altri dopo (coda)
      const ev = scenePresa(st, mv, `sc-${v.deal}`);
      const move = mv ? `<div class="sc-mossa ${mv.sweep ? 'sc-scopa' : ''}"><span class="sc-chi chi">${pedina(st, mv.seat)}</span>${cardHTML(mv.card, { extra: 'sc-giocata' })}${ev}</div>` : '';
      // la presa resta scritta sotto la tavola fino alla giocata successiva (P1)
      const resta = !mv && v.phase === 'play' && v.last?.take?.length ? `<span class="sc-presa-riga">${presa(st, v.last)}</span>` : '';
      const stock = `<span class="sc-mazzo">${v.stockCount > 0 ? conta('mazzo', v.stockCount, `${count(v.stockCount, 'carta', 'carte')} nel mazzo`, { piccola: true }) : targhetta('Ultima mano', { tono: 'attenzione' })}</span>`;
      // sc-kN: quante carte ci sono in tavola (15 = 15 o più): lo stile ne ricava file e misura, perché si vedano tutte
      // intere; la presa in mostra e il mazzo stanno nel piede (sul telefono una riga sotto la tavola, sulla TV la
      // presa va a sinistra della tavola e il mazzo sotto)
      gioco = ` sc-gioco sc-k${Math.min(posti.length, 15)}${mv ? ' sc-con-mossa' : ''}`;
      // al centro, una volta: l'inizio della smazzata («Smazzata 2», «Comincia Bruno») e le carte nuove a metà smazzata
      // («Carte nuove», «Ultima mano» quando il mazzo finisce)
      const segni = segniSmazzata(st, { id, base: `sc-${v.deal}` }) + (c.segni ? c.segni(st) : '');
      centre = `<div class="sc-tavola" role="group" aria-label="Carte in tavola">${v.table.length ? cards : '<span class="sc-vuota">Tavola vuota</span>'}</div><div class="sc-piede">${move}${resta}${c.piede ? c.piede(st) : ''}${stock}</div>${segni}`;
    }
    // sc-fine: a fine smazzata il riepilogo (la tabella aperta, sulla TV anche le prese) prende tutta la larghezza e i
    // posti di lato si tolgono, come nel Tressette (.ts-fine)
    const fine = riepilogo ? ' sc-fine' : '';
    // t-fila (tavolo.css): sul telefono, in tre e in quattro, gli altri stanno in fila in alto e la tavola è larga quanto il panno
    const fila = st.me?.seat != null && n > 2 ? ' t-fila' : '';
    // in quattro, sul telefono, i conti dell'altra coppia stanno una volta sola sotto la tavola (come nello Scopone):
    // nelle targhe in fila tre pillole non entrano; sul computer restano ai posti e questa riga non si vede (style.css)
    const altra = fila && n === 4 && !fine ? 1 - v.teams[st.me.seat] : null;
    const coppia = altra == null ? '' : `<div class="sc-coppia" data-k="sc-coppia" role="group" aria-label="${altra ? 'Coppia azzurra' : 'Coppia gialla'}">${squadra(altra)}${conti(pillole(v, altra, { piccola: true }), 'sc-coppia-conti')}</div>`;
    return `<div class="sc n${n}${fine}${fila}${striscia ? ' sc-con-striscia' : ''}"${colorePresa(st, mv)} ${DROP_TAVOLO}>${punteggio}${seats}<div class="t-centro sc-centro${gioco}">${centre}</div>${coppia}</div>`;
  },

  hand(st, sel){
    const v = st.view;
    if (v.phase === 'smazzata') return fineMano(st, { altri: [v.conto && PULSANTE_PRESE] });
    const hand = v.hand || [];
    const carta = cartaScelta(sel);
    const cards = hand.map((k) => { const o = cartaMano(st, k, carta, movesOf(st, k)); return cardHTML(k, { tag: 'button', ...o, extra: `${o.extra} ${extra(st, k)}`.trim() }); }).join('');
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
    } else if (moves.length === 1) frase = moves[0].take.length ? 'Tocca di nuovo' : 'Non prendi niente';
    else frase = 'Scegli la presa';
    const propria = c.fraseMano ? c.fraseMano(st, sel) : null;
    if (propria) frase = propria;
    // la mano vuota (prima che si ridiano le carte) tiene la sua altezza: il tavolo sopra non si sposta (studio del 07/12)
    return `${momento(frase, { turno })}${c.sopraMano ? c.sopraMano(st, sel) : ''}${choice}<div class="mano n${hand.length}${hand.length ? '' : ' sc-mano-vuota'}">${cards}</div>`;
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
    const proprio = c.act ? c.act(st, name) : null;
    if (proprio) return proprio;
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
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${groups.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.team), mio: g.team === mine })} aria-label="${voceChi(st, posti(g.team))}: ${count(g.p, 'punto', 'punti')}"><span class="fine-chi">${n === 4 ? squadra(g.team) : ''}${chiRiga(st, posti(g.team))}</span>${valoreFine(g.p)}</li>`).join('')}</ol>
      ${c.fine ? c.fine(st) : ''}${st.me ? summaryHTML(st, { title: false }, c) : ''}`;
  },
  };
}

export default creaScopaUI();
