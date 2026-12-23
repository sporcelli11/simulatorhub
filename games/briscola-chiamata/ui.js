// Briscola chiamata · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): i posti (chi ha chiamato, chi è il compagno quando si è visto, che cosa ha detto ognuno nell'asta, le carte
// prese) e al centro la chiamata, la briscola e le carte giocate. hand(): nell'asta «Passo» e i valori che puoi
// chiamare; poi i quattro semi per chi ha vinto l'asta; poi le tue carte, come nella briscola.
// Il compagno non si mostra mai prima che la carta chiamata sia uscita: l'interfaccia legge solo view.socio, che fino
// ad allora è vuoto. Pulsanti: data-act="passo", "chiama-<valore>", "chiama-2-<punti>", "seme-<seme>", "avanti".
// Regia del tavolo (13 §5): nell'asta e nella scelta del seme la chiamata in corso sta al centro, in grande («Si chiama
// il re», sotto «di Bruno»); se passano tutti, un fotogramma con tutti a «Passo» e «Passano tutti, si ridanno le carte»
// (livello 2); all'inizio del gioco «Chiama Bruno, 61 punti da fare» con la carta chiamata (livello 3); svelato il
// compagno, lui e il chiamante hanno la stessa fascia (azzurra, in alto nel posto); a fine smazzata, se la partita va
// avanti, «Chiamata riuscita» o «Chiamata fallita» (livello 3). Il mazziere ha la sua targhetta.
import { cardHTML, esc } from '../../apps/hub/src/cards.js';
import { cartaMano, toccoCarta, mosseDi, conferma, momento, tocca, prende, unAttimo, tuoTurno, perche, rigaFine, conta, pedina, valoreFine, parolaPrese, chiRiga, vinceChi, segniPosto, conSegno, voceChi, dettagli, daLeCarte, fineMano, smazzataN, targhetta, nomeDi, azioni, scena } from '../../apps/hub/src/frasi.js';
import { TAVOLO, DROP_TAVOLO, unica } from '../../apps/hub/src/arrivi.js';
import { striscia } from '../../apps/hub/src/striscia.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';
import { IT_SUIT_NAMES } from '../../packages/engine/src/cards.js';

const VALORE = ['', 'asso', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'fante', 'cavallo', 're'];
const Maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const nome = (st, seat) => esc(nomeDi(st, seat));
const seme = (s) => `<svg class="seme" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${s}"/></svg>`;
/** Una chiamata a parole: «il re», «il due a 65». */
const chiamataDetta = (o) => `${o.rank === 1 ? 'l’' : 'il '}${VALORE[o.rank]}${o.rank === 2 && o.punti > 61 ? ` a ${o.punti}` : ''}`;
const segno = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
const puntiN = (n) => `${segno(n)} ${Math.abs(n) === 1 ? 'punto' : 'punti'}`;
/** L'ultima cosa detta da un posto nell'asta di questa smazzata. */
const dettoDa = (v, seat) => { const d = v.asta.storia.filter((x) => x.seat === seat).at(-1); return d ? (d.passo ? 'Passo' : Maiuscola(chiamataDetta(d).replace(/^(il |l’)/, ''))) : ''; };

/** Lo stato di un posto in una targhetta: chi ha chiamato, il compagno quando si è visto, nell'asta che cosa ha detto. */
function badge(st, seat){
  const v = st.view;
  if (v.phase === 'asta'){
    const d = dettoDa(v, seat);
    return d ? targhetta(d, { tono: d === 'Passo' ? 'spento' : 'attenzione', voce: d === 'Passo' ? 'ha passato' : `ha chiamato ${d.toLowerCase()}` }) : '';
  }
  if (v.chiamante === seat) return targhetta('Chiama', { tono: 'attenzione', voce: 'ha vinto l’asta: è il chiamante' });
  if (v.socio === seat) return targhetta('Compagno', { tono: 'ok', voce: 'aveva la carta chiamata: è il compagno' });
  return '';
}

/** Passano tutti: nessuno è più nell'asta. Il motore ridà subito le carte, quindi succede solo nel fotogramma che lo fa
 *  vedere (frames). */
const passanoTutti = (v) => v.phase === 'asta' && v.asta.dentro.every((d) => !d);

/** La riga di che cosa si gioca: la carta chiamata, la briscola, i punti da fare. Nell'asta e nella scelta del seme, al
 *  centro e in grande, la chiamata in corso: «Si chiama il re», sotto «di Bruno» (a chi l'ha fatta «hai chiamato tu»);
 *  prima di ogni chiamata «Chi chiama?»;
 *  quando passano tutti niente (lo dice la scena). data-evita: le scene non la coprono. */
function contratto(st){
  const v = st.view;
  if (v.phase === 'asta' || v.phase === 'seme'){
    if (passanoTutti(v)) return '';
    const o = v.phase === 'seme' ? { seat: v.chiamante, rank: v.rank, punti: v.obiettivo } : v.asta.offerta;
    const testo = o ? `<b class="bc-chiamata-titolo">Si chiama ${esc(chiamataDetta(o))}</b><span class="bc-chiamata-sotto">${o.seat === st.me?.seat ? 'hai chiamato tu' : `di ${nome(st, o.seat)}`}</span>` : '<b class="bc-chiamata-titolo">Chi chiama?</b>';
    return `<div class="bc-contratto bc-chiamata" data-evita>${testo}</div>`;
  }
  // un div e non un p: dentro c'è una carta (un blocco), e il browser chiuderebbe il paragrafo prima
  return `<div class="bc-contratto" data-evita><span class="bc-voce">${cardHTML(v.chiamata, { extra: 'mini-faccia' }).replace(' data-card=', ' data-faccia=')}<span><span class="bc-extra">Carta </span>chiamata</span></span><span class="bc-voce bc-briscola">${seme(v.briscola)}<span><span class="bc-extra">Briscola: </span>${IT_SUIT_NAMES[v.briscola]}</span></span><span class="bc-voce"><b>${v.obiettivo}</b><span>punti<span class="bc-extra"> da fare</span></span></span></div>`;
}

/** All'inizio del gioco, finché nessuno ha giocato (13 §5, livello 3, una volta): «Chiama Bruno», sotto i punti da fare
 *  (view.obiettivo, quelli veri: 61 o i punti promessi), con la carta chiamata. */
function scenaChiama(st){
  const v = st.view;
  if (v.phase !== 'play' || v.trick.length || v.lastTrick || v.showWinner != null || v.chiamante == null) return '';
  return scena({ livello: 3, titolo: `Chiama ${nomeDi(st, v.chiamante)}`, sotto: `${v.obiettivo} punti da fare`, carte: [v.chiamata], chiave: `bc-${v.deal}-chiama` });
}

/** Passano tutti (13 §5, livello 2): nel fotogramma con tutti a «Passo», prima delle carte nuove (frames). */
const scenaPassano = (v) => (passanoTutti(v) ? scena({ livello: 2, titolo: 'Passano tutti', sotto: 'Si ridanno le carte', chiave: `bc-passano-${v.mano}` }) : '');

/** Com'è andata la smazzata (13 §5, livello 3), se la partita va avanti: «Chiamata riuscita» o «Chiamata fallita»; con il
 *  cappotto sotto «Cappotto: vale doppio». Lo dicono le regole (summary). A partita finita c'è il pannello della fine. */
function scenaEsito(st){
  const v = st.view, s = v.summary;
  if (v.phase !== 'smazzata' || !s) return '';
  return scena({ livello: 3, titolo: s.riuscita ? 'Chiamata riuscita' : 'Chiamata fallita', sotto: s.cappotto ? 'Cappotto: vale doppio' : '', chiave: `bc-${s.deal}-esito` });
}

/** Il conto di una smazzata: chi ha chiamato e con chi, i punti fatti, i punti di partita di ognuno. */
function riepilogoHTML(st){
  const v = st.view, s = v.summary;
  if (!s) return '';
  const solo = s.socio === s.chiamante;
  const chi = solo ? `${nome(st, s.chiamante)} da solo` : `${nome(st, s.chiamante)} e ${nome(st, s.socio)}`;
  const esito = `${chi}: <b>${s.punti}</b> punti su ${s.obiettivo}. ${s.riuscita ? 'Chiamata riuscita' : 'Chiamata fallita'}${s.cappotto ? ', con cappotto: vale doppio' : ''}.`;
  const righe = Array.from({ length: v.seats }, (_, seat) => `<tr><th scope="row">${nome(st, seat)}${seat === s.chiamante ? ' (chiama)' : seat === s.socio ? ' (compagno)' : ''}</th><td>${s.perPosto[seat]}</td><td class="${s.partita[seat] > 0 ? 'bc-piu' : 'bc-meno'}">${segno(s.partita[seat])}</td><td><b>${segno(s.totali[seat])}</b></td></tr>`).join('');
  const tabella = `<table class="bc-conti"><thead><tr><th></th><th scope="col">Punti presi</th><th scope="col">Smazzata</th><th scope="col">Totale</th></tr></thead><tbody>${righe}</tbody></table>`;
  return `<div class="bc-riepilogo"><h3 class="bc-titolo">Smazzata ${s.deal} di ${v.smazzate}</h3><p class="bc-nota">${esito}</p>${tabella}</div>`;
}

export default {
  moment(st){
    const v = st.view;
    if (v.showWinner != null) return prende(st, v.showWinner);
    if (v.phase === 'smazzata') return daLeCarte(st);
    if (v.phase === 'seme') return `${tocca(st, v.turn)} <small>sceglie la briscola</small>`;
    if (v.phase === 'asta') return v.turn != null ? `${tocca(st, v.turn)} <small>chiama o passa</small>` : '';
    return v.turn != null ? tocca(st, v.turn) : '';
  },

  /** La presa completa resta in vista un attimo, come nella briscola; anche l'ultima della partita (il tavolo resta in
   *  partita, la fine aspetta). Se passano tutti, il motore ridà subito le carte (la mano cresce, la smazzata no): prima
   *  un fotogramma con l'asta di prima e tutti a «Passo», con la scena «Passano tutti». */
  frames(prev, next){
    const pv = prev?.view, nv = next.view;
    if (pv?.phase === 'asta' && nv?.phase === 'asta' && pv.deal === nv.deal && nv.mano > pv.mano){
      const storia = [...pv.asta.storia, ...pv.asta.dentro.flatMap((d, seat) => (d ? [{ seat, passo: true }] : []))];
      const tutti = { ...next, legal: [], view: { ...pv, turn: null, asta: { ...pv.asta, dentro: pv.asta.dentro.map(() => false), storia } } };
      return [{ state: tutti, ms: 1500 }, { state: next, ms: 0 }];
    }
    const lt = nv?.lastTrick;
    if (!lt || JSON.stringify(pv?.lastTrick) === JSON.stringify(lt)) return [{ state: next, ms: 0 }];
    const shown = { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view: { ...nv, phase: 'play', trick: lt.cards, turn: null, showWinner: lt.winner } };
    return [{ state: shown, ms: 1500 }, { state: next, ms: 0 }];
  },

  avanza(st){
    const v = st.view;
    return [smazzataN(`${Math.min(v.deal, v.smazzate)} di ${v.smazzate}`)];
  },

  /** I tuoi conti nella barra: i punti di partita e le carte prese in questa smazzata. */
  conti(st){
    const v = st.view, io = st.me.seat;
    return conta('punti', segno(v.totali[io]), `${puntiN(v.totali[io])} nella partita`) + conta('prese', v.wonCounts[io], `${v.wonCounts[io]} ${parolaPrese(v.wonCounts[io])}`, { parola: parolaPrese(v.wonCounts[io]) });
  },

  table(st){
    const v = st.view, n = v.seats, io = st.me?.seat;
    if ((v.phase === 'smazzata' || v.phase === 'over') && v.summary && v.showWinner == null) return `<div class="bc bc-fine${io != null ? ' da-telefono' : ''}"><div class="bc-centro">${riepilogoHTML(st)}${scenaEsito(st)}</div></div>`;
    const seats = io == null ? Array.from({ length: n }, (_, s) => s) : Array.from({ length: n - 1 }, (_, k) => (io + 1 + k) % n);
    const fila = striscia(seats, io, n);
    const posti = seats.map((seat) => {
      const turno = v.turn === seat, vince = v.showWinner === seat, prese = v.wonCounts[seat];
      const fuori = v.phase === 'asta' && !v.asta.dentro[seat];
      // svelato il compagno, la parte di chi chiama (lui e il compagno, o lui da solo) ha la stessa fascia
      const parte = v.socio != null && (seat === v.chiamante || seat === v.socio);
      const t = fila.posto(seat);
      const mazziere = seat === v.dealer ? targhetta('Mazziere', { ico: 'mazziere', tono: 'attenzione', voce: 'Mazziere', classe: 'bc-mazziere' }) : '';
      return `<div class="bc-posto${turno ? ' turno' : ''}${vince ? ' prende' : ''}${fuori ? ' bc-fuori' : ''}${parte ? ' bc-parte' : ''}${t.classe}" style="${t.stile}" data-k="bc-posto-${seat}">
        <span class="bc-chi chi${conSegno(st, seat)}">${pedina(st, seat)}<span class="bc-nome chi-nome">${nome(st, seat)}</span>${segniPosto(st, seat)}</span>
        <span class="bc-stato">${badge(st, seat)}${mazziere}</span>
        <div class="bc-conti-posto conti-riga">${conta('prese', prese, `${prese} ${parolaPrese(prese)}`, { piccola: true, parola: parolaPrese(prese) })}${conta('punti', segno(v.totali[seat]), `${puntiN(v.totali[seat])} nella partita`, { piccola: true })}</div>
      </div>`;
    }).join('');
    const giocate = v.trick.map((x) => `<div class="bc-giocata${x.card === v.chiamata ? ' bc-la-chiamata' : ''}">${cardHTML(x.card)}<span class="bc-di">${x.seat === io ? 'Tu' : nome(st, x.seat)}</span></div>`).join('');
    // la carta chiamata è appena uscita (13 §5, livello 2): si vede chi è il compagno, o che il chiamante gioca da solo
    const esce = v.socio != null && v.trick.find((x) => x.card === v.chiamata);
    const svelato = esce ? scena({ livello: 2, titolo: v.socio === v.chiamante ? 'Da solo' : 'Compagno', sotto: io === v.socio ? '' : nomeDi(st, v.socio), figura: v.socio === v.chiamante ? '' : 'coppia', carte: [v.chiamata], chiave: `bc-${v.deal}-compagno` }) : '';
    return `<div class="bc bc-${v.phase}${io != null ? ' da-telefono' : ''}" ${DROP_TAVOLO}>
      <div class="bc-giocatori${fila.classe}" style="${fila.stile}">${posti}</div>
      <div class="t-centro bc-centro">${contratto(st)}<div class="bc-giocate">${giocate}</div>${svelato}${scenaChiama(st)}${scenaPassano(v)}</div>
    </div>`;
  },

  hand(st, sel){
    const v = st.view, mio = st.legal.length > 0;
    if (v.phase === 'smazzata') return fineMano(st);
    const mano = v.hand || [];
    if (v.phase === 'asta' || v.phase === 'seme'){
      const carte = `<div class="mano bc-mano bc-ferma n${mano.length}" role="group" aria-label="Le tue carte">${mano.map((c) => cardHTML(c)).join('')}</div>`;
      if (!mio) return `${momento(v.turn != null ? tocca(st, v.turn) : unAttimo())}${carte}`;
      if (v.phase === 'seme'){
        const semi = st.legal.filter((a) => a.type === 'seme').map((a) => `<button class="chip bc-seme" type="button" data-act="seme-${a.suit}">${seme(a.suit)}<span>${Maiuscola(IT_SUIT_NAMES[a.suit])}</span></button>`).join('');
        return `${momento(`Scegli la briscola: chiami ${chiamataDetta({ rank: v.rank, punti: v.obiettivo })}`, { turno: true, nastro: false })}<div class="bc-scelte" role="group" aria-label="Seme di briscola">${semi}</div>${carte}`;
      }
      const chiamate = st.legal.filter((a) => a.type === 'chiama');
      // dopo il due si sale con i punti: i primi due valori e due salti (di 5 e di 10), tra quelli validi
      const conPunti = chiamate.filter((a) => a.punti != null);
      const base = conPunti[0]?.punti;
      const scelte = conPunti.length ? [0, 1, 4, 9].map((k) => conPunti[k]).filter(Boolean) : chiamate;
      const chips = scelte.map((a) => (a.punti != null
        ? `<button class="chip bc-chiama" type="button" data-act="chiama-2-${a.punti}" aria-label="Chiama il due a ${a.punti} punti">Due a ${a.punti}</button>`
        : `<button class="chip bc-chiama" type="button" data-act="chiama-${a.rank}" aria-label="Chiama ${VALORE[a.rank]}">${Maiuscola(VALORE[a.rank])}</button>`)).join('');
      return `${momento(base ? 'Tocca a te: alza i punti o passa' : 'Tocca a te: chiama o passa', { turno: true, nastro: false })}<div class="bc-scelte" role="group" aria-label="Chiamate">${chips}</div>${azioni([`<button class="btn chiaro" type="button" data-act="passo">Passo</button>`])}${carte}`;
    }
    const cards = mano.map((c) => cardHTML(c, { tag: 'button', ...cartaMano(st, c, sel) })).join('');
    const scelta = mio && sel && mano.includes(sel) ? mosseDi(st, sel) : null;
    const frase = !mio ? (v.showWinner != null ? prende(st, v.showWinner) : v.turn != null ? tocca(st, v.turn) : unAttimo())
      : scelta && !scelta.length ? perche(st)
      : scelta && conferma() === 'due' ? 'Tocca di nuovo'
      : tuoTurno();
    return `${momento(frase, { turno: mio })}<div class="mano bc-mano n${mano.length}">${cards}</div>`;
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
    if (name === 'avanti' || name === 'passo') return legal.find((a) => a.type === name) || null;
    let m = /^chiama-2-(\d+)$/.exec(String(name));
    if (m) return legal.find((a) => a.type === 'chiama' && a.rank === 2 && a.punti === Number(m[1])) || null;
    m = /^chiama-(\d+)$/.exec(String(name));
    if (m) return legal.find((a) => a.type === 'chiama' && a.rank === Number(m[1]) && a.punti == null) || null;
    m = /^seme-([DCSB])$/.exec(String(name));
    if (m) return legal.find((a) => a.type === 'seme' && a.suit === m[1]) || null;
    return null;
  },

  result(st){
    const r = st.status.result, v = st.view, io = st.me?.seat;
    const ordine = r.points.map((p, seat) => ({ p, seat })).sort((a, b) => b.p - a.p);
    const primi = r.winners.map((s) => nomeDi(st, s));
    const titolo = r.draw ? `Parità: ${primi.map(esc).join(' e ')}` : io != null && r.winners[0] === io ? 'Hai vinto' : vinceChi(primi);
    const righe = ordine.map((g) => `<li${rigaFine({ vince: r.winners.includes(g.seat), mio: g.seat === io })} aria-label="${voceChi(st, [g.seat])}: ${puntiN(g.p)}"><span class="fine-chi">${chiRiga(st, [g.seat])}</span>${valoreFine(segno(g.p), { parola: Math.abs(g.p) === 1 ? 'punto' : 'punti' })}</li>`).join('');
    return `${coppaFine()}<h2 class="fine-titolo">${titolo}</h2><ol class="fine-punti">${righe}</ol>${v.summary ? dettagli('Ultima smazzata', riepilogoHTML(st)) : ''}`;
  },
};
