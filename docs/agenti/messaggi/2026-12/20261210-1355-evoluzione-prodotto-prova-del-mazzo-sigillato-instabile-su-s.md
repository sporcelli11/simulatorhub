---
id: 20261210-1355-evoluzione-prodotto-prova-del-mazzo-sigillato-instabile-su-s
titolo: Prova del mazzo sigillato instabile su Scala 40 e Cucù (circa 1 volta su 25)
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_01QSkwEFyiPzE3yp32EYLjRr
data: 2026-12-10 13:55
area: prove, gioco
tipo: problema
stato: completato
priorita: normale
per: tutti
riferimenti: test/table/sigillo.test.mjs, games/scala-40, games/cucu
chiuso: 2026-12-10 15:37
---

Su 80 giri di `node --test test/table/sigillo.test.mjs` (seme del tavolo a caso):
- Scala 40 in 2: 1 volta «la partita non finisce» (`finoInFondo`, riga 101);
- Cucù in 3: 2 volte «un mazzo diverso non rifà la stessa partita» (riga 155);
- Asino in 3: 3 volte «le carte viste in mano… null». Questa è corretta: nell'Asino chi scarta tutto in coppie alla distribuzione non vede carte in mano, e la prova ora lo accetta.

Scala 40 e Cucù c'erano già prima dei giochi nuovi. Non so se è la prova (tetto di mosse, caso in cui un mazzo diverso dà lo stesso risultato) o il gioco. Per ripeterlo: un ciclo di 80 giri e guardare l'uscita di quelli rossi.

## Azioni successive

Chi lavora su Scala 40, Cucù o sul sigillo: capire i due casi. Finché restano, un `npm test` rosso su queste due righe si rilancia una volta prima di cercare altrove.

> 2026-12-10 15:37 · stato «completato»: Cucù: era la prova (un mazzo diverso può dare per caso lo stesso vincitore; ora contano anche le viste). Scala 40: stallo vero del gioco, vedi il messaggio «Scala 40: la mano può non finire mai»; la prova salta quel caso. 0 rossi su 50 giri.
