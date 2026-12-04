// Movimento · due attrezzi perché le mosse si vedano «scorrere» invece di saltare.
// 1) morph(radice, html): aggiorna la pagina cambiando solo ciò che è cambiato. Gli elementi restano gli stessi, quindi
//    le transizioni CSS funzionano (una carta scelta si alza piano), lo scorrimento e il fuoco non si perdono e le
//    animazioni CSS non ripartono a ogni aggiornamento. Le carte (data-card) si riconoscono per identità.
// 2) snapshot + play: tecnica FLIP. Prima dell'aggiornamento si annota dove sta ogni carta; dopo, ogni carta che si è
//    spostata (dalla mano al tavolo, dal tavolo alla presa) parte dal posto vecchio e scivola nel nuovo. Le carte nuove
//    entrano con un piccolo salto, a ondate se sono tante (la distribuzione). Funziona per tutti i giochi, purché le
//    carte abbiano data-card (cardHTML lo mette da solo).
// Niente librerie: Web Animations API, presente nei browser delle TV (Chromium 94+). Chi chiede meno movimento
// (prefers-reduced-motion) non vede animazioni.

const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const keyOf = (n) => (n.nodeType === 1 ? (n.getAttribute('data-card') || n.getAttribute('data-k') || n.id || null) : null);
const same = (a, b) => a.nodeType === b.nodeType && (a.nodeType !== 1 || a.tagName === b.tagName);
const KEEP_OPEN = new Set(['DETAILS', 'DIALOG']);

function patchAttrs(a, b){
  for (const { name } of [...a.attributes]){
    if (!b.hasAttribute(name) && !(name === 'open' && KEEP_OPEN.has(a.tagName))) a.removeAttribute(name);
  }
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.tagName === 'OPTION') a.selected = b.hasAttribute('selected');
  if (a.tagName === 'BUTTON' || a.tagName === 'INPUT' || a.tagName === 'SELECT') a.disabled = b.hasAttribute('disabled');
}

function patch(a, b){
  if (a.nodeType !== 1){ if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  patchAttrs(a, b);
  if (a.tagName === 'TEXTAREA') return;
  patchChildren(a, b);
}

function patchChildren(parent, next){
  const old = [...parent.childNodes];
  const keyed = new Map();
  for (const n of old){ const k = keyOf(n); if (k && !keyed.has(k)) keyed.set(k, n); }
  const used = new Set();
  const want = [...next.childNodes];
  let p = 0;
  want.forEach((nn, idx) => {
    let match = null;
    const k = keyOf(nn);
    if (k){ const c = keyed.get(k); if (c && !used.has(c) && same(c, nn)) match = c; }
    else {
      while (p < old.length && (used.has(old[p]) || keyOf(old[p]))) p++;
      if (p < old.length && same(old[p], nn)){ match = old[p]; p++; }
    }
    if (match){ used.add(match); patch(match, nn); } else match = nn;
    const at = parent.childNodes[idx];
    if (at !== match) parent.insertBefore(match, at || null);
  });
  while (parent.childNodes.length > want.length) parent.removeChild(parent.lastChild);
}

/** Aggiorna il contenuto di root perché sia uguale a html, toccando il meno possibile. */
export function morph(root, html){
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  patchChildren(root, tpl.content);
}

// Partenze imposte (10 §2, gesti.js): la carta lasciata dal dito su un punto d'arrivo vola al suo posto partendo da
// dove l'ha lasciata il dito, non dal posto che aveva in mano. Valgono per ogni snapshot finché chi le ha messe non le
// toglie (gesti.js le toglie quando la carta ha lasciato la mano, o quando torna in mano).
const partenze = new Map();
/** La carta k parte da r ({ left, top, width, height }, coordinate dello schermo); r null toglie la partenza. */
export function partenza(k, r){ if (r) partenze.set(k, r); else partenze.delete(k); }

/** Dove stanno adesso le carte (per identità). */
export function snapshot(root){
  const at = new Map();
  if (reduce()) return at;
  for (const el of root.querySelectorAll('[data-card]')){
    const k = el.getAttribute('data-card');
    if (!at.has(k)){ const r = el.getBoundingClientRect(); if (r.width) at.set(k, r); }
  }
  for (const [k, r] of partenze) at.set(k, r);
  return at;
}

const EASE = 'cubic-bezier(.2,.75,.25,1)';
/**
 * Fa scorrere le carte dal posto annotato in before al posto attuale.
 * deal: true quando la schermata è nuova (inizio di una partita): tutte le carte entrano a ondate.
 */
export function play(root, before, { deal = false } = {}){
  if (reduce() || !Element.prototype.animate) return;
  let wave = 0;
  for (const el of root.querySelectorAll('[data-card]')){
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const o = before?.get(el.getAttribute('data-card'));
    const base = getComputedStyle(el).transform;
    const t = base && base !== 'none' ? base : '';
    if (o && !deal){
      const dx = (o.left + o.width / 2) - (r.left + r.width / 2);
      const dy = (o.top + o.height / 2) - (r.top + r.height / 2);
      const s = o.width / r.width;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.02) continue;
      el.animate([
        { transform: `translate(${dx}px, ${dy}px) ${t} scale(${s})`, zIndex: 5 },
        { transform: t || 'none', zIndex: 5 },
      ], { duration: 420, easing: EASE });
    } else if (deal || (before && before.size)){
      el.animate([
        { opacity: 0, transform: `translateY(-18px) ${t} scale(.92)` },
        { opacity: 1, transform: t || 'none' },
      ], { duration: 300, delay: Math.min(wave++, 14) * 45, easing: EASE, fill: 'backwards' });
    }
  }
}
