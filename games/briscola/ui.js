// Briscola · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): il tavolo comune (TV, e in piccolo sul telefono). hand(): le carte del giocatore, solo sul telefono.
// Gesti (10 §4): la carta si trascina sul tavolo (data-drop="tavolo", la radice del tavolo) o si lancia verso l'alto;
// un tocco la gioca (tap, come prima). Con più smazzate (opzione partita), fra una smazzata e l'altra il tavolo mostra
// il riepilogo (punti della smazzata, a chi va, smazzate vinte; sulla TV anche le prese) e il telefono «Dai le carte».
// Regia del tavolo (13 §5): all'inizio di ogni smazzata «Smazzata 2, comincia Bruno» (livello 2, al centro); quando il
// mazzo finisce «Mazzo finito, ultime 3 prese» (livello 2, al mazzo); a fine smazzata, se la partita va avanti, a chi
// va («Smazzata ad Anna», livello 3) o «60 pari» (livello 2). Ognuna una volta sola e solo finché è l'ultima cosa
// successa. Nella barra della TV, con più smazzate, le smazzate vinte da ognuno.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, mosseDi, conferma, momento, tocca, prende, unAttimo, tuoTurno, perche, rigaFine, conta, pedina, squadra, valoreFine, parolaPrese, chiRiga, vinceChi, segniPosto, conSegno, voceChi, dettagli, daLeCarte, fineMano, smazzataN, siVinceA, aNome, scena, comincia as cominciaChi } from '../../apps/hub/src/frasi.js';
import { TAVOLO, DROP_TAVOLO, unica } from '../../apps/hub/src/arrivi.js';
import { suitOf, IT_SUIT_NAMES } from '../../packages/engine/src/cards.js';

/** Il seme di briscola a parole, con il suo segno (audit UX del 06/12: la carta girata non dice da sola quale seme vince). */
const semeBriscola = (card) => {
  const s = suitOf(card);
  return `<span class="bt-seme"><svg class="seme" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${s}"/></svg>Briscola: ${IT_SUIT_NAMES[s]}</span>`;
};
import { preseHTML, PULSANTE_PRESE } from '../../apps/hub/src/prese.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';

const PLACES = { 2: ['basso', 'alto'], 3: ['basso', 'destra', 'sinistra'], 4: ['basso', 'destra', 'alto', 'sinistra'] };
const placeOf = (seat, viewer, n) => PLACES[n][(seat - viewer + n) % n];
const nameOf = (st, seat) => st.table.members.find((m) => m.seat === seat)?.name || `Posto ${seat + 1}`;
/** I posti di ogni parte: uno per parte in due e in tre, le coppie in quattro. */
const partiDi = (v) => Array.from({ length: Math.max(...v.teams) + 1 }, (_, t) => v.teams.flatMap((x, seat) => (x === t ? [seat] : [])));
/** Il nome di una parte: il giocatore, o i due della coppia. */
const parteNome = (st, team) => partiDi(st.view)[team].map((seat) => nameOf(st, seat)).join(' e ');
const smazzate = (n) => `${n} ${n === 1 ? 'smazzata' : 'smazzate'}`;
/** Quante smazzate servono per vincere: 1, 2 o 3. Lo dicono le regole (view.servono): l'interfaccia non conta. */
const servono = (v) => v.servono;

/** A chi va la smazzata appena finita, in una frase (le regole lo dicono in summary.winners). */
function notaSmazzata(st){
  const v = st.view, s = v.summary;
  if (s.winners.length === 1) return `La smazzata va ${esc(aNome(parteNome(st, s.winners[0])))}.`;
  if (s.winners.length > 1) return `Primi a pari punti: la smazzata va ${esc(aNome(s.winners.map((t) => parteNome(st, t)).join(' e ')))}.`;
  return v.seats === 3 ? 'Primi a pari punti: si gioca un’altra smazzata.' : '60 a 60: la smazzata non va a nessuno.';
}

/** Il riepilogo fra due smazzate: punti della smazzata e smazzate vinte per parte, a chi va la smazzata; sulla TV
 *  accanto le prese di ognuno (prese.js), come nella Scopa. */
/** La tabella di una smazzata: i punti di ogni parte (accesi per chi la vince) e, se si gioca più di una smazzata e
 *  vinte è vero, le smazzate vinte fin qui. */
function tabellaHTML(st, { vinte = true } = {}){
  const v = st.view, s = v.summary;
  const cols = s.points.map((_, t) => t);
  const rows = [
    `<tr><th scope="row">Punti della smazzata</th>${cols.map((t) => `<td class="${s.winners.includes(t) ? 'bt-vince' : ''}">${s.points[t]}</td>`).join('')}</tr>`,
    vinte && v.partita > 1 && `<tr class="bt-partita"><th scope="row">Smazzate vinte (ne servono ${servono(v)})</th>${cols.map((t) => `<td>${s.vinte[t]}</td>`).join('')}</tr>`,
  ].filter(Boolean).join('');
  return `<table class="bt-conti"><thead><tr><th></th>${cols.map((t) => `<th scope="col">${esc(parteNome(st, t))}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
}

/**
 * A chi va la smazzata appena finita, in una scena (13 §5): «Smazzata ad Anna», «Smazzata ad Anna e Carla» (livello 3);
 * se i primi sono pari (60 a 60, o in tre i primi con gli stessi punti) «60 pari», livello 2. Solo fra due smazzate:
 * a partita finita c'è il pannello della fine. Chi vince e i punti li dicono le regole (summary).
 */
function scenaSmazzata(st){
  const v = st.view, s = v.summary;
  if (v.phase !== 'smazzata' || !s) return '';
  const chiave = `briscola-smazzata-${s.deal}`;
  if (s.pari) return scena({ livello: 2, titolo: `Parità a ${Math.max(...s.points)}`, chiave });
  return scena({ livello: 3, titolo: `Smazzata ${aNome(s.winners.map((t) => parteNome(st, t)).join(' e '))}`, chiave });
}

/**
 * L'avvio della smazzata (13 §5, livello 2, al centro del tavolo): «Smazzata 2» e sotto «Comincia Bruno», chi esce
 * secondo le regole (view.leader). Con una smazzata sola solo «Comincia Bruno». Il segno c'è finché nessuno ha giocato.
 */
function scenaAvvio(st){
  const v = st.view;
  if (v.phase !== 'play' || v.trick.length || v.lastTrick || v.showWinner != null || v.leader == null) return '';
  const comincia = cominciaChi(st, v.leader);
  const chiave = `briscola-avvio-${v.deal}`;
  return v.partita === 1 && v.deal === 1 ? scena({ livello: 2, titolo: comincia, chiave }) : scena({ livello: 2, titolo: `Smazzata ${v.deal}`, sotto: comincia, chiave });
}

/**
 * «Mazzo finito» (livello 2, al mazzo), una volta per smazzata: subito dopo l'ultima pescata, quando la briscola girata
 * è andata in mano e ognuno ha di nuovo 3 carte. Sotto, quante prese restano: le carte in mano a ognuno (handCounts).
 */
function scenaMazzo(st){
  const v = st.view;
  if (v.phase !== 'play' || v.stockCount !== 0 || v.trick.length || v.showWinner != null || !v.lastTrick) return '';
  const resta = Math.max(...v.handCounts);
  // le carte in mano tornano 3 solo con l'ultima pescata: dopo la presa seguente il segno non c'è più
  if (resta !== 3 || v.handCounts.some((k) => k !== resta)) return '';
  return scena({ livello: 2, titolo: 'Mazzo finito', sotto: `Ultime ${resta} prese`, chiave: `briscola-mazzo-${v.deal}` });
}

/** Le smazzate vinte da ogni parte, nella barra della TV: «Anna 1 · Bruno 0», in quattro con il segno della coppia. */
function vinteHTML(st){
  const v = st.view;
  const parti = partiDi(v).map((_, t) => ({ t, nome: parteNome(st, t), n: v.vinte[t] }));
  const voce = parti.map((p) => `${p.nome} ${p.n}`).join(', ');
  return `<span class="avanza-traguardo bt-vinte" role="img" aria-label="Smazzate vinte: ${esc(voce)}">${parti.map((p) => `${v.seats === 4 ? squadra(p.t) : ''}${esc(p.nome)} <b>${p.n}</b>`).join(' · ')}</span>`;
}

function riepilogoHTML(st){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const tabella = `${tabellaHTML(st)}<p class="bt-nota">${notaSmazzata(st)}</p>`;
  const prese = !st.me ? preseHTML(st, partiDi(v), { tv: true, coppie: v.seats === 4 }) : '';
  return `<div class="bt-riepilogo${prese ? ' con-prese' : ''}"><h3 class="bt-titolo">Smazzata ${s.deal}</h3>${dettagli('Punti', tabella, { aperta: true })}${prese}${scenaSmazzata(st)}</div>`;
}

export default {
  /** Il momento della TV (tv.js): chi prende la mano, poi di chi è il turno. */
  moment(st){
    const v = st.view;
    if (v.showWinner != null) return prende(st, v.showWinner);
    if (v.phase === 'smazzata') return daLeCarte(st);
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** Fotogrammi da mostrare passando da uno stato al successivo: la mano completa resta visibile un attimo. Anche
   *  l'ultima presa della smazzata e della partita: il fotogramma è ancora di gioco (fase 'play', senza riepilogo, e
   *  il tavolo in partita, non alla fine), come nel Tressette; prima si vedeva subito il riepilogo o la fine. */
  frames(prev, next){
    const lt = next.view?.lastTrick;
    if (!lt || JSON.stringify(prev?.view?.lastTrick) === JSON.stringify(lt)) return [{ state: next, ms: 0 }];
    const shown = { ...next, legal: [], table: { ...next.table, phase: 'partita' },
      view: { ...next.view, phase: 'play', summary: null, trick: lt.cards, turn: null, showWinner: lt.winner, handCounts: next.view.handCounts, stockCount: next.view.stockCount } };
    return [{ state: shown, ms: 1500 }, { state: next, ms: 0 }];
  },

  /** A che punto è la partita, sulla TV (tv.js): con più smazzate, quale si gioca e al meglio di quante; durante il
   *  gioco, dalla seconda smazzata, le smazzate vinte da ognuno (alla prima sono tutte 0 e non dicono niente). */
  avanza(st){
    const v = st.view;
    if (v.partita > 1) return [smazzataN(v.deal), siVinceA(v.partita, 'al meglio di'), v.phase === 'play' && v.deal > 1 && Array.isArray(v.vinte) && vinteHTML(st)].filter(Boolean);
    return v.deal > 1 ? [smazzataN(v.deal)] : [];
  },

  /** La striscia del punteggio in testa alla partita sul telefono (scelta D4, revisione UX del 06/12): chi gioca contro chi con
   *  le carte prese, anche a zero (prima i tuoi erano nascosti a zero e quelli dell'avversario no), e il seme di briscola in
   *  mezzo. In due: tu e l'avversario; in quattro: voi e loro; in tre: ognuno. Sta nella barra (partita.js, ui.conti). */
  conti(st){
    const v = st.view, n = v.seats, io = st.me.seat;
    const voci = n === 4 ? [['Voi', v.wonCounts[v.teams[io]]], ['Loro', v.wonCounts[v.teams[(io + 1) % 4]]]]
      : Array.from({ length: n }, (_, k) => { const s = (io + k) % n; return [k === 0 ? 'Tu' : nameOf(st, s), v.wonCounts[v.teams[s]]]; });
    const html = voci.map(([chi, c], k) => `<span class="bt-segna-voce${k === 0 ? ' mia' : ''}"><span class="bt-segna-chi">${esc(chi)}</span><b>${c}</b>${k === 0 ? '<span class="solo-voce">carte prese</span>' : ''}</span>${k === 0 ? `<span class="bt-segna-seme" aria-hidden="true"><svg class="seme" viewBox="0 0 48 48"><use href="#seme-${suitOf(v.briscola)}"/></svg></span>` : ''}`).join('');
    return `<span class="bt-segna" role="group" aria-label="Carte prese">${html}</span>`;
  },

  /** Il tavolo: gli altri come pedine con il nome, i dorsi e le carte prese (icona + numero); al centro il mazzo con la
   *  briscola e le carte giocate. Sul telefono il tuo posto non c'è: le tue carte sono sotto, i tuoi conti nella barra. */
  table(st){
    const v = st.view, n = v.seats;
    // fra una smazzata e l'altra il riepilogo prende tutto il tavolo (come nella Scopa): i posti si tolgono
    if (v.phase === 'smazzata' && v.summary) return `<div class="bt n${n} bt-fine${st.me?.seat != null ? ' da-telefono' : ''}"><div class="bt-centro">${riepilogoHTML(st)}</div></div>`;
    const viewer = st.me?.seat ?? 0;
    const seats = Array.from({ length: n }, (_, seat) => {
      if (st.me?.seat === seat) return '';
      const where = placeOf(seat, viewer, n);
      const turn = v.turn === seat, won = v.showWinner === seat;
      const prese = v.wonCounts[v.teams[seat]];
      // in quattro la coppia è un segno (pallino oro, quadratino azzurro), il nome della coppia sta nell'etichetta
      const team = n === 4 ? squadra(v.teams[seat]) : '';
      return `<div class="t-posto bt-posto p-${where}${turn ? ' turno' : ''}${won ? ' prende' : ''}">
        <span class="bt-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="bt-nome chi-nome">${team}${esc(nameOf(st, seat))}</span>${segniPosto(st, seat)}</span>
        <span class="bt-dorsi">${backHTML({ extra: 'mini' }).repeat(v.handCounts[seat])}</span>
        ${conta('prese', prese, `${prese} ${parolaPrese(prese)}`, { piccola: true, classe: 'bt-prese', parola: parolaPrese(prese) })}
      </div>`;
    }).join('');
    const played = v.trick.map((t) => `<div class="bt-giocata p-${placeOf(t.seat, viewer, n)}">${cardHTML(t.card)}</div>`).join('');
    const stock = v.stockCount > 0
      ? `<div class="bt-mazzo">${cardHTML(v.briscola, { extra: 'briscola' })}${v.stockCount > 1 ? backHTML({ extra: 'pila' }) : ''}<div class="bt-sotto">${conta('mazzo', v.stockCount, `${v.stockCount} carte nel mazzo`, { piccola: true, classe: 'bt-conta' })}${semeBriscola(v.briscola)}</div></div>`
      : `<div class="bt-mazzo finito"><span class="bt-conta">Briscola ${cardHTML(v.briscola, { extra: 'mini-faccia' })}</span>${scenaMazzo(st)}</div>`;
    return `<div class="bt n${n}${st.me?.seat != null ? ' da-telefono' : ''}${st.me?.seat != null && n > 2 ? ' t-fila' : ''}" ${DROP_TAVOLO}>${seats}<div class="t-centro bt-centro">${stock}<div class="bt-giocate">${played}</div>${scenaAvvio(st)}</div></div>`;
  },

  hand(st, sel){
    const v = st.view;
    if (v.phase === 'smazzata') return fineMano(st, { altri: [v.conto && PULSANTE_PRESE] });
    const cards = (v.hand || []).map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, sel) })).join('');
    const compagno = v.partnerHand && st.me ? (st.me.seat + 2) % 4 : null;
    const partner = v.partnerHand ? `<div class="mano-compagno"><span class="bt-chi chi">${pedina(st, compagno)}<span class="bt-nome chi-nome">${esc(nameOf(st, compagno))}</span></span>${v.partnerHand.map((c) => cardHTML(c, { extra: 'mini-faccia' })).join('')}</div>` : '';
    const turno = st.legal.length > 0;
    const scelta = turno && sel && (v.hand || []).includes(sel) ? mosseDi(st, sel) : null;
    const frase = !turno ? (v.showWinner != null ? prende(st, v.showWinner) : v.turn != null ? tocca(st, v.turn) : unAttimo())
      : scelta && !scelta.length ? perche(st)
      : scelta && conferma() === 'due' ? 'Tocca di nuovo'
      : tuoTurno();
    return `${partner}${momento(frase, { turno })}<div class="mano n${(v.hand || []).length}">${cards}</div>`;
  },

  /** Tocco su una carta (§6.3): con «Un tocco» la gioca, con «Due tocchi» il primo la alza e il secondo la gioca. */
  tap(st, card, sel){
    return toccoCarta(st, card, sel);
  },

  /** Gesti (10 §3): una carta che si può giocare va sul tavolo. */
  bersagli(st, carte){
    return carte.length === 1 && mosseDi(st, carte[0]).length ? [TAVOLO] : [];
  },

  /** Lasciata sul tavolo (o lanciata verso l'alto): la sua mossa; altrove torna in mano. */
  lascia(st, carte, chiave){
    const m = carte.length === 1 && chiave === TAVOLO ? unica(mosseDi(st, carte[0])) : null;
    return m ? { action: m, sel: null } : null;
  },

  /** Pulsanti che non sono carte: «avanti» dà le carte della smazzata dopo. */
  act(st, name){
    if (name === 'avanti' && (st.legal || []).some((a) => a.type === 'avanti')) return { type: 'avanti' };
    return null;
  },

  /** Il foglio «Le prese» del telefono (prese.js): a fine smazzata le carte prese da ognuno, per seme, e i 120 punti. */
  prese(st){
    return preseHTML(st, partiDi(st.view), { tv: false, coppie: st.view.seats === 4 });
  },

  result(st){
    const r = st.status.result, v = st.view, n = v.seats;
    // con più smazzate la classifica dice le smazzate vinte (r.smazzate), con una sola i punti
    const conSmazzate = Array.isArray(r.smazzate);
    const groups = r.points.map((p, team) => ({ p, team }));
    groups.sort((a, b) => b.p - a.p);
    const mine = st.me?.seat != null ? v.teams[st.me.seat] : null;
    const posti = (team) => Array.from({ length: n }, (_, s) => s).filter((s) => v.teams[s] === team);
    // patta: in 2 e in 4 è 60 a 60; in 3 sono i primi pari (50, 50 e 20), e il titolo dice i loro punti; con più
    // smazzate (in 3, «Pari tra i primi») le smazzate vinte da ognuno dei primi
    const patta = conSmazzate ? `Parità: ${smazzate(groups[0].p)} a testa` : `Parità: ${groups[0].p} punti a testa`;
    const title = r.draw ? patta : (mine == null ? vinceChi(posti(groups[0].team).map((s) => nameOf(st, s))) : (r.winners[0] === mine ? (n === 4 ? 'Avete vinto' : 'Hai vinto') : vinceChi(posti(groups[0].team).map((s) => nameOf(st, s)))));
    // ogni riga: le persone (pedina e nome, come in tutte le fini) e i punti (o le smazzate) con l'icona e la parola
    // (14 §1); in quattro il segno della coppia davanti. Le smazzate hanno l'icona del giro, come «smazzata 2» sulla TV
    const valore = (p) => (conSmazzate ? valoreFine(p, { ico: 'giro', parola: p === 1 ? 'smazzata' : 'smazzate' }) : valoreFine(p));
    const voce = (p) => (conSmazzate ? smazzate(p) : `${p} ${p === 1 ? 'punto' : 'punti'}`);
    const righe = groups.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.team), mio: g.team === mine })} aria-label="${voceChi(st, posti(g.team))}: ${voce(g.p)}"><span class="fine-chi">${n === 4 ? squadra(g.team) : ''}${chiRiga(st, posti(g.team))}</span>${valore(g.p)}</li>`).join('');
    // con più smazzate, sotto, i punti dell'ultima (chiusi sul telefono, aperti sulla TV come le prese)
    const ultima = conSmazzate && v.summary ? dettagli('Ultima smazzata', tabellaHTML(st, { vinte: false })) : '';
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2><ol class="fine-punti">${righe}</ol>${ultima}${st.me ? '' : dettagli('Le prese', preseHTML(st, partiDi(v), { tv: true, coppie: n === 4 }))}`;
  },
};
