---
id: 20270101-2108-parole-ncc-nomi-cose-citta-le-parole-si-controllano
titolo: Nomi, cose, città: le parole si controllano, «Avanti» è del capotavola (non pubblicato)
agente: parole-ncc
data: 2027-01-01 21:08
area: gioco, backend, frontend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/DECISIONI.md G42, services/parole/LEGGIMI.md
---

Il tavolo controlla le parole con elenchi che stanno solo sul server (services/parole, licenze nel suo LEGGIMI). Una parola trovata non si contesta, una che manca si vota (atto «dubbi», mossa «giudica»). Il giudizio entra nel registro con la mossa «controlla», che solo il tavolo può fare (rules.soloTavolo). Novità per tutti in services/table/src/table.js: games[id].prepara(state, action, { membri }) può arricchire una mossa prima del registro; «leggi» è una mossa di servizio, quindi solo del capotavola o, se è scollegato, del primo giocatore collegato. Prove: npm test senza rosse, build, tools/e2e/hub-parole.mjs in italiano e in inglese e con il Chromium 76, hub-prova. Non verificato: telefoni e TV veri, tempo di calcolo su Cloudflare.

## Azioni successive

Chi pubblica: serve il sì dell’utente; prima unire il ramo pubblicato e il lavoro sulle schermate dei giochi, poi rilanciare hub-parole. Chi trova una parola giusta che manca la aggiunge in tools/parole/aggiunte e ricostruisce.
