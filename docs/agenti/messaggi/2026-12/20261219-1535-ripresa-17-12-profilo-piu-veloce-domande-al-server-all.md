---
id: 20261219-1535-ripresa-17-12-profilo-piu-veloce-domande-al-server-all
titolo: Profilo più veloce: domande al server all'apertura, database sveglio sulle pagine per entrare
agente: ripresa-17-12
data: 2026-12-19 15:35
area: frontend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: apps/public/presto.js, apps/hub/src/presto.js, apps/hub/src/conto.js, apps/hub/src/premi.js, services/api/src/rotte-base.js, apps/public/_headers, docs/piattaforma/08-api.md, test/hub/presto.test.mjs, tools/e2e/hub-account-vero.mjs, commit c4fcc61
---

Sergio: il profilo ci metteva circa 3 secondi. Causa: /api/stato, /api/io e /api/io/progressi in fila, con Neon (piano gratuito) fermo dopo 5 minuti (1,1 s da fermo, 0,13 s da sveglio). Fatto: apps/public/presto.js chiede /api/stato e /api/io all'apertura, prima di main.js (classico, ES5, senza async); apps/hub/src/presto.js le usa una volta entro 20 s; i progressi partono appena si sa chi è entrato; GET /api/sveglia (SELECT 1, 204) da Accedi, Registrati e Password dimenticata, al massimo ogni 4 minuti; /assets/* in cache un anno (immutable). Fra le pagine del sito si passa in 30-200 ms anche con la CPU rallentata: non c'era altro da correggere lì.

## Azioni successive

Chi cambia l'avvio della pagina: /api/stato e /api/io si prendono con prendiPresto, non con un fetch nuovo. Chi aggiunge una pagina per entrare: chiamare sveglia(). Da decidere con Sergio: Neon a pagamento per togliere l'ultimo secondo dopo 5 minuti di silenzio; dividere main.js (1,3 MB) per gioco; lo script di Cloudflare Web Analytics bloccato dalla CSP.
