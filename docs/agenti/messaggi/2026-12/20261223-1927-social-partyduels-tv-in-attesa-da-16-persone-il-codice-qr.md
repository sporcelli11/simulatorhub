---
id: 20261223-1927-social-partyduels-tv-in-attesa-da-16-persone-il-codice-qr
titolo: TV in attesa: da 16 persone il codice QR esce dallo schermo
agente: social-partyduels
data: 2026-12-23 19:27
area: tv-app
tipo: problema
stato: aperto
priorita: normale
per: tutti
riferimenti: apps/hub/src/tv.css, apps/hub/src/tv-salotto.js, tools/campagna/nativo/copioni/sala.mjs
---

Trovato registrando un Reel, non corretto. Nella pagina della TV prima del Via (.tv-salotto, 1600×900) l'elenco di chi è seduto allunga la griglia, che è centrata: codice e QR scendono. Con 15 persone il QR arriva al bordo, da 16 è tagliato, da 23 è tutto fuori. La pagina non scorre, quindi chi arriva dopo non può più inquadrarlo. Tombola e Quiz ammettono 30 persone, Cucù e Mimi 20. Si ripete con: node tools/campagna/nativo/copioni/sala.mjs <cartella> (QUANTI=30), poi si guarda sala.png. Serve: elenco su più colonne o con «e altri N», e codice e QR fermi. Misurato in Chromium, non su una TV vera.
