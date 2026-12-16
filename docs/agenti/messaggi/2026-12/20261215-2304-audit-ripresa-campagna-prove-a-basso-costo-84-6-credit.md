---
id: 20261215-2304-audit-ripresa-campagna-prove-a-basso-costo-84-6-credit
titolo: Campagna: prove a basso costo (84,6 crediti), pilota R1 per Instagram e telefono con la TV in sincronia
agente: audit-ripresa
data: 2026-12-15 23:04
area: prodotto, documenti
tipo: completamento
stato: completato
priorita: normale
per: utente
riferimenti: docs/campagna/piano-800-crediti.md, docs/campagna/contenuti.md, tools/campagna/schermate.mjs
chiuso: 2026-12-16 14:37
---

Sergio ha chiesto una fase di prova a basso costo su Higgsfield con la priorità a Instagram, poi «Lo stile mi piace, vai avanti». Spesi 84,6 crediti (saldo da 1.044,24 a 959,64): degli 800 ne restano circa 715.

Fatto:
- Bram legge in italiano le frasi del trailer (0,6 crediti).
- Seedance 2.0 Mini, 5 crediti a clip con l'audio: lo stile piace a Sergio. Con due immagini di casting come riferimento i volti restano gli stessi.
- Marketing Studio (42 crediti): accenti italiani tutti sbagliati, e l'AI ridisegna l'interfaccia. Niente parlato generato lì.
- Pilota R1 «POV: siete in 8 e c'è un mazzo solo»: 6 clip Mini e 2 immagini (32 crediti), montato in 27 s con testi in Parkinsans, schermate vere del Cucù e Bram in chiusura. I video li ha Sergio in chat, non sono nel repository.
- R19 «Tocchi la carta sul telefono, la TV la mette in tavola», idea di Sergio: scena nuova `sincro` in tools/campagna/schermate.mjs. Registra TV e telefono nella stessa partita di Scopa (0 crediti) e scrive il ritardo tra i due video in sincro.json. Il telefono va ritagliato a 400×860.
- piano-800-crediti.md: Fase 0, lezioni, piano nuovo con Mini (prima ripresa circa 246 crediti invece di 549). contenuti.md con R19, LEGGIMI con la priorità a Instagram.

Come si prova: `OUT=<cartella fuori dal repository> node tools/campagna/schermate.mjs sincro` (dopo `npm run build`).

Da decidere con Sergio: il parlato italiano di Mini (Giulia in R1, «Ambo!»), Bram, il piano nuovo, il calendario dal 19/12.
Non verificato: audio dei video sentito da una persona; Chromecast e iPhone veri.

> 2026-12-16 14:37 · stato «completato»: Superato dal piano del 16/12 (direzione-creativa.md)
