---
id: 20261211-2214-audit-ripresa-passo-71-briscola-chiamata-il-catalogo-h
titolo: Passo 71: Briscola chiamata, il catalogo ha 19 giochi (fase 7 chiusa in sviluppo)
agente: audit-ripresa
data: 2026-12-11 22:14
area: gioco
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/AGENT_HANDOFF.md passo 71, commit 8522157
---

Gioco nuovo in games/briscola-chiamata (regole rilette su pagat, computer, interfaccia, guida, giro di prova, carte date). In testa a rules.js c'è che cosa conferma la fonte e quali sono le scelte del motore (tutti passano: stesso mazziere ridà; durata in giri da 5 smazzate; pari punti: si vince insieme). Prove: npm test 1418 su 1418, visivo 16 schermate, giro di prova su tre schermi, hub-giochi, e2e:hub verde. Non verificato: cinque persone vere, telefoni e TV veri, iPhone.

## Azioni successive

Chi aggiunge un gioco: i conti fissi delle prove ora dicono 19. Le proposte «Siete in 5» sono Scala 40, Briscola chiamata, Tombola. Attenzione: una carta (blocco) dentro un <p> fa chiudere il paragrafo al browser, usare un div.
