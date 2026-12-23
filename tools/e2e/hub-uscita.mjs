// Prova nel browser delle due uscite dalla partita (appunti di Sergio dell'11/12/2026, punto 9), L1.
// Anna e Bruno giocano a Briscola da due telefoni (una carta si gioca con un tocco: nella Scopa la presa a volte chiede una scelta).
//   1. Chi non è di turno tocca «⋯» e «Vai all'inizio»: è sulla pagina d'inizio, il posto resta, la striscia dice
//      «Partita in corso». L'altro gioca una carta: la striscia diventa «Tocca a te» e il titolo della pagina cambia.
//      Un tocco sulla striscia riporta al tavolo, con le carte in mano.
//   2. Bruno tocca «⋯», «Lascia la partita», «Lascia»: è sulla pagina d'inizio senza striscia; Anna legge l'avviso,
//      il posto di Bruno è del computer e la partita va avanti (il computer gioca).
// Uso: node tools/e2e/hub-uscita.mjs   · schermate in tools/e2e/out/uscita-*.png
import { createRequire } from 'node:module';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = new URL('./out/', import.meta.url).pathname;
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const errori = [];
const telefono = async (nome) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errori.push(`${nome}: ${e.message}`)); return p;
};
const shot = (p, nome) => p.screenshot({ path: `${OUT}uscita-${nome}.png` });
const diTurno = (p) => p.locator('.tel-mano .momento.tocca').count().then((n) => n > 0);
/** Gioca una mossa: tocca le carte (e le scelte che la Scopa chiede dopo, quando le prese possibili sono due) finché
 *  il turno passa. Se dopo sei tocchi tocca ancora a lui, lo dice. */
const gioca = async (p) => {
  for (let i = 0; i < 6 && await diTurno(p); i++){
    const c = p.locator('.tel-mano [data-play]:not([disabled]), .tel-tavolo [data-play]:not([disabled]), .tel-mano [data-act]:not([disabled])');
    const n = await c.count(); if (!n) break;
    await c.nth(i % n).click({ timeout: 2000 }).catch(() => {});
    await p.waitForTimeout(450);
  }
  if (await diTurno(p)) throw new Error('la mossa non è partita');
};
let esito = 0;
try {
  const anna = await telefono('Anna'), bruno = await telefono('Bruno');
  await anna.goto(`${srv.url}/#/gioca`);
  await anna.click('[data-apri="briscola"]'); await anna.click('#foglio-modi [data-act="modo-gioco"][data-modo="amici"]');
  await anna.fill('input[name="name"]', 'Anna'); await anna.click('[data-form="nome"] button[type="submit"]');
  await anna.waitForSelector('.salotto [data-act="via"]');
  const code = new URL(anna.url()).hash.match(/^#\/t\/([A-Z]{5})$/)[1];
  await bruno.goto(`${srv.url}/#/t/${code}`);
  await bruno.fill('input[name="name"]', 'Bruno'); await bruno.click('[data-form="nome"] button[type="submit"]');
  await bruno.waitForSelector('.salotto');
  await anna.waitForFunction(() => document.querySelectorAll('.salotto .membri > li:not(.vuota):not(.altri):not(.libero):not(.entrando)').length >= 2);
  await anna.click('.salotto [data-act="via"]');
  for (const p of [anna, bruno]) await p.waitForSelector('.tel-mano [data-play]', { timeout: 15000 });
  await anna.waitForTimeout(2500);
  // 1 · chi aspetta va all'inizio e resta seduto
  const [turno, attesa] = (await diTurno(anna)) ? [anna, bruno] : [bruno, anna];
  await attesa.click('[data-act="menu-tavolo"]:visible'); await attesa.waitForSelector('#menu-tavolo[open] [data-act="inizio"]');
  await attesa.locator('#menu-tavolo [data-act="lascia-partita"]').scrollIntoViewIfNeeded(); await attesa.waitForTimeout(300);
  await shot(attesa, '1-menu-due-uscite');
  await attesa.click('#menu-tavolo [data-act="inizio"]');
  await attesa.waitForSelector('#torna-tavolo'); await attesa.waitForTimeout(500);
  if (!/Partita in corso/.test(await attesa.locator('#torna-tavolo').innerText())) throw new Error('la striscia non dice «Partita in corso»');
  if (new URL(attesa.url()).hash !== '#/') throw new Error(`non è alla pagina d'inizio: ${attesa.url()}`);
  await shot(attesa, '2-inizio-partita-in-corso');
  await gioca(turno);
  await attesa.waitForSelector('#torna-tavolo.tocca', { timeout: 10000 });
  if ((await attesa.title()) !== 'Tocca a te · Desco') throw new Error(`titolo: ${await attesa.title()}`);
  await attesa.waitForTimeout(400); await shot(attesa, '3-inizio-tocca-a-te');
  // anche su un'altra schermata di Desco
  await attesa.goto(`${srv.url}/#/gioca`); await attesa.waitForSelector('#torna-tavolo.tocca');
  await attesa.click('#torna-tavolo');
  await attesa.waitForSelector('.tel-mano .momento.tocca', { timeout: 10000 });
  if (await attesa.locator('#torna-tavolo').count()) throw new Error('al tavolo la striscia resta');
  await shot(attesa, '4-di-nuovo-al-tavolo');
  // 2 · Bruno lascia davvero
  await bruno.click('[data-act="menu-tavolo"]:visible'); await bruno.click('#menu-tavolo [data-act="lascia-partita"]');
  await bruno.waitForSelector('#conferma[open]'); await bruno.waitForTimeout(400); await shot(bruno, '5-lasci-la-partita');
  await bruno.click('#conferma [data-act="conferma-si"]');
  await bruno.waitForFunction(() => location.hash === '#/' || location.hash === '', null, { timeout: 5000 });
  await bruno.waitForTimeout(800);
  if (await bruno.locator('#torna-tavolo').count()) throw new Error('chi ha lasciato vede ancora la striscia');
  await anna.waitForSelector('#toast:not([hidden])', { timeout: 5000 });
  const detto = await anna.locator('#toast').innerText();
  if (!/Bruno ha lasciato il tavolo: gioca il computer\./.test(detto)) throw new Error(`avviso: ${detto}`);
  await shot(anna, '6-anna-legge-chi-ha-lasciato');
  // la partita va avanti: Anna gioca e il computer risponde (tocca di nuovo ad Anna)
  for (let i = 0; i < 3; i++){
    await anna.waitForSelector('.tel-mano .momento.tocca', { timeout: 15000 });
    await gioca(anna); await anna.waitForTimeout(600);
  }
  await anna.waitForSelector('.tel-mano .momento.tocca', { timeout: 15000 });
  await shot(anna, '7-la-partita-continua');
  if (errori.length) throw new Error(errori.join(' | '));
  console.log('OK: due uscite dalla partita provate nel browser');
} catch (e){ esito = 1; console.error('ERRORE:', e.message); }
await browser.close(); await srv.close?.();
process.exit(esito);
