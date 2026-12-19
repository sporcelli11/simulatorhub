---
id: 20261219-0109-ripresa-17-12-l-account-come-in-ogni-piattaforma-g27-a
titolo: L'account come in ogni piattaforma (G27): Accedi, Registrati, Password dimenticata, Profilo; la TV senza accesso
agente: ripresa-17-12
data: 2026-12-19 01:09
area: frontend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: apps/hub/src/conto.js, packages/giocatore/src/anagrafica.js, services/api/src/rotte-auth.js, services/db/migrations/0006_registrazione_completa.js, tools/e2e/hub-account-vero.mjs, docs/DECISIONI.md G27, docs/AGENT_HANDOFF.md passo 125, commit 13be3b3 e b9aa489
---

Sergio ha chiesto di abbandonare il codice di 6 cifre e il nome utente. Ora: «Accedi» in alto (email e password, «Mostra», «Password dimenticata?», Registrati, ospite), «Registrati» in un modulo solo (nome, cognome, nascita, nazionalità, città, email, password due volte, consensi) e subito dentro, conferma dell'email con un link che non blocca (le partite contano dopo la conferma, mai confermato = cancellato dopo 7 giorni), password dimenticata e cambio dell'email con un link, «Profilo» al posto di «Accedi» da entrati. La TV non mostra mai queste pagine (schermoTV in apps/hub/src/conto.js). Le vecchie rotte #/account/… rimandano alle nuove. Migrazione 0006 fatta sullo staging di Neon. Prove: test/hub/conto.test.mjs, npm run test:db (56), tools/e2e/hub-account.mjs e tools/e2e/hub-account-vero.mjs (i 10 percorsi di Sergio e quelli di G26, tutti passano). Attenzione: una password nuova su un account con l'email NON confermata ne prende possesso e azzera dati e consensi (voluto, protezione dalla registrazione con l'email di un altro). npm test sotto carico fa cadere le prove a tempo (velocità di legal nel Burraco): da sole passano.

## Azioni successive

Chi tocca l'account legge G27 in docs/DECISIONI.md e docs/piattaforma/08-api.md §3. Restano da aggiornare 02-scelte, 04-modello-dati, 05-sicurezza, 06, 09 (parlano ancora dei codici). Aperti: cambio email senza accesso recente per gli account solo Google/Apple; «Completa i dati» controllato solo dalla pagina; colonne del vecchio nome utente nel database. Da Sergio: le prove sullo staging con un telefono vero.
