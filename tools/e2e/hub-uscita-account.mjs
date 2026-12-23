// Prova nel browser (L1) dell'uscita dal tavolo con l'account e con la pagina (Sergio, 23/12/2026: «dopo aver fatto
// logout ed essere uscito dalla pagina, mi faceva rimanere nella tavolata»). Account finti nella pagina, come in
// hub-account.mjs; tavolo vero del server di sviluppo. Sergio ha l'account, Bruno è un ospite.
//   1. Nel salotto: Sergio va al Profilo e tocca «Esci»: la domanda dice che lascia anche il tavolo; dopo il sì Bruno non
//      lo vede più e sulla pagina d'inizio di Sergio non c'è «Torna al tavolo».
//   2. In partita: lo stesso, il computer gioca al posto di Sergio e la striscia «Torna al tavolo» non c'è più.
//   3. Una ricarica della pagina non fa perdere il posto (al tavolo e dalla pagina d'inizio).
//   4. Chiudere la pagina: con l'account il browser chiede conferma, da ospite no; passato il tempo il posto si libera.
// Uso: node tools/e2e/hub-uscita-account.mjs (prima npm run build) · schermate in tools/e2e/out/uscita-account-*.png
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia, conScelta } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = (process.env.OUT || new URL('./out/', import.meta.url).pathname).replace(/\/?$/, '/');
await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const errori = [];
const json = (r, status, corpo) => r.fulfill({ status, contentType: 'application/json; charset=utf-8', body: JSON.stringify(corpo) });
const IO = { utente: { id: 'u1', email: 'sergio@esempio.it', emailVerificata: true, nome: 'Sergio', cognome: 'Rossi', nascita: '1990-05-04', sesso: 'maschio', nazionalita: 'IT', citta: 'Bari' },
  profilo: { nome: 'Sergio', avatar: 'volpe', lingua: 'it', fuso: 'Europe/Rome', visibilita: 'privato' }, preferenze: {}, consensiMancanti: [], datiMancanti: [], accessi: ['password'], ruoli: [], sessione: { scade: '2027-01-17T10:00:00.000Z' } };
async function telefono(nome, { account = false } = {}){
  const ctx = await conScelta(await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }));
  const chi = { dentro: account };
  if (account){
    await ctx.route('**/api/stato*', (r) => json(r, 200, { account: 'accesi', tavoli: 'account', accessi: ['password', 'google', 'microsoft'], turnstile: null, password: { min: 8, max: 128 } }));
    await ctx.route('**/api/io', (r) => (chi.dentro ? json(r, 200, IO) : json(r, 401, { errore: 'non-autenticato', messaggio: 'Per continuare devi accedere.' })));
    await ctx.route('**/api/io/progressi', (r) => json(r, 200, { xp: 120, livello: { livello: 2, dentro: 20, serve: 200 }, descoin: 540, traguardi: [], movimenti: [], ultimaPartita: null, sfida: { gioco: 'scopa', fatta: false } }));
    await ctx.route('**/api/io/ospite', (r) => json(r, 200, { partite: 0 }));
    await ctx.route('**/api/auth/sign-out', (r) => { chi.dentro = false; return json(r, 200, { success: true }); });
  }
  const p = await ctx.newPage();
  p.chi = chi;
  p.on('pageerror', (e) => errori.push(`${nome}: ${e.message}`));
  return p;
}
const foto = async (p, nome) => { await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}uscita-account-${nome}.png` }); };
const passo = (t) => console.log('·', t);
const nomi = (code) => srv.tables.get(code).table.members.filter((m) => !m.bot).map((m) => m.name);
const attendi = async (f, che, ms = 5000) => { const fine = Date.now() + ms; while (!f()){ if (Date.now() > fine) throw new Error(`non succede: ${che}`); await new Promise((r) => setTimeout(r, 50)); } };
async function siediti(p, nome){ await p.fill('input[name="name"]', nome); await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto'); }
async function tavolo({ via = false } = {}){
  const sergio = await telefono('Sergio', { account: true }), bruno = await telefono('Bruno');
  await sergio.goto(`${srv.url}/#/gioca`);
  await sergio.click('[data-apri="briscola"]'); await sergio.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await siediti(sergio, 'Sergio');
  const code = new URL(sergio.url()).hash.match(/^#\/t\/([A-Z]{5})$/)[1];
  await bruno.goto(`${srv.url}/#/t/${code}`); await siediti(bruno, 'Bruno');
  await attendi(() => nomi(code).length === 2, 'due persone al tavolo');
  if (via){
    await sergio.waitForSelector('.salotto [data-act="via"]:not([disabled])'); await sergio.click('.salotto [data-act="via"]');
    for (const p of [sergio, bruno]) await p.waitForSelector('.tel-mano [data-play]', { timeout: 15000 });
  }
  return { sergio, bruno, code, t: () => srv.tables.get(code).table };
}
/** Tocca «Esci» nel Profilo e, se c'è, conferma. */
async function esciDallAccount(p, nome){
  await p.evaluate(() => { location.hash = '#/profilo'; });
  await p.waitForSelector('[data-act="conto-esci"]');
  await p.click('[data-act="conto-esci"]');
  await p.waitForTimeout(500);
  const chiede = await p.locator('#conferma[open]').count();
  if (chiede){ await foto(p, `${nome}-domanda`); await p.click('#conferma [data-act="conferma-si"]'); }
  await p.waitForFunction(() => location.hash === '#/' || location.hash === '');
  await p.waitForSelector('.inizio'); await p.waitForTimeout(700);
  return !!chiede;
}
const PROVE = {
  async 'nel salotto, «Esci» dall’account libera il posto'(){
    const { sergio, bruno, code } = await tavolo();
    const chiede = await esciDallAccount(sergio, '1-salotto');
    await foto(sergio, '1-salotto-inizio'); await foto(bruno, '1-salotto-bruno');
    assert.deepEqual(nomi(code), ['Bruno'], 'Sergio è ancora al tavolo');
    assert.equal(await sergio.locator('.chip.torna').count(), 0, 'c’è ancora «Torna al tavolo»');
    assert.ok(chiede, 'la domanda prima di uscire');
  },
  async 'in partita, «Esci» dall’account lascia la partita'(){
    const { sergio, bruno, t } = await tavolo({ via: true });
    await esciDallAccount(sergio, '2-partita');
    await foto(sergio, '2-partita-inizio'); await foto(bruno, '2-partita-bruno');
    assert.equal(await sergio.locator('#torna-tavolo, .chip.torna').count(), 0, 'c’è ancora «Torna al tavolo»');
    // in due, con la Briscola: Bruno continua contro il computer
    assert.equal(t().phase, 'partita');
    assert.ok(t().members.find((m) => m.name === 'Sergio').via, 'Sergio è ancora seduto');
  },
  async 'una ricarica non fa perdere il posto: al tavolo e dalla pagina d’inizio'(){
    const { sergio, bruno, code, t } = await tavolo({ via: true });
    bruno.on('dialog', (d) => d.accept()); sergio.on('dialog', (d) => d.accept());
    await bruno.reload(); await bruno.waitForSelector('.tel-mano [data-play]', { timeout: 10000 });
    await scade(code);
    assert.ok(t().members.every((m) => !m.via), 'la ricarica al tavolo ha tolto il posto');
    await bruno.evaluate(() => { location.hash = '#/'; }); await bruno.waitForSelector('#torna-tavolo');
    await bruno.reload(); await bruno.waitForSelector('#torna-tavolo', { timeout: 10000 });
    await scade(code);
    assert.ok(t().members.every((m) => !m.via), 'la ricarica dalla pagina d’inizio ha tolto il posto');
    await bruno.click('#torna-tavolo'); await bruno.waitForSelector('.tel-mano [data-play]');
  },
  async 'chiudere la pagina: con l’account il browser chiede, da ospite no; dopo un minuto il posto è libero'(){
    const { sergio, bruno, code, t } = await tavolo();
    const chiudi = async (p, si) => {
      let domande = 0;
      p.on('dialog', async (d) => { if (d.type() === 'beforeunload') domande++; if (si) await d.accept(); else await d.dismiss(); });
      await p.close({ runBeforeUnload: true }); await new Promise((r) => setTimeout(r, 700));
      p.removeAllListeners('dialog');
      return domande;
    };
    assert.equal(await chiudi(sergio, false), 1, 'con l’account il browser chiede conferma');
    assert.ok(!sergio.isClosed()); assert.deepEqual(nomi(code), ['Sergio', 'Bruno']);
    const ctx = sergio.context();
    assert.equal(await chiudi(sergio, true), 1); assert.ok(sergio.isClosed());
    await attendi(() => Object.keys(t().chiuse || {}).length === 1, 'il tavolo sa che la pagina è chiusa');
    assert.deepEqual(nomi(code), ['Sergio', 'Bruno'], 'per un minuto il posto resta');
    await scade(code);
    await attendi(() => nomi(code).length === 1, 'il posto libero'); assert.deepEqual(nomi(code), ['Bruno']);
    // riaperta la pagina più tardi: niente «Torna al tavolo»
    const p = await ctx.newPage();
    await p.addInitScript(() => { const l = JSON.parse(localStorage.getItem('desco.tavoli') || '[]'); localStorage.setItem('desco.tavoli', JSON.stringify(l.map((x) => (x.chiuso ? { ...x, chiuso: x.chiuso - 60000 } : x)))); });
    await p.goto(`${srv.url}/#/`); await p.waitForSelector('.inizio'); await p.waitForTimeout(500);
    assert.equal(await p.locator('.chip.torna, #torna-tavolo').count(), 0, 'c’è ancora «Torna al tavolo»');
    assert.equal(await chiudi(bruno, true), 0, 'da ospite nessuna domanda');
  },
};
/** Fa passare il minuto: sposta indietro i segni delle pagine chiuse e fa riguardare il tavolo. */
async function scade(code){
  await new Promise((r) => setTimeout(r, 400));
  const t = srv.tables.get(code).table;
  for (const id of Object.keys(t.chiuse || {})) t.chiuse[id] -= 60_000;
  await fetch(`${srv.url}/api/tavoli/${code}/uscita`, { method: 'POST', headers: { origin: srv.url }, body: JSON.stringify({ key: 'nessuno'.repeat(4), quando: 'ora' }) });
  await new Promise((r) => setTimeout(r, 400));
}
let esito = 0;
// le prove hanno ognuna il suo tavolo e i suoi telefoni: insieme, per finire prima
await Promise.all(Object.entries(PROVE).map(async ([nome, f]) => {
  try { await f(); passo(`OK  ${nome}`); } catch (e){ esito = 1; passo(`NO  ${nome}: ${e.message.split('\n')[0]}`); }
}));
if (errori.length){ esito = 1; console.error(errori.join('\n')); }
await browser.close(); await srv.close?.();
process.exit(esito);
