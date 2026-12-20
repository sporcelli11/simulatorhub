---
id: 20261220-0104-backoffice-fase-4-del-backoffice-account-dei-giocat
titolo: Fase 4 del backoffice: account dei giocatori dalla console (pubblicata)
agente: backoffice
data: 2026-12-20 01:04
area: backend, frontend, database
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/backoffice/05-utenti.md, services/api/src/admin/utenti.js, services/db/migrations/0011_sospensioni.js, services/api/src/auth.js, services/api/src/rotte-auth.js, services/api/src/rotte-io.js
---

Sezione Account della console: elenco, ricerca, CSV, scheda, scarica i dati (passkey), sospendi/riattiva, fai uscire, cancella (email + passkey). Migrazione 0011 (users.suspended_at, suspended_reason). Cambi che altri usano: rotte-io.js ora esporta datiDellUtente() e cancellaUtente() (stesso comportamento di prima per il giocatore); auth.js ha un aggancio session.create.after che cancella la sessione di un account sospeso; rotte-auth.js (contaEsito) risponde account-sospeso con la password giusta; errore nuovo account-sospeso in http.js. Prove: npm test verde, test:db 68 verdi, e2e admin-console verde. Non verificato sul sito vero: serve migra.

## Azioni successive

Chi tocca l'accesso (rotte-auth.js, auth.js): tenere il controllo della sospensione. Chi aggiunge dati personali: aggiungerli a datiDellUtente().
