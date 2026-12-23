// La gemella vecchia della TV: lo stesso tavolo aperto in un Chromium che Playwright non sa guidare (il 76 delle Samsung
// del 2021: newContext vuole comandi che non ha). Qui si parla il protocollo del browser direttamente.
// Con TV_VECCHIA=<percorso di chrome> hub-giochi.mjs, a ogni fotogramma del film (FILM=n), salva anche la schermata della
// gemella (film-<gioco>-NN-2021.png) e confronta con la TV di oggi la grandezza delle scritte e il posto di ogni pezzo.
// TV_VECCHIA_PRIMA=<cartella dist di un'altra versione>: una terza TV vecchia con quella versione (…-2021-prima.png).
// TV_VECCHIA_SCHERMO=1280x720: un'altra misura (di base la stessa della TV di oggi, 1920×1080).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const { WebSocket } = await import('ws');
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const attendi = (ms) => new Promise((r) => setTimeout(r, ms));

/** Nella pagina: ogni pezzo visibile della TV con il suo posto nell'albero, la grandezza della scritta e il riquadro. */
export function pezzi(){
  const r = [], radice = document.getElementById('app') || document.body;
  const giro = (el, via) => {
    let i = 0;
    for (const f of el.children){
      const v = `${via}/${i++}${f.tagName.toLowerCase()}`, b = f.getBoundingClientRect(), s = getComputedStyle(f);
      if (s.display === 'none' || s.visibility === 'hidden') continue;
      const testo = [...f.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('').trim().slice(0, 24);
      r.push({ v, c: typeof f.className === 'string' ? f.className.slice(0, 60) : f.tagName, f: testo ? parseFloat(s.fontSize) : 0, testo, b: [b.left, b.top, b.width, b.height].map(Math.round) });
      if (f.tagName !== 'svg') giro(f, v);
    }
  };
  giro(radice, '');
  return r;
}

/** Il confronto fra due TV sullo stesso tavolo. → { pezzi, scritte, piccole, spostati, esempi } */
export function confronta(oggi, vecchia, larga = 1920){
  const m = new Map(oggi.map((p) => [`${p.v} ${p.c}`, p])), k = larga / 1920, esempi = [];
  let n = 0, scritte = 0, diverse = 0, spostati = 0;
  for (const p of vecchia){
    const o = m.get(`${p.v} ${p.c}`); if (!o) continue;
    n++;
    if (p.f && o.f){ scritte++; if (Math.abs(p.f / o.f / k - 1) > 0.03){ diverse++; esempi.push(`scritta «${p.testo}» .${p.c}: ${p.f} invece di ${o.f * k}`); } }
    const d = p.b.map((x, i) => Math.abs(x - o.b[i] * k));
    if (Math.max(...d) > 30 * k){ spostati++; esempi.push(`posto .${p.c}: ${p.b} invece di ${o.b.map((x) => Math.round(x * k))}`); }
  }
  return { pezzi: n, scritte, diverse, spostati, esempi };
}

/** Apre il browser vecchio. args: altre opzioni di Chromium (per il sito vero, --proxy-server). → { apri(url, opz), chiudi } */
export async function browserVecchio(chrome, args = []){
  const casa = mkdtempSync(join(tmpdir(), 'tv-vecchia-'));
  const p = spawn(chrome, ['--headless', '--no-sandbox', '--disable-gpu', ...args, '--remote-debugging-port=0', `--user-data-dir=${casa}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const porta = await new Promise((ok, no) => {
    let t = ''; const scade = setTimeout(() => no(new Error('il browser vecchio non parte')), 15000);
    p.stderr.on('data', (d) => { t += d; const m = /ws:\/\/127\.0\.0\.1:(\d+)\//.exec(t); if (m){ clearTimeout(scade); ok(m[1]); } });
  });
  /** dist: serve i file della pagina da questa cartella (un'altra versione), il resto (/api) va al server vero. */
  async function apri(url, { width = 1920, height = 1080, dist = '' } = {}){
    const t = await (await fetch(`http://127.0.0.1:${porta}/json/new`, { method: 'PUT' })).json();
    const c = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => c.on('open', r));
    let id = 0; const at = new Map(), errori = [];
    const cdp = (method, params = {}) => new Promise((r) => { const k = ++id; at.set(k, (m) => r(m.result || m)); c.send(JSON.stringify({ id: k, method, params })); });
    c.on('message', async (d) => {
      const m = JSON.parse(d);
      if (m.id){ at.get(m.id)?.(m); at.delete(m.id); return; }
      if (m.method === 'Runtime.exceptionThrown') errori.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] || m.params.exceptionDetails.text);
      if (m.method === 'Fetch.requestPaused'){
        const { requestId, request } = m.params, u = new URL(request.url), via = normalize(u.pathname === '/' ? '/hub/index.html' : u.pathname);
        const corpo = u.pathname.startsWith('/api') ? null : await readFile(join(dist, via)).catch(() => null);
        if (corpo) cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: TIPI[extname(via)] || 'application/octet-stream' }], body: corpo.toString('base64') });
        else cdp('Fetch.continueRequest', { requestId });
      }
    });
    await cdp('Page.enable'); await cdp('Runtime.enable');
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('desco.consenso','{"v":2,"scelta":"no","giorno":"2026-12-19"}')}catch(e){}` });
    if (dist){ await cdp('Network.enable'); await cdp('Network.setBypassServiceWorker', { bypass: true }); await cdp('Fetch.enable', { patterns: [{ urlPattern: '*' }] }); }
    const misura = (w, h) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await misura(width, height); await cdp('Page.navigate', { url });
    return {
      errori, misura,
      valuta: async (f, ...a) => { const r = await cdp('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: typeof f === 'string' ? f : `(${f})(${a.map((x) => JSON.stringify(x)).join(',')})` }); return r.result?.value; },
      foto: async (path) => writeFile(path, Buffer.from((await cdp('Page.captureScreenshot')).data, 'base64')),
      async aspetta(sel, ms = 10000){ for (const fine = Date.now() + ms; Date.now() < fine; await attendi(100)) if (await this.valuta((s) => !!document.querySelector(s), sel)) return; throw new Error(`TV vecchia: ${sel} non arriva`); },
      /** Il tasto OK del telecomando. */
      ok: async () => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) }); },
      chiudi: async () => { await cdp('Page.close'); c.close(); },
    };
  }
  return { apri, chiudi(){ p.kill(); setTimeout(() => rmSync(casa, { recursive: true, force: true }), 300); } };
}
