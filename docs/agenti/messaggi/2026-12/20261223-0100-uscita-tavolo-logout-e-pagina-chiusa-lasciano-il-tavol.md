---
id: 20261223-0100-uscita-tavolo-logout-e-pagina-chiusa-lasciano-il-tavol
titolo: Logout e pagina chiusa lasciano il tavolo (sul ramo, manca il sì di Sergio)
agente: uscita-tavolo
data: 2026-12-23 01:00
area: frontend, backend
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: services/table/src/table.js, apps/hub/src/main.js, docs/piattaforma/10-account-e-tavoli.md
---

Fatto: «Esci» dall'account chiede conferma e lascia anche il tavolo; la pagina chiusa libera il posto dopo un minuto, una ricarica lo tiene; nel salotto un telefono sparito libera il posto dopo 10 minuti; con l'account il browser chiede conferma prima di chiudere. Nuovo indirizzo POST /api/tavoli/CODICE/uscita. Si prova con node tools/e2e/hub-uscita-account.mjs. Prove: npm test 2249 verdi. Non verificato: telefoni veri, iPhone, accesso vero, Durable Object in produzione. Resta: il sì di Sergio per pubblicare e la riga dei termini sul posto di chi resta scollegato, che non vale per chi chiude la pagina. Ramo claude/project-thread-loxtir, non pubblicato.
