// Desco · entrare con l'account dal telefono (G10, G14 «Poi»): #/account. L'account è facoltativo: si gioca anche
// senza. Si entra con un codice mandato all'email (anche la prima volta: l'account nasce così) o con la password. La
// prima volta si danno i tre consensi (informativa, termini, almeno 14 anni). Dopo l'entrata il telefono porta
// sull'account il nome e l'animale scelti e le partite giocate da ospite (POST /api/io/ospite). Con gli account
// spenti (oggi) la pagina dice solo che arrivano. Contratto delle rotte: docs/piattaforma/08-api.md.
// Prove: test/hub/conto.test.mjs.
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { statoAccount, chiaveTurnstile, dimenticaProgressi, riquadroCamminoHTML } from './premi.js';
import { guestKey, savedName, savedAnimale } from './net.js';

export const VISTE_CONTO = new Set(['account', 'testi']);

/** Informativa e termini in parole semplici (#/testi/privacy, #/testi/termini). BOZZA: vanno scritti o rivisti da un
 *  legale prima di accendere gli account (docs/piattaforma/09-passi-dell-utente.md §7); la versione dei consensi resta
 *  «2026-12-bozza» finché non lo sono. Il contenuto viene da docs/piattaforma/07-dati-personali.md. */
export const TESTI = Object.freeze({
  privacy: { titolo: 'Informativa', punti: [
    'Senza account non ti chiediamo niente: nome e animale restano sul tuo telefono.',
    'Con l’account teniamo: email, nome utente, nome al tavolo, animale, consensi, partite, statistiche, punti, Descoin e traguardi.',
    'Da ospite, se giochi fra persone, teniamo un codice anonimo del telefono, il nome e l’animale scelti e i risultati. Dopo 12 mesi senza giocare li cancelliamo.',
    'Non teniamo il tuo indirizzo IP né la posizione. Le password non le leggiamo: teniamo solo un’impronta.',
    'Puoi scaricare i tuoi dati e cancellare l’account quando vuoi. Le partite restano senza il tuo nome.',
    'I dati stanno in Europa. Niente pubblicità e niente vendita dei dati.',
  ] },
  termini: { titolo: 'Termini', punti: [
    'L’account è facoltativo e serve almeno 14 anni.',
    'A Desco non si gioca con il denaro. I Descoin si ricevono giocando: non si comprano, non si regalano, non si cambiano in niente.',
    'Un account a testa. Chi usa più account o si mette d’accordo per vincere esce dalle classifiche.',
    'Nomi offensivi e comportamenti scorretti portano alla chiusura dell’account.',
    'Le regole dei giochi sono quelle tradizionali, scritte nelle pagine delle regole.',
  ] },
});

let ridisegna = () => {};
export const impostaRidisegnoConto = (fn) => { ridisegna = fn; };

// fase: email → codice (o password) → consensi; io: GET /api/io (undefined = da chiedere, 'fuori', 'errore', oggetto)
const s = { fase: 'email', email: '', io: undefined, inCorso: false, gettone: '' };
/** Per le prove. */
export function _impostaConto(x = {}){ Object.assign(s, { fase: 'email', email: '', io: undefined, inCorso: false, gettone: '' }, x); }

async function chiama(url, corpo, metodo = 'POST'){
  const r = await fetch(url, { method: metodo, headers: { 'content-type': 'application/json', accept: 'application/json' }, ...(corpo ? { body: JSON.stringify(corpo) } : {}) });
  const d = await r.json().catch(() => null);
  return { status: r.status, d };
}
function leggiIo(){
  if (s.inCorso) return;
  s.inCorso = true;
  fetch('/api/io', { headers: { accept: 'application/json' } })
    .then(async (r) => { s.io = r.status === 401 ? 'fuori' : r.ok ? await r.json() : 'errore'; })
    .catch(() => { s.io = 'errore'; })
    .finally(() => { s.inCorso = false; ridisegna(); });
}

// ---------- Turnstile (solo se il server lo chiede: staging e produzione) ----------
let turnstileCaricato = null;
function widgetTurnstile(){
  const chiave = chiaveTurnstile();
  if (!chiave || typeof document === 'undefined') return;
  const box = document.querySelector('.conto-umano');
  if (!box || box.dataset.pronto) return;
  box.dataset.pronto = '1';
  turnstileCaricato ||= new Promise((ok, no) => {
    const x = document.createElement('script');
    x.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; x.async = true; x.onload = ok; x.onerror = no;
    document.head.appendChild(x);
  });
  turnstileCaricato.then(() => globalThis.turnstile?.render(box, { sitekey: chiave, language: 'it', callback: (t) => { s.gettone = t; } })).catch(() => {});
}

// ---------- schermata ----------
const testa = (titolo) => `<header class="barra"><a class="tondo tondo-barra" href="#/cammino" data-nav aria-label="Indietro"><span class="tondo-ico">${ICON.indietro}</span></a><h1 class="barra-titolo">${titolo}</h1></header>`;
const pagina = (titolo, corpo) => `<div class="pagina conto">${testa(titolo)}<main class="contenuto stretto">${corpo}</main></div>`;
const errore = '<p class="errore" role="alert" hidden></p>';

function moduloEmail(){
  return `<form class="conto-modulo" data-form="conto-email" novalidate>
    <label for="conto-email">Email</label>
    <input id="conto-email" name="email" type="email" autocomplete="email" inputmode="email" required value="${esc(s.email)}">
    ${chiaveTurnstile() ? '<div class="conto-umano"></div>' : ''}
    ${errore}<button class="btn" type="submit">Mandami il codice</button></form>
    <p class="nota">Ti mandiamo un codice di 6 cifre. La prima volta crea l’account.</p>
    <p class="altri-link"><button class="link" type="button" data-act="conto-password">Entra con la password</button></p>`;
}
function moduloCodice(){
  return `<form class="conto-modulo" data-form="conto-codice" novalidate>
    <label for="conto-codice">Codice mandato a ${esc(s.email)}</label>
    <input id="conto-codice" name="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>
    ${errore}<button class="btn" type="submit">Entra</button></form>
    <p class="altri-link"><button class="link" type="button" data-act="conto-email">Cambia email</button></p>`;
}
function moduloPassword(){
  return `<form class="conto-modulo" data-form="conto-password" novalidate>
    <label for="conto-chi">Email o nome utente</label>
    <input id="conto-chi" name="chi" autocomplete="username" required value="${esc(s.email)}">
    <label for="conto-pw">Password</label>
    <input id="conto-pw" name="password" type="password" autocomplete="current-password" required>
    ${errore}<button class="btn" type="submit">Entra</button></form>
    <p class="altri-link"><button class="link" type="button" data-act="conto-email">Entra con un codice</button></p>`;
}
function moduloConsensi(mancanti){
  return `<form class="conto-modulo" data-form="conto-consensi" novalidate>
    <p>Prima di usare l’account:</p>
    <label class="spunta"><input type="checkbox" name="privacy" required> <span>Ho letto l’<a class="link" href="#/testi/privacy" data-nav>informativa</a></span></label>
    <label class="spunta"><input type="checkbox" name="termini" required> <span>Accetto i <a class="link" href="#/testi/termini" data-nav>termini</a></span></label>
    <label class="spunta"><input type="checkbox" name="eta" required> Ho almeno 14 anni</label>
    ${errore}<button class="btn" type="submit">Continua</button></form>
    <p class="altri-link"><button class="link" type="button" data-act="conto-esci">Esci</button></p>`;
}
function dentroHTML(io){
  const nome = io.profilo?.nome || io.utente?.nomeUtente || io.utente?.email || '';
  return `<p class="conto-chi">${ICON.spunta}<span>Sei entrato come <b>${esc(nome)}</b></span></p>
    ${riquadroCamminoHTML({ suAccount: true })}
    <p class="altri-link"><button class="link" type="button" data-act="conto-esci">Esci</button></p>`;
}

/** La schermata #/account o #/testi/<id> → { key, html }. */
export function schermoConto(r = {}){
  if (r.view === 'testi'){
    const t = TESTI[r.id] || TESTI.privacy;
    return { key: `menu:testi:${r.id}`, html: `<div class="pagina conto">${testa(t.titolo).replace('href="#/cammino"', 'href="#/account"')}<main class="contenuto stretto">
      <p class="nota conto-bozza">Bozza: da rivedere con un legale prima che gli account si accendano.</p>
      <ul class="conto-testo">${t.punti.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></main></div>` };
  }
  const a = statoAccount();
  if (a !== 'accesi') return { key: 'menu:account:spenti', html: pagina('Account', `<p class="nota">${a === undefined ? 'Un momento…' : 'Gli account arrivano presto. Intanto si gioca senza.'}</p>`) };
  if (s.io === undefined) leggiIo();
  const io = s.io;
  if (io && typeof io === 'object'){
    if (io.consensiMancanti?.length) return { key: 'fermo:account:consensi', html: pagina('Account', moduloConsensi(io.consensiMancanti)) };
    return { key: 'menu:account:dentro', html: pagina('Account', dentroHTML(io)) };
  }
  if (io === undefined || io === 'errore' && s.inCorso) return { key: 'menu:account:attesa', html: pagina('Account', '<p class="nota">Un momento…</p>') };
  const corpo = s.fase === 'codice' ? moduloCodice() : s.fase === 'password' ? moduloPassword() : moduloEmail();
  setTimeout(widgetTurnstile, 0);
  return { key: `fermo:account:${s.fase}`, html: pagina('Entra', `${io === 'errore' ? '<p class="nota">Il server non risponde. Riprova tra poco.</p>' : ''}${corpo}`) };
}

// ---------- dopo l'entrata ----------
/** Nome e animale del telefono sull'account (se non ne ha già), partite da ospite sull'account. Una volta per account. */
async function dopoEntrata(io){
  dimenticaProgressi();
  if (!io?.utente?.id || io.consensiMancanti?.length) return;
  const segno = `desco.ospite-unito.${io.utente.id}`;
  try {
    // il nome e l'animale scelti sul telefono, se l'account ha ancora quelli di base
    const nome = savedName(), avatar = savedAnimale();
    const cambia = { ...(nome && (!io.profilo?.nome || io.profilo.nome === 'Giocatore') ? { nome } : {}), ...(avatar && !io.profilo?.avatar ? { avatar } : {}) };
    if (Object.keys(cambia).length){
      const r = await chiama('/api/io/profilo', cambia, 'PATCH');
      if (r.status === 200 && r.d?.profilo) io.profilo = r.d.profilo;
    }
    if (!localStorage.getItem(segno)){
      const r = await chiama('/api/io/ospite', { chiave: guestKey() });
      if (r.status === 200) localStorage.setItem(segno, '1');
    }
  } catch { /* si riprova alla prossima entrata */ }
}
async function entrato(){
  s.io = undefined; s.fase = 'email';
  const r = await fetch('/api/io', { headers: { accept: 'application/json' } }).catch(() => null);
  s.io = r?.ok ? await r.json() : r?.status === 401 ? 'fuori' : 'errore';
  await dopoEntrata(s.io);
  ridisegna();
}

const msg = (r, altrimenti) => (r.d?.messaggio && r.d?.errore ? r.d.messaggio : altrimenti);

/** I moduli data-form="conto-…". err(testo) mostra l'errore nel modulo. → true se l'ha gestito. */
export function moduloConto(f, err){
  const tipo = f.dataset.form;
  if (!tipo?.startsWith('conto-')) return false;
  const bt = f.querySelector('button[type="submit"]');
  const fine = () => bt?.classList.remove('carica');
  bt?.classList.add('carica');
  if (tipo === 'conto-email'){
    const email = f.elements.email.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ fine(); err('Scrivi un’email, come nome@esempio.it.'); return true; }
    if (chiaveTurnstile() && !s.gettone){ fine(); err('Aspetta la verifica qui sopra, poi riprova.'); return true; }
    s.email = email;
    chiama('/api/auth/email-otp/send-verification-otp', { email, type: 'sign-in', ...(s.gettone ? { turnstile: s.gettone } : {}) }).then((r) => {
      fine(); s.gettone = '';
      if (r.status === 200){ s.fase = 'codice'; ridisegna(); return; }
      err(r.status === 429 ? 'Troppi codici: riprova tra un’ora.' : msg(r, 'Il codice non è partito. Riprova.'));
    }).catch(() => { fine(); err('Il server non risponde. Riprova tra poco.'); });
    return true;
  }
  if (tipo === 'conto-codice'){
    const otp = f.elements.otp.value.trim();
    if (!/^\d{6}$/.test(otp)){ fine(); err('Il codice ha 6 cifre.'); return true; }
    chiama('/api/auth/sign-in/email-otp', { email: s.email, otp }).then((r) => {
      fine();
      if (r.status === 200) return entrato();
      err(r.status === 429 ? 'Troppi tentativi: riprova più tardi.' : msg(r, 'Codice sbagliato o scaduto.'));
    }).catch(() => { fine(); err('Il server non risponde. Riprova tra poco.'); });
    return true;
  }
  if (tipo === 'conto-password'){
    const chi = f.elements.chi.value.trim(), password = f.elements.password.value;
    if (!chi || !password){ fine(); err('Scrivi email (o nome utente) e password.'); return true; }
    const email = chi.includes('@');
    chiama(email ? '/api/auth/sign-in/email' : '/api/auth/sign-in/username', email ? { email: chi.toLowerCase(), password } : { username: chi, password }).then((r) => {
      fine();
      if (r.status === 200) return entrato();
      err(r.status === 401 ? 'Email, nome utente o password sbagliati.' : r.status === 403 ? msg(r, 'Prima conferma l’email: entra con un codice.') : msg(r, 'Non sei entrato. Riprova.'));
    }).catch(() => { fine(); err('Il server non risponde. Riprova tra poco.'); });
    return true;
  }
  if (tipo === 'conto-consensi'){
    const v = (n) => !!f.elements[n]?.checked;
    if (!v('privacy') || !v('termini') || !v('eta')){ fine(); err('Servono tutte e tre le spunte.'); return true; }
    chiama('/api/io/consensi', { privacy: true, termini: true, eta: true }).then((r) => {
      fine();
      if (r.status === 200) return entrato();
      err(msg(r, 'Non è andata. Riprova.'));
    }).catch(() => { fine(); err('Il server non risponde. Riprova tra poco.'); });
    return true;
  }
  return false;
}

/** I pulsanti data-act="conto-…". → true se l'ha gestito. */
export function azioneConto(act){
  if (act === 'conto-password'){ s.fase = 'password'; ridisegna(); return true; }
  if (act === 'conto-email'){ s.fase = 'email'; ridisegna(); return true; }
  if (act === 'conto-esci'){
    chiama('/api/auth/sign-out', {}).finally(() => { s.io = 'fuori'; s.fase = 'email'; dimenticaProgressi(); ridisegna(); });
    return true;
  }
  return false;
}
