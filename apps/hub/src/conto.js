// Desco · l'account dal telefono (G10, G14 «Poi», G26): #/account. L'account è facoltativo per giocare: si entra in
// un tavolo da ospite. Con G26 (docs/piattaforma/10-account-e-tavoli.md) serve per APRIRE un tavolo con gli amici:
// «Con gli amici» senza account porta qui (#/account/tavolo), e dopo l'entrata il tavolo si apre da solo (l'azione
// in sospeso, anche dopo il giro da Google o Apple). Si entra con un codice mandato all'email (anche la prima volta:
// l'account nasce così), con Google o Apple, o con la password (registrazione, password dimenticata). La prima volta
// si danno i tre consensi (informativa, termini, almeno 14 anni). Dentro: nome e animale, dispositivi collegati,
// cambio della password, dati da scaricare, cancellazione, «Esci» e «Esci da tutti i dispositivi». Dopo l'entrata il
// telefono porta sull'account il nome e l'animale scelti e le partite giocate da ospite (POST /api/io/ospite). Con
// gli account spenti (oggi) la pagina dice solo che arrivano. Contratto delle rotte: docs/piattaforma/08-api.md.
// Prove: test/hub/conto.test.mjs.
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { statoAccount, chiaveTurnstile, dimenticaProgressi, riquadroCamminoHTML, accessoAcceso } from './premi.js';
import { guestKey, savedName, savedAnimale, savedColore, saveName, saveAnimale } from './net.js';
import { sceltaGiocatoreHTML } from './giocatore.js';
import { pedinaHTML } from './dati.js';
import { quando } from './formati.js';
import { gameInfo } from '../../../games/catalog.js';
import { animaleValido } from '../../../packages/giocatore/src/avatar.js';

export const VISTE_CONTO = new Set(['account', 'testi']);
/** Le pagine dentro #/account/<id>: il foglio di G26 (fuori) e le pagine dell'account (dentro). */
export const PAGINE_CONTO = Object.freeze(['tavolo', 'profilo', 'dispositivi', 'password', 'cancella']);
/** La password più corta che il server accetta (services/api/src/password.js, PASSWORD_MIN; 08-api.md §3.1). */
export const PASSWORD_MIN = 15;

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
 *  Non nominano il titolare: il suo nome sta nell'informativa completa su Iubenda (INFORMATIVA, sito 4806632, titolare
 *  messo il 18/12/2026). Qui restano solo l'indirizzo per scrivere e i link ai due testi completi
 *  (docs/organizzazione/consegne/legale/dati-per-iubenda.md §6, condizioni-uso-traccia.md §3). */
export const INFORMATIVA = Object.freeze({
  completa: 'https://www.iubenda.com/privacy-policy/88262218',
  cookie: 'https://www.iubenda.com/privacy-policy/88262218/cookie-policy',
  indirizzo: 'privacy@desco.games',
});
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

// fase (fuori): email → codice; password; registra → verifica; dimenticata → nuova. io: GET /api/io (undefined = da
// chiedere, 'fuori', 'errore', oggetto). avviso: una riga sopra il modulo (esito dell'ultimo passo, ritorno da Google).
// sessioni: GET /api/auth/list-sessions (undefined, 'errore', elenco); mia: l'id della sessione di questo dispositivo.
const VUOTO = { fase: 'email', email: '', io: undefined, inCorso: false, gettone: '', avviso: '', avvisoDa: 0, sessioni: undefined, mia: null, rientra: false };
const s = { ...VUOTO };
/** Per le prove. */
export function _impostaConto(x = {}){ Object.assign(s, VUOTO, x); }
/** Chi è entrato, come lo sa la pagina: 'fuori', un oggetto, o undefined/'errore' (non si sa). Se non si sa, si chiede. */
export function contoIo(){ if (s.io === undefined && statoAccount() === 'accesi') leggiIo(); return s.io; }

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

// ---------- l'azione in sospeso (G26) ----------
// «Con gli amici» senza account: si ricorda che cosa si voleva fare e, appena entrati, lo si fa. Sul telefono
// (localStorage), perché Google e Apple riaprono la pagina da capo; vale 30 minuti, poi si dimentica.
const DOPO = 'desco.dopo-accesso', OAUTH = 'desco.oauth', VITA_DOPO = 30 * 60_000;
const locale = {
  get(k){ try { return globalThis.localStorage?.getItem(k) ?? null; } catch { return null; } },
  set(k, v){ try { if (v == null) globalThis.localStorage?.removeItem(k); else globalThis.localStorage?.setItem(k, v); } catch { /* navigazione privata */ } },
};
let eseguiDopo = () => {};
/** main.js: che cosa fare con un'azione ripresa ({ tipo: 'apri', extra } apre il tavolo; { tipo: 'vai', hash }). */
export const impostaDopoAccesso = (fn) => { eseguiDopo = fn; };
/** Ricorda l'azione e porta alla pagina per entrare. Se la pagina credeva di essere entrata, chiede di nuovo chi è
 *  (il server ha detto di no: sessione scaduta, consensi mancanti). */
export function chiediAccount(azione, { dove = '#/account/tavolo' } = {}){
  locale.set(DOPO, JSON.stringify({ ...azione, quando: Date.now() }));
  if (s.io && typeof s.io === 'object') s.io = undefined;
  s.fase = 'email'; s.avviso = '';
  if (typeof location !== 'undefined') location.hash = dove;
}
/** Un tavolo si è aperto (o l'azione non serve più): niente da riprendere dopo l'entrata. */
export const dimenticaAzione = () => locale.set(DOPO, null);
/** L'azione in sospeso, se è ancora fresca. */
export function azioneInSospeso(adesso = Date.now()){
  let a = null; try { a = JSON.parse(locale.get(DOPO) || 'null'); } catch { /* */ }
  if (!a || typeof a !== 'object' || !(adesso - Number(a.quando) < VITA_DOPO)){ if (a) locale.set(DOPO, null); return null; }
  return a;
}
/** Entrati con tutti i consensi: l'azione in sospeso si fa (una volta). → true se c'era. */
function riprendi(io){
  if (!io || typeof io !== 'object' || io.consensiMancanti?.length) return false;
  const a = azioneInSospeso();
  if (!a) return false;
  locale.set(DOPO, null);
  eseguiDopo(a);
  return true;
}
/** Gli errori del ritorno da Google e Apple (/?accesso=errore&error=<codice>, 08-api.md §3.1). */
export function testoErroreOAuth(codice){
  if (codice === 'account_not_linked') return 'Entra con il modo che usi di solito, poi collega Google dalla pagina dell’account.';
  if (codice === 'collega_dal_profilo') return 'Entra come al solito e collega Apple dalla pagina dell’account.';
  return 'Non è andata: riprova.';
}
/** All'apertura della pagina (main.js): il ritorno da Google o Apple. Con un errore la pagina dell'account lo dice;
 *  senza, si legge chi è entrato e si riprende l'azione in sospeso. */
export function ritornoAccesso(){
  if (typeof location === 'undefined') return;
  const q = new URLSearchParams(location.search);
  let tornato = false;
  try { tornato = sessionStorage.getItem(OAUTH) === '1'; sessionStorage.removeItem(OAUTH); } catch { /* */ }
  if (q.get('accesso') === 'errore'){
    try { history.replaceState(null, '', `${location.pathname}${location.hash}`); } catch { /* */ }
    s.avviso = testoErroreOAuth(q.get('error') || '');
    if (!location.hash.startsWith('#/account')) location.hash = azioneInSospeso() ? '#/account/tavolo' : '#/account';
    return;
  }
  if (!tornato) return;
  // entrati da Google o Apple: con un tavolo da aprire si apre (entrato), altrimenti si guarda la pagina dell'account
  if (!azioneInSospeso() && !location.hash.startsWith('#/account')) location.hash = '#/account';
  entrato();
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
/** Un gettone di Turnstile vale una volta: dopo l'uso il widget ne prepara un altro. */
function gettoneUsato(){ s.gettone = ''; try { globalThis.turnstile?.reset?.(); } catch { /* */ } }
const umano = () => (chiaveTurnstile() ? '<div class="conto-umano"></div>' : '');

// ---------- schermata ----------
const testa = (titolo, indietro = '#/cammino') => `<header class="barra"><a class="tondo tondo-barra" href="${indietro}" data-nav aria-label="Indietro"><span class="tondo-ico">${ICON.indietro}</span></a><h1 class="barra-titolo">${titolo}</h1></header>`;
const pagina = (titolo, corpo, indietro) => `<div class="pagina conto">${testa(titolo, indietro)}<main class="contenuto stretto">${corpo}</main></div>`;
const errore = '<p class="errore" role="alert" hidden></p>';
const avvisoHTML = () => (s.avviso ? `<p class="conto-avviso" role="status">${esc(s.avviso)}</p>` : '');
const suggerimento = `<p class="nota" id="pw-regola">Almeno ${PASSWORD_MIN} caratteri: vanno bene tre o quattro parole.</p>`;
const link = (act, testo) => `<button class="link" type="button" data-act="${act}">${testo}</button>`;
const consensi = () => `<label class="spunta"><input type="checkbox" name="privacy" required> <span>Ho letto <a class="link" href="#/testi/privacy" data-nav>l’informativa</a></span></label>
    <label class="spunta"><input type="checkbox" name="termini" required> <span>Accetto i <a class="link" href="#/testi/termini" data-nav>termini</a></span></label>
    <label class="spunta"><input type="checkbox" name="eta" required> Ho almeno 14 anni</label>`;

/** Google e Apple, se il server li ha accesi. */
function fornitori(){
  const b = [['google', 'Google'], ['apple', 'Apple']].filter(([id]) => accessoAcceso(id));
  return b.length ? `<div class="conto-fornitori">${b.map(([id, nome]) => `<button class="btn secondario conto-${id}" type="button" data-act="conto-${id}">${FORNITORE[id]}<span>Entra con ${nome}</span></button>`).join('')}</div>` : '';
}
// i segni dei due fornitori, a un colore (currentColor): solo per riconoscerli, il nome è scritto accanto
const FORNITORE = {
  google: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3zM12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22zM6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2zM12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 5.9 12 5.9z"/></svg>',
  apple: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7a4.5 4.5 0 0 0-3.5-1.9c-1.5-.2-2.9.9-3.7.9s-1.9-.9-3.2-.8a4.8 4.8 0 0 0-4 2.4c-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8 2.1-1.2 2.9-2.4a10 10 0 0 0 1.3-2.7 4.2 4.2 0 0 1-2.4-4zM14 5.6A4.2 4.2 0 0 0 15 2.5a4.3 4.3 0 0 0-2.8 1.5 4 4 0 0 0-1 3c1.1 0 2.1-.5 2.8-1.4z"/></svg>',
};

function moduloEmail(){
  const codice = accessoAcceso('codice');
  return `${codice ? `<form class="conto-modulo" data-form="conto-email" novalidate>
    <label for="conto-email">Email</label>
    <input id="conto-email" name="email" type="email" autocomplete="email" inputmode="email" required value="${esc(s.email)}">
    ${umano()}
    ${errore}<button class="btn" type="submit">Mandami il codice</button></form>
    <p class="nota">Ti mandiamo un codice di 6 cifre. La prima volta crea anche l’account.</p>` : ''}
    ${fornitori()}
    ${accessoAcceso('password') ? `<p class="altri-link">${link('conto-password', 'Ho già una password')}</p>` : ''}`;
}
function moduloCodice(){
  return `<form class="conto-modulo" data-form="${s.fase === 'verifica' ? 'conto-verifica' : 'conto-codice'}" novalidate>
    <label for="conto-codice">Codice mandato a ${esc(s.email)}</label>
    <input id="conto-codice" name="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>
    ${errore}<button class="btn" type="submit">Entra</button></form>
    <p class="altri-link">${link('conto-email', 'Cambia email')}</p>`;
}
function moduloPassword(){
  return `<form class="conto-modulo" data-form="conto-password" novalidate>
    <label for="conto-chi">Email o nome utente</label>
    <input id="conto-chi" name="chi" autocomplete="username" required value="${esc(s.email)}">
    <label for="conto-pw">Password</label>
    <input id="conto-pw" name="password" type="password" autocomplete="current-password" required>
    ${errore}<button class="btn" type="submit">Entra</button></form>
    <p class="altri-link">${link('conto-dimenticata', 'Password dimenticata')}${link('conto-registra', 'Crea un account')}${accessoAcceso('codice') ? link('conto-email', 'Entra con un codice') : ''}</p>`;
}
function moduloRegistra(){
  return `<form class="conto-modulo" data-form="conto-registra" novalidate>
    <label for="conto-utente">Nome utente</label>
    <input id="conto-utente" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" minlength="3" maxlength="20" required>
    <label for="conto-email">Email</label>
    <input id="conto-email" name="email" type="email" autocomplete="email" inputmode="email" required value="${esc(s.email)}">
    <label for="conto-pw">Password</label>
    <input id="conto-pw" name="password" type="password" autocomplete="new-password" minlength="${PASSWORD_MIN}" aria-describedby="pw-regola" required>
    ${suggerimento}
    ${consensi()}
    ${umano()}
    ${errore}<button class="btn" type="submit">Crea l’account</button></form>
    <p class="altri-link">${link('conto-password', 'Ho già un account')}</p>`;
}
function moduloDimenticata(){
  return `<form class="conto-modulo" data-form="conto-dimenticata" novalidate>
    <label for="conto-email">Email</label>
    <input id="conto-email" name="email" type="email" autocomplete="email" inputmode="email" required value="${esc(s.email)}">
    ${umano()}
    ${errore}<button class="btn" type="submit">Mandami il codice</button></form>
    <p class="nota">Con il codice scegli una password nuova.</p>
    <p class="altri-link">${link('conto-password', 'Torna indietro')}</p>`;
}
function moduloNuova(){
  return `<form class="conto-modulo" data-form="conto-nuova" novalidate>
    <label for="conto-codice">Codice mandato a ${esc(s.email)}</label>
    <input id="conto-codice" name="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>
    <label for="conto-pw">Password nuova</label>
    <input id="conto-pw" name="password" type="password" autocomplete="new-password" minlength="${PASSWORD_MIN}" aria-describedby="pw-regola" required>
    ${suggerimento}
    ${errore}<button class="btn" type="submit">Salva</button></form>
    <p class="altri-link">${link('conto-dimenticata', 'Rimanda il codice')}</p>`;
}
function moduloConsensi(){
  return `<form class="conto-modulo" data-form="conto-consensi" novalidate>
    <p>Prima di usare l’account:</p>
    ${consensi()}
    ${errore}<button class="btn" type="submit">Continua</button></form>
    <p class="altri-link">${link('conto-esci', 'Esci')}</p>`;
}
/** Il foglio di G26: perché serve l'account, e la strada contro il computer per chi non lo vuole. */
function perche(){
  const a = azioneInSospeso(), id = a?.tipo === 'apri' ? a.extra?.game : null, g = id && gameInfo(id);
  return `<p class="conto-perche"><b>Per aprire un tavolo con gli amici serve un account.</b> Per sederti al tavolo di un altro non serve.</p>
    ${g?.computer && g.stato === 'gioca' ? `<p class="altri-link conto-computer"><a class="link" href="#/gioco/${g.id}/computer" data-nav>${ICON.bot}Gioca contro il computer</a></p>` : ''}`;
}

// ---------- dentro ----------
const nomeDi = (io) => io.profilo?.nome || io.utente?.nomeUtente || io.utente?.email || '';
/** L'animale del profilo, se è uno degli animali (G14): un account nuovo ha «pedina-rossa», il valore di base del
 *  database (profiles.avatar), che non è un animale. Altrimenti quello del telefono. */
const animaleDi = (io) => animaleValido(io?.profilo?.avatar) || savedAnimale();
function dentroHTML(io){
  // l'esito dell'ultimo passo (password cambiata, nome salvato) resta 8 secondi, poi ai disegni dopo non c'è più
  s.avvisoDa ||= s.avviso ? Date.now() : 0;
  if (s.avviso && Date.now() - s.avvisoDa > 8000){ s.avviso = ''; s.avvisoDa = 0; }
  const esito = avvisoHTML();
  const pedina = pedinaHTML({ nome: nomeDi(io), animale: animaleDi(io), colore: savedColore() || 1, classe: 'conto-pedina' });
  const voce = (href, ico, testo, extra = '') => (href ? `<a class="voce-link" href="${href}" data-nav>${ICON[ico]}<span>${testo}</span></a>` : `<button class="voce-link" type="button" ${extra}>${ICON[ico]}<span>${testo}</span></button>`);
  const password = (io.accessi || []).includes('password');
  return `${esito}<p class="conto-chi">${pedina}<span>Sei entrato come <b>${esc(nomeDi(io))}</b></span><a class="link" href="#/account/profilo" data-nav aria-label="Cambia nome e animale">Cambia</a></p>
    ${riquadroCamminoHTML({ suAccount: true })}
    <div class="voci-link conto-voci">${voce('#/account/dispositivi', 'telefono', 'Dispositivi collegati')}${password ? voce('#/account/password', 'lucchetto', 'Cambia la password') : ''}${voce('', 'regole', 'Scarica i tuoi dati', 'data-act="conto-dati"')}${voce('#/account/cancella', 'chiudi', 'Cancella l’account')}</div>
    <p class="altri-link conto-uscite">${link('conto-esci', 'Esci')}${link('conto-esci-tutti', 'Esci da tutti i dispositivi')}</p>`;
}
function profiloHTML(io){
  const animale = animaleDi(io);
  return `<form class="conto-modulo" data-form="conto-profilo" novalidate>
    <label for="conto-nome">Il tuo nome al tavolo</label>
    <input id="conto-nome" name="nome" autocomplete="nickname" maxlength="16" required value="${esc(io.profilo?.nome || savedName())}">
    <p class="nota">Il tuo animale</p>
    ${sceltaGiocatoreHTML({ animale, colore: savedColore() })}
    ${errore}<button class="btn" type="submit">Salva</button></form>`;
}
/** Il nome di un dispositivo dall'user agent: «Chrome su Android», «Safari su iPhone». */
export function nomeDispositivo(ua = ''){
  const b = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  const d = /SMART-TV|SmartTV|Tizen|Web0S|webOS|CrKey/.test(ua) ? 'TV' : /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : '';
  return b && d ? `${b} su ${d}` : b || d || 'Dispositivo';
}
function leggiSessioni(){
  if (s.sessioni !== undefined) return;
  s.sessioni = null;
  Promise.all([
    fetch('/api/auth/list-sessions', { headers: { accept: 'application/json' } }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
    fetch('/api/auth/get-session', { headers: { accept: 'application/json' } }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]).then(([elenco, mia]) => { s.sessioni = Array.isArray(elenco) ? elenco : []; s.mia = mia?.session?.id || null; })
    .catch((st) => { if (st === 401) s.io = 'fuori'; s.sessioni = 'errore'; })
    .finally(() => ridisegna());
}
function dispositiviHTML(){
  leggiSessioni();
  const l = s.sessioni;
  if (l === 'errore') return '<p class="nota">L’elenco non arriva. Riprova tra poco.</p>';
  if (!Array.isArray(l)) return '<p class="nota">Un momento…</p>';
  const riga = (x) => {
    const mio = x.id && x.id === s.mia, nome = nomeDispositivo(x.userAgent || '');
    return `<li class="conto-dispositivo"><span class="conto-disp-nome"><b>${esc(nome)}</b><small>${mio ? 'Questo dispositivo' : `Entrato ${esc(quando(Date.parse(x.createdAt)))}`}</small></span>
      ${!mio && x.token ? `<button class="btn testo" type="button" data-act="conto-scollega" data-token="${esc(x.token)}" aria-label="Scollega ${esc(nome)}">Scollega</button>` : ''}</li>`;
  };
  return `<ul class="conto-dispositivi">${[...l].sort((a, b) => (b.id === s.mia) - (a.id === s.mia)).map(riga).join('')}</ul>
    <p class="altri-link">${link('conto-esci-tutti', 'Esci da tutti i dispositivi')}</p>`;
}
const cambiaPasswordHTML = () => `<form class="conto-modulo" data-form="conto-cambia" novalidate>
    <label for="conto-pw-ora">Password di adesso</label>
    <input id="conto-pw-ora" name="ora" type="password" autocomplete="current-password" required>
    <label for="conto-pw">Password nuova</label>
    <input id="conto-pw" name="password" type="password" autocomplete="new-password" minlength="${PASSWORD_MIN}" aria-describedby="pw-regola" required>
    ${suggerimento}
    ${errore}<button class="btn" type="submit">Salva</button></form>`;
const cancellaHTML = () => `${s.rientra ? `<p class="conto-avviso" role="alert">Per sicurezza entra di nuovo, poi riprova.</p><p>${link('conto-rientra', 'Entra di nuovo')}</p>` : ''}
    <p>Perdi i Descoin, i traguardi e le statistiche. I risultati delle partite restano, ma senza il tuo nome.</p>
    <form class="conto-modulo" data-form="conto-cancella" novalidate>
    <label for="conto-conferma">Per confermare scrivi CANCELLA</label>
    <input id="conto-conferma" name="conferma" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
    ${errore}<button class="btn pericolo" type="submit">Cancella</button></form>
    <p class="altri-link"><a class="link" href="#/account" data-nav>Annulla</a></p>`;

/** Un collegamento a un testo fuori da Desco (l'informativa su Iubenda): si apre in un'altra scheda, così la partita
 *  resta dov'è. Stessa forma delle voci di «Come funziona» (.voce-link). */
export const voceEsterna = (href, ico, testo) => `<a class="voce-link" href="${href}" target="_blank" rel="noopener">${ICON[ico]}<span>${testo}</span></a>`;
/** Sotto l'informativa in breve: a chi si scrive e i due testi completi. */
const informativaCompleta = () => `<p class="nota conto-contatto">Per domande sui tuoi dati scrivi a <a href="mailto:${INFORMATIVA.indirizzo}">${INFORMATIVA.indirizzo}</a>.</p>
      <div class="voci-link conto-completa">${voceEsterna(INFORMATIVA.completa, 'occhio', 'Informativa completa')}${voceEsterna(INFORMATIVA.cookie, 'regole', 'Informativa sui cookie')}</div>`;

/** La schermata #/account[/pagina] o #/testi/<id> → { key, html }. */
export function schermoConto(r = {}){
  if (r.view === 'testi'){
    const t = testoPer(r.id), privacy = !Object.hasOwn(TESTI, r.id) || r.id === 'privacy';
    return { key: `menu:testi:${r.id}`, html: `<div class="pagina conto">${testa(t.titolo, statoAccount() === 'accesi' ? '#/account' : '#/come')}<main class="contenuto stretto">
      <p class="nota${t.bozza ? ' conto-bozza' : ''}">${esc(t.nota)}</p>
      <ul class="conto-testo">${t.punti.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${privacy ? informativaCompleta() : ''}</main></div>` };
  }
  const a = statoAccount();
  if (a !== 'accesi') return { key: 'menu:account:spenti', html: pagina('Account', `<p class="nota">${a === undefined ? 'Un momento…' : 'Gli account arrivano presto. Intanto si gioca senza.'}</p>`) };
  if (s.io === undefined) leggiIo();
  const io = s.io, sotto = PAGINE_CONTO.includes(r.id) ? r.id : '';
  if (io && typeof io === 'object'){
    if (io.consensiMancanti?.length) return { key: 'fermo:account:consensi', html: pagina('Account', moduloConsensi()) };
    if (sotto === 'profilo') return { key: 'fermo:account:profilo', html: pagina('Nome e animale', profiloHTML(io), '#/account') };
    if (sotto === 'dispositivi') return { key: 'menu:account:dispositivi', html: pagina('Dispositivi collegati', dispositiviHTML(), '#/account') };
    if (sotto === 'password') return { key: 'fermo:account:password', html: pagina('Cambia la password', cambiaPasswordHTML(), '#/account') };
    if (sotto === 'cancella') return { key: `fermo:account:cancella:${s.rientra}`, html: pagina('Cancelli l’account?', cancellaHTML(), '#/account') };
    return { key: 'menu:account:dentro', html: pagina('Account', dentroHTML(io)) };
  }
  if (io === undefined || io === 'errore' && s.inCorso) return { key: 'menu:account:attesa', html: pagina('Account', '<p class="nota">Un momento…</p>') };
  const fase = s.fase;
  const corpo = fase === 'codice' || fase === 'verifica' ? moduloCodice() : fase === 'password' ? moduloPassword() : fase === 'registra' ? moduloRegistra()
    : fase === 'dimenticata' ? moduloDimenticata() : fase === 'nuova' ? moduloNuova() : moduloEmail();
  const titolo = fase === 'registra' ? 'Nuovo account' : fase === 'dimenticata' || fase === 'nuova' ? 'Nuova password' : 'Entra';
  setTimeout(widgetTurnstile, 0);
  const g26 = sotto === 'tavolo' && fase === 'email';
  return { key: `fermo:account:${fase}${g26 ? ':tavolo' : ''}${s.avviso ? `:${s.avviso}` : ''}`, html: pagina(titolo, `${io === 'errore' ? '<p class="nota">Il server non risponde. Riprova tra poco.</p>' : ''}${g26 ? perche() : ''}${avvisoHTML()}${corpo}`, sotto === 'tavolo' ? '#/gioca' : '#/cammino') };
}

/** A fine partita, solo per chi gioca da ospite e solo con gli account accesi: l'invito a tenere i risultati. Non
 *  ferma niente: è un link verso #/account (l'unione delle partite da ospite parte dopo l'entrata, dopoEntrata). */
export function invitoAccountHTML(st){
  if (st?.table?.phase !== 'fine' || st.me?.seat == null || statoAccount() !== 'accesi') return '';
  if (contoIo() !== 'fuori') return '';
  return `<p class="premi-fine conto-invito"><a class="chip" href="#/account" data-nav>${ICON.entra}<span>Tieni i tuoi risultati: entra con un account</span></a></p>`;
}

// ---------- dopo l'entrata ----------
/** Il nome che il server dà a un account nuovo senza nome (services/api/src/auth.js, nomeAlTavolo): non è un nome scelto. */
const NOME_DI_BASE = 'Giocatore';
/** Nome e animale del telefono sull'account (se non ne ha già), partite da ospite sull'account. Una volta per account. */
async function dopoEntrata(io){
  dimenticaProgressi();
  if (!io?.utente?.id || io.consensiMancanti?.length) return;
  const segno = `desco.ospite-unito.${io.utente.id}`;
  try {
    // il nome e l'animale scelti sul telefono, se l'account ha ancora quelli di base («Giocatore» e «pedina-rossa»:
    // prima l'animale non passava mai, perché il database dà sempre un avatar)
    const nome = savedName(), avatar = savedAnimale();
    const cambia = { ...(nome && (!io.profilo?.nome || io.profilo.nome === NOME_DI_BASE) ? { nome } : {}), ...(avatar && !animaleValido(io.profilo?.avatar) ? { avatar } : {}) };
    if (Object.keys(cambia).length){
      const r = await chiama('/api/io/profilo', cambia, 'PATCH');
      if (r.status === 200 && r.d?.profilo) io.profilo = r.d.profilo;
    }
    // un telefono senza nome prende quello del profilo: al tavolo ci si siede senza scriverlo (10-account-e-tavoli §4).
    // Il nome di base di un account nuovo no: il tavolo chiede il nome (prima si sedeva come «Giocatore»)
    if (!nome && io.profilo?.nome && io.profilo.nome !== NOME_DI_BASE) saveName(io.profilo.nome);
    if (!localStorage.getItem(segno)){
      const r = await chiama('/api/io/ospite', { chiave: guestKey() });
      if (r.status === 200) localStorage.setItem(segno, '1');
    }
  } catch { /* si riprova alla prossima entrata */ }
}
async function entrato(){
  s.io = undefined; s.fase = 'email'; s.sessioni = undefined; s.rientra = false; s.avviso = '';
  const r = await fetch('/api/io', { headers: { accept: 'application/json' } }).catch(() => null);
  s.io = r?.ok ? await r.json() : r?.status === 401 ? 'fuori' : 'errore';
  await dopoEntrata(s.io);
  if (riprendi(s.io)) return;
  // entrati da Google o Apple senza consensi (prima volta): la pagina dell'account li chiede, poi si riprende
  if (s.io?.consensiMancanti?.length && typeof location !== 'undefined' && !location.hash.startsWith('#/account')) location.hash = '#/account';
  ridisegna();
}

const msg = (r, altrimenti) => (r.d?.messaggio && r.d?.errore ? r.d.messaggio : altrimenti);
const SERVER_MUTO = 'Il server non risponde. Riprova tra poco.';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Gli errori dei codici di Better Auth (INVALID_OTP, OTP_EXPIRED, TOO_MANY_ATTEMPTS) e dei limiti. */
const erroreCodice = (r) => (r.status === 429 ? 'Troppi tentativi: riprova più tardi.' : r.d?.code === 'OTP_EXPIRED' ? 'Il codice è scaduto: chiedine un altro.'
  : r.d?.code === 'TOO_MANY_ATTEMPTS' ? 'Troppi tentativi con questo codice: chiedine un altro.' : msg(r, 'Codice sbagliato o scaduto.'));
/** Si ricomincia da capo (sessione scaduta): la pagina torna a «Entra». */
function fuori(){ s.io = 'fuori'; s.fase = 'email'; s.sessioni = undefined; dimenticaProgressi(); ridisegna(); }

/** I moduli data-form="conto-…". err(testo) mostra l'errore nel modulo. → true se l'ha gestito. */
export function moduloConto(f, err){
  const tipo = f.dataset.form;
  if (!tipo?.startsWith('conto-')) return false;
  const bt = f.querySelector('button[type="submit"]');
  const fine = () => bt?.classList.remove('carica');
  const no = (t) => { fine(); err(t); return true; };
  const muto = () => { fine(); err(SERVER_MUTO); };
  bt?.classList.add('carica');
  const v = (n) => !!f.elements[n]?.checked;
  const passo = (fase, avviso = '') => { s.fase = fase; s.avviso = avviso; ridisegna(); };
  if (tipo === 'conto-email' || tipo === 'conto-dimenticata'){
    const email = f.elements.email.value.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return no('Scrivi un’email, come nome@esempio.it.');
    if (chiaveTurnstile() && !s.gettone) return no('Aspetta la verifica qui sopra, poi riprova.');
    s.email = email;
    const nuova = tipo === 'conto-dimenticata';
    chiama(nuova ? '/api/auth/email-otp/request-password-reset' : '/api/auth/email-otp/send-verification-otp', { email, ...(nuova ? {} : { type: 'sign-in' }), ...(s.gettone ? { turnstile: s.gettone } : {}) }).then((r) => {
      fine(); gettoneUsato();
      if (r.status === 200) return passo(nuova ? 'nuova' : 'codice');
      err(r.status === 429 ? 'Troppi codici: riprova tra un’ora.' : msg(r, 'Il codice non è partito. Riprova.'));
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-codice' || tipo === 'conto-verifica'){
    const otp = f.elements.otp.value.trim();
    if (!/^\d{6}$/.test(otp)) return no('Il codice ha 6 cifre.');
    chiama(tipo === 'conto-verifica' ? '/api/auth/email-otp/verify-email' : '/api/auth/sign-in/email-otp', { email: s.email, otp }).then((r) => {
      fine();
      if (r.status === 200) return entrato();
      err(erroreCodice(r));
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-password'){
    const chi = f.elements.chi.value.trim(), password = f.elements.password.value;
    if (!chi || !password) return no('Scrivi l’email (o il nome utente) e la password.');
    const email = chi.includes('@');
    chiama(email ? '/api/auth/sign-in/email' : '/api/auth/sign-in/username', email ? { email: chi.toLowerCase(), password } : { username: chi, password }).then((r) => {
      fine();
      if (r.status === 200) return entrato();
      // email non confermata: il server ha già mandato un codice nuovo (08-api.md §3.1)
      if (r.status === 403 && r.d?.code === 'EMAIL_NOT_VERIFIED' && email){ s.email = chi.toLowerCase(); return passo('verifica', 'Prima conferma l’email: ti abbiamo mandato un codice.'); }
      err(r.status === 401 ? 'Email, nome utente o password sbagliati.' : r.status === 429 ? 'Troppi tentativi sbagliati: riprova tra 15 minuti.' : r.status === 403 ? msg(r, 'Prima conferma l’email: entra con un codice.') : msg(r, 'Non sei entrato. Riprova.'));
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-registra'){
    const username = f.elements.username.value.trim(), email = f.elements.email.value.trim().toLowerCase(), password = f.elements.password.value;
    if (!/^[A-Za-z0-9_.]{3,20}$/.test(username)) return no('Il nome utente ha da 3 a 20 caratteri: lettere, numeri, punto o trattino basso.');
    if (!EMAIL_RE.test(email)) return no('Scrivi un’email, come nome@esempio.it.');
    if (password.length < PASSWORD_MIN) return no(`La password ha almeno ${PASSWORD_MIN} caratteri.`);
    if (!v('privacy') || !v('termini') || !v('eta')) return no('Servono tutte e tre le spunte.');
    if (chiaveTurnstile() && !s.gettone) return no('Aspetta la verifica qui sopra, poi riprova.');
    s.email = email;
    chiama('/api/auth/sign-up/email', { email, password, username, consensi: { privacy: true, termini: true, eta: true }, ...(s.gettone ? { turnstile: s.gettone } : {}) }).then((r) => {
      fine(); gettoneUsato();
      if (r.status === 200) return passo('verifica', 'Ti abbiamo mandato un codice per confermare l’email.');
      err(r.d?.code === 'USERNAME_IS_ALREADY_TAKEN' || r.d?.code === 'USERNAME_IS_ALREADY_TAKEN_PLEASE_TRY_ANOTHER' ? 'Questo nome utente c’è già: scegline un altro.'
        : r.status === 429 ? 'Troppe richieste: riprova tra un minuto.' : msg(r, 'L’account non è nato. Riprova.'));
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-nuova'){
    const otp = f.elements.otp.value.trim(), password = f.elements.password.value;
    if (!/^\d{6}$/.test(otp)) return no('Il codice ha 6 cifre.');
    if (password.length < PASSWORD_MIN) return no(`La password ha almeno ${PASSWORD_MIN} caratteri.`);
    chiama('/api/auth/email-otp/reset-password', { email: s.email, otp, password }).then((r) => {
      fine();
      if (r.status === 200) return passo('password', 'Password cambiata. Entra con quella nuova.');
      err(r.status === 400 && r.d?.errore ? msg(r, 'Non è andata. Riprova.') : erroreCodice(r));
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-consensi'){
    if (!v('privacy') || !v('termini') || !v('eta')) return no('Servono tutte e tre le spunte.');
    chiama('/api/io/consensi', { privacy: true, termini: true, eta: true }).then((r) => {
      fine();
      if (r.status === 200) return entrato();
      err(msg(r, 'Non è andata. Riprova.'));
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-profilo'){
    const nome = f.elements.nome.value.trim();
    const scelto = f.querySelector('[data-act="animale"][aria-checked="true"]')?.dataset.id || savedAnimale();
    if (!nome) return no('Scrivi il tuo nome.');
    if (nome.length > 16 || /[<>]/.test(nome)) return no('Il nome ha al massimo 16 caratteri, senza < e >.');
    chiama('/api/io/profilo', { nome, avatar: scelto }, 'PATCH').then((r) => {
      fine();
      if (r.status === 200){ saveName(nome); saveAnimale(scelto); if (s.io && typeof s.io === 'object') s.io.profilo = r.d?.profilo || { ...s.io.profilo, nome, avatar: scelto }; s.avviso = 'Nome e animale salvati.'; if (typeof location !== 'undefined') location.hash = '#/account'; return; }
      if (r.status === 401) return fuori();
      err(msg(r, 'Non è andata. Riprova.'));
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-cambia'){
    const ora = f.elements.ora.value, password = f.elements.password.value;
    if (!ora) return no('Scrivi la password di adesso.');
    if (password.length < PASSWORD_MIN) return no(`La password nuova ha almeno ${PASSWORD_MIN} caratteri.`);
    chiama('/api/auth/change-password', { currentPassword: ora, newPassword: password }).then((r) => {
      fine();
      if (r.status === 200){ s.avviso = 'Password cambiata.'; if (typeof location !== 'undefined') location.hash = '#/account'; return; }
      if (r.status === 401) return fuori();
      err(r.d?.code === 'INVALID_PASSWORD' ? 'La password di adesso è sbagliata.' : msg(r, 'Non è andata. Riprova.'));
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-cancella'){
    if (f.elements.conferma.value.trim() !== 'CANCELLA') return no('Scrivi CANCELLA, tutto maiuscolo.');
    chiama('/api/io', { conferma: 'CANCELLA' }, 'DELETE').then((r) => {
      fine();
      if (r.status === 200){ s.avviso = 'Account cancellato.'; locale.set(DOPO, null); fuori(); if (typeof location !== 'undefined') location.hash = '#/account'; return; }
      if (r.status === 403 && r.d?.errore === 'riverifica'){ s.rientra = true; return ridisegna(); }
      if (r.status === 401) return fuori();
      err(msg(r, 'Non è andata. Riprova.'));
    }).catch(muto);
    return true;
  }
  fine();
  return false;
}

/** Scarica i dati dell'account (GET /api/io/dati) come file. */
async function scaricaDati(avviso){
  try {
    const r = await fetch('/api/io/dati', { headers: { accept: 'application/json' } });
    if (r.status === 401) return fuori();
    if (!r.ok) return avviso('Il file non arriva. Riprova tra poco.');
    const url = URL.createObjectURL(await r.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: 'desco-i-miei-dati.json' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch { avviso(SERVER_MUTO); }
}
/** Google o Apple: il server dà l'indirizzo del fornitore, la pagina ci va e torna qui (ritornoAccesso). */
function conFornitore(provider, avviso){
  const callbackURL = typeof location !== 'undefined' ? location.pathname || '/' : '/';
  chiama('/api/auth/sign-in/social', { provider, callbackURL }).then((r) => {
    if (r.status === 200 && typeof r.d?.url === 'string'){
      try { sessionStorage.setItem(OAUTH, '1'); } catch { /* */ }
      location.assign(r.d.url);
      return;
    }
    avviso(r.status === 429 ? 'Troppe richieste: riprova tra un minuto.' : 'Non è andata: riprova.');
  }).catch(() => avviso(SERVER_MUTO));
}

/** I pulsanti data-act="conto-…". avviso(testo): l'avviso breve in basso. → true se l'ha gestito. */
export function azioneConto(act, el = null, { avviso = () => {} } = {}){
  const fase = (f) => { s.fase = f; s.avviso = ''; ridisegna(); return true; };
  if (act === 'conto-password') return fase('password');
  if (act === 'conto-email') return fase('email');
  if (act === 'conto-registra') return fase('registra');
  if (act === 'conto-dimenticata') return fase('dimenticata');
  if (act === 'conto-google' || act === 'conto-apple'){ conFornitore(act.slice(6), avviso); return true; }
  if (act === 'conto-esci'){
    chiama('/api/auth/sign-out', {}).finally(() => { s.avviso = ''; fuori(); });
    return true;
  }
  if (act === 'conto-esci-tutti'){
    // tutte le sessioni, anche questa: il server toglie anche il cookie di questo dispositivo (10-account-e-tavoli.md §6)
    chiama('/api/auth/revoke-sessions', {}).catch(() => null)
      .finally(() => { s.avviso = 'Sei uscito da tutti i dispositivi.'; fuori(); if (typeof location !== 'undefined') location.hash = '#/account'; });
    return true;
  }
  if (act === 'conto-scollega'){
    const token = el?.dataset?.token;
    if (!token) return true;
    chiama('/api/auth/revoke-session', { token }).then((r) => {
      if (r.status === 401) return fuori();
      if (r.status !== 200) return avviso('Non è andata. Riprova.');
      s.sessioni = Array.isArray(s.sessioni) ? s.sessioni.filter((x) => x.token !== token) : undefined;
      avviso('Dispositivo scollegato');
      ridisegna();
    }).catch(() => avviso(SERVER_MUTO));
    return true;
  }
  if (act === 'conto-dati'){ scaricaDati(avviso); return true; }
  if (act === 'conto-rientra'){
    // la cancellazione chiede di essere entrati da poco: si esce, si rientra e si torna qui
    locale.set(DOPO, JSON.stringify({ tipo: 'vai', hash: '#/account/cancella', quando: Date.now() }));
    chiama('/api/auth/sign-out', {}).finally(() => { fuori(); if (typeof location !== 'undefined') location.hash = '#/account'; });
    return true;
  }
  return false;
}
