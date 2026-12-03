// Carte disegnate in codice: quattro semi originali ispirati ai mazzi italiani (denari, coppe, spade, bastoni),
// nessun ricalco di mazzi in commercio. Una carta è HTML + un simbolo SVG, leggibile dal divano e sul telefono.
import { cardName, rankOf, suitOf } from '../../../packages/engine/src/cards.js';

const SYMBOLS = `
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="seme-D" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#FFC53D" stroke="#15202B" stroke-width="3"/><circle cx="24" cy="24" r="11" fill="none" stroke="#15202B" stroke-width="3"/><path d="M24 15v18M15 24h18M17.6 17.6l12.8 12.8M30.4 17.6L17.6 30.4" stroke="#15202B" stroke-width="2.4" stroke-linecap="round"/><circle cx="24" cy="24" r="3.4" fill="#15202B"/></symbol>
<symbol id="seme-C" viewBox="0 0 48 48"><path d="M10 6h28c0 13-4.5 22-14 22S10 19 10 6z" fill="#F0524B" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M24 28v9" stroke="#15202B" stroke-width="5" stroke-linecap="round"/><path d="M14 43c0-4 4.5-6 10-6s10 2 10 6z" fill="#F0524B" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M15 12h18" stroke="#15202B" stroke-width="2.4" stroke-linecap="round"/></symbol>
<symbol id="seme-S" viewBox="0 0 48 48"><path d="M24 3l6 9v20H18V12z" fill="#3F7CF0" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M24 12v18" stroke="#15202B" stroke-width="2.2" stroke-linecap="round"/><rect x="11" y="31" width="26" height="5" rx="2.5" fill="#15202B"/><rect x="21" y="36" width="6" height="7" fill="#3F7CF0" stroke="#15202B" stroke-width="2.4"/><circle cx="24" cy="44.5" r="2.6" fill="#15202B"/></symbol>
<symbol id="seme-B" viewBox="0 0 48 48"><path d="M20.5 45l-4-29c-.9-7 2.6-12 7.5-12s8.400 5 7.500 12l-4 29z" fill="#2FA66A" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M18 17c4 2 8 2 12 0M19 27c3.400 1.600 6.600 1.600 10 0" fill="none" stroke="#15202B" stroke-width="2.400" stroke-linecap="round"/><circle cx="24" cy="10" r="2" fill="#15202B"/></symbol>
</defs></svg>`;

export function installCardSymbols(){
  if (document.getElementById('semi')) return;
  const box = document.createElement('div'); box.id = 'semi'; box.innerHTML = SYMBOLS;
  document.body.prepend(box);
}

const FIGURE = { 8: ['F', 'Fante'], 9: ['C', 'Cavallo'], 10: ['R', 'Re'] };
const seme = (s, cls = '') => `<svg class="seme ${cls}" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${s}"/></svg>`;

/** Carta scoperta. extra: classi in più; attrs: attributi in più (es. data-…). */
export function cardHTML(card, { extra = '', attrs = '', tag = 'div' } = {}){
  const s = suitOf(card), r = rankOf(card);
  const fig = FIGURE[r];
  const corner = fig ? fig[0] : (r === 1 ? 'A' : r);
  const middle = fig ? `<span class="carta-figura">${fig[1]}</span>` : '';
  return `<${tag} class="carta seme-${s} ${fig ? 'figura' : ''} ${extra}" data-card="${card}" aria-label="${cardName(card)}" ${attrs}>
    <span class="carta-angolo">${corner}${seme(s, 'piccolo')}</span>${seme(s, 'grande')}${middle}</${tag}>`;
}
export const backHTML = ({ extra = '' } = {}) => `<div class="carta dorso ${extra}" aria-hidden="true"></div>`;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
