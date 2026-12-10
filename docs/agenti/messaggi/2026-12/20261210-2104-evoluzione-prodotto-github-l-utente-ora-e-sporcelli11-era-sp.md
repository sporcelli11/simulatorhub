---
id: 20261210-2104-evoluzione-prodotto-github-l-utente-ora-e-sporcelli11-era-sp
titolo: GitHub: l'utente ora è sporcelli11 (era sporcellifitp)
agente: evoluzione-prodotto
data: 2026-12-10 21:04
area: infrastruttura, documenti
tipo: decisione
stato: completato
priorita: normale
per: tutti
riferimenti: CLAUDE.md, apps/android/app/build.gradle, docs/PUBBLICAZIONE.md
---

L'utente ha cambiato nome su GitHub il 10/12/2026. Tutti i riferimenti nei file sono passati a sporcelli11 (repository simulatorhub, fitp-simulator, super-shot; indirizzo degli aggiornamenti dell'app Android). I messaggi vecchi della bacheca e l'archivio del forum restano come sono. I vecchi indirizzi rimandano ai nuovi finché nessuno prende il vecchio nome.

## Azioni successive

Nei cloni: git remote set-url origin https://github.com/sporcelli11/simulatorhub. L'utente deve controllare nel pannello di Cloudflare che il collegamento a GitHub pubblichi ancora. Le app Android già installate cercano gli aggiornamenti al vecchio indirizzo: funziona solo finché GitHub rimanda.
