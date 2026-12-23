// Traversone · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): gli altri in una striscia di targhe (striscia.js: in tanti si scorre), ognuno con i suoi punti, il mazziere
// e chi è uscito dal gioco; al centro il limite, gli scarti (noti a tutti) e le carte giocate. Durante il gioco non si
// vede quante carte ha preso ognuno (le prese non si guardano: rules.js). A fine smazzata il conto: i punti presi da
// ognuno, chi ha preso l'ultima mano, la sola, chi esce.
// hand(): le tue carte; quelle che non puoi giocare sono ferme (si risponde al seme). Chi ha fatto la sola sceglie
// con due pulsanti: data-act="togli" (i 21 punti dal proprio punteggio) o "dai" (21 a ognuno degli altri).
// Regia del tavolo (13 §5): all'inizio della smazzata «Smazzata 2», sotto chi comincia (livello 2); la presa completa
// resta in vista un attimo, e se dentro c'è l'asso di bastoni da 11 «Asso di bastoni» con chi lo prende (livello 2);
// a fine smazzata «Sola» o «Cappotto» (livello 3) e «Fuori» con chi raggiunge il limite (livello 2). Il mazziere ha la
// sua targhetta; chi è fuori ha la targhetta «Fuori» e il posto spento.
import { cardHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, mosseDi, conferma, momento, tocca, prende, unAttimo, tuoTurno, perche, rigaFine, conta, pedina, valoreFine, chiRiga, vinceChi, segniPosto, conSegno, voceChi, dettagli, daLeCarte, fineMano, smazzataN, siVinceA, targhetta, nomeDi, azioni, scena, comincia } from '../../apps/hub/src/frasi.js';
import { TAVOLO, DROP_TAVOLO, unica } from '../../apps/hub/src/arrivi.js';
import { striscia } from '../../apps/hub/src/striscia.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';
import { soloVoce } from '../../apps/hub/src/dati.js';
import { cardName } from '../../packages/engine/src/cards.js';
import { ASSO_BASTONI } from './rules.js';

const nome = (st, seat) => esc(nomeDi(st, seat));
const puntiN = (n) => `${n} ${Math.abs(n) === 1 ? 'punto' : 'punti'}`;
const elenco = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}`);
const faccia = (c) => cardHTML(c, { tag: 'span', extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=');

/** Il limite in una parola: «Si esce a 31» (chi lo raggiunge esce dal gioco) o «Si perde a 31» (la partita finisce). */
const limiteDetto = (v) => (v.rules?.fine === 'primo' ? 'Si perde a' : 'Si esce a');

/** Il limite e gli scarti, al centro sopra le carte giocate. data-evita: le scene non li coprono. */
function info(st){
  const v = st.view;
  const scarti = v.scarti?.length ? `<span class="trv-voce trv-scarti">${soloVoce(`Carte scartate: ${v.scarti.map(cardName).join(', ')}`)}<span class="trv-facce" aria-hidden="true">${v.scarti.map(faccia).join('')}</span><span aria-hidden="true">${v.scarti.length === 1 ? 'Scartata' : 'Scartate'}</span></span>` : '';
  return `<div class="trv-info" data-evita><span class="trv-voce trv-limite"><b>${v.limite}</b><span>${limiteDetto(v).toLowerCase()}</span></span>${scarti}</div>`;
}

/** All'inizio della smazzata, finché nessuno ha giocato: «Smazzata 2», sotto chi comincia (livello 2, una volta). */
function scenaAvvio(st){
  const v = st.view;
  if (v.phase !== 'play' || v.trick.length || v.lastTrick || v.showWinner != null || v.turn == null) return '';
  return scena({ livello: 2, titolo: `Smazzata ${v.deal}`, sotto: comincia(st, v.turn), chiave: `trv-avvio-${v.deal}` });
}

/** La presa in vista con l'asso di bastoni da 11 dentro: chi lo prende (livello 2). */
function scenaAsso(st){
  const v = st.view;
  if (v.showWinner == null || v.rules?.asso !== 'undici' || !v.trick.some((x) => x.card === ASSO_BASTONI)) return '';
  return scena({ livello: 2, titolo: 'Asso di bastoni', sotto: st.me?.seat === v.showWinner ? 'Lo prendi tu' : `Lo prende ${nomeDi(st, v.showWinner)}`, carte: [ASSO_BASTONI], chiave: `trv-${v.deal}-asso` });
}

/** A fine smazzata: la sola o il cappotto (livello 3) e chi esce dal gioco (livello 2). */
function sceneFine(st){
  const v = st.view, s = v.summary;
  if (!s || v.phase === 'play') return '';
  const io = st.me?.seat;
  const solo = s.sola ?? (v.phase === 'sola' ? { seat: v.sola.seat } : null);
  const sola = solo ? scena({ livello: 3, titolo: s.sola?.scelta === 'cappotto' ? 'Cappotto' : 'Sola', sotto: io === solo.seat ? '' : nomeDi(st, solo.seat), chiave: `trv-${s.deal}-sola` }) : '';
  const fuori = v.phase === 'smazzata' && s.fuori?.length ? scena({ livello: 2, titolo: 'Fuori', sotto: elenco(s.fuori.map((i) => (i === io ? 'tu' : nomeDi(st, i)))), chiave: `trv-${s.deal}-fuori` }) : '';
  return sola + fuori;
}

/** Il conto di una smazzata: per ognuno i punti presi e il totale; chi ha preso l'ultima mano, la sola, chi esce. */
function riepilogoHTML(st){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const io = st.me?.seat;
  const T = v.rules?.totale ?? 21;
  const giocano = s.punti.flatMap((p, i) => (p == null ? [] : [i]));
  const sola = s.sola, inAttesa = v.phase === 'sola';
  const nota = (seat) => [seat === s.ultima ? 'ultima mano' : '', sola?.seat === seat ? (sola.scelta === 'cappotto' ? 'cappotto' : 'sola') : '', (s.fuori || []).includes(seat) ? 'fuori' : ''].filter(Boolean).join(', ');
  const somma = (seat) => {
    if (inAttesa) return v.totali[seat];
    return s.totali?.[seat] ?? v.totali[seat];
  };
  const smazzata = (seat) => {
    if (!sola || inAttesa) return s.punti[seat];
    if (sola.scelta === 'togli') return seat === sola.seat ? -T : 0;
    return seat === sola.seat ? 0 : T;
  };
  const segno = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
  const righe = giocano.map((seat) => `<tr class="${(s.fuori || []).includes(seat) ? 'trv-fuori' : ''}"><th scope="row">${seat === io ? 'Tu' : nome(st, seat)}${nota(seat) ? ` <small>(${nota(seat)})</small>` : ''}</th><td>${s.punti[seat]}</td><td>${inAttesa ? '…' : segno(smazzata(seat))}</td><td><b>${somma(seat)}</b></td></tr>`).join('');
  const tabella = `<table class="trv-conti"><thead><tr><th></th><th scope="col">Presi</th><th scope="col">Smazzata</th><th scope="col">Totale</th></tr></thead><tbody>${righe}</tbody></table>`;
  let esito;
  if (inAttesa) esito = `${io === v.sola.seat ? 'Hai fatto' : `${nome(st, v.sola.seat)} ha fatto`} la sola: ${io === v.sola.seat ? 'scegli tu' : 'sceglie'} se togliere ${T} punti dal ${io === v.sola.seat ? 'tuo' : 'suo'} punteggio o darne ${T} a ognuno degli altri.`;
  else if (sola?.scelta === 'cappotto') esito = `${sola.seat === io ? 'Hai fatto' : `${nome(st, sola.seat)} ha fatto`} cappotto: ognuno degli altri prende ${T} punti.`;
  else if (sola){
    const tu = sola.seat === io;
    esito = `${tu ? 'Hai fatto' : `${nome(st, sola.seat)} ha fatto`} la sola: ${sola.scelta === 'togli' ? `${tu ? 'togli' : 'toglie'} ${T} punti dal ${tu ? 'tuo' : 'suo'} punteggio` : `${tu ? 'dai' : 'dà'} ${T} punti a ognuno degli altri`}.`;
  } else esito = `${s.ultima === io ? 'Hai preso l’ultima mano: prendi' : `${nome(st, s.ultima)} ha preso l’ultima mano: prende`} i punti che mancano a ${T}.`;
  const fuori = v.phase === 'smazzata' && s.fuori?.length ? `<p class="trv-nota">${elenco(s.fuori.map((i) => (i === io ? 'Tu' : nome(st, i))))} ${s.fuori.length === 1 && s.fuori[0] !== io ? 'esce' : s.fuori.length === 1 ? 'esci' : 'escono'} dal gioco.</p>` : '';
  return `<div class="trv-riepilogo"><h3 class="trv-titolo">Smazzata ${s.deal}</h3><p class="trv-nota">${esito}</p>${tabella}${fuori}</div>`;
}

export default {
  moment(st){
    const v = st.view;
    if (v.showWinner != null) return prende(st, v.showWinner);
    if (v.phase === 'smazzata') return daLeCarte(st);
    if (v.phase === 'sola') return `${tocca(st, v.turn)} <small>ha fatto la sola</small>`;
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** La presa completa resta in vista un attimo, anche l'ultima della smazzata (il conto aspetta). */
  frames(prev, next){
    const pv = prev?.view, nv = next.view, lt = nv?.lastTrick;
    if (!lt || JSON.stringify(pv?.lastTrick) === JSON.stringify(lt)) return [{ state: next, ms: 0 }];
    const shown = { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view: { ...nv, phase: 'play', summary: null, trick: lt.cards, turn: null, showWinner: lt.winner } };
    return [{ state: shown, ms: 1500 }, { state: next, ms: 0 }];
  },

  avanza(st){
    const v = st.view;
    return [smazzataN(v.deal), siVinceA(v.limite, limiteDetto(v).toLowerCase())];
  },

  /** I tuoi conti nella barra: i tuoi punti (meno è meglio). */
  conti(st){
    const v = st.view, io = st.me.seat;
    return conta('punti', v.totali[io], `${puntiN(v.totali[io])} su ${v.limite}`);
  },

  table(st){
    const v = st.view, n = v.seats, io = st.me?.seat;
    const fine = (v.phase === 'smazzata' || v.phase === 'over' || v.phase === 'sola') && v.summary && v.showWinner == null;
    if (fine) return `<div class="trv trv-fine${io != null ? ' da-telefono' : ''}"><div class="trv-centro">${riepilogoHTML(st)}${sceneFine(st)}</div></div>`;
    const seats = io == null ? Array.from({ length: n }, (_, s) => s) : Array.from({ length: n - 1 }, (_, k) => (io + 1 + k) % n);
    const fila = striscia(seats, io, n);
    const posti = seats.map((seat) => {
      const fuori = !v.attivi[seat];
      const turno = v.turn === seat, vince = v.showWinner === seat;
      const t = fila.posto(seat);
      const stato = fuori ? targhetta('Fuori', { tono: 'spento', voce: 'è uscito dal gioco' })
        : seat === v.dealer ? targhetta('Mazziere', { ico: 'mazziere', tono: 'attenzione', voce: 'Mazziere', classe: 'trv-mazziere' }) : '';
      return `<div class="trv-posto${turno ? ' turno' : ''}${vince ? ' prende' : ''}${fuori ? ' trv-fuori' : ''}${t.classe}" style="${t.stile}" data-k="trv-posto-${seat}">
        <span class="trv-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="trv-nome chi-nome">${nome(st, seat)}</span>${segniPosto(st, seat)}</span>
        <span class="trv-stato">${stato}</span>
        <div class="trv-conti-posto conti-riga">${conta('punti', v.totali[seat], puntiN(v.totali[seat]), { piccola: true })}</div>
      </div>`;
    }).join('');
    // sotto la carta il nome; sul telefono stretto la pedina sull'angolo della carta (il nome resta per la voce)
    const giocate = v.trick.map((x) => `<div class="trv-giocata">${cardHTML(x.card)}<span class="trv-pedina-giocata" aria-hidden="true">${pedina(st, x.seat)}</span><span class="trv-di">${x.seat === io ? 'Tu' : nome(st, x.seat)}</span></div>`).join('');
    return `<div class="trv trv-${v.phase} trv-n${n}${io != null ? ' da-telefono' : ''}" ${DROP_TAVOLO}>
      <div class="trv-giocatori${fila.classe}" style="${fila.stile}">${posti}</div>
      <div class="t-centro trv-centro">${info(st)}<div class="trv-giocate">${giocate}</div>${scenaAvvio(st)}${scenaAsso(st)}</div>
    </div>`;
  },

  hand(st, sel){
    const v = st.view, mio = st.legal.length > 0;
    if (v.phase === 'smazzata') return fineMano(st);
    const mano = v.hand || [];
    if (v.phase === 'sola'){
      const carte = `<div class="mano trv-mano n0"></div>`;
      if (!mio) return `${momento(`${nome(st, v.turn)} ha fatto la sola`)}${carte}`;
      const T = v.rules?.totale ?? 21;
      return `${momento('Hai fatto la sola', { turno: true, nastro: false })}<p class="trv-scelta">Vuoi togliere ${T} punti dal tuo punteggio o darne ${T} a ognuno degli altri?</p>${azioni([
        `<button class="btn" type="button" data-act="togli">Togli ${T}</button>`, `<button class="btn secondario" type="button" data-act="dai">Dai ${T}</button>`])}${carte}`;
    }
    if (!v.attivi?.[st.me.seat]) return `${momento('Sei fuori dal gioco')}<div class="mano trv-mano n0"></div>`;
    const cards = mano.map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, sel) })).join('');
    const scelta = mio && sel && mano.includes(sel) ? mosseDi(st, sel) : null;
    const frase = !mio ? (v.showWinner != null ? prende(st, v.showWinner) : v.turn != null ? tocca(st, v.turn) : unAttimo())
      : scelta && !scelta.length ? perche(st)
      : scelta && conferma() === 'due' ? 'Tocca di nuovo'
      : tuoTurno();
    return `${momento(frase, { turno: mio })}<div class="mano trv-mano n${mano.length}">${cards}</div>`;
  },

  tap(st, card, sel){
    return toccoCarta(st, card, sel);
  },
  bersagli(st, carte){
    return carte.length === 1 && mosseDi(st, carte[0]).length ? [TAVOLO] : [];
  },
  lascia(st, carte, chiave){
    const m = carte.length === 1 && chiave === TAVOLO ? unica(mosseDi(st, carte[0])) : null;
    return m ? { action: m, sel: null } : null;
  },

  act(st, name){
    const legal = st.legal || [];
    if (name === 'avanti') return legal.find((a) => a.type === 'avanti') || null;
    if (name === 'togli' || name === 'dai') return legal.find((a) => a.type === 'sola' && a.scelta === name) || null;
    return null;
  },

  result(st){
    const r = st.status.result, v = st.view, io = st.me?.seat;
    // meno punti è meglio: in testa chi ne ha meno, chi è uscito per ultimo
    const ordine = r.points.map((p, seat) => ({ p, seat })).sort((a, b) => a.p - b.p);
    const primi = r.winners.map((s) => nomeDi(st, s));
    const titolo = r.draw ? `Parità: ${primi.map(esc).join(' e ')}` : io != null && r.winners[0] === io ? 'Hai vinto' : io != null ? 'Hai perso' : vinceChi(primi);
    const righe = ordine.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.seat), mio: g.seat === io })} aria-label="${voceChi(st, [g.seat])}: ${puntiN(g.p)}"><span class="fine-chi">${chiRiga(st, [g.seat])}</span>${valoreFine(g.p, { parola: Math.abs(g.p) === 1 ? 'punto' : 'punti' })}</li>`).join('');
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2><p class="trv-nota fine-nota">Vince chi ha meno punti.</p><ol class="fine-punti">${righe}</ol>${v.summary ? dettagli('Ultima smazzata', riepilogoHTML(st)) : ''}`;
  },
};
