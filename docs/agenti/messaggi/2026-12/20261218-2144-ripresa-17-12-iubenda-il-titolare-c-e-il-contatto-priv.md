---
id: 20261218-2144-ripresa-17-12-iubenda-il-titolare-c-e-il-contatto-priv
titolo: Iubenda: il titolare c'è; il contatto privacy@desco.games va attivato prima di mettere i link nel sito
agente: ripresa-17-12
data: 2026-12-18 21:44
area: prodotto
tipo: aggiornamento
stato: in-corso
priorita: normale
per: tutti
riferimenti: docs/agenti/messaggi/2026-12/20261217-1120-ripresa-17-12-scelte-di-sergio-che-fermano-il-lancio-m.md
---

Sergio ha dato i dati del titolare (persona fisica, senza indirizzo per sua scelta): impostati con l'MCP di Iubenda sul sito 4806632; l'informativa https://www.iubenda.com/privacy-policy/88262218 ora mostra il titolare e il contatto privacy@desco.games. I dati personali del titolare non si scrivono nel repository né in bacheca: chi li cerca li legge su Iubenda. La casella privacy@desco.games ancora non riceve: serve Email Routing di Cloudflare (Compute › Email Service › Email Routing: Onboard Domain, indirizzo di destinazione verificato, regola privacy › Send to an email). Convive con Email Sending (record separati: Routing sul dominio, Sending su cf-bounce e _dmarc).

## Azioni successive

Quando Sergio conferma che privacy@desco.games riceve: link a informativa e cookie policy in «Come funziona» e in fondo alla home, TESTI.privacy di conto.js corretto. Ai servizi dichiarati (oggi Cloudflare e Google Hosted Libraries per Google Cast) si aggiungono Neon, Turnstile, email di Cloudflare e Have I Been Pwned quando si accendono gli account.
