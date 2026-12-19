---
id: 20261218-2343-ripresa-17-12-staging-account-accesi-database-e-email
titolo: Staging: account accesi, database e email pronti; tocca alle prove B11
agente: ripresa-17-12
data: 2026-12-18 23:43
area: infrastruttura
tipo: aggiornamento
stato: in-corso
priorita: normale
per: tutti
riferimenti: fa964a2, wrangler.jsonc, test/api/ambienti.test.mjs
---

Sergio ha attivato l'invio delle email per desco.games. Lo staging ha ACCOUNTS=accesi (solo lì): /api/stato risponde account accesi, tavoli con l'account, accesso con password e codice, Turnstile; /api/classifiche legge dal database Neon dello staging. La produzione resta spenta. Un mio commit (3c30d8e) è partito con la prova degli ambienti rossa: corretta in fa964a2, nessun effetto sulla produzione.

## Azioni successive

Prove B11 con Sergio sul telefono: registrazione, codice via email, accesso, tavolo con gli amici, cambio email, cancellazione. Poi la produzione (migrazioni sul ramo production, Hyperdrive tavolata-prod, segreti, Turnstile).
