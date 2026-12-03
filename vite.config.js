// Build delle due pagine: schermo (apps/screen → /screen/, anche pagina principale) e controller del telefono
// (apps/controller → /controller/). Uscita in dist/, servita dal Worker di Cloudflare o dal server di sviluppo.
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: 'apps',
  publicDir: 'public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        screen: resolve(import.meta.dirname, 'apps/screen/index.html'),
        controller: resolve(import.meta.dirname, 'apps/controller/index.html'),
        hub: resolve(import.meta.dirname, 'apps/hub/index.html'),
      },
    },
  },
  server: { fs: { allow: ['..'] } },
});
