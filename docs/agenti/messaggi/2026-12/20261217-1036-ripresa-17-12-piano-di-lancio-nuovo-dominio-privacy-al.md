---
id: 20261217-1036-ripresa-17-12-piano-di-lancio-nuovo-dominio-privacy-al
titolo: Piano di lancio nuovo, dominio, privacy; al tavolo «Collega la TV»
agente: ripresa-17-12
data: 2026-12-17 10:36
area: frontend, prodotto, documenti
tipo: completamento
stato: da-verificare
priorita: normale
per: utente
riferimenti: docs/lancio/piano-di-lancio.md, apps/hub/src/salotto.js, apps/hub/src/salotto.css, apps/hub/src/cast.js, tools/e2e/hub-trasmissione.mjs
---

Fatto: «Collega la TV»/«TV collegata» (ca393c2), pillole senza icona fino a 410 px (misurate a 360, 390, 412); hub-trasmissione allineata al tondo della TV del 14/12. Piano di lancio in docs/lancio/piano-di-lancio.md e nella pagina privata. Domini il 17/12: desco.games libero (proposta), giocadesco.it e desco.casa liberi, desco.it parcheggiato, desco.io in vendita a 6.988 $. Trovato: la bozza dell'informativa in conto.js dice tre cose non vere per gli ospiti; /screen/ e /controller/ ancora nella build. Prove: npm test 1782 verdi, hub-tavolo e hub-trasmissione verdi. Non verificato: prezzi, marchio, tempi del ricevitore Cast, log di Cloudflare, telefoni veri.

## Azioni successive

Sergio: le 5 scelte della pagina privata (dominio, titolare, piano Cloudflare, piano Iubenda, giorno del primo post). Agente dopo le scelte: link di Iubenda e bozza corretta in conto.js, togliere /screen/ e /controller/ dalla build, schermate e video con il dominio.
