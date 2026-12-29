// Desco · service worker: dopo la prima visita la pagina si apre anche senza rete (fase 6 della roadmap), e contro il
// computer si gioca sul tavolo di casa (apps/hub/src/net.js, connectCasa). Questo è il modello: la build
// (vite.config.js, swDesco) ne fa dist/sw.js mettendo la versione e l'elenco dei file della pagina.
// Che cosa fa:
//   install   mette da parte la pagina e tutti i suoi file (script, stili, caratteri, icone) di QUESTA versione
//             (cache: 'no-cache': si richiede al server, che di solito risponde «uguale»; un «non c'è» ricordato non vale)
//   activate  butta le versioni di prima
//   fetch     la pagina: prima la rete (così un sito aggiornato arriva subito), senza rete quella messa da parte;
//             i file con l'impronta nel nome (/assets/): prima quelli messi da parte, che non cambiano mai;
//             il resto (icone, immagini): prima la rete, senza rete quello che c'è
// Che cosa non tocca mai: /api/ (tavoli, leghe, account: sempre la rete), gli indirizzi che non sono della pagina,
// le richieste che non sono GET, gli altri siti.
const VERSIONE = '__VERSIONE__';
const FILE = __FILE__;
// le pagine in inglese (/en/) hanno il loro, dist/en/sw.js: ognuno butta solo le proprie versioni di prima
const NOME = '__NOME__';
const CACHE = `${NOME}${VERSIONE}`;
const PAGINA = __PAGINA__;
const GIOCHI = __GIOCHI__;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE.map((f) => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(NOME) && k !== CACHE && (NOME !== 'desco-' || !k.startsWith('desco-en-'))).map((k) => caches.delete(k))))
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
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/') || u.pathname === '/health' || u.pathname.endsWith('/sw.js')) return;
  if (r.mode === 'navigate'){
    // l'inizio e le pagine dei giochi (/tombola, /natale): senza rete vale la pagina messa da parte, che legge l'indirizzo
    const casa = u.pathname === PAGINA || (PAGINA === '/' && (u.pathname === '/index.html' || u.pathname === '/hub/'));
    if (!casa && !GIOCHI.includes(u.pathname)) return;
    e.respondWith(fetch(r).catch(() => caches.match(PAGINA).then((x) => x || Response.error())));
    return;
  }
  if (u.pathname.startsWith('/assets/')){
    e.respondWith(caches.match(r).then((x) => x || fetch(r).then((risposta) => tieni(r, risposta))));
    return;
  }
  e.respondWith(fetch(r).then((risposta) => tieni(r, risposta)).catch(() => caches.match(r).then((x) => x || Response.error())));
});
