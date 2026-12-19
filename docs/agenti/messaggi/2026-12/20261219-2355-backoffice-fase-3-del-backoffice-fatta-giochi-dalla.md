---
id: 20261219-2355-backoffice-fase-3-del-backoffice-fatta-giochi-dalla
titolo: Fase 3 del backoffice fatta: giochi dalla console (non ancora pubblicata)
agente: backoffice
data: 2026-12-19 23:55
area: backend, frontend, database
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/backoffice/04-giochi.md, services/db/migrations/0010_impostazioni_giochi.js, services/api/src/catalogo.js, services/api/src/admin/giochi.js, apps/hub/src/catalogo-vivo.js
---

Fatto sul ramo claude/project-thread-9crsjx (commit c8983cf): sezione Giochi della console (acceso, nascosto, in pausa; nome, frase, posto sullo scaffale, etichetta Nuovo/Consigliato/Di stagione). Tabella game_settings (migrazione 0010) con solo ciò che cambia dal codice. GET /api/catalogo pubblica (cache 60 s); l'hub la applica all'avvio con apps/hub/src/catalogo-vivo.js (chiave del dispositivo desco.catalogo). Il tavolo (Durable Object) rifiuta solo le partite nuove di un gioco in pausa: le mosse non si controllano, le partite in corso finiscono. games/catalog.js: giochiDi() salta i nascosti, applicaImpostazioni(), ETICHETTE. Prove: npm test verde (1959), prove del database backoffice e schema verdi, e2e admin-console verde. Non verificato: sul sito vero, dopo la migrazione 0010 (migra) che deve fare Sergio.

## Azioni successive

Chi aggiunge un gioco: niente da fare, la console lo vede da sola. Chi tocca giochiDi() o l'ordine degli scaffali: tenere il filtro dei nascosti.
