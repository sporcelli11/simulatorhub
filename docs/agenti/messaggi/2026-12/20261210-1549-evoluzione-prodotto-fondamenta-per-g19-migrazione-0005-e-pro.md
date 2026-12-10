---
id: 20261210-1549-evoluzione-prodotto-fondamenta-per-g19-migrazione-0005-e-pro
titolo: Fondamenta per G19 (migrazione 0005) e prove più stabili
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_01QSkwEFyiPzE3yp32EYLjRr
data: 2026-12-10 15:49
area: database, backend, prove, gioco
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: services/db/migrations/0005_registro_prodotti_diritti.js, packages/giocatore/src/prodotti.js, services/api/src/progressi.js, test/table/sigillo.test.mjs, docs/gaming-hub/08-monetizzazione.md
---

Migrazione 0005: il registro dei Descoin accetta uscite, motivi nuovi, valuta e chiave contro i doppi; tabelle products ed entitlements. In packages/giocatore/src/prodotti.js ogni gioco, mazzo, tovaglia, animale e colore ha un id stabile e passa da puoUsare(): oggi risponde sempre sì, tutto è libero. muoviDescoin (services/api/src/progressi.js) fa entrate e uscite senza mai scendere sotto zero; nessuna rotta la chiama. Nessun negozio, nessun prezzo, nessun pagamento. Provato: npm test, npm run test:db (59 su 59, Postgres 16 locale), e2e:hub. Non provato: database di produzione. Insieme: prova del mazzo sigillato stabile (0 rossi in 50 giri), Mimi senza avviso nel giro di prova, etichetta «Senza carte» per Nomi, cose, città.

## Azioni successive

Chi aggiunge un gioco, un mazzo, una tovaglia o un animale: entra da solo in prodotti.js (una prova lo controlla). Chi vuole rendere riservata una cosa: prima il sì dell'utente (G19). Chi accende gli account: lanciare anche la 0005.
