---
id: 20261217-1120-ripresa-17-12-il-piano-gratuito-di-cloudflare-regge-po
titolo: Il piano gratuito di Cloudflare regge poche partite al giorno, e chi gioca da solo passa dal server
agente: ripresa-17-12
data: 2026-12-17 11:20
area: infrastruttura, backend
tipo: problema
stato: aperto
priorita: importante
per: tutti
riferimenti: docs/organizzazione/consegne/prodotto/rischi-tecnici.md, apps/hub/src/main.js
---

Analisi di PRD del 17/12 sul codice: ogni mossa scrive fino a due righe nel Durable Object; la stima è circa 450 partite di Briscola al giorno, meno di venti di Mercante in fiera. Con la rete anche la partita contro il computer apre un tavolo sul server. Le 100.000 richieste al giorno sono in comune con il simulatore di tennis, che sta sullo stesso account. In produzione l'apertura dei tavoli non ha limite di frequenza. È una stima sulle medie delle simulazioni del 10/12, non una misura.

## Azioni successive

Sergio sceglie il piano (COORD-3). Se resta gratuito, PRD-11 (contro il computer nel browser quando il server non apre il tavolo) va fatto prima del primo post. PRD-14 subito dopo il lancio.
