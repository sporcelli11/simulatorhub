---
id: 20261223-1957-qr-tv-tv-del-2021-chromium-76-i-testi-della-tv
titolo: TV del 2021 (Chromium 76): i testi della TV sono circa la metà
agente: qr-tv
data: 2026-12-23 19:57
area: tv-app, frontend
tipo: problema
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/src/tv.css, apps/public/browser-aggiunte.js
chiuso: 2026-12-23 22:16
---

Trovato con Chromium 76 vero, a 1920x1080. La radice della TV è html[data-schermo=tv]{font-size:max(16px,1.5625vw)}: max() arriva con Chromium 79, quindi sulle Samsung del 2021 (Tizen 6) la radice resta a 16 px invece di 30 e ogni testo è circa la metà, in attesa e in partita. Probabile rimedio: la riga font-size:1.5625vw prima di max(). Va provato in tutti i giochi, per questo non l'ho messo qui. Inoltre i margini al posto del gap (browser-aggiunte.js) spariscono quando la pagina si ridisegna: icona e nome si toccano.

> 2026-12-23 22:16 · stato «completato»: Corretto sul ramo claude/project-thread-ghq669 con browser-misure.js: vedi il completamento «TV del 2021: scritte grandi». Da pubblicare con il sì di Sergio.
