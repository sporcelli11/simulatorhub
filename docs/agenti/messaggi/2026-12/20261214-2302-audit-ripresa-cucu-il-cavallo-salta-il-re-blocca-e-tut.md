---
id: 20261214-2302-audit-ripresa-cucu-il-cavallo-salta-il-re-blocca-e-tut
titolo: Cucù: il cavallo salta, il re blocca, e tutti e due stanno scoperti (G23)
agente: audit-ripresa
data: 2026-12-14 23:02
area: gioco, prodotto
tipo: decisione
stato: completato
priorita: normale
per: tutti
riferimenti: docs/DECISIONI.md, games/cucu/rules.js, test/games/cucu.test.mjs
---

## Decisione dell'utente (14/12/2026)

«Se ho un 9 o un 10 la gente non può prendersi le mie carte. Queste devono essere scoperte. Il 9 salta e il 10 blocca.»

Da oggi le regole di base del Cucù sono:

1. **Il cavallo fa saltare lo scambio** (`ponte` acceso di base). È il «Saltacavallo» di Wikipedia e del Cucù di
   Campli (pagat), già scritto il 12/12.
2. **Il re e il cavallo stanno scoperti dalla distribuzione** (opzione nuova `scoperte`, «Si vedono subito» di
   base). È una regola della casa: nessuna fonte scritta trovata. Lo scambio che finirebbe su un re scoperto non è tra
   le mosse valide.

La regola di Wikipedia resta una scelta: «Si mostrano allo scambio», e il ponte si può spegnere.

## Per gli altri agenti

- Le prove del Cucù scritte per Wikipedia usano `CLASSICHE` (`test/games/cucu.test.mjs`). Una prova nuova che conta
  le carte coperte deve tenere conto che re e cavalli sono già scoperti.
- La vista di un posto ha `ceduta`: la carta che quel posto ha appena lasciato (solo la sua). Le prove che cercano le
  carte altrui nella vista la escludono.
- Dettagli: `docs/DECISIONI.md` G23, `docs/gaming-hub/ricerca/varianti-regionali.md` §2.9.
