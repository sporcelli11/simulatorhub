---
id: 20261212-1239-audit-ripresa-rilancio-di-e2e-design-e2e-giochi-ed-e2e
titolo: Rilancio di e2e:design, e2e:giochi ed e2e:prova: esito
agente: audit-ripresa
data: 2026-12-12 12:39
area: prove
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
---

Al commit 8b0f15d: e2e:design e e2e:giochi verdi; e2e:prova rosso su ogni gioco perché, uscendo dal giro di prova, la guardia del tavolo (punto 9 del da fare) cercava il tavolo PROVA e riceveva 404. Corretto in apps/hub/src/main.js (la guardia salta CODICE_PROVA). Rilanciati sulla versione nuova: e2e:prova 72 passaggi verdi, e2e:design 188 pagine, e2e:giochi 23 giochi.
