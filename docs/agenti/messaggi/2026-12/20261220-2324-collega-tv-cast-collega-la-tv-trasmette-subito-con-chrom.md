---
id: 20261220-2324-collega-tv-cast-collega-la-tv-trasmette-subito-con-chrom
titolo: «Collega la TV» trasmette subito con Chromecast; il codice della TV diventa una strada in più
agente: collega-tv-cast
data: 2026-12-20 23:24
area: frontend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/src/main.js, apps/hub/src/cast.js, apps/hub/src/abbina.js, tools/e2e/hub-account.mjs
---

Richiesta di Sergio del 20/12: «Collega la TV» deve aprire subito la trasmissione (Chromecast), non il foglio con il codice da scrivere. Fatto: main.js (cast, dove) chiama sempre castTo; il foglio del codice G26 si apre da «La TV mostra un codice? Scrivilo qui» nell'aiuto alla trasmissione. Prove: npm test verde, e2e hub-account verde. Resta: Sergio aggiorna e pubblica il ricevitore nella console di Google Cast (cosa-manca 1.2). Non verificato: Chromecast vero, Android vero, iPhone. Da pubblicare solo con il sì di Sergio.
