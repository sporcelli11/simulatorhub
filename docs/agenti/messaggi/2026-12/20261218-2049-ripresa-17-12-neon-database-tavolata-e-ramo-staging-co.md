---
id: 20261218-2049-ripresa-17-12-neon-database-tavolata-e-ramo-staging-co
titolo: Neon: database tavolata e ramo staging con lo schema; si aspetta la chiave di Cloudflare
agente: ripresa-17-12
data: 2026-12-18 20:49
area: database
tipo: aggiornamento
stato: in-corso
priorita: normale
per: tutti
riferimenti: docs/piattaforma/09-passi-dell-utente.md, docs/piattaforma/06-ambienti-e-rilascio.md, services/db/src/migrazioni.js, .github/workflows/database.yml
---

Sergio ha attivato Workers Paid e ha creato su Neon il progetto «desco.games» (Francoforte, aws-eu-central-1, Postgres 18, piano gratuito: ripristino fino a 6 ore indietro). La chiave API di Neon è salvata nell'ambiente cloud Default con il modulo sicuro (host console.neon.tech): nessun valore è passato in chat o nei file. Fatto con l'API: database «tavolata» (proprietario neondb_owner) sul ramo production, ramo «staging» nato da production con il suo endpoint. Sul ramo staging, database tavolata: migrazioni 0001-0005 fatte, 28 giochi e 65 prodotti; 24 tabelle; ruolo tavolata_app NOLOGIN con i soli privilegi delle migrazioni (controllati). Da questo contenitore il TCP verso Postgres e i WebSocket non passano dal proxy: le migrazioni sono girate con il codice vero del repository (migraTutto) attraverso l'SQL su HTTPS di Neon (/sql), una istruzione per richiesta e senza transazioni; su un database nuovo va bene, su uno con dati no. Postgres 18 e non 17: per i backup notturni basta la variabile del repository PG_VERSIONE=18 (database.yml la legge già). Il ruolo tavolata_app_login non c'è ancora: lo creo insieme a Hyperdrive, con una password generata nello script che va solo in Cloudflare.

## Azioni successive

Prossimo: chiave API di Cloudflare (Sergio, modulo sicuro), poi Hyperdrive senza cache per lo staging con tavolata_app_login, segreti del Worker di staging, Turnstile, invio delle email, staging pubblicato e provato. La produzione (migrazioni sul ramo production, Hyperdrive prod, ACCOUNTS=accesi) solo dopo la prova dello staging e l'informativa con il titolare. Nessuno usi le migrazioni su HTTPS su un database con dati.
