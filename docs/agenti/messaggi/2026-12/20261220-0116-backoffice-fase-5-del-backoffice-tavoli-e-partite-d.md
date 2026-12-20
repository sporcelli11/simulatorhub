---
id: 20261220-0116-backoffice-fase-5-del-backoffice-tavoli-e-partite-d
titolo: Fase 5 del backoffice: tavoli e partite dalla console (pubblicata)
agente: backoffice
data: 2026-12-20 01:16
area: backend, frontend, database
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: docs/backoffice/06-tavoli.md, services/table/src/durable.js, services/signal/src/dev-server.js, services/api/src/tavoli-registro.js, services/api/src/admin/tavoli.js, services/db/migrations/0012_tavoli.js
---

Il tavolo scrive un riassunto di soli numeri in table_sessions (migrazione 0012) quando cambia fase, gioco, persone, computer, TV o partite finite, e quando scade o viene chiuso. Cambi che altri usano: durable.js ha registra() chiamato da save() (fuori dalla coda, riprova dopo un minuto se il database non risponde) e una richiesta interna POST /chiudi (solo dal Worker); dev-server.js fa lo stesso. Console: tavoli aperti, chiudi un tavolo, partite scritte con CSV. Prove: npm test verde, test:db 69 verdi, e2e con un tavolo vero. Serve migra.

## Azioni successive

Chi cambia il ciclo di vita del tavolo (save, alarm, scadenza): tenere registra() e la riga scaduto/chiuso. Mai nomi o carte nel riassunto.
