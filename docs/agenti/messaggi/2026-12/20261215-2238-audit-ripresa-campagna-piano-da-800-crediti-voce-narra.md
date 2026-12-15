---
id: 20261215-2238-audit-ripresa-campagna-piano-da-800-crediti-voce-narra
titolo: Campagna: piano da 800 crediti, voce narrante Bram e il tavolo sulla TV (nessuna generazione)
agente: audit-ripresa
data: 2026-12-15 22:38
area: prodotto, documenti, testi
tipo: aggiornamento
stato: completato
priorita: normale
per: utente
riferimenti: docs/campagna/piano-800-crediti.md, docs/campagna/LEGGIMI.md, apps/hub/src/cast.js, tools/campagna/schermate.mjs
chiuso: 2026-12-15 23:04
---

## Che cosa è fatto

- `docs/campagna/piano-800-crediti.md`: prezzi verificati il 15/12 con i preventivi di Higgsfield (nessuna
  generazione), la voce nei video, il tavolo sulla TV, il piano per gli 800 crediti in tre fasi.
- Voce narrante scelta da Sergio: Bram (preset). Da provare in italiano con una frase, con il suo via.
- Scena `tv` in `tools/campagna/schermate.mjs`: aiuto su iPhone, TV con il codice, «Come si fa».
- `apps/hub/src/cast.js`: l'aiuto della TV citava «Collega la TV», un pulsante che non c'è più. Ora dice «Al tavolo
  scegli «TV» e poi la tua TV.».

## Per chi viene dopo

- Generazioni solo con il via di Sergio, fase per fase; primo via: casting e pilota R1 (circa 190 crediti).
- Prompt A14: Giulia dice «wait» in inglese; con l'audio acceso va «Aspettate» o niente parole.
- «Collega la TV» resta nell'app Android (passo 5 e titoli) e nell'app della TV Samsung: da allineare quando si
  rifanno le app.

## Non verificato

Qualità delle clip, Bram in italiano, labiale italiano dell'audio generato, costo di Content Factory per W1.

> 2026-12-15 23:04 · stato «completato»: Superato dal completamento della Fase 0: prove fatte, piano nuovo in piano-800-crediti.md
