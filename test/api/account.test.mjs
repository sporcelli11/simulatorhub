// Prove pure (senza database) dei mattoni degli account: impronte scrypt, password compromesse con la k-anonimità,
// Turnstile lato server, email (registro e Cloudflare), elenco delle rotte di Better Auth esposte, nomi ripuliti.
// Le prove con Postgres sono in test/db/auth*.db-test.mjs (npm run test:db).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { improntaPassword, verificaPassword, volteCompromessa, PROFILO_SCRYPT, profiloVecchio } from '../../services/api/src/password.js';
import { verificaTurnstile, SITEVERIFY } from '../../services/api/src/turnstile.js';
import { creaPostino, emailConferma, emailNuovaPassword, emailCambiata, mascheraEmail, leggiGettoneEmail, postaInviata } from '../../services/api/src/email.js';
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

test('email: il link nel pulsante e per intero, mai nell\'oggetto; registro in memoria; Cloudflare Email Service con il binding', async () => {
  const url = 'https://desco.example/#/conferma-email/abc.def.ghi';
  const e = emailConferma(url, { nome: 'Anna' });
  assert.ok(!e.oggetto.includes('abc'));
  assert.ok(e.testo.includes(url) && e.html.includes(`href="${url}"`), 'il link nel pulsante e scritto per intero');
  assert.match(e.testo, /^Ciao Anna,/);
  assert.ok(!/<img |<script/.test(e.html), 'niente immagini né script');
  // conferma dell'email: quanto vale il link, che cosa succede senza conferma, che cosa fare se non sei stato tu
  assert.match(e.testo, /Il link vale 3 giorni\. Finché non confermi, le partite non entrano nelle tue statistiche\./);
  assert.match(e.testo, /Se non hai creato tu l’account, non toccare il link e ignora questa email: senza conferma l’account si cancella da solo dopo 7 giorni\./);
  const cambio = emailConferma(url, { cambio: true });
  assert.match(cambio.oggetto, /nuovo indirizzo/);
  assert.match(cambio.testo, /Se non l’hai chiesto tu, ignora questa email: senza conferma l’indirizzo non cambierà\./);
  const nuova = emailNuovaPassword('https://desco.example/#/nuova-password/tok123');
  assert.match(nuova.testo, /Il link vale un’ora e si può usare una volta sola\./);
  assert.match(nuova.testo, /Se non l’hai chiesto tu, ignora questa email: la password non cambierà\./);
  // il gettone del link si legge (senza verificarlo: lo verifica Better Auth) per sapere se è un cambio d'indirizzo
  const pezzo = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  assert.deepEqual(leggiGettoneEmail(`${pezzo({ alg: 'HS256' })}.${pezzo({ email: 'a@b.it', updateTo: 'c@d.it', requestType: 'change-email-verification' })}.firma`),
    { email: 'a@b.it', updateTo: 'c@d.it', requestType: 'change-email-verification' });
  assert.equal(leggiGettoneEmail('non-un-gettone'), null);
  // avviso al vecchio indirizzo dopo il cambio: il nuovo solo a metà, nessun codice, nessun collegamento
  assert.equal(mascheraEmail('bruno.rossi@esempio.it'), 'b•••@esempio.it');
  const avviso = emailCambiata('bruno.rossi@esempio.it');
  assert.match(avviso.testo, /ora è b•••@esempio\.it\./);
  assert.match(avviso.testo, /Se non sei stato tu/);
  assert.ok(!/bruno\.rossi|https?:/.test(avviso.testo + avviso.html), 'niente indirizzo intero né collegamenti');
  const righe = [];
  const log = creaRegistro({ scrivi: (r) => righe.push(JSON.parse(r)) });
  const registro = creaPostino({ config: { ambiente: 'prova', email: { fornitore: 'registro' } }, env: {}, log });
  await registro.invia({ a: 'anna@esempio.it', tipo: 'conferma-email', ...e });
  assert.equal(postaInviata.at(-1).a, 'anna@esempio.it');
  assert.ok(!JSON.stringify(righe).includes('abc.def'), 'in prova il testo (e il link) non va nel registro');
  const inviate = [];
  const cf = creaPostino({ config: { ambiente: 'produzione', email: { fornitore: 'cloudflare', mittente: { nome: 'Desco', email: 'noreply@desco.example' } } },
    env: { EMAIL: { send: async (m) => { inviate.push(m); return { messageId: 'm1' }; } } }, log });
  await cf.invia({ a: 'anna@esempio.it', tipo: 'conferma-email', ...e });
  assert.deepEqual(inviate[0].from, { email: 'noreply@desco.example', name: 'Desco' });
  assert.equal(inviate[0].to, 'anna@esempio.it');
  const rotto = creaPostino({ config: { ambiente: 'produzione', email: { fornitore: 'cloudflare', mittente: { nome: 'T', email: 'n@t.example' } } },
    env: { EMAIL: { send: async () => { throw Object.assign(new Error('no'), { code: 'E_SENDER_NOT_VERIFIED' }); } } }, log });
  await assert.rejects(rotto.invia({ a: 'anna@esempio.it', tipo: 'conferma-email', ...e }));
  assert.equal(righe.at(-1).codice, 'E_SENDER_NOT_VERIFIED');
  assert.ok(!JSON.stringify(righe).includes('anna@esempio.it'));
});

test('rotte di Better Auth: solo un elenco chiuso; quelle che toccano l\'account chiedono la sessione', () => {
  const percorsi = ROTTE_AUTH.map((r) => `${r.metodo} ${r.percorso.replace('/api/auth', '')}`);
  assert.deepEqual(percorsi, [
    'GET /get-session', 'POST /sign-out', 'POST /sign-up/email', 'POST /sign-in/email',
    'GET /verify-email', 'POST /send-verification-email', 'POST /request-password-reset', 'POST /reset-password',
    'POST /change-password', 'POST /change-email', 'POST /sign-in/social',
    'GET /callback/:id', 'POST /callback/:id', 'POST /link-social', 'GET /list-accounts', 'POST /unlink-account',
    'GET /list-sessions', 'POST /revoke-session', 'POST /revoke-other-sessions', 'POST /revoke-sessions',
  ]);
  // G27: niente nome utente e niente codici via email (sign-in/username, email-otp/* non ci sono più)
  assert.ok(!percorsi.some((x) => /username|otp/.test(x)));
  const conSessione = ['/send-verification-email', '/change-password', '/change-email', '/link-social', '/list-accounts', '/unlink-account', '/list-sessions', '/revoke-session', '/revoke-other-sessions', '/revoke-sessions'];
  for (const r of ROTTE_AUTH){
    assert.equal(r.account, true);
    assert.equal(r.permesso !== 'pubblico', conSessione.includes(r.percorso.replace('/api/auth', '')), r.percorso);
  }
  // solo il ritorno di Apple accetta un modulo e un'origine esterna
  assert.deepEqual(ROTTE_AUTH.filter((r) => r.origini).map((r) => [r.metodo, r.percorso, r.origini]), [['POST', '/api/auth/callback/:id', ['https://appleid.apple.com']]]);
  assert.ok(ROTTE.every((r) => r.permesso && r.limite));
  assert.deepEqual(ROTTE.filter((r) => r.percorso.startsWith('/api/io')).map((r) => `${r.metodo} ${r.percorso} ${r.permesso}`),
    ['GET /api/io io:leggi', 'PATCH /api/io/profilo io:modifica', 'PATCH /api/io/anagrafica io:modifica', 'PATCH /api/io/novita io:modifica', 'POST /api/io/consensi io:modifica', 'GET /api/io/dati io:leggi', 'DELETE /api/io io:cancella', 'GET /api/io/progressi io:leggi', 'GET /api/io/amici io:leggi', 'POST /api/io/ospite io:modifica']);
  // G14: le classifiche si leggono senza entrare, ma solo con gli account accesi; nessuna rotta scrive punti o Descoin
  assert.deepEqual(ROTTE.filter((r) => /classific|progress|descoin/i.test(r.percorso)).map((r) => `${r.metodo} ${r.percorso} ${r.permesso} ${r.account}`),
    ['GET /api/io/progressi io:leggi true', 'GET /api/classifiche pubblico true']);
  assert.deepEqual(ROTTE.filter((r) => /sfida/.test(r.percorso)).map((r) => `${r.metodo} ${r.percorso} ${r.permesso} ${r.account}`), ['GET /api/sfida pubblico true']);
});

test('nomi: il nome ripulito (niente caratteri di controllo o di direzione), al tavolo al più 16 caratteri; email nascosta di Apple', () => {
  assert.equal(primoNome('  Anna   Maria '), 'Anna Maria', 'G27: il nome intero, il cognome è un campo a parte');
  assert.equal(primoNome('x'.repeat(60)).length, 50);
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
