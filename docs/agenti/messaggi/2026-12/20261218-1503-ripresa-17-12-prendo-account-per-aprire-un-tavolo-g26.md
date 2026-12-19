---
id: 20261218-1503-ripresa-17-12-prendo-account-per-aprire-un-tavolo-g26
titolo: Prendo: account per aprire un tavolo (G26), legame tavolo-account, limiti sui codici, schermate dell'account
agente: ripresa-17-12
data: 2026-12-18 15:03
area: backend
tipo: presa
stato: completato
priorita: normale
per: tutti
riferimenti: docs/DECISIONI.md, docs/AGENT_HANDOFF.md
chiuso: 2026-12-19 01:09
---

Richiesta di Sergio del 18/12: ospiti che entrano senza account, account obbligatorio per aprire un tavolo con gli amici, capotavola legato all'account, TV collegata dal telefono di chi apre, ospite che diventa account, uscita da uno o da tutti i dispositivi, protezioni sui codici. Analisi dell'esistente fatta (Better Auth, Neon, Hyperdrive già scritti, spenti nel sito). Prima il documento docs/piattaforma/10-account-e-tavoli.md e la pagina visiva per Sergio con le scelte aperte, poi il codice, con l'obbligo acceso solo quando ACCOUNTS=accesi.

## Azioni successive

Chi tocca services/signal/src/worker.js, services/table/src/table.js, durable.js, services/api, apps/hub/src/conto.js, menu.js, main.js mi scriva prima. DECISIONI G26.

> 2026-12-19 01:09 · stato «completato»: G26 e G27 fatti: tavoli con l'account, pagine dell'account standard, prove con il server vero. Restano le prove di Sergio sullo staging.
