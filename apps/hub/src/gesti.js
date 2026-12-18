// Gesti sulle carte (docs/gaming-hub/redesign/10-gesti-sulle-carte.md, G11): ogni mossa che riguarda una carta si fa
// sulla carta. La si trascina dove deve andare oppure la si tocca; il tocco fa sempre la stessa cosa del trascinamento.
//
// Contratto con i giochi (10 §3). Il gioco continua a non applicare regole: tutto si ricava da st.legal.
// - I punti d'arrivo sono elementi con data-drop="<chiave>" disegnati da table() o hand() del gioco (il tavolo, una
//   carta in tavola, una combinazione, il pozzo, il mazzo, il posto di un giocatore). Meglio un <button>: si tocca e
//   si raggiunge con la tastiera; un altro elemento, quando è acceso, prende tabindex e risponde a Invio e Spazio.
//   La chiave TAVOLO ('tavolo') è il tavolo: il lancio verso l'alto vale come lasciare la carta lì.
// - ui.bersagli(st, carte) → le chiavi data-drop valide per le carte alzate o trascinate. Si accendono quelle.
// - ui.lascia(st, carte, chiave, sel) → { action, sel } come tap(), oppure { sel } se serve ancora una scelta,
//   oppure null (la carta torna in mano).
// - Facoltativi: ui.alzate(sel) → le carte alzate (di base: sel stringa, array, { carte } o { cards }).
//   Sorgenti che non sono carte della mano (il mazzo, gli scarti): data-trascina="<chiave>" (si trascinano in ogni
//   direzione; data-direzione="su" per limitarle verso l'alto). La chiave arriva a bersagli/lascia come una carta.
// - Un gioco senza bersagli/lascia funziona come prima, solo con il tocco (tap()).
//
// Come si comporta (10 §2): Pointer Events con setPointerCapture; si parte dopo SOGLIA px e solo se lo spostamento è
// soprattutto verso l'alto (la mano scorre in orizzontale: touch-action: pan-x in gesti.css); la carta segue il dito
// muovendo solo transform, un aggiornamento per requestAnimationFrame; le carte alzate si trascinano insieme a
// ventaglio; i punti d'arrivo validi si accendono e quello sotto il dito si allarga; lasciata su un punto valido la
// mossa parte per la stessa strada del tocco (main.js: conn.send, vibrazione, sel, disegno) e la carta vola al suo
// posto partendo da dove l'ha lasciata il dito (motion.js, partenza); lasciata altrove torna in mano (RITORNO ms);
// il lancio verso l'alto la lascia sul tavolo. Gli aggiornamenti del tavolo che arrivano a metà gesto aspettano che
// il dito si alzi (occupato()); se la mossa non è più valida la carta torna in mano.
// Il tocco che è una mossa fa lo stesso senza aspettare il tavolo (01-voce-degli-utenti.md, voce 19): la carta lascia
// subito la mano e vola verso il punto d'arrivo che avrebbe preso trascinandola (toccata); se il tavolo rifiuta la
// mossa, o non risponde, torna in mano. Una mossa che non porta la carta da nessuna parte («Tengo» del Cucù) non vola.
// La prima volta che serve una mano disegnata mostra il gesto una volta sola, senza testo (desco.aiuto.trascina).
import { partenza, durata } from './motion.js';
import { ricordo } from './store.js';
import { TAVOLO } from './arrivi.js';

export const SOGLIA = 8;           // px di spostamento prima che il trascinamento parta
export const LANCIO = 1;           // px/ms verso l'alto (1000 px/s): sopra, lasciare la carta è un lancio
export const LANCIO_SALITA = 40;   // px: un lancio deve anche essere salito almeno così
export const FINESTRA = 100;       // ms di movimento su cui si misura la velocità
export const FERMO = 50;           // ms: un dito fermo così prima di alzarsi non lancia
export const MARGINE = 16;         // px attorno ai punti d'arrivo: chi li manca di poco li prende lo stesso
export const RITORNO = 260;        // ms del volo di ritorno in mano, se manca il token --dur-ampio (13 §3: di solito 320)
export const ATTESA_TAVOLO = 4000; // ms: se il tavolo non risponde alla mossa, la carta torna in mano
export { TAVOLO };                 // la chiave data-drop del tavolo (arrivi.js, con le altre chiavi dei giochi)
export const AIUTO = 'desco.aiuto.trascina';
const AIUTO_FERMO = 500;           // ms: la mano disegnata si ferma sul punto d'arrivo prima di svanire
const CURVA = 'cubic-bezier(.2,.8,.2,1)';   // --curva-arrivo di tokens.css (le Web Animations non leggono var())
const PRESA = 'rotate(-4deg) scale(1.08)';  // la carta presa dal dito: un po' più grande e inclinata (10 §2)

/**
 * Quanto è grande la carta in volo sopra un punto d'arrivo largo `bersaglio` px, se la carta è larga `carta` px: sopra
 * un punto più piccolo di lei (una carta in tavola) si stringe alla sua misura, così l'anello acceso resta visibile
 * attorno; sopra il tavolo, o lontano dai punti d'arrivo, resta un po' più grande (1,08). Mai sotto metà.
 */
export function misuraSopra(carta, bersaglio){
  if (!(carta > 0) || !(bersaglio > 0) || bersaglio >= carta * 1.08) return 1.08;
  return Math.max(0.5, bersaglio / carta);
}

// ---------- logica pura (prove in test/hub/gesti.test.mjs) ----------

/**
 * Che cosa diventa un movimento di (dx, dy) px dal punto in cui il dito si è posato:
 * 'attesa' sotto la soglia, 'trascina', oppure 'lascia' (non è un trascinamento: la mano scorre, o è un tocco).
 * direzione 'su': solo se lo spostamento è soprattutto verso l'alto (entro 45° dalla verticale); 'tutte': ogni verso.
 */
export function avvio(dx, dy, { soglia = SOGLIA, direzione = 'su' } = {}){
  if (Math.hypot(dx, dy) < soglia) return 'attesa';
  if (direzione === 'tutte') return 'trascina';
  return dy < 0 && -dy >= Math.abs(dx) ? 'trascina' : 'lascia';
}

/**
 * Il punto d'arrivo sotto il dito. rects: [{ chiave, left, top, right, bottom }]. Fra quelli che contengono il punto
 * vince il più piccolo (una carta in tavola vince sul tavolo che la contiene); se nessuno lo contiene, il più vicino
 * entro margine. → chiave oppure null
 */
export function bersaglioSotto(rects, x, y, margine = MARGINE){
  let dentro = null, area = Infinity, vicino = null, dist = Infinity;
  for (const r of rects){
    const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d === 0){
      const a = (r.right - r.left) * (r.bottom - r.top);
      if (a < area){ area = a; dentro = r.chiave; }
    } else if (d <= margine && d < dist){ dist = d; vicino = r.chiave; }
  }
  return dentro ?? vicino;
}

/**
 * La parte che si vede del rettangolo r ({ left, top, right, bottom }) dentro tutti i ritagli: i contenitori che non
 * lasciano vedere fuori (overflow diverso da visible: la tavola che scorre, la mano che scorre) e lo schermo.
 * → il rettangolo ritagliato, oppure null se non se ne vede niente (un punto d'arrivo scorso fuori: non si accende).
 */
export function ritaglia(r, ritagli = []){
  let { left, top, right, bottom } = r;
  for (const q of ritagli){
    left = Math.max(left, q.left); top = Math.max(top, q.top);
    right = Math.min(right, q.right); bottom = Math.min(bottom, q.bottom);
  }
  return right > left && bottom > top ? { left, top, right, bottom } : null;
}

/** Velocità (px/ms; vy negativa verso l'alto) fra l'ultimo campione e il più vecchio entro finestra ms. campioni: [{ t, x, y }] */
export function velocita(campioni, finestra = FINESTRA){
  const n = campioni.length;
  if (n < 2) return { vx: 0, vy: 0 };
  const fine = campioni[n - 1];
  let inizio = fine;
  for (let i = n - 2; i >= 0 && fine.t - campioni[i].t <= finestra; i--) inizio = campioni[i];
  const dt = fine.t - inizio.t;
  return dt > 0 ? { vx: (fine.x - inizio.x) / dt, vy: (fine.y - inizio.y) / dt } : { vx: 0, vy: 0 };
}

/**
 * Lancio verso l'alto: alla fine del gesto la carta andava su veloce (almeno soglia px/ms, più in su che di lato) ed
 * è salita di almeno salita px dalla partenza. campioni: il dito posato, i movimenti e, in fondo, il dito alzato.
 * Chi resta fermo più di fermo ms prima di alzare il dito non lancia (come la soglia di 40 ms di Android); un dito
 * alzato subito, nello stesso punto dell'ultimo movimento, non toglie velocità.
 */
export function lancio(campioni, { soglia = LANCIO, salita = LANCIO_SALITA, finestra = FINESTRA, fermo = FERMO } = {}){
  const n = campioni.length;
  if (n < 3) return false;
  const alzato = campioni[n - 1], ultimo = campioni[n - 2];
  if (alzato.t - ultimo.t > fermo) return false;
  const stesso = alzato.x === ultimo.x && alzato.y === ultimo.y;
  const { vx, vy } = velocita(stesso ? campioni.slice(0, -1) : campioni, finestra);
  return -vy >= soglia && -vy >= Math.abs(vx) && campioni[0].y - alzato.y >= salita;
}

/** Le carte alzate da una scelta sel: una carta (stringa), più carte (array), { carte } o { cards }. */
export function carteDi(sel){
  if (sel == null || sel === '') return [];
  if (typeof sel === 'string') return [sel];
  const lista = Array.isArray(sel) ? sel : Array.isArray(sel.carte) ? sel.carte : Array.isArray(sel.cards) ? sel.cards : [];
  return lista.filter((c) => typeof c === 'string');
}

/** Le carte che partono trascinando carta: tutte quelle alzate se è una di loro (a ventaglio), altrimenti solo lei. */
export const daTrascinare = (carta, alzate) => (alzate.includes(carta) ? [...alzate] : [carta]);

/** Il ventaglio delle carte trascinate insieme: spostamento (in larghezze di carta) e rotazione (gradi) della i-esima di n. */
export function ventaglio(i, n){
  const m = i - (n - 1) / 2;
  return { dx: m * 0.3, rot: m * 6 };
}

/** Il gioco sa fare i gesti? (bersagli e lascia). Senza, resta il tocco. */
export const conGesti = (ui) => !!ui && typeof ui.bersagli === 'function' && typeof ui.lascia === 'function';

/** Le carte che una mossa porta via dalla mano: quelle che dice il gioco (res.carte, il Burraco), altrimenti quelle
 *  scritte nella mossa (cards, card, altra). Possono esserci anche carte che non sono in mano (le prese della Scopa):
 *  gemelle() guarda solo le copie delle carte toccate. */
export function carteDellaMossa(res){
  if (Array.isArray(res?.carte)) return res.carte.filter((c) => typeof c === 'string');
  const a = res?.action || {};
  return [...(Array.isArray(a.cards) ? a.cards : []), a.card, a.altra].filter((c) => typeof c === 'string');
}

/** Il disegno di una carta senza la copia: 'H13#2' → 'H13' (con due mazzi la stessa carta c'è due volte, cards.js);
 *  i jolly 'J1'…'J4' sono tutti jolly. */
const disegnoDi = (k) => (/^J\d+$/.test(k) ? 'J' : String(k).split('#')[0]);

/**
 * Le gemelle (due mazzi: Burraco, Scala 40, Ramino). Fra due copie della stessa carta il tavolo vuole quella della forma
 * canonica (la copia con il numero più basso, canonMove), che può non essere quella toccata o trascinata. Segnalazione
 * del 18/12/2026: «se ho due carte uguali e ne scarto una, mi fa vedere la partenza di entrambe e poi una torna nella
 * mia mano» (volava la copia della carta toccata, e la gemella partiva dal suo posto in mano). toccate: le carte del
 * gesto; vere: carteDellaMossa(). → [[toccata, vera]]: le coppie di copie da scambiare, perché parta quella toccata.
 */
export function gemelle(toccate, vere){
  const libere = vere.filter((v) => !toccate.includes(v));
  const out = [];
  for (const k of toccate){
    if (vere.includes(k)) continue;
    const j = libere.findIndex((v) => disegnoDi(v) === disegnoDi(k));
    if (j >= 0) out.push([k, libere.splice(j, 1)[0]]);
  }
  return out;
}

// ---------- nella pagina ----------

const MANO_SVG = '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M13.5 24V6.5a4 4 0 0 1 8 0V19l1.6-.3a3.6 3.6 0 0 1 4.2 3l.1.7 1.3-.2a3.6 3.6 0 0 1 4.1 3.1l.1.7.6-.1a3.4 3.4 0 0 1 3.9 3.4V34c0 7.2-5.3 12.5-12.4 12.5h-2.6a12 12 0 0 1-10-5.4L5.8 34a3.4 3.4 0 0 1 5.4-4.1l2.3 2.7z" fill="#FFF8EA" stroke="#1F1A16" stroke-width="2.2" stroke-linejoin="round"/><path d="M21.5 19v8M28.5 22v6M34.5 25.5v4" fill="none" stroke="#1F1A16" stroke-width="2.2" stroke-linecap="round"/></svg>';

/**
 * Collega i gesti alla pagina. ctx (main.js, o la pagina di prova tools/e2e/gesti/):
 *   radice: l'elemento della pagina (#app) · ui(): l'interfaccia del gioco in partita sul telefono, o null ·
 *   stato(): lo stato disegnato · ultimo(): lo stato più recente arrivato (anche se non ancora disegnato) ·
 *   sel(): la scelta in corso · esegui(res): la stessa strada del tocco ({ action?, sel }) ·
 *   riprendi(): il gesto è finito, si disegna quello che è arrivato nel frattempo.
 * → { occupato(), dopoDisegno(), tocco(evento), toccata(carta, res), errore(), azzera() }
 */
export function installaGesti(ctx){
  const { radice } = ctx;
  let gesto = null;     // il dito posato su una carta: { id, x0, y0, el, chiave, direzione, fase, campioni, … }
  let attesa = null;    // mossa mandata, la carta aspetta il tavolo: { carte, volo, timer }
  let zitto = 0;        // fino a quando il clic che segue un trascinamento non vale
  let aiuto = null;     // { timer } oppure { strato } della mano disegnata
  let aiutoFatto = false;
  const nascoste = new Set();   // carte che in mano non si vedono: c'è la loro copia in volo
  const resi = new Set();       // punti d'arrivo a cui si è dato tabindex e role (si tolgono quando si spengono)

  const ridotto = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
  const prova = (f, riserva) => { try { return f(); } catch (e){ console.error(e); return riserva; } };
  const ui = () => { const u = prova(() => ctx.ui(), null); return conGesti(u) ? u : null; };
  const bersagliDi = (u, st, carte) => (st ? prova(() => u.bersagli(st, carte) || [], []).map(String) : []);
  const alzate = (u) => (typeof u.alzate === 'function' ? carteDi(prova(() => u.alzate(ctx.sel()), [])) : carteDi(ctx.sel()));
  const carta = (k) => radice.querySelector(`[data-play="${CSS.escape(k)}"]`) || radice.querySelector(`[data-trascina="${CSS.escape(k)}"]`);
  const nellaMano = (k) => !!radice.querySelector(`[data-play="${CSS.escape(k)}"]`);
  const centro = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  /** I ritagli di el: lo schermo e ogni contenitore sopra di lui che taglia quello che esce (overflow non visible). */
  function ritagliDi(el){
    const out = [{ left: 0, top: 0, right: innerWidth, bottom: innerHeight }];
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement){
      const s = getComputedStyle(p);
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') out.push(p.getBoundingClientRect());
      if (s.position === 'fixed') break;   // sopra un elemento fisso i contenitori che scorrono non lo tagliano più
    }
    return out;
  }
  /** La parte di el che si vede nello schermo, o null. */
  const visibile = (el) => ritaglia(el.getBoundingClientRect(), ritagliDi(el));

  // ---- punti d'arrivo ----
  function spegni(){
    for (const d of radice.querySelectorAll('[data-drop].acceso, [data-drop].sotto')) d.classList.remove('acceso', 'sotto');
    for (const d of resi){ d.removeAttribute('tabindex'); d.removeAttribute('role'); }
    resi.clear();
  }
  function nascondi(k){ nascoste.add(k); carta(k)?.classList.add('in-volo'); }
  /**
   * Fra due gemelle il tavolo vuole l'altra copia (gemelle()): le due carte della mano si scambiano il nome (data-play,
   * data-card). Sono uguali alla vista, quindi non si vede niente; ma ora l'elemento toccato, con la sua copia in volo, è
   * la carta che lascia la mano, e motion.js fa volare lui; l'altra resta ferma in mano. Il disegno dopo rimette a
   * ognuna il suo HTML. → le carte del gesto con i nomi giusti, nello stesso ordine (le copie in volo restano quelle).
   */
  function scambiaGemelle(carte, res){
    const coppie = gemelle(carte, carteDellaMossa(res));
    if (!coppie.length) return carte;
    const out = carte.slice();
    for (const [k, v] of coppie){
      const a = carta(k), b = radice.querySelector(`[data-play="${CSS.escape(v)}"]`);
      if (!a || !b || a === b) continue;
      for (const nome of ['data-play', 'data-card']){
        const x = a.getAttribute(nome), y = b.getAttribute(nome);
        if (x != null && y != null){ a.setAttribute(nome, y); b.setAttribute(nome, x); }
      }
      const ka = nascoste.delete(k), kb = nascoste.delete(v);
      if (ka) nascoste.add(v);
      if (kb) nascoste.add(k);
      out[out.indexOf(k)] = v;
    }
    return out;
  }
  function mostra(k){ nascoste.delete(k); partenza(k, null); carta(k)?.classList.remove('in-volo'); }
  /** Accende i punti d'arrivo con queste chiavi. solo(d), se c'è, sceglie quali (durante il trascinamento: quelli che si vedono). */
  function accendi(chiavi, solo = null){
    const out = [];
    for (const d of radice.querySelectorAll('[data-drop]')){
      if (!chiavi.includes(d.dataset.drop) || (solo && !solo(d))) continue;
      d.classList.add('acceso');
      if (!d.matches('button, a[href], input, select, textarea') && !d.hasAttribute('tabindex')){ d.tabIndex = 0; d.setAttribute('role', 'button'); resi.add(d); }
      out.push(d);
    }
    return out;
  }

  // ---- la carta che segue il dito ----
  /** Una copia di una sorgente (una carta, il mazzo, un gioco preparato) che non è più un pulsante né una carta del gioco. */
  function copia(el){
    const c = el.cloneNode(true);
    for (const a of ['data-play', 'data-trascina', 'data-act', 'data-card', 'data-drop', 'id', 'aria-disabled', 'aria-pressed']) c.removeAttribute(a);
    for (const x of c.querySelectorAll('[data-play], [data-trascina], [data-act], [data-card], [data-drop], [id]')){
      for (const a of ['data-play', 'data-trascina', 'data-act', 'data-card', 'data-drop', 'id']) x.removeAttribute(a);
    }
    c.classList.remove('scelta');
    c.classList.add('gesti-copia');
    c.tabIndex = -1;
    return c;
  }
  /**
   * Le misure che la copia, staccata dal suo posto, deve portarsi dietro: una carta è larga quanto la carta (--cw);
   * un'altra sorgente (il mazzo, un gioco preparato con le sue carte piccole) tiene la --cw e il carattere che aveva lì.
   */
  function misureDi(el, w){
    if (el.classList.contains('carta')) return `--cw:${w}px;`;
    const s = getComputedStyle(el), cw = s.getPropertyValue('--cw').trim();
    return `${cw ? `--cw:${cw};` : ''}font-size:${s.fontSize};color:${s.color};`;
  }
  function voloDi(carte, els, presa, gx, gy){
    const strato = document.createElement('div');
    strato.className = 'gesti-volo'; strato.setAttribute('aria-hidden', 'true');
    const braccio = document.createElement('div');
    braccio.className = 'gesti-presa';
    const base = centro(presa.getBoundingClientRect());
    const copie = els.map((el, i) => {
      const w = el.offsetWidth, h = el.offsetHeight;
      const c = copia(el);
      c.classList.remove('in-volo', 'acceso', 'sotto');
      // una carta sola resta dov'era; più carte si raccolgono a ventaglio attorno a quella presa dal dito
      const v = els.length > 1 ? ventaglio(i, els.length) : { dx: 0, rot: 0 };
      const p = els.length > 1 ? { x: base.x + v.dx * w, y: base.y } : centro(el.getBoundingClientRect());
      c.style.cssText = `${misureDi(el, w)}width:${w}px;height:${h}px;left:${p.x - w / 2}px;top:${p.y - h / 2}px;transform:rotate(${v.rot}deg)`;
      braccio.append(c);
      return c;
    });
    braccio.style.transformOrigin = `${gx}px ${gy}px`;
    braccio.style.transform = PRESA;
    strato.append(braccio);
    document.body.append(strato);
    for (const k of carte) nascondi(k);
    return { strato, braccio, copie, larghezza: presa.offsetWidth };
  }
  /** Le carte in volo tornano in mano (o dove sono adesso le originali), poi spariscono. */
  function torna(carte, volo){
    const fine = () => { volo.strato.remove(); for (const k of carte) mostra(k); };
    if (ridotto() || !Element.prototype.animate) return fine();
    // si fermano dove sono, poi ognuna vola al posto della sua originale (il volo del tocco si ferma lì: toccata)
    const ferme = volo.copie.map((c) => c.getBoundingClientRect());
    for (const a of volo.strato.getAnimations?.() || []) a.cancel();
    volo.braccio.style.transition = 'none';
    volo.strato.style.transform = 'none'; volo.braccio.style.transform = 'none';
    const voli = volo.copie.map((c, i) => {
      const o = carta(carte[i]);
      const w = c.offsetWidth, h = c.offsetHeight, da = centro(ferme[i]);
      c.style.left = `${da.x - w / 2}px`; c.style.top = `${da.y - h / 2}px`;
      const prima = PRESA;
      if (!o) return c.animate([{ transform: prima, opacity: 1 }, { transform: prima, opacity: 0 }], { duration: durata('--dur-ampio') || RITORNO, easing: CURVA, fill: 'forwards' }).finished;
      // il posto dell'originale senza la sua trasformazione (alzata, inclinata nel ventaglio), che poi si aggiunge
      const t = getComputedStyle(o).transform;
      const m = t && t !== 'none' ? new DOMMatrix(t) : new DOMMatrix();
      const a = centro(o.getBoundingClientRect());
      const dx = a.x - m.e - da.x, dy = a.y - m.f - da.y;
      return c.animate([{ transform: prima }, { transform: `translate(${dx}px, ${dy}px) ${t && t !== 'none' ? t : ''}` }],
        { duration: durata('--dur-ampio') || RITORNO, easing: CURVA, fill: 'forwards' }).finished;
    });
    Promise.all(voli).then(fine, fine);
  }
  /**
   * Una mossa toccata: le carte lasciano subito la mano e volano verso il punto d'arrivo d (il volo dura --dur-ampio;
   * con il movimento ridotto ci vanno senza volare), poi aspettano il tavolo come quelle lasciate dal dito. Quando
   * arriva lo stato nuovo motion.js le fa partire da dove sono in quel momento (partenza, letta all'istantanea).
   */
  function vola(toccate, d, res){
    const carte = scambiaGemelle(toccate, res);   // fra due gemelle parte quella toccata (anche senza volo)
    const els = carte.map(carta);
    const b = d && visibile(d);
    if (!b || !els.length || !els.every(Boolean)) return false;
    chiudiAttesa(false);
    const da = centro(els[0].getBoundingClientRect());
    const volo = voloDi(carte, els, els[0], da.x, da.y);
    const via = `translate3d(${(b.left + b.right) / 2 - da.x}px, ${(b.top + b.bottom) / 2 - da.y}px, 0)`;
    if (ridotto() || !Element.prototype.animate) volo.strato.style.transform = via;
    else volo.strato.animate([{ transform: 'translate3d(0, 0, 0)' }, { transform: via }], { duration: durata('--dur-ampio') || RITORNO, easing: CURVA, fill: 'forwards' });
    carte.forEach((k, i) => partenza(k, () => (volo.copie[i]?.isConnected ? volo.copie[i].getBoundingClientRect() : null)));
    attesa = { carte, volo, timer: setTimeout(() => chiudiAttesa(true), ATTESA_TAVOLO) };
    return true;
  }
  /** Il punto d'arrivo che si vede dove la carta, lasciata, farebbe proprio la mossa action (null se non ce n'è). */
  function arrivoDi(u, st, carte, action){
    const voluta = JSON.stringify(action);
    for (const chiave of bersagliDi(u, st, carte)){
      const r = prova(() => u.lascia(st, carte, chiave, ctx.sel()), null);
      if (!r?.action || JSON.stringify(r.action) !== voluta) continue;
      const d = [...radice.querySelectorAll(`[data-drop="${CSS.escape(chiave)}"]`)].find(visibile);
      if (d) return d;
    }
    return null;
  }
  function chiudiAttesa(rimanda){
    if (!attesa) return;
    const a = attesa; attesa = null;
    clearTimeout(a.timer);
    if (rimanda) return torna(a.carte, a.volo);
    a.volo.strato.remove();
    for (const k of a.carte) mostra(k);
  }

  // ---- il dito ----
  function giu(e){
    if (gesto?.fase === 'attesa') lasciaStare();   // un dito alzato fuori dalla finestra: quel gesto è finito
    if (gesto || !e.isPrimary || e.button > 0) return;
    togliAiuto();
    const u = ui(); if (!u) return;
    const el = e.target.closest('[data-play], [data-trascina]');
    if (!el || !radice.contains(el)) return;
    const mano = el.hasAttribute('data-play');
    gesto = { id: e.pointerId, x0: e.clientX, y0: e.clientY, el, mano, chiave: mano ? el.dataset.play : el.dataset.trascina,
      direzione: mano ? 'su' : (el.dataset.direzione === 'su' ? 'su' : 'tutte'), fase: 'attesa', campioni: [{ t: e.timeStamp, x: e.clientX, y: e.clientY }] };
    addEventListener('pointermove', muovi);
    addEventListener('pointerup', su);
    addEventListener('pointercancel', annulla);
  }
  function lasciaStare(){
    removeEventListener('pointermove', muovi);
    removeEventListener('pointerup', su);
    removeEventListener('pointercancel', annulla);
    if (gesto?.raf) cancelAnimationFrame(gesto.raf);
    if (gesto?.fase === 'trascina'){
      removeEventListener('touchmove', fermaScorrimento, { passive: false });
      try { radice.releasePointerCapture(gesto.id); } catch { /* già rilasciato */ }
      document.documentElement.classList.remove('gesti-in-corso');
    }
    gesto = null;
  }
  // durante un trascinamento il browser non scorre e non «lancia» niente: se il dito si alza ancora in corsa Chrome fa
  // partire un lancio (fling) anche dove touch-action non lascia scorrere, e il tocco che ferma un lancio non diventa
  // un clic: si perdeva il tocco subito dopo (prova di PL-A: un tocco 80-350 ms dopo un trascinamento in diagonale, 12
  // su 12 persi; con questo, 0 su 96). Il gestore non passivo c'è solo durante il trascinamento: fuori, lo scorrimento
  // della pagina e della mano non aspetta nessuno.
  function fermaScorrimento(e){ if (e.cancelable) e.preventDefault(); }
  function campione(e){
    const c = gesto.campioni;
    c.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
    if (c.length > 24) c.splice(1, c.length - 24);   // il primo resta: serve per la salita del lancio
  }
  function muovi(e){
    if (!gesto || e.pointerId !== gesto.id) return;
    campione(e);
    if (gesto.fase === 'attesa'){
      const a = avvio(e.clientX - gesto.x0, e.clientY - gesto.y0, { direzione: gesto.direzione });
      if (a === 'attesa') return;
      if (a === 'lascia' || !parti(e)) return lasciaStare();
    }
    gesto.x = e.clientX; gesto.y = e.clientY;
    if (!gesto.raf) gesto.raf = requestAnimationFrame(quadro);
  }
  /** Il trascinamento parte: carte, punti d'arrivo, la copia che segue il dito. false se la carta non va da nessuna parte. */
  function parti(e){
    const u = ui(); if (!u) return false;
    const carte = gesto.mano ? daTrascinare(gesto.chiave, alzate(u)).filter(nellaMano) : [gesto.chiave];
    if (!carte.includes(gesto.chiave)) carte.push(gesto.chiave);
    // si accendono e valgono solo i punti d'arrivo che si vedono, ritagliati alla parte visibile (un gioco scorso
    // fuori dalla tavola non si accende e non prende la carta da sotto la mano)
    const chiavi = bersagliDi(u, ctx.stato(), carte), viste = new Map();
    for (const d of radice.querySelectorAll('[data-drop]')){
      const r = chiavi.includes(d.dataset.drop) && visibile(d);
      if (r) viste.set(d, r);
    }
    if (!viste.size) return false;
    try { radice.setPointerCapture(e.pointerId); } catch { /* il dito è già andato */ }
    addEventListener('touchmove', fermaScorrimento, { passive: false });
    document.documentElement.classList.add('gesti-in-corso');
    // le originali: la presa per prima (è quella sotto il dito), poi le altre nell'ordine della mano
    const els = carte.map(carta).filter(Boolean);
    gesto.carte = carte;
    gesto.rects = accendi(chiavi, (d) => viste.has(d)).map((d) => ({ chiave: d.dataset.drop, ...viste.get(d), el: d }));
    gesto.chiavi = [...new Set(gesto.rects.map((r) => r.chiave))];
    gesto.volo = voloDi(carte, els, gesto.el, gesto.x0, gesto.y0);
    gesto.sotto = null;
    gesto.fase = 'trascina';
    return true;
  }
  function quadro(){
    if (!gesto) return;
    gesto.raf = 0;
    gesto.volo.strato.style.transform = `translate3d(${gesto.x - gesto.x0}px, ${gesto.y - gesto.y0}px, 0)`;
    const k = bersaglioSotto(gesto.rects, gesto.x, gesto.y);
    if (k !== gesto.sotto){
      let sopra = null;
      for (const r of gesto.rects){ r.el.classList.toggle('sotto', r.chiave === k); if (r.chiave === k) sopra = r; }
      const s = sopra ? misuraSopra(gesto.volo.larghezza, sopra.right - sopra.left) : 1.08;
      gesto.volo.braccio.style.transform = s === 1.08 ? PRESA : `rotate(-2deg) scale(${s.toFixed(3)})`;
      gesto.sotto = k;
    }
  }
  function su(e){
    if (!gesto || e.pointerId !== gesto.id) return;
    if (gesto.fase !== 'trascina') return lasciaStare();   // era un tocco: ci pensa il clic
    campione(e);
    const g = gesto;
    lasciaStare();
    zitto = performance.now() + 300;
    const chiave = bersaglioSotto(g.rects, e.clientX, e.clientY) ?? (lancio(g.campioni) && g.chiavi.includes(TAVOLO) ? TAVOLO : null);
    spegni();
    const u = ui();
    // vale lo stato più recente: se nel frattempo la mossa non è più valida, lascia() dà null e la carta torna
    const res = u && chiave ? prova(() => u.lascia(ctx.ultimo() || ctx.stato(), g.carte, chiave, ctx.sel()), null) : null;
    if (res?.action){
      chiudiAttesa(false);
      const carte = scambiaGemelle(g.carte, res);   // fra due gemelle parte quella trascinata
      for (let i = 0; i < carte.length; i++){
        const r = g.volo.copie[i]?.getBoundingClientRect();
        if (r) partenza(carte[i], { left: r.left, top: r.top, width: r.width, height: r.height });
      }
      attesa = { carte, volo: g.volo, timer: setTimeout(() => chiudiAttesa(true), ATTESA_TAVOLO) };
      ricordo.set(AIUTO, '1');
      ctx.esegui(res);
    } else {
      if (res) ctx.esegui(res);   // serve ancora una scelta: la carta resta alzata e torna in mano
      torna(g.carte, g.volo);
    }
    ctx.riprendi();
  }
  function annulla(e){
    if (!gesto || e.pointerId !== gesto.id) return;
    const g = gesto;
    lasciaStare();
    if (g.fase !== 'trascina') return;
    spegni();
    torna(g.carte, g.volo);
    ctx.riprendi();
  }
  radice.addEventListener('pointerdown', giu);
  // il clic che il browser manda dopo un trascinamento non è un tocco; quel clic non ha un suo pointerdown: un dito
  // posato di nuovo (un tocco vero subito dopo, per esempio su «Dai le carte») vale sempre
  addEventListener('pointerdown', () => { zitto = 0; }, true);
  // durante un trascinamento il browser non scorre e non «lancia» niente: se il dito si alza ancora in corsa Chrome
  // fa partire un lancio (fling) anche dove touch-action non lo lascia scorrere, e il tocco che ferma un lancio non
  // diventa un clic: si perdeva il tocco subito dopo (prova: un tocco 80-350 ms dopo il trascinamento, 12 su 12 persi)
  addEventListener('click', (e) => {
    if (zitto && performance.now() < zitto && radice.contains(e.target)){ e.stopPropagation(); e.preventDefault(); }
    zitto = 0;
  }, true);
  // Invio e Spazio su un punto d'arrivo acceso che non è un pulsante
  radice.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-drop].acceso') && !e.target.matches('button, a[href]')){
      if (tocco(e)) e.preventDefault();
    }
  });

  /**
   * Tocco su un punto d'arrivo acceso con carte alzate = lasciarle lì. Dal gestore dei clic di main.js, prima di
   * data-play. Se il punto toccato non è acceso vale il primo acceso che lo contiene (la carta in tavola dentro il
   * tavolo). → true se il tocco era una mossa (o una scelta) dei gesti.
   */
  function tocco(e){
    const u = ui(); if (!u) return false;
    const carte = alzate(u).filter((k) => carta(k));
    if (!carte.length) return false;
    const st = ctx.stato();
    const chiavi = bersagliDi(u, st, carte);
    let d = e.target.closest?.('[data-drop]');
    while (d && radice.contains(d) && !chiavi.includes(d.dataset.drop)) d = d.parentElement?.closest('[data-drop]');
    if (!d || !radice.contains(d)) return false;
    const res = prova(() => u.lascia(st, carte, d.dataset.drop, ctx.sel()), null);
    if (!res) return false;
    if (res.action) vola(carte, d, res);
    ctx.esegui(res);
    return true;
  }

  /**
   * Tocco su una carta della mano (main.js, prima di esegui): se res è una mossa, la carta parte subito verso il punto
   * d'arrivo che farebbe la stessa mossa trascinandola. → true se è partita
   */
  function toccata(k, res){
    const u = ui();
    if (!u || !res?.action || !nellaMano(k) || gesto?.fase === 'trascina') return false;
    return vola([k], arrivoDi(u, ctx.stato(), [k], res.action), res);
  }

  // ---- la mano disegnata, una volta sola (10 §1.5) ----
  function togliAiuto(){
    if (!aiuto) return;
    clearTimeout(aiuto.timer);
    aiuto.strato?.remove();
    aiuto.bersaglio?.classList.remove('acceso');
    aiuto = null;
  }
  function forseAiuto(){
    if (aiutoFatto || aiuto || gesto || attesa) return;
    if (document.documentElement.dataset.prova === 'si') return;   // nel giro di prova guida l'anello, non la mano disegnata
    if (ricordo.get(AIUTO)){ aiutoFatto = true; return; }
    aiuto = { timer: setTimeout(mostraAiuto, 700) };   // dopo la distribuzione delle carte
  }
  function mostraAiuto(){
    aiuto = null;
    const u = ui();
    // il giro di prova si monta dopo il primo disegno del tavolo: l'attesa può essere partita prima, e la mano
    // disegnata trascinava la prima carta mentre la guida ne accendeva un'altra (revisione del 14/12)
    if (!u || gesto || attesa || ricordo.get(AIUTO) || document.documentElement.dataset.prova === 'si') return;
    const st = ctx.stato();
    // una carta della mano o un'altra sorgente (il mazzo da cui si pesca): la prima che ha un punto d'arrivo; tutte e
    // due si devono vedere nello schermo
    for (const el of radice.querySelectorAll('[data-play], [data-trascina]')){
      if (!visibile(el)) continue;
      const chiavi = bersagliDi(u, st, [el.dataset.play ?? el.dataset.trascina]);
      const k = chiavi.includes(TAVOLO) ? TAVOLO : chiavi[0];
      const d = k != null ? [...radice.querySelectorAll(`[data-drop="${CSS.escape(k)}"]`)].find(visibile) : null;
      if (!d) continue;
      aiutoFatto = true;
      ricordo.set(AIUTO, '1');
      return disegnaAiuto(el, d);
    }
  }
  function disegnaAiuto(el, d){
    const ra = el.getBoundingClientRect(), a = centro(ra), b = centro(d.getBoundingClientRect());
    const strato = document.createElement('div');
    strato.className = 'gesti-aiuto'; strato.setAttribute('aria-hidden', 'true');
    const w = el.offsetWidth, h = el.offsetHeight;
    const c = copia(el);
    c.style.cssText = `${misureDi(el, w)}width:${w}px;height:${h}px;left:${a.x - w / 2}px;top:${a.y - h / 2}px`;
    const mano = document.createElement('span');
    mano.className = 'gesti-mano';
    mano.innerHTML = MANO_SVG;
    // la punta del dito (in alto a sinistra del disegno) sul centro della carta
    mano.style.left = `${a.x - 12}px`; mano.style.top = `${a.y - 4}px`;
    strato.append(c, mano);
    document.body.append(strato);
    d.classList.add('acceso');
    aiuto = { strato, bersaglio: d };
    const dx = b.x - a.x, dy = b.y - a.y;
    if (ridotto() || !Element.prototype.animate || !durata('--dur-4')){
      // niente movimento: la mano resta ferma sulla carta e il punto d'arrivo è acceso, poi spariscono
      c.style.opacity = '0';
      aiuto.timer = setTimeout(togliAiuto, 2400);
      return;
    }
    const via = `translate(${dx}px, ${dy}px)`;
    // appare sulla carta, la porta al punto d'arrivo con la curva della pelle, si ferma un attimo, svanisce: tre passi
    // con i tempi dei token (09 §6, nessun movimento oltre --dur-4) e una pausa ferma fra il secondo e il terzo
    const io = aiuto;
    const passo = (id, kf, ms) => { const a = strato.animate(kf, { duration: ms, easing: CURVA, fill: 'forwards' }); a.id = id; return a.finished; };
    const fermo = (ms) => new Promise((ok) => { io.timer = setTimeout(ok, ms); });
    const d2 = durata('--dur-2'), d4 = durata('--dur-4');
    passo('aiuto-appare', [{ opacity: 0 }, { opacity: 1 }], d2)
      .then(() => passo('aiuto-via', [{ transform: 'translate(0, 0)' }, { transform: via }], d4))
      .then(() => fermo(AIUTO_FERMO))
      .then(() => passo('aiuto-svanisce', [{ transform: via, opacity: 1 }, { transform: via, opacity: 0 }], d2))
      .then(() => { if (aiuto === io) togliAiuto(); }, () => { if (aiuto === io) togliAiuto(); });
  }

  return {
    /** Un trascinamento è in corso: main.js non disegna e tiene in coda gli stati che arrivano. */
    occupato: () => gesto?.fase === 'trascina',
    /** Dopo ogni disegno della pagina (main.js): carte che aspettano il tavolo, punti d'arrivo accesi, la mano disegnata. */
    dopoDisegno(){
      const u = ui();
      if (u) document.body.dataset.gesti = '1'; else delete document.body.dataset.gesti;
      // le carte hanno lasciato la mano: la mossa è sul tavolo (motion.js le ha fatte partire da dove le ha lasciate il dito)
      if (attesa && !attesa.carte.some(nellaMano)) chiudiAttesa(false);
      for (const k of nascoste) carta(k)?.classList.add('in-volo');   // il disegno nuovo non sa che sono in volo
      if (gesto?.fase === 'trascina') return;
      spegni();
      if (!u) return togliAiuto();
      const carte = alzate(u).filter(nellaMano);
      if (carte.length) accendi(bersagliDi(u, ctx.stato(), carte));
      forseAiuto();
    },
    tocco,
    toccata,
    /** Il tavolo ha rifiutato una mossa: la carta che aspettava torna in mano. */
    errore(){ chiudiAttesa(true); },
    /** Cambio di pagina: niente gesti a metà. */
    azzera(){
      const g = gesto;
      if (g){ lasciaStare(); spegni(); if (g.volo) g.volo.strato.remove(); }
      if (attesa){ const a = attesa; attesa = null; clearTimeout(a.timer); a.volo.strato.remove(); }
      for (const k of [...nascoste]) mostra(k);
      for (const s of document.querySelectorAll('.gesti-volo')) s.remove();
      togliAiuto();
      aiutoFatto = false;   // alla pagina dopo si rilegge il ricordo: «Rivedi i suggerimenti» lo può aver tolto
    },
  };
}
