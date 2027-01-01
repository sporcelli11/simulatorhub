// Regole · le regole di un gioco, più disegnate che scritte (pagina #/gioco/<id>/regole, foglio sopra il tavolo e
// «Come si gioca» nella scheda) e le scelte delle
// regole della partita (pillole del salotto e della preparazione contro il computer). Solo HTML: eventi in main.js.
// Testi in games/guide.js; le varianti vere stanno in games/<id>/rules.js (options): qui si leggono label, names,
// help, advanced, regola e when (00-direzione-creativa.md §9.1), con valori di riserva quando mancano. regola: false
// è una scelta del tavolo che non cambia le regole (nel Cucù chi gira le carte a fine mano): non conta tra le regole
// cambiate e nel foglio delle regole sta a parte.
import { GAMES } from '../../../games/index.js';
import { gameInfo, MAZZI } from '../../../games/catalog.js';
import { guida } from '../../../games/guide.js';
import { haProva } from '../../../games/prove.js';
import { cardName } from '../../../packages/engine/src/cards.js';
import { cardHTML, esc } from './cards.js';
import { ICON } from './icons.js';
import { puntoInfo } from './info.js';
import { datiHTML, giocatori, durata } from './dati.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NUMERI = { 2: 'due', 3: 'tre', 4: 'quattro', 5: 'cinque', 6: 'sei' };
const DUE = { D: 'Due di denari', C: 'Due di coppe', S: 'Due di spade', B: 'Due di bastoni' };

/** Nome di un valore: names (oggetto per valore o elenco parallelo a values), poi i nomi di riserva. */
export function optName(o, v){
  if (Array.isArray(o.names)){ const i = o.values.findIndex((x) => same(x, v)); if (i >= 0 && o.names[i] != null) return String(o.names[i]); }
  else if (o.names && Object.prototype.hasOwnProperty.call(o.names, String(v))) return String(o.names[String(v)]);
  if (v === true) return 'Sì';
  if (v === false) return 'No';
  return DUE[v] || String(v);
}
/** Etichetta di un'opzione. Rete di sicurezza «mai denaro»: un'etichetta vecchia con parole di denaro diventa quella
 *  che i motori aggiornati da PL-C scrivono già (Sette e mezzo, Mercante in fiera). */
const SENZA_DENARO = { quota: 'Gettoni che ognuno mette nei premi' };
const DENARO = /mon[e]t|sold[i]|scomm[e]ss|vinc[i]t|punt[a]t|montepr[e]mi/i;   // tra parentesi: il controllo A-9 non trova le parole qui
export const optLabel = (o, k) => { const t = o.label || o.title || k; return DENARO.test(t) ? SENZA_DENARO[k] || 'Gettoni a testa' : t; };
const seatsOk = (o, seats) => seats == null || !Array.isArray(o.when?.seats) || o.when.seats.includes(seats);
const optsOk = (o, options) => !o.when?.options || Object.entries(o.when.options).every(([k, v]) => same(options?.[k], v));
const inQuanti = (list) => list.map((n) => `in ${NUMERI[n] || n}`).join(list.length > 2 ? ', ' : ' o ').replace(/, (in \S+)$/, ' o $1');
/** Perché un'opzione ora non vale: «Vale solo in tre.», «Vale solo con «9 a testa e 4 in tavola».». */
function soloSe(rules, o, seats, options){
  if (!seatsOk(o, seats)) return `Vale solo ${inQuanti(o.when.seats)}.`;
  const [k, v] = Object.entries(o.when.options).find(([kk, vv]) => !same(options?.[kk], vv));
  const other = rules.options[k];
  return other ? `Vale solo con «${optName(other, v)}».` : 'Ora non vale.';
}
const frase = (label, name) => (/[?:]\s*$/.test(label) ? `${label} ${name}` : `${label}: ${name}`);
/** L'etichetta della scelta di base: «di solito», una parola piccola accanto al nome (niente parentesi). */
const DI_SOLITO = '<small class="di-solito">regola più comune</small>';
/** Le scelte che sono un seme (il due che si toglie in tre, Briscola): la carta piccola accanto al nome, solo per l'occhio. */
const cartaSeme = (o, v) => (o.values.every((x) => DUE[x]) ? cardHTML(`${v}2`, { tag: 'span', extra: 'carta-scelta', attrs: 'aria-hidden="true"' }) : '');

/** Le scelte predefinite di un gioco. */
export const predefinite = (rules) => Object.fromEntries(Object.entries(rules?.options || {}).map(([k, o]) => [k, o.default]));
/** L'opzione è una regola? No solo con regola: false (una scelta del tavolo, come chi gira le carte nel Cucù). */
const eRegola = (o) => o.regola !== false;
/** Le regole sono tutte quelle di base? Le scelte del tavolo (regola: false) non contano. */
export const classiche = (rules, options) => Object.entries(rules?.options || {}).every(([k, o]) => !eRegola(o) || options?.[k] === undefined || same(options[k], o.default));
/** Le regole diverse da quelle di base: [chiave, opzione]. Le scelte del tavolo non ci sono. */
const diverse = (rules, options) => Object.entries(rules?.options || {}).filter(([k, o]) => eRegola(o) && options?.[k] !== undefined && !same(options[k], o.default));
/** Le scelte del tavolo in uso (regola: false): «Torna alle regole classiche» le lascia come sono. */
export const scelteTavolo = (rules, options) => Object.fromEntries(Object.entries(options || {}).filter(([k]) => rules?.options?.[k] && !eRegola(rules.options[k])));
/** Quante regole sono cambiate (0: le classiche). */
export const regoleCambiate = (rules, options) => diverse(rules, options).length;
/** «classiche» oppure le scelte cambiate in parole. */
export function riassuntoRegole(rules, options){
  if (classiche(rules, options)) return 'classiche';
  return diverse(rules, options).map(([k, o]) => frase(optLabel(o, k), optName(o, options[k]))).join(' · ');
}
// ---- i regolamenti: modi di giocare con un nome («Di casa», «Il Morto»), scelti con un tocco (rules.regolamenti:
// { id: { nome, frase, valori } }). Il primo è quello di partenza. Ognuno riempie le stesse opzioni: quelle nominate da
// almeno un regolamento e che lui non nomina tornano al valore di base, così le regole di due modi non si mischiano.
const chiaviRegolamenti = (rules) => [...new Set(Object.values(rules?.regolamenti || {}).flatMap((r) => Object.keys(r.valori)))];
/** Le opzioni dopo aver scelto un regolamento: le scelte che nessun regolamento nomina (le vite, chi gira) restano. */
export function conRegolamento(rules, options, id){
  const r = rules?.regolamenti?.[id];
  if (!r) return { ...(options || {}) };
  return { ...(options || {}), ...Object.fromEntries(chiaviRegolamenti(rules).map((k) => [k, k in r.valori ? r.valori[k] : rules.options[k].default])) };
}
/** Il regolamento in uso → { id, nome, frase, primo } oppure null (il gioco non ne ha, o qualcuno ha cambiato una regola). */
export function regolamentoInUso(rules, options){
  const tutte = { ...predefinite(rules), ...(options || {}) };
  const i = Object.entries(rules?.regolamenti || {}).findIndex(([id]) => { const o = conRegolamento(rules, {}, id); return Object.keys(o).every((k) => same(o[k], tutte[k])); });
  if (i < 0) return null;
  const [id, r] = Object.entries(rules.regolamenti)[i];
  return { id, nome: r.nome, frase: r.frase, primo: i === 0 };
}
/** Il nome da scrivere accanto al gioco durante la partita: solo se non è quello di partenza. */
export const nomeRegolamento = (rules, options) => { const r = regolamentoInUso(rules, options); return r && !r.primo ? r.nome : ''; };
/** Oltre al regolamento scelto, qualcuno ha cambiato altre regole? */
export const regoleRitoccate = (rules, options) => {
  if (!rules?.regolamenti) return !classiche(rules, { ...predefinite(rules), ...(options || {}) });
  const r = regolamentoInUso(rules, options), sue = chiaviRegolamenti(rules);
  return !r || diverse(rules, options).some(([k]) => !sue.includes(k));
};
/** La riga del salotto: il regolamento in uso e quello che viene dopo (un tocco passa al prossimo). */
export function rigaRegolamento(rules, options){
  const id = Object.keys(rules?.regolamenti || {});
  if (id.length < 2) return null;
  const r = regolamentoInUso(rules, options);
  return { nome: r?.nome || 'Le vostre regole', frase: r?.frase || '', prossimo: id[(id.indexOf(r?.id) + 1) % id.length] };
}
/** Le schede dei regolamenti in cima alle scelte: il nome e che cosa cambia, una sola scelta. */
function regolamentiHTML(rules, options){
  const uso = regolamentoInUso(rules, options)?.id;
  return Object.keys(rules?.regolamenti || {}).length < 2 ? '' : `<fieldset class="opzione" data-k="opt-regolamento"><legend><span>Come volete giocare?</span></legend>
    <div class="regolamenti" role="radiogroup" aria-label="Regolamento">${Object.entries(rules.regolamenti).map(([id, r]) => `<button type="button" class="regolamento" role="radio" aria-checked="${id === uso}" data-act="regolamento" data-val="${esc(id)}"><b>${esc(r.nome)}</b><span>${esc(r.frase)}</span></button>`).join('')}</div>
    ${uso ? '' : '<p class="nota">Avete cambiato alcune regole: sono qui sotto, in «Altre regole».</p>'}</fieldset>`;
}

/** Solo le opzioni note, con valori ammessi (il server rifiuta il resto). */
export function opzioniValide(rules, options){
  const out = {};
  for (const [k, v] of Object.entries(options || {})){ const o = rules?.options?.[k]; if (o && o.values.some((x) => same(x, v))) out[k] = v; }
  return out;
}

/** Le scelte di base del gioco che valgono adesso (non «Altre regole»), per le etichette sul tavolo prima del via
 *  (brief del 09/12: la partita si prepara in vista, le scelte avanzate restano nel foglio). Per ognuna: la chiave,
 *  la domanda, il nome del valore in uso e il valore che viene dopo (un tocco passa al prossimo, dall'ultimo al primo). */
export function scelteBase(rules, options, { seats = null } = {}){
  options = { ...predefinite(rules), ...(options || {}) };
  return Object.entries(rules?.options || {}).filter(([, o]) => !o.advanced && seatsOk(o, seats) && optsOk(o, options) && o.values.length > 1).map(([k, o]) => {
    const i = Math.max(0, o.values.findIndex((v) => same(v, options[k])));
    return { k, label: optLabel(o, k), nome: optName(o, o.values[i]), prossimo: o.values[(i + 1) % o.values.length], ...(o.vetrina ? { riga: o.vetrina === 'riga', vetrina: o.values.map((v) => ({ v, nome: optName(o, v), scelta: same(v, o.values[i]) })) } : {}) };
  });
}

/** Le scelte in vetrina diverse da quelle di partenza («Storia · Difficile» nel Quiz), da scrivere accanto al gioco; '' se nessuna. */
export function nomeVetrina(rules, options){
  return Object.entries(rules?.options || {}).filter(([k, o]) => o.vetrina && options?.[k] !== undefined && !same(options[k], o.default) && o.values.some((v) => same(v, options[k])))
    .map(([k, o]) => optName(o, options[k])).join(' · ');
}
/** Il nome da scrivere accanto al gioco prima del via e nell'intro: il regolamento («Il Morto») o la scelta in vetrina. */
export const modoScelto = (rules, options) => nomeRegolamento(rules, options) || nomeVetrina(rules, options);

/**
 * Le scelte delle regole come pulsanti (04 §3.10): in alto le base, sotto «Altre regole» (advanced), il predefinito
 * segnato «di solito», la frase di help; quelle che non valgono per i posti o per un'altra scelta: le base non si
 * mostrano, le avanzate restano spente con il motivo. options: scelte in uso; seats: persone al tavolo (o posti scelti).
 */
export function opzioniHTML(rules, options, { seats = null } = {}){
  options = { ...predefinite(rules), ...(options || {}) };   // le condizioni «when» si leggono sulle scelte complete
  const all = Object.entries(rules?.options || {}).map(([k, o]) => ({ k, o, ok: seatsOk(o, seats) && optsOk(o, options) }));
  const base = all.filter((x) => !x.o.advanced && x.ok), adv = all.filter((x) => x.o.advanced);
  const group = ({ k, o, ok }) => {
    const cur = options?.[k] === undefined ? o.default : options[k];
    return `<fieldset class="opzione ${ok ? '' : 'spenta'}" data-k="opt-${k}"><legend><span>${esc(optLabel(o, k))}</span>${puntoInfo(o.help, { di: optLabel(o, k) })}</legend>
      <div class="pillole" role="radiogroup" aria-label="${esc(optLabel(o, k))}">${o.values.map((v) => `<button type="button" class="pillola" role="radio" aria-checked="${same(cur, v)}" data-opt="${esc(k)}" data-val="${esc(JSON.stringify(v))}" ${ok ? '' : 'disabled'}>${cartaSeme(o, v)}<span>${esc(optName(o, v))}</span>${same(v, o.default) ? DI_SOLITO : ''}</button>`).join('')}</div>
      ${ok ? '' : `<p class="nota">${esc(soloSe(rules, o, seats, options))}</p>`}</fieldset>`;
  };
  if (!all.length) return '<p class="nota">Non ci sono varianti tra cui scegliere.</p>';
  return `<div class="opzioni">${regolamentiHTML(rules, options)}${base.map(group).join('')}
    ${adv.length ? `<details class="altre-regole" data-k="altre-regole"><summary>Altre regole (${adv.length})</summary>${adv.map(group).join('')}</details>` : ''}
    ${classiche(rules, options) ? '' : '<button class="btn testo" type="button" data-act="regole-classiche">Torna alle regole classiche</button>'}</div>`;
}

/** Il ritmo del tavolo (01-voce-degli-utenti.md §6.1, voce 28; P12): non è una regola del gioco (sta in table.ritmo,
 *  non nelle options) ma si sceglie insieme alle regole, prima della partita, con le stesse pillole. «Calmo» raddoppia
 *  le attese del computer (services/table/src/table.js, RITMI), le pause delle prese e il tempo in vista delle scene
 *  (coda.js, scena.js). */
export const RITMO_NOTA = 'Con il ritmo calmo il computer aspetta il doppio, e prese e annunci si vedono più a lungo.';
/** Le pillole del ritmo, per il capotavola nel foglio delle regole (data-act="ritmo", main.js). */
export function ritmoHTML(ritmo = 'normale'){
  const pill = (v, nome) => `<button type="button" class="pillola" role="radio" aria-checked="${ritmo === v}" data-act="ritmo" data-val="${v}"><span>${nome}</span>${v === 'normale' ? DI_SOLITO : ''}</button>`;
  return `<fieldset class="opzione" data-k="opt-ritmo"><legend><span>Ritmo</span>${puntoInfo(RITMO_NOTA, { di: 'Ritmo' })}</legend>
    <div class="pillole" role="radiogroup" aria-label="Ritmo">${pill('normale', 'Normale')}${pill('calmo', 'Calmo')}</div></fieldset>`;
}

/** Il tempo per mossa (fase 10; services/table/src/table.js, TEMPI_MOSSA): come il ritmo non è una regola del gioco,
 *  lo sceglie il capotavola prima della partita. Spento per base. data-act="tempo", main.js. */
export const TEMPO_NOTA = 'Se il tempo scade, il computer fa una mossa al posto tuo. Al turno successivo giocherai di nuovo tu.';
export const TEMPO_NOMI = Object.freeze({ 0: 'Nessun limite di tempo', 30: '30 secondi', 60: '1 minuto' });
export function tempoHTML(tempo = 0, { aperto = false } = {}){
  const pill = (v) => `<button type="button" class="pillola" role="radio" aria-checked="${tempo === v}" data-act="tempo" data-val="${v}"><span>${TEMPO_NOMI[v]}</span>${v === 0 ? DI_SOLITO : ''}</button>`;
  return `<fieldset class="opzione" data-k="opt-tempo"><legend><span>Tempo per mossa</span>${puntoInfo(TEMPO_NOTA, { di: 'Tempo per mossa' })}</legend>
    <div class="pillole" role="radiogroup" aria-label="Tempo per mossa">${aperto ? '' : pill(0)}${pill(30)}${pill(60)}</div></fieldset>`;
}

/** Computer al posto di chi manca (G13; services/table/src/table.js, table.sostituto): come il ritmo non è una regola
 *  del gioco, la sceglie il capotavola prima della partita. Spenta per base («Aspettiamo»). data-act="sostituto",
 *  main.js. */
export const SOSTITUTO_NOTA = 'Chi si ricollega torna subito al suo posto.';
export function sostitutoHTML(si = false){
  const pill = (v, nome) => `<button type="button" class="pillola" role="radio" aria-checked="${si === v}" data-act="sostituto" data-val="${v ? 'si' : 'no'}"><span>${nome}</span>${v ? '' : DI_SOLITO}</button>`;
  return `<fieldset class="opzione" data-k="opt-sostituto"><legend><span>Se qualcuno si scollega</span>${puntoInfo(SOSTITUTO_NOTA, { di: 'Se qualcuno si scollega' })}</legend>
    <div class="pillole" role="radiogroup" aria-label="Se qualcuno si scollega">${pill(false, 'Aspettiamo')}${pill(true, 'Dopo un minuto gioca il computer')}</div></fieldset>`;
}

// le carte in ordine di forza o di valore, disegnate con il mazzo scelto (solo dove aiuta)
const FILA = {
  briscola: ['S1', 'S3', 'S10', 'S9', 'S8', 'S7', 'S6', 'S5', 'S4', 'S2'],
  tressette: ['S3', 'S2', 'S1', 'S10', 'S9', 'S8', 'S7', 'S6', 'S5', 'S4'],
  scopa: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'],
  scopone: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'],
  'scopa-15': ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'],
  cirulla: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'],
  traversone: ['S3', 'S2', 'S1', 'S10', 'S9', 'S8', 'S7', 'S6', 'S5', 'S4'],
  cucu: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10'],
  trentuno: ['C1', 'C10', 'C9', 'C8', 'C7', 'C6', 'C5', 'C4', 'C3', 'C2'],
};

/** Una riga in ogni foglio delle regole dei giochi con il computer (01-voce-degli-utenti.md §6.1, voce 10; schema P01:
 *  «il computer vede le mie carte»). È vero nel codice: il tavolo dà al computer la stessa vista che darebbe a un
 *  telefono al suo posto e le mosse valide di quel posto (services/table/src/table.js, tick; la prova è in
 *  test/hub/muri.test.mjs, anche nella Briscola in quattro). Non «solo le sue carte»: nella Briscola in quattro, finito il
 *  mazzo, i compagni vedono le carte l'uno dell'altro (carteDelCompagno, Sì di solito), e così anche il computer
 *  compagno. Scritta qui una volta per tutti i giochi, nella pagina delle regole e nel foglio al tavolo. */
export const RIGA_COMPUTER = 'Il computer vede solo quello che vedresti tu e fa solo le mosse che le regole permettono.';

/** Testo di una regola: sicuro, con «**parola**» in grassetto (si usa poco: la cosa che non si deve perdere). */
const forte = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const elenco = (list, tag = 'ul', cls = 'elenco') => (list?.length ? `<${tag} class="${cls}">${list.map((t) => `<li>${forte(t)}</li>`).join('')}</${tag}>` : '');

// ---------- i pezzi disegnati: carte vere, caselle, tacche ----------
/** Una fila di carte vere (codici del motore), disegnate con il mazzo scelto; da 6 in su si stringono. presi: quelle
 *  da cerchiare (la presa, la coppia che si scarta). */
const filaHTML = (carte, presi = []) => `<span class="esempio-fila${carte.length >= 6 ? ' fitta' : ''}">${carte.map((c) => cardHTML(c, { tag: 'span', extra: presi.includes(c) ? 'presa' : '' })).join('')}</span>`;
/** Una casella con un numero o una parola (cartella della tombola, casella dell'oca, parola scritta); on: accesa. */
const casella = (s) => { const o = typeof s === 'string' ? { t: s } : s; return `<span class="casella-segno${o.on ? ' accesa' : ''}">${esc(o.t)}</span>`; };
/** Un esempio per chi non vede: «Giochi: re di bastoni. In tavola: re di coppe, 6 di coppe, 4 di spade.» */
const esempioVoce = (gruppi) => gruppi.map((gr) => `${gr.chi}: ${(gr.carte || []).map((c) => cardName(String(c).split('#')[0])).concat((gr.segni || []).map((s) => (typeof s === 'string' ? s : s.t))).join(', ')}${gr.segno ? ` (${gr.segno})` : ''}.`).join(' ');
/** I gruppi di un esempio: l'etichetta breve, le carte o le caselle, e il segno di chi prende. */
const gruppiHTML = (gruppi, presi) => (gruppi || []).map((gr) => `<span class="esempio-gruppo"><span class="esempio-chi">${esc(gr.chi)}</span>${gr.carte ? filaHTML(gr.carte, presi) : `<span class="esempio-fila">${(gr.segni || []).map(casella).join('')}</span>`}${gr.segno ? `<span class="esempio-segno">${esc(gr.segno)}</span>` : ''}</span>`).join('');
/** L'esempio di una sezione (dentro le sezioni che si aprono): le carte vere a gruppi e una o due frasi. */
function esempioHTML(e){
  if (!e) return '';
  const gruppi = gruppiHTML(e.carte);
  return `<figure class="regole-esempio"><figcaption>Esempio</figcaption>${gruppi ? `<div class="esempio-carte" aria-hidden="true">${gruppi}</div>` : ''}<p>${forte(e.testo)}</p></figure>`;
}
/** «Da ricordare»: la regola sola e, accanto, l'esempio disegnato con una riga (guide.js, chiave ed esempio). */
function ricordaHTML(gd){
  if (!gd?.chiave) return '';
  const e = gd.esempio;
  return `<p class="regole-chiave">${forte(gd.chiave)}</p>${e ? `<figure class="ricorda-esempio"><div class="esempio-carte" aria-hidden="true">${gruppiHTML(e.carte, e.presi)}</div><span class="solo-voce">${esc(esempioVoce(e.carte))}</span><figcaption>${forte(e.riga)}</figcaption></figure>` : ''}`;
}
/** I passi in vista: una riga l'uno, ognuno con la sua icona (guide.js, breve). */
const breveHTML = (gd) => (gd?.breve?.length ? `<ol class="passi-ico">${gd.breve.map((p) => `<li><span class="passo-ico" aria-hidden="true">${ICON[p.ico] || ''}</span><span class="passo-riga">${forte(p.testo)}</span></li>`).join('')}</ol>` : '');
/** Una voce della tabellina dei punti: il disegno (carte, icona, casella o tacche), il nome e il valore. */
function puntoHTML(v){
  const figura = v.carte ? `<span class="punto-carte${v.carte.length > 1 ? ' ventaglio' : ''}">${v.carte.map((c) => cardHTML(c, { tag: 'span' })).join('')}</span>`
    : v.ico ? ICON[v.ico] || ''
    : v.segno ? casella(v.segno)
    : v.tacche ? `<span class="tacche">${Array.from({ length: v.tacche[1] }, (_, i) => `<i${i < v.tacche[0] ? ' class="piena"' : ''}></i>`).join('')}</span>` : '';
  return `<li class="punto${figura ? '' : ' senza-figura'}">${figura ? `<span class="punto-figura" aria-hidden="true">${figura}</span>` : ''}<span class="punto-nome">${esc(v.nome)}</span><b class="punto-valore${String(v.valore).length > 5 ? ' lungo' : ''}">${esc(v.valore)}</b></li>`;
}
/** La tabellina dei punti (guide.js, punti): gruppi di voci disegnate, o una fila di caselle (le oche). */
function puntiHTML(gd){
  if (!gd?.punti?.length) return '';
  return `${gd.punti.map((gr) => `<div class="punti-gruppo">${gr.nome ? `<h3 class="punti-nome">${esc(gr.nome)}</h3>` : ''}${gr.segni ? `<p class="punti-segni">${gr.segni.map(casella).join('')}</p>` : `<ul class="punti-griglia">${gr.voci.map(puntoHTML).join('')}</ul>`}</div>`).join('')}${gd.puntiNota ? `<p class="punti-nota">${forte(gd.puntiNota)}</p>` : ''}`;
}
/** «Fai un giro di prova» (games/prove.js): il gioco vero, guidato. nuova: si apre in un'altra scheda, così chi è
 *  seduto a un tavolo non lo lascia (il foglio delle regole al tavolo). */
export const provaInvitoHTML = (id, { nuova = false } = {}) => (haProva(id) ? `<p class="prova-invito"><a class="bt primario" href="#/prova/${id}" ${nuova ? 'target="_blank" rel="noopener"' : 'data-nav'}>${ICON.gioca}<span>Fai un giro di prova</span></a></p>` : '');

/** Una sezione che si apre (chiusa all'inizio): il titolo è il pulsante. */
export const apribile = (k, titolo, corpo, classe = '') => `<details class="regole-apri${classe ? ` ${classe}` : ''}" id="${k}" data-k="${k}"><summary><span>${esc(titolo)}</span></summary><div class="regole-corpo">${corpo}</div></details>`;

/**
 * Le regole di un gioco, sempre nello stesso ordine, dal più importante: in una riga (tre dati e la frase del
 * gioco), «Da ricordare» (una regola e il suo esempio disegnato), «Come si gioca» (al massimo cinque passi con
 * l'icona, e «Fai un giro di prova»), i punti (una tabellina disegnata), «Tutte le regole» (le sezioni del gioco, che si
 * aprono: lì c'è il testo completo), «Varianti» (etichette: nome e valore, l'aiuto esce al tocco), «Parole del gioco»,
 * «Fonti». In vista restano poche parole; nessun fatto si perde, sta nelle sezioni che si aprono.
 * pre: prefisso degli id (pagina e foglio non si confondono); opzioni: le varianti in uso al tavolo (null fuori dal
 * tavolo: si mostra quella di base, segnata «di solito»); prova: false toglie «Fai un giro di prova» (la TV), 'nuova'
 * lo apre in un'altra scheda (chi è seduto a un tavolo); frase: false toglie la frase del gioco (nel foglio al tavolo,
 * dove chi legge sta già giocando: meno testo in vista).
 */
export function regoleHTML(id, { pre = 'r', opzioni = null, prova = true, frase = true } = {}){
  const g = gameInfo(id), gd = guida(id), rules = GAMES[id]?.rules;
  if (!g || !gd) return '<p>Regole non trovate.</p>';
  const all = Object.entries(rules?.options || {});
  // le regole e, a parte, le scelte del tavolo che non le cambiano (regola: false)
  const opts = all.filter(([, o]) => eRegola(o)), tavolo = all.filter(([, o]) => !eRegola(o));
  const inUso = (k, o) => (opzioni && opzioni[k] !== undefined ? opzioni[k] : o.default);
  // una variante: l'etichetta con il nome e il valore; al tocco l'aiuto e gli altri valori
  const variante = ([k, o]) => {
    const v = inUso(k, o), cambiata = !same(v, o.default);
    return `<details class="variante${cambiata ? ' cambiata' : ''}" data-k="${pre}-var-${esc(k)}"><summary><span class="variante-nome">${esc(optLabel(o, k).replace(/[?:]\s*$/, ''))}:</span> <b class="variante-valore">${esc(optName(o, v))}</b> ${cambiata ? '<small class="variante-segno">cambiata</small>' : DI_SOLITO}</summary>
      <div class="variante-corpo">${o.help ? `<p>${esc(o.help)}</p>` : ''}<p class="variante-scelte">${o.values.map((x) => `${esc(optName(o, x))}${same(x, o.default) ? ` ${DI_SOLITO}` : ''}`).join(' · ')}</p></div></details>`;
  };
  const elencoVarianti = (list) => `<div class="varianti">${list.map(variante).join('')}</div>`;
  // in vista le varianti di base e quelle cambiate al tavolo; le altre si aprono
  const vista = opts.filter(([k, o]) => !o.advanced || !same(inUso(k, o), o.default)), altre = opts.filter((x) => !vista.includes(x));
  // i modi di giocare con un nome: al tavolo quello in uso, fuori dal tavolo tutti
  const uso = opzioni ? regolamentoInUso(rules, opzioni) : null;
  const modi = opzioni ? (uso ? [uso] : []) : Object.values(rules?.regolamenti || {});
  const elencoModi = modi.length ? `<dl class="parole regole-modi">${modi.map((r) => `<div><dt>${esc(r.nome)}</dt><dd>${esc(r.frase)}</dd></div>`).join('')}</dl>` : '';
  const modo = opzioni || !modi.length ? elencoModi : apribile(`${pre}-modi`, `Modi di giocare (${modi.length})`, elencoModi);
  const regoleV = !opts.length ? '<p class="nota">Non ci sono varianti: si gioca così.</p>'
    : `${modo}<p class="nota">${opzioni ? (classiche(rules, opzioni) ? 'In questa partita si usano le regole classiche.' : 'Le regole di questa partita:') : 'Il capotavola può cambiarle prima del via.'}</p>
      ${elencoVarianti(vista)}${altre.length ? apribile(`${pre}-altre`, `Altre varianti (${altre.length})`, elencoVarianti(altre)) : ''}`;
  const varianti = `${regoleV}${tavolo.length ? `<p class="nota">Le scelte del tavolo non cambiano le regole:</p>${elencoVarianti(tavolo)}` : ''}`;
  const blocco = (k, titolo, corpo, classe = '') => `
    <section class="regole-blocco${classe ? ` ${classe}` : ''}" id="${pre}-${k}" data-k="${pre}-${k}"><h2>${esc(titolo)}</h2>${corpo}</section>`;
  const punti = puntiHTML(gd);
  // il testo completo: i tre passi per esteso, le sezioni del gioco con i loro titoli brevi, le carte
  const tutte = [
    apribile(`${pre}-passi`, 'Passo per passo', elenco(gd.passi, 'ol', 'passi')),
    ...(gd.sezioni || []).map((s, i) => apribile(`${pre}-s${i + 1}`, s.titolo, `${elenco(s.passi, 'ol', 'passi')}${elenco(s.punti)}${esempioHTML(s.esempio)}`, 'regole-sezione')),
    ...(gd.carte ? [apribile(`${pre}-carte`, 'Le carte', `<p>${forte(gd.carte)}</p>${FILA[id] ? `<div class="regole-fila" aria-hidden="true">${FILA[id].map((c) => cardHTML(c, { tag: 'span' })).join('')}</div>` : ''}`)] : []),
  ].join('');
  return `<div class="regole">
    <header class="regole-testa" id="${pre}-riga" data-k="${pre}-riga">${datiHTML([giocatori(g), durata(g), MAZZI[g.mazzo] && { ico: 'carte', valore: MAZZI[g.mazzo] }], { classe: 'regole-dati', tag: 'ul' })}
      ${frase ? `<p class="regole-frase">${esc(g.tagline)}</p>` : ''}</header>${blocco('ricorda', 'Da ricordare', ricordaHTML(gd), 'regole-ricorda')}${blocco('come', 'Come si gioca', `${breveHTML(gd)}${prova ? provaInvitoHTML(id, { nuova: prova === 'nuova' }) : ''}
      ${GAMES[id]?.bot ? `<p class="regole-computer">${ICON.bot}<span>${RIGA_COMPUTER}</span></p>` : ''}`)}${punti ? blocco('punti', gd.puntiTitolo || 'I punti', punti) : ''}${blocco('tutte', 'Tutte le regole', tutte)}${blocco('varianti', 'Varianti', varianti)}
    <section class="regole-blocco regole-fine" id="${pre}-altro" data-k="${pre}-altro">${apribile(`${pre}-parole`, 'Parole del gioco', `<dl class="parole">${gd.parole.map(([p, d]) => `<div><dt>${esc(p)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`)}${apribile(`${pre}-fonti`, 'Fonti', `<p class="nota">Abbiamo controllato le regole su queste fonti.</p><ul class="fonti">${gd.fonti.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.nome)}</a></li>`).join('')}</ul>`)}</section>
  </div>`;
}

/** «Come si gioca» nella scheda del gioco: la regola da ricordare con il suo esempio disegnato e i passi con l'icona
 *  (G18: far vedere, non spiegare). Il testo completo sta in «Tutte le regole». */
export const comeSiGiocaHTML = (id) => { const gd = guida(id); return gd ? `<div class="regole regole-scheda"><div class="regole-ricorda"><h3 class="regole-etichetta">Da ricordare</h3>${ricordaHTML(gd)}</div>${breveHTML(gd)}</div>` : ''; };
