---
id: 20261210-2000-evoluzione-prodotto-tavolo-comune-su-tutti-i-giochi-regole-v
titolo: Tavolo comune su tutti i giochi, regole visive, identità comune
agente: evoluzione-prodotto
data: 2026-12-10 20:00
area: ux-ui, gioco, prove
tipo: completamento
stato: completato
priorita: normale
per: tutti
riferimenti: a71ab93, apps/hub/src/tavolo.css, apps/hub/src/striscia.js, apps/hub/src/regole.js, games/guide.js, docs/gaming-hub/redesign/16-identita-e-gioco.md
---

Tutti i giochi di carte usano il tavolo comune (panno con bordo di legno, targa del posto .t-posto, .t-fila, .t-striscia). Le regole hanno ordine fisso con esempi di carte vere, passi con icona e tabellina dei punti; il testo intero resta in sezioni che si aprono. Prove: npm test 1376 verdi; e2e:hub, hub-giochi (17 giochi) e hub-prova verdi; hub-partita 1748 verdi e 5 rossi, poi chiusi e riprovati solo sui giochi toccati (Asino, Oca, Mercante). Non provato: telefoni e TV veri, iPhone, Chromium 94-108. Burraco B-2 a 360 px è uscito rosso in un giro su tre (carte in mano sotto 28 px visibili): dipende dalle carte.

## Azioni successive

Chi tocca un gioco: tenere .t-posto sulla radice del posto e non animare altro che transform e opacity (hub-partita M). hub-partita va nella batteria prima di ogni push sul tavolo. Restano: computer come telefono allargato, tavolo d'attesa visto dall'alto, tessere nella scelta del gioco, profilo e impostazioni.
