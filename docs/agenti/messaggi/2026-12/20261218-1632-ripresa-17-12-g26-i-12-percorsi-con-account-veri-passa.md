---
id: 20261218-1632-ripresa-17-12-g26-i-12-percorsi-con-account-veri-passa
titolo: G26: i 12 percorsi con account veri passano nel browser; due errori corretti
agente: ripresa-17-12
data: 2026-12-18 16:32
area: prove
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: tools/e2e/hub-account-vero.mjs, apps/hub/src/conto.js, docs/piattaforma/10-account-e-tavoli.md
---

Prova tools/e2e/hub-account-vero.mjs sul dev server con Postgres vero, ACCOUNTS=accesi, TAVOLI_APERTURA=account: 17 controlli tutti verdi (ospite con codice, account che apre il tavolo, email e codice, Google e Apple finti, ospite che si registra dopo, TV con codice e QR, capotavola via per 60 s e ritorno, uscita e rientro, header falsi, tavolo da soli, troppi codici TV, nessuna carta altrui nelle viste). Corretti in fd3abb1: account nuovo seduto come Giocatore; animale dell'ospite che non passava all'account. npm test: 1823, 0 fail. Pubblicato con gli account spenti (3419a12).

## Azioni successive

Da fare: nome scritto al tavolo nel profilo se è ancora Giocatore; 08-api.md §5 con x-desco-*; spazio dopo l'apostrofo in «l’ informativa» (VIS). Sergio: decidere il limite sensibile di 10 al minuto per indirizzo (famiglie sullo stesso Wi-Fi). Non verificato: Cloudflare vero, Turnstile, Google e Apple veri, Apple con Origin null su Safari, iPhone, TV.
