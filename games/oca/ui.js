// Gioco dell'oca · interfaccia. Non applica regole: disegna la vista e manda l'unica mossa valida («lancia»).
// Il tabellone (tabellone.js) è una sola immagine ferma; sopra ci sono due strati SVG con le stesse misure (strada.js):
// i numeri, fermi, e le pedine, che si spostano solo con transform. In mezzo alla strada, sulla TV, c'è il laghetto: lì
// cadono i dadi e lì, sempre nello stesso posto, si legge che cosa è successo. Così nessuna scritta copre una pedina.
// table(): sulla TV e sul telefono senza TV il tabellone (largo o alto); sul telefono con la TV la strada davanti alla
// propria pedina, con le due notizie che contano. hand(): i dadi, da toccare o da lanciare con il dito, e il pulsante.
// Il tiro in tre tempi (frames, da piano() di rules.js: gli stessi numeri di rules.pausa): i dadi rotolano e la pedina
// sta ferma, la pedina cammina casella per casella, poi succede la casella (l'oca, il ponte, il pozzo…). Il gesto non
// decide niente: il numero lo dà il tavolo.
import { esc } from '../../apps/hub/src/cards.js';
import { momento, tocca, azioni, rigaFine, contaParola, chiFa, chi as chiDi, chiRiga, nomeDi, voceChi, GUARDI } from '../../apps/hub/src/frasi.js';
import { dentroPedina } from '../../apps/hub/src/dati.js';
import { TAVOLO } from '../../apps/hub/src/arrivi.js';
import { CORTA } from '../../apps/hub/src/coda.js';
import { colonneFine } from '../../apps/hub/src/fuoco.js';
import { durata } from '../../apps/hub/src/motion.js';
import { unaVolta, coppaFine } from '../../apps/hub/src/figurine.js';
import { arena } from '../../apps/hub/src/arene.js';
import { ARRIVO, piano, SALTO_MS } from './rules.js';
import { LARGA, ALTA, davanti } from './strada.js';
import { DISEGNI, TINTE, CHIARO, disegnoDi, tabelloneURL, trattoSVG } from './tabellone.js';

const DADI = 'dadi';   // la sorgente del trascinamento (gesti.js)
const puoLanciare = (st) => (st.legal || []).some((a) => a.type === 'lancia');
/** «Bruno e Carla», «6, 7 o 8». */
const elenco = (voci, e = 'e') => (voci.length > 1 ? `${voci.slice(0, -1).join(', ')} ${e} ${voci.at(-1)}` : String(voci[0] ?? ''));

// ---- i pezzi, in SVG ----
const PUNTI = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** La faccia n di un dado largo 100, centrata sullo zero. */
const faccia = (n) => `<rect x="-47" y="-47" width="94" height="94" rx="20" fill="#fffdf8" stroke="#1d2320" stroke-width="5"/>${PUNTI[n].map((k) => `<circle cx="${(k % 3 - 1) * 26}" cy="${(Math.floor(k / 3) - 1) * 26}" r="9" fill="#1d2320"/>`).join('')}`;
const colore = (c) => `var(--giocatore-${((Math.max(1, c || 1) - 1) % 8) + 1})`;
/** I dadi in fila, larghi 100 l'uno, nel colore di chi li ha lanciati. chiave: rotolano una volta, a quel tiro. */
function dadi(facce, { chiave = '', tinta = '', gira = 0 } = {}){
  const uno = (n, i) => {
    const x = facce.length > 1 ? (i ? 64 : -64) : 0, g = gira * (i ? 1 : -1);
    const alone = tinta ? `<rect x="-58" y="-58" width="116" height="116" rx="28" fill="${tinta}"/>` : '';
    // mentre rotola mostra altre due facce; quella vera si vede quando si ferma
    const dentro = chiave ? `<g class="oc-altra">${faccia(n % 6 + 1)}</g><g class="oc-altra oc-altra2">${faccia((n + 2) % 6 + 1)}</g><g class="oc-vera">${faccia(n)}</g>` : faccia(n);
    return `<g transform="translate(${x} 0) rotate(${g})"><g class="oc-dado oc-dado${i + 1}">${alone}${dentro}</g></g>`;
  };
  const d = facce.map(uno).join('');
  return chiave ? unaVolta(d, chiave, { classe: 'oc-tiro', tag: 'g' }) : d;
}
/** La pedina di un posto dentro un SVG: il tondo del suo colore con l'animale (o il robot, o l'iniziale). d: il diametro. */
function pedinaG(st, seat, d){
  const p = chiDi(st, seat), r = d / 2, l = Math.round(d * (p.bot ? .66 : .84));
  let dentro = dentroPedina({ nome: p.nome, bot: p.bot, animale: p.animale });
  dentro = dentro.startsWith('<svg') ? dentro.replace('<svg ', `<svg x="${-l / 2}" y="${-l / 2}" width="${l}" height="${l}" style="width:${l}px;height:${l}px" `) : `<text class="oc-iniziale" dy=".35em" style="font-size:${Math.round(d * .6)}px">${dentro}</text>`;
  return `<circle class="oc-ombra" cy="${Math.round(d * .06)}" r="${r}"/><circle class="oc-tondo" r="${r - 1.5}" stroke-width="3" style="fill:${colore(p.colore)}"/>${dentro}`;
}
/** Il segno di chi è fermo, sulla sua pedina: quanti turni salta, o il lucchetto se aspetta un altro. */
const fermo = (f, d) => (f ? `<g class="oc-fermo" transform="translate(${Math.round(d * .36)} ${Math.round(-d * .34)}) scale(${d / 58})"><circle r="13.5"/>${f > 0 ? `<text dy=".36em">${f}</text>` : '<path d="M-6 -1H6V7H-6ZM-3.6 -1V-4A3.6 3.6 0 0 1 3.6 -4V-1"/>'}</g>` : '');

/** Le pedine sul disegno. dove(seat) → { x, y } nelle misure di f, o null se lì non si vede. */
function pedine(st, f, dove){
  const v = st.view;
  return Array.from({ length: v.seats }, (_, seat) => {
    const p = dove(seat);
    if (!p) return '';
    // chi cammina arriva su ogni casella proprio quando comincia il passo dopo; gli altri (uno scambio) volano
    const ms = v.cammina === seat ? v.passo?.ms || SALTO_MS : SALTO_MS;
    const cls = ['oc-ped', v.turn === seat && 'turno', v.cammina === seat && 'oc-cammina', v.passo?.fase === 'tappa' && v.cammina === seat && 'oc-sosta', chiDi(st, seat).assente && 'oc-assente'].filter(Boolean).join(' ');
    const corpo = pedinaG(st, seat, f.ped);
    return `<g class="${cls}" data-evita data-k="oc-p-${seat}" style="transform:translate(${p.x}px,${p.y}px);--oc-ms:${ms}ms"><circle class="oc-anello" r="${f.ped / 2 + 5}"/>${v.turn === seat ? unaVolta(corpo, `oc-turno-${v.tiri}`, { classe: 'oc-pop', tag: 'g' }) : `<g>${corpo}</g>`}${fermo(v.fermi[seat], f.ped)}</g>`;
  }).join('');
}
const numero = (c, f) => `<text class="oc-n${CHIARO.includes(c.tipo) || c.n === ARRIVO && f.giardino ? ' oc-n-chiaro' : ''}" x="${c.num.x}" y="${c.num.y}" dy=".35em"${c.tipo && c.n !== ARRIVO ? ` style="stroke:${TINTE[c.tipo]}"` : ''}>${c.n || 'Via'}</text>`;

// ---- che cosa è successo ----
const NEL = { pozzo: 'nel pozzo', prigione: 'in prigione' };
/**
 * La scritta del laghetto: { titolo, sotto, disegno, chiave }, o null. Una sola per volta. Mentre la pedina è ferma
 * sull'oca o sul ponte dice che cosa la fa ripartire, e resta finché non succede altro; quando è arrivata dice la cosa
 * più importante: arrivo, liberi tutti, scheletro, pozzo e prigione (e chi riparte), scambio, locanda, labirinto e
 * ponte, oltre la 63, il 9 al primo lancio, oca.
 */
export function scritta(st){
  const v = st.view, l = v.last;
  if (!l) return null;
  const chi = nomeDi(st, l.seat), t = l.dadi.reduce((a, b) => a + b, 0), p = v.passo;
  const di = (tipo, titolo, sotto, disegno = DISEGNI[tipo]) => ({ titolo, sotto, disegno, chiave: `oc-${l.n}-${tipo}` });
  const salto = {
    ponte: () => di('ponte', 'Ponte!', `${chi} va alla 12`), labirinto: () => di('labirinto', 'Labirinto', `${chi} torna alla 39`),
    scheletro: () => di('scheletro', 'Scheletro!', `${chi} torna al via`),
    dadi: () => di('dadi', `${Math.max(...l.dadi)} e ${Math.min(...l.dadi)}!`, `${chi} vola alla ${l.tratti[0].a}`, disegnoDi(l.tratti[0].a, 'dadi')),
  };
  if (p){
    if (p.fase === 'dadi') return null;
    if (p.fase === 'festa') return di('arrivo', `Arriva ${chi}!`, '');
    const x = p.causa;
    if (!x) return null;
    if (x.tipo === 'oca') return { ...di('oca', 'Oca!', x.a < x.da && !x.giro ? `${chi} va indietro di ${t}` : `Ancora ${t} per ${chi}`), chiave: `oc-${l.n}-oca-${x.da}` };
    return salto[x.tipo]();
  }
  if (l.effetto === 'arrivo') return di('arrivo', `Arriva ${chi}!`, '');
  if (l.liberi) return di('liberi', 'Liberi tutti!', 'Erano tutti fermi', DISEGNI.pozzo);
  if (l.effetto === 'scheletro') return salto.scheletro();
  if (NEL[l.effetto]){
    if (l.scambio?.libero) return di(l.effetto, `Riparte ${nomeDi(st, l.scambio.seat)}!`, `${chi} resta ${NEL[l.effetto]}`);
    const n = v.fermi[l.seat];
    return di(l.effetto, l.effetto === 'pozzo' ? 'Nel pozzo!' : 'In prigione!', n > 0 ? `${chi} salta ${n > 1 ? `${n} turni` : 'un turno'}` : `${chi} aspetta un altro giocatore`);
  }
  if (l.scambio) return di('scambio', 'Scambio!', `${nomeDi(st, l.scambio.seat)} ${l.scambio.a ? `va alla ${l.scambio.a}` : 'torna al via'}`);
  if (l.effetto === 'locanda') return di('locanda', 'Locanda', `${chi} salta un turno`);
  if (l.effetto) return salto[l.effetto]();
  if (l.tratti.some((x) => x.giro)) return di('indietro', 'Oltre la 63', `${chi} torna alla ${l.a}`);
  if (l.tratti[0].tipo === 'dadi') return salto.dadi();
  const oche = l.tratti.filter((x) => x.tipo === 'oca');
  if (oche.length) return { ...di('oca', 'Oca!', `${chi} arriva alla ${l.a}`), chiave: `oc-${l.n}-oca-${oche.at(-1).da}` };
  return null;
}

/** La stessa scritta in una riga, per il telefono: «Pozzo…», o dove è arrivata la pedina. Vuota mentre si muove. */
export function inRiga(st){
  const v = st.view, l = v.last;
  if (!l || v.passo) return '';
  const s = scritta(st);
  if (!s) return `${nomeDi(st, l.seat)} arriva alla ${l.a}`;
  return s.sotto ? `${s.titolo}${s.titolo.endsWith('!') ? '' : ':'} ${s.sotto}` : s.titolo;
}

/** Un nome lungo non esce dal laghetto: oltre `max` lettere la scritta si fa più piccola, quanto basta. */
const stretta = (t, max, corpo) => (t.length > max ? ` style="font-size:${Math.round(corpo * max / t.length)}px"` : '');

/** Il laghetto in mezzo alla strada: i dadi enormi mentre rotolano, poi più piccoli con la somma, e la scritta. */
function laghetto(st){
  const v = st.view, l = v.last, { x, y } = LARGA.lago;
  if (!l) return `<g class="oc-lago" transform="translate(${x} ${y})"><g class="oc-fermi">${dadi([6, 3], { gira: 8 })}</g></g>`;
  const rotola = v.passo?.fase === 'dadi', s = rotola ? null : scritta(st), t = l.dadi.reduce((a, b) => a + b, 0);
  const cx = s ? 105 : 0, cy = s ? -52 : 0, grande = rotola ? 1.75 : s ? .92 : 1.2;
  return `<g class="oc-lago" transform="translate(${x} ${y})">
    <g class="oc-lancio" data-evita data-k="oc-lancio" style="transform:translate(${cx - (rotola ? 0 : 78 * grande)}px,${cy}px) scale(${grande})">${dadi(l.dadi, { chiave: `oc-tiro-${l.n}`, tinta: colore(chiDi(st, l.seat).colore) })}</g>
    ${rotola ? '' : `<text class="oc-somma" x="${cx + 62 * grande - (l.dadi.length > 1 ? 0 : 60)}" y="${cy}" dy=".35em" role="img" aria-label="in tutto ${t}"><tspan class="oc-uguale" aria-hidden="true">=</tspan> ${t}</text>`}
    ${s ? `<g data-k="oc-scritta-${s.chiave}">${unaVolta(`<g transform="translate(-330 0) scale(2)">${s.disegno}</g>`, `${s.chiave}-dis`, { classe: 'oc-pop', tag: 'g' })}<text class="oc-titolo" x="${cx}" y="52"${stretta(s.titolo, 20, 60)}>${esc(s.titolo)}</text><text class="oc-sotto" x="${cx}" y="98"${stretta(s.sotto, 29, 40)}>${esc(s.sotto)}</text></g>` : ''}</g>`;
}

/** La forma del tabellone: larga sulla TV e sul computer, alta sul telefono in piedi. */
function forma(st){
  const w = globalThis.innerWidth, h = globalThis.innerHeight;
  if (w > 0 && h > 0) return w >= h ? LARGA : ALTA;
  return st.me?.seat != null ? ALTA : LARGA;
}
const numeri = new Map();
/** I tre strati del tabellone, tutti con le stesse misure: il disegno, i numeri, le pedine (e, sulla TV, il laghetto). */
function tabellone(st){
  const v = st.view, f = forma(st), box = `viewBox="0 0 ${f.W} ${f.H}"`;
  if (!numeri.has(f.nome)) numeri.set(f.nome, `<svg class="oc-strato oc-numeri" ${box} aria-hidden="true" style="font-size:${f.num}px">${f.caselle.slice(1).map((c) => numero(c, f)).join('')}<text class="oc-n oc-n-via" style="stroke:#d8ad84" x="${f.porta.x}" y="${f.porta.y}" dy=".35em">Via</text></svg>`);
  const voce = Array.from({ length: v.seats }, (_, seat) => `${nomeDi(st, seat)} ${v.pos[seat] ? `alla ${v.pos[seat]}` : 'al via'}`).join(', ');
  const dove = (seat) => (v.pos[seat] ? f.caselle[v.pos[seat]].ped : f.via[seat]);
  return `<div class="oc-mappa oc-${f.nome}" role="img" aria-label="Tabellone: ${esc(voce)}"><img class="oc-strato" src="${tabelloneURL(f)}" alt="" draggable="false">${numeri.get(f.nome)}
    <svg class="oc-strato oc-pedine" ${box} aria-hidden="true">${f.lago ? laghetto(st) : ''}${pedine(st, f, dove)}</svg></div>`;
}

// ---- la strada davanti (telefono con la TV) ----
/** Che cosa fa una somma, in parole; dalla notizia più importante in giù. */
const CATTIVE = [['scheletro', (n) => `Con ${n} torni al via`], ['pozzo', (n) => `Con ${n} cadi nel pozzo`], ['prigione', (n) => `Con ${n} finisci in prigione`],
  ['labirinto', (n) => `Con ${n} ti perdi e torni alla 39`], ['locanda', (n) => `Con ${n} ti fermi alla locanda`]];
const somme = (es) => elenco([...new Set(es.map((e) => (e.dadi ? elenco(e.dadi) : e.t)))].map((x) => `<b>${x}</b>`), 'o');
function buone(miei){
  const out = [], una = (tipo, es, frase) => { if (es.length) out.push({ tipo, html: frase(somme(es)) }); };
  una('arrivo', miei.filter((e) => e.effetto === 'arrivo'), (n) => `Con ${n} vinci`);
  una('dadi', miei.filter((e) => e.dadi), () => 'Con <b>6 e 3</b> voli alla 26, con <b>5 e 4</b> alla 53');
  una('oca', miei.filter((e) => e.oca && !e.effetto && !e.giro && !e.dadi), (n) => `Con ${n} voli sull’oca`);
  una('ponte', miei.filter((e) => e.effetto === 'ponte'), (n) => `Con ${n} il ponte ti porta alla 12`);
  return out;
}
function cattiva(miei){
  for (const [k, frase] of CATTIVE){ const es = miei.filter((e) => e.effetto === k); if (es.length) return { tipo: k, html: frase(somme(es)) }; }
  return null;
}
/** Le notizie per chi ha il telefono in mano, al più due: [{ tipo, html }]. Sono conti già fatti dal tavolo (view.miei,
 *  view.arrivano): qui si scelgono e si scrivono. Mai una probabilità. */
export function notizie(st){
  const v = st.view, me = st.me?.seat;
  if (me == null || v.phase !== 'play') return [];
  // mentre una pedina cammina restano le notizie di prima: quelle nuove arrivano quando si è fermata
  const pos = v.prima || v.pos, turno = v.turn ?? v.cammina;
  const arrivano = v.arrivano || [], miei = v.miei || [], di = (s) => arrivano.filter((x) => x.seat === s);
  const casa = pos[me] === 31 ? 'pozzo' : pos[me] === 52 ? 'prigione' : 'locanda';
  if (v.fermi[me]){
    const out = [], n = v.fermi[me], chi = [...new Set(arrivano.map((x) => x.seat))].sort((a, b) => (b === turno) - (a === turno));
    if (n > 0) out.push({ tipo: casa, html: n > 1 ? `Salti ancora <b>${n}</b> turni` : 'Salti <b>un turno</b>, poi riparti' });
    if (casa !== 'locanda') for (const s of chi.slice(0, 2 - out.length)) out.push({ tipo: 'scambio', html: `Ti libera ${esc(nomeDi(st, s))} con ${somme(di(s))}` });
    return out.length ? out : [{ tipo: casa, html: `Riparti quando un altro giocatore arriva alla <b>${pos[me]}</b>` }];
  }
  const out = [], loro = turno !== me && turno != null ? di(turno) : [];
  if (loro.length) out.push({ tipo: 'scambio', html: `Se ${esc(nomeDi(st, turno))} fa ${somme(loro)}, ti prende il posto: ${pos[turno] ? `vai alla ${pos[turno]}` : 'torni al via'}` });
  const bene = buone(miei);
  for (const x of [bene[0], cattiva(miei), bene[1]]) if (x && out.length < 2) out.push(x);
  return out;
}
function stradaDavanti(st){
  const v = st.view, me = st.me.seat, qui = v.pos[me];
  // mentre la propria pedina cammina la strada resta ferma, finché la pedina non ne esce
  const corto = globalThis.innerHeight < globalThis.innerWidth * 1.95;
  let f = davanti(v.prima?.[me] ?? qui, corto);
  if (qui < f.prima || qui > f.caselle.at(-1).n) f = davanti(qui, corto);
  const dove = (seat) => (v.pos[seat] === 0 && seat !== me ? null : f.caselle[v.pos[seat] - f.prima]?.ped || null);
  const righe = notizie(st);
  return `<div class="oc-notizie" aria-live="polite">${righe.map((r) => `<p class="oc-notizia"><svg viewBox="-60 -60 120 120" aria-hidden="true">${r.tipo === 'dadi' ? DISEGNI.dadi26 : DISEGNI[r.tipo]}</svg><span>${r.html}</span></p>`).join('')}</div>
    <svg class="oc-davanti" viewBox="0 0 ${f.W} ${f.H}" role="img" aria-label="Il percorso davanti a te, dalla ${f.prima || 'partenza'} alla ${f.caselle.at(-1).n}"><g data-k="oc-tratto-${f.nome}-${f.prima}">${trattoSVG(f)}<g class="oc-numeri" style="font-size:${f.num}px">${f.caselle.map((c) => numero(c, f)).join('')}</g></g>
    <g>${pedine(st, f, dove)}</g></svg>`;
}

/** I fotogrammi di una mossa (senza DOM, per le prove), da piano() di rules.js: i dadi, i passi, le soste, i voli, con
 *  gli altri fermi dov'erano; poi lo stato vero. passo: false = niente movimento (meno movimento, o non è la mossa dopo). */
export function fotogrammi(prev, next, passo = true){
  const l = next?.view?.last, pv = prev?.view;
  if (!passo || !l || !pv?.pos || pv.tiri !== l.n - 1 || pv.seats !== next.view.seats) return [{ state: next, ms: 0 }];
  let i = 0, causa = null;   // il tratto in corso: dice perché la pedina è ripartita (l'oca, il ponte…)
  const out = piano(l).flatMap((p) => {
    if (p.fase === 'tappa') causa = l.tratti[++i];
    else if (p.fase === 'salto' && !causa) causa = l.tratti[i];
    const pos = pv.pos.slice(); pos[l.seat] = p.pos;
    const view = { ...next.view, phase: 'play', turn: null, arrivato: null, pos, fermi: pv.fermi.slice(), cammina: l.seat, passo: { fase: p.fase, ms: p.ms, causa }, esiti: [], prima: pv.pos, miei: pv.miei || [], arrivano: pv.arrivano || [] };
    // la coda (coda.js) taglia a CORTA un fotogramma lungo che ne ha altri dietro: qui dadi e soste sarebbero finiti a
    // metà. Un momento lungo si divide in fotogrammi uguali più corti: sullo schermo non cambia niente, e dura il giusto
    const state = { ...next, legal: [], table: { ...next.table, phase: 'partita' }, view }, k = Math.ceil(p.ms / CORTA);
    return Array.from({ length: k }, (_, j) => ({ state, ms: Math.floor(p.ms * (j + 1) / k) - Math.floor(p.ms * j / k) }));
  });
  out.push({ state: next, ms: 0 });
  return out;
}

export default {
  /** Il tiro in tre tempi; con meno movimento (token a 0) si vede subito com'è finita. */
  frames(prev, next){ return fotogrammi(prev, next, durata('--dur-2') > 0); },

  /** Il momento della TV: chi lancia (senza il numero, finché i dadi rotolano), quanto ha fatto, poi a chi tocca. Accanto
   *  chi ha saltato il turno per arrivarci (last.saltati) o, vicino alla fine, con quanto si vince. */
  moment(st){
    const v = st.view, l = v.last;
    if (v.cammina != null && l){
      const nome = esc(nomeDi(st, v.cammina));
      return chiFa(chiDi(st, v.cammina), { testo: v.passo?.fase === 'dadi' ? `${nome} lancia` : `${nome}: ${l.dadi.reduce((a, b) => a + b, 0)}` });
    }
    if (v.turn == null) return '';
    // chi tocca adesso non si dice due volte (in due, se l'altro è nel pozzo, si salta il proprio turno e si rigioca)
    const salta = [...new Set(l?.saltati || [])].filter((s) => s !== v.turn);
    const vince = [...new Set((v.esiti || []).filter((e) => e.effetto === 'arrivo').map((e) => e.t))];
    const nota = vince.length ? `vince con ${elenco(vince, 'o')}` : salta.length ? `${esc(elenco(salta.map((s) => nomeDi(st, s))))} ${salta.length > 1 ? 'saltano' : 'salta'} il turno` : '';
    return `${tocca(st, v.turn)}${nota ? ` <small>${nota}</small>` : ''}`;
  },

  /** Nella barra del telefono: la tua casella («23 di 63»). */
  conti(st){ const c = st.view.pos[st.me.seat]; return contaParola(c, 'di 63', c ? `Casella ${c} di 63` : 'Sei al via'); },

  /** L'arena (arene.js): il cortile. L'oca saltella a ogni tiro di dadi; all'arrivo, una pioggia di piume. */
  arena(st){
    const v = st.view;
    return arena('cortile', { mossa: v.last ? v.last.n : null, grande: v.arrivato != null ? v.arrivato : null });
  },

  table(st){
    const conTv = st.me?.seat != null && st.table.tv > 0;
    return `<div class="oc${conTv ? ' oc-con-tv' : ''}"${puoLanciare(st) ? ` data-drop="${TAVOLO}"` : ''}>${conTv ? stradaDavanti(st) : tabellone(st)}</div>`;
  },

  hand(st){
    const v = st.view, seat = st.me?.seat, l = v.last;
    if (seat == null) return momento(GUARDI);
    const puoi = puoLanciare(st), quanti = v.quanti?.[seat] ?? 2, conTv = st.table.tv > 0;
    const hint = puoi ? 'Tocca a te' : v.cammina != null ? this.moment(st) : tocca(st, v.turn);
    const quadro = (dentro) => `<svg viewBox="-132 -70 264 140" aria-hidden="true">${dentro}</svg>`;
    const lancia = quanti > 1 ? 'Lancia i dadi' : 'Lancia il dado';
    // i dadi da lanciare: si toccano o si tirano verso l'alto con il dito (gesti.js); altrimenti quelli dell'ultimo tiro
    const tavola = puoi ? `<button class="oc-tira" type="button" data-trascina="${DADI}" data-act="lancia" aria-label="${lancia}">${quadro(dadi(quanti > 1 ? [6, 5] : [6], { gira: 9, tinta: colore(chiDi(st, seat).colore) }))}</button>`
      : `<div class="oc-tirati">${quadro(l ? dadi(l.dadi, { chiave: `oc-tiro-${l.n}`, tinta: colore(chiDi(st, l.seat).colore) }) : dadi([6, 5], { gira: 9 }))}</div>`;
    // chi non ha ancora mosso scopre che i dadi si lanciano; senza TV qui c'è anche la notizia più importante per te
    const mia = conTv ? '' : notizie(st)[0]?.html || '';
    const riga = !puoi ? esc(inRiga(st)) || mia : v.pos[seat] ? mia || esc(inRiga(st)) : 'Toccali, oppure fai scorrere il dito verso l’alto per lanciarli';
    const tasto = puoi ? `<button class="btn oc-lancia" type="button" data-act="lancia">${lancia}</button>` : '', testo = `<p class="oc-mano-fatto">${riga}</p>`;
    // senza TV il tabellone è qui: la mano si abbassa, con i dadi accanto al pulsante. Sul computer i dadi già tirati si
    // vedono nel laghetto, e nella mano non si ripetono
    if (!conTv) return `${momento(hint, { turno: puoi })}<div class="mano-scorre"><div class="oc-mano oc-mano-bassa${puoi ? '' : ' oc-ferma'}"><div class="oc-fila">${puoi || !forma(st).lago ? tavola : ''}${tasto ? azioni([tasto]) : testo}</div>${tasto && testo}</div></div>`;
    return `${momento(hint, { turno: puoi })}<div class="mano-scorre"><div class="oc-mano${puoi ? '' : ' oc-attesa'}">${tavola}${testo}</div></div>${puoi ? azioni([tasto]) : ''}`;
  },

  tap(){ return { sel: null }; },
  act(st, name){ return name === 'lancia' ? (st.legal || []).find((a) => a.type === 'lancia') || null : null; },
  /** I dadi si lasciano sul tavolo, o si lanciano verso l'alto: è la stessa mossa del pulsante. */
  bersagli(st, carte){ return carte.includes(DADI) && puoLanciare(st) ? [TAVOLO] : []; },
  lascia(st, carte, chiave){ return this.bersagli(st, carte).includes(chiave) ? { action: this.act(st, 'lancia'), sel: null } : null; },

  result(st){
    const r = st.status.result, me = st.me?.seat, w = r.winners[0];
    const title = me != null && w === me ? 'Hai vinto' : `Vince ${esc(nomeDi(st, w))}`;
    return `${coppaFine()}<h2 class="fine-titolo">${title}</h2>
      <ol class="fine-punti${colonneFine(r.ranking.length)}">${r.ranking.map((p) => `<li${rigaFine({ vince: p === w, mio: p === me })} aria-label="${voceChi(st, [p])}: ${r.pos[p] ? `casella ${r.pos[p]}` : 'al via'}"><span class="fine-chi">${chiRiga(st, [p])}</span><b class="fine-valore">${r.pos[p] ? `<span class="fine-parola">casella</span> <span class="fine-n">${r.pos[p]}</span>` : '<span class="fine-parola">al via</span>'}</b></li>`).join('')}</ol>`;
  },
};
