// Giochi calati in colonne (tavolo «tutto in uno schermo» del telefono, richiesta dell'utente dell'08/12/2026: nel
// Burraco 2 contro 2 doveva scorrere lo schermo). Sul telefono in verticale, con .tel.compatto, ogni gioco calato è
// una colonna: le carte una sotto l'altra, di ognuna si vede l'angolo con numero e seme, l'ultima intera. Qui si
// sceglie la misura delle carte perché tutte le colonne di una parte stiano nel suo riquadro, senza scorrere:
//   - la larghezza della carta (--cwm) viene dall'altezza del riquadro e dalla colonna più lunga, mai oltre MAX;
//   - se le colonne non stanno affiancate si accostano (--passo negativo), ma di ognuna resta in vista almeno il 58%
//     della carta, cioè l'angolo con numero e seme;
//   - in ogni colonna il passo fra una carta e l'altra (--s) è il 42% della carta, meno se la colonna è lunga; quando
//     il riquadro è basso la prima carta tiene l'angolo intero (--s1), quelle in mezzo si stringono, l'ultima è intera.
// Il riquadro ([data-colonne]) ha altezza e larghezza decise dal guscio (flex), non dal contenuto: le misure non
// cambiano il riquadro. Senza .tel.compatto, o in orizzontale, le proprietà si tolgono e vale il CSS del gioco.
const MAX = 84, MIN = 30, LEGGIBILE = 40, PASSO = 0.42, ANGOLO = 0.32, STRETTA = 2, GAP = 6, VISTA = 0.58;
// sotto questa larghezza (px) le colonne chiudibili si chiudono a mazzetto, una alla volta (la più lunga per prima)
const CHIUDI_SOTTO = 42;
const PROPRIETA = ['--cwm', '--passo'];

function pulisci(el){
  for (const p of PROPRIETA) el.style.removeProperty(p);
  for (const c of el.children){ c.style.removeProperty('--s'); c.style.removeProperty('--s1'); c.classList.remove('chiusa'); }
  el.style.removeProperty('margin-right');
}

/** Misure di un riquadro: W e H in px, le colonne con quante carte hanno. Funzione pura (si prova senza browser).
 *  → { cw, passo, s: [passo di ogni colonna], s1: [passo dopo la prima carta] } */
export function misureColonne(W, H, carte, rapporto = 1.6, max = MAX){
  const k = carte.length;
  if (!k || W <= 0 || H <= 0) return null;
  const N = Math.max(...carte);
  let cw = Math.min(max, H / (rapporto + PASSO * (N - 1)));
  // riquadro basso (telefoni da 640): le carte non scendono sotto LEGGIBILE se la colonna più lunga ci sta con la prima
  // carta leggibile, l'ultima intera e quelle in mezzo strette (STRETTA px): di una scala contano i capi
  if (cw < LEGGIBILE) cw = Math.max(cw, Math.min(LEGGIBILE, (H - STRETTA * Math.max(0, N - 2)) / (rapporto + ANGOLO)));
  const affiancate = (W - GAP * (k - 1)) / k;
  if (affiancate < cw) cw = Math.min(cw, W / (1 + VISTA * (k - 1)));
  // la colonna più lunga deve stare nel riquadro anche con il passo più corto: sui telefoni bassi le carte si
  // rimpiccioliscono un po' invece di essere tagliate
  cw = Math.max(Math.min(MIN, (H - STRETTA * (N - 1)) / rapporto), cw);
  const avanti = k > 1 ? Math.min(cw + GAP, (W - cw) / (k - 1)) : 0;
  const s = [], s1 = [];
  for (const n of carte){
    if (n < 2){ s.push(0); s1.push(0); continue; }
    const pari = Math.min(PASSO * cw, (H - rapporto * cw) / (n - 1));
    if (pari >= ANGOLO * cw || n < 3){ s.push(Math.max(STRETTA, pari)); s1.push(Math.max(STRETTA, pari)); continue; }
    // la prima carta con l'angolo intero, quelle in mezzo strette, l'ultima intera
    const primo = Math.min(ANGOLO * cw, H - rapporto * cw - STRETTA * (n - 2));
    s1.push(Math.max(STRETTA, primo));
    s.push(Math.max(STRETTA, (H - rapporto * cw - primo) / (n - 2)));
  }
  return { cw, passo: k > 1 ? avanti - cw : 0, s, s1 };
}

function misura(el, verticale){
  if (!verticale || !el.closest('.tel.compatto')){ pulisci(el); return; }
  // le pedine messe sopra il riquadro, sull'angolo in alto a destra ([data-accanto], assolute): le colonne stanno alla loro sinistra
  const accanto = el.parentElement?.querySelector(':scope > [data-accanto]');
  const largo = accanto && getComputedStyle(accanto).position === 'absolute' ? accanto.offsetWidth + 12 : 0;
  if (largo) el.style.setProperty('margin-right', `${largo}px`); else el.style.removeProperty('margin-right');
  const cols = [...el.children].filter((c) => c.getClientRects().length);
  const rapporto = parseFloat(getComputedStyle(el).getPropertyValue('--carta-rapporto')) || 1.6;
  // data-colonne="60": la carta più grande che il gioco vuole (di base MAX)
  const max = Number(el.dataset.colonne) || MAX;
  // le colonne che si possono chiudere a mazzetto ([data-chiudi]: il Burraco, richiesta di Sergio del 20/12/2026): se le
  // colonne non stanno con l'angolo di ogni carta leggibile, si chiude la più lunga (restano la prima e l'ultima carta,
  // con il seme e quante sono: il CSS del gioco), poi la seguente, finché stanno. Il conto vede solo le carte in vista.
  for (const c of cols) c.classList.remove('chiusa');
  const conta = () => cols.map((c) => Math.max(1, [...c.querySelectorAll('.carta')].filter((x) => x.getClientRects().length).length));
  // l'anello d'oro dei burrachi sta fuori dalle carte: lo spazio è il rientro del riquadro, nel CSS del gioco
  // (e il rientro del riquadro: le colonne stanno dentro)
  const cs = getComputedStyle(el), largo0 = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  const alto = el.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
  let carte = conta(), m = misureColonne(largo0, alto, carte, rapporto, max);
  for (let giri = 0; m && giri < cols.length; giri++){
    // la carta che permette la colonna più lunga (la larghezza del riquadro non conta: chiudere non la cambia)
    const perAltezza = alto / (rapporto + PASSO * (Math.max(...carte) - 1));
    if (!carte.some((n, i) => n >= 3 && m.s[i] < ANGOLO * m.cw - .01) && perAltezza >= CHIUDI_SOTTO) break;
    const libere = cols.map((c, i) => [c, carte[i]]).filter(([c, n]) => c.hasAttribute('data-chiudi') && !c.classList.contains('chiusa') && n > 2);
    if (!libere.length) break;
    libere.sort((x, y) => y[1] - x[1])[0][0].classList.add('chiusa');
    carte = conta(); m = misureColonne(largo0, alto, carte, rapporto, max);
  }
  if (!m){ pulisci(el); return; }
  // lo spazio che il CSS mette già fra le colonne (column-gap) fa parte del passo: senza toglierlo, con tanti giochi la
  // fila usciva dal tavolo e gli ultimi non si vedevano e non si toccavano (foto di Sergio dell'1/1/2027)
  const spazio = parseFloat(getComputedStyle(el).columnGap) || 0;
  el.style.setProperty('--cwm', `${m.cw.toFixed(1)}px`);
  el.style.setProperty('--passo', `${(m.passo - spazio).toFixed(1)}px`);
  cols.forEach((c, i) => { c.style.setProperty('--s', `${m.s[i].toFixed(1)}px`); c.style.setProperty('--s1', `${m.s1[i].toFixed(1)}px`); });
}
/**
 * Un riquadro che deve contenere tutto senza scorrere ([data-entra], 1/1/2027: i giochi calati della Scala 40, tallone e
 * pozzo, la mano con l'apertura che si prepara). --entra va da 1 alla misura minima scritta nell'attributo («.5»): il CSS
 * del gioco la moltiplica per la larghezza delle sue carte. Si cerca la più grande con cui il contenuto sta; se non
 * basta nemmeno la minima il riquadro scorre, come prima. Solo sui telefoni in verticale.
 */
function entra(el, vert){
  el.style.removeProperty('--entra'); el.classList.remove('in-fila');
  const troppo = () => el.scrollHeight > el.clientHeight + 1;
  if (!vert || !el.closest('.tel') || globalThis.innerWidth >= 600 || !el.clientHeight || !troppo()) return;
  let su = 1, giu = Number(el.dataset.entra) || .5;
  const prova = (k) => { el.style.setProperty('--entra', k.toFixed(3)); return !troppo(); };
  // un elenco lungo (le figure di tutti gli altri nel Mercante: [data-elenco]) che non sta nemmeno così resta grande e scorre
  if (!prova(giu)){
    if (el.hasAttribute('data-elenco')){ el.style.removeProperty('--entra'); return; }
    // le carte che non stanno nemmeno così passano in una fila sola che scorre di lato ([data-o-fila], .in-fila nel CSS del gioco)
    if (!el.hasAttribute('data-o-fila')) return;
    el.classList.add('in-fila'); el.style.removeProperty('--entra');
    if (!troppo() || !prova(giu)) return;
  }
  for (let giri = 0; giri < 5; giri++){ const k = (su + giu) / 2; if (prova(k)) giu = k; else su = k; }
  prova(giu);
}
const verticale = () => typeof matchMedia === 'function' && matchMedia('(orientation: portrait)').matches;
// il riquadro cambia misura anche dopo il disegno (caratteri che arrivano, la mano che cresce, il telefono girato): si
// rimisura quando cambia. Le misure date non cambiano il riquadro, quindi non c'è un giro senza fine.
const osserva = typeof ResizeObserver === 'function' ? new ResizeObserver((voci) => { const v = verticale(); for (const x of voci) (x.target.hasAttribute('data-entra') ? entra : misura)(x.target, v); }) : null;

/** Solo i riquadri che devono entrare: schermo.js li rimisura a ogni prova, prima di decidere se il tavolo sta. */
export function adattaEntra(radice = document){
  const v = verticale();
  for (const el of radice.querySelectorAll('[data-entra]')) entra(el, v);
}

export function adattaColonne(radice = document){
  const v = verticale();
  for (const el of radice.querySelectorAll('[data-colonne]')){
    misura(el, v);
    osserva?.observe(el);
  }
  for (const el of radice.querySelectorAll('[data-entra]')){
    entra(el, v);
    osserva?.observe(el);
  }
}
