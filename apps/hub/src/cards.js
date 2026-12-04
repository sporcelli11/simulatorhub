// Carte disegnate in codice: quattro semi originali ispirati ai mazzi italiani (denari, coppe, spade, bastoni),
// nessun ricalco di mazzi in commercio. Una carta è HTML + un simbolo SVG, leggibile dal divano e sul telefono.
import { cardName, rankOf, suitOf } from '../../../packages/engine/src/cards.js';

const SYMBOLS = `
<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="seme-D" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#FFC53D" stroke="#15202B" stroke-width="3"/><circle cx="24" cy="24" r="11" fill="none" stroke="#15202B" stroke-width="3"/><path d="M24 15v18M15 24h18M17.6 17.6l12.8 12.8M30.4 17.6L17.6 30.4" stroke="#15202B" stroke-width="2.4" stroke-linecap="round"/><circle cx="24" cy="24" r="3.4" fill="#15202B"/></symbol>
<symbol id="seme-C" viewBox="0 0 48 48"><path d="M10 6h28c0 13-4.5 22-14 22S10 19 10 6z" fill="#F0524B" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M24 28v9" stroke="#15202B" stroke-width="5" stroke-linecap="round"/><path d="M14 43c0-4 4.5-6 10-6s10 2 10 6z" fill="#F0524B" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M15 12h18" stroke="#15202B" stroke-width="2.4" stroke-linecap="round"/></symbol>
<symbol id="seme-S" viewBox="0 0 48 48"><path d="M24 3l6 9v20H18V12z" fill="#3F7CF0" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M24 12v18" stroke="#15202B" stroke-width="2.2" stroke-linecap="round"/><rect x="11" y="31" width="26" height="5" rx="2.5" fill="#15202B"/><rect x="21" y="36" width="6" height="7" fill="#3F7CF0" stroke="#15202B" stroke-width="2.4"/><circle cx="24" cy="44.5" r="2.6" fill="#15202B"/></symbol>
<symbol id="seme-B" viewBox="0 0 48 48"><path d="M20.5 45l-4-29c-.9-7 2.6-12 7.5-12s8.400 5 7.500 12l-4 29z" fill="#2FA66A" stroke="#15202B" stroke-width="3" stroke-linejoin="round"/><path d="M18 17c4 2 8 2 12 0M19 27c3.400 1.600 6.600 1.600 10 0" fill="none" stroke="#15202B" stroke-width="2.400" stroke-linecap="round"/><circle cx="24" cy="10" r="2" fill="#15202B"/></symbol>
<symbol id="nap-D" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#E3A51C" stroke="#2A1F14" stroke-width="2"/><circle cx="24" cy="24" r="14.500" fill="#FBF3DC" stroke="#2A1F14" stroke-width="1.600"/><path d="M24 11.500l3.200 8 8.600-.800-6 6.300 4.200 7.500-8.200-2.600L24 37l-1.800-7.100-8.200 2.600 4.200-7.500-6-6.300 8.600.800z" fill="#C8362F" stroke="#2A1F14" stroke-width="1.400" stroke-linejoin="round"/><circle cx="24" cy="24.500" r="3.200" fill="#E3A51C" stroke="#2A1F14" stroke-width="1.400"/></symbol>
<symbol id="nap-C" viewBox="0 0 48 48"><path d="M11 5h26l-2 12c-1 6-5 10-11 10s-10-4-11-10z" fill="#C8362F" stroke="#2A1F14" stroke-width="2" stroke-linejoin="round"/><path d="M12.200 11h23.600" stroke="#E3A51C" stroke-width="3.400"/><path d="M12 9.300h24M12.600 12.700h22.800" stroke="#2A1F14" stroke-width="1"/><ellipse cx="24" cy="31" rx="5" ry="3.400" fill="#E3A51C" stroke="#2A1F14" stroke-width="1.800"/><path d="M21.500 34h5l1.500 5h-8z" fill="#C8362F" stroke="#2A1F14" stroke-width="1.800" stroke-linejoin="round"/><path d="M13 44c0-3.600 5-5 11-5s11 1.400 11 5z" fill="#E3A51C" stroke="#2A1F14" stroke-width="2" stroke-linejoin="round"/></symbol>
<symbol id="nap-S" viewBox="0 0 48 48"><path d="M24 2c3 5 4 9 4 14v16h-8V16c0-5 1-9 4-14z" fill="#DCE6F2" stroke="#2A1F14" stroke-width="2" stroke-linejoin="round"/><path d="M24 8v23" stroke="#2F5FA8" stroke-width="2.200" stroke-linecap="round"/><path d="M10 30c4 3 9 3.600 14 3.600S34 33 38 30l1.500 4c-4.500 3-10 4-15.500 4S13 37 8.500 34z" fill="#E3A51C" stroke="#2A1F14" stroke-width="1.800" stroke-linejoin="round"/><rect x="21.200" y="37.500" width="5.600" height="5.500" fill="#2F5FA8" stroke="#2A1F14" stroke-width="1.600"/><circle cx="24" cy="44.600" r="2.600" fill="#E3A51C" stroke="#2A1F14" stroke-width="1.400"/></symbol>
<symbol id="nap-B" viewBox="0 0 48 48"><path d="M21 46l-3.500-27c-1.200-9 1.800-16 6.500-16s7.700 7 6.500 16L27 46z" fill="#2E7D4F" stroke="#2A1F14" stroke-width="2" stroke-linejoin="round"/><path d="M17.500 15c-3-.500-5-2.500-5.500-5 3 0 5 1 6 3M30.500 22c3-.500 5-2.500 5.500-5-3 0-5 1-6 3M18.500 30c-2.600-.300-4.500-2-5-4.200 2.600 0 4.200.800 5 2.400" fill="#8A5A2B" stroke="#2A1F14" stroke-width="1.400" stroke-linejoin="round"/><path d="M21 12c2 1 4 1 6 0M20.500 24c2.300 1.100 4.700 1.100 7 0M21.500 36c1.700.800 3.300.800 5 0" fill="none" stroke="#2A1F14" stroke-width="1.400" stroke-linecap="round"/></symbol>
<symbol id="fr-C" viewBox="0 0 48 48"><path d="M24 43C8 31 4 21 4 15a10 10 0 0 1 20-3 10 10 0 0 1 20 3c0 6-4 16-20 28z" fill="#D62B2B"/></symbol>
<symbol id="fr-D" viewBox="0 0 48 48"><path d="M24 3l15 21-15 21L9 24z" fill="#D62B2B"/></symbol>
<symbol id="fr-S" viewBox="0 0 48 48"><path d="M24 4C36 16 42 22 42 29a9 9 0 0 1-16 5c0 4 2 7 5 10H17c3-3 5-6 5-10a9 9 0 0 1-16-5c0-7 6-13 18-25z" fill="#15202B"/></symbol>
<symbol id="fr-B" viewBox="0 0 48 48"><circle cx="24" cy="14" r="9.500" fill="#15202B"/><circle cx="13" cy="28" r="9.500" fill="#15202B"/><circle cx="35" cy="28" r="9.500" fill="#15202B"/><path d="M24 24c0 9-2 14-6 20h12c-4-6-6-11-6-20z" fill="#15202B"/></symbol>
</defs></svg>`;

export function installCardSymbols(){
  if (document.getElementById('semi')) return;
  const box = document.createElement('div'); box.id = 'semi'; box.innerHTML = SYMBOLS;
  document.body.prepend(box);
}

// ---------- mazzi: ognuno sceglie sul proprio schermo come vedere le carte (resta salvato sul dispositivo) ----------
// «napoletano» è un disegno nostro che riprende la STRUTTURA dei mazzi regionali (semi ripetuti tante volte quanto
// vale la carta, tre figure in piedi, a cavallo e con la corona): forme, colori e figure sono disegnati da zero.
// «francese» mostra le stesse 40 carte con cuori, quadri, fiori e picche (fante J, cavallo Q, re K), come si fa
// quando in casa c'è solo un mazzo da ramino.
export const DECKS = [
  { id: 'napoletano', name: 'Napoletano', note: 'Semi e figure come nei mazzi di casa, disegnati da noi.' },
  { id: 'moderno', name: 'Moderno', note: 'Un seme grande e il numero: si legge bene da lontano.' },
  { id: 'francese', name: 'Francese', note: 'Cuori per coppe, quadri per denari, fiori per bastoni, picche per spade.' },
];
const KEY = 'tavolata.mazzo';
let deck = 'napoletano';
try { const d = localStorage.getItem(KEY); if (DECKS.some((x) => x.id === d)) deck = d; } catch { /* navigazione privata */ }
export const currentDeck = () => deck;
export function setDeck(id){
  if (!DECKS.some((x) => x.id === id)) return;
  deck = id;
  try { localStorage.setItem(KEY, id); } catch { /* navigazione privata */ }
}

const FIGURE = { 8: ['F', 'Fante', 'J'], 9: ['C', 'Cavallo', 'Q'], 10: ['R', 'Re', 'K'] };
const PREFIX = { moderno: 'seme', napoletano: 'nap', francese: 'fr' };
const FR_NAME = { D: 'quadri', C: 'cuori', S: 'picche', B: 'fiori' };
const TINTA = { D: '#E3A51C', C: '#C8362F', S: '#2F5FA8', B: '#2E7D4F' };
const seme = (s, cls = '', d = deck) => `<svg class="seme ${cls}" viewBox="0 0 48 48" aria-hidden="true"><use href="#${PREFIX[d]}-${s}"/></svg>`;

// dove stanno i semi sulla carta, in percentuale dell'area centrale
const PIPS = {
  1: [[50, 50]], 2: [[50, 20], [50, 80]], 3: [[50, 14], [50, 50], [50, 86]],
  4: [[26, 20], [74, 20], [26, 80], [74, 80]], 5: [[26, 18], [74, 18], [50, 50], [26, 82], [74, 82]],
  6: [[26, 14], [74, 14], [26, 50], [74, 50], [26, 86], [74, 86]],
  7: [[26, 14], [74, 14], [50, 32], [26, 50], [74, 50], [26, 86], [74, 86]],
  8: [[26, 12], [74, 12], [50, 31], [26, 50], [74, 50], [50, 69], [26, 88], [74, 88]],
  9: [[26, 11], [74, 11], [26, 37], [74, 37], [50, 50], [26, 63], [74, 63], [26, 89], [74, 89]],
  10: [[26, 11], [74, 11], [50, 25], [26, 39], [74, 39], [26, 61], [74, 61], [50, 75], [26, 89], [74, 89]],
};
const pips = (s, r, d) => `<span class="semi n${r}">${PIPS[r].map(([x, y]) => `<span class="pip" style="left:${x}%;top:${y}%">${seme(s, '', d)}</span>`).join('')}</span>`;

// Mazzo francese da 52 + jolly (burraco, scala 40, ramino): semi del motore H cuori, Q quadri, F fiori, P picche.
// Si disegna sempre alla francese, qualunque mazzo italiano abbia scelto chi gioca. Simboli: quelli di «francese».
const FR52 = { H: 'C', Q: 'D', F: 'B', P: 'S' };
const FR52_FIG = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
function card52(id, code, { extra, attrs, tag }){
  if (code[0] === 'J'){
    return `<${tag} class="carta m-francese jolly ${extra}" data-card="${id}" aria-label="jolly" ${attrs}>
      <span class="carta-angolo">★</span><span class="carta-angolo sotto">★</span><span class="lettera jolly-scritta">★<small>JOLLY</small></span></${tag}>`;
  }
  const s = FR52[code[0]], r = rankOf(code), red = s === 'C' || s === 'D';
  const corner = FR52_FIG[r] || r;
  const idx = `${corner}${seme(s, 'piccolo', 'francese')}`;
  const body = r > 10 ? `<span class="lettera">${corner}${seme(s, '', 'francese')}</span>` : pips(s, r, 'francese');
  return `<${tag} class="carta m-francese ${red ? 'rosso' : ''} ${r > 10 ? 'figura' : ''} ${extra}" data-card="${id}" aria-label="${cardName(code)}" ${attrs}>
    <span class="carta-angolo">${idx}</span><span class="carta-angolo sotto">${idx}</span>${body}</${tag}>`;
}

// Le tre figure del mazzo «napoletano»: disegni nostri, fatti di forme semplici, con il seme in mano.
const INK = '#2A1F14', PELLE = '#F2C9A0', ORO = '#E3A51C';
function figura(s, r){
  const t = TINTA[s], st = `stroke="${INK}" stroke-width="1.600" stroke-linejoin="round" stroke-linecap="round"`;
  const emblema = (x, y, w) => `<use href="#nap-${s}" x="${x}" y="${y}" width="${w}" height="${w}"/>`;
  let body;
  if (r === 8) body = `<path d="M24 78l2-24h10l2 24h-5l-2-15-2 15z" fill="${INK}"/><path d="M21 34h20l3 22H18z" fill="${t}" ${st}/><path d="M18 56h26" stroke="${ORO}" stroke-width="3"/>
    <circle cx="31" cy="24" r="7.500" fill="${PELLE}" ${st}/><path d="M22 20c2-7 16-8 19-1z" fill="${t}" ${st}/><path d="M40 18c4-5 8-5 10-2-3 0-6 2-8 4z" fill="${ORO}" ${st}/>
    <path d="M21 38l-9 6" ${st} stroke-width="4" fill="none"/>${emblema(0, 30, 18)}`;
  else if (r === 9) body = `<path d="M12 78V60M22 78V62M40 78V62M50 78V60" ${st} stroke-width="3.400" fill="none"/><ellipse cx="31" cy="55" rx="21" ry="10" fill="#FBF3DC" ${st}/>
    <path d="M44 50l6-18 6 3 2 9-5 1-2 9z" fill="#FBF3DC" ${st}/><path d="M50 32l-2-5 5 3z" fill="#FBF3DC" ${st}/><circle cx="54" cy="38" r="1.100" fill="${INK}"/><path d="M10 54c-5 2-6 9-4 14" fill="none" ${st} stroke-width="2.600"/>
    <path d="M20 47h20l-2 12H22z" fill="${ORO}" ${st}/><path d="M24 26h13l3 21H21z" fill="${t}" ${st}/><circle cx="30.500" cy="18" r="6.500" fill="${PELLE}" ${st}/><path d="M23 15c2-6 13-7 15-1z" fill="${t}" ${st}/>
    <path d="M24 31l-9-5" ${st} stroke-width="3.600" fill="none"/>${emblema(1, 8, 17)}`;
  else body = `<path d="M17 80l5-44h18l5 44z" fill="${t}" ${st}/><path d="M31 36v44" stroke="${ORO}" stroke-width="4"/><path d="M18.500 68h25M17.300 76h27.400" stroke="${ORO}" stroke-width="2"/>
    <path d="M20 36c4 5 18 5 22 0l1 8c-6 4-18 4-24 0z" fill="#FBF3DC" ${st}/><circle cx="31" cy="25" r="7.500" fill="${PELLE}" ${st}/><path d="M24.500 30c2 6 11 6 13 0" fill="#FBF3DC" ${st}/>
    <path d="M22 19l-1-11 5 5 5-7 5 7 5-5-1 11z" fill="${ORO}" ${st}/><path d="M22 42l-9 5" ${st} stroke-width="4" fill="none"/>${emblema(0, 32, 19)}`;
  return `<svg class="figura-disegno" viewBox="0 0 62 84" aria-hidden="true">${body}</svg>`;
}

/** Carta scoperta. extra: classi in più; attrs: attributi in più (es. data-…); deck: mazzo diverso da quello scelto (anteprime). */
export function cardHTML(id, { extra = '', attrs = '', tag = 'div', deck: d = deck } = {}){
  // con due mazzi la stessa carta può esserci due volte: l'identità è 'H13#2', il disegno è quello di 'H13'
  const card = String(id).split('#')[0];
  if (FR52[card[0]] || card[0] === 'J') return card52(id, card, { extra, attrs, tag });
  const s = suitOf(card), r = rankOf(card);
  const fig = FIGURE[r];
  const name = d === 'francese' ? cardName(card).replace(/ di .*/, ` di ${FR_NAME[s]}`) : cardName(card);
  const open = `<${tag} class="carta m-${d} seme-${s} ${fig ? 'figura' : ''} ${extra}" data-card="${id}" aria-label="${name}" ${attrs}>`;
  if (d === 'moderno'){
    const corner = fig ? fig[0] : (r === 1 ? 'A' : r);
    return `${open}<span class="carta-angolo">${corner}${seme(s, 'piccolo', d)}</span>${seme(s, 'grande', d)}${fig ? `<span class="carta-figura">${fig[1]}</span>` : ''}</${tag}>`;
  }
  if (d === 'francese'){
    const corner = fig ? fig[2] : (r === 1 ? 'A' : r);
    const idx = `${corner}${seme(s, 'piccolo', d)}`;
    return `${open}<span class="carta-angolo">${idx}</span><span class="carta-angolo sotto">${idx}</span>${fig ? `<span class="lettera">${corner}${seme(s, '', d)}</span>` : pips(s, r, d)}</${tag}>`;
  }
  // napoletano: il numero piccolo negli angoli non è della tradizione, serve a leggere la carta da lontano
  const n = `<span class="carta-angolo">${r}</span><span class="carta-angolo sotto">${r}</span>`;
  return `${open}${n}${fig ? figura(s, r) : pips(s, r, d)}</${tag}>`;
}
export const backHTML = ({ extra = '' } = {}) => `<div class="carta dorso ${extra}" aria-hidden="true"></div>`;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Scelta del mazzo: tre anteprime da toccare. */
export function deckPickerHTML(){
  return `<div class="mazzi" role="group" aria-label="Scegli il mazzo">${DECKS.map((x) => `<button type="button" class="mazzo-scelta ${x.id === deck ? 'attivo' : ''}" data-mazzo="${x.id}" aria-pressed="${x.id === deck}">
    <span class="mazzo-carte">${['D1', 'S10', 'C5'].map((c) => cardHTML(c, { deck: x.id, tag: 'span' })).join('')}</span><b>${x.name}</b><small>${x.note}</small></button>`).join('')}</div>`;
}
