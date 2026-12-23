// Build della pagina di Desco (apps/hub → /hub/, che il Worker serve anche su «/»). Uscita in dist/, servita dal
// Worker di Cloudflare o dal server di sviluppo. Le pagine del vecchio progetto sportivo (apps/screen, apps/controller)
// restano nel repository come archivio e non si costruiscono più: non finiscono in dist/ né sul sito
// (prova: test/hub/csp-pagine.test.mjs). Solo la prova d'archivio `npm run e2e` le costruisce, in locale, con ARCHIVIO=1.
import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PERCORSI } from './games/indirizzi.js';
import { scriviPagine } from './pagine.js';

/** I file che servono alla pagina dell'hub: da dist/hub/index.html, seguendo i nomi dei file di dist/assets citati
 *  dentro script e stili (pezzi caricati dopo, caratteri), più le icone. → elenco di indirizzi, in ordine. */
export function fileDellaPagina(dist){
  const assets = readdirSync(resolve(dist, 'assets'));
  const visti = new Set();
  const segui = (testo) => { for (const f of assets) if (!visti.has(f) && testo.includes(f)){ visti.add(f); if (/\.(js|css)$/.test(f)) segui(readFileSync(resolve(dist, 'assets', f), 'utf8')); } };
  segui(readFileSync(resolve(dist, 'hub/index.html'), 'utf8'));
  const fissi = ['favicon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest', 'browser-aggiunte.js', 'browser-misure.js', 'browser-sintassi.js', 'browser-vecchio.js', 'presto.js', 'scena-tel.webp', 'scena-tv.webp'].filter((f) => existsSync(resolve(dist, f)));
  return ['/', ...[...visti].sort().map((f) => `/assets/${f}`), ...fissi.map((f) => `/${f}`)];
}
/** Scrive dist/sw.js dal modello apps/hub/sw.modello.js: la versione è l'impronta dell'elenco e della pagina, così
 *  cambia a ogni build che cambia qualcosa, e solo allora. */
function swDesco(){
  return {
    name: 'sw-desco',
    apply: 'build',
    closeBundle(){
      const dist = resolve(import.meta.dirname, 'dist');
      if (!existsSync(resolve(dist, 'hub/index.html'))) return;
      scriviPagine(dist);   // le pagine con il loro indirizzo (/tombola, /natale): prima dell'impronta, che conta anche l'inizio
      const file = fileDellaPagina(dist);
      const modello = readFileSync(resolve(import.meta.dirname, 'apps/hub/sw.modello.js'), 'utf8');
      const versione = createHash('sha256').update(JSON.stringify(file)).update(readFileSync(resolve(dist, 'hub/index.html'))).update(modello).digest('hex').slice(0, 12);
      writeFileSync(resolve(dist, 'sw.js'), modello.replace('__VERSIONE__', versione).replace('__FILE__', JSON.stringify(file)).replace('__GIOCHI__', JSON.stringify(PERCORSI)));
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
