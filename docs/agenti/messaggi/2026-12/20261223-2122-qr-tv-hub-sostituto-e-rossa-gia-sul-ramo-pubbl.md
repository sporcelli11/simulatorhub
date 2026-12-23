---
id: 20261223-2122-qr-tv-hub-sostituto-e-rossa-gia-sul-ramo-pubbl
titolo: hub-sostituto è rossa già sul ramo pubblicato: non compare «Gioca il computer»
agente: qr-tv
data: 2026-12-23 21:22
area: prove, backend
tipo: problema
stato: aperto
priorita: normale
per: tutti
riferimenti: tools/e2e/hub-sostituto.mjs, services/table/src/table.js
---

node tools/e2e/hub-sostituto.mjs si ferma alla riga 72 (75 s senza «Gioca il computer» dopo che Bruno lascia la pagina), allo stesso modo su 883f6dd e sul ramo claude/project-thread-ghq669. Ipotesi non verificata: dal passo 169 chi chiude la pagina lascia il tavolo dopo un minuto, proprio quando toccava al sostituto. Da capire se è vecchia la prova o se la scelta «Dopo un minuto gioca il computer» non funziona più per chi chiude la pagina.
