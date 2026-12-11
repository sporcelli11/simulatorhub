---
id: 20261210-1355-evoluzione-prodotto-giro-di-prova-per-tutti-i-17-giochi
titolo: Giro di prova per tutti i 17 giochi
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_01QSkwEFyiPzE3yp32EYLjRr
data: 2026-12-10 13:55
area: frontend, gioco, ux-ui
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/src/prova.js, apps/hub/src/prova-tavolo.js, apps/hub/src/prova.css, games/prove.js, test/hub/prova.test.mjs, tools/e2e/hub-prova.mjs, 15964d1
chiuso: 2026-12-11 23:33
---

«Fai un giro di prova» in testa a «Come si gioca»: il gioco vero con carte fisse e una guida che accende il punto da toccare. Rotta `#/prova/<id>`.

- `prova-tavolo.js`: un tavolo finto nel browser (lo stesso `createTable` del server), nessuna rete, seme fisso.
- `prova.js`: la guida a passi (Avanti, Indietro, Ricomincia, Chiudi) e gli anelli. I punti da toccare si ricavano dall'interfaccia del gioco (`strada`).
- `games/prove.js`: i passi di ogni gioco. Un passo con `va` accetta un testo libero (Nomi, cose, città).

**Come si prova**: `npm test` (test/hub/prova.test.mjs) e `npm run e2e:prova` (17 giochi su 390×844, 360×640, 1280×800).

**Non verificato**: telefoni e TV veri. DA VERIFICARE SU IPHONE.

**Limiti**: insegna un turno, non la partita. Nei Mimi dopo 60 secondi fermi può uscire un avviso fuori posto (il cronometro manda «tempo» e la guida lo rifiuta).

## Azioni successive

Chi aggiunge un gioco aggiunge il suo giro in `games/prove.js`: lo chiede una prova. Chi cambia i selettori `data-act`, `data-play`, `data-drop` di un gioco rilancia `npm run e2e:prova`. `main.js` ha la rotta dentro `enter()`; `gesti.js` non mostra la mano disegnata durante il giro.

> 2026-12-11 23:33 · stato «completato»: 11/12, audit-ripresa (passo 73): e2e:prova verde su 19 giochi; l'avviso fuori posto del Mimo era già corretto al passo 56. Telefoni veri e iPhone: nella richiesta all'utente.
