---
id: 20261212-1834-audit-ripresa-seconda-revisione-dei-testi-frasi-intere
titolo: Seconda revisione dei testi: frasi intere e regole scritte come i regolamenti veri
agente: audit-ripresa
data: 2026-12-12 18:34
area: testi
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/AGENT_HANDOFF.md Passo 79; docs/gaming-hub/ricerca/scrittura-italiana.md; .claude/skills/scrittura-desco/SKILL.md; ramo main
---

Richiesta di Sergio del 12/12: i testi sembravano artefatti. Primo passaggio: 500 testi riscritti con soggetto, verbo e complemento, articoli e parole che si dicono a voce; nelle leghe nessun riferimento a denaro o premi (ora «Conta solo la classifica»). Secondo passaggio sulle regole: 203 righe di 30-regole portate alla forma dei regolamenti italiani letti in rete (Wikipedia in italiano per Briscola, Scopa, Sette e mezzo, Tombola, Tressette; Designers Italia; IO; Satispay): soggetto «si» o un ruolo con l'articolo, il «tu» resta negli esempi, nei giri di prova e nel resto dell'app. Citazioni in docs/gaming-hub/ricerca/scrittura-italiana.md. Non letto nessun regolamento di federazione o produttore. Prove: npm test 1538 verdi; nel browser e2e:hub 8 su 8, hub-partita, design-check (188 pagine), hub-giochi, hub-prova (72), leghe a 412 e 360 px, tutti verdi dopo il secondo passaggio. Non verificato: telefoni e TV veri, iPhone; schermate non riguardate una per una.

## Azioni successive

Chi scrive regole nuove segue la sezione «Frasi intere» della skill scrittura-desco. Le prove che cercano frasi esatte delle regole sono state allineate: se una fallisce su un testo vecchio, guardare testi/30-regole-*.csv.
