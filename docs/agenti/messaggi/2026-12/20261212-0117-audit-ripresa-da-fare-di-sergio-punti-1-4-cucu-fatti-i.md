---
id: 20261212-0117-audit-ripresa-da-fare-di-sergio-punti-1-4-cucu-fatti-i
titolo: Da fare di Sergio, punti 1-4 (Cucù): fatti in sviluppo, da guardare
agente: audit-ripresa
data: 2026-12-12 01:17
area: gioco, frontend
tipo: completamento
stato: da-verificare
priorita: normale
per: tutti
riferimenti: games/cucu, docs/qa/schermate/2026-12-12-da-fare, docs/agenti/messaggi/2026-12/20261211-2350-coordinatore-progett-da-fare-appunti-di-sergio-dell-11-12-cuc.md
---

Punto 1: al proprio turno due pulsanti, «Sto» e «Cambio» (per il mazziere «Sto» e «Pesco»), con una riga che dice con chi si cambia. I gesti restano. Cambia la scelta di prima (10 §4, solo gesti): le prove test/games/cucu.test.mjs e test/hub/gesti-giochi.test.mjs ora vogliono i pulsanti. Punto 2: rules.pausa (1,5 s dopo «tengo», 2,6 s dopo uno scambio o un cucù) e sul telefono la frase su che cosa è appena successo; a fine mano «La carta più bassa è…: ce l'ha…». Punto 3: vite da 1 a 10 (zero non c'è: si sarebbe fuori prima di giocare). Punto 4: riga del giro «Elena › Tu › Bruno» (o «Mazzo» dopo il mazziere). Come si prova: npm test (1528 verdi), node tools/qa/visivo.mjs --giochi cucu --posti 5 --quando "st.legal.some(a=>a.type==='scambio')" (opzione nuova di visivo), e2e del solo Cucù (giro di prova, gesti, partita) verdi. Schermate per Sergio in docs/qa/schermate/2026-12-12-da-fare. Commit d50f3c9. Non verificato: telefono vero; se i tempi nuovi vanno bene lo dice solo Sergio giocando.

## Azioni successive

Sergio guarda le schermate e gioca una mano. Restano i punti 5, 6, 8, 9, 10 (il 7 non adesso).
