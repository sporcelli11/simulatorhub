// Tavolata · app del Gaming Hub. Una sola pagina con tre volti: menu (#/, #/giochi, #/gioco/ID…), telefono al tavolo
// (#/t/CODICE), TV come tavolo comune (#/tv/CODICE: la pagina che si trasmette). Le regole stanno sul tavolo
// autorevole: qui si disegna e si propone.
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/atkinson-hyperlegible-next';
import './cards.css';
import qrcode from 'qrcode-generator';
import { CATALOG, gameInfo } from '../../../games/catalog.js';
import { GAMES } from '../../../games/index.js';
import { seatsAllowed } from '../../../packages/engine/src/match.js';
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
import { installCardSymbols, cardHTML, esc, setDeck, setIndici, deckPickerHTML } from './cards.js';
import { morph, snapshot, play } from './motion.js';
import { connectTable, createTableOnline, savedName } from './net.js';

const UI = { briscola: briscolaUI, tombola: tombolaUI, scopa: scopaUI, 'sette-e-mezzo': setteEMezzoUI, 'mercante-in-rete': mercanteUI, scopone: scoponeUI, rubamazzo: rubamazzoUI, tressette: tressetteUI, cucu: cucuUI, 'scala-40': scala40UI, burraco: burracoUI };
const app = document.getElementById('app');
const CODE_RE = /^[A-HJ-NP-Z]{5}$/;
const festive = (() => { const d = new Date(), m = d.getMonth() + 1, g = d.getDate(); return (m === 12) || (m === 1 && g <= 6); })();
if (festive) document.documentElement.dataset.stagione = 'feste';
installCardSymbols();

let conn = null;            // collegamento al tavolo corrente
let shown = null;           // ultimo stato disegnato
let queue = [], timer = null;
let sel = null;             // carta scelta sul telefono
let link = 'ok', lastError = '', intent = null, screenKey = '', tvHint = false;

// ---------- trasmissione ----------
// La TV diventa il tavolo, le carte restano sul telefono di chi trasmette. Dove il browser ha la Presentation API
// (Chrome su Android e sul computer) il telefono chiede a Chromecast / Google TV di aprire la pagina del tavolo
// (#/tv/CODICE): la TV mostra una pagina sua, il telefono continua a mostrare la mano. Dove non c'è (iPhone, Firefox)
// resta la duplicazione dello schermo: questo schermo diventa il tavolo e qui le carte non si vedono.
let cast = null, castCode = null, castState = '';
const castSupported = () => typeof window.PresentationRequest === 'function' && !!navigator.presentation;
const isReceiver = !!navigator.presentation?.receiver;
if (isReceiver) document.documentElement.dataset.ricevitore = '1';
const tvUrl = (code) => `${location.origin}${location.pathname}#/tv/${code}`;
const joinUrl = (code) => `${location.origin}${location.pathname}#/t/${code}`;
const memo = { get(k){ try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v){ try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* */ } } };
const seated = (code) => { try { return !!localStorage.getItem(`tavolata.seduto.${code}`); } catch { return false; } };

function attachCast(c, code){
  cast = c; castCode = code; castState = c.state;
  memo.set(`tavolata.tv.${code}`, c.id);
  const upd = () => { castState = c.state; if (c.state === 'terminated'){ memo.set(`tavolata.tv.${code}`, null); if (cast === c){ cast = null; castCode = null; } } refresh(); };
  c.addEventListener?.('connect', upd); c.addEventListener?.('close', upd); c.addEventListener?.('terminate', upd);
  refresh();
}
const onAir = (code) => !!cast && castCode === code && castState !== 'terminated' && castState !== 'closed';
function castTo(code){
  if (!castSupported()) return castHelp(code);
  let req;
  try { req = new PresentationRequest([tvUrl(code)]); } catch { return castHelp(code); }
  req.start().then((c) => attachCast(c, code)).catch((e) => {
    if (e?.name === 'NotFoundError') return castHelp(code, 'nessuna');
    if (e?.name !== 'AbortError' && e?.name !== 'NotAllowedError') castHelp(code);
  });
}
function prepareCast(code){
  if (!castSupported()) return;
  try {
    // il menu «Trasmetti» del browser (Chrome sul computer) manda il tavolo invece della scheda intera
    const req = new PresentationRequest([tvUrl(code)]);
    navigator.presentation.defaultRequest = req;
    req.onconnectionavailable = (e) => attachCast(e.connection, code);
    const id = memo.get(`tavolata.tv.${code}`);
    if (id && !onAir(code)) new PresentationRequest([tvUrl(code)]).reconnect(id).then((c) => attachCast(c, code)).catch(() => memo.set(`tavolata.tv.${code}`, null));
  } catch { /* browser senza trasmissione */ }
}
function stopCast(){ try { cast?.terminate(); } catch { /* */ } cast = null; castCode = null; refresh(); }

/** Aiuto alla trasmissione: Chromecast dove si può, altrimenti duplicazione dello schermo. */
function castHelp(code, why = ''){
  let d = document.getElementById('aiuto-tv');
  if (!d){ d = document.createElement('dialog'); d.id = 'aiuto-tv'; d.className = 'scheda'; document.body.append(d); }
  const here = route();
  d.innerHTML = `<form method="dialog"><button class="chiudi" aria-label="Chiudi">Chiudi</button></form>
    <h2>Trasmetti il tavolo sulla TV</h2>
    ${why === 'nessuna' ? '<p class="avviso">Non trovo TV o Chromecast: devono essere accesi e sulla stessa rete Wi‑Fi di questo dispositivo.</p>' : ''}
    <div class="passo-tv"><h3>${ICON.tv} Chromecast o Google TV</h3>
      <p>Con <b>Chrome</b> su Android o sul computer tocca <b>«Trasmetti sulla TV»</b> e scegli la TV: la TV diventa il tavolo e <b>le tue carte restano su questo telefono</b>.</p>
      ${castSupported() ? '' : '<p class="nota">Questo browser non sa trasmettere una pagina: apri il tavolo con Chrome.</p>'}</div>
    <div class="passo-tv"><h3>${ICON.specchio} AirPlay o «Duplica schermo»</h3>
      <p>Su iPhone, iPad e Mac il browser può solo duplicare lo schermo intero. Allora <b>questo schermo diventa il tavolo</b> e qui le carte non si vedono: si gioca dagli altri telefoni.</p>
      ${code && here.page !== 'tv' ? `<button class="btn chiaro" type="button" data-act="specchio" data-code="${code}">Usa questo schermo come tavolo</button>` : ''}
      <p class="nota">Centro di Controllo › Duplica schermo (iPhone) · Impostazioni rapide › Trasmetti (Android).</p></div>
    <p class="nota">In arrivo l'app Tavolata: trasmetterà il tavolo tenendo le carte sul telefono anche su iPhone.</p>`;
  if (!d.open) d.showModal();
}

const ICON = {
  tv: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="4" width="19" height="13.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 21h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6 14.6a2.6 2.6 0 0 1 2.6 2.6M6 11.4a5.8 5.8 0 0 1 5.8 5.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  specchio: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="17" rx="2.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21.5h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  indietro: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4.5 7.5 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  stella: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.9 6.4 7 .7-5.3 4.7 1.6 6.9L12 17.3l-6.2 3.6 1.6-6.9L2.1 9.3l7-.7z" fill="currentColor"/></svg>',
  carte: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="11" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2" transform="rotate(-10 8.5 13)"/><rect x="10" y="3" width="11" height="16" rx="2" fill="currentColor"/></svg>',
};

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

// ---------- menu (come in un gioco: inizia, scegli il mondo, scegli il gioco, scegli come giocare) ----------
const WORLDS = [
  { id: 'natale', name: 'Giochi di Natale', icon: 'stella', note: 'Le serate delle feste: tombola, sette e mezzo, cucù, mercante in rete.', has: (g) => g.cats[0] === 'feste' },
  { id: 'classici', name: 'Classici', icon: 'carte', note: 'I giochi di carte di sempre, da giocare tutto l’anno.', has: (g) => g.cats[0] !== 'feste' },
];
const worldOf = (g) => (WORLDS.find((w) => w.has(g)) || WORLDS[1]).id;
const lastWorld = () => memo.get('tavolata.mondo') || (festive ? 'natale' : 'classici');
const head = (title, back = '#/') => `<header class="schermo-testa"><a class="indietro" href="${back}" aria-label="Indietro" data-nav>${ICON.indietro}</a><h1>${title}</h1></header>`;

function tile(g){
  return `<a class="gioco" href="#/gioco/${g.id}" data-game="${g.id}" data-nav>
    <svg class="gioco-seme" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${g.seme}"/></svg>
    <span class="gioco-nome">${g.name}</span>
    <span class="gioco-dati">${g.players} · ${g.minutes} min</span>
  </a>`;
}
function menuInizio(){
  return `<div class="schermo inizio">
    <div class="inizio-carte" aria-hidden="true">${['D1', 'C10', 'S3', 'B9'].map((c) => cardHTML(c)).join('')}</div>
    <p class="logo">Tavolata</p>
    <p class="inizio-motto">Il telefono è la tua mano.<br>La TV è il tavolo.</p>
    <nav class="menu" aria-label="Menu principale">
      <a class="menu-voce primaria" href="#/giochi" data-nav>Inizia a giocare</a>
      <a class="menu-voce" href="#/entra" data-nav>Entra con un codice</a>
      <div class="menu-riga"><a class="menu-voce piccola" href="#/mazzo" data-nav>Il tuo mazzo</a><a class="menu-voce piccola" href="#/come" data-nav>Come funziona</a></div>
    </nav>
    <p class="inizio-piede">Nessun denaro, nessun premio: si gioca per il gusto di giocare.</p>
  </div>`;
}
function menuGiochi(world){
  const w = WORLDS.find((x) => x.id === (world || lastWorld())) || WORLDS[0];
  memo.set('tavolata.mondo', w.id);
  const list = CATALOG.filter(w.has);
  const ready = list.filter((g) => g.stato === 'gioca'), soon = list.filter((g) => g.stato !== 'gioca');
  return `<div class="schermo giochi">${head('Scegli il gioco')}
    <nav class="mondi" aria-label="Raccolte di giochi">${WORLDS.map((x) => `<a class="mondo ${x.id === w.id ? 'attivo' : ''}" href="#/giochi/${x.id}" ${x.id === w.id ? 'aria-current="page"' : ''} data-nav>${ICON[x.icon]}<span>${x.name}</span></a>`).join('')}</nav>
    <p class="mondo-nota">${w.note}</p>
    <div class="griglia-giochi">${ready.map(tile).join('')}</div>
    ${soon.length ? `<h2 class="presto-titolo">In arrivo</h2><ul class="presto">${soon.map((g) => `<li>${g.name}</li>`).join('')}</ul>` : ''}
  </div>`;
}
function menuGioco(id){
  const g = gameInfo(id), ready = g.stato === 'gioca';
  return `<div class="schermo scheda-gioco">${head(g.name, `#/giochi/${worldOf(g)}`)}
    <div class="scheda-intro"><svg class="gioco-seme" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${g.seme}"/></svg>
      <div><p class="scheda-blurb">${g.blurb}</p><p class="scheda-dati"><span>${g.players} giocatori</span><span>circa ${g.minutes} minuti</span></p></div></div>
    ${ready ? `<h2 class="modi-titolo">Come giocate?</h2><div class="modi">
      <button class="modo primario" type="button" data-act="gioca-tv" data-id="${g.id}">${ICON.tv}<b>Con la TV</b><span>Trasmetti il tavolo sulla TV. Le carte restano sui telefoni.</span></button>
      <button class="modo" type="button" data-act="gioca-insieme" data-id="${g.id}">${ICON.specchio}<b>Solo telefoni</b><span>Senza TV: ognuno vede il tavolo e le sue carte.</span></button>
      ${g.computer ? `<button class="modo" type="button" data-act="gioca-solo" data-id="${g.id}">${ICON.carte}<b>Contro il computer</b><span>Da soli, si comincia subito.</span></button>` : ''}
    </div>` : '<p class="nota">In arrivo: le regole sono già studiate, stiamo costruendo il tavolo.</p>'}
    <p class="errore" role="alert" hidden></p>
  </div>`;
}
function menuEntra(){
  return `<div class="schermo entra">${head('Entra al tavolo')}
    <form class="entra-modulo" data-form="codice">
      <p>Scrivi il codice di cinque lettere che vedi sulla TV, oppure inquadra il QR con la fotocamera.</p>
      <input name="code" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="5" placeholder="ABCDE" aria-label="Codice del tavolo" required>
      <button class="btn grande" type="submit">Entra</button>
      <p class="errore" role="alert" hidden></p>
    </form>
  </div>`;
}
function menuMazzo(){
  return `<div class="schermo mazzo">${head('Il tuo mazzo')}
    <p class="mondo-nota">Ognuno vede le carte come preferisce, sul proprio schermo. Si cambia quando si vuole, anche durante la partita.</p>
    ${deckPickerHTML()}
  </div>`;
}
function menuCome(){
  return `<div class="schermo come">${head('Come funziona')}
    <ol class="passi">
      <li><b>Scegli il gioco</b><span>Da «Inizia a giocare»: Giochi di Natale o Classici.</span></li>
      <li><b>Trasmetti sulla TV</b><span>Con Chromecast o Google TV la TV diventa il tavolo e le tue carte restano sul telefono. Su iPhone: duplica lo schermo di un altro dispositivo.</span></li>
      <li><b>Gli altri entrano</b><span>Inquadrano il QR sulla TV o scrivono il codice. Niente da installare, nessun account.</span></li>
      <li><b>Si gioca</b><span>Ognuno tocca le sue carte sul telefono. Le carte degli altri non si vedono mai.</span></li>
    </ol>
    <a class="btn grande" href="#/giochi" data-nav>Inizia a giocare</a>
  </div>`;
}
function renderMenu(r){
  const html = r.view === 'giochi' ? menuGiochi(r.world) : r.view === 'gioco' ? menuGioco(r.id) : r.view === 'entra' ? menuEntra()
    : r.view === 'mazzo' ? menuMazzo() : r.view === 'come' ? menuCome() : menuInizio();
  paint(r.view === 'entra' ? 'fermo:entra' : `menu:${r.view}:${r.world || r.id || ''}`, html);
}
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
const memberList = (st) => st.table.members.map((m) => `<li class="${m.on ? '' : 'via'}" data-k="m${m.id}"><span class="pallino" aria-hidden="true">${esc(m.name[0] || '?').toUpperCase()}</span><span>${esc(m.name)}${m.id === st.me?.id ? ' (tu)' : ''}</span>
  <small>${m.capo ? 'capotavola' : m.bot ? 'computer' : m.on ? '' : 'non collegato'}</small>${m.bot && st.me?.capo ? `<button class="link" type="button" data-act="via-bot" data-id="${m.id}">Togli</button>` : ''}</li>`).join('');

function render(){
  const r = route();
  if (r.page === 'menu') return;
  if (link === 'assente') return paint('assente', gone());
  if (!shown) return paint('attesa', `<div class="centro"><p class="marchio">Tavolata</p><p>Mi collego al tavolo ${r.code}…</p></div>`);
  if (r.page === 'tv') return renderTV(r, shown);
  return renderPhone(r, shown);
}

// ---------- TV (la pagina che si trasmette) ----------
function qrSvg(text){
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
function renderTV(r, st){
  const g = gameInfo(st.table.game), ui = UI[st.table.game];
  const mine = !isReceiver && seated(r.code) ? `<a class="tv-mie" href="#/t/${r.code}">${ICON.indietro}Le mie carte</a>` : '';
  if (st.table.phase === 'salotto' || !ui || !st.view){
    return paint('tv-salotto', `<div class="tv tv-salotto">${linkBar()}
      <div class="tv-invito">
        <p class="marchio">Tavolata</p>
        <h1>Siediti al tavolo</h1>
        <p class="tv-passi">Inquadra il QR con il telefono, oppure apri <b>${location.host}</b> e scrivi</p>
        <p class="tv-codice" aria-label="Codice del tavolo ${r.code.split('').join(' ')}">${r.code}</p>
      </div>
      <div class="tv-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(joinUrl(r.code))}</div>
      <div class="tv-seduti"><h2>${st.table.members.length ? 'Al tavolo' : 'Ancora nessuno'}</h2><ul class="membri">${memberList({ ...st, me: null })}</ul>
        <p class="tv-gioco">${g ? `Si gioca a <b>${g.name}</b>. Il capotavola dà il via dal telefono.` : 'Il primo che entra è il capotavola e sceglie il gioco.'}</p></div>
      ${isReceiver ? '' : `<div class="tv-trasmetti"><p>${ICON.specchio}<span><b>Questo schermo è il tavolo.</b> Duplicalo sulla TV: qui non si vedono le carte di nessuno.</span></p>
        <button class="btn chiaro" type="button" data-act="come-tv">Come si fa</button>
        ${document.documentElement.requestFullscreen ? '<button class="btn chiaro" type="button" data-act="pieno">Schermo intero</button>' : ''}${mine}</div>`}
    </div>`);
  }
  const over = st.table.phase === 'fine';
  paint('tv-gioco', `<div class="tv tv-gioco gioco-${st.table.game}">${linkBar()}
    <header class="tv-barra"><span class="marchio">Tavolata</span><span>${g.name}</span><span class="tv-codicino">Tavolo ${r.code}</span></header>
    <main class="tv-tavolo">${ui.table(st)}</main>
    ${over ? `<div class="tv-fine"><div class="fine">${ui.result(st)}<p>Il capotavola può ridare le carte dal telefono.</p></div></div>` : ''}
    ${mine}
  </div>`, true);
}

// ---------- telefono ----------
function tvButton(code, big){
  if (onAir(code)) return `<div class="in-onda" role="status"><span class="spia" aria-hidden="true"></span><span>In onda sulla TV: il tavolo è lì, le tue carte qui.</span><button class="link" type="button" data-act="ferma-tv">Ferma</button></div>`;
  return big ? `<button class="btn grande btn-tv ${tvHint ? 'invito' : ''}" type="button" data-act="cast">${ICON.tv}<span>Trasmetti sulla TV</span></button><p class="nota tv-nota">La TV diventa il tavolo. Le tue carte restano su questo telefono.</p>`
    : `<button class="link link-tv" type="button" data-act="cast">${ICON.tv}Trasmetti sulla TV</button>`;
}
function renderPhone(r, st){
  const g = gameInfo(st.table.game), ui = UI[st.table.game];
  if (!st.me){
    if (st.table.phase !== 'salotto') return paint('fermo:iniziata', `<div class="centro"><h1>Partita in corso</h1><p>Al tavolo ${r.code} stanno giocando. Entrerai alla prossima partita: resta qui.</p><a class="btn chiaro" href="#/">Torna al menu</a></div>`);
    return paint('fermo:nome', `<form class="centro" data-form="nome">${errBar()}
      <p class="marchio">Tavolata</p><h1>Come ti chiami?</h1><p>Il nome compare sul tavolo ${r.code}, lo vedono gli altri giocatori.</p>
      <input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" aria-label="Il tuo nome" value="${esc(savedName())}" required>
      <button class="btn grande" type="submit">Siediti</button><p class="errore" role="alert" ${lastError ? '' : 'hidden'}>${esc(lastError)}</p></form>`);
  }
  if (st.table.phase === 'salotto' || !ui || !st.view) return paint('salotto', lobby(r, st, g));
  const over = st.table.phase === 'fine';
  const air = onAir(r.code);
  paint('gioco', `<div class="tel gioco-${st.table.game} ${air ? 'con-tv' : ''}">${linkBar()}${errBar()}
    <header class="tel-barra"><span>${g.name}</span>
      <button class="tel-tv ${air ? 'acceso' : ''}" type="button" data-act="${air ? 'ferma-tv' : 'cast'}" aria-label="${air ? 'In onda sulla TV: tocca per fermare' : 'Trasmetti sulla TV'}">${ICON.tv}<span>${air ? 'In onda' : 'TV'}</span></button>
      <span>Tavolo ${r.code}</span></header>
    <section class="tel-tavolo" aria-label="Il tavolo">${ui.table(st, sel)}</section>
    ${over ? `<section class="tel-fine fine">${ui.result(st)}
        ${st.me.capo ? '<button class="btn" type="button" data-act="ancora">Un’altra partita</button><button class="btn chiaro" type="button" data-act="salotto">Cambia gioco</button>' : '<p>Il capotavola decide se giocare ancora.</p>'}</section>`
      : `<section class="tel-mano" aria-label="Le tue carte">${ui.hand(st, sel)}</section>`}
  </div>`, true);
}
function lobby(r, st, g){
  const capo = st.me.capo;
  const rules = g ? GAMES[g.id].rules : null;
  const n = st.table.members.length;
  const ok = rules && seatsAllowed(rules, n);
  const playable = CATALOG.filter((x) => x.stato === 'gioca');
  const pick = capo ? `<div class="scelta-gioco" role="group" aria-label="Scegli il gioco">${playable.map((x) => `<button type="button" class="pillola ${x.id === g?.id ? 'attiva' : ''}" data-act="gioco" data-id="${x.id}" aria-pressed="${x.id === g?.id}">${x.name}</button>`).join('')}</div>` : '';
  const opts = rules && capo ? Object.entries(rules.options || {}).map(([k, o]) => `<label class="variante"><span>${o.label}</span><select data-opt="${k}">${o.values.map((v) => `<option value='${JSON.stringify(v)}' ${JSON.stringify(v) === JSON.stringify(st.table.options[k]) ? 'selected' : ''}>${esc(o.names?.[v] ?? optName(v))}</option>`).join('')}</select></label>`).join('') : '';
  const need = rules ? (rules.players.allowed ? rules.players.allowed.join(', ').replace(/, (\d+)$/, ' o $1') : `da ${rules.players.min} a ${rules.players.max}`) : '';
  return `<div class="salotto">${linkBar()}${errBar()}
    <header class="salotto-testa"><a class="indietro" href="#/giochi" aria-label="Lascia il tavolo e torna ai giochi">${ICON.indietro}</a><p class="salotto-codice">Tavolo <b>${r.code}</b></p></header>
    <h1>${g ? g.name : capo ? 'Scegli il gioco' : 'Tra poco si gioca'}</h1>
    ${tvButton(r.code, capo)}
    ${capo ? `<details class="varianti cambia"><summary>Cambia gioco</summary>${pick}</details>` : `<p>${g ? `Il capotavola ha scelto ${g.name}.` : 'Il capotavola sta scegliendo il gioco.'}</p>`}
    ${opts ? `<details class="varianti"><summary>Varianti delle regole</summary>${opts}</details>` : ''}
    <h2>Al tavolo (${n})</h2><ul class="membri">${memberList(st)}</ul>
    <details class="varianti invita"><summary>Fai entrare gli altri</summary><div class="invita-corpo"><div class="invita-qr">${qrSvg(joinUrl(r.code))}</div>
      <p>Inquadrano il QR, oppure aprono <b>${location.host}</b> e scrivono <b>${r.code}</b>.</p></div></details>
    ${capo && g && GAMES[g.id].bot ? '<button class="btn chiaro" type="button" data-act="bot">Aggiungi il computer</button>' : ''}
    ${capo ? `<button class="btn grande" type="button" data-act="via" ${ok ? '' : 'disabled'}>Dai il via</button>${g && !ok ? `<p class="nota">A ${g.name} si gioca in ${need}: ora siete ${n}.</p>` : ''}` : ''}
    <details class="varianti mazzi-box"><summary>Il tuo mazzo di carte</summary>${deckPickerHTML()}</details>
  </div>`;
}
const optName = (v) => (v === true ? 'Sì' : v === false ? 'No' : ({ D: 'Due di denari', C: 'Due di coppe', S: 'Due di spade', B: 'Due di bastoni' }[v] || String(v)));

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
