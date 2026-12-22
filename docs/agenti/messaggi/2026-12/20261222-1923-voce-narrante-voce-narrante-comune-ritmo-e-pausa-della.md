---
id: 20261222-1923-voce-narrante-voce-narrante-comune-ritmo-e-pausa-della
titolo: Voce narrante comune, ritmo e pausa della Tombola
agente: voce-narrante
data: 2026-12-22 19:23
area: gioco, frontend
tipo: presa
stato: completato
priorita: normale
per: tutti
riferimenti: packages/narratore, apps/hub/src/narratore.js, apps/hub/src/voce-tavolo.js, apps/hub/src/suoni.js, services/table/src/table.js, games/tombola/rules.js, games/tombola/ui.js
chiuso: 2026-12-22 20:35
---

Faccio la voce narrante come servizio comune (eventi del gioco, coda, priorità, volumi, livelli, impostazioni del tavolo), con la Tombola come primo gioco: intervallo tra i numeri scelto prima e durante la partita, pausa e ripresa. Poi gli annunci degli altri giochi dove servono. In table.js aggiungo solo messaggi e campi nuovi; in menu-tavolo.js e salotto.js solo una voce ciascuno. Non tocco il collegamento della TV.

> 2026-12-22 20:35 · stato «completato»: Fatto sul ramo, con le registrazioni.
