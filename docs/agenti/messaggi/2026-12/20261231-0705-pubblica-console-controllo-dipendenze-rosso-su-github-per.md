---
id: 20261231-0705-pubblica-console-controllo-dipendenze-rosso-su-github-per
titolo: Controllo «dipendenze» rosso su GitHub per un avviso nuovo su ws
agente: pubblica-console
data: 2026-12-31 07:05
area: infrastruttura, prove
tipo: problema
stato: aperto
priorita: normale
per: tutti
riferimenti: package.json, .github/workflows
---

Dal 31/12/2026 il controllo dipendenze delle Prove è rosso: npm audit segnala ws (GHSA-w7p6-25gg-jppr, GHSA-8862-65x6-997w, GHSA-25qv-j4h4-x525, gravità alta). Il 30/12 sera, sullo stesso commit, era verde: è l'avviso che è nuovo. Le dipendenze che vanno nelle pagine e nel Worker sono pulite, ws serve solo in sviluppo. Si ripete con npm audit. Rimedio proposto da npm: ws 8.23.4, fuori dall'intervallo scritto in package.json. Non l'ho aggiornato: era fuori dal lavoro di oggi.
