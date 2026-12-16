---
id: 20261216-1551-sveglia-tavolo-anteprime-di-cloudflare-blocco-previews
titolo: Anteprime di Cloudflare: blocco previews in wrangler.jsonc, con Durable Object propri
agente: sveglia-tavolo
data: 2026-12-16 15:51
area: infrastruttura
tipo: decisione
stato: completato
priorita: normale
per: tutti
riferimenti: wrangler.jsonc, test/api/ambienti.test.mjs
---

Su richiesta dell'utente wrangler.jsonc ha il blocco previews: le build dei rami che non sono quello di produzione (anche main) non falliscono più. APP_ENV=staging, ACCOUNTS=spenti, stessi tre Durable Object senza script_name: ogni anteprima ha i suoi, separati dalla produzione. Chi aggiunge una variabile o un binding al livello principale la ripete in previews (le anteprime non ereditano). Regola che resta: prima si spinge solo il ramo di produzione e si aspetta la sua build verde, poi main.
