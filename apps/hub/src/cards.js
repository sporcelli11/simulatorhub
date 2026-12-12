// Carte disegnate in codice, nessun ricalco di mazzi in commercio (docs/gaming-hub/redesign/06-mazzo-tradizionale.md).
// Tre mazzi a scelta per le 40 carte italiane: «napoletano» (il modello tradizionale, disegnato da noi), «moderno»
// (un seme grande e il numero) e «francese» (cuori per coppe…). Burraco e Scala 40 usano per tradizione il mazzo
// francese da 52 + jolly: si disegna sempre alla francese. Ogni faccia è un <symbol> definito una volta sola
// (installCardSymbols): nella pagina una carta costa un elemento, un <svg> e un <use>.
import { cardName, rankOf, suitOf } from '../../../packages/engine/src/cards.js';
import { napoletaneSVG } from './carte-napoletane.js';
import { francesiSVG } from './carte-francesi.js';

// semi del mazzo «moderno», usati anche nelle schede dei giochi (#seme-D…)
const MODERNI = `
<symbol id="seme-D" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#FFC53D" stroke="#15202B" stroke-width="3"/><circle cx="24" cy="24" r="11" fill="none" stroke="#15202B" stroke-width="3"/><path d="M24 15v18M15 24h18M17.6 17.6l12.8 12.8M30.4 17.6L17.6 30.4" stroke="#15202B" stroke-width="2.4" stroke-linecap="round"/><circle cx="24" cy="24" r="3.4" fill="#15202B"/></symbol>
<symbol id="seme-C" viewBox="0 0 48 48"><path d="M10 6h28c0 13-4.5 22-14 22S10 19 10 6z" fill="#F0524B" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M24 28v9" stroke="#15202B" stroke-width="5" stroke-linecap="round"/><path d="M14 43c0-4 4.5-6 10-6s10 2 10 6z" fill="#F0524B" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M15 12h18" stroke="#15202B" stroke-width="2.4" stroke-linecap="round"/></symbol>
<symbol id="seme-S" viewBox="0 0 48 48"><path d="M24 3l6 9v20H18V12z" fill="#3F7CF0" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M24 12v18" stroke="#15202B" stroke-width="2.2" stroke-linecap="round"/><rect x="11" y="31" width="26" height="5" rx="2.5" fill="#15202B"/><rect x="21" y="36" width="6" height="7" fill="#3F7CF0" stroke="#15202B" stroke-width="2.4"/><circle cx="24" cy="44.5" r="2.6" fill="#15202B"/></symbol>
<symbol id="seme-B" viewBox="0 0 48 48"><path d="M20.5 45l-4-29c-.9-7 2.6-12 7.5-12s8.400 5 7.500 12l-4 29z" fill="#2FA66A" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M18 17c4 2 8 2 12 0M19 27c3.400 1.600 6.600 1.600 10 0" fill="none" stroke="#15202B" stroke-width="2.400" stroke-linecap="round"/><circle cx="24" cy="10" r="2" fill="#15202B"/></symbol>`;

/** Tutti i <symbol> dei mazzi in un solo <svg> nascosto (si mette nella pagina una volta sola). */
export const cardSymbolsSVG = () => `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${MODERNI}${napoletaneSVG()}${francesiSVG()}</defs></svg>`;
export function installCardSymbols(){
  if (document.getElementById('semi')) return;
  const box = document.createElement('div'); box.id = 'semi'; box.innerHTML = cardSymbolsSVG();
  document.body.prepend(box);
}

// ---------- mazzi: ognuno sceglie sul proprio schermo come vedere le carte (resta salvato sul dispositivo) ----------
export const DECKS = [
  { id: 'napoletano', name: 'Napoletano', note: 'Il mazzo italiano ha quattro semi: denari, coppe, spade e bastoni. Le figure sono il fante, il cavallo e il re.' },
  { id: 'moderno', name: 'Moderno', note: 'Il seme è grande e il valore della carta è ben visibile: così puoi leggerla anche da lontano.' },
  { id: 'francese', name: 'Francese', note: 'Cuori per coppe, quadri per denari, fiori per bastoni, picche per spade.' },
];
const KEY = 'desco.mazzo', KEY_INDICI = 'desco.indici';
let deck = 'napoletano';
try { const d = localStorage.getItem(KEY); if (DECKS.some((x) => x.id === d)) deck = d; } catch { /* navigazione privata */ }
export const currentDeck = () => deck;
// <html data-carte-mazzo>: i posti vuoti e i mucchi riservano l'altezza giusta (le napoletane sono più lunghe, cards.css)
// (nomi diversi da data-mazzo e data-indici dei pulsanti: main.js li cerca con closest())
const segna = (k, v) => { if (typeof document !== 'undefined') document.documentElement.dataset[k] = v; };
export function setDeck(id){
  if (!DECKS.some((x) => x.id === id)) return;
  deck = id;
  try { localStorage.setItem(KEY, id); } catch { /* navigazione privata */ }
  segna('carteMazzo', id);
}
segna('carteMazzo', deck);

// ---------- indice del mazzo napoletano ----------
// La tradizione non ha numeri negli angoli. «auto» (predefinito): il numero piccolo compare solo dove la carta è
// piccola o coperta in parte (mini, ventagli fitti, ultima presa); «si»: sempre; «no»: mai, come le carte vere.
// L'interruttore è l'attributo data-carte-indici su <html> (cards.css); setIndici lo cambia e lo ricorda sul dispositivo.
export const INDICI = ['auto', 'si', 'no'];
let indici = 'auto';
try { const v = localStorage.getItem(KEY_INDICI); if (INDICI.includes(v)) indici = v; } catch { /* navigazione privata */ }
export const currentIndici = () => indici;
export function setIndici(v){
  if (!INDICI.includes(v)) return;
  indici = v;
  try { localStorage.setItem(KEY_INDICI, v); } catch { /* navigazione privata */ }
  segna('carteIndici', v);
}
segna('carteIndici', indici);

const FIGURE = { 8: ['F', 'Fante', 'J'], 9: ['C', 'Cavallo', 'Q'], 10: ['R', 'Re', 'K'] };
const FR_NAME = { D: 'quadri', C: 'cuori', S: 'picche', B: 'fiori' };
// semi del motore per il mazzo da 52 (H cuori, Q quadri, F fiori, P picche) → semi di disegno
const FR52 = { H: 'C', Q: 'D', F: 'B', P: 'S' };
const semeModerno = (s, cls) => `<svg class="seme ${cls}" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${s}"/></svg>`;
const faccia = (sym, vb) => `<svg class="faccia" viewBox="${vb}" aria-hidden="true"><use href="#${sym}"/></svg>`;
// indice grande del mazzo da 52: valore e seme grandi sull'angolo, nascosto di solito; lo accendono i tavoli stretti del
// telefono (Burraco, .tel.compatto), dove l'indice disegnato nella faccia sarebbe di pochi pixel (richiesta del 09/12/2026)
const LETTERA52 = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
const grande = (s, r) => `<span class="carta-grande" aria-hidden="true"><b${r === 10 ? ' class="dieci"' : ''}>${LETTERA52[r] || r}</b><svg viewBox="0 0 48 48"><use href="#frs-${s}"/></svg></span>`;

/** Carta scoperta. extra: classi in più; attrs: attributi in più (es. data-…); deck: mazzo diverso da quello scelto (anteprime). */
export function cardHTML(id, { extra = '', attrs = '', tag = 'div', deck: d = deck } = {}){
  // con due mazzi la stessa carta può esserci due volte: l'identità è 'H13#2', il disegno è quello di 'H13'
  const card = String(id).split('#')[0];
  if (card[0] === 'J'){
    const n = rankOf(card) || 1;
    return `<${tag} class="carta m-francese fr52 jolly ${extra}" data-card="${id}" aria-label="jolly" ${attrs}>${faccia(`frc-J${n % 2 ? 1 : 2}`, '0 0 100 160')}<span class="carta-grande jolly-g" aria-hidden="true"><b>★</b></span></${tag}>`;
  }
  if (FR52[card[0]]){
    const s = FR52[card[0]], r = rankOf(card);
    return `<${tag} class="carta m-francese fr52 seme-${s} ${s === 'C' || s === 'D' ? 'rosso' : ''} ${r > 10 ? 'figura' : ''} ${extra}" data-card="${id}" aria-label="${cardName(card)}" ${attrs}>${faccia(`frc-${s}${r}`, '0 0 100 160')}${grande(s, r)}</${tag}>`;
  }
  const s = suitOf(card), r = rankOf(card);
  const fig = FIGURE[r];
  const name = d === 'francese' ? cardName(card).replace(/ di .*/, ` di ${FR_NAME[s]}`) : cardName(card);
  const open = `<${tag} class="carta m-${d} seme-${s} ${fig ? 'figura' : ''} ${extra}" data-card="${id}" aria-label="${name}" ${attrs}>`;
  if (d === 'moderno'){
    const corner = fig ? fig[0] : (r === 1 ? 'A' : r);
    return `${open}<span class="carta-angolo">${corner}${semeModerno(s, 'piccolo')}</span>${semeModerno(s, 'grande')}${fig ? `<span class="carta-figura">${fig[1]}</span>` : ''}</${tag}>`;
  }
  // francese per i giochi italiani: fante J, cavallo Q, re K (come quando in casa c'è solo un mazzo da ramino)
  if (d === 'francese') return `${open}${faccia(`frc-${s}${fig ? r + 3 : r}`, '0 0 100 160')}</${tag}>`;
  // napoletano: la faccia intera è un simbolo; il numero piccolo in alto non è della tradizione (vedi INDICI)
  return `${open}<span class="carta-indice">${r}</span>${faccia(`nap-${card}`, '0 0 100 170')}</${tag}>`;
}
/** Dorso. deck: 'fr52' per i giochi con il mazzo francese da 52 (dorso blu, proporzione francese). */
export const backHTML = ({ extra = '', deck: d = deck } = {}) => `<div class="carta dorso m-${d === 'fr52' ? 'francese fr52' : d} ${extra}" aria-hidden="true"></div>`;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const INDICI_NOMI = { auto: 'Dove serve', si: 'Sempre', no: 'Mai' };
/** Scelta del mazzo: tre anteprime da toccare, e per le napoletane il numero piccolo nell'angolo (data-indici). */
export function deckPickerHTML(){
  return `<div class="mazzi" role="group" aria-label="Scegli il mazzo">${DECKS.map((x) => `<button type="button" class="mazzo-scelta ${x.id === deck ? 'attivo' : ''}" data-mazzo="${x.id}" aria-pressed="${x.id === deck}" aria-label="${esc(`${x.name}. ${x.note}`)}">
    <span class="mazzo-carte" aria-hidden="true">${['D1', 'S10', 'C5'].map((c) => cardHTML(c, { deck: x.id, tag: 'span' })).join('')}</span><b>${x.name}</b></button>`).join('')}</div>
    ${deck === 'napoletano' ? `<div class="indici-scelta" role="group" aria-label="Numero nell'angolo delle carte napoletane"><span>Numero nell'angolo</span>${INDICI.map((v) => `<button type="button" data-indici="${v}" aria-pressed="${v === indici}">${INDICI_NOMI[v]}</button>`).join('')}</div>` : ''}`;
}
