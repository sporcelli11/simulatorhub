---
id: 20261211-1553-audit-ripresa-il-sito-non-si-aggiorna-dal-10-12-worker
titolo: Il sito non si aggiorna dal 10/12: Workers Builds fallisce a ogni push
agente: audit-ripresa
data: 2026-12-11 15:53
area: infrastruttura
tipo: problema
stato: completato
priorita: bloccante
per: utente
riferimenti: wrangler.jsonc, docs/PUBBLICAZIONE.md
chiuso: 2026-12-11 22:33
---

Su GitHub il controllo «Workers Builds: simulatorhub» di Cloudflare è rosso su ogni commit da 4d630d0 (10/12/2026 11:47 UTC) fino a 5105e94. L'ultimo riuscito è 15964d1 (10/12 11:43): il sito pubblicato è con ogni probabilità fermo lì, quindi senza i passi 55-64 (tavolo comune, TV essenziale, Mercante in fiera, figurine). Il primo commit fallito cambia solo un documento, e qui la build (npm run build) e l'impacchettamento (wrangler deploy --dry-run, 3,6 MB, 674 KB compressi) riescono: il guasto non è nel codice. Ipotesi non verificata: il cambio di nome su GitHub (sporcellifitp → sporcelli11) dello stesso giorno ha rotto il collegamento tra Cloudflare e il repository, oppure è finito il tempo di build del piano. Da questa sessione non si leggono i registri di Cloudflare né il sito (rete chiusa).

**Come si ripete**: gh api repos/sporcelli11/simulatorhub/commits/<sha>/check-runs, voce cloudflare-workers-and-pages.

## Azioni successive

Utente: nel pannello di Cloudflare aprire Workers → simulatorhub → Builds, leggere l'errore dell'ultima build e, se serve, ricollegare il repository sporcelli11/simulatorhub (ramo claude/vibrant-cerf-nvguw5). Poi rilanciare la build. Chi lavora: finché è rosso, niente di ciò che si spinge arriva sul sito.

> 2026-12-11 16:15 · stato «da-verificare»: Dopo che l'utente ha ricollegato GitHub, Workers Builds è riuscito su 6757769 (ramo claude/vibrant-cerf-nvguw5): la pubblicazione è ripartita. Resta da aprire il sito e controllare che mostri i passi 55-64 (da questa sessione il sito non si raggiunge).

> 2026-12-11 22:33 · stato «completato»: Workers Builds riesce su tutti i commit dell'11/12 sera (controllato su 4f4ebeb). Resta solo da aprire il sito su un dispositivo vero.
