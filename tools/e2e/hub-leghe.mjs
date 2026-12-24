// Prova nel browser delle leghe tra amici (L1): due telefoni simulati. Anna crea la lega dalla pagina «Leghe», Bruno
// entra con il codice, Anna apre il tavolo con «Gioca per la lega», giocano una briscola e alla fine compaiono i punti
// di lega; la classifica della lega cambia. Poi Anna interrompe due volte una partita di lega e lo storico lo scrive in
// una riga (backlog 31); la Lega Desco non promette numeri né date. Dal 06/12/2026 (G13): la lega si crea con
// giorno e ora di inizio e di fine (campi del browser), una lega che comincia domani dice «inizia …» all'ora di chi
// guarda (Roma e New York), e per ogni formato nuovo (scontri diretti, eliminazione, arena a tempo) una lega giocata
// fino alla classifica o al tabellone, con una partita vera al tavolo. Schermate in tools/e2e/out/leghe-*.png.
// Uso: npm run build, poi
//   node tools/e2e/hub-leghe.mjs            (LARGO=360 per i telefoni stretti)
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { hashKey } from '../../services/table/src/table.js';
import { entra as entraLega, registra as registraLega } from '../../packages/leghe/src/privata.js';
import { inizioLega } from '../../apps/hub/src/formati.js';
import { avvia } from './lib/motori.mjs';

const require = createRequire(import.meta.url);
let playwright; try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }
const { chromium } = playwright;
const OUT = new URL('./out/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const LARGO = Number(process.env.LARGO) || 412;
const fallito = (m) => { console.error(`ROSSO: ${m}`); process.exitCode = 1; };
const ok = (cond, m) => { if (!cond) throw new Error(m); };
/** Chi siede al tavolo nel salotto: le righe dell'elenco (scelta D3 della revisione UX del 06/12) o le pedine dell'ovale
 *  delle coppie; i posti liberi «+» e chi sta ancora entrando non contano. */
const SEDUTI = '.salotto .membri > li:not(.vuota):not(.altri):not(.libero):not(.entrando)';

await mkdir(OUT, { recursive: true });
const srv = await startDevServer({ port: 0 });
// i campi data e ora come su un telefono italiano (06/12/2026, 21:15): li disegna il browser con la lingua del sistema
const browser = await avvia(playwright, { env: { ...process.env, LANG: 'it_IT.UTF-8', LANGUAGE: 'it' } });
try {
  const telefono = async (chiave, fuso = 'Europe/Rome') => {
    const ctx = await browser.newContext({ viewport: { width: LARGO, height: 860 }, deviceScaleFactor: Number(process.env.SCALA) || 1, hasTouch: true, isMobile: true, locale: 'it-IT', timezoneId: fuso });
    await ctx.addInitScript((k) => { try { localStorage.setItem('desco.chiave', k); } catch {} }, chiave);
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
    // chi esce: gli elementi più profondi che passano il bordo destro (per trovare subito il colpevole)
    const chi = largo <= LARGO ? '' : await p.evaluate((L) => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > L + .5 && ![...e.children].some((c) => c.getBoundingClientRect().right > L + .5)).slice(0, 4).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${Math.round(e.getBoundingClientRect().right)}`).join(', '), LARGO);
    ok(largo <= LARGO, `${nome}: la pagina esce di lato (${largo} px su ${LARGO}: ${chi})`);
    return p.screenshot({ path: `${OUT}leghe-${nome}-${LARGO}.png`, fullPage: true });
  };
  const anna = await telefono('a'.repeat(32)), bruno = await telefono('b'.repeat(32));

  // 1. Anna: Leghe (vuota) → Crea. Dal 07/12 il trofeo delle Leghe è di nuovo in alto nella Home (scelta B dell'utente,
  // al posto di D14): Anna lo tocca
  await anna.goto(`${srv.url}/hub/#/`);
  await anna.locator('.inizio').waitFor();
  // sul telefono il trofeo in alto non si vede (il collegamento è più giù nell'Inizio): si va diretti alla pagina
  await anna.goto(`${srv.url}/hub/#/leghe`);
  await anna.getByRole('heading', { name: 'Leghe', exact: true }).waitFor();
  // il primo tocco su «Leghe» senza leghe: le quattro schermate che spiegano (appunti dell'11/12, punto 6), poi la pagina
  for (const [i, titolo] of ['Che cos’è', 'Come funziona', 'I formati', 'Perché entrare'].entries()){
    await anna.getByRole('heading', { name: titolo, exact: true }).waitFor();
    await foto(anna, `0${i + 1}-spiega`);
    if (i < 3) await anna.getByRole('link', { name: 'Avanti' }).click();
  }
  await anna.getByRole('button', { name: 'Ho un codice' }).click();
  await anna.locator('.leghe-invito').waitFor();
  ok(await anna.evaluate(() => localStorage.getItem('desco.leghe.spiegate')) === '1', 'le schermate viste non si ricordano');
  await foto(anna, '1-elenco-vuoto');
  await anna.getByRole('link', { name: 'Crea una lega' }).click();
  await anna.locator('input[name="nomeLega"]').fill('Giovedì al circolo');
  await anna.locator('input[name="nome"]').fill('Anna');
  await anna.locator('label.scelta-lega', { hasText: 'Scopa' }).first().click();
  // le date (G13): dal quarto d'ora in corso per 3 ore; la fine si porta a domani alla stessa ora. Una fine prima
  // dell'inizio lo dice sotto le date; più di 12 ore spengono i giochi di Natale e l'arena
  const nota = () => anna.locator('[data-k="nota-durata"]').innerText();
  ok(await nota() === 'Dura 3 ore.', `la durata proposta: ${await nota()}`);
  ok(await anna.locator('input[name="giochi"][value="tombola"]').isEnabled(), 'in 3 ore i giochi di Natale si possono scegliere');
  const giorno = await anna.locator('input[name="inizioGiorno"]').inputValue(), oraInizio = await anna.locator('input[name="inizioOra"]').inputValue();
  const domani = new Date(Date.parse(`${giorno}T12:00:00Z`) + 864e5).toISOString().slice(0, 10);
  await anna.locator('input[name="fineGiorno"]').fill(giorno);
  await anna.locator('input[name="fineOra"]').fill(oraInizio);
  ok(/La fine viene prima dell’inizio/.test(await nota()), `fine uguale all’inizio: ${await nota()}`);
  await anna.locator('input[name="fineGiorno"]').fill(domani);
  ok(await nota() === 'Dura 1 giorno.', `fine domani alla stessa ora: ${await nota()}`);
  ok(await anna.locator('input[name="giochi"][value="tombola"]').isDisabled(), 'in un giorno i giochi di Natale non contano');
  ok(await anna.locator('input[name="formula"][value="arena"]').isDisabled(), 'l’arena dura al massimo 12 ore');
  ok(await anna.locator('input[name="formula"][value="scontri"]').isEnabled(), 'gli scontri diretti sì');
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
  await bruno.getByRole('button', { name: 'Salta' }).click();   // chi ha già il codice salta le schermate che spiegano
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
  await anna.locator(SEDUTI).nth(1).waitFor();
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
  // la Lega Desco (backlog 31): «In arrivo» e le condizioni, senza gironi, promozioni, stagioni né date
  // le condizioni stanno dietro la «i» del titolo (17-interfaccia-da-gioco.md): si leggono dal fumetto
  const pubblica = `${(await anna.locator('.lega-pubblica').innerText()).replace(/\s+/g, ' ')} ${await anna.locator('.lega-pubblica [data-info]').getAttribute('data-info')}`;
  ok(/In arrivo/.test(pubblica) && /Non c’è ancora una data\./.test(pubblica), `Lega Desco: ${pubblica}`);
  ok(!/gironi|promozioni|stagioni|\d/.test(pubblica), `Lega Desco senza numeri promessi: ${pubblica}`);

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
  await anna.locator(SEDUTI).nth(1).waitFor();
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
  ok(/La partita finisce per tutti e non conta per la lega\. Nello storico resta scritto che l’hai interrotta\./.test(conferma) && !/tornate al tavolo/.test(conferma), `la conferma dice la conseguenza in una riga: ${conferma}`);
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
  await anna.locator('.posto-riga.libero [data-act="bot"]').first().click();
  await anna.locator('.salotto .chip-livello').click();
  await anna.locator('#foglio-computer [data-act="bot-livello"][data-val="facile"]').click();
  await anna.locator('#foglio-computer [data-val="facile"][aria-checked="true"]').waitFor();
  await anna.keyboard.press('Escape');
  await anna.locator(SEDUTI).nth(1).waitFor();
  await anna.getByRole('button', { name: 'Via!' }).click();
  // il computer pensa e le carte scorrono: si aspetta a tempo, non a giri. Al massimo 6 minuti: al meglio di 3 sono fino a
  // 60 prese, e dal 06/12 ogni carta di Anna parte dopo il secondo di «Annulla» (scelta D13): con 4 minuti, a 360 px
  // nella batteria, la partita non arrivava in fondo (rosso del 07/12, «Prende Nonna Ada»)
  for (const t0 = Date.now(); Date.now() - t0 < 360000 && !(await fine(anna));){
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


  // 8. G13: una lega che comincia domani alle 21:00 (ora di Roma) per 3 ore. La pagina dice «inizia …» all'ora di chi
  // guarda: Anna a Roma, Elio con il telefono a New York (stesso istante, ora diversa); la chiusura dice da quando
  const giornoDi = async (p, n) => new Date(Date.parse(`${await p.locator('input[name="inizioGiorno"]').inputValue()}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  await anna.goto(`${srv.url}/hub/#/leghe/nuova`);
  await anna.locator('input[name="nomeLega"]').fill('Domani sera');
  const [g1, g2] = [await giornoDi(anna, 1), await giornoDi(anna, 2)];
  await anna.locator('input[name="inizioGiorno"]').fill(g1);
  await anna.locator('input[name="inizioOra"]').fill('21:00');
  await anna.locator('input[name="fineGiorno"]').fill(g2);
  await anna.locator('input[name="fineOra"]').fill('00:00');
  ok(await anna.locator('[data-k="nota-durata"]').innerText() === 'Dura 3 ore.', 'da domani alle 21 a mezzanotte: 3 ore');
  await anna.getByRole('button', { name: 'Crea la lega' }).click();
  await anna.locator('.lega-testa').waitFor();
  const codeDomani = (await anna.locator('.codice-grande').textContent()).trim();
  const legaDomani = srv.leghe.get(codeDomani);
  ok(legaDomani.durata === 'calendario' && legaDomani.fine - legaDomani.inizio === 3 * 3600e3, `il server conserva gli istanti: ${legaDomani.inizio} → ${legaDomani.fine}`);
  const testaRoma = (await anna.locator('.lega-testa').innerText()).replace(/\s+/g, ' ');
  const attesoRoma = inizioLega(legaDomani, Date.now(), 'Europe/Rome');
  ok(testaRoma.includes(attesoRoma.breve) && /21:00$/.test(attesoRoma.breve), `Roma: ${attesoRoma.breve} in «${testaRoma}»`);
  const chiusura = (await anna.locator('.lega-chiusura').innerText()).replace(/\s+/g, ' ');
  ok(/^Contano le partite finite dalle 21:00 di \S+ \d+ \S+ fino alle 23:59 di \S+ \d+ \S+\.$/.test(chiusura), `la chiusura, mai «mezzanotte»: ${chiusura}`);
  await foto(anna, '11-inizia-domani');
  const elio = await telefono('e'.repeat(32), 'America/New_York');
  await elio.goto(`${srv.url}/hub/#/lega/${codeDomani}`);
  await elio.getByRole('button', { name: 'Entra nella lega' }).waitFor();
  const testaNY = (await elio.locator('.lega-testa').innerText()).replace(/\s+/g, ' ');
  const attesoNY = inizioLega(legaDomani, Date.now(), 'America/New_York');
  ok(testaNY.includes(attesoNY.breve) && !attesoNY.breve.endsWith('21:00'), `New York: ${attesoNY.breve} in «${testaNY}»`);
  await foto(elio, '11-inizia-domani-new-york');

  // 9. G13: i formati della gara. Per ognuno una lega creata dal modulo; Bruno entra dalla pagina, Carla e Dario dal
  // server (sono altri due telefoni uguali); chi organizza prepara il calendario o il tabellone; si gioca una partita
  // vera al tavolo e le altre arrivano alla lega come dal tavolo (registra, la stessa funzione del Durable Object)
  const impronta = { a: await hashKey('a'.repeat(32)), b: await hashKey('b'.repeat(32)), c: await hashKey('c'.repeat(32)), d: await hashKey('d'.repeat(32)) };
  const chiDi = { m1: 'a', m2: 'b', m3: 'c', m4: 'd' };
  let seq = 0;
  const dalTavolo = (code, x, y, { pari = false } = {}) => registraLega(srv.leghe.get(code), { id: `E2E${++seq}`, gioco: 'briscola', n: 2,
    posti: [{ keyHash: impronta[x] }, { keyHash: impronta[y] }], result: pari ? { points: [60, 60] } : { points: [70, 50], winners: [0] } }, Date.now());
  const creaFormato = async (nome, formula) => {
    await anna.goto(`${srv.url}/hub/#/leghe/nuova`);
    await anna.locator('input[name="nomeLega"]').fill(nome);
    await anna.locator('label.tessera', { hasText: { scontri: 'Scontri diretti', eliminazione: 'Eliminazione', arena: 'Arena a tempo' }[formula] }).click();
    ok(await anna.locator('[data-k="gruppo-punti"]').isHidden(), `${formula}: i punti «Vittorie» e «Posizione» non c’entrano`);
    await anna.getByRole('button', { name: 'Crea la lega' }).click();
    await anna.locator('.lega-formula').waitFor();
    const c = (await anna.locator('.codice-grande').textContent()).trim();
    await bruno.goto(`${srv.url}/hub/#/lega/${c}`);
    await bruno.locator('input[name="nome"]').fill('Bruno');
    await bruno.getByRole('button', { name: 'Entra nella lega' }).click();
    await bruno.getByRole('button', { name: 'Esci dalla lega' }).waitFor();
    entraLega(srv.leghe.get(c), { keyHash: impronta.c, nome: 'Carla' });
    entraLega(srv.leghe.get(c), { keyHash: impronta.d, nome: 'Dario' });
    await anna.reload();
    await anna.locator('.lega-formula').waitFor();
    return c;
  };
  const prepara = async (cosa) => {
    await anna.getByRole('button', { name: `Prepara ${cosa}` }).click();
    await anna.locator('#conferma[open] [data-act="conferma-si"]').click();
    await anna.locator(cosa === 'il calendario' ? '.lega-calendario' : '.lega-tabellone').waitFor();
  };
  /** Una briscola vera tra Anna e Bruno al tavolo della lega, fino ai punti di lega a fine partita. → il testo dell'esito */
  const giocaAlTavolo = async (code, nome) => {
    await anna.goto(`${srv.url}/hub/#/lega/${code}`);
    await anna.getByRole('button', { name: 'Gioca per la lega' }).click();
    await anna.waitForURL(/#\/t\/[A-Z]{5}$/);
    const t = anna.url().split('/').pop();
    // prima Anna capotavola con la lega, poi Bruno: se Bruno arrivasse per primo sarebbe lui il capotavola
    await anna.locator('.riga-lega').waitFor();
    await bruno.goto(`${srv.url}/hub/#/t/${t}`);
    await anna.locator(SEDUTI).nth(1).waitFor();
    try { await anna.locator('.riga-lega:not(.non-conta)').waitFor({ timeout: 10000 }); }
    catch { await foto(anna, `${nome}-salotto-non-conta`); throw new Error(`${nome}: al tavolo la partita non conta (${(await anna.locator('.riga-lega').innerText()).replace(/\s+/g, ' ')})`); }
    await foto(anna, `${nome}-salotto`);
    await anna.getByRole('button', { name: 'Via!' }).click();
    for (let i = 0; i < 1500 && !(await fine(anna) && await fine(bruno)); i++){
      for (const p of [anna, bruno]){
        const avanti = p.locator('[data-act="avanti"]');   // fra le smazzate (Briscola al meglio di 3)
        if (await avanti.count()){ try { await avanti.first().click({ timeout: 800 }); } catch { /* già date */ } continue; }
        const c = p.locator('[data-play]:not([disabled])');
        if (await c.count()){ try { await c.first().click({ timeout: 800 }); } catch { /* il turno è passato */ } }
      }
      await anna.waitForTimeout(60);
    }
    ok(await fine(anna), `${nome}: la partita finisce`);
    await anna.locator('.esito-lega').waitFor({ timeout: 8000 });
    await foto(anna, `${nome}-fine`);
    return (await anna.locator('.esito-lega').innerText()).replace(/\s+/g, ' ');
  };

  // 9a. scontri diretti: il calendario di 4 persone (3 giornate), una partita vera e due dal tavolo
  const codeS = await creaFormato('Scontri del lunedì', 'scontri');
  ok(/Il calendario lo prepara chi organizza/.test(await bruno.locator('.lega-prepara').innerText()), 'Bruno aspetta il calendario');
  await prepara('il calendario');
  ok(await anna.locator('.lega-calendario .giornata').count() === 3, 'in quattro: tre giornate');
  const salottoS = await giocaAlTavolo(codeS, '12-scontri');
  ok(/punt[oi] di lega/.test(salottoS), `scontri: i punti a fine partita (${salottoS})`);
  dalTavolo(codeS, 'c', 'd', { pari: true });
  dalTavolo(codeS, 'a', 'c');
  await anna.goto(`${srv.url}/hub/#/lega/${codeS}`);
  await anna.locator('.lega-calendario').waitFor();
  const calendario = (await anna.locator('.lega-calendario').textContent()).replace(/\s+/g, ' ');   // anche le giornate chiuse
  ok(/Vince/.test(calendario) && /Pari/.test(calendario) && /Da giocare/.test(calendario), `il calendario: ${calendario}`);
  const classificaS = await anna.locator('.classifica-lega li').count();
  ok(classificaS === 4, `la classifica degli scontri: ${classificaS} righe`);
  await foto(anna, '12-scontri-lega');

  // 9b. eliminazione: il tabellone sorteggiato di 4 persone; una partita vera tra Anna e Bruno (in semifinale, se il
  // sorteggio li mette insieme, altrimenti in finale), un pari che si rigioca, la finale che chiude la lega
  const codeE = await creaFormato('Coppa di Natale', 'eliminazione');
  await prepara('il tabellone');
  const turni = srv.leghe.get(codeE).gara.turni;
  const semi = turni[0].map((x) => [chiDi[x.a], chiDi[x.b]]);
  const insieme = semi.findIndex((s) => s.includes('a') && s.includes('b'));
  let esitoE;
  if (insieme >= 0){
    const altra = semi[1 - insieme];
    dalTavolo(codeE, ...altra, { pari: true });
    dalTavolo(codeE, ...altra);
    esitoE = await giocaAlTavolo(codeE, '13-eliminazione');
    ok(/passa il turno|si rigioca/.test(esitoE), `eliminazione: chi passa il turno (${esitoE})`);
  } else {
    for (const s of semi){ const [x, y] = s.includes('a') ? ['a', s.find((k) => k !== 'a')] : ['b', s.find((k) => k !== 'b')]; dalTavolo(codeE, x, y, { pari: s.includes('a') }); dalTavolo(codeE, x, y); }
    esitoE = await giocaAlTavolo(codeE, '13-eliminazione');
    ok(/vince il tabellone|si rigioca/.test(esitoE), `eliminazione: la finale (${esitoE})`);
  }
  await anna.goto(`${srv.url}/hub/#/lega/${codeE}`);
  await anna.locator('.lega-tabellone').waitFor();
  const tabellone = (await anna.locator('.lega-tabellone').textContent()).replace(/\s+/g, ' ');
  ok(/Semifinali/.test(tabellone) && /Finale/.test(tabellone) && /Passa|Vince/.test(tabellone), `il tabellone: ${tabellone}`);
  if (insieme < 0 && /vince il tabellone/.test(esitoE)){
    ok(/Ha vinto (Anna|Bruno)\./.test(await anna.locator('.lega-avviso').innerText()), 'la finale chiude la lega con chi l’ha vinta');
  }
  await foto(anna, '13-eliminazione-lega');

  // 9c. arena a tempo: tre partite dal tavolo, poi le prossime sfide tra vicini in classifica
  const codeA = await creaFormato('Arena del venerdì', 'arena');
  dalTavolo(codeA, 'a', 'b');
  dalTavolo(codeA, 'c', 'd');
  dalTavolo(codeA, 'b', 'd', { pari: true });
  await anna.reload();
  await anna.locator('.lega-sfide').waitFor();
  const sfide = (await anna.locator('.lega-sfide').innerText()).replace(/\s+/g, ' ');
  ok(/Prossime sfide/.test(sfide) && (await anna.locator('.lega-sfide .incontro').count()) === 2, `le sfide dell’arena: ${sfide}`);
  ok(/Chi vince prende 2 punti/.test(await anna.locator('#cl-t [data-info]').getAttribute('data-info')), 'la regola dei punti dell’arena');
  await foto(anna, '14-arena-lega');
  anna.errori.push(...elio.errori);

  // 503: qui il server gira senza database, quindi l'API degli account e del catalogo (/api/io, /api/catalogo) risponde così
  const errori = [...anna.errori, ...bruno.errori, ...tv.errori].filter((e) => !/favicon|WebSocket|status of 503/.test(e));
  ok(!errori.length, `errori nella pagina: ${errori.join(' | ')}`);
  console.log(`OK: leghe nel browser (${LARGO} px), lega ${code}, tavolo ${tavolo}`);
} catch (e){ fallito(e.message); console.error(e.stack?.split("\n").find((x) => x.includes("hub-leghe.mjs")) || ""); }
finally { await browser.close(); await srv.close(); }
