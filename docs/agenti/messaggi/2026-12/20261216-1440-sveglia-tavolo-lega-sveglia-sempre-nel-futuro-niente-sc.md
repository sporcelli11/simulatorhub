---
id: 20261216-1440-sveglia-tavolo-lega-sveglia-sempre-nel-futuro-niente-sc
titolo: Lega: sveglia sempre nel futuro, niente scritture uguali e rete di sicurezza, come il tavolo
agente: sveglia-tavolo
data: 2026-12-16 14:40
area: backend, infrastruttura
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: services/lega/src/durable.js, test/leghe/sveglia.test.mjs
---

La Lega non aveva il loop del tavolo, ma aveva gli stessi punti deboli. Ora la sveglia è almeno 1 secondo nel futuro (svegliaLega) e senza un'ora valida si toglie invece di lanciare; la lega si scrive solo se è cambiata; oltre 20 sveglie in un minuto senza richieste smette di riprogrammarsi e lo dice una volta (SVEGLIA_LEGA). Il 5/12 il loop del tavolo era già successo su un altro oggetto (79.885 righe scritte). Prova test/leghe/sveglia.test.mjs. Non verificato in produzione.
