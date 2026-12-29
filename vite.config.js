// Build della pagina di Desco (apps/hub → /hub/, che il Worker serve anche su «/»). Uscita in dist/, servita dal
// Worker di Cloudflare o dal server di sviluppo. Le pagine del vecchio progetto sportivo (apps/screen, apps/controller)
// restano nel repository come archivio e non si costruiscono più: non finiscono in dist/ né sul sito
// (prova: test/hub/csp-pagine.test.mjs). Solo la prova d'archivio `npm run e2e` le costruisce, in locale, con ARCHIVIO=1.
import { build, defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readFileSync, writeFileSync, readdirSync, existsSync, cpSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PERCORSI, COPPIE } from './games/indirizzi.js';
import { scriviPagine } from './pagine.js';
import { genera, dizionario } from './tools/testi/inglese.mjs';

/** I file che servono alla pagina dell'hub: da dist/hub/index.html (o dist/en/index.html), seguendo i nomi dei file di dist/assets citati
 *  dentro script e stili (pezzi caricati dopo, caratteri), più le icone. → elenco di indirizzi, in ordine. */
export function fileDellaPagina(dist, pagina = 'hub/index.html'){
  const inglese = pagina.startsWith('en/');
  const assets = readdirSync(resolve(dist, 'assets'));
  const visti = new Set();
  const segui = (testo) => { for (const f of assets) if (!visti.has(f) && testo.includes(f)){ visti.add(f); if (/\.(js|css)$/.test(f)) segui(readFileSync(resolve(dist, 'assets', f), 'utf8')); } };
  segui(readFileSync(resolve(dist, pagina), 'utf8'));
  const fissi = ['favicon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', inglese ? 'en/manifest.webmanifest' : 'manifest.webmanifest', 'browser-aggiunte.js', 'browser-misure.js', 'browser-sintassi.js', 'browser-vecchio.js', 'presto.js', 'scena-tel.webp', 'scena-tv.webp'].filter((f) => existsSync(resolve(dist, f)));
  return [inglese ? '/en/' : '/', ...[...visti].sort().map((f) => `/assets/${f}`), ...fissi.map((f) => `/${f}`)];
}
/** Scrive dist/sw.js (e dist/en/sw.js per le pagine in inglese) dal modello apps/hub/sw.modello.js: la versione è
 *  l'impronta dell'elenco e della pagina, così cambia a ogni build che cambia qualcosa, e solo allora. */
function scriviSw(dist, { pagina, uscita, nome, casa, percorsi }){
  const file = fileDellaPagina(dist, pagina);
  const modello = readFileSync(resolve(import.meta.dirname, 'apps/hub/sw.modello.js'), 'utf8');
  const versione = createHash('sha256').update(JSON.stringify(file)).update(readFileSync(resolve(dist, pagina))).update(modello).digest('hex').slice(0, 12);
  writeFileSync(resolve(dist, uscita), modello.replace('__VERSIONE__', versione).replace('__NOME__', nome).replace('__PAGINA__', JSON.stringify(casa)).replace('__FILE__', JSON.stringify(file)).replace('__GIOCHI__', JSON.stringify(percorsi)));
}
/** Il sito in inglese (docs/gaming-hub/inglese.md): la copia tradotta dei sorgenti (.inglese/), costruita accanto a quella
 *  italiana. dist/en/index.html, dist/en/chess.html …; stili, caratteri e immagini uguali sono gli stessi file. */
async function costruisciInglese(dist){
  const copia = resolve(import.meta.dirname, '.inglese');
  const r = await genera(copia);
  if (r.errori.length || r.mancanti.length) throw new Error(`inglese: ${[...r.errori, ...r.mancanti.map((m) => `${m.file}:${m.riga} senza inglese «${m.testo}»`)].slice(0, 12).join('\n')}\n(node tools/testi/inglese.mjs)`);
  await build({ configFile: false, logLevel: 'warn', root: resolve(copia, 'apps'), publicDir: false,
    build: { outDir: resolve(copia, 'dist'), emptyOutDir: true, target: ['es2022', 'chrome76'], rollupOptions: { input: { hub: resolve(copia, 'apps/hub/index.html') } } } });
  cpSync(resolve(copia, 'dist/assets'), resolve(dist, 'assets'), { recursive: true });
  mkdirSync(resolve(dist, 'en'), { recursive: true });
  cpSync(resolve(copia, 'dist/hub/index.html'), resolve(dist, 'en/index.html'));
  (await import(`${resolve(copia, 'pagine.js')}?v=${Date.now()}`)).scriviPagine(dist);
  const { d } = dizionario(), m = JSON.parse(readFileSync(resolve(dist, 'manifest.webmanifest'), 'utf8'));
  writeFileSync(resolve(dist, 'en/manifest.webmanifest'), JSON.stringify({ ...m, description: d.get(m.description) || m.description, lang: 'en', start_url: '/en/' }, null, 2));
}
function swDesco(){
  return {
    name: 'sw-desco',
    apply: 'build',
    async closeBundle(){
      const dist = resolve(import.meta.dirname, 'dist');
      if (!existsSync(resolve(dist, 'hub/index.html'))) return;
      scriviPagine(dist);   // le pagine con il loro indirizzo (/tombola, /natale): prima dell'impronta, che conta anche l'inizio
      scriviSw(dist, { pagina: 'hub/index.html', uscita: 'sw.js', nome: 'desco-', casa: '/', percorsi: PERCORSI });
      await costruisciInglese(dist);
      scriviSw(dist, { pagina: 'en/index.html', uscita: 'en/sw.js', nome: 'desco-en-', casa: '/en/', percorsi: COPPIE.map((c) => c[1]) });
    },
  };
}

/** Le pagine dell'archivio sportivo: solo con ARCHIVIO=1, mai nel build che va sul sito (`npm run build`). */
const ARCHIVIO = process.env.ARCHIVIO === '1' ? {
  screen: resolve(import.meta.dirname, 'apps/screen/index.html'),
  controller: resolve(import.meta.dirname, 'apps/controller/index.html'),
} : {};

export default defineConfig({
  root: 'apps',
  publicDir: 'public',
  plugins: [swDesco()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    // es2022, ma con la sintassi che capiscono le TV del 2021 (Samsung Tizen 6 con Chromium 76, LG webOS 6 con Chromium
    // 79): esbuild riscrive ?. ?? ||= &&= e i campi delle classi (Sergio, 22/12/2026; docs/gaming-hub/ricerca/tv-compatibilita.md)
    target: ['es2022', 'chrome76'],
    rollupOptions: {
      input: {
        ...ARCHIVIO,
        hub: resolve(import.meta.dirname, 'apps/hub/index.html'),
        // console di amministrazione (docs/backoffice/): pagina pubblica, dati solo con la passkey (controllo sul server)
        admin: resolve(import.meta.dirname, 'apps/admin/index.html'),
      },
    },
  },
  server: { fs: { allow: ['..'] } },
});
