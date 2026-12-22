// Misure nella pagina, comuni ai controlli del redesign (docs/gaming-hub/redesign/00-direzione-creativa.md §9.0):
// testi (misura, peso, contrasto WCAG), bersagli da toccare, carte (larghezza e indice), testi sovrapposti, parole
// spezzate fra due righe, trabocco; le informazioni come entità (14-informazioni-come-entita.md §8: testi della TV
// ≥ 28 px, aria-label, nomi dei pulsanti, icone e numeri, chip ed etichette, pallini, «mezzanotte»). I posti già noti
// stanno in lib/da-convertire.mjs (DA_CONVERTIRE): problemi() non li segnala finché qualcuno non li converte.
// pageAudit() gira DENTRO la pagina: page.evaluate(pageAudit). problemi() gira in node sul risultato.
// Nato da team/ds/audit-lib.mjs (agente 4); dal passo 0 non lo modifica nessun pacchetto fino all'unione.
import { appendFileSync } from 'node:fs';
import { CON_NUMERO, CON_VALORE } from '../../../apps/hub/src/icons.js';
import { daConvertire } from './da-convertire.mjs';

/** Da usare con page.evaluate(pageAudit). → { vw, vh, scrollW, texts, targets, cards, overlaps, spezzate, entita } */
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

  const texts = [], boxes = [], spezzate = [], entita = [], tagliati = [];
  // il testo che si vede dentro un elemento: senza icone e senza i testi solo per il lettore di schermo (.solo-voce)
  const testoVisto = (el) => { let t = ''; const giu = (n) => { if (n.nodeType === 3){ t += n.textContent; return; } if (n.nodeType !== 1 || n.matches('svg, .solo-voce')) return; const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return; for (const c of n.childNodes) giu(c); }; giu(el); return t.replace(/\s+/g, ' ').trim(); };
  const primoTesto = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()){ const p = n.parentElement; if (p.closest('svg, .solo-voce, [aria-hidden="true"]') || !n.textContent.trim()) continue; if (!p.getClientRects().length) continue; return n.textContent.replace(/\s+/g, ' ').trim(); } return ''; };
  for (const el of document.querySelectorAll('body *')){
    // .solo-voce: il testo per il lettore di schermo, nascosto alla vista (dati.js): non si misura
    if (el.closest('svg, .solo-voce') || ['SCRIPT', 'STYLE', 'OPTION'].includes(el.tagName)) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (!own || !vis(el)) continue;
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize), weight = Number(cs.fontWeight);
    const { bg, img } = bgOf(el);
    const col = parse(cs.color); const op = opacityOf(el);
    if (op === 0) continue;   // solo per il lettore di schermo: non si vede, quindi non ha misura né contrasto
    const fg = over([col[0], col[1], col[2], col[3] * op], bg);
    const cr = ratio(fg, bg);
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    if (/mezzanotte/i.test(own)) entita.push({ regola: 'mezzanotte', el: path(el), testo: own.slice(0, 60) });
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
    // testo tagliato: il testo è più largo (o più alto) della scatola che lo taglia (puntini o taglio netto). Si guarda
    // l'elemento e i suoi antenati che tagliano; fuori dalle carte, dai campi e da ciò che scorre apposta
    if (!el.closest('.carta, input, textarea, select, [data-scorre]') && op > 0.05 && tagliati.length < 30){
      const range = document.createRange(); range.selectNodeContents(el);
      const tr = range.getBoundingClientRect();
      for (let e = el, k = 0; e && e !== document.body && k < 6; e = e.parentElement, k++){
        const c = getComputedStyle(e);
        const tx = /hidden|clip/.test(c.overflowX), ty = /hidden|clip/.test(c.overflowY);
        if (!tx && !ty) { if (/auto|scroll/.test(c.overflowX + c.overflowY)) break; continue; }
        const b = e.getBoundingClientRect();
        if (b.width <= 2 || /rect\(/.test(c.clip)) break;   // testo solo per il lettore di schermo (1 px, clip): non è un taglio
        const fuoriX = tx && (tr.right > b.right + 1.5 || tr.left < b.left - 1.5 || (e === el && e.scrollWidth > e.clientWidth + 2 && tr.width > b.width + 1));
        const fuoriY = ty && e === el && c.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 2;
        if (fuoriX || fuoriY){ tagliati.push({ el: path(el), testo: own.slice(0, 40) }); break; }
      }
    }
    // per le sovrapposizioni: i testi fuori dalle carte (le carte a ventaglio si coprono apposta) e fuori dai testi solo
    // per il lettore di schermo (1 px con clip: i conti chiusi dei posti compatti, G22), il cui rettangolo resta lungo
    const soloVoce = () => { for (let e = el, k = 0; e && e !== document.body && k < 4; e = e.parentElement, k++){ if (/rect\(/.test(getComputedStyle(e).clip) && e.getBoundingClientRect().width <= 2) return true; } return false; };
    if (!el.closest('.carta, .solo-voce') && op > 0.05 && !soloVoce()){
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
  // ---- informazioni come entità (14 §8): i fatti; problemi() li giudica con il registro delle icone ----
  const norma = (t) => t.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  // aria-label su un elemento senza ruolo (p, span, div…: ARIA vieta di dare un nome a generic e paragraph): il lettore
  // di schermo lo ignora o lo legge a metà. section, ul, ol, li possono avere un nome
  for (const el of document.querySelectorAll('p[aria-label], span[aria-label], div[aria-label], small[aria-label], b[aria-label], strong[aria-label], i[aria-label], em[aria-label]')){
    if (el.hasAttribute('role') || !vis(el) || el.closest('[aria-hidden="true"]')) continue;
    entita.push({ regola: 'aria-label', el: path(el), testo: el.getAttribute('aria-label').slice(0, 60) });
  }
  // il nome di un collegamento o di un pulsante comincia con il testo che si vede (le iniziali e il «+» non contano)
  for (const el of document.querySelectorAll('a[href][aria-label], button[aria-label], [role="button"][aria-label], [role="radio"][aria-label], summary[aria-label]')){
    if (!vis(el)) continue;
    const primo = primoTesto(el), nome = el.getAttribute('aria-label');
    if (primo.length > 1 && !norma(nome).startsWith(norma(primo))) entita.push({ regola: 'nome', el: path(el), testo: primo.slice(0, 40), nome: nome.slice(0, 60) });
  }
  // icone: accanto a un numero nudo (il testo del contenitore è solo cifre), e quelle che accompagnano un valore
  for (const svg of document.querySelectorAll('svg.ico[data-ico]')){
    const p = svg.parentElement;
    if (!p || p.closest('.carta') || !vis(p)) continue;
    const ico = svg.getAttribute('data-ico'), t = testoVisto(p);
    if (/^[+\-−]?\d+([\-–/]\d+)?'?$/.test(t)) entita.push({ regola: 'numero', el: path(p), ico, testo: t });
    if (p.matches('.dato, .conta')) entita.push({ regola: 'valore', el: path(p), ico, testo: t.slice(0, 30) });
  }
  // chip che non si toccano, etichette che sembrano da toccare
  const tocca = (el) => el.matches('a[href], button, label, input, select, summary, [role="button"], [role="radio"], [role="checkbox"], [role="switch"], [role="tab"]');
  for (const el of document.querySelectorAll('.chip')){
    if (vis(el) && !tocca(el)) entita.push({ regola: 'chip', el: path(el), testo: testoVisto(el).slice(0, 30) });
  }
  for (const el of document.querySelectorAll('.dato, .stato-etichetta, .persona-segno, .gioco-etichetta')){
    if (!vis(el) || el.closest('a[href], button, label')) continue;
    if (el.tabIndex >= 0 || el.hasAttribute('tabindex') || getComputedStyle(el).cursor === 'pointer') entita.push({ regola: 'etichetta', el: path(el), testo: testoVisto(el).slice(0, 30) });
  }
  // pallini: tondi piccoli e pieni, senza testo né icona (uno stato detto solo con un colore)
  for (const el of document.querySelectorAll('body *')){
    if (el.closest('svg, .carta, .casella, .burst, .pedina, .qr-lega, input') || el.children.length) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.width > 16 || Math.abs(r.width - r.height) > 2 || el.textContent.trim()) continue;
    const cs = getComputedStyle(el), rag = parseFloat(cs.borderTopLeftRadius), rp = /%$/.test(cs.borderTopLeftRadius);
    if (!((rp && rag >= 40) || (!rp && rag >= r.width / 2 - 1)) || parse(cs.backgroundColor)[3] < .5 || !vis(el)) continue;
    entita.push({ regola: 'pallino', el: path(el) });
  }
  return { vw: innerWidth, vh: innerHeight, scrollW: document.documentElement.scrollWidth, texts, targets, cards, overlaps, spezzate, tagliati, entita };
}

/**
 * Elenco dei problemi di una misura, con le soglie della direzione creativa (§4.3, §8, §10.3).
 * opts.schermo: 'telefono' | 'tv'. Testo minimo 13 px sul telefono (--fs-1) e 24 px sulla TV; bersagli 44 × 44
 * (sulla TV non si tocca: non si controllano); indice delle carte ≥ 12 px sul telefono e ≥ 26 px sulla TV.
 * opts.entita (sì di base): i controlli delle informazioni come entità (14 §8). Sulla TV i testi tra 24 e 28 px sono
 * «testo TV di …» (la soglia nuova è 28 px a 1920×1080). I posti già noti (lib/da-convertire.mjs) non si segnalano.
 */
export function problemi(m, { schermo = 'telefono', testoMin, indiceMin, bersagli = schermo !== 'tv', sovrapposizioni = true, entita = true } = {}){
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
  for (const t of m.tagliati || []) out.push(`testo tagliato: «${t.testo}» (${t.el})`);
  if (entita) out.push(...problemiEntita(m, { schermo, minT }));
  return out;
}

/** Testo TV minimo per le informazioni (14 §5): 28 px a 1920×1080. */
export const TESTO_TV_MIN = 28;
/** I problemi delle informazioni come entità (14 §8), senza i posti di lib/da-convertire.mjs. */
export function problemiEntita(m, { schermo = 'telefono', minT = schermo === 'tv' ? 24 : 13 } = {}){
  const out = [];
  // MISURE_ENTITA=<file>: scrive ogni posto trovato, anche quelli della lista, una riga JSON per posto (per chi
  // converte: l'elenco intero, che i controlli tagliano ai primi quattro)
  const elenco = typeof process !== 'undefined' ? process.env?.MISURE_ENTITA : '';
  const segnala = (regola, chiave, testo) => {
    if (elenco) appendFileSync(elenco, `${JSON.stringify({ regola, chiave, testo })}\n`);
    if (!daConvertire(regola, chiave)) out.push(testo);
  };
  if (schermo === 'tv'){
    for (const t of m.texts){
      if (t.size >= minT && t.size < TESTO_TV_MIN && !/carta/.test(t.el)) segnala('testo TV', t.el, `testo TV di ${t.size} px < ${TESTO_TV_MIN}: «${t.text}» (${t.el})`);
    }
  }
  for (const e of m.entita || []){
    const chiave = `${e.el}${e.ico ? ` ico:${e.ico}` : ''}`;
    if (e.regola === 'aria-label') segnala('aria-label senza ruolo', chiave, `aria-label senza ruolo: «${e.testo}» (${e.el})`);
    else if (e.regola === 'nome') segnala('nome che non comincia dal testo visibile', chiave, `nome che non comincia dal testo visibile: «${e.testo}» → «${e.nome}» (${e.el})`);
    else if (e.regola === 'numero' && !CON_NUMERO.includes(e.ico)) segnala('icona e numero nudo', chiave, `icona e numero nudo: ${e.ico} «${e.testo}» (${e.el})`);
    else if (e.regola === 'valore' && !CON_VALORE.includes(e.ico)) segnala('icona fuori dal vocabolario dei valori', chiave, `icona fuori dal vocabolario dei valori: ${e.ico} «${e.testo}» (${e.el})`);
    else if (e.regola === 'chip') segnala('chip che non si tocca', chiave, `chip che non si tocca: «${e.testo}» (${e.el})`);
    else if (e.regola === 'etichetta') segnala('etichetta che si tocca', chiave, `etichetta che si tocca: «${e.testo}» (${e.el})`);
    else if (e.regola === 'pallino') segnala('pallino senza parola', chiave, `pallino senza parola (${e.el})`);
    else if (e.regola === 'mezzanotte') segnala('mezzanotte', chiave, `«mezzanotte» in un testo: «${e.testo}» (${e.el})`);
  }
  return out;
}

/** Le scritte che informano (nome, pedina, contatori, etichette) che una carta o una figura copre (valutazione 3 e 6:
 *  le carte della tavola sul posto di Bruno, il cartellino del Mercante sul nome). Per ogni scritta si guardano 9 punti
 *  della parte che si vede, quattro sui bordi (valutazione dopo l'unione, 16: la presa della Briscola copriva solo la
 *  fine della pillola «carte prese» di Bruno e i 5 punti in mezzo non la vedevano): se in uno sta sopra una carta che
 *  non la contiene, è coperta. Si usa nel browser (page.evaluate). root: '.tel-tavolo' o
 *  '.tv-tavolo'. → ['«Bruno» sotto div.carta.c-B7', …] */
export function copertiDaCarte(root){
  const box = document.querySelector(root);
  if (!box) return [];
  const vis = (el) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement){ const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; } return true; };
  const a = box.getBoundingClientRect();
  const out = new Set();
  for (const el of box.querySelectorAll('.chi-nome, .pedina, .conta, .targhetta, .stato-etichetta, .mr-fig-nome')){
    if (el.closest('.carta, .solo-voce') || !vis(el)) continue;
    const r = el.getBoundingClientRect();
    const L = Math.max(r.left, a.left, 0), R = Math.min(r.right, a.right, innerWidth), T = Math.max(r.top, a.top, 0), B = Math.min(r.bottom, a.bottom, innerHeight);
    if (R - L < 2 || B - T < 2) continue;
    for (const [fx, fy] of [[.5, .5], [.2, .3], [.8, .3], [.2, .7], [.8, .7], [.04, .5], [.96, .5], [.5, .1], [.5, .9]]){
      const top = document.elementFromPoint(L + (R - L) * fx, T + (B - T) * fy);
      if (!top || el.contains(top) || top.contains(el)) continue;
      const c = top.closest('.carta, .mr-fig');
      if (c && !c.contains(el)){ out.add(`«${(el.textContent.trim() || el.className).slice(0, 24)}» sotto ${c.tagName.toLowerCase()}.${[...c.classList].slice(0, 3).join('.')}`); break; }
    }
  }
  return [...out];
}
