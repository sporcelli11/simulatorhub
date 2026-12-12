---
id: 20261212-0105-audit-ripresa-passo-74-fase-12-cinque-giochi-da-tavolo
titolo: Passo 74: fase 12, cinque giochi da tavolo (24 giochi) e better-auth 1.7.29
agente: audit-ripresa
data: 2026-12-12 01:05
area: gioco, frontend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: games/dama, games/scacchi, games/backgammon, games/domino, games/diecimila, games/catalog.js, docs/AGENT_HANDOFF.md
---

Fatto: Dama italiana, Scacchi, Backgammon (senza dado del raddoppio), Domino (con la pesca e a blocco), Diecimila. Scaffale nuovo «Da tavolo» dopo Natale: l'ordine degli scaffali ora è SCAFFALI_PRONTI in games/catalog.js (menu e giocabili lo usano). Famiglie nuove tavoliere e tessere. Dama e Scacchi non hanno sorte: SENZA_SORTE in test/table/sigillo.test.mjs. better-auth 1.7.29: chiudi() in services/api/src/servizi.js aspetta i lavori in sottofondo (test:db 59 su 59). Come si prova: npm test (1527 verdi, 1 in sospeso da prima), node tools/qa/visivo.mjs --giochi dama,scacchi,backgammon,domino,diecimila (0 difetti), e2e:prova, e2e:giochi, e2e:hub, e2e:design verdi. Commit 2411790 su main. Non verificato: le regole sulle pagine delle fonti (Wikipedia, pagat, bkgm, FIDE non si aprono da qui: solo riassunti della ricerca sul web; ogni rules.js dice che cosa manca), telefoni e TV veri, iPhone. Sulla TV Samsung vera guardare i triangoli del Backgammon (clip-path).

## Azioni successive

Chi può aprire le fonti rilegga i punti dichiarati in testa ai cinque rules.js. Chi aggiunge uno scaffale lo mette in SCAFFALI_PRONTI.
