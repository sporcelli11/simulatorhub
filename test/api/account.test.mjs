// Prove pure (senza database) dei mattoni degli account: impronte scrypt, password compromesse con la k-anonimità,
// Turnstile lato server, email (registro e Cloudflare), elenco delle rotte di Better Auth esposte, nomi ripuliti.
// Le prove con Postgres sono in test/db/auth*.db-test.mjs (npm run test:db).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { improntaPassword, verificaPassword, volteCompromessa, PROFILO_SCRYPT, profiloVecchio } from '../../services/api/src/password.js';
import { verificaTurnstile, SITEVERIFY } from '../../services/api/src/turnstile.js';
import { creaPostino, emailCodice, emailCambiata, mascheraEmail, postaInviata } from '../../services/api/src/email.js';
import { ROTTE } from '../../services/api/src/index.js';
import { ROTTE_AUTH } from '../../services/api/src/rotte-auth.js';
import { primoNome, nomeAlTavolo, emailNascostaApple, SCHEMA_AUTH } from '../../services/api/src/auth.js';
import { creaRegistro } from '../../services/api/src/registro.js';
import { leggiConfig, TURNSTILE_PROVA } from '../../services/api/src/config.js';

test('scrypt: formato con i parametri, sale diverso ogni volta, verifica a tempo costante, impronte manomesse rifiutate', async () => {
  const a = await improntaPassword('una frase lunga e mia'), b = await improntaPassword('una frase lunga e mia');
  assert.match(a, /^scrypt\$16384\$8\$5\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{43}$/);
  assert.notEqual(a, b);
  assert.equal(await verificaPassword(a, 'una frase lunga e mia'), true);
  assert.equal(await verificaPassword(a, 'una frase lunga e tua'), false);
  // NFKC: la stessa password scritta con caratteri composti o no
  const c = await improntaPassword('caffè forte e lungo');
  assert.equal(await verificaPassword(c, 'caffè forte e lungo'), true);
  for (const m of ['', 'bcrypt$x', a.replace('$16384$', '$1048576$'), a.replace('$8$5$', '$8$99$'), 'scrypt$16384$8$5$$']) assert.equal(await verificaPassword(m, 'x'), false, m);
  assert.equal(profiloVecchio(a), false);
  assert.equal(profiloVecchio('scrypt$8192$8$10$x$y'), true);
  assert.deepEqual({ ...PROFILO_SCRYPT }, { N: 16384, r: 8, p: 5, lunghezza: 32, sale: 16 });
  assert.equal(128 * PROFILO_SCRYPT.N * PROFILO_SCRYPT.r, 16 * 1024 * 1024, '16 MiB per impronta');
});

test('Pwned Passwords: esce solo l\'inizio dello SHA-1 (5 cifre), con il riempimento; le righe a 0 non contano', async () => {
  const chieste = [];
  const sha = createHash('sha1').update('password123').digest('hex').toUpperCase();
  const finto = async (url, init) => {
    chieste.push({ url, intestazioni: init.headers });
    return new Response(`${sha.slice(5)}:2512\r\n${'A'.repeat(35)}:0`, { status: 200 });
  };
  assert.equal(await volteCompromessa('password123', { fetch: finto }), 2512);
  assert.equal(chieste[0].url, `https://api.pwnedpasswords.com/range/${sha.slice(0, 5)}`);
  assert.equal(chieste[0].intestazioni['add-padding'], 'true');
  assert.ok(!JSON.stringify(chieste).includes('password123') && !JSON.stringify(chieste).includes(sha.slice(5)));
  assert.equal(await volteCompromessa('una frase mai vista prima', { fetch: async () => new Response(`${'A'.repeat(35)}:0`) }), 0);
  await assert.rejects(volteCompromessa('x', { fetch: async () => new Response('', { status: 503 }) }));
});

test('Turnstile: chiavi di prova in sviluppo, nome host controllato con le chiavi vere, la rete che cade è un «no»', async () => {
  const base = { APP_ENV: 'sviluppo', ACCOUNTS: 'accesi', AUTH_URL: 'http://localhost:8787', AUTH_SECRET: 'Xq3v8Rk1Lm7Tz2Wb5Nc9Hd4Jf6Gs0Ya1Pe', CANCELLAZIONI_CHIAVE: 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz', DATABASE_URL: 'postgres://a@b/c', EMAIL_PROVIDER: 'registro' };
  const spento = leggiConfig(base, { runtime: 'node' });
  assert.deepEqual(await verificaTurnstile(spento, undefined), { ok: true });
  const prova = leggiConfig({ ...base, TURNSTILE: 'acceso', TURNSTILE_SITE_KEY: TURNSTILE_PROVA.sito, TURNSTILE_SECRET_KEY: TURNSTILE_PROVA.segreto }, { runtime: 'node' });
  const corpi = [];
  const risponde = (j) => async (url, init) => { assert.equal(url, SITEVERIFY); corpi.push(JSON.parse(init.body)); return Response.json(j); };
  assert.equal((await verificaTurnstile(prova, 'XXXX.DUMMY.TOKEN.XXXX', { fetch: risponde({ success: true, hostname: 'example.com' }) })).ok, true);
  assert.equal(corpi[0].secret, TURNSTILE_PROVA.segreto);
  assert.equal(corpi[0].remoteip, undefined, 'l\'IP non si manda');
  assert.equal((await verificaTurnstile(prova, '', { fetch: risponde({ success: true }) })).ok, false);
  assert.equal((await verificaTurnstile(prova, 'x', { fetch: risponde({ success: false, 'error-codes': ['timeout-or-duplicate'] }) })).motivo, 'timeout-or-duplicate');
  assert.equal((await verificaTurnstile(prova, 'x', { fetch: async () => { throw new TypeError('rete'); } })).ok, false);
  const vera = { ...prova, turnstile: { attivo: true, sito: '0x4', segreto: '0x4s', prova: false }, auth: { url: 'https://desco.example' } };
  assert.equal((await verificaTurnstile(vera, 'x', { fetch: risponde({ success: true, hostname: 'altro.example' }) })).motivo, 'altro-sito');
  assert.equal((await verificaTurnstile(vera, 'x', { fetch: risponde({ success: true, hostname: 'desco.example' }) })).ok, true);
});

test('email: il codice non sta nell\'oggetto; registro in memoria; Cloudflare Email Service con il binding', async () => {
  const e = emailCodice('sign-in', '482913');
  assert.ok(!e.oggetto.includes('482913'));
  assert.ok(e.testo.includes('482913') && e.html.includes('482913'));
  assert.ok(!/<a |<img |https?:/.test(e.html), 'niente collegamenti né immagini');
  // conferma dell'email: non darlo a nessuno, e senza codice l'account si cancella da solo
  const conferma = emailCodice('email-verification', '482913');
  assert.match(conferma.testo, /Non dare questo codice a nessuno\. Se non hai chiesto tu un account, ignora questa email: senza codice l'account si cancella da solo dopo un giorno\./);
  assert.ok(conferma.html.includes('Non dare questo codice a nessuno.'));
  for (const tipo of ['sign-in', 'forget-password', 'change-email']) assert.match(emailCodice(tipo, '1').testo, /Non dare questo codice a nessuno\. Se non l'hai chiesto tu/);
  assert.match(emailCodice('change-email', '1').testo, /usare questo indirizzo nel tuo account Desco:\n\n1\n/);
  // avviso al vecchio indirizzo dopo il cambio: il nuovo solo a metà, nessun codice, nessun collegamento
  assert.equal(mascheraEmail('bruno.rossi@esempio.it'), 'b•••@esempio.it');
  const avviso = emailCambiata('bruno.rossi@esempio.it');
  assert.match(avviso.testo, /adesso è b•••@esempio\.it\./);
  assert.match(avviso.testo, /Se non sei stato tu/);
  assert.ok(!/bruno\.rossi|https?:|\b\d{6}\b/.test(avviso.testo + avviso.html), 'niente indirizzo intero, collegamenti o codici');
  const righe = [];
  const log = creaRegistro({ scrivi: (r) => righe.push(JSON.parse(r)) });
  const registro = creaPostino({ config: { ambiente: 'prova', email: { fornitore: 'registro' } }, env: {}, log });
  await registro.invia({ a: 'anna@esempio.it', tipo: 'sign-in', ...e });
  assert.equal(postaInviata.at(-1).a, 'anna@esempio.it');
  assert.ok(!JSON.stringify(righe).includes('482913'), 'in prova il testo non va nel registro');
  const inviate = [];
  const cf = creaPostino({ config: { ambiente: 'produzione', email: { fornitore: 'cloudflare', mittente: { nome: 'Desco', email: 'noreply@desco.example' } } },
    env: { EMAIL: { send: async (m) => { inviate.push(m); return { messageId: 'm1' }; } } }, log });
  await cf.invia({ a: 'anna@esempio.it', tipo: 'sign-in', ...e });
  assert.deepEqual(inviate[0].from, { email: 'noreply@desco.example', name: 'Desco' });
  assert.equal(inviate[0].to, 'anna@esempio.it');
  const rotto = creaPostino({ config: { ambiente: 'produzione', email: { fornitore: 'cloudflare', mittente: { nome: 'T', email: 'n@t.example' } } },
    env: { EMAIL: { send: async () => { throw Object.assign(new Error('no'), { code: 'E_SENDER_NOT_VERIFIED' }); } } }, log });
  await assert.rejects(rotto.invia({ a: 'anna@esempio.it', tipo: 'sign-in', ...e }));
  assert.equal(righe.at(-1).codice, 'E_SENDER_NOT_VERIFIED');
  assert.ok(!JSON.stringify(righe).includes('anna@esempio.it'));
});

test('rotte di Better Auth: solo un elenco chiuso; quelle che toccano l\'account chiedono la sessione', () => {
  const percorsi = ROTTE_AUTH.map((r) => `${r.metodo} ${r.percorso.replace('/api/auth', '')}`);
  assert.deepEqual(percorsi, [
    'GET /get-session', 'POST /sign-out', 'POST /sign-up/email', 'POST /sign-in/email', 'POST /sign-in/username',
    'POST /is-username-available', 'POST /change-password', 'POST /email-otp/request-email-change', 'POST /email-otp/change-email',
    'POST /email-otp/send-verification-otp', 'POST /email-otp/verify-email',
    'POST /sign-in/email-otp', 'POST /email-otp/request-password-reset', 'POST /email-otp/reset-password', 'POST /sign-in/social',
    'GET /callback/:id', 'POST /callback/:id', 'POST /link-social', 'GET /list-accounts', 'POST /unlink-account',
    'GET /list-sessions', 'POST /revoke-session', 'POST /revoke-other-sessions', 'POST /revoke-sessions',
  ]);
  const conSessione = ['/change-password', '/email-otp/request-email-change', '/email-otp/change-email', '/link-social', '/list-accounts', '/unlink-account', '/list-sessions', '/revoke-session', '/revoke-other-sessions', '/revoke-sessions'];
  for (const r of ROTTE_AUTH){
    assert.equal(r.account, true);
    assert.equal(r.permesso !== 'pubblico', conSessione.includes(r.percorso.replace('/api/auth', '')), r.percorso);
  }
  // solo il ritorno di Apple accetta un modulo e un'origine esterna
  assert.deepEqual(ROTTE_AUTH.filter((r) => r.origini).map((r) => [r.metodo, r.percorso, r.origini]), [['POST', '/api/auth/callback/:id', ['https://appleid.apple.com']]]);
  assert.ok(ROTTE.every((r) => r.permesso && r.limite));
  assert.deepEqual(ROTTE.filter((r) => r.percorso.startsWith('/api/io')).map((r) => `${r.metodo} ${r.percorso} ${r.permesso}`),
    ['GET /api/io io:leggi', 'PATCH /api/io/profilo io:modifica', 'POST /api/io/consensi io:modifica', 'GET /api/io/dati io:leggi', 'DELETE /api/io io:cancella', 'GET /api/io/progressi io:leggi', 'GET /api/io/amici io:leggi', 'POST /api/io/ospite io:modifica']);
  // G14: le classifiche si leggono senza entrare, ma solo con gli account accesi; nessuna rotta scrive punti o Descoin
  assert.deepEqual(ROTTE.filter((r) => /classific|progress|descoin/i.test(r.percorso)).map((r) => `${r.metodo} ${r.percorso} ${r.permesso} ${r.account}`),
    ['GET /api/io/progressi io:leggi true', 'GET /api/classifiche pubblico true']);
  assert.deepEqual(ROTTE.filter((r) => /sfida/.test(r.percorso)).map((r) => `${r.metodo} ${r.percorso} ${r.permesso} ${r.account}`), ['GET /api/sfida pubblico true']);
});

test('nomi: solo il nome di battesimo, niente caratteri di controllo o di direzione; email nascosta di Apple', () => {
  assert.equal(primoNome('  Anna Maria Rossi '), 'Anna');
  assert.equal(primoNome('An‮na'), 'Anna');
  assert.equal(primoNome(undefined), '');
  assert.equal(nomeAlTavolo('', '  ', '<b>Bruno</b>'), 'bBruno/b');
  assert.equal(nomeAlTavolo('', null), 'Giocatore');
  assert.equal(nomeAlTavolo('Un nome davvero troppo lungo'), 'Un nome davvero');
  assert.equal(emailNascostaApple('abc@privaterelay.appleid.com'), true);
  assert.equal(emailNascostaApple('abc@icloud.com', { is_private_email: 'true' }), true);
  assert.equal(emailNascostaApple('abc@icloud.com', { is_private_email: false }), false);
  assert.equal(SCHEMA_AUTH.user.modelName, 'users');
  assert.equal(SCHEMA_AUTH.account.fields.providerId, 'provider_id');
});

test('registro: le email dentro i testi diventano [email]', () => {
  const righe = [];
  creaRegistro({ scrivi: (r) => righe.push(r) }).avviso('x', { messaggio: 'Sign-up attempt for existing email: Anna.Rossi+t@esempio.it, ok' });
  assert.ok(!righe[0].includes('esempio.it'));
  assert.match(righe[0], /\[email\]/);
});
