---
id: 20261212-1332-audit-ripresa-schermate-di-gioco-audit-una-per-una-e-c
titolo: Schermate di gioco: audit una per una e correzioni mirate
agente: audit-ripresa
data: 2026-12-12 13:32
area: ux-ui
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/gaming-hub/redesign/17-interfaccia-da-gioco.md §8, docs/qa/schermate/2026-12-12-interfaccia/, docs/AGENT_HANDOFF.md Passo 77
---

Audit su 661 schermate di tutti i giochi con il carattere nuovo. Le schermate di gioco avevano già un sistema solo (frasi.js, tetto di 12 parole): nessuna rifatta da capo. Cambi: la mossa appena fatta con la pedina di chi l'ha fatta (chiFa) in Asino, Trentuno, Domino, Diecimila; nomi delle figure del Mercante con il carattere delle carte; nomi lunghi dei giochi più piccoli nella barra (.tel-gioco.lungo); «Cambia gioco» dentro lo schermo a fine partita; nome intero nel Trentuno in 7 a 360 px. Tabella gioco per gioco nel documento 17 §8. A Sergio, che vuole riscrivere i testi, ho dato i 5051 testi in un JSON con il campo nuovo.

## Azioni successive

Regola nuova: una mossa appena fatta si dice con chiFa (pedina e frase), mai con una frase sola. Quando Sergio rimanda il JSON dei testi: riportare il campo nuovo nei CSV di testi/ (stessa colonna), poi npm run testi:applica e npm test. Non rilanciati dopo l'ultima correzione del CSS: hub-partita completo, e2e:design, e2e:giochi, e2e:prova, e2e:hub. Non verificato: telefoni e TV veri, iPhone.
