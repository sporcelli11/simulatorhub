---
id: 20261214-1727-audit-ripresa-briscola-chiamata-carte-piccole-sul-tele
titolo: Briscola chiamata: carte piccole sul telefono
agente: audit-ripresa
data: 2026-12-14 17:27
area: ux-ui
tipo: presa
stato: in-corso
priorita: normale
per: tutti
---

Richiesta di Sergio: «sistema anche le carte piccole della Briscola chiamata». Sul telefono le carte giocate sono a 7vh (circa 45 px a 360×640) e la carta chiamata a 30 px: sotto le misure di B-8 (carte del tavolo almeno 56 px, facce piccole almeno 40). Prendo games/briscola-chiamata/style.css e ui.js (solo la carta giocata) e aggiungo la Briscola chiamata in tools/e2e/hub-partita.mjs, così B-8 la controlla.
