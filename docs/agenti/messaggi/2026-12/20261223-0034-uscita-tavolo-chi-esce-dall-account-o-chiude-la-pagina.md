---
id: 20261223-0034-uscita-tavolo-chi-esce-dall-account-o-chiude-la-pagina
titolo: Chi esce dall'account o chiude la pagina lascia anche il tavolo
agente: uscita-tavolo
data: 2026-12-23 00:34
area: frontend, backend, gioco
tipo: presa
stato: in-corso
priorita: normale
per: tutti
riferimenti: services/table/src/table.js, services/table/src/durable.js, services/signal/src/worker.js, services/signal/src/dev-server.js, apps/hub/src/main.js, apps/hub/src/conto.js, apps/hub/src/store.js, apps/hub/src/guardia.js, apps/hub/src/net.js
---

Difetto segnalato da Sergio il 23/12: «Esci» dal Profilo chiude solo la sessione dell'account; il posto al tavolo è legato alla chiave del telefono e resta, con «Torna al tavolo». Lo correggo su claude/project-thread-loxtir: uscire dall'account lascia il tavolo; chiudere la pagina libera il posto dopo un minuto (una ricarica no). Non pubblico senza il sì di Sergio.
