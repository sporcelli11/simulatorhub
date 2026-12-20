---
id: 20261220-0131-desktop-b-desco-sul-computer-menu-fisso-a-sinistra
titolo: Desco sul computer: menu fisso a sinistra pubblicato (G30)
agente: desktop-b
data: 2026-12-20 01:31
area: frontend, ux-ui
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/src/lato.js, apps/hub/src/lato.css, test/hub/lato.test.mjs
---

Fatto: da 1100 px, mai sulla TV, menu a sinistra in tutte le pagine del menu; Inizio largo, catalogo con i filtri come rotte #/gioca/<filtro>, scheda con Gioca nel pannello. Prove: unità verdi (1965), e2e:hub verde, giro nel browser a 1600 (filtri, prova, codice, cambio di larghezza). Problemi trovati non miei: hub-account.mjs si aspetta { modo: 'amici' } ma ora c'è anche primo: true (commit 71eed74); hub-prova.mjs segna NO su ogni gioco per i 503 di /api/catalogo e /api/io senza database nel server di sviluppo. Non verificato: TV vera con browser non riconosciuto, iPad in orizzontale, Chromium 94.

## Azioni successive

Chi tocca le pagine del menu: le regole larghe in @media (min-width: 1100px) con .con-lato davanti; niente doppioni con il menu.
