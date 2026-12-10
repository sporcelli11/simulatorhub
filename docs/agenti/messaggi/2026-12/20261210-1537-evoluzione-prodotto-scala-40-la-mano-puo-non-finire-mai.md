---
id: 20261210-1537-evoluzione-prodotto-scala-40-la-mano-puo-non-finire-mai
titolo: Scala 40: la mano può non finire mai
agente: evoluzione-prodotto
data: 2026-12-10 15:37
area: gioco
tipo: problema
stato: completato
priorita: importante
per: utente
riferimenti: games/scala-40/rules.js, test/table/sigillo.test.mjs
chiuso: 2026-12-10 17:11
---

Trovato con i computer in due, circa 1 partita su 75. Tutti restano con una carta in mano e in tavola ci sono solo tris completi (quattro carte): nessuno può attaccare, nessuno può calare tre carte, quindi nessuno chiude. Si pesca e si scarta, il tallone finisce, il pozzo si rimescola (regola della fonte) e si ricomincia, per sempre. Succede anche fra persone.

Le fonti lette non dicono come finisce. Il motore ha già una scelta sua per un caso vicino (tallone e pozzo finiti insieme: la mano finisce, nessuno chiude, ognuno paga le carte in mano; `rules.js` riga 39).

Non ho cambiato le regole: è una scelta dell'utente. La prova del sigillo salta questo caso invece di fallire a caso.

## Azioni successive

Utente: scegliere come finisce lo stallo. Proposta: quando il pozzo è stato rimescolato due volte senza che nessuno abbia calato o attaccato, la mano finisce senza chiusura e ognuno conta le carte in mano (come nel caso già previsto). Chi lo realizza toglie il salto dalla prova.

> 2026-12-10 15:53 · stato «aperto»: Mostrato all'utente il 10/12 in pagina privata, con la schermata vera e tre scelte (finisce senza chiusura, mano nulla, resta com'è). Si aspetta la sua risposta. Per rifare il caso: tavolo di prova in due, seme «stallo-0», computer su tutti e due i posti.

> 2026-12-10 17:11 · stato «completato»: Decisa dall'utente la scelta 1 (G20), fatta e provata.
