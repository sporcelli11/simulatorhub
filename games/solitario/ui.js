// Solitario · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): tutto il gioco sta sul tavolo. In alto il tallone, il pozzo e le quattro basi; sotto le sette colonne.
// Sul telefono di chi gioca le carte si toccano; sulla TV e per chi guarda sono ferme.
// Tocchi: ogni punto ha una chiave (data-play). 'pozzo' la carta in cima al pozzo · 'c3:2' le ultime 2 carte della
// colonna 3 (la carta toccata e quelle sopra di lei) · 'c3:0' la colonna 3 vuota · 'bH' la base di cuori.
// Un tocco su una carta che ha una mossa sola la fa; se ne ha più di una si alza e si
// accendono i punti d'arrivo: il secondo tocco dice dove va. Il tallone è un pulsante (data-act="gira").
// Regia del tavolo (13 §5): la frase della TV dice a che punto è il solitario (le carte sulle basi, il tallone, il
// passaggio); le carte appena mosse (view.last) hanno un anello d'oro che si spegne da solo; «Cuori completi» sulla
// base che arriva al re e «Ultimo passaggio» sul tallone (livello 2). Sulla TV tallone, pozzo e basi stanno in una
// colonna a sinistra e le carte prendono tre misure secondo la colonna più lunga.
import { cardHTML, backHTML, esc } from '../../apps/hub/src/cards.js';
import { momento, azioni, conta, rigaFine, valoreFine, chiRiga, voceChi, nomeDi, scena } from '../../apps/hub/src/frasi.js';
import { chiaveScena } from '../../apps/hub/src/scena.js';
import { icona } from '../../apps/hub/src/icone-partita.js';
import { coppaFine } from '../../apps/hub/src/figurine.js';
import { FR_SUITS, FR_SUIT_NAMES } from '../../packages/engine/src/cards.js';

const SEMI_DISEGNO = { H: 'C', Q: 'D', F: 'B', P: 'S' };
const CHIUDI = 'chiudi?';
const leggi = (k) => { const [da, n] = String(k).split(':'); return { da, n: n == null ? 1 : Number(n) }; };
/** Dove porta un tocco su questo punto, come arrivo: la sua colonna, oppure le basi. */
const arrivoDi = (k) => (k[0] === 'c' ? leggi(k).da : k[0] === 'b' ? 'base' : null);
const spostamenti = (st) => (st?.legal || []).filter((a) => a.type === 'sposta');
/** Le mosse che partono da un punto. */
const mosseDa = (st, k) => { const { da, n } = leggi(k); return n >= 1 ? spostamenti(st).filter((a) => a.da === da && a.n === n) : []; };
const carteN = (n) => (n === 1 ? '1 carta' : `${n} carte`);
/** La misura delle carte secondo la colonna più lunga (coperte comprese): fino a 9, fino a 12, di più. */
export const misuraDi = (lunga) => (lunga <= 9 ? 'so-corta' : lunga <= 12 ? 'so-media' : 'so-lunga');
/** Il nome della base completa: «Cuori completi», «Picche complete». */
const completa = (x) => `${FR_SUIT_NAMES[x][0].toUpperCase()}${FR_SUIT_NAMES[x].slice(1)} ${x === 'P' ? 'complete' : 'completi'}`;
const baseVuota = (x) => `<span class="so-vuoto so-base-vuota" role="img" aria-label="base di ${FR_SUIT_NAMES[x]}, vuota"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#frs-${SEMI_DISEGNO[x]}"/></svg></span>`;

/** Il tavolo. tocchi: vero sul telefono di chi gioca. sel: la chiave alzata, o null. */
function tavolo(st, sel, tocchi){
  const v = st.view, l = v.last || null;
  const alzata = tocchi && typeof sel === 'string' && sel !== CHIUDI ? sel : null;
  // le carte dell'ultima mossa (girate o spostate): l'anello d'oro, una volta. so-m0/so-m1 cambia a ogni mossa, così
  // l'anello riparte anche se la stessa carta si muove due volte di fila
  const mosse = new Set(l && (l.type === 'gira' || l.type === 'sposta') ? l.carte : []);
  const anello = (c) => (mosse.has(c) ? ` so-mossa so-m${l.n % 2}` : '');
  const inGioco = v.phase === 'play';
  const arrivi = alzata ? mosseDa(st, alzata).map((a) => a.a) : [];
  const acceso = (a) => (arrivi.includes(a) ? ' so-arrivo' : '');
  // una carta che si tocca: pulsante con la sua chiave; .gioca se da lì parte una mossa
  const carta = (c, k, extra = '') => {
    extra = `${extra}${anello(c)}`.trim();
    if (!tocchi) return cardHTML(c, { extra });
    const m = mosseDa(st, k).length > 0;
    return cardHTML(c, { tag: 'button', extra: `${extra}${m ? ' gioca' : ''}${alzata === k ? ' scelta' : ''}`, attrs: `type="button" data-play="${k}"` });
  };
  // tallone: il pulsante che gira le carte; finito, il segno per rigirare il pozzo (se si può ancora)
  const gira = (st.legal || []).some((a) => a.type === 'gira');
  const voceTallone = v.nelTallone ? `Tallone, ${carteN(v.nelTallone)}: gira` : v.rigira ? 'Tallone finito: rigira il pozzo' : 'Tallone finito';
  const dentro = v.nelTallone ? backHTML({ deck: 'fr52' }) : `<span class="so-vuoto${v.rigira ? ' so-rigira' : ''}">${v.rigira ? icona('giro') : ''}</span>`;
  // l'ultimo passaggio del tallone, quando il pozzo si rigira per l'ultima volta (con i passaggi contati)
  const ultimo = inGioco && v.passaggi && v.passaggio === v.passaggi && l?.type === 'rigira'
    ? scena({ livello: 2, titolo: 'Ultimo passaggio', chiave: chiaveScena('solitario', 'passaggio', v.passaggio) }) : '';
  const tallone = tocchi && gira
    ? `<button type="button" class="so-pila so-tallone" data-act="gira" aria-label="${voceTallone}">${dentro}${ultimo}</button>`
    : `<div class="so-pila so-tallone" role="img" aria-label="${voceTallone}">${dentro}${ultimo}</div>`;
  // pozzo: le ultime carte girate a ventaglio (tre al massimo), si gioca solo l'ultima
  const pz = v.pozzo, cima = pz.length - 1;
  const pozzo = `<div class="so-pila so-pozzo n${pz.length}${acceso('pozzo')}">${pz.length
    ? pz.map((c, i) => (i === cima ? carta(c, 'pozzo', 'so-cima') : cardHTML(c, { extra: `so-sotto${anello(c)}` }).replace(' data-card=', ' data-faccia='))).join('')
    : '<span class="so-vuoto"></span>'}</div>`;
  const basi = FR_SUITS.map((x) => {
    const n = v.basi[x];
    const dentroBase = n ? carta(`${x}${n}`, `b${x}`) : (tocchi ? `<button type="button" class="so-tocco" data-play="b${x}" tabindex="-1">${baseVuota(x)}</button>` : baseVuota(x));
    // il re che chiude la base del suo seme (la partita va avanti: l'ultimo re è la fine, che ha la sua schermata)
    const piena = inGioco && n === 13 && l?.type === 'sposta' && l.a === 'base' && l.carte[0] === `${x}13`
      ? scena({ livello: 2, titolo: completa(x), chiave: chiaveScena('solitario', 'base', x, l.n) }) : '';
    return `<div class="so-pila so-base${acceso('base')}" data-k="so-base-${x}">${dentroBase}${piena}</div>`;
  }).join('');
  const colonne = v.cols.map((col, i) => {
    const giu = backHTML({ deck: 'fr52', extra: 'so-giu' }).repeat(col.giu);
    const su = col.su.map((c, j) => carta(c, `c${i}:${col.su.length - j}`, 'so-su')).join('');
    const vuota = !col.giu && !col.su.length;
    const fondo = vuota ? (tocchi ? `<button type="button" class="so-tocco" data-play="c${i}:0" aria-label="colonna ${i + 1}, vuota"><span class="so-vuoto"></span></button>` : '<span class="so-vuoto"></span>') : '';
    return `<div class="so-col${acceso(`c${i}`)}" role="group" aria-label="colonna ${i + 1}${col.giu ? `, ${carteN(col.giu)} ${col.giu === 1 ? 'coperta' : 'coperte'}` : ''}">${fondo}${giu}${su}</div>`;
  }).join('');
  const lunga = Math.max(...v.cols.map((c) => c.giu + c.su.length));
  return `<div class="so ${misuraDi(lunga)}${tocchi ? ' da-telefono' : ''}${alzata ? ' so-scelta' : ''}"${tocchi ? ' data-entra=".55"' : ''}>
    <div class="so-alto"><div class="so-mazzo">${tallone}${pozzo}</div><div class="so-basi" role="group" aria-label="Le basi">${basi}</div></div>
    <div class="so-colonne">${colonne}</div>
  </div>`;
}

export default {
  /** La frase della TV: a che punto è il solitario (al posto di «Tocca ad Anna», che giocando da soli non dice niente):
   *  le carte sulle basi su 52 e, piccolo, quante carte restano nel tallone e, con i passaggi contati, quale. */
  moment(st){
    const v = st.view;
    if (v.turn == null) return '';
    const basi = v.inBase ? `${carteN(v.inBase)} su 52 sulle basi` : 'Nessuna carta sulle basi';
    const tallone = v.nelTallone ? `${carteN(v.nelTallone)} nel tallone` : 'tallone finito';
    return `${basi} <small>${tallone}${v.passaggi ? `, passaggio ${v.passaggio} di ${v.passaggi}` : ''}</small>`;
  },

  /** I conti nella barra: le carte arrivate alle basi e quelle del tallone; con i passaggi contati, a che passaggio sei. */
  conti(st){
    const v = st.view;
    return conta('prese', v.inBase, `${carteN(v.inBase)} sulle basi, su 52`, { parola: 'sulle basi' })
      + conta('mazzo', v.nelTallone, `${carteN(v.nelTallone)} nel tallone`, { parola: 'nel tallone' })
      + (v.passaggi ? conta('giro', `${v.passaggio} di ${v.passaggi}`, `Passaggio ${v.passaggio} di ${v.passaggi}`, { parola: 'passaggio', prima: true }) : '');
  },

  avanza(st){
    const v = st.view;
    return v.passaggi ? [conta('giro', `${v.passaggio} di ${v.passaggi}`, `Passaggio ${v.passaggio} di ${v.passaggi}`, { parola: 'passaggio', prima: true })] : [];
  },

  table(st, sel){
    return tavolo(st, sel, st.me?.seat != null && st.view.phase === 'play');
  },

  hand(st, sel){
    if (sel === CHIUDI){
      return `${momento('Vuoi chiudere la partita senza finirla?')}${azioni([
        `<button class="btn" type="button" data-act="chiudi-no">Continua a giocare</button>`,
        `<button class="btn chiaro" type="button" data-act="chiudi-si">Chiudi</button>`])}`;
    }
    const alzata = typeof sel === 'string' && mosseDa(st, sel).length > 0;
    return `${momento(alzata ? 'Tocca la pila di arrivo' : 'Tocca a te', { turno: true, nastro: !alzata })}${azioni([
      `<button class="btn chiaro" type="button" data-act="chiudi">Chiudi la partita</button>`])}`;
  },

  /** Tocco su un punto del tavolo: l'arrivo della carta alzata, oppure una carta da muovere. */
  tap(st, k, sel){
    const alzata = typeof sel === 'string' && sel !== CHIUDI ? sel : null;
    if (alzata && alzata !== k){
      const a = arrivoDi(k), m = a && mosseDa(st, alzata).find((x) => x.a === a);
      if (m) return { action: m, sel: null };
    }
    if (alzata === k) return { sel: null };
    const mosse = mosseDa(st, k);
    if (!mosse.length) return { sel: null };
    if (mosse.length === 1) return { action: mosse[0], sel: null };
    return { sel: k };
  },

  /** Le carte alzate, per chi guida (giro di prova). */
  alzate(sel){
    return typeof sel === 'string' && sel !== CHIUDI ? [sel] : [];
  },

  act(st, name, sel){
    const ha = (tipo) => (st.legal || []).some((a) => a.type === tipo);
    if (name === 'gira' && ha('gira')) return { action: { type: 'gira' }, sel: null };
    if (name === 'chiudi' && ha('chiudi')) return { sel: CHIUDI };
    if (name === 'chiudi-si' && ha('chiudi')) return { action: { type: 'chiudi' }, sel: null };
    if (name === 'chiudi-no') return { sel: null };
    return null;
  },

  result(st){
    const r = st.status.result, n = r.points[0];
    const titolo = r.riuscito ? "Solitario riuscito" : "Solitario non riuscito";
    // perché non è riuscito: chiusa da chi giocava, oppure finite le mosse (la partita si chiude da sola)
    const perche = r.riuscito ? '' : st.view?.chiusa
      ? (st.me?.seat === 0 ? 'Hai chiuso la partita' : `${esc(nomeDi(st, 0))} ha chiuso la partita`) : 'Non ci sono più mosse';
    const riga = `<li${rigaFine({ vince: r.riuscito, mio: st.me?.seat === 0 })} aria-label="${voceChi(st, [0])}: ${carteN(n)} sulle basi, su 52"><span class="fine-chi">${chiRiga(st, [0])}</span>${valoreFine(`${n} di 52`, { ico: 'prese', parola: 'sulle basi' })}</li>`;
    return `${r.riuscito ? coppaFine() : ''}<h2 class="fine-titolo">${titolo}</h2>${perche ? `<p class="fine-nota so-fine-nota">${perche}</p>` : ''}<ol class="fine-punti">${riga}</ol>`;
  },
};
