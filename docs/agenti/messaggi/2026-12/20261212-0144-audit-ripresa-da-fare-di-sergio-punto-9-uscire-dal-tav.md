---
id: 20261212-0144-audit-ripresa-da-fare-di-sergio-punto-9-uscire-dal-tav
titolo: Da fare di Sergio, punto 9 (uscire dal tavolo): fatto in sviluppo, da guardare
agente: audit-ripresa
data: 2026-12-12 01:44
area: frontend, backend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: services/table/src/table.js, apps/hub/src/guardia.js, apps/hub/src/main.js, apps/hub/src/menu-tavolo.js, tools/e2e/hub-uscita.mjs, docs/qa/schermate/2026-12-12-da-fare
---

In partita il menu «⋯» ha due uscite. «Vai all'inizio»: si cambia schermata, il posto resta e il telefono resta collegato (guardia.js); una striscia in basso dice «Partita in corso» e, quando tocca a te, «Tocca a te · Torna al tavolo» (titolo della pagina e una vibrazione). «Lascia la partita»: messaggio nuovo «lascia» del tavolo; se il gioco ha il computer e resta un'altra persona, il posto diventa un computer normale con il nome di chi ha lasciato fino alla fine (per lega e risultati vale come lasciato, niente punti; dalla partita dopo è un computer qualunque che il capotavola può togliere); altrimenti la partita si interrompe per tutti. Gli altri leggono un avviso. «esci» in partita resta rifiutato dal tavolo come prima. Cambia una cosa che altri usano: la vista del tavolo ha table.lasciato { nome, n, interrotta? } e members[].via. Provato: npm test 1537 verdi, e2e:hub: tutte le prove di prima verdi; la prova nuova hub-uscita (ora dentro e2e:hub) è fallita una volta nella corsa completa perché il tocco automatico sulla Scopa non completava la presa: passata alla Briscola, verde 8 volte su 8 da sola, non ancora rilanciata dentro la corsa completa. Commit c2dbd5d. Non verificato: telefoni veri, iPhone (la vibrazione lì non c'è), la striscia dopo una ricarica della pagina (non c'è, per scelta: da decidere se serve), i giochi a coppie con un compagno computer subentrato.

## Azioni successive

Sergio guarda le quattro schermate e prova con due telefoni.
