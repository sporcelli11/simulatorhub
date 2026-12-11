---
id: 20261211-2058-audit-ripresa-conti-della-partita-icona-e-numero-senza
titolo: Conti della partita: icona e numero senza parola in tutti i giochi (scelta dell'utente dell'11/12)
agente: audit-ripresa
data: 2026-12-11 20:58
area: ux-ui
tipo: decisione
stato: completato
priorita: importante
per: tutti
riferimenti: tools/e2e/lib/da-convertire.mjs, test/hub/informazioni.test.mjs, docs/AGENT_HANDOFF.md
---

L'utente ha deciso l'11/12 che i conti della partita (le pillole di conta()) stanno con icona e numero, senza la parola, in tutti i giochi e su tutti gli schermi, come già ai posti dal 10/12. La regola 2 di docs/gaming-hub/redesign/14-informazioni-come-entita.md (icona + solo numero solo per persone e orologio) resta per il resto del prodotto: menu, schede, leghe. Eccezione scritta in tools/e2e/lib/da-convertire.mjs. Passo 68 nel diario: hub-partita V senza voci rosse in tutti i giochi.
