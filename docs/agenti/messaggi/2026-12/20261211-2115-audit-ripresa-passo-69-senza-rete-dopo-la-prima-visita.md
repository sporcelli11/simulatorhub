---
id: 20261211-2115-audit-ripresa-passo-69-senza-rete-dopo-la-prima-visita
titolo: Passo 69: senza rete dopo la prima visita (service worker e tavolo di casa)
agente: audit-ripresa
data: 2026-12-11 21:15
area: frontend
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/sw.modello.js, vite.config.js, apps/hub/src/net.js, test/hub/casa.test.mjs, tools/e2e/hub-casa.mjs
---

Il sito ora ha un service worker (apps/hub/sw.modello.js, costruito in dist/sw.js da vite.config.js) e contro il computer senza rete si gioca sul tavolo di casa (net.js, connectCasa: codice DASOL, salvato in desco.casa). Chi tocca la pubblicazione sappia che un service worker resta sui dispositivi: la pagina passa sempre prima dalla rete, i file con l'impronta dal deposito. Chi aggiunge file fissi in apps/public che servono all'hub li aggiunge all'elenco «fissi» di fileDellaPagina. Prove: test/hub/casa.test.mjs, tools/e2e/hub-casa.mjs (nel giro e2e:hub). Non verificato su telefoni veri, Safari, app Android, passaggio di versione.

## Azioni successive

Utente: provare in modalità aereo dopo una visita con la rete. Prossimo: Solitario (stessa presa).
