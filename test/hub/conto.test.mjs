// G27 · l'account come in ogni piattaforma (apps/hub/src/conto.js): «Accedi» con email e password, «Registrati» in un
// modulo solo, «Password dimenticata?» con un link, il link che conferma l'email, il «Profilo» con le sue pagine.
// La TV non mostra mai queste pagine. G26 (10-account-e-tavoli.md): l'azione in sospeso, il perché sopra «Accedi»,
// l'invito a fine partita. PRD-5: l'informativa e i termini.
import test from 'node:test';
import assert from 'node:assert/strict';
import { schermoConto, _impostaConto, moduloConto, azioneConto, rottaVecchiaAccount, schermoTV, ricordaPagina, testoPer } from '../../apps/hub/src/conto.js';
import { _imposta } from '../../apps/hub/src/premi.js';
import { erroreCampo, nascitaMassima, PASSWORD_MIN } from '../../packages/giocatore/src/anagrafica.js';

globalThis.fetch = () => new Promise(() => {});   // niente rete: le risposte non arrivano mai
globalThis.setTimeout = ((orig) => (fn, ms) => orig(() => {}, 0))(globalThis.setTimeout);

/** Un modulo finto: le stringhe sono caselle (value), i booleani spunte (checked). */
const modulo = (tipo, valori = {}, dataset = {}) => ({
  dataset: { form: tipo, ...dataset },
  elements: Object.fromEntries(Object.entries(valori).map(([k, v]) => [k, typeof v === 'boolean' ? { checked: v } : { value: v }])),
  querySelector: () => null, querySelectorAll: () => [],
});
/** Un localStorage finto, per l'azione in sospeso. */
function deposito(){ const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; }
const attendi = async (n = 12) => { for (let i = 0; i < n; i++) await new Promise((ok) => setImmediate(ok)); };
/** Una rete finta: rispondi(url, init) → [status, corpo]. Le chiamate restano in «chiamate». */
function rete(rispondi){
  const chiamate = [];
  globalThis.fetch = async (url, init = {}) => {
    chiamate.push([init.method || 'GET', url, init.body ? JSON.parse(init.body) : null]);
    const [status, corpo] = rispondi(url, init) || [200, {}];
    return { ok: status >= 200 && status < 300, status, json: async () => corpo };
  };
  return chiamate;
}
const spegni = () => { globalThis.fetch = () => new Promise(() => {}); _imposta({ account: 'spenti' }); };
const DATI = { nome: 'Anna', cognome: 'Rossi', nascita: '1990-05-04', sesso: 'femmina', nazionalita: 'IT', citta: 'Bari' };
const IO = (x = {}) => ({ utente: { id: 'u1', email: 'anna@esempio.it', emailVerificata: true, ...DATI }, profilo: { nome: 'Anna', avatar: 'volpe' }, consensiMancanti: [], datiMancanti: [], accessi: ['password'], novita: false, ...x });

test('account spenti: la pagina dice che arrivano, niente moduli', () => {
  _imposta({ account: 'spenti' }); _impostaConto();
  for (const view of ['accedi', 'registrati', 'profilo']){
    const h = schermoConto({ view }).html;
    assert.match(h, /arriveranno presto/);
    assert.doesNotMatch(h, /<form/);
  }
});

test('Accedi: email, password con «Mostra», «Password dimenticata?», «Registrati», «Gioca come ospite»; niente codici', () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  const r = schermoConto({ view: 'accedi' });
  assert.equal(r.key, 'fermo:accedi');
  assert.match(r.html, /<h1 class="barra-titolo">Accedi<\/h1>/);
  assert.match(r.html, /data-form="conto-accedi"/);
  assert.match(r.html, /<label for="conto-email">Email<\/label><input id="conto-email" name="email" type="email" autocomplete="email"/);
  assert.match(r.html, /<label for="conto-password">Password<\/label><div class="campo-password"><input id="conto-password" name="password" type="password" autocomplete="current-password"/);
  assert.match(r.html, /data-act="conto-mostra" aria-controls="conto-password" aria-pressed="false" aria-label="Mostra la password">Mostra</);
  assert.match(r.html, /href="#\/password-dimenticata" data-nav>Password dimenticata\?</);
  assert.match(r.html, /<button class="btn" type="submit">Accedi<\/button>/);
  assert.match(r.html, /Non hai ancora un account\? <a class="link" href="#\/registrati" data-nav>Registrati<\/a>/);
  assert.match(r.html, /href="#\/entra" data-nav>[\s\S]*Gioca come ospite/);
  assert.doesNotMatch(r.html, /one-time-code|codice|nome utente|username/i);
  assert.doesNotMatch(r.html, /conto-umano/, 'Accedi non chiede Turnstile');
  assert.doesNotMatch(r.html, /conto-google|conto-apple|oppure/, 'Google e Apple spenti: niente pulsanti');
  _imposta({ account: 'accesi', accessi: ['password', 'google'] });
  const g = schermoConto({ view: 'accedi' }).html;
  assert.match(g, /data-act="conto-google"[\s\S]*Continua con Google[\s\S]*oppure con l’email[\s\S]*data-form="conto-accedi"/, 'Google in cima, prima del modulo');
  assert.match(schermoConto({ view: 'registrati' }).html, /data-act="conto-google"[\s\S]*data-form="conto-registrati"/, 'anche in Registrati');
  assert.doesNotMatch(g, /conto-apple/);
  // si torna da dove si è venuti (l'indietro e la pagina dopo l'entrata)
  ricordaPagina('#/gioco/scopa'); ricordaPagina('#/registrati'); ricordaPagina('#/testi/privacy');
  assert.match(schermoConto({ view: 'accedi' }).html, /href="#\/gioco\/scopa" data-nav aria-label="Indietro"/);
  spegni();
});

test('«Mostra» cambia solo la casella della password, avanti e indietro', () => {
  const input = { type: 'password' }, attr = {};
  const bt = { textContent: 'Mostra', setAttribute: (k, v) => { attr[k] = v; }, closest: () => ({ querySelector: () => input }) };
  assert.ok(azioneConto('conto-mostra', bt));
  assert.deepEqual([input.type, bt.textContent, attr['aria-pressed'], attr['aria-label']], ['text', 'Nascondi', 'true', 'Nascondi la password']);
  azioneConto('conto-mostra', bt);
  assert.deepEqual([input.type, bt.textContent, attr['aria-pressed'], attr['aria-label']], ['password', 'Mostra', 'false', 'Mostra la password']);
});

test('Registrati: un modulo solo con i dati, la data con il calendario, la nazionalità con l’Italia in cima, i consensi', () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  const h = schermoConto({ view: 'registrati' }).html;
  assert.match(h, /<h1 class="barra-titolo">Registrati<\/h1>/);
  const etichette = [...h.matchAll(/<label for="conto-([a-z]+)">([^<]+)<\/label>/g)].map((m) => `${m[1]}:${m[2]}`);
  assert.deepEqual(etichette, ['nome:Nome', 'cognome:Cognome', 'nascita:Data di nascita', 'sesso:Sesso', 'nazionalita:Nazionalità', 'citta:Città', 'email:Email', 'password:Password', 'conferma:Conferma password']);
  assert.match(h, /<div class="conto-riga"><div class="conto-campo" data-campo="nome">[\s\S]*data-campo="cognome"/, 'nome e cognome affiancati');
  assert.match(h, new RegExp(`name="nascita" type="date" autocomplete="bday" min="1900-01-01" max="${nascitaMassima()}" required`));
  assert.match(h, /Devi avere almeno 14 anni\./);
  assert.match(h, /<select id="conto-nazionalita" name="nazionalita" required[^>]*><option value="" selected>Scegli<\/option><option value="IT">Italia<\/option><option disabled>/);
  assert.match(h, /<option value="FR">Francia<\/option>/);
  assert.match(h, /<select id="conto-sesso" name="sesso" required[^>]*><option value="" selected>Scegli<\/option><option value="maschio">Maschio<\/option><option value="femmina">Femmina<\/option><option value="non_dichiarato">Preferisco non dichiararlo<\/option><\/select>/);
  assert.match(h, new RegExp(`Almeno ${PASSWORD_MIN} caratteri\\. Va bene anche una frase\\.`));
  assert.equal((h.match(/type="password"/g) || []).length, 2);
  assert.match(h, /name="termini" required> <span>Accetto i <a class="link" href="#\/testi\/termini" target="_blank" rel="noopener">termini/);
  assert.match(h, /name="privacy" required> <span>Ho letto <a class="link" href="#\/testi\/privacy" target="_blank"/);
  assert.match(h, /name="marketing"> <span>Voglio ricevere via email le novità di Desco \(facoltativo\)/);
  assert.equal((h.match(/type="checkbox"/g) || []).length, 3);
  assert.match(h, /<button class="btn" type="submit">Crea l’account<\/button>/);
  assert.match(h, /Hai già un account\? <a class="link" href="#\/accedi" data-nav>Accedi<\/a>/);
  assert.doesNotMatch(h, /username|nome utente|one-time-code/i);
  // con Turnstile acceso (staging e produzione) c'è la casella della verifica
  _imposta({ account: 'accesi', turnstile: '1x00000000000000000000AA' });
  assert.match(schermoConto({ view: 'registrati' }).html, /<div class="conto-umano"><\/div>/);
  spegni();
});

test('i moduli si fermano prima della rete, con l’errore sotto il campo giusto', () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  const chiamate = rete(() => [500, {}]);
  const errori = [];
  const prova = (f) => { assert.ok(moduloConto(f, (t) => errori.push(t))); };
  const reg = (x = {}) => modulo('conto-registrati', { ...DATI, email: 'anna@esempio.it', password: 'una frase lunga', conferma: 'una frase lunga', termini: true, privacy: true, marketing: false, ...x });
  prova(modulo('conto-accedi', { email: 'anna', password: 'x' }));
  prova(modulo('conto-accedi', { email: 'anna@esempio.it', password: '' }));
  prova(reg({ password: 'corta', conferma: 'corta' }));
  prova(reg({ conferma: 'un’altra frase' }));
  prova(reg({ nascita: '2020-01-01' }));
  prova(reg({ termini: false }));
  prova(reg({ nome: '', citta: '' }));
  prova(modulo('conto-dimenticata', { email: '' }));
  prova(modulo('conto-nuova', { password: 'una frase lunga', conferma: 'diversa' }, { gettone: 'abcdefgh' }));
  prova(modulo('conto-cancella', { conferma: 'cancella' }));
  assert.deepEqual(errori, [
    erroreCampo('email', 'anna'), 'Scrivi la password.',
    `La password deve avere almeno ${PASSWORD_MIN} caratteri.`, 'Le due password non coincidono.',
    'Per creare un account devi avere almeno 14 anni. Puoi giocare lo stesso come ospite.',
    'Per creare l’account accetta i termini e conferma di aver letto l’informativa.',
    'Correggi i campi segnati.', 'Scrivi l’email.', 'Le due password non coincidono.', 'Scrivi CANCELLA, tutto maiuscolo.']);
  assert.deepEqual(chiamate, [], 'nessuna chiamata al server');
  assert.equal(moduloConto(modulo('lega-nuova'), () => {}), false);
  spegni();
});

test('un errore del server con i campi si scrive sotto i campi: aria-invalid, il messaggio, il fuoco sul primo', async () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  rete((url) => (url === '/api/auth/sign-up/email' ? [400, { errore: 'dati-non-validi', messaggio: 'Controlla i dati.', campi: [{ campo: 'citta', messaggio: 'La città può avere al massimo 80 caratteri.' }] }] : [500, {}]));
  const caselle = {}, attr = {};
  const campo = (nome) => {
    const box = { hidden: true, textContent: '' }, el = { setAttribute: (k, v) => { attr[nome] = v; }, focus: () => { attr.fuoco = nome; } };
    caselle[nome] = box;
    return { querySelector: (s) => (s === '.errore-campo' ? box : el) };
  };
  const f = modulo('conto-registrati', { ...DATI, email: 'anna@esempio.it', password: 'una frase lunga', conferma: 'una frase lunga', termini: true, privacy: true });
  const citta = campo('citta');
  f.querySelector = (s) => (s === '[data-campo="citta"]' ? citta : null);
  f.querySelectorAll = (s) => (s === '.errore-campo' ? Object.values(caselle) : []);
  const errori = [];
  moduloConto(f, (t) => errori.push(t));
  await attendi();
  assert.deepEqual(errori, ['La città può avere al massimo 80 caratteri.']);
  assert.deepEqual([caselle.citta.hidden, caselle.citta.textContent, attr.citta, attr.fuoco], [false, 'La città può avere al massimo 80 caratteri.', 'true', 'citta']);
  spegni();
});

test('Accedi: credenziali sbagliate, troppi tentativi, server muto', async () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  let risposta = [401, { code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' }];
  const chiamate = rete(() => risposta);
  const errori = [];
  const entra = async () => { moduloConto(modulo('conto-accedi', { email: ' Anna@Esempio.it ', password: 'sbagliata' }), (t) => errori.push(t)); await attendi(); };
  await entra();
  assert.deepEqual(chiamate[0], ['POST', '/api/auth/sign-in/email', { email: 'anna@esempio.it', password: 'sbagliata' }]);
  risposta = [429, {}]; await entra();
  risposta = [403, { errore: 'bloccato', messaggio: 'Troppi tentativi con questa email: riprova tra 15 minuti.' }]; await entra();
  globalThis.fetch = async () => { throw new TypeError('rete'); }; await entra();
  assert.deepEqual(errori, ['Email o password sbagliate.', 'Troppi tentativi: riprova tra un minuto.', 'Troppi tentativi con questa email: riprova tra 15 minuti.', 'Il server non risponde. Riprova tra poco.']);
  // l'email scritta resta tra Accedi, Registrati e Password dimenticata
  assert.match(schermoConto({ view: 'password-dimenticata' }).html, /value="anna@esempio\.it"/);
  spegni();
});

test('Registrati: il corpo che va al server, poi dentro con l’avviso e il profilo; l’email già usata sotto il campo', async () => {
  globalThis.localStorage = deposito();
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  let firmato = false;
  const chiamate = rete((url) => {
    if (url === '/api/auth/sign-up/email') return firmato ? [422, { code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' }] : ((firmato = true), [200, { token: null }]);
    if (url === '/api/io') return [200, IO({ utente: { ...IO().utente, emailVerificata: false } })];
    return [200, {}];
  });
  const f = () => modulo('conto-registrati', { nome: ' Anna ', cognome: 'Rossi', nascita: '1990-05-04', sesso: 'non_dichiarato', nazionalita: 'IT', citta: 'Bari', email: 'Anna@Esempio.it', password: 'una frase lunga', conferma: 'una frase lunga', termini: true, privacy: true, marketing: true });
  const errori = [];
  moduloConto(f(), (t) => errori.push(t));
  await attendi();
  assert.deepEqual(chiamate[0], ['POST', '/api/auth/sign-up/email', { nome: 'Anna', cognome: 'Rossi', nascita: '1990-05-04', sesso: 'non_dichiarato', nazionalita: 'IT', citta: 'Bari', email: 'anna@esempio.it', password: 'una frase lunga', consensi: { privacy: true, termini: true, marketing: true } }]);
  assert.deepEqual(errori, []);
  const p = schermoConto({ view: 'profilo' }).html;
  assert.match(p, /Account creato\. Ti abbiamo inviato un link per confermare l’email\./);
  assert.match(p, /<b>Conferma la tua email\.<\/b> Ti abbiamo inviato un link a anna@esempio\.it\.[\s\S]*data-act="conto-rimanda">Invia di nuovo/);
  _impostaConto({ io: 'fuori' });
  moduloConto(f(), (t) => errori.push(t));
  await attendi();
  assert.deepEqual(errori, ['Con questa email c’è già un account. Accedi, o usa «Password dimenticata?».']);
  spegni();
});

test('Password dimenticata: il link parte, la pagina lo dice; «Invia di nuovo» riapre il modulo', async () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  let h = schermoConto({ view: 'password-dimenticata' }).html;
  assert.match(h, /<h1 class="barra-titolo">Password dimenticata<\/h1>/);
  assert.match(h, /data-form="conto-dimenticata"[\s\S]*Invia il link/);
  const chiamate = rete(() => [200, { status: true }]);
  moduloConto(modulo('conto-dimenticata', { email: 'anna@esempio.it' }), () => {});
  await attendi();
  assert.deepEqual(chiamate[0], ['POST', '/api/auth/request-password-reset', { email: 'anna@esempio.it' }]);
  h = schermoConto({ view: 'password-dimenticata' }).html;
  assert.match(h, /Se c’è un account con anna@esempio\.it, tra poco riceverai un’email con un link per scegliere una nuova password\. Il link vale un’ora\./);
  assert.match(h, /data-act="conto-dimenticata-ancora">Invia di nuovo[\s\S]*href="#\/accedi" data-nav>Torna ad Accedi/);
  azioneConto('conto-dimenticata-ancora');
  assert.match(schermoConto({ view: 'password-dimenticata' }).html, /data-form="conto-dimenticata"/);
  spegni();
});

test('Nuova password dal link: salvata porta ad Accedi con l’avviso; un link usato o scaduto lo dice', async () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  const h = schermoConto({ view: 'nuova-password', id: 'Gettone_123' }).html;
  assert.match(h, /data-form="conto-nuova" data-gettone="Gettone_123"/);
  assert.equal((h.match(/autocomplete="new-password"/g) || []).length, 2);
  assert.match(h, /Dopo il salvataggio dovrai accedere di nuovo su tutti i dispositivi\./);
  let risposta = [400, { code: 'INVALID_TOKEN', message: 'Invalid token' }];
  const chiamate = rete(() => risposta);
  const errori = [];
  const salva = async () => { moduloConto(modulo('conto-nuova', { password: 'una frase lunga', conferma: 'una frase lunga' }, { gettone: 'Gettone_123' }), (t) => errori.push(t)); await attendi(); };
  await salva();
  assert.deepEqual(chiamate[0], ['POST', '/api/auth/reset-password', { token: 'Gettone_123', newPassword: 'una frase lunga' }]);
  assert.deepEqual(errori, ['Il link non è più valido: dura un’ora e si può usare una volta sola. Chiedine uno nuovo.']);
  risposta = [200, { status: true }]; await salva();
  assert.match(schermoConto({ view: 'accedi' }).html, /<p class="conto-avviso" role="status">Password salvata\. Ora accedi con quella nuova\.<\/p>/);
  spegni();
});

test('il link che conferma l’email: confermata, email cambiata, scaduto, non vale più', async () => {
  _imposta({ account: 'accesi' });
  for (const [risposta, atteso] of [
    [[200, { status: true, user: null }], /Email confermata\. Da adesso le tue partite entrano nelle statistiche\./],
    [[200, { status: true, user: { id: 'u1' } }], /Email cambiata\. D’ora in poi accedi con il nuovo indirizzo\./],
    [[401, { code: 'TOKEN_EXPIRED' }], /Il link è scaduto: vale 3 giorni\./],
    [[401, { code: 'INVALID_TOKEN' }], /Questo link non è più valido\./],
  ]){
    _impostaConto({ io: 'fuori' });
    const chiamate = rete((url) => (url.startsWith('/api/auth/verify-email') ? risposta : url === '/api/io' ? [200, IO()] : [200, {}]));
    assert.match(schermoConto({ view: 'conferma-email', id: 'abc.def' }).html, /Un momento/);
    await attendi();
    assert.equal(chiamate[0][1], '/api/auth/verify-email?token=abc.def');
    const h = schermoConto({ view: 'conferma-email', id: 'abc.def' }).html;
    assert.match(h, atteso);
    assert.equal(chiamate.filter(([, u]) => u.startsWith('/api/auth/verify-email')).length, 1, 'il link si usa una volta');
  }
  spegni();
});

test('Profilo: chi sei, le voci, Esci; la password solo se c’è; il banner solo se l’email non è confermata', () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: IO() });
  let r = schermoConto({ view: 'profilo' });
  assert.equal(r.key, 'menu:profilo');
  assert.match(r.html, /<h1 class="barra-titolo">Profilo<\/h1>/);
  assert.match(r.html, /<b>Anna Rossi<\/b><small>anna@esempio\.it<\/small>/);
  const voci = [...r.html.matchAll(/class="voce-link"[^>]*>(?:<svg[\s\S]*?<\/svg>)<span>([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(voci, ['I tuoi dati', 'Email', 'Password', 'Preferenze', 'Dispositivi collegati', 'Scarica i tuoi dati', 'Cancella l’account']);
  assert.match(r.html, /data-act="conto-esci">Esci<[\s\S]*data-act="conto-esci-tutti">Esci da tutti i dispositivi/);
  assert.doesNotMatch(r.html, /conto-banner/);
  _impostaConto({ io: IO({ accessi: ['google'], utente: { ...IO().utente, emailVerificata: false } }) });
  r = schermoConto({ view: 'profilo' });
  assert.doesNotMatch(r.html, /href="#\/profilo\/password"/, 'solo Google: niente password da cambiare');
  assert.match(r.html, /class="conto-banner"/);
  // fuori, il profilo porta ad Accedi (e dopo l'entrata si torna qui)
  _impostaConto({ io: 'fuori' });
  r = schermoConto({ view: 'profilo', id: 'dati' });
  assert.match(r.html, /data-form="conto-accedi"/);
  spegni();
});

test('Profilo: i tuoi dati, l’email, la password, le preferenze', () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: IO({ novita: true }) });
  let h = schermoConto({ view: 'profilo', id: 'dati' }).html;
  assert.match(h, /<h1 class="barra-titolo">I tuoi dati<\/h1>/);
  assert.match(h, /name="nome"[^>]*value="Anna"[\s\S]*name="cognome"[^>]*value="Rossi"[\s\S]*name="nascita"[^>]*value="1990-05-04"[\s\S]*<option value="IT" selected>Italia<[\s\S]*name="citta"[^>]*value="Bari"/);
  assert.match(h, /href="#\/profilo" data-nav aria-label="Indietro"/);
  h = schermoConto({ view: 'profilo', id: 'email' }).html;
  assert.match(h, /La tua email attuale è <b>anna@esempio\.it<\/b>[\s\S]*Nuova email[\s\S]*autocomplete="current-password"[\s\S]*Cambia l’email/);
  h = schermoConto({ view: 'profilo', id: 'password' }).html;
  assert.match(h, /Password attuale[\s\S]*Nuova password[\s\S]*Conferma la nuova password[\s\S]*name="altri" checked> <span>Esci dagli altri dispositivi/);
  h = schermoConto({ view: 'profilo', id: 'preferenze' }).html;
  assert.match(h, /Il tuo nome al tavolo[\s\S]*name="alTavolo"[^>]*maxlength="16"[^>]*value="Anna"/);
  assert.match(h, /data-act="animale" data-id="volpe" aria-checked="true"/);
  assert.match(h, /name="marketing" checked> <span>Voglio ricevere via email le novità di Desco/);
  spegni();
});

test('Profilo: salvare dati, email e password manda le rotte giuste e torna al profilo con l’esito', async () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: IO() });
  const chiamate = rete((url) => (url === '/api/auth/change-password' ? [400, { code: 'INVALID_PASSWORD' }] : url === '/api/auth/change-email' ? [200, { status: true }] : url === '/api/io/anagrafica' ? [200, { utente: { ...DATI, citta: 'Lecce' } }] : [404, {}]));
  const errori = [];
  moduloConto(modulo('conto-dati', { ...DATI, citta: 'Lecce' }), (t) => errori.push(t));
  await attendi();
  assert.deepEqual(chiamate.at(-1), ['PATCH', '/api/io/anagrafica', { ...DATI, citta: 'Lecce' }]);
  assert.match(schermoConto({ view: 'profilo' }).html, /Dati salvati\./);
  moduloConto(modulo('conto-email', { email: 'anna@esempio.it', password: 'x' }), (t) => errori.push(t));
  moduloConto(modulo('conto-email', { email: 'nuova@esempio.it', password: 'una frase lunga' }), (t) => errori.push(t));
  await attendi();
  assert.deepEqual(chiamate.at(-1), ['POST', '/api/auth/change-email', { newEmail: 'nuova@esempio.it', password: 'una frase lunga' }]);
  assert.match(schermoConto({ view: 'profilo' }).html, /Ti abbiamo inviato un link a nuova@esempio\.it: l’email cambierà quando lo aprirai\./);
  moduloConto(modulo('conto-cambia', { attuale: 'sbagliata', password: 'una frase lunga', conferma: 'una frase lunga', altri: true }), (t) => errori.push(t));
  await attendi();
  assert.deepEqual(chiamate.at(-1), ['POST', '/api/auth/change-password', { currentPassword: 'sbagliata', newPassword: 'una frase lunga', revokeOtherSessions: true }]);
  assert.deepEqual(errori, ['Questa è già la tua email.', 'La password attuale è sbagliata.']);
  spegni();
});

test('Completa i dati: un account senza i dati (o senza consensi) li chiede prima di tutto, poi riprende l’azione', async () => {
  const { chiediAccount, impostaDopoAccesso, azioneInSospeso } = await import('../../apps/hub/src/conto.js');
  globalThis.localStorage = deposito();
  const fatte = [];
  impostaDopoAccesso((a) => fatte.push(a));
  let io = IO({ consensiMancanti: ['privacy', 'termini'], datiMancanti: ['cognome', 'nascita', 'sesso', 'nazionalita', 'citta'], utente: { id: 'u2', email: 'bea@esempio.it', emailVerificata: true, nome: 'Bea' } });
  _imposta({ account: 'accesi', tavoli: 'account' }); _impostaConto({ io });
  chiediAccount({ tipo: 'apri', extra: { game: 'scopa', contro: 'amici' } });
  _impostaConto({ io });
  for (const view of ['accedi', 'registrati', 'profilo']){
    const r = schermoConto({ view });
    assert.equal(r.key, 'fermo:account:completa', view);
    assert.match(r.html, /<h1 class="barra-titolo">Completa i dati<\/h1>[\s\S]*data-form="conto-completa" data-consensi="true" data-dati="true"/);
    assert.match(r.html, /name="nome"[^>]*value="Bea"[\s\S]*name="termini"[\s\S]*name="privacy"/);
  }
  const chiamate = rete((url) => (url === '/api/io' ? [200, io] : [200, {}]));
  io = IO({ utente: { id: 'u2', email: 'bea@esempio.it', emailVerificata: true, ...DATI, nome: 'Bea' } });
  moduloConto(modulo('conto-completa', { ...DATI, nome: 'Bea', termini: true, privacy: true, marketing: false }, { consensi: 'true', dati: 'true' }), () => {});
  await attendi(20);
  assert.deepEqual(chiamate.slice(0, 2).map(([m, u]) => `${m} ${u}`), ['POST /api/io/consensi', 'PATCH /api/io/anagrafica']);
  assert.deepEqual(chiamate[0][2], { privacy: true, termini: true });
  assert.deepEqual(fatte.map((a) => a.extra), [{ game: 'scopa', contro: 'amici' }], 'il tavolo si apre dopo i dati');
  assert.equal(azioneInSospeso(), null);
  spegni();
});

test('Dispositivi collegati e cancellazione dell’account', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-18T10:00:00Z') });   // dal 2027 la data porterebbe anche l'anno
  const { nomeDispositivo } = await import('../../apps/hub/src/conto.js');
  _imposta({ account: 'accesi' });
  _impostaConto({ io: IO(), mia: 's2', sessioni: [
    { id: 's1', token: 't1', createdAt: '2026-12-12T20:31:00.000Z', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15' },
    { id: 's2', token: 't2', createdAt: '2026-12-18T09:00:00.000Z', userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' }] });
  const d = schermoConto({ view: 'profilo', id: 'dispositivi' });
  assert.equal(d.key, 'menu:profilo:dispositivi');
  assert.match(d.html, /<b>Chrome su Android<\/b><small>Questo dispositivo<\/small>[\s\S]*<b>Safari su Mac<\/b><small>Accesso effettuato 12 dic, 21:31<\/small>/);
  assert.equal((d.html.match(/data-act="conto-scollega"/g) || []).length, 1);
  assert.match(d.html, /data-token="t1" aria-label="Scollega Safari su Mac">Scollega/);
  assert.equal(nomeDispositivo('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'), 'Safari su iPhone');
  assert.equal(nomeDispositivo(''), 'Dispositivo');
  // cancellazione: domanda, conseguenze, la password (o CANCELLA senza password), «Annulla»
  let h = schermoConto({ view: 'profilo', id: 'cancella' }).html;
  assert.match(h, /<h1 class="barra-titolo">Vuoi cancellare l’account\?<\/h1>/);
  assert.match(h, /I risultati delle partite resteranno, ma senza il tuo nome\./);
  assert.match(h, /Per confermare scrivi la password[\s\S]*class="btn pericolo" type="submit">Cancella<[\s\S]*>Annulla</);
  _impostaConto({ io: IO({ accessi: ['google'] }), rientra: true });
  h = schermoConto({ view: 'profilo', id: 'cancella' }).html;
  assert.match(h, /Per confermare scrivi CANCELLA/);
  assert.match(h, /Per sicurezza accedi di nuovo, poi riprova\.[\s\S]*data-act="conto-rientra">Accedi di nuovo/);
  // con la password sbagliata l'errore va sotto il campo
  _impostaConto({ io: IO() });
  const chiamate = rete(() => [403, { errore: 'password-sbagliata', messaggio: 'La password è sbagliata.' }]);
  const errori = [];
  moduloConto(modulo('conto-cancella', { password: 'sbagliata' }), (t) => errori.push(t));
  await attendi();
  assert.deepEqual(chiamate[0], ['DELETE', '/api/io', { password: 'sbagliata' }]);
  assert.deepEqual(errori, ['La password è sbagliata.']);
  spegni();
});

test('Esci: il server chiude la sessione e la pagina sa che sei fuori', async () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: IO() });
  const chiamate = rete(() => [200, { success: true }]);
  const avvisi = [];
  azioneConto('conto-esci', null, { avviso: (t) => avvisi.push(t) });
  await attendi();
  assert.deepEqual(chiamate[0], ['POST', '/api/auth/sign-out', {}]);
  assert.deepEqual(avvisi, ['Sei uscito']);
  assert.match(schermoConto({ view: 'accedi' }).html, /data-form="conto-accedi"/);
  spegni();
});

test('la TV non mostra mai le pagine per entrare o registrarsi', () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  for (const ua of ['Mozilla/5.0 (SMART-TV; LINUX; Tizen 2.3) AppleWebKit/538.1 (KHTML, like Gecko) Version/2.3 TV Safari/538.1',
    'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux armv7l) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/94.0 Safari/537.36 CrKey/1.56.500000',
    'Mozilla/5.0 (Linux; Android 9; AFTMM) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0 Mobile Safari/537.36']) assert.ok(schermoTV(ua), ua);
  for (const ua of ['Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15']) assert.equal(schermoTV(ua), false, ua);
  const prima = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 2.3)' }, configurable: true });
  try {
    for (const view of ['accedi', 'registrati', 'password-dimenticata', 'profilo']){
      const r = schermoConto({ view });
      assert.equal(r.key, 'menu:account:tv', view);
      assert.match(r.html, /Sulla TV non serve un account\.<\/b> Accedi dal telefono: la TV mostra il tavolo\./);
      assert.doesNotMatch(r.html, /<form|type="password"/);
    }
  } finally { if (prima) Object.defineProperty(globalThis, 'navigator', prima); else delete globalThis.navigator; spegni(); }
});

test('le strade di prima (#/account/…) portano alle pagine nuove', () => {
  assert.deepEqual(rottaVecchiaAccount(null), { page: 'menu', view: 'profilo', id: null });
  assert.deepEqual(rottaVecchiaAccount('tavolo'), { page: 'menu', view: 'accedi' });
  assert.deepEqual(rottaVecchiaAccount('profilo'), { page: 'menu', view: 'profilo', id: 'preferenze' });
  assert.deepEqual(rottaVecchiaAccount('dispositivi'), { page: 'menu', view: 'profilo', id: 'dispositivi' });
  assert.deepEqual(rottaVecchiaAccount('boh'), { page: 'menu', view: 'profilo', id: null });
});

test('in alto un\'icona sola, il profilo: porta ad «Accedi» da fuori e al «Profilo» da dentro; sulla TV ai progressi', async () => {
  const { menuScreen } = await import('../../apps/hub/src/menu.js');
  const oggi = { oggi: new Date('2026-12-18T10:00:00') };
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  let h = menuScreen({ view: 'inizio' }, oggi).html;
  assert.match(h, /<a class="tondo tondo-barra tondo-profilo" href="#\/accedi" aria-label="Accedi" data-nav><span class="tondo-ico"><svg[\s\S]*?<\/svg><\/span><\/a>/);
  assert.equal(h.match(/tondo-profilo/g).length, 1, 'un\'icona sola, niente animale accanto');
  assert.doesNotMatch(h, /href="#\/profilo"|href="#\/cammino"|chip-entra|profilo-livello/);
  assert.match(menuScreen({ view: 'come' }, oggi).html, /href="#\/accedi" data-nav>[\s\S]*?<span>Accedi<\/span>/);
  _impostaConto({ io: IO() });
  h = menuScreen({ view: 'inizio' }, oggi).html;
  assert.match(h, /class="tondo tondo-barra tondo-profilo" href="#\/profilo" aria-label="Profilo" data-nav>/);
  assert.doesNotMatch(h, /href="#\/accedi"/);
  const prima = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (Web0S; Linux/SmartTV)' }, configurable: true });
  try {
    _impostaConto({ io: 'fuori' });
    const tv = menuScreen({ view: 'inizio' }, oggi).html;
    assert.doesNotMatch(tv, /href="#\/accedi"|href="#\/profilo"/);
    assert.match(tv, /class="tondo tondo-barra tondo-profilo" href="#\/cammino" aria-label="I tuoi progressi"/);
  } finally { if (prima) Object.defineProperty(globalThis, 'navigator', prima); else delete globalThis.navigator; spegni(); }
});

// PRD-5 · l'informativa in breve dice lo stato di oggi (ospiti, account spenti) e solo cose che il codice fa
test('informativa da ospite: niente account, i numeri sono quelli del codice', async () => {
  const { TESTI, testoPer } = await import('../../apps/hub/src/conto.js');
  const { TABLE_LIMITS } = await import('../../services/table/src/table.js');
  const { LEGA_LIMITI } = await import('../../packages/leghe/src/privata.js');
  _imposta({ account: 'spenti' }); _impostaConto();
  const r = schermoConto({ view: 'testi', id: 'privacy' });
  assert.equal(r.key, 'menu:testi:privacy');
  assert.doesNotMatch(r.html, /Bozza|conto-bozza/);
  assert.doesNotMatch(r.html, /password|Descoin|12 mesi|in Europa|Non conserviamo il tuo indirizzo IP|solo sul tuo telefono/i);
  // parole che Desco non usa e promesse che non fa (CLAUDE.md, G19)
  assert.doesNotMatch(r.html, /soldi|scommess|vincit|per sempre|senza pubblicità|niente acquisti|\bmai\b|—|–/i);
  assert.match(r.html, /href="#\/come"/, 'si torna a «Come funziona»');
  for (const p of TESTI.privacy.punti) assert.ok(r.html.includes(p.replace(/&/g, '&amp;')), p);
  const GIORNO = 86400000;
  const informativa = TESTI.privacy.punti.join(' ');
  assert.ok(informativa.includes(`da ${TABLE_LIMITS.senzaNessunoMs / 60000} minuti`) && informativa.includes(`dopo ${TABLE_LIMITS.soloTvMs / 60000} minuti`), 'i tempi del tavolo fermo');
  assert.ok(informativa.includes(`${LEGA_LIMITI.datiDopoFine / GIORNO} giorni dopo la fine`), 'i giorni dopo la fine della lega');
  assert.ok(informativa.includes(`dopo ${LEGA_LIMITI.datiFermi / GIORNO} giorni senza partite`), 'i giorni della lega ferma');
  // le statistiche (docs/piattaforma/11-statistiche.md): conteggi totali per 3 mesi (Analytics Engine). Web Analytics
  // solo dopo «Accetta», detto con gli USA (Sergio, 19/12 sera); niente registro delle richieste con l'IP (G28)
  assert.ok(informativa.includes('Restano 3 mesi su Cloudflare'), 'le statistiche sono dette');
  assert.ok(informativa.includes('Se accetti, la pagina carica anche Cloudflare Web Analytics') && informativa.includes('Stati Uniti'), 'Web Analytics detto');
  assert.ok(informativa.includes('non tiene un registro delle richieste'), 'G28');
  assert.equal(testoPer('boh', 'spenti').titolo, 'Informativa', 'un indirizzo sbagliato mostra l’informativa');
  assert.equal(testoPer('constructor', 'spenti').titolo, 'Informativa');
  assert.equal(schermoConto({ view: 'testi', id: 'constructor' }).key, 'menu:testi:privacy');
});

// I termini d'uso (LEG, 19/12/2026): lo stesso testo con e senza account, la data, le sezioni, la versione uguale a
// quella dei consensi (chi ha un account li riaccetta quando cambiano), solo cose che il codice fa
test('termini d’uso: sezioni di TERMINI, data, versione dei consensi, parole che Desco non usa', async () => {
  const { TERMINI, frasiDi } = await import('../../apps/hub/src/termini.js');
  const { VERSIONI_TESTI } = await import('../../services/api/src/consensi.js');
  const { TABLE_LIMITS } = await import('../../services/table/src/table.js');
  assert.equal(VERSIONI_TESTI.termini, TERMINI.versione, 'la versione accettata è quella del testo');
  assert.ok(TERMINI.sezioni.length >= 10);
  assert.equal(new Set(TERMINI.sezioni.map((x) => x.id)).size, TERMINI.sezioni.length, 'un id per articolo');
  const tutto = [...TERMINI.breve, ...TERMINI.sezioni.flatMap(frasiDi)].join(' ');
  assert.ok(tutto.includes(`nessuno è collegato da ${TABLE_LIMITS.senzaNessunoMs / 60000} minuti`) && tutto.includes(`almeno ${TABLE_LIMITS.fermoMs / 60000} minuti nessuno gioca`) && tutto.includes(`fino a ${TABLE_LIMITS.soloTvMs / 60000} minuti`), 'i tempi del tavolo fermo');
  assert.ok(tutto.includes(`non fa niente per ${TABLE_LIMITS.attesaMs / 60000} minuti`), 'la mossa dopo l’attesa');
  assert.equal(TABLE_LIMITS.sostitutoMs, 60_000, '«scollegata per più di un minuto»');
  assert.ok(tutto.includes('Se chiudi la pagina, dopo un minuto il computer comincia a giocare al posto tuo. Se torni entro 5 minuti riprendi il posto'), 'chi chiude la pagina');
  assert.equal(TABLE_LIMITS.chiusaMs, 60_000, '«chiudi la pagina per più di un minuto»');
  assert.ok(tutto.includes('almeno 14 anni') && tutto.includes('entro 7 giorni'));
  assert.doesNotMatch(tutto, /Porcelli|Sergio|@gmail/i, 'il nome del titolare sta nell’informativa');
  for (const account of ['spenti', 'accesi']){
    _imposta({ account }); _impostaConto();
    const h = schermoConto({ view: 'testi', id: 'termini' }).html;
    assert.match(h, /<h1[^>]*>Termini e condizioni<\/h1>/, account);
    assert.ok(h.includes(`Aggiornati il ${TERMINI.aggiornati}.`), account);
    for (const x of TERMINI.breve) assert.ok(h.includes(x), x);
    TERMINI.sezioni.forEach((x, i) => {
      assert.ok(h.includes(`<h2 class="conto-sezione">${i + 1}. ${x.titolo}</h2>`), x.titolo);
      x.punti.forEach((p, k) => assert.ok(h.includes(`<span class="conto-numero">${i + 1}.${k + 1}</span>`), `${i + 1}.${k + 1}`));
      for (const p of frasiDi(x)) if (!p.includes('{art:')) assert.ok(h.includes(p), p);
    });
    const decisioni = TERMINI.sezioni.findIndex((x) => x.id === 'decisioni') + 1;
    assert.ok(h.includes(`nell’articolo ${decisioni} o quando`), 'il rimando porta il numero giusto');
    assert.doesNotMatch(h, /\{art:|undefined|\[object/, account);
    assert.doesNotMatch(h, /Bozza|conto-bozza/, account);
    assert.doesNotMatch(h, /soldi|scommess|vincit|per sempre|senza pubblicità|niente acquisti|—|–/i, account);
  }
  _imposta({ account: 'spenti' });
});

test('informativa: sotto le righe in breve, l’indirizzo per scrivere e i due testi completi su Iubenda', async () => {
  const { INFORMATIVA } = await import('../../apps/hub/src/conto.js');
  const { menuScreen } = await import('../../apps/hub/src/menu.js');
  assert.equal(INFORMATIVA.indirizzo, 'privacy@desco.games');
  for (const u of [INFORMATIVA.completa, INFORMATIVA.cookie]) assert.match(u, /^https:\/\/www\.iubenda\.com\/privacy-policy\/\d+(\/cookie-policy)?$/);
  const esterno = (html, u) => html.includes(`href="${u}" target="_blank" rel="noopener"`);
  for (const account of ['spenti', 'accesi']){
    _imposta({ account }); _impostaConto();
    const p = schermoConto({ view: 'testi', id: 'privacy' }).html;
    assert.ok(p.includes(`href="mailto:${INFORMATIVA.indirizzo}"`), account);
    assert.ok(esterno(p, INFORMATIVA.completa) && esterno(p, INFORMATIVA.cookie), account);
    assert.ok(p.indexOf('class="conto-testo"') < p.indexOf('mailto:'), 'prima le righe in breve, poi il contatto');
    const t = schermoConto({ view: 'testi', id: 'termini' }).html;
    assert.ok(esterno(t, INFORMATIVA.completa) && esterno(t, INFORMATIVA.cookie), 'in fondo ai termini, l’informativa e la cookie policy');
  }
  _imposta({ account: 'spenti' });
  // in «Come funziona» › Altro e in fondo alla pagina d'inizio, sopra nessun numero di parole (dopo «I più giocati»)
  const come = menuScreen({ view: 'come' }, { oggi: new Date('2026-12-18T10:00:00') }).html;
  assert.ok(esterno(come, INFORMATIVA.completa) && esterno(come, INFORMATIVA.cookie));
  assert.match(come, /href="#\/testi\/privacy" data-nav>[\s\S]*?<span>I tuoi dati in breve<\/span>/);
  const inizio = menuScreen({ view: 'inizio' }, { oggi: new Date('2026-12-18T10:00:00') }).html;
  const piede = inizio.slice(inizio.indexOf('class="piede-inizio"'));
  assert.ok(inizio.indexOf('<section class="striscia"') < inizio.indexOf('class="piede-inizio"'), 'il piede viene dopo «I più giocati»');
  assert.ok(esterno(piede, INFORMATIVA.completa) && esterno(piede, INFORMATIVA.cookie));
  assert.match(piede, /href="#\/testi\/termini" data-nav>Termini</);
  // il nome del titolare sta solo nell'informativa completa, non nel sito
  assert.doesNotMatch(come + inizio + schermoConto({ view: 'testi', id: 'privacy' }).html, /titolare/i);
});

test('informativa con gli account accesi: senza bozza, i dati della registrazione con il loro scopo e i servizi', async () => {
  const { TESTI, TESTI_ACCOUNT } = await import('../../apps/hub/src/conto.js');
  _imposta({ account: 'accesi' }); _impostaConto();
  const h = schermoConto({ view: 'testi', id: 'privacy' }).html;
  assert.doesNotMatch(h, /Bozza|conto-bozza/);
  assert.match(h, /href="#\/profilo"/);
  for (const p of [...TESTI.privacy.punti, ...TESTI_ACCOUNT.privacy]) assert.ok(h.includes(p), p);
  assert.doesNotMatch(h, /in Europa|Non conserviamo il tuo indirizzo IP|solo sul tuo telefono|nome utente/);
  assert.doesNotMatch(h, /soldi|scommess|vincit|per sempre|senza pubblicità|niente acquisti|—|–/i);
  const privacy = TESTI_ACCOUNT.privacy.join(' ');
  for (const dato of ['il nome e il cognome', 'la data di nascita', 'il sesso', 'Preferisco non dichiararlo', 'la nazionalità e la città', '7 giorni', 'almeno 14 anni', 'Neon', 'Francoforte', 'Cloudflare Turnstile', 'Have I Been Pwned']) assert.ok(privacy.includes(dato), dato);
  _imposta({ account: 'spenti' });
});

test('G26: «Accedi» con un tavolo da aprire dice perché, e la strada contro il computer', async () => {
  const { chiediAccount, azioneInSospeso, dimenticaAzione } = await import('../../apps/hub/src/conto.js');
  globalThis.localStorage = deposito();
  chiediAccount({ tipo: 'apri', extra: { game: 'briscola', contro: 'amici' } });
  assert.deepEqual({ ...azioneInSospeso(), quando: 0 }, { tipo: 'apri', extra: { game: 'briscola', contro: 'amici' }, quando: 0 });
  _imposta({ account: 'accesi', tavoli: 'account' }); _impostaConto({ io: 'fuori' });
  const r = schermoConto({ view: 'accedi' });
  assert.equal(r.key, 'fermo:accedi:tavolo');
  assert.match(r.html, /<b>Per aprire un tavolo con gli amici serve un account\.<\/b> Per unirti a un tavolo già aperto non serve\./);
  assert.match(r.html, /href="#\/gioco\/briscola\/computer"[^>]*>[\s\S]*Gioca contro il computer/);
  assert.match(schermoConto({ view: 'registrati' }).html, /conto-perche/, 'anche in Registrati');
  chiediAccount({ tipo: 'apri', extra: { game: 'scopa', contro: 'amici', aperto: true, solo: { posti: 2, livello: 'normale' } } });
  assert.equal(azioneInSospeso().extra.aperto, true, 'dopo l’accesso il tavolo si apre a tutti');
  assert.match(schermoConto({ view: 'accedi' }).html, /<b>Per aprire un tavolo a tutti serve un account\.<\/b> Per sederti al tavolo di un altro non serve\./);
  assert.equal(azioneInSospeso(Date.now() + 31 * 60_000), null, 'dopo 30 minuti non vale più');
  chiediAccount({ tipo: 'apri', extra: {} }); dimenticaAzione();
  assert.equal(azioneInSospeso(), null);
  assert.doesNotMatch(schermoConto({ view: 'accedi' }).html, /conto-perche/);
  spegni();
});

test('G26: entrati con email e password, l’azione in sospeso si fa da sola, una volta', async () => {
  const { chiediAccount, impostaDopoAccesso, azioneInSospeso } = await import('../../apps/hub/src/conto.js');
  globalThis.localStorage = deposito();
  const fatte = [];
  impostaDopoAccesso((a) => fatte.push(a));
  rete((url) => (url === '/api/io' ? [200, IO()] : [200, {}]));
  _imposta({ account: 'accesi', tavoli: 'account' }); _impostaConto({ io: 'fuori' });
  chiediAccount({ tipo: 'apri', extra: { game: 'scopa', contro: 'amici' } });
  assert.ok(moduloConto(modulo('conto-accedi', { email: 'anna@esempio.it', password: 'una frase lunga' }), () => {}));
  await attendi();
  assert.deepEqual(fatte.map((a) => a.extra), [{ game: 'scopa', contro: 'amici' }]);
  assert.equal(azioneInSospeso(), null, 'fatta una volta');
  spegni();
});

test('G26: a fine partita, da ospite e con gli account accesi, l’invito a creare un account (mai altrimenti)', async () => {
  const { invitoAccountHTML } = await import('../../apps/hub/src/conto.js');
  const st = (phase = 'fine', seat = 0) => ({ table: { phase, code: 'ABCDE', played: 1 }, me: { seat } });
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  assert.match(invitoAccountHTML(st()), /href="#\/registrati"[\s\S]*Crea un account per conservare i tuoi risultati/);
  assert.equal(invitoAccountHTML(st('partita')), '');
  assert.equal(invitoAccountHTML(st('fine', null)), '', 'chi guarda senza posto no');
  _impostaConto({ io: IO() });
  assert.equal(invitoAccountHTML(st()), '', 'già entrato');
  _imposta({ account: 'spenti' }); _impostaConto({ io: 'fuori' });
  assert.equal(invitoAccountHTML(st()), '', 'account spenti: come oggi');
});

test('G26: il ritorno da Google o Apple con un errore dice che cosa fare', async () => {
  const { testoErroreOAuth } = await import('../../apps/hub/src/conto.js');
  assert.match(testoErroreOAuth('account_not_linked'), /C’è già un account con questa email\. Accedi con email e password\./);
  assert.match(testoErroreOAuth('collega_dal_profilo'), /C’è già un account con questa email/);
  assert.match(testoErroreOAuth('email_not_found'), /Registrati con email e password/);
  assert.equal(testoErroreOAuth('state_mismatch'), 'Non siamo riusciti a completare l’accesso. Riprova.');
});

test('G26: un account nuovo ha il nome di base «Giocatore»: il telefono senza nome non lo prende e il tavolo chiede il nome', async () => {
  const { savedName } = await import('../../apps/hub/src/net.js');
  let io = null;
  rete((url) => [200, url === '/api/io' ? io : url === '/api/io/ospite' ? { partite: 0 } : {}]);
  _imposta({ account: 'accesi', tavoli: 'account' });
  // la prova nel browser con il server vero (tools/e2e/hub-account-vero.mjs) ha trovato Anna seduta come «Giocatore»
  for (const [nome, atteso] of [['Giocatore', ''], ['Anna', 'Anna']]){
    globalThis.localStorage = deposito();   // un telefono senza nome
    io = IO({ utente: { ...IO().utente, id: `u-${nome}` }, profilo: { nome, avatar: 'volpe' } });
    _impostaConto({ io: 'fuori' });
    assert.ok(moduloConto(modulo('conto-accedi', { email: 'anna@esempio.it', password: 'una frase lunga' }), () => {}));
    await attendi();
    assert.equal(savedName(), atteso, `profilo «${nome}»`);
  }
  spegni();
});

test('G26: chi entra porta sull’account il nome e l’animale del telefono (il database dà «pedina-rossa», che non è un animale)', async () => {
  const corpi = [];
  let io = null;
  globalThis.fetch = async (url, init = {}) => {
    if (init.method && url !== '/api/io' && !url.startsWith('/api/auth/')) corpi.push([init.method, url, JSON.parse(init.body || 'null')]);
    return { ok: true, status: 200, json: async () => (url === '/api/io' ? io : url === '/api/io/ospite' ? { partite: 1 } : {}) };
  };
  _imposta({ account: 'accesi', tavoli: 'account' });
  for (const [profilo, atteso] of [[{ nome: 'Giocatore', avatar: 'pedina-rossa' }, { nome: 'Carla', avatar: 'gufo' }], [{ nome: 'Carla', avatar: 'volpe' }, null]]){
    globalThis.localStorage = deposito();
    localStorage.setItem('desco.nome', 'Carla'); localStorage.setItem('desco.animale', 'gufo'); localStorage.setItem('desco.chiave', 'c'.repeat(32));
    corpi.length = 0;
    io = IO({ utente: { ...IO().utente, id: `u-${profilo.avatar}` }, profilo });
    _impostaConto({ io: 'fuori' });
    assert.ok(moduloConto(modulo('conto-accedi', { email: 'carla@esempio.it', password: 'una frase lunga' }), () => {}));
    await attendi();
    assert.deepEqual(corpi.find(([, u]) => u === '/api/io/profilo')?.[2] ?? null, atteso, `profilo ${JSON.stringify(profilo)}`);
    assert.deepEqual(corpi.find(([, u]) => u === '/api/io/ospite'), ['POST', '/api/io/ospite', { chiave: 'c'.repeat(32) }], 'le partite da ospite passano all’account');
  }
  spegni();
});

// Velocità (Sergio, 19/12/2026: «quando clicco su icona del profilo il sito ci mette circa 3 secondi»): /api/stato e
// /api/io partono all'apertura della pagina (apps/public/presto.js), i progressi appena si sa chi è entrato, e le
// pagine per entrare svegliano il database mentre si scrive.
test('velocità: la prima risposta di /api/io è quella partita all’apertura; entrati, i progressi si chiedono subito', async () => {
  _imposta({ account: 'accesi' }); _impostaConto();
  const chiamate = rete((url) => (url === '/api/io/progressi' ? [200, { livello: 2, descoin: 10 }] : [500, {}]));
  globalThis.__descoPresto = { io: Promise.resolve({ ok: true, status: 200, json: async () => IO() }), quando: Date.now() };
  try {
    assert.match(schermoConto({ view: 'profilo' }).html, /Un momento…/);
    await attendi();
    assert.ok(!chiamate.some(([, u]) => u === '/api/io'), 'nessuna seconda domanda a /api/io');
    assert.equal(globalThis.__descoPresto.io, null, 'la risposta si prende una volta sola');
    assert.ok(chiamate.some(([, u]) => u === '/api/io/progressi'), 'i progressi partono prima che il profilo li chieda');
    assert.match(schermoConto({ view: 'profilo' }).html, /anna@esempio\.it/);
  } finally { delete globalThis.__descoPresto; spegni(); }
});

test('velocità: una risposta partita più di 20 secondi fa non vale (chi è entrato può essere cambiato)', async () => {
  const { prendiPresto, VITA_PRESTO } = await import('../../apps/hub/src/presto.js');
  const risposta = Promise.resolve('x');
  globalThis.__descoPresto = { io: risposta, stato: risposta, quando: 1000 };
  try {
    assert.equal(prendiPresto('io', 1000 + VITA_PRESTO), null);
    assert.equal(globalThis.__descoPresto.io, null);
    assert.equal(prendiPresto('stato', 1000 + VITA_PRESTO - 1), risposta);
    assert.equal(prendiPresto('stato', 1001), null, 'una volta sola');
    assert.equal(prendiPresto('altro', 1001), null);
    delete globalThis.__descoPresto;
    assert.equal(prendiPresto('io'), null, 'senza presto.js si chiede alla rete');
  } finally { delete globalThis.__descoPresto; }
});

test('velocità: /api/stato prende la risposta partita all’apertura, senza chiederla di nuovo', async () => {
  const { statoAccount, chiaveTurnstile } = await import('../../apps/hub/src/premi.js');
  _imposta({ account: undefined });
  const chiamate = rete(() => [500, {}]);
  globalThis.__descoPresto = { stato: Promise.resolve({ ok: true, status: 200, json: async () => ({ account: 'accesi', turnstile: { chiaveSito: '0xPROVA' } }) }), quando: Date.now() };
  try {
    assert.equal(statoAccount(), undefined);
    await attendi();
    assert.equal(statoAccount(), 'accesi');
    assert.equal(chiaveTurnstile(), '0xPROVA');
    assert.deepEqual(chiamate, []);
  } finally { delete globalThis.__descoPresto; spegni(); }
});

test('velocità: Accedi, Registrati e Password dimenticata svegliano il database, al massimo una volta ogni 4 minuti', async () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  const chiamate = rete(() => [204, null]);
  const sveglie = () => chiamate.filter(([m, u]) => m === 'GET' && u === '/api/sveglia').length;
  const spento = globalThis.setTimeout;
  globalThis.setTimeout = (fn) => { fn(); return 0; };   // qui i lavori «dopo» si fanno subito (in questo file sono spenti)
  try {
    schermoConto({ view: 'accedi' });
    assert.equal(sveglie(), 1);
    schermoConto({ view: 'registrati' }); schermoConto({ view: 'password-dimenticata' }); schermoConto({ view: 'accedi' });
    assert.equal(sveglie(), 1, 'una volta basta: il database si ferma dopo 5 minuti senza domande');
    _impostaConto({ io: 'fuori', svegliato: Date.now() - 4 * 60_000 - 1 });
    schermoConto({ view: 'registrati' });
    assert.equal(sveglie(), 2);
    _impostaConto({ io: IO() });
    schermoConto({ view: 'profilo' });
    assert.equal(sveglie(), 2, 'da entrati il database è già sveglio');
  } finally { globalThis.setTimeout = spento; spegni(); }
});

test('termini e Registrati: a Desco possono giocare tutti, per registrarsi servono 14 anni; l’indirizzo del titolare', async () => {
  const { TERMINI, frasiDi } = await import('../../apps/hub/src/termini.js');
  const righe = TERMINI.sezioni.flatMap(frasiDi);
  assert.ok(righe.some((r) => r.endsWith('Il suo indirizzo è piazza della Repubblica, 76125 Trani (BT), Italia.')));
  assert.ok(righe.some((r) => r.startsWith('A Desco possono giocare tutti') && r.includes('almeno 14 anni')));
  assert.ok(!righe.some((r) => /adulto di casa/.test(r)), 'Sergio, 19/12/2026: per giocare non c’è un’età');
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  try {
    assert.match(schermoConto({ view: 'registrati' }).html, /<p class="nota conto-eta">A Desco possono giocare tutti, anche senza account\. Per registrarti devi avere almeno 14 anni\.<\/p>/);
  } finally { spegni(); }
});

test('Profilo: toccando l’animale si apre «Il tuo animale»; «Salva» lo manda all’account e torna al profilo', async () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: IO() });
  const h = schermoConto({ view: 'profilo' }).html;
  assert.match(h, /<div class="conto-chi"><a class="conto-cambia-animale" href="#\/profilo\/animale" data-nav aria-label="Cambia l’animale"><span class="pedina avatar[^"]*conto-pedina"[\s\S]*?<span class="conto-matita" aria-hidden="true"><svg/);
  const r = schermoConto({ view: 'profilo', id: 'animale' });
  assert.equal(r.key, 'fermo:profilo:animale', 'il modulo resta mentre si toccano gli animali');
  assert.match(r.html, /<h1 class="barra-titolo">Il tuo animale<\/h1>/);
  assert.match(r.html, /href="#\/profilo" data-nav aria-label="Indietro"/);
  assert.match(r.html, /data-form="conto-animale"[\s\S]*data-act="animale" data-id="volpe" aria-checked="true"[\s\S]*data-act="colore"[\s\S]*<button class="btn" type="submit">Salva<\/button>/);
  const chiamate = rete((url) => (url === '/api/io/profilo' ? [200, { profilo: { nome: 'Anna', avatar: 'gufo' } }] : [404, {}]));
  const f = { ...modulo('conto-animale'), querySelector: (sel) => (sel === '[data-act="animale"][aria-checked="true"]' ? { dataset: { id: 'gufo' } } : null) };
  const errori = [];
  assert.equal(moduloConto(f, (t) => errori.push(t)), true);
  await attendi();
  assert.deepEqual(chiamate.at(-1), ['PATCH', '/api/io/profilo', { avatar: 'gufo' }], 'solo l’animale: il nome al tavolo resta');
  const dopo = schermoConto({ view: 'profilo' }).html;
  assert.match(dopo, /Animale salvato\./);
  assert.deepEqual(errori, []);
  spegni();
});

test('Google acceso: l’informativa dice che cosa arriva da Google e i termini rimandano alle sue condizioni', () => {
  _imposta({ account: 'accesi', accessi: ['password'] });
  assert.doesNotMatch(JSON.stringify(testoPer('privacy', 'accesi')), /Google, da loro|entri con Google/);
  assert.doesNotMatch(JSON.stringify(testoPer('termini', 'accesi')), /entri con Google/);
  _imposta({ account: 'accesi', accessi: ['password', 'google'] });
  const p = testoPer('privacy', 'accesi').punti.join(' ');
  assert.match(p, /Se entri con Google, da loro riceviamo solo l’email, il nome di battesimo/);
  assert.doesNotMatch(p, /Apple/);
  const sez = testoPer('termini', 'accesi').sezioni.find((x) => x.id === 'account');
  assert.ok(sez.punti.includes('Se entri con Google, valgono anche le loro condizioni.'));
  _imposta({ account: 'accesi', accessi: ['password', 'google', 'apple'] });
  assert.match(testoPer('privacy', 'accesi').punti.join(' '), /Se entri con Google o Apple/);
  _imposta({ account: 'accesi', accessi: ['password', 'google', 'facebook'] });
  assert.match(testoPer('privacy', 'accesi').punti.join(' '), /Se entri con Google o Facebook/);
  _impostaConto({ io: 'fuori' });
  const tre = schermoConto({ view: 'accedi' }).html;
  assert.match(tre, /data-act="conto-google"[\s\S]*data-act="conto-facebook"[\s\S]*Continua con Facebook[\s\S]*data-form="conto-accedi"/, 'Facebook sotto Google, prima del modulo');
  _imposta({ account: 'accesi', accessi: ['password', 'google', 'microsoft'] });
  _impostaConto({ io: 'fuori' });
  assert.match(schermoConto({ view: 'accedi' }).html, /data-act="conto-google"[\s\S]*data-act="conto-microsoft"[\s\S]*Continua con Microsoft[\s\S]*data-form="conto-accedi"/, 'Microsoft sotto Google');
  assert.match(testoPer('privacy', 'accesi').punti.join(' '), /Se entri con Google o Microsoft/);
  _imposta({ account: 'accesi', accessi: ['password', 'google', 'facebook', 'apple'] });
  assert.match(testoPer('privacy', 'accesi').punti.join(' '), /Se entri con Google, Facebook o Apple/);
  spegni();
});

test('ogni pulsante dei fornitori parte davvero: chiede al server l’indirizzo con il suo nome', async () => {
  for (const p of ['google', 'microsoft', 'facebook', 'apple']){
    let corpo = null;
    globalThis.fetch = async (url, o) => { if (String(url).includes('sign-in/social')) corpo = JSON.parse(o?.body || 'null'); return { ok: false, status: 503, headers: new Map(), json: async () => ({}), text: async () => '' }; };
    assert.equal(azioneConto(`conto-${p}`, {}), true, p);
    for (let i = 0; i < 20 && !corpo; i++) await new Promise((r) => setTimeout(r, 5));
    assert.equal(corpo?.provider, p, p);
  }
  spegni();
});
