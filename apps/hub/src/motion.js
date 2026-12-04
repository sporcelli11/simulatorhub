// Movimento · perché le mosse si vedano «scorrere» invece di saltare (08-storie-e-percorso §7, momenti M1-M4).
// 1) morph(radice, html): aggiorna la pagina cambiando solo ciò che è cambiato. Gli elementi restano gli stessi, quindi
//    le transizioni CSS funzionano (una carta scelta si alza piano), lo scorrimento e il fuoco non si perdono e le
//    animazioni CSS non ripartono a ogni aggiornamento. Le carte (data-card) si riconoscono per identità.
// 2) snapshot + play: tecnica FLIP. Prima dell'aggiornamento si annota dove sta ogni carta (e chi doveva giocare, chi
//    prende, che cosa diceva il momento); dopo:
//    M1 la carta giocata scivola dal posto vecchio al tavolo (--dur-3), la mano chiude il vuoto (--dur-2); la carta
//       dell'altro, nuova sul tavolo, parte dal suo posto (.turno);
//    M2 le carte prese, sparite dal tavolo, scivolano verso chi prende (.prende) e svaniscono (--dur-4). La pausa che fa
//       vedere la presa (almeno 400 ms) è nei fotogrammi dei giochi (ui.frames): è un tempo del gioco, non un token,
//       quindi resta anche con meno movimento;
//    M3 le carte nuove entrano dalla direzione del mazzo, a ondate di 40 ms (--dur-3);
//    M4 il momento cambia testo con una dissolvenza e, quando diventa «tocca a te», fa un solo impulso (1 → 1,02 → 1).
//    M5, M9 e M10 sono transizioni e animazioni CSS (cards.css, partita.css).
// Regole (§7.1): solo transform e opacity; al massimo 12 elementi in movimento per aggiornamento; niente animazioni
// infinite; tempi dai token --dur-1…4 di tokens.css (sulla TV ×1,25, tv.css). Con prefers-reduced-motion i token
// valgono 0 e qui non si anima niente. Niente librerie: Web Animations API, presente nei browser delle TV (Chromium 94+).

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

/** Un token di durata (es. '--dur-3') in millisecondi, letto dal CSS: 0 se manca o con meno movimento. */
export function durata(name){
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const n = parseFloat(v);
    return Number.isFinite(n) ? (/ms$/.test(v) ? n : n * 1000) : 0;
  } catch { return 0; }
}

const CURVA = 'cubic-bezier(.2,.8,.2,1)';   // §7.1: curva unica per entrare e muovere
const ESCE = 'ease-in';                     // solo per uscire
const MAX = 12;                             // elementi in movimento insieme, al massimo
const ONDA = 40;                            // M3: ondate di 40 ms
// dove sta il mazzo, gioco per gioco (M3): le carte nuove arrivano da lì
const MAZZO = '.mazzo-tavolo, .bt-mazzo, .sc-mazzo, .rm-mazzo, .s4-mazzo';
const centro = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const rettangolo = (root, sel) => { const r = root.querySelector(sel)?.getBoundingClientRect(); return r && r.width ? r : null; };


// Partenze imposte (10 §2, gesti.js): la carta lasciata dal dito su un punto d'arrivo vola al suo posto partendo da
// dove l'ha lasciata il dito, non dal posto che aveva in mano. Valgono per ogni snapshot finché chi le ha messe non le
// toglie (gesti.js le toglie quando la carta ha lasciato la mano, o quando torna in mano).
const partenze = new Map();
/** La carta k parte da r ({ left, top, width, height }, coordinate dello schermo); r null toglie la partenza. */
export function partenza(k, r){ if (r) partenze.set(k, r); else partenze.delete(k); }
/** Dove stanno adesso le carte (per identità), chi doveva giocare, chi prende e che cosa dice il momento. */
export function snapshot(root){
  const at = new Map();
  if (reduce() || !durata('--dur-3')) return at;
  for (const el of root.querySelectorAll('[data-card]')){
    const k = el.getAttribute('data-card');
    if (!at.has(k)){ const r = el.getBoundingClientRect(); if (r.width) at.set(k, { r, el, mano: !!el.closest('.tel-mano') }); }
  }
  at.turno = rettangolo(root, '.turno');     // M1: la carta nuova dell'altro parte dal suo posto
  at.prende = rettangolo(root, '.prende');   // M2: le carte prese vanno da chi prende
  const m = root.querySelector('.momento');
  at.momento = m ? { testo: m.textContent.trim(), tocca: m.classList.contains('tocca') } : null;
  // partenza imposta dal dito (gesti.js): cambia solo da dove parte, la carta resta quella di prima (el, mano)
  for (const [k, r] of partenze){ const o = at.get(k); at.set(k, { r, el: o?.el, mano: o ? o.mano : true }); }
  return at;
}

/** M4: il momento cambia testo con una dissolvenza; quando diventa «tocca a te», un solo impulso. */
function momento(root, before, d2){
  const m = root.querySelector('.momento'), span = m?.firstElementChild;
  if (!span || !before?.momento) return 0;
  const testo = m.textContent.trim(), tocca = m.classList.contains('tocca');
  if (testo === before.momento.testo && tocca === before.momento.tocca) return 0;
  const impulso = tocca && !before.momento.tocca;
  span.animate(impulso
    ? [{ opacity: 0, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1.02)', offset: .5 }, { opacity: 1, transform: 'scale(1)' }]
    : [{ opacity: 0 }, { opacity: 1 }], { duration: d2, easing: CURVA });
  return 1;
}

/** M2: una carta sparita dal tavolo (presa) scivola verso chi prende e svanisce, sopra la pagina. */
function vaVia(root, o, verso, d4){
  const g = o.el.cloneNode(true), r = o.r;
  g.classList.remove('scelta', 'presa', 'bersaglio');
  g.removeAttribute('data-card'); g.removeAttribute('data-play');
  g.setAttribute('aria-hidden', 'true');
  Object.assign(g.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
    margin: '0', zIndex: '25', pointerEvents: 'none' });
  g.style.setProperty('--cw', `${r.width}px`);
  root.appendChild(g);
  const a = centro(r), b = verso ? centro(verso) : { x: a.x, y: a.y };
  const fine = () => g.remove();
  const anim = g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(.5)`, opacity: 0 }],
    { duration: d4, easing: ESCE, fill: 'forwards' });
  anim.onfinish = fine; anim.oncancel = fine;
  setTimeout(fine, d4 + 200);   // in ogni caso, il fantasma non resta
}

/**
 * Fa scorrere le carte dal posto annotato in before al posto attuale (M1-M4).
 * deal: true quando la schermata è nuova (inizio di una partita): le carte entrano a ondate dal mazzo (M3).
 */
export function play(root, before, { deal = false } = {}){
  // M9: su una schermata nuova (si apre la pagina, si torna al tavolo) gli eventi già successi non si rivedono
  if (deal) for (const e of root.querySelectorAll('.evento')) for (const a of e.getAnimations?.() || []) a.finish();
  if (reduce() || !Element.prototype.animate) return;
  const d2 = durata('--dur-2'), d3 = durata('--dur-3'), d4 = durata('--dur-4');
  if (!d3) return;   // token a 0: niente movimento
  let n = momento(root, before, d2);
  const mosse = [], nuove = [], ora = new Set();
  for (const el of root.querySelectorAll('[data-card]')){
    const k = el.getAttribute('data-card'); ora.add(k);
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const o = !deal && before?.get(k);
    const mano = !!el.closest('.tel-mano');
    if (o){
      const dx = centro(o.r).x - centro(r).x, dy = centro(o.r).y - centro(r).y, s = o.r.width / r.width;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.02) continue;
      mosse.push({ el, dx, dy, s, d: Math.hypot(dx, dy), dur: o.mano && mano ? d2 : d3 });   // M1: nella mano --dur-2
    } else if (deal || (before && before.size)) nuove.push({ el, r, mano });
  }
  // M1: prima le carte che fanno più strada (la carta giocata), poi la mano che chiude il vuoto
  mosse.sort((a, b) => b.d - a.d);
  for (const m of mosse){
    if (n >= MAX) break;
    const base = getComputedStyle(m.el).transform, t = base && base !== 'none' ? base : '';
    m.el.style.zIndex = '5';
    const a = m.el.animate([{ transform: `translate(${m.dx}px, ${m.dy}px) ${t} scale(${m.s})` }, { transform: t || 'none' }], { duration: m.dur, easing: CURVA });
    const via = () => { m.el.style.zIndex = ''; };
    a.onfinish = via; a.oncancel = via;
    n++;
  }
  // M2: le carte sparite dal tavolo (prese) vanno da chi prende
  if (before?.size && !deal){
    for (const [k, o] of before){
      if (n >= MAX) break;
      if (ora.has(k) || o.mano || !o.el) continue;
      vaVia(root, o, before.prende, d4); n++;
    }
  }
  // M3 e M1: le carte nuove. Una sola carta nuova sul tavolo è la carta dell'altro: parte dal suo posto; le altre
  // (distribuzione, carte pescate) dal mazzo, a ondate. Prima quelle della mano.
  const mazzo = rettangolo(root, MAZZO);
  const sulTavolo = nuove.filter((x) => !x.mano);
  nuove.sort((a, b) => Number(b.mano) - Number(a.mano));
  let onda = 0;
  for (const x of nuove){
    if (n >= MAX) break;
    const da = !deal && !x.mano && sulTavolo.length === 1 && before?.turno ? before.turno : mazzo;
    const c = centro(x.r), o = da ? centro(da) : { x: c.x, y: c.y - 18 };
    const s = da ? Math.min(1, Math.max(.5, da.width / x.r.width)) : .92;
    const base = getComputedStyle(x.el).transform, t = base && base !== 'none' ? base : '';
    x.el.animate([
      { opacity: 0, transform: `translate(${o.x - c.x}px, ${o.y - c.y}px) ${t} scale(${s})` },
      { opacity: 1, offset: .35 },
      { opacity: 1, transform: t || 'none' },
    ], { duration: d3, delay: onda++ * ONDA, easing: CURVA, fill: 'backwards' });
    n++;
  }
}
