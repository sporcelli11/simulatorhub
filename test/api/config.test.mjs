// Prove della configurazione (services/api/src/config.js): convalida all'avvio, interruttore degli account, fallisce
// chiusa e non mostra mai i segreti. Nessun database: sono prove pure.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leggiConfig, statoConfig, ConfigError, segretoBuono, leggiFileVariabili, leggiMittente, TURNSTILE_PROVA, aperturaTavoli } from '../../services/api/src/config.js';

const SEGRETO = 'q7Vb9kLm2Xr4Tz8Wn5Pc3Hd6Jf1Gs0Ya';
const rl = { limit: async () => ({ success: true }) };
const CHIAVE_CANC = 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz';
const base = { APP_ENV: 'produzione', ACCOUNTS: 'accesi', AUTH_URL: 'https://desco.example', AUTH_SECRET: SEGRETO, CANCELLAZIONI_CHIAVE: CHIAVE_CANC, SFIDA_SEGRETO: 'Wb4Nc8Hd3Jf6Gs0Ya5PeTzRk7Vq2Lm9Xt1',
  HYPERDRIVE: { connectionString: 'postgres://u:p@h:5432/d' }, EMAIL_PROVIDER: 'registro', RL_SENSIBILE: rl, RL_API: rl };
const problemi = (env, opz) => { try { leggiConfig(env, opz); return []; } catch (e){ assert.ok(e instanceof ConfigError); return e.problemi; } };

test('config: account spenti per impostazione predefinita; basta APP_ENV', () => {
  const c = leggiConfig({ APP_ENV: 'produzione' });
  assert.equal(c.account.attivi, false);
  assert.equal(c.ambiente, 'produzione');
  assert.equal(c.db, null);
  assert.ok(Object.isFrozen(c));
});

test('config: APP_ENV mancante o sbagliato nel Worker fallisce; in Node vale sviluppo', () => {
  assert.match(problemi({}).join(), /APP_ENV/);
  assert.match(problemi({ APP_ENV: 'prod' }).join(), /APP_ENV/);
  assert.equal(leggiConfig({}, { runtime: 'node' }).ambiente, 'sviluppo');
  assert.match(problemi({ APP_ENV: 'produzione', ACCOUNTS: 'si' }).join(), /ACCOUNTS/);
});

test('config: account accesi senza database, segreto, indirizzo ed email → tutti i problemi insieme', () => {
  const p = problemi({ APP_ENV: 'produzione', ACCOUNTS: 'accesi' });
  for (const atteso of [/AUTH_URL/, /AUTH_SECRET/, /CANCELLAZIONI_CHIAVE/, /HYPERDRIVE/, /EMAIL_PROVIDER/, /RL_SENSIBILE/]) assert.ok(p.some((x) => atteso.test(x)), String(atteso));
});

test('config: in produzione niente email «registro», niente http; con tutto a posto è valida', () => {
  assert.match(problemi({ ...base }).join(), /registro/);
  const ok = { ...base, EMAIL_PROVIDER: 'registro', APP_ENV: 'staging' };
  assert.match(problemi(ok).join(), /registro/);
  assert.match(problemi({ ...base, AUTH_URL: 'http://desco.example' }).join(), /https/);
  assert.match(problemi({ ...base, AUTH_URL: 'https://desco.example/percorso' }).join(), /origine/);
  const svil = leggiConfig({ ...base, APP_ENV: 'sviluppo', AUTH_URL: 'http://localhost:8787', RL_SENSIBILE: undefined, RL_API: undefined });
  assert.equal(svil.account.attivi, true);
  assert.equal(svil.limiti.veri, false);              // in sviluppo i limiti in memoria vanno bene
  assert.equal(svil.auth.url, 'http://localhost:8787');
  assert.match(problemi({ ...base, APP_ENV: 'sviluppo', AUTH_URL: 'http://desco.example' }).join(), /localhost/);
});

test('config: TAVOLI_APERTURA (G26) vale «account» con gli account accesi e «liberi» senza; «account» senza account è un errore', () => {
  const svil = { ...base, APP_ENV: 'sviluppo', AUTH_URL: 'http://localhost:8787', EMAIL_PROVIDER: 'registro' };
  assert.equal(leggiConfig({ APP_ENV: 'produzione' }).tavoli.apertura, 'liberi', 'oggi: account spenti, tavoli come prima');
  assert.equal(leggiConfig(svil).tavoli.apertura, 'account');
  assert.equal(leggiConfig({ ...svil, TAVOLI_APERTURA: 'liberi' }).tavoli.apertura, 'liberi', '«liberi» si può sempre forzare');
  assert.equal(leggiConfig({ APP_ENV: 'produzione', TAVOLI_APERTURA: 'liberi' }).tavoli.apertura, 'liberi');
  assert.equal(leggiConfig({ ...svil, TAVOLI_APERTURA: 'account' }).tavoli.apertura, 'account');
  assert.match(problemi({ APP_ENV: 'produzione', TAVOLI_APERTURA: 'account' }).join(), /TAVOLI_APERTURA=account chiede ACCOUNTS=accesi/);
  assert.match(problemi({ APP_ENV: 'produzione', TAVOLI_APERTURA: 'aperti' }).join(), /TAVOLI_APERTURA/);
  // la lettura leggera del Worker: fallisce chiusa (account) e dice il problema
  assert.deepEqual(aperturaTavoli({}), { apertura: 'liberi', problema: null });
  assert.deepEqual(aperturaTavoli({ ACCOUNTS: 'accesi' }), { apertura: 'account', problema: null });
  assert.equal(aperturaTavoli({ TAVOLI_APERTURA: 'account' }).apertura, 'account');
  assert.ok(aperturaTavoli({ TAVOLI_APERTURA: 'account' }).problema);
  assert.equal(aperturaTavoli({ ACCOUNTS: 'accesi', TAVOLI_APERTURA: 'boh' }).apertura, 'account');
});

test('config: segreti deboli rifiutati; i messaggi non contengono mai il valore', () => {
  for (const s of ['', 'corto', 'a'.repeat(40), 'cambiami-cambiami-cambiami-cambiami-1234', 'abababababababababababababababababab']) assert.equal(segretoBuono(s), false, s);
  assert.equal(segretoBuono(SEGRETO), true);
  const debole = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaZZ';
  const p = problemi({ ...base, AUTH_SECRET: debole, GOOGLE_CLIENT_ID: 'id-google' });
  assert.ok(!p.join().includes(debole));
  assert.match(p.join(), /GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET/);
});

test('config: chiave del registro delle cancellazioni obbligatoria con gli account, forte e diversa da AUTH_SECRET', () => {
  const svil = { ...base, APP_ENV: 'sviluppo', AUTH_URL: 'http://localhost:8787' };
  assert.equal(leggiConfig(svil).auth.chiaveCancellazioni, CHIAVE_CANC);
  assert.match(problemi({ ...svil, CANCELLAZIONI_CHIAVE: undefined }).join(), /CANCELLAZIONI_CHIAVE manca/);
  assert.match(problemi({ ...svil, CANCELLAZIONI_CHIAVE: 'corta' }).join(), /CANCELLAZIONI_CHIAVE manca o è debole/);
  // sfida del giorno: in staging e produzione serve il segreto, in sviluppo no
  assert.match(problemi({ ...base, SFIDA_SEGRETO: undefined }).join(), /SFIDA_SEGRETO manca o è debole/);
  assert.ok(!problemi({ ...svil, SFIDA_SEGRETO: undefined }).join().includes('SFIDA_SEGRETO'));
  const p = problemi({ ...svil, CANCELLAZIONI_CHIAVE: SEGRETO });
  assert.match(p.join(), /diversa da AUTH_SECRET/);
  assert.ok(!p.join().includes(SEGRETO));
  assert.equal(leggiConfig({ APP_ENV: 'produzione' }).auth, null);          // account spenti: non serve
});

test('config: in Node serve DATABASE_URL; Google e Apple solo in coppia', () => {
  const node = { ...base, APP_ENV: 'sviluppo', AUTH_URL: 'http://127.0.0.1:8787', HYPERDRIVE: undefined };
  assert.match(problemi(node, { runtime: 'node' }).join(), /DATABASE_URL/);
  const c = leggiConfig({ ...node, DATABASE_URL: 'postgres://a@b/c', ACCESSI: 'password,google', GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 's' }, { runtime: 'node' });
  assert.deepEqual({ ...c.auth.google }, { clientId: 'g', clientSecret: 's' });
  assert.equal(c.auth.apple, null);
  assert.equal(c.auth.facebook, null);
  // un fornitore in ACCESSI senza chiavi resta spento, senza fermare l'API; una chiave sola è un errore
  assert.deepEqual(problemi({ ...node, DATABASE_URL: 'postgres://a@b/c', ACCESSI: 'password,google,facebook,apple' }, { runtime: 'node' }), []);
  const senza = leggiConfig({ ...node, DATABASE_URL: 'postgres://a@b/c', ACCESSI: 'password,google' }, { runtime: 'node' });
  assert.deepEqual([...senza.auth.accessi], ['password']);
  assert.equal(senza.auth.google, null);
  assert.match(problemi({ ...node, DATABASE_URL: 'postgres://a@b/c', ACCESSI: 'password,google', GOOGLE_CLIENT_ID: 'g' }, { runtime: 'node' }).join(), /GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET vanno impostati insieme/);
  const ms = leggiConfig({ ...node, DATABASE_URL: 'postgres://a@b/c', ACCESSI: 'password,microsoft', MICROSOFT_CLIENT_ID: 'm', MICROSOFT_CLIENT_SECRET: 's' }, { runtime: 'node' });
  assert.deepEqual({ ...ms.auth.microsoft }, { clientId: 'm', clientSecret: 's' });
  assert.deepEqual([...ms.auth.accessi], ['password', 'microsoft']);
  const f = leggiConfig({ ...node, DATABASE_URL: 'postgres://a@b/c', ACCESSI: 'password,facebook', FACEBOOK_CLIENT_ID: 'f', FACEBOOK_CLIENT_SECRET: 's' }, { runtime: 'node' });
  assert.deepEqual({ ...f.auth.facebook }, { clientId: 'f', clientSecret: 's' });
  assert.match(problemi({ ...node, DATABASE_URL: 'mysql://x' }, { runtime: 'node' }).join(), /DATABASE_URL/);
});

test('config: ALLOWED_ORIGINS solo origini, https fuori dallo sviluppo', () => {
  assert.deepEqual([...leggiConfig({ APP_ENV: 'produzione', ALLOWED_ORIGINS: 'https://a.example, https://b.example' }).origini], ['https://a.example', 'https://b.example']);
  assert.match(problemi({ APP_ENV: 'produzione', ALLOWED_ORIGINS: 'https://a.example/' }).join(), /origine/);
  assert.match(problemi({ APP_ENV: 'produzione', ALLOWED_ORIGINS: 'http://a.example' }).join(), /https/);
  assert.equal(leggiConfig({ APP_ENV: 'sviluppo', ALLOWED_ORIGINS: 'http://localhost:5173' }).origini[0], 'http://localhost:5173');
});

test('statoConfig: un solo controllo per env; problemi restituiti invece di lanciare', () => {
  const env = { APP_ENV: 'boh' };
  const a = statoConfig(env), b = statoConfig(env);
  assert.equal(a, b);
  assert.equal(a.ok, false);
  assert.ok(a.problemi.length);
  assert.equal(statoConfig({ APP_ENV: 'produzione' }).ok, true);
});

test('wrangler.jsonc: account spenti in produzione (G39) e accesi nello staging, ognuno con il suo database', () => {
  const testo = readFileSync(new URL('../../wrangler.jsonc', import.meta.url), 'utf8');
  // via i commenti di riga (le stringhe di questo file non contengono «//» dopo uno spazio)
  const conf = JSON.parse(testo.split(/\r?\n/).map((r) => r.replace(/(^|\s)\/\/.*$/, '')).join('\n').replace(/,(\s*[}\]])/g, '$1'));
  assert.equal(conf.name, 'simulatorhub');
  assert.equal(conf.hyperdrive.length, 1);
  // INDIRIZZO_PUBBLICO: le pagine chieste sul vecchio indirizzo workers.dev vanno su desco.games (test/signal/dominio.test.mjs);
  // account spenti con il piano gratuito (G39), ma restano pronti: l'indirizzo del sito, il widget Turnstile «Desco» e il mittente delle email
  assert.deepEqual(conf.vars, { APP_ENV: 'produzione', ACCOUNTS: 'spenti', INDIRIZZO_PUBBLICO: 'https://desco.games', TAVOLI_GIURISDIZIONE: 'eu',
    AUTH_URL: 'https://desco.games', TURNSTILE_SITE_KEY: conf.vars.TURNSTILE_SITE_KEY, EMAIL_PROVIDER: 'cloudflare', EMAIL_FROM: 'Desco <noreply@desco.games>',
    ACCESSI: 'password,google,microsoft' });   // Google dal 22/12/2026, Microsoft quando ci sono le chiavi (si vede solo con le chiavi nel Worker)
  assert.match(conf.vars.TURNSTILE_SITE_KEY, /^0x4/);
  assert.notEqual(conf.vars.TURNSTILE_SITE_KEY, conf.env.staging.vars.TURNSTILE_SITE_KEY, 'il widget di produzione non è quello dello staging');
  assert.ok(conf.compatibility_flags.includes('nodejs_compat'));
  assert.equal(conf.env.staging.vars.APP_ENV, 'staging');
  // account accesi solo nello staging (18/12/2026), con tutto quello che servono: indirizzo, mittente, Turnstile, database
  assert.equal(conf.env.staging.vars.ACCOUNTS, 'accesi');
  assert.equal(conf.env.staging.vars.TAVOLI_GIURISDIZIONE, 'eu');
  for (const k of ['AUTH_URL', 'TURNSTILE_SITE_KEY', 'EMAIL_PROVIDER', 'EMAIL_FROM']) assert.ok(conf.env.staging.vars[k], k);
  assert.deepEqual(conf.env.staging.send_email, [{ name: 'EMAIL' }]);
  // lo staging ha il suo database (ramo Neon «staging», 18/12/2026): un solo binding HYPERDRIVE con un id vero, non quello
  // finto dello sviluppo
  assert.equal(conf.env.staging.hyperdrive.length, 1);
  assert.equal(conf.env.staging.hyperdrive[0].binding, 'HYPERDRIVE');
  assert.match(conf.env.staging.hyperdrive[0].id, /^[0-9a-f]{32}$/);
  assert.notEqual(conf.env.staging.hyperdrive[0].id, conf.env.sviluppo.hyperdrive[0].id);
  // senza i segreti (che stanno solo nel Worker) la configurazione di produzione dice che cosa manca, e non parte a metà
  assert.match(problemi({ ...conf.vars, ACCOUNTS: 'accesi' }).join(), /AUTH_SECRET/);
  assert.equal(leggiConfig({ ...conf.vars }).tavoli.apertura, 'liberi', 'account spenti: chiunque apre un tavolo con gli amici');
  // gli ambienti ripetono i Durable Object (non si ereditano)
  for (const e of ['staging', 'sviluppo']) assert.deepEqual(conf.env[e].durable_objects, conf.durable_objects);
  // tavoli in UE: sullo staging sì; in produzione insieme agli account (un cambio solo, nello stesso rilascio); in
  // sviluppo no (workerd in locale non ha le giurisdizioni)
  assert.equal(conf.env.staging.vars.TAVOLI_GIURISDIZIONE, 'eu');
  assert.equal(conf.env.sviluppo.vars.TAVOLI_GIURISDIZIONE, undefined);
  // i tavoli restano in UE anche senza account: togliere la giurisdizione farebbe finire i tavoli aperti
  assert.equal(conf.vars.TAVOLI_GIURISDIZIONE, 'eu');
});

test('leggiFileVariabili: formato di .dev.vars; l\'esempio nel repository ha solo segnaposto', () => {
  const v = leggiFileVariabili('# commento\nA=1\nB = "due"\n\nC=\'tre\'\n');
  assert.deepEqual(v, { A: '1', B: 'due', C: 'tre' });
  const es = leggiFileVariabili(readFileSync(new URL('../../.dev.vars.example', import.meta.url), 'utf8'));
  assert.equal(es.AUTH_SECRET, '');
  assert.equal(es.CANCELLAZIONI_CHIAVE, '');
  assert.equal(es.APP_ENV, 'sviluppo');
});

test('config: modi di entrare accesi uno per uno; Google e Apple solo con le credenziali', () => {
  const svil = { ...base, APP_ENV: 'sviluppo', AUTH_URL: 'http://localhost:8787' };
  assert.deepEqual([...leggiConfig(svil).auth.accessi], ['password']);                    // predefinito (G27)
  assert.match(problemi({ ...svil, ACCESSI: 'password,codice' }).join(), /codice via email è stato tolto con G27/);
  assert.match(problemi({ ...svil, ACCESSI: 'google', GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 's' }).join(), /deve comprendere password/);
  assert.match(problemi({ ...svil, ACCESSI: 'password,discord' }).join(), /discord/);
  const g = leggiConfig({ ...svil, GOOGLE_CLIENT_ID: 'g', GOOGLE_CLIENT_SECRET: 's' });
  assert.equal(g.auth.google, null, 'credenziali presenti ma Google non acceso');
});

test('config: Turnstile acceso di base in staging e produzione, mai spento né con chiavi di prova in produzione', () => {
  const prod = { ...base, EMAIL_PROVIDER: 'cloudflare', EMAIL: { send: async () => ({}) }, EMAIL_FROM: 'Desco <noreply@desco.example>' };
  assert.match(problemi(prod).join(), /TURNSTILE_SITE_KEY/);
  assert.match(problemi({ ...prod, TURNSTILE: 'spento' }).join(), /non si spegne in produzione/);
  assert.match(problemi({ ...prod, TURNSTILE_SITE_KEY: TURNSTILE_PROVA.sito, TURNSTILE_SECRET_KEY: TURNSTILE_PROVA.segreto }).join(), /chiavi di prova/);
  const ok = leggiConfig({ ...prod, TURNSTILE_SITE_KEY: '0x4AAAAAAAvera', TURNSTILE_SECRET_KEY: '0x4AAAAAAAsegretavera' });
  assert.equal(ok.turnstile.attivo, true);
  assert.equal(ok.turnstile.prova, false);
  assert.equal(ok.passwordCompromesse, true);
  assert.match(problemi({ ...prod, TURNSTILE_SITE_KEY: 'x', TURNSTILE_SECRET_KEY: 'y', HIBP: 'spento' }).join(), /HIBP/);
  const st = leggiConfig({ ...prod, APP_ENV: 'staging', TURNSTILE_SITE_KEY: TURNSTILE_PROVA.sito, TURNSTILE_SECRET_KEY: TURNSTILE_PROVA.segreto });
  assert.equal(st.turnstile.prova, true);                    // in staging le chiavi di prova si possono usare
  const svil = leggiConfig({ ...base, APP_ENV: 'sviluppo', AUTH_URL: 'http://localhost:8787' });
  assert.equal(svil.turnstile.attivo, false);                // in sviluppo spento salvo TURNSTILE=acceso
});

test('config: email con Cloudflare solo nel Worker con il binding EMAIL; mittente «Nome <indirizzo>» obbligatorio fuori dallo sviluppo', () => {
  const t = { ...base, TURNSTILE_SITE_KEY: 'x', TURNSTILE_SECRET_KEY: 'y' };
  assert.match(problemi({ ...t, EMAIL_PROVIDER: 'cloudflare', EMAIL_FROM: 'Desco <a@b.example>' }).join(), /binding EMAIL/);
  assert.match(problemi({ ...t, EMAIL_PROVIDER: 'cloudflare', EMAIL: { send(){} } }).join(), /EMAIL_FROM/);
  assert.match(problemi({ ...t, EMAIL_PROVIDER: 'brevo' }).join(), /brevo/);
  assert.deepEqual({ ...leggiMittente('Desco <NoReply@Desco.example>') }, { nome: 'Desco', email: 'noreply@desco.example' });
  assert.deepEqual({ ...leggiMittente('noreply@desco.example') }, { nome: 'Desco', email: 'noreply@desco.example' });
  assert.equal(leggiMittente('Desco'), null);
});

test('l’accesso con un fornitore accetta tutti i fornitori di config.js (Microsoft era rifiutato dal modulo, 22/12/2026)', async () => {
  const { PROVIDER } = await import('../../services/api/src/rotte-auth.js');
  for (const m of ['google', 'microsoft', 'facebook', 'apple']) assert.ok(PROVIDER.safeParse(m).success, m);
  assert.equal(PROVIDER.safeParse('password').success, false);
  assert.equal(PROVIDER.safeParse('discord').success, false);
});
