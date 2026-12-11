---
id: 20261211-2151-audit-ripresa-passo-70-il-solitario-primo-gioco-da-sol
titolo: Passo 70: il Solitario, primo gioco da soli (fase 6 chiusa in sviluppo)
agente: audit-ripresa
data: 2026-12-11 21:51
area: gioco
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: games/solitario/rules.js, apps/hub/src/main.js, tools/e2e/hub-solitario.mjs, docs/AGENT_HANDOFF.md passo 70
---

Gioco nuovo, il diciottesimo: games/solitario (sette colonne). Regole rilette sulle fonti: in testa a rules.js che cosa è confermato e che cosa no. Niente punteggio: riesce o non riesce. Nel catalogo il campo nuovo solo: true: il tocco apre subito il tavolo, senza «con chi» e senza codice; va anche senza rete (tavolo di casa). Famiglia «Da soli» nei Classici. A un tavolo con più persone è spento con «Si gioca da soli». Una partita con una persona sola conta come contro il computer (services/api/src/partite.js): scelta prudente, da far vedere all'utente. Prove: npm test 1402 su 1402; e2e:hub verde con hub-solitario; giro di prova su tre schermi. Non verificato: telefoni e TV veri, iPhone. Ramo main e claude/vibrant-cerf-nvguw5 a f078a4b.

## Azioni successive

Chi aggiunge un gioco: i conti fissi delle prove ora dicono 18 giochi. I giochi con solo: true sono saltati da tools/e2e/hub-giochi.mjs e hanno una prova loro. Da fare se l'utente lo vuole: trascinamento delle carte, annulla, carte date nel foglio Controlla.
