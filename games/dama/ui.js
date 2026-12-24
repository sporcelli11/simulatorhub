// Dama italiana · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): la damiera, vista dal proprio lato (il Bianco in basso sulla TV), con sopra e sotto i due giocatori e i
// pezzi che hanno preso. Sul telefono di chi è di turno le caselle si toccano (data-play = indice della casella):
// il primo tocco sceglie il pezzo e accende gli arrivi; il secondo muove. In una presa lunga con più strade si tocca
// una casella alla volta. hand(): la riga di stato e «Offri patta», «Accetta patta», «Abbandona».
// Regia del tavolo (13 §5): il momento dice anche che chi muove deve prendere; il pezzo preso resta un attimo nella sua
// casella e svanisce, una volta (livello 1); la presa di due o più pezzi («Presa doppia», «Presa tripla», «Presa di 4»)
// e la pedina che diventa dama («Dama!») sono etichette (livello 2) al riquadro di chi ha mosso, finché quella mossa è
// l'ultima. Sulla TV i due giocatori stanno ai lati della damiera, con i pezzi presi in fila di dischi (style.css).
// Nessuna scena per una mossa semplice: bastano le caselle d'oro dell'ultima mossa.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, conta, rigaFine, chiRiga, voceChi, pedina, nomeDi, targhetta, scena } from '../../apps/hub/src/frasi.js';
import { coppaFine, unaVolta } from '../../apps/hub/src/figurine.js';

const ABBANDONA = 'abbandona?';
const COLONNE = 'abcdefgh';
export const nomeCasa = (i) => `${COLONNE[i % 8]}${Math.floor(i / 8) + 1}`;
const NOME_PEZZO = { b: 'pedina bianca', B: 'dama bianca', n: 'pedina nera', N: 'dama nera' };
const CORONA = '<svg class="dm-corona" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17L3 8L8 12L12 5L16 12L21 8L20 17Z" fill="currentColor"/><rect x="4" y="18" width="16" height="2.4" rx="1" fill="currentColor"/></svg>';
/** Un pezzo: 'b', 'n' (pedine), 'B', 'N' (dame) → il disco. evita: un pezzo sulla damiera, che le scene non coprono
 *  (scena.js). */
export const pezzoHTML = (p, extra = '', { evita = false } = {}) => `<span class="dm-p dm-${p === 'b' || p === 'B' ? 'b' : 'n'}${p === 'B' || p === 'N' ? ' dm-dama' : ''}${extra}"${evita ? ' data-evita' : ''}>${p === 'B' || p === 'N' ? CORONA : ''}</span>`;

const muovi = (st) => (st?.legal || []).filter((a) => a.type === 'muovi');
const ha = (st, tipo) => (st?.legal || []).some((a) => a.type === tipo);
const inizia = (path, pre) => pre.every((x, i) => path[i] === x);
/** La strada scelta finora (le caselle toccate), o []. */
const strada = (sel) => (sel && typeof sel === 'object' && Array.isArray(sel.path) ? sel.path : []);
const COLORE = ['Bianco', 'Nero'];

const MOTIVO = { pezzi: 'Ha preso tutti i pezzi', blocco: 'L’avversario non può più muovere', abbandono: 'L’avversario ha abbandonato',
  accordo: 'Patta di comune accordo', ripetizione: 'Stessa posizione ripetuta tre volte', '40-mosse': '40 mosse senza prese' };

/** Il titolo di una presa di n pezzi (n ≥ 2): «Presa doppia», «Presa tripla», poi «Presa di 4». */
export const titoloPresa = (n) => (n === 2 ? 'Presa doppia' : n === 3 ? 'Presa tripla' : `Presa di ${n}`);

/**
 * Gli eventi della mossa appena fatta, al riquadro di chi l'ha fatta (13 §5, livello 2): la presa di due o più pezzi e
 * la pedina che diventa dama (con la corona). Il segno c'è finché quella mossa è l'ultima (view.last); a partita finita
 * c'è il pannello della fine. Il nome sotto, tranne sul telefono di chi ha mosso (mai «tu» nelle scene).
 */
function scenaMossa(st, seat){
  const v = st.view, l = v.last;
  if (v.phase !== 'play' || !l || l.seat !== seat) return '';
  const sotto = st.me?.seat === seat ? '' : nomeDi(st, seat);
  return (l.presi.length >= 2 ? scena({ livello: 2, titolo: titoloPresa(l.presi.length), sotto, chiave: `dama-${v.n}` }) : '')
    + (l.dama ? scena({ livello: 2, titolo: 'Dama!', sotto, icona: 'dama', chiave: `dama-${v.n}-dama` }) : '');
}

function giocatore(st, seat){
  const v = st.view, turno = v.turn === seat;
  // i pezzi presi come dischi del colore dell'altro (sulla TV; il telefono ha il conto): prima le dame, con la corona,
  // poi le pedine
  const dame = Math.min(v.presiDame?.[seat] || 0, v.presi[seat]), altro = seat === 0 ? 'n' : 'b';
  const presi = v.presi[seat] ? `<span class="dm-presi" aria-hidden="true">${pezzoHTML(altro.toUpperCase(), ' dm-preso').repeat(dame)}${pezzoHTML(altro, ' dm-preso').repeat(v.presi[seat] - dame)}</span>` : '';
  return `<div class="dm-chi${turno ? ' turno' : ''}${st.me?.seat === seat ? ' mio' : ''}" data-k="dm-chi-${seat}">
    <span class="chi">${pedina(st, seat)}<span class="chi-nome">${esc(nomeDi(st, seat))}</span></span>
    ${pezzoHTML(seat === 0 ? 'b' : 'n', ' dm-segno')}
    ${conta('prese', v.presi[seat], `${v.presi[seat]} ${v.presi[seat] === 1 ? 'pezzo preso' : 'pezzi presi'}`, { piccola: true, parola: v.presi[seat] === 1 ? 'preso' : 'presi' })}
    ${presi}${v.offerta === seat ? targhetta('Propone la patta', { tono: 'attenzione', classe: 'dm-offre' }) : ''}${scenaMossa(st, seat)}
  </div>`;
}

function damiera(st, sel, tocchi){
  const v = st.view, io = st.me?.seat, daSotto = io === 1 ? 1 : 0;
  const pre = tocchi ? strada(sel) : [];
  const mosse = tocchi ? muovi(st) : [];
  const partenze = new Set(mosse.map((m) => m.path[0]));
  const arrivi = new Set(pre.length ? mosse.filter((m) => inizia(m.path, pre) && m.path.length > pre.length).map((m) => m.path[pre.length]) : []);
  const ultima = new Set(v.last?.path || []);
  // i pezzi appena presi: il disco del colore dell'altro (con la corona se era una dama) resta nella casella e svanisce,
  // una volta (livello 1)
  const presi = new Map((v.last?.presi || []).map((k, j) => [k, !!v.last.presiDama?.[j]]));
  const preso = (k) => { const x = v.last?.seat === 0 ? 'n' : 'b'; return presi.get(k) ? x.toUpperCase() : x; };
  const righe = [...Array(8).keys()], colonne = [...Array(8).keys()];
  if (daSotto === 0) righe.reverse(); else colonne.reverse();
  let html = '';
  for (const r of righe) for (const c of colonne){
    const i = r * 8 + c, scura = (r + c) % 2 === 1, p = v.board[i];
    if (!scura){ html += '<span class="dm-c dm-chiara"></span>'; continue; }
    const cl = `dm-c dm-scura${ultima.has(i) ? ' dm-ultima' : ''}${pre.includes(i) ? ' dm-scelta' : ''}${arrivi.has(i) ? ' dm-arrivo' : ''}${!pre.length && partenze.has(i) ? ' dm-parte' : ''}`;
    const dentro = p ? pezzoHTML(p, '', { evita: true }) : presi.has(i) ? unaVolta(pezzoHTML(preso(i)), `dm-preso-${v.n}-${i}`, { classe: 'dm-svanisce' }) : '';
    const voce = `${nomeCasa(i)}${p ? `, ${NOME_PEZZO[p]}` : ', vuota'}${arrivi.has(i) ? ': muovi qui' : ''}`;
    html += tocchi
      ? `<button type="button" class="${cl}" data-play="${i}" data-k="dm-${i}" aria-label="${voce}"${partenze.has(i) || arrivi.has(i) || pre.includes(i) ? '' : ' tabindex="-1"'}>${dentro}</button>`
      : `<span class="${cl}" data-k="dm-${i}" role="img" aria-label="${voce}">${dentro}</span>`;
  }
  return `<div class="dm-damiera" role="group" aria-label="Damiera">${html}</div>`;
}

export default {
  /** Sulla TV: «Tocca a Bruno», e «deve prendere» quando chi muove ha una presa (la presa è obbligatoria). */
  moment(st){
    const v = st.view;
    if (v.turn == null) return '';
    return v.devePrendere ? `${tocca(st, v.turn)} <small>deve prendere</small>` : tocca(st, v.turn);
  },

  conti(st){
    const v = st.view, io = st.me?.seat;
    if (io == null) return '';
    return conta('prese', v.presi[io], `${v.presi[io]} pezzi presi`, { parola: v.presi[io] === 1 ? 'preso' : 'presi' });
  },

  table(st, sel){
    const v = st.view, io = st.me?.seat, sopra = io === 1 ? 0 : 1;
    const tocchi = io != null && v.turn === io && sel !== ABBANDONA;
    return `<div class="dm${io != null ? ' da-telefono' : ''}">
      ${giocatore(st, sopra)}
      ${damiera(st, sel, tocchi)}
      ${giocatore(st, 1 - sopra)}
    </div>`;
  },

  hand(st, sel){
    const v = st.view, io = st.me?.seat;
    if (io == null) return momento('Stai guardando');
    if (sel === ABBANDONA){
      return `${momento('Vuoi abbandonare la partita?')}${azioni([
        `<button class="btn" type="button" data-act="abbandona-no">Continua a giocare</button>`,
        `<button class="btn chiaro" type="button" data-act="abbandona-si">Abbandona</button>`])}`;
    }
    const mio = v.turn === io, scelto = strada(sel).length > 0;
    const offerta = v.offerta != null && v.offerta !== io;
    const frase = offerta ? `${nomeDi(st, v.offerta)} propone la patta`
      : !mio ? tocca(st, v.turn)
      : scelto ? 'Tocca la casella di arrivo'
      : v.devePrendere ? 'Devi prendere' : 'Tocca a te';
    const colore = `<p class="dm-colore">${pezzoHTML(io === 0 ? 'b' : 'n', ' dm-segno')}<span>Giochi con il ${COLORE[io]}</span></p>`;
    return `${momento(frase, { turno: mio, nastro: mio && !scelto })}${colore}${azioni([
      ha(st, 'accetta-patta') ? `<button class="btn" type="button" data-act="accetta-patta">Accetta la patta</button>` : '',
      ha(st, 'offri-patta') ? `<button class="btn chiaro" type="button" data-act="offri-patta">Proponi la patta</button>` : '',
      ha(st, 'abbandona') ? `<button class="btn chiaro" type="button" data-act="abbandona">Abbandona</button>` : ''])}`;
  },

  /** Tocco su una casella: sceglie il pezzo, poi l'arrivo (una casella alla volta nelle prese con più strade). */
  tap(st, k, sel){
    const i = Number(k), mosse = muovi(st), pre = strada(sel);
    if (pre.length){
      if (pre.at(-1) === i && pre.length === 1) return { sel: null };
      const avanti = [...pre, i];
      const buone = mosse.filter((m) => inizia(m.path, avanti));
      if (buone.length === 1) return { action: buone[0], sel: null };
      const finita = buone.find((m) => m.path.length === avanti.length);
      if (finita) return { action: finita, sel: null };
      if (buone.length > 1) return { sel: { path: avanti } };
    }
    return mosse.some((m) => m.path[0] === i) ? { sel: { path: [i] } } : { sel: null };
  },

  /** I punti alzati, per chi guida (giro di prova). */
  alzate(sel){ return strada(sel).map(String); },

  act(st, name){
    if (name === 'abbandona' && ha(st, 'abbandona')) return { sel: ABBANDONA };
    if (name === 'abbandona-si' && ha(st, 'abbandona')) return { action: { type: 'abbandona' }, sel: null };
    if (name === 'abbandona-no') return { sel: null };
    if ((name === 'offri-patta' || name === 'accetta-patta') && ha(st, name)) return { action: { type: name }, sel: null };
    return null;
  },

  result(st){
    const r = st.status.result, io = st.me?.seat, w = r.draw ? null : r.winners[0];
    const titolo = r.draw ? 'Patta' : io === w ? 'Hai vinto' : `Vince ${esc(nomeDi(st, w))}`;
    const riga = (p) => `<li${rigaFine({ vince: p === w, mio: p === io })} aria-label="${voceChi(st, [p])}: ${st.view.presi[p]} pezzi presi"><span class="fine-chi">${chiRiga(st, [p])}</span><b class="fine-valore"><span class="fine-n">${st.view.presi[p]}</span> <span class="fine-parola">presi</span></b></li>`;
    const ordine = w === 1 ? [1, 0] : [0, 1];
    return `${r.draw ? '' : coppaFine()}<h2 class="fine-titolo">${titolo}</h2><p class="fine-nota">${MOTIVO[r.motivo] || ''}</p><ol class="fine-punti">${ordine.map(riga).join('')}</ol>`;
  },
};
