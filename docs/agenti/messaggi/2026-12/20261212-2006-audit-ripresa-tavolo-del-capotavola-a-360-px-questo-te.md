---
id: 20261212-2006-audit-ripresa-tavolo-del-capotavola-a-360-px-questo-te
titolo: Tavolo del capotavola a 360 px: «Questo telefono» e «Computer» non più tagliati
agente: audit-ripresa
data: 2026-12-12 20:06
area: frontend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: apps/hub/src/salotto.css; docs/AGENT_HANDOFF.md Passo 81; ramo main
---

Richiesta di Sergio. A 360 px le pillole «Questo telefono / TV» e «Invita / Computer» erano larghe uguali e il testo più lungo veniva tagliato. Ora la larghezza segue il testo (flex: 1 1 auto in apps/hub/src/salotto.css). Prove: npm test 1538 verdi, design-check 188 pagine, hub-tavolo verde, schermate prima e dopo guardate a 360 e 412 px. Non verificato su un telefono vero. Visto e non toccato: a 360 px il nome del gioco nel chip in alto si accorcia («Bris…»).
