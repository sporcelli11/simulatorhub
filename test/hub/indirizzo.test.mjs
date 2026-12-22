// L'indirizzo del sito da dare agli altri (apps/hub/src/indirizzo.js; richiesta di Sergio del 18/12/2026: il QR della
// TV portava ancora al vecchio indirizzo workers.dev). Sul vecchio indirizzo della produzione QR, link e frasi «apri …»
// dicono desco.games; staging, anteprime e computer di sviluppo restano sul loro indirizzo. I WebSocket restano
// sull'origine della pagina. Gli host workers.dev delle prove sono finti: il nome vero del conto non serve.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const loc = { host: 'desco.example', origin: 'https://desco.example', pathname: '/', hash: '', search: '' };
globalThis.location = loc;
globalThis.document ??= { documentElement: { dataset: {}, requestFullscreen(){} } };
const vai = (origine, pathname = '/') => { const u = new URL(origine); Object.assign(loc, { host: u.host, origin: u.origin, pathname }); };

const { SITO_PUBBLICO, vecchioIndirizzo, origineSito, hostSito, indirizzoSito } = await import('../../apps/hub/src/indirizzo.js');
const { tvUrl, joinUrl } = await import('../../apps/hub/src/cast.js');
const { collegaUrl } = await import('../../apps/hub/src/abbina.js');
const { invitaHTML, collegaTvHTML, testoInvito } = await import('../../apps/hub/src/menu-tavolo.js');
const { tvSalottoHTML } = await import('../../apps/hub/src/tv-salotto.js');

const VECCHIO = 'https://simulatorhub.esempio.workers.dev';
const voce = (html) => [...html.matchAll(/<span class="solo-voce">([^<]*)<\/span>/g)].map((m) => m[1]).join(' | ');

test('indirizzo: sul vecchio indirizzo della produzione si dà desco.games; altrove l’origine della pagina', () => {
  assert.equal(SITO_PUBBLICO, 'https://desco.games');
  const casi = [
    [VECCHIO, 'https://desco.games', 'desco.games'],
    ['https://SIMULATORHUB.Esempio.workers.dev', 'https://desco.games', 'desco.games'],
    ['https://desco.games', 'https://desco.games', 'desco.games'],
    ['https://simulatorhub-staging.esempio.workers.dev', 'https://simulatorhub-staging.esempio.workers.dev', 'simulatorhub-staging.esempio.workers.dev'],
    ['https://a1b2c3d4-simulatorhub.esempio.workers.dev', 'https://a1b2c3d4-simulatorhub.esempio.workers.dev', 'a1b2c3d4-simulatorhub.esempio.workers.dev'],
    ['http://127.0.0.1:8787', 'http://127.0.0.1:8787', '127.0.0.1:8787'],
    ['http://localhost:5173', 'http://localhost:5173', 'localhost:5173'],
    ['https://altro.workers.dev', 'https://altro.workers.dev', 'altro.workers.dev'],
  ];
  for (const [o, origine, host] of casi){
    const l = { host: new URL(o).host, origin: new URL(o).origin, pathname: '/' };
    assert.equal(origineSito(l), origine, o);
    assert.equal(hostSito(l), host, o);
  }
  assert.equal(vecchioIndirizzo('simulatorhub.esempio.workers.dev'), true);
  assert.equal(vecchioIndirizzo('simulatorhub.workers.dev'), false);
  assert.equal(vecchioIndirizzo(undefined), false);
  assert.equal(indirizzoSito('#/t/ABCDE', { host: new URL(VECCHIO).host, origin: VECCHIO, pathname: '/hub/' }), 'https://desco.games/hub/#/t/ABCDE');
});

test('QR e link del tavolo, della TV e dell’invito: desco.games dal vecchio indirizzo, il server locale in sviluppo', () => {
  vai(VECCHIO);
  assert.equal(joinUrl('ABCDE'), 'https://desco.games/#/t/ABCDE');
  assert.equal(tvUrl('ABCDE'), 'https://desco.games/#/tv/ABCDE');
  assert.equal(collegaUrl('QWER'), 'https://desco.games/#/collega/QWER');
  assert.match(testoInvito('ABCDE', joinUrl('ABCDE'), 'Scopa', 'Anna'), /https:\/\/desco\.games\/#\/t\/ABCDE/);
  const invita = invitaHTML('ABCDE');
  assert.match(invita, /<span aria-hidden="true">desco\.games<\/span>/);
  assert.match(voce(invita), /Apri desco\.games per entrare\./);
  assert.match(collegaTvHTML('ABCDE'), /Sulla TV apri <b>desco\.games\/tv<\/b>/);
  const tv = tvSalottoHTML({ code: 'ABCDE' }, { table: { code: 'ABCDE', phase: 'salotto', game: 'briscola', members: [{ id: 'a', name: 'Anna', capo: true, on: true, seat: null, bot: null }] }, me: null });
  assert.match(tv, /oppure apri <b>desco\.games<\/b> e scrivi il codice/);
  assert.match(voce(tv), /oppure apri desco\.games e scrivi il codice\./);
  assert.ok(!/workers\.dev/.test(invita + tv + collegaTvHTML('ABCDE')), 'il vecchio indirizzo non si legge da nessuna parte');
  // in sviluppo il QR della TV porta ancora al server locale; lo staging resta sullo staging
  vai('http://127.0.0.1:8787');
  assert.equal(joinUrl('ABCDE'), 'http://127.0.0.1:8787/#/t/ABCDE');
  assert.match(invitaHTML('ABCDE'), /<span aria-hidden="true">127\.0\.0\.1:8787<\/span>/);
  vai('https://simulatorhub-staging.esempio.workers.dev');
  assert.equal(collegaUrl('QWER'), 'https://simulatorhub-staging.esempio.workers.dev/#/collega/QWER');
  vai('https://desco.example');
});

test('nelle pagine nessun indirizzo da dare agli altri si costruisce con location: solo indirizzo.js; i WebSocket restano sull’origine', () => {
  const dir = new URL('../../apps/hub/src/', import.meta.url);
  const trovati = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js') && x !== 'indirizzo.js')){
    const righe = readFileSync(new URL(f, dir), 'utf8').split('\n');
    righe.forEach((r, i) => {
      const codice = r.replace(/\/\/.*$/, '');
      if (!/location\.(?:host|hostname|origin)\b/.test(codice)) return;
      // i WebSocket del tavolo e dell'abbinamento: il Worker accetta solo l'origine della pagina
      if (/location\.origin\.replace\(\/\^http\/, 'ws'\)/.test(codice)) return;
      trovati.push(`${f}:${i + 1}: ${r.trim()}`);
    });
  }
  assert.deepEqual(trovati, []);
});
