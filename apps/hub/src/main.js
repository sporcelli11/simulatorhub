// Tavolata · app del Gaming Hub. Una sola pagina con tre volti: menu (#/, #/giochi, #/gioco/ID…), telefono al tavolo
// (#/t/CODICE), TV come tavolo comune (#/tv/CODICE: la pagina che si trasmette). Le regole stanno sul tavolo
// autorevole: qui si disegna e si propone. Questo file tiene lo stato, i percorsi e gli eventi; le schermate sono in
// menu.js (fuori dal tavolo), salotto.js (attesa sul telefono), partita.js (telefono in partita), tv.js (la TV),
// cast.js (trasmissione). Le carte in cards.js, il movimento in motion.js.
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/atkinson-hyperlegible-next';
import './cards.css';
import { gameInfo } from '../../../games/catalog.js';
import briscolaUI from '../../../games/briscola/ui.js';
import tombolaUI from '../../../games/tombola/ui.js';
import scopaUI from '../../../games/scopa/ui.js';
import '../../../games/scopa/style.css';
import setteEMezzoUI from '../../../games/sette-e-mezzo/ui.js';
import '../../../games/sette-e-mezzo/style.css';
import mercanteUI from '../../../games/mercante-in-rete/ui.js';
import '../../../games/mercante-in-rete/style.css';
import scoponeUI from '../../../games/scopone/ui.js';
import '../../../games/scopone/style.css';
import rubamazzoUI from '../../../games/rubamazzo/ui.js';
import '../../../games/rubamazzo/style.css';
import tressetteUI from '../../../games/tressette/ui.js';
import '../../../games/tressette/style.css';
import cucuUI from '../../../games/cucu/ui.js';
import '../../../games/cucu/style.css';
import scala40UI from '../../../games/scala-40/ui.js';
import '../../../games/scala-40/style.css';
import burracoUI from '../../../games/burraco/ui.js';
import '../../../games/burraco/style.css';
import { installCardSymbols, esc, setDeck, setIndici } from './cards.js';
import { morph, snapshot, play } from './motion.js';
import { connectTable, createTableOnline, savedName } from './net.js';
import { initCast, castTo, castHelp, prepareCast, stopCast } from './cast.js';
import { festive, WORLDS, menuScreen } from './menu.js';
import { lobbyHTML } from './salotto.js';
import { phoneGameHTML } from './partita.js';
import { tvScreen } from './tv.js';

const UI = { briscola: briscolaUI, tombola: tombolaUI, scopa: scopaUI, 'sette-e-mezzo': setteEMezzoUI, 'mercante-in-rete': mercanteUI, scopone: scoponeUI, rubamazzo: rubamazzoUI, tressette: tressetteUI, cucu: cucuUI, 'scala-40': scala40UI, burraco: burracoUI };
const app = document.getElementById('app');
const CODE_RE = /^[A-HJ-NP-Z]{5}$/;
if (festive) document.documentElement.dataset.stagione = 'feste';
installCardSymbols();

let conn = null;            // collegamento al tavolo corrente
let shown = null;           // ultimo stato disegnato
let queue = [], timer = null;
let sel = null;             // carta scelta sul telefono
let link = 'ok', lastError = '', intent = null, screenKey = '', tvHint = false;

// ---------- percorso ----------
const route = () => {
  const h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[0] === 't' && CODE_RE.test(h[1] || '')) return { page: 'telefono', code: h[1] };
  if (h[0] === 'tv' && CODE_RE.test(h[1] || '')) return { page: 'tv', code: h[1] };
  if (h[0] === 'giochi') return { page: 'menu', view: 'giochi', world: WORLDS.some((w) => w.id === h[1]) ? h[1] : null };
  if (h[0] === 'gioco' && gameInfo(h[1])) return { page: 'menu', view: 'gioco', id: h[1] };
  if (['entra', 'mazzo', 'come'].includes(h[0])) return { page: 'menu', view: h[0] };
  return { page: 'menu', view: 'inizio' };
};
const go = (hash) => { location.hash = hash; };
/** Disegna una schermata. Stessa schermata: si cambia solo ciò che è cambiato (e, in partita, le carte scorrono). */
function paint(key, html, moving = false){
  if (key === screenKey && key.startsWith('fermo:')) return;
  if (key === screenKey){
    const before = moving ? snapshot(app) : null;
    morph(app, html);
    if (moving) play(app, before);
    return;
  }
  const fresh = !screenKey.startsWith(key.split(':')[0]);
  screenKey = key;
  app.innerHTML = html;
  if (moving && fresh) play(app, null, { deal: true });
}
function refresh(){ const r = route(); if (r.page === 'menu') renderMenu(r); else render(); }
initCast({ refresh, route });

// ---------- menu ----------
function renderMenu(r){ const { key, html } = menuScreen(r); paint(key, html); }
async function openTable(extra){
  try {
    const code = await createTableOnline();
    intent = extra || null;
    tvHint = !!extra?.tv;
    go(`#/t/${code}`);
  } catch (e){
    const box = app.querySelector('.errore');
    if (box){ box.textContent = e.message; box.hidden = false; }
  }
}

// ---------- tavolo: comune ----------
function enqueue(st){
  const ui = UI[st.table.game];
  const frames = ui && st.view && shown?.view && shown.table.game === st.table.game ? ui.frames(shown, st) : [{ state: st, ms: 0 }];
  queue.push(...frames);
  if (!timer) step();
}
function step(){
  timer = null;
  const f = queue.shift(); if (!f) return;
  shown = f.state;
  // la scelta sopravvive all'aggiornamento solo se ha ancora senso; i giochi che scelgono più carte decidono da sé (keep)
  const kept = UI[shown.table.game]?.keep;
  if (kept) sel = kept(shown, sel);
  else if (sel && typeof sel === 'string' && !shown.legal?.some((a) => a.card === sel)) sel = null;
  render();
  if (f.ms > 0 || queue.length) timer = setTimeout(step, f.ms);
}
function follow(st){
  // intenzione presa dal menu: il capotavola sceglie subito il gioco (e, da solo, chiama il computer e parte)
  if (intent && st.me?.capo && st.table.phase === 'salotto'){
    const it = intent; intent = null;
    conn.send({ t: 'gioco', game: it.game });
    if (it.solo){ conn.send({ t: 'bot', level: 'normale' }); conn.send({ t: 'via' }); }
  }
  enqueue(st);
}
function enter(r){
  conn?.close(); conn = null; shown = null; queue = []; clearTimeout(timer); timer = null; sel = null; link = 'ok'; lastError = '';
  document.getElementById('aiuto-tv')?.close?.();
  // che schermo è: la pagina della TV (letta da lontano) o un telefono/computer in mano. Il CSS lo userà (PL-B, B7).
  document.documentElement.dataset.schermo = r.page === 'tv' ? 'tv' : 'telefono';
  if (r.page === 'menu'){ document.body.dataset.pagina = 'home'; renderMenu(r); return; }
  screenKey = '';
  document.body.dataset.pagina = r.page;
  conn = connectTable({
    code: r.code, role: r.page === 'tv' ? 'tv' : 'p', name: r.page === 'tv' ? '' : savedName(),
    onState: follow,
    onError: (e) => { lastError = e.msg || 'Non si può fare adesso.'; render(); setTimeout(() => { lastError = ''; render(); }, 3500); },
    onLink: (s) => { link = s; render(); },
  });
  if (r.page === 'tv') navigator.wakeLock?.request?.('screen').catch(() => {});
  if (r.page === 'telefono') prepareCast(r.code);
  render();
}
const linkBar = () => (link === 'attesa' ? '<p class="avviso-rete" role="status">Collegamento perso: riprovo…</p>' : '');
const errBar = () => (lastError ? `<p class="avviso-errore" role="alert">${esc(lastError)}</p>` : '');
const gone = () => `<div class="centro"><h1>Tavolo non trovato</h1><p>Controlla il codice, oppure apri un tavolo nuovo.</p><a class="btn" href="#/giochi">Scegli un gioco</a></div>`;

function render(){
  const r = route();
  if (r.page === 'menu') return;
  if (link === 'assente') return paint('assente', gone());
  if (!shown) return paint('attesa', `<div class="centro"><p class="marchio">Tavolata</p><p>Mi collego al tavolo ${r.code}…</p></div>`);
  if (r.page === 'tv'){
    const { key, html, moving } = tvScreen(r, shown, UI[shown.table.game], { bars: linkBar() });
    return paint(key, html, moving);
  }
  return renderPhone(r, shown);
}

// ---------- telefono ----------
function renderPhone(r, st){
  const g = gameInfo(st.table.game), ui = UI[st.table.game];
  if (!st.me){
    if (st.table.phase !== 'salotto') return paint('fermo:iniziata', `<div class="centro"><h1>Partita in corso</h1><p>Al tavolo ${r.code} stanno giocando. Entrerai alla prossima partita: resta qui.</p><a class="btn chiaro" href="#/">Torna al menu</a></div>`);
    return paint('fermo:nome', `<form class="centro" data-form="nome">${errBar()}
      <p class="marchio">Tavolata</p><h1>Come ti chiami?</h1><p>Il nome compare sul tavolo ${r.code}, lo vedono gli altri giocatori.</p>
      <input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" aria-label="Il tuo nome" value="${esc(savedName())}" required>
      <button class="btn grande" type="submit">Siediti</button><p class="errore" role="alert" ${lastError ? '' : 'hidden'}>${esc(lastError)}</p></form>`);
  }
  if (st.table.phase === 'salotto' || !ui || !st.view) return paint('salotto', lobbyHTML(r, st, g, { bars: linkBar() + errBar(), invite: tvHint }));
  paint('gioco', phoneGameHTML(r, st, ui, sel, { bars: linkBar() + errBar() }), true);
}


// ---------- eventi ----------
document.addEventListener('click', (e) => {
  const play = e.target.closest('[data-play]');
  if (play && shown && app.contains(play)){
    const res = UI[shown.table.game].tap(shown, play.dataset.play, sel);
    sel = res.sel;
    if (res.action){ conn.send({ t: 'mossa', action: res.action }); navigator.vibrate?.(15); }
    return render();
  }
  const mz = e.target.closest('[data-mazzo]');
  if (mz){ setDeck(mz.dataset.mazzo); return refresh(); }
  const ix = e.target.closest('[data-indici]');
  if (ix){ setIndici(ix.dataset.indici); return refresh(); }
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const act = a.dataset.act, id = a.dataset.id, r = route();
  if (act === 'gioca-tv') return openTable({ game: id, tv: true });
  if (act === 'gioca-insieme') return openTable({ game: id });
  if (act === 'gioca-solo') return openTable({ game: id, solo: true });
  if (act === 'come-tv') return castHelp(r.code);
  if (act === 'cast') return castTo(r.code);
  if (act === 'ferma-tv') return stopCast();
  if (act === 'specchio'){ document.getElementById('aiuto-tv')?.close(); return go(`#/tv/${a.dataset.code}`); }
  if (act === 'pieno') return void document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  if (!conn) return;
  if (act === 'gioco') return conn.send({ t: 'gioco', game: id });
  if (act === 'bot') return conn.send({ t: 'bot', level: 'normale' });
  if (act === 'via-bot') return conn.send({ t: 'via-bot', id });
  if (['via', 'ancora', 'salotto'].includes(act)) return conn.send({ t: act });
  // act(stato, nome, scelta) → mossa, oppure { action?, sel } per i giochi che scelgono più carte (es. «Cala»)
  const res = shown && UI[shown.table.game]?.act?.(shown, act, sel);
  if (!res) return;
  const wrapped = typeof res === 'object' && ('sel' in res || 'action' in res) && !res.type;
  const action = wrapped ? res.action : res;
  if (wrapped) sel = res.sel ?? null;
  if (action){ conn.send({ t: 'mossa', action }); navigator.vibrate?.(15); }
  if (wrapped) render();
});
app.addEventListener('change', (e) => {
  const s = e.target.closest('[data-opt]');
  if (s && conn && shown) conn.send({ t: 'gioco', game: shown.table.game, options: { ...shown.table.options, [s.dataset.opt]: JSON.parse(s.value) } });
});
app.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.form === 'codice'){
    const code = f.elements.code.value.trim().toUpperCase();
    if (CODE_RE.test(code)) return go(`#/t/${code}`);
    const box = f.querySelector('.errore'); box.textContent = 'Il codice ha cinque lettere, come ABCDE.'; box.hidden = false;
  }
  if (f.dataset.form === 'nome'){
    const name = f.elements.name.value.trim();
    if (name){ screenKey = ''; conn.hello(name); }
  }
});
// nel menu le frecce (anche del telecomando) spostano la scelta, come nel menu di un videogioco
addEventListener('keydown', (e) => {
  if (route().page !== 'menu' || !/^Arrow(Up|Down|Left|Right)$/.test(e.key) || e.target.matches?.('input, select, textarea')) return;
  const items = [...app.querySelectorAll('[data-nav], .modo, .mazzo-scelta')].filter((el) => el.offsetParent);
  if (!items.length) return;
  const i = items.indexOf(document.activeElement), d = /Down|Right/.test(e.key) ? 1 : -1;
  items[(i < 0 ? (d > 0 ? 0 : items.length - 1) : (i + d + items.length) % items.length)].focus();
  e.preventDefault();
});
addEventListener('hashchange', () => enter(route()));
enter(route());
