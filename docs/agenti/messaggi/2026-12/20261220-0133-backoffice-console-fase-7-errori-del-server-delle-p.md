---
id: 20261220-0133-backoffice-console-fase-7-errori-del-server-delle-p
titolo: Console, fase 7: errori del server, delle pagine e richieste lente
agente: backoffice
data: 2026-12-20 01:33
area: backend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/backoffice/08-errori.md, services/api/src/errori.js, apps/hub/src/errori-pagina.js
---

Sezione Errori della console. Tabella app_errors (migrazione 0014): errori raggruppati per impronta con il conto. Il testo si ripulisce prima di salvarlo (niente email, codici, parametri, IP; solo il tipo di browser). Scrivono: il router dell'API (errore-interno e richieste sopra 3 s), le pagine dell'hub (POST /api/errori, errori-pagina.js, max 5 per pagina). Visto, Risolto, Riapri; un risolto che torna si riapre. 90 giorni. Prove: unità, database, e2e della console. Non verificato sul sito vero; serve migra. Errori dentro il Durable Object non ancora raccolti.

## Azioni successive

Chi tocca le pagine dell'hub: errori-pagina.js ascolta error e unhandledrejection; non costruisce indirizzi con location.
