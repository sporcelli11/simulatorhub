// Misure nella pagina, comuni ai controlli del redesign (docs/gaming-hub/redesign/00-direzione-creativa.md §9.0):
// testi (misura, peso, contrasto WCAG), bersagli da toccare, carte (larghezza e indice), testi sovrapposti, parole
// spezzate fra due righe, trabocco.
// pageAudit() gira DENTRO la pagina: page.evaluate(pageAudit). problemi() gira in node sul risultato.
// Nato da team/ds/audit-lib.mjs (agente 4); dal passo 0 non lo modifica nessun pacchetto fino all'unione.

/** Da usare con page.evaluate(pageAudit). → { vw, vh, scrollW, texts, targets, cards, overlaps, spezzate } */
export function pageAudit(){
  const parse = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return [0, 0, 0, 0]; const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const over = (t, b) => { const a = t[3] + b[3] * (1 - t[3]); if (!a) return [0, 0, 0, 0]; return [0, 1, 2].map((i) => (t[i] * t[3] + b[i] * b[3] * (1 - t[3])) / a).concat([a]); };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); };
  const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  const name = (el) => el.tagName.toLowerCase() + (el.classList.length ? '.' + [...el.classList].slice(0, 3).join('.') : '');
  const path = (el) => { const out = []; for (let e = el; e && e !== document.body && out.length < 3; e = e.parentElement) out.unshift(name(e)); return out.join(' > '); };
  function bgOf(el){
    const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e);
    let bg = [255, 255, 255, 1], img = false;
    for (let i = chain.length - 1; i >= 0; i--){
      const cs = getComputedStyle(chain[i]);
      bg = over(parse(cs.backgroundColor), bg);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') img = true;
    }
    return { bg, img };
  }
  const opacityOf = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; return el.checkVisibility ? el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true }) : true; };

  const texts = [], boxes = [], spezzate = [];
  for (const el of document.querySelectorAll('body *')){
    if (el.closest('svg') || ['SCRIPT', 'STYLE', 'OPTION'].includes(el.tagName)) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (!own || !vis(el)) continue;
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize), weight = Number(cs.fontWeight);
    const { bg, img } = bgOf(el);
    const col = parse(cs.color); const op = opacityOf(el);
    const fg = over([col[0], col[1], col[2], col[3] * op], bg);
    const cr = ratio(fg, bg);
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    texts.push({ el: path(el), text: own.slice(0, 40), size: Math.round(size * 10) / 10, weight, family: cs.fontFamily.split(',')[0].replace(/['"]/g, ''),
      fg: hex(fg), bg: hex(bg), bgImg: img, ratio: Math.round(cr * 100) / 100, need: large ? 3 : 4.5, ok: cr >= (large ? 3 : 4.5), op: Math.round(op * 100) / 100 });
    // una parola spezzata a metà fra due righe («Scop / a» nella barra): mai, fuori dalle carte e dai testi nascosti
    if (!el.closest('.carta') && op > 0.05 && spezzate.length < 20){
      for (const n of el.childNodes){
        if (n.nodeType !== 3) continue;
        for (const w of n.textContent.matchAll(/\S{4,}/g)){
          const rr = document.createRange(); rr.setStart(n, w.index); rr.setEnd(n, w.index + w[0].length);
          const righe = new Set([...rr.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)));
          if (righe.size > 1) spezzate.push({ el: path(el), parola: w[0] });
        }
      }
    }
    // per le sovrapposizioni: i testi fuori dalle carte (le carte a ventaglio si coprono apposta)
    if (!el.closest('.carta') && op > 0.05){
      const range = document.createRange(); range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      if (r.width >= 1 && r.height >= 1) boxes.push({ el, label: own.slice(0, 30), r });
    }
  }
  const overlaps = [];
  for (let i = 0; i < boxes.length && overlaps.length < 40; i++){
    for (let j = i + 1; j < boxes.length; j++){
      const a = boxes[i], b = boxes[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 2 && h > 2) overlaps.push({ a: path(a.el), testoA: a.label, b: path(b.el), testoB: b.label, w: Math.round(w), h: Math.round(h) });
    }
  }
  const targets = [];
  for (const el of document.querySelectorAll('a[href], button, input, select, summary, [data-play], [role="button"]')){
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    targets.push({ el: path(el), label: (el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), ok: r.width >= 44 && r.height >= 44, ok24: r.width >= 24 && r.height >= 24 });
  }
  const cards = [];
  for (const el of document.querySelectorAll('.carta, .mr-fig')){
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    // indice: .carta-indice (napoletane, se acceso) o .carta-angolo (francesi); null se la carta non ne mostra
    const corner = [...el.querySelectorAll('.carta-indice, .carta-angolo')].find(vis);
    const ctx = el.closest('.tel-mano') ? 'mano' : el.closest('.tel-tavolo') ? 'tavolo-tel' : el.closest('.tv-tavolo') ? 'tavolo-tv' : el.closest('.tv-fine,.tel-fine') ? 'fine' : 'menu';
    cards.push({ ctx, cls: [...el.classList].filter((c) => !/^seme-|^m-/.test(c)).join(' '), w: Math.round(r.width), h: Math.round(r.height),
      corner: corner ? Math.round(corner.getBoundingClientRect().height * 10) / 10 : null, cornerFont: corner ? parseFloat(getComputedStyle(corner).fontSize) : null });
  }
  return { vw: innerWidth, vh: innerHeight, scrollW: document.documentElement.scrollWidth, texts, targets, cards, overlaps, spezzate };
}

/**
 * Elenco dei problemi di una misura, con le soglie della direzione creativa (§4.3, §8, §10.3).
 * opts.schermo: 'telefono' | 'tv'. Testo minimo 13 px sul telefono (--fs-1) e 24 px sulla TV; bersagli 44 × 44
 * (sulla TV non si tocca: non si controllano); indice delle carte ≥ 12 px sul telefono e ≥ 26 px sulla TV.
 */
export function problemi(m, { schermo = 'telefono', testoMin, indiceMin, bersagli = schermo !== 'tv', sovrapposizioni = true } = {}){
  const out = [];
  const minT = testoMin ?? (schermo === 'tv' ? 24 : 13), minI = indiceMin ?? (schermo === 'tv' ? 26 : 12);
  if (m.scrollW > m.vw + 1) out.push(`trabocco orizzontale: ${m.scrollW} px su ${m.vw}`);
  for (const t of m.texts){
    if (!t.ok && !t.bgImg) out.push(`contrasto ${t.ratio} < ${t.need}: «${t.text}» (${t.el}, ${t.fg} su ${t.bg})`);
    if (t.size < minT && !/carta/.test(t.el)) out.push(`testo di ${t.size} px < ${minT}: «${t.text}» (${t.el})`);
  }
  if (bersagli) for (const b of m.targets) if (!b.ok) out.push(`bersaglio ${b.w}×${b.h} < 44: «${b.label}» (${b.el})`);
  for (const c of m.cards) if (c.corner != null && c.cornerFont < minI && c.ctx !== 'menu') out.push(`indice di ${c.cornerFont} px < ${minI} (${c.ctx}, carta larga ${c.w})`);
  if (sovrapposizioni) for (const o of m.overlaps) out.push(`testi sovrapposti ${o.w}×${o.h}: «${o.testoA}» e «${o.testoB}»`);
  for (const w of m.spezzate || []) out.push(`parola spezzata fra due righe: «${w.parola}» (${w.el})`);
  return out;
}
