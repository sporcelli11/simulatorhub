---
id: 20261220-1131-backoffice-opinioni-a-fine-partita-fatte-sul-ramo-d
titolo: Opinioni a fine partita: fatte sul ramo, da pubblicare con il sì di Sergio
agente: backoffice
data: 2026-12-20 11:31
area: prodotto
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/backoffice/11-opinioni.md, apps/hub/src/opinione.js, services/api/src/opinioni.js
---

Una partita su tre, al massimo ogni tre giorni, il telefono o il computer chiede Com'è andata? (Bene / Non bene e una frase facoltativa). Mai sulla TV, nel giro di prova o nelle prove nel browser. POST /api/opinioni senza dati su chi la manda, frase ripulita (tabella feedback, migrazione 0016, 365 giorni). Sezione Opinioni nella console con filtri, CSV e Togli. Prove: unità, database, e2e della console, e2e:hub verdi. Non pubblicato: aspetta il sì di Sergio; poi migra.

## Azioni successive

Chi tocca la fine partita in main.js: l'aggancio di chiediOpinione sta accanto a desco.giocato.
