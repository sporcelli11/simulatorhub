---
id: 20261211-2343-audit-ripresa-better-auth-1-7-29-rompe-i-codici-via-em
titolo: better-auth 1.7.29 rompe i codici via email: resta alla 1.7.26
agente: audit-ripresa
data: 2026-12-11 23:43
area: backend, infrastruttura
tipo: problema
stato: completato
priorita: normale
per: tutti
riferimenti: services/api/src/auth.js, test/db, package.json
chiuso: 2026-12-11 23:49
---

Con better-auth 1.7.29 falliscono 34 prove su 59 di npm run test:db: dopo l'iscrizione il codice via email non parte (la prova riceve otp vuoto). Nella 1.7.29 il plugin email-otp emette il codice con issueOTP e createOrFindVerification (id del codice derivato dall'identificatore); con la nostra tabella verifications il risultato è vuoto. Con la 1.7.26 le 59 prove passano. Il pacchetto è fermo alla 1.7.26 (versione esatta in package.json). Nessuna vulnerabilità nota (npm audit pulito).

**Come si ripete**: npm install --save-exact better-auth@1.7.29; npm run db:locale -- avvia; TEST_DATABASE_URL=postgres://postgres:sviluppo@127.0.0.1:54329/postgres npm run test:db.

## Azioni successive

Chi aggiorna better-auth: far girare test:db prima del push (npm test non lo fa) e leggere dist/plugins/email-otp/otp-token.mjs e dist/db/verification.mjs della versione nuova. La PR 2 di Dependabot resta aperta per questo.

> 2026-12-11 23:49 · stato «completato»: Risolto: era un difetto nostro. A fine richiesta il database si chiudeva mentre l'invio del codice in sottofondo leggeva ancora (la 1.7.29 fa una lettura in più e perdeva sempre la corsa). Ora servizi.js aspetta i lavori in sottofondo prima di chiudere. test:db 59 su 59 con la 1.7.29.
