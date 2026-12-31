// Desco · l'account (G27, 18/12/2026: «come in ogni piattaforma»; G10, G14, G26). L'account è facoltativo per giocare:
// si entra in un tavolo da ospite («Gioca come ospite»). Serve per APRIRE un tavolo con gli amici (G26,
// docs/piattaforma/10-account-e-tavoli.md): «Con gli amici» senza account porta ad «Accedi», e dopo l'entrata il tavolo si
// apre da solo (l'azione in sospeso, anche dopo il giro da Google o Apple).
// Le pagine, con i nomi che usano tutti:
//   #/accedi                   email e password, «Password dimenticata?», «Non hai ancora un account? Registrati»
//   #/registrati               un modulo solo: nome, cognome, data di nascita, sesso, nazionalità, città, email, password due
//                              volte, termini, informativa, novità via email (facoltative). Dopo si è dentro.
//   #/password-dimenticata     l'email; arriva un link (un'ora, una volta sola)
//   #/nuova-password/<gettone> la password nuova, due volte
//   #/conferma-email/<gettone> il link dell'email: conferma l'indirizzo (o il nuovo indirizzo)
//   #/profilo[/pagina]         dati personali, email, password, preferenze (nome al tavolo, animale, novità),
//                              dispositivi collegati, scarica i dati, cancella, Esci
// #/account[/…] resta come strada vecchia. La TV non mostra mai queste pagine (schermoTV). Le regole dei campi sono le
// stesse del server (packages/giocatore/src/anagrafica.js); il server le ricontrolla sempre. Contratto delle rotte:
// docs/piattaforma/08-api.md. Prove: test/hub/conto.test.mjs.
import { esc } from './cards.js';
import { ICON } from './icons.js';
import { statoAccount, statoPronto, chiaveTurnstile, dimenticaProgressi, riquadroCamminoHTML, accessoAcceso, preparaProgressi } from './premi.js';
import { prendiPresto } from './presto.js';
import { guestKey, savedName, savedAnimale, savedColore, saveName, saveAnimale } from './net.js';
import { sceltaGiocatoreHTML } from './giocatore.js';
import { pedinaHTML } from './dati.js';
import { quando } from './formati.js';
import { gameInfo } from '../../../games/catalog.js';
import { LINGUA } from '../../../games/indirizzi.js';
import { paroleTavolo, daTavolo } from './parole-tavolo.js';
import { animaleValido } from '../../../packages/giocatore/src/avatar.js';
import { PAESI, PASSWORD_MIN, PASSWORD_MAX, NOME_MAX, CITTA_MAX, EMAIL_MAX, NASCITA_MINIMA, ETA_MINIMA, nascitaMassima, oggiRoma, erroreCampo, CAMPI_ANAGRAFICA, SESSI } from '../../../packages/giocatore/src/anagrafica.js';
import { TERMINI } from './termini.js';
import { sceltaHTML } from './consenso.js';

export { PASSWORD_MIN };
/** Le pagine dell'account (main.js le manda qui). */
export const VISTE_CONTO = new Set(['accedi', 'registrati', 'password-dimenticata', 'nuova-password', 'conferma-email', 'profilo', 'testi']);
/** Le pagine dentro #/profilo/<id>. */
export const PAGINE_PROFILO = Object.freeze(['dati', 'email', 'password', 'preferenze', 'animale', 'dispositivi', 'cancella']);
/** La strada vecchia #/account[/id] (G26) → la rotta nuova. */
export function rottaVecchiaAccount(id){
  if (id === 'tavolo') return { page: 'menu', view: 'accedi' };
  if (id === 'profilo') return { page: 'menu', view: 'profilo', id: 'preferenze' };
  return { page: 'menu', view: 'profilo', id: PAGINE_PROFILO.includes(id) ? id : null };
}

/** Questo schermo è una TV (il ricevitore Cast o della Presentation API, o il browser di una smart TV)? La TV mostra il
 *  tavolo e non mostra mai le pagine per entrare o registrarsi (richiesta di Sergio del 18/12/2026): si entra dal
 *  telefono. */
export function schermoTV(ua = globalThis.navigator?.userAgent || ''){
  if (globalThis.document?.documentElement?.dataset?.ricevitore === '1') return true;
  return /SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|CrKey|BRAVIA|GoogleTV|Android TV|\bAFT[A-Z]|AppleTV|Roku/i.test(ua);
}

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
    'Il tavolo si cancella dal server, con tutto quello che contiene, quando nessuno è collegato da 5 minuti o quando nessuno gioca più. Se resta accesa solo la TV, si cancella dopo 30 minuti.',
    'Se apri un tavolo a tutti, chi è su Desco vede il gioco, quante persone ci sono e quanti posti sono liberi. A quel tavolo gli altri vedono il tuo animale, non il nome che hai scritto.',
    'Se il capotavola toglie una persona da un tavolo aperto a tutti, o se qualcuno la segnala, il tavolo lo ricorda con le stesse impronte finché non si cancella. Noi contiamo solo quante volte succede, senza sapere a chi.',
    'Se entri in una lega tra amici, la lega tiene il tuo nome, i tuoi punti e la stessa impronta, e gli altri della lega vedono nome e punti. La lega si cancella al più tardi 30 giorni dopo la fine. Una lega sempre aperta si cancella dopo 90 giorni senza partite.',
    'Desco è ospitato da Cloudflare, che vede il tuo indirizzo IP per farti arrivare le pagine e per difendere il sito dagli abusi. Desco non tiene un registro delle richieste con il tuo indirizzo IP. I server di Cloudflare possono trovarsi anche fuori dall’Unione europea.',
    'Per capire quante persone arrivano e quante partite si giocano, Desco tiene dei conteggi: le visite, il social o l’invito da cui arrivano, i tavoli aperti, le partite cominciate e finite, con il gioco e quanti giocano. Sono solo numeri totali, senza il tuo nome, senza il tuo indirizzo IP e senza un codice che ti riconosce, e per farli non si salva niente sul telefono. La visita e il link da cui arrivi si contano solo se accetti nel riquadro «Cookie e statistiche». Restano 3 mesi su Cloudflare.',
    'Se accetti, la pagina carica anche Cloudflare Web Analytics, che conta le pagine viste e il tempo di caricamento senza cookie e senza un codice che ti riconosce. Questi dati possono andare negli Stati Uniti. Sulla TV non parte.',
    'Se colleghi la TV con Chromecast da un telefono Android, il telefono e la TV scaricano un programma di Google. Google vede il loro indirizzo IP.',
  ] },
});
/** Le righe in più dell'informativa quando gli account sono accesi (in produzione dal 19/12/2026, G27). Vengono da
 *  docs/piattaforma/07-dati-personali.md e dicono i dati della registrazione con il loro scopo
 *  (packages/giocatore/src/anagrafica.js) e i servizi che li trattano; il testo completo è quello di Iubenda. I termini
 *  d'uso sono in termini.js (TERMINI, scritti da LEG: docs/legale/termini-d-uso.md). */
export const TESTI_ACCOUNT = Object.freeze({
  privacy: [
    'Con l’account conserviamo l’email, il nome e il cognome, la data di nascita, il sesso, la nazionalità e la città, il nome che usi al tavolo, l’animale scelto, i consensi, le partite, le statistiche, i punti, i Descoin e i traguardi.',
    'La data di nascita serve a controllare che tu abbia almeno 14 anni. Il nome e il cognome servono a riconoscerti quando chiedi i tuoi dati o la cancellazione. La nazionalità e la città servono per statistiche senza nomi e, quando ci saranno, per le classifiche per paese e per città. Il sesso serve solo per contare quanti uomini e quante donne giocano, senza nomi, e puoi rispondere «Preferisco non dichiararlo».',
    'Al tavolo e nelle classifiche gli altri vedono solo il nome al tavolo e l’animale. Il cognome, la data di nascita, il sesso, la città e l’email non li vede nessun altro.',
    'Della password conserviamo solo un’impronta, non la password in chiaro.',
    'Le email con le novità di Desco arrivano solo se le chiedi, e dal profilo puoi smettere quando vuoi.',
    'Un account che non conferma l’email entro 7 giorni si cancella da solo.',
    'Anche le registrazioni e le email confermate si contano solo come numeri totali, senza sapere di chi sono.',
    'Puoi scaricare i tuoi dati e cancellare il tuo account quando vuoi. I risultati delle partite restano, ma senza il tuo nome.',
    'I dati dell’account stanno in un database di Neon, su server a Francoforte, in Germania.',
    'Le email per confermare l’indirizzo e per cambiare la password le manda Cloudflare.',
    'Nei moduli per entrare e per registrarti Cloudflare Turnstile controlla che a scrivere sia una persona e non un programma.',
    'Quando scegli una password controlliamo che non sia tra quelle già finite in rete, con il servizio Have I Been Pwned: gli mandiamo solo i primi 5 caratteri di un’impronta della password, mai la password.',
  ],
});
/** Il testo da mostrare. «termini»: i termini d'uso di TERMINI (uguali con e senza account) → { titolo, nota, breve,
 *  sezioni }.
 *  Ogni altro id: l'informativa in breve, con le righe dell'account se sono accesi → { titolo, nota, punti }. */
export function testoPer(id, account = statoAccount()){
  const nomi = fornitoriAccesi();
  if (id === 'termini') return { titolo: 'Termini e condizioni', nota: `Aggiornati il ${TERMINI.aggiornati}.`, breve: TERMINI.breve, sezioni: !nomi ? TERMINI.sezioni
    // se Google, Apple o gli altri sono accesi, in fondo all'articolo «L'account» va questa riga
    : TERMINI.sezioni.map((x) => (x.id === 'account' ? { ...x, punti: [...x.punti, `Se entri con ${nomi}, valgono anche le loro condizioni.`] } : x)) };
  const t = TESTI.privacy;
  if (account !== 'accesi') return { ...t };
  return { titolo: t.titolo, nota: 'Queste righe dicono in breve che cosa succede ai tuoi dati, con l’account o senza. Il testo completo è nell’informativa qui sotto.',
    punti: [...t.punti, ...TESTI_ACCOUNT.privacy, ...(nomi ? [rigaFornitori(nomi)] : [])] };
}
/** «Google», «Apple» o «Google o Apple» quando il server li ha accesi, altrimenti ''. */
function fornitoriAccesi(){
  const n = FORNITORI.filter(([id]) => accessoAcceso(id)).map(([, x]) => x);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} o ${n.at(-1)}` : (n[0] || '');
}
/** Che cosa arriva da Google e Apple (auth.js: identificativo, email, nome di battesimo; niente foto, token non salvati). */
export function rigaFornitori(nomi){
  return `Se entri con ${nomi}, da loro riceviamo solo l’email, il nome di battesimo e un codice che dice che sei sempre tu. Non riceviamo la tua password né la foto, e non usiamo i tuoi dati di ${nomi} per altro. ${nomi} vede che hai usato il tuo account per entrare in Desco.`;
}


let ridisegna = () => {};
export const impostaRidisegnoConto = (fn) => { ridisegna = fn; };

// io: GET /api/io (undefined = da chiedere, 'fuori', 'errore', oggetto). avviso: una riga sopra il modulo (esito
// dell'ultimo passo). email: l'ultima scritta (resta tra Accedi, Registrati e Password dimenticata). daDove: la pagina da
// cui si è arrivati ad Accedi (ci si torna dopo l'entrata). mandata: l'email a cui è partito il link della password.
// conferme: gettone → esito del link dell'email. sessioni: GET /api/auth/list-sessions; mia: l'id di questa sessione.
const VUOTO = { io: undefined, inCorso: false, gettone: '', avviso: '', avvisoDa: 0, email: '', daDove: '', mandata: '', sessioni: undefined, mia: null, rientra: false, svegliato: 0 };
const s = { ...VUOTO, conferme: new Map() };
/** Per le prove. */
export function _impostaConto(x = {}){ Object.assign(s, VUOTO, { conferme: new Map() }, x); }
/** Chi è entrato, come lo sa la pagina: 'fuori', un oggetto, o undefined/'errore' (non si sa). Se non si sa, si chiede. */
export function contoIo(){ if (s.io === undefined && statoAccount() === 'accesi') leggiIo(); return s.io; }
/** Quando si sa se gli account sono accesi e chi è entrato (per un foglio già aperto, che il ridisegno non tocca). */
export async function contoPronto(){
  await statoPronto();
  if (s.io === undefined && statoAccount() === 'accesi') await leggiIo();
  return s.io;
}
const dentro = (io = s.io) => !!io && typeof io === 'object';
/** Mancano consensi o dati personali (account di prima, entrato con Google, o appena ripreso con la password nuova)? */
const manca = (io) => !!(io?.consensiMancanti?.length || io?.datiMancanti?.length);

async function chiama(url, corpo, metodo = 'POST'){
  // x-lingua: la lingua delle email che partono da qui (conferma, password nuova)
  const r = await fetch(url, { method: metodo, headers: { 'content-type': 'application/json', accept: 'application/json', 'x-lingua': LINGUA }, ...(corpo ? { body: JSON.stringify(corpo) } : {}) });
  const d = await r.json().catch(() => null);
  if (d?.errore){
    await paroleTavolo();
    if (d.messaggio) d.messaggio = daTavolo(d.messaggio);
    for (const x of d.campi || []) x.messaggio = daTavolo(x.messaggio);
  }
  return { status: r.status, d };
}
function leggiIo(){
  if (s.inCorso) return s.inCorso;
  s.inCorso = (prendiPresto('io') || fetch('/api/io', { headers: { accept: 'application/json' } }))   // la prima: già partita (presto.js)
    .then(async (r) => { s.io = r.status === 401 ? 'fuori' : r.ok ? await r.json() : 'errore'; })
    .catch(() => { s.io = 'errore'; })
    .finally(() => { s.inCorso = false; if (dentro()) preparaProgressi(); ridisegna(); });
  return s.inCorso;
}
/** «Accedi», «Registrati», «Password dimenticata?»: il database si sveglia mentre si scrive (GET /api/sveglia,
 *  services/api/src/rotte-base.js). Al massimo una volta ogni 4 minuti: si ferma dopo 5 senza domande. */
function sveglia(){
  if (Date.now() - s.svegliato < 4 * 60_000) return;
  s.svegliato = Date.now();
  fetch('/api/sveglia', { headers: { accept: 'application/json' } }).catch(() => {});
}
const vai = (hash, { sostituisci = false } = {}) => {
  if (typeof location === 'undefined') return;
  if (sostituisci) location.replace(hash); else location.hash = hash;
};

/** Le pagine dell'account e dei testi: da lì non si torna dopo l'entrata. */
const PAGINA_CONTO = /^#\/(?:accedi|registrati|password-dimenticata|nuova-password|conferma-email|account|testi|profilo)(?:\/|$)/;
/** main.js, a ogni cambio di pagina: la pagina che si lascia, per tornarci dopo «Accedi». */
export function ricordaPagina(hash = ''){ if (hash && hash.startsWith('#/') && !PAGINA_CONTO.test(hash)) s.daDove = hash; }

// ---------- l'azione in sospeso (G26) ----------
// «Con gli amici» senza account: si ricorda che cosa si voleva fare e, appena entrati con i dati completi, lo si fa.
// Sul telefono (localStorage), perché Google e Apple riaprono la pagina da capo; vale 30 minuti, poi si dimentica.
const DOPO = 'desco.dopo-accesso', OAUTH = 'desco.oauth', VITA_DOPO = 30 * 60_000;
const locale = {
  get(k){ try { return globalThis.localStorage?.getItem(k) ?? null; } catch { return null; } },
  set(k, v){ try { if (v == null) globalThis.localStorage?.removeItem(k); else globalThis.localStorage?.setItem(k, v); } catch { /* navigazione privata */ } },
};
// Uscire dall'account è anche lasciare il tavolo (Sergio, 23/12/2026): il posto è del telefono, non della sessione, e
// senza questo restava. main.js: domanda() → { titolo, testo } se il telefono è a un tavolo, altrimenti null; lascia() →
// lascia i tavoli; conferma({ titolo, testo, si, no, onSi }): il foglio della domanda.
let uscitaTavolo = { domanda: () => null, lascia: () => {}, conferma: (x) => x.onSi() };
export const impostaUscitaTavolo = (x) => { uscitaTavolo = { ...uscitaTavolo, ...x }; };
/** Prima di uscire: con un tavolo aperto lo si chiede; poi si lascia il tavolo e si esce. */
function primaDiUscire(esci){
  const via = () => { uscitaTavolo.lascia(); esci(); }, d = uscitaTavolo.domanda();
  if (d) uscitaTavolo.conferma({ ...d, si: 'Esci', no: 'Resta', onSi: via }); else via();
}
let eseguiDopo = () => {};
/** main.js: che cosa fare con un'azione ripresa ({ tipo: 'apri', extra } apre il tavolo; { tipo: 'vai', hash }). */
export const impostaDopoAccesso = (fn) => { eseguiDopo = fn; };
/** Ricorda l'azione e porta ad «Accedi». Se la pagina credeva di essere entrata, chiede di nuovo chi è (il server ha
 *  detto di no: sessione scaduta, consensi o dati mancanti): da entrati «Accedi» porta a «Completa i dati». */
export function chiediAccount(azione, { dove = '#/accedi' } = {}){
  locale.set(DOPO, JSON.stringify({ ...azione, quando: Date.now() }));
  if (dentro()) s.io = undefined;
  s.avviso = '';
  vai(dove);
}
/** Un tavolo si è aperto (o l'azione non serve più): niente da riprendere dopo l'entrata. */
export const dimenticaAzione = () => locale.set(DOPO, null);
/** L'azione in sospeso, se è ancora fresca. */
export function azioneInSospeso(adesso = Date.now()){
  let a = null; try { a = JSON.parse(locale.get(DOPO) || 'null'); } catch { /* */ }
  if (!a || typeof a !== 'object' || !(adesso - Number(a.quando) < VITA_DOPO)){ if (a) locale.set(DOPO, null); return null; }
  return a;
}
/** Entrati con i dati completi: l'azione in sospeso si fa (una volta). → true se c'era. */
function riprendi(io){
  if (!dentro(io) || manca(io)) return false;
  const a = azioneInSospeso();
  if (!a) return false;
  locale.set(DOPO, null);
  eseguiDopo(a);
  return true;
}
/** Gli errori del ritorno da Google e Apple (/?accesso=errore&error=<codice>, 08-api.md §3.1). */
export function testoErroreOAuth(codice){
  // un account con la stessa email c'è già e il fornitore non ha confermato l'email (Facebook), o è l'email nascosta
  // di Apple: non si collega da solo. Si entra con la password (o con «Password dimenticata?»)
  if (codice === 'account_not_linked' || codice === 'collega_dal_profilo') return 'C’è già un account con questa email. Accedi con email e password.';
  if (codice === 'email_not_found') return 'Non abbiamo ricevuto l’email dal tuo account. Registrati con email e password.';
  return 'Non siamo riusciti a completare l’accesso. Riprova.';
}
/** All'apertura della pagina (main.js): il ritorno da Google o Apple. Con un errore «Accedi» lo dice; senza, si legge
 *  chi è entrato e si riprende l'azione in sospeso. */
export function ritornoAccesso(){
  if (typeof location === 'undefined') return;
  const q = new URLSearchParams(location.search);
  let tornato = false;
  try { tornato = sessionStorage.getItem(OAUTH) === '1'; sessionStorage.removeItem(OAUTH); } catch { /* */ }
  if (q.get('accesso') === 'errore'){
    try { history.replaceState(null, '', `${location.pathname}${location.hash}`); } catch { /* */ }
    s.avviso = testoErroreOAuth(q.get('error') || '');
    if (!location.hash.startsWith('#/accedi')) location.hash = '#/accedi';
    return;
  }
  if (tornato) entrato({ verso: azioneInSospeso() ? '' : '#/profilo' });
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

// ---------- i pezzi delle pagine ----------
const testa = (titolo, indietro = '#/') => `<header class="barra"><a class="tondo tondo-barra" href="${indietro}" data-nav aria-label="Indietro"><span class="tondo-ico">${ICON.indietro}</span></a><h1 class="barra-titolo">${titolo}</h1></header>`;
const pagina = (titolo, corpo, indietro) => `<div class="pagina conto">${testa(titolo, indietro)}<main class="contenuto stretto">${corpo}</main></div>`;
const errore = '<p class="errore" role="alert" hidden></p>';
const avvisoHTML = () => (s.avviso ? `<p class="conto-avviso" role="status">${esc(s.avviso)}</p>` : '');
const link = (act, testo) => `<button class="link" type="button" data-act="${act}">${testo}</button>`;
const attesa = (titolo, indietro) => ({ key: 'menu:account:attesa', html: pagina(titolo, '<p class="nota">Un momento…</p>', indietro) });

/** Un campo con l'etichetta sopra e il suo errore sotto (si accende in moduloConto, segnaCampi). */
function campo(nome, etichetta, input, nota = ''){
  return `<div class="conto-campo" data-campo="${nome}"><label for="conto-${nome}">${etichetta}</label>${input}${nota}<p class="errore-campo" id="conto-${nome}-errore" hidden></p></div>`;
}
const descritto = (nome, nota = false) => `aria-describedby="${nota ? `conto-${nome}-nota ` : ''}conto-${nome}-errore"`;
const testo = (nome, valore, { ac, max, extra = '' } = {}) => `<input id="conto-${nome}" name="${nome}" type="text" autocomplete="${ac}" maxlength="${max}" required value="${esc(valore || '')}" ${descritto(nome)} ${extra}>`;
const emailInput = (nome = 'email', valore = s.email) => `<input id="conto-${nome}" name="${nome}" type="email" autocomplete="email" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="${EMAIL_MAX}" required value="${esc(valore || '')}" ${descritto(nome)}>`;
/** La password con «Mostra» / «Nascondi» (azioneConto, conto-mostra). */
function campoPassword(nome, etichetta, ac, nota = ''){
  const n = nota ? `<p class="nota" id="conto-${nome}-nota">${nota}</p>` : '';
  return campo(nome, etichetta, `<div class="campo-password"><input id="conto-${nome}" name="${nome}" type="password" autocomplete="${ac}" maxlength="${PASSWORD_MAX}" required ${descritto(nome, !!nota)}>
    <button class="mostra" type="button" data-act="conto-mostra" aria-controls="conto-${nome}" aria-pressed="false" aria-label="Mostra la password">Mostra</button></div>`, n);
}
const notaPassword = `Almeno ${PASSWORD_MIN} caratteri. Va bene anche una frase.`;

/** I paesi in italiano (Intl.DisplayNames), in ordine alfabetico, con l'Italia per prima. */
let paesi = null;
function nomiPaesi(){
  if (paesi) return paesi;
  let dn = null; try { dn = new Intl.DisplayNames(['it'], { type: 'region' }); } catch { /* browser vecchio: il codice */ }
  const nome = (c) => { try { return dn?.of(c) || c; } catch { return c; } };
  paesi = PAESI.map((c) => [c, nome(c)]).sort((a, b) => a[1].localeCompare(b[1], 'it'));
  return paesi;
}
function sceltaPaese(valore = ''){
  const v = String(valore || '').toUpperCase(), opz = ([c, n]) => `<option value="${c}"${c === v ? ' selected' : ''}>${esc(n)}</option>`;
  const tutti = nomiPaesi(), italia = tutti.find(([c]) => c === 'IT');
  return `<select id="conto-nazionalita" name="nazionalita" required ${descritto('nazionalita')}><option value=""${v ? '' : ' selected'}>Scegli</option>${italia ? opz(italia) : ''}<option disabled>──────────</option>${tutti.filter(([c]) => c !== 'IT').map(opz).join('')}</select>`;
}
/** Il sesso: tre risposte, la terza per chi non lo vuole dire (Sergio, 19/12/2026). */
const sceltaSesso = (valore = '') => `<select id="conto-sesso" name="sesso" required ${descritto('sesso')}><option value=""${valore ? '' : ' selected'}>Scegli</option>${SESSI.map(([v, n]) => `<option value="${v}"${v === valore ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
/** I sei dati personali (registrazione, «I tuoi dati», «Completa i dati»), con i valori di adesso. */
function campiAnagrafica(u = {}){
  return `<div class="conto-riga">${campo('nome', 'Nome', testo('nome', u.nome, { ac: 'given-name', max: NOME_MAX }))}${campo('cognome', 'Cognome', testo('cognome', u.cognome, { ac: 'family-name', max: NOME_MAX }))}</div>
    ${campo('nascita', 'Data di nascita', `<input id="conto-nascita" name="nascita" type="date" autocomplete="bday" min="${NASCITA_MINIMA}" max="${nascitaMassima(oggiRoma())}" required value="${esc(u.nascita || '')}" ${descritto('nascita', true)}>`, `<p class="nota" id="conto-nascita-nota">Devi avere almeno ${ETA_MINIMA} anni.</p>`)}
    ${campo('sesso', 'Sesso', sceltaSesso(u.sesso))}
    ${campo('nazionalita', 'Nazionalità', sceltaPaese(u.nazionalita))}
    ${campo('citta', 'Città', testo('citta', u.citta, { ac: 'address-level2', max: CITTA_MAX }))}`;
}
/** Termini e informativa (obbligatori) e le novità (facoltative). I testi si aprono in un'altra scheda: il modulo resta. */
const consensiHTML = ({ novita = true } = {}) => `<div class="conto-campo" data-campo="consensi">
      <label class="spunta"><input type="checkbox" name="termini" required> <span>Accetto i <a class="link" href="#/testi/termini" target="_blank" rel="noopener">termini</a></span></label>
      <label class="spunta"><input type="checkbox" name="privacy" required> <span>Ho letto <a class="link" href="#/testi/privacy" target="_blank" rel="noopener">l’informativa sulla privacy</a></span></label>
      <p class="errore-campo" id="conto-consensi-errore" hidden></p></div>
    ${novita ? '<label class="spunta"><input type="checkbox" name="marketing"> <span>Voglio ricevere via email le novità di Desco (facoltativo)</span></label>' : ''}`;

/** Google e Apple, se il server li ha accesi: in cima, per entrare con un tocco (richiesta di Sergio del 20/12/2026),
 *  e sotto il modulo con email e password, che resta sempre (G27). Lo stesso pulsante serve per entrare e per
 *  registrarsi: chi arriva la prima volta completa i dati e i consensi dopo («Completa i tuoi dati»). */
function fornitori(){
  const b = FORNITORI.filter(([id]) => accessoAcceso(id));
  return b.length ? `<div class="conto-fornitori">${b.map(([id, nome]) => `<button class="btn conto-${id}" type="button" data-act="conto-${id}">${FORNITORE[id]}<span>Continua con ${nome}</span></button>`).join('')}</div><p class="conto-oppure"><span>oppure con l’email</span></p>` : '';
}
// nell'ordine dei pulsanti: Google, Facebook (pubblico più grande, richiesta del 20/12/2026), Apple
const FORNITORI = [['google', 'Google'], ['microsoft', 'Microsoft'], ['facebook', 'Facebook'], ['apple', 'Apple']];
// i segni dei fornitori come chiedono le loro regole: la «G» a quattro colori su un pulsante bianco
// (developers.google.com/identity/branding-guidelines) e la mela bianca su un pulsante nero (Apple, Human Interface
// Guidelines, «Sign in with Apple»); i quattro quadrati su bianco con bordo #8C8C8C (Microsoft, «Sign in with Microsoft» branding); la «f» bianca su blu #1877F2 (Meta, linee guida del marchio Facebook); il nome è
// scritto accanto
const FORNITORE = {
  google: '<svg class="ico" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  microsoft: '<svg class="ico" viewBox="0 0 21 21" aria-hidden="true"><path fill="#f25022" d="M1 1h9v9H1z"/><path fill="#7fba00" d="M11 1h9v9h-9z"/><path fill="#00a4ef" d="M1 11h9v9H1z"/><path fill="#ffb900" d="M11 11h9v9h-9z"/></svg>',
  facebook: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"/></svg>',
  apple: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7a4.5 4.5 0 0 0-3.5-1.9c-1.5-.2-2.9.9-3.7.9s-1.9-.9-3.2-.8a4.8 4.8 0 0 0-4 2.4c-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8 2.1-1.2 2.9-2.4a10 10 0 0 0 1.3-2.7 4.2 4.2 0 0 1-2.4-4zM14 5.6A4.2 4.2 0 0 0 15 2.5a4.3 4.3 0 0 0-2.8 1.5 4 4 0 0 0-1 3c1.1 0 2.1-.5 2.8-1.4z"/></svg>',
};
/** G26: perché serve l'account, e le strade senza: sedersi al tavolo di un altro, il computer. */
function perche(){
  const a = azioneInSospeso();
  if (a?.tipo !== 'apri') return '';
  const id = a.extra?.game, g = id && gameInfo(id);
  const frase = a.extra?.aperto ? '<b>Per aprire un tavolo a tutti serve un account.</b> Per sederti al tavolo di un altro non serve.'
    : '<b>Per aprire un tavolo con gli amici serve un account.</b> Per unirti a un tavolo già aperto non serve.';
  return `<div class="conto-perche"><p>${frase}</p>
    ${g?.computer && g.stato === 'gioca' ? `<p class="altri-link conto-computer"><a class="link" href="#/gioco/${g.id}/computer" data-nav>${ICON.bot}Gioca contro il computer</a></p>` : ''}</div>`;
}

// ---------- fuori: Accedi, Registrati, Password dimenticata, Nuova password ----------
function schermoAccedi({ server = true } = {}){
  setTimeout(sveglia, 0);
  const g26 = perche();
  return { key: `fermo:accedi${g26 ? ':tavolo' : ''}${s.avviso ? `:${s.avviso}` : ''}`, html: pagina('Accedi', `${server && s.io === 'errore' ? '<p class="nota">Il server non risponde. Riprova tra poco.</p>' : ''}${g26}${avvisoHTML()}
    ${fornitori()}
    <form class="conto-modulo" data-form="conto-accedi" novalidate>
    ${campo('email', 'Email', emailInput())}
    ${campoPassword('password', 'Password', 'current-password')}
    <p class="conto-dimenticata"><a class="link" href="#/password-dimenticata" data-nav>Password dimenticata?</a></p>
    ${errore}<button class="btn" type="submit">Accedi</button></form>
    <p class="conto-altro">Non hai ancora un account? <a class="link" href="#/registrati" data-nav>Registrati</a></p>
    <p class="altri-link conto-ospite"><a class="link" href="#/entra" data-nav>${ICON.entra}Gioca come ospite</a></p>`, s.daDove || '#/') };
}
function schermoRegistrati(){
  setTimeout(widgetTurnstile, 0); setTimeout(sveglia, 0);
  return { key: `fermo:registrati${s.avviso ? `:${s.avviso}` : ''}`, html: pagina('Registrati', `${perche()}${avvisoHTML()}
    <p class="nota conto-eta">A Desco possono giocare tutti, anche senza account. Per registrarti devi avere almeno ${ETA_MINIMA} anni.</p>
    ${fornitori()}
    <form class="conto-modulo" data-form="conto-registrati" novalidate>
    ${campiAnagrafica()}
    ${campo('email', 'Email', emailInput())}
    ${campoPassword('password', 'Password', 'new-password', notaPassword)}
    ${campoPassword('conferma', 'Conferma password', 'new-password')}
    ${consensiHTML()}
    ${umano()}
    ${errore}<button class="btn" type="submit">Crea l’account</button></form>
    <p class="conto-altro">Hai già un account? <a class="link" href="#/accedi" data-nav>Accedi</a></p>`, '#/accedi') };
}
function schermoDimenticata(){
  if (s.mandata) return { key: `fermo:dimenticata:mandata:${s.mandata}`, html: pagina('Password dimenticata', `<p class="conto-avviso" role="status">Se c’è un account con ${esc(s.mandata)}, tra poco riceverai un’email con un link per scegliere una nuova password. Il link vale un’ora.</p>
    <p class="nota">Non l’hai ricevuta? Controlla anche la posta indesiderata.</p>
    <p class="altri-link">${link('conto-dimenticata-ancora', 'Invia di nuovo')}<a class="link" href="#/accedi" data-nav>Torna ad Accedi</a></p>`, '#/accedi') };
  setTimeout(widgetTurnstile, 0); setTimeout(sveglia, 0);
  return { key: 'fermo:dimenticata', html: pagina('Password dimenticata', `<p class="nota">Scrivi l’email del tuo account: ti invieremo un link per scegliere una nuova password.</p>
    <form class="conto-modulo" data-form="conto-dimenticata" novalidate>
    ${campo('email', 'Email', emailInput())}
    ${umano()}
    ${errore}<button class="btn" type="submit">Invia il link</button></form>
    <p class="altri-link"><a class="link" href="#/accedi" data-nav>Torna ad Accedi</a></p>`, '#/accedi') };
}
function schermoNuova(gettone){
  return { key: `fermo:nuova-password:${gettone}`, html: pagina('Nuova password', `<form class="conto-modulo" data-form="conto-nuova" data-gettone="${esc(gettone || '')}" novalidate>
    ${campoPassword('password', 'Nuova password', 'new-password', notaPassword)}
    ${campoPassword('conferma', 'Conferma password', 'new-password')}
    ${errore}<button class="btn" type="submit">Salva la password</button></form>
    <p class="nota">Dopo il salvataggio dovrai accedere di nuovo su tutti i dispositivi.</p>
    <p class="altri-link"><a class="link" href="#/password-dimenticata" data-nav>Chiedi un nuovo link</a></p>`, '#/accedi') };
}

// ---------- il link dell'email ----------
async function confermaEmail(gettone){
  let esito = 'errore';
  try {
    const r = await chiama(`/api/auth/verify-email?token=${encodeURIComponent(gettone)}`, null, 'GET');
    if (r.status === 200) esito = r.d?.user ? 'cambio' : 'ok';
    else esito = r.d?.code === 'TOKEN_EXPIRED' ? 'scaduto' : r.status >= 500 ? 'errore' : 'non-vale';
  } catch { /* esito: errore */ }
  s.conferme.set(gettone, esito);
  // il server, con il link giusto, fa anche entrare (o aggiorna l'email di chi è dentro): si rilegge chi è
  if (esito === 'ok' || esito === 'cambio'){ s.io = undefined; await entrato({ ridisegna: false }); }
  ridisegna();
}
function schermoConferma(gettone){
  const e = s.conferme.get(gettone);
  if (!e){ s.conferme.set(gettone, 'attesa'); confermaEmail(gettone); }
  if (!e || e === 'attesa') return { key: `menu:conferma:${gettone}:attesa`, html: pagina('Conferma email', '<p class="nota">Un momento…</p>') };
  const io = s.io, verso = dentro(io) ? '#/profilo' : '#/accedi', dove = dentro(io) ? 'Vai al profilo' : 'Accedi';
  const corpo = e === 'ok' ? `<p class="conto-avviso con-spunta" role="status">${ICON.spunta}<span>Email confermata. Da adesso le tue partite entrano nelle statistiche.</span></p>`
    : e === 'cambio' ? `<p class="conto-avviso con-spunta" role="status">${ICON.spunta}<span>Email cambiata. D’ora in poi accedi con il nuovo indirizzo.</span></p>`
      : e === 'scaduto' ? `<p class="conto-avviso" role="alert">Il link è scaduto: vale ${3} giorni.</p><p class="nota">${dentro(io) ? 'Chiedine uno nuovo qui sotto.' : 'Accedi e chiedine uno nuovo dal profilo.'}</p>${dentro(io) && !io.utente?.emailVerificata ? `<p class="altri-link">${link('conto-rimanda', 'Invia un nuovo link')}</p>` : ''}`
        : e === 'non-vale' ? `<p class="conto-avviso" role="alert">Questo link non è più valido.</p><p class="nota">Forse l’hai già usato, o ne hai chiesto uno più recente.</p>`
          : `<p class="conto-avviso" role="alert">Il server non risponde.</p><p class="altri-link">${link('conto-riconferma', 'Riprova')}</p>`;
  return { key: `menu:conferma:${gettone}:${e}:${dentro(io)}`, html: pagina('Conferma email', `${corpo}<p class="altri-link"><a class="link" href="${verso}" data-nav>${dove}</a></p>`) };
}

// ---------- dentro: il profilo ----------
const nomeDi = (io) => io.profilo?.nome || io.utente?.nome || io.utente?.email || '';
/** L'animale del profilo, se è uno degli animali (G14): un account nuovo ha «pedina-rossa», il valore di base del
 *  database (profiles.avatar), che non è un animale. Altrimenti quello del telefono. */
const animaleDi = (io) => animaleValido(io?.profilo?.avatar) || savedAnimale();
const haPassword = (io) => (io?.accessi || []).includes('password');
/** L'esito dell'ultimo passo (password cambiata, dati salvati) resta 8 secondi, poi ai disegni dopo non c'è più. */
function esito(){
  s.avvisoDa ||= s.avviso ? Date.now() : 0;
  if (s.avviso && Date.now() - s.avvisoDa > 8000){ s.avviso = ''; s.avvisoDa = 0; }
  return avvisoHTML();
}
function bannerConferma(io){
  if (io.utente?.emailVerificata !== false) return '';
  return `<div class="conto-banner" role="status"><p><b>Conferma la tua email.</b> Ti abbiamo inviato un link a ${esc(io.utente.email || '')}. Finché non la confermi, le partite non entrano nelle statistiche.</p>
    <p class="altri-link">${link('conto-rimanda', 'Invia di nuovo')}</p></div>`;
}
function profiloHTML(io){
  const u = io.utente || {};
  const pedina = pedinaHTML({ nome: nomeDi(io), animale: animaleDi(io), colore: savedColore() || 1, classe: 'conto-pedina' });
  const voce = (href, ico, testo, extra = '') => (href ? `<a class="voce-link" href="${href}" data-nav>${ICON[ico]}<span>${testo}</span></a>` : `<button class="voce-link" type="button" ${extra}>${ICON[ico]}<span>${testo}</span></button>`);
  const intero = [u.nome, u.cognome].filter(Boolean).join(' ') || nomeDi(io);
  return `${esito()}${bannerConferma(io)}
    <div class="conto-chi"><a class="conto-cambia-animale" href="#/profilo/animale" data-nav aria-label="Cambia l’animale">${pedina}<span class="conto-matita" aria-hidden="true">${ICON.matita}</span></a><span class="conto-chi-nome"><b>${esc(intero)}</b><small>${esc(u.email || '')}</small></span></div>
    ${riquadroCamminoHTML({ suAccount: true })}
    <div class="voci-link conto-voci">${voce('#/profilo/dati', 'account', 'I tuoi dati')}${voce('#/profilo/email', 'busta', 'Email')}${haPassword(io) ? voce('#/profilo/password', 'lucchetto', 'Password') : ''}${voce('#/profilo/preferenze', 'matita', 'Preferenze')}${voce('#/profilo/dispositivi', 'telefono', 'Dispositivi collegati')}${voce('', 'regole', 'Scarica i tuoi dati', 'data-act="conto-dati"')}${voce('#/profilo/cancella', 'chiudi', 'Cancella l’account')}</div>
    <p class="altri-link conto-uscite">${link('conto-esci', 'Esci')}${link('conto-esci-tutti', 'Esci da tutti i dispositivi')}</p>`;
}
const datiHTML = (io) => `<form class="conto-modulo" data-form="conto-dati" novalidate>
    ${campiAnagrafica(io.utente)}
    <p class="nota">Gli altri vedono solo il nome al tavolo e l’animale (in Preferenze).</p>
    ${errore}<button class="btn" type="submit">Salva</button></form>`;
const emailHTML = (io) => `<p>La tua email attuale è <b>${esc(io.utente?.email || '')}</b>.</p>
    <form class="conto-modulo" data-form="conto-email" novalidate>
    ${campo('email', 'Nuova email', emailInput('email', ''))}
    ${haPassword(io) ? campoPassword('password', 'Password', 'current-password') : ''}
    ${errore}<button class="btn" type="submit">Cambia l’email</button></form>
    <p class="nota">Ti invieremo un link al nuovo indirizzo: l’email cambierà quando lo aprirai. Al vecchio indirizzo arriverà un avviso.</p>`;
const passwordHTML = () => `<form class="conto-modulo" data-form="conto-cambia" novalidate>
    ${campoPassword('attuale', 'Password attuale', 'current-password')}
    ${campoPassword('password', 'Nuova password', 'new-password', notaPassword)}
    ${campoPassword('conferma', 'Conferma la nuova password', 'new-password')}
    <label class="spunta"><input type="checkbox" name="altri" checked> <span>Esci dagli altri dispositivi</span></label>
    ${errore}<button class="btn" type="submit">Salva</button></form>`;
function preferenzeHTML(io){
  return `<form class="conto-modulo" data-form="conto-profilo" novalidate>
    ${campo('alTavolo', 'Il tuo nome al tavolo', `<input id="conto-alTavolo" name="alTavolo" autocomplete="nickname" maxlength="16" required value="${esc(io.profilo?.nome || savedName())}" ${descritto('alTavolo')}>`)}
    <p class="nota">Il tuo animale</p>
    ${sceltaGiocatoreHTML({ animale: animaleDi(io), colore: savedColore() })}
    <label class="spunta"><input type="checkbox" name="marketing"${io.novita ? ' checked' : ''}> <span>Voglio ricevere via email le novità di Desco</span></label>
    ${errore}<button class="btn" type="submit">Salva</button></form>`;
}
/** Toccando l'animale del profilo (Sergio, 19/12/2026): la griglia degli animali e i colori, poi «Salva». Il colore
 *  resta sul telefono e si salva al tocco, come in Preferenze; l'animale va anche sull'account. */
const animaleHTML = (io) => `<form class="conto-modulo" data-form="conto-animale" novalidate>
    ${sceltaGiocatoreHTML({ animale: animaleDi(io), colore: savedColore() })}
    ${errore}<button class="btn" type="submit">Salva</button></form>`;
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
  if (l === 'errore') return '<p class="nota">Non siamo riusciti a caricare l’elenco. Riprova tra poco.</p>';
  if (!Array.isArray(l)) return '<p class="nota">Un momento…</p>';
  const riga = (x) => {
    const mio = x.id && x.id === s.mia, nome = nomeDispositivo(x.userAgent || '');
    return `<li class="conto-dispositivo"><span class="conto-disp-nome"><b>${esc(nome)}</b><small>${mio ? 'Questo dispositivo' : `Accesso effettuato ${esc(quando(Date.parse(x.createdAt)))}`}</small></span>
      ${!mio && x.token ? `<button class="btn testo" type="button" data-act="conto-scollega" data-token="${esc(x.token)}" aria-label="Scollega ${esc(nome)}">Scollega</button>` : ''}</li>`;
  };
  return `<ul class="conto-dispositivi">${[...l].sort((a, b) => (b.id === s.mia) - (a.id === s.mia)).map(riga).join('')}</ul>
    <p class="altri-link">${link('conto-esci-tutti', 'Esci da tutti i dispositivi')}</p>`;
}
const cancellaHTML = (io) => `${s.rientra ? `<p class="conto-avviso" role="alert">Per sicurezza accedi di nuovo, poi riprova.</p><p>${link('conto-rientra', 'Accedi di nuovo')}</p>` : ''}
    <p>Perderai i Descoin, i traguardi e le statistiche. I risultati delle partite resteranno, ma senza il tuo nome.</p>
    <form class="conto-modulo" data-form="conto-cancella" novalidate>
    ${haPassword(io) ? campoPassword('password', 'Per confermare scrivi la password', 'current-password')
    : campo('conferma', 'Per confermare scrivi CANCELLA', `<input id="conto-conferma" name="conferma" autocomplete="off" autocapitalize="characters" spellcheck="false" required ${descritto('conferma')}>`)}
    ${errore}<button class="btn pericolo" type="submit">Cancella</button></form>
    <p class="altri-link"><a class="link" href="#/profilo" data-nav>Annulla</a></p>`;
/** Mancano i consensi (testi cambiati, primo accesso con Google o Apple) o i dati (account ripreso con la password
 *  nuova, o di prima di G27): un modulo solo, poi si va avanti (anche con l'azione in sospeso). */
function completaHTML(io){
  const consensi = io.consensiMancanti?.length > 0, dati = io.datiMancanti?.length > 0;
  return `<p class="nota">${dati ? 'Prima di usare l’account completa i tuoi dati.' : 'I termini e l’informativa sono cambiati: leggili e accettali per continuare.'}</p>
    <form class="conto-modulo" data-form="conto-completa" data-consensi="${consensi}" data-dati="${dati}" novalidate>
    ${dati ? campiAnagrafica(io.utente) : ''}
    ${consensi ? consensiHTML({ novita: !io.novita }) : ''}
    ${errore}<button class="btn" type="submit">Continua</button></form>
    <p class="altri-link">${link('conto-esci', 'Esci')}</p>`;
}

/** Un collegamento a un testo fuori da Desco (l'informativa su Iubenda): si apre in un'altra scheda, così la partita
 *  resta dov'è. Stessa forma delle voci di «Come funziona» (.voce-link). */
export const voceEsterna = (href, ico, testo) => `<a class="voce-link" href="${href}" target="_blank" rel="noopener">${ICON[ico]}<span>${testo}</span></a>`;
/** Sotto l'informativa in breve: a chi si scrive e i due testi completi. */
const informativaCompleta = () => `<p class="nota conto-contatto">Per domande sui tuoi dati scrivi a <a href="mailto:${INFORMATIVA.indirizzo}">${INFORMATIVA.indirizzo}</a>.</p>
      <div class="voci-link conto-completa">${voceEsterna(INFORMATIVA.completa, 'occhio', 'Informativa completa')}${voceEsterna(INFORMATIVA.cookie, 'regole', 'Informativa sui cookie')}</div>`;

const TITOLI = { accedi: 'Accedi', registrati: 'Registrati', 'password-dimenticata': 'Password dimenticata', 'nuova-password': 'Nuova password', 'conferma-email': 'Conferma email', profilo: 'Profilo' };
const SOTTO = { dati: 'I tuoi dati', email: 'Email', password: 'Password', preferenze: 'Preferenze', animale: 'Il tuo animale', dispositivi: 'Dispositivi collegati', cancella: 'Vuoi cancellare l’account?' };

/** Da entrati, «Accedi» e «Registrati» non servono: prima i dati che mancano, poi il profilo. */
function giaDentro(io){
  if (manca(io)) return { key: 'fermo:account:completa', html: pagina(io.datiMancanti?.length ? 'Completa i dati' : 'Prima di continuare', completaHTML(io)) };
  setTimeout(() => vai('#/profilo', { sostituisci: true }), 0);
  return attesa('Profilo');
}

/** I termini come un contratto: il riassunto, poi gli articoli numerati (4, 4.1, a, b). I numeri sono scritti nella
 *  pagina, così si leggono anche in una copia o con un lettore di schermo. «{art:id}» diventa il numero dell'articolo. */
function articoliHTML(t){
  const numero = Object.fromEntries(t.sezioni.map((x, i) => [x.id, i + 1]));
  const frase = (x) => esc(x).replace(/\{art:(\w+)\}/g, (_, id) => numero[id]);
  const punto = (p, n) => `<div class="conto-punto"><span class="conto-numero">${n}</span><div><p>${frase(p.testo || p)}</p>${p.voci
    ? `<ul>${p.voci.map((v, i) => `<li><span>${'abcdefghijklmnopqrstuvz'[i]})</span> ${frase(v)}</li>`).join('')}</ul>` : ''}</div></div>`;
  return `<section class="conto-breve" aria-label="In breve"><h2>In breve</h2><ul class="conto-testo">${t.breve.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="nota">Questo riassunto serve per orientarti. Valgono gli articoli qui sotto.</p></section>
    ${t.sezioni.map((x, i) => `<section class="conto-articolo"><h2 class="conto-sezione">${i + 1}. ${esc(x.titolo)}</h2>${x.punti.map((p, k) => punto(p, `${i + 1}.${k + 1}`)).join('')}</section>`).join('')}`;
}

/** La schermata di una pagina dell'account o dei testi → { key, html }. */
export function schermoConto(r = {}){
  if (r.view === 'testi'){
    const id = r.id === 'termini' ? 'termini' : 'privacy', t = testoPer(id);
    const lista = (punti) => `<ul class="conto-testo">${punti.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    const corpo = t.sezioni ? articoliHTML(t) : lista(t.punti);
    return { key: `menu:testi:${id}`, html: `<div class="pagina conto">${testa(t.titolo, statoAccount() === 'accesi' && !schermoTV() ? '#/profilo' : '#/come')}<main class="contenuto stretto">
      <p class="nota">${esc(t.nota)}</p>
      ${corpo}${id === 'privacy' && !schermoTV() ? sceltaHTML() : ''}${informativaCompleta()}</main></div>` };
  }
  const titolo = TITOLI[r.view] || 'Profilo';
  // la TV mostra il tavolo, mai le pagine per entrare (si entra dal telefono)
  if (schermoTV()) return { key: 'menu:account:tv', html: pagina(titolo, `<div class="conto-perche"><p><b>Sulla TV non serve un account.</b> Accedi dal telefono: la TV mostra il tavolo.</p></div>
    <p class="altri-link"><a class="link" href="#/" data-nav>Torna all’inizio</a></p>`) };
  const a = statoAccount();
  if (a !== 'accesi') return { key: 'menu:account:spenti', html: pagina(titolo, `<p class="nota">${a === undefined ? 'Un momento…' : 'Gli account arriveranno presto. Intanto puoi giocare senza account.'}</p>`) };
  if (s.io === undefined) leggiIo();
  const io = s.io, inAttesa = io === undefined || (io === 'errore' && s.inCorso);
  switch (r.view){
    case 'conferma-email': return schermoConferma(r.id);
    case 'nuova-password': return schermoNuova(r.id);
    case 'password-dimenticata': return schermoDimenticata();
    case 'registrati': return inAttesa ? attesa(titolo) : dentro(io) ? giaDentro(io) : schermoRegistrati();
    case 'accedi': return inAttesa ? attesa(titolo) : dentro(io) ? giaDentro(io) : schermoAccedi();
    default: break;
  }
  // #/profilo[/pagina]: senza entrare si va ad «Accedi», e dopo l'entrata si torna qui
  const sotto = PAGINE_PROFILO.includes(r.id) ? r.id : '';
  if (inAttesa) return attesa('Profilo');
  if (!dentro(io)){ s.daDove = `#/profilo${sotto ? `/${sotto}` : ''}`; return schermoAccedi(); }
  if (manca(io)) return giaDentro(io);
  if (sotto === 'dati') return { key: 'fermo:profilo:dati', html: pagina(SOTTO.dati, datiHTML(io), '#/profilo') };
  if (sotto === 'email') return { key: 'fermo:profilo:email', html: pagina(SOTTO.email, emailHTML(io), '#/profilo') };
  if (sotto === 'password' && haPassword(io)) return { key: 'fermo:profilo:password', html: pagina(SOTTO.password, passwordHTML(), '#/profilo') };
  if (sotto === 'preferenze') return { key: 'fermo:profilo:preferenze', html: pagina(SOTTO.preferenze, preferenzeHTML(io), '#/profilo') };
  if (sotto === 'animale') return { key: 'fermo:profilo:animale', html: pagina(SOTTO.animale, animaleHTML(io), '#/profilo') };
  if (sotto === 'dispositivi') return { key: 'menu:profilo:dispositivi', html: pagina(SOTTO.dispositivi, dispositiviHTML(), '#/profilo') };
  if (sotto === 'cancella') return { key: `fermo:profilo:cancella:${s.rientra}`, html: pagina(SOTTO.cancella, cancellaHTML(io), '#/profilo') };
  return { key: 'menu:profilo', html: pagina('Profilo', profiloHTML(io), s.daDove || '#/') };
}

/** A fine partita, solo per chi gioca da ospite e solo con gli account accesi: l'invito a tenere i risultati delle
 *  partite che verranno. Le partite da ospite non sono sul server (G28, 19/12/2026): «da ora». Non ferma niente: è un
 *  link verso «Registrati». */
export function invitoAccountHTML(st){
  if (st?.table?.phase !== 'fine' || st.me?.seat == null || statoAccount() !== 'accesi' || schermoTV()) return '';
  if (contoIo() !== 'fuori') return '';
  return `<p class="premi-fine conto-invito"><a class="chip" href="#/registrati" data-nav>${ICON.entra}<span>Crea un account per conservare i tuoi risultati</span></a></p>`;
}

// ---------- dopo l'entrata ----------
/** Il nome che il server dà a un account senza nome (services/api/src/auth.js, nomeAlTavolo): non è un nome scelto. */
const NOME_DI_BASE = 'Giocatore';
/** Nome e animale del telefono sull'account (se non ne ha già), partite da ospite sull'account (dal 19/12/2026 non ce
 *  ne sono più sul server, G28: la richiesta resta per quelle di prima, che la pulizia cancella). Una volta per account. */
async function dopoEntrata(io){
  dimenticaProgressi();
  if (!io?.utente?.id || manca(io)) return;
  const segno = `desco.ospite-unito.${io.utente.id}`;
  try {
    // il nome e l'animale scelti sul telefono, se l'account ha ancora quelli di base («Giocatore» e «pedina-rossa»)
    const nome = savedName(), avatar = savedAnimale();
    const cambia = { ...(nome && (!io.profilo?.nome || io.profilo.nome === NOME_DI_BASE) ? { nome } : {}), ...(avatar && !animaleValido(io.profilo?.avatar) ? { avatar } : {}) };
    if (Object.keys(cambia).length){
      const r = await chiama('/api/io/profilo', cambia, 'PATCH');
      if (r.status === 200 && r.d?.profilo) io.profilo = r.d.profilo;
    }
    // un telefono senza nome prende quello del profilo: al tavolo ci si siede senza scriverlo (10-account-e-tavoli §4).
    // Il nome di base no: il tavolo chiede il nome
    if (!nome && io.profilo?.nome && io.profilo.nome !== NOME_DI_BASE) saveName(io.profilo.nome);
    if (!localStorage.getItem(segno)){
      const r = await chiama('/api/io/ospite', { chiave: guestKey() });
      if (r.status === 200) localStorage.setItem(segno, '1');
    }
  } catch { /* si riprova alla prossima entrata */ }
}
/** Dopo «Accedi», «Registrati», Google o Apple, «Completa i dati», il link dell'email: si legge chi è entrato, si fa
 *  l'azione in sospeso (se i dati sono completi), altrimenti si va a «verso» (o a «Completa i dati» se mancano). */
async function entrato({ verso = '', ridisegna: ri = true } = {}){
  s.io = undefined; s.sessioni = undefined; s.rientra = false;
  prendiPresto('io');   // la risposta chiesta all'apertura della pagina è di prima dell'entrata: non vale più
  const r = await fetch('/api/io', { headers: { accept: 'application/json' } }).catch(() => null);
  s.io = r?.ok ? await r.json() : r?.status === 401 ? 'fuori' : 'errore';
  await dopoEntrata(s.io);
  if (riprendi(s.io)) return;
  if (dentro(s.io) && manca(s.io)) vai('#/profilo');
  else if (verso) vai(verso);
  if (ri) ridisegna();
}

const msg = (r, altrimenti) => (r.d?.messaggio && r.d?.errore ? r.d.messaggio : altrimenti);
const SERVER_MUTO = 'Il server non risponde. Riprova tra poco.';
/** I nomi dei campi del server (Better Auth) → quelli dei moduli. */
const ALIAS = { newPassword: 'password', currentPassword: 'attuale', newEmail: 'email', name: 'nome', privacy: 'consensi', termini: 'consensi' };
/** Accende gli errori sotto i campi (aria-invalid e il messaggio) e porta il fuoco sul primo; spegne gli altri. */
function segnaCampi(f, campi = []){
  if (!f?.querySelectorAll) return;
  for (const box of f.querySelectorAll('.errore-campo')){ box.hidden = true; box.textContent = ''; }
  for (const el of f.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
  let primo = null;
  for (const { campo: c, messaggio } of campi){
    const w = f.querySelector(`[data-campo="${ALIAS[c] || c}"]`);
    const box = w?.querySelector('.errore-campo');
    if (box){ box.textContent = messaggio; box.hidden = false; }
    const el = w?.querySelector('input, select');
    if (el){ el.setAttribute('aria-invalid', 'true'); primo ||= el; }
  }
  primo?.focus?.();
}
/** Controlla i campi con le regole del server (anagrafica.js) → [{ campo, messaggio }] */
function controlla(valori, nomi){
  const campi = [];
  for (const k of nomi){ const m = erroreCampo(k, valori[k]); if (m) campi.push({ campo: k, messaggio: m }); }
  return campi;
}
const valore = (f, n) => (f.elements[n]?.value ?? '');
const spunta = (f, n) => !!f.elements[n]?.checked;
const anagraficaDa = (f) => Object.fromEntries(CAMPI_ANAGRAFICA.map((k) => [k, String(valore(f, k)).trim()]));
/** Si ricomincia da capo (sessione scaduta, uscita): la pagina sa che si è fuori. */
function fuori(){ s.io = 'fuori'; s.sessioni = undefined; dimenticaProgressi(); ridisegna(); }

/** I moduli data-form="conto-…". err(testo) mostra l'errore generale del modulo. → true se l'ha gestito. */
export function moduloConto(f, err){
  const tipo = f.dataset.form;
  if (!tipo?.startsWith('conto-')) return false;
  const bt = f.querySelector('button[type="submit"]');
  const fine = () => bt?.classList.remove('carica');
  /** Ferma il modulo: con dei campi sbagliati li segna (e il riassunto sopra il pulsante), altrimenti solo il testo. */
  const no = (t, campi = []) => {
    fine(); segnaCampi(f, campi);
    err(campi.length === 1 ? campi[0].messaggio : campi.length ? 'Correggi i campi segnati.' : t);
    return true;
  };
  /** La risposta di errore del server: i campi (dati-non-validi), o il messaggio, o quello di riserva. */
  const dalServer = (r, riserva) => (r.d?.campi?.length ? no('', r.d.campi) : no(r.status === 429 && !r.d?.messaggio ? 'Troppi tentativi: riprova tra un minuto.' : msg(r, riserva)));
  const muto = () => { fine(); err(SERVER_MUTO); };
  bt?.classList.add('carica');
  segnaCampi(f);
  if (tipo === 'conto-accedi'){
    const email = valore(f, 'email').trim().toLowerCase(), password = valore(f, 'password');
    const campi = [...controlla({ email }, ['email']), ...(password ? [] : [{ campo: 'password', messaggio: 'Scrivi la password.' }])];
    if (campi.length) return no('', campi);
    s.email = email;
    chiama('/api/auth/sign-in/email', { email, password }).then((r) => {
      fine();
      if (r.status === 200){ s.avviso = ''; return entrato({ verso: s.daDove || '#/' }); }
      if (r.status === 401) return no('Email o password sbagliate.');
      dalServer(r, 'Non siamo riusciti a completare l’accesso. Riprova.');
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-registrati'){
    const v = { ...anagraficaDa(f), email: valore(f, 'email').trim().toLowerCase(), password: valore(f, 'password'), conferma: valore(f, 'conferma') };
    const campi = controlla(v, [...CAMPI_ANAGRAFICA, 'email', 'password']);
    if (!campi.some((c) => c.campo === 'password') && v.conferma !== v.password) campi.push({ campo: 'conferma', messaggio: 'Le due password non coincidono.' });
    if (!spunta(f, 'termini') || !spunta(f, 'privacy')) campi.push({ campo: 'consensi', messaggio: 'Per creare l’account accetta i termini e conferma di aver letto l’informativa.' });
    if (campi.length) return no('', campi);
    if (chiaveTurnstile() && !s.gettone) return no('Aspetta che la verifica qui sopra sia completata, poi riprova.');
    s.email = v.email;
    const { conferma, ...dati } = v;
    chiama('/api/auth/sign-up/email', { ...dati, consensi: { privacy: true, termini: true, ...(spunta(f, 'marketing') ? { marketing: true } : {}) }, ...(s.gettone ? { turnstile: s.gettone } : {}) }).then((r) => {
      fine(); gettoneUsato();
      if (r.status === 200){ s.avviso = 'Account creato. Ti abbiamo inviato un link per confermare l’email.'; s.avvisoDa = 0; return entrato({ verso: '#/profilo' }); }
      if (r.status === 422 || r.d?.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' || r.d?.code === 'USER_ALREADY_EXISTS') return no('', [{ campo: 'email', messaggio: 'Con questa email c’è già un account. Accedi, o usa «Password dimenticata?».' }]);
      dalServer(r, 'Non siamo riusciti a creare l’account. Riprova.');
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-dimenticata'){
    const email = valore(f, 'email').trim().toLowerCase(), campi = controlla({ email }, ['email']);
    if (campi.length) return no('', campi);
    if (chiaveTurnstile() && !s.gettone) return no('Aspetta che la verifica qui sopra sia completata, poi riprova.');
    s.email = email;
    chiama('/api/auth/request-password-reset', { email, ...(s.gettone ? { turnstile: s.gettone } : {}) }).then((r) => {
      fine(); gettoneUsato();
      if (r.status === 200){ s.mandata = email; return ridisegna(); }
      dalServer(r, 'Non siamo riusciti a inviare il link. Riprova.');
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-nuova'){
    const password = valore(f, 'password'), conferma = valore(f, 'conferma');
    const campi = controlla({ password }, ['password']);
    if (!campi.length && conferma !== password) campi.push({ campo: 'conferma', messaggio: 'Le due password non coincidono.' });
    if (campi.length) return no('', campi);
    chiama('/api/auth/reset-password', { token: f.dataset.gettone, newPassword: password }).then((r) => {
      fine();
      if (r.status === 200){ s.io = 'fuori'; s.mandata = ''; s.avviso = 'Password salvata. Ora accedi con quella nuova.'; return vai('#/accedi', { sostituisci: true }); }
      if (r.d?.code === 'INVALID_TOKEN' || (r.status === 400 && !r.d?.errore)) return no('Il link non è più valido: dura un’ora e si può usare una volta sola. Chiedine uno nuovo.');
      dalServer(r, 'Non siamo riusciti a salvare la password. Riprova.');
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-completa'){
    const servonoConsensi = f.dataset.consensi === 'true', servonoDati = f.dataset.dati === 'true';
    const a = anagraficaDa(f), campi = servonoDati ? controlla(a, CAMPI_ANAGRAFICA) : [];
    if (servonoConsensi && (!spunta(f, 'termini') || !spunta(f, 'privacy'))) campi.push({ campo: 'consensi', messaggio: 'Per continuare accetta i termini e conferma di aver letto l’informativa.' });
    if (campi.length) return no('', campi);
    (async () => {
      if (servonoConsensi){
        const r = await chiama('/api/io/consensi', { privacy: true, termini: true, ...(spunta(f, 'marketing') ? { marketing: true } : {}) });
        if (r.status === 401) return fuori();
        if (r.status !== 200) return dalServer(r, 'Non siamo riusciti a salvare la password. Riprova.');
      }
      if (servonoDati){
        const r = await chiama('/api/io/anagrafica', a, 'PATCH');
        if (r.status === 401) return fuori();
        if (r.status !== 200) return dalServer(r, 'Non siamo riusciti a salvare la password. Riprova.');
      }
      fine();
      return entrato({ verso: '#/profilo' });
    })().catch(muto);
    return true;
  }
  if (tipo === 'conto-dati'){
    const a = anagraficaDa(f), campi = controlla(a, CAMPI_ANAGRAFICA);
    if (campi.length) return no('', campi);
    chiama('/api/io/anagrafica', a, 'PATCH').then((r) => {
      fine();
      if (r.status === 200){ if (dentro()) s.io.utente = { ...s.io.utente, ...(r.d?.utente || a) }; s.avviso = 'Dati salvati.'; s.avvisoDa = 0; return vai('#/profilo'); }
      if (r.status === 401) return fuori();
      dalServer(r, 'Non siamo riusciti a salvare la password. Riprova.');
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-email'){
    const email = valore(f, 'email').trim().toLowerCase(), password = valore(f, 'password');
    const campi = controlla({ email }, ['email']);
    if (!campi.length && dentro() && email === s.io.utente?.email) campi.push({ campo: 'email', messaggio: 'Questa è già la tua email.' });
    if (f.elements.password && !password) campi.push({ campo: 'password', messaggio: 'Scrivi la password.' });
    if (campi.length) return no('', campi);
    chiama('/api/auth/change-email', { newEmail: email, ...(password ? { password } : {}) }).then((r) => {
      fine();
      if (r.status === 200){ s.avviso = `Ti abbiamo inviato un link a ${email}: l’email cambierà quando lo aprirai.`; s.avvisoDa = 0; return vai('#/profilo'); }
      if (r.status === 401) return fuori();
      if (r.d?.errore === 'password-sbagliata') return no('', [{ campo: 'password', messaggio: 'La password è sbagliata.' }]);
      if (r.d?.errore === 'riverifica' || r.d?.code === 'SESSION_EXPIRED') return no('Per sicurezza esci e accedi di nuovo, poi riprova.');
      dalServer(r, 'Non siamo riusciti a salvare la password. Riprova.');
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-cambia'){
    const attuale = valore(f, 'attuale'), password = valore(f, 'password'), conferma = valore(f, 'conferma');
    const campi = [...(attuale ? [] : [{ campo: 'attuale', messaggio: 'Scrivi la password attuale.' }]), ...controlla({ password }, ['password'])];
    if (!campi.some((c) => c.campo === 'password') && conferma !== password) campi.push({ campo: 'conferma', messaggio: 'Le due password non coincidono.' });
    if (campi.length) return no('', campi);
    chiama('/api/auth/change-password', { currentPassword: attuale, newPassword: password, revokeOtherSessions: spunta(f, 'altri') }).then((r) => {
      fine();
      if (r.status === 200){ s.avviso = 'Password cambiata.'; s.avvisoDa = 0; s.sessioni = undefined; return vai('#/profilo'); }
      if (r.status === 401) return fuori();
      if (r.d?.code === 'INVALID_PASSWORD') return no('', [{ campo: 'attuale', messaggio: 'La password attuale è sbagliata.' }]);
      dalServer(r, 'Non siamo riusciti a salvare la password. Riprova.');
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-profilo'){
    const nome = valore(f, 'alTavolo').trim(), novita = spunta(f, 'marketing');
    const scelto = f.querySelector('[data-act="animale"][aria-checked="true"]')?.dataset.id || savedAnimale();
    if (!nome) return no('', [{ campo: 'alTavolo', messaggio: 'Scrivi il tuo nome al tavolo.' }]);
    if (nome.length > 16 || /[<>]/.test(nome)) return no('', [{ campo: 'alTavolo', messaggio: 'Il nome al tavolo può avere al massimo 16 caratteri e non può contenere < e >.' }]);
    (async () => {
      const r = await chiama('/api/io/profilo', { nome, ...(scelto ? { avatar: scelto } : {}) }, 'PATCH');
      if (r.status === 401) return fuori();
      if (r.status !== 200) return dalServer(r, 'Non siamo riusciti a salvare la password. Riprova.');
      if (dentro() && !!s.io.novita !== novita){
        const n = await chiama('/api/io/novita', { marketing: novita }, 'PATCH');
        if (n.status !== 200) return dalServer(n, 'Non siamo riusciti a salvare le preferenze sulle email. Riprova.');
      }
      fine();
      saveName(nome); if (scelto) saveAnimale(scelto);
      if (dentro()){ s.io.profilo = r.d?.profilo || { ...s.io.profilo, nome, avatar: scelto }; s.io.novita = novita; }
      s.avviso = 'Preferenze salvate.'; s.avvisoDa = 0;
      vai('#/profilo');
    })().catch(muto);
    return true;
  }
  if (tipo === 'conto-animale'){
    const scelto = f.querySelector('[data-act="animale"][aria-checked="true"]')?.dataset.id || savedAnimale();
    if (!scelto) return no('Tocca un animale.');
    chiama('/api/io/profilo', { avatar: scelto }, 'PATCH').then((r) => {
      fine();
      if (r.status === 401) return fuori();
      if (r.status !== 200) return dalServer(r, 'Non siamo riusciti a salvare la password. Riprova.');
      saveAnimale(scelto);
      if (dentro()) s.io.profilo = r.d?.profilo || { ...s.io.profilo, avatar: scelto };
      s.avviso = 'Animale salvato.'; s.avvisoDa = 0;
      vai('#/profilo');
    }).catch(muto);
    return true;
  }
  if (tipo === 'conto-cancella'){
    const password = valore(f, 'password'), conferma = valore(f, 'conferma').trim();
    if (f.elements.password && !password) return no('', [{ campo: 'password', messaggio: 'Scrivi la password.' }]);
    if (f.elements.conferma && conferma !== 'CANCELLA') return no('', [{ campo: 'conferma', messaggio: 'Scrivi CANCELLA, tutto maiuscolo.' }]);
    chiama('/api/io', f.elements.password ? { password } : { conferma: 'CANCELLA' }, 'DELETE').then((r) => {
      fine();
      if (r.status === 200){ locale.set(DOPO, null); uscitaTavolo.lascia(); fuori(); s.avviso = 'Account cancellato.'; return vai('#/accedi'); }
      if (r.d?.errore === 'password-sbagliata') return no('', [{ campo: 'password', messaggio: 'La password è sbagliata.' }]);
      if (r.status === 403 && r.d?.errore === 'riverifica'){ s.rientra = true; return ridisegna(); }
      if (r.status === 401) return fuori();
      dalServer(r, 'Non siamo riusciti a salvare la password. Riprova.');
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
    if (!r.ok) return avviso('Non siamo riusciti a scaricare il file. Riprova tra poco.');
    const url = URL.createObjectURL(await r.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: 'desco-i-miei-dati.json' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  } catch { avviso(SERVER_MUTO); }
}
/** Google o Apple: il server dà l'indirizzo del fornitore, la pagina ci va e torna qui (ritornoAccesso). */
function conFornitore(provider, avviso){
  const callbackURL = typeof location !== 'undefined' ? location.pathname || '/' : '/';
  try { sessionStorage.setItem('desco.accesso-lingua', LINGUA); } catch { /* senza memoria: un errore si legge in italiano */ }
  chiama('/api/auth/sign-in/social', { provider, callbackURL }).then((r) => {
    if (r.status === 200 && typeof r.d?.url === 'string'){
      try { sessionStorage.setItem(OAUTH, '1'); } catch { /* */ }
      location.assign(r.d.url);
      return;
    }
    avviso(r.status === 429 ? 'Troppe richieste: riprova tra un minuto.' : 'Non siamo riusciti a completare l’accesso. Riprova.');
  }).catch(() => avviso(SERVER_MUTO));
}
/** «Mostra» / «Nascondi» accanto a una password: cambia solo il campo, senza ridisegnare (il testo scritto resta). */
function mostraPassword(bt){
  const input = bt?.closest?.('.campo-password')?.querySelector('input');
  if (!input) return;
  const vedi = input.type === 'password';
  input.type = vedi ? 'text' : 'password';
  bt.textContent = vedi ? 'Nascondi' : 'Mostra';
  bt.setAttribute('aria-pressed', String(vedi));
  bt.setAttribute('aria-label', vedi ? 'Nascondi la password' : 'Mostra la password');
}

/** I pulsanti data-act="conto-…". avviso(testo): l'avviso breve in basso. → true se l'ha gestito. */
export function azioneConto(act, el = null, { avviso = () => {} } = {}){
  if (act === 'conto-mostra'){ mostraPassword(el); return true; }
  // ogni fornitore della lista (Google, Microsoft, Facebook, Apple): prima c'erano solo Google e Apple e Microsoft non partiva
  if (FORNITORI.some(([id]) => act === `conto-${id}`)){ conFornitore(act.slice(6), avviso); return true; }
  if (act === 'conto-dimenticata-ancora'){ s.mandata = ''; ridisegna(); return true; }
  if (act === 'conto-riconferma'){ const g = (typeof location !== 'undefined' ? location.hash : '').split('/')[2]; if (g) s.conferme.delete(g); ridisegna(); return true; }
  if (act === 'conto-rimanda'){
    chiama('/api/auth/send-verification-email', {}).then((r) => {
      if (r.status === 401) return fuori();
      avviso(r.status === 200 ? 'Link inviato: controlla la posta' : r.status === 429 ? 'Troppi link: riprova tra un’ora' : msg(r, 'Non siamo riusciti a salvare la password. Riprova.'));
    }).catch(() => avviso(SERVER_MUTO));
    return true;
  }
  if (act === 'conto-esci'){
    primaDiUscire(() => chiama('/api/auth/sign-out', {}).catch(() => null).finally(() => { s.avviso = ''; fuori(); avviso('Sei uscito'); vai('#/'); }));
    return true;
  }
  if (act === 'conto-esci-tutti'){
    // tutte le sessioni, anche questa: il server toglie anche il cookie di questo dispositivo (10-account-e-tavoli.md §6)
    primaDiUscire(() => chiama('/api/auth/revoke-sessions', {}).catch(() => null)
      .finally(() => { s.avviso = 'Sei uscito da tutti i dispositivi.'; s.avvisoDa = 0; fuori(); vai('#/accedi'); }));
    return true;
  }
  if (act === 'conto-scollega'){
    const token = el?.dataset?.token;
    if (!token) return true;
    chiama('/api/auth/revoke-session', { token }).then((r) => {
      if (r.status === 401) return fuori();
      if (r.status !== 200) return avviso('Non siamo riusciti a salvare la password. Riprova.');
      s.sessioni = Array.isArray(s.sessioni) ? s.sessioni.filter((x) => x.token !== token) : undefined;
      avviso('Dispositivo scollegato');
      ridisegna();
    }).catch(() => avviso(SERVER_MUTO));
    return true;
  }
  if (act === 'conto-dati'){ scaricaDati(avviso); return true; }
  if (act === 'conto-rientra'){
    // la cancellazione di un account senza password chiede di essere entrati da poco: si esce, si rientra e si torna qui
    const dopo = () => locale.set(DOPO, JSON.stringify({ tipo: 'vai', hash: '#/profilo/cancella', quando: Date.now() }));
    primaDiUscire(() => { dopo(); chiama('/api/auth/sign-out', {}).catch(() => null).finally(() => { fuori(); vai('#/accedi'); }); });
    return true;
  }
  return false;
}

/** Il nome di un dispositivo dall'user agent: «Chrome su Android», «Safari su iPhone». */
export function nomeDispositivo(ua = ''){
  const b = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  const d = /SMART-TV|SmartTV|Tizen|Web0S|webOS|CrKey/.test(ua) ? 'TV' : /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : '';
  return b && d ? `${b} su ${d}` : b || d || 'Dispositivo';
}
