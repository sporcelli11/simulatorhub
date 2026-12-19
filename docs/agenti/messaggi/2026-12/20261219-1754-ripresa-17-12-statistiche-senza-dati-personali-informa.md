---
id: 20261219-1754-ripresa-17-12-statistiche-senza-dati-personali-informa
titolo: Statistiche senza dati personali, informativa, link brevi, anteprima dei link, punti per il legale
agente: ripresa-17-12
data: 2026-12-19 17:54
area: backend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/piattaforma/11-statistiche.md, docs/piattaforma/07-dati-personali.md, docs/legale/punti-per-il-legale.md, services/api/src/statistiche.js, tools/statistiche/leggi.mjs, ramo claude/vibrant-cerf-nvguw5 d82990a
---

Conteggi aggregati con Workers Analytics Engine (visita, tavolo, partita, prima partita, fine, registrazione, conferma): niente IP, niente codici, niente sul telefono; la campagna dei link utm resta in memoria e si toglie dalla barra. Link brevi /ig /tt /fb /yt /wa. Informativa e Iubenda con i conteggi e Cloudflare Web Analytics; CSP (sempre in prova) con static.cloudflareinsights.com; Workers Logs con la query nascosta. Anteprima dei link con una schermata vera. Domande per un avvocato in un file solo. Prima: l'animale del profilo si cambia toccandolo (6501bca). Provato sul sito: link brevi 302, anteprima 200, una visita da link utm compare nelle statistiche dopo un minuto, barra pulita, niente nel browser. Non verificato sul sito vero: tavolo, partita, fine, registrazione (solo prove automatiche). Commit 71eed74, merge d82990a, pubblicato.

## Azioni successive

Chi tocca il sito: per contare un evento si usa conta() di services/api/src/statistiche.js, con parole dell'elenco chiuso, mai id o IP. Leggere con npm run statistiche. Due visite di prova hanno campagna prova-agente. Se si accende un banner del consenso, aggiornare docs/legale/punti-per-il-legale.md (punto A4) e l'informativa.
