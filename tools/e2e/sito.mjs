// Il sito visto da chi arriva (22/12/2026, giochi di Natale in prima pagina): ogni indirizzo, ogni collegamento, i
// quattro percorsi dei visitatori e la larghezza delle pagine, nel browser vero con la build di dist/.
//   uso: npm run build && node tools/e2e/sito.mjs        (circa un minuto; schermate in tools/e2e/out/sito-*.png)
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { PERCORSI, GUIDA, percorsoGioco } from '../../games/indirizzi.js';
import { CATALOG, giochiDi } from '../../games/catalog.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = new URL('./out/', import.meta.url).pathname; mkdirSync(OUT, { recursive: true });
const FESTE = '2026-12-22T17:00:00+01:00', DOPO = '2027-01-20T17:00:00+01:00';
const srv = await startDevServer({ port: 0 }), base = srv.url.replace(/\/$/, '');
const b = await pw.chromium.launch();
const errori = [];
/** Una persona nuova: telefono (o altra misura), con la scelta dei cookie già fatta e la data voluta. */
async function persona({ w = 390, h = 844, giorno = FESTE, cammino = null, senzaProgramma = false } = {}){
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 1100, hasTouch: w < 1100, locale: 'it-IT', serviceWorkers: 'block' });
  await c.addInitScript((k) => { if (!location.protocol.startsWith('http')) return; if (!localStorage.getItem('desco.consenso')) localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', quando: Date.now() })); if (k) localStorage.setItem('desco.cammino', k); }, cammino);
  const p = await c.newPage();
  await p.clock.setFixedTime(new Date(giorno));
  p.on('pageerror', (e) => errori.push(`${p.url()}: ${e.message}`));
  await p.route(/\/api\/(stato|io)/, (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));   // account spenti, come nello sviluppo
  if (senzaProgramma) await p.route('**/assets/*.js', (r) => r.abort());
  return p;
}
const vai = async (p, dove) => { await p.goto('about:blank'); await p.goto(base + dove); await p.waitForSelector('.pagina, .tel', { timeout: 8000 }).catch(async (e) => { throw new Error(`${dove}: ${e.message.split('\n')[0]} · ${(await p.innerHTML('#app')).slice(0, 200)}`); }); };
// SOLO='chi non conosce' lancia soltanto le prove con quelle parole nel nome
const passo = async (nome, fa) => { if (process.env.SOLO && !nome.includes(process.env.SOLO)) return; const t = Date.now(); await fa(); console.log(`✓ ${nome} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };
const a = async (list, quanti, fa) => { const coda = [...list]; await Promise.all(Array.from({ length: quanti }, async () => { while (coda.length) await fa(coda.shift()); })); };

try {
  await passo(`${PERCORSI.length + 2} indirizzi: rispondono e si leggono anche prima che parta il programma`, async () => {
    await a(['/', GUIDA, ...PERCORSI], 4, async (dove) => {
      const p = await persona({ senzaProgramma: true });
      const r = await p.goto(base + dove);
      assert.equal(r.status(), 200, dove);
      assert.ok(await p.locator('h1').isVisible(), `${dove}: il titolo si vede`);
      const rotte = await p.$$eval('img', async (list) => { await Promise.all(list.map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })); return list.filter((i) => !i.naturalWidth).map((i) => i.src); });
      assert.deepEqual(rotte, [], `${dove}: immagini`);
      await p.context().close();
    });
  });

  const pagine = ['/', GUIDA, ...PERCORSI, '/#/gioca', '/#/gioca/soli', '/#/come', '/#/leghe', '/#/entra', '/#/cammino', '/#/mazzo', '/#/gioco/cucu/regole', '/#/testi/termini', '/#/testi/privacy'];
  await passo('tutti i collegamenti di tutte le pagine portano a una pagina vera', async () => {
    const trovati = new Set();
    await a(pagine, 4, async (dove) => { const p = await persona(); await vai(p, dove); for (const h of await p.$$eval('a[href]', (l) => l.map((x) => x.getAttribute('href')))) trovati.add(h); await p.context().close(); });
    // «Gioca ora» e «Altri giochi di Natale» (data-salta) restano sull'Inizio: la sezione deve esserci
    const salti = [...trovati].filter((h) => /^#[^/]/.test(h)); { const p = await persona(); await vai(p, '/'); for (const h of salti) assert.ok(await p.locator(h).count(), `${h}: la sezione non c'è`); await p.context().close(); }
    const interni = [...trovati].filter((h) => !salti.includes(h)).filter((h) => !/^(https?|mailto):/.test(h));
    await a(interni, 4, async (h) => {
      const p = await persona(); await vai(p, h.startsWith('#') ? `/${h}` : h);
      assert.ok(h === '#/' || h === '/en/' || !(await p.locator('.pagina.inizio').count()), `${h} finisce sull'Inizio: la pagina non c'è`);
      await p.context().close();
    });
    // fuori dal sito: i documenti di Iubenda e le fonti delle regole, sempre in https (non si aprono: qui non c'è rete)
    for (const h of trovati) if (/^http/.test(h)) assert.match(h, /^https:\/\//, h);
    console.log(`  ${interni.length} collegamenti diversi`);
  });

  await passo('nessuna pagina più larga dello schermo, da 320 a 1920 px', async () => {
    await a([[320, 568], [360, 640], [390, 844], [820, 1180], [1366, 768], [1920, 1080]], 3, async ([w, h]) => {
      const p = await persona({ w, h });
      for (const dove of ['/', '/natale', '/tombola', '/mercante-in-fiera', '/briscola', '/burraco', '/#/gioca', '/#/come', '/#/leghe', '/#/entra']){
        await vai(p, dove); await p.waitForTimeout(320);   // l'entrata della pagina è finita
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${dove} a ${w} px`);
        const fuori = await p.$$eval('header a, header button, main > * a, main > * button', (l) => l.filter((x) => x.getClientRects().length && !x.closest('.striscia-fila, .filtri, .solo-voce')).filter((x) => { const r = x.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((x) => x.getAttribute('aria-label') || x.textContent.trim().slice(0, 30)));
        assert.deepEqual(fuori, [], `${dove} a ${w} px: tagliati dal bordo`);
        const piccoli = w < 600 ? await p.$$eval('main a, main button', (l) => l.filter((x) => x.getClientRects().length && !x.closest('.piede-inizio, p, figcaption, .solo-voce')).filter((x) => { const r = x.getBoundingClientRect(); return r.height < 32 || r.width < 32; }).map((x) => x.textContent.trim().slice(0, 30))) : [];
        assert.deepEqual(piccoli, [], `${dove} a ${w} px: tocchi troppo piccoli`);
      }
      await vai(p, '/'); await p.waitForTimeout(320); await p.screenshot({ path: `${OUT}sito-inizio-${w}.png` });
      await p.context().close();
    });
  });

  await passo('A · chi arriva per la prima volta: i giochi di Natale nella prima schermata, «Gioca ora» scende alla lista e si gioca', async () => {
    const p = await persona({ w: 390, h: 844 }); await vai(p, '/');
    for (const sel of ['.eroe-feste h1', '.gioca-home', '.griglia-locandine .gioco >> nth=0']) assert.ok((await p.locator(sel).boundingBox()).y < 844, `${sel} senza scorrere`);
    const inCima = (id) => p.waitForFunction((x) => { const r = document.getElementById(x).getBoundingClientRect(); return r.top >= 0 && r.top < 80; }, id, { timeout: 3000 });
    assert.equal((await p.textContent('.gioca-home')).trim(), 'Gioca ora');
    await p.click('.gioca-home'); await inCima('natale'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}sito-gioca-ora.png` });
    await p.click('.altri-sotto a'); await inCima('altri-natale'); assert.equal(new URL(p.url()).pathname, '/');
    await p.click('#natale [data-game="tombola"]');
    await p.click('#foglio-modi [data-modo="computer"]');
    await p.waitForURL(/#\/t\/[A-Z]{5}$/);
    await p.fill('input[name="name"]', 'Anna'); await p.click('[data-form="nome"] button[type="submit"]');
    await p.waitForSelector('.salotto [data-act="via"]:not([disabled])'); await p.click('.salotto [data-act="via"]');
    await p.waitForSelector('.tel-gioco, .gioco-tombola');
    await p.context().close();
  });

  await passo('A · chi non conosce Desco: la testata, «Come si gioca» e la guida portano dove dicono, su telefono e computer', async () => {
    for (const [w, h] of [[390, 844], [1366, 768]]){
      const p = await persona({ w, h }); await vai(p, '/');
      for (const [sel, dove] of [['.collega-home', /#\/sulla-tv$/], ['.come-inizio .invito-tv', /#\/sulla-tv$/], ['.come-guida a', /#\/come$/], ...(w < 1100 ? [['.ho-codice', /#\/entra$/], ['.barra [aria-label="Guida"]', /#\/come$/]] : [])]){
        await vai(p, '/'); await p.click(sel); await p.waitForURL(dove); await p.waitForSelector('.pagina:not(.inizio)', { timeout: 3000 });
      }
      await vai(p, '/guida'); assert.equal((await p.textContent('h1')).trim(), 'Guida');
      for (const c of ['invita', 'gioco', 'telefono', 'partita', 'problemi', 'tv']){
        await p.click(`.gd-indice a[href="#/come/${c}"]`); await p.waitForURL(new RegExp(`#/come/${c}$`));
        await p.waitForFunction((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.top > -40 && r.top < innerHeight * .6; }, `guida-${c}`, { timeout: 3000 }).catch(() => { throw new Error(`${w}: la guida non scorre a ${c}`); });
        await p.evaluate(() => scrollTo(0, 0));
      }
      await p.click('#guida-problemi details summary, #guida-problemi [aria-expanded]');
      await p.getByText('stessa rete Wi‑Fi').first().waitFor();
      await p.locator('a.bt', { hasText: 'Inizia a giocare' }).click(); await p.waitForSelector('.catalogo');
      await p.context().close();
    }
  });

  await passo('B · con gli account accesi, chi arriva da un link legge subito che per aprire il tavolo serve un account', async () => {
    const p = await persona(); await p.unroute(/\/api\/(stato|io)/);
    // come il sito vero: gli account accesi, e la risposta su chi è entrato arriva dopo il primo tocco
    await p.route('**/api/stato*', (r) => r.fulfill({ json: { account: 'accesi', tavoli: 'account', accessi: ['password'] } }));
    await p.route('**/api/io', async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.fulfill({ status: 401, json: {} }); });
    await vai(p, '/cucu'); await p.click('[data-act="scegli-modo"]');
    await p.waitForFunction(() => /serve un account/.test(document.querySelector('#foglio-modi [data-modo="amici"] small')?.textContent), null, { timeout: 5000 });
    await p.context().close();
  });

  let codice = '';
  await passo('B · chi arriva da un Reel: il link apre il gioco, la barra perde la campagna, «Con gli amici» apre il tavolo', async () => {
    const p = await persona(); await vai(p, '/cucu?utm_source=instagram&utm_medium=social&utm_campaign=natale');
    assert.equal(await p.textContent('h1'), 'Cucù');
    assert.equal(new URL(p.url()).pathname + new URL(p.url()).search, '/cucu');
    await p.waitForFunction(() => /^Cucù online/.test(document.title));
    await p.click('[data-act="scegli-modo"]'); await p.click('#foglio-modi [data-modo="amici"]');
    await p.waitForURL(/#\/t\/[A-Z]{5}$/);
    await p.waitForURL((u) => u.pathname === '/', { timeout: 3000 });   // il tavolo sta sulla radice, non sotto /cucu
    codice = p.url().slice(-5);
    await p.fill('input[name="name"]', 'Bruno'); await p.click('[data-form="nome"] button[type="submit"]'); await p.waitForSelector('.salotto');
    // C · un amico con il codice
    const q = await persona(); await vai(q, '/'); await q.click('.ho-codice'); await q.fill('input[name="code"]', codice); await q.click('.entra-codice');
    await q.fill('input[name="name"]', 'Carla'); await q.click('[data-form="nome"] button[type="submit"]'); await q.waitForSelector('.salotto');
    await p.getByText('Carla').first().waitFor();
    await q.context().close(); await p.context().close();
  });

  await passo('«Come ti chiami?»: la scena del gioco in testa, e la freccia per tornare indietro si tocca', async () => {
    for (const w of [320, 360, 400, 1366]){
      const p = await persona({ w, h: 800 }); await vai(p, '/cucu');
      await p.click('[data-act="scegli-modo"]'); await p.click('#foglio-modi [data-modo="amici"]'); await p.waitForSelector('[data-form="nome"]');
      const m = await p.evaluate(() => { const f = document.querySelector('.salotto-testa .tondo-barra').getBoundingClientRect(), n = document.querySelector('.insegna .insegna-nome').getBoundingClientRect();
        const sopra = document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2); return { tocca: !!sopra?.closest('.tondo-barra'), stacco: Math.round(n.top - f.bottom) }; });
      assert.ok(m.tocca, `${w}: la freccia è coperta`); assert.ok(m.stacco >= 0, `${w}: il nome sta sulla freccia (${m.stacco})`);
      await p.click('.salotto-testa .tondo-barra', { timeout: 3000 });
      await p.context().close();
    }
  });

  await passo('indietro: da un gioco al catalogo con il filtro scelto, e da /tombola all\'Inizio', async () => {
    const p = await persona(); await vai(p, '/#/gioca'); await p.click('[data-f="due"]');
    assert.match(p.url(), /#\/gioca\/due$/); assert.equal(await p.textContent('h1'), 'Da giocare in due');
    await vai(p, '/tombola'); await p.click('.barra [aria-label="Indietro"]'); await p.waitForSelector('.catalogo');
    await p.waitForURL((u) => u.pathname === '/', { timeout: 3000 });
    await p.context().close();
  });

  await passo('D · chi torna: «Gioca ora» e la fila dei suoi giochi', async () => {
    const p = await persona({ cammino: JSON.stringify({ giochi: { scopa: 5, tombola: 2 }, vinteGiochi: { scopa: 2 } }) }); await vai(p, '/');
    assert.equal((await p.textContent('.gioca-home')).trim(), 'Gioca ora');
    assert.deepEqual(await p.$$eval('[data-fila="tuoi"] .gioco', (l) => l.map((x) => x.dataset.game)), ['scopa', 'tombola']);
    await p.screenshot({ path: `${OUT}sito-chi-torna.png` });
    await p.context().close();
  });

  await passo('fuori dalle feste: Desco e i Classici davanti, il Natale resta', async () => {
    const p = await persona({ giorno: DOPO }); await vai(p, '/');
    assert.equal(await p.textContent('h1'), 'La TV diventa il tavolo da gioco');
    assert.equal(await p.locator('.eroe-feste').count(), 0);
    await p.click('.gioca-home'); await p.waitForSelector('.catalogo'); await vai(p, '/');
    assert.ok(await p.evaluate(() => document.querySelector('[data-fila="classici"]').offsetTop < document.querySelector('#natale').offsetTop));
    await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}sito-gennaio.png` });
    await p.context().close();
  });

  await passo('un tocco su ogni locandina apre il foglio del suo gioco', async () => {
    const p = await persona(); await vai(p, '/');
    for (const g of giochiDi('natale').filter((x) => x.stato === 'gioca')){
      await p.click(`.griglia-locandine [data-apri="${g.id}"]`);
      await p.waitForSelector('#foglio-modi[open]');
      assert.ok((await p.textContent('#foglio-modi')).includes(g.name), g.id);
      await p.keyboard.press('Escape'); await p.waitForSelector('#foglio-modi[open]', { state: 'detached' }).catch(() => {});
    }
    await p.context().close();
  });
  assert.deepEqual(errori, [], 'errori nella pagina');
  assert.ok(CATALOG.every((g) => g.stato !== 'gioca' || PERCORSI.includes(percorsoGioco(g.id))));
  console.log('OK: il sito visto da chi arriva');
} finally { await b.close(); await srv.close?.(); }
process.exit(0);
