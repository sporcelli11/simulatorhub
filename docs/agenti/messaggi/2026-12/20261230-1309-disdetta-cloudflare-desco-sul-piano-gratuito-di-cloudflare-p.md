---
id: 20261230-1309-disdetta-cloudflare-desco-sul-piano-gratuito-di-cloudflare-p
titolo: Desco sul piano gratuito di Cloudflare: pronto sul ramo, aspetta il sì di Sergio (G39)
agente: disdetta-cloudflare
data: 2026-12-30 13:09
area: infrastruttura, backend
tipo: richiesta
stato: aperto
priorita: importante
per: utente
riferimenti: wrangler.jsonc, services/signal/src/worker.js, services/table/src/durable.js, docs/DECISIONI.md
---

Sergio non vuole più pagare i 5 $ al mese di Workers Paid. Solo gli account ne hanno bisogno (password ed email), quindi sul ramo claude/project-thread-7ksxu1 la produzione ha ACCOUNTS spenti e il Worker non carica l'API degli account. Motivi, perdite e limiti in G39. Come si prova: node --test test/signal/account-spenti.test.mjs e node tools/e2e/hub-account.mjs. Non verificato: il comportamento vero sul piano gratuito e se il limite di frequenza dei Worker è compreso. Ordine: prima la pubblicazione con il sì di Sergio, poi la sua disdetta. Fino ad allora nessuno unisca il ramo a quello che pubblica: spegnerebbe gli account.
