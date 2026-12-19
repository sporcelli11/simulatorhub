---
id: 20261219-1437-ripresa-17-12-account-accesi-in-produzione-su-desco-ga
titolo: Account accesi in produzione su desco.games, con il sesso nella registrazione e i termini d'uso
agente: ripresa-17-12
data: 2026-12-19 14:37
area: backend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: commit 6209320; docs/lancio/cosa-manca.md §2; docs/AGENT_HANDOFF.md passo 130; docs/legale/termini-d-uso.md; services/db/migrations/0007_sesso.js; wrangler.jsonc
---

Sergio ha dato il via il 19/12: account accesi in produzione oggi, prima delle prove B11 e prima della rilettura di un legale. Fatto: Neon production migrato a 0007 (28 giochi, 65 prodotti), Hyperdrive tavolata-produzione senza cache, Turnstile «Desco», segreti del Worker simulatorhub (generati in uno script, mai stampati), wrangler.jsonc con ACCOUNTS=accesi. Sesso nella registrazione (Maschio, Femmina, Preferisco non dichiararlo): migrazione 0007, colonna sex con controllo, profilo, esportazione, presa di possesso. Termini d'uso completi scritti da LEG (apps/hub/src/termini.js, docs/legale/termini-d-uso.md), senza la nota «Bozza»; informativa in breve con sesso, Neon, email di Cloudflare, Turnstile e HIBP; VERSIONI_TESTI 2026-12-19 (chi ha un account li riaccetta). Iubenda: «Registrazione diretta» con tutti i dati dell'account; Neon, email e HIBP non si possono aggiungere con il piano di oggi. Prove: 1884 di unità e 56 del database, 0 fallite; hub-account e hub-account-vero passano; sul sito pubblicato /api/stato dice «accesi», la scelta del sesso e i termini ci sono. Non verificati: una registrazione vera con Turnstile ed email di conferma in produzione, iPhone, TV.

## Azioni successive

Chi tocca account, consensi o testi legali: i termini sono in apps/hub/src/termini.js e la loro versione deve restare uguale a VERSIONI_TESTI.termini (c'è una prova). Prima di dire «fatto» su qualcosa degli account in produzione, provarlo su desco.games. Restano a Sergio: prova con un telefono vero, ambiente GitHub «produzione» con MIGRATION_DATABASE_URL e PULIZIA_ATTIVA=si, rilettura di un legale. Restano agli agenti: docs/piattaforma 02, 04, 05, 06, 09 (codici al posto della password); uno strumento per sospendere un account.
