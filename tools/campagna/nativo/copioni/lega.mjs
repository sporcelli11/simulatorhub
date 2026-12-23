// Una lega tra amici vera: Marta la crea dall'app (24 dicembre - 6 gennaio), Nonno e Luca entrano con il codice, e si
// giocano tre briscole in tre giorni diversi «per la lega». Le mosse le sceglie il giocatore del computer e le manda il
// telefono di ognuno; la classifica la scrive il tavolo. L'orologio di server e pagine è spostato al giorno giusto.
// Altra lega: SCENA='{"lega":…,"nomi":[…],"animali":[…],"apre":…,"giorni":[…],"vince":[…],"fine":[giorno, ora]}' (carosello L1 sulle leghe: LEGGIMI.md).
// Uscita: fermi (non filmati) con lo stesso formato di registra.mjs: tv e tel0 a t = 0, 1, 2…
import { createRequire } from 'node:module';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const REPO = resolve(fileURLToPath(new URL('../../../../', import.meta.url))), OUT = process.argv[2];
rmSync(OUT, { recursive: true, force: true }); for (const d of ['tv', 'tel0', 'tel1']) mkdirSync(join(OUT, d), { recursive: true });
const X = { lega: 'Feste in famiglia', nomi: ['Marta', 'Nonno', 'Luca'], animali: ['gatto', 'orso', 'volpe'], apre: '2026-12-24T18:01:00', giorni: ['2026-12-25T21:40', '2026-12-26T18:20', '2026-12-28T21:10'], vince: (process.env.VINCE || 'Nonno,Marta,Marta').split(','), fine: ['2027-01-06', '22:00'], ...JSON.parse(process.env.SCENA || '{}') };
const NOMI = X.nomi, ANIMALI = X.animali, VINCE = X.vince, GIORNI = X.giorni;
const DV = Date; let sposta = new DV(X.apre + '+01:00') - DV.now();
globalThis.Date = class extends DV { constructor(...a){ if (a.length) super(...a); else super(DV.now() + sposta); } static now(){ return DV.now() + sposta; } };
const { startDevServer } = await import(join(REPO, 'services/signal/src/dev-server.js'));
const { GAMES } = await import(join(REPO, 'games/index.js')); const { createMatch } = await import(join(REPO, 'packages/engine/src/match.js'));
const { chromium, devices } = createRequire(join(REPO, 'x.js'))('playwright'); const srv = await startDevServer({ port: 0 });
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k))); const br = await chromium.launch({ env: { ...env, LANG: 'it_IT.UTF-8', LANGUAGE: 'it' }, args: ['--lang=it-IT'] });
const ora = (s) => { const D0 = Date; window.__s = s; window.Date = class extends D0 { constructor(...a){ if (a.length) super(...a); else super(D0.now() + window.__s); } static now(){ return D0.now() + window.__s; } };
  const W = window.WebSocket; window.WebSocket = class extends W { constructor(...a){ super(...a); if (/\/api\/tavoli\//.test(String(a[0]))) window.__tavolo = this; } }; };
const ctxs = []; const pagina = async (i) => { const ctx = await br.newContext(i < 0 ? { viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2, locale: 'it-IT', timezoneId: 'Europe/Rome' } : { viewport: { width: 400, height: 860 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, locale: 'it-IT', timezoneId: 'Europe/Rome', userAgent: devices['Pixel 7'].userAgent });
  await ctx.addInitScript(({ an, k }) => { try { if (k) localStorage.setItem('desco.chiave', k); localStorage.setItem('desco.voce', 'no'); if (an) localStorage.setItem('desco.animale', an); localStorage.setItem('desco.leghe.spiegate', '1'); localStorage.setItem('desco.consenso', JSON.stringify({ v: 2, scelta: 'no', il: new Date().toISOString() })); } catch {} }, { an: ANIMALI[i], k: i >= 0 ? 'abc'[i].repeat(32) : null });
  await ctx.addInitScript(ora, sposta); ctxs.push(ctx); const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERRORE', i, e.message)); return p; };
const tel = []; for (let i = 0; i < 3; i++) tel.push(await pagina(i)); const tv = await pagina(-1);
const meta = { gioco: 'lega', nomi: NOMI, eventi: [], schermi: { tv: [], tel0: [], tel1: [] } }; let n = 0;
const fermo = async (cosa, quali) => { await tel[0].waitForTimeout(1200); for (const q of quali){ const file = `${String(n).padStart(3, '0')}.jpg`; await (q === 'tv' ? tv : tel[Number(q[3])]).screenshot({ path: join(OUT, q, file), type: 'jpeg', quality: 94 }); meta.schermi[q].push({ file, t: n }); } meta.eventi.push({ t: n, cosa }); console.log(n, cosa); n++; };
const attendi = (ms) => tel[0].waitForTimeout(ms);
const [m] = tel; await m.goto(`${srv.url}/#/leghe`); await m.getByRole('link', { name: 'Crea una lega' }).first().click();
await m.locator('input[name="nomeLega"]').fill(X.lega); await m.locator('input[name="nome"]').fill(NOMI[0]);
await m.locator('input[name="fineGiorno"]').fill(X.fine[0]); await m.locator('input[name="fineOra"]').fill(X.fine[1]); await m.evaluate(() => document.activeElement?.blur()); await attendi(300);
console.log(await m.locator('[data-k="nota-durata"]').innerText()); await fermo('crea', ['tel0']);
await m.evaluate(() => document.querySelector('.giochi-serata, [name="giochi"], [name="formula"]')?.closest('fieldset').scrollIntoView({ block: 'start' })); if (process.env.SCENA) await fermo('crea-giochi', ['tel0']);
await m.getByRole('button', { name: 'Crea la lega' }).click(); await m.locator('.classifica-lega').waitFor(); const code = (await m.locator('.codice-grande').textContent()).trim();
for (const i of [1, 2]){ const p = tel[i]; await p.goto(`${srv.url}/#/lega/${code}`); await p.locator('input[name="nome"]').waitFor(); await p.locator('input[name="nome"]').fill(NOMI[i]); if (i === 1){ await p.evaluate(() => document.activeElement?.blur()); if (process.env.SCENA) await fermo('entra', ['tel1']); } await p.getByRole('button', { name: 'Entra nella lega' }).click(); await p.locator('.classifica-lega li').nth(i).waitFor(); }
await m.reload(); await m.locator('.classifica-lega li').nth(2).waitFor(); await fermo('lega-nuova', ['tel0']);
await m.locator('.lega-invito').scrollIntoViewIfNeeded(); await m.evaluate(() => document.querySelector('.lega-invito').scrollIntoView({ block: 'center' })); if (process.env.SCENA) await fermo('invito', ['tel0']);
for (let g = 0; g < 3; g++){
  sposta = new DV(GIORNI[g] + ':00+01:00') - DV.now(); for (const p of [...tel, tv]) await p.evaluate((s) => { window.__s = s; }, sposta); for (const c of ctxs) await c.addInitScript((s) => { window.__s = s; }, sposta);
  await m.goto(`${srv.url}/#/lega/${code}`); await m.reload(); await m.getByRole('button', { name: 'Gioca per la lega' }).click(); await m.waitForURL(/#\/t\/[A-Z]{5}$/); const tav = m.url().split('/').pop(); await m.locator('.riga-lega').waitFor(); await attendi(500);
  for (const i of [1, 2]){ await tel[i].goto(`${srv.url}/#/t/${tav}`); await attendi(700); const f = tel[i].locator('[data-form="nome"] input[name="name"]'); if (await f.count()){ await f.fill(NOMI[i]); await tel[i].locator('[data-form="nome"] button[type="submit"]').click(); } await tel[i].locator('.salotto').waitFor(); }
  await tv.goto(`${srv.url}/#/tv/${tav}`); await attendi(900);
  const manda = (i, msg) => tel[i].evaluate((x) => window.__tavolo.send(JSON.stringify(x)), msg), T = () => srv.tables.get(tav).table, rules = GAMES.briscola.rules, bot = GAMES.briscola.bot;
  const nome = (s) => T().members.find((x) => x.id === T().seats[s])?.name;
  for (let q = 0; q < 8 && !(T().game === 'briscola' && T().options?.partita === 1); q++){ await manda(0, { t: 'gioco', game: 'briscola', options: { partita: 1 } }); await attendi(500); } console.log(T().game, JSON.stringify(T().options), T().seats.length); await manda(0, { t: 'via' }); await attendi(900);
  // una mano dove, giocando così, vince chi serve al racconto: mescolata con le regole vere, mai disegnata
  let mosse, k = 0; for (;; k++){ const x = createMatch(rules, { seats: 3, options: T().options }), salva = x.snapshot(); mosse = [];
    while (!x.status().over && mosse.length < 60){ const s = [0, 1, 2].find((q) => x.legal(q).length); if (s == null) break; const a = bot(x.view(s), x.legal(s), { level: 'normale' }); x.act(s, a); mosse.push([s, a]); }
    const w = x.status().result?.winners; if (!k) console.log(JSON.stringify(x.status()).slice(0, 300)); if (w?.length === 1 && nome(w[0]) === VINCE[g]){ T().match = salva; T().botAt = null; break; } if (k > 400) throw new Error('niente'); }
  await attendi(200); for (const [s, a] of mosse){ await manda(NOMI.indexOf(nome(s)), { t: 'mossa', action: a }); await attendi(120); }
  await m.locator('.esito-lega').waitFor({ timeout: 15000 }); await attendi(3500); await fermo('fine-' + g, ['tv', 'tel0']);
  await m.goto(`${srv.url}/#/lega/${code}`); await m.reload(); await m.locator('.classifica-lega').waitFor(); await fermo('classifica-' + g, ['tel0']);
}
writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta, null, 1)); await br.close(); process.exit(0);
