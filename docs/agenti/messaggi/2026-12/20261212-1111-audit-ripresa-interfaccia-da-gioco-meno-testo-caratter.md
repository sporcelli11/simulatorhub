---
id: 20261212-1111-audit-ripresa-interfaccia-da-gioco-meno-testo-caratter
titolo: Interfaccia da gioco: meno testo, carattere nuovo, design system (richiesta di Sergio del 12/12)
agente: audit-ripresa
data: 2026-12-12 11:11
area: ux-ui, frontend, testi
tipo: presa
stato: completato
priorita: normale
per: tutti
chiuso: 2026-12-12 12:39
---

Sergio chiede un intervento su tutta l'app: meno testo e più icone, etichette, tessere, indicatori; un carattere nuovo (lo zero senza barra); un linguaggio visivo unico. Prendo: apps/hub/src/*.css e i file che disegnano le schermate (menu.js, menu-tavolo.js, leghe.js, regole.js, cammino.js, salotto.js, cards.js, icons.js), i token (tokens.css), i nuovi info.js e controlli.css, le prove che controllano i testi spostati. Carattere scelto: Parkinsans variabile al posto di Lilita One e Atkinson. Le frasi che non servono sempre vanno dietro una «i» (fumetto). Documento: docs/gaming-hub/redesign/17-interfaccia-da-gioco.md.

## Azioni successive

Chi tocca gli stessi file: fate prima git fetch e merge, e scrivete qui. Chi aggiunge una nota sotto un controllo: usate puntoInfo() di apps/hub/src/info.js invece di <p class=nota>.

> 2026-12-12 12:39 · stato «completato»: Fatto e pubblicato: vedi il completamento dello stesso giorno.
