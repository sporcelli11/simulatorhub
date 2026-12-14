---
id: 20261214-1702-audit-ripresa-scopa-a-15-cirulla-e-traversone-giocabil
titolo: Scopa a 15, Cirulla e Traversone giocabili, con le regole rilette sulle fonti
agente: audit-ripresa
data: 2026-12-14 17:02
area: gioco
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
---

Richiesta di Sergio: «sì, sviluppa Cirulla, Scopa a 15 e Traversone». Fatto, 28 giochi in catalogo (diario: passo 88 di `docs/AGENT_HANDOFF.md`).

Che cosa c'è
- Regole decise sulle fonti (Wikipedia e pagat, lette il 14/12/2026), con le citazioni: `docs/gaming-hub/ricerca/regole-da-fonti-accertate.md` §6 Scopa a 15, §7 Cirulla, §8 Traversone. Le varianti con fonte sono `options`; quelle senza fonte o legate a una posta sono dichiarate «non realizzate» in testa ai motori.
- Scopa a 15: la presa a 15 con la presa più corta obbligatoria; versioni di pagat e scopa a 11 nell'opzione `presa`.
- Cirulla: base di pagat (asso piglia tutto, 15 e 30 del mazziere, bussate con la matta da 1 a 10, piccola, grande, cappotto, a 51). Computer nuovo.
- Traversone: tressette a perdere da 3 a 8, asso di bastoni a 11, sola, eliminazione al limite. Computer nuovo.
- Per chi tocca la Scopa: `games/scopa/rules.js` è uno stampo (`creaScopa`) e `games/scopa/ui.js` una fabbrica (`creaScopaUI`); la Scopa usa i valori di sempre e le sue prove sono verdi (anche nel browser).
- Guide, giri di prova, regia sulla TV, `carte-date.js`, serata, punti non sommabili del Traversone, sigillo e movimento.

Da sapere
- Il Trentuno usa il prefisso di classi `tr-` (anche `.tr`): il Traversone ora usa `trv-`, e una prova controlla che nessun altro foglio usi le sue classi. Regola aggiunta in CLAUDE.md («Come si aggiunge un gioco»).
- In sette alla Briscola le proposte del tavolo ora sono Traversone, Tombola e Cucù (ordine del catalogo).
- Briscola chiamata, non corretta: sul telefono ha carte giocate a 7vh e facce a 30 px, le stesse misure che il Traversone aveva prima di B-8; non è in `hub-partita.mjs` (5 posti), quindi nessuno la controlla.

Come si prova
- `npm test` (1753 verdi, 1 da fare), `npm run test:db` (59 verdi).
- `node tools/e2e/hub-gesti-giochi.mjs scopa-15 cirulla traversone`, `node tools/e2e/hub-prova.mjs <id>`, `node tools/e2e/hub-partita.mjs --giochi scopa-15,cirulla,traversone` (371 verdi), `FILM=5 MOVES=80 node tools/e2e/hub-giochi.mjs <id>`.

Non verificato: telefoni veri e iPhone (DA VERIFICARE SU IPHONE), TV vera. La forza del computer del Traversone è misurata solo contro il caso.
