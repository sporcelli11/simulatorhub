// Scacchi · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): la scacchiera vista dal proprio lato (il Bianco in basso sulla TV), con sopra e sotto i due giocatori, i
// pezzi presi e l'ultima mossa scritta. Sul telefono di chi è di turno le case si toccano (data-play = nome della
// casa, «e2»): il primo tocco sceglie il pezzo e accende gli arrivi, il secondo muove. Se il pedone arriva in fondo
// si sceglie il pezzo della promozione con un pulsante. hand(): la riga di stato e «Patta», «Offri patta», «Accetta
// patta», «Abbandona». I pezzi sono disegnati da zero (sagome semplici), non copiati da un set in commercio.
// Regia del tavolo (13 §5): il momento dice anche chi è sotto scacco; «Scacco!» è un'etichetta (livello 2) al riquadro
// di chi è sotto scacco; le mosse rare («Arrocco», «Promozione a donna», «Presa al varco») sono etichette al riquadro di
// chi le ha fatte; il pezzo preso resta un attimo nella sua casa e svanisce, una volta (livello 1). Ognuna finché quella
// mossa è l'ultima. Sulla TV i giocatori stanno ai lati della scacchiera, con i pezzi presi grandi e l'ultima mossa
// scritta a parole («Cavallo in f3») oltre alla notazione (style.css). Nessuna scena per una mossa normale.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, rigaFine, chiRiga, voceChi, pedina, nomeDi, targhetta, scena } from '../../apps/hub/src/frasi.js';
import { coppaFine, unaVolta } from '../../apps/hub/src/figurine.js';
import { casa, NOMI_PEZZI, PROMOZIONI } from './rules.js';

const ABBANDONA = 'abbandona?';
const BASE = '<rect x="6" y="19.2" width="12" height="2.3" rx="1"/>';
const SAGOMA = {
  P: `<circle cx="12" cy="7.2" r="3.1"/><path d="M8.4 18.6c.2-3.6 1.7-4.6 2.2-7.6h2.8c.5 3 2 4 2.2 7.6z"/>${BASE}`,
  T: `<path d="M7 4h2.3v1.9h1.6V4h2.2v1.9h1.6V4H17v4.4l-1.6 1.4v6.2l1.4 2.6H7.2l1.4-2.6V9.8L7 8.4z"/>${BASE}`,
  A: `<circle cx="12" cy="3" r="1.2"/><path d="M12 4.2c2.6 2.2 3.9 4.2 3.9 6.2 0 1.6-.8 2.7-1.9 3.3l1.3 4.9H8.7l1.3-4.9c-1.1-.6-1.9-1.7-1.9-3.3 0-2 1.3-4 3.9-6.2z"/>${BASE}`,
  C: `<path d="M8.2 18.6c0-3.8 2.6-5.4 2.6-7.800l-2.7 1.5-1.5-2 3.6-4.9.9-2.2 1.7 1.900c3 .9 4.7 3.9 4.7 7.600v5.900z"/>${BASE}`,
  D: `<circle cx="4.6" cy="7.8" r="1.2"/><circle cx="9.4" cy="5.2" r="1.2"/><circle cx="14.6" cy="5.2" r="1.2"/><circle cx="19.4" cy="7.8" r="1.2"/><path d="M4.6 8.800l3.3 3.6 1.5-6 2.6 5.6 2.6-5.6 1.5 6 3.3-3.6-2 9.800H6.600z"/>${BASE}`,
  R: `<path d="M11.1 1.800h1.800v1.700h1.700v1.700h-1.700v1.900h-1.800V5.200H9.400V3.500h1.700z"/><path d="M12 7.600c2.2 0 5.6 1 5.6 4.4 0 2.1-1.1 3.6-1.9 6.600H8.300c-.8-3-1.9-4.5-1.9-6.6 0-3.4 3.4-4.4 5.6-4.400z"/>${BASE}`,
};
/** Un pezzo: sigla «BP», «NR»… → il disegno. evita: un pezzo sulla scacchiera, che le scene non coprono (scena.js). */
export const pezzoHTML = (sigla, extra = '', { evita = false } = {}) => (sigla ? `<svg class="sk-p sk-${sigla[0] === 'B' ? 'b' : 'n'}${extra}"${evita ? ' data-evita' : ''} viewBox="0 0 24 24" aria-hidden="true">${SAGOMA[sigla[1]] || ''}</svg>` : '');
const nomePezzo = (sigla) => `${NOMI_PEZZI[sigla[1]]} ${sigla[0] === 'B' ? 'bianco' : 'nero'}`.replace(/(donna|torre) (bianc|ner)o/, (_, p, c) => `${p} ${c}a`);
const COLORE = ['Bianco', 'Nero'];
const VALORE = { D: 5, T: 4, A: 3, C: 2, P: 1 };

const muovi = (st) => (st?.legal || []).filter((a) => a.type === 'muovi');
const ha = (st, tipo) => (st?.legal || []).some((a) => a.type === tipo);
const scelta = (sel) => (sel && typeof sel === 'object' && sel.da ? sel : null);

const MOTIVO = { matto: 'Scacco matto', abbandono: 'L’avversario ha abbandonato', stallo: 'Stallo: chi deve muovere non ha mosse', materiale: 'Nessuno può più dare scacco matto',
  accordo: 'Patta di comune accordo', ripetizione: 'Stessa posizione ripetuta tre volte', '50-mosse': '50 mosse senza prese e senza muovere pedoni',
  // FIDE 5.1.2: chi abbandona pareggia se l'altro ha solo il re (rules.js)
  'abbandono-patta': 'Chi ha abbandonato pareggia: l’avversario ha solo il re e non può dare scacco matto' };

/** Il pezzo con l'articolo, per le frasi: «il cavallo», «l’alfiere», «la torre». */
const conArticolo = (lettera) => ({ A: 'l’alfiere', T: 'la torre', D: 'la donna' }[lettera] || `il ${NOMI_PEZZI[lettera]}`);
const maiuscola = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * L'ultima mossa a parole, per chi non legge la notazione (sulla TV, accanto alla notazione): «Cavallo in f3»,
 * «Alfiere in f6, prende il cavallo», «Pedone in d6, presa al varco», «Pedone in e8, diventa donna», «Arrocco corto».
 * Solo dai campi di view.last: niente regole.
 */
export function mossaAParole(l){
  if (!l) return '';
  if (l.arrocco) return l.arrocco === 'corto' ? 'Arrocco corto' : 'Arrocco lungo';
  const dove = `${maiuscola(NOMI_PEZZI[l.pezzo[1]])} in ${l.a}`;
  if (l.varco) return `${dove}, presa al varco`;
  const presa = l.presa ? `prende ${conArticolo(l.presa[1])}` : '';
  if (l.promo) return `${dove}, ${presa ? `${presa} e ` : ''}diventa ${NOMI_PEZZI[l.promo]}`;
  return presa ? `${dove}, ${presa}` : dove;
}

/**
 * Le etichette (13 §5, livello 2) al riquadro di un giocatore: «Scacco!» se è lui sotto scacco; la mossa rara che ha
 * appena fatto («Arrocco», «Promozione a donna», «Presa al varco»). Il segno c'è finché quella mossa è l'ultima; a
 * partita finita (il matto) c'è il pannello della fine. Il nome sotto, tranne sul telefono di quel giocatore.
 */
function scenePosto(st, seat){
  const v = st.view, l = v.last, n = v.mosse.length;
  if (v.phase !== 'play') return '';
  const sotto = st.me?.seat === seat ? '' : nomeDi(st, seat);
  let out = '';
  if (l && l.posto === seat){
    const titolo = l.arrocco ? 'Arrocco' : l.promo ? `Promozione a ${NOMI_PEZZI[l.promo]}` : l.varco ? 'Presa al varco' : '';
    // la promozione con il disegno del pezzo nuovo, del colore di chi ha mosso
    const disegno = l.promo ? pezzoHTML(v.colori[seat] + l.promo) : '';
    if (titolo) out += scena({ livello: 2, titolo, sotto, disegno, chiave: `scacchi-${n}-mossa` });
  }
  if (v.scacco && v.turn === seat) out += scena({ livello: 2, titolo: 'Scacco!', sotto, chiave: `scacchi-${n}-scacco` });
  return out;
}

function giocatore(st, seat){
  const v = st.view, turno = v.turn === seat, col = v.colori[seat];
  const presi = v.presi[col].slice().sort((a, b) => (VALORE[b[1]] || 0) - (VALORE[a[1]] || 0));
  // l'ultima mossa: la notazione (telefono e TV) e, sulla TV, le parole
  const parole = v.last && v.last.posto === seat ? mossaAParole(v.last) : '';
  // una mossa di pedone semplice («Pedone in g3», notazione «g3»): sulla TV la notazione direbbe due volte la stessa casa
  const ovvia = parole && parole.endsWith(` ${v.last.scritta}`) ? ' sk-ovvia' : '';
  const ultima = parole ? `<span class="sk-mossa${ovvia}" role="img" aria-label="Ultima mossa: ${esc(parole)}, ${esc(v.last.scritta)}"><span class="sk-parole">${esc(parole)}</span><span class="sk-scritta">${esc(v.last.scritta)}</span></span>` : '';
  const offre = v.offerta === seat;
  return `<div class="sk-chi${turno ? ' turno' : ''}${offre ? ' con-offerta' : ''}" data-k="sk-chi-${seat}">
    <span class="chi">${pedina(st, seat)}<span class="chi-nome">${esc(nomeDi(st, seat))}</span></span>
    ${offre ? targhetta('Propone la patta', { tono: 'attenzione', classe: 'sk-offre' }) : ''}${ultima}
    <span class="sk-presi" role="img" aria-label="${presi.length} ${presi.length === 1 ? 'pezzo preso' : 'pezzi presi'}">${presi.map((p) => pezzoHTML(p)).join('')}</span>${scenePosto(st, seat)}
  </div>`;
}

function scacchiera(st, sel, tocchi){
  const v = st.view, io = st.me?.seat, nero = io === 1;
  const s = tocchi ? scelta(sel) : null;
  const mosse = tocchi ? muovi(st) : [];
  const partenze = new Set(mosse.map((m) => m.da));
  const arrivi = new Set(s ? mosse.filter((m) => m.da === s.da).map((m) => m.a) : []);
  const ultima = new Set(v.last ? [v.last.da, v.last.a] : []);
  const righe = [...Array(8).keys()], colonne = [...Array(8).keys()];
  if (nero) colonne.reverse(); else righe.reverse();
  let html = '';
  for (const r of righe) for (const c of colonne){
    const i = r * 8 + c, nome = casa(i), p = v.scacchiera[i];
    const cl = `sk-c ${(r + c) % 2 === 1 ? 'sk-chiara' : 'sk-scura'}${ultima.has(nome) ? ' sk-ultima' : ''}${v.scacco === nome ? ' sk-scacco' : ''}${s?.da === nome ? ' sk-scelta' : ''}${arrivi.has(nome) ? ` sk-arrivo${p ? ' sk-presa' : ''}` : ''}`;
    const voce = `${nome}${p ? `, ${nomePezzo(p)}` : ', vuota'}${v.scacco === nome ? ', sotto scacco' : ''}${arrivi.has(nome) ? ': muovi qui' : ''}`;
    // il pezzo appena preso resta un attimo nella sua casa (sopra chi l'ha preso) e svanisce, una volta (livello 1)
    const preso = v.last?.presa && v.last.presaIn === nome ? unaVolta(pezzoHTML(v.last.presa), `sk-preso-${v.mosse.length}`, { classe: 'sk-svanisce' }) : '';
    const dentro = pezzoHTML(p, '', { evita: true }) + preso;
    html += tocchi
      ? `<button type="button" class="${cl}" data-play="${nome}" data-k="sk-${nome}" aria-label="${voce}"${partenze.has(nome) || arrivi.has(nome) ? '' : ' tabindex="-1"'}>${dentro}</button>`
      : `<span class="${cl}" data-k="sk-${nome}" role="img" aria-label="${voce}">${dentro}</span>`;
  }
  return `<div class="sk-scacchiera" role="group" aria-label="Scacchiera">${html}</div>`;
}

export default {
  /** Sulla TV: «Tocca a Bruno», e «è sotto scacco» quando il suo re è sotto scacco. */
  moment(st){
    const v = st.view;
    if (v.turn == null) return '';
    return v.scacco ? `${tocca(st, v.turn)} <small>è sotto scacco</small>` : tocca(st, v.turn);
  },

  conti(){ return ''; },

  table(st, sel){
    const v = st.view, io = st.me?.seat, sopra = io === 1 ? 0 : 1;
    const tocchi = io != null && v.turn === io && sel !== ABBANDONA && !scelta(sel)?.a;
    return `<div class="sk${io != null ? ' da-telefono' : ''}">
      ${giocatore(st, sopra)}
      ${scacchiera(st, sel, tocchi)}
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
    const s = scelta(sel), col = v.colori[io];
    if (s?.a){
      return `${momento('In quale pezzo si trasforma?')}${azioni([
        ...PROMOZIONI.map((p) => `<button class="btn sk-promo" type="button" data-act="promo:${p}" aria-label="${NOMI_PEZZI[p]}">${pezzoHTML(col + p)}</button>`),
        `<button class="btn chiaro" type="button" data-act="promo-no">Annulla</button>`])}`;
    }
    const mio = v.turn === io;
    const offerta = v.offerta != null && v.offerta !== io;
    const frase = offerta ? `${nomeDi(st, v.offerta)} propone la patta`
      : !mio ? tocca(st, v.turn)
      : s ? 'Tocca la casella di arrivo'
      : v.scacco ? 'Sei sotto scacco' : 'Tocca a te';
    const colore = `<p class="sk-colore">${pezzoHTML(`${col}P`, ' sk-segno')}<span>Giochi con il ${COLORE[io]}</span></p>`;
    return `${momento(frase, { turno: mio, nastro: mio && !s })}${colore}${azioni([
      ha(st, 'accetta-patta') ? `<button class="btn" type="button" data-act="accetta-patta">Accetta la patta</button>` : '',
      ha(st, 'patta') ? `<button class="btn" type="button" data-act="patta">Chiedi la patta</button>` : '',
      ha(st, 'offri-patta') ? `<button class="btn chiaro" type="button" data-act="offri-patta">Proponi la patta</button>` : '',
      ha(st, 'abbandona') ? `<button class="btn chiaro" type="button" data-act="abbandona">Abbandona</button>` : ''])}`;
  },

  /** Tocco su una casa: sceglie il pezzo, poi l'arrivo. Con la promozione resta da scegliere il pezzo. */
  tap(st, k, sel){
    const mosse = muovi(st), s = scelta(sel);
    if (s && !s.a){
      if (s.da === k) return { sel: null };
      const buone = mosse.filter((m) => m.da === s.da && m.a === k);
      if (buone.length === 1) return { action: buone[0], sel: null };
      if (buone.length > 1) return { sel: { da: s.da, a: k } };
    }
    return mosse.some((m) => m.da === k) ? { sel: { da: k } } : { sel: null };
  },

  alzate(sel){ const s = scelta(sel); return s ? [s.da, s.a].filter(Boolean) : []; },

  act(st, name, sel){
    if (name === 'abbandona' && ha(st, 'abbandona')) return { sel: ABBANDONA };
    if (name === 'abbandona-si' && ha(st, 'abbandona')) return { action: { type: 'abbandona' }, sel: null };
    if (name === 'abbandona-no' || name === 'promo-no') return { sel: null };
    if (name.startsWith('promo:')){
      const s = scelta(sel);
      const m = s && muovi(st).find((x) => x.da === s.da && x.a === s.a && x.promo === name.slice(6));
      return m ? { action: m, sel: null } : { sel: null };
    }
    if (['patta', 'offri-patta', 'accetta-patta'].includes(name) && ha(st, name)) return { action: { type: name }, sel: null };
    return null;
  },

  result(st){
    const r = st.status.result, io = st.me?.seat, w = r.draw ? null : r.winners[0];
    const titolo = r.draw ? 'Patta' : io === w ? 'Hai vinto' : `Vince ${esc(nomeDi(st, w))}`;
    const punto = (p) => (r.points[p] === 0.5 ? '½' : String(r.points[p]));
    const riga = (p) => `<li${rigaFine({ vince: p === w, mio: p === io })} aria-label="${voceChi(st, [p])}: ${r.points[p] === 0.5 ? 'mezzo punto' : `${r.points[p]} ${r.points[p] === 1 ? 'punto' : 'punti'}`}"><span class="fine-chi">${chiRiga(st, [p])}</span><b class="fine-valore"><span class="fine-n">${punto(p)}</span></b></li>`;
    const ordine = w === 1 ? [1, 0] : [0, 1];
    // il motivo («Scacco matto», «Stallo») si legge quanto il titolo: è il fatto della partita (style.css, .sk-motivo)
    return `${r.draw ? '' : coppaFine()}<h2 class="fine-titolo">${titolo}</h2><p class="fine-nota sk-motivo">${MOTIVO[r.draw && r.motivo === 'abbandono' ? 'abbandono-patta' : r.motivo] || ''}</p><ol class="fine-punti">${ordine.map(riga).join('')}</ol>`;
  },
};
