// Prova nel browser delle leghe tra amici (L1): due telefoni simulati. Anna crea la lega dalla pagina «Leghe», Bruno
// entra con il codice, Anna apre il tavolo con «Gioca per la lega», giocano una briscola e alla fine compaiono i punti
// di lega; la classifica della lega cambia. Poi Anna interrompe due volte una partita di lega e lo storico lo scrive in
// una riga (backlog 31); la Lega Tavolata non promette numeri né date. Schermate in tools/e2e/out/leghe-*.png.
// Uso: npm run build, poi
//   node tools/e2e/hub-leghe.mjs            (LARGO=360 per i telefoni stretti)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { startDevServer } from '../../services/signal/src/dev-server.js';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = playwright;
const OUT = new URL('./out/', import.meta.url).pathname;
const LARGO = Number(process.env.LARGO) || 412;
const fallito = (m) => { console.error(`ROSSO: ${m}`); process.exitCode = 1; };
const ok = (cond, m) => { if (!cond) throw new Error(m); };

await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
const browser = await chromium.launch();
try {
  const telefono = async (chiave) => {
    const ctx = await browser.newContext({ viewport: { width: LARGO, height: 860 }, deviceScaleFactor: Number(process.env.SCALA) || 1, hasTouch: true, isMobile: true, locale: 'it-IT', timezoneId: 'Europe/Rome' });
    await ctx.addInitScript((k) => { try { localStorage.setItem('tavolata.chiave', k); } catch {} }, chiave);
    const p = await ctx.newPage();
    const errori = [];
    p.on('pageerror', (e) => errori.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
    p.errori = errori;
    return p;
  };
  // la foto quando le animazioni d'entrata sono finite; e niente deve uscire di lato
  const foto = async (p, nome) => {
    await p.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming?.().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
    const largo = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(largo <= LARGO, `${nome}: la pagina esce di lato (${largo} px su ${LARGO})`);
    return p.screenshot({ path: `${OUT}leghe-${nome}-${LARGO}.png`, fullPage: true });
  };
  const anna = await telefono('a'.repeat(32)), bruno = await telefono('b'.repeat(32));

  // 1. Anna: inizio → coppa → Leghe (vuota) → Crea
  await anna.goto(`${srv.url}/hub/#/`);
  await anna.getByRole('link', { name: 'Leghe tra amici' }).click();
  await anna.getByRole('heading', { name: 'Leghe' }).waitFor();
  await foto(anna, '1-elenco-vuoto');
  await anna.getByRole('link', { name: 'Crea una lega' }).click();
  await anna.locator('input[name="nomeLega"]').fill('Giovedì al circolo');
  await anna.locator('input[name="nome"]').fill('Anna');
  await anna.locator('label.scelta-lega', { hasText: 'Scopa' }).first().click();
  await foto(anna, '2-crea');
  await anna.getByRole('button', { name: 'Crea la lega' }).click();
  await anna.locator('.classifica-lega').waitFor();
  const code = (await anna.locator('.codice-grande').textContent()).trim();
  ok(/^[A-Z2-9]{6}$/.test(code), `codice della lega: ${code}`);
  await foto(anna, '3-lega-nuova');
  // il codice più largo (WWWWWW) resta intero dentro la pagina: il QR va sotto invece di spingerlo fuori
  const riga = await anna.evaluate(() => {
    const c = document.querySelector('.codice-grande'), vero = c.textContent;
    c.textContent = 'WWWWWW';
    const main = document.querySelector('.lega .contenuto'), m = main.getBoundingClientRect(), cs = getComputedStyle(main);
    const testo = document.createRange(); testo.selectNodeContents(c);   // le lettere, non la scatola (che può stringersi)
    const k = testo.getBoundingClientRect(), q = document.querySelector('.qr-lega').getBoundingClientRect();
    const fuori = Math.max(k.right, q.right) - (m.right - parseFloat(cs.paddingRight)), righe = testo.getClientRects().length;
    const sotto = q.top >= k.bottom - 1, sopra = !sotto && k.right > q.left + 0.5;   // le lettere sul QR
    c.textContent = vero;
    return { fuori, righe, sopra };
  });
  ok(riga.fuori <= 0.5, `il codice WWWWWW esce dal margine della pagina (${riga.fuori.toFixed(1)} px)`);
  ok(!riga.sopra, 'il codice WWWWWW finisce sotto il QR');
  ok(riga.righe === 1, `il codice WWWWWW va a capo (${riga.righe} righe)`);

  // 2. Bruno: entra con il codice dalla pagina delle leghe
  await bruno.goto(`${srv.url}/hub/#/leghe`);
  await bruno.locator('#lega-campo').fill(code);
  await bruno.getByRole('button', { name: 'Apri la lega' }).click();
  await bruno.getByRole('button', { name: 'Entra nella lega' }).waitFor();
  ok(!(await bruno.content()).includes('Anna'), 'chi non è nella lega non vede i nomi');
  await foto(bruno, '4-anteprima');
  await bruno.locator('input[name="nome"]').fill('Bruno');
  await bruno.getByRole('button', { name: 'Entra nella lega' }).click();
  await bruno.locator('.classifica-lega li').nth(1).waitFor();

  // 3. Anna: «Gioca per la lega» apre il tavolo; sceglie Briscola; Bruno entra con il codice del tavolo
  await anna.reload();
  await anna.getByRole('button', { name: 'Gioca per la lega' }).click();
  await anna.waitForURL(/#\/t\/[A-Z]{5}$/);
  const tavolo = anna.url().split('/').pop();
  await anna.locator('.riga-lega').waitFor();
  await bruno.goto(`${srv.url}/hub/#/t/${tavolo}`);
  await anna.locator('.pedina').nth(1).waitFor();
  if (!(await anna.locator('.chip-gioco').count())){
    await anna.getByRole('button', { name: 'Scegli il gioco' }).click();
    await anna.locator('#foglio-giochi [data-act="gioco"][data-id="briscola"]').click();
  }
  await anna.locator('.riga-lega:not(.non-conta)').waitFor();
  await bruno.locator('.riga-lega').waitFor();
  await foto(anna, '5-salotto-capo');
  await foto(bruno, '5-salotto-bruno');

  // 4. si gioca: ognuno tocca la prima carta che può giocare finché la partita finisce
  await anna.getByRole('button', { name: 'Via!' }).click();
  const fine = async (p) => (await p.locator('.tel-fine').count()) > 0;
  for (let i = 0; i < 1500 && !(await fine(anna) && await fine(bruno)); i++){
    for (const p of [anna, bruno]){
      // briscola al meglio di 3 (scelta di base): fra le smazzate chi dà le carte tocca «Dai le carte»
      const avanti = p.locator('[data-act="avanti"]');
      if (await avanti.count()){ try { await avanti.first().click({ timeout: 800 }); } catch { /* già date */ } continue; }
      const c = p.locator('[data-play]:not([disabled])');
      if (await c.count()){ try { await c.first().click({ timeout: 800 }); } catch { /* il turno è passato */ } }
    }
    await anna.waitForTimeout(60);
  }
  ok(await fine(anna), 'la partita finisce');
  await anna.locator('.esito-lega').waitFor({ timeout: 8000 });
  await bruno.locator('.esito-lega').waitFor({ timeout: 8000 });
  await foto(anna, '6-fine-anna');
  await foto(bruno, '6-fine-bruno');

  // 5. la classifica è cambiata
  await bruno.locator('.esito-lega a').click();
  await bruno.locator('.partite-lega li').first().waitFor();
  const righe = await bruno.locator('.classifica-lega li').count();
  ok(righe === 2, `due righe in classifica (${righe})`);
  await foto(bruno, '7-classifica');
  await anna.goto(`${srv.url}/hub/#/leghe`);
  await anna.locator('.lega-voce').first().waitFor();
  await foto(anna, '8-elenco');
  // la Lega Tavolata (backlog 31): «In arrivo» e le condizioni, senza gironi, promozioni, stagioni né date
  const pubblica = (await anna.locator('.lega-pubblica').innerText()).replace(/\s+/g, ' ');
  ok(/In arrivo/.test(pubblica) && /Non ha una data\./.test(pubblica), `Lega Tavolata: ${pubblica}`);
  ok(!/gironi|promozioni|stagioni|\d/.test(pubblica), `Lega Tavolata senza numeri promessi: ${pubblica}`);

  // 6. la TV del tavolo a fine partita (valutazione 54): una forma sola con il telefono, «+3 punti di lega» con la
  // pedina; sulla TV niente «tu», perché è di tutti
  const tvCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce', locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const tv = await tvCtx.newPage();
  tv.errori = []; tv.on('pageerror', (e) => tv.errori.push(e.message));
  await tv.goto(`${srv.url}/hub/#/tv/${tavolo}`);
  await tv.locator('.tv-fine .tv-esito-lega').waitFor({ timeout: 8000 });
  const testoTV = (await tv.locator('.tv-esito-lega').innerText()).replace(/\s+/g, ' ');
  ok(/\+?\d+ punt[oi] di lega/.test(testoTV) && !/\btu\b/.test(testoTV), `TV: i punti di lega con la parola, senza «tu» (${testoTV})`);
  // con le prese nella fine della Briscola (backlog #7) il riquadro entra tutto, punti di lega compresi: la TV non si scorre
  const taglio = await tv.evaluate(() => { const f = document.querySelector('.tv-fine .fine'); return { prese: !!f.querySelector('.prese-tv'), nascosto: f.scrollHeight - f.clientHeight }; });
  ok(taglio.prese && taglio.nascosto <= 1, `TV: la fine con le prese e i punti di lega non taglia niente (${JSON.stringify(taglio)})`);
  await tv.screenshot({ path: `${OUT}leghe-9-fine-tv.png` });

  // 6b. «Interrompi» a metà di una partita di lega (backlog 31): la conferma dice la conseguenza, la partita non conta
  // e nello storico della lega resta la frase con il nome di chi l'ha interrotta
  await anna.goto(`${srv.url}/hub/#/lega/${code}`);
  await anna.getByRole('button', { name: 'Gioca per la lega' }).click();
  await anna.waitForURL(/#\/t\/[A-Z]{5}$/);
  const tavolo3 = anna.url().split('/').pop();
  await anna.locator('.riga-lega').waitFor();
  await bruno.goto(`${srv.url}/hub/#/t/${tavolo3}`);
  await anna.locator('.pedina').nth(1).waitFor();
  if (!(await anna.locator('.chip-gioco').count())){
    await anna.getByRole('button', { name: 'Scegli il gioco' }).click();
    await anna.locator('#foglio-giochi [data-act="gioco"][data-id="briscola"]').click();
  }
  await anna.locator('.riga-lega:not(.non-conta)').waitFor();
  await anna.getByRole('button', { name: 'Via!' }).click();
  await anna.locator('.tel-mano [data-play]').first().waitFor(); await bruno.locator('.tel-mano [data-play]').first().waitFor();
  for (const p of [anna, bruno, anna, bruno]){
    const c = p.locator('[data-play]:not([disabled])');
    if (await c.count()){ try { await c.first().click({ timeout: 800 }); } catch { /* il turno è passato */ } }
    await anna.waitForTimeout(400);
  }
  await anna.locator('.tel-menu[data-act="menu-tavolo"]').click();
  await anna.locator('#menu-tavolo[open] [data-act="interrompi"]').click();
  await anna.locator('#conferma[open]').waitFor();
  const conferma = (await anna.locator('#conferma').innerText()).replace(/\s+/g, ' ');
  ok(/La partita finisce per tutti e non conta per la lega: nel suo storico resta scritto che l’hai interrotta\./.test(conferma) && !/tornate al tavolo/.test(conferma), `la conferma dice la conseguenza in una riga: ${conferma}`);
  await foto(anna, '8b-interrompi');
  await anna.locator('#conferma [data-act="conferma-si"]').click();
  await anna.locator('.salotto').waitFor();
  await bruno.locator('.salotto').waitFor();
  // di nuovo «Via!» e «Interrompi», subito: nello storico resta una riga sola, con quante volte (non 2 righe uguali)
  await anna.getByRole('button', { name: 'Via!' }).click();
  await anna.locator('.tel-mano [data-play]').first().waitFor();
  await anna.locator('.tel-menu[data-act="menu-tavolo"]').click();
  await anna.locator('#menu-tavolo[open] [data-act="interrompi"]').click();
  await anna.locator('#conferma[open] [data-act="conferma-si"]').click();
  await anna.locator('.salotto').waitFor();
  await bruno.locator('.salotto').waitFor();
  await bruno.goto(`${srv.url}/hub/#/lega/${code}`);
  await bruno.locator('.lega-storico').waitFor();
  await bruno.locator('.lega-storico summary').click();
  const storia = await bruno.locator('.lega-storico li').first().innerText();
  ok(/Anna ha interrotto 2 partite: Briscola · Anna, Bruno/.test(storia.replace(/\s+/g, ' ')), `lo storico scrive chi ha interrotto, una riga per due volte: ${storia}`);
  const interrotte = await bruno.locator('.lega-storico li', { hasText: 'ha interrotto' }).count();
  ok(interrotte === 1, `una riga sola per le interruzioni (${interrotte})`);
  ok(await bruno.locator('.lega-storico li[data-categoria="partite"]').first().count() === 1, 'la riga ha la categoria delle partite');
  const partite = await bruno.locator('.partite-lega li').count();
  ok(partite === 1, `la partita interrotta non è tra le ultime partite (${partite})`);
  await bruno.locator('.lega-storico').scrollIntoViewIfNeeded();
  await foto(bruno, '8c-storico-interrotta');

  // 7. una partita che non conta: Anna da sola con il computer (un solo iscritto al tavolo). La TV lo dice
  await anna.goto(`${srv.url}/hub/#/lega/${code}`);
  await anna.getByRole('button', { name: 'Gioca per la lega' }).click();
  await anna.waitForURL(/#\/t\/[A-Z]{5}$/);
  const tavolo2 = anna.url().split('/').pop();
  await anna.locator('.riga-lega').waitFor();
  if (!(await anna.locator('.chip-gioco').count())){
    await anna.getByRole('button', { name: 'Scegli il gioco' }).click();
    await anna.locator('#foglio-giochi [data-act="gioco"][data-id="briscola"]').click();
  }
  await anna.locator('[data-act="foglio-computer"]').click();
  await anna.locator('#foglio-computer [data-act="bot"][data-val="facile"]').click();
  await anna.locator('#foglio-computer .foglio-piede button').first().click();
  await anna.locator('.pedina').nth(1).waitFor();
  await anna.getByRole('button', { name: 'Via!' }).click();
  // il computer pensa e le carte scorrono: si aspetta a tempo (al massimo 4 minuti), non a giri
  for (const t0 = Date.now(); Date.now() - t0 < 240000 && !(await fine(anna));){
    const avanti = anna.locator('[data-act="avanti"]');   // fra le smazzate (al meglio di 3)
    if (await avanti.count()){ try { await avanti.first().click({ timeout: 800 }); } catch { /* già date */ } }
    const c = anna.locator('[data-play]:not([disabled])');
    if (await c.count()){ try { await c.first().click({ timeout: 800 }); } catch { /* il turno è passato */ } }
    await anna.waitForTimeout(150);
  }
  ok(await fine(anna), `la seconda partita finisce (${(await anna.locator('.momento').first().textContent().catch(() => '')) || 'nessun momento'})`);
  await tv.goto(`${srv.url}/hub/#/tv/${tavolo2}`);
  await tv.locator('.tv-fine .tv-esito-lega.non-conta').waitFor({ timeout: 8000 });
  await tv.screenshot({ path: `${OUT}leghe-10-fine-tv-non-conta.png` });
  await tvCtx.close();

  const errori = [...anna.errori, ...bruno.errori, ...tv.errori].filter((e) => !/favicon|WebSocket/.test(e));
  ok(!errori.length, `errori nella pagina: ${errori.join(' | ')}`);
  console.log(`OK: leghe nel browser (${LARGO} px), lega ${code}, tavolo ${tavolo}`);
} catch (e){ fallito(e.message); }
finally { await browser.close(); await srv.close(); }
