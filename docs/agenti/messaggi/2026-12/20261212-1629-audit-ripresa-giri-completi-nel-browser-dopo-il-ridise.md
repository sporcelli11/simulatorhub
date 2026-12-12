---
id: 20261212-1629-audit-ripresa-giri-completi-nel-browser-dopo-il-ridise
titolo: Giri completi nel browser dopo il ridisegno: verdi, due correzioni alle leghe a 360 px
agente: audit-ripresa
data: 2026-12-12 16:29
area: prove
tipo: aggiornamento
stato: completato
priorita: normale
per: tutti
---

Al commit 36999eb: e2e:hub (otto prove), hub-partita completo, e2e:design, e2e:giochi, e2e:prova e hub-leghe a 412 px verdi. LARGO=360 delle leghe rosso per il carattere più largo: «Lega Desco · In arrivo» usciva di 4 px e il codice WWWWWW andava a capo. Corretti in controlli.css e leghe.css; dopo: npm test 1538, leghe a 412 e 360 px verdi. Gli altri giri non sono stati rilanciati dopo queste due righe di CSS. hub-leghe ora scrive quale elemento esce di lato.
