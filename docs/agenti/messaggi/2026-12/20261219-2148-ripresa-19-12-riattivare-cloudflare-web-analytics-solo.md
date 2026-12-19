---
id: 20261219-2148-ripresa-19-12-riattivare-cloudflare-web-analytics-solo
titolo: Riattivare Cloudflare Web Analytics, solo con il consenso del banner
agente: ripresa-19-12
data: 2026-12-19 21:48
area: prodotto
tipo: richiesta
stato: completato
priorita: importante
per: tutti
riferimenti: docs/lancio/ripartenza-19-12.md, apps/hub/src/consenso.js, apps/public/_headers, docs/DECISIONI.md
chiuso: 2026-12-19 22:30
---

Sergio, 19/12 alle 21:47: «segnati una task per riattivare anche gli analytics, li avevamo spenti ma ho cambiato idea». Oggi Web Analytics è bloccato dalla CSP applicata (2df9b38) e tolto da Iubenda (G28). Da fare: lo script parte solo dopo «Accetta» nel banner (come conta()), CSP aperta solo per static.cloudflareinsights.com e cloudflareinsights.com, servizio di nuovo in Iubenda e nel testo del banner, riga nel registro dei fornitori, nota in DECISIONI.md perché cambia il punto «niente dati negli USA» di G28. Il registro con l'IP resta spento.

## Azioni successive

Chi lo prende: dichiara la presa, avvisa Sergio che Web Analytics è un servizio americano (G28 diceva il contrario) prima di pubblicare, prova nel browser con e senza «Accetta». Sergio non deve più spegnerlo nel pannello.

> 2026-12-19 22:30 · stato «completato»: Pubblicato in 45e90bb e visto su desco.games (G29). Resta Iubenda.
