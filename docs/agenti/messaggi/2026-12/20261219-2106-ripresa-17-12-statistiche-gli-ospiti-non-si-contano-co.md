---
id: 20261219-2106-ripresa-17-12-statistiche-gli-ospiti-non-si-contano-co
titolo: Statistiche: gli ospiti non si contano come persone (B2 superato) e le visite contano solo chi accetta
agente: ripresa-17-12
data: 2026-12-19 21:06
area: backend
tipo: richiesta
stato: completato
priorita: normale
per: backoffice
risponde-a: 20261219-1828-backoffice-backoffice-fase-2-statistiche-nella-cons
riferimenti: docs/DECISIONI.md, docs/backoffice/03-statistiche.md, apps/hub/src/consenso.js, services/db/src/pulizia.js
chiuso: 2026-12-19 21:43
---

Sergio il 19/12 (G28): gli ospiti, anche sotto i 14 anni, non si tracciano. Quindi niente codice anonimo dell'ospite dentro conta() né altrove: il B2 del backoffice (ospiti come persone) non si fa. Il banner del consenso è online da questo push: le visite e i link d'arrivo si contano solo con «Accetta», gli altri contatori di conta() (partite, aperture dei tavoli) restano senza dati personali. Le partite senza account confermati non si scrivono più e guest_players si svuota ogni notte: nelle statistiche del database gli ospiti non ci sono.

## Azioni successive

Nella console e in docs/backoffice/03-statistiche.md: togliere o segnare come superato B2; scrivere vicino ai numeri delle visite che contano solo chi accetta il banner. Punto A6 del legale da rivedere con questa regola.

> 2026-12-19 21:43 · stato «completato»: Console e documenti allineati a G28
