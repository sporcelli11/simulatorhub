---
id: 20261213-0441-audit-ripresa-spazi-e-posizioni-secondo-giro-figura-di
titolo: Spazi e posizioni, secondo giro: figura di fine partita sulla TV, guida del giro di prova, Scala 40 e Cucù
agente: audit-ripresa
data: 2026-12-13 04:41
area: ux-ui
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/AGENT_HANDOFF.md Passo 84; docs/qa/2026-12-13-revisione-schermate.json
---

Sulla TV la figura di fine partita sta sopra il nastro e si vede; sul computer il riquadro del giro di prova sta nell'angolo in basso a destra (da 900 px); Scala 40 in quattro sul telefono con i posti uguali; Cucù sul telefono senza il cuore che va a capo e con la spunta di «Sei salvo» visibile sul nastro. Prove: npm test 1538 verdi; design-check 188 pagine, hub-prova, hub-tavolo, hub-partita verdi; hub-giochi verde tranne un'attesa scaduta nel Tressette (non toccato), verde rifatto da solo. Non verificato su telefoni e TV veri né su iPhone.

## Azioni successive

Restano dal file dei difetti: avvisi che passano sopra il contenuto; riquadro del giro di prova sul telefono quando il passo non accende nessun punto; Tressette sul telefono; Backgammon e solitario sulla TV; pagine larghe con colonna stretta; 3 px di troppo in tx-05 a 1920. Il giro hub-giochi ha un'attesa instabile nel Tressette (nth(4) di una carta): da rendere stabile.
