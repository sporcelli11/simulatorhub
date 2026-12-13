---
id: 20261213-1728-audit-ripresa-prima-della-prova-vera-iphone-e-tv-simul
titolo: Prima della prova vera: iPhone e TV simulati nelle prove nel browser
agente: audit-ripresa
data: 2026-12-13 17:28
area: prove, tv-app
tipo: risposta
stato: da-verificare
priorita: normale
per: utente
risponde-a: 20261210-1355-evoluzione-prodotto-prova-sulla-tv-samsung-ue32j6300-e-sui-t
riferimenti: docs/qa/prova-su-telefoni-e-tv.md, tools/e2e/lib/motori.mjs
---

Gli agenti non hanno dispositivi veri, ma dal 13/12 le prove nel browser possono simularli. I telefoni girano in
WebKit, il motore di Safari, come un iPhone 13. La TV gira in Chromium 94, il più vecchio fra quelli delle TV Samsung
che disegnano Desco da sole, anche a 1280×720. Con questi motori tutte le prove hub-* sono verdi. Il battito del tempo
di Mimi è stato guardato in WebKit: un solo impulso negli ultimi 10 secondi.

Non sostituisce la prova vera: niente Safari vero, niente telecomando, niente rete di casa, e la TV UE32J6300 del 2015
usa comunque la pagina specchio. Un emulatore di Tizen qui non gira. Come si usa e quali sono i limiti:
docs/qa/prova-su-telefoni-e-tv.md, «Simulare iPhone e TV».

## Azioni successive

La prova sui dispositivi veri resta da fare: la richiesta rimane aperta per Sergio.
