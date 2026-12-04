// Regole · il testo delle regole di un gioco (pagina #/gioco/<id>/regole e foglio sopra il tavolo) e le scelte delle
// regole della partita (pillole del salotto e della preparazione contro il computer). Solo HTML: eventi in main.js.
// Testi in games/guide.js; le varianti vere stanno in games/<id>/rules.js (options): qui si leggono label, names,
// help, advanced e when (00-direzione-creativa.md §9.1), con valori di riserva quando mancano.
import { GAMES } from '../../../games/index.js';
import { gameInfo } from '../../../games/catalog.js';
import { guida } from '../../../games/guide.js';
import { cardHTML, esc } from './cards.js';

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
 *  che i motori aggiornati da PL-C scrivono già (Sette e mezzo, Mercante in rete). */
const SENZA_DENARO = { quota: 'Gettoni che ognuno mette nei premi' };
const DENARO = /mon[e]t|sold[i]|scomm[e]ss|vinc[i]t|punt[a]t|montepr[e]mi/i;   // tra parentesi: il controllo A-9 non trova le parole qui
export const optLabel = (o, k) => { const t = o.label || o.title || k; return DENARO.test(t) ? SENZA_DENARO[k] || 'Gettoni a testa' : t; };
const seatsOk = (o, seats) => seats == null || !Array.isArray(o.when?.seats) || o.when.seats.includes(seats);
const optsOk = (o, options) => !o.when?.options || Object.entries(o.when.options).every(([k, v]) => same(options?.[k], v));
const inQuanti = (list) => list.map((n) => `in ${NUMERI[n] || n}`).join(list.length > 2 ? ', ' : ' o ').replace(/, (in \S+)$/, ' o $1');
/** Perché un'opzione ora non vale: «Vale solo in tre», «Vale solo con: Carte a testa: 9». */
function soloSe(rules, o, seats, options){
  if (!seatsOk(o, seats)) return `Vale solo ${inQuanti(o.when.seats)}.`;
  const [k, v] = Object.entries(o.when.options).find(([kk, vv]) => !same(options?.[kk], vv));
  const other = rules.options[k];
  return other ? `Vale solo con: ${optLabel(other, k).replace(/[?:]\s*$/, '')}: ${optName(other, v)}.` : 'Ora non vale.';
}
const frase = (label, name) => (/[?:]\s*$/.test(label) ? `${label} ${name}` : `${label}: ${name}`);

/** Le scelte predefinite di un gioco. */
export const predefinite = (rules) => Object.fromEntries(Object.entries(rules?.options || {}).map(([k, o]) => [k, o.default]));
/** Le opzioni sono tutte quelle di base? */
export const classiche = (rules, options) => Object.entries(rules?.options || {}).every(([k, o]) => options?.[k] === undefined || same(options[k], o.default));
/** «classiche» oppure le scelte cambiate in parole. */
export function riassuntoRegole(rules, options){
  if (classiche(rules, options)) return 'classiche';
  return Object.entries(rules.options).filter(([k, o]) => options?.[k] !== undefined && !same(options[k], o.default))
    .map(([k, o]) => frase(optLabel(o, k), optName(o, options[k]))).join(' · ');
}
/** Solo le opzioni note, con valori ammessi (il server rifiuta il resto). */
export function opzioniValide(rules, options){
  const out = {};
  for (const [k, v] of Object.entries(options || {})){ const o = rules?.options?.[k]; if (o && o.values.some((x) => same(x, v))) out[k] = v; }
  return out;
}

/**
 * Le scelte delle regole come pulsanti (04 §3.10): in alto le base, sotto «Altre regole» (advanced), il predefinito
 * segnato «(di solito)», la frase di help; quelle che non valgono per i posti o per un'altra scelta: le base non si
 * mostrano, le avanzate restano spente con il motivo. options: scelte in uso; seats: persone al tavolo (o posti scelti).
 */
export function opzioniHTML(rules, options, { seats = null } = {}){
  options = { ...predefinite(rules), ...(options || {}) };   // le condizioni «when» si leggono sulle scelte complete
  const all = Object.entries(rules?.options || {}).map(([k, o]) => ({ k, o, ok: seatsOk(o, seats) && optsOk(o, options) }));
  const base = all.filter((x) => !x.o.advanced && x.ok), adv = all.filter((x) => x.o.advanced);
  const group = ({ k, o, ok }) => {
    const cur = options?.[k] === undefined ? o.default : options[k];
    return `<fieldset class="opzione ${ok ? '' : 'spenta'}" data-k="opt-${k}"><legend>${esc(optLabel(o, k))}</legend>
      <div class="pillole" role="radiogroup" aria-label="${esc(optLabel(o, k))}">${o.values.map((v) => `<button type="button" class="pillola" role="radio" aria-checked="${same(cur, v)}" data-opt="${esc(k)}" data-val="${esc(JSON.stringify(v))}" ${ok ? '' : 'disabled'}>${esc(optName(o, v))}${same(v, o.default) ? ' <small>(di solito)</small>' : ''}</button>`).join('')}</div>
      ${o.help ? `<p class="nota">${esc(o.help)}</p>` : ''}${ok ? '' : `<p class="nota">${esc(soloSe(rules, o, seats, options))}</p>`}</fieldset>`;
  };
  if (!all.length) return '<p class="nota">Questo gioco non ha varianti da scegliere.</p>';
  return `<div class="opzioni">${base.map(group).join('')}
    ${adv.length ? `<details class="altre-regole" data-k="altre-regole"><summary>Altre regole (${adv.length})</summary>${adv.map(group).join('')}</details>` : ''}
    ${classiche(rules, options) ? '' : '<button class="btn testo" type="button" data-act="regole-classiche">Torna alle regole classiche</button>'}</div>`;
}

const SEZIONI = [['breve', 'In breve'], ['come', 'Come si gioca'], ['carte', 'Le carte'], ['punti', 'Punti e fine'], ['varianti', 'Varianti'], ['parole', 'Parole del gioco'], ['fonti', 'Fonti']];
// le carte in ordine di forza o di valore, disegnate con il mazzo scelto (solo dove aiuta)
const FILA = {
  briscola: ['S1', 'S3', 'S10', 'S9', 'S8', 'S7', 'S6', 'S5', 'S4', 'S2'],
  tressette: ['S3', 'S2', 'S1', 'S10', 'S9', 'S8', 'S7', 'S6', 'S5', 'S4'],
  scopa: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'],
  scopone: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'],
  cucu: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10'],
};

/**
 * Le regole di un gioco, in sezioni. pre: prefisso degli id (pagina e foglio non si confondono);
 * opzioni: le varianti in uso al tavolo (null fuori dal tavolo: si elenca il predefinito).
 */
export function regoleHTML(id, { pre = 'r', opzioni = null } = {}){
  const g = gameInfo(id), gd = guida(id), rules = GAMES[id]?.rules;
  if (!g || !gd) return '<p>Regole non trovate.</p>';
  const sez = (k, body) => `<section class="regole-sezione" id="${pre}-${k}" data-k="${pre}-${k}"><h2>${SEZIONI.find((s) => s[0] === k)[1]}</h2>${body}</section>`;
  const opts = Object.entries(rules?.options || {});
  const varianti = opzioni
    ? `<p>In questa partita: <b>${esc(riassuntoRegole(rules, opzioni))}</b>.</p><ul class="elenco">${opts.map(([k, o]) => {
      const v = opzioni[k] === undefined ? o.default : opzioni[k];
      return `<li>${esc(frase(optLabel(o, k), optName(o, v)))}${same(v, o.default) ? ' <span class="di-solito">(di solito)</span>' : ''}</li>`;
    }).join('')}</ul>`
    : `<p>Si gioca con le regole più diffuse. Il capotavola può cambiarle nel salotto, prima del via.</p>
      <ul class="elenco">${opts.map(([k, o]) => `<li><b>${esc(optLabel(o, k))}</b> ${o.values.map((v) => `${esc(optName(o, v))}${same(v, o.default) ? ' <span class="di-solito">(di solito)</span>' : ''}`).join(' · ')}</li>`).join('')}</ul>`;
  return `<div class="regole">
    <nav class="regole-indice" aria-label="Sezioni delle regole">${SEZIONI.map(([k, t]) => `<button type="button" class="pillola" data-salta="${pre}-${k}">${t}</button>`).join('')}</nav>
    <div class="regole-testo">
      ${sez('breve', `<p class="regole-frase">${esc(g.tagline)}</p><ul class="elenco">${gd.inBreve.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`)}
      ${sez('come', `<ol class="passi">${gd.passi.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`)}
      ${sez('carte', `<p>${esc(gd.carte)}</p>${FILA[id] ? `<div class="regole-fila" aria-hidden="true">${FILA[id].map((c) => cardHTML(c, { tag: 'span' })).join('')}</div>` : ''}`)}
      ${sez('punti', `<ul class="elenco">${gd.punti.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`)}
      ${sez('varianti', opts.length ? varianti : '<p>Nessuna variante: si gioca così.</p>')}
      ${sez('parole', `<dl class="parole">${gd.parole.map(([p, d]) => `<div><dt>${esc(p)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>`)}
      ${sez('fonti', `<p class="nota">Le regole sono state rilette su queste fonti.</p><ul class="fonti">${gd.fonti.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.nome)}</a></li>`).join('')}</ul>`)}
    </div></div>`;
}

/** I 3 passi di «Come si gioca» (scheda, salotto, TV). */
export const passiHTML = (id, cls = 'passi') => { const gd = guida(id); return gd ? `<ol class="${cls}">${gd.passi.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>` : ''; };
