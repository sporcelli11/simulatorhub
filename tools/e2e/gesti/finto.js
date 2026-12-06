// Gioco finto per provare il livello dei gesti nel browser (tools/e2e/hub-gesti.mjs). Non è un gioco del catalogo e
// non sta in games/: serve solo a provare apps/hub/src/gesti.js con un contratto bersagli/lascia completo (una carta
// con una mossa sola, una con più punti d'arrivo, due carte alzate insieme) senza il server.
// Il collegamento con la pagina è lo stesso di main.js: coda degli stati, step(), render() con snapshot/morph/play,
// esegui() per tocco e trascinamento, gesti.tocco() prima di data-play, gesti.toccata() prima di esegui() (la carta
// toccata parte subito), gesti.errore() quando il tavolo rifiuta.
// Regole del gioco finto: si posa una carta sul tavolo, o si prende la carta in tavola dello stesso numero, o si
// posano insieme due carte dello stesso numero. Resta il tuo turno finché non lo cambia la prova (__prova.turno).
import { installCardSymbols, cardHTML } from '../../../apps/hub/src/cards.js';
import { morph, snapshot, play } from '../../../apps/hub/src/motion.js';
import { installaGesti, TAVOLO } from '../../../apps/hub/src/gesti.js';
import { mostraScena } from '../../../apps/hub/src/scena.js';
import '../../../apps/hub/src/cards.css';

installCardSymbols();
const app = document.getElementById('app');
const num = (c) => Number(c.slice(1));
const PRIMA = ['D1', 'C3', 'S3', 'B5', 'D7', 'C2', 'B4', 'S6', 'D9', 'C10'];
const DOPO = ['C1', 'S2', 'B6', 'D8', 'C9', 'S10'];

// ---------- il «tavolo» (al posto del server) ----------
const tavolo = { mano: [...PRIMA], tavola: ['B3', 'S7', 'D6', 'B9'], prese: 0, turno: true, giro: 0 };
function legali(){
  if (!tavolo.turno) return [];
  const L = [];
  for (const c of tavolo.mano){
    L.push({ type: 'posa', card: c });
    for (const t of tavolo.tavola) if (num(t) === num(c)) L.push({ type: 'prendi', card: c, presa: t });
  }
  tavolo.mano.forEach((a, i) => tavolo.mano.slice(i + 1).forEach((b) => { if (num(a) === num(b)) L.push({ type: 'coppia', cards: [a, b] }); }));
  return L;
}
const vista = () => ({
  table: { game: 'finto', phase: 'partita', members: [] }, me: { seat: 0 },
  legal: legali(), view: { hand: [...tavolo.mano], tavola: [...tavolo.tavola], prese: tavolo.prese, turno: tavolo.turno },
});
function applica(a){
  const via = (c) => { tavolo.mano = tavolo.mano.filter((x) => x !== c); };
  if (a.type === 'posa'){ via(a.card); tavolo.tavola.push(a.card); }
  if (a.type === 'prendi'){ via(a.card); tavolo.tavola = tavolo.tavola.filter((x) => x !== a.presa); tavolo.prese += 2; }
  if (a.type === 'coppia'){ for (const c of a.cards) via(c); tavolo.tavola.push(...a.cards); }
  if (!tavolo.mano.length){ tavolo.mano = [...DOPO]; tavolo.tavola = []; tavolo.giro++; }
}
const prova = { mosse: [], rifiuta: false, ritardo: 150, errori: 0 };
const conn = {
  send(m){
    prova.mosse.push(m.action);
    setTimeout(() => {
      if (prova.rifiuta){ prova.errori++; return onError(); }
      const ok = legali().some((a) => JSON.stringify(a) === JSON.stringify(m.action));
      if (!ok){ prova.errori++; return onError(); }
      applica(m.action); enqueue(vista());
    }, prova.ritardo);
  },
};

// ---------- l'interfaccia del gioco finto (contratto di gesti.js) ----------
const conGesti = {
  table(st){
    return `<div class="finto-tavolo" data-drop="${TAVOLO}" data-turno="${st.view.turno ? 1 : 0}" aria-label="Il tavolo">${
      st.view.tavola.map((c) => cardHTML(c, { tag: 'button', attrs: `type="button" data-drop="t:${c}"` })).join('')}</div>`;
  },
  hand(st, sel){
    return `<p class="finto-conta">${st.view.prese}</p><div class="mano finto-mano">${
      st.view.hand.map((c) => cardHTML(c, { tag: 'button', extra: sel.includes(c) ? 'scelta' : '', attrs: `type="button" data-play="${c}"` })).join('')}</div>`;
  },
  tap(st, card, sel){
    if (sel.includes(card)) return { sel: sel.filter((x) => x !== card) };
    if (sel.length) return { sel: [...sel, card] };
    const mosse = st.legal.filter((a) => a.card === card);
    const coppie = st.legal.filter((a) => a.cards?.includes(card));
    if (mosse.length === 1 && !coppie.length) return { action: mosse[0], sel: [] };
    return { sel: mosse.length ? [card] : [] };
  },
  keep(st, sel){ return st.legal.length ? sel.filter((c) => st.view.hand.includes(c)) : []; },
  bersagli(st, carte){
    if (carte.length === 1) return st.legal.filter((a) => a.card === carte[0]).map((a) => (a.type === 'posa' ? TAVOLO : `t:${a.presa}`));
    return st.legal.some((a) => a.type === 'coppia' && a.cards.length === carte.length && carte.every((c) => a.cards.includes(c))) ? [TAVOLO] : [];
  },
  lascia(st, carte, chiave){
    const a = carte.length === 1
      ? st.legal.find((x) => x.card === carte[0] && (chiave === TAVOLO ? x.type === 'posa' : x.type === 'prendi' && `t:${x.presa}` === chiave))
      : chiave === TAVOLO && st.legal.find((x) => x.type === 'coppia' && x.cards.length === carte.length && carte.every((c) => x.cards.includes(c)));
    return a ? { action: a, sel: [] } : null;
  },
};
// lo stesso gioco senza bersagli né lascia: deve restare giocabile con il solo tocco
const soloTocco = { table: conGesti.table, hand: conGesti.hand, tap: conGesti.tap, keep: conGesti.keep };
let UI = conGesti;

// ---------- la pagina, come main.js ----------
let shown = null, sel = [], queue = [], timer = null, rinviato = false;
const gesti = installaGesti({
  radice: app,
  ui: () => (shown ? UI : null),
  stato: () => shown,
  ultimo: () => (queue.length ? queue[queue.length - 1].state : shown),
  sel: () => sel,
  esegui,
  riprendi: () => { rinviato = false; if (queue.length && !timer) return step(); render(); },
});
function enqueue(st){ queue.push({ state: st, ms: 0 }); if (!timer) step(); }
function step(){
  timer = null;
  if (gesti.occupato()) return;
  const f = queue.shift(); if (!f) return;
  shown = f.state;
  sel = UI.keep(shown, sel);
  render();
  if (f.ms > 0 || queue.length) timer = setTimeout(step, f.ms);
}
function render(){
  if (gesti.occupato()){ rinviato = true; return; }
  disegna();
  gesti.dopoDisegno();
}
function disegna(){
  if (!shown) return;
  const html = `<div class="tel gioco-finto"><section class="tel-tavolo" aria-label="Il tavolo">${UI.table(shown, sel)}</section>
    <section class="tel-mano" aria-label="Le tue carte">${UI.hand(shown, sel)}</section></div>`;
  if (!app.firstChild){ app.innerHTML = html; play(app, null, { deal: true }); return; }
  const before = snapshot(app);
  morph(app, html);
  play(app, before);
}
function esegui(res){
  sel = res.sel;
  if (res.action){ conn.send({ t: 'mossa', action: res.action }); navigator.vibrate?.(15); }
  render();
}
function onError(){ prova.ultimoErrore = Date.now(); gesti.errore(); render(); }
document.addEventListener('click', (e) => {
  if (shown && gesti.tocco(e)) return;
  const pl = e.target.closest('[data-play]');
  if (pl && shown && app.contains(pl)){
    const res = UI.tap(shown, pl.dataset.play, sel);
    gesti.toccata(pl.dataset.play, res);
    return esegui(res);
  }
});

// ---------- comandi della prova ----------
Object.assign(prova, {
  turno(si){ tavolo.turno = !!si; enqueue(vista()); },
  soloTocco(si){ UI = si ? soloTocco : conGesti; render(); },
  sel: () => [...sel],
  disegnato: () => shown && JSON.parse(JSON.stringify(shown.view)),
  inCoda: () => queue.length,
  tavolo: () => JSON.parse(JSON.stringify(tavolo)),
  // una scena vera (scena.js) messa apposta sopra una carta della mano: non deve fermare il dito
  scena(carta){
    const el = mostraScena({ livello: 3, titolo: 'Scopa!', sotto: '', carte: [], icona: '' }, app);
    const r = app.querySelector(`[data-play="${carta}"]`).getBoundingClientRect(), m = el.getBoundingClientRect();
    el.style.left = `${r.left + r.width / 2 - m.width / 2}px`; el.style.top = `${r.top + r.height / 2 - m.height / 2}px`;
  },
});
window.__prova = prova;
enqueue(vista());
