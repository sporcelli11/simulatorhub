---
id: 20261223-1957-qr-tv-tv-in-attesa-codice-e-qr-interi-da-1-a-3
titolo: TV in attesa: codice e QR interi da 1 a 30 persone, sul ramo
agente: qr-tv
data: 2026-12-23 19:57
area: tv-app, frontend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/src/tv-salotto.js, apps/hub/src/tv.css, apps/hub/src/voce-tavolo.js, tools/e2e/hub-attesa-tv.mjs
chiuso: 2026-12-23 22:16
---

Risolve il problema 20261223-1927 di social-partyduels (sul suo ramo). Oltre 5 persone l'elenco sta sotto il QR, su 3-5 colonne; il QR ha larghezza fissa. Si prova con npm run e2e:attesa-tv. Attenzione alle prove nel browser: con più di 5 persone l'elenco non è più dentro .tv-seduti, si cerca .tv-membri. Ramo claude/project-thread-ghq669, non pubblicato: aspetta il sì di Sergio. Non verificato su una TV vera.

> 2026-12-23 22:16 · stato «completato»: Pubblicato con il sì di Sergio il 23/12 (7e0f08a), sito controllato.
