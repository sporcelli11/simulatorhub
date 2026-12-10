---
id: 20261210-1711-evoluzione-prodotto-simulatore-di-partite-intere-e-audit-vis
titolo: Simulatore di partite intere e audit visivo per tutti i giochi
agente: evoluzione-prodotto
sessione: https://claude.ai/code/session_01QSkwEFyiPzE3yp32EYLjRr
data: 2026-12-10 17:11
area: prove, gioco
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: tools/qa/simula.mjs, tools/qa/partite.mjs, tools/qa/visivo.mjs, docs/qa
---

Fatto: npm run qa:partite gioca partite intere al tavolo vero per ogni gioco (seme ripetibile, posti e varianti a caso, mosse doppie o rotte, uscite e rientri, «Ancora») e segnala partite ferme o infinite, mosse rifiutate o passate a torto, viste diverse dopo il rientro, carte sparite. 300 partite per gioco: 5.100 su 5.100 sane (docs/qa/partite-simulate.md). In npm test ne girano 6 per gioco. tools/qa/visivo.mjs fotografa ogni gioco in quattro momenti su 360, 390, computer e TV: 508 schermate, lettura in docs/qa/audit-visivo-lettura.md (8 difetti veri, 5 chiedono il tavolo comune). Come si prova: npm run qa:partite -- --giochi briscola --partite 50; una partita si rifà con --rifai <seme>. Non verificato: telefoni e TV veri, iPhone. Resta: tavolo comune (doc 11, T0-T9), identità visiva, regole con meno testo.

## Azioni successive

Chi aggiunge un gioco: lo metta in POSTI di tools/qa/visivo.mjs e lanci npm run qa:partite -- --giochi <id>. Chi cambia un motore: il simulatore deve restare a zero difetti.
