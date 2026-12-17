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

/** Informativa e termini in parole semplici (#/testi/privacy, #/testi/termini), per come si gioca oggi: da ospiti,
 *  con gli account spenti. Ogni frase dice una cosa che il codice fa davvero; se il codice cambia, cambia la frase:
 *    - nome, animale, mazzo e progressi sul telefono: net.js (desco.nome, desco.animale), cards.js, cammino.js;
 *    - che cosa va al tavolo e agli altri: il saluto «ciao» di net.js e services/table/src/table.js;
 *    - l'impronta del codice del telefono: guestKey() in net.js, hashKey() in table.js (la stessa nelle leghe);
 *    - le 6 ore: TABLE_LIMITS.idleTtlMs e isExpired() in table.js, deleteAll() in services/table/src/durable.js;
 *    - le leghe: LEGA_LIMITI.datiDopoFine (30 giorni), datiFermi (90) e scadenzaDati() in packages/leghe/src/privata.js;
 *    - Cloudflare: wrangler.jsonc (observability accesa, nessuna giurisdizione in produzione); i 7 giorni sono il tetto
 *      dei Workers Logs (https://developers.cloudflare.com/workers/observability/logs/workers-logs/, letta il 17/12/2026);
 *    - Google Cast: cast.js (cast_sender.js su Chrome per Android, cast_receiver_framework.js sulla TV).
 *  Non nominano il titolare né un indirizzo per scrivergli: arrivano con l'informativa completa e il dominio
 *  (docs/organizzazione/consegne/legale/dati-per-iubenda.md §6, condizioni-uso-traccia.md §3). */
export const TESTI = Object.freeze({
  privacy: { titolo: 'Informativa', nota: 'Queste righe dicono che cosa succede oggi, quando giochi senza account.', punti: [
    'Per giocare scegli un nome e un animale. Restano salvati sul tuo telefono, insieme al mazzo che preferisci e ai tuoi progressi.',
    'Quando ti siedi a un tavolo, il nome e l’animale arrivano al tavolo e li vedono gli altri giocatori.',
    'Il tavolo riconosce il tuo telefono da un codice a caso, che nasce sul telefono. Ne tiene solo un’impronta, per ridarti il posto se esci e rientri.',
    'Il tavolo si cancella dal server, con tutto quello che contiene, quando nessuno è più collegato e da 6 ore nessuno fa niente.',
    'Se entri in una lega tra amici, la lega tiene il tuo nome, i tuoi punti e la stessa impronta, e gli altri della lega vedono nome e punti. La lega si cancella al più tardi 30 giorni dopo la fine. Una lega sempre aperta si cancella dopo 90 giorni senza partite.',
    'Desco è ospitato da Cloudflare. A ogni richiesta Cloudflare registra alcuni dati tecnici, tra cui il tuo indirizzo IP, e li tiene al massimo 7 giorni. I suoi server possono trovarsi anche fuori dall’Unione europea.',
    'Se colleghi la TV con Chromecast da un telefono Android, il telefono e la TV scaricano un programma di Google. Google vede il loro indirizzo IP.',
  ] },
  termini: { titolo: 'Termini', nota: 'Queste righe valgono per come si gioca oggi, senza account.', punti: [
    'Per giocare su Desco scegli un nome e un animale. Non serve un account.',
    'Su Desco non si gioca con denaro. Dove un gioco vuole una posta si usano gettoni senza valore, che finiscono con la partita.',
    'Scegli un nome che non offende nessuno. Il capotavola può cambiare un nome che non va o togliere un posto dal tavolo.',
    'Se hai meno di 14 anni, gioca insieme a un adulto di casa.',
    'Le regole sono quelle della tradizione e le trovi nelle pagine delle regole. A fine partita puoi toccare «Controlla» per rivedere come è andata.',
  ] },
});
/** Le righe in più quando gli account sono accesi (oggi solo in sviluppo e nelle prove: in produzione ACCOUNTS=spenti).
 *  BOZZA: vanno scritte o riviste da un legale prima di accendere gli account
 *  (docs/piattaforma/09-passi-dell-utente.md §7); la versione dei consensi resta «2026-12-bozza» finché non lo sono, e
 *  la pagina lo dice. Vengono da docs/piattaforma/07-dati-personali.md. */
export const TESTI_ACCOUNT = Object.freeze({
  privacy: [
    'Con l’account conserviamo il tuo indirizzo email, il nome utente, il nome che usi al tavolo, l’animale scelto, i consensi, le partite, le statistiche, i punti, i Descoin e i traguardi.',
    'Della password conserviamo solo un’impronta, non la password in chiaro.',
    'Puoi scaricare i tuoi dati e cancellare il tuo account quando vuoi. I risultati delle partite restano, ma senza il tuo nome.',
  ],
  termini: [
    'L’account è facoltativo. Servono almeno 14 anni.',
    'I Descoin si ottengono giocando e non possono essere convertiti in denaro.',
    'Ogni persona può avere un solo account. Chi ne usa più di uno o si accorda con altri per vincere viene escluso dalle classifiche.',
    'Se usi nomi offensivi o ti comporti male, possiamo chiudere il tuo account.',
  ],
});
/** Il testo da mostrare: quello di oggi; con gli account accesi la nota diventa l'avviso di bozza e si aggiungono le
 *  righe dell'account. → { titolo, nota, bozza, punti } */
export function testoPer(id, account = statoAccount()){
  const chiave = Object.hasOwn(TESTI, id) ? id : 'privacy', t = TESTI[chiave];
  if (account !== 'accesi') return { ...t, bozza: false };
  return { titolo: t.titolo, bozza: true, nota: 'Bozza: da rivedere con un legale prima che gli account si accendano.', punti: [...t.punti, ...TESTI_ACCOUNT[chiave]] };
}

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
    <p class="nota">Ti mandiamo un codice di 6 cifre. La prima volta crea anche l’account.</p>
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
    const t = testoPer(r.id);
    return { key: `menu:testi:${r.id}`, html: `<div class="pagina conto">${testa(t.titolo).replace('href="#/cammino"', `href="${statoAccount() === 'accesi' ? '#/account' : '#/come'}"`)}<main class="contenuto stretto">
      <p class="nota${t.bozza ? ' conto-bozza' : ''}">${esc(t.nota)}</p>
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
    if (!chi || !password){ fine(); err('Scrivi l’email (o il nome utente) e la password.'); return true; }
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
