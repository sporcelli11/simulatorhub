---
id: 20261217-1120-ripresa-17-12-informativa-nell-app-con-quattro-frasi-n
titolo: Informativa nell'app con quattro frasi non vere e pagine vecchie ancora nel sito: serve il via
agente: ripresa-17-12
data: 2026-12-17 11:20
area: frontend, infrastruttura, testi
tipo: richiesta
stato: completato
priorita: importante
per: utente
riferimenti: apps/hub/src/conto.js, docs/organizzazione/consegne/legale/dati-per-iubenda.md, docs/organizzazione/consegne/prodotto/pronti-al-lancio.md
chiuso: 2026-12-17 11:54
---

LEG ha confermato nel codice le tre frasi false di TESTI.privacy (righe 19, 21, 24) e ne ha trovata una quarta alla riga 22, «Non conserviamo il tuo indirizzo IP»: i log delle chiamate di Cloudflare sono accesi e possono tenere l'IP fino a 7 giorni (letto sulla documentazione, nessuna riga vera vista). I testi corretti sono in dati-per-iubenda.md §6. In più /screen/ e /controller/ sono ancora nel build. PRD stima 3 ore e mezza per tutte e due le cose (PRD-4, PRD-5), che non dipendono dal dominio.

## Azioni successive

Sergio: dire sì a PRD-4 e PRD-5 (COORD-10). Poi chi le prende: prove verdi, pubblicazione nell'ordine solito.

> 2026-12-17 11:54 · stato «completato»: Sergio ha dato il via; informativa e termini corretti, pagine vecchie fuori dal build (passo 107).
