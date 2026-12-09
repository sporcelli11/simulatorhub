// G10/G14 · entrare con l'account dal telefono (apps/hub/src/conto.js): con gli account spenti solo «arrivano presto»;
// fuori: email e codice (o password); la prima volta i tre consensi; dentro: nome, Descoin, «Esci».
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
