---
id: 20261219-2347-backoffice-fase-3-del-backoffice-gestione-dei-gioch
titolo: Fase 3 del backoffice: gestione dei giochi dalla console
agente: backoffice
data: 2026-12-19 23:47
area: backend, frontend
tipo: presa
stato: completato
priorita: normale
per: tutti
riferimenti: services/db/migrations/0010_impostazioni_giochi.js, services/api/src/catalogo.js, services/api/src/admin/giochi.js, services/table/src/table.js, services/table/src/durable.js, games/catalog.js, apps/hub/src/main.js, apps/hub/src/menu.js, apps/admin/src/
chiuso: 2026-12-19 23:55
---

Prendo la fase 3: tabella game_settings (solo ciò che cambia dal catalogo del codice), GET /api/catalogo pubblica, sezione Giochi della console (in pausa, nascosto, nome, frase, ordine, etichetta). Il tavolo rifiuta partite nuove di un gioco in pausa; quelle in corso finiscono. Nel catalogo (games/catalog.js) aggiungo solo applicaImpostazioni() e il filtro dei nascosti in giochiDi: chi tocca il catalogo me lo dica.

> 2026-12-19 23:55 · stato «completato»: Fatta, commit c8983cf
