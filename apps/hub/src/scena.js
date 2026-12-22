// Scene degli eventi (redesign/13-movimento-e-feedback.md §5). Un evento del gioco («Scopa!», «Burraco pulito»,
// «Tombola!») ha un livello:
//   1 segno      sul posto, senza niente sopra: un numero che salta, una carta che arriva (motion.js). Nessuna scena.
//   2 etichetta  una pillola vicino a dove è successo (al posto di chi l'ha fatto), mai sopra le carte; --dur-etichetta
//   3 scena      una targa più grande con un alone, nel punto libero del tavolo; --dur-scena
//   4 fine       il pannello del risultato (partita.css, M10): non passa di qui.
// Il gioco mette nel suo HTML un segno nascosto, scena({ livello, titolo, sotto, carte, icona, chiave }), dentro
// l'elemento a cui l'evento appartiene (il tavolo, il posto, il gioco calato). Dopo ogni disegno main.js chiama
// dopoDisegno(): i segni con una chiave mai vista diventano una scena, una sola per disegno (la più importante); le chiavi
// viste non ripartono, quindi un ridisegno non ripete la scena. Su una schermata nuova (si apre la pagina, ci si
// ricollega) i segni presenti si segnano come visti senza mostrarli.
// La scena sta in uno strato fisso fuori da #app: il disegno successivo non la tocca. Non blocca il gioco: si chiude da
// sola e qualsiasi tocco (anche quello che gioca la carta successiva) la chiude subito; il tocco o il trascinamento
// passa attraverso (pointer-events: none, scena.css) e arriva a ciò che c'è sotto. Non copre le carte del tavolo né
// i punti d'arrivo: la posizione la sceglie scegliPosto() fra i posti liberi del tavolo. Al telefono, quando la partita
// è anche sulla TV, il livello si ferma a 2 (la scena grande è sulla TV). Con meno movimento la scena compare e sparisce
// ferma, e resta meno (i token di tokens.css). Solo transform e opacity, al più due elementi in movimento.
import { cardHTML, esc } from './cards.js';
import { icona } from './icone-partita.js';
import { durata } from './motion.js';
import { figurina } from './figurine.js';

export const LIVELLI = { segno: 1, etichetta: 2, scena: 3, fine: 4 };

/** Il livello di un evento, dal numero o dal nome; un valore che non si capisce vale 2 (etichetta). */
export function livelloDi(x){
  const n = typeof x === 'string' && LIVELLI[x] ? LIVELLI[x] : Number(x);
  return Number.isFinite(n) && n >= 1 && n <= 4 ? Math.round(n) : 2;
}

/** La chiave di un evento dalle sue parti (gioco, smazzata, mossa…): solo lettere, cifre, - e _. Unica per evento. */
export function chiaveScena(...parti){
  return parti.filter((p) => p != null && p !== '').map((p) => String(p).replace(/[^\w-]+/g, '_')).join('-');
}

/**
 * Il segno nascosto di un evento, da mettere nell'HTML del gioco dove l'evento è successo. → html
 * livello: 1-4 o 'etichetta' | 'scena'; titolo: una o due parole (testo semplice); sotto: chi (un nome, facoltativo);
 * carte: fino a 3 carte da mostrare (id); icona: un nome di icone-partita.js; figura: una figurina animata di
 * figurine.js (il martelletto, l'asino…: al posto dell'icona); disegno: un pezzo del gioco disegnato dal gioco stesso
 * (un <svg> fisso, come il pezzo della promozione negli Scacchi; mai testo scritto dai giocatori: si mette com'è),
 * al posto dell'icona; chiave: unica per l'evento.
 */
export function scena({ livello = 2, titolo = '', sotto = '', carte = [], icona: ico = '', figura = '', disegno = '', chiave, classe = '' } = {}){
  const k = chiaveScena(chiave ?? titolo);
  const attr = [`data-k="scena-${k}"`, `data-livello="${livelloDi(livello)}"`, `data-titolo="${esc(titolo)}"`,
    sotto ? `data-sotto="${esc(sotto)}"` : '', carte?.length ? `data-carte="${esc(carte.slice(0, 3).join(' '))}"` : '', ico ? `data-icona="${esc(ico)}"` : '', figura ? `data-figura="${esc(figura)}"` : '',
    disegno ? `data-disegno="${esc(disegno)}"` : ''];
  return `<i class="scena-segno${classe ? ` ${classe}` : ''}" hidden aria-hidden="true" ${attr.filter(Boolean).join(' ')}></i>`;
}

/**
 * Lo spazio delle chiavi delle scene (dopoDisegno): le chiavi dei giochi ripartono a ogni partita, quindi lo spazio
 * cambia ogni volta che in questa scheda comincia una partita nuova:
 *  - la fase diventa 'partita' da un'altra fase («Via», «Ancora», e dopo «Interrompi» o un cambio di regole, che
 *    passano dal salotto), o cambia il gioco;
 *  - uno stato vero in 'partita' ha un table.played diverso dall'ultimo visto: la scheda era scollegata mentre la
 *    partita finiva e il capotavola toccava «Ancora» (net.js si ricollega da solo, senza schermata nuova), quindi non
 *    ha visto né la fine né il via. played conta le partite finite: in una partita in corso non cambia mai.
 * Il fotogramma dell'ultima presa (ui.frames: fase 'partita' imposta su uno stato già finito, status.over, con played
 * già cresciuto) non conta come stato vero: resta nella partita appena finita, come la fine.
 * Resta un caso che nessuno dei due segni vede: scollegati durante «Interrompi» e il «Via» dopo (stessa fase, stesso
 * played); era così anche con lo spazio fatto da gioco e played.
 * → una funzione (stato mostrato) → 'gioco:n'; con un altro tavolo (o senza stato) si ricomincia a contare le fasi.
 */
export function spazioScene(){
  let n = 0, fase = null, gioco = null, tavolo = null, giocate = null;
  return (st) => {
    const t = st?.table;
    if (!t || t.code !== tavolo){ fase = null; gioco = null; giocate = null; tavolo = t?.code ?? null; }
    if (!t) return '';
    const vera = t.phase === 'partita' && !st.status?.over;   // non il fotogramma dell'ultima presa
    if (t.phase === 'partita' && (fase !== 'partita' || t.game !== gioco || (vera && t.played !== giocate))) n++;
    fase = t.phase; gioco = t.game;
    if (vera) giocate = t.played;
    return `${t.game}:${n}`;
  };
}

/** Fra gli eventi nuovi di un disegno, quello da mostrare: il livello più alto (a pari livello il primo). I segni di
 *  livello 1 non hanno scena; il 4 è il pannello della fine e qui vale 3. ridotta: al telefono con la TV, al più 2. */
export function scegliScena(eventi, { ridotta = false } = {}){
  let meglio = null;
  for (const e of eventi || []){
    const l = Math.min(3, livelloDi(e.livello));
    if (l < 2 || !e.titolo) continue;
    if (!meglio || l > meglio.livello) meglio = { ...e, livello: l };
  }
  if (meglio && ridotta) meglio.livello = Math.min(meglio.livello, 2);
  return meglio;
}

/** I tempi di una scena (ms): entra, resta, esce; totale è il tempo in vista (--dur-etichetta o --dur-scena). Con meno
 *  movimento entra ed esce valgono 0 (i token) e la scena è ferma. t: i token già letti. fattore: il ritmo del tavolo
 *  (coda.js, fattoreRitmo: 2 con «calmo»), che allunga il tempo in vista; entrare e uscire restano movimenti dei token. */
export function tempi(livello, t, fattore = 1){
  const vista = livello >= 3 ? t.scena : t.etichetta;
  const entra = Math.min(livello >= 3 ? t.ampio : t.base, vista / 3), esce = Math.min(t.base, vista / 4);
  const totale = vista * (fattore > 0 ? fattore : 1);
  return { entra, esce, resta: Math.max(0, totale - entra - esce), totale };
}

const sopra = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
const stretto = (v, a, b) => (b < a ? (a + b) / 2 : Math.min(b, Math.max(a, v)));

/**
 * Dove mettere una scena di misura { w, h } dentro area ({ left, top, right, bottom }) senza coprire i rettangoli di
 * evita (le carte del tavolo, i punti d'arrivo; ognuno può avere un `peso`, di base 1): fra i posti dell'area (a passi di
 * `passo` px in verticale, del doppio in orizzontale) vince quello che copre meno (area coperta × peso),
 * e a parità il più vicino a verso ({ x, y }: dove è successo l'evento; di base il centro dell'area). → { left, top, coperto }
 */
export function scegliPosto({ area, misura, evita = [], verso = null, passo = 8, margine = 8 }){
  const L = area.left + margine, R = area.right - margine, T = area.top + margine, B = area.bottom - margine;
  const w = Math.min(misura.w, Math.max(0, R - L)), h = misura.h;
  const cx = verso ? verso.x : (L + R) / 2, cy = verso ? verso.y : (T + B) / 2;
  // in orizzontale a passi doppi (sulla TV il posto libero è spesso di fianco alle carte), più i due posti centrati
  const xs = [stretto(cx - w / 2, L, R - w), stretto((L + R) / 2 - w / 2, L, R - w)];
  for (let x = L; x < R - w; x += passo * 2) xs.push(x);
  if (R - w > L) xs.push(R - w);
  const ys = [];
  if (B - T <= h) ys.push(T + (B - T - h) / 2);
  else { for (let y = T; y < B - h; y += passo) ys.push(y); ys.push(B - h); }
  let meglio = null;
  for (const x of xs){
    for (const y of ys){
      const r = { left: x, top: y, right: x + w, bottom: y + h };
      const coperto = evita.reduce((s, e) => s + sopra(r, e) * (e.peso ?? 1), 0);
      const lontano = Math.hypot(x + w / 2 - cx, y + h / 2 - cy);
      const voto = coperto * 1000 + lontano;
      if (!meglio || voto < meglio.voto) meglio = { left: Math.round(x), top: Math.round(y), coperto: Math.round(coperto), voto };
    }
  }
  return { left: meglio.left, top: meglio.top, coperto: meglio.coperto };
}

/**
 * Le forme di una scena, dalla più grande: la targa (livello 3), l'etichetta (livello 2), l'etichetta senza le carte.
 * Su un telefono stretto la targa non trova un posto libero: si prova la forma dopo, più piccola, invece di coprire.
 */
export function formeDi(livello, { carte = false } = {}){
  const out = [];
  if (livello >= 3) out.push({ livello: 3, carte });
  out.push({ livello: 2, carte });
  if (carte) out.push({ livello: 2, carte: false });
  return out;
}

/**
 * Fra le forme (dalla più grande; ognuna con la sua misura { w, h } e, se vuole, il suo verso) la prima che sta in un
 * posto libero ed entra nel tavolo; se nessuna sta, quella che copre meno, a parità la più grande.
 * → { i, left, top, coperto }
 */
export function scegliForma({ area, forme, evita = [], verso = null, passo, margine = 8 }){
  let meglio = null;
  const largo = Math.max(0, area.right - area.left - 2 * margine), alto = Math.max(0, area.bottom - area.top - 2 * margine);
  for (let i = 0; i < forme.length; i++){
    const f = forme[i];
    const p = scegliPosto({ area, misura: f.misura, evita, verso: f.verso === undefined ? verso : f.verso, passo, margine });
    // una forma più larga o più alta del tavolo non sta da nessuna parte: la parte che esce conta come coperta
    const { w, h } = f.misura;
    p.coperto += Math.round(w * h - Math.min(w, largo) * Math.min(h, alto));
    if (!meglio || p.coperto < meglio.coperto) meglio = { i, ...p };
    if (!p.coperto) break;
  }
  return meglio;
}

// ---------- nel browser ----------
const ridotto = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const CURVE = { arrivo: 'cubic-bezier(.2,.8,.2,1)', uscita: 'cubic-bezier(.3,0,1,1)', enfasi: 'cubic-bezier(.34,1.4,.64,1)' };
let viste = new Set();
let aperta = null;    // { el, timer }
let strato = null;
let tocchi = false;

function stratoScene(){
  if (!strato || !strato.isConnected){
    strato = document.createElement('div');
    strato.className = 'scene-strato';
    strato.setAttribute('aria-hidden', 'true');
    document.body.append(strato);
  }
  if (!tocchi){
    tocchi = true;
    // un tocco ovunque chiude la scena e prosegue (non si ferma il tocco: la scena non riceve eventi del puntatore,
    // la carta toccata o trascinata sotto di lei si gioca lo stesso)
    document.addEventListener('pointerdown', () => { if (aperta) chiudiScena(); }, true);
    document.addEventListener('keydown', (e) => { if (aperta && e.key === 'Escape') chiudiScena(); }, true);
  }
  return strato;
}

/** Chiude la scena aperta: in --dur-rapido, oppure subito (nessun movimento). */
export function chiudiScena(subito = false, { tieniCoda = false } = {}){
  if (!tieniCoda) coda = [];
  const a = aperta; aperta = null;
  if (!a) return;
  clearTimeout(a.timer);
  const via = () => a.el.remove();
  const d = subito || ridotto() || !a.el.animate ? 0 : durata('--dur-rapido');
  if (!d) return via();
  for (const x of a.el.getAnimations?.() || []) x.cancel();
  const an = a.el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.97)' }], { duration: d, easing: CURVE.uscita, fill: 'forwards' });
  an.onfinish = via; an.oncancel = via;
  setTimeout(via, d + 100);
}

/** Si cambia tavolo o pagina: le chiavi viste si dimenticano e la scena aperta si chiude subito. */
export function azzeraScene(){ viste = new Set(); coda = []; chiudiScena(true); }

const leggi = (el) => ({ el, livello: Number(el.dataset.livello), titolo: el.dataset.titolo || '', sotto: el.dataset.sotto || '',
  carte: (el.dataset.carte || '').split(' ').filter(Boolean), icona: el.dataset.icona || '', figura: el.dataset.figura || '',
  disegno: /^<svg[\s>]/.test(el.dataset.disegno || '') ? el.dataset.disegno : '', chiave: el.dataset.k });

/** Il tavolo in cui sta la scena: la sua area visibile nello schermo. */
function areaDi(radice){
  const vw = innerWidth, vh = innerHeight;
  const t = radice.querySelector('.tel-tavolo, .tv-tavolo')?.getBoundingClientRect();
  const r = t && t.width && t.height ? t : { left: 0, top: 0, right: vw, bottom: vh };
  return { left: Math.max(0, r.left), top: Math.max(0, r.top), right: Math.min(vw, r.right), bottom: Math.min(vh, r.bottom) };
}

/**
 * Che cosa la scena non deve coprire, con un peso: la mano del telefono (4: serve alla mossa dopo), le carte appena prese
 * (5), le carte del tavolo e i punti d'arrivo (1: servono alla mossa dopo o dicono che cosa è successo), chi siede ai posti, i suoi conti, il mazzo
 * e i conteggi (0,3: meglio non coprirli, ma piuttosto loro che una carta).
 */
const EVITA = [
  ['.tel-mano', 4],
  ['.tel-tavolo [data-card], .tel-tavolo [data-drop], .tv-tavolo [data-card], .tv-tavolo [data-drop]', 1],
  // le carte appena prese (.presa) dicono che cosa è successo: la scena («Scopa!») non le copre mai, piuttosto si fa
  // più piccola o copre un nome (studio della Scopa del 07/12). Il peso si somma a quello delle carte qui sopra
  ['.tel-tavolo .presa, .tv-tavolo .presa', 4],
  ['.tel-tavolo .pedina, .tel-tavolo .chi, .tel-tavolo .conti-riga, .tv-tavolo .pedina, .tv-tavolo .chi, .tv-tavolo .conti-riga', .3],
  // il mazzo e i conteggi sul tavolo («6» carte, «Ultima mano»): come i nomi
  ['.tel-tavolo .conta, .tel-tavolo [class*="-mazzo"], .tv-tavolo .conta, .tv-tavolo [class*="-mazzo"]', .3],
  // ciò che il gioco dichiara da non coprire (data-evita: i dadi dell'Oca, il numero uscito della Tombola) e i nastri
  ['.tel-tavolo [data-evita], .tv-tavolo [data-evita], .tel-tavolo .nastro, .tv-tavolo .nastro', 1],
  // le carte coperte sul tavolo e le etichette dei posti: dicono chi ha giocato e a che punto è
  ['.tel-tavolo .carta.dorso, .tv-tavolo .carta.dorso', .6],
  ['.tel-tavolo .targhetta, .tv-tavolo .targhetta', .3],
  // titoli e righe di elenco del tavolo (i premi della Tombola, la classifica): testo su testo non si legge
  ['.tel-tavolo h2, .tel-tavolo h3, .tel-tavolo li, .tv-tavolo h2, .tv-tavolo h3, .tv-tavolo li', .6],
];
function daEvitare(radice, area){
  const out = [];
  // il tavolo intero è anch'esso un punto d'arrivo (data-drop="tavolo"): conta solo ciò che sta sul tavolo
  const grande = (area.right - area.left) * (area.bottom - area.top) * .4;
  for (const [sel, peso] of EVITA){
    for (const el of radice.querySelectorAll(sel)){
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= area.top || r.top >= area.bottom) continue;
      if (peso < 4 && r.width * r.height > grande) continue;
      out.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom, peso });
    }
  }
  return out;
}

/** Quante cose da non coprire con peso almeno 1 (carte, punti d'arrivo, data-evita, la mano) stanno sotto il
 *  rettangolo r per almeno un terzo della loro area. */
function coperte(radice, r){
  return daEvitare(radice, areaDi(radice)).filter((e) => e.peso >= 1 && sopra(r, e) * 3 >= (e.right - e.left) * (e.bottom - e.top)).length;
}

function htmlScena(sc){
  const carte = sc.carte.length && sc.conCarte !== false
    ? `<span class="scena-carte">${sc.carte.map((c) => cardHTML(c, { tag: 'span', extra: 'scena-carta' }).replace(/ data-card="/, ' data-faccia="')).join('')}</span>` : '';
  const fig = sc.figura ? figurina(sc.figura) : '';
  const ico = fig ? `<span class="scena-figura">${fig}</span>` : sc.disegno ? `<span class="scena-icona scena-disegno">${sc.disegno}</span>`
    : sc.icona ? `<span class="scena-icona">${icona(sc.icona)}</span>` : '';
  return `${sc.livello >= 3 ? '<span class="scena-luce"></span>' : ''}<span class="scena-targa">${carte}${ico}<span class="scena-testi"><b class="scena-titolo">${esc(sc.titolo)}</b>${sc.sotto ? `<span class="scena-sotto">${esc(sc.sotto)}</span>` : ''}</span></span>`;
}

/** Il punto in cui è successo l'evento: il centro dell'elemento che contiene il segno (null se non è nella pagina). */
function vicinoA(el){
  const casa = el?.parentElement?.getBoundingClientRect ? el.parentElement.getBoundingClientRect() : null;
  return casa && casa.width ? { x: casa.left + casa.width / 2, y: casa.top + casa.height / 2 } : null;
}

// Le scene che aspettano quella aperta. Due eventi nello stesso disegno (il pozzetto preso al volo e il burraco, «Mazzo
// sigillato» e «Smazzata 1») prima si perdevano: ne passava uno solo. Ora il secondo aspetta il suo turno. La coda è
// corta (2) e chi aspetta più di ATTESA_CODA non si mostra più: una scena in ritardo sul gioco confonde.
let coda = [];
const CODA_MAX = 2, ATTESA_CODA = 4000;
function inCoda(sc, radice, ritmo){
  coda.push({ sc, radice, ritmo, quando: Date.now() });
  if (coda.length > CODA_MAX) coda = coda.slice(-CODA_MAX);
}
function prossima(){
  while (!aperta && coda.length){
    const c = coda.shift();
    if (Date.now() - c.quando > ATTESA_CODA) continue;
    if (c.radice.querySelector?.('.tv-fine, .tel.alla-fine')){ coda = []; return; }
    mostraScena(c.sc, c.radice, { ritmo: c.ritmo });
  }
}

/** Mostra una scena (da scegliScena) sopra la pagina, nel posto libero del tavolo di radice. ritmo: il fattore del
 *  ritmo del tavolo (tempi). */
export function mostraScena(sc, radice, { ritmo = 1 } = {}){
  chiudiScena(true, { tieniCoda: true });
  const el = document.createElement('div');
  el.style.visibility = 'hidden';
  stratoScene().append(el);
  const area = areaDi(radice), evita = daEvitare(radice, area);
  const vicino = sc.vicino || vicinoA(sc.el);
  // la forma più grande che non copre niente: la targa (3) va nel punto libero del tavolo, l'etichetta (2) vicino a
  // dove è successo; se la targa non sta (telefono stretto) diventa etichetta, poi etichetta senza carte
  const disegna = (f) => { el.className = `scena l${f.livello}`; el.innerHTML = htmlScena({ ...sc, livello: f.livello, conCarte: f.carte }); };
  const forme = formeDi(sc.livello, { carte: sc.carte.length > 0 }).map((f) => {
    disegna(f);
    // la larghezza vera: un titolo lungo che esce dalla targa (su un telefono stretto) conta tutto
    const m = el.getBoundingClientRect(), targa = el.querySelector('.scena-targa');
    return { ...f, misura: { w: Math.max(m.width, targa ? targa.scrollWidth : 0), h: m.height }, verso: f.livello >= 3 ? null : vicino };
  });
  const p = scegliForma({ area, forme, evita });
  const f = forme[p.i];
  if (p.i !== forme.length - 1) disegna(f);   // nel foglio c'è ancora l'ultima forma misurata
  sc = { ...sc, livello: f.livello };
  el.style.left = `${p.left}px`; el.style.top = `${p.top}px`; el.style.visibility = '';
  const t = tempi(sc.livello, { base: durata('--dur-base'), ampio: durata('--dur-ampio'), etichetta: durata('--dur-etichetta') || 1200, scena: durata('--dur-scena') || 1800 }, ritmo);
  // sotto: quante cose da non coprire stanno già sotto la scena (a volte una non si evita); radice: dove guardare se
  // il gioco le passa sotto (dopoDisegno)
  const a = { el, timer: 0, livello: sc.livello, radice, sotto: coperte(radice, el.getBoundingClientRect()) };
  aperta = a;
  if (t.entra && el.animate && !ridotto()){
    const targa = el.querySelector('.scena-targa'), luce = el.querySelector('.scena-luce');
    targa.animate(sc.livello >= 3
      ? [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }]
      : [{ opacity: 0, transform: 'translateY(10px) scale(.94)' }, { opacity: 1, transform: 'none' }],
    { duration: t.entra, easing: sc.livello >= 3 ? CURVE.enfasi : CURVE.arrivo, fill: 'backwards' });
    luce?.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: .9, transform: 'scale(1)', offset: .4 }, { opacity: 0, transform: 'scale(1.5)' }],
      { duration: t.entra + durata('--dur-lungo'), easing: CURVE.arrivo, fill: 'forwards' });
  }
  a.timer = setTimeout(() => {
    if (aperta !== a) return;
    if (!t.esce || ridotto() || !el.animate){ aperta = null; el.remove(); prossima(); return; }
    const an = el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: t.esce, easing: CURVE.uscita, fill: 'forwards' });
    const via = () => { if (aperta === a) aperta = null; el.remove(); prossima(); };
    an.onfinish = via; an.oncancel = via;
  }, t.entra + t.resta);
  return el;
}

/**
 * Dopo ogni disegno (main.js): i segni con una chiave nuova diventano una scena (la più importante). nuova: la schermata
 * è appena stata creata, i segni presenti si segnano come visti e basta; ridotta: al telefono con la TV, al più livello 2;
 * spazio: la partita (spazioScene: gioco e numero), perché le chiavi dei giochi ripartono a ogni partita; ritmo: il
 * fattore del ritmo del tavolo (2 con «calmo»: la scena resta il doppio).
 * voce: riceve le scene appena apparse, anche quelle che aspettano in coda ([{ titolo, chiave }]): la voce narrante le dice
 * (voce-tavolo.js).
 * → la scena mostrata, o null
 */
export function dopoDisegno(radice, { nuova = false, ridotta = false, spazio = '', ritmo = 1, voce = null } = {}){
  // la partita è finita: la scena aperta e quelle in coda lasciano subito il posto al foglio del risultato
  const fine = !!radice.querySelector('.tv-fine, .tel.alla-fine');
  if (fine && !nuova){ coda = []; chiudiScena(); }
  // il gioco va avanti sotto la scena aperta (la targa «Chiama Anna» posata sul tavolo vuoto, poi la prima carta giocata
  // proprio lì): la scena lascia il posto al gioco e si chiude prima del tempo; quelle in coda vengono dopo, ognuna nel
  // suo posto libero (revisione del 13/12)
  if (aperta && !nuova && aperta.radice === radice && coperte(radice, aperta.el.getBoundingClientRect()) > aperta.sotto){
    chiudiScena(false, { tieniCoda: true });
    prossima();
  }
  // le figurine che si animano una volta (figurine.js, figurinaUnaVolta): quelle già viste restano ferme
  for (const a of radice.querySelectorAll('.anima-una')){
    const k = `${spazio}|anima-${a.getAttribute('data-anima')}`;
    if (nuova || viste.has(k)) a.classList.add('vista');
    viste.add(k);
  }
  const nuovi = [];
  for (const s of radice.querySelectorAll('.scena-segno')){
    const k = s.getAttribute('data-k');
    if (!k || viste.has(`${spazio}|${k}`)) continue;
    viste.add(`${spazio}|${k}`); nuovi.push(s);
  }
  if (!nuova && nuovi.length) voce?.(nuovi.map((s) => ({ titolo: s.dataset.titolo || '', chiave: `${spazio}|${s.getAttribute('data-k')}` })));
  // a partita finita c'è il pannello del risultato (livello 4): nessuna scena gli passa sopra
  if (nuova || !nuovi.length || fine) return null;
  // dal più importante; a pari livello nell'ordine della pagina. Il primo si mostra, gli altri aspettano in coda.
  const eventi = nuovi.map(leggi).map((e) => ({ ...e, livello: Math.min(ridotta ? 2 : 3, livelloDi(e.livello)), vicino: vicinoA(e.el) }))
    .filter((e) => e.livello >= 2 && e.titolo);
  eventi.sort((a, b) => b.livello - a.livello);
  if (!eventi.length) return null;
  const [sc, ...resto] = eventi;
  // una scena più piccola non taglia quella aperta (un'etichetta che arriva durante «Scopa!»): aspetta
  if (aperta && aperta.livello > sc.livello) inCoda(sc, radice, ritmo);
  else { coda = []; mostraScena(sc, radice, { ritmo }); }
  for (const e of resto) inCoda(e, radice, ritmo);
  return sc;
}
