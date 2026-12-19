// Le pagine reggono la Content-Security-Policy della piattaforma (apps/public/_headers: oggi in sola segnalazione,
// docs/piattaforma/05-sicurezza.md): script solo da file del sito, niente eval né new Function. Uno script scritto
// dentro la pagina o un new Function manderebbero a /api/csp una segnalazione a ogni pagina aperta, e il giorno in cui
// la CSP si applica davvero smetterebbero di girare. tools/sicurezza/csp-prova.mjs lo prova nel browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const RADICE = fileURLToPath(new URL('../../', import.meta.url));
const leggi = (p) => readFileSync(join(RADICE, p), 'utf8');
const CSP = leggi('apps/public/_headers').split('\n').find((r) => /Content-Security-Policy-Report-Only:/i.test(r)).split(/:(.*)/s)[1].trim();
const direttiva = (nome) => CSP.split(';').map((d) => d.trim().split(/\s+/)).find(([n]) => n === nome)?.slice(1) || [];

test('la CSP: script solo dal sito, senza eccezioni per script nella pagina o eval', () => {
  // più solo gli script di Google Cast (cast.js: mittente su Android e ricevitore sulla TV) e di Turnstile, la verifica
  // che dall'altra parte ci sia una persona quando si chiede il codice per entrare (conto.js, solo con gli account accesi)
  // gstatic: Google Cast; challenges: Turnstile; cloudflareinsights: Cloudflare Web Analytics, che Cloudflare aggiunge da
  // sé alle pagine (statistiche, docs/piattaforma/11-statistiche.md; era l'unica violazione segnalata, 19/12/2026)
  assert.deepEqual(direttiva('script-src'), ["'self'", 'https://www.gstatic.com', 'https://challenges.cloudflare.com', 'https://static.cloudflareinsights.com']);
  assert.deepEqual(direttiva('frame-src'), ['https://challenges.cloudflare.com']);
  assert.deepEqual(direttiva('default-src'), ["'self'"]);
  assert.deepEqual(direttiva('object-src'), ["'none'"]);
  assert.deepEqual(direttiva('frame-ancestors'), ["'none'"]);
});

test('la pagina dell’hub non ha script scritti dentro né gestori on…=', () => {
  for (const p of ['apps/hub/index.html']){
    const html = leggi(p);
    for (const [, attr] of html.matchAll(/<script\b([^>]*)>/gi)) assert.match(attr, /\bsrc=/, `${p}: <script${attr}> senza src`);
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i, `${p}: un gestore on…= nella pagina`);
  }
});

// Le pagine del vecchio progetto sportivo (/screen/, /controller/: three.js, WebRTC con un server STUN esterno) restano
// nel repository come archivio ma non vanno sul sito (piano di lancio B8, PRD-4): il build pubblica solo l'hub.
test('il build che va sul sito costruisce solo la pagina dell’hub: l’archivio sportivo resta fuori', async () => {
  const prima = process.env.ARCHIVIO;
  delete process.env.ARCHIVIO;
  try {
    const { default: config } = await import(`../../vite.config.js?sito=${Date.now()}`);
    const pagine = config.build.rollupOptions.input;
    assert.deepEqual(Object.keys(pagine), ['hub']);
    assert.match(pagine.hub, /apps[\\/]hub[\\/]index\.html$/);
  } finally { if (prima !== undefined) process.env.ARCHIVIO = prima; }
  // e nessun comando del sito accende l'archivio: solo la prova d'archivio «e2e»
  const comandi = JSON.parse(leggi('package.json')).scripts;
  for (const [nome, c] of Object.entries(comandi)) if (nome !== 'e2e') assert.doesNotMatch(c, /ARCHIVIO/, nome);
  assert.doesNotMatch(leggi('wrangler.jsonc'), /ARCHIVIO/);
});

/** I file .js che finiscono nelle pagine: sorgenti dell'hub, giochi, pacchetti, file pubblici. */
function fileJs(dir){
  const out = [];
  for (const n of readdirSync(join(RADICE, dir))){
    const p = join(dir, n);
    if (n === 'node_modules' || n.startsWith('.')) continue;
    if (statSync(join(RADICE, p)).isDirectory()) out.push(...fileJs(p));
    else if (/\.(m?js)$/.test(n)) out.push(p);
  }
  return out;
}
test('nel codice delle pagine niente eval, new Function o setTimeout con una stringa', () => {
  const file = [...fileJs('apps/hub'), ...fileJs('apps/public'), ...fileJs('games'), ...fileJs('packages')];
  assert.ok(file.length > 50);
  for (const p of file){
    const codice = leggi(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');   // senza commenti
    assert.doesNotMatch(codice, /\beval\s*\(|\bnew\s+(?:\w+\.)*Function\s*\(|\bFunction\s*\(\s*['"`]|set(?:Timeout|Interval)\s*\(\s*['"`]/, p);
  }
});
