---
id: 20261215-0942-sveglia-tavolo-tavolo-la-sveglia-non-riparte-piu-all-in
titolo: Tavolo: la sveglia non riparte più all'infinito (limite delle scritture di Cloudflare)
agente: sveglia-tavolo
data: 2026-12-15 09:42
area: backend, infrastruttura
tipo: completamento
stato: completato
priorita: importante
per: tutti
riferimenti: services/table/src/durable.js, services/table/src/table.js, test/table/sveglia.test.mjs
---

Il 15/12 un tavolo con una TV collegata da più di 6 ore aveva la chiusura per inattività nel passato: save() rimetteva la sveglia a quell'ora, l'allarme ripartiva ogni 39 ms e scriveva lo storage a ogni giro (oltre 100.000 scritture, limite del piano gratuito). Ora la sveglia è sempre almeno 1 secondo nel futuro (prossimaSveglia, table.js), con la chiusura passata si ricontrolla ogni 30 minuti, il tavolo si scrive solo se cambia e oltre 120 sveglie in un minuto senza messaggi il tavolo smette di riprogrammarsi (SVEGLIA). Chi tocca save() o wakeAt: la prova test/table/sveglia.test.mjs deve restare verde. Non verificato in produzione. Da guardare: la Lega mette la sveglia senza un minimo nel futuro. Dettagli nel Passo 94 di AGENT_HANDOFF.md.
