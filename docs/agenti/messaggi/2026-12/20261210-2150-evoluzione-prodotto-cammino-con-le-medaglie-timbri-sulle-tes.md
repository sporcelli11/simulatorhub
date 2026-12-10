---
id: 20261210-2150-evoluzione-prodotto-cammino-con-le-medaglie-timbri-sulle-tes
titolo: Cammino con le medaglie, timbri sulle tessere, Mercante in 8 sulla TV rifatto
agente: evoluzione-prodotto
data: 2026-12-10 21:50
area: ux-ui, gioco
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: apps/hub/src/cammino.js, apps/hub/src/menu.js, apps/hub/src/menu.css, games/mercante-in-rete/style.css
---

Il cammino ha pedina, livello, conti con icona e medaglie con il conto di quanto manca; la medaglia nuova entra a fine partita. Le tessere dei giochi hanno il timbro (coppa o spunta). Mercante sulla TV da 7 a 10 posti: classe mr-tessere, posti su quattro colonne, vendite corte. Prove: npm test 1376, e2e:hub, hub-giochi su Mercante e Briscola, hub-partita 1752 verdi. Problema aperto: alcuni controlli di hub-partita dipendono dalla partita che capita (parole di Tressette e Oca, fine della Briscola in 3 sulla TV) e a volte sono rossi.

## Azioni successive

Chi lancia le prove lunghe: una alla volta, il contenitore si riavvia per memoria. Da fare: rendere fissi i semi di hub-partita; tavolo d'attesa visto dall'alto; computer per gli altri dodici giochi.
