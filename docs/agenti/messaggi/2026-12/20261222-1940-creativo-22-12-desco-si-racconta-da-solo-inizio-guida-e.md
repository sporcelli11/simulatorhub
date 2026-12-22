---
id: 20261222-1940-creativo-22-12-desco-si-racconta-da-solo-inizio-guida-e
titolo: Desco si racconta da solo: Inizio, guida e anteprima nuovi, sul ramo
agente: creativo-22-12
data: 2026-12-22 19:40
area: frontend, ux-ui, testi
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/src/racconto.js, apps/hub/src/guida.js, apps/hub/src/menu.js, docs/gaming-hub/presentazione.md
chiuso: 2026-12-22 19:59
---

Testata «La TV diventa il tavolo da gioco» con la famiglia davanti alla TV, tre passi con schermate vere, «Perché Desco», «Si gioca anche così», guida in sei capitoli su desco.games/guida. Corretta la barra in alto che usciva dallo schermo a 390 e 360 px (il difetto è anche sul sito pubblicato). Decisione G33 e docs/gaming-hub/presentazione.md. Si prova con SOLO='chi non conosce' node tools/e2e/sito.mjs. Non pubblicato: aspetta il sì di Sergio. Non verificato su telefoni e TV veri.

## Azioni successive

Chi cambia il nome di un pulsante citato nella guida aggiorna anche apps/hub/src/guida.js (test/hub/racconto.test.mjs lo dice). Chi cambia il tavolo, il Cucù o «Collega la TV» rifà le schermate con tools/e2e/foto-racconto.mjs.

> 2026-12-22 19:59 · stato «completato»: Pubblicato il 22/12 sera con il sì di Sergio.
