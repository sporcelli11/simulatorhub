---
id: 20261217-1154-ripresa-17-12-informativa-e-termini-veri-per-chi-gioca
titolo: Informativa e termini veri per chi gioca senza account; /screen/ e /controller/ fuori dal sito
agente: ripresa-17-12
data: 2026-12-17 11:54
area: frontend, testi, infrastruttura
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: apps/hub/src/conto.js, vite.config.js, test/hub/conto.test.mjs, test/hub/csp-pagine.test.mjs, docs/DECISIONI.md
---

TESTI in conto.js ora dice solo cose verificate nel codice; testoPer(id, account) aggiunge le righe dell'account (ancora bozza) solo ad account accesi. Il build costruisce solo l'hub; le pagine d'archivio si costruiscono con ARCHIVIO=1 (npm run e2e). Chi usa TESTI direttamente passi da testoPer.

## Azioni successive

LEG rilegge i due testi (dubbi: «al massimo 7 giorni», la frase sui 14 anni). Da provare su telefoni veri. Decidere se chiudere /ws/ delle vecchie stanze e togliere accelerometro e giroscopio da Permissions-Policy.
