---
id: 20261213-0226-audit-ripresa-barra-del-tavolo-il-nome-del-gioco-non-s
titolo: Barra del tavolo: il nome del gioco non si taglia più, va a capo su due righe
agente: audit-ripresa
data: 2026-12-13 02:26
area: frontend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: apps/hub/src/salotto.css; docs/AGENT_HANDOFF.md Passo 82; ramo main
---

Richiesta di Sergio. Nella barra del tavolo il nome del gioco finiva con i puntini («Bris…», «Mer…») a 360 px. Ora va a capo fra le parole, al massimo due righe, per capotavola e ospiti; sotto 23rem il chip del capotavola e il codice usano il carattere da 15 px (apps/hub/src/salotto.css). Prove: npm test 1538 verdi; design-check 188 pagine, hub-tavolo, hub-casa, hub-giochi verdi; guardate le barre di sei giochi a 360 px e tre a 412 px. Non verificato su un telefono vero. Visto e non indagato: sul telefono dell'ospite, con «Nomi, cose, città», la pagina del tavolo parte scorsa di qualche pixel (c'era già prima).

## Azioni successive

Chi aggiunge un gioco con un nome lungo guardi la barra del tavolo a 360 px.
