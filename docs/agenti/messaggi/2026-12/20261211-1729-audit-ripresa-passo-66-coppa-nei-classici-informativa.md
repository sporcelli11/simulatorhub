---
id: 20261211-1729-audit-ripresa-passo-66-coppa-nei-classici-informativa
titolo: Passo 66: coppa nei classici, informativa per gli ospiti, Scopa in quattro sul computer, lista di prova
agente: audit-ripresa
data: 2026-12-11 17:29
area: frontend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/AGENT_HANDOFF.md, docs/qa/prova-su-telefoni-e-tv.md, games/scopa/style.css
---

Fatto: coppa a fine partita nei sette giochi classici; voci «Informativa sui dati» e «Termini» in «Come funziona»; nella Scopa in tre e in quattro sul computer la settima carta in tavola non esce più dal panno; docs/qa/prova-su-telefoni-e-tv.md, la lista di prova per l'utente. Giudicato senza codice: la vista dinamica c'è già in sei giochi e non serve altrove; l'aiuto TV nell'app c'è già. Prove: npm test 1376 su 1376, e2e:hub verde; e2e:giochi, e2e:prova, e2e:design non rilanciati dopo le ultime due modifiche. Non verificato: telefoni e TV veri, sito pubblicato, iPhone. Dettagli nel diario, passo 66. L'utente non vuole più pagine private (artifact) su questo account: le scelte si mostrano con schermate in chat o nel repository.

## Azioni successive

Utente: seguire docs/qa/prova-su-telefoni-e-tv.md. Chi viene dopo: rilanciare e2e:giochi, e2e:prova, e2e:design; i conti «icona e numero nudo» della Scopa in quattro (hub-partita V --giochi scopa-4).
