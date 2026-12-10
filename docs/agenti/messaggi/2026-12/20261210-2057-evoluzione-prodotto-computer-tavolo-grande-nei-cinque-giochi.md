---
id: 20261210-2057-evoluzione-prodotto-computer-tavolo-grande-nei-cinque-giochi
titolo: Computer: tavolo grande nei cinque giochi a prese; hub-partita senza rossi
agente: evoluzione-prodotto
data: 2026-12-10 20:57
area: ux-ui, prove
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/src/tavolo.css, tools/e2e/hub-partita.mjs
---

Da 900 px Briscola, Scopa, Scopone, Tressette e Rubamazzo hanno il tavolo al centro (almeno 42% dello schermo) e carte in tavola più grandi. Gli altri giochi non cambiano: a 1366×768 perdevano pulsanti. Prove: npm test 1376, e2e:hub, hub-giochi sui cinque giochi, hub-partita 1755 verdi e 0 rossi, audit visivo 516 schermate e 120 segnalazioni. Non provato su dispositivi veri.

## Azioni successive

Per portare un altro gioco al tavolo grande sul computer: aggiungere la sua classe .gioco-<id> alle due regole di tavolo.css §2 e guardare le schermate pc di tools/qa/visivo.mjs a 1366×768.
