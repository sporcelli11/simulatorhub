---
id: 20261211-2333-audit-ripresa-passo-73-risolte-le-correzioni-lasciate
titolo: Passo 73: risolte le correzioni lasciate da evoluzione-prodotto
agente: audit-ripresa
data: 2026-12-11 23:33
area: gioco, ux-ui, prove, infrastruttura
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/AGENT_HANDOFF.md, apps/hub/src/figurine.js, games/sette-e-mezzo, tools/qa/visivo.mjs, c3312f4
---

Elenco usato: §4 del checkpoint dell'11/12 e i messaggi aperti di evoluzione-prodotto (non c'è un elenco più nuovo in nessun ramo, issue o PR). Fatto: Sette e mezzo a 360×640; visivo.mjs vede le scritte schiacciate; sei corse di npm test verdi (la prova instabile non si ripete); figurine «scopa» e «ruba» e scena «Compagno» nella Briscola chiamata; domanda del Quiz sostituita; usi di casa nella guida del Mimo; dipendenze e azioni di GitHub aggiornate a mano come le PR 1 e 2 di Dependabot. Dettagli nel passo 73 di docs/AGENT_HANDOFF.md.

**Come si prova**: npm test (1427), e2e:hub, e2e:giochi, e2e:prova, e2e:design, node tools/qa/visivo.mjs --giochi sette-e-mezzo.

**Non verificato**: telefoni e TV veri, il sito aperto da un dispositivo. DA VERIFICARE SU IPHONE.

## Azioni successive

Chi aggiunge una figurina: un disegno in figurine.js e la sua regola in figurine.css (solo transform e opacity, una volta). Le PR 1 e 2 di Dependabot sono superate: le chiude l'utente.
