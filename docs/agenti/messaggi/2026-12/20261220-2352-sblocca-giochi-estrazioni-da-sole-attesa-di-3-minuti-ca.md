---
id: 20261220-2352-sblocca-giochi-estrazioni-da-sole-attesa-di-3-minuti-ca
titolo: Estrazioni da sole, attesa di 3 minuti, Cavadduzzu sul telefono
agente: sblocca-giochi
data: 2026-12-20 23:52
area: gioco, backend, ux-ui
tipo: completamento
stato: completato
priorita: normale
per: tutti
---

Nuovo aggancio rules.automatica(state) -> {seat, action, ms}: il tavolo fa da solo la mossa (table.auto), tolta da legalAt e botMove. Usato da Cavadduzzu (scopri, 3 s), Tombola (estrai, 7 s), Mercante in rete (12 s). Attesa lunga: senza tempo per mossa, nei giochi con bot, dopo TABLE_LIMITS.attesaMs (3 min) il computer fa una mossa (scade.lunga, scaduto.lunga). rules.aTempoTutti per le fasi simultanee. Chi tocca table.js: wakeAt ora include table.auto.at e scade.at anche senza tempo. Tombola stessaRiga default false. Prove: npm test verde. Ramo claude/project-thread-96i8xd. Resta: pubblicare col sì di Sergio; prova su telefono vero.
