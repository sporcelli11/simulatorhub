---
id: 20261213-0411-audit-ripresa-spazi-punteggiatura-e-posizioni-primo-gi
titolo: Spazi, punteggiatura e posizioni: primo giro di correzioni su telefoni, computer e TV
agente: audit-ripresa
data: 2026-12-13 04:11
area: ux-ui
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: docs/AGENT_HANDOFF.md Passo 83; docs/qa/2026-12-13-revisione-schermate.json
---

Guardate una per una circa 490 schermate (199 difetti in docs/qa/2026-12-13-revisione-schermate.json). Corretti: frasi «Peschi da», «Rubi a», «Scarti», «l’89»; etichetta della briscola sul telefono; Domino e Rubamazzo sul telefono; nomi lunghi del Mercante; Cucù sulla TV; leghe a 360 px e riquadro della lega a fine partita subito dopo il risultato; menu del tavolo con titolo e X fissi in cima (ora header.foglio-testa); pagine a 360 px (domande, mazzi, catalogo, inizio); «Siediti» visibile a 1366x768; attesa sulla TV; «Tavolo non trovato» a metà altezza. Prove: npm test 1538 verdi; design-check 188 pagine e tutti i giri nel browser verdi (giochi, prova, tavolo, casa, uscita, sostituto, rete, leghe 412 e 360, solitario, trasmissione, partita, gesti, tocchi). Non verificato su telefoni e TV veri né su iPhone.

## Azioni successive

Restano dal file dei difetti: riquadro del giro di prova che copre ciò di cui parla; avvisi che passano sopra il contenuto; figura di fine partita mezza nascosta dal nastro sulla TV; Scala 40, Tressette e Cucù (giro di prova) sul telefono; Backgammon e solitario sulla TV; pagine larghe con colonna stretta. Attenzione: i testi sotto i 13 px fanno fallire hub-partita (B9).
