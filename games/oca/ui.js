// Gioco dell'oca · interfaccia. Non applica regole: disegna la vista e manda l'unica mossa valida («lancia»).
// table(): il tabellone a spirale da 63 caselle (griglia CSS 9×7, disegni SVG nostri), le pedine con animale e colore
// di ognuno, e a lato (TV) i dadi dell'ultimo tiro e la casella di ognuno. Sul telefono il tabellone c'è in piccolo solo
// se non c'è la TV; con la TV resta la fila delle caselle di ognuno. hand(): i dadi usciti, la tua casella, che cosa è
// successo in poche parole e il pulsante grande per lanciare. frames(): la pedina cammina casella per casella
// (percorso() di rules.js; i tempi sono quelli di rules.pausa), senza animazioni che non finiscono.
// Regia della TV (13 §5): una scena per tiro, la più importante (arrivo > scheletro > pozzo e prigione > scambio >
// locanda > labirinto e ponte > oltre la 63 > il 9 al primo lancio > oca), accanto alla pedina di chi ha tirato e non
// sui dadi; «Liberi tutti» quando tutti erano fermi. Accanto ai dadi la loro somma, ferma. Nel momento, chi salta il
// turno alla locanda («Tocca a Carla · Bruno salta il turno»). La pedina di turno salta una volta quando tocca a lei.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, rigaFine, contaParola, pedina, targhetta, chiFa, chi as chiDi, chiRiga, nomeDi, voceChi, GUARDI, evento } from '../../apps/hub/src/frasi.js';
import { colonneFine } from '../../apps/hub/src/fuoco.js';
import { durata } from '../../apps/hub/src/motion.js';
import { unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';
import { ARRIVO, OCHE, CASELLE, percorso, durataMossa } from './rules.js';

export const COLONNE = 9;
export const RIGHE = 7;
/** Dove sta ogni casella nella griglia: la 1 in basso a sinistra, poi la spirale gira in senso antiorario fino alla 63
 *  al centro. → SPIRALE[n] = { c, r } (da 0), per n da 1 a 63. */
export const SPIRALE = (() => {
  const out = [null], visto = new Set();
  const dir = [[1, 0], [0, -1], [-1, 0], [0, 1]];
  let c = 0, r = RIGHE - 1, d = 0;
  for (let n = 1; n <= ARRIVO; n++){
    out.push({ c, r }); visto.add(`${c},${r}`);
    const libero = (k) => { const x = c + dir[k][0], y = r + dir[k][1]; return x >= 0 && x < COLONNE && y >= 0 && y < RIGHE && !visto.has(`${x},${y}`); };
    if (!libero(d)) d = (d + 1) % 4;
    c += dir[d][0]; r += dir[d][1];
  }
  return Object.freeze(out);
})();
/** I lati di una casella che non toccano la casella prima o dopo: lì c'è il bordo della pista. */
function muri(n){
  const p = SPIRALE[n], vicini = [SPIRALE[n - 1], SPIRALE[n + 1]].filter(Boolean);
  const aperto = (dc, dr) => vicini.some((q) => q.c === p.c + dc && q.r === p.r + dr);
  return [!aperto(0, -1) && 'mt', !aperto(1, 0) && 'mr', !aperto(0, 1) && 'mb', !aperto(-1, 0) && 'ml'].filter(Boolean).join(' ');
}

// ---- i disegni (nostri, da zero): 32×32, pochi tratti, leggibili da lontano ----
const svg = (dentro, classe = '') => `<svg class="oc-dis${classe ? ` ${classe}` : ''}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${dentro}</svg>`;
const DISEGNI = {
  oca: svg('<path d="M6 22c0-5 4-7 9-7 2 0 3-1 3-3V9a4 4 0 1 1 8 0c0 1-1 2-2 2v5c0 7-4 11-10 11-5 0-8-2-8-5z" fill="#fffdf8" stroke="#1d2320" stroke-width="1.6" stroke-linejoin="round"/><path d="M26 8l4 1.2-4 1.6z" fill="#f2b33d" stroke="#1d2320" stroke-width="1.2" stroke-linejoin="round"/><circle cx="22.4" cy="8" r="1" fill="#1d2320"/><path d="M10 21c2 2 5 2 7 0" fill="none" stroke="#1d2320" stroke-width="1.4" stroke-linecap="round"/>'),
  ponte: svg('<path d="M2 24V13h4v3c2-5 6-7 10-7s8 2 10 7v-3h4v11h-5c0-4-4-7-9-7s-9 3-9 7z" fill="#e3d6bd" stroke="#1d2320" stroke-width="1.6" stroke-linejoin="round"/><path d="M2 27c3-2 5 2 8 0s5 2 8 0 5 2 8 0 3 1 4 0" fill="none" stroke="#99ccff" stroke-width="2" stroke-linecap="round"/>'),
  locanda: svg('<path d="M4 15L16 5l12 10" fill="none" stroke="#1d2320" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 14v13h18V14L16 7z" fill="#fffdf8" stroke="#1d2320" stroke-width="1.6" stroke-linejoin="round"/><path d="M14 27v-7h4v7" fill="#96302a" stroke="#1d2320" stroke-width="1.4"/><rect x="9.5" y="16" width="3.4" height="3.4" fill="#f2b33d" stroke="#1d2320" stroke-width="1.2"/><rect x="19" y="16" width="3.4" height="3.4" fill="#f2b33d" stroke="#1d2320" stroke-width="1.2"/>'),
  pozzo: svg('<path d="M6 6h20l-2 4H8z" fill="#96302a" stroke="#1d2320" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 10v9M23 10v9M16 10v6" stroke="#1d2320" stroke-width="1.8" stroke-linecap="round"/><path d="M7 19h18v8H7z" fill="#e3d6bd" stroke="#1d2320" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 23h18M13 19v4M19 19v4M10 23v4M16 23v4M22 23v4" stroke="#1d2320" stroke-width="1"/>'),
  labirinto: svg('<path d="M5 5h22v22H5V10h17v12H10v-7h7v2" fill="none" stroke="#1d2320" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter"/>'),
  prigione: svg('<rect x="5" y="5" width="22" height="22" rx="2" fill="#fffdf8" stroke="#1d2320" stroke-width="1.8"/><path d="M10.5 5v22M16 5v22M21.5 5v22M5 16h22" stroke="#1d2320" stroke-width="2.2"/>'),
  scheletro: svg('<path d="M16 4c-6 0-10 4-10 9 0 3 1 5 3 6v4h14v-4c2-1 3-3 3-6 0-5-4-9-10-9z" fill="#fffdf8" stroke="#1d2320" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="2.6" fill="#1d2320"/><circle cx="20" cy="13.5" r="2.6" fill="#1d2320"/><path d="M16 16.5l-1.4 2.6h2.8zM13 23v3M16 23v3M19 23v3" fill="#1d2320" stroke="#1d2320" stroke-width="1.4" stroke-linecap="round"/>'),
  dadi: svg('<rect x="4" y="9" width="15" height="15" rx="3" fill="#fffdf8" stroke="#1d2320" stroke-width="1.6" transform="rotate(-10 11.5 16.5)"/><rect x="15" y="11" width="13" height="13" rx="3" fill="#fffdf8" stroke="#1d2320" stroke-width="1.6" transform="rotate(12 21.5 17.5)"/><circle cx="9" cy="14" r="1.4"/><circle cx="14" cy="19" r="1.4"/><circle cx="21.5" cy="17.5" r="1.4"/>'),
  arrivo: svg('<path d="M16 3l3.8 8 8.7 1.1-6.4 6 1.7 8.7L16 22.5 8.2 26.8l1.7-8.7-6.4-6L12.2 11z" fill="#fffdf8" stroke="#1d2320" stroke-width="1.6" stroke-linejoin="round"/>'),
};
/** Il nome di una casella per chi non vede: «casella 31, pozzo». */
const NOME = { ponte: 'Ponte', locanda: 'Locanda', pozzo: 'Pozzo', labirinto: 'Labirinto', prigione: 'Prigione', scheletro: 'Scheletro', arrivo: 'Arrivo', dadi: 'Dadi', oca: 'Oca' };
const tipoDi = (n) => CASELLE[n] || (OCHE.includes(n) ? 'oca' : '');

const PUNTI = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** Un dado con la faccia n (da 1 a 6). */
export const dado = (n) => `<svg class="oc-dado" viewBox="0 0 40 40" role="img" aria-label="${n}"><rect x="2" y="2" width="36" height="36" rx="8" fill="#fffdf8" stroke="#1d2320" stroke-width="2"/>${(PUNTI[n] || []).map((k) => `<circle cx="${10 + (k % 3) * 10}" cy="${10 + Math.floor(k / 3) * 10}" r="3.4" fill="#1d2320"/>`).join('')}</svg>`;
// i dadi rotolano una volta a ogni tiro (figurine.js, unaVolta: un ridisegno non li rifà rotolare)
// somma: accanto ai dadi quanto fanno in tutto, fermo (sul tavolo della TV)
const somma = (l) => `<b class="oc-somma" role="img" aria-label="in tutto ${l.dadi[0] + l.dadi[1]}"><span class="oc-uguale" aria-hidden="true">=</span>${l.dadi[0] + l.dadi[1]}</b>`;
const dadi = (l, { conSomma = false } = {}) => (l ? `<span class="oc-dadi" data-evita data-k="oc-dadi-${l.n}">${unaVolta(`${dado(l.dadi[0])}${dado(l.dadi[1])}`, `oc-tiro-${l.n}`, { classe: 'au-dadi' })}${conSomma ? somma(l) : ''}</span>` : `<span class="oc-dadi oc-dadi-vuoti" aria-hidden="true">${DISEGNI.dadi}</span>`);
/** Un elenco di nomi: «Bruno», «Bruno e Carla», «Bruno, Carla e Dario» (testo semplice). */
const elenco = (nomi) => (nomi.length > 1 ? `${nomi.slice(0, -1).join(', ')} e ${nomi.at(-1)}` : nomi[0] || '');

/** Che cosa è successo con l'ultimo tiro, in poche parole (testo semplice; vuoto mentre la pedina cammina). */
export function fatto(st){
  const v = st.view, l = v.last;
  if (!l || v.cammina != null) return '';
  const t = l.dadi[0] + l.dadi[1], parti = [];
  if (l.tratti[0].tipo === 'dadi') parti.push(`${Math.max(...l.dadi)} e ${Math.min(...l.dadi)}: alla ${l.a}`);
  const oche = l.tratti.filter((x) => x.tipo === 'oca').length;
  if (oche) parti.push(oche > 1 ? `${oche} oche: ancora ${t} ogni volta` : `Oca: ancora ${t}`);
  if (l.tratti.some((x) => x.giro)) parti.push('Oltre la 63: torna indietro');
  const E = { ponte: 'Ponte: vai alla casella 12', locanda: 'Locanda: salta un turno', pozzo: 'Pozzo: aspetta', prigione: 'Prigione: aspetta', labirinto: 'Labirinto: torna alla casella 39', scheletro: 'Scheletro: da capo', arrivo: 'Arrivo' };
  if (l.effetto) parti.push(E[l.effetto]);
  if (l.scambio) parti.push(`${nomeDi(st, l.scambio.seat)} ${l.scambio.a ? `va alla ${l.scambio.a}` : 'torna al via'}`);
  if (l.liberi) parti.push('Tutti fermi: liberi tutti');
  return parti.join(' · ');
}

/** Lo stato di un posto: fermo alla locanda, nel pozzo, in prigione (dalla vista). */
function stato(v, seat){
  const f = v.fermi[seat];
  if (!f) return '';
  if (f > 0) return targhetta('Salta', { ico: 'clessidra', tono: 'attenzione', voce: 'alla locanda: salta un turno' });
  return targhetta(v.pos[seat] === 31 ? 'Pozzo' : 'Prigione', { tono: 'errore', voce: v.pos[seat] === 31 ? 'nel pozzo: aspetta un altro' : 'in prigione: aspetta un altro' });
}
const dove = (c) => (c ? `${c}` : 'via');

/** La scena del tiro, quando la pedina è arrivata: una per tiro, la più importante (arrivo > scheletro > pozzo e
 *  prigione > scambio > locanda > labirinto e ponte > oltre la 63 > il 9 al primo lancio > oca). L'arrivo con la
 *  bandiera e lo scheletro, che rimanda al via, sono di livello 3; gli altri etichette (livello 2). Le parole sono
 *  quelle delle caselle (fatto()). Il segno sta accanto alla pedina di chi ha tirato (tabellone()) o, senza tabellone,
 *  nella sua riga (posti()). Il tiro normale non ha scena. */
function scenaTiro(st){
  const v = st.view, l = v.last;
  if (!l || v.cammina != null) return '';
  const chi = nomeDi(st, l.seat), k = `oc-${l.n}`;
  if (l.effetto === 'arrivo') return evento('Arrivo!', k, { livello: 3, figura: 'traguardo', sotto: chi });
  if (l.effetto === 'scheletro') return evento('Scheletro!', k, { livello: 3, sotto: `${chi} torna al via` });
  if (l.effetto === 'pozzo' || l.effetto === 'prigione') return evento(NOME[l.effetto], k, { figura: 'gabbia', sotto: chi });
  if (l.scambio) return evento('Scambio', k, { icona: 'scambia', sotto: `${chi} e ${nomeDi(st, l.scambio.seat)}` });
  if (l.effetto === 'locanda') return evento('Locanda', k, { figura: 'gabbia', sotto: chi });
  if (l.effetto === 'labirinto' || l.effetto === 'ponte') return evento(NOME[l.effetto], k, { sotto: chi });
  if (l.tratti.some((x) => x.giro)) return evento('Oltre la 63', k, { sotto: chi });
  if (l.tratti[0].tipo === 'dadi') return evento(`${Math.max(...l.dadi)} e ${Math.min(...l.dadi)}`, k, { icona: 'dado', sotto: chi });
  if (l.tratti.some((x) => x.tipo === 'oca')) return evento('Oca!', k, { figura: 'oca', sotto: chi });
  return '';
}
/** Tutti erano fermi (pozzo e prigione): si liberano tutti, una volta (livello 2, accanto all'elenco dei posti). */
function scenaLiberi(st){
  const v = st.view, l = v.last;
  return l?.liberi && v.cammina == null ? evento('Liberi tutti', `oc-${l.n}-liberi`) : '';
}

/** I fotogrammi di una mossa (senza DOM, per le prove): la pedina sulle caselle del percorso, una dopo l'altra, con gli
 *  altri fermi dov'erano; poi lo stato vero. passo: false = niente movimento (meno movimento, o non è la mossa dopo). */
export function fotogrammi(prev, next, passo = true){
  const l = next?.view?.last, pv = prev?.view;
  if (!passo || !l || !pv?.pos || pv.tiri !== l.n - 1 || pv.seats !== next.view.seats) return [{ state: next, ms: 0 }];
  const caselle = percorso(l);
  if (caselle.length < 2) return [{ state: next, ms: 0 }];
  const ms = Math.round(durataMossa(l) / caselle.length);
  const out = caselle.slice(0, -1).map((c) => {
    const pos = pv.pos.slice(); pos[l.seat] = c;
    const view = { ...next.view, phase: 'play', turn: null, arrivato: null, pos, fermi: pv.fermi.slice(), cammina: l.seat };
    return { state: { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view }, ms };
  });
  out.push({ state: next, ms: 0 });
  return out;
}

/** segno: la scena del tiro, accanto alla pedina di chi ha tirato. */
function tabellone(st, segno = ''){
  const v = st.view, l = v.last;
  let caselle = '';
  for (let n = 1; n <= ARRIVO; n++){
    const p = SPIRALE[n], tipo = tipoDi(n);
    caselle += `<div class="oc-c ${muri(n)}${tipo ? ` oc-${tipo}` : n % 2 ? ' oc-d' : ''}" style="grid-column:${p.c + 1};grid-row:${p.r + 1}"><b class="oc-n">${n}</b>${tipo ? DISEGNI[tipo] : ''}</div>`;
  }
  const pedine = Array.from({ length: v.seats }, (_, seat) => {
    const c = v.pos[seat], p = SPIRALE[c];
    const dati = p ? `--c:${p.c};--r:${p.r}` : `--k:${seat};--kx:${seat % 4};--ky:${Math.floor(seat / 4)}`;
    const cls = ['oc-ped', !p && 'oc-al-via', v.turn === seat && 'turno', v.cammina === seat && 'oc-cammina', v.arrivato === seat && 'oc-vince'].filter(Boolean).join(' ');
    // la pedina di turno salta una volta quando tocca a lei (a ogni tiro un turno nuovo, anche se è ancora lei)
    const ped = v.turn === seat ? unaVolta(pedina(st, seat), `oc-turno-${v.tiri}`, { classe: 'au-salta' }) : pedina(st, seat);
    return `<span class="${cls}" data-k="oc-p-${seat}" style="${dati}">${ped}${l && l.seat === seat ? segno : ''}</span>`;
  }).join('');
  const voce = Array.from({ length: v.seats }, (_, seat) => `${nomeDi(st, seat)} ${v.pos[seat] ? `alla ${v.pos[seat]}` : 'al via'}`).join(', ');
  return `<div class="oc-via" aria-hidden="true"><span>Via</span></div>
    <div class="oc-spirale" role="img" aria-label="Tabellone: ${esc(voce)}">${caselle}<div class="oc-pedine">${pedine}</div></div>`;
}

/** La casella di ognuno, in ordine di posto: pedina, nome, numero, e se è fermo. segno: la scena del tiro nella riga di
 *  chi ha tirato, quando il tabellone non c'è (il telefono con la TV). */
function posti(st, segno = ''){
  const v = st.view, l = v.last;
  return `<ol class="oc-posti">${Array.from({ length: v.seats }, (_, seat) => `<li class="${v.turn === seat ? 'turno' : ''}${st.me?.seat === seat ? ' mio' : ''}" aria-label="${voceChi(st, [seat])}: ${v.pos[seat] ? `casella ${v.pos[seat]}` : 'al via'}">${pedina(st, seat)}<span class="oc-nome">${esc(nomeDi(st, seat))}</span>${stato(v, seat)}<b class="oc-dove">${dove(v.pos[seat])}</b>${l && l.seat === seat ? segno : ''}</li>`).join('')}</ol>`;
}

export default {
  /** La pedina cammina casella per casella; con meno movimento (token a 0) arriva subito. */
  frames(prev, next){ return fotogrammi(prev, next, durata('--dur-2') > 0); },

  /** Il momento della TV: a chi tocca, e chi ha saltato il turno alla locanda per arrivarci (last.saltati: «Tocca a
   *  Carla · Bruno salta il turno»); mentre una pedina cammina, chi ha lanciato e quanto ha fatto. */
  moment(st){
    const v = st.view;
    if (v.cammina != null && v.last) return chiFa(chiDi(st, v.cammina), { testo: `${esc(nomeDi(st, v.cammina))}: ${v.last.dadi[0] + v.last.dadi[1]}` });
    if (v.turn == null) return '';
    // chi tocca adesso non si dice due volte (in due, se l'altro è nel pozzo, si salta il proprio turno e si rigioca)
    const salta = (v.last?.saltati || []).filter((s) => s !== v.turn);
    if (!salta.length) return tocca(st, v.turn);
    return `${tocca(st, v.turn)} <small>${esc(elenco(salta.map((s) => nomeDi(st, s))))} ${salta.length > 1 ? 'saltano' : 'salta'} il turno</small>`;
  },

  /** Nella barra del telefono: la tua casella («23 di 63»). */
  conti(st){ const c = st.view.pos[st.me.seat]; return contaParola(c, 'di 63', c ? `Casella ${c} di 63` : 'Sei al via'); },

  /** L'arena (arene.js): il cortile. L'oca saltella a ogni tiro di dadi; all'arrivo, una pioggia di piume. */
  arena(st){
    const v = st.view;
    return arena('cortile', { mossa: v.last ? v.last.n : null, grande: v.arrivato != null ? v.arrivato : null });
  },

  table(st){
    const v = st.view, l = v.last;
    const conTv = st.me?.seat != null && st.table.tv > 0;
    const chiLancia = l ? `<p class="oc-chi">${chiFa(chiDi(st, l.seat))}</p>` : '';
    const f = fatto(st), segno = scenaTiro(st);
    return `<div class="oc ${v.seats > 4 ? 'oc-tanti' : 'oc-pochi'}${conTv ? ' oc-con-tv' : ''}">
      <div class="oc-lato">
        <div class="oc-tiro">${dadi(l, { conSomma: true })}${chiLancia}<p class="oc-fatto" data-evita>${esc(f)}</p></div>
        ${scenaLiberi(st)}${posti(st, conTv ? segno : '')}
      </div>
      ${conTv ? '' : tabellone(st, segno)}
    </div>`;
  },

  hand(st){
    const v = st.view, seat = st.me?.seat, l = v.last;
    if (seat == null) return momento(GUARDI);
    const puoi = (st.legal || []).some((a) => a.type === 'lancia');
    const hint = puoi ? 'Tocca a te' : v.cammina != null ? this.moment(st) : tocca(st, v.turn);
    const mio = l && l.seat === seat;
    const di = l && !mio ? `<span class="oc-di">${pedina(st, l.seat)}</span>` : '';
    const f = fatto(st);
    const corpo = `<div class="oc-mano">
      <div class="oc-mano-dadi">${di}${dadi(l)}</div>
      <p class="oc-mano-dove">${v.pos[seat] ? `Sei alla <b>${v.pos[seat]}</b>` : 'Sei al via'}${stato(v, seat)}</p>
      <p class="oc-mano-fatto">${esc(f)}</p>
    </div>`;
    const btn = puoi ? `<button class="btn oc-lancia" type="button" data-act="lancia" aria-label="Lancia i dadi">${DISEGNI.dadi}Lancia</button>` : '';
    return `${momento(hint, { turno: puoi })}<div class="mano-scorre">${corpo}</div>${azioni([btn])}`;
  },

  tap(){ return { sel: null }; },
  act(st, name){ return name === 'lancia' ? (st.legal || []).find((a) => a.type === 'lancia') || null : null; },

  result(st){
    const r = st.status.result, me = st.me?.seat, w = r.winners[0];
    const title = me != null && w === me ? 'Hai vinto' : `Vince ${esc(nomeDi(st, w))}`;
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2>
      <ol class="fine-punti${colonneFine(r.ranking.length)}">${r.ranking.map((p) => `<li${rigaFine({ vince: p === w, mio: p === me })} aria-label="${voceChi(st, [p])}: ${r.pos[p] ? `casella ${r.pos[p]}` : 'al via'}"><span class="fine-chi">${chiRiga(st, [p])}</span><b class="fine-valore">${r.pos[p] ? `<span class="fine-parola">casella</span> <span class="fine-n">${r.pos[p]}</span>` : '<span class="fine-parola">al via</span>'}</b></li>`).join('')}</ol>`;
  },
};
