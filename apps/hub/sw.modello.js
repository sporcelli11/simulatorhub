// Desco · service worker: dopo la prima visita la pagina si apre anche senza rete (fase 6 della roadmap), e contro il
// computer si gioca sul tavolo di casa (apps/hub/src/net.js, connectCasa). Questo è il modello: la build
// (vite.config.js, swDesco) ne fa dist/sw.js mettendo la versione e l'elenco dei file della pagina.
// Che cosa fa:
//   install   mette da parte la pagina e tutti i suoi file (script, stili, caratteri, icone) di QUESTA versione
//   activate  butta le versioni di prima
//   fetch     la pagina: prima la rete (così un sito aggiornato arriva subito), senza rete quella messa da parte;
//             i file con l'impronta nel nome (/assets/): prima quelli messi da parte, che non cambiano mai;
//             il resto (icone, immagini): prima la rete, senza rete quello che c'è
// Che cosa non tocca mai: /api/ (tavoli, leghe, account: sempre la rete), le altre pagine (/screen/, /controller/),
// le richieste che non sono GET, gli altri siti.
const VERSIONE = '__VERSIONE__';
const FILE = __FILE__;
const CACHE = `desco-${VERSIONE}`;
const PAGINA = '/';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('desco-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
const tieni = (richiesta, risposta) => {
  if (risposta && risposta.ok && risposta.type === 'basic'){ const copia = risposta.clone(); caches.open(CACHE).then((c) => c.put(richiesta, copia)).catch(() => {}); }
  return risposta;
};
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/') || u.pathname === '/health' || u.pathname === '/sw.js') return;
  if (r.mode === 'navigate'){
    if (u.pathname !== '/' && u.pathname !== '/index.html' && u.pathname !== '/hub/') return;
    e.respondWith(fetch(r).catch(() => caches.match(PAGINA).then((x) => x || Response.error())));
    return;
  }
  if (u.pathname.startsWith('/assets/')){
    e.respondWith(caches.match(r).then((x) => x || fetch(r).then((risposta) => tieni(r, risposta))));
    return;
  }
  e.respondWith(fetch(r).then((risposta) => tieni(r, risposta)).catch(() => caches.match(r).then((x) => x || Response.error())));
});
