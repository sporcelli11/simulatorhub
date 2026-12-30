// Prova nel browser del sito in inglese (docs/gaming-hub/inglese.md §7):
// 1. tutte le pagine di /en/ su telefono e computer (Inizio, catalogo, schede, regole, guida, account spenti e accesi,
//    profilo, leghe, classifiche, testi, TV che aspetta), con le parti chiuse aperte: nessuna parola italiana rimasta,
//    nessun testo rotto, nessun errore, niente che esce di lato;
// 2. la scelta della lingua: la striscia, il cambio a fondo pagina, il ricordo sul dispositivo, i link dei tavoli;
// 3. un tavolo misto: chi ospita gioca in inglese, un amico in italiano, la TV segue chi ospita anche quando cambia.
// 4. il Chromecast (ricevitore finto): parte in italiano, passa all'inglese nella stessa pagina e torna indietro.
// Uso: node tools/e2e/hub-inglese.mjs [pagine|lingua|misto|chromecast ...]   (prima npm run build). OUT=cartella per le schermate.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';
import { raccogli, testiDi, italiani } from './lib/caccia.mjs';
import { CATALOG } from '../../games/catalog.js';
import { COPPIE } from '../../games/indirizzi.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = process.env.OUT ? process.env.OUT.replace(/\/?$/, '/') : '';
if (OUT) await mkdir(OUT, { recursive: true });
const parti = process.argv.slice(2).length ? process.argv.slice(2) : ['pagine', 'lingua', 'misto', 'chromecast'];
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const guai = [];
const passo = (t) => console.log('·', t);
const TEL = { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true };
const PC = { viewport: { width: 1280, height: 800 } };
const TV = { viewport: { width: 1920, height: 1080 } };
async function pagina(opts, nome, lingua = 'en-GB'){
  const ctx = await browser.newContext({ locale: lingua, ...opts });
  await raccogli(ctx);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => guai.push(`${nome}: ${e.message}`));
  return p;
}
const foto = async (p, nome) => { if (OUT){ await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}${nome}.png` }); } };
const json = (r, status, corpo) => r.fulfill({ status, contentType: 'application/json; charset=utf-8', body: JSON.stringify(corpo) });

/** Gli account accesi e finti (le forme sono quelle di hub-account.mjs). */
async function accesi(ctx, dentro){
  const IO = { utente: { id: 'u1', email: 'anna@example.com', emailVerificata: !!dentro, nome: 'Anna', cognome: 'Rossi', nascita: '1990-05-04', sesso: 'femmina', nazionalita: 'GB', citta: 'Leeds' }, profilo: { nome: 'Anna', avatar: 'volpe', lingua: 'it', preferenze: {} },
    consensiMancanti: [], datiMancanti: [], accessi: ['password', 'google'], ruoli: [], sessione: { scade: '2027-01-17T10:00:00.000Z' } };
  await ctx.route('**/api/stato', (r) => json(r, 200, { account: 'accesi', tavoli: 'account', accessi: ['password', 'google', 'microsoft'], turnstile: null, password: { min: 8, max: 128 } }));
  await ctx.route('**/api/io', (r) => (dentro ? json(r, 200, IO) : json(r, 401, { errore: 'non-autenticato', messaggio: 'Per continuare devi accedere.' })));
  await ctx.route('**/api/io/progressi', (r) => json(r, 200, { xp: 120, livello: { livello: 2, dentro: 20, serve: 200 }, descoin: 540, traguardi: [], movimenti: [], ultimaPartita: null, sfida: { gioco: 'scopa', fatta: false } }));
  await ctx.route('**/api/io/profilo', (r) => json(r, 200, { profilo: IO.profilo }));
  await ctx.route('**/api/io/ospite', (r) => json(r, 200, { partite: 0 }));
  await ctx.route('**/api/auth/sign-in/email', (r) => json(r, 401, { errore: 'credenziali', messaggio: 'Email o password non corrette.' }));
  await ctx.route('**/api/auth/get-session', (r) => json(r, 200, { session: { id: 's1' }, user: { id: 'u1' } }));
  await ctx.route('**/api/auth/list-sessions', (r) => json(r, 200, [
    { id: 's1', token: 't1', createdAt: new Date().toISOString(), userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' },
    { id: 's2', token: 't2', createdAt: '2026-12-12T20:31:00.000Z', userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15' }]));
}
/** Apre tutto ciò che sulla pagina è chiuso: le parti che si aprono e le spiegazioni «i». */
async function apriTutto(p){
  await p.evaluate(() => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); });
  await p.evaluate(() => { document.querySelectorAll('[aria-expanded="false"]:not([data-act*="lingua"])').forEach((b) => b.click()); });
  await p.waitForTimeout(120);
}
async function visita(p, nome, indirizzi){
  for (const u of indirizzi){
    await p.goto('about:blank'); await p.goto(`${srv.url}${u}`);
    await p.waitForSelector('#app > *', { timeout: 8000 });
    await p.waitForTimeout(180);
    const err = await p.evaluate(() => ({ lang: document.documentElement.lang, largo: document.documentElement.scrollWidth - innerWidth }));
    if (err.lang !== 'en') guai.push(`${nome} ${u}: la pagina è in «${err.lang}»`);
    if (err.largo > 0) guai.push(`${nome} ${u}: esce di lato di ${err.largo} px`);
    await apriTutto(p);
    const testi = await testiDi(p); tutti.push(...testi.map((t) => [u, t]));
  }
}
const tutti = [];

try {
  if (parti.includes('pagine')){
    const vivi = CATALOG.filter((g) => g.stato === 'gioca').map((g) => g.id);
    const statici = COPPIE.map(([, en]) => en);
    const menu = ['/en/', '/en/#/gioca', '/en/#/gioca/natale', '/en/#/come', '/en/#/entra', '/en/#/mazzo', '/en/#/cammino', '/en/#/classifiche', '/en/#/sfida', '/en/#/sulla-tv', '/en/#/leghe', '/en/#/leghe/come/1', '/en/#/leghe/come/2', '/en/#/leghe/come/3', '/en/#/leghe/come/4', '/en/#/leghe/nuova', '/en/#/lega/ABCDEF', '/en/#/testi/privacy', '/en/#/testi/cookie', '/en/#/testi/termini', '/en/#/t/QQQQQ', '/en/#/tv/QQQQQ', '/en/#/gioco/boh'];
    const conti = ['/en/', '/en/#/accedi', '/en/#/registrati', '/en/#/password-dimenticata', '/en/#/nuova-password/x', '/en/#/conferma-email/x', '/en/#/classifiche', '/en/#/leghe'];
    const profilo = ['/en/', '/en/#/profilo', ...['dati', 'email', 'password', 'preferenze', 'animale', 'dispositivi', 'cancella'].map((x) => `/en/#/profilo/${x}`), '/en/#/cammino', '/en/#/classifiche', '/en/#/leghe/nuova'];
    const giro = async (opts, nome, indirizzi, conto) => { const p = await pagina(opts, nome); if (conto != null) await accesi(p.context(), conto); await visita(p, nome, indirizzi); await p.context().close(); };
    const meta = Math.ceil(vivi.length / 2), regole = vivi.flatMap((id) => [`/en/#/gioco/${id}`, `/en/#/gioco/${id}/regole`]);
    passo(`pagine: ${menu.length} del menu, ${statici.length} indirizzi, ${regole.length} fra schede e regole, account spenti e accesi`);
    await Promise.all([
      giro(TEL, 'telefono', menu), giro(PC, 'computer', menu), giro(TEL, 'telefono', statici),
      giro(TEL, 'telefono', regole.slice(0, meta * 2)), giro(TEL, 'telefono', regole.slice(meta * 2)),
      giro(TEL, 'telefono, account', conti, false), giro(TEL, 'telefono, profilo', profilo, true),
    ]);
    if (OUT) await writeFile(`${OUT}testi-pagine.txt`, [...new Set(tutti.map(([, t]) => t))].join('\n'));
    const dove = new Map(tutti.map(([u, t]) => [t, u]));
    // i Paesi, i titoli delle pagine citate come fonti, le lettere di un elenco, un indirizzo («piazza della …») restano come sono
    const resti = italiani([...dove.keys()], ['Anna', 'Bruno', 'Carla', 'Anguilla', 'Verde', 'Costa', 'Macedonia', 'Marino', 'Leone', 'Lucia', 'della', 'Monaco']).filter(([t]) => !/^Wikipedia \(Italian\) · |^[a-z]\)$/.test(t));
    for (const [t, w] of resti) console.log(`  it ${dove.get(t)}: ${t.slice(0, 160)}   [${w}]`);
    console.log(`  ${dove.size} testi letti, ${resti.length} da guardare`);
    if (resti.length) guai.push(`${resti.length} testi con parole italiane`);
  }
  if (parti.includes('lingua')){
    passo('la scelta della lingua');
    const p = await pagina(TEL, 'inglese sulla pagina italiana');
    await p.goto(`${srv.url}/`);
    await p.waitForSelector('.invito-lingua');
    assert.match(await p.textContent('.invito-lingua'), /Desco is in English too/);
    assert.equal(await p.evaluate(() => document.documentElement.lang), 'it', 'la pagina italiana resta italiana finché la persona non sceglie');
    await foto(p, 'lingua-1-invito');
    await p.click('.invito-lingua a'); await p.waitForURL('**/en/');
    await p.waitForSelector('.inizio');
    assert.equal(await p.locator('.invito-lingua').count(), 0);
    await p.goto(`${srv.url}/burraco`); await p.waitForURL('**/en/burraco');
    await p.goto(`${srv.url}/en/`); await p.locator('.piede-inizio [data-act="lingua"]').click();
    await p.waitForURL((u) => u.pathname === '/'); await p.waitForSelector('.inizio');
    await p.goto(`${srv.url}/en/burraco`); await p.waitForURL((u) => u.pathname === '/burraco');
    await p.context().close();
    const i = await pagina(TEL, 'italiano', 'it-IT');
    await i.goto(`${srv.url}/`); await i.waitForSelector('.inizio');
    assert.equal(await i.locator('.invito-lingua').count(), 0, 'chi legge in italiano non vede inviti');
    await i.goto(`${srv.url}/en/`); await i.waitForSelector('.invito-lingua');
    assert.match(await i.textContent('.invito-lingua'), /Desco è anche in italiano/);
    await i.context().close();
  }

  if (parti.includes('misto')){
    passo('un tavolo misto: chi ospita in inglese, un amico in italiano, la TV segue chi ospita');
    const a = await pagina(TEL, 'chi ospita'), b = await pagina(TEL, 'amico', 'it-IT'), tv = await pagina(TV, 'TV', 'it-IT');
    await a.goto(`${srv.url}/en/#/gioca`);
    await a.click('[data-apri="scopa"]'); await a.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
    await a.fill('input[name="name"]', 'Emma'); await a.click('[data-form="nome"] button[type="submit"]');
    await a.waitForSelector('.salotto [data-act="via"]');
    const code = new URL(a.url()).hash.split('/').pop();
    await tv.goto(`${srv.url}/#/tv/${code}`); await tv.waitForURL('**/en/#/tv/*'); await tv.waitForSelector('.tv-salotto');
    await b.goto(`${srv.url}/en/#/t/${code}`); await b.waitForURL((u) => !u.pathname.startsWith('/en'));   // il link arriva in inglese, il telefono è italiano
    await b.fill('input[name="name"]', 'Luca'); await b.click('[data-form="nome"] button[type="submit"]');
    await b.waitForSelector('.salotto');
    await a.waitForSelector('[data-act="via"]:not([disabled])');
    await foto(tv, 'misto-1-tv-salotto'); await foto(a, 'misto-1-telefono-inglese'); await foto(b, 'misto-1-telefono-italiano');
    await a.click('[data-act="via"]');
    await Promise.all([a.waitForSelector('.tel'), b.waitForSelector('.tel'), tv.waitForSelector('.tv-tavolo')]);
    await a.waitForTimeout(2500);
    const lingua = (p) => p.evaluate(() => document.documentElement.lang);
    assert.deepEqual([await lingua(a), await lingua(b), await lingua(tv)], ['en', 'it', 'en']);
    const [ta, tb] = [await a.innerText('.tel'), await b.innerText('.tel')];
    assert.match(ta + tb, /Your turn|Luca’s turn|Emma’s turn|turn/i); assert.match(tb, /Tocca a|Aspetta|tocca/i);
    await foto(tv, 'misto-2-tv'); await foto(a, 'misto-2-telefono-inglese'); await foto(b, 'misto-2-telefono-italiano');
    // chi ospita cambia lingua dal menu del tavolo, a partita in corso: resta seduto, la TV lo segue, l'amico non si accorge di niente
    await a.click('[data-act="menu-tavolo"]'); await a.locator('#menu-tavolo [data-act="lingua"]').click();
    await a.waitForURL((u) => !u.pathname.startsWith('/en')); await a.waitForSelector('.tel');
    await tv.waitForURL((u) => !u.pathname.startsWith('/en')); await tv.waitForSelector('.tv-tavolo');
    assert.deepEqual([await lingua(a), await lingua(b), await lingua(tv)], ['it', 'it', 'it']);
    await foto(tv, 'misto-3-tv'); await foto(a, 'misto-3-telefono');
    for (const p of [a, b, tv]) await p.context().close();
  }
  if (parti.includes('chromecast')){
    passo('Chromecast finto: il telefono dice in che lingua gioca e la TV cambia senza cambiare pagina');
    const apri = async (p, casa, nome) => {
      await p.goto(`${srv.url}${casa}#/gioca`);
      await p.click('[data-apri="scopa"]'); await p.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
      await p.fill('input[name="name"]', nome); await p.click('[data-form="nome"] button[type="submit"]');
      await p.waitForSelector('.salotto [data-act="via"]');
      return new URL(p.url()).hash.split('/').pop();
    };
    const a = await pagina(TEL, 'telefono inglese'), b = await pagina(TEL, 'telefono italiano', 'it-IT');
    const [codA, codB] = [await apri(a, '/en/', 'Emma'), await apri(b, '/', 'Luca')];
    const tv = await pagina(TV, 'Chromecast', 'it-IT');
    await tv.route('https://www.gstatic.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: `
      window.__ascolta = {}; window.__contesti = (window.__contesti || 0) + 1;
      window.cast = { framework: { system: { MessageType: { JSON: 'JSON' } }, CastReceiverOptions: function(){},
        CastReceiverContext: { getInstance: () => ({ addCustomMessageListener: (ns, f) => { window.__ascolta[ns] = f; }, start(){ window.__avviato = true; } }) } } };` }));
    await tv.goto(`${srv.url}/?ricevitore=cast`); await tv.waitForFunction(() => window.__avviato);
    await tv.evaluate(() => { window.__stessa = true; });
    const manda = (d) => tv.evaluate((x) => window.__ascolta['urn:x-cast:it.desco.tavolo']({ data: x }), d);
    for (const [i, codice, lingua, atteso] of [[1, codB, 'it', /Luca dà il via/], [2, codA, 'en', /Emma starts the game/], [3, codB, 'it', /Luca dà il via/], [4, codA, 'en', /Emma starts the game/]]){
      await manda({ codice, lingua });
      await tv.waitForFunction(([c, f]) => document.querySelector('.tv-codice')?.textContent.trim() === c && new RegExp(f).test(document.querySelector('.tv-passi')?.textContent || ''), [codice, atteso.source], { timeout: 8000 })
        .catch(async () => { throw new Error(`Chromecast, giro ${i} (${lingua}): la TV mostra «${(await tv.innerText('#app')).slice(0, 160)}»`); });
      await foto(tv, `chromecast-${i}-${lingua}`);
    }
    assert.deepEqual(await tv.evaluate(() => [window.__stessa, window.__contesti, document.documentElement.lang]), [true, 1, 'en'], 'la pagina e il contesto del Chromecast sono sempre gli stessi');
    for (const p of [a, b, tv]) await p.context().close();
  }
  if (guai.length) throw new Error(guai.slice(0, 40).join('\n'));
  console.log('OK');
} catch (e){ console.error(`ROSSO: ${e.message}`); process.exitCode = 1; }
await browser.close(); await srv.close?.(); process.exit(process.exitCode || 0);
