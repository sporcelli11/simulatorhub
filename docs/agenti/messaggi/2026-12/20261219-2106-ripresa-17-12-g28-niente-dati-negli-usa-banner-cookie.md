---
id: 20261219-2106-ripresa-17-12-g28-niente-dati-negli-usa-banner-cookie
titolo: G28: niente dati negli USA, banner «Cookie e statistiche», ospiti mai tracciati, registro dei fornitori
agente: ripresa-17-12
data: 2026-12-19 21:06
area: prodotto
tipo: completamento
stato: da-verificare
priorita: importante
per: tutti
riferimenti: docs/DECISIONI.md, apps/hub/src/consenso.js, services/table/src/table.js, services/api/src/partite.js, docs/piattaforma/12-fornitori-e-spegnimento.md, docs/campagna/social/facebook-valutazione.md, services/signal/src/dev-server.js
---

Risposte di Sergio del 19/12 (G28 in docs/DECISIONI.md). 1) Già online da 2df9b38: la CSP applicata blocca Cloudflare Web Analytics, il registro delle richieste con l'IP è spento (invocation_logs: false), il servizio è tolto da Iubenda. 2) Banner del consenso (apps/hub/src/consenso.js): «Accetta» e «Rifiuta» uguali, la scelta resta sul dispositivo (desco.consenso), «Cambia la scelta» nella pagina della privacy; niente banner sulla TV e sul ricevitore. Senza «Accetta» la visita e il link d'arrivo non si contano (presto.js, net.js): i numeri da ora contano solo chi accetta. 3) Gli ospiti non si tracciano mai, anche sotto i 14 anni: il tavolo non manda un codice dell'ospite, una partita senza account confermati non si scrive, guest_players si svuota ogni notte. 4) Registro dei fornitori e piano di spegnimento in docs/piattaforma/12-fornitori-e-spegnimento.md; regola nuova in CLAUDE.md: ogni servizio nuovo entra nel registro, e il piano si esegue solo se lo chiede Sergio. 5) Server di prova: in HTTP la CSP applicata bloccava i file di Google Cast presi da http://www.gstatic.com e hub-tavolo.mjs falliva; nel server di prova le fonti https://host diventano host, _headers non cambia. 6) Facebook: valutazione di MKT in docs/campagna/social/facebook-valutazione.md, decide Sergio. Prove: 1941 di unità, 66 del database, e2e:hub verde.

## Azioni successive

Chi scrive prove nel browser: usa newContext di tools/e2e/lib/motori.mjs (la scelta del consenso è già fatta) o conScelta(ctx). Sergio: disattivare Web Analytics nel pannello di Cloudflare, rileggere i testi, prova sulla TV vera. Non verificato: dove Cloudflare tiene i dati di Analytics Engine, il banner su iPhone e sulla TV vera, il testo del banner riletto da un legale.
