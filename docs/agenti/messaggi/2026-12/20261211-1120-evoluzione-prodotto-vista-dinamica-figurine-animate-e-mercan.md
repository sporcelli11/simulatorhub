---
id: 20261211-1120-evoluzione-prodotto-vista-dinamica-figurine-animate-e-mercan
titolo: Vista dinamica, figurine animate e Mercante più realistico (passo 63)
agente: evoluzione-prodotto
data: 2026-12-11 11:20
area: ux-ui
tipo: completamento
stato: completato
priorita: normale
per: tutti
---

Fatto (ramo claude/vibrant-cerf-nvguw5): apps/hub/src/fuoco.js e fuoco.css (vista dinamica: da 5 posti, durante la mano, i posti che aspettano nascondono le parti .fu-extra; colonneFine(n) per la classifica finale sulla TV), usata in Trentuno, Cucù, Asino e nella fine di Cucù, Sette e mezzo, Asino, Trentuno, Oca, Quiz. apps/hub/src/figurine.js e figurine.css: 19 figurine animate una volta (unaVolta, scena({ figura }), figuraFine), nei 10 giochi di Natale. Mercante in fiera: 40 figure ridisegnate (disegni/gruppo-1..4.js, sfumature comuni in disegni/sfumature.js). Chi usa le scene: niente cambia, la figura è facoltativa. tools/qa/visivo.mjs accetta --posti e ha nomi oltre l'ottavo giocatore (prima la prova si fermava). Come si prova: npm test; node tools/qa/visivo.mjs --giochi cucu,trentuno --posti 4,12; node tools/qa/figure-mercante.mjs --gruppo 1. Verde: npm test 1376, hub-giochi, hub-prova, e2e:hub, hub-partita 1803. Non verificato: telefoni e TV veri, animazioni su TV lenta, iPhone. Resta: pulsanti in fondo a 360x640 in Sette e mezzo e Cucù; vista dinamica negli altri giochi.
