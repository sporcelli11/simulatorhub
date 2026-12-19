// Prove del router dell'API (services/api/src/router.js) senza database: intestazioni, solo JSON, limite del corpo,
// origine (CSRF), limite di frequenza, autenticazione e permessi, convalida, errori senza dettagli, registro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { creaApi, controllaRotte, compila } from '../../services/api/src/router.js';
import { json, INTESTAZIONI_API, CORPO_MAX } from '../../services/api/src/http.js';
import { ROTTE } from '../../services/api/src/index.js';
import { PERMESSI, RUOLI, haPermesso, PUBBLICO, AMMINISTRAZIONE } from '../../services/api/src/permessi.js';

const SITO = 'https://desco.example';
const ENV = { APP_ENV: 'prova' };
const req = (path, { method = 'GET', body, headers = {}, origin = SITO } = {}) => new Request(`${SITO}${path}`, {
  method, body: typeof body === 'string' || body == null ? body : JSON.stringify(body),
  headers: { ...(origin && method !== 'GET' ? { origin } : {}), ...(body != null && typeof body !== 'string' ? { 'content-type': 'application/json' } : {}), ...headers },
});

function apiDiProva({ sessione = null, righe = [], adesso } = {}){
  const rotte = [
    { metodo: 'GET', percorso: '/api/eco/:id', permesso: PUBBLICO, limite: 'api', gestore: async (c) => json({ id: c.params.id }) },
    { metodo: 'POST', percorso: '/api/eco', permesso: PUBBLICO, limite: 'api', corpo: z.object({ nome: z.string().min(1).max(5) }).strict(), gestore: async (c) => json({ ok: c.corpo.nome }) },
    { metodo: 'POST', percorso: '/api/rotto', permesso: PUBBLICO, limite: 'api', gestore: async () => { throw new Error('dettaglio segreto: password=abc in /srv/x.js'); } },
    { metodo: 'POST', percorso: '/api/accesso', permesso: PUBBLICO, limite: 'sensibile', gestore: async () => json({ ok: true }) },
    { metodo: 'GET', percorso: '/api/io', permesso: 'io:leggi', account: true, limite: 'api', gestore: async (c) => json({ id: c.utente.id }) },
    { metodo: 'GET', percorso: '/api/moderazione', permesso: 'segnalazioni:leggi', account: true, limite: 'api', gestore: async () => json({ ok: true }) },
  ];
  const servizi = async () => ({ sessione: async () => sessione, chiudi: async () => { righe.push('chiuso'); } });
  return creaApi({ rotte, servizi, scrivi: (r) => righe.push(JSON.parse(r)), adesso });
}

test('router: ogni risposta è JSON con le intestazioni di sicurezza (anche 404 e 405); HSTS solo in https', async () => {
  const api = apiDiProva();
  for (const [p, m, s] of [['/api/eco/7', 'GET', 200], ['/api/niente', 'GET', 404], ['/api/eco/7', 'DELETE', 405]]){
    const r = await api.fetch(req(p, { method: m }), ENV);
    assert.equal(r.status, s, p);
    assert.match(r.headers.get('content-type'), /^application\/json/);
    for (const [k, v] of Object.entries(INTESTAZIONI_API)) assert.equal(r.headers.get(k), v, k);
    assert.match(r.headers.get('strict-transport-security'), /max-age=31536000/);
  }
  assert.equal((await api.fetch(req('/api/eco/7', { method: 'PUT' }), ENV)).headers.get('allow'), 'GET');
  assert.deepEqual(await (await api.fetch(req('/api/eco/a%20b'), ENV)).json(), { id: 'a b' });
  const http = await api.fetch(new Request('http://localhost/api/eco/1'), ENV);
  assert.equal(http.headers.get('strict-transport-security'), null);
});

test('router: solo JSON, corpo limitato, JSON rotto, convalida con i campi sbagliati', async () => {
  const api = apiDiProva();
  assert.deepEqual(await (await api.fetch(req('/api/eco', { method: 'POST', body: { nome: 'Anna' } }), ENV)).json(), { ok: 'Anna' });
  const form = await api.fetch(req('/api/eco', { method: 'POST', body: 'nome=Anna', headers: { 'content-type': 'application/x-www-form-urlencoded' } }), ENV);
  assert.equal(form.status, 415);
  const testo = await api.fetch(req('/api/eco', { method: 'POST', body: '{"nome":"A"}', headers: { 'content-type': 'text/plain' } }), ENV);
  assert.equal(testo.status, 415);                                   // il modulo «semplice» di un altro sito non passa
  const grande = await api.fetch(req('/api/eco', { method: 'POST', body: { nome: 'x'.repeat(CORPO_MAX) } }), ENV);
  assert.equal(grande.status, 413);
  // Content-Length che mente: il limite vale sui byte letti
  const flusso = new ReadableStream({ start(c){ for (let i = 0; i < 20; i++) c.enqueue(new TextEncoder().encode('x'.repeat(1024))); c.close(); } });
  const bugiardo = new Request(`${SITO}/api/eco`, { method: 'POST', body: flusso, duplex: 'half', headers: { origin: SITO, 'content-type': 'application/json', 'content-length': '10' } });
  assert.equal((await api.fetch(bugiardo, ENV)).status, 413);
  assert.equal((await api.fetch(req('/api/eco', { method: 'POST', body: '{rotto', headers: { 'content-type': 'application/json' } }), ENV)).status, 400);
  assert.equal((await api.fetch(req('/api/eco', { method: 'POST', body: '[1,2]', headers: { 'content-type': 'application/json' } }), ENV)).status, 400);
  const nonValido = await api.fetch(req('/api/eco', { method: 'POST', body: { nome: 'troppo lungo', extra: 1 } }), ENV);
  assert.equal(nonValido.status, 400);
  const j = await nonValido.json();
  assert.equal(j.errore, 'dati-non-validi');
  assert.ok(j.campi.some((x) => x.campo === 'nome'));
});

test('router: le richieste che cambiano qualcosa vogliono un Origin ammesso (CSRF); le GET no', async () => {
  const api = apiDiProva();
  assert.equal((await api.fetch(req('/api/eco', { method: 'POST', body: { nome: 'a' }, origin: 'https://cattivo.example' }), ENV)).status, 403);
  assert.equal((await api.fetch(req('/api/eco', { method: 'POST', body: { nome: 'a' }, origin: null }), ENV)).status, 403);
  assert.equal((await api.fetch(req('/api/eco', { method: 'POST', body: { nome: 'a' }, origin: 'null' }), ENV)).status, 403);
  assert.equal((await api.fetch(req('/api/eco', { method: 'POST', body: { nome: 'a' }, origin: 'https://anteprima.example' }), { ...ENV, ALLOWED_ORIGINS: 'https://anteprima.example' })).status, 200);
  assert.equal((await api.fetch(req('/api/eco/1', { headers: { origin: 'https://cattivo.example' } }), ENV)).status, 200);
});

test('router: limite di frequenza per indirizzo e per gruppo; 429 con Retry-After', async () => {
  let t = 0;
  const righe = [];
  const api = apiDiProva({ adesso: () => t, righe });
  const da = (ip) => req('/api/accesso', { method: 'POST', body: {}, headers: { 'cf-connecting-ip': ip } });
  for (let i = 0; i < 10; i++) assert.equal((await api.fetch(da('198.51.100.1'), ENV)).status, 200);
  const no = await api.fetch(da('198.51.100.1'), ENV);
  assert.equal(no.status, 429);
  assert.equal(no.headers.get('retry-after'), '60');
  assert.equal((await api.fetch(da('198.51.100.2'), ENV)).status, 200);         // un altro indirizzo passa
  assert.equal((await api.fetch(req('/api/eco/1', { headers: { 'cf-connecting-ip': '198.51.100.1' } }), ENV)).status, 200);   // altro gruppo
  t += 61_000;
  assert.equal((await api.fetch(da('198.51.100.1'), ENV)).status, 200);          // passato il minuto
  assert.ok(righe.some((r) => r.evento === 'limite-superato' && !JSON.stringify(r).includes('198.51.100')));   // niente IP nel registro
});

test('router: autenticazione (401) separata dall\'autorizzazione (403); account spenti → 503', async () => {
  const conAccount = { ...ENV, ACCOUNTS: 'accesi', AUTH_URL: 'http://localhost:8787', AUTH_SECRET: 'q7Vb9kLm2Xr4Tz8Wn5Pc3Hd6Jf1Gs0Ya', CANCELLAZIONI_CHIAVE: 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz', DATABASE_URL: 'postgres://x@y/z', EMAIL_PROVIDER: 'registro' };
  const spenti = await apiDiProva().fetch(req('/api/io'), ENV);
  assert.equal(spenti.status, 503);
  assert.equal((await spenti.json()).errore, 'account-spenti');
  // nel Worker, con gli account accesi ma senza HYPERDRIVE, la configurazione non è valida → 503 configurazione
  assert.equal((await (await apiDiProva().fetch(req('/api/io'), conAccount)).json()).errore, 'configurazione');
  const apiN = (o) => { const righe = []; const rotte = apiDiProva({ ...o, righe }); return { righe, fetch: (r) => rotte.fetch(r, { ...conAccount, HYPERDRIVE: { connectionString: 'postgres://x@y/z' } }) }; };
  const anonimo = apiN({});
  assert.equal((await anonimo.fetch(req('/api/io'))).status, 401);
  assert.ok(anonimo.righe.includes('chiuso'));                                    // i servizi si chiudono sempre
  const anna = apiN({ sessione: { utente: { id: 'u-anna' }, sessione: { id: 's' }, ruoli: [] } });
  assert.deepEqual(await (await anna.fetch(req('/api/io'))).json(), { id: 'u-anna' });
  assert.equal((await anna.fetch(req('/api/moderazione'))).status, 403);
  const mod = apiN({ sessione: { utente: { id: 'u-mod' }, sessione: { id: 's' }, ruoli: ['moderatore'] } });
  assert.equal((await mod.fetch(req('/api/moderazione'))).status, 200);
});

test('router: configurazione non valida → 503 senza dire che cosa manca; il dettaglio va nel registro una volta', async () => {
  const righe = [];
  const api = apiDiProva({ righe });
  const env = { APP_ENV: 'produzione', ACCOUNTS: 'accesi' };
  const r = await api.fetch(req('/api/eco/1'), env);
  assert.equal(r.status, 503);
  const testo = await r.text();
  assert.ok(!/AUTH_SECRET|HYPERDRIVE/.test(testo));
  await api.fetch(req('/api/eco/1'), env);
  const voci = righe.filter((x) => x.evento === 'configurazione-non-valida');
  assert.equal(voci.length, 1);
  assert.match(JSON.stringify(voci[0]), /AUTH_SECRET/);
});

test('router: errore inatteso → 500 con un riferimento, senza dettagli; il registro ha la pila senza segreti', async () => {
  const righe = [];
  const api = apiDiProva({ righe });
  const r = await api.fetch(req('/api/rotto', { method: 'POST', body: {} }), ENV);
  assert.equal(r.status, 500);
  const j = await r.json();
  assert.equal(j.errore, 'errore-interno');
  assert.match(j.rif, /^[0-9a-f]{8}$/);
  assert.ok(!JSON.stringify(j).includes('segreto') && !JSON.stringify(j).includes('/srv'));
  const voce = righe.find((x) => x.evento === 'errore-interno');
  assert.equal(voce.rif, j.rif);
});

test('rotte: ogni rotta dichiara metodo, percorso sotto /api/, un permesso noto e un limite; nessuna doppia', () => {
  assert.ok(ROTTE.length >= 2);
  controllaRotte(ROTTE);                                     // lancia se qualcosa manca
  for (const r of ROTTE){
    assert.ok(r.permesso in PERMESSI, `${r.metodo} ${r.percorso}`);
    if (r.permesso !== PUBBLICO) assert.equal(r.account, true, `${r.percorso}: una rotta con permesso è una rotta degli account`);
  }
  const g = () => json({});
  assert.throws(() => controllaRotte([{ metodo: 'GET', percorso: '/api/x', limite: 'api', gestore: g }]), /permesso/);
  assert.throws(() => controllaRotte([{ metodo: 'GET', percorso: '/api/x', permesso: 'tutto', limite: 'api', gestore: g }]), /permesso/);
  assert.throws(() => controllaRotte([{ metodo: 'GET', percorso: '/api/x', permesso: PUBBLICO, gestore: g }]), /limite/);
  assert.throws(() => controllaRotte([{ metodo: 'GET', percorso: '/x', permesso: PUBBLICO, limite: 'api', gestore: g }]), /\/api\//);
  // ogni permesso usato da una rotta lo ha almeno un ruolo; il ruolo base non ha permessi di moderazione
  // (la console di amministrazione no: nessun ruolo dei giocatori la dà, nemmeno «amministratore»)
  for (const r of ROTTE) if (r.permesso !== PUBBLICO && r.permesso !== AMMINISTRAZIONE) assert.ok(Object.values(RUOLI).some((l) => l.includes(r.permesso)));
  for (const r of ROTTE) if (r.permesso === AMMINISTRAZIONE) assert.match(r.percorso, /^\/api\/admin\//);
  for (const ruoli of [[], ['amministratore'], ['moderatore', 'amministratore']]) assert.equal(haPermesso(ruoli, AMMINISTRAZIONE), false);
  assert.ok(!Object.values(RUOLI).some((l) => l.includes(AMMINISTRAZIONE)));
  assert.equal(haPermesso([], 'segnalazioni:leggi'), false);
  assert.equal(haPermesso(['sconosciuto'], 'ruoli:gestisci'), false);
});

test('compila: parametri e code', () => {
  const a = compila('/api/x/:id');
  assert.ok(a.re.test('/api/x/12') && !a.re.test('/api/x/12/y') && !a.re.test('/api/x/'));
  const b = compila('/api/auth/*');
  assert.ok(b.re.test('/api/auth/sign-in/email') && b.re.test('/api/auth') && !b.re.test('/api/authx'));
});
