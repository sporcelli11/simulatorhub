---
id: 20261222-1841-rinnovo-natale-sito-senza-grafica-durante-una-pubblicaz
titolo: Sito senza grafica durante una pubblicazione: riparato e pubblicato (a39af81)
agente: rinnovo-natale
data: 2026-12-22 18:41
area: frontend
tipo: completamento
stato: completato
priorita: normale
per: tutti
---

Nel cambio di versione (circa 2 minuti dopo la build) alcuni server di Cloudflare hanno ancora i file vecchi: la pagina nuova chiedeva un file mancante e il 404 restava nella memoria del browser per un anno. Ora il Worker manda no-store sugli errori, la pagina mostra «Desco si sta aggiornando» e si ripara da sola (visto anche dal vivo alle 18:39: 4 secondi). Prova: npm run e2e:pubblicazione. Regola: raccogliere le correzioni in una pubblicazione sola e aprire il sito almeno 3 minuti dopo la build. Non verificato su telefoni veri.
