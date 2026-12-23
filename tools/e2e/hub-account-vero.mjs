// Prova nel browser (L1) sul server VERO, senza risposte finte: i 10 percorsi dell'account di G27 (richiesta di Sergio
// del 18/12/2026: registrazione con tutti i campi, accesso, credenziali sbagliate, password dimenticata, conferma
// dell'email, modifica dei dati, uscita e nuovo accesso, ospite che entra, partita aperta con l'account, più telefoni
// e la TV che non mostra mai le pagine per entrare) e i percorsi di G26 (docs/piattaforma/10-account-e-tavoli.md §9).
// Un Postgres privato con le migrazioni, il server di sviluppo con ACCOUNTS=accesi, TAVOLI_APERTURA=account,
// EMAIL_PROVIDER=registro (i link delle email si leggono da postaInviata, come in test/db), Turnstile spento (sviluppo)
// e i telefoni di Anna, Bruno e Carla più una TV (Chromium con il nome di una TV Samsung).
// Gli unici servizi finti sono quelli fuori dalla macchina: Google e Apple (lo scambio del codice e la loro pagina
// d'accesso) con i fornitori finti di test/db/aiuto-api.mjs. Niente /api/stato, /api/io o /api/auth finti.
//
// Uso: npm run build, poi
//   OUT=/una/cartella node tools/e2e/hub-account-vero.mjs
// Il Postgres: con TEST_DATABASE_URL (utente che crea ruoli e database, come npm run test:db) si usa quello; altrimenti
// la prova crea un cluster suo in una cartella temporanea (binari in PG_BIN, di base /usr/lib/postgresql/16/bin) e lo
// cancella alla fine. Le schermate vanno in OUT (di base una cartella temporanea: tools/e2e/out/ è seguita da Git).
// La prova aspetta davvero i 60 secondi del capotavola che manca (TABLE_LIMITS.capoAwayMs): dura qualche minuto.
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, writeFile, rm, chown } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { conScelta } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = playwright;

const OUT = (process.env.OUT || join(tmpdir(), 'desco-account-vero')).replace(/\/?$/, '/');
await mkdir(OUT, { recursive: true });
const passo = (t) => console.log('·', t);
const esiti = [];
/** SOLO=4 (o 4,11a): solo quei percorsi, per rifarne uno (il 4 non dipende dagli altri). */
const SOLO = process.env.SOLO ? process.env.SOLO.split(',') : null;
/** Un percorso di §9: il suo esito finisce nel riepilogo in fondo. */
async function percorso(n, nome, fn){
  if (SOLO && !SOLO.includes(String(n))){ esiti.push({ n, nome, esito: 'SALTATO' }); return; }
  console.log(`\n=== ${n}. ${nome}`);
  try { await fn(); esiti.push({ n, nome, esito: 'PASSA' }); }
  catch (e){ esiti.push({ n, nome, esito: 'NON PASSA', errore: e.stack || String(e) }); console.error(e); throw e; }
}
const portaLibera = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

// ---------- Postgres privato ----------
async function clusterPrivato(){
  if (process.env.TEST_DATABASE_URL) return { url: process.env.TEST_DATABASE_URL, ferma: async () => {} };
  const BIN = process.env.PG_BIN || '/usr/lib/postgresql/16/bin';
  const PASS = 'prova-locale';
  const radice = process.getuid?.() === 0;
  const dir = await mkdtemp(join(tmpdir(), 'desco-pg-'));
  const esegui = (cmd, args) => {
    const [c, a] = radice ? ['runuser', ['-u', 'postgres', '--', `${BIN}/${cmd}`, ...args]] : [`${BIN}/${cmd}`, args];
    const r = spawnSync(c, a, { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`${cmd}: ${r.stderr || r.stdout}`);
  };
  if (radice){
    const uid = Number(spawnSync('id', ['-u', 'postgres'], { encoding: 'utf8' }).stdout), gid = Number(spawnSync('id', ['-g', 'postgres'], { encoding: 'utf8' }).stdout);
    await chown(dir, uid, gid);
  }
  await writeFile(join(dir, 'pw'), PASS, { mode: 0o644 });
  esegui('initdb', ['-D', join(dir, 'dati'), '-U', 'postgres', `--pwfile=${join(dir, 'pw')}`, '--auth-local=trust', '--auth-host=scram-sha-256', '-E', 'UTF8', '--locale=C.UTF-8']);
  const porta = await portaLibera();
  esegui('pg_ctl', ['-D', join(dir, 'dati'), '-l', join(dir, 'registro.log'), '-o', `-p ${porta} -c listen_addresses=127.0.0.1 -k ${dir}`, '-w', 'start']);
  return { url: `postgres://postgres:${PASS}@127.0.0.1:${porta}/postgres`,
    ferma: async () => { try { esegui('pg_ctl', ['-D', join(dir, 'dati'), '-m', 'fast', 'stop']); } finally { await rm(dir, { recursive: true, force: true }); } } };
}
const cluster = await clusterPrivato();
process.env.TEST_DATABASE_URL = cluster.url;
const { databaseDiProva } = await import('../../test/db/aiuto.mjs');
const { servizioEsterni, consensi: CONSENSI } = await import('../../test/db/aiuto-api.mjs');
const { postaInviata } = await import('../../services/api/src/email.js');
const { startDevServer } = await import('../../services/signal/src/dev-server.js');
const { TABLE_LIMITS } = await import('../../services/table/src/table.js');
const { sql } = await import('kysely');

const db = await databaseDiProva();
const righe = async (q) => (await q.execute(db.dbApp)).rows;

// ---------- Google e Apple finti (solo i loro server: il resto è vero) ----------
const esterni = servizioEsterni();
const fetchVero = globalThis.fetch;
const FUORI = new Set(['oauth2.googleapis.com', 'appleid.apple.com', 'api.pwnedpasswords.com', 'challenges.cloudflare.com']);
globalThis.fetch = (url, init) => {
  const u = new URL(url instanceof URL ? url.href : typeof url === 'string' ? url : url.url);
  return FUORI.has(u.host) ? esterni.fetch(url, init) : fetchVero(url, init);
};

// ---------- server di sviluppo con gli account accesi ----------
const porta = await portaLibera();
const SITO = `http://127.0.0.1:${porta}`;
const apiEnv = {
  APP_ENV: 'sviluppo', ACCOUNTS: 'accesi', TAVOLI_APERTURA: 'account', AUTH_URL: SITO,
  AUTH_SECRET: 'Xq3v8Rk1Lm7Tz2Wb5Nc9Hd4Jf6Gs0Ya1Pe', CANCELLAZIONI_CHIAVE: 'Rk7Vq2Lm9Xt4Wb1Nc8Hd3Jf6Gs0Ya5PeTz',
  DATABASE_URL: db.urlApp, EMAIL_PROVIDER: 'registro', HIBP: 'spento', TURNSTILE: 'spento',
  ACCESSI: 'password,google,apple',
  GOOGLE_CLIENT_ID: 'google-id', GOOGLE_CLIENT_SECRET: 'google-segreto', APPLE_CLIENT_ID: 'apple-id', APPLE_CLIENT_SECRET: 'apple-segreto',
};
const registroServer = [];
const srv = await startDevServer({ port: porta, apiEnv, log: (...a) => registroServer.push(a.join(' ')) });
const browser = await chromium.launch();
const errori = [];

// ---------- pagine, collegamenti spiati, schermate ----------
const TELEFONO = { viewport: { width: 400, height: 860 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'it-IT' };
// la TV con il nome di una TV Samsung: la pagina la riconosce e non mostra mai «Accedi» né «Registrati» (G27)
const TV = { viewport: { width: 1600, height: 900 }, userAgent: 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.0) AppleWebKit/537.36 (KHTML, like Gecko) 85.0.4183.93/6.0 TV Safari/537.36' };
/** I messaggi ricevuti dai collegamenti del tavolo, per persona (anche attraverso pagine diverse dello stesso telefono). */
const ricevuti = new Map();
/** Ogni WebSocket aperto dalla pagina resta in window.__socks: la prova può mandare un messaggio come la pagina. */
const SPIA_WS = () => {
  const W = window.WebSocket; const socks = window.__socks = [];
  function Spia(u, p){ const w = p === undefined ? new W(u) : new W(u, p); socks.push(w); return w; }
  Spia.prototype = W.prototype; Object.assign(Spia, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 });
  window.WebSocket = Spia;
};
function spia(p, chi){
  if (!ricevuti.has(chi)) ricevuti.set(chi, []);
  const lista = ricevuti.get(chi);
  p.on('websocket', (ws) => {
    if (!/\/api\/(tavoli|schermi)\//.test(ws.url())) return;
    ws.on('framereceived', (f) => {
      const s = typeof f.payload === 'string' ? f.payload : f.payload.toString();
      if (s[0] !== '{') return;
      let d = null; try { d = JSON.parse(s); } catch { return; }
      lista.push({ url: ws.url(), at: Date.now(), s, d });
    });
  });
}
async function contesto(opts, chi){
  const ctx = await conScelta(await browser.newContext(opts));   // riquadro dei cookie già scelto (G28, lib/motori.mjs)
  await ctx.addInitScript(SPIA_WS);
  ctx.chi = chi;
  return ctx;
}
async function pagina(ctx){
  const p = await ctx.newPage();
  const chi = ctx.chi;
  p.on('pageerror', (e) => errori.push(`${chi}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|status of 40[13]|WebSocket connection/.test(m.text())) errori.push(`${chi}: ${m.text()}`); });
  spia(p, chi);
  return p;
}
const schermate = [];
const foto = async (p, nome, { intera = false } = {}) => { await p.waitForTimeout(450); const f = `${OUT}${nome}.png`; await p.screenshot({ path: f, fullPage: intera }); schermate.push(f); return f; };
const codiceDi = (p) => new URL(p.url()).hash.match(/^#\/(?:t|tv)\/([A-Z]{5})$/)?.[1];
/** L'ultimo stato del tavolo code ricevuto da chi. */
const ultimo = (chi, code, pred = () => true) => (ricevuti.get(chi) || []).filter((m) => m.d.t === 'stato' && m.url.includes(`/api/tavoli/${code}/ws`) && pred(m.d)).at(-1)?.d;
async function aspetta(chi, code, pred, ms = 8000, cosa = 'stato'){
  const fine = Date.now() + ms;
  for (;;){
    const x = ultimo(chi, code);
    if (x && pred(x)) return x;
    if (Date.now() > fine) throw new Error(`${chi}: attesa scaduta (${cosa}); ultimo stato: ${JSON.stringify(x?.me)} fase ${x?.table?.phase}`);
    await new Promise((ok) => setTimeout(ok, 60));
  }
}
async function aspettaMsg(chi, pred, ms = 8000, cosa = 'messaggio'){
  const fine = Date.now() + ms;
  for (;;){
    const x = (ricevuti.get(chi) || []).find((m) => pred(m.d));
    if (x) return x.d;
    if (Date.now() > fine) throw new Error(`${chi}: attesa scaduta (${cosa})`);
    await new Promise((ok) => setTimeout(ok, 60));
  }
}
/** Manda un messaggio sul collegamento del tavolo della pagina, come farebbe la pagina stessa. */
const invia = (p, code, msg) => p.evaluate(([code, msg]) => {
  const w = window.__socks.filter((s) => s.url.includes(`/api/tavoli/${code}/ws`) && s.readyState === 1).at(-1);
  if (!w) throw new Error('nessun collegamento aperto al tavolo');
  w.send(JSON.stringify(msg));
}, [code, msg]);
/** Nel server (in memoria, come il Durable Object): le mani vere dei posti. */
function maniServer(code){
  const m = srv.tables.get(code)?.table.match;
  const s = m?.state || m;
  return Array.isArray(s?.hands) ? s.hands.map((h) => [...h]) : null;
}
const tavolo = (code) => srv.tables.get(code).table;

// ---------- l'account dalla pagina vera (G27: email e password, i link per email) ----------
const PASSWORD = 'una frase lunga mia';
/** Il link dell'ultima email mandata a «email» dopo «prima» che porta a #/<via>/<gettone> (postaInviata). */
async function linkMandatoA(email, prima, via){
  for (let i = 0; i < 100; i++){
    const m = postaInviata.slice(prima).findLast((x) => x.a === email && x.testo.includes(`#/${via}/`));
    const l = m?.testo.match(new RegExp(`https?://[^\\s]+#/${via}/[A-Za-z0-9._~-]+`))?.[0];
    if (l) return l;
    await new Promise((ok) => setTimeout(ok, 50));
  }
  throw new Error(`nessun link ${via} per ${email}`);
}
const MODULO_R = '[data-form="conto-registrati"]';
/** I sei dati personali in un modulo (Registrati, I tuoi dati, Completa i dati). */
async function scriviDati(p, f, d){
  for (const k of ['nome', 'cognome', 'citta']) await p.fill(`${f} #conto-${k}`, d[k]);
  await p.fill(`${f} #conto-nascita`, d.nascita);
  await p.selectOption(`${f} #conto-sesso`, d.sesso || 'non_dichiarato');
  await p.selectOption(`${f} #conto-nazionalita`, d.nazionalita);
}
/** «Registrati»: il modulo intero, poi «Crea l'account». Dopo si è dentro: il tavolo in sospeso si apre, o il profilo. */
async function registrati(p, d, { prefisso = null, novita = false } = {}){
  await p.waitForSelector(MODULO_R);
  await scriviDati(p, MODULO_R, d);
  await p.fill(`${MODULO_R} #conto-email`, d.email);
  await p.fill(`${MODULO_R} #conto-password`, d.password || PASSWORD);
  await p.fill(`${MODULO_R} #conto-conferma`, d.password || PASSWORD);
  for (const n of ['termini', 'privacy', ...(novita ? ['marketing'] : [])]) await p.check(`${MODULO_R} input[name="${n}"]`);
  if (prefisso) await foto(p, `${prefisso}-registrati-compilato`, { intera: true });
  await p.click(`${MODULO_R} button[type="submit"]`);
}
/** «Accedi» con email e password. */
async function accedi(p, email, password = PASSWORD, { prefisso = null } = {}){
  await p.waitForSelector('[data-form="conto-accedi"]');
  await p.fill('[data-form="conto-accedi"] #conto-email', email);
  await p.fill('[data-form="conto-accedi"] #conto-password', password);
  if (prefisso) await foto(p, `${prefisso}-accedi`);
  await p.click('[data-form="conto-accedi"] button[type="submit"]');
}
/** «Completa i dati» (il primo accesso con Google o Apple): i dati che mancano e i consensi. */
async function completa(p, d, { prefisso = null } = {}){
  const f = '[data-form="conto-completa"]';
  await p.waitForSelector(f, { timeout: 10000 });
  if (prefisso) await foto(p, `${prefisso}-completa-i-dati`, { intera: true });
  await scriviDati(p, f, d);
  for (const n of ['termini', 'privacy']) if (await p.locator(`${f} input[name="${n}"]`).count()) await p.check(`${f} input[name="${n}"]`);
  await p.click(`${f} button[type="submit"]`);
}
const ANNA = { nome: 'Anna', cognome: 'Rossi', nascita: '1990-05-04', sesso: 'femmina', nazionalita: 'IT', citta: 'Bari', email: 'anna@esempio.it' };
const CARLA = { nome: 'Carla', cognome: 'Verdi', nascita: '1985-11-23', sesso: 'non_dichiarato', nazionalita: 'IT', citta: 'Torino', email: 'carla@esempio.it' };
const idDi = async (email) => (await righe(sql`SELECT id FROM users WHERE email = ${email}`))[0]?.id;
/** Il nome, se la pagina lo chiede (telefono senza nome salvato); animale: scelto nel foglio «Il tuo animale». */
async function siediti(p, nome, { animale } = {}){
  const quale = await Promise.race([
    p.waitForSelector('[data-form="nome"] input[name="name"]', { timeout: 8000 }).then(() => 'nome'),
    p.waitForSelector('.salotto-tavolo, .tel', { timeout: 8000 }).then(() => 'seduto'),
  ]);
  if (quale !== 'nome') return false;
  if (animale){
    await p.click('[data-form="nome"] [data-act="scegli-animale"]');
    await p.waitForSelector('#foglio-animale[open] [data-act="animale"]');
    await p.click(`#foglio-animale [data-act="animale"][data-id="${animale}"]`);
    await p.click('#foglio-animale .foglio-piede button');
    await p.waitForFunction(() => !document.querySelector('#foglio-animale[open]'));
  }
  await p.fill('[data-form="nome"] input[name="name"]', nome);
  await p.click('[data-form="nome"] button[type="submit"]');
  return true;
}
/** Dalla pagina d'inizio, con il codice del tavolo in «Hai un codice?». */
async function entraColCodice(p, code){
  await p.goto(`${SITO}/#/entra`);
  await p.waitForSelector('.entra [data-form="codice"] input[name="code"]');
  await p.fill('.entra input[name="code"]', code.toLowerCase());
  await p.click('.entra [data-form="codice"] button[type="submit"]');
  await p.waitForURL(new RegExp(`#/t/${code}$`));
}

// ---------- le carte altrui (percorso 12) ----------
const violazioni = [];
/** Dove si trova un valore in un oggetto (per dire dove è uscita una carta). */
function dove(o, v, via = ''){
  if (o === v) return [via || '.'];
  if (!o || typeof o !== 'object') return [];
  return Object.entries(o).flatMap(([k, x]) => dove(x, v, `${via}.${k}`));
}
/** Le mani vere adesso: nessun messaggio della smazzata in corso arrivato finora a un telefono contiene una carta che
 *  adesso è nella mano di un altro posto (nella stessa smazzata una carta in mano non è mai stata scoperta: le carte in
 *  tavola all'inizio e quelle giocate non tornano in mano), e nessuno arrivato alla TV contiene una carta in mano. Le
 *  smazzate di prima no: si rimescola tutto il mazzo e una carta giocata allora può essere in mano adesso. */
function controllaMani(code, sedili){
  const m = srv.tables.get(code)?.table.match;
  const st = m?.state || m;
  const mani = maniServer(code);
  if (!mani) return 0;
  let n = 0;
  for (const [chi, mio] of Object.entries(sedili)){
    const altre = mani.flatMap((h, i) => (i === mio ? [] : h));
    const msgs = (ricevuti.get(chi) || []).filter((x) => x.url.includes(`/api/tavoli/${code}/ws`) && !x.dopoFine && x.d.view && x.d.view.deal === st.dealNo);
    for (const x of msgs) for (const c of altre){
      n++;
      if (x.s.includes(`"${c}"`)) violazioni.push(`${chi} ha ricevuto ${c} (mano di un altro posto, smazzata ${st.dealNo}) in ${dove(x.d, c).join(' ')}`);
    }
  }
  return n;
}
/** I messaggi arrivati dopo la fine della partita (la prova del mazzo sigillato mostra tutte le carte, G13) non contano. */
function segnaFine(code){
  for (const lista of ricevuti.values()) for (const m of lista) if (m.url.includes(`/api/tavoli/${code}/ws`) && !m.dopoFine && (m.d.table?.phase === 'fine' || m.d.prova)) m.dopoFine = true;
}
async function domTvSenzaMani(tv, code){
  const mani = maniServer(code).flat();
  const nelDom = await tv.evaluate(() => [...document.querySelectorAll('[data-card], [data-play]')].map((e) => e.getAttribute('data-card') || e.getAttribute('data-play')));
  const html = await tv.evaluate(() => document.body.innerHTML);
  const visti = mani.filter((c) => nelDom.includes(c) || html.includes(`data-card="${c}"`));
  assert.deepEqual(visti, [], `la TV mostra carte che sono in mano a qualcuno: ${visti.join(', ')}`);
  return nelDom.length;
}

/** Fino alla fine della partita con il collegamento delle pagine: chi ha mosse valide (legal) manda la prima, come
 *  farebbe la sua pagina; i computer giocano da soli. Ogni 5 mosse il controllo delle mani. → quante mosse. */
async function giocaFinoAllaFine(code, pagine, ms = 240_000){
  let mosse = 0;
  const fine = Date.now() + ms;
  while (Date.now() < fine){
    const s = Object.keys(pagine).map((chi) => ultimo(chi, code)).find(Boolean);
    if (s?.table.phase === 'fine') break;
    const tocca = Object.keys(pagine).find((chi) => (ultimo(chi, code)?.legal || []).length);
    if (!tocca){ await new Promise((ok) => setTimeout(ok, 40)); continue; }
    const st = ultimo(tocca, code);
    const n = (ricevuti.get(tocca) || []).length;
    await invia(pagine[tocca], code, { t: 'mossa', action: st.legal[0] });
    mosse++;
    for (let k = 0; k < 100 && (ricevuti.get(tocca) || []).length === n; k++) await new Promise((ok) => setTimeout(ok, 20));
    if (mosse % 5 === 0) controllaMani(code, sedili);
  }
  return mosse;
}

let code = null, codiceTv = null, annaId = null, carlaId = null, linkAnna = null;
const sedili = {};
let anna, annaCtx, bruno, brunoCtx, carla, carlaCtx, tv, tvCtx, tablet, tabletCtx;
try {
  passo(`server ${SITO} · database ${db.nome} · TABLE_LIMITS.capoAwayMs = ${TABLE_LIMITS.capoAwayMs} ms`);
  const stato = await (await fetchVero(`${SITO}/api/stato`)).json();
  assert.equal(stato.account, 'accesi'); assert.equal(stato.tavoli, 'account');
  assert.deepEqual([...stato.accessi].sort(), ['apple', 'google', 'password']);
  assert.equal(stato.turnstile, null, 'Turnstile spento in sviluppo');

  annaCtx = await contesto(TELEFONO, 'anna'); anna = await pagina(annaCtx);
  brunoCtx = await contesto(TELEFONO, 'bruno'); bruno = await pagina(brunoCtx);
  carlaCtx = await contesto(TELEFONO, 'carla'); carla = await pagina(carlaCtx);
  tvCtx = await contesto(TV, 'tv'); tv = await pagina(tvCtx);

  await percorso('11a', 'Non autorizzati: un ospite tocca «Con gli amici» (foglio dell\'account) e POST /api/tavoli senza account', async () => {
    await anna.goto(SITO);
    await anna.waitForSelector('.tondo-profilo[href="#/accedi"]');
    assert.equal(await anna.getAttribute('.tondo-profilo', 'aria-label'), 'Accedi', 'in alto l\'icona del profilo porta ad «Accedi» finché non si entra');
    await foto(anna, '00-anna-inizio-ospite');
    await anna.click('.inizio .tutti-giochi[href="#/gioca"]');
    await anna.click('.catalogo [data-apri="scopa"]');
    await anna.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
    await anna.waitForURL(/#\/accedi$/);
    await anna.waitForSelector('[data-form="conto-accedi"]');
    assert.match(await anna.textContent('.conto-perche'), /Per aprire un tavolo con gli amici serve un account/);
    assert.equal(await anna.locator('[data-act="conto-google"]').count(), 1);
    assert.equal(await anna.locator('.conto-computer a[href="#/gioco/scopa/computer"]').count(), 1);
    await foto(anna, '11a-ospite-con-gli-amici-serve-account');
    const r = await fetchVero(`${SITO}/api/tavoli`, { method: 'POST', headers: { origin: SITO, 'content-type': 'application/json' }, body: '{"modo":"amici"}' });
    assert.equal(r.status, 401); assert.deepEqual(await r.json(), { error: 'serve-account' });
    const vuoto = await fetchVero(`${SITO}/api/tavoli`, { method: 'POST', headers: { origin: SITO } });
    assert.equal(vuoto.status, 401, 'senza corpo vale «amici»');
    assert.equal(srv.tables.size, 0, 'nessun tavolo aperto');
  });

  await percorso(3, 'G27 1 e 9 · Registrazione con tutti i campi (Anna, da «Con gli amici»): dentro subito, il tavolo si apre da solo', async () => {
    await anna.click('a[href="#/registrati"]');
    await anna.waitForURL(/#\/registrati$/);
    await anna.waitForSelector(MODULO_R);
    assert.match(await anna.textContent('.conto-perche'), /Per aprire un tavolo con gli amici serve un account/, 'il perché anche in Registrati');
    await foto(anna, '03a-registrati-vuoto', { intera: true });
    // prima gli errori: tutto vuoto, poi le password diverse (si fermano nella pagina, sotto il campo)
    await anna.click(`${MODULO_R} button[type="submit"]`);
    await anna.waitForSelector(`${MODULO_R} [data-campo="nome"] .errore-campo:not([hidden])`);
    assert.equal(await anna.getAttribute('#conto-nome', 'aria-invalid'), 'true');
    assert.equal(await anna.evaluate(() => document.activeElement?.id), 'conto-nome', 'il fuoco sul primo campo da correggere');
    await foto(anna, '03b-registrati-errori', { intera: true });
    const prima = postaInviata.length;
    await registrati(anna, ANNA, { prefisso: '03c', novita: true });
    await anna.waitForURL(/#\/t\/[A-Z]{5}$/, { timeout: 10000 });
    code = codiceDi(anna);
    annaId = await idDi('anna@esempio.it');
    assert.ok(annaId, 'l\'account c\'è');
    const [u] = await righe(sql`SELECT name, last_name, to_char(birth_date, 'YYYY-MM-DD') AS nascita, nationality, city, email_verified FROM users WHERE id = ${annaId}`);
    assert.deepEqual(u, { name: 'Anna', last_name: 'Rossi', nascita: '1990-05-04', nationality: 'IT', city: 'Bari', email_verified: false }, 'i dati della registrazione; l\'email aspetta il link');
    const cons = await righe(sql`SELECT kind FROM consents WHERE user_id = ${annaId} AND withdrawn_at IS NULL ORDER BY kind`);
    assert.deepEqual(cons.map((c) => c.kind).sort(), ['marketing', 'privacy', 'termini'], 'termini, informativa e le novità chieste');
    const link = linkAnna = await linkMandatoA('anna@esempio.it', prima, 'conferma-email');
    passo(`email di conferma mandata: ${link.replace(/[^/]+$/, '…')}`);
    assert.equal(tavolo(code).proprietario, annaId, 'Anna è la proprietaria del tavolo (solo nel server)');
    assert.equal(tavolo(code).solo, undefined);
    const chiese = await siediti(anna, 'Anna', { animale: 'volpe' });
    passo(`al tavolo la pagina ${chiese ? 'ha chiesto' : 'non ha chiesto'} il nome (il profilo ha il nome della registrazione)`);
    const s = await aspetta('anna', code, (x) => x.me?.capo && x.table.game, 8000, 'il gioco scelto');
    assert.equal(s.table.game, 'scopa', 'il tavolo si apre con il gioco scelto prima dell\'accesso');
    assert.equal(s.me.name, 'Anna', 'al tavolo il nome, mai il cognome');
    assert.ok(!(ricevuti.get('anna') || []).some((m) => m.s.includes('Rossi')), 'il cognome non esce nelle viste');
    await anna.waitForSelector('.salotto-tavolo');
    await foto(anna, '03d-tavolo-aperto');
    assert.ok(!(ricevuti.get('anna') || []).some((m) => m.s.includes(annaId)), 'l\'id dell\'account non esce nelle viste');
  });

  await percorso(1, 'G27 8 · Ospite (Bruno) entra con il codice, nome e animale, senza account', async () => {
    const utentiPrima = (await righe(sql`SELECT count(*)::int AS n FROM users`))[0].n;
    await entraColCodice(bruno, code);
    await siediti(bruno, 'Bruno', { animale: 'orso' });
    const s = await aspetta('bruno', code, (x) => x.me?.name === 'Bruno');
    assert.equal(s.me.capo, false);
    assert.equal(s.table.members.find((m) => m.id === s.me.id).animale, 'orso');
    assert.equal(await bruno.locator('[data-form^="conto-"]').count(), 0, 'nessun modulo dell\'account');
    assert.match(bruno.url(), new RegExp(`#/t/${code}$`));
    assert.equal((await righe(sql`SELECT count(*)::int AS n FROM users`))[0].n, utentiPrima, 'nessun account nuovo');
    await bruno.waitForSelector('.salotto-tavolo');
    await foto(bruno, '01-bruno-ospite-seduto');
  });

  await percorso('E', 'G27 5 · Conferma dell\'email con il link (Anna lo apre in un\'altra scheda; il tavolo resta)', async () => {
    assert.ok(linkAnna, 'il link della registrazione');
    const scheda = await pagina(annaCtx);
    await scheda.goto(linkAnna.replace(/^https?:\/\/[^/]+/, SITO));
    await scheda.waitForSelector('.conto-avviso.con-spunta', { timeout: 10000 });
    assert.match(await scheda.textContent('.conto-avviso'), /Email confermata\. Da adesso le tue partite entrano nelle statistiche\./);
    await foto(scheda, 'E1-email-confermata');
    const [u] = await righe(sql`SELECT email_verified FROM users WHERE id = ${annaId}`);
    assert.equal(u.email_verified, true);
    // lo stesso link una seconda volta non vale più
    await scheda.goto(`${SITO}/#/`);
    await scheda.goto(linkAnna.replace(/^https?:\/\/[^/]+/, SITO));
    await scheda.reload();
    await scheda.waitForSelector('.conto-avviso', { timeout: 10000 });
    passo(`il link usato di nuovo: «${(await scheda.textContent('.conto-avviso')).trim()}»`);
    await scheda.close();
    assert.match(anna.url(), new RegExp(`#/t/${code}$`), 'il telefono di Anna è ancora al tavolo');
  });

  await percorso(6, 'Tre giocatori allo stesso tavolo (Carla ospite)', async () => {
    await entraColCodice(carla, code);
    await siediti(carla, 'Carla', { animale: 'gufo' });
    await aspetta('carla', code, (x) => x.me?.name === 'Carla');
    const s = await aspetta('anna', code, (x) => x.table.members.filter((m) => !m.bot).length === 3);
    assert.deepEqual(s.table.members.map((m) => m.name).sort(), ['Anna', 'Bruno', 'Carla']);
    assert.ok(s.table.members.every((m) => m.on));
    await foto(anna, '06-anna-tre-al-tavolo');
    await foto(carla, '06-carla-seduta');
  });

  await percorso(7, 'TV collegata con il codice di 4 lettere e con il QR (#/collega/CODICE)', async () => {
    await tv.goto(SITO);
    await tv.waitForSelector('.inizio [data-act="schermo-tavolo"]');
    await tv.click('.inizio [data-act="schermo-tavolo"]');
    await tv.waitForURL(/#\/abbina$/);
    await tv.waitForSelector('.tv-abbina .tv-codice-abbina:not(.attesa)');
    codiceTv = (await tv.textContent('.tv-codice-abbina')).trim();
    assert.match(codiceTv, /^[A-Z]{4}$/);
    assert.equal(await tv.locator('.tv-abbina .tv-qr svg').count(), 1, 'il QR');
    await foto(tv, '07a-tv-codice-di-abbinamento');
    assert.equal(srv.tables.size, 1, 'la TV non ha aperto un tavolo');
    // Anna, capotavola: «Collega la TV» e il codice
    await anna.click('[data-act="dove"][data-val="tv"]');
    // da 41b4ba4 «Collega la TV» trasmette subito: il codice della TV è la strada in più nel foglio d'aiuto
    await anna.click('#aiuto-tv [data-act="codice-tv"]');
    await anna.waitForSelector('#foglio-collega [data-form="collega-tv"]');
    await anna.fill('#collega-campo', codiceTv.toLowerCase());
    await foto(anna, '07b-anna-collega-la-tv');
    await anna.click('#foglio-collega [data-form="collega-tv"] button[type="submit"]');
    await tv.waitForURL(new RegExp(`#/tv/${code}$`), { timeout: 8000 });
    await tv.waitForSelector('.tv-salotto');
    await aspettaMsg('anna', (d) => d.t === 'tv-collegata');
    await aspetta('anna', code, (x) => x.table.tv === 1);
    await foto(tv, '07c-tv-al-tavolo');
    await foto(anna, '07d-anna-tv-collegata');
    // con il QR: una seconda TV, e Anna apre l'indirizzo del QR (#/collega/CODICE) sul suo telefono
    const tv2Ctx = await contesto(TV, 'tv2'); const tv2 = await pagina(tv2Ctx);
    await tv2.goto(SITO);
    await tv2.click('.inizio [data-act="schermo-tavolo"]');
    await tv2.waitForSelector('.tv-abbina .tv-codice-abbina:not(.attesa)');
    const c2 = (await tv2.textContent('.tv-codice-abbina')).trim();
    const qr = await tv2.evaluate(() => document.querySelector('.tv-qr')?.innerHTML.length || 0);
    assert.ok(qr > 100, 'il QR è disegnato');
    await anna.goto(`${SITO}/#/collega/${c2}`);
    await anna.waitForURL(new RegExp(`#/t/${code}$`), { timeout: 8000 });
    await tv2.waitForURL(new RegExp(`#/tv/${code}$`), { timeout: 8000 });
    await aspetta('anna', code, (x) => x.table.tv === 2);
    await foto(tv2, '07e-tv2-dal-qr-al-tavolo');
    await tv2Ctx.close();
    await aspetta('anna', code, (x) => x.table.tv === 1);
  });

  await percorso('11b', 'Non autorizzati: un ospite (Bruno) prova a collegare una TV', async () => {
    const tv3Ctx = await contesto(TV, 'tv3'); const tv3 = await pagina(tv3Ctx);
    await tv3.goto(SITO);
    await tv3.click('.inizio [data-act="schermo-tavolo"]');
    await tv3.waitForSelector('.tv-abbina .tv-codice-abbina:not(.attesa)');
    const c3 = (await tv3.textContent('.tv-codice-abbina')).trim();
    // dalla pagina: l'indirizzo del QR sul telefono di chi non è capotavola
    await bruno.goto(`${SITO}/#/collega/${c3}`);
    await bruno.waitForURL(new RegExp(`#/t/${code}$`), { timeout: 8000 });
    await bruno.waitForFunction(() => /Solo chi ha aperto il tavolo può collegare la TV/.test(document.body.textContent), null, { timeout: 5000 });
    await foto(bruno, '11b-bruno-non-collega-la-tv');
    // e dal collegamento, come farebbe una pagina modificata: il tavolo dice di no
    await aspetta('bruno', code, (x) => x.me?.name === 'Bruno');
    await invia(bruno, code, { t: 'collega-tv', schermo: c3 });
    const e = await aspettaMsg('bruno', (d) => d.t === 'errore' && d.code === 'capotavola');
    passo(`il tavolo risponde a Bruno: ${e.code} «${e.msg}»`);
    await tv3.waitForTimeout(800);
    assert.match(tv3.url(), /#\/abbina$/, 'la TV resta ad aspettare');
    await tv3Ctx.close();
  });

  await percorso(12, 'Nessuna carta altrui nelle viste della TV e dei telefoni (Scopa a 3)', async () => {
    await anna.waitForSelector('[data-act="via"]:not([disabled])');
    await foto(anna, '12a-anna-pronta-al-via');
    await anna.click('[data-act="via"]');
    for (const chi of ['anna', 'bruno', 'carla']){
      const s = await aspetta(chi, code, (x) => x.table.phase === 'partita' && x.view && x.me?.seat != null, 10000, 'partita');
      sedili[chi] = s.me.seat;
      assert.equal(s.view.hand.length, 3, `${chi} ha 3 carte`);
      assert.deepEqual([...s.view.hand].sort(), [...maniServer(code)[s.me.seat]].sort(), `${chi}: la sua mano è quella vera`);
    }
    await aspetta('tv', code, (x) => x.table.phase === 'partita');
    sedili.tv = -1;
    await tv.waitForSelector('.tv', { timeout: 5000 });
    let controlli = controllaMani(code, sedili);
    const nTv = await domTvSenzaMani(tv, code);
    passo(`carte nella pagina della TV: ${nTv}, nessuna di una mano`);
    await foto(tv, '12b-tv-in-partita');
    const pagine = { anna, bruno, carla };
    await foto(anna, '12c-anna-in-partita');
    // qualche mossa con il tocco, poi con il collegamento della pagina (stesso messaggio della pagina)
    for (let i = 0; i < 4; i++){
      const tocca = Object.keys(pagine).find((chi) => (ultimo(chi, code)?.legal || []).length);
      if (!tocca) { await new Promise((ok) => setTimeout(ok, 200)); continue; }
      const p = pagine[tocca];
      const prima = maniServer(code)[sedili[tocca]].length;
      const carta = p.locator('[data-play]:not([aria-disabled="true"]):not([disabled])').first();
      await carta.waitFor({ timeout: 8000 });
      const id = await carta.getAttribute('data-play');
      await carta.click();
      await p.waitForTimeout(100);
      if (await p.locator(`[data-play="${id}"].scelta`).count()) await p.locator(`[data-play="${id}"].scelta`).click().catch(() => {});
      for (let k = 0; k < 50 && maniServer(code)?.[sedili[tocca]].length === prima; k++) await p.waitForTimeout(100);
      controlli += controllaMani(code, sedili);
      if (i === 1) { await domTvSenzaMani(tv, code); await foto(tv, '12d-tv-dopo-due-mosse'); await foto(p, `12e-${tocca}-dopo-la-mossa`); }
    }
    assert.deepEqual(violazioni, []);
    passo(`controlli fatti: ${controlli} (carta, messaggio)`);
  });

  await percorso(8, 'Un telefono cade e torna (Bruno): stesso posto, stessa mano', async () => {
    const prima = ultimo('bruno', code);
    const posto = prima.me.seat, id = prima.me.id;
    await bruno.close();
    await aspetta('anna', code, (x) => x.table.members.find((m) => m.id === id)?.on === false);
    await foto(anna, '08a-anna-bruno-scollegato');
    bruno = await pagina(brunoCtx);
    await bruno.goto(`${SITO}/#/t/${code}`);
    const s = await aspetta('bruno', code, (x) => x.me?.id === id && x.view, 8000, 'ritorno');
    assert.equal(s.me.seat, posto, 'stesso posto');
    assert.deepEqual([...s.view.hand].sort(), [...maniServer(code)[posto]].sort(), 'stessa mano');
    await aspetta('anna', code, (x) => x.table.members.find((m) => m.id === id)?.on === true);
    await bruno.waitForSelector('.tel');
    await foto(bruno, '08b-bruno-tornato');
    controllaMani(code, sedili); assert.deepEqual(violazioni, []);
  });

  await percorso('10a', 'Uscita e rientro in partita (Carla: «Vai all\'inizio», poi il codice)', async () => {
    const prima = ultimo('carla', code);
    await carla.click('.tel-menu[data-act="menu-tavolo"]');
    await carla.waitForSelector('#menu-tavolo[open] [data-act="inizio"]');
    await foto(carla, '10a-carla-menu-in-partita');
    await carla.click('#menu-tavolo [data-act="inizio"]');
    await carla.waitForURL(/#\/$/);
    await carla.waitForSelector('.inizio');
    await foto(carla, '10b-carla-all-inizio');
    await entraColCodice(carla, code);
    const s = await aspetta('carla', code, (x) => x.me?.id === prima.me.id && x.view);
    assert.equal(s.me.seat, prima.me.seat);
    assert.deepEqual([...s.view.hand].sort(), [...maniServer(code)[s.me.seat]].sort());
    await carla.waitForSelector('.tel');
    await foto(carla, '10c-carla-rientrata');
  });

  if (!SOLO){
    passo('la partita fino alla fine, con il collegamento delle pagine (le mosse valide che il tavolo manda)');
    const mosse = await giocaFinoAllaFine(code, { anna, bruno, carla });
    await aspetta('anna', code, (x) => x.table.phase === 'fine', 15000, 'fine partita');
    segnaFine(code);
    assert.deepEqual(violazioni, [], 'nessuna carta altrui prima della fine');
    const fine = ultimo('bruno', code);
    assert.ok(fine.prova, 'a partita finita arriva la prova del mazzo sigillato (G13)');
    passo(`partita finita dopo ${mosse} mosse dal collegamento`);
    await foto(tv, '12f-tv-fine-partita');
    await foto(bruno, '12g-bruno-fine-partita');
    // le partite le scrive il tavolo: aspetta la scrittura
    for (let i = 0; i < 100 && (await righe(sql`SELECT count(*)::int AS n FROM matches`))[0].n === 0; i++) await new Promise((ok) => setTimeout(ok, 100));
  }

  await percorso(5, 'G27 1 · Ospite che si registra dopo (Carla): nome, animale e posto restano; le partite da ospite non si tracciano (G28)', async () => {
    const prima = ultimo('carla', code);
    const ospiti = await righe(sql`SELECT count(*)::int AS n FROM guest_players`);
    passo(`ospiti scritti dal tavolo prima dell'accesso di Carla: ${ospiti[0].n}`);
    const chiamate = [];
    carla.on('response', async (r) => { if (r.url().endsWith('/api/io/ospite')) chiamate.push({ status: r.status(), corpo: await r.json().catch(() => null) }); });
    await carla.goto(`${SITO}/#/registrati`);
    await registrati(carla, CARLA, { prefisso: '05' });
    await carla.waitForURL(/#\/profilo$/, { timeout: 10000 });
    await carla.waitForSelector('.conto-chi', { timeout: 10000 });
    assert.match(await carla.textContent('.conto-banner'), /Conferma la tua email/, 'il promemoria della conferma, senza fermare niente');
    for (let i = 0; i < 50 && !chiamate.length; i++) await carla.waitForTimeout(100);
    assert.equal(chiamate.length, 1, 'POST /api/io/ospite');
    assert.equal(chiamate[0].status, 200);
    passo(`/api/io/ospite → ${JSON.stringify(chiamate[0].corpo)}`);
    assert.equal(ospiti[0].n, 0, 'G28: l\'ospite non ha una riga nel database');
    assert.ok(!chiamate[0].corpo.partite, 'G28: la partita giocata da ospite non passa all\'account');
    carlaId = await idDi('carla@esempio.it');
    const io = await carla.evaluate(async () => (await fetch('/api/io')).json());
    assert.equal(io.profilo.nome, 'Carla', 'il nome scelto sul telefono');
    assert.equal(io.profilo.avatar, 'gufo', 'l\'animale scelto sul telefono');
    await foto(carla, '05d-carla-account');
    await entraColCodice(carla, code);
    const s = await aspetta('carla', code, (x) => x.me?.id === prima.me.id);
    assert.equal(s.me.seat, prima.me.seat, 'stesso posto');
    // la sessione si legge solo all'apertura del collegamento (08-api.md §5, «Partite»): se la pagina ha tenuto il
    // collegamento aperto da ospite, serve ricaricarla perché la partita dopo conti per l'account
    await new Promise((ok) => setTimeout(ok, 300));
    let conn = [...srv.tables.get(code).conns].find((c) => c.att.utente === carlaId);
    passo(`collegamento di Carla dopo l'accesso: ${conn ? 'nuovo, con l\'account' : 'ancora quello da ospite (senza account): si ricarica la pagina'}`);
    if (!conn){
      await carla.reload();
      await aspetta('carla', code, (x) => x.me?.id === prima.me.id);
      for (let i = 0; i < 30 && !conn; i++){ await new Promise((ok) => setTimeout(ok, 100)); conn = [...srv.tables.get(code).conns].find((c) => c.att.utente === carlaId); }
    }
    assert.ok(conn, 'il collegamento di Carla porta il suo account (letto dalla sessione)');
    // un collegamento nuovo riceve prima la vista senza posto, poi quella con il posto: si aspetta la seconda
    const sequenza = (ricevuti.get('carla') || []).filter((m) => m.d.t === 'stato' && m.url.includes(`/api/tavoli/${code}/ws`)).slice(-6).map((m) => (m.d.me ? `posto ${m.d.me.seat}` : 'senza posto'));
    passo(`ultime viste di Carla: ${sequenza.join(' · ')}`);
    await aspetta('carla', code, (x) => x.me?.seat === prima.me.seat, 8000, 'stesso posto anche dopo');
    await foto(carla, '05e-carla-al-tavolo-con-account');
  });

  await percorso(2, 'G27 2, 3 e 9 · Accesso: password sbagliata, poi giusta; il tavolo si apre (Anna dal tablet)', async () => {
    tabletCtx = await contesto(TELEFONO, 'tablet'); tablet = await pagina(tabletCtx);
    await tablet.goto(SITO);
    await tablet.click('.inizio .tutti-giochi[href="#/gioca"]');
    await tablet.click('.catalogo [data-apri="briscola"]');
    await tablet.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
    await tablet.waitForURL(/#\/accedi$/);
    // G27 3: la password sbagliata (l'errore resta nella pagina, nessun tavolo)
    await accedi(tablet, 'anna@esempio.it', 'una password sbagliata');
    await tablet.waitForSelector('[data-form="conto-accedi"] .errore:not([hidden])');
    assert.equal((await tablet.textContent('[data-form="conto-accedi"] .errore')).trim(), 'Email o password sbagliate.');
    assert.match(tablet.url(), /#\/accedi$/);
    await foto(tablet, '02a-accedi-password-sbagliata');
    // «Mostra» fa vedere la password scritta
    await tablet.fill('#conto-password', PASSWORD);
    await tablet.click('[data-act="conto-mostra"]');
    assert.equal(await tablet.getAttribute('#conto-password', 'type'), 'text');
    await foto(tablet, '02b-accedi-mostra-la-password');
    await tablet.click('[data-act="conto-mostra"]');
    assert.equal(await tablet.getAttribute('#conto-password', 'type'), 'password');
    // G27 2 e 9: entra e il tavolo si apre
    await accedi(tablet, 'anna@esempio.it');
    await tablet.waitForURL(/#\/t\/[A-Z]{5}$/, { timeout: 10000 });
    const c = codiceDi(tablet);
    assert.notEqual(c, code);
    assert.equal(tavolo(c).proprietario, annaId);
    // il profilo ha ancora il nome di base («Giocatore»): il nome scritto al tavolo dal telefono non va sul profilo
    const chiesto = await siediti(tablet, 'Anna');
    passo(`tablet: la pagina ${chiesto ? 'ha chiesto' : 'non ha chiesto'} il nome (profilo: ${(await righe(sql`SELECT display_name FROM profiles WHERE user_id = ${annaId}`))[0]?.display_name})`);
    const s = await aspetta('tablet', c, (x) => x.me?.capo && x.table.game, 8000, 'capotavola al tavolo nuovo');
    assert.equal(s.me.name, 'Anna');
    assert.equal(s.table.game, 'briscola');
    await foto(tablet, '02d-tablet-anna-tavolo-nuovo');
    // lo lascia (tavolo vuoto): «Lascia il tavolo»
    await tablet.click('.salotto-testa [data-act="esci"]');
    await tablet.waitForURL(/#\/(gioca|giochi|gioco\/briscola)?$/, { timeout: 5000 }).catch(() => {});
  });

  await percorso(9, 'Capotavola che cade per più di 60 s: il ruolo passa e torna; poi Anna riprende il posto dal tablet', async () => {
    await invia(anna, code, { t: 'ancora' });
    for (const chi of ['anna', 'bruno', 'carla']) await aspetta(chi, code, (x) => x.table.phase === 'partita' && x.view && x.me?.seat != null, 10000, 'seconda partita');
    for (const chi of ['anna', 'bruno', 'carla']) sedili[chi] = ultimo(chi, code).me.seat;
    for (const lista of ricevuti.values()) for (const m of lista) if (m.url.includes(`/api/tavoli/${code}/ws`)) m.dopoFine = true;   // la prima partita è chiusa
    const annaPrima = ultimo('anna', code);
    const posto = annaPrima.me.seat;
    await anna.close();
    const t0 = Date.now();
    await aspetta('bruno', code, (x) => x.table.members.find((m) => m.name === 'Anna')?.on === false);
    await foto(bruno, '09a-bruno-anna-scollegata');
    const passato = await aspetta('bruno', code, (x) => !x.table.members.find((m) => m.name === 'Anna').capo, TABLE_LIMITS.capoAwayMs + 15000, 'passaggio del capotavola');
    const dopo = Date.now() - t0;
    const nuovo = passato.table.members.find((m) => m.capo);
    passo(`dopo ${Math.round(dopo / 1000)} s il capotavola è ${nuovo?.name}`);
    assert.ok(dopo >= TABLE_LIMITS.capoAwayMs - 1000, 'non prima dei 60 s');
    assert.ok(['Bruno', 'Carla'].includes(nuovo?.name));
    await foto(bruno, '09b-bruno-capotavola-dopo-60s');
    // Anna torna dal suo telefono: torna capotavola
    anna = await pagina(annaCtx);
    await anna.goto(`${SITO}/#/t/${code}`);
    const s = await aspetta('anna', code, (x) => x.me?.capo && x.view, 8000, 'Anna di nuovo capotavola');
    assert.equal(s.me.seat, posto);
    assert.deepEqual([...s.view.hand].sort(), [...maniServer(code)[posto]].sort());
    await aspetta('bruno', code, (x) => x.table.members.find((m) => m.name === 'Anna').capo);
    await anna.waitForSelector('.tel');
    await foto(anna, '09c-anna-tornata-capotavola');
    // il telefono di Anna si spegne; dal tablet, con lo stesso account, riprende il posto senza codice del posto
    const membri = ultimo('bruno', code).table.members.length;
    await anna.close();
    await aspetta('bruno', code, (x) => x.table.members.find((m) => m.name === 'Anna')?.on === false);
    await entraColCodice(tablet, code);
    const t = await aspetta('tablet', code, (x) => x.me?.seat != null && x.view, 8000, 'Anna dal tablet');
    assert.equal(t.me.seat, posto, 'il suo posto');
    assert.equal(t.me.capo, true, 'capotavola');
    assert.deepEqual([...t.view.hand].sort(), [...maniServer(code)[posto]].sort(), 'le sue carte');
    assert.equal(ultimo('bruno', code).table.members.length, membri, 'nessun giocatore nuovo al tavolo');
    await tablet.waitForSelector('.tel');
    await foto(tablet, '09d-tablet-anna-riprende-il-posto');
    sedili.tablet = posto;
    controllaMani(code, sedili); assert.deepEqual(violazioni, []);
    // il tablet si chiude e torna il telefono: di nuovo il suo posto
    await tablet.close();
    anna = await pagina(annaCtx);
    await anna.goto(`${SITO}/#/t/${code}`);
    const a = await aspetta('anna', code, (x) => x.me?.seat === posto && x.view, 8000, 'Anna di nuovo dal telefono');
    assert.equal(a.me.capo, true);
    await foto(anna, '09e-anna-di-nuovo-dal-telefono');
  });

  await percorso('11c', 'Non autorizzati: intestazioni finte dal client (x-desco-utente) non danno l\'account né il posto di Anna', async () => {
    // POST /api/tavoli con le intestazioni che mette solo il Worker
    for (const h of [{ 'x-desco-utente': annaId, 'x-desco-sessione': 'finta' }, { 'x-desco-proprietario': annaId }, { 'x-tavolata-utente': annaId }]){
      const r = await fetchVero(`${SITO}/api/tavoli`, { method: 'POST', headers: { origin: SITO, 'content-type': 'application/json', ...h }, body: '{"modo":"amici"}' });
      assert.equal(r.status, 401, JSON.stringify(h));
    }
    // il telefono di Anna è spento: un collegamento con le intestazioni finte non riprende il suo posto
    const posto = sedili.anna;
    await anna.close();
    await aspetta('bruno', code, (x) => x.table.members.find((m) => m.name === 'Anna')?.on === false);
    const ws = new WebSocket(`${SITO.replace('http', 'ws')}/api/tavoli/${code}/ws?role=p`, { origin: SITO, headers: { 'x-desco-utente': annaId, 'x-desco-sessione': 'finta', 'x-desco-proprietario': annaId } });
    const got = [];
    ws.on('message', (d) => got.push(JSON.parse(d.toString())));
    await new Promise((ok, no) => { ws.on('open', ok); ws.on('error', no); });
    ws.send(JSON.stringify({ t: 'ciao', name: 'Anna', key: 'f'.repeat(32) }));
    await new Promise((ok) => setTimeout(ok, 800));
    const s = got.filter((m) => m.t === 'stato').at(-1);
    assert.ok(s, 'stato ricevuto');
    assert.notEqual(s.me?.seat, posto, 'non prende il posto di Anna');
    assert.equal(s.view?.hand, undefined, 'nessuna mano');
    assert.ok(!s.me?.capo, 'non è capotavola');
    const conn = [...srv.tables.get(code).conns].find((c) => c.ws && c.att.id === s.me?.id);
    assert.equal(conn?.att.utente, undefined, 'nessun account sul collegamento');
    ws.terminate();
    anna = await pagina(annaCtx);
    await anna.goto(`${SITO}/#/t/${code}`);
    await aspetta('anna', code, (x) => x.me?.seat === posto && x.me.capo, 8000);
  });

  await percorso('10b', 'Lasciare la partita e rientrare (Carla: «Lascia la partita», poi il codice)', async () => {
    const prima = ultimo('carla', code);
    await carla.waitForSelector('.tel-menu[data-act="menu-tavolo"]');
    await carla.click('.tel-menu[data-act="menu-tavolo"]');
    await carla.click('#menu-tavolo [data-act="lascia-partita"]');
    await carla.waitForSelector('#conferma[open] [data-act="conferma-si"]');
    await foto(carla, '10d-carla-lascia-la-partita');
    await carla.click('#conferma[open] [data-act="conferma-si"]');
    await carla.waitForURL(/#\/$/, { timeout: 5000 });
    const s = await aspetta('anna', code, (x) => x.table.phase !== 'partita' || x.table.members.find((m) => m.id === prima.me.id)?.via, 8000, 'la partita dopo che Carla lascia');
    passo(`dopo che Carla lascia: fase ${s.table.phase}`);
    await foto(anna, '10e-anna-dopo-che-carla-lascia');
    // il computer gioca al suo posto fino alla fine: lei rientra con il codice e aspetta la partita dopo
    await entraColCodice(carla, code);
    await carla.waitForFunction(() => /Partita in corso/.test(document.body.textContent), null, { timeout: 8000 });
    assert.equal(ultimo('carla', code)?.me ?? null, null, 'in questa partita non si siede più');
    await foto(carla, '10f-carla-aspetta-la-prossima');
    const mosse = await giocaFinoAllaFine(code, { anna, bruno });
    passo(`la partita finisce (${mosse} mosse delle persone, il computer per Carla)`);
    const r = await aspetta('carla', code, (x) => !!x.me && x.table.phase !== 'partita', 15000, 'Carla di nuovo al tavolo');
    passo(`Carla rientra: id ${r.me.id} (prima ${prima.me.id}), fase ${r.table.phase}`);
    await foto(carla, '10g-carla-di-nuovo-al-tavolo');
  });

  await percorso('11d', 'Non autorizzati: un secondo giocatore al tavolo da solo di un ospite (tavolo-solo)', async () => {
    const dCtx = await contesto(TELEFONO, 'dario'); const dario = await pagina(dCtx);
    await dario.goto(SITO);
    await dario.click('.inizio .tutti-giochi[href="#/gioca"]');
    await dario.click('.catalogo [data-apri="scopa"]');
    await dario.click('#foglio-modi [data-act="modo-gioco"][data-modo="computer"]');
    await dario.waitForURL(/#\/t\/[A-Z]{5}$/, { timeout: 8000 });
    const c = codiceDi(dario);
    assert.equal(tavolo(c).solo, true, 'tavolo da solo');
    assert.equal(tavolo(c).proprietario, undefined);
    await siediti(dario, 'Dario');
    const s = await aspetta('dario', c, (x) => x.me?.name === 'Dario');
    assert.equal(s.table.solo, true);
    await dario.waitForSelector('.salotto-tavolo');
    assert.equal(await dario.locator('[data-act="invita"]').count(), 0, 'niente «Invita»');
    await foto(dario, '11d-dario-tavolo-da-solo');
    await entraColCodice(bruno, c);
    await bruno.waitForFunction(() => /Tavolo da soli/.test(document.body.textContent), null, { timeout: 8000 });
    const e = await aspettaMsg('bruno', (d) => d.t === 'errore' && d.code === 'tavolo-solo');
    passo(`il tavolo da solo risponde: ${e.code} «${e.msg}»`);
    assert.equal(tavolo(c).members.filter((m) => !m.bot).length, 1, 'Bruno non si è seduto');
    await foto(bruno, '11d-bruno-rifiutato-tavolo-da-solo');
    await dCtx.close();
  });

  await percorso('11e', 'Non autorizzati: troppi codici della TV sbagliati (tv-tentativi)', async () => {
    const codici = [];
    for (let i = 0; i < TABLE_LIMITS.collegaTentativi + 1; i++){
      const n = (ricevuti.get('anna') || []).length;
      await invia(anna, code, { t: 'collega-tv', schermo: 'ZZZZ' });
      for (let k = 0; k < 100 && (ricevuti.get('anna') || []).slice(n).every((m) => m.d.t !== 'errore'); k++) await new Promise((ok) => setTimeout(ok, 20));
      codici.push((ricevuti.get('anna') || []).slice(n).find((m) => m.d.t === 'errore')?.d.code);
    }
    passo(`risposte: ${codici.join(' ')}`);
    assert.equal(codici.at(-1), 'tv-tentativi');
    assert.ok(codici.slice(0, TABLE_LIMITS.collegaTentativi - 1).every((x) => x === 'tv-codice'));
    await foto(anna, '11e-anna-troppi-codici');
  });

  await percorso('D', 'G27 6 · Profilo: i dati e le preferenze (Anna dal tablet)', async () => {
    if (tablet.isClosed()) tablet = await pagina(tabletCtx);   // il percorso 9 chiude la pagina del tablet, non il suo contesto
    await tablet.goto(`${SITO}/#/`);
    // velocità (Sergio, 19/12/2026: il profilo ci metteva 3 secondi): a pagina riaperta /api/stato e /api/io partono una
    // volta sola, da apps/public/presto.js, e i progressi arrivano prima che si tocchi il profilo
    const chieste = [];
    const ascolta = (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) chieste.push(u.pathname); };
    tablet.on('request', ascolta);
    await tablet.reload();
    await tablet.waitForSelector('.tondo-profilo[href="#/profilo"]');
    for (let i = 0; i < 50 && !chieste.includes('/api/io/progressi'); i++) await tablet.waitForTimeout(100);
    tablet.off('request', ascolta);
    chieste.splice(0, chieste.indexOf('/api/stato'));   // prima ci può essere una domanda della pagina che si chiude
    assert.deepEqual(['/api/stato', '/api/io', '/api/io/progressi'].map((x) => chieste.filter((y) => y === x).length), [1, 1, 1], `una domanda per tipo: ${chieste.join(' ')}`);
    assert.equal(await tablet.getAttribute('.tondo-profilo', 'aria-label'), 'Profilo', 'da entrati, l\'icona porta al «Profilo»');
    const t0 = Date.now();
    await tablet.click('.tondo-profilo');
    await tablet.waitForURL(/#\/profilo$/);
    await tablet.waitForSelector('.conto-chi');
    const ms = Date.now() - t0;
    assert.ok(ms < 1000, `il profilo si apre subito (${ms} ms)`);
    console.log(`   profilo aperto in ${ms} ms; domande all'apertura: ${chieste.join(' ')}`);
    assert.match(await tablet.textContent('.conto-chi'), /Anna Rossi[\s\S]*anna@esempio\.it/);
    assert.equal(await tablet.locator('.conto-banner').count(), 0, 'email confermata: niente promemoria');
    await foto(tablet, 'D1-profilo', { intera: true });
    // toccando l'animale si cambia (Sergio, 19/12/2026): «Il tuo animale», un tocco sul gufo, «Salva», di nuovo nel profilo
    await tablet.click('.conto-cambia-animale');
    await tablet.waitForURL(/#\/profilo\/animale$/);
    await tablet.waitForSelector('[data-form="conto-animale"]');
    await tablet.click('[data-form="conto-animale"] [data-act="animale"][data-id="gufo"]');
    await foto(tablet, 'D1b-il-tuo-animale', { intera: true });
    await tablet.click('[data-form="conto-animale"] button[type="submit"]');
    await tablet.waitForURL(/#\/profilo$/);
    await tablet.waitForSelector('.conto-avviso');
    assert.match(await tablet.textContent('.conto-avviso'), /Animale salvato\./);
    assert.equal((await righe(sql`SELECT avatar FROM profiles WHERE user_id = ${annaId}`))[0].avatar, 'gufo');
    await foto(tablet, 'D1c-animale-salvato');
    await tablet.click('a[href="#/profilo/dati"]');
    await tablet.waitForSelector('[data-form="conto-dati"]');
    assert.equal(await tablet.inputValue('#conto-citta'), 'Bari');
    await tablet.fill('#conto-citta', 'Lecce');
    await foto(tablet, 'D2-i-tuoi-dati', { intera: true });
    await tablet.click('[data-form="conto-dati"] button[type="submit"]');
    await tablet.waitForURL(/#\/profilo$/);
    await tablet.waitForSelector('.conto-avviso');
    assert.match(await tablet.textContent('.conto-avviso'), /Dati salvati\./);
    assert.equal((await righe(sql`SELECT city FROM users WHERE id = ${annaId}`))[0].city, 'Lecce');
    // preferenze: le novità via email si spengono
    await tablet.click('a[href="#/profilo/preferenze"]');
    await tablet.waitForSelector('[data-form="conto-profilo"]');
    await foto(tablet, 'D3-preferenze', { intera: true });
    await tablet.uncheck('[data-form="conto-profilo"] input[name="marketing"]');
    await tablet.click('[data-form="conto-profilo"] button[type="submit"]');
    await tablet.waitForURL(/#\/profilo$/);
    const mk = await righe(sql`SELECT count(*)::int AS n FROM consents WHERE user_id = ${annaId} AND kind = 'marketing' AND withdrawn_at IS NULL`);
    assert.equal(mk[0].n, 0, 'le novità sono spente');
    await tablet.click('a[href="#/profilo/email"]');
    await tablet.waitForSelector('[data-form="conto-email"]');
    await foto(tablet, 'D4-email');
    await tablet.goto(`${SITO}/#/profilo/password`);
    await tablet.waitForSelector('[data-form="conto-cambia"]');
    await foto(tablet, 'D5-password');
  });

  await percorso('F', 'G27 7 · Esci e accedi di nuovo (Anna dal tablet): si torna dove si era', async () => {
    await tablet.goto(`${SITO}/#/profilo`);
    await tablet.waitForSelector('[data-act="conto-esci"]');
    await tablet.click('[data-act="conto-esci"]');
    await tablet.waitForURL(/#\/$/);
    await tablet.waitForFunction(() => document.querySelector('.tondo-profilo')?.getAttribute('href') === '#/accedi');
    await foto(tablet, 'F1-uscita');
    const io = await tablet.evaluate(async () => (await fetch('/api/io')).status);
    assert.equal(io, 401, 'fuori davvero');
    // da una pagina qualunque (la scheda della Scopa) ad «Accedi»: dopo l'entrata si torna lì
    await tablet.goto(`${SITO}/#/gioco/scopa`);
    await tablet.waitForTimeout(300);
    await tablet.goto(`${SITO}/#/accedi`);
    await accedi(tablet, 'anna@esempio.it');
    await tablet.waitForURL(/#\/gioco\/scopa$/, { timeout: 10000 });
    await tablet.goto(`${SITO}/#/`);
    await tablet.waitForFunction(() => document.querySelector('.tondo-profilo')?.getAttribute('href') === '#/profilo');
    await foto(tablet, 'F2-di-nuovo-dentro');
  });

  await percorso('P', 'G27 4 · Password dimenticata (Anna da un altro telefono, email confermata: i dati restano): il link, la password nuova, gli altri dispositivi fuori', async () => {
    const c2Ctx = await contesto(TELEFONO, 'anna2'); const c2 = await pagina(c2Ctx);
    await c2.goto(`${SITO}/#/accedi`);
    await c2.click('a[href="#/password-dimenticata"]');
    await c2.waitForSelector('[data-form="conto-dimenticata"]');
    await c2.fill('[data-form="conto-dimenticata"] #conto-email', 'anna@esempio.it');
    const prima = postaInviata.length;
    await c2.click('[data-form="conto-dimenticata"] button[type="submit"]');
    await c2.waitForSelector('[data-act="conto-dimenticata-ancora"]');
    assert.match(await c2.textContent('.conto-avviso'), /Se c’è un account con anna@esempio\.it, tra poco ti arriva un’email/);
    await foto(c2, 'P1-link-mandato');
    // un'email che non ha account riceve la stessa risposta e nessuna email
    const nessuno = await c2.evaluate(async () => (await fetch('/api/auth/request-password-reset', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'nessuno@esempio.it' }) })).status);
    assert.equal(nessuno, 200);
    const link = await linkMandatoA('anna@esempio.it', prima, 'nuova-password');
    assert.ok(!postaInviata.slice(prima).some((m) => m.a === 'nessuno@esempio.it'), 'nessuna email a chi non ha un account');
    await c2.goto(link.replace(/^https?:\/\/[^/]+/, SITO));
    await c2.waitForSelector('[data-form="conto-nuova"]');
    await c2.fill('[data-form="conto-nuova"] #conto-password', 'la mia password nuova');
    await c2.fill('[data-form="conto-nuova"] #conto-conferma', 'la mia password nuova');
    await foto(c2, 'P2-nuova-password');
    await c2.click('[data-form="conto-nuova"] button[type="submit"]');
    await c2.waitForURL(/#\/accedi$/);
    assert.match(await c2.textContent('.conto-avviso'), /Password salvata\. Ora accedi con quella nuova\./);
    await foto(c2, 'P3-password-salvata');
    // il tablet di Anna con la sessione di prima è fuori
    const vecchia = await tablet.evaluate(async () => (await fetch('/api/io')).status);
    assert.equal(vecchia, 401, 'le altre sessioni sono chiuse');
    await accedi(c2, 'anna@esempio.it', PASSWORD);
    await c2.waitForSelector('[data-form="conto-accedi"] .errore:not([hidden])');
    await accedi(c2, 'anna@esempio.it', 'la mia password nuova');
    await c2.waitForFunction(() => document.querySelector('.tondo-profilo')?.getAttribute('href') === '#/profilo', null, { timeout: 10000 });
    const [u] = await righe(sql`SELECT last_name, city, email_verified FROM users WHERE id = ${annaId}`);
    assert.deepEqual(u, { last_name: 'Rossi', city: 'Lecce', email_verified: true }, 'email confermata: la password nuova non tocca i dati');
    // il link si usa una volta sola
    await c2.goto(`${SITO}/#/`);
    await c2.goto(link.replace(/^https?:\/\/[^/]+/, SITO));
    await c2.waitForSelector('[data-form="conto-nuova"]');
    await c2.fill('[data-form="conto-nuova"] #conto-password', 'un altra password ancora');
    await c2.fill('[data-form="conto-nuova"] #conto-conferma', 'un altra password ancora');
    await c2.click('[data-form="conto-nuova"] button[type="submit"]');
    await c2.waitForSelector('[data-form="conto-nuova"] .errore:not([hidden])');
    assert.match(await c2.textContent('[data-form="conto-nuova"] .errore'), /non vale più/);
    await c2Ctx.close();
  });

  await percorso('T', 'G27 10 · La TV non mostra mai Accedi, Registrati o il Profilo', async () => {
    const t2Ctx = await contesto(TV, 'tv3'); const t2 = await pagina(t2Ctx);
    await t2.goto(SITO);
    await t2.waitForSelector('.inizio');
    assert.equal(await t2.getAttribute('.tondo-profilo', 'href'), '#/cammino', 'sulla TV l\'icona del profilo non porta ad «Accedi»');
    await foto(t2, 'T1-tv-inizio');
    for (const via of ['accedi', 'registrati', 'profilo', 'password-dimenticata', 'account']){
      await t2.goto(`${SITO}/#/${via}`);
      await t2.waitForSelector('.conto-perche');
      assert.match(await t2.textContent('.conto-perche'), /Sulla TV non serve un account\./, via);
      assert.equal(await t2.locator('form, input[type="password"]').count(), 0, via);
    }
    await foto(t2, 'T2-tv-niente-accesso');
    await t2Ctx.close();
  });

  await percorso(4, 'G27 · Google e Apple (fornitori finti, solo i loro server), con «Completa i dati»', async () => {
    // tutte le pagine della prova escono dallo stesso indirizzo (127.0.0.1): dopo i percorsi di prima il limite delle
    // rotte sensibili (10 al minuto per indirizzo) è pieno. Si aspetta che passi il minuto (nel sito ognuno ha il suo)
    if (!SOLO) await new Promise((ok) => setTimeout(ok, 61_000));
    // Google: la pagina di Google è finta (torna subito al sito con code e state), lo scambio del codice anche
    const eCtx = await contesto(TELEFONO, 'elena'); const elena = await pagina(eCtx);
    await eCtx.route('https://accounts.google.com/**', (r) => {
      const u = new URL(r.request().url());
      return r.fulfill({ status: 302, headers: { location: `${SITO}/api/auth/callback/google?code=codice-google&state=${encodeURIComponent(u.searchParams.get('state'))}` } });
    });
    esterni.prossimo.google = { sub: 'g-elena-1', email: 'elena@esempio.it', email_verified: true, given_name: 'Elena', name: 'Elena Rossi' };
    await elena.goto(SITO);
    await elena.click('.inizio .tutti-giochi[href="#/gioca"]');
    await elena.click('.catalogo [data-apri="scopa"]');
    await elena.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
    await elena.waitForSelector('[data-act="conto-google"]');
    await elena.click('[data-act="conto-google"]');
    await elena.waitForSelector('[data-form="conto-completa"]', { timeout: 10000 }).catch(async (e) => { await foto(elena, '04x-google-errore'); console.log('elena è su', elena.url(), (await elena.textContent('body')).slice(0, 300)); throw e; });
    assert.equal(await elena.inputValue('[data-form="conto-completa"] #conto-nome'), 'Elena', 'il nome arriva da Google');
    await completa(elena, { nome: 'Elena', cognome: 'Neri', nascita: '1995-02-14', nazionalita: 'IT', citta: 'Napoli' }, { prefisso: '04a-google' });
    await elena.waitForURL(/#\/t\/[A-Z]{5}$/, { timeout: 10000 });
    const ce = codiceDi(elena);
    assert.equal(tavolo(ce).proprietario, await idDi('elena@esempio.it'), 'tavolo con gli amici aperto con l\'account Google');
    await siediti(elena, 'Elena');
    await aspetta('elena', ce, (x) => x.me?.capo);
    await foto(elena, '04b-google-tavolo-aperto');
    await eCtx.close();
    // Apple: torna con un modulo in POST da appleid.apple.com (form_post), senza i cookie del sito
    const fCtx = await contesto(TELEFONO, 'franco'); const franco = await pagina(fCtx);
    await fCtx.route('https://appleid.apple.com/**', (r) => {
      const u = new URL(r.request().url());
      const st = u.searchParams.get('state');
      return r.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><meta name="referrer" content="unsafe-url"><form id="f" method="post" action="${SITO}/api/auth/callback/apple"><input name="code" value="codice-apple"><input name="state" value="${st}"><input name="user" value='{"name":{"firstName":"Franco","lastName":"Bianchi"}}'></form><script>document.getElementById('f').submit()</script>` });
    });
    esterni.prossimo.apple = { sub: 'a-franco-1', email: 'franco@esempio.it', email_verified: 'true' };
    await franco.goto(`${SITO}/#/accedi`);
    await franco.waitForSelector('[data-act="conto-apple"]');
    await franco.click('[data-act="conto-apple"]');
    await completa(franco, { nome: 'Franco', cognome: 'Bianchi', nascita: '1970-07-01', nazionalita: 'CH', citta: 'Lugano' });
    await franco.waitForSelector('.conto-chi', { timeout: 10000 });
    const [fr] = await righe(sql`SELECT name, last_name FROM users WHERE email = 'franco@esempio.it'`);
    assert.deepEqual(fr, { name: 'Franco', last_name: 'Bianchi' });
    assert.ok(await idDi('franco@esempio.it'), 'account Apple');
    await foto(franco, '04c-apple-dentro');
    await fCtx.close();
  });

  assert.deepEqual(violazioni, []);
  const scritti = errori.filter((e) => !/tv3|tv2/.test(e));
  if (scritti.length) console.log('errori nelle pagine:\n  ' + scritti.join('\n  '));
} finally {
  console.log('\n--- riepilogo');
  for (const e of esiti) console.log(`${String(e.n).padEnd(4)} ${e.esito.padEnd(10)} ${e.nome}`);
  console.log(`schermate (${schermate.length}) in ${OUT}`);
  if (errori.length) console.log(`errori delle pagine: ${errori.length}\n  ${errori.slice(0, 20).join('\n  ')}`);
  if (registroServer.length) console.log(`registro del server (ultime righe):\n  ${registroServer.slice(-15).join('\n  ')}`);
  await browser.close().catch(() => {});
  await srv.close().catch(() => {});
  globalThis.fetch = fetchVero;
  await db.chiudi().catch((e) => console.error(e));
  await cluster.ferma().catch((e) => console.error(e));
}
process.exit(esiti.every((e) => e.esito !== 'NON PASSA') ? 0 : 1);
