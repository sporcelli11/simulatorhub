// Tavolata · app del Gaming Hub. Una sola pagina con tre volti: catalogo (#/), telefono al tavolo (#/t/CODICE),
// TV come tavolo comune (#/tv/CODICE). Le regole stanno sul tavolo autorevole: qui si disegna e si propone.
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/atkinson-hyperlegible-next';
import qrcode from 'qrcode-generator';
import { CATALOG, CATEGORIES, gameInfo } from '../../../games/catalog.js';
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
import { installCardSymbols, cardHTML, esc, setDeck, deckPickerHTML } from './cards.js';
import { connectTable, createTableOnline, savedName } from './net.js';

const UI = { briscola: briscolaUI, tombola: tombolaUI, scopa: scopaUI, 'sette-e-mezzo': setteEMezzoUI, 'mercante-in-rete': mercanteUI };
const app = document.getElementById('app');
const CODE_RE = /^[A-HJ-NP-Z]{5}$/;
const festive = (() => { const d = new Date(), m = d.getMonth() + 1, g = d.getDate(); return (m === 12) || (m === 1 && g <= 6); })();
if (festive) document.documentElement.dataset.stagione = 'feste';
installCardSymbols();

let conn = null;            // collegamento al tavolo corrente
let shown = null;           // ultimo stato disegnato
let queue = [], timer = null;
let sel = null;             // carta scelta sul telefono
let link = 'ok', lastError = '', intent = null, screenKey = '';

const route = () => {
  const h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[0] === 't' && CODE_RE.test(h[1] || '')) return { page: 'telefono', code: h[1] };
  if (h[0] === 'tv' && CODE_RE.test(h[1] || '')) return { page: 'tv', code: h[1] };
  return { page: 'home' };
};
const go = (hash) => { location.hash = hash; };
const paint = (key, html) => { if (key === screenKey && key.startsWith('fermo:')) return; screenKey = key; app.innerHTML = html; };

// ---------- catalogo ----------
function tile(g){
  const ready = g.stato === 'gioca';
  return `<button class="gioco-carta ${ready ? '' : 'presto'}" type="button" data-game="${g.id}">
    <svg class="gioco-seme" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${g.seme}"/></svg>
    <span class="gioco-nome">${g.name}</span>
    <span class="gioco-dati">${g.players} giocatori, ${g.minutes} minuti</span>
    ${ready ? '' : '<span class="gioco-presto">in arrivo</span>'}
  </button>`;
}
function home(){
  const order = festive ? CATEGORIES : [...CATEGORIES.filter((c) => c.id !== 'feste'), ...CATEGORIES.filter((c) => c.id === 'feste')];
  const ready = CATALOG.filter((g) => g.stato === 'gioca');
  const rows = order.map((c) => {
    const list = CATALOG.filter((g) => g.cats[0] === c.id || (c.id === 'feste' && g.cats.includes('feste')));
    return list.length ? `<section class="scaffale" aria-labelledby="cat-${c.id}"><h2 id="cat-${c.id}">${c.name}</h2><div class="scaffale-giochi">${list.map(tile).join('')}</div></section>` : '';
  }).join('');
  paint('home', `<div class="home">
    <header class="testata">
      <p class="marchio">Tavolata</p>
      <h1>Il telefono è la tua mano.<br>La TV è il tavolo.</h1>
      <p class="sotto">Carte, tombola e giochi di sempre, senza mazzi né tabelloni. Ognuno gioca dal suo telefono, senza installare niente.</p>
      <div class="ventaglio" aria-hidden="true">${['D1', 'C10', 'S3', 'B9'].map((c) => cardHTML(c)).join('')}</div>
    </header>
    <section class="ingressi" aria-label="Comincia">
      <form class="ingresso" data-form="codice">
        <h2>Hai un codice?</h2>
        <p>Scrivilo qui per sederti al tavolo.</p>
        <div class="riga"><input name="code" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="5" placeholder="ABCDE" aria-label="Codice del tavolo" required>
        <button class="btn" type="submit">Entra</button></div>
        <button class="link" type="button" data-act="tv-codice">Trasmetti questo tavolo sulla TV</button>
        <p class="errore" role="alert" hidden></p>
      </form>
      <div class="ingresso">
        <h2>Apri un tavolo</h2>
        <p>Apri il tavolo da un telefono, un tablet o un computer e trasmettilo sulla TV. In trasmissione si vede solo il tavolo: le carte in mano restano sui telefoni di chi gioca.</p>
        <button class="btn" type="button" data-act="apri-tv">Apri il tavolo da trasmettere</button>
        <button class="btn chiaro" type="button" data-act="apri-telefono">Gioca senza TV</button>
      </div>
    </section>
    <section class="scaffale" aria-labelledby="cat-ora"><h2 id="cat-ora">Si gioca adesso</h2><div class="scaffale-giochi">${ready.map(tile).join('')}</div></section>
    <section class="scaffale" aria-labelledby="cat-mazzo"><h2 id="cat-mazzo">Il tuo mazzo</h2><p class="sotto">Ognuno vede le carte come preferisce, sul proprio schermo. Si può cambiare quando si vuole.</p>${deckPickerHTML()}</section>
    ${rows}
    <footer class="piede"><p>Tavolata è in costruzione: ogni settimana arrivano giochi nuovi. Nessun denaro, nessun premio: si gioca per il gusto di giocare.</p>
    <p><a href="/screen/">Archivio: i vecchi giochi di movimento</a></p></footer>
    <dialog class="scheda" id="scheda"></dialog>
  </div>`);
}
function openCard(id){
  const g = gameInfo(id); if (!g) return;
  const d = document.getElementById('scheda');
  const ready = g.stato === 'gioca';
  d.innerHTML = `<form method="dialog"><button class="chiudi" aria-label="Chiudi">Chiudi</button></form>
    <svg class="gioco-seme" viewBox="0 0 48 48" aria-hidden="true"><use href="#seme-${g.seme}"/></svg>
    <h2>${g.name}</h2><p>${g.blurb}</p>
    <dl class="dati"><div><dt>Giocatori</dt><dd>${g.players}</dd></div><div><dt>Durata</dt><dd>circa ${g.minutes} minuti</dd></div><div><dt>Regole</dt><dd>tradizionali, con varianti a scelta</dd></div></dl>
    ${ready ? `<div class="azioni"><button class="btn" type="button" data-act="gioca-insieme" data-id="${g.id}">Gioca con gli altri</button>
      ${g.computer ? `<button class="btn chiaro" type="button" data-act="gioca-solo" data-id="${g.id}">Gioca contro il computer</button>` : ''}</div>`
    : '<p class="nota">In arrivo. Le regole sono già studiate: stiamo costruendo il tavolo.</p>'}
    <p class="errore" role="alert" hidden></p>`;
  d.showModal();
}
async function openTable(kind, extra){
  try {
    const code = await createTableOnline();
    intent = extra || null;
    go(`#/${kind}/${code}`);
  } catch (e){
    const box = document.querySelector('dialog[open] .errore') || document.querySelector('.ingresso .errore');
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
  if (sel && !shown.legal?.some((a) => a.card === sel)) sel = null;
  render();
  if (f.ms > 0 || queue.length) timer = setTimeout(step, f.ms);
}
function follow(st){
  // intenzione presa dal catalogo: il capotavola sceglie subito il gioco (e, da solo, chiama il computer e parte)
  if (intent && st.me?.capo && st.table.phase === 'salotto'){
    const it = intent; intent = null;
    conn.send({ t: 'gioco', game: it.game });
    if (it.solo){ conn.send({ t: 'bot', level: 'normale' }); conn.send({ t: 'via' }); }
  }
  enqueue(st);
}
function enter(r){
  conn?.close(); conn = null; shown = null; queue = []; clearTimeout(timer); timer = null; sel = null; link = 'ok'; lastError = ''; screenKey = '';
  if (r.page === 'home'){ document.body.dataset.pagina = 'home'; home(); return; }
  document.body.dataset.pagina = r.page;
  conn = connectTable({
    code: r.code, role: r.page === 'tv' ? 'tv' : 'p', name: r.page === 'tv' ? '' : savedName(),
    onState: follow,
    onError: (e) => { lastError = e.msg || 'Non si può fare adesso.'; render(); setTimeout(() => { lastError = ''; render(); }, 3500); },
    onLink: (s) => { link = s; render(); },
  });
  if (r.page === 'tv') navigator.wakeLock?.request?.('screen').catch(() => {});
  render();
}
const linkBar = () => (link === 'attesa' ? '<p class="avviso-rete" role="status">Collegamento perso: riprovo…</p>' : '');
const errBar = () => (lastError ? `<p class="avviso-errore" role="alert">${esc(lastError)}</p>` : '');
const gone = () => `<div class="centro"><h1>Tavolo non trovato</h1><p>Controlla il codice, oppure apri un tavolo nuovo.</p><a class="btn" href="#/">Torna ai giochi</a></div>`;
const memberList = (st) => st.table.members.map((m) => `<li class="${m.on ? '' : 'via'}"><span class="pallino" aria-hidden="true">${esc(m.name[0] || '?').toUpperCase()}</span><span>${esc(m.name)}${m.id === st.me?.id ? ' (tu)' : ''}</span>
  <small>${m.capo ? 'capotavola' : m.bot ? 'computer' : m.on ? '' : 'non collegato'}</small>${m.bot && st.me?.capo ? `<button class="link" type="button" data-act="via-bot" data-id="${m.id}">Togli</button>` : ''}</li>`).join('');

function render(){
  const r = route();
  if (r.page === 'home') return;
  if (link === 'assente') return paint('assente', gone());
  if (!shown) return paint('attesa', `<div class="centro"><p class="marchio">Tavolata</p><p>Mi collego al tavolo ${r.code}…</p></div>`);
  if (r.page === 'tv') return renderTV(r, shown);
  return renderPhone(r, shown);
}

// ---------- TV ----------
function qrSvg(text){
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
function renderTV(r, st){
  const g = gameInfo(st.table.game), ui = UI[st.table.game];
  const url = `${location.origin}/#/t/${r.code}`;
  if (st.table.phase === 'salotto' || !ui || !st.view){
    return paint('tv-salotto', `<div class="tv tv-salotto">${linkBar()}
      <div class="tv-invito">
        <p class="marchio">Tavolata</p>
        <h1>Siediti al tavolo</h1>
        <p class="tv-passi">Inquadra il codice con il telefono, oppure apri <b>${location.host}</b> e scrivi</p>
        <p class="tv-codice" aria-label="Codice del tavolo ${r.code.split('').join(' ')}">${r.code}</p>
      </div>
      <div class="tv-qr" role="img" aria-label="Codice QR per entrare al tavolo">${qrSvg(url)}</div>
      <div class="tv-seduti"><h2>${st.table.members.length ? 'Al tavolo' : 'Ancora nessuno'}</h2><ul class="membri">${memberList({ ...st, me: null })}</ul>
        <p class="tv-gioco">${g ? `Si gioca a <b>${g.name}</b>. Il capotavola dà il via dal telefono.` : 'Il primo che entra è il capotavola e sceglie il gioco.'}</p></div>
      <div class="tv-trasmetti"><p><b>Trasmissione.</b> Questo schermo mostra solo il tavolo, mai le carte in mano: mandalo sulla TV.</p>
        <button class="btn chiaro" type="button" data-act="come-tv">Come si manda sulla TV</button>
        ${window.PresentationRequest ? '<button class="btn chiaro" type="button" data-act="cast">Trasmetti</button>' : ''}
        ${document.documentElement.requestFullscreen ? '<button class="btn chiaro" type="button" data-act="pieno">Schermo intero</button>' : ''}</div>
    </div>`);
  }
  const over = st.table.phase === 'fine';
  paint('tv-gioco', `<div class="tv tv-gioco gioco-${st.table.game}">${linkBar()}
    <header class="tv-barra"><span class="marchio">Tavolata</span><span>${g.name}</span><span class="tv-codicino">Tavolo ${r.code}</span></header>
    <main class="tv-tavolo">${ui.table(st)}</main>
    ${over ? `<div class="tv-fine"><div class="fine">${ui.result(st)}<p>Il capotavola può ridare le carte dal telefono.</p></div></div>` : ''}
  </div>`);
}

/** Come si manda il tavolo sulla TV: duplicazione dello schermo o trasmissione, secondo il dispositivo. */
function castHelp(){
  let d = document.getElementById('aiuto-tv');
  if (!d){ d = document.createElement('dialog'); d.id = 'aiuto-tv'; d.className = 'scheda'; document.body.append(d); }
  d.innerHTML = `<form method="dialog"><button class="chiudi" aria-label="Chiudi">Chiudi</button></form>
    <h2>Manda il tavolo sulla TV</h2>
    <p>Trasmetti <b>questo</b> schermo: mostra solo il tavolo. Chi gioca tiene le carte sul proprio telefono.</p>
    <dl class="dati passi-tv">
      <div><dt>iPhone, iPad, Mac</dt><dd>Centro di Controllo, «Duplica schermo», poi scegli la Apple TV o la TV con AirPlay.</dd></div>
      <div><dt>Android</dt><dd>Impostazioni rapide, «Trasmetti» (o «Smart View», «Trasmetti schermo»), poi scegli la TV o il Chromecast.</dd></div>
      <div><dt>Computer con Chrome</dt><dd>Menu con i tre puntini, «Trasmetti, salva e condividi», «Trasmetti», poi scegli la TV.</dd></div>
    </dl>
    <p class="nota">Tieni lo schermo in orizzontale. Non trasmettere il telefono con cui giochi: si vedrebbero le tue carte.</p>`;
  d.showModal();
}

// ---------- telefono ----------
function renderPhone(r, st){
  const g = gameInfo(st.table.game), ui = UI[st.table.game];
  if (!st.me){
    if (st.table.phase !== 'salotto') return paint('fermo:iniziata', `<div class="centro"><h1>Partita in corso</h1><p>Al tavolo ${r.code} stanno giocando. Entrerai alla prossima partita: resta qui.</p><a class="btn chiaro" href="#/">Torna ai giochi</a></div>`);
    return paint('fermo:nome', `<form class="centro" data-form="nome">${errBar()}
      <p class="marchio">Tavolata</p><h1>Come ti chiami?</h1><p>Il nome compare sul tavolo ${r.code}, lo vedono gli altri giocatori.</p>
      <input name="name" maxlength="16" autocomplete="nickname" placeholder="Il tuo nome" aria-label="Il tuo nome" value="${esc(savedName())}" required>
      <button class="btn" type="submit">Siediti</button><p class="errore" role="alert" ${lastError ? '' : 'hidden'}>${esc(lastError)}</p></form>`);
  }
  if (st.table.phase === 'salotto' || !ui || !st.view) return paint('salotto', lobby(r, st, g));
  const over = st.table.phase === 'fine';
  paint('gioco', `<div class="tel gioco-${st.table.game}">${linkBar()}${errBar()}
    <header class="tel-barra"><span>${g.name}</span><span>Tavolo ${r.code}</span></header>
    <section class="tel-tavolo" aria-label="Il tavolo">${ui.table(st, sel)}</section>
    ${over ? `<section class="tel-fine fine">${ui.result(st)}
        ${st.me.capo ? '<button class="btn" type="button" data-act="ancora">Un’altra partita</button><button class="btn chiaro" type="button" data-act="salotto">Cambia gioco</button>' : '<p>Il capotavola decide se giocare ancora.</p>'}</section>`
      : `<section class="tel-mano" aria-label="Le tue carte">${ui.hand(st, sel)}</section>`}
  </div>`);
}
function lobby(r, st, g){
  const capo = st.me.capo;
  const rules = g ? GAMES[g.id].rules : null;
  const n = st.table.members.length;
  const ok = rules && seatsAllowed(rules, n);
  const playable = CATALOG.filter((x) => x.stato === 'gioca');
  const pick = capo ? `<div class="scelta-gioco" role="group" aria-label="Scegli il gioco">${playable.map((x) => `<button type="button" class="pillola ${x.id === g?.id ? 'attiva' : ''}" data-act="gioco" data-id="${x.id}" aria-pressed="${x.id === g?.id}">${x.name}</button>`).join('')}</div>` : '';
  const opts = rules && capo ? Object.entries(rules.options || {}).map(([k, o]) => `<label class="variante"><span>${o.label}</span><select data-opt="${k}">${o.values.map((v) => `<option value='${JSON.stringify(v)}' ${JSON.stringify(v) === JSON.stringify(st.table.options[k]) ? 'selected' : ''}>${optName(v)}</option>`).join('')}</select></label>`).join('') : '';
  const need = rules ? (rules.players.allowed ? rules.players.allowed.join(', ').replace(/, (\d+)$/, ' o $1') : `da ${rules.players.min} a ${rules.players.max}`) : '';
  return `<div class="salotto">${linkBar()}${errBar()}
    <header><p class="marchio">Tavolata</p><p class="salotto-codice">Tavolo <b>${r.code}</b></p></header>
    <h1>${g ? g.name : capo ? 'Scegli il gioco' : 'Tra poco si gioca'}</h1>
    ${capo ? pick : `<p>${g ? `Il capotavola ha scelto ${g.name}.` : 'Il capotavola sta scegliendo il gioco.'}</p>`}
    ${opts ? `<details class="varianti"><summary>Varianti delle regole</summary>${opts}</details>` : ''}
    <details class="varianti mazzi-box"><summary>Il tuo mazzo di carte</summary>${deckPickerHTML()}</details>
    <h2>Al tavolo (${n})</h2><ul class="membri">${memberList(st)}</ul>
    ${capo && g && GAMES[g.id].bot ? '<button class="btn chiaro" type="button" data-act="bot">Aggiungi il computer</button>' : ''}
    ${capo ? `<button class="btn grande" type="button" data-act="via" ${ok ? '' : 'disabled'}>Dai il via</button>${g && !ok ? `<p class="nota">A ${g.name} si gioca in ${need}: ora siete ${n}.</p>` : ''}` : ''}
    <p class="nota">Per far entrare gli altri: aprono <b>${location.host}</b> e scrivono <b>${r.code}</b>.<br>Per la TV: da un altro telefono, tablet o computer, stesso indirizzo, il codice e poi «Trasmetti questo tavolo sulla TV».</p>
    <a class="link" href="#/">Lascia il tavolo</a>
  </div>`;
}
const optName = (v) => (v === true ? 'Sì' : v === false ? 'No' : ({ D: 'Due di denari', C: 'Due di coppe', S: 'Due di spade', B: 'Due di bastoni' }[v] || String(v)));

// ---------- eventi ----------
app.addEventListener('click', (e) => {
  const tileEl = e.target.closest('[data-game]');
  if (tileEl) return openCard(tileEl.dataset.game);
  const play = e.target.closest('[data-play]');
  if (play && shown){
    const res = UI[shown.table.game].tap(shown, play.dataset.play, sel);
    sel = res.sel;
    if (res.action){ conn.send({ t: 'mossa', action: res.action }); navigator.vibrate?.(15); }
    return render();
  }
  const mz = e.target.closest('[data-mazzo]');
  if (mz){
    const open = !!mz.closest('details[open]');
    setDeck(mz.dataset.mazzo); screenKey = '';
    if (route().page === 'home') home(); else render();
    if (open) document.querySelector('.mazzi-box')?.setAttribute('open', '');
    return;
  }
  const a = e.target.closest('[data-act]');
  if (!a) return;
  const act = a.dataset.act, id = a.dataset.id;
  if (act === 'apri-tv') return openTable('tv');
  if (act === 'apri-telefono') return openTable('t');
  if (act === 'gioca-insieme') return openTable('t', { game: id });
  if (act === 'gioca-solo') return openTable('t', { game: id, solo: true });
  if (act === 'tv-codice'){
    const f = a.closest("form"), code = f.elements.code.value.trim().toUpperCase();
    if (CODE_RE.test(code)) return go(`#/tv/${code}`);
    const box = f.querySelector('.errore'); box.textContent = 'Scrivi prima le cinque lettere del codice.'; box.hidden = false; return;
  }
  if (act === 'come-tv') return castHelp();
  if (act === 'pieno') return void document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  if (act === 'cast'){
    // dove il browser lo permette (Chrome sul computer) la TV apre da sola la pagina del tavolo; altrimenti le istruzioni
    try { new window.PresentationRequest([location.href]).start().catch((err) => { if (err?.name !== 'NotAllowedError') castHelp(); }); } catch { castHelp(); }
    return;
  }
  if (!conn) return;
  if (act === 'gioco') return conn.send({ t: 'gioco', game: id });
  if (act === 'bot') return conn.send({ t: 'bot', level: 'normale' });
  if (act === 'via-bot') return conn.send({ t: 'via-bot', id });
  if (['via', 'ancora', 'salotto'].includes(act)) return conn.send({ t: act });
  const action = shown && UI[shown.table.game]?.act?.(shown, act);
  if (action){ conn.send({ t: 'mossa', action }); navigator.vibrate?.(15); }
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
addEventListener('hashchange', () => enter(route()));
enter(route());
