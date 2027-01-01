// Movimento · perché le mosse si vedano «scorrere» invece di saltare (08-storie-e-percorso §7, momenti M1-M4).
// 1) morph(radice, html): aggiorna la pagina cambiando solo ciò che è cambiato. Gli elementi restano gli stessi, quindi
//    le transizioni CSS funzionano (una carta scelta si alza piano), lo scorrimento e il fuoco non si perdono e le
//    animazioni CSS non ripartono a ogni aggiornamento. Le carte (data-card) e gli elementi con data-k (le pillole dei
//    conti, conta() in frasi.js) si riconoscono per identità, anche quando un altro entra davanti.
// 2) snapshot + play: tecnica FLIP. Prima dell'aggiornamento si annota dove sta ogni carta (e chi doveva giocare, chi
//    prende, che cosa diceva il momento); dopo:
//    M1 la carta giocata scivola dal posto vecchio al tavolo (--dur-ampio), la mano chiude il vuoto (--dur-base); la
//       carta dell'altro, nuova sul tavolo, parte dal suo posto (.turno);
//    M2 le carte prese, sparite dal tavolo, restano un attimo e poi scivolano verso chi prende (.prende; al telefono,
//       quando prendi tu, verso i tuoi conti nella barra) e svaniscono (--dur-lungo). Le copie in volo stanno in uno
//       strato fuori dalla pagina (.movimento-strato), così il disegno successivo non le toglie a metà strada. La pausa
//       che fa vedere la presa (almeno 400 ms) è nei fotogrammi dei giochi (ui.frames): è un tempo del gioco, non un
//       token, quindi resta anche con meno movimento;
//    M3 le carte nuove entrano dalla direzione del mazzo, a ondate di 40 ms (--dur-ampio), anche quando prima non c'era
//       nessuna carta (la smazzata nuova dopo il riepilogo);
//    M4 il momento cambia testo con un breve scivolare (senza spegnersi: il nastro non lampeggia) e, quando diventa
//       «tocca a te», fa un solo impulso;
//    L1 i segni sul posto (13 §5, livello 1): un conto che cresce fa un salto (--dur-ampio, curva d'enfasi), un pulsante
//       nuovo nella barra delle azioni sale al suo posto (--dur-base).
//    M6 la carta appena presa o pescata resta in vista nella mano (più alta, con l'alone d'oro) fino alla tua mossa
//       (segnaAppena, più sotto).
//    M5 e M10 sono transizioni e animazioni CSS (cards.css, partita.css); le scene degli eventi (M9) sono in scena.js.
// Regole (13 §8): solo transform e opacity; al massimo 12 elementi in movimento per aggiornamento; niente animazioni
// infinite; tempi dai token di tokens.css (sulla TV ×1,25, tv.css). Con prefers-reduced-motion i token valgono 0 e qui
// non si anima niente. Niente librerie: Web Animations API, presente nei browser delle TV (Chromium 94+).

import { scalaDi } from './schermo.js';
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
  // una figurina già vista (figurine.js) resta ferma: il disegno nuovo non ha la classe «vista», ma è la stessa
  const vista = !!a.classList?.contains('anima-una') && a.classList.contains('vista') && a.getAttribute('data-anima') === b.getAttribute('data-anima');
  patchAttrs(a, b);
  if (vista) a.classList.add('vista');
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
  if (appena.size) rimettiAppena(root);   // M6: il disegno nuovo non sa quale carta è appena arrivata
}

/** Un token di durata (es. '--dur-3') in millisecondi, letto dal CSS: 0 se manca o con meno movimento. */
export function durata(name){
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const n = parseFloat(v);
    return Number.isFinite(n) ? (/ms$/.test(v) ? n : n * 1000) : 0;
  } catch { return 0; }
}

const CURVA = 'cubic-bezier(.2,.8,.2,1)';     // --curva-arrivo: entrare e muovere
const ESCE = 'cubic-bezier(.3,0,1,1)';        // --curva-uscita: solo per uscire
const ENFASI = 'cubic-bezier(.34,1.4,.64,1)'; // --curva-enfasi: solo i numeri che saltano
const MAX = 12;                             // elementi in movimento insieme, al massimo
const ONDA = 40;                            // M3: ondate di 40 ms
// dove sta il mazzo, gioco per gioco (M3): le carte nuove arrivano da lì
const MAZZO = '.mazzo-tavolo, .bt-mazzo, .sc-mazzo, .rm-mazzo, .s4-mazzo, [data-mazzo-tavolo]';
const BOTTONI = '.tel-mano .barra-azioni > .btn, .tel-mano .barra-azioni > .bt';
const centro = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const rettangolo = (root, sel) => { const r = root.querySelector(sel)?.getBoundingClientRect(); return r && r.width ? r : null; };


// Partenze imposte (10 §2, gesti.js): la carta lasciata dal dito su un punto d'arrivo vola al suo posto partendo da
// dove l'ha lasciata il dito, non dal posto che aveva in mano. Valgono per ogni snapshot finché chi le ha messe non le
// toglie (gesti.js le toglie quando la carta ha lasciato la mano, o quando torna in mano).
const partenze = new Map();
/** La carta k parte da r ({ left, top, width, height }, coordinate dello schermo; oppure una funzione che lo dà
 *  all'istantanea, per una copia ancora in volo: null se non c'è più); r null toglie la partenza. */
export function partenza(k, r){ if (r) partenze.set(k, r); else partenze.delete(k); }
// M6 · la carta appena presa. Segnalazione di Sergio del 18/12/2026: «quando uno prende o pesca una carta e questa va in
// mano, si deve rendere più evidente tra le altre». La carta che entra nella mano (dal mazzo, dagli scarti, dal pozzo, da
// un altro giocatore) resta un poco più alta e con l'alone d'oro (cards.css, .appena-presa) finché chi la tiene non fa la
// sua mossa (una carta lascia la mano: gioca, scarta, cala, prepara) o finisce il suo turno: non a tempo. Non si accende
// quando la mano è tutta nuova (la distribuzione, la smazzata nuova, il pozzetto preso a mano vuota) né quando si
// riordina. Le carte si riconoscono per identità (data-card: con due mazzi 'H13#1' e 'H13#2' sono carte diverse, e si
// evidenzia solo la copia arrivata). morph toglie la classe, perché il disegno nuovo non la sa: la si rimette a ogni
// disegno, come le partenze. Con meno movimento l'evidenza resta uguale: è ferma, non si anima.
export const APPENA = 'appena-presa';
const appena = new Set();   // le carte appena arrivate in mano (data-card)
let manoPrima = null;       // leggiMano() all'ultima istantanea
// le pile da cui si pesca o si prende quando stanno nella zona della mano (Scala 40, Ramino, Trentuno, Sette e mezzo): le
// loro carte non sono ancora tue. Le altre sorgenti che si trascinano (i giochi preparati per l'apertura, le carte in
// vendita) sono carte tue fuori dalla mano: tornando in mano non sono «appena prese»
const PILE = '[data-trascina="mazzo"], [data-trascina="pozzo"], [data-play="pozzo"]';
const FUORI = '[data-trascina], [data-play="pozzo"]';

/** La mano disegnata in root: { mano: le carte della mano (zona .tel-mano, fuori dalle sorgenti che si trascinano),
 *  mie: anche le tue carte preparate o in vendita in quella zona (non le pile), tocca: il momento dice «tocca a te» }. */
export function leggiMano(root){
  const mano = new Set(), mie = new Set();
  for (const el of root.querySelectorAll('.tel-mano [data-card]')){
    if (el.closest(PILE)) continue;
    const k = el.getAttribute('data-card');
    mie.add(k);
    if (!el.closest(FUORI)) mano.add(k);
  }
  return { mano, mie, tocca: !!root.querySelector('.tel-mano .momento.tocca') };
}

/**
 * Quali carte della mano evidenziare dopo un disegno (M6). prima, ora: leggiMano() prima e dopo (prima null: una
 * schermata nuova, una partita che comincia). attuali: le carte evidenziate finora. → Set delle carte da evidenziare.
 */
export function carteAppena(prima, ora, attuali = new Set()){
  if (!prima) return new Set();
  const nuove = [...ora.mano].filter((k) => !prima.mie.has(k));
  const restano = [...ora.mano].filter((k) => prima.mano.has(k)).length;
  const uscite = [...prima.mano].filter((k) => !ora.mano.has(k)).length;
  // carte pescate o prese, accanto a quelle che c'erano (anche se nello stesso disegno ne hai giocata una: la Briscola
  // pesca dopo la presa): solo queste. Una mano tutta nuova, o cambiata quasi tutta (una smazzata nuova con qualche carta
  // uguale alla vecchia, con due mazzi), è una distribuzione: niente
  if (nuove.length && restano > uscite) return new Set(nuove);
  // la tua mossa (una carta ha lasciato la mano), il tuo turno finito, una mano nuova: l'evidenza si spegne
  if (nuove.length || uscite || (prima.tocca && !ora.tocca)) return new Set();
  return new Set([...attuali].filter((k) => ora.mano.has(k)));   // altrimenti resta (anche se riordini la mano)
}

/** Rimette la classe alle carte appena arrivate e la toglie alle altre (dopo morph, che non la sa). */
function rimettiAppena(root){
  for (const el of root.querySelectorAll('.tel-mano [data-card]')){
    const si = appena.has(el.getAttribute('data-card')) && !el.closest(FUORI);
    if (si !== el.classList.contains(APPENA)) el.classList.toggle(APPENA, si);
  }
}
/** Dopo un disegno: le carte appena arrivate in mano rispetto all'ultima istantanea (prima null: si azzera). */
function segnaAppena(root, prima){
  const nuove = carteAppena(prima, leggiMano(root), appena);
  appena.clear();
  for (const k of nuove) appena.add(k);
  rimettiAppena(root);
}

/** Dove stanno adesso le carte (per identità), chi doveva giocare, chi prende e che cosa dice il momento. */
export function snapshot(root){
  manoPrima = leggiMano(root);               // M6, anche con meno movimento
  const at = new Map();
  if (reduce() || !durata('--dur-3')) return at;
  for (const el of root.querySelectorAll('[data-card]')){
    const k = el.getAttribute('data-card');
    if (!at.has(k)){ const r = el.getBoundingClientRect(); if (r.width) at.set(k, { r, el, mano: !!el.closest('.tel-mano') }); }
  }
  at.fatto = true;                           // M3: annotato con il movimento acceso (anche senza carte)
  at.turno = rettangolo(root, '.turno');     // M1: la carta nuova dell'altro parte dal suo posto
  // M2: le carte prese vanno da chi prende: il suo posto, mai la pedina della frase del momento («Prende Anna»,
  // «Prendi»): quando prendi tu, sul telefono il tuo posto non c'è e le carte volavano sopra la scritta (studio della
  // Scopa del 07/12); senza posto vanno verso i tuoi conti nella barra (play)
  const prende = [...root.querySelectorAll('.prende')].find((el) => !el.closest('.momento, .tv-momento'))?.getBoundingClientRect();
  at.prende = prende && prende.width ? prende : null;
  const m = root.querySelector('.momento');
  at.momento = m ? { testo: m.textContent.trim(), tocca: m.classList.contains('tocca') } : null;
  // L1: i conti (pillole .conta, per identità: morph le tiene grazie a data-k) e i pulsanti della barra delle azioni,
  // per accorgersi di quelli che cambiano
  at.conti = new Map([...root.querySelectorAll('.conta')].map((el) => [el, el.textContent.trim()]));
  at.bottoni = new Map([...root.querySelectorAll(BOTTONI)].map((el) => [el, el.textContent.trim()]));
  // partenza imposta dal dito (gesti.js): cambia solo da dove parte, la carta resta quella di prima (el, mano)
  for (const [k, p] of partenze){
    const r = typeof p === 'function' ? p() : p;
    if (!r) continue;
    const o = at.get(k); at.set(k, { r, el: o?.el, mano: o ? o.mano : true });
  }
  return at;
}

/** M4: il momento cambia testo scivolando di poco (non si spegne: il nastro d'oro non lampeggia); quando diventa
 *  «tocca a te», un solo impulso (0,96 → 1,03 → 1) in --dur-ampio. */
function momento(root, before, d2, d3){
  const m = root.querySelector('.momento'), span = m?.firstElementChild;
  if (!span || !before?.momento) return 0;
  const testo = m.textContent.trim(), tocca = m.classList.contains('tocca');
  if (testo === before.momento.testo && tocca === before.momento.tocca) return 0;
  const impulso = tocca && !before.momento.tocca;
  if (impulso) span.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1.03)', offset: .55 }, { transform: 'none' }], { duration: d3, easing: CURVA });
  else span.animate([{ opacity: .45, transform: 'translateY(.25rem)' }, { opacity: 1, transform: 'none' }], { duration: d2, easing: CURVA });
  return 1;
}

/** Lo strato delle copie in volo: fisso, fuori dalla pagina che si ridisegna. */
let strato = null;
function stratoVolo(){
  if (!strato || !strato.isConnected){
    strato = document.createElement('div');
    strato.className = 'movimento-strato';
    strato.setAttribute('aria-hidden', 'true');
    Object.assign(strato.style, { position: 'fixed', left: '0', top: '0', width: '0', height: '0', zIndex: '25', pointerEvents: 'none' });
    document.body.appendChild(strato);
  }
  return strato;
}

/** M2: una carta sparita dal tavolo (presa) resta un attimo, poi scivola verso chi prende e svanisce, sopra la pagina. */
function vaVia(o, verso, d4, { ferma = false } = {}){
  const g = o.el.cloneNode(true), r = o.r;
  g.classList.remove('scelta', 'presa', 'bersaglio');
  g.removeAttribute('data-card'); g.removeAttribute('data-play');
  g.setAttribute('aria-hidden', 'true');
  Object.assign(g.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
    margin: '0', zIndex: '25', pointerEvents: 'none' });
  g.style.setProperty('--cw', `${r.width}px`);
  stratoVolo().appendChild(g);
  const a = centro(r), b = verso ? centro(verso) : { x: a.x, y: a.y };
  const fine = () => g.remove();
  const anim = g.animate(ferma ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .7 }, { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(.45)`, opacity: 0 }],
    { duration: d4, easing: ESCE, fill: 'forwards' });
  anim.onfinish = fine; anim.oncancel = fine;
  setTimeout(fine, d4 + 200);   // in ogni caso, il fantasma non resta
}

/** Sul tavolo comincia una mano nuova? Nessuno prende, almeno due carte del tavolo sono sparite e almeno una è nuova. */
export function manoNuova(before, ora, nuove, deal = false){
  if (deal || !before?.size || before.prende || !nuove.some((x) => !x.mano)) return false;
  let via = 0;
  for (const [k, o] of before) if (!ora.has(k) && !o.mano && o.el) via++;
  return via >= 2;
}
/** Una carta della mano vecchia svanisce dov'è, in fretta, sopra la pagina. */
function svanisce(o, d2){ vaVia(o, null, d2, { ferma: true }); }

/**
 * Fa scorrere le carte dal posto annotato in before al posto attuale (M1-M4).
 * deal: true quando la schermata è nuova (inizio di una partita): le carte entrano a ondate dal mazzo (M3).
 */
export function play(root, before, { deal = false } = {}){
  segnaAppena(root, deal || !before ? null : manoPrima);   // M6, anche con meno movimento
  if (reduce() || !Element.prototype.animate) return;
  const d2 = durata('--dur-2'), d3 = durata('--dur-3'), d4 = durata('--dur-4');   // alias di base, ampio, lungo
  if (!d3) return;   // token a 0: niente movimento
  let n = momento(root, before, d2, d3);
  const mosse = [], nuove = [], ora = new Set();
  for (const el of root.querySelectorAll('[data-card]')){
    const k = el.getAttribute('data-card'); ora.add(k);
    if (el.closest('[data-gira]')) continue;   // la carta che il gioco gira sul posto (Cucù, 13 §11): niente volo né entrata
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const o = !deal && before?.get(k);
    const mano = !!el.closest('.tel-mano');
    if (o){
      const q = scalaDi(el), dx = (centro(o.r).x - centro(r).x) / q, dy = (centro(o.r).y - centro(r).y) / q, s = o.r.width / r.width;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(s - 1) < 0.02) continue;
      mosse.push({ el, dx, dy, s, d: Math.hypot(dx, dy), dur: o.mano && mano ? d2 : d3 });   // M1: nella mano --dur-2
    } else if (deal || (before && (before.size || before.fatto))) nuove.push({ el, r, mano });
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
  // una mano nuova: nessuno prende, le carte vecchie se ne vanno e ne arrivano altre sul tavolo. Prima svaniscono quelle,
  // poi entrano le nuove: prima si sovrapponevano (Sette e mezzo, Mimi, Mercante, giro UX del 22/12)
  const mano = manoNuova(before, ora, nuove, deal), attesa = mano ? d2 : 0;
  // M2: le carte sparite dal tavolo (prese) vanno da chi prende; al telefono, se prendi tu (il tuo posto non è
  // disegnato), verso i tuoi conti nella barra
  if (before?.size && !deal){
    const verso = mano ? null : before.prende || rettangolo(root, '.tel-conti') || rettangolo(root, '.tel-barra');
    for (const [k, o] of before){
      if (n >= MAX) break;
      if (ora.has(k) || o.mano || !o.el) continue;
      if (mano) svanisce(o, d2); else vaVia(o, verso, d4);
      n++;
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
    const q = scalaDi(x.el), c = centro(x.r), o = da ? centro(da) : { x: c.x, y: c.y - 18 };
    const s = da ? Math.min(1, Math.max(.5, da.width / x.r.width)) : .92;
    const base = getComputedStyle(x.el).transform, t = base && base !== 'none' ? base : '';
    x.el.animate([
      { opacity: 0, transform: `translate(${(o.x - c.x) / q}px, ${(o.y - c.y) / q}px) ${t} scale(${s})` },
      { opacity: 1, offset: .35 },
      { opacity: 1, transform: t || 'none' },
    ], { duration: d3, delay: attesa + onda++ * ONDA, easing: CURVA, fill: 'backwards' });
    n++;
  }
  // L1: un conto che cresce (o che compare) salta sul posto; un pulsante nuovo della barra delle azioni sale al suo posto
  if (before?.conti && !deal){
    for (const el of root.querySelectorAll('.conta')){
      if (n >= MAX) break;
      if (!cresciuto(before.conti, el) || !el.getBoundingClientRect().width) continue;
      el.animate([{ transform: 'none' }, { transform: 'scale(1.18)', offset: .4 }, { transform: 'none' }], { duration: d3, easing: ENFASI });
      n++;
    }
  }
  if (before?.bottoni && !deal){
    for (const el of root.querySelectorAll(BOTTONI)){
      if (n >= MAX) break;
      if (before.bottoni.get(el) === el.textContent.trim()) continue;
      el.animate([{ opacity: 0, transform: 'translateY(.5rem)' }, { opacity: 1, transform: 'none' }], { duration: d2, easing: CURVA, fill: 'backwards' });
      n++;
    }
  }
}

const numero = (t) => parseFloat(String(t).replace(/[^\d.-]/g, '')) || 0;
/** Un conto è cresciuto: il numero è più grande di prima, oppure la pillola è nuova (prima c'erano altre pillole). */
export function cresciuto(prima, el){
  const p = prima.get(el), ora = el.textContent.trim();
  if (p == null) return prima.size > 0;
  return p !== ora && numero(ora) > numero(p);
}
