// G10/G14 · entrare con l'account dal telefono (apps/hub/src/conto.js): con gli account spenti solo «arrivano presto»;
// fuori: email e codice (o password); la prima volta i tre consensi; dentro: nome, Descoin, «Esci».
// G26 (10-account-e-tavoli.md): il foglio «serve un account» e l'azione in sospeso, registrazione e password
// dimenticata, profilo, dispositivi collegati, cancellazione con il rientro, l'invito a fine partita.
import test from 'node:test';
import assert from 'node:assert/strict';
import { schermoConto, _impostaConto, moduloConto } from '../../apps/hub/src/conto.js';
import { _imposta } from '../../apps/hub/src/premi.js';

globalThis.fetch = () => new Promise(() => {});   // niente rete: le risposte non arrivano mai
globalThis.setTimeout = ((orig) => (fn, ms) => orig(() => {}, 0))(globalThis.setTimeout);

test('account spenti: la pagina dice che arrivano, niente moduli', () => {
  _imposta({ account: 'spenti' }); _impostaConto();
  const h = schermoConto().html;
  assert.match(h, /arrivano presto/);
  assert.doesNotMatch(h, /<form/);
});

test('fuori: email e codice; poi il codice; con la password; consensi la prima volta; dentro', () => {
  _imposta({ account: 'accesi' });
  _impostaConto({ io: 'fuori' });
  let r = schermoConto();
  assert.match(r.html, /data-form="conto-email"/);
  assert.match(r.html, /Mandami il codice/);
  assert.doesNotMatch(r.html, /conto-umano/, 'senza Turnstile in sviluppo');
  assert.equal(r.key, 'fermo:account:email');
  _impostaConto({ io: 'fuori', fase: 'codice', email: 'anna@esempio.it' });
  r = schermoConto();
  assert.match(r.html, /Codice mandato a anna@esempio\.it/);
  assert.match(r.html, /autocomplete="one-time-code"/);
  _impostaConto({ io: 'fuori', fase: 'password' });
  assert.match(schermoConto().html, /type="password"/);
  _impostaConto({ io: { utente: { id: 'u1' }, profilo: null, consensiMancanti: ['privacy'] } });
  r = schermoConto();
  assert.match(r.html, /data-form="conto-consensi"/);
  assert.equal((r.html.match(/type="checkbox"/g) || []).length, 3);
  _imposta({ account: 'accesi', progressi: { descoin: 500, livello: { livello: 1 }, sfida: { gioco: 'scopa', fatta: false } } });
  _impostaConto({ io: { utente: { id: 'u1' }, profilo: { nome: 'Anna <b>' }, consensiMancanti: [] } });
  r = schermoConto();
  assert.match(r.html, /Sei entrato come <b>Anna &lt;b&gt;<\/b>/);
  assert.match(r.html, /<b>500<\/b> Descoin/);
  assert.match(r.html, /data-act="sfida-gioca" data-gioco="scopa"/);
  assert.match(r.html, /data-act="conto-esci"/);
  assert.doesNotMatch(r.html, /href="#\/account"/, 'sulla pagina dell\'account niente link a sé stessa');
});

test('moduli: un\'email sbagliata e un codice corto si fermano prima della rete', () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  const errori = [];
  const modulo = (tipo, campi) => ({ dataset: { form: tipo }, elements: campi, querySelector: () => null });
  assert.ok(moduloConto(modulo('conto-email', { email: { value: 'non-una-email' } }), (t) => errori.push(t)));
  assert.ok(moduloConto(modulo('conto-codice', { otp: { value: '123' } }), (t) => errori.push(t)));
  assert.ok(moduloConto(modulo('conto-consensi', { privacy: { checked: true }, termini: { checked: false }, eta: { checked: true } }), (t) => errori.push(t)));
  assert.deepEqual(errori, ['Scrivi un’email, come nome@esempio.it.', 'Il codice ha 6 cifre.', 'Servono tutte e tre le spunte.']);
  assert.equal(moduloConto(modulo('lega-nuova', {}), () => {}), false);
});

// PRD-5 · l'informativa e i termini dicono lo stato di oggi (ospiti, account spenti) e solo cose che il codice fa
test('informativa e termini da ospite: niente account, niente bozza, i numeri sono quelli del codice', async () => {
  const { TESTI, testoPer } = await import('../../apps/hub/src/conto.js');
  const { TABLE_LIMITS } = await import('../../services/table/src/table.js');
  const { LEGA_LIMITI } = await import('../../packages/leghe/src/privata.js');
  _imposta({ account: 'spenti' }); _impostaConto();
  for (const id of ['privacy', 'termini']){
    const r = schermoConto({ view: 'testi', id });
    assert.equal(r.key, `menu:testi:${id}`);
    assert.doesNotMatch(r.html, /Bozza|conto-bozza/, id);
    assert.doesNotMatch(r.html, /password|Descoin|email|12 mesi|in Europa|Non conserviamo il tuo indirizzo IP|solo sul tuo telefono/i, id);
    // parole che Desco non usa e promesse che non fa (CLAUDE.md, G19)
    assert.doesNotMatch(r.html, /soldi|scommess|vincit|per sempre|senza pubblicità|niente acquisti|\bmai\b|—|–/i, id);
    assert.match(r.html, /href="#\/come"/, 'si torna a «Come funziona»');
    for (const p of TESTI[id].punti) assert.ok(r.html.includes(p.replace(/&/g, '&amp;')), p);
  }
  const ore = TABLE_LIMITS.idleTtlMs / 3600000, GIORNO = 86400000;
  const informativa = TESTI.privacy.punti.join(' ');
  assert.ok(informativa.includes(`da ${ore} ore nessuno fa niente`), 'le ore del tavolo fermo');
  assert.ok(informativa.includes(`${LEGA_LIMITI.datiDopoFine / GIORNO} giorni dopo la fine`), 'i giorni dopo la fine della lega');
  assert.ok(informativa.includes(`dopo ${LEGA_LIMITI.datiFermi / GIORNO} giorni senza partite`), 'i giorni della lega ferma');
  assert.equal(testoPer('boh', 'spenti').titolo, 'Informativa', 'un indirizzo sbagliato mostra l’informativa');
  assert.equal(testoPer('constructor', 'spenti').titolo, 'Informativa');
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
    assert.equal(schermoConto({ view: 'testi', id: 'termini' }).html.includes('iubenda'), false, 'i termini non rimandano all’informativa');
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

test('informativa e termini con gli account accesi: avviso di bozza e righe dell’account in più', async () => {
  const { TESTI, TESTI_ACCOUNT } = await import('../../apps/hub/src/conto.js');
  _imposta({ account: 'accesi' }); _impostaConto();
  for (const id of ['privacy', 'termini']){
    const h = schermoConto({ view: 'testi', id }).html;
    assert.match(h, /class="nota conto-bozza">Bozza: da rivedere con un legale/, id);
    assert.match(h, /href="#\/account"/);
    for (const p of [...TESTI[id].punti, ...TESTI_ACCOUNT[id]]) assert.ok(h.includes(p), p);
    assert.doesNotMatch(h, /in Europa|Non conserviamo il tuo indirizzo IP|solo sul tuo telefono/, id);
  }
  _imposta({ account: 'spenti' });
});

// ---------- G26 (docs/piattaforma/10-account-e-tavoli.md) ----------
/** Un localStorage finto, per l'azione in sospeso. */
function deposito(){ const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; }

test('G26: il foglio «serve un account» con l\'azione in sospeso, Google e Apple solo se accesi, la strada contro il computer', async () => {
  const { chiediAccount, azioneInSospeso, dimenticaAzione } = await import('../../apps/hub/src/conto.js');
  globalThis.localStorage = deposito();
  chiediAccount({ tipo: 'apri', extra: { game: 'briscola', contro: 'amici' } });
  assert.deepEqual({ ...azioneInSospeso(), quando: 0 }, { tipo: 'apri', extra: { game: 'briscola', contro: 'amici' }, quando: 0 });
  _imposta({ account: 'accesi', tavoli: 'account', accessi: ['codice', 'password', 'google'] }); _impostaConto({ io: 'fuori' });
  const r = schermoConto({ view: 'account', id: 'tavolo' });
  assert.equal(r.key, 'fermo:account:email:tavolo');
  assert.match(r.html, /<b>Per aprire un tavolo con gli amici serve un account\.<\/b> Per sederti al tavolo di un altro non serve\./);
  assert.match(r.html, /href="#\/gioco\/briscola\/computer"[^>]*>[\s\S]*Gioca contro il computer/);
  assert.match(r.html, /data-act="conto-google"[\s\S]*Entra con Google/);
  assert.doesNotMatch(r.html, /conto-apple/, 'Apple spento: niente pulsante');
  assert.match(r.html, /Ho già una password/);
  assert.match(r.html, /href="#\/gioca"/, 'indietro si torna ai giochi');
  // fuori dal foglio (#/account) la frase non c'è
  assert.doesNotMatch(schermoConto({ view: 'account' }).html, /conto-perche/);
  // vecchia di più di 30 minuti: non vale più
  assert.equal(azioneInSospeso(Date.now() + 31 * 60_000), null);
  chiediAccount({ tipo: 'apri', extra: {} }); dimenticaAzione();
  assert.equal(azioneInSospeso(), null);
  _imposta({ account: 'spenti' });
});

test('G26: entrati con il codice, l\'azione in sospeso si fa da sola (una volta); senza consensi prima i consensi', async () => {
  const { chiediAccount, impostaDopoAccesso, azioneInSospeso } = await import('../../apps/hub/src/conto.js');
  globalThis.localStorage = deposito();
  const fatte = [];
  impostaDopoAccesso((a) => fatte.push(a));
  let io = { utente: { id: 'u9' }, profilo: { nome: 'Anna', avatar: 'volpe' }, consensiMancanti: ['privacy'] };
  const prima = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => (url === '/api/io' ? io : {}) });
  try {
    _imposta({ account: 'accesi', tavoli: 'account' }); _impostaConto({ io: 'fuori', fase: 'codice', email: 'anna@esempio.it' });
    chiediAccount({ tipo: 'apri', extra: { game: 'scopa', contro: 'amici' } });
    const modulo = { dataset: { form: 'conto-codice' }, elements: { otp: { value: '123456' } }, querySelector: () => null };
    assert.ok(moduloConto(modulo, () => {}));
    for (let i = 0; i < 10; i++) await new Promise((ok) => setImmediate(ok));
    assert.deepEqual(fatte, [], 'mancano i consensi: niente tavolo');
    assert.ok(azioneInSospeso(), 'l\'azione aspetta');
    assert.match(schermoConto({ view: 'account' }).html, /data-form="conto-consensi"/);
    io = { ...io, consensiMancanti: [] };
    const consensi = { dataset: { form: 'conto-consensi' }, elements: { privacy: { checked: true }, termini: { checked: true }, eta: { checked: true } }, querySelector: () => null };
    assert.ok(moduloConto(consensi, () => {}));
    for (let i = 0; i < 10; i++) await new Promise((ok) => setImmediate(ok));
    assert.deepEqual(fatte.map((a) => a.extra), [{ game: 'scopa', contro: 'amici' }]);
    assert.equal(azioneInSospeso(), null, 'fatta una volta');
  } finally { globalThis.fetch = prima; _imposta({ account: 'spenti' }); }
});

test('G26: registrazione con la password, password dimenticata, errori prima della rete', () => {
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori', fase: 'registra' });
  let h = schermoConto({ view: 'account' }).html;
  assert.match(h, /<h1 class="barra-titolo">Nuovo account<\/h1>/);
  for (const re of [/name="username"/, /type="email"/, /autocomplete="new-password" minlength="15"/, /Almeno 15 caratteri: vanno bene tre o quattro parole\./, /Ho almeno 14 anni/, /Crea l’account/]) assert.match(h, re);
  assert.equal((h.match(/type="checkbox"/g) || []).length, 3);
  _impostaConto({ io: 'fuori', fase: 'password' });
  h = schermoConto({ view: 'account' }).html;
  assert.match(h, /data-act="conto-dimenticata">Password dimenticata/);
  assert.match(h, /data-act="conto-registra">Crea un account/);
  _impostaConto({ io: 'fuori', fase: 'nuova', email: 'anna@esempio.it' });
  h = schermoConto({ view: 'account' }).html;
  assert.match(h, /<h1 class="barra-titolo">Nuova password<\/h1>/);
  assert.match(h, /Codice mandato a anna@esempio\.it[\s\S]*Password nuova/);
  const errori = [];
  const modulo = (tipo, campi) => ({ dataset: { form: tipo }, elements: campi, querySelector: () => null });
  const campi = (x = {}) => ({ username: { value: 'anna' }, email: { value: 'anna@esempio.it' }, password: { value: 'tre parole lunghe davvero' }, privacy: { checked: true }, termini: { checked: true }, eta: { checked: true }, ...x });
  moduloConto(modulo('conto-registra', campi({ username: { value: 'a!' } })), (t) => errori.push(t));
  moduloConto(modulo('conto-registra', campi({ password: { value: 'corta' } })), (t) => errori.push(t));
  moduloConto(modulo('conto-registra', campi({ eta: { checked: false } })), (t) => errori.push(t));
  moduloConto(modulo('conto-nuova', { otp: { value: '12' }, password: { value: '' } }), (t) => errori.push(t));
  moduloConto(modulo('conto-cancella', { conferma: { value: 'cancella' } }), (t) => errori.push(t));
  assert.deepEqual(errori, ['Il nome utente ha da 3 a 20 caratteri: lettere, numeri, punto o trattino basso.', 'La password ha almeno 15 caratteri.',
    'Servono tutte e tre le spunte.', 'Il codice ha 6 cifre.', 'Scrivi CANCELLA, tutto maiuscolo.']);
});

test('G26: dentro, il profilo, i dispositivi collegati, la cancellazione che chiede di rientrare', async () => {
  const { nomeDispositivo, PASSWORD_MIN } = await import('../../apps/hub/src/conto.js');
  assert.equal(PASSWORD_MIN, 15);
  const io = { utente: { id: 'u1', nomeUtente: 'anna' }, profilo: { nome: 'Anna', avatar: 'volpe' }, consensiMancanti: [], accessi: ['google'] };
  _imposta({ account: 'accesi' }); _impostaConto({ io });
  let h = schermoConto({ view: 'account' }).html;
  assert.match(h, /href="#\/account\/profilo"[^>]*>Cambia/);
  assert.match(h, /href="#\/account\/dispositivi"[\s\S]*Dispositivi collegati/);
  assert.doesNotMatch(h, /Cambia la password/, 'senza password (solo Google) niente cambio');
  assert.match(h, /data-act="conto-dati"[\s\S]*Scarica i tuoi dati/);
  assert.match(h, /href="#\/account\/cancella"[\s\S]*Cancella l’account/);
  assert.match(h, /data-act="conto-esci">Esci<[\s\S]*data-act="conto-esci-tutti">Esci da tutti i dispositivi/);
  _impostaConto({ io: { ...io, accessi: ['password'] } });
  assert.match(schermoConto({ view: 'account' }).html, /href="#\/account\/password"[\s\S]*Cambia la password/);
  // profilo: nome e animale (la griglia degli animali di giocatore.js)
  h = schermoConto({ view: 'account', id: 'profilo' }).html;
  assert.match(h, /<h1 class="barra-titolo">Nome e animale<\/h1>/);
  assert.match(h, /name="nome"[^>]*maxlength="16"[^>]*value="Anna"/);
  assert.match(h, /data-act="animale" data-id="volpe" aria-checked="true"/);
  // dispositivi: questo per primo, gli altri con «Scollega»
  _impostaConto({ io, mia: 's2', sessioni: [
    { id: 's1', token: 't1', createdAt: '2026-12-12T20:31:00.000Z', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15' },
    { id: 's2', token: 't2', createdAt: '2026-12-18T09:00:00.000Z', userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' }] });
  const d = schermoConto({ view: 'account', id: 'dispositivi' });
  assert.equal(d.key, 'menu:account:dispositivi');
  assert.match(d.html, /<b>Chrome su Android<\/b><small>Questo dispositivo<\/small>[\s\S]*<b>Safari su Mac<\/b><small>Entrato 12 dic, 21:31<\/small>/);
  assert.equal((d.html.match(/data-act="conto-scollega"/g) || []).length, 1);
  assert.match(d.html, /data-token="t1" aria-label="Scollega Safari su Mac">Scollega/);
  assert.equal(nomeDispositivo('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'), 'Safari su iPhone');
  assert.equal(nomeDispositivo(''), 'Dispositivo');
  // cancellazione: domanda, conseguenze, CANCELLA, «Annulla»; dopo 403 riverifica, «Entra di nuovo»
  _impostaConto({ io });
  h = schermoConto({ view: 'account', id: 'cancella' }).html;
  assert.match(h, /<h1 class="barra-titolo">Cancelli l’account\?<\/h1>/);
  assert.match(h, /I risultati delle partite restano, ma senza il tuo nome\./);
  assert.match(h, /Per confermare scrivi CANCELLA[\s\S]*class="btn pericolo" type="submit">Cancella<[\s\S]*>Annulla</);
  assert.doesNotMatch(h, /conto-rientra/);
  _impostaConto({ io, rientra: true });
  assert.match(schermoConto({ view: 'account', id: 'cancella' }).html, /Per sicurezza entra di nuovo, poi riprova\.[\s\S]*data-act="conto-rientra">Entra di nuovo/);
  _imposta({ account: 'spenti' });
});

test('G26: a fine partita, da ospite e con gli account accesi, l\'invito a tenere i risultati (mai altrimenti)', async () => {
  const { invitoAccountHTML } = await import('../../apps/hub/src/conto.js');
  const st = (phase = 'fine', seat = 0) => ({ table: { phase, code: 'ABCDE', played: 1 }, me: { seat } });
  _imposta({ account: 'accesi' }); _impostaConto({ io: 'fuori' });
  assert.match(invitoAccountHTML(st()), /href="#\/account"[\s\S]*Tieni i tuoi risultati: entra con un account/);
  assert.equal(invitoAccountHTML(st('partita')), '');
  assert.equal(invitoAccountHTML(st('fine', null)), '', 'chi guarda senza posto no');
  _impostaConto({ io: { utente: { id: 'u1' }, consensiMancanti: [] } });
  assert.equal(invitoAccountHTML(st()), '', 'già entrato');
  _imposta({ account: 'spenti' }); _impostaConto({ io: 'fuori' });
  assert.equal(invitoAccountHTML(st()), '', 'account spenti: come oggi');
});

test('G26: il ritorno da Google o Apple con un errore dice che cosa fare', async () => {
  const { testoErroreOAuth } = await import('../../apps/hub/src/conto.js');
  assert.match(testoErroreOAuth('account_not_linked'), /collega Google/);
  assert.match(testoErroreOAuth('collega_dal_profilo'), /collega Apple/);
  assert.equal(testoErroreOAuth('state_mismatch'), 'Non è andata: riprova.');
});

test('G26: un account nuovo ha il nome di base «Giocatore»: il telefono senza nome non lo prende e il tavolo chiede il nome', async () => {
  const { savedName } = await import('../../apps/hub/src/net.js');
  const prima = globalThis.fetch;
  let io = null;
  globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => (url === '/api/io' ? io : url === '/api/io/ospite' ? { partite: 0 } : {}) });
  try {
    _imposta({ account: 'accesi', tavoli: 'account' });
    // la prova nel browser con il server vero (tools/e2e/hub-account-vero.mjs) ha trovato Anna seduta come «Giocatore»
    for (const [nome, atteso] of [['Giocatore', ''], ['Anna', 'Anna']]){
      globalThis.localStorage = deposito();   // un telefono senza nome
      io = { utente: { id: `u-${nome}` }, profilo: { nome, avatar: 'volpe' }, consensiMancanti: [] };
      _impostaConto({ io: 'fuori', fase: 'codice', email: 'anna@esempio.it' });
      const modulo = { dataset: { form: 'conto-codice' }, elements: { otp: { value: '123456' } }, querySelector: () => null };
      assert.ok(moduloConto(modulo, () => {}));
      for (let i = 0; i < 10; i++) await new Promise((ok) => setImmediate(ok));
      assert.equal(savedName(), atteso, `profilo «${nome}»`);
    }
  } finally { globalThis.fetch = prima; _imposta({ account: 'spenti' }); }
});

test('G26: l\'ospite che entra porta sull\'account il nome e l\'animale del telefono (il database dà «pedina-rossa», che non è un animale)', async () => {
  const prima = globalThis.fetch;
  const corpi = [];
  let io = null;
  globalThis.fetch = async (url, init = {}) => {
    if (init.method && url !== '/api/io') corpi.push([init.method, url, JSON.parse(init.body || 'null')]);
    return { ok: true, status: 200, json: async () => (url === '/api/io' ? io : url === '/api/io/ospite' ? { partite: 1 } : {}) };
  };
  try {
    _imposta({ account: 'accesi', tavoli: 'account' });
    // la prova nel browser con il server vero ha trovato l'account di Carla con «pedina-rossa» invece del suo gufo
    for (const [profilo, atteso] of [[{ nome: 'Giocatore', avatar: 'pedina-rossa' }, { nome: 'Carla', avatar: 'gufo' }], [{ nome: 'Carla', avatar: 'volpe' }, null]]){
      globalThis.localStorage = deposito();
      localStorage.setItem('desco.nome', 'Carla'); localStorage.setItem('desco.animale', 'gufo'); localStorage.setItem('desco.chiave', 'c'.repeat(32));
      corpi.length = 0;
      io = { utente: { id: `u-${profilo.avatar}` }, profilo, consensiMancanti: [] };
      _impostaConto({ io: 'fuori', fase: 'codice', email: 'carla@esempio.it' });
      assert.ok(moduloConto({ dataset: { form: 'conto-codice' }, elements: { otp: { value: '123456' } }, querySelector: () => null }, () => {}));
      for (let i = 0; i < 10; i++) await new Promise((ok) => setImmediate(ok));
      assert.deepEqual(corpi.find(([, u]) => u === '/api/io/profilo')?.[2] ?? null, atteso, `profilo ${JSON.stringify(profilo)}`);
      assert.deepEqual(corpi.find(([, u]) => u === '/api/io/ospite'), ['POST', '/api/io/ospite', { chiave: 'c'.repeat(32) }], 'le partite da ospite passano all\'account');
    }
  } finally { globalThis.fetch = prima; _imposta({ account: 'spenti' }); }
});
