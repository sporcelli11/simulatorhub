// Il foglio «Regole» del salotto, da «Tutte», in tutti i giochi con il computer: ogni scelta sta dentro il foglio e si
// legge (contrasto WCAG), su telefono piccolo, telefono e computer; nel Cucù si sceglie davvero un altro regolamento.
// Nasce dal difetto del 22/12: le schede «Il Morto» e «Classico» uscivano dallo schermo ed erano avorio su crema.
// Uso: node tools/e2e/hub-regole.mjs [gioco …] (dopo npm run build).
import { createRequire } from 'node:module';
import { startDevServer } from '../../services/signal/src/dev-server.js';
import { avvia } from './lib/motori.mjs';
import { pageAudit } from './lib/misure.mjs';
import { GAMES } from '../../games/index.js';

const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
const OUT = new URL('./out/', import.meta.url).pathname;
const SCHERMI = { piccolo: [360, 640], tel: [400, 860], pc: [1366, 768] };
const scelti = process.argv.slice(2);
const srv = await startDevServer({ port: 0 });
const browser = await avvia(pw);
const fallite = []; let verdi = 0;
const check = (nome, ok, dove = '') => { if (ok) verdi++; else { fallite.push(nome); console.error(`✗ ${nome}: ${dove}`); } };

/** Le scelte che escono dal foglio, o che stanno sotto un'altra: larghezza utile del foglio, in px. */
const fuori = () => {
  const d = document.querySelector('#foglio-regole[open]'), q = d.getBoundingClientRect(), out = [];
  for (const el of d.querySelectorAll('.regole-scelte :is(legend, button, summary, .nota)')){
    const r = el.getBoundingClientRect();
    if (r.width && (r.left < q.left - 1 || r.right > Math.min(q.right, innerWidth) + 1)) out.push(`${(el.textContent || '').trim().slice(0, 24)} ${Math.round(r.left)}–${Math.round(r.right)} su ${Math.round(q.right)}`);
  }
  return out;
};

try {
  for (const [schermo, [width, height]] of Object.entries(SCHERMI)){
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: schermo !== 'pc', isMobile: schermo !== 'pc' });
    const p = await ctx.newPage(); const errori = []; p.on('pageerror', (e) => errori.push(e.message));
    await p.goto(srv.url); await p.waitForSelector('.inizio');
    await p.evaluate(() => { localStorage.setItem('desco.nome', 'Sara'); });
    for (const id of Object.keys(GAMES).filter((g) => (!scelti.length || scelti.includes(g)) && GAMES[g].bot)){
      const label = `${id} ${schermo}`;
      try {
        await p.goto('about:blank'); await p.goto(srv.url); await p.click('.inizio .tutti-giochi[href="#/gioca"]', { timeout: 6000 }); await p.waitForSelector('.catalogo .scaffale', { timeout: 6000 });
        await p.click(`.catalogo [data-apri="${id}"]`);
        const modo = p.locator('#foglio-modi [data-act="modo-gioco"][data-modo="computer"]');
        const nome = p.locator('[data-form="nome"] input[name="name"]');
        for (let k = 0; k < 40 && !await p.locator('.salotto [data-act="regole-tavolo"]').count(); k++){
          if (await modo.isVisible().catch(() => false)) await modo.click().catch(() => {});
          if (await nome.isVisible().catch(() => false)){ await nome.fill('Sara'); await p.click('[data-form="nome"] button[type="submit"]'); }
          await p.waitForTimeout(150);
        }
        await p.click('.salotto [data-act="regole-tavolo"]', { timeout: 4000 });
        await p.waitForSelector('#foglio-regole[open] .regole-scelte', { timeout: 4000 });
        await p.evaluate(() => { for (const d of document.querySelectorAll('#foglio-regole .regole-scelte details')) d.open = true; });
        await p.waitForTimeout(350);
        const f = await p.evaluate(fuori);
        check(`${label}: le scelte stanno dentro il foglio`, !f.length, f.slice(0, 4).join(' · '));
        const m = await p.evaluate(pageAudit);
        const male = m.texts.filter((t) => !t.ok && t.op > .05 && /foglio-regole|regol|opzion|pillol|legend/.test(t.el));
        check(`${label}: le scelte si leggono`, !male.length, male.slice(0, 4).map((t) => `«${t.text}» ${t.ratio} (${t.fg} su ${t.bg})`).join(' · '));
        if (id === 'cucu'){
          await p.screenshot({ path: `${OUT}regole-cucu-${schermo}.png` });
          const altro = p.locator('#foglio-regole .regolamento[aria-checked="false"]').first(), val = await altro.getAttribute('data-val');
          await altro.click({ timeout: 3000 });
          await p.waitForSelector(`#foglio-regole .regolamento[data-val="${val}"][aria-checked="true"]`, { timeout: 4000 });
          verdi++;
        }
      } catch (e){ check(label, false, e.message.split('\n')[0]); await p.screenshot({ path: `${OUT}regole-${id}-${schermo}-errore.png` }).catch(() => {}); }
    }
    check(`${schermo}: nessun errore nella pagina`, !errori.length, errori.join(' · '));
    await ctx.close();
  }
} finally { await browser.close(); await srv.close(); }
console.log(`${verdi} controlli verdi, ${fallite.length} rossi`);
if (fallite.length) process.exit(1);
console.log('OK: foglio delle regole');
