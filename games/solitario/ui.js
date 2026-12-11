// Solitario · interfaccia. Non applica regole: disegna la vista ricevuta dal tavolo e propone le mosse valide.
// table(): tutto il gioco sta sul tavolo. In alto il tallone, il pozzo e le quattro basi; sotto le sette colonne.
// Sul telefono di chi gioca le carte si toccano; sulla TV e per chi guarda sono ferme.
// Tocchi: ogni punto ha una chiave (data-play). 'pozzo' la carta in cima al pozzo · 'c3:2' le ultime 2 carte della
// colonna 3 (la carta toccata e quelle sopra di lei) · 'c3:0' la colonna 3 vuota · 'bH' la base di cuori.
// Un tocco su una carta che ha una mossa sola la fa; se ne ha più di una si alza e si
// accendono i punti d'arrivo: il secondo tocco dice dove va. Il tallone è un pulsante (data-act="gira").
import { cardHTML, backHTML } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, conta, rigaFine, valoreFine, chiRiga, voceChi } from '../../apps/hub/src/frasi.js';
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
const baseVuota = (x) => `<span class="so-vuoto so-base-vuota" role="img" aria-label="base di ${FR_SUIT_NAMES[x]}, vuota"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#frs-${SEMI_DISEGNO[x]}"/></svg></span>`;

/** Il tavolo. tocchi: vero sul telefono di chi gioca. sel: la chiave alzata, o null. */
function tavolo(st, sel, tocchi){
  const v = st.view;
  const alzata = tocchi && typeof sel === 'string' && sel !== CHIUDI ? sel : null;
  const arrivi = alzata ? mosseDa(st, alzata).map((a) => a.a) : [];
  const acceso = (a) => (arrivi.includes(a) ? ' so-arrivo' : '');
  // una carta che si tocca: pulsante con la sua chiave; .gioca se da lì parte una mossa
  const carta = (c, k, extra = '') => {
    if (!tocchi) return cardHTML(c, { extra });
    const m = mosseDa(st, k).length > 0;
    return cardHTML(c, { tag: 'button', extra: `${extra}${m ? ' gioca' : ''}${alzata === k ? ' scelta' : ''}`, attrs: `type="button" data-play="${k}"` });
  };
  // tallone: il pulsante che gira le carte; finito, il segno per rigirare il pozzo (se si può ancora)
  const gira = (st.legal || []).some((a) => a.type === 'gira');
  const voceTallone = v.nelTallone ? `Tallone, ${carteN(v.nelTallone)}: gira` : v.rigira ? 'Tallone finito: rigira il pozzo' : 'Tallone finito';
  const dentro = v.nelTallone ? backHTML({ deck: 'fr52' }) : `<span class="so-vuoto${v.rigira ? ' so-rigira' : ''}">${v.rigira ? icona('giro') : ''}</span>`;
  const tallone = tocchi && gira
    ? `<button type="button" class="so-pila so-tallone" data-act="gira" aria-label="${voceTallone}">${dentro}</button>`
    : `<div class="so-pila so-tallone" role="img" aria-label="${voceTallone}">${dentro}</div>`;
  // pozzo: le ultime carte girate a ventaglio (tre al massimo), si gioca solo l'ultima
  const pz = v.pozzo, ultimo = pz.length - 1;
  const pozzo = `<div class="so-pila so-pozzo n${pz.length}${acceso('pozzo')}">${pz.length
    ? pz.map((c, i) => (i === ultimo ? carta(c, 'pozzo', 'so-cima') : cardHTML(c, { extra: 'so-sotto' }).replace(' data-card=', ' data-faccia='))).join('')
    : '<span class="so-vuoto"></span>'}</div>`;
  const basi = FR_SUITS.map((x) => {
    const n = v.basi[x];
    const dentroBase = n ? carta(`${x}${n}`, `b${x}`) : (tocchi ? `<button type="button" class="so-tocco" data-play="b${x}" tabindex="-1">${baseVuota(x)}</button>` : baseVuota(x));
    return `<div class="so-pila so-base${acceso('base')}" data-k="so-base-${x}">${dentroBase}</div>`;
  }).join('');
  const colonne = v.cols.map((col, i) => {
    const giu = backHTML({ deck: 'fr52', extra: 'so-giu' }).repeat(col.giu);
    const su = col.su.map((c, j) => carta(c, `c${i}:${col.su.length - j}`, 'so-su')).join('');
    const vuota = !col.giu && !col.su.length;
    const fondo = vuota ? (tocchi ? `<button type="button" class="so-tocco" data-play="c${i}:0" aria-label="colonna ${i + 1}, vuota"><span class="so-vuoto"></span></button>` : '<span class="so-vuoto"></span>') : '';
    return `<div class="so-col${acceso(`c${i}`)}" role="group" aria-label="colonna ${i + 1}${col.giu ? `, ${carteN(col.giu)} ${col.giu === 1 ? 'coperta' : 'coperte'}` : ''}">${fondo}${giu}${su}</div>`;
  }).join('');
  const lunga = Math.max(...v.cols.map((c) => c.giu + c.su.length));
  return `<div class="so${tocchi ? ' da-telefono' : ''}${alzata ? ' so-scelta' : ''}${lunga > 12 ? ' so-lunga' : ''}">
    <div class="so-alto"><div class="so-mazzo">${tallone}${pozzo}</div><div class="so-basi" role="group" aria-label="Le basi">${basi}</div></div>
    <div class="so-colonne">${colonne}</div>
  </div>`;
}

export default {
  moment(st){
    return st.view.turn != null ? tocca(st, 0) : '';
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
      return `${momento('Chiudi la partita senza finirla?')}${azioni([
        `<button class="btn" type="button" data-act="chiudi-no">Continua</button>`,
        `<button class="btn chiaro" type="button" data-act="chiudi-si">Chiudi</button>`])}`;
    }
    const alzata = typeof sel === 'string' && mosseDa(st, sel).length > 0;
    return `${momento(alzata ? 'Tocca dove va' : 'Tocca a te', { turno: true, nastro: !alzata })}${azioni([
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
    const titolo = r.riuscito ? "Solitario riuscito" : "Non è riuscito";
    const riga = `<li${rigaFine({ vince: r.riuscito, mio: st.me?.seat === 0 })} aria-label="${voceChi(st, [0])}: ${carteN(n)} sulle basi, su 52"><span class="fine-chi">${chiRiga(st, [0])}</span>${valoreFine(`${n} di 52`, { ico: 'prese', parola: 'sulle basi' })}</li>`;
    return `${r.riuscito ? coppaFine() : ''}<h2 class="fine-titolo">${titolo}</h2><ol class="fine-punti">${riga}</ol>`;
  },
};
