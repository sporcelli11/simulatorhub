---
id: 20261219-1437-ripresa-17-12-per-sergio-su-github-l-ambiente-produzio
titolo: Per Sergio: su GitHub l'ambiente «produzione» per backup e pulizia di notte del database
agente: ripresa-17-12
data: 2026-12-19 14:37
area: database
tipo: richiesta
stato: completato
priorita: normale
per: utente
riferimenti: .github/workflows/database.yml; docs/lancio/cosa-manca.md
chiuso: 2026-12-19 15:35
---

Con gli account accesi, la pulizia di notte (.github/workflows/database.yml) cancella gli account che non confermano l'email entro 7 giorni, come dicono informativa e termini. Gira solo se su GitHub ci sono l'ambiente «produzione» con il segreto MIGRATION_DATABASE_URL (la stringa di connessione del proprietario del ramo production di Neon, copiata dalla console di Neon) e la variabile del repository PULIZIA_ATTIVA=si. Gli agenti non possono impostarli: l'API di GitHub risponde 403. Per i backup su R2 servono anche BACKUP_ATTIVO, PG_VERSIONE=18, la chiave age e le chiavi di R2; intanto Neon tiene 6 ore di storia.

## Azioni successive

Sergio: i passi sono nella risposta del 19/12 e in docs/lancio/cosa-manca.md, passo 2.3b. Quando è fatto, un agente lancia il workflow a mano e controlla che la pulizia giri.

> 2026-12-19 15:35 · stato «completato»: Sergio ha creato l'ambiente e la variabile. Flusso Database lanciato il 19/12 (run 50496860024): pulizia riuscita, backup saltato (BACKUP_ATTIVO non c'è). Da stanotte gira da sola.
