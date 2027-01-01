// La misura di tools/qa/telefono.mjs: gira DENTRO la pagina (page.evaluate). → [{ tipo, che, px?, es? }]
export function misuraTelefono(){
  const out = [], nome = (el) => { const c = [...el.classList].filter((x) => !/^(acceso|sotto|scelta|turno|attiva|appena-presa)$/.test(x)).slice(0, 2).join('.'); return el.tagName.toLowerCase() + (c ? `.${c}` : ''); };
  const dove = (el) => { const p = el.parentElement?.closest('[class]'); return `${p && !p.matches('.tel') ? `${nome(p)} > ` : ''}${nome(el)}`; };
  const radice = document.scrollingElement, tel = document.querySelector('.tel');
  if (radice.scrollHeight > innerHeight + 1 && !tel?.classList.contains('alla-fine')) out.push({ tipo: 'pagina', che: 'scorre in verticale', px: radice.scrollHeight - innerHeight });
  if (radice.scrollWidth > innerWidth + 1) out.push({ tipo: 'pagina', che: 'scorre di lato', px: radice.scrollWidth - innerWidth });
  if (!tel) return out;
  const fine = tel.classList.contains('alla-fine');
  // un elenco lungo che si sfoglia ([data-elenco]: le figure di tutti gli altri nel Mercante) e
  // un conto da leggere fra una mano e l'altra ([data-lettura]) può scorrere anche lui; barra, mano e pulsanti no
  const legge = (el) => (tel.querySelector('.tel-tavolo [data-lettura]') && el.closest('.tel-tavolo')) || el.closest('[data-elenco]');
  // la fine della partita è una pagina da leggere: può scorrere, i pulsanti in fondo restano fermi
  for (const el of tel.querySelectorAll('*')){
    if (fine) break;
    const cs = getComputedStyle(el);
    if (!/auto|scroll/.test(cs.overflowY) || !el.clientHeight || legge(el)) continue;
    if (el.scrollHeight > el.clientHeight + 2) out.push({ tipo: 'scorre', che: dove(el), px: el.scrollHeight - el.clientHeight });
  }
  const ritaglio = (el) => {
    let { left: l, top: t, right: r, bottom: b } = el.getBoundingClientRect();
    l = Math.max(l, 0); t = Math.max(t, 0); r = Math.min(r, innerWidth); b = Math.min(b, innerHeight);
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement){
      const s = getComputedStyle(p); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const q = p.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); r = Math.min(r, q.right); b = Math.min(b, q.bottom);
    }
    return { l, t, r, b, w: Math.max(0, r - l), h: Math.max(0, b - t) };
  };
  // la fine è una pagina che si legge scorrendo in giù, ma di lato non deve uscire niente
  if (fine) for (const el of tel.querySelectorAll('li, b, button, p, h2, h3, .chi-nome, .conta, .pedina, .carta')){
    const r = el.getBoundingClientRect();
    if (r.width > 2 && r.height > 2 && !el.closest('.solo-voce, [data-fila], [data-scorre]') && el.checkVisibility() && (r.right > innerWidth + 1 || r.left < -1)){ out.push({ tipo: 'fuori', che: `a fine partita, di lato: ${dove(el)}`, px: Math.round(Math.max(r.right - innerWidth, -r.left)) }); break; }
  }
  const siVede = (el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); };
  // le cose per il lettore di schermo: ritagliate a niente, loro o un contenitore
  const nascosto = (el) => { for (let p = el; p && p !== tel; p = p.parentElement) if (/rect\(0|rect\(1px/.test(getComputedStyle(p).clip) || (p.offsetWidth !== undefined && p.offsetWidth <= 2)) return true; return false; };
  const somma = new Map();
  const conta = (tipo, el, px) => { const k = `${tipo}|${dove(el)}`; const x = somma.get(k) || { tipo, che: dove(el), n: 0, es: (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) }; x.n++; somma.set(k, x); };
  const mano = (el) => el.closest('.tel-mano');
  const cose = new Set([...tel.querySelectorAll('.carta, [data-play], [data-act], [data-drop], [data-trascina], button, input, [class*="posto"], .pedina')]);
  for (const el of cose){
    if (!siVede(el) || nascosto(el) || legge(el) || (mano(el) && el.querySelector('.carta')) || el.closest('.carta') !== el && el.closest('.carta') || (fine && !el.closest('.tel-fine-piede, .tel-barra'))) continue;
    if (el.closest('.t-striscia, [data-fila], .in-fila [data-scorre], .sm-dorso-mio')) continue;   // la fila dei posti con tanti giocatori scorre di lato e segue chi gioca
    const r = el.getBoundingClientRect(), q = ritaglio(el);
    // le carte della mano possono continuare sotto il bordo (si legge l'indice in alto): devono vedersi larghe intere e per un terzo in alto
    const inMano = el.matches('.carta') && mano(el);
    const ok = inMano ? q.w >= r.width * .9 && q.h >= r.height * .32 && q.t <= r.top + 2 : q.w >= r.width * .8 && q.h >= r.height * .8;
    if (!ok){ conta('fuori', el); continue; }
    if (!el.matches('button, input, [data-play], [data-act], [data-trascina], [data-drop]') || el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
    // il pezzo che il dito trova libero
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let y = q.t + 1.5; y < q.b; y += 3) for (let x = q.l + 1.5; x < q.r; x += 3){ const s = document.elementFromPoint(x, y); if (s && (s === el || el.contains(s))){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    const lw = x1 - x0 + 3, lh = y1 - y0 + 3;
    if ((lw < 24 || lh < 24) && !(lw >= 18 && lh >= 40)) conta('tocco', el);   // una carta stretta ma alta si tocca
  }
  for (const x of somma.values()) out.push({ tipo: x.tipo, che: x.che, px: x.n, es: x.es });
  // scritte tagliate
  const visti = new Set();
  for (const el of tel.querySelectorAll('*')){
    if (fine || legge(el) || el.closest('svg, .carta, .solo-voce, .t-striscia, [data-fila], .in-fila [data-scorre], .nc-corre') || !siVede(el) || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    // solo le parole di questo elemento, non quelle per il lettore di schermo che ha dentro
    const g = document.createRange(), q = ritaglio(el); let r = null;
    for (const nodo of el.childNodes){ if (nodo.nodeType !== 3 || !nodo.textContent.trim()) continue; g.selectNodeContents(nodo); const x = g.getBoundingClientRect(); r = r ? { left: Math.min(r.left, x.left), right: Math.max(r.right, x.right), top: Math.min(r.top, x.top), bottom: Math.max(r.bottom, x.bottom), width: 1e3, height: Math.max(r.bottom, x.bottom) - Math.min(r.top, x.top) } : x; }
    if (nascosto(el)) continue;   // per la voce soltanto
    const cs = getComputedStyle(el), se = el.getBoundingClientRect();
    const taglia = /hidden|clip/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1 && !el.querySelector('.solo-voce') && cs.textOverflow !== 'ellipsis';
    // un nome lungo che finisce con i puntini va bene se ne restano almeno 28 px
    if (cs.textOverflow === 'ellipsis' && el.clientWidth >= Math.min(28, r.width - 1)) continue;
    if (se.width <= 2 || r.width <= 2) continue;
    if (taglia || q.r < r.right - 3 || q.l > r.left + 3 || q.b < r.bottom - r.height * .3 || q.t > r.top + r.height * .3){ const k = dove(el); if (!visti.has(k)){ visti.add(k); out.push({ tipo: 'testo', che: k, es: el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) }); } }
  }
  return out;
}
