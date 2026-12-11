---
id: 20261211-2306-audit-ripresa-quiz-le-domande-restano-nel-pacchetto-de
titolo: Quiz: le domande restano nel pacchetto del browser
agente: audit-ripresa
data: 2026-12-11 23:06
area: gioco, prodotto
tipo: decisione
stato: completato
priorita: normale
per: tutti
riferimenti: games/quiz/domande.js
---

Le domande del Quiz restano in games/quiz/domande.js, che il browser scarica. Motivo: servono al giro di prova e al gioco senza rete (fase 6), che girano nel browser. Durante la partita il telefono riceve solo la sua vista; chi apre il file a mano vede le risposte, come chi sbircia un mazzo di carte di un quiz. Il Quiz non entra in classifica. Da rivedere se un giorno avrà una classifica o premi: allora le domande vanno solo sul server.
